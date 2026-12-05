import type { MusicProvider, ProviderTrack } from "./music-provider.js";

export class MusicResolver {
  constructor(private readonly providers: MusicProvider[]) {}

  async resolve(_providerTrackId: string, _territoryCode: string): Promise<ProviderTrack> {
    void this.providers;
    throw new Error("not implemented");
  }
}
