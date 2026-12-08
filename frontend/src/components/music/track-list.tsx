import { Heart, ListPlus, Play } from "lucide-react";
import type { ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { musicService } from "@/lib/music-service";
import { reasonLabel, type MusicTrack } from "@/lib/music-types";
import { useMusicPlayer } from "./music-player";

export function TrackList({
  tracks,
  startAt,
  compact = false,
  onUnlike,
}: {
  tracks: MusicTrack[];
  startAt?: number;
  compact?: boolean;
  onUnlike?: (track: MusicTrack) => void;
}) {
  const player = useMusicPlayer();
  return (
    <ol className="divide-y divide-border rounded-xl border border-border bg-card">
      {tracks.map((track, index) => (
        <li
          key={`${track.providerTrackId}-${index}`}
          className="grid grid-cols-[2rem_2.75rem_minmax(0,1fr)_auto] items-center gap-3 px-3 py-3 sm:grid-cols-[2rem_3rem_minmax(0,1fr)_auto]"
        >
          <span className="text-center text-xs text-muted-foreground">
            {(startAt ?? 0) + index + 1}
          </span>
          {track.artwork ? (
            <img
              src={track.artwork}
              alt=""
              loading="lazy"
              sizes="48px"
              className="h-11 w-11 rounded-lg object-cover"
            />
          ) : (
            <div aria-hidden="true" className="h-11 w-11 rounded-lg bg-muted" />
          )}
          <div className="min-w-0">
            <button
              className="max-w-full truncate text-left text-sm font-semibold hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              onClick={() => void player.playTrack(track, tracks)}
              disabled={!track.eligible}
              aria-label={`Play ${track.title}`}
            >
              {track.title}
            </button>
            <p className="truncate text-xs text-muted-foreground">
              {track.artist}
              {track.license ? ` · ${track.license}` : ""}
            </p>
            {!track.eligible && (
              <p className="mt-1 text-xs text-destructive" role="status">
                {reasonLabel(track.reasonCode)}
              </p>
            )}
            {track.parentalWarning && (
              <p className="mt-1 text-xs text-muted-foreground">
                Content warning · manual playback only
              </p>
            )}
            {!compact && (
              <a
                href={track.attribution.link}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-muted-foreground underline"
              >
                Attribution: {track.attribution.artist} — Audius
              </a>
            )}
          </div>
          <div className="flex items-center">
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Add ${track.title} to queue`}
              disabled={!track.eligible}
              onClick={() => player.addToQueue(track)}
            >
              <ListPlus />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`${onUnlike ? "Remove from Liked Songs" : "Like"} ${track.title}`}
              onClick={() =>
                onUnlike
                  ? onUnlike(track)
                  : void musicService.like(track.providerTrackId).catch(() => undefined)
              }
            >
              <Heart />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Play ${track.title}`}
              disabled={!track.eligible}
              onClick={() => void player.playTrack(track, tracks)}
            >
              <Play />
            </Button>
          </div>
        </li>
      ))}
      {tracks.length === 0 && (
        <li className="p-8 text-center text-sm text-muted-foreground">No tracks to show yet.</li>
      )}
    </ol>
  );
}

export function MusicPageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">{title}</h1>
        {description && (
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function MusicLoading({ label = "Loading music" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-3">
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-16 w-full rounded-xl" />
      <Skeleton className="h-16 w-full rounded-xl" />
    </div>
  );
}

export function MusicError({
  title = "Music is temporarily unavailable",
  message = "Try again in a little while.",
}: {
  title?: string;
  message?: string;
}) {
  return (
    <Alert role="alert">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

export function UnavailableTrackMessage({ reason }: { reason: string }) {
  return (
    <Alert role="status">
      <AlertTitle>Track unavailable</AlertTitle>
      <AlertDescription>{reasonLabel(reason)}</AlertDescription>
    </Alert>
  );
}
