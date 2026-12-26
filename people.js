// Postacie: siatka MakeHuman (CC0) ze szkieletem, ubrania dopasowane do sylwetki (narzedzia/ludzie.py -> ludzie.bin).
import * as THREE from 'three';
import { lit } from './world.js';
let H,
  B,
  env = null;
const cache = new Map();
export async function loadPeople(u = 'ludzie.bin') {
  const b = await (await fetch(u)).arrayBuffer(),
    n = new DataView(b).getUint32(0, true);
  H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  B = { b, o: n + 4 };
}
/* mapa otoczenia: noc, ciepła latarnia z boku, zimne niebo; daje połysk skórze, oczom i tkaninie */
export function setupPeopleEnv(R) {
  const s = new THREE.Scene(),
    a = (w, h, x, y, z, c, k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
  s.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(20, 24, 16),
      new THREE.ShaderMaterial({
        side: 1,
        vertexShader: 'varying float y;void main(){y=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(mix(vec3(.05,.042,.036),vec3(.07,.1,.17),smoothstep(-.2,.5,y)),1.);}'
      })
    )
  );
  a(4, 6, 7, 5, 4, '#ffb066', 7);
  a(3, 8, -8, 3, -3, '#6f94d8', 3.2);
  a(10, 2, 0, 9, 0, '#8fa4cc', 0.8);
  const p = new THREE.PMREMGenerator(R);
  env = p.fromScene(s, 0.02).texture;
  mats.forEach(m => {
    m.envMap = env;
    m.needsUpdate = true;
  });
  p.dispose();
}
const mats = [];
/* jeden materiał; aK: x = rodzaj (0 skóra, 1 tkanina, 2 skóra licowa/metal, 3 włosy, 4 oko), y = połysk */
function mk(o) {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    side: THREE.DoubleSide,
    shadowSide: THREE.DoubleSide,
    envMapIntensity: 0.55,
    ...o
  });
  lit(m, { key: 'czl', k: '1.35' });
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r);
    s.vertexShader =
      'attribute vec2 aK;varying vec2 vK;varying vec3 vB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=aK;vB=position;');
    s.fragmentShader =
      `varying vec2 vK;varying vec3 vB;
float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float hn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 splot(vec3 c,vec3 p,float w){float x=p.x*.94+p.z*.7,y=p.y,n=hn(p*vec3(26.,9.,26.));c*=.86+.26*n;c*=.93+.14*hh(floor(p*900.));
if(w>.35){float s=fract(x*24.),z=abs(s-.5)*2.,l=fract(y*78.+z*1.6);c*=.86+.26*smoothstep(.35,.65,l);}
else if(w>.25){float a=smoothstep(.42,.47,abs(fract(x*17.)-.5)),b=smoothstep(.42,.47,abs(fract(y*17.)-.5));c*=1.-.2*a-.2*b;c+=vec3(.03,.016,.008)*smoothstep(.485,.495,abs(fract(x*17.+.5)-.5)+0.)*.6;}
else if(w>.15){c*=1.+.5*smoothstep(.475,.49,abs(fract(x*30.)-.5));}
else if(w>.05){c*=.8+.4*hn(p*330.);c*=1.+.55*step(.94,hh(floor(p*430.)));}return c;}
float bmp(vec3 p,float k){return k<.5?hn(p*700.)*.00022+hn(p*220.)*.0002:k<1.5?(hn(p*vec3(15.,7.,15.))*.011+hn(p*vec3(38.,16.,38.)+3.)*.0035+(sin(p.y*1900.)*sin((p.x+p.z)*1900.))*.00004):k>2.5&&k<3.5?hn(p*vec3(420.,34.,420.))*.0014:0.;}
` +
      s.fragmentShader
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=vK.y;if(vK.x<.5)roughnessFactor+=hn(vB*160.)*.16-.05;')
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
{if(!(dot(normal,normal)>.01))normal=normalize(vViewPosition+1e-4);float dz=length(vViewPosition);if(dz<14.){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float b0=bmp(vB,vK.x),bx=bmp(vB+dFdx(vB),vK.x)-b0,by=bmp(vB+dFdy(vB),vK.x)-b0;vec3 r1=cross(dy,normal),r2=cross(normal,dx);float d=dot(dx,r1);vec3 g=sign(d)*(bx*r1+by*r2);vec3 nb=abs(d)*normal-g;if(dot(nb,nb)>1e-16)normal=normalize(mix(normal,normalize(nb),smoothstep(14.,5.,dz)*(vK.x<1.5&&vK.x>.5?.85:1.)));}}`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
{float dz=length(vViewPosition),bl=smoothstep(16.,6.,dz);if(vK.x>.5&&vK.x<1.5)diffuseColor.rgb=mix(diffuseColor.rgb,splot(diffuseColor.rgb,vB,vK.x-1.),bl);
else if(vK.x>2.5&&vK.x<3.5){float s=hn(vB*vec3(520.,26.,520.)),t=hn(vB*vec3(150.,12.,150.)+7.);diffuseColor.rgb*=(.5+.62*s)*(.72+.5*t);}
else if(vK.x<.5){float a=hn(vB*55.),b=hn(vB*vec3(420.));diffuseColor.rgb*=vec3(1.)+(a-.5)*vec3(.1,.17,.17)*bl;diffuseColor.rgb*=1.-.13*smoothstep(.72,.95,b)*bl;}}`
        )
        .replace(
          '#include <opaque_fragment>',
          `{float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),3.);if(vK.x<.5){float l=dot(outgoingLight,vec3(.33))/max(.02,dot(diffuseColor.rgb,vec3(.33)));outgoingLight+=diffuseColor.rgb*vec3(.55,.13,.06)*smoothstep(.0,.35,l)*smoothstep(1.1,.35,l)*.2;outgoingLight+=diffuseColor.rgb*vec3(.9,.3,.18)*fr*.14*(outgoingLight+.02);}else if(vK.x>2.5&&vK.x<3.5){float q=pow(clamp(1.-abs(normalize(normal).y-.35)*2.4,0.,1.),3.);outgoingLight+=diffuseColor.rgb*outgoingLight*q*(1.2+2.*hn(vB*vec3(520.,20.,520.)));}else if(vK.x<1.5)outgoingLight+=(diffuseColor.rgb*.5+.02)*fr*(outgoingLight*2.+.012);}
#include <opaque_fragment>`
        );
  };
  m.customProgramCacheKey = () => 'czl5';
  if (env) m.envMap = env;
  mats.push(m);
  return m;
}
let mat;
const col = c => new THREE.Color(c);
const A = (T, o, n) => new T(B.b, B.o + o, n);
const RND = s => () => {
  s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) | 0;
  return ((s ^ (s >>> 13)) >>> 0) / 4294967296;
};
/* wersja uproszczona: co druga krawędź sklejona (dla dali) liczona raz na zestaw części */
function decim(pos, ix, cell, si, sw) {
  /* ręka nie skleja się z połą płaszcza, choć w spoczynku jej dotyka */ const reka = i => {
    for (let k = 0; k < 4; k++) if (si[i * 4 + k] > 14 && sw[i * 4 + k] > 90) return si[i * 4 + k];
    let b = 0,
      w = -1;
    for (let k = 0; k < 4; k++)
      if (sw[i * 4 + k] > w) {
        w = sw[i * 4 + k];
        b = si[i * 4 + k];
      }
    return b < 3 || b > 8 ? 0 : b < 6 ? 1 : 2;
  };
  const m = new Map(),
    r = new Uint32Array(pos.length / 3);
  for (let i = 0; i < r.length; i++) {
    const y = pos[i * 3 + 1],
      c = y > 1.42 ? cell * 0.62 : cell,
      k = Math.round(pos[i * 3] / c) + ',' + Math.round(y / c) + ',' + Math.round(pos[i * 3 + 2] / c) + ',' + reka(i);
    if (!m.has(k)) m.set(k, i);
    r[i] = m.get(k);
  }
  const o = [];
  for (let i = 0; i < ix.length; i += 3) {
    const a = r[ix[i]],
      b = r[ix[i + 1]],
      c = r[ix[i + 2]];
    if (a !== b && b !== c && a !== c) o.push(a, b, c);
  }
  return o;
}
function build(o) {
  const {
      coat = '#3a3630',
      pants = '#1d1e22',
      skin = '#a87f66',
      hat = 'fedora',
      hatC = '#26231f',
      woman = 0,
      scarf,
      hair = '#2a1c12',
      long = 1,
      must = 0,
      fat = 1,
      face = 0,
      age = 0,
      up = 0
    } = o,
    r = RND(face * 7919 + 13),
    P = [];
  const V = woman ? { w: 1 - age, wo: age } : { m: 1, mf: 0, mo: 0 };
  if (!woman) {
    const f = Math.max(-0.12, Math.min(1.25, (fat - 1) * 4));
    V.mf = f * (1 - age * 0.5);
    V.mo = age;
    V.m = 1 - V.mf - V.mo;
  }
  const wh = hat !== 'none' && hat !== 'szpital',
    C = col(coat),
    shirt = hat === 'mo' ? C.clone().multiplyScalar(1.25) : col(o.shirt || ['#c9c4b6', '#b9bcc0', '#bfae92', '#8f9aa6'][(r() * 4) | 0]),
    tie = col(o.tie || scarf || ['#5a1414', '#1e2a3c', '#3a3326', '#23382c'][(r() * 4) | 0]),
    hr = col(hair)
      .lerp(col('#6a5a44'), 0.34)
      .lerp(col('#77736c'), age * 0.75),
    sk = col(skin).lerp(col('#c79a80'), 0.45),
    leather = col('#15100c'),
    dk = C.clone().multiplyScalar(0.82);
  /* tkanina: 0 gładka, .1 melanż, .2 prążek, .3 krata, .4 jodełka */ const Wz =
      hat === 'mo' || hat === 'szpital' ? 0.1 : (woman ? [0.1, 0.3, 0.1, 0.4, 0] : long ? [0.4, 0.1, 0.4, 0.3, 0.1] : [0.1, 0.2, 0.4, 0.1, 0.3])[face % 5],
    Wp = hat === 'mo' ? 0.1 : [0.1, 0.2, 0.1, 0.4][face % 4],
    teczowka = [
      [1, 1, 1],
      [0.9, 1.5, 2.1],
      [0.55, 0.45, 0.4],
      [0.8, 1.35, 1],
      [1.2, 1.55, 1.9]
    ][face % 5];
  const a = (n, c, k, s) =>
    P.push([
      n,
      c,
      k === 1
        ? 1 +
          (n === 'trousers'
            ? Wp
            : /^(top|coat|dress$|lapel|collar|pocket)/.test(n)
              ? Wz
              : /^(tie|knot)/.test(n)
                ? [0, 0.2, 0.3][face % 3]
                : /^(shirt)/.test(n)
                  ? 0
                  : 0.1)
        : k,
      s
    ]);
  a('head', sk, 0, 0.54);
  a('eyes', col('#fff'), 4, 0.06);
  a('handR', hat === 'mo' ? leather : sk, hat === 'mo' ? 2 : 0, 0.55);
  a('handL', hat === 'mo' ? leather : sk, hat === 'mo' ? 2 : 0, 0.55);
  for (const f of ['fistR', 'fistL']) a(f, hat === 'mo' ? leather : sk, hat === 'mo' ? 2 : 0, 0.55);
  a('top', C, 1, 0.92);
  if (woman) {
    a('dress', C, 1, 0.92);
    a('legs', sk.clone().multiplyScalar(0.8), 0, 0.5);
    a('heelR', leather, 2, 0.3);
    a('heelL', leather, 2, 0.3);
    a('stilts', leather, 2, 0.3);
    a('dressC', scarf ? col(scarf) : dk, 1, 0.85);
    a('belt', dk.clone().multiplyScalar(0.6), 2, 0.45);
    if (hat !== 'chusta') {
      a('hairW', hr, 3, 0.5);
      a('bob', hr, 3, 0.5);
    }
  } else {
    a('trousers', col(pants), 1, 0.94);
    a('shoeR', leather, 2, 0.42);
    a('shoeL', leather, 2, 0.42);
    a(long ? 'coatL' : 'coatS', C, 1, 0.92);
    a('buttons', col('#1a1512'), 2, 0.3);
    a('pocketR', dk, 1, 0.92);
    a('pocketL', dk, 1, 0.92);
    a('hairM', hr, 3, 0.55);
    a('shirtC', shirt, 1, 0.85);
    if (long || hat === 'mo') a('belt', long && hat !== 'mo' ? C.clone().multiplyScalar(0.7) : leather, 2, 0.5);
    if (scarf && !o.tie) a('scarf', col(scarf), 1, 0.95);
    a('shirt', shirt, 1, 0.85);
    if (o.notie !== 1) {
      a('tie', tie, 1, 0.6);
      a('knot', tie, 1, 0.6);
    }
    a('lapelR', dk, 1, 0.9);
    a('lapelL', dk, 1, 0.9);
    a(long && (up || face % 3 === 0) ? 'collarUp' : 'collar', dk, 1, 0.9);
    if (must) a('must', hr.clone().multiplyScalar(0.8), 3, 0.6);
  }
  if (hat === 'fedora') {
    a('fedora', col(hatC), 1, 0.88);
    a('bandF', col('#0c0b0a'), 1, 0.5);
  }
  if (hat === 'mo') {
    a('mo', col('#33404c'), 1, 0.85);
    a('bandM', col('#5c1a18'), 1, 0.8);
    a('visorM', col('#0a0a0b'), 2, 0.16);
    a('badge', col('#c9c4b4'), 2, 0.25);
  }
  if (hat === 'kaszkiet') {
    a('kaszkiet', col(hatC), 1, 0.95);
    a('visorK', col(hatC).multiplyScalar(0.8), 1, 0.9);
  }
  if (hat === 'chusta') a('chusta', col(scarf || '#6a2a2a'), 1, 0.9);
  let nv = 0,
    nt = 0;
  P.forEach(([n]) => {
    nv += H.parts[n].n;
    nt += H.parts[n].t;
  });
  const pos = new Float32Array(nv * 3),
    cl = new Float32Array(nv * 3),
    kk = new Float32Array(nv * 2),
    si = new Uint8Array(nv * 4),
    sw = new Uint8Array(nv * 4),
    ix = new Uint32Array(nt * 3);
  let v = 0,
    t = 0;
  const fw = H.faceO.map((_, i) => {
      const q = r();
      return q < 0.45 ? 0 : (q - 0.45) * (woman ? 0.9 : 1.7) * (i > 14 ? 0.8 : 1);
    }),
    clip = wh && hat !== 'chusta' ? 0.064 : 9;
  let eyeY = 0;
  {
    const q = H.parts.eyes;
    for (const k in V)
      if (V[k]) {
        const p = A(Int16Array, q.p[k], 3);
        eyeY += (p[1] / 16000) * V[k];
      }
  }
  for (const [n, c, k, sh] of P) {
    const g = H.parts[n],
      T = A(Uint16Array, g.T, g.t * 3),
      I = A(Uint8Array, g.si, g.n * 4),
      Sw = A(Uint8Array, g.sw, g.n * 4);
    const CC = [0, 0, 0, 0],
      L = Object.keys(V)
        .filter(q => V[q])
        .map(q => [A(Int16Array, g.p[q], g.n * 3), A(Uint8Array, g.c[q], g.n * 4), V[q]]);
    for (let i = 0; i < g.n; i++) {
      const j = v + i;
      for (const [p, , w] of L) for (let d = 0; d < 3; d++) pos[j * 3 + d] += (p[i * 3 + d] * w) / 16000;
      CC.fill(0);
      for (const [, q, w] of L) for (let d = 0; d < 4; d++) CC[d] += q[i * 4 + d] * w;
      const br = CC[3] / 127 - 1;
      cl[j * 3] = (CC[0] / 80) * c.r;
      cl[j * 3 + 1] = (CC[1] / 80) * c.g;
      cl[j * 3 + 2] = (CC[2] / 80) * c.b;
      let kd = k;
      if (n === 'head' && br > 0.02) {
        const b = Math.min(1, br);
        cl[j * 3] += (hr.r * 0.6 - cl[j * 3]) * b;
        cl[j * 3 + 1] += (hr.g * 0.6 - cl[j * 3 + 1]) * b;
        cl[j * 3 + 2] += (hr.b * 0.6 - cl[j * 3 + 2]) * b;
      }
      if (n === 'eyes' && CC[0] / 80 < 0.235 && CC[0] > 1.6) {
        cl[j * 3] *= teczowka[0];
        cl[j * 3 + 1] *= teczowka[1];
        cl[j * 3 + 2] *= teczowka[2];
      }
      kk[j * 2] = kd;
      kk[j * 2 + 1] = sh;
    }
    if (n === 'head')
      H.faceO.forEach((o_, f) => {
        if (!fw[f]) return;
        const d = A(Int16Array, o_, g.n * 3);
        for (let i = 0; i < g.n * 3; i++) pos[v * 3 + i] += (d[i] / 60000) * fw[f];
      });
    si.set(I, v * 4);
    sw.set(Sw, v * 4);
    if (/^(hand|fist)/.test(n)) {
      const o_ = n[0] === 'f' ? 17 : 15;
      for (let i = v * 4; i < (v + g.n) * 4; i++)
        if (si[i] === 5) si[i] = o_;
        else if (si[i] === 8) si[i] = o_ + 1;
    }
    if (n === 'hairM' || n === 'hairW') {
      for (let i = 0; i < T.length; i += 3) {
        if (pos[(v + T[i]) * 3 + 1] - eyeY > clip && pos[(v + T[i + 1]) * 3 + 1] - eyeY > clip) continue;
        ix[t++] = T[i] + v;
        ix[t++] = T[i + 1] + v;
        ix[t++] = T[i + 2] + v;
      }
    } else if (n === 'head' && wh) {
      for (let i = 0; i < T.length; i += 3) {
        if (pos[(v + T[i]) * 3 + 1] - eyeY > 0.088) continue;
        ix[t++] = T[i] + v;
        ix[t++] = T[i + 1] + v;
        ix[t++] = T[i + 2] + v;
      }
    } else {
      const hem = (n === 'trousers' && long) || n === 'legs' ? (woman ? 0.58 : 0.5) : 9;
      for (let i = 0; i < T.length; i += 3) {
        if (pos[(v + T[i]) * 3 + 1] > hem) continue;
        ix[t++] = T[i] + v;
        ix[t++] = T[i + 1] + v;
        ix[t++] = T[i + 2] + v;
      }
    }
    v += g.n;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
  g.setAttribute('aK', new THREE.BufferAttribute(kk, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
  g.setIndex(new THREE.BufferAttribute(ix.slice(0, t), 1));
  g.computeVertexNormals();
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -0.2, -1), new THREE.Vector3(1, 2, 1));
  const lod = c => {
      const lo = new THREE.BufferGeometry();
      for (const k in g.attributes) lo.setAttribute(k, g.attributes[k]);
      lo.setIndex(decim(pos, g.index.array, c, si, sw));
      lo.boundingSphere = g.boundingSphere;
      lo.boundingBox = g.boundingBox;
      return lo;
    },
    lo = lod(0.036),
    mid = lod(0.016);
  const J = new Float32Array(57);
  for (const k in V) for (let i = 0; i < 45; i++) J[i] += (H.joints[k][i] || 0) * V[k];
  for (let i = 0; i < 3; i++) {
    J[45 + i] = J[51 + i] = J[15 + i];
    J[48 + i] = J[54 + i] = J[24 + i];
  }
  g.userData.tr = [g, mid, lo].map(q => (q.index.count / 3) | 0);
  return { g, lo, mid, J, use: 0 };
}
/* 15, 16: otwarte dłonie, 17, 18: pięści; widać jedną parę naraz */
const PAR = [-1, 0, 1, 1, 3, 4, 1, 6, 7, 0, 9, 10, 0, 12, 13, 5, 8, 5, 8];
let seed = 1;
export function person(o = {}) {
  mat ||= mk();
  if (o.face === undefined) o = { ...o, face: (o.fid ??= 1 + ((seed = (seed * 48271) % 2147483647) % 24)) };
  const k = JSON.stringify(o);
  let d = cache.get(k);
  if (d) {
    cache.delete(k);
    cache.set(k, d);
  } else {
    cache.set(k, (d = build(o)));
    if (cache.size > 70)
      for (const [q, e] of cache)
        if (e.use <= 0) {
          e.g.dispose();
          e.lo.dispose();
          e.mid.dispose();
          cache.delete(q);
          if (cache.size <= 60) break;
        }
  }
  const root = new THREE.Group(),
    J = d.J,
    b = PAR.map(() => new THREE.Bone()),
    p = i => new THREE.Vector3(J[i * 3], J[i * 3 + 1], J[i * 3 + 2]);
  PAR.forEach((q, i) => {
    if (q >= 0) {
      b[i].position.copy(p(i).sub(p(q)));
      b[q].add(b[i]);
    } else b[i].position.copy(p(i));
  });
  root.add(b[0]);
  b[2].scale.setScalar(1.06);
  root.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(b),
    m = new THREE.SkinnedMesh(d.g, mat),
    l = new THREE.SkinnedMesh(d.lo, mat),
    n = new THREE.SkinnedMesh(d.mid, mat),
    L = new THREE.LOD();
  L.addLevel(m, 0);
  L.addLevel(n, 5);
  L.addLevel(l, 14);
  root.add(L);
  m.bind(sk, new THREE.Matrix4());
  l.bind(sk, new THREE.Matrix4());
  n.bind(sk, new THREE.Matrix4());
  n.castShadow = n.receiveShadow = true;
  m.castShadow = l.castShadow = true;
  m.receiveShadow = l.receiveShadow = true;
  for (const q of [m, n, l]) {
    q.boundingSphere = d.g.boundingSphere;
    q.boundingBox = d.g.boundingBox;
  }
  d.use++;
  root.addEventListener('removed', () => {
    d.use--;
  });
  root.addEventListener('added', () => {
    if (root.userData.rm) d.use++;
    root.userData.rm = 1;
  });
  root.userData = {
    hips: b[0],
    chest: b[1],
    hd: b[2],
    hy: b[0].position.y,
    L: [
      [b[9], b[10], b[11]],
      [b[12], b[13], b[14]]
    ],
    A: [
      [b[3], b[4], b[5]],
      [b[6], b[7], b[8]]
    ],
    t: Math.random() * 6,
    blend: 0,
    sk,
    dl: [b[15], b[16]],
    pi: [b[17], b[18]]
  };
  for (const q of root.userData.pi) q.scale.setScalar(0.001);
  root.rotation.order = 'YXZ';
  root.scale.setScalar(o.sc || (o.woman ? 1.0 : 0.97 + ((o.face * 37) % 10) * 0.007));
  return root;
}
const R = (b, x, y = 0, z = 0) => b.rotation.set(x, y, z);
/* stopy stoją na ziemi, biodra ruszają się nad nimi. st[i] = [w przód, uniesienie, pięta w górę, skręt stopy, w bok] */
function stopy(u, w) {
  const h = u.hips,
    yw = h.rotation.y,
    c = Math.cos(yw),
    s = Math.sin(yw);
  for (const i of [0, 1]) {
    const [B, K, A] = u.L[i],
      [fz, up, pi, sk, fx = 0] = u.st[i],
      a = K.position.length(),
      b = A.position.length(),
      y0 = u.hy + B.position.y + K.position.y + A.position.y;
    const x = u.hx + B.position.x * 1.35 + fx - h.position.x,
      z = u.hz + fz + pi * 0.035 - h.position.z,
      lx = x * c - z * s - B.position.x,
      lz = x * s + z * c - B.position.z,
      ly = h.position.y + B.position.y - y0 - up - pi * 0.11,
      d = Math.min(a + b - 0.003, Math.hypot(lx, ly, lz)),
      th = Math.atan2(lx, ly),
      dy = Math.hypot(lx, ly);
    const al = -Math.atan2(lz, dy) - Math.acos(Math.min(1, (a * a + d * d - b * b) / (2 * a * d))),
      kn = Math.acos(Math.max(-1, Math.min(1, (d * d - a * a - b * b) / (2 * a * b)))),
      mix = (r, x, y, z) => {
        r.x += (x - r.x) * w;
        r.y += (y - r.y) * w;
        r.z += (z - r.z) * w;
      },
      hx = h.rotation.x;
    mix(B.rotation, al - hx, 0, th);
    mix(K.rotation, kn, 0, 0);
    mix(A.rotation, -(al + kn) + pi, sk - yw, -th);
  }
}
/* postawa i ciosy. cios: 0 lewy prosty, 1 prawy prosty, 2 sierp (hak 1 = podbródkowy, 2 = zamach łomem z góry); nis = w brzuch; pk = chwila trafienia (ułamek ruchu); zam = zamach wroga.
   Siła idzie od nóg: biodra cofają się w zamachu, potem wchodzą w cios, pięta tylnej nogi się odrywa, druga ręka pilnuje brody */
function bij(u, st, e, b, D) {
  const g = (u.gd = (u.gd || 0) + ((st.garda ? 1 : 0) - (u.gd || 0)) * e(16)),
    h = u.cios ?? 1,
    n = h ? 1 : 0,
    sg = n ? 1 : -1,
    hak = h === 2 ? u.hak || 0 : 0,
    nis = h !== 2 && u.nis ? 1 : 0;
  let k = 0;
  let kb = 0,
    kc = 0;
  if (u.punch > 0) {
    const q0 = 1 - u.punch,
      pk = u.pk || (h === 2 ? 0.37 : 0.3),
      wu = u.zw ? 0 : pk * 0.42,
      fk = q => {
        q = Math.max(0, Math.min(1, q));
        if (q < wu) return -Math.sin((q / wu) * 1.571);
        if (q < pk) {
          const t = (q - wu) / (pk - wu);
          return -1 + 2 * (1 - (1 - t) ** 3);
        }
        const t = Math.min(1, (q - pk) / (1 - pk));
        return t < 0.16 ? 1 : 1 - ((t - 0.16) / 0.84) ** 2 * (3 - (2 * (t - 0.16)) / 0.84);
      };
    k = fk(q0);
    /* łańcuch: noga i biodro ruszają pierwsze, potem bark, na końcu łokieć */ const wy = q0 < pk ? 1 : 0;
    kb = fk(q0 + 0.05 * wy);
    kc = fk(q0 + 0.025 * wy);
  }
  const p = Math.max(0, k),
    z = Math.max(u.zam ? Math.sin(Math.min(1, u.zam) * 1.571) : 0, -k),
    mc = h === 2 ? 1 : n ? 0.75 : 0.5,
    f = u.t,
    bu = (1 - b) * (1 - p),
    kr = (u.krok = (u.krok || 0) + ((st.krok || 0) - (u.krok || 0)) * e(8));
  for (const i of [0, 1]) {
    const q = i ? -1 : 1;
    R(u.A[i][0], -0.72 - g * 0.3 + Math.sin(f * 1.5 + i * 2) * 0.045 * bu, q * (0.2 + g * 0.24), q * -0.04);
    R(u.A[i][1], -1.7 - g * 0.16, q * 0.3);
    R(u.A[i][2], -0.1);
  }
  if (p || z) {
    const A = u.A[n];
    if (hak === 2) {
      R(A[0], -0.95 - z * 1.75 - p * 0.25, 0, sg * 0.12);
      R(A[1], -1.1 - z * 0.5 + p * 0.9);
    } else if (hak) {
      R(A[0], -0.5 + z * 0.75 - p * 1.35, sg * -0.1, sg * 0.1 * z);
      R(A[1], -1.55 - p * 0.15 + z * 0.35);
    } else if (h === 2) {
      R(A[0], -1.12 + z * 0.7 - p * 0.32, sg * -0.1, sg * (0.35 + 0.55 * z + 0.35 * p));
      R(A[1], -1.45 + z * 0.3 + p * 0.3);
    } else {
      R(A[0], -0.86 - p * (nis ? 0.42 : 0.72) + z * 0.82, sg * -0.18 * (1 - p));
      R(A[1], -1.72 + p ** 1.7 * 1.56 - z * 0.28, sg * -0.3 * (1 - p));
    }
    R(A[2], 0);
  }
  const post = -0.2 * (1 - b),
    zz = u.zam ? z : 0,
    pB = Math.max(0, kb),
    zB = Math.max(zz, -kb),
    pC = Math.max(0, kc),
    zC = Math.max(zz, -kc),
    hy = sg * mc * (pB * 0.5 - zB * 0.38),
    cy = sg * (pC * (h === 2 ? 0.95 : n ? 0.75 : 0.5) - zC * (h === 2 ? 0.8 : 0.5));
  u.hips.rotation.y += post + hy;
  u.chest.rotation.y = post * 0.6 + cy;
  u.hd.rotation.y = -(post * 1.6 + hy + cy) * 0.86;
  u.chest.rotation.z += sg * (z * 0.1 - p * 0.1) * mc;
  u.chest.rotation.x +=
    0.1 + g * 0.13 + p * (0.1 + mc * 0.16 + nis * 0.32 - (hak === 1 ? 0.3 : 0)) - z * (0.08 - (hak === 1 ? 0.4 : 0)) + z * (hak === 2 ? -0.18 : 0);
  u.hd.rotation.x += 0.1 + g * 0.16 - p * 0.08;
  if (b < 0.5) {
    const w = 1 - b * 2,
      dz = w * (p * 0.17 * (0.55 + mc * 0.5) - z * 0.1 * mc - 0.02),
      dx = w * (Math.sin(f * 1.15) * 0.028 * bu + sg * z * 0.05 * mc),
      dn = w * (0.055 + g * 0.03 + Math.abs(Math.sin(f * 1.5)) * 0.014 * bu + z * 0.05 * mc + nis * p * 0.1 + (hak === 1 ? z * 0.09 - p * 0.05 : 0)),
      kk = Math.sin(f * 3.4) * kr;
    u.hips.position.z += dz;
    u.hips.position.x += dx;
    u.hips.position.y -= dn * D;
    u.st = [
      [0.24 + p * 0.11 * (0.4 + mc) - Math.max(0, kk) * 0.05, Math.max(0, kk) * 0.07 + z * 0.025 * mc, 0, 0.15],
      [-0.27 + p * mc * 0.07 + Math.max(0, -kk) * 0.05, Math.max(0, -kk) * 0.07, p * mc * 0.75 + 0.12, -0.55 + p * mc * 0.5]
    ];
    u.stw = w;
  }
}
/* ---------- chód człowieka ----------
   Podpór: pięta, cała stopa, palce; w tym czasie stopa cofa się względem ciała dokładnie tak szybko, jak ciało idzie, więc nie ślizga się po ziemi. Przeniesienie: kolano zgina się samo, bo noga ma sięgnąć stopy (stopy()).
   Chód: jedna stopa zawsze na ziemi, miednica najwyżej w połowie podporu. Bieg: faza lotu, miednica najniżej w połowie podporu. */
const mi = (a, b, x) => {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  },
  ml = (a, b, t) => a + (b - a) * t;
export const krokDl = v => {
  v = Math.max(0.25, v);
  return ml(1.28 * Math.sqrt(v), 0.62 * v, mi(2, 3.4, v));
};
function chod(u, v, b) {
  const X = (u.ch ||= { st: [[], []], F: [0, 0] }),
    r = (X.r = mi(2, 3.4, v)),
    SL = krokDl(v),
    Dt = ml(0.62, 0.36, r),
    dr = SL * Dt,
    z0 = dr * ml(0.47, 0.44, r),
    z1 = z0 - dr,
    tg = -SL * (1 - Dt) * 0.7,
    w = u.t / 6.2832;
  for (const i of [0, 1]) {
    let f = w + (i ? 0.5 : 0);
    f -= Math.floor(f);
    let z,
      up = 0,
      pi;
    const od = ml(0.62, 0.8, r);
    if (f < Dt) {
      const q = f / Dt;
      z = z0 - dr * q;
      pi = -ml(0.3, 0.08, r) * (1 - mi(0, 0.16, q)) + od * mi(ml(0.52, 0.42, r), 1, q) ** 1.4;
    } else {
      const q = (f - Dt) / (1 - Dt),
        q2 = q * q,
        q3 = q2 * q;
      z = (2 * q3 - 3 * q2 + 1) * z1 + (q3 - 2 * q2 + q) * tg + (3 * q2 - 2 * q3) * z0 + (q3 - q2) * tg;
      pi = ml(od, -ml(0.3, 0.08, r), mi(0, ml(0.62, 0.85, r), q)) + r * 0.5 * Math.sin(Math.min(1, q * 1.8) * Math.PI) * Math.min(1, v / 5);
      up = Math.sin(Math.PI * q ** 0.85) * ml(0.05, 0.1 + 0.05 * v, r);
    }
    if (pi < 0) up -= pi * 0.15;
    X.st[i] = [z, up, pi, i ? 0.1 : -0.1, -u.L[i][0].position.x * ml(0.62, 0.95, r)];
    X.F[i] = Math.max(-1, Math.min(1, (z - (z0 + z1) / 2) / (dr / 2)));
  }
  const f0 = w - Dt / 2,
    op = Math.cos(f0 * 6.2832),
    o2 = Math.cos(f0 * 12.5664);
  X.yaw = (X.F[0] - X.F[1]) * 0.5 * ml(0.09, 0.15, r);
  X.prz = op * ml(0.045, 0.03, r);
  X.bok = -op * ml(0.022, 0.008, r);
  X.y = ml(-0.03 + 0.016 * o2, -0.055 - 0.035 * o2, r);
  return X;
}
/* zakresy stawów człowieka: kolano i łokieć nie przeginają się w drugą stronę, nadgarstek, kark i kręgosłup mają swoje granice */
const gr = (b, k, a, c) => {
  const q = b.rotation;
  if (q[k] < a) q[k] = a;
  else if (q[k] > c) q[k] = c;
};
function stawy(u) {
  for (const [B, K, A] of u.L) {
    gr(B, 'x', -2.15, 0.55);
    gr(K, 'x', 0, 2.5);
    gr(A, 'x', -0.95, 0.75);
  }
  for (const [B, K, A] of u.A) {
    gr(B, 'x', -3.1, 1.05);
    gr(K, 'x', -2.55, 0);
    gr(A, 'x', -1.2, 1.1);
    gr(A, 'z', -0.6, 0.6);
  }
  gr(u.hd, 'x', -0.9, 0.85);
  gr(u.hd, 'y', -1.3, 1.3);
  gr(u.hd, 'z', -0.7, 0.7);
  gr(u.chest, 'x', -0.5, 1.4);
  gr(u.chest, 'y', -1.15, 1.15);
  gr(u.chest, 'z', -0.6, 0.6);
}
/* pose: walk (domyślnie), sit, down, fight, talk, crouch, smoke, photo, drive, sleep */
export function animate(m, dt, v = 0, st = {}) {
  const u = m.userData;
  ruch(m, dt, v, st);
  stawy(u);
  const z = u.dn < 0.4 && (st.fight || st.garda || u.punch > 0 || u.zam || st.drive || u.bronM) ? 1 : 0;
  if (z !== (u.zp || 0)) {
    u.zp = z;
    for (const q of u.dl) q.scale.setScalar(z ? 0.001 : 1);
    for (const q of u.pi) q.scale.setScalar(z ? 1 : 0.001);
  }
  /* palacz: papieros w ustach, prawa dłoń zwinięta */
  const pa = st.smoke ? 1 : 0;
  if (pa !== (u.pap ? 1 : 0)) {
    if (pa) {
      PAP ||= papieros();
      u.pap = new THREE.Mesh(PAP[0], PAP[1]);
      u.pap.position.set(0.018, 0.012, 0.128);
      u.pap.rotation.set(0.16, 0.2, 0);
      u.hd.add(u.pap);
    } else {
      u.pap.removeFromParent();
      u.pap = null;
    }
  }
  if (pa || u.pd) {
    u.pd = pa;
    u.dl[1].scale.setScalar(pa || z ? 0.001 : 1);
    u.pi[1].scale.setScalar(pa || z ? 1 : 0.001);
  }
}
let PAP = null;
function papieros() {
  const g = new THREE.CylinderGeometry(0.0045, 0.0045, 0.075, 6)
      .toNonIndexed()
      .rotateX(Math.PI / 2)
      .translate(0, 0, 0.03),
    p = g.attributes.position,
    c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.set(p.getZ(i) > 0.066 ? [2.6, 0.7, 0.15] : [0.62, 0.59, 0.52], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return [g, new THREE.MeshBasicMaterial({ vertexColors: true })];
}
function ruch(m, dt, v, st) {
  const u = m.userData,
    k = Math.min(1, v / 5);
  u.t += dt * (2.2 * (1 - (u.blend || 0)) + ((6.2832 * v) / krokDl(v)) * (u.blend || 0));
  u.punch = Math.max(0, (u.punch || 0) - dt * (u.cios === 2 ? 1.9 : 2.4));
  if (u.hx === undefined) {
    u.hx = u.hips.position.x;
    u.hz = u.hips.position.z;
  }
  u.hips.position.x = u.hx;
  u.hips.position.z = u.hz;
  const e = r => Math.min(1, dt * r),
    br = Math.sin(u.t * 0.8) * 0.012,
    y0 = u.hy,
    D = y0 / 0.93;
  u.blend += ((v > 0.15 ? 1 : 0) - u.blend) * e(9);
  const b = u.blend,
    s = Math.sin(u.t),
    c = Math.cos(u.t),
    amp = (0.4 + 0.42 * k) * b,
    cr = (u.cr = (u.cr || 0) + ((st.crouch ? 1 : 0) - (u.cr || 0)) * e(10));
  if (st.sit) {
    m.rotation.x = 0;
    u.hips.position.y = 0.5 * D;
    R(u.hips, 0);
    R(u.chest, st.sleep ? 0.22 : 0.04 + br);
    for (const i of [0, 1]) {
      const q = i ? 1 : -1;
      R(u.L[i][0], -1.5, q * 0.1, q * 0.06);
      R(u.L[i][1], 1.5);
      R(u.L[i][2], 0);
      R(u.A[i][0], st.drive ? -1.1 : -0.55, 0, q * 0.06);
      R(u.A[i][1], st.drive ? -0.5 : -0.75, q * -0.2);
      R(u.A[i][2], 0);
    }
    R(u.hd, st.sleep ? 0.5 : 0, Math.sin(u.t * 0.2) * 0.15);
    if (st.ped) {
      /* stopy na pedałach: korba [kąt, y, z] względem postaci, noga liczona od biodra do kostki */
      const [w0, ky, kz] = st.ped,
        sc = m.scale.y;
      for (const i of [0, 1]) {
        const w = w0 + (i ? 0 : Math.PI),
          z = i ? 1 : -1,
          [B, K, A] = u.L[i],
          a = K.position.length(),
          b = A.position.length(),
          dy = u.hips.position.y + B.position.y - (ky + 0.16 * Math.cos(w) + 0.085) / sc,
          dz = (kz + 0.16 * Math.sin(w) - 0.1) / sc - B.position.z - u.hips.position.z,
          d = Math.min(a + b - 0.004, Math.hypot(dy, dz)),
          al = -Math.atan2(dz, dy) - Math.acos(Math.min(1, (a * a + d * d - b * b) / (2 * a * d))),
          kn = Math.acos(Math.max(-1, Math.min(1, (d * d - a * a - b * b) / (2 * a * b))));
        R(B, al, 0, z * 0.02);
        R(K, kn);
        R(A, -(al + kn) + 0.12 + 0.16 * Math.sin(w));
        R(u.A[i][0], -0.95, 0, z * 0.1);
        R(u.A[i][1], -0.35);
      }
      R(u.chest, 0.2 + br);
    }
    return;
  }
  /* upadek: najpierw puszczają kolana, potem ciało leci coraz szybciej i raz się odbija; wstawanie wolniejsze */
  if (st.down) {
    u.dv = (u.dv || 1.6) + (2 + 15 * (u.dn || 0)) * dt;
    u.dn = (u.dn || 0) + u.dv * dt;
    if (u.dn > 1) {
      u.dn = 1;
      u.dv *= -0.16;
      if (Math.abs(u.dv) < 0.3) u.dv = 0;
    }
  } else {
    u.dv = 0;
    u.dn = (u.dn || 0) * (1 - e(5));
    if (u.dn < 0.002) u.dn = 0;
  }
  const d = u.dn;
  m.rotation.x = -(d < 1 ? d ** 1.35 : 1) * 1.5 * (u.kd || 1);
  m.position.y = d * 0.16;
  {
    const w = Math.max(
      -9,
      Math.min(9, Math.atan2(Math.sin(m.rotation.y - (u.ry ?? m.rotation.y)), Math.cos(m.rotation.y - (u.ry ?? m.rotation.y))) / Math.max(0.004, dt))
    );
    u.ry = m.rotation.y;
    u.prz = (u.prz || 0) + (-w * Math.min(6, v) * 0.0045 - (u.prz || 0)) * e(7);
    m.rotation.z = d > 0.02 ? 0 : Math.max(-0.14, Math.min(0.14, u.prz));
  }
  const X = chod(u, v / (m.scale.y || 1), b),
    r = X.r,
    Y = X.yaw * b;
  u.hips.position.y = y0 - cr * 0.27 * D + X.y * b * D - (1 - b) * 0.004;
  u.hips.position.x += X.bok * b;
  R(u.hips, 0.02 * b + r * 0.05 * b + cr * 0.35, Y, -X.prz * b + (1 - b) * 0.025);
  R(u.chest, (0.02 + r * 0.13) * b + cr * 0.2 + br - 0.02, -Y * 1.9, X.prz * 0.8 * b - (1 - b) * 0.03);
  R(
    u.hd,
    -cr * 0.42 - (r * 0.13 + 0.02) * b + (st.talk ? Math.sin(u.t * 1.1) * 0.05 : 0) + d * 0.2,
    v < 0.1 ? Math.sin(u.t * 0.13) * 0.3 : Y * 0.9,
    (1 - b) * 0.015
  );
  /* ręka idzie przeciwnie do nogi z tej samej strony; łokieć zgina się bardziej z przodu, w biegu trzyma kąt prosty */
  for (const i of [0, 1]) {
    const z = i ? 1 : -1,
      F = X.F[i];
    R(u.L[i][0], -F * 0.5 * b - cr * 0.95, z * 0.05, z * (0.02 + (1 - b) * 0.035));
    R(u.L[i][1], cr * 1.35 + 0.05);
    R(u.L[i][2], -cr * 0.4 - 0.03);
    R(u.A[i][0], (F * (0.34 + 0.34 * r) + 0.05 + 0.12 * r) * b - cr * 0.3 - 0.02, z * -0.12 * r * b, z * (0.02 + 0.05 * r * b + d * 0.5));
    R(u.A[i][1], -0.14 - (0.12 + 1.32 * r) * b - cr * 0.4 - Math.max(0, -F) * (0.3 - 0.05 * r) * b + Math.max(0, F) * 0.16 * r * b, 0, 0);
    R(u.A[i][2], -0.05);
  }
  if (d > 0.02 && d < 0.98) {
    /* kolana puszczają od razu, biodra lecą w dół i do tyłu, tułów zwija się, głowa opada ostatnia */ const q = Math.sin(d ** 0.62 * Math.PI),
      w = Math.sin(d * Math.PI),
      pr = u.kd < 0 ? 1 : 0;
    u.hips.position.y -= q * (pr ? 0.4 : 0.3) * D;
    u.chest.rotation.x += (pr ? -0.1 : 0.42) * w;
    u.hd.rotation.x += (pr ? -0.3 : 0.4) * w;
    for (const i of [0, 1]) {
      u.L[i][0].rotation.x -= q * (pr ? 0.15 : i ? 1.05 : 0.8);
      u.L[i][1].rotation.x += q * (i ? 1.45 : 1.15);
      u.L[i][2].rotation.x -= q * 0.3;
      u.A[i][0].rotation.x -= w * (pr ? 1.7 : -0.55 + i * 0.5);
      u.A[i][0].rotation.z += w * (i ? 1 : -1) * 0.55;
      u.A[i][1].rotation.x -= w * 0.35;
    }
  }
  if (d > 0.5) {
    /* każdy leży trochę inaczej */ const w = (u.lz ??= Math.random());
    u.L[w < 0.5 ? 0 : 1][1].rotation.x += (0.3 + 0.5 * w) * d;
    u.A[1][1].rotation.x -= (1.1 - w) * 0.8 * d;
    u.A[0][0].rotation.z -= (0.2 + w * 0.8) * d;
    u.hd.rotation.y = (w - 0.5) * 1.3 * d;
  }
  if (d < 0.3 && (st.fight || st.garda || u.punch || u.zam)) bij(u, st, e, b, D);
  if (u.od > 0 || u.ow > 0.002) {
    /* reakcja: głowa i tułów idą tam, dokąd szło uderzenie; ox, oz = kierunek siły w układzie trafionego */
    u.od = Math.max(0, (u.od || 0) - dt * 2.5);
    u.ow = (u.ow || 0) + (u.od * u.od - (u.ow || 0)) * e(u.od * u.od > (u.ow || 0) ? 34 : 14);
    const w = u.ow * (d > 0.3 ? 0.25 : 1),
      oz = u.oz ?? -(u.odk || 1),
      ox = u.ox || 0,
      os = u.ods || 0,
      x = u.odb ? 1 : 0;
    u.chest.rotation.x += w * (oz * 0.62 + x * 1.15);
    u.hd.rotation.x += w * (oz * 0.62 + x * 0.1);
    u.hd.rotation.y += w * (x ? 0.1 : 0.95) * os;
    u.hd.rotation.z -= w * 0.4 * ox;
    u.chest.rotation.y += w * 0.5 * os;
    u.chest.rotation.z -= w * 0.55 * ox;
    u.hips.rotation.y += w * 0.18 * os;
    const hz = w * (oz * 0.13 - x * 0.1),
      hx = w * 0.13 * ox;
    u.hips.position.z += hz;
    u.hips.position.x += hx;
    u.hips.position.y -= w * (0.07 + x * 0.05) * D;
    for (const i of [0, 1]) {
      const z = i ? 1 : -1;
      u.A[i][0].rotation.x -= w * (oz * 0.55 + x * 0.3);
      u.A[i][0].rotation.z += w * z * 0.55 * (1 - x);
      u.A[i][1].rotation.x += w * 0.5 * (1 - x);
    }
    if (!u.stw && b < 0.5) {
      u.st = [
        [0.05, 0, 0, 0.05],
        [-0.05, 0, 0, -0.05]
      ];
      u.stw = Math.min(1, u.ow * 6) * (1 - b * 2);
    }
    if (u.st) {
      const q = u.st[oz < 0 ? 1 : 0],
        l = Math.sin(Math.min(1, w) * Math.PI) * 0.07;
      q[0] += w * 0.2 * oz;
      q[1] += l;
      q[4] = w * 0.14 * ox;
    }
  }
  if (u.chw && d < 0.1) {
    u.chest.rotation.z += Math.sin(u.t * 2.4 + 1) * 0.13;
    u.hd.rotation.z = Math.sin(u.t * 2.1) * 0.2;
    u.hips.position.y -= 0.04 * D;
  }
  if (!u.stw && b > 0.02) {
    const X = u.ch;
    u.st = X.st;
    u.stw = b;
  }
  if (u.stw) {
    if (d < 0.3) stopy(u, u.stw * (1 - d / 0.3));
    u.stw = 0;
    u.st = null;
  }
  if (st.talk) {
    R(u.A[1][0], -0.45 - Math.sin(u.t) * 0.12, 0, 0.1);
    R(u.A[1][1], -1.05 + Math.sin(u.t * 1.7) * 0.15, 0.3);
    R(u.A[1][2], 0, 0, -0.2);
  }
  if (st.photo)
    for (const i of [0, 1]) {
      const z = i ? 1 : -1;
      R(u.A[i][0], -1.05, 0, z * 0.15);
      R(u.A[i][1], -1.9, z * -0.5);
    }
  if (st.wisi) {
    for (const i of [0, 1]) {
      const z = i ? 1 : -1;
      R(u.A[i][0], -2.95, 0, z * 0.12);
      R(u.A[i][1], -0.25);
      R(u.L[i][0], -0.25 + z * 0.1);
      R(u.L[i][1], 0.5 - z * 0.15);
    }
    R(u.hd, -0.35);
  }
  if (st.wspin) {
    const w = st.faza || 0;
    for (const i of [0, 1]) {
      const z = i ? 1 : -1,
        q = Math.sin(w + (i ? Math.PI : 0));
      R(u.A[i][0], -2.2 - q * 0.55, 0, z * -0.1);
      R(u.A[i][1], -0.7 + q * 0.45);
      R(u.L[i][0], -0.85 + q * 0.55, 0, z * 0.2);
      R(u.L[i][1], 1.25 - q * 0.55);
    }
    R(u.hd, -0.4);
  }
  if (st.skok) {
    for (const i of [0, 1]) {
      const z = i ? 1 : -1;
      R(u.A[i][0], st.skok > 0 ? -1.9 : -1.1, 0, z * 0.35);
      R(u.A[i][1], -0.35);
      R(u.L[i][0], i ? -0.95 : 0.25);
      R(u.L[i][1], i ? 1.1 : 0.75);
    }
  }
  if (st.lot) {
    const q = Math.sin(u.t * 6) * 0.25;
    for (const i of [0, 1]) {
      const z = i ? 1 : -1;
      R(u.A[i][0], -0.9 + q * z, 0, z * 1.05);
      R(u.A[i][1], -0.5);
      u.L[i][0].rotation.x -= 0.35 + z * 0.25;
      u.L[i][1].rotation.x += 0.6 - z * 0.2;
    }
  }
  if (st.celuj) {
    R(u.A[1][0], -1.5, -0.12);
    R(u.A[1][1], -0.08);
    if (st.celuj > 1) {
      R(u.A[0][0], -1.32, 0.5);
      R(u.A[0][1], -0.7);
    }
    u.chest.rotation.y = -0.12;
  }
  if (st.przew !== undefined)
    for (const i of [0, 1]) {
      R(u.L[i][0], -2.1);
      R(u.L[i][1], 2.2);
      R(u.A[i][0], -1.5);
      R(u.A[i][1], -1.6);
      u.chest.rotation.x = 0.7;
      u.hd.rotation.x = 0.6;
    }
  if (st.smoke) {
    const q = Math.max(0, Math.sin(u.t * 0.35));
    R(u.A[1][0], -0.3 - q * 0.71, -0.7 * q, 0.12 + q * 0.06);
    R(u.A[1][1], -0.7 - q * 1.29, -0.17 * q);
  }
}
