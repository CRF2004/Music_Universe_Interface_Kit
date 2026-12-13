# Shared hand actions — implementation and verification

Date: 2026-10-20. Advances S04–S06 in the active final-delivery goal.
Scope and semantics: [shared actions](../design/afternoon-shared-hand-actions.md).

## Implemented

Typed, pure `HandState` controls untangling, taking the borrowed ribbon, flying
or packing the kite, threading the bell and drawing the promise. Starting an
interaction does not immediately complete it. Held Space or an explicit E latch
advances work; reaching full progress leaves a confirmation step. A separate E
or labelled button confirms the story fact and transfers ownership. Direct
legacy option calls cannot skip this work. All eight choice combinations remain
covered by the pure story tests with actual reducer progression.

Esc, blur, hidden tab, help, world pause and loss of proximity pause shared work
and release the latch. Resume retains progress and rechecks proximity/location.
Restart clears hand state. The controller ignores already-handled key events so
the initial E does not silently enable the hold alternative.

The kite now follows actual untangling/payout/reeling progress. Its string bends
at the snag and straightens after release; a separate borrowed tail is removed
when taken and later appears on the bell. Fly waits for wind before payout;
playing M3 uses source time 88.2–91.4 s for that wind. Unavailable/nonplaying
audio has a local environmental wind alternative. Muted playing audio still uses
its source clock. Source seek never confirms a hand action.

Shared work has a near camera and the player/companion move to working positions.
The flying camera pulls back to include the elevated kite. The map/window or
chalk fork appears with actual action progress and persists on confirmation.

## Evidence so far

- `npm test`: **152 passed**, including input/confirmation separation, wind source
  time, hold alternative, partial resume, proximity and the eight story branches.
- `npm run lint`: passed.
- Production Vite build passed. Existing 39 processed assets reused unchanged;
  no asset bytes, license records, dependencies or paid services added this slice.
- Focused browser fixture: **23 checks**, 0 page exceptions. Real Space/E input
  verifies untangle, ribbon, fly/pack, bell, map, pause/resume, blur, latch and reset.
  Fixture explicitly positions the player at each work site; it does not prove
  travel between scenes.
- Inspected `hands-untangle`, `hands-wait-wind`, `hands-tethered`, `hands-packed`
  and `hands-bell` local screenshots. Found and fixed a fly framing problem.
- Found a decorative Line2 raycast exception in camera obstruction scanning;
  disabled hit-testing for the decorative kite string and rechecked zero errors.
- Found an initial input/effect race that dropped rapid Space input; corrected
  the mode cleanup and repeated focused browser input checks.
- Full actual-WASD route: **123 checks passed**, 0 exceptions, including physical
  paper-boat control and held hand input through the ending and restart. Scripted
  duration 181.957 s skipped most dialogue reading; this is not normal pacing acceptance.

A development telemetry snapshot with four automated Chrome worlds open showed
17.86 median FPS on the RTX 4050 / 1280×800 / DPR 1, 85 draws and 229,264 visible
triangles. This low sample is retained as a performance concern. Unused agent
browser sessions were closed; a single-session production remeasure is required
before accepting the performance gate.
After closing extra browsers, a 12-second narrow/lightweight development sample
still reported 19.05 median FPS (600-sample rolling history still includes prior
frames). This is insufficient to dismiss the concern. Next performance work
must use a fresh single-session production run with a full sampling window.
- Existing music lifecycle fixture also passes **9 checks** after these changes:
  pause, bounded seek, natural tail, final keyboard action, reset and reduced effects.

Local evidence: `output/playwright/afternoon-hands-browser.json`, `hands-*.png`,
`output/afternoon-hands-tests.log`, `output/afternoon-hands-build.log`.

## Remaining final-delivery requirements

These actions currently use procedural poses; exact hands-on-prop contact,
paper-panel hinged folding, true bell mounting/three-person choreography,
standalone action sound, normal/slow pacing and musical phrase listening remain
open. The present geometric fold is a narrowing kite group. Engineering checks
do not close those production-quality requirements. Final whole-route checks
and current-state evidence are tracked separately from the isolated fixtures.
