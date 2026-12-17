# NOW — Music Universe Active Board

> Last updated: 2026-12-17
> Phase 0/1 acceptance baseline: `b7f08b6 feat: refine player proportions and gait`
> Phase 2 creator slice closed: 2026-10-05
> Full historical log (2026-08 to 2026-10-24): [now-history-2026-08-to-2026-10.md](docs/validation/now-history-2026-08-to-2026-10.md)

## Active Goal (Phase 3 — Final Delivery)

Complete the authored flagship experience **《把下午带回家》 (*Bring the Afternoon Home*, Childhood 2:17)** to final delivery quality while keeping broader editor/generation expansion paused.

- Active playtest: [回声 · 交钥匙前的下午](docs/design/afternoon-autumn.md). Walk both seasons, tune the radio and follow Childhood through the letters and the call.
- Authoritative closure matrix: [afternoon-final-delivery.md](docs/design/afternoon-final-delivery.md)
- Formal entry: [local](http://localhost:3000/?play=afternoon) and [Pages once the candidate is deployed](https://crf2004.github.io/Music_Universe_Interface_Kit/?play=afternoon). The entry includes controls, credits and desktop recommendations. Keep using the legacy rehearsal link for existing browser scripts.
- Latest engineering baseline (2026-12-17, Windows / Node 22):
  - `218` unit tests pass, including checks for cast and prop GLB nodes, camera navigation, and WAV output. Type-check and the `41`-asset production build pass.
  - Headless Edge with GPU rendering passed `142` full-route checks in `116.705 s` with zero page exceptions (`sprint=1`, `packed/newTrail`, fast skip). Across 14,170 frame intervals the median was 7 ms, p95 14 ms and 16 exceeded 50 ms. See [the development workflow](docs/development-workflow.md#6-validation-matrix) for the command.
  - First visual pass added instanced paper flowers around the cottage and route, replaced the legacy disc path with the meadow, and refined elbows, paddle and gate grips, ribbon threading and seating. Edge passed departure (19), creek (23), hands (44) and ending (8). Reviewed stills after moving flowers off the deck and reframing ribbon removal and the low bell. The full lap ends with all three facing the table.
  - Owner review remains open for the pickup by the porch, paddle clearance in motion, paper obscuring Xiaoman during ribbon removal, the bell pull and turns into the seats. The cast uses a fixed thumb and palm with wrist rotation. Individual finger articulation and continuous clearance are unverified.
  - The Edge quick run passed `12` music-transition and `14` playback/UI lifecycle checks, including paused seek, replay, and keyboard use at 800 × 720.
  - The [October performance report](docs/validation/afternoon-home-performance-2026-10-24.md) records the earlier normal-reading run. First-player pacing and final listening remain open.

## Open Delivery Gates (Next Priorities)

1. **Audio phrase & final mix listening (owner/perceptual gate):**
   - Listen to fast sampled source exits (`28.24 / 53.77 / 116.83 s`) against incoming `44 / 88.2 / 124.5 s` positions and approve final in-world mix.
2. **First-player & final acting/visual review:**
   - Observe a first-time player from entry through the ending. The latest timed regression uses sprint and fast skip.
   - Final polish review on character acting/turning/seating/handovers noted in [afternoon-final-delivery.md](docs/design/afternoon-final-delivery.md).
3. **Cold load, recovery & supported-browser release gates:**
   - The release browser suite checks cold entry, the keyboard guide, missing music/effects, manifest retry, and cottage fallback/reload in desktop Edge. Extend coverage to more desktop browsers and devices before closing the gate.
4. **Sharing & handoff entry:**
   - Record the release commit and verify the deployed Pages entry using the [release checklist](docs/development-workflow.md#github-codespaces--pages-在线验收).

## Known Constraints & "Not Now"

- **Deferred ("Not now"):** general scene/music-editor expansion, multi-template authoring, world-model integrations, creator-facing paid 3D generation, community publishing/remix, multiplayer, WebGPU migration, mobile/touch launch, monorepo migration.
- **Known runtime limits:** uploaded audio bytes remain local-only (re-selection required on reload/import); desktop discrete-GPU target only; non-flag condition sources require explicit adapter resolvers.

## Working-Tree & Dev-Loop Care

- Preserve all pre-existing user-owned modified/untracked files unless explicitly asked to clean or commit them.
- For daily iteration, use `npm run dev:afternoon` and `npm run test:afternoon:quick` with already generated assets. Reserve the production build and full-route regressions for milestone closure. See [development-workflow.md](docs/development-workflow.md).
- `.playwright-cli/` and `output/` contain ignored browser artifacts.
- Historical PR 7 handoff: [archive](docs/archive/Music_Universe_PR7_Local_Agent_Handoff_2026-07-17.md).
