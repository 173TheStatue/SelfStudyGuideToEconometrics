@echo off
rem ============================================================
rem  Lecture 2 LaTeX notes - full build (ASCII only, GBK-safe)
rem  [1/4] export animation frames   (Node)
rem  [2/4] SVG -> vector PDF assets  (Python + Chrome headless)
rem  [3/4] xelatex x3
rem  [4/4] publish PDF
rem  Usage: double-click, or run from any shell.
rem ============================================================
cd /d "%~dp0"
rem Python / Node 默认取 PATH 上的 python / node，可用环境变量 PY / NODE 覆盖
if not defined PY set "PY=python"
if not defined NODE set "NODE=node"
rem 若 xelatex 不在 PATH 上，可先 set TEXBIN=...\texlive\2026\bin\windows
if defined TEXBIN set "PATH=%TEXBIN%;%PATH%"
if not exist build mkdir build

echo [1/4] exporting animation frames ...
"%NODE%" export_frames.mjs > build\frames.txt 2>&1
if errorlevel 1 goto fail

echo [2/4] SVG to vector PDF ...
"%PY%" make_pdf_assets.py > build\assets.txt 2>&1
if errorlevel 1 goto fail

echo [3/4] xelatex pass 1 ...
xelatex -interaction=nonstopmode -halt-on-error -output-directory=build main.tex > build\pass1.txt 2>&1
if errorlevel 1 goto fail
echo [3/4] xelatex pass 2 ...
xelatex -interaction=nonstopmode -halt-on-error -output-directory=build main.tex > build\pass2.txt 2>&1
if errorlevel 1 goto fail
echo [3/4] xelatex pass 3 ...
xelatex -interaction=nonstopmode -halt-on-error -output-directory=build main.tex > build\pass3.txt 2>&1
if errorlevel 1 goto fail

echo [4/4] publishing PDF ...
"%PY%" publish.py
if errorlevel 1 goto fail

echo.
echo Build OK --^> build\main.pdf
pause
exit /b 0
:fail
echo.
echo BUILD FAILED. See build\*.txt
pause
exit /b 1
