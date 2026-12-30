// 从讲义图册源码导出第 2 讲四个动画的帧序列（静态 SVG）。
// 参数扫描规则来自各 asset 的 opts.play / opts.action。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// 路径相对脚本自身解析：<repo>/lectures/第2讲_简单回归模型/latex -> <repo>
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const SRC = process.env.GALLERY_SRC || path.join(ROOT, 'gallery', '源码');
const OUT = path.join(HERE, 'anim');


const ch2 = (await import(pathToFileURL(SRC + '/ch2.mjs').href)).default;

const PLAN = {
  'ANIM-01': 20,
  'ANIM-02': 20,
  'ANIM-03': 20,
  'ANIM-04': 20,
};

const pad = (i) => String(i).padStart(3, '0');
const report = [];

for (const item of ch2) {
  const n = PLAN[item.id];
  if (!n) continue;
  const ctrl = item.controls || {};
  const dir = path.join(OUT, item.id);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });

  const frames = [];
  if (item.play) {
    const c = ctrl[item.play.key];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      if (c.kind === 'range') {
        const v = c.min + (c.max - c.min) * t;
        // 整数滑块（如“抽样次数”）必须取整，否则切片索引会越界
        frames.push({ [item.play.key]: Number.isInteger(c.step) ? Math.round(v) : v });
      } else {
        // 下拉框型：按选项顺序排成循环帧
        frames.push({ [item.play.key]: i % c.options.length });
      }
    }
  } else if (item.action) {
    const end = item.action.values;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const rec = {};
      for (const [k, v] of Object.entries(end)) rec[k] = ctrl[k].value + (v - ctrl[k].value) * t;
      frames.push(rec);
    }
  } else {
    continue;
  }

  frames.forEach((vals, i) => {
    const svg = item.draw(vals);
    if (/NaN|Infinity|undefined/.test(svg)) throw new Error('无效坐标 ' + item.id + ' #' + i);
    fs.writeFileSync(path.join(dir, 'frame_' + pad(i) + '.svg'), svg, 'utf8');
  });
  report.push({ id: item.id, frames: n, dir });
}

console.log(JSON.stringify(report, null, 1));
