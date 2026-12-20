# Third-act integration

The third act completes the authored slice. The shell owns input, replay, the
five narrative phases and the finale card. The scene lane owns rendering,
animation, audio cues and the timing of automatic phase events.

Add `src/slice/act3SceneRegistration.ts` with a default export satisfying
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
return to the desk. Act 3 standalone is `?play=afternoon-act3`. Until scene
registration is present, that entry reports the missing integration and the
existing two-act journey retains its original ending.

After integration, verify a cold full journey in a real browser, counting new
network requests at both acts' handoffs and the desk dissolve, and review the
finale card against the actual composition at desktop and narrow viewport
sizes. Confirm both replay buttons reset scene and audio state.
