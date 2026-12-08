# KALjnr MUSIC

KALjnr MUSIC has real account creation, email verification, sign-in, and password recovery. A gated private beta can provide real Audius search and playback to explicitly allowlisted accounts only. This is not a public feature or launch approval.

Audius is a candidate provider, not approved for public use. Written confirmation is still needed for multi-user rights, Ghana and other territories, caching, attribution, and takedown handling. We do not accept uploads, download, rip, re-host, proxy, or persist audio or stream URLs.

## Project directories

- `frontend/` — React, TypeScript, TanStack Start/Router, Vite, Tailwind, and Lucide design preview.
- `backend/` — Express and TypeScript API with MongoDB persistence, authentication, email, private-beta music access, and health endpoint.
- `docs/` — architecture decisions, environment variable reference, provider checklist, and fallback decision plan.

## Local development

See [frontend/README.md](frontend/README.md) for frontend setup. For backend setup, from `backend/`:

```sh
npm ci
Copy-Item .env.example .env
npm run dev
```

The backend requires MongoDB and an explicit browser origin. Start local MongoDB before `npm run dev`. Music access defaults to off. See [backend/README.md](backend/README.md), [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md), [docs/AUTH.md](docs/AUTH.md), and [docs/AUDIUS_SPIKE.md](docs/AUDIUS_SPIKE.md).

## Launch gates

Provider rights, territory availability, attribution, and the fallback must be documented before playback work begins. The current copy and UI are design-preview material. Review [docs/PROVIDER_CHECKLIST.md](docs/PROVIDER_CHECKLIST.md), [docs/FALLBACK_PLAN.md](docs/FALLBACK_PLAN.md), and [docs/DECISIONS.md](docs/DECISIONS.md).
