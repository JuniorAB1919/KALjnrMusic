# Provider rights fallback plan

This plan describes options to evaluate if full-track playback is unavailable. No playback mode has been selected or implemented.

## Decision rule

A “no” to any of the following gates triggers the fallback rather than full-track playback:

1. Provider permits public, free, multi-user use.
2. Provider permits full-track playback for the intended product.
3. Provider confirms availability in Ghana.

Apply the same checks to every additional launch territory. Written confirmation and legal review are required before enabling a mode. Track-level restrictions still apply even when provider-level answers are affirmative.

## Fallback options

- **Creative Commons-only playback:** only consider tracks whose specific license permits the intended use, and preserve required attribution and license links. Verify track ownership and license status; do not infer a license from provider presence alone.
- **Previews:** use only if the provider explicitly permits preview playback in the intended product and territory, and apply provider limits, attribution, and caching rules.
- **Deep links:** send listeners to the provider’s own playback page when in-app playback is not authorized. Show the track as unavailable in KALjnr MUSIC where appropriate.

The selected option may differ by provider, territory, or track. If no option is clearly authorized, do not play the track. Record the decision and its evidence in [PROVIDER_CHECKLIST.md](PROVIDER_CHECKLIST.md).
