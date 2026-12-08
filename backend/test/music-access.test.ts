import { describe, expect, it } from "vitest";
import { isBetaAllowed } from "../src/middleware/music-access.js";

describe("private music beta allowlist", () => {
  const allowed = { email: "Listener@example.com", emailVerifiedAt: new Date(), status: "active" };
  it("requires an active, verified account with a matching normalized email", () => {
    expect(isBetaAllowed(allowed, "other@example.com, listener@example.com")).toBe(true);
    expect(isBetaAllowed({ ...allowed, emailVerifiedAt: null }, "listener@example.com")).toBe(false);
    expect(isBetaAllowed({ ...allowed, status: "suspended" }, "listener@example.com")).toBe(false);
    expect(isBetaAllowed(allowed, "different@example.com")).toBe(false);
    expect(isBetaAllowed(null, "listener@example.com")).toBe(false);
  });
});
