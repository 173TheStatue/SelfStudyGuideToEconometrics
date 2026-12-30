import {B,P,G,A,K,M,L,S,W,V,asset,slider,one,two,three,lin,pair,mean,sum,sq,rng,gauss,fixed,signed,axisLine,project,axes3,table} from './plot.mjs';
const periods=[1,2,3,4,5], actual=[9.5,11.5,13.5,13.5,14.5], sc=[9.5,11.5,13.5,15.5,17.5];
const placebo=(()=>{
  const rng1=rng(1970), years=lin(1970,2000,31);
  const ca=years.map((year,i)=>year<=1988?1.15*Math.sin(i*1.3):-2-2.03*(year-1989)+1.05*Math.sin(i*.76));
  const others=Array.from({length:22},(_,j)=>years.map((y,i)=>{
    const smooth=Math.sin(i*(.25+(j%4)*.05)+j)+.38*gauss(rng1);
    if(j<19)return .7+.52*smooth+(y>1988?(y-1988)*(.92*Math.sin(j*5)):0);
    return 9.4*smooth+4.5*Math.sin(j);
  }));
  const rows=[ca,...others].map((v,i)=>{
    const pre=mean(v.slice(0,19).map(sq)),post=mean(v.slice(19).map(sq));
    return {v,label:i?'对照 '+String(i).padStart(2,'0'):'加州',pre,ratio:post/pre};
  });
  return {years,rows};
})();
function policy(a,x,lo,hi){a.line([x,lo],[x,hi],A,1.4,'5 5');a.label(x,hi,'干预开始',{c:A,bold:true,size:12},8,17);}
export default [
asset('9-1','非负加权的凸包与线性外推','权重非负且和为 1 时，合成点在线段或凸包内。允许负权重后，预测点可能跑到凸包外。',p=>{
  const pts=[[2.5,2],[4.2,2.7],[5.1,4.8],[2.9,4.4]], target=[7.4,5.7], mix=[4.7,4.4];
  two.forEach((box,i)=>{
    const a=p.axis(box,[0,8.4],[0,7],{title:i?'允许负权重 · 外推':'非负权重 · 凸包内组合',xl:'工业比重（示意）',yl:'人口密度（示意）'});
    a.poly(pts,B,1.7,'#e9effe');
    a.scatter(pts,B,5);
    pts.forEach(([x,y],i)=>a.label(x,y,'供体 '+(i+1),{c:B,size:12},i===3?-8:7,i===3?-11:17));
    a.dot(...target,A,10,'star');a.label(...target,'目标 A',{c:A,bold:true,size:13,anchor:'end'},-11,-7);
    if(i){
      const f=x=>2+(x-2.5)*(4.8-2)/(5.1-2.5);
      a.curve(f,P,[1.3,7.6],2,'6 4');
      const v=1.5*5.1-.5*2.5, y=f(v);
      a.dot(v,y,P,7,'diamond');a.label(v,y,'1.5 × 供体 3 − 0.5 × 供体 1',{c:P,anchor:'end',size:12},-10,-8);
    }else{
      a.line(mix,target,M,1.1,'5 5');a.dot(...mix,G,7,'diamond');
      a.label(...mix,'合成 A',{c:G,bold:true,size:13,anchor:'end'},-9,-11);
    }
  });
}),

asset('9-2','DID 平移与合成控制的干预前拟合','同一组示意轨迹。DID 平移调整基准水平，SCM 用候选城市的非负权重尝试同时匹配水平和走势。',p=>{
  const t=lin(0,10,11), d1=t.map(x=>5+.76*x),d2=t.map(x=>3.1+.28*x),sc=t.map((_,i)=>.85*d1[i]+.15*d2[i]),obs=sc.map((v,i)=>v-Math.max(0,i-5)*.49);
  two.forEach((box,i)=>{
    const a=p.axis(box,[0,10],[2.5,14],{title:i?'SCM · 前期水平与坡度贴合':'DID · 平移无法消除斜率差',xl:'相对年份',yl:'人均 GDP（示意）'});
    policy(a,6,2.5,14);
    if(i){
      [d1,d2].forEach(v=>a.poly(pair(t,v),M,1.2,'none','5 5',.53));
      a.poly(pair(t,sc),G,2.6,'none','7 4');
    }else{
      const mv=d1.map((v,j)=>(v+d2[j])/2),offset=obs[5]-mv[5];
      a.poly(pair(t,mv),M,1.55,'none','6 4');
      a.poly(pair(t,mv.map(v=>v+offset)),P,2.4,'none','6 4');
    }
    axisLine(a,pair(t,obs),B,2.4);
    p.legend(box[0],414,i?[['处理组',B],['加权反事实',G,'6 4'],['候选地区',M,'5 5']]:[['处理组',B],['平移反事实',P,'6 4'],['供体均值',M,'5 4']]);
  });
}),

asset('9-3','特征权重和凸包切点','相同尺度下，最优合成点为 (3 − 2v, 1 + 2v)。v = 0 或 1 时等高线退化。',(p,{v})=>{
  const a=p.axis([116,128,328,328],[0,4.5],[0,4.5],{xl:'特征 xₐ',yl:'特征 xᵦ',xt:[0,1,2,3,4],yt:[0,1,2,3,4]});
  const ax=3-2*v,ay=1+2*v,m=4*v*(1-v);
  if(v>0&&v<1){
    const rx=Math.sqrt(m/v),ry=Math.sqrt(m/(1-v));
    const outline=lin(0,2*Math.PI,250).map(t=>[1+rx*Math.cos(t),1+ry*Math.sin(t)]);
    a.poly(outline,G,2,'#def5ed');
  }else if(v===0)a.line([0,1],[4.5,1],G,2,'6 4');
  else a.line([1,0],[1,4.5],G,2,'6 4');
  a.line([0,4],[4,0],B,2.7);a.dot(0,4,B,5);a.dot(4,0,B,5);
  a.label(0,4,'B (0, 4)',{c:B,size:13},8,-10);a.label(4,0,'C (4, 0)',{c:B,size:13,anchor:'end'},-9,-11);
  a.dot(2,2,W,5.5,'circle',M);
  a.poly([[ax,ay],[1,ay],[1,1]],A,1.8,'none','5 3');
  a.dot(1,1,A,10,'star');a.label(1,1,'A (1, 1)',{c:A,bold:true,size:13},8,20);
  a.dot(ax,ay,G,7,'diamond');a.label(ax,ay,'('+fixed(ax,2)+', '+fixed(ay,2)+')',{c:G,bold:true,size:13},12,-8);
  p.heading(538,151,'供体凸包：xₐ + xᵦ = 4');
  p.lines(539,195,['特征权重 v = '+fixed(v,2),'供体权重 wᴮ = '+fixed(.25+.5*v,3),'内层最小损失 = '+fixed(m,3)],{size:20,c:G,leading:41,bold:true});
  p.lines(539,333,['目标 − 合成点','Δxₐ = '+fixed(1-ax,2)+'   Δxᵦ = '+fixed(1-ay,2),'等权重参照：v = 0.50 时为 (2, 2)'],{size:16,c:M,leading:30});
},{height:553,controls:{v:slider('特征 xₐ 的权重 v',0,1,.01,.75)},play:{key:'v',duration:6200}}),

asset('9-4','内层供体权重与外层特征权重','内层寻找给定 v 下的最优城市配比。外层使用相同干预前 MSPE 比较所有 v。',p=>{
  const a=p.axis(two[0],[0,1],[0,7.5],{title:'内层优化 · 给定 v 求 wᴮ',xl:'供体 B 权重 wᴮ',yl:'加权特征损失'});
  [.5,.75].forEach((v,i)=>{
    const f=w=>v*sq(1-4*(1-w))+(1-v)*sq(1-4*w),w=.25+.5*v;
    a.curve(f,i?G:M,[0,1],2.7,i?'':'6 4');a.dot(w,f(w),i?G:M,5);
    a.label(w,f(w),i?'(0.625, 0.75)':'(0.50, 1.00)',{c:i?G:M,anchor:i?'start':'end',size:12},i?6:-7,-10);
  });
  p.legend(89,413,[['v = 0.50',M,'6 4'],['v = 0.75',G]]);
  const b=p.axis(two[1],[0,1],[0,2.65],{title:'外层优化 · 所有 v 共用同一误差尺',xl:'特征权重 v',yl:'干预前 MSPE'});
  const f=v=>sq(2*v-1.5);
  b.curve(f,B);b.scatter([0,.25,.5,.75,1].map(v=>[v,f(v)]),B,4);
  b.dot(.75,0,G,10,'star');b.label(.75,0,'v* = 0.75',{c:G,bold:true,size:14},-38,-24);
  [0,1].forEach(x=>b.label(x,f(x),'×',{c:P,bold:true,size:22,anchor:'middle'},0,-9));
  p.text(566,415,'端点的特征损失为 0，历史 MSPE 仍大于 0。',{size:13,c:P});
}),

asset('9-5','合成轨迹、处理效应与外溢偏误','B 的第 4 期结果由 14 变为 16，经 0.625 权重使合成值抬高 1.25。干预前的三个点完全相同。',p=>{
  const main=p.axis([94,141,836,161],[.83,5.16],[8,19],{title:'结果轨迹 · 真实 A 与合成 A',xt:periods,yl:'结果指标'});
  policy(main,3.5,8,19);
  axisLine(main,pair(periods,actual),B);
  main.poly(pair(periods,sc),G,2.4,'none','5 4');
  periods.forEach((v,i)=>main.dot(v,sc[i],W,5,'circle',G));
  p.legend(600,121,[['真实 A',B],['合成 A',G,'5 4']]);
  main.label(5,17.5,'17.5',{c:G,anchor:'end',size:13},-8,-9);main.label(5,14.5,'14.5',{c:B,anchor:'end',size:13},-8,18);
  [[94,'基准差值',-2],[567,'供体 B 在第 4 期受外溢',-3.25]].forEach(([left,title,v])=>{
    const a=p.axis([left,406,363,146],[.85,5.16],[-4,.5],{title,xt:periods,yt:[-4,-3,-2,-1,0],yl:'真实 A − 合成 A',xl:'时期 t'});
    policy(a,3.5,-4,.5);a.line([1,0],[5,0],M,1.4,'6 4');
    const g=[0,0,0,v,-3];
    a.poly([[1,0],...pair(periods,g),[5,0]],'none',0,'#fce1ef');
    axisLine(a,pair(periods,g),P);
    a.label(4,v,fixed(v,v===-2?0:2),{c:P,bold:true,size:13,anchor:'end'},-9,17);
  });
},{height:651}),

asset('9-6','合成巴斯克的凸包边界投影','三维坐标为示意。巴斯克案例的正权重为加泰罗尼亚 0.8508、马德里 0.1492。',p=>{
  const pr=project([90,135,662,242],-.47);
  const coords=[[-2,-2,0],[2,-2,0],[3,1,0],[1,3,0],[-2,1,0],[-1,-1,2],[2,-1,2],[2.8,1.7,2.5]];
  const faces=[[0,1,2,3,4],[0,1,6,5],[0,4,5],[1,2,7,6],[2,3,7],[3,4,5,7],[5,6,7]];
  faces.forEach(indices=>p.poly(indices.map(i=>pr(coords[i])),B,1.2,'#c5d7fa','',.36));
  axes3(p,pr,['工业比重','人力资本','投资率'],4);
  const [c,m]=coords.slice(6),mix=c.map((v,i)=>.8508*v+.1492*m[i]);
  const perpendicular=[1,-.35,.29], bas=mix.map((v,i)=>v+perpendicular[i]);
  p.line(pr(c),pr(m),G,4);p.line(pr(mix),pr(bas),A,2.7,'5 4');
  [c,m,mix,bas].forEach((v,i)=>p.dot(...pr(v),[B,B,G,A][i],[5,5,7,11][i],i===3?'star':i===2?'diamond':'circle'));
  p.text(pr(c)[0]-15,pr(c)[1]-15,'加泰罗尼亚',{c:B,anchor:'end',size:14,bold:true});
  p.text(pr(m)[0]+13,pr(m)[1]+12,'马德里',{c:B,size:14,bold:true});
  p.text(pr(bas)[0]+12,pr(bas)[1]-14,'巴斯克',{c:A,size:15,bold:true});
  p.lines(741,161,['边界上的合成点','85.08% 加泰罗尼亚','14.92% 马德里','其余供体权重为 0'],{c:G,size:17,leading:37,bold:true});
}),

asset('9-7','只匹配均值与匹配多个历史锚点','轨迹为教学示意。左图两条线在 1980—1988 的平均值相同，右图三个年份被纳入拟合。',p=>{
  const yrs=lin(1970,1988,19), real=yrs.map(y=>y<=1980?75+3.2*(y-1970):107-3.7*(y-1980));
  const m=mean(real.slice(10)), bad=yrs.map((y,i)=>2*m-real[i]), anchor=[1975,1980,1988];
  const close=yrs.map((y,i)=>real[i]+(anchor.includes(y)?0:1.7*Math.sin(i*1.37)));
  two.forEach((box,i)=>{
    const a=p.axis(box,[1970,1988],[66,111],{title:i?'加入三个历史结果锚点':'只匹配均值 · 走势分叉',xl:'年份',yl:'人均香烟消费（示意）',xt:[1970,1975,1980,1988]});
    a.poly(pair(yrs,real),B,2.8);a.poly(pair(yrs,i?close:bad),i?G:P,2.3,'none','6 4');
    if(!i){
      a.line([1980,m],[1988,m],M,1,'3 4');a.label(1970,m,'共同均值 '+fixed(m,1),{c:M,size:12},8,-9);
    }else anchor.forEach(y=>{
      const v=real[y-1970];a.dot(y,v,G,8,'diamond');
      a.label(y,v,y,{c:G,bold:true,size:13,anchor:y===1988?'end':'middle'},y===1988?-9:0,-12);
    });
    p.legend(box[0],414,[['真实路径',B],['合成路径',i?G:P,'6 4']]);
  });
}),

asset('9-8','安慰剂筛选与前后拟合误差比','教学模拟。左图按 2 倍加州干预前 MSPE 筛选，右图在全部 23 个单位中按比值排名。',(p,{filter})=>{
  const {years,rows}=placebo,cut=2*rows[0].pre, pool=rows.filter(r=>r.pre<=cut);
  const a=p.axis([85,141,459,338],[1970,2000],[-30,22],{title:'安慰剂差值轨迹 · '+(filter?'筛选后':'筛选前'),xt:[1970,1980,1988,2000],xl:'年份',yl:'处理差值'});
  policy(a,1988.5,-30,22);a.line([1970,0],[2000,0],M,1,'5 5');
  rows.slice(1).forEach(r=>{
    if(filter&&r.pre>cut)return;
    a.poly(pair(years,r.v),M,r.pre>cut?1.5:1,'none',r.pre>cut?'5 4':'',r.pre>cut?.44:.35);
  });
  a.poly(pair(years,rows[0].v),B,3);
  p.tag(87,548,'保留 '+(pool.length-1)+' 个对照，排除 '+(rows.length-pool.length)+' 个',G);
  const sorted=[...rows].sort((a,b)=>b.ratio-a.ratio);
  const b=p.axis([651,142,280,476],[0,sorted[0].ratio*1.16],[-.5,sorted.length-.5],{title:'Post/Pre MSPE · 全部单位排名',yt:[],xl:'MSPE 比值'});
  sorted.forEach((r,i)=>{
    const y=sorted.length-1-i,c=r.label==='加州'?P:M;
    b.box([0,y-.31],[r.ratio,y+.31],c,r.label==='加州'?.8:.45);
    b.label(0,y,r.label,{c,anchor:'end',size:12},-8,4);
    b.label(r.ratio,y,fixed(r.ratio,1),{c,size:11},5,4);
  });
  const rank=sorted.indexOf(rows[0])+1;
  p.lines(87,589,['加州秩比 '+rank+' / '+rows.length,'极小的分母会放大比值。'],{size:13,c:P,bold:true,leading:21});
},{height:723,controls:{filter:{kind:'select',label:'安慰剂图',options:['筛选前','筛选后'],value:0}},play:{key:'filter',duration:3600}})
];

