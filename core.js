// Rdzeń: scena, render, gracz, aktorzy, auta, MO, czas, zapis.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import * as W from './world.js';
import { POJ, LAKIER, ruch } from './pojazdy.js';
import { car, lights, CARN, skinMat } from './models.js';
import { person, animate } from './people.js';
import * as Snd from './audio.js';
import { $, ui, toast, ask, comicPage, comicKadr } from './ui.js';
const { S } = Snd,
  { U } = W,
  V3 = THREE.Vector3;
export const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)),
  pickR = a => a[(Math.random() * a.length) | 0],
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const angd = (a, b) => {
  let d = (b - a) % 6.28319;
  if (d > Math.PI) d -= 6.28319;
  if (d < -Math.PI) d += 6.28319;
  return d;
};

/* ---------- zapis ---------- */
const KEY = 'sekrety-wolowa-1';
export const fresh = () => ({
  v: 1,
  m: 0,
  money: 60,
  inv: { papierosy: 1 },
  xp: { skr: 0, wlam: 0, jazda: 0, walka: 0, gadka: 0, foto: 0 },
  crew: {},
  rep: { tory: 0, mlyn: 0, zamek: 0 },
  town: 0,
  clips: [],
  photos: [],
  film: 0,
  plan: {},
  council: {},
  fl: {},
  t: 22 * 60,
  day: 18,
  hp: 100,
  look: 'plaszcz',
  stats: { ko: 0, jobs: 0 }
});
export let s = fresh();
/* zapis może przyjść z cudzego kodu, a jego napisy trafiają do okien gry: bez znaków HTML, bez kluczy prototypu, z typami jak w świeżej grze */
export function czysc(d) {
  const tx = t => t.replace(/[<>"`]/g, ''),
    cz = (q, g) => {
      if (typeof q === 'string') return tx(q);
      if (!q || typeof q !== 'object') return q;
      if (g > 30) return null;
      if (Array.isArray(q)) return q.map(x => cz(x, g + 1));
      const o = {};
      for (const k of Object.keys(q)) if (!['__proto__', 'constructor', 'prototype'].includes(k)) o[tx(k)] = cz(q[k], g + 1);
      return o;
    },
    typ = x => (Array.isArray(x) ? 'lista' : x === null ? 'nic' : typeof x),
    w = cz(d, 0),
    f = fresh();
  for (const k in f) if (k in w && typ(w[k]) !== typ(f[k])) delete w[k];
  return w;
}
export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}
export function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.v === 1) {
      s = { ...fresh(), ...czysc(d) };
      return true;
    }
  } catch {}
  return false;
}
export function reset() {
  s = fresh();
  G.nowaGra?.();
  shots.clear();
  save();
}
export const setS = d => {
  s = { ...fresh(), ...czysc(d) };
};
export const shots = new Map(); // id -> dataURL (tylko w tej sesji)
export const SK = { skr: 'Skradanie', wlam: 'Włamania', jazda: 'Jazda', walka: 'Walka', gadka: 'Gadka', foto: 'Fotografia' };
const lv0 = k => Math.min(5, Math.floor(Math.sqrt((s.xp[k] || 0) / 35)));
export const lvl = k => clamp(lv0(k) + (G.bonus?.(k) || 0) - (G.kara?.() || 0), 0, 5); // bonus: aktywny bohater, kara: głód, sen, kac
export function xp(k, n) {
  const a = lv0(k);
  s.xp[k] += n;
  if (lv0(k) > a) {
    toast(`${SK[k]}: poziom ${lv0(k)}`);
    S.good();
  }
}
export function cash(n, why) {
  s.money = Math.max(0, s.money + n);
  S.cash();
  if (n < 0) G.wydatek?.(-n);
  toast(`${n > 0 ? '+' : '−'}${Math.abs(n)} zł${why ? ', ' + why : ''}`);
}
export const has = (k, n = 1) => (s.inv[k] || 0) >= n;
export function give(k, n = 1) {
  s.inv[k] = (s.inv[k] || 0) + n;
  if (s.inv[k] <= 0) delete s.inv[k];
}
export function crewXp(n) {
  for (const k in s.crew) {
    const a = clv(k);
    s.crew[k] += n;
    if (clv(k) > a) toast(`${CREW[k]}: poziom ${clv(k)}`);
  }
}
export const CREW = { benek: 'Benek, kierowca', lampa: 'Lampa, elektryk', lewar: 'Lewar, ślusarz', stach: 'Stach, rymarz' },
  clv = k => (s.crew[k] === undefined ? 0 : 1 + Math.min(4, Math.floor(s.crew[k] / 60)));

/* ---------- scena ---------- */
export const G = {
  p: null,
  actors: [],
  cars: [],
  spots: [],
  targets: [],
  stars: 0,
  seen: 0,
  keys: {},
  camYaw: 2.4,
  camP: 0.16,
  time: 0,
  slow: 1,
  hold: false,
  traffic: 1,
  peds: 1,
  story: null,
  job: null,
  zone: null,
  ready: false,
  on: false,
  q: 2,
  reveal: 0
};
export let R, scene, cam;
let comp, grade, bloom, refRT, refCam, sun, hemi, moonL, lampL, headL, headP, sky, warm;
export function initScene() {
  R = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: false, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.NoToneMapping;
  R.info.autoReset = false;
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#0c1017', 0.0095);
  cam = new THREE.PerspectiveCamera(56, 1, 0.12, 460);
  cam.layers.enable(1);
  scene.add(cam);
  hemi = new THREE.HemisphereLight('#51617c', '#15120e', 0.55);
  moonL = new THREE.DirectionalLight('#7d95c4', 0.55);
  moonL.castShadow = true;
  moonL.shadow.mapSize.set(2048, 2048);
  const c = moonL.shadow.camera;
  c.left = c.bottom = -48;
  c.right = c.top = 48;
  c.near = 1;
  c.far = 190;
  moonL.shadow.bias = -0.0006;
  moonL.shadow.normalBias = 0.06;
  scene.add(hemi, moonL, moonL.target);
  lampL = new THREE.SpotLight('#ffb36a', 0, 24, 1.15, 0.7, 1.4);
  lampL.castShadow = true;
  lampL.shadow.mapSize.set(1024, 1024);
  lampL.shadow.bias = -0.002;
  lampL.shadow.camera.near = 0.6;
  scene.add(lampL, lampL.target);
  headL = new THREE.SpotLight('#ffe2b0', 0, 60, 0.52, 0.6, 1.1);
  headL.castShadow = false;
  headP = headL.clone();
  scene.add(headL, headL.target, headP, headP.target);
  warm = new THREE.PointLight('#ff9a50', 0, 9, 1.6);
  scene.add(warm);
  sky = new THREE.Mesh(
    new THREE.SphereGeometry(440, 24, 14),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { t: U.uTime, d: U.uDay, f: { value: scene.fog.color }, sd: { value: new THREE.Vector3(0, 1, 0) }, g: { value: 0 }, w: { value: 1 } },
      vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform float t,d,g,w;uniform vec3 f,sd;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}
void main(){vec3 r=normalize(v);float y=max(r.y,.0);vec2 p=r.xz/(y+.12)*1.3+t*.012;float c=n(p)*.5+n(p*2.1)*.3+n(p*4.3)*.2;vec3 a=mix(f*1.15,vec3(.012,.017,.03),smoothstep(0.,.5,y));a+=vec3(.045,.05,.065)*smoothstep(.4,.8,c)*smoothstep(.0,.3,y);float m=dot(r,normalize(vec3(-.55,.42,-.6)));a+=vec3(.7,.76,.9)*(smoothstep(.9993,.9995,m)*1.4+pow(max(m,0.),260.)*.35+pow(max(m,0.),30.)*.09)*smoothstep(.75,.35,c);float sm=max(dot(r,sd),0.);vec3 cs=mix(vec3(1.,.93,.8),vec3(1.4,.52,.18),g);vec3 cl=mix(f*1.25,mix(vec3(.17,.3,.52),vec3(.3,.33,.37),w),smoothstep(0.,.45,y));float cd=smoothstep(mix(.52,.2,w),mix(.75,.6,w),c);vec3 b=mix(cl,mix(vec3(.78,.78,.76),vec3(.36,.38,.41),w)*(.7+.5*c),cd*smoothstep(.0,.12,y)*.85);b+=cs*(pow(sm,900.)*9.+pow(sm,12.)*.28)*(1.-w*.85);float hz=1.-smoothstep(0.,.42,y);vec3 dk=vec3(.62,.2,.07)*hz*(.35+.65*pow(sm,2.))*g*(1.-w*.45);a+=dk*(.7+.6*c);b=mix(b,b*vec3(1.05,.72,.55),g)+dk;gl_FragColor=vec4(mix(a,b,d),1.);}`
    })
  );
  sky.renderOrder = -20;
  sky.frustumCulled = false;
  scene.add(sky);
  refRT = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType });
  refCam = new THREE.PerspectiveCamera();
  U.uRef.value = refRT.texture;
  comp = new EffectComposer(R, new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 }));
  comp.addPass(new RenderPass(scene, cam));
  bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.65, 0.85);
  comp.addPass(bloom);
  /* jeden piksel NaN albo Inf poświata rozlałaby w czarny prostokąt na pół ekranu: odsiej go, zanim się rozmyje */
  {
    const m = bloom.materialHighPassFilter,
      a = 'vec4 texel = texture2D( tDiffuse, vUv );';
    if (!m.fragmentShader.includes(a)) console.error('bloom: brak miejsca na filtr');
    m.fragmentShader = m.fragmentShader.replace(
      a,
      a + ' if (!(dot(texel.rgb, vec3(1.)) < 1e4) || any(isnan(texel))) texel = vec4(0.); texel = clamp(texel, 0., 200.);'
    );
  }
  grade = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      t: U.uTime,
      sl: { value: 0 },
      sat: { value: 0.62 },
      ex: { value: 1.25 },
      hi: { value: 1 },
      px: { value: new THREE.Vector2(1 / 1280, 1 / 720) }
    },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float t,sl,sat,ex,hi;uniform vec2 px;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec4 cz(vec4 c){return any(isnan(c))||any(isinf(c))?vec4(0.):clamp(c,0.,200.);}
void main(){vec2 q=u-.5;float r=dot(q,q);vec2 ca=q*r*(.004+sl*.03);vec3 c=vec3(cz(texture2D(tDiffuse,u+ca)).r,cz(texture2D(tDiffuse,u)).g,cz(texture2D(tDiffuse,u-ca)).b);
if(hi>.5){/* lekkie wyostrzenie; ograniczone, żeby światła nie miały obwódek */vec3 a=cz(texture2D(tDiffuse,u+vec2(px.x,0.))).rgb,b=cz(texture2D(tDiffuse,u-vec2(px.x,0.))).rgb,d=cz(texture2D(tDiffuse,u+vec2(0.,px.y))).rgb,e=cz(texture2D(tDiffuse,u-vec2(0.,px.y))).rgb;vec3 mn=min(min(a,b),min(d,e)),mx=max(max(a,b),max(d,e));c=clamp(c+(c-(a+b+d+e)*.25)*.55,min(mn,c),max(mx,c));}
c*=ex;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);float l=dot(c,vec3(.3,.59,.11));float red=smoothstep(.06,.3,c.r-max(c.g,c.b));c=mix(vec3(l),c,mix(sat,1.15,red)*(1.-sl*.5));c+=vec3(-.008,.002,.014)*(1.-l);c=pow(max(c,vec3(0.)),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.42);c*=1.-r*(.95+sl);c+=(h(u*vec2(1920.,1080.)+fract(t)*91.)-.5)*.045;gl_FragColor=vec4(c,1.);}`
  });
  comp.addPass(grade);
  addEventListener('resize', size);
  size();
}
export function quality(q) {
  G.q = q;
  U.uRefOn.value = q > 0 ? 1 : 0;
  U.uHi.value = grade.uniforms.hi.value = q > 1 ? 1 : 0;
  {
    const S = q > 1 ? 2048 : 1536;
    if (moonL.shadow.mapSize.x !== S) {
      moonL.shadow.mapSize.set(S, S);
      moonL.shadow.map?.dispose();
      moonL.shadow.map = null;
    }
  }
  R.shadowMap.enabled = q > 0;
  bloom.enabled = true;
  scene.traverse(o => {
    if (o.material) o.material.needsUpdate = true;
  });
  size();
}
function size() {
  const w = innerWidth,
    h = innerHeight,
    pr = Math.min(devicePixelRatio || 1, [0.65, 1, 1.5][G.q]);
  R.setPixelRatio(pr);
  R.setSize(w, h, false);
  comp.setPixelRatio(pr);
  comp.setSize(w, h);
  grade.uniforms.px.value.set(1 / (w * pr), 1 / (h * pr));
  const k = G.q > 1 ? 0.5 : 0.33;
  refRT.setSize(Math.max(8, (w * pr * k) | 0), Math.max(8, (h * pr * k) | 0));
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
}
const mr = new V3(),
  md = new V3(),
  mu = new V3();
export function render() {
  if (cam.position.x > 1340) {
    const k = G.rooms?.view(cam.position);
    if (k) {
      R.info.reset();
      cam.updateMatrixWorld();
      G.rooms.draw(k, { moonL, lampL, headL, warm, hemi, grade, go: () => comp.render() });
      return;
    }
  } else G.rooms?.idle(); // pomieszczenie zamiast miasta (rooms.js)
  R.info.reset();
  cam.updateMatrixWorld();
  sky.position.copy(cam.position);
  W.rainMat.uniforms.c.value.copy(cam.position);
  W.updateLod(cam.position.x, cam.position.z);
  if (G.q > 0) {
    cam.getWorldDirection(md);
    mu.set(0, 1, 0).applyQuaternion(cam.quaternion);
    mr.copy(cam.position);
    refCam.position.set(mr.x, -mr.y, mr.z);
    refCam.up.set(-mu.x, mu.y, -mu.z);
    refCam.lookAt(mr.x + md.x, -mr.y - md.y, mr.z + md.z);
    refCam.projectionMatrix.copy(cam.projectionMatrix);
    refCam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    refCam.updateMatrixWorld();
    U.uRM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(refCam.projectionMatrix).multiply(refCam.matrixWorldInverse);
    const sh = R.shadowMap.autoUpdate;
    R.shadowMap.autoUpdate = false;
    U.uRef.value = null;
    sky.position.set(mr.x, 0, mr.z);
    R.setRenderTarget(refRT);
    R.clear();
    R.render(scene, refCam);
    R.setRenderTarget(null);
    U.uRef.value = refRT.texture;
    R.shadowMap.autoUpdate = sh;
    sky.position.copy(cam.position);
  }
  comp.render();
}
let lampI = -1;
export function placeLights(x, z, dt = 1) {
  const n = U.uDay.value,
    a = ((s.t / 60 - 5) / 16) * Math.PI,
    w = G.rain ?? 1,
    g = G.dusk || 0;
  if (n > 0.02) {
    const el = Math.max(0.16, Math.sin(a));
    SD.set(Math.cos(a) * 0.9, el, -0.45).normalize();
  } else SD.set(-0.55, 0.73, -0.6).normalize();
  moonL.position.set(x + SD.x * 105, SD.y * 105, z + SD.z * 105);
  moonL.target.position.set(x, 0, z);
  sky.material.uniforms.sd.value.copy(SD);
  hemi.intensity = 1.25 + n * 1.5;
  hemi.color.setRGB(0.3 + n * 0.32, 0.37 + n * 0.33, 0.5 + n * 0.36);
  moonL.intensity = 1.15 * (1 - n) + n * (4.4 - w * 3.2);
  moonL.color.setRGB(0.49 + n * 0.51, 0.58 + n * (0.34 - g * 0.36), 0.77 - n * (0.02 + g * 0.5));
  let b = -1,
    bd = 900;
  for (let i = 0; i < W.lampPos.length; i++) {
    const l = W.lampPos[i],
      d = (l[0] - x) ** 2 + (l[1] - z) ** 2;
    if (d < bd) {
      bd = d;
      b = i;
    }
  }
  const tgt = b >= 0 ? 60 * (1 - n) : 0;
  if (b !== lampI) {
    lampL.intensity -= dt * 260;
    if (lampL.intensity <= 0) {
      lampL.intensity = 0;
      lampI = b;
      if (b >= 0) {
        const l = W.lampPos[b];
        lampL.position.set(l[0] + Math.cos(l[2]) * 0.95, 4.8, l[1] + Math.sin(l[2]) * 0.95);
      }
    }
  } else lampL.intensity += (tgt - lampL.intensity) * Math.min(1, dt * 5);
  if (b >= 0) lampL.target.position.set(lampL.position.x + (x - lampL.position.x) * 0.35, 0, lampL.position.z + (z - lampL.position.z) * 0.35);
}
const SD = new V3(0, 1, 0),
  nz = q => {
    const i = Math.floor(q),
      f = q - i,
      h = k => {
        const v = Math.sin(k * 127.1 + 31.7) * 43758.5;
        return v - Math.floor(v);
      },
      u = f * f * (3 - 2 * f);
    return h(i) * (1 - u) + h(i + 1) * u;
  };
function dayNight() {
  const h = s.t / 60,
    d = clamp((h - 5) / 1.8, 0, 1) * (1 - clamp((h - 19.4) / 1.6, 0, 1)),
    ind = G.p?.indoor,
    g = Math.max(0, 1 - Math.abs(h - 6) / 1.5, 1 - Math.abs(h - 19.7) / 1.7),
    nw = clamp((nz((s.day * 24 + h) / 3.2) - 0.42) * 5, 0, 1),
    w = (G.rain = G.pogoda ?? Math.max(nw, (1 - d) * 0.75));
  G.dusk = g;
  sky.material.uniforms.g.value = g;
  sky.material.uniforms.w.value = w;
  U.uDay.value = d;
  U.uLamp.value = ind ? 1 : 1 - d * 0.97;
  U.uWin.value = h > 23.5 || h < 5 ? 0.1 : h > 17 || h < 7 ? 0.34 : 0.05;
  const c = scene.fog.color;
  c.setRGB(0.012 + d * (0.36 - w * 0.13), 0.017 + d * (0.4 - w * 0.14), 0.027 + d * (0.46 - w * 0.17));
  c.r += g * 0.1 * (1 - w * 0.5);
  c.g += g * 0.035;
  scene.fog.density = ind ? 0.002 : 0.0095 - d * (0.0066 - w * 0.003);
  W.headMat.color.setRGB(5 - d * 4.7, 3.3 - d * 3, 1.6 - d * 1.3);
  W.lampGlow.material.opacity = 0.75 * (1 - d);
  W.coneMat.uniforms.k.value = 1 - d;
  W.rainMat.uniforms.k.value = ind ? 0 : w > 0.3 ? w * (1 - d * 0.55) : 0;
  grade.uniforms.ex.value = 1.8 - d * 0.5;
  grade.uniforms.sat.value = 0.66 + d * 0.06 + g * 0.16;
}

/* ---------- aktorzy ---------- */
export class Actor {
  constructor(o, x, z, kind = 'ped') {
    Object.assign(this, {
      o,
      x,
      z,
      kind,
      yaw: rnd(6),
      hp: 40,
      v: 0,
      path: [],
      st: 'idle',
      cd: 0,
      al: 0,
      pose: {},
      lane: rnd(-1, 1),
      nerve: Math.random(),
      rp: 0,
      name: 'Przechodzień'
    });
    this.m = person(o);
    this.m.position.set(x, 0, z);
    scene.add(this.m);
    G.actors.push(this);
  }
  kill() {
    if (this.dead) return;
    this.dead = 1;
    scene.remove(this.m);
    this.m.traverse(q => {
      q.geometry?.dispose();
      q.skeleton?.dispose();
    });
    const i = G.actors.indexOf(this);
    if (i >= 0) G.actors.splice(i, 1);
  }
  step(tx, tz, sp, dt) {
    const dx = tx - this.x,
      dz = tz - this.z,
      d = Math.hypot(dx, dz);
    if (d < 0.05) {
      this.v = 0;
      return true;
    }
    this.yaw += angd(this.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 8);
    const q = Math.min(d, sp * dt),
      nx = this.x + (dx / d) * q,
      nz = this.z + (dz / d) * q;
    this.v = sp;
    if (W.free(nx, nz, 0.28) || !W.free(this.x, this.z, 0.28)) {
      this.x = nx;
      this.z = nz;
    } else if (W.free(nx, this.z, 0.28)) this.x = nx;
    else if (W.free(this.x, nz, 0.28)) this.z = nz;
    else {
      this.stuck = (this.stuck || 0) + dt;
      return this.stuck > 1.2 ? ((this.stuck = 0), true) : false;
    }
    return d < 0.7;
  }
  follow(sp, dt) {
    if (!this.path.length) {
      this.v = 0;
      return true;
    }
    const t = this.path[0];
    if (this.step(t[0], t[1], sp, dt)) this.path.shift();
    return !this.path.length;
  }
  chase(t, sp, dt) {
    if (t === G.p && t.y > 1.6) t = { x: t.gx ?? t.x, z: t.gz ?? t.z };
    const d = dist(this, t);
    if (d < 45 && W.los(this.x, this.z, t.x, t.z, 0.5)) {
      this.path = [];
      this.step(t.x, t.z, sp, dt);
    } else {
      this.rp -= dt;
      if (this.rp < 0) {
        this.rp = 0.9 + rnd(0.5);
        this.path = d < 130 ? W.gridPath(this.x, this.z, t.x, t.z) : [];
      }
      this.follow(sp, dt);
    }
    return d;
  }
  sees(t, range = 24, fov = 1.05) {
    const d = dist(this, t);
    if (t === G.p && G.mgla > G.time && d > 3 && Math.hypot(t.x - G.mgX, t.z - G.mgZ) < 9) return 0;
    if (d > range) return 0;
    const a = Math.abs(angd(this.yaw, Math.atan2(t.x - this.x, t.z - this.z)));
    if (a > fov && d > 2.2) return 0;
    return W.los(this.x, this.z, t.x, t.z, 1.4) ? 1 - (d / range) * 0.7 : 0;
  }
  hurt(n, by) {
    this.hp -= n;
    this.m.userData.punch = 0;
    S.hit();
    if (this.hp <= 0 && !this.down) this.ko(by);
  }
  ko(by) {
    this.down = 1;
    this.st = 'down';
    this.downT = 40;
    this.hostile = 0;
    S.thud();
    if (by) {
      s.stats.ko++;
      this.onko?.();
    }
  }
}
const COATS = ['#38342c', '#2a2c33', '#453a2c', '#4a4640', '#2e3830', '#50382c', '#33302e'],
  PN = ['Zdzichu', 'Marian', 'Bronek', 'Henryk', 'Józek', 'Kazik', 'Lucjan', 'Edek'],
  KN = ['Jadwiga', 'Krystyna', 'Zofia', 'Danuta', 'Helena', 'Barbara'];
export const look = (w = Math.random() < 0.42) =>
  w
    ? {
        woman: 1,
        coat: pickR(['#5a4038', '#4a4a58', '#6a5a44', '#54303a', '#3c4a48']),
        hat: pickR(['chusta', 'none', 'none']),
        scarf: pickR(['#7a2a24', '#8a7a52', '#3a4a60']),
        hair: pickR(['#2a1a10', '#5a3a1c', '#8a6a3a', '#1a1410'])
      }
    : {
        coat: pickR(COATS),
        pants: pickR(['#1d1e22', '#2a2520', '#24282a']),
        hat: pickR(['fedora', 'kaszkiet', 'kaszkiet', 'none', 'fedora']),
        hatC: pickR(['#26231f', '#3a332a', '#22252a']),
        long: Math.random() < 0.6,
        must: Math.random() < 0.35,
        fat: rnd(0.94, 1.18),
        hair: pickR(['#2a1a10', '#4a3420', '#55504a', '#1a1410'])
      };
export const LOOKS = {
  plaszcz: { coat: '#2c2925', hatC: '#1c1a18', pants: '#17181b', scarf: '#5a1210', skin: '#a9806a' },
  kombinezon: { coat: '#33465a', pants: '#33465a', hat: 'kaszkiet', hatC: '#2a3a4a', long: 0 },
  sanitariusz: { coat: '#c9c4b6', pants: '#c9c4b6', hat: 'none', long: 1 },
  garnitur: { coat: '#26282e', pants: '#26282e', hatC: '#33363c', long: 0, scarf: '#4a0f10' },
  kolejarz: { coat: '#1f2a3a', pants: '#1f2a3a', hat: 'kaszkiet', hatC: '#1b2431', long: 0 },
  strazak: { coat: '#3a3222', pants: '#2a2618', hat: 'kaszkiet', hatC: '#7a1c14', long: 1, scarf: '#c9b88a' }
};
export const LOOKN = {
  plaszcz: 'Płaszcz i kapelusz',
  kombinezon: 'Kombinezon montera',
  sanitariusz: 'Fartuch sanitariusza',
  garnitur: 'Garnitur urzędnika',
  kolejarz: 'Mundur kolejarza',
  strazak: 'Kurtka strażaka'
};
export const MO = { coat: '#46525c', pants: '#2b333b', hat: 'mo', long: 1 },
  KLAW = { coat: '#3e4238', pants: '#2c2f28', hat: 'mo', long: 1 };
export function dress(k) {
  s.look = k;
  G.akt = null;
  const p = G.p,
    v = p.m?.visible ?? true;
  if (p.m) scene.remove(p.m);
  p.m = person({ ...LOOKS[k], ...(s.wl || {}) });
  p.m.visible = v;
  scene.add(p.m);
  ui.pc = null;
}

/* ---------- gracz ---------- */
export function spawnPlayer(x, z) {
  G.p = { x, z, yaw: 0, v: 0, hp: s.hp, cr: false, car: null, path: [], noise: 0, vis: 0, cd: 0, st: 100 };
  dress(s.look);
  tele(x, z);
}
export function tele(x, z, yaw) {
  const p = G.p;
  if (p.car) exitCar(true);
  [p.x, p.z] = W.nearFree(x, z);
  p.path = [];
  p.indoor = x > 1340;
  if (yaw !== undefined) {
    p.yaw = yaw;
    G.camYaw = yaw + Math.PI;
  }
  p.y = 0;
  G.zejdz?.();
  p.m.position.set(p.x, 0, p.z);
}
export async function fade(fn) {
  $('#fade').style.opacity = 1;
  await wait(480);
  await fn?.();
  await wait(150);
  $('#fade').style.opacity = 0;
  await wait(300);
}
export const wait = ms => new Promise(r => setTimeout(r, ms));
const K = c => G.keys[c];
function playerFoot(dt) {
  if (G.wspin?.(dt)) return;
  pilnujCelu(dt);
  const p = G.p;
  let ix = (K('KeyD') || K('ArrowRight') ? 1 : 0) - (K('KeyA') || K('ArrowLeft') ? 1 : 0),
    iz = (K('KeyW') || K('ArrowUp') ? 1 : 0) - (K('KeyS') || K('ArrowDown') ? 1 : 0),
    run = K('ShiftLeft') || K('ShiftRight') || p.runTo,
    mx = 0,
    mz = 0,
    mv = false;
  const an = G.an;
  if (an) {
    ix = an.x;
    iz = an.y;
  }
  if (ix || iz) {
    p.path = [];
    p.runTo = 0;
    p.goal = null;
    const s1 = Math.sin(G.camYaw),
      c1 = Math.cos(G.camYaw);
    mx = -s1 * iz + c1 * ix;
    mz = -c1 * iz - s1 * ix;
    const l = Math.hypot(mx, mz);
    mx /= l;
    mz /= l;
    mv = true;
  } else if (p.path.length) {
    const t = p.path[0],
      dx = t[0] - p.x,
      dz = t[1] - p.z,
      l = Math.hypot(dx, dz);
    if (l < 0.45) {
      p.path.shift();
      if (!p.path.length && !p.goal) p.runTo = 0;
    } else {
      mx = dx / l;
      mz = dz / l;
      mv = true;
    }
  }
  let sp = p.ogl > 0 ? 0.7 : p.gar ? 1.6 : p.cr ? 1.75 + lvl('skr') * 0.12 : run && p.st > 0 ? 5.9 : 3.1;
  if (an && !run) sp *= 0.42 + 0.58 * Math.min(1, an.m * 1.25);
  if (p.carry) sp *= 0.72;
  if (G.hula > G.time && !p.cr && !p.indoor) {
    sp = 9;
    p.st = 100;
  }
  if (!mv) sp = 0;
  if (run && mv && !p.cr) p.st -= dt * 5;
  else p.st = Math.min(100, p.st + dt * 14);
  if (p.st <= 0) p.st = 0;
  p.v += (sp - p.v) * Math.min(1, dt * 10);
  if (mv) {
    p.yaw += angd(p.yaw, Math.atan2(mx, mz)) * Math.min(1, dt * 11);
    const q = p.v * dt,
      nx = p.x + mx * q,
      nz = p.z + mz * q;
    if (W.free(nx, nz, 0.33)) {
      p.x = nx;
      p.z = nz;
    } else if (W.free(nx, p.z, 0.33)) p.x = nx;
    else if (W.free(p.x, nz, 0.33)) p.z = nz;
    else if (p.path.length) {
      p.stk = (p.stk || 0) + dt;
      if (p.stk > 0.8) {
        p.path = [];
        p.stk = 0;
      }
    }
  }
  for (const a of G.actors)
    if (!a.down && !a.ghost) {
      const dx = p.x - a.x,
        dz = p.z - a.z,
        d = Math.hypot(dx, dz);
      if (d < 0.55 && d > 0.01) {
        const q = (0.55 - d) / d;
        if (W.free(p.x + dx * q, p.z + dz * q, 0.3)) {
          p.x += dx * q;
          p.z += dz * q;
        }
      }
    }
  G.omin?.(p, 0);
  p.stepT = (p.stepT || 0) + p.v * dt;
  if (p.stepT > (run ? 2.1 : 1.35)) {
    p.stepT = 0;
    S.step(p.cr ? 0.25 : run ? 1.1 : 0.6);
  }
  p.noise = p.v < 0.3 ? 0 : p.cr ? 1.6 : run ? 13 : 5;
  p.noise *= 1 - lvl('skr') * 0.09;
  if (G.cicho > G.time) p.noise = 0;
  if (G.hula > G.time && mv) p.noise = Math.max(p.noise, 9);
  p.cd -= dt;
  p.m.position.set(p.x, 0, p.z);
  p.m.rotation.y = p.yaw;
  animate(p.m, dt, p.v, {
    crouch: p.cr,
    fight: (p.cd > -1.4 && p.cd < 0.7 && p.foe) || p.gar,
    garda: p.gar,
    celuj: p.celT > G.time ? p.celR || 1 : 0,
    photo: G.photo
  });
}
/* ---------- auta ---------- */
export class Car {
  constructor(type, x, z, yaw = 0, o = {}) {
    Object.assign(this, { type, x, z, yaw, v: 0, hp: 100, q: [], ai: null, ...o });
    this.m = car(type, o.color);
    this.m.position.set(x, 0, z);
    this.m.rotation.y = yaw;
    scene.add(this.m);
    G.cars.push(this);
  }
  kill() {
    this.dead = 1;
    scene.remove(this.m);
    const i = G.cars.indexOf(this);
    if (i >= 0) G.cars.splice(i, 1);
    G.zalogaPrecz?.(this);
    this.zsiad();
  }
  zsiad() {
    const d = this.drv;
    if (!d) return;
    this.drv = null;
    scene.remove(d);
    d.traverse(q => {
      q.geometry?.dispose();
      q.skeleton?.dispose();
    });
  }
  /* cały obrys auta co pół metra: 1 = przód, -1 = tył, 0 = wolne */
  hit(x, z, yaw) {
    const s1 = Math.sin(yaw),
      c1 = Math.cos(yaw),
      L = this.m.userData.L,
      w = this.m.userData.W;
    for (let i = 0; i <= 8; i++) {
      const f = L - (this.skr || 0) - (i * (2 * L - (this.skr || 0))) / 8,
        kr = i === 0 || i === 8;
      for (const e of kr ? [-w, -w / 2, 0, w / 2, w] : [-w, w]) {
        const X = x + s1 * f + c1 * e,
          Y = z + c1 * f - s1 * e;
        if (W.solidAt(X, Y)) {
          this.hx = X;
          this.hz = Y;
          return f > 0 ? 1 : -1;
        }
      }
    }
    return 0;
  }
  /* zakleszczone w murze: najbliższe wolne miejsce, nigdy na wskroś */
  wypchnij() {
    for (let R = 0.15; R < 14; R += R < 1.5 ? 0.15 : 0.5)
      for (let a = 0; a < 16; a++) {
        const x = this.x + Math.cos(a * 0.3927) * R,
          z = this.z + Math.sin(a * 0.3927) * R;
        if (!this.hit(x, z, this.yaw)) {
          this.x = x;
          this.z = z;
          return true;
        }
      }
    return false;
  }
  /* ruch z murem: 1 = przejechał, inaczej siła uderzenia */
  rusz(y, dt) {
    if (this.hit(this.x, this.z, this.yaw)) {
      this.v = clamp(this.v, -1, 1);
      this.wypchnij();
      return 1;
    }
    const go = (y, v, l = 0) => {
      const nx = this.x + (Math.sin(y) * v + Math.cos(y) * l) * dt,
        nz = this.z + (Math.cos(y) * v - Math.sin(y) * l) * dt,
        h = this.hit(nx, nz, y);
      if (!h) {
        this.x = nx;
        this.z = nz;
        this.yaw = y;
      }
      return h;
    };
    const vl = this.vl || 0;
    let h = go(y, this.v, vl);
    if (!h) return 1;
    if (Math.abs(vl) > 0.3) {
      this.vl = vl * -0.15;
      this.wr = (this.wr || 0) * -0.4;
      h = go(y, this.v);
      if (!h) {
        this.bum(Math.abs(vl), 1);
        this.v *= 0.92;
        return 1;
      }
    }
    let ex = 0,
      ez = 0;
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++)
        if (W.solidAt(this.hx + i * 0.8, this.hz + j * 0.8)) {
          ex -= i;
          ez -= j;
        }
    const el = Math.hypot(ex, ez),
      wp = el ? Math.abs(Math.sin(y) * ex + Math.cos(y) * ez) / el : 1,
      f = Math.abs(this.v) * wp; /* wp: 1 = czołowo, 0 = wzdłuż ściany */
    if (wp < 0.62)
      for (const a of [0.12, 0.28, 0.5])
        for (const k of [1, -1])
          if (!go(y + a * k, this.v * Math.cos(a))) {
            this.v *= Math.sqrt(1 - wp * wp * 0.8);
            if (f > 1.5) this.bum(f, h);
            return 1;
          }
    this.v *= f > 6 ? -0.08 : -0.22;
    this.bum(f, h);
    return 0;
  }
  /* mur wygrywa zawsze: energia rośnie z kwadratem prędkości */
  bum(f, h) {
    if (f < 1.5 || G.time - (this.bT || -1) < 0.25) return;
    this.bT = G.time;
    const ja = this === G.p.car;
    S.crash(Math.min(1, f / 14));
    this.hp -= sila(f) * (this.ai ? 0.25 : G.trud?.('auto') || 1);
    G.stluczka?.(this, f, h);
    if (!ja) return;
    G.shake = Math.min(0.6, f * 0.035);
    if (f > 7) damage((f - 7) * 3.6);
    if (this.hp <= 0 && !this.brk) {
      this.brk = 1;
      this.v = 0;
      toast(
        pickR(['Budynek: 1, samochód: 0. Silnik padł', 'Mur stoi od Piastów. Auto stało do teraz. Silnik padł', 'Kamienica nawet nie zauważyła. Silnik padł']),
        5000
      );
    }
  }
  /* drive(th, st, br, dt, boost): fizyka.js */
  sync(dt) {
    const m = this.m,
      u = m.userData,
      on = !!(this.ai || this === G.p.car) && (G.swiatla?.(this) ?? U.uDay.value < 0.8);
    m.position.set(this.x, Math.abs(Math.sin(G.time * 11)) * 0.008 * Math.min(1, Math.abs(this.v)), this.z);
    m.rotation.y = this.yaw;
    G.buja?.(this, dt);
    for (const w of u.wheels) {
      w.children[0].rotation.x += (this.v * dt) / (w.userData.r || 0.335);
      if (w.userData.f) w.rotation.y = (this.sl || 0) * 0.5;
    }
    if (u.on !== on) lights(m, on);
    if ((u.type === 'mo' || u.type === 'sanit') && u.roof) {
      const k = this.siren && Math.sin(G.time * 11) > 0;
      u.roof.material.color.setRGB(...(k ? [0.6, 1.4, 8] : [0.05, 0.06, 0.12]));
    }
    u.anim?.(dt, this.v);
    if (u.otw) {
      /* kierowca na widoku */ const ja = this === G.p.car;
      if ((this.ai && this.hp > 0) || ja) {
        if (this.drv && this.drvJa !== ja) this.zsiad();
        if (!this.drv) {
          this.drvO ||=
            u.type === 'furmanka' || u.type === 'ciagnik'
              ? { coat: '#4a4030', hat: 'kaszkiet', hatC: '#3a3020', must: 1, age: 0.6, long: 0, pants: '#2a2520' }
              : { ...((u.type === 'rower' && G.rowerzysta?.()) || look(u.type === 'rower' ? undefined : false)), long: 0 };
          this.drv = person(ja ? { ...LOOKS[s.look], ...(s.wl || {}) } : this.drvO);
          this.drvJa = ja;
          scene.add(this.drv);
        }
        const [a, h, b] = u.otw,
          S1 = Math.sin(this.yaw),
          C1 = Math.cos(this.yaw);
        animate(this.drv, dt, 0, {
          sit: 1,
          drive: 1,
          ped: u.korba && [(u.korba.rotation.x = this.pf = (this.pf || 0) + (ja && !naped() ? 0 : Math.max(0, this.v)) * dt * 1.7), 0.36 - h, 0.1 - b]
        });
        {
          const rl = m.rotation.z,
            w = a - Math.sin(rl) * h;
          this.drv.position.set(this.x + S1 * b + C1 * w, h * Math.cos(rl) + (this.by || 0), this.z + C1 * b - S1 * w);
          this.drv.rotation.y = this.yaw;
          this.drv.rotation.z = rl;
        }
      } else this.zsiad();
    } else G.zaloga?.(this, dt);
  }
}
const osie = c => {
  const u = c.m.userData,
    a = Math.max(0, u.L - u.W + 0.08),
    f = a - Math.min(1, c.skr || 0);
  return a > 2.4 ? [-a, -a / 2, 0, a / 2, f] : a > 0.9 ? [-a, 0, f] : a > 0.3 ? [-a, f] : [0];
};
/* gracz pedałuje albo dodaje gazu; bez tego rower toczy się sam */
const naped = () => !!(G.gaz > 0 || G.keys.KeyW || G.keys.ArrowUp || (!G.kamU?.ped && G.an && G.an.y * G.an.m > 0.12));
/* rowerzysta albo motocyklista po stłuczce zsiada szybciej, niż planował */
function spadl(o, f) {
  const a = new Actor(o.drvO || look(), o.x + Math.cos(o.yaw) * 1.1, o.z - Math.sin(o.yaw) * 1.1, 'ped');
  o.ai = null;
  o.parked = 1;
  o.v = 0;
  if (f > 8) a.ko();
  else {
    a.st = 'flee';
    a.fl = 5;
  }
  toast(pickR(['„Ja tu miałem jajka!”', '„Dzwonek mi się urwał! Oba!”', '„Następnym razem idę pieszo!”']));
  s.town -= 1;
  crime(1, o.x, o.z, 'potrącenie');
}
export function enterCar(c) {
  const p = G.p;
  if (c.ai === 'traffic') {
    const a = new Actor(c.drvO || look(false), c.x + Math.cos(c.yaw) * 1.7, c.z - Math.sin(c.yaw) * 1.7, 'ped');
    a.st = 'flee';
    crime(2, c.x, c.z, 'kradzież auta');
  }
  c.zsiad();
  c.ai = null;
  c.parked = 0;
  p.car = c;
  p.path = [];
  p.m.visible = false;
  p.cr = false;
  S.click();
  G.camYaw = c.yaw + Math.PI;
  c.owned = 1;
  toast('Wsiadasz: ' + CARN[c.type]);
}
export function exitCar(q) {
  const p = G.p,
    c = p.car;
  if (!c) return;
  if (!q && Math.abs(c.v) > 5) return toast('Najpierw zwolnij');
  c.v = 0;
  let ok;
  for (const a of [1.6, -1.6, 0]) {
    const [x, z] = [c.x + Math.cos(c.yaw) * a * 1.0 + (a ? 0 : Math.sin(c.yaw) * -3.1), c.z - Math.sin(c.yaw) * a + (a ? 0 : Math.cos(c.yaw) * -3.1)];
    if (W.free(x, z)) {
      p.x = x;
      p.z = z;
      ok = 1;
      break;
    }
  }
  if (!ok) [p.x, p.z] = W.nearFree(c.x, c.z);
  p.yaw = c.yaw;
  p.car = null;
  p.m.visible = true;
  c.parked = 1;
  S.click();
}
/* ile zdrowia auta kosztuje uderzenie z prędkością f (m/s) */
const sila = f => (f < 4 ? f * 0.5 : 2 + (f - 4) ** 2);
function playerCar(dt) {
  const p = G.p,
    c = p.car;
  let th = (K('KeyW') || K('ArrowUp') ? 1 : 0) - (K('KeyS') || K('ArrowDown') ? 1 : 0),
    st = (K('KeyA') || K('ArrowLeft') ? 1 : 0) - (K('KeyD') || K('ArrowRight') ? 1 : 0);
  const br = K('Space');
  let moc = 1;
  if (G.an) {
    const x = G.an.x * G.an.m;
    st = -Math.sign(x) * Math.pow(Math.abs(x), 1.5);
    if (!G.kamU?.ped) {
      /* sama gałka: do przodu gaz (im dalej, tym mocniej), do siebie hamulec i wsteczny, wprost w bok auto się toczy */
      const y = G.an.y * G.an.m;
      th = y > 0.12 ? 1 : y < -0.35 ? -1 : 0;
      moc = th > 0 ? clamp(0.3 + (Math.hypot(x, y) - 0.12) * 0.95, 0.3, 1) : 1;
    }
  }
  if (G.gaz) {
    /* spusty pada */ th = Math.sign(G.gaz);
    moc = th > 0 ? clamp(0.25 + G.gaz * 0.75, 0.25, 1) : 1;
  }
  if (G.ptr && !th && !st) {
    const g = groundPt(G.ptr.x, G.ptr.y);
    if (g) {
      const d = angd(c.yaw, Math.atan2(g.x - c.x, g.z - c.z));
      if (Math.abs(d) > 2.3) {
        th = -1;
        st = 0;
      } else {
        th = Math.abs(d) > 1 && c.v > 9 ? 0 : 1;
        st = clamp(d * 1.7, -1, 1);
      }
    }
  }
  let bo = 1;
  if (G.autoP) [th, st, bo] = G.autoP(c, th, st, dt);
  if (c.hp <= 0) {
    th = 0;
    if (!c.brk) {
      c.brk = 1;
      toast(c.m.userData.bez ? 'Dalej już nie pojedzie. Nogi masz własne' : 'Silnik padł. Poszukaj innego auta.');
    }
  }
  c.drive(th, st, br, dt, bo * moc * (1 + lvl('jazda') * 0.05));
  p.x = c.x;
  p.z = c.z;
  p.v = c.v;
  p.noise = 18;
  if (Math.abs(c.v) > 10) {
    p.odo = (p.odo || 0) + Math.abs(c.v) * dt;
    if (p.odo > 400) {
      p.odo = 0;
      xp('jazda', 4);
    }
  }
  for (const o of G.cars)
    if (o !== c)
      if (Math.abs(o.x - c.x) < 9 && Math.abs(o.z - c.z) < 9) {
        /* każdy pojazd to rząd kół wzdłuż osi, liczy się najbliższa para */ const uo = o.m.userData,
          uc = c.m.userData,
          RR = uo.W + uc.W + 0.14;
        let dx = 0,
          dz = 0,
          d = 9,
          bi = 0,
          bj = 0;
        for (const i of osie(c))
          for (const j of osie(o)) {
            const X = o.x + Math.sin(o.yaw) * j - c.x - Math.sin(c.yaw) * i,
              Z = o.z + Math.cos(o.yaw) * j - c.z - Math.cos(c.yaw) * i,
              l = Math.hypot(X, Z);
            if (l < d) {
              d = l;
              dx = X;
              dz = Z;
              bi = i;
              bj = j;
            }
          }
        if (d < RR && d > 0.05) {
          /* siła = prędkość zbliżania wzdłuż linii zderzenia: otarcie bokiem prawie nic nie waży */ const V1 = G.predk(c),
            V2 = G.predk(o),
            f = Math.max(0, ((V1[0] - V2[0]) * dx + (V1[1] - V2[1]) * dz) / d),
            mc = uc.masa || 1,
            mo = uo.masa || 1,
            g = f * 0.7 * Math.min(1.3, (2 * mo) / (mo + mc));
          if (f > 2 && G.time - (c.lh || 0) > 0.9) {
            c.lh = G.time;
            S.crash(Math.min(1, f / 14));
            o.hp -= sila(g) * 1.1;
            c.hp -= sila(g) * 0.8;
            if (f > 9) {
              damage((f - 9) * 2.6);
              G.shake = Math.min(0.6, f * 0.035);
            }
            {
              const pr = (o.x - c.x) * Math.sin(c.yaw) + (o.z - c.z) * Math.cos(c.yaw) > 0 ? 1 : -1;
              G.stluczka?.(c, g, pr);
              if (uo.otw && mo < 1 && o.ai) spadl(o, f);
              G.stluczka?.(o, f * 0.7 * Math.min(1.3, (2 * mc) / (mo + mc)), -((o.x - c.x) * Math.sin(o.yaw) + (o.z - c.z) * Math.cos(o.yaw)) > 0 ? 1 : -1);
            }
            if (o.type === 'mo') crime(3, c.x, c.z);
          }
          if (f > 0.05) {
            const nx = dx / d,
              nz = dz / d;
            G.zderz(
              c,
              o,
              nx,
              nz,
              f,
              [Math.sin(c.yaw) * bi + nx * uc.W, Math.cos(c.yaw) * bi + nz * uc.W],
              [Math.sin(o.yaw) * bj - nx * uo.W, Math.cos(o.yaw) * bj - nz * uo.W]
            );
          }
          const q = (RR - d) / d;
          if (!o.hit(o.x + dx * q, o.z + dz * q, o.yaw)) {
            o.x += dx * q;
            o.z += dz * q;
          } else if (!c.hit(c.x - dx * q, c.z - dz * q, c.yaw)) {
            c.x -= dx * q;
            c.z -= dz * q;
          }
        }
      }
  for (const a of G.actors)
    if (!a.down && !a.ghost && Math.abs(c.v) + Math.abs(c.vl || 0) > 2.2) {
      const dx = a.x - c.x,
        dz = a.z - c.z,
        f = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw),
        l = dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw);
      if (Math.abs(f) < c.m.userData.L + 0.35 && Math.abs(l) < c.m.userData.W + 0.28) G.potrac(c, a);
    }
}
/* ruch uliczny i pościg */
const edgeQ = (c, n) => {
  while (c.q.length < n) {
    const a = c.q.at(-1) ?? c.n0,
      pr = c.q.at(-2) ?? c.np,
      E = W.nodes[a].e.filter(e => e.car && !e.pr && e.to !== pr),
      e = E.length ? pickR(E) : W.nodes[a].e.find(e => e.car && !e.pr);
    if (!e) break;
    c.q.push(e.to);
  }
};
function aiCar(c, dt) {
  const p = G.p,
    ch = c.ai === 'chase';
  let tx,
    tz,
    sp = c.sp || c.m.userData.sp || (c.ai === 'patrol' ? 8 : 10);
  const d = dist(c, p);
  if (ch && d < 42 && W.los(c.x, c.z, p.x, p.z, 0.5)) {
    tx = p.x;
    tz = p.z;
    sp = p.car ? 24 : 13;
    c.q = [];
    c.rp = 0;
  } else {
    if (ch) {
      c.rp = (c.rp || 0) - dt;
      if (c.rp <= 0) {
        c.rp = 1.6;
        c.q = W.roadPath(W.nearNode(c.x, c.z, 1), W.nearNode(p.x, p.z, 1), 1).slice(1);
      }
      sp = 19;
    } else if (!c.trasa) edgeQ(c, 5);
    if (c.trasa && !c.q.length) {
      c.v *= 0.96;
      return;
    }
    if (!c.q.length) {
      c.n0 = W.nearNode(c.x, c.z, 1);
      c.np = -1;
      if (!ch) edgeQ(c, 5);
      if (!c.q.length) {
        c.v *= 0.9;
        return;
      }
    }
    const a = W.nodes[c.q[0]],
      b = W.nodes[c.q[1] ?? c.q[0]],
      pr = W.nodes[c.n0] || a;
    let ux = a.x - pr.x,
      uz = a.z - pr.z;
    const l = Math.hypot(ux, uz) || 1;
    ux /= l;
    uz /= l;
    const pas = c.sr > 0 ? 0.2 : c.unik > 0 ? 2.3 : 1.7;
    tx = a.x - uz * pas;
    tz = a.z + ux * pas;
    const dd = Math.hypot(tx - c.x, tz - c.z);
    if (dd < 3.2 || (dd < 7 && (tx - c.x) * Math.sin(c.yaw) + (tz - c.z) * Math.cos(c.yaw) < 0)) {
      c.np = c.n0;
      c.n0 = c.q.shift();
      return;
    }
    const tn = Math.abs(angd(Math.atan2(ux, uz), Math.atan2(b.x - a.x, b.z - a.z)));
    if (tn > 0.5 && dd < 14) sp = Math.min(sp, ch || c.trasa ? 9 : 5);
    if (!ch && !c.trasa && G.przepisy)
      sp = G.przepisy(c, sp, { dd, w1: c.q[1], w0: c.q[0], z0: c.n0, tn: angd(Math.atan2(ux, uz), Math.atan2(b.x - a.x, b.z - a.z)) }, dt);
  }
  const e = angd(c.yaw, Math.atan2(tx - c.x, tz - c.z));
  if (Math.abs(e) > 0.7) sp = Math.min(sp, 6);
  if (c.flak) sp *= 0.45;
  if (!ch && !c.trasa) {
    const fx = Math.sin(c.yaw),
      fz = Math.cos(c.yaw);
    const block = o => {
      const dx = o.x - c.x,
        dz = o.z - c.z,
        f = dx * fx + dz * fz;
      return f > 0 && f < 4.2 + Math.abs(c.v) * 0.3 + c.m.userData.L + (o.m?.userData.L || 1.8) && Math.abs(dx * fz - dz * fx) < 1.7;
    };
    if ((!p.indoor && block(p)) || G.cars.some(o => o !== c && block(o))) {
      sp = 0;
      c.blk = (c.blk || 0) + dt;
      if (c.blk > 9 && d > 50) {
        c.kill();
        return;
      }
    } else c.blk = 0;
  }
  if (ch && !p.car && d < 13) sp = 0;
  if (c.stk > 1.4) {
    c.v = -5;
    c.stk -= dt * 2;
    if (c.stk < 0.4) c.stk = 0;
  } else {
    c.v += clamp(sp - c.v, -14 * dt, 6.5 * dt);
    if (ch && c.v < 1 && sp > 5) c.stk = (c.stk || 0) + dt;
  }
  c.sl = clamp(e * 1.6, -1, 1);
  c.yaw += clamp(e, -1, 1) * Math.min(1, Math.abs(c.v) / 6) * dt * 3.1 * Math.sign(c.v || 1);
  /* mur zatrzymuje też ruch uliczny i radiowozy: cofnij, zjedź na środek jezdni, spróbuj jeszcze raz */
  c.sr = Math.max(0, (c.sr || 0) - dt);
  if (!c.rusz(c.yaw, dt)) {
    c.sr = 5;
    if (c.v > -1) c.v = -2.5;
    c.stk = Math.max(c.stk || 0, 1.9);
  }
  c.zk = (Math.abs(c.v) < 0.6 && sp > 0) || c.sr > 4.5 ? (c.zk || 0) + dt : Math.max(0, (c.zk || 0) - dt * 0.3);
  if (c.trasa && c.zk > 3) {
    const n = W.nodes[c.q[0] ?? c.n0];
    c.x = n.x;
    c.z = n.z;
    c.zk = 0;
    c.stk = 0;
    c.sr = 0;
    c.v = 4;
    return;
  }
  if ((c.zk > 10 || (c.hp <= 0 && !ch)) && d > 55) {
    c.kill();
    return;
  }
  if (c.hp <= 0) {
    c.v = 0;
    c.brk = 1;
    if (ch) {
      c.ai = null;
      c.parked = 1;
      c.siren = 0;
    }
  }
  if (ch) {
    if (p.car && d < 3.1) {
      const f = Math.abs(c.v);
      if (f > 4 && G.time - (c.lh || 0) > 1) {
        c.lh = G.time;
        S.crash(0.7);
        p.car.hp -= f;
        p.car.v *= 0.7;
      }
      c.v *= 0.8;
    }
    if (!c.crew && d < 15 && (!p.car || Math.abs(p.car.v) < 2)) {
      c.crew = 1;
      for (const q of [1.7, -1.7]) {
        const a = cop(c.x + Math.cos(c.yaw) * q, c.z - Math.sin(c.yaw) * q);
        a.hostile = 1;
      }
    }
  }
}
const ringNode = (a, b, car) => {
  for (let i = 0; i < 40; i++) {
    const k = (Math.random() * W.nodes.length) | 0,
      n = W.nodes[k],
      d = Math.hypot(n.x - G.p.x, n.z - G.p.z);
    if (d > a && d < b && n.e.length && (!car || (n.car && W.nearNode(n.x, n.z, 1) === k))) return k;
  }
  return -1;
};
export function cop(x, z, o) {
  const a = new Actor(MO, x, z, 'mo');
  a.name = 'Milicjant';
  a.hp = 70;
  a.honest = Math.random() < 0.45;
  Object.assign(a, o);
  return a;
}
let spT = 0;
function population(dt) {
  spT -= dt;
  if (spT > 0 || G.p.indoor) return;
  spT = 0.45;
  const p = G.p,
    h = s.t / 60,
    act = h > 6 && h < 21 ? 1 : h > 21 && h < 24 ? 0.6 : 0.3;
  for (const a of [...G.actors]) if (!a.keep && dist(a, p) > (a.kind === 'mo' && G.stars ? 150 : 105)) a.kill();
  for (const c of [...G.cars]) if (!c.keep && c !== p.car && dist(c, p) > (c.owned ? 260 : 190)) c.kill();
  const n = k => G.actors.filter(a => a.kind === k && !a.keep).length;
  if (G.peds && n('ped') < 15 * act * G.peds) {
    const k = ringNode(28, 85);
    if (k >= 0) {
      const q = W.nodes[k];
      if (!inView(q.x, q.z) || Math.hypot(q.x - p.x, q.z - p.z) > 55) {
        const zn = G.wraca?.(),
          a = new Actor(zn ? { ...zn.o } : look(), q.x, q.z, 'ped'),
          w = a.o.woman;
        a.name = pickR(w ? KN : PN);
        if (zn) G.wrocil(a, zn);
        a.money = rnd(8, 60) | 0;
        a.role =
          h > 5 && h < 9
            ? 'do pracy'
            : h > 14 && h < 18
              ? 'z pracy do domu'
              : h > 21 || h < 5
                ? pickR(['z drugiej zmiany', 'od kochanki', 'z baru do domu'])
                : pickR(['na spacer', 'po zakupy', 'do kościoła']);
        route(a);
      }
    }
  }
  const wantCop = [1, 3, 4, 5, 6, 7][G.stars] + (G.godzina?.() ? 1 : 0);
  if (!G.noCops && n('mo') < wantCop) {
    const k = ringNode(G.stars ? 35 : 45, G.stars ? 75 : 90);
    if (k >= 0) {
      const q = W.nodes[k],
        a = cop(q.x, q.z);
      route(a);
    }
  }
  const tr = G.cars.filter(c => c.ai && !c.keep).length,
    wantMo = [0, 0, 0, 1, 2, 3][G.stars],
    mo = G.cars.filter(c => c.ai === 'chase').length;
  if (G.traffic && tr < 7 * act) {
    const k = ringNode(80, 170, 1);
    if (k >= 0) {
      const q = W.nodes[k],
        t = pickR(ruch(s.t / 60));
      const e = q.e.find(e => e.car && !e.pr) || q.e.find(e => e.car);
      new Car(t, q.x, q.z, Math.atan2(W.nodes[e.to].x - q.x, W.nodes[e.to].z - q.z), { ai: t === 'mo' ? 'patrol' : 'traffic', n0: k, np: -1, color: kolor(t) });
    }
  }
  if (mo < wantMo && !G.noCops) {
    const pt = G.cars.find(c => c.ai === 'patrol');
    if (pt) {
      pt.ai = 'chase';
      pt.siren = 1;
    } else {
      const k = ringNode(90, 170, 1);
      if (k >= 0) new Car('mo', W.nodes[k].x, W.nodes[k].z, 0, { ai: 'chase', siren: 1, n0: k, np: -1 });
    }
  }
  const pk = G.cars.filter(c => c.parked && !c.owned && !c.keep).length;
  if (pk < 7) {
    const k = ringNode(35, 110, 1);
    if (k >= 0) {
      const q = W.nodes[k],
        e = q.e.find(e => e.car && !e.pr) || q.e.find(e => e.car),
        b = W.nodes[e.to],
        y = Math.atan2(b.x - q.x, b.z - q.z),
        t = Math.min(0.5, 8 / e.d),
        px = q.x + (b.x - q.x) * t - Math.cos(y) * (e.w / 2 + 0.2) * -1,
        pz = q.z + (b.z - q.z) * t + Math.sin(y) * (e.w / 2 + 0.2) * -1;
      if (e.d > 12 && !q.e.some(e => e.ro || e.pr) && W.free(px, pz, 1.2) && !G.cars.some(c => Math.hypot(c.x - px, c.z - pz) < 7)) {
        const T = pickR(['warszawa', 'syrena', 'syrena', 'nysa', 'motor', 'rower', 'ciezarowka']),
          c = new Car(T, px, pz, y, { parked: 1, locked: T !== 'rower' && Math.random() < 0.7, color: kolor(T) });
        if (c.hit(px, pz, y)) c.kill();
      }
    }
  }
}
const kolor = t => (LAKIER[t] || POJ[t]?.ku) && pickR(LAKIER[t] || POJ[t].ku);
const inView = (x, z) => {
  const v = new V3(x, 1, z).project(cam);
  return v.z < 1 && Math.abs(v.x) < 1.1;
};
function route(a) {
  const p = G.p;
  let b = null;
  for (let i = 0; i < 12; i++) {
    const q = pickR(W.doorsAll),
      d = Math.hypot(q.cx - a.x, q.cz - a.z);
    if (d > 40 && d < 230) {
      b = q;
      break;
    }
  }
  if (!b) return;
  const P = W.roadPath(W.nearNode(a.x, a.z), W.nearNode(b.door.x, b.door.z));
  a.path = P.map((k, i) => {
    const n = W.nodes[k],
      m = W.nodes[P[Math.min(P.length - 1, i + 1)]],
      o = W.nodes[P[Math.max(0, i - 1)]];
    let ux = m.x - o.x,
      uz = m.z - o.z;
    const l = Math.hypot(ux, uz) || 1,
      w = (n.e[0]?.w > 4.5 ? n.e[0].w / 2 + 1 : 0.5) * (a.lane > 0 ? 1 : -1);
    const x = n.x - (uz / l) * w,
      z = n.z + (ux / l) * w;
    return W.free(x, z, 0.4) ? [x, z] : [n.x, n.z];
  });
  if (a.kind === 'ped') a.path.push([b.door.x, b.door.z]);
  a.st = 'walk';
}

/* ---------- przestępstwa, gwiazdki ---------- */
G.nowyM = (t, k) => car(t, k);
export function setStars(n) {
  n = clamp(n, 0, 5);
  if (n > G.stars) {
    S.whistle();
    toast(n === 1 ? 'MO cię szuka' : `Poziom poszukiwania: ${n}`);
  }
  G.stars = n;
  G.seen = G.time;
  Snd.A.tense = n > 0 || G.tense;
  for (const a of G.actors)
    if (a.kind === 'mo') {
      a.hostile = n > 0;
      if (!n && a.st !== 'down') {
        a.al = 0;
        route(a);
      }
    }
  if (!n)
    for (const c of G.cars)
      if (c.ai === 'chase') {
        c.ai = 'patrol';
        c.siren = 0;
        c.crew = 0;
        c.q = [];
        c.n0 = W.nearNode(c.x, c.z, 1);
      }
}
export function crime(n, x, z, why) {
  if (G.onCrime?.(n, x, z, why)) return;
  const at = { x, z },
    w = G.actors.filter(a => !a.down && a.kind !== 'gang' && !a.friend && dist(a, at) < 48 && W.los(a.x, a.z, x, z));
  if (w.some(a => a.kind === 'mo')) return setStars(Math.max(G.stars, n) + (G.stars >= n ? 1 : 0));
  const c = w.filter(a => a.kind === 'ped' && !a.lubi && dist(a, at) < 26);
  for (const a of c)
    if (a.st !== 'fight') {
      a.st = 'flee';
      a.fl = 7;
    }
  if (c.length && s.town < 40) {
    const t = G.stars;
    toast('Świadek biegnie po milicję');
    setTimeout(() => {
      if (G.stars === t && c.some(a => !a.down)) setStars(Math.max(G.stars, n));
    }, 5000);
  }
}
export function damage(n) {
  const p = G.p;
  if (G.god) return;
  p.hp -= n * (G.trud?.('bol') || 1);
  G.hurt = 1;
  S.hit();
  if (p.hp <= 0 && !G.dying) {
    G.dying = 1;
    failAll('Padasz na bruk');
    setTimeout(
      () =>
        fade(() => {
          const d = W.places.szpital.door,
            l = Math.min(s.money, (80 + s.money * 0.1) | 0);
          s.money -= l;
          p.hp = 60;
          setStars(0);
          clearHostile();
          s.t = (s.t + 300) % 1440;
          tele(d.x, d.z);
          toast(`Szpital powiatowy. Rachunek i „zgubiony” portfel: −${l} zł`, 6000);
          G.dying = 0;
        }),
      200
    );
  }
}
const clearHostile = () => {
  for (const a of [...G.actors]) if (a.hostile && !a.keep) a.kill();
  for (const c of [...G.cars]) if (c.ai === 'chase') c.kill();
};
let busting = 0;
async function busted(c) {
  if (busting) return;
  busting = 1;
  const p = G.p,
    st = Math.max(1, G.stars),
    cost = Math.round(120 * st * (G.trud?.('kara') || 1)),
    ch = clamp(0.35 + lvl('gadka') * 0.1 + (c.honest ? -0.3 : 0.2), 0.05, 0.95),
    fav = s.fl.sedzia;
  let r = 1;
  try {
    r = await ask(
      'Milicjant',
      c.honest
        ? 'Obywatelu, dokumenty! I ręce na widoku. Ze mną się nie dyskutuje.'
        : 'No proszę, kogo my tu mamy. Obywatel ma problem… A problemy, wiecie, bywają różne.',
      [
        { t: `Posmaruj (${cost} zł)`, off: s.money < cost, s: c.honest ? 'wygląda na służbistę' : 'chyba czeka na propozycję' },
        'Idę spokojnie',
        { t: 'Zadzwońcie do sędziego', off: !fav, s: fav ? 'masz u niego dług' : 'nie znasz żadnego' },
        { t: 'Poczęstuj papierosem', off: !has('papierosy') || st > 1, s: st > 1 ? 'za grubo na jednego papierosa' : 'przy drobiazgu czasem wystarczy' }
      ],
      c
    );
  } catch {}
  if (r === 0) {
    cash(-cost, 'łapówka');
    if (Math.random() < ch) {
      setStars(0);
      xp('gadka', 25);
      toast('„Nic nie widziałem. Zmykajcie.”');
      for (const a of G.actors) if (a.kind === 'mo') a.hostile = 0;
      busting = 0;
      return;
    }
    toast('Próba przekupstwa trafia do protokołu');
    r = 1;
    s.town -= 5;
    G.extra = 1;
  }
  if (r === 3) {
    G.fajka();
    if (Math.random() < (c.honest ? 0.2 : 0.6) + lvl('gadka') * 0.05) {
      setStars(0);
      xp('gadka', 15);
      clearHostile();
      toast('Pali, patrzy w niebo i nagle nie pamięta, po co przyszedł');
      busting = 0;
      return;
    }
    toast(c.honest ? '„Papierosa wezmę. Pana też.”' : 'Papieros się skończył, pytania nie');
  }
  if (r === 2) {
    s.fl.sedzia = 0;
    setStars(0);
    toast('Jeden telefon i jesteś wolny');
    busting = 0;
    return;
  }
  s.fl.recyd = (s.fl.recyd || 0) + 1;
  if (G.odsiadka && !G.bot && (st >= 3 || s.fl.recyd % 3 === 0)) {
    failAll('Trafiłeś za kratki');
    clearHostile();
    busting = 0;
    return G.odsiadka(st >= 4 ? 4 : 3);
  }
  failAll('Zatrzymany przez MO');
  await fade(() => {
    const l = (s.money * (G.extra ? 0.4 : 0.2)) | 0;
    s.money -= l;
    G.extra = 0;
    clearHostile();
    setStars(0);
    s.t = (s.t + 480) % 1440;
    const d = W.places.komenda.door;
    tele(d.x, d.z);
    toast(`Osiem godzin na komendzie, grzywna ${l} zł`, 6000);
  });
  busting = 0;
}
/* ---------- grupy oczekiwań dla fabuły i zleceń ---------- */
export class Flow {
  constructor(n) {
    this.n = n;
    this.w = [];
    this.obj = null;
    this.mk = [];
    this.clean = [];
  }
  until(f) {
    return new Promise((res, rej) => this.w.push({ f, res, rej }));
  }
  goal(t, mk) {
    this.obj = t;
    this.mk = [].concat(mk || []).filter(Boolean);
  }
  async go(t, d, r = 3, o = {}) {
    this.goal(t, d);
    await this.until(() => dist(G.p, d) < r && (!o.car || G.p.car) && (!o.foot || !G.p.car));
  }
  async spot(t, d, label, r = 2.2) {
    this.goal(t, d);
    let k = 0;
    const q = {
      x: d.x,
      z: d.z,
      r,
      label,
      pri: 5,
      fn: () => {
        k = 1;
      }
    };
    G.spots.push(q);
    try {
      await this.until(() => k);
    } finally {
      G.spots.splice(G.spots.indexOf(q), 1);
    }
  }
  /* towarzysz: gdy się zgubi albo ciebie zamkną, misja czeka, aż go odnajdziesz */
  prowadz(a, kogo, lup = 0) {
    a.leader = G.p;
    a.keep = 1;
    this.esk = a;
    this.kogo = kogo;
    this.lup = lup;
    this.dal = 0;
  }
  zgub(areszt) {
    if (this.zg) {
      this.zg.areszt ||= areszt;
      return;
    }
    const a = this.esk,
      p = G.p;
    if (a.inCar) {
      a.inCar = 0;
      a.m.visible = true;
      [a.x, a.z] = W.nearFree(p.x - Math.cos(p.yaw) * 1.8, p.z + Math.sin(p.yaw) * 1.8);
    } else [a.x, a.z] = W.nearFree(a.x, a.z);
    a.leader = null;
    a.path = [];
    a.script = q => {
      q.v = 0;
      q.pose.crouch = 1;
      if (dist(q, G.p) < 12) q.yaw = Math.atan2(G.p.x - q.x, G.p.z - q.z);
    };
    this.zg = { obj: this.obj, mk: this.mk, hold: G.hold, dzien: s.day, areszt };
    if (areszt) G.hold = 0;
    else toast(`${a.name} został w tyle. Wróć po niego`, 5000);
  }
  szukaj() {
    const a = this.esk,
      p = G.p;
    if (!a || G.bot) return 0;
    if (a.dead) {
      this.esk = null;
      if (this.zg) {
        this.zg = null;
        this.fail('Towarzysz przepadł');
        return 1;
      }
      return 0;
    }
    if (!this.zg) {
      if (a.leader !== p || p.indoor || a.inCar || dist(a, p) < 38) this.dal = G.time;
      else if (G.time - this.dal > 3) this.zgub(0);
      if (!this.zg) return 0;
    }
    const z = this.zg;
    this.obj = `Odnajdź ${this.kogo}. ${z.areszt ? 'Czeka tam, gdzie was rozdzielono' : 'Został w tyle'}`;
    this.mk = [a];
    if (G.areszt || G.dying || p.indoor || p.y > 1.5 || dist(a, p) > 4.5 || ui.open) return 1;
    a.script = null;
    a.pose.crouch = 0;
    a.leader = p;
    this.dal = G.time;
    this.zg = null;
    this.obj = z.obj;
    this.mk = z.mk;
    G.hold = z.hold;
    S.good();
    const d = s.day - z.dzien;
    ask(
      a.name,
      z.areszt
        ? d > 1
          ? `Tyle dni czekania. Myślałem, że już po tobie. Kończymy, co zaczęliśmy.`
          : 'Widziałem, jak cię biorą. Siedziałem cicho i czekałem. Ruszamy.'
        : 'Następnym razem obejrzyj się za siebie.',
      ['Idziemy'],
      a
    ).catch(() => {});
    return 1;
  }
  tick() {
    if (this.szukaj()) return;
    for (const q of [...this.w]) {
      let ok;
      try {
        ok = q.f();
      } catch (e) {
        ok = 0;
        if (e === 'fail') {
          this.fail(this.why || 'Nie udało się');
          return;
        }
        throw e;
      }
      if (ok) {
        this.w.splice(this.w.indexOf(q), 1);
        q.res(ok);
      }
    }
  }
  fail(why) {
    this.why = why;
    const w = this.w;
    this.w = [];
    w.forEach(q => q.rej('fail'));
  }
  end() {
    this.clean.splice(0).forEach(f => {
      try {
        f();
      } catch {}
    });
    this.obj = null;
    this.mk = [];
    this.esk = this.zg = null;
  }
}
export function failAll(w) {
  for (const f of [G.story, G.job]) {
    if (f?.esk && !f.lup && !G.zone && !G.bot && w !== 'Od nowa' && (f.zg || f.esk.leader === G.p)) f.zgub(1);
    else f?.fail(w);
  }
  ui.cancel?.();
}

/* ---------- strażnicy i zachowanie ---------- */
export function guard(x, z, path, o = {}) {
  const a = new Actor(o.o || KLAW, x, z, 'guard');
  Object.assign(a, { keep: 1, name: 'Strażnik', hp: 60, way: path, wi: 0, honest: Math.random() < 0.4, range: 21 }, o);
  return a;
}
/* pieszy nie włazi pod koła: patrzy na nadjeżdżające, czeka na krawężniku, a z jezdni zbiega w bok */
export function wBok(a, c, t = 1) {
  const S1 = Math.sin(c.yaw),
    C1 = Math.cos(c.yaw),
    l = (a.x - c.x) * C1 - (a.z - c.z) * S1;
  let k = l >= 0 ? 1 : -1;
  if (!W.free(a.x + C1 * k * 1.6, a.z - S1 * k * 1.6, 0.28)) k = -k;
  a.bx = C1 * k;
  a.bz = -S1 * k;
  a.bT = t;
}
function unik(a, dt) {
  if (a.bT > 0) {
    a.bT -= dt;
    a.step(a.x + a.bx * 4, a.z + a.bz * 4, 5.4, dt);
    if (a.bT <= 0) a.cz = 0.9;
    return 1;
  }
  if ((a.uT = (a.uT || 0) - dt) < 0) {
    a.uT = 0.12 + a.nerve * 0.08;
    a.st0 = 0;
    for (const c of G.cars) {
      const v = Math.abs(c.v);
      if (v < 2) continue;
      const S1 = Math.sin(c.yaw) * Math.sign(c.v),
        C1 = Math.cos(c.yaw) * Math.sign(c.v),
        dx = a.x - c.x,
        dz = a.z - c.z,
        f = dx * S1 + dz * C1,
        u = c.m.userData;
      if (f < -u.L || f > u.L + 3 + v * 1.5) continue;
      const l = Math.abs(dx * C1 - dz * S1);
      if (l < u.W + 0.55 && f > 0) {
        wBok(a, c, 0.55);
        return 1;
      }
      if (l < u.W + 2 && a.path.length) {
        const t = a.path[0],
          m = Math.hypot(t[0] - a.x, t[1] - a.z) || 1,
          X = dx + ((t[0] - a.x) / m) * 1.2,
          Z = dz + ((t[1] - a.z) / m) * 1.2;
        if (Math.abs(X * C1 - Z * S1) < l - 0.15) {
          a.st0 = 1;
          a.yaw += angd(a.yaw, Math.atan2(-dx, -dz)) * 0.3;
        }
      }
    }
  }
  if (a.cz > 0) {
    a.cz -= dt;
    a.v = 0;
    return 1;
  }
  if (a.st0) {
    a.v = 0;
    return 1;
  }
  return 0;
}
function think(a, dt) {
  if (G.chwieje?.(a, dt)) return;
  const p = G.p,
    d = dist(a, p) + (p.y > 2 ? 6 : 0);
  a.cd -= dt;
  if (a.down) {
    a.v = 0;
    a.downT -= dt;
    if (a.downT < 0 && !a.keep) a.kill();
    return;
  }
  if (a.script) {
    a.script(a, dt);
    return;
  }
  if (a.leader) {
    const L = a.leader;
    if (p.car && L === p) {
      if (dist(a, p) < 14 && !a.inCar) {
        a.inCar = 1;
        a.m.visible = false;
      }
      if (a.inCar) {
        a.x = p.x;
        a.z = p.z;
      }
      return;
    }
    if (a.inCar) {
      a.inCar = 0;
      a.m.visible = true;
      [a.x, a.z] = W.nearFree(p.x - Math.cos(p.yaw) * 1.5, p.z + Math.sin(p.yaw) * 1.5);
    }
    a.pose.crouch = p.cr;
    if (d > 2.4) a.chase(p, d > 7 ? 6 : Math.max(2.4, p.v), dt);
    else a.v = 0;
    return;
  }
  if (a.st === 'busy') {
    a.v = 0;
    return;
  }
  if (a.hostile && a.kind !== 'guard') {
    // MO w pościgu, zbiry
    if (p.indoor) {
      a.v = 0;
      return;
    }
    const see = a.sees(p, 62, 2.6);
    if (a.kind === 'mo' && see) G.seen = G.time;
    const far = a.kind === 'mo' && G.time - G.seen > 5;
    if (far) {
      a.follow(3, dt) && route(a);
      return;
    }
    if (d > (a.kind === 'mo' || p.car ? 1.35 : 1.95)) a.chase(p, p.car ? 6 : a.kind === 'mo' ? 5.1 + G.stars * 0.12 : 4.7, dt);
    else if (a.kind !== 'mo' && G.kroki) G.kroki(a, d, dt);
    else {
      a.v = 0;
      a.yaw = Math.atan2(p.x - a.x, p.z - a.z);
    }
    if (d < 1.6 && !p.car) {
      if (a.kind === 'mo') {
        a.gr = (a.gr || 0) + dt;
        if (a.gr > 1 - 0 && !ui.open) {
          a.gr = 0;
          busted(a);
        }
      } else if (a.cd < 0) {
        a.cd = 1.15;
        G.zamachnij(a, 9);
      }
    } else a.gr = Math.max(0, (a.gr || 0) - dt);
    if (p.car && d < 2.4 && Math.abs(p.v) < 1.5 && a.kind === 'mo') {
      a.gr += dt * 1.4;
      if (a.gr > 1.2 && !ui.open) {
        a.gr = 0;
        busted(a);
      }
    }
    a.pose.fight = d < 3 && a.kind !== 'mo';
    if (d > 90 && a.kind === 'gang') a.hostile = 0;
    return;
  }
  if (a.st === 'uraz') {
    G.urazony(a, d, dt);
    return;
  }
  if (a.st === 'fight') {
    if (d > 14) {
      route(a);
      return;
    }
    if (d > 1.95) a.chase(p, 4.2, dt);
    else {
      G.kroki(a, d, dt);
      if (a.cd < 0 && d < 1.6) {
        a.cd = 1.3;
        G.zamachnij(a, 6);
      }
    }
    a.pose.fight = 1;
    return;
  }
  if (a.st === 'flee') {
    a.fl = (a.fl ?? 7) - dt;
    const l = d || 1;
    a.step(a.x + ((a.x - p.x) / l) * 5 + Math.sin(G.time + a.lane * 9) * 2, a.z + ((a.z - p.z) / l) * 5, 5.4, dt);
    if (a.fl < 0) route(a);
    return;
  }
  if ((a.kind === 'ped' || a.kind === 'mo') && unik(a, dt)) return;
  if (a.kind === 'guard') {
    guardAI(a, d, dt);
    return;
  }
  if (a.still) {
    a.v = 0;
    if (d < 6) a.yaw += angd(a.yaw, Math.atan2(p.x - a.x, p.z - a.z)) * dt * 3;
    return;
  }
  if (a.kind === 'mo' && G.stars) a.hostile = 1;
  if (a.follow(a.kind === 'mo' ? 1.7 : 1.45 + a.nerve * 0.5, dt)) {
    if (a.kind === 'ped' && a.st === 'walk' && !a.keep) a.kill();
    else route(a);
  }
}
function guardAI(a, d, dt) {
  const p = G.p,
    on = G.zone && G.zone(p) && !a.bribed;
  let k = on ? a.sees(p, a.range, 0.95) : 0;
  if (k) {
    k *= clamp(0.22 + p.vis * 1.15, 0.15, 1.2) * (p.cr ? 0.62 : 1) * (1 - lvl('skr') * 0.08);
    if (d < 3) k = 2;
    a.al += k * dt * 1.5;
  } else a.al -= dt * 0.22;
  if (on && p.noise > d) {
    a.al = Math.max(a.al, 0.45);
    a.look = [p.x, p.z];
  }
  const nz = G.lure;
  if (nz && G.time - nz.t < 0.2 && dist(a, nz) < (nz.r || 22)) {
    a.al = Math.max(a.al, 0.5);
    a.look = [nz.x, nz.z];
    a.rp = 0;
  }
  a.al = clamp(a.al, 0, 1.2);
  if (k) a.look = [p.x, p.z];
  if (a.al >= 1) {
    a.al = 1.2;
    if (!a.sh) {
      a.sh = 1;
      S.whistle();
      toast('Stój! Kto idzie?!');
      for (const b of G.actors)
        if (b.kind === 'guard' && !b.down && dist(a, b) < 30) {
          b.al = Math.max(b.al, 0.8);
          b.look = [p.x, p.z];
        }
      G.onAlarm?.(a);
    }
    a.chase(p, 5, dt);
    if (d < 1.3) {
      a.gr = (a.gr || 0) + dt;
      if (a.gr > 0.8) failAll('Złapany');
    } else a.gr = 0;
    if (!on) a.al = 0.9;
    return;
  }
  a.sh = a.al > 0.5 ? a.sh : 0;
  if (a.al > 0.38 && a.look) {
    if (a.al > 0.5) {
      a.rp -= dt;
      if (a.rp < 0) {
        a.rp = 2;
        a.path = W.gridPath(a.x, a.z, ...a.look);
      }
      a.follow(2, dt);
    } else a.v = 0;
    if (!a.v) a.yaw += angd(a.yaw, Math.atan2(a.look[0] - a.x, a.look[1] - a.z)) * dt * 3;
    return;
  }
  if (a.sit) {
    a.v = 0;
    return;
  }
  if (a.pz > 0) {
    a.pz -= dt;
    a.v = 0;
    a.yaw += Math.sin(G.time * 0.8) * dt * 0.7;
    return;
  }
  if (!a.path.length) {
    a.wi = (a.wi + 1) % a.way.length;
    a.path = W.gridPath(a.x, a.z, ...a.way[a.wi]);
    a.pz = 1.6;
  }
  a.follow(1.5, dt);
}
/* ---------- interakcje ---------- */
G.talk = null; // ustawia city.js
export function candidates() {
  const p = G.p,
    L = [];
  if (G.photo) return L;
  if (p.y > 0.3) return G.dachOpcje?.() || L;
  if (p.car) {
    for (const q of G.spots)
      if (q.car && (!q.when || q.when()) && dist(q, p) < q.r + 2.5)
        L.push({ d: 0, x: q.x, z: q.z, label: typeof q.label === 'function' ? q.label() : q.label, fn: q.fn });
    L.push({ d: 1, x: p.x, z: p.z, label: 'Wysiądź', fn: exitCar });
    return L;
  }
  G.rynny?.(L);
  for (const q of G.spots) {
    const d = dist(q, p);
    if (d < q.r && (!q.when || q.when()))
      L.push({ d: d - 2 - (q.pri || 0), x: q.x, z: q.z, label: typeof q.label === 'function' ? q.label() : q.label, fn: q.fn });
  }
  for (const a of G.actors) {
    const d = dist(a, p);
    if (d > 2.3 || a.ghost || a.inCar || a.leader) continue;
    if (a.down || a.podd) {
      G.kieszen?.(a, d, L);
      continue;
    }
    const bh = Math.abs(angd(a.yaw, Math.atan2(a.x - p.x, a.z - p.z))) < 1.15;
    if ((a.kind === 'guard' || a.kind === 'mo') && bh && a.al < 1 && !a.hostile && (p.cr || a.kind === 'guard'))
      L.push({ d: d - 1.5, x: a.x, z: a.z, label: has('chusta') ? 'Uśpij chustą' : 'Ogłusz od tyłu', fn: () => takedown(a) });
    else if (!a.hostile && G.moznaUspokoic?.(a)) L.push({ d: d - 1, x: a.x, z: a.z, label: `Uspokój: ${a.name}`, fn: () => G.uspokoj(a) });
    else if (!a.hostile && a.st !== 'flee' && a.st !== 'fight' && (a.fn || G.talk))
      L.push({
        d: d - (a.fn ? 1 : 0),
        x: a.x,
        z: a.z,
        label: a.fn ? a.lab || `Pogadaj: ${a.name}` : a.kind === 'guard' ? 'Zagadaj strażnika' : 'Zaczep',
        fn: () => (a.fn ? a.fn(a) : G.talk(a))
      });
  }
  for (const c of G.cars) {
    const d = dist(c, p);
    if (d < 3.3 && Math.abs(c.v) < 4) G.autoOpcje?.(c, d, L);
    if (d < 3.3 && Math.abs(c.v) < 4 && !c.nouse)
      L.push({
        d: d + 0.5,
        x: c.x,
        z: c.z,
        label:
          c.locked && !c.owned
            ? c.type === 'motor'
              ? 'Ukradnij motocykl'
              : 'Ukradnij auto'
            : c.ai
              ? c.type === 'rower'
                ? 'Ściągnij z roweru'
                : 'Wyrzuć kierowcę'
              : c.type === 'rower'
                ? c.cudzy
                  ? 'Weź cudzy rower'
                  : 'Weź rower'
                : 'Wsiądź',
        fn: () => {
          if (c.locked && !c.owned && G.kradnij) return G.kradnij(c);
          if (c.locked && !c.owned) {
            if (has('wytrych')) xp('wlam', 6);
            else {
              S.crash(0.4);
              crime(1, c.x, c.z, 'włamanie do auta');
              xp('wlam', 2);
            }
          }
          enterCar(c);
        }
      });
  }
  return L.sort((a, b) => a.d - b.d);
}
function takedown(a) {
  if (has('chusta')) give('chusta', -1);
  a.ko(1);
  xp('skr', 18);
  xp('walka', 6);
  G.p.m.userData.punch = 1;
  crime(3, a.x, a.z);
}
export function interact() {
  if (ui.open || !G.on) return;
  const c = candidates()[0];
  if (c) c.fn();
}
export function punch() {
  if (G.bij) return G.bij();
  const p = G.p;
  if (p.car || p.cd > 0 || ui.open || G.photo) return;
  p.cd = 0.42;
  p.m.userData.punch = 1;
  p.foe = 1;
  S.tick(0.3);
  setTimeout(() => {
    const t = G.actors
      .filter(a => !a.down && !a.ghost && !a.leader && dist(a, p) < 1.9 && (Math.abs(angd(p.yaw, Math.atan2(a.x - p.x, a.z - p.z))) < 1 || dist(a, p) < 1))
      .sort((a, b) => dist(a, p) - dist(b, p))[0];
    if (!t) return;
    if (t.safe) return toast('Lepiej nie. Będzie potrzebny.');
    p.yaw = Math.atan2(t.x - p.x, t.z - p.z);
    t.hurt(14 + lvl('walka') * 5, 1);
    xp('walka', 4);
    G.onCios?.(t);
    if (t.kind === 'mo') {
      crime(2, t.x, t.z);
      setStars(Math.max(2, G.stars));
    } else if (t.kind === 'gang') {
      t.hostile = 1;
      G.onGangHit?.(t);
    } else if (t.kind === 'guard') {
      t.al = 1;
    } else {
      crime(1, t.x, t.z, 'bójka');
      s.town -= 1;
      if (!t.down && t.st !== 'fight') {
        if (t.nerve > 0.62 && !t.o.woman) t.st = 'fight';
        else {
          t.st = 'flee';
          t.fl = 8;
        }
      }
    }
  }, 130);
}

/* ---------- kamera, wejście ---------- */
const ray = new THREE.Raycaster(),
  pl = new THREE.Plane(new V3(0, 1, 0), 0);
export function groundPt(cx, cy) {
  ray.setFromCamera(new THREE.Vector2((cx / innerWidth) * 2 - 1, 1 - (cy / innerHeight) * 2), cam);
  const v = new V3();
  pl.constant = -(G.p?.car ? 0 : G.p?.y || 0);
  return ray.ray.intersectPlane(pl, v) && v.distanceTo(cam.position) < 160 ? v : null;
}
const cp = new V3(),
  ct = new V3();
let camD = 4.4;
let camY = 0;
function camera(dt) {
  const p = G.p;
  if (G.cine) {
    G.cine(cam, dt);
    return;
  }
  if (G.widok?.(cam, dt)) return;
  if (G.photo) {
    cam.position.set(p.x, p.cr ? 1.1 : 1.62, p.z);
    cam.rotation.set(-G.camP + 0.1, G.camYaw, 0, 'YXZ');
    cam.fov += (G.photo.fov - cam.fov) * Math.min(1, dt * 10);
    cam.updateProjectionMatrix();
    p.m.visible = false;
    return;
  }
  const rm = p.indoor && G.rooms?.at(p.x, p.z),
    FV = rm ? 66 : 56;
  if (cam.fov !== FV || cam.up.y !== 1) {
    cam.fov = FV;
    cam.updateProjectionMatrix();
  }
  if (p.car) {
    const d = angd(G.camYaw, p.car.yaw + (p.car.v < -1 ? 0 : Math.PI));
    if (G.time - (G.lookT || -9) > 1.6) G.camYaw += d * Math.min(1, dt * 2.6);
  }
  const want = rm ? (p.cr ? 2.4 : 2.9) : p.car ? 7.4 + Math.abs(p.car.v) * 0.07 : p.cr ? 3.1 : 3.9,
    pit = rm ? clamp(G.camP, -0.05, 0.8) : p.car ? Math.max(0.14, G.camP) : G.camP,
    sh = p.car ? 0 : rm ? 0.4 : 0.55,
    sy = Math.sin(G.camYaw),
    cy = Math.cos(G.camYaw);
  const py = p.car ? 0 : p.y || 0;
  ct.set(p.x + cy * sh, (p.car ? 1.5 : p.cr ? 1.12 : 1.55) + (camY += (py - camY) * Math.min(1, dt * 9)), p.z - sy * sh);
  if (sh && (py > 0.3 ? W.wys(ct.x, ct.z) > ct.y - 0.3 : W.solidAt(ct.x, ct.z) > 1)) ct.set(p.x, ct.y, p.z);
  let D = want;
  const cq = Math.cos(pit),
    sq = Math.sin(pit);
  if (rm) {
    for (let t = 0.3; t < want; t += 0.1) {
      const x = ct.x + sy * cq * t,
        z = ct.z + cy * cq * t,
        y = ct.y + sq * t;
      if (
        x < rm.x + 0.25 ||
        x > rm.x + rm.w - 0.25 ||
        z < rm.z + 0.25 ||
        z > rm.z + rm.d - 0.25 ||
        y > rm.h - 0.3 ||
        W.solidAt(x, z) > Math.max(0.6, y - 0.15)
      ) {
        D = Math.max(0.5, t - 0.1);
        break;
      }
    }
  } else
    for (let t = 0.3; t < want; t += 0.25) {
      const x = ct.x + sy * cq * (t + 0.3),
        z = ct.z + cy * cq * (t + 0.3),
        y = ct.y + sq * t;
      if (py > 0.3 ? W.wys(x, z) > y - 0.25 && W.solidAt(x, z) : W.solidAt(x, z) > Math.max(1, y - 0.3)) {
        D = Math.max(0.55, t - 0.1);
        break;
      }
    }
  camD += (D - camD) * Math.min(1, dt * (D < camD ? 18 : 4));
  cp.set(ct.x + sy * cq * camD, Math.max(0.35 + (py > 0.3 ? 0 : 0), ct.y + sq * camD), ct.z + cy * cq * camD);
  cam.position.copy(cp);
  if (G.shake > 0) {
    G.shake -= dt;
    cam.position.x += rnd(-0.1, 0.1) * G.shake * 3;
    cam.position.y += rnd(-0.1, 0.1) * G.shake * 3;
  }
  cam.lookAt(ct.x, ct.y + (p.car ? 0.2 : 0.1), ct.z);
  if (!p.car) p.m.visible = camD > 0.9;
}
export function input() {
  const c = $('#c');
  let dn = null,
    last = 0;
  const pts = new Map();
  addEventListener('keydown', e => {
    if (e.repeat) return;
    if (!G.on) return;
    if (ui.open) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'Tab', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    G.keys[e.code] = 1;
    key(e.code);
  });
  addEventListener('keyup', e => {
    G.keys[e.code] = 0;
  });
  addEventListener('blur', () => {
    G.keys = {};
    G.ptr = null;
  });
  c.addEventListener('contextmenu', e => e.preventDefault());
  let dr = null;
  c.addEventListener('pointerdown', e => {
    if (!G.on || ui.open) return;
    document.activeElement?.blur?.();
    if (G.ster?.() === 'klaw' && e.pointerType === 'mouse') return;
    if (G.ster?.() === 'mk' && e.pointerType === 'mouse') {
      if (!G.blokMysz() && e.button === 0) {
        if (!G.p.car) candidates()[0] ? interact() : punch();
      }
      return;
    }
    if (G.p.car && pts.size) {
      dr = { id: e.pointerId, x: e.clientX, y: e.clientY };
      c.setPointerCapture?.(e.pointerId);
      return;
    }
    if (dn && e.pointerType === 'touch') return;
    pts.set(e.pointerId, 1);
    dn = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, b: e.button, mv: 0, t: performance.now() };
    if (G.p.car && e.button === 0 && !G.photo && !(G.ster?.() === 'tel')) G.ptr = { x: e.clientX, y: e.clientY };
    c.setPointerCapture?.(e.pointerId);
  });
  c.addEventListener('pointermove', e => {
    G.mouse = [e.clientX, e.clientY];
    if (dr?.id === e.pointerId) {
      G.camYaw -= (e.clientX - dr.x) * 0.006;
      G.camP = clamp(G.camP + (e.clientY - dr.y) * 0.005, -0.12, 1.15);
      dr.x = e.clientX;
      dr.y = e.clientY;
      G.lookT = G.time;
      return;
    }
    if (!dn || dn.id !== e.pointerId) return;
    const dx = e.clientX - dn.x,
      dy = e.clientY - dn.y;
    if (G.ptr) {
      G.ptr = { x: e.clientX, y: e.clientY };
      return;
    }
    dn.mv = Math.max(dn.mv, Math.hypot(e.clientX - dn.x0, e.clientY - dn.y0));
    if (dn.mv < (e.pointerType === 'mouse' ? 6 : 14)) return;
    dn.x = e.clientX;
    dn.y = e.clientY;
    const k = G.photo ? (0.0026 * G.photo.fov) / 50 : e.pointerType === 'mouse' ? 0.0052 : 0.0078 * (G.kamU?.cz || 1);
    G.camYaw -= dx * k;
    G.camP = clamp(G.camP + dy * k, G.photo ? -0.9 : -0.12, 1.15);
    G.lookT = G.time;
  });
  const up = e => {
    if (dr?.id === e.pointerId) {
      dr = null;
      return;
    }
    pts.delete(e.pointerId);
    if (dn && dn.id !== e.pointerId) return;
    G.ptr = null;
    if (!dn) return;
    const d = dn;
    dn = null;
    if (d.mv > (e.pointerType === 'mouse' ? 6 : 14) || d.b || ui.open || G.p.car) return;
    if (G.photo) return key('Space');
    const now = performance.now();
    click(e.clientX, e.clientY, now - last < 320);
    last = now;
  };
  c.addEventListener('pointerup', up);
  c.addEventListener('pointercancel', e => {
    /* przerwany jest tylko ten palec, reszta trzyma dalej */
    pts.delete(e.pointerId);
    if (dr?.id === e.pointerId) dr = null;
    if (dn?.id !== e.pointerId) return;
    dn = null;
    G.ptr = null;
  });
  c.addEventListener(
    'wheel',
    e => {
      if (G.photo) G.photo.fov = clamp(G.photo.fov + Math.sign(e.deltaY) * 4, 14, 55);
    },
    { passive: true }
  );
  document.querySelectorAll('[data-k]').forEach(
    b =>
      (b.onclick = () => {
        if (!ui.open) key(b.dataset.k);
      })
  );
  document.querySelectorAll('[data-h]').forEach(b => {
    b.onpointerdown = () => (G.keys[b.dataset.h] = 1);
    b.onpointerup = b.onpointerleave = () => (G.keys[b.dataset.h] = 0);
  });
}
export const KEYS = {};
G.stuk = (x, y) => click(x, y, false);
export const klawisz = k => {
  if (G.on && !ui.open) key(k);
};
function key(k) {
  if (k === 'KeyE') interact();
  else if (k === 'KeyF') G.p.car ? KEYS.KeyH?.() : punch();
  else if (k === 'ControlLeft' || (k === 'KeyX' && !G.p.car)) {
    if (!G.p.car) G.p.cr = !G.p.cr;
  } else KEYS[k]?.();
}
export const dotyk = matchMedia('(pointer:coarse)').matches;
/* cel pod palcem: cała sylwetka od butów po kapelusz, okno na swojej wysokości */
function cel(x, y) {
  const p = G.p,
    v = new V3(),
    L = [],
    P = (a, b, c) => {
      v.set(a, b, c).project(cam);
      return v.z > 1 ? null : [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
    };
  for (const a of G.actors) if (!a.inCar && !a.leader) L.push([a, a.x, a.z, a.down ? 0.1 : 0.15, a.down ? 0.4 : 1.8, 0]);
  for (const a of G.cars) L.push([a, a.x, a.z, 0.3, 1.2, 6]);
  for (const q of G.spots)
    if (q.r && !q.car && (!q.when || q.when())) {
      const o = q.okno?.p;
      o ? L.push([q, o.x, o.z, o.y0 - 0.3, o.y1 + 0.3, 0]) : L.push([q, q.x, q.z, 0.4, 1.6, 4]);
    }
  let b = null,
    bd = 1e9;
  for (const [a, ax, az, y0, y1, k] of L) {
    const d3 = Math.hypot(ax - p.x, az - p.z);
    if (d3 > 60) continue;
    const u = P(ax, y0, az),
      u0 = u?.[0],
      u1 = u?.[1],
      w = P(ax, y1, az);
    if (!u || !w) continue;
    const dx = w[0] - u0,
      dy = w[1] - u1,
      t = clamp(((x - u0) * dx + (y - u1) * dy) / (dx * dx + dy * dy || 1), 0, 1),
      d = Math.hypot(u0 + dx * t - x, u1 + dy * t - y);
    if (d < Math.min(dotyk ? 64 : 48, (dotyk ? 24 : 12) + 170 / d3) && d + k < bd) {
      bd = d + k;
      b = a;
    }
  }
  return b;
}
const zasieg = a => a.r || (a.type ? 3.2 : 2.2);
/* wykonaj akcję dokładnie tego celu, a nie najbliższą z brzegu */
function zrob(a) {
  if (ui.open || !G.on) return;
  const p = G.p;
  if (!a.down && !a.podd && (a.hostile || a.st === 'fight')) return punch();
  p.yaw = Math.atan2(a.x - p.x, a.z - p.z);
  const c = candidates()
    .map(q => [Math.hypot(q.x - a.x, q.z - a.z), q])
    .filter(q => q[0] < 1.3)
    .sort((q, w) => q[0] - w[0] || q[1].d - w[1].d)[0];
  if (c) c[1].fn();
  else if (!a.step) interact();
}
function click(x, y, dbl) {
  const p = G.p,
    tel = G.ster?.() === 'tel';
  /* przy gałce stuknięcie w ziemię nie wysyła w drogę */ if (p.y > 0.3) {
    const g = !tel && groundPt(x, y);
    if (g) {
      p.path = [[g.x, g.z]];
      p.goal = null;
      p.runTo = dbl;
    }
    return;
  }
  const b = cel(x, y);
  if (b && dist(b, p) < zasieg(b)) {
    p.path = [];
    p.goal = null;
    return zrob(b);
  }
  const g = b || (!tel && groundPt(x, y));
  if (!g) return;
  if (p.indoor && !b) G.rooms?.clamp(g);
  idz(g, b);
  p.runTo = dbl || (!!b?.step && dist(b, p) > 6);
  p.goal = b;
  p.goalT = 0;
  G.ping = { x: g.x, z: g.z, t: 1 };
}
function idz(g, b) {
  const p = G.p,
    [tx, tz] = W.nearFree(g.x, g.z, 0.4);
  p.path = W.gridPath(p.x, p.z, tx, tz);
  if (b && !b.r) {
    const l = p.path;
    while (l.length > 1 && Math.hypot(l.at(-2)[0] - b.x, l.at(-2)[1] - b.z) < 1.6) l.pop();
  }
}
/* cel może iść dalej: goń go, a on zwolni, gdy jesteś blisko */
function pilnujCelu(dt) {
  const p = G.p,
    a = p.goal;
  if (!a) return;
  if (a.dead || p.car || (a.when && !a.when())) {
    p.goal = null;
    return;
  }
  const d = dist(a, p);
  if (d < zasieg(a) - 0.15) {
    p.path = [];
    p.runTo = 0;
    p.goal = null;
    return void setTimeout(() => zrob(a), 40);
  }
  if (a.step && (p.goalT -= dt) < 0) {
    p.goalT = 0.45;
    idz(a, a);
  }
  if (!p.path.length && !a.step) {
    p.goal = null;
    setTimeout(() => zrob(a), 40);
  }
}
/* ---------- pętla ---------- */
let ping,
  mkM = [];
export function startLoop() {
  ping = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 24), new THREE.MeshBasicMaterial({ color: '#ece4d2', transparent: true, depthTest: false }));
  ping.rotation.x = -Math.PI / 2;
  ping.position.y = 0.04;
  ping.layers.set(1);
  scene.add(ping);
  const bg = new THREE.CylinderGeometry(0.9, 0.9, 14, 18, 1, true);
  bg.translate(0, 7, 0);
  for (const c of [
    [1.6, 0.16, 0.09],
    [1.6, 0.16, 0.09],
    [1.6, 0.16, 0.09],
    [1.6, 0.16, 0.09],
    [1.5, 0.8, 0.15]
  ]) {
    const m = new THREE.Mesh(
      bg,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { c: { value: new THREE.Color(...c) } },
        vertexShader: 'varying float y;void main(){y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying float y;uniform vec3 c;void main(){gl_FragColor=vec4(c*pow(clamp(1.-y/14.,0.,1.),2.6)*.5,1.);}'
      })
    );
    m.visible = false;
    m.layers.set(1);
    scene.add(m);
    mkM.push(m);
  }
  let last = performance.now(),
    hudT = 0,
    ft = [],
    qT = 0;
  const loop = now => {
    requestAnimationFrame(loop);
    const raw = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (document.hidden || G.bot) return;
    /* krótkie zwolnienie przy odbiciu i ostatnim ciosie */ tick(G.wolno > 0 ? ((G.wolno -= raw), raw * 0.3) : raw);
    hudT += raw;
    if (hudT > 0.12) {
      hudT = 0;
      G.hud?.();
    }
    render();
    qT += raw;
    if (G.autoQ !== 0 && G.on) {
      ft.push(raw);
      if (qT > 6) {
        const a = ft.sort((a, b) => a - b)[ft.length >> 1];
        if (a > 0.034 && G.q > 0) {
          if (U.uHi.value) U.uHi.value = grade.uniforms.hi.value = 0;
          else quality(G.q - 1);
        }
        ft = [];
        qT = 0;
      }
    }
  };
  requestAnimationFrame(loop);
}
export function tick(raw) {
  const pause = ui.open > 0 || !G.on;
  if (pause) G.keys = {};
  const p = G.p;
  let slow = 1;
  if (G.slowOn && G.focus > 0 && !pause) {
    slow = 0.35;
    G.focus -= raw * 18;
  } else {
    G.slowOn = 0;
    G.focus = Math.min(100, (G.focus ?? 100) + raw * 5);
  }
  grade.uniforms.sl.value += ((slow < 1 ? 1 : 0) - grade.uniforms.sl.value) * Math.min(1, raw * 6);
  const dt = pause ? 0 : Math.min(raw, 0.05) * slow;
  G.time += dt;
  U.uTime.value += raw * slow;
  U.uTime.value %= 1000;
  if (!pause) {
    if (!G.hold) {
      s.t += raw;
      if (s.t >= 1440) {
        s.t -= 1440;
        s.day++;
      }
    }
    const L = W.lightAt(p.x, p.z) * U.uLamp.value;
    p.vis = G.rooms?.tick(p) ?? clamp(L * 1.7 + U.uDay.value * 0.9 + 0.06, 0, 1);
    if (p.car) playerCar(dt);
    else playerFoot(dt);
    for (const a of [...G.actors]) {
      think(a, dt);
      if (a.dead) continue;
      G.omin?.(a, dt);
      a.m.position.set(a.x, 0, a.z);
      a.m.rotation.y = a.yaw;
      if (dist(a, p) < 95) animate(a.m, dt, a.v, { ...a.pose, down: a.down });
      if (a.y) a.m.position.y = a.y;
    }
    for (const c of [...G.cars]) {
      const osz = G.odrzuc?.(c, dt);
      if (c.ai && !osz) aiCar(c, dt);
      if (!c.dead) c.sync(dt);
    }
    population(dt);
    if (G.stars && G.time - G.seen > 9 + G.stars * 3 - lvl('skr') + (G.slady?.() || 0) + (G.trud?.('slad') || 0)) setStars(G.stars - 1);
    if (p.hp < 100 && !G.stars) p.hp = Math.min(100, p.hp + dt * 1.2);
    s.hp = p.hp;
    G.hurt = Math.max(0, (G.hurt || 0) - raw * 2);
    G.story?.tick();
    G.job?.tick();
    G.each?.(dt);
    const mk = [...(G.story?.mk || []).slice(0, 4), ...(G.job?.mk || []).slice(0, 1).map(m => ({ ...m, j: 1 }))];
    mkM.forEach((m, i) => {
      const t = i < 4 ? (G.story?.mk || [])[i] : (G.job?.mk || [])[0];
      m.visible = !!t && !p.indoor === !(t.x > 1340) && !(t.ogien && dist(t, p) < 30);
      if (t) m.position.set(t.x, 0, t.z);
      m.scale.set(p.indoor ? 0.4 : 1, p.indoor ? 0.16 : 1, p.indoor ? 0.4 : 1);
    });
  }
  if (G.ping?.t > 0) {
    G.ping.t -= raw * 1.6;
    ping.visible = true;
    ping.position.x = G.ping.x;
    ping.position.z = G.ping.z;
    ping.scale.setScalar(1 + (1 - G.ping.t) * 0.8);
    ping.material.opacity = Math.max(0, G.ping.t);
  } else ping.visible = false;
  dayNight();
  camera(raw);
  placeLights(p.x, p.z, raw);
  const c = p.car;
  if (c && c.m.userData.on) {
    const [lx, ly, lz] = c.m.userData.lp.p,
      S1 = Math.sin(c.yaw),
      C1 = Math.cos(c.yaw);
    headL.intensity = headP.intensity = c.m.userData.lampa ? 7 : 50;
    for (const [q, k] of [
      [headL, lx],
      [headP, -lx]
    ]) {
      q.position.set(c.x + S1 * lz + C1 * k, ly, c.z + C1 * lz - S1 * k);
      q.target.position.set(c.x + S1 * 20 + C1 * k * 1.6, 0.1 - (c.bp || 0) * 16, c.z + C1 * 20 - S1 * k * 1.6);
    }
  } else headL.intensity = headP.intensity = 0;
  $('#hurt').style.opacity = Math.max(G.hurt || 0, p.hp < 35 ? 0.5 : 0);
  const inny = pause
    ? null
    : G.cars.reduce((b, q) => {
        const d = q === c || !q.ai || Math.abs(q.v) < 0.3 ? 99 : dist(q, p);
        return d < (b?.d ?? 34) ? { c: q, d } : b;
      }, null);
  Snd.loop(
    c && !pause ? { t: c.type, v: c.v, g: naped(), k: 1, id: c } : null,
    inny && { t: inny.c.type, v: inny.c.v, g: 1, k: (1 - inny.d / 34) ** 2 * (p.indoor ? 0.15 : 0.6), id: inny.c },
    raw,
    G.cars.some(q => q.siren && dist(q, p) < 170) && !pause ? 1 : 0,
    p.indoor
  );
}
/* ---------- kadry komiksu, portrety ---------- */
function ink(cv, w, h, hard = 0.8, post = 0.55) {
  const x = cv.getContext('2d', { willReadFrequently: true }),
    I = x.getImageData(0, 0, w, h),
    d = I.data,
    g = new Float32Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
  const o = new Uint8ClampedArray(d);
  for (let y = 1; y < h - 1; y++)
    for (let X = 1; X < w - 1; X++) {
      const i = y * w + X,
        e = Math.abs(g[i - 1] - g[i + 1]) + Math.abs(g[i - w] - g[i + w]);
      let l = g[i];
      const q = (Math.floor(l * 7 + ((X + y) % 3) * 0.16) + 0.4) / 7,
        k = (1 + ((q + 0.02) / (l + 0.02) - 1) * post) * (1 - Math.min(0.75, e * 1.7 * hard));
      for (let c = 0; c < 3; c++) o[i * 4 + c] = d[i * 4 + c] * k * 1.18 + 5;
    }
  x.putImageData(new ImageData(o, w, h), 0, 0);
}
/* kreska plansz: kontur z wygładzonej jasności, cztery plamy tonu, raster w półcieniu, chłodny cień i ciepłe światło */
function tusz(cv, w, h) {
  const x = cv.getContext('2d', { willReadFrequently: true }),
    I = x.getImageData(0, 0, w, h),
    d = I.data,
    n = w * h,
    g = new Float32Array(n),
    b = new Float32Array(n),
    sk = h / 480,
    st = (a, c, v) => {
      const t = v < a ? 0 : v > c ? 1 : (v - a) / (c - a);
      return t * t * (3 - 2 * t);
    };
  for (let i = 0; i < n; i++) g[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
  for (let y = 1; y < h - 1; y++)
    for (let i = y * w + 1, e = y * w + w - 1; i < e; i++)
      b[i] = (g[i] * 4 + (g[i - 1] + g[i + 1] + g[i - w] + g[i + w]) * 2 + g[i - w - 1] + g[i - w + 1] + g[i + w - 1] + g[i + w + 1]) / 16;
  const kr = 2.6 * sk;
  for (let y = 2; y < h - 2; y++)
    for (let X = 2; X < w - 2; X++) {
      const i = y * w + X,
        gx = b[i + 1] - b[i - 1] + (b[i + 1 - w] - b[i - 1 - w] + b[i + 1 + w] - b[i - 1 + w]) * 0.5,
        gy = b[i + w] - b[i - w] + (b[i + w - 1] - b[i - w - 1] + b[i + w + 1] - b[i - w + 1]) * 0.5,
        l0 = b[i] * 0.6 + g[i] * 0.4,
        kon = st(0.09, 0.34, Math.abs(gx) + Math.abs(gy)) * st(0.02, 0.16, l0) * 0.82;
      let l = Math.min(1, l0 * 1.22 + 0.015);
      const q = l * 5,
        f = Math.floor(q);
      l = l * 0.35 + ((f + st(0.32, 0.68, q - f)) / 5) * 0.65;
      if (l > 0.09 && l < 0.46) {
        const r = Math.cos((X + y) / kr) * Math.cos((X - y) / kr);
        l *= 1 - 0.3 * st(0.1, 0.55, r) * (1 - Math.abs(l - 0.27) / 0.2);
      }
      l *= 1 - kon;
      const j = i * 4,
        k = l / (g[i] + 0.03),
        c = st(0, 0.75, l),
        T = [10 + 236 * c, 14 + 214 * c, 27 + 163 * c];
      for (let m = 0; m < 3; m++) d[j + m] = d[j + m] * k * 0.55 + T[m] * 0.45;
    }
  x.putImageData(I, 0, 0);
}
export function shot(o, w = 720, h = 460) {
  const sv = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov, v: G.p?.m.visible, t: s.t, li: lampL.intensity },
    tmp = [];
  if (o.t !== undefined) s.t = o.t * 60;
  dayNight();
  const P = o.p;
  if (G.p) G.p.m.visible = !!o.me;
  const hid = [];
  for (const a of G.actors) {
    hid.push([a.m, a.m.visible]);
    a.m.visible = !!o.world;
  }
  if (!o.world)
    for (const c of G.cars) {
      hid.push([c.m, c.m.visible]);
      c.m.visible = false;
    }
  if (mkM) mkM.forEach(m => (m.visible = false));
  if (ping) ping.visible = false;
  for (const a of o.a || []) {
    const m = person(a.o);
    m.position.set(P[0] + a.x, a.y || 0, P[1] + a.z);
    m.rotation.y = a.r || 0;
    m.userData.t = a.t || 1.2;
    for (let i = 0; i < 12; i++) animate(m, 0.1, a.v || 0, a.pose || {});
    scene.add(m);
    tmp.push(m);
  }
  for (const c of o.c || []) {
    const m = car(c.t, c.color);
    m.position.set(P[0] + c.x, 0, P[1] + c.z);
    m.rotation.y = c.r || 0;
    lights(m, c.on ?? 1);
    scene.add(m);
    tmp.push(m);
  }
  cam.fov = (o.f || 42) * (o.tusz && w / h > 2.6 ? 1.22 : o.tusz && w / h < 1.3 ? 1.32 : 1);
  cam.updateProjectionMatrix();
  cam.position.set(P[0] + o.e[0], o.e[1], P[1] + o.e[2]);
  cam.lookAt(P[0] + o.l[0], o.l[1], P[1] + o.l[2]);
  const lx = P[0] + (o.L || o.l)[0],
    lz = P[1] + (o.L || o.l)[2];
  lampI = -2;
  lampL.intensity = 0;
  R.shadowMap.needsUpdate = true;
  placeLights(lx, lz, 0);
  lampL.intensity = 0;
  placeLights(lx, lz, 1);
  if (!o.nokey) {
    lampL.position.set(lx + (o.e[0] - o.l[0]) * 0.1 + 2.6, 4.6, lz + (o.e[2] - o.l[2]) * 0.1 - 2.2);
    lampL.target.position.set(lx, 0.9, lz);
    lampL.intensity = 48 * (1 - U.uDay.value * 0.7);
  }
  lampL.updateMatrixWorld();
  lampL.target.updateMatrixWorld();
  warm.position.set(P[0] + (o.w || [0, 0, 0])[0], (o.w || [0, 0, 0])[1], P[1] + (o.w || [0, 0, 0])[2]);
  warm.intensity = o.w ? 14 : 0;
  render();
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const el = R.domElement,
    A = el.width / el.height,
    B = w / h;
  let sw = el.width,
    sh = el.height;
  if (A > B) sw = sh * B;
  else sh = sw / B;
  cv.getContext('2d').drawImage(el, (el.width - sw) / 2, (el.height - sh) / 2, sw, sh, 0, 0, w, h);
  if (!o.raw) (o.tusz ? tusz : ink)(cv, w, h);
  /* gdzie jest głowa mówiącego, żeby dymek jej nie zasłonił */
  const mw = (o.a || []).find(a => a.pose?.talk) || (o.a || []).at(-1);
  if (mw) {
    const q = new V3(P[0] + mw.x, (mw.y || 0) + 1.62, P[1] + mw.z).project(cam);
    cv._gl = [(q.x * (el.width / sw) + 1) / 2, (1 - q.y * (el.height / sh)) / 2];
  }
  tmp.forEach(m => {
    scene.remove(m);
    m.traverse(q => {
      q.geometry?.dispose();
      q.skeleton?.dispose();
    });
  });
  hid.forEach(([m, v]) => (m.visible = v));
  if (G.p) G.p.m.visible = sv.v;
  cam.position.copy(sv.p);
  cam.quaternion.copy(sv.q);
  cam.fov = sv.f;
  cam.updateProjectionMatrix();
  s.t = sv.t;
  warm.intensity = 0;
  lampL.intensity = 0;
  lampI = -2;
  dayNight();
  return cv;
}
export async function comic(list) {
  if (G.bot && !G.botShots) return;
  const MX = [380e3, 700e3, 1050e3][G.q ?? 1] || 700e3;
  const ps = list.map((q, i) => {
    const A = comicKadr(list.length, i),
      h = Math.round(Math.sqrt(MX / Math.max(1, A)));
    return { cv: shot({ ...q.s, tusz: 1 }, Math.round(h * A), h), cap: q.cap, say: q.say };
  });
  await comicPage(ps);
}
let pS, pC;
const pc = new Map();
ui.portrait = (n, cv) => {
  const x = cv.getContext('2d');
  x.fillStyle = '#14120f';
  x.fillRect(0, 0, 300, 380);
  const o = n?.o || (n && !n.o ? n : LOOKS[s.look]),
    k = JSON.stringify(o);
  if (!pc.has(k)) {
    if (!pS) {
      pS = new THREE.Scene();
      pC = new THREE.PerspectiveCamera(24, 300 / 380, 0.1, 20);
      const a = new THREE.SpotLight('#ffc890', 26, 0, 0.6, 0.5),
        b = new THREE.DirectionalLight('#6f8fd0', 1.5);
      a.position.set(1.7, 52.6, 1.7);
      a.target.position.set(0, 51.6, 0);
      b.position.set(-3, 53, -2.5);
      b.target.position.set(0, 51.5, 0);
      pS.add(a, a.target, b, b.target, new THREE.HemisphereLight('#667', '#321', 0.6));
      const bg = document.createElement('canvas');
      bg.width = 150;
      bg.height = 190;
      const bx = bg.getContext('2d'),
        gr = bx.createRadialGradient(98, 70, 8, 80, 90, 150);
      gr.addColorStop(0, '#6a5438');
      gr.addColorStop(0.45, '#2e2a28');
      gr.addColorStop(1, '#0c0d12');
      bx.fillStyle = gr;
      bx.fillRect(0, 0, 150, 190);
      bx.fillStyle = '#0006';
      for (let i = 0; i < 7; i++) bx.fillRect(0, 12 + i * 26, 150, 11);
      const bt = new THREE.CanvasTexture(bg);
      bt.colorSpace = THREE.SRGBColorSpace;
      pS.background = bt;
      const f = new THREE.DirectionalLight('#ffb98a', 0.5);
      f.position.set(-1.2, 51.2, 3);
      f.target.position.set(0, 51.5, 0);
      a.castShadow = true;
      a.shadow.mapSize.set(1024, 1024);
      a.shadow.radius = 5;
      a.shadow.bias = -0.0008;
      a.shadow.normalBias = 0.012;
      a.shadow.camera.near = 0.6;
      a.shadow.camera.far = 5;
      pS.add(f, f.target);
    }
    const m = person(o);
    m.rotation.y = 0.42;
    pS.add(m);
    animate(m, 0.01, 0, {});
    m.position.y = 50;
    m.updateMatrixWorld(true);
    const hy = m.userData.hd ? m.userData.hd.getWorldPosition(new V3()).y : 51.55;
    pC.position.set(-0.1, hy + 0.09, 1.32);
    pC.lookAt(0.01, hy + 0.02, 0);
    R.setRenderTarget(null);
    const cs = R.outputColorSpace;
    R.toneMapping = THREE.ACESFilmicToneMapping;
    R.toneMappingExposure = 1.5;
    const pr = R.getPixelRatio(),
      H = Math.min(R.domElement.height, 760),
      Q = (H * 300) / 380;
    R.setViewport(0, 0, Q / pr, H / pr);
    R.render(pS, pC);
    const c = document.createElement('canvas');
    c.width = 300;
    c.height = 380;
    c.getContext('2d').drawImage(R.domElement, 0, R.domElement.height - H, Q, H, 0, 0, 300, 380);
    R.toneMapping = THREE.NoToneMapping;
    R.setViewport(0, 0, innerWidth, innerHeight);
    pS.remove(m);
    ink(c, 300, 380, 0.35, 0.25);
    pc.set(k, c);
  }
  x.drawImage(pc.get(k), 0, 0);
};
