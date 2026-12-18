"""Convert the supplied autumn sheet and seamless tiles. Requires Pillow and NumPy."""
import sys
from pathlib import Path
from shutil import copyfile

import numpy as np
from PIL import Image

source = Path(sys.argv[1])
out = Path(__file__).resolve().parents[1] / 'assets/source/textures'
sheet = Image.open(source / 'ghibli_foliage_clusters_distinct_sheet_1797574254744.jpg').convert('RGB')
assert sheet.size == (1344, 756)
for name, left, right in [('olive', 0, 475), ('amber', 475, 867), ('rust', 867, 1344)]:
    rgb = np.array(sheet.crop((left, 0, right, sheet.height)), dtype=np.float32)
    r, g, b = rgb.transpose(2, 0, 1)
    # Olive pigment is yellow-green. The screen has much more green than red.
    alpha = np.clip((103 - (g - r)) / 65, 0, 1)
    g[:] = np.minimum(g, r + 17)
    card = Image.fromarray(np.dstack((rgb, alpha * 255)).astype('uint8'))
    x, y, u, v = card.getbbox()
    card = card.crop((x - 3, y - 3, u + 3, v + 3))
    print(name, card.size)
    card.save(out / f'slice-{name}.png')

copyfile(source / 'ghibli_stone_masonry_texture_1797574310349.jpg', out / 'slice-masonry.jpg')
copyfile(source / 'ghibli_warm_wooden_planks_texture_1797574230787.jpg', out / 'slice-planks.jpg')
