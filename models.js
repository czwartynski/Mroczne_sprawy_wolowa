// Proceduralne postacie i samochody.
import { POJ, NAZWY, pojazd } from './pojazdy.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lit, X0, Z0, GW, GH } from './world.js';
export const skinMat = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), { key: 'skin', k: '1.5' });
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
function P(g, c, m) {
  g = g.index ? g.toNonIndexed() : g;
  g = g.clone();
  if (m) g.applyMatrix4(m);
  const n = g.attributes.position.count,
    k = new THREE.Color(c),
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) k.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}
const lathe = (pts, n = 14) =>
  new THREE.LatheGeometry(
    pts.map(([a, b]) => new THREE.Vector2(a, b)),
    n
  );
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 9),
  sph = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b),
  box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
/* coat, pants, hat:'fedora'|'mo'|'kaszkiet'|'chusta'|'none'|'szpital', woman */
export function person(o = {}) {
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
    fat = 1
  } = o;
  const root = new THREE.Group(),
    hips = new THREE.Group();
  root.add(hips);
  hips.position.y = 0.93;
  const sk = long ? -0.42 : -0.12,
    b = [],
    zs = 0.68;
  b.push(
    P(
      lathe([
        [0.0, 0.6],
        [0.075, 0.6],
        [0.13, 0.565],
        [0.205, 0.52],
        [0.225, 0.42],
        [0.21, 0.28],
        [0.18 * (woman ? 0.88 : 1), 0.12],
        [0.2, 0.0],
        [0.225, sk * 0.5],
        [0.255, sk],
        [0.235, sk],
        [0.0, sk + 0.12]
      ]),
      coat,
      M4(0, 0, 0, 0, 0, 0, fat, 1, zs * fat)
    )
  );
  b.push(P(new THREE.TorusGeometry(0.19, 0.022, 6, 16), '#17130f', M4(0, 0.1, 0, Math.PI / 2, 0, 0, fat, zs * fat, 1.4)));
  b.push(
    P(
      lathe([
        [0.1, 0.54],
        [0.105, 0.6],
        [0.085, 0.675],
        [0.095, 0.69],
        [0.12, 0.6],
        [0.12, 0.54]
      ]),
      coat,
      M4(0, 0, 0, 0, 0, 0, 1, 1, 0.95)
    )
  ); // kołnierz
  b.push(
    P(box(0.075, 0.24, 0.02), hat === 'mo' ? coat : '#c9c2b2', M4(0, 0.46, 0.145, -0.12, 0, 0)),
    P(box(0.032, 0.22, 0.02), scarf || '#5a1414', M4(0, 0.455, 0.155, -0.12))
  );
  for (const s of [-1, 1]) b.push(P(box(0.07, 0.3, 0.02), coat, M4(s * 0.07, 0.43, 0.15, -0.14, s * 0.2, s * 0.24)));
  b.push(P(cap(0.052, 0.06), skin, M4(0, 0.64, 0)));
  const hd = new THREE.Group();
  hd.position.y = 0.76;
  hips.add(hd);
  const h = [];
  h.push(
    P(sph(0.105), skin, M4(0, 0.03, 0, 0, 0, 0, 0.86, 1.14, 0.98)),
    P(sph(0.075), skin, M4(0, -0.05, 0.022, 0, 0, 0, 0.86, 0.85, 0.95)),
    P(new THREE.ConeGeometry(0.018, 0.055, 5), skin, M4(0, 0.012, 0.108, 0.35)),
    P(box(0.036, 0.016, 0.016), '#6b3a30', M4(0, -0.048, 0.094))
  );
  for (const s of [-1, 1])
    h.push(
      P(sph(0.012, 6, 5), '#0c0a09', M4(s * 0.036, 0.036, 0.092)),
      P(box(0.04, 0.009, 0.02), hair, M4(s * 0.037, 0.058, 0.094, 0, 0, s * -0.12)),
      P(sph(0.022, 6, 5), skin, M4(s * 0.092, 0.015, 0, 0, 0, 0, 0.5, 1.2, 0.8))
    );
  if (must) h.push(P(box(0.062, 0.014, 0.018), hair, M4(0, -0.028, 0.1)));
  h.push(P(sph(0.108, 14, 8), hair, M4(0, 0.045, -0.014, 0, 0, 0, 0.9, 1.08, 1)));
  if (woman) h.push(P(sph(0.1), hair, M4(0, -0.04, -0.045, 0, 0, 0, 1.05, 1.15, 0.75)));
  if (hat === 'fedora')
    h.push(
      P(
        lathe(
          [
            [0.0, 0.175],
            [0.045, 0.185],
            [0.075, 0.2],
            [0.098, 0.185],
            [0.105, 0.1],
            [0.17, 0.085],
            [0.185, 0.092],
            [0.17, 0.078],
            [0.09, 0.085]
          ],
          18
        ),
        hatC,
        M4(0, 0, 0, -0.06, 0, 0, 0.95, 1, 1.12)
      ),
      P(new THREE.CylinderGeometry(0.106, 0.108, 0.032, 16, 1, true), '#0d0c0b', M4(0, 0.112, 0, -0.06, 0, 0, 0.95, 1, 1.12))
    );
  if (hat === 'mo')
    h.push(
      P(
        lathe(
          [
            [0, 0.165],
            [0.09, 0.175],
            [0.15, 0.16],
            [0.112, 0.115],
            [0.108, 0.075]
          ],
          18
        ),
        '#39434c',
        M4(0, 0, 0, -0.08)
      ),
      P(new THREE.CylinderGeometry(0.112, 0.11, 0.035, 16, 1, true), '#6b1d1a', M4(0, 0.095, 0, -0.08)),
      P(box(0.14, 0.008, 0.075), '#0a0a0a', M4(0, 0.073, 0.12, 0.35)),
      P(sph(0.014, 6, 5), '#d8d2bd', M4(0, 0.13, 0.122))
    );
  if (hat === 'kaszkiet')
    h.push(P(sph(0.125, 14, 8), hatC, M4(0, 0.098, 0.012, 0.1, 0, 0, 1, 0.48, 1.12)), P(box(0.13, 0.01, 0.07), hatC, M4(0, 0.082, 0.125, 0.3)));
  if (hat === 'chusta') h.push(P(sph(0.122, 14, 10), scarf || '#6a2a2a', M4(0, 0.035, -0.018, 0, 0, 0, 0.96, 1.1, 1)));
  hd.add(mesh(h));
  hips.add(mesh(b));
  const limb = (x, y, r, l1, l2, c1, c2, end) => {
    const a = new THREE.Group();
    a.position.set(x, y, 0);
    a.add(mesh([P(cap(r, l1 - r), c1, M4(0, -l1 / 2, 0))]));
    const k = new THREE.Group();
    k.position.y = -l1;
    k.add(mesh([P(cap(r * 0.82, l2 - r), c2, M4(0, -l2 / 2, 0)), ...end]));
    a.add(k);
    hips.add(a);
    return [a, k];
  };
  const shoe = [P(box(0.085, 0.06, 0.24), '#0c0b0a', M4(0, -0.435, 0.05)), P(sph(0.05, 8, 6), '#0c0b0a', M4(0, -0.43, 0.15, 0, 0, 0, 0.85, 0.65, 1))];
  const lc = woman ? skin : pants,
    hand = [P(sph(0.042, 8, 6), hat === 'mo' ? '#111' : skin, M4(0, -0.29, 0.01, 0, 0, 0, 0.8, 1.25, 0.9))];
  const L = [limb(-0.095, 0, 0.078, 0.44, 0.42, lc, lc, shoe), limb(0.095, 0, 0.078, 0.44, 0.42, lc, lc, shoe)],
    A = [limb(-0.235 * fat, 0.5, 0.056, 0.28, 0.25, coat, coat, hand), limb(0.235 * fat, 0.5, 0.056, 0.28, 0.25, coat, coat, hand)];
  root.userData = { hips, hd, L, A, t: Math.random() * 6, blend: 0 };
  root.traverse(m => (m.castShadow = true));
  const s = woman ? 0.95 : 0.98 + Math.random() * 0.06;
  root.scale.setScalar(s);
  return root;
}
function mesh(list) {
  return new THREE.Mesh(mergeGeometries(list), skinMat);
}
/* pose: walk (domyślnie), sit, down, fight, talk, crouch */
export function animate(m, dt, v = 0, st = {}) {
  const u = m.userData,
    k = Math.min(1, v / 5);
  u.t += dt * (2.6 + v * 1.75);
  u.punch = Math.max(0, (u.punch || 0) - dt * 3.2);
  const w = v > 0.15 ? 1 : 0;
  u.blend += (w - u.blend) * Math.min(1, dt * 9);
  const b = u.blend,
    s = Math.sin(u.t),
    c = Math.cos(u.t),
    amp = (0.42 + 0.5 * k) * b,
    cr = (u.cr = (u.cr || 0) + ((st.crouch ? 1 : 0) - (u.cr || 0)) * Math.min(1, dt * 10));
  if (st.sit) {
    u.hips.position.y = 0.55;
    u.hips.rotation.x = 0;
    for (const i of [0, 1]) {
      u.L[i][0].rotation.x = -1.5;
      u.L[i][1].rotation.x = 1.45;
      u.A[i][0].rotation.x = st.drive ? -1.15 : -0.6;
      u.A[i][1].rotation.x = -0.45;
    }
    u.hd.rotation.x = st.sleep ? 0.45 : 0;
    return;
  }
  const d = (u.dn = (u.dn || 0) + ((st.down ? 1 : 0) - (u.dn || 0)) * Math.min(1, dt * 7));
  m.rotation.x = -d * 1.5;
  m.position.y = d * 0.16;
  u.hips.position.y = 0.93 - cr * 0.27 + Math.abs(c) * 0.035 * b * (1 + k);
  u.hips.rotation.x = 0.04 * b + k * 0.16 * b + cr * 0.5;
  u.hips.rotation.y = s * 0.07 * b;
  u.hd.rotation.x = -cr * 0.4 + (st.talk ? Math.sin(u.t * 1.1) * 0.05 : 0);
  u.hd.rotation.y = v < 0.1 ? Math.sin(u.t * 0.13) * 0.3 : 0;
  for (const i of [0, 1]) {
    const q = i ? -1 : 1,
      f = s * q;
    u.L[i][0].rotation.x = -f * amp - cr * 0.95;
    u.L[i][1].rotation.x = Math.max(0, -c * q) * (0.5 + 0.9 * k) * b + cr * 1.35 + 0.04;
    u.A[i][0].rotation.x = f * amp * 0.85 - cr * 0.3;
    u.A[i][0].rotation.z = q * -0.08;
    u.A[i][1].rotation.x = -0.15 - k * 1.1 * b - cr * 0.4;
  }
  if (st.fight || u.punch) {
    u.A[0][0].rotation.x = -0.95;
    u.A[0][1].rotation.x = -1.6;
    const p = Math.sin(Math.min(1, u.punch) * Math.PI);
    u.A[1][0].rotation.x = -0.9 - p * 0.6;
    u.A[1][1].rotation.x = -1.6 + p * 1.5;
    u.hips.rotation.y = p * 0.55;
  }
  if (st.talk) {
    u.A[1][0].rotation.x = -0.5 - Math.sin(u.t) * 0.15;
    u.A[1][1].rotation.x = -0.9;
  }
  if (st.photo) {
    for (const i of [0, 1]) {
      u.A[i][0].rotation.x = -1.3;
      u.A[i][1].rotation.x = -1.5;
    }
  }
  if (st.smoke) {
    const q = Math.max(0, Math.sin(u.t * 0.35));
    u.A[1][0].rotation.x = -0.35 - q * 0.55;
    u.A[1][1].rotation.x = -0.6 - q * 1.35;
  }
}
/* przekroje -> bryła nadwozia */
/* ---------- samochody ----------
   Karoseria: pole f(x,y,z) (f<0 w środku) z profili bocznych i planu, siatka rzutowana na f=0, normalne z gradientu.
   Szpary drzwi, okna, pasy i napisy: malowane w metrach na rzuty bok/góra/przód/tył (shader wybiera rzut po normalnej). */
const V3 = (x, y, z) => new THREE.Vector3(x, y, z),
  clp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
  sst = (a, b, v) => {
    v = clp((v - a) / (b - a));
    return v * v * (3 - 2 * v);
  };
const smin = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  },
  smax = (a, b, k) => -smin(-a, -b, k);
function spl(...p) {
  // gładka krzywa przez punkty [z, wartość], z rosnąco
  const n = p.length,
    m = p.map((q, i) => {
      if (!i || i === n - 1) return 0;
      const a = (q[1] - p[i - 1][1]) / (q[0] - p[i - 1][0]),
        b = (p[i + 1][1] - q[1]) / (p[i + 1][0] - q[0]);
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    });
  m[0] = (p[1][1] - p[0][1]) / (p[1][0] - p[0][0]);
  m[n - 1] = (p[n - 1][1] - p[n - 2][1]) / (p[n - 1][0] - p[n - 2][0]);
  return z => {
    if (z <= p[0][0]) return p[0][1] + m[0] * (z - p[0][0]);
    if (z >= p[n - 1][0]) return p[n - 1][1] + m[n - 1] * (z - p[n - 1][0]);
    let i = 1;
    while (z > p[i][0]) i++;
    const a = p[i - 1],
      b = p[i],
      h = b[0] - a[0],
      t = (z - a[0]) / h,
      u = 1 - t;
    return u * u * (1 + 2 * t) * a[1] + t * t * (3 - 2 * t) * b[1] + h * t * u * (u * m[i - 1] - t * m[i]);
  };
}
const pod = (x, y, z, cx, cy, zl, r) => {
  const t = zl - z;
  return smax(smax(Math.hypot(x - cx, y - cy) - r * (1 - 0.25 * t), z - zl, 0.03), t - 0.75, 0.3);
};
const ell = (x, y, z, cx, cy, cz, a, b, c) => (Math.hypot((x - cx) / a, (y - cy) / b, (z - cz) / c) - 1) * Math.min(a, b, c);
const KS = {
  w: (() => {
    // Warszawa M-20
    const H = spl(
      [-2.34, 0.5],
      [-2.22, 0.74],
      [-2, 0.93],
      [-1.6, 1.17],
      [-1.2, 1.385],
      [-0.8, 1.52],
      [-0.35, 1.595],
      [0.02, 1.592],
      [0.34, 1.5],
      [0.6, 1.29],
      [0.84, 1.115],
      [1.2, 1.085],
      [1.7, 1.04],
      [2, 0.97],
      [2.18, 0.84],
      [2.3, 0.6]
    );
    const F = spl([-2.33, 0.55], [-2.15, 0.74], [-1.8, 0.87], [-1.3, 0.95], [-0.5, 0.975], [0.7, 0.97], [1.4, 0.95], [1.85, 0.9], [2.12, 0.79], [2.3, 0.6]),
      Wd = spl([-2.34, 0.5], [-2.1, 0.68], [-1.6, 0.8], [-0.8, 0.845], [0.6, 0.85], [1.4, 0.835], [1.9, 0.79], [2.15, 0.7], [2.32, 0.54]);
    const Gr = spl([-2.1, 0.42], [-1.5, 0.56], [-0.8, 0.7], [0, 0.735], [0.7, 0.72]),
      Hd = spl([0.8, 0.6], [1.4, 0.5], [1.9, 0.4], [2.3, 0.3]);
    return {
      L: 2.33,
      y0: 0.27,
      wz: [1.47, -1.23],
      wx: 0.7,
      Ra: 0.405,
      z0: -0.75,
      z1: 0.8,
      lamp: [0.63, 0.755, 0.108],
      f(x, y, z) {
        const ax = Math.abs(x),
          tk = Math.max(0, 0.62 - y);
        let b = smax(smax(ax - Wd(z) + tk * tk * 0.55 + Math.max(0, y - 0.62) * 0.06, y - F(z), 0.2), Math.abs(z + 0.01) - 2.31, 0.3);
        const zz = z + (z > 0.2 ? 0.16 : -0.12) * x * x * sst(0, 0.5, Math.abs(z)),
          gw = Gr(z) - Math.max(0, y - 0.98) ** 1.4 * 0.42,
          k = sst(0.72, 1.02, z),
          w = gw + (Hd(z) - gw) * k;
        b = smin(b, smax(smax(ax - w, y - H(zz), 0.2), Math.abs(z) - 2.29, 0.2), 0.09);
        b = smin(b, ell(ax, y, z, 0.69, 0.55, -1.32, 0.2, 0.4, 0.78), 0.045);
        return smin(b, pod(ax, y, z, 0.63, 0.755, 2.17, 0.138), 0.13);
      }
    };
  })(),
  s: (() => {
    // Syrena 101
    const H = spl(
      [-2.03, 0.5],
      [-1.95, 0.72],
      [-1.75, 0.87],
      [-1.45, 0.985],
      [-1.2, 1.13],
      [-1, 1.32],
      [-0.72, 1.46],
      [-0.3, 1.515],
      [0.02, 1.5],
      [0.27, 1.4],
      [0.48, 1.2],
      [0.66, 1.03],
      [1, 1],
      [1.45, 0.955],
      [1.75, 0.87],
      [1.92, 0.74],
      [2.02, 0.5]
    );
    const F = spl([-2.02, 0.52], [-1.85, 0.74], [-1.4, 0.86], [-0.6, 0.9], [0.6, 0.915], [1.2, 0.9], [1.6, 0.86], [1.85, 0.76], [2.01, 0.55]),
      Wd = spl([-2.02, 0.5], [-1.8, 0.66], [-1.3, 0.75], [-0.5, 0.785], [0.6, 0.785], [1.2, 0.775], [1.65, 0.72], [1.9, 0.62], [2.02, 0.5]);
    const Gr = spl([-1.9, 0.5], [-1.1, 0.6], [-0.3, 0.665], [0.6, 0.665]),
      Hd = spl([0.7, 0.56], [1.4, 0.47], [2, 0.36]);
    return {
      L: 2.02,
      y0: 0.27,
      wz: [1.27, -1.03],
      wx: 0.64,
      Ra: 0.385,
      z0: -0.75,
      z1: 0.6,
      lamp: [0.565, 0.735, 0.1],
      f(x, y, z) {
        const ax = Math.abs(x),
          tk = Math.max(0, 0.58 - y);
        let b = smax(smax(ax - Wd(z) + tk * tk * 0.5 + Math.max(0, y - 0.6) * 0.07, y - F(z), 0.18), Math.abs(z) - 2, 0.28);
        const zz = z + (z > 0.1 ? 0.2 : -0.2) * x * x * sst(0, 0.5, Math.abs(z)),
          gw = Gr(z) - Math.max(0, y - 0.93) ** 1.4 * 0.4,
          k = sst(0.55, 0.85, z),
          w = gw + (Hd(z) - gw) * k;
        b = smin(b, smax(smax(ax - w, y - H(zz), 0.22), Math.abs(z) - 1.99, 0.2), 0.08);
        b = smin(b, ell(ax, y, z, 0.62, 0.52, -1.12, 0.2, 0.36, 0.7), 0.04);
        return smin(b, pod(ax, y, z, 0.565, 0.735, 1.87, 0.128), 0.12);
      }
    };
  })(),
  n: (() => {
    // Nysa N59
    const H = spl(
      [-2.2, 1.1],
      [-2.12, 1.62],
      [-1.95, 1.86],
      [-1.5, 1.985],
      [-0.5, 2.03],
      [0.6, 2.02],
      [1.1, 1.97],
      [1.4, 1.86],
      [1.62, 1.66],
      [1.8, 1.4],
      [1.9, 1.24],
      [2.05, 1.1],
      [2.17, 0.9],
      [2.22, 0.6]
    );
    const Wd = spl([-2.2, 0.7], [-2, 0.81], [-1.5, 0.87], [0, 0.89], [1.2, 0.885], [1.7, 0.84], [2, 0.75], [2.2, 0.6]);
    return {
      L: 2.2,
      y0: 0.33,
      wz: [1.38, -1.3],
      wx: 0.72,
      Ra: 0.405,
      z0: -1.4,
      z1: 1.3,
      lamp: [0.6, 0.8, 0.1],
      van: 1,
      f(x, y, z) {
        const ax = Math.abs(x),
          tk = Math.max(0, 0.7 - y),
          tt = Math.max(0, y - 1.15),
          zz = z + (z > 0.8 ? 0.2 * sst(0.8, 1.6, z) : -0.06) * x * x;
        let b = smax(smax(ax - Wd(z) + tk * tk * 0.35 + tt * tt * 0.17, y - H(zz), 0.34), Math.abs(z) - 2.2, 0.22);
        b = smin(b, pod(ax, y, z, 0.6, 0.8, 2.085, 0.14), 0.16);
        return smin(b, ell(ax, y, z, 0.73, 0.5, 1.42, 0.19, 0.46, 0.7), 0.05);
      }
    };
  })()
};
for (const k in KS) {
  const K = KS[k],
    f0 = K.f;
  K.k = k;
  K.f = (x, y, z) => {
    let d = f0(x, y, z);
    for (const w of K.wz) {
      const r = Math.hypot(z - w, y - 0.335);
      if (r < 0.6) d -= 0.02 * Math.exp(-(((r - K.Ra) / 0.035) ** 2)) * sst(0.3, 0.55, Math.abs(x));
    }
    return d;
  };
}
const nrm = (K, x, y, z, e = 0.006) =>
  V3(K.f(x + e, y, z) - K.f(x - e, y, z), K.f(x, y + e, z) - K.f(x, y - e, z), K.f(x, y, z + e) - K.f(x, y, z - e)).normalize();
function hit(g, a, b) {
  let p = a;
  const s = (b - a) / 90;
  for (let i = 1; i <= 90; i++) {
    const q = a + s * i;
    if (g(q) < 0) {
      let lo = p,
        hi = q;
      for (let j = 0; j < 12; j++) {
        const m = (lo + hi) / 2;
        g(m) < 0 ? (hi = m) : (lo = m);
      }
      return hi;
    }
    p = q;
  }
  return b;
}
const Xs = (K, y, z) => hit(x => K.f(x, y, z), 1.1, 0),
  Zs = (K, x, y, d = 1) => hit(z => K.f(x, y, z), d * 2.6, 0);

/* powłoka: kolumny wzdłuż z (gęściej przy łukach kół i końcach), wiersze od progu do osi dachu */
function shell(K, NR = 14) {
  const tipAt = d => {
      let by = 0.6,
        bz = 0;
      for (let y = 0.34; y < 1.1; y += 0.03) {
        const z = d * Zs(K, 0, y, d);
        if (z > bz) {
          bz = z;
          by = y;
        }
      }
      return [by, bz * d];
    },
    [yf, zf] = tipAt(1),
    [yb, zb] = tipAt(-1),
    ym = K.van ? 0.95 : 0.76;
  const yc = z => (z > 0 ? ym + (yf - ym) * sst(zf - 0.5, zf - 0.06, z) : ym + (yb - ym) * sst(-zb - 0.5, -zb - 0.06, -z));
  const st = new Set(),
    add = (a, b, n, e = 0) => {
      for (let i = 0; i <= n; i++) {
        let t = i / n;
        if (e) t = e > 0 ? Math.sin((t * Math.PI) / 2) : 1 - Math.cos((t * Math.PI) / 2);
        st.add(+(a + (b - a) * t).toFixed(4));
      }
    };
  const [w1, w2] = K.wz,
    R = K.Ra;
  add(w2 - R, zb, 9, 1);
  add(w1 + R, zf, K.van ? 11 : 10, 1);
  for (const w of K.wz) for (let i = 0; i <= 10; i++) st.add(+(w - Math.cos((i / 10) * Math.PI) * R).toFixed(4));
  add(w2 + R, w1 - R, 13);
  const zs = [...st].sort((a, b) => a - b).filter((z, i, a) => !i || z - a[i - 1] > 0.003),
    cols = zs.map(z => {
      const o = yc(z),
        P2 = [];
      for (let i = 0; i <= 110; i++) {
        const a = (i / 110 - 0.5) * Math.PI,
          c = Math.cos(a),
          s = Math.sin(a);
        let lo = 0,
          hi = 1.5;
        for (let j = 0; j < 14; j++) {
          const m = (lo + hi) / 2;
          K.f(c * m, o + s * m, z) < 0 ? (lo = m) : (hi = m);
        }
        P2.push([Math.max(0, c * lo), o + s * lo]);
      }
      let yl = K.y0;
      for (const w of K.wz) {
        const d = Math.abs(z - w);
        yl = Math.max(yl, d < R ? 0.335 + Math.sqrt(R * R - d * d) : K.y0 + (0.335 - K.y0) * (1 - sst(0, 0.16, d - R)));
      }
      let i0 = P2.findIndex(q => q[1] >= yl);
      if (i0 < 0) i0 = 0;
      const Q = P2.slice(i0);
      if (i0 > 0) {
        const a = P2[i0 - 1],
          b = P2[i0],
          t = (yl - a[1]) / (b[1] - a[1]);
        Q.unshift([a[0] + (b[0] - a[0]) * t, yl]);
      }
      const cum = [0];
      let pa;
      for (let i = 1; i < Q.length; i++) {
        const dx = Q[i][0] - Q[i - 1][0],
          dy = Q[i][1] - Q[i - 1][1],
          a = Math.atan2(dy, -dx);
        let t = i > 1 ? Math.abs(a - pa) : 0;
        if (t > Math.PI) t = 0;
        pa = a;
        cum.push(cum[i - 1] + Math.hypot(dx, dy) + Math.min(t, 0.6) * 0.16);
      }
      const out = [],
        T = cum[cum.length - 1];
      let j = 1;
      for (let r = 0; r < NR; r++) {
        const w = (T * r) / (NR - 1);
        while (j < cum.length - 1 && cum[j] < w) j++;
        const t = clp((w - cum[j - 1]) / (cum[j] - cum[j - 1] || 1));
        out.push([Q[j - 1][0] + (Q[j][0] - Q[j - 1][0]) * t, Q[j - 1][1] + (Q[j][1] - Q[j - 1][1]) * t, z]);
      }
      out[NR - 1][0] = 0;
      return out;
    });
  const p = [],
    n = [],
    ix = [],
    M = cols.length; // rząd 0-1: zawinięcie blachy do środka
  for (const s of [1, -1])
    for (let c = 0; c < M; c++) {
      const e = cols[c][0],
        m = nrm(K, ...e);
      p.push(s * Math.max(0, e[0] - 0.07), e[1] + 0.012, e[2], s * e[0], e[1], e[2]);
      n.push(s * 0.1, -0.99, 0, s * 0.1, -0.99, 0);
      for (const q of cols[c]) {
        const v = nrm(K, ...q);
        p.push(s * q[0], q[1], q[2]);
        n.push(s * v.x, v.y, v.z);
      }
    }
  const W = NR + 2;
  for (let h = 0; h < 2; h++)
    for (let c = 0; c < M - 1; c++)
      for (let r = 0; r < W - 1; r++) {
        if (r === 1) continue;
        const a = (h * M + c) * W + r,
          b = a + 1,
          d = a + W,
          e = d + 1;
        h ? ix.push(a, d, b, b, d, e) : ix.push(a, b, d, b, e, d);
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setIndex(ix);
  return g;
}

/* malowanie w metrach: d.side((c)=>…) osie z,y; top: z,|x|; front/rear: |x|,y */
const TW = 1536,
  TH = 1024;
function decals(K, type) {
  const s = K.van ? 268 : 299,
    y0 = 0.24,
    yt = K.van ? 2.06 : 1.74,
    zr = 2.47,
    A = Math.ceil((yt - y0) * s) + 2,
    hw = Math.ceil(0.95 * s),
    B = A + hw;
  const mk = () => {
      const c = document.createElement('canvas');
      c.width = TW;
      c.height = TH;
      return c.getContext('2d', { willReadFrequently: true });
    },
    col = mk(),
    dat = mk();
  dat.fillStyle = '#000';
  dat.fillRect(0, 0, TW, TH);
  dat.globalCompositeOperation = 'lighter';
  const VW = {
    side: [
      [0, 0, TW, A],
      [s, 0, 0, -s, zr * s, yt * s]
    ],
    top: [
      [0, A, TW, hw],
      [s, 0, 0, s, zr * s, A]
    ],
    front: [
      [0, B, 768, hw],
      [0, s, s, 0, -y0 * s, B]
    ],
    rear: [
      [768, B, 768, hw],
      [0, s, s, 0, 768 - y0 * s, B]
    ]
  };
  const on = (v, fn) => {
    for (const c of [col, dat]) {
      c.save();
      c.beginPath();
      c.rect(...VW[v][0]);
      c.clip();
      c.setTransform(...VW[v][1]);
      c.lineJoin = c.lineCap = 'round';
      fn(c, c === col);
      c.restore();
    }
  };
  const rp = (c, p, r) => {
    c.beginPath();
    const n = p.length,
      m = [(p[0][0] + p[n - 1][0]) / 2, (p[0][1] + p[n - 1][1]) / 2];
    c.moveTo(...m);
    p.forEach((q, i) => {
      const w = p[(i + 1) % n];
      c.arcTo(q[0], q[1], (q[0] + w[0]) / 2, (q[1] + w[1]) / 2, q[2] ?? r);
    });
    c.closePath();
  };
  const seam = (v, p, w = 0.009) =>
    on(v, (c, k) => {
      if (!k) return;
      const go = o => {
        c.beginPath();
        p.forEach((q, i) =>
          i ? (q.length > 2 ? c.quadraticCurveTo(q[0] + o, q[1] - o, q[2] + o, q[3] - o) : c.lineTo(q[0] + o, q[1] - o)) : c.moveTo(q[0] + o, q[1] - o)
        );
        c.stroke();
      };
      c.lineWidth = w;
      c.strokeStyle = 'rgba(255,255,255,.13)';
      go(0.007);
      c.strokeStyle = 'rgba(0,0,0,.86)';
      go(0);
    });
  const seam3 = p => {
    const q = [];
    for (let i = 0; i < p.length - 1; i++)
      for (let t = 0; t < 1; t += 0.1) {
        const z = p[i][0] + (p[i + 1][0] - p[i][0]) * t,
          x = p[i][1] + (p[i + 1][1] - p[i][1]) * t;
        q.push([x, hit(y => K.f(x, y, z), 2.1, 0.3), z]);
      }
    seam(
      'top',
      q.map(a => [a[2], a[0]])
    );
    seam(
      p[0][0] > 0 ? 'front' : 'rear',
      q.map(a => [a[0], a[1]])
    );
  };
  const win = (v, p, r = 0.05, frost) =>
    on(v, (c, k) => {
      rp(c, p, r);
      if (k) {
        c.lineWidth = 0.05;
        c.strokeStyle = '#d3d2cc';
        c.stroke();
        c.lineWidth = 0.026;
        c.strokeStyle = '#080808';
        c.stroke();
        if (frost) {
          c.fillStyle = '#b9bcb6';
          c.fill();
        }
      } else {
        c.lineWidth = 0.048;
        c.strokeStyle = '#0f0';
        c.stroke();
        c.globalCompositeOperation = 'source-over';
        c.lineWidth = 0.026;
        c.strokeStyle = '#000';
        c.stroke();
        if (!frost) {
          c.fillStyle = '#f00';
          c.fill();
        }
      }
    });
  const fill = (v, p, f, r = 0.02) =>
    on(v, (c, k) => {
      if (k) {
        rp(c, p, r);
        c.fillStyle = f;
        c.fill();
      }
    });
  const chr = (v, a, b, w) =>
    on(v, (c, k) => {
      c.globalCompositeOperation = 'source-over';
      c.lineCap = 'butt';
      for (const [ww, f1, f2] of [
        [w * 1.9, '#080808', '#000'],
        [w, '#d3d2cc', '#0f0']
      ]) {
        c.lineWidth = ww;
        c.strokeStyle = k ? f1 : f2;
        c.beginPath();
        c.moveTo(...a);
        c.lineTo(...b);
        c.stroke();
      }
    });
  const text = (t, z, y, h, f) => {
    on('side', (c, k) => {
      if (!k) return;
      c.save();
      c.translate(z, y);
      c.scale(h / 100, -h / 100);
      c.font = 'bold 130px Arial,Helvetica,sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = f;
      c.fillText(t, 0, 0);
      c.restore();
    });
    return [z, y, h * t.length * 0.47, h * 0.8];
  };
  const o = { s, y0, yt, zr, A, B, on, seam, seam3, win, fill, chr, text, tx: [0, -9, 0, 0] };
  DEC[type](o, K);
  on('front', (c, k) => {
    if (k) return;
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#f00';
    c.beginPath();
    c.arc(K.lamp[0], K.lamp[1], K.lamp[2] * 0.86, 0, 7);
    c.fill();
  });
  const id = dat.getImageData(0, 0, TW, TH).data,
    rg = new Uint8Array(TW * TH * 2);
  for (let i = 0, j = 0; i < id.length; i += 4) {
    rg[j++] = id[i];
    rg[j++] = id[i + 1];
  }
  const t1 = new THREE.CanvasTexture(col.canvas),
    t2 = new THREE.DataTexture(rg, TW, TH, THREE.RGFormat);
  t1.colorSpace = THREE.SRGBColorSpace;
  t1.premultiplyAlpha = true;
  t2.magFilter = THREE.LinearFilter;
  for (const t of [t1, t2]) {
    t.flipY = false;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
  }
  const uv = (x, y, z, n) => {
    const a = Math.min(Math.abs(x), 0.93) * s;
    return Math.abs(n.x) > 0.6 ? [(z + zr) * s, (yt - y) * s] : Math.abs(n.z) > 0.32 ? [(y - y0) * s + (n.z < 0 ? 768 : 0), B + a] : [(z + zr) * s, A + a];
  };
  const hole = (x, y, z, n) => {
    const [u, v] = uv(x, y, z, n);
    return id[((v | 0) * TW + (u | 0)) * 4] > 60;
  };
  return {
    t1,
    t2,
    hole,
    u: {
      dCol: { value: t1 },
      dDat: { value: t2 },
      dA: { value: new THREE.Vector4(s, y0, yt, zr) },
      dB: { value: new THREE.Vector2(A, B) },
      dT: { value: new THREE.Vector4(...o.tx) }
    }
  };
}
const R4 = (a, b, c, d) => [
  [a, c],
  [b, c],
  [b, d],
  [a, d]
];
function decW(o) {
  o.win(
    'side',
    [
      [0.62, 1.035, 0.03],
      [0.33, 1.425, 0.06],
      [-0.2, 1.475, 0.05],
      [-0.225, 1.035]
    ],
    0.03
  );
  o.chr('side', [0.37, 1.03], [0.31, 1.44], 0.016);
  o.win(
    'side',
    [
      [-0.3, 1.035],
      [-0.29, 1.475, 0.05],
      [-0.7, 1.44, 0.12],
      [-1.13, 1.13, 0.1],
      [-1.12, 1.035]
    ],
    0.04
  );
  o.chr('side', [-0.8, 1.03], [-0.78, 1.42], 0.016);
  o.win(
    'front',
    [
      [-0.6, 1.145],
      [0.6, 1.145],
      [0.5, 1.475],
      [-0.5, 1.475]
    ],
    0.07
  );
  o.chr('front', [0, 1.12], [0, 1.49], 0.02);
  o.win(
    'rear',
    [
      [-0.42, 1.12],
      [0.42, 1.12],
      [0.34, 1.36],
      [-0.34, 1.36]
    ],
    0.08
  );
  o.seam('side', [
    [0.68, 0.32],
    [0.735, 0.75],
    [0.7, 0.98],
    [0.62, 1.03]
  ]);
  o.seam('side', [
    [-0.262, 0.32],
    [-0.262, 1.5]
  ]);
  o.seam('side', [
    [-1.2, 1.04],
    [-1.12, 0.9, -0.96, 0.77],
    [-0.78, 0.6, -0.75, 0.32]
  ]);
  o.seam('side', [
    [0.7, 0.335],
    [-0.76, 0.335]
  ]);
  o.seam3([
    [0.92, 0],
    [0.95, 0.34],
    [1.02, 0.5],
    [1.5, 0.45],
    [2, 0.4],
    [2.24, 0.38]
  ]);
  o.seam3([
    [-1.56, 0],
    [-1.6, 0.3],
    [-1.72, 0.42],
    [-2.05, 0.42],
    [-2.24, 0.4]
  ]);
  o.seam('rear', [
    [0.405, 0.68],
    [0.38, 0.54],
    [0, 0.54]
  ]);
  o.fill('front', R4(-0.47, 0.47, 0.42, 0.735), '#060606', 0.08);
  o.fill('side', R4(1.0, 1.24, 0.9, 0.915), '#0a0a0a', 0.004);
}
const DEC = {
  warszawa: o => decW(o),
  taxi: o => {
    for (let r = 0; r < 2; r++)
      o.on('side', (c, k) => {
        if (k)
          for (let i = 0; i < 62; i++) {
            c.fillStyle = (i + r) % 2 ? '#e9e4d2' : '#0c0c0c';
            c.fillRect(-1.55 + i * 0.05, 0.79 + r * 0.05, 0.051, 0.051);
          }
      });
    decW(o);
  },
  mo: o => {
    o.fill('side', R4(-3, 3, 0.615, 0.8), '#dcd8c8', 0.001);
    o.fill('front', R4(0.52, 2, 0.615, 0.8), '#dcd8c8', 0.001);
    decW(o);
    o.tx = o.text('MILICJA', 0.22, 0.707, 0.1, '#1d2c3c');
  },
  syrena: o => {
    o.win(
      'side',
      [
        [0.47, 0.985, 0.03],
        [0.27, 1.34, 0.06],
        [-0.42, 1.4, 0.05],
        [-0.42, 0.985]
      ],
      0.03
    );
    o.chr('side', [0.24, 0.98], [0.2, 1.36], 0.015);
    o.win(
      'side',
      [
        [-0.5, 0.985],
        [-0.49, 1.4, 0.05],
        [-0.74, 1.36, 0.1],
        [-1.03, 1.08, 0.09],
        [-1.03, 0.985]
      ],
      0.04
    );
    o.win(
      'front',
      [
        [-0.56, 1.07],
        [0.56, 1.07],
        [0.47, 1.385],
        [-0.47, 1.385]
      ],
      0.08
    );
    o.win(
      'rear',
      [
        [-0.46, 1.07],
        [0.46, 1.07],
        [0.4, 1.33],
        [-0.4, 1.33]
      ],
      0.1
    );
    o.seam('side', [
      [0.6, 0.32],
      [0.64, 0.7],
      [0.57, 0.95],
      [0.52, 0.99]
    ]);
    o.seam('side', [
      [-0.46, 0.32],
      [-0.46, 1.42]
    ]);
    o.seam('side', [
      [0.62, 0.335],
      [-0.46, 0.335]
    ]);
    o.seam3([
      [0.74, 0],
      [0.77, 0.32],
      [0.85, 0.46],
      [1.3, 0.41],
      [1.75, 0.34],
      [1.92, 0.3]
    ]);
    o.seam3([
      [-1.36, 0],
      [-1.4, 0.32],
      [-1.5, 0.42],
      [-1.8, 0.4],
      [-1.95, 0.38]
    ]);
    o.seam('rear', [
      [0.385, 0.64],
      [0.36, 0.5],
      [0, 0.5]
    ]);
    o.fill('front', R4(-0.38, 0.38, 0.44, 0.68), '#060606', 0.12);
  },
  nysa: o => {
    const c = '#cdc5ad';
    o.fill('side', R4(-3, 3, 1.16, 3), c, 0.001);
    o.fill('top', R4(-3, 1.7, -1, 1), c, 0.001);
    o.fill(
      'front',
      [
        [-1.2, 1.16],
        [0, 1.02],
        [1.2, 1.16],
        [1.2, 3],
        [-1.2, 3]
      ],
      c,
      0.05
    );
    o.fill('rear', R4(-2, 2, 1.16, 3), c, 0.001);
    decN(o);
    for (const [a, b] of [
      [0.62, -0.02],
      [-0.12, -0.8],
      [-0.92, -1.62]
    ])
      o.win('side', R4(a, b, 1.27, 1.7), 0.07);
    o.win('rear', R4(-0.5, 0.5, 1.27, 1.66), 0.1);
    o.on('side', (x, k) => {
      x.lineWidth = 0.02;
      x.strokeStyle = k ? '#d3d2cc' : '#0f0';
      x.beginPath();
      x.moveTo(-3, 1.16);
      x.lineTo(3, 1.16);
      x.stroke();
    });
  },
  sanit: o => {
    o.fill('side', R4(-3, 3, 1.13, 1.18), '#a3170f', 0.001);
    decN(o);
    o.win('side', R4(0.5, -0.02, 1.3, 1.7), 0.07);
    o.win('side', R4(-0.95, -1.6, 1.3, 1.7), 0.07, 1);
    for (const s of [0.06, 0.58]) o.win('rear', R4(s, s - 0.52 + (s > 0.3 ? 0 : -0.12), 1.3, 1.66), 0.07, 1);
    const cr = (v, x, y, r) => {
      o.on(v, (c, k) => {
        if (!k) return;
        c.fillStyle = '#f1eee4';
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.fill();
        c.fillStyle = '#b0140c';
        c.fillRect(x - r * 0.72, y - r * 0.24, r * 1.44, r * 0.48);
        c.fillRect(x - r * 0.24, y - r * 0.72, r * 0.48, r * 1.44);
      });
    };
    cr('side', -0.5, 1.49, 0.2);
    cr('front', 0, 1.03, 0.1);
    o.tx = o.text('POGOTOWIE', -0.56, 0.95, 0.11, '#a3170f');
  }
};
function decN(o) {
  o.win(
    'side',
    [
      [1.56, 1.27, 0.04],
      [1.42, 1.66, 0.08],
      [0.8, 1.71],
      [0.8, 1.27]
    ],
    0.05
  );
  o.chr('side', [1.24, 1.26], [1.22, 1.71], 0.016);
  for (const s of [1, -1])
    o.win(
      'front',
      [
        [s * 0.035, 1.33],
        [s * 0.64, 1.33],
        [s * 0.58, 1.72],
        [s * 0.035, 1.74]
      ],
      0.05
    );
  o.seam('side', [
    [1.66, 1.22],
    [1.5, 1.72],
    [1.36, 1.82, 1.2, 1.82],
    [0.74, 1.84],
    [0.74, 0.4],
    [0.98, 0.4]
  ]);
  o.seam('side', [
    [1.66, 1.22],
    [1.76, 0.9, 1.7, 0.74]
  ]);
  o.seam('side', [
    [0.7, 0.42],
    [0.7, 1.82],
    [-0.06, 1.82],
    [-0.06, 0.42],
    [0.7, 0.42]
  ]);
  o.seam('rear', [
    [0, 0.55],
    [0, 1.78]
  ]);
  o.seam('rear', [
    [0, 0.55],
    [0.62, 0.55],
    [0.62, 1.78],
    [0, 1.78]
  ]);
  o.seam('front', [
    [0, 1.2],
    [0.42, 1.18],
    [0.46, 0.9],
    [0.44, 0.5]
  ]);
  o.fill(
    'front',
    [
      [-0.36, 0.56],
      [0.36, 0.56],
      [0.3, 0.86],
      [-0.3, 0.86]
    ],
    '#060606',
    0.1
  );
  for (let i = 0; i < 5; i++) o.fill('side', R4(-1.95, -1.72, 1.0 - i * 0.035, 1.012 - i * 0.035), '#0a0a0a', 0.004);
}

/* otoczenie nocnej ulicy (PMREM, raz) do odbić w lakierze, chromie i szybach; dzień liczy shader */
let envTex = null;
const envMats = new Set();
export function setupEnv(renderer) {
  if (envTex || !renderer) return envTex;
  const s = new THREE.Scene(),
    W = 256,
    c = document.createElement('canvas');
  c.width = W * 2;
  c.height = W;
  const x = c.getContext('2d'),
    g = x.createLinearGradient(0, 0, 0, W);
  g.addColorStop(0, '#0a0f1a');
  g.addColorStop(0.38, '#1d2738');
  g.addColorStop(0.5, '#2a2c33');
  g.addColorStop(0.52, '#1a1613');
  g.addColorStop(1, '#070605');
  x.fillStyle = g;
  x.fillRect(0, 0, W * 2, W);
  let q = 7;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < W * 2;) {
    const w = 18 + r() * 34,
      h = 14 + r() * 34;
    x.fillStyle = '#090a0d';
    x.fillRect(i, W / 2 - h, w + 1, h + 2);
    for (let a = i + 4; a < i + w - 5; a += 8)
      for (let b = W / 2 - h + 5; b < W / 2 - 5; b += 10)
        if (r() < 0.22) {
          x.fillStyle = '#c98a45';
          x.fillRect(a, b, 3, 5);
        }
    i += w;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide })));
  for (const [a, h, k, w] of [
    [0.5, 7, 26, 0.9],
    [2.2, 6, 20, 0.8],
    [3.7, 7.5, 26, 0.9],
    [5.3, 6.5, 18, 0.8],
    [1.4, 13, 2.2, 3]
  ]) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(w, 10, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * (k > 5 ? 0.66 : 1.1), k * (k > 5 ? 0.34 : 1.35)) })
    );
    m.position.set(Math.sin(a) * 12, h, Math.cos(a) * 12);
    s.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer),
    tm = renderer.toneMapping,
    sh = renderer.shadowMap.autoUpdate;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.autoUpdate = false;
  envTex = pm.fromScene(s, 0.012, 0.1, 60).texture;
  renderer.toneMapping = tm;
  renderer.shadowMap.autoUpdate = sh;
  pm.dispose();
  t.dispose();
  s.traverse(m => {
    m.geometry?.dispose();
    m.material?.dispose?.();
  });
  for (const m of envMats) {
    m.envMap = envTex;
    m.needsUpdate = true;
  }
  return envTex;
}
const DAYENV = `float gEnv=1.;vec3 dayEnv(vec3 d,float r){float a=atan(d.x,d.z),h=.1+.09*vn(vec2(a*2.6,3.));float s=.03+r*.7;vec3 k=mix(vec3(.42,.44,.46),vec3(.8,.85,.92),smoothstep(0.,.9,d.y));vec3 b=mix(vec3(.075,.07,.065),vec3(.15,.138,.12),smoothstep(-s,s,d.y));return mix(b,k,smoothstep(h-s,h+s,d.y));}\n`;
const ENVF = THREE.ShaderChunk.envmap_physical_pars_fragment
  .replace('envMapColor.rgb * envMapIntensity;', 'mix(envMapColor.rgb*gEnv,dayEnv(worldNormal,1.),uDay)*envMapIntensity;')
  .replace('return envMapColor.rgb * envMapIntensity;', 'return mix(envMapColor.rgb*gEnv,dayEnv(reflectVec,roughness),uDay)*envMapIntensity;');
function autoM(mat, key, k, o = {}) {
  lit(mat, { key, k });
  const base = mat.onBeforeCompile;
  envMats.add(mat);
  if (envTex) mat.envMap = envTex;
  mat.onBeforeRender = r => {
    if (!envTex && !autoM.q) {
      autoM.q = 1;
      queueMicrotask(() => setupEnv(r));
    }
  };
  mat.onBeforeCompile = s => {
    base(s);
    Object.assign(s.uniforms, o.u);
    s.vertexShader = s.vertexShader
      .replace('varying vec3 vWP;', 'varying vec3 vWP,vLP,vLN;' + (o.am ? 'attribute vec2 aM;varying vec2 vM;' : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP=position;vLN=normal;' + (o.am ? 'vM=aM;' : ''));
    s.fragmentShader = s.fragmentShader
      .replace('varying vec3 vWP;', 'varying vec3 vWP,vLP,vLN;float gMud=0.,gChr=0.;' + (o.am ? 'varying vec2 vM;' : '') + (o.pars || ''))
      .replace('#include <envmap_physical_pars_fragment>', DAYENV + ENVF)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (o.col || ''))
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (o.met || ''))
      .replace(
        '#include <lights_physical_fragment>',
        `{vec3 q=texture2D(uLM,(vWP.xz-vec2(${X0}.,${Z0}.))/vec2(${GW}.,${GH}.)).rgb;gEnv=.3+min(1.1,dot(q,vec3(.5,.35,.15))*1.6*uLamp);}\n#include <lights_physical_fragment>\n` +
          (o.lig || '')
      )
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + (o.end || '') + '\ngl_FragColor.rgb=min(gl_FragColor.rgb,vec3(.8));');
    if (o.end) s.fragmentShader = s.fragmentShader.replace('#include <premultiplied_alpha_fragment>', '');
  };
  return mat;
}
const MUD = 'float mu=fbm(vLP.zy*vec2(3.1,5.)+vLP.x*2.);gMud=clamp(smoothstep(.95,.22,vLP.y+(mu-.5)*.75)*.62+.05*mu,0.,.75);';
const paints = new Map(); // lakier: jeden materiał na typ i kolor
function paint(type, c) {
  const k = type + c;
  if (paints.has(k)) return paints.get(k);
  const D = SH(type).dec;
  const m = autoM(
    new THREE.MeshPhysicalMaterial({
      color: c,
      roughness: 0.42,
      metalness: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.07,
      side: THREE.DoubleSide,
      alphaToCoverage: true,
      envMapIntensity: 1
    }),
    'carp',
    '(1.15-metalnessFactor)',
    {
      u: D.u,
      pars: 'uniform sampler2D dCol,dDat;uniform vec4 dA,dT;uniform vec2 dB;',
      col: `{vec3 n=normalize(vLN),p=vLP;float a=min(abs(p.x),.93)*dA.x;vec2 t;vec3 sz=max(fwidth(p),vec3(1e-5));float lod=max(0.,log2(max(max(sz.x,sz.y),sz.z)*dA.x)-.5);a=max(a,1.+exp2(lod)*.5);if(abs(n.x)>.6){vec2 q=abs(p.zy-dT.xy);float z=p.z;if(p.x>0.&&q.x<dT.z&&q.y<dT.w)z=2.*dT.x-z;t=vec2((z+dA.w)*dA.x,(dA.z-p.y)*dA.x);}else if(abs(n.z)>.32)t=vec2((p.y-dA.y)*dA.x+(n.z<0.?768.:0.),dB.y+a);else t=vec2((p.z+dA.w)*dA.x,dB.x+a);
t/=vec2(${TW}.,${TH}.);vec4 d=textureLod(dCol,t,lod);vec2 e=textureLod(dDat,t,max(0.,lod-1.)).rg;float al=e.x<.04?1.:clamp((.5-e.x)/clamp(fwidth(e.x),.02,.6)+.5,0.,1.);if(e.x>.95||al<=.02)discard;diffuseColor.a=al;
if(gl_FrontFacing){diffuseColor.rgb=diffuseColor.rgb*(1.-d.a)*(.93+.12*fbm(p.zy*2.+p.x))+d.rgb;gChr=e.y;${MUD}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.058,.04),gMud);if(vLN.y<-.72){diffuseColor.rgb=vec3(.02,.017,.014);gMud=1.;}}else{diffuseColor.rgb=p.y>1.3?vec3(.2,.185,.15):vec3(.075,.06,.05);gMud=1.;}}`,
      met: 'metalnessFactor=mix(metalnessFactor*(1.-gMud),1.,gChr);roughnessFactor=mix(mix(roughnessFactor,.95,gMud),.14,gChr);',
      lig: 'material.clearcoat*=1.-min(1.,gMud*1.25);material.clearcoatRoughness+=gMud*.35;'
    }
  );
  paints.set(k, m);
  return m;
}
let atlasT; // tablice, zegary; prawy dolny róg biały
function atlas() {
  if (atlasT) return atlasT;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, 512, 256);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  ['XA 19-62', 'XT 04-17', 'MO 0331', 'XC 27-08', 'XB 55-12', 'XS 09-99'].forEach((t, i) => {
    const X = (i % 2) * 256,
      Y = (i >> 1) * 60;
    x.fillStyle = '#e8e6dc';
    x.fillRect(X, Y, 256, 60);
    x.fillStyle = '#0d0d0d';
    x.fillRect(X + 4, Y + 4, 248, 52);
    x.fillStyle = '#ece9dd';
    x.font = 'bold 46px "Arial Narrow",Arial,sans-serif';
    x.fillText(t, X + 128, Y + 32, 226);
  });
  x.fillStyle = '#15110d';
  x.fillRect(0, 184, 256, 72);
  for (const [a, r] of [
    [60, 28],
    [128, 20],
    [190, 28]
  ]) {
    x.fillStyle = '#d9cda4';
    x.beginPath();
    x.arc(a, 220, r, 0, 7);
    x.fill();
    x.strokeStyle = '#201a12';
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(a, 220);
    x.lineTo(a - r * 0.6, 220 - r * 0.5);
    x.stroke();
  }
  atlasT = new THREE.CanvasTexture(c);
  atlasT.colorSpace = THREE.SRGBColorSpace;
  atlasT.anisotropy = 4;
  return atlasT;
}
let trimM, glasM;
const PLT = { warszawa: 0, taxi: 1, mo: 2, syrena: 3, nysa: 4, sanit: 5 };
const mats = () => {
  if (trimM) return;
  trimM = autoM(new THREE.MeshStandardMaterial({ vertexColors: true, map: atlas(), roughness: 1, metalness: 1 }), 'cart', '(1.2-metalnessFactor)', {
    am: 1,
    col: MUD + 'gMud*=step(.02,vM.y)*.8;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.058,.04),gMud);',
    met: 'metalnessFactor=vM.x*(1.-gMud);roughnessFactor=mix(max(vM.y,.05),.95,gMud);'
  });
  glasM = autoM(
    new THREE.MeshPhysicalMaterial({
      color: '#0b100e',
      roughness: 0.03,
      metalness: 0,
      ior: 1.7,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      premultipliedAlpha: true,
      envMapIntensity: 1.25
    }),
    'carg',
    '.5',
    {
      end: 'gl_FragColor.rgb=totalSpecular+(totalDiffuse+totalEmissiveRadiance)*opacity;{float f=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);gl_FragColor.a=min(1.,opacity+f*.5);}'
    }
  );
};

/* drobne części: kolor + [metal, szorstkość]; uv na biały róg atlasu */
const CH = ['#c9c8c4', 1, 0.13],
  RB = ['#0b0b0b', 0, 0.9],
  LE = ['#4a2c1c', 0, 0.62];
function T(g, [c, me, ro], m, uv) {
  const k = g.attributes.uv;
  g = g.index ? g.toNonIndexed() : g.clone();
  if (m) g.applyMatrix4(m);
  const n = g.attributes.position.count,
    q = new THREE.Color(c),
    a = new Float32Array(n * 3),
    b = new Float32Array(n * 2),
    t = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    q.toArray(a, i * 3);
    b[i * 2] = me;
    b[i * 2 + 1] = ro;
    if (uv) {
      t[i * 2] = uv[0] + g.attributes.uv.getX(i) * uv[2];
      t[i * 2 + 1] = uv[1] + g.attributes.uv.getY(i) * uv[3];
    } else {
      t[i * 2] = 0.9;
      t[i * 2 + 1] = 0.1;
    }
  }
  if (m && m.determinant() < 0) throw 'odbicie';
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.setAttribute('aM', new THREE.BufferAttribute(b, 2));
  g.setAttribute('uv', new THREE.BufferAttribute(t, 2));
  return g;
}
function sweep(pts, ry, rx, seg = 5, up = V3(0, 1, 0), tap = 1) {
  // rurka o przekroju elipsy wzdłuż punktów
  const c = new THREE.CatmullRomCurve3(pts),
    n = pts.length,
    p = [],
    nn = [],
    ix = [];
  for (let i = 0; i < n; i++) {
    const t = c.getTangent(i / (n - 1)),
      s = t.clone().cross(up).normalize(),
      u = s.clone().cross(t),
      e = i && i < n - 1 ? 1 : tap;
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2 + 0.3,
        C = Math.cos(a),
        S = Math.sin(a);
      p.push(
        ...pts[i]
          .clone()
          .addScaledVector(s, C * rx * e)
          .addScaledVector(u, S * ry * e)
      );
      nn.push(
        ...s
          .clone()
          .multiplyScalar(C / rx)
          .addScaledVector(u, S / ry)
          .normalize()
      );
    }
  }
  for (let i = 0; i < n - 1; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * seg + j,
        b = i * seg + ((j + 1) % seg);
      ix.push(a, a + seg, b, b, a + seg, b + seg);
    }
  for (let j = 1; j < seg - 1; j++) {
    ix.push(0, j, j + 1);
    const e = (n - 1) * seg;
    ix.push(e, e + j + 1, e + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
  g.setIndex(ix);
  return g;
}
const pad = (w, h, d, a = 8, b = 6) => {
  const g = new THREE.SphereGeometry(1, a, b),
    p = g.attributes.position,
    q = v => Math.sign(v) * Math.abs(v) ** 0.45;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, (q(p.getX(i)) * w) / 2, (q(p.getY(i)) * h) / 2, (q(p.getZ(i)) * d) / 2);
  g.computeVertexNormals();
  return g;
};
const seq = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

const wheelG = (() => {
  let g;
  return () => {
    if (g) return g;
    const l = [],
      S = 15,
      z = M4(0, 0, 0, 0, 0, -Math.PI / 2); // oś x, lico na +x
    const tyre = lathe(
      [
        [0.2, -0.085],
        [0.29, -0.09],
        [0.327, -0.06],
        [0.335, 0],
        [0.327, 0.06],
        [0.29, 0.09],
        [0.225, 0.082]
      ],
      S
    );
    l.push(T(tyre, ['#0d0d0d', 0, 0.88], z));
    l.push(
      T(
        lathe(
          [
            [0.226, 0.083],
            [0.212, 0.07],
            [0.2, 0.03],
            [0.13, 0.045]
          ],
          S
        ),
        ['#8d8672', 0.1, 0.4],
        z
      )
    );
    l.push(
      T(
        lathe(
          [
            [0.135, 0.04],
            [0.13, 0.075],
            [0.1, 0.1],
            [0.05, 0.113],
            [0.0001, 0.116]
          ],
          S
        ),
        CH,
        z
      )
    );
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      l.push(T(new THREE.CircleGeometry(0.014, 5), RB, M4(0.045, Math.cos(a) * 0.165, Math.sin(a) * 0.165, 0, Math.PI / 2 - 0.12, 0)));
    }
    return (g = mergeGeometries(l));
  };
})();
const shells = new Map(),
  forms = new Map();
const SH = type => {
  if (shells.has(type)) return shells.get(type);
  const K = KS[VAN[type] ? 'n' : type === 'syrena' ? 's' : 'w'],
    body = forms.get(K.k) || shell(K);
  forms.set(K.k, body);
  const o = { K, body, dec: decals(K, type) };
  shells.set(type, o);
  o.glass = glassOf(o);
  parts(o, type);
  return o;
};
function glassOf({ K, body, dec }) {
  // szyby: te same trójkąty co otwory, 1 cm głębiej
  const P0 = body.attributes.position,
    N0 = body.attributes.normal,
    I = body.index.array,
    p = [],
    n = [],
    a = [V3(), V3(), V3()],
    b = [V3(), V3(), V3()],
    q = V3(),
    w = V3();
  for (let i = 0; i < I.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      a[j].fromBufferAttribute(P0, I[i + j]);
      b[j].fromBufferAttribute(N0, I[i + j]);
    }
    if (Math.max(a[0].y, a[1].y, a[2].y) < 0.95) continue;
    let h = 0;
    for (let u = 0; u <= 6 && !h; u++)
      for (let v = 0; v <= 6 - u; v++) {
        const t = [u / 6, v / 6, 1 - (u + v) / 6];
        q.set(0, 0, 0);
        w.set(0, 0, 0);
        for (let j = 0; j < 3; j++) {
          q.addScaledVector(a[j], t[j]);
          w.addScaledVector(b[j], t[j]);
        }
        if (dec.hole(q.x, q.y, q.z, w.normalize())) {
          h = 1;
          break;
        }
      }
    if (h)
      for (let j = 0; j < 3; j++) {
        p.push(...a[j].clone().addScaledVector(b[j], -0.01));
        n.push(...b[j]);
      }
  }
  for (const s of [1, -1]) {
    const [x, y, r] = K.lamp,
      z = Zs(K, x, y),
      g = new THREE.SphereGeometry(r * 1.45, 12, 3, 0, Math.PI * 2, 0, 0.76).toNonIndexed().applyMatrix4(M4(s * x, y, z + 0.03 - r * 0.85, Math.PI / 2));
    p.push(...g.attributes.position.array);
    n.push(...g.attributes.normal.array);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  return g;
}
function parts(o, type) {
  const { K } = o,
    { L, van } = K,
    sy = K.k === 's',
    l = [],
    F = (x, y, e = 0.012) => V3(x, y, Zs(K, x, y) + e),
    bar = (y, w, r = 0.014, n = 7) => {
      const X = seq(-w, w, n),
        z0 = F(0, y).z,
        k = (z0 - F(w, y).z) / w / w,
        d = Math.max(...X.map(x => F(x, y).z - z0 + k * x * x));
      l.push(
        T(
          sweep(
            X.map(x => V3(x, y, z0 + d - k * x * x)),
            r,
            0.02
          ),
          CH
        )
      );
    };
  // reflektory: czasza, żarówka, obręcz
  const [lx, ly, lr] = K.lamp,
    lz = Zs(K, lx, ly),
    fr = [],
    re = [];
  for (const s of [1, -1]) {
    l.push(
      T(
        lathe(
          [
            [lr * 1.03, -0.07],
            [lr * 1.03, 0.02],
            [lr * 0.95, 0.03],
            [lr * 0.8, -0.008],
            [lr * 0.5, -0.036],
            [0.001, -0.05]
          ],
          14
        ),
        ['#e8e8e4', 1, 0.1],
        M4(s * lx, ly, lz + 0.002, Math.PI / 2)
      ),
      T(new THREE.TorusGeometry(lr * 0.98, 0.016, 4, 16), CH, M4(s * lx, ly, lz + 0.03))
    );
    const g = new THREE.CircleGeometry(lr * 0.93, 14),
      k = g.attributes.position.count,
      c = new Float32Array(k * 3).fill(0.42);
    c.fill(1.5, 0, 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.applyMatrix4(M4(s * lx, ly, lz + 0.032));
    fr.push(g);
  }
  // grill i detale przodu
  if (K.k === 'w') {
    for (const [y, w, r] of [
      [0.735, 0.49, 0.018],
      [0.66, 0.5, 0.017],
      [0.59, 0.5, 0.017],
      [0.52, 0.49, 0.017],
      [0.45, 0.46, 0.015]
    ])
      bar(y, w, r);
    for (const s of [1, -1]) {
      l.push(T(sph(0.036, 9, 6), ['#d9b06a', 0, 0.15], M4(s * 0.6, 0.555, F(0.6, 0.555).z, 0, 0, 0, 1, 1, 0.5)));
    }
    l.push(
      T(
        sweep(
          seq(0.98, 1.98, 7).map(z => V3(0, hit(y => K.f(0, y, z), 1.4, 0.6) + 0.004, z)),
          0.012,
          0.012,
          4
        ),
        CH
      )
    );
  }
  if (sy) {
    for (const y of [0.645, 0.59, 0.535, 0.48]) bar(y, 0.37 - Math.abs(y - 0.56) * 0.6, 0.012);
    l.push(
      T(
        sweep(
          Array.from({ length: 21 }, (_, i) => {
            const a = (i * Math.PI) / 10;
            return F(Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6 * 0.4, 0.56 + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.6 * 0.125);
          }),
          0.014,
          0.014,
          4,
          V3(0, 0, 1)
        ),
        CH
      )
    );
    for (const s of [1, -1]) l.push(T(sph(0.032, 9, 6), ['#d9b06a', 0, 0.15], M4(s * 0.56, 0.555, F(0.56, 0.555).z, 0, 0, 0, 1, 1, 0.5)));
  }
  if (van) {
    for (const [y, w] of [
      [0.83, 0.3],
      [0.77, 0.32],
      [0.71, 0.335],
      [0.65, 0.345],
      [0.59, 0.35]
    ])
      bar(y, w, 0.015, 6);
    for (const s of [1, -1]) l.push(T(sph(0.036, 9, 6), ['#d9b06a', 0, 0.15], M4(s * 0.6, 0.62, F(0.6, 0.62).z, 0, 0, 0, 1, 1, 0.5)));
  }
  // zderzaki z kłami
  for (const e of [1, -1]) {
    const w = van ? 0.84 : sy ? 0.74 : 0.83,
      z = x => e * (L + 0.1 - 0.26 * Math.abs(x / w) ** 3.2),
      y = van ? 0.47 : 0.415;
    l.push(
      T(
        sweep(
          seq(-w, w, 11).map(x => V3(x * (1 + (e > 0 ? 0 : 0)), y, z(x))),
          0.062,
          0.022,
          6,
          undefined,
          0.5
        ),
        van ? ['#77776f', 0.7, 0.45] : CH
      )
    );
    for (const s of [1, -1]) {
      l.push(
        T(pad(0.055, 0.19, 0.07, 8, 5), CH, M4(s * w * 0.42, y + 0.015, z(w * 0.42) + e * 0.018)),
        T(box(0.05, 0.04, 0.2), RB, M4(s * w * 0.42, y, z(w * 0.42) - e * 0.11))
      );
    }
  }
  // tablice (przód na zderzaku, tył na klapie)
  const pi = PLT[type],
    uv = [(pi % 2) * 0.5, 1 - ((Math.floor(pi / 2) + 1) * 60) / 256, 0.5, 60 / 256],
    pl = new THREE.PlaneGeometry(0.42, 0.1);
  l.push(T(pl, ['#ffffff', 0, 0.5], M4(0, van ? 0.47 : 0.425, L + 0.132), uv));
  {
    const y = van ? 0.75 : 0.62,
      z = Math.min(Zs(K, 0, y + 0.05, -1), Zs(K, 0.2, y - 0.05, -1)) - 0.012;
    l.push(T(pl, ['#ffffff', 0, 0.5], M4(0, y, z, 0, Math.PI), uv), T(pad(0.16, 0.035, 0.05, 8, 5), CH, M4(0, y + 0.075, z - 0.015)));
  }
  // tylne lampy
  {
    const [x, y] = van ? [0.68, 0.85] : sy ? [0.6, 0.66] : [0.62, 0.67];
    for (const s of [1, -1]) {
      const z = Zs(K, x, y, -1);
      l.push(T(new THREE.TorusGeometry(0.043, 0.011, 4, 10), CH, M4(s * x, y, z - 0.012, 0, Math.PI)));
      re.push(
        sph(0.042, 10, 6)
          .toNonIndexed()
          .applyMatrix4(M4(s * x, y, z - 0.01, 0, 0, 0, 1, 1.0, 0.7))
      );
    }
  }
  for (const s of [1, -1]) {
    const side = (a, b, n, y, e, r, m, rx = 0.009) => {
      let q = seq(a, b, n).map(z => {
        const Y = typeof y === 'number' ? y : y(z);
        return V3(s * (Xs(K, Y, z) + e), Y, z);
      });
      l.push(T(sweep(q, r, rx, 4), m));
    };
    // listwy i rynienki
    if (K.k === 'w') {
      if (type === 'warszawa') side(-1.85, 1.85, 17, z => 0.83 - 0.035 * sst(1, 2, Math.abs(z)), 0.001, 0.011, CH);
      side(-1.15, 0.5, 11, spl([-1.15, 1.2], [-0.9, 1.38], [-0.5, 1.49], [0, 1.515], [0.35, 1.46], [0.5, 1.36]), 0.004, 0.009, ['#8a8a86', 0.9, 0.3]);
    }
    if (sy) {
      side(-1.6, 1.6, 16, 0.79, 0.001, 0.011, CH);
      side(-1, 0.35, 10, spl([-1, 1.17], [-0.75, 1.37], [-0.4, 1.425], [0, 1.41], [0.35, 1.31]), 0.004, 0.008, ['#8a8a86', 0.9, 0.3]);
    }
    if (van) side(-1.8, 1.25, 10, 1.86, 0.004, 0.012, ['#6f6e66', 0.6, 0.45], 0.012);
    // klamki, zawiasy, lusterko
    for (const [z, y] of van
      ? [
          [0.86, 1.08],
          [0.04, 1.08]
        ]
      : sy
        ? [[0.42, 0.86]]
        : [
            [-0.12, 0.9],
            [-0.4, 0.9]
          ]) {
      const x = Xs(K, y, z);
      l.push(T(pad(0.022, 0.024, 0.15, 6, 5), CH, M4(s * (x + 0.028), y, z)), T(sph(0.017, 6, 4), CH, M4(s * (x + 0.01), y, z + (sy ? -0.05 : 0.05))));
    }
    if (s > 0) {
      const z = van ? 1.62 : sy ? 0.62 : 0.82,
        y = van ? 1.24 : sy ? 0.98 : 1.03,
        x = Xs(K, y, z);
      l.push(
        T(sweep([V3(x - 0.02, y, z), V3(x + 0.07, y + 0.06, z + 0.01), V3(x + 0.12, y + 0.13, z)], 0.007, 0.007, 4), CH),
        T(
          lathe(
            [
              [0.001, -0.022],
              [0.05, -0.008],
              [0.058, 0.006],
              [0.001, 0.007]
            ],
            10
          ),
          CH,
          M4(x + 0.13, y + 0.17, z, -Math.PI / 2)
        )
      );
    }
    // wycieraczki
    {
      const y = van ? 1.36 : sy ? 1.1 : 1.17;
      l.push(
        T(
          sweep(
            [
              V3(s * 0.3, y - 0.03, Zs(K, 0.3, y - 0.03) + 0.012),
              V3(s * 0.2, y + 0.08, Zs(K, 0.2, y + 0.08) + 0.014),
              V3(s * 0.1, y + 0.19, Zs(K, 0.1, y + 0.19) + 0.014)
            ],
            0.006,
            0.006,
            3
          ),
          ['#1b1b1b', 0.4, 0.5]
        )
      );
    }
    // nadkola
    for (const w of K.wz) {
      const g = new THREE.CylinderGeometry(K.Ra + 0.012, K.Ra + 0.012, 0.46, 10, 1, true, -0.12, Math.PI + 0.24),
        i = g.index.array;
      for (let j = 0; j < i.length; j += 3) [i[j], i[j + 1]] = [i[j + 1], i[j]];
      const nn = g.attributes.normal;
      for (let j = 0; j < nn.count; j++) nn.setXYZ(j, -nn.getX(j), -nn.getY(j), -nn.getZ(j));
      l.push(
        T(g, ['#0a0908', 0, 1], M4(s * (K.wx - 0.13), 0.335, w, 0, 0, Math.PI / 2)),
        T(new THREE.CircleGeometry(K.Ra + 0.012, 8, -0.12, Math.PI + 0.24), ['#0a0908', 0, 1], M4(s * (K.wx - 0.36), 0.335, w, 0, (s * Math.PI) / 2))
      );
    }
  }
  // wnętrze: podłoga, kanapy, deska, kierownica
  const fl = van ? 0.52 : 0.36,
    W2 = K.wx * 2 - 0.06,
    zs = van ? 0.92 : sy ? -0.12 : 0.02,
    zd = van ? 1.52 : sy ? 0.5 : 0.66,
    yd = van ? 1.14 : sy ? 0.93 : 0.97,
    wh = van ? 1.42 : 1.3;
  l.push(T(box(W2 - 0.3, 0.05, L * 1.8), ['#0d0c0b', 0, 1], M4(0, 0.3, 0)));
  const sofa = (z, h, w = wh * (sy ? 0.86 : 0.92)) => l.push(T(pad(w, 0.2, 0.52), LE, M4(0, h, z)), T(pad(w, 0.56, 0.15), LE, M4(0, h + 0.3, z - 0.3, -0.2)));
  sofa(zs, fl + 0.2);
  if (!van) sofa(sy ? -0.68 : -0.8, fl + (sy ? 0.14 : 0.2), sy ? 0.98 : 1.12);
  else if (type === 'nysa') {
    sofa(0.05, fl + 0.2);
    sofa(-0.85, fl + 0.2);
  } else l.push(T(pad(0.6, 0.1, 1.8), ['#d8d4c6', 0, 0.8], M4(-0.35, fl + 0.35, -0.75)));
  l.push(
    T(pad(wh * (sy ? 0.84 : 0.9), 0.17, 0.16), ['#2c2a26', 0.1, 0.4], M4(0, yd, zd)),
    T(new THREE.PlaneGeometry(0.34, 0.1), ['#ffffff', 0, 0.5], M4(0.34, yd + 0.01, zd - 0.083, 0, Math.PI), [0, 0, 0.5, 0.28])
  );
  if (type === 'taxi') l.push(T(box(0.12, 0.05, 0.07), CH, M4(0, 1.605, 0.02)));
  l.push(T(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 6), ['#3a332c', 0.7, 0.6], M4(-0.45, 0.29, -L - 0.02, Math.PI / 2)));
  {
    const y = yd + 0.05,
      z = zd - 0.24,
      a = van ? 1.05 : 0.62;
    const kl = [
      T(new THREE.TorusGeometry(0.19, 0.012, 4, 16), ['#17120d', 0, 0.35], M4(0.34, y, z, a)),
      T(box(0.37, 0.014, 0.014), ['#17120d', 0.3, 0.35], M4(0.34, y, z, a)),
      T(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 5, 1, true), RB, M4(0.34, y - 0.1, z + 0.13, a + Math.PI / 2)),
      T(sph(0.032, 7, 5), CH, M4(0.34, y, z, 0))
    ];
    o.kier = [0.34, y, z, a];
    o.kierN = kl.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count), 0);
    l.push(...kl); /* na końcu bryły, żeby widok ze środka mógł ją schować */
  }
  o.trim = mergeGeometries(l);
  o.front = mergeGeometries(fr);
  o.rear = mergeGeometries(
    re.map(g => {
      g.deleteAttribute('uv');
      return g;
    })
  );
}

const VAN = { nysa: 1, sanit: 1 };
export const CARN = {
  ...NAZWY,
  warszawa: 'Warszawa M-20',
  taxi: 'Warszawa – taksówka',
  mo: 'Warszawa MO',
  syrena: 'Syrena 101',
  nysa: 'Nysa N59',
  sanit: 'Nysa – sanitarka'
};
let signT;
const sign = () => {
  if (signT) return signT;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 48;
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, 128, 48);
  x.fillStyle = '#100a04';
  x.font = 'bold 40px Arial,sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('TAXI', 64, 26);
  signT = new THREE.CanvasTexture(c);
  signT.colorSpace = THREE.SRGBColorSpace;
  return signT;
};
const signG = box(0.4, 0.14, 0.13);
{
  const u = signG.attributes.uv;
  for (let i = 0; i < u.count; i++) if (i < 16) u.setXY(i, 0.02, 0.02);
}
signG.translate(0, 1.69, 0.02);
const beacG = lathe(
    [
      [0.085, 0],
      [0.085, 0.03],
      [0.07, 0.1],
      [0.035, 0.135],
      [0.001, 0.14]
    ],
    12
  ),
  FLIP = M4(0, 0, 0, 0, Math.PI);
export function car(type = 'warszawa', color) {
  if (POJ[type]) {
    const g = pojazd(type, color, { lampy, snop });
    lights(g, 0);
    return g;
  }
  mats();
  const c = color || { warszawa: '#2b2a28', taxi: '#23262b', mo: '#3f5160', syrena: '#6b6148', nysa: '#4e5a4c', sanit: '#cfc9b8' }[type],
    S0 = SH(type),
    { K } = S0,
    { L } = K,
    g = new THREE.Group(),
    wheels = [];
  const add = (q, m, sh) => {
    const o = new THREE.Mesh(q, m);
    o.castShadow = !!sh;
    g.add(o);
    return o;
  };
  for (const s of [-1, 1])
    for (const z of K.wz) {
      const w = new THREE.Group(),
        a = new THREE.Object3D();
      a.rotation.x = z + s;
      w.add(a);
      w.position.set(s * K.wx, 0.335, z);
      w.userData.f = z > 0;
      g.add(w);
      wheels.push(w);
    }
  const im = new THREE.InstancedMesh(wheelG(), trimM, 4),
    sync = () => {
      wheels.forEach((w, i) => {
        w.updateMatrix();
        w.children[0].updateMatrix();
        const m = tmpM.multiplyMatrices(w.matrix, w.children[0].matrix);
        if (i < 2) m.multiply(FLIP);
        im.setMatrixAt(i, m);
      });
      im.instanceMatrix.needsUpdate = true;
    };
  sync();
  im.boundingSphere = new THREE.Sphere(V3(0, 0.335, 0), 2.2);
  im.castShadow = true;
  let last = 1e9;
  const up = im.updateMatrixWorld;
  im.updateMatrixWorld = function (f) {
    const h =
      wheels[0].children[0].rotation.x * 7 +
      wheels[1].rotation.y +
      wheels[0].rotation.y * 3 +
      (wheels[0].scale.x + wheels[1].scale.x * 2 + wheels[2].scale.x * 4 + wheels[3].scale.x * 8) * 1000 +
      wheels.reduce((a, w) => a + w.position.z * 37 + w.position.y * (91 + w.position.x) + w.rotation.z * 53, 0);
    if (h !== last) {
      last = h;
      sync();
    }
    up.call(this, f);
  };
  g.add(im);
  const body = add(S0.body, paint(type, c), 1);
  const trimO = add(S0.trim, trimM, 1);
  const glass = add(S0.glass, glasM);
  glass.renderOrder = 2;
  const front = new THREE.MeshBasicMaterial({ color: '#fff', vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }),
    rear = lit(new THREE.MeshStandardMaterial({ color: '#5a0503', roughness: 0.18 }), { key: 'rear', k: '1.' });
  const lam = add(S0.front, front);
  lam.renderOrder = 1;
  add(S0.rear, rear);
  const lp = lampy(type, S0.front, S0.rear),
    beam = snop(lp);
  g.add(beam);
  let roof;
  if (type === 'taxi') roof = add(signG, new THREE.MeshBasicMaterial({ map: sign(), color: new THREE.Color(1.8, 1.1, 0.35) }));
  if (type === 'mo' || type === 'sanit') {
    roof = add(beacG, new THREE.MeshBasicMaterial({ color: '#113' }));
    roof.position.set(0, K.van ? 1.97 : 1.585, K.van ? 0.95 : 0);
  }
  g.userData = { type, front, rear, beam, wheels, roof, body, glass, lp, L, W: 0.88, color: c, siren: 0, kier: S0.kier, kierN: S0.kierN, trimO };
  lights(g, 0);
  return g;
}
const tmpM = new THREE.Matrix4();
/* gdzie auto naprawdę ma lampy: środek lewego klosza [x, y, z, promień] z przodu i z tyłu; stąd biorą się snopy, światło na drodze i kierunkowskazy */
const LP = new Map(),
  SN = new Map();
function lampy(k, przod, tyl) {
  if (LP.has(k)) return LP.get(k);
  const m = (g, zn) => {
      const p = g.attributes.position,
        b = new THREE.Box3(),
        v = V3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        if (v.x > 0.001) b.expandByPoint(v);
      }
      const jed = b.min.x < 0.1;
      return [jed ? 0 : (b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, zn > 0 ? b.max.z : b.min.z, jed ? b.max.x : (b.max.x - b.min.x) / 2];
    },
    o = { p: m(przod, 1), t: m(tyl, -1) };
  LP.set(k, o);
  return o;
}
function snop({ p: [x, y, z] }) {
  const k = x.toFixed(2);
  if (!SN.has(k))
    SN.set(
      k,
      mergeGeometries(
        (x ? [x, -x] : [0]).map(q => {
          const g = new THREE.CylinderGeometry(0.08, 1.7, 9, 16, 1, true);
          g.translate(0, -4.5, 0);
          g.rotateX(-Math.PI / 2 + 0.06);
          g.translate(q, 0, 0);
          return g;
        })
      )
    );
  const m = new THREE.Mesh(SN.get(k), beamMat);
  m.position.set(0, y, z);
  m.layers.set(1);
  return m;
}
const beamMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
  vertexShader:
    'varying float z;varying vec3 n,v;void main(){z=position.z;vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*m;}',
  fragmentShader:
    'varying float z;varying vec3 n,v;void main(){float a=pow(1.-clamp(z/9.,0.,1.),2.2)*pow(abs(dot(n,v)),1.6);gl_FragColor=vec4(vec3(1.,.86,.6)*a*.13,1.);}'
});
export function lights(g, on) {
  const u = g.userData;
  u.front.color.setRGB(...(on ? [5, 4.2, 2.8] : [0.02, 0.02, 0.018]));
  u.rear.emissive.setRGB(...(on ? [2.2, 0.07, 0.03] : [0.02, 0.001, 0]));
  u.beam.visible = !!on;
  u.on = on;
}
