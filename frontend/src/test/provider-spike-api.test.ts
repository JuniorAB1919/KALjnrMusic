import { afterEach, describe, expect, it, vi } from "vitest";
import { ProviderSpikeError, searchProviderTracks } from "@/lib/provider-spike-api";

describe("private provider spike API client", () => {
  afterEach(() => vi.restoreAllMocks());

  it("sends cookie credentials without caching and normalizes generic failures", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: "UPSTREAM_ERROR", message: "Audius is unavailable right now." },
        }),
        { status: 502 },
      ),
    );
    await expect(searchProviderTracks("afrobeats")).rejects.toBeInstanceOf(ProviderSpikeError);
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      credentials: "include",
      cache: "no-store",
    });
  });
});
