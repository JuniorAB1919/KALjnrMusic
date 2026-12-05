# KALjnr MUSIC frontend

This directory contains the KALjnr MUSIC design preview, built with React, TypeScript, TanStack Start/Router, Vite, Tailwind CSS, and Lucide. It is not a functioning music or account service: sign-up, login, email, password recovery, and playback interactions are simulated in the browser. There are no API calls, real accounts, provider playback, or saved user data.

Account form checks run in browser-safe helpers and are presentation-only. Do not describe an account, email, or playback action as successful outside its preview state.

## Requirements

- Bun (version 1.2 or newer)
- Node.js 20 or newer

## Setup

Run commands from `frontend/`:

```sh
bun install
bun run dev
```

The development server URL is printed by Vite. Copy `.env.example` to `.env` only if you need to override the public API base URL; the current preview does not call an API.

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
