import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Compass, Music2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  MusicError,
  MusicLoading,
  MusicPageHeading,
  TrackList,
} from "@/components/music/track-list";
import { musicService } from "@/lib/music-service";

export const Route = createFileRoute("/listen/")({ component: ListenerHome });
function ListenerHome() {
  const trending = useQuery({
    queryKey: ["music", "trending"],
    queryFn: () => musicService.trending(),
  });
  const genres = useQuery({ queryKey: ["music", "genres"], queryFn: () => musicService.genres() });
  return (
    <>
      <MusicPageHeading
        title="Good music, right on time"
        description="Discover real Audius tracks, filtered for playback availability."
        action={
          <Button asChild>
            <Link to="/listen/explore" search={{ q: "" }}>
              Explore music <Compass />
            </Link>
          </Button>
        }
      />
      <section className="mb-8 rounded-2xl border border-border bg-card p-5 sm:p-8">
        <div className="flex items-center gap-3">
          <Music2 className="text-primary" />
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Your private beta home
          </p>
        </div>
        <h2 className="mt-3 max-w-2xl font-display text-3xl font-semibold sm:text-4xl">
          Find a new sound. Keep it yours.
        </h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          Playback and listening activity are private to your account in this beta.
        </p>
      </section>
      <section className="mb-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Browse genres</h2>
          <Link
            to="/listen/explore"
            search={{ q: "" }}
            className="flex items-center gap-1 text-sm text-primary"
          >
            All genres <ArrowRight size={16} />
          </Link>
        </div>
        {genres.isPending ? (
          <MusicLoading label="Loading genres" />
        ) : genres.isError ? (
          <MusicError />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {(genres.data?.genres ?? []).slice(0, 8).map((genre, index) => (
              <Link
                key={genre}
                to="/listen/genre/$genre"
                params={{ genre }}
                className={`flex min-h-24 items-end rounded-xl border border-border p-4 font-display text-lg font-semibold transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${index % 4 === 1 ? "bg-accent" : "bg-card"}`}
              >
                {genre}
              </Link>
            ))}
          </div>
        )}
      </section>
      <section>
        <h2 className="mb-4 font-display text-xl font-semibold">Trending this week</h2>
        {trending.isPending ? (
          <MusicLoading />
        ) : trending.isError ? (
          <MusicError />
        ) : (
          <TrackList tracks={trending.data?.tracks ?? []} />
        )}
      </section>
    </>
  );
}
