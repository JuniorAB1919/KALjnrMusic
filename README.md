# KALjnr MUSIC

KALjnr MUSIC is an in-development music discovery and community product. Real account creation, email verification, sign-in, and password recovery are available through the API. Music search, playback, playlists, social features, and moderation are not live.

Music is intended to come from external providers such as Audius or Jamendo, subject to written rights confirmation for Ghana and each launch territory. The project does not accept audio uploads or intend to rip, download, or re-host provider audio. No playback is implemented in this phase.

## Project directories

- `frontend/` — React, TypeScript, TanStack Start/Router, Vite, Tailwind, and Lucide design preview.
- `backend/` — Express and TypeScript API with MongoDB persistence, authentication, email, health endpoint, and provider stubs.
- `docs/` — architecture decisions, environment variable reference, provider checklist, and fallback decision plan.

## Local development

See [frontend/README.md](frontend/README.md) for frontend setup. For backend setup, from `backend/`:

```sh
npm ci
Copy-Item .env.example .env
npm run dev
```

The backend requires MongoDB and an explicit browser origin. Start local MongoDB before `npm run dev`; development email can be tested with a mail catcher. See [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md) and [docs/AUTH.md](docs/AUTH.md).

## Launch gates

Provider rights, territory availability, attribution, and the fallback must be documented before playback work begins. The current copy and UI are design-preview material. Review [docs/PROVIDER_CHECKLIST.md](docs/PROVIDER_CHECKLIST.md), [docs/FALLBACK_PLAN.md](docs/FALLBACK_PLAN.md), and [docs/DECISIONS.md](docs/DECISIONS.md).
