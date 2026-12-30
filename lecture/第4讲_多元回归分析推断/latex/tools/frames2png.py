# frames2png.py
# 用法：python frames2png.py [--width 1600] [--colors 128] [--jobs 8]
# 作用：把 figs/anim_*/frame_*.svg 批量转成「同调色板」的索引 PNG 逐帧序列，
#       并顺带生成 GIF 兜底文件。同调色板可避免逐帧抖动闪烁。
# 依赖：Inkscape（SVG 渲染后端）+ Pillow（量化与 GIF 合成）。

import argparse
import glob
import io
import os
import shutil
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor

from PIL import Image

INK_CANDIDATES = [
    r"G:\Inkscape\app\bin\inkscape.com",
    r"C:\Program Files\Inkscape\bin\inkscape.com",
]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # 4/latex
FIGS = os.path.join(ROOT, "figs")
RAW = os.path.join(ROOT, "tools", "_raw")


def find_inkscape():
    env = os.environ.get("INKSCAPE")
    if env and os.path.exists(env):
        return env
    for c in INK_CANDIDATES:
        if os.path.exists(c):
            return c
    found = shutil.which("inkscape.com") or shutil.which("inkscape")
    if found:
        return found
    raise SystemExit("找不到 Inkscape，可用环境变量 INKSCAPE 指定 inkscape.com 路径")


INK = find_inkscape()


def export_raw(args):
    svg, png, width = args
    subprocess.run(
        [INK, "--export-type=png", f"--export-width={width}",
         f"--export-filename={png}", svg],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    return png


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--width", type=int, default=1600)
    ap.add_argument("--colors", type=int, default=128)
    ap.add_argument("--jobs", type=int, default=8)
    ap.add_argument("--fps", type=float, default=6.0, help="GIF 帧率，需与 LaTeX animate 参数一致")
    args = ap.parse_args()

    groups = sorted(glob.glob(os.path.join(FIGS, "anim_*")))
    if not groups:
        raise SystemExit("没有找到 figs/anim_* 目录，请先跑 gen_anim_frames.mjs")

    for group in groups:
        tag = os.path.basename(group)
        svgs = sorted(glob.glob(os.path.join(group, "frame_*.svg")))
        if not svgs:
            continue
        raw_dir = os.path.join(RAW, tag)
        os.makedirs(raw_dir, exist_ok=True)

        jobs = [(s, os.path.join(raw_dir, os.path.basename(s)[:-4] + ".png"), args.width) for s in svgs]
        with ProcessPoolExecutor(max_workers=args.jobs) as ex:
            list(ex.map(export_raw, jobs))

        # 用首/中/尾三帧拼一张样张，取一张「全局调色板」，所有帧共用，避免播放时闪色
        sample_idx = sorted({0, len(svgs) // 2, len(svgs) - 1})
        samples = [Image.open(os.path.join(raw_dir, os.path.basename(svgs[i])[:-4] + ".png")).convert("RGB")
                   for i in sample_idx]
        w = max(im.width for im in samples)
        pooled = Image.new("RGB", (w, sum(im.height for im in samples)), "white")
        y = 0
        for im in samples:
            pooled.paste(im, (0, y))
            y += im.height
        palette = pooled.quantize(colors=args.colors, method=Image.MEDIANCUT)

        frames = []
        for s in svgs:
            raw_png = os.path.join(raw_dir, os.path.basename(s)[:-4] + ".png")
            im = Image.open(raw_png).convert("RGB")
            q = im.quantize(palette=palette, dither=Image.FLOYDSTEINBERG)
            out = os.path.join(group, os.path.basename(s)[:-4] + ".png")
            q.save(out, optimize=True)
            frames.append(q)

        gif = os.path.join(FIGS, tag + ".gif")
        frames[0].save(
            gif, save_all=True, append_images=frames[1:],
            duration=round(1000.0 / args.fps), loop=0, optimize=True, disposal=2,
        )
        total = sum(os.path.getsize(os.path.join(group, os.path.basename(s)[:-4] + ".png")) for s in svgs)
        print(f"{tag}: {len(svgs)} frames, {total // 1024} KB, gif {os.path.getsize(gif) // 1024} KB")

    shutil.rmtree(RAW, ignore_errors=True)
    print("done")


if __name__ == "__main__":
    main()
