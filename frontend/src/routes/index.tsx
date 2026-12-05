import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  Compass,
  Disc3,
  Headphones,
  Heart,
  Info,
  ListMusic,
  Radio,
  Sparkles,
  Users,
  Waves,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MusicScene } from "@/components/music/brand";
import { Footer, Header } from "@/components/music/site-shell";
import { pageHead } from "@/lib/music-ui";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Find your next favorite",
      "KALjnr MUSIC is in development. Music will come from external providers where their terms and your region allow it.",
    ),
  component: Index,
});
const features = [
  {
    icon: Compass,
    title: "Music discovery (planned)",
    text: "Explore fresh sounds and unexpected favorites when music discovery launches.",
  },
  {
    icon: ListMusic,
    title: "Playlists (planned)",
    text: "Bring your favorite tracks together in playlists when the feature is ready.",
  },
  {
    icon: Users,
    title: "Community (planned)",
    text: "Connect with other listeners when community features become available.",
  },
  {
    icon: Heart,
    title: "Free access (planned)",
    text: "The service is planned to be free. Features and availability are still being evaluated.",
  },
];
function Index() {
  return (
    <>
      <Header />
      <main>
        <section className="hero site-container">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="eyebrow-dot" />
              FOR THE LOVE OF MUSIC
            </span>
            <h1>
              Find your next
              <br />
              <span>favorite.</span>
              <br />
              Share the feeling.
            </h1>
            <p className="hero-description">
              We are designing a place to discover music, collect favorites, and connect with other
              listeners.
            </p>
            <div className="hero-actions">
              <Button asChild size="lg">
                <Link to="/signup">
                  Preview sign-up <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/login">Log in</Link>
              </Button>
            </div>
            <div className="hero-assurance">
              <span>
                <Check size={13} className="text-primary" />
                Design preview
              </span>
              <span>
                <Check size={13} className="text-primary" />
                No live accounts or music
              </span>
            </div>
          </div>
          <MusicScene />
        </section>
        <div className="discover-strip site-container">
          <p>A WHOLE WORLD OF SOUND. YOUR WAY.</p>
          <div className="genre-list">
            <span>
              <Headphones />
              Indie & alternative
            </span>
            <span>
              <Waves />
              Electronic
            </span>
            <span>
              <Radio />
              Hip-hop & R&B
            </span>
            <span>
              <Disc3 />
              Jazz & soul
            </span>
            <span>
              <Sparkles />
              And beyond
            </span>
          </div>
        </div>
        <section className="features-section site-container">
          <div className="section-heading">
            <h2>
              More than listening.
              <br className="sm:hidden" /> A little belonging.
            </h2>
            <p>Find your sound. Make it yours.</p>
          </div>
          <div className="feature-grid">
            {features.map((feature) => (
              <article className="feature-card" key={feature.title}>
                <div className="feature-icon">
                  <feature.icon size={21} />
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>
          <p className="license-notice">
            <Info size={12} />
            KALjnr MUSIC is in development. Music will come from external providers where their
            terms and your region allow it. Availability will vary by track and region.
          </p>
        </section>
        <section className="cta-band">
          <div className="cta-inner site-container">
            <div>
              <h2>Your next favorite is out there.</h2>
              <p>Come find it. Bring your friends.</p>
            </div>
            <Button asChild size="lg">
              <Link to="/signup">
                Preview sign-up <ArrowRight />
              </Link>
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
