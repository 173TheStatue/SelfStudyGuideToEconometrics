import os, re, subprocess, sys, json, glob, shutil, tempfile
from pathlib import Path

# 路径相对本脚本解析：<repo>/lectures/第3讲_多元回归分析估计/latex/figures/src
HERE = Path(__file__).resolve().parent
FIGS = HERE.parent
LATEX = FIGS.parent
ROOT = LATEX.parents[2]
SRC = str(ROOT / "gallery" / "SVG" / "第3讲")
OUT = str(FIGS)
TMP = str(FIGS / "_tmp")
CHROME = os.environ.get("CHROME") or shutil.which("chrome") or shutil.which("google-chrome") or r"C:/Program Files/Google/Chrome/Application/chrome.exe"
os.makedirs(TMP, exist_ok=True)

def svg_size(p):
    head = open(p, encoding="utf-8").read(600)
    vb = re.search(r'viewBox="([\d\.\-]+)\s+([\d\.\-]+)\s+([\d\.\-]+)\s+([\d\.\-]+)"', head)
    return (float(vb.group(3)), float(vb.group(4)))

for f in sorted(glob.glob(os.path.join(SRC, "*.svg"))):
    name = os.path.splitext(os.path.basename(f))[0]
    w, h = svg_size(f)
    svg = open(f, encoding="utf-8").read()
    scale = 2.0
    W, H = w*scale, h*scale
    html = f"""<!DOCTYPE html><html><head><meta charset="utf-8">
<style>@page{{size:{W}px {H}px;margin:0}}html,body{{margin:0;padding:0;width:{W}px;height:{H}px;overflow:hidden}}
svg{{display:block;width:{W}px;height:{H}px}}</style></head><body>{svg}</body></html>"""
    hp = os.path.join(TMP, name + ".html")
    open(hp, "w", encoding="utf-8").write(html)
    op = os.path.join(OUT, name + ".pdf")
    cmd = [CHROME, "--headless=new", "--disable-gpu", "--no-sandbox",
           "--no-pdf-header-footer", "--run-all-compositor-stages-before-draw",
           "--virtual-time-budget=3000",
           f"--print-to-pdf={op}", "file:///" + hp.replace("\\", "/")]
    r = subprocess.run(cmd, capture_output=True, text=True)
    ok = os.path.exists(op)
    print(f"{name:6s} {w:.0f}x{h:.0f} -> {'OK '+str(os.path.getsize(op)) if ok else 'FAIL'}", (r.stderr or "")[-200:] if not ok else "")
