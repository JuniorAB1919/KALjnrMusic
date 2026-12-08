import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { config } from "../config/env.js";
import { requireProviderSpikeAdmin } from "../middleware/provider-spike-admin.js";
import { AudiusProvider, AudiusProviderError } from "../services/music/audius.provider.js";
import {
  AudiusIneligibleTrackError,
  MusicResolver,
  toSpikeTrack,
} from "../services/music/music-resolver.js";

const querySchema = z.object({
  q: z.string().trim().min(2).max(100),
  limit: z.coerce.number().int().min(1).max(25).default(10),
  offset: z.coerce.number().int().min(0).max(1_000).default(0),
});
const idSchema = z.string().trim().min(1).max(200);

type SpikeRouteDependencies = {
  enabled?: boolean;
  provider?: AudiusProvider;
  resolver?: MusicResolver;
  authorize?: import("express").RequestHandler;
};

export function createProviderSpikeRouter(dependencies: SpikeRouteDependencies = {}) {
  const router = Router();
  const enabled = dependencies.enabled ?? config.PROVIDER_SPIKE_ENABLED;
  const provider = dependencies.provider ?? new AudiusProvider();
  const resolver = dependencies.resolver ?? new MusicResolver(provider);
  const authorize = dependencies.authorize ?? requireProviderSpikeAdmin;
  const rateLimit = globalThisRateLimit();

  router.use((_req, res, next) => {
    if (!enabled) {
      res.status(404).json({ error: { message: "Not found" } });
      return;
    }
    res.setHeader("Cache-Control", "no-store, private, max-age=0");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    next();
  });
  router.use(rateLimit);
  router.use(authorize);

  router.get("/status", (_req, res) => res.sendStatus(204));

  router.get("/search", async (req, res) => {
    const parsed = querySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: { code: "VALIDATION", message: "Enter a search term." } });
      return;
    }
    try {
      const tracks = await resolver.searchTracks(parsed.data.q, parsed.data.limit, parsed.data.offset);
      res.json({ tracks: tracks.map(toSpikeTrack) });
    } catch (error) {
      sendProviderError(error, res);
    }
  });

  router.get("/tracks/:id/stream", async (req, res) => {
    const id = idSchema.safeParse(req.params["id"]);
    if (!id.success) {
      res.status(400).json({ error: { code: "VALIDATION", message: "Track not found." } });
      return;
    }
    try {
      const { url } = await resolver.resolveStream(id.data);
      res.json({ url });
    } catch (error) {
      sendProviderError(error, res);
    }
  });

  return router;
}

function globalThisRateLimit() {
  return rateLimit({
    windowMs: 60_000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: { code: "RATE_LIMITED", message: "Please wait before trying again." } },
  });
}

function sendProviderError(error: unknown, res: import("express").Response) {
  if (error instanceof AudiusIneligibleTrackError) {
    res.status(403).json({
      error: {
        code: error.reasonCode,
        message: "This track is unavailable for this test.",
      },
    });
    return;
  }
  if (error instanceof AudiusProviderError) {
    if (error.code === "API_KEY_LEAK") {
      res.status(502).json({ error: { code: "UPSTREAM_ERROR", message: "Audius is unavailable right now." } });
      return;
    }
    const status = error.code === "RATE_LIMITED" ? 429 : error.code === "KEY_RESTRICTED" ? 403 : 502;
    res.status(status).json({
      error: {
        code: error.code,
        message: error.code === "RATE_LIMITED" ? "Please wait before trying again." : "Audius is unavailable right now.",
      },
    });
    return;
  }
  res.status(502).json({ error: { code: "UPSTREAM_ERROR", message: "Audius is unavailable right now." } });
}
