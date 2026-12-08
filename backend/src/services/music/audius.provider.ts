import { config } from "../../config/env.js";
import type { ProviderTrack } from "./music-provider.js";

const API_BASE_URL = "https://api.audius.co/v1";
const DEFAULT_TIMEOUT_MS = 8_000;
const DEFAULT_RETRY_DELAY_MS = 100;

export type AudiusErrorCode = "UPSTREAM_ERROR" | "KEY_RESTRICTED" | "RATE_LIMITED" | "API_KEY_LEAK";

export class AudiusProviderError extends Error {
  constructor(
    readonly code: AudiusErrorCode,
    message = "Audius is unavailable right now.",
  ) {
    super(message);
    this.name = "AudiusProviderError";
  }
}

export type AudiusEligibilityFacts = {
  isStreamable: boolean;
  isAvailable: boolean;
  isDeleted: boolean;
  isUnlisted: boolean;
  isStreamGated: boolean;
  accessStream: boolean;
  allowedApiKeys?: string[];
};

export type AudiusProviderTrack = ProviderTrack & {
  permalink: string;
  artworkUrl?: string;
  genre?: string;
  parentalWarningType?: string;
  copyrightLine?: string;
  eligibilityFacts: AudiusEligibilityFacts;
};

export type AudiusArtist = { id: string; name: string; handle: string; artwork?: string; permalink: string; bio?: string };
export type AudiusPlaylist = {
  id: string;
  title: string;
  artist: string;
  artwork?: string;
  permalink: string;
  tracks: AudiusProviderTrack[];
};

type RawRecord = Record<string, unknown>;
type AudiusResponse = { data?: unknown };
type RateLimiter = { take(): void };
type Fetcher = typeof fetch;

export class InMemoryRateLimiter implements RateLimiter {
  private readonly timestamps: number[] = [];

  constructor(
    private readonly maxRequests = 10,
    private readonly windowMs = 1_000,
    private readonly now: () => number = Date.now,
  ) {}

  take() {
    const now = this.now();
    while (this.timestamps[0] !== undefined && this.timestamps[0] <= now - this.windowMs) {
      this.timestamps.shift();
    }
    if (this.timestamps.length >= this.maxRequests) throw new AudiusProviderError("RATE_LIMITED");
    this.timestamps.push(now);
  }
}

export type AudiusProviderOptions = {
  apiKey?: string;
  baseUrl?: string;
  fetcher?: Fetcher;
  timeoutMs?: number;
  retryDelayMs?: number;
  rateLimiter?: RateLimiter;
  sleep?: (milliseconds: number) => Promise<void>;
};

function asRecord(value: unknown): RawRecord {
  return typeof value === "object" && value !== null ? (value as RawRecord) : {};
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function asBoolean(value: unknown): boolean {
  return value === true;
}

function artworkUrl(value: unknown): string | undefined {
  const artwork = asRecord(value);
  return (
    asString(value) ??
    asString(artwork["150x150"]) ??
    asString(artwork["480x480"]) ??
    asString(artwork["1000x1000"])
  );
}

function permalinkFor(track: RawRecord, user: RawRecord, id: string): string {
  const permalink = asString(track["permalink"]);
  if (permalink) {
    try {
      const url = new URL(permalink);
      if (url.protocol === "https:" && url.hostname === "audius.co") return url.toString();
    } catch {
      // Fall back to a canonical Audius URL if the API permalink is malformed.
    }
  }
  const handle = asString(user["handle"]);
  const slug = asString(track["slug"]);
  if (handle && slug) return `https://audius.co/${encodeURIComponent(handle)}/${encodeURIComponent(slug)}`;
  return `https://audius.co/${encodeURIComponent(id)}`;
}

function normalizeArtist(value: unknown): AudiusArtist {
  const artist = asRecord(value);
  const id = asString(artist["id"]) ?? "";
  const handle = asString(artist["handle"]) ?? "unknown";
  const art = artworkUrl(artist["profile_picture"]);
  const bio = asString(artist["bio"]);
  return {
    id,
    name: asString(artist["name"]) ?? handle,
    handle,
    ...(art ? { artwork: art } : {}),
    permalink: permalinkFor(artist, artist, id),
    ...(bio ? { bio } : {}),
  };
}

function normalizePlaylist(value: unknown): AudiusPlaylist {
  const playlist = asRecord(value);
  const id = asString(playlist["id"]) ?? "";
  const user = asRecord(playlist["user"]);
  const art = artworkUrl(playlist["artwork"]);
  return {
    id,
    title: asString(playlist["playlist_name"]) ?? asString(playlist["title"]) ?? "Untitled playlist",
    artist: asString(user["name"]) ?? asString(user["handle"]) ?? "Unknown artist",
    ...(art ? { artwork: art } : {}),
    permalink: `https://audius.co/playlist/${encodeURIComponent(id)}`,
    tracks: Array.isArray(playlist["tracks"]) ? playlist["tracks"].map(normalizeAudiusTrack) : [],
  };
}

export function normalizeAudiusTrack(value: unknown): AudiusProviderTrack {
  const track = asRecord(value);
  const id = asString(track["id"]) ?? "";
  const user = asRecord(track["user"]);
  const artist = asString(user["name"]) ?? asString(user["handle"]) ?? "Unknown artist";
  const title = asString(track["title"]) ?? "Untitled";
  const permalink = permalinkFor(track, user, id);
  const access = asRecord(track["access"]);
  const allowedKeys = track["allowed_api_keys"];
  const facts: AudiusEligibilityFacts = {
    isStreamable: asBoolean(track["is_streamable"]),
    isAvailable: asBoolean(track["is_available"]),
    isDeleted: asBoolean(track["is_delete"]),
    isUnlisted: asBoolean(track["is_unlisted"]),
    isStreamGated: asBoolean(track["is_stream_gated"]),
    accessStream: asBoolean(access["stream"]),
    ...(Array.isArray(allowedKeys)
      ? { allowedApiKeys: allowedKeys.filter((key): key is string => typeof key === "string") }
      : {}),
  };
  const album = track["album"];
  const albumTitle = typeof album === "string" ? album : asString(asRecord(album)["title"]);
  const duration = track["duration"];
  const license = track["license"];
  const warning = asString(track["parental_warning_type"]);
  const art = artworkUrl(track["artwork"]);
  const copyrightLine = asString(track["copyright_line"]);
  const genre = asString(track["genre"]);

  return {
    provider: "audius",
    providerTrackId: id,
    title,
    artist,
    ...(albumTitle ? { album: albumTitle } : {}),
    ...(art ? { artworkReference: art, artworkUrl: art } : {}),
    ...(genre ? { genre } : {}),
    ...(typeof duration === "number" && Number.isFinite(duration) && duration >= 0
      ? { durationSeconds: duration }
      : {}),
    availability: facts.isAvailable ? "available" : "unavailable",
    ...(asString(license) ? { licenseType: asString(license)! } : {}),
    attributionText: `${artist} — ${title}${copyrightLine ? ` · ${copyrightLine}` : ""}`,
    attributionUrl: permalink,
    permalink,
    ...(warning ? { parentalWarningType: warning } : {}),
    ...(copyrightLine ? { copyrightLine } : {}),
    eligibilityFacts: facts,
  };
}

export class AudiusProvider {
  readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetcher: Fetcher;
  private readonly timeoutMs: number;
  private readonly retryDelayMs: number;
  private readonly limiter: RateLimiter;
  private readonly sleep: (milliseconds: number) => Promise<void>;
  private consecutiveFailures = 0;
  private circuitOpenedUntil = 0;

  constructor(options: AudiusProviderOptions = {}) {
    this.apiKey = options.apiKey ?? config.AUDIUS_API_KEY ?? "";
    this.baseUrl = (options.baseUrl ?? API_BASE_URL).replace(/\/$/, "");
    this.fetcher = options.fetcher ?? fetch;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.retryDelayMs = options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;
    this.limiter = options.rateLimiter ?? new InMemoryRateLimiter();
    this.sleep = options.sleep ?? ((milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)));
  }

  async searchTracks(query: string, limit = 10, offset = 0): Promise<AudiusProviderTrack[]> {
    const result = await this.request("/tracks/search", {
      query,
      limit: String(limit),
      offset: String(offset),
    });
    if (!result) throw new AudiusProviderError("UPSTREAM_ERROR");
    if (!Array.isArray(result.data)) throw new AudiusProviderError("UPSTREAM_ERROR");
    return result.data.map(normalizeAudiusTrack);
  }

  async searchArtists(query: string, limit = 10, offset = 0): Promise<AudiusArtist[]> {
    const result = await this.request("/users/search", { query, limit: String(limit), offset: String(offset) });
    if (!result || !Array.isArray(result.data)) throw new AudiusProviderError("UPSTREAM_ERROR");
    return result.data.map(normalizeArtist);
  }

  async searchPlaylists(query: string, limit = 10, offset = 0): Promise<AudiusPlaylist[]> {
    const result = await this.request("/playlists/search", { query, limit: String(limit), offset: String(offset) });
    if (!result || !Array.isArray(result.data)) throw new AudiusProviderError("UPSTREAM_ERROR");
    return result.data.map(normalizePlaylist);
  }

  async getArtist(id: string): Promise<AudiusArtist | null> {
    const result = await this.request(`/users/${encodeURIComponent(id)}`, {}, true);
    return result ? normalizeArtist(result.data) : null;
  }

  async getArtistTracks(id: string, limit = 25, offset = 0): Promise<AudiusProviderTrack[]> {
    const result = await this.request(`/users/${encodeURIComponent(id)}/tracks`, { limit: String(limit), offset: String(offset) });
    if (!result || !Array.isArray(result.data)) throw new AudiusProviderError("UPSTREAM_ERROR");
    return result.data.map(normalizeAudiusTrack);
  }

  async getPlaylist(id: string): Promise<AudiusPlaylist | null> {
    const result = await this.request(`/playlists/${encodeURIComponent(id)}`, {}, true);
    return result ? normalizePlaylist(result.data) : null;
  }

  async getTrendingTracks(genre: string | undefined, time: string, limit = 25): Promise<AudiusProviderTrack[]> {
    const result = await this.request("/tracks/trending", { time, limit: String(limit), ...(genre ? { genre } : {}) });
    if (!result || !Array.isArray(result.data)) throw new AudiusProviderError("UPSTREAM_ERROR");
    return result.data.map(normalizeAudiusTrack);
  }

  async getTrack(id: string): Promise<AudiusProviderTrack | null> {
    const result = await this.request(`/tracks/${encodeURIComponent(id)}`, {}, true);
    return result ? normalizeAudiusTrack(result.data) : null;
  }

  async getTracks(ids: string[]): Promise<AudiusProviderTrack[]> {
    if (!ids.length) return [];
    const result = await this.request("/tracks", { id: ids });
    if (!result || !Array.isArray(result.data)) throw new AudiusProviderError("UPSTREAM_ERROR");
    return result.data.map(normalizeAudiusTrack);
  }

  async resolveStream(id: string): Promise<string> {
    const result = await this.request(
      `/tracks/${encodeURIComponent(id)}/stream`,
      { no_redirect: "true", api_key: this.apiKey },
      false,
      true,
    );
    if (!result) throw new AudiusProviderError("UPSTREAM_ERROR");
    const value = typeof result.data === "string" ? result.data : asString(asRecord(result.data)["url"]);
    if (!value) throw new AudiusProviderError("UPSTREAM_ERROR");
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      throw new AudiusProviderError("UPSTREAM_ERROR");
    }
    let decoded = value;
    try {
      decoded = decodeURIComponent(value);
    } catch {
      // An invalid escape remains checked in its original form below.
    }
    if (url.protocol !== "https:") {
      throw new AudiusProviderError("UPSTREAM_ERROR");
    }
    if (this.apiKey && (value.includes(this.apiKey) || decoded.includes(this.apiKey))) {
      throw new AudiusProviderError("API_KEY_LEAK");
    }
    return url.toString();
  }

  private async request(
    path: string,
    params: Record<string, string | string[]>,
    notFoundAsNull = false,
    streamRequest = false,
  ): Promise<AudiusResponse | null> {
    if (!this.apiKey) throw new AudiusProviderError("UPSTREAM_ERROR");
    if (Date.now() < this.circuitOpenedUntil) throw new AudiusProviderError("UPSTREAM_ERROR");
    const url = new URL(`${this.baseUrl}${path}`);
    for (const [key, value] of Object.entries(params)) {
      for (const item of Array.isArray(value) ? value : [value]) url.searchParams.append(key, item);
    }

    for (let attempt = 0; attempt < 2; attempt++) {
      this.limiter.take();
      try {
        const response = await this.fetcher(url, {
          method: "GET",
          headers: { accept: "application/json", "x-api-key": this.apiKey },
          signal: AbortSignal.timeout(this.timeoutMs),
        });
        if (response.status === 404 && notFoundAsNull) return null;
        if (response.status === 401 || response.status === 403) {
          throw new AudiusProviderError(streamRequest ? "KEY_RESTRICTED" : "UPSTREAM_ERROR");
        }
        if (response.status >= 500 && attempt === 0) {
          this.recordUpstreamFailure();
          await this.sleep(this.retryDelayMs);
          continue;
        }
        if (response.status >= 500) this.recordUpstreamFailure();
        if (!response.ok) throw new AudiusProviderError("UPSTREAM_ERROR");
        const body = (await response.json()) as unknown;
        const parsed = asRecord(body) as AudiusResponse;
        this.consecutiveFailures = 0;
        return parsed;
      } catch (error) {
        if (error instanceof AudiusProviderError) throw error;
        this.recordUpstreamFailure();
        if (attempt === 0) {
          await this.sleep(this.retryDelayMs);
          continue;
        }
        throw new AudiusProviderError("UPSTREAM_ERROR");
      }
    }
    throw new AudiusProviderError("UPSTREAM_ERROR");
  }

  private recordUpstreamFailure() {
    this.consecutiveFailures++;
    if (this.consecutiveFailures >= 5) this.circuitOpenedUntil = Date.now() + 15_000;
  }
}
