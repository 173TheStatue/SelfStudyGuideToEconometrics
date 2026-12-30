// 从讲义图册源码导出第 5 讲六个动画的帧序列（静态 SVG）。
// 参数扫描规则来自各 asset 的 opts.play（key / duration / min / max / sequence）。
//
// 第 5 讲带动画的资产：5-1 5-3 5-4 5-6 5-7 5-9
//   range 型（滑块）  -> 在 [min,max] 上等距取样；step 为整数时取整（防索引越界）
//   select 型（下拉） -> 按 opts.play.sequence（没有就按选项顺序）循环取整数状态
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// 路径相对本脚本解析：<repo>/lectures/第5讲_多元回归分析虚拟变量/latex
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const SRC = process.env.GALLERY_SRC || path.join(ROOT, 'gallery', '源码');
const OUT = path.join(HERE, 'anim');

const ch5 = (await import(pathToFileURL(SRC + '/ch5.mjs').href)).default;

const PLAN = {
  '5-1': 20,
  '5-3': 20,
  '5-4': 20,
  '5-6': 20,
  '5-7': 20,
  '5-9': 20,
};

const pad = (i) => String(i).padStart(3, '0');
const report = [];

for (const item of ch5) {
  const n = PLAN[item.id];
  if (!n) continue;
  if (!item.play) { console.log('skip (no play):', item.id); continue; }

  const ctrl = item.controls || {};
  const c = ctrl[item.play.key];
  const dir = path.join(OUT, item.id);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });

  const frames = [];
  if (c.kind === 'range') {
    const lo = item.play.min !== undefined ? item.play.min : c.min;
    const hi = item.play.max !== undefined ? item.play.max : c.max;
    const isInt = Number.isInteger(c.step);
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : i / (n - 1);
      const v = lo + (hi - lo) * t;
      frames.push({ [item.play.key]: isInt ? Math.round(v) : v });
    }
  } else if (c.kind === 'select') {
    const seq = item.play.sequence || c.options.map((_, i) => i);
    for (let i = 0; i < n; i++) frames.push({ [item.play.key]: seq[i % seq.length] });
  } else {
    throw new Error('未知控件类型 ' + item.id);
  }

  frames.forEach((vals, i) => {
    const svg = item.draw(vals);
    if (/NaN|Infinity|undefined/.test(svg)) {
      throw new Error('无效坐标 ' + item.id + ' #' + i + ' ' + JSON.stringify(vals));
    }
    fs.writeFileSync(path.join(dir, 'frame_' + pad(i) + '.svg'), svg, 'utf8');
  });

  report.push({
    id: item.id,
    frames: n,
    key: item.play.key,
    kind: c.kind,
    range: c.kind === 'range'
      ? [item.play.min !== undefined ? item.play.min : c.min,
         item.play.max !== undefined ? item.play.max : c.max]
      : (item.play.sequence || c.options.map((_, i) => i)).join(','),
    dir,
  });
}

console.log(JSON.stringify(report, null, 1));
