// gen_anim_frames.mjs
// 用法：node gen_anim_frames.mjs [--chapters ch4] [--frames 30] [--out <目录>]
// 作用：直接 import 图册源码模块（无需浏览器），把各讲「可播放」资产按参数扫描逐帧导出 SVG。
//       资产的 play 规格决定扫哪个控制量；帧序 = 该控制量从 min 线性扫到 max。
// 产出：<out>/anim_<资产号>/frame_00.svg ... frame_NN.svg
// 说明：资产号本身跨讲唯一（第 2 讲是 ANIM-01…，其余各讲是 N-k），故目录名不会撞车。

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// 路径相对本脚本解析：<repo>/lectures/第4讲_多元回归分析推断/latex/tools
const HERE = path.dirname(fileURLToPath(import.meta.url));
const LATEX = path.resolve(HERE, '..');
const ROOT = path.resolve(HERE, '../../..');
const SRC = process.env.GALLERY_SRC || path.join(ROOT, 'gallery', '源码');

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

const CHAPTERS = arg('chapters', 'ch4').split(',').map((s) => s.trim()).filter(Boolean);
const FRAMES = parseInt(arg('frames', '30'), 10);
const OUT = arg('out', path.join(LATEX, 'figs'));

for (const ch of CHAPTERS) {
  const mod = await import(pathToFileURL(path.join(SRC, ch + '.mjs')).href);
  for (const asset of mod.default) {
    if (!asset.play || !asset.controls) continue;          // 只处理「可播放」资产
    const key = asset.play.key;
    const cfg = asset.controls[key];
    if (!cfg) continue;

    // 选择型控件按选项下标推进；范围型控件在 [min,max] 上线性取值
    const isSelect = cfg.kind === 'select';
    const lo = isSelect ? 0 : cfg.min;
    const hi = isSelect ? (cfg.options.length - 1) : cfg.max;

    const dir = path.join(OUT, 'anim_' + asset.id);
    fs.mkdirSync(dir, { recursive: true });
    const used = new Set();
    for (let i = 0; i < FRAMES; i++) {
      const t = FRAMES === 1 ? 1 : i / (FRAMES - 1);
      let v = lo + (hi - lo) * t;
      if (!isSelect) {
        // 对齐到控件步长的整数倍（整数步长与分数步长都适用，并消掉浮点噪声）
        const step = cfg.step || 0.01;
        v = +(lo + Math.round((v - lo) / step) * step).toFixed(10);
      } else {
        v = Math.round(v);
      }
      v = Math.max(lo, Math.min(hi, v));
      used.add(v);
      const svg = asset.draw({ [key]: v });
      fs.writeFileSync(path.join(dir, 'frame_' + String(i).padStart(2, '0') + '.svg'), svg, 'utf8');
    }
    console.log(`${ch}/${asset.id}: ${key} ∈ [${lo}, ${hi}]，${FRAMES} 帧，去重后取值 ${used.size} 个 -> ${dir}`);
  }
}
