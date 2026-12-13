# Connected backend

Kurt's Wrapped now uses isolated `wrapped_` tables in the existing **pixelflow** Supabase project. Private saving, shared result links and admin access use:

```text
https://lgnlijjtpwkqoavkddhb.supabase.co/functions/v1/kurts-wrapped
```

The URL is public and contains no credentials. It is configured in `wrapped.config.json`; `VITE_WRAPPED_API_URL` can override it for development or a future project. No service-role key belongs in frontend code.

The central edition file also drives the frontend test count, shared backend rules and generated SQL constraints. Run `npm run prepare:backend` to refresh generated sources. The repository's SQL is bootstrap SQL, not a tool to silently mutate an existing edition's constraints.

Private administration is documented in [ADMINISTRATION.md](ADMINISTRATION.md). Private records require explicit student consent and are not exposed through the public shared-result endpoint. Existing PixelFlow tables and functions remain separate.

## Redeploy the function

From the repository root, after authenticating the free Supabase CLI:

```sh
npm run prepare:backend
npx supabase functions deploy kurts-wrapped --remote=lgnlijjtpwkqoavkddhb --use-api --no-verify-jwt
```

JWT verification is intentionally disabled because this function serves public result reads and performs its own capability/session authorization for every write and admin request. The service-role credential is supplied only by the Supabase Edge runtime. Never enable public table-write policies.

## Per-result social previews

Shared result URLs already work across devices. GitHub Pages has a generic Open Graph cover, because its HTML is static. For individual result titles and preview images, deploy the included optional free Cloudflare Worker:

1. Set `WRAPPED_API_URL` in `preview-worker/wrangler.jsonc` to the function URL above.
2. From `preview-worker`, run `npx wrangler deploy` and use the Workers free plan.
3. Configure its public origin in the Edge Function:

```sh
npx supabase secrets set --remote=lgnlijjtpwkqoavkddhb KURTS_WRAPPED_SHARE_ORIGIN=https://kurts-wrapped-preview.YOUR_SUBDOMAIN.workers.dev
```

New published URLs will use that origin. The Worker serves Open Graph HTML and directs visitors to the GitHub Pages player. PNG previews contain only selected public fields. Revoked links return 404. Social platforms may retain previews they have already fetched; downloaded images cannot be recalled.

## Publication privacy

Publishing sends counts for backend validation and deterministic personality assignment. Only selected fields appear publicly. Private optional text is not transmitted unless explicitly selected as an achievement. Detentions are not retained in public results unless selected. Some personalities or achievements imply a clean record; the studio explains this. Private administrator records are a separate opt-in flow.

The owner removal capability stays on the student's device. Public result updates replace the previous unguessable ID, and the owner can revoke the link. One active result per removal capability per edition prevents accidental duplicates. Connection hashes and atomic database counters rate-limit publications. There is no claim that anonymous self-reported results are officially verified.

## Future editions

Change the edition configuration, regenerate the shared rules, and migrate deliberately or use separate edition tables. Do not blindly reapply bootstrap SQL over existing student data. Review `ADMINISTRATION.md` before changing record retention or permissions.
