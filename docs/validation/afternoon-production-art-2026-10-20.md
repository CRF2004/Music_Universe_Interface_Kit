# Afternoon production art — first integrated batch

Date: 2026-10-20. This advances the active
[final delivery matrix](../design/afternoon-final-delivery.md); final delivery
remains open.

## Actual work

Fourteen original MIT model sources are reproducible with
`node scripts/generate-afternoon-production.mjs`: player, Xiaoman, grandfather,
paper boat, paddle, spool, ribbon, map, bench, luggage, kite tree, flower bed,
wind wheel and a spherical meadow/road. No paid generation or external geometry.
The manifest tracks source, author, license snapshot and processing settings.

All three characters have articulated head, torso, arms, forearms and legs.
The runtime applies walking and cooperative poses. Character hand-contact
choreography and final art acceptance remain open. Props are being connected to
the existing story state, with the ribbon and future-promise outcome represented
by authored objects instead of their old rectangle markers.

The story scene now uses grass and a continuous curved path, with trees,
flowers and fence fragments around the full sphere. Bench, flower bed,
luggage/map and kite tree occupy their authored route locations. Existing
non-story whitebox route remains available. The player and both NPCs use the new
models; loading fallback geometry remains explicit.

## Issues discovered through verification

The default glTF optimizer flattened articulated models. The new
`build.preserveHierarchy` flag disables flatten/join/instancing for those assets,
keeping Meshopt compression. Browser binary inspection now verifies all eight
required joint names on each optimized character.

The first flower-heavy meadow was 663,044 triangles. Reducing flower topology
and density brings it to 154,604 triangles and 2,282,064 optimized bytes. The
whole generated library is 12.39 MB / 39 assets. Target-device frame-rate testing
is still needed; asset budgets do not prove smooth gameplay.

Actual route testing found that the old NPC interaction target was out of reach
from the water-gate station at completion. The post-boat meeting point now sits
between both exit stations (138°, lateral 1 m), with a distance regression check.
Road/terrain shadow and depth artifacts were observed. The meadow now receives
shadows without casting the coplanar road into its own shadow map, and uses a
small material depth offset. The final home screenshot confirms the road stripes
are gone. The distant foliage/lighting still needs final art refinement; this
report does not certify final rendering quality.

## Evidence collected

- `npm run assets:validate`: 39 assets passed.
- `npm run build`: full asset processing and production build passed after
  hierarchy-preservation correction. Later source refinements also pass Vite.
- `npm test`: 147 passed, including success-target proximity.
- `npm run lint`: passed.
- `check-afternoon-production-art-browser.js`: 29 checks, 0 page exceptions;
  binary fetches for all 14 assets and hierarchy names for 3 characters verified.
- `check-afternoon-game-ui-browser.js`: 118 actual-WASD checks passed after the
  post-boat meeting-point repair, 0 page exceptions; fast route 121.498 seconds,
  skipping most reading. This does not accept the normal 3–5 minute target.
- Four-angle previews inspected for Xiaoman, grandfather, player, bench, boat,
  map/ribbon and kite tree. Browser screenshots collected at home, bench, flower
  bed, creek, kite slope, ridge and return. Fixture teleports are explicitly
  separate from the actual-WASD full route.
- Local ignored evidence: `output/playwright/afternoon-production-art.json` and
  `production-*.png`, source previews `output/*-production.png`.

The generated assets add no dependency. Existing modified/untracked work remains
intact. No publication or GitHub deployment was performed in this batch.

## Still required for the original goal

Wind/line/bell/map continuous actions, hands contacting props, boat/wheel/bridge
causality, three-person ending, normal/slow pacing, music phrase listening,
rendering polish, keyboard/recovery checks, supported-browser and device
performance evidence, and the final shareable delivery. These remain on the
active matrix; green model-load checks do not close them.
