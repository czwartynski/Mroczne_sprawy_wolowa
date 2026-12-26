// Szyldy: wszystkie napisy miasta w jednym atlasie i dwóch siatkach (malowane odbijają światło latarni, neony świecą same). Do tego budki CPN z neonem.
import { LAMPY } from './gmachy.js';
import * as THREE from 'three';
import * as C from './core.js';
import * as W from './world.js';
const { G } = C,
  hyp = Math.hypot,
  S = 2048,
  SH = 3072,
  zaj = [];
const POL = [];
let cv,
  x,
  py = 0;
const rnd = (
  n => () =>
    (n = (n * 16807) % 2147483647) / 2147483647
)(1962);
/* kawałek atlasu: rysuje fn(x, w, h), oddaje współrzędne */
function kom(w, h, fn) {
  let q = POL.find(q => q.h >= h && q.h <= h * 1.3 && q.x + w <= S);
  if (!q) {
    if (py + h > SH) {
      console.warn('szyldy: atlas pełny');
      return [0, 0, 0, 0];
    }
    POL.push((q = { x: 0, y: py, h }));
    py += h + 4;
  }
  const px = q.x,
    y0 = q.y;
  q.x += w + 4;
  x.save();
  x.beginPath();
  x.rect(px, y0, w, h);
  x.clip();
  x.translate(px, y0);
  fn(x, w, h);
  x.restore();
  return [px / S, 1 - (y0 + h) / SH, (px + w) / S, 1 - y0 / SH];
}
const napis = (x, t, cx, cy, w, h, c, f = '700 64px Anton, Impact, sans-serif', o = 0) => {
  x.save();
  x.font = f;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const k = Math.min(1, w / x.measureText(t).width, h / 64);
  x.translate(cx, cy + 3 * k);
  x.scale(k, k);
  if (o) {
    x.lineWidth = 5;
    x.strokeStyle = o;
    x.strokeText(t, 3, 3);
  }
  x.fillStyle = c;
  x.fillText(t, 0, 0);
  x.restore();
};
/* wiek: zacieki, łuszcząca się farba, rdza przy wkrętach */
function starzej(x, w, h, ile = 1, rdza = 1) {
  x.save();
  x.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 26 * ile; i++) {
    const a = rnd() * w,
      b = rnd() * h * 0.4;
    x.fillStyle = `rgba(${rdza ? '70,42,22' : '40,36,30'},${0.05 + rnd() * 0.12})`;
    x.fillRect(a, b, 1 + rnd() * 3, 14 + rnd() * h * 0.7);
  }
  for (let i = 0; i < 260 * ile; i++) {
    x.fillStyle = rnd() < 0.5 ? 'rgba(20,16,12,.2)' : 'rgba(230,220,195,.13)';
    x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 5, 1 + rnd() * 2);
  }
  if (rdza)
    for (const [a, b] of [
      [12, 12],
      [w - 12, 12],
      [12, h - 12],
      [w - 12, h - 12]
    ]) {
      const g = x.createRadialGradient(a, b, 1, a, b, 16);
      g.addColorStop(0, 'rgba(60,28,12,.95)');
      g.addColorStop(1, 'rgba(90,45,20,0)');
      x.fillStyle = g;
      x.fillRect(a - 16, b - 16, 32, 32);
    }
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 46 * ile; i++) {
    x.fillStyle = `rgba(0,0,0,${0.3 + rnd() * 0.6})`;
    x.beginPath();
    const r = 1 + rnd() ** 3 * 9 * ile;
    x.ellipse(rnd() * w, rnd() ** 2 * h, r, r * (0.4 + rnd() * 0.6), rnd() * 3, 0, 7);
    x.fill();
  }
  x.restore();
}
const tablica =
  (t, c, bg, m = '') =>
  (x, w, h) => {
    x.fillStyle = bg;
    x.fillRect(2, 2, w - 4, h - 4);
    x.strokeStyle = c;
    x.lineWidth = 3;
    x.strokeRect(9, 9, w - 18, h - 18);
    if (m) {
      napis(x, t, w / 2, h * 0.4, w - 50, h * 0.5, c);
      napis(x, m, w / 2, h * 0.76, w - 60, h * 0.2, c, '700 64px "Courier Prime", monospace');
    } else napis(x, t, w / 2, h / 2, w - 50, h * 0.62, c);
    starzej(x, w, h);
  };
const mural = (t, c) => (x, w, h) => {
  x.globalAlpha = 0.62;
  napis(x, t, w / 2, h / 2, w - 20, h * 0.72, c, '700 64px "Courier Prime", monospace');
  x.globalAlpha = 1;
  starzej(x, w, h, 2.2, 0);
};
/* litery z rurek na ciemnej desce: jasność trzymana poniżej progu poświaty, inaczej napis zlewa się w plamę */
const neon = (t, c) => (x, w, h) => {
  x.fillStyle = '#0d0b0a';
  x.fillRect(4, 6, w - 8, h - 12);
  x.strokeStyle = '#2c2620';
  x.lineWidth = 3;
  x.strokeRect(6, 8, w - 12, h - 16);
  const k = new THREE.Color(c),
    l = Math.max(k.r, k.g, k.b),
    d = `#${k
      .clone()
      .multiplyScalar(0.6 / l)
      .getHexString()}`;
  x.shadowColor = d;
  x.shadowBlur = 7;
  x.save();
  x.letterSpacing = '7px';
  napis(x, t, w / 2, h / 2, w - 48, h * 0.62, d);
  x.restore();
};
/* witryna z drzwiami: r 0 pieczywo i słoje, 1 odzież i buty, 2 książki i drobiazgi */
const witryna = (r, far) => (x, w, h) => {
  const R = (a, b, c, d, k) => {
    x.fillStyle = k;
    x.fillRect(a, b, c, d);
  };
  R(0, 0, w, h, far);
  for (let i = 0; i < 9; i++) R(0, (i * h) / 9, w, 1, 'rgba(0,0,0,.16)');
  R(0, 0, w, 14, 'rgba(235,225,200,.16)');
  R(0, h - 58, w, 58, 'rgba(0,0,0,.28)');
  const vx = 26,
    vy = 44,
    vw = w * 0.6,
    vh = h - 122,
    g = x.createLinearGradient(0, vy, 0, vy + vh);
  g.addColorStop(0, '#161a1c');
  g.addColorStop(1, '#3a342a');
  R(vx - 8, vy - 8, vw + 16, vh + 16, '#d3c8a8');
  x.fillStyle = g;
  x.fillRect(vx, vy, vw, vh);
  for (const y of [0.5, 0.97]) {
    const Y = vy + vh * y;
    R(vx, Y, vw, 7, '#6a5236');
    for (let a = vx + 16; a < vx + vw - 40; a += 38 + rnd() * 26) {
      const q = 22 + rnd() * 14;
      if (r === 0) {
        if (rnd() < 0.6) {
          x.fillStyle = ['#a8743a', '#8f5c2a', '#c08a4a'][(rnd() * 3) | 0];
          x.beginPath();
          x.ellipse(a + 14, Y - 11, 20, 12, 0, 0, 7);
          x.fill();
        } else {
          R(a, Y - q, 20, q, '#7d8a80');
          R(a - 1, Y - q - 5, 22, 6, '#9a3a26');
        }
      } else if (r === 1) {
        if (y > 0.9) {
          R(a, Y - 12, 30, 12, '#2a1c14');
          R(a + 18, Y - 24, 12, 14, '#2a1c14');
        } else {
          x.fillStyle = ['#6a3040', '#38506a', '#7a6a48'][(rnd() * 3) | 0];
          x.beginPath();
          x.moveTo(a, Y);
          x.lineTo(a + 8, Y - 62);
          x.lineTo(a + 26, Y - 62);
          x.lineTo(a + 36, Y);
          x.fill();
        }
      } else for (let k = 0; k < 4; k++) R(a + k * 8, Y - q - rnd() * 9, 7, q + 9, ['#7a2c22', '#2f4a5e', '#8a7a4a', '#3c5236'][(rnd() * 4) | 0]);
    }
  }
  x.fillStyle = 'rgba(210,225,230,.13)';
  x.beginPath();
  x.moveTo(vx + 40, vy);
  x.lineTo(vx + 120, vy);
  x.lineTo(vx + 20, vy + vh);
  x.lineTo(vx, vy + vh);
  x.lineTo(vx, vy + 90);
  x.fill();
  R(vx + vw / 2 - 3, vy, 6, vh, '#d3c8a8');
  const dx = w * 0.72,
    dw = w * 0.22;
  R(dx - 9, 36, dw + 18, h - 36, '#d3c8a8');
  R(dx, 44, dw, h - 44, '#3b2a1c');
  R(dx + 16, 66, dw - 32, h * 0.42, '#14181a');
  R(dx + 16, h * 0.68, dw - 32, h * 0.24, '#2c1e13');
  R(dx + dw / 2 - 3, 66, 6, h * 0.42, '#3b2a1c');
  R(dx + dw - 14, h * 0.6, 7, 22, '#b89a5a');
  R(dx + 24, h * 0.34, 50, 26, '#e4dcc4');
  napis(x, 'ZAMKNIĘTE', dx + 49, h * 0.34 + 12, 44, 18, '#7a1712');
  starzej(x, w, h, 1.6, 0);
};
const WIT = [],
  P = { v: [], n: [], u: [], i: [] },
  N = { v: [], n: [], u: [], i: [] };
/* prostokąt w mieście: środek, szerokość, wysokość, kierunek przodu */
function kw(M, X, y, Z, w, h, nx, nz, r) {
  const i = M.v.length / 3,
    a = (nz * w) / 2,
    b = (-nx * w) / 2;
  M.v.push(X - a, y - h / 2, Z - b, X + a, y - h / 2, Z + b, X + a, y + h / 2, Z + b, X - a, y + h / 2, Z - b);
  for (let k = 0; k < 4; k++) M.n.push(nx, 0, nz);
  M.u.push(r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]);
  M.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
}
const siatka = (M, mat) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(M.v, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(M.n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(M.u, 2));
  g.setIndex(M.i);
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  C.scene.add(m);
  return m;
};
/* nowe zakłady przy ulicach śródmieścia: nazwa, dopisek, kolor liter, tło, rodzaj (t tablica, w wysięgnik, n neon) */
const NOWE = [
  ['PIEKARNIA', 'pieczywo od 5 rano', '#f0e4c0', '#5a3216', 't'],
  ['CUKIERNIA', '', '#ff9fb0', '', 'n'],
  ['ZEGARMISTRZ', 'naprawa na poczekaniu', '#e9dcb4', '#1b2a24', 'w'],
  ['KSIĘGARNIA', '', '#efe6cc', '#28324a', 't'],
  ['OBUWIE', '', '#f3ead0', '#5a1a14', 't'],
  ['MAGIEL', 'ręczny', '#22303a', '#d8d0b8', 'w'],
  ['MIĘSO · WĘDLINY', '', '#f6efe0', '#7a1712', 't'],
  ['PASMANTERIA', 'guziki, nici, wstążki', '#e8dfc8', '#38264a', 't'],
  ['FOTO', 'portrety, legitymacje', '#efe6cc', '#1d1a16', 'w'],
  ['WARZYWA · OWOCE', '', '#f0e8c8', '#24421e', 't'],
  ['SZKLARZ', '', '#22303a', '#cfd6d2', 'w'],
  ['GALANTERIA', '', '#ffd27a', '', 'n'],
  ['TAPICER', 'materace, kanapy', '#efe0b8', '#4a2c14', 't'],
  ['SKUP BUTELEK', '', '#e8dfc8', '#2c3a22', 't'],
  ['PARASOLE', 'naprawa', '#efe6cc', '#1a2430', 'w'],
  ['MLEKO · SERY', '', '#20304a', '#dcd6c2', 't'],
  ['KAPELUSZE', '', '#e9dcb4', '#30180f', 'w'],
  ['RADIO · ŻARÓWKI', '', '#9fd0ff', '', 'n'],
  ['ŚLUSARZ', 'klucze, zamki', '#e8dfc8', '#262626', 'w'],
  ['PAPIERNIA', '', '#efe6cc', '#4a3a16', 't']
];
/* spłowiałe napisy na tynku, starsze niż szyldy */
const MUR = [
  ['KOLONIALWAREN', '#2c2620'],
  ['BÄCKEREI', '#3a2018'],
  ['OSZCZĘDZAJ W PKO', '#1e2c3c'],
  ['Tow. mieszane', '#2a2a22'],
  ['SKŁAD OPAŁU', '#201c18'],
  ['PZU UBEZPIECZA', '#4a1a14']
];
const sciana = b => {
  const d = b.door,
    n = b.P.length;
  let L = 0,
    e = 1e9;
  for (let i = 0; i < n; i += 2) {
    const ax = b.P[i],
      az = b.P[i + 1],
      bx = b.P[(i + 2) % n],
      bz = b.P[(i + 3) % n],
      q = hyp((ax + bx) / 2 - d.wx, (az + bz) / 2 - d.wz);
    if (q < e) {
      e = q;
      L = hyp(bx - ax, bz - az);
    }
  }
  return L;
};
const wolna = (d, r) => !zaj.some(q => hyp(q[0] - d.wx, q[1] - d.wz) < r) && !G.spots.some(q => hyp(q.x - d.x, q.z - d.z) < 5);
function rozwies(ram) {
  const K = W.doorsAll
    .filter(b => b.k === 'kam' && b.h > 5.5 && sciana(b) > 5)
    .map(b => ({ b, d: hyp(b.door.x - 450, b.door.z - 85) }))
    .filter(q => q.d < 210)
    .sort((a, b) => a.d - b.d);
  let i = 0;
  const kto = [];
  for (const { b } of K) {
    if (i >= NOWE.length) break;
    const D = b.door;
    if (!wolna(D, 13)) continue;
    const [t, m, c, bg, k] = NOWE[i++];
    zaj.push([D.wx, D.wz]);
    kto.push(t);
    (G.szyldy ||= { gdz: {} }).gdz[t] = D;
    if (k !== 'w' && sciana(b) > 6) {
      const z = /PIEK|CUK|MIĘSO|WARZ|MLEKO/.test(t) ? 0 : /OBUW|GALANT|PASM|TAPIC/.test(t) ? 1 : 2;
      kw(P, D.wx + D.nx * 0.07, 1.4, D.wz + D.nz * 0.07, 4, 2.8, D.nx, D.nz, (WIT[z] ||= kom(640, 448, witryna(z, ['#4a2a1a', '#26382e', '#2b2f3c'][z]))));
    }
    if (k === 'n') {
      const w = Math.min(4, sciana(b) - 0.6),
        h = w * 0.1875;
      kw(N, D.wx + D.nx * 0.15, 3.6, D.wz + D.nz * 0.15, w, h, D.nx, D.nz, kom(512, 96, neon(t, c)));
      blask(D, c);
    } else if (k === 't') {
      const w = Math.min(3.6, sciana(b) - 0.6),
        H = m ? 120 : 96;
      kw(P, D.wx + D.nx * 0.09, 3.6, D.wz + D.nz * 0.09, w, (w * H) / 512, D.nx, D.nz, kom(512, H, tablica(t, c, bg, m)));
    } else {
      const sx = D.nz * 1.5,
        sz = -D.nx * 1.5,
        X = D.wx + sx + D.nx * 0.95,
        Z = D.wz + sz + D.nz * 0.95,
        r = kom(320, 160, tablica(t, c, bg, m));
      for (const g of [1, -1]) kw(P, X + D.nz * 0.025 * g, 3.15, Z - D.nx * 0.025 * g, 1.3, 0.65, D.nz * g, -D.nx * g, r);
      ram.push([X, Z, D, 3.15]);
    }
  }
  let j = 0;
  for (const { b } of K) {
    if (j >= MUR.length) break;
    const D = b.door;
    if (b.h < 8 || sciana(b) < 8 || zaj.some(q => hyp(q[0] - D.wx, q[1] - D.wz) < 7)) continue;
    const [t, c] = MUR[j++];
    zaj.push([D.wx, D.wz]);
    const w = Math.min(6.5, sciana(b) - 1.5);
    kw(P, D.wx + D.nx * 0.05, 3.55, D.wz + D.nz * 0.05, w, w * 0.15, D.nx, D.nz, kom(640, 96, mural(t, c)));
  }
  return kto;
}
const blask = (d, c, r = 9, m = 0.4) => {
  const q = new THREE.Color(c);
  W.build.glow(d.x, d.z, r, `${(q.r * 255) | 0},${(q.g * 255) | 0},${(q.b * 255) | 0}`, m);
};
/* odległość od osi najbliższej drogi albo chodnika, pomniejszona o połowę szerokości */
const odDrogi = (X, Z) => {
  let r = 99;
  for (const m of W.nodes) {
    if (Math.abs(m.x - X) > 90 || Math.abs(m.z - Z) > 90) continue;
    for (const e of m.e || []) {
      const b = W.nodes[e.to];
      if (!b) continue;
      const vx = b.x - m.x,
        vz = b.z - m.z,
        t = Math.max(0, Math.min(1, ((X - m.x) * vx + (Z - m.z) * vz) / (vx * vx + vz * vz || 1)));
      r = Math.min(r, hyp(X - m.x - vx * t, Z - m.z - vz * t) - (e.w || 3) / 2);
    }
  }
  return r;
};
const STAC = [];
export const stacje = STAC;
/* budka z daszkiem i maszt z neonem; q = punkt tankowania, y = kierunek drogi, d = dystrybutor */
export function cpn(q, y, d) {
  STAC.push({ q, y, d });
}
function budka({ q, d }) {
  const kan = [];
  for (let a = 0; a < 6.28; a += 0.13)
    for (let r = 7; r < 19; r += 1) {
      const X = q[0] + Math.sin(a) * r,
        Z = q[1] + Math.cos(a) * r;
      if (
        (d && hyp(X - d[0], Z - d[1]) < 4.4) ||
        !W.free(X, Z, 2.7) ||
        W.lampPos.some(l => hyp(l[0] - X, l[1] - Z) < 3) ||
        G.spots.some(s => hyp(s.x - X, s.z - Z) < 3.4) ||
        odDrogi(X, Z) < 3.2
      )
        continue;
      kan.push([d ? hyp(X - d[0], Z - d[1]) + r * 0.3 : r, X, Z]);
    }
  kan.sort((a, b) => a[0] - b[0]);
  if (!kan[0]) {
    console.warn('szyldy: brak miejsca na CPN');
    return null;
  }
  const [, X, Z] = kan[0],
    f = Math.atan2(q[0] - X, q[1] - Z),
    nx = Math.sin(f),
    nz = Math.cos(f),
    a = -f,
    L = (u, v) => [X + nz * u + nx * v, Z - nx * u + nz * v],
    wall = '#cfc3a0',
    red = '#8f2a20';
  let ms = null;
  for (const u of [3.1, -3.1, 3.8, -3.8, 2.6, -2.6])
    for (const v of [1.6, 0.4, 2.4, -0.8]) {
      const p = L(u, v);
      if (!ms && W.free(...p, 0.4) && odDrogi(...p) > 0.8 && !W.lampPos.some(l => hyp(l[0] - p[0], l[1] - p[1]) < 1.4)) ms = p;
    }
  ms ||= L(1.5, 1.6);
  W.prop(C.scene, (g, c) => {
    const B = (u, v, w, dd, y0, y1, k) => {
      const p = L(u, v);
      g.box(p[0], p[1], w, dd, y0, y1, a, c(k), 7);
    };
    B(0, 0.5, 4.2, 4.2, 0, 0.1, '#7e7a70');
    B(0, -0.4, 3.2, 2.2, 0.1, 0.8, red);
    B(0, -0.4, 3.14, 2.14, 0.8, 2.62, wall);
    B(0, 0.15, 3.9, 3.9, 2.62, 2.82, '#d8d0b8');
    B(0, 2.1, 3.94, 0.08, 2.6, 2.9, red);
    for (const u of [-1.75, 1.75]) B(u, 1.9, 0.09, 0.09, 0.1, 2.62, '#b9b2a0');
    B(-0.55, 0.71, 1.62, 0.05, 1.0, 2.12, '#5a3a22');
    B(-0.55, 0.8, 1.7, 0.24, 0.93, 1.0, '#8d8a80');
    B(1, 0.71, 0.8, 0.06, 0.1, 2.12, '#3a4a3a');
    B(1.28, 0.76, 0.05, 0.06, 1.02, 1.12, '#c8b070');
    for (const [u, v, k] of [
      [-2.05, -0.2, red],
      [-2.05, -0.85, '#3a4a5a']
    ]) {
      const p = L(u, v);
      g.cone(p[0], p[1], 0.28, 0.1, 0.95, 10, c(k), 0, 0.28, 7);
      g.cone(p[0], p[1], 0.29, 0.5, 0.54, 10, c('#5a2018'), 0, 0.29, 7);
      g.cone(p[0], p[1], 0.28, 0.95, 0.96, 10, c('#4a3a30'), 0, 0.01, 7);
    }
    B(1.72, 1.25, 0.16, 0.16, 0.1, 0.72, '#b02a20');
    g.cone(ms[0], ms[1], 0.09, 0, 6.1, 8, c('#c9c3b2'), 0, 0.06, 7);
    g.box(ms[0], ms[1], 0.5, 0.5, 0, 0.16, a, c('#7e7a70'), 7);
    g.box(ms[0], ms[1], 1.92, 0.2, 4.5, 5.72, a, c('#26201a'), 7);
  });
  const st = (X0, Z0, w, dd, h) => {
    for (let u = -w / 2; u <= w / 2; u += 0.4)
      for (let v = -dd / 2; v <= dd / 2; v += 0.4) {
        const k = W.idx(X0 + nz * u + nx * v, Z0 - nx * u + nz * v);
        if (k >= 0 && !W.solid[k]) W.solid[k] = h;
      }
  };
  st(...L(0, -0.4), 3.2, 2.2, 3);
  st(...L(-2.05, -0.5), 0.5, 1, 1);
  st(...ms, 0.3, 0.3, 1);
  const lg = (STAC.lg ||= kom(384, 256, (x, w, h) => {
    x.fillStyle = '#8a2414';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#c9b47c';
    x.fillRect(12, 12, w - 24, h - 24);
    x.fillStyle = '#a02412';
    x.fillRect(22, 22, w - 44, h - 44);
    x.shadowColor = '#d8a850';
    x.shadowBlur = 5;
    x.save();
    x.translate(w / 2, h / 2 + 8);
    x.scale(2.5, 2.5);
    napis(x, 'CPN', 0, 0, 200, 64, '#dcc78e');
    x.restore();
  }));
  for (const s of [1, -1]) kw(N, ms[0] + nx * 0.115 * s, 5.11, ms[1] + nz * 0.115 * s, 1.86, 1.16, nx * s, nz * s, lg);
  const nb = (STAC.nb ||= kom(512, 72, (x, w, h) => {
      x.fillStyle = '#2a120c';
      x.fillRect(0, 0, w, h);
      napis(x, 'BENZYNA · OLEJE', w / 2, h / 2, w - 40, h * 0.72, '#f0a050');
    })),
    ok = (STAC.ok ||= kom(160, 110, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#d9a050');
      g.addColorStop(1, '#6a4420');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      x.fillStyle = '#20140a';
      x.fillRect(w / 2 - 3, 0, 6, h);
      x.beginPath();
      x.arc(w * 0.3, h * 0.62, 15, 0, 7);
      x.fill();
      x.fillRect(w * 0.3 - 24, h * 0.74, 48, 40);
      for (let i = 0; i < 4; i++) x.fillRect(w * 0.62 + i * 13, h * 0.3, 8, 24);
    })),
    cn = (STAC.cn ||= kom(256, 160, (x, w, h) => {
      x.fillStyle = '#e4dcc4';
      x.fillRect(0, 0, w, h);
      x.strokeStyle = '#7a1712';
      x.lineWidth = 5;
      x.strokeRect(7, 7, w - 14, h - 14);
      napis(x, 'ZGASIĆ SILNIK', w / 2, h * 0.33, w - 40, 40, '#7a1712');
      napis(x, 'NIE PALIĆ', w / 2, h * 0.7, w - 40, 40, '#1d1a16');
      starzej(x, w, h, 0.8);
    }));
  const o = (M, u, v, y0, w, h, r) => {
    const p = L(u, v);
    kw(M, p[0], y0, p[1], w, h, nx, nz, r);
  };
  o(N, 0, 2.17, 3.16, 3.4, 0.48, nb);
  o(N, -0.55, 0.75, 1.56, 1.46, 1, ok);
  o(P, 1, 0.755, 1.62, 0.6, 0.375, cn);
  W.build.glow(...L(0, 2), 11, '255,176,96', 0.75);
  W.build.glow(...ms, 9, '255,96,56', 0.45);
  return { x: X, z: Z, ms, q };
}
export function setupSzyldy() {
  cv = document.createElement('canvas');
  cv.width = S;
  cv.height = SH;
  x = cv.getContext('2d');
  const L = W.signs,
    ram = [],
    st = STAC.map(budka).filter(Boolean);
  for (const { t, d, y, c, w, bg, neon: n } of L) {
    zaj.push([d.wx, d.wz]);
    kw(n ? N : P, d.wx + d.nx * 0.15, y, d.wz + d.nz * 0.15, w, w * 0.1875, d.nx, d.nz, kom(512, 96, n ? neon(t, c) : tablica(t, c, bg)));
    if (n) blask(d, c);
  }
  L.gotowe = 1;
  for (const [a, b] of LAMPY) W.build.glow(a, b, 10, '255,190,110', 0.55);
  const kto = rozwies(ram);
  if (ram.length)
    W.prop(C.scene, (g, c) => {
      for (const [X, Z, D, y] of ram) {
        const a = Math.atan2(D.nz, D.nx),
          k = c('#1c1916');
        g.box(X - D.nx * 0.1, Z - D.nz * 0.1, 1.55, 0.045, y + 0.37, y + 0.42, a, k, 7);
        g.box(X, Z, 1.34, 0.04, y - 0.34, y - 0.31, a, k, 7);
        for (const q of [-0.45, 0.45]) g.box(X + D.nx * q, Z + D.nz * q, 0.025, 0.025, y + 0.3, y + 0.38, a, k, 7);
      }
    });
  const T = new THREE.CanvasTexture(cv);
  T.colorSpace = THREE.SRGBColorSpace;
  T.anisotropy = 4;
  const o = { map: T, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  siatka(P, W.lit(new THREE.MeshStandardMaterial({ ...o, roughness: 0.7 }), { key: 'szyld' }));
  const mn = new THREE.MeshBasicMaterial(o),
    ne = siatka(N, mn);
  ne.receiveShadow = false;
  ne.onBeforeRender = () => mn.color.setScalar(1.7 - W.U.uDay.value * 0.5);
  G.szyldy = { ...G.szyldy, kto, st, py, L: L.length };
}
