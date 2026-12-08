import type { MusicTrack } from "./music-types";

export type RepeatMode = "off" | "all" | "one";

export function nextPlayableIndex(
  tracks: MusicTrack[],
  current: number,
  options: { repeat: RepeatMode; shuffle: boolean; automatic?: boolean; random?: () => number },
): number | null {
  if (!tracks.length) return null;
  const eligible = tracks
    .map((track, index) => ({ track, index }))
    .filter(({ track }) => track.eligible && !(options.automatic && track.parentalWarning));
  if (!eligible.length) return null;
  if (
    options.repeat === "one" &&
    options.automatic &&
    tracks[current]?.eligible &&
    !tracks[current]?.parentalWarning
  )
    return current;
  if (options.shuffle) {
    const choices = eligible.filter(({ index }) => index !== current);
    const pool = choices.length ? choices : options.repeat === "all" ? eligible : [];
    if (!pool.length) return null;
    return pool[Math.floor((options.random ?? Math.random)() * pool.length)]?.index ?? null;
  }
  for (let step = 1; step <= tracks.length; step++) {
    let index = current + step;
    if (index >= tracks.length) {
      if (options.repeat !== "all") return null;
      index %= tracks.length;
    }
    const candidate = tracks[index];
    if (candidate?.eligible && !(options.automatic && candidate.parentalWarning)) return index;
  }
  return null;
}
