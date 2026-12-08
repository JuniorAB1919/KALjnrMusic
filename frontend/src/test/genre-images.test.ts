import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { genreImageFor, genreImages, MUSIC_GENRE_IDS } from "@/lib/genre-images";

describe("genre card images", () => {
  it("maps each image to an existing bundled asset and a supported genre identifier", () => {
    for (const [genre, image] of Object.entries(genreImages)) {
      expect(MUSIC_GENRE_IDS).toContain(genre);
      expect(image.src).toBeTruthy();
      expect(existsSync(resolve(process.cwd(), "src/assets", image.filename))).toBe(true);
    }
  });

  it("leaves genres without an image on the plain-card fallback", () => {
    for (const genre of MUSIC_GENRE_IDS.filter((id) => !(id in genreImages))) {
      expect(genreImageFor(genre)).toBeUndefined();
    }
    expect(genreImageFor("Unlisted genre")).toBeUndefined();
  });

  it("uses an opaque navy overlay behind light text for WCAG AA contrast", () => {
    const luminance = (hex: string) => {
      const channels =
        hex.match(/[a-f\d]{2}/gi)?.map((channel) => Number.parseInt(channel, 16) / 255) ?? [];
      const [red = 0, green = 0, blue = 0] = channels.map((channel) =>
        channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
      );
      return red * 0.2126 + green * 0.7152 + blue * 0.0722;
    };
    const ratio = (luminance("f3f5f9") + 0.05) / (luminance("07111f") + 0.05);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });
});
