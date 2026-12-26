// Świat: siatka kolizji, mapa światła latarni, budynki, ulice, drzewa, deszcz.
import { zabytki, obrysRatusza, drzwiRatusza } from './zabytki.js';
import { obrysDworca, drzwiDworca, drzwiBanku, drzwiKomendy } from './gmachy.js';
import * as THREE from 'three';
export const X0 = -1150,
  Z0 = -840,
  GW = 2640,
  GH = 1680;
export const jezdnia = new Uint8Array(GW * GH); // 1 = asfalt, 2 = bruk, 0 = poza jezdnią
export const solid = new Uint8Array(GW * GH); // 0 = wolne, inaczej wysokość w metrach
export let leafMat = null;
export let light = null; // jasność latarni 0..255 na metr
export const U = {
  // wspólne uniformy
  uLM: { value: null },
  uLamp: { value: 1 },
  uTime: { value: 0 },
  uWin: { value: 0.2 },
  uRef: { value: null },
  uRM: { value: new THREE.Matrix4() },
  uRefOn: { value: 1 },
  uDay: { value: 0 },
  uSnow: { value: 0 },
  uHi: { value: 1 },
  uAO: { value: null },
  uFall: { value: 1 }
};
export const idx = (x, z) => {
  const i = (x - X0) | 0,
    j = (z - Z0) | 0;
  return i < 0 || j < 0 || i >= GW || j >= GH ? -1 : j * GW + i;
};
export const solidAt = (x, z) => {
  const k = idx(x, z);
  return k < 0 ? 99 : solid[k];
};
export const lightAt = (x, z) => {
  const k = idx(x, z);
  return k < 0 || !light ? 0 : light[k] / 255;
};
export function free(x, z, r = 0.35) {
  return !solidAt(x - r, z - r) && !solidAt(x + r, z - r) && !solidAt(x - r, z + r) && !solidAt(x + r, z + r);
}
export function los(x0, z0, x1, z1, h = 1.6) {
  const d = Math.hypot(x1 - x0, z1 - z0),
    n = Math.ceil(d / 0.7);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (solidAt(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t) > h) return false;
  }
  return true;
}
export function nearFree(x, z, r = 0.6) {
  for (let R = 0; R < 40; R += 0.8)
    for (let a = 0; a < 16; a++) {
      const px = x + Math.cos(a * 0.3927) * R,
        pz = z + Math.sin(a * 0.3927) * R;
      if (free(px, pz, r)) return [px, pz];
    }
  return [x, z];
}
export function rng(s) {
  return () => ((s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0) >>> 0) / 4294967296;
}
const R = rng(1962);

/* ---------- materiały ---------- */
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.3+vn(p*4.1+3.)*.2;}`;
export function lit(mat, opt = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWP;${opt.attr ? 'attribute vec4 aW;attribute float aS;varying vec4 vA;varying float vS;' : ''}`
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
{vec4 q=vec4(transformed,1.);
#ifdef USE_INSTANCING
q=instanceMatrix*q;
#endif
vWP=(modelMatrix*q).xyz;}${opt.attr ? 'vA=aW;vS=aS;' : ''}`
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWP;uniform sampler2D uLM;uniform float uLamp,uTime,uWin,uDay,uRefOn,uSnow,uHi;uniform sampler2D uAO;uniform sampler2D uRef;uniform mat4 uRM;
${opt.attr ? 'varying vec4 vA;varying float vS;' : ''}vec3 gEmi=vec3(0.);float gWet=0.,gPud=0.,gHt=0.;${NOISE}`
      )
      .replace('#include <color_fragment>', `#include <color_fragment>\n${opt.color || ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${opt.rough || ''}`)
      /* wypukłość z wysokości gHt (metry), tylko na najwyższej grafice */
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>\n${opt.attr ? 'if(uHi>.5){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);normal=normalize(max(abs(det),1e-9)*normal-sign(det)*(dFdx(gHt)*r1+dFdy(gHt)*r2));}' : ''}`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
{vec3 wn=inverseTransformDirection(normal,viewMatrix);
${opt.snow ? 'if(uSnow>.01){float sq=smoothstep(.25,.75,inverseTransformDirection(nonPerturbedNormal,viewMatrix).y)*uSnow*(.72+.4*fbm(vWP.xz*.45));' + (opt.key === 'gnd' ? 'sq*=int(vS+.5)==4?.35:int(vS+.5)==0?1.:.55+.45*smoothstep(.35,.6,fbm(vWP.xz*.3+3.));gPud*=1.-min(1.,sq);gWet*=1.-.7*min(1.,sq);' : '') + 'sq=min(sq,.94);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.55,.63)*(.9+.14*vn(vWP.xz*5.)),sq);}' : ''}
vec2 lu=(vWP.xz+wn.xz*1.6-vec2(${X0}.,${Z0}.))/vec2(${GW}.,${GH}.);
vec3 L=texture2D(uLM,lu).rgb;
totalEmissiveRadiance+=diffuseColor.rgb*L*uLamp*${opt.k || '2.1'}*exp(-max(0.,vWP.y-4.)*.24)*(.72+.28*wn.y)+gEmi;}
${opt.emi || ''}`
      );
  };
  mat.customProgramCacheKey = () => opt.key || 'lit';
  return mat;
}
const FACADE = `
float W=max(vA.y,.1),H=vA.z,sd=floor(vA.w*8.+.5)/8.,u=vA.x,y=vWP.y;int st=int(vS+.5);
float aa=max(fwidth(u),fwidth(y))*.8+.004;
#define BX(px,py,hx,hy) (smoothstep(hx+aa,hx-aa,abs(px))*smoothstep(hy+aa,hy-aa,abs(py)))
#define BV(px,py,hx,hy) smoothstep(.03+aa*2.5,0.,max(abs(px)-(hx),abs(py)-(hy)))
float fade=smoothstep(.5,.05,aa);
if(st==15){/* deski od spodu: odbite światło dnia */diffuseColor.rgb*=.75+.4*vn(vWP.xz*vec2(5.,5.));gEmi+=diffuseColor.rgb*uDay*.13;}
else if(st>=13){/* szyba: vA.x i vA.y to losy okna; 14 = klosz lampy */bool on=st==14||vA.x<uWin*.9;float q=vn(vec2(vWP.x+vWP.z,vWP.y)*3.),up=vn(vec2((vWP.x+vWP.z)*.7,vWP.y*.45));vec3 wc=vA.y<.75?vec3(1.,.66,.32):vec3(1.,.82,.55);diffuseColor.rgb*=.6;gEmi+=mix(vec3(.012,.015,.018),vec3(.075,.09,.105),smoothstep(.35,.75,up))*uDay+vec3(.008,.011,.017);if(on)gEmi+=wc*(st==14?2.2:.3+.3*q)*(1.-uDay*.85);gWet=.9;}
else if(st==9){float r=fract(y*2.6+vA.y*2.6);diffuseColor.rgb*=.72+.36*vn(vWP.xz*2.)+(.25*smoothstep(0.,.5,r)-.12)*fade;gWet=.5;
 if(uHi>.5){float tx=u*4.6+.5*mod(floor(y*2.6+vA.y*2.6),2.),tf=fract(tx)-.5;gHt=(.03*(1.-r)+.022*sqrt(max(0.,1.-tf*tf*3.6)))*fade;diffuseColor.rgb*=mix(1.,.72+.5*h21(vec2(floor(tx),floor(y*2.6+vA.y*2.6))),fade);diffuseColor.rgb*=1.-.35*smoothstep(.62,.8,fbm(vWP.xz*.8+y));}}
else{
 float dirt=fbm(vec2(u*.35+sd*9.,y*.3));diffuseColor.rgb*=.62+.62*dirt;
 diffuseColor.rgb*=mix(.55,1.,smoothstep(0.,1.6,y));
 float run=vn(vec2(u*3.+sd*5.,y*.2));diffuseColor.rgb*=.86+.2*run;
 /* baza wnęki okiennej: styczna ściany i kierunek patrzenia */
 vec3 fN=normalize(cross(dFdx(vWP),dFdy(vWP))+vec3(0.,1e-12,0.)),fV=vWP-cameraPosition;if(dot(fN,fV)>0.)fN=-fN;vec3 fT=normalize(cross(vec3(0.,1.,0.),fN)+1e-5);fT*=dFdx(u)*dot(dFdx(vWP),fT)+dFdy(u)*dot(dFdy(vWP),fT)<0.?-1.:1.;
 vec2 sk=vec2(dot(fV,fT),fV.y)/max(.12*length(fV),-dot(fV,fN));float hi=uHi*smoothstep(.09,.03,aa);
 if(uHi>.5){gHt=(fbm(vec2(u*3.,y*3.)+sd*7.)*.022+vn(vec2(u,y)*26.)*.0035*smoothstep(.03,.008,aa))*smoothstep(.12,.03,aa);diffuseColor.rgb*=.9+.2*vn(vec2(u*17.,y*17.)+sd);diffuseColor.rgb*=1.-.42*smoothstep(1.1,0.,H-y)*step(3.,H);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.68,.6),smoothstep(.9,.1,y)*smoothstep(.35,.7,dirt)*.8);}
 bool brick=st==2||st==3||st==4||st==8;float peel=smoothstep(.66,.7,fbm(vec2(u*.5+sd*31.,y*.5+sd)));
 if(brick||(st!=1&&st!=7&&peel>0.)){vec2 b=vec2(u*4.,y*12.);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float m=step(.08,f.x)*step(.16,f.y);
  float bt=.75+.4*h21(floor(b)+sd);vec3 bc=(brick?diffuseColor.rgb:vec3(.2,.085,.06))*bt;bc=mix(vec3(.13,.12,.11),bc,mix(1.,m,smoothstep(uHi>.5?.045:.12,uHi>.5?.012:.02,aa)));diffuseColor.rgb=mix(diffuseColor.rgb,bc,brick?1.:peel);
  if(uHi>.5){float bh=smoothstep(.04,.14,f.x)*smoothstep(.96,.9,f.x)*smoothstep(.08,.24,f.y)*(.8+.4*h21(floor(b)+3.))*smoothstep(.028,.009,aa);gHt=mix(gHt,.009*bh-(brick?0.:.035),brick?1.:peel);if(!brick){float ed=smoothstep(.0,.35,peel)*smoothstep(1.,.55,peel);diffuseColor.rgb*=1.-.4*ed;}}}
 float bw=2.7,ww=.52,y0=.95,y1=2.5,fh=3.1;
 /* odmiany kamienic: 1 boniowany parter, 2 naczółki nad oknami, 3 boniowane narożniki */ float od=st==0?mod(floor(sd),4.):0.;if(od>.5&&od<1.5&&y<3.02){float jo=smoothstep(.43,.48,abs(fract(y*2.3)-.5))*step(.35,y)+.7*smoothstep(.475,.49,abs(fract(u*.9+.5*mod(floor(y*2.3),2.))-.5))*fade;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.08,1.,.88)*1.1,.6*(1.-peel));diffuseColor.rgb*=1.-.42*min(1.,jo)*fade*(1.-peel);if(uHi>.5)gHt-=.02*min(1.,jo)*fade*(1.-peel);}
 if(od>2.5&&y<H-.35){float kr=min(u,W-u),dl=mix(.42,.62,step(.5,fract(y*1.05))),q=step(kr,dl)*step(3.,W),jo=smoothstep(.45,.485,abs(fract(y*2.1)-.5))*q;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35+.025,q*(1.-peel));diffuseColor.rgb*=1.-.45*jo*fade;if(uHi>.5)gHt+=.026*q*(1.-jo)*(1.-peel)*fade;}
 if(st==1){bw=3.1;ww=.95;y0=1.;y1=2.45;} if(st==2){bw=3.6;ww=1.2;y0=1.2;y1=2.7;} if(st==4){bw=2.2;ww=.36;y0=1.5;y1=2.35;} if(st==6){bw=2.9;ww=.55;} if(st==10){bw=3.1;ww=.56;y0=1.55;y1=3.45;fh=4.35;}
 if(st==11){bw=3.3;ww=.5;y0=1.35;y1=3.35;fh=4.25;if(y<4.2){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.265,.22)*(.62+.62*dirt)*(.86+.2*run),.92*(1.-peel));diffuseColor.rgb*=1.-.32*smoothstep(.42,.48,abs(fract(y*1.7)-.5))*fade;}}
 if(st==10||st==11||st==12){float za=vn(vec2(u*2.2+sd*3.,y*.12));diffuseColor.rgb*=1.-.34*smoothstep(.45,.85,za)*smoothstep(7.,0.,H-y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*.8,.35*smoothstep(.4,.75,fbm(vec2(u*.22,y*.5)+sd*3.)));}
 if(st==3||st==5){bw=4.6;ww=.62;y0=2.6;y1=st==3?8.6:7.2;fh=40.;}
 if(st!=7&&st!=8&&st!=12&&W>1.9&&H>2.6){
  float nb=max(1.,floor(W/bw)),w=W/nb,cx=u/w,bay=floor(cx),fx=(fract(cx)-.5)*w,fl=floor(y/fh),fy=y-fl*fh;
  bool ok=fl*fh+y1+.15<H;float r1=h21(vec2(bay+sd*17.,fl+3.)),r2=h21(vec2(bay+sd*7.,41.));
  if(st==11&&y>4.6&&y<H-.7&&fl*fh+y1+.15<H){float gy=min(abs(fy-y0+.3),abs(fy-y1-.3)),poza=step(fy,y0-.22)+step(y1+.22,fy),b1=smoothstep(ww+.24+aa,ww+.24-aa,abs(fx)),b2=smoothstep(ww+.08+aa,ww+.08-aa,abs(fx));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.41,.35)*(.6+.6*dirt),b1*.85*(1.-peel*.8));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.15,.115)*(.6+.7*dirt),b2*min(1.,poza)*smoothstep(.02,.06+aa,gy)*(1.-peel));}
  if(st==10&&y<.95)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02),BX(fx,y-.5,.42,.24));
  float yc=(y0+y1)*.5,hh=(y1-y0)*.5;float inw;
  if(st==3||st==5){float ty=fy-(y1-1.);inw=BX(fx,fy-yc,ww,hh);float ar=st==3?ww*(1.-pow(clamp(ty,0.,1.),1.6)):sqrt(max(0.,ww*ww-pow(max(0.,ty-(1.-ww)),2.)));if(ty>0.)inw*=smoothstep(ar+aa,ar-aa,abs(fx));}
  else inw=BX(fx,fy-yc,ww,hh);
  float sfx=fx,sfy=fy,op=inw,jam=0.;if(hi>0.&&st!=3&&st!=5){float dp=.17*hi;fx+=sk.x*dp;fy+=sk.y*dp;inw=BX(fx,fy-yc,ww,hh)*op;jam=op-inw;}
  bool dr=(st==0||st==6)&&fl<.5&&r2<(st==0?.26:.2);
  if(ok&&dr){fx=sfx;fy=sfy;float d=BX(fx,fy-1.15,.58,1.15);float fr=BX(fx,fy-1.2,.74,1.3);if(uHi>.5){vec2 pn=abs(vec2(abs(fx)-.29,mod(fy-.15,.72)-.36));float pl=smoothstep(.03,.0,max(pn.x-.17,pn.y-.26));gHt=mix(gHt,.014*pl,BV(fx,fy-1.2,.7,1.26));jam=0.;}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.27,.23),fr*.6);vec3 dc=mix(vec3(.09,.05,.03),vec3(.05,.08,.06),step(.5,r1));dc*=.7+.5*step(.06,abs(fx));if(uHi>.5){dc*=.75+.5*vn(vec2(fx*40.,fy*3.));dc=mix(dc,vec3(.4,.3,.12),BX(fx-.09,fy-1.05,.018,.05));dc*=.55+.45*smoothstep(2.3,1.9,fy);}diffuseColor.rgb=mix(diffuseColor.rgb,dc,d);}
  else if(ok){
   float fr=BX(sfx,sfy-yc,ww+.13,hh+.13);if(st!=2&&st!=4)diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5+.03,(fr-op)*.8);
   float sill=BX(sfx,sfy-y0+.13,ww+.2,.05);if(uHi>.5){{float kr=smoothstep(.04,.008,aa);gHt=mix(gHt,0.,BV(sfx,sfy-yc,ww+.1,hh+.1));gHt+=((st!=2&&st!=4?.022:0.)*BV(sfx,sfy-yc,ww+.11,hh+.11)+.035*BV(sfx,sfy-y0+.13,ww+.18,.03)*(1.-op))*kr;gHt*=1.-op*smoothstep(ww,ww-.02,abs(sfx));}diffuseColor.rgb*=1.-.38*hi*BX(sfx,sfy-y0+.42,ww+.17,.2)*(1.-sill)*smoothstep(y0-.62,y0-.2,sfy);float ru=smoothstep(.16,0.,min(abs(sfx-ww-.1),abs(sfx+ww+.1)))*smoothstep(y0-1.5,y0-.2,sfy)*step(sfy,y0-.16);diffuseColor.rgb*=1.-.3*ru*vn(vec2(u*22.,y*.8));}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3),sill*.6);
   if(od>1.5&&od<2.5&&fl<2.5){float dy=sfy-y1-.3,na=BX(sfx,dy,ww+.26,.07);if(fl>.5&&fl<1.5){float tr=dy-.06-.42*(1.-abs(sfx)/(ww+.3));na=max(na,smoothstep(aa+.01,-.01,tr)*step(0.,dy));float wn=smoothstep(aa+.01,-.01,tr+.13)*step(.1,dy);na*=1.-.45*wn;}na*=1.-peel*.8;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5+.03,na*.85);diffuseColor.rgb*=1.-.35*BX(sfx,dy+.13,ww+.24,.06)*fade;if(uHi>.5)gHt+=.03*na*fade;}
   float mun=min(1.,smoothstep(.045+aa,.045-aa,abs(fx))+smoothstep(.04+aa,.04-aa,abs(fy-y0-(y1-y0)*.66)));
   if(st==2||st==3||st==4||st==5){vec2 g=abs(fract(vec2(fx/(st==4?.16:.4),fy/(st==4?.8:.5)))-.5);mun=smoothstep(.4,.47,max(g.x,g.y));}
   float lo=uWin*(st==1?1.25:st==2?.35:st==4?.7:1.);bool on=r1<lo;if(st==3||st==5)on=true;
   vec3 wc=r2<.7?vec3(1.,.66,.32):r2<.88?vec3(1.,.82,.55):vec3(.55,.75,1.);
   if(st==3||st==5)wc=vec3(.8,.3,.12)*.3+.25*vec3(h21(floor(vec2(fx*3.,fy*2.))),.2,.3);
   float cur=.55+.45*vn(vec2(fx*9.+r1*40.,1.));float shade=.35+.65*smoothstep(1.,.2,(fy-y0)/(y1-y0)*(.6+.6*r2));
   vec3 g=vec3(.018,.022,.03)*(1.+uDay*4.);diffuseColor.rgb=mix(diffuseColor.rgb,g,inw);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(st==4?.05:.32),inw*mun*.9);
   if(uHi>.5&&st!=3&&st!=5&&st!=4){
    /* wnętrze: pokój o głębokości 3 m, firanka tuż za szybą, odbicie nieba w szybie */
    float ih=max(hi,.0);vec2 e=vec2(w*.5-.12,1.42);vec2 p0=vec2(fx,fy-1.42);vec3 dv=vec3(sk,1.);vec3 tt=vec3((sign(dv.x)*e.x-p0.x)/(abs(dv.x)<1e-3?1e-3:dv.x),(sign(dv.y)*e.y-p0.y)/(abs(dv.y)<1e-3?1e-3:dv.y),3.);float tm=min(tt.x,min(tt.y,tt.z));vec3 hp=vec3(p0,0.)+dv*tm;
    vec3 wl=mix(vec3(.5,.42,.3),r2<.5?vec3(.36,.42,.34):vec3(.5,.34,.28),step(.3,r1));float pasy=.88+.12*step(.5,fract((tm==tt.z?hp.x:hp.z)*3.));vec3 rc=tm==tt.y?(dv.y>0.?vec3(.62):vec3(.2,.13,.08)):wl*pasy;if(tm==tt.z){float ob=BX(hp.x-(r1-.5)*1.2,hp.y-.25,.34,.24);rc=mix(rc,vec3(.1,.08,.06),ob);float sz=BX(hp.x+(r2-.5)*2.,hp.y+.7,.5,.75);rc=mix(rc,vec3(.13,.07,.04),sz);}
    float gl=1.4/(.5+dot(hp-vec3(0.,.95,1.5),hp-vec3(0.,.95,1.5)));
    float cw=ww*(.38+.42*r2),fo=.62+.38*sin((fx+.04*sin(fy*2.)+.05*vn(vec2(fx*7.+r1*50.,fy*.6)))*52.+r1*20.)*(.5+.5*vn(vec2(fx*11.+r2*30.,2.))),ku=smoothstep(cw-.02,cw+.03,abs(fx)+.1*pow(max(0.,(fy-y0)/(y1-y0)),2.));if(r1*7.-floor(r1*7.)>.72)ku=max(ku,.82);
    vec3 fc=r2<.45?vec3(.62,.6,.54):r2<.75?vec3(.42,.2,.13):vec3(.3,.36,.24);
    vec3 noc=wc*(rc*gl*1.5*(1.-ku)+fc*fo*ku*.62),dz=mix(rc*.05,fc*fo*.2,ku)*uDay+vec3(.008,.011,.017);
    float fq=dot(normalize(fV),-fN);vec3 rf=reflect(normalize(fV),fN);rf.xy+=(vec2(vn(vWP.xz*2.+y*1.7),vn(vWP.zx*2.-y))-.5)*.05;float up=rf.y;float bud=smoothstep(.02,-.02,up-.16-.12*h21(floor(rf.xz*7.)));vec3 nie=mix(vec3(.72,.74,.74),vec3(.26,.36,.5),smoothstep(0.,.7,up))*(.75+.5*fbm(rf.xz*4.+up*3.))*uDay+vec3(.012,.016,.024)*(1.-uDay);vec3 od=mix(nie,vec3(.1,.085,.07)*uDay+.006,bud);
    float fre=.1+.9*pow(1.-clamp(fq,0.,1.),4.);float sz=inw*(1.-mun);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.25,sz);gEmi+=sz*((on?noc*1.35*(1.-uDay*.75):vec3(0.))+dz*(on?.4:1.)+od*fre*1.1);
    /* cień nadproża i boku wnęki, ościeże */ float cn=smoothstep(.0,.34,yc+hh-sfy)*.55+.45;diffuseColor.rgb*=mix(1.,cn,op*hi);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.21,.18)*(sfy>yc+hh-.3&&abs(sfx)<ww-.12?.45:.8),jam);if(on)gEmi+=jam*wc*.12*(1.-uDay);
    float mb=smoothstep(.02,.0,abs(abs(fx)-.05))+0.;diffuseColor.rgb*=1.-.35*mb*inw*mun;
   }
   else if(on)gEmi+=wc*cur*shade*inw*(1.-mun*.85)*((st==3||st==5)?.55*(1.-uDay):1.25*(1.-uDay*.8));
   gWet=inw*.9;
  }
  if(st==0||st==10){float co=smoothstep(.09,.05,abs(y-3.08))+smoothstep(.22,.16,abs(y-H+.2));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.45+.02,min(1.,co));if(uHi>.5){gHt+=.03*smoothstep(.12+aa,.02,abs(y-3.08))*smoothstep(.05,.01,aa);diffuseColor.rgb*=1.-.4*smoothstep(.34,.0,3.0-y)*step(y,3.02);}}
  if(st==1){vec2 g=abs(vec2(fract(u/w)-.5,fract(y/fh)-.5));diffuseColor.rgb*=1.-.35*smoothstep(.485,.495,max(g.x,g.y));gHt-=.02*smoothstep(.482,.494,max(g.x,g.y))*hi;}
 }
}`;
export const facadeMat = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), {
  attr: 1,
  snow: 1,
  key: 'fac',
  color: FACADE,
  rough: 'roughnessFactor=mix(roughnessFactor,.32,gWet);'
});
const GROUND = `
int k=int(vS+.5);vec2 p=vWP.xz;float aa=max(length(dFdx(p)),length(dFdy(p)));float n=fbm(p*.6),n2=vn(p*7.);
if(k==0){diffuseColor.rgb*=.45+1.1*n;diffuseColor.rgb*=.8+.4*n2;gWet=.12;gPud=smoothstep(.66,.74,fbm(p*.22+9.))*.55;}
else if(k==1){diffuseColor.rgb*=.75+.5*n2*smoothstep(.3,.02,aa)+.2*n;gWet=.55;gPud=smoothstep(.5,.62,fbm(p*.17));float c=abs(vn(p*1.1)-.5);diffuseColor.rgb*=mix(1.,.6,smoothstep(.02,.0,c)*.6);}
else if(k==2){vec2 b=p*5.;b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b)-.5;float e=smoothstep(.5,.34,max(abs(f.x),abs(f.y)));float q=smoothstep(.22,.03,aa);diffuseColor.rgb*=mix(1.,(.35+.75*e)*(.7+.6*h21(floor(b))),q)*(.75+.5*n);gWet=.4+.3*e;gPud=smoothstep(.52,.62,fbm(p*.2+4.))*(1.-.5*e*q);}
else if(k==3){vec2 b=p*2.;vec2 f=abs(fract(b)-.5);float q=smoothstep(.3,.04,aa);diffuseColor.rgb*=mix(1.,.65+.45*smoothstep(.5,.45,max(f.x,f.y)),q)*(.7+.5*n)*(.85+.3*h21(floor(b)));gWet=.4;gPud=smoothstep(.58,.66,fbm(p*.3+2.))*.8;}
else if(k==4){gWet=1.;gPud=1.;}
else {diffuseColor.rgb*=.5+n2;gWet=.1;}
if(uHi>.5){float ql=smoothstep(.075,.012,aa);
 if(k==2){vec2 b=p*5.;b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b)-.5;float hs=h21(floor(b)+9.);gHt=.021*sqrt(max(0.,1.-pow(abs(f.x)*1.95,4.)))*sqrt(max(0.,1.-pow(abs(f.y)*1.95,4.)))*(.7+.5*hs)+.006*vn(p*38.);diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.06,.98,.9),vec3(.92,.98,1.06),hs),ql);}
 else if(k==3){vec2 b=p*2.;vec2 f=abs(fract(b)-.5);gHt=.012*smoothstep(.5,.46,max(f.x,f.y))+.01*(h21(floor(b)+5.)-.5)*(f.x+f.y)+.003*vn(p*45.);}
 else if(k==1)gHt=.006*vn(p*52.)+.012*n2;
 else if(k==0){gHt=.05*n2+.02*vn(p*31.);diffuseColor.rgb*=mix(1.,.7+.6*vn(vec2(p.x*46.,p.y*46.)),ql);}
 else if(k!=4)gHt=.02*n2+.008*vn(p*40.);
 gHt*=ql*(1.-.96*gPud);float ao=texture2D(uAO,(p-vec2(${X0}.,${Z0}.))/vec2(${GW}.,${GH}.)).r;diffuseColor.rgb*=1.-.62*ao*(1.-.4*gPud);}`;
const GREF = `{vec4 rp=uRM*vec4(vWP,1.);vec2 ru=rp.xy/rp.w;float V=clamp(dot(normalize(vViewPosition),normal),0.,1.);float fr=pow(1.-V,3.)*.9+.05;
float rip=vn(vWP.xz*9.+uTime*3.)-vn(vWP.xz*9.-uTime*2.7+5.);float rr=(1.-gPud);vec2 dis=vec2(vn(vWP.xz*vec2(6.))-.5,vn(vWP.xz*6.+31.)-.5)*(.012+.05*rr)+rip*.006;
vec3 c=vec3(0.);for(int i=0;i<5;i++){float t=(float(i)-1.)*(.006+.035*rr);c+=min(texture2D(uRef,ru+dis+vec2(0.,t)).rgb,vec3(4.));}c*=.2;
totalEmissiveRadiance=totalEmissiveRadiance*(1.-.35*gPud)+c*uRefOn*fr*(gWet*.5+gPud*.75);}`;
export const groundMat = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, depthWrite: false, depthTest: false }), {
  attr: 1,
  snow: 1,
  key: 'gnd',
  color: GROUND,
  emi: GREF,
  k: '1.7',
  rough: 'roughnessFactor=mix(.95,.28,clamp(gWet*.6+gPud*.6,0.,1.));'
});
export const propMat = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), { key: 'prop', snow: 1 });

/* ---------- budowniczy geometrii ---------- */
class Geo {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.a = [];
    this.s = [];
    this.i = [];
  }
  v(p, n, c, a, s) {
    this.p.push(...p);
    this.n.push(...n);
    this.c.push(c.r, c.g, c.b);
    this.a.push(...a);
    this.s.push(s);
    return this.s.length - 1;
  }
  poly(pts, hint, c, a, s) {
    // pts: 3 lub 4 wierzchołki, wypukłe
    const A = pts[0],
      B = pts[1],
      C = pts[2],
      e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
      f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const l = Math.hypot(...n) || 1;
    n = n.map(v => v / l);
    const flip = n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0;
    if (flip) n = n.map(v => -v);
    const k = pts.map((p, i) => this.v(p, n, c, a[i] || a[0], s));
    for (let i = 2; i < k.length; i++) flip ? this.i.push(k[0], k[i], k[i - 1]) : this.i.push(k[0], k[i - 1], k[i]);
  }
  wall(ax, az, bx, bz, y0, y1, c, s, sd, out) {
    sd = Math.round(sd * 8) / 8;
    const W = Math.hypot(bx - ax, bz - az);
    out = out || [bz - az, 0, ax - bx];
    this.poly(
      [
        [ax, y0, az],
        [bx, y0, bz],
        [bx, y1, bz],
        [ax, y1, az]
      ],
      out,
      c,
      [
        [0, W, y1, sd],
        [W, W, y1, sd],
        [W, W, y1, sd],
        [0, W, y1, sd]
      ],
      s
    );
  }
  cap(P, y, c, s) {
    const v = [];
    for (let i = 0; i < P.length; i += 2) v.push(new THREE.Vector2(P[i], P[i + 1]));
    const k = v.map(q => this.v([q.x, y, q.y], [0, 1, 0], c, [q.x, 0, 0, 0], s));
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(v, [])) {
      const A = v[a],
        B = v[b],
        D = v[d];
      (B.x - A.x) * (D.y - A.y) - (B.y - A.y) * (D.x - A.x) > 0 ? this.i.push(k[a], k[d], k[b]) : this.i.push(k[a], k[b], k[d]);
    }
  }
  box(x, z, w, d, y0, y1, ang, c, s, sd = 0.3, top = c) {
    const C = Math.cos(ang),
      S = Math.sin(ang),
      q = [
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [w / 2, d / 2],
        [-w / 2, d / 2]
      ].map(([a, b]) => [x + a * C - b * S, z + a * S + b * C]);
    for (let i = 0; i < 4; i++) {
      const a = q[i],
        b = q[(i + 1) % 4];
      this.wall(a[0], a[1], b[0], b[1], y0, y1, c, s, sd + i * 0.1, [(a[0] + b[0]) / 2 - x, 0, (a[1] + b[1]) / 2 - z]);
    }
    this.poly(
      q.map(p => [p[0], y1, p[1]]),
      [0, 1, 0],
      top,
      [[0, 0, 0, 0]],
      7
    );
    return q;
  }
  cone(x, z, r, y0, y1, n, c, ang = 0, r1 = 0, s = 9) {
    for (let i = 0; i < n; i++) {
      const a = ang + (i / n) * 6.2832,
        b = ang + ((i + 1) / n) * 6.2832,
        P = (t, q, y) => [x + Math.cos(t) * q, y, z + Math.sin(t) * q];
      this.poly(
        r1 ? [P(a, r, y0), P(b, r, y0), P(b, r1, y1), P(a, r1, y1)] : [P(a, r, y0), P(b, r, y0), [x, y1, z]],
        [Math.cos((a + b) / 2), 0.2, Math.sin((a + b) / 2)],
        c,
        [
          [0, 0, 0, 0],
          [1, 0, 0, 0],
          [1, 1, 0, 0],
          [0, 1, 0, 0]
        ],
        s
      );
    }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(),
      F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(this.p, 3));
    g.setAttribute('normal', F(this.n, 3));
    g.setAttribute('color', F(this.c, 3));
    g.setAttribute('aW', F(this.a, 4));
    g.setAttribute('aS', F(this.s, 1));
    g.setIndex(this.i);
    return new THREE.Mesh(g, mat);
  }
}
const col = h => new THREE.Color(h);
const PLASTER = ['#8d8168', '#7d7460', '#97886a', '#6f6a5e', '#8a6f58', '#7a7f77', '#9a9078', '#84614c', '#6c7468'].map(col),
  TILE = ['#5a2b1f', '#4b261d', '#63352a', '#3f2a24', '#4a3a34'].map(col);
const SLATE = col('#2b2f36'),
  COPPER = col('#3c5a50'),
  BRICK = col('#5b2a1e'),
  CONC = col('#6b6a66'),
  STONE = col('#8b8577');

/* ---------- drogi: graf ---------- */
export const nodes = [],
  places = {},
  doorsAll = [],
  roads = [],
  lampPos = [];
export const buildings = [],
  bsiat = new Map();
const GMACHY = /^(ratusz|zamek|dworzec|szpital|bank|komenda)$/,
  wP = (P, x, z) => {
    let c = false;
    for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
      const a = P[i],
        b = P[i + 1],
        d = P[j],
        e = P[j + 1];
      if (b > z !== e > z && x < ((d - a) * (z - b)) / (e - b) + a) c = !c;
    }
    return c;
  };
/* budynek w punkcie i wysokość powierzchni, po której da się iść: 0 ziemia, 99 nie da się */
export function budynek(x, z) {
  for (const b of bsiat.get(Math.floor(x / 40) + ',' + Math.floor(z / 40)) || [])
    if (x >= b.bb[0] && x <= b.bb[2] && z >= b.bb[1] && z <= b.bb[3] && wP(b.P, x, z)) return b;
  return null;
}
const doKr = (P, x, z) => {
  let m = 1e9;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const ax = P[j],
      az = P[j + 1],
      bx = P[i],
      bz = P[i + 1],
      l = (bx - ax) ** 2 + (bz - az) ** 2,
      t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)) : 0;
    m = Math.min(m, Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z));
  }
  return m;
};
export function wys(x, z) {
  const b = budynek(x, z);
  if (b) {
    const d = b.dach;
    if (!d || GMACHY.test(b.k)) return 99;
    if (d.t === 'p') return b.h;
    if (d.t === 'g') {
      const v = Math.abs(-(x - d.mx) * Math.sin(d.ang) + (z - d.mz) * Math.cos(d.ang));
      return b.h + d.rise * Math.max(0, 1 - v / (d.Sh / 2));
    }
    return wP(d.ins, x, z) ? b.h + d.up : b.h + d.up * Math.min(1, doKr(b.P, x, z) / d.d);
  }
  const s = solidAt(x, z);
  if (!s) return 0;
  return s === 4 ? 3.8 : bsiat.get(Math.floor(x / 40) + ',' + Math.floor(z / 40))?.some(b => doKr(b.P, x, z) < 1.2) ? 0 : 99;
}
let carMain = null;
const nkey = new Map();
function node(x, z) {
  const k = x.toFixed(1) + ',' + z.toFixed(1);
  let i = nkey.get(k);
  if (i === undefined) {
    i = nodes.length;
    nodes.push({ x, z, e: [], car: 0 });
    nkey.set(k, i);
  }
  return i;
}
const RONDA = [
  [1299, 518, 13.3],
  [375, 238, 12.8],
  [696, 187, 19.8],
  [371, -9, 12.3],
  [106, 83, 13.3],
  [735, -473, 13.1]
];
const CARS = { secondary: 1, tertiary: 1, residential: 1, unclassified: 1, living_street: 1 };
const nb = new Map(); // kubełki węzłów 50 m
/* podjazd: miejsce na ulicy najbliżej drzwi, bo od wielu bram do jezdni jest dalej, niż sięga cel */
export function podjazd(d) {
  if (d.pj) return d.pj;
  let b = 1e9,
    q = { x: d.x, z: d.z };
  for (const n of nodes)
    for (const e of n.e)
      if (e.car) {
        const m = nodes[e.to],
          dx = m.x - n.x,
          dz = m.z - n.z,
          t = Math.max(0, Math.min(1, ((d.x - n.x) * dx + (d.z - n.z) * dz) / (dx * dx + dz * dz || 1))),
          x = n.x + dx * t,
          z = n.z + dz * t,
          l = Math.hypot(x - d.x, z - d.z);
        if (l < b && !solidAt(x, z)) {
          b = l;
          q = { x, z };
        }
      }
  if (b < 11) q = { x: d.x, z: d.z };
  Object.defineProperty(d, 'pj', { value: q, configurable: true });
  return q;
}
export const podDrzwiami = (c, d, r = 13) => {
  const p = podjazd(d);
  return Math.hypot(c.x - d.x, c.z - d.z) < r || Math.hypot(c.x - p.x, c.z - p.z) < 11;
};
export function nearNode(x, z, car) {
  let best = -1,
    bd = 1e9;
  const I = Math.floor(x / 50),
    J = Math.floor(z / 50);
  for (let r = 0; r < 12 && best < 0; r++)
    for (let i = I - r - 1; i <= I + r + 1; i++)
      for (let j = J - r - 1; j <= J + r + 1; j++)
        for (const k of nb.get(i + ',' + j) || []) {
          const n = nodes[k];
          if (car && !(n.car && n.comp === carMain)) continue;
          const d = (n.x - x) ** 2 + (n.z - z) ** 2;
          if (d < bd) {
            bd = d;
            best = k;
          }
        }
  return best;
}
export function heapPath(start, goal, nbrs, h, cap = 60000) {
  const g = new Map([[start, 0]]),
    from = new Map(),
    H = [[h(start), start]],
    done = new Set();
  let it = 0,
    best = start,
    bh = h(start);
  const up = i => {
    while (i) {
      const p = (i - 1) >> 1;
      if (H[p][0] <= H[i][0]) break;
      [H[p], H[i]] = [H[i], H[p]];
      i = p;
    }
  };
  const pop = () => {
    const t = H[0],
      l = H.pop();
    if (H.length) {
      H[0] = l;
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= H.length) break;
        if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++;
        if (H[i][0] <= H[c][0]) break;
        [H[c], H[i]] = [H[i], H[c]];
        i = c;
      }
    }
    return t;
  };
  while (H.length && it++ < cap) {
    const c = pop()[1];
    if (done.has(c)) continue;
    done.add(c);
    const hc = h(c);
    if (hc < bh) {
      bh = hc;
      best = c;
    }
    if (c === goal) {
      best = c;
      break;
    }
    nbrs(c, (n, w) => {
      const q = g.get(c) + w;
      if (q < (g.get(n) ?? 1e18)) {
        g.set(n, q);
        from.set(n, c);
        H.push([q + h(n), n]);
        up(H.length - 1);
      }
    });
  }
  const P = [best];
  while (from.has(P[0])) P.unshift(from.get(P[0]));
  return P;
}
export function roadPath(a, b, car) {
  if (a < 0 || b < 0) return [];
  const B = nodes[b];
  return heapPath(
    a,
    b,
    (c, f) => {
      for (const e of nodes[c].e) if (!car || (e.car && !e.pr)) f(e.to, e.d);
    },
    k => Math.hypot(nodes[k].x - B.x, nodes[k].z - B.z),
    9000
  );
}
export function gridPath(x0, z0, x1, z1) {
  const s = idx(x0, z0),
    g = idx(x1, z1);
  if (s < 0 || g < 0) return [];
  const gx = g % GW,
    gz = (g / GW) | 0,
    D = [1, -1, GW, -GW, GW + 1, GW - 1, -GW + 1, -GW - 1];
  const P = heapPath(
    s,
    g,
    (c, f) => {
      for (let i = 0; i < 8; i++) {
        const n = c + D[i];
        if (n < 0 || n >= solid.length || solid[n]) continue;
        if (i > 3) {
          const a = D[i] > 0 ? GW : -GW,
            b = D[i] - a;
          if (solid[c + a] || solid[c + b]) continue;
        }
        const near = solid[n + 1] || solid[n - 1] || solid[n + GW] || solid[n - GW] ? 0.6 : 0;
        f(n, (i > 3 ? 1.414 : 1) + near);
      }
    },
    k => Math.hypot((k % GW) - gx, ((k / GW) | 0) - gz),
    26000
  ).map(k => [(k % GW) + X0 + 0.5, ((k / GW) | 0) + Z0 + 0.5]);
  const o = [P[0]];
  let i = 0;
  while (i < P.length - 1) {
    let j = Math.min(P.length - 1, i + 24);
    while (j > i + 1 && !wide(P[i], P[j])) j--;
    o.push(P[j]);
    i = j;
  }
  return o.slice(1);
}
function wide(a, b) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.ceil(d / 0.5);
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (!free(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.4)) return false;
  }
  return true;
}

/* ---------- budowa ---------- */
export let mapCv = null;
export function build(M, scene) {
  obrysRatusza(M);
  obrysDworca(M);
  // siatka kolizji
  const cv = document.createElement('canvas');
  cv.width = GW;
  cv.height = GH;
  const x = cv.getContext('2d', { willReadFrequently: true });
  const path = (P, close) => {
    x.beginPath();
    for (let i = 0; i < P.length; i += 2) x.lineTo(P[i] - X0, P[i + 1] - Z0);
    if (close) x.closePath();
  };
  const prison = M.prison;
  for (const [k, h, , P] of M.b) {
    x.fillStyle = `rgb(${Math.max(3, Math.round(h))},0,0)`;
    path(P, 1);
    x.fill();
  }
  x.lineWidth = 1.5;
  for (const l of M.walls) {
    x.strokeStyle = 'rgb(4,0,0)';
    path(l);
    x.stroke();
  }
  x.lineWidth = 1.7;
  x.strokeStyle = 'rgb(6,0,0)';
  path(prison, 1);
  x.stroke();
  // przejazdy: ulice muszą być przejezdne (bramy w murach)
  x.globalCompositeOperation = 'destination-out';
  x.lineWidth = 4.5;
  for (const [c, , , P] of M.r)
    if (CARS[c]) {
      path(P);
      x.stroke();
    }
  x.globalCompositeOperation = 'source-over';
  /* budynek jest twardszy od ulicy: przejazd nie może wyciąć mu ściany */
  for (const [k, h, , P] of M.b) {
    x.fillStyle = `rgb(${Math.max(3, Math.round(h))},0,0)`;
    path(P, 1);
    x.fill();
  }
  const D = x.getImageData(0, 0, GW, GH).data;
  for (let i = 0; i < solid.length; i++) solid[i] = D[i * 4 + 3] > 127 ? Math.max(1, D[i * 4]) : 0;
  for (let i = 0; i < M.trees.length; i += 2) {
    const k = idx(M.trees[i], M.trees[i + 1]);
    if (k >= 0 && !solid[k]) solid[k] = 1;
  }
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (i > 2480 || i < 4 || j < 4 || j > GH - 5) solid[j * GW + i] = 99;

  // graf ulic
  for (const [c, w, name, P] of M.r) {
    roads.push({ c, w, name, P });
    const car = !!CARS[c];
    let a = node(P[0], P[1]);
    for (let i = 2; i < P.length; i += 2) {
      const b = node(P[i], P[i + 1]);
      if (b === a) continue;
      const d = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z);
      nodes[a].e.push({ to: b, d, car, w });
      nodes[b].e.push({ to: a, d, car, w });
      if (car) nodes[a].car = nodes[b].car = 1;
      a = b;
    }
  }
  /* ronda: ruch prawostronny, więc objazd przeciwnie do zegara (z góry). e.ro = jezdnia ronda, e.pr = pod prąd */
  for (const [x, z, r] of RONDA) {
    const na = n => Math.abs(Math.hypot(n.x - x, n.z - z) - r) < 2.4,
      nogi = [];
    nodes.forEach((n, i) => {
      if (!n.car || !na(n)) return;
      for (const e of n.e) {
        const m = nodes[e.to],
          q = ((n.x - x) * (m.z - z) - (m.x - x) * (n.z - z)) / r / e.d;
        if (e.car && na(m) && Math.abs(q) > 0.8) {
          e.ro = 1;
          if (q > 0) e.pr = 1;
        }
      }
    });
    /* rozdzielony wjazd: dwie nitki schodzą się w jednym węźle, każda w jedną stronę */
    nodes.forEach((n, i) => {
      if (!n.car || !na(n) || !n.e.some(e => e.ro)) return;
      for (const e0 of n.e)
        if (e0.car && !e0.ro) {
          const P = [i, e0.to];
          let d = e0.d;
          while (d < 75) {
            const E = nodes[P.at(-1)].e.filter(e => e.car);
            if (E.length !== 2) break;
            const e = E.find(e => e.to !== P.at(-2));
            if (!e) break;
            P.push(e.to);
            d += e.d;
          }
          nogi.push(P);
        }
    });
    for (let a = 0; a < nogi.length; a++)
      for (let b = a + 1; b < nogi.length; b++) {
        const A = nogi[a],
          B = nogi[b];
        if (A.at(-1) !== B.at(-1) || A[0] === B[0]) continue;
        const L = [...A, ...B.slice(0, -1).reverse()];
        let s = 0;
        L.forEach((k, i) => {
          const p = nodes[k],
            q = nodes[L[(i + 1) % L.length]];
          s += p.x * q.z - q.x * p.z;
        });
        const D = s < 0 ? L : L.reverse();
        for (let i = 1; i < D.length; i++) {
          const e = nodes[D[i]].e.find(e => e.to === D[i - 1]);
          if (e) e.pr = 1;
        }
      }
  }
  const cnt = [];
  nodes.forEach((n, i) => {
    if (!n.car || n.comp !== undefined) return;
    const id = cnt.length,
      st = [i];
    let c = 0;
    n.comp = id;
    while (st.length) {
      c++;
      for (const e of nodes[st.pop()].e)
        if (e.car && nodes[e.to].comp === undefined) {
          nodes[e.to].comp = id;
          st.push(e.to);
        }
    }
    cnt.push(c);
  });
  carMain = cnt.indexOf(Math.max(...cnt));
  nodes.forEach((n, i) => {
    const k = Math.floor(n.x / 50) + ',' + Math.floor(n.z / 50);
    nb.has(k) ? nb.get(k).push(i) : nb.set(k, [i]);
  });

  // latarnie
  const lk = new Set();
  const lamp = (a, b, y) => {
    const i = Math.round(a / 17),
      j = Math.round(b / 17);
    for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) if (lk.has(i + u + ',' + (j + v)) && (u || v ? R() < 0.25 : 1)) return;
    if (!free(a, b, 0.5)) return;
    lk.add(i + ',' + j);
    lampPos.push([a, b, y]);
  };
  for (let i = 0; i < M.lamps.length; i += 2) lamp(M.lamps[i], M.lamps[i + 1], R() * 6);
  for (const r of roads)
    if (CARS[r.c] || r.c === 'pedestrian') {
      let acc = 12,
        side = 1;
      for (let i = 2; i < r.P.length; i += 2) {
        const ax = r.P[i - 2],
          az = r.P[i - 1],
          dx = r.P[i] - ax,
          dz = r.P[i + 1] - az,
          L = Math.hypot(dx, dz);
        while (acc < L) {
          const t = acc / L,
            nx = (-dz / L) * side,
            nz = (dx / L) * side,
            o = r.w / 2 + 1;
          const px = ax + dx * t,
            pz = az + dz * t;
          if (R() > 0.12) lamp(px + nx * o, pz + nz * o, Math.atan2(-nz, -nx));
          side = -side;
          acc += Math.hypot(px - 480, pz - 40) < 330 ? 27 : 38;
        }
        acc -= L;
      }
    }
  const lc = document.createElement('canvas');
  lc.width = GW;
  lc.height = GH;
  const l = lc.getContext('2d', { willReadFrequently: true });
  l.fillStyle = '#000';
  l.fillRect(0, 0, GW, GH);
  l.globalCompositeOperation = 'lighter';
  const glow = (a, b, r, c = '255,178,96', q = 1) => {
    const g = l.createRadialGradient(a - X0, b - Z0, 0, a - X0, b - Z0, r);
    g.addColorStop(0, `rgba(${c},${q})`);
    g.addColorStop(0.25, `rgba(${c},${q * 0.55})`);
    g.addColorStop(0.6, `rgba(${c},${q * 0.14})`);
    g.addColorStop(1, `rgba(${c},0)`);
    l.fillStyle = g;
    l.fillRect(a - X0 - r, b - Z0 - r, 2 * r, 2 * r);
  };
  for (const [a, b] of lampPos) glow(a, b, 20);

  // budynki
  const chunks = new Map(),
    CH = 170,
    chunk = (a, b) => {
      const k = Math.floor(a / CH) + ',' + Math.floor(b / CH);
      if (!chunks.has(k)) chunks.set(k, new Geo());
      return chunks.get(k);
    };
  const STY = {
    zamek: 11,
    ratusz: 10,
    kam: 0,
    dom: 6,
    blok: 1,
    hala: 2,
    szopa: 7,
    karny: 4,
    karny2: 8,
    wawrzyniec: 3,
    karol: 5,
    cerkiew: 5,
    kaplica: 5,
    mlyn: 2,
    dworzec: 12,
    szpital: 12,
    bank: 12,
    komenda: 12,
    wieza: 8
  };
  for (const [k, h0, rect, P, RC] of M.b) {
    let h = h0,
      cx = 0,
      cz = 0;
    const n = P.length / 2;
    for (let i = 0; i < n; i++) {
      cx += P[2 * i] / n;
      cz += P[2 * i + 1] / n;
    }
    const g = chunk(cx, cz),
      sd = R(),
      s = STY[k] ?? 0;
    let wc = PLASTER[(R() * PLASTER.length) | 0].clone().multiplyScalar(0.8 + R() * 0.4),
      rc = TILE[(R() * TILE.length) | 0];
    if (s === 2 || s === 3 || s === 4 || s === 8) wc = BRICK.clone().multiplyScalar(0.9 + R() * 0.4);
    if (s === 1) wc = CONC.clone().multiplyScalar(0.9 + R() * 0.3);
    if (s === 7) wc = col(['#4a4036', '#3d3a36', '#5a5348'][(R() * 3) | 0]);
    if (k === 'bank') wc = STONE.clone();
    if (k === 'karol') wc = col('#a08a5e');
    if (k === 'zamek') wc = col('#b9a67e');
    if (k === 'ratusz') wc = col('#c2ad82');
    if (k === 'komenda') wc = col('#74776f');
    if (k === 'szpital') wc = col('#918f86');
    if (k === 'ratusz' || k === 'zamek') h += 3.1;
    const B = { k, h, P, cx, cz, rc: RC };
    buildings.push(B);
    {
      let a = 1e9,
        b = 1e9,
        c = -1e9,
        d = -1e9;
      for (let i = 0; i < P.length; i += 2) {
        a = Math.min(a, P[i]);
        c = Math.max(c, P[i]);
        b = Math.min(b, P[i + 1]);
        d = Math.max(d, P[i + 1]);
      }
      B.bb = [a, b, c, d];
      for (let i = Math.floor(a / 40); i <= Math.floor(c / 40); i++)
        for (let j = Math.floor(b / 40); j <= Math.floor(d / 40); j++) {
          const q = i + ',' + j;
          bsiat.has(q) ? bsiat.get(q).push(B) : bsiat.set(q, [B]);
        }
    }
    if (k !== 'kam' && k !== 'dom' && k !== 'blok' && k !== 'hala' && k !== 'szopa' && !places[k]) places[k] = B;
    if (k === 'wieza') continue;
    // dach
    const c = [
      [RC[0], RC[1]],
      [RC[2], RC[3]],
      [RC[4], RC[5]],
      [RC[6], RC[7]]
    ];
    const e1 = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]),
      e2 = Math.hypot(c[2][0] - c[1][0], c[2][1] - c[1][1]);
    if (e1 < e2) c.push(c.shift());
    const Lg = Math.max(e1, e2),
      Sh = Math.min(e1, e2),
      mx = (c[0][0] + c[2][0]) / 2,
      mz = (c[0][1] + c[2][1]) / 2,
      ang = Math.atan2(c[1][1] - c[0][1], c[1][0] - c[0][0]);
    const church = k === 'wawrzyniec' || k === 'karol' || k === 'cerkiew' || k === 'kaplica';
    if (s > 9) {
      B.dach = { t: 'p' };
      continue;
    }
    if (!church)
      for (let i = 0; i < n; i++) {
        const a = 2 * i,
          b = 2 * ((i + 1) % n);
        g.wall(P[a], P[a + 1], P[b], P[b + 1], 0, h, wc, s, sd * 50 + i * 4);
      }
    else g.box(mx, mz, Lg * 0.93, Sh * 0.93, 0, h, ang, wc, s, 0.5);
    /* gzyms pod okapem: od ulicy, nie na ścianach wspólnych */ if (s === 0 || (s === 6 && n < 9))
      for (let i = 0; i < n; i++) {
        const a = 2 * i,
          b = 2 * ((i + 1) % n),
          dx = P[b] - P[a],
          dz = P[b + 1] - P[a + 1],
          L = Math.hypot(dx, dz);
        if (L < 3) continue;
        const X = (P[a] + P[b]) / 2,
          Z = (P[a + 1] + P[b + 1]) / 2,
          nx = (-dz / L) * 1.1,
          nz = (dx / L) * 1.1;
        if (solid[idx(X + nx, Z + nz)] && solid[idx(X - nx, Z - nz)]) continue;
        const an = Math.atan2(dz, dx),
          c1 = wc.clone().multiplyScalar(1.25);
        if (s === 0) g.box(X, Z, L + 0.3, 0.34, h - 0.5, h - 0.22, an, c1, 7);
        g.box(X, Z, L + 0.6, 0.62, h - 0.22, h + 0.03, an, c1, 7);
      }
    const gable = (rise, colr, ov = 0.35, sc = 1) => {
      const q = c.map(([a, b]) => {
        const u = a - mx,
          v = b - mz,
          f = Math.hypot(u, v) || 1;
        return [mx + u * sc * (1 + ov / f), mz + v * sc * (1 + ov / f)];
      });
      const m1 = [(q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2],
        m0 = [(q[0][0] + q[3][0]) / 2, (q[0][1] + q[3][1]) / 2],
        sl = Math.hypot(Sh / 2, rise);
      const Y = h - 0.05,
        T = h + rise,
        ar = [
          [0, 0, 0, 0],
          [Lg, 0, 0, 0],
          [Lg, sl, 0, 0],
          [0, sl, 0, 0]
        ];
      g.poly(
        [
          [q[0][0], Y, q[0][1]],
          [q[1][0], Y, q[1][1]],
          [m1[0], T, m1[1]],
          [m0[0], T, m0[1]]
        ],
        [0, 1, 0],
        colr,
        ar,
        9
      );
      g.poly(
        [
          [q[3][0], Y, q[3][1]],
          [q[2][0], Y, q[2][1]],
          [m1[0], T, m1[1]],
          [m0[0], T, m0[1]]
        ],
        [0, 1, 0],
        colr,
        ar,
        9
      );
      g.poly(
        [
          [q[1][0], Y, q[1][1]],
          [q[2][0], Y, q[2][1]],
          [m1[0], T, m1[1]]
        ],
        [m1[0] - mx, 0, m1[1] - mz],
        wc,
        s === 2 || s === 3
          ? [[0, 0, 0, sd]]
          : [
              [20, 1, 99, sd],
              [20 + Sh, 1, 99, sd],
              [20 + Sh / 2, 1, 99, sd]
            ],
        s === 2 || s === 3 ? 8 : s === 0 || s === 6 ? 12 : 7
      );
      g.poly(
        [
          [q[0][0], Y, q[0][1]],
          [q[3][0], Y, q[3][1]],
          [m0[0], T, m0[1]]
        ],
        [m0[0] - mx, 0, m0[1] - mz],
        wc,
        s === 2 || s === 3
          ? [[0, 0, 0, sd]]
          : [
              [20, 1, 99, sd],
              [20 + Sh, 1, 99, sd],
              [20 + Sh / 2, 1, 99, sd]
            ],
        s === 2 || s === 3 ? 8 : s === 0 || s === 6 ? 12 : 7
      );
      if (s === 0 && k !== 'bank' && rise > 2.6)
        for (const [m, a] of [
          [m1, q[1]],
          [m0, q[0]]
        ]) {
          const fx = m[0] - mx,
            fz = m[1] - mz,
            L = Math.hypot(fx, fz),
            nx = fx / L,
            nz = fz / L,
            an = Math.atan2(nx, -nz),
            y0 = h + rise * 0.22,
            H1 = Math.min(1.25, rise * 0.3),
            X = m[0] + nx * 0.02,
            Z = m[1] + nz * 0.02;
          if (solid[idx(m[0] + nx * 2, m[1] + nz * 2)] && rise < 5) continue;
          g.box(X, Z, 1.02, 0.1, y0 - 0.12, y0 + H1 + 0.12, an, wc.clone().multiplyScalar(1.45), 7);
          g.box(X + nx * 0.03, Z + nz * 0.03, 0.74, 0.1, y0, y0 + H1, an, col('#12161b'), 7);
          g.box(X + nx * 0.05, Z + nz * 0.05, 0.06, 0.1, y0, y0 + H1, an, STONE, 7);
          g.box(X + nx * 0.05, Z + nz * 0.05, 0.74, 0.1, y0 + H1 * 0.6, y0 + H1 * 0.6 + 0.05, an, STONE, 7);
        }
      B.top = T;
      B.dach = { t: 'g', mx, mz, ang, Sh: Sh * sc, rise };
      return [m0, m1];
    };
    if (church) {
      const ends = gable(Math.min(13, Sh * 0.62), k === 'karol' ? TILE[0] : k === 'wawrzyniec' ? TILE[2] : SLATE, 0.3, 0.93);
      const E = ends[ends[0][0] < ends[1][0] ? 0 : 1],
        ux = ((mx - E[0]) / Lg) * 2,
        uz = ((mz - E[1]) / Lg) * 2;
      if (k === 'wawrzyniec') {
        const tx = E[0] + ux * 4.5,
          tz = E[1] + uz * 4.5;
        g.box(tx, tz, 9, 9, 0, 31, ang, wc, 3, 0.2);
        g.box(tx, tz, 9.8, 9.8, 30, 31.4, ang, STONE, 8, 0.2);
        g.cone(tx, tz, 6.4, 31.4, 53, 8, COPPER, ang + 0.39);
        g.box(tx, tz, 0.25, 0.25, 53, 56, ang, SLATE, 7);
        g.box(tx, tz, 1.5, 0.25, 54.6, 54.9, ang, SLATE, 7);
        for (const q of [0.18, 0.38, 0.58, 0.78])
          for (const sg of [-1, 1])
            g.box(
              mx + (E[0] - mx) * (1 - 2 * q) - Math.sin(ang) * sg * Sh * 0.52,
              mz + (E[1] - mz) * (1 - 2 * q) + Math.cos(ang) * sg * Sh * 0.52,
              1.1,
              2,
              0,
              9,
              ang,
              wc,
              8,
              0.1
            );
        places.tower = [tx, tz, 30];
      } else if (k === 'karol') {
        for (const sg of [-1, 1]) {
          const tx = E[0] + ux * 3 - Math.sin(ang) * sg * Sh * 0.3,
            tz = E[1] + uz * 3 + Math.cos(ang) * sg * Sh * 0.3;
          g.box(tx, tz, 5, 5, 0, 20, ang, wc, 5, 0.4);
          g.box(tx, tz, 5.6, 5.6, 19.4, 20.2, ang, STONE, 7);
          g.cone(tx, tz, 3.3, 20.2, 22, 8, COPPER, ang + 0.39, 3.6);
          g.cone(tx, tz, 3.6, 22, 25, 8, COPPER, ang + 0.39, 1);
          g.cone(tx, tz, 1, 25, 27, 8, COPPER, ang + 0.39, 1.1);
          g.cone(tx, tz, 1.1, 27, 31, 8, COPPER, ang + 0.39);
        }
      } else {
        const tx = E[0] + ux * 2,
          tz = E[1] + uz * 2;
        g.box(tx, tz, 3, 3, h, h + 7, ang, wc, 5, 0.4);
        g.cone(tx, tz, 2.4, h + 7, h + 9, 8, COPPER, 0, 2.6);
        g.cone(tx, tz, 2.6, h + 9, h + 13, 8, COPPER);
      }
    } else if (s === 1 || (s === 4 && Sh > 40) || (s === 2 && !rect)) {
      g.cap(P, h, col('#26262a'), 7);
      B.dach = { t: 'p' };
    } else if (rect) {
      gable(k === 'szopa' ? Sh * 0.16 : Math.min(6.5, Sh * (s === 2 ? 0.22 : 0.42)), s === 7 ? col('#33302e') : s === 2 || k === 'szpital' ? SLATE : rc);
      if ((s === 0 || s === 6) && R() < 0.85) {
        const t = (R() - 0.5) * 0.6;
        g.box(mx + Math.cos(ang) * Lg * t, mz + Math.sin(ang) * Lg * t, 0.8, 0.6, h + 1, B.top + 1, ang, BRICK, 8);
      }
    } else {
      // mansarda
      const ins = [],
        d = Math.min(1.8, Sh * 0.2);
      for (let i = 0; i < n; i++) {
        const p = 2 * ((i + n - 1) % n),
          q = 2 * i,
          r = 2 * ((i + 1) % n);
        let ax = P[q] - P[p],
          az = P[q + 1] - P[p + 1],
          bx = P[r] - P[q],
          bz = P[r + 1] - P[q + 1];
        const la = Math.hypot(ax, az) || 1,
          lb = Math.hypot(bx, bz) || 1;
        let nx = -az / la - bz / lb,
          nz = ax / la + bx / lb;
        const ln = Math.hypot(nx, nz) || 1;
        ins.push(P[q] + (nx / ln) * d, P[q + 1] + (nz / ln) * d);
      }
      const up = s === 4 ? 1 : 2.4;
      for (let i = 0; i < n; i++) {
        const a = 2 * i,
          b = 2 * ((i + 1) % n);
        g.poly(
          [
            [P[a], h, P[a + 1]],
            [P[b], h, P[b + 1]],
            [ins[b], h + up, ins[b + 1]],
            [ins[a], h + up, ins[a + 1]]
          ],
          [P[b + 1] - P[a + 1], 1.5, P[a] - P[b]],
          rc,
          [
            [0, 0, 0, 0],
            [3, 0, 0, 0],
            [3, 3, 0, 0],
            [0, 3, 0, 0]
          ],
          9
        );
      }
      g.cap(ins, h + up, rc, 7);
      B.dach = { t: 'm', ins, d, up };
    }
    if (k === 'mlyn') g.box(mx, mz, 7, 7, h, h + 9, ang, wc, 2);
  }
  // mury miejskie i więzienie
  const strip = (P, w, h, c, s, close) => {
    const m = P.length;
    for (let i = 0; i < (close ? m : m - 2); i += 2) {
      const ax = P[i],
        az = P[i + 1],
        bx = P[(i + 2) % m],
        bz = P[(i + 3) % m],
        L = Math.hypot(bx - ax, bz - az),
        N = Math.max(1, Math.ceil(L / 3));
      for (let j = 0; j < N; j++) {
        const t = (j + 0.5) / N,
          qx = ax + (bx - ax) * t,
          qz = az + (bz - az) * t;
        if (!solidAt(qx, qz)) continue;
        chunk(qx, qz).box(qx, qz, L / N + 0.05, w, 0, h + (s === 8 && !close ? R() * 0.8 : 0), Math.atan2(bz - az, bx - ax), c, s, t);
      }
    }
  };
  for (const w of M.walls) strip(w, 1.3, 3.8, BRICK, 8);
  strip(prison, 0.8, 5.4, CONC, 1 === 1 ? 7 : 8, 1);
  strip(prison, 0.16, 6.4, col('#1a1a1a'), 7, 1);
  places.prisonTowers = [];
  for (const i of [0, 2, 4, 10, 14]) {
    const a = prison[i],
      b = prison[i + 1];
    chunk(a, b).box(a, b, 3.4, 3.4, 0, 8, 0.2, CONC, 7);
    chunk(a, b).box(a, b, 4, 4, 8, 10.4, 0.2, col('#2c2e30'), 7);
    chunk(a, b).cone(a, b, 3.4, 10.4, 12, 4, SLATE, 0.98);
    places.prisonTowers.push([a, b]);
  }
  // drzwi budynków
  const roadPts = [];
  for (const r of roads) if (CARS[r.c] || r.c === 'pedestrian') for (let i = 0; i < r.P.length; i += 2) roadPts.push([r.P[i], r.P[i + 1]]);
  const seg = roads.filter(r => CARS[r.c] || r.c === 'pedestrian' || r.c === 'service');
  B: for (const b of buildings) {
    if (b.k === 'szopa' || b.k === 'karny2') continue;
    let bd = 1e9;
    for (const r of seg) {
      for (let i = 0; i < r.P.length; i += 2) {
        const d = Math.abs(r.P[i] - b.cx) + Math.abs(r.P[i + 1] - b.cz);
        if (d < bd) {
          bd = d;
          b.rx = r.P[i];
          b.rz = r.P[i + 1];
        }
      }
    }
  }
  for (const b of buildings) {
    if (b.rx === undefined) continue;
    let best = null,
      bd = 1e9;
    const n = b.P.length;
    for (let i = 0; i < n; i += 2) {
      const ax = b.P[i],
        az = b.P[i + 1],
        bx = b.P[(i + 2) % n],
        bz = b.P[(i + 3) % n],
        L = Math.hypot(bx - ax, bz - az);
      if (L < 2.4) continue;
      const nx = (bz - az) / L,
        nz = (ax - bx) / L,
        mx = (ax + bx) / 2,
        mz = (az + bz) / 2,
        ox = mx + nx * 1.6,
        oz = mz + nz * 1.6;
      if (!free(ox, oz, 0.4)) continue;
      const d = Math.hypot(ox - b.rx, oz - b.rz) - Math.min(L, 12) * 0.5;
      if (d < bd) {
        bd = d;
        best = { x: ox, z: oz, nx, nz, wx: mx, wz: mz, L };
      }
    }
    b.door = best;
    if (best) doorsAll.push(b);
  }

  places.ratusz.door = drzwiRatusza();
  places.dworzec.door = drzwiDworca();
  places.bank.door = drzwiBanku();
  places.komenda.door = drzwiKomendy();
  zabytki({ chunk, col, places, roads, solid, idx, free, signs });
  for (const [k, g] of chunks) {
    const m = g.mesh(facadeMat);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    m.geometry.computeBoundingSphere();
    lod.push([m, m.geometry.boundingSphere.center, 430]);
  }

  // ziemia: rysowana malarsko, w kolejności
  const G = new Geo(),
    up = [0, 1, 0];
  const face = (P, c, s) => G.cap(P, 0, c, s);
  const quad = (a, b, c2, d, c, s) => {
    const k = [a, b, c2, d].map(q => G.v([q[0], 0, q[1]], up, c, [0, 0, 0, 0], s));
    const cr = (b[0] - a[0]) * (c2[1] - a[1]) - (b[1] - a[1]) * (c2[0] - a[0]);
    cr > 0 ? G.i.push(k[0], k[2], k[1], k[0], k[3], k[2]) : G.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  };
  const ribbon = (P, w, c, s) => {
    for (let i = 2; i < P.length; i += 2) {
      const ax = P[i - 2],
        az = P[i - 1],
        bx = P[i],
        bz = P[i + 1],
        L = Math.hypot(bx - ax, bz - az);
      if (L < 0.05) continue;
      const nx = ((-(bz - az) / L) * w) / 2,
        nz = (((bx - ax) / L) * w) / 2;
      quad([ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz], c, s);
    }
    if (w > 1.5)
      for (let i = 0; i < P.length; i += 2) {
        const o = [];
        for (let j = 0; j < 8; j++) o.push(P[i] + (Math.cos(j * 0.785) * w) / 2, P[i + 1] + (Math.sin(j * 0.785) * w) / 2);
        const k = [];
        for (let j = 0; j < 8; j++) k.push(G.v([o[2 * j], 0, o[2 * j + 1]], up, c, [0, 0, 0, 0], s));
        for (let j = 1; j < 7; j++) G.i.push(k[0], k[j + 1], k[j]);
      }
  };
  const mud = col('#3a382c'),
    grass = col('#2f3a24'),
    asph = col('#35363a'),
    cob = col('#55524d'),
    side = col('#5d5a55'),
    wat = col('#0a0f12');
  quad([-2500, -2200], [2700, -2200], [2700, 2200], [-2500, 2200], mud, 0);
  for (const [c, P] of M.green) face(P, c === 'cemetery' ? col('#2a3022') : grass, 0);
  {
    const o = [];
    for (let j = 0; j < 28; j++) o.push(483 + Math.cos((j / 28) * 6.283) * 160, 58 + Math.sin((j / 28) * 6.283) * 112);
    face(o, cob.clone().multiplyScalar(0.75), 2);
  }
  face(prison, col('#48464a'), 1);
  for (const P of M.pond) face(P, wat, 4);
  for (const P of M.water) ribbon(P, 3, wat, 4);
  for (const P of M.rail) {
    ribbon(P, 4, col('#3d3834'), 5);
  }
  for (const r of roads) if (CARS[r.c]) ribbon(r.P, r.w + 4, side, 3);
  for (const P of M.paved) face(P, cob, 2);
  const inOld = r => Math.hypot(r.P[0] - 480, r.P[1] - 50) < 250;
  for (const r of roads)
    if (!CARS[r.c])
      ribbon(
        r.P,
        r.w,
        r.c === 'service' ? asph.clone().multiplyScalar(1.1) : r.c === 'path' || r.c === 'track' ? col('#4a4234') : cob,
        r.c === 'path' || r.c === 'track' ? 0 : r.c === 'service' ? 1 : 3
      );
  for (const r of roads)
    if (CARS[r.c])
      for (let i = 2; i < r.P.length; i += 2) {
        const ax = r.P[i - 2],
          az = r.P[i - 1],
          dx = r.P[i] - ax,
          dz = r.P[i + 1] - az,
          L = Math.hypot(dx, dz) || 1,
          t = inOld(r) || r.c === 'living_street' ? 2 : 1;
        for (let a = 0; a <= L; a += 0.7)
          for (let o = -r.w / 2; o <= r.w / 2; o += 0.7) {
            const k = idx(ax + (dx * a) / L - (dz / L) * o, az + (dz * a) / L + (dx / L) * o);
            if (k >= 0) jezdnia[k] = t;
          }
      }
  for (const r of roads) if (CARS[r.c]) ribbon(r.P, r.w, inOld(r) || r.c === 'living_street' ? cob : asph, inOld(r) || r.c === 'living_street' ? 2 : 1);
  const gm = G.mesh(groundMat);
  gm.renderOrder = -10;
  gm.receiveShadow = true;
  gm.frustumCulled = false;
  gm.layers.set(1);
  scene.add(gm);
  // szyny
  {
    const g = new Geo(),
      st = col('#5a5550');
    for (const P of M.rail)
      for (let i = 2; i < P.length; i += 2) {
        const ax = P[i - 2],
          az = P[i - 1],
          bx = P[i],
          bz = P[i + 1],
          L = Math.hypot(bx - ax, bz - az),
          an = Math.atan2(bz - az, bx - ax);
        for (const s of [-0.72, 0.72]) g.box((ax + bx) / 2 - Math.sin(an) * s, (az + bz) / 2 + Math.cos(an) * s, L, 0.08, 0, 0.14, an, st, 7);
      }
    const m = g.mesh(facadeMat);
    scene.add(m);
  }

  lampsMesh(scene);
  treesMesh(M, scene);
  rain(scene);
  // światło we wnętrzach (dodawane przez makeRoom)
  build.glow = glow;
  build.finishLight = () => {
    const D = l.getImageData(0, 0, GW, GH).data;
    light = new Uint8Array(GW * GH);
    for (let i = 0; i < light.length; i++) light[i] = D[i * 4];
    const t = new THREE.CanvasTexture(lc);
    t.flipY = false;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    U.uLM.value = t;
    /* cień przy murach: rozmyta mapa zabudowy, 1 m na piksel */
    const n = GW * GH,
      a = new Float32Array(n),
      b = new Uint8Array(n),
      w = [0.12, 0.23, 0.3, 0.23, 0.12];
    for (let j = 0; j < GH; j++)
      for (let i = 2; i < GW - 2; i++) {
        const k = j * GW + i;
        let v = 0;
        for (let q = -2; q < 3; q++) {
          const h = solid[k + q];
          if (h) v += w[q + 2] * (h > 2 ? 1 : 0.45);
        }
        a[k] = v;
      }
    for (let k = 2 * GW; k < n - 2 * GW; k++)
      b[k] = Math.min(255, (a[k - 2 * GW] * w[0] + a[k - GW] * w[1] + a[k] * w[2] + a[k + GW] * w[3] + a[k + 2 * GW] * w[4]) * 290);
    const ao = new THREE.DataTexture(b, GW, GH, THREE.RedFormat);
    ao.minFilter = ao.magFilter = THREE.LinearFilter;
    ao.unpackAlignment = 1;
    ao.needsUpdate = true;
    U.uAO.value = ao;
  };
  // plan miasta
  mapCv = document.createElement('canvas');
  mapCv.width = 2480;
  mapCv.height = GH;
  const m = mapCv.getContext('2d');
  m.fillStyle = '#171716';
  m.fillRect(0, 0, 2480, GH);
  const mp = (P, c) => {
    m.beginPath();
    for (let i = 0; i < P.length; i += 2) m.lineTo(P[i] - X0, P[i + 1] - Z0);
    if (c) m.closePath();
  };
  for (const [, P] of M.green) {
    mp(P, 1);
    m.fillStyle = '#20251c';
    m.fill();
  }
  for (const P of M.pond) {
    mp(P, 1);
    m.fillStyle = '#1c3340';
    m.fill();
  }
  m.strokeStyle = '#1c3340';
  m.lineWidth = 4;
  for (const P of M.water) {
    mp(P);
    m.stroke();
  }
  m.lineCap = m.lineJoin = 'round';
  for (const r of roads) {
    mp(r.P);
    m.strokeStyle = CARS[r.c] ? '#8d877a' : '#45423c';
    m.lineWidth = CARS[r.c] ? r.w : 1.5;
    m.stroke();
  }
  m.setLineDash([8, 6]);
  m.strokeStyle = '#a69';
  m.strokeStyle = '#c9c2b0';
  m.lineWidth = 2;
  for (const P of M.rail) {
    mp(P);
    m.stroke();
  }
  m.setLineDash([]);
  for (const b of buildings) {
    mp(b.P, 1);
    m.fillStyle = places[b.k] === b || b.k === 'karny' ? '#a03328' : '#3d3a34';
    m.fill();
  }
  mp(prison, 1);
  m.strokeStyle = '#e3d9c0';
  m.lineWidth = 2;
  m.stroke();
  m.strokeStyle = '#a0522d';
  for (const P of M.walls) {
    mp(P);
    m.stroke();
  }
}
export const lod = [];
export function updateLod(cx, cz) {
  for (const [m, c, d] of lod) m.visible = Math.hypot(c.x - cx, c.z - cz) < d;
  U.uTime.value;
}

/* ---------- latarnie, drzewa, deszcz ---------- */
export let lampGlow, coneMat, rainMat, headMat;
function lampsMesh(scene) {
  const g = new Geo(),
    ir = col('#1d1f20');
  g.cone(0, 0, 0.13, 0, 1, 6, ir, 0, 0.08, 7);
  g.cone(0, 0, 0.06, 1, 5.2, 6, ir, 0, 0.05, 7);
  g.box(0.45, 0, 1, 0.06, 5.1, 5.2, 0, ir, 7);
  g.cone(0.95, 0, 0.34, 4.95, 5.2, 8, ir, 0, 0.1, 7);
  const pole = g.mesh(propMat).geometry,
    n = lampPos.length,
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    Y = new THREE.Vector3(0, 1, 0),
    S = new THREE.Vector3(1, 1, 1);
  const A = new THREE.InstancedMesh(pole, propMat, n);
  headMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.3, 1.6) });
  const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 8, 6), headMat, n);
  coneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { k: { value: 1 } },
    vertexShader:
      'varying float y;varying float d;varying vec3 n,v;void main(){y=position.y;vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);d=-m.z;v=normalize(-m.xyz);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*m;}',
    fragmentShader:
      'varying float y;varying float d;varying vec3 n,v;uniform float k;void main(){float e=pow(abs(dot(n,v)),1.7);float a=smoothstep(-4.9,0.,y);gl_FragColor=vec4(vec3(1.,.66,.33)*a*a*e*.16*k*exp(-d*.012)*smoothstep(1.,6.,d),1.);}'
  });
  const cg = new THREE.ConeGeometry(3.1, 4.9, 18, 1, true);
  cg.translate(0, -2.45, 0);
  const cone = new THREE.InstancedMesh(cg, coneMat, n),
    gp = [];
  lampPos.forEach(([x, z, y], i) => {
    Q.setFromAxisAngle(Y, -y);
    M.compose(new THREE.Vector3(x, 0, z), Q, S);
    A.setMatrixAt(i, M);
    const hx = x + Math.cos(y) * 0.95,
      hz = z + Math.sin(y) * 0.95;
    M.makeTranslation(hx, 4.95, hz);
    bulb.setMatrixAt(i, M);
    cone.setMatrixAt(i, M);
    gp.push(hx, 4.95, hz);
  });
  for (const m of [A, bulb, cone]) {
    m.frustumCulled = false;
    scene.add(m);
  }
  cone.layers.set(1);
  A.castShadow = true;
  const gc = document.createElement('canvas');
  gc.width = gc.height = 128;
  const c = gc.getContext('2d'),
    gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,235,200,1)');
  gr.addColorStop(0.12, 'rgba(255,190,110,.55)');
  gr.addColorStop(0.4, 'rgba(255,150,70,.12)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = gr;
  c.fillRect(0, 0, 128, 128);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
  lampGlow = new THREE.Points(
    pg,
    new THREE.PointsMaterial({
      map: new THREE.CanvasTexture(gc),
      size: 5.5,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: '#ffb068',
      opacity: 0.75
    })
  );
  lampGlow.frustumCulled = false;
  scene.add(lampGlow);
}
function treesMesh(M, scene) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  x.strokeStyle = '#2a2118';
  for (let i = 0; i < 26; i++) {
    const a = R() * 6.28,
      l = 120 + R() * 110;
    x.lineWidth = 1.5 + R() * 2;
    x.beginPath();
    x.moveTo(256, 256);
    x.quadraticCurveTo(256 + Math.cos(a + 0.3) * l * 0.5, 256 + Math.sin(a + 0.3) * l * 0.5, 256 + Math.cos(a) * l, 256 + Math.sin(a) * l);
    x.stroke();
    for (let k = 0; k < 46; k++) {
      const f = 0.25 + R() * 0.85,
        w = (R() - 0.5) * 74 * f,
        px = 256 + Math.cos(a) * l * f - Math.sin(a) * w,
        py = 256 + Math.sin(a) * l * f + Math.cos(a) * w,
        v = 46 + R() * 74,
        s = 6 + R() * 6;
      if (Math.hypot(px - 256, py - 256) > 246) continue;
      x.fillStyle = `rgb(${(v * 0.78) | 0},${v | 0},${(v * 0.42) | 0})`;
      x.save();
      x.translate(px, py);
      x.rotate(R() * 6);
      x.beginPath();
      x.moveTo(-s, 0);
      x.quadraticCurveTo(0, -s * 0.75, s, 0);
      x.quadraticCurveTo(0, s * 0.75, -s, 0);
      x.fill();
      x.restore();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const lm = lit(new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.85 }), {
    key: 'leaf',
    k: '1.6',
    snow: 1,
    color:
      'if(uHi>.5){float lv=vn(vWP.xz*1.7+vWP.y*1.3);diffuseColor.rgb*=mix(vec3(.8,.85,.7),vec3(1.35,1.25,.9),lv);gEmi+=diffuseColor.rgb*uDay*(.1+.22*smoothstep(4.,8.5,vWP.y));}'
  });
  leafMat = lm;
  const pos = [],
    nor = [],
    uv = [],
    ind = [],
    nv = new THREE.Vector3();
  for (let i = 0; i < 17; i++) {
    const ph = i * 2.4,
      cy = 1 - (2 * (i + 0.5)) / 17,
      cr = Math.sqrt(1 - cy * cy),
      o = new THREE.Vector3(Math.cos(ph) * cr * 1.55, 6 + cy * 1.9, Math.sin(ph) * cr * 1.55),
      r = 1.45 + R() * 0.5,
      u = new THREE.Vector3(R() - 0.5, (R() - 0.5) * 0.8, R() - 0.5).normalize(),
      v = new THREE.Vector3(R() - 0.5, R() + 0.2, R() - 0.5);
    v.addScaledVector(u, -v.dot(u)).normalize();
    const b = pos.length / 3;
    for (const [p, q] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ]) {
      nv.copy(o)
        .addScaledVector(u, p * r)
        .addScaledVector(v, q * r);
      pos.push(nv.x, nv.y, nv.z);
      nv.y -= 5.2;
      nv.normalize();
      nor.push(nv.x, nv.y, nv.z);
      uv.push((p + 1) / 2, (q + 1) / 2);
    }
    ind.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  cg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  cg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  cg.setIndex(ind);
  const tg = new Geo();
  tg.cone(0, 0, 0.26, 0, 5, 6, col('#2a221b'), 0, 0.13, 7);
  const trunk = tg.mesh(propMat).geometry,
    bk = new Map();
  for (let i = 0; i < M.trees.length; i += 2) {
    const k = Math.floor(M.trees[i] / 220) + ',' + Math.floor(M.trees[i + 1] / 220);
    (bk.get(k) || bk.set(k, []).get(k)).push([M.trees[i], M.trees[i + 1]]);
  }
  const m = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    Y = new THREE.Vector3(0, 1, 0);
  for (const L of bk.values()) {
    const a = new THREE.InstancedMesh(cg, lm, L.length),
      b = new THREE.InstancedMesh(trunk, propMat, L.length);
    L.forEach(([px, pz], i) => {
      const s = 0.7 + R() * 0.75;
      Q.setFromAxisAngle(Y, R() * 6);
      m.compose(new THREE.Vector3(px, 0, pz), Q, new THREE.Vector3(s, s * (0.9 + R() * 0.3), s));
      a.setMatrixAt(i, m);
      b.setMatrixAt(i, m);
    });
    a.computeBoundingSphere();
    b.computeBoundingSphere();
    a.castShadow = true;
    scene.add(a, b);
    lod.push([a, a.boundingSphere.center, 380], [b, a.boundingSphere.center, 300]);
  }
}
export let rainMesh;
function rain(scene) {
  const n = 4200,
    p = [],
    e = [];
  for (let i = 0; i < n; i++) {
    const a = R(),
      b = R(),
      c = R();
    p.push(a, b, c, a, b, c);
    e.push(0, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('e', new THREE.Float32BufferAttribute(e, 1));
  rainMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { ...U, c: { value: new THREE.Vector3() }, k: { value: 1 } },
    vertexShader: `attribute float e;uniform vec3 c;uniform float uTime,uLamp,uSnow;uniform sampler2D uLM;varying float a;void main(){vec3 S=vec3(34.,16.,34.);vec3 q=position*S;q.y-=uTime*mix(17.,1.5,uSnow)*(.85+.3*position.x);q.x-=uTime*mix(2.,.4,uSnow);q.x+=uSnow*sin(uTime*.9+position.z*40.)*.35;vec3 o=c-S*.5;q=mod(q-o,S)+o;q.y+=e*mix(.55,.045,uSnow);q.x+=e*mix(.07,.045,uSnow);vec3 L=texture2D(uLM,(q.xz-vec2(${X0}.,${Z0}.))/vec2(${GW}.,${GH}.)).rgb;a=.1+L.r*uLamp*.55*exp(-abs(q.y-3.)*.2);a*=1.+uSnow*2.2;if(q.y<0.)a=0.;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
    fragmentShader: 'varying float a;uniform float k;void main(){gl_FragColor=vec4(vec3(.62,.66,.75)*a*k,1.);}'
  });
  rainMesh = new THREE.LineSegments(g, rainMat);
  rainMesh.frustumCulled = false;
  rainMesh.layers.set(1);
  scene.add(rainMesh);
}
/* ---------- napisy, wnętrza ---------- */
export const signs = []; // zebrane napisy, rysuje je szyldy.js jedną siatką
export function sign(scene, text, b, { y = 3.6, c = '#ff3b2f', w = 4.5, bg = 'rgba(0,0,0,0)', neon = 1 } = {}) {
  if (!signs.gotowe) {
    signs.push({ t: text, d: b.door || b, y, c, w, bg, neon });
    return;
  }
  const d = b.door || b,
    cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 96;
  const x = cv.getContext('2d');
  x.fillStyle = bg;
  x.fillRect(0, 0, 512, 96);
  x.font = '700 64px Anton, Impact, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const f = Math.min(1, 480 / x.measureText(text).width);
  x.setTransform(f, 0, 0, f, 256, 52);
  if (neon) {
    x.shadowColor = c;
    x.shadowBlur = 16;
  }
  x.fillStyle = c;
  x.fillText(text, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, (w * 96) / 512),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, color: neon ? new THREE.Color(2.4, 2.4, 2.4) : new THREE.Color(0.5, 0.5, 0.5) })
  );
  m.position.set(d.wx + d.nx * 0.15, y, d.wz + d.nz * 0.15);
  m.rotation.y = Math.atan2(d.nx, d.nz);
  scene.add(m);
  if (neon) {
    const q = new THREE.Color(c);
    build.glow(d.x, d.z, 9, `${(q.r * 255) | 0},${(q.g * 255) | 0},${(q.b * 255) | 0}`, 0.4);
  }
  return m;
}
export function makeRoom(scene, x0, z0, x1, z1, wallC, doorway) {
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) solid[idx(x + 0.5, z + 0.5)] = 0;
  const g = new Geo(),
    c = col(wallC),
    w = x1 - x0,
    d = z1 - z0;
  g.box((x0 + x1) / 2, (z0 + z1) / 2, w, d, 0, 0.02, 0, col('#4c4740'), 7);
  g.wall(x0, z0, x1, z0, 0, 3.2, c, 7, 0.3, [0, 0, 1]);
  g.wall(x0, z0, x0, z1, 0, 3.2, c, 7, 0.5, [1, 0, 0]);
  g.wall(x1, z0, x1, z1, 0, 3.2, c, 7, 0.7, [-1, 0, 0]);
  g.wall(x0, z1, x1, z1, 0, 0.5, c, 7, 0.7, [0, 0, -1]);
  const m = g.mesh(facadeMat);
  m.receiveShadow = true;
  scene.add(m);
  build.glow((x0 + x1) / 2, (z0 + z1) / 2, 9, '255,190,110', 0.9);
  return g;
}
export function prop(scene, f, cast = true) {
  const g = new Geo();
  f(g, col);
  const m = g.mesh(facadeMat);
  m.castShadow = cast;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}
