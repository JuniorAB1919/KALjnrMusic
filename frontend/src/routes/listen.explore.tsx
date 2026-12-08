import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  MusicError,
  MusicLoading,
  MusicPageHeading,
  TrackList,
} from "@/components/music/track-list";
import { musicService } from "@/lib/music-service";
import type { MusicArtist, MusicPlaylist, MusicSearchType, MusicTrack } from "@/lib/music-types";

export const Route = createFileRoute("/listen/explore")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
  }),
  component: Explore,
});
function Explore() {
  const { q } = Route.useSearch();
  const [type, setType] = useState<MusicSearchType>("tracks");
  const [debounced, setDebounced] = useState(q);
  const genres = useQuery({ queryKey: ["music", "genres"], queryFn: () => musicService.genres() });
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(q), 250);
    return () => window.clearTimeout(timer);
  }, [q]);
  const search = useQuery({
    queryKey: ["music", "search", type, debounced],
    queryFn: () => musicService.search(debounced, type),
    enabled: debounced.length >= 2,
  });
  const results = search.data?.results ?? [];
  return (
    <>
      <MusicPageHeading
        title="Explore"
        description="Search real tracks, artists and playlists from Audius."
      />
      <div role="tablist" aria-label="Search result type" className="mb-5 flex flex-wrap gap-2">
        {(["tracks", "artists", "playlists"] as const).map((value) => (
          <Button
            key={value}
            role="tab"
            aria-selected={type === value}
            variant={type === value ? "default" : "outline"}
            className="rounded-full capitalize"
            onClick={() => setType(value)}
          >
            {value}
          </Button>
        ))}
      </div>
      {debounced.length >= 2 ? (
        search.isPending ? (
          <MusicLoading label="Searching Audius" />
        ) : search.isError ? (
          <MusicError />
        ) : !results.length ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            No {type} matched “{debounced}”.
          </div>
        ) : type === "tracks" ? (
          <TrackList tracks={results as MusicTrack[]} />
        ) : type === "artists" ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(results as MusicArtist[]).map((artist) => (
              <Link
                key={artist.id}
                to="/listen/artist/$id"
                params={{ id: artist.id }}
                className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 hover:bg-accent"
              >
                {artist.artwork ? (
                  <img
                    src={artist.artwork}
                    alt=""
                    loading="lazy"
                    className="h-14 w-14 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-14 w-14 rounded-full bg-muted" />
                )}
                <span>
                  <b className="block">{artist.name}</b>
                  <span className="text-xs text-muted-foreground">Artist · Audius</span>
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(results as MusicPlaylist[]).map((playlist) => (
              <Link
                key={playlist.id}
                to="/listen/playlist/$id"
                params={{ id: playlist.id }}
                className="rounded-xl border border-border bg-card p-4 hover:bg-accent"
              >
                <b>{playlist.title}</b>
                <span className="mt-1 block text-xs text-muted-foreground">
                  Playlist · {playlist.artist}
                </span>
              </Link>
            ))}
          </div>
        )
      ) : (
        <>
          <h2 className="mb-4 font-display text-xl font-semibold">Browse all genres</h2>
          {genres.isPending ? (
            <MusicLoading label="Loading genres" />
          ) : genres.isError ? (
            <MusicError />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {(genres.data?.genres ?? []).map((genre, index) => (
                <Link
                  key={genre}
                  to="/listen/genre/$genre"
                  params={{ genre }}
                  className={`flex min-h-28 items-end rounded-xl border border-border p-4 font-display text-lg font-semibold hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${index % 3 === 0 ? "bg-accent" : "bg-card"}`}
                >
                  {genre}
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
