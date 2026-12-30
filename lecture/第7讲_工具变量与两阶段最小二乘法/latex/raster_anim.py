# -*- coding: utf-8 -*-
"""
raster_anim.py —— 把 gen_anim.mjs 导出的逐帧 SVG 栅格化成 animate 宏包要的 PNG 帧序列。

流程（每帧）：Inkscape 直接渲染成 1500px 宽的 PNG → Pillow 读入内存后量化到 64 色
（图是平色线稿，肉眼无差，体积约降到 1/4）→ 原地覆盖写回，按 animate 约定命名
为 f0.png … f{ N-1 }.png。

刻意「不删任何文件」：只做覆盖写，避免触发沙箱的批量删除拦截。
输出：<BASE>/7/latex/figs/anim_<id>/f0.png …

用法：python raster_anim.py            # 全部
      python raster_anim.py 7-5        # 只做某一项
"""
import io
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed

from PIL import Image

# 路径相对本脚本解析：<repo>/lectures/第7讲_工具变量与两阶段最小二乘法/latex
LATEX = os.path.dirname(os.path.abspath(__file__))
ANIM = os.path.join(LATEX, "anim")
FIGS = os.path.join(LATEX, "figs")

INK_CANDIDATES = [
    r"G:\Inkscape\app\bin\inkscape.com",
    r"C:\Program Files\Inkscape\bin\inkscape.com",
    r"C:\Program Files\Inkscape\inkscape.com",
]
WIDTH = 1500          # 导出像素宽；图在正文中约 16.5cm 宽，合 ~230 dpi
COLORS = 64           # 调色板颜色数
JOBS = 6              # Inkscape 并发数


def find_inkscape():
    env = os.environ.get("INKSCAPE")
    if env and os.path.exists(env):
        return env
    for p in INK_CANDIDATES:
        if os.path.exists(p):
            return p
    sys.exit("[错误] 找不到 Inkscape，可用环境变量 INKSCAPE 指定")


def convert_one(ink, svg, index, out_dir):
    """渲染单帧 → 量化 → 覆盖写 f{index}.png。返回 (svg, index, ok, size, note)。"""
    dst = os.path.join(out_dir, "f%d.png" % index)
    args = [ink, "--export-type=png", "--export-background=#ffffff",
            "--export-background-opacity=1", "-w", str(WIDTH),
            "--export-filename=" + dst, svg]
    try:
        r = subprocess.run(args, capture_output=True, text=True, timeout=600)
        if not (os.path.exists(dst) and os.path.getsize(dst) > 500):
            note = (r.stderr or r.stdout or "").strip().splitlines()
            return svg, index, False, 0, note[-1][:140] if note else "rc=%d" % r.returncode
        with open(dst, "rb") as fh:
            blob = fh.read()
        im = Image.open(io.BytesIO(blob)).convert("RGB")
        q = im.quantize(colors=COLORS, method=Image.MEDIANCUT, dither=Image.NONE)
        q.save(dst, optimize=True)
        return svg, index, True, os.path.getsize(dst), ""
    except Exception as e:  # noqa: BLE001
        return svg, index, False, 0, str(e)[:140]


def main():
    ink = find_inkscape()
    only = sys.argv[1] if len(sys.argv) > 1 else None
    r = subprocess.run([ink, "--version"], capture_output=True, text=True, timeout=180)
    ver = (r.stdout or r.stderr or "").strip().splitlines()
    print("Inkscape：", ver[0] if ver else "?", flush=True)

    total_ok = total_fail = 0
    grand = 0
    for item in sorted(os.listdir(ANIM)):
        if only and item != only:
            continue
        src = os.path.join(ANIM, item)
        if not os.path.isdir(src):
            continue
        files = sorted(f for f in os.listdir(src) if f.endswith(".svg"))
        out_dir = os.path.join(FIGS, "anim_" + item)
        os.makedirs(out_dir, exist_ok=True)
        print("\n=== %s ： %d 帧 → %s ===" % (item, len(files), out_dir), flush=True)
        ok_n = fail_n = got = 0
        with ThreadPoolExecutor(max_workers=JOBS) as pool:
            futs = {pool.submit(convert_one, ink, os.path.join(src, f), i, out_dir): f
                    for i, f in enumerate(files)}
            done = 0
            for fut in as_completed(futs):
                svg, index, ok, size, note = fut.result()
                done += 1
                if ok:
                    ok_n += 1
                    got += size
                else:
                    fail_n += 1
                    print("  FAIL f%d：%s" % (index, note), flush=True)
                if done % 5 == 0 or done == len(files):
                    print("  %d/%d" % (done, len(files)), flush=True)
        print("  成功 %d，失败 %d，合计 %.1f KB" % (ok_n, fail_n, got / 1024.0), flush=True)
        total_ok += ok_n
        total_fail += fail_n
        grand += got

    print("\n全部完成：成功 %d 帧，失败 %d 帧，合计 %.2f MB" % (total_ok, total_fail, grand / 1024.0 / 1024.0))
    print("帧目录：", FIGS)


if __name__ == "__main__":
    main()
