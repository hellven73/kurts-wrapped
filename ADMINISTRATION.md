# Private administration

Open https://hellven73.github.io/kurts-wrapped/administration and use the password configured for the owner. There is no public menu link. The route serves a sign-in screen; every data request is separately authenticated by the backend. Knowing the URL or editing the browser UI does not grant database access.

## What is saved

The final form offers two explicit actions: **Save & preview** sends a private record to the site owner, while **Preview privately** keeps the new result on-device. The saving disclosure sits directly above these actions. This stores their entered name or nickname, passed and attempted tests, detentions, optional streaks and written answers, custom statistics, and selected soundtrack, motion, volume, video-export and share-card settings. The consent version and timestamps are recorded. Example films and read-only shared results are excluded. Browsing and typing alone do not create private records.

One private record per browser removal key and edition is updated when selected settings change, as soon as the preview opens. Subsequent option changes use a short debounce. Private saved records are separate from voluntarily published links. Students can remove their private record from the player. Public link revocation remains a separate control. Clearing the browser's storage loses its private removal capability; the site owner can still locate and delete the record by name in administration.

## Admin controls

- Search entered names and nicknames.
- See new records and changed answers automatically while the panel is open; it refreshes every two seconds.
- View full answers, custom statistics and saved choices.
- View computed pass percentages, personality and achievements.
- Export the filtered results as CSV. Formula-like text is neutralised before CSV export.
- Delete a private record after confirming.
- Sign out; the backend revokes the session immediately.

Results are self-reported. Names are entered by the student and are not verified identities. No leaderboard or public listing of private records exists.

## Storage and access

The existing pixelflow Supabase project hosts isolated `wrapped_` tables and the `kurts-wrapped` Edge Function. No PixelFlow or PixelID tables are modified. The frontend contains only the public function URL, never the admin password, its hash or a service-role key.

`wrapped_responses`, `wrapped_admin_credentials` and `wrapped_admin_sessions` have RLS enabled and no `anon` or `authenticated` grants. Their absence of public RLS policies is intentional: the authenticated Edge Function is the only client access path. A direct public-key database query cannot read them.

The password is stored as a salted PBKDF2-SHA256 hash with 210,000 iterations. Successful login issues a random 256-bit capability held only in the page's memory; the database retains its SHA256 hash. Sessions expire after 30 minutes. Login attempts are rate-limited, and saving is rate-limited independently. Responses use `Cache-Control: no-store`. The administration page is excluded from indexing and has a restrictive content-security policy.

## Password rotation

Run this from a private interactive terminal:

```sh
node scripts/admin-password.mjs
```

Enter the new password when prompted; typing is hidden. Paste the resulting SQL into the pixelflow project's SQL Editor. It replaces the stored hash and invalidates existing admin sessions. Do not commit the generated SQL, passwords or exported student records.

## Deployment

`npm run build` creates `dist/administration/index.html` using the same base-path-safe asset URLs as the public app. GitHub Pages may redirect `/administration` to `/administration/`; both load the same sign-in screen. The password is never used as a frontend condition.

## Verification

Live tests confirmed rejection of unauthenticated requests and incorrect passwords, explicit-consent enforcement, saving names and choices, authenticated record reads, deletion, and server-side logout revocation. Public database requests were denied for records, credentials and sessions. Synthetic test records were removed. Browser tests cover mobile layout, escaped names, search UI, CSV download, deletion confirmation, explicit private-preview and save actions, changed soundtrack settings and withdrawal.

The live form-to-admin flow was verified by creating a synthetic named result through Save & preview and watching it appear automatically in an authenticated admin tab. The synthetic record was withdrawn after the test.
