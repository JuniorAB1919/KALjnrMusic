import { beforeEach, describe, expect, it, vi } from "vitest";
import { authFormPayload, authRequest } from "@/lib/auth-api";

describe("auth API client", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });
  it("sends credentials and double-submit CSRF data, then maps server errors", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ csrfToken: "csrf-value" }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { code: "LOCKED", message: "Locked" } }), {
          status: 423,
        }),
      );
    await expect(
      authRequest("login", { identity: "listener", password: "bad" }),
    ).rejects.toMatchObject({ code: "LOCKED", status: 423 });
    expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({
      credentials: "include",
      headers: { "x-csrf-token": "csrf-value" },
    });
  });
  it("maps the visible form fields to the API contract", () => {
    expect(
      authFormPayload.signup({
        username: "listener",
        email: "a@example.com",
        password: "Password1!x",
        age: true,
        terms: true,
      }),
    ).toEqual({
      username: "listener",
      email: "a@example.com",
      password: "Password1!x",
      ageConfirmed: true,
      termsAccepted: true,
    });
    expect(authFormPayload.login("listener", "Password1!")).toEqual({
      identity: "listener",
      password: "Password1!",
    });
    expect(authFormPayload.resetPassword("opaque-token", "Password2!x")).toEqual({
      token: "opaque-token",
      password: "Password2!x",
    });
  });
});
