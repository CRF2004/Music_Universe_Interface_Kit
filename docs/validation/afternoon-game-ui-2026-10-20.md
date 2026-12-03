# Afternoon game UI, story music and first refined assets

Date: 2026-10-20. Local prototype; no GitHub deployment this round.

## Direction gate

- User outcome: independent dialogue/narration, nearby world interaction, automatic story music and first refined props.
- Current phase gate: bounded Phase 3 authored music/world experience; owner explicitly authorized asset refinement.
- Smallest end-to-end slice: enter, talk, walk around the sphere, cooperate, choose, return and finish with M1–M4.
- Out of scope: full boat steering, rope physics, character rigs, reusable story editor, final musical phrase transitions.
- Acceptance evidence: unit/type/build checks, actual WASD route, separate lifecycle fixtures, screenshots and model previews.
- Performance/accessibility/rights: existing dependencies, material-batched original MIT GLBs; keyboard dialogue, explicit response choices, Esc exit, reduced effects, mute and audio retry.

## Delivered behavior

The fixed story panel is removed. Nearby E prompts open an independent dialogue
box or perform an object action. Dialogue advances line by line; response choices
appear at the end. Movement pauses during dialogue, and Esc leaves without making
a choice. Narration sits at the upper center; companion short lines sit below the
world. History, sound controls and the final keepsake summary have separate places.

The entry gesture prepares/unlocks the original audio. M1 follows the first water
action, M2 follows actual arrival at the back slope after shared boat success,
M3 follows kite preparation and M4 follows roof recognition. Default story music
needs no opt-in checkbox. Loading failure exposes retry and allows continued play.
Async cue requests remain abortable and bound to project/track/request identity.

Original home/tea table, double-arch creek trough and repaired kite use the normal
manifest and optimized GLB pipeline. Source models contain 5,404 / 2,140 / 484
triangles and 14 / 7 / 5 material batches; processed sizes are 76.11 / 30.03 /
9.32 KB. Total generated assets: 9.70 MB across 25 assets. New drafts include their
license references; saved drafts remain intact. Runtime has loading/error props.

## Verification

- `npm test`: 139 passed, including automatic M2 arrival and proximity/dialogue state.
- `npm run lint`: passed.
- `npm run assets:validate`: 25 accepted.
- `npm run build`: asset processing and production Vite build passed.
- `scripts/check-afternoon-game-ui-browser.js`: 118 checks passed, zero page exceptions; actual WASD loop, no teleport. First action starts real playback. Choices, nearby prompts, M2 arrival, M3/M4 requests, ending and reset checked.
- `scripts/check-afternoon-game-ui-lifecycle-browser.js`: 9 checks passed; explicit story fixtures for pause, bounded seek, ending, narrow-layout keyboard action, reset and reduced effects. Fixtures do not prove walking.
- Inspected `output/afternoon-{home,creek,kite}.png` and browser dialogue/creek/confession/ending screenshots. Checked 1280×800 and narrow 800×720 layout.
- Reports: `output/playwright/afternoon-game-ui-report.json` and `afternoon-game-ui-lifecycle.json` (ignored local evidence).

Production chunks include ExperienceRoot 190.19 KB (63.74 KB gzip), Three runtime
732.50 KB (189.78 KB gzip), physics runtime 2,260.87 KB (838.12 KB gzip).
No target-device performance benchmark was performed; these sizes do not establish
frame-rate acceptance. A final Vite rerun hit a Windows system-temp permission
error; rerunning with the workspace-local TEMP/TMP directory passed in 30.89 s.

## Remaining quality work

The fast scripted route took 85.31 seconds and skips most reading; normal/slow
reading and the 4–5 minute experience target still need audience testing.
Music uses candidate ranges and direct seeks/pauses; no perceptual audio approval
or smooth phrase-transition claim is made. NPCs remain stand-ins and hands use
discrete actions. The rest of the planet still needs scenery and lighting work;
the three props begin the art pass. Story export/save is still bounded by the
existing local prototype, as recorded in the earlier rehearsal evidence.

Existing unrelated modified/untracked work was preserved. No paid calls or new
dependencies were introduced.
