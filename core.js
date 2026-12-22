const CATS=['ذكور <5','إناث <5','ذكور ≥5','إناث ≥5'];
const ORDER={4:[0,1,2,3],2:[2,3],1:[3]};
function px(im,x,y){const i=(y*im.width+x)*4,d=im.data;return[d[i],d[i+1],d[i+2]]}
const lum=p=>.3*p[0]+.59*p[1]+.11*p[2];
/* 0..3 فئة لونية، 3=أبيض، null=غير واضح */
function colorOf([r,g,b]){const M=Math.max(r,g,b),m=Math.min(r,g,b),s=M?(M-m)/M:0;
 if(s<.1)return M>150?3:null;const c=M-m;let h=M==r?((g-b)/c+6)%6:M==g?(b-r)/c+2:(r-g)/c+4;h*=60;
 return h>=70&&h<170?0:h>=170&&h<260?1:h>=290||h<20?2:null}
function background(im,x0,y0,x1,y1){const a=[];for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2)a.push(px(im,x,y));
 a.sort((p,q)=>lum(p)-lum(q));return a[Math.floor(a.length*.75)]||[255,255,255]}
/* إزالة الإطار الداكن */
function cropBox(im){const{width:W,height:H}=im,ok=(n,f)=>{let c=0;for(let i=0;i<n;i+=3)c+=lum(f(i))>90;return c>n/3*.4};
 let l=0,r=W-1,t=0,b=H-1;while(t<b&&!ok(W,i=>px(im,i,t)))t++;while(b>t&&!ok(W,i=>px(im,i,b)))b--;
 while(l<r&&!ok(H,i=>px(im,l,i)))l++;while(r>l&&!ok(H,i=>px(im,r,i)))r--;return{x:l,y:t,w:r-l+1,h:b-t+1}}
function skew(im){let best=0,score=-1;const dark=[];
 for(let y=0;y<im.height;y+=2)for(let x=0;x<im.width;x+=2)if(lum(px(im,x,y))<110)dark.push([x,y]);
 for(let a=-6;a<=6;a+=.25){const t=Math.tan(a*Math.PI/180),h={};for(const[x,y]of dark){const k=Math.round((y-x*t)/2);h[k]=(h[k]||0)+1}
  const s=Object.values(h).reduce((n,v)=>n+v*v,0);if(s>score){score=s;best=a}}return best}
function lines(im,vert){const N=vert?im.width:im.height,L=vert?im.height:im.width,hit=[];
 for(let i=0;i<N;i++){let c=0;for(let j=0;j<L;j++)c+=lum(px(im,vert?i:j,vert?j:i))<110;if(c>L*.55)hit.push(i)}
 const g=[];for(const i of hit){const q=g[g.length-1];if(q&&i-q[1]<=3)q[1]=i;else g.push([i,i])}return g.map(q=>Math.round((q[0]+q[1])/2))}
const even=(a,b,n)=>Array.from({length:n+1},(_,i)=>Math.round(a+(b-a)*i/n));
function suggest(im){const n=[0,0,0,0];let t=0;for(let y=0;y<im.height;y+=4)for(let x=0;x<im.width;x+=4){const c=colorOf(px(im,x,y));if(c!=null)n[c]++;t++}
 return n[0]>t*.04&&n[1]>t*.04?4:n[2]>t*.12?2:n[2]<t*.04&&n[3]>t*.5?1:null}
function grid(im,o){const n=o.type,k=o.days*n;let xs=lines(im,true),ys=lines(im,false),fail=false;
 if(o.skipBottom)ys=ys.slice(0,-o.skipBottom);
 if(o.skipRight)xs=xs.slice(0,-o.skipRight);
 if(o.box){const[l,t,r,b]=o.box;xs=even(l,r,k);ys=even(t,b,20)}
 else{if(xs.length<k+1){fail=true;xs=even(im.width*.25,im.width-1,k)}else xs=xs.slice(-k-1);
  if(ys.length<21){fail=true;const step=im.height/(23+o.skipBottom),end=im.height-1-step*o.skipBottom;ys=even(end-step*20,end,20)}else ys=ys.slice(-21)}
 return{xs,ys,fail}}
function marks(im,x0,y0,x1,y1){const bg=lum(background(im,x0,y0,x1,y1)),w=x1-x0,h=y1-y0,seen=new Uint8Array(w*h),out=[];
 const ink=(x,y)=>lum(px(im,x0+x,y0+y))<bg-55;
 for(let s=0;s<w*h;s++){if(seen[s]||!ink(s%w,s/w|0))continue;seen[s]=1;const st=[s];let a=w,b=0,c=h,d=0,n=0;
  while(st.length){const p=st.pop(),x=p%w,y=p/w|0;n++;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y);
   for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){const X=x+dx,Y=y+dy,q=Y*w+X;if(X>=0&&Y>=0&&X<w&&Y<h&&!seen[q]&&ink(X,Y)){seen[q]=1;st.push(q)}}}
  if(n>=Math.max(8,w*h*.007)&&!(b-a>w*.85&&d-c<h*.25)&&!(d-c>h*.9&&b-a<w*.2&&(a<2||b>w-3)))out.push({w:b-a+1,h:d-c+1})}return out}
/* آليًا: الخطوط الرأسية الرفيعة فقط؛ غير ذلك للمراجعة */
function analyze(im,o){const g=grid(im,o),n=o.type,cells=[],votes=[];
 const rect=(r,c)=>{const x=g.xs[c],X=g.xs[c+1],y=g.ys[r],Y=g.ys[r+1],mx=Math.min(5,Math.ceil((X-x)*.1)),my=Math.min(5,Math.ceil((Y-y)*.12));return[x+mx,y+my,X-mx,Y-my]};
 for(let r=0;r<20;r++)for(let c=0;c<o.days*n;c++){const q=rect(r,c),col=colorOf(background(im,...q)),exp=ORDER[n][c%n];
  const conflict=col!=null&&col!==3&&col!==exp;
  const m=marks(im,...q),tally=!m.length;
  cells.push({d:r,day:Math.floor(c/n),col:c,cat:conflict?null:exp,hint:col,v:tally&&!conflict?m.length:null,guess:m.length,flag:!tally||conflict,rect:q})}
 return{cells,grid:g,pageFlag:g.fail}}
function totals(pages){const t=Array.from({length:20},()=>[null,null,null,null]);let pending=0;
 for(const p of pages){if(!p.cells){pending++;continue}if(p.pageFlag)pending++;
  for(const i of ORDER[p.type])for(let d=0;d<20;d++)t[d][i]??=0;
  for(const c of p.cells){if(c.flag||c.v==null||c.cat==null){pending++;continue}t[c.d][c.cat]=(t[c.d][c.cat]??0)+c.v}}
 return{t,pending}}
if(typeof module!='undefined')module.exports={analyze,totals,cropBox,suggest,skew,CATS,ORDER};
/* ===== v2: نماذج حقيقية ===== */
function mask(im,r=14,d=18){const{width:W,height:H,data:D}=im,g=new Float32Array(W*H),S=new Float64Array((W+1)*(H+1)),m=new Uint8Array(W*H);
 for(let y=0;y<H;y++){let s=0;for(let x=0;x<W;x++){const i=(y*W+x)*4;g[y*W+x]=.3*D[i]+.59*D[i+1]+.11*D[i+2];s+=g[y*W+x];S[(y+1)*(W+1)+x+1]=S[y*(W+1)+x+1]+s}}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=Math.max(0,x-r),b=Math.min(W,x+r),c=Math.max(0,y-r),e=Math.min(H,y+r),k=W+1;
  m[y*W+x]=g[y*W+x]<(S[e*k+b]-S[c*k+b]-S[e*k+a]+S[c*k+a])/((b-a)*(e-c))-d}return m}
/* أكبر مكوّن متصل = شبكة الجدول، ثم تصحيح المنظور من زواياه */
function rectify(im){const s=Math.max(1,im.width/1100,im.height/1100),w=im.width/s|0,h=im.height/s|0,sm={width:w,height:h,data:new Uint8ClampedArray(w*h*4)};
 const copy=(dst,i,x,y)=>{const j=((y|0)*im.width+(x|0))*4;for(let c=0;c<4;c++)dst[i*4+c]=im.data[j+c]??255};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)copy(sm.data,y*w+x,x*s,y*s);
 const m=mask(sm,12,14),seen=new Uint8Array(w*h);let best=null,area=0;
 for(let p=0;p<w*h;p++){if(!m[p]||seen[p])continue;seen[p]=1;const st=[p],pts=[];let a=w,b=0,c=h,d=0;
  while(st.length){const q=st.pop(),x=q%w,y=q/w|0;pts.push([x,y]);a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y);
   for(const n of[q-1,q+1,q-w,q+w,q-w-1,q-w+1,q+w-1,q+w+1])if(m[n]&&!seen[n]){seen[n]=1;st.push(n)}}
  if((b-a)*(d-c)>area){area=(b-a)*(d-c);best=pts}}
 if(!best||area<w*h*.2)return null;
 const far=f=>best.reduce((a,p)=>f(p)>f(a)?p:a).map(v=>v*s);
 const P=[far(p=>-p[0]-p[1]),far(p=>p[0]-p[1]),far(p=>p[0]+p[1]),far(p=>p[1]-p[0])],len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const W=Math.round((len(P[0],P[1])+len(P[3],P[2]))/2),H=Math.round((len(P[0],P[3])+len(P[1],P[2]))/2);
 const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=P,dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2,sx=x0-x1+x2-x3,sy=y0-y1+y2-y3,den=dx1*dy2-dx2*dy1,g=(sx*dy2-dx2*sy)/den,k=(dx1*sy-sx*dy1)/den;
 const M=8,out={width:W+2*M,height:H+2*M,data:new Uint8ClampedArray((W+2*M)*(H+2*M)*4)};
 for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++){const u=(x-M)/W,v=(y-M)/H,z=g*u+k*v+1;
  copy(out.data,y*out.width+x,((x1-x0+g*x1)*u+(x3-x0+k*x3)*v+x0)/z,((y1-y0+g*y1)*u+(y3-y0+k*y3)*v+y0)/z)}
 return out}
function rot90(im){const{width:W,height:H,data:D}=im,o={width:H,height:W,data:new Uint8ClampedArray(W*H*4)};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,j=(x*H+H-1-y)*4;for(let c=0;c<4;c++)o.data[j+c]=D[i+c]}return o}
/* خطوط الجدول مع سماكتها؛ تتحمل انحناء الورقة */
function rules(im,vert){const m=mask(im),W=im.width,N=vert?W:im.height,L=vert?im.height:W,g=[];
 for(let i=0;i<N;i++){let c=0;for(let j=L*.45|0;j<L*.75;j++){for(let d=-2;d<=2;d++){const k=i+d;if(k>=0&&k<N&&m[vert?j*W+k:k*W+j]){c++;break}}}
  if(c>L*.3*.75){const q=g[g.length-1];if(q&&i-q[1]<=3)q[1]=i;else g.push([i,i])}}
 return g.map(q=>({at:(q[0]+q[1])/2|0,t:q[1]-q[0]+1}))}
const gaps=a=>a.slice(1).map((v,i)=>v.at-a[i].at);
/* تدوير تلقائي حتى يصبح عمود الأمراض (الأعرض) يسارًا */
function prepare(src){let im=rectify(src);if(!im)return null;
 for(let i=0;i<4;i++){const x=gaps(rules(im,true)),y=gaps(rules(im,false)),max=Math.max(...x),med=[...x].sort((a,b)=>a-b)[x.length>>1];
  if(x.indexOf(max)===0&&max>med*2&&max>im.width*.12)return im;im=rot90(im)}return im}
function layout(im){const v=rules(im,true),g=gaps(v);if(!g.length)return null;const i=g.indexOf(Math.max(...g)),d=v.slice(i+1),k=d.length-1;
 const th=d.map(l=>l.t),lo=Math.min(...th),hi=Math.max(...th),thick=th.map((t,j)=>t>=(lo+hi)/2&&hi>=lo*1.6?j:-1).filter(j=>j>=0);
 let n=1;if(thick.length>1){const s=thick.slice(1).map((j,a)=>j-thick[a]).sort((a,b)=>a-b);n=s[s.length>>1]}
 return{type:[1,2,4].includes(n)&&k%n==0?n:0,k,xs:d.map(l=>l.at)}}
grid=function(im,o){let xs,ys,fail=false;const k=o.days*o.type;
 if(o.box){const[l,t,r,b]=o.box;xs=even(l,r,k);ys=even(t,b,20)}else{xs=layout(im)?.xs||[];ys=rules(im,false).map(l=>l.at);
  if(o.skipBottom)ys=ys.slice(0,-o.skipBottom);
  if(xs.length!=k+1){fail=true;xs=even(im.width*.22,im.width-8,k)}
  if(ys.length<21){fail=true;ys=even(im.height*.13,im.height-8,20)}else ys=ys.slice(-21)}
 return{xs,ys,fail}};
if(typeof module!='undefined')Object.assign(module.exports,{prepare,layout});
/* الأوراق أفقية؛ أعمدة البيانات = سلسلة متساوية العرض من اليمين */
prepare=src=>{const im=rectify(src);return im&&im.height>im.width?rot90(im):im};
layout=function(im){const v=rules(im,true),g=gaps(v),n=g.length;if(n<2)return null;const med=[...g].sort((a,b)=>a-b)[n>>1];
 let i=n;while(i>0&&g[i-1]>med*.75&&g[i-1]<med*1.25)i--;const d=v.slice(i),k=d.length-1;if(k<1)return null;
 const th=d.map(l=>l.t),lo=Math.min(...th),hi=Math.max(...th),thick=th.map((t,j)=>t>=(lo+hi)/2&&hi>=lo*1.6?j:-1).filter(j=>j>=0);
 let c=1;if(thick.length>1){const s=thick.slice(1).map((j,a)=>j-thick[a]).sort((a,b)=>a-b);c=s[s.length>>1]}
 return{type:[1,2,4].includes(c)&&k%c==0?c:0,k,xs:d.map(l=>l.at),all:v.map(l=>l.at+':'+l.t)}};
if(typeof module!='undefined')Object.assign(module.exports,{prepare,layout});
/* استكمال الخطوط الباهتة بالتباعد المنتظم */
const rawRules=rules;
rules=(im,vert)=>{const v=rawRules(im,vert),g=gaps(v);if(g.length<3)return v;const med=[...g].sort((a,b)=>a-b)[g.length>>1],out=[v[0]];
 g.forEach((d,i)=>{const n=Math.round(d/med);if(n>1&&n<5&&Math.abs(d/n-med)<med*.2)for(let j=1;j<n;j++)out.push({at:Math.round(v[i].at+d*j/n),t:2});out.push(v[i+1])});return out};
