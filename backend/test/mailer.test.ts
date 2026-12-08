import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("resend", () => ({ Resend: class { emails = { send }; } }));

describe("Resend mailer", () => {
  beforeEach(() => {
    send.mockReset().mockResolvedValue({ error: null });
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("FRONTEND_ORIGIN", "http://localhost:5173");
    vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:27017/mailer_test");
    vi.stubEnv("RESEND_API_KEY", "re_test_mock_only");
    vi.stubEnv("EMAIL_FROM", "KALjnr MUSIC <test@example.com>");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.resetModules();
  });
  it("sends short text and HTML through the mocked Resend client", async () => {
    vi.resetModules();
    const { emailTemplate, mailer } = await import("../src/services/mailer.js");
    const template = emailTemplate("reset", "https://app.example/reset-password?token=mock-token");
    await mailer.send({ to: "listener@example.com", ...template });
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0]?.[0]).toMatchObject({ to: "listener@example.com", subject: "Reset your KALjnr MUSIC password" });
    expect(template.text).toContain("https://app.example/reset-password?token=mock-token");
    expect(template.html).not.toContain("<img");
  }, 20_000);
  it("retries one transient Resend error and then succeeds", async () => {
    send.mockReset().mockResolvedValueOnce({ error: { name: "TransientError" } }).mockResolvedValueOnce({ error: null });
    vi.resetModules();
    const { emailTemplate, mailer } = await import("../src/services/mailer.js");
    await mailer.send({ to: "listener@example.com", ...emailTemplate("verify", "https://app.example/verify?token=mock-token") });
    expect(send).toHaveBeenCalledTimes(2);
  });

  it.each([
    { mode: "development", flag: "true", key: "", prints: true },
    { mode: "test", flag: "true", key: "", prints: false },
    { mode: "development", flag: "false", key: "", prints: false },
    { mode: "development", flag: "true", key: "re_mock_key", prints: false },
  ])("prints links only when every development-mailer condition is met ($mode/$flag/key=$key)", async ({ mode, flag, key, prints }) => {
    vi.stubEnv("NODE_ENV", mode);
    vi.stubEnv("DEV_PRINT_EMAIL_LINKS", flag);
    vi.stubEnv("RESEND_API_KEY", key);
    vi.resetModules();
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { emailTemplate, mailer } = await import("../src/services/mailer.js");
    const recipient = "listener@example.com";
    const link = "http://localhost:5173/reset-password?token=raw-link-token";
    await mailer.send({ to: recipient, ...emailTemplate("reset", link) });
    const verifyLink = "http://localhost:5173/verify-email?token=raw-verify-token";
    await mailer.send({ to: recipient, ...emailTemplate("verify", verifyLink) });

    if (prints) {
      expect(warn).toHaveBeenCalledExactlyOnceWith("DEV MAILER: links are being printed");
      expect(info.mock.calls).toEqual([[recipient, link], [recipient, verifyLink]]);
    } else {
      expect(warn).not.toHaveBeenCalled();
      expect(info.mock.calls).not.toContainEqual([recipient, link]);
      expect(info.mock.calls).not.toContainEqual([recipient, verifyLink]);
    }
  });
});
