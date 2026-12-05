# KALjnr MUSIC

KALjnr MUSIC is an in-development music discovery and community product. This repository currently contains a frontend design preview and an API/backend foundation; it does not provide live accounts, music search, playback, playlists, social features, or moderation.

Music is intended to come from external providers such as Audius or Jamendo, subject to written rights confirmation for Ghana and each launch territory. The project does not accept audio uploads or intend to rip, download, or re-host provider audio. No playback is implemented in this phase.

## Project directories

- `frontend/` — React, TypeScript, TanStack Start/Router, Vite, Tailwind, and Lucide design preview.
- `backend/` — Express and TypeScript skeleton with health endpoint, provider stubs, and Mongoose model definitions.
- `docs/` — architecture decisions, environment variable reference, provider checklist, and fallback decision plan.

## Local development

See [frontend/README.md](frontend/README.md) for frontend setup. For backend setup, from `backend/`:

```sh
npm ci
Copy-Item .env.example .env
npm run dev
```

The backend requires `FRONTEND_ORIGIN` and `MONGODB_URI` in its environment and exposes `GET /health`. It does not connect to MongoDB or expose product APIs yet. See [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md).

## Launch gates

Provider rights, territory availability, attribution, and the fallback must be documented before playback work begins. The current copy and UI are design-preview material. Review [docs/PROVIDER_CHECKLIST.md](docs/PROVIDER_CHECKLIST.md), [docs/FALLBACK_PLAN.md](docs/FALLBACK_PLAN.md), and [docs/DECISIONS.md](docs/DECISIONS.md).
