// Готовит сцену для просчёта отражённого света: node tools/export.js → /tmp/scene.bin
global.window=global;const fs=require('fs'),vm=require('vm'),path=require('path');global.toast=()=>{};
const src=f=>fs.readFileSync(path.join(__dirname,'../js',f+'.js'),'utf8');for(const f of['textures','core','world','lib','scene1','scene2'])vm.runInThisContext(src(f),{filename:f});
vm.runInThisContext(src('render').match(/const SUN=.*\n/)[0].replace('const','var'));
vm.runInThisContext(`var out=[];function add(g,M,small){for(let k=0;k<g.i.length;k+=3){const m=MATS[g.m[g.i[k]]];if(m.type===2||m.type===7||m.type===6)continue;const P=[0,1,2].map(q=>{const j=g.i[k+q]*3;const p=[g.p[j],g.p[j+1],g.p[j+2]];return M?M4.pt(M,p):p});const j=g.i[k]*3;let n=[g.n[j],g.n[j+1],g.n[j+2]];if(M)n=M4.dir(M,n);const c=m.type===4||m.type===5?[.02,.02,.02]:m.c;const met=m.metal>.5?.6:1;out.push(...P[0],...P[1],...P[2],...n,c[0]*met,c[1]*met,c[2]*met,m.type===1?1:m.type===3?2:0)}}
for(const e of ENT)if(e.roller){e.v=.18;const bb=e.g.bb;e.g=new Geo();e.dyn(e.g,e);e.g.bb=bb}ST.forEach(g=>add(g));for(const e of ENT){if(e.noCast||e.gone||e.hideV)continue;const b=e.g.bb;const r=Math.hypot(b[1][0]-b[0][0],b[1][1]-b[0][1],b[1][2]-b[0][2]);if(r<.16)continue;let h=e.in;if(h&&h.v<.01)continue;add(e.g,wmat(e))}
var LT=LAMPS.map(l=>[l.g,...l.p,...l.c.map(v=>v*l.I),l.spot?2:1,0]);// тип 0 — точка без профиля, учитывается напрямую
const pt=(g,p,I,dir)=>LT.push([LG[g],...p,I,I,I,0,dir]);
for(let i=0;i<8;i++)pt('led',[9.4+i*.27,1.38,5.5],.055,0);for(let i=0;i<6;i++)pt('led',[9.0,1.38,4.3+i*.2],.055,0);
for(let i=0;i<16;i++)pt('gar',[14.52,2.2+.25*Math.sin(i*2.1),3.2+i*.15],.055,1);for(let i=0;i<14;i++){const a=i*2.4,t=i/14;pt('tree',[12.72+Math.cos(a)*(.58-.45*t),.35+t*1.2,.62+Math.sin(a)*(.58-.45*t)],.04,1)}
pt('lampB',[.5,.68,5.6],.42,0);for(let i=0;i<6;i++)pt('tv',[12.3+i%3*.65,1.0+(i/3|0)*.55,3.12],.32,0);
var rooms=ROOMS.map((r,i)=>{const[a,b,c,d]=r.b,n=[Math.max(3,Math.round((b-a)/.33)+1),7,Math.max(3,Math.round((d-c)/.33)+1)];return{a:[a,0,c],b:[b,H,d],n}});`);
const T=new Float32Array(out),L=new Float32Array(LT.flat()),pr=[];rooms.forEach((r,i)=>{for(let z=0;z<r.n[2];z++)for(let y=0;y<r.n[1];y++)for(let x=0;x<r.n[0];x++){const f=(k,q,N)=>r.a[k]+.1+(r.b[k]-r.a[k]-.2)*q/(N-1);const p=[f(0,x,r.n[0]),f(1,y,r.n[1]),f(2,z,r.n[2])];pr.push(...p,roomAt(p[0],p[2])===i?1:0)}});
const P=new Float32Array(pr),H0=new Float32Array([T.length/16,LT.length,P.length/4,NLG,...SUN]);fs.writeFileSync('/tmp/scene.bin',Buffer.concat([H0,L,P,T].map(a=>Buffer.from(a.buffer))));fs.writeFileSync('/tmp/rooms.json',JSON.stringify(rooms));console.log('tris',T.length/16,'lights',LT.length,'probes',P.length/4);
fs.writeFileSync('/tmp/wins.bin',Buffer.from(new Float32Array(vm.runInThisContext(`WINS.flatMap(w=>[w.ax==='z'?0:1,w.c-w.dir*.12,w.a0+.05,w.a1-.05,w.y0+.05,w.y1-.05,w.dir])`)).buffer));
