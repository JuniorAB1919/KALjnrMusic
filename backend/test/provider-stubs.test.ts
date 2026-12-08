import { describe, expect, it } from "vitest";

import { JamendoProvider } from "../src/services/music/jamendo.provider.js";

describe("unvalidated provider boundaries", () => {
  it("does not pretend Jamendo search is implemented", async () => {
    await expect(new JamendoProvider().search("test")).rejects.toThrow("not implemented");
  });
});
