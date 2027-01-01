// Pojazdy z epoki poza osobówkami: ciężarówka, autobus, motocykl, rower, ciągnik i furmanka z kobyłą. Ten sam układ userData co w models.car.
import * as THREE from 'three';
import { mergeGeometries } from './lib/addons/utils/BufferGeometryUtils.js';
const { PI } = Math,
  M4 = (x, y, z, a = 0, b = 0, c = 0, sx = 1, sy = 1, sz = 1) =>
    new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(a, b, c)), new THREE.Vector3(sx, sy, sz));
/* L, W: pół długości i szerokości; sp: tempo w ruchu; vm: prędkość gracza; m: masa; bez: bez silnika; otw: kierowca na widoku [x, y, z] */
export const POJ = {
  ciezarowka: { n: 'Ciężarówka Star 20', L: 2.95, W: 1.05, sp: 8, vm: 17, m: 2.6, ku: ['#4e5a4c', '#5a4632', '#3f5160', '#6a5a3a'], cena: 420, skrz: 8 },
  straz: { n: 'Star 20, wóz strażacki', L: 3.1, W: 1.08, sp: 9, vm: 21, m: 2.8, ku: ['#8f1710'], cena: 380, skrz: 4 },
  autobus: { n: 'Autobus San, pusty jak obietnica', L: 4.1, W: 1.15, sp: 7.5, vm: 16, m: 3.2, ku: ['#8a2a20', '#2f5a6a', '#8a6a2a'], cena: 500, skrz: 8 },
  motor: {
    n: 'Junak M10, pali na dwa kopnięcia',
    L: 1.05,
    W: 0.36,
    sp: 11,
    vm: 26,
    m: 0.35,
    ku: ['#1a1a1c', '#5a1614', '#22303a'],
    cena: 190,
    skrz: 1,
    otw: [0, 0.24, -0.12]
  },
  rower: {
    n: 'Rower, stary jak droga',
    L: 0.92,
    W: 0.3,
    sp: 4.6,
    vm: 8.5,
    m: 0.15,
    ku: ['#1c2a22', '#2a2a30', '#5a2a22', '#5a5a4a'],
    cena: 45,
    skrz: 1,
    bez: 1,
    otw: [0, 0.4, -0.2]
  },
  ciagnik: {
    n: 'Ursus C-45. Jeden cylinder, sześć ulic hałasu',
    L: 1.6,
    W: 0.88,
    sp: 4.6,
    vm: 7.5,
    m: 2.4,
    ku: ['#5a6a4a', '#6a4a3a', '#4a5a6a'],
    cena: 360,
    skrz: 2,
    otw: [0, 0.5, -0.95]
  },
  furmanka: {
    n: 'Furmanka z kobyłą Baśką',
    L: 2.75,
    W: 0.85,
    sp: 2.9,
    vm: 6.5,
    m: 1.3,
    ku: ['#5a3a22', '#3a2a1e', '#7a5a3a', '#6a6660'],
    cena: 150,
    skrz: 6,
    bez: 1,
    otw: [0, 0.52, -0.62]
  }
};
export const NAZWY = Object.fromEntries(Object.entries(POJ).map(([k, v]) => [k, v.n]));
let tr, szk;
const mat = () => {
  if (tr) return;
  tr = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.12 });
  szk = new THREE.MeshStandardMaterial({ color: '#1c2626', roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.34, depthWrite: false });
};
const bud = () => {
  const L = [],
    add = (g, c, m) => {
      g = g.index ? g.toNonIndexed() : g;
      g.deleteAttribute('uv');
      if (m) g.applyMatrix4(m);
      const q = new THREE.Color(c),
        n = g.attributes.position.count,
        a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) q.toArray(a, i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      L.push(g);
    };
  return {
    b: (w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0, sg = 1) => add(new THREE.BoxGeometry(w, h, d, sg, sg, sg * 2), c, M4(x, y, z, rx, ry, rz)),
    /* walec: oś y, chyba że obrót */ c: (r, l, x, y, z, c, rx = 0, rz = 0, r2 = r, s = 10) =>
      add(new THREE.CylinderGeometry(r2, r, l, s), c, M4(x, y, z, rx, 0, rz)),
    s: (x, y, z, sx, sy, sz, c, rx = 0) => add(new THREE.SphereGeometry(1, 12, 9), c, M4(x, y, z, rx, 0, 0, sx, sy, sz)),
    t: (r, q, x, y, z, c, ry = PI / 2, arc = PI * 2, rx = 0, rz = 0) => add(new THREE.TorusGeometry(r, q, 5, 20, arc), c, M4(x, y, z, rx, ry, rz)),
    /* rura od punktu do punktu */ r: (a, b, q, c, s = 6) => {
      const A = new THREE.Vector3(...a),
        D = new THREE.Vector3(...b).sub(A),
        l = D.length(),
        g = new THREE.CylinderGeometry(q, q, l, s);
      g.translate(0, l / 2, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()));
      g.translate(A.x, A.y, A.z);
      add(g, c);
    },
    g: add,
    ok: () => mergeGeometries(L)
  };
};
const CZ = '#121212',
  CH = '#a9aaa8',
  DR = '#5a4630',
  DR2 = '#4a3826',
  GU = '#0e0e0e';
/* koło: pełne z felgą, szprychowe albo drewniane z obręczą */
const kolo = (r, w, st, fe) => {
  const q = bud();
  if (st) {
    q.t(r - w * 0.5, w * 0.5, 0, 0, 0, st === 2 ? '#3a3632' : GU);
    if (st === 2) q.t(r - w * 1.3, w * 0.6, 0, 0, 0, DR);
    for (let i = 0; i < (st === 2 ? 5 : 7); i++) {
      const a = (i * PI) / (st === 2 ? 5 : 7),
        R = r - w;
      q.r([0, Math.cos(a) * R, Math.sin(a) * R], [0, -Math.cos(a) * R, -Math.sin(a) * R], st === 2 ? 0.025 : 0.006, st === 2 ? DR : CH, 4);
    }
    q.c(st === 2 ? 0.09 : 0.035, st === 2 ? 0.22 : 0.12, 0, 0, 0, st === 2 ? DR2 : CH, 0, PI / 2);
  } else {
    q.c(r, w, 0, 0, 0, GU, 0, PI / 2, r, 18);
    q.c(r * 0.58, w + 0.02, 0, 0, 0, fe, 0, PI / 2, r * 0.58, 14);
    q.c(r * 0.2, w + 0.08, 0, 0, 0, CZ, 0, PI / 2);
  }
  return q.ok();
};
/* szoferka jest pusta w środku: progi, słupki, dach; przez szyby widać kanapę i ludzi */
const szoferka = (q, c) => {
  q.b(1.84, 0.14, 1.2, 0, 1.65, 1.06, c);
  q.b(1.84, 0.13, 1.2, 0, 2.32, 1.06, c);
  for (const s of [1, -1]) {
    q.b(0.05, 0.56, 0.06, s * 0.89, 1.98, 1.63, c);
    q.b(0.09, 0.56, 0.26, s * 0.875, 1.98, 0.59, c);
    q.b(0.36, 0.56, 0.05, s * 0.73, 1.98, 0.485, c);
  }
  q.b(0.03, 0.56, 0.04, 0, 1.98, 1.64, c);
  q.b(1.66, 0.42, 0.14, 0, 1.9, 0.62, '#4a3222', -0.12);
  q.b(1.6, 0.02, 0.9, 0, 1.63, 1.05, '#14110e');
  q.b(1.66, 0.14, 0.12, 0, 1.68, 1.56, '#3a382f');
};
/* nadwozie autobusu: zaokrąglony obrys razy wysokości; komórki okien trafiają do szyb, reszta do blachy z obu stron */
const karoseria = (q, g, c, K, okno) => {
  const W2 = 1.12,
    L2 = 4,
    R = 0.52,
    P = [],
    zk = [L2 - R, ...Array.from({ length: 6 }, (_, i) => [okno(i) + 0.49, okno(i) - 0.49]).flat(), -(L2 - R)],
    xk = [0.6, 0.32, 0.045, -0.045, -0.32, -0.6],
    luk = (cx, cz, a0) => {
      for (let i = 1; i < 8; i++) {
        const a = a0 + (i / 8) * (PI / 2);
        P.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R, Math.cos(a), Math.sin(a)]);
      }
    };
  /* obrys od lewego przodu: bok lewy do tyłu, tył, bok prawy, przód */
  for (const z of zk) P.push([W2, z, 1, 0]);
  luk(W2 - R, -(L2 - R), 0);
  for (let i = P.length - 7; i < P.length; i++) P[i] = [W2 - R + P[i][2] * R, -(L2 - R) - P[i][3] * R, P[i][2], -P[i][3]];
  for (const x of xk) P.push([x, -L2, 0, -1]);
  for (let i = 1; i < 8; i++) {
    const a = PI / 2 - (i / 8) * (PI / 2);
    P.push([-(W2 - R) - Math.cos(a) * R, -(L2 - R) - Math.sin(a) * R, -Math.cos(a), -Math.sin(a)]);
  }
  for (const z of [...zk].reverse()) P.push([-W2, z, -1, 0]);
  for (let i = 1; i < 8; i++) {
    const a = (i / 8) * (PI / 2);
    P.push([-(W2 - R) - Math.cos(a) * R, L2 - R + Math.sin(a) * R, -Math.cos(a), Math.sin(a)]);
  }
  for (const x of [...xk].reverse()) P.push([x, L2, 0, 1]);
  luk(W2 - R, L2 - R, 0);
  P.splice(-7, 7, ...P.slice(-7).reverse());
  /* wysokość, cofnięcie do środka, pochylenie normalnej w górę */
  const H = [
      [0.5, 0.05, -0.3],
      [0.66, 0, 0],
      [1.42, 0, 0],
      [1.54, 0.015, 0.1],
      [2.13, 0.06, 0.12],
      [2.26, 0.1, 0.45],
      [2.38, 0.19, 0.9],
      [2.47, 0.34, 1.9],
      [2.52, 0.52, 5]
    ],
    V = (p, [y, d, n]) => {
      const k = Math.max(0, Math.min(1, (p[1] - 2.9) / 0.9));
      return [p[0] - p[2] * d, y, p[1] - p[3] * d - Math.max(0, y - 1.42) * 0.2 * k, ...new THREE.Vector3(p[2], n, p[3]).normalize().toArray()];
    },
    siatka = F => {
      const p = [],
        n = [];
      for (const [A, B, C_, D] of F)
        for (const v of [A, B, C_, A, C_, D]) {
          p.push(v[0], v[1], v[2]);
          n.push(v[3], v[4], v[5]);
        }
      const o = new THREE.BufferGeometry();
      o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      return o;
    },
    dol = [],
    gora = [],
    wew = [],
    sz = [],
    pas = [],
    N = P.length;
  const szyba = (a, b) => {
    const mx = (a[0] + b[0]) / 2,
      mz = (a[1] + b[1]) / 2;
    if (Math.abs(mx) > W2 - 0.01) return [0, 1, 2, 3, 4, 5].some(i => Math.abs(mz - okno(i)) < 0.48);
    return mz > 0 ? Math.abs(mx) > 0.05 && mz > 3.62 : Math.abs(mx) > 0.05 && Math.abs(mx) < 0.9;
  };
  for (let i = 0; i < N; i++) {
    const a = P[i],
      b = P[(i + 1) % N];
    for (let h = 0; h < H.length - 1; h++) {
      const f = [V(a, H[h]), V(b, H[h]), V(b, H[h + 1]), V(a, H[h + 1])];
      if (h === 3 && szyba(a, b)) {
        sz.push(f);
        continue;
      }
      (h < 2 ? dol : gora).push(f);
      if (h > 0) wew.push([f[1], f[0], f[3], f[2]].map(v => [v[0] - v[3] * 0.03, v[1], v[2] - v[5] * 0.03, -v[3], -v[4], -v[5]]));
    }
    const k = V(a, H.at(-1)),
      l = V(b, H.at(-1)),
      s = v => [0, 2.57, v[2] * 0.86, 0, 1, 0],
      e = v => [v[0], v[1], v[2], 0, 1, 0];
    gora.push([e(k), e(l), s(l), s(k)]);
    wew.push([e(l), e(k), s(k), s(l)].map(v => [v[0], v[1] - 0.03, v[2], 0, -1, 0]));
    const w = (v, y) => [v[0] + v[2] * 0.012, y, v[1] + v[3] * 0.012, v[2], 0, v[3]];
    pas.push([w(a, 1.395), w(b, 1.395), w(b, 1.445), w(a, 1.445)]);
  }
  q.g(siatka(dol), c);
  q.g(siatka(gora), K);
  q.g(siatka(wew), '#a89f86');
  q.g(siatka(pas), CH);
  g.g(siatka(sz), CZ);
};
const RY = {
  straz(c) {
    const q = bud(),
      g = bud();
    q.b(0.8, 0.18, 5.6, 0, 0.62, -0.1, CZ);
    q.b(1.9, 1.0, 1.35, 0, 1.12, 1.15, c, 0, 0, 0, 3);
    szoferka(q, c);
    q.b(1.9, 0.07, 1.32, 0, 2.42, 1.06, c);
    q.b(1.15, 0.72, 1.05, 0, 1.06, 2.32, c, 0, 0, 0, 3);
    q.b(1.0, 0.1, 1.0, 0, 1.45, 2.3, c, -0.04);
    for (let i = 0; i < 6; i++) q.b(0.84, 0.035, 0.03, 0, 0.8 + i * 0.1, 2.86, CH);
    for (const s of [1, -1]) {
      q.b(0.44, 0.1, 1.25, s * 0.8, 0.98, 2.2, c, 0.1, 0, 0, 2);
      q.s(s * 0.74, 1.13, 2.72, 0.16, 0.16, 0.14, c);
      q.b(0.4, 0.08, 0.5, s * 0.82, 0.62, 1.3, CZ);
      q.r([s * 0.95, 1.6, 1.68], [s * 1.18, 1.75, 1.74], 0.012, CZ);
      q.b(0.02, 0.24, 0.16, s * 1.2, 1.78, 1.74, CZ);
    }
    const B = '#e9e2cf',
      AL = '#9ea19e';
    q.b(2.1, 0.12, 0.14, 0, 0.62, 2.92, CH);
    q.b(2.1, 1.36, 3.25, 0, 1.5, -1.25, c, 0, 0, 0, 3);
    q.b(2.13, 0.09, 3.28, 0, 1.24, -1.25, B);
    q.b(1.93, 0.08, 1.38, 0, 1.52, 1.15, B);
    q.b(2.16, 0.05, 3.3, 0, 2.2, -1.25, CH);
    for (const s of [1, -1]) {
      for (let i = 0; i < 3; i++) {
        q.b(0.03, 0.74, 0.92, s * 1.06, 1.72, -0.28 - i * 1.0, '#8d8f8c');
        for (let j = 0; j < 6; j++) q.b(0.04, 0.015, 0.9, s * 1.065, 1.42 + j * 0.12, -0.28 - i * 1.0, '#5c5e5c');
        q.b(0.05, 0.04, 0.2, s * 1.08, 1.33, -0.28 - i * 1.0, CH);
      }
      q.r([s * 0.42, 2.42, -2.95], [s * 0.42, 2.62, 1.0], 0.035, DR);
      q.r([s * 0.3, 2.52, -2.9], [s * 0.3, 2.72, 0.7], 0.03, DR);
      q.b(0.3, 0.06, 3.1, s * 0.98, 0.78, -1.25, AL);
    }
    for (let i = 0; i < 13; i++) q.r([-0.42, 2.435 + i * 0.0148, -2.75 + i * 0.29], [0.42, 2.435 + i * 0.0148, -2.75 + i * 0.29], 0.018, DR);
    q.c(0.36, 0.5, 0, 1.55, -3.02, '#3a3632', 0, PI / 2);
    q.t(0.38, 0.03, 0.27, 1.55, -3.02, CH);
    q.t(0.38, 0.03, -0.27, 1.55, -3.02, CH);
    q.c(0.06, 0.2, 0.7, 1.2, -2.95, CH, PI / 2);
    q.s(-0.62, 1.32, 2.86, 0.12, 0.12, 0.1, CH);
    q.r([0.86, 2.36, -0.4], [0.86, 2.36, -2.4], 0.07, '#7a1410');
    g.b(1.62, 0.56, 0.04, 0, 1.98, 1.67, CZ);
    for (const s of [1, -1]) g.b(0.03, 0.52, 0.84, s * 0.925, 1.99, 1.12, CZ);
    return {
      b: q.ok(),
      g: g.ok(),
      k: [
        [0.46, 0.24, 0, c, 0.82, 1.95],
        [0.46, 0.4, 0, c, 0.82, -1.7]
      ],
      l: [0.74, 1.13, 2.87, 0.13],
      t: [0.8, 0.85, -2.88],
      nap: ['STRAŻ', 1.085, 1.98, 0.5]
    };
  },
  ciezarowka(c) {
    const q = bud(),
      g = bud();
    q.b(0.8, 0.18, 5.6, 0, 0.62, -0.1, CZ);
    q.b(1.9, 1.0, 1.35, 0, 1.12, 1.15, c, 0, 0, 0, 3);
    szoferka(q, c);
    q.b(1.9, 0.07, 1.32, 0, 2.42, 1.06, c);
    q.b(1.15, 0.72, 1.05, 0, 1.06, 2.32, c, 0, 0, 0, 3);
    q.b(1.0, 0.1, 1.0, 0, 1.45, 2.3, c, -0.04);
    for (let i = 0; i < 6; i++) q.b(0.84, 0.035, 0.03, 0, 0.8 + i * 0.1, 2.86, CH);
    for (const s of [1, -1]) {
      q.b(0.44, 0.1, 1.25, s * 0.8, 0.98, 2.2, c, 0.1, 0, 0, 2);
      q.s(s * 0.74, 1.13, 2.72, 0.16, 0.16, 0.14, c);
      q.b(0.4, 0.08, 0.5, s * 0.82, 0.62, 1.3, CZ);
      q.r([s * 0.95, 1.6, 1.68], [s * 1.18, 1.75, 1.74], 0.012, CZ);
      q.b(0.02, 0.24, 0.16, s * 1.2, 1.78, 1.74, CZ);
    }
    q.b(2.1, 0.12, 0.14, 0, 0.62, 2.92, CZ);
    q.b(2.1, 0.1, 3.2, 0, 0.92, -1.25, DR2);
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) q.b(0.05, 0.17, 3.2, s * 1.03, 1.08 + i * 0.2, -1.25, i % 2 ? DR : DR2);
    for (const z of [-2.83, 0.33]) for (let i = 0; i < 3; i++) q.b(2.06, 0.17, 0.05, 0, 1.08 + i * 0.2, z, i % 2 ? DR2 : DR);
    for (const s of [1, -1]) for (const z of [-2.7, -1.25, 0.2]) q.b(0.06, 0.72, 0.08, s * 1.07, 1.22, z, CZ);
    for (const [x, z, y, k] of [
      [-0.5, -2.2, 1.24, '#6a5638'],
      [0.35, -1.9, 1.24, '#5a4a32'],
      [-0.3, -1.1, 1.24, '#6a5a44']
    ])
      q.b(0.72, 0.5, 0.66, x, y, z, k, 0, x * 0.3);
    q.s(0.5, 1.2, -0.6, 0.42, 0.28, 0.34, '#7a6c50');
    g.b(1.62, 0.56, 0.04, 0, 1.98, 1.67, CZ);
    for (const s of [1, -1]) g.b(0.03, 0.52, 0.84, s * 0.925, 1.99, 1.12, CZ);
    g.b(1.1, 0.34, 0.03, 0, 2.02, 0.45, CZ);
    return {
      b: q.ok(),
      g: g.ok(),
      k: [
        [0.46, 0.24, 0, '#5a5a50', 0.82, 1.95],
        [0.46, 0.4, 0, '#5a5a50', 0.82, -1.7]
      ],
      l: [0.74, 1.13, 2.87, 0.13],
      t: [0.8, 0.85, -2.88]
    };
  },
  autobus(c) {
    const q = bud(),
      g = bud(),
      K = '#beb59a',
      okno = i => 2.9 - i * 1.16;
    karoseria(q, g, c, K, okno);
    /* wnętrze: podłoga, kanapy, rurki, półka kierowcy */
    q.b(2.0, 0.05, 7.5, 0, 0.72, 0, '#2a2520');
    for (const s of [1, -1]) {
      for (let i = 0; i < 6; i++) {
        q.b(0.82, 0.14, 0.44, s * 0.57, 1.14, 2.36 - i * 0.86, '#6a2c20');
        q.b(0.82, 0.62, 0.09, s * 0.57, 1.42, 2.12 - i * 0.86, '#6a2c20', -0.12);
        q.c(0.014, 0.74, s * 0.18, 1.5, 2.1 - i * 0.86, CH, 0, 0, 0.014, 6);
      }
      q.c(0.014, 6.2, s * 0.3, 2.2, -0.3, CH, PI / 2, 0, 0.014, 6);
    }
    q.b(1.9, 0.14, 0.44, 0, 1.14, -3.1, '#6a2c20');
    q.b(1.9, 0.62, 0.09, 0, 1.42, -3.36, '#6a2c20', -0.12);
    q.b(0.62, 0.14, 0.5, 0.6, 1.2, 2.96, '#3a2a20');
    q.b(0.62, 0.6, 0.09, 0.6, 1.5, 2.68, '#3a2a20', -0.1);
    q.b(1.9, 0.3, 0.26, 0, 1.3, 3.66, '#2c2a26');
    /* przód i tył: zderzaki, atrapa, tablica kierunkowa */
    for (const z of [3.98, -3.98]) {
      q.b(1.5, 0.15, 0.1, 0, 0.56, z * 1.006, CH);
      for (const s of [1, -1]) q.b(0.5, 0.15, 0.1, s * 0.93, 0.56, z * 0.965, CH, 0, (s * Math.sign(z) * PI) / 4);
    }
    for (let i = 0; i < 6; i++) q.b(1.02 - i * 0.07, 0.028, 0.04, 0, 1.2 - i * 0.085, 4.005, CH);
    q.b(0.05, 0.5, 0.05, 0, 1.0, 4.01, CH);
    q.b(1.1, 0.19, 0.06, 0, 2.27, 3.86, '#14120f', -0.2);
    q.b(1.0, 0.13, 0.02, 0, 2.275, 3.895, '#efe6c4', -0.2);
    for (const s of [1, -1]) {
      for (const [z, r] of [
        [2.5, 0.55],
        [-2.3, 0.55]
      ]) {
        const d = new THREE.CylinderGeometry(r, r, 0.02, 20, 1, false, 0, PI);
        q.g(d, '#0c0b0a', M4(s * 1.118, 0.5, z, 0, 0, PI / 2));
        q.t(r, 0.028, s * 1.125, 0.5, z, c, PI / 2, PI);
      }
      q.r([s * 1.06, 1.9, 3.55], [s * 1.3, 2.02, 3.72], 0.014, CZ);
      q.b(0.03, 0.34, 0.2, s * 1.32, 1.9, 3.74, CZ);
      q.b(0.02, 0.05, 6.4, s * 1.127, 1.0, 0.1, CH);
    }
    /* drzwi z prawej: szpary między skrzydłami, uchwyt i stopień */
    for (const z of [okno(0), okno(5)]) {
      for (const k of [-0.53, 0, 0.53]) q.b(0.02, k ? 1.56 : 0.86, 0.018, -1.118, k ? 1.37 : 1.02, z + k, CZ);
      q.b(0.03, 0.22, 0.03, -1.14, 1.2, z + 0.1, CH);
      q.b(0.16, 0.04, 0.9, -1.08, 0.52, z, CZ);
    }
    return {
      b: q.ok(),
      g: g.ok(),
      k: [
        [0.46, 0.26, 0, '#b9b4a4', 1.0, 2.5],
        [0.46, 0.3, 0, '#b9b4a4', 0.985, -2.3]
      ],
      l: [0.78, 0.94, 3.99, 0.13],
      t: [0.9, 0.95, -3.94]
    };
  },
  motor(c) {
    const q = bud();
    q.s(0, 0.82, 0.2, 0.15, 0.14, 0.3, c);
    q.b(0.24, 0.08, 0.56, 0, 0.8, -0.28, '#1c130e');
    q.b(0.2, 0.06, 0.3, 0, 0.82, -0.66, '#1c130e');
    q.b(0.26, 0.3, 0.34, 0, 0.45, 0.08, '#6e6e6a');
    q.c(0.09, 0.3, 0, 0.68, 0.12, CH, 0.15);
    for (let i = 0; i < 4; i++) q.c(0.13, 0.02, 0, 0.58 + i * 0.055, 0.1 + i * 0.008, '#5a5a58', 0.15);
    q.r([0, 0.85, 0.42], [0, 0.38, 0.1], 0.03, c);
    q.r([0, 0.8, -0.1], [0, 0.33, -0.68], 0.025, c);
    q.t(0.38, 0.03, 0, 0.33, -0.68, c, PI / 2, PI * 0.9);
    q.t(0.38, 0.03, 0, 0.33, 0.7, c, PI / 2, PI * 0.7);
    for (const s of [1, -1]) {
      q.r([s * 0.09, 0.33, 0.7], [s * 0.09, 0.95, 0.44], 0.02, CH);
      q.r([s * 0.05, 0.98, 0.42], [s * 0.34, 1.04, 0.28], 0.014, CH);
      q.r([s * 0.34, 1.04, 0.28], [s * 0.36, 1.02, 0.16], 0.022, CZ);
      q.r([s * 0.14, 0.4, 0.1], [s * 0.17, 0.32, -0.75], 0.035, CH);
      q.r([s * 0.12, 0.62, -0.45], [s * 0.1, 0.34, -0.68], 0.025, CZ);
      q.r([0, 0.3, 0.05], [s * 0.3, 0.3, 0.05], 0.014, CZ);
    }
    q.s(0, 0.86, 0.56, 0.1, 0.1, 0.12, c);
    return {
      b: q.ok(),
      k: [
        [0.33, 0.1, 1, CH, 0, 0.7],
        [0.33, 0.11, 1, CH, 0, -0.68]
      ],
      jed: 1,
      l: [0, 0.86, 0.67, 0.085],
      t: [0, 0.62, -1.0]
    };
  },
  rower(c) {
    const q = bud(),
      T = 0.018;
    q.r([0, 0.36, 0.1], [0, 0.92, -0.12], T, c);
    q.r([0, 0.36, 0.1], [0, 0.86, 0.42], T, c);
    q.r([0, 0.52, 0.02], [0, 0.72, 0.44], T, c);
    q.r([0, 0.36, 0.1], [0, 0.34, -0.52], 0.012, c);
    q.r([0, 0.82, -0.1], [0, 0.34, -0.52], 0.012, c);
    q.r([0, 1.02, 0.4], [0, 0.7, 0.47], 0.02, c);
    for (const s of [1, -1]) {
      q.r([s * 0.05, 0.7, 0.47], [s * 0.05, 0.34, 0.58], 0.012, CH);
      q.r([0, 1.05, 0.39], [s * 0.27, 1.07, 0.22], 0.012, CH);
      q.r([s * 0.27, 1.07, 0.22], [s * 0.28, 1.06, 0.12], 0.018, CZ);
      q.r([s * 0.08, 0.62, -0.75], [s * 0.04, 0.34, -0.52], 0.008, CH);
    }
    q.s(0, 0.97, -0.14, 0.1, 0.04, 0.15, '#2a1810');
    q.b(0.2, 0.02, 0.4, 0, 0.64, -0.62, CZ);
    q.t(0.37, 0.014, 0, 0.34, -0.52, c, PI / 2, PI * 0.8);
    q.t(0.37, 0.014, 0, 0.34, 0.58, c, PI / 2, PI * 0.6);
    q.b(0.26, 0.2, 0.22, 0, 0.92, 0.58, '#8a6a3c');
    q.s(0.02, 1.04, 0.58, 0.09, 0.06, 0.08, '#7a8a4a');
    q.c(0.09, 0.015, 0.03, 0.36, 0.1, CH, 0, PI / 2);
    return {
      b: q.ok(),
      k: [
        [0.34, 0.04, 1, CH, 0, 0.58],
        [0.34, 0.04, 1, CH, 0, -0.52]
      ],
      jed: 1,
      l: [0, 0.8, 0.55, 0.045],
      t: [0, 0.55, -0.9]
    };
  },
  ciagnik(c) {
    const q = bud();
    q.b(0.56, 0.62, 1.7, 0, 0.98, 0.55, c, 0, 0, 0, 3);
    q.c(0.3, 0.5, 0, 0.92, 1.42, '#3a3a38', PI / 2);
    q.c(0.2, 0.1, 0, 0.92, 1.7, '#2a2a28', PI / 2);
    q.b(0.7, 0.3, 1.0, 0, 0.72, -0.55, '#3a3a38');
    q.c(0.055, 1.0, 0.1, 1.72, 0.95, CZ);
    q.c(0.09, 0.28, 0.1, 1.7, 0.95, CZ);
    q.b(0.6, 0.06, 0.5, 0, 0.98, -0.95, CZ);
    q.b(0.5, 0.07, 0.42, 0, 1.06, -0.95, '#4a3222');
    q.b(0.5, 0.3, 0.05, 0, 1.24, -1.17, '#4a3222');
    q.r([0, 1.0, -0.3], [0, 1.38, -0.52], 0.02, CZ);
    q.t(0.21, 0.018, 0, 1.4, -0.54, CZ, 0, PI * 2, -0.9);
    q.b(1.2, 0.1, 0.1, 0, 0.46, 1.2, CZ);
    q.b(0.9, 0.12, 0.12, 0, 0.72, -0.8, CZ);
    for (const s of [1, -1]) {
      q.t(0.76, 0.06, s * 0.72, 0.72, -0.8, c, PI / 2, PI * 0.75);
      q.b(0.24, 0.05, 0.6, s * 0.55, 1.42, -0.72, c);
      q.s(s * 0.38, 1.2, 1.12, 0.1, 0.1, 0.1, CZ);
    }
    return {
      b: q.ok(),
      k: [
        [0.4, 0.14, 0, c, 0.58, 1.2],
        [0.72, 0.3, 0, c, 0.72, -0.8]
      ],
      l: [0.38, 1.2, 1.21, 0.085],
      t: [0.5, 0.8, -1.12]
    };
  },
  furmanka(c) {
    const q = bud(),
      Z = -1.25;
    q.b(1.1, 0.07, 2.5, 0, 0.82, Z, DR2);
    for (const s of [1, -1]) {
      for (let i = 0; i < 2; i++) q.b(0.05, 0.2, 2.6, s * (0.6 + i * 0.08), 0.96 + i * 0.24, Z, i ? DR : DR2, 0, 0, -s * 0.3);
      q.r([s * 0.32, 0.78, 0.05], [s * 0.4, 0.98, 2.2], 0.035, DR);
    }
    q.b(1.2, 0.5, 0.05, 0, 1.05, -2.55, DR);
    q.b(1.0, 0.06, 0.34, 0, 1.12, -0.62, DR);
    q.b(0.9, 0.34, 0.06, 0, 0.96, 0.02, DR2);
    for (const z of [-0.45, -2.05]) q.b(1.3, 0.08, 0.08, 0, 0.5, z, CZ);
    q.b(0.08, 0.3, 1.8, 0, 0.64, Z, DR2);
    q.s(-0.2, 1.1, -1.8, 0.4, 0.3, 0.5, '#8a7a3e');
    q.s(0.25, 1.06, -2.05, 0.34, 0.28, 0.4, '#7c6e38');
    q.s(0.22, 1.08, -1.4, 0.26, 0.22, 0.3, '#6e6248');
    q.c(0.05, 0.14, 0.56, 1.0, -2.5, '#8a6a2a');
    /* Baśka */ const g = '#1c1410';
    q.s(0, 1.2, 1.3, 0.29, 0.33, 0.68, c);
    q.s(0, 1.24, 0.82, 0.3, 0.33, 0.36, c);
    q.s(0, 1.22, 1.78, 0.24, 0.32, 0.3, c);
    q.c(0.2, 0.74, 0, 1.56, 2.06, c, 0.72, 0, 0.12);
    q.s(0, 1.86, 2.4, 0.105, 0.13, 0.27, c, 0.5);
    q.s(0, 1.74, 2.6, 0.08, 0.085, 0.1, '#2a201a');
    for (const s of [1, -1]) {
      q.c(0.035, 0.13, s * 0.07, 2.03, 2.26, c, 0, 0, 0.004, 5);
      q.s(s * 0.1, 1.92, 2.4, 0.02, 0.025, 0.025, '#050505');
      q.r([s * 0.2, 1.4, 1.75], [s * 0.16, 1.3, -0.2], 0.012, g);
    }
    for (let i = 0; i < 5; i++) q.s(0, 2.0 - i * 0.11, 2.16 - i * 0.1, 0.035, 0.1, 0.09, g);
    q.r([0, 1.36, 0.5], [0, 0.7, 0.38], 0.055, g);
    q.t(0.3, 0.045, 0, 1.35, 1.86, '#3a2416', 0, PI * 2, -0.35);
    return {
      b: q.ok(),
      k: [
        [0.4, 0.07, 2, DR, 0.72, -0.45],
        [0.48, 0.07, 2, DR, 0.72, -2.05]
      ],
      l: [0.6, 1.02, -0.05, 0.05],
      t: [0.56, 0.98, -2.6],
      nogi: c
    };
  }
};
const PAM = new Map(),
  LG = new Map(),
  KN = new Map();
export function pojazd(type, color, { lampy, snop }) {
  mat();
  const D = POJ[type],
    c = color || D.ku[0],
    kl = type + c,
    B = PAM.get(kl) || RY[type](c);
  PAM.set(kl, B);
  const g = new THREE.Group(),
    wheels = [],
    add = (q, m, sh) => {
      const o = new THREE.Mesh(q, m);
      o.castShadow = !!sh;
      g.add(o);
      return o;
    };
  const body = add(B.b, tr, 1),
    glass = B.g ? add(B.g, szk) : null;
  B.k.forEach(([r, w, st, fe, x, z], i) => {
    const k = [r, w, st, fe].join();
    if (!KN.has(k)) KN.set(k, kolo(r, w, st, fe));
    for (const s of B.jed ? [0] : [-1, 1]) {
      const o = new THREE.Group(),
        a = new THREE.Object3D(),
        m = new THREE.Mesh(KN.get(k), tr);
      m.castShadow = true;
      a.add(m);
      o.add(a);
      o.position.set(s * x, r, z);
      o.userData.f = !i && type !== 'furmanka';
      o.userData.r = r;
      g.add(o);
      wheels.push(o);
    }
  });
  if (!LG.has(type)) {
    const [x, y, z, r] = B.l,
      [a, b, e] = B.t,
      k = (X, Y, Z, R, ob) => {
        const q = new THREE.CircleGeometry(R, 12);
        if (ob) q.rotateY(PI);
        q.translate(X, Y, Z);
        return q;
      },
      d = x ? [1, -1] : [0];
    LG.set(type, [mergeGeometries(d.map(s => k(s * x, y, z + 0.01, r))), mergeGeometries((a ? [1, -1] : [0]).map(s => k(s * a, b, e - 0.02, 0.05, 1)))]);
  }
  if (B.nap) {
    if (!KN.has('nap')) {
      const [tx, x, y, w] = B.nap,
        cv = document.createElement('canvas');
      cv.width = 256;
      cv.height = 64;
      const k = cv.getContext('2d');
      k.fillStyle = '#f1eee4';
      k.font = '54px Anton,Impact,sans-serif';
      k.textAlign = 'center';
      k.textBaseline = 'middle';
      k.fillText(tx, 128, 34);
      const mt = new THREE.CanvasTexture(cv);
      mt.colorSpace = THREE.SRGBColorSpace;
      const p = s => {
        const q = new THREE.PlaneGeometry(1.1, 0.28);
        q.rotateY((s * PI) / 2);
        q.translate(s * 0.965, 1.32, 1.12);
        return q;
      };
      KN.set('nap', mergeGeometries([p(1), p(-1)]));
      KN.set('napM', new THREE.MeshStandardMaterial({ map: mt, transparent: true, roughness: 0.6 }));
    }
    add(KN.get('nap'), KN.get('napM'));
  }
  const front = new THREE.MeshBasicMaterial({ color: '#fff' }),
    rear = new THREE.MeshStandardMaterial({ color: '#5a0503', roughness: 0.3 });
  add(LG.get(type)[0], front);
  add(LG.get(type)[1], rear);
  const lp = lampy(type, ...LG.get(type)),
    beam = D.bez ? new THREE.Object3D() : snop(lp);
  g.add(beam);
  let korba = null;
  if (type === 'rower') {
    if (!KN.has('korba')) {
      const q = bud();
      for (const s of [1, -1]) {
        q.b(0.02, 0.18, 0.025, s * 0.055, s * 0.08, 0, '#9a968c');
        q.b(0.1, 0.022, 0.08, s * 0.115, s * 0.16, 0, '#15130f');
      }
      KN.set('korba', q.ok());
    }
    korba = add(KN.get('korba'), tr);
    korba.position.set(0, 0.36, 0.1);
  }
  let anim = null;
  if (B.nogi) {
    if (!KN.has('n' + c)) {
      const q = bud();
      q.c(0.05, 0.5, 0, -0.22, 0, c, 0, 0, 0.09);
      q.c(0.04, 0.46, 0, -0.66, 0.01, c, 0, 0, 0.045);
      q.c(0.065, 0.1, 0, -0.92, 0.02, '#15100c', 0, 0, 0.05);
      KN.set('n' + c, q.ok());
    }
    const N = [
      [0.15, 1.78, 0],
      [-0.15, 1.78, PI],
      [0.16, 0.72, PI],
      [-0.16, 0.72, 0]
    ].map(([x, z, f]) => {
      const m = add(KN.get('n' + c), tr, 1);
      m.position.set(x, 0.98, z);
      m.userData.f = f;
      return m;
    });
    let t = 0,
      am = 0;
    anim = (dt, v) => {
      t += dt * (2.2 + Math.abs(v) * 1.9);
      am += (Math.min(0.5, Math.abs(v) * 0.16) - am) * Math.min(1, dt * 5);
      for (const m of N) m.rotation.x = Math.sin(t + m.userData.f) * am;
      body.position.y = Math.abs(Math.sin(t)) * am * 0.03;
    };
  }
  g.userData = {
    type,
    front,
    rear,
    beam,
    wheels,
    roof: null,
    body: type === 'ciezarowka' || type === 'straz' || type === 'autobus' || type === 'ciagnik' ? body : null,
    glass,
    lp,
    L: D.L,
    W: D.W,
    color: c,
    siren: 0,
    masa: D.m,
    sp: D.sp,
    vm: D.vm,
    bez: D.bez,
    otw: D.otw,
    anim,
    korba
  };
  return g;
}
/* co jedzie ulicą o tej porze */
export const ruch = h => {
  const d = h > 5 && h < 20,
    L = ['warszawa', 'warszawa', 'syrena', 'syrena', 'nysa', 'taxi', 'mo', 'motor', 'ciezarowka'];
  if (d) L.push('rower', 'rower', 'rower', 'rower', 'rower', 'furmanka', 'ciagnik', 'autobus', 'ciezarowka');
  else if (h > 20 || h < 1) L.push('rower', 'autobus');
  return L;
};
export const LAKIER = {
  warszawa: ['#2b2a28', '#3b4038', '#4a3a30', '#26303a', '#6a6250', '#5a2a24', '#7a7664'],
  syrena: ['#6b6148', '#4a6a66', '#8a7a5a', '#6a2f28', '#7f8a86', '#39424a'],
  nysa: ['#4e5a4c', '#6a5a40', '#4a5a68', '#7a746a']
};
