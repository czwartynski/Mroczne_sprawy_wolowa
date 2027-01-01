// Sceny 3D pod minigry: tła (pokoje `sc_*`), postacie chwytające przedmioty (odwrotna kinematyka rąk), kamera, iskry i okruchy. Same sceny są w obrazki.js.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { ROOMS, basic, txt } from './rooms.js';
import { person, animate } from './people.js';
import { SCENA, $ } from './ui.js';
const { G } = C,
  PI = Math.PI,
  V3 = THREE.Vector3,
  R = Math.random,
  clamp = C.clamp,
  LT = {};
const SWIATLO = {
  key: { p: [9.5, 4.4, 6], t: [7, 0.8, 1.2], c: '#ffd9a8', i: 60, a: 0.6, n: 1, d: 18 },
  cool: { p: [3, 4, 4], t: [7, 1, 1], c: '#8fb0d8', i: 18, a: 0.7, n: 1, d: 14 },
  pt: { p: [6, 2.4, 2], c: '#ffb060', i: 5, d: 6 },
  hemi: ['#56607a', '#2c241c', 0.6],
  ex: 1.5,
  sat: 0.8
};
const pokoj = (id, x, z, build) =>
  ROOMS.push({
    id: 'sc_' + id,
    n: '',
    x,
    z,
    w: 20,
    d: 30,
    h: 5.6,
    look: [7, 1],
    out: [7, 3],
    lock: () => 1,
    solid: [],
    light: () => (LT[id] ||= structuredClone(SWIATLO)),
    build
  });
const podloga = (k, m, d = 7) => k.bx(m, 20, 0.2, d, 10, -0.2, d / 2, { r: 0, w: 1 }),
  tyl = (k, m, h = 5, z = 0) => k.bx(m, 20, h, 0.3, 10, 0, z - 0.15, { r: 0, w: 1 });
const butelki = (k, x, y, z, n) => {
  for (let i = 0; i < n; i++) {
    const c = ['#3a5a34', '#6a4020', '#8a8f88', '#4a2a1a'][i % 4],
      X = x + i * 0.13;
    k.cy('szklo', 0.036, 0.036, 0.19, X, y, z, { n: 10, c });
    k.cy('szklo', 0.03, 0.013, 0.09, X, y + 0.19, z, { n: 10, c });
  }
};
pokoj('warsztat', 1350, 710, k => {
  basic(k);
  k.tex('beton', 'beton', { c: '#4c4a44', r: 0.5 }, 2.4);
  k.tex('mur', 'tynk', { c: '#6f7468', d: '#54402e', peel: 0.68 }, 2.4);
  k.tex('guma', 'gladkie', { c: '#1a1a1b', r: 0.9 }, 1);
  podloga(k, 'beton');
  tyl(k, 'mur');
  k.bx('drewno', 3.2, 1.3, 0.04, 9.6, 1.35, 0.03, {});
  for (let i = 0; i < 11; i++) {
    const x = 8.2 + i * 0.28;
    k.bx('zelazo', 0.035, 0.24 + (i % 4) * 0.07, 0.02, x, 1.62 + (i % 2) * 0.35, 0.07, {});
    k.cy('zelazo', 0.045, 0.045, 0.02, x, 1.6 + (i % 2) * 0.35, 0.07, { n: 10, rx: PI / 2 });
  }
  k.bx('drewno', 3.4, 0.08, 0.75, 9.6, 0.86, 0.45, {});
  for (const x of [8.05, 11.15]) k.bx('drewno', 0.1, 0.86, 0.6, x, 0, 0.45, {});
  k.bx('zelazo', 0.34, 0.2, 0.2, 10.6, 0.94, 0.4, {});
  k.crate(0.4, 0.25, 0.3, 8.8, 0.94, 0.4);
  for (let i = 0; i < 4; i++) k.to('guma', 0.25, 0.09, 4.1, 0.1 + i * 0.19, 0.55, { rx: PI / 2 });
  k.to('guma', 0.25, 0.09, 4.75, 0.34, 0.3, { rx: -0.25 });
  for (const x of [2.9, 12.6]) {
    k.cy('emalia', 0.28, 0.28, 0.85, x, 0, 0.5, { n: 20 });
    for (const y of [0.25, 0.55]) k.cy('zelazo', 0.29, 0.29, 0.02, x, y, 0.5, { n: 20 });
  }
  k.bx('czarne', 1.9, 1.1, 0.03, 6.2, 1.7, 0.02, {});
  k.em(new THREE.PlaneGeometry(1.76, 0.98), '#2c4468', 0.7, 6.2, 2.25, 0.05);
  for (const x of [5.7, 6.2, 6.7]) k.bx('czarne', 0.04, 1.0, 0.03, x, 1.75, 0.07, {});
  k.bx('czarne', 1.8, 0.04, 0.03, 6.2, 2.24, 0.07, {});
  k.sh(9.6, 0.45, 3.4, 0.7);
});
pokoj('izba', 1350, 750, k => {
  basic(k);
  k.tex('dech', 'deski', { c: '#5c4128', n: 5 }, 1.6);
  k.tex('mur', 'tynk', { c: '#8a7350', d: '#5a4630', peel: 0.8 }, 2.4);
  k.tex('lamp', 'deski', { c: '#4a2f1c', n: 6, joints: 0 }, 1.1);
  podloga(k, 'dech');
  tyl(k, 'mur');
  k.at(0, 0, 0, 0, () => {
    k.bx('lamp', 20, 1.25, 0.05, 10, 0, 0.02, { r: 0, L: 1 });
    k.bx('drewno', 20, 0.07, 0.1, 10, 1.25, 0.04, {});
  });
  k.bx('czarne', 1.3, 1.5, 0.04, 4.4, 1.5, 0.02, {});
  k.em(new THREE.PlaneGeometry(1.14, 1.34), '#26406a', 0.8, 4.4, 2.25, 0.05);
  k.bx('drewno', 0.06, 1.36, 0.05, 4.4, 1.57, 0.08, {});
  k.bx('drewno', 1.16, 0.05, 0.05, 4.4, 2.3, 0.08, {});
  for (const s of [-1, 1])
    k.sf('juta', 12, 6, (u, v) => [4.4 + s * (0.42 + u * 0.42), 3.15 - v * 1.75, 0.15 + Math.sin(u * 20) * 0.03], { c: '#a04030', sz: [0.5, 1.7] });
  k.bx('drewno', 2.3, 0.05, 0.24, 9.9, 1.95, 0.14, {});
  k.bx('drewno', 2.3, 0.05, 0.24, 9.9, 2.45, 0.14, {});
  butelki(k, 8.9, 2, 0.14, 15);
  butelki(k, 8.95, 2.5, 0.14, 9);
  k.pic(
    0.62,
    0.8,
    (g, w, h) => {
      g.fillStyle = '#c9b88a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#7a1c16';
      g.fillRect(0, 0, w, h * 0.24);
      txt(g, 'STYCZEŃ', w / 2, h * 0.13, h * 0.13, '#efe3bd');
      txt(g, '1962', w / 2, h * 0.46, h * 0.3, '#2a2018');
      txt(g, 'GS WOŁÓW', w / 2, h * 0.82, h * 0.1, '#2a2018');
    },
    7.2,
    2.3,
    0.03,
    {}
  );
  k.bx('zelazo', 0.7, 0.95, 0.6, 13.3, 0, 0.45, { r: 0.05 });
  k.cy('zelazo', 0.07, 0.07, 4, 13.3, 0.95, 0.4, { n: 12 });
});
pokoj('cela', 1350, 790, k => {
  basic(k);
  k.tex('beton', 'beton', { c: '#45443f' }, 2);
  k.tex('mur', 'tynk', { c: '#7c8272', d: '#4e4a40', peel: 0.62, dirt: 0.5 }, 2.2);
  k.tex('olej', 'tynk', { c: '#48584c', d: '#6a6450', peel: 0.74, r: 0.4 }, 2.2);
  podloga(k, 'beton');
  /* okno z kratą nad stołem: x 6.3–7.7, y 1.5–2.5 (pręty robi scena krata) */
  for (const [w, h, x, y] of [
    [6.3, 5, 3.15, 0],
    [12.3, 5, 13.85, 0],
    [1.4, 1.5, 7, 0],
    [1.4, 2.5, 7, 2.5]
  ])
    k.bx('mur', w, h, 0.4, x, y, -0.2, { r: 0, w: 1 });
  k.bx('olej', 20, 1.3, 0.02, 10, 0, 0.01, { r: 0, w: 1 });
  k.pic(
    6,
    3,
    (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#0c1424');
      q.addColorStop(1, '#31456a');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e6e2cc';
      g.beginPath();
      g.arc(w * 0.56, h * 0.42, 0.17, 0, 7);
      g.fill();
      g.fillStyle = '#0a0d14';
      g.fillRect(0, h * 0.74, w, h);
      g.fillRect(w * 0.42, h * 0.56, 0.3, 1);
    },
    7,
    2,
    -1.6,
    { e: 1, px: 60 }
  );
  k.bx('beton', 1.5, 0.08, 0.5, 7, 1.43, -0.18, {});
  k.bx('zelazo', 2, 0.06, 0.8, 3.4, 0.45, 0.5, {});
  k.bx('juta', 1.95, 0.13, 0.76, 3.4, 0.5, 0.5, { r: 0.05 });
  k.bx('juta', 0.4, 0.1, 0.6, 2.7, 0.62, 0.5, { r: 0.05, c: '#c9c0a8' });
  for (const x of [2.5, 4.3]) k.bx('zelazo', 0.05, 0.45, 0.7, x, 0, 0.5, {});
  /* drzwi z judaszem */
  k.bx('emalia', 1.05, 2.15, 0.1, 10.6, 0, 0.05, {});
  for (const y of [0.25, 1, 1.9]) k.bx('zelazo', 1.05, 0.07, 0.03, 10.6, y, 0.12, {});
  k.bx('zelazo', 0.34, 0.22, 0.04, 10.6, 1.42, 0.12, {});
  k.tu(
    'rura',
    [
      [0, 2.9, 0.16],
      [13, 2.9, 0.16]
    ],
    0.05,
    {}
  );
});
pokoj('noc', 1420, 590, k => {
  basic(k);
  k.tex('bruk', 'kafle', { c: '#4a4a4c', d: '#26262a', n: 8, r: 0.35 }, 1.6, { env: 0.6 });
  k.tex('mur', 'cegla', { c: '#6a3e30', wap: 0.52, w: '#8c8270' }, 2.4);
  podloga(k, 'bruk', 12);
  tyl(k, 'mur', 6);
  k.bx('drewno', 1.1, 2.15, 0.08, 9.4, 0, 0.02, { r: 0.01 });
  for (const y of [0.25, 1.15]) k.bx('drewno', 0.8, 0.74, 0.03, 9.4, y, 0.08, { r: 0.02, c: '#8a7a66' });
  k.bx('mur', 1.4, 0.18, 0.4, 9.4, 2.2, 0.1, {});
  for (const [x, on] of [
    [4, 1],
    [6.6, 0],
    [12.4, 1]
  ]) {
    k.bx('czarne', 1.1, 1.4, 0.05, x, 1.5, 0.01, {});
    k.em(new THREE.PlaneGeometry(0.96, 1.26), on ? '#e0a050' : '#1c2a3e', on ? 0.8 : 0.5, x, 2.2, 0.045);
    k.bx('biel', 0.05, 1.3, 0.04, x, 1.55, 0.06, {});
    k.bx('biel', 1.0, 0.05, 0.04, x, 2.35, 0.06, {});
    k.bx('mur', 1.3, 0.08, 0.2, x, 1.42, 0.08, {});
  }
  k.cy('czarne', 0.06, 0.04, 3.6, 2.4, 0, 2.2, { n: 10 });
  k.em(new THREE.SphereGeometry(0.16, 14, 10), '#ffd08a', 2.2, 2.4, 3.72, 2.2);
});
pokoj('wieza', 1420, 630, k => {
  basic(k);
  k.tex('dech', 'deski', { c: '#5a4430', n: 5 }, 1.6);
  k.tex('mur', 'cegla', { c: '#6e4534', d: '#3a3430' }, 2.2);
  k.tex('kam', 'beton', { c: '#6a675e' }, 2);
  k.bx('mur', 3.9, 9, 0.3, 7, -0.2, 0, { r: 0, w: 1 });
  for (const x of [5, 9]) k.bx('mur', 0.4, 9, 2.6, x, -0.2, 1.1, { r: 0, w: 1 });
  k.bx('kam', 4.4, 0.25, 2.6, 7, -0.25, 1.1, { r: 0, w: 1 });
  for (const x of [5.95, 8.05]) k.bx('dech', 1.6, 0.12, 2.3, x, 2.75, 1.25, { r: 0, w: 1 });
  k.bx('drewno', 3.7, 0.2, 0.2, 7, 2.55, 0.35, {});
  k.bx('drewno', 3.7, 0.2, 0.22, 7, 5.1, 1.2, {});
  for (const s of [-1, 1]) k.bx('drewno', 0.16, 2.4, 0.16, 7 + s * 1.6, 2.8, 1.2, {});
  for (const s of [-1, 1]) {
    k.em(new THREE.PlaneGeometry(0.6, 1.1), '#3a5684', 0.9, 7 + s * 1.05, 4.2, 0.17);
    for (let i = 0; i < 4; i++) k.bx('drewno', 0.62, 0.05, 0.08, 7 + s * 1.05, 3.72 + i * 0.28, 0.2, { rx: 0.5 });
  }
  for (let y = 0.3; y < 2.8; y += 0.3) k.bx('drewno', 0.42, 0.035, 0.05, 8.35, y, 0.3, {});
  for (const e of [-0.22, 0.22]) k.bx('drewno', 0.05, 3, 0.05, 8.35 + e, 0, 0.3, {});
  k.cy('mosiadz', 0.05, 0.05, 0.02, 6, 1.5, 0.18, { n: 12, rx: PI / 2 });
});
pokoj('piwnica', 1420, 670, k => {
  basic(k);
  k.tex('cegla', 'cegla', { c: '#6a4436' }, 1.8);
  k.tex('beton', 'beton', { c: '#55534c' }, 2);
  k.tex('kaf', 'kafle', { c: '#8a8470', d: '#3a352c', n: 4, mode: 1, r: 0.3 }, 1.4, { env: 1 });
  k.tex('mur', 'tynk', { c: '#7c8a78', d: '#5a4c3a', peel: 0.8 }, 2.4);
  k.tex('stal', 'blacha', { c: '#5c6468', r: 0.35, rust: 0.95 }, 1.5, { metal: 0.7, env: 1 });
  podloga(k, 'beton', 2.6);
  k.bx('cegla', 20, 2.6, 0.3, 10, 0, -0.15, { r: 0, w: 1 });
  for (const x of [3.2, 11]) k.bx('cegla', 0.5, 2.6, 1.6, x, 0, 0.8, { r: 0, w: 1 });
  k.bx('beton', 5.9, 0.34, 2.4, 2.95, 2.56, 1.2, { r: 0, w: 1 });
  k.bx('beton', 12, 0.34, 2.4, 14, 2.56, 1.2, { r: 0, w: 1 });
  k.bx('beton', 2.2, 0.34, 0.5, 7, 2.56, 0.25, { r: 0, w: 1 });
  k.bx('mur', 20, 2.6, 0.3, 10, 2.9, -0.15, { r: 0, w: 1 });
  /* na górze skarbiec: regał z workami i sejf */
  for (const y of [3.3, 3.9, 4.5]) k.bx('zelazo', 2.6, 0.04, 0.5, 4.2, y, 0.35, {});
  for (const x of [2.95, 5.45]) k.bx('zelazo', 0.05, 2, 0.5, x, 2.9, 0.35, {});
  for (let i = 0; i < 5; i++) k.sack(3.2 + i * 0.5, 3.34, 0.35, 0.3);
  for (let i = 0; i < 9; i++) k.bx('plain', 0.2, 0.09, 0.12, 3.2 + i * 0.25, 3.94, 0.35, { c: '#8a9a78' });
  k.bx('stal', 1.15, 1.7, 0.8, 10, 2.9, 0.45, { r: 0.03 });
  k.cy('mosiadz', 0.14, 0.14, 0.05, 10, 3.75, 0.88, { n: 20, rx: PI / 2 });
  k.pic(1.5, 0.3, (g, w, h) => ((g.fillStyle = '#5a1410'), g.fillRect(0, 0, w, h), txt(g, 'SKARBIEC', w / 2, h / 2, h * 0.66, '#efe3bd')), 7, 4.75, 0.02, {});
  k.cy('drewno', 0.28, 0.28, 0.8, 4.4, 0, 0.5, { n: 18 });
  k.sack(9.7, 0, 0.5, 0.6);
  for (let i = 0; i < 10; i++) k.bx('cegla', 0.24, 0.07, 0.12, 5.4 + ((i * 37) % 10) * 0.1, (i % 3) * 0.07, 0.3 + ((i * 13) % 9) * 0.05, { ry: i });
});
pokoj('plener', 1420, 710, k => {
  basic(k);
  k.tex('trawa', 'tkanina', { c: '#4a5a2e' }, 0.6);
  k.bx('trawa', 20, 0.1, 8, 10, -0.1, 0, { r: 0, w: 1 });
  k.pic(
    40,
    9,
    (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#34445c');
      q.addColorStop(0.75, '#8a7868');
      q.addColorStop(1, '#a08468');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#3e4a3e';
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 0.5) g.lineTo(x, h - 1.9 - Math.sin(x * 0.35) * 0.3 - Math.sin(x * 1.3) * 0.12);
      g.lineTo(w, h);
      g.fill();
      g.fillStyle = '#28322a';
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 0.3) g.lineTo(x, h - 1.3 - Math.abs(Math.sin(x * 2.7)) * 0.3 - Math.sin(x * 0.6) * 0.15);
      g.lineTo(w, h);
      g.fill();
    },
    10,
    3.4,
    -3.8,
    { e: 1, px: 24 }
  );
});

/* ---------- materiały i bryły ---------- */
const MT = new Map();
export const mat = (c, r = 0.8, m = 0, e = 0) => {
  const k = c + r + m + e;
  if (!MT.has(k)) MT.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...(e ? { emissive: c, emissiveIntensity: e } : {}) }));
  return MT.get(k);
};
export const swieci = (c, k = 2) => {
  const q = 'B' + c + k;
  if (!MT.has(q)) MT.set(q, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }));
  return MT.get(q);
};
export const obraz = (w, h, rys, o = {}) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  rys(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, side: THREE.DoubleSide, ...o });
  m.userData.wlasny = 1;
  return { m, g, t };
};
/* ruch po punktach: kl(x, [[x0, v0], [x1, v1]…]) */
export const kl = (x, L) => {
  if (x <= L[0][0]) return L[0][1];
  for (let i = 1; i < L.length; i++)
    if (x < L[i][0]) {
      let t = (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0]);
      t = t * t * (3 - 2 * t);
      return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * t;
    }
  return L.at(-1)[1];
};
export const v3 = (x, y, z) => new V3(x, y, z);
/* ---------- ręka do celu ---------- */
const cel = new V3(),
  d = new V3(),
  h = new V3(),
  e1 = new V3(),
  e2 = new V3(),
  e3 = new V3(),
  f1 = new V3(),
  f2 = new V3(),
  f3 = new V3(),
  M1 = new THREE.Matrix4(),
  M2 = new THREE.Matrix4(),
  OX = new V3(1, 0, 0);
function reka(u, i, cel, pol) {
  const [B, K, A] = u.A[i],
    P = B.parent;
  P.updateWorldMatrix(true, false);
  P.worldToLocal(d.copy(cel)).sub(B.position);
  const a = K.position.length(),
    b = A.position.length() + 0.07,
    dl = d.length(),
    c = clamp(dl, 0.14, (a + b) * 0.992),
    fi = -Math.acos(clamp((c * c - a * a - b * b) / (2 * a * b), -1, 1));
  K.rotation.set(fi, 0, 0);
  A.rotation.set(0, 0, 0);
  h.copy(A.position).setLength(b).applyAxisAngle(OX, fi).add(K.position);
  e1.copy(h).normalize();
  e2.copy(K.position).addScaledVector(e1, -K.position.dot(e1)).normalize();
  e3.crossVectors(e1, e2);
  f1.copy(d).normalize();
  pol ? f2.fromArray(pol) : f2.set(i ? 0.45 : -0.45, -1, -0.25);
  f2.addScaledVector(f1, -f2.dot(f1)).normalize();
  f3.crossVectors(f1, f2);
  B.quaternion.setFromRotationMatrix(M2.makeBasis(f1, f2, f3).multiply(M1.makeBasis(e1, e2, e3).transpose()));
  return Math.max(0, dl - c);
}
/* ---------- scena ---------- */
export const OBRAZY = {};
class Scena {
  constructor(nazwa, o) {
    this.o = o;
    this.t = 0;
    this.a = 9;
    this.ok = 1;
    this.n = 0;
    this.trafien = 0;
    this.L = [];
    this.brak = 0;
    this.g = new THREE.Group();
    this.st = { p: 0, v: 0, traf: ok => this.traf(ok), koniec: null, sc: this };
    this.rob = OBRAZY[nazwa](this, o || {});
  }
  /* które tło i światła */
  tlo(id, sw = {}) {
    const r = ROOMS.find(r => r.id === 'sc_' + id),
      L = (LT[id] ||= {});
    Object.assign(L, structuredClone(SWIATLO), structuredClone(sw));
    this.sw = L;
    this.x0 = r.x;
    this.z0 = r.z;
    this.g.position.set(r.x, 0, r.z);
    C.scene.add(this.g);
  }
  /* kadr: środek, szerokość i wysokość tego, co musi być widać, kierunek do kamery */
  kadr(t, w, wys, k = [0, 0.15, 1], f = 36) {
    this.kam = { t, w, wys, k, f };
  }
  add(geo, m, x = 0, y = 0, z = 0, o = {}) {
    const q = geo.isObject3D ? geo : new THREE.Mesh(geo, m);
    q.position.set(x, y, z);
    if (o.r) q.rotation.set(...o.r);
    q.traverse(e => {
      if (e.isMesh) e.castShadow = e.receiveShadow = !o.bez;
    });
    (o.do || this.g).add(q);
    return q;
  }
  bx(w, hh, dd, m, x, y, z, o) {
    return this.add(new THREE.BoxGeometry(w, hh, dd), m, x, y, z, o);
  }
  cy(r0, r1, hh, m, x, y, z, o = {}) {
    return this.add(new THREE.CylinderGeometry(r1, r0, hh, o.n || 18, 1, !!o.otw), m, x, y, z, o);
  }
  gr(x = 0, y = 0, z = 0, o) {
    return this.add(new THREE.Group(), null, x, y, z, o);
  }
  /* lina, kabel: walec od A do B ustawiany co klatkę */
  miedzy(q, A, B) {
    q.position.copy(A).add(B).multiplyScalar(0.5);
    q.scale.y = A.distanceTo(B);
    q.quaternion.setFromUnitVectors(f1.set(0, 1, 0), f2.copy(B).sub(A).normalize());
  }
  /* postać: poza = poza dla animate; r = cele dłoni (V3 w scenie), cialo(u) = poprawki po animacji */
  os(wyg, x, z, ry = 0, poza = {}) {
    const m = person(wyg),
      q = { m, u: m.userData, x, y: 0, z, ry, poza, v: 0, r: [null, null], pol: [null, null], pies: [0, 0], cialo: null };
    this.g.add(m);
    this.L.push(q);
    return q;
  }
  ja(x, z, ry, poza) {
    return this.os({ ...C.LOOKS[C.s.look], ...(C.s.wl || {}), long: 0 }, x, z, ry, poza);
  }
  /* klęka na prawe kolano; po = pochylenie tułowia */
  kleka(q, po = 0.3) {
    q.cialo = u => {
      u.hips.position.y = 0.52;
      u.hips.rotation.set(0.1, 0, 0);
      u.chest.rotation.set(typeof po === 'function' ? po() : po, 0, 0);
      u.L[0][0].rotation.set(-1.55, 0, -0.12);
      u.L[0][1].rotation.set(1.5, 0, 0);
      u.L[0][2].rotation.set(0, 0, 0);
      u.L[1][0].rotation.set(0.12, 0, 0.06);
      u.L[1][1].rotation.set(1.5, 0, 0);
      u.L[1][2].rotation.set(0.6, 0, 0);
    };
  }
  pyl(x, y, z, n = 10, c = '#8a7a60', sila = 1, s = 0.02, swiec = 0) {
    const N = 90;
    if (!this.lot) {
      this.lot = {};
      this.li = {};
    }
    const k = swiec ? 1 : 0;
    if (!this.lot[k]) {
      const q = new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(1, 0),
        k ? new THREE.MeshBasicMaterial() : new THREE.MeshStandardMaterial({ roughness: 1 }),
        N
      );
      q.frustumCulled = false;
      q.material.userData.wlasny = 1;
      this.g.add(q);
      M1.makeScale(0, 0, 0);
      for (let i = 0; i < N; i++) {
        q.setMatrixAt(i, M1);
        q.setColorAt(i, new THREE.Color(1, 1, 1));
      }
      this.lot[k] = { q, P: Array.from({ length: N }, () => ({ z: 0 })), i: 0 };
    }
    const L = this.lot[k],
      kol = new THREE.Color(c).multiplyScalar(swiec || 1);
    for (let j = 0; j < n; j++) {
      const i = L.i++ % N;
      L.P[i] = {
        x,
        y,
        z,
        a: (R() - 0.5) * 2.4 * sila,
        b: (R() * 1.8 + 0.3) * sila,
        c: (R() - 0.3) * 1.6 * sila,
        s: s * (0.5 + R()),
        zy: swiec ? 0.35 + R() * 0.3 : 1.6
      };
      L.q.setColorAt(i, kol);
    }
    L.q.instanceColor.needsUpdate = true;
  }
  traf(ok = 1) {
    this.a = 0;
    this.ok = ok ? 1 : 0;
    this.n++;
    if (ok) this.trafien++;
  }
  krok(dt) {
    this.t += dt;
    this.a += dt;
    this.rob(dt, this.st);
    this.g.updateMatrixWorld(true);
    for (const q of this.L) {
      q.m.position.set(q.x, 0, q.z);
      q.m.rotation.y = q.ry;
      animate(q.m, dt, q.v, q.poza);
      q.m.position.y = q.y + (q.m.position.y || 0);
      q.cialo?.(q.u);
      q.m.updateMatrixWorld(true);
      for (const i of [0, 1]) {
        if (q.pies[i]) {
          q.u.dl[i].scale.setScalar(0.001);
          q.u.pi[i].scale.setScalar(1);
        }
        if (q.r[i] && !q.luz) {
          const b = reka(q.u, i, cel.copy(q.r[i]).add(this.g.position), q.pol[i]);
          (q.br ||= [0, 0])[i] = Math.max(q.br[i], b);
          this.brak = Math.max(this.brak, b);
        }
      }
    }
    if (this.lot)
      for (const k in this.lot) {
        const { q, P } = this.lot[k];
        P.forEach((p, i) => {
          if (!p.zy) return;
          p.zy = Math.max(0, p.zy - dt);
          p.b -= 9.8 * dt;
          p.x += p.a * dt;
          p.y += p.b * dt;
          p.z += p.c * dt;
          if (p.y < 0.01) {
            p.y = 0.01;
            p.a = p.b = p.c = 0;
          }
          const s = p.s * Math.min(1, p.zy * 5);
          M1.makeScale(s, s, s).setPosition(p.x, p.y, p.z);
          q.setMatrixAt(i, M1);
        });
        q.instanceMatrix.needsUpdate = true;
      }
  }
  kamera(c) {
    const { t, w, wys, k, f: fov } = this.kam,
      pion = c.aspect < 1,
      f = pion ? fov * 1.3 : fov,
      tg = Math.tan((f * PI) / 360),
      D = Math.min(24, Math.max((w * (pion ? 0.8 : 1)) / 2 / (tg * c.aspect), wys / 2 / (tg * (pion ? 0.6 : 0.68)))),
      y = t[1] - D * tg * (pion ? 0.26 : 0.3);
    if (c.fov !== f) {
      c.fov = f;
      c.updateProjectionMatrix();
    }
    d.fromArray(k).normalize();
    c.up.set(0, 1, 0);
    c.position.set(this.x0 + t[0] + d.x * D + Math.sin(this.t * 0.4) * 0.02 * D * 0.3, Math.max(0.1, y + d.y * D), this.z0 + t[2] + d.z * D);
    c.lookAt(this.x0 + t[0], y, this.z0 + t[2]);
  }
  precz() {
    C.scene.remove(this.g);
    this.g.traverse(e => {
      e.geometry?.dispose?.();
      e.skeleton?.dispose();
      if (e.material?.userData?.wlasny) {
        e.material.map?.dispose();
        e.material.dispose();
      }
    });
  }
}
const zgas = async fn => {
  const f = $('#fade').style;
  f.opacity = 1;
  await C.wait(420);
  try {
    return await fn();
  } finally {
    await C.wait(60);
    f.opacity = 0;
  }
};
/* ui.js woła to przy minigrze, która ma scenę; null = gra toczy się na samym pasku */
SCENA.start = async ([nazwa, o]) => {
  let sc = null,
    raf = 0;
  const stara = G.cine;
  await zgas(async () => {
    await import('./obrazki.js');
    sc = new Scena(nazwa, o);
    sc.krok(0.016);
    G.cine = c => sc.kamera(c);
    document.body.classList.add('kopanie');
  });
  let last = performance.now();
  const petla = t => {
    const dt = clamp((t - last) / 1000, 0, 0.05);
    last = t;
    sc.krok(dt);
    raf = requestAnimationFrame(petla);
  };
  raf = requestAnimationFrame(petla);
  return {
    st: sc.st,
    koniec: () =>
      zgas(async () => {
        cancelAnimationFrame(raf);
        G.cine = stara || null;
        document.body.classList.remove('kopanie');
        sc.precz();
      })
  };
};
