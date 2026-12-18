"""python scripts/key-afternoon.py ORIGINAL_DIRECTORY  (Pillow, numpy)"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageFilter

source = Path(sys.argv[1])
dest = Path("assets/source/textures")
dest.mkdir(exist_ok=True)

for name, original in [
    ("crouch", "xiaoman_crouching_sprite_1797571660026.jpg"),
    ("portrait", "xiaoman_closeup_sprite_final_1797571707439.jpg"),
]:
    rgb = np.asarray(Image.open(source / original).convert("RGB"), dtype=float)
    r, g, b = rgb.transpose(2, 0, 1)
    spill = g - np.maximum(r, b)
    # JPEG chroma smearing extends beyond the matte. Neutralize it on both sides.
    alpha = np.clip((199 - spill) / 175, 0, 1)
    matte = Image.fromarray(np.uint8(alpha * 255)).filter(ImageFilter.GaussianBlur(.58))
    g[:] = np.minimum(g, .72 * r + .28 * b + 5)
    cutout = Image.fromarray(np.uint8(rgb))
    cutout.putalpha(matte)
    cutout = cutout.crop(matte.getbbox())
    print(name, cutout.size)
    cutout.save(dest / f"slice-{name}.png", optimize=True)

Image.open(source / "childhood_paper_map_texture_1797566377730.jpg").save(
    dest / "slice-map.png")
