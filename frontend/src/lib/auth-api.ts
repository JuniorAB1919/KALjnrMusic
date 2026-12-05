const apiBase =
  (import.meta.env["VITE_API_BASE_URL"] as string | undefined)?.replace(/\/$/, "") ??
  "http://localhost:4000";

export class AuthApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
  }
}
type ApiResult<T> = T;
export const authFormPayload = {
  signup: (data: {
    username: string;
    email: string;
    password: string;
    age: boolean;
    terms: boolean;
  }) => ({
    username: data.username,
    email: data.email,
    password: data.password,
    ageConfirmed: data.age,
    termsAccepted: data.terms,
  }),
  login: (identity: string, password: string) => ({ identity, password }),
  forgotPassword: (email: string) => ({ email }),
  resetPassword: (token: string, password: string) => ({ token, password }),
  resendVerification: (email: string) => ({ email }),
};
let csrf: string | null = null;
async function csrfToken() {
  if (csrf) return csrf;
  const response = await fetch(`${apiBase}/api/v1/auth/csrf`, { credentials: "include" });
  if (!response.ok)
    throw new AuthApiError(
      "Could not start a secure session. Try again.",
      "NETWORK",
      response.status,
    );
  const body = (await response.json()) as { csrfToken: string };
  csrf = body.csrfToken;
  return csrf;
}
export async function authRequest<T>(
  path: string,
  body?: Record<string, unknown>,
): Promise<ApiResult<T>> {
  const token = await csrfToken();
  let response: Response;
  try {
    response = await fetch(`${apiBase}/api/v1/auth/${path}`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json", "x-csrf-token": token },
      body: JSON.stringify(body ?? {}),
    });
  } catch {
    csrf = null;
    throw new AuthApiError("Could not reach the account service. Please try again.", "NETWORK", 0);
  }
  const result = (await response.json().catch(() => ({}))) as {
    error?: { message?: string; code?: string; retryAfterSeconds?: number };
  } & T;
  if (!response.ok)
    throw new AuthApiError(
      result.error?.message ?? "Something went wrong. Please try again.",
      result.error?.code ?? "ERROR",
      response.status,
      result.error?.retryAfterSeconds,
    );
  return result;
}
export async function verifyEmail(token: string) {
  return authRequest<{ message: string }>("verify-email", { token });
}
export type AuthUser = { id: string; username: string; email: string };
export async function getCurrentUser(): Promise<AuthUser | null> {
  const request = () => fetch(`${apiBase}/api/v1/auth/me`, { credentials: "include" });
  let response = await request();
  if (response.status === 401) {
    try {
      await authRequest("refresh");
      response = await request();
    } catch {
      return null;
    }
  }
  if (response.status === 401) return null;
  if (!response.ok)
    throw new AuthApiError("Could not load your account.", "ERROR", response.status);
  const body = (await response.json()) as { user: AuthUser };
  return body.user;
}
