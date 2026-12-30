# -*- coding: utf-8 -*-
"""把第 4 讲的 SVG 讲义图批量转成矢量 PDF（供 XeLaTeX 直接 \includegraphics）。

思路：Chrome 无头模式 print-to-pdf，@page 尺寸精确对齐 SVG 的 viewBox，
      这样得到的是纯矢量 PDF（文字仍为可选中文字），不是位图截屏。
"""
import os, re, subprocess, sys, tempfile, shutil

# 路径相对本脚本解析：<repo>/lectures/第4讲_多元回归分析推断/latex/tools
HERE = os.path.dirname(os.path.abspath(__file__))
LATEX = os.path.dirname(HERE)
REPO = os.path.dirname(os.path.dirname(LATEX))
SRC_DIR = os.environ.get("GALLERY_SVG") or os.path.join(REPO, "gallery", "SVG", "第4讲")
OUT_DIR = os.path.join(LATEX, "figs")
IDS = [f"4-{i}" for i in range(1, 12)]


def find_chrome():
    env = os.environ.get("CHROME")
    if env and os.path.exists(env):
        return env
    for c in (r"C:\Program Files\Google\Chrome\Application\chrome.exe",
              r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
              "/usr/bin/google-chrome", "/usr/bin/chromium"):
        if os.path.exists(c):
            return c
    found = shutil.which("chrome") or shutil.which("google-chrome") or shutil.which("chromium")
    if found:
        return found
    raise SystemExit("找不到 Chrome，可用环境变量 CHROME 指定 chrome 路径")


CHROME = find_chrome()


def svg_size(path):
    head = open(path, "r", encoding="utf-8", errors="replace").read(4000)
    m = re.search(r'viewBox="([\d\.\-+eE]+)[ ,]+([\d\.\-+eE]+)[ ,]+([\d\.\-+eE]+)[ ,]+([\d\.\-+eE]+)"', head)
    if m:
        w, h = float(m.group(3)), float(m.group(4))
        return w, h
    m = re.search(r'width="([\d\.]+)[a-z]*"\s+height="([\d\.]+)', head)
    if m:
        return float(m.group(1)), float(m.group(2))
    raise RuntimeError("cannot read size: " + path)


def convert(svg, out_pdf):
    w, h = svg_size(svg)
    tmpdir = tempfile.mkdtemp(prefix="svg2pdf_")
    # 用 <img> 包一层：@page 尺寸与 SVG 视口完全一致，杜绝 Chrome 自动缩放/加白边
    wrap = os.path.join(tmpdir, "wrap.html")
    name = os.path.basename(svg)
    shutil.copy(svg, os.path.join(tmpdir, name))
    with open(wrap, "w", encoding="utf-8") as f:
        f.write(
            "<!DOCTYPE html><html><head><meta charset='utf-8'>"
            f"<style>@page{{size:{w}px {h}px;margin:0}}"
            f"html,body{{margin:0;padding:0}}img{{display:block;width:{w}px;height:{h}px}}</style>"
            f"</head><body><img src='{name}'></body></html>"
        )
    args = [
        CHROME, "--headless=new", "--disable-gpu", "--no-sandbox",
        "--hide-scrollbars", "--force-device-scale-factor=2",
        "--no-pdf-header-footer", "--virtual-time-budget=6000",
        f"--print-to-pdf={out_pdf}", "file:///" + wrap.replace("\\", "/"),
    ]
    r = subprocess.run(args, capture_output=True, text=True, timeout=120)
    ok = os.path.exists(out_pdf) and os.path.getsize(out_pdf) > 2000
    shutil.rmtree(tmpdir, ignore_errors=True)
    return ok, (w, h), r.stdout.strip()[-200:] + r.stderr.strip()[-200:]


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for i in IDS:
        svg = os.path.join(SRC_DIR, i + ".svg")
        out = os.path.join(OUT_DIR, i + ".pdf")
        if not os.path.exists(svg):
            print(f"[MISS] {svg}")
            continue
        ok, size, msg = convert(svg, out)
        print(f"[{'OK ' if ok else 'FAIL'}] {i}  viewBox={size[0]:.0f}x{size[1]:.0f}  "
              f"{os.path.getsize(out) if ok else 0} bytes  {'' if ok else msg}")


if __name__ == "__main__":
    main()
