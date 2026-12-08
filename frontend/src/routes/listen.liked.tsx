import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  MusicError,
  MusicLoading,
  MusicPageHeading,
  TrackList,
} from "@/components/music/track-list";
import { musicService } from "@/lib/music-service";
import type { MusicTrack } from "@/lib/music-types";
export const Route = createFileRoute("/listen/liked")({ component: LikedPage });
function LikedPage() {
  const queryClient = useQueryClient();
  const liked = useQuery({ queryKey: ["music", "likes"], queryFn: musicService.likes });
  const remove = (track: MusicTrack) =>
    void musicService
      .unlike(track.providerTrackId)
      .then(() => queryClient.invalidateQueries({ queryKey: ["music", "likes"] }));
  return (
    <>
      <MusicPageHeading
        title="Liked Songs"
        description="Tracks you’ve saved. Metadata and availability are checked each time you open this list."
      />
      {liked.isPending ? (
        <MusicLoading />
      ) : liked.isError ? (
        <MusicError />
      ) : (
        <TrackList tracks={liked.data.tracks} onUnlike={remove} />
      )}
    </>
  );
}
