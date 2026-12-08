export function sessionCookieOptions(
  environment: string,
  sameSite: "lax" | "strict" | "none",
  domain?: string,
) {
  return {
    httpOnly: true,
    secure: environment === "production",
    sameSite,
    ...(domain ? { domain } : {}),
  } as const;
}
