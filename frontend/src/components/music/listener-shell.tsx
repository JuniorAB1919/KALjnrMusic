import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import {
  AudioLines,
  Compass,
  Clock3,
  Heart,
  Home,
  ListMusic,
  Library,
  Search,
  Disc3,
  Music2,
} from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { MusicError } from "./track-list";
import { musicService, MusicServiceError } from "@/lib/music-service";
import { MusicPlayerProvider } from "./music-player";

const links = [
  { to: "/listen", label: "Home", icon: Home },
  { to: "/listen/explore", label: "Explore", icon: Compass },
  { to: "/listen/library", label: "Library", icon: Library },
  { to: "/listen/liked", label: "Liked Songs", icon: Heart },
  { to: "/listen/playlists", label: "Playlists", icon: ListMusic },
  { to: "/listen/history", label: "History", icon: Clock3 },
] as const;

export function ListenerLayout() {
  return (
    <ListenerShell>
      <Outlet />
    </ListenerShell>
  );
}

export function ListenerShell({ children }: { children?: ReactNode }) {
  const [access, setAccess] = useState<"loading" | "allowed" | "unavailable" | "error">("loading");
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  useEffect(() => {
    let alive = true;
    void musicService
      .genres()
      .then(() => {
        if (alive) setAccess("allowed");
      })
      .catch((error: unknown) => {
        if (!alive) return;
        setAccess(
          error instanceof MusicServiceError &&
            (error.code === "MUSIC_NOT_AVAILABLE" || error.status === 404 || error.status === 401)
            ? "unavailable"
            : "error",
        );
      });
    return () => {
      alive = false;
    };
  }, []);
  const search = (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    if (q) void navigate({ to: "/listen/explore", search: { q } });
  };
  if (access === "loading")
    return (
      <main className="min-h-screen bg-background p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="mt-8 h-64 w-full" />
      </main>
    );
  if (access === "unavailable")
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <Alert className="max-w-lg">
          <Music2 />
          <AlertTitle>Music is not available yet</AlertTitle>
          <AlertDescription>
            This private beta is limited to approved, verified accounts.
          </AlertDescription>
        </Alert>
      </main>
    );
  if (access === "error")
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-lg">
          <MusicError
            title="Music is temporarily unavailable"
            message="We could not check private beta access. Try again in a moment."
          />
        </div>
      </main>
    );
  return (
    <MusicPlayerProvider>
      <div className="min-h-screen bg-background pb-36 text-foreground lg:pb-24">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-card px-4 py-6 lg:flex">
          <Link
            to="/listen"
            className="mb-8 flex items-center gap-3 px-2 font-display text-xl font-semibold"
          >
            <AudioLines className="text-primary" />
            KALjnr MUSIC
          </Link>
          <nav aria-label="Music navigation" className="grid gap-1">
            {links.map(({ to, label, icon: Icon }) => (
              <Link
                key={label}
                to={to}
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Icon size={18} />
                {label}
              </Link>
            ))}
          </nav>
          <p className="mt-auto px-3 text-xs leading-relaxed text-muted-foreground">
            Private beta · Audius content · Rights are being confirmed
          </p>
        </aside>
        <div className="lg:pl-64">
          <header className="sticky top-0 z-20 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:px-6">
            <div className="mx-auto flex max-w-7xl items-center gap-3">
              <form onSubmit={search} role="search" className="relative w-full max-w-xl">
                <Search
                  aria-hidden="true"
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search tracks, artists, playlists"
                  aria-label="Search music"
                  className="pl-10"
                />
              </form>
              <span className="ml-auto hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
                <Disc3 size={16} className="text-primary" />
                Private beta
              </span>
            </div>
          </header>
          <div className="border-b border-primary/20 bg-primary/5 px-4 py-2 text-center text-xs text-muted-foreground sm:text-sm">
            Private test. Music is provided by Audius. Rights are being confirmed.
          </div>
          <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {children ?? <Outlet />}
          </main>
        </div>
        <nav
          aria-label="Mobile music navigation"
          className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-6 border-t border-border bg-card px-1 pb-[max(env(safe-area-inset-bottom),0.25rem)] pt-1 lg:hidden"
        >
          {links.map(({ to, label, icon: Icon }) => (
            <Link
              key={label}
              to={to}
              aria-label={label}
              className="flex flex-col items-center gap-1 rounded-lg py-2 text-[10px] text-muted-foreground hover:text-primary"
            >
              <Icon size={18} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </MusicPlayerProvider>
  );
}
