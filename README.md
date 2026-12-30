# 计量经济学精讲讲义

以伍德里奇《计量经济学导论》为教材的七份中文讲义（第 2、3、4、5、6、7、9 讲）及其配套图册、期末速查纸。源文件、LaTeX 工程、矢量插图与编译好的 PDF 全部在本仓库内。

## 目录结构

```text
.
├── docs/               成品 PDF
├── lectures/           各讲讲稿与 LaTeX 工程
│   └── 第N讲_标题/
│       ├── 教材原稿.md   原始讲义稿
│       ├── 教学蓝图.md   教学设计与分镜
│       ├── 精讲文案.md   面向排版打磨后的定稿（LaTeX 正文由它生成）
│       ├── 课后习题.txt  部分讲次附带
│       ├── scripts/      数值核对 / 文案 lint 等一次性分析脚本（部分需要外部数据集）
│       └── latex/        XeLaTeX 工程（main.tex、正文、编译资产、构建脚本）
├── gallery/            图册：72 张 SVG、26 项可播放交互、24 张讲义原图
│   ├── 打开图册.html     双击离线浏览
│   ├── SVG/      各讲矢量图及转换后的 PDF
│   ├── 源码/            绘图、交互与构建脚本（Node，无第三方依赖）
│   ├── 讲义原图/         讲义引用的原课件 PNG
│   ├── 导出工具/         SVG → 矢量 PDF 批量工具（Inkscape）
└── └── 使用说明.md       图册资产目录
```

## 成品 PDF（`docs/`）

| 讲次 | 主题 | 页数 |
|---|---|---|
| 第2讲 | 简单回归模型 | 64 |
| 第3讲 | 多元回归分析：估计 | 56 |
| 第4讲 | 多元回归分析：推断 | 65 |
| 第5讲 | 多元回归分析：虚拟变量 | 57 |
| 第6讲 | 简单面板数据方法 | 42 |
| 第7讲 | 工具变量与两阶段最小二乘法 | 49 |
| 第9讲 | 合成控制法 | 43 |
| 期末 | A4 半开卷速查纸 | — |

讲义内嵌逐帧动画（`animate` 宏包）。请用 Adobe Acrobat 或 PDF-XChange 打开并点击图形下方的控制条播放；其他阅读器只显示首帧。

## 浏览图册

直接用浏览器打开 `gallery/打开图册.html`（完全离线，无需安装依赖）。滑块与下拉框可手动操作，播放页支持播放、暂停、重置。图册的资产清单与说明见 `gallery/使用说明.md`。

重新生成图册（Node.js ≥ 18）：

```bash
cd gallery/源码
node build.mjs        # 输出 SVG/、PDF/、打开图册.html、使用说明.md
```

## 编译讲义

### 依赖

| 组件 | 用途 |
|---|---|
| TeX Live（XeLaTeX + ctex + tcolorbox + animate） | 排版编译 |
| Python 3（`pymupdf`） | 合并/压缩矢量帧，SVG → PDF 管线 |
| Node.js ≥ 18 | 从图册源码导出动画帧 |
| Google Chrome | 无头打印 SVG → 矢量 PDF |
| Inkscape（仅第 3 讲动画帧需要） | 帧 SVG → 单页 PDF |

仓库已包含全部编译资产（`latex/figs`、`latex/_anim` 中的矢量 PDF/PNG），**只改文字时只需跑 `xelatex`**，不必重装 Node / Chrome / Inkscape。需要重导插图或动画时才用到上表的解图工具。

### 各讲入口

| 讲次 | 重新生成正文 | 重新生成插图/动画 | 编译 |
|---|---|---|---|
| 第2讲 | 正文手工维护于 `latex/parts/` | `node export_frames.mjs` → `python make_pdf_assets.py` | `build.cmd` / `bash build.sh`（自动发布到 `docs/`） |
| 第3讲 | `python latex/scripts/md2tex.py` | `node latex/scripts/export_anim.mjs` → `python latex/scripts/build_anim.py`；静态图 `python latex/figures/src/wrap.py` | `cd latex && xelatex main.tex` ×3 |
| 第4讲 | 正文为 `latex/body_0X.tex` | `node latex/tools/gen_anim_frames.mjs` → `python latex/tools/svg2pdf.py`、`python latex/tools/frames2pdf.py` | `cd latex && xelatex main.tex` ×3 |
| 第5讲 | `python latex/scripts/md2tex.py` | `node latex/export_frames.mjs` → `python latex/scripts/make_pdf_assets.py`、`python latex/scripts/svg2pdf.py` | `build.cmd` / `bash build.sh` |
| 第6讲 | `python latex/md2tex.py` | `node latex/gen_assets.mjs` → `python latex/prep_figs.py` | `cd latex && xelatex main.tex` ×3 |
| 第7讲 | `python latex/md2tex.py` | `node latex/gen_anim.mjs` → `python latex/raster_anim.py`；静态图 `python latex/prep_figs.py` | `cd latex && xelatex main.tex` ×3 |
| 第9讲 | 正文在 `latex/parts/` | `node latex/make_frames.mjs` → `python latex/build_figs.py` → `python latex/build_anim.py` | `cd latex && xelatex main.tex` ×3 |

脚本中的路径都相对脚本自身解析，可在任意工作目录运行。外部工具位置可用环境变量覆盖：

- `CHROME`：Chrome 可执行文件；未设置时按常见安装路径 / `PATH` 查找
- `INKSCAPE`：Inkscape 命令行；同上
- `PY` / `NODE`：`build.cmd` / `build.sh` 使用的解释器；默认取 `PATH` 上的 `python` / `node`
- `TEXBIN`：若 `xelatex` 不在 `PATH` 上，指向 TeX Live 的 `bin/windows`（或 `bin/x86_64-linux`）目录
- `GALLERY_SRC`：图册源码目录；默认 `<仓库>/gallery/源码`

### 数值核对脚本

`lectures/*/scripts/` 下的 `verify_chN_numbers.py`、`inspect_sources.py`、`lint_chN_md.py` 为写稿时的核对工具。其中依赖 Stata 数据集与教材 PDF 的脚本默认去仓库**上一级目录**找 `Data Sets- STATA/`、`IE6.pdf`（这些资料不在仓库内），也可用环境变量 `ECON_DATA_DIR` / `ECON_TEXTBOOK` 指定。

## 制作说明

讲义初稿、精讲文案与插图由多个 AI 助手分工协作完成（包括 Codex、Antigravity 等），插图、动画帧与 PDF 由本地 Python / Node.js / Chrome / Inkscape / TeX Live 管线统一生成与校验。

## 引用与版权

- 课程讲义基于伍德里奇《计量经济学导论》（Introductory Econometrics: A Modern Approach）编写，仅供学习使用。
- `gallery/讲义原图/` 中的原课件截图版权归原教材 / 课件作者所有。
- 本仓库未附开源许可证；如需公开分发请自行确定许可条款。
