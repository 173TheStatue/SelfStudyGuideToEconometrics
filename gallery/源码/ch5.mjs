import {B,P,G,A,K,M,L,S,W,V,asset,slider,choice,one,two,three,lin,pair,mean,sum,sq,norm,rng,gauss,fixed,signed,rightAngle,project,plane,axes3} from './plot.mjs';
const gp=[.321,.534,.211,.123],names=['单身男','已婚男','单身女','已婚女'];
const male=e=>.58114+.082*e, gap=(e,d=-.0056)=>-.227+d*e;
const centeredSE=.297/8.27;
const se=e=>Math.sqrt(centeredSE**2+(.168**2-centeredSE**2)*((e-12.5)/12.5)**2);
const wageX=[12,12,16,16],mm=[29,31,37,39],ff=[25,27,33,35];
const treatmentX=Array.from({length:48},(_,i)=>5+(i%24)*.75);
const treatmentY=(()=>{const r=rng(100137);return treatmentX.map(e=>r()<Math.max(.02,-.146+.038*e)?1:0);})();
export default [
asset('5-1','二值开关移动截距','在 8 人实验班中，两组的样本拟合线斜率都是 2，女性组截距低 4。',(p,{d})=>{
  const a=p.axis(two[0],[10.8,17.1],[23,42],{title:'八人样本 · 两条平行拟合线',xl:'教育年数 educ',yl:'小时工资',xt:[12,16]});
  a.curve(e=>6+2*e,B);a.curve(e=>2+2*e,P);
  a.scatter(pair(wageX,mm),B,4.6);a.scatter(pair(wageX,ff),P,4.6,'square');
  [12,16].forEach(e=>{a.arrow([e,6+2*e],[e,2+2*e],P,1.8);a.label(e,4+2*e,'−4',{c:P,bold:true},8,4);});
  const b=p.axis(two[1],[10.8,17.1],[23,42],{title:'切换 D · 拟合线纵向平移',xl:'教育年数 educ',yl:'小时工资',xt:[12,16]});
  b.curve(e=>6+2*e,M,[10.8,17.1],1.5,'6 4');b.curve(e=>6+2*e-4*d,d?P:B,[10.8,17.1],3);
  p.tag(592,416,'D = '+fixed(d,2)+'  ｜  截距 '+fixed(6-4*d)+'  ｜  斜率 2',d?P:B);
  p.legend(82,415,[['男 · D=0',B],['女 · D=1',P]]);
},{controls:{d:slider('0/1 切换演示（中间值仅用于过渡）',0,1,.01,1)},play:{key:'d',duration:2750}}),

asset('5-2','虚拟变量陷阱与 R² 的分母','三根解释向量只有两个独立方向。右图将 SSR 归一化为 1，展示两种 R² 使用了不同分母。',p=>{
  p.heading(79,121,'截距向量 = 两组虚拟变量之和');
  const o=[112,353],a=[323,353],b=[112,157],c=[323,157];
  p.poly([o,a,c,b],L,1,S);p.arrowText(o,a,'male',B,6,23);p.arrowText(o,b,'female',G,-43,2);p.arrowText(o,c,'1 = male + female',V,42,-10);
  rightAngle(p,[126,354]);p.tag(111,411,'列秩 = 2，不能同时识别三个系数',P);
  const ax=p.axis(two[1],[-.55,1.65],[0,21],{title:'同一个 SSR，不同的总平方和',xt:[0,1],xlabels:['中心化 SST','未中心化 SST₀'],yl:'以 SSR 为单位'});
  [[1/(1-.461),.461],[1/(1-.948),.948]].forEach(([v,r],i)=>{
    ax.box([i-.27,0],[i+.27,v],B,.26);ax.box([i-.27,0],[i+.27,1],P,.83);
    ax.label(i,v,'R'+(i?'₀':'')+'² = '+fixed(r,3),{anchor:'middle',c:B,bold:true,size:14},0,-9);
  });
  p.legend(566,416,[['总平方和',B],['相同 SSR',P]]);
}),

asset('5-3','对数等距平移与金额等比变化','两组指数化拟合值始终相差固定比例。以男组为基准约 −25.7%，以女组为基准约 +34.6%。',(p,{t})=>{
  const x=[8,18], m=e=>.58114+.082*e,d=-.297, transform=v=>(1-t)*v+t*Math.exp(v);
  const a=p.axis(two[0],x,[.75,2.2],{title:'对数工资 · 固定差 0.297',xl:'教育年数',yl:'拟合 log(wage)'});
  const b=p.axis(two[1],x,[transform(.67),transform(2.2)],{title:t===1?'金额尺度 · 固定比例':'由对数向金额尺度变形',xl:'教育年数',yl:t===1?'exp(拟合 log(wage))':'显示尺度'});
  [[a,v=>v],[b,transform]].forEach(([ax,f])=>{
    ax.curve(e=>f(m(e)),B);ax.curve(e=>f(m(e)+d),P);
    [10,12.5,16].forEach(e=>{
      ax.line([e,f(m(e)+d)],[e,f(m(e))],A,2);
      ax.label(e,mean([f(m(e)+d),f(m(e))]),ax===a?'−0.297':'×0.743',{c:A,size:12},6,4);
    });
  });
  p.legend(89,415,[['男组',B],['女组',P]]);
},{controls:{t:slider('指数化变形进度',0,1,.01,1)},play:{key:'t',duration:4800}}),

asset('5-4','更换基组与序数变量的自由台阶','换基组只改变相对系数。将教育等级编码为单一数值，会对相邻变化量施加相等限制。',(p,{base})=>{
  const a=p.axis(two[0],[-.6,3.6],[0,.64],{title:'同一组截距，四种基准',xt:[0,1,2,3],xlabels:names,yl:'对数工资截距'});
  gp.forEach((v,i)=>{
    a.box([i-.29,0],[i+.29,v],i===base?G:B,i===base?.67:.37);
    a.label(i,v,fixed(v,3),{anchor:'middle',c:B,size:13},0,-8);
    a.label(i,.018,i===base?'基组':signed(v-gp[base],3),{anchor:'middle',c:W,bold:true,size:12},0,-5);
  });
  a.line([-.6,gp[base]],[3.6,gp[base]],P,2,'6 4');
  p.text(80,415,'相对系数 = 组截距 − '+fixed(gp[base],3),{c:P,size:14,bold:true});
  const b=p.axis(two[1],[-.1,3.65],[0,.78],{title:'有序等级的两种编码（示意）',xt:[0,1,2,3],xlabels:['一级','二级','三级','四级'],yl:'拟合结果'});
  const stair=(yy,c)=>{const pts=yy.flatMap((v,i)=>[[i,v],[i+.85,v],...(i===3?[]:[[i+.85,yy[i+1]],[i+1,yy[i+1]]])]);b.poly(pts,c,2.2);};
  stair([.13,.28,.43,.58],B);stair([.13,.20,.49,.68],P);
  p.legend(566,415,[['固定等距',B],['自由差异',P]]);
},{controls:{base:choice('基组',names)},play:{key:'base',duration:5600,sequence:[0,3,1,2,0]}}),

asset('5-5','性别与婚姻的四格交互','两行的婚姻效应之差为 −0.301。用两列的性别效应做差得到同样结果。',p=>{
  const xs=[305,574],ys=[191,340];
  p.text(xs[0],129,'单身 · m = 0',{anchor:'middle',bold:true});p.text(xs[1],129,'已婚 · m = 1',{anchor:'middle',bold:true});
  ys.forEach((v,i)=>p.text(108,v+5,i?'女性 · d = 1':'男性 · d = 0',{size:15,bold:true,anchor:'middle'}));
  [0,1,2,3].forEach(i=>{
    const x=xs[i%2],y=ys[Math.floor(i/2)];
    p.rect(x-72,y-37,144,74,i===3?'#fff3d8':S,L,7);
    p.text(x,y+7,fixed(gp[i],3),{c:i===3?A:B,bold:true,size:24,anchor:'middle'});
    if(i===3)p.text(x+51,y+28,'dm = 1',{c:A,size:12,anchor:'end'});
  });
  p.arrowText([385,191],[496,191],'+0.213',G);p.arrowText([385,340],[496,340],'−0.088',P);
  p.arrowText([305,232],[305,298],'−0.110',M,46,3);p.arrowText([574,232],[574,298],'−0.411',M,46,3);
  p.lines(701,244,['交互系数','−0.088 − (+0.213)','= −0.301'],{size:19,leading:30,c:P,bold:true});
}),

asset('5-6','交互项如何改变两组斜率','固定 exper = 5、tenure = 2。下方三个小图固定 δ₀ = −0.227，展示 δ₁ 改变后的边界情况。',(p,{d})=>{
  const a=p.axis([90,140,385,202],[0,18],[.12,2.25],{title:'同一教育年数的两组预测',xl:'教育年数 e',yl:'拟合 log(wage)',xt:[0,5,10,12.5,15,18]});
  const b=p.axis([565,140,383,202],[0,18],[-.65,.36],{title:'同一横坐标的预测组差',xl:'教育年数 e',yl:'θ(e)',xt:[0,5,10,12.5,15,18]});
  a.curve(male,B);a.curve(e=>male(e)+gap(e,d),P,[0,18],2.2,'6 4');
  b.curve(e=>gap(e,d),P);b.line([0,0],[18,0],M,1,'5 4');
  [10,12.5,15].forEach(e=>{
    a.line([e,male(e)],[e,male(e)+gap(e,d)],A,2.4);
    b.dot(e,gap(e,d),P,4.2);b.label(e,gap(e,d),fixed(gap(e,d),3),{c:P,anchor:'middle',size:12},0,-13);
  });
  a.label(12.5,male(12.5),'1.60614',{c:B,anchor:'end',size:12},-7,-9);
  a.label(12.5,male(12.5)+gap(12.5,d),fixed(male(12.5)+gap(12.5,d),5),{c:P,size:12},7,15);
  a.label(0,.25,'零点为外推',{c:M,size:12},10);
  [-.0056,0,.02].forEach((k,i)=>{
    const ax=p.axis([68+i*321,455,250,130],[0,18],[.15,2.3],{title:'δ₁ = '+signed(k,4),xt:[0,9,18],yt:[.5,1,1.5,2]});
    ax.curve(male,B);ax.curve(e=>male(e)+gap(e,k),P,[0,18],2,'5 3');
    if(i===2){ax.dot(11.35,male(11.35),G,5);ax.label(11.35,male(11.35),'e* = 11.35',{c:G,size:12,anchor:'end'},-6,-13);}
  });
},{height:665,controls:{d:slider('交互斜率 δ₁',-.02,.025,.0001,-.0056)},play:{key:'d',duration:5300}}),

asset('5-7','教育年数处的组差与置信带','采用与讲义两个端点相符的示意置信带。重参数化保持逐人预测值、SSR 和 R² 不变。',(p,{e})=>{
  const a=p.axis([93,139,555,260],[0,18],[-.65,.22],{title:'组差 θ(e) 的逐点 95% 置信带',xl:'选择评估点 e',yl:'女性 − 男性'});
  const band=lin(0,18,161);a.poly([...band.map(x=>[x,gap(x)+1.96*se(x)]),...band.slice().reverse().map(x=>[x,gap(x)-1.96*se(x)])],'none',0,'#dbe4fe');
  a.line([0,0],[18,0],M,1.3,'5 4');
  a.curve(gap,B);a.line([e,gap(e)-1.96*se(e)],[e,gap(e)+1.96*se(e)],P,3.3);a.dot(e,gap(e),P,6);
  [0,12.5].forEach(x=>a.line([x,-.65],[x,.22],A,1,'4 5'));
  p.rect(693,145,254,245,S,L,5);
  p.lines(713,178,['评估点 e = '+fixed(e,1),'θ̂(e) = '+fixed(gap(e),3),'se = '+fixed(se(e),3),'t = '+fixed(gap(e)/se(e))],{size:19,c:P,bold:true,leading:34});
  p.lines(713,329,['SSR = 82.92    R² = 0.441','逐人预测值差异 = 0'],{size:14,c:B,leading:27});
  p.text(95,442,'参照：e = 0 处 se = 0.168；e = 12.5 处 se = 0.036。',{size:13,c:M});
},{height:505,controls:{e:slider('教育年数 e',0,18,.1,12.5)},play:{key:'e',duration:4600,min:0,max:12.5}}),

asset('5-8','邹至庄检验与分组回归平面','图中点和曲面是几何示意，SSR 与 F 为讲义案例的报告值。',p=>{
  const sets=[[()=>0.1,(x,y)=>.28*x+.12*y],[(x,y)=>.7+.39*x+.18*y,(x,y)=>-.5+.15*x+.12*y],[(x,y)=>.6+.28*x+.12*y,(x,y)=>-.55+.28*x+.12*y]];
  const r=rng(836), pts=Array.from({length:22},(_,i)=>{
    const x=(r()-.5)*5,y=(r()-.5)*5,j=i%2;
    return [x,y,sets[1][j](x,y)+.34*gauss(r),j];
  });
  sets.forEach((s,i)=>{
    const [x,y,w,h]=three[i],pr=project([x,y,w,h+7],-.62);
    p.heading(x,124,['公共平面','两个独立平面','只允许截距不同'][i]);
    const shared=(x,y)=>.1+.28*x+.12*y;
    if(i===0)plane(p,pr,shared,{c:M,opacity:.24});else s.forEach((f,j)=>plane(p,pr,f,{c:j?P:B,opacity:.21}));
    axes3(p,pr,['教育','经历','工资']);
    pts.forEach(([x,y,z,j])=>{
      const f=i?s[j]:shared,c=j?P:B;
      p.line(pr([x,y,z]),pr([x,y,f(x,y)]),c,1,'3 3',.68);p.dot(...pr([x,y,z]),c,3);
    });
    p.lines(x,396,[['SSRₚ = 85.52','共同截距、共同斜率'],['SSR₁ + SSR₂ ≈ 78.36','ΔSSR = 7.16，F = 8.18'],['平行斜面','示例截距差 = 0.310']][i],{size:14,bold:true,leading:22,c:i===1?P:B});
  });
}),

asset('5-9','线性概率模型的越界与伯努利方差','讲义拟合式在 e ≈ 3.84 和 30.16 处触及 0、1。右图显示有效概率范围内的条件方差。',(p,{e})=>{
  const f=x=>-.146+.038*x,v=f(e);
  const a=p.axis(two[0],[0,33],[-.23,1.24],{title:'二元观测与线性概率斜坡',xl:'教育年数 e（20 年后为外推）',yl:'参加劳动市场',yt:[0,.5,1]});
  a.box([0,-.23],[33,0],P,.09);a.box([0,1],[33,1.24],P,.09);
  a.line([0,0],[33,0],K,2);a.line([0,1],[33,1],K,2);
  a.scatter(pair(treatmentX,treatmentY),M,3.5,'circle',.55);
  a.curve(f,B,[0,20]);a.curve(f,B,[20,33],2.3,'6 4');
  a.curve(x=>1/(1+Math.exp(-.19*(x-16))),G,[0,33],1.6,'4 4');
  a.dot(e,v,P,5);
  if(v>=0&&v<=1){const w=Math.sqrt(v*(1-v));a.line([e,Math.max(0,v-w)],[e,Math.min(1,v+w)],P,2.6);}
  p.tag(81,416,'e = '+fixed(e,1)+'  ｜  线性预测 '+fixed(v,3)+(v<0||v>1?'（越界）':''),P);
  const b=p.axis(two[1],[0,1],[0,.29],{title:'Var(y | x) = p(1 − p)',xl:'合法概率 p',yl:'条件方差',xt:[0,.25,.5,.75,1],yt:[0,.1,.2,.25]});
  b.area(x=>x*(1-x),0,1,G,.12);b.curve(x=>x*(1-x),G);
  b.dot(.5,.25,A,5,'star');b.label(.5,.25,'最大值 0.25',{c:A,size:13},9,-6);
  if(v>=0&&v<=1){b.dot(v,v*(1-v),P,6);b.line([v,0],[v,v*(1-v)],P,1.5,'5 4');}
  else p.tag(575,417,'线性预测越界，无法作为伯努利概率',P);
},{controls:{e:slider('教育年数 e',0,33,.1,17)},play:{key:'e',duration:6500}}),

asset('5-10','自选择如何改变观测到的组差','组均值差 = 结构效应 + 选择偏误。随机分配或充分控制混淆因素可消除这类偏误。',p=>{
  p.heading(71,122,'因果箭头与未观测混淆');
  p.node(268,175,'u',M);p.node(120,328,'d');p.node(416,328,'y');
  p.arrowText([245,198],[143,305],'自选择',P,-23,-5);
  p.arrowText([291,198],[394,305],'直接影响结果',P,35,-5);
  p.arrowText([153,329],[382,329],'结构效应 β₁',B,0,-10);
  p.text(267,222,'未观测能力或初始条件',{size:12,anchor:'middle',c:M});
  p.text(120,380,'参与或获津贴',{size:13,anchor:'middle'});p.text(416,380,'观测结果',{size:13,anchor:'middle'});
  const a=p.axis(two[1],[-.5,.61],[-.3,1.5],{title:'效应与选择偏误的堆叠（示意）',yt:[],xt:[-.4,-.2,0,.2,.4,.6],xl:'组均值差'});
  a.line([0,-.3],[0,1.5],M,1.5);
  [[.24,.29],[-.3,.248]].forEach(([eff,bias],i)=>{
    const y=1.10-i*.94;
    a.box([0,y-.15],[eff,y+.12],B,.62);a.box([eff,y-.15],[eff+bias,y+.12],P,.70);
    a.dot(eff+bias,y-.02,K,5,'diamond');
    a.label(-.47,y+.26,i?'原有劣势者更常参与：净差 −0.052':'高能力者更常参与：正偏误抬高净差',{c:K,bold:true,size:13});
  });
  p.legend(575,409,[['结构效应',B],['选择偏误',P],['净差',K]]);
})
];

