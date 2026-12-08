export type MusicTrack = {
  provider: "audius";
  providerTrackId: string;
  title: string;
  artist: string;
  album?: string;
  artwork?: string;
  duration?: number;
  genre?: string;
  license?: string | null;
  permalink: string;
  availability: string;
  eligible: boolean;
  reasonCode: string | null;
  parentalWarning: boolean;
  parentalWarningType?: string;
  attribution: { artist: string; title: string; link: string };
};

export type MusicArtist = {
  id: string;
  name: string;
  handle: string;
  artwork?: string;
  permalink: string;
  bio?: string;
};
export type MusicPlaylist = {
  id: string;
  title: string;
  artist?: string;
  description?: string;
  artwork?: string;
  permalink?: string;
  isPublic?: boolean;
  isOwner?: boolean;
  trackCount?: number;
  tracks: MusicTrack[];
};
export type MusicSearchType = "tracks" | "artists" | "playlists";

export function reasonLabel(code: string | null | undefined) {
  const reasons: Record<string, string> = {
    UNAVAILABLE: "This track is unavailable from Audius.",
    DELETED: "This track was removed by its artist.",
    UNLISTED: "This track is unlisted and cannot be played here.",
    GATED: "This track is gated and is not available for this test.",
    NOT_STREAMABLE: "This track is not streamable.",
    KEY_RESTRICTED: "This track is restricted for the current API key.",
    UPSTREAM_ERROR: "Audius could not confirm this track right now.",
  };
  return reasons[code ?? ""] ?? "This track is not available for playback.";
}
