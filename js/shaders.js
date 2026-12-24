// Шейдеры: PBR + мягкие тени от ламп + объём отражённого света + локальные отражения + плоские зеркала
'use strict';
const GLSL={};
GLSL.common=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp samplerCube;precision highp sampler2DArray;precision highp sampler3D;precision highp sampler2DShadow;precision highp sampler2DArrayShadow;
#define PI 3.14159265
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 octE(vec3 d){d/=abs(d.x)+abs(d.y)+abs(d.z);vec2 p=d.xz;if(d.y<0.)p=(1.-abs(p.yx))*vec2(p.x<0.?-1.:1.,p.y<0.?-1.:1.);return p*.5+.5;}
vec3 octD(vec2 e){e=e*2.-1.;vec3 v=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y);if(v.y<0.)v.xz=(1.-abs(v.zx))*vec2(v.x<0.?-1.:1.,v.z<0.?-1.:1.);return normalize(v);}
`;
GLSL.vs=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in float aM;
uniform mat4 uVP,uM;uniform float uShell,uFur;out vec3 vW,vN,vL;out vec2 vU;flat out int vM;
void main(){vec3 p=aP;if(uShell>0.){float z=aM-floor(aM+.5),L=.0105*(1.-.62*smoothstep(.145,.19,z));p+=aN*uShell*L;p.y-=uShell*uShell*.3*L;}vec4 w=uM*vec4(p,1.);vW=w.xyz;vL=uFur>0.?vec3(aU,aM-floor(aM+.5)):aP;vN=mat3(uM)*aN;vU=aU;vM=int(aM+.5);gl_Position=uVP*w;}`;
GLSL.depthVS=`layout(location=0)in vec3 aP;layout(location=3)in float aM;uniform mat4 uVP,uM;void main(){gl_Position=uVP*(uM*vec4(aP,1.));}`;
GLSL.depthFS=`void main(){}`;
GLSL.fs=`
in vec3 vW,vN,vL;in vec2 vU;flat in int vM;layout(location=0)out vec4 oC;
uniform sampler2DArray uTex,uEnv,uShD;uniform sampler2DArrayShadow uShC;uniform sampler3D uS0,uS1,uS2;uniform sampler2D uMat,uAO,uMir0,uMir1,uScr,uPano,uRoom;
uniform vec3 uCam;uniform vec2 uRes;uniform vec4 uClip;uniform vec4 uMP[2];uniform int uNM;uniform float uTime,uShell,uHi,uDay,uFlip;uniform int uMode;
uniform int uNL;uniform vec4 uLP[16];uniform vec4 uLC[16];uniform float uLB[16];uniform int uLM[11];
uniform vec4 uGrp[20];uniform vec4 uRA[11],uRB[11];uniform vec3 uVO[11],uVN[11],uVD;uniform vec3 uSunD,uSunC;uniform mat4 uSunM;uniform float uSunL;uniform vec4 uTint;uniform vec4 uXL[4];uniform vec4 uXC[4];
const float N0=.05,F0=9.;
#ifndef TAPS
#define TAPS 8
#endif
vec2 vogel(int i,float n,float r){float a=float(i)*2.39996+r;return sqrt((float(i)+.5)/n)*vec2(cos(a),sin(a));}
float shad(int l,vec3 P,vec3 N,vec3 Lv,float rot){ // Lv: от лампы к точке
 float base=uLB[l];vec3 q=P+N*.014-uLP[l].xyz;vec3 a=abs(q);float z;vec2 uv;float f;
 if(q.y>0.&&a.y>max(a.x,a.z))return 1.;
 if(a.y>=max(a.x,a.z)){z=a.y;uv=vec2(q.x,q.z)/z;f=0.;}else if(a.x>a.z){z=a.x;uv=vec2(q.x>0.?-q.z:q.z,q.y)/z;f=q.x>0.?1.:2.;}else{z=a.z;uv=vec2(q.z>0.?q.x:-q.x,q.y)/z;f=q.z>0.?3.:4.;}
 uv=uv*.4831+.5;float lay=base+f;float bias=.012;float zr=z-bias;float ref=((F0+N0)/(F0-N0)-2.*F0*N0/(F0-N0)/zr)*.5+.5;
 float size=uLP[l].w,pen=size*.09;
 #ifdef PCSS
 float zb=0.,nb=0.;for(int i=0;i<6;i++){vec2 o=vogel(i,6.,rot)*size*.22;float d=texture(uShD,vec3(uv+o,lay)).r;if(d<ref-.0004){float zz=2.*F0*N0/(F0+N0-(d*2.-1.)*(F0-N0));zb+=zz;nb+=1.;}}
 if(nb<.5)return 1.;zb/=nb;pen=clamp(size*(z-zb)/zb/z*.62,.0009,.055);
 #endif
 float s=0.;for(int i=0;i<TAPS;i++)s+=texture(uShC,vec4(uv+vogel(i,float(TAPS),rot)*pen,lay,ref));return s/float(TAPS);}
float D_G(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
float V_S(float nv,float nl,float a){float k=a*.5+.0001;return .25/((nv*(1.-k)+k)*(nl*(1.-k)+k));}
int roomOf(vec3 p){return int(texelFetch(uRoom,ivec2(clamp((p.xz+vec2(.5))*vec2(50.),vec2(0.),vec2(799.,349.))),0).r*255.+.5);}
vec3 gi(int r,vec3 P,vec3 n,out vec3 avg){vec3 f=clamp((P-uRA[r].xyz)/(uRB[r].xyz-uRA[r].xyz),0.,1.);vec3 t=(uVO[r]+.5+f*(uVN[r]-1.))/uVD;vec4 a=texture(uS0,t),b=texture(uS1,t),c=texture(uS2,t);avg=vec3(a.w,b.w,c.w);vec4 q=vec4(n,1.);return max(vec3(dot(a,q),dot(b,q),dot(c,q)),avg*.22)+vec3(.0016,.0018,.0024);}
vec3 envS(int r,vec3 P,vec3 R,float rough){vec3 mn=uRA[r].xyz,mx=uRB[r].xyz,c=(mn+mx)*.5;c.y=1.35;R+=vec3(1e-5);vec3 t=max((mx-P)/R,(mn-P)/R);float k=max(min(min(t.x,t.y),t.z),0.);vec3 d=mix(normalize(P+R*k-c),R,rough*rough*.6);float l=rough*(1.7-.7*rough)*5.;return textureLod(uEnv,vec3(octE(d)*.984+.008,float(r)),l).rgb;}
vec3 pano(vec3 d){float u=atan(d.z,d.x)/(2.*PI)+.5,v=clamp(d.y*.5+.5,0.,1.);vec3 c=textureLod(uPano,vec2(u,.5*(1.-v)),0.).rgb,e=textureLod(uPano,vec2(u,.5+.5*(1.-v)),0.).rgb;return mix(c*c*1.6,e*e*3.6,uDay);}
vec4 san(vec4 c){return (c.r+c.g+c.b<9e4&&c.r+c.g+c.b>-9e4)?min(max(c,vec4(0.)),vec4(200.)):vec4(0.,0.,0.,c.a);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void mainI(){
 if(dot(uClip.xyz,vW)<uClip.w)discard;
 ivec2 k=ivec2(0,vM);vec4 m0=texelFetch(uMat,k,0),m1=texelFetch(uMat,ivec2(1,vM),0),m2=texelFetch(uMat,ivec2(2,vM),0),m3=texelFetch(uMat,ivec2(3,vM),0),m4=texelFetch(uMat,ivec2(4,vM),0);
 int ty=int(m3.y+.5);vec3 V=uCam-vW;float dist=length(V);V/=dist;vec3 Ng=normalize(vN);if(dot(Ng,V)<0.&&(ty==2||ty==3||ty==7))Ng=-Ng;vec3 N=Ng;
 vec3 alb=m0.rgb*uTint.rgb;float rough=m0.a,met=m3.x,alpha=m4.w;
 if(m1.x>=0.){vec2 uv=vU/m1.yz;uv.y=-uv.y;if(m1.y==1.&&m1.z==1.)uv.y=-uv.y;vec2 dx=dFdx(uv),dy=dFdy(uv);vec3 t=texture(uTex,vec3(uv,m1.x)).rgb;alb*=mix(vec3(1.),t*m4.rgb,m3.z);
  if(m1.w>0.&&dist<7.){float e=1.3/1024.;float h0=dot(t,vec3(.33)),hx=dot(texture(uTex,vec3(uv+vec2(e,0.),m1.x)).rgb,vec3(.33))-h0,hy=dot(texture(uTex,vec3(uv+vec2(0.,e),m1.x)).rgb,vec3(.33))-h0;
   float dhx=(hx*dx.x+hy*dx.y)/e,dhy=(hx*dy.x+hy*dy.y)/e;vec3 sx=dFdx(vW),sy=dFdy(vW),r1=cross(sy,N),r2=cross(N,sx);float det=dot(sx,r1);vec3 g=sign(det)*(dhx*r1+dhy*r2)*m1.w*.0022*uFlip;N=normalize(abs(det)*N-g*min(1.,.9*abs(det)/(length(g)+1e-9)));rough=clamp(rough+(h0-dot(1./m4.rgb,vec3(.33)))*-.25,.04,1.);}}
 if(ty==8){vec3 q=vL;float f=sin(q.x*46.+sin(q.z*30.)*1.6)*sin(q.z*24.+q.y*18.),f2=sin(q.x*21.+4.)*sin(q.z*17.+1.+q.y*9.);vec3 c1=vec3(.36,.33,.31),c2=vec3(.09,.08,.085),c3=vec3(.62,.5,.4);alb=mix(c1,c2,smoothstep(.0,.35,f));alb=mix(alb,c3,smoothstep(.35,.75,f2)*.55);alb=mix(alb,vec3(.7,.67,.64),smoothstep(.02,-.05,vN.y*.05+q.y-.13)*step(q.y,.13)*.35);if(uShell>0.){vec3 c=floor(q*900.);float h=h3(c);if(h<.25+uShell*.75)discard;alb*=.55+.6*uShell;alb*=.85+.3*h;}else alb*=.45;}
 if(uTint.a>0.)alb=mix(alb,uTint.rgb,uTint.a);
 #ifdef DBG
 oC=vec4(N*.5+.5,1.);return;
 #endif
 int room=roomOf(vW+Ng*.05);
 vec3 emi=m2.rgb;int gr=int(m2.w);if(gr>=0)emi*=uGrp[gr].rgb*uGrp[gr].a;
 float nv=max(dot(N,V),1e-3);vec3 R=reflect(-V,N);
 if(ty==6){vec3 ex=pano(-V);float fr=.04+.96*pow(1.-nv,5.);vec3 rf=uMode==1?vec3(0.):envS(room,vW,R,.06);oC=vec4(ex*(1.-fr)+rf*(fr+.03),1.);return;}
 if(ty==1){vec3 c=vec3(0.);bool hit=false;vec2 su=gl_FragCoord.xy/uRes;for(int i=0;i<uNM;i++)if(!hit&&abs(dot(uMP[i].xyz,vW)-uMP[i].w)<.01&&dot(uMP[i].xyz,Ng)>.995){c=i==0?texture(uMir0,su).rgb:texture(uMir1,su).rgb;hit=true;}if(!hit)c=envS(room,vW,R,.0);oC=vec4(c*.93+uHi*.02,1.);return;}
 vec3 scr=vec3(0.);if(ty==4){scr=texture(uScr,vec2(vU.x,1.-vU.y)*vec2(1.,.5625)).rgb;scr*=scr*uGrp[15].a*2.4;}if(ty==5){scr=texture(uScr,vec2(vU.x,1.-vU.y)*vec2(1.,.4375)+vec2(0.,.5625)).rgb;scr*=scr*uGrp[19].a*1.6;}
 vec3 F0c=mix(vec3(.04),alb,met),dif=alb*(1.-met);float a=max(rough*rough,.003);float rot=ign(gl_FragCoord.xy)*6.2832;vec3 Lo=vec3(0.),Ls=vec3(0.);
 bool cloth=ty==9||ty==3||ty==8;
 int mask=uLM[room];float tr=ty==3?.55:0.;
 for(int i=0;i<uNL;i++){if((mask>>i&1)==0||uLC[i].w<=0.)continue;vec3 L=uLP[i].xyz-vW;float d2=dot(L,L),d=sqrt(d2);L/=d;float nl=dot(N,L);float cs=L.y;float prof=uLC[i].w>1.5?smoothstep(.2,.85,cs)+.06*smoothstep(-.1,.2,cs):.35*smoothstep(-.35,0.,cs)+.65*max(cs,0.);float I=prof/(d2+.01);if(I<.004||(nl<=0.&&tr==0.))continue;
  float sh=shad(i,vW,Ng,L,rot);if(sh<=0.)continue;vec3 E=uLC[i].rgb*I*sh;float wr=cloth?max((nl+.25)/1.25,0.):max(nl,0.);if(tr>0.)wr=mix(max(nl,0.),abs(nl),tr);Lo+=E*wr/PI;
  if(nl>0.){float sz=uLP[i].w;vec3 c2r=dot(L*d,R)*R-L*d;vec3 cl=L*d+c2r*clamp(sz/max(length(c2r),1e-4),0.,1.);vec3 l2=normalize(cl);vec3 Hh=normalize(l2+V);float nh=max(dot(N,Hh),0.),n2=max(dot(N,l2),0.);float a2=min(1.,a+sz/(2.*d));float D=D_G(nh,a)*(a/a2)*(a/a2);vec3 Fr=F0c+(1.-F0c)*pow(1.-max(dot(Hh,V),0.),5.);Ls+=E*min(D*V_S(nv,n2,a),60.)*Fr*n2;
   if(m3.w>0.){vec3 H2=normalize(l2+V);float dc=D_G(max(dot(Ng,H2),0.),.006)*.2;Ls+=E*min(dc,40.)*.04*m3.w*n2;}}}
 if(uSunL>0.&&(room==7||room==8||room==10)){float nl=dot(N,uSunD);if((nl>0.||tr>0.)&&vW.y<2.5){vec4 sp=uSunM*vec4(vW+Ng*.02,1.);vec3 s=sp.xyz*.5+.5;float v=0.;for(int i=0;i<TAPS;i++)v+=texture(uShC,vec4(s.xy+vogel(i,float(TAPS),rot)*.0011,uSunL,s.z-.0012));v/=float(TAPS);Lo+=uSunC*v*max(nl,abs(nl)*tr)/PI;vec3 Hh=normalize(uSunD+V);Ls+=uSunC*v*D_G(max(dot(N,Hh),0.),max(a,.02))*.04*max(nl,0.)*.25;}}
 for(int i=0;i<4;i++){if(uXC[i].w<=0.||int(uXL[i].w+.5)!=room+1)continue;vec3 L=uXL[i].xyz-vW;float d2=dot(L,L);float I=1./(d2+.02);if(I*uXC[i].w<.02)continue;L*=inversesqrt(d2);Lo+=uXC[i].rgb*uXC[i].w*I*max(dot(N,L),0.)/PI;}
 vec3 avg;vec3 G=gi(room,vW+Ng*.12,N,avg);float ao=uMode==0?texture(uAO,gl_FragCoord.xy/uRes).r:1.;
 vec3 amb=G*mix(vec3(ao),pow(vec3(ao),1.4-alb*.8),.5);vec3 col=dif*(Lo*mix(1.,ao,.35)+amb);
 if(cloth){float rim=pow(1.-nv,3.);col+=sqrt(alb)*rim*(amb*.35+Lo*.12);}
 float so=clamp(pow(nv+ao,exp2(-8.*rough-1.))-1.+ao,0.,1.);vec3 Fe=F0c+(max(vec3(1.-rough),F0c)-F0c)*pow(1.-nv,5.);
 if(uMode!=1){vec3 e=envS(room,vW,R,rough);float lum=dot(e,vec3(.333))+.001,loc=dot(avg,vec3(.333))+.001;float occ=clamp(loc/lum*2.2,.15,1.);vec2 ab=vec2(1.-max(rough-.2,0.)*.45,0.);Ls+=e*Fe*ab.x*so*mix(1.,occ,rough);if(m3.w>0.){float fc=.04+.96*pow(1.-max(dot(Ng,V),0.),5.);col*=1.-fc*m3.w;Ls+=envS(room,vW,reflect(-V,Ng),.05)*fc*m3.w*so;}}else Ls+=avg*Fe*.8;
 col+=Ls+emi+scr;col+=uHi*(vec3(.05,.045,.035)+alb*.12+pow(1.-nv,2.)*vec3(.25,.2,.12));
 if(ty==2){float fr=.04+.96*pow(1.-nv,5.);vec3 e=uMode==1?avg:envS(room,vW,R,rough);oC=vec4(dif*(Lo+amb)*alpha+e*(fr+.02)+Ls*.6,alpha+fr*.6);return;}
 if(ty==7){vec3 n=normalize(N+.06*vec3(sin(vW.x*70.+uTime*5.)+sin(vW.z*50.-uTime*4.),0.,cos(vW.z*66.+uTime*4.4)));float fr=.03+.97*pow(1.-max(dot(n,V),0.),5.);oC=vec4(envS(room,vW,reflect(-V,n),.05)*(fr+.05)+alb*amb*.35,alpha);return;}
 if(ty==3){float al=mix(alpha,1.,pow(1.-abs(dot(normalize(vN),V)),2.)*.8);oC=vec4(col*al,al);return;}
 oC=vec4(col,1.);}
void main(){mainI();oC=san(oC);}`;
GLSL.quad=`out vec2 vU;void main(){vU=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(vU*2.-1.,0.,1.);}`;
GLSL.oct=`in vec2 vU;out vec4 o;uniform samplerCube uC;uniform float uR;void main(){vec3 n=octD((vU-.008)/.984);vec3 s=vec3(0.);float w=0.;vec3 t=normalize(cross(abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0),n)),b=cross(n,t);if(uR<.01){o=vec4(min(textureLod(uC,n,0.).rgb,vec3(30.)),1.);return;}
 float a=uR*uR;for(int i=0;i<40;i++){float x=(float(i)+.5)/40.,p=float(i)*2.39996;float ct=sqrt((1.-x)/(1.+(a*a-1.)*x)),st=sqrt(1.-ct*ct);vec3 h=t*cos(p)*st+b*sin(p)*st+n*ct;vec3 l=reflect(-n,h);float nl=dot(n,l);if(nl>0.){s+=min(textureLod(uC,l,1.+uR*4.).rgb,vec3(20.))*nl;w+=nl;}}o=vec4(s/w,1.);}`;
GLSL.ssao=`in vec2 vU;out float o;uniform sampler2D uD;uniform mat4 uIP;uniform vec2 uPx;uniform float uPr;
vec3 vp(vec2 u){float d=textureLod(uD,u,0.).r;vec4 p=uIP*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}
void main(){vec3 P=vp(vU);if(P.z<-30.){o=1.;return;}vec2 e=uPx;vec3 r=vp(vU+vec2(e.x,0.)),l=vp(vU-vec2(e.x,0.)),t=vp(vU+vec2(0.,e.y)),b=vp(vU-vec2(0.,e.y));vec3 dx=abs(r.z-P.z)<abs(P.z-l.z)?r-P:P-l,dy=abs(t.z-P.z)<abs(P.z-b.z)?t-P:P-b;vec3 N=normalize(cross(dx,dy));
 float rot=ign(gl_FragCoord.xy)*6.2832,occ=0.;float rad=.38;float pr=min(uPr*rad/-P.z,.25);for(int i=0;i<14;i++){float a=float(i)*2.39996+rot,q=(float(i)+.6)/14.;vec2 u=vU+vec2(cos(a),sin(a)*uPx.y/uPx.x)*pr*q*q;vec3 S=vp(u)-P;float d=length(S);float c=dot(S,N)/(d+1e-4)-.08;occ+=max(c,0.)*smoothstep(rad*1.3,0.,d);}
 o=clamp(1.-occ/14.*2.7,0.,1.);}`;
GLSL.blur=`in vec2 vU;out float o;uniform sampler2D uA,uD;uniform vec2 uDir;uniform vec2 uNF;float lz(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}void main(){float z=lz(texture(uD,vU).r),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 u=vU+uDir*float(i);float q=lz(texture(uD,u).r);float k=exp(-float(i*i)*.12)*max(0.,1.-abs(q-z)*14./z);s+=texture(uA,u).r*k;w+=k;}o=s/max(w,1e-4);}`;
GLSL.down=`in vec2 vU;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;uniform float uTh;void main(){vec3 s=vec3(0.);vec4 k=vec4(-1,-1,1,1);vec3 a=texture(uA,vU+uPx*k.xy).rgb,b=texture(uA,vU+uPx*k.zy).rgb,c=texture(uA,vU+uPx*k.xw).rgb,d=texture(uA,vU+uPx*k.zw).rgb;if(uTh>0.){float wa=1./(1.+max(a.r,max(a.g,a.b))),wb=1./(1.+max(b.r,max(b.g,b.b))),wc=1./(1.+max(c.r,max(c.g,c.b))),wd=1./(1.+max(d.r,max(d.g,d.b)));s=(a*wa+b*wb+c*wc+d*wd)/(wa+wb+wc+wd);}else s=(a+b+c+d)*.25;o=vec4(s,1.);}`;
GLSL.up=`in vec2 vU;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;void main(){vec3 s=texture(uA,vU).rgb*4.;s+=(texture(uA,vU+vec2(uPx.x,0.)).rgb+texture(uA,vU-vec2(uPx.x,0.)).rgb+texture(uA,vU+vec2(0.,uPx.y)).rgb+texture(uA,vU-vec2(0.,uPx.y)).rgb)*2.;s+=texture(uA,vU+uPx).rgb+texture(uA,vU-uPx).rgb+texture(uA,vU+vec2(uPx.x,-uPx.y)).rgb+texture(uA,vU+vec2(-uPx.x,uPx.y)).rgb;o=vec4(s/16.,1.);}`;
GLSL.post=`in vec2 vU;out vec4 o;uniform sampler2D uA,uB;uniform float uEx,uT,uBl,uBlink;uniform vec2 uPx;
vec3 agx(vec3 v){const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);v=m*v;v=clamp((log2(max(v,1e-6))+12.47393)/16.5,0.,1.);vec3 x2=v*v,x4=x2*x2;v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;float l=dot(v,vec3(.2126,.7152,.0722));v=pow(max(v,0.),vec3(1.14));v=l+(v-l)*1.14;const mat3 mi=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return clamp(mi*v,0.,1.);}
void main(){vec2 u=vU;vec3 c=texture(uA,u).rgb;vec3 n=(texture(uA,u+vec2(uPx.x,0.)).rgb+texture(uA,u-vec2(uPx.x,0.)).rgb+texture(uA,u+vec2(0.,uPx.y)).rgb+texture(uA,u-vec2(0.,uPx.y)).rgb)*.25;vec3 q=c/(1.+c),w=n/(1.+n);q=clamp(q+(q-w)*.28,0.,.995);c=q/(1.-q);c=mix(c,texture(uB,u).rgb,uBl);vec2 d=u-.5;c*=1.-dot(d,d)*.42;c=agx(c*uEx);c+=(ign(gl_FragCoord.xy+fract(uT)*61.)-.5)*.012;o=vec4(c*uBlink,1.);}`;
GLSL.partVS=`layout(location=0)in vec4 aP;layout(location=1)in vec4 aC;layout(location=2)in vec4 aS;uniform mat4 uVP;uniform vec3 uRt,uUp;out vec2 vQ;out vec4 vC;void main(){vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;vec3 up=aS.w>0.?normalize(aS.xyz+1e-5):uUp;vec3 rt=aS.w>0.?normalize(cross(up,cross(uRt,uUp))):uRt;vQ=q;vC=aC;gl_Position=uVP*vec4(aP.xyz+rt*q.x*aP.w+up*q.y*(aS.w>0.?aS.w:aP.w),1.);}`;
GLSL.partFS=`in vec2 vQ;in vec4 vC;out vec4 o;void main(){float a=smoothstep(1.,.0,length(vQ));o=vec4(vC.rgb*a*vC.a,a*vC.a);}`;
