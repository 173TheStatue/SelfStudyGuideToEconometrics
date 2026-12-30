globalThis.window = globalThis;
(function () { "use strict";
const plots = (() => {const B='#01008a';
const P='#e50074';
const G='#008567';
const A='#b96505';
const K='#142747';
const M='#617692';
const L='#dbe6f2';
const S='#f2f6fb';
const W='#ffffff';
const V='#6943ad';
const colors={B,P,G,A,K,M,L,S,W,V};
const sum=a=>a.reduce((s,x)=>s+x,0);
const mean=a=>sum(a)/a.length;
const sq=x=>x*x;
const lin=(a,b,n=121)=>Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1));
const pair=(x,y)=>x.map((v,i)=>[v,y[i]]);
const fit=(x,y)=>{
  const mx=mean(x), my=mean(y);
  const slope=sum(x.map((v,i)=>(v-mx)*(y[i]-my)))/sum(x.map(v=>sq(v-mx)));
  return [my-slope*mx,slope];
};
const model=([a,b])=>x=>a+b*x;
const fixed=(x,n=2)=>Math.abs(x)<.5*10**(-n)?(0).toFixed(n):x.toFixed(n);
const signed=(x,n=2)=>x>0?'+'+fixed(x,n):fixed(x,n);
function rng(seed) {
  return ()=> {
    seed=(seed+0x6d2b79f5)|0;
    let v=Math.imul(seed^(seed>>>15),1|seed);
    v=(v+Math.imul(v^(v>>>7),61|v))^v;
    return ((v^(v>>>14))>>>0)/4294967296;
  };
}
const gauss=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());
const norm=(x,m=0,s=1)=>Math.exp(-sq((x-m)/s)/2)/(Math.sqrt(2*Math.PI)*s);
const lanczos=[676.5203681218851,-1259.1392167224028,771.3234287776531,-176.6150291621406,12.507343278686905,-.13857109526572012,9.984369578019572e-6,1.5056327351493116e-7];
function logGamma(z) {
  if(z<.5) return Math.log(Math.PI/Math.sin(Math.PI*z))-logGamma(1-z);
  z-=1;
  const x=lanczos.reduce((acc,c,i)=>acc+c/(z+i+1),.9999999999998099), t=z+7.5;
  return .5*Math.log(2*Math.PI)+(z+.5)*Math.log(t)-t+Math.log(x);
}
const td=(x,k)=>Math.exp(logGamma((k+1)/2)-logGamma(k/2)-.5*Math.log(k*Math.PI)-(k+1)/2*Math.log1p(x*x/k));
const fd=(x,a,b)=>x<=0?0:Math.exp(logGamma((a+b)/2)-logGamma(a/2)-logGamma(b/2)+a/2*Math.log(a/b)+(a/2-1)*Math.log(x)-(a+b)/2*Math.log1p(a*x/b));
function integrate(f,a,b,n=2400) {
  const step=(b-a)/n;
  let total=f(a)+f(b);
  for(let i=1;i<n;i++) total+=(i%2?4:2)*f(a+i*step);
  return total*step/3;
}
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const f=x=>+(+x).toFixed(3);
const coords=pts=>pts.map(([x,y])=>f(x)+','+f(y)).join(' ');
class Plot {
  constructor(id,title,caption,h=480,w=1000) {
    this.w=w; this.h=h; this.items=[]; this.seq=0;
    this.items.push('<title>'+esc(id+' '+title)+'</title>');
    this.rect(0,0,w,h,W);
    this.text(33,34,id,{c:B,size:14,bold:true});
    this.text(33,68,title,{size:26,bold:true});
    this.line([33,83],[w-33,83],L,1);
    this.line([33,h-47],[w-33,h-47],L,1);
    this.text(33,h-22,caption,{size:14,c:K});
  }
  add(s){this.items.push(s);}
  rect(x,y,w,h,fill=S,stroke='none',r=0,opacity=1){
    this.add('<rect x="'+f(x)+'" y="'+f(y)+'" width="'+f(w)+'" height="'+f(h)+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" opacity="'+opacity+'"/>');
  }
  text(x,y,t,{size=15,c=K,anchor='start',bold=false}={}) {
    this.add('<text x="'+f(x)+'" y="'+f(y)+'" fill="'+c+'" font-size="'+size+'" font-weight="'+(bold?700:400)+'" text-anchor="'+anchor+'">'+esc(t)+'</text>');
  }
  lines(x,y,rows,opts={}){rows.forEach((row,i)=>this.text(x,y+i*(opts.leading||24),row,opts));}
  line(a,b,c=B,width=2,dash='',opacity=1){this.poly([a,b],c,width,'none',dash,opacity);}
  poly(pts,c=B,width=2,fill='none',dash='',opacity=1){
    if(!pts.length)return;
    const tag=fill==='none'?'polyline':'polygon';
    this.add('<'+tag+' points="'+coords(pts)+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'" opacity="'+opacity+'" stroke-linecap="round" stroke-linejoin="round"/>');
  }
  dot(x,y,c=B,r=4,shape='circle',stroke='none',opacity=1){
    if(shape==='square')return this.rect(x-r,y-r,2*r,2*r,c,stroke,1,opacity);
    if(shape==='diamond')return this.poly([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],stroke,1,c,'',opacity);
    if(shape==='star')return this.poly(lin(0,Math.PI*2,11).slice(0,-1).map((a,i)=>[x+Math.sin(a)*r*(i%2?.44:1),y-Math.cos(a)*r*(i%2?.44:1)]),stroke,1,c,'',opacity);
    this.add('<circle cx="'+f(x)+'" cy="'+f(y)+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="1.6" opacity="'+opacity+'"/>');
  }
  arrow(a,b,c=B,width=2,dash='') {
    this.line(a,b,c,width,dash);
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]), l=7+width;
    if(Math.hypot(b[1]-a[1],b[0]-a[0])<4)return;
    this.poly([b,[b[0]-l*Math.cos(angle-.42),b[1]-l*Math.sin(angle-.42)],[b[0]-l*Math.cos(angle+.42),b[1]-l*Math.sin(angle+.42)]],c,1,c);
  }
  tag(x,y,label,c=B){
    this.rect(x,y-17,[...label].reduce((n,ch)=>n+(ch.charCodeAt(0)>255?14:8),14),24,S,'none',5);
    this.text(x+7,y,label,{size:13,c,bold:true});
  }
  heading(x,y,label){this.text(x,y,label,{size:17,bold:true});}
  arrowText(a,b,label,c=B,dx=0,dy=-8){this.arrow(a,b,c);this.text((a[0]+b[0])/2+dx,(a[1]+b[1])/2+dy,label,{c,anchor:'middle',size:14});}
  node(x,y,label,c=B,size=30){
    this.dot(x,y,W,size,'circle',c);
    this.text(x,y+5,label,{c,anchor:'middle',size:18,bold:true});
  }
  legend(x,y,entries){
    let dx=0;
    entries.forEach(([label,c,dash])=>{
      this.line([x+dx,y-4],[x+dx+19,y-4],c,3,dash);
      this.text(x+dx+25,y,label,{size:13});
      dx+=35+[...label].reduce((n,ch)=>n+(ch.charCodeAt(0)>255?13:7.5),0);
    });
  }
  axis(box,xr,yr,opt={}){
    const [x,y,w,h]=box;
    const px=t=>x+w*(t-xr[0])/(xr[1]-xr[0]),py=t=>y+h-h*(t-yr[0])/(yr[1]-yr[0]);
    const xy=([a,b])=>[px(a),py(b)];
    const ticks=(lo,hi)=>{
      const size=(hi-lo)/4, power=10**Math.floor(Math.log10(size));
      const step=([1,2,2.5,5,10].find(v=>v>=size/power)||10)*power;
      const vals=[];
      for(let i=Math.ceil((lo-1e-9)/step);i*step<=hi+1e-9;i++)vals.push(+(i*step).toPrecision(9));
      return vals;
    };
    const xt=opt.xt??ticks(...xr),yt=opt.yt??ticks(...yr);
    if(opt.title)this.heading(x,y-14,opt.title);
    if(opt.yl)this.text(x,y+15,opt.yl,{size:12,c:M,anchor:'start'});
    xt.forEach((v,i)=>{this.line([px(v),y],[px(v),y+h],L,1,'',.65);this.text(px(v),y+h+19,opt.xlabels?.[i]??v,{size:12,c:M,anchor:'middle'});});
    yt.forEach((v,i)=>{this.line([x,py(v)],[x+w,py(v)],L,1,'',.75);this.text(x-9,py(v)+4,opt.ylabels?.[i]??v,{size:12,c:M,anchor:'end'});});
    this.poly([[x,y],[x,y+h],[x+w,y+h]],M,1);
    if(opt.xl)this.text(x+w,y+h+37,opt.xl,{size:13,c:M,anchor:'end'});
    const clip='clip'+(++this.seq);
    this.add('<defs><clipPath id="'+clip+'"><rect x="'+(x-1)+'" y="'+(y-1)+'" width="'+(w+2)+'" height="'+(h+2)+'"/></clipPath></defs>');
    const draw=fn=>{
      this.add('<g clip-path="url(#'+clip+')">');
      fn();
      this.add('</g>');
    };
    return {
      xy, px, py,
      line:(a,b,...args)=>draw(()=>this.line(xy(a),xy(b),...args)),
      poly:(pts,...args)=>draw(()=>this.poly(pts.map(xy),...args)),
      curve:(fn,c=B,range=xr,width=2.5,dash='')=>draw(()=>this.poly(lin(...range,241).map(v=>xy([v,fn(v)])),c,width,'none',dash)),
      scatter:(pts,c=B,r=4,shape,opacity=1)=>draw(()=>pts.forEach(v=>this.dot(...xy(v),c,r,shape,'none',opacity))),
      dot:(a,b,c=B,r=4,shape,stroke)=>this.dot(...xy([a,b]),c,r,shape,stroke),
      arrow:(a,b,...args)=>this.arrow(xy(a),xy(b),...args),
      label:(a,b,label,opts,dx=0,dy=0)=>this.text(px(a)+dx,py(b)+dy,label,opts),
      area:(fn,lo,hi,c=P,opacity=.15)=>draw(()=>this.poly([[lo,0],...lin(lo,hi,160).map(v=>[v,fn(v)]),[hi,0]].map(xy),'none',0,c,'',opacity)),
      box:(a,b,c,opacity=.2)=>draw(()=>this.rect(Math.min(px(a[0]),px(b[0])),Math.min(py(a[1]),py(b[1])),Math.abs(px(a[0])-px(b[0])),Math.abs(py(a[1])-py(b[1])),c,'none',0,opacity))
    };
  }
  svg(){
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+this.w+' '+this.h+'" width="'+this.w+'" height="'+this.h+'" role="img" font-family="Microsoft YaHei, Noto Sans CJK SC, PingFang SC, Arial, sans-serif" style="background:white">'+this.items.join('')+'</svg>';
  }
}
const one=[94,139,838,246], two=[[81,139,388,228],[564,139,388,228]], three=[[68,139,253,228],[389,139,253,228],[710,139,253,228]];
const axisLine=(ax,points,c=B,width=2.5,dash='',shape='circle')=>{
  ax.poly(points,c,width,'none',dash);
  ax.scatter(points,c,4,shape);
};
const rightAngle=(p,o,d=13,c=K)=>p.poly([[o[0]-d,o[1]],[o[0]-d,o[1]-d],[o[0],o[1]-d]],c,1.4);
function hist(ax,values,lo,hi,bins,c=B,density=true){
  const step=(hi-lo)/bins, counts=Array(bins).fill(0);
  values.forEach(v=>{const i=Math.floor((v-lo)/step);if(i>=0&&i<bins)counts[i]++;});
  counts.forEach((n,i)=>ax.box([lo+step*(i+.04),0],[lo+step*(i+.96),density?n/(values.length*step):n],c,.52));
}
function table(p,x,y,widths,headers,rows,{rh=28,highlight=[]}={}){
  const w=sum(widths);
  p.rect(x,y,w,rh,S);
  p.line([x,y],[x+w,y],K,1.6);
  headers.forEach((s,i)=>p.text(x+sum(widths.slice(0,i))+9,y+rh*.68,s,{size:13,bold:true}));
  rows.forEach((row,j)=>{
    const top=y+(j+1)*rh;
    if(highlight.includes(j))p.rect(x,top,w,rh,'#e3f4ef');
    else if(j%2)p.rect(x,top,w,rh,'#f7f9fc');
    row.forEach((s,i)=>p.text(x+sum(widths.slice(0,i))+9,top+rh*.68,s,{size:13,c:i?B:K,bold:highlight.includes(j)}));
  });
  p.line([x,y+rh],[x+w,y+rh],M,1);
  p.line([x,y+(rows.length+1)*rh],[x+w,y+(rows.length+1)*rh],K,1.6);
}
const slider=(label,min,max,step,value)=>({kind:'range',label,min,max,step,value});
const choice=(label,options,value=0)=>({kind:'select',label,options,value});
const asset=(id,title,caption,render,opts={})=>({
  id,title,caption,...opts,
  draw(values={}){
    const defaults=Object.fromEntries(Object.entries(opts.controls||{}).map(([k,c])=>[k,c.value]));
    const p=new Plot(id,title,caption,opts.height??480);
    render(p,{...defaults,...values});
    return p.svg();
  }
});
function project(box,angle=-.6) {
  const [x,y,w,h]=box;
  const c=Math.cos(angle),s=Math.sin(angle);
  return ([u,v,z])=>[x+w*.52+w*(.105*(u*c-v*s)),y+h*.64+h*(.066*(u*s+v*c)-.11*z)];
}
function plane(p,proj,fn,{c=B,lo=-3,hi=3,opacity=.16}={}){
  const v=(x,y)=>proj([x,y,fn(x,y)]);
  p.poly([v(lo,lo),v(hi,lo),v(hi,hi),v(lo,hi)],c,1.15,c,'',opacity);
  lin(lo,hi,7).forEach(i=>{
    p.line(v(lo,i),v(hi,i),c,1,'',opacity+.09);
    p.line(v(i,lo),v(i,hi),c,1,'',opacity+.09);
  });
}
function axes3(p,pr,labels=['x₁','x₂','y'],range=3.1){
  [[range,0,0],[0,range,0],[0,0,range]].forEach((v,i)=>{
    const [x,y]=pr(v);
    p.arrow(pr([0,0,0]),[x,y],M,1.1);
    p.text(x+8,y-5,labels[i],{size:13,c:M});
  });
}


return {A,B,G,K,L,M,P,Plot,S,V,W,asset,axes3,axisLine,choice,colors,esc,fd,fit,fixed,gauss,hist,integrate,lin,logGamma,mean,model,norm,one,pair,plane,project,rightAngle,rng,signed,slider,sq,sum,table,td,three,two};})();
const chapter = (() => { const { B, G, A, K, M, L, S, W, fit, mean, sum, model, fixed, asset, slider } = plots;

const blue = '#1559a3';
const red = '#bb2751';
const gold = '#f4bf46';
const paleBlue = '#eaf3ff';
const paleRed = '#fceff2';
const paleGold = '#fff4dc';
const paleGreen = '#e5f5ef';
const dash = '7 5';

const centered = (p, x, y, label, style = {}) => p.text(x, y, label, { anchor: 'middle', ...style });
const divider = (p, bottom) => p.line([500, 108], [500, bottom], L, 1);
const doubleArrow = (p, x, top, bottom, color) => {
  p.arrow([x, top], [x, bottom], color, 1.4);
  p.arrow([x, bottom], [x, top], color, 1.4);
};
const mix = (from, to, amount) => from + (to - from) * amount;

const highSpeed = {
  control: [[1, 80], [2, 86]],
  treated: [[1, 100], [2, 118]],
  counterfactual: 106
};

function didAxis(p, box, title) {
  const ax = p.axis(box, [.73, 2.27], [70, 125], {
    title, xt: [1, 2], xlabels: ['t = 1 政策前', 't = 2 政策后'], yt: [70, 80, 90, 100, 110, 120, 125]
  });
  p.text(box[0], box[1] - 36, '经济指数（点）', { c: M, size: 12 });
  for (const [points, color, shape] of [[highSpeed.control, blue, 'circle'], [highSpeed.treated, red, 'square']]) {
    ax.poly(points, color, 3);
    ax.scatter(points, color, 5.3, shape);
    points.forEach(([t, y]) => ax.label(t, y, String(y), { c: color, size: 13, bold: true, anchor: 'end' }, -8, -8));
  }
  return ax;
}

function counterfactual(ax, endpoint, shift = 20) {
  ax.line([1, 80 + shift], [2, endpoint], blue, 2.7, dash);
  if (shift >= 20) {
    ax.dot(2, endpoint, W, 5.5, 'circle', blue);
    ax.label(2, endpoint, String(endpoint), { c: blue, bold: true, size: 13, anchor: 'end' }, -9, -8);
  }
}

function didLegend(p, x, y) {
  p.legend(x, y, [['对照组 C', blue], ['处理组 T', red], ['处理组反事实', blue, dash]]);
}

const education = [10, 12, 14, 16];
const wages = [[17, 23, 27, 29], [33, 41, 47, 51]];
const pooledWage = fit([...education, ...education], wages.flat());
const separateWage = wages.map(group => fit(education, group));
const commonSlope = mean(separateWage.map(([, slope]) => slope));
const parallelWage = wages.map(group => [mean(group) - commonSlope * mean(education), commonSlope]);
const wageFits = [[pooledWage, pooledWage], parallelWage, separateWage];
const residualSum = fits => sum(wages.flatMap((group, j) => group.map((y, i) => (y - model(fits[j])(education[i])) ** 2)));

const crime = [
  { name: '城市 1', a: 40, start: [2, 66], end: [4, 74] },
  { name: '城市 2', a: 20, start: [4, 52], end: [5, 57] },
  { name: '城市 3', a: 0, start: [6, 38], end: [8, 46] },
  { name: '城市 4', a: -20, start: [8, 24], end: [9, 29] }
].map(city => ({ ...city, change: city.end.map((value, i) => value - city.start[i]) }));
const levels = crime.flatMap(({ start, end }) => [start, end]);
const pooledCrime = fit(levels.map(([x]) => x), levels.map(([, y]) => y));
const fdCrime = fit(crime.map(c => c.change[0]), crime.map(c => c.change[1]));

return [
  asset('6-1', '独立混合横截面与面板数据', '横截面按期独立抽样。面板追踪同一批个体，可以按 ID 做一阶差分。', (p, { progress }) => {
    divider(p, 410);
    const panels = [
      { x: 38, title: '独立混合横截面 · 两次独立抽样', ids: [[101, 102, 103], [204, 205, 206]], colors: [blue, G], fills: [paleBlue, paleGreen] },
      { x: 520, title: '面板数据 · 两次追踪同一批家庭', ids: [['A', 'B', 'C'], ['A', 'B', 'C']], colors: [A, A], fills: [paleGold, paleGold] }
    ];
    for (const { x, title, ids, colors, fills } of panels) {
      p.heading(x, 123, title);
      ids.forEach((row, j) => {
        const y = 145 + j * 146;
        p.rect(x, y, 441, 86, fills[j], 'none', 8);
        p.text(x + 18, y + 48, 't = ' + (j + 1), { size: 18, bold: true });
        row.forEach((id, i) => {
          const cx = x + 139 + i * 113;
          p.dot(cx, y + 20, colors[j], 7);
          p.rect(cx - 12, y + 29, 24, 18, colors[j], 'none', 7);
          centered(p, cx, y + 69, String(id), { size: 16, bold: true, c: colors[j] });
        });
      });
    }
    p.line([58, 260], [458, 260], M, 1.3, dash);
    p.rect(161, 250, 195, 20, W);
    centered(p, 258, 265, '重新抽样 · 无 ID 配对', { size: 14, c: M });
    for (let i = 0; i < 3; i++) {
      const cx = 659 + i * 113;
      const amount = Math.max(0, Math.min(1, progress / 60 - i / 3));
      if (amount > 0) p.arrow([cx, 236], [cx, mix(236, 286, amount)], A, 2.6);
    }
    centered(p, 258, 411, '可比较各期的组均值', { c: M, bold: true });
    centered(p, 741, 411, 'Δyᵢ = yᵢ₂ − yᵢ₁，消去固定特质 aᵢ', { c: A, bold: true });
  }, { controls: { progress: slider('连接进度（%）', 0, 100, 1, 0) }, play: { key: 'progress', duration: 1800, label: '追踪同一 ID', resume: true }, poster: { progress: 100 } }),

  asset('6-2', '跨期 Chow 检验：截距平移与斜率转动', 'SSR 从 740 降到 18，再降到 8。检验斜率时，用已允许截距变化的模型作基准。', p => {
    const labels = ['共用截距和斜率', '截距可变 · 共用斜率', '截距和斜率均可变'];
    const captions = ['混合斜率 = 2.5', '共同斜率 = 2.5', '第 1 年 = 2 · 第 2 年 = 3'];
    const boxes = [[73, 153, 241, 215], [393, 153, 241, 215], [713, 153, 241, 215]];
    wageFits.forEach((fits, panel) => {
      const box = boxes[panel];
      const ax = p.axis(box, [9, 17], [14, 55], { title: labels[panel], xt: education, yt: [20, 30, 40, 50] });
      p.text(box[0], 117, '时薪 wage', { c: M, size: 12 });
      for (const [j, group] of wages.entries()) {
        const color = j ? red : blue;
        const predict = model(fits[j]);
        if (panel || j === 0) ax.line([9, predict(9)], [17, predict(17)], panel ? color : K, 2.3, panel ? '' : dash);
        group.forEach((y, i) => {
          const x = education[i];
          ax.line([x, y], [x, predict(x)], color, 1.9, '', .60);
          ax.dot(x, y, color, 4.4, j ? 'square' : 'circle');
        });
      }
      centered(p, box[0] + box[2] / 2, 417, `SSR = ${residualSum(fits)}   ·   ${captions[panel]}`, { bold: true, size: 14 });
    });
    p.dot(76, 449, blue, 4.2); p.text(89, 454, '第 1 年', { c: blue, size: 13 });
    p.dot(162, 449, red, 4.2, 'square'); p.text(175, 454, '第 2 年', { c: red, size: 13 });
    p.text(952, 454, '横轴：教育年数 educ', { c: M, size: 13, anchor: 'end' });
  }, { height: 520 }),

  asset('6-3', '两期 DID：平移反事实与四格回归', '对照组上升 6 点。把这段趋势平移至处理组起点，得到 106，真实终点高出 12 点。', (p, { progress }) => {
    const ax = didAxis(p, [75, 153, 353, 255], '趋势与反事实');
    divider(p, 467);
    const y = ax.py;
    doubleArrow(p, ax.px(1) - 35, y(100), y(80), A);
    p.text(ax.px(1) - 25, y(90) - 7, '基期差', { c: A, size: 12 });
    p.text(ax.px(1) - 25, y(90) + 12, 'β̂₁ = 20', { c: A, size: 14, bold: true });
    doubleArrow(p, ax.px(2) + 20, y(86), y(80), blue);
    p.text(ax.px(2) + 28, y(83) + 4, 'δ̂₀ = 6', { c: blue, size: 13 });
    p.line([ax.px(1), y(100)], [436, y(100)], L, 1.4, dash);
    p.line([ax.px(2), y(118)], [465, y(118)], L, 1.4, dash);
    doubleArrow(p, 436, y(118), y(100), M);
    centered(p, 436, y(118) - 12, '实际 +18', { c: M, size: 12 });
    if (progress > 0) counterfactual(ax, 86 + .2 * progress, .2 * progress);
    if (progress === 100) {
      p.line([ax.px(2) + 6, y(106)], [465, y(106)], L, 1.4, dash);
      doubleArrow(p, 465, y(118), y(106), red);
      centered(p, 465, y(106) + 18, 'δ̂₁ = 12', { c: red, size: 13, bold: true });
    }
    didLegend(p, 76, 455);

    p.heading(531, 139, '饱和回归 · 四格预测值逐项相加');
    const rows = [
      { label: 'C 前', terms: [80, 0, 0, 0] },
      { label: 'C 后', terms: [80, 6, 0, 0] },
      { label: 'T 前', terms: [80, 0, 20, 0] },
      { label: 'T 后', terms: [80, 6, 20, 12] }
    ];
    const fills = [K, blue, A, gold];
    rows.forEach(({ label, terms }, i) => {
      const y = 166 + i * 65;
      p.text(531, y + 30, label, { size: 15, bold: true });
      const total = sum(terms);
      const pieces = terms.filter(Boolean);
      p.text(585, y + 11, pieces.length === 1 ? String(total) : `${pieces.join(' + ')} = ${total}`, { size: 15, bold: true });
      let x = 585;
      terms.forEach((term, j) => {
        if (!term) return;
        const width = term * 2.9;
        p.rect(x, y + 19, width, 21, fills[j]);
        centered(p, x + width / 2, y + 34, j ? '+' + term : String(term), { c: j === 3 ? K : W, size: j === 1 ? 11 : 12, bold: true });
        x += width;
      });
    });
    p.legend(532, 450, [['基准 80', K], ['时间 +6', blue], ['组别 +20', A], ['交互 +12', gold]]);
    p.text(532, 475, '只有处理组后期的 d₂·dT = 1。', { size: 13, c: M });
  }, { height: 545, controls: { progress: slider('平移进度（%）', 0, 100, 1, 0) }, play: { key: 'progress', duration: 2200, label: '平移基准趋势', resume: true }, poster: { progress: 100 } }),

  asset('6-4', '同一个 DID = 12，两种政策效应', '两幅图的四个观测均值相同。处理组无政策时多涨的 4 点，会让 DID 高估 ATT。', p => {
    divider(p, 450);
    const panels = [
      { x: 78, title: '平行趋势成立', cf: highSpeed.counterfactual },
      { x: 553, title: '处理组另有同期招商冲击', cf: 110 }
    ];
    panels.forEach(({ x, title, cf }, i) => {
      const ax = didAxis(p, [x, 156, 343, 231], title);
      counterfactual(ax, cf);
      const arrow = ax.px(2) + 23;
      const y = ax.py;
      p.line([ax.px(2) + 7, y(118)], [arrow + 5, y(118)], L, 1.4, dash);
      p.line([ax.px(2) + 7, y(cf)], [arrow + 5, y(cf)], L, 1.4, dash);
      doubleArrow(p, arrow, y(118), y(cf), red);
      p.text(arrow + 9, (y(118) + y(cf)) / 2 + 4, 'ATT +' + (118 - cf), { c: red, size: 13, bold: true });
      if (i) {
        ax.dot(2, 106, W, 3.7, 'circle', M);
        ax.label(2, 106, '106', { c: M, size: 12, anchor: 'end' }, -9, 9);
        p.line([ax.px(2) + 6, y(106)], [arrow + 5, y(106)], L, 1.4, dash);
        doubleArrow(p, arrow, y(110), y(106), M);
        p.text(arrow + 9, (y(110) + y(106)) / 2 + 7, '趋势差 +4', { c: M, size: 13 });
      }
      didLegend(p, x, 431);
      centered(p, x + 174, 469, i ? 'DID = 12 = ATT 8 + 趋势差 4' : 'DID = ATT = 12', { c: B, size: 17, bold: true });
    });
  }, { height: 535 }),

  asset('6-5', '一阶差分如何扭转混合回归的负斜率', '平移每座城市的起点到原点，终点就是 (Δx, Δy)。相同变化量的城市在右图重合。', (p, { progress }) => {
    divider(p, 460);
    const left = p.axis([74, 150, 389, 245], [0, 10], [0, 80], {
      title: '水平空间 · 混合 OLS 与个体变化', xt: [0, 2, 4, 6, 8, 10], yt: [0, 20, 40, 60, 80], xl: '失业率 x'
    });
    p.text(74, 116, '犯罪率 y', { c: M, size: 12 });
    const pooled = model(pooledCrime);
    left.line([0, pooled(0)], [10, pooled(10)], red, 2.5, dash);
    for (const { name, a, start, end, change } of crime) {
      left.arrow(start, end, blue, 2.5);
      left.dot(...start, blue, 4);
      left.dot(...end, blue, 3.4, 'square');
      const labelY = a >= 0 ? end[1] : start[1];
      left.label(mean([start[0], end[0]]), labelY, `${name} · aᵢ = ${a > 0 ? '+' : ''}${a}`, { c: blue, size: 12, anchor: 'middle' }, 0, a >= 0 ? -10 : 22);
      if (progress > 0 && progress < 100) {
        const shifted = start.map(value => value * (1 - progress / 100));
        left.arrow(shifted, shifted.map((value, j) => value + change[j]), A, 2.8);
        left.dot(...shifted, W, 4, 'circle', A);
      }
    }
    p.legend(74, 454, [[`混合 OLS 斜率 ${fixed(pooledCrime[1]).replace('-', '−')}`, red, dash], ['同城 t = 1 → 2', blue]]);

    const right = p.axis([558, 150, 392, 245], [0, 2.6], [0, 10], {
      title: '差分空间 · 用变动量估计斜率', xt: [0, 1, 2], yt: [0, 2, 4, 6, 8, 10], xl: '失业率变化 Δx'
    });
    p.text(558, 116, '犯罪率变化 Δy', { c: M, size: 12 });
    if (progress === 100) {
      const fd = model(fdCrime);
      right.line([0, fd(0)], [2.6, fd(2.6)], G, 3);
      for (const delta of [1, 2]) {
        const matching = crime.filter(({ change }) => change[0] === delta);
        const [x, y] = matching[0].change;
        right.dot(x, y, G, 6.5);
        right.label(x, y, `(${x}, ${y}) · ${matching.map(({ name }) => name.replace('城市 ', '')).join('、')} 号城`, { c: G, size: 13, bold: true }, 9, 18);
      }
      right.dot(0, fdCrime[0], W, 4.5, 'circle', G);
      right.label(0, fdCrime[0], '共同时间变化 +2', { c: G, size: 13 }, 10, 18);
      p.legend(558, 454, [['Δŷ = 2 + 3 Δx', G]]);
      p.text(558, 478, '原始同城斜率为 4 或 5，差分回归斜率为 3。', { c: M, size: 13 });
    } else {
      centered(p, 754, 286, '将同城箭头的起点平移到 (0, 0)', { c: A, bold: true });
      centered(p, 754, 311, '平移后的终点给出 (Δx, Δy)', { c: M, size: 13 });
    }
  }, { height: 540, controls: { progress: slider('起点归零进度（%）', 0, 100, 1, 0) }, play: { key: 'progress', duration: 2600, label: '将同城起点归零', resume: true }, poster: { progress: 100 } }),

  asset('6-6', '面板按 ID 配对，换样后按格算 DID', '完整配对时，平均个体变化等于两期组均值之差。换样后，仍可用全部观测计算四格 DID。', p => {
    divider(p, 437);
    p.heading(45, 127, '配对面板 · 先做个体差分');
    p.heading(524, 127, '后期换样 · 先求四格均值');
    const before = [90, 110, 70, 90];
    const after = [111, 125, 75, 97];
    const replacement = [120, ...after.slice(1)];
    const ids = ['A', 'B', 'C', 'D'];
    const mid = [98, 347];
    mid.forEach((x, i) => centered(p, x, 157, i ? 't = 2  后期' : 't = 1  前期', { c: M, size: 13 }));
    [573, 809].forEach((x, i) => centered(p, x, 157, i ? 't = 2  后期' : 't = 1  前期', { c: M, size: 13 }));
    ids.forEach((id, i) => {
      const y = 182 + i * 46 + (i >= 2 ? 10 : 0);
      const isTreatment = i < 2;
      const color = isTreatment ? red : blue;
      const fill = isTreatment ? paleRed : paleBlue;
      const dataBox = (x, name, value) => {
        p.rect(x - 47, y, 94, 32, fill, 'none', 5);
        centered(p, x, y + 21, `${name} (${value})`, { c: color, bold: true, size: 14 });
      };
      dataBox(98, id, before[i]); dataBox(347, id, after[i]);
      p.arrow([151, y + 16], [292, y + 16], color, 2);
      p.rect(194, y + 4, 59, 24, W);
      centered(p, 224, y + 22, '+' + (after[i] - before[i]), { c: color, bold: true, size: 15 });
      dataBox(573, id, before[i]); dataBox(809, i ? id : 'E', replacement[i]);
      if (!i) {
        p.line([631, y + 16], [748, y + 16], M, 1.4, dash);
        p.rect(677, y + 1, 25, 30, W);
        centered(p, 690, y + 23, '?', { c: red, size: 20, bold: true });
      }
    });
    for (const [j, label, color, beforeMean, afterMean] of [[0, 'T', red, 100, 122.5], [1, 'C', blue, 80, 86]]) {
      const y = j ? 318 : 216;
      p.poly([[402, y - 24], [399, y - 24], [399, y + 26], [402, y + 26]], color, 1.5);
      p.text(410, y + 3, `${label} 均变 ${j ? 6 : 18}`, { c: color, size: 13, bold: true });
      p.text(865, y + 3, `${label}  ${beforeMean} → ${afterMean}`, { c: color, size: 14, bold: true });
    }
    p.text(51, 406, 'FD 斜率 = 18 − 6 = 12', { c: B, size: 17, bold: true });
    p.text(525, 406, '四格 DID = (122.5 − 100) − (86 − 80) = 16.5', { c: B, size: 16, bold: true });
    p.text(525, 435, 'A、E 各缺一期。B、C、D 若确认同城，可另做共同样本 FD。', { c: M, size: 12 });
  }, { height: 506 }),

  asset('6-7', '长表的一阶差分必须按 ID 分组', '差分写在较晚一期的行上。每座城市的首期为缺失，6 行原始观测得到 4 行有效差分。', p => {
    p.heading(51, 126, '原始长表 · 按城市和时期排序');
    p.heading(552, 126, '分组差分 · Δyᵢₜ = yᵢₜ − yᵢ,ₜ₋₁');
    const cols = [51, 552];
    const groups = [['A', [12, 16, 19], paleBlue, blue], ['B', [28, 27, 32], paleGold, A]];
    const rowHeight = 34;
    const start = 180;
    cols.forEach((x, i) => {
      p.rect(x, 143, 396, 31, S, 'none', 4);
      const labels = i ? ['城市 ID', '时期 t', 'Δy', '算式 / 状态'] : ['城市 ID', '时期 t', 'y', '上一期来源'];
      [14, 106, 186, 247].forEach((dx, j) => p.text(x + dx, 164, labels[j], { size: 13, bold: true }));
    });
    groups.forEach(([id, obs, fill, color], group) => {
      obs.forEach((value, i) => {
        const y = start + (3 * group + i) * rowHeight + 29 * group;
        const diff = i ? value - obs[i - 1] : null;
        cols.forEach((x, j) => {
          p.rect(x, y, 396, rowHeight - 4, j && !i ? S : fill, 'none', 4);
          const labels = j ? [id, i + 1, i ? `${diff > 0 ? '+' : ''}${diff}` : 'NaN', i ? `${value} − ${obs[i - 1]}` : '首期 · 缺失并丢弃'] : [id, i + 1, value, i ? `${id} 的 t = ${i}` : '组内无上一期'];
          [14, 106, 186, 247].forEach((dx, k) => p.text(x + dx, y + 20, labels[k], { c: j && !i ? M : k === 0 ? color : K, size: 14, bold: k === 0 || j === 1 && k === 2 }));
        });
      });
    });
    const boundary = start + 3 * rowHeight + 12;
    p.line([51, boundary], [447, boundary], red, 3);
    p.rect(135, boundary - 11, 228, 22, W);
    centered(p, 249, boundary + 5, 'ID 边界 · 禁止用 B₁ 减 A₃', { c: red, size: 14, bold: true });
    p.line([552, boundary], [948, boundary], L, 1.5, dash);
    p.arrow([465, 231], [533, 231], M, 2);
    p.arrow([465, 360], [533, 360], M, 2);
    centered(p, 750, 451, '有效行数 N(T − 1) = 2 × (3 − 1) = 4', { c: G, size: 16, bold: true });
  }, { height: 520 }),

  asset('6-8', '相邻差分为什么会产生负相关', '两次差分共用 uᵢ₂，且符号一正一负。原误差跨期不相关且方差相等时，相邻差分相关系数为 −0.5。', p => {
    divider(p, 400);
    const ax = p.axis([83, 153, 383, 224], [.7, 3.3], [-.55, 2.8], {
      title: '示例：中间一期误差上升 2', xt: [1, 2, 3], xlabels: ['t = 1', 't = 2', 't = 3'], yt: [0, 1, 2]
    });
    ax.arrow([1, 0], [2, 2], G, 3);
    ax.arrow([2, 2], [3, 0], red, 3);
    ax.dot(1, 0, K, 5); ax.dot(2, 2, B, 6); ax.dot(3, 0, K, 5);
    ax.label(1, 0, 'uᵢ₁ = 0', { c: K, size: 13, anchor: 'middle' }, 0, 20);
    ax.label(2, 2, 'uᵢ₂ = +2', { c: B, size: 15, bold: true, anchor: 'middle' }, 0, -15);
    ax.label(3, 0, 'uᵢ₃ = 0', { c: K, size: 13, anchor: 'middle' }, 0, 20);
    ax.label(1.48, .90, 'Δuᵢ₂ = +2', { c: G, bold: true, anchor: 'end' }, -12, -9);
    ax.label(2.56, .90, 'Δuᵢ₃ = −2', { c: red, bold: true }, 12, -9);
    p.heading(541, 139, '共享项 uᵢ₂ 带着相反的符号');
    p.text(542, 190, 'Δuᵢ₂ =', { bold: true, size: 20 });
    p.text(621, 190, '+uᵢ₂', { c: G, bold: true, size: 20 });
    p.text(681, 190, '− uᵢ₁', { size: 20 });
    p.text(542, 235, 'Δuᵢ₃ =', { bold: true, size: 20 });
    p.text(621, 235, '−uᵢ₂', { c: red, bold: true, size: 20 });
    p.text(681, 235, '+ uᵢ₃', { size: 20 });
    p.line([542, 262], [934, 262], L, 1.3);
    p.text(542, 291, 'Cov(Δuᵢ₃, Δuᵢ₂) = −σᵤ²', { size: 19, bold: true });
    p.text(542, 326, 'Var(Δuᵢ₂) = Var(Δuᵢ₃) = 2σᵤ²', { size: 17 });
    p.text(542, 369, 'Corr(Δuᵢ₃, Δuᵢ₂) = −0.5', { c: B, size: 22, bold: true });
  }),

  asset('6-9', '一阶差分与固定效应如何应对缺期', '第 2 期缺失时，两次相邻差分均缺失。第 1、3 期仍可用现有观测均值做组内变换。', p => {
    divider(p, 569);
    p.heading(54, 126, '一阶差分 FD · 后一期减前一期');
    p.heading(526, 126, '固定效应 FE · 各期减去个体均值');
    const values = [5, 11, 8];
    const boxes = [[94, 162, 352, 130], [566, 162, 352, 130], [94, 382, 352, 130], [566, 382, 352, 130]];
    boxes.forEach((box, i) => {
      const missing = i >= 2;
      const fe = i % 2 === 1;
      const ax = p.axis(box, [.65, 3.35], [3.5, 12.5], { xt: [1, 2, 3], xlabels: ['t = 1', 't = 2', 't = 3'], yt: [4, 6, 8, 10, 12] });
      const observed = values.flatMap((value, t) => missing && t === 1 ? [] : [[t + 1, value]]);
      if (fe) {
        const average = mean(observed.map(([, value]) => value));
        ax.line([.65, average], [3.35, average], G, 1.8, dash);
        p.text(box[0] + 8, ax.py(average) - 8, `ȳᵢ = ${average}`, { c: G, bold: true, size: 13 });
        for (const [t, value] of observed) {
          const change = value - average;
          if (change) ax.arrow([t, average], [t, value], G, 2.8);
          ax.label(t, change ? (value + average) / 2 : value, change > 0 ? '+' + change : String(change).replace('-', '−'), { c: G, size: 14, bold: true }, 10, change ? 4 : 18);
        }
      } else if (!missing) {
        ax.arrow(observed[0], observed[1], blue, 2.8);
        ax.arrow(observed[1], observed[2], blue, 2.8);
        ax.label(1.45, 8, '11 − 5 = +6', { c: blue, bold: true, size: 13, anchor: 'end' }, -5, -12);
        ax.label(2.48, 9.5, '8 − 11 = −3', { c: blue, bold: true, size: 13 }, 1, -10);
      } else {
        ax.line([1, 5], [1.56, 8], M, 1.6, dash);
        ax.line([2.45, 9.6], [3, 8], M, 1.6, dash);
        ax.label(1.65, 8.55, '×', { c: red, size: 23, bold: true, anchor: 'middle' });
        ax.label(2.36, 10, '×', { c: red, size: 23, bold: true, anchor: 'middle' });
      }
      if (missing) ax.label(2, 11.4, '第 2 期缺失', { c: M, size: 13, anchor: 'middle' });
      observed.forEach(([t, value]) => {
        ax.dot(t, value, K, 4.8);
        ax.label(t, value, String(value), { c: K, size: 12, anchor: 'middle' }, 0, -10);
      });
    });
    p.line([54, 335], [946, 335], L, 1.2);
    p.text(54, 363, '缺第 2 期 · 两次相邻差分均缺失', { c: red, size: 15, bold: true });
    p.text(526, 363, '缺第 2 期 · 用 5 和 8 重算均值', { c: G, size: 15, bold: true });
    centered(p, 500, 574, '只有两期且观测齐全时，两个去均值结果分别为 −Δy/2 与 +Δy/2。', { c: M, size: 14 });
  }, { height: 644 })
];

})();
chapter.forEach(item => { item.svgPath = "SVG/第6讲/"+item.id+".svg"; });
window.lessonAssets = {assets: {6:chapter}, chapters:[{"number":6,"name":"简单面板数据方法"}], originals:{"6":[{"title":"DID 分析法图示","path":"讲义原图/第6讲/fig11_did_diagram.png","id":"原图对照 · 6-3"}]}};
})();
export default window.lessonAssets;
