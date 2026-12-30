# -*- coding: utf-8 -*-
"""对布局细节做 A/B 试验：直接改写 body.tex 生成候选，编译整篇并统计告警。"""
import io, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
LATEX = os.path.normpath(os.path.join(HERE, ".."))
BODY = io.open(os.path.join(LATEX, "body.tex"), encoding="utf-8").read()

ITEM2 = (r"\item $\widehat{\log(bwght)} = 4.65 - 0.0052\, cigs + 0.0110\,\log(faminc)"
         r" + 0.017\, parity + 0.034\, male + 0.045\, white - 0.0030\, motheduc"
         r" + 0.0032\, fatheduc$")
ITEM1 = (r"\item $\widehat{\log(bwght)} = 4.66 - 0.0044\, cigs + 0.0093\,\log(faminc)"
         r" + 0.016\, parity + 0.027\, male + 0.055\, white$")
assert ITEM2 in BODY, "ITEM2 未找到"
assert ITEM1 in BODY, "ITEM1 未找到"

CANDS = {
    "nat": lambda b: b,                                        # 自然断行（回归基线）
    "small2": lambda b: b.replace(ITEM2, r"\item {\small " + ITEM2[len(r"\item "):] + "}"),
    "fs2": lambda b: b.replace(ITEM2, r"\item {\footnotesize " + ITEM2[len(r"\item "):] + "}"),
    "disp2": lambda b: b.replace(
        ITEM2, "\\item\\par\\nopagebreak\\vspace{-2pt}\n\\[ " + ITEM2[len(r"\item $"):
        -1] + " \\]\\vspace{-4pt}"),
    "smallboth": lambda b: b.replace(ITEM2, r"\item {\small " + ITEM2[len(r"\item "):] + "}")
                            .replace(ITEM1, r"\item {\small " + ITEM1[len(r"\item "):] + "}"),
}


def run(name, mutate):
    tex = os.path.join(LATEX, "main_cand.tex")
    io.open(tex, "w", encoding="utf-8").write(mutate(BODY))
    src = io.open(os.path.join(LATEX, "main.tex"), encoding="utf-8").read()
    src = src.replace(r"\input{body.tex}", r"\input{main_cand.tex}")
    io.open(os.path.join(LATEX, "main_probe.tex"), "w", encoding="utf-8").write(src)
    subprocess.run(["xelatex", "-interaction=nonstopmode", "main_probe.tex"],
                   cwd=LATEX, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    log = io.open(os.path.join(LATEX, "main_probe.log"), encoding="utf-8",
                  errors="replace").read()
    over = re.findall(r"Overfull \\hbox \(([^)]*)\)", log)
    under = re.findall(r"Underfull \\hbox \(badness (\d+)\)", log)
    err = len(re.findall(r"^! ", log, re.M))
    pages = re.findall(r"\((\d+) pages", log) or re.findall(r"Output written.*\((\d+) pages", log)
    print("%-10s over=%-2d under=%-28s err=%d pages=%s"
          % (name, len(over), under if under else "[]", err, pages))


if __name__ == "__main__":
    only = sys.argv[1:] or list(CANDS)
    for k in only:
        run(k, CANDS[k])
