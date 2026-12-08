# KALjnr MUSIC backend

Node.js, Express, TypeScript, MongoDB, and Mongoose API. Local account and email flows are real. Audius listener access is a private beta, off by default, and not approved for public launch.

## Local setup

Use Node.js 20 or later. Start a local MongoDB service on port `27017`, copy `.env.example` to `.env`, then run:

```powershell
npm ci
npm run dev
```

The example uses `mongodb://127.0.0.1:27017/kaljnr_music`. Set an exact `FRONTEND_ORIGIN` and `CORS_ORIGINS`. Never commit `.env` or real credentials.

## Private Audius beta

The default `MUSIC_ACCESS_MODE=off` keeps music endpoints unavailable. For a private test only, set `MUSIC_ACCESS_MODE=private`, add the server-side `AUDIUS_API_KEY`, and put verified user emails in `BETA_ALLOWLIST`. Do not expose the Audius key through the frontend. Production startup additionally requires `ALLOW_PRIVATE_BETA_IN_PRODUCTION=true`; that setting is not public launch approval.

The API enforces track eligibility through `MusicResolver`. It returns short-lived stream links only when needed for the browser player. Metadata and stream URLs are not cached or persisted. Stored playlist, like, history, and queue references contain provider IDs and positions only.

See [../docs/ENVIRONMENT.md](../docs/ENVIRONMENT.md), [../docs/AUDIUS_SPIKE.md](../docs/AUDIUS_SPIKE.md), and [../docs/PROVIDER_CHECKLIST.md](../docs/PROVIDER_CHECKLIST.md). Written rights confirmation, Ghana territory, caching, attribution, and takedown handling remain launch blockers.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
```
