import { describe, expect, it } from "vitest";
import { sessionCookieOptions } from "../src/lib/auth-cookie-options.js";

describe("session cookie attributes", () => {
  it("uses localhost-compatible development cookies and secure production cookies", () => {
    const development = sessionCookieOptions("development", "lax", "");
    expect(development).toEqual({ httpOnly: true, secure: false, sameSite: "lax" });
    expect(development).not.toHaveProperty("domain");

    const production = sessionCookieOptions("production", "none", ".example.com");
    expect(production).toEqual({ httpOnly: true, secure: true, sameSite: "none", domain: ".example.com" });
  });
});
