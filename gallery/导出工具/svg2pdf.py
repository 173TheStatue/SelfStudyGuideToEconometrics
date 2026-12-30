# -*- coding: utf-8 -*-
"""
svg2pdf.py —— 把 SVG 讲义图批量转成「矢量 PDF」，供 XeLaTeX 用 \\includegraphics 直接引用。

后端：Inkscape 命令行（--export-type=pdf）。
特点：输出单页矢量 PDF，文字保留为可选中文本、中文字体自动嵌入子集；
      颜色/线宽/透明与 SVG 原样一致，放大不失真。

用法（在本目录下）：
    python svg2pdf.py                       # 默认：../SVG -> ../PDF，全部转换
    python svg2pdf.py --only 第4讲           # 只转某一讲
    python svg2pdf.py --force               # 覆盖已存在的 PDF
    python svg2pdf.py --text-to-path        # 文字转为路径（彻底不依赖字体）
    python svg2pdf.py -j 4                  # 4 个进程并行
    python svg2pdf.py --svg-dir D:\\x --pdf-dir D:\\y
    python svg2pdf.py --list                # 只列出将要转换的文件
"""
import argparse
import os
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from shutil import which

HERE = os.path.dirname(os.path.abspath(__file__))

# Inkscape 候选位置（免安装版优先）
INK_CANDIDATES = [
    r"G:\Inkscape\app\bin\inkscape.com",
    r"C:\Program Files\Inkscape\bin\inkscape.com",
    r"C:\Program Files\Inkscape\inkscape.com",
    r"D:\Inkscape\app\bin\inkscape.com",
]


def find_inkscape(explicit=None):
    """定位 Inkscape 命令行程序。"""
    if explicit:
        if os.path.exists(explicit):
            return explicit
        sys.exit(f"[错误] 指定的 Inkscape 不存在：{explicit}")
    env = os.environ.get("INKSCAPE")
    if env and os.path.exists(env):
        return env
    for p in INK_CANDIDATES:
        if os.path.exists(p):
            return p
    for name in ("inkscape.com", "inkscape.exe", "inkscape"):
        p = which(name)
        if p:
            return p
    sys.exit(
        "[错误] 找不到 Inkscape。请安装 Inkscape，或用环境变量 INKSCAPE 指定：\n"
        "       set INKSCAPE=G:\\Inkscape\\app\\bin\\inkscape.com"
    )


def probe(exe):
    """确认可执行并取版本号。"""
    try:
        r = subprocess.run([exe, "--version"], capture_output=True, text=True, timeout=180)
        txt = (r.stdout or r.stderr or "").strip().splitlines()
        return txt[0] if txt else "(无输出)"
    except Exception as e:  # noqa: BLE001
        return f"(调用失败: {e})"


def convert_one(ink, svg, pdf, text_to_path=False, verbose=False):
    """转换单个文件。返回 (svg, pdf, ok, size, note)。"""
    os.makedirs(os.path.dirname(pdf), exist_ok=True)
    args = [ink, "--export-type=pdf", "--export-area-page",
            "--export-filename=" + pdf]
    if text_to_path:
        args.append("--export-text-to-path")
    args.append(svg)
    note = ""
    try:
        r = subprocess.run(args, capture_output=True, text=True, timeout=900)
        ok = os.path.exists(pdf) and os.path.getsize(pdf) > 500
        size = os.path.getsize(pdf) if ok else 0
        if not ok:
            err = (r.stderr or r.stdout or "").strip().splitlines()
            note = err[-1][:160] if err else f"rc={r.returncode}"
        elif verbose and r.stderr.strip():
            note = r.stderr.strip().splitlines()[-1][:100]
        return svg, pdf, ok, size, note
    except subprocess.TimeoutExpired:
        return svg, pdf, False, 0, "超时"
    except Exception as e:  # noqa: BLE001
        return svg, pdf, False, 0, str(e)[:160]


def collect(svg_dir, only=None):
    """递归收集 SVG 文件，返回 [(绝对路径, 相对路径)]。"""
    out = []
    for root, _dirs, files in os.walk(svg_dir):
        for f in sorted(files):
            if f.lower().endswith(".svg"):
                full = os.path.join(root, f)
                rel = os.path.relpath(full, svg_dir)
                if only and only not in rel:
                    continue
                out.append((full, rel))
    return out


def main():
    ap = argparse.ArgumentParser(
        description="SVG → 矢量 PDF 批量转换（Inkscape 后端）",
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    ap.add_argument("--svg-dir", default=os.path.normpath(os.path.join(HERE, "..", "SVG")),
                    help="SVG 源目录（默认 ../SVG）")
    ap.add_argument("--pdf-dir", default=os.path.normpath(os.path.join(HERE, "..", "PDF")),
                    help="PDF 输出目录（默认 ../PDF）")
    ap.add_argument("--only", default=None, help="只转换路径中包含该字符串的文件，如 第4讲")
    ap.add_argument("--force", action="store_true", help="覆盖已存在的 PDF")
    ap.add_argument("--text-to-path", action="store_true", help="把文字转成路径（不嵌入字体）")
    ap.add_argument("-j", "--jobs", type=int, default=4, help="并行进程数（默认 4）")
    ap.add_argument("--inkscape", default=None, help="显式指定 Inkscape 路径")
    ap.add_argument("--list", action="store_true", help="只列出待转换文件")
    ap.add_argument("-v", "--verbose", action="store_true", help="输出 Inkscape 的告警")
    args = ap.parse_args()

    svg_dir = os.path.abspath(args.svg_dir)
    pdf_dir = os.path.abspath(args.pdf_dir)
    if not os.path.isdir(svg_dir):
        sys.exit(f"[错误] SVG 目录不存在：{svg_dir}")

    jobs = collect(svg_dir, args.only)
    if not jobs:
        sys.exit(f"[提示] 在 {svg_dir} 下没找到符合条件的 .svg")

    if args.list:
        for full, rel in jobs:
            print(rel)
        print(f"\n共 {len(jobs)} 个文件")
        return

    ink = find_inkscape(args.inkscape)
    print(f"源目录：{svg_dir}")
    print(f"输出目录：{pdf_dir}")
    print(f"Inkscape：{ink}")
    print(f"版本：{probe(ink)}")
    print(f"任务数：{len(jobs)}，并行度：{args.jobs}\n")

    todo = []
    skipped = 0
    for full, rel in jobs:
        pdf = os.path.join(pdf_dir, os.path.splitext(rel)[0] + ".pdf")
        if os.path.exists(pdf) and not args.force:
            skipped += 1
            continue
        todo.append((full, pdf, rel))

    if skipped:
        print(f"[跳过] {skipped} 个已存在的 PDF（加 --force 可覆盖）\n")

    t0 = time.time()
    ok_n = fail_n = 0
    fails = []
    with ThreadPoolExecutor(max_workers=max(1, args.jobs)) as pool:
        futs = {pool.submit(convert_one, ink, full, pdf, args.text_to_path, args.verbose): rel
                for full, pdf, rel in todo}
        for i, fut in enumerate(as_completed(futs), 1):
            svg, pdf, ok, size, note = fut.result()
            name = os.path.relpath(svg, svg_dir)
            if ok:
                ok_n += 1
                print(f"[{i:>3}/{len(todo)}] OK   {name:<32} {size/1024:7.1f} KB"
                      + (f"   ({note})" if note else ""))
            else:
                fail_n += 1
                fails.append((name, note))
                print(f"[{i:>3}/{len(todo)}] FAIL {name:<32} {note}")

    dt = time.time() - t0
    print(f"\n完成：成功 {ok_n}，失败 {fail_n}，跳过 {skipped}，用时 {dt:.1f}s")
    if fails:
        print("\n失败清单：")
        for name, note in fails:
            print(f"  - {name}: {note}")
    print(f"\nPDF 位置：{pdf_dir}")


if __name__ == "__main__":
    main()
