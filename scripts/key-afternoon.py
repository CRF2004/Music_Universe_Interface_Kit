"""python scripts/key-afternoon.py ORIGINAL_DIRECTORY  (Pillow, numpy)"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageFilter

source = Path(sys.argv[1])
dest = Path("assets/source/textures")
dest.mkdir(exist_ok=True)

poses = [
    ("hold", "xiaoman_crouching_paper_boat_sprite_1797755493793.jpg"),
    ("crouch", "xiaoman_crouching_sprite_1797571660026.jpg"),
    ("portrait", "xiaoman_crouching_looking_up_sprite_1797646485786.jpg"),
    ("release", "xiaoman_releasing_paper_boat_sprite_1797588854300.jpg"),
]
crossing = [
    ("hop", "xiaoman_hop_sprite_green_1797680847975.jpg"),
    ("reach", "xiaoman_puffed_cheeks_reaching_sprite_1797680922455.jpg"),
    ("pause", "xiaoman_standing_looking_back_v2_1797680968467.jpg"),
]
if source.is_file():
    poses += crossing
    poses += [
        ("beckon", "xiaoman_sprite_beckon_ghibli_1797764119893.jpg"),
        ("tiptoe", "xiaoman_tiptoe_windchime_sprite_1797743145087.jpg"),
        ("wave", "xiaoman_farewell_wave_sprite_1797743281652.jpg"),
    ]
    poses = [(name, original) for name, original in poses if source.name == original]
    if not poses:
        sys.exit("Unknown Xiaoman sprite filename")

for name, original in poses:
    path = source if source.is_file() else source / original
    rgb = np.asarray(Image.open(path).convert("RGB"), dtype=float)
    r, g, b = rgb.transpose(2, 0, 1)
    spill = g - np.maximum(r, b)
    # JPEG chroma smearing extends beyond the matte. Neutralize it on both sides.
    alpha = np.clip((199 - spill) / 175, 0, 1)
    matte = Image.fromarray(np.uint8(alpha * 255)).filter(ImageFilter.GaussianBlur(.58))
    g[:] = np.minimum(g, .72 * r + .28 * b + 5)
    cutout = Image.fromarray(np.uint8(rgb))
    cutout.putalpha(matte)
    if name in ("hold", "beckon"):
        # Drop isolated JPEG speckles before measuring the actual sole row.
        solid = matte.filter(ImageFilter.MedianFilter(5)).point(lambda a: 255 if a > 96 else 0)
        bounds = solid.getbbox()
        assert bounds
        cutout = cutout.crop(bounds)
        assert cutout.getchannel("A").crop((0, cutout.height-1, cutout.width, cutout.height)).getextrema()[1] > 128
    else:
        cutout = cutout.crop(matte.getbbox())
    print(name, cutout.size)
    cutout.save(dest / f"slice-{name}.png", optimize=True)

if source.is_dir():
    Image.open(source / "childhood_paper_map_texture_1797566377730.jpg").save(
        dest / "slice-map.png")
