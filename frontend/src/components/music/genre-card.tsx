import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { genreImageFor } from "@/lib/genre-images";

export function GenreCard({ genre, className }: { genre: string; className: string }) {
  const image = genreImageFor(genre);
  const [failedImage, setFailedImage] = useState<string | undefined>();
  const showImage = image && failedImage !== image;

  return (
    <Link
      to="/listen/genre/$genre"
      params={{ genre }}
      aria-label={genre}
      className={`relative ${className}`}
    >
      {showImage && (
        <>
          <img
            src={image}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full rounded-[inherit] object-cover object-center"
            onError={() => setFailedImage(image)}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-t from-[#07111f] from-0% via-[#07111f] via-55% to-transparent to-100%"
          />
        </>
      )}
      <span className="relative z-10">{genre}</span>
    </Link>
  );
}
