// Kopanie na żywo: przekrój ziemi z boku. Na dole kopie twoja postać, nad głową chodzi strażnik albo przechodzień. Trzy scenerie: bank, więzienie, kaplica.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { ROOMS, basic, txt } from './rooms.js';
import { person, animate } from './people.js';
import { mini } from './ui.js';
import { S } from './audio.js';
const { G } = C,
  PI = Math.PI,
  R = Math.random,
  V3 = THREE.Vector3,
  X0 = 1350,
  Z = { bank: 590, wiezienie: 630, kaplica: 670 },
  /* poziom ulicy albo podłogi nad tunelem */ GORA = 2.8,
  clamp = C.clamp,
  LT = {
    key: { p: [7, 4.6, 9], t: [7, 1.2, 1], c: '#ffcf9a', i: 62, a: 0.8, n: 1, d: 26 },
    cool: { p: [7, 5, 3], t: [7, 2.8, 1.4], c: '#ffe9b8', i: 20, a: 0.5, n: 0.7, d: 9 },
    pt: { p: [5, 1.2, 1.7], c: '#ff9a4a', i: 7, d: 6, fl: 1 },
    hemi: ['#4a5a78', '#2a2018', 0.5],
    ex: 1.6,
    sat: 0.78
  };
const pokoj = (id, build) => ({
  id: 'tunel_' + id,
  n: 'Podkop',
  x: X0,
  z: Z[id],
  w: 20,
  d: 30,
  h: 5.6,
  look: [7, 1],
  out: [7, 3],
  lock: () => 1,
  solid: [],
  light: () => LT,
  build
});
/* piwnica, z której idzie tunel: ceglana ściana z wybitą dziurą, drabina, beczka, słoiki */
function piwnica(k) {
  k.tex('cegla', 'cegla', { c: '#6a4436', d: '#3a3430' }, 1.6);
  k.tex('beton', 'beton', { c: '#4a4842' }, 2);
  k.bx('beton', 2.4, 0.3, 2.4, 1.2, -0.3, 1.2, { r: 0, w: 1 });
  k.bx('cegla', 2.4, 2.6, 0.3, 1.2, 0, 0.1, { r: 0, w: 1 });
  k.bx('cegla', 0.35, 2.6, 2.3, 0.1, 0, 1.2, { r: 0, w: 1 });
  k.bx('cegla', 0.32, 1.0, 2.3, 2.45, 1.6, 1.2, { r: 0, w: 1 });
  for (let i = 0; i < 9; i++) k.bx('cegla', 0.24, 0.07, 0.12, 2.45 + (i % 3) * 0.05 - 0.1, 1.53 - (i % 2) * 0.06, 0.3 + i * 0.25, { r: 0.01, ry: i * 0.4 });
  for (let i = 0; i < 12; i++) k.bx('cegla', 0.24, 0.07, 0.12, 1.5 + ((i * 37) % 10) * 0.07, (i % 3) * 0.07, 0.5 + ((i * 13) % 9) * 0.08, { r: 0.01, ry: i });
  for (const e of [-0.2, 0.2]) k.bx('drewno', 0.05, 2.7, 0.05, 0.55, 0, 0.75 + e, { rz: -0.08 });
  for (let y = 0.3; y < 2.6; y += 0.32) k.bx('drewno', 0.04, 0.035, 0.42, 0.55 + (y - 1.3) * 0.08, y, 0.75, {});
  k.cy('drewno', 0.28, 0.28, 0.75, 1.5, 0, 0.55, { n: 18 });
  for (const y of [0.12, 0.6]) k.cy('zelazo', 0.288, 0.288, 0.045, 1.5, y, 0.55, { n: 18 });
  k.bx('drewno', 1.3, 0.04, 0.26, 1.25, 1.5, 0.36, {});
  for (let i = 0; i < 5; i++) {
    k.cy('szklo', 0.055, 0.055, 0.15, 0.8 + i * 0.22, 1.54, 0.36, { n: 12, c: ['#8a5a30', '#5a6a3a', '#8a3a2a'][i % 3] });
    k.cy('zelazo', 0.05, 0.05, 0.02, 0.8 + i * 0.22, 1.69, 0.36, { n: 12 });
  }
  k.sack(1.2, 0, 1.9, 0.7);
  k.sack(0.8, 0, 2.05, 0.55);
}
const strop = (k, m) => k.bx(m, 20, 0.2, 2.4, 10, GORA - 0.2, 1.2, { r: 0, w: 1 });
ROOMS.push(
  pokoj('bank', k => {
    basic(k);
    piwnica(k);
    k.tex('mur', 'tynk', { c: '#8a8468', d: '#5a4c3a', peel: 0.8 }, 2.4);
    k.tex('olej', 'tynk', { c: '#3f5246', d: '#6a6450', peel: 0.84, r: 0.35 }, 2.2);
    k.tex('kaf', 'kafle', { c: '#8a8470', d: '#3a352c', n: 4, mode: 1, r: 0.3 }, 1.4, { env: 1 });
    strop(k, 'kaf');
    k.bx('mur', 20, 2.6, 0.3, 10, GORA, 0.15, { r: 0, w: 1 });
    k.bx('olej', 20, 1.25, 0.02, 10, GORA, 0.31, { r: 0, w: 1 });
    k.bx('czarne', 20, 0.03, 0.03, 10, GORA + 1.25, 0.31, {});
    for (const x of [3.6, 9.4]) {
      k.bx('drewno', 1.15, 2.15, 0.07, x, GORA, 0.34, { r: 0.01 });
      for (const y of [0.25, 1.15]) k.bx('drewno', 0.8, 0.72, 0.03, x, GORA + y, 0.39, { r: 0.02, c: '#8a7a66' });
      k.sp('mosiadz', 0.035, x + 0.45, GORA + 1.05, 0.42, { n: 10 });
    }
    k.pic(
      1.5,
      0.3,
      (g, w, h) => ((g.fillStyle = '#1c1a15'), g.fillRect(0, 0, w, h), txt(g, 'KASA GŁÓWNA', w / 2, h / 2, h * 0.6, '#e8dcb8')),
      9.4,
      GORA + 2.33,
      0.33,
      {}
    );
    /* skarbiec na końcu */
    k.bx('zelazo', 1.9, 2.3, 0.14, 14.6, GORA, 0.4, { r: 0.03 });
    k.cy('mosiadz', 0.3, 0.3, 0.07, 14.6, GORA + 1.0, 0.52, { n: 26, rx: PI / 2 });
    for (let i = 0; i < 4; i++) k.bx('mosiadz', 0.84, 0.03, 0.03, 14.6, GORA + 1.03, 0.58, { rz: (i * PI) / 4 });
    for (const y of [0.35, 1.8]) k.bx('czarne', 0.16, 0.3, 0.1, 13.72, GORA + y, 0.5, { r: 0.02 });
    k.pic(
      1.3,
      0.3,
      (g, w, h) => ((g.fillStyle = '#5a1410'), g.fillRect(0, 0, w, h), txt(g, 'SKARBIEC', w / 2, h / 2, h * 0.66, '#efe3bd')),
      14.6,
      GORA + 2.4,
      0.33,
      {}
    );
    k.bx('drewno', 1.3, 0.05, 0.4, 6.5, GORA + 0.45, 0.6, { r: 0.015 });
    for (const e of [-0.55, 0.55]) k.bx('zelazo', 0.05, 0.45, 0.36, 6.5 + e, GORA, 0.6, {});
    k.cy('mosiadz', 0.18, 0.13, 0.5, 12, GORA, 0.65, { n: 14 });
  }),
  pokoj('wiezienie', k => {
    basic(k);
    piwnica(k);
    k.tex('mur', 'cegla', { c: '#5e3a30', d: '#2e2a28' }, 2);
    k.tex('bruk', 'beton', { c: '#45443e', r: 0.4 }, 2);
    strop(k, 'bruk');
    k.bx('mur', 20, 2.8, 0.3, 10, GORA, 0.15, { r: 0, w: 1 });
    for (let i = 0; i < 6; i++) {
      const x = 3.2 + i * 2.9;
      k.bx('czarne', 0.9, 0.7, 0.05, x, GORA + 1.45, 0.3, { r: 0 });
      for (let j = 0; j < 5; j++) k.cy('zelazo', 0.014, 0.014, 0.74, x - 0.34 + j * 0.17, GORA + 1.43, 0.36, { n: 7 });
      k.bx('bruk', 1.1, 0.08, 0.14, x, GORA + 1.37, 0.34, {});
      if (i % 3 === 1) k.em(new THREE.PlaneGeometry(0.86, 0.66), '#d89a4a', 0.5, x, GORA + 1.8, 0.33);
    }
    k.bx('zelazo', 1.1, 2.1, 0.08, 17.6, GORA, 0.34, { r: 0.02 });
  }),
  pokoj('kaplica', k => {
    basic(k);
    k.pic(
      20,
      5,
      (g, w, h) => {
        const q = g.createLinearGradient(0, 0, 0, h);
        q.addColorStop(0, '#0a0f1a');
        q.addColorStop(0.7, '#25324a');
        q.addColorStop(1, '#1a2230');
        g.fillStyle = q;
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#e6e2cc';
        g.beginPath();
        g.arc(13.6, 1.15, 0.34, 0, 7);
        g.fill();
        g.fillStyle = '#0b0e12';
        for (let i = 0; i < 26; i++) {
          const x = i * 0.82,
            e = 1.1 + ((i * 47) % 13) * 0.1;
          g.beginPath();
          g.moveTo(x - 0.7, h);
          g.lineTo(x, h - e - 0.6);
          g.lineTo(x + 0.7, h);
          g.fill();
        }
        /* kaplica */ g.fillStyle = '#131319';
        g.fillRect(3.1, h - 2.5, 2.5, 2.5);
        g.beginPath();
        g.moveTo(2.8, h - 2.45);
        g.lineTo(4.35, h - 4);
        g.lineTo(5.9, h - 2.45);
        g.fill();
        g.fillRect(4.05, h - 4.5, 0.6, 1.2);
        g.fillRect(4.32, h - 4.9, 0.06, 0.5);
        g.fillRect(4.2, h - 4.75, 0.3, 0.06);
        g.fillStyle = '#c88a3a';
        g.fillRect(4.15, h - 1.7, 0.4, 0.75);
      },
      10,
      GORA + 2.3,
      -2.2,
      { e: 1, px: 50 }
    );
    k.tex('trawa', 'tkanina', { c: '#2c3620' }, 0.5);
    k.tex('kam', 'beton', { c: '#5a5a54' }, 1);
    k.bx('trawa', 8.2, 0.1, 4.6, 4.1, GORA - 0.1, 0.1, { r: 0, w: 1 });
    k.bx('trawa', 10.1, 0.1, 4.6, 14.95, GORA - 0.1, 0.1, { r: 0, w: 1 });
    k.bx('trawa', 1.7, 0.1, 3.0, 9.05, GORA - 0.1, -0.7, { r: 0, w: 1 });
    for (const [x, z, s] of [
      [2.2, -0.8, 1],
      [6.9, -1.1, 0.85],
      [12.6, -0.9, 1],
      [15.3, -1.2, 1.15]
    ]) {
      k.bx('kam', 0.12 * s, 1.15 * s, 0.1, x, GORA, z, { r: 0.02, rz: (s - 1) * 0.3 });
      k.bx('kam', 0.62 * s, 0.12 * s, 0.1, x, GORA + 0.72 * s, z, { r: 0.02, rz: (s - 1) * 0.3 });
      k.bx('kam', 0.7 * s, 0.14, 0.3, x, GORA, z, { r: 0.02 });
    }
    for (let i = 0; i < 90; i++) {
      const x = (i * 0.731) % 20,
        z = 2.3 - ((i * 0.377) % 2.2);
      if (x > 8.05 && x < 10.05 && z > 0.7) continue;
      k.cy('trawa', 0.014, 0.001, 0.14 + ((i * 7) % 5) * 0.03, x, GORA, z, { n: 4, rz: ((i % 7) - 3) * 0.07, c: '#8a9a5a' });
    }
  })
);

/* ---------- ziemia ---------- */
let MZ = null,
  GR = null;
function ziemia() {
  if (MZ) return MZ;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d'),
    r = W.rng(41);
  x.fillStyle = '#4e3a27';
  x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) {
    const a = r() * 512,
      b = r() * 512,
      q = r() ** 3 * 11 + 0.8,
      l = 22 + r() * 38;
    x.fillStyle = `hsla(${24 + r() * 12},${24 + r() * 16}%,${l * 0.62}%,.5)`;
    for (const [u, v] of [
      [0, 0],
      [512, 0],
      [0, 512]
    ]) {
      x.beginPath();
      x.ellipse(a - u, b - v, q, q * (0.5 + r() * 0.5), r() * 3, 0, 7);
      x.fill();
    }
  }
  for (let i = 0; i < 46; i++) {
    const a = 20 + r() * 470,
      b = 20 + r() * 470,
      q = 4 + r() * 11;
    x.fillStyle = `hsl(36,8%,${26 + r() * 22}%)`;
    x.beginPath();
    x.ellipse(a, b, q, q * 0.66, r() * 3, 0, 7);
    x.fill();
    x.fillStyle = '#0005';
    x.beginPath();
    x.ellipse(a, b + q * 0.5, q * 0.9, q * 0.24, 0, 0, 7);
    x.fill();
  }
  x.strokeStyle = '#8a6a4a66';
  for (let i = 0; i < 16; i++) {
    let a = r() * 512,
      b = r() * 512;
    x.lineWidth = 1 + r() * 1.6;
    x.beginPath();
    x.moveTo(a, b);
    for (let j = 0; j < 5; j++) x.lineTo((a += (r() - 0.5) * 50), (b += r() * 26));
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  MZ = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 2.4, roughness: 0.96 });
  GR = new THREE.MeshStandardMaterial({ map: t, roughness: 1, color: '#c8b49a' });
  return MZ;
}
/* bryła ziemi z teksturą liczoną z położenia, żeby warstwy się nie przesuwały */
function bryla(L) {
  const p = [],
    n = [],
    u = [],
    ile = [];
  for (const [x0, x1, y0, y1, z0, z1] of L) {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(),
      a = g.attributes.position,
      b = g.attributes.normal;
    for (let i = 0; i < a.count; i++) {
      const X = a.getX(i) + (x0 + x1) / 2,
        Y = a.getY(i) + (y0 + y1) / 2,
        Q = a.getZ(i) + (z0 + z1) / 2,
        nx = Math.abs(b.getX(i)),
        ny = Math.abs(b.getY(i));
      p.push(X, Y, Q);
      n.push(b.getX(i), b.getY(i), b.getZ(i));
      u.push(...(nx > 0.5 ? [Q / 1.9, Y / 1.9] : ny > 0.5 ? [X / 1.9, Q / 1.9] : [X / 1.9, Y / 1.9]));
    }
    ile.push(a.count);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  return new THREE.Mesh(g, ziemia());
}
const SKOK = 0.1,
  DREW = () => new THREE.MeshStandardMaterial({ color: '#6a4c2e', roughness: 0.85 }),
  ZEL = () => new THREE.MeshStandardMaterial({ color: '#77746c', roughness: 0.4, metalness: 0.7 });
function lopata() {
  const g = new THREE.Group(),
    d = DREW(),
    z = ZEL(),
    a = (geo, m, y, zz = 0, rx = 0) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(0, y, zz);
      o.rotation.x = rx;
      o.castShadow = true;
      g.add(o);
    };
  a(new THREE.CylinderGeometry(0.016, 0.018, 0.72, 8), d, 0.1);
  a(new THREE.CylinderGeometry(0.014, 0.014, 0.13, 8).rotateZ(PI / 2), d, -0.27);
  a(new THREE.BoxGeometry(0.17, 0.25, 0.012), z, 0.56);
  a(new THREE.ConeGeometry(0.085, 0.09, 4).scale(1, 1, 0.1), z, 0.72);
  return g;
}
function latarnia() {
  const g = new THREE.Group(),
    z = ZEL();
  const c = (r0, r1, h, y, m) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 12), m);
    o.position.y = y;
    g.add(o);
  };
  c(0.065, 0.065, 0.05, 0, z);
  c(0.045, 0.045, 0.13, 0.09, new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 1.9, 0.7) }));
  c(0.06, 0.02, 0.05, 0.18, z);
  const o = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.004, 5, 16), z);
  o.position.y = 0.24;
  g.add(o);
  return g;
}
/* jeden zamach: k od 0 do 1; zwraca kąty [bark, łokieć, skłon, skręt] */
const KL = [
  [0, -0.75, -1.05, 0.34, 0],
  [0.26, -0.35, -1.75, 0.16, 0.34],
  [0.44, -1.52, -0.22, 0.6, -0.16],
  [0.62, -1.3, -0.7, 0.42, 0],
  [0.84, -1.05, -1.1, 0.12, 0.95],
  [1, -0.75, -1.05, 0.34, 0]
];
const zamach = k => {
  let i = 1;
  while (i < KL.length - 1 && KL[i][0] < k) i++;
  const A = KL[i - 1],
    B = KL[i];
  let t = clamp((k - A[0]) / (B[0] - A[0]), 0, 1);
  t = t * t * (3 - 2 * t);
  return [1, 2, 3, 4].map(j => A[j] + (B[j] - A[j]) * t);
};
const r1 = new V3(),
  r2 = new V3(),
  os = new V3(),
  gora = new V3(0, 1, 0);

/* ---------- scena ---------- */
function scena(tryb, etap) {
  const g = new THREE.Group(),
    dol = tryb === 'kaplica',
    z0 = Z[tryb];
  g.position.set(X0, 0, z0);
  C.scene.add(g);
  const add = o => {
    o.traverse?.(q => {
      if (q.isMesh) q.castShadow = q.receiveShadow = true;
    });
    g.add(o);
    return o;
  };
  /* tunel: od xa do xb w tym etapie; przy kaplicy dół: od ya w dół do yb */
  const A = dol ? [GORA - 0.15, 1.75, 0.7][etap - 1] : 2.9 + (etap - 1) * 3.6,
    B = dol ? [0, 1.75, 0.7, -0.1][etap] : A + 3.6,
    TL = 1.62;
  add(
    bryla(
      dol
        ? [
            [0, 8.2, -6, GORA - 0.1, 0, 2.4],
            [9.9, 20, -6, GORA - 0.1, 0, 2.4],
            [8.2, 9.9, -6, GORA - 0.1, 0, 0.8],
            [8.2, 9.9, -6, B, 0.8, 2.4]
          ]
        : [
            [0, 20, -6, -0.3, 0, 2.4],
            [2.4, 20, -0.3, 0, 0, 2.4],
            [2.6, 20, TL, GORA - 0.2, 0, 2.4],
            [2.4, 20, 0, TL, 0, 0.6]
          ]
    )
  );
  /* ziemia do wykopania: plastry, pierwszy znika pierwszy */
  const P = [];
  if (dol) for (let y = A; y > B + 0.001; y -= SKOK) P.push([8.2, 9.9, Math.max(B, y - SKOK) - 0.006, y, 0.8, 2.4]);
  else {
    for (let x = A; x < B - 0.001; x += SKOK) P.push([x, x + SKOK + 0.006, 0, TL, 0.6, 2.4]);
    P.push([B, 20, 0, TL, 0.6, 2.4]);
  }
  const pl = add(bryla(P)),
    nP = dol ? P.length : P.length - 1;
  pl.castShadow = false;
  /* grudy na czole, na krawędziach i w powietrzu */
  const gg = new THREE.DodecahedronGeometry(1, 0),
    N1 = 26,
    czolo = new THREE.InstancedMesh(gg, GR, N1),
    N2 = 150,
    brzeg = new THREE.InstancedMesh(gg, GR, N2),
    N3 = 90,
    lot = new THREE.InstancedMesh(gg, GR, N3),
    M = new THREE.Matrix4(),
    E = new THREE.Euler(),
    Q = new THREE.Quaternion(),
    sk = new V3(),
    po = new V3(),
    ust = (o, i, x, y, z, s) => {
      E.set(i * 1.7, i * 2.3, i);
      o.setMatrixAt(i, M.compose(po.set(x, y, z), Q.setFromEuler(E), sk.set(s, s * 0.8, s)));
    };
  for (const o of [czolo, brzeg, lot]) {
    o.frustumCulled = false;
    add(o);
    o.castShadow = o.receiveShadow = true;
  }
  for (let i = 0; i < N2; i++) {
    const q = R();
    if (dol) ust(brzeg, i, q < 0.5 ? 8.22 : 9.88, B + R() * (GORA - B - 0.2), 0.85 + R() * 1.5, 0.03 + R() * 0.06);
    else ust(brzeg, i, 2.7 + R() * (B - 2.6), q < 0.45 ? TL + 0.01 : q < 0.8 ? 0 : R() * TL, q < 0.8 ? 0.65 + R() * 1.72 : 0.62, 0.03 + R() * 0.07);
  }
  const czo = [];
  for (let i = 0; i < N1; i++) czo.push([R(), R(), 0.05 + R() * 0.12]);
  let fr = A;
  const czoloRys = () => {
    for (let i = 0; i < N1; i++) {
      const [a, b, s] = czo[i];
      if (dol) ust(czolo, i, 8.3 + a * 1.5, fr - 0.02, 0.9 + b * 1.45, s);
      else ust(czolo, i, fr + 0.03 - (1 - b) * 0.14, 0.04 + b * (TL - 0.1), 0.66 + a * 1.7, s);
    }
    czolo.instanceMatrix.needsUpdate = true;
  };
  const L3 = Array.from({ length: N3 }, () => ({ z: 0 }));
  L3.forEach((_, i) => ust(lot, i, 0, -9, 0, 0.01));
  let li = 0;
  /* stemple co 1,2 m */
  const ST = [];
  if (!dol) {
    const d = DREW();
    for (let x = 3.5; x < 16; x += 1.2) {
      const s = new THREE.Group();
      for (const z of [0.74, 2.26]) {
        const o = new THREE.Mesh(new THREE.BoxGeometry(0.11, TL - 0.06, 0.11), d);
        o.position.set(0, (TL - 0.06) / 2, z);
        s.add(o);
      }
      const o = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 1.75), d);
      o.position.set(0, TL - 0.03, 1.5);
      s.add(o);
      s.position.x = x;
      s.visible = false;
      add(s);
      ST.push(s);
    }
  }
  /* kamień w dwóch miejscach etapu */
  const KAM = [0.3 + R() * 0.12, 0.66 + R() * 0.12].map(p => {
    const o = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 1), new THREE.MeshStandardMaterial({ color: '#8a8880', roughness: 0.75 })),
      f = A + (B - A) * p;
    o.scale.set(1, 0.8, 0.9);
    dol ? o.position.set(9.3, f - 0.12, 1.75) : o.position.set(f + 0.22, 0.62 + R() * 0.3, 1.7);
    add(o);
    return { p, o, hp: 3 };
  });
  const lat = add(latarnia());
  lat.scale.setScalar(1.25);
  lat.traverse(q => (q.castShadow = false));
  /* kopacz */
  const o = person({ ...C.LOOKS[C.s.look], ...(C.s.wl || {}), long: 0 }),
    lo = add(lopata());
  o.scale.multiplyScalar(0.97);
  C.scene.add(o);
  const u = o.userData;
  /* strażnik nad głową */
  const st = person(
    tryb === 'kaplica'
      ? { coat: '#3a3630', hat: 'kaszkiet', hatC: '#2a2620', must: 1, age: 0.7, long: 1 }
      : tryb === 'bank'
        ? { ...C.KLAW, coat: '#2e3a4a' }
        : C.KLAW
  );
  C.scene.add(st);
  const sm = new THREE.Mesh(
    new THREE.ConeGeometry(0.36, 1.05, 20, 1, true).translate(0, -0.525, 0),
    new THREE.MeshBasicMaterial({
      color: '#ffe2a0',
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    })
  );
  g.add(sm);
  const lt = add(latarnia());
  lt.traverse(q => (q.castShadow = false));
  let kx = 0,
    k = 2,
    hit = 0,
    sx = R() < 0.5 ? -7 : 7,
    sv = 1,
    dir = sx < 0 ? 1 : -1,
    stoi = 0,
    cofn = 0,
    t = 0;
  const px = () => (dol ? 8.85 : fr - 1.08);
  kx = dol ? 9.2 : fr + 0.4;
  const pyl = (n, sil, bok) => {
    for (let i = 0; i < n; i++) {
      const q = L3[li++ % N3];
      const x = dol ? 9.2 : fr - 0.06;
      Object.assign(q, {
        x: x + (R() - 0.5) * 0.2,
        y: dol ? fr + 0.1 : 0.5 + R() * 0.6,
        z: 1.5 + (R() - 0.5) * 0.6,
        a: bok ? (dol ? 1.0 + R() * 0.9 : -1.2 - R() * 1.9) * sil : -R() * 1.1 * sil,
        b: bok ? (dol ? 5.3 + R() * 1.4 : 1.1 + R() * 1.5) : R() * 1.2,
        c: (R() - 0.35) * 0.9,
        s: 0.018 + R() ** 2 * 0.06,
        zy: 1
      });
    }
  };
  czoloRys();
  const dane = {
    g,
    o,
    st,
    get wolny() {
      return k >= 0.8;
    },
    start() {
      k = 0;
      hit = 0;
    },
    /* odległość strażnika od kopacza */ get blisko() {
      return Math.abs(sx);
    },
    get postep() {
      return (fr - A) / (B - A);
    },
    krok(dt, p, podejrz, ud) {
      t += dt;
      /* strażnik: chodzi tam i z powrotem, czasem przystaje; gdy coś słyszy, staje nad tobą */
      if (stoi > 0) {
        stoi -= dt;
        sv = 0;
      } else {
        sv = 1.55;
        sx += dir * sv * dt;
        if (Math.abs(sx) > 7.2) {
          dir = -Math.sign(sx);
          if (R() < 0.5) stoi = 0.6 + R();
        } else if (Math.abs(sx) < 0.4 && !cofn) {
          cofn = 1;
          if (R() < 0.25 + podejrz * 0.7) stoi = 0.8 + podejrz * 1.6;
        }
        if (Math.abs(sx) > 2) cofn = 0;
      }
      const X = clamp(px() + sx, 0.6, 19.4);
      st.position.set(X0 + X, 0, z0 + (dol ? 0.3 : 1.25));
      st.rotation.y = (dir * PI) / 2;
      const nas = stoi > 0 && Math.abs(sx) < 1;
      animate(st, dt, sv, { crouch: nas && podejrz > 0.45 });
      st.position.y = GORA + (st.position.y || 0);
      if (nas) st.userData.hd.rotation.x += 0.5;
      const A1 = st.userData.A[1];
      A1[0].rotation.x = -0.65;
      A1[1].rotation.x = -0.7;
      st.updateMatrixWorld(true);
      A1[2].getWorldPosition(r1);
      lt.position.set(r1.x - X0 + dir * 0.06, r1.y - 0.34, r1.z - z0 + 0.06);
      sm.position.set(lt.position.x + dir * 0.1, lt.position.y + 0.12, lt.position.z + 0.1);
      sm.rotation.z = dir * (nas ? 0.05 : 0.62);
      LT.cool.p = [lt.position.x, lt.position.y + 1.2, 2.6];
      LT.cool.t = [lt.position.x + dir * 0.9, GORA, 0.6];
      /* front dogania postęp */
      const cel = A + (B - A) * Math.min(1, p);
      fr += (cel - fr) * Math.min(1, dt * 9);
      const ile = Math.min(nP, Math.max(0, Math.round(((fr - A) / (B - A)) * nP)));
      pl.geometry.setDrawRange(ile * 36, Infinity);
      for (const s of ST) {
        const wi = s.position.x < fr - 0.3;
        if (wi && !s.visible) {
          s.visible = true;
          s.scale.y = 0.02;
        }
        if (s.visible && s.scale.y < 1) s.scale.y = Math.min(1, s.scale.y + dt * 2.2);
      }
      for (const q of KAM) if (q.hp <= 0 && q.o.visible && (q.o.scale.multiplyScalar(1 - dt * 5), q.o.scale.x < 0.2)) q.o.visible = false;
      czoloRys();
      /* kopacz */
      if (k < 1) {
        const k0 = k;
        k = Math.min(1, k + dt / 0.52);
        if (k0 < 0.44 && k >= 0.44 && !hit) {
          hit = 1;
          ud();
          pyl(12, 1, 0);
          for (const c of czo) if (R() < 0.45) c[0] = R();
        }
        if (k0 < 0.74 && k >= 0.74) pyl(12, 1.25, 1);
      }
      const gl = dol ? Math.max(0, GORA - fr) : 9,
        [ba, lk, sk1, obr] = zamach(Math.min(1, k));
      o.position.set(X0 + px(), 0, z0 + 1.55);
      o.rotation.y = PI / 2;
      animate(o, dt, Math.abs(cel - fr) > 0.05 && !dol ? 0.7 : 0, { crouch: !dol });
      o.position.y += dol ? fr : 0;
      u.chest.rotation.x = sk1 + (dol ? 0.3 : 0.12);
      u.chest.rotation.y = obr;
      u.hd.rotation.x = -0.2 - sk1 * 0.4;
      for (const i of [0, 1]) {
        const q = i ? 1 : -1;
        u.A[i][0].rotation.set(ba - (i ? 0.12 : -0.1) + (dol ? 0.3 : 0), 0, q * -0.16);
        u.A[i][1].rotation.set(lk, q * -0.3, 0);
      }
      o.updateMatrixWorld(true);
      u.A[0][2].getWorldPosition(r1);
      u.A[1][2].getWorldPosition(r2);
      /* trzonek od tylnej dłoni do przedniej, dalej ostrze */
      const kat = [-0.1, 0.55, -0.16, 0.2, 1.1, -0.1],
        ki = KL.findIndex(a => a[0] >= Math.min(1, k)),
        kp = Math.max(0, ki - 1),
        kt = ki ? (Math.min(1, k) - KL[kp][0]) / (KL[ki][0] - KL[kp][0]) : 0,
        ka = kat[kp] + (kat[ki] - kat[kp]) * kt - (dol ? 0.85 : 0.1);
      os.set(Math.cos(ka) * Math.cos(obr), Math.sin(ka), -Math.sin(obr) * 0.8).normalize();
      r1.add(r2).multiplyScalar(0.5);
      lo.position.set(r1.x - X0, r1.y, r1.z - z0).addScaledVector(os, 0.02);
      lo.quaternion.setFromUnitVectors(gora, os);
      /* lecąca ziemia */
      L3.forEach((q, i) => {
        if (!q.zy) return;
        q.b -= 9.8 * dt;
        q.x += q.a * dt;
        q.y += q.b * dt;
        q.z += q.c * dt;
        const pod = dol ? (q.x > 9.95 ? GORA : fr) : 0.02 + Math.max(0, 0.16 - Math.abs(q.x - (fr - 2.4)) * 0.11);
        if (dol && q.x > 9.8 && q.y < GORA) q.x = 9.8;
        if (q.y < pod && q.b < 0) {
          q.y = pod;
          q.a = q.b = q.c = 0;
          q.zy = 0;
        }
        ust(lot, i, q.x, q.y, q.z, q.s);
      });
      lot.instanceMatrix.needsUpdate = true;
      /* latarnia: na stemplu za plecami albo na skraju dołu */
      const s = ST.filter(a => a.visible).at(-1),
        lx = dol ? 8.05 : s ? s.position.x : 2.7;
      lat.position.set(lx, dol ? GORA + 0.03 : 1.2, dol ? 1.9 : 1.1);
      lat.rotation.z = dol ? 0 : Math.sin(t * 1.7) * 0.05 + (k < 1 ? Math.sin(t * 9) * 0.03 : 0);
      LT.pt.p = [lx + 0.25, dol ? Math.min(GORA + 0.3, fr + 1.9) : 1.15, 2.0];
      LT.key.p = [kx - 1.5, 4.4, 10];
      LT.key.t = [kx, dol ? 1.6 : 0.9, 1.2];
      kx += ((dol ? 9.2 : fr + 0.4) - kx) * Math.min(1, dt * 1.6);
      return gl;
    },
    /* uderzenie: 1 = ziemia, 2 = kamień */ kamien(p) {
      const q = KAM.find(q => q.hp > 0 && p >= q.p - 0.012);
      if (!q) return 0;
      q.hp--;
      if (!q.hp) pyl(20, 1.2, 0);
      return 1;
    },
    kamera(c) {
      const pion = c.aspect < 1,
        f = pion ? 50 : 40,
        szer = pion ? 5.4 : 10,
        D = Math.max(pion ? 9 : 9.6, szer / 2 / (Math.tan((f * PI) / 360) * c.aspect));
      if (c.fov !== f) {
        c.fov = f;
        c.updateProjectionMatrix();
      }
      const h = D * Math.tan((f * PI) / 360),
        y = (dol ? 2.3 : 2.25) - h * (pion ? 0.16 : 0.3);
      c.up.set(0, 1, 0);
      const cx = Math.max(kx, Math.min(8, D * Math.tan((f * PI) / 360) * c.aspect * 0.92));
      c.position.set(X0 + cx + Math.sin(t * 0.3) * 0.08, y + 0.45, z0 + 1.4 + Math.min(27, D));
      c.lookAt(X0 + cx, y, z0 + 1.4);
    },
    precz() {
      C.scene.remove(g, o, st);
      for (const q of [g, o, st])
        q.traverse(e => {
          if (e.geometry) e.geometry.dispose();
          e.skeleton?.dispose();
          if (e.material && e.material !== MZ && e.material !== GR && q === g) e.material.dispose();
        });
    }
  };
  return dane;
}

const OPIS = {
  bank: 'Nad głową chodzi dozorca. Kop, kiedy jest daleko.',
  wiezienie: 'Nad głową chodzi klawisz. Kop, kiedy jest daleko.',
  kaplica: 'Ścieżką ktoś chodzi z latarnią. Kop, kiedy jest daleko.'
};
/* kop(umiejętność, etap, sceneria) → true, gdy etap wykopany; false, gdy usłyszeli */
export async function dig(skill = 1, etap = 1, tryb = 'bank') {
  if (window.__win) return mini('Podkop, etap ' + etap, '', '', () => {});
  const stara = G.cine;
  let sc = null;
  await C.fade(() => {
    sc = scena(tryb, etap);
    sc.krok(0.016, 0, 0, () => {});
    G.cine = k => sc.kamera(k);
    document.body.classList.add('kopanie');
  });
  let ok = false;
  try {
    ok = await mini(
      `${tryb === 'kaplica' ? 'Dół' : 'Podkop'}, etap ${etap}`,
      OPIS[tryb],
      '<button class="go">Kop<small> (spacja)</small></button><div class="kpas"><span>Wykopane</span><div class="bar l"><i></i></div><span>Podejrzenia</span><div class="bar"><i></i></div></div><p class="kst" aria-live="polite">&nbsp;</p>',
      (s, end, act, loop) => {
        s.parentNode.classList.add('kopmod');
        const [b1, b2] = s.querySelectorAll('.bar i'),
          kst = s.querySelector('.kst');
        let p = 0,
          a = 0,
          kol = 0,
          kon = 0,
          op = '';
        const pisz = x => {
          if (x !== op) kst.textContent = op = x;
        };
        const ud = () => {
          if (kon) return;
          const n = sc.blisko,
            k = sc.kamien(p);
          if (k) S.dzyn?.(0.8);
          else p += 0.05 + skill * 0.008;
          S.step(k ? 2 : 1.5);
          if (n < 2.5) {
            a += (k ? 0.3 : 0.2) * (1.15 - n * 0.2);
            S.bad();
          } else if (k && n < 4) a += 0.08;
          if (p >= 1) {
            kon = 1;
            end(true);
          } else if (a >= 1) {
            kon = 1;
            end(false);
          }
        };
        const F = () => {
          if (kon) return;
          if (sc.wolny) sc.start();
          else kol = 1;
        };
        act(F);
        s.querySelector('.go').onclick = F;
        loop(dt => {
          if (kol && sc.wolny) {
            kol = 0;
            sc.start();
          }
          a = Math.max(0, a - dt * 0.03);
          sc.krok(dt, p, Math.min(1, a), ud);
          b1.style.width = Math.min(100, p * 100) + '%';
          b2.style.width = Math.min(100, a * 100) + '%';
          const n = sc.blisko;
          s.classList.toggle('uwaga', n < 2.5);
          pisz(n < 2.5 ? 'Stój. Jest nad tobą.' : n < 3.6 ? 'Kroki. Zbliża się albo odchodzi.' : 'Cicho. Kop.');
        });
      }
    );
  } finally {
    await C.fade(() => {
      G.cine = stara || null;
      document.body.classList.remove('kopanie');
      sc.precz();
    });
  }
  return ok;
}
