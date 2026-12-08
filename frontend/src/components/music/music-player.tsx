import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Heart,
  ListMusic,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { musicService } from "@/lib/music-service";
import { nextPlayableIndex, type RepeatMode } from "@/lib/music-player-state";
import type { MusicTrack } from "@/lib/music-types";

type PlayerContextValue = {
  queue: MusicTrack[];
  queueLoaded: boolean;
  queueError: boolean;
  currentTrack: MusicTrack | null;
  currentIndex: number;
  isPlaying: boolean;
  message: string;
  setQueue: (tracks: MusicTrack[], persist?: boolean) => void;
  addToQueue: (track: MusicTrack) => void;
  playTrack: (track: MusicTrack, tracks?: MusicTrack[]) => Promise<void>;
  togglePlay: () => Promise<void>;
  next: (automatic?: boolean) => Promise<void>;
  previous: () => Promise<void>;
  shuffle: boolean;
  setShuffle: (value: boolean) => void;
  repeat: RepeatMode;
  setRepeat: (value: RepeatMode) => void;
  toggleLike: () => Promise<void>;
  currentTime: number;
  duration: number;
  volume: number;
  setVolume: (value: number) => void;
  seek: (value: number) => void;
};
const PlayerContext = createContext<PlayerContextValue | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export function useMusicPlayer() {
  const value = useContext(PlayerContext);
  if (!value) throw new Error("useMusicPlayer must be used inside MusicPlayerProvider");
  return value;
}

export function MusicPlayerProvider({ children }: { children: ReactNode }) {
  const audio = useRef<HTMLAudioElement>(null);
  const retrying = useRef(false);
  const [queue, setQueueState] = useState<MusicTrack[]>([]);
  const [queueLoaded, setQueueLoaded] = useState(false);
  const [queueError, setQueueError] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [message, setMessage] = useState("");
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.8);
  const currentTrack = queue[currentIndex] ?? null;

  useEffect(() => {
    void musicService
      .queue()
      .then(({ tracks }) => setQueueState(tracks))
      .catch(() => setQueueError(true))
      .finally(() => setQueueLoaded(true));
  }, []);

  const setQueue = (tracks: MusicTrack[], persist = true) => {
    const playingId = currentTrack?.providerTrackId;
    setQueueState(tracks);
    setCurrentIndex(
      playingId ? tracks.findIndex((track) => track.providerTrackId === playingId) : -1,
    );
    if (persist)
      void musicService
        .saveQueue(tracks)
        .then(() => setQueueError(false))
        .catch(() => setQueueError(true));
  };
  const addToQueue = (track: MusicTrack) =>
    setQueue([...queue.filter((item) => item.providerTrackId !== track.providerTrackId), track]);
  const playAt = async (index: number, retry = false, sourceQueue = queue) => {
    const track = sourceQueue[index];
    if (!track?.eligible) {
      setMessage("This track is unavailable or restricted and cannot be played.");
      return;
    }
    if (!retry) {
      retrying.current = false;
      setMessage(
        track.parentalWarning ? "Content warning: playback started by your direct selection." : "",
      );
    }
    try {
      const stream = await musicService.stream(track.providerTrackId);
      if (audio.current) {
        audio.current.src = stream.url;
        audio.current.volume = volume;
        setCurrentIndex(index);
        await audio.current.play();
        retrying.current = false;
        setIsPlaying(true);
        void musicService.recordHistory(track.providerTrackId).catch(() => undefined);
      }
    } catch {
      if (!retrying.current) {
        retrying.current = true;
        await playAt(index, true, sourceQueue);
      } else {
        retrying.current = false;
        setIsPlaying(false);
        setMessage("Playback could not start. This track may be unavailable right now.");
        await advance(true);
      }
    }
  };
  const playTrack = async (track: MusicTrack, tracks = queue) => {
    const list = tracks.some((item) => item.providerTrackId === track.providerTrackId)
      ? tracks
      : [...tracks, track];
    setQueue(list);
    const index = list.findIndex((item) => item.providerTrackId === track.providerTrackId);
    await playAt(index, false, list);
  };
  const advance = async (automatic = false) => {
    const index = nextPlayableIndex(queue, currentIndex, { repeat, shuffle, automatic });
    if (index === null) {
      setIsPlaying(false);
      if (automatic) setMessage("No more eligible tracks in the queue.");
      return;
    }
    await playAt(index);
  };
  const togglePlay = async () => {
    if (!audio.current) return;
    if (isPlaying) {
      audio.current.pause();
      setIsPlaying(false);
    } else if (currentTrack) await playAt(currentIndex);
    else if (queue.length) await advance();
  };
  const previous = async () => {
    if (audio.current && audio.current.currentTime > 3) {
      audio.current.currentTime = 0;
      return;
    }
    for (let i = currentIndex - 1; i >= 0; i--)
      if (queue[i]?.eligible) return void (await playAt(i));
    if (repeat === "all")
      for (let i = queue.length - 1; i > currentIndex; i--)
        if (queue[i]?.eligible) return void (await playAt(i));
  };
  const toggleLike = async () => {
    if (!currentTrack) return;
    try {
      await musicService.like(currentTrack.providerTrackId);
      setMessage("Added to Liked Songs.");
    } catch {
      setMessage("Could not update Liked Songs right now.");
    }
  };
  const setVolume = (value: number) => {
    const next = Math.min(1, Math.max(0, value));
    setVolumeState(next);
    if (audio.current) audio.current.volume = next;
  };
  const seek = (value: number) => {
    if (audio.current && duration) audio.current.currentTime = value;
  };

  const value: PlayerContextValue = {
    queue,
    queueLoaded,
    queueError,
    currentTrack,
    currentIndex,
    isPlaying,
    message,
    setQueue,
    addToQueue,
    playTrack,
    togglePlay,
    next: advance,
    previous,
    shuffle,
    setShuffle,
    repeat,
    setRepeat,
    toggleLike,
    currentTime,
    duration,
    volume,
    setVolume,
    seek,
  };

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <audio
        ref={audio}
        preload="none"
        aria-label="Music playback"
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)}
        onEnded={() => void advance(true)}
        onError={() => {
          if (currentIndex < 0) return;
          if (!retrying.current) {
            retrying.current = true;
            void playAt(currentIndex, true);
          } else {
            setIsPlaying(false);
            setMessage("Playback ended because Audius could not provide this track.");
            retrying.current = false;
            void advance(true);
          }
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />
      <PersistentPlayer />
    </PlayerContext.Provider>
  );
}

function PersistentPlayer() {
  const player = useMusicPlayer();
  const [expanded, setExpanded] = useState(false);
  const track = player.currentTrack;
  const formatTime = (seconds: number) =>
    `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
  return (
    <>
      <div className="fixed inset-x-0 bottom-[4.25rem] z-40 border-t border-border bg-card/95 px-3 py-2 backdrop-blur lg:bottom-0 lg:px-6">
        {player.message && (
          <p role="status" className="mx-auto max-w-7xl pb-1 text-xs text-muted-foreground">
            {player.message}
          </p>
        )}
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {track?.artwork ? (
              <img
                src={track.artwork}
                alt=""
                loading="lazy"
                className="h-11 w-11 rounded-lg object-cover"
              />
            ) : (
              <div className="h-11 w-11 rounded-lg bg-muted" />
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{track?.title ?? "Choose a track"}</p>
              {track ? (
                <a
                  href={track.attribution.link}
                  target="_blank"
                  rel="noreferrer"
                  className="block truncate text-xs text-muted-foreground"
                >
                  {track.attribution.artist} · Audius
                </a>
              ) : (
                <p className="text-xs text-muted-foreground">Private beta player</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Previous track"
              onClick={() => void player.previous()}
            >
              <SkipBack />
            </Button>
            <Button
              size="icon"
              aria-label={player.isPlaying ? "Pause" : "Play"}
              className="h-11 w-11 rounded-full bg-primary text-primary-foreground"
              onClick={() => void player.togglePlay()}
            >
              {player.isPlaying ? <Pause /> : <Play />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Next track"
              onClick={() => void player.next()}
            >
              <SkipForward />
            </Button>
          </div>
          <div className="hidden min-w-32 flex-1 items-center gap-2 md:flex">
            <span className="text-xs text-muted-foreground">{formatTime(player.currentTime)}</span>
            <input
              aria-label="Seek playback"
              type="range"
              min={0}
              max={player.duration || 0}
              value={Math.min(player.currentTime, player.duration || 0)}
              onChange={(event) => player.seek(Number(event.target.value))}
              className="w-full accent-primary"
            />
            <span className="text-xs text-muted-foreground">{formatTime(player.duration)}</span>
          </div>
          <div className="hidden items-center gap-1 md:flex">
            <Button
              variant="ghost"
              size="icon"
              aria-label={player.shuffle ? "Turn shuffle off" : "Turn shuffle on"}
              aria-pressed={player.shuffle}
              onClick={() => player.setShuffle(!player.shuffle)}
            >
              <Shuffle />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Repeat ${player.repeat}`}
              onClick={() =>
                player.setRepeat(
                  player.repeat === "off" ? "all" : player.repeat === "all" ? "one" : "off",
                )
              }
            >
              <Repeat />
            </Button>
            <Volume2 size={17} aria-hidden="true" />
            <input
              aria-label="Volume"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={player.volume}
              onChange={(event) => player.setVolume(Number(event.target.value))}
              className="w-20 accent-primary"
            />
            {track && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Like current track"
                onClick={() => void player.toggleLike()}
              >
                <Heart />
              </Button>
            )}
            <Button variant="ghost" size="icon" aria-label="Open queue" asChild>
              <Link to="/listen/queue">
                <ListMusic />
              </Link>
            </Button>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={expanded ? "Collapse player" : "Expand player"}
            className="md:hidden"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <X /> : <Maximize2 />}
          </Button>
        </div>
        {expanded && (
          <div className="mx-auto mt-3 grid max-w-7xl gap-3 border-t border-border pt-3 md:hidden">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{formatTime(player.currentTime)}</span>
              <input
                aria-label="Seek playback"
                type="range"
                min={0}
                max={player.duration || 0}
                value={Math.min(player.currentTime, player.duration || 0)}
                onChange={(event) => player.seek(Number(event.target.value))}
                className="mx-3 flex-1 accent-primary"
              />
              <span>{formatTime(player.duration)}</span>
            </div>
            <div className="flex items-center justify-around">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Toggle shuffle"
                onClick={() => player.setShuffle(!player.shuffle)}
              >
                <Shuffle />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Cycle repeat"
                onClick={() =>
                  player.setRepeat(
                    player.repeat === "off" ? "all" : player.repeat === "all" ? "one" : "off",
                  )
                }
              >
                <Repeat />
              </Button>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <Volume2 size={16} />
                <input
                  aria-label="Volume"
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={player.volume}
                  onChange={(event) => player.setVolume(Number(event.target.value))}
                  className="w-24 accent-primary"
                />
              </label>
              <Button variant="ghost" size="icon" aria-label="Open queue" asChild>
                <Link to="/listen/queue">
                  <ListMusic />
                </Link>
              </Button>
              {track && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Like current track"
                  onClick={() => void player.toggleLike()}
                >
                  <Heart />
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
