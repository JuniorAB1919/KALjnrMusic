import express, { type RequestHandler } from "express";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createMusicRouter, MUSIC_GENRES } from "../src/routes/music.routes.js";
import type { MusicResolver } from "../src/services/music/music-resolver.js";

const userId = "665000000000000000000001";
const allow: RequestHandler = (_req, res, next) => { res.locals["musicUserId"] = userId; next(); };
const track = {
  provider: "audius", providerTrackId: "t-1", title: "Highlife Song", artist: "Artist", permalink: "https://audius.co/a/t",
  availability: "available", eligible: true, reasonCode: null, parentalWarning: false, licenseType: "CC BY",
};
let mongo: MongoMemoryServer;
let server: import("node:http").Server;
let baseUrl = "";
let Playlist: typeof import("../src/models/playlist.model.js").Playlist;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } });
  const mongoose = await import("mongoose");
  await mongoose.connect(mongo.getUri());
  ({ Playlist } = await import("../src/models/playlist.model.js"));
}, 120_000);
afterAll(async () => {
  if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  const mongoose = await import("mongoose");
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

async function start(resolver: Partial<MusicResolver>) {
  if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  const router = createMusicRouter({ enabled: true, authorize: allow, resolver: resolver as MusicResolver });
  const app = express().use(express.json()).use(router);
  server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", () => {
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    resolve();
  }));
}

describe("private music API", () => {
  it("returns a not-available state when beta mode is off", async () => {
    const router = createMusicRouter({ enabled: false, authorize: allow });
    const app = express().use(router);
    const disabled = app.listen(0);
    await new Promise<void>((resolve) => disabled.once("listening", resolve));
    const url = `http://127.0.0.1:${(disabled.address() as AddressInfo).port}/genres`;
    const result = await fetch(url);
    expect(result.status).toBe(404);
    expect(await result.json()).toMatchObject({ error: { code: "MUSIC_NOT_AVAILABLE" } });
    await new Promise<void>((resolve) => disabled.close(() => resolve()));
  });

  it("returns fixed genres and validated live search results without stream URLs", async () => {
    const resolver = {
      searchTracks: vi.fn(async () => [track]),
      searchArtists: vi.fn(async () => [{ id: "a1", name: "Artist", handle: "artist", permalink: "https://audius.co/artist" }]),
      searchPlaylists: vi.fn(async () => []),
    };
    await start(resolver);
    const genres = await fetch(`${baseUrl}/genres`);
    expect((await genres.json()).genres).toEqual(MUSIC_GENRES);
    const csrf = await fetch(`${baseUrl}/playlists`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "No CSRF" }) });
    expect(csrf.status).toBe(403);
    const invalid = await fetch(`${baseUrl}/search?q=a`);
    expect(invalid.status).toBe(400);
    const result = await fetch(`${baseUrl}/search?q=highlife&type=tracks`);
    expect(result.status).toBe(200);
    const body = await result.json() as { results: Array<Record<string, unknown>> };
    expect(body.results[0]).toMatchObject({ eligible: true, license: "CC BY", attribution: { artist: "Artist" } });
    expect(JSON.stringify(body)).not.toContain("streamUrl");
    expect(JSON.stringify(body)).not.toContain("server-only-test-api-key");
    expect(JSON.stringify(body)).not.toContain("media.example");
  });

  it("enforces playlist ownership and stores only IDs plus positions", async () => {
    await Playlist.deleteMany({});
    const otherUser = "665000000000000000000002";
    const privateList = await Playlist.create({ owner: otherUser, title: "Private", tracks: [{ provider: "audius", providerTrackId: "ref-1", position: 0 }] });
    await start({});
    const get = await fetch(`${baseUrl}/playlists/${privateList.id}`);
    expect(get.status).toBe(404);
    const edit = await fetch(`${baseUrl}/playlists/${privateList.id}`, { method: "PATCH", headers: { "content-type": "application/json", cookie: "kal_csrf=test", "x-csrf-token": "test" }, body: JSON.stringify({ title: "Taken" }) });
    expect(edit.status).toBe(404);
    const saved = await Playlist.findById(privateList.id).lean();
    expect(saved?.tracks[0]).toMatchObject({ provider: "audius", providerTrackId: "ref-1", position: 0 });
    expect(saved?.tracks[0]).not.toHaveProperty("title");
  });
});
