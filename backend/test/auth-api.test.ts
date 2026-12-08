import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { AddressInfo } from "node:net";
import { createHash } from "node:crypto";
import { MongoMemoryServer } from "mongodb-memory-server";

const { sent, send } = vi.hoisted(() => {
  const sent: Array<{ to: string; subject: string; text: string; html: string }> = [];
  const send = vi.fn(async (mail: { to: string; subject: string; text: string; html: string }) => { sent.push(mail); });
  return { sent, send };
});
vi.mock("../src/services/mailer.js", () => ({
  mailer: { send },
  emailTemplate: (kind: string, link?: string) => ({ subject: kind, text: link ?? "", html: link ?? "" }),
}));

let baseUrl = "";
let server: import("node:http").Server;
let mongo: MongoMemoryServer;
let csrf = "";
let csrfCookie = "";
let User: typeof import("../src/models/user.model.js").User;
let RefreshToken: typeof import("../src/models/refresh-token.model.js").RefreshToken;
const email = "listener@example.com";
const password = "JazzM!x2026Secure";
const cookiePart = (value: string) => value.split(";")[0] ?? "";
async function post(path: string, body: Record<string, unknown>, extraCookie = "") {
  return fetch(`${baseUrl}/api/v1/auth/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-csrf-token": csrf, cookie: [csrfCookie, extraCookie].filter(Boolean).join("; ") },
    body: JSON.stringify(body),
  });
}
function tokenFromMail(index: number) {
  const link = sent[index]?.text;
  if (!link) throw new Error("Expected test mail link");
  return new URL(link).searchParams.get("token") ?? "";
}

beforeAll(async () => {
  process.env["NODE_ENV"] = "test";
  process.env["FRONTEND_ORIGIN"] = "http://localhost:5173";
  process.env["MONGODB_URI"] = "mongodb://127.0.0.1:27017/kaljnr_auth_test";
  mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } });
  process.env["MONGODB_URI"] = mongo.getUri();
  const mongoose = await import("mongoose");
  await mongoose.connect(mongo.getUri());
  ({ User } = await import("../src/models/user.model.js"));
  ({ RefreshToken } = await import("../src/models/refresh-token.model.js"));
  const { createApp } = await import("../src/app.js");
  server = createApp().listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const response = await fetch(`${baseUrl}/api/v1/auth/csrf`);
  csrf = (await response.json() as { csrfToken: string }).csrfToken;
  csrfCookie = cookiePart(response.headers.get("set-cookie") ?? "");
}, 120_000);

afterAll(async () => {
  if (server) await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  const mongoose = await import("mongoose");
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

describe("authentication API integration", () => {
  it("rejects missing CSRF tokens and NoSQL input", async () => {
    expect((await fetch(`${baseUrl}/api/v1/auth/logout`, { method: "POST" })).status).toBe(403);
    const response = await post("register", { username: { $ne: null }, email: { $ne: null }, password, ageConfirmed: true, termsAccepted: true });
    expect(response.status).toBe(400);
  });

  it("registers, verifies once, locks failed logins, rotates refresh tokens and revokes reuse", async () => {
    const registered = await post("register", { username: "listener_1", email, password, ageConfirmed: true, termsAccepted: true });
    expect(registered.status).toBe(200);
    expect(sent).toHaveLength(1);
    const verified = await post("verify-email", { token: tokenFromMail(0) });
    expect(verified.status).toBe(200);
    const verifyAccessCookie = verified.headers.getSetCookie().find((value) => value.startsWith("kal_access=") && value.includes("Path=/api/v1;")) ?? "";
    expect(verifyAccessCookie).toContain("HttpOnly");
    expect(verifyAccessCookie).not.toContain("Secure");
    expect((await fetch(`${baseUrl}/api/v1/auth/me`, { headers: { cookie: cookiePart(verifyAccessCookie) } })).status).toBe(200);
    expect((await post("verify-email", { token: tokenFromMail(0) })).status).toBe(400);

    for (let attempt = 0; attempt < 5; attempt++) expect((await post("login", { identity: email, password: "WrongPass1!" })).status).toBe(attempt === 4 ? 423 : 401);
    expect((await post("login", { identity: email, password })).status).toBe(423);
    await User.updateOne({ email }, { $set: { lockedUntil: new Date(Date.now() - 1000), failedLoginCount: 0 } });
    const login = await post("login", { identity: "listener_1", password });
    expect(login.status).toBe(200);
    const accessCookie = login.headers.getSetCookie().find((value) => value.startsWith("kal_access=") && value.includes("Path=/api/v1;")) ?? "";
    expect(accessCookie).toContain("HttpOnly");
    expect(accessCookie).toContain("Path=/api/v1");
    expect(accessCookie).toContain("SameSite=Lax");
    expect(accessCookie).not.toContain("Secure");
    expect(accessCookie).not.toContain("Domain=");
    const accessPart = cookiePart(accessCookie);
    const me = await fetch(`${baseUrl}/api/v1/auth/me`, { headers: { cookie: accessPart } });
    expect(me.status).toBe(200);
    expect((await me.json() as { user: { username: string } }).user.username).toBe("listener_1");
    const initialRefresh = cookiePart(login.headers.getSetCookie().find((value) => value.startsWith("kal_refresh=") && value.includes("Path=/api/v1;")) ?? "");
    const refreshResponse = await post("refresh", {}, initialRefresh);
    expect(refreshResponse.status).toBe(200);
    const rotatedRefresh = cookiePart(refreshResponse.headers.getSetCookie().find((value) => value.startsWith("kal_refresh=") && value.includes("Path=/api/v1;")) ?? "");
    expect(rotatedRefresh).not.toBe(initialRefresh);
    expect((await post("refresh", {}, initialRefresh)).status).toBe(401);
    const initialTokenHash = createHash("sha256").update(decodeURIComponent(initialRefresh.split("=")[1] ?? "")).digest("hex");
    const initialSession = await RefreshToken.findOne({ tokenHash: initialTokenHash });
    expect(initialSession).not.toBeNull();
    expect(await RefreshToken.countDocuments({ familyId: initialSession?.familyId, revokedAt: { $ne: null } })).toBe(2);
    expect((await post("login", { identity: email, password })).status).toBe(200);
  }, 60_000);

  it("resets the password with a single-use token and revokes sessions", async () => {
    expect((await post("forgot-password", { email })).status).toBe(200);
    const resetToken = tokenFromMail(1);
    const changed = await post("reset-password", { token: resetToken, password: "Another!SafePass2026" });
    expect(changed.status).toBe(200);
    expect((await post("reset-password", { token: resetToken, password: "Second!SafePass2026" })).status).toBe(400);
    expect(sent[2]?.subject).toBe("changed");
    expect(await RefreshToken.countDocuments({ revokedAt: null })).toBe(0);
  }, 30_000);

  it("applies the registration rate limit", async () => {
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 6; attempt++) statuses.push((await post("register", { username: "x", email: "bad", password, ageConfirmed: true, termsAccepted: true })).status);
    expect(statuses.at(-1)).toBe(429);
  });
});
