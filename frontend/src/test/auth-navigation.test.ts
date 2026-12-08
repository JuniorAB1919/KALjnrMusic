import { describe, expect, it, vi } from "vitest";
import {
  destinationAfterAuth,
  destinationForAuthenticatedUser,
  safeReturnTo,
} from "@/lib/auth-navigation";
import type { AuthUser } from "@/lib/auth-api";

const user: AuthUser = { id: "1", username: "listener", email: "listener@example.com" };

describe("auth navigation", () => {
  it("returns a same-origin destination safely and defaults to listener Home", () => {
    expect(destinationAfterAuth("/listen/explore?q=highlife#results")).toBe(
      "/listen/explore?q=highlife#results",
    );
    expect(destinationAfterAuth(undefined)).toBe("/listen");
    expect(safeReturnTo("https://evil.example/steal")).toBeUndefined();
    expect(safeReturnTo("//evil.example/steal")).toBeUndefined();
    expect(safeReturnTo("/login")).toBeUndefined();
  });

  it("redirects an authenticated visitor away from login and signup", () => {
    expect(destinationForAuthenticatedUser(user, "/listen/library")).toBe("/listen/library");
    expect(destinationForAuthenticatedUser(user)).toBe("/listen");
    expect(destinationForAuthenticatedUser(null)).toBeUndefined();
  });

  it("auth guard sends a visitor to login while preserving the requested route", async () => {
    vi.resetModules();
    vi.doMock("@/lib/auth-api", () => ({ getCurrentUser: vi.fn().mockResolvedValue(null) }));
    const { requireAuth } = await import("@/lib/require-auth");
    try {
      await requireAuth("/listen/history");
      throw new Error("Expected redirect");
    } catch (error) {
      expect(error).toMatchObject({
        options: { to: "/login", search: { returnTo: "/listen/history" } },
      });
    }
  });
});
