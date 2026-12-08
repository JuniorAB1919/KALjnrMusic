import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { config } from "../config/env.js";
import { AudiusProvider, AudiusProviderError } from "../services/music/audius.provider.js";
import { MusicResolver } from "../services/music/music-resolver.js";

const queries = [
  "afrobeats", "highlife", "hip-hop", "jazz", "electronic", "gospel", "soul", "dancehall",
  "indie", "ambient", "house", "r&b", "funk", "reggae", "classical", "pop", "rock",
  "traditional", "Ghana", "Accra", "Ghana highlife", "Ghana gospel", "Afrobeats", "Afrobeat",
  "Kumasi", "West African music", "hiplife", "afropop", "African jazz", "Ghanaian highlife",
];

if (config.NODE_ENV !== "development" || !config.PROVIDER_SPIKE_ENABLED || !config.AUDIUS_API_KEY) {
  throw new Error("The private Audius report requires development mode, PROVIDER_SPIKE_ENABLED=true, and AUDIUS_API_KEY.");
}

const provider = new AudiusProvider();
const resolver = new MusicResolver(provider);
const blockedByReason: Record<string, number> = {};
const licenseDistribution: Record<string, number> = {};
let eligibleCount = 0;
let blockedCount = 0;
let parentalWarningCount = 0;
let streamAttempts = 0;
let streamSuccesses = 0;
let apiKeyLeakDetected = false;
let totalResponseTimeMs = 0;
let responseSamples = 0;

for (const query of queries) {
  const searchStarted = performance.now();
  try {
    const tracks = await resolver.searchTracks(query, 10, 0);
    totalResponseTimeMs += performance.now() - searchStarted;
    responseSamples++;
    for (const track of tracks) {
      const license = track.licenseType?.trim() || "(unspecified)";
      licenseDistribution[license] = (licenseDistribution[license] ?? 0) + 1;
      if (track.parentalWarning) parentalWarningCount++;
      if (track.eligible) eligibleCount++;
      else {
        blockedCount++;
        const reason = track.reasonCode ?? "UPSTREAM_ERROR";
        blockedByReason[reason] = (blockedByReason[reason] ?? 0) + 1;
      }
    }

    const eligible = tracks.find((track) => track.eligible);
    if (eligible) {
      streamAttempts++;
      const streamStarted = performance.now();
      try {
        await resolver.resolveStream(eligible.providerTrackId);
        streamSuccesses++;
      } catch (error) {
        if (error instanceof AudiusProviderError && error.code === "API_KEY_LEAK") {
          apiKeyLeakDetected = true;
          break;
        }
        const reason = error instanceof Error && "code" in error && typeof error.code === "string"
          ? error.code
          : error instanceof Error && "reasonCode" in error && typeof error.reasonCode === "string"
            ? error.reasonCode
            : "UPSTREAM_ERROR";
        if (reason === "KEY_RESTRICTED") blockedByReason[reason] = (blockedByReason[reason] ?? 0) + 1;
      } finally {
        totalResponseTimeMs += performance.now() - streamStarted;
        responseSamples++;
      }
    }
  } catch {
    blockedByReason["UPSTREAM_ERROR"] = (blockedByReason["UPSTREAM_ERROR"] ?? 0) + 1;
    totalResponseTimeMs += performance.now() - searchStarted;
    responseSamples++;
  }
  await new Promise((resolve) => setTimeout(resolve, 350));
}

const report = {
  generatedAt: new Date().toISOString(),
  sampleSearchCount: queries.length,
  eligibleTrackCount: eligibleCount,
  blockedTrackCount: blockedCount,
  blockedByReason,
  licenseDistribution,
  keyRestrictedCount: blockedByReason["KEY_RESTRICTED"] ?? 0,
  parentalWarningCount,
  streamAttempts,
  streamSuccesses,
  streamSuccessRate: streamAttempts ? streamSuccesses / streamAttempts : null,
  apiKeyLeakDetected,
  averageResponseTimeMs: responseSamples ? Math.round(totalResponseTimeMs / responseSamples) : null,
};

const reportDirectory = join(process.cwd(), "reports");
await mkdir(reportDirectory, { recursive: true });
const reportPath = join(reportDirectory, `audius-spike-${new Date().toISOString().replaceAll(":", "-")}.json`);
await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.info(`Audius spike report written: ${reportPath}`);
