#!/usr/bin/env bash
# ============================================================
#  Lecture 2 LaTeX notes - full build
#  [1/4] export animation frames (Node)   [2/4] SVG -> vector PDF (Python)
#  [3/4] xelatex x3                       [4/4] publish PDF
#  Run:  bash build.sh   (from this directory)
# ============================================================
set -e
cd "$(dirname "$0")"
PY="${PY:-python3}"
NODE="${NODE:-node}"
mkdir -p build

echo "[1/4] exporting animation frames ..."
"$NODE" export_frames.mjs > build/frames.txt 2>&1

echo "[2/4] SVG -> vector PDF ..."
"$PY" make_pdf_assets.py > build/assets.txt 2>&1

for i in 1 2 3; do
  echo "[3/4] xelatex pass $i ..."
  xelatex -interaction=nonstopmode -halt-on-error \
          -output-directory=build main.tex > "build/pass$i.txt" 2>&1
done

echo "[4/4] publishing PDF ..."
"$PY" publish.py

echo
echo "pages: $(grep -o 'Output written on build/main.pdf ([0-9]*' build/pass3.txt | grep -o '[0-9]*$')"
echo "errors: $(grep -c '^!' build/pass3.txt || true)"
