# -*- coding: utf-8 -*-
"""
把 gallery/SVG/第9讲/*.svg 转成矢量 PDF，供 XeLaTeX 直接 includegraphics 使用。
做法：为每张 SVG 生成一个 @page 尺寸=viewBox 尺寸 的 HTML 包装页，
      再用本机 Chrome 无头模式 --print-to-pdf 输出矢量 PDF（文字保真，含中文字体）。
"""
import os
import re
import subprocess
import sys
from pathlib import Path

# 路径相对本脚本解析：<repo>/lectures/第9讲_合成控制法/latex
LATEX = Path(__file__).resolve().parent
ROOT = LATEX.parents[2]
SVG_DIR = str(ROOT / "gallery" / "SVG" / "第9讲")
OUT_DIR = str(LATEX / "figs")
TMP_DIR = str(LATEX / "_tmp")


def find_chrome():
    cands = [os.environ.get("CHROME"),
             r"C:\Program Files\Google\Chrome\Application\chrome.exe",
             r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
             "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
             "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
    for c in cands:
        if c and os.path.exists(c):
            return c
    raise SystemExit("找不到 Chrome，请设置环境变量 CHROME 指向 chrome 可执行文件")


CHROME = find_chrome()

os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(TMP_DIR, exist_ok=True)


def build_one(name):
    src = os.path.join(SVG_DIR, name + ".svg")
    with open(src, "r", encoding="utf-8") as f:
        svg = f.read()
    m = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg)
    if not m:
        print("!! no viewBox:", name)
        return False
    w, h = float(m.group(1)), float(m.group(2))
    # 去掉最外层 width/height，交给 CSS 控制
    svg = re.sub(r'(<svg\b[^>]*?)\swidth="[\d.]+"', r"\1", svg, count=1)
    svg = re.sub(r'(<svg\b[^>]*?)\sheight="[\d.]+"', r"\1", svg, count=1)

    html = f"""<!doctype html>
<html><head><meta charset="utf-8"><style>
  @page {{ size: {w / 96.0:.6f}in {h / 96.0:.6f}in; margin: 0; }}
  html, body {{ margin:0; padding:0; }}
  svg {{ display:block; width:{w}px; height:{h}px; }}
</style></head><body>{svg}</body></html>
"""
    tmp_html = os.path.join(TMP_DIR, name + ".html")
    with open(tmp_html, "w", encoding="utf-8") as f:
        f.write(html)
    out_pdf = os.path.join(OUT_DIR, name + ".pdf")
    if os.path.exists(out_pdf):
        os.remove(out_pdf)
    cmd = [
        CHROME, "--headless=new", "--disable-gpu", "--no-sandbox",
        "--no-pdf-header-footer", "--run-all-compositor-stages-before-draw",
        "--virtual-time-budget=4000",
        f"--print-to-pdf={out_pdf}",
        "file:///" + tmp_html.replace("\\", "/"),
    ]
    r = subprocess.run(cmd, capture_output=True)
    ok = os.path.exists(out_pdf) and os.path.getsize(out_pdf) > 800
    print(("OK  " if ok else "FAIL") + f"  {name}.pdf  ({w:g}x{h:g}px)"
          + ("" if ok else "  " + r.stderr.decode("utf-8", "ignore")[-300:]))
    return ok


if __name__ == "__main__":
    names = ["9-%d" % i for i in range(1, 9)]
    bad = [n for n in names if not build_one(n)]
    print("DONE, failed:", bad if bad else "none")
    sys.exit(1 if bad else 0)
