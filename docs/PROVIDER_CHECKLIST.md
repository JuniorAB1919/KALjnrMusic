# Provider validation checklist

Complete and retain evidence for each provider before integrating playback. Blank cells mean **not evaluated**, not approval. Obtain written confirmation for Ghana and every proposed launch territory.

| # | Question | Audius answer | Audius evidence link | Audius date | Audius reviewer | Jamendo answer | Jamendo evidence link | Jamendo date | Jamendo reviewer | Technical finding (from API spec and spike) | Written confirmation status |
|---:|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Does the provider permit public, free, multi-user use of its catalog through this service? | Not established |  |  |  |  |  |  |  | REST read/search/stream endpoints exist; product rights are not established by API behavior. No live catalog sweep was run in this code change. | written confirmation needed |
| 2 | Does the provider permit the intended commercial status and any related monetization or advertising? | Not established |  |  |  |  |  |  |  | API key plans describe request access/limits, not KALjnr commercial permission. | not established |
| 3 | Does the provider permit full-track playback in the planned product and client experience? | Not established |  |  |  |  |  |  |  | Stream endpoint supports Range and `no_redirect`; the spike implements the request path but has not been run against a live key. | written confirmation needed |
| 4 | What track-level license, age, territory, and other restrictions must be applied? | Not established |  |  |  |  |  |  |  | Track metadata exposes license, parental-warning, availability, streamability, gated, and allowed-key fields; this does not define legal interpretation. | not established |
| 5 | What attribution is required for playback, metadata, and artwork? | Not established |  |  |  |  |  |  |  | The response includes artist/title/permalink/copyright metadata; required attribution wording and artwork terms are not defined by these fields. | written confirmation needed |
| 6 | What API rate limits, quotas, and availability commitments apply? | Not established |  |  |  |  |  |  |  | The developer documentation describes API keys as a way to receive higher rate limits; account-specific quota and service commitments are not measured. | not established |
| 7 | Is the intended use available in Ghana and every proposed launch territory? | Not established |  |  |  |  |  |  |  | The API provides track availability/access fields, not a territory entitlement answer. The 30-query live report has not been run. | written confirmation needed |
| 8 | May metadata and provider URLs be cached; for how long, and under what conditions? | Not established |  |  |  |  |  |  |  | This spike does not cache responses or persist stream URLs; that implementation choice does not establish provider caching rights. | written confirmation needed |
| 9 | How must provider removals and copyright takedowns propagate to this service? | Not established |  |  |  |  |  |  |  | The filter blocks records marked deleted/unavailable at request time; refresh cadence and takedown obligations are unknown. | written confirmation needed |
| 10 | Has the provider given written confirmation covering the intended product and territories? | No evidence supplied |  |  |  |  |  |  |  | No agreement or provider correspondence was supplied for this spike. | not established |

## Phase 3b beta evidence

The private listener beta uses live Audius API responses and applies the server-side `MusicResolver` eligibility filter. It has no mock catalogue. The provider integration and listener flows are covered by mocked automated tests, but no live API sweep was run as part of implementation because no operator-supplied Audius key was configured. Therefore code behavior is technical evidence only; it is not evidence of rights, availability in Ghana, or production reliability. Items 1, 3, 5, 7, 8, and 9 remain **written confirmation needed**.

Launch blockers remain: written rights confirmation for public multi-user use, Ghana and each territory, metadata/artwork caching, required attribution wording, and takedown/removal handling. Keep `MUSIC_ACCESS_MODE=off` until the private beta operator explicitly enables an allowlisted test.

## Decision record

Do not enable playback until questions 1, 3, 7, and 10 are answered “yes” with evidence reviewed by the responsible product and legal reviewers. Record any conditional approval, restrictions, review date, and selected fallback. A checklist entry is not legal advice or a substitute for the provider agreement.
