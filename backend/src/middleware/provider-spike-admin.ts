import { createHmac, timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { config } from "../config/env.js";
import { User } from "../models/user.model.js";

type ProviderAdminCandidate = {
  email?: string | null;
  emailVerifiedAt?: Date | null;
  status?: string;
};

export function isProviderSpikeAdmin(
  user: ProviderAdminCandidate | null | undefined,
  allowlist = config.ADMIN_ALLOWLIST,
): boolean {
  if (!user || user.status !== "active" || !user.email || !user.emailVerifiedAt) return false;
  const allowed = new Set(allowlist.split(",").map((email) => email.trim().toLowerCase()).filter(Boolean));
  return allowed.has(user.email.toLowerCase());
}

function accessTokenUserId(cookieHeader: string | undefined): string | null {
  const raw = cookieHeader?.match(/(?:^|;\s*)kal_access=([^;]+)/)?.[1];
  if (!raw) return null;
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  const [payload, signature] = decoded.split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", config.ACCESS_TOKEN_SECRET).update(payload).digest("base64url");
  if (signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString()) as { sub?: unknown; exp?: unknown };
    return typeof parsed.sub === "string" && typeof parsed.exp === "number" && parsed.exp > Date.now()
      ? parsed.sub
      : null;
  } catch {
    return null;
  }
}

export const requireProviderSpikeAdmin: RequestHandler = async (req, res, next) => {
  const id = accessTokenUserId(req.headers.cookie);
  if (!id) {
    res.status(404).json({ error: { message: "Not found" } });
    return;
  }
  try {
    const user = await User.findById(id).select("email emailVerifiedAt status").lean();
    if (!isProviderSpikeAdmin(user)) {
      res.status(404).json({ error: { message: "Not found" } });
      return;
    }
    next();
  } catch {
    next(new Error("Provider spike authorization failed"));
  }
};
