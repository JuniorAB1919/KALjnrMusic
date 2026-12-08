import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  MusicError,
  MusicLoading,
  MusicPageHeading,
  TrackList,
} from "@/components/music/track-list";
import { musicService } from "@/lib/music-service";
export const Route = createFileRoute("/listen/history")({ component: HistoryPage });
function HistoryPage() {
  const queryClient = useQueryClient();
  const history = useQuery({ queryKey: ["music", "history"], queryFn: musicService.history });
  return (
    <>
      <MusicPageHeading
        title="Listening History"
        description="Your history is private and automatically limited to the configured retention period."
        action={
          <Button
            variant="outline"
            disabled={!history.data?.tracks.length}
            onClick={() =>
              void musicService
                .clearHistory()
                .then(() => queryClient.invalidateQueries({ queryKey: ["music", "history"] }))
            }
          >
            Clear history
          </Button>
        }
      />
      {history.isPending ? (
        <MusicLoading />
      ) : history.isError ? (
        <MusicError />
      ) : (
        <TrackList tracks={history.data.tracks} />
      )}
    </>
  );
}
