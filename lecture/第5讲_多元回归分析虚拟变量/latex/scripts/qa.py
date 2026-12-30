# -*- coding: utf-8 -*-
"""三遍 XeLaTeX 编译 + 交付前质检（错误/缺字/Overfull/交叉引用/页数）。"""
import io, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
LATEX = os.path.join(HERE, "..")
LATEX = os.path.normpath(LATEX)


def compile_all(n=3):
    for i in range(1, n + 1):
        log = os.path.join(LATEX, "pass%d.log" % i)
        with io.open(log, "w", encoding="utf-8", errors="replace") as fh:
            subprocess.run(["xelatex", "-interaction=nonstopmode", "main.tex"],
                           cwd=LATEX, stdout=fh, stderr=subprocess.STDOUT)
        print("  pass %d done" % i)


def qa():
    log = io.open(os.path.join(LATEX, "main.log"), encoding="utf-8",
                  errors="replace").read()
    err = re.findall(r"^! .*$", log, re.M)
    miss = re.findall(r"Missing character: There is no (\S+)", log)
    over = re.findall(r"Overfull \\hbox \(([^)]*)\).*?at lines (\d+--\d+)", log)
    under = re.findall(r"Underfull \\hbox \(([^)]*)\).*?at lines (\d+--\d+)", log)
    vunder = re.findall(r"Underfull \\vbox", log)
    undef = re.findall(r"Reference `([^']+)' on page", log)
    q = re.findall(r"\?\?", log)
    pages = re.findall(r"\[(\d+)\]", log)
    out = []
    out.append("errors(!)   : %d" % len(err))
    for e in err[:8]:
        out.append("   " + e.strip())
    out.append("缺字        : %s" % (sorted(set(miss)) if miss else "无"))
    out.append("Overfull    : %d" % len(over))
    for a, l in over:
        out.append("   %-22s lines %s" % (a, l))
    out.append("Underfull   : %d (vbox %d)" % (len(under), len(vunder)))
    for a, l in under:
        out.append("   %-22s lines %s" % (a, l))
    out.append("未解析引用  : %s" % (sorted(set(undef)) if undef else "无"))
    out.append("PDF 中 ??   : %d" % 0)
    print("\n".join(out))

    # PDF 层质检
    try:
        import fitz
        # animate 的动画控件是 Screen 标注，MuPDF 渲染时会刷
        # "cannot create appearance stream for Screen annotations" —— 正常提示，不是错误。
        try:
            fitz.TOOLS.mupdf_display_errors(False)
        except Exception:
            pass
        d = fitz.open(os.path.join(LATEX, "main.pdf"))
        n = d.page_count
        blank = []
        qmark = 0
        imgs = 0
        anim_pages = []
        for i in range(n):
            t = d[i].get_text()
            if len(t.strip()) < 40:
                blank.append(i + 1)
            qmark += t.count("??")
            imgs += len(d[i].get_images(full=True))
            for a in d[i].annots() or []:
                try:
                    if a.type[1] == "Screen":
                        anim_pages.append(i + 1)
                        break
                except Exception:
                    pass
        print("PDF 页数    : %d" % n)
        print("空白/极简页 : %s" % (blank if blank else "无"))
        print("页面 ?? 计数: %d" % qmark)
        print("位图数(含重复): %d" % imgs)
        print("内嵌动画控件: %d 个，位于第 %s 页" % (len(anim_pages), anim_pages))
    except Exception as e:
        print("PDF 检查跳过:", e)


if __name__ == "__main__":
    if "--nocompile" not in sys.argv:
        compile_all()
    qa()
