// gen_anim.mjs —— 复用讲义原始绘图函数，为第 7 讲的 4 张「可播放」资产逐帧导出 SVG。
//
// 原理：gallery/源码/ch7.mjs 里每张 asset 的 draw(values) 会返回一张完整 SVG。
// 带 controls 的资产另有 play.key（时间参数）。把该参数按 N 等分扫一遍，
// 即得到一段可交给 LaTeX animate 宏包回放的帧序列。
//
// 输出：<OUT>/<id>/f00.svg … f(N-1).svg
//
// 用法：node gen_anim.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// 路径相对本脚本解析：<repo>/lectures/第7讲_工具变量与两阶段最小二乘法/latex
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const SRC = process.env.GALLERY_SRC || path.join(ROOT, 'gallery', '源码');
const OUT = path.join(HERE, 'anim');
const N   = 25;   // 每个动画的帧数（配 7 fps 约 3.5 秒一轮）

// 每张动画要扫的参数：默认沿用 asset 里 play.key；
// 7-9 的 play.key 是只有 2 个取值的下拉框，两帧不成动画，
// 改扫它的连续滑块 c（第一阶段缩放），做出「工具由弱到强、区间由宽到窄」的连贯叙事。
const PLAN = {
  '7-2' : { key: 't'  },
  '7-5' : { key: 'r'  },
  '7-9' : { key: 'c'  },
  '7-10': { key: 't'  },
};

const ch7 = (await import(pathToFileURL(path.join(SRC, 'ch7.mjs')).href)).default;

fs.mkdirSync(OUT, { recursive: true });
const byId = new Map(ch7.map(a => [a.id, a]));
const report = [];

for (const [id, plan] of Object.entries(PLAN)) {
  const asset = byId.get(id);
  if (!asset) throw new Error('找不到资产 ' + id);
  const ctrl = asset.controls?.[plan.key];
  if (!ctrl) throw new Error(id + ' 没有控件 ' + plan.key);

  // 控件取值域：滑块 min→max；下拉框按选项序号 0…n-1。
  let domain;
  if (ctrl.kind === 'select') {
    domain = { lo: 0, hi: ctrl.options.length - 1 };
  } else {
    domain = { lo: ctrl.min, hi: ctrl.max };
  }

  const dir = path.join(OUT, id);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });

  const values = [];
  for (let k = 0; k < N; k++) {
    const t = N === 1 ? 0 : k / (N - 1);
    let v = domain.lo + (domain.hi - domain.lo) * t;
    if (ctrl.kind === 'select') v = Math.round(v);
    // 与滑块 step 对齐，避免出现 0.83333 这类非规范值
    const step = ctrl.step || 0;
    if (step) v = Math.round(v / step) * step;
    values.push(v);
    const svg = asset.draw({ [plan.key]: v });
    if (/NaN|Infinity|undefined/.test(svg)) throw new Error(id + ' 第 ' + k + ' 帧坐标非法');
    fs.writeFileSync(path.join(dir, 'f' + String(k).padStart(2, '0') + '.svg'), svg, 'utf8');
  }
  report.push({ id, key: plan.key, kind: ctrl.kind, frames: N, first: values[0], last: values[N - 1] });
}

console.log(JSON.stringify(report, null, 2));
