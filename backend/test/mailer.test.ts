import { beforeEach, describe, expect, it, vi } from "vitest";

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
  it("sends short text and HTML through the mocked Resend client", async () => {
    vi.resetModules();
    const { emailTemplate, mailer } = await import("../src/services/mailer.js");
    const template = emailTemplate("reset", "https://app.example/reset-password?token=mock-token");
    await mailer.send({ to: "listener@example.com", ...template });
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0]?.[0]).toMatchObject({ to: "listener@example.com", subject: "Reset your KALjnr MUSIC password" });
    expect(template.text).toContain("https://app.example/reset-password?token=mock-token");
    expect(template.html).not.toContain("<img");
  });
  it("retries one transient Resend error and then succeeds", async () => {
    send.mockReset().mockResolvedValueOnce({ error: { name: "TransientError" } }).mockResolvedValueOnce({ error: null });
    vi.resetModules();
    const { emailTemplate, mailer } = await import("../src/services/mailer.js");
    await mailer.send({ to: "listener@example.com", ...emailTemplate("verify", "https://app.example/verify?token=mock-token") });
    expect(send).toHaveBeenCalledTimes(2);
  });
});
