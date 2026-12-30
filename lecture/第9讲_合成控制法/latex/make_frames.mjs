// 复用 gallery/源码/ch9.mjs 的绘图函数，导出 9-3 / 9-8 的逐帧 SVG。
// 9-3：滑块 v 从 0 扫到 1（连续动画）；9-8：筛选前 → 筛选后（二态对比）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// 路径相对本脚本解析：<repo>/lectures/第9讲_合成控制法/latex
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const SRC = process.env.GALLERY_SRC || path.join(ROOT, 'gallery', '源码');
const OUT = path.join(HERE, '_anim');

const ch9 = (await import(pathToFileURL(path.join(SRC, 'ch9.mjs')).href)).default;

function save(dir, i, svg) {
  const d = path.join(OUT, dir);
  fs.mkdirSync(d, { recursive: true });
  if (/NaN|Infinity|undefined/.test(svg)) throw new Error('无效坐标 ' + dir + ' #' + i);
  fs.writeFileSync(path.join(d, `frame_${String(i).padStart(2, '0')}.svg`), svg, 'utf8');
}

const a93 = ch9.find(x => x.id === '9-3');
const N = 25;
for (let i = 0; i < N; i++) save('9-3', i, a93.draw({ v: i / (N - 1) }));

const a98 = ch9.find(x => x.id === '9-8');
for (let i = 0; i < 2; i++) save('9-8', i, a98.draw({ filter: i }));

console.log('9-3 frames:', N, ' 9-8 frames: 2');
