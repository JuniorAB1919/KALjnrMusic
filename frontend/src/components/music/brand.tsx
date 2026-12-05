import { Link } from "@tanstack/react-router";
import { AudioLines, ArrowRight, Heart, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function Logo({ iconOnly = false }: { iconOnly?: boolean }) {
  return (
    <Link to="/" className="logo" aria-label="KALjnr MUSIC home">
      <svg className="logo-mark" viewBox="0 0 28 34" fill="none" aria-hidden="true">
        <path
          d="M3 11v12M9 5v24M15 10v14M21 2v30M27 12v10"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      {!iconOnly && (
        <span>
          <span className="logo-name">KALjnr</span>
          <span className="logo-music">MUSIC</span>
        </span>
      )}
    </Link>
  );
}
export function Artwork({ kind = "violet" }: { kind?: "violet" | "peach" | "blue" }) {
  if (kind === "peach")
    return (
      <svg
        className="artwork"
        viewBox="0 0 300 300"
        role="img"
        aria-label="Original peach and pink geometric album artwork"
      >
        <rect width="300" height="300" className="art-peach" />
        <path d="M0 40 300 190v110H0z" className="art-pink" />
        <path d="m0 230 210-230h90L40 300H0z" className="art-lilac" />
        <path d="M150 0v300M0 150h300" stroke="var(--art-peach)" strokeWidth="1" opacity=".5" />
        <text x="23" y="45" fontFamily="Outfit, sans-serif" fontSize="24" fill="var(--art-ink)">
          soft focus
        </text>
        <text
          x="24"
          y="275"
          fontFamily="Inter, sans-serif"
          fontSize="8"
          fill="var(--art-ink)"
          letterSpacing="3"
        >
          SLOW DOWN. STAY A WHILE.
        </text>
      </svg>
    );
  if (kind === "blue")
    return (
      <svg
        className="artwork"
        viewBox="0 0 300 300"
        role="img"
        aria-label="Original cyan wave artwork"
      >
        <rect width="300" height="300" className="art-blue" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <path
            key={i}
            d={`M-30 ${90 + i * 24} Q110 ${-30 + i * 24} 185 ${130 + i * 24} T340 ${130 + i * 24}`}
            stroke="var(--primary)"
            strokeWidth="12"
            fill="none"
            opacity={0.3 + i * 0.08}
          />
        ))}
      </svg>
    );
  return (
    <svg
      className="artwork"
      viewBox="0 0 300 300"
      role="img"
      aria-label="Original lilac and violet sculptural artwork for Midnight Frequencies"
    >
      <rect width="300" height="300" className="art-lilac" />
      <path d="M0 225 300 80v220H0z" className="art-violet" />
      <path d="M0 0h300v62L0 207z" fill="var(--pink)" opacity=".35" />
      <g transform="translate(147 143) rotate(-28)">
        {Array.from({ length: 17 }, (_, i) => (
          <ellipse
            key={i}
            cx={0}
            cy={i * 4 - 30}
            rx={81 - i * 1.7}
            ry={40 - i * 0.7}
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="5"
          />
        ))}
      </g>
      <text
        x="20"
        y="31"
        fontFamily="Inter, sans-serif"
        fontSize="8"
        fill="var(--art-ink)"
        letterSpacing="3"
      >
        A COLLECTION FOR THE AFTER HOURS
      </text>
      <text x="20" y="260" fontFamily="Outfit, sans-serif" fontSize="29" fill="var(--foreground)">
        midnight
      </text>
      <text x="20" y="285" fontFamily="Outfit, sans-serif" fontSize="29" fill="var(--foreground)">
        frequencies.
      </text>
    </svg>
  );
}
export function MusicScene({ interactive = true }: { interactive?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const [liked, setLiked] = useState(false);
  const [track, setTrack] = useState(0);
  const tracks = ["Weightless", "After Hours", "Daydream"];
  return (
    <div className="music-scene" aria-label="A glimpse of KALjnr MUSIC">
      <div className="scene-glow" />
      <div className="scene-caption">
        <AudioLines size={13} /> YOUR NEXT FAVORITE IS HERE
      </div>
      <div className="featured-album">
        <div className="featured-art">
          <Artwork />
        </div>
        <div className="album-caption">
          <div>
            <h3>Midnight Frequencies</h3>
            <p>A little late-night escape · 24 tracks</p>
          </div>
          <ArrowRight size={17} className="text-muted-foreground" />
        </div>
      </div>
      <div className="mini-album">
        <div className="featured-art">
          <Artwork kind="peach" />
        </div>
        <h3>Soft Focus</h3>
        <p>For the slower moments</p>
      </div>
      <div className="friend-note">
        <div className="avatar-stack">
          <span>J</span>
          <span>A</span>
          <span>M</span>
        </div>
        <span>Good music. Better together.</span>
      </div>
      <div className="scene-player">
        <div className="player-row">
          <div className="player-art">
            <Artwork kind="blue" />
          </div>
          <div className="player-title">
            {tracks[track]}
            <small>Nova Echo · Preview</small>
          </div>
          <Button
            variant="ghost"
            size="icon"
            title={liked ? "Remove from favorites" : "Add to favorites"}
            aria-label={liked ? "Remove from favorites" : "Add to favorites"}
            aria-pressed={liked}
            onClick={() => setLiked(!liked)}
            disabled={!interactive}
            className={liked ? "text-primary" : "text-muted-foreground"}
          >
            <Heart fill={liked ? "currentColor" : "none"} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Previous track"
            aria-label="Previous track"
            onClick={() => setTrack((track + 2) % 3)}
            disabled={!interactive}
          >
            <SkipBack />
          </Button>
          <Button
            size="icon"
            title={playing ? "Pause preview" : "Play preview"}
            aria-label={playing ? "Pause preview" : "Play preview"}
            onClick={() => setPlaying(!playing)}
            disabled={!interactive}
          >
            {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Next track"
            aria-label="Next track"
            onClick={() => setTrack((track + 1) % 3)}
            disabled={!interactive}
          >
            <SkipForward />
          </Button>
        </div>
        <div className="player-progress">
          <span>0:11</span>
          <div className="progress-track" />
          <span>0:30</span>
        </div>
        {playing && (
          <p className="mt-2 text-[10px] text-muted-foreground" role="status">
            Artwork preview only · Audio is not connected
          </p>
        )}
      </div>
    </div>
  );
}
