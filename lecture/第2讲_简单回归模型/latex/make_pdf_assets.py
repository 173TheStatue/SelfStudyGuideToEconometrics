# -*- coding: utf-8 -*-
"""把第 2 讲的 SVG 资产转成【矢量 PDF】，供 XeLaTeX 直接插入。
   - FIG-01..FIG-08       -> figs/FIG-0X.pdf（单页）
   - anim/ANIM-0X/*.svg   -> figs/anim/anim0X.pdf（多页，逐帧一页，供 animate 宏包）
   通道：Chrome headless --print-to-pdf（输出为矢量，文字可选中；已验证 750x360pt 单页）。
"""
import os, re, glob, subprocess, tempfile
from pathlib import Path
import pymupdf


def find_chrome():
    """Chrome 路径：环境变量 CHROME 优先，其次常见安装位置。"""
    cands = [os.environ.get("CHROME")]
    cands += [r"C:\Program Files\Google\Chrome\Application\chrome.exe",
              r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
              "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
              "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
    for c in cands:
        if c and Path(c).exists():
            return c
    raise SystemExit("找不到 Chrome，请设置环境变量 CHROME 指向 chrome 可执行文件")

CHROME = find_chrome()

# 路径相对本脚本解析：<repo>/lectures/第2讲_简单回归模型/latex
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
SVG2 = ROOT / "gallery" / "SVG" / "第2讲"
LATEX = HERE
FIGS = LATEX / "figs"
ANIM_PDF = FIGS / "anim"
TMP = LATEX / "_vectmp"
PROFILE = Path(tempfile.gettempdir()) / "chrome_pdf_profile"

for d in (FIGS, ANIM_PDF, TMP, Path(PROFILE)):
    d.mkdir(parents=True, exist_ok=True)

PAGE_CSS = ("@page{{size:{w}px {h}px;margin:0}}"
            "html,body{{margin:0;padding:0;background:#fff;line-height:0}}"
            "img{{display:block;vertical-align:top;width:{w}px;height:{h}px}}"
            "-webkit-print-color-adjust:exact;")


def svg_size(p):
    head = Path(p).read_text(encoding="utf-8")[:600]
    m = re.search(r'width="([\d.]+)"\s+height="([\d.]+)"', head)
    return int(float(m.group(1))), int(float(m.group(2)))


def print_pdf(html_text, pdf_path, tag):
    html = TMP / (tag + ".html")
    html.write_text(html_text, encoding="utf-8")
    cmd = [CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
           "--user-data-dir=" + PROFILE,
           "--print-to-pdf=" + str(pdf_path),
           html.as_uri()]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
    ok = os.path.exists(pdf_path)
    print("%-10s rc=%s  pdf=%s  %s" % (tag, r.returncode, os.path.getsize(pdf_path) if ok else "-",
                                       "" if ok else (r.stderr or "")[-160:]))
    return ok


# ---------- 1) 静态图 FIG-01..08 -> 单页矢量 PDF ----------
for n in range(1, 9):
    name = "FIG-%02d" % n
    svg = SVG2 / (name + ".svg")
    if not svg.exists():
        print("missing", svg); continue
    w, h = svg_size(svg)
    html = ("<!doctype html><html><head><meta charset='utf-8'><style>"
            + PAGE_CSS.format(w=w, h=h)
            + "</style></head><body>"
            + "<img src='%s'></body></html>" % svg.as_uri())
    print_pdf(html, FIGS / (name + ".pdf"), name)

# ---------- 2) 动画帧 -> 多页矢量 PDF ----------
for anim_dir in sorted((LATEX / "anim").glob("ANIM-*")):
    frames = sorted(anim_dir.glob("frame_*.svg"))
    if not frames:
        continue
    w, h = svg_size(frames[0])
    parts = ["<!doctype html><html><head><meta charset='utf-8'><style>"
             + PAGE_CSS.format(w=w, h=h)
             + ".pg{width:%dpx;height:%dpx;overflow:hidden;page-break-after:always}" % (w, h)
             + ".pg:last-child{page-break-after:auto}"
             + "</style></head><body>"]
    for f in frames:
        parts.append("<div class='pg'><img src='%s'></div>" % f.as_uri())
    parts.append("</body></html>")
    tag = anim_dir.name.replace("ANIM-", "anim")
    print_pdf("".join(parts), ANIM_PDF / (tag + ".pdf"), tag)

def tidy(path):
    """删掉尾部空白页，并用 deflate + garbage 压缩（矢量内容无损）。"""
    path = Path(path)
    d = pymupdf.open(str(path))
    n0 = d.page_count
    while d.page_count > 1:
        last = d[d.page_count - 1]
        blank = (not last.get_drawings() and not last.get_images(full=True)
                 and len(last.get_text().strip()) < 5)
        if blank:
            d.delete_page(d.page_count - 1)
        else:
            break
    n1 = d.page_count
    b0 = os.path.getsize(path)
    tmp = str(path)[:-4] + "_c.pdf"
    d.save(tmp, garbage=4, deflate=True, deflate_fonts=True, deflate_images=True, clean=True)
    d.close()
    os.replace(tmp, str(path))
    print("tidy %-14s pages %d->%d   %.0fKB -> %.0fKB"
          % (path.name, n0, n1, b0 / 1024, os.path.getsize(path) / 1024))


# ---------- 3) 后处理：去空白尾页 + 压缩 ----------
for p in sorted(FIGS.glob("FIG-*.pdf")) + sorted(ANIM_PDF.glob("anim*.pdf")):
    tidy(p)

print("done")
