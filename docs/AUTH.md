# Authentication

The API exposes account flows at `/api/v1/auth`. Registration records age confirmation (16+) and terms version, normalizes email/username, hashes passwords with Argon2id, and sends an email verification link. Login accepts email or username and returns the same credential error for unknown accounts and incorrect passwords. Unverified users receive a distinct verification prompt. Five failed attempts lock the account temporarily. Forgot-password responses do not reveal account existence; reset links are single use and expire after 30 minutes. Verification links expire after 24 hours.

Access cookies last 15 minutes. Rotating refresh cookies last 30 days; the database stores only SHA-256 token hashes, family identifiers, expiry, revocation, user agent and a one-way IP hash. Reuse revokes that family. Password reset revokes all refresh sessions. Password changes and security events are audited without passwords, tokens, raw IPs or message bodies.

## Cookies, CSRF and CORS

Cookies are `HttpOnly`, `Secure` in production, and scoped to `/api/v1/auth`. The readable `kal_csrf` cookie is a random double-submit token; every state-changing API call must also send it in `X-CSRF-Token`. CORS accepts only `CORS_ORIGINS` (comma-separated exact origins) or `FRONTEND_ORIGIN`, with credentials enabled and no wildcard.

For local development use frontend `http://localhost:5173`, API `http://localhost:4000`, `COOKIE_SAME_SITE=lax`, and no cookie domain. For separate production sites, use HTTPS, `COOKIE_SAME_SITE=none`, `Secure`, and a shared cookie parent domain only when both origins are under it. Separate registrable domains may block third-party cookies; deploy the API under the frontend site or use a same-site reverse proxy in that case. Keep API and app URLs exact in CORS and `APP_BASE_URL`.

## Email setup

Development without `RESEND_API_KEY` selects the development mailer. It prints verification and reset links with their recipient only when `NODE_ENV=development` and `DEV_PRINT_EMAIL_LINKS=true`, and displays `DEV MAILER: links are being printed`. The flag defaults to false and production startup rejects it. Production requires `RESEND_API_KEY`, `EMAIL_FROM`, and `APP_BASE_URL`. In Resend, verify the sending domain and publish the exact SPF and DKIM records provided for it; configure DMARC to monitor alignment and later set an enforcement policy. Until verification completes, Resend test sends work only to the account owner. Never put the Resend key in frontend environment variables.

## Threat model and operational limits

Controls include input schemas (including rejecting non-string identity fields), Argon2id, constant-time token comparisons, generic credential/recovery responses, per-IP limits, account lockout, CSRF, strict CORS, token rotation/reuse revocation, secure cookie flags, and redacted audit events. Login rate limits and lockout currently use process-local rate limiting and Mongo counters; deploy a shared rate-limit store before horizontal scaling. Email provider delivery is retried once and failures are returned generically.

Known launch blockers/gaps: data export and account deletion endpoints are explicit unimplemented stubs; 2FA is absent; email deliverability and verified domain setup must be proven; CAPTCHA/bot protection is absent. The current common-password check is a small built-in list and should be replaced by a maintained breached/common-password source before public launch. The design-preview password indicator still shows its established eight-character/mixed-character guidance; the server enforces at least 10 characters and the existing UI is preserved pending a separate approved copy change.
