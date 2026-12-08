# Private Audius provider spike

This is an engineering validation tool, not a public feature or provider approval. The Audius API provides read/search and stream endpoints; API behavior does not establish KALjnr's rights for public, free, multi-user playback, commercial use, Ghana or other territories, metadata caching, artwork use, or attribution wording. Do not enable listener-facing music features based on this spike.

## Routes and controls

The REST base is `https://api.audius.co/v1`. The development-only page is `/dev/provider-spike`; it is not linked from navigation or a sitemap and its file route is excluded from production route generation. The backend routes are under `/api/v1/dev/provider` and are not mounted unless `PROVIDER_SPIKE_ENABLED=true`. Production startup rejects that setting.

Every endpoint requires a valid access cookie for an active, email-verified user whose normalized email is in `ADMIN_ALLOWLIST`. Unauthorized callers receive 404. The endpoints also use the API's normal IP rate limit and a tighter spike route limit. The Audius client has a process-local request limiter, an 8-second timeout, and one retry for transient network/5xx errors.

`AUDIUS_API_KEY` is backend-only. Audius API requests use the documented `x-api-key` header; the stream request also uses its documented `api_key` parameter for key-restricted tracks. The returned stream URL is checked against the configured key and rejected if it contains it. Stream responses are `no-store`; the app does not save or log stream URLs, proxy audio, cache audio, download tracks, or call the `/download` endpoint. Browser playback talks directly to Audius and uses native range-capable audio requests.

## Eligibility and attribution

`MusicResolver` is the server-side eligibility source of truth. A track is eligible only when it is streamable, available, not deleted, not unlisted, not gated, has `access.stream === true`, and is not restricted to a different API key. Responses include the blocking reason (`UNAVAILABLE`, `DELETED`, `UNLISTED`, `GATED`, `NOT_STREAMABLE`, `KEY_RESTRICTED`, or `UPSTREAM_ERROR`). Search responses also include the license field, parental warning, artist/title/permalink attribution, and normalized track-reference fields. The test page never autoplays and marks parental-warning content.

This endpoint implementation has not been run against a live Audius key. The live findings remain unknown until `npm run spike:report` completes with the private flag and allowlist configured. The generated JSON report is written under ignored `backend/reports/` and contains aggregate counts only, not API keys, stream URLs, or email addresses.

## Known unknowns / launch blockers

- Written permission for public, free, multi-user use, full-track playback, commercial status, Ghana and each launch territory.
- Actual territory enforcement behavior and whether `is_available`/`access.stream` reflect the territories in which KALjnr plans to launch.
- Metadata and artwork caching permission and retention limits.
- Required attribution wording, artwork display conditions, and parental-warning treatment.
- Provider removal, copyright notice, and takedown timelines and propagation requirements.
- Account-specific API quotas and service reliability under the intended 30-query sample.
- Whether stream URLs and returned headers remain safe for browser use across eligible tracks, including key-restricted tracks.

The configured API client follows the Audius REST API reference and developer integration guidance. API documentation and observable responses are technical evidence only, not written rights confirmation.
