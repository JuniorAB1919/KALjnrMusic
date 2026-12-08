import "dotenv/config";

import { isIP } from "node:net";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  FRONTEND_ORIGIN: z.string().url(),
  MONGODB_URI: z.string().min(1),
  MONGODB_DNS_SERVERS: z.string().optional(),
  CORS_ORIGINS: z.string().optional(),
  APP_BASE_URL: z.string().url().optional(),
  RESEND_API_KEY: z.string().optional(),
  DEV_PRINT_EMAIL_LINKS: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
  PROVIDER_SPIKE_ENABLED: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
  AUDIUS_API_KEY: z.string().optional(),
  ADMIN_ALLOWLIST: z.string().default(""),
  MUSIC_ACCESS_MODE: z.enum(["off", "private"]).default("off"),
  BETA_ALLOWLIST: z.string().default(""),
  ALLOW_PRIVATE_BETA_IN_PRODUCTION: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
  HISTORY_RETENTION_DAYS: z.coerce.number().int().min(1).max(3650).default(90),
  EMAIL_FROM: z.string().optional(),
  COOKIE_DOMAIN: z.string().optional(),
  TERMS_VERSION: z.string().default("1.0"),
  ACCESS_TOKEN_SECRET: z.string().min(32).default("development-only-access-secret-change-me"),
  COOKIE_SAME_SITE: z.enum(["lax", "none", "strict"]).default("lax"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const fields = parsed.error.issues.map((issue) => issue.path.join(".") || "environment");
  throw new Error(`Invalid backend environment configuration: ${fields.join(", ")}`);
}

if (!parsed.data.MONGODB_URI.startsWith("mongodb://") && !parsed.data.MONGODB_URI.startsWith("mongodb+srv://")) {
  throw new Error("Invalid backend environment configuration: MONGODB_URI must use mongodb:// or mongodb+srv://");
}

const mongoDnsServers = parsed.data.MONGODB_DNS_SERVERS?.trim()
  ? parsed.data.MONGODB_DNS_SERVERS.split(",").map((server) => server.trim())
  : undefined;

if (mongoDnsServers?.some((server) => isIP(server) === 0)) {
  throw new Error("Invalid backend environment configuration: MONGODB_DNS_SERVERS must be comma-separated IPv4 or IPv6 addresses");
}

export const config = Object.freeze({ ...parsed.data, MONGODB_DNS_SERVERS: mongoDnsServers });

if (config.NODE_ENV === "production" && config.DEV_PRINT_EMAIL_LINKS) {
  throw new Error("Invalid backend environment configuration: DEV_PRINT_EMAIL_LINKS must be false in production");
}
if (config.NODE_ENV === "production" && config.PROVIDER_SPIKE_ENABLED) {
  throw new Error("Invalid backend environment configuration: PROVIDER_SPIKE_ENABLED must be false in production");
}
if ((config.PROVIDER_SPIKE_ENABLED || config.MUSIC_ACCESS_MODE === "private") && !config.AUDIUS_API_KEY) {
  throw new Error("Invalid backend environment configuration: AUDIUS_API_KEY is required when music access is enabled");
}
if (config.NODE_ENV === "production" && config.MUSIC_ACCESS_MODE === "private" && !config.ALLOW_PRIVATE_BETA_IN_PRODUCTION) {
  throw new Error("Invalid backend environment configuration: ALLOW_PRIVATE_BETA_IN_PRODUCTION=true is required for private music beta in production");
}
if (config.NODE_ENV === "production" && (!config.APP_BASE_URL || !config.RESEND_API_KEY || !config.EMAIL_FROM)) {
  throw new Error("Invalid backend environment configuration: APP_BASE_URL, RESEND_API_KEY and EMAIL_FROM are required in production");
}
if (config.NODE_ENV === "production" && config.ACCESS_TOKEN_SECRET === "development-only-access-secret-change-me") {
  throw new Error("Invalid backend environment configuration: ACCESS_TOKEN_SECRET must be configured in production");
}
