import { describe, expect, it } from "vitest";

import { redactSensitiveText } from "@/lib/safe-logging";

describe("log redaction", () => {
  it("redacts passwords, tokens, cookies, authorization headers, and email addresses", () => {
    const input =
      'password="p@ssword-123" access_token=secret-token Cookie: session=secret-cookie\nAuthorization: Bearer secret-bearer\nContact person@example.com';
    const output = redactSensitiveText(input);

    expect(output).not.toContain("p@ssword-123");
    expect(output).not.toContain("secret-token");
    expect(output).not.toContain("secret-cookie");
    expect(output).not.toContain("secret-bearer");
    expect(output).not.toContain("person@example.com");
    expect(output).toContain("[REDACTED_EMAIL]");
  });

  it("redacts sensitive query parameters", () => {
    expect(redactSensitiveText("/callback?refresh_token=secret-value&state=ok")).toBe(
      "/callback?refresh_token=[REDACTED]&state=ok",
    );
  });
});
