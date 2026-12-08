import { describe, expect, it } from "vitest";
import { nextPlayableIndex } from "@/lib/music-player-state";
import type { MusicTrack } from "@/lib/music-types";

const track = (id: string, eligible = true, parentalWarning = false): MusicTrack => ({
  provider: "audius",
  providerTrackId: id,
  title: id,
  artist: "Artist",
  permalink: "https://audius.co/a",
  availability: eligible ? "available" : "unavailable",
  eligible,
  reasonCode: eligible ? null : "GATED",
  parentalWarning,
  attribution: { artist: "Artist", title: id, link: "https://audius.co/a" },
});

describe("music player queue state", () => {
  it("skips ineligible tracks and wraps for repeat all", () => {
    const tracks = [track("one"), track("blocked", false), track("three")];
    expect(nextPlayableIndex(tracks, 0, { repeat: "off", shuffle: false })).toBe(2);
    expect(nextPlayableIndex(tracks, 2, { repeat: "off", shuffle: false })).toBeNull();
    expect(nextPlayableIndex(tracks, 2, { repeat: "all", shuffle: false })).toBe(0);
  });
  it("repeats one after a track ends and gives shuffle a deterministic eligible choice", () => {
    const tracks = [track("one"), track("blocked", false), track("three")];
    expect(nextPlayableIndex(tracks, 0, { repeat: "one", shuffle: false, automatic: true })).toBe(
      0,
    );
    expect(nextPlayableIndex(tracks, 0, { repeat: "off", shuffle: true, random: () => 0 })).toBe(2);
  });
  it("does not automatically start a parental-warning track", () => {
    expect(
      nextPlayableIndex([track("one"), track("warning", true, true), track("three")], 0, {
        repeat: "off",
        shuffle: false,
        automatic: true,
      }),
    ).toBe(2);
  });
});
