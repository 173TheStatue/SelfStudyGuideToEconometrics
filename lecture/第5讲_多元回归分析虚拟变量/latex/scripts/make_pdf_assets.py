# -*- coding: utf-8 -*-
"""把 anim/<id>/frame_*.svg 帧序列转成【多页矢量 PDF】，供 animate 宏包逐帧回放。
输出：5/latex/figs/anim/anim5X.pdf（每帧一页，X 对应资产编号 5-X）

通道：Chrome headless --print-to-pdf。一次调用把 20 帧拼在一个多页 HTML 里出 20 页，
字体只嵌一份，比逐帧一个文件省得多。末尾用 PyMuPDF 删空白尾页 + deflate 压缩。
（空页成因：@page 尺寸与内容尺寸不一致时 Chrome 会多补一页，需兜底删除。）
"""
import os, re, glob, subprocess, tempfile
from pathlib import Path
import pymupdf


def find_chrome():
    """Chrome 路径：环境变量 CHROME 优先，其次常见安装位置。"""
    cands = [os.environ.get("CHROME"),
             r"C:\Program Files\Google\Chrome\Application\chrome.exe",
             r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
             "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
             "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
    for c in cands:
        if c and Path(c).exists():
            return c
    raise SystemExit("找不到 Chrome，请设置环境变量 CHROME 指向 chrome 可执行文件")


CHROME = find_chrome()
PROFILE = Path(tempfile.gettempdir()) / "chrome_pdf_profile"

# 路径相对本脚本解析：<repo>/lectures/第5讲_多元回归分析虚拟变量/latex/scripts
LATEX = Path(__file__).resolve().parent.parent
ANIM = LATEX / "anim"
OUT = LATEX / "figs" / "anim"
TMP = LATEX / "figs" / "_tmp_anim"

for d in (OUT, TMP, Path(PROFILE)):
    d.mkdir(parents=True, exist_ok=True)

SCALE = 2.0   # 与静态图一致：1000x480 -> 2000x960 px 的矢量页面

PAGE_CSS = (
    "@page{{size:{W}px {H}px;margin:0}}"
    "html,body{{margin:0;padding:0;background:#fff;line-height:0}}"
    ".pg{{width:{W}px;height:{H}px;overflow:hidden;page-break-after:always}}"
    ".pg:last-child{{page-break-after:auto}}"
    "svg,img{{display:block;width:{W}px;height:{H}px}}"
    "-webkit-print-color-adjust:exact;"
)


def svg_size(p):
    head = Path(p).read_text(encoding="utf-8")[:600]
    vb = re.search(r'viewBox="([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)"', head)
    return float(vb.group(3)), float(vb.group(4))


def print_pdf(html_text, pdf_path, tag):
    html = TMP / (tag + ".html")
    html.write_text(html_text, encoding="utf-8")
    if pdf_path.exists():
        pdf_path.unlink()
    cmd = [CHROME, "--headless=new", "--disable-gpu", "--no-sandbox",
           "--no-pdf-header-footer", "--run-all-compositor-stages-before-draw",
           "--virtual-time-budget=8000",
           "--user-data-dir=" + PROFILE,
           "--print-to-pdf=" + str(pdf_path),
           html.as_uri()]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
    ok = pdf_path.exists()
    print("  %-10s rc=%s  %s" % (tag, r.returncode,
                                 ("%.0fKB" % (pdf_path.stat().st_size / 1024)) if ok
                                 else (r.stderr or "")[-160:]))
    return ok


def tidy(path):
    """删尾部空白页 + deflate/garbage 压缩（矢量内容无损）。"""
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
    b0 = path.stat().st_size
    tmp = str(path)[:-4] + "_c.pdf"
    d.save(tmp, garbage=4, deflate=True, deflate_fonts=True, deflate_images=True, clean=True)
    d.close()
    os.replace(tmp, str(path))
    print("    tidy %-12s pages %d->%d   %.0fKB -> %.0fKB"
          % (path.name, n0, n1, b0 / 1024, path.stat().st_size / 1024))


made = []
for anim_dir in sorted(ANIM.glob("5-*")):
    frames = sorted(anim_dir.glob("frame_*.svg"))
    if not frames:
        continue
    w, h = svg_size(frames[0])
    W, H = w * SCALE, h * SCALE
    parts = ["<!DOCTYPE html><html><head><meta charset='utf-8'><style>"
             + PAGE_CSS.format(W=W, H=H) + "</style></head><body>"]
    for f in frames:
        parts.append("<div class='pg'>%s</div>" % f.read_text(encoding="utf-8"))
    parts.append("</body></html>")

    tag = "anim" + anim_dir.name.replace("-", "")   # 5-1 -> anim51
    out = OUT / (tag + ".pdf")
    print("  %s: %d frames  %.0fx%.0f" % (anim_dir.name, len(frames), W, H))
    if print_pdf("".join(parts), out, tag):
        tidy(out)
        made.append((tag, len(frames)))

print("done:", made)
