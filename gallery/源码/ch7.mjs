import {B,P,G,A,K,M,L,S,W,V,asset,slider,choice,one,two,three,lin,pair,mean,sum,sq,norm,rng,gauss,fit,model,fixed,signed,rightAngle} from './plot.mjs';
const x=[9,9,11,11,13,13,15,15],y=[44,46,54,56,56,58,66,68], z=[-1,-1,-1,-1,1,1,1,1];
const d=[7,7,9,13,9,9,11,15], dh=[6,8,10,12,8,10,12,14], w=[-1,-1,-1,-1,1,1,1,1];
const g=dh.map((v,i)=>v-10-w[i]), wage=[27,23,27,43,35,31,39,55], h=wage.map((v,i)=>v-model(fit(w,wage))(w[i]));
const u=[3,-1,-3,1,1,-3,-1,3],em=[6,-4,-6,4,4,-6,-4,6];
const eq=(d,s)=>[(d-s)/1.27,(.55*d+.72*s)/1.27];
const shocks=(()=>{
  const r=rng(703);return Array.from({length:40},()=>[14.6+3.8*gauss(r),1.4+3.8*gauss(r)]);
})();
const measurement=(()=>{
  const r=rng(55107), xx=Array.from({length:32},()=>2.1*gauss(r)),m=mean(xx);
  const xs=xx.map(v=>v-m), orth=(v,design)=>{
    let z=v.map(e=>e-mean(v));
    design.forEach(row=>{const c=sum(z.map((e,i)=>e*row[i]))/sum(row.map(sq));z=z.map((e,i)=>e-c*row[i]);});
    return z;
  };
  const e1=orth(xs.map(()=>gauss(r)),[xs]), k=Math.sqrt(sum(xs.map(sq))/(3*sum(e1.map(sq))));
  const e2=orth(xs.map(()=>gauss(r)),[xs,e1]);
  return xs.map((v,i)=>[v,k*e1[i],e2[i],2*v]);
})();
export default [
asset('7-1','内生性与有效工具变量的因果路径','相关性要求 z 能推动 x。外生性与排除限制分别约束 z 与 u 的关联，以及 z 到 y 的直接路径。',p=>{
  [0,1].forEach(j=>{
    const o=j*466, x=j?275:172, y=j?405:392, top=j?303:279;
    p.heading(64+o,124,j?'有效 IV · 只通过 x 影响 y':'遗漏因素同时影响 x 和 y');
    p.node(o+x,306,'x');p.node(o+y,306,'y');p.node(o+top,170,'u',P);
    p.arrowText([o+x+33,306],[o+y-33,306],'结构效应',B,0,-10);
    p.arrow([o+top-14,199],[o+x+12,274],P,2,'5 4');p.arrow([o+top+17,199],[o+y-20,277],P,2,'5 4');
    if(j){
      p.node(o+108,306,'z',G);p.arrowText([o+142,306],[o+x-34,306],'第一阶段',G,0,-9);
      p.line([o+126,280],[o+top-27,187],M,1.2,'5 4');p.text(o+202,231,'×',{size:26,c:P,bold:true});
      p.poly([[o+134,329],[o+214,374],[o+332,374],[o+386,333]],M,1.3,'none','5 4');
      p.text(o+256,382,'×',{c:P,size:24,bold:true});
      p.text(o+130,410,'限制：z 与 u 不相关，且无直接 z → y',{c:M,size:13});
    }else{
      p.text(o+225,240,'u → x',{c:P,size:13,anchor:'end'});
      p.text(o+355,240,'u → y',{c:P,size:13});
      p.tag(o+125,388,'内生性：x 与结构误差 u 相关',P);
    }
  });
}),

asset('7-2','从样本 OLS 到工具变量投影','两组重心为 (10, 50) 与 (14, 62)。组间工资差除以教育差，得到 IV 斜率 3.0。',(p,{t})=>{
  const a=p.axis(two[0],[8,16],[42,70],{title:'工具变量分组与样本拟合',xl:'实际教育 x',yl:'观测工资 y',xt:[8,10,12,14,16]});
  a.curve(model(fit(x,y)),P,[8.1,15.9],1.9,'5 4');
  [0,1].forEach(i=>a.scatter(pair(x.slice(4*i,4*i+4),y.slice(4*i,4*i+4)),i?G:B,5,i?'diamond':'circle'));
  a.line([10,50],[14,62],B,3);
  [[10,50],[14,62]].forEach(([x,y])=>{a.dot(x,y,A,9,'star');a.label(x,y,'('+x+', '+y+')',{c:A,size:12},8,20);});
  p.legend(83,413,[['OLS 3.4',P,'5 4'],['IV 3.0',B]]);
  p.heading(564,125,'样本向量 · 沿 z 取投影');
  const O=[598,342],H=[849,342],X=[849,162],v=[849,342-180*(1-t)];
  p.arrowText(O,[933,342],'中心化的 z',M,5,26);
  p.arrow(O,X,M,1.7,'5 5');p.arrowText(H,X,'v · 组内污染',P,62);
  p.arrowText(O,v,t>.98?'x̂ᶜ':'xᶜ → x̂ᶜ',G,4,-11);
  rightAngle(p,H);p.tag(600,410,'保留工具推动的组间变化',G);
},{controls:{t:slider('沿 z 投影的进度',0,1,.01,1)},play:{key:'t',duration:4700}}),

asset('7-3','弱相关性放大工具变量的渐近偏差','以 |Corr(x, u)| = 0.30 作参照。右图仅显示能构成有效相关矩阵的参数组合。',p=>{
  const a=p.axis(two[0],[.02,.8],[0,8],{title:'给定工具瑕疵的三条偏差曲线',xl:'|Corr(z, x)|',yl:'|Bias IV| / |Bias OLS|',xt:[.02,.15,.3,.5,.8]});
  a.box([.02,0],[.15,8],A,.10);a.line([.02,1],[.8,1],K,1.6,'6 5');
  [[.02,B],[.05,A],[.10,P]].forEach(([v,c])=>a.curve(x=>v/(.3*x),c));
  a.dot(.1,5/3,A,5);a.label(.1,5/3,'(0.10, 1.67 倍)',{c:A,size:12},14,-12);
  a.dot(1/6,1,P,4);a.label(1/6,1,'交点 0.167',{c:P,size:12},14,15);
  p.legend(82,410,[['瑕疵 0.02',B],['0.05',A],['0.10',P]]);
  const b=p.axis(two[1],[.02,.8],[0,.16],{title:'二维参数空间 · 偏差比热图',xl:'|Corr(z, x)|',yl:'|Corr(z, u)|',xt:[.02,.15,.3,.5,.8],yt:[0,.05,.1,.15]});
  const nx=65,ny=34;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=.02+.78*i/nx,y=.16*j/ny,ratio=(y+.08/ny)/(.3*(x+.39/nx));
    b.box([x,y],[x+.78/nx+.0006,y+.16/ny+.0003],ratio>1?P:B,ratio>1?Math.min(.79,.18+.15*ratio):.075+.18*ratio);
  }
  b.curve(x=>.3*x,K,[.02,.53],1.65,'5 4');
  b.label(.35,.135,'IV 偏差更大',{c:K,size:13,bold:true},-95,-4);
  b.label(.58,.061,'OLS 偏差更大',{c:K,size:13,bold:true});
}),

asset('7-4','IV 的负 R² 来自更大的结构残差','8 点例的 IV 结构残差平方和为 136，大于均值基准的总平方和 48，因此 R² = −1.833。',p=>{
  const zz=z,x2=x.map((_,i)=>10+zz[i]+2*(i%4<2?-1:1));
  const y2=x2.map((v,i)=>10+v-4*(i%4<2?-1:1)+(i%2?1:-1)),m=mean(y2);
  const a=p.axis([90,139,600,240],[6.3,13.7],[15.8,24.7],{title:'八点样本 · 正 IV 斜率与负 OLS 斜率',xl:'内生解释变量 x',yl:'y'});
  a.curve(()=>m,M,[6.3,13.7],1.7,'5 4');a.curve(model(fit(x2,y2)),P);a.curve(v=>10+v,B);
  x2.forEach((v,i)=>a.line([v,10+v],[v,y2[i]],B,1.4,'4 3'));
  a.scatter(pair(x2,y2),K,4.4);
  p.legend(91,418,[['OLS 斜率 −0.60',P],['IV 斜率 +1.00',B],['均值基准',M,'5 4']]);
  p.lines(741,198,['SSRᵢᵥ = 136','SSTᵧ = 48','R²ᵢᵥ = 1 − 136/48','= −1.833'],{size:18,leading:37,bold:true,c:B});
}),

asset('7-5','平移供给如何描出需求曲线','数量轴为 q，价格轴为 p。固定需求时，外生降雨只改变供给截距，交点沿需求线移动。',(p,{r,mode})=>{
  const a=p.axis(two[0],[-2,26],[-2,17],{title:'需求和供给都移动',xl:'数量 q',yl:'价格 p'});
  const b=p.axis(two[1],[-2,26],[-2,17],{title:'固定需求 · 降雨移动供给',xl:'数量 q',yl:'价格 p'});
  const track=(ax,d,s)=>{
    ax.curve(q=>d-.72*q,B);ax.curve(q=>s+.55*q,A);
    ax.scatter([eq(d,s)],P,6);
  };
  a.scatter(shocks.map(([d,s])=>eq(d,s)),P,3,'circle',.34);
  const [xx,yy]=[0,1].map(k=>shocks.map(([d,s])=>eq(d,s)[k]));
  a.curve(model(fit(xx,yy)),M,[-1,24],1.5,'5 4');
  const [d,s]=shocks[Math.min(shocks.length-1,Math.floor(r*shocks.length))];
  track(a,mode?d:14.6,mode?s:1.4);
  b.scatter(lin(0,r,Math.max(2,1+Math.floor(r*18))).map(v=>eq(14.6,6-10*v)),G,3,'circle',.68);
  track(b,14.6,6-10*r);
  p.legend(80,416,[['需求',B],['供给',A],['均衡',P],['混合散点回归',M,'5 4']]);
  p.tag(567,416,'降雨指数 '+fixed(r,2)+'   p = '+fixed(eq(14.6,6-10*r)[1]),G);
},{controls:{r:slider('降雨水平 / 演示进度',0,1,.01,.5),mode:choice('左图的曲线',['固定在参考位置','随供需冲击移动'],1)},play:{key:'r',duration:6200}}),

asset('7-6','两阶段最小二乘的三组视图','第三图的组残差加权和为 (−3)(+5) + (−1)(−5) + (1)(−5) + (3)(+5) = 0。',p=>{
  const a=p.axis(three[0],[.65,8.35],[5,16],{title:'① 第一阶段的教育点对',xl:'观测编号',xt:[1,2,3,4,5,6,7,8],yl:'教育'});
  a.line([4.5,5],[4.5,16],M,1,'5 4');
  d.forEach((v,i)=>{
    a.line([i+1,v],[i+1,dh[i]],P,1.35);a.dot(i+1,v,W,3.5,'circle',B);a.dot(i+1,dh[i],B,3.5,'square');
    a.label(i+1,Math.max(v,dh[i]),signed(v-dh[i],0),{size:11,c:P,anchor:'middle'},1,-6);
  });
  const b=p.axis(three[1],[-3.6,3.6],[-12.7,16.5],{title:'② 净变量回归',xl:'g = 2a + b',yl:'净工资 h',xt:[-3,-1,1,3]});
  const c=p.axis(three[2],[-3.6,3.6],[-12.7,16.5],{title:'③ 四组均值与残差',xl:'g = 2a + b',yl:'组均值',xt:[-3,-1,1,3]});
  [b,c].forEach(a=>a.curve(x=>3*x,B));
  b.scatter(pair(g,h),K,4);
  [-3,-1,1,3].forEach(v=>{
    const m=mean(h.filter((_,i)=>g[i]===v));
    c.dot(v,m,G,5);c.line([v,3*v],[v,m],P,1.8);
    c.label(v,(m+3*v)/2,signed(m-3*v,0),{c:P,size:12,bold:true},7);
  });
  p.legend(63,418,[['拟合 d̂',B],['实际 d',M]]);
  p.text(390,418,'穿过原点的拟合 h = 3g',{size:13,c:B,bold:true});
}),

asset('7-7','结构残差与手工第二阶段残差','两种计算的点估计相同。标准误应使用实际教育 d 计算的结构残差。',p=>{
  const a=p.axis(one,[.5,8.5],[-7.6,8.5],{xl:'观测编号',yl:'残差',xt:[1,2,3,4,5,6,7,8],yt:[-6,-3,0,3,6]});
  a.line([.5,0],[8.5,0],M,1.3);
  u.forEach((v,i)=>{
    a.box([i+.69,0],[i+.98,v],B,.75);a.box([i+1.02,0],[i+1.31,em[i]],P,.7);
    a.label(i+.83,v,v,{size:12,c:B,anchor:'middle'},0,v>0?-7:16);
    a.label(i+1.16,em[i],em[i],{size:12,c:P,anchor:'middle'},0,em[i]>0?-7:16);
  });
  p.legend(99,114,[['结构残差 · SSR 40，se 0.447',B],['手工第二阶段残差 · SSR 208，se 1.020',P]]);
}),

asset('7-8','秩条件：共线方向与真正的满秩','左图两列只张成一条线，行列式为 0。右图两列张成面积为 2 的平行四边形。',p=>{
  [[4,2],[0,1]].forEach((v,i)=>{
    const a=p.axis(two[i],[-.35,4.75],[-.28,2.7],{title:i?'满秩 · 两个独立方向':'秩塌缩 · 同一个方向',xl:'内生方向 1',yl:'内生方向 2',xt:[0,1,2,3,4],yt:[0,1,2]});
    if(i)a.poly([[0,0],[2,1],[2,2],[0,1]],G,1,'#d9f4eb');
    a.arrow([0,0],v,i?G:P,3);a.arrow([0,0],[2,1],B,3);
    a.label(2,1,'(2, 1)',{c:B},8,15);a.label(...v,'('+v.join(', ')+')',{c:i?G:P},8,-9);
    p.tag(two[i][0],414,i?'det = 2，秩 = 2':'det = 0，秩 = 1',i?G:P);
  });
}),

asset('7-9','工具强度与外生性两项对照','左图使用正态近似区间展示精度变化。当第一阶段相关性趋于零时，常规区间的推断依据也会变弱。',(p,{c,invalid})=>{
  const a=p.axis(two[0],[-.4,6.4],[.55,4.5],{title:'相关性缩放 · 相同中心、不同精度',xl:'教育系数',yt:[1,2,3,4],ylabels:['当前','c = 0','c = 0.5','c = 1']});
  a.line([3,.55],[3,4.5],A,1.5,'5 4');
  [[1,4],[.5,3],[0,2],[c,1]].forEach(([strength,y])=>{
    if(!strength){a.label(3,y,'不可识别',{anchor:'middle',c:P,size:13},0,-9);return;}
    const rad=1.96*Math.sqrt(.2)/strength;
    a.line([3-rad,y],[3+rad,y],y===1?G:B,2.5);a.dot(3,y,y===1?G:B,4.5);
    a.label(3,y,'se = '+fixed(Math.sqrt(.2)/strength,3),{c:y===1?G:B,size:12,anchor:'middle'},0,-11);
  });
  const b=p.axis(two[1],[-3.5,3.5],[-14.5,19],{title:'第一阶段固定 · 改变结构误差',xl:'拟合教育净值 g',yl:'净工资 h',xt:[-3,-1,1,3]});
  b.curve(x=>3*x,M,[-3.5,3.5],1.5,'5 4');
  b.curve(x=>(3+.8*invalid)*x,invalid?P:B);
  h.forEach((v,i)=>{
    const bump=g[i]<0?-2:2;
    if(invalid)b.line([g[i],v],[g[i],v+bump],P,2);
    b.dot(g[i],v+(invalid?bump:0),g[i]<0?B:G,4);
  });
  p.text(566,412,invalid?'仅 b：3.0 ｜ a 和 b：3.8 ｜ 仅 a：4.0':'合用 a 和 b：3.0，第一阶段 g = 2a + b',{size:13,c:invalid?P:B,bold:true});
},{controls:{c:slider('第一阶段缩放 c',0,1,.05,1),invalid:choice('额外误差',['无外生性破坏','加入 +2a'],0)},play:{key:'invalid',duration:3600}}),

asset('7-10','测量误差的衰减与重复测量 IV','教学点云将 Var(e₁) 设为 Var(x*)/3。加满噪声时 OLS 为 1.50，独立重复测量对应 IV 为 2.00。',(p,{t})=>{
  const a=p.axis(two[0],[-6,6],[-11.3,11.3],{title:'水平测量噪声与斜率衰减',xl:'真实或有噪测量 x',yl:'结果 y'});
  const xx=measurement.map(([v,e])=>v+t*e), yy=measurement.map(v=>v[3]);
  a.curve(x=>2*x,B,[-5.5,5.5],1.4,'5 4');a.curve(model(fit(xx,yy)),P);
  measurement.forEach(([x,e,z,y],i)=>{a.line([x,y],[xx[i],y],P,1,'',.56);});
  a.scatter(measurement.map(([v,e,z,y])=>[v,y]),B,2.8,'circle',.33);
  a.scatter(pair(xx,yy),P,3.4);
  p.tag(83,414,'当前 OLS = '+fixed(fit(xx,yy)[1])+'   结构斜率 = 2.00',P);
  p.heading(564,126,'独立的重复测量提取共同信号');
  p.node(747,163,'x*',G);p.node(619,298,'x',B);p.node(873,298,'z',B);
  p.arrow([723,184],[643,272],G,2);p.arrow([771,184],[849,272],G,2);
  p.arrowText([563,216],[604,268],'e₁',P,-15);p.arrowText([925,213],[889,268],'e₂',P,14);
  p.line([643,225],[849,225],M,1,'5 5');p.text(746,232,'×',{c:P,anchor:'middle',size:24,bold:true});
  p.lines(577,361,['Cov(e₁, e₂) = 0','Cov(z, x) = Var(x*)','Cov(z, y) / Cov(z, x) = 2.00'],{size:15,c:B,leading:24});
},{controls:{t:slider('测量噪声加入比例',0,1,.01,1)},play:{key:'t',duration:5300}})
];

