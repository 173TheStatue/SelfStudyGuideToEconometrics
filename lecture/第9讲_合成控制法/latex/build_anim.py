# -*- coding: utf-8 -*-
"""
把逐帧单页 PDF 合并成单个多页 PDF（供 animate 宏包使用）。

为什么合并：每张帧 PDF 都会各自嵌入一份中文字体子集，25 张独立帧
会重复 25 份字体，体积虚高。合并成单个多页 PDF 后，PyMuPDF 的
save(garbage=4, deflate=True) 会把重复对象去重，体积显著下降。

用法：python build_anim.py
产物：latex/_anim/anim_9-3.pdf  （25 页）
      latex/_anim/anim_9-8.pdf  （ 2 页）
"""
import os
import re
import glob
import fitz  # PyMuPDF

LATEX = os.path.dirname(os.path.abspath(__file__))
ANIM = os.path.join(LATEX, "_anim")

JOBS = [
    ("9-3", 25),
    ("9-8", 2),
]


def frame_key(path):
    m = re.search(r"frame_(\d+)\.pdf$", os.path.basename(path))
    return int(m.group(1)) if m else -1


def merge(aid, expect):
    src = os.path.join(ANIM, aid)
    names = sorted(glob.glob(os.path.join(src, "frame_*.pdf")), key=frame_key)
    if len(names) != expect:
        raise SystemExit("[%s] 期望 %d 帧，实际 %d 帧" % (aid, expect, len(names)))

    out = fitz.open()
    for p in names:
        with fitz.open(p) as one:
            out.insert_pdf(one)

    dest = os.path.join(ANIM, "anim_%s.pdf" % aid)
    out.save(dest, garbage=4, deflate=True)
    out.close()

    single = sum(os.path.getsize(p) for p in names)
    print("[%s] %d 帧 -> %s" % (aid, len(names), dest))
    print("      分散合计 %.0f KB  ->  合并后 %.0f KB" % (
        single / 1024.0, os.path.getsize(dest) / 1024.0))


if __name__ == "__main__":
    for aid, n in JOBS:
        merge(aid, n)
