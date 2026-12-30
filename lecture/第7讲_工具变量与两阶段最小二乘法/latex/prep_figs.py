# -*- coding: utf-8 -*-
"""第 7 讲插图准备：把 SVG/第7讲/*.svg 用 Chrome 无头渲染成矢量 PDF（并留 PNG 备份）。
产物全部落在 7/latex/figs/ 下。"""
import os, re, glob, shutil, subprocess
from pathlib import Path

# 路径相对本脚本解析：<repo>/lectures/第7讲_工具变量与两阶段最小二乘法/latex
LATEX = Path(__file__).resolve().parent
ROOT = LATEX.parents[2]
SVG_DIR = str(ROOT / "gallery" / "SVG" / "第7讲")
OUT = str(LATEX / "figs")
TMP = str(LATEX / "build" / "figtmp")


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

os.makedirs(OUT, exist_ok=True)
os.makedirs(TMP, exist_ok=True)

def svg_size(p):
    head = open(p, encoding="utf-8", errors="ignore").read(800)
    m = re.search(r'viewBox="([\d\.\-]+)\s+([\d\.\-]+)\s+([\d\.\-]+)\s+([\d\.\-]+)"', head)
    return float(m.group(3)), float(m.group(4))

def render_pdf(f, name):
    w, h = svg_size(f)
    svg = open(f, encoding="utf-8").read()
    scale = 2.0
    W, H = w * scale, h * scale
    html = ("<!DOCTYPE html><html><head><meta charset='utf-8'><style>"
            f"@page{{size:{W}px {H}px;margin:0}}html,body{{margin:0;padding:0;width:{W}px;height:{H}px;overflow:hidden}}"
            f"svg{{display:block;width:{W}px;height:{H}px}}</style></head><body>{svg}</body></html>")
    hp = os.path.join(TMP, name + ".html")
    open(hp, "w", encoding="utf-8").write(html)
    op = os.path.join(OUT, name + ".pdf")
    cmd = [CHROME, "--headless=new", "--disable-gpu", "--no-sandbox",
           "--no-pdf-header-footer", "--run-all-compositor-stages-before-draw",
           "--virtual-time-budget=4000",
           f"--print-to-pdf={op}", "file:///" + hp.replace("\\", "/")]
    subprocess.run(cmd, capture_output=True, text=True)
    return os.path.exists(op), w, h

def render_png(f, name):
    w, h = svg_size(f)
    out = os.path.join(OUT, name + ".png")
    cmd = [CHROME, "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
           "--force-device-scale-factor=3", f"--window-size={int(w)},{int(h)}",
           "--default-background-color=FFFFFFFF", f"--screenshot={out}",
           "file:///" + f.replace("\\", "/")]
    subprocess.run(cmd, capture_output=True, text=True)
    return os.path.exists(out)

for f in sorted(glob.glob(os.path.join(SVG_DIR, "*.svg")),
                key=lambda p: int(re.search(r"(\d+)", os.path.basename(p)).group(1))):
    name = os.path.splitext(os.path.basename(f))[0]
    okp, w, h = render_pdf(f, name)
    okg = render_png(f, name)
    print(f"{name:6s} {w:.0f}x{h:.0f}  pdf={'OK' if okp else 'FAIL'}  png={'OK' if okg else 'FAIL'}")

# 原课件旧图（7-1 已被矢量图替换，这里只做备份保留）
src_png = str(ROOT / "gallery" / "讲义原图" / "第7讲" / "iv_causal_chain.png")
if os.path.exists(src_png):
    shutil.copy2(src_png, os.path.join(OUT, "iv_causal_chain.png"))
    print("copied iv_causal_chain.png (legacy)")

print("\n== figs ==")
for x in sorted(os.listdir(OUT)):
    print(f"  {x:24s} {os.path.getsize(os.path.join(OUT, x))}")
