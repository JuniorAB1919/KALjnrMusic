import afrobeatImage from "@/assets/Afrobeat-card.webp";
import amapianoImage from "@/assets/amapiano-card.webp";
import electronicImage from "@/assets/electronic-card.webp";
import gospelImage from "@/assets/gosple-card.webp";
import highlifeImage from "@/assets/highlife-card.webp";
import hiplifeImage from "@/assets/hiplife-card.webp";
import hipHopImage from "@/assets/rap_hip pop-card.webp";
import soulImage from "@/assets/soul-card.webp";

export const MUSIC_GENRE_IDS = [
  "Afrobeats",
  "Highlife",
  "Hiplife",
  "Amapiano",
  "Gospel",
  "Hip-Hop/Rap",
  "R&B/Soul",
  "Electronic",
  "Dancehall",
  "Reggae",
  "Jazz",
  "Pop",
  "Rock",
  "House",
  "Classical",
  "Folk",
  "Alternative",
] as const;

export type GenreId = (typeof MUSIC_GENRE_IDS)[number];

type GenreImage = { src: string; filename: string };

export const genreImages = {
  Afrobeats: { src: afrobeatImage, filename: "Afrobeat-card.webp" },
  Highlife: { src: highlifeImage, filename: "highlife-card.webp" },
  Hiplife: { src: hiplifeImage, filename: "hiplife-card.webp" },
  Amapiano: { src: amapianoImage, filename: "amapiano-card.webp" },
  Gospel: { src: gospelImage, filename: "gosple-card.webp" },
  "Hip-Hop/Rap": { src: hipHopImage, filename: "rap_hip pop-card.webp" },
  "R&B/Soul": { src: soulImage, filename: "soul-card.webp" },
  Electronic: { src: electronicImage, filename: "electronic-card.webp" },
} satisfies Partial<Record<GenreId, GenreImage>>;

export function genreImageFor(genre: string): string | undefined {
  return Object.hasOwn(genreImages, genre)
    ? genreImages[genre as keyof typeof genreImages].src
    : undefined;
}
