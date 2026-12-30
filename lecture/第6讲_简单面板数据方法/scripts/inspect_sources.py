"""Print Example 13.1, 13.2 and Homework Exercises 13.6, 14.5, C13.3, C13.4 from IE6.pdf."""
import os
from pathlib import Path
import pymupdf

# IE6.pdf 不在仓库内，默认取仓库上一级目录，可用环境变量 ECON_TEXTBOOK 覆盖
IE6_PATH = os.environ.get("ECON_TEXTBOOK") or str(
    Path(__file__).resolve().parents[4] / "IE6.pdf")
doc = pymupdf.open(IE6_PATH)

def dump_pages(pages: list[int], title: str):
    print(f"\n{'='*70}\n{title}\n{'='*70}")
    for p in pages:
        print(f"\n--- PDF Page {p} ---")
        print(doc[p-1].get_text("text"))

dump_pages([428, 429, 430, 431], "Examples 13.1 & 13.2")
dump_pages([449, 450, 451, 452], "Chapter 13 Problems & Computer Exercises")
dump_pages([479, 480, 481, 482, 483, 484], "Chapter 14 Problems (locate 14.5)")
