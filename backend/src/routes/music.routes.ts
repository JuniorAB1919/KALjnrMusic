import { Router, type RequestHandler } from "express";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import { z } from "zod";
import { config } from "../config/env.js";
import { requireCsrf } from "../middleware/csrf.js";
import { requireMusicAccess } from "../middleware/music-access.js";
import { Like } from "../models/like.model.js";
import { ListeningHistory } from "../models/listening-history.model.js";
import { MusicQueue } from "../models/music-queue.model.js";
import { Playlist } from "../models/playlist.model.js";
import { AudiusProvider, AudiusProviderError } from "../services/music/audius.provider.js";
import { AudiusIneligibleTrackError, MusicResolver, toSpikeTrack } from "../services/music/music-resolver.js";

export const MUSIC_GENRES = [
  "Afrobeats", "Highlife", "Hiplife", "Amapiano", "Gospel", "Hip-Hop/Rap", "R&B/Soul", "Electronic",
  "Dancehall", "Reggae", "Jazz", "Pop", "Rock", "House", "Classical", "Folk", "Alternative",
] as const;
const idSchema = z.string().trim().min(1).max(200);
const pageSchema = z.object({ limit: z.coerce.number().int().min(1).max(50).default(20), offset: z.coerce.number().int().min(0).max(5000).default(0) });
const referenceSchema = z.object({ provider: z.literal("audius").default("audius"), providerTrackId: idSchema });
const playlistWriteSchema = z.object({ title: z.string().trim().min(1).max(100), description: z.string().trim().max(500).optional(), isPublic: z.boolean().default(false) });
const queueSchema = z.object({ tracks: z.array(referenceSchema).max(500) });
const genresSet = new Set<string>(MUSIC_GENRES);
const defaultUnavailable = (id: string) => ({
  provider: "audius", providerTrackId: id, title: "Unavailable track", artist: "Audius",
  permalink: `https://audius.co/${encodeURIComponent(id)}`, availability: "unavailable", eligible: false,
  reasonCode: "UNAVAILABLE", license: null, parentalWarning: false,
  attribution: { artist: "Audius", title: "Unavailable track", link: `https://audius.co/${encodeURIComponent(id)}` },
});

type MusicRouteDependencies = { enabled?: boolean; authorize?: RequestHandler; resolver?: MusicResolver; retentionDays?: number };

export function createMusicRouter(dependencies: MusicRouteDependencies = {}) {
  const router = Router();
  const enabled = dependencies.enabled ?? config.MUSIC_ACCESS_MODE === "private";
  const authorize = dependencies.authorize ?? requireMusicAccess;
  const resolver = dependencies.resolver ?? new MusicResolver(new AudiusProvider());
  const retentionDays = dependencies.retentionDays ?? config.HISTORY_RETENTION_DAYS;
  const limit = rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: "draft-8", legacyHeaders: false,
    message: { error: { code: "RATE_LIMITED", message: "Please wait a moment and try again." } } });
  router.use((_req, res, next) => {
    res.setHeader("Cache-Control", "private, no-store, max-age=0");
    res.setHeader("Pragma", "no-cache");
    if (!enabled) return void res.status(404).json({ error: { code: "MUSIC_NOT_AVAILABLE", message: "Music is not available yet." } });
    next();
  }, limit, authorize, requireCsrf);

  router.get("/genres", (_req, res) => res.json({ genres: MUSIC_GENRES }));
  router.get("/search", async (req, res) => {
    const parsed = z.object({ q: z.string().trim().min(2).max(100), type: z.enum(["tracks", "artists", "playlists"]).default("tracks"), ...pageSchema.shape }).safeParse(req.query);
    if (!parsed.success) return void res.status(400).json({ error: { code: "VALIDATION", message: "Enter a valid search." } });
    try {
      const { q, type, limit: count, offset } = parsed.data;
      if (type === "tracks") return void res.json({ type, results: (await resolver.searchTracks(q, count, offset)).map(toSpikeTrack) });
      if (type === "artists") return void res.json({ type, results: await resolver.searchArtists(q, count, offset) });
      const playlists = await resolver.searchPlaylists(q, count, offset);
      return void res.json({ type, results: playlists.map((playlist) => ({ ...playlist, tracks: playlist.tracks.map(toSpikeTrack) })) });
    } catch (error) { sendError(error, res); }
  });
  router.get("/trending", async (req, res) => {
    const parsed = z.object({ genre: z.string().optional(), time: z.enum(["week", "month", "year", "allTime"]).default("week") }).safeParse(req.query);
    if (!parsed.success || (parsed.data.genre && !genresSet.has(parsed.data.genre))) return void res.status(400).json({ error: { code: "VALIDATION", message: "Choose a supported genre and time range." } });
    try { res.json({ tracks: (await resolver.trending(parsed.data.genre, parsed.data.time)).map(toSpikeTrack) }); }
    catch (error) { sendError(error, res); }
  });
  router.get("/tracks/:id", async (req, res) => {
    const id = idSchema.safeParse(req.params["id"]);
    if (!id.success) return void res.status(400).json({ error: { code: "VALIDATION", message: "Track not found." } });
    try {
      const track = await resolver.resolve(id.data);
      if (!track) return void res.status(404).json({ error: { code: "UNAVAILABLE", message: "This track is unavailable." } });
      res.json({ track: toSpikeTrack(track) });
    } catch (error) { sendError(error, res); }
  });
  router.get("/tracks/:id/stream", async (req, res) => {
    const id = idSchema.safeParse(req.params["id"]);
    if (!id.success) return void res.status(400).json({ error: { code: "VALIDATION", message: "Track not found." } });
    try { const value = await resolver.resolveStream(id.data); res.json({ url: value.url }); }
    catch (error) { sendError(error, res); }
  });
  router.get("/artists/:id", async (req, res) => {
    const id = idSchema.safeParse(req.params["id"]);
    if (!id.success) return void res.status(400).json({ error: { code: "VALIDATION", message: "Artist not found." } });
    try {
      const artist = await resolver.getArtist(id.data);
      if (!artist) return void res.status(404).json({ error: { code: "NOT_FOUND", message: "Artist not found." } });
      const tracks = (await resolver.getArtistTracks(id.data)).map(toSpikeTrack);
      res.json({ artist, tracks });
    } catch (error) { sendError(error, res); }
  });
  router.get("/playlists/:id", async (req, res) => {
    const id = idSchema.safeParse(req.params["id"]);
    if (!id.success) return void res.status(400).json({ error: { code: "VALIDATION", message: "Playlist not found." } });
    try {
      const local = mongoose.Types.ObjectId.isValid(id.data) ? await Playlist.findById(id.data).lean() : null;
      if (local) {
        const userId = res.locals["musicUserId"] as string | undefined;
        if (!local.isPublic && local.owner.toString() !== userId) return void res.status(404).json({ error: { code: "NOT_FOUND", message: "Playlist not found." } });
        return void res.json({ playlist: { id: local._id.toString(), title: local.title, description: local.description, isPublic: local.isPublic, isOwner: local.owner.toString() === userId, tracks: await hydrateRefs(local.tracks, resolver) } });
      }
      const playlist = await resolver.getPlaylist(id.data);
      if (!playlist) return void res.status(404).json({ error: { code: "NOT_FOUND", message: "Playlist not found." } });
      res.json({ playlist: { ...playlist, isPublic: true, isOwner: false, tracks: playlist.tracks.map(toSpikeTrack) } });
    } catch (error) { sendError(error, res); }
  });

  router.get("/playlists", async (req, res) => {
    const visibility = z.enum(["mine", "public"]).default("mine").safeParse(req.query["visibility"]);
    if (!visibility.success) return void res.status(400).json({ error: { code: "VALIDATION", message: "Invalid playlist visibility." } });
    const userId = res.locals["musicUserId"] as string;
    const filter = visibility.data === "public" ? { isPublic: true } : { owner: userId };
    const playlists = await Playlist.find(filter).sort({ updatedAt: -1 }).limit(50).lean();
    res.json({ playlists: playlists.map((item) => ({ id: item._id.toString(), title: item.title, description: item.description, isPublic: item.isPublic, trackCount: item.tracks.length, updatedAt: item.updatedAt })) });
  });
  router.post("/playlists", async (req, res) => {
    const body = playlistWriteSchema.safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: { code: "VALIDATION", message: "Check the playlist details." } });
    const userId = res.locals["musicUserId"] as string;
    const playlist = await Playlist.create({ owner: userId, ...body.data, tracks: [] });
    res.status(201).json({ playlist: { id: playlist.id, title: playlist.title, description: playlist.description, isPublic: playlist.isPublic, tracks: [] } });
  });
  router.patch("/playlists/:id", async (req, res) => {
    const parsedId = idSchema.safeParse(req.params["id"]);
    const body = playlistWriteSchema.partial().safeParse(req.body);
    if (!parsedId.success || !body.success || !Object.keys(body.data).length || !mongoose.Types.ObjectId.isValid(parsedId.data)) return void res.status(400).json({ error: { code: "VALIDATION", message: "Check the playlist details." } });
    const playlist = await Playlist.findOneAndUpdate({ _id: parsedId.data, owner: res.locals["musicUserId"] }, { $set: body.data }, { new: true }).lean();
    if (!playlist) return void res.status(404).json({ error: { code: "NOT_FOUND", message: "Playlist not found." } });
    res.json({ playlist: { id: playlist._id.toString(), title: playlist.title, description: playlist.description, isPublic: playlist.isPublic, tracks: await hydrateRefs(playlist.tracks, resolver) } });
  });
  router.delete("/playlists/:id", async (req, res) => {
    const id = idSchema.safeParse(req.params["id"]);
    if (!id.success || !mongoose.Types.ObjectId.isValid(id.data)) return void res.status(400).json({ error: { code: "VALIDATION", message: "Playlist not found." } });
    const removed = await Playlist.findOneAndDelete({ _id: id.data, owner: res.locals["musicUserId"] });
    if (!removed) return void res.status(404).json({ error: { code: "NOT_FOUND", message: "Playlist not found." } });
    res.sendStatus(204);
  });
  router.post("/playlists/:id/tracks", async (req, res) => {
    const id = idSchema.safeParse(req.params["id"]);
    const body = referenceSchema.safeParse(req.body);
    if (!id.success || !body.success || !mongoose.Types.ObjectId.isValid(id.data)) return void res.status(400).json({ error: { code: "VALIDATION", message: "Track reference is invalid." } });
    const playlist = await Playlist.findOne({ _id: id.data, owner: res.locals["musicUserId"] });
    if (!playlist) return void res.status(404).json({ error: { code: "NOT_FOUND", message: "Playlist not found." } });
    playlist.tracks.push({ ...body.data, position: playlist.tracks.length } as never);
    await playlist.save();
    res.status(201).json({ tracks: await hydrateRefs(playlist.tracks, resolver) });
  });
  router.patch("/playlists/:id/tracks", async (req, res) => {
    const id = idSchema.safeParse(req.params["id"]);
    const body = z.object({ tracks: z.array(referenceSchema).max(500) }).safeParse(req.body);
    if (!id.success || !body.success || !mongoose.Types.ObjectId.isValid(id.data)) return void res.status(400).json({ error: { code: "VALIDATION", message: "Track order is invalid." } });
    const playlist = await Playlist.findOne({ _id: id.data, owner: res.locals["musicUserId"] });
    if (!playlist) return void res.status(404).json({ error: { code: "NOT_FOUND", message: "Playlist not found." } });
    playlist.tracks = body.data.tracks.map((track, position) => ({ ...track, position })) as never;
    await playlist.save();
    res.json({ tracks: await hydrateRefs(playlist.tracks, resolver) });
  });
  router.delete("/playlists/:id/tracks/:trackId", async (req, res) => {
    const id = idSchema.safeParse(req.params["id"]); const trackId = idSchema.safeParse(req.params["trackId"]);
    if (!id.success || !trackId.success || !mongoose.Types.ObjectId.isValid(id.data)) return void res.status(400).json({ error: { code: "VALIDATION", message: "Track reference is invalid." } });
    const playlist = await Playlist.findOne({ _id: id.data, owner: res.locals["musicUserId"] });
    if (!playlist) return void res.status(404).json({ error: { code: "NOT_FOUND", message: "Playlist not found." } });
    playlist.tracks = playlist.tracks.filter((item) => item.providerTrackId !== trackId.data).map((item, position) => ({ provider: item.provider, providerTrackId: item.providerTrackId, position })) as never;
    await playlist.save(); res.json({ tracks: await hydrateRefs(playlist.tracks, resolver) });
  });

  router.get("/likes", async (req, res) => {
    const page = pageSchema.safeParse(req.query); if (!page.success) return void res.status(400).json({ error: { code: "VALIDATION", message: "Invalid page." } });
    const likes = await Like.find({ user: res.locals["musicUserId"] }).sort({ createdAt: -1 }).skip(page.data.offset).limit(page.data.limit).lean();
    res.json({ tracks: await hydrateRefs(likes.map((like) => like.track), resolver) });
  });
  router.put("/likes/:id", async (req, res) => {
    const id = idSchema.safeParse(req.params["id"]); if (!id.success) return void res.status(400).json({ error: { code: "VALIDATION", message: "Track reference is invalid." } });
    await Like.updateOne({ user: res.locals["musicUserId"], "track.providerTrackId": id.data }, { $setOnInsert: { user: res.locals["musicUserId"], track: { provider: "audius", providerTrackId: id.data, position: 0 } } }, { upsert: true });
    res.sendStatus(204);
  });
  router.delete("/likes/:id", async (req, res) => {
    const id = idSchema.safeParse(req.params["id"]); if (!id.success) return void res.status(400).json({ error: { code: "VALIDATION", message: "Track reference is invalid." } });
    await Like.deleteOne({ user: res.locals["musicUserId"], "track.providerTrackId": id.data }); res.sendStatus(204);
  });
  router.get("/history", async (req, res) => {
    const page = pageSchema.safeParse(req.query); if (!page.success) return void res.status(400).json({ error: { code: "VALIDATION", message: "Invalid page." } });
    const cutoff = new Date(Date.now() - retentionDays * 86_400_000);
    await ListeningHistory.deleteMany({ user: res.locals["musicUserId"], listenedAt: { $lte: cutoff } });
    const history = await ListeningHistory.find({ user: res.locals["musicUserId"], listenedAt: { $gt: cutoff } }).sort({ listenedAt: -1 }).skip(page.data.offset).limit(page.data.limit).lean();
    res.json({ tracks: await hydrateRefs(history.map((entry) => entry.track), resolver) });
  });
  router.post("/history/:id", async (req, res) => {
    const id = idSchema.safeParse(req.params["id"]); if (!id.success) return void res.status(400).json({ error: { code: "VALIDATION", message: "Track reference is invalid." } });
    const userId = res.locals["musicUserId"] as string; const cutoff = new Date(Date.now() - retentionDays * 86_400_000);
    await ListeningHistory.deleteMany({ user: userId, listenedAt: { $lte: cutoff } });
    await ListeningHistory.create({ user: userId, track: { provider: "audius", providerTrackId: id.data, position: 0 } }); res.sendStatus(204);
  });
  router.delete("/history", async (_req, res) => { await ListeningHistory.deleteMany({ user: res.locals["musicUserId"] }); res.sendStatus(204); });
  router.get("/queue", async (_req, res) => {
    const state = await MusicQueue.findOne({ user: res.locals["musicUserId"] }).lean();
    res.json({ tracks: await hydrateRefs(state?.tracks ?? [], resolver) });
  });
  router.put("/queue", async (req, res) => {
    const body = queueSchema.safeParse(req.body); if (!body.success) return void res.status(400).json({ error: { code: "VALIDATION", message: "Queue is invalid." } });
    const tracks = body.data.tracks.map((track, position) => ({ ...track, position }));
    await MusicQueue.findOneAndUpdate({ user: res.locals["musicUserId"] }, { $set: { tracks } }, { upsert: true, new: true });
    res.json({ tracks: await hydrateRefs(tracks, resolver) });
  });
  return router;
}

async function hydrateRefs(refs: Array<{ providerTrackId: string }>, resolver: MusicResolver) {
  const hydrated = new Map<string, Record<string, unknown>>();
  for (let offset = 0; offset < refs.length; offset += 50) {
    const batch = refs.slice(offset, offset + 50);
    try {
      const tracks = await resolver.resolveMany(batch.map((ref) => ref.providerTrackId));
      for (const track of tracks) hydrated.set(track.providerTrackId, toSpikeTrack(track));
    } catch {
      for (const ref of batch) hydrated.set(ref.providerTrackId, { ...defaultUnavailable(ref.providerTrackId), reasonCode: "UPSTREAM_ERROR" });
    }
  }
  return refs.map((ref) => hydrated.get(ref.providerTrackId) ?? defaultUnavailable(ref.providerTrackId));
}

function sendError(error: unknown, res: import("express").Response) {
  if (error instanceof AudiusIneligibleTrackError) return void res.status(403).json({ error: { code: error.reasonCode, message: "This track is unavailable or restricted." } });
  if (error instanceof AudiusProviderError && error.code === "RATE_LIMITED") return void res.status(429).json({ error: { code: "RATE_LIMITED", message: "Please wait a moment and try again." } });
  if (error instanceof AudiusProviderError && error.code === "KEY_RESTRICTED") return void res.status(403).json({ error: { code: "KEY_RESTRICTED", message: "This track is restricted for playback." } });
  res.status(502).json({ error: { code: "UPSTREAM_ERROR", message: "Music is temporarily unavailable." } });
}
