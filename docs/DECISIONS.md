# Architecture decisions

Status: Phase 2 authentication implemented; product and provider decisions remain open.

## Stack

- Frontend remains React + TypeScript + TanStack Start and TanStack Router, built with Vite and styled with the existing Tailwind/CSS system. Routing is TanStack Router; React Router is not used.
- Backend is a Node.js + Express REST service written in TypeScript.
- MongoDB with Mongoose is the persistence layer; the API connects at startup and fails fast on missing configuration.
- Passwords use Argon2id. Sessions use signed 15-minute access cookies and rotating, hashed 30-day refresh tokens with reuse detection.
- State-changing requests require a double-submit CSRF token. Cookie and CORS deployment settings are documented in AUTH.md.
- Provider integration will use a `MusicProvider` adapter boundary, with Audius and Jamendo candidates and a resolver. Provider classes in this phase are unimplemented stubs.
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

Account registration, verification, sign-in, sessions, and password recovery are live API flows. Music, provider API integration, and community features remain outside this phase. Design-preview wording is unchanged pending owner approval.

## Operations TODO

- [ ] Choose and configure a production error-monitoring service (for example, Sentry) before launch. Until then, use vendor-neutral server logs with sensitive-value redaction.
