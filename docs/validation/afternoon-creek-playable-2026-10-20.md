# Playable creek cooperation and music output transitions

Date: 2026-10-20. Local implementation of the owner-authorized
[S03 / P2-A slice](../design/afternoon-creek-playable-slice.md).

## Delivered

Both D1 roles now require continuous participation. Player helm uses A/D to
align with alternating bridge openings. Xiaoman helm requires the selected
water gate and held Space input; releasing or selecting the wrong gate stops
flow. Completion comes from crossing both bridge gates and the outlet;
pressing E a second time cannot skip it. The typed pure creek reducer and
story store enforce this independently of the rendered prompts.

The camera eases to an overview with screen-consistent left/right. The player
moves along the near bank to the work position; Xiaoman moves on the other side
and poses according to their shared role and actual boat progress. Gate boards
lift with active flow. A near-bank lever links to the far water gate. These are
procedural character poses, not finished hand-contact animation or skeletal rigs.

Esc, lost focus, hidden tab, help and world pause release the held input and
pause the boat. Returning and E resume the same boat. Restart clears creek
state. After eight stalled seconds the player may widen gate tolerance from
.24 to .34 m; it still requires steering and does not select story choices.

Music switches fade down the old output for 380 ms, seek to the new scene and
fade in over .75 s. Segment tails fade over 1.6 s. Source time determines the
segment envelope after seek/replay. Output gain multiplies the existing user
volume/mute setting and returns to normal on story exit/reset. Pending fades
are abortable. Dialogue has a lower music level. Credits disclose excerpts and
fades; existing licensed source bytes and assets are unchanged.

## Current-state checks

- `npm test`: **146 passed**, 0 failed. Coverage includes both creek roles,
  blocked/held/wrong-gate behavior, assist without automatic completion, pause,
  reset, invalid/large frame deltas, source-time envelopes and canceled fades.
- `npm run lint`: passed.
- `npm run build`: passed, including validation and rebuilding of all **25** assets.
- Final `vite build` after tolerance/credit adjustments: passed in 22.49 s.
- Full actual-WASD route: **118 checks**, **99.874 s**, 0 page errors, with actual
  held water-gate controls replacing the former second-action click. This fast
  path skips most reading and does not establish 4–5 minute pacing acceptance.
- Focused creek browser fixture: **13 checks**, 0 page errors. Both roles use
  real keyboard input; fixture setup explicitly positions the player at the
  creek. Proves safe collision, wrong gate, released current, assistance,
  pause/resume, focus loss, scene gain transition and restart cleanup.
- Music/UI lifecycle fixture: **9 checks**, including pause, bounded seek,
  ending, narrow-layout keyboard action, reset and reduced effects.
- Visual inspection: final creek overview, player/NPC positions, helm/water
  poses, gate boards, instructions, and **800×720** narrow layout.
- `git diff --check`: passed. Existing modified/untracked work retained.

Local evidence (ignored): `output/playwright/afternoon-creek-browser.json`,
`afternoon-game-ui-report.json`, `afternoon-game-ui-lifecycle.json`,
`creek-helm.png`, `creek-xiaoman.png`, `creek-narrow.png`.

## Music listening aid

`node scripts/preview-afternoon-music-transition.mjs` generates an 11-second WAV
in `output/childhood-score/creek-transition-preview.wav`, with a source/rights
note alongside it. It demonstrates an early M1 exit at source 40 s into M2 at
44 s, applying the same mathematical fade shapes at sample resolution. Runtime
output uses short timer updates; the WAV is a listening aid rather than a
browser audio capture. No new shipped asset or paid call is involved.

Automated gain checks and successful playback verify behavior. Perceptual
musical phrase/cut-point acceptance has **not** been performed. Smooth output
fades do not establish melodic/harmonic continuity at every player-driven cut.

## Budget and remaining work

Generated assets remain **9.70 MB**. Final ExperienceRoot is **194.77 KB /
65.36 KB gzip**, physics-world wrapper **97.09 KB / 29.07 KB gzip**. No dependency
added. Target-device frame-rate benchmarking was not performed; browser control
checks do not establish a device performance gate.

The boat is a forgiving guided arcade interaction, with no fluid simulation.
Character art, exact hand contact, kite and bell continuous actions, normal/slow
reading pace and final musical phrase selection remain open. No GitHub push or
deployment was requested or performed this round.
