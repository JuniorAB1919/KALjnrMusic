import { Resend } from "resend";
import { config } from "../config/env.js";

export type Mail = { to: string; subject: string; text: string; html: string };
export interface Mailer { send(mail: Mail): Promise<void> }
class DevMailer implements Mailer {
  private readonly printLinks = config.NODE_ENV === "development" && config.DEV_PRINT_EMAIL_LINKS && !config.RESEND_API_KEY;

  constructor() {
    if (this.printLinks) console.warn("DEV MAILER: links are being printed");
  }

  async send(mail: Mail) {
    if (this.printLinks) {
      const link = mail.text.match(/https?:\/\/[^\s]+/)?.[0];
      if (link) console.info(mail.to, link);
      return;
    }
    console.info("[dev-mail] Account email accepted by the local mail sink");
  }
}
class ResendMailer implements Mailer {
  private client = new Resend(config.RESEND_API_KEY);
  async send(mail: Mail) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const { error } = await this.client.emails.send({ from: config.EMAIL_FROM!, ...mail });
        if (!error) return;
        if (attempt === 1) console.error("Email delivery failed", { name: error.name });
      } catch (error) {
        if (attempt === 1) console.error("Email delivery failed", { name: error instanceof Error ? error.name : "ProviderError" });
      }
    }
    throw new Error("Email delivery failed");
  }
}
export const mailer: Mailer = config.RESEND_API_KEY ? new ResendMailer() : new DevMailer();
export function emailTemplate(kind: "verify" | "reset" | "changed", link?: string) {
  const subject = kind === "verify" ? "Verify your KALjnr MUSIC email" : kind === "reset" ? "Reset your KALjnr MUSIC password" : "Your KALjnr MUSIC password changed";
  const text = kind === "changed" ? "Your password was changed. If this was not you, reset it immediately." : `Use this link to ${kind === "verify" ? "verify your email" : "reset your password"}: ${link}\nIf you did not request this, ignore this message.`;
  const html = `<p>${subject}</p><p>${kind === "changed" ? "If this was not you, reset your password immediately." : `<a href="${link}">Continue securely</a>`}</p><p>If you did not request this, ignore this message.</p>`;
  return { subject, text, html };
}
