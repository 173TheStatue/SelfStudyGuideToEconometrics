import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as plotExports from './plot.mjs';
import ch2 from './ch2.mjs';
import ch3 from './ch3.mjs';
import ch4 from './ch4.mjs';
import ch5 from './ch5.mjs';
import ch6 from './ch6.mjs';
import ch7 from './ch7.mjs';
import ch9 from './ch9.mjs';

const src=path.dirname(fileURLToPath(import.meta.url));
const output=path.dirname(src);
const workspace=path.dirname(output);
const sourceDocs=path.join(workspace,'.讲义画图源');
const data={2:ch2,3:ch3,4:ch4,5:ch5,6:ch6,7:ch7,9:ch9};
const chapters=[
  {number:2,name:'简单回归模型'},
  {number:3,name:'多元回归分析 · 估计'},
  {number:4,name:'多元回归分析 · 推断'},
  {number:5,name:'多元回归分析 · 虚拟变量'},
  {number:6,name:'简单面板数据方法'},
  {number:7,name:'工具变量与两阶段最小二乘法'},
  {number:9,name:'合成控制法'}
];
const mkdir=name=>fs.mkdirSync(path.join(output,name),{recursive:true});
const write=(name,content)=>fs.writeFileSync(path.join(output,name),content,'utf8');
const replacements={
  'fig_prf.png':'FIG-02','fig_srf.png':'FIG-02','fig_goodness_of_fit.png':'FIG-03',
  't_critical_rejection_region.png':'4-8','salary_benefits_regression_table.png':'4-11',
  'iv_causal_chain.png':'7-1'
};
const originals={};
const all=Object.values(data).flat();
const animated=all.filter(v=>v.controls).length;
const hasSourceDocs=fs.existsSync(sourceDocs);
const referenceFile=path.join(src,'references.json');
const packagedReferences=hasSourceDocs?null:JSON.parse(fs.readFileSync(referenceFile,'utf8'));
for(const {number} of chapters){
  const chapterDir='SVG/第'+number+'讲';
  const originalDir='讲义原图/第'+number+'讲';
  mkdir(chapterDir);
  data[number].forEach(item=>{
    const svg=item.draw();
    if(/NaN|Infinity|undefined/.test(svg)) throw new Error('无效的图形坐标 · '+item.id);
    write(chapterDir+'/'+item.id+'.svg',svg);
  });
  if(!hasSourceDocs){
    originals[number]=packagedReferences[number];
    continue;
  }
  const sourceFile=fs.readdirSync(sourceDocs).find(n=>n.startsWith('第'+number));
  const doc=fs.readFileSync(path.join(sourceDocs,sourceFile),'utf8');
  const expected=[...doc.matchAll(/^> \*\*.*?(?:视觉资产 ([34579]-\d+)|(?:· )((?:FIG|ANIM)-\d+)\])/gm)].map(m=>m[1]||m[2]);
  if([...expected].sort().join()!==data[number].map(v=>v.id).sort().join()){
    throw new Error('资产编号与讲义不一致 · 第 '+number+' 讲');
  }
  originals[number]=[...doc.matchAll(/!\[([^\]]+)\]\(pics\/([^)]+)\)/g)].map(([,label,file],index)=>{
    mkdir(originalDir);
    const destination=originalDir+'/'+file;
    fs.copyFileSync(path.join(workspace,'讲义',String(number),'pics',file),path.join(output,destination));
    const id=replacements[file];
    let title=label.replaceAll('$','').replace(/\\[a-z]+/gi,'');
    if(file==='t_critical_rejection_region.png') title='F(3, 60) 分布原图与 5% 拒绝域';
    return {title,path:destination,id:id?'原图对照 · '+id:'原图 '+String(index+1).padStart(2,'0')};
  });
}
if(hasSourceDocs)fs.writeFileSync(referenceFile,JSON.stringify(originals,null,2)+'\n','utf8');
const originalCount=Object.values(originals).flat().length;

function read(name){
  return fs.readFileSync(path.join(src,name),'utf8');
}
function moduleBody(name){
  return read(name).replace(/^import .+;\r?\n/gm,'').replace(/^export (?=(?:const|function|class) )/gm,'');
}
const exports=Object.keys(plotExports);
const parts=['(function () {"use strict";'];
parts.push('const plots = (()=>{'+moduleBody('plot.mjs')+'\nreturn {'+exports.join(',')+'};})();');
parts.push(read('f-data.mjs').replace('export default ','const fSim = '));
parts.push(read('traced-data.mjs').replace('export default ','const traced = '));
for(const {number} of chapters){
  const name='ch'+number+'.mjs';
  const names=read(name).match(/^import \{([^}]+)\}/m)[1];
  parts.push('const ch'+number+'=(()=>{const {'+names+'}=plots;\n'+moduleBody(name).replace(/^export default /m,'return ')+'\n})();');
}
const obj=chapters.map(({number})=>number+':ch'+number).join(',');
parts.push('const data={'+obj+'}; for(const [chapter,items] of Object.entries(data)) items.forEach(item=>{item.svgPath="SVG/第"+chapter+"讲/"+item.id+".svg";});');
parts.push('window.lessonAssets={assets:data,chapters:'+JSON.stringify(chapters)+',originals:'+JSON.stringify(originals)+'};})();');
parts.push(read('viewer.js'));
write('源码/图册.js',parts.join('\n'));

write('打开图册.html','<!doctype html>\n'+
'<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
'<title>计量经济学讲义 · 图与动画</title><link rel="stylesheet" href="源码/viewer.css"><script defer src="源码/图册.js"></script></head>'+
'<body><header class="masthead"><div class="wrap"><div><h1>计量经济学讲义图册</h1>'+
'<p>从简单回归到合成控制</p></div><div class="summary"><strong>'+all.length+'</strong> 项新制图形　<strong>'+animated+'</strong> 项可播放</div></div></header>'+
'<div class="gallery-tools"><div class="wrap tool-area"><nav id="chapters" aria-label="筛选讲次"></nav>'+
'<div class="tool-row"><div class="modes" aria-label="筛选类型"><button type="button" data-kind="all">全部图形</button><button type="button" data-kind="animation">动画与交互</button><button type="button" data-kind="original">讲义原图</button></div>'+
'<input id="search" type="search" placeholder="搜索编号或主题" aria-label="搜索图形"><span id="count" aria-live="polite"></span></div></div></div>'+
'<main class="wrap"></main><noscript>请在浏览器中启用 JavaScript，或直接打开 SVG 文件夹中的图形。</noscript>'+
'<footer class="site-foot"><div class="wrap">图册可离线使用。SVG 文件可单独查看或插入讲义。</div></footer></body></html>\n');

const doc=['# 计量经济学讲义图与动画','',
  '双击 [打开图册.html](打开图册.html) 即可离线浏览。动画页支持播放、暂停和重置。滑块与下拉框可手动操作。','',
  '成品包括 '+all.length+' 张 SVG，其中 '+animated+' 项另有交互版。讲义正文引用的 '+originalCount+' 张 PNG 收在「讲义原图」目录。','',
  '讲义中给出观测表或教学数值的图形，使用相应数据与公式。工资分布、部分总体点云和安慰剂对照等使用教学模拟，图注标注数据口径。原课件的实证图可在图册的「讲义原图」中查看。','',
  '第 2 讲 FIG-02 合并重绘 PRF 和 SRF 两张旧图，FIG-03 重绘拟合优度分解。第 7 讲 7-1 补齐遗漏的 u → x 路径。','',
  '## 资产目录',''];
for(const {number,name} of chapters){
  doc.push('### 第 '+number+' 讲 '+name,'','| 编号 | 图形 | 播放 |','|---|---|---|');
  for(const item of data[number]){
    doc.push('| '+item.id+' | ['+item.title+'](SVG/第'+number+'讲/'+item.id+'.svg) | '+(item.controls?'[打开演示](打开图册.html#'+item.id+')':'—')+' |');
  }
  doc.push('');
}
doc.push('## 源码','',
  '各讲的图形由「源码」内的 ch*.mjs 绘制，网页从相同的绘图函数生成交互画面。4-10 的模拟依赖 NumPy，复算脚本为 sim_f.py。','');
write('使用说明.md',doc.join('\n'));
console.log(JSON.stringify({chapters:chapters.length,figures:all.length,animations:animated,originals:originalCount}));

