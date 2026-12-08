# Architecture decisions

Status: Phase 2 authentication is implemented. Phase 3 is a private Audius spike; Phase 3b adds a gated private-beta listener experience. This is not a public feature or launch approval.

## Stack

- Frontend remains React + TypeScript + TanStack Start and TanStack Router, built with Vite and styled with the existing Tailwind/CSS system. Routing is TanStack Router; React Router is not used.
- Backend is a Node.js + Express REST service written in TypeScript.
- MongoDB with Mongoose is the persistence layer; the API connects at startup and fails fast on missing configuration.
- `MONGODB_DNS_SERVERS` is an optional development override for Node DNS resolution before MongoDB connection; it stays unset by default and accepts only IP addresses.
- Passwords use Argon2id. Sessions use signed 15-minute access cookies and rotating, hashed 30-day refresh tokens with reuse detection.
- State-changing requests require a double-submit CSRF token. Cookie and CORS deployment settings are documented in AUTH.md.
- Audius has a flag-gated private test route backed by a server-side provider client and eligibility resolver. The route is disabled by default, allowlisted, and omitted from production builds. This does not approve Audius for public use.
- Listener access uses `MUSIC_ACCESS_MODE=private`, a verified-user `BETA_ALLOWLIST`, and an explicit production opt-in. It defaults off. Listener data stores provider IDs and positions only; metadata is fetched on display and stream URLs are transient.
- The app notice states that Audius rights are being confirmed; it does not claim licensing.
- Socket.IO is deferred until community functionality is approved and designed.

## Product and rights constraints

- The service is planned to be free and publicly accessible. Public multi-user use and commercial status must still be confirmed with each provider.
- No user or administrator audio uploads. No ripping, downloading, or re-hosting provider audio.
- Full-track playback is blocked until written confirmation covers Ghana and every launch territory. Track-specific license, attribution, territory, and age restrictions must be enforced server-side.
- If a provider gate fails, follow [FALLBACK_PLAN.md](FALLBACK_PLAN.md).
- Minimum account age is planned as 16, pending legal review.
- Listening activity is planned to be private by default.
- Do not claim the service is fully licensed until provider and legal review is complete.
- Do not launch without reviewed legal documents and a working report/takedown process.

## Current phase boundary

Account registration, verification, sign-in, sessions, and password recovery are live API flows. Music discovery and listening are private-beta only; public music, community, and admin features remain outside this phase. Existing public/preview pages and their wording are unchanged.

## Operations TODO

- [ ] Choose and configure a production error-monitoring service (for example, Sentry) before launch. Until then, use vendor-neutral server logs with sensitive-value redaction.
