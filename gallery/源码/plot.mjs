export const B='#01008a';
export const P='#e50074';
export const G='#008567';
export const A='#b96505';
export const K='#142747';
export const M='#617692';
export const L='#dbe6f2';
export const S='#f2f6fb';
export const W='#ffffff';
export const V='#6943ad';
export const colors={B,P,G,A,K,M,L,S,W,V};
export const sum=a=>a.reduce((s,x)=>s+x,0);
export const mean=a=>sum(a)/a.length;
export const sq=x=>x*x;
export const lin=(a,b,n=121)=>Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1));
export const pair=(x,y)=>x.map((v,i)=>[v,y[i]]);
export const fit=(x,y)=>{
  const mx=mean(x), my=mean(y);
  const slope=sum(x.map((v,i)=>(v-mx)*(y[i]-my)))/sum(x.map(v=>sq(v-mx)));
  return [my-slope*mx,slope];
};
export const model=([a,b])=>x=>a+b*x;
export const fixed=(x,n=2)=>Math.abs(x)<.5*10**(-n)?(0).toFixed(n):x.toFixed(n);
export const signed=(x,n=2)=>x>0?'+'+fixed(x,n):fixed(x,n);
export function rng(seed) {
  return ()=> {
    seed=(seed+0x6d2b79f5)|0;
    let v=Math.imul(seed^(seed>>>15),1|seed);
    v=(v+Math.imul(v^(v>>>7),61|v))^v;
    return ((v^(v>>>14))>>>0)/4294967296;
  };
}
export const gauss=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());
export const norm=(x,m=0,s=1)=>Math.exp(-sq((x-m)/s)/2)/(Math.sqrt(2*Math.PI)*s);
const lanczos=[676.5203681218851,-1259.1392167224028,771.3234287776531,-176.6150291621406,12.507343278686905,-.13857109526572012,9.984369578019572e-6,1.5056327351493116e-7];
export function logGamma(z) {
  if(z<.5) return Math.log(Math.PI/Math.sin(Math.PI*z))-logGamma(1-z);
  z-=1;
  const x=lanczos.reduce((acc,c,i)=>acc+c/(z+i+1),.9999999999998099), t=z+7.5;
  return .5*Math.log(2*Math.PI)+(z+.5)*Math.log(t)-t+Math.log(x);
}
export const td=(x,k)=>Math.exp(logGamma((k+1)/2)-logGamma(k/2)-.5*Math.log(k*Math.PI)-(k+1)/2*Math.log1p(x*x/k));
export const fd=(x,a,b)=>x<=0?0:Math.exp(logGamma((a+b)/2)-logGamma(a/2)-logGamma(b/2)+a/2*Math.log(a/b)+(a/2-1)*Math.log(x)-(a+b)/2*Math.log1p(a*x/b));
export function integrate(f,a,b,n=2400) {
  const step=(b-a)/n;
  let total=f(a)+f(b);
  for(let i=1;i<n;i++) total+=(i%2?4:2)*f(a+i*step);
  return total*step/3;
}
export const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const f=x=>+(+x).toFixed(3);
const coords=pts=>pts.map(([x,y])=>f(x)+','+f(y)).join(' ');
export class Plot {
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
export const one=[94,139,838,246], two=[[81,139,388,228],[564,139,388,228]], three=[[68,139,253,228],[389,139,253,228],[710,139,253,228]];
export const axisLine=(ax,points,c=B,width=2.5,dash='',shape='circle')=>{
  ax.poly(points,c,width,'none',dash);
  ax.scatter(points,c,4,shape);
};
export const rightAngle=(p,o,d=13,c=K)=>p.poly([[o[0]-d,o[1]],[o[0]-d,o[1]-d],[o[0],o[1]-d]],c,1.4);
export function hist(ax,values,lo,hi,bins,c=B,density=true){
  const step=(hi-lo)/bins, counts=Array(bins).fill(0);
  values.forEach(v=>{const i=Math.floor((v-lo)/step);if(i>=0&&i<bins)counts[i]++;});
  counts.forEach((n,i)=>ax.box([lo+step*(i+.04),0],[lo+step*(i+.96),density?n/(values.length*step):n],c,.52));
}
export function table(p,x,y,widths,headers,rows,{rh=28,highlight=[]}={}){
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
export const slider=(label,min,max,step,value)=>({kind:'range',label,min,max,step,value});
export const choice=(label,options,value=0)=>({kind:'select',label,options,value});
export const asset=(id,title,caption,render,opts={})=>({
  id,title,caption,...opts,
  draw(values={}){
    const defaults=Object.fromEntries(Object.entries(opts.controls||{}).map(([k,c])=>[k,c.value]));
    const p=new Plot(id,title,caption,opts.height??480);
    render(p,{...defaults,...values});
    return p.svg();
  }
});
export function project(box,angle=-.6) {
  const [x,y,w,h]=box;
  const c=Math.cos(angle),s=Math.sin(angle);
  return ([u,v,z])=>[x+w*.52+w*(.105*(u*c-v*s)),y+h*.64+h*(.066*(u*s+v*c)-.11*z)];
}
export function plane(p,proj,fn,{c=B,lo=-3,hi=3,opacity=.16}={}){
  const v=(x,y)=>proj([x,y,fn(x,y)]);
  p.poly([v(lo,lo),v(hi,lo),v(hi,hi),v(lo,hi)],c,1.15,c,'',opacity);
  lin(lo,hi,7).forEach(i=>{
    p.line(v(lo,i),v(hi,i),c,1,'',opacity+.09);
    p.line(v(i,lo),v(i,hi),c,1,'',opacity+.09);
  });
}
export function axes3(p,pr,labels=['x₁','x₂','y'],range=3.1){
  [[range,0,0],[0,range,0],[0,0,range]].forEach((v,i)=>{
    const [x,y]=pr(v);
    p.arrow(pr([0,0,0]),[x,y],M,1.1);
    p.text(x+8,y-5,labels[i],{size:13,c:M});
  });
}

