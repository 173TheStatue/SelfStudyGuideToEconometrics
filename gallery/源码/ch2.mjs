import {B,P,G,A,K,M,L,S,W,V,asset,slider,choice,one,two,three,lin,pair,fit,model,mean,sum,sq,norm,rng,gauss,hist,fixed,signed,rightAngle} from './plot.mjs';
import traced from './traced-data.mjs';
const x=[0,1,2,3,4], y=[11,9.5,13,10.5,14], prf=v=>10+.5*v, ols=model(fit(x,y));
const residual=(ax,x,y,f,c=P)=>x.forEach((v,i)=>ax.line([v,f(v)],[v,y[i]],c,2,'4 3'));
const cloud= (n,seed)=>{const r=rng(seed);return Array.from({length:n},()=>gauss(r));};
const common={xl:'x（教育年数 − 10）',yl:'y（工资）'};
const samples=Array.from({length:1000},(_,i)=>cloud(5,896+i*171));
export default [
asset('ANIM-01','条件分布的垂直切片与中心连线','蓝线是结构均值线。切换到 E(u | x) ≠ 0，切片中心会系统偏离蓝线。',(p,{x:at,mode})=>{
  const a=p.axis(one,[-3.3,3.5],[1,13],{xl:'解释变量 x',yl:'结果 y'});
  const cols=lin(-3,3,31), center=v=>7+v*(mode?.8:0)+.85*v;
  const data=cols.flatMap((v,i)=>{
    const raw=cloud(14,601+31*i),m=mean(raw);
    return raw.map(e=>[v,center(v)+.85*(e-m)]);
  });
  a.scatter(data,B,2.2,'circle',.22);
  a.box([at-.11,1],[at+.11,13],A,.18);
  a.curve(v=>7+.85*v,B,[-3,3]);
  a.curve(center,P,[-3,at],2,'5 5');
  const density=lin(center(at)-3,center(at)+3,91).map(v=>[at+.17+1.15*norm(v,center(at),.85),v]);
  a.poly([[at+.17,center(at)-3],...density,[at+.17,center(at)+3]],G,1.5,'#d8f1e8');
  a.dot(at,center(at),P,6);
  p.legend(105,115,[['结构均值',B],['切片样本均值轨迹',P,'5 5'],['垂直条件密度（厚度表示密度）',G]]);
  p.tag(664,115,'x = '+fixed(at,1)+'   切片均值 = '+fixed(center(at),2),G);
},{controls:{x:slider('切片位置 x',-3,3,.2,0),mode:choice('条件均值',['E(u | x) = 0','E(u | x) ≠ 0'])},play:{key:'x',duration:5300}}),

asset('FIG-01','不相关与均值独立','对称性使 Cov(x, u) = 0。各列的条件均值满足 E(u | x) = x² − 2。',p=>{
  const a=p.axis(one,[-2.55,2.55],[-2.8,3],{xt:[-2,-1,0,1,2],xl:'x（等概率取五个值）',yl:'扰动 u'});
  const xx=[-2,-1,0,1,2], rr=rng(302);
  a.line([-2.55,0],[2.55,0],M,2,'7 5');
  a.scatter(xx.flatMap(v=>lin(-.36,.36,15).map(e=>[v+.085*gauss(rr),v*v-2+e])),B,3,'circle',.38);
  a.curve(v=>v*v-2,P,[-2,2]);
  xx.forEach(v=>a.dot(v,v*v-2,P,5)); a.label(0,-2,'E(u | x = 0) = −2',{c:P,bold:true},12,20);
  a.label(2,2,'E(u | x = ±2) = +2',{c:P,anchor:'end'},-12,-12);
  a.label(1.95,0,'Cov(x, u) = 0',{c:M},-130,-10);
}),

asset('FIG-02','同一组观测的总体线与样本线','总体误差以未知总体线为基准，样本残差以可由观测估计的 OLS 线为基准。',p=>{
  const xx=[0,1.4,2.6,4],yy=[10.8,10.2,13,13.2],sr=model(fit(xx,yy));
  two.forEach((box,i)=>{
    const a=p.axis(box,[-.25,4.45],[9,14],{...common,title:i?'样本视角 · SRF':'总体视角 · PRF'});
    const line=i?sr:prf, c=i?B:P;
    a.curve(line,i?B:K,[-.25,4.45],2.5,i?'':'6 5');
    a.scatter(pair(xx,yy),K,5);
    residual(a,xx,yy,line,c);
    xx.forEach((v,j)=>a.label(v,(yy[j]+line(v))/2,(i?'û':'u')+'₁₂₃₄'[j],{c,bold:true},8,3));
    a.label(3.38,line(3.38),i?'样本拟合线':'未知总体线',{c,anchor:'end'},2,20);
  });
}),

asset('ANIM-02','竖直残差平方与参数空间的最低点','五人样本的最小 SSR = 8.80，对应 b₀ = 10.20、b₁ = 0.70，此时合力和力矩都为 0。',(p,{b0,b1})=>{
  const a=p.axis(two[0],[-.25,5.9],[8,16],{...common,title:'数据空间 · 五个竖直残差'});
  const b=p.axis(two[1],[8,12.4],[-.5,1.85],{title:'参数空间 · SSR 等高线',xl:'截距 b₀',yl:'斜率 b₁'});
  const line=v=>b0+b1*v, e=x.map((v,i)=>y[i]-line(v)),ss=sum(e.map(sq));
  x.forEach((v,i)=>{
    const len=Math.abs(a.py(line(v))-a.py(y[i]));
    a.box([v,Math.max(line(v),y[i])],[v+len/(388/6.15),Math.min(line(v),y[i])],A,.21);
    a.line([v,line(v)],[v,y[i]],P,2.1);
  });
  a.curve(line,B,[-.25,4.6]); a.scatter(pair(x,y),K,5); a.dot(2,11.6,A,8,'diamond');
  [2,5,10,20,40,75].reverse().forEach((v,i)=>{
    const pts=lin(0,2*Math.PI,161).map(t=>{
      const db1=Math.sqrt(v/10)*Math.sin(t), db0=Math.sqrt(v/5)*Math.cos(t)-2*db1;
      return [10.2+db0,.7+db1];
    });
    b.poly(pts,L,1.1,i%2?'#f0f3fd':'#f5f8ff');
  });
  b.dot(10.2,.7,A,11,'star'); b.dot(b0,b1,P,6);
  p.tag(588,408,'当前 SSR = '+fixed(ss),P);
  p.text(81,418,'Σrᵢ = '+fixed(sum(e))+'      Σ(xᵢ − x̄)rᵢ = '+fixed(sum(e.map((v,i)=>v*(x[i]-2)))),{size:14,bold:true});
},{controls:{b0:slider('截距 b₀',8,12.4,.05,11.3),b1:slider('斜率 b₁',-.5,1.8,.025,.2)},action:{label:'自动寻优',values:{b0:10.2,b1:.7},duration:1100}}),

asset('FIG-03','总偏差、解释部分与残差','在含截距 OLS 中，拟合偏差向量与残差向量正交，因此 SST = SSE + SSR。',p=>{
  const a=p.axis(two[0],[-.2,5.8],[9,15],{...common,title:'逐点分解 · 以第五人为例'});
  a.curve(ols,B,[0,4.5]); a.line([0,11.6],[5.5,11.6],M,1.6,'5 5');
  a.scatter(pair(x,y),K,4);
  [[11.6,M],[13,B],[14,P]].forEach(([v,c])=>a.dot(4,v,c,5));
  a.line([4,11.6],[4,13],B,3); a.line([4,13],[4,14],P,3);
  a.line([4.75,11.6],[4.75,14],G,2);
  [11.6,14].forEach(v=>a.line([4.61,v],[4.9,v],G,2));
  a.label(0,11.6,'均值 ȳ = 11.6',{c:M},8,18);
  a.label(4,12.18,'ŷᵢ − ȳ',{c:B,anchor:'end'},-8);
  a.label(4,13.5,'ûᵢ',{c:P,anchor:'end'},-8);
  a.label(4.75,12.75,'yᵢ − ȳ',{c:G},8);
  p.heading(565,125,'样本空间 · 勾股分解');
  const o=[614,353],u=[758,353],v=[758,160];
  p.poly([o,u,v],B,1,'#eef1ff');p.arrow(o,u,B,3);p.arrow(u,v,P,3);p.arrow(o,v,G,3);rightAngle(p,u);
  p.text(683,378,'√SSE',{c:B,anchor:'middle'});
  p.text(773,252,'√SSR',{c:P});p.text(651,244,'√SST',{c:G});
  p.tag(614,412,'13.70 = 4.90 + 8.80',B);
}),

asset('ANIM-03','单位换算与对数变换','点层由讲义原图可辨识的标记描摹。回归线及系数来自讲义，重叠或裁切的观测可能缺失。',(p,{dollars,dec,t})=>{
  const yScale=dollars?1000:1,xScale=dec?.01:1;
  const a=p.axis(two[0],[0,58],[0,16000],{title:'第一幕 · CEO 薪酬的单位换算',xt:[0,10,20,30,40,50],xlabels:[0,10,20,30,40,50].map(v=>fixed(v*xScale,dec?2:0)),yt:[0,4000,8000,12000,16000],ylabels:[0,4000,8000,12000,16000].map(v=>v*yScale),xl:dec?'ROE（小数）':'ROE（%）',yl:dollars?'薪酬（美元）':'薪酬（千美元）'});
  a.scatter(traced.ceo,B,2.55,'circle',.43);
  a.curve(v=>963.191+18.501*v,B);
  a.label(36,3550,'讲义回归线',{c:B},8);
  p.text(81,414,'截距 '+fixed(963.191*yScale,3)+'   斜率 '+fixed(18.501*yScale/xScale,3)+'   R² = 0.013',{size:13,bold:true});
  const curve=v=>.584+.083*v, change=v=>(1-t)*Math.exp(v)+t*v;
  const b=p.axis(two[1],[-.2,18.9],[change(-.83),change(2.81)],{title:'第二幕 · 工资曲线逐步取对数',xl:'教育年数',yl:t===1?'log(wage)':t===0?'wage':'过渡尺度'});
  const pts=traced.wage.map(([e,w])=>[Math.max(0,e),change(Math.log(w))]);
  b.scatter(pts,B,2.6,'circle',.29); b.curve(v=>change(curve(v)),P);
  p.text(564,414,'讲义的对数拟合斜率 = 0.083',{size:13,c:P,bold:true});
},{controls:{dollars:choice('薪酬单位',['千美元','美元']),dec:choice('ROE 单位',['百分数','小数']),t:slider('对数变换进度',0,1,.01,0)},play:{key:'t',duration:5300}}),

asset('FIG-04','五人样本的两种误差与斜率权重','x = 2 时斜率权重为 0。两端 x = 0、4 的权重绝对值最大。',p=>{
  two.forEach((box,i)=>{
    const a=p.axis(box,[-.08,4.12],[9,15],{...common,xt:x,title:i?'样本残差 ûᵢ':'总体误差 uᵢ'});
    a.line([2,9],[2,15],M,1,'5 5');a.curve(prf,K,[0,4],1.6,'6 4');a.curve(ols,B,[0,4]);
    residual(a,x,y,i?ols:prf,i?B:P);
    a.scatter(pair(x,y),K,5);
    x.forEach(v=>a.label(v,9,signed((v-2)/10,1),{c:G,anchor:'middle',bold:true,size:12},0,40));
    [i?3:2,4].forEach(j=>a.label(x[j],y[j],signed(y[j]-(i?ols:prf)(x[j]),1),{c:i?B:P,anchor:'end',bold:true},-7,-5));
  });
  p.legend(373,112,[['总体线',K,'6 4'],['样本 OLS',B]]);
}),

asset('ANIM-04','重复抽样与解释变量的分布宽度','理论 SD(β̂₁ | X) = σ / √SSTₓ。将 x 的宽度翻倍，斜率方差降为四分之一。',(p,{width,sigma,n})=>{
  const xx=x.map(v=>2+width*(v-2)), ss=10*width**2;
  const estimates=samples.slice(0,n).map(u=>fit(xx,xx.map((v,i)=>prf(v)+sigma*u[i])));
  const yy=xx.map((v,i)=>prf(v)+sigma*samples[n-1][i]),sd=sigma/Math.sqrt(ss);
  const a=p.axis(two[0],[-2.2,6.2],[1,21],{title:'最新一次五人抽样',...common});
  a.curve(prf,K,[-2.2,6.2],2.2,'6 5');
  estimates.slice(-8).forEach((v,i)=>a.curve(model(v),B,[xx[0],xx[4]],i===Math.min(7,n-1)?2.4:.55));
  a.scatter(pair(xx,yy),P,4.8);
  const b=p.axis(two[1],[-6,7],[0,Math.max(.5,n>20?1.36/(sd*Math.sqrt(2*Math.PI)):1/(n*.25))],{title:'累计斜率分布',xl:'每次抽样的 β̂₁',yl:'密度'});
  hist(b,estimates.map(v=>v[1]),-6,7,52);
  b.line([.5,0],[.5,8],A,2,'6 4');
  p.text(81,415,'SSTₓ = '+fixed(ss)+'   σ = '+fixed(sigma)+'   理论 SD = '+fixed(sd,3),{size:14});
  p.text(564,415,n+' 次   平均斜率 = '+fixed(mean(estimates.map(v=>v[1])),3),{size:14,bold:true});
},{controls:{width:slider('x 分布宽度',.5,2,.05,1),sigma:slider('噪声 σ',.5,3,.05,2),n:slider('抽样次数',1,1000,1,1000)},play:{key:'n',duration:16000}}),

asset('FIG-05','固定设计下的偏误与异方差','共用 5,000 组标准正态噪声与同一分箱。竖虚线标理论中心，金线标结构真值。',p=>{
  const r=rng(56683), noise=Array.from({length:5000},()=>x.map(()=>gauss(r)));
  const cases=[['基准 · 同方差',.5,.4,()=>2,B],['外生性失效',.8,.4,()=>2,P],['异方差',.5,.485,v=>1+v/2,G]];
  cases.forEach(([title,mu,vr,sig,c],j)=>{
    const a=p.axis(three[j],[-2,3.2],[0,.81],{title,xl:'β̂₁',yl:'密度'});
    const sample=noise.map(z=>mu+sum(z.map((e,i)=>e*sig(i)*(i-2)/10)));
    hist(a,sample,-2,3.2,32,c);
    a.curve(v=>norm(v,mu,Math.sqrt(vr)),c);
    a.line([.5,0],[.5,.81],A,1.8,'3 4');
    a.line([mu,0],[mu,.76],c,1.5,'7 4');
    p.text(three[j][0],416,'E(β̂₁) = '+fixed(mu,1)+'   Var = '+vr,{size:13,bold:true,c});
  });
}),

asset('FIG-06','误差平方和的三向分流','五人实验班已经估计截距与斜率。残差空间余下 5 − 2 = 3 个自由度。',p=>{
  p.heading(85,133,'原始总误差能量 ｜ Σuᵢ² = 11.0');
  p.rect(85,154,825,45,S,L,5);
  p.text(497,183,'11.0', {size:20,bold:true,anchor:'middle'});
  p.arrow([497,205],[497,247],M,2);
  // The affine design decomposes into constant and centered regressor directions.
  const vals=[[8.8,B,'样本残差  8.8','3 维'],[1.8,G,'均值方向  1.8','1 维'],[.4,A,'斜率方向  0.4','1 维']];
  let start=85;
  vals.forEach(([v,c,label,df],i)=>{
    const width=825*v/11, target=[270,630,840][i];
    p.rect(start,257,width,51,c);
    p.poly([[start+width/2,308],[start+width/2,326],[target,355]],c,1.6);
    p.text(target,378,label,{anchor:'middle',c,bold:true,size:18});p.text(target,405,df,{anchor:'middle',c,size:14});
    start+=width;
  });
  const r=rng(20260206);
  const accum=[0,0,0];
  for(let j=0;j<5000;j++){
    const err=x.map(()=>2*gauss(r)),m=mean(err),b=sum(err.map((v,i)=>v*(x[i]-2)))/10;
    accum[0]+=sum(err.map((v,i)=>sq(v-m-b*(x[i]-2))));
    accum[1]+=5*m*m;
    accum[2]+=10*b*b;
  }
  p.heading(85,455,'5,000 次固定设计模拟 ｜ n = 5，σ² = 4');
  let left=85;
  [12,4,4].forEach((n,i)=>{
    const w=825*n/20,c=vals[i][1];
    p.rect(left,472,w,33,c);
    p.text(left+w/2,494,'理论 '+n,{size:14,c:W,anchor:'middle',bold:true});
    p.text(left+w/2,529,'模拟均值 '+fixed(accum[i]/5000),{size:14,c,anchor:'middle'});
    left+=w;
  });
},{height:600}),

asset('FIG-07','自由回归、过原点回归与只含常数','同一组观测下，模型约束分别决定直线是否经过原点，以及斜率是否固定为 0。',p=>{
  const xx=[4,5,6,7,8,9,10], yy=[8.8,10.2,10.2,12.1,13.1,14,15.1], [a0,b0]=fit(xx,yy),through=sum(xx.map((v,i)=>v*yy[i]))/sum(xx.map(sq)),m=mean(yy);
  const sets=[['含截距 OLS',v=>a0+b0*v],['过原点 OLS',v=>through*v],['只含常数',()=>m]];
  sets.forEach(([title,fn],i)=>{
    const a=p.axis(three[i],[0,10.5],[0,17],{title,xl:'x',yl:'y'});
    a.scatter(pair(xx,yy),K,4.5);a.curve(fn,B);residual(a,xx,yy,fn,M);
    if(i===1)a.dot(0,0,P,8,'diamond');
    else a.dot(mean(xx),m,A,8,'star');
    p.text(three[i][0],419,'Σûᵢ = '+fixed(sum(xx.map((v,j)=>yy[j]-fn(v)))),{size:14,c:i===1?P:B});
  });
}),

asset('FIG-08','二值回归连接两个组均值','横向距离正好是 1，所以 β̂₀ = ȳ₀，β̂₁ = ȳ₁ − ȳ₀。',p=>{
  const a=p.axis(one,[-.25,1.35],[4,16],{xt:[0,1],xlabels:['w = 0（对照组）','w = 1（处理组）'],yl:'结果 y'});
  const yy=[[6,7,8,8.8,9.2,10.4],[9.7,10.9,11.7,12.1,13,14.6]],m=yy.map(mean);
  yy.forEach((col,i)=>a.scatter(col.map(v=>[i,v]),B,5,'circle',.45));
  a.line([0,m[0]],[1,m[1]],B,3);
  a.line([0,m[0]],[1.18,m[0]],M,1.2,'5 5');
  a.line([1,m[1]],[1.18,m[1]],M,1.2,'5 5');a.arrow([1.17,m[0]],[1.17,m[1]],P,2);
  a.dot(0,m[0],P,7);a.dot(1,m[1],P,7);
  a.label(0,m[0],'ȳ₀ = '+fixed(m[0],1),{c:P,bold:true},-61,21);
  a.label(1,m[1],'ȳ₁ = '+fixed(m[1],1),{c:P,bold:true},7,-11);
  a.label(1.16,(m[0]+m[1])/2,'差 = '+fixed(m[1]-m[0],1),{c:P,bold:true},8);
})
];

