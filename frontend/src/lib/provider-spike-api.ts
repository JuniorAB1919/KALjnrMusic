const apiBase =
  (import.meta.env["VITE_API_BASE_URL"] as string | undefined)?.replace(/\/$/, "") ??
  "http://localhost:4000";
const providerPath = `${apiBase}/api/v1/dev/provider`;

export type ProviderSpikeTrack = {
  providerTrackId: string;
  title: string;
  artist: string;
  license?: string;
  permalink: string;
  eligible: boolean;
  reasonCode: string | null;
  parentalWarning: boolean;
  parentalWarningType?: string;
  attribution: { artist: string; title: string; link: string };
};

export class ProviderSpikeError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${providerPath}${path}`, {
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new ProviderSpikeError("The private provider test is unavailable.", "NETWORK");
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      error?: { message?: string; code?: string };
    };
    throw new ProviderSpikeError(
      body.error?.message ?? "The private provider test is unavailable.",
      body.error?.code ?? "UNAVAILABLE",
    );
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function checkProviderSpikeAccess() {
  return request<void>("/status");
}

export async function searchProviderTracks(query: string) {
  const params = new URLSearchParams({ q: query, limit: "10", offset: "0" });
  return request<{ tracks: ProviderSpikeTrack[] }>(`/search?${params.toString()}`);
}

export async function resolveProviderStream(trackId: string) {
  return request<{ url: string }>(`/tracks/${encodeURIComponent(trackId)}/stream`);
}
