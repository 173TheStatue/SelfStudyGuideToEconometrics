# -*- coding: utf-8 -*-
"""
把《第5讲_多元回归分析虚拟变量_精讲文案.md》转成 LaTeX 正文（body.tex）。
- 只做结构性翻译，不改动措辞；【视觉资产 5-N】说明框替换为 gallery/SVG/第5讲/5-N.svg 转出的插图。
- 表格 -> booktabs + xltabular；引用块 -> tcolorbox；<details> -> 答案卡。
"""
import re, os
from pathlib import Path

# 路径相对本脚本解析：<repo>/lectures/第5讲_多元回归分析虚拟变量/latex/scripts
HERE = Path(__file__).resolve().parent
LATEX = HERE.parent
LECT = LATEX.parent
BASE = str(LECT)
MD   = str(LECT / "精讲文案.md")
OUT  = str(LATEX / "body.tex")

raw = open(MD, encoding="utf-8").read()
lines = raw.split("\n")

# ---------------------------------------------------------------- 全局小修正
def pre_fix(s):
    s = s.replace("*(注：*原课件", "*(注：原课件")
    s = s.replace("*(注：原课件", "*(注：原课件")
    # 裸算子净检：E( / P( / \mathrm{Var} / \mathrm{Cov} -> 空心算子宏
    s = re.sub(r"(?<![\\A-Za-z])E(?=\()", r"\\E", s)
    s = re.sub(r"(?<![\\A-Za-z])P(?=\()", r"\\Prob", s)
    s = s.replace(r"\mathrm{Var}", r"\Var").replace(r"\mathrm{Cov}", r"\Cov")
    return s

raw = pre_fix(raw)
lines = raw.split("\n")

# ---------------------------------------------------------------- 文本转义
CHAR_MAP = {
    "%": r"\%", "&": r"\&", "#": r"\#", "_": r"\_",
    "$": r"\$", "^": r"\textasciicircum{}", "~": r"\textasciitilde{}",
}

def esc_text(s):
    s = s.replace("{", r"\{").replace("}", r"\}")
    s = re.sub(r"(?<!\\)([%&#_])", r"\\\1", s)
    s = s.replace("^", r"\textasciicircum{}").replace("~", r"\textasciitilde{}")
    return s

def esc_code(s):
    s = s.replace("\\", r"\textbackslash{}")
    s = s.replace("{", r"\{").replace("}", r"\}")
    out = []
    for ch in s:
        out.append(CHAR_MAP.get(ch, ch))
    return "".join(out)

# ---------------------------------------------------------------- 行内解析
TOKEN = re.compile(
    r"(\$\$[^$]*\$\$"
    r"|\$[^$\n]*\$"
    r"|`[^`\n]*`"
    r"|\*\*(?:[^*]|\*(?!\*))+?\*\*"
    r"|\*(?:[^*\n])+\*)"
)

def inline(s):
    parts = TOKEN.split(s)
    out = []
    for p in parts:
        if not p:
            continue
        if p.startswith("$$") and p.endswith("$$") and len(p) > 4:
            out.append(r"\[" + p[2:-2] + r"\]")
        elif p.startswith("$") and p.endswith("$") and len(p) > 2:
            out.append(p)
        elif p.startswith("`") and p.endswith("`") and len(p) > 2:
            out.append(r"\texttt{" + esc_code(p[1:-1]) + "}")
        elif p.startswith("**") and p.endswith("**") and len(p) > 4:
            out.append(r"\textbf{" + inline(p[2:-2]) + "}")
        elif p.startswith("*") and p.endswith("*") and len(p) > 2:
            out.append(r"\emph{" + inline(p[1:-1]) + "}")
        else:
            out.append(esc_text(p))
    return "".join(out)

def plain(s):
    """去标记，用于宽度估算"""
    s = re.sub(r"<br\s*/?>", "", s)
    s = re.sub(r"[`*$]", "", s)
    return s

def units(s):
    return sum(2 if ord(c) > 0x2E80 else 1 for c in plain(s))

# ---------------------------------------------------------------- 表格
def split_row(ln):
    s = ln.strip()
    if s.startswith("|"):
        s = s[1:]
    if s.endswith("|"):
        s = s[:-1]
    return [c.strip() for c in s.split("|")]

def render_table(tbl):
    rows = [split_row(l) for l in tbl]
    header, sep, body = rows[0], rows[1], rows[2:]
    ncol = max(len(r) for r in rows)
    for r in rows:
        while len(r) < ncol:
            r.append("")

    aligns = []
    for j in range(ncol):
        t = sep[j] if j < len(sep) else "---"
        left = t.startswith(":")
        right = t.endswith(":")
        aligns.append("c" if (left and right) else ("r" if right else ("l" if left else "l")))

    maxu, hasbr = [], []
    for j in range(ncol):
        cells = [r[j] for r in rows]
        maxu.append(max([units(c) for c in cells] + [1]))
        hasbr.append(any(re.search(r"<br\s*/?>", c) for c in cells))

    pflag = [hasbr[j] or maxu[j] > 16 for j in range(ncol)]
    size = ""
    est = sum(min(maxu[j], 30) for j in range(ncol)) + 2 * ncol
    if est > 70:
        size = r"\small"
    if est > 95:
        size = r"\footnotesize"
    if est > 120:
        size = r"\scriptsize"
    if est > 155:
        size = r"\tiny"

    def cell(c):
        return inline(re.sub(r"<br\s*/?>", r"\\\\ ", c))

    def head_cell(c):
        return inline(re.sub(r"<br\s*/?>", r"\\\\ ", c))

    out = []
    out.append(r"\begingroup")
    out.append(size + r"\setlength{\tabcolsep}{4pt}\renewcommand{\arraystretch}{1.18}")
    if any(pflag):
        w = [max(8, min(maxu[j], 26)) for j in range(ncol) if pflag[j]]
        k = len(w)
        tot = sum(w)
        spec = []
        for j in range(ncol):
            if pflag[j]:
                f = max(8, min(maxu[j], 26)) * k / tot
                spec.append(r">{\hsize=%.2f\hsize\raggedright\arraybackslash}X" % f)
            else:
                spec.append(aligns[j])
        spec = "".join(spec)
        hdr = " & ".join(head_cell(c) for c in header) + r" \\"
        out.append(r"\noindent\begin{xltabular}{\linewidth}{%s}" % spec)
        out.append(r"\toprule")
        out.append(hdr)
        out.append(r"\midrule")
        out.append(r"\endfirsthead")
        out.append(r"\toprule")
        out.append(hdr)
        out.append(r"\midrule")
        out.append(r"\endhead")
        out.append(r"\bottomrule")
        out.append(r"\endlastfoot")
        for r in body:
            out.append(" & ".join(cell(c) for c in r) + r" \\")
        out.append(r"\end{xltabular}")
    else:
        spec = "".join(aligns)
        hdr = " & ".join(head_cell(c) for c in header) + r" \\"
        out.append(r"\noindent\begin{center}")
        out.append(r"\begin{tabular}{%s}" % spec)
        out.append(r"\toprule")
        out.append(hdr)
        out.append(r"\midrule")
        for r in body:
            out.append(" & ".join(cell(c) for c in r) + r" \\")
        out.append(r"\bottomrule")
        out.append(r"\end{tabular}")
        out.append(r"\end{center}")
    out.append(r"\endgroup")
    return "\n".join(out)

# ---------------------------------------------------------------- 视觉资产块
VA_RE = re.compile(r"^>\s*\*\*【视觉资产\s*(5-\d+)｜(.*?)】《(.*?)》\*\*\s*$")

# 图册源码 ch5.mjs 里带 opts.play 的资产 —— 用 animate 宏包内嵌逐帧动画。
# 5-1 d:0→1 ｜ 5-3 t:0→1 ｜ 5-4 base 序列[0,3,1,2,0] ｜ 5-6 δ₁:−0.02→0.025
# 5-7 e:0→12.5 ｜ 5-9 e:0→33
ANIM_IDS = {"5-1", "5-3", "5-4", "5-6", "5-7", "5-9"}

VA_TAIL = {}

def render_va(m):
    va_id, va_type, va_title = m.group(1), m.group(2), m.group(3)
    head = (
        "\\begin{figure}[htbp]\n"
        "\\centering\n"
        "{\\color{VibrantMagenta}\\rule[-1pt]{2.5pt}{8.5pt}}\\hspace{5pt}"
        "{\\sffamily\\bfseries\\color{AcadBlue}视觉资产 " + va_id + "\\enspace "
        + inline(va_title) + "}\\par\n"
        "\\vspace{2pt}\n"
        "{\\footnotesize\\sffamily\\color{SubTextGray}（" + inline(va_type) + "）}\\par\n"
        "\\vspace{8pt}\n"
    )
    if va_id in ANIM_IDS:
        # 该资产在图册源码里带 opts.play（滑块/下拉序列），用 animate 宏包内嵌逐帧动画。
        # 帧序列由 export_frames.mjs 按 play 参数扫描导出，make_pdf_assets.py 转多页矢量 PDF。
        tag = "anim" + va_id.replace("-", "")
        graphic = (
            "\\animategraphics[autoplay,loop,controls,width=0.94\\linewidth]"
            "{8}{figs/anim/" + tag + "}{1}{20}\n"
            "\\par\\vspace{3pt}\n"
            "{\\footnotesize\\sffamily\\color{VibrantMagenta}"
            "$\\blacktriangleright$ PDF 内嵌逐帧动画：需 Adobe Acrobat / PDF-XChange 播放，"
            "点底部控制条播放、暂停或单步步进；其他阅读器只显示首帧。}\\par\n"
            "\\vspace{4pt}\n"
        )
    else:
        graphic = "\\includegraphics[width=\\linewidth]{figs/" + va_id + ".pdf}\n"
    return head + graphic + VA_TAIL.get(va_id, "") + "\\end{figure}\n"

# 图注 / 教学目的 由 parse_va_block 填入

def parse_va_block(block_lines):
    """block_lines: 去掉开头 '> ' 后的内容行。"""
    head = block_lines[0]
    m = VA_RE.match("> " + head)
    va_id = m.group(1)
    purpose = ""
    caption = ""
    for ln in block_lines[1:]:
        t = ln.strip()
        mm = re.match(r"^-\s*\*\*教学目的\*\*：(.*)$", t)
        if mm:
            purpose = mm.group(1).strip()
        mm = re.match(r"^-\s*\*\*图注建议\*\*：(.*)$", t)
        if mm:
            caption = mm.group(1).strip().strip("“”")
    tail = []
    if purpose:
        tail.append("\\vspace{2pt}\n{\\small\\itshape 教学目的：%s}\\par\n\\vspace{6pt}\n" % inline(purpose))
    if caption:
        tail.append("\\par\\vspace{5pt}\n{\\footnotesize\\color{SubTextGray}图注：%s}\n" % inline(caption))
    VA_TAIL[va_id] = "".join(tail)
    return m

# ---------------------------------------------------------------- 列表 / 段落渲染器
LIST_RE = re.compile(r"^(\s*)([-*+]|\d+[.、])\s+(.*)$")

class Renderer:
    def __init__(self):
        self.out = []
        self.stack = []   # (type, indent)
        # 标题自动编号计数器：用于把 Markdown 标题里自带的 "1.1 " 之类前缀去掉，
        # 避免与 LaTeX 自动编号叠加成 "1.1 1.1 ..."。
        self.sec = 0
        self.sub = 0
        self.ssub = 0
        self.dedup_log = []

    def _strip_autonum(self, txt, expected):
        """若标题以 expected 编号开头，则去掉该前缀（仅当与自动编号一致时）。"""
        m = re.match(r"^(\d+(?:\.\d+)*)[\s\u3000]+(.*)$", txt)
        if not m:
            return txt
        got = m.group(1)
        if got == expected:
            self.dedup_log.append((expected, m.group(2)[:48]))
            return m.group(2)
        self.dedup_log.append(("MISMATCH got=%s expected=%s" % (got, expected), txt[:48]))
        return txt

    def emit(self, s):
        self.out.append(s)

    def blank(self):
        self.out.append("")

    def close_lists(self):
        while self.stack:
            t, ind = self.stack.pop()
            self.emit(r"\end{%s}" % t)
            self.blank()

    def render(self, src_lines):
        i = 0
        n = len(src_lines)
        while i < n:
            raw = src_lines[i]
            line = raw.rstrip()
            st = line.strip()

            if st == "":
                i += 1
                continue

            # ---- <details> 折叠答案
            if st.startswith("<details"):
                blk = []
                i += 1
                while i < n and not src_lines[i].strip().startswith("</details>"):
                    blk.append(src_lines[i])
                    i += 1
                i += 1
                title = "参考答案"
                body = []
                for bl in blk:
                    s2 = bl.strip()
                    m2 = re.match(r"<summary>(.*?)</summary>", s2)
                    if m2:
                        title = m2.group(1)
                        continue
                    body.append(bl)
                self.close_lists()
                inner = Renderer().render(body)
                self.emit(r"\begin{answerBox}[%s]" % inline(title))
                self.emit(inner)
                self.emit(r"\end{answerBox}")
                self.blank()
                continue

            # ---- 标题
            m = re.match(r"^(#{1,6})\s+(.*)$", line)
            if m:
                self.close_lists()
                lvl = len(m.group(1))
                txt = m.group(2).strip()
                self.heading(lvl, txt)
                i += 1
                continue

            # ---- 水平线
            if re.match(r"^(\*{3,}|-{3,}|_{3,})$", st):
                self.close_lists()
                i += 1
                continue

            # ---- 表格
            if st.startswith("|"):
                tbl = []
                while i < n and src_lines[i].strip().startswith("|"):
                    tbl.append(src_lines[i])
                    i += 1
                self.close_lists()
                self.emit(render_table(tbl))
                self.blank()
                continue

            # ---- 引用块
            if st.startswith(">"):
                blk = []
                while i < n and src_lines[i].lstrip().startswith(">"):
                    blk.append(src_lines[i])
                    i += 1
                self.close_lists()
                self.blockquote(blk)
                continue

            # ---- 独立图片
            m = re.match(r"^\s*!\[(.*?)\]\((.*?)\)\s*$", line)
            if m:
                self.close_lists()
                self.figure(m.group(1), m.group(2))
                i += 1
                continue

            # ---- 公式块
            if st.startswith("$$"):
                grp = []
                while i < n and src_lines[i].strip().startswith("$$"):
                    grp.append(src_lines[i].strip())
                    i += 1
                indent = len(line) - len(line.lstrip())
                self.equation(grp, indent)
                continue

            # ---- 列表项
            m = LIST_RE.match(line)
            if m:
                indent = len(m.group(1))
                marker = m.group(2)
                typ = "enumerate" if re.match(r"\d", marker) else "itemize"
                self.list_item(indent, typ, m.group(3))
                i += 1
                # 续行（缩进更深的非列表内容）
                while i < n:
                    nxt = src_lines[i]
                    if nxt.strip() == "":
                        j = i + 1
                        while j < n and src_lines[j].strip() == "":
                            j += 1
                        if j < n and (len(src_lines[j]) - len(src_lines[j].lstrip())) > indent \
                                and not LIST_RE.match(src_lines[j]):
                            i += 1
                            continue
                        break
                    if LIST_RE.match(nxt):
                        break
                    ind2 = len(nxt) - len(nxt.lstrip())
                    if ind2 > indent:
                        if nxt.strip().startswith("$$"):
                            grp = []
                            while i < n and src_lines[i].strip().startswith("$$"):
                                grp.append(src_lines[i].strip())
                                i += 1
                            self.equation(grp, ind2, in_list=True)
                            continue
                        self.emit(inline(nxt.strip()))
                        i += 1
                        continue
                    break
                continue

            # ---- 普通段落
            para = []
            while i < n:
                cur = src_lines[i]
                cst = cur.strip()
                if cst == "":
                    break
                if re.match(r"^(#{1,6})\s+", cur) or cst.startswith("|") or cst.startswith(">") \
                        or cst.startswith("<details") or cst.startswith("$$") \
                        or LIST_RE.match(cur) or re.match(r"^\s*!\[", cur) \
                        or re.match(r"^(\*{3,}|-{3,}|_{3,})$", cst):
                    break
                para.append(cst)
                i += 1
            if para:
                self.close_lists()
                self.emit(inline(" ".join(para)))
                self.blank()

        self.close_lists()
        return "\n".join(self.out)

    # -------------------------------------------------- 各结构
    def heading(self, lvl, txt):
        if lvl == 1:
            return
        if lvl == 2:
            starred = ("开篇导读" in txt) or txt.startswith("第 0 节")
            self.UNNUM = starred
            if starred:
                self.emit(r"\clearpage" if self.out else "")
                self.emit(r"\section*{%s}" % inline(txt))
                self.emit(r"\addcontentsline{toc}{section}{%s}" % inline(txt))
            else:
                self.sec += 1
                self.sub = 0
                self.ssub = 0
                txt = self._strip_autonum(txt, "%d" % self.sec)
                self.emit(r"\clearpage")
                self.emit(r"\section{%s}" % inline(txt))
            self.blank()
        elif lvl == 3:
            if getattr(self, "UNNUM", False):
                self.emit(r"\subsection*{%s}" % inline(txt))
                self.emit(r"\addcontentsline{toc}{subsection}{%s}" % inline(txt))
            else:
                self.sub += 1
                self.ssub = 0
                txt = self._strip_autonum(txt, "%d.%d" % (self.sec, self.sub))
                self.emit(r"\subsection{%s}" % inline(txt))
            self.blank()
        else:
            self.ssub += 1
            txt = self._strip_autonum(txt, "%d.%d.%d" % (self.sec, self.sub, self.ssub))
            self.emit(r"\subsubsection{%s}" % inline(txt))
            self.blank()

    def figure(self, alt, path):
        name = os.path.basename(path)
        cap = {
            "fig7_2_intercept_slope_shift.png":
                r"方程 (7.16) 的图示：(a) $\delta_0<0,\ \delta_1<0$；(b) $\delta_0<0,\ \delta_1>0$",
            "fig7_3_lpm_participation.png":
                r"劳动参与概率与受教育年限的线性关系（其他解释变量固定）",
        }.get(name, inline(alt))
        self.emit(r"\begin{figure}[htbp]")
        self.emit(r"\centering")
        self.emit(r"\includegraphics[width=0.94\linewidth]{figs/%s}" % name)
        self.emit(r"\par\vspace{5pt}")
        self.emit(r"{\footnotesize\color{SubTextGray}%s}" % cap)
        self.emit(r"\end{figure}")
        self.blank()

    def equation(self, grp, indent, in_list=False):
        body = []
        tag = None
        for g in grp:
            s = g
            if s.startswith("$$"):
                s = s[2:]
            if s.endswith("$$"):
                s = s[:-2]
            m = re.search(r"\\tag\{([^}]*)\}", s)
            if m:
                tag = m.group(1)
                s = s[:m.start()] + s[m.end():]
            body.append(s.strip())
        if tag is not None:
            self.emit(r"\begin{equation}")
            if len(body) == 1:
                self.emit(body[0])
            else:
                self.emit(r"\begin{gathered}")
                self.emit(r" \\ ".join(body))
                self.emit(r"\end{gathered}")
            self.emit(r"\tag{%s}" % tag)
            self.emit(r"\end{equation}")
        else:
            if len(body) == 1:
                self.emit(r"\[ %s \]" % body[0])
            else:
                self.emit(r"\[")
                self.emit(r"\begin{gathered}")
                self.emit(r" \\ ".join(body))
                self.emit(r"\end{gathered}")
                self.emit(r"\]")
        if not in_list:
            self.blank()

    def blockquote(self, blk):
        stripped = []
        for b in blk:
            s = b.lstrip()
            if s.startswith(">"):
                s = s[1:]
                if s.startswith(" "):
                    s = s[1:]
            stripped.append(s)

        # 视觉资产
        if stripped and VA_RE.match("> " + stripped[0].strip()):
            m = parse_va_block(stripped)
            self.emit(render_va(m))
            self.blank()
            return

        # 标题提取
        title = None
        first = stripped[0].strip() if stripped else ""
        m = re.match(r"^\*\*(.{1,26}?)\*\*(?::|：)\s*(.*)$", first)
        if m:
            title = m.group(1)
            stripped[0] = m.group(2)
            if not m.group(2).strip():
                stripped = stripped[1:]
        else:
            m = re.match(r"^\*\*(.{1,22}?)\*\*$", first)
            if m and len(stripped) > 1:
                title = m.group(1)
                stripped = stripped[1:]
        inner = Renderer().render(stripped)
        if title:
            self.emit(r"\begin{keyBox}[%s]" % inline(title))
        else:
            self.emit(r"\begin{keyBox}")
        self.emit(inner)
        self.emit(r"\end{keyBox}")
        self.blank()

    def list_item(self, indent, typ, text):
        # 关掉更深的列表
        while self.stack and self.stack[-1][1] > indent:
            t, _ = self.stack.pop()
            self.emit(r"\end{%s}" % t)
            self.blank()
        if self.stack and self.stack[-1][1] == indent and self.stack[-1][0] != typ:
            t, _ = self.stack.pop()
            self.emit(r"\end{%s}" % t)
            self.blank()
        if (not self.stack) or self.stack[-1][1] < indent:
            self.stack.append((typ, indent))
            self.emit(r"\begin{%s}" % typ)
            self.emit(r"\setlength{\itemsep}{2pt}")
        self.emit(r"\item " + inline(text))


# ---------------------------------------------------------------- 版式微调补丁
# 目的：消除过长独立公式行造成的 Overfull \hbox。
# 只插入换行与间距（\\、{}、\begin{gathered}）或调整栏宽权重，
# 不改动任何文字、数值与公式内容。
POST_FIXES = [
    # 考前速查卡总表（8.4）列宽权重：原 0.91/1.03/1.03/1.03 使得第 2 列只有
    # 108.99pt，而 Chow 分式单独占 132.04pt（TeX 在关系符 = 处断行后剩下的部分），
    # 溢出 23.06pt。把第 2 列加宽到 1.30（137.5pt），其余三列均分 0.90。
    # 该权重串在全文 19 张宽表中唯一，可安全定位。
    (
        r">{\hsize=0.91\hsize\raggedright\arraybackslash}X"
        r">{\hsize=1.03\hsize\raggedright\arraybackslash}X"
        r">{\hsize=1.03\hsize\raggedright\arraybackslash}X"
        r">{\hsize=1.03\hsize\raggedright\arraybackslash}X",
        r">{\hsize=0.90\hsize\raggedright\arraybackslash}X"
        r">{\hsize=1.30\hsize\raggedright\arraybackslash}X"
        r">{\hsize=0.90\hsize\raggedright\arraybackslash}X"
        r">{\hsize=0.90\hsize\raggedright\arraybackslash}X",
    ),
    # 式 (7.6) 对数工资方程：首行过长（约 80pt），拆成两行
    (
        r"\widehat{\log(wage)} = 0.417 - 0.297\, female + 0.080\, educ + 0.029\, exper - 0.00058\, exper^2 + 0.032\, tenure - 0.00059\, tenure^2 \\ n = 526,\; R^2 = 0.441",
        r"\widehat{\log(wage)} = 0.417 - 0.297\, female + 0.080\, educ + 0.029\, exper - 0.00058\, exper^2 \\ {}+ 0.032\, tenure - 0.00059\, tenure^2 \\ n = 526,\; R^2 = 0.441",
    ),
    # 式 (7.13) 法学院排名分段：首行过长（约 34pt）
    (
        r"\widehat{\log(salary)} = 9.17 + 0.700\, top10 + 0.594\, r11\text{-}25 + 0.375\, r26\text{-}40 + 0.263\, r41\text{-}60 + 0.132\, r61\text{-}100 + \text{控制项} \\ n = 136,\; R^2 = 0.911,\; \bar R^2 = 0.905",
        r"\widehat{\log(salary)} = 9.17 + 0.700\, top10 + 0.594\, r11\text{-}25 + 0.375\, r26\text{-}40 \\ {}+ 0.263\, r41\text{-}60 + 0.132\, r61\text{-}100 + \text{控制项} \\ n = 136,\; R^2 = 0.911,\; \bar R^2 = 0.905",
    ),
    # 式 (7.15) 电脑使用方程：首行过长（约 6pt），拆行；同时把标准误行的 \quad 收窄为 \;
    (
        r"\widehat{\log(wage)} = \hat\beta_0 + 0.177\, compwork + 0.070\, comphome + 0.017\, compwork \cdot comphome + \text{其他因素} \\ \text{括号内报告标准误：}\; compwork\,(0.023),\quad comphome\,(0.009),\quad 交互项\,(0.019)",
        r"\widehat{\log(wage)} = \hat\beta_0 + 0.177\, compwork + 0.070\, comphome \\ {}+ 0.017\, compwork \cdot comphome + \text{其他因素} \\ \text{括号内报告标准误：}\; compwork\,(0.023),\; comphome\,(0.009),\; 交互项\,(0.019)",
    ),
    # 式 (7.20) 完全交互模型：单行过长（约 99pt），改双行
    (
        r"cumgpa = \beta_0 + \delta_0\, female + \beta_1\, sat + \delta_1\, female \cdot sat + \beta_2\, hsperc + \delta_2\, female \cdot hsperc + \beta_3\, tothrs + \delta_3\, female \cdot tothrs + u",
        "\\begin{gathered}\n"
        r"cumgpa = \beta_0 + \delta_0\, female + \beta_1\, sat + \delta_1\, female \cdot sat + \beta_2\, hsperc \\ {}+ \delta_2\, female \cdot hsperc + \beta_3\, tothrs + \delta_3\, female \cdot tothrs + u"
        "\n\\end{gathered}",
    ),
    # 式 (7.29) 代入数值：首行过长（约 13pt）
    (
        r"\widehat{inlf} = 0.586 - 0.0034(50) + 0.038\, educ + 0.039(5) - 0.00060(25) - 0.016(30) - 0.262(1) + 0.013(0) \\ = 0.586 - 0.170 + 0.195 - 0.015 - 0.480 - 0.262 + 0 + 0.038\, educ",
        r"\widehat{inlf} = 0.586 - 0.0034(50) + 0.038\, educ + 0.039(5) - 0.00060(25) \\ {}- 0.016(30) - 0.262(1) + 0.013(0) \\ = 0.586 - 0.170 + 0.195 - 0.015 - 0.480 - 0.262 + 0 + 0.038\, educ",
    ),
    # 习题 7.4 CEO 薪酬方程：单行过长（约 17pt）
    (
        r"\[ \widehat{\log(salary)} = 4.59 + 0.257\,\log(sales) + 0.011\, roe + 0.158\, finance + 0.181\, consprod - 0.283\, utility \]",
        "\\[\n\\begin{gathered}\n"
        r"\widehat{\log(salary)} = 4.59 + 0.257\,\log(sales) + 0.011\, roe + 0.158\, finance \\ {}+ 0.181\, consprod - 0.283\, utility"
        "\n\\end{gathered}\n\\]",
    ),
    # 习题 7.8 (ii) 交互模型：单行过长（约 29pt）
    (
        r"\[ \log(wage) = \beta_0 + \delta_0\, female + \beta_1\, usage + \delta_1\, (female \cdot usage) + \beta_2\, educ + \beta_3\, exper + \beta_4\, exper^2 + u \]",
        "\\[\n\\begin{gathered}\n"
        r"\log(wage) = \beta_0 + \delta_0\, female + \beta_1\, usage + \delta_1\, (female \cdot usage) \\ {}+ \beta_2\, educ + \beta_3\, exper + \beta_4\, exper^2 + u"
        "\n\\end{gathered}\n\\]",
    ),
    # 习题 7.8 (iii) 使用强度模型：单行过长（约 43pt）
    (
        r"\[ \log(wage) = \beta_0 + \delta_1\, light + \delta_2\, moderate + \delta_3\, heavy + \beta_2\, educ + \beta_3\, exper + \beta_4\, exper^2 + \beta_5\, female + u \]",
        "\\[\n\\begin{gathered}\n"
        r"\log(wage) = \beta_0 + \delta_1\, light + \delta_2\, moderate + \delta_3\, heavy \\ {}+ \beta_2\, educ + \beta_3\, exper + \beta_4\, exper^2 + \beta_5\, female + u"
        "\n\\end{gathered}\n\\]",
    ),
    # 强化题 3 方差合成：单行过长（约 15pt）
    (
        r"\[ \widehat{\Var}(\hat\delta_0 + 10\hat\delta_1) = 0.04 + 10^2 \times 0.0004 + 2 \times 10 \times (-0.0038) = 0.04 + 0.04 - 0.076 = \mathbf{0.004} \]",
        "\\[\n\\begin{gathered}\n"
        r"\widehat{\Var}(\hat\delta_0 + 10\hat\delta_1) = 0.04 + 10^2 \times 0.0004 + 2 \times 10 \times (-0.0038) \\ = 0.04 + 0.04 - 0.076 = \mathbf{0.004}"
        "\n\\end{gathered}\n\\]",
    ),
    # 考前速查卡总表：末两行第 2 列内联公式宽于栏宽（约 23pt），各拆为多行
    (
        r"& $\Prob(y=1\mid x) = \beta_0 + \sum \beta_j x_j$\\ $\Var(y\mid x) = p(x)[1-p(x)]$ &",
        r"& $\Prob(y=1\mid x) = \beta_0$\\ ${}+ \sum \beta_j x_j$\\ $\Var(y\mid x) = p(x)[1-p(x)]$ &",
    ),
    (
        r"& $\Delta \bar y = \beta_1 + [\E(u\mid d=1) - \E(u\mid d=0)]$ &",
        r"& $\Delta \bar y = \beta_1$\\ ${}+ [\E(u\mid d=1)$\\ ${}- \E(u\mid d=0)]$ &",
    ),
    # 式 (7.15) 标准误行：`交互项` 三个汉字落在 gathered 数学环境里（无 \text 包裹），
    # 会以 cmr10 缺字形式渲染成空白。补上 \text{}，字符本身不变。
    (
        r"comphome\,(0.009),\; 交互项\,(0.019)",
        r"comphome\,(0.009),\; \text{交互项}\,(0.019)",
    ),
    # 作业 7.2 第 2 个回归方程：内联公式宽约 642pt，远超 keyBox 内可用行宽（约 425pt），
    # TeX 强行断行后留下 badness 10000 的极松散行。改为展示式两行（male 之后断开），
    # 公式内容、数值、顺序全部不变。
    (
        r"\item $\widehat{\log(bwght)} = 4.65 - 0.0052\, cigs + 0.0110\,\log(faminc) + 0.017\, parity + 0.034\, male + 0.045\, white - 0.0030\, motheduc + 0.0032\, fatheduc$",
        "\\item \\[\n\\begin{gathered}\n"
        r"\widehat{\log(bwght)} = 4.65 - 0.0052\, cigs + 0.0110\,\log(faminc) + 0.017\, parity + 0.034\, male \\ {}+ 0.045\, white - 0.0030\, motheduc + 0.0032\, fatheduc"
        "\n\\end{gathered}\n\\]",
    ),
]


def post_fix(s):
    miss = 0
    for old, new in POST_FIXES:
        if old in s:
            s = s.replace(old, new, 1)
        else:
            miss += 1
            print("  [warn] post-fix 未命中:", old[:64])
    if miss == 0:
        print("  post-fix: %d 处公式断行补丁全部命中" % len(POST_FIXES))
    return s


def main():
    r = Renderer()
    body = r.render(lines)
    body = post_fix(body)
    stripped = [x for x in r.dedup_log if not str(x[0]).startswith("MISMATCH")]
    mism = [x for x in r.dedup_log if str(x[0]).startswith("MISMATCH")]
    print("  标题去重编号: %d 处去掉 Markdown 自带编号前缀，%d 处编号不一致（已保留原样）"
          % (len(stripped), len(mism)))
    for x in mism:
        print("    [warn]", x)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, "w", encoding="utf-8").write(body)
    print("written", OUT, len(body), "chars")


if __name__ == "__main__":
    main()
