import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  MusicError,
  MusicLoading,
  MusicPageHeading,
  TrackList,
} from "@/components/music/track-list";
import { useMusicPlayer } from "@/components/music/music-player";
import { musicService } from "@/lib/music-service";
import type { MusicArtist, MusicTrack } from "@/lib/music-types";
export const Route = createFileRoute("/listen/artist/$id")({ component: ArtistPage });
function ArtistPage() {
  const { id } = Route.useParams();
  const artistQuery = useQuery({
    queryKey: ["music", "artist", id],
    queryFn: () => musicService.artist(id),
  });
  const [tab, setTab] = useState<"overview" | "related" | "about">("overview");
  const player = useMusicPlayer();
  if (artistQuery.isPending) return <MusicLoading label="Loading artist" />;
  if (artistQuery.isError) return <MusicError title="Artist unavailable" />;
  const { artist, tracks } = artistQuery.data;
  const popular = tracks.filter((track) => track.eligible).slice(0, 5);
  return (
    <>
      <section className="mb-7 flex flex-col items-start gap-5 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-end sm:p-8">
        {artist.artwork ? (
          <img
            src={artist.artwork}
            alt=""
            loading="lazy"
            className="h-28 w-28 rounded-full object-cover sm:h-40 sm:w-40"
          />
        ) : (
          <div className="h-28 w-28 rounded-full bg-muted sm:h-40 sm:w-40" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Audius artist</p>
          <h1 className="mt-2 break-words font-display text-4xl font-semibold sm:text-6xl">
            {artist.name}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">@{artist.handle}</p>
          <Button
            className="mt-4 rounded-full"
            disabled={!popular.length}
            onClick={() => {
              const first = popular[0];
              if (first) void player.playTrack(first, tracks);
            }}
          >
            Listen
          </Button>
        </div>
      </section>
      <div role="tablist" aria-label="Artist details" className="mb-5 flex gap-2">
        {(["overview", "related", "about"] as const).map((value) => (
          <Button
            key={value}
            role="tab"
            aria-selected={tab === value}
            variant={tab === value ? "default" : "ghost"}
            className="capitalize"
            onClick={() => setTab(value)}
          >
            {value}
          </Button>
        ))}
      </div>
      {tab === "overview" && (
        <>
          <h2 className="mb-4 font-display text-xl font-semibold">Popular tracks</h2>
          <TrackList tracks={tracks} />
        </>
      )}
      {tab === "about" && (
        <article className="max-w-3xl rounded-xl border border-border bg-card p-5">
          <h2 className="font-display text-xl font-semibold">About {artist.name}</h2>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
            {artist.bio || "No artist description is available from Audius."}
          </p>
          <a
            href={artist.permalink}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-block text-sm text-primary underline"
          >
            View artist on Audius
          </a>
        </article>
      )}
      {tab === "related" && <RelatedArtists artist={artist} />}
    </>
  );
}
function RelatedArtists({ artist }: { artist: MusicArtist }) {
  const related = useQuery({
    queryKey: ["music", "related", artist.id],
    queryFn: () => musicService.search(artist.handle, "artists", 12),
  });
  if (related.isPending) return <MusicLoading label="Loading related artists" />;
  if (related.isError) return <MusicError />;
  const artists = (related.data.results as MusicArtist[]).filter((item) => item.id !== artist.id);
  return artists.length ? (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {artists.map((item) => (
        <Link
          key={item.id}
          to="/listen/artist/$id"
          params={{ id: item.id }}
          className="rounded-xl border border-border bg-card p-4 hover:bg-accent"
        >
          {item.name}
          <span className="block text-xs text-muted-foreground">Audius artist</span>
        </Link>
      ))}
    </div>
  ) : (
    <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
      No related artists were returned by Audius.
    </p>
  );
}
