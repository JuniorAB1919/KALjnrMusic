import { afterEach, describe, expect, it, vi } from "vitest";
import { musicService } from "@/lib/music-service";

afterEach(() => vi.restoreAllMocks());

describe("typed music service", () => {
  it("searches through the backend with credentials and no caching", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ type: "tracks", results: [] }), { status: 200 }),
      );
    await expect(musicService.search("highlife", "tracks")).resolves.toEqual({
      type: "tracks",
      results: [],
    });
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/music/search?q=highlife&type=tracks"),
      expect.objectContaining({ credentials: "include", cache: "no-store" }),
    );
  });
  it("maps beta gate and upstream errors consistently", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: "MUSIC_NOT_AVAILABLE", message: "Music is not available yet." },
        }),
        { status: 404 },
      ),
    );
    await expect(musicService.genres()).rejects.toMatchObject({
      code: "MUSIC_NOT_AVAILABLE",
      status: 404,
    });
  });
  it("does not turn backend stream links into track-list metadata", async () => {
    const output = await (async () => {
      const fetch = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValue(
          new Response(
            JSON.stringify({ results: [{ providerTrackId: "t", title: "Song", eligible: true }] }),
            { status: 200 },
          ),
        );
      const result = await musicService.search("song");
      expect(fetch).toHaveBeenCalledOnce();
      return result;
    })();
    expect(JSON.stringify(output)).not.toContain("url");
  });
});
