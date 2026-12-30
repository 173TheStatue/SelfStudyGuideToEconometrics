# -*- coding: utf-8 -*-
"""第 6 讲插图/动画帧：SVG -> 矢量 PDF（Chrome 无头）并合并多页动画 PDF。

输入：
  latex/svg/<id>.svg                   9 张静态图
  latex/anim_frames/<id>/f00..f24.svg  3 组动画帧
输出：
  latex/figs/<id>.pdf                  静态矢量图
  latex/anim/<id>/f00..f24.pdf         单帧矢量 PDF（中间产物）
  latex/_anim/anim_<id>.pdf            25 页合并动画 PDF（供 animate 宏包）

用法：C:\\Python314\\python.exe prep_figs.py      （需要 PyMuPDF）
"""
import os
import re
import glob
import subprocess
from concurrent.futures import ThreadPoolExecutor

import fitz

LATEX = os.path.dirname(os.path.abspath(__file__))
SVG_DIR = os.path.join(LATEX, "svg")
FRAME_DIR = os.path.join(LATEX, "anim_frames")
FIG_DIR = os.path.join(LATEX, "figs")
ANIM_DIR = os.path.join(LATEX, "anim")
MERGE_DIR = os.path.join(LATEX, "_anim")
TMP = os.path.join(LATEX, "build", "figtmp")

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
ANIMATED = ["6-1", "6-3", "6-5"]

for d in (FIG_DIR, ANIM_DIR, MERGE_DIR, TMP):
    os.makedirs(d, exist_ok=True)


def svg_size(p):
    head = open(p, encoding="utf-8", errors="ignore").read(800)
    m = re.search(r'viewBox="([\d\.\-]+)\s+([\d\.\-]+)\s+([\d\.\-]+)\s+([\d\.\-]+)"', head)
    return float(m.group(3)), float(m.group(4))


def render_pdf(svg_path, pdf_path, tag):
    w, h = svg_size(svg_path)
    svg = open(svg_path, encoding="utf-8").read()
    scale = 2.0
    W, H = w * scale, h * scale
    html = ("<!DOCTYPE html><html><head><meta charset='utf-8'><style>"
            f"@page{{size:{W}px {H}px;margin:0}}"
            f"html,body{{margin:0;padding:0;width:{W}px;height:{H}px;overflow:hidden}}"
            f"svg{{display:block;width:{W}px;height:{H}px}}</style></head>"
            f"<body>{svg}</body></html>")
    hp = os.path.join(TMP, tag + ".html")
    open(hp, "w", encoding="utf-8").write(html)
    cmd = [CHROME, "--headless=new", "--disable-gpu", "--no-sandbox",
           "--no-pdf-header-footer", "--run-all-compositor-stages-before-draw",
           "--virtual-time-budget=3000",
           f"--print-to-pdf={pdf_path}", "file:///" + hp.replace("\\", "/")]
    subprocess.run(cmd, capture_output=True, text=True)
    return os.path.exists(pdf_path) and os.path.getsize(pdf_path) > 0


jobs = []

# 静态图
for f in sorted(glob.glob(os.path.join(SVG_DIR, "*.svg"))):
    name = os.path.splitext(os.path.basename(f))[0]
    jobs.append((f, os.path.join(FIG_DIR, name + ".pdf"), "fig_" + name))

# 动画帧
for aid in ANIMATED:
    outdir = os.path.join(ANIM_DIR, aid)
    os.makedirs(outdir, exist_ok=True)
    frames = sorted(glob.glob(os.path.join(FRAME_DIR, aid, "f*.svg")))
    for k, f in enumerate(frames):
        jobs.append((f, os.path.join(outdir, "f%02d.pdf" % k), "%s_f%02d" % (aid, k)))


def work(job):
    src, dst, tag = job
    ok = render_pdf(src, dst, tag)
    return tag, ok


with ThreadPoolExecutor(max_workers=4) as ex:
    results = list(ex.map(work, jobs))

bad = [t for t, ok in results if not ok]
print("rendered %d pdfs, failed %d" % (len(results), len(bad)))
if bad:
    print("FAIL:", bad)

# 合并动画帧为多页 PDF
for aid in ANIMATED:
    names = sorted(glob.glob(os.path.join(ANIM_DIR, aid, "f*.pdf")))
    out = fitz.open()
    for p in names:
        with fitz.open(p) as one:
            out.insert_pdf(one)
    dest = os.path.join(MERGE_DIR, "anim_%s.pdf" % aid)
    out.save(dest, garbage=4, deflate=True)
    out.close()
    single = sum(os.path.getsize(p) for p in names)
    print("[%s] %d frames  single=%.0f KB -> merged=%.0f KB" % (
        aid, len(names), single / 1024.0, os.path.getsize(dest) / 1024.0))

print("figs:")
for x in sorted(os.listdir(FIG_DIR)):
    print("  %-10s %7.1f KB" % (x, os.path.getsize(os.path.join(FIG_DIR, x)) / 1024.0))
