// Wnętrze auta w widoku z kabiny: deska z radiem i schowkiem, boczki drzwi, podłoga z pedałami, osłony, działające lusterko, tarcze zegarów.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as W from './world.js';
import * as C from './core.js';
const { G, clamp } = C,
  PI = Math.PI,
  mat = new Map(),
  M = (c, r = 0.6, m = 0, e = 0) => {
    const k = [c, r, m, e].join();
    if (!mat.has(k)) mat.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...(e ? { emissive: c, emissiveIntensity: e } : {}) }));
    return mat.get(k);
  };
/* wymiary: zd, yd = deska z models.js; x = boczek drzwi; gora = podsufitka przy szybie; kolory lakieru deski i obić */
const TYP = {
    warszawa: { zd: 0.66, yd: 0.97, x: 0.7, sz: 1.2, gora: [1.47, 0.4], pod: 0.33, tap: '#7a5a3c', pas: '#b8a888' },
    syrena: { zd: 0.5, yd: 0.93, x: 0.64, sz: 1.1, gora: [1.4, 0.26], pod: 0.33, tap: '#5f6a5c', pas: '#a9ab98' },
    nysa: { zd: 1.52, yd: 1.14, x: 0.74, sz: 1.3, gora: [1.76, 1.3], pod: 0.5, tap: '#6a5a44', pas: '#a89a7c' }
  },
  RODZ = { taxi: 'warszawa', mo: 'warszawa', sanit: 'nysa' },
  pam = new Map();
function skala() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 72;
  const x = c.getContext('2d');
  x.fillStyle = '#2a2116';
  x.fillRect(0, 0, 256, 72);
  const g = x.createLinearGradient(0, 0, 0, 72);
  g.addColorStop(0, '#f0cf86');
  g.addColorStop(1, '#b98a3c');
  x.fillStyle = g;
  x.fillRect(6, 6, 244, 60);
  x.fillStyle = '#2a1a0c';
  x.font = '700 13px monospace';
  for (const [i, n] of ['Warszawa', 'Wrocław', 'Łódź', 'Praga'].entries()) x.fillText(n, 14 + (i % 2) * 116, 24 + (i >> 1) * 34);
  for (let i = 0; i < 24; i++) x.fillRect(14 + i * 9.8, 33, 1.5, i % 4 ? 5 : 9);
  x.fillStyle = '#c02a18';
  x.fillRect(150, 10, 3, 52);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/* ciemny lakier w środku rozjaśniony, żeby deska nie ginęła w cieniu */
const lakier = c => {
  const k = new THREE.Color(c || '#4a4a44'),
    h = {};
  k.getHSL(h);
  return '#' + k.lerp(new THREE.Color('#a59b80'), clamp(0.75 - h.l * 1.6, 0.12, 0.6)).getHexString();
};
export function wnetrze(c) {
  const u = c.m.userData;
  if (!u.kier) return null;
  const k = RODZ[c.type] || (TYP[c.type] ? c.type : 'warszawa'),
    lak = lakier(u.color),
    kl = k + lak;
  if (pam.has(kl)) return pam.get(kl);
  const T = TYP[k],
    g = new THREE.Group(),
    { zd, yd, pod } = T,
    zf = zd - 0.095,
    CHR = M('#c4c4bc', 0.22, 0.85),
    LAK = M(lak, 0.4, 0.1, 0.07),
    CIE = M('#2a2521', 0.7),
    TAP = M(T.tap, 0.8),
    PAS = M(T.pas, 0.85),
    add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, rz);
      g.add(o);
      return o;
    },
    b = (w, h, d, m, x, y, z, rx, ry, rz, r = 0.01) => add(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z, rx, ry, rz),
    w = (r, l, m, x, y, z, rx, ry, rz, r2 = r) => add(new THREE.CylinderGeometry(r2, r, l, 16), m, x, y, z, rx, ry, rz),
    galka = (x, y, z, r = 0.013, m = CHR) => {
      w(r * 0.45, 0.03, CHR, x, y, z, PI / 2);
      add(new THREE.SphereGeometry(r, 12, 9), m, x, y, z - 0.018).scale.z = 0.7;
    };
  /* deska: lakierowana blacha pod miękkim wałkiem, chromowana listwa przez całą szerokość */
  b(T.sz, 0.2, 0.05, LAK, 0, yd - 0.13, zf, -0.1, 0, 0, 0.02);
  b(T.sz - 0.02, 0.05, 0.17, CIE, 0, yd + 0.075, zd - 0.015, 0, 0, 0, 0.025);
  b(T.sz - 0.04, 0.012, 0.012, CHR, 0, yd - 0.045, zf - 0.027);
  b(T.sz - 0.04, 0.008, 0.01, CHR, 0, yd - 0.222, zf - 0.012);
  /* daszek nad zegarami */
  const d = add(new THREE.CylinderGeometry(0.19, 0.19, 0.12, 24, 1, true, -PI * 0.32, PI * 0.64), CIE, 0.34, yd - 0.07, zf - 0.03, -PI / 2, 0, PI);
  d.material = CIE.clone();
  d.material.side = THREE.DoubleSide;
  d.scale.set(1, 1, 0.86);
  /* radio */
  b(0.27, 0.115, 0.03, CHR, 0, yd - 0.12, zf - 0.02, -0.1, 0, 0, 0.012);
  const sk = add(new THREE.PlaneGeometry(0.17, 0.05), new THREE.MeshBasicMaterial({ map: skala() }), 0, yd - 0.105, zf - 0.0375, -0.1, PI, 0);
  g.userData.radio = sk.material;
  for (const s of [1, -1]) galka(s * 0.108, yd - 0.105, zf - 0.035, 0.017, M('#e4d8b8', 0.4));
  for (let i = 0; i < 5; i++) b(0.018, 0.012, 0.014, M('#e4d8b8', 0.4), 0.05 - i * 0.025, yd - 0.158, zf - 0.034, 0, 0, 0, 0.004);
  for (let i = 0; i < 9; i++) b(0.006, 0.055, 0.004, CIE, 0.05 - i * 0.0125, yd - 0.265, zf - 0.02);
  b(0.13, 0.075, 0.02, LAK, 0, yd - 0.265, zf - 0.006, 0, 0, 0, 0.01);
  /* schowek i popielniczka po stronie pasażera */
  b(0.34, 0.125, 0.012, LAK, -0.37, yd - 0.13, zf - 0.029, -0.1, 0, 0, 0.012);
  b(0.35, 0.135, 0.006, CIE, -0.37, yd - 0.13, zf - 0.0235, -0.1, 0, 0, 0.012);
  galka(-0.37, yd - 0.165, zf - 0.036, 0.012);
  w(0.006, 0.05, CHR, -0.37, yd - 0.1, zf - 0.038, 0, 0, PI / 2);
  /* wyłączniki, kluczyk, ssanie */
  for (const [x, m] of [
    [0.5, CHR],
    [0.2, CHR],
    [0.235, M('#8a2a1c', 0.5)]
  ])
    galka(x, yd - 0.19, zf - 0.025, 0.012, m);
  w(0.014, 0.01, CHR, 0.46, yd - 0.19, zf - 0.03, PI / 2);
  b(0.006, 0.028, 0.012, CHR, 0.46, yd - 0.19, zf - 0.045);
  w(0.002, 0.05, CHR, 0.46, yd - 0.222, zf - 0.046);
  add(new THREE.SphereGeometry(0.009, 8, 6), M('#7a5a2a', 0.6), 0.46, yd - 0.25, zf - 0.046);
  /* dźwignia biegów i kierunkowskaz przy kolumnie kierownicy */
  const [kx, ky, kz] = u.kier;
  const dz = w(0.006, 0.2, CHR, kx - 0.13, ky - 0.045, kz + 0.07, 0, 0.3, PI / 2 - 0.22);
  add(new THREE.SphereGeometry(0.017, 12, 9), M('#e4d8b8', 0.35), kx - 0.232, ky - 0.022, kz + 0.04);
  w(0.004, 0.1, CHR, kx + 0.08, ky - 0.03, kz + 0.06, 0, 0, PI / 2 + 0.25);
  add(new THREE.SphereGeometry(0.009, 8, 6), CIE, kx + 0.13, ky - 0.018, kz + 0.06);
  dz.name = 'biegi';
  /* podłoga, grodź, pedały, gaz */
  b(T.x * 2 - 0.06, 0.02, 1.2, M('#211d19', 0.95), 0, pod + 0.02, zd - 0.45);
  b(T.x * 2 - 0.06, yd - pod, 0.02, M('#1d1a17', 0.95), 0, (yd + pod) / 2, zd + 0.06, 0.12);
  for (let i = 0; i < 9; i++) b(0.44, 0.008, 0.012, CIE, 0.34, pod + 0.034, zd - 0.1 - i * 0.05);
  for (const x of [0.45, 0.33]) {
    b(0.07, 0.075, 0.016, CIE, x, pod + 0.2, zd - 0.1, -0.5, 0, 0, 0.012);
    w(0.008, 0.22, CHR, x, pod + 0.14, zd - 0.04, 0.5);
  }
  b(0.045, 0.16, 0.014, CIE, 0.2, pod + 0.13, zd - 0.07, -0.6, 0, 0, 0.01);
  /* boczki drzwi: skaj w dwóch kolorach, podłokietnik, korbka, klamka, listwa */
  for (const s of [1, -1]) {
    const x = s * T.x,
      z = zd - 0.64;
    b(0.02, 0.46, 1.06, TAP, x, pod + 0.3, z, 0, 0, 0, 0.008);
    b(0.026, 0.13, 1.04, PAS, x, pod + 0.47, z, 0, 0, 0, 0.008);
    b(0.03, 0.01, 1.04, CHR, x, pod + 0.4, z);
    b(0.065, 0.05, 0.34, CIE, x - s * 0.03, pod + 0.43, z - 0.12, 0, 0, 0, 0.02);
    w(0.016, 0.03, CHR, x - s * 0.02, pod + 0.33, z + 0.24, 0, 0, PI / 2);
    b(0.012, 0.016, 0.11, CHR, x - s * 0.034, pod + 0.35, z + 0.2, 0.5, 0, 0, 0.005);
    add(new THREE.SphereGeometry(0.013, 10, 8), CIE, x - s * 0.046, pod + 0.376, z + 0.156);
    b(0.016, 0.018, 0.12, CHR, x - s * 0.03, pod + 0.5, z + 0.3, 0, 0, 0, 0.006);
  }
  /* osłony przeciwsłoneczne i uchwyt lusterka */
  const [gy, gz] = T.gora;
  for (const s of [1, -1]) b(0.42, 0.016, 0.13, PAS, s * 0.33, gy, gz, 0.35, 0, 0, 0.008);
  w(0.006, 0.07, CHR, 0, gy - 0.02, gz + 0.04, 0.3);
  g.userData.lus = [0, gy - 0.075, gz + 0.02];
  g.traverse(o => {
    if (o.isMesh) {
      o.castShadow = false;
      o.frustumCulled = false;
    }
  });
  if (pam.size > 8) {
    for (const q of pam.values()) q.traverse(o => o.geometry?.dispose());
    pam.clear();
  }
  pam.set(kl, g);
  return g;
}

/* ---------- lusterko: naprawdę widać w nim kabinę za tobą ---------- */
let rt = null,
  kam = null,
  fr = 0;
export function lusterko(chrom) {
  rt = new THREE.WebGLRenderTarget(320, 88, { type: THREE.HalfFloatType });
  kam = new THREE.PerspectiveCamera(19, 320 / 88, 0.06, 40);
  const g = new THREE.Group(),
    o = new THREE.Mesh(new RoundedBoxGeometry(0.262, 0.078, 0.02, 3, 0.01), chrom),
    p = new THREE.PlaneGeometry(0.246, 0.064),
    uv = p.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  const s = new THREE.Mesh(p, new THREE.MeshBasicMaterial({ map: rt.texture }));
  s.rotation.y = PI;
  s.position.z = -0.0115;
  g.add(o, s);
  return g;
}
const nieb = new THREE.Color(),
  v = new THREE.Vector3();
export function odbicie(c, K, [x, y, z], dt) {
  K.lus.position.set(x, y, z);
  K.lus.rotation.set(0.1, -Math.atan2(c.m.userData.kier ? 0.34 : 0.42, 1.2) * 0.5, 0);
  if (fr++ % (G.q > 1 ? 2 : G.q ? 4 : 10)) return;
  const { scene, R } = C,
    S = Math.sin(c.yaw),
    Q = Math.cos(c.yaw),
    all = scene.children,
    bg = scene.background,
    fg = scene.fog,
    sh = R.shadowMap.autoUpdate,
    ja = c.zal?.M?.[0],
    d = W.U.uDay.value,
    cel = R.getRenderTarget();
  const P = (a, b, e) => v.set(c.x + S * e + Q * a, b + (c.by || 0), c.z + Q * e - S * a);
  kam.position.copy(P(x, y, z));
  kam.lookAt(P(x - 0.04, y - (c.m.userData.kier ? 0.27 : 0.2), z - 1.2));
  nieb.setRGB(0.02 + d * 0.32, 0.024 + d * 0.35, 0.035 + d * 0.38);
  c.m.updateMatrixWorld(true);
  K.g.visible = false;
  if (ja) ja.visible = true;
  scene.children = all.filter(o => o.isLight || o === c.m || (o.position === undefined ? 0 : o.isObject3D && o === c.drv));
  scene.background = nieb;
  scene.fog = null;
  R.shadowMap.autoUpdate = false;
  try {
    R.setRenderTarget(rt);
    R.clear();
    R.render(scene, kam);
  } finally {
    R.setRenderTarget(cel);
    R.shadowMap.autoUpdate = sh;
    scene.children = all;
    scene.background = bg;
    scene.fog = fg;
    K.g.visible = true;
    if (ja) ja.visible = false;
  }
}

/* ---------- zegary: dwie okrągłe tarcze w chromowanych ramkach, kierunkowskaz i światła ---------- */
export function tarcze(x, c) {
  const V = Math.abs(c.v * 3.6),
    noc = W.U.uDay.value <= 0.5,
    lum = noc ? '#f2c268' : '#1d1a15',
    tlo = noc ? '#1b150c' : '#cfc5a6';
  x.clearRect(0, 0, 512, 192);
  const tar = (X, r, p, a, op, np) => {
    const Y = 98,
      g = x.createLinearGradient(0, Y - r, 0, Y + r);
    g.addColorStop(0, '#f4f4ee');
    g.addColorStop(0.5, '#77776f');
    g.addColorStop(1, '#d8d8d0');
    x.fillStyle = g;
    x.beginPath();
    x.arc(X, Y, r + 9, 0, 7);
    x.fill();
    x.fillStyle = tlo;
    x.beginPath();
    x.arc(X, Y, r, 0, 7);
    x.fill();
    x.strokeStyle = x.fillStyle = lum;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `700 ${Math.round(r * 0.2)}px monospace`;
    for (let i = 0; i <= a * 2; i++) {
      const q = PI * (0.8 + (1.4 * i) / (a * 2)),
        C1 = Math.cos(q),
        S1 = Math.sin(q);
      x.lineWidth = i % 2 ? 1.5 : 3.5;
      x.beginPath();
      x.moveTo(X + C1 * (r - 4), Y + S1 * (r - 4));
      x.lineTo(X + C1 * (r - (i % 2 ? 10 : 15)), Y + S1 * (r - (i % 2 ? 10 : 15)));
      x.stroke();
      if (!(i % 2) && op) x.fillText(op[i / 2], X + C1 * (r - 27), Y + S1 * (r - 27));
    }
    x.font = `700 ${Math.round(r * 0.19)}px monospace`;
    x.fillText(np, X, Y + r * 0.56);
    const q = PI * (0.8 + 1.4 * clamp(p, 0, 1));
    x.strokeStyle = '#c8321c';
    x.lineWidth = 5;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(X - Math.cos(q) * 12, Y - Math.sin(q) * 12);
    x.lineTo(X + Math.cos(q) * (r - 12), Y + Math.sin(q) * (r - 12));
    x.stroke();
    x.fillStyle = '#2a2622';
    x.beginPath();
    x.arc(X, Y, 8, 0, 7);
    x.fill();
  };
  tar(136, 80, V / 120, 6, ['0', '20', '40', '60', '80', '100', '120'], (V | 0) + ' km/h');
  tar(376, 62, (c.pal ?? 60) / 100, 4, ['0', '', '½', '', '1'], 'paliwo');
  const lamp = (X, Y, k, on) => {
    x.fillStyle = on ? k : '#2a2622';
    x.beginPath();
    x.arc(X, Y, 8, 0, 7);
    x.fill();
  };
  const m = c.mig && G.time % 0.8 < 0.42;
  lamp(256, 48, '#ffb01e', m && c.mig < 0);
  lamp(256, 74, '#ffb01e', m && c.mig > 0);
  lamp(256, 112, '#7fb0ff', c.m.userData.on);
  lamp(256, 138, '#ff3a22', (c.pal ?? 60) < 15);
}
