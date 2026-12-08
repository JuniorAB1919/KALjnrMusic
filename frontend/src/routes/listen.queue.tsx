import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  MusicError,
  MusicLoading,
  MusicPageHeading,
  TrackList,
} from "@/components/music/track-list";
import { useMusicPlayer } from "@/components/music/music-player";
export const Route = createFileRoute("/listen/queue")({ component: QueuePage });
function QueuePage() {
  const player = useMusicPlayer();
  const move = (index: number, direction: -1 | 1) => {
    const tracks = [...player.queue];
    const target = index + direction;
    if (target < 0 || target >= tracks.length) return;
    [tracks[index], tracks[target]] = [tracks[target]!, tracks[index]!];
    player.setQueue(tracks);
  };
  return (
    <>
      <MusicPageHeading
        title="Queue"
        description="Your upcoming tracks, saved to your private beta account."
        action={
          <Button
            variant="outline"
            disabled={!player.queue.length}
            onClick={() => player.setQueue([])}
          >
            Clear queue <Trash2 />
          </Button>
        }
      />
      {!player.queueLoaded ? (
        <MusicLoading label="Loading queue" />
      ) : player.queueError ? (
        <MusicError
          title="Queue unavailable"
          message="Your queue could not be loaded or saved. Please try again."
        />
      ) : player.queue.length ? (
        <div className="space-y-2">
          {player.queue.map((track, index) => (
            <div key={`${track.providerTrackId}-${index}`} className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <TrackList tracks={[track]} compact />
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Move ${track.title} up`}
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                <ArrowUp />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Move ${track.title} down`}
                disabled={index === player.queue.length - 1}
                onClick={() => move(index, 1)}
              >
                <ArrowDown />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Your queue is empty. Add eligible tracks from Explore.
        </p>
      )}
    </>
  );
}
