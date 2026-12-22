"""python scripts/key-golden.py ORIGINAL_DIRECTORY (Pillow, numpy)"""
from pathlib import Path
import sys

import numpy as np
from PIL import Image, ImageFilter

originals = {
    "gate": "japanese_wooden_sluice_gate_board_1797868291169.jpg",
    "falls": "ghibli_creek_sluice_waterfall_sprite_1797868294016.jpg",
    "planet": "twilight_music_planet_ghibli_v2_1797833482521.jpg",
    "bridge": "act1_creek_sluice_bridge_bg_1797833485926.jpg",
    "porch": "act3_summer_night_veranda_1797833567401.jpg",
    "desk": "epilogue_twilight_study_desk_window_1797833611935.jpg",
    "cradle": "xiaoman_crouching_paper_boat_sprite_1797755493793.jpg",
    "beckon": "xiaoman_sprite_beckon_ghibli_1797764119893.jpg",
    "tiptoe": "xiaoman_tiptoe_windchime_sprite_1797743145087.jpg",
    "wave": "xiaoman_farewell_wave_sprite_1797743281652.jpg",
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


def water(image):
    # Recover straight colour from black-backed washes. Keep the brightest
    # channel's hue and suppress JPEG noise in the clear margins.
    rgb = np.array(image, dtype=np.float32)
    peak = rgb.max(axis=2)
    alpha = np.clip((peak - 9) / 225, 0, 1)
    rgb /= np.maximum(.14, peak / 240)[:, :, None]
    cut = Image.fromarray(np.uint8(np.clip(rgb, 0, 255)))
    matte = Image.fromarray(np.uint8(255 * alpha)).filter(ImageFilter.GaussianBlur(.7))
    cut.putalpha(matte)
    return cut.crop(matte.point(lambda a: 255 if a > 30 else 0).getbbox())


for name, filename in originals.items():
    if len(sys.argv) > 2 and name not in sys.argv[2:]:
        continue
    image = Image.open(Path(sys.argv[1]) / filename).convert("RGB")
    if name not in {"creek", "planet", "bridge", "porch", "desk"}:
        image = water(image) if name == "falls" else key(image)
        image.thumbnail((800, 800), Image.Resampling.LANCZOS)
    print(name, image.size)
    image.save(target / f"{name}.webp", quality=96, method=6)
