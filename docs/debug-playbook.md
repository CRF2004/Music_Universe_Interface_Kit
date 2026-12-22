# Debug Playbook — Music Universe

> Concise, verified fixes for recurring Three.js / R3F / Rapier / WebAudio / browser pitfalls in this repository.
> Add a 2–3 line entry whenever you solve a non-obvious integration bug.

## 1. Rendering & Performance (R3F / Three.js)

- **Paper boat changing size at release.** The open-palm sprite is empty. Compare the projected GLB tips with the painted hull using the operating lens and yaw before changing scale.
  Check the first free frame and the splash separately. Paper tint, rim shading and an edge-on view can make the same hull look brown or much wider.

- **Floating porch outlines**. A child LineSegments on an InstancedMesh draws once at the batch origin.
  Skip those batches when adding edge ink. Check a foreground sprite against both the floor and the rail.

- **Frozen water in R3F:** The JSX uniforms prop copies each uniform into the material. Pass a stable constructor parameter object through `args` to share live values across the water, spray and grass shaders.
  Verify the outlet both closed and open in Edge, since the GLB can still move while shaders are frozen.

- **Hidden gauge stripes:** The GLB stone cheeks and the procedural reservoir walls both reach the gate posts. Keep the walls behind the gauge and the cheeks below it.
  Check all four marks from the operating camera before, during and after lifting.

- **Blender 5.2 GLB colors and pivots:** Set Principled BSDF inputs explicitly. Viewport colors alone exported as identical gray materials.
  Meshopt may recenter geometry. Preserve the original lift offset and bend the bridge in world units.

- **White slice canvas in development:** When textures and GLBs suspend together, place a Suspense boundary inside the R3F Canvas.
  This kept the canvas mounted through loading and resolved the lost WebGL context seen in Edge under StrictMode.

- **Seated player tipping after a full lap:** Setting only Euler yaw retains the roll of the transported sphere frame.
  Transform the complete seat orientation into the rigid body's local frame and inspect the ending after walking, as a spawn beside the table can hide this.
- **Empty Blender action export:** Quaternion keys on Euler-mode pivots were discarded during GLB sampling.
  Set the pivot rotation mode before keying, then check the compressed Walk, Greet and Sit channels as well as the named joints.
- **Black shadows on painted GLBs:** A Blender export with vertex colors but no material left the cottage nearly black in shade.
  Connect the color attribute to Principled Base Color, set metallic to zero and verify both `COLOR_0` and the material after compression.
- **Drei `<Line>` per-frame shader recompilation:** Recreating point arrays or props on `<Line>` every frame triggers geometry/material teardown and shader recompilation (observed 890/889 program creations/deletions at the creek). Keep point buffers stable or use persistent batched stroke buffers, and avoid subscribing static scenery to per-frame flow/state updates.
- **Draw-call & raycast spikes:** Prune excluded geometry *before* camera occlusion raycasts (improved home sample 17.95 → 144.93 median FPS). Merge same-color static rack supports and batch settled props (e.g., settled home kite) rather than rendering many individual meshes.
- **GLB optimizer hierarchy loss:** Default GLB optimization can strip/flatten bone/joint hierarchy on articulated characters. Verify joint hierarchy after running `assets:build` on character models.

## 2. Input, UI & Browser Focus

- **Edge smoke checks after resizing the home canvas.** Changing viewport and motion settings can reload the home models and sound.
  Let the page reach network idle before navigating to the next entry to avoid aborting these requests on unload.

- **Unexpected request during the first Edge playthrough.** Edge fetched the external favicon after the title was ready.
  Inline the icon for the golden slice and count every request from title readiness through the next replay.

- **Disabled entry buttons in the slice.** React applies autofocus at mount, when the loading button is disabled.
  Remount with a ready-state key and check Enter without first clicking the screen.

- **Cold-load checks during asset builds:** The asset build rewrites the generated directory. Let it finish before browser checks so the initial manifest and model fetches see a complete set.
  A failed manifest fetch drops the cached promise. Mounted consumers need an explicit retry to request it again.

- **Afternoon fixture timing:** After moving the player to a new chapter, wait for the companion and the live `afternoonNarrative.inReach` before pressing E.
  Restart opens the radio with M0 playing. Wait for the dial and press F to return to the summer controls.

- **Focused button swallows `E` interaction key:** When a UI button retains focus, pressing `E` or movement keys can be intercepted by DOM focus instead of reaching world interaction. Release/manage focus explicitly and guard movement keys on `blur` / `visibilitychange` (see `KeyboardFocusGuard` in `src/ExperienceRoot.tsx`).
- **World-space HTML labels intercepting clicks:** Floating 3D HTML labels can block pointer clicks intended for the canvas/camera lock. Set `pointer-events: none` on non-interactive world labels.
- **Software-rendered WebGL in headless checks:** Headless Chromium without `--enable-unsafe-swiftshader --use-angle=swiftshader` (or hardware GPU) will hit the WebGL2 recovery page instead of entering the world.
- **Vite behind Codespaces port forwarding:** Bind the interactive dev server to `0.0.0.0` and allow the assigned forwarded hostname.
  Let HMR use the browser's forwarded HTTPS origin so it can connect over WSS.
- **Story fixtures and keyboard input:** Wait for runtime `inReach` after a teleport before pressing E. Companion movement can take several frames, and a focused audio slider consumes world keys until Escape closes the sound menu.

## 3. Physics, Coordinates & Regression Checks

- **Slice water drifting away from the paper boat:** Keep the gate transform, spray, surface advection and hull drag in world X/Z. The rotated plane's old UV Y was world −Z, and the boat GLB's +X bow requires `atan2(-vz, vx)` for Three.js yaw.
  Test both gate extremes and trigger Childhood when the hull clears the arch, using the hull position for camera progress.

- **Stale local-coordinate proximity:** Always compute interaction proximity in consistent world/spherical surface coordinates rather than stale local offsets.
- **Fixed-time gait & velocity telemetry:** Report the velocity applied in the *current* frame (not one frame stale) and allow a bounded animation window in browser regressions.

## 4. Audio & Music Transitions

- **The desk bell stops when the coda ends.** A closed AudioContext freezes currentTime.
  Keep the visible finale canvas rendering and add frame deltas to the wind phase after closing the context. Check a crop of the window independently of the card.

- **Creek timing in Edge:** Locator polling can add hundreds of milliseconds to an otherwise on-time jump or subtitle.
  Trigger rhythm input with frame polling and timestamp the closing line in a MutationObserver against the live audio clock.

- **Checking immediate chimes:** Reading oscillator frequency at start can return the default 440 Hz until the next render quantum.
  Record the scheduled pitch on the same AudioParam and compare the oscillator start time against the live audio clock.

- **Unvoiced subtitles ducking music:** Only duck main music gain for voiced lines, not unvoiced text subtitles.
- **M2/M3/M4 source-clock transitions:** Use source-clock release candidates with smooth release + explicit fallback, and replan transitions on pause/seek/restart. Always stop active voices on release, pause, focus loss, mute, seek, and reset.
- **Scheduled notes cut short:** Audio player sync recreates the track object on every duration update. Compare track ID, URL and seek revision to detect discontinuities.
  Check that future notes actually sound across several sync ticks, including the ending after playback pauses.

- **Story music slider focus:** A loop keeps the range input mounted. Press Escape to close the sound menu and focus its summary before using world keys. Focusing a non-focusable canvas leaves keyboard input on the slider.
- **Quantized cottage:** Transform mesh positions by the node matrix before applying house-space bounds. The generated mesh uses normalized coordinates and the tabletop height in glTF is 0.72.

### Seasonal handoffs
- Check the first movement after switching eras at a scripted action exit. A collider clear of the centre path can still trap a player leaving the trough.
- Keep the scene clock in the browser and pass seconds into story actions. Importing the player singleton in the story store constructs Audio during Node tests.

### Radio pointer input
- Canvas pointer-lock acquisition can swallow drag deltas during close inspection. Keep it disabled while viewing a prop, and release the drag on blur or when leaving the shot.
- Check mouse drag and keyboard tuning independently, including a return to regular camera controls.

### Slice prop materials
- glTF Transform can merge named paints into a palette even with hierarchy preservation. Set `build.preserveMaterials` on props whose runtime shading uses those names.
- Check the generated GLB for the original wood, stone and red marker materials. Meshopt also scales positions, so account for node scale when projecting tiles.
