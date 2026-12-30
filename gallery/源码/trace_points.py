"""Trace visible blue marker centers from the original lecture plots.

Overlapping markers may merge. Output is an illustration layer, not raw data.
"""
from pathlib import Path
import json

import numpy as np
from PIL import Image, ImageFilter

here = Path(__file__).resolve().parent
originals = here.parent / "讲义原图" / "第2讲"


def trace(filename, bounds, calibration, skip=None):
    rgb = np.array(Image.open(originals / filename).convert("RGB")).astype(int)
    red, green, blue = rgb.transpose(2, 0, 1)
    blue_strength = np.clip(np.minimum(blue - red, 2 * (blue - green)), 0, 255)
    x0, y0, x1, y1 = bounds
    mask = np.zeros(blue_strength.shape, dtype=bool)
    mask[y0:y1, x0:x1] = True
    if skip:
        x0, y0, x1, y1 = skip
        mask[y0:y1, x0:x1] = False
    raster = Image.fromarray(np.where(mask, blue_strength, 0).astype(np.uint8))
    score = np.asarray(raster.filter(ImageFilter.GaussianBlur(1.05)))
    peaks = np.asarray(Image.fromarray(score).filter(ImageFilter.MaxFilter(5)))
    rows, cols = np.where((score == peaks) & (score >= 22) & mask)
    pts = sorted(zip(rows, cols), key=lambda rc: (-int(score[rc]), rc))
    accepted = []
    for row, col in pts:
        if any((row - y)**2 + (col - x)**2 <= 9 for y, x in accepted):
            continue
        accepted.append((row, col))
    origin_x, origin_y, unit_x, unit_y = calibration
    return [[round(float((x - origin_x)/unit_x), 3),
             round(float((origin_y - y)/unit_y), 3)] for y, x in accepted]


ceo = trace("ceosal1_scatter.png", (105, 17, 603, 341), (108, 340, 8.65, .02114))
wage = trace("wage_educ_lin_vs_log.png", (83, 21, 601, 332),
             (89, 335, 28.04, 19.83), skip=(83, 25, 366, 76))
output = f"export default {json.dumps({'ceo': ceo, 'wage': wage}, separators=(',', ':'))};\n"
(here / "traced-data.mjs").write_text(output, encoding="utf-8")
print(f"Traced {len(ceo)} CEO markers and {len(wage)} wage markers.")

