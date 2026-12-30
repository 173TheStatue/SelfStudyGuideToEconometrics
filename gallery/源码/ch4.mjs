import {B,P,G,A,K,M,L,S,W,V,asset,slider,one,two,three,lin,pair,mean,sum,sq,norm,td,fd,integrate,rng,gauss,hist,fixed,signed,rightAngle,project,plane,axes3,table} from './plot.mjs';
import fSim from './f-data.mjs';
const fObs=((198.311-183.186)/3)/(183.186/347),df=n=>fd(n,3,347), pObs=integrate(df,fObs,100,4000);
const tprob=(x,k,side)=>side==='left'?.5+Math.sign(x)*integrate(v=>td(v,k),0,Math.abs(x)):.5-Math.sign(x)*integrate(v=>td(v,k),0,Math.abs(x));
const ci=(()=>{
  const r=rng(202605);return Array.from({length:100},()=>{
    const m=1+.11*gauss(r),se=.11*Math.sqrt(sum(Array.from({length:29},()=>sq(gauss(r))))/29), d=2.04523*se;
    return {m,lo:m-d,hi:m+d,hit:m-d<=1&&m+d>=1};
  });
})();
export default [
asset('4-1','经典线性模型的等宽正态切片','左图为给定 x 的模型示意。右图为工资形态模拟，用于展示取对数如何压缩右尾。',p=>{
  const a=p.axis(two[0],[6.7,20],[0,16],{title:'给定 x 的条件分布',xt:[8,12,16],xl:'解释变量 x',yl:'结果 y'});
  const m=x=>.7*x-1;
  a.curve(m,B,[7,17.2]);
  [8,12,16].forEach(x=>{
    const v=m(x), pts=lin(v-4,v+4).map(y=>[x+5*norm(y,v,1.18),y]);
    a.poly([[x,v-4],...pts,[x,v+4]],A,1.25,'#ffedcd');
    a.dot(x,v,B,4);
  });
  p.text(80,417,'每个切片：同一 σ²，中心随 x 线性移动。',{size:13,c:A});
  const r=rng(520), logWage=Array.from({length:1700},()=>Math.max(Math.log(1.55),1.56+.66*gauss(r))),wage=logWage.map(Math.exp);
  const b=p.axis([575,137,370,96],[0,23],[0,.30],{title:'水平工资 · 右偏',yt:[0,.15,.3],xl:'wage'});
  hist(b,wage,0,23,36,P);
  b.line([1.55,0],[1.55,.28],P,1.5,'4 3');b.label(1.55,.25,'下限附近堆积',{c:P,size:12},6,-2);
  const c=p.axis([575,305,370,91],[.25,3.7],[0,1.05],{title:'对数工资 · 右尾收缩',yt:[0,.5,1],xl:'log(wage)'});
  hist(c,logWage,.25,3.7,26,B);
  const mL=mean(logWage),sd=Math.sqrt(mean(logWage.map(v=>sq(v-mL))));
  c.curve(v=>norm(v,mL,sd),G);
},{height:491}),

asset('4-2','正交投影与 t 分布的厚尾','高斯误差的正交投影相互独立。自由度越大，估计噪声尺度越稳定，t 分布越接近正态。',(p,{df:k})=>{
  const pr=project([70,151,367,210]),O=pr([0,0,0]),H=pr([2,1.6,0]),U=pr([2,1.6,3.6]);
  p.heading(80,124,'高斯误差的正交分裂');
  plane(p,pr,()=>0,{opacity:.2});
  const r=rng(1924);
  for(let i=0;i<154;i++)p.dot(...pr([gauss(r),gauss(r),gauss(r)]),M,2,'circle','none',.21);
  p.arrowText(O,H,'Pₓu',B,-8,23);p.arrowText(H,U,'Mₓu',P,32);p.arrowText(O,U,'u',A,-15,-8);
  p.poly([pr([1.7,1.6,0]),pr([1.7,1.6,.34]),pr([2,1.6,.34])],K,1.4);
  p.text(80,406,'Pₓu ⟂ Mₓu   ｜   t = Z / √(χ² / df)',{c:B,bold:true});
  const a=p.axis(two[1],[-5,5],[0,.43],{title:'t 分布与标准正态',xl:'统计量',yl:'密度'});
  const f=x=>td(x,k);
  a.area(f,-5,-2,P,.24);a.area(f,2,5,P,.24);a.curve(f,B);a.curve(x=>norm(x),M,[-5,5],1.6,'6 4');
  p.legend(564,412,[['t('+k+')',B],['标准正态',M,'6 4'],['|t| > 2',P]]);
},{controls:{df:slider('残差自由度 df',2,200,1,3)},play:{key:'df',duration:6500}}),

asset('4-3','右尾、左尾与双侧检验','p 值从观测统计量沿备择方向累计。右尾备择遇到负的 t 值时，右尾面积会超过 0.5。',p=>{
  const specs=[['单侧 · 临界值判法',90],['双侧 · p 值判法',40],['右尾 · 观测值反向',40]];
  specs.forEach(([title,k],i)=>{
    const a=p.axis(three[i],[-4.5,4.5],[0,.43],{title,xt:[-4,-2,0,2,4],xl:'t 统计量',yt:[0,.2,.4]});
    const f=x=>td(x,k);
    if(!i){
      a.area(f,-4.5,-1.649,B,.24);a.area(f,1.661,4.5,P,.27);
      [-1.649,1.661].forEach((v,j)=>a.line([v,0],[v,f(v)],j?P:B,1,'4 3'));
      [-.909,2.455].forEach((v,j)=>{a.line([v,0],[v,.28],j?P:B,1.8);a.label(v,.3,j?'2.455':'−0.909',{anchor:'middle',c:j?P:B,size:12});});
      p.text(68,414,'左尾 p = 0.1819 ｜ 右尾 p = 0.0080',{size:12,bold:true});
    }
    if(i===1){
      a.area(f,-4.5,-1.85,P,.24);a.area(f,1.85,4.5,P,.24);
      [-2.021,2.021].forEach(v=>{a.line([v,0],[v,.24],M,1,'5 4');a.label(v,.265,signed(v,3),{c:M,anchor:'middle',size:12});});
      p.text(389,414,'|t| = 1.85   双侧 p = '+fixed(2*tprob(1.85,k,'right'),4),{size:13,bold:true});
    }
    if(i===2){
      a.area(f,-2.4,4.5,P,.25);
      a.line([-2.4,0],[-2.4,.27],P,2);
      a.label(-2.4,.29,'−2.40',{c:P,anchor:'middle',size:13});
      p.text(710,414,'右尾 p ≈ 0.990（从 −2.40 向右）',{size:13,c:P,bold:true});
    }
    a.curve(f,B);
  });
}),

asset('4-4','统计显著性与经济显著性','横向位置表示相对实际影响；实际意义的阈值由应用场景决定。左上为讲义中的 totemp 案例。',p=>{
  const a=p.axis([93,127,829,254],[0,10],[0,5.45],{xt:[],yt:[0,1.96,3,4,5],xl:'实际影响幅度（示意）',yl:'统计证据 |t|'});
  a.box([0,1.96],[5,5.45],B,.055);a.box([5,1.96],[10,5.45],G,.10);
  a.box([5,0],[10,1.96],A,.10);a.line([0,1.96],[10,1.96],P,1.5,'6 4');a.line([5,0],[5,5.45],M,1.2,'5 4');
  a.dot(1,3.25,B,5);a.label(1,3.25,'totemp：|t| = 3.25，p = 0.0012',{c:B,bold:true,size:15},12);
  a.label(1,3.25,'增加万人约降 1.3 个百分点',{c:B,size:14},12,24);
  a.label(5.5,3.5,'hsGPA / skipped',{c:G,bold:true,size:16});a.label(5.5,3.5,'统计证据强，实际差异也明显',{c:G,size:14},0,23);
  a.label(.55,1.05,'影响小，证据弱',{c:M,bold:true});
  a.label(5.5,1.05,'估计影响大，区间仍宽',{c:A,bold:true});
  p.tag(782,283,'参考临界值 1.96',P);
}),

asset('4-5','固定真值与移动的 95% 置信区间','长期覆盖率为 95%。本次显示实际命中次数。下方例 6 的区间包含 1，排除 0。',(p,{n})=>{
  const a=p.axis([88,139,839,293],[.54,1.46],[0,101],{title:'重复抽样 · 每行一个区间',xl:'估计量所在参数轴',yt:[0,25,50,75,100],yl:'绘制顺序'});
  a.line([1,0],[1,101],A,2);
  ci.slice(0,n).forEach(({lo,m,hi,hit},i)=>{
    const y=100-i,c=hit?B:P;a.line([lo,y],[hi,y],c,hit?1.1:2.2);a.dot(m,y,c,hit?1.25:2.55);
  });
  p.tag(665,118,'覆盖 '+ci.slice(0,n).filter(v=>v.hit).length+' / '+n+'  ｜  真值 β = 1',G);
  const pos=x=>129+x*564;
  p.heading(88,489,'例 6 · 95% CI = (0.961, 1.207)');
  p.line([pos(0),524],[pos(1.32),524],M,1.5);
  p.line([pos(.961),524],[pos(1.207),524],B,6); [.961,1.207].forEach(v=>p.line([pos(v),517],[pos(v),531],B,2));
  p.dot(pos(0),524,P,6);p.dot(pos(1),524,A,6);
  p.text(pos(0),547,'0 · 拒绝',{c:P,anchor:'middle',size:13});p.text(pos(1),547,'1 · 不拒绝',{c:A,anchor:'middle',size:13});
},{height:620,controls:{n:slider('抽样次数',1,100,1,100)},play:{key:'n',duration:10000}}),

asset('4-6','协方差如何改变组合标准误','差值方差包含 −2Cov(β̂₁, β̂₂)。可逆的基变换保留拟合空间、拟合点及残差。',p=>{
  p.heading(80,124,'标准误长度与相关性的夹角');
  [[137,316,37],[314,316,126]].forEach(([ox,oy,deg])=>{
    const angle=deg*Math.PI/180, end=[ox+92*Math.cos(angle),oy-92*Math.sin(angle)];
    p.arrowText([ox,oy],[ox+92,oy],'β̂₁',B,3,20);
    p.arrowText([ox,oy],end,'β̂₂',G,-19,-8);
    p.arrowText(end,[ox+92,oy],'差',P,13,-8);
    p.text(ox+25,oy+46,deg<90?'正相关':'负相关',{c:deg<90?G:P,size:14,anchor:'middle'});
  });
  const pr=project([553,144,390,230],-.68),O=pr([0,0,0]),F=pr([2,1.55,0]),Y=pr([2,1.55,3.9]);
  p.heading(564,124,'相同子空间 · 更换一条基向量');
  plane(p,pr,()=>0,{opacity:.24});
  p.arrowText(O,pr([3.2,0,0]),'jc',B,15,23);p.arrowText(O,pr([0,3.4,0]),'univ',M,-18,20);
  p.arrowText(O,pr([3,3,0]),'totcoll = jc + univ',G,25,-13);
  p.arrowText(F,Y,'û',P,26);p.dot(...F,B,5);p.text(F[0]-6,F[1]+25,'ŷ',{c:B,size:17});
}),

asset('4-7','联合 F 检验的正交投影','释放一个方向后，残差平方和从 13 降至 4。节省的部分 9 是新增拟合方向上的平方长度。',p=>{
  const pr=project([105,136,647,251],-.64);
  const o=pr([0,0,0]),r=pr([2,0,0]), u=pr([2,3,0]),z=pr([2,3,2]);
  plane(p,pr,()=>0,{lo:0,hi:3.8,opacity:.21});axes3(p,pr,['x','y','z'],4.2);
  p.arrowText(o,z,'z',V,-21,-12);p.arrowText(o,r,'受约束拟合',B,-12,25);
  p.arrowText(r,u,'释放的分量 3',G,-16,18);p.arrowText(u,z,'非受约束残差 2',P,82);
  p.line(r,z,A,2.25,'5 4');p.poly([pr([2,2.7,0]),pr([2,2.7,.3]),pr([2,3,.3])],K,1.45);
  p.lines(730,186,['z = (2, 3, 2)','SSRᵣ = 3² + 2² = 13','SSRᵤᵣ = 2² = 4','ΔSSR = 9'],{size:18,leading:41,c:B,bold:true});
}),

asset('4-8','棒球薪资的联合 F 检验','在精确 F(3, 347) 参考分布下，观测值 F ≈ 9.55，对应百万分之约 4.47 的右尾面积。',p=>{
  p.heading(81,124,'从两个模型的 SSR 到联合统计量');
  [['受约束 SSR','198.311'],['非受约束 SSR','183.186'],['分子 / 分母','5.0417 / 0.5279'],['F 统计量',fixed(fObs,3)]].forEach(([label,value],i)=>{
    const yy=140+i*66;
    p.rect(81,yy,382,47,S,L,5);p.text(96,yy+29,label,{size:15});p.text(447,yy+30,value,{c:i===3?P:B,bold:true,size:20,anchor:'end'});
    if(i<3)p.arrow([272,yy+49],[272,yy+64],M,1);
  });
  const a=p.axis(two[1],[0,11],[0,.76],{title:'F(3, 347) · 右尾拒绝域',xl:'F 统计量',yl:'密度'});
  a.area(df,2.631,11,P,.24);a.curve(df,B);
  [[2.631,1,P,'5%'],[3.839,.72,A,'1%'],[fObs,.8,P,'9.55']].forEach(([x,s,c,t])=>{
    a.line([x,0],[x,s*.63],c,1.6,'5 4');a.label(x,s*.63,t,{c,anchor:'middle',size:13,bold:true},0,-9);
  });
  p.tag(651,415,'右尾 p ≈ '+fixed(pObs*1e6,2)+' × 10⁻⁶',P);
}),

asset('4-9','分开检查的边际区间与联合置信区域','两组边际区间相同。若估计量的正相关强，原点可能落在两条边际区间内，却在联合椭圆外。',(p)=>{
  [0,.9].forEach((rho,i)=>{
    const a=p.axis([136+i*473,129,271,271],[-1.5,4.5],[-4.5,1.5],{title:'相关系数 ρ = '+rho,xl:'b₁',yl:'b₂',xt:[-1,0,1,2,3,4],yt:[-4,-3,-2,-1,0,1]});
    const rad=Math.sqrt(2*3.022), outline=lin(0,Math.PI*2,181).map(t=>[1.5+rad*Math.cos(t),-1.5+rad*(rho*Math.cos(t)+Math.sqrt(1-rho*rho)*Math.sin(t))]);
    a.poly(outline,B,2,'#e5eafe');
    a.poly([[-.47,-3.47],[3.47,-3.47],[3.47,.47],[-.47,.47],[-.47,-3.47]],M,1.5,'none','5 4');
    a.dot(1.5,-1.5,B,4.5);a.dot(0,0,i?P:G,7,'diamond');
    p.tag(185+i*473,461,i?'F = 22.50 · 拒绝':'F = 2.25 · 不拒绝',i?P:G);
  });
},{height:530}),

asset('4-10','固定设计的 F 检验蒙特卡洛实验','固定 353×5 设计，加截距。以 NumPy 种子 202604 生成 10,000 组噪声，并用 QR 投影计算 SSR。',p=>{
  const a=p.axis(one,[0,8],[0,.78],{xl:'F 统计量',yl:'密度'});
  fSim.hist.forEach((n,i)=>a.box([fSim.edges[i]+.012,0],[fSim.edges[i+1]-.012,n/(fSim.n*.2)],B,.49));
  a.curve(df,B,[.0001,8]);a.area(df,2.631,8,P,.24);
  a.line([2.631,0],[2.631,.60],P,1.7,'4 4');a.label(2.631,.65,'临界值 2.631',{c:P,anchor:'middle',size:13});
  p.legend(102,113,[['模拟 F 值',M],['理论 F(3, 347)',B]]);
  p.tag(673,118,'拒绝 '+fSim.rejected+' / '+fSim.n+' = '+fixed(100*fSim.rejected/fSim.n)+'%',P);
}),

asset('4-11','从薪水—福利回归表复算检验','同样本与同因变量下可由 R² 差复算联合 F。表格中的 R² 已四舍五入。',p=>{
  table(p,54,139,[214,129,129,129],['因变量 log(salary)','模型 (1)','模型 (2)','模型 (3)'],[
    ['b/s','−0.825 (0.200)','−0.605 (0.165)','−0.589 (0.165)'],
    ['log(enroll)','—','−0.0874 (0.0073)','−0.0881 (0.0073)'],
    ['log(staff)','—','−0.222 (0.050)','−0.218 (0.050)'],
    ['droprate','—','—','−0.00028 (0.00161)'],
    ['gradrate','—','—','−0.00097 (0.00066)'],
    ['截距','10.523 (0.042)','10.884 (0.252)','10.738 (0.258)'],
    ['样本量 n','408','408','408'],['R²','0.040','0.353','0.361']
  ],{rh:32,highlight:[0,7]});
  p.text(55,121,'括号内为标准误',{size:15,c:M});
  p.arrow([720,186],[744,186],G,1.8);
  p.lines(749,181,['福利比系数跨列','−0.825 → −0.605 → −0.589'],{size:13,c:G,bold:true});
  p.lines(747,258,['模型 (3) 的单列检验','t（对 0）= −3.57','t（对 −1）= +2.49','95% CI (−0.913, −0.265)'],{size:14,c:A,leading:24});
  p.arrow([720,411],[742,422],P,1.8);
  p.lines(748,429,['模型 (2) 对比 (3)','F(2, 402) ≈ 2.52','p ≈ 0.082'],{size:14,c:P,leading:24});
},{height:555})
];

