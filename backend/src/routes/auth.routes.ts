import { Router } from "express";
import rateLimit from "express-rate-limit";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import argon2 from "argon2";
import { z } from "zod";
import { config } from "../config/env.js";
import { User } from "../models/user.model.js";
import { RefreshToken } from "../models/refresh-token.model.js";
import { AuditLog } from "../models/audit-log.model.js";
import { csrfToken, requireCsrf } from "../middleware/csrf.js";
import { emailTemplate, mailer } from "../services/mailer.js";
import { sessionCookieOptions } from "../lib/auth-cookie-options.js";

export const authRouter = Router();
const limit = (max: number, windowMs = 15 * 60_000) => rateLimit({ windowMs, limit: max, standardHeaders: "draft-8", legacyHeaders: false });
const commonPasswords = new Set(["password123", "password1234", "qwerty12345", "letmein1234", "welcome1234", "1234567890", "password1!", "password123!", "iloveyou123", "admin123456", "qwertyuiop", "abc123456789", "football123", "monkey12345", "dragon12345", "sunshine123", "princess123", "charlie123", "trustno1!!", "correcthorsebatterystaple", "changeme1234", "login123456", "passw0rd123", "qazwsxedc123", "1q2w3e4r5t", "asdfghjkl123", "baseball123", "whatever1234", "starwars1234"]);
const passSchema = z
  .string()
  .min(10)
  .max(128)
  .refine((p) => /[A-Z]/.test(p) && /[0-9]/.test(p) && /[^A-Za-z0-9]/.test(p), "Password must include an uppercase letter, a number and a symbol")
  .refine((p) => !commonPasswords.has(p.toLowerCase()), "Choose a less common password");
const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
const randomToken = () => randomBytes(32).toString("base64url");
const ipHash = (ip?: string) => createHash("sha256").update(ip ?? "unknown").digest("hex").slice(0, 24);
const audit = (action: string, actor?: unknown, metadata?: Record<string, unknown>) => AuditLog.create({ action, targetType: "account", ...(actor ? { actor } : {}), ...(metadata ? { metadata } : {}) }).catch(() => undefined);
const origins = (config.CORS_ORIGINS ?? config.FRONTEND_ORIGIN).split(",").map((v) => v.trim());
const cookieBase = sessionCookieOptions(config.NODE_ENV, config.COOKIE_SAME_SITE, config.COOKIE_DOMAIN);
const setAccess = (res: import("express").Response, id: string) => {
  res.clearCookie("kal_access", { ...cookieBase, path: "/api/v1/auth" });
  const payload = Buffer.from(JSON.stringify({ sub: id, exp: Date.now() + 15 * 60_000 })).toString("base64url");
  const signature = createHmac("sha256", config.ACCESS_TOKEN_SECRET).update(payload).digest("base64url");
  res.cookie("kal_access", `${payload}.${signature}`, { ...cookieBase, path: "/api/v1", maxAge: 15 * 60_000 });
};
const setRefresh = (res: import("express").Response, token: string) => {
  res.clearCookie("kal_refresh", { ...cookieBase, path: "/api/v1/auth" });
  res.cookie("kal_refresh", token, { ...cookieBase, path: "/api/v1", maxAge: 30 * 86400_000 });
};
const clearSessionCookies = (res: import("express").Response) => {
  res.clearCookie("kal_access", { ...cookieBase, path: "/api/v1" });
  res.clearCookie("kal_refresh", { ...cookieBase, path: "/api/v1" });
  res.clearCookie("kal_access", { ...cookieBase, path: "/api/v1/auth" });
  res.clearCookie("kal_refresh", { ...cookieBase, path: "/api/v1/auth" });
};
function userId(req: import("express").Request): string | null {
  const raw = req.cookies?.kal_access ?? req.headers.cookie?.match(/(?:^|;\s*)kal_access=([^;]+)/)?.[1];
  if (!raw) return null;
  const [payload, signature] = decodeURIComponent(raw).split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", config.ACCESS_TOKEN_SECRET).update(payload).digest("base64url");
  if (signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try { const parsed = JSON.parse(Buffer.from(payload, "base64url").toString()) as { sub: string; exp: number }; return parsed.exp > Date.now() ? parsed.sub : null; } catch { return null; }
}
const emailSchema = z.string().email().max(254).transform((v) => v.trim().toLowerCase());
const usernameSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/).refine((v) => !["admin", "administrator", "api", "help", "login", "logout", "root", "support", "system", "www"].includes(v));

authRouter.get("/csrf", (_req, res) => { const value = csrfToken(); res.cookie("kal_csrf", value, { secure: config.NODE_ENV === "production", sameSite: config.COOKIE_SAME_SITE, httpOnly: false, path: "/", ...(config.COOKIE_DOMAIN ? { domain: config.COOKIE_DOMAIN } : {}) }); res.json({ csrfToken: value }); });
authRouter.use(requireCsrf);

authRouter.post("/register", limit(5), async (req, res) => {
  const body = z.object({ username: usernameSchema, email: emailSchema, password: passSchema, ageConfirmed: z.literal(true), termsAccepted: z.literal(true) }).safeParse(req.body);
  if (!body.success) return void res.status(400).json({ error: { code: "VALIDATION", message: "Check your details and password requirements." } });
  const { username, email, password } = body.data;
  const exists = await User.findOne({ $or: [{ email }, { username }] }).lean();
  if (exists) return void res.json({ message: "If registration can be completed, a verification email will be sent." });
  const token = randomToken();
  let user;
  try { user = await User.create({ username, email, passwordHash: await argon2.hash(password, { type: argon2.argon2id }), ageConfirmedAt: new Date(), termsAcceptedAt: new Date(), termsVersion: config.TERMS_VERSION, verificationTokenHash: tokenHash(token), verificationTokenExpiresAt: new Date(Date.now() + 86400_000) }); }
  catch { return void res.json({ message: "If registration can be completed, a verification email will be sent." }); }
  await audit("register", user._id, { ipHash: ipHash(req.ip) });
  const link = `${config.APP_BASE_URL ?? origins[0]}/verify-email?token=${encodeURIComponent(token)}`;
  try { await mailer.send({ to: email, ...emailTemplate("verify", link) }); } catch { /* generic response */ }
  res.json({ message: "If registration can be completed, a verification email will be sent." });
});

authRouter.post("/verify-email", limit(10), async (req, res) => {
  const body = z.object({ token: z.string().min(20).max(200) }).safeParse(req.body);
  if (!body.success) return void res.status(400).json({ error: { code: "INVALID_LINK", message: "This verification link is invalid or expired." } });
  const user = await User.findOneAndUpdate(
    { verificationTokenHash: tokenHash(body.data.token), verificationTokenExpiresAt: { $gt: new Date() } },
    { $set: { emailVerifiedAt: new Date(), verificationTokenHash: null, verificationTokenExpiresAt: null } },
    { new: true },
  );
  if (!user) return void res.status(400).json({ error: { code: "INVALID_LINK", message: "This verification link is invalid or expired." } });
  const refresh = randomToken();
  const familyId = randomBytes(16).toString("hex");
  await RefreshToken.create({ userId: user._id, tokenHash: tokenHash(refresh), familyId, expiresAt: new Date(Date.now() + 30 * 86400_000), userAgent: req.get("user-agent"), ipHash: ipHash(req.ip) });
  setAccess(res, user.id); setRefresh(res, refresh);
  await audit("email_verified", user._id); res.json({ message: "Email verified." });
});

authRouter.post("/resend-verification", limit(3, 3600_000), async (req, res) => {
  const body = z.object({ email: emailSchema }).safeParse(req.body);
  if (body.success) {
    const user = await User.findOne({ email: body.data.email, emailVerifiedAt: { $exists: false } });
    if (user && (!user.lastVerificationSentAt || Date.now() - user.lastVerificationSentAt.getTime() > 60_000)) {
      const token = randomToken(); user.verificationTokenHash = tokenHash(token); user.verificationTokenExpiresAt = new Date(Date.now() + 86400_000); user.lastVerificationSentAt = new Date(); await user.save();
      const link = `${config.APP_BASE_URL ?? origins[0]}/verify-email?token=${encodeURIComponent(token)}`;
      try { await mailer.send({ to: user.email, ...emailTemplate("verify", link) }); } catch { /* generic response */ }
    }
  }
  res.json({ message: "If the account needs verification, an email will be sent." });
});

authRouter.post("/login", limit(8), async (req, res) => {
  const body = z.object({ identity: z.string().trim().min(1).max(254), password: z.string().max(128) }).safeParse(req.body);
  if (!body.success) return void res.status(400).json({ error: { code: "VALIDATION", message: "Enter your email or username and password." } });
  const id = body.data.identity.toLowerCase();
  const user = await User.findOne({ $or: [{ email: id }, { username: id }] }).select("+passwordHash");
  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    return void res.status(423).json({ error: { code: "LOCKED", message: "Too many attempts. Try again later.", retryAfterSeconds: Math.ceil((user.lockedUntil.getTime() - Date.now()) / 1000) } });
  }
  const valid = await argon2.verify(user?.passwordHash ?? "$argon2id$v=19$m=65536,t=3,p=4$whZGNVC6JjOan5kafFhfhw$qmKD+0aLehEDeyZJzvh364oIJ7esjxR4hhzh7vioWSM", body.data.password).catch(() => false);
  if (!user || !valid || user.status !== "active") {
    if (user) { user.failedLoginCount += 1; if (user.failedLoginCount >= 5) { user.lockedUntil = new Date(Date.now() + 15 * 60_000); await audit("login_lockout", user._id, { ipHash: ipHash(req.ip) }); } await user.save(); }
    await audit("login_failure", user?._id, { ipHash: ipHash(req.ip) });
    const locked = Boolean(user?.lockedUntil && user.lockedUntil > new Date());
    return void res.status(locked ? 423 : 401).json({ error: { code: locked ? "LOCKED" : "INVALID_CREDENTIALS", message: locked ? "Too many attempts. Try again later." : "Incorrect email or password. Please try again.", ...(locked && user?.lockedUntil ? { retryAfterSeconds: Math.ceil((user.lockedUntil.getTime() - Date.now()) / 1000) } : {}) } });
  }
  if (!user.emailVerifiedAt) return void res.status(403).json({ error: { code: "VERIFY_EMAIL", message: "Verify your email before logging in." } });
  user.failedLoginCount = 0; user.lockedUntil = null; await user.save();
  const refresh = randomToken(); const familyId = randomBytes(16).toString("hex");
  await RefreshToken.create({ userId: user._id, tokenHash: tokenHash(refresh), familyId, expiresAt: new Date(Date.now() + 30 * 86400_000), userAgent: req.get("user-agent"), ipHash: ipHash(req.ip) });
  setAccess(res, user.id); setRefresh(res, refresh); await audit("login_success", user._id, { ipHash: ipHash(req.ip) });
  res.json({ user: { id: user.id, username: user.username, email: user.email } });
});

authRouter.post("/refresh", limit(20), async (req, res) => {
  const token = req.headers.cookie?.match(/(?:^|;\s*)kal_refresh=([^;]+)/)?.[1];
  if (!token) { clearSessionCookies(res); return void res.status(401).json({ error: { code: "SESSION_EXPIRED", message: "Please log in again." } }); }
  const hash = tokenHash(decodeURIComponent(token)); const current = await RefreshToken.findOne({ tokenHash: hash });
  if (!current || current.revokedAt || current.expiresAt <= new Date()) {
    if (current?.revokedAt) { await RefreshToken.updateMany({ familyId: current.familyId, revokedAt: null }, { revokedAt: new Date() }); await audit("session_reuse", current.userId); }
    clearSessionCookies(res); return void res.status(401).json({ error: { code: "SESSION_EXPIRED", message: "Please log in again." } });
  }
  const next = randomToken(); current.revokedAt = new Date(); current.replacedByHash = tokenHash(next); await current.save();
  await RefreshToken.create({ userId: current.userId, tokenHash: tokenHash(next), familyId: current.familyId, expiresAt: new Date(Date.now() + 30 * 86400_000), userAgent: req.get("user-agent"), ipHash: ipHash(req.ip) });
  setAccess(res, String(current.userId)); setRefresh(res, next); res.json({ message: "Session refreshed." });
});

authRouter.post("/logout", async (req, res) => {
  const token = req.headers.cookie?.match(/(?:^|;\s*)kal_refresh=([^;]+)/)?.[1];
  if (token) { const session = await RefreshToken.findOne({ tokenHash: tokenHash(decodeURIComponent(token)) }); if (session) { session.revokedAt = new Date(); await session.save(); await audit("session_revoked", session.userId); } }
  clearSessionCookies(res); res.json({ message: "Logged out." });
});

authRouter.get("/me", async (req, res) => {
  const id = userId(req); if (!id) return void res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Please log in." } });
  const user = await User.findById(id).select("username email role status emailVerifiedAt");
  if (!user || user.status !== "active") return void res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Please log in." } });
  res.json({ user: { id: String(user._id), username: user.username, email: user.email } });
});

authRouter.post("/forgot-password", limit(4), async (req, res) => {
  const body = z.object({ email: emailSchema }).safeParse(req.body);
  if (body.success) {
    const user = await User.findOne({ email: body.data.email });
    if (user && (!user.lastResetSentAt || Date.now() - user.lastResetSentAt.getTime() > 60_000)) { const token = randomToken(); user.resetTokenHash = tokenHash(token); user.resetTokenExpiresAt = new Date(Date.now() + 30 * 60_000); user.lastResetSentAt = new Date(); await user.save(); const link = `${config.APP_BASE_URL ?? origins[0]}/reset-password?token=${encodeURIComponent(token)}`; try { await mailer.send({ to: user.email, ...emailTemplate("reset", link) }); } catch { /* generic response */ } }
  }
  res.json({ message: "If an account exists, we have sent a reset link." });
});

authRouter.post("/reset-password", limit(8), async (req, res) => {
  const body = z.object({ token: z.string().min(20).max(200), password: passSchema }).safeParse(req.body);
  if (!body.success) return void res.status(400).json({ error: { code: "VALIDATION", message: "Choose a valid password of at least 10 characters." } });
  const user = await User.findOneAndUpdate(
    { resetTokenHash: tokenHash(body.data.token), resetTokenExpiresAt: { $gt: new Date() } },
    { $set: { passwordHash: await argon2.hash(body.data.password, { type: argon2.argon2id }), resetTokenHash: null, resetTokenExpiresAt: null, failedLoginCount: 0, lockedUntil: null } },
    { new: true },
  );
  if (!user) return void res.status(400).json({ error: { code: "INVALID_LINK", message: "This reset link is invalid or expired." } });
  await RefreshToken.updateMany({ userId: user._id, revokedAt: null }, { revokedAt: new Date() }); await audit("password_reset", user._id); await audit("session_revocation", user._id, { reason: "password_reset" }); clearSessionCookies(res);
  try { await mailer.send({ to: user.email, ...emailTemplate("changed") }); } catch { /* password is already reset */ }
  res.json({ message: "Password updated." });
});

authRouter.get("/export", (_req, res) => res.status(501).json({ error: { code: "NOT_IMPLEMENTED", message: "Data export is not implemented; this is a launch blocker." } }));
authRouter.delete("/account", (_req, res) => res.status(501).json({ error: { code: "NOT_IMPLEMENTED", message: "Account deletion is not implemented; this is a launch blocker." } }));
