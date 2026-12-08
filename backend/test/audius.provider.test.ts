import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AudiusProvider,
  AudiusProviderError,
  normalizeAudiusTrack,
} from "../src/services/music/audius.provider.js";
import { evaluateAudiusEligibility } from "../src/services/music/music-resolver.js";

const apiKey = "server-only-test-api-key";
const goodTrack = {
  id: "track-123",
  title: "Midnight City",
  user: { name: "Artist", handle: "artist" },
  album: { title: "Night EP" },
  artwork: { "480x480": "https://cdn.example/art.jpg" },
  duration: 201,
  permalink: "https://audius.co/artist/midnight-city",
  genre: "Electronic",
  license: "CC BY",
  is_streamable: true,
  is_available: true,
  is_delete: false,
  is_unlisted: false,
  is_stream_gated: false,
  access: { stream: true },
  parental_warning_type: "explicit",
  copyright_line: "© Artist",
};
const response = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const facts = {
  isStreamable: true,
  isAvailable: true,
  isDeleted: false,
  isUnlisted: false,
  isStreamGated: false,
  accessStream: true,
};

describe("Audius normalization and eligibility", () => {
  it("normalizes the provider response to the track reference fields and attribution", () => {
    const track = normalizeAudiusTrack(goodTrack);
    expect(track).toMatchObject({
      provider: "audius",
      providerTrackId: "track-123",
      title: "Midnight City",
      artist: "Artist",
      album: "Night EP",
      artworkReference: "https://cdn.example/art.jpg",
      durationSeconds: 201,
      licenseType: "CC BY",
      availability: "available",
      attributionUrl: "https://audius.co/artist/midnight-city",
      attributionText: "Artist — Midnight City · © Artist",
      permalink: "https://audius.co/artist/midnight-city",
      parentalWarningType: "explicit",
    });
  });

  it("keeps attribution links on the canonical Audius origin", () => {
    expect(normalizeAudiusTrack({ ...goodTrack, permalink: "javascript:alert(1)" }).permalink).toBe(
      "https://audius.co/track-123",
    );
  });

  it.each([
    ["DELETED", { ...facts, isDeleted: true }],
    ["UNLISTED", { ...facts, isUnlisted: true }],
    ["GATED", { ...facts, isStreamGated: true }],
    ["UNAVAILABLE", { ...facts, isAvailable: false }],
    ["NOT_STREAMABLE", { ...facts, isStreamable: false }],
    ["NOT_STREAMABLE", { ...facts, accessStream: false }],
    ["KEY_RESTRICTED", { ...facts, allowedApiKeys: ["another-key"] }],
  ] as const)("blocks tracks with reason %s", (reason, input) => {
    expect(evaluateAudiusEligibility(input, apiKey)).toEqual({ eligible: false, reasonCode: reason });
  });

  it("allows only tracks that pass every server-side eligibility condition", () => {
    expect(evaluateAudiusEligibility({ ...facts, allowedApiKeys: [apiKey] }, apiKey)).toEqual({
      eligible: true,
      reasonCode: null,
    });
  });
});

describe("Audius REST client", () => {
  afterEach(() => vi.restoreAllMocks());

  it("uses the server-side key header and normal search parameters", async () => {
    const fetcher = vi.fn(async () => response({ data: [goodTrack] }));
    const provider = new AudiusProvider({ apiKey, fetcher });
    const tracks = await provider.searchTracks("afrobeats", 7, 4);
    const [url, init] = fetcher.mock.calls[0] ?? [];
    expect(new URL(String(url)).pathname).toBe("/v1/tracks/search");
    expect(new URL(String(url)).searchParams.get("query")).toBe("afrobeats");
    expect(new URL(String(url)).searchParams.get("limit")).toBe("7");
    expect(new URL(String(url)).searchParams.get("offset")).toBe("4");
    expect(new Headers(init?.headers).get("x-api-key")).toBe(apiKey);
    expect(tracks[0]?.providerTrackId).toBe("track-123");
  });

  it("batch-fetches saved references through the Audius tracks endpoint", async () => {
    const fetcher = vi.fn(async () => response({ data: [{ ...goodTrack, id: "one" }, { ...goodTrack, id: "two" }] }));
    const provider = new AudiusProvider({ apiKey, fetcher });
    const tracks = await provider.getTracks(["one", "two"]);
    const [url] = fetcher.mock.calls[0] ?? [];
    expect(new URL(String(url)).pathname).toBe("/v1/tracks");
    expect(new URL(String(url)).searchParams.getAll("id")).toEqual(["one", "two"]);
    expect(tracks.map((track) => track.providerTrackId)).toEqual(["one", "two"]);
  });

  it("retries a server error once with backoff and returns generic errors", async () => {
    const sleep = vi.fn(async () => undefined);
    const fetcher = vi.fn().mockResolvedValueOnce(response({ detail: apiKey }, 503)).mockResolvedValueOnce(response({ data: [] }));
    const provider = new AudiusProvider({ apiKey, fetcher, sleep });
    await expect(provider.searchTracks("jazz", 5, 0)).resolves.toEqual([]);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledOnce();

    const failed = new AudiusProvider({ apiKey, fetcher: vi.fn(async () => response({ detail: apiKey }, 400)) });
    await expect(failed.searchTracks("jazz")).rejects.toMatchObject({
      code: "UPSTREAM_ERROR",
      message: "Audius is unavailable right now.",
    });
  });

  it("resolves no_redirect stream links without returning the API key", async () => {
    const link = "https://media.example/track.mp3?sig=not-a-provider-key";
    const fetcher = vi.fn(async () => response({ data: link }));
    const provider = new AudiusProvider({ apiKey, fetcher });
    await expect(provider.resolveStream("track-123")).resolves.toBe(link);
    const [url, init] = fetcher.mock.calls[0] ?? [];
    expect(new URL(String(url)).searchParams.get("no_redirect")).toBe("true");
    expect(new URL(String(url)).searchParams.get("api_key")).toBe(apiKey);
    expect(new Headers(init?.headers).get("x-api-key")).toBe(apiKey);
  });

  it("refuses to hand out a stream URL containing the API key and never logs it", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const provider = new AudiusProvider({
      apiKey,
      fetcher: vi.fn(async () => response({ data: `https://media.example/track?api_key=${apiKey}` })),
    });
    await expect(provider.resolveStream("track-123")).rejects.toMatchObject({ code: "API_KEY_LEAK" });
    expect(error).not.toHaveBeenCalled();
    expect(info).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("maps a refused stream call to KEY_RESTRICTED", async () => {
    const provider = new AudiusProvider({ apiKey, fetcher: vi.fn(async () => response({}, 403)) });
    await expect(provider.resolveStream("track-123")).rejects.toBeInstanceOf(AudiusProviderError);
    await expect(provider.resolveStream("track-123")).rejects.toMatchObject({ code: "KEY_RESTRICTED" });
  });

  it("opens a short circuit after repeated upstream failures", async () => {
    const fetcher = vi.fn(async () => response({ detail: "unavailable" }, 503));
    const provider = new AudiusProvider({ apiKey, fetcher, sleep: async () => undefined });
    for (let attempt = 0; attempt < 3; attempt++) await expect(provider.searchTracks("jazz")).rejects.toMatchObject({ code: "UPSTREAM_ERROR" });
    const calls = fetcher.mock.calls.length;
    await expect(provider.searchTracks("jazz")).rejects.toMatchObject({ code: "UPSTREAM_ERROR" });
    expect(fetcher).toHaveBeenCalledTimes(calls);
  });
});
