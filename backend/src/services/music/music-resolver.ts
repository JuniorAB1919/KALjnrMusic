import { config } from "../../config/env.js";
import type { AudiusArtist, AudiusEligibilityFacts, AudiusPlaylist, AudiusProviderTrack } from "./audius.provider.js";
import { AudiusProvider } from "./audius.provider.js";

export type EligibilityReason =
  | "UNAVAILABLE"
  | "DELETED"
  | "UNLISTED"
  | "GATED"
  | "NOT_STREAMABLE"
  | "KEY_RESTRICTED"
  | "UPSTREAM_ERROR";

export type TrackEligibility = { eligible: true; reasonCode: null } | { eligible: false; reasonCode: EligibilityReason };

export class AudiusIneligibleTrackError extends Error {
  constructor(readonly reasonCode: EligibilityReason) {
    super(`Track is not eligible (${reasonCode}).`);
    this.name = "AudiusIneligibleTrackError";
  }
}

export type EvaluatedAudiusTrack = Omit<AudiusProviderTrack, "eligibilityFacts"> &
  TrackEligibility & { parentalWarning: boolean };

export function evaluateAudiusEligibility(
  facts: AudiusEligibilityFacts,
  apiKey: string,
): TrackEligibility {
  if (facts.isDeleted) return { eligible: false, reasonCode: "DELETED" };
  if (facts.isUnlisted) return { eligible: false, reasonCode: "UNLISTED" };
  if (facts.isStreamGated) return { eligible: false, reasonCode: "GATED" };
  if (!facts.isAvailable) return { eligible: false, reasonCode: "UNAVAILABLE" };
  if (facts.allowedApiKeys !== undefined && !facts.allowedApiKeys.includes(apiKey)) {
    return { eligible: false, reasonCode: "KEY_RESTRICTED" };
  }
  if (!facts.isStreamable || !facts.accessStream) {
    return { eligible: false, reasonCode: "NOT_STREAMABLE" };
  }
  return { eligible: true, reasonCode: null };
}

export class MusicResolver {
  constructor(
    private readonly provider: AudiusProvider,
    private readonly apiKey = config.AUDIUS_API_KEY ?? "",
  ) {}

  async searchTracks(query: string, limit: number, offset: number): Promise<EvaluatedAudiusTrack[]> {
    const tracks = await this.provider.searchTracks(query, limit, offset);
    return tracks.map((track) => this.evaluate(track));
  }

  searchArtists(query: string, limit: number, offset: number): Promise<AudiusArtist[]> {
    return this.provider.searchArtists(query, limit, offset);
  }

  searchPlaylists(
    query: string,
    limit: number,
    offset: number,
  ): Promise<Array<Omit<AudiusPlaylist, "tracks"> & { tracks: EvaluatedAudiusTrack[] }>> {
    return this.provider.searchPlaylists(query, limit, offset).then((playlists) =>
      playlists.map((playlist) => ({ ...playlist, tracks: playlist.tracks.map((track) => this.evaluate(track)) })),
    );
  }

  getArtist(id: string) {
    return this.provider.getArtist(id);
  }

  async getArtistTracks(id: string, limit = 25, offset = 0) {
    return (await this.provider.getArtistTracks(id, limit, offset)).map((track) => this.evaluate(track));
  }

  async getPlaylist(id: string) {
    const playlist = await this.provider.getPlaylist(id);
    return playlist ? { ...playlist, tracks: playlist.tracks.map((track) => this.evaluate(track)) } : null;
  }

  async trending(genre: string | undefined, time: string, limit = 25) {
    return (await this.provider.getTrendingTracks(genre, time, limit)).map((track) => this.evaluate(track));
  }

  async resolve(providerTrackId: string): Promise<EvaluatedAudiusTrack | null> {
    const track = await this.provider.getTrack(providerTrackId);
    return track ? this.evaluate(track) : null;
  }

  async resolveMany(providerTrackIds: string[]): Promise<EvaluatedAudiusTrack[]> {
    const tracks = await this.provider.getTracks(providerTrackIds);
    return tracks.map((track) => this.evaluate(track));
  }

  async resolveStream(providerTrackId: string): Promise<{ track: EvaluatedAudiusTrack; url: string }> {
    const track = await this.resolve(providerTrackId);
    if (!track) throw new AudiusIneligibleTrackError("UNAVAILABLE");
    if (!track.eligible) {
      throw new AudiusIneligibleTrackError(track.reasonCode);
    }
    const url = await this.provider.resolveStream(providerTrackId);
    return { track, url };
  }

  private evaluate(track: AudiusProviderTrack): EvaluatedAudiusTrack {
    const { eligibilityFacts, ...normalizedTrack } = track;
    const eligibility = evaluateAudiusEligibility(eligibilityFacts, this.apiKey);
    return {
      ...normalizedTrack,
      availability: eligibility.eligible
        ? "available"
        : eligibility.reasonCode === "GATED" || eligibility.reasonCode === "KEY_RESTRICTED"
          ? "restricted"
          : "unavailable",
      ...eligibility,
      parentalWarning: Boolean(track.parentalWarningType),
    } as EvaluatedAudiusTrack;
  }
}

export function toSpikeTrack(track: EvaluatedAudiusTrack) {
  return {
    provider: track.provider,
    providerTrackId: track.providerTrackId,
    title: track.title,
    artist: track.artist,
    ...(track.album ? { album: track.album } : {}),
    ...(track.artworkUrl ? { artwork: track.artworkUrl } : {}),
    ...(track.genre ? { genre: track.genre } : {}),
    ...(track.durationSeconds !== undefined ? { duration: track.durationSeconds } : {}),
    ...(track.licenseType ? { license: track.licenseType } : {}),
    permalink: track.permalink,
    availability: track.availability,
    attribution: {
      artist: track.artist,
      title: track.title,
      link: track.permalink,
      ...(track.copyrightLine ? { copyrightLine: track.copyrightLine } : {}),
    },
    eligible: track.eligible,
    reasonCode: track.reasonCode,
    parentalWarning: track.parentalWarning,
    ...(track.parentalWarningType ? { parentalWarningType: track.parentalWarningType } : {}),
  };
}
