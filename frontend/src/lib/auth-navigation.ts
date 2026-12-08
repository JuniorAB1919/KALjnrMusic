import type { AuthUser } from "@/lib/auth-api";

export function safeReturnTo(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//"))
    return undefined;
  try {
    const url = new URL(value, "http://kaljnr.local");
    if (url.origin !== "http://kaljnr.local") return undefined;
    if (["/login", "/signup", "/verify-email"].includes(url.pathname)) return undefined;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return undefined;
  }
}

export function destinationAfterAuth(returnTo?: unknown): string {
  return safeReturnTo(returnTo) ?? "/listen";
}

export function destinationForAuthenticatedUser(
  user: AuthUser | null,
  returnTo?: unknown,
): string | undefined {
  return user ? destinationAfterAuth(returnTo) : undefined;
}
