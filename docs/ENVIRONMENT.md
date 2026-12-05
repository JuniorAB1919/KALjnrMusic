# Environment variables

Copy the relevant `.env.example` file to `.env` for local work. Never commit real credentials. `.env` files are ignored by GitHub Actions and should be excluded from version control.

## Frontend (`frontend/.env.example`)

| Variable | Required | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | No | Future public API origin. The current design preview does not make API requests. Do not put secrets in `VITE_*` variables; Vite exposes them to browser code. |

## Backend (`backend/.env.example`)

| Variable | Required | Purpose |
|---|---|---|
| `NODE_ENV` | No | Runtime mode; defaults to `development`. |
| `PORT` | No | HTTP listen port; defaults to `4000`. |
| `FRONTEND_ORIGIN` | Yes | Single allowed browser origin for CORS, such as the local frontend origin. |
| `MONGODB_URI` | Yes | Reserved database connection string. Required by startup configuration, but no database connection is made in this foundation phase. |

Provider credentials are intentionally not defined yet. Add secrets only after provider approval, and keep them on the backend. Never put provider keys in `VITE_*` variables.
