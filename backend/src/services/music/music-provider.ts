export type ProviderTrack = {
  provider: "audius" | "jamendo";
  providerTrackId: string;
  title: string;
  artist: string;
  album?: string;
  artworkReference?: string;
  durationSeconds?: number;
  availability: "unknown" | "available" | "restricted" | "unavailable";
  licenseType?: string;
  attributionText?: string;
  attributionUrl?: string;
  territoryCodes?: string[];
  ageRestriction?: number;
};

export interface MusicProvider {
  search(query: string): Promise<ProviderTrack[]>;
  getTrack(providerTrackId: string): Promise<ProviderTrack | null>;
  authorizePlayback(providerTrackId: string, territoryCode: string): Promise<boolean>;
}
