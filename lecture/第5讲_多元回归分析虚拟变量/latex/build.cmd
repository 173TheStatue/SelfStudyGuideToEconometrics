@echo off
REM ============================================================
REM  Lecture 5 LaTeX notes - full build (Windows cmd wrapper)
REM  See build.sh for the pipeline description.
REM ============================================================
setlocal
set "HERE=%~dp0"
cd /d "%HERE%"

rem Python / Node 默认取 PATH 上的 python / node，可用环境变量 PY / NODE 覆盖
if not defined PY set "PY=python"
if not defined NODE set "NODE=node"
rem 若 xelatex 不在 PATH 上，可先 set TEXBIN=...\texlive\2026\bin\windows
if defined TEXBIN set "PATH=%TEXBIN%;%PATH%"

if not exist build mkdir build

echo [1/6] exporting animation frames ...
"%NODE%" export_frames.mjs > build\frames.txt 2>&1

echo [2/6] frames -^> multi-page vector PDFs ...
"%PY%" scripts\make_pdf_assets.py > build\anim_assets.txt 2>&1

echo [3/6] static SVG -^> vector PDF ...
"%PY%" scripts\svg2pdf.py > build\static_assets.txt 2>&1

echo [4/6] markdown -^> body.tex ...
"%PY%" scripts\md2tex.py > build\md2tex.txt 2>&1

echo [5/6] xelatex x3 ...
for /L %%i in (1,1,3) do (
  xelatex -interaction=nonstopmode main.tex > build\pass%%i.txt 2>&1
  echo   pass %%i done
)

echo [6/6] QA ...
"%PY%" scripts\qa.py --nocompile 2>nul

echo.
echo PDF: %HERE%main.pdf
endlocal
