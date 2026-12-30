# -*- coding: utf-8 -*-
"""把编译好的 PDF 发布到仓库的 docs/ 目录（文件名含中文，故用 UTF-8 的 Python 而非批处理）。"""
import shutil
from pathlib import Path

here = Path(__file__).resolve().parent          # lectures/第2讲_简单回归模型/latex
root = here.parents[2]                          # 仓库根
src = here / "build" / "main.pdf"
dst = root / "docs" / "第2讲_简单回归模型.pdf"
dst.parent.mkdir(parents=True, exist_ok=True)
if not src.exists():
    raise SystemExit("missing " + str(src))
shutil.copyfile(src, dst)
print("published -> %s  (%.2f MB)" % (dst, dst.stat().st_size / 1024 / 1024))
