# NOW — Music Universe Active Board

> Last updated: 2026-12-13
> Phase 0/1 acceptance baseline: `b7f08b6 feat: refine player proportions and gait`
> Phase 2 creator slice closed: 2026-10-05
> Full historical log (2026-08 to 2026-10-24): [now-history-2026-08-to-2026-10.md](docs/validation/now-history-2026-08-to-2026-10.md)

## Active Goal (Phase 3 — Final Delivery)

Complete the authored flagship experience **《把下午带回家》 (*Bring the Afternoon Home*, Childhood 2:17)** to final delivery quality while keeping broader editor/generation expansion paused.

- Active playtest: [回声 · second story draft](docs/design/afternoon-echoes.md). Test optional listening, musical reprises and three endings before visual expansion.
- Authoritative closure matrix: [afternoon-final-delivery.md](docs/design/afternoon-final-delivery.md)
- Latest engineering baseline (2026-10-24, [home performance evidence](docs/validation/afternoon-home-performance-2026-10-24.md)):
  - `190` unit tests, `npm run lint`, and full `40`-asset production build pass.
  - Unprofiled normal-reading Edge route (`packed/newTrail`): `131` checks pass in `198.890 s`; bell/new-trail 1% lows `131.58 / 113.64 FPS`, peak draw calls `148`.
  - Regression coverage: `44` shared-action checks, `8` ending checks, `12` music transition checks, `13` music/UI lifecycle checks.

## Open Delivery Gates (Next Priorities)

1. **Audio phrase & final mix listening (owner/perceptual gate):**
   - Listen to fast sampled source exits (`28.24 / 53.77 / 116.83 s`) against incoming `44 / 88.2 / 124.5 s` positions and approve final in-world mix.
2. **First-player & final acting/visual review:**
   - Run first-time player observation (current `198–206 s` normal-reading evidence is rehearsed headless/Edge, not first-player acceptance).
   - Final polish review on character acting/turning/seating/handovers noted in [afternoon-final-delivery.md](docs/design/afternoon-final-delivery.md).
3. **Cold load, recovery & supported-browser release gates:**
   - Verify cold load/failure recovery and supported desktop browser/device coverage beyond the local RTX 4050 Edge baseline.
4. **Sharing & handoff entry:**
   - Prepare final playable entry, credits/attribution, user controls guide, known limitations, and traceable release state.

## Known Constraints & "Not Now"

- **Deferred ("Not now"):** general scene/music-editor expansion, multi-template authoring, world-model integrations, creator-facing paid 3D generation, community publishing/remix, multiplayer, WebGPU migration, mobile/touch launch, monorepo migration.
- **Known runtime limits:** uploaded audio bytes remain local-only (re-selection required on reload/import); desktop discrete-GPU target only; non-flag condition sources require explicit adapter resolvers.

## Working-Tree & Dev-Loop Care

- Preserve all pre-existing user-owned modified/untracked files unless explicitly asked to clean or commit them.
- Use the **Fast Inner Dev Loop** (`npx tsc --noEmit` + targeted `node --import tsx --test <file>` + `npm run dev`) for daily iteration; reserve full `assets:build` + 131-check route regressions for milestone/gate closure (see [development-workflow.md](docs/development-workflow.md)).
- `.playwright-cli/` is a local browser artifact and should not be committed.
- `Music_Universe_PR7_Local_Agent_Handoff_2026-07-17.md` is historical handoff material; archive or remove in a dedicated housekeeping change.
