# -*- coding: utf-8 -*-
"""扫描 body.tex 中「标题自带编号 + LaTeX 自动编号」造成的重复编号。"""
import io, os, re

LATEX = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = io.open(os.path.join(LATEX, "body.tex"), encoding="utf-8").read()

pat = re.compile(r"\\(sub)*section\*?\{")
hits = []
for m in re.finditer(r"\\(section|subsection|subsubsection)\*?\{", s):
    j = m.end()
    depth = 1
    while j < len(s) and depth:
        if s[j] == "{":
            depth += 1
        elif s[j] == "}":
            depth -= 1
        j += 1
    title = s[m.end(): j - 1]
    if re.match(r"^\d+(\.\d+)*[\s\u3000]", title):
        hits.append((m.group(1), title[:70]))

print("带数字前缀的标题数:", len(hits))
for lvl, t in hits:
    print("  %-14s %s" % (lvl, t))

# 同时统计各级标题总数
from collections import Counter
c = Counter(re.findall(r"\\(section|subsection|subsubsection)\*?\{", s))
print("标题统计:", dict(c))
