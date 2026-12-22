# Afternoon slice project art · 2026-12-17

The project owner supplied the map and three Xiaoman poses for this branch and
requested keying, conversion, inclusion in the playable slice and push to origin.
Source batch c72e4c89-12d6-442a-a8c4-d93a858f4ce9. Original filenames are in
the asset manifest. Run python scripts/key-afternoon.py ORIGINAL_DIRECTORY
to reproduce the PNGs. The runtime pipeline encodes them at WebP quality 96.
The release pose was supplied on 2026-12-18 in the same batch. To process
only one pose pass its JPEG path in place of ORIGINAL_DIRECTORY.
On 2026-12-18 the owner supplied a full crouching, upward-looking pose
from the same batch to replace the cropped portrait for shot 3.

The same batch includes the owner-supplied autumn foliage sheet, masonry and
planks for this slice and its feature branch on origin. Run
`python scripts/key-environment.py ORIGINAL_DIRECTORY` to separate and
despill the three cards and copy the two seamless JPEGs.

On 2026-12-19 the owner supplied the hop, reach and pause poses from that
batch for Act II, including processing and push to the feature branch.
Pass each JPEG path to the same script. The manifest records the filenames.

The same 2026-12-19 instructions cover the tiptoe and farewell wave poses
from this batch for Act III. Rebuild each from its single JPEG path.

On 2026-12-20 the project supplied pose C (holding the paper boat) from
this batch for keying, inclusion in Act I and push to the benchmark branch.
Rebuild by passing its single JPEG path to scripts/key-afternoon.py.

The 2026-12-20 V2 request covers the same batch's standing beckon pose C,
keyed from its single JPEG for the three-act slice and its feature branch.

On 2026-12-20 the project supplied the creek background, four Xiaoman
keyframes and boat from this batch for the golden-slice feature branch
including processing and push to origin. The same instructions cover the
additional empty-handed reach (3.5) supplied that day. Rebuild the seven public masters
with `python scripts/key-golden.py ORIGINAL_DIRECTORY` (WebP quality 96).
The asset build publishes byte-identical hashed copies for manifest loading.

The 2026-12-20 five-shot request authorizes the same processing and push
to the three-act branch for four new backgrounds and four additional
poses from that batch. Rebuild just those eight with
`python scripts/key-golden.py ORIGINAL_DIRECTORY planet bridge porch desk cradle beckon tiptoe wave`.

On 2026-12-21 the owner supplied the sluice board and waterfall from that
batch for processing and push to the art/music feature branch. Rebuild with
`python scripts/key-golden.py ORIGINAL_DIRECTORY gate falls` (WebP quality 96).

This records project instructions only. Individual artist, generation terms
and wider commercial redistribution rights were not supplied. Verify these
before public release or reuse outside this project.
