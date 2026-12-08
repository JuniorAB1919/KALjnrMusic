import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MusicError,
  MusicLoading,
  MusicPageHeading,
  TrackList,
} from "@/components/music/track-list";
import { musicService } from "@/lib/music-service";
import { MusicServiceError } from "@/lib/music-service";
import type { MusicTrack } from "@/lib/music-types";
export const Route = createFileRoute("/listen/playlist/$id")({ component: PlaylistPage });
function PlaylistPage() {
  const { id } = Route.useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const playlistQuery = useQuery({
    queryKey: ["music", "playlist", id],
    queryFn: () => musicService.playlist(id),
  });
  const [title, setTitle] = useState("");
  const [trackQuery, setTrackQuery] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const results = useQuery({
    queryKey: ["music", "playlist-add", searchTerm],
    queryFn: () => musicService.search(searchTerm, "tracks", 10),
    enabled: searchTerm.length > 1,
  });
  if (playlistQuery.isPending) return <MusicLoading label="Loading playlist" />;
  if (playlistQuery.isError)
    return (
      <MusicError
        title="Playlist unavailable"
        message={
          playlistQuery.error instanceof MusicServiceError && playlistQuery.error.status === 404
            ? "This playlist is private or no longer available."
            : "Try opening this playlist again."
        }
      />
    );
  const playlist = playlistQuery.data;
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["music", "playlist", id] });
  const move = async (index: number, direction: -1 | 1) => {
    const tracks = [...playlist.tracks];
    const target = index + direction;
    if (target < 0 || target >= tracks.length) return;
    [tracks[index], tracks[target]] = [tracks[target]!, tracks[index]!];
    await musicService.reorderPlaylist(id, tracks);
    refresh();
  };
  return (
    <>
      <MusicPageHeading
        title={playlist.title}
        description={playlist.description || `Playlist · ${playlist.tracks.length} tracks`}
        action={
          <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
            {playlist.isPublic ? "Shared playlist" : "Private playlist"}
          </span>
        }
      />
      <div className="mb-5 flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <Link to="/listen/library">Your library</Link>
        </Button>
        {playlist.permalink && (
          <Button asChild variant="outline">
            <a href={playlist.permalink} target="_blank" rel="noreferrer">
              Audius attribution
            </a>
          </Button>
        )}
        {playlist.isOwner && (
          <Button
            variant="outline"
            onClick={() =>
              void musicService.updatePlaylist(id, { isPublic: !playlist.isPublic }).then(refresh)
            }
          >
            {playlist.isPublic ? "Make private" : "Share playlist"}
          </Button>
        )}
        {playlist.isOwner && (
          <Button
            variant="destructive"
            onClick={() =>
              void musicService
                .deletePlaylist(id)
                .then(() => router.navigate({ to: "/listen/library" }))
            }
          >
            <Trash2 /> Delete playlist
          </Button>
        )}
      </div>
      {playlist.isOwner && (
        <section className="mb-5 grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2">
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (title.trim())
                void musicService.updatePlaylist(id, { title: title.trim() }).then(refresh);
            }}
          >
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={playlist.title}
              aria-label="Playlist title"
            />
            <Button type="submit">Rename</Button>
          </form>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const value = trackQuery.trim();
              if (value) setSearchTerm(value);
            }}
          >
            <Input
              value={trackQuery}
              onChange={(event) => setTrackQuery(event.target.value)}
              placeholder="Search tracks to add"
              aria-label="Search tracks to add"
            />
            <Button type="submit">
              <Plus /> Add
            </Button>
          </form>
          {searchTerm && results.data && (
            <div className="sm:col-span-2">
              {(results.data.results as MusicTrack[]).map((track) => (
                <div
                  key={track.providerTrackId}
                  className="flex items-center justify-between border-t border-border py-2 text-sm"
                >
                  <span className="truncate">
                    {track.title} · {track.artist}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!track.eligible}
                    onClick={() =>
                      void musicService.addPlaylistTrack(id, track.providerTrackId).then(refresh)
                    }
                  >
                    Add
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
      {playlist.isOwner ? (
        <>
          {playlist.tracks.map((track, index) => (
            <div key={`${track.providerTrackId}-${index}`} className="mb-2 flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <TrackList tracks={[track]} compact />
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Move ${track.title} up`}
                disabled={index === 0}
                onClick={() => void move(index, -1)}
              >
                <ArrowUp />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Move ${track.title} down`}
                disabled={index === playlist.tracks.length - 1}
                onClick={() => void move(index, 1)}
              >
                <ArrowDown />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove ${track.title}`}
                onClick={() =>
                  void musicService.removePlaylistTrack(id, track.providerTrackId).then(refresh)
                }
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          {!playlist.tracks.length && (
            <p className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
              This playlist is empty. Search for a track above to add one.
            </p>
          )}
        </>
      ) : (
        <TrackList tracks={playlist.tracks} />
      )}
    </>
  );
}
