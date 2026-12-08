# KALjnr MUSIC frontend

This directory contains KALjnr MUSIC, built with React, TypeScript, TanStack Start/Router, Vite, Tailwind CSS, and Lucide. Account flows call the real backend API. The `/listen` routes are private-beta only and require backend allowlisting; music access is off by default.

Client form checks improve feedback; the backend is authoritative for account validation. Configure `VITE_API_BASE_URL` to the backend origin when it is not `http://localhost:4000`. The music service uses credentialed backend requests and never calls Audius directly.

## Requirements

- Bun (version 1.2 or newer)
- Node.js 20 or newer

## Setup

Run commands from `frontend/`:

```sh
bun install
bun run dev
```

The development server URL is printed by Vite. Copy `.env.example` to `.env` only if you need to override the API base URL. Local music testing also requires backend beta configuration and an Audius API key.

## Scripts

Defined in `package.json`:

```sh
bun run dev
bun run build
bun run build:dev
bun run preview
bun run lint
bun run test
bun run test:watch
bunx tsc --noEmit
```

## Structure

- `src/routes/` — TanStack file-based routes.
- `src/components/music/` — shared KALjnr identity, public shell, and preview account UI.
- `src/components/ui/` — reusable UI primitives.
- `src/lib/` — browser-safe preview validation and utilities.
- `src/test/` — frontend unit and route tests.

The `/components` design-system preview is available in development and staging modes and returns not-found in production mode.

The backend skeleton is in `../backend/`. Its environment and stack decisions are documented in `../docs/`.
