import { afterEach, describe, expect, it, vi } from "vitest";

describe("environment safety guards", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("refuses server startup in production when dev email links are enabled", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("FRONTEND_ORIGIN", "https://music.example.com");
    vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:27017/kaljnr_music");
    vi.stubEnv("APP_BASE_URL", "https://music.example.com");
    vi.stubEnv("RESEND_API_KEY", "re_test_only");
    vi.stubEnv("EMAIL_FROM", "KALjnr MUSIC <accounts@example.com>");
    vi.stubEnv("ACCESS_TOKEN_SECRET", "a-production-secret-that-is-long-enough");
    vi.stubEnv("DEV_PRINT_EMAIL_LINKS", "true");
    vi.resetModules();

    await expect(import("../src/server.ts")).rejects.toThrow(
      "DEV_PRINT_EMAIL_LINKS must be false in production",
    );
  }, 20_000);

  it("refuses server startup in production when the provider spike is enabled", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("FRONTEND_ORIGIN", "https://music.example.com");
    vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:27017/kaljnr_music");
    vi.stubEnv("APP_BASE_URL", "https://music.example.com");
    vi.stubEnv("RESEND_API_KEY", "re_test_only");
    vi.stubEnv("EMAIL_FROM", "KALjnr MUSIC <accounts@example.com>");
    vi.stubEnv("ACCESS_TOKEN_SECRET", "a-production-secret-that-is-long-enough");
    vi.stubEnv("DEV_PRINT_EMAIL_LINKS", "false");
    vi.stubEnv("PROVIDER_SPIKE_ENABLED", "true");
    vi.stubEnv("AUDIUS_API_KEY", "test-audius-key");
    vi.resetModules();

    await expect(import("../src/server.ts")).rejects.toThrow(
      "PROVIDER_SPIKE_ENABLED must be false in production",
    );
  }, 20_000);

  it("refuses private beta in production unless it is explicitly allowed", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("FRONTEND_ORIGIN", "https://music.example.com");
    vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:27017/kaljnr_music");
    vi.stubEnv("APP_BASE_URL", "https://music.example.com");
    vi.stubEnv("RESEND_API_KEY", "re_test_only");
    vi.stubEnv("EMAIL_FROM", "KALjnr MUSIC <accounts@example.com>");
    vi.stubEnv("ACCESS_TOKEN_SECRET", "a-production-secret-that-is-long-enough");
    vi.stubEnv("DEV_PRINT_EMAIL_LINKS", "false");
    vi.stubEnv("PROVIDER_SPIKE_ENABLED", "false");
    vi.stubEnv("MUSIC_ACCESS_MODE", "private");
    vi.stubEnv("AUDIUS_API_KEY", "test-audius-key");
    vi.stubEnv("ALLOW_PRIVATE_BETA_IN_PRODUCTION", "false");
    vi.resetModules();

    await expect(import("../src/config/env.js")).rejects.toThrow("ALLOW_PRIVATE_BETA_IN_PRODUCTION=true");
  }, 20_000);
});
