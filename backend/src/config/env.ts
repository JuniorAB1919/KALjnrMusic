import "dotenv/config";

import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  FRONTEND_ORIGIN: z.string().url(),
  MONGODB_URI: z.string().min(1),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const fields = parsed.error.issues.map((issue) => issue.path.join(".") || "environment");
  throw new Error(`Invalid backend environment configuration: ${fields.join(", ")}`);
}

if (!parsed.data.MONGODB_URI.startsWith("mongodb://") && !parsed.data.MONGODB_URI.startsWith("mongodb+srv://")) {
  throw new Error("Invalid backend environment configuration: MONGODB_URI must use mongodb:// or mongodb+srv://");
}

export const config = Object.freeze(parsed.data);
