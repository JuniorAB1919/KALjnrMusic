import { randomBytes, timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";

export function csrfToken() { return randomBytes(32).toString("hex"); }
export const requireCsrf: RequestHandler = (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const cookie = req.headers.cookie?.match(/(?:^|;\s*)kal_csrf=([^;]+)/)?.[1];
  const header = req.get("x-csrf-token");
  if (!cookie || !header || cookie.length !== header.length || !timingSafeEqual(Buffer.from(cookie), Buffer.from(header))) {
    res.status(403).json({ error: { code: "CSRF", message: "Request could not be verified. Refresh and try again." } });
    return;
  }
  next();
};
