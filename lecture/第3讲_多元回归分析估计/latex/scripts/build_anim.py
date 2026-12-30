# -*- coding: utf-8 -*-
"""
build_anim.py —— 把导出的帧 SVG 变成「多页 PDF」，供 animate 宏包逐帧播放。

流程： frame_i.svg --(Inkscape)--> 单页 PDF --(PyMuPDF 合并去重)--> anim_3-x.pdf
合并时用 garbage=4 + deflate，24 帧重复的中文字体子集只留一份，
整组从 ~2.9MB 压到 ~0.5MB。

用法： python scripts/build_anim.py
输出： figures/anim_3-1.pdf … figures/anim_3-10.pdf
"""
import os
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
CH = os.path.dirname(HERE)
FRAMES = os.path.join(CH, "figures", "_tmp")      # export_anim.mjs 的输出
FIGDIR = os.path.join(CH, "figures")              # 最终 PDF 位置


def find_inkscape():
    env = os.environ.get("INKSCAPE")
    if env and os.path.exists(env):
        return env
    for c in (r"G:\Inkscape\app\bin\inkscape.com",
              r"C:\Program Files\Inkscape\bin\inkscape.com",
              r"C:\Program Files\Inkscape\inkscape.com"):
        if os.path.exists(c):
            return c
    found = shutil.which("inkscape.com") or shutil.which("inkscape")
    if found:
        return found
    sys.exit("[错误] 找不到 Inkscape，可用环境变量 INKSCAPE 指定")


INK = find_inkscape()

ANIM = ["3-1", "3-4", "3-7", "3-9", "3-10"]


def to_pdf(svg, pdf):
    # Inkscape 1.x 并发启动偶发丢帧（用户配置目录争抢），靠 convert_all 重试兜底。
    args = [INK, "--export-type=pdf", "--export-area-page",
            "--export-filename=" + pdf, svg]
    try:
        subprocess.run(args, capture_output=True, text=True, timeout=900)
    except subprocess.TimeoutExpired:
        return False
    return os.path.exists(pdf) and os.path.getsize(pdf) > 500


def convert_all(pairs, workers=8, rounds=4):
    """并发转换 + 对失败项重试，返回成功数。"""
    todo = list(pairs)
    for r in range(rounds):
        if not todo:
            break
        failed = []
        with ThreadPoolExecutor(max_workers=workers) as pool:
            futs = [(p, pool.submit(to_pdf, *p)) for p in todo]
            for p, f in futs:
                if not f.result():
                    failed.append(p)
        if failed and r < rounds - 1:
            print("   第 %d 轮 %d 项未完成，重试…" % (r + 1, len(failed)))
        todo = failed
    return len(pairs) - len(todo)


def main():
    import pymupdf
    for aid in ANIM:
        srcdir = os.path.join(FRAMES, "anim_" + aid)
        names = sorted(
            (n for n in os.listdir(srcdir) if n.endswith(".svg")),
            key=lambda n: int(n.split("_")[1].split(".")[0]),
        )
        if not names:
            sys.exit("缺少帧：" + srcdir)
        pdftmp = os.path.join(srcdir, "_pdf")
        os.makedirs(pdftmp, exist_ok=True)

        pairs = [(os.path.join(srcdir, n), os.path.join(pdftmp, os.path.splitext(n)[0] + ".pdf"))
                 for n in names]
        ok = convert_all(pairs)
        if ok != len(names):
            sys.exit("%s 仍有 %d 帧未转出" % (aid, len(names) - ok))

        out = pymupdf.open()
        for n in names:
            base = os.path.splitext(n)[0]
            out.insert_pdf(pymupdf.open(os.path.join(pdftmp, base + ".pdf")))
        dest = os.path.join(FIGDIR, "anim_%s.pdf" % aid)
        out.save(dest, garbage=4, deflate=True)
        out.close()
        mb = os.path.getsize(dest) / 1024
        print("%-5s %2d 帧  转出 %d  合并后 %7.1f KB" % (aid, len(names), ok, mb))


if __name__ == "__main__":
    main()
