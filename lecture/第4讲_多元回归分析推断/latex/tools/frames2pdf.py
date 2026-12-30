# frames2pdf.py
# 用法：python frames2pdf.py [--jobs 8]
# 作用：把 figs/anim_*/frame_*.svg 批量导出为矢量 PDF 逐帧序列（Inkscape 后端，并行）。
#       矢量帧与讲义其余插图同源，缩放不糊；体积不做限制。

import glob
import os
import shutil
import subprocess
import time
from concurrent.futures import ProcessPoolExecutor

INK_CANDIDATES = [
    r"G:\Inkscape\app\bin\inkscape.com",
    r"C:\Program Files\Inkscape\bin\inkscape.com",
]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIGS = os.path.join(ROOT, "figs")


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


def convert(svg):
    out = os.path.join(os.path.dirname(svg), os.path.basename(svg)[:-4] + ".pdf")
    last = None
    # Inkscape 高并发时偶发崩进程（0xC0000409），退避重试即可
    for attempt in range(4):
        try:
            subprocess.run(
                [INK, "--export-type=pdf", f"--export-filename={out}", svg],
                check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
            if os.path.getsize(out) > 1024:
                return out
            last = RuntimeError(f"{out} 输出过小")
        except subprocess.CalledProcessError as e:
            last = e
        time.sleep(0.6 * (attempt + 1))
    raise SystemExit(f"转换失败：{svg} -> {last}")


def main():
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("--jobs", type=int, default=8)
    args = ap.parse_args()

    svgs = sorted(glob.glob(os.path.join(FIGS, "anim_*", "frame_*.svg")))
    if not svgs:
        raise SystemExit("没有找到 figs/anim_*/frame_*.svg")
    with ProcessPoolExecutor(max_workers=args.jobs) as ex:
        outs = list(ex.map(convert, svgs))
    total = sum(os.path.getsize(o) for o in outs)
    print(f"{len(outs)} 帧 PDF，合计 {total // 1024} KB")


if __name__ == "__main__":
    main()
