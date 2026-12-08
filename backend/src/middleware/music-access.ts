import { createHmac, timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { config } from "../config/env.js";
import { User } from "../models/user.model.js";

export function isBetaAllowed(user: { email?: string | null; emailVerifiedAt?: Date | null; status?: string } | null, emails = config.BETA_ALLOWLIST) {
  if (!user?.email || !user.emailVerifiedAt || user.status !== "active") return false;
  return new Set(emails.split(",").map((email) => email.trim().toLowerCase()).filter(Boolean)).has(user.email.toLowerCase());
}

function getUserId(cookieHeader?: string) {
  const raw = cookieHeader?.match(/(?:^|;\s*)kal_access=([^;]+)/)?.[1];
  if (!raw) return null;
  try {
    const [payload, signature] = decodeURIComponent(raw).split(".");
    if (!payload || !signature) return null;
    const expected = createHmac("sha256", config.ACCESS_TOKEN_SECRET).update(payload).digest("base64url");
    if (signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
    const value = JSON.parse(Buffer.from(payload, "base64url").toString()) as { sub?: unknown; exp?: unknown };
    return typeof value.sub === "string" && typeof value.exp === "number" && value.exp > Date.now() ? value.sub : null;
  } catch {
    return null;
  }
}

export const requireMusicAccess: RequestHandler = async (req, res, next) => {
  const unavailable = () => res.status(404).json({ error: { code: "MUSIC_NOT_AVAILABLE", message: "Music is not available yet." } });
  if (config.MUSIC_ACCESS_MODE !== "private") return void unavailable();
  const id = getUserId(req.headers.cookie);
  if (!id) return void unavailable();
  try {
    const user = await User.findById(id).select("email emailVerifiedAt status").lean();
    if (!isBetaAllowed(user)) return void unavailable();
    res.locals["musicUserId"] = id;
    next();
  } catch {
    res.status(503).json({ error: { code: "MUSIC_UNAVAILABLE", message: "Music is temporarily unavailable." } });
  }
};
