// gen_assets.mjs —— 第 6 讲插图与动画帧导出
// 复用 assets6.mjs（从 gallery/SVG/第6讲/源码/图册.js 抽取）中的绘图函数。
// 输出：
//   svg/<id>.svg                  9 张静态矢量图（动画图取 poster/progress=100）
//   anim_frames/<id>/f00.svg ...  动画逐帧 SVG（6-1 / 6-3 / 6-5，共 25 帧）
//
// 用法：node gen_assets.mjs
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SVG_OUT = path.join(HERE, 'svg');
const FRAME_OUT = path.join(HERE, 'anim_frames');

const N = 25;  // 帧数（配 8 fps 约 3 秒一轮）

const def = (await import(pathToFileURL(path.join(HERE, 'assets6.mjs')).href)).default;
const assets = def.assets[6];
const ANIMATED = new Set(assets.filter(a => a.play).map(a => a.id));

fs.mkdirSync(SVG_OUT, { recursive: true });
fs.mkdirSync(FRAME_OUT, { recursive: true });

const report = [];

for (const a of assets) {
  // 静态海报帧：动画图取最终进度 100，静态图无参
  let posterVals = {};
  if (a.play && a.controls && a.controls[a.play.key]) {
    const c = a.controls[a.play.key];
    posterVals[a.play.key] = c.max ?? c.value;
  }
  const svg = a.draw(posterVals);
  fs.writeFileSync(path.join(SVG_OUT, a.id + '.svg'), svg, 'utf-8');

  if (ANIMATED.has(a.id)) {
    const key = a.play.key;
    const ctrl = a.controls[key];
    const lo = ctrl.min, hi = ctrl.max, step = ctrl.step || 1;
    const dir = path.join(FRAME_OUT, a.id);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    for (let k = 0; k < N; k++) {
      const t = k / (N - 1);
      let v = lo + (hi - lo) * t;
      v = Math.round(v / step) * step;
      const s = a.draw({ [key]: v });
      fs.writeFileSync(path.join(dir, `f${String(k).padStart(2, '0')}.svg`), s, 'utf-8');
    }
    report.push(`${a.id}  ${a.title}  animated  ${N} frames  progress ${lo}..${hi}`);
  } else {
    report.push(`${a.id}  ${a.title}  static`);
  }
}

console.log(report.join('\n'));
