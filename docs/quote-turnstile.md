# Quotation form bot protection

## Configuration

The `/new-balloon` form requires a Cloudflare Turnstile managed widget and server-side Siteverify validation before any request is stored or email is generated. Existing confirmed-campaign sinkholes, the honeypot, identity/browser rate limits and email/equipment duplicate checks remain.

Netlify needs these two variables for the production context, using the same real widget:

- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`: public sitekey, required at build time.
- `TURNSTILE_SECRET_KEY`: private server-only key, required by Functions.

Create or reuse an AeroTrade-only widget in the existing Cloudflare account. Allow only `aerotrade.app`, select managed verification, and leave pre-clearance disabled. No DNS or hosting move is required. Siteverify also checks the canonical application hostname and the exact `quote_request` action; preview hosts are not automatically allowed.

Never paste private keys into a chat, a Git commit or an execution receipt. A release must have both real variables configured before promotion. A partial or missing configuration fails closed; do not publish it to the public form. Set variables first, then use the normal single-build production release gate. The change needs no database migration.

## Visitor behavior

The submit button waits for the security check and prevents concurrent clicks. Failed validation returns bounded form values to the same page, including selections and consent, without placing personal data or challenge tokens in a URL. An errored form obtains a fresh challenge. Expired challenges refresh automatically. A provider failure never stores the request or dispatches email; the existing direct contact link remains available. Narrow screens use the compact widget.

The per-browser limit remains five submissions per hour and the identity limit remains two per day. The global emergency limits are 50 per 15 minutes and 1,000 per day, replacing the former 5/12 limits so normal growth does not close the form to unrelated visitors. These higher global limits apply behind mandatory Turnstile validation.

## Isolated verification — 13 December 2026

Tests used the real local Supabase schema and Auth runtime, the actual Next.js form/server action, Cloudflare's documented dummy widget and Siteverify keys, and an HTTP email sink restricted to loopback. Missing and spent challenge submissions created no rows or emails. A valid desktop request and an anonymous mobile request each created one NEW quote and two local notifications. Repeating the desktop request produced no additional row or email. Validation and security failures retained the visitor's fields and consent. The challenge successfully reinitialized after a failed action. Mobile widths 320 and 375 had no horizontal document overflow.

Dummy keys are accepted only when the configured application origin is loopback, both keys are documented Cloudflare test keys, and the provider response positively identifies a test validation. They are rejected for `https://aerotrade.app`, even if accidentally configured there. Production verification checks both hostname and action without a testing exception. The private evidence is outside the Git checkout in `/Users/jordi/Documents/Codex/Aerotrade/quote-turnstile-2026-12-13/`.

The dedicated managed widget was configured for `aerotrade.app` on 13 December 2026; its real key pair was installed and read back in the Netlify production context using the existing plan. Runtime activation still requires the reviewed release and public verification. Netlify Free uses its default variable scopes; the server secret is referenced only in server code and is never public-prefixed. Passing dummy-key tests alone does not establish that production is protected.

References: [Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/), [official testing keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/), [widget rendering](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/).
