import {B,P,G,A,K,M,L,S,W,V,asset,slider,choice,one,two,three,lin,pair,fit,model,mean,sum,sq,norm,rng,gauss,hist,fixed,signed,rightAngle,project,plane,axes3,table} from './plot.mjs';
const x1=[-1,-3,1,-1,3,1],x2=[-2,-1,0,0,1,2],y=[21,11,10,6,11,1],rr=x1.map((v,i)=>v-x2[i]);
const xy=(()=>{const r=rng(503);return Array.from({length:26},()=>[5.5*(r()-.5),5.5*(r()-.5)]);})();
const fit3=(x,y,z)=>{
  const mx=mean(x),my=mean(y),mz=mean(z);
  const a=x.map(v=>v-mx),b=y.map(v=>v-my),c=z.map(v=>v-mz);
  const inner=(u,v)=>sum(u.map((e,i)=>e*v[i]));
  const xx=inner(a,a),xy=inner(a,b),yy=inner(b,b),xz=inner(a,c),yz=inner(b,c),d=xx*yy-xy*xy;
  const b1=(yy*xz-xy*yz)/d,b2=(xx*yz-xy*xz)/d;
  return [mz-b1*mx-b2*my,b1,b2];
};
const fn3=([a,b,c])=>(x,y)=>a+b*x+c*y;
const data=Array.from({length:500},(_,i)=>{
  const r=rng(50091+i*831);
  const xx=xy.map(([a])=>a),zz=xy.map(([a,b])=>.52*a+.77*b),yy=xx.map((a,j)=>2*a+1.7*zz[j]+1.9*gauss(r));
  return {xx,zz,yy,coef:fit3(xx,zz,yy),short:fit(xx,yy)[1]};
});
function scene(p,pr,xx,zz,yy,coef){
  const z=fn3(coef);
  xx.forEach((a,i)=>{
    const b=zz[i],c=yy[i];
    p.line(pr([a,b,z(a,b)]),pr([a,b,c]),P,1.4,'3 3',.63);
    p.dot(...pr([a,b,c]),K,3.3,'circle','none',.84);
  });
}
function triangle(p,x,y,w,h,labels,cols=[B,P,G]){
  const a=[x,y],b=[x+w,y],c=[x+w,y-h];
  p.poly([a,b,c],L,1,S);
  p.arrow(a,b,cols[0],3);p.arrow(b,c,cols[1],3);p.arrow(a,c,cols[2],3);rightAngle(p,b);
  p.text(x+w/2,y+24,labels[0],{c:cols[0],anchor:'middle'});
  p.text(x+w+13,y-h/2,labels[1],{c:cols[1]});
  p.text(x+w*.29,y-h*.47,labels[2],{c:cols[2],anchor:'middle'});
}
export default [
asset('3-1','从回归直线到回归平面的切片','固定经历 x₂，切出来的工资—教育截线斜率恒等于多元回归中的 β̂₁。散点为教学模拟。',(p,{cut,angle})=>{
  const m=data[7], a=p.axis(two[0],[-3.2,3.2],[-13,12],{title:'简单回归 · 混合不同经历',xl:'教育 x₁（中心化）',yl:'工资 y（中心化）'});
  const line=model(fit(m.xx,m.yy));a.curve(line,B);
  m.xx.forEach((v,i)=>a.line([v,line(v)],[v,m.yy[i]],P,1.15,'4 4'));
  a.scatter(pair(m.xx,m.yy),M,3.7);
  const pr=project([553,141,400,242],angle), z=fn3(m.coef), c=cut-5;
  p.heading(564,120,'多元回归 · 固定经历看偏效应');
  const scaled=(x,y)=>z(x,y)*.38;
  plane(p,pr,scaled);axes3(p,pr,['educ','exper','wage']);
  p.poly([pr([-3,c,-2.2]),pr([3,c,-2.2]),pr([3,c,4.2]),pr([-3,c,4.2])],P,1,'#fbd2e7','',.32);
  scene(p,pr,m.xx,m.zz,m.yy.map(v=>.38*v),m.coef.map(v=>.38*v));
  p.line(pr([-3,c,scaled(-3,c)]),pr([3,c,scaled(3,c)]),P,3);
  p.tag(570,416,'x₂ = '+fixed(cut,1)+' 年   截线斜率 = '+fixed(m.coef[1],2),P);
},{controls:{cut:slider('固定经历 x₂',2,8,.1,5),angle:slider('三维观察角度',-1.55,1.55,.025,-.6)},play:{key:'cut',duration:4600}}),

asset('3-2','样本空间的正交投影','残差 û 与由 1、x₁、x₂ 张成的解释变量空间正交，因此它也与拟合向量 ŷ 正交。',p=>{
  const pr=project([148,122,670,258]), O=pr([0,0,0]),F=pr([2.6,1.1,0]),Y=pr([2.6,1.1,3.5]);
  plane(p,pr,()=>0,{opacity:.24});axes3(p,pr,['x₁','x₂','']);
  const z=pr([2.6,1.1,4.9]);p.line(z,Y,A,2,'5 4');p.text(z[0]+13,z[1]+4,'投影方向',{c:A});
  p.arrowText(O,F,'ŷ',B,0,22);p.arrowText(F,Y,'û = y − ŷ',P,65,8);p.arrowText(O,Y,'y',V,-18,-10);
  p.poly([pr([2.27,1.1,0]),pr([2.27,1.1,.31]),pr([2.6,1.1,.31])],K,1.6);
  p.tag(102,379,'解释变量张成的子空间',B);
}),

asset('3-3','六家门店的斜率反转','短回归把地段和面积混在一起。先从面积中剥离地段的线性部分，再估计面积偏效应。',p=>{
  const sets=[[x1,y,[-3.5,3.5],[0,22],'短回归','面积 x₁','销量 y',v=>10-8*v/11],[x2,x1,[-2.6,2.6],[-3.7,3.7],'辅助回归','偏远度 x₂','面积 x₁',v=>v],[rr,y,[-2.5,2.5],[0,22],'FWL 回归','净面积 r̂₁','销量 y',v=>10+2*v]];
  sets.forEach(([x,z,xr,yr,title,xl,yl,line],j)=>{
    const a=p.axis(three[j],xr,yr,{title,xl,yl});
    a.curve(line,j===2?G:B,xr,2,j===0?'5 4':'');
    if(j===0)a.line([-1,6],[1,10],G,2);
    if(j===1)x.forEach((v,i)=>a.line([v,line(v)],[v,z[i]],i===1?P:G,2,'4 3'));
    a.scatter(pair(x,z),K,4.4);
    x.forEach((v,i)=>a.label(v,z[i],i+1,{size:13,c:(j===0&&[2,3].includes(i))||(j===1&&i===1)?P:K,bold:true},6,-8));
    p.text(three[j][0],417,['短回归斜率 −8/11','门店 2 的净面积 = −2','控制地段后斜率 +2'][j],{size:14,c:j===2?G:B,bold:true});
  });
}),

asset('3-4','FWL 向量投影的三个阶段','先去除 x₁ 沿 x₂ 的投影，再将 y 投到净方向 r̂₁。投影长度与 ‖r̂₁‖ 之比给出 β̂₁。',(p,{stage})=>{
  const pr=project([103,114,674,269],-.27),o=pr([0,0,0]),x2=pr([3.6,0,0]),x1=pr([2.5,2,0]),y=pr([1.1,3.45,2.3]),s=pr([2.5,0,0]),r=pr([0,2,0]),q=pr([0,3.45,0]);
  plane(p,pr,()=>0,{lo:0,hi:3.8,opacity:.10});
  p.arrowText(o,x2,'x₂ᶜ',B,7,24);p.arrowText(o,x1,'x₁ᶜ',A,18,-13);p.arrowText(o,y,'yᶜ',V,-28,-12);
  if(stage>=1){
    p.line(o,s,M,4,'5 5');p.arrowText(s,x1,'r̂₁',G,20,13);
    p.poly([pr([2.21,0,0]),pr([2.21,.29,0]),pr([2.5,.29,0])],K,1.4);
  }
  if(stage>=2){p.arrow(o,r,G,3);p.arrow(o,q,G,3,'7 4');p.line(y,q,V,1.8,'4 4');p.text(q[0]+12,q[1]+24,'yᶜ 在净方向上的投影',{c:G,bold:true});}
  p.lines(736,170,[['① 中心化','② 移除沿 x₂ 的部分','③ 投影到净方向'][stage]],{size:17,bold:true});
  if(stage===2)p.lines(736,260,['β̂₁ = (r̂₁ · y) / (r̂₁ · r̂₁)','投影读数 3.45 / 2 = 1.725'],{size:14,c:G});
},{controls:{stage:choice('阶段',['中心化','剥离投影','读出偏效应'],2)},play:{key:'stage',duration:5100}}),

asset('3-5','样本空间的勾股分解','含截距时 R² = cos²θ。过原点模型若沿用中心化分母，1 − SSR/SST 可能为负。',p=>{
  p.heading(81,125,'含截距 · 中心化向量正交');
  triangle(p,98,348,205,174,['√SSE','√SSR','√SST']);
  p.text(122,332,'θ',{c:A,bold:true});
  p.tag(119,405,'R² = SSE / SST = cos²θ',B);
  const a=p.axis(two[1],[0,8],[0,26],{title:'过原点 · 对照均值基准',xl:'x',yl:'y'});
  const xx=[4,4.5,5,5.5,6],yy=[18.8,19.6,20.1,20.3,21.1],b=sum(xx.map((v,i)=>v*yy[i]))/sum(xx.map(sq));
  a.curve(model(fit(xx,yy)),B,[3.3,6.8],2.2,'6 4');a.curve(v=>v*b,P);a.curve(()=>mean(yy),M,[0,7.8],1.4,'5 4');
  a.scatter(pair(xx,yy),K,4);a.dot(0,0,P,7,'diamond');
  p.legend(565,417,[['含截距',B,'6 4'],['过原点',P],['均值',M,'5 4']]);
}),

asset('3-6','解释变量空间的维数与完全共线性','非线性关系可以提供独立方向。只有两种收入取值时，inc² 可由截距与 inc 精确表示。',p=>{
  const pr=project([55,136,273,222]),pr2=project([373,136,273,222]), o=[0,0,0];
  p.heading(66,122,'两个独立方向');p.heading(389,122,'完全共线');
  plane(p,pr,()=>0,{opacity:.22});p.arrowText(pr(o),pr([2.9,0,0]),'x₁ᶜ',B,5,23);p.arrowText(pr(o),pr([0,3,0]),'x₂ᶜ',G,-2,-13);
  p.tag(70,390,'秩 = 2，张成一个平面',G);
  [-.85,0,.85].forEach(b=>plane(p,pr2,(x,y)=>b*y,{opacity:.12,c:V}));
  p.arrow(pr2([-3,0,0]),pr2([3,0,0]),P,3);p.arrowText(pr2(o),pr2([2,0,0]),'x₁ᶜ ∥ x₂ᶜ',B,8,29);
  p.tag(389,390,'秩 = 1，净残差为零',P);
  const a=p.axis(three[2],[0,4.2],[0,17],{title:'非线性变换',xl:'收入 inc',yl:'inc²'});
  a.curve(sq,B);a.scatter([[1,1],[2,4],[3.5,12.25]],P,5);a.line([1,1],[3.5,12.25],M,1.5,'5 5');
}),

asset('3-7','一张样本平面与五百次抽样分布','蓝色分布使用正确控制，品红色分布遗漏相关变量。真实总体斜率固定为 2。',(p,{n})=>{
  const d=data[n-1], pr=project([62,148,383,220],-.52);
  p.heading(81,125,'第 '+n+' 次抽样 · 样本拟合平面');
  plane(p,pr,(x,y)=>.36*(2*x+1.7*y),{c:A,opacity:.19});
  plane(p,pr,fn3(d.coef.map(v=>.36*v)));
  axes3(p,pr);scene(p,pr,d.xx,d.zz,d.yy.map(v=>.36*v),d.coef.map(v=>.36*v));
  p.legend(71,406,[['总体平面',A],['本次 OLS',B]]);
  const a=p.axis(two[1],[.6,4.3],[0,Math.max(3.3,1/(n*.148))],{title:'累计抽样斜率',xl:'β̂₁',yl:'密度'});
  hist(a,data.slice(0,n).map(v=>v.short),.6,4.3,25,P);
  hist(a,data.slice(0,n).map(v=>v.coef[1]),.6,4.3,25,B);
  a.line([2,0],[2,8],A,2,'5 4');
  p.text(564,414,'本次 '+fixed(d.coef[1])+'   长回归样本均值 '+fixed(mean(data.slice(0,n).map(v=>v.coef[1])),3),{size:14,bold:true});
},{controls:{n:slider('抽样次数',1,500,1,500)},play:{key:'n',duration:14000}}),

asset('3-8','遗漏变量的偏误路径与数轴','遗漏变量偏误为 β₂δ₁。向上或向下看数值变化，向零或离零看绝对值变化。',p=>{
  p.heading(75,124,'短回归遗漏 x₂ 时的传导路径');
  p.arrowText([156,267],[399,267],'β₁',B);
  p.arrowText([148,246],[245,182],'δ₁（相关斜率）',P,-19,-10);
  p.arrow([249,190],[156,251],P,1.3,'4 4');
  p.arrowText([291,185],[405,246],'β₂',P,20,-6);
  p.node(122,268,'x₁');p.node(270,166,'x₂',P);p.node(429,268,'y');
  table(p,86,318,[120,105,105],['β₂ \\ δ₁','正','负'],[['正','向上','向下'],['负','向下','向上']],{rh:28});
  [[2,'+2','向下、向零','向上、离零'],[-2,'−2','向下、离零','向上、向零']].forEach(([v,label,left,right],i)=>{
    const yy=173+i*127,f=x=>561+(x+3)*61;
    p.arrow([559,yy],[939,yy],M,1.6);
    p.line([f(0),yy-17],[f(0),yy+13],P,2);
    p.text(f(0),yy+33,'0',{anchor:'middle',size:13});
    p.dot(f(v),yy,A,6,'star');p.text(f(v),yy+31,'真值 '+label,{anchor:'middle',c:A,bold:true,size:13});
    p.arrow([f(v),yy-6],[f(v-.5),yy-6],P,2);p.arrow([f(v),yy-6],[f(v+.5),yy-6],G,2);
    p.text(f(v)-47,yy-27,left,{anchor:'end',c:P,size:13});
    p.text(f(v)+44,yy-27,right,{c:G,size:13});
  });
}),

asset('3-9','狭角、方差膨胀与平面摇晃','保持 x₁ 的长度固定。R₁² 越接近 1，独立变异越少，系数对噪声越敏感。',(p,{r2})=>{
  const q=Math.sqrt(r2),h=Math.sqrt(1-r2), angle=Math.acos(q)*180/Math.PI;
  const a=p.axis(two[0],[-.25,1.25],[-.1,1.16],{title:'解释变量空间',xt:[],yt:[]});
  a.arrow([0,0],[1.12,0],B,3);a.arrow([0,0],[q,h],A,3);a.arrow([q,0],[q,h],G,3);
  a.label(1.12,0,'x₂',{c:B},10,6);a.label(q,h,'x₁',{c:A},-16,-14);a.label(q,h/2,'r̂₁',{c:G,bold:true},10,2);
  p.tag(85,397,'夹角 '+fixed(angle,1)+'°  ｜  VIF = '+fixed(1/(1-r2),2),G);
  const pr=project([564,149,380,232],-.68);
  p.heading(564,125,'数据空间 · 相同尺度的两种噪声扰动');
  axes3(p,pr); const delta=.09/h;
  plane(p,pr,(x,y)=>.35*(x+y)+delta*(x-y),{c:P});
  plane(p,pr,(x,y)=>.35*(x+y)-delta*(x-y),{c:B});
  xy.forEach(([x,y])=>{const b=q*x+h*y;p.dot(...pr([x,b,.35*(x+b)]),K,3);});
  p.legend(564,408,[['拟合平面 A',B],['拟合平面 B',P]]);
},{controls:{r2:slider('辅助回归 R₁²',0,.99,.01,.9)},play:{key:'r2',duration:5700}}),

asset('3-10','偏误与方差随样本量变化','这里设长模型中心为 2，短模型中心为 2.7。增加样本量使两个分布变窄。',(p,{n})=>{
  const draw=(box,size,title)=>{
    const s=Math.sqrt(50/size), sd1=.42*s,sd2=.26*s,top=norm(2.7,2.7,sd2)*1.21;
    const a=p.axis(box,[.65,3.65],[0,top],{title,xl:'系数估计量',yl:'抽样密度'});
    a.area(v=>norm(v,2,sd1),.65,3.65,B,.12);a.area(v=>norm(v,2.7,sd2),.65,3.65,P,.13);
    a.curve(v=>norm(v,2,sd1),B);a.curve(v=>norm(v,2.7,sd2),P);
    a.line([2,0],[2,top],A,1.5,'5 4');
  };
  draw([99,141,827,117],50,'参照 · n = 50');draw([99,337,827,117],n,'对照 · n = '+n);
  p.legend(500,118,[['长回归',B],['遗漏变量的短回归',P],['真值',A,'5 4']]);
},{height:566,controls:{n:slider('对照样本量 n',50,5000,50,5000)},play:{key:'n',duration:6100}}),

asset('3-11','残差自由度与四个统计量','每个独立的回归参数占用一维。在设计满秩时，残差自由度为 n − k − 1。',p=>{
  const layouts=[66,388,710];
  ['只估均值','估计截距和一条斜率','估计截距和两条斜率'].forEach((title,j)=>{
    const x=layouts[j], px=project([x,152,245,135]);
    p.heading(x,133,title);axes3(p,px,['','','']);
    if(j===0)plane(p,px,()=>0,{c:P,opacity:.15,lo:-2.75,hi:2.75});
    p.arrow(px([0,0,0]),px([0,0,3]),B,2.8);
    if(j>0)p.arrow(px([0,0,0]),px([2.75,1.4,0]),B,2.8);
    if(j===1)p.arrow(px([0,0,0]),px([-1.4,2.75,0]),P,2.8);
    if(j===2)p.arrow(px([0,0,0]),px([-1.4,2.75,0]),B,2.8);
    p.tag(x,317,'n = 3，k = '+j+'，残差 df = '+(2-j),P);
  });
  const nodes=[['SSR','Σûᵢ²（y²）'],['σ̂²','SSR / df（y²）'],['SER','√σ̂²（y）'],['se(β̂ⱼ)','SER / √[SSTⱼ(1 − Rⱼ²)]']];
  nodes.forEach(([lab,sub],i)=>{
    const x=47+i*234;p.rect(x,374,209,72,S,L,6);
    p.text(x+104,402,lab,{size:19,c:B,anchor:'middle',bold:true});
    p.text(x+104,427,sub,{size:12,anchor:'middle'});
    if(i<3)p.arrow([x+212,410],[x+230,410],M,1.5);
  });
},{height:505}),

asset('3-12','高斯—马尔科夫定理的权重几何','在同方差且无相关误差的条件下，方差与线性权重的平方范数成正比。',p=>{
  triangle(p,101,355,310,199,['a · OLS 权重','c · 额外权重','w = a + c'],[G,P,B]);
  p.heading(597,167,'无偏约束：a ⟂ c');
  p.lines(597,216,['‖w‖² = ‖a‖² + ‖c‖²','Var(w′y | X) ≥ Var(a′y | X)','等号仅在 c = 0 时成立。'],{size:20,leading:47,c:B});
})
];

