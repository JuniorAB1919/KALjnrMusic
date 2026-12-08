import { createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Alert } from "@/components/music/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  checkProviderSpikeAccess,
  ProviderSpikeError,
  resolveProviderStream,
  searchProviderTracks,
  type ProviderSpikeTrack,
} from "@/lib/provider-spike-api";

export const Route = createFileRoute("/dev/provider-spike")({
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound();
  },
  component: ProviderSpikePage,
});

function ProviderSpikePage() {
  const [access, setAccess] = useState<"checking" | "allowed" | "hidden">("checking");
  const [query, setQuery] = useState("");
  const [tracks, setTracks] = useState<ProviderSpikeTrack[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [stream, setStream] = useState<{ trackId: string; url: string } | null>(null);

  useEffect(() => {
    let active = true;
    void checkProviderSpikeAccess()
      .then(() => {
        if (active) setAccess("allowed");
      })
      .catch(() => {
        if (active) setAccess("hidden");
      });
    return () => {
      active = false;
    };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || access !== "allowed") return;
    setBusy(true);
    setMessage("");
    setStream(null);
    try {
      const result = await searchProviderTracks(query);
      setTracks(result.tracks);
    } catch {
      setTracks([]);
      setMessage("Search is unavailable right now. Try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  async function play(track: ProviderSpikeTrack) {
    if (!track.eligible) return;
    setMessage("");
    setStream(null);
    try {
      const result = await resolveProviderStream(track.providerTrackId);
      setStream({ trackId: track.providerTrackId, url: result.url });
    } catch (error) {
      const code = error instanceof ProviderSpikeError ? error.code : "UPSTREAM_ERROR";
      setMessage(
        code === "KEY_RESTRICTED"
          ? "Audius refused this track for the configured API key."
          : "This track could not be played right now.",
      );
    }
  }

  if (access !== "allowed") return null;

  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-8">
      <Alert>Private provider test. Not public. Rights not confirmed.</Alert>
      <Card>
        <CardHeader>
          <CardTitle>Audius provider spike</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="flex gap-3" onSubmit={submit}>
            <Input
              aria-label="Search Audius tracks"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search tracks"
              maxLength={100}
              minLength={2}
              required
            />
            <Button disabled={busy}>{busy ? "Searching…" : "Search"}</Button>
          </form>
        </CardContent>
      </Card>

      {message && <Alert kind="error">{message}</Alert>}
      {tracks.map((track) => (
        <Card key={track.providerTrackId}>
          <CardHeader>
            <CardTitle>{track.title}</CardTitle>
            <p className="text-sm text-muted-foreground">{track.artist}</p>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm">License: {track.license ?? "Not provided"}</p>
            <p className="text-sm">
              Eligibility:{" "}
              {track.eligible ? "Eligible" : `Blocked — ${track.reasonCode ?? "UPSTREAM_ERROR"}`}
            </p>
            <p className="text-sm">
              Attribution: {track.attribution.artist} — {track.attribution.title} ·{" "}
              <a
                href={track.attribution.link}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                Audius
              </a>
            </p>
            {track.parentalWarning && (
              <Alert kind="error">
                Parental warning{track.parentalWarningType ? `: ${track.parentalWarningType}` : ""}.
                This track will not autoplay.
              </Alert>
            )}
            {track.eligible && (
              <Button variant="outline" onClick={() => void play(track)}>
                Load player
              </Button>
            )}
            {stream?.trackId === track.providerTrackId && (
              <audio
                className="w-full"
                controls
                preload="none"
                src={stream.url}
                onError={() => setMessage("This track is currently unavailable for playback.")}
              >
                Audio playback is unavailable in this browser.
              </audio>
            )}
          </CardContent>
        </Card>
      ))}
      {!tracks.length && query && !busy && !message && (
        <p className="text-sm text-muted-foreground">No results to show.</p>
      )}
    </main>
  );
}
