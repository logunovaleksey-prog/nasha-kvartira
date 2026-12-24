// Математика, материалы и построение геометрии. Единицы — метры, Y вверх.
'use strict';
const PI=Math.PI,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
let _s=12345;const rnd=(a=1,b)=>{_s=(_s*1664525+1013904223)>>>0;const r=_s/4294967296;return b===undefined?r*a:a+(b-a)*r};
const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
 dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 len:a=>Math.hypot(a[0],a[1],a[2]),norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},
 mix:(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)],mad:(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],dist:(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])};
const Q={id:()=>[0,0,0,1],mul:(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],
 axis:(x,y,z,a)=>{const s=Math.sin(a/2);return[x*s,y*s,z*s,Math.cos(a/2)]},
 eul:(x,y,z)=>Q.mul(Q.axis(0,1,0,y),Q.mul(Q.axis(1,0,0,x),Q.axis(0,0,1,z))),
 rot:(q,v)=>{const[x,y,z,w]=q,t=[2*(y*v[2]-z*v[1]),2*(z*v[0]-x*v[2]),2*(x*v[1]-y*v[0])];return[v[0]+w*t[0]+y*t[2]-z*t[1],v[1]+w*t[1]+z*t[0]-x*t[2],v[2]+w*t[2]+x*t[1]-y*t[0]]},
 inv:q=>[-q[0],-q[1],-q[2],q[3]],norm:q=>{const l=Math.hypot(...q)||1;return q.map(v=>v/l)},
 slerp:(a,b,t)=>{const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1;return Q.norm(a.map((v,i)=>v*(1-t)+b[i]*t*s))},
 yaw:q=>{const f=Q.rot(q,[0,0,1]);return Math.atan2(f[0],f[2])}};
const M4={id:()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),
 trs:(p,q,s=1)=>{const[x,y,z,w]=q,S=typeof s==='number'?[s,s,s]:s;return new Float32Array([(1-2*(y*y+z*z))*S[0],2*(x*y+z*w)*S[0],2*(x*z-y*w)*S[0],0,2*(x*y-z*w)*S[1],(1-2*(x*x+z*z))*S[1],2*(y*z+x*w)*S[1],0,2*(x*z+y*w)*S[2],2*(y*z-x*w)*S[2],(1-2*(x*x+y*y))*S[2],0,p[0],p[1],p[2],1])},
 mul:(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
 pt:(m,v)=>[m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]],
 dir:(m,v)=>[m[0]*v[0]+m[4]*v[1]+m[8]*v[2],m[1]*v[0]+m[5]*v[1]+m[9]*v[2],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]],
 persp:(fy,asp,n,f)=>{const t=1/Math.tan(fy/2);return new Float32Array([t/asp,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])},
 ortho:(l,r,b,t,n,f)=>new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,2/(n-f),0,(l+r)/(l-r),(b+t)/(b-t),(n+f)/(n-f),1]),
 look:(e,f,u)=>{const z=V.norm(V.mul(f,-1)),x=V.norm(V.cross(u,z)),y=V.cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1])},
 inv:m=>{const a=m,o=new Float32Array(16),b=[];const s=(i,j,k,l)=>a[i]*a[j]-a[k]*a[l];
  b[0]=s(0,5,1,4);b[1]=s(0,6,2,4);b[2]=s(0,7,3,4);b[3]=s(1,6,2,5);b[4]=s(1,7,3,5);b[5]=s(2,7,3,6);b[6]=s(8,13,9,12);b[7]=s(8,14,10,12);b[8]=s(8,15,11,12);b[9]=s(9,14,10,13);b[10]=s(9,15,11,13);b[11]=s(10,15,11,14);
  const d=1/(b[0]*b[11]-b[1]*b[10]+b[2]*b[9]+b[3]*b[8]-b[4]*b[7]+b[5]*b[6]);
  o[0]=(a[5]*b[11]-a[6]*b[10]+a[7]*b[9])*d;o[1]=(a[2]*b[10]-a[1]*b[11]-a[3]*b[9])*d;o[2]=(a[13]*b[5]-a[14]*b[4]+a[15]*b[3])*d;o[3]=(a[10]*b[4]-a[9]*b[5]-a[11]*b[3])*d;
  o[4]=(a[6]*b[8]-a[4]*b[11]-a[7]*b[7])*d;o[5]=(a[0]*b[11]-a[2]*b[8]+a[3]*b[7])*d;o[6]=(a[14]*b[2]-a[12]*b[5]-a[15]*b[1])*d;o[7]=(a[8]*b[5]-a[10]*b[2]+a[11]*b[1])*d;
  o[8]=(a[4]*b[10]-a[5]*b[8]+a[7]*b[6])*d;o[9]=(a[1]*b[8]-a[0]*b[10]-a[3]*b[6])*d;o[10]=(a[12]*b[4]-a[13]*b[2]+a[15]*b[0])*d;o[11]=(a[9]*b[2]-a[8]*b[4]-a[11]*b[0])*d;
  o[12]=(a[5]*b[7]-a[4]*b[9]-a[6]*b[6])*d;o[13]=(a[0]*b[9]-a[1]*b[7]+a[2]*b[6])*d;o[14]=(a[13]*b[1]-a[12]*b[3]-a[14]*b[0])*d;o[15]=(a[8]*b[3]-a[9]*b[1]+a[10]*b[0])*d;return o}};

// ---------- материалы ----------
const TEXN=Object.keys(TEX),MATS=[],MI={};
const lin=c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);
const hex=h=>[1,3,5].map(i=>lin(parseInt(h.substr(i,2),16)/255));
// типы: 0 обычный, 1 зеркало, 2 стекло, 3 тюль, 4 экран ТВ, 5 экран ПК, 6 вид из окна, 7 вода, 8 мех, 9 ткань (бархатистый отлив), 10 экран-картинка
function mat(name,o){const t=o.t?TEX[o.t]:null;const m={name,c:typeof o.c==='string'?hex(o.c):o.c||(t?t[2].map(lin):[.8,.8,.8]),r:o.r??.6,metal:o.m||0,layer:o.t?TEXN.indexOf(o.t):-1,
  su:(t?t[0]:1)*(o.s||1),sv:(t?t[1]:1)*(o.s||1),bump:o.b||0,em:o.e?(typeof o.e==='string'?hex(o.e):o.e).map(v=>v*(o.ei||1)):[0,0,0],grp:o.g??-1,type:o.y||0,amt:o.a??1,coat:o.k||0,alpha:o.o??1,
  ia:t?t[2].map(v=>1/Math.max(.02,lin(v))):[1,1,1]};MI[name]=MATS.length;MATS.push(m);return MI[name]}
const isBlend=i=>{const y=MATS[i].type;return y===2||y===3||y===7||y===6};

// ---------- геометрия ----------
class Geo{
 constructor(){this.p=[];this.n=[];this.u=[];this.m=[];this.i=[];this.st=[];this.T=null;this.col=null}
 at(x,y,z,rx=0,ry=0,rz=0,s=1,f){const t=M4.trs([x,y,z],Q.eul(rx,ry,rz),s);this.st.push(this.T);this.T=this.T?M4.mul(this.T,t):t;if(f){f(this);this.pop()}return this}
 pop(){this.T=this.st.pop();return this}
 v(p,n,u,m){if(this.T){p=M4.pt(this.T,p);n=V.norm(M4.dir(this.T,n))}this.p.push(p[0],p[1],p[2]);this.n.push(n[0],n[1],n[2]);this.u.push(u[0],u[1]);this.m.push(m);return this.m.length-1}
 tri(a,b,c){this.i.push(a,b,c)}
 quad(a,b,c,d){this.i.push(a,b,c,a,c,d)}
 // скруглённый брус по границам; o.g — направление волокон вдоль оси 'x','y','z'; o.uv — растянуть картинку
 b(m,x0,x1,y0,y1,z0,z1,r=.003,o={}){
  if(x1<x0)[x0,x1]=[x1,x0];if(y1<y0)[y0,y1]=[y1,y0];if(z1<z0)[z0,z1]=[z1,z0];
  if(this.col&&!o.nc)this.col(this.T,[x0,y0,z0],[x1,y1,z1]);
  const lo=[x0,y0,z0],hi=[x1,y1,z1];r=Math.min(r,(x1-x0)*.49,(y1-y0)*.49,(z1-z0)*.49);const ou=o.fx?0:rnd(3),ov=o.fx?0:rnd(3),ids={};
  const g=o.g||'y';
  for(let ax=0;ax<3;ax++)for(let s=0;s<2;s++){const a1=(ax+1)%3,a2=(ax+2)%3,n=[0,0,0];n[ax]=s?1:-1;const q=[];
   for(const[e,f]of[[0,0],[1,0],[1,1],[0,1]]){const p=[0,0,0];p[ax]=s?hi[ax]:lo[ax];p[a1]=e?hi[a1]-r:lo[a1]+r;p[a2]=f?hi[a2]-r:lo[a2]+r;
    let u;if(o.cell!==undefined&&(o.face===undefined||o.face===ax*2+s)){ // ячейка атласа
      let U=(p[ax===0?2:0]-lo[ax===0?2:0])/(hi[ax===0?2:0]-lo[ax===0?2:0]),W=ax===1?1-(p[2]-lo[2])/(hi[2]-lo[2]):(p[1]-lo[1])/(hi[1]-lo[1]);if((ax===0&&s)||(ax===2&&!s))U=1-U;if(ax===1)W=(p[2]-lo[2])/(hi[2]-lo[2]),W=1-W;
      if(o.rot)[U,W]=[W,1-U];u=[(o.cell%8+.01+U*.98)/8,(Math.floor(o.cell/8)+.99-W*.98)/8]}
    else if(o.cell!==undefined)u=[(o.cell%8+.04)/8,(Math.floor(o.cell/8)+.04)/8];
    else if(o.uv){const w=[(p[0]-x0)/(x1-x0),(p[1]-y0)/(y1-y0),(p[2]-z0)/(z1-z0)];u=ax===1?[w[2],w[0]]:ax===0?[w[2],w[1]]:[w[0],w[1]]}
    else{const gi=g==='x'?0:g==='y'?1:2;let ga=gi,ta;if(ax===gi){ga=a1;ta=a2}else ta=3-ax-gi;u=[p[ta]+ou,p[ga]+ov]}
    const id=this.v(p,n,u,m);q.push(id);ids[[ax,ax===0?s:-1,0]]=0;const c=[ax===0?s:(ax===1?f:e),ax===1?s:(ax===2?f:e),ax===2?s:(ax===0?f:e)];ids[ax+''+c.join('')]=id}
   if(s)this.quad(q[0],q[1],q[2],q[3]);else this.quad(q[0],q[3],q[2],q[1])}
  if(r>0)this._bev(ids)}
 _bev(d){const g=(a,x,y,z)=>d[a+''+x+y+z];
  for(let ax=0;ax<3;ax++){const a1=(ax+1)%3,a2=(ax+2)%3;for(let s=0;s<2;s++)for(let t=0;t<2;t++){const c0=[0,0,0],c1=[0,0,0];c0[a1]=c1[a1]=s;c0[a2]=c1[a2]=t;c1[ax]=1;
    const A=g(a1,...c0),B=g(a1,...c1),C=g(a2,...c1),D=g(a2,...c0);if(s===t)this.quad(A,D,C,B);else this.quad(A,B,C,D)}}
  for(let x=0;x<2;x++)for(let y=0;y<2;y++)for(let z=0;z<2;z++){const a=g(0,x,y,z),b=g(1,x,y,z),c=g(2,x,y,z);if((x+y+z)%2)this.tri(a,b,c);else this.tri(a,c,b)}}
 // поверхность f(u,v)->[x,y,z]; o.two — двусторонняя
 grid(m,nu,nv,f,o={}){const base=this.m.length,P=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(f(i/nu,j/nv));
  const su=o.su||1,sv=o.sv||1,W=nu+1;const N=P.map((p,k)=>{const i=k%W,j=(k/W)|0;let l=P[j*W+(i?i-1:o.cu?nu-1:0)],r=P[j*W+(i<nu?i+1:o.cu?1:nu)],d=P[(j?j-1:0)*W+i],t=P[(j<nv?j+1:nv)*W+i];let n=V.cross(V.sub(r,l),V.sub(t,d));if(V.len(n)<1e-9){const q=j?-1:1;const p2=P[(j+q)*W+i],p3=P[(j+q)*W+(i+Math.max(1,nu>>2))%W];n=V.mul(V.cross(V.sub(p2,p),V.sub(p3,p)),-q);if(V.len(n)<1e-12)n=[0,q>0?-1:1,0]}n=V.norm(n);return o.flip?V.mul(n,-1):n});
  for(let s=0;s<(o.two?2:1);s++){const b0=this.m.length;P.forEach((p,k)=>{const i=k%W,j=(k/W)|0;this.v(p,s?V.mul(N[k],-1):N[k],[i/nu*su+(o.ou||0),j/nv*sv+(o.ov||0)],m)});
   for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=b0+j*W+i,b=a+1,c=a+W+1,d=a+W;if(!!o.flip!==!!s)this.quad(a,d,c,b);else this.quad(a,b,c,d)}}
  return base}
 lathe(m,prof,seg=20,o={}){{const q=[prof[0]];for(let i=1;i<prof.length;i++){const a=prof[i-1],b=prof[i],c=prof[i+1];q.push(b);if(c){const d1=Math.atan2(b[1]-a[1],b[0]-a[0]),d2=Math.atan2(c[1]-b[1],c[0]-b[0]);let d=Math.abs(d1-d2);if(d>PI)d=2*PI-d;if(d>.75&&(a[0]!==b[0]||a[1]!==b[1])&&(c[0]!==b[0]||c[1]!==b[1]))q.push(b)}}prof=q}const n=prof.length-1;let L=0;const ls=prof.map((p,i)=>i?L+=Math.hypot(p[0]-prof[i-1][0],p[1]-prof[i-1][1]):0);
  this.grid(m,seg,n,(u,v)=>{const p=prof[Math.round(v*n)],a=-u*2*PI;return[Math.cos(a)*p[0],p[1],Math.sin(a)*p[0]]},{cu:1,su:o.su||2*PI*Math.max(...prof.map(p=>p[0])),sv:o.sv||L,two:o.two,flip:o.flip})}
 cyl(m,x,y0,y1,z,r0,r1=r0,seg=16,bv=.002){const h=y1-y0;bv=Math.min(bv,h*.4,r0*.5,r1*.5);this.at(x,y0,z,0,0,0,1,()=>this.lathe(m,[[0,0],[r0-bv,0],[r0-bv,0],[r0,bv],[r0,bv],[r1,h-bv],[r1,h-bv],[r1-bv,h],[r1-bv,h],[0,h]],seg))}
 cylT(m,a,b,r,seg=10){const d=V.sub(b,a),l=V.len(d),q=qFrom(d);this.st.push(this.T);const t=M4.trs(a,q);this.T=this.T?M4.mul(this.T,t):t;this.cyl(m,0,0,l,0,r,r,seg,Math.min(.002,r*.3));this.pop()}
 tube(m,pts,r,seg=8,smooth=6){let P=pts;if(smooth>1&&pts.length>2){P=[];for(let i=0;i<pts.length-1;i++){const a=pts[Math.max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[Math.min(pts.length-1,i+2)];for(let k=0;k<smooth;k++){const t=k/smooth,t2=t*t,t3=t2*t;P.push([0,1,2].map(q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t2+(3*b[q]-a[q]-3*c[q]+d[q])*t3)))}}P.push(pts[pts.length-1])}
  const n=P.length-1;let up=[0,1,0];const F=P.map((p,i)=>{const t=V.norm(V.sub(P[Math.min(n,i+1)],P[Math.max(0,i-1)]));if(Math.abs(V.dot(t,up))>.95)up=Math.abs(t[0])<.8?[1,0,0]:[0,0,1];const x=V.norm(V.cross(t,up));up=V.norm(V.cross(x,t));return[p,x,up]});
  const R=typeof r==='function'?r:()=>r;this.grid(m,seg,n,(u,v)=>{const k=Math.round(v*n),[p,x,y]=F[k],a=-u*2*PI,q=R(k/n);return V.add(p,V.add(V.mul(x,Math.cos(a)*q),V.mul(y,Math.sin(a)*q)))},{cu:1,su:.1,sv:n*.05})}
 sph(m,x,y,z,rx,ry=rx,rz=rx,seg=18,o={}){this.grid(m,seg,Math.max(6,seg*.6|0),(u,v)=>{const a=-u*2*PI,b=(v-.5)*PI,c=Math.cos(b);return[x+Math.cos(a)*c*rx,y+Math.sin(b)*ry,z+Math.sin(a)*c*rz]},{cu:1,su:2*PI*rx,sv:PI*ry,...o})}
 tor(m,R,r,s1=28,s2=8,a0=0,a1=2*PI){this.grid(m,s2,s1,(u,v)=>{const a=a0+v*(a1-a0),b=u*2*PI,q=R+Math.cos(b)*r;return[Math.cos(a)*q,Math.sin(a)*q,Math.sin(b)*r]},{cu:1,su:.1,sv:R*6})}
 // мягкая подушка: суперэллипсоид
 soft(m,x,y,z,w,h,d,o={}){const e=o.e||.35,sg=o.seg||18,pw=(a,p)=>Math.sign(a)*Math.pow(Math.abs(a),p),wr=o.wr||0;this.grid(m,sg,sg*.7|0,(u,v)=>{const a=-u*2*PI,b=(v-.5)*PI,c=pw(Math.cos(b),o.ev||.6);const px=pw(Math.cos(a),e)*c*w/2,pz=pw(Math.sin(a),e)*c*d/2;const f=wr?Math.sin(px*41+pz*23)*Math.cos(pz*37-px*11)*wr:0;return[x+px,y+pw(Math.sin(b),o.ev||.6)*h/2+f*(v>.3?1:0),z+pz]},{cu:1,su:w*2,sv:h*2+d,ou:rnd(1),ov:rnd(1)})}
 // выдавленный многоугольник в плоскости XY, толщина по Z
 ext(m,pts,z0,z1,o={}){const n=pts.length;let A=0;pts.forEach((p,i)=>{const q=pts[(i+1)%n];A+=p[0]*q[1]-q[0]*p[1]});if(A<0)pts=[...pts].reverse();
  const T=earcut(pts);for(let s=0;s<2;s++){const b=this.m.length;for(const p of pts)this.v([p[0],p[1],s?z1:z0],[0,0,s?1:-1],o.uf?o.uf(p):[p[0],p[1]],m);for(const t of T)s?this.tri(b+t[0],b+t[1],b+t[2]):this.tri(b+t[0],b+t[2],b+t[1])}
  for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];const nn=V.norm([q[1]-p[1],p[0]-q[0],0]);const a=this.v([p[0],p[1],z0],nn,[i*.1,0],m),b=this.v([q[0],q[1],z0],nn,[i*.1+.1,0],m),c=this.v([q[0],q[1],z1],nn,[i*.1+.1,z1-z0],m),d=this.v([p[0],p[1],z1],nn,[i*.1,z1-z0],m);this.quad(a,b,c,d)}}
 bounds(){const a=[9e9,9e9,9e9],b=[-9e9,-9e9,-9e9];for(let i=0;i<this.p.length;i++){const k=i%3,v=this.p[i];if(v<a[k])a[k]=v;if(v>b[k])b[k]=v}return[a,b]}
}
function earcut(P){const I=P.map((_,i)=>i),T=[];const cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);let g=0;while(I.length>3&&g++<900){let ok=false;for(let k=0;k<I.length;k++){const a=I[(k+I.length-1)%I.length],b=I[k],c=I[(k+1)%I.length];if(cr(P[a],P[b],P[c])<=1e-12)continue;if(I.some(j=>j!==a&&j!==b&&j!==c&&cr(P[a],P[b],P[j])>=0&&cr(P[b],P[c],P[j])>=0&&cr(P[c],P[a],P[j])>=0))continue;T.push([a,b,c]);I.splice(k,1);ok=true;break}if(!ok)break}if(I.length===3)T.push(I);return T}
function qFrom(d){d=V.norm(d);if(d[1]>.99999)return[0,0,0,1];if(d[1]<-.99999)return[1,0,0,0];const c=V.cross([0,1,0],d);return Q.norm([c[0],c[1],c[2],1+d[1]])}
