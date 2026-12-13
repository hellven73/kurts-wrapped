# Optional shared results setup

The deployed app works without a backend: local films, secret endings, soundtrack selection, and PNG cards are available. Publishing is disabled until this setup is complete. There is no leaderboard.

## Separate Supabase project

1. Create a **Free** Supabase project in your own organization. The existing Pixel projects are not modified.
2. Run `npm ci` and `npm run prepare:backend` in this repository. The central `wrapped.config.json` generates the database constraints and the Edge Function’s shared rules. Do not edit generated copies.
3. Open the new project’s SQL Editor and execute **supabase/schema.sql**. This creates only `wrapped_results`, `wrapped_rate_limits` and `wrapped_take_slot`. Both tables have RLS enabled and no grants to `anon` or `authenticated`. The only RPC grant is to `service_role`.
4. Authenticate the free Supabase CLI with `npx supabase login`, then deploy from the repository root:

```sh
npx supabase functions deploy wrapped --remote=YOUR_PROJECT_REF --use-api --no-verify-jwt
```

The function intentionally serves public reads. Writes authorize a 256-bit removal capability, hashed before storage. There are no sign-ins. Platform JWT verification is disabled because the function implements its own capability-based authorization. The auto-provided `SUPABASE_SERVICE_ROLE_KEY` remains inside the Edge Function; never put it in a Vite variable or GitHub repository variable.

5. Set the site URL:

```sh
npx supabase secrets set --remote=YOUR_PROJECT_REF SITE_URL=https://hellven73.github.io/kurts-wrapped/
```

6. In **GitHub → hellven73/kurts-wrapped → Settings → Secrets and variables → Actions → Variables**, add this repository variable:

```text
VITE_WRAPPED_API_URL=https://YOUR_PROJECT_REF.supabase.co/functions/v1/wrapped
```

7. Rerun **Actions → Build and deploy**. For local development use the same value in `.env.local`, which is gitignored. No frontend API key is needed.
8. Publish one result, open its link in a second browser, then revoke it on the original device. Confirm the second browser now reports it unavailable. Save the private removal key first if you want to manage a result from another device. The studio can restore that file.

The database retains only the owner hash, score, edition, fields explicitly selected for publication and a sanitized preview PNG. Optional answers that were not selected for publication are not transmitted. Detentions are sent transiently when publishing so the server can compute a consistent personality; they are not stored unless selected. A personality or achievement can imply a clean detention record; the studio explains this before publication.

Publications are limited to six per connection per hour, with an atomic database counter. Connection identifiers are salted SHA-256 hashes, change daily, and expire after two days. One active result per removal capability per edition prevents duplicates on a device; updating replaces the old unguessable ID. This discourages spam, but does not claim to identify a person or defeat attackers using multiple connections. Never treat self-reported scores as verified academic records.

Do not enable anonymous writes or add public table policies. The Edge Function is the only data access path. Its runtime input validation and SQL constraints both enforce the configured total.

## Per-result social previews

GitHub Pages serves static HTML, so its generic Open Graph cover cannot vary by result ID. Cross-device result links work without another service. For **individual** Open Graph titles and PNG previews, deploy the included free Cloudflare Worker:

1. In `preview-worker/wrangler.jsonc`, set `WRAPPED_API_URL` to the Edge Function URL above. Keep `SITE_URL` set to the GitHub Pages URL.
2. From `preview-worker`, deploy with `npx wrangler deploy` and follow Cloudflare’s login flow. Use the Workers free plan; no paid features are used.
3. Set its public URL as the backend secret:

```sh
npx supabase secrets set --remote=YOUR_PROJECT_REF PUBLIC_SHARE_ORIGIN=https://kurts-wrapped-preview.YOUR_SUBDOMAIN.workers.dev
```

Newly published links will use that origin. The Worker serves per-result Open Graph HTML, a 1200×630 PNG URL, and redirects visitors to the existing GitHub Pages player. It contains no database keys. Missing or revoked results return 404. Responses are not cached by our code; social services may retain previews they have already fetched, and a downloaded image cannot be recalled.

## Updating a future edition

Change `wrapped.config.json`, run `npm run prepare:backend`, inspect the generated constraints, and deploy to a separate edition database/schema or migrate existing data deliberately. Never blindly reapply a new total over a database containing older-edition results. The bootstrap SQL uses `create table if not exists` and does not mutate constraints on an existing table.

## Verification completed locally

`npm test` checks every feasible score/attempt combination and runs the schema in a real embedded PostgreSQL runtime, including invalid scores, duplicate owner keys, anonymous access rejection, RLS flags and rate limits. Browser checks cover privacy projections, all PNG dimensions, the 19→20 reveal, both card designs and music switching. A simulated API verifies the read-only link flow in a fresh browser context and revocation; the Edge Function also passes Deno type checking. The hosted publishing API, cross-device revocation and Worker previews still need the real configuration above; they have not been claimed as live-tested.
