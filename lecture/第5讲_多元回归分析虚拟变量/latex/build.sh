#!/usr/bin/env bash
# ============================================================
#  Lecture 5 LaTeX notes - full build
#  [1/6] export animation frames (Node)
#  [2/6] frames -> multi-page vector PDFs (Chrome via Python)
#  [3/6] static SVGs -> vector PDFs (Chrome via Python)
#  [4/6] Markdown -> body.tex
#  [5/6] xelatex x3
#  [6/6] QA report
#  Run:  bash build.sh   (from this directory)
# ============================================================
set -e
cd "$(dirname "$0")"
PY="${PY:-python3}"
NODE="${NODE:-node}"
if [ -n "$TEXBIN" ]; then export PATH="$TEXBIN:$PATH"; fi

mkdir -p build

echo "[1/6] exporting animation frames ..."
"$NODE" export_frames.mjs > build/frames.txt 2>&1

echo "[2/6] frames -> multi-page vector PDFs ..."
"$PY" scripts/make_pdf_assets.py > build/anim_assets.txt 2>&1

echo "[3/6] static SVG -> vector PDF ..."
"$PY" scripts/svg2pdf.py > build/static_assets.txt 2>&1

echo "[4/6] markdown -> body.tex ..."
"$PY" scripts/md2tex.py > build/md2tex.txt 2>&1

echo "[5/6] xelatex x3 ..."
for i in 1 2 3; do
  xelatex -interaction=nonstopmode main.tex > "build/pass$i.txt" 2>&1 || true
  echo "  pass $i done"
done

echo "[6/6] QA ..."
"$PY" scripts/qa.py --nocompile 2>/dev/null

echo
echo "PDF: $PWD/main.pdf"
