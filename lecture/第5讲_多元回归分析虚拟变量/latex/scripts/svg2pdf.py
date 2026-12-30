# -*- coding: utf-8 -*-
"""
把《gallery/SVG/第5讲》里的 5-*.svg 用 Chrome 无头打印管线转成矢量 PDF，
并复制 pics 下的两张 PNG，统一落到 5/latex/figs/。
写法参考 3/figures/src/wrap.py（同一套已实测可行的方案）。
"""
import os, re, subprocess, glob, shutil
from pathlib import Path

# 路径相对本脚本解析：<repo>/lectures/第5讲_多元回归分析虚拟变量/latex/scripts
HERE = Path(__file__).resolve().parent
LATEX = HERE.parent
ROOT = LATEX.parents[2]
SRC  = str(ROOT / "gallery" / "SVG" / "第5讲")
PICS = str(ROOT / "gallery" / "讲义原图" / "第5讲")
OUT  = str(LATEX / "figs")
TMP  = str(LATEX / "figs" / "_tmp")


def find_chrome():
    cands = [os.environ.get("CHROME"),
             r"C:\Program Files\Google\Chrome\Application\chrome.exe",
             r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
             "/usr/bin/google-chrome", "/usr/bin/chromium"]
    for c in cands:
        if c and os.path.exists(c):
            return c
    found = shutil.which("chrome") or shutil.which("google-chrome") or shutil.which("chromium")
    if found:
        return found
    raise SystemExit("找不到 Chrome，请设置环境变量 CHROME 指向 chrome 可执行文件")


CHROME = find_chrome()

os.makedirs(TMP, exist_ok=True)
os.makedirs(OUT, exist_ok=True)


def svg_size(p):
    head = open(p, encoding="utf-8").read(600)
    vb = re.search(r'viewBox="([\d\.\-]+)\s+([\d\.\-]+)\s+([\d\.\-]+)\s+([\d\.\-]+)"', head)
    return float(vb.group(3)), float(vb.group(4))


scale = 2.0
for f in sorted(glob.glob(os.path.join(SRC, "*.svg"))):
    name = os.path.splitext(os.path.basename(f))[0]
    w, h = svg_size(f)
    svg = open(f, encoding="utf-8").read()
    W, H = w * scale, h * scale
    html = (
        '<!DOCTYPE html><html><head><meta charset="utf-8">'
        f'<style>@page{{size:{W}px {H}px;margin:0}}'
        f'html,body{{margin:0;padding:0;width:{W}px;height:{H}px;overflow:hidden}}'
        f'svg{{display:block;width:{W}px;height:{H}px}}</style></head>'
        f'<body>{svg}</body></html>'
    )
    hp = os.path.join(TMP, name + ".html")
    open(hp, "w", encoding="utf-8").write(html)
    op = os.path.join(OUT, name + ".pdf")
    if os.path.exists(op):
        os.remove(op)
    cmd = [CHROME, "--headless=new", "--disable-gpu", "--no-sandbox",
           "--no-pdf-header-footer", "--run-all-compositor-stages-before-draw",
           "--virtual-time-budget=4000",
           f"--print-to-pdf={op}", "file:///" + hp.replace("\\", "/")]
    r = subprocess.run(cmd, capture_output=True, text=True)
    ok = os.path.exists(op)
    print(f"{name:6s} {w:.0f}x{h:.0f} -> " + (f"OK {os.path.getsize(op)}" if ok else "FAIL " + (r.stderr or "")[-200:]))

# 两张原课件实证 PNG 直接复制（矢量转换不适用）
for png in ["fig7_2_intercept_slope_shift.png", "fig7_3_lpm_participation.png"]:
    s = os.path.join(PICS, png)
    if os.path.exists(s):
        shutil.copy2(s, os.path.join(OUT, png))
        print("copied", png)
