# -*- coding: utf-8 -*-
"""
md2tex.py —— 把《第3讲_多元回归分析估计_精讲文案.md》转换为
Swiss Modernist Grid 版式的 XeLaTeX 源码（body 部分）。

设计原则：尽量不改动 Markdown 原文，只做机械映射与细节微调。
"""
import os
import re
from pathlib import Path

# 路径相对本脚本解析：<repo>/lectures/第3讲_多元回归分析估计/latex/scripts
HERE = Path(__file__).resolve().parent
LATEX = HERE.parent
LECT = LATEX.parent
BASE = str(LECT)
MD = str(LECT / "精讲文案.md")
OUT_BODY = str(HERE / "body.tex")
OUT_TEX = str(LATEX / "main.tex")
FIGDIR = "figures"

# ------------------------------------------------------------------ 数学算子规范化
def mathfix(s):
    s = re.sub(r"\\mathbb\{E\}", r"\\E", s)
    s = (s.replace(r"\mathrm{Var}", r"\Var")
          .replace(r"\mathrm{Cov}", r"\Cov")
          .replace(r"\mathrm{Bias}", r"\Bias")
          .replace(r"\mathrm{MSE}", r"\MSE")
          .replace(r"\mathrm{SE}", r"\SE"))
    # 裸 E( / E[ / E\bigl[  ->  \E
    s = re.sub(r"(?<![\\A-Za-z])E(?=\s*(?:\\bigl|\\Bigl|\\left)?\s*[\(\[\{])", r"\\E", s)
    return s


PH = {}          # 占位符 -> 还原内容
_dsp = [0]
_inl = [0]
_cod = [0]


def stash(kind, content):
    if kind == "dsp":
        tok = "@@DSP%d@@" % _dsp[0]
        _dsp[0] += 1
        PH[tok] = "\n\\[\n%s\n\\]\n" % mathfix(content.strip())
    elif kind == "inl":
        tok = "@@INL%d@@" % _inl[0]
        _inl[0] += 1
        PH[tok] = "$%s$" % mathfix(content)
    else:
        tok = "@@COD%d@@" % _cod[0]
        _cod[0] += 1
        PH[tok] = "\\texttt{%s}" % escape(content)
    return tok


ESC_MAP = {
    "\\": "\\textbackslash{}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}",
    "%": "\\%", "&": "\\&", "#": "\\#", "_": "\\_", "{": "\\{", "}": "\\}",
    "$": "\\$",
}


def escape(s):
    return re.sub(r"[\\~^%&#_{}$]", lambda m: ESC_MAP[m.group(0)], s)


def protect(text):
    """先抽出所有数学与行内代码，返回处理后的整篇文本。"""
    text = re.sub(r"\$\$(.+?)\$\$", lambda m: stash("dsp", m.group(1)), text, flags=re.S)
    text = re.sub(r"\$([^\$\n]+?)\$", lambda m: stash("inl", m.group(1)), text)
    text = re.sub(r"`([^`\n]+)`", lambda m: stash("cod", m.group(1)), text)
    return text


def escape_doc(text):
    """逐行转义，但保护行首的结构标记（# 标题 / > 引用 / 列表 / 管道表）。"""
    res = []
    for line in text.split("\n"):
        m = re.match(r"^((?:>\s*)*#{1,6}\s)(.*)$", line)
        if m:
            res.append(m.group(1) + escape(m.group(2)))
            continue
        m2 = re.match(r"^((?:>\s*)*)(#{1,6}\s)(.*)$", line)
        if m2:
            res.append(m2.group(1) + m2.group(2) + escape(m2.group(3)))
            continue
        res.append(escape(line))
    return "\n".join(res)


def restore(s):
    for tok, val in PH.items():
        s = s.replace(tok, val)
    return s


def inline(s):
    """行内文本：已 escape 过，只需处理粗体/斜体与特殊符号。"""
    s = s.replace("┐", "\\ensuremath{\\urcorner}")
    s = re.sub(r"\*\*(.+?)\*\*", r"\\textbf{\1}", s, flags=re.S)
    s = re.sub(r"(?<!\*)\*([^*\n]+?)\*(?!\*)", r"\\emph{\1}", s)
    return s


# ------------------------------------------------------------------ 结构渲染
BLOCK_START = re.compile(
    r"^(#{1,4}\s|>|\||<details>|---\s*$|@@DSP|"
    r"\s*([-*+]\s|\d+[.)]\s))"
)


def is_block_start(l):
    s = l.strip()
    if s == "" or s == "---":
        return True
    if s.startswith("#") or s.startswith(">") or s.startswith("|") or s.startswith("<details>"):
        return True
    if s.startswith("@@DSP"):
        return True
    if re.match(r"^([-*+]|\d+[.)])\s+", s):
        return True
    return False


def strip_pipe_list(l):
    return re.sub(r"^>\s?", "", l)


def render_table(lines, i, out):
    """Markdown 管道表 -> booktabs / tabularx。"""
    rows = []
    while i < len(lines) and lines[i].strip().startswith("|"):
        rows.append(lines[i].strip())
        i += 1
    if len(rows) < 2:
        return i
    def cells(r):
        r = r.strip()
        if r.startswith("|"):
            r = r[1:]
        if r.endswith("|"):
            r = r[:-1]
        return [c.strip() for c in r.split("|")]
    sep = cells(rows[1])
    aligns = []
    for c in sep:
        c = c.strip()
        if c.startswith(":") and c.endswith(":"):
            aligns.append("c")
        elif c.endswith(":"):
            aligns.append("r")
        else:
            aligns.append("l")
    header = cells(rows[0])
    body = [cells(r) for r in rows[2:]]
    ncol = max([len(header)] + [len(b) for b in body])
    while len(header) < ncol:
        header.append("")
    body = [b + [""] * (ncol - len(b)) for b in body]
    while len(aligns) < ncol:
        aligns.append("l")

    widths = []
    for c in range(ncol):
        mx = max([len(re.sub(r"@@\w+\d+@@", "X", r[c])) for r in body + [header]])
        widths.append(mx)
    longcol = [w > 16 for w in widths]
    use_tabx = any(longcol)

    spec = []
    for c in range(ncol):
        if longcol[c]:
            spec.append({"l": "L", "c": "Y", "r": "R"}[aligns[c]])
        else:
            spec.append({"l": "l", "c": "c", "r": "r"}[aligns[c]])
    spec = "".join(spec)

    fs = "\\small" if ncol >= 5 else "\\footnotesize" if ncol >= 4 else "\\small"
    out.append("\\begin{center}")
    out.append(fs)
    out.append("\\setlength{\\tabcolsep}{%dpt}" % (5 if ncol >= 5 else 7))
    out.append("\\arrayrulecolor{AcadBlue}")
    if use_tabx:
        out.append("\\begin{tabularx}{\\linewidth}{%s}" % spec)
    else:
        out.append("\\begin{tabular}{%s}" % spec)
    out.append("\\toprule[1.1pt]")
    out.append(" & ".join(inline(c) for c in header) + " \\\\")
    out.append("\\midrule[0.55pt]")
    for b in body:
        out.append(" & ".join(inline(c) for c in b) + " \\\\")
    out.append("\\bottomrule[1.1pt]")
    out.append("\\end{tabularx}" if use_tabx else "\\end{tabular}")
    out.append("\\end{center}")
    return i


ASSET_RE = re.compile(r"^\*\*【视觉资产\s*([0-9\-]+)｜(.*?)】《(.*?)》\*\*\s*$")

# 第 3 讲中在图册里标注「可播放」的资产（使用说明.md 的「播放」列）：
# 这些图有确定性的参数扫描，导出成多页 PDF 后用 animate 在 PDF 内原生回放。
ANIM = {"3-1", "3-4", "3-7", "3-9", "3-10"}
ANIM_FPS = 8
ANIM_FRAMES = 24


def find_caption(buf):
    for k, l in enumerate(buf):
        m = re.match(r"^\s*-\s*\*\*图注建议\*\*[：:]\s*(.*)$", l)
        if m:
            txt = m.group(1).strip()
            txt = txt.strip("“”\"'「」")
            return k, txt
    return -1, ""


def render_blockquote(lines, i, out):
    buf = []
    while i < len(lines) and lines[i].startswith(">"):
        buf.append(strip_pipe_list(lines[i]))
        i += 1
    while buf and buf[0].strip() == "":
        buf.pop(0)
    while buf and buf[-1].strip() == "":
        buf.pop()
    if not buf:
        return i

    m = ASSET_RE.match(buf[0].strip())
    if m:
        num, kind, name = m.group(1), m.group(2), m.group(3)
        ck, cap = find_caption(buf)
        rest = [l for k, l in enumerate(buf[1:], start=1) if k != ck]
        label = "fig:asset-%s" % num
        is_anim = num in ANIM
        out.append("\\begin{figure}[H]")
        out.append("\\centering")
        if is_anim:
            # 多页 PDF 逐帧动画。注意：animate 对多页 PDF 的 first/last 是
            # 0-based 的帧号（内部再转页码），写 {1}{24} 会丢掉第 1 页。
            out.append(
                "\\animategraphics[controls,autoplay,loop,width=0.96\\linewidth]"
                "{%d}{%s/anim_%s}{0}{%d}" % (ANIM_FPS, FIGDIR, num, ANIM_FRAMES - 1))
            out.append("\\caption{%s}" % inline(
                cap + "（逐帧动画：点下方控制条播放/暂停/逐步；需 Adobe Acrobat、"
                      "PDF-XChange 等阅读器，其他阅读器只显示首帧）"))
        else:
            out.append("\\includegraphics[width=\\linewidth]{%s/%s.pdf}" % (FIGDIR, num))
            out.append("\\caption{%s}" % inline(cap))
        out.append("\\label{%s}" % label)
        out.append("\\end{figure}")
        out.append("")
        title = "图 \\ref{%s}｜视觉资产 %s · %s《%s》" % (label, num, kind, name)
        out.append("\\begin{assetBox}[{%s}]" % inline(title))
        out.append("\\small")
        if is_anim:
            out.append(
                "\\textbf{动态回放}：本文档已内嵌逐帧动画，点图形底部控制条即可播放、"
                "暂停、单步；播放依赖 Adobe Acrobat / PDF-XChange 等支持 animate 宏包的阅读器，"
                "其他阅读器仅显示首帧。可拖滑块的交互版："
                "\\texttt{gallery/打开图册.html\\#%s}。"
                % (num,))
            out.append("")
        render_flow(rest, out)
        out.append("\\end{assetBox}")
        return i

    # 普通引用块
    first = buf[0].strip()
    mm = re.match(r"^\*\*(.{1,80}?)\*\*\s*[：:]?\s*(.*)$", first)
    title = ""
    body = buf
    if mm:
        plain = re.sub(r"@@\w+\d+@@", "X", mm.group(1))
        if len(plain) <= 42 and plain.strip():
            title = mm.group(1).strip().rstrip("：: ")
            tail = mm.group(2).strip()
            body = ([tail] if tail else []) + buf[1:]
    if not title:
        joined = [l for l in buf if l.strip()]
        if len(joined) <= 1 or len(re.sub(r"@@\w+\d+@@", "X", first)) > 42:
            head = first.strip()
            if head.startswith("注：") or head.startswith("注:"):
                title = "注 // NOTE"
            else:
                title = "核心追问 // KEY QUESTION"
            body = buf

    if "定理" in title:
        env = "academicThm"
    elif title.startswith("【") or title.startswith("原题") or "答案" in title:
        env = "academicDef"
    else:
        env = "academicNote"
    out.append("\\begin{%s}[{%s}]" % (env, inline(title)))
    render_flow(body, out)
    out.append("\\end{%s}" % env)
    return i


def render_details(lines, i, out):
    j = i + 1
    summary = "答案核对"
    if j < len(lines) and lines[j].strip().startswith("<summary>"):
        summary = re.sub(r"</?summary>", "", lines[j].strip()).strip()
        j += 1
    body = []
    while j < len(lines) and lines[j].strip() != "</details>":
        body.append(lines[j])
        j += 1
    out.append("\\begin{academicDef}[{%s}]" % inline(summary))
    out.append("\\small")
    render_flow(body, out)
    out.append("\\end{academicDef}")
    return j + 1


def render_list(lines, start, out):
    i = start
    n = len(lines)
    stack = []          # (indent, kind)
    while i < n:
        l = lines[i]
        m = re.match(r"^(\s*)([-*+]|\d+[.)])\s+(.*)$", l)
        if m:
            indent = len(m.group(1))
            kind = "enumerate" if m.group(2)[0].isdigit() else "itemize"
            while stack and indent < stack[-1][0]:
                out.append("\\end{%s}" % stack[-1][1])
                stack.pop()
            if not stack or indent > stack[-1][0]:
                out.append("\\begin{%s}" % kind)
                stack.append((indent, kind))
            elif kind != stack[-1][1]:
                out.append("\\end{%s}" % stack[-1][1])
                stack.pop()
                out.append("\\begin{%s}" % kind)
                stack.append((indent, kind))
            out.append("\\item %s" % inline(m.group(3).strip()))
            i += 1
            continue
        s = l.strip()
        if s == "":
            j = i + 1
            while j < n and lines[j].strip() == "":
                j += 1
            if j < n and (re.match(r"^\s+\S", lines[j]) or re.match(r"^\s*([-*+]|\d+[.)])\s+", lines[j])
                          or lines[j].strip().startswith("@@DSP")):
                out.append("")
                i += 1
                continue
            break
        if re.match(r"^\s+\S", l) or s.startswith("@@DSP"):
            out.append(inline(s))
            i += 1
            continue
        break
    while stack:
        out.append("\\end{%s}" % stack[-1][1])
        stack.pop()
    return i


def render_flow(lines, out, top=False):
    i = 0
    n = len(lines)
    in_numbered = [False]

    def emit_heading(level, txt):
        txt = inline(txt.strip())
        if level == 1:
            return
        if level == 2:
            if not top:
                out.append("\\clearpage")
            if txt.startswith("开篇导读") or out_blank(out):
                in_numbered[0] = False
                out.append("\\section*{%s}" % txt)
                out.append("\\addcontentsline{toc}{section}{%s}" % txt)
            else:
                in_numbered[0] = True
                out.append("\\section{%s}" % txt)
        elif level == 3:
            if in_numbered[0]:
                out.append("\\subsection{%s}" % txt)
            else:
                out.append("\\subsection*{%s}" % txt)
                out.append("\\addcontentsline{toc}{subsection}{%s}" % txt)
        else:
            out.append("\\subsubsection*{%s}" % txt)
            out.append("\\addcontentsline{toc}{subsubsection}{%s}" % txt)

    first_section = [True]

    while i < n:
        l = lines[i]
        s = l.strip()
        if s == "":
            out.append("")
            i += 1
            continue
        if s == "---":
            i += 1
            continue
        m = re.match(r"^(#{1,4})\s+(.*)$", l.strip())
        if m:
            level = len(m.group(1))
            if level == 2:
                if first_section[0]:
                    first_section[0] = False
                else:
                    out.append("\\clearpage")
                txt = inline(m.group(2).strip())
                if txt.startswith("开篇导读"):
                    in_numbered[0] = False
                    out.append("\\section*{%s}" % txt)
                    out.append("\\addcontentsline{toc}{section}{%s}" % txt)
                    # \tableofcontents 会把 running mark 设成“目录”，此处复位
                    raw = re.sub(r"@@\w+@@", "", m.group(2)).replace("*", "").replace("`", "").replace("$", "")
                    out.append("\\markboth{%s}{}" % raw.strip())
                else:
                    in_numbered[0] = True
                    out.append("\\section{%s}" % txt)
            elif level == 3:
                txt = inline(m.group(2).strip())
                if in_numbered[0]:
                    # Markdown 标题自带 "1.2 " 之类编号，与自动编号重复 → 剥掉
                    txt = re.sub(r"^\d+(?:\.\d+)+\s*", "", txt)
                    out.append("\\subsection{%s}" % txt)
                else:
                    out.append("\\subsection*{%s}" % txt)
                    out.append("\\addcontentsline{toc}{subsection}{%s}" % txt)
            elif level == 4:
                txt = inline(m.group(2).strip())
                out.append("\\subsubsection*{%s}" % txt)
                out.append("\\addcontentsline{toc}{subsubsection}{%s}" % txt)
            i += 1
            continue
        if s.startswith("|") and i + 1 < n and re.match(r"^\|[\s:\-|]+\|$", lines[i + 1].strip()):
            i = render_table(lines, i, out)
            continue
        if l.startswith(">"):
            i = render_blockquote(lines, i, out)
            continue
        if s.startswith("<details>"):
            i = render_details(lines, i, out)
            continue
        if re.match(r"^([-*+]|\d+[.)])\s+", s):
            i = render_list(lines, i, out)
            continue
        if s.startswith("@@DSP"):
            out.append(s)
            i += 1
            continue
        # 普通段落
        buf = []
        while i < n and lines[i].strip() != "" and not is_block_start(lines[i]):
            buf.append(lines[i].strip())
            i += 1
        if buf:
            out.append(inline("\n".join(buf)))
        else:
            i += 1
    return out


def out_blank(out):
    return True


# ------------------------------------------------------------------ 手工前言
PREFACE = r"""
\begin{academicNote}[{符号与维度约定速查 // NOTATION \& DIMENSIONS}]
本讲严格区分\textbf{标量、样本向量与设计矩阵}三类对象，所有统计算子统一采用空心大写体，
分数一律使用展示级比例（\texttt{\textbackslash dfrac} 风格），求和与极值算子的上下标强制置于正上正下方。
\begin{center}
\small
\setlength{\tabcolsep}{6pt}
\arrayrulecolor{AcadBlue}
\begin{tabularx}{\linewidth}{l L r}
\toprule[1.1pt]
\textbf{对象类型} & \textbf{记号} & \textbf{所属空间 / 维度} \\
\midrule[0.55pt]
标量（单个观测） & $y_i,\;x_{ij},\;u_i,\;\beta_j,\;\hat{r}_{i1}$ & $\mathbb{R}$ \\
参数向量 & $\boldsymbol{\beta} = (\beta_0,\beta_1,\dots,\beta_k)^{\mathrm{T}}$ & $\mathbb{R}^{k+1}$ \\
样本列向量 & $\mathbf{y},\;\mathbf{x}_j,\;\hat{\mathbf{u}},\;\hat{\mathbf{y}}$ & $\mathbb{R}^{n}$ \\
设计矩阵 & $\mathbf{X} = (\mathbf{1},\mathbf{x}_1,\dots,\mathbf{x}_k)$ & $\mathbb{R}^{n\times(k+1)}$ \\
投影算子 & $\mathbf{P} = \mathbf{X}(\mathbf{X}^{\mathrm{T}}\mathbf{X})^{-1}\mathbf{X}^{\mathrm{T}},\;\;\mathbf{M} = \mathbf{I}_n - \mathbf{P}$ & $\mathbb{R}^{n\times n}$ \\
统计算子 & $\E,\ \Var,\ \Cov,\ \Bias,\ \MSE,\ \SE$ & 空心大写体 \\
\bottomrule[1.1pt]
\end{tabularx}
\end{center}
\end{academicNote}
"""


def main():
    text = open(MD, encoding="utf-8").read()
    # 首行大标题不进入正文
    text = re.sub(r"^#\s+.*?\n", "", text, count=1)
    text = protect(text)
    text = escape_doc(text)

    lines = text.split("\n")
    out = []
    render_flow(lines, out)
    body = "\n".join(out)
    body = restore(body)
    body = re.sub(r"\n{4,}", "\n\n\n", body)
    open(OUT_BODY, "w", encoding="utf-8").write(body)

    pre = (HERE / "preamble.tex").read_text(encoding="utf-8")
    cov = (HERE / "cover.tex").read_text(encoding="utf-8")
    # 把《符号与维度约定》前置卡插在“开篇导读”之前（即“如何使用这份讲义”之后）
    msec = re.search(r"^\\section\*\{开篇导读", body, flags=re.M)
    if msec:
        body = body[:msec.start()] + PREFACE.strip() + "\n\n" + body[msec.start():]
    else:
        body = PREFACE.strip() + "\n\n" + body
    tex = pre + "\n" + cov + "\n" + body + "\n\n\\end{document}\n"
    open(OUT_TEX, "w", encoding="utf-8").write(tex)
    print("body lines:", len(out), "| chars:", len(body))
    print("dsp=%d inl=%d cod=%d" % (_dsp[0], _inl[0], _cod[0]))


if __name__ == "__main__":
    main()
