import { describe, expect, it } from "vitest";

import { AudiusProvider } from "../src/services/music/audius.provider.js";
import { JamendoProvider } from "../src/services/music/jamendo.provider.js";
import { MusicResolver } from "../src/services/music/music-resolver.js";

describe("provider foundation stubs", () => {
  it("does not pretend Audius search is implemented", async () => {
    await expect(new AudiusProvider().search("test")).rejects.toThrow("not implemented");
  });

  it("does not pretend Jamendo search is implemented", async () => {
    await expect(new JamendoProvider().search("test")).rejects.toThrow("not implemented");
  });

  it("does not resolve tracks before provider validation", async () => {
    await expect(new MusicResolver([]).resolve("track-id", "GH")).rejects.toThrow("not implemented");
  });
});
