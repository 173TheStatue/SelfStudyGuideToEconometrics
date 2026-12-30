# -*- coding: utf-8 -*-
"""A/B：不同 emergencystretch 对全文松散行的效果（不改正文内容）。"""
import io, os, re, subprocess

LATEX = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = io.open(os.path.join(LATEX, "main.tex"), encoding="utf-8").read()
print("cur:", re.findall(r"\\emergencystretch=\S+", src))

for v in ["3em", "4em", "5em", "6em"]:
    s = re.sub(r"\\emergencystretch=\S+", "\\\\emergencystretch=" + v, src)
    fn = "m_" + v.replace("em", "")
    io.open(os.path.join(LATEX, fn + ".tex"), "w", encoding="utf-8").write(s)
    for _ in range(2):
        subprocess.run(["xelatex", "-interaction=nonstopmode", fn + ".tex"],
                       cwd=LATEX, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    log = io.open(os.path.join(LATEX, fn + ".log"), encoding="utf-8", errors="replace").read()
    of = re.findall(r"Overfull \\hbox \(([^)]*)\).*?at lines (\d+--\d+)", log)
    uf = re.findall(r"Underfull \\hbox \(([^)]*)\).*?at lines (\d+--\d+)", log)
    pg = re.findall(r"\((\d+) pages", log)
    print("---", v, "over", len(of), "under", len(uf), "pages", pg)
    for a, l in uf:
        print("      ", a, "lines", l)
