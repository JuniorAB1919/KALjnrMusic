import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  MusicError,
  MusicLoading,
  MusicPageHeading,
  TrackList,
} from "@/components/music/track-list";
import { musicService } from "@/lib/music-service";
export const Route = createFileRoute("/listen/genre/$genre")({ component: GenrePage });
function GenrePage() {
  const { genre } = Route.useParams();
  const tracks = useQuery({
    queryKey: ["music", "genre", genre],
    queryFn: () => musicService.trending(genre),
  });
  return (
    <>
      <MusicPageHeading title={genre} description={`Trending Audius tracks tagged ${genre}.`} />
      {tracks.isPending ? (
        <MusicLoading />
      ) : tracks.isError ? (
        <MusicError />
      ) : tracks.data?.tracks.length ? (
        <TrackList tracks={tracks.data.tracks} />
      ) : (
        <p className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No tracks are available for this genre right now.
        </p>
      )}
    </>
  );
}
