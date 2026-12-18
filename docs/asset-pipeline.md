# Asset pipeline MVP

The asset pipeline keeps large editable sources separate from browser-ready
runtime assets, enforces licensing metadata and size budgets, and produces a
runtime manifest with content hashes.

## Quick start

### Afternoon original action audio

The current Childhood transition pass additionally stores source-bound local
energy-release candidates in `src/project/childhoodReleaseWindows.json`.
Regenerate with `node scripts/analyze-childhood-releases.mjs` after building the
licensed audio if its source or audio processing changes. Tests bind the table
to the original source hash. The generated Ogg container hash is provenance,
not runtime identity (container headers can vary between builds). These are
signal-level candidates, not ear-reviewed musical phrase claims. Review WAVs
use the same runtime planner/envelopes through
`node --import tsx scripts/preview-childhood-transition-refinement.mjs`.

`src/audio/afternoonSoundDesign.ts` contains deterministic original MIT sound
recipes for the low bell, paper, water and spool friction. They synthesize short
mono buffers on the existing world's AudioContext; no external recording,
provider, new dependency or downloadable runtime asset is added. Typed story
edges and actual progress select events in `afternoonSoundEvents.ts`. The
`AfternoonSoundEngine` caches buffers, caps active voices and uses the existing
effects volume/mute; pause/focus/reset cleanup prevents queued catch-up audio.
Local WAV and scene-mix auditions are generated only under `output/` by the
`preview-afternoon-action-sounds.mjs` and `preview-afternoon-scene-sound.mjs`
scripts. They are review artifacts, not accepted assets; any later sampled
replacement must pass the normal manifest/provenance and audible-review gates.

### Reachable home bell

The bell rack's same-colored supports share a static geometry. Threading,
trail and map strokes use one persistent line-segment buffer per authored
stroke set, preserving pixel widths/visibility/progress without reallocating
geometry and disposing its material every frame.

Only the already-settled folded kite at home is baked into same-material
batches (`afternoonHomeKiteBatch.ts`); its source, active folding and carried
copies retain all authored pivots. Batching preserves folded vertex positions,
triangles, colors and shadows. New baked geometry belongs to that instance and
is disposed at unmount; original shared model resources are not disposed.

The original house no longer bakes a roof-height bell. `AfternoonBell` owns one
reachable freestanding rack at the home approach, with the return ribbon kept
in the same interaction ownership state. `afternoonBellStage` supplies the
grandfather support hand and the children's threading/pulling contacts. This
uses original code geometry, the existing MIT materials and original ribbon.

### Afternoon kite contact

The original kite-tree low branch and string contact now share the same local
stage frame. `afternoon-kite-foldable` preserves `left-paper`, `right-paper` and
`short-tail` pivots; tail rotation keeps its endpoint above the ground when the
paper is lowered. Paper keeps a 0.65 world scale through folding, Xiaoman's
carry and placement at home. Existing character shoulder/elbow joints aim at
typed authored contacts; no new skeleton, dependency or external geometry is
introduced. Actual scene palms gate cooperation progress and are independently
observable through the opt-in inspection snapshot.

### Afternoon departure props

The map source contains paper/route markings only. Its loose blue chalk is
runtime geometry, so it can move from the fold to a pocket, drawing hand, table
or Xiaoman without duplicating baked geometry. `AfternoonCharacter` mounts the
single map/windwheel on actual forearm joints using R3F portals. The same map
moves to the creek clip during boat work and back to Xiaoman after success.
`AfternoonDepartureWorld` owns the home pot/garden holder and the existing
hierarchy-preserved `wind-rotor`; authored input state reconstructs every pose.

### Afternoon creek articulation

`scripts/generate-afternoon-assets.mjs` generates the creek's fixed trough and
arches. Its old baked wheel is removed. `src/world/AfternoonCreekMechanism.tsx`
owns the original runtime wheel, outlet float, cables, counterweight and hinged
footbridge; these code-authored parts share the creek palette and repository
license. `CreekState.flowTravel` drives water motion, and the final 0.85 m of
boat travel drives the float/bridge. No external asset or generation call is
involved. Reset reconstructs every part; reduced effects keeps flow marks still.

### Echo Garden authored study

`node scripts/generate-echo-garden.mjs` deterministically regenerates the original
`memory-atelier`, `coastal-garden`, `garden-keeper` and
`garden-listening-cabinet` and `garden-arbor` source models. Run the ordinary asset build
after regeneration. Their provenance, MIT snapshot and optimization settings are
in the asset manifest. The atelier shares the reviewed building envelope; the
garden is authored for a 60 m sphere and currently bakes decorative placements
into one model. The versioned visual kit is required to reproduce its lighting,
ground and camera. See [the practical assessment](echo-garden-study.md).

```bash
npm run assets:validate
npm run assets:build
npm run assets:report
```

`npm run build` runs the asset build before Vite so production output always
contains the latest generated assets.

During single-asset iteration, use:

```bash
npm run assets:preview -- --asset afternoon-wind-wheel
npm run assets:build -- --asset afternoon-wind-wheel
```

Preview runs the normal processing for one asset and writes its hashed file to
`output/asset-preview/`. The runtime manifest stays untouched. The incremental
build requires an existing full runtime manifest, processes one asset and
publishes the updated entry after size checks. Full builds refresh every
asset and clear prior generated files. Run one asset build at a time per worktree.

The repository also includes a reproducible Departure Portal model and an
offline preview command:

```bash
npm run assets:generate:departure-portal
npm run assets:preview:departure-portal
```

The preview is written to `output/playwright/departure-portal-preview.png`.

For a distinctive hero asset that cannot be satisfied by reuse, the repository
also has an optional Tripo text/image-to-3D candidate CLI. It writes only to an
ignored review directory and cannot bypass this pipeline. Real runs spend
credits and need a prior dry run plus owner confirmation; interrupted runs are
recovered with `resume`, never by regenerating. See
[`tripo-asset-generation.md`](tripo-asset-generation.md) for the official
tutorial URLs, commands, reference-image preparation, rights review, and staged
product plan.

## Adding an asset

Creator-facing selection uses the bounded catalog in
`src/assets/worldAssetCatalog.ts`; it currently reuses accepted models only.
Optional scene `appearance.assetId` must name a compatible catalog entry and a
matching licensed project model reference. Render normalization and collision
use `getInteractionVisualProfile(type, assetId)`. This does not authorize
arbitrary uploaded models or move generation candidates into the runtime.
The world-builder preflight resolves template licenses and verifies the four
selected main model binaries against generated-manifest sizes and SHA-256.
Audio and additional musical landmarks retain their existing loading paths.

1. Put the source in `assets/source/models`, `textures`, or `audio`.
2. Add an entry to `assets/asset-manifest.json`.
3. Record SPDX license, author, provenance, original source URL, access date,
   license version, and the repository path to a license snapshot.
4. Run `npm run assets:build`.
5. Reference the generated URL from
   `public/assets/generated/asset-manifest.json`.

Example:

```json
{
  "id": "departure-portal",
  "type": "model",
  "source": "models/departure-portal.glb",
  "license": {
    "spdx": "CC-BY-4.0",
    "author": "Artist Name",
    "provenance": "Downloaded from the original asset page.",
    "sourceUrl": "https://example.com/original-asset",
    "accessedAt": "2026-07-26",
    "licenseVersion": "Creative Commons Attribution 4.0 International",
    "licenseFile": "assets/licenses/example-asset.snapshot.md"
  },
  "build": {
    "compress": "meshopt",
    "textureFormat": "webp",
    "textureSize": 2048,
    "simplify": false
  }
}
```

## Supported transforms

- Models: glTF Transform optimization, Meshopt by default, embedded textures
  recompressed to WebP.
- Textures: resize without enlargement and encode WebP with Sharp.
- Audio: target -16 LUFS and encode Ogg Vorbis with `ffmpeg`. Set
  `build.sampleRate` to 44100 or 48000 to resample after loudnorm.

`ffmpeg` is required only when audio entries exist. Model and texture tools are
local development dependencies installed by npm.

## Budgets and CI

Source and generated size budgets are defined in `assets/asset-manifest.json`.
Validation fails on missing sources, invalid extensions, duplicate IDs, missing
license metadata, path traversal, or source budget violations. The build also
fails when individual or total generated output exceeds budget.

CI validates the manifest independently, then the normal production build
exercises the complete transform using the included texture fixture.

## Cache policy

Generated filenames are stable asset IDs and the runtime manifest contains a
SHA-256 content hash. Generated binary filenames include the first 12 characters
of that hash. Configure the production host to:

- serve `asset-manifest.json` with `Cache-Control: no-cache`;
- serve generated binary assets with
  `Cache-Control: public, max-age=31536000, immutable`.

Runtime code should resolve generated assets through `asset-manifest.json`
instead of constructing filenames.

## Automated inspection

### Original afternoon story models (2026-10-20)

Run `blender -b --factory-startup -P scripts/build-afternoon-cast.py` in Blender
5.2 for the three paper puppets. Each editable file in `output/afternoon-cast/`
has Walk, Greet and Sit NLA tracks. Solo a track in the NLA editor to preview it.
The GLBs keep named empty pivots above vertex-colored meshes, so compression
does not move the elbow or palm. Runtime movement samples the walk by distance,
plays greetings on approach and nods in dialogue, and seats each actor after
arrival. Prop holds and cooperative contacts override the arm channels.

The subsequent production-art batch is reproduced with
`node scripts/generate-afternoon-production.mjs`. It adds the
paper boat, paddle, spool, ribbon, map, bench, luggage, kite tree,
flower bed, wind wheel and a single curved meadow/road asset. The original
generator and all production geometry use MIT provenance and the same manifest
pipeline. Character pivot names are consumed by `AfternoonCharacter`; preserve
head/torso/arm/forearm/leg groups during processing. Set
`build.preserveHierarchy: true` on articulated assets: the pipeline disables
flatten/join/instancing for those models while keeping Meshopt compression.
Default static props retain batching. The meadow is authored in world space
around a 60 m sphere and must not receive a second surface transform. Trees and
flowers avoid the main road and landmark approaches. Visual collision and final
art acceptance remain separate checks after asset validation.

The same production generator also supplies `afternoon-kite-foldable`, with
`left-paper` and `right-paper` pivots around the bamboo spine. Three character
rigs now include shin joints for seated poses. Preserve those hierarchies too;
folding uses pivot rotation rather than scaling the whole paper shape. Runtime
carried/home variants share the same model and folded state.

Run `blender -b -P scripts/build-afternoon-home.py` with Blender 5.2 to rebuild
the cottage and tea table as one vertex-colored mesh. Keep the three seat
centers and porch aligned with the authored interaction frames.
`node scripts/generate-afternoon-assets.mjs` builds the double-arch creek trough
and repaired paper kite in `assets/source/models/`.
The manifest records MIT provenance and generator source; no external geometry,
textures or paid generation is used. Rebuild with the normal asset pipeline.
Runtime resolves these models by manifest ID and provides explicit loading/error
fallback geometry. The wheel and bell are separate runtime mechanisms.

`npm run assets:report` writes:

- `output/assets/asset-report.json`
- `output/assets/asset-report.md`
- one four-angle PNG for every GLB
- `output/assets/external-pilot-contact-sheet.png`

Model reports include triangle, mesh, material, texture, and animation counts.
Texture reports include dimensions and channels. Audio reports include duration,
sample rate, channels, integrated loudness where the clip is long enough for
EBU R128 measurement, and decoded first/last-sample loop seam delta.

For pull requests that introduce a visual asset set, copy the relevant generated
contact sheet into `docs/asset-previews/` and embed it in the PR description.
