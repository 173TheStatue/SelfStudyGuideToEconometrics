(function () {"use strict";
const plots = (()=>{const B='#01008a';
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
const fSim = {"n": 10000, "rejected": 517, "hist": [970, 1377, 1401, 1245, 1026, 899, 638, 512, 439, 349, 246, 195, 166, 137, 91, 61, 58, 41, 27, 28, 26, 22, 14, 10, 9, 1, 3, 2, 3, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0], "edges": [0.0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4, 1.6, 1.8, 2.0, 2.2, 2.4, 2.6, 2.8, 3.0, 3.2, 3.4, 3.6, 3.8, 4.0, 4.2, 4.4, 4.6, 4.8, 5.0, 5.2, 5.4, 5.6, 5.8, 6.0, 6.2, 6.4, 6.6, 6.8, 7.0, 7.2, 7.4, 7.6, 7.8, 8.0]};

const traced = {"ceo":[[15.376,1040.681],[16.185,1040.681],[15.723,946.074],[15.145,898.77],[16.069,898.77],[12.717,851.466],[15.491,804.163],[14.798,756.859],[15.838,756.859],[12.601,709.555],[13.064,709.555],[12.486,567.644],[13.873,567.644],[17.457,993.377],[19.769,898.77],[18.035,804.163],[10.405,567.644],[14.913,1513.718],[10.983,1466.414],[19.422,1702.933],[6.59,898.77],[14.335,1040.681],[9.249,1371.807],[26.705,1135.289],[16.301,1702.933],[26.474,946.074],[23.121,1844.844],[19.306,1182.592],[10.867,898.77],[22.659,283.822],[6.012,614.948],[26.012,520.341],[15.723,1797.54],[9.133,993.377],[24.74,804.163],[13.757,1466.414],[12.832,2034.059],[10.983,1750.237],[22.428,851.466],[7.399,614.948],[14.22,1844.844],[21.387,898.77],[12.948,1513.718],[7.168,1277.2],[22.312,1277.2],[21.965,2175.97],[11.676,2128.666],[24.74,1702.933],[11.908,1655.629],[30.52,614.948],[5.318,520.341],[19.422,14900.662],[22.89,11305.582],[10.173,6717.124],[14.335,4210.028],[7.746,3689.688],[35.607,3169.347],[21.387,3122.044],[18.96,3027.436],[29.017,2459.792],[28.092,2365.184],[40.809,2317.881],[43.699,2128.666],[8.555,1939.451],[26.936,1844.844],[0.578,1608.325],[3.468,1608.325],[47.977,1561.022],[43.931,1513.718],[23.468,1182.592],[44.393,1182.592],[38.613,1087.985],[28.439,1040.681],[3.006,804.163],[29.595,756.859],[33.179,662.252],[8.786,567.644],[2.081,425.733],[12.023,3926.206],[18.382,1561.022],[42.197,1229.896],[44.393,1655.629],[21.734,1608.325],[1.965,1182.592],[28.208,1655.629],[35.029,1513.718],[56.532,2034.059],[24.393,1324.503],[35.029,1750.237]],"wage":[[11.983,6.657],[11.983,6.455],[15.977,6.354],[11.983,6.253],[11.983,4.589],[13.98,4.589],[11.983,4.085],[11.983,3.883],[11.983,3.681],[11.983,3.48],[11.983,3.278],[11.983,3.076],[9.986,3.026],[10.984,3.026],[11.983,2.874],[11.983,8.724],[11.983,8.018],[11.983,6.051],[7.989,3.026],[15.977,5.749],[15.977,4.589],[12.981,3.48],[13.98,3.026],[11.983,10.035],[11.983,7.615],[11.983,5.396],[11.983,5.194],[13.98,3.58],[15.977,8.724],[13.98,4.135],[13.98,6.152],[14.979,3.127],[12.981,4.286],[12.981,3.177],[8.987,2.521],[9.986,3.681],[8.987,2.925],[12.981,5.9],[11.983,2.622],[13.98,10.035],[12.981,8.119],[13.98,5.043],[7.989,9.985],[12.981,2.118],[11.983,1.563],[11.983,10.993],[12.981,6.354],[8.951,4.085],[15.977,5.144],[16.976,6.354],[10.984,6.102],[15.977,11.649],[9.986,2.219],[13.98,12.456],[13.98,9.38],[7.989,8.522],[16.013,7.564],[7.989,5.951],[14.979,5.093],[15.977,3.328],[11.983,13.263],[17.974,12.557],[15.977,10.086],[17.974,3.833],[3.959,3.026],[5.991,3.883],[12.981,11.8],[10.984,1.866],[16.976,9.934],[14.979,6.757],[9.95,5.396],[10.949,5.245],[9.95,5.194],[14.979,9.228],[5.991,5.093],[17.974,3.631],[11.02,4.942],[13.98,7.665],[9.986,6.404],[17.974,7.01],[11.983,2.168],[9.986,5.648],[15.977,12.405],[18.01,8.825],[15.942,7.917],[8.987,3.631],[9.986,1.866],[15.014,6.102],[13.98,5.547],[9.95,4.791],[7.989,4.387],[12.981,15.431],[14.016,13.061],[11.947,12.557],[14.943,12.557],[17.974,11.952],[17.974,11.246],[14.943,11.145],[15.977,10.993],[12.981,10.691],[17.974,10.086],[12.946,9.733],[13.944,8.775],[10.021,8.522],[14.943,8.371],[7.953,7.413],[12.946,7.312],[12.981,6.959],[9.023,4.539],[10.949,4.034],[14.943,3.833],[1.926,3.782],[3.959,3.48],[-0.036,2.975],[7.953,2.269],[7.953,1.563],[10.949,15.028],[13.944,15.028],[15.977,14.977],[17.974,14.624],[16.976,14.473],[16.013,14.019],[14.943,13.767],[16.976,13.162],[16.94,12.557],[13.944,11.8],[16.976,11.346],[17.974,10.439],[15.977,9.632],[16.94,9.077],[15.977,7.06],[6.954,6.304],[14.943,5.648],[6.99,5.043],[7.953,5.043],[8.951,5.043],[17.974,4.387],[-0.036,4.236],[7.989,4.135],[2.96,2.975],[11.947,0.605],[4.957,2.975],[9.95,4.337],[6.954,3.429],[5.956,3.177],[10.949,4.639],[5.991,2.824],[6.919,3.026],[18.046,8.119],[11.02,4.387],[7.953,3.631]]};

const ch2=(()=>{const {B,P,G,A,K,M,L,S,W,V,asset,slider,choice,one,two,three,lin,pair,fit,model,mean,sum,sq,norm,rng,gauss,hist,fixed,signed,rightAngle}=plots;
const x=[0,1,2,3,4], y=[11,9.5,13,10.5,14], prf=v=>10+.5*v, ols=model(fit(x,y));
const residual=(ax,x,y,f,c=P)=>x.forEach((v,i)=>ax.line([v,f(v)],[v,y[i]],c,2,'4 3'));
const cloud= (n,seed)=>{const r=rng(seed);return Array.from({length:n},()=>gauss(r));};
const common={xl:'x（教育年数 − 10）',yl:'y（工资）'};
const samples=Array.from({length:1000},(_,i)=>cloud(5,896+i*171));
return [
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


})();
const ch3=(()=>{const {B,P,G,A,K,M,L,S,W,V,asset,slider,choice,one,two,three,lin,pair,fit,model,mean,sum,sq,norm,rng,gauss,hist,fixed,signed,rightAngle,project,plane,axes3,table}=plots;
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
return [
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


})();
const ch4=(()=>{const {B,P,G,A,K,M,L,S,W,V,asset,slider,one,two,three,lin,pair,mean,sum,sq,norm,td,fd,integrate,rng,gauss,hist,fixed,signed,rightAngle,project,plane,axes3,table}=plots;
const fObs=((198.311-183.186)/3)/(183.186/347),df=n=>fd(n,3,347), pObs=integrate(df,fObs,100,4000);
const tprob=(x,k,side)=>side==='left'?.5+Math.sign(x)*integrate(v=>td(v,k),0,Math.abs(x)):.5-Math.sign(x)*integrate(v=>td(v,k),0,Math.abs(x));
const ci=(()=>{
  const r=rng(202605);return Array.from({length:100},()=>{
    const m=1+.11*gauss(r),se=.11*Math.sqrt(sum(Array.from({length:29},()=>sq(gauss(r))))/29), d=2.04523*se;
    return {m,lo:m-d,hi:m+d,hit:m-d<=1&&m+d>=1};
  });
})();
return [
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


})();
const ch5=(()=>{const {B,P,G,A,K,M,L,S,W,V,asset,slider,choice,one,two,three,lin,pair,mean,sum,sq,norm,rng,gauss,fixed,signed,rightAngle,project,plane,axes3}=plots;
const gp=[.321,.534,.211,.123],names=['单身男','已婚男','单身女','已婚女'];
const male=e=>.58114+.082*e, gap=(e,d=-.0056)=>-.227+d*e;
const centeredSE=.297/8.27;
const se=e=>Math.sqrt(centeredSE**2+(.168**2-centeredSE**2)*((e-12.5)/12.5)**2);
const wageX=[12,12,16,16],mm=[29,31,37,39],ff=[25,27,33,35];
const treatmentX=Array.from({length:48},(_,i)=>5+(i%24)*.75);
const treatmentY=(()=>{const r=rng(100137);return treatmentX.map(e=>r()<Math.max(.02,-.146+.038*e)?1:0);})();
return [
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


})();
const ch6=(()=>{const {B,G,A,K,M,L,S,W,fit,mean,sum,model,fixed,asset,slider}=plots;
// ch6.mjs —— 第 6 讲「简单面板数据方法」绘图源码
// 原为独立小图册（SVG/第6讲/源码/图册.js），2026-12-21 并入主图册。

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
          const labels = j ? [id, i + 1, i ? `${diff > 0 ? '+' : ''}${diff}` : '—', i ? `${value} − ${obs[i - 1]}` : '首期 · 缺失并丢弃'] : [id, i + 1, value, i ? `${id} 的 t = ${i}` : '组内无上一期'];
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
const ch7=(()=>{const {B,P,G,A,K,M,L,S,W,V,asset,slider,choice,one,two,three,lin,pair,mean,sum,sq,norm,rng,gauss,fit,model,fixed,signed,rightAngle}=plots;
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
return [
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


})();
const ch9=(()=>{const {B,P,G,A,K,M,L,S,W,V,asset,slider,one,two,three,lin,pair,mean,sum,sq,rng,gauss,fixed,signed,axisLine,project,axes3,table}=plots;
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
return [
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


})();
const data={2:ch2,3:ch3,4:ch4,5:ch5,6:ch6,7:ch7,9:ch9}; for(const [chapter,items] of Object.entries(data)) items.forEach(item=>{item.svgPath="SVG/第"+chapter+"讲/"+item.id+".svg";});
window.lessonAssets={assets:data,chapters:[{"number":2,"name":"简单回归模型"},{"number":3,"name":"多元回归分析 · 估计"},{"number":4,"name":"多元回归分析 · 推断"},{"number":5,"name":"多元回归分析 · 虚拟变量"},{"number":6,"name":"简单面板数据方法"},{"number":7,"name":"工具变量与两阶段最小二乘法"},{"number":9,"name":"合成控制法"}],originals:{"2":[{"title":"条件期望与 PRF 示意图","path":"讲义原图/第2讲/fig_conditional_expectation.png","id":"原图 01"},{"title":"Galton 父母—子女身高回归","path":"讲义原图/第2讲/galton_height_regression.png","id":"原图 02"},{"title":"总体回归线和总体回归函数","path":"讲义原图/第2讲/fig_prf.png","id":"原图对照 · FIG-02"},{"title":"样本回归线（OLS 回归线）和样本回归函数","path":"讲义原图/第2讲/fig_srf.png","id":"原图对照 · FIG-02"},{"title":"CEOSAL1 散点图与回归线","path":"讲义原图/第2讲/ceosal1_scatter.png","id":"原图 05"},{"title":"WAGE1 散点图与回归线","path":"讲义原图/第2讲/wage1_scatter.png","id":"原图 06"},{"title":"VOTE1 散点图与回归线","path":"讲义原图/第2讲/vote1_scatter.png","id":"原图 07"},{"title":"SST、SSE、SSR 图示","path":"讲义原图/第2讲/fig_goodness_of_fit.png","id":"原图对照 · FIG-03"},{"title":"wage 对 educ：线性与对数拟合对比","path":"讲义原图/第2讲/wage_educ_lin_vs_log.png","id":"原图 09"},{"title":"OLS 抽样模拟直方图（真值 β₁=0.5，2000 次抽样均值为 0.500）","path":"讲义原图/第2讲/ols_sampling_histogram.png","id":"原图 10"},{"title":"MEAP93 散点图","path":"讲义原图/第2讲/meap93_scatter.png","id":"原图 11"},{"title":"x 变异小（SSTx 小）与 x 变异大（SSTx 大）的对比模拟","path":"讲义原图/第2讲/ols_var_x_variation.png","id":"原图 12"},{"title":"WAGE1 中按教育年数分组的工资均值±标准差（异方差）","path":"讲义原图/第2讲/wage1_heteroskedasticity.png","id":"原图 13"},{"title":"JTRAIN98（自愿参加）与 JTRAIN2（随机分配）对比","path":"讲义原图/第2讲/jtrain_bar_compare.png","id":"原图 14"}],"3":[],"4":[{"title":"F(3, 60) 分布原图与 5% 拒绝域","path":"讲义原图/第4讲/t_critical_rejection_region.png","id":"原图对照 · 4-8"},{"title":"表 4.1 检验薪水—福利之间的替换关系","path":"讲义原图/第4讲/salary_benefits_regression_table.png","id":"原图对照 · 4-11"}],"5":[{"title":"Figure 7.2　方程 (7.16) 的图示：(a) δ₀ < 0, δ₁ < 0；(b) δ₀ < 0, δ₁ > 0","path":"讲义原图/第5讲/fig7_2_intercept_slope_shift.png","id":"原图 01"},{"title":"Figure 7.3　劳动参与概率与受教育年限的线性关系（其他解释变量固定）","path":"讲义原图/第5讲/fig7_3_lpm_participation.png","id":"原图 02"}],"6":[{"title":"DID 分析法图示","path":"讲义原图/第6讲/fig11_did_diagram.png","id":"原图对照 · 6-3"}],"7":[{"title":"原课件因果链示意图（注：原图仅标出 z→x→y 与 u→y，阅读时请务必补上 u→x 这条内生污染线）","path":"讲义原图/第7讲/iv_causal_chain.png","id":"原图对照 · 7-1"}],"9":[{"title":"巴斯克地区与合成巴斯克地区的人均 GDP 趋势","path":"讲义原图/第9讲/basque_gdp_trend.png","id":"原图 01"},{"title":"加州与合成加州的人均香烟消费趋势","path":"讲义原图/第9讲/california_cigsale_trend.png","id":"原图 02"},{"title":"加州控烟法的处理效应（gap）时间趋势","path":"讲义原图/第9讲/treatment_effect_gap.png","id":"原图 03"},{"title":"安慰剂检验：加州处理效应与 19 个控制州的安慰剂效应","path":"讲义原图/第9讲/placebo_test.png","id":"原图 04"}]}};})();
(function () {
  const { chapters, originals, assets } = window.lessonAssets;
  const root = document.querySelector('main');
  const navigation = document.querySelector('#chapters');
  const search = document.querySelector('#search');
  let chapter = 'all';
  let kind = 'all';
  let cancelPlayback = () => {};

  function element(tag, cls, content) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (content) node.textContent = content;
    return node;
  }

  function link(label, href, cls) {
    const node = element('a', cls, label);
    node.href = href;
    return node;
  }

  function button(label, callback, cls) {
    const node = element('button', cls, label);
    node.type = 'button';
    node.addEventListener('click', callback);
    return node;
  }

  function setFilters() {
    navigation.querySelectorAll('button').forEach(btn => {
      btn.setAttribute('aria-pressed', btn.dataset.chapter === chapter);
    });
    document.querySelectorAll('[data-kind]').forEach(btn => {
      btn.setAttribute('aria-pressed', btn.dataset.kind === kind);
    });
  }

  function gallery() {
    cancelPlayback();
    document.body.classList.remove('detail');
    setFilters();
    root.replaceChildren();
    const query = search.value.trim().toLowerCase();
    let found = 0;
    for (const { number, name } of chapters) {
      if (chapter !== 'all' && chapter !== String(number)) continue;
      const items = kind === 'original' ? originals[number] : assets[number];
      const shown = items.filter(item => {
        return (kind !== 'animation' || item.controls) &&
          (!query || [item.id, item.title, item.caption, name].join(' ').toLowerCase().includes(query));
      });
      if (!shown.length) continue;
      found += shown.length;
      const section = element('section', 'chapter');
      const title = element('h2', '', '第 ' + number + ' 讲  ' + name);
      title.append(element('small', '', shown.length + (kind === 'original' ? ' 张原图' : ' 项')));
      section.append(title);
      const grid = element('div', 'grid');
      shown.forEach(item => {
        const card = element('article', 'card');
        const thumbnail = link('', kind === 'original' ? item.path : '#' + item.id, 'thumbnail');
        if (kind === 'original') thumbnail.target = '_blank';
        const img = element('img');
        img.src = kind === 'original' ? item.path : item.svgPath;
        img.alt = item.title;
        img.loading = 'lazy';
        thumbnail.append(img);
        const meta = element('div', 'meta');
        const id = element('span', 'asset-id', item.id || '讲义原图');
        const heading = element('h3', '', item.title);
        const actions = element('div', 'actions');
        if (kind === 'original') actions.append(link('查看原图 ↗', item.path, 'card-link'));
        else {
          if (item.controls) actions.append(link('播放 / 交互 →', '#' + item.id, 'card-link'));
          else actions.append(link('查看图 →', '#' + item.id, 'card-link'));
          const dl = link('SVG ↓', item.svgPath, 'secondary');
          dl.download = item.id + '.svg';
          actions.append(dl);
        }
        meta.append(id, heading, actions);
        card.append(thumbnail, meta);
        grid.append(card);
      });
      section.append(grid);
      root.append(section);
    }
    const count = document.querySelector('#count');
    count.textContent = '显示 ' + found + (kind === 'original' ? ' 张' : ' 项');
    if (!found) root.append(element('p', 'empty', '没有匹配的资产。可尝试用编号或更短的关键词搜索。'));
  }

  function detail(item) {
    cancelPlayback();
    document.body.classList.add('detail');
    root.replaceChildren();
    const toolbar = element('div', 'detail-head');
    toolbar.append(link('← 返回图册', '#', 'secondary'));
    const paragraph = element('h2', '', item.id + '  ' + item.title);
    toolbar.append(paragraph);
    const download = link('下载讲义用 SVG ↓', item.svgPath, 'secondary');
    download.download = item.id + '.svg';
    toolbar.append(download);
    const figure = element('div', 'figure');
    root.append(toolbar);
    if (!item.controls) {
      const img = element('img');
      img.src = item.svgPath;
      img.alt = item.title;
      figure.append(img);
      root.append(figure);
      return;
    }
    const inputs = {};
    const values = {};
    const initial = {};
    const outputs = {};
    const controlBar = element('fieldset', 'controls');
    controlBar.append(element('legend', '', '演示控制'));
    for (const [key, config] of Object.entries(item.controls)) {
      const label = element('label', 'control');
      const head = element('span', 'control-label', config.label);
      const output = element('output');
      head.append(output);
      let input;
      if (config.kind === 'select') {
        input = element('select');
        config.options.forEach((name, i) => {
          const option = element('option', '', name);
          option.value = i;
          input.append(option);
        });
      } else {
        input = element('input');
        input.type = 'range';
        input.min = config.min;
        input.max = config.max;
        input.step = config.step;
      }
      input.value = config.value;
      input.setAttribute('aria-label', config.label);
      input.addEventListener('input', () => { stop(); update(); });
      initial[key] = config.value;
      inputs[key] = input;
      outputs[key] = output;
      label.append(head, input);
      controlBar.append(label);
    }
    let token = 0;
    let running = false;
    let raf = 0;
    const actions = element('div', 'demo-actions');
    const play = (item.play || item.action) ? button(item.action?.label || '播放', () => {
      if (running) {
        stop();
        return;
      }
      if (item.action) move(item.action);
      else animate(item.play);
    }, 'primary') : null;
    if (play) actions.append(play);
    actions.append(button('重置', () => {
      stop();
      for (const [key, value] of Object.entries(initial)) inputs[key].value = value;
      update();
    }, 'secondary'));
    controlBar.append(actions);
    root.append(controlBar, figure);
    function update() {
      for (const [key, input] of Object.entries(inputs)) {
        values[key] = Number(input.value);
        const config = item.controls[key];
        outputs[key].textContent = config.kind === 'range' ? input.value : '';
      }
      figure.innerHTML = item.draw(values);
    }
    function stop() {
      running = false;
      token++;
      cancelAnimationFrame(raf);
      if (play) play.textContent = item.action?.label || '播放';
    }
    function run(duration, callback) {
      stop();
      running = true;
      const id = token;
      play.textContent = '暂停';
      let start;
      let last = -Infinity;
      function frame(now) {
        if (token !== id) return;
        if (start === undefined) start = now;
        const time = Math.min(1, (now - start) / duration);
        if (now - last > 48 || time === 1) {
          const changed = callback(time);
          if (changed || time === 0) update();
          last = now;
        }
        if (time === 1) stop();
        else raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    }
    function animate(spec) {
      const config = item.controls[spec.key];
      const input = inputs[spec.key];
      const stages = spec.sequence || config.options?.map((_, i) => i);
      run(spec.duration, t => {
        const lo = spec.min ?? config.min, hi = spec.max ?? config.max;
        const next = stages ? stages[Math.min(stages.length - 1, Math.floor(t * stages.length))] : lo + (hi - lo) * t;
        const previous = input.value;
        input.value = next;
        return input.value !== previous;
      });
    }
    function move(spec) {
      const starts = Object.fromEntries(Object.keys(spec.values).map(key => [key, Number(inputs[key].value)]));
      run(spec.duration, t => {
        const eased = 1 - (1 - t) ** 3;
        for (const [key, goal] of Object.entries(spec.values)) inputs[key].value = starts[key] + eased * (goal - starts[key]);
        return true;
      });
    }
    update();
    cancelPlayback = stop;
  }

  const all = Object.values(assets).flat();
  function route() {
    const id = location.hash.slice(1);
    const item = all.find(v => v.id === id);
    if (item) {
      detail(item);
      window.scrollTo(0, 0);
    } else gallery();
  }

  [['all', '全部讲次'], ...chapters.map(({number}) => [String(number), '第 ' + number + ' 讲'])].forEach(([id, title]) => {
    const tab = button(title, () => { chapter = id; gallery(); });
    tab.dataset.chapter = id;
    navigation.append(tab);
  });
  document.querySelectorAll('[data-kind]').forEach(btn => {
    btn.addEventListener('click', () => { kind = btn.dataset.kind; gallery(); });
  });
  search.addEventListener('input', gallery);
  window.addEventListener('hashchange', route);
  route();
})();

