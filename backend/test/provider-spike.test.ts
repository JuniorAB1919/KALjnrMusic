import express from "express";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { isProviderSpikeAdmin } from "../src/middleware/provider-spike-admin.js";
import { AudiusProvider } from "../src/services/music/audius.provider.js";
import { MusicResolver } from "../src/services/music/music-resolver.js";
import { createProviderSpikeRouter } from "../src/routes/provider-spike.routes.js";

const apiKey = "server-only-test-api-key";
const publicTrack = {
  id: "track-123",
  title: "Test track",
  user: { name: "Test artist", handle: "artist" },
  permalink: "https://audius.co/artist/test-track",
  license: "CC BY",
  is_streamable: true,
  is_available: true,
  is_delete: false,
  is_unlisted: false,
  is_stream_gated: false,
  access: { stream: true },
};
const response = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const authorize: import("express").RequestHandler = (_req, _res, next) => next();

async function withRouter(router: express.Router, run: (baseUrl: string) => Promise<void>) {
  const app = express().use(router);
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

describe("private provider spike access", () => {
  it("requires an active, verified account on the email allowlist", () => {
    const allowed = { email: "Spike.Owner@example.com", emailVerifiedAt: new Date(), status: "active" };
    expect(isProviderSpikeAdmin(allowed, "other@example.com, spike.owner@example.com")).toBe(true);
    expect(isProviderSpikeAdmin({ ...allowed, emailVerifiedAt: null }, "spike.owner@example.com")).toBe(false);
    expect(isProviderSpikeAdmin({ ...allowed, status: "suspended" }, "spike.owner@example.com")).toBe(false);
    expect(isProviderSpikeAdmin(allowed, "other@example.com")).toBe(false);
    expect(isProviderSpikeAdmin(null, "spike.owner@example.com")).toBe(false);
  });

  it("returns 404 from all spike routes when disabled", async () => {
    const router = createProviderSpikeRouter({ enabled: false, authorize });
    await withRouter(router, async (baseUrl) => {
      expect((await fetch(`${baseUrl}/status`)).status).toBe(404);
      expect((await fetch(`${baseUrl}/search?q=test`)).status).toBe(404);
    });
  });

  it("returns normalized eligibility and attribution for admin searches", async () => {
    const provider = new AudiusProvider({ apiKey, fetcher: vi.fn(async () => response({ data: [publicTrack] })) });
    const resolver = new MusicResolver(provider, apiKey);
    const router = createProviderSpikeRouter({ enabled: true, provider, resolver, authorize });
    await withRouter(router, async (baseUrl) => {
      const result = await fetch(`${baseUrl}/search?q=afrobeats&limit=2`);
      expect(result.status).toBe(200);
      expect(result.headers.get("cache-control")).toContain("no-store");
      const body = await result.json() as { tracks: Array<Record<string, unknown>> };
      expect(body.tracks[0]).toMatchObject({
        providerTrackId: "track-123",
        eligible: true,
        reasonCode: null,
        license: "CC BY",
        attribution: {
          artist: "Test artist",
          title: "Test track",
          link: "https://audius.co/artist/test-track",
        },
      });
    });
  });

  it("rejects an ineligible track with its explicit reason and does not request a stream", async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) =>
      String(input).endsWith("/stream?no_redirect=true&api_key=" + apiKey)
        ? response({ data: "https://media.example/audio.mp3" })
        : response({ data: { ...publicTrack, is_stream_gated: true } }),
    );
    const provider = new AudiusProvider({ apiKey, fetcher });
    const resolver = new MusicResolver(provider, apiKey);
    const router = createProviderSpikeRouter({ enabled: true, provider, resolver, authorize });
    await withRouter(router, async (baseUrl) => {
      const result = await fetch(`${baseUrl}/tracks/track-123/stream`);
      expect(result.status).toBe(403);
      expect(await result.json()).toMatchObject({ error: { code: "GATED" } });
      expect(fetcher).toHaveBeenCalledOnce();
    });
  });

  it("returns safe, non-cacheable stream links for eligible tracks", async () => {
    const streamUrl = "https://media.example/audio.mp3?signature=safe";
    const fetcher = vi.fn(async (input: RequestInfo | URL) =>
      String(input).includes("/stream?") ? response({ data: streamUrl }) : response({ data: publicTrack }),
    );
    const provider = new AudiusProvider({ apiKey, fetcher });
    const resolver = new MusicResolver(provider, apiKey);
    const router = createProviderSpikeRouter({ enabled: true, provider, resolver, authorize });
    await withRouter(router, async (baseUrl) => {
      const result = await fetch(`${baseUrl}/tracks/track-123/stream`);
      expect(result.status).toBe(200);
      expect(result.headers.get("cache-control")).toContain("no-store");
      expect(await result.json()).toEqual({ url: streamUrl });
    });
  });

  it("maps upstream failures to generic messages without logging secrets or URLs", async () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const infoLog = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const provider = new AudiusProvider({ apiKey, fetcher: vi.fn(async () => response({ detail: apiKey }, 502)), sleep: async () => undefined });
    const resolver = new MusicResolver(provider, apiKey);
    const router = createProviderSpikeRouter({ enabled: true, provider, resolver, authorize });
    await withRouter(router, async (baseUrl) => {
      const result = await fetch(`${baseUrl}/search?q=afrobeats`);
      expect(result.status).toBe(502);
      expect(await result.json()).toEqual({ error: { code: "UPSTREAM_ERROR", message: "Audius is unavailable right now." } });
      expect(errorLog).not.toHaveBeenCalled();
      expect(infoLog).not.toHaveBeenCalled();
    });
  });
});

afterEach(() => vi.restoreAllMocks());
