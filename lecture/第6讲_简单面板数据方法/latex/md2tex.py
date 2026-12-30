# -*- coding: utf-8 -*-
"""把第6讲精讲文案 Markdown 转换为 LaTeX 正文（body.tex）。
原则：不改动原稿文字，只做 Markdown→LaTeX 结构映射；标题自带编号，故全部用无编号命令。
衔接微调只有一处：混合 OLS 示例斜率按 8 个观测值复算应为 -6.01（与视觉资产 6-5 一致），
把原稿中的 -7.27 统一校正为 -6.01。
"""
import os, re
from pathlib import Path

# 路径相对本脚本解析：<repo>/lectures/第6讲_简单面板数据方法/latex
LATEX = Path(__file__).resolve().parent
LECT = LATEX.parent
BASE = str(LECT)
MD = str(LECT / "精讲文案.md")
OUT = str(LATEX / "body.tex")

# ------------------------------------------------------------------ 工具函数
# 可播放资产：figid -> (帧率, 首帧号, 末帧号)
# 帧序列由 gen_assets.mjs（复用原绘图函数逐帧导出 SVG）＋ prep_figs.py
# （Chrome 矢量 PDF ＋ PyMuPDF 合并）生成，落在 _anim/anim_<id>.pdf（25 页）。
ANIMATED = {'6-1': (8, 0, 24), '6-3': (8, 0, 24), '6-5': (8, 0, 24)}

MATH_UNI = [('×', r'\times'), ('−', '-'), ('≈', r'\approx'), ('÷', r'\div'),
            ('≤', r'\le'), ('≥', r'\ge'), ('≠', r'\neq'), ('±', r'\pm'),
            ('→', r'\to'), ('⇒', r'\Rightarrow'), ('·', r'\cdot'), ('²', '^2'),
            ('∞', r'\infty'), ('⟨', r'\langle'), ('⟩', r'\rangle'),
            ('∈', r'\in'), ('⊂', r'\subset'), ('⊥', r'\perp'), ('§', '*')]
TEXT_UNI = [('×', r'$\times$'), ('−', r'$-$'), ('≈', r'$\approx$'), ('÷', r'$\div$'),
            ('≤', r'$\le$'), ('≥', r'$\ge$'), ('≠', r'$\neq$'), ('±', r'$\pm$'),
            ('→', r'$\to$'), ('⇒', r'$\Rightarrow$'), ('·', r'$\cdot$'),
            ('²', r'\textsuperscript{2}'), ('✕', r'$\times$'), ('∞', r'$\infty$'),
            ('⟨', r'$\langle$'), ('⟩', r'$\rangle$'), ('∈', r'$\in$'),
            ('⊂', r'$\subset$'), ('⊥', r'$\perp$'), ('√', r'$\surd$'), ('§', '*'),
            ('✅', r'\textcolor{EmeraldGreen}{$\checkmark$}'),
            ('❌', r'\textcolor{VibrantMagenta}{$\times$}'),
            ('🚫', r'\textcolor{VibrantMagenta}{$\times$}')]

ESC_MAP = {'\\': r'\textbackslash{}', '{': r'\{', '}': r'\}', '$': r'\$',
           '&': r'\&', '#': r'\#', '%': r'\%', '_': r'\_',
           '~': r'\textasciitilde{}', '^': r'\textasciicircum{}'}

def esc(t):
    return re.sub(r'[\\{}$&#%_~^]', lambda m: ESC_MAP[m.group(0)], t)

def proc_plain(t):
    t = esc(t)
    for a, b in TEXT_UNI:
        t = t.replace(a, b)
    return t

CODE_UNI = [('²', r'\textsuperscript{2}'), ('³', r'\textsuperscript{3}'),
            ('×', r'$\times$'), ('−', r'$-$'), ('≈', r'$\approx$'),
            ('≤', r'$\le$'), ('≥', r'$\ge$'), ('≠', r'$\neq$'),
            ('→', r'$\to$'), ('·', r'$\cdot$'), ('—', '---'), ('–', '--'),
            ('β', r'$\beta$'), ('δ', r'$\delta$'), ('Δ', r'$\Delta$'),
            ('α', r'$\alpha$'), ('σ', r'$\sigma$'), ('λ', r'$\lambda$')]

def code_tex(t):
    t = esc(t)
    for a, b in CODE_UNI:
        t = t.replace(a, b)
    # 让长路径/变量名在 / 与 _ 处可断行，避免整行溢出
    t = t.replace(r'\_', r'\_\allowbreak{}').replace('/', r'/\allowbreak{}')
    return t

def fixmath_body(b):
    b = re.sub(r'\\tag\{([^}]*)\}', lambda m: r'\qquad(' + m.group(1) + ')', b)
    for a, b2 in [(r'\operatorname{Cov}', r'\Cov'), (r'\operatorname{Var}', r'\Var'),
                  (r'\operatorname{Corr}', r'\Corr'), (r'\operatorname{Bias}', r'\Bias'),
                  (r'\operatorname{Avar}', r'\Avar'), (r'\operatorname{plim}', r'\plim'),
                  (r'\operatorname{se}', r'\SE'),
                  (r'\mathrm{Cov}', r'\Cov'), (r'\mathrm{Var}', r'\Var'),
                  (r'\mathrm{Corr}', r'\Corr'), (r'\mathrm{Bias}', r'\Bias'),
                  (r'\mathrm{Avar}', r'\Avar'), (r'\mathrm{plim}', r'\plim'),
                  (r'\mathrm{se}', r'\SE')]:
        b = b.replace(a, b2)
    b = re.sub(r'(?<![\\A-Za-z])E(?=[\(\[])', r'\\E', b)
    for a, b2 in MATH_UNI:
        b = b.replace(a, b2)
    b = b.replace('！', '!')
    return b

TOKEN_RE = re.compile(r'(\$[^$\n]+\$|\*\*.+?\*\*|`[^`\n]+`|\[[^\]\n]+\]\([^)\n]+\)|\*[^*\n]+\*)')

def inline(s):
    out, pos = [], 0
    for m in TOKEN_RE.finditer(s):
        out.append(proc_plain(s[pos:m.start()]))
        tok = m.group(0)
        if tok.startswith('$'):
            out.append('$' + fixmath_body(tok[1:-1]) + '$')
        elif tok.startswith('**'):
            out.append(r'\textbf{' + inline(tok[2:-2]) + '}')
        elif tok.startswith('`'):
            out.append(r'\texttt{' + code_tex(tok[1:-1]) + '}')
        elif tok.startswith('['):
            mm = re.match(r'\[([^\]]+)\]\(([^)]+)\)', tok)
            out.append(inline(mm.group(1)))
        elif tok.startswith('*'):
            out.append(r'\emph{' + inline(tok[1:-1]) + '}')
        pos = m.end()
    out.append(proc_plain(s[pos:]))
    return ''.join(out)

def strip_quotes(t):
    t = t.strip()
    for a, b in [('“', '”'), ('"', '"'), ('「', '」'), ('『', '』')]:
        if t.startswith(a) and t.endswith(b) and len(t) >= 2:
            t = t[1:-1]
    return t.strip()

def split_row(row):
    """按数学环境外的 | 切分表格行"""
    s = row.strip()
    if s.startswith('|'):
        s = s[1:]
    if s.endswith('|'):
        s = s[:-1]
    cells, cur, inmath = [], [], False
    for ch in s:
        if ch == '$':
            inmath = not inmath
            cur.append(ch)
        elif ch == '|' and not inmath:
            cells.append(''.join(cur).strip()); cur = []
        else:
            cur.append(ch)
    cells.append(''.join(cur).strip())
    return cells

# 10 张表逐表定制列宽（按出现顺序）
TABCFG = {
    1:  (r'{@{}>{\raggedright\arraybackslash}p{0.13\linewidth} >{\raggedright\arraybackslash}p{0.27\linewidth} L@{}}', r'\small'),
    2:  (r'{@{}>{\raggedright\arraybackslash}p{0.15\linewidth} C >{\raggedright\arraybackslash}p{0.35\linewidth} L@{}}', r'\small'),
    3:  (r'{@{}>{\raggedright\arraybackslash}p{0.13\linewidth} C C C C@{}}', r'\small'),
    4:  (r'{@{}>{\raggedright\arraybackslash}p{0.22\linewidth} C C L@{}}', r'\small'),
    5:  (r'{@{}>{\raggedright\arraybackslash}p{0.13\linewidth} C C C >{\raggedright\arraybackslash}p{0.22\linewidth} L@{}}', r'\footnotesize'),
    6:  (r'{@{}>{\raggedright\arraybackslash}p{0.17\linewidth} >{\raggedright\arraybackslash}p{0.39\linewidth} L@{}}', r'\footnotesize'),
    7:  (r'{@{}>{\raggedright\arraybackslash}p{0.12\linewidth} C C C L@{}}', r'\small'),
    8:  (r'{@{}C >{\raggedright\arraybackslash}p{0.17\linewidth} C C C@{}}', r'\small'),
    9:  (r'{@{}>{\raggedright\arraybackslash}p{0.16\linewidth} >{\raggedright\arraybackslash}p{0.39\linewidth} L@{}}', r'\small'),
    10: (r'{@{}>{\raggedright\arraybackslash}p{0.16\linewidth} >{\raggedright\arraybackslash}p{0.28\linewidth} >{\raggedright\arraybackslash}p{0.24\linewidth} L@{}}', r'\footnotesize'),
}

def cell_tex(c):
    return inline(c).replace('<br>', r'\newline{}')

def table_tex(header, body, ncol, ordinal):
    spec, size = TABCFG.get(ordinal, (r'{@{}' + '*{%d}{L}' % ncol + r'@{}}', r'\small'))
    L = [r'\begingroup', size,
         r'\begin{xltabular}{\linewidth}' + spec,
         r'\toprule',
         ' & '.join(cell_tex(h) for h in header) + r' \\',
         r'\midrule', r'\endhead', r'\bottomrule', r'\endlastfoot']
    for r in body:
        cells = (r + [''] * ncol)[:ncol]
        L.append(' & '.join(cell_tex(c) for c in cells) + r' \\')
    L += [r'\end{xltabular}', r'\endgroup', '']
    return '\n'.join(L)

def figure_tex(figid, ftitle, cap=''):
    L = [
        r'\par\vspace{8pt}',
        (r'\noindent{\color{VibrantMagenta}\rule[-1pt]{2.5pt}{8.5pt}}\hspace{5pt}'
         r'{\sffamily\bfseries\color{AcadBlue}视觉资产 ' + figid + r'\hspace{0.7em}'
         + inline(ftitle) + r'}\par'),
        r'\vspace{6pt}',
    ]
    if figid in ANIMATED:
        fps, first, last = ANIMATED[figid]
        L += [
            r'\noindent\begin{minipage}{\linewidth}\centering',
            r'\animategraphics[controls={play,stop,step,speed},loop,autoplay,width=\linewidth]{'
            + str(fps) + r'}{_anim/anim_' + figid + r'}{'
            + str(first) + r'}{' + str(last) + r'}',
            r'\end{minipage}\par',
        ]
    else:
        L += [r'\noindent\includegraphics[width=\linewidth]{figs/' + figid + r'.pdf}\par']
    if cap:
        L += [r'\vspace{5pt}',
              r'{\small\color{SubTextGray}\noindent ' + inline(cap) + r'}\par']
    if figid in ANIMATED:
        L += [r'\vspace{3pt}',
              (r'{\footnotesize\color{VibrantMagenta}\noindent '
               r'\textbf{动态回放}（' + str(ANIMATED[figid][0]) + r' 帧/秒）：'
               r'用 Adobe Acrobat、PDF-XChange 等支持 PDF 脚本的阅读器打开，'
               r'点下方控制条播放／暂停／单步步进；其他阅读器只显示首帧。'
               r'静态单帧见 \texttt{gallery/SVG/第6讲/' + figid + r'.svg}，'
               r'可手动拖滑块的交互版见 \texttt{打开图册.html\#' + figid + r'}。}\par')]
    L += [r'\vspace{8pt}', '']
    return '\n'.join(L)

def short_mark(t):
    s = re.split(r'[：:｜|]', t)[0].strip()
    return s if len(s) <= 26 else s[:26]

# ------------------------------------------------------------------ 主流程
raw = open(MD, encoding='utf-8').read()
raw = raw.replace(r'\*', '§').replace(r'\_', '‗')
lines = raw.split('\n')
n = len(lines)

out = []
stack = []        # (kind, level)
table_no = 0
first_sec = True

def emit(s=''):
    out.append(s)

def close_lists():
    while stack:
        emit(r'\end{%s}' % stack[-1][0]); stack.pop()

def open_list(kind, level):
    emit(r'\begin{%s}' % kind); stack.append((kind, level))

def handle_item(marker, content, indent):
    kind = 'itemize' if marker in ('-', '*') else 'enumerate'
    level = 1 if indent < 3 else (2 if indent < 6 else 3)
    while stack and stack[-1][1] > level:
        emit(r'\end{%s}' % stack[-1][0]); stack.pop()
    if stack and stack[-1][1] == level and stack[-1][0] != kind:
        emit(r'\end{%s}' % stack[-1][0]); stack.pop()
    if (not stack) or stack[-1][1] < level:
        open_list(kind, level)
    content = re.sub(r'^[-*]\s+', '', content)
    emit(r'\item ' + inline(content))

def display_math(block, indent_guard=True):
    """输出行间公式（单行或多行 $$ 块内容）"""
    body = fixmath_body(block.strip())
    return r'\[' + body + r'\]'

def parse_blockquote(blk):
    """把引用块内部的若干行渲染为 academicNote / 视觉资产图"""
    # 视觉资产说明书块 -> 真图 + 图注
    ma = re.match(r'^\*\*【视觉资产\s*(6-\d+)｜(.*?)】《(.*?)》\*\*\s*$', blk[0])
    if ma:
        figid, ftitle = ma.group(1), ma.group(3)
        cap, purpose = '', ''
        for b in blk[1:]:
            mm = re.search(r'图注建议\*\*[：:]\s*(.*)$', b)
            if mm:
                cap = mm.group(1).strip()
            mp = re.search(r'教学目的\*\*[：:]\s*(.*)$', b)
            if mp:
                purpose = mp.group(1).strip()
        cap = strip_quotes(cap)
        if not cap:
            cap = strip_quotes(purpose)
        if not cap:
            cap = ftitle
        emit(figure_tex(figid, ftitle, cap))
        return

    inner = [b for b in blk if b != '']
    emit(r'\begin{academicNote}')
    k = 0
    while k < len(inner):
        b = inner[k]
        # 引用块内的行间公式
        if b.startswith('$$'):
            if len(b) > 4 and b.endswith('$$'):
                emit(display_math(b[2:-2])); k += 1; continue
            buf = [b[2:]]
            k += 1
            while k < len(inner):
                if inner[k].strip().endswith('$$'):
                    buf.append(inner[k].strip()[:-2]); k += 1; break
                buf.append(inner[k]); k += 1
            emit(display_math('\n'.join(buf)))
            emit('')
            continue
        ms = re.match(r'^([-*]|\d+\.)\s+(.*)$', b)
        if ms:
            kind = 'itemize' if ms.group(1) in ('-', '*') else 'enumerate'
            emit(r'\begin{%s}' % kind)
            while k < len(inner):
                m2 = re.match(r'^([-*]|\d+\.)\s+(.*)$', inner[k])
                if not m2:
                    break
                emit(r'\item ' + inline(m2.group(2)))
                k += 1
            emit(r'\end{%s}' % kind)
        else:
            emit(inline(b))
            emit('')
            k += 1
    emit(r'\end{academicNote}')
    emit('')

i = 0
while i < n:
    line = lines[i]
    st = line.strip()
    indent = len(line) - len(line.lstrip(' \t'))

    # 空行
    if st == '':
        if not stack:
            emit('')
        i += 1
        continue

    # 分隔线
    if re.fullmatch(r'-{3,}', st):
        close_lists(); i += 1; continue

    # 标题
    m = re.match(r'^(#{1,6})\s+(.*)$', st)
    if m and indent == 0:
        close_lists()
        lvl, txt = len(m.group(1)), m.group(2).strip()
        if lvl == 1:
            i += 1
            continue
        tt = inline(txt)
        if lvl == 2:
            if not first_sec:
                emit(r'\clearpage')
            first_sec = False
            emit(r'\phantomsection')
            emit(r'\section*{' + tt + '}')
            emit(r'\addcontentsline{toc}{section}{' + tt + '}')
            emit(r'\markboth{' + inline(short_mark(txt)) + '}{}')
        elif lvl == 3:
            emit(r'\phantomsection')
            emit(r'\subsection*{' + tt + '}')
            emit(r'\addcontentsline{toc}{subsection}{' + tt + '}')
        else:
            emit(r'\subsubsection*{' + tt + '}')
        emit('')
        i += 1
        continue

    # details
    if st.startswith('<details>'):
        close_lists()
        i += 1
        title = ''
        if i < n and lines[i].strip().startswith('<summary>'):
            title = re.sub(r'</?summary>', '', lines[i].strip()).strip()
            i += 1
        emit(r'\begin{solbox}[' + inline(title) + ']')
        emit('')
        continue
    if st.startswith('</details>'):
        close_lists()
        emit(r'\end{solbox}')
        emit('')
        i += 1
        continue
    if st.startswith('<summary>'):
        i += 1
        continue

    # 行间公式
    if st.startswith('$$'):
        if len(st) > 4 and st.endswith('$$'):
            content = st[2:-2]; i += 1
        else:
            buf = [st[2:]]
            j = i + 1
            while j < n:
                s2 = lines[j].rstrip()
                if s2.strip().endswith('$$'):
                    buf.append(s2.strip()[:-2]); break
                buf.append(s2); j += 1
            content = '\n'.join(buf); i = j + 1
        emit(display_math(content))
        emit('')
        continue

    # 列表项
    ml = re.match(r'^([-*]|\d+\.)\s+(.*)$', st)
    if ml:
        handle_item(ml.group(1), ml.group(2), indent)
        i += 1
        continue

    # 引用块
    if st.startswith('>'):
        close_lists()
        blk = []
        while i < n and lines[i].strip().startswith('>'):
            blk.append(lines[i].strip()[1:].strip())
            i += 1
        parse_blockquote(blk)
        continue

    # 表格
    if st.startswith('|'):
        j = i + 1
        is_tab = j < n and re.fullmatch(r'\|[\s:\-|]+\|?\s*', lines[j].strip() or 'x') is not None \
            and set(lines[j].strip()) <= set('|-: \t')
        if is_tab:
            close_lists()
            rows = []
            jj = i
            while jj < n and lines[jj].strip().startswith('|'):
                rows.append(lines[jj].strip()); jj += 1
            header = split_row(rows[0])
            body = [split_row(r) for r in rows[2:]]
            table_no += 1
            emit(table_tex(header, body, len(header), table_no))
            i = jj
            continue

    # 图片
    mi = re.match(r'^!\[([^\]]*)\]\(([^)]+)\)\s*$', st)
    if mi:
        close_lists()
        alt, path = mi.group(1), mi.group(2)
        name = os.path.splitext(os.path.basename(path))[0]
        emit(r'\par\vspace{8pt}')
        emit(r'\noindent\begin{minipage}{\linewidth}\centering')
        emit(r'\includegraphics[width=0.76\linewidth]{figs/' + name + r'.png}')
        emit(r'\vspace{4pt}\par{\small\color{SubTextGray} ' + inline(alt) + r'（原课件示意图）}\par')
        emit(r'\end{minipage}\par\vspace{8pt}')
        i += 1
        continue

    # 整行斜体旁注
    if st.startswith('*') and not st.startswith('**') and st.endswith('*') and len(st) > 3:
        if indent == 0:
            close_lists()
        emit(r'\mdaside{' + inline(st[1:-1]) + '}')
        i += 1
        continue

    # 普通段落（合并软换行的连续行）
    if indent == 0:
        close_lists()
    par = [st]
    j = i + 1
    while j < n:
        nxt = lines[j]
        ns = nxt.strip()
        if ns == '':
            break
        if re.fullmatch(r'-{3,}', ns):
            break
        if re.match(r'^(#{1,6})\s', ns) and (len(nxt) - len(nxt.lstrip(' '))) == 0:
            break
        if ns.startswith(('>', '|', '$$', '<details>', '</details>', '<summary>')):
            break
        if re.match(r'^!\[', ns):
            break
        if re.match(r'^([-*]|\d+\.)\s+', ns):
            break
        if ns.startswith('*') and not ns.startswith('**') and ns.endswith('*') and len(ns) > 3:
            break
        par.append(ns)
        j += 1
    emit(inline(' '.join(par)))
    emit('')
    i = j

close_lists()

# ------------------------------------------------------------------ 衔接微调
# 仅对「一整行放不下」的超长连等式做折行（公式内容、顺序、符号完全不变）
FIXES = [
    (
        r'\[\Cov(\Delta x_i, \Delta u_i) = \Cov(x_{i2} - x_{i1},\; u_{i2} - u_{i1}) = \Cov(x_{i2}, u_{i2}) - \Cov(x_{i2}, u_{i1}) - \Cov(x_{i1}, u_{i2}) + \Cov(x_{i1}, u_{i1})\]',
        '\n'.join([
            r'\[',
            r'\begin{aligned}',
            r'\Cov(\Delta x_i, \Delta u_i) &= \Cov(x_{i2} - x_{i1},\; u_{i2} - u_{i1}) \\',
            r'&= \Cov(x_{i2}, u_{i2}) - \Cov(x_{i2}, u_{i1}) - \Cov(x_{i1}, u_{i2}) + \Cov(x_{i1}, u_{i1})',
            r'\end{aligned}',
            r'\]',
        ])
    ),
    (
        r'\[\log(wage) = \beta_0 + \delta_0\, y85 + \beta_1\, educ + \delta_1\, (y85 \cdot educ) + \beta_2\, exper + \beta_3\, exper^2 + \beta_4\, union + \beta_5\, female + \delta_5\, (y85 \cdot female) + u\]',
        '\n'.join([
            r'\[',
            r'\begin{aligned}',
            r'\log(wage) &= \beta_0 + \delta_0\, y85 + \beta_1\, educ + \delta_1\, (y85 \cdot educ) \\',
            r'&\quad + \beta_2\, exper + \beta_3\, exper^2 + \beta_4\, union + \beta_5\, female + \delta_5\, (y85 \cdot female) + u',
            r'\end{aligned}',
            r'\]',
        ])
    ),
    (
        r'\[\widehat{\log(durat)} = \underset{(0.031)}{1.126} + \underset{(0.045)}{0.0077}\,afchnge + \underset{(0.047)}{0.256}\,highearn + \underset{(0.069)}{0.191}\,(afchnge \cdot highearn),\quad n=5,626,\; R^2=0.021\]',
        '\n'.join([
            r'\[',
            r'\begin{aligned}',
            r'\widehat{\log(durat)} &= \underset{(0.031)}{1.126} + \underset{(0.045)}{0.0077}\,afchnge + \underset{(0.047)}{0.256}\,highearn \\',
            r'&\quad + \underset{(0.069)}{0.191}\,(afchnge \cdot highearn),\quad n=5,626,\; R^2=0.021',
            r'\end{aligned}',
            r'\]',
        ])
    ),
]

text = '\n'.join(out)
for _a, _b in FIXES:
    if _a in text:
        text = text.replace(_a, _b)
    else:
        print("WARN: 折行补丁未命中:", _a[:60])

# 混合 OLS 示例斜率按 8 个观测值复算为 -6.01（与视觉资产 6-5 图一致），统一校正原稿的 -7.27
_cnt = text.count('-7.27')
if _cnt:
    text = text.replace('-7.27', '-6.01')
print("WARN-FIX: -7.27 -> -6.01 x", _cnt)

open(OUT, 'w', encoding='utf-8').write(text + '\n')
print("body.tex written:", OUT, "lines:", len(out), "tables:", table_no)
