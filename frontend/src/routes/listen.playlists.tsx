import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { ListMusic, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MusicError, MusicLoading, MusicPageHeading } from "@/components/music/track-list";
import { musicService } from "@/lib/music-service";
export const Route = createFileRoute("/listen/playlists")({ component: PlaylistsPage });
function PlaylistsPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState<"mine" | "public">("mine");
  const lists = useQuery({
    queryKey: ["music", "playlists", visibility],
    queryFn: () => musicService.playlists(visibility),
  });
  const create = (event: FormEvent) => {
    event.preventDefault();
    const value = title.trim();
    if (!value) return;
    void musicService
      .createPlaylist({ title: value })
      .then(({ playlist }) =>
        router.navigate({ to: "/listen/playlist/$id", params: { id: playlist.id } }),
      );
  };
  return (
    <>
      <MusicPageHeading
        title="Playlists"
        description="Create a private playlist, or share one with other people in this beta."
      />
      <div role="tablist" aria-label="Playlist view" className="mb-4 flex gap-2">
        {(["mine", "public"] as const).map((item) => (
          <Button
            key={item}
            role="tab"
            aria-selected={visibility === item}
            variant={visibility === item ? "default" : "outline"}
            className="rounded-full capitalize"
            onClick={() => setVisibility(item)}
          >
            {item === "mine" ? "Your playlists" : "Shared playlists"}
          </Button>
        ))}
      </div>
      <form onSubmit={create} className="mb-5 flex max-w-lg gap-2">
        <Input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="New playlist name"
          aria-label="New playlist name"
          maxLength={100}
        />
        <Button type="submit" disabled={!title.trim()}>
          <Plus /> Create
        </Button>
      </form>
      {lists.isPending ? (
        <MusicLoading label="Loading playlists" />
      ) : lists.isError ? (
        <MusicError />
      ) : lists.data.playlists.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lists.data.playlists.map((playlist) => (
            <Link
              key={playlist.id}
              to="/listen/playlist/$id"
              params={{ id: playlist.id }}
              className="group rounded-xl border border-border bg-card p-5 transition-colors hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <ListMusic className="mb-4 text-primary" />
              <h2 className="font-display text-lg font-semibold">{playlist.title}</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {playlist.trackCount} tracks · {playlist.isPublic ? "Shared" : "Private"}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          {visibility === "mine"
            ? "You haven’t made a playlist yet. Start one above."
            : "No shared playlists are available."}
        </div>
      )}
    </>
  );
}
