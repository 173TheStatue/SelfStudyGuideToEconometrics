# -*- coding: utf-8 -*-
"""扫描 body.tex，找出落在数学模式内的中日韩字符（会以 cmr10 缺字形式渲染为空）。"""
import io, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.normpath(os.path.join(HERE, "..", "body.tex"))
s = io.open(SRC, encoding="utf-8").read()

# 仅扫描正文（\begin{document} 之后由 main.tex 引入），这里整份即正文
MATH_ENV = re.compile(r"\\(?:begin|end)\{(equation|gathered|aligned|align|array|"
                      r"cases|matrix|pmatrix|bmatrix|split|multline)\*?\}")

CJK = re.compile(r"[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]")

i = 0
depth = 0          # $...$ 内联数学深度
env_stack = []
hits = []
n = len(s)
TEXTCMD = re.compile(r"\\(?:text|textrm|textit|textnormal|mbox|hbox|intertext)\s*\{")
while i < n:
    ch = s[i]
    if ch == "\\":
        m = MATH_ENV.match(s, i)
        if m:
            if m.group(0).startswith("\\begin"):
                env_stack.append("math")
            elif env_stack:
                env_stack.pop()
            i = m.end()
            continue
        # \text{...} 之类的盒子：跳过整段（其内部用文本字体，不会缺字）
        m = TEXTCMD.match(s, i)
        if m and (depth or env_stack):
            j = m.end()
            level = 1
            while j < n and level:
                if s[j] == "\\":
                    j += 2
                    continue
                if s[j] == "{":
                    level += 1
                elif s[j] == "}":
                    level -= 1
                j += 1
            i = j
            continue
        # 跳过转义序列
        j = i + 1
        if j < n and s[j].isalpha():
            while j < n and s[j].isalpha():
                j += 1
        else:
            j += 1
        i = j
        continue
    if ch == "$":
        # 判断 $$ 还是 $
        if s.startswith("$$", i):
            i += 2
        else:
            depth ^= 1
            i += 1
        continue
    if (depth or env_stack) and CJK.match(ch):
        ctx = s[max(0, i - 70):i + 40].replace("\n", "\\n")
        hits.append((i, ch, s[:i].count("\n") + 1, ctx))
        i += 1
        continue
    i += 1

print("数学模式内 CJK 字符数:", len(hits))
for pos, ch, ln, ctx in hits:
    print("  line %-5d %s   ...%s..." % (ln, ch, ctx))
