import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock3, Heart, ListMusic } from "lucide-react";
import { MusicPageHeading } from "@/components/music/track-list";
export const Route = createFileRoute("/listen/library")({ component: LibraryPage });
function LibraryPage() {
  const cards = [
    {
      to: "/listen/playlists",
      label: "Your playlists",
      description: "Private collections and playlists you share.",
      icon: ListMusic,
    },
    {
      to: "/listen/liked",
      label: "Liked Songs",
      description: "Tracks you saved for later.",
      icon: Heart,
    },
    {
      to: "/listen/history",
      label: "Listening History",
      description: "Your private recent listening activity.",
      icon: Clock3,
    },
  ] as const;
  return (
    <>
      <MusicPageHeading
        title="Your library"
        description="Your saved music and listening activity are private to your account."
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(({ to, label, description, icon: Icon }) => (
          <Link
            key={label}
            to={to}
            className="rounded-xl border border-border bg-card p-5 transition-colors hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Icon className="mb-5 text-primary" />
            <h2 className="font-display text-lg font-semibold">{label}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
