import type { MusicArtist, MusicPlaylist, MusicSearchType, MusicTrack } from "./music-types";

const apiBase =
  (import.meta.env["VITE_API_BASE_URL"] as string | undefined) ?? "http://localhost:4000";
let csrfToken = "";

export class MusicServiceError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "MusicServiceError";
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = init.method ?? "GET";
  const headers = new Headers(init.headers);
  if (init.body) headers.set("content-type", "application/json");
  if (!new Set(["GET", "HEAD", "OPTIONS"]).has(method.toUpperCase())) {
    if (!csrfToken) {
      const csrf = await fetch(`${apiBase}/api/v1/auth/csrf`, {
        credentials: "include",
        cache: "no-store",
      });
      const value = (await csrf.json()) as { csrfToken?: string };
      csrfToken = value.csrfToken ?? "";
    }
    if (csrfToken) headers.set("x-csrf-token", csrfToken);
  }
  let response: Response;
  try {
    response = await fetch(`${apiBase}/api/v1/music${path}`, {
      ...init,
      method,
      headers,
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new MusicServiceError(
      "NETWORK",
      0,
      "Music is temporarily unavailable. Check your connection and try again.",
    );
  }
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as {
      error?: { code?: string; message?: string };
    };
    const code = payload.error?.code ?? "MUSIC_ERROR";
    throw new MusicServiceError(
      code,
      response.status,
      payload.error?.message ?? "Music is temporarily unavailable.",
    );
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const musicService = {
  genres: () => request<{ genres: string[] }>("/genres"),
  search: (q: string, type: MusicSearchType = "tracks", limit = 20, offset = 0) =>
    request<{ type: MusicSearchType; results: MusicTrack[] | MusicArtist[] | MusicPlaylist[] }>(
      `/search?q=${encodeURIComponent(q)}&type=${type}&limit=${limit}&offset=${offset}`,
    ),
  trending: (genre?: string, time = "week") =>
    request<{ tracks: MusicTrack[] }>(
      `/trending?time=${time}${genre ? `&genre=${encodeURIComponent(genre)}` : ""}`,
    ),
  track: async (id: string) =>
    (await request<{ track: MusicTrack }>(`/tracks/${encodeURIComponent(id)}`)).track,
  artist: (id: string) =>
    request<{ artist: MusicArtist; tracks: MusicTrack[] }>(`/artists/${encodeURIComponent(id)}`),
  playlist: async (id: string) =>
    (await request<{ playlist: MusicPlaylist }>(`/playlists/${encodeURIComponent(id)}`)).playlist,
  playlists: (visibility: "mine" | "public" = "mine") =>
    request<{ playlists: Array<Omit<MusicPlaylist, "tracks">> }>(
      `/playlists?visibility=${visibility}`,
    ),
  createPlaylist: (value: { title: string; description?: string; isPublic?: boolean }) =>
    request<{ playlist: MusicPlaylist }>("/playlists", {
      method: "POST",
      body: JSON.stringify(value),
    }),
  updatePlaylist: (
    id: string,
    value: Partial<{ title: string; description: string; isPublic: boolean }>,
  ) =>
    request<{ playlist: MusicPlaylist }>(`/playlists/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(value),
    }),
  deletePlaylist: (id: string) =>
    request<void>(`/playlists/${encodeURIComponent(id)}`, { method: "DELETE" }),
  addPlaylistTrack: (id: string, providerTrackId: string) =>
    request<{ tracks: MusicTrack[] }>(`/playlists/${encodeURIComponent(id)}/tracks`, {
      method: "POST",
      body: JSON.stringify({ provider: "audius", providerTrackId }),
    }),
  removePlaylistTrack: (id: string, providerTrackId: string) =>
    request<{ tracks: MusicTrack[] }>(
      `/playlists/${encodeURIComponent(id)}/tracks/${encodeURIComponent(providerTrackId)}`,
      { method: "DELETE" },
    ),
  reorderPlaylist: (id: string, tracks: MusicTrack[]) =>
    request<{ tracks: MusicTrack[] }>(`/playlists/${encodeURIComponent(id)}/tracks`, {
      method: "PATCH",
      body: JSON.stringify({
        tracks: tracks.map(({ provider, providerTrackId }) => ({ provider, providerTrackId })),
      }),
    }),
  likes: () => request<{ tracks: MusicTrack[] }>("/likes"),
  like: (id: string) => request<void>(`/likes/${encodeURIComponent(id)}`, { method: "PUT" }),
  unlike: (id: string) => request<void>(`/likes/${encodeURIComponent(id)}`, { method: "DELETE" }),
  history: () => request<{ tracks: MusicTrack[] }>("/history"),
  recordHistory: (id: string) =>
    request<void>(`/history/${encodeURIComponent(id)}`, { method: "POST" }),
  clearHistory: () => request<void>("/history", { method: "DELETE" }),
  queue: () => request<{ tracks: MusicTrack[] }>("/queue"),
  saveQueue: (tracks: MusicTrack[]) =>
    request<{ tracks: MusicTrack[] }>("/queue", {
      method: "PUT",
      body: JSON.stringify({
        tracks: tracks.map(({ provider, providerTrackId }) => ({ provider, providerTrackId })),
      }),
    }),
  stream: (id: string) => request<{ url: string }>(`/tracks/${encodeURIComponent(id)}/stream`),
};
