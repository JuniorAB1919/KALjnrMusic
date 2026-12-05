import type { MusicProvider, ProviderTrack } from "./music-provider.js";

export class JamendoProvider implements MusicProvider {
  async search(_query: string): Promise<ProviderTrack[]> {
    throw new Error("not implemented");
  }

  async getTrack(_providerTrackId: string): Promise<ProviderTrack | null> {
    throw new Error("not implemented");
  }

  async authorizePlayback(_providerTrackId: string, _territoryCode: string): Promise<boolean> {
    throw new Error("not implemented");
  }
}
