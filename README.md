# Kurt’s Wrapped 2026

40 tests. 52 weeks. Questionable sanity.

Unofficial, student-made entertainment, unaffiliated with Kurt’s Mathematics Centre. No accounts, analytics, external APIs, uploads or backend. Student data exists only in memory in the current browser tab. Sharing uses the device’s share sheet or copies the public site URL, without putting statistics into URLs.

## Run

Requires Node.js 24.

```sh
npm ci
npm run dev
npm test
npm run build
```

Vite serves `/kurts-wrapped/`. GitHub Actions builds and deploys `main` to GitHub Pages; repository Pages source must be GitHub Actions.

## Film architecture

One deterministic Canvas 2D renderer drives preview and export. A paused GSAP timeline controls quick scene entrances, whip zooms, iris cuts, staggered shutter wipes and foreground camera transformations; Three.js renders a lit metallic torus knot and wireframe halo into the same canvas. Seeded particles, animated typography, percentage arcs, procedural symbols, beat envelopes and scene wipes use absolute timeline time. Seeking produces the same frame. Reduced motion removes camera transforms, rotation, particles and shake; low-power mode replaces WebGL geometry with mathematical vector rings.

The film lasts 44 seconds, or 49–62 seconds with optional details. Every extra is included across up to four rotating detail panels, with 4.5 seconds per panel and at least five seconds for optional details. The scene order and duration define the soundtrack’s silence and drop. The original 120 BPM electronic soundtrack is synthesised locally as PCM: kick, snare, hats, bass, arpeggio and impact effects. No sampled songs or third-party recordings are used.

## Export

Format support is probed at the chosen resolution using both VideoEncoder and AudioEncoder. Prefer H.264/AAC MP4; otherwise VP9/Opus WebM. Encoded frames and PCM audio carry timestamps from the same timeline and are muxed with free `mp4-muxer` or `webm-muxer`. Export is 30fps at 1080×1920 or 720×1280, with real frame progress, backpressure, cancellation and encoder error handling. A MediaRecorder canvas/audio fallback renders in real time when available. It captures only the film canvas and synthesised audio, never the page UI. The fallback must remain visible and is limited by browser frame scheduling.

Playback mute/volume do not alter the exported soundtrack. Exports honour low-power and reduced-motion settings. PNG receipts render independently at 1080×1920. No unsupported format is offered. Export runs entirely in memory; longer full-resolution renders depend on available device memory and encoders.

## Data rules

Pass rate = passed / attempted; no attempts = N/A. Tests not passed = attempted − passed. Scheduled tests remain 40; detention ratio = detentions / 40. Detentions are independent of test outcomes. Counts must be whole nonnegative integers; attempts ≤40; passes ≤attempts. Optional longest streaks are checked for feasibility, including joint passing/failing streaks. Detentions accept 0–99,999 as a software input bound. Custom labels/values are entered by the student, never inferred.

Personality rules, in order:

1. No attempts: The Next Chapter.
2. 40 passes and zero detentions: The Untouchable.
3. 40 passes: The Final Boss.
4. 20+ detentions: The Detention DLC Owner.
5. 90%+ passed: The Academic Weapon.
6. Reported passing streak ≥10: The Locked-In Legend.
7. 75%+ passed: The Calculator Overlord.
8. 50%+ passed and 5+ detentions: The Mathematical Menace.
9. Otherwise: The Professional Survivor.

No improvement data is collected, so Comeback Merchant is never assigned. Achievements use reported facts only. Example mode explicitly labels its fictional data.

## Verification

`npm test` checks all pass/attempt combinations, high detention counts, timeline boundaries and exhaustive real streak sequences up to 10 tests. `npm run test:browser` exercises desktop and mobile layouts, validation, seeking, playback, quality switching, PNG downloads, export cancellation and an actual desktop video export. Browser tests use a packaged headless Chromium from the npm registry and start their own development server.

Fonts are self-hosted via Fontsource (Inter, Space Grotesk and Bebas Neue, SIL Open Font License). React, Vite, Three.js, Lucide, TypeScript and the muxers retain their respective upstream open-source licences. GSAP is free to use under its Standard License. No commercial songs, API keys or paid dependencies.
