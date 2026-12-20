# Third-act integration

The third act completes the authored slice. The shell owns input, replay, the
five narrative phases and the finale card. The scene lane owns rendering,
animation, audio cues and the timing of automatic phase events.

`src/slice/act3SceneRegistration.ts` provides a default export satisfying
`Act3Registration` from `act3Registration.ts`. Its `Scene` component receives
`state`, `active`, `dispatch`, `ready(start)` and `failed()`. The shell mounts
the scene on initial entry, hidden and inert for the full journey. Call `ready`
only after all scene assets (including the desk return) have loaded. The `start`
callback runs in the user's click gesture on entering or replaying act 3. Reset
scene/audio clocks there, and dispose audio on unmount. Use `active` to avoid
running animation or audio in the hidden preload. Report scene failures via
`failed()`.

Optional `preload()` resolves after non-rendered assets are available in the
same cache subsequently used by playback. Use runtime manifest resolution for
asset IDs. `afternoonPreload` caches this promise and the shared decoded score.
The full entry waits for both earlier mounted stages, act 3's readiness and
the preload promise before opening the map. Place all third-act asset loading
in the initial mount or preload callback, including finale-only assets. Do not
conditionally mount an asset loader for the first time at a phase boundary.

| Phase | Scene event / user action |
| --- | --- |
| porch-enter | Dispatch `porch-arrived` when the arrival cue finishes |
| hang-chime | Shell accepts one primary click, Space or Enter |
| ring-chime | Shell accepts the next activation, setting `rung` to true |
| ring-chime (rung) | Dispatch `farewell-complete` after the ring and wave |
| return-desk | Dispatch `desk-returned` when the desk dissolve finishes |
| finale-card | Shell displays replay buttons |

`act3MapMarks(state)` returns the visible marks, including the wind chime on
return to the desk. Act 3 standalone is `?play=afternoon-act3`. In the full
`?play=afternoon-slice` journey, choose 走进木廊 after the last crossing line.
The standalone second act keeps its replay button.

Run Blender 5.2.5 with `-b --factory-startup -P scripts/slice-finale.py`
to regenerate the porch and wind chime. Preserve material names and the
Tongue and Streamer pivots. The painted planks come from Act I.
Use `npm run build` then `node scripts/check-afternoon-act3-browser.mjs output/playwright --full`
for the Edge journey, late requests, audio scheduling, replay and stills.
Omit `--full` for the standalone check.

V2 uses the eight crossing pitches as a slow music-box ostinato at one onset
every 1.94 s. The porch starts its own synthesis and reuses the creek sound.
The boat unfolds over 1.72 s and meets the Streamer pivot 56 cm below the
1.92 m seat. The glass rings for 3.6 s. Farewell starts at 3.8 s, the desk
dissolve centres on 10.8 s, and the echo at 14.1 s reveals the bell mark.
At 19 s the audio closes. The visible card keeps the render loop active
and advances the wind with frame deltas. Reduced motion holds the glass still.
Check the final listening balance and the project art and recording terms in
assets/licenses before public release.
