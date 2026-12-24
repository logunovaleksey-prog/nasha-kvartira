// Описание мира: комнаты, материалы, предметы и помощники для сборки мебели
'use strict';
const H=2.62, DH=2.05, OH=2.12;
// комнаты: границы по планировке ПИК (84 точки чертежа = 1 м)
const ROOMS=[
 {n:'Детская 10,8 м²',b:[0,3.714,0,2.905]},{n:'Спальня 17,2 м²',b:[0,4.86,2.988,5.81]},{n:'Ванная 3,6 м²',b:[3.774,6.095,0,1.83]},
 {n:'Коридор',b:[3.786,6.19,1.893,2.905]},{n:'Прихожая 8,5 м²',b:[6.286,8.488,1.893,5.81]},{n:'Санузел 3,1 м²',b:[6.286,8.488,0,1.83]},
 {n:'Кладовая 2,0 м²',b:[8.679,9.857,0,1.83]},{n:'Детская 13,5 м²',b:[9.917,14.774,0,2.905]},{n:'Кухня-гостиная 17,0 м²',b:[8.679,14.774,2.988,5.81]},
 {n:'Гардеробная',b:[4.9,6.095,2.988,5.81]},{n:'Коридор у кладовой',b:[8.58,10.44,1.893,2.905]}];
function roomAt(x,z){ // порядок важен из-за выступа в детской
 if(z<1.86){if(x<3.75)return 0;if(x<6.19)return 2;if(x<8.58)return 5;if(x<9.887)return 6;return 7}
 if(z<2.946){if(x<3.75)return 0;if(x<6.19)return 3;if(x<8.584)return 4;if(x<10.476)return 10;return 7}
 if(x<4.88)return 1;if(x<6.19)return 9;if(x<8.584)return 4;return 8}
// какие лампы физически могут осветить комнату и какие комнаты видны друг из друга
const RVIS=[[0,3,4,10,7,2,5,8],[1,9,3,2],[2,3,1,0,4],[3,0,4,10,2,1,7,5],[4,3,10,5,8,0,7,2,6],[5,4,3],[6,10,4,8],[7,10,4,3,0,8],[8,10,4,6,7,5],[9,1,3],[10,3,4,7,8,6,0,5]];

const ST=ROOMS.map(()=>new Geo()),COL=[],ENT=[],BYID={};
function addCol(T,a,b,o={}){const c=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],h=[(b[0]-a[0])/2,(b[1]-a[1])/2,(b[2]-a[2])/2];let p=c,x=[1,0,0],y=[0,1,0],z=[0,0,1];
 if(T){p=M4.pt(T,c);const nx=M4.dir(T,x),ny=M4.dir(T,y),nz=M4.dir(T,z),s=V.len(nx);x=V.norm(nx);y=V.norm(ny);z=V.norm(nz);h[0]*=s;h[1]*=V.len(ny);h[2]*=V.len(nz)}
 const C={p,h,x,y,z,...o};COL.push(C);return C}
ST.forEach((g,i)=>{g.room=i;g.col=(T,a,b)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];if(d[0]*d[1]*d[2]>2e-5||(d[0]*d[2]>.004))addCol(T,a,b)}});
const CACHE={};
function geoOf(key,f){if(key&&CACHE[key])return CACHE[key];const g=new Geo();f(g);g.bb=g.bounds();if(key)CACHE[key]=g;return g}
// сущность: всё, что двигается, включается или берётся в руки
function E(o){const e={pos:[0,0,0],q:Q.id(),v:0,t:0,room:0,scale:1,dirty:true,...o};if(e.ry!==undefined)e.q=Q.axis(0,1,0,e.ry);if(e.dyn){e.g=new Geo();e.dyn(e.g,e);e.g.bb=e.g.bounds()}else if(!e.g)e.g=geoOf(e.key,e.geo);
 e.idx=ENT.length;ENT.push(e);if(e.id)BYID[e.id]=e;e.p0=[...e.pos];e.q0=[...e.q];e.par0=e.parent;e.in0=e.in;
 if(e.hinge||e.slide)e.spd=e.spd||(e.slide?2.2:1.9);if(e.v)e.t=e.v;return e}
const item=(name,key,geo,pos,o={})=>E({name,key,geo,pos,item:o.m||.4,...o});
function local(e){let p=e.pos,q=e.q;if(e.hinge){const h=e.hinge,s=e.v*e.v*(3-2*e.v);q=Q.mul(q,Q.axis(h[0]==='x'?1:0,h[0]==='y'?1:0,h[0]==='z'?1:0,h[1]*s))}if(e.slide){const s=e.v*e.v*(3-2*e.v);p=V.add(p,Q.rot(q,V.mul(e.slide,s)))}return[p,q]}
function wmat(e){let[p,q]=local(e),P=e.parent;while(P){const[pp,pq]=local(P);p=V.add(pp,Q.rot(pq,p));q=Q.mul(pq,q);P=P.parent}e.wp=p;e.wq=q;e.M=M4.trs(p,q,e.scale);return e.M}
// мебельный модуль: локально x — ширина, фасад смотрит в +z (z=0), глубина уходит в −z
function unit(room,x,z,ry,f,y=0){const S=ST[room];const q=Q.axis(0,1,0,ry),W=(a,b,c)=>V.add([x,y,z],Q.rot(q,[a,b,c]));
 const u={S,q,W,b:(m,...a)=>S.at(x,y,z,0,ry,0,1,g=>g.b(m,...a)),g:f2=>S.at(x,y,z,0,ry,0,1,f2),
  carc(m,x0,x1,y0,y1,d,o={}){const t=.016;u.b(m,x0,x0+t,y0,y1,-d,-.002,.001);u.b(m,x1-t,x1,y0,y1,-d,-.002,.001);u.b(m,x0+t,x1-t,y0,y0+t,-d,-.002,.001,{g:'x'});u.b(m,x0+t,x1-t,y1-t,y1,-d,-.002,.001,{g:'x'});u.b(m,x0+t,x1-t,y0+t,y1-t,-d,-d+.006,.001);for(const s of o.sh||[])u.b(m,x0+t,x1-t,s-.008,s+.008,-d+.006,-.02,.001,{g:'x'})},
  door(name,x0,x1,y0,y1,m,o={}){const w=x1-x0-.003,h=y1-y0-.003,t=o.t||.018,R=o.h==='R',up=o.h==='U';const e=E({name,room,g:null,geo:g=>{const a=R?-w:0;if(up)g.b(m,0,w,-h,0,0,t,.0015);else g.b(m,a,a+w,0,h,0,t,.0015);if(o.hd!==0){const hx=R?-w+.045:w-.045,l=o.hl||.16,hy=o.hy??(up?-h+.03:o.low?h-l-.05:.05);if(up)hdl(g,w/2-.06,hy,t,.12,1);else hdl(g,hx,hy,t,l)}o.ex&&o.ex(g,w,h,t)},
    pos:W(up?x0+.0015:R?x1-.0015:x0+.0015,up?y1-.0015:y0+.0015,.001),q,hinge:up?['x',-1.5]:['y',(R?1:-1)*(o.a||1.75)],snd:'cab',...o.e});e.box=[W((x0+x1)/2,(y0+y1)/2,-.2)];return e},
  drawer(name,x0,x1,y0,y1,d,m,o={}){const w=x1-x0-.003,h=y1-y0-.003,bh=Math.min(h-.03,o.bh||.16);return E({name,room,geo:g=>{g.b(m,0,w,0,h,0,.018,.0015);if(o.hd!==0)hdl(g,w/2-(o.hw||.08),h-.05,.018,(o.hw||.08)*2,1);if(o.wire){for(const y of[.03,h*.55]){for(const zz of[-.01,-d*.5,-d+.02])g.cylT(MI.steel,[.012,y,zz],[w-.012,y,zz],.0025,6);for(const q of[.012,w-.012])for(const k of[0,.06])g.cylT(MI.steel,[q,y+k,0],[q,y+k,-d+.02],.0022,6);for(let i=1;i<9;i++)g.cylT(MI.steel,[.012,y,-d*i/9],[w-.012,y,-d*i/9],.0015,5)}}else{const b=o.bm??MI.greyPl;g.b(b,.014,.024,.012,.012+bh,-d+.02,0);g.b(b,w-.024,w-.014,.012,.012+bh,-d+.02,0);g.b(b,.024,w-.024,.012,.022,-d+.02,0);g.b(b,.024,w-.024,.012,.012+bh,-d+.01,-d+.022)}o.ex&&o.ex(g,w,h)},pos:W(x0+.0015,y0+.0015,.001),q,slide:[0,0,o.sl||d*.8],snd:'drawer',...o.e})},
  put(e){e.room=room;return e},
  it(name,key,geo,lx,ly,lz,o={}){return item(name,key,geo,W(lx,ly,lz),{room,q:Q.mul(q,Q.axis(0,1,0,o.ry||0)),...o,ry:undefined})}};
 f(u);return u}
function hdl(g,x,y,z,l,horiz){const m=MI.steelB;if(horiz){g.b(m,x,x+l,y-.006,y+.006,z+.022,z+.03,.002);g.b(m,x,x+.008,y-.006,y+.006,z,z+.024,.001);g.b(m,x+l-.008,x+l,y-.006,y+.006,z,z+.024,.001)}else{g.b(m,x-.006,x+.006,y,y+l,z+.022,z+.03,.002);g.b(m,x-.006,x+.006,y,y+.008,z,z+.024,.001);g.b(m,x-.006,x+.006,y+l-.008,y+l,z,z+.024,.001)}}

// ---------- библиотека материалов ----------
mat('white',{c:'#f1f1ee',r:.5});mat('wall',{c:'#e9e8e4',t:'paint',r:.85,b:.5,a:0});mat('wallCream',{c:'#ece0d2',t:'paint',r:.85,b:.45,a:0});mat('wallGreen',{c:'#97a086',t:'paint',r:.8,b:.4,a:0});
mat('ceil',{c:'#dddcd9',r:.42,k:.15});mat('lam',{t:'lam',r:.42,b:.35});mat('oak',{t:'oak',c:'#bd9468',r:.5,b:.35});mat('beech',{t:'beech',c:'#cbab84',r:.45,b:.2});mat('pale',{t:'pale',c:'#cdbfb2',r:.5,b:.5});
mat('tile',{t:'tile',c:'#c4bfb8',r:.38,b:.6});mat('tileG',{t:'tile',c:'#a3a09c',r:.42,b:.6});mat('wtile',{t:'wtile',c:'#e9e9e7',r:.12,b:.4});mat('marble',{t:'marble',r:.4,b:.15,s:1});
mat('carpet',{t:'carpet',c:'#b9ae9f',r:.95,b:1.4,y:9});mat('rug',{t:'rug',c:'#77777a',r:.95,b:2,y:9});mat('pine',{t:'pine',c:'#c09a6c',r:.5,b:.25});mat('pineL',{t:'beech',c:'#dcb583',r:.45,b:.3});mat('birch',{t:'beech',c:'#d3a467',r:.4,b:.2});
mat('table',{t:'table',r:.16,b:.12,k:.5});mat('tableE',{c:'#5b3c22',t:'oak',r:.35,b:.5});
mat('suede',{t:'suede',c:'#6f5d55',r:.9,b:.35,y:9});mat('suedeL',{t:'suede',c:'#8c7a6c',r:.9,b:.35,y:9});mat('velvetP',{t:'suede',c:'#c39aa6',r:.8,b:.3,y:9});mat('linenG',{t:'suede',c:'#a7a08f',r:.85,b:.3,y:9});mat('linenP',{t:'weave',c:'#b5a09a',r:.9,b:.9,y:9});
const cloth=(n,c,t='weave',b=.8)=>mat(n,{t,c,r:.92,b,y:9});
cloth('cWhite','#e6e3dc');cloth('cBlack','#1c1c20');cloth('cNavy','#20283f');cloth('cGrey','#7d8288');cloth('cRed','#a01f2a');cloth('cPink','#d38a9c');cloth('cGreen','#1f6b5a');cloth('cBrown','#5a4334');cloth('cBeige','#c2ab8c');cloth('cBlue','#2f5aa8');cloth('cMint','#7fd0bb');cloth('cYel','#e2cf4f','terry',1.2);cloth('cPurp','#5b3aa0');cloth('cLime','#a8b52a');cloth('cWine','#8d1c44');
cloth('tGrey','#c5c8c2','terry',1.4);cloth('tLil','#8b6bab','terry',1.4);cloth('tPink','#e0a5ab','terry',1.4);cloth('tBlue','#9dbcd0','terry',1.4);cloth('tCream','#e7dcb4','terry',1.4);cloth('tRed','#b52a35','terry',1.4);cloth('kRed','#a8242c','knit',1.4);cloth('kWhite','#e8e4da','knit',1.4);cloth('kPlum','#3f2338','knit',1.6);
cloth('throwW','#ece5d2','terry',.8);mat('bedB',{t:'bedB',r:.92,b:.25,y:9});mat('bedG',{t:'bedG',r:.92,b:.1,y:9});mat('sheet',{t:'weave',c:'#e8e6e4',r:.93,b:.4,y:9});mat('sheetG',{t:'weave',c:'#6f7590',r:.93,b:.4,y:9});
mat('floral',{t:'floral',r:.92,y:9});mat('curtG',{t:'weave',c:'#8d8a8c',r:.9,b:.6,y:9});mat('curtTaupe',{t:'weave',c:'#b3a69e',r:.9,b:.5,y:9});mat('sheer',{t:'weave',c:'#eeeeee',r:.9,y:3,o:.55});mat('sheerB',{t:'weave',c:'#7f93b4',r:.9,y:3,o:.6});mat('showerC',{t:'marble',c:'#e6dacd',r:.5,s:1.6,b:.1,a:.45});
mat('croch',{t:'croch',r:.95,b:1.6,y:9});mat('tri',{t:'tri',r:.9,b:.2,y:9});mat('plaid',{t:'plaid',r:.95,b:.9,y:9});mat('cob',{t:'cob',r:.95,b:1.2});mat('pellet',{t:'cob',c:'#8f9a62',r:.95,b:1.2,s:1.4});mat('leatherT',{t:'leather',c:'#7f6a52',r:.42,b:.6});mat('leatherB',{t:'leather',c:'#1d1714',r:.35,b:.5});mat('leatherBr',{t:'leather',c:'#5d321b',r:.4,b:.6});
mat('steel',{c:[.62,.62,.62],r:.22,m:1});mat('steelB',{c:[.5,.5,.5],r:.38,m:1});mat('chrome',{c:[.8,.8,.82],r:.06,m:1});mat('alu',{c:[.55,.56,.57],r:.42,m:1});mat('silverF',{c:[.82,.82,.84],r:.1,m:1});mat('gold',{c:[.85,.6,.2],r:.2,m:1});mat('blackM',{c:'#17171a',r:.45,m:.3});mat('zinc',{t:'conc',c:'#8f9497',r:.45,m:.6});
mat('black',{c:'#141416',r:.35});mat('blackG',{c:'#08080a',r:.06,k:1});mat('blackR',{c:'#17171a',r:.8});mat('greyPl',{c:'#83868b',r:.5});mat('greyF',{t:'conc',c:'#a9a9a8',r:.55,b:.3});mat('greyBl',{c:'#7d8f92',r:.45});mat('stripe',{c:'#d9d9d2',r:.5,t:'terry',b:.6});
mat('ceram',{c:'#f3f3f1',r:.08,k:.6});mat('enamel',{c:'#f2f2f0',r:.14,k:.5});mat('lacq',{c:'#eceef0',r:.35});mat('counter',{c:'#ecebe7',r:.3});mat('splash',{c:'#e6e4da',r:.3});mat('plW',{c:'#ececec',r:.3});
for(const[n,c]of[['pRed','#c4262b'],['pOr','#ea6a1c'],['pYel','#e9c32c'],['pGr','#3f9c46'],['pBl','#2a62c4'],['pCy','#46aec2'],['pPink','#de5f97'],['pLil','#8f83c9'],['pNavy','#1f2c58'],['pBrown','#5b3a26'],['pLime','#8fd23a'],['pMint','#9fd8cc'],['pCream','#efe3b4'],['pDust','#c79aa3']])mat(n,{c,r:.35});
mat('mirror',{c:[.95,.96,.95],r:.02,m:1,y:1});mat('glass',{c:[.9,.96,.95],r:.03,y:2,o:.12});mat('glassT',{c:'#3aa6a8',r:.03,y:2,o:.4});mat('glassG',{c:'#2f4a22',r:.05,y:2,o:.75});mat('glassA',{c:'#b4752a',r:.05,y:2,o:.6});mat('frost',{c:'#dfe4e6',r:.35,y:2,o:.45});mat('oil',{c:'#e2a92c',r:.1,y:2,o:.65});mat('coffee',{c:'#1b0d06',r:.05});mat('water',{c:'#9fc4cc',r:.03,y:7,o:.35});
mat('pane',{c:[1,1,1],r:.03,y:6});mat('pvc',{c:'#f0f1f2',r:.25});mat('blindG',{t:'weave',c:'#5b5f68',r:.9,b:.5});mat('blindW',{t:'weave',c:'#e7e4dc',r:.9,b:.5});mat('blindB',{t:'weave',c:'#4b6076',r:.9,b:.5});
mat('atlas',{t:'atlas',r:.45});mat('paper',{c:'#f0efe9',r:.9});mat('card',{t:'conc',c:'#b08a5c',r:.9,b:.3});mat('cork',{t:'cob',c:'#b88a55',r:.9});mat('leaf',{c:'#3b6b2c',r:.45});mat('leafL',{c:'#8fae5a',r:.45});mat('fir',{c:'#17402a',r:.7});mat('soil',{t:'cob',c:'#3a281c',r:.95,b:1});mat('fry',{t:'fry',r:.6,b:.6});mat('batter',{c:'#e9cf9a',r:.4});mat('orange',{t:'leather',c:'#e8791a',r:.42,b:.4});mat('plaster',{c:'#ebe9e4',r:.85});
mat('tv',{c:[.015,.015,.02],r:.22,k:.6,y:4});mat('pc',{c:[.03,.03,.035],r:.3,y:5});mat('stoveI',{c:'#0a0a0c',r:.08,k:1,y:10});
// светящиеся части: g — номер группы света
const LG={hall:0,corL:1,b1:2,b2:3,pan:4,girl:5,bed:6,clo:7,boy:8,liv:9,kit:10,led:11,gar:12,tree:13,lampB:14,tv:15,sky:16,sun:17,corR:18,misc:19};
const NLG=20,glow=(n,g,e,ei,c='#ffffff')=>mat(n,{c,r:.4,e,ei,g:LG[g]});
glow('eHall','hall','#ffe9cc',16);glow('eCorL','corL','#fff2e0',16);glow('eCorR','corR','#fff2e0',16);glow('eB1','b1','#fbfdff',7);glow('eB2','b2','#fbfdff',7);glow('ePan','pan','#fff4e2',14);glow('eGirl','girl','#eef6ff',11);glow('eBed','bed','#f2f7ff',11);glow('eClo','clo','#ffd49a',14);glow('eBoy','boy','#eef4ff',11);glow('eLiv','liv','#fdffe8',11);glow('eKit','kit','#f2fbf2',14);glow('eLed','led','#ffd88a',9);glow('eGar','gar','#2f3cff',14,'#8888ff');glow('eTreeW','tree','#ffc25e',12);glow('eTreeR','tree','#ff3b2a',9);glow('eTreeG','tree','#35ff63',7);glow('eTreeB','tree','#3b7bff',10);glow('eLampB','lampB','#ffb84a',5,'#e8b13a');glow('eMirr','b2','#ffe2ae',10);
mat('eClock',{c:'#050505',e:'#35ff52',ei:3});mat('eRed',{c:'#200',e:'#ff2a1c',ei:3});mat('eBlue',{c:'#002',e:'#3b8cff',ei:3});mat('eHob',{c:'#200',e:'#ff2210',ei:2.5,g:LG.misc});
mat('fur',{c:'#8d8680',r:.95,y:8});mat('furRat',{c:'#1f1b1a',r:.8,y:9});mat('ratW',{c:'#e6e1d8',r:.85,y:9});mat('ratP',{c:'#d8a19a',r:.6});mat('eye',{c:'#0b0b0d',r:.05,k:1});mat('eyeG',{c:'#9aa24a',r:.05,k:1});
mat('skin',{c:'#c99a80',r:.55});mat('skinB',{c:'#ba9079',r:.62});mat('lip',{c:'#ad7567',r:.45});mat('lipD',{c:'#5e352e',r:.6});mat('eyeW',{c:'#b9b3ae',r:.15});mat('hair',{t:'rug',c:'#5b544d',r:.85,b:.8,s:.25});mat('shirt',{c:'#8f959e',r:.92,y:9});mat('shorts',{t:'weave',c:'#1f5fb0',r:.92,b:.5,y:9});mat('sock',{t:'weave',c:'#e6e3e6',r:.92,b:.5,y:9});
