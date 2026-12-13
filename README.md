# Kurt’s Wrapped 2026

20 tests. 52 weeks. Questionable sanity.

Unofficial, student-made entertainment, unaffiliated with Kurt’s Mathematics Centre. Films and cards run locally. Students can explicitly choose private saving for the site owner or publish selected results. Private records and shared links use isolated tables in pixelflow. See [ADMINISTRATION.md](ADMINISTRATION.md) and [BACKEND_SETUP.md](BACKEND_SETUP.md). No leaderboard is included.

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

The base film lasts 44 seconds. Perfect scores replace the 7-second score reveal with a 15-second cinematic and add a 7-second ending; optional details can add up to 18 seconds. Every extra is included across up to four rotating detail panels, with 4.5 seconds per panel and at least five seconds for optional details. The scene order and duration define the soundtrack’s silence and drop. The original 120 BPM electronic soundtrack is synthesised locally as PCM: kick, snare, hats, bass, arpeggio and impact effects. No sampled songs or third-party recordings are used.

## Export

Format support is probed at the chosen resolution using both VideoEncoder and AudioEncoder. Prefer H.264/AAC MP4; otherwise VP9/Opus WebM. Encoded frames and PCM audio carry timestamps from the same timeline and are muxed with free `mp4-muxer` or `webm-muxer`. Export is 30fps at 1080×1920 or 720×1280, with real frame progress, backpressure, cancellation and encoder error handling. A MediaRecorder canvas/audio fallback renders in real time when available. It captures only the film canvas and synthesised audio, never the page UI. The fallback must remain visible and is limited by browser frame scheduling.

Playback mute/volume do not alter the exported soundtrack. Exports honour low-power and reduced-motion settings. PNG test summaries render independently at 1080×1920. No unsupported format is offered. Export runs entirely in memory; longer full-resolution renders depend on available device memory and encoders.

## Data rules

Pass percentage = passed / TOTAL_TESTS × 100, including partial attempts. No passes = 0%. Tests not passed = attempted − passed. Scheduled tests remain 20; detention ratio = detentions / 20. Detentions are independent of test outcomes. Counts must be whole nonnegative integers; attempts ≤20; passes ≤attempts. Optional longest streaks are checked for feasibility, including joint passing/failing streaks. Detentions accept 0–99,999 as a software input bound. Custom labels/values are entered by the student, never inferred.

Personality rules, in order:

1. No attempts: The Next Chapter.
2. All tests passed, zero detentions: The Untouchable.
3. All tests passed: The Final Boss.
4. Exactly one test below perfect: The Almost Perfect.
5. Exactly half the scheduled tests passed and zero detentions: The Anomaly.
6. At least 90% of scheduled tests passed and zero detentions: The Locked-In Legend.
7. Other results retain the existing detention and pass-percentage personalities.

The central `wrapped.config.json` defines the edition’s total. The normal interface explains only the earned title’s rule, keeping the full collection hidden. Perfect scores receive a deterministic 15-second reveal and post-credits ending; one-below-perfect scores receive The Missing Mark ending. Seven taps on the film logo during its closing screen unlock The Glitch. No fabricated rarity percentages are shown.

No improvement data is collected, so Comeback Merchant is never assigned. Achievements use reported facts only. Example mode explicitly labels its fictional data.

## Verification

`npm test` checks all pass/attempt combinations, high detention counts, timeline boundaries and exhaustive real streak sequences up to 10 tests. `npm run test:browser` exercises desktop and mobile layouts, validation, seeking, playback, quality switching, PNG downloads, export cancellation and an actual desktop video export. Browser tests use a packaged headless Chromium from the npm registry and start their own development server.

Fonts are self-hosted via Fontsource (Inter, Space Grotesk and Bebas Neue, SIL Open Font License). React, Vite, Three.js, Lucide, TypeScript and the muxers retain their respective upstream open-source licences. GSAP is free to use under its Standard License. No commercial songs, API keys or paid dependencies.

## Phone layout

The phone player prioritises the film: compact header, native scene selector, viewport-fitted vertical canvas, touch-sized transport buttons, quick Save/Share actions and a bottom-sheet export dialog. Resize and visual viewport changes update the film’s height. Inputs use at least 16px text on phones to avoid focus zoom.

## Smooth opening

Playback waits for explicit font loads, shader compilation, glyph rendering and a short graphics warm-up. Audio is scheduled slightly ahead of the first frame, with its clock clamped to the playback offset before the scheduled start. The opening uses a gentler camera push and a larger initial type scale; desktop preview is capped at 60fps and low-power preview at 30fps to avoid over-rendering on high-refresh displays. Video export still uses the same 30fps timeline.

## Personal notes

Caveat is a self-hosted handwriting font used sparingly for short margin notes, personal memories and the closing message. Bold type remains on the numbers and controls. The same loaded font is used in preview, video export and PNG cards. Notes use the student’s own nickname, reported streak, hardest topic, favourite teacher and personal message where present; no new statistics or teacher quotes are generated.

## Sound

The soundtrack is original deterministic DSP: four-chord synth pads, syncopated bass, plucks, echo, layered drums, risers and impact sounds. All preview and video export paths consume the same mixed PCM.

The former rage sequence, its toggle, character, captions and dedicated sound effects have been removed. No speech assets are packaged. Preview and exports contain the selected procedural music and effects.

## Music choices

Choose Trailer, Phonk or Chill in the entry form or switch tracks in the player. Each style is a distinct original procedural arrangement at the shared 120 BPM timeline: electronic drums and plucks, cowbell and distorted 808 bass, or softer drums and warm pads. Switching pauses while composing, preserves the playhead and playback state, and invalidates an older export. The chosen style is passed to video rendering. No commercial music files or streaming services are used.

## Social cards

The share studio exports 1080×1080, 1080×1920 and 1200×630 PNGs in two designs, with personality-specific compositions. Detentions are excluded by default. The website has generic Open Graph metadata and a branded PNG cover. Per-result previews require the optional Worker in the setup guide. Private administrator records are never included in public result responses.

## Shared film playback

Published result links open a muted autoplay film with play/pause, replay, scrubbing, scene skipping, fullscreen and sound controls. The public renderer uses only the published DTO; it never looks up private administrator records or substitutes hidden detention counts. Missing fields omit their scenes. Visitors can download a card or create their own Wrapped.

## Film page actions

The film sidebar contains only video export, a share-card drawer, replay and soundtrack selection. Advanced playback options and saving management are collapsed. The form offers explicit Save & preview or Preview privately actions; failures are shown with a retry control rather than silently treating an unsaved result as saved.
