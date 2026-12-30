// export_anim.mjs —— 导出第 3 讲「可播放」资产的参数扫描帧序列（SVG）。
//
// 原理：图册源码 ch3.mjs 的每个 asset 都带一个纯函数 draw(values)->SVG 字符串
//       （plot.mjs 的 Plot 类只做字符串拼接，不依赖 DOM），
//       所以可以在 Node 里离线复现图册的播放逻辑，逐帧导出。
//
// 播放逻辑对齐 viewer.js 的 animate()：
//   range  : v = min + (max-min)*t      （再按 step 量化）
//   select : v = options[ min(len-1, floor(t*len)) ]
//   t 从 0 到 1。
//
// 用法： node scripts/export_anim.mjs [帧数=24]
// 输出： figures/_tmp/anim_3-x/frame_i.svg

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// 路径相对本脚本解析：<repo>/lectures/第3讲_多元回归分析估计/latex/scripts
const HERE = path.dirname(fileURLToPath(import.meta.url));
const LATEX = path.resolve(HERE, '..');
const ROOT = path.resolve(HERE, '../../..');
const SRC = process.env.GALLERY_SRC || path.join(ROOT, 'gallery', '源码');
const CH = LATEX;
const OUT = path.join(CH, 'figures', '_tmp');

const N = Number(process.argv[2] || 24);

// 第 3 讲中「可播放」的 5 项，以及各自的扫描参数（对应 ch3.mjs 的 play.key）
const ANIM = [
  ['3-1', 'cut'],
  ['3-4', 'stage'],
  ['3-7', 'n'],
  ['3-9', 'r2'],
  ['3-10', 'n'],
];

const mod = await import(pathToFileURL(path.join(SRC, 'ch3.mjs')).href);
const assets = mod.default;

let total = 0;
for (const [id, key] of ANIM) {
  const item = assets.find(a => a.id === id);
  if (!item) throw new Error('找不到资产 ' + id);
  const cfg = item.controls[key];
  if (!cfg) throw new Error(id + ' 缺少控制项 ' + key);

  const stages = cfg.kind === 'select' ? cfg.options.map((_, i) => i) : null;
  const dir = path.join(OUT, 'anim_' + id);
  fs.mkdirSync(dir, { recursive: true });

  const values = [];
  for (let i = 0; i < N; i++) {
    const t = N === 1 ? 1 : i / (N - 1);
    let v;
    if (stages) {
      v = stages[Math.min(stages.length - 1, Math.floor(t * stages.length))];
    } else {
      v = cfg.min + (cfg.max - cfg.min) * t;
      if (cfg.step) v = Math.round(v / cfg.step) * cfg.step;
      v = Math.min(cfg.max, Math.max(cfg.min, v));
    }
    values.push(v);
    const svg = item.draw({ [key]: v });
    if (/NaN|Infinity|undefined/.test(svg)) {
      throw new Error(`${id} 第 ${i} 帧出现无效坐标（${key}=${v}）`);
    }
    fs.writeFileSync(path.join(dir, `frame_${i}.svg`), svg, 'utf8');
  }
  total += N;
  const uniq = [...new Set(values)];
  console.log(`${id}: ${N} 帧  ${key}=${values[0]} → ${values[N - 1]}` +
    (stages ? `  （离散 ${uniq.length} 个状态）` : ''));
}
console.log(`完成，共 ${total} 帧 → ${OUT}`);
