// Pomieszczenia: każde to wpis w ROOMS. Bryła i tekstury powstają przy wejściu (view), znikają przy wyjściu (drop). Miasto wtedy nie jest rysowane.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast } from './ui.js';
import { S } from './audio.js';
import { npc, PL, HALINA, shop } from './city.js';
const { G } = C,
  { sin, cos, PI, floor, abs, min, max, hypot, sqrt } = Math,
  V3 = THREE.Vector3,
  V2 = THREE.Vector2;
const mix = (a, b, t) => a + (b - a) * t,
  cl = v => (v < 0 ? 0 : v > 1 ? 1 : v),
  ss = (a, b, v) => {
    v = cl((v - a) / (b - a));
    return v * v * (3 - 2 * v);
  },
  rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
let R = W.rng(7);

/* ---------- tekstury liczone w pamięci: kolor, wypukłość (normalne), szorstkość ---------- */
const SZ = 512,
  MK = 511;
let F1, F2, F3;
function noise() {
  if (F1) return;
  const r = W.rng(99),
    mk = (f, oct) => {
      const o = new Float32Array(SZ * SZ);
      let a = 0.5,
        s = 0;
      for (let k = 0; k < oct; k++, f *= 2, a *= 0.5) {
        const g = new Float32Array(f * f).map(() => r());
        s += a;
        for (let y = 0; y < SZ; y++) {
          const v = (y * f) / SZ,
            j = v | 0,
            q = v - j,
            t = q * q * (3 - 2 * q),
            j1 = (j + 1) % f;
          for (let x = 0; x < SZ; x++) {
            const u = (x * f) / SZ,
              i = u | 0,
              p = u - i,
              e = p * p * (3 - 2 * p),
              i1 = (i + 1) % f;
            o[y * SZ + x] += a * mix(mix(g[j * f + i], g[j * f + i1], e), mix(g[j1 * f + i], g[j1 * f + i1], e), t);
          }
        }
      }
      return o.map(v => v / s);
    };
  F1 = mk(4, 6);
  F2 = mk(32, 4);
  F3 = mk(8, 5);
}
const n1 = (x, y) => F1[(y & MK) * SZ + (x & MK)],
  n2 = (x, y) => F2[(y & MK) * SZ + (x & MK)],
  n3 = (x, y) => F3[(y & MK) * SZ + (x & MK)];
const h2 = (a, b) => {
  const s = sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - floor(s);
};
/* f(x,y,o): o = [r,g,b (0..255), wysokość, szorstkość] */
function bake(f, bump) {
  noise();
  const A = new Uint8Array(SZ * SZ * 4),
    N = new Uint8Array(SZ * SZ * 4),
    Q = SZ / 2,
    O = new Uint8Array(Q * Q * 4),
    H = new Float32Array(SZ * SZ),
    o = [0, 0, 0, 0, 0];
  for (let y = 0, i = 0; y < SZ; y++)
    for (let x = 0; x < SZ; x++, i++) {
      f(x, y, o);
      const k = i * 4;
      A[k] = max(0, min(255, o[0]));
      A[k + 1] = max(0, min(255, o[1]));
      A[k + 2] = max(0, min(255, o[2]));
      A[k + 3] = 255;
      H[i] = o[3];
      if (!(x & 1) && !(y & 1)) {
        const q = ((y >> 1) * Q + (x >> 1)) * 4;
        O[q] = O[q + 2] = 0;
        O[q + 1] = cl(o[4]) * 255;
        O[q + 3] = 255;
      }
    }
  for (let y = 0, i = 0; y < SZ; y++)
    for (let x = 0; x < SZ; x++, i++) {
      const dx = (H[y * SZ + ((x + 1) & MK)] - H[y * SZ + ((x - 1) & MK)]) * bump,
        dy = (H[((y + 1) & MK) * SZ + x] - H[((y - 1) & MK) * SZ + x]) * bump,
        l = 127.5 / sqrt(dx * dx + dy * dy + 1),
        k = i * 4;
      N[k] = 127.5 - dx * l;
      N[k + 1] = 127.5 - dy * l;
      N[k + 2] = 127.5 + l;
      N[k + 3] = 255;
    }
  const t = (d, s, c) => {
    const q = new THREE.DataTexture(d, s, s);
    q.wrapS = q.wrapT = THREE.RepeatWrapping;
    q.magFilter = THREE.LinearFilter;
    q.minFilter = THREE.LinearMipmapLinearFilter;
    q.generateMipmaps = true;
    q.anisotropy = 8;
    if (c) q.colorSpace = THREE.SRGBColorSpace;
    q.needsUpdate = true;
    return q;
  };
  return [t(A, SZ, 1), t(N, SZ), t(O, Q)];
}
const put = (o, c, k, h, r) => {
  o[0] = c[0] * k;
  o[1] = c[1] * k;
  o[2] = c[2] * k;
  o[3] = h;
  o[4] = r;
};
const TX = {
  /* tynk lub farba: c wierzch, d to, co wychodzi spod spodu, peel próg łuszczenia */
  tynk: ({ c, d = '#5c5448', peel = 0.7, r = 0.92, dirt = 0.3, seed = 0 }) => {
    const a = rgb(c),
      b = rgb(d);
    return [
      (x, y, o) => {
        const p = n1(x + seed, y + 90) + (n2(x, y + seed) - 0.5) * 0.16,
          e = ss(peel, peel + 0.012, p),
          g = n3(x + 200 + seed, y),
          k = 1 - dirt * ss(0.45, 0.8, n1(x * 2 + 77, y + seed)) + (n2(x + 31, y) - 0.5) * 0.16,
          cr = abs(n3(x + seed, y + 300) - 0.5) < 0.005 && n1(x + 50, y + 11) > 0.5 ? 0.55 : 1;
        put(o, a, k * cr * (1 - e), (1 - e) * 0.5 + g * 0.12 + n2(x, y) * 0.05 - (cr < 1 ? 0.15 : 0), mix(r, 0.97, e) + (g - 0.5) * 0.16);
        if (e > 0) for (let i = 0; i < 3; i++) o[i] += b[i] * e * (0.75 + 0.5 * n2(x + 9, y + 9));
      },
      5
    ];
  },
  cegla: ({ c = '#6a3324', m = '#6d675b', wap = 0, w = '#a39b88' }) => {
    const a = rgb(c),
      b = rgb(m),
      q = rgb(w),
      bw = 64,
      bh = SZ / 24;
    return [
      (x, y, o) => {
        const j = floor(y / bh),
          xx = x + (j & 1) * 32 + n2(x, y) * 3,
          i = floor(xx / bw) & 7,
          fx = xx - floor(xx / bw) * bw,
          fy = y - j * bh + n2(x + 40, y) * 2.5,
          e = ss(1.5, 4.5, fx) * ss(bw, bw - 3, fx) * ss(1.5, 4.5, fy) * ss(bh + 1.5, bh - 1.5, fy),
          v = h2(i, j),
          k = (0.62 + v * 0.6) * (0.75 + 0.5 * n2(x * 2, y * 2 + 13)),
          W_ = wap ? ss(wap, wap + 0.1, n1(x + 20, y + 45) + (n2(x, y) - 0.5) * 0.3) : 0;
        for (let z = 0; z < 3; z++)
          o[z] = mix(mix(b[z] * (0.6 + 0.5 * n2(x, y)), a[z] * k * (z ? 1 : 1 + v * 0.12), e), q[z] * (0.72 + 0.3 * n3(x, y)) * mix(0.72, 1, e), W_);
        o[3] = e * (0.7 + v * 0.3) + n2(x, y) * 0.2;
        o[4] = 0.93;
      },
      5
    ];
  },
  deski: ({ c = '#5a3f28', n = 6, gap = 0.25, r = 0.6, wear = 0.4, joints = 1 }) => {
    const a = rgb(c),
      bw = SZ / n;
    return [
      (x, y, o) => {
        const j = floor(y / bw),
          fy = y - j * bw,
          jx = floor(h2(j, 5) * SZ),
          q = joints ? (x - jx) & MK : 200,
          e = ss(0, 2.5, min(fy, bw - fy)) * ss(0, 2, min(q, SZ - q)),
          g = n2(x * 0.22 + j * 91, y * 3 + j * 57),
          g2 = n1(x * 0.5 + j * 133, y * 4 + j * 19),
          kn = ss(0.06, 0.0, hypot(((((x - jx * 3) & MK) - 256) / 512) * 3, fy / bw - 0.5)),
          v = h2(j, 3),
          k = (0.68 + v * 0.42) * (0.62 + 0.55 * g + 0.3 * (g2 - 0.5)) * mix(gap, 1, e) * (1 - kn * 0.55),
          wr = ss(0.5, 0.8, n1(x + 7, y + 170)) * wear;
        put(o, a, k * (1 + wr * 0.5), e * 0.8 + g * 0.22, r + wr * 0.25 + (1 - e) * 0.3 - g * 0.08);
        const nail = joints && ((q < 14 && q > 9) || (q > SZ - 14 && q < SZ - 9)) && (abs(fy - bw * 0.22) < 2.4 || abs(fy - bw * 0.78) < 2.4);
        if (nail) {
          o[0] *= 0.4;
          o[1] *= 0.4;
          o[2] *= 0.42;
          o[4] = 0.5;
        }
      },
      3.2
    ];
  },
  jodla: ({ c = '#6e4a2a', r = 0.38 }) => {
    const a = rgb(c),
      U = 32;
    return [
      (x, y, o) => {
        const i = floor(x / U),
          j = floor(y / U),
          t = (((i - j) % 8) + 8) % 8,
          H = t < 4,
          al = H ? t * U + (x % U) : (7 - t) * U + (y % U),
          ac = H ? y % U : x % U,
          id = H ? h2((i - t) & 15, j) : h2(i + 40, (j - (7 - t)) & 15),
          e = ss(0, 1.8, min(ac, U - ac)) * ss(0, 1.8, min(al, 128 - al)),
          g = H ? n2(x * 0.25 + id * 400, y * 3) : n2(y * 0.25 + id * 400, x * 3);
        put(o, a, (0.62 + id * 0.55) * (0.7 + 0.5 * g) * mix(0.35, 1, e), e * 0.5 + g * 0.1, r + (1 - e) * 0.4 + n1(x, y) * 0.25 - 0.08);
      },
      2
    ];
  },
  drewno: ({ c = '#4c2f1c', r = 0.34 }) => {
    const a = rgb(c);
    return [
      (x, y, o) => {
        const w = n1(x * 0.5, y * 0.7) * 40,
          g = n2(x * 0.16, y * 2.6 + w),
          b = 0.5 + 0.5 * sin(y * 0.16 + w * 0.55),
          p = n2(x * 0.5, y * 7);
        put(o, a, (0.62 + 0.42 * g + 0.2 * b) * (0.86 + 0.24 * p), g * 0.3 + p * 0.16, r + g * 0.16 + ss(0.55, 0.85, n1(x + 90, y)) * 0.22);
      },
      1.4
    ];
  },
  beton: ({ c = '#58544c', r = 0.88, wet = 0.55 }) => {
    const a = rgb(c);
    return [
      (x, y, o) => {
        const s = n1(x, y),
          f = n2(x, y),
          w = ss(wet, wet + 0.14, n1(x + 260, y + 130)),
          cr = abs(n3(x + 50, y) - 0.5) < 0.006 && s > 0.42 ? 0.5 : 1;
        put(o, a, (0.6 + 0.6 * s + 0.22 * (f - 0.5)) * (1 - w * 0.45) * cr, f * 0.35 * (1 - w) + s * 0.3 - (cr < 1 ? 0.3 : 0), mix(r, 0.16, w));
      },
      4
    ];
  },
  kafle: ({ c = '#b9b3a2', d = '#3a3b3c', n = 8, r = 0.22, fuga = '#4c4840', mode = 1 }) => {
    const a = rgb(c),
      b = rgb(d),
      f = rgb(fuga),
      u = SZ / n;
    return [
      (x, y, o) => {
        const i = floor(x / u),
          j = floor(y / u),
          fx = x - i * u,
          fy = y - j * u,
          e = ss(1, 3.2, min(fx, u - fx, fy, u - fy)),
          v = h2(i, j),
          k = mode === 1 ? (i + j) & 1 : mode === 2 ? h2(i + 9, j) > 0.93 : 0,
          q = k ? b : a,
          s = n2(x * 2, y * 2),
          ch = v > 0.86 && n3(x, y) > 0.6 ? 0.5 : 1;
        for (let z = 0; z < 3; z++) o[z] = mix(f[z] * (0.7 + 0.4 * s), q[z] * (0.8 + v * 0.24) * (0.86 + 0.2 * n1(x, y) + 0.1 * s) * ch, e);
        o[3] = e * 0.8 + (v - 0.5) * 0.12 + (ch < 1 ? -0.2 : 0) + n1(x * 2, y * 2) * 0.1;
        o[4] = mix(0.92, r + n3(x + 9, y) * 0.22 + (ch < 1 ? 0.5 : 0), e);
      },
      3.4
    ];
  },
  lastryko: ({ c = '#7d776a' }) => {
    const a = rgb(c);
    return [
      (x, y, o) => {
        const s = n2(x * 3, y * 3),
          t = n2(x * 3 + 200, y * 3 + 90),
          k = s > 0.62 ? 1.5 : t > 0.64 ? 0.5 : 1;
        put(o, a, k * (0.8 + 0.3 * n1(x, y)), 0.5, 0.24 + n1(x + 40, y) * 0.3);
        if (t > 0.68) o[0] *= 1.35;
      },
      1
    ];
  },
  blacha: ({ c = '#3c4a42', r = 0.42, rust = 0.68 }) => {
    const a = rgb(c);
    return [
      (x, y, o) => {
        const e = ss(rust, rust + 0.03, n1(x, y) + (n2(x, y) - 0.5) * 0.22),
          s = n3(x, y),
          l = n2(x * 0.1, y * 8) > 0.8 ? 1.12 : 1;
        put(o, a, (0.8 + 0.3 * s) * l * (1 - e), -e * 0.4 + n2(x, y) * 0.06, mix(r + (s - 0.5) * 0.25, 0.95, e));
        if (e > 0) {
          const q = 0.5 + 0.8 * n2(x + 5, y);
          o[0] += 92 * e * q;
          o[1] += 50 * e * q;
          o[2] += 28 * e * q;
        }
      },
      2.6
    ];
  },
  tkanina: ({ c = '#5a2a22', r = 0.95, pas = null }) => {
    const a = rgb(c),
      b = pas && rgb(pas);
    return [
      (x, y, o) => {
        const w = ((x >> 1) + (y >> 1)) & 1 ? 1 : 0.8,
          f = n2(x * 2, y * 2),
          q = b && ((x & 63) < 9 || (y & 63) < 9) ? b : a;
        put(o, q, w * (0.72 + 0.4 * f) * (0.85 + 0.3 * n1(x, y)), w * 0.5 + f * 0.4, r);
      },
      2.2
    ];
  },
  gladkie: ({ c = '#cfc8b8', r = 0.55 }) => {
    const a = rgb(c);
    return [
      (x, y, o) => {
        put(o, a, 0.86 + 0.16 * n3(x, y) + 0.08 * (n2(x, y) - 0.5), n2(x, y) * 0.2, r + (n3(x + 60, y) - 0.5) * 0.25);
      },
      1
    ];
  },
  kamien: ({ c = '#8d8676', n = 5 }) => {
    const a = rgb(c),
      u = SZ / n,
      bh = SZ / 8;
    return [
      (x, y, o) => {
        const j = floor(y / bh),
          xx = (x + (j & 1) * u * 0.5) % SZ,
          i = floor(xx / u),
          fx = xx - i * u,
          fy = y - j * bh,
          e = ss(1, 4, min(fx, u - fx, fy, bh - fy)),
          v = h2(i, j);
        put(o, a, mix(0.6, 0.8 + v * 0.24, e) * (0.72 + 0.5 * n1(x, y) + 0.16 * (n2(x, y) - 0.5)), e * 0.5 + n2(x, y) * 0.3 + n3(x, y) * 0.3, 0.86);
      },
      3.6
    ];
  }
};

/* ---------- stałe materiały: programy zostają, tekstury wymieniamy ---------- */
const pool = [];
let ENV0 = null,
  matE,
  matG,
  matD,
  matV,
  matP;
function mats() {
  if (matE) return;
  matE = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  matG = new THREE.MeshStandardMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.38,
    roughness: 0.06,
    metalness: 0.1,
    depthWrite: false,
    envMapIntensity: 1.6
  });
  matP = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.62,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    envMapIntensity: 0.5
  });
  matD = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    side: 2
  });
  matV = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: 2,
    blending: THREE.AdditiveBlending,
    vertexShader:
      'attribute vec3 color;varying vec3 c,n,v;varying float d;void main(){c=color;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=normalize(-m.xyz);d=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader:
      'varying vec3 c,n,v;varying float d;void main(){float l=length(n);float e=l>.1?pow(abs(dot(n/l,v)),1.6):1.;gl_FragColor=vec4(c*e*smoothstep(1.4,4.6,d),1.);}'
  });
}
const dustM = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { t: W.U.uTime, h: { value: 500 } },
    vertexShader:
      'attribute vec4 q;uniform float t,h;varying float a;varying float s;void main(){vec3 p=position;float k=q.z;p.x+=sin(t*.13*k+q.w*9.)*(.25+q.x);p.y+=sin(t*.17*k+q.w*21.)*.22+(q.x>.2?fract(t*.02+q.w)*.7:0.);p.z+=cos(t*.11*k+q.w*5.)*(.25+q.x);vec4 m=modelViewMatrix*vec4(p,1.);s=q.x;a=q.y*(q.x>.2?sin(fract(t*.02+q.w)*3.1416)*smoothstep(.6,2.4,-m.z):1.);gl_PointSize=min(700.,q.x*h/max(.3,-m.z));gl_Position=projectionMatrix*m;}',
    fragmentShader: 'varying float a,s;void main(){vec2 u=gl_PointCoord*2.-1.;float r=max(0.,1.-dot(u,u));gl_FragColor=vec4(vec3(1.,.86,.68)*a*r*r,1.);}'
  });
let matS;

/* ---------- budowniczy: wszystko w układzie pokoju (narożnik x0,z0 = 0,0) ---------- */
const WHITE = new THREE.Color(1, 1, 1),
  Cc = c => (c === undefined ? WHITE : c.isColor ? c : new THREE.Color(c)),
  box3 = new Map();
class Kit {
  constructor(rm, day) {
    Object.assign(this, { rm, day, W: rm.w, D: rm.d, H: rm.h, g: new THREE.Group(), b: new Map(), ms: [], own: [], M: new THREE.Matrix4(), t: {} });
    this.g.position.set(rm.x, 0, rm.z);
    this.L = rm.light(day);
    R = W.rng(rm.id.length * 977 + 5);
  }
  tex(id, kind, o = {}, m = 2, e = {}) {
    this.t[id] = { kind, o, m, e };
  }
  bin(k) {
    let b = this.b.get(k);
    if (!b) this.b.set(k, (b = { p: [], n: [], u: [], c: [], i: [], m: this.t[k]?.m || 1, a4: k === 'D' }));
    return b;
  }
  /* rama: wszystko w środku fn przesunięte i obrócone */
  at(x, y, z, ry, fn, rx = 0, rz = 0) {
    const s = this.M;
    this.M = s
      .clone()
      .multiply(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(1, 1, 1)));
    fn();
    this.M = s;
  }
  /* układ ściany: x od lewej do prawej patrząc na ścianę ze środka, z = w głąb pokoju */
  on(s, fn) {
    const w = this.W,
      d = this.D;
    s === 'N' ? this.at(0, 0, 0, 0, fn) : s === 'S' ? this.at(w, 0, d, PI, fn) : s === 'W' ? this.at(0, 0, d, PI / 2, fn) : this.at(w, 0, 0, -PI / 2, fn);
  }
  wl(s) {
    return s === 'N' || s === 'S' ? this.W : this.D;
  }
  add(k, geo, x = 0, y = 0, z = 0, o = {}) {
    const b = this.bin(k),
      M = this.M.clone().multiply(
        new THREE.Matrix4().compose(
          new V3(x, y, z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')),
          o.s ? new V3(...o.s) : new V3(1, 1, 1)
        )
      ),
      NM = new THREE.Matrix3().getNormalMatrix(M),
      P = geo.attributes.position,
      N = geo.attributes.normal,
      UV = geo.attributes.uv,
      st = b.p.length / 3,
      v = new V3(),
      n = new V3(),
      c = Cc(o.c),
      m = 1 / b.m,
      jx = o.j === 0 ? 0 : R() * 7,
      jy = o.j === 0 ? 0 : R() * 7;
    let L = o.L;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i);
      let u, w;
      if (N) {
        n.fromBufferAttribute(N, i);
        if (o.w) n.applyMatrix3(NM).normalize();
      }
      const nx = abs(n.x),
        ny = abs(n.y),
        nz = abs(n.z);
      if (o.uv) {
        u = UV.getX(i) * o.uv[0] * m + jx;
        w = UV.getY(i) * o.uv[1] * m + jy;
        if (o.uv[2]) [u, w] = [w, u];
      } else if (o.raw) {
        u = o.raw[0] + UV.getX(i) * (o.raw[2] - o.raw[0]);
        w = o.raw[1] + UV.getY(i) * (o.raw[3] - o.raw[1]);
      } else {
        if (o.w) v.applyMatrix4(M);
        let A, B;
        if (ny >= nx && ny >= nz) [A, B] = [v.x, v.z];
        else if (nx >= nz) [A, B] = [v.z, v.y];
        else [A, B] = [v.x, v.y];
        if (L === 1 && ny < max(nx, nz)) [A, B] = [B, A];
        if (L === 2 && ny >= nx && ny >= nz) [A, B] = [B, A];
        u = A * m + jx;
        w = B * m + jy;
        if (o.w) v.fromBufferAttribute(P, i);
      }
      v.applyMatrix4(M);
      b.p.push(v.x, v.y, v.z);
      if (N) {
        n.fromBufferAttribute(N, i).applyMatrix3(NM).normalize();
        b.n.push(n.x, n.y, n.z);
      } else b.n.push(0, 0, 0);
      b.u.push(u, w);
      const vc = geo.attributes.color;
      if (b.a4) b.c.push(0, 0, 0, vc.getX(i));
      else vc ? b.c.push(vc.getX(i) * c.r, vc.getY(i) * c.g, vc.getZ(i) * c.b) : b.c.push(c.r, c.g, c.b);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) b.i.push(st + geo.index.getX(i));
    else for (let i = 0; i < P.count; i++) b.i.push(st + i);
    if (o.two) {
      const a = b.i.length,
        q = geo.index ? geo.index.count : P.count;
      const st2 = b.p.length / 3;
      for (let i = 0; i < P.count; i++) {
        for (const [arr, s] of [
          [b.p, 3],
          [b.u, 2],
          [b.c, 3]
        ])
          for (let e = 0; e < s; e++) arr.push(arr[(st + i) * s + e]);
        b.n.push(-b.n[(st + i) * 3], -b.n[(st + i) * 3 + 1], -b.n[(st + i) * 3 + 2]);
      }
      for (let i = a - q; i < a; i += 3) b.i.push(b.i[i] - st + st2, b.i[i + 2] - st + st2, b.i[i + 1] - st + st2);
    }
  }
  /* prostopadłościan z zaokrągloną krawędzią; y = spód */
  bx(k, w, h, d, x, y, z, o = {}) {
    const r = o.r === 0 ? 0 : min(o.r ?? 0.012, w * 0.45, h * 0.45, d * 0.45),
      g = r ? new RoundedBoxGeometry(w, h, d, o.g || 1, r) : new THREE.BoxGeometry(w, h, d);
    this.add(k, g, x, y + h / 2, z, { L: h > w && h > d ? 1 : d > w ? 2 : 0, ...o });
  }
  /* walec / stożek; tex wzdłuż osi */
  cy(k, r0, r1, h, x, y, z, o = {}) {
    this.add(k, new THREE.CylinderGeometry(r1, r0, h, o.n || 14, 1, !!o.open), x, y + h / 2, z, { uv: [6.28 * max(r0, r1), h, 1], ...o });
  }
  la(k, P, x, y, z, o = {}) {
    let l = 0;
    for (let i = 1; i < P.length; i++) l += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    this.add(
      k,
      new THREE.LatheGeometry(
        P.map(p => new V2(...p)),
        o.n || 14
      ),
      x,
      y,
      z,
      { uv: [6.28 * max(...P.map(p => p[0])), l, 1], ...o }
    );
  }
  tu(k, P, r, o = {}) {
    const c = new THREE.CatmullRomCurve3(
      P.map(p => new V3(...p)),
      !!o.cl,
      'catmullrom',
      o.te ?? 0.5
    );
    this.add(k, new THREE.TubeGeometry(c, o.sg || (P.length - 1) * 5, r, o.n || 7, !!o.cl), 0, 0, 0, { uv: [c.getLength(), 6.28 * r], ...o });
  }
  sp(k, r, x, y, z, o = {}) {
    this.add(k, new THREE.SphereGeometry(r, o.n || 14, ((o.n || 14) * 0.7) | 0), x, y, z, { uv: [6 * r, 3 * r], ...o });
  }
  to(k, r, q, x, y, z, o = {}) {
    this.add(k, new THREE.TorusGeometry(r, q, o.q || 7, o.n || 20, o.arc || 6.2832), x, y, z, { uv: [6.28 * r, 6.28 * q], ...o });
  }
  /* powierzchnia parametryczna f(u,v)->[x,y,z], obustronna */
  sf(k, nu, nv, f, o = {}) {
    const p = [],
      u = [],
      ix = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        p.push(...f(i / nu, j / nv));
        u.push(i / nu, j / nv);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i,
          b = a + nu + 1;
        ix.push(a, a + 1, b, b, a + 1, b + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    this.add(k, g, 0, 0, 0, { two: 1, uv: o.sz || [1, 1], ...o });
  }
  /* miękki cień styku pod meblem i ciemne narożniki */
  sh(x, z, w, d, a = 0.6, e = 0.22, y = 0.006) {
    const p = [],
      c = [],
      i = [],
      X = [x - w / 2 - e, x - w / 2 + e * 0.3, x + w / 2 - e * 0.3, x + w / 2 + e],
      Z = [z - d / 2 - e, z - d / 2 + e * 0.3, z + d / 2 - e * 0.3, z + d / 2 + e];
    for (let j = 0; j < 4; j++)
      for (let q = 0; q < 4; q++) {
        p.push(X[q], y, Z[j]);
        const v = q % 3 && j % 3 ? a : 0;
        c.push(v, v, v);
      }
    for (let j = 0; j < 3; j++)
      for (let q = 0; q < 3; q++) {
        const s = j * 4 + q;
        i.push(s, s + 4, s + 1, s + 1, s + 4, s + 5);
      }
    this.flat('D', p, c, i);
  }
  flat(k, p, c, i) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    this.add(k, g, 0, 0, 0, { uv0: 1 });
  }
  quad(k, A, B, C_, D, a, b) {
    const f = v => (Array.isArray(v) ? v : [v, v, v]);
    this.flat(k, [...A, ...B, ...C_, ...D], [...f(a), ...f(a), ...f(b), ...f(b)], [0, 1, 2, 0, 2, 3]);
  }
  corners(a = 0.5, r = 0.55) {
    const { W: w, D: d, H: h } = this,
      e = 0.012;
    for (const s of 'NESW')
      this.on(s, () => {
        const l = this.wl(s);
        this.quad('D', [0, 0.01, e], [l, 0.01, e], [l, r, e], [0, r, e], a, 0);
        this.quad('D', [0, h - 0.01, e], [l, h - 0.01, e], [l, h - r, e], [0, h - r, e], a * 0.9, 0);
        this.quad('D', [e, 0, e], [e, h, e], [r, h, e], [r, 0, e], a * 0.8, 0);
        this.quad('D', [l - e, 0, e], [l - e, h, e], [l - r, h, e], [l - r, 0, e], a * 0.8, 0);
        this.quad('D', [0, 0.008, 0], [l, 0.008, 0], [l, 0.008, r], [0, 0.008, r], a, 0);
        this.quad('D', [0, h - 0.01, 0], [l, h - 0.01, 0], [l, h - 0.01, r], [0, h - 0.01, r], a * 0.7, 0);
      });
  }
  /* atlas obrazków: 'P' oświetlany, 'E' świecący */
  pic(w, h, draw, x, y, z, o = {}) {
    const k = o.e ? 'E' : 'P',
      A = (this['at' + k] ||= (() => {
        const c = document.createElement('canvas');
        c.width = c.height = o.big || 1024;
        const q = c.getContext('2d');
        q.fillStyle = '#fff';
        q.fillRect(0, 0, 8, 8);
        return { c, q, x: 10, y: 0, rh: 10 };
      })()),
      S_ = A.c.width,
      px = o.px || 200;
    let a = min(S_ - 4, (w * px) | 0),
      b = min(S_ - 4, (h * px) | 0);
    if (A.x + a + 2 > S_) {
      A.x = 0;
      A.y += A.rh + 2;
      A.rh = 0;
    }
    if (A.y + b > S_) {
      console.warn('atlas pełny', this.rm.id);
      return;
    }
    const q = A.q;
    q.save();
    q.beginPath();
    q.rect(A.x, A.y, a, b);
    q.clip();
    q.translate(A.x, A.y);
    q.scale(a / w, b / h);
    draw(q, w, h);
    q.restore();
    const e = 0.7 / S_,
      rect = [A.x / S_ + e, 1 - (A.y + b) / S_ + e, (A.x + a) / S_ - e, 1 - A.y / S_ - e];
    A.x += a + 2;
    A.rh = max(A.rh, b);
    const g = o.geo || new THREE.PlaneGeometry(w, h);
    this.add(k, g, x, y, z, { ...o, raw: rect });
    return rect;
  }
  em(geo, c, k, x, y, z, o = {}) {
    this.add('E', geo, x, y, z, { ...o, c: new THREE.Color(c).multiplyScalar(k), raw: [0.002, 0.996, 0.003, 0.998] });
    if (!this.atE) this.pic(0.01, 0.01, () => {}, 0, -9, 0, { e: 1 });
  }
  /* ściany z otworami [{a,b,y0,y1,t}] w cegiełkach pionowych; dado = lamperia do wysokości hd */
  wall(s, k, op = [], o = {}) {
    const l = this.wl(s),
      h = this.H,
      T = o.T || 0.34,
      hd = o.dado ? o.hd || 1.45 : 0,
      pc = (a, b, y0, y1) => {
        if (b - a < 0.005 || y1 - y0 < 0.005) return;
        const seg = (m, u, v) => v - u > 0.005 && this.bx(m, b - a, v - u, T, (a + b) / 2, u, -T / 2, { r: 0, j: 0, w: 1, L: 0 });
        if (hd) {
          seg(o.dado, y0, min(y1, hd));
          seg(k, max(y0, hd), y1);
        } else seg(k, y0, y1);
      };
    this.on(s, () => {
      let x = -T;
      for (const q of [...op].sort((a, b) => a.a - b.a)) {
        pc(x, q.a, 0, h);
        pc(q.a, q.b, 0, q.y0);
        pc(q.a, q.b, q.y1, h);
        x = q.b;
        if (q.t === 'win') this.win(q);
        if (q.t === 'door') this.door(q);
      }
      pc(x, l + T, 0, h);
      if (hd && o.line !== 0) {
        let u = 0;
        const strip = (a, b) => b > a && this.bx('plain', b - a, 0.025, 0.006, (a + b) / 2, hd - 0.012, 0.002, { r: 0, c: o.line || '#2a2620' });
        for (const q of [...op].sort((a, b) => a.a - b.a))
          if (q.y0 < hd && q.y1 > hd) {
            strip(u, q.a);
            u = q.b;
          }
        strip(u, l);
      }
      if (o.base) {
        let u = 0;
        const sk = (a, b) => b - a > 0.02 && this.bx(o.base, b - a, o.bh || 0.12, 0.022, (a + b) / 2, 0, 0.011, { r: 0.006 });
        for (const q of [...op].sort((a, b) => a.a - b.a))
          if (q.y0 < 0.05) {
            sk(u, q.a - 0.1);
            u = q.b + 0.1;
          }
        sk(u, l);
      }
    });
  }
  slab(floorK, ceilK, o = {}) {
    const w = this.W,
      d = this.D;
    if (floorK) this.bx(floorK, w, 0.2, d, w / 2, -0.2, d / 2, { r: 0, j: 0, w: 1 });
    if (ceilK) this.bx(ceilK, w + 0.7, 0.2, d + 0.7, w / 2, this.H, d / 2, { r: 0, j: 0, w: 1 });
  }
  /* okno skrzynkowe: rama, szprosy, szyba, parapet, widok (noc/dzień), smuga */
  win(q) {
    const w = q.b - q.a,
      h = q.y1 - q.y0,
      x = (q.a + q.b) / 2,
      y = q.y0,
      m = q.m || 'biel',
      c = q.c,
      f = 0.06,
      z = -0.2,
      nx = q.nx ?? 2,
      ny = q.ny || [0.68];
    for (const [a, b, u, v] of [
      [-w / 2, -w / 2 + f, 0, h],
      [w / 2 - f, w / 2, 0, h],
      [-w / 2, w / 2, 0, f],
      [-w / 2, w / 2, h - f, h]
    ])
      this.bx(m, b - a, v - u, 0.07, x + (a + b) / 2, y + u, z, { c, r: 0.01 });
    for (let i = 1; i < nx; i++) this.bx(m, i * 2 === nx ? 0.09 : 0.035, h, 0.055, x - w / 2 + (w * i) / nx, y, z, { c, r: 0.008 });
    for (const e of ny) this.bx(m, w, 0.045, 0.055, x, y + h * e, z, { c, r: 0.008 });
    if (q.y0 > 0.3) this.bx(q.sm || m, w + 0.2, 0.04, 0.3, x, y - 0.04, 0.02, { c, r: 0.012 });
    if (q.bars) for (let i = 1; i <= q.bars; i++) this.cy('zelazo', 0.013, 0.013, h, x - w / 2 + (w * i) / (q.bars + 1), y, -0.29, { n: 7 });
    this.add('G', new THREE.PlaneGeometry(w, h), x, y + h / 2, z, { c: '#8a97a0', uv: [1, 1] });
    this.view(w + 1.4, h + 1.2, x, y + h / 2, -1.0, q);
    this.shaft(x, y, w, h, q);
    if (q.cur) for (const e of [-1, 1]) this.curtain(q.cur, x + e * (w / 2 + 0.02), q.y1 + 0.22, q.cl ?? 0.1, q.cw || 0.5, 0.1);
    if (q.cur) {
      this.tu(
        'drewno',
        [
          [x - w / 2 - 0.5, q.y1 + 0.25, 0.1],
          [x + w / 2 + 0.5, q.y1 + 0.25, 0.1]
        ],
        0.017
      );
      for (const e of [-1, 1]) this.sp('mosiadz', 0.032, x + e * (w / 2 + 0.52), q.y1 + 0.25, 0.1, { n: 8 });
    }
  }
  curtain(k, x, y1, y0, w, z) {
    const n = 5,
      ph = R() * 6;
    this.sf(
      k,
      36,
      5,
      (u, v) => {
        const pin = 1 - 0.22 * sin(v * 2.4);
        return [x + (u - 0.5) * w * pin, mix(y1, y0, v), z + sin(u * n * 6.28 + ph) * 0.045 * (1 - 0.3 * v) + 0.03 * sin(u * 9 + v * 3)];
      },
      { sz: [w * 1.6, y1 - y0], c: undefined }
    );
  }
  view(w, h, x, y, z, q = {}) {
    const d = this.day;
    this.pic(
      w,
      h,
      (g, w, h) => {
        const sk = g.createLinearGradient(0, 0, 0, h);
        if (d > 0.5) {
          sk.addColorStop(0, '#9fb0ba');
          sk.addColorStop(1, '#d8d9d0');
        } else if (d > 0.05) {
          sk.addColorStop(0, '#2c3a56');
          sk.addColorStop(1, '#a0624a');
        } else {
          sk.addColorStop(0, '#0d1626');
          sk.addColorStop(1, '#22324c');
        }
        g.fillStyle = sk;
        g.fillRect(0, 0, w, h);
        if (q.sky) return;
        for (let i = 0, a = -0.2; a < w; i++) {
          const bw = 0.5 + R() * 0.7,
            bh = h * (0.35 + R() * 0.3);
          g.fillStyle = d > 0.5 ? ['#77705f', '#867a66', '#6c655a'][i % 3] : ['#0a0e16', '#0d121c', '#080b12'][i % 3];
          g.fillRect(a, h - bh, bw, bh);
          g.beginPath();
          g.moveTo(a - 0.05, h - bh);
          g.lineTo(a + bw / 2, h - bh - 0.25);
          g.lineTo(a + bw + 0.05, h - bh);
          g.fill();
          for (let e = 0.08; e < bw - 0.1; e += 0.2)
            for (let r = 0.12; r < bh; r += 0.3) {
              g.fillStyle = d > 0.5 ? '#3c4043' : R() < 0.16 ? '#e8a14e' : '#131a26';
              g.fillRect(a + e, h - bh + r, 0.1, 0.16);
            }
          a += bw;
        }
        if (d < 0.5) {
          const L = g.createRadialGradient(w * 0.7, h * 0.62, 0, w * 0.7, h * 0.62, 0.6);
          L.addColorStop(0, '#ffcf90');
          L.addColorStop(0.1, '#c87a35aa');
          L.addColorStop(1, '#c87a3500');
          g.fillStyle = L;
          g.fillRect(0, 0, w, h);
        }
        g.strokeStyle = d > 0.5 ? '#ffffff30' : '#9db4d830';
        g.lineWidth = 0.006;
        for (let i = 0; i < 60; i++) {
          const a = R() * w,
            b = R() * h;
          g.beginPath();
          g.moveTo(a, b);
          g.lineTo(a - 0.02, b + 0.12);
          g.stroke();
        }
      },
      x,
      y,
      z,
      { e: 1, px: 90, c: new THREE.Color(1, 1, 1).multiplyScalar(d > 0.5 ? 1.5 : 1.1) }
    );
  }
  /* smuga światła z okna zgodna z kierunkiem L.win */
  shaft(x, y, w, h, q = {}) {
    const L = this.L.win;
    if (!L || q.shaft === 0) return;
    const d = new V3(...L.dir).normalize().transformDirection(this.M.clone().invert()),
      k = (q.sk || 0.05) * (0.6 - this.day * 0.25),
      c = new THREE.Color(L.c),
      a = [c.r * k, c.g * k, c.b * k];
    if (d.z < 0.1) return;
    const ln = p => (p + 0.4) / max(0.15, -d.y);
    for (let i = 0; i < 6; i++) {
      const u = x - w / 2 + (w * (i + 0.5)) / 6,
        t0 = min(7, ln(y)),
        t1 = min(7, ln(y + h));
      this.quad('V', [u, y, -0.1], [u, y + h, -0.1], [u + d.x * t1, y + h + d.y * t1, d.z * t1 - 0.1], [u + d.x * t0, y + d.y * t0, d.z * t0 - 0.1], a, 0);
    }
  }
  door(q) {
    const w = q.b - q.a,
      h = q.y1,
      x = (q.a + q.b) / 2,
      k = q.m || 'drewno',
      c = q.c,
      op = q.open || 0;
    for (const e of [-1, 1]) this.bx(k, 0.1, h + 0.1, 0.05, x + e * (w / 2 + 0.05), 0, 0.012, { c });
    this.bx(k, w + 0.2, 0.11, 0.055, x, h, 0.012, { c });
    this.bx('plain', w, 0.02, 0.4, x, 0, -0.2, { c: '#2a221a', r: 0 });
    this.bx('plain', w + 0.5, h + 0.3, 0.02, x, -0.1, -0.55, { c: '#050505', r: 0 });
    this.at(x - w / 2, 0, -0.12, -op, () => {
      this.bx(k, w - 0.01, h - 0.01, 0.045, w / 2, 0.005, 0, { c, r: 0.005 });
      const P = q.iron ? 0 : 1;
      if (P)
        for (const [y0, y1] of [
          [0.14, 0.85],
          [1.0, h - 0.16]
        ])
          for (const e of [0.27, 0.73]) {
            this.bx(k, w * 0.36, y1 - y0, 0.02, w * e, y0, 0.022, { c, r: 0.008 });
            this.bx(k, w * 0.28, y1 - y0 - 0.08, 0.02, w * e, y0 + 0.04, 0.032, { c, r: 0.01 });
          }
      else
        for (let i = 0; i < 4; i++) {
          this.bx(k, w, 0.05, 0.02, w / 2, 0.2 + (i * (h - 0.4)) / 3, 0.03, { c });
          for (let j = 0; j < 5; j++) this.sp('zelazo', 0.014, 0.08 + (j * (w - 0.16)) / 4, 0.225 + (i * (h - 0.4)) / 3, 0.042, { n: 6 });
        }
      this.bx('mosiadz', 0.045, 0.2, 0.012, w - 0.08, 0.97, 0.03, { r: 0.005 });
      this.tu(
        'mosiadz',
        [
          [w - 0.08, 1.07, 0.03],
          [w - 0.08, 1.07, 0.075],
          [w - 0.2, 1.06, 0.075]
        ],
        0.009,
        { te: 0.1 }
      );
    });
    this.sh(x, 0.1, w, 0.1, 0.35, 0.2);
  }
  /* rzeczy powtarzalne */
  cone(x, y, z, r, h, c, k) {
    const g = new THREE.CylinderGeometry(0.09, r, h, 28, 5, true),
      p = g.attributes.position,
      q = [],
      a = new THREE.Color(c);
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) + h / 2) / h,
        v = k * t * t;
      q.push(a.r * v, a.g * v, a.b * v);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(q, 3));
    this.add('V', g, x, y - h / 2, z, { uv: [1, 1] });
  }
  lamp(x, z, y, o = {}) {
    const c = o.c || '#ffb469';
    this.tu(
      'czarne',
      [
        [x, this.H, z],
        [x, y + 0.2, z]
      ],
      0.008,
      { n: 5 }
    );
    this.cy('czarne', 0.05, 0.03, 0.03, x, this.H - 0.03, z, { n: 10 });
    const r = o.r || 0.24;
    this.la(
      o.m || 'emalia',
      [
        [r, 0],
        [r * 0.96, 0.03],
        [r * 0.7, 0.1],
        [0.07, 0.17],
        [0.05, 0.25],
        [0, 0.26]
      ],
      x,
      y,
      z,
      { n: 24, c: o.sc, two: 1 }
    );
    this.em(new THREE.SphereGeometry(0.05, 12, 8), c, o.k || 9, x, y + 0.05, z);
    if (o.cone !== 0) this.cone(x, y, z, o.cr || 1.7, y, c, o.ck || 0.1);
  }
  chair(x, z, ry, o = {}) {
    const k = o.m || 'drewno',
      c = o.c;
    this.sh(x, z, 0.4, 0.4, 0.5, 0.14);
    this.at(x, 0, z, ry, () => {
      this.cy(k, 0.2, 0.205, 0.032, 0, 0.44, 0, { n: 20, c });
      this.cy(o.s || k, 0.17, 0.185, 0.014, 0, 0.47, 0, { n: 20, c: o.sc || c });
      for (const [a, b] of [
        [-1, 1],
        [1, 1]
      ])
        this.tu(
          k,
          [
            [a * 0.13, 0.44, b * 0.13],
            [a * 0.155, 0.22, b * 0.16],
            [a * 0.185, 0, b * 0.19]
          ],
          0.014,
          { c }
        );
      this.tu(
        k,
        [
          [-0.19, 0, -0.2],
          [-0.165, 0.3, -0.165],
          [-0.17, 0.5, -0.17],
          [-0.18, 0.78, -0.22],
          [-0.1, 0.93, -0.255],
          [0, 0.955, -0.262],
          [0.1, 0.93, -0.255],
          [0.18, 0.78, -0.22],
          [0.17, 0.5, -0.17],
          [0.165, 0.3, -0.165],
          [0.19, 0, -0.2]
        ],
        0.0145,
        { c, sg: 40 }
      );
      this.tu(
        k,
        [
          [-0.1, 0.46, -0.17],
          [-0.11, 0.7, -0.205],
          [0, 0.83, -0.24],
          [0.11, 0.7, -0.205],
          [0.1, 0.46, -0.17]
        ],
        0.01,
        { c, sg: 16 }
      );
      this.to(k, 0.165, 0.01, 0, 0.2, 0, { rx: PI / 2, c });
    });
  }
  stool(x, z, h = 0.74, c) {
    this.sh(x, z, 0.3, 0.3, 0.45, 0.12);
    this.at(x, 0, z, R() * 3, () => {
      this.la(
        'skaj',
        [
          [0, h + 0.03],
          [0.15, h + 0.03],
          [0.185, h + 0.005],
          [0.18, h - 0.03],
          [0, h - 0.04]
        ],
        0,
        0,
        0,
        { n: 20, c }
      );
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + 0.78;
        this.tu(
          'drewno',
          [
            [cos(a) * 0.11, h - 0.02, sin(a) * 0.11],
            [cos(a) * 0.19, 0, sin(a) * 0.19]
          ],
          0.016
        );
      }
      this.to('zelazo', 0.165, 0.009, 0, h * 0.35, 0, { rx: PI / 2 });
    });
  }
  rtable(x, z, r = 0.42, o = {}) {
    this.sh(x, z, r * 1.2, r * 1.2, 0.55, 0.25);
    this.cy(o.m || 'drewno', r, r, 0.032, x, 0.72, z, { n: 32, uv: [2.5, 0.4], c: o.c });
    this.la(
      'zelazo',
      [
        [0.2, 0],
        [0.19, 0.03],
        [0.05, 0.07],
        [0.032, 0.2],
        [0.032, 0.62],
        [0.09, 0.72]
      ],
      x,
      0,
      z
    );
  }
  table(w, d, x, z, ry = 0, o = {}) {
    const k = o.m || 'drewno',
      h = o.h || 0.76,
      c = o.c;
    this.sh(x, z, ry ? d : w, ry ? w : d, 0.5, 0.3);
    this.at(x, 0, z, ry, () => {
      this.bx(k, w, 0.035, d, 0, h - 0.035, 0, { r: 0.01, c });
      this.bx(k, w - 0.14, 0.09, d - 0.14, 0, h - 0.125, 0, { r: 0.006, c });
      for (const a of [-1, 1]) for (const b of [-1, 1]) this.cy(k, 0.02, 0.032, h - 0.035, a * (w / 2 - 0.08), 0, b * (d / 2 - 0.08), { n: 10, c });
      if (o.f) this.at(0, h, 0, 0, o.f);
    });
  }
  desk(w, d, x, z, ry, o = {}) {
    const k = o.m || 'drewno',
      c = o.c;
    this.sh(x, z, abs(sin(ry)) > 0.5 ? d : w, abs(sin(ry)) > 0.5 ? w : d, 0.6, 0.3);
    this.at(x, 0, z, ry, () => {
      this.bx(k, w, 0.04, d, 0, 0.74, 0, { r: 0.012, c, g: 2 });
      for (const e of [-1, 1]) {
        this.bx(k, 0.42, 0.68, d - 0.08, e * (w / 2 - 0.24), 0.06, 0, { r: 0.01, c });
        this.bx('czarne', 0.38, 0.06, d - 0.14, e * (w / 2 - 0.24), 0, 0, { r: 0 });
        for (let i = 0; i < 3; i++) {
          const y = 0.1 + i * 0.21;
          this.bx(k, 0.37, 0.19, 0.02, e * (w / 2 - 0.24), y, d / 2 - 0.034, { r: 0.008, c });
          this.tu(
            'mosiadz',
            [
              [e * (w / 2 - 0.24) - 0.05, y + 0.1, d / 2 - 0.02],
              [e * (w / 2 - 0.24), y + 0.09, d / 2 + 0.012],
              [e * (w / 2 - 0.24) + 0.05, y + 0.1, d / 2 - 0.02]
            ],
            0.005
          );
        }
      }
      this.bx(k, w - 0.8, 0.4, 0.02, 0, 0.32, -d / 2 + 0.08, { c });
      if (o.f) this.at(0, 0.78, 0, 0, o.f);
    });
  }
  bottle(x, y, z, o = {}) {
    const h = o.h || 0.27,
      c = o.c || pick(['#4a5a30', '#5a3a18', '#8aa09a', '#2c4a34', '#7a4a1c']),
      r = o.r || 0.036;
    this.la(
      'szklo',
      [
        [0, 0],
        [r, 0.004],
        [r, h * 0.58],
        [r * 0.8, h * 0.7],
        [r * 0.36, h * 0.8],
        [r * 0.34, h],
        [0, h]
      ],
      x,
      y,
      z,
      { n: 8, c }
    );
    if (o.l !== 0)
      this.la(
        'plain',
        [
          [r + 0.001, h * 0.18],
          [r + 0.001, h * 0.48]
        ],
        x,
        y,
        z,
        { n: 8, c: pick(['#d8cba4', '#c9b27a', '#b8412e', '#dcd6c4']) }
      );
    this.cy('plain', r * 0.4, r * 0.4, 0.02, x, y + h - 0.008, z, { n: 5, c: '#7a1f18' });
  }
  glass(x, y, z, o = {}) {
    const r = o.r || 0.03,
      h = o.h || 0.085;
    this.la(
      'G',
      [
        [0, 0.004],
        [r * 0.85, 0.004],
        [r, h]
      ],
      x,
      y,
      z,
      { n: 12, c: '#cfd8d8', two: 1 }
    );
    if (o.f) this.cy('G', r * 0.84, r * 0.94, h * 0.6, x, y + 0.006, z, { n: 12, c: o.f });
  }
  ash(x, y, z) {
    this.la(
      'G',
      [
        [0, 0.008],
        [0.05, 0.008],
        [0.065, 0.03],
        [0.072, 0.03],
        [0.06, 0],
        [0, 0]
      ],
      x,
      y,
      z,
      { n: 14, c: '#b9a67a' }
    );
    for (let i = 0; i < 3; i++)
      this.tu(
        'plain',
        [
          [x + rr(0.03), y + 0.014, z + rr(0.03)],
          [x + rr(0.05), y + 0.03, z + rr(0.05)]
        ],
        0.004,
        { c: i % 2 ? '#d8d2c4' : '#c08a4a', n: 5, sg: 1 }
      );
  }
  paper(x, y, z, ry, c, w = 0.21, h = 0.297) {
    this.bx('plain', w, 0.003, h, x, y, z, { ry, c: c || '#c9c0a8', r: 0 });
  }
  stack(x, y, z, n = 5, w = 0.24, h = 0.32) {
    for (let i = 0; i < n; i++)
      this.bx('plain', w + rr(0.02), 0.018 + R() * 0.02, h + rr(0.02), x + rr(0.01), y + i * 0.03, z + rr(0.01), {
        ry: rr(0.12),
        c: pick(['#8a7a56', '#6a5a40', '#9a8a68', '#5a4a3a', '#4a5648']),
        r: 0.004
      });
  }
  books(x0, x1, y, z, d = 0.2, hm = 0.26) {
    let x = x0;
    while (x < x1 - 0.05) {
      const w = 0.018 + R() * 0.034,
        h = hm * (0.68 + R() * 0.32),
        t = R() < 0.06 ? 0.18 : 0;
      this.bx('plain', w, h, d * (0.8 + R() * 0.2), x + w / 2 + t * 0.2, y, z, {
        r: 0.004,
        rz: -t,
        c: pick(['#5a241c', '#2c3a44', '#3c4a34', '#7a6640', '#2a2420', '#6a3a24', '#8a7e64', '#403048'])
      });
      x += w + 0.002 + (R() < 0.07 ? 0.06 : 0);
    }
  }
  crate(w, h, d, x, y, z, ry = 0, k = 'skrz') {
    this.at(x, y, z, ry, () => {
      this.bx(k, w - 0.03, h - 0.02, d - 0.03, 0, 0.01, 0, { r: 0, c: '#5a5048' });
      const n = max(2, round(h / 0.16));
      for (let i = 0; i < n; i++)
        for (const e of [-1, 1]) {
          this.bx(k, w, h / n - 0.012, 0.018, 0, (i * h) / n + 0.006, (e * d) / 2, { r: 0.004 });
          this.bx(k, 0.018, h / n - 0.012, d, (e * w) / 2, (i * h) / n + 0.006, 0, { r: 0.004 });
        }
      for (const a of [-1, 1]) for (const b of [-1, 1]) this.bx(k, 0.06, h, 0.02, a * (w / 2 - 0.035), 0, b * (d / 2 + 0.014), { r: 0.004 });
      const m = max(2, round(w / 0.17));
      for (let i = 0; i < m; i++) this.bx(k, w / m - 0.01, 0.018, d, -w / 2 + ((i + 0.5) * w) / m, h - 0.004, 0, { r: 0.004 });
    });
    if (y < 0.05) this.sh(x, z, w, d, 0.65, 0.2);
  }
  sack(x, y, z, s = 1, c, ry = R() * 6) {
    const a = R() * 9;
    this.add(
      'juta',
      (() => {
        const g = new THREE.SphereGeometry(1, 18, 14),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          let X = p.getX(i),
            Y = p.getY(i),
            Z = p.getZ(i);
          const t = Math.atan2(Z, X),
            f = 1 + 0.07 * sin(t * 5 + a) * (1 - Y * 0.4) + 0.04 * sin(Y * 8 + t * 3);
          const tp = Y > 0.78 ? mix(1, 0.62, (Y - 0.78) / 0.22) : 1;
          X *= 0.3 * f * tp;
          Z *= 0.23 * f * tp;
          Y = Y < -0.6 ? -0.6 : Y;
          p.setXYZ(i, X, (Y + 0.6) * 0.36 + (Y > 0.93 ? 0.05 : 0), Z);
        }
        g.computeVertexNormals();
        return g;
      })(),
      x,
      y,
      z,
      { ry, s: [s, s, s], c, uv: [1.6, 0.9] }
    );
    this.tu(
      'sznur',
      [0, 1, 2, 3, 4, 5].map(i => [x + cos(i * 1.047) * 0.13 * s, y + 0.545 * s, z + sin(i * 1.047) * 0.1 * s]),
      0.011 * s,
      { cl: 1 }
    );
    if (y < 0.05) this.sh(x, z, 0.5 * s, 0.42 * s, 0.65, 0.16);
  }
  radiator(x, w) {
    const n = round(w / 0.075);
    for (let i = 0; i < n; i++) {
      const a = x - w / 2 + ((i + 0.5) * w) / n;
      for (const z of [0.1, 0.17]) this.bx('kalor', 0.055, 0.62, 0.06, a, 0.12, z, { r: 0.026, g: 2 });
      this.bx('kalor', 0.06, 0.07, 0.15, a, 0.67, 0.135, { r: 0.025 });
      this.bx('kalor', 0.06, 0.07, 0.15, a, 0.12, 0.135, { r: 0.025 });
    }
    this.tu(
      'kalor',
      [
        [x + w / 2, 0.7, 0.13],
        [x + w / 2 + 0.14, 0.7, 0.13],
        [x + w / 2 + 0.16, 0.5, 0.1],
        [x + w / 2 + 0.16, 0, 0.1]
      ],
      0.017
    );
    this.cy('kalor', 0.03, 0.03, 0.05, x + w / 2 + 0.06, 0.7, 0.13, { n: 8 });
  }
  pipe(P, r = 0.035, k = 'rura', br = 1.4) {
    this.tu(k, P, r, { te: 0.02, sg: (P.length - 1) * 10, n: 9 });
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1],
        b = P[i],
        l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      for (let t = 0.3; t < l - 0.2; t += br) {
        const q = t / l,
          d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(),
          g = new THREE.CylinderGeometry(r * 1.35, r * 1.35, 0.04, 10);
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d));
        this.add(k, g, mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q), { uv: [0.2, 0.04], c: '#8a8a86' });
      }
    }
  }
  switch_(x, y = 1.3) {
    this.cy('bakelit', 0.045, 0.038, 0.035, x, y, 0.018, { rx: PI / 2, n: 18 });
    this.bx('bakelit', 0.012, 0.05, 0.02, x, y - 0.008, 0.04, { rz: 0.3 });
    this.tu(
      'kabel',
      [
        [x, y + 0.04, 0.012],
        [x, this.H, 0.012]
      ],
      0.007,
      { n: 5 }
    );
  }
  frame(w, h, draw, x, y, o = {}) {
    const f = o.f || 0.04,
      k = o.m || 'drewno',
      c = o.c;
    this.at(
      x,
      y,
      0.02,
      0,
      () => {
        for (const e of [-1, 1]) {
          this.bx(k, w + f * 2, f, 0.03, 0, e * (h / 2 + f / 2) - f / 2, 0, { c, r: 0.008 });
          this.bx(k, f, h, 0.03, e * (w / 2 + f / 2), -h / 2, 0, { c, r: 0.008 });
        }
        this.pic(w, h, draw, 0, 0, 0.004, { px: o.px || 220 });
      },
      -(o.t ?? 0.03)
    );
  }
  poster(w, h, draw, x, y, o = {}) {
    this.pic(w, h, draw, x, y, o.z || 0.014, { px: o.px || 260, rz: o.rz ?? rr(0.03) });
  }
  phone(x, y, z, ry) {
    this.at(x, y, z, ry, () => {
      this.bx('bakelit', 0.2, 0.07, 0.19, 0, 0, 0, { r: 0.03, g: 2 });
      this.bx('bakelit', 0.14, 0.06, 0.1, 0, 0.06, -0.02, { r: 0.025, g: 2 });
      this.cy('plain', 0.052, 0.052, 0.01, 0, 0.075, 0.055, { rx: 0.5, n: 20, c: '#9a968a' });
      this.tu(
        'bakelit',
        [
          [-0.12, 0.135, -0.02],
          [-0.08, 0.16, -0.02],
          [0.08, 0.16, -0.02],
          [0.12, 0.135, -0.02]
        ],
        0.016
      );
      for (const e of [-1, 1]) this.cy('bakelit', 0.03, 0.024, 0.035, e * 0.115, 0.11, -0.02, { n: 12 });
      this.tu(
        'czarne',
        [
          [-0.1, 0.02, -0.09],
          [-0.2, 0.008, -0.05],
          [-0.26, 0.008, 0.06],
          [-0.18, 0.008, 0.12]
        ],
        0.006,
        { n: 5 }
      );
    });
  }
  typer(x, y, z, ry) {
    this.at(x, y, z, ry, () => {
      this.bx('bakelit', 0.34, 0.08, 0.32, 0, 0, 0, { r: 0.025, g: 2 });
      this.bx('bakelit', 0.32, 0.1, 0.16, 0, 0.06, -0.07, { r: 0.03, g: 2 });
      this.cy('czarne', 0.024, 0.024, 0.4, 0, 0.18 - 0.2, -0.09, { rz: PI / 2, n: 14, s: [1, 1, 1] });
      for (const e of [-1, 1]) this.cy('zelazo', 0.026, 0.026, 0.02, e * 0.21, 0.17, -0.09, { rz: PI / 2, n: 12 });
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 10; i++)
          this.cy('plain', 0.011, 0.011, 0.012, -0.13 + i * 0.029 + r * 0.006, 0.085 - r * 0.013 + 0.01, 0.04 + r * 0.03, { n: 7, c: '#c9c2ac' });
      this.sf('plain', 1, 6, (u, v) => [(u - 0.5) * 0.21, 0.19 + v * 0.2, -0.1 - v * v * 0.06], { c: '#d8d0ba', sz: [0.2, 0.3] });
    });
  }
  bulbLamp(x, y, z, ry, o = {}) {
    const c = o.c || '#ffb469';
    this.at(x, y, z, ry, () => {
      this.la(
        'mosiadz',
        [
          [0, 0.025],
          [0.07, 0.02],
          [0.085, 0],
          [0, 0]
        ],
        0,
        0,
        0,
        { n: 20 }
      );
      this.tu(
        'mosiadz',
        [
          [0, 0.02, 0],
          [0, 0.2, -0.02],
          [0, 0.34, 0.02],
          [0, 0.37, 0.1]
        ],
        0.009
      );
      this.la(
        o.m || 'emalia',
        [
          [0.115, 0],
          [0.11, 0.02],
          [0.06, 0.1],
          [0.03, 0.13],
          [0, 0.135]
        ],
        0,
        0.29,
        0.13,
        { n: 22, two: 1, c: o.sc, rx: 0.25 }
      );
      this.em(new THREE.SphereGeometry(0.03, 10, 8), c, o.k || 8, 0, 0.315, 0.135);
    });
  }
  wire(P, r = 0.007) {
    this.tu('kabel', P, r, { n: 5 });
  }
  dust(n, big, x0 = 0, x1 = this.W, z0 = 0, z1 = this.D, a = 0.5, ba = 0.03) {
    this.du = [n, big, x0, x1, z0, z1, a, ba];
  }
  finish() {
    mats();
    const { g } = this;
    let i = 0;
    for (const [k, b] of this.b) {
      if (!b.p.length) continue;
      const q = new THREE.BufferGeometry(),
        F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
      q.setAttribute('position', F(b.p, 3));
      q.setAttribute('normal', F(b.n, 3));
      q.setAttribute('color', F(b.c, b.a4 ? 4 : 3));
      if (k !== 'D' && k !== 'V') q.setAttribute('uv', F(b.u, 2));
      q.setIndex(b.p.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(b.i), 1) : new THREE.BufferAttribute(new Uint16Array(b.i), 1));
      this.own.push(q);
      let m;
      if (k === 'E' || k === 'P') {
        const A = this['at' + k],
          t = new THREE.CanvasTexture(A.c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        this.own.push(t);
        m = k === 'E' ? matE : matP;
        m.map = t;
        if (k === 'P') this.ms.push(m);
      } else if (k === 'G') {
        m = matG;
        this.ms.push(m);
      } else if (k === 'D') m = matD;
      else if (k === 'V') m = matV;
      else {
        const d = this.t[k];
        if (!d) throw Error('brak materiału ' + k + ' w ' + this.rm.id);
        const [f, bp] = TX[d.kind](d.o),
          T = bake(f, bp * (d.e.b ?? 1));
        this.own.push(...T);
        m = pool[i++] ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, shadowSide: 2 });
        m.map = T[0];
        m.normalMap = T[1];
        m.roughnessMap = T[2];
        m.metalness = d.e.metal || 0;
        m.roughness = d.e.rough || 1;
        m.envMapIntensity = d.e.env ?? 0.6;
        this.ms.push(m);
      }
      const o = new THREE.Mesh(q, m);
      o.name = k;
      const lit = m.isMeshStandardMaterial && k !== 'P' && k !== 'G';
      o.castShadow = lit;
      o.receiveShadow = lit || k === 'P';
      o.renderOrder = { D: 1, P: 0, G: 3, V: 4 }[k] || 0;
      if (k === 'V') o.layers.set(1);
      g.add(o);
    }
    if (this.du) {
      const [n, big, x0, x1, z0, z1, a, ba] = this.du,
        p = [],
        q = [];
      for (let i = 0; i < n + big; i++) {
        const B = i >= n;
        p.push(mix(x0, x1, R()), B ? 0.9 + R() * (this.H - 1.4) : R() * this.H, mix(z0, z1, R()));
        q.push(B ? 1.1 + R() * 1.3 : 0.008 + R() * 0.012, B ? ba * 0.3 * (0.5 + R()) : a * R(), 0.4 + R(), R());
      }
      const d = new THREE.BufferGeometry();
      d.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      d.setAttribute('q', new THREE.Float32BufferAttribute(q, 4));
      this.own.push(d);
      matS ||= dustM();
      const o = new THREE.Points(d, matS);
      o.frustumCulled = false;
      o.renderOrder = 5;
      o.layers.set(1);
      g.add(o);
    }
    this.b = null;
    g.updateMatrixWorld(true);
    g.children.forEach(o => {
      o.matrixAutoUpdate = false;
    });
    return this;
  }
  free() {
    this.own.forEach(o => o.dispose());
    this.env?.dispose();
    this.g.removeFromParent();
    this.g.clear();
    this.ms = [];
    this.own = [];
  }
}
const pick = a => a[(R() * a.length) | 0],
  rr = a => (R() - 0.5) * 2 * a,
  round = Math.round;
/* materiały wspólne wielu pokojom */
const basic = k => {
  k.tex('drewno', 'drewno', {}, 1.1);
  k.tex('czarne', 'gladkie', { c: '#1b1a19', r: 0.5 }, 1);
  k.tex('plain', 'gladkie', { c: '#f2efe8', r: 0.7 }, 0.8);
  k.tex('zelazo', 'blacha', { c: '#6a6763', r: 0.4, rust: 0.74 }, 1.2, { metal: 0.8 });
  k.tex('mosiadz', 'gladkie', { c: '#b98f48', r: 0.3 }, 1, { metal: 0.95, env: 1 });
  k.tex('emalia', 'gladkie', { c: '#3d4d45', r: 0.25 }, 1);
  k.tex('bakelit', 'gladkie', { c: '#1c1512', r: 0.2 }, 1, { env: 1 });
  k.tex('kabel', 'gladkie', { c: '#4a4438', r: 0.7 }, 1);
  k.tex('biel', 'tynk', { c: '#b5ae9c', d: '#5a4630', peel: 0.72, r: 0.45, dirt: 0.25 }, 1.4);
  k.tex('szklo', 'gladkie', { c: '#e8e8e0', r: 0.08 }, 1, { env: 1.4 });
  k.tex('kalor', 'blacha', { c: '#a39c8a', r: 0.45, rust: 0.72 }, 1);
  k.tex('rura', 'blacha', { c: '#6d6a60', r: 0.5, rust: 0.6 }, 1);
  k.tex('skaj', 'gladkie', { c: '#5a1d18', r: 0.34 }, 0.5);
  k.tex('juta', 'tkanina', { c: '#8a7650' }, 0.3);
  k.tex('sznur', 'tkanina', { c: '#a08a58' }, 0.1);
  k.tex('skrz', 'deski', { c: '#7a5c3a', n: 3, joints: 0, r: 0.85, wear: 0.2 }, 0.8);
};
const txt = (g, s, x, y, px, c, f = 'Anton, Impact, sans-serif', al = 'center') => {
  g.save();
  g.translate(x, y);
  g.scale(0.01, 0.01);
  g.font = `${px * 100}px ${f}`;
  g.textAlign = al;
  g.textBaseline = 'middle';
  g.fillStyle = c;
  g.fillText(s, 0, 0);
  g.restore();
};
const old = (g, w, h, c = '#c9bd9c') => {
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(70,45,15,${R() * 0.09})`;
    g.beginPath();
    g.ellipse(R() * w, R() * h, R() * w * 0.4, R() * h * 0.3, R() * 3, 0, 7);
    g.fill();
  }
};
const PLAK = {
  bhp: (g, w, h) => {
    old(g, w, h, '#c9b98c');
    g.fillStyle = '#a5281c';
    g.fillRect(0, 0, w, h * 0.28);
    txt(g, 'UWAGA', w / 2, h * 0.15, h * 0.19, '#f0e6cc');
    g.strokeStyle = '#1a1815';
    g.lineWidth = w * 0.05;
    g.beginPath();
    g.moveTo(w * 0.55, h * 0.34);
    g.lineTo(w * 0.38, h * 0.56);
    g.lineTo(w * 0.58, h * 0.56);
    g.lineTo(w * 0.42, h * 0.78);
    g.stroke();
    txt(g, 'WYSOKIE NAPIĘCIE', w / 2, h * 0.9, h * 0.075, '#1a1815');
  },
  jazz: (g, w, h) => {
    old(g, w, h, '#1d2a38');
    g.fillStyle = '#c9572e';
    g.beginPath();
    g.arc(w * 0.62, h * 0.4, w * 0.34, 0, 7);
    g.fill();
    g.strokeStyle = '#e8d9ae';
    g.lineWidth = w * 0.06;
    g.beginPath();
    g.moveTo(w * 0.3, h * 0.18);
    g.quadraticCurveTo(w * 0.5, h * 0.5, w * 0.38, h * 0.62);
    g.quadraticCurveTo(w * 0.5, h * 0.78, w * 0.68, h * 0.56);
    g.stroke();
    txt(g, 'JAZZ', w / 2, h * 0.82, h * 0.17, '#e8d9ae');
    txt(g, 'MGLISTY SAKSOFON, SOBOTA', w / 2, h * 0.94, h * 0.045, '#e8d9ae');
  },
  kino: (g, w, h) => {
    old(g, w, h, '#d2c49c');
    g.fillStyle = '#23201c';
    g.beginPath();
    g.moveTo(w * 0.2, h * 0.75);
    g.lineTo(w * 0.32, h * 0.36);
    g.lineTo(w * 0.25, h * 0.34);
    g.lineTo(w * 0.36, h * 0.3);
    g.lineTo(w * 0.4, h * 0.18);
    g.lineTo(w * 0.6, h * 0.18);
    g.lineTo(w * 0.64, h * 0.3);
    g.lineTo(w * 0.78, h * 0.34);
    g.lineTo(w * 0.68, h * 0.36);
    g.lineTo(w * 0.82, h * 0.75);
    g.fill();
    txt(g, 'KTOŚ NA PERONIE', w / 2, h * 0.85, h * 0.1, '#8e1b14');
    txt(g, 'KINO ZEW', w / 2, h * 0.08, h * 0.07, '#23201c');
  },
  mapa: (g, w, h) => {
    old(g, w, h, '#b9b08c');
    g.strokeStyle = '#6a5a3a';
    g.lineWidth = 0.006;
    for (let i = 0; i < 22; i++) {
      g.beginPath();
      g.moveTo(R() * w, R() * h);
      for (let j = 0; j < 4; j++) g.lineTo(R() * w, R() * h);
      g.stroke();
    }
    g.strokeStyle = '#3a5a6a';
    g.lineWidth = 0.02;
    g.beginPath();
    g.moveTo(0, h * 0.7);
    g.bezierCurveTo(w * 0.4, h * 0.5, w * 0.5, h, w, h * 0.6);
    g.stroke();
    g.fillStyle = '#a5281c';
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.arc(w * (0.2 + R() * 0.6), h * (0.2 + R() * 0.6), 0.013, 0, 7);
      g.fill();
    }
    txt(g, 'POWIAT WOŁOWSKI', w / 2, h * 0.06, h * 0.06, '#2a241a');
  },
  gazeta: (g, w, h) => {
    old(g, w, h, '#c4bca4');
    txt(g, 'GŁOS POWIATU', w / 2, h * 0.08, h * 0.085, '#1a1815');
    g.fillStyle = '#55503f';
    g.fillRect(w * 0.52, h * 0.2, w * 0.4, h * 0.28);
    g.fillStyle = '#4a4538';
    for (let c = 0; c < 3; c++)
      for (let i = 0; i < 24; i++) if (c < 1 || i > 11) g.fillRect(w * (0.06 + c * 0.31), h * (0.2 + i * 0.031), w * (0.24 + R() * 0.03), h * 0.011);
  },
  widok: (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, '#6a7a80');
    s.addColorStop(0.55, '#c9a878');
    s.addColorStop(1, '#3a3a24');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#39452e';
    g.beginPath();
    g.moveTo(0, h * 0.6);
    for (let i = 0; i <= 10; i++) g.lineTo((w * i) / 10, h * (0.55 + R() * 0.1));
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    g.fillStyle = '#2a2018';
    g.fillRect(w * 0.6, h * 0.3, w * 0.06, h * 0.4);
    g.beginPath();
    g.moveTo(w * 0.57, h * 0.32);
    g.lineTo(w * 0.63, h * 0.1);
    g.lineTo(w * 0.69, h * 0.32);
    g.fill();
  },
  slub: (g, w, h) => {
    old(g, w, h, '#a8987a');
    for (const [x, c, e] of [
      [0.38, '#1c1a18', 0],
      [0.62, '#d8cfb8', 1]
    ]) {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(w * x, h * 0.86, w * 0.2, h * 0.34, 0, 0, 7);
      g.fill();
      g.fillStyle = '#c9a88a';
      g.beginPath();
      g.ellipse(w * x, h * 0.4, w * 0.085, h * 0.115, 0, 0, 7);
      g.fill();
      g.fillStyle = e ? '#4a3018' : '#1a1410';
      g.beginPath();
      g.ellipse(w * x, h * 0.34, w * 0.095, h * 0.08, 0, 0, 7);
      g.fill();
    }
  },
  zakaz: (g, w, h) => {
    g.fillStyle = '#d5cdb6';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8e1b14';
    g.lineWidth = 0.012;
    g.strokeRect(0.015, 0.015, w - 0.03, h - 0.03);
    txt(g, 'CISZA', w / 2, h * 0.36, h * 0.34, '#8e1b14');
    txt(g, 'ROZMOWY WZBRONIONE', w / 2, h * 0.74, h * 0.15, '#1a1815');
  },
  godlo: (g, w, h) => {
    g.fillStyle = '#7a1a16';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#d8d2c2';
    const X = w / 2,
      Y = h * 0.5,
      q = w;
    g.beginPath();
    g.ellipse(X, Y, q * 0.1, q * 0.19, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.arc(X + q * 0.015, Y - q * 0.24, q * 0.06, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(X + q * 0.06, Y - q * 0.27);
    g.lineTo(X + q * 0.13, Y - q * 0.235);
    g.lineTo(X + q * 0.06, Y - q * 0.21);
    g.fill();
    for (const e of [-1, 1]) {
      g.beginPath();
      g.moveTo(X, Y - q * 0.1);
      g.quadraticCurveTo(X + e * q * 0.2, Y - q * 0.36, X + e * q * 0.36, Y - q * 0.25);
      for (let i = 0; i < 5; i++) {
        g.lineTo(X + e * q * (0.38 - i * 0.05), Y + q * (0.02 + i * 0.05));
        g.lineTo(X + e * q * (0.31 - i * 0.05), Y + q * (-0.02 + i * 0.05));
      }
      g.fill();
      g.beginPath();
      g.moveTo(X, Y + q * 0.1);
      g.lineTo(X + e * q * 0.15, Y + q * 0.33);
      g.lineTo(X, Y + q * 0.29);
      g.fill();
      g.fillRect(X + e * q * 0.1 - q * 0.012, Y + q * 0.1, q * 0.024, q * 0.13);
    }
  },
  tarcza: (g, w, h) => {
    g.fillStyle = '#d8d0ba';
    g.beginPath();
    g.arc(w / 2, h / 2, w / 2, 0, 7);
    g.fill();
    g.strokeStyle = '#1a1815';
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6;
      g.lineWidth = i % 3 ? w * 0.015 : w * 0.035;
      g.beginPath();
      g.moveTo(w / 2 + cos(a) * w * 0.4, h / 2 + sin(a) * w * 0.4);
      g.lineTo(w / 2 + cos(a) * w * 0.46, h / 2 + sin(a) * w * 0.46);
      g.stroke();
    }
    const t = C.s.t,
      A = [
        [(t / 720) * 2 * PI, 0.25, 0.05],
        [((t % 60) / 60) * 2 * PI, 0.38, 0.03]
      ];
    for (const [a, l, b] of A) {
      g.lineWidth = w * b;
      g.beginPath();
      g.moveTo(w / 2, h / 2);
      g.lineTo(w / 2 + sin(a) * w * l, h / 2 - cos(a) * w * l);
      g.stroke();
    }
  }
};
const clock = (k, x, y, r = 0.17) =>
  k.at(x, y, 0, 0, () => {
    k.to('drewno', r, 0.022, 0, 0, 0.03, { n: 28 });
    k.cy('drewno', r, r, 0.03, 0, -0.015, 0.015, { rx: PI / 2, n: 28 });
    k.pic(r * 1.94, r * 1.94, PLAK.tarcza, 0, 0, 0.034, { px: 300, geo: new THREE.CircleGeometry(r * 0.97, 28) });
  });

/* ---------- pomieszczenia ----------
   x,z narożnik w świecie, w×d×h; solid: [x0,z0,x1,z1,wysokość] w metrach siatki; light(day): key (reflektor z cieniem), win (słońce/księżyc z cieniem), cool (kontra), pt (punkt), pool: plamy dla p.vis */
const noc = (d, a, b) => (d > 0.5 ? b : a),
  MOON = '#8fb0ea',
  SUN = '#ffe2b8';
const winL = (d, dir, k = 1) => ({ dir, c: noc(d, MOON, SUN), i: k * noc(d, 1.7, 5.2) });
export const ROOMS = [
  {
    id: 'piwnica',
    fab: 1,
    hub: () => W.places.bank.door,
    n: 'Piwnica banku',
    x: 1400,
    z: 0,
    w: 15,
    d: 11,
    h: 2.95,
    look: [6, 5],
    out: [1.6, 9.6],
    solid: [
      [0, 0, 7, 3, 2],
      [11, 5, 13, 7, 2],
      [6, 0, 8, 2, 2]
    ],
    light: d => ({
      key: { p: [12, 2.02, 5.9], t: [11.7, 0, 6.3], c: '#ffb25e', i: 15, a: 1.16, n: 0.55, d: 13 },
      win: winL(d, [0.82, -0.62, 0.05]),
      cool: { p: [1.4, 2.7, 7.4], t: [6, 0, 6], c: noc(d, '#6f94d8', '#a9bccb'), i: 9, a: 0.95, n: 0.9, d: 13 },
      pt: { p: [7, 0.75, 2.5], c: '#ff5a1c', i: 3.4, d: 6, fl: 1 },
      hemi: ['#4a5a78', '#2a1c12', 0.5],
      ex: 1.75,
      sat: 0.74
    }),
    build(k) {
      basic(k);
      k.tex('sciana', 'cegla', { wap: 0.5, w: '#8f887a' }, 2.1);
      k.tex('strop', 'cegla', { c: '#5c3024', wap: 0.62, w: '#7d776b' }, 2.1);
      k.tex('podl', 'beton', { c: '#565047', wet: 0.56 }, 3.4, { env: 1.1 });
      k.tex('belka', 'blacha', { c: '#4a3a30', rust: 0.5, r: 0.7 }, 1.6, { metal: 0.3 });
      k.tex('piec', 'blacha', { c: '#2c2c2b', r: 0.55, rust: 0.62 }, 1.4, { metal: 0.5 });
      k.tex('wegiel', 'beton', { c: '#1a1a1c', r: 0.5, wet: 2 }, 0.5);
      k.wall('N', 'sciana');
      k.wall('E', 'sciana');
      k.wall('S', 'sciana', [{ a: 4.6, b: 5.6, y0: 0, y1: 2.05, t: 'door', iron: 1, m: 'piec', c: '#8a9a90' }]);
      k.wall('W', 'sciana', [
        { a: 0.9, b: 2.0, y0: 0, y1: 2.05, t: 'door', c: '#7a6a58' },
        { a: 4.1, b: 5.3, y0: 1.75, y1: 2.6, t: 'win', bars: 5, ny: [], m: 'zelazo', sk: 0.16, sm: 'podl' },
        { a: 8.4, b: 9.4, y0: 1.85, y1: 2.6, t: 'win', bars: 4, ny: [], m: 'zelazo', sk: 0.12, sm: 'podl' }
      ]);
      k.slab('podl', null);
      k.bx('podl', 16, 0.1, 12, 7.5, 3.2, 5.5, { r: 0 });
      for (let i = 0; i < 10; i++) {
        const x = i * 1.5;
        if (x > 0) {
          k.bx('belka', 0.13, 0.02, 11, x, 2.72, 5.5, { r: 0 });
          k.bx('belka', 0.02, 0.2, 11, x, 2.74, 5.5, { r: 0 });
        }
        k.sf('strop', 8, 1, (u, v) => [x + u * 1.5, 2.76 + sin(u * PI) * 0.2, v * 11], { sz: [1.6, 11], j: 0 });
      }
      /* łata w stropie nad miejscem na lewar: tu przebijemy skarbiec */
      const hole = opened();
      if (!hole) {
        for (let i = 0; i < 5; i++) k.bx('skrz', 0.22, 0.035, 1.15, 4.55 + i * 0.235, 2.66 - (i % 2) * 0.008, 6, { ry: rr(0.02), c: '#8a7a6a' });
        for (const z of [5.6, 6.4]) k.bx('skrz', 1.3, 0.06, 0.1, 5, 2.6, z, { c: '#6a5a48' });
      } else {
        k.cy('E', 0.5, 0.5, 0.01, 5, 2.955, 6, { n: 9 });
        k.em(new THREE.CylinderGeometry(0.52, 0.5, 0.01, 11), '#ffb469', 0.5, 5, 2.93, 6);
        k.cone(5, 2.95, 6, 0.95, 2.9, '#ffc88a', 0.16);
        for (let i = 0; i < 16; i++) {
          const a = i * 0.393;
          k.bx('strop', 0.14 + R() * 0.16, 0.1 + R() * 0.12, 0.14 + R() * 0.1, 5 + cos(a) * 0.6, 2.76 + R() * 0.06, 6 + sin(a) * 0.6, {
            ry: R() * 3,
            rz: rr(0.5)
          });
        }
        for (let i = 0; i < 26; i++) {
          const r = R() * 0.9,
            a = R() * 6.3;
          k.bx('strop', 0.08 + R() * 0.16, 0.05 + R() * 0.08, 0.1 + R() * 0.1, 5 + cos(a) * r, 0, 6 + sin(a) * r, { ry: R() * 3, rx: rr(0.4) });
        }
        k.tu(
          'sznur',
          [
            [5.1, 2.95, 6],
            [5.12, 1.8, 6.02],
            [5.08, 0.5, 5.98],
            [5.2, 0.03, 6.1],
            [5.45, 0.02, 6.2]
          ],
          0.014
        );
      }
      /* skrzynie, worki, regał ze słojami: strefa 0–7 × 0–3 */
      const cr = [
        [0.75, 1.0, 1.1, 0.8, 0.9],
        [2.0, 0.9, 1.0, 0.62, 0.9],
        [3.2, 0.85, 0.95, 0.8, 0.85],
        [0.8, 2.2, 1.0, 0.6, 0.85],
        [2.05, 2.15, 1.1, 0.7, 0.9],
        [4.4, 2.35, 0.9, 0.55, 0.7]
      ];
      for (const [x, z, w, h, d] of cr) k.crate(w, h, d, x, 0, z, rr(0.07));
      k.crate(0.85, 0.55, 0.7, 0.8, 0.8, 1.0, 0.12);
      k.crate(0.8, 0.5, 0.7, 2.05, 0.7, 2.1, -0.2);
      k.crate(0.7, 0.45, 0.6, 2.0, 0.62, 0.9, 0.1);
      k.sack(4.5, 0, 1.5, 1.1);
      k.sack(5.1, 0, 2.3, 1.15);
      k.sack(4.95, 0.4, 1.9, 0.9, '#9a8a68');
      k.sack(5.7, 0, 1.6, 1);
      k.at(4.7, 0, 0.28, 0, () => {
        for (const x of [-0.95, 0.95]) for (const z of [-0.18, 0.18]) k.bx('skrz', 0.05, 1.9, 0.05, x, 0, z);
        for (let i = 0; i < 4; i++) {
          const y = 0.3 + i * 0.5;
          k.bx('skrz', 2, 0.03, 0.44, 0, y, 0);
          if (i > 1)
            for (let j = 0; j < 9; j++)
              if (R() < 0.8)
                k.bottle(-0.85 + j * 0.21, y + 0.03, rr(0.08), { h: 0.17 + R() * 0.1, r: 0.05, c: pick(['#8a9a7a', '#9a5a2a', '#7a8a8a', '#a8a060']), l: 0 });
        }
      });
      /* kocioł centralnego */
      k.sh(7, 1, 1.5, 1.4, 0.8);
      k.la(
        'piec',
        [
          [0, 0.12],
          [0.55, 0.12],
          [0.6, 0.2],
          [0.6, 1.35],
          [0.52, 1.6],
          [0.3, 1.74],
          [0, 1.76]
        ],
        7,
        0,
        0.95,
        { n: 26 }
      );
      for (const y of [0.42, 0.9, 1.32]) k.to('piec', 0.605, 0.022, 7, y, 0.95, { rx: PI / 2, n: 30 });
      k.cy('piec', 0.62, 0.62, 0.12, 7, 0, 0.95, { n: 26, c: '#777' });
      k.bx('piec', 0.46, 0.34, 0.08, 7, 0.52, 1.53, { r: 0.03, g: 2 });
      k.em(new THREE.BoxGeometry(0.3, 0.045, 0.02), '#ff6a20', 5, 7, 0.72, 1.575);
      k.em(new THREE.BoxGeometry(0.3, 0.03, 0.02), '#ff5a18', 4, 7, 0.64, 1.575);
      k.bx('piec', 0.4, 0.2, 0.07, 7, 0.2, 1.5, { r: 0.02 });
      k.tu(
        'zelazo',
        [
          [7.14, 0.72, 1.58],
          [7.22, 0.72, 1.63],
          [7.22, 0.62, 1.63]
        ],
        0.012
      );
      k.cy('emalia', 0.07, 0.07, 0.03, 7, 1.27, 1.55, { rx: PI / 2, n: 18, c: '#e8e0cc' });
      k.pipe(
        [
          [7, 1.7, 0.95],
          [7, 2.5, 0.95],
          [7, 2.5, -0.05]
        ],
        0.13,
        'piec',
        0.5
      );
      k.pipe(
        [
          [7.4, 1.4, 0.7],
          [7.9, 1.4, 0.7],
          [7.9, 2.55, 0.4],
          [14.8, 2.55, 0.4]
        ],
        0.04
      );
      k.pipe(
        [
          [7.4, 1.15, 0.6],
          [8.1, 1.15, 0.6],
          [8.1, 2.4, 0.25],
          [14.8, 2.4, 0.25]
        ],
        0.03
      );
      k.pipe(
        [
          [7.9, 2.5, 0.4],
          [7.9, 2.5, 10.8]
        ],
        0.035
      );
      k.to('zelazo', 0.07, 0.011, 7.9, 1.75, 0.78, { n: 16, c: '#b03020' });
      k.la(
        'wegiel',
        [
          [0, 0.55],
          [0.3, 0.42],
          [0.7, 0.12],
          [0.95, 0]
        ],
        9.3,
        0,
        0.5,
        { n: 13, s: [1, 1, 0.75] }
      );
      for (let i = 0; i < 26; i++)
        k.add('wegiel', new THREE.DodecahedronGeometry(0.05 + R() * 0.05), 9.2 + rr(1), 0.04 + max(0, 0.3 - R() * 0.3), 0.7 + rr(0.5), { ry: R() * 3 });
      k.tu(
        'drewno',
        [
          [10.2, 0, 0.75],
          [10.35, 1.15, 0.1]
        ],
        0.017
      );
      k.bx('zelazo', 0.26, 0.02, 0.3, 10.18, 0.1, 0.84, { rx: 1.2 });
      /* biurko dozorcy */
      k.table(1.7, 0.85, 12, 5.95, 0, {
        c: '#a08060',
        f: () => {
          k.pic(0.4, 0.56, PLAK.gazeta, -0.25, 0.004, 0.06, { rx: -PI / 2, rz: 0.2, px: 300 });
          k.la(
            'plain',
            [
              [0, 0],
              [0.05, 0],
              [0.055, 0.2],
              [0.035, 0.24],
              [0.035, 0.28],
              [0, 0.29]
            ],
            0.62,
            0,
            -0.15,
            { c: '#5a2a20' }
          );
          k.la(
            'emalia',
            [
              [0.036, 0],
              [0.04, 0.08],
              [0.043, 0.085]
            ],
            0.45,
            0,
            0.12,
            { two: 1, c: '#e0dcd0' }
          );
          k.ash(0.2, 0, 0.22);
          k.bx('bakelit', 0.3, 0.19, 0.13, -0.6, 0, -0.22, { r: 0.03, g: 2 });
          k.cy('mosiadz', 0.045, 0.045, 0.01, -0.52, 0.09, -0.15, { rx: PI / 2, n: 16 });
          k.bx('juta', 0.13, 0.1, 0.02, -0.66, 0.05, -0.155, { c: '#c0a070' });
          k.bx('plain', 0.2, 0.025, 0.14, 0.1, 0, -0.22, { ry: 0.3, c: '#5a2a20', r: 0.005 });
        }
      });
      k.chair(12, 7.42, PI);
      k.lamp(12, 5.9, 2.0, { cr: 2, ck: 0.12 });
      k.on('E', () => {
        k.poster(0.6, 0.84, PLAK.bhp, 3.2, 1.65);
        k.switch_(4.4, 1.35);
        for (let i = 0; i < 6; i++)
          k.tu(
            'zelazo',
            [
              [7 + i * 0.28, 1.75, 0.01],
              [7 + i * 0.28, 1.72, 0.06],
              [7 + i * 0.28, 1.77, 0.08]
            ],
            0.008,
            { n: 5 }
          );
        k.bx('skrz', 1.9, 0.1, 0.025, 7.7, 1.7, 0.012);
        k.sf('juta', 14, 6, (u, v) => [7.28 + (u - 0.5) * 0.42 * (0.7 + v * 0.5), 1.72 - v * 0.95, 0.09 + sin(u * 12) * 0.03 * v + 0.04], {
          sz: [0.5, 0.9],
          c: '#5a6a78'
        });
        k.wire(
          [
            [7.9, 1.72, 0.08],
            [7.8, 1.3, 0.1],
            [8.0, 1.05, 0.1],
            [8.2, 1.3, 0.1],
            [8.1, 1.72, 0.08]
          ],
          0.012
        );
      });
      k.on('S', () => {
        k.crate(0.8, 0.5, 0.6, 1.2, 0, 0.35, 0.1);
        k.la(
          'blacha' in k.t ? 'blacha' : 'emalia',
          [
            [0, 0],
            [0.13, 0],
            [0.17, 0.28],
            [0.18, 0.28]
          ],
          2.3,
          0,
          0.3,
          { n: 18, two: 1, c: '#a8b0b0' }
        );
        k.tu(
          'drewno',
          [
            [2.7, 0, 0.35],
            [2.85, 1.45, 0.03]
          ],
          0.014
        );
        k.la(
          'juta',
          [
            [0.02, 0.32],
            [0.05, 0.28],
            [0.1, 0]
          ],
          2.7,
          0,
          0.34,
          { c: '#c0b080' }
        );
        k.poster(0.42, 0.56, PLAK.gazeta, 7.6, 1.5);
      });
      /* schody w lewym dolnym rogu */
      k.at(1.0, 0, 10.4, 0, () => {
        for (let i = 0; i < 0; i++);
      });
      k.la(
        'skrz',
        [
          [0, 0],
          [0.26, 0],
          [0.32, 0.35],
          [0.3, 0.6],
          [0.26, 0.8],
          [0.24, 0.8],
          [0.24, 0.76],
          [0, 0.76]
        ],
        13.9,
        0,
        9.9,
        { n: 20 }
      );
      for (const y of [0.12, 0.32, 0.52, 0.7]) k.to('zelazo', 0.3 - abs(y - 0.4) * 0.1, 0.012, 13.9, y, 9.9, { rx: PI / 2, n: 22 });
      k.sh(13.9, 9.9, 0.5, 0.5, 0.7);
      for (const [x, z, r] of [
        [8, 8, 0.5],
        [3.2, 7, 0.7],
        [10, 3.6, 0.4]
      ])
        k.sh(x, z, r, r * 0.7, 0.2, r * 0.8);
      k.corners(0.62, 0.7);
      k.dust(140, 5, 0, 15, 2, 11, 0.5, 0.016);
    }
  },
  {
    id: 'skarbiec',
    fab: 1,
    n: 'Skarbiec',
    x: 1426,
    z: 0,
    w: 11,
    d: 9,
    h: 3.1,
    look: [5.5, 1],
    out: [9.8, 7.8],
    solid: [
      [4, 0, 7, 2, 2],
      [1, 2, 2, 7, 2]
    ],
    light: d => ({
      key: { p: [5.6, 2.55, 4.7], t: [5.5, 0, 4.0], c: '#ffc27a', i: 15, a: 1.2, n: 0.5, d: 13 },
      win: null,
      cool: { p: [8.6, 2.9, 8.4], t: [6, 0.8, 1.5], c: '#7fa4e0', i: 11, a: 0.85, n: 0.9, d: 14 },
      pt: { p: [8.6, 0.15, 6.2], c: '#ffa860', i: 1.1, d: 4 },
      hemi: ['#52637c', '#2a241c', 0.5],
      ex: 1.7,
      sat: 0.7
    }),
    build(k) {
      basic(k);
      k.tex('gora', 'tynk', { c: '#8f8b7c', d: '#5f594d', peel: 0.74 }, 3);
      k.tex('olej', 'tynk', { c: '#3c5246', d: '#7a7464', peel: 0.76, r: 0.32, dirt: 0.4 }, 2.4, { env: 1 });
      k.tex('podl', 'lastryko', { c: '#7a7466' }, 1.2, { env: 1.1 });
      k.tex('sufit', 'beton', { c: '#6d685d', wet: 2 }, 3);
      k.tex('stal', 'blacha', { c: '#4d5b54', r: 0.3, rust: 0.82 }, 1.8, { metal: 0.55, env: 1.1 });
      k.tex('chrom', 'gladkie', { c: '#b8b6ae', r: 0.2 }, 1, { metal: 1, env: 1.3 });
      k.tex('gruz', 'cegla', { c: '#6a3a28' }, 1);
      k.tex('worek', 'tkanina', { c: '#a3987a' }, 0.35);
      const O = { dado: 'olej', hd: 1.6, base: 'podl', bh: 0.1 };
      k.wall('N', 'gora', [], O);
      k.wall('W', 'gora', [], O);
      k.wall('E', 'gora', [], O);
      k.wall('S', 'gora', [{ a: 0.7, b: 1.9, y0: 0, y1: 2.15, t: 'door', iron: 1, m: 'stal' }], O);
      k.slab(null, 'sufit');
      /* podłoga z dziurą po przebijaku */
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.lineTo(11, 0);
      s.lineTo(11, -9);
      s.lineTo(0, -9);
      s.closePath();
      const h = new THREE.Path(),
        hp = [];
      for (let i = 0; i < 13; i++) {
        const a = (-i / 13) * 6.283,
          r = 0.4 + R() * 0.13;
        hp.push([8.6 + cos(a) * r, 6.2 + sin(a) * r]);
      }
      hp.forEach(([x, z], i) => (i ? h.lineTo(x, -z) : h.moveTo(x, -z)));
      h.closePath();
      s.holes.push(h);
      k.add('podl', new THREE.ShapeGeometry(s), 0, 0, 0, { rx: -PI / 2, uv: [1, 1], j: 0 });
      k.sf(
        'gruz',
        26,
        3,
        (u, v) => {
          const q = (u * 13) % 13,
            i = floor(q) % 13,
            f = q - floor(q),
            a = hp[i],
            b = hp[(i + 1) % 13];
          return [mix(a[0], b[0], f), -v * 0.5, mix(a[1], b[1], f)];
        },
        { sz: [2.8, 0.5] }
      );
      k.em(new THREE.CircleGeometry(0.62, 14), '#ff9a4a', 0.3, 8.6, -0.5, 6.2, { rx: -PI / 2 });
      for (let i = 0; i < 30; i++) {
        const a = R() * 6.3,
          r = 0.5 + R() * R() * 0.8;
        k.bx('gruz', 0.05 + R() * 0.13, 0.03 + R() * 0.07, 0.05 + R() * 0.1, 8.6 + cos(a) * r, 0, 6.2 + sin(a) * r, { ry: R() * 3, rx: rr(0.3), r: 0.008 });
      }
      k.tu(
        'sznur',
        [
          [8.75, -0.45, 6.1],
          [8.95, 0.02, 6.0],
          [9.5, 0.02, 5.6],
          [9.9, 0.02, 6.1],
          [9.6, 0.02, 6.5],
          [9.3, 0.03, 6.2]
        ],
        0.014
      );
      /* szafa pancerna */
      k.sh(5.5, 0.85, 3, 1.6, 0.75, 0.3);
      k.bx('stal', 2.96, 0.14, 1.62, 5.5, 0, 0.86, { c: '#666', r: 0.01 });
      k.bx('stal', 2.9, 2.3, 1.5, 5.5, 0.14, 0.8, { r: 0.05, g: 2 });
      k.bx('stal', 3, 0.1, 1.62, 5.5, 2.42, 0.84, { r: 0.03, g: 2 });
      for (const e of [-1, 1]) {
        k.bx('stal', 1.24, 1.98, 0.12, 5.5 + e * 0.66, 0.3, 1.58, { r: 0.045, g: 2, c: '#d8e0d8' });
        k.bx('stal', 1.0, 1.74, 0.03, 5.5 + e * 0.66, 0.42, 1.645, { r: 0.014, c: '#b8c4bc' });
        for (const y of [0.55, 1.2, 1.85]) {
          k.cy('chrom', 0.038, 0.038, 0.22, 5.5 + e * 1.36, y, 1.62, { n: 14 });
          for (const q of [-0.02, 0.22]) k.sp('chrom', 0.04, 5.5 + e * 1.36, y + q, 1.62, { n: 10 });
        }
        k.tu(
          'mosiadz',
          [
            [5.5 + e * 0.3 - 0.16, 0.34 + 0.1, 1.67],
            [5.5 + e * 0.3 + 0.16, 0.44, 1.67]
          ],
          0.004
        );
      }
      k.cy('chrom', 0.16, 0.17, 0.05, 5.72, 1.17, 1.69, { rx: PI / 2, n: 30 });
      k.cy('czarne', 0.125, 0.13, 0.045, 5.72, 1.17, 1.735, { rx: PI / 2, n: 30 });
      k.pic(
        0.24,
        0.24,
        (g, w) => {
          g.fillStyle = '#141414';
          g.fillRect(0, 0, w, w);
          g.strokeStyle = g.fillStyle = '#e8e2d0';
          for (let i = 0; i < 50; i++) {
            const a = (i / 50) * 2 * PI,
              q = i % 5 ? 0.105 : 0.095;
            g.lineWidth = 0.002;
            g.beginPath();
            g.moveTo(w / 2 + cos(a) * q, w / 2 + sin(a) * q);
            g.lineTo(w / 2 + cos(a) * 0.115, w / 2 + sin(a) * 0.115);
            g.stroke();
            if (i % 5 === 0) txt(g, String(i * 2), w / 2 + sin(a) * 0.08, w / 2 - cos(a) * 0.08, 0.018, '#e8e2d0');
          }
        },
        5.72,
        1.17,
        1.7645,
        { px: 700, geo: new THREE.CircleGeometry(0.122, 30) }
      );
      k.cy('chrom', 0.035, 0.045, 0.05, 5.72, 1.145, 1.79, { rx: PI / 2, n: 18 });
      k.to('chrom', 0.2, 0.018, 5.2, 1.2, 1.79, { n: 34, q: 9 });
      k.sp('chrom', 0.045, 5.2, 1.2, 1.79);
      k.cy('chrom', 0.025, 0.03, 0.16, 5.2, 1.12, 1.71, { rx: PI / 2 });
      for (let i = 0; i < 5; i++) {
        const a = i * 1.2566;
        k.tu(
          'chrom',
          [
            [5.2, 1.2, 1.79],
            [5.2 + cos(a) * 0.27, 1.2 + sin(a) * 0.27, 1.79]
          ],
          0.012
        );
        k.sp('czarne', 0.022, 5.2 + cos(a) * 0.28, 1.2 + sin(a) * 0.28, 1.79, { n: 9 });
      }
      k.pic(
        0.44,
        0.12,
        (g, w, h) => {
          g.fillStyle = '#b08a45';
          g.fillRect(0, 0, w, h);
          txt(g, 'FABRYKA KAS OGNIOTRWAŁYCH', w / 2, h * 0.38, 0.022, '#2a1c0c');
          txt(g, 'WROCŁAW  Nr 6204', w / 2, h * 0.72, 0.02, '#2a1c0c');
        },
        5.5,
        2.36,
        1.565,
        { px: 700 }
      );
      /* regał z workami i księgami */
      k.sh(1.5, 4.5, 0.9, 4.9, 0.6);
      k.at(1.5, 0, 4.5, PI / 2, () => {
        for (const x of [-2.35, -0.8, 0.8, 2.35]) for (const z of [-0.36, 0.36]) k.bx('stal', 0.045, 2.15, 0.045, x, 0, z, { r: 0.005 });
        for (let i = 0; i < 4; i++) {
          const y = 0.16 + i * 0.6;
          k.bx('stal', 4.8, 0.03, 0.8, 0, y, 0, { r: 0.005 });
          if (i === 0) for (let j = 0; j < 6; j++) k.sack(-2 + j * 0.8, y + 0.03, rr(0.05), 0.72, '#cfc4a4');
          else if (i < 3)
            for (let j = 0; j < 3; j++) {
              const X = -1.6 + j * 1.6;
              if ((i + j) % 2) {
                k.books(X - 0.7, X + 0.7, y + 0.03, 0.18, 0.26, 0.34);
                k.books(X - 0.7, X + 0.7, y + 0.03, -0.2, 0.26, 0.34);
              } else
                for (let q = 0; q < 3; q++)
                  k.bx('blacha', 0.4, 0.22, 0.55, X - 0.48 + q * 0.48, y + 0.03, rr(0.05), { r: 0.015, c: pick(['#8a9a8a', '#7a7a70', '#9a8a6a']) });
            }
          else for (let j = 0; j < 5; j++) k.stack(-1.9 + j * 0.95, y + 0.03, rr(0.1), (3 + R() * 6) | 0, 0.4, 0.3);
        }
      });
      k.tex('blacha', 'blacha', { c: '#8a8a7e', r: 0.45, rust: 0.75 }, 1, { metal: 0.3 });
      /* skrytki depozytowe */
      k.on('E', () => {
        k.bx('stal', 4.6, 2.2, 0.1, 2.6, 0.25, 0.05, { r: 0.01 });
        for (let j = 0; j < 7; j++)
          for (let i = 0; i < 12; i++) {
            const x = 0.5 + i * 0.38,
              y = 0.34 + j * 0.295;
            k.bx('stal', 0.35, 0.265, 0.03, x, y, 0.115, { r: 0.01, c: pick(['#c8d0c8', '#d8dcd4', '#b8c4bc']) });
            k.cy('mosiadz', 0.012, 0.012, 0.012, x + 0.1, y + 0.125, 0.135, { rx: PI / 2, n: 8 });
            k.pic(
              0.07,
              0.035,
              (g, w, h) => {
                g.fillStyle = '#cbb27a';
                g.fillRect(0, 0, w, h);
                txt(g, String(j * 12 + i + 101), w / 2, h / 2, 0.026, '#1a1408');
              },
              x - 0.06,
              y + 0.2,
              0.1325,
              { px: 420 }
            );
          }
      });
      k.table(1.5, 0.75, 8.9, 3.2, PI / 2, {
        m: 'stal',
        f: () => {
          for (let i = 0; i < 9; i++)
            k.bx('plain', 0.16, 0.07, 0.08, -0.45 + (i % 3) * 0.19, ((i / 3) | 0) * 0.072, rr(0.02) - 0.12, {
              c: ['#8a5a3a', '#6a7a5a', '#7a4a4a'][(i / 3) | 0],
              ry: rr(0.08),
              r: 0.006
            });
          k.bx('stal', 0.34, 0.26, 0.22, 0.42, 0, -0.1, { r: 0.03, g: 2 });
          k.tu(
            'chrom',
            [
              [0.6, 0.14, -0.1],
              [0.68, 0.14, -0.1],
              [0.68, 0.3, -0.1]
            ],
            0.009
          );
          k.paper(0.1, 0, 0.18, 0.3);
          k.paper(0.16, 0.004, 0.2, -0.1);
        }
      });
      k.on('W', () => {
        k.poster(
          0.75,
          0.3,
          (g, w, h) => {
            g.fillStyle = '#c9bd9c';
            g.fillRect(0, 0, w, h);
            txt(g, 'WSTĘP TYLKO KOMISYJNIE', w / 2, h / 2, 0.062, '#8e1b14');
          },
          1.4,
          2.15,
          { rz: 0 }
        );
      });
      k.on('S', () => {
        clock(k, 5.2, 2.35);
        k.switch_(2.25);
        k.bx('emalia', 0.5, 0.7, 0.16, 3.4, 1.35, 0.08, { r: 0.02, c: '#a02a1c' });
        txtPlate(k, 'ALARM', 3.4, 1.8, 0.17);
        k.wire(
          [
            [3.4, 2.05, 0.02],
            [3.4, 3.1, 0.02]
          ],
          0.012
        );
      });
      k.at(7.7, 0, 0.5, 0.1, () => {
        k.sack(0, 0, 0, 0.95, '#cfc4a4');
      });
      k.sack(3.5, 0, 0.5, 0.9, '#cfc4a4');
      k.lamp(5.6, 4.7, 2.5, { r: 0.3, cr: 2.6, ck: 0.1, k: 10 });
      k.corners(0.55, 0.6);
      k.dust(120, 4, 0, 11, 0, 9, 0.5, 0.016);
    }
  },
  {
    id: 'bar',
    n: 'Bar Pod Bykiem',
    x: 1350,
    z: 100,
    w: 14,
    d: 10,
    h: 3.25,
    look: [6, 4],
    out: [1.6, 9],
    hub: () => PL.bar.door,
    od: 13,
    do: 4,
    zam: 'Zamknięte. Bar czeka na trzynastą, jak cała ustawa.',
    solid: [
      [2, 2, 9, 3, 1],
      [2, 0, 9, 1, 3],
      [3, 6, 4, 7, 1],
      [7, 6, 8, 7, 1],
      [11, 6, 12, 7, 1],
      [11, 0, 13, 1, 1],
      [5, 9, 13, 10, 1]
    ],
    npc: () => [
      [{ coat: '#4a2a26', hat: 'none', must: 1, fat: 1.18, long: 0 }, 5.4, 1.55, 'Barman Bolek', { yaw: 0, fn: old_('Bar Pod Bykiem') }],
      [C.look(false), 7.5, 5.35, 'Stały bywalec', { yaw: 0, sit: 1, tk: 1 }],
      [
        { woman: 1, coat: '#54303a', hat: 'none', hair: '#2a1a10', scarf: '#c9b88a' },
        11.9,
        1.75,
        'Lidia, saksofon',
        {
          yaw: -0.5,
          pose: { smoke: 1 },
          say: [
            ['Gramy to samo od sześciu lat. Ludzie proszą o coś nowego i zamawiają stare.', 'Kto tu przychodzi?'],
            ['Ci, których nikt nie szuka. I jeden w szarym płaszczu, który szuka wszystkich. Siada pod oknem.', 'Dzięki']
          ]
        }
      ],
      [{ coat: '#3c4038', hat: 'kaszkiet', must: 1, fat: 1.28, long: 0 }, 3.5, 5.35, 'Tragarz Boruta', { yaw: 0, sit: 1 }],
      [{ coat: '#4a4a44', hat: 'none', hair: '#6a6258', long: 0, age: 0.6 }, 1.5, 5.0, 'Zecer Kulesza', { yaw: -PI / 2 - 0.5, fix: 1 }],
      [{ coat: '#2c2a34', hat: 'fedora', long: 0, fat: 0.9 }, 11.5, 5.35, 'Kościarz Zenon', { yaw: 0, sit: 1 }]
    ],
    light: d => ({
      key: { p: [7.5, 1.98, 6.5], t: [7.35, 0, 6.2], c: '#ffb060', i: 13, a: 1.2, n: 0.6, d: 13 },
      win: winL(d, [0.8, -0.58, -0.12], 0.9),
      cool: { p: [12.2, 3.0, 3.4], t: [11.6, 0.8, 0.8], c: '#6f8fe8', i: 16, a: 0.7, n: 0.8, d: 9 },
      pt: { p: [5.5, 2.3, 1.7], c: '#ff9a4a', i: 7, d: 8 },
      hemi: ['#4c4668', '#3a1c12', 0.5],
      ex: 1.7,
      sat: 0.82,
      pool: [
        [5.5, 2, 3.5, 0.5],
        [12, 1.5, 2.5, 0.5]
      ]
    }),
    build(k) {
      basic(k);
      k.tex('tapeta', 'tkanina', { c: '#4f2320', r: 0.85 }, 0.9, { b: 0.5 });
      k.tex('boaz', 'deski', { c: '#4a2c18', n: 5, joints: 0, r: 0.4, wear: 0.1 }, 0.9, { env: 0.9 });
      k.tex('podl', 'deski', { c: '#4b321f', n: 7, r: 0.42, wear: 0.5 }, 1.9, { env: 0.9 });
      k.tex('sufit', 'tynk', { c: '#6a5b46', d: '#4a3f30', peel: 0.78, dirt: 0.5 }, 3);
      k.tex('lada', 'drewno', { c: '#5a3018', r: 0.2 }, 1.4, { env: 1.2 });
      k.tex('zaslona', 'tkanina', { c: '#5a1512' }, 0.4);
      k.tex('chrom', 'gladkie', { c: '#c0bcb0', r: 0.16 }, 1, { metal: 1, env: 1.4 });
      const O = { dado: 'boaz', hd: 1.15, base: 'drewno', line: '#3a2010' },
        w = { t: 'win', y0: 1.0, y1: 2.5, m: 'drewno', cur: 'zaslona', cl: 0.25, sk: 0.09 };
      k.wall(
        'W',
        'tapeta',
        [
          { ...w, a: 2.0, b: 3.5 },
          { ...w, a: 5.2, b: 6.7 }
        ],
        O
      );
      k.wall('N', 'tapeta', [], O);
      k.wall('E', 'tapeta', [{ a: 4.4, b: 5.35, y0: 0, y1: 2.1, t: 'door' }], O);
      k.wall('S', 'tapeta', [{ a: 11.8, b: 12.9, y0: 0, y1: 2.2, t: 'door' }], O);
      k.slab('podl', 'sufit');
      for (let i = 1; i < 5; i++) k.bx('boaz', 0.18, 0.2, 10, i * 2.8, 3.06, 5, { r: 0.015, g: 1 });
      /* lada */
      k.sh(5.5, 2.5, 7, 0.9, 0.7, 0.3);
      k.bx('boaz', 6.9, 1.0, 0.72, 5.5, 0.06, 2.46, { r: 0.01 });
      k.bx('czarne', 6.8, 0.08, 0.66, 5.5, 0, 2.44, { r: 0 });
      for (let i = 0; i < 8; i++) {
        k.bx('lada', 0.74, 0.7, 0.03, 2.48 + i * 0.863, 0.2, 2.83, { r: 0.012 });
        k.bx('lada', 0.56, 0.5, 0.03, 2.48 + i * 0.863, 0.3, 2.845, { r: 0.014 });
      }
      k.bx('lada', 7.12, 0.055, 0.96, 5.5, 1.05, 2.5, { r: 0.025, g: 2 });
      k.pipe(
        [
          [2.1, 0.2, 3.05],
          [8.9, 0.2, 3.05]
        ],
        0.024,
        'mosiadz',
        1.7
      );
      for (let i = 0; i < 5; i++) k.stool(2.9 + i * 1.3, 3.42, 0.76);
      for (let i = 0; i < 5; i++) {
        const x = 3.1 + i * 1.22 + rr(0.2);
        k.glass(x, 1.105, 2.6 + rr(0.15), { f: R() < 0.5 ? '#b87a2a' : undefined, r: 0.034, h: 0.11 });
        if (i % 2) k.ash(x + 0.22, 1.105, 2.7);
      }
      k.bottle(4.1, 1.105, 2.35);
      k.bottle(6.9, 1.105, 2.3, { c: '#8aa09a' });
      k.at(7.9, 1.105, 2.4, 0, () => {
        k.bx('chrom', 0.36, 0.1, 0.3, 0, 0, 0, { r: 0.02, g: 2 });
        k.la(
          'chrom',
          [
            [0.1, 0.1],
            [0.12, 0.16],
            [0.12, 0.44],
            [0.09, 0.5],
            [0.02, 0.54],
            [0, 0.54]
          ],
          0,
          0,
          0,
          { n: 24 }
        );
        k.tu(
          'chrom',
          [
            [0.1, 0.2, 0.06],
            [0.17, 0.2, 0.14],
            [0.17, 0.14, 0.16]
          ],
          0.012
        );
      });
      k.at(3.0, 1.105, 2.38, 0.2, () => {
        k.bx('emalia', 0.42, 0.3, 0.34, 0, 0, 0, { r: 0.04, g: 2, c: '#c0483a' });
        k.bx('chrom', 0.34, 0.14, 0.05, 0, 0.28, -0.05, { r: 0.015 });
        for (let r = 0; r < 3; r++)
          for (let i = 0; i < 5; i++) k.cy('plain', 0.014, 0.014, 0.02, -0.12 + i * 0.06, 0.08 + r * 0.055, 0.17, { rx: 1.4, n: 8, c: '#e8e0cc' });
      });
      /* półki z lustrem i butelkami */
      k.on('N', () => {
        k.bx('lada', 7, 1.0, 0.5, 5.5, 0, 0.27, { r: 0.015 });
        k.bx('lada', 7.1, 0.04, 0.56, 5.5, 1.0, 0.29, { r: 0.012 });
        for (let i = 0; i < 9; i++) k.bx('boaz', 0.7, 0.8, 0.02, 2.4 + i * 0.775, 0.1, 0.53, { r: 0.01 });
        k.bx('lada', 7.1, 0.18, 0.34, 5.5, 2.82, 0.17, { r: 0.03, g: 2 });
        for (const x of [2.0, 4.3, 6.7, 9.0]) k.bx('lada', 0.12, 1.8, 0.3, x, 1.04, 0.15, { r: 0.02 });
        k.bx('chrom', 6.8, 1.7, 0.01, 5.5, 1.08, 0.02, { r: 0, c: '#8a8a88' });
        for (const y of [1.42, 1.86, 2.3]) k.bx('lada', 6.9, 0.025, 0.22, 5.5, y, 0.14, { r: 0.006 });
        for (const y of [1.04, 1.445, 1.885, 2.325])
          for (let x = 2.2; x < 8.85; x += 0.115 + R() * 0.06) if (R() < 0.86) k.bottle(x, y, 0.15 + rr(0.03), { h: 0.24 + R() * 0.1, r: 0.032 + R() * 0.012 });
        for (const x of [3.15, 5.5, 7.85]) k.em(new THREE.CylinderGeometry(0.016, 0.016, 1.3, 8), '#ff9c48', 2.6, x, 2.76, 0.3, { rz: PI / 2 });
      });
      /* neon z bykiem */
      k.on('E', () => {
        const neon = (P, c, k2 = 4) => {
          const cu = new THREE.CatmullRomCurve3(
            P.map(p => new V3(p[0], p[1], 0.09)),
            false,
            'catmullrom',
            0.4
          );
          k.em(new THREE.TubeGeometry(cu, P.length * 6, 0.012, 6), c, k2, 0, 0, 0);
        };
        k.bx('czarne', 1.7, 0.9, 0.03, 7.4, 1.85, 0.02, { r: 0.02 });
        const X = 7.4,
          Y = 2.3;
        neon(
          [
            [X - 0.5, Y - 0.02],
            [X - 0.58, Y + 0.14],
            [X - 0.44, Y + 0.2],
            [X - 0.3, Y + 0.12],
            [X, Y + 0.15],
            [X + 0.35, Y + 0.12],
            [X + 0.52, Y + 0.05],
            [X + 0.5, Y - 0.2],
            [X + 0.46, Y - 0.32]
          ],
          '#ff3524'
        );
        neon(
          [
            [X - 0.5, Y - 0.02],
            [X - 0.4, Y - 0.06],
            [X - 0.3, Y - 0.1],
            [X - 0.28, Y - 0.32]
          ],
          '#ff3524'
        );
        neon(
          [
            [X - 0.2, Y - 0.32],
            [X - 0.18, Y - 0.12],
            [X + 0.1, Y - 0.1],
            [X + 0.32, Y - 0.12],
            [X + 0.36, Y - 0.32]
          ],
          '#ff3524'
        );
        neon(
          [
            [X - 0.56, Y + 0.14],
            [X - 0.7, Y + 0.22],
            [X - 0.72, Y + 0.32]
          ],
          '#ffd9a0'
        );
        neon(
          [
            [X - 0.46, Y + 0.2],
            [X - 0.5, Y + 0.32],
            [X - 0.44, Y + 0.38]
          ],
          '#ffd9a0'
        );
        neon(
          [
            [X + 0.52, Y + 0.05],
            [X + 0.66, Y - 0.02],
            [X + 0.64, Y - 0.18]
          ],
          '#ff3524'
        );
      });
      /* scena: pianino, kontrabas, mikrofon */
      k.bx('podl', 4.6, 0.02, 3.1, 11.7, 0, 1.55, { r: 0, c: '#8a7058' });
      k.sf('kilim', 1, 1, (u, v) => [10.2 + u * 3.0, 0.028, 1.1 + v * 1.7], { sz: [1, 1], j: 0 });
      k.tex('kilim', 'tkanina', { c: '#5a1f1a', pas: '#8a6a3a' }, 0.5);
      k.sh(12, 0.45, 1.6, 0.6, 0.7);
      k.at(12, 0, 0.42, 0, () => {
        k.bx('lada', 1.5, 1.22, 0.36, 0, 0, -0.12, { r: 0.015 });
        k.bx('lada', 1.56, 0.04, 0.44, 0, 1.22, -0.1, { r: 0.012 });
        k.bx('lada', 1.5, 0.1, 0.3, 0, 0.62, 0.2, { r: 0.015 });
        for (const e of [-1, 1]) {
          k.bx('lada', 0.06, 0.22, 0.34, e * 0.72, 0.62, 0.2, { r: 0.02 });
          k.bx('lada', 0.07, 0.62, 0.07, e * 0.7, 0, 0.3, { r: 0.02 });
        }
        for (let i = 0; i < 36; i++) {
          k.bx('plain', 0.0355, 0.02, 0.15, -0.65 + i * 0.0372, 0.72, 0.27, { r: 0.003, c: '#e6dfca' });
          if (![2, 6].includes(i % 7)) k.bx('czarne', 0.02, 0.025, 0.09, -0.632 + i * 0.0372, 0.735, 0.235, { r: 0.003 });
        }
        k.bx('lada', 1.1, 0.3, 0.02, 0, 0.86, 0.08, { rx: -0.2 });
        k.paper(-0.15, 1.0, 0.12, 0);
        k.pic(0.2, 0.28, PLAK.gazeta, 0.1, 1.0, 0.12, { rx: -0.2 });
        for (const x of [-0.06, 0.06]) k.bx('mosiadz', 0.05, 0.015, 0.12, x, 0.06, 0.12, { r: 0.006 });
        k.bottle(-0.55, 1.26, -0.05);
        k.glass(-0.35, 1.26, 0, { f: '#b87a2a' });
      });
      k.stool(12, 1.35, 0.5);
      k.at(
        10.3,
        0,
        0.55,
        0.35,
        () => {
          const P = (y, w, z) => [w, y, z];
          k.at(0, 0.08, 0, 0, () => {
            const pr = [
              [0, 0.02],
              [0.2, 0.06],
              [0.31, 0.22],
              [0.3, 0.4],
              [0.2, 0.56],
              [0.215, 0.72],
              [0.17, 0.9],
              [0.05, 1.0],
              [0, 1.02]
            ];
            k.add(
              'lada',
              (() => {
                const g = new THREE.LatheGeometry(
                  pr.map(p => new V2(...p)),
                  26
                );
                g.scale(1, 1, 0.36);
                g.computeVertexNormals();
                return g;
              })(),
              0,
              0,
              0,
              { uv: [1.2, 1, 1] }
            );
            k.bx('czarne', 0.05, 0.75, 0.02, 0, 0.55, 0.12, { r: 0.008 });
            k.bx('lada', 0.045, 0.75, 0.035, 0, 0.98, 0.07, { r: 0.012 });
            k.sp('lada', 0.04, 0, 1.76, 0.06);
            for (const x of [-0.015, -0.005, 0.005, 0.015])
              k.tu(
                'zelazo',
                [
                  [x, 0.3, 0.14],
                  [x, 0.42, 0.16],
                  [x, 1.7, 0.1]
                ],
                0.0018,
                { n: 3, sg: 2 }
              );
            k.bx('skrz', 0.1, 0.12, 0.012, 0, 0.34, 0.14);
          });
        },
        -0.12
      );
      k.sh(10.3, 0.6, 0.5, 0.3, 0.5);
      k.la(
        'zelazo',
        [
          [0, 0.02],
          [0.13, 0.02],
          [0.14, 0],
          [0, 0]
        ],
        11.1,
        0.03,
        2.3,
        { n: 20 }
      );
      k.cy('zelazo', 0.01, 0.01, 1.45, 11.1, 0.04, 2.3, { n: 8 });
      k.la(
        'chrom',
        [
          [0, 0],
          [0.02, 0.01],
          [0.032, 0.06],
          [0.03, 0.1],
          [0, 0.12]
        ],
        11.1,
        1.48,
        2.3,
        { rx: 0.6, n: 14 }
      );
      /* stoliki */
      [
        [3.5, 6.5],
        [7.5, 6.5],
        [11.5, 6.5]
      ].forEach(([x, z], i) => {
        k.rtable(x, z, 0.44);
        for (const a of [
          [0, -1],
          [0.95, 0.3],
          [-0.9, 0.5]
        ])
          k.chair(x + a[0] * 0.82, z + a[1] * 0.92, Math.atan2(-a[0], -a[1]) + rr(0.25), { s: 'skaj' });
        k.glass(x + 0.15, 0.752, z - 0.16, { f: '#b87a2a', h: 0.11, r: 0.034 });
        k.ash(x - 0.1, 0.752, z + 0.05);
        if (i !== 1) k.bottle(x + 0.05, 0.752, z + 0.18);
        k.pic(
          0.3,
          0.2,
          (g, w, h) => {
            g.fillStyle = '#8a2a1c';
            g.fillRect(0, 0, w, h);
            g.strokeStyle = '#e8dcc0';
            g.lineWidth = 0.008;
            g.strokeRect(0.015, 0.015, w - 0.03, h - 0.03);
            txt(g, 'POD BYKIEM', w / 2, h / 2, 0.045, '#e8dcc0');
          },
          x - 0.24,
          0.756,
          z - 0.2,
          { rx: -PI / 2, rz: 0.3, px: 240 }
        );
      });
      k.lamp(7.5, 6.5, 1.95, { r: 0.26, cr: 2.1, ck: 0.13, sc: '#8a3a2a' });
      for (const x of [3.5, 11.5]) k.lamp(x, 6.5, 1.95, { r: 0.22, cr: 1.3, ck: 0.05, k: 5, sc: '#8a3a2a' });
      /* kanapa pod ścianą */
      k.on('S', () => {
        k.sh(5, 0.45, 8, 0.8, 0.6);
        k.bx('boaz', 8, 0.3, 0.7, 5, 0, 0.36, { r: 0.01 });
        for (let i = 0; i < 10; i++) {
          k.bx('skaj', 0.79, 0.17, 0.66, 1.4 + i * 0.8, 0.29, 0.4, { r: 0.06, g: 2 });
          k.bx('skaj', 0.79, 0.62, 0.16, 1.4 + i * 0.8, 0.46, 0.12, { r: 0.06, g: 2, rx: -0.08 });
        }
        k.bx('lada', 8.1, 0.06, 0.22, 5, 1.08, 0.11, { r: 0.02 });
        [
          [1.9, PLAK.jazz, 0.55, 0.78],
          [3.4, PLAK.widok, 0.7, 0.5],
          [5.0, PLAK.kino, 0.55, 0.78],
          [6.6, PLAK.widok, 0.5, 0.4],
          [8.1, PLAK.slub, 0.4, 0.5]
        ].forEach(([x, f, a, b]) => k.frame(a, b, f, x, 1.95));
        clock(k, 9.6, 2.3);
        for (let i = 0; i < 4; i++)
          k.tu(
            'mosiadz',
            [
              [10.3 + i * 0.22, 1.75, 0.01],
              [10.3 + i * 0.22, 1.72, 0.08],
              [10.3 + i * 0.22, 1.79, 0.1]
            ],
            0.01
          );
        k.sf('tkan', 16, 8, (u, v) => [10.52 + (u - 0.5) * 0.5 * (0.55 + v * 0.5), 1.76 - v * 1.05, 0.12 + sin(u * 14) * 0.035 * v], { sz: [0.6, 1] });
      });
      k.tex('tkan', 'tkanina', { c: '#3a3630' }, 0.4);
      k.on('W', () => {
        k.bx('drewno', 0.74, 0.74, 0.04, 4.35, 1.33, 0.02, { r: 0.01 });
        k.pic(
          0.62,
          0.62,
          (g, w, h) => {
            g.fillStyle = '#2e1a10';
            g.fillRect(0, 0, w, h);
            for (let i = 0; i < 10; i++) {
              g.fillStyle = i > 8 ? '#8a1f16' : i % 2 ? '#1f1a15' : '#cbb98f';
              g.beginPath();
              g.arc(w / 2, h / 2, w * 0.048 * (10 - i), 0, 7);
              g.fill();
            }
          },
          4.35,
          1.7,
          0.045,
          { px: 500 }
        );
      });
      k.corners(0.55, 0.8);
      k.dust(110, 26, 0, 14, 1, 10, 0.4, 0.03);
    }
  },
  {
    id: 'warsztat',
    n: 'Warsztat Lampy',
    x: 1350,
    z: 160,
    w: 9,
    d: 8,
    h: 3.05,
    look: [4.5, 1],
    out: [1.5, 7.1],
    hub: () => PL.lampa.door,
    od: 9,
    do: 23,
    zam: 'Kartka na drzwiach: „Wrócę, jak wrócę. Lampa”.',
    solid: [
      [1, 0, 8, 1, 1],
      [8, 2, 9, 6, 2],
      [4, 4, 6, 5, 1]
    ],
    npc: () => [
      [
        { coat: '#5c5648', hat: 'none', hair: '#6a6258', long: 1, fat: 0.94 },
        4.4,
        1.6,
        'Lampa',
        {
          yaw: PI,
          fix: 1,
          say: [
            ['Telewizor Belweder. Trzy lampy spalone, czwarta udaje. Zupełnie jak u nas w spółdzielni.', 'Da się naprawić?'],
            ['Wszystko się da. Radio, alarm, centralę. Tylko ludzi się nie da, do ludzi nie ma schematu.', 'Zapamiętam'],
            ['Nie dotykaj tego kondensatora. Poprzedni ciekawski ma teraz fryzurę jak szczotka.', 'Nie dotykam']
          ]
        }
      ]
    ],
    light: d => ({
      key: { p: [4.6, 1.95, 1.6], t: [4.6, 0, 2.4], c: '#ffb968', i: 14, a: 1.22, n: 0.6, d: 12 },
      win: winL(d, [0.8, -0.6, 0.1]),
      cool: { p: [7.2, 1.3, 3.6], t: [3, 0.7, 4.4], c: '#7fa8ff', i: 7, a: 1.1, n: 1, d: 8 },
      pt: { p: [2.1, 1.35, 0.7], c: '#ffa050', i: 2.5, d: 4 },
      hemi: ['#4a566c', '#33241a', 0.5],
      ex: 1.7,
      sat: 0.76
    }),
    build(k) {
      basic(k);
      k.tex('mur', 'tynk', { c: '#7f7a68', d: '#6a3a28', peel: 0.68, dirt: 0.45 }, 2.8);
      k.tex('olej', 'tynk', { c: '#4a5a50', d: '#8a8470', peel: 0.72, r: 0.4 }, 2.2);
      k.tex('podl', 'deski', { c: '#4a3826', n: 6, wear: 0.7, r: 0.6 }, 1.9);
      k.tex('sufit', 'tynk', { c: '#77715f', dirt: 0.5 }, 3);
      k.tex('alu', 'gladkie', { c: '#a5a49c', r: 0.35 }, 1, { metal: 0.8, env: 1 });
      const O = { dado: 'olej', hd: 1.3, base: 'drewno' };
      k.wall('N', 'mur', [], O);
      k.wall('E', 'mur', [], O);
      k.wall('S', 'mur', [{ a: 7, b: 8, y0: 0, y1: 2.05, t: 'door' }], O);
      k.wall('W', 'mur', [{ a: 3.2, b: 5, y0: 0.95, y1: 2.4, t: 'win', nx: 3, sk: 0.09 }], O);
      k.slab('podl', 'sufit');
      k.sh(4.5, 0.5, 7, 0.9, 0.7);
      k.at(4.5, 0, 0.47, 0, () => {
        k.bx('skrz', 7, 0.07, 0.92, 0, 0.8, 0, { r: 0.012, c: '#8a7050' });
        for (const x of [-3.35, -1.2, 1.2, 3.35]) for (const z of [-0.35, 0.35]) k.bx('skrz', 0.09, 0.8, 0.09, x, 0, z, { c: '#7a6048' });
        k.bx('skrz', 6.8, 0.04, 0.7, 0, 0.22, 0);
        for (const x of [-2.9, -2, 0.2, 2.4]) radio(k, x, 0.26, 0, rr(0.2), 0.5);
        k.at(-2.4, 0.87, -0.1, 0.25, () => radio(k, 0, 0, 0, 0, 0.62, 1));
        tv(k, 1.9, 0.87, -0.08, -0.25, 0);
        osc(k, 0.75, 0.87, -0.12, -0.1);
        k.bx('alu', 0.34, 0.06, 0.24, -0.35, 0.87, 0.08, { r: 0.008 });
        for (let i = 0; i < 6; i++)
          k.la(
            'szklo',
            [
              [0, 0],
              [0.014, 0],
              [0.016, 0.045],
              [0.006, 0.062],
              [0, 0.064]
            ],
            -0.48 + i * 0.055,
            0.93,
            0.06 + rr(0.06),
            { n: 8, c: i % 2 ? '#c8b070' : '#aab4b4' }
          );
        k.tu(
          'drewno',
          [
            [0.22, 0.885, 0.3],
            [0.36, 0.89, 0.22]
          ],
          0.012
        );
        k.tu(
          'zelazo',
          [
            [0.36, 0.89, 0.22],
            [0.5, 0.9, 0.14]
          ],
          0.004
        );
        k.wire([
          [0.22, 0.885, 0.3],
          [0, 0.88, 0.38],
          [-0.3, 0.88, 0.34],
          [-1, 0.88, 0.3]
        ]);
        k.stack(3.1, 0.87, 0, 6);
        k.ash(-1.3, 0.87, 0.3);
      });
      k.on('N', () => {
        k.bx('skrz', 6.6, 1.0, 0.03, 4.5, 1.45, 0.015, { c: '#6a5844', r: 0 });
        for (let i = 0; i < 26; i++) {
          const x = 1.5 + i * 0.24,
            y = 1.55 + (i % 3) * 0.24;
          if (i % 4 === 0) k.to('kabel', 0.09, 0.014, x, y + 0.05, 0.05, { n: 16, c: pick(['#a03a2a', '#2a3a5a', '#d8c880', '#333']) });
          else {
            k.tu(
              'zelazo',
              [
                [x, y, 0.05],
                [x + rr(0.01), y + 0.13, 0.05]
              ],
              0.006
            );
            k.tu(
              'plain',
              [
                [x, y + 0.12, 0.05],
                [x, y + 0.21, 0.05]
              ],
              0.013,
              { c: pick(['#a03a2a', '#c0902a', '#3a3a3a']) }
            );
          }
        }
        k.poster(0.55, 0.75, PLAK.bhp, 0.75, 1.95);
        schemat(k, 8.3, 1.9);
      });
      k.on('E', () => {
        k.sh(4, 0.4, 4, 0.8, 0.6);
        for (const x of [2.03, 3.35, 4.65, 5.97]) for (const z of [0.05, 0.62]) k.bx('skrz', 0.06, 2.35, 0.06, x, 0, z);
        for (let j = 0; j < 5; j++) {
          const y = 0.12 + j * 0.54;
          k.bx('skrz', 4, 0.03, 0.64, 4, y, 0.34);
          for (let i = 0; i < 4; i++) {
            const x = 2.55 + i * 0.97;
            if (j === 2 && i === 1) {
              tv(k, x, y + 0.03, 0.34, 0, 1);
              continue;
            }
            R() < 0.62
              ? radio(k, x, y + 0.03, 0.33, rr(0.15), 0.42 + R() * 0.2)
              : R() < 0.5
                ? k.crate(0.5, 0.26, 0.42, x, y + 0.03, 0.34, rr(0.1))
                : k.stack(x, y + 0.03, 0.34, 5, 0.3, 0.3);
          }
        }
      });
      k.sh(5, 4.5, 1.8, 0.9, 0.6);
      k.table(1.8, 0.85, 5, 4.5, 0, {
        f: () => {
          tv(k, -0.35, 0, 0, 0.3, 0, 1);
          k.bulbLamp(0.65, 0, -0.2, -2.4, { k: 5 });
          k.paper(0.3, 0, 0.2, 0.2);
          for (let i = 0; i < 9; i++) k.cy('mosiadz', 0.008, 0.008, 0.01, 0.2 + rr(0.2), 0, 0.05 + rr(0.2), { n: 6 });
        }
      });
      k.stool(5.2, 5.5, 0.5);
      k.lamp(4.6, 1.6, 1.92, { cr: 1.7, ck: 0.11 });
      k.on('W', () => {
        k.radiator(4.1, 1.3);
        k.switch_(6.2);
        k.frame(0.5, 0.35, PLAK.slub, 1.6, 1.8);
      });
      k.on('S', () => {
        clock(k, 5.2, 2.2);
        for (let i = 0; i < 3; i++) k.crate(0.6, 0.4, 0.5, 1.1 + (i === 2 ? 0.3 : i * 0.7), i === 2 ? 0.4 : 0, 0.4, rr(0.1));
        k.poster(0.5, 0.7, PLAK.kino, 3.4, 1.75);
      });
      for (const P of [
        [
          [1, 3.03, 1],
          [4, 2.9, 2],
          [4.6, 3.03, 1.6]
        ],
        [
          [8.5, 2.6, 2],
          [8.7, 2.95, 1],
          [6, 3.03, 0.1]
        ]
      ])
        k.wire(P, 0.01);
      k.corners(0.55, 0.6);
      k.dust(110, 6, 0, 9, 0, 8, 0.5, 0.03);
    }
  },
  /* melina: połowa mieszkania, połowa garażu; meble pojawiają się w miarę urządzania (s.mel) */
  {
    id: 'melina',
    n: 'Melina',
    wid: () => C.s.mel,
    x: 1350,
    z: 430,
    w: 14,
    d: 9,
    h: 3.4,
    look: [6, 3],
    out: [1.6, 8.1],
    hub: () => PL.melina?.door,
    m: [[4, 5.3, PI, 1]],
    solid: [
      [0, 0, 2, 3, 1],
      [4, 3, 6, 5, 1],
      [6, 0, 10, 1, 1],
      [0, 4, 1, 6, 1],
      [10, 2, 13, 7, 2]
    ],
    npc: () => G.wMelinie?.() || [],
    light: d => ({
      key: { p: [5, 1.95, 4], t: [5.2, 0, 4.2], c: '#ffb968', i: 15, a: 1.25, n: 0.65, d: 13 },
      win: winL(d, [0.8, -0.6, 0.1]),
      cool: { p: [11.3, 3, 1.2], t: [11.3, 0.5, 4.6], c: noc(d, '#8fb0ff', '#c8d4dc'), i: 13, a: 1.15, n: 0.9, d: 11 },
      pt: { p: [2.6, 1.6, 2.4], c: '#ff9a50', i: 3.4, d: 7 },
      hemi: ['#5a6680', '#45301f', 0.7],
      ex: 1.7,
      sat: 0.8
    }),
    build(k) {
      const M = C.s.mel || {};
      basic(k);
      k.tex('mur', 'tynk', { c: '#77705e', d: '#6a3a28', peel: 0.62, dirt: 0.6 }, 2.8);
      k.tex('podl', 'deski', { c: '#43321f', n: 6, wear: 0.8, r: 0.65 }, 1.9);
      k.tex('sufit', 'tynk', { c: '#6d6656', dirt: 0.6 }, 3);
      k.tex('koc', 'tkanina', { c: '#3a5a48', pas: '#c0a468' }, 0.55);
      k.tex('dywan', 'tkanina', { c: '#5c2420', pas: '#b08a4a' }, 0.8);
      k.tex('posciel', 'tkanina', { c: '#cfc8b6' }, 0.3);
      const O = { base: 'drewno' };
      k.wall('N', 'mur', [], O);
      k.wall('E', 'mur', [], O);
      k.wall('S', 'mur', [{ a: 11.9, b: 12.85, y0: 0, y1: 2.05, t: 'door' }], O);
      k.wall('W', 'mur', [{ a: 1.2, b: 3, y0: 1, y1: 2.4, t: 'win', nx: 3, sk: 0.09 }], O);
      k.slab('podl', 'sufit');
      const graty = (x, z, n) => {
        for (let i = 0; i < n; i++)
          i % 3 ? k.crate(0.62, 0.42, 0.5, x + rr(0.4), ((i / 3) | 0) * 0.43, z + rr(0.5), rr(0.3)) : k.sack(x + rr(0.5), 0, z + rr(0.5), 0.8);
      };
      if (M.lozko) {
        bed(k, 1.15, 1.45, 0, 1.5, 'koc');
        k.sf('dywan', 1, 1, (u, v) => [2.2 + u * 1.7, 0.012, 0.6 + v * 2.2], { sz: [1.7, 2.2], j: 0 });
      } else graty(1, 1.5, 6);
      if (M.stol) {
        k.rtable(5, 4, 0.72);
        for (const [x, z, y] of [
          [5, 5.2, PI],
          [3.7, 4, PI / 2],
          [6.3, 4, -PI / 2],
          [5, 2.8, 0]
        ])
          k.chair(x, z, y);
        k.ash(5.2, 0.76, 4.2);
        k.glass(4.7, 0.76, 3.8, { r: 0.035, h: 0.1, f: '#8a4a1c' });
        k.glass(5.3, 0.76, 3.7, { r: 0.035, h: 0.1, f: '#8a4a1c' });
        k.bottle(5, 0.76, 4.05, { h: 0.28, r: 0.04 });
        k.paper(4.7, 0.76, 4.35, 0.3);
      } else graty(5, 4, 5);
      k.lamp(5, 4, 1.92, { cr: 1.7, ck: 0.12 });
      if (M.warsztat) {
        k.at(8, 0, 0.47, 0, () => {
          k.bx('skrz', 3.8, 0.07, 0.9, 0, 0.82, 0, { r: 0.012, c: '#8a7050' });
          for (const x of [-1.8, 0, 1.8]) for (const z of [-0.35, 0.35]) k.bx('skrz', 0.1, 0.82, 0.1, x, 0, z, { c: '#7a6048' });
          k.bulbLamp(1.2, 0.87, -0.2, -2.4, { k: 5 });
          k.bx('zelazo', 0.3, 0.2, 0.2, -1.1, 0.87, 0.1, { r: 0.02 });
          k.bx('zelazo', 0.5, 0.12, 0.16, -0.2, 0.87, 0.1, { r: 0.02 });
        });
        k.on('N', () => {
          k.bx('skrz', 3.6, 1, 0.03, 8, 1.4, 0.015, { c: '#6a5844', r: 0 });
          for (let i = 0; i < 14; i++)
            k.tu(
              'zelazo',
              [
                [6.5 + i * 0.23, 1.6, 0.05],
                [6.5 + i * 0.23 + rr(0.02), 1.75 + (i % 4) * 0.1, 0.05]
              ],
              0.012
            );
        });
      } else graty(8, 0.5, 5);
      if (M.skrytka) {
        k.at(0.45, 0, 5, PI / 2, () => {
          k.sh(0, 0, 1.2, 0.8, 0.6);
          k.bx('emalia', 1.1, 1.35, 0.72, 0, 0, 0, { r: 0.03 });
          k.bx('emalia', 0.96, 1.15, 0.04, 0, 0.1, 0.37, { r: 0.02, c: '#c8c8b8' });
          k.to('mosiadz', 0.1, 0.016, 0.18, 0.72, 0.42, { n: 24 });
          k.cy('mosiadz', 0.02, 0.02, 0.05, 0.18, 0.72, 0.42, { rx: PI / 2, n: 10 });
          k.bx('mosiadz', 0.16, 0.03, 0.03, -0.2, 0.7, 0.42);
        });
      } else graty(0.6, 5, 3);
      /* garaż: brama z desek, plama oleju, opony pod ścianą */
      k.on('S', () => {
        for (let i = 0; i < 12; i++) k.bx('skrz', 0.27, 2.7, 0.05, 1 + i * 0.29, 0.02, 0.03, { c: i % 2 ? '#5a4632' : '#4e3c2a', r: 0.004 });
        for (const y of [0.5, 2.1]) k.bx('zelazo', 3.4, 0.09, 0.02, 2.6, y, 0.07, { r: 0 });
      });
      k.sf(
        'czarne',
        1,
        1,
        (u, v) => {
          const a = u * 6.283,
            r = v * 0.8 * (1 + 0.2 * sin(a * 5));
          return [11.4 + cos(a) * r, 0.008, 7.6 + sin(a) * r * 0.5];
        },
        { sz: [1, 1], j: 0 }
      );
      const op = min(8, (C.s.inv.opona || 0) + (C.s.inv.kolomo || 0));
      for (let i = 0; i < op; i++) k.to('czarne', 0.25, 0.09, 13.4, 0.1 + (i % 4) * 0.19, 1 + ((i / 4) | 0) * 0.7, { rx: PI / 2, n: 26 });
      k.on('E', () => {
        k.poster(0.5, 0.7, PLAK.jazz, 2, 1.8);
        k.poster(0.5, 0.7, PLAK.bhp, 7.4, 1.8);
      });
      k.on('W', () => {
        k.frame(0.5, 0.36, PLAK.widok, 6.6, 1.8);
        k.switch_(7.6);
      });
      k.on('N', () => {
        M.lozko && k.frame(0.62, 0.44, PLAK.widok, 1.2, 2);
        k.poster(0.5, 0.7, PLAK.kino, 4.2, 1.8);
      });
      if (M.stol) radio(k, 3.2, 0, 0.5, 0, 0.6, 1);
      k.wire(
        [
          [1, 3.38, 1],
          [5, 3.2, 3],
          [5, 3.38, 4]
        ],
        0.01
      );
      k.wire(
        [
          [5, 3.38, 4],
          [8, 3.25, 2],
          [11.3, 3.36, 1.2]
        ],
        0.01
      );
      k.corners(0.5, 0.6);
      k.dust(110, 6, 0, 14, 0, 9, 0.5, 0.03);
    }
  },
  {
    id: 'halina',
    n: 'Pokój Haliny',
    x: 1350,
    z: 220,
    w: 7,
    d: 6,
    h: 3,
    look: [4.5, 1.5],
    out: [1.4, 5.1],
    hub: () => PL.pokoj.door,
    m: [[4.6, 1.5, -1.2, 1]],
    solid: [
      [5, 0, 7, 3, 1],
      [0, 0, 1, 1, 3],
      [3, 3, 4, 4, 1],
      [6, 4, 7, 6, 2],
      [0, 2, 1, 4, 1]
    ],
    npc: () => [[HALINA, 2.1, 1.7, 'Halina', { yaw: 0.6, pose: { smoke: 1 }, fn: old_('Pokój u Haliny') }]],
    light: d => ({
      key: { p: [4.55, 1.6, 0.75], t: [3.6, 0, 2.3], c: '#ffac5e', i: 10, a: 1.3, n: 0.7, d: 10 },
      win: winL(d, [0.15, -0.62, 0.78]),
      cool: { p: [2.4, 2.4, 0.3], t: [3.4, 0, 4], c: noc(d, '#ff5a48', '#b8c8d8'), i: 7, a: 0.85, n: 1, d: 9 },
      pt: { p: [4.55, 1.75, 0.75], c: '#ff9a50', i: 3.4, d: 6 },
      hemi: ['#565068', '#40261a', 0.5],
      ex: 1.7,
      sat: 0.8
    }),
    build(k) {
      basic(k);
      k.tex('tapeta', 'tkanina', { c: '#6a5540', pas: '#5c4632', r: 0.9 }, 1.1, { b: 0.4 });
      k.tex('podl', 'jodla', { c: '#6a4526' }, 1.8, { env: 1 });
      k.tex('sufit', 'tynk', { c: '#8d8571', peel: 0.8 }, 3);
      k.tex('firana', 'tkanina', { c: '#6e2a24' }, 0.4);
      k.tex('koc', 'tkanina', { c: '#7a3428', pas: '#c0a468' }, 0.55);
      k.tex('kafel', 'kafle', { c: '#4c6a58', d: '#4c6a58', n: 4, mode: 0, r: 0.14 }, 0.9, { env: 1.3 });
      k.tex('dywan', 'tkanina', { c: '#5c2420', pas: '#b08a4a' }, 0.8);
      k.tex('obicie', 'tkanina', { c: '#4e6a5e' }, 0.35);
      k.tex('posciel', 'tkanina', { c: '#cfc8b6' }, 0.3, { b: 0.6 });
      const O = { base: 'drewno', bh: 0.15 };
      k.wall('N', 'tapeta', [{ a: 1.7, b: 3.3, y0: 0.85, y1: 2.4, t: 'win', cur: 'firana', cl: 0.12, cw: 0.6, sk: 0.08 }], O);
      k.wall('E', 'tapeta', [], O);
      k.wall('W', 'tapeta', [], O);
      k.wall('S', 'tapeta', [{ a: 5.1, b: 6.05, y0: 0, y1: 2.05, t: 'door' }], O);
      k.slab('podl', 'sufit');
      for (const s of 'NESW') k.on(s, () => k.bx('biel', k.wl(s), 0.09, 0.08, k.wl(s) / 2, 2.9, 0.04, { r: 0.03, g: 2 }));
      k.sf('dywan', 1, 1, (u, v) => [1.9 + u * 3, 0.012, 2.2 + v * 2.2], { sz: [3, 2.2], j: 0 });
      bed(k, 6, 1.5, 0, 1.6, 'koc');
      /* piec kaflowy */ k.sh(0.5, 0.5, 1, 1, 0.7);
      k.bx('kafel', 0.96, 2.35, 0.96, 0.49, 0.05, 0.49, { r: 0.03, g: 2 });
      k.bx('kafel', 1.04, 0.1, 1.04, 0.5, 2.38, 0.5, { r: 0.03 });
      k.bx('kafel', 1.04, 0.12, 1.04, 0.5, 0, 0.5, { r: 0.02 });
      k.bx('zelazo', 0.3, 0.3, 0.03, 0.5, 0.35, 0.98, { r: 0.01, c: '#888' });
      k.em(new THREE.BoxGeometry(0.2, 0.02, 0.01), '#ff6a20', 3, 0.5, 0.4, 1.0);
      k.em(new THREE.BoxGeometry(0.2, 0.02, 0.01), '#ff6a20', 2, 0.5, 0.45, 1.0);
      /* toaletka z lustrem */ k.at(0.42, 0, 3, PI / 2, () => {
        k.sh(0, 0, 1.7, 0.7, 0.5);
        k.bx('drewno', 1.7, 0.04, 0.55, 0, 0.76, 0, { r: 0.015 });
        for (const e of [-1, 1]) {
          k.bx('drewno', 0.45, 0.6, 0.5, e * 0.6, 0.15, 0, { r: 0.015 });
          for (const y of [0.2, 0.48]) {
            k.bx('drewno', 0.38, 0.24, 0.02, e * 0.6, y, 0.25, { r: 0.008 });
            k.sp('mosiadz', 0.014, e * 0.6, y + 0.12, 0.27, { n: 8 });
          }
        }
        k.cy('lustro', 0.36, 0.36, 0.015, 0, 1.24, -0.18, { rx: PI / 2, n: 34 });
        k.to('drewno', 0.37, 0.025, 0, 1.24, -0.17, { n: 34 });
        for (let i = 0; i < 6; i++)
          k.bottle(-0.5 + i * 0.13, 0.8, rr(0.1), { h: 0.09 + R() * 0.07, r: 0.022, l: 0, c: pick(['#c08a5a', '#8a5a7a', '#c8c0a0']) });
        k.bx('plain', 0.2, 0.015, 0.08, 0.4, 0.8, 0.1, { c: '#c0a070', r: 0.005 });
      });
      k.tex('lustro', 'gladkie', { c: '#eef0f0', r: 0.04 }, 2, { metal: 1, env: 3, b: 0.05 });
      k.stool(1.15, 3, 0.46);
      armchair(k, 4.55, 1.5, -1.0);
      k.at(4.55, 0, 0.75, 0, () => {
        k.sh(0, 0, 0.3, 0.3, 0.5);
        k.la(
          'mosiadz',
          [
            [0, 0.04],
            [0.13, 0.03],
            [0.15, 0],
            [0, 0]
          ],
          0,
          0,
          0,
          { n: 20 }
        );
        k.cy('mosiadz', 0.012, 0.012, 1.4, 0, 0.02, 0, { n: 8 });
        k.la(
          'koc',
          [
            [0.24, 0],
            [0.13, 0.26]
          ],
          0,
          1.4,
          0,
          { n: 24, two: 1, c: '#e0b070' }
        );
        k.em(new THREE.CylinderGeometry(0.125, 0.23, 0.24, 20, 1, true), '#ff9a48', 0.55, 0, 1.525, 0);
      });
      k.rtable(3.5, 3.5, 0.46);
      k.sf(
        'posciel',
        40,
        4,
        (u, v) => {
          const a = u * 2 * PI,
            r = v < 0.55 ? (v / 0.55) * 0.47 : 0.48 + (v - 0.55) * 0.1 * (1 + sin(a * 9)),
            y = v < 0.55 ? 0.757 : 0.757 - (v - 0.55) * 0.6;
          return [3.5 + cos(a) * r, y, 3.5 + sin(a) * r];
        },
        { sz: [2.6, 1] }
      );
      k.chair(3.5, 4.3, PI);
      k.chair(2.65, 3.5, PI / 2);
      k.la(
        'biel',
        [
          [0, 0],
          [0.05, 0],
          [0.09, 0.06],
          [0.095, 0.1]
        ],
        3.4,
        0.762,
        3.4,
        { n: 18, two: 1 }
      );
      k.glass(3.7, 0.76, 3.6, { r: 0.035, h: 0.1, f: '#8a4a1c' });
      k.ash(3.5, 0.76, 3.75);
      wardrobe(k, 6.62, 5, -PI / 2, 1.8);
      radio(k, 6.6, 2.12, 5, -PI / 2, 0.6, 1);
      k.on('W', () => {
        k.frame(0.4, 0.52, PLAK.slub, 1.0, 1.75);
        k.frame(0.62, 0.44, PLAK.widok, 1.75, 2.15);
        k.switch_(5.4);
      });
      k.on('E', () => {
        k.frame(0.8, 0.55, PLAK.widok, 1.5, 1.95);
        k.sf('koc', 12, 6, (u, v) => [2.95 + u * 0.9, 2.3 - v * 1.1, 0.03 + 0.02 * sin(u * 9 + v * 4)], { sz: [0.9, 1.1] });
      });
      k.on('S', () => {
        k.poster(0.45, 0.62, PLAK.jazz, 3.6, 1.7);
        for (let i = 0; i < 3; i++)
          k.tu(
            'mosiadz',
            [
              [2.4 + i * 0.2, 1.75, 0.01],
              [2.4 + i * 0.2, 1.72, 0.07],
              [2.4 + i * 0.2, 1.78, 0.09]
            ],
            0.009
          );
        k.sf('firana', 16, 8, (u, v) => [2.6 + (u - 0.5) * 0.5 * (0.5 + v * 0.7), 1.76 - v * 1.15, 0.1 + sin(u * 15) * 0.035 * v], { sz: [0.6, 1.1] });
      });
      k.on('N', () => k.radiator(2.5, 1.2));
      k.lamp(3.5, 3.5, 2.3, { r: 0.2, k: 0.4, cone: 0, sc: '#a89a80' });
      k.corners(0.5, 0.6);
      k.dust(90, 8, 0, 7, 0, 6, 0.4, 0.03);
    }
  },
  {
    id: 'cela',
    n: 'Więzienie: sala widzeń i cela',
    x: 1350,
    z: 280,
    w: 10,
    d: 7,
    h: 3.4,
    look: [1, 3.4],
    out: [5.3, 4.9],
    mid: [4.9, 3.6],
    icon: 'W',
    lock: () => G.areszt,
    od: 8,
    do: 18,
    zam: 'Widzenia od ósmej do osiemnastej. Jest dużo ludzi, którzy by wyszli.',
    hub: () => {
      const [x, z] = W.nearFree(-762, -446, 0.5);
      return { x, z, nx: -1, nz: 0 };
    },
    m: [
      [1.7, 0.98, 0, 1],
      [2.7, 6.02, PI, 1],
      [4.62, 3.05, -PI / 2, 1],
      [5.2, 1.0, -0.6, 0]
    ],
    solid: [
      [1, 0, 4, 1, 2],
      [1, 6, 4, 7, 2],
      [3, 3, 4, 4, 1],
      [6, 0, 7, 7, 3],
      [0, 6, 1, 7, 1]
    ],
    npc: () =>
      G.areszt
        ? []
        : [
            [
              { coat: '#6a675c', pants: '#6a675c', hat: 'none', hair: '#3a3028', long: 0, notie: 1 },
              1.7,
              0.98,
              'Osadzony Rysiek',
              {
                yaw: 0,
                sit: 1,
                say: [
                  ['Kryształ czasu, panie. Siedzę za sześć gęsi. Siódma poszła na świadka.', 'Jak tu jest?'],
                  ['Pobudka o szóstej, zupa o dwunastej, żal przez całą dobę. Mur ma dwie strony i na obu pada.', 'Trzymaj się']
                ]
              }
            ],
            [C.KLAW, 8.2, 2.6, 'Klawisz Nogaj', { yaw: -PI / 2, fix: 1 }]
          ],
    light: d => ({
      key: { p: [3.6, 2.9, 3.5], t: [3.5, 0, 3.6], c: '#ffc684', i: 15, a: 1.05, n: 0.5, d: 12 },
      win: winL(d, [0.86, -0.5, 0.06], 1.1),
      cool: { p: [8.6, 3.1, 5.5], t: [5.5, 0, 3], c: '#86a8dc', i: 12, a: 0.9, n: 0.9, d: 12 },
      pt: { p: [8.6, 2.6, 1.6], c: '#ffb070', i: 5, d: 6 },
      hemi: ['#4e5e78', '#2c2620', 0.5],
      ex: 1.65,
      sat: 0.6
    }),
    build(k) {
      basic(k);
      k.tex('mur', 'tynk', { c: '#8b8674', d: '#5b3428', peel: 0.64, dirt: 0.5 }, 2.8);
      k.tex('olej', 'tynk', { c: '#46554a', d: '#86806c', peel: 0.66, r: 0.36, dirt: 0.5 }, 2.2);
      k.tex('podl', 'beton', { c: '#625c50', wet: 0.62 }, 3);
      k.tex('koc', 'tkanina', { c: '#5a5a52', pas: '#7a7a6a' }, 0.7);
      k.tex('kreda', 'gladkie', {}, 1);
      const O = { dado: 'olej', hd: 1.55 };
      k.wall('W', 'mur', [{ a: 2.9, b: 4.1, y0: 2.05, y1: 2.95, t: 'win', bars: 6, m: 'zelazo', ny: [0.5], sk: 0.16, sm: 'podl' }], O);
      k.wall('N', 'mur', [], O);
      k.wall('S', 'mur', [], O);
      k.wall(
        'E',
        'mur',
        [
          { a: 1, b: 2, y0: 0, y1: 2.1, t: 'door', iron: 1, m: 'rura' },
          { a: 4.5, b: 5.5, y0: 0, y1: 2.1, t: 'door', iron: 1, m: 'rura' }
        ],
        O
      );
      k.slab('podl', 'mur');
      for (const [z, ry] of [
        [0.5, 0],
        [6.5, PI]
      ])
        k.at(2.5, 0, z, ry, () => {
          k.sh(0, 0, 2.2, 0.9, 0.65);
          for (const x of [-1.05, 1.05]) for (const q of [-0.38, 0.38]) k.cy('rura', 0.024, 0.024, 1.75, x, 0, q, { n: 9 });
          for (const y of [0.36, 1.28]) {
            for (const q of [-0.38, 0.38])
              k.tu(
                'rura',
                [
                  [-1.05, y, q],
                  [1.05, y, q]
                ],
                0.02,
                { sg: 1 }
              );
            k.bx('juta', 2.02, 0.11, 0.78, 0, y, 0, { r: 0.04, g: 2, c: '#9a968a' });
            k.sf(
              'koc',
              18,
              8,
              (u, v) => {
                const q = v * 1.2 - 0.42;
                return [
                  -0.45 + u * 1.45,
                  y + 0.125 + 0.012 * sin(u * 14 + v * 8) - (q > 0.38 ? (q - 0.38) * 0.75 : 0),
                  min(q, 0.4) + (q > 0.38 ? 0.02 * sin(u * 11) : 0)
                ];
              },
              { sz: [1.4, 1.1] }
            );
            k.bx('juta', 0.38, 0.1, 0.6, -0.8, y + 0.1, 0, { r: 0.045, g: 2, c: '#d8d2c0' });
          }
          for (let i = 0; i < 3; i++)
            k.tu(
              'rura',
              [
                [1.07, 0.5 + i * 0.3, -0.3],
                [1.07, 0.5 + i * 0.3, 0.3]
              ],
              0.014,
              { sg: 1 }
            );
        });
      k.table(0.95, 0.85, 3.5, 3.5, 0, {
        m: 'skrz',
        f: () => {
          for (const [x, z] of [
            [-0.2, -0.15],
            [0.22, 0.16]
          ]) {
            k.la(
              'emalia',
              [
                [0, 0.004],
                [0.07, 0.004],
                [0.1, 0.035]
              ],
              x,
              0,
              z,
              { n: 18, two: 1, c: '#d8d4c8' }
            );
            k.la(
              'emalia',
              [
                [0.034, 0],
                [0.038, 0.075]
              ],
              x + 0.15,
              0,
              z - 0.05,
              { n: 12, two: 1, c: '#5a7a9a' }
            );
          }
          k.bx('plain', 0.14, 0.06, 0.09, 0.05, 0, -0.25, { r: 0.025, g: 2, c: '#6a4524' });
          for (let i = 0; i < 5; i++)
            k.bx('plain', 0.055, 0.002, 0.085, -0.1 + i * 0.05, 0.001 + i * 0.002, 0.22 + rr(0.05), { r: 0, ry: rr(0.5), c: i % 2 ? '#d8d0bc' : '#8a2a20' });
        }
      });
      k.stool(4.62, 3.05, 0.45);
      k.stool(2.5, 3.7, 0.45);
      k.stool(3.6, 4.6, 0.45);
      /* kibel za niskim murkiem i kran */ k.sh(0.5, 6.5, 0.6, 0.6, 0.7);
      k.la(
        'biel',
        [
          [0.11, 0],
          [0.12, 0.12],
          [0.2, 0.3],
          [0.215, 0.38],
          [0.17, 0.385],
          [0.12, 0.2],
          [0, 0.18]
        ],
        0.5,
        0,
        6.45,
        { n: 22 }
      );
      k.to('skrz', 0.19, 0.022, 0.5, 0.4, 6.45, { rx: PI / 2, n: 24 });
      k.bx('mur', 0.08, 1.1, 0.95, 0.98, 0, 6.52, { r: 0.02 });
      k.pipe(
        [
          [0.5, 0.3, 6.95],
          [0.5, 2.3, 6.95]
        ],
        0.03
      );
      k.bx('biel', 0.42, 0.3, 0.2, 0.5, 2.05, 6.88, { r: 0.03, g: 2 });
      k.la(
        'biel',
        [
          [0, 0],
          [0.12, 0.02],
          [0.2, 0.14],
          [0.22, 0.15]
        ],
        0.3,
        0.72,
        5.2,
        { n: 20, two: 1 }
      );
      k.tu(
        'mosiadz',
        [
          [0.02, 1.05, 5.2],
          [0.16, 1.06, 5.2],
          [0.18, 1.0, 5.2]
        ],
        0.014
      );
      /* krata z furtą */ for (let z = 0.1; z < 7; z += 0.125) k.cy('rura', 0.013, 0.013, 3.4, 6.5, 0, z, { n: 6, open: 1 });
      for (const y of [0.12, 1.1, 2.12, 3.25]) k.bx('rura', 0.025, 0.05, 7, 6.5, y, 3.5, { r: 0.004 });
      for (const z of [4.3, 5.35]) k.bx('rura', 0.06, 2.15, 0.06, 6.5, 0, z, { r: 0.006 });
      k.bx('rura', 0.09, 0.22, 0.16, 6.5, 0.98, 5.2, { r: 0.01 });
      k.cy('mosiadz', 0.02, 0.02, 0.1, 6.44, 1.05, 5.2, { rz: PI / 2, n: 10 });
      k.quad('D', [6.42, 0.007, 0], [6.42, 0.007, 7], [6.58, 0.007, 7], [6.58, 0.007, 0], 0.4, 0.4);
      k.on('N', () => {
        for (let j = 0; j < 7; j++)
          for (let i = 0; i < 5; i++)
            k.bx('plain', 0.008, 0.09, 0.002, 4.6 + j * 0.13 + i * 0.02, 1.65 + (j % 2) * 0.03, 0.002, { r: 0, rz: i === 4 ? 1.1 : rr(0.06), c: '#d8d2c0' });
        k.poster(0.62, 0.42, PLAK.zakaz, 8, 1.9, { rz: 0 });
      });
      k.table(1.1, 0.6, 9.3, 3.4, PI / 2, {
        f: () => {
          k.phone(0.25, 0, 0, 0);
          k.paper(-0.2, 0, 0.05, 0.2);
          k.la(
            'emalia',
            [
              [0.036, 0],
              [0.04, 0.08]
            ],
            -0.42,
            0,
            0,
            { two: 1 }
          );
        }
      });
      k.pipe(
        [
          [0.1, 3.2, 0.15],
          [9.9, 3.2, 0.15]
        ],
        0.05
      );
      k.pipe(
        [
          [0.12, 3.2, 0.2],
          [0.12, 3.2, 6.9]
        ],
        0.035
      );
      k.lamp(3.6, 3.5, 2.86, { r: 0.2, cr: 1.9, ck: 0.1 });
      k.lamp(8.6, 1.6, 2.7, { r: 0.2, cone: 0, k: 5 });
      k.corners(0.55, 0.7);
      k.dust(100, 3, 0, 10, 0, 7, 0.5, 0.02);
    }
  },
  {
    id: 'kosciol',
    n: 'Kościół św. Karola',
    big: 1,
    icon: '†',
    x: 1350,
    z: 340,
    w: 16,
    d: 34,
    h: 12.5,
    look: [8, 4],
    out: [8, 32.6],
    mid: [8, 29],
    hubs: [
      [() => (W.places.karol || W.places.boromeusz || W.places.kosciol || W.buildings.find(b => b.k === 'karol') || 0).door, 'Kościół św. Karola'],
      [() => W.places.wawrzyniec.door, 'Kościół św. Wawrzyńca (ewangelicki)']
    ],
    solid: [
      [5, 0, 11, 4, 2],
      [4, 10, 7, 26, 1],
      [9, 10, 12, 26, 1],
      ...[6, 12, 18, 24, 30].flatMap(z => [
        [3, z, 4, z + 1, 12],
        [12, z, 13, z + 1, 12]
      ]),
      [0, 20, 1, 23, 3]
    ],
    npc: v => [
      [
        { coat: '#141416', pants: '#141416', hat: 'none', hair: v ? '#8a8478' : '#55504a', long: 1, tie: v ? undefined : '#e8e4da', age: 0.5 },
        8.9,
        5.4,
        v ? 'Pastor Heyer' : 'Ksiądz Walenty',
        {
          yaw: PI * 0.9,
          say: v
            ? [
                ['Zbór mały, organy stare, dach przecieka. Pan Bóg też ma swoje oszczędności.', 'Od dawna tu stoją?'],
                ['Wieża pamięta więcej niż akta w ratuszu. I mniej zmyśla.', 'Dziękuję']
              ]
            : [
                ['Ławki trzeba by przenieść, a mnie strzyka w krzyżu. Silnych ludzi widuję głównie na pogrzebach.', 'Może pomogę'],
                ['Ludzie patrzą, kto pomaga. I patrzą też, kto tylko patrzy. Proszę zostać, ile trzeba.', 'Zostanę chwilę']
              ]
        }
      ],
      [
        { woman: 1, coat: '#3c3a40', hat: 'chusta', scarf: '#5a4a40', age: 0.8 },
        6.4,
        18.55,
        'Pani Rozalia',
        {
          yaw: PI,
          sit: 1,
          say: [
            ['Zdrowaś... a pan się przeżegnał, jak wchodził? No. Pytam, bo wszystko widzę.', 'Wszystko?'],
            ['Kto z kim, kto kiedy i kto u spowiedzi za krótko. Ale nie powiem. Chyba że pan zapyta ładnie.', 'Zapytam']
          ]
        }
      ]
    ],
    light: d => ({
      key: { p: [8, 9.5, 8], t: [8, 0.5, 3], c: '#ffbe78', i: 85, a: 0.62, n: 0.8, d: 26, dc: 1.3 },
      win: winL(d, [0.72, -0.62, -0.18], 1.3),
      cool: { p: [8, 10.5, 30], t: [8, 0, 17], c: noc(d, '#7090d0', '#c8d2dc'), i: 60, a: 0.75, n: 1, d: 34, dc: 1.2 },
      pt: { p: [4.6, 1.5, 7.9], c: '#ff9a40', i: 7, d: 8, fl: 1 },
      hemi: ['#5a6a8a', '#3a2c20', 0.55],
      ex: 1.6,
      sat: 0.84,
      pool: [[8, 4, 6, 0.6]]
    }),
    build(k) {
      basic(k);
      k.tex('mur', 'tynk', { c: '#a39a84', d: '#7a4a38', peel: 0.77, dirt: 0.4 }, 4);
      k.tex('kam', 'kamien', { c: '#8a8272' }, 2.4);
      k.tex('podl', 'kafle', { c: '#8a8270', d: '#4a4640', n: 6, r: 0.3 }, 2.8, { env: 1 });
      k.tex('zloto', 'gladkie', { c: '#c8963c', r: 0.28 }, 1, { metal: 0.95, env: 1.4 });
      k.tex('lawa', 'drewno', { c: '#40260f' }, 1.2);
      k.tex('obrus', 'tkanina', { c: '#d8d2c2' }, 0.3, { b: 0.5 });
      k.tex('chodnik', 'tkanina', { c: '#6a1c1a' }, 0.5);
      k.tex('cyna', 'gladkie', { c: '#b0aea4', r: 0.3 }, 1, { metal: 0.95, env: 1.2 });
      const arch = (w, h, r = w * 0.9) => {
        const p = new THREE.Path(),
          y = h - sqrt(r * r - (r - w / 2) ** 2);
        p.moveTo(-w / 2, 0);
        p.lineTo(w / 2, 0);
        p.lineTo(w / 2, y);
        const n = 8,
          f = Math.asin(min(1, (h - y) / r));
        for (let i = 1; i <= n; i++) p.lineTo(w / 2 - r + cos((f * i) / n) * r, y + sin((f * i) / n) * r);
        for (let i = n - 1; i >= 0; i--) p.lineTo(-w / 2 + r - cos((f * i) / n) * r, y + sin((f * i) / n) * r);
        return p;
      };
      const wall = (s, H) =>
        k.on(s, () => {
          const l = k.wl(s),
            S = new THREE.Shape([new V2(-0.6, 0), new V2(l + 0.6, 0), new V2(l + 0.6, 12.6), new V2(-0.6, 12.6)]);
          for (const [x, y, w, h] of H)
            S.holes.push(
              new THREE.Path(
                arch(w, h)
                  .getPoints()
                  .map(q => new V2(q.x + x, q.y + y))
              )
            );
          k.add('mur', new THREE.ExtrudeGeometry(S, { depth: 0.6, bevelEnabled: false }), 0, 0, -0.6, { j: 0 });
          for (const [x, y, w, h] of H) {
            const p = arch(w, h).getPoints(),
              g = new THREE.ShapeGeometry(new THREE.Shape(p)),
              P = g.attributes.position,
              U = g.attributes.uv;
            for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / w + 0.5, P.getY(i) / h);
            k.pic(w, h, witraz(k.day), x, y, -0.3, { e: 1, px: 85, geo: g, c: new THREE.Color(1, 1, 1).multiplyScalar(k.day > 0.5 ? 2.2 : 0.85) });
            k.tu(
              'kam',
              p.map(q => [q.x + x, q.y + y, 0.02]),
              0.07,
              { cl: 1, te: 0.01, sg: 60, n: 6 }
            );
            for (const e of [-1, 0, 1]) k.bx('kam', 0.05, h * (e ? 0.72 : 0.97), 0.08, x + e * w * 0.25, y, -0.26, { r: 0.015 });
            k.bx('kam', w + 0.4, 0.12, 0.35, x, y - 0.12, 0.02, { r: 0.03 });
          }
        });
      const Z = [3.5, 9.5, 15.5, 21.5, 27.5];
      wall(
        'E',
        Z.map(z => [z, 3, 1.7, 6.4])
      );
      wall(
        'W',
        Z.map(z => [34 - z, 3, 1.7, 6.4])
      );
      wall('N', [
        [5, 3.4, 1.3, 6.4],
        [11, 3.4, 1.3, 6.4]
      ]);
      wall('S', []);
      k.slab('podl', null);
      k.bx('kam', 17.2, 0.2, 35, 8, 12.55, 17, { r: 0 });
      /* sklepienia krzyżowe i żebra */ const X = [0, 3.5, 12.5, 16],
        ZZ = [0, 6.5, 12.5, 18.5, 24.5, 30.5, 34],
        T = [9.4, 12.2, 9.4],
        pt = u => {
          const a = abs(u * 2 - 1);
          return sqrt(max(0, 1 - a * a * 0.96)) * (1 - 0.12 * (1 - a)) + 0.12 * (1 - a);
        };
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 3; i++) {
          const x0 = X[i],
            x1 = X[i + 1],
            z0 = ZZ[j],
            z1 = ZZ[j + 1],
            s = 6.6,
            H = T[i] - s,
            y = (u, v) => s + H * max(pt(u), pt(v));
          k.sf('mur', 14, 14, (u, v) => [mix(x0, x1, u), y(u, v), mix(z0, z1, v)], { sz: [x1 - x0, z1 - z0] });
          for (const f of [t => [t, t], t => [t, 1 - t]])
            k.tu(
              'kam',
              Array.from({ length: 13 }, (_, q) => {
                const [u, v] = f(q / 12);
                return [mix(x0, x1, u), y(u, v) - 0.03, mix(z0, z1, v)];
              }),
              0.07,
              { sg: 24, n: 6 }
            );
          if (j)
            k.tu(
              'kam',
              Array.from({ length: 11 }, (_, q) => [mix(x0, x1, q / 10), s + H * pt(q / 10) - 0.04, z0]),
              0.12,
              { sg: 22, n: 6 }
            );
          if (i === 1) k.sp('zloto', 0.12, (x0 + x1) / 2, s + H - 0.05, (z0 + z1) / 2, { n: 10 });
        }
      for (const z of ZZ.slice(1, 6))
        for (const x of [3.5, 12.5]) {
          k.sh(x, z, 0.9, 0.9, 0.6);
          k.la(
            'kam',
            [
              [0.5, 0],
              [0.5, 0.2],
              [0.4, 0.32],
              [0.36, 0.4],
              [0.36, 6.1],
              [0.42, 6.2],
              [0.4, 6.35],
              [0.52, 6.6],
              [0.52, 6.75],
              [0, 6.75]
            ],
            x,
            0,
            z,
            { n: 16 }
          );
          for (const [a, b] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ])
            k.cy('kam', 0.09, 0.09, 6.2, x + a * 0.36, 0.3, z + b * 0.36, { n: 8 });
        }
      /* ławki */ for (let z = 10.6; z < 26; z += 1.12)
        for (const x of [5.5, 10.5]) {
          k.bx('lawa', 2.8, 0.045, 0.4, x, 0.43, z, { r: 0.012 });
          k.bx('lawa', 2.8, 0.5, 0.035, x, 0.46, z + 0.22, { r: 0.01, rx: 0.08 });
          k.bx('lawa', 2.84, 0.04, 0.13, x, 0.95, z + 0.27, { r: 0.015 });
          for (const e of [-1, 1]) k.bx('lawa', 0.06, 0.98, 0.56, x + e * 1.42, 0, z + 0.06, { r: 0.02 });
          k.bx('lawa', 2.8, 0.04, 0.16, x, 0.16, z + 0.52, { r: 0.01 });
          k.sh(x, z + 0.1, 2.8, 0.5, 0.5, 0.15);
        }
      k.sf('chodnik', 1, 1, (u, v) => [7.4 + u * 1.2, 0.012, 4.6 + v * 27.4], { sz: [1.2, 27], j: 0 });
      /* ołtarz */ for (let i = 0; i < 3; i++) k.bx('kam', 5.9 - i * 0.5, 0.16, 3.8 - i * 0.45, 8, i * 0.16, 1.95 - i * 0.22, { r: 0.02 });
      k.bx('kam', 2.8, 1.0, 0.9, 8, 0.48, 2.0, { r: 0.03 });
      k.bx('obrus', 2.95, 0.02, 0.98, 8, 1.48, 2.0, { r: 0.008 });
      k.sf('obrus', 40, 3, (u, v) => [6.55 + u * 2.9, 1.49 - v * (0.34 + 0.03 * sin(u * 60)), 2.5 + 0.012 * sin(u * 40)], { sz: [2.9, 0.4] });
      k.bx('lawa', 4.6, 1.5, 0.5, 8, 0.48, 0.75, { r: 0.03 });
      const pan = (x, w, h, f) => {
        const p = arch(w, h).getPoints();
        k.tu(
          'zloto',
          p.map(q => [q.x + x, q.y + 2.0, 0.92]),
          0.06,
          { cl: 1, te: 0.01, sg: 50, n: 6 }
        );
        const g = new THREE.ShapeGeometry(new THREE.Shape(p)),
          U = g.attributes.uv,
          P = g.attributes.position;
        for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / w + 0.5, P.getY(i) / h);
        k.pic(w, h, f, x, 2.0, 0.9, { px: 130, geo: g });
        k.bx('lawa', w + 0.1, h * 0.97, 0.1, x, 2.0, 0.82, { r: 0.02 });
        for (const e of [-1, 1]) {
          k.cy('zloto', 0.05, 0.05, h * 0.8, x + e * (w / 2 + 0.06), 2, 0.95, { n: 10 });
          k.cy('zloto', 0.08, 0, 0.7, x + e * (w / 2 + 0.06), 2 + h * 0.8, 0.95, { n: 8 });
        }
        k.cy('zloto', 0.09, 0, 0.9, x, 2 + h, 0.9, { n: 8 });
        k.sp('zloto', 0.07, x, 2.92 + h, 0.9, { n: 8 });
      };
      pan(8, 1.7, 3.6, swiety('#7a1c1c', '#c89a3c'));
      pan(6.55, 0.95, 2.5, swiety('#24405a', '#b08a3a'));
      pan(9.45, 0.95, 2.5, swiety('#2c4a34', '#b08a3a'));
      const sw = (x, y, z, h = 0.3, on = 1) => {
        k.la(
          'zloto',
          [
            [0.07, 0],
            [0.06, 0.02],
            [0.018, 0.05],
            [0.02, 0.14],
            [0.045, 0.17],
            [0, 0.17]
          ],
          x,
          y,
          z,
          { n: 10 }
        );
        k.cy('plain', 0.016, 0.016, h, x, y + 0.17, z, { n: 8, c: '#e8dcb8' });
        if (on) k.em(new THREE.SphereGeometry(0.018, 8, 6).scale(1, 2.2, 1), '#ffc060', 9, x, y + 0.205 + h, z);
      };
      for (const x of [6.9, 7.25, 7.6, 8.4, 8.75, 9.1]) sw(x, 1.5, 1.85, 0.2 + abs(x - 8) * 0.22);
      k.bx('zloto', 0.035, 0.62, 0.035, 8, 1.52, 1.9, { r: 0.008 });
      k.bx('zloto', 0.3, 0.035, 0.035, 8, 1.92, 1.9, { r: 0.008 });
      k.la(
        'zloto',
        [
          [0.12, 0],
          [0.03, 0.05],
          [0.03, 0.1]
        ],
        8,
        1.49,
        1.9,
        { n: 12 }
      );
      k.at(4.6, 0, 7.9, 0, () => {
        k.sh(0, 0, 0.9, 0.5, 0.5);
        k.bx('zelazo', 0.9, 0.03, 0.4, 0, 0.85, 0);
        for (const e of [-1, 1]) k.cy('zelazo', 0.02, 0.03, 0.85, e * 0.38, 0, 0, { n: 8 });
        for (let i = 0; i < 14; i++) sw(-0.36 + (i % 7) * 0.12, 0.86 - 0.13, -0.1 + ((i / 7) | 0) * 0.2, 0.1 + R() * 0.14, R() < 0.75);
      });
      /* ambona, konfesjonał, chór z organami */ k.at(12.4, 0, 8.6, 0, () => {
        k.la(
          'lawa',
          [
            [0.1, 0],
            [0.14, 1.1],
            [0.62, 1.7],
            [0.66, 1.75],
            [0.62, 1.8],
            [0.62, 2.65],
            [0.68, 2.7],
            [0.68, 2.78],
            [0.55, 2.78],
            [0.55, 1.8],
            [0, 1.8]
          ],
          0,
          0,
          0,
          { n: 8 }
        );
        k.la(
          'lawa',
          [
            [0, 4.6],
            [0.2, 4.2],
            [0.75, 4.05],
            [0.8, 3.95],
            [0, 3.95]
          ],
          0,
          0,
          0,
          { n: 8 }
        );
      });
      k.sh(12.4, 8.6, 0.6, 0.6, 0.4);
      k.on('W', () => {
        const x = 12.5;
        k.sh(x, 0.5, 2.6, 0.9, 0.6);
        k.bx('lawa', 2.6, 0.15, 0.95, x, 0, 0.5, { r: 0.02 });
        k.bx('lawa', 0.9, 2.3, 0.9, x, 0.15, 0.5, { r: 0.03 });
        for (const e of [-1, 1]) {
          k.bx('lawa', 0.06, 2.0, 0.85, x + e * 1.25, 0.15, 0.48, { r: 0.02 });
          k.bx('lawa', 0.85, 0.1, 0.9, x + e * 0.85, 2.1, 0.48, { r: 0.02 });
          k.bx('lawa', 0.7, 0.12, 0.3, x + e * 0.85, 0.3, 0.5, { r: 0.02 });
        }
        k.bx('lawa', 2.75, 0.16, 1.05, x, 2.45, 0.5, { r: 0.04, g: 2 });
        k.curtain('chodnik', x, 2.2, 0.5, 0.7, 0.98);
      });
      k.bx('lawa', 15.8, 0.3, 3.4, 8, 5.2, 32.4, { r: 0.03 });
      k.bx('lawa', 15.8, 0.08, 0.12, 8, 6.3, 30.75, { r: 0.02 });
      for (let x = 0.5; x < 15.8; x += 0.3)
        k.la(
          'lawa',
          [
            [0.03, 0],
            [0.05, 0.2],
            [0.025, 0.5],
            [0.04, 0.8]
          ],
          x,
          5.5,
          30.75,
          { n: 6 }
        );
      for (const x of [4.8, 11.2]) k.cy('lawa', 0.13, 0.13, 5.2, x, 0, 31.1, { n: 12 });
      k.bx('lawa', 6.4, 2.1, 1.1, 8, 5.5, 33.2, { r: 0.04 });
      for (let i = 0; i < 37; i++) {
        const q = (i - 18) / 18,
          h = 1.6 + 1.9 * (1 - abs(sin(q * 4.7))) + (1 - abs(q)) * 0.8;
        k.cy('cyna', 0.055, 0.055, h, 8 + q * 3.05, 7.6, 32.8, { n: 9 });
        k.cy('cyna', 0.02, 0.055, 0.18, 8 + q * 3.05, 7.42, 32.8, { n: 9 });
      }
      k.on('S', () => {
        k.door({ a: 6.9, b: 9.1, y0: 0, y1: 3.2, iron: 1, m: 'lawa' });
      });
      k.la(
        'kam',
        [
          [0.32, 0],
          [0.3, 0.1],
          [0.14, 0.25],
          [0.14, 0.7],
          [0.36, 0.9],
          [0.4, 1.0],
          [0.34, 1.0],
          [0.28, 0.9],
          [0, 0.88]
        ],
        10.4,
        0,
        31.5,
        { n: 16 }
      );
      k.sh(10.4, 31.5, 0.6, 0.6, 0.5);
      /* żyrandol i kolorowe plamy na posadzce */ k.tu(
        'czarne',
        [
          [8, 12, 14],
          [8, 6.6, 14]
        ],
        0.015
      );
      k.to('mosiadz', 1.1, 0.03, 8, 5.6, 14, { rx: PI / 2, n: 40 });
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6;
        sw(8 + cos(a) * 1.1, 5.55, 14 + sin(a) * 1.1, 0.12, 1);
        if (i % 3 === 0)
          k.tu(
            'mosiadz',
            [
              [8 + cos(a) * 1.1, 5.6, 14 + sin(a) * 1.1],
              [8, 6.6, 14]
            ],
            0.008
          );
      }
      for (const z of Z)
        for (let i = 0; i < 5; i++) {
          const c = new THREE.Color(['#c0301c', '#2a50c0', '#d8a030', '#2a8a50', '#8a30a0'][i]).multiplyScalar(k.day > 0.5 ? 0.22 : 0.035),
            x = 4.3 + i * 0.55;
          k.quad(
            'V',
            [x, 0.02, z - 1.9],
            [x + 0.6, 0.02, z - 1.75],
            [x + 0.6, 0.02, z - 0.5],
            [x, 0.02, z - 0.65],
            [c.r, c.g, c.b],
            [c.r * 0.3, c.g * 0.3, c.b * 0.3]
          );
        }
      k.on('W', () => Z.forEach(z => k.shaft(34 - z, 4, 1.5, 4.4, { sk: 0.035 })));
      k.on('E', () => {
        for (let i = 0; i < 4; i++) k.frame(0.7, 0.9, swiety(['#5a2a20', '#2a3a50', '#3a4a2a', '#4a2a4a'][i], '#a8884a'), 6.5 + i * 6, 2.0, { t: 0 });
      });
      k.dust(260, 14, 1, 15, 2, 32, 0.6, 0.03);
    }
  },
  {
    id: 'szewc',
    n: 'Szewc Kopytko',
    x: 1420,
    z: 220,
    w: 8,
    d: 7,
    h: 3,
    look: [4, 1.5],
    out: [1.5, 6.1],
    hub: () => door_('szewc', 390, 105),
    od: 8,
    do: 18,
    zam: 'Zakład zamknięty. Rzemiosło też śpi.',
    ...ZAK('szewc')
  },
  {
    id: 'krawcowa',
    n: 'Krawcowa Pelagia',
    x: 1420,
    z: 280,
    w: 8,
    d: 7,
    h: 3,
    look: [4, 1.5],
    out: [1.5, 6.1],
    hub: () => door_('krawiec', 350, 60),
    od: 8,
    do: 18,
    zam: 'Zakład zamknięty. Rzemiosło też śpi.',
    ...ZAK('krawcowa')
  },
  {
    id: 'fryzjer',
    n: 'Fryzjer Brzytwa',
    x: 1420,
    z: 340,
    w: 8,
    d: 7,
    h: 3,
    look: [4, 1.5],
    out: [1.5, 6.1],
    hub: () => door_('fryzjer', 520, 95),
    od: 8,
    do: 18,
    zam: 'Zakład zamknięty. Rzemiosło też śpi.',
    ...ZAK('fryzjer')
  },
  {
    id: 'rada',
    n: 'Sala rady',
    x: 1420,
    z: 100,
    w: 16,
    d: 11,
    h: 4.6,
    look: [8, 2],
    out: [2, 10],
    hub: () => W.places.ratusz.door,
    od: 8,
    do: 21,
    zam: 'Ratusz śpi. Uchwały dojrzewają w ciemności.',
    solid: [
      [5, 1, 11, 2, 1],
      [3, 4, 4, 8, 1],
      [12, 4, 13, 8, 1],
      [4, 8, 7, 9, 1],
      [9, 8, 12, 9, 1],
      [15, 0, 16, 2, 2]
    ],
    npc: () => [
      [
        { coat: '#33363c', long: 0, hat: 'none', hair: '#55504a', must: 1, fat: 1.15 },
        8,
        2.5,
        'Prezydium rady',
        { yaw: 0, fix: 1, fn: old_('Ratusz: rada miejska') }
      ],
      [
        { woman: 1, coat: '#3c4a48', hat: 'none', hair: '#4a3420', age: 0.3 },
        13.7,
        6,
        'Protokolantka Wanda',
        {
          yaw: -PI / 2,
          say: [
            ['Protokół piszę po sesji. Czasem przed, wtedy wychodzi składniej.', 'Kto tu naprawdę decyduje?'],
            ['Ten, kto zostaje na końcu i gasi światło. Czyli ja albo woźny.', 'Zapamiętam']
          ]
        }
      ]
    ],
    light: d => ({
      key: { p: [8, 3.1, 5.4], t: [8, 0, 4.6], c: '#ffbf78', i: 24, a: 1.2, n: 0.6, d: 16 },
      win: winL(d, [0.78, -0.6, 0.12], 1.1),
      cool: { p: [1, 4, 1], t: [8, 0, 8], c: noc(d, '#7090d0', '#c0ccd8'), i: 20, a: 0.9, n: 1, d: 18 },
      pt: { p: [8, 1.7, 1.3], c: '#ffa858', i: 5, d: 6 },
      hemi: ['#56607a', '#3a2618', 0.5],
      ex: 1.6,
      sat: 0.8
    }),
    build(k) {
      basic(k);
      k.tex('sciana', 'tynk', { c: '#8a7f62', peel: 0.85, dirt: 0.25 }, 3.4);
      k.tex('boaz', 'drewno', { c: '#4a2a14', r: 0.28 }, 1.3, { env: 1 });
      k.tex('podl', 'jodla', { c: '#74492a', r: 0.25 }, 2.2, { env: 1.1 });
      k.tex('sukno', 'tkanina', { c: '#6e1c18' }, 0.4);
      k.tex('zaslona', 'tkanina', { c: '#6a5a34' }, 0.4);
      k.tex('obicie', 'tkanina', { c: '#3c4a3a' }, 0.4);
      const O = { dado: 'boaz', hd: 1.5, base: 'boaz', line: '#2a160a' },
        w = { t: 'win', y0: 0.95, y1: 3.6, nx: 3, ny: [0.35, 0.7], cur: 'zaslona', cl: 0.05, cw: 0.7, sk: 0.06 };
      k.wall(
        'W',
        'sciana',
        [2.6, 5.5, 8.4].map(a => ({ ...w, a: a - 0.8, b: a + 0.8 })),
        O
      );
      k.wall('N', 'sciana', [], O);
      k.wall('E', 'sciana', [{ a: 4.4, b: 5.6, y0: 0, y1: 2.4, t: 'door', m: 'boaz' }], O);
      k.wall('S', 'sciana', [{ a: 13.2, b: 14.8, y0: 0, y1: 2.6, t: 'door', m: 'boaz' }], O);
      k.slab('podl', 'sciana');
      for (const s of 'NESW')
        k.on(s, () => {
          const l = k.wl(s);
          k.bx('biel', l, 0.2, 0.16, l / 2, 4.38, 0.08, { r: 0.05, g: 2 });
          for (let x = 0.8; x < l; x += 1.6) k.bx('boaz', 0.07, 1.4, 0.03, x, 0.1, 0.015, { r: 0.01 });
        });
      k.la(
        'biel',
        [
          [0, 0.1],
          [0.5, 0.08],
          [0.7, 0],
          [0.72, 0.1]
        ],
        8,
        4.48,
        5.4,
        { n: 30 }
      );
      const st = (x, z, w, ry) => {
        k.sh(x, z, ry ? 1 : w, ry ? w : 1, 0.6);
        k.at(x, 0, z, ry, () => {
          k.bx('boaz', w, 0.7, 0.75, 0, 0, 0, { r: 0.015 });
          for (let i = 0; i < round(w / 0.8); i++) k.bx('boaz', 0.62, 0.48, 0.02, -w / 2 + ((i + 0.5) * w) / round(w / 0.8), 0.12, 0.385, { r: 0.012 });
          k.bx('sukno', w + 0.06, 0.05, 0.86, 0, 0.73, 0, { r: 0.015 });
          k.bx('boaz', w + 0.1, 0.04, 0.92, 0, 0.7, 0, { r: 0.012 });
          for (let i = 0; i < round(w); i++) {
            const X = -w / 2 + 0.5 + i;
            k.paper(X, 0.785, 0.1, rr(0.2));
            if (i % 2) k.glass(X + 0.3, 0.785, 0, {});
            else k.stack(X + 0.25, 0.785, -0.1, (2 + R() * 3) | 0);
          }
        });
      };
      k.bx('podl', 8, 0.02, 3.2, 8, 0, 1.6, { r: 0 });
      st(8, 1.5, 6, 0);
      st(3.5, 6, 4, PI / 2);
      st(12.5, 6, 4, -PI / 2);
      for (const [a, z, r] of [
        [5.5, 8.5, PI],
        [10.5, 8.5, PI]
      ])
        st(a, z, 3, r);
      for (let i = 0; i < 4; i++) {
        k.chair(2.6, 4.6 + i * 0.95, PI / 2, { s: 'obicie' });
        k.chair(13.4, 4.6 + i * 0.95, -PI / 2, { s: 'obicie' });
      }
      for (const x of [4.6, 5.5, 6.4, 9.6, 10.5, 11.4]) k.chair(x, 9.4, PI, { s: 'obicie' });
      for (const x of [5.8, 6.9, 9.1, 10.2]) k.chair(x, 0.75, 0, { s: 'obicie' });
      k.bulbLamp(6.4, 0.78, 1.45, 0.3, { m: 'emalia', sc: '#7aa080', k: 5 });
      k.la(
        'szklo',
        [
          [0, 0],
          [0.06, 0],
          [0.09, 0.1],
          [0.05, 0.2],
          [0.04, 0.27]
        ],
        8.6,
        0.78,
        1.4,
        { n: 14, c: '#a8b4b8' }
      );
      k.la(
        'mosiadz',
        [
          [0.05, 0],
          [0.045, 0.05],
          [0.01, 0.07],
          [0.01, 0.14],
          [0.025, 0.16],
          [0, 0.17]
        ],
        7.7,
        0.78,
        1.6,
        { n: 14 }
      );
      k.on('N', () => {
        k.frame(1.1, 1.1, PLAK.godlo, 8, 3.1, { f: 0.07, t: 0, px: 300 });
        for (const e of [-1, 1])
          k.sf('sukno', 20, 8, (u, v) => [8 + e * 1.7 + (u - 0.5) * 0.9, 4.0 - v * 2.3, 0.1 + 0.05 * sin(u * 16)], {
            sz: [1.1, 2.3],
            c: e < 0 ? '#ffffff' : '#ff8070'
          });
        clock(k, 3.4, 3.0, 0.26);
        k.frame(1.5, 1.1, PLAK.mapa, 12.6, 2.7, { px: 180, t: 0 });
      });
      k.on('E', () => {
        k.frame(1.2, 0.8, PLAK.widok, 7.6, 2.6);
        k.switch_(6);
      });
      k.at(15.5, 0, 1, -PI / 2, () => cabinet(k, 0, 0, 1.9));
      k.on('S', () => {
        for (let i = 0; i < 6; i++) k.chair(4 + i * 0.7, 0.45, 0, { s: 'obicie' });
        k.poster(
          2.6,
          0.42,
          (g, w, h) => {
            g.fillStyle = '#8a1c16';
            g.fillRect(0, 0, w, h);
            txt(g, 'PORZĄDEK OBRAD PORZĄDKIEM MIASTA', w / 2, h / 2, 0.17, '#e8dcc0');
          },
          7,
          3.3,
          { rz: 0, px: 300 }
        );
      });
      /* żyrandol */ k.cy('mosiadz', 0.025, 0.025, 1.4, 8, 3.2, 5.4, { n: 8 });
      k.to('mosiadz', 0.6, 0.022, 8, 3.25, 5.4, { rx: PI / 2, n: 30 });
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4,
          x = 8 + cos(a) * 0.6,
          z = 5.4 + sin(a) * 0.6;
        k.tu(
          'mosiadz',
          [
            [8, 3.5, 5.4],
            [8 + cos(a) * 0.35, 3.22, 5.4 + sin(a) * 0.35],
            [x, 3.25, z]
          ],
          0.01
        );
        k.la(
          'biel',
          [
            [0.05, 0.16],
            [0.09, 0.1],
            [0.04, 0]
          ],
          x,
          3.28,
          z,
          { n: 12, two: 1 }
        );
        k.em(new THREE.SphereGeometry(0.045, 10, 8), '#ffbe78', 6, x, 3.4, z);
      }
      k.corners(0.45, 0.9);
      k.dust(160, 6, 0, 16, 0, 11, 0.5, 0.03);
    }
  },
  {
    id: 'przesluchania',
    n: 'Komenda: pokój przesłuchań',
    x: 1420,
    z: 160,
    w: 8,
    d: 7,
    h: 3,
    look: [4, 3],
    out: [1.5, 6.1],
    hub: () => W.places.komenda.door,
    m: [[4, 4.55, PI, 1]],
    solid: [
      [3, 3, 5, 4, 1],
      [7, 1, 8, 4, 2],
      [0, 1, 1, 3, 1]
    ],
    npc: () => [
      [
        { coat: '#46525c', pants: '#2b333b', hat: 'none', hair: '#3a3028', long: 0, must: 1 },
        4,
        2.45,
        'Sierżant Pietrzyk',
        {
          yaw: 0,
          sit: 1,
          say: [
            ['Siada pan sam czy mam poprosić? Krzesło jest przykręcone. Do sumienia.', 'Ja tylko z wizytą'],
            ['Wizyta, znaczy zeznanie bez protokołu. Lampa zostaje, bo inaczej nie widzę, jak pan kłamie.', 'Miłej nocy'],
            ['Kto pyta, ten nie błądzi. Kto nie odpowiada, ten nocuje.', 'Pójdę już']
          ]
        }
      ]
    ],
    light: d => ({
      key: { p: [4, 1.72, 3.5], t: [4, 0, 3.8], c: '#ffd09a', i: 14, a: 1.12, n: 0.4, d: 11 },
      win: winL(d, [0.82, -0.52, 0.16], 1.2),
      cool: { p: [7.5, 2.8, 6.4], t: [3, 0.6, 2.6], c: '#7fa0d8', i: 9, a: 0.9, n: 1, d: 11 },
      pt: null,
      hemi: ['#46546c', '#2a241e', 0.42],
      ex: 1.65,
      sat: 0.62
    }),
    build(k) {
      basic(k);
      k.tex('mur', 'tynk', { c: '#847f6e', d: '#5a5448', peel: 0.7, dirt: 0.5 }, 2.8);
      k.tex('olej', 'tynk', { c: '#3f4f4c', d: '#7a7664', peel: 0.74, r: 0.34 }, 2.2);
      k.tex('podl', 'kafle', { c: '#7e7868', d: '#3a3936', n: 8, r: 0.3 }, 2, { env: 1 });
      k.tex('lustro', 'gladkie', { c: '#eef0f0', r: 0.05 }, 2, { metal: 1, env: 3, b: 0.05 });
      k.tex('stal', 'blacha', { c: '#56605a', r: 0.4, rust: 0.78 }, 1.4, { metal: 0.3 });
      const O = { dado: 'olej', hd: 1.5, base: 'drewno' };
      k.wall('W', 'mur', [{ a: 3.4, b: 5, y0: 1, y1: 2.45, t: 'win', nx: 2, sk: 0.1, bars: 4 }], O);
      k.wall('N', 'mur', [], O);
      k.wall('E', 'mur', [], O);
      k.wall('S', 'mur', [{ a: 6, b: 7, y0: 0, y1: 2.05, t: 'door' }], O);
      k.slab('podl', 'mur');
      k.on('W', () => {
        for (let i = 0; i < 17; i++) k.bx('biel', 1.62, 0.006, 0.06, 4.2, 1.06 + i * 0.083, 0.05, { r: 0, rx: 0.5 });
        for (const e of [-0.6, 0.6])
          k.tu(
            'sznur',
            [
              [4.2 + e, 1.0, 0.05],
              [4.2 + e, 2.5, 0.05]
            ],
            0.004,
            { n: 4, sg: 1 }
          );
        k.radiator(4.2, 1.2);
        k.table(1.8, 0.7, 5, 0.45, 0, {
          f: () => {
            k.typer(-0.3, 0, 0, 0);
            k.stack(0.55, 0, 0, 6);
            k.phone(0.2, 0, -0.05, 0.2);
          }
        });
      });
      k.on('N', () => {
        k.bx('drewno', 2.7, 1.3, 0.05, 4, 1.0, 0.02, { r: 0.015 });
        k.bx('lustro', 2.5, 1.1, 0.02, 4, 1.1, 0.045, { r: 0 });
        clock(k, 6.4, 2.3);
        k.frame(0.5, 0.5, PLAK.godlo, 1.3, 2.2, { px: 300 });
      });
      k.table(1.7, 0.85, 4, 3.5, 0, {
        m: 'stal',
        f: () => {
          k.ash(0.35, 0, 0.1);
          k.stack(-0.45, 0, -0.15, 3);
          k.paper(-0.1, 0, -0.1, 0.1);
          k.paper(-0.05, 0.003, -0.05, -0.15);
          k.glass(0.55, 0, -0.1, {});
          k.pic(0.13, 0.18, PLAK.slub, 0.1, 0.005, 0.12, { rx: -PI / 2, rz: 0.4, px: 300 });
          k.pic(0.13, 0.18, PLAK.widok, -0.12, 0.005, 0.2, { rx: -PI / 2, rz: -0.3, px: 300 });
          k.tu(
            'zelazo',
            [
              [0.7, 0.01, 0.2],
              [0.74, 0.01, 0.26],
              [0.7, 0.01, 0.3],
              [0.66, 0.01, 0.26]
            ],
            0.006,
            { cl: 1 }
          );
        }
      });
      k.chair(4, 2.45, 0);
      k.chair(4, 4.55, PI);
      k.lamp(4, 3.5, 1.7, { r: 0.27, cr: 1.5, ck: 0.2, k: 11 });
      k.at(7.6, 0, 2.5, -PI / 2, () => {
        k.sh(0, 0, 3, 0.7, 0.6);
        for (let i = 0; i < 4; i++) {
          const x = -1.1 + i * 0.74;
          k.bx('stal', 0.7, 1.85, 0.65, x, 0, 0, { r: 0.015 });
          for (let j = 0; j < 4; j++) {
            k.bx('stal', 0.62, 0.41, 0.02, x, 0.06 + j * 0.445, 0.33, { r: 0.01, c: '#c8d0c8' });
            k.tu(
              'zelazo',
              [
                [x - 0.06, 0.3 + j * 0.445, 0.34],
                [x, 0.29 + j * 0.445, 0.37],
                [x + 0.06, 0.3 + j * 0.445, 0.34]
              ],
              0.006
            );
            txtPlate(k, ['A–D', 'E–K', 'L–P', 'R–Ż'][i], x, 0.38 + j * 0.445, 0.342, '#d8c890', 0.12, 0.05);
          }
          k.stack(x, 1.86, 0, (2 + R() * 4) | 0, 0.4, 0.3);
        }
      });
      k.on('S', () => {
        k.frame(1.4, 0.95, PLAK.mapa, 2.6, 1.95, { t: 0, px: 180 });
        k.switch_(5.7);
        k.chair(4.4, 0.5, 0);
      });
      k.on('E', () => {
        k.poster(0.5, 0.7, PLAK.bhp, 5.6, 1.7);
      });
      k.corners(0.55, 0.7);
      k.dust(90, 8, 1, 7, 1, 6, 0.5, 0.04);
    }
  }
];
/* ---------- meble złożone i zakład rzemieślniczy ---------- */
function radio(k, x, y, z, ry, w = 0.5, on = 0) {
  k.at(x, y, z, ry, () => {
    const h = w * 0.6;
    k.bx('drewno', w, h, w * 0.42, 0, 0, 0, { r: w * 0.07, g: 3 });
    k.bx('juta', w * 0.86, h * 0.5, 0.01, 0, h * 0.4, w * 0.212, { r: 0.004, c: '#c8a868' });
    k.bx('czarne', w * 0.7, h * 0.16, 0.008, 0, h * 0.14, w * 0.213, { r: 0.002 });
    if (on) k.em(new THREE.PlaneGeometry(w * 0.64, h * 0.1), '#ffb050', 2.2, 0, h * 0.22, w * 0.2185);
    for (const e of [-1, 1]) k.cy('bakelit', w * 0.035, w * 0.03, 0.03, e * w * 0.41, h * 0.17, w * 0.22, { rx: PI / 2, n: 12 });
  });
}
function tv(k, x, y, z, ry, on, open) {
  k.at(x, y, z, ry, () => {
    k.bx('drewno', 0.62, 0.52, 0.44, 0, 0, open ? 0.12 : 0, { r: 0.04, g: 2 });
    const Z = open ? 0.345 : 0.225;
    k.add('bakelit', new THREE.SphereGeometry(0.8, 16, 12, PI / 2 - 0.3, 0.6, PI / 2 - 0.24, 0.48).rotateY(0), -0.05, 0.27, Z - 0.775, {
      uv: [0.1, 0.1],
      c: '#8a968a'
    });
    if (on) k.em(new THREE.PlaneGeometry(0.42, 0.32), '#7fa4ff', 1.5, -0.05, 0.27, Z + 0.028);
    for (const i of [0, 1, 2]) k.cy('bakelit', 0.022, 0.018, 0.03, 0.245, 0.12 + i * 0.1, Z + 0.01, { rx: PI / 2, n: 12 });
    if (open) {
      k.bx('zelazo', 0.5, 0.04, 0.3, 0, 0.04, -0.24);
      for (let i = 0; i < 7; i++)
        k.la(
          'szklo',
          [
            [0, 0],
            [0.018, 0],
            [0.02, 0.07],
            [0, 0.09]
          ],
          -0.2 + i * 0.065,
          0.08,
          -0.2 + rr(0.06),
          { n: 8, c: '#c0b48a' }
        );
      k.la(
        'szklo',
        [
          [0.03, 0],
          [0.04, 0.1],
          [0.16, 0.22]
        ],
        0,
        0.27,
        -0.32,
        { rx: PI / 2, n: 14 }
      );
    }
  });
}
function osc(k, x, y, z, ry) {
  k.at(x, y, z, ry, () => {
    k.bx('alu', 0.28, 0.34, 0.4, 0, 0, 0, { r: 0.015 });
    k.cy('czarne', 0.075, 0.075, 0.02, 0, 0.21, 0.2, { rx: PI / 2, n: 22 });
    k.pic(
      0.14,
      0.14,
      (g, w) => {
        g.fillStyle = '#04120a';
        g.fillRect(0, 0, w, w);
        g.strokeStyle = '#6aff9a';
        g.lineWidth = 0.003;
        g.beginPath();
        for (let i = 0; i <= 40; i++) g.lineTo((w * i) / 40, w / 2 + sin(i * 0.5) * w * 0.28);
        g.stroke();
      },
      0,
      0.22,
      0.223,
      { e: 1, px: 500, geo: new THREE.CircleGeometry(0.07, 22), c: '#fff' }
    );
    for (let i = 0; i < 6; i++) k.cy('bakelit', 0.014, 0.012, 0.02, -0.09 + (i % 3) * 0.09, 0.05 + ((i / 3) | 0) * 0.05, 0.205, { rx: PI / 2, n: 10 });
  });
}
const schemat = (k, x, y) =>
  k.poster(
    0.6,
    0.8,
    (g, w, h) => {
      old(g, w, h, '#c4bd9e');
      g.strokeStyle = '#1f3050';
      g.lineWidth = 0.004;
      for (let i = 0; i < 16; i++) {
        const a = w * (0.1 + R() * 0.8),
          b = h * (0.15 + R() * 0.7);
        g.strokeRect(a, b, 0.05, 0.02);
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(a, b - 0.1);
        g.lineTo(a + 0.12, b - 0.1);
        g.stroke();
        g.beginPath();
        g.arc(a + 0.12, b - 0.1, 0.018, 0, 7);
        g.stroke();
      }
      txt(g, 'SCHEMAT OT-1471', w / 2, h * 0.06, 0.035, '#1f3050');
    },
    x,
    y
  );
function bed(k, x, z, ry, w, bl) {
  k.sh(x, z, w + 0.1, 2.1, 0.65);
  k.at(x, 0, z + 0.05, ry, () => {
    for (const e of [-1, 1]) {
      k.bx('drewno', w + 0.1, e < 0 ? 1.05 : 0.7, 0.06, 0, 0, e * 1.0 - 0.42 * 0, { r: 0.025, g: 2 });
    }
    for (const e of [-1, 1]) k.bx('drewno', 0.05, 0.22, 2, (e * w) / 2, 0.22, 0, { r: 0.012 });
    k.bx('posciel', w - 0.06, 0.24, 1.92, 0, 0.28, 0, { r: 0.07, g: 3 });
    k.sf(
      bl,
      30,
      16,
      (u, v) => {
        const X = (u - 0.5) * (w + 0.3),
          e = max(0, abs(X) - w / 2 + 0.03);
        return [X > 0 ? min(X, w / 2 + 0.03) : max(X, -w / 2 - 0.03), 0.535 - e * 1.9 + 0.014 * sin(u * 19 + v * 7) + 0.012 * sin(v * 17), -0.42 + v * 1.4];
      },
      { sz: [w, 1.4] }
    );
    for (const e of [-1, 1])
      k.add('posciel', new THREE.SphereGeometry(1, 18, 12), e * w * 0.23, 0.6, -0.7, { s: [w * 0.23, 0.1, 0.24], rx: -0.25, uv: [0.8, 0.5] });
  });
}
function wardrobe(k, x, z, ry, w) {
  k.at(x, 0, z, ry, () => {
    k.sh(0, 0, w, 0.6, 0.65);
    k.bx('drewno', w, 2.0, 0.6, 0, 0.06, 0, { r: 0.02 });
    k.bx('drewno', w + 0.08, 0.07, 0.68, 0, 2.05, 0, { r: 0.025, g: 2 });
    k.bx('drewno', w + 0.04, 0.1, 0.64, 0, 0, 0, { r: 0.01 });
    for (const e of [-1, 1]) {
      k.bx('drewno', w / 2 - 0.06, 1.8, 0.025, (e * w) / 4, 0.16, 0.3, { r: 0.012 });
      k.bx('drewno', w / 2 - 0.26, 1.5, 0.02, (e * w) / 4, 0.3, 0.315, { r: 0.012 });
      k.cy('mosiadz', 0.008, 0.008, 0.12, e * 0.06, 1.0, 0.33, { n: 8 });
    }
  });
}
function cabinet(k, x, z, w) {
  k.at(x, 0, z, 0, () => {
    k.sh(0, 0, w, 0.5, 0.6);
    k.bx('drewno', w, 0.8, 0.5, 0, 0, 0, { r: 0.015 });
    for (const e of [-1, 1]) k.bx('drewno', w / 2 - 0.08, 0.66, 0.02, (e * w) / 4, 0.07, 0.255, { r: 0.012 });
    for (const e of [-1, 0, 1]) k.bx('drewno', 0.04, 1.4, 0.34, e * (w / 2 - 0.02), 0.8, -0.06, { r: 0.008 });
    for (let i = 0; i < 4; i++) {
      k.bx('drewno', w, 0.03, 0.34, 0, 0.8 + i * 0.45, -0.06, { r: 0.006 });
      if (i < 3) for (const e of [-1, 1]) k.books((e * w) / 4 - w / 4 + 0.06, (e * w) / 4 + w / 4 - 0.06, 0.83 + i * 0.45, -0.04, 0.24, 0.36);
    }
  });
}
function armchair(k, x, z, ry) {
  k.sh(x, z, 0.7, 0.7, 0.55);
  k.at(x, 0, z, ry, () => {
    for (const e of [-1, 1]) {
      k.tu(
        'drewno',
        [
          [e * 0.33, 0, 0.3],
          [e * 0.32, 0.3, 0.26],
          [e * 0.32, 0.56, 0.2],
          [e * 0.32, 0.6, -0.05],
          [e * 0.32, 0.56, -0.3],
          [e * 0.3, 0.3, -0.27],
          [e * 0.33, 0, -0.36]
        ],
        0.02,
        { sg: 26 }
      );
    }
    k.bx('drewno', 0.62, 0.04, 0.06, 0, 0.28, 0.24, { r: 0.01 });
    k.bx('drewno', 0.62, 0.04, 0.06, 0, 0.28, -0.24, { r: 0.01 });
    k.bx('obicie', 0.58, 0.14, 0.58, 0, 0.31, 0.02, { r: 0.055, g: 3, rx: 0.08 });
    k.bx('obicie', 0.56, 0.64, 0.13, 0, 0.4, -0.27, { r: 0.055, g: 3, rx: -0.28 });
  });
}
const witraz = d => (g, w, h) => {
  const C_ = d > 0.5 ? ['#c8402c', '#3a62c8', '#e0b040', '#3c9a62', '#9048a8', '#e8dcb0'] : ['#5a1c14', '#1c3a7a', '#6a4c18', '#164a34', '#44205a', '#7a8098'];
  g.fillStyle = '#0a0a0c';
  g.fillRect(0, 0, w, h);
  const n = 6,
    m = round((h / w) * n);
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const a = (i * w) / n,
        b = (j * h) / m,
        s = (w / n) * 0.45,
        mid = i > 0 && i < n - 1 && j % 7 > 1;
      g.fillStyle = mid ? C_[(floor(j / 7) + (abs(i - 2.5) > 1 ? 1 : 0)) % 4] : C_[(i * 3 + j * 5) % 6];
      g.globalAlpha = 0.55 + R() * 0.45;
      g.beginPath();
      if (mid) g.rect(a + 0.006, b + 0.006, w / n - 0.012, h / m - 0.012);
      else {
        g.moveTo(a + w / n / 2, b + 0.005);
        g.lineTo(a + w / n - 0.005, b + h / m / 2);
        g.lineTo(a + w / n / 2, b + h / m - 0.005);
        g.lineTo(a + 0.005, b + h / m / 2);
      }
      g.fill();
    }
  g.globalAlpha = 1;
  for (let q = 0; q < 3; q++) {
    const X = w / 2,
      Y = h * (0.24 + q * 0.27);
    g.fillStyle = C_[2];
    g.beginPath();
    g.arc(X, Y, w * 0.14, 0, 7);
    g.fill();
    g.fillStyle = C_[5];
    g.beginPath();
    g.arc(X, Y, w * 0.085, 0, 7);
    g.fill();
    g.fillStyle = C_[q % 2];
    g.beginPath();
    g.moveTo(X, Y + w * 0.08);
    g.lineTo(X + w * 0.24, Y + h * 0.17);
    g.lineTo(X - w * 0.24, Y + h * 0.17);
    g.fill();
  }
};
const swiety = (c, a) => (g, w, h) => {
  const s = g.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.5, h * 0.7);
  s.addColorStop(0, '#b8924a');
  s.addColorStop(1, '#3a2812');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  const q = min(w, h * 0.6),
    X = w / 2,
    Y = h * 0.33;
  g.fillStyle = a;
  g.beginPath();
  g.arc(X, Y, q * 0.2, 0, 7);
  g.fill();
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(X, Y + q * 0.02);
  g.bezierCurveTo(X + q * 0.5, Y + q * 0.3, X + q * 0.3, h * 0.8, X + q * 0.4, h);
  g.lineTo(X - q * 0.4, h);
  g.bezierCurveTo(X - q * 0.3, h * 0.8, X - q * 0.5, Y + q * 0.3, X, Y + q * 0.02);
  g.fill();
  g.fillStyle = '#a87a58';
  g.beginPath();
  g.ellipse(X, Y, q * 0.085, q * 0.12, 0, 0, 7);
  g.fill();
  g.fillStyle = '#4a3018';
  g.beginPath();
  g.ellipse(X, Y + q * 0.1, q * 0.07, q * 0.07, 0, 0, 7);
  g.fill();
  g.beginPath();
  g.ellipse(X, Y - q * 0.08, q * 0.09, q * 0.06, 0, 0, 7);
  g.fill();
  g.strokeStyle = a;
  g.lineWidth = q * 0.015;
  g.beginPath();
  g.moveTo(X, Y + q * 0.25);
  g.lineTo(X, h);
  g.stroke();
  g.strokeRect(w * 0.05, h * 0.03, w * 0.9, h * 0.95);
};
/* drzwi zakładu: z city.js (PL), a jak nie ma, najbliższa kamienica */
const uzyte = new Set(),
  door_ = (id, x, z) => {
    if (PL[id]) return PL[id].door || PL[id];
    const q = W.doorsAll
      .filter(b => ['kam', 'dom'].includes(b.k) && !uzyte.has(b) && G.spots.every(s => hypot(s.x - b.door.x, s.z - b.door.z) > 7))
      .sort((a, b) => hypot(a.door.x - x, a.door.z - z) - hypot(b.door.x - x, b.door.z - z))[0];
    uzyte.add(q);
    return q.door;
  };
function ZAK(v) {
  const L = {
    szewc: [
      { coat: '#3a2e22', hat: 'kaszkiet', hatC: '#2a241c', must: 1, long: 0, age: 0.6 },
      'Szewc Kopytko',
      [
        ['Buty prawdę mówią. Pańskie chodziły ostatnio po dachu.', 'Zelówki poproszę'],
        ['Skóra na kartki, kleju nie ma, a wszyscy chodzą. Cud gospodarczy.', 'Powodzenia']
      ]
    ],
    krawcowa: [
      { woman: 1, coat: '#4a4a58', hat: 'none', hair: '#6a6258', scarf: '#c9b88a', age: 0.4 },
      'Krawcowa Pelagia',
      [
        ['Płaszcz przekręcę na drugą stronę i będzie nowy. Jakby się człowieka też dało.', 'Ile to kosztuje?'],
        ['Wszywam metki z Paryża. Paryż jeszcze nie protestował.', 'Zapamiętam']
      ]
    ],
    fryzjer: [
      { coat: '#c9c4b6', pants: '#2a2a2e', hat: 'none', hair: '#1a1410', must: 1, long: 0 },
      'Fryzjer Brzytwa',
      [
        ['Na krótko, na dłużej czy na nieznajomego? Ostatnio najwięcej idzie na nieznajomego.', 'Co się mówi na mieście?'],
        ['Na tym fotelu siedział każdy. Komendant też. Uszy mam od słuchania, nożyce od milczenia.', 'Dzięki']
      ]
    ]
  }[v];
  return {
    solid: [
      [2, 0, 7, 1, 1],
      [7, 2, 8, 5, 2],
      [3, 3, 5, 4, 1]
    ],
    m: [[4, 1.6, PI, 0]],
    npc: () => [[L[0], 4.6, 2.2, L[1], { yaw: 0.2, say: L[2] }]],
    light: d => ({
      key: { p: [4, 1.95, 2.6], t: [4, 0, 2.7], c: '#ffbc70', i: 14, a: 1.2, n: 0.6, d: 11 },
      win: winL(d, [0.8, -0.58, 0.14]),
      cool: { p: [1, 2.7, 6], t: [5, 0.4, 2], c: noc(d, '#7898d8', '#c0ccd6'), i: 9, a: 0.95, n: 1, d: 11 },
      pt: { p: [5.8, 1.5, 0.8], c: '#ffa458', i: 3, d: 5 },
      hemi: ['#50586c', '#38281c', 0.5],
      ex: 1.65,
      sat: 0.78
    }),
    build(k) {
      const F = v === 'fryzjer';
      basic(k);
      k.tex('mur', 'tynk', { c: F ? '#9a968a' : v === 'szewc' ? '#8a7a5c' : '#8d7f74', peel: 0.75, dirt: 0.35 }, 2.8);
      F
        ? k.tex('dol', 'kafle', { c: '#a8a698', d: '#a8a698', n: 7, mode: 0, r: 0.15 }, 1.05, { env: 1.2 })
        : k.tex('dol', 'tynk', { c: v === 'szewc' ? '#5a4630' : '#5a4a50', d: '#8a7a60', peel: 0.74, r: 0.4 }, 2.2);
      F
        ? k.tex('podl', 'kafle', { c: '#a39e8e', d: '#2e2e30', n: 8, r: 0.2 }, 2, { env: 1.1 })
        : k.tex('podl', 'deski', { c: '#54402a', n: 6, wear: 0.6 }, 1.9);
      k.tex('lustro', 'gladkie', { c: '#eef0f0', r: 0.05 }, 2, { metal: 1, env: 3, b: 0.05 });
      k.tex('skora', 'gladkie', { c: '#8a5a34', r: 0.45 }, 0.6);
      k.tex('mat', 'tkanina', { c: '#c8c0b0' }, 0.4);
      k.tex('kotara', 'tkanina', { c: '#4e2a3a' }, 0.4);
      const O = { dado: 'dol', hd: 1.35, base: 'drewno' };
      k.wall('W', 'mur', [{ a: 2.4, b: 4.4, y0: 0.8, y1: 2.4, t: 'win', nx: 3, sk: 0.08, cur: F ? undefined : 'kotara', cw: 0.4, cl: 0.6 }], O);
      k.wall('N', 'mur', [], O);
      k.wall('E', 'mur', [], O);
      k.wall('S', 'mur', [{ a: 6, b: 7, y0: 0, y1: 2.05, t: 'door' }], O);
      k.slab('podl', 'mur');
      k.lamp(4, 2.6, 1.92, { cr: 1.7, ck: 0.11 });
      k.on('S', () => {
        clock(k, 3.4, 2.2);
        k.chair(1.2, 0.45, 0);
        k.chair(1.8, 0.45, 0);
        k.poster(0.5, 0.7, PLAK.kino, 1.5, 1.8);
        k.switch_(5.7);
      });
      k.sh(4.5, 0.5, 5, 0.9, 0.65);
      const reg = f =>
        k.at(7.6, 0, 3.5, -PI / 2, () => {
          k.sh(0, 0, 3, 0.7, 0.6);
          for (const x of [-1.47, 0, 1.47]) k.bx('skrz', 0.05, 2.2, 0.6, x, 0, 0);
          for (let i = 0; i < 5; i++) {
            k.bx('skrz', 3, 0.03, 0.6, 0, 0.1 + i * 0.5, 0);
            if (i < 4) for (let j = 0; j < 8; j++) f(-1.28 + j * 0.366, 0.13 + i * 0.5, i, j);
          }
        });
      const but = (x, y, z, ry, c, bo) =>
        k.at(x, y, z, ry, () => {
          k.add('skora', new THREE.SphereGeometry(1, 12, 9), 0, 0.035, 0.05, { s: [0.043, 0.045, 0.105], c, uv: [0.3, 0.3] });
          k.la(
            'skora',
            [
              [0.034, 0],
              [0.04, 0.05],
              [bo ? 0.05 : 0.038, bo ? 0.26 : 0.09]
            ],
            0,
            0.02,
            -0.04,
            { n: 10, two: 1, c }
          );
          k.bx('czarne', 0.078, 0.012, 0.26, 0, 0, 0.02, { r: 0.005 });
          k.bx('czarne', 0.066, 0.03, 0.06, 0, 0, -0.075, { r: 0.005 });
        });
      if (F) {
        k.on('N', () => {
          k.bx('biel', 5, 0.05, 0.5, 4.5, 0.8, 0.27, { r: 0.015, g: 2 });
          for (let i = 0; i < 3; i++) {
            const x = 2.9 + i * 1.6;
            k.bx('drewno', 1.25, 0.7, 0.42, x, 0.1, 0.24, { r: 0.015 });
            k.bx('drewno', 1.2, 1.24, 0.03, x, 1.0, 0.02, { r: 0.02 });
            k.bx('lustro', 1.08, 1.12, 0.015, x, 1.06, 0.04, { r: 0 });
            k.la(
              'biel',
              [
                [0, 0.02],
                [0.14, 0.03],
                [0.2, 0.12],
                [0.22, 0.12]
              ],
              x,
              0.82,
              0.28,
              { n: 20, two: 1 }
            );
            for (let j = 0; j < 5; j++)
              k.bottle(x - 0.5 + j * 0.09, 0.85, 0.12, { h: 0.13 + R() * 0.07, r: 0.024, c: pick(['#3a7a5a', '#a86a2a', '#7a9ab0', '#a03a4a']) });
            k.tu(
              'zelazo',
              [
                [x + 0.4, 0.86, 0.3],
                [x + 0.52, 0.86, 0.22]
              ],
              0.006
            );
          }
          for (const x of [2.1, 3.7, 5.3, 6.9]) k.em(new THREE.SphereGeometry(0.05, 12, 8), '#ffc080', 5, x, 1.9, 0.09);
        });
        k.at(4, 0, 3.5, PI, () => {
          k.sh(0, 0, 0.8, 0.8, 0.65);
          k.la(
            'lustro',
            [
              [0, 0.05],
              [0.3, 0.04],
              [0.33, 0]
            ],
            0,
            0,
            0,
            { n: 26 }
          );
          k.cy('lustro', 0.06, 0.06, 0.4, 0, 0.04, 0, { n: 14 });
          k.bx('skaj', 0.56, 0.13, 0.54, 0, 0.42, 0.02, { r: 0.05, g: 3 });
          k.bx('skaj', 0.54, 0.6, 0.12, 0, 0.55, -0.28, { r: 0.05, g: 3, rx: -0.18 });
          k.bx('skaj', 0.26, 0.15, 0.09, 0, 1.2, -0.41, { r: 0.04, g: 3, rx: -0.18 });
          for (const e of [-1, 1]) {
            k.bx('biel', 0.08, 0.05, 0.46, e * 0.32, 0.72, 0.02, { r: 0.02, g: 2 });
            k.tu(
              'lustro',
              [
                [e * 0.32, 0.72, 0.18],
                [e * 0.32, 0.5, 0.16],
                [e * 0.24, 0.42, 0.1]
              ],
              0.016
            );
          }
          k.bx('lustro', 0.36, 0.03, 0.2, 0, 0.16, 0.52, { r: 0.01, rx: 0.3 });
          k.tu(
            'lustro',
            [
              [0, 0.35, 0.2],
              [0, 0.2, 0.45]
            ],
            0.02
          );
        });
        reg((x, y, i) =>
          i % 2
            ? k.bottle(x, y, 0.1, { h: 0.2, r: 0.035 })
            : k.bx('mat', 0.3, 0.07 + R() * 0.1, 0.4, x, y, 0, { r: 0.03, g: 2, c: pick(['#fff', '#d8e0e8', '#e8d8c8']) })
        );
        for (let i = 0; i < 18; i++)
          k.tu(
            'czarne',
            [
              [4 + rr(0.6), 0.008, 3.5 + rr(0.6)],
              [4 + rr(0.6), 0.01, 3.5 + rr(0.6)]
            ],
            0.004,
            { n: 3, sg: 1 }
          );
      } else {
        k.at(4.5, 0, 0.48, 0, () => {
          k.bx('skrz', 5, 0.06, 0.9, 0, 0.74, 0, { r: 0.012, c: '#8a7050' });
          for (const x of [-2.35, 0, 2.35]) k.bx('skrz', 0.1, 0.74, 0.7, x, 0, 0);
          for (let i = 0; i < 6; i++)
            v === 'szewc'
              ? (but(-2.1 + i * 0.16, 0.8, 0.15, rr(0.3), pick(['#5a3a20', '#3a2a20', '#a0704a'])),
                k.la(
                  'skrz',
                  [
                    [0, 0],
                    [0.03, 0.01],
                    [0.035, 0.12],
                    [0.02, 0.2],
                    [0, 0.2]
                  ],
                  1.4 + i * 0.13,
                  0.8,
                  rr(0.1),
                  { n: 9 }
                ))
              : k.bx('mat', 0.34, 0.05, 0.5, -2.0 + (i % 2) * 0.4, 0.8 + (i >> 1) * 0.052, 0, {
                  r: 0.02,
                  g: 2,
                  c: pick(['#7a4a40', '#4a5a6a', '#8a8060', '#5a6a50'])
                });
          k.bulbLamp(1.0, 0.8, -0.2, -0.5, { k: 5 });
        });
        k.on('N', () => {
          if (v === 'szewc')
            for (let i = 0; i < 16; i++) {
              const x = 2.3 + i * 0.28;
              k.tu(
                'skrz',
                [
                  [x, 1.75, 0.04],
                  [x, 1.88, 0.04]
                ],
                0.014
              );
              k.bx('zelazo', 0.02 + R() * 0.04, 0.1, 0.012, x, 1.64, 0.04, { r: 0.003 });
            }
          else
            for (let i = 0; i < 9; i++) {
              k.cy('plain', 0.022, 0.022, 0.06, 2.5 + i * 0.16, 1.75, 0.06, { n: 10, c: pick(['#a03a2a', '#2a4a7a', '#d8b050', '#3a6a4a', '#ddd']) });
              k.cy('plain', 0.022, 0.022, 0.06, 2.5 + i * 0.16, 1.95, 0.06, { n: 10, c: pick(['#a03a2a', '#2a4a7a', '#d8b050', '#3a6a4a', '#ddd']) });
            }
          k.frame(0.6, 0.45, PLAK.widok, 6.4, 2.1);
        });
        v === 'szewc'
          ? (k.table(1.7, 0.8, 4, 3.5, 0, {
              m: 'skrz',
              h: 0.6,
              f: () => {
                k.la(
                  'zelazo',
                  [
                    [0.12, 0],
                    [0.03, 0.04],
                    [0.025, 0.22]
                  ],
                  0.3,
                  0,
                  0,
                  { n: 12 }
                );
                but(0.3, 0.28, 0.02, 0, '#3a2418', 1);
                k.bx('skora', 0.5, 0.008, 0.4, -0.35, 0, 0.05, { ry: 0.3 });
                for (let i = 0; i < 20; i++) k.cy('mosiadz', 0.003, 0.003, 0.012, -0.1 + rr(0.12), 0, -0.2 + rr(0.08), { n: 4 });
                k.tu(
                  'drewno',
                  [
                    [-0.1, 0.02, 0.25],
                    [0.12, 0.02, 0.3]
                  ],
                  0.014
                );
                k.bx('zelazo', 0.04, 0.04, 0.1, -0.12, 0, 0.25, { r: 0.012 });
              }
            }),
            reg((x, y, i, j) => but(x, y, 0, rr(0.2), pick(['#5a3a20', '#2a2018', '#8a4a2a', '#c0a070']), (i + j) % 3 === 0)))
          : (k.table(1.5, 0.75, 4, 3.5, 0, {
              f: () => {
                k.bx('drewno', 0.5, 0.05, 0.2, 0, 0, 0, { r: 0.01 });
                k.bx('bakelit', 0.08, 0.24, 0.1, 0.19, 0.04, 0, { r: 0.03, g: 2 });
                k.bx('bakelit', 0.42, 0.08, 0.08, 0.02, 0.26, 0, { r: 0.035, g: 3 });
                k.bx('bakelit', 0.06, 0.17, 0.07, -0.17, 0.12, 0, { r: 0.02, g: 2 });
                k.cy('zelazo', 0.003, 0.003, 0.1, -0.17, 0.03, 0, { n: 5 });
                k.to('zelazo', 0.075, 0.012, 0.255, 0.27, 0, { ry: PI / 2, n: 20 });
                k.sf('mat', 20, 8, (u, w) => [-0.7 + u * 0.7, 0.055 + 0.015 * sin(u * 14) - (w > 0.7 ? (w - 0.7) * 1.4 : 0), -0.2 + min(w, 0.75) * 0.75], {
                  sz: [0.8, 0.8],
                  c: '#6a3a44'
                });
              }
            }),
            reg((x, y, i) =>
              k.bx('mat', 0.34, 0.1 + R() * 0.28, 0.5, x, y, 0, { r: 0.04, g: 2, c: pick(['#7a4a40', '#4a5a6a', '#8a8060', '#5a6a50', '#3a3a44']) })
            ),
            manekin(k, 1.4, 1.2, 0.5),
            manekin(k, 6.1, 5.6, -2.4));
        k.stool(4, 2.75, 0.45);
      }
      k.on('W', () => k.radiator(3.4, 1.4));
      k.corners(0.5, 0.6);
      k.dust(90, 5, 0, 8, 0, 7, 0.5, 0.03);
    }
  };
}
function manekin(k, x, z, ry) {
  k.sh(x, z, 0.4, 0.4, 0.5);
  k.at(x, 0, z, ry, () => {
    k.la(
      'drewno',
      [
        [0.16, 0],
        [0.15, 0.02],
        [0.02, 0.07],
        [0.02, 0.85]
      ],
      0,
      0,
      0,
      { n: 14 }
    );
    const P = [
        [0, 0],
        [0.16, 0],
        [0.175, 0.12],
        [0.13, 0.32],
        [0.16, 0.5],
        [0.17, 0.58],
        [0.06, 0.68],
        [0.05, 0.74],
        [0, 0.75]
      ],
      g = new THREE.LatheGeometry(
        P.map(p => new V2(...p)),
        22
      );
    g.scale(1.08, 1, 0.78);
    g.computeVertexNormals();
    k.add('mat', g, 0, 0.82, 0, { uv: [1, 0.8], c: '#d8c8a8' });
    k.sf(
      'mat',
      30,
      8,
      (u, v) => {
        const a = u * 5.6 + 0.35 + PI / 2,
          r = v < 0.5 ? mix(0.19, 0.15, v * 2) : mix(0.15, 0.3, v * 2 - 1);
        return [cos(a) * r * 1.1, 1.42 - v * 0.8, sin(a) * r * (0.85 + 0.06 * sin(u * 40) * v)];
      },
      { sz: [1.1, 0.8], c: '#5a2a30' }
    );
  });
}
/* pomocnicze wizytówki */
function txtPlate(k, s, x, y, z, c = '#e8dcc0', w = 0.34, h = 0.1) {
  k.pic(
    w,
    h,
    (g, W_, H_) => {
      g.fillStyle = '#1a1512';
      g.fillRect(0, 0, W_, H_);
      txt(g, s, W_ / 2, H_ / 2, H_ * 0.62, c);
    },
    x,
    y,
    z,
    { px: 400 }
  );
}
let holed = 0;
const opened = () => (C.s.m === 12 && holed) || C.s.fl.lup;
const old_ = name => () => G.spots.find(q => q.name === name && !q.room)?.fn();

/* ---------- silnik: wykrywanie po współrzędnych, budowa, światła, zwalnianie ---------- */
const byId = id => ROOMS.find(r => r.id === id),
  inR = (r, x, z, m = 1.6) => x > r.x - m && x < r.x + r.w + m && z > r.z - m && z < r.z + r.d + m;
export const roomAt = (x, z) => (x > 1340 ? ROOMS.find(r => inR(r, x, z)) : null);
const angTo = (x, z, a, b) => Math.atan2(a - x, b - z);
/* środek (wolne miejsce) i ustawienia dla postaci: m = [{x,z,yaw,sit}] */
export function roomPos(id) {
  const r = byId(id);
  if (!r) return null;
  const [x, z] = r.mid || [r.w / 2, r.d / 2],
    q = W.nearFree(r.x + x, r.z + z, 0.4);
  return {
    id,
    x: q[0],
    z: q[1],
    out: { x: r.x + r.out[0], z: r.z + r.out[1] },
    m: (r.m || []).map(m => ({ x: r.x + m[0], z: r.z + m[1], yaw: m[2], sit: m[3] || 0 }))
  };
}
export { basic, bed, wardrobe, radio, armchair, PLAK, winL, noc, clock, txt, old };
let back = null,
  busy = 0;
export async function enter(id, v = 0) {
  const r = byId(id);
  if (!r || busy) return;
  busy = 1;
  if (!G.p.indoor) back = { id, v, x: G.p.x, z: G.p.z };
  try {
    S.click();
    await C.fade(() => {
      C.tele(r.x + r.out[0], r.z + r.out[1]);
      see(G.p);
    });
  } finally {
    busy = 0;
  }
}
export async function leave() {
  if (busy || !G.p.indoor) return;
  busy = 1;
  const r = roomAt(G.p.x, G.p.z),
    h = back && (!r || back.id === r.id) ? back : (r?.hubs?.[0][0] || r?.hub)?.() || W.places.dworzec.door;
  back = null;
  try {
    S.click();
    await C.fade(() => {
      C.tele(h.x, h.z);
      see(G.p);
    });
  } finally {
    busy = 0;
  }
}
/* kto stoi w środku: tylko dopóki gracz tam jest */
let cur = null,
  cast = [];
function see(p) {
  const r = roomAt(p.x, p.z) || null;
  if (r === cur) return r;
  cast.forEach(a => a.kill());
  cast = [];
  cur = r;
  if (!r) return r;
  if (r.id === 'skarbiec') holed = 1;
  if (r.id === 'piwnica' && C.s.m < 12) holed = 0;
  p.yaw = angTo(p.x - r.x, p.z - r.z, ...r.look);
  G.camYaw = p.yaw + PI;
  G.camP = 0.14;
  for (const [o, x, z, n, e] of r.npc?.(back?.v || 0) || []) {
    const { tk, say, sit, yaw = 0, pose, ...q } = e,
      a = npc(o, r.x + x, r.z + z, n, { ...q, yaw, pose: { ...pose, sit } });
    a.x = r.x + x;
    a.z = r.z + z;
    if (G.fach?.[n]) {
      const g = G.fach[n];
      a.lab = 'Pogadaj: ' + n;
      a.fn = async () => {
        if (a.zaj) return;
        a.zaj = 1;
        try {
          await g(a);
        } catch (e) {
          if (e !== 'fail') console.error(e);
        } finally {
          a.zaj = 0;
        }
      };
    }
    if (sit || q.fix)
      a.script = () => {
        a.v = 0;
      };
    if (tk) {
      a.kind = 'ped';
      a.safe = 0;
      a.friend = 0;
      a.money = (20 + R() * 60) | 0;
    }
    if (say) {
      let i = 0;
      a.fn = async () => {
        a.pose.talk = !sit;
        try {
          const [t, b] = say[i++ % say.length];
          await ask(n, t, [].concat(b), a);
        } catch {
        } finally {
          a.pose.talk = 0;
        }
      };
    }
    cast.push(a);
  }
  return r;
}
/* widoczność gracza: stożek głównej lampy, plamy, okna; ściany i meble zasłaniają */
function vis(r, p) {
  const L = (r.L ||= {}),
    d = W.U.uDay.value;
  if (L.d === undefined || abs(L.d - d) > 0.1) {
    L.d = d;
    L.l = r.light(d);
  }
  const l = L.l,
    x = p.x - r.x,
    z = p.z - r.z,
    k = l.key;
  let v = 0.05 + (l.win ? d * 0.4 : d * 0.1);
  const a = [k.t[0] - k.p[0], k.t[1] - k.p[1], k.t[2] - k.p[2]],
    b = [x - k.p[0], 0.9 - k.p[1], z - k.p[2]],
    D = hypot(...b),
    c = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (hypot(...a) * D);
  if (W.los(r.x + k.p[0], r.z + k.p[2], p.x, p.z, 1.4)) v += ss(cos(k.a), cos(k.a * (1 - k.n)), c) * min(1, 9 / (D * D + 1)) * (r.big ? 3 : 1.15);
  if (l.pt) v += 0.35 * max(0, 1 - hypot(x - l.pt.p[0], z - l.pt.p[2]) / l.pt.d);
  for (const [u, w, q, e] of l.pool || []) v += e * max(0, 1 - hypot(x - u, z - w) / q);
  return cl(v);
}
/* obraz */
let kit = null,
  kid = '',
  gen,
  cube,
  cc;
function drop() {
  if (!kit) return;
  kit.free();
  kit = null;
  kid = '';
}
function envOf(scene, pos) {
  gen ||= new THREE.PMREMGenerator(C.R);
  cube ||= new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
  cc ||= new THREE.CubeCamera(0.1, 80, cube);
  cc.position.copy(pos);
  cc.updateMatrixWorld(true);
  cc.update(C.R, scene);
  return gen.fromCubemap(cube.texture);
}
const spotL = (l, o, r) => {
  l.color.set(o ? o.c : '#000');
  l.intensity = o ? o.i : 0;
  if (!o) return;
  l.position.set(r.x + o.p[0], o.p[1], r.z + o.p[2]);
  l.target.position.set(r.x + o.t[0], o.t[1], r.z + o.t[2]);
  l.angle = o.a;
  l.penumbra = o.n;
  l.distance = o.d;
  l.decay = o.dc || 1.4;
};
G.rooms = {
  at: roomAt,
  tick(p) {
    const r = p.indoor ? see(p) : cur ? see({ x: 0, z: 0 }) : null;
    return r ? vis(r, p) : undefined;
  },
  odswiez() {
    drop();
    cur = null;
  },
  przebuduj() {
    drop();
  },
  idle() {
    if (kit && !G.p?.indoor) drop();
  },
  view(c) {
    const r = roomAt(c.x, c.z) || roomAt(G.p.x, G.p.z);
    if (!r) return null;
    const d = W.U.uDay.value,
      b = d > 0.5 ? 1 : d > 0.05 ? 0.3 : 0,
      id = r.id + b + (opened() ? 'x' : '');
    if (id !== kid) {
      drop();
      const k = new Kit(r, b);
      try {
        r.build(k);
        k.finish();
      } catch (e) {
        console.error(e);
      }
      kit = k;
      kid = id;
      C.scene.add(k.g);
    }
    return kit;
  },
  draw(k, o) {
    const { scene } = C,
      { moonL, lampL, headL, warm, hemi, grade } = o,
      r = k.rm,
      l = k.L,
      all = scene.children,
      fd = scene.fog.density,
      fc = scene.fog.color.clone(),
      sv = [lampL, headL].map(q => [q, q.color.clone(), q.intensity, q.angle, q.penumbra, q.distance, q.decay, q.position.clone(), q.target.position.clone()]),
      m0 = [moonL.color.clone(), moonL.intensity, moonL.position.clone(), moonL.target.position.clone()],
      w0 = [warm.color.clone(), warm.intensity, warm.position.clone(), warm.distance],
      h0 = [hemi.color.clone(), hemi.groundColor.clone(), hemi.intensity],
      sc = moonL.shadow.camera,
      s0 = [sc.right, sc.far],
      g0 = [grade.uniforms.ex.value, grade.uniforms.sat.value],
      t = G.time;
    scene.children = all.filter(q => q.isLight || q.isCamera || q.position.x > 1340);
    for (const q of [lampL, headL, moonL]) if (!scene.children.includes(q.target)) scene.children.push(q.target);
    spotL(lampL, l.key, r);
    lampL.intensity *= 1 + 0.03 * sin(t * 13) * sin(t * 3.1);
    spotL(headL, l.cool, r);
    const q = l.win,
      R_ = hypot(r.w, r.d) / 2 + 2;
    if (q) {
      const d = new V3(...q.dir).normalize();
      moonL.color.set(q.c);
      moonL.intensity = q.i;
      moonL.target.position.set(r.x + r.w / 2, 0, r.z + r.d / 2);
      moonL.position.copy(moonL.target.position).addScaledVector(d, -40);
    } else {
      moonL.intensity = 0;
    }
    const fr = v => {
      sc.left = sc.bottom = -v;
      sc.right = sc.top = v;
      sc.updateProjectionMatrix();
    };
    fr(R_);
    if (l.pt) {
      warm.color.set(l.pt.c);
      warm.intensity = l.pt.i * (l.pt.fl ? 0.8 + 0.25 * sin(t * 9) * sin(t * 5.3 + 1) : 1);
      warm.distance = l.pt.d;
      warm.position.set(r.x + l.pt.p[0], l.pt.p[1], r.z + l.pt.p[2]);
    } else warm.intensity = 0;
    hemi.color.set(l.hemi[0]);
    hemi.groundColor.set(l.hemi[1]);
    hemi.intensity = l.hemi[2] * (4.4 + k.day * 2);
    scene.fog.density = 0.004;
    scene.fog.color.setRGB(0.01, 0.01, 0.014);
    grade.uniforms.ex.value = l.ex * 1.15;
    grade.uniforms.sat.value = l.sat;
    if (matS) matS.uniforms.h.value = innerHeight * 0.9;
    if (!k.env) {
      const c = new V3(r.x + r.w / 2, 1.5, r.z + r.d / 2);
      if (!ENV0) {
        k.g.visible = false;
        ENV0 = envOf(scene, c);
        k.g.visible = true;
      }
      k.ms.forEach(m => {
        m.envMap = ENV0.texture;
      });
      k.env = envOf(scene, c);
      k.ms.forEach(m => {
        m.envMap = k.env.texture;
      });
    }
    o.go();
    scene.children = all;
    for (const [q, c, i, a, n, d, e, p, T] of sv) {
      q.color.copy(c);
      q.intensity = i;
      q.angle = a;
      q.penumbra = n;
      q.distance = d;
      q.decay = e;
      q.position.copy(p);
      q.target.position.copy(T);
    }
    moonL.color.copy(m0[0]);
    moonL.intensity = m0[1];
    moonL.position.copy(m0[2]);
    moonL.target.position.copy(m0[3]);
    fr(s0[0]);
    warm.color.copy(w0[0]);
    warm.intensity = w0[1];
    warm.position.copy(w0[2]);
    warm.distance = w0[3];
    hemi.color.copy(h0[0]);
    hemi.groundColor.copy(h0[1]);
    hemi.intensity = h0[2];
    scene.fog.density = fd;
    scene.fog.color.copy(fc);
    grade.uniforms.ex.value = g0[0];
    grade.uniforms.sat.value = g0[1];
  },
  clamp(v) {
    const r = roomAt(G.p.x, G.p.z);
    if (r) {
      v.x = max(r.x + 0.5, min(r.x + r.w - 0.5, v.x));
      v.z = max(r.z + 0.5, min(r.z + r.d - 0.5, v.z));
    }
    return v;
  }
};
const solids = () => {
  for (const r of ROOMS) {
    for (let z = 0; z < r.d; z++) for (let x = 0; x < r.w; x++) W.solid[W.idx(r.x + x + 0.5, r.z + z + 0.5)] = 0;
    for (const [a, b, c, d, h] of r.solid) for (let z = b; z < d; z++) for (let x = a; x < c; x++) W.solid[W.idx(r.x + x + 0.5, r.z + z + 0.5)] = h;
  }
};
/* miejsce wejścia obok drzwi, tak by nie zasłonić istniejących punktów */
function sideDoor(d) {
  const t = [-(d.nz || 0), d.nx || 0],
    ok = (x, z) => W.free(x, z, 0.45) && G.spots.every(q => hypot(q.x - x, q.z - z) > (q.r || 2) + 0.9);
  for (const a of [0, 3.6, -3.6, 4.6, -4.6, 6, -6, 8, -8])
    for (const b of [0, 1.5, 3]) {
      const x = d.x + t[0] * a + (d.nx || 0) * b,
        z = d.z + t[1] * a + (d.nz || 0) * b;
      if (ok(x, z)) return { x, z };
    }
  const [x, z] = W.nearFree(d.x + 5, d.z + 5);
  return { x, z };
}
export function setupRooms() {
  solids();
  const open = r => {
    if (r.od === undefined) return 1;
    const h = C.s.t / 60;
    return r.od < r.do ? h >= r.od && h < r.do : h >= r.od || h < r.do;
  };
  for (const r of ROOMS) {
    G.spots.push({
      x: r.x + r.out[0],
      z: r.z + r.out[1],
      r: 1.7,
      room: 1,
      pri: -0.5,
      label: 'Wyjdź',
      fn: leave,
      when: () => (r.fab ? C.s.m >= 16 : !(r.lock && r.lock()))
    });
    const H = r.hubs || (r.hub ? [[r.hub, r.n]] : []);
    H.forEach(([f, n], v) => {
      const h = f();
      if (!h) return;
      const d = sideDoor(h);
      G.spots.push({
        ...d,
        r: 2,
        room: 1,
        pri: -1,
        icon: r.icon,
        name: r.icon && n,
        ic: '#c9b88a',
        label: () => (open(r) ? `Wejdź: ${n}` : `${n}: zamknięte`),
        when: () => (!r.fab || C.s.m >= 16) && (!r.wid || r.wid()),
        fn: () => {
          if (!open(r)) return toast(r.zam || 'Zamknięte');
          if (G.stars && G.time - G.seen < 3) return toast('Nie teraz. Milicja patrzy, gdzie wchodzisz.');
          enter(r.id, v);
        }
      });
    });
  }
}
