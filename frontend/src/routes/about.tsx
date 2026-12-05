import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Footer, Header } from "@/components/music/site-shell";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/music-ui";
export const Route = createFileRoute("/about")({
  head: () =>
    pageHead(
      "About us",
      "KALjnr MUSIC is a free space for music discovery, personal playlists and community.",
    ),
  component: Page,
});
function Page() {
  return (
    <>
      <Header />
      <main className="site-container info-page">
        <span className="eyebrow">FOR THE LOVE OF MUSIC</span>
        <h1>
          A little music.
          <br />A lot of connection.
        </h1>
        <p>
          KALjnr MUSIC is in development. We plan to help listeners discover music, collect tracks,
          and share playlists when those features are ready.
        </p>
        <h2>Your taste belongs here.</h2>
        <p>
          From late-night electronic to Sunday-morning soul, there’s room for every kind of
          listener. Find people who share your taste—and people who open your ears to something
          different.
        </p>
        <h2>Free access planned. Privacy matters.</h2>
        <p>
          Listening activity is planned to be private by default. Privacy controls are not live yet.
        </p>
        <p>
          Music will come from external providers where their terms and your region allow it.
          Availability will vary by track and region.
        </p>
        <Button asChild size="lg" className="mt-5">
          <Link to="/signup">
            Preview sign-up <ArrowRight />
          </Link>
        </Button>
      </main>
      <Footer />
    </>
  );
}
