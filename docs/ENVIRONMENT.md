# Environment variables

Copy the relevant `.env.example` file to `.env` for local work. Never commit real credentials. `.env` files are ignored by GitHub Actions and should be excluded from version control.

## Frontend (`frontend/.env.example`)

| Variable | Required | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | Local default | Public API origin; defaults to `http://localhost:4000` when unset. Set the production API origin at build time. Do not put secrets in `VITE_*` variables. |

## Backend (`backend/.env.example`)

| Variable | Required | Purpose |
|---|---|---|
| `NODE_ENV` | No | Runtime mode; defaults to `development`. |
| `PORT` | No | HTTP listen port; defaults to `4000`. |
| `FRONTEND_ORIGIN` | Yes | Primary allowed browser origin. |
| `CORS_ORIGINS` | No | Comma-separated strict allow-list; defaults to `FRONTEND_ORIGIN`. Never use `*` with credentials. |
| `MONGODB_URI` | Yes | MongoDB connection string. Startup fails if invalid or missing. Never log or commit it. |
| `MONGODB_DNS_SERVERS` | No | Optional comma-separated IPv4 or IPv6 DNS server addresses used for MongoDB lookups. When set, the backend calls `dns.setServers()` before connecting; unset preserves Node's default DNS servers. |
| `APP_BASE_URL` | Yes in production | Public frontend origin used to construct verification and reset links. |
| `RESEND_API_KEY` | Yes in production | Server-only Resend key. Unset in development to use the development mailer. |
| `DEV_PRINT_EMAIL_LINKS` | No | Defaults to `false`. Set to `true` only for local development with no Resend key to print verification/reset links and recipients. The server refuses this setting in production. |
| `EMAIL_FROM` | Yes in production | Verified sender address, e.g. `KALjnr MUSIC <accounts@example.com>`. |
| `ACCESS_TOKEN_SECRET` | Yes in production | Random secret of at least 32 characters used to sign short-lived access cookies. |
| `COOKIE_DOMAIN` | No | Shared parent domain when frontend/API require one; omit for localhost and unrelated domains. |
| `COOKIE_SAME_SITE` | No | `lax` locally; use `none` with HTTPS for genuinely cross-site frontend/API origins. |
| `TERMS_VERSION` | No | Version recorded when a user accepts the terms; defaults to `1.0`. |
| `PROVIDER_SPIKE_ENABLED` | No | Defaults to `false`. Enables private development Audius test endpoints only; production startup refuses `true`. |
| `AUDIUS_API_KEY` | Required when spike enabled | Server-only Audius key. Never put it in a `VITE_*` variable or commit a real key. |
| `ADMIN_ALLOWLIST` | Required for access | Comma-separated normalized account email addresses allowed to use the private spike. Everyone else receives 404. |
| `MUSIC_ACCESS_MODE` | No | `off` by default. Set to `private` to enable listener APIs for the beta allowlist. Requires `AUDIUS_API_KEY`. |
| `BETA_ALLOWLIST` | Required for private mode | Comma-separated verified account email addresses. All other users get the not-available state. |
| `ALLOW_PRIVATE_BETA_IN_PRODUCTION` | No | Defaults to `false`. Production refuses `MUSIC_ACCESS_MODE=private` without explicit `true`. The beta remains private and not for launch. |
| `HISTORY_RETENTION_DAYS` | No | Listening-history retention in days; defaults to `90`, range 1–3650. Expired records are removed when history is read or recorded. |

For local development, install and start MongoDB locally, then use the example URI above. Set `VITE_API_BASE_URL=http://localhost:4000` in `frontend/.env`. With no Resend key, set `DEV_PRINT_EMAIL_LINKS=true` to print verification and reset links to the backend console; the startup warning makes this mode visible. Keep the flag false outside local development. To run the private music beta locally, configure the backend with `MUSIC_ACCESS_MODE=private`, an Audius API key and at least one verified email in `BETA_ALLOWLIST`; the frontend still calls only the backend. In production, configure exact CORS origins, shared cookie settings, and HTTPS. Private beta in production additionally requires `ALLOW_PRIVATE_BETA_IN_PRODUCTION=true` and is not public launch approval. See [AUTH.md](AUTH.md) for cookie and DNS setup.

Install MongoDB Community Edition and start its local service on the default port `27017` (for example, `mongod --dbpath <your-data-directory>`). The backend connects to `mongodb://127.0.0.1:27017/kaljnr_music` and creates collections/indexes on use.

For development networks where Node's default resolver refuses MongoDB SRV lookups, optionally set `MONGODB_DNS_SERVERS=8.8.8.8,1.1.1.1`. Use only comma-separated IPv4/IPv6 addresses; invalid entries fail startup. Leave it empty to use the operating system's default DNS configuration.

Verify the sender domain in Resend by publishing its SPF and DKIM DNS records. Add DMARC when ready to monitor or enforce alignment. Until the domain is verified, Resend permits test sends only to the account owner. Never put mail credentials in `VITE_*` variables.

The optional `/dev/provider-spike` page is development-only. Set backend `PROVIDER_SPIKE_ENABLED=true`, `AUDIUS_API_KEY`, and `ADMIN_ALLOWLIST` to use it. Keep the API key only in the backend environment. A production frontend build excludes the route and a production backend refuses the enabled flag. See [AUDIUS_SPIKE.md](AUDIUS_SPIKE.md).

The `/listen` route tree is available to the frontend, but music stays at the not-available state unless a logged-in, verified account passes the backend beta allowlist gate. For local frontend `http://localhost:5173` and API `http://localhost:4000`, leave `VITE_API_BASE_URL` unset or set it to `http://localhost:4000`. Set both `FRONTEND_ORIGIN` and `CORS_ORIGINS` to the exact frontend origin, use `COOKIE_SAME_SITE=lax`, leave `COOKIE_DOMAIN` empty, and use `NODE_ENV=development` (cookies are then not Secure). CORS must use credentials and an exact allow-list; wildcard origins cannot be used with credentials. The ports differ, but localhost is same-site, so the browser accepts these cookies over HTTP. Mutations first fetch the CSRF token with credentials and then echo it in the `X-CSRF-Token` header. In production, use HTTPS and `Secure`; use `COOKIE_SAME_SITE=none` for cross-site origins, and set a cookie parent domain only when the two hosts share one. Separate registrable domains may block third-party cookies; use a same-site API hostname or reverse proxy instead.
