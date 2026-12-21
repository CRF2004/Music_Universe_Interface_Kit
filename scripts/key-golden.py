"""python scripts/key-golden.py ORIGINAL_DIRECTORY (Pillow, numpy)"""
from pathlib import Path
import sys

import numpy as np
from PIL import Image, ImageFilter

originals = {
    "creek": "ghibli_twilight_creek_background_1797820672743.jpg",
    "reach": "xiaoman_keyframe1_sprite_1797820677878.jpg",
    "crouch": "xiaoman_keyframe2_crouch_v2_1797820778911.jpg",
    "leap": "xiaoman_keyframe3_leap_v2_1797820765739.jpg",
    "dip": "xiaoman_keyframe_3_5_reach_water_1797823507802.jpg",
    "scoop": "xiaoman_keyframe4_scoop_boat_1797820877114.jpg",
    "boat": "origami_paper_boat_sprite_1797820860423.jpg"
}
target = Path("public/assets/golden-slice")
target.mkdir(parents=True, exist_ok=True)


def key(image):
    rgb = np.array(image, dtype=np.float32)
    r, g, b = rgb.transpose(2, 0, 1)
    excess = g - np.maximum(r, b)
    alpha = np.clip((190 - excess) / 165, 0, 1)
    # Chroma subsampling leaks green into opaque ink as well as edge pixels.
    g[:] = np.minimum(g, .65 * r + .35 * b + 4)
    matte = Image.fromarray(np.uint8(255 * alpha)).filter(ImageFilter.GaussianBlur(.6))
    solid = matte.filter(ImageFilter.MedianFilter(5)).point(lambda a: 255 if a > 125 else 0)
    cut = Image.fromarray(np.uint8(rgb))
    cut.putalpha(matte)
    return cut.crop(solid.getbbox())


for name, filename in originals.items():
    if len(sys.argv) > 2 and name != sys.argv[2]:
        continue
    image = Image.open(Path(sys.argv[1]) / filename).convert("RGB")
    if name != "creek":
        image = key(image)
        image.thumbnail((800, 800), Image.Resampling.LANCZOS)
    print(name, image.size)
    image.save(target / f"{name}.webp", quality=96, method=6)
