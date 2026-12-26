// Zamek i ratusz według dawnych i dzisiejszych widoków: ściany, dachy, szczyty z wolutami, wieże, portale, zegar, kolumna maryjna. Geometria trafia do paczek świata (world.js), więc nie kosztuje osobnych wywołań rysowania.
import * as THREE from 'three';
import { gmachy, TARCZE } from './gmachy.js';

/* ratusz: układ własny (u wzdłuż budynku na wschód, v w głąb od rynku); niższy korpus, wyższy korpus i wieża na końcu */
const RO = [499, 69.5],
  RE = [0.9893, 0.146],
  RV = [-0.146, 0.9893],
  R0 = (u, v) => [RO[0] + RE[0] * u + RV[0] * v, RO[1] + RE[1] * u + RV[1] * v],
  NIS = [-13.5, 0, -7.6, 7.2],
  WYS = [0, 19, -6.8, 6.6],
  WIE = [19.6, 0.2, 3.4];
export function obrysRatusza(M) {
  const b = M.b.find(q => q[0] === 'ratusz');
  if (!b) return;
  const n = NIS,
    w = WYS;
  b[3] = [
    [n[0], n[2]],
    [n[1], n[2]],
    [0, w[2]],
    [w[1], w[2]],
    [w[1], -3],
    [22.6, -1.4],
    [22.6, 1.8],
    [w[1], 3.4],
    [w[1], w[3]],
    [0, w[3]],
    [0, n[3]],
    [n[0], n[3]]
  ].flatMap(q => R0(...q));
  b[4] = [
    [n[0], n[2]],
    [22.6, n[2]],
    [22.6, n[3]],
    [n[0], n[3]]
  ].flatMap(q => R0(...q));
  b[2] = 0;
  /* buda sprzed portalu */ for (const q of M.b)
    if (q[0] === 'szopa' && Math.hypot(q[3][0] - RO[0] - 8, q[3][1] - RO[1]) < 26) {
      q[3] = q[3].map(v => v - 6000);
      q[4] = q[4]?.map?.(v => v - 6000) || q[4];
    }
}
export function drzwiRatusza() {
  const p = R0(8.2, WYS[2]);
  return { x: p[0] - RV[0] * 1.6, z: p[1] - RV[1] * 1.6, nx: -RV[0], nz: -RV[1], wx: p[0], wz: p[1], L: 19 };
}

export function zabytki({ chunk, col, places, roads, solid, idx, free, signs }) {
  const KAM = col('#8f8671'),
    ROZ = col('#927666'),
    CEG = col('#6a3324'),
    DACH = col('#6f3322'),
    DACH2 = col('#6a2d20'),
    MIED = col('#4f8474'),
    LUP = col('#23262b'),
    CIEM = col('#10141a'),
    DREW = col('#3b2415'),
    ZLOTO = col('#b08a34'),
    OCH = col('#b39a5a'),
    KREM = col('#bfb08c'),
    BIEL = col('#cfc8b4'),
    CZER = col('#7a1c18'),
    SADZA = col('#5c564b'),
    BEZ = col('#94866e');
  const blok = p => {
      const k = idx(p[0], p[1]);
      if (k >= 0 && !solid[k]) solid[k] = 1;
    },
    kat = f => Math.atan2(f[0], -f[1]),
    Z0 = [[0, 0, 0, 0]];
  /* ściana z oknami dookoła listy punktów */
  const mury = (g, L, y0, y1, c, s, sd) =>
    L.forEach((a, i) => {
      const b = L[(i + 1) % L.length],
        m = [L.reduce((q, p) => q + p[0], 0) / L.length, L.reduce((q, p) => q + p[1], 0) / L.length];
      g.wall(a[0], a[1], b[0], b[1], y0, y1, c, s, sd + i * 0.13, [(a[0] + b[0]) / 2 - m[0], 0, (a[1] + b[1]) / 2 - m[1]]);
    });
  /* dach na skrzydle a→b: szerokość w, okap y, wysokość r; ka, kb: długość połaci czołowej (0 = kończy się na szczycie) */
  const dach = (g, a, b, w, y, r, c, ka = 0, kb = 0) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
      n = [-u[1], u[0]],
      h = w / 2 + 0.55,
      P = (t, q, v) => [a[0] + u[0] * t + n[0] * q, v, a[1] + u[1] * t + n[1] * q],
      ea = ka ? -0.55 : 0,
      eb = kb ? L + 0.55 : L,
      sl = Math.hypot(h, r),
      A = [
        [0, 0, 0, 0],
        [L, 0, 0, 0],
        [L - kb, sl, 0, 0],
        [ka, sl, 0, 0]
      ];
    for (const s of [-1, 1]) {
      g.poly([P(ea, h * s, y - 0.1), P(eb, h * s, y - 0.1), P(L - kb, 0, y + r), P(ka, 0, y + r)], [n[0] * s, 0.7, n[1] * s], c, A, 9);
      const m = P((ea + eb) / 2, h * s, 0);
      g.box(m[0], m[2], eb - ea, 0.14, y - 0.22, y - 0.04, Math.atan2(u[1], u[0]), LUP, 7);
    }
    for (const [k, e, d] of [
      [ka, ea, -1],
      [kb, eb, 1]
    ])
      if (k)
        g.poly(
          [P(e, h, y - 0.1), P(e, -h, y - 0.1), P(d < 0 ? ka : L - kb, 0, y + r)],
          [u[0] * d, 0.7, u[1] * d],
          c,
          [
            [0, 0, 0, 0],
            [w, 0, 0, 0],
            [w / 2, sl, 0, 0]
          ],
          9
        );
    const m = P((ka + L - kb) / 2, 0, 0);
    g.box(m[0], m[2], L - ka - kb, 0.32, y + r - 0.08, y + r + 0.12, Math.atan2(u[1], u[0]), c, 7);
  };
  const okno = (g, p, f, y, w, h, rama = KAM) => {
    const an = kat(f);
    g.box(p[0] + f[0] * 0.04, p[1] + f[1] * 0.04, w + 0.32, 0.16, y - 0.14, y + h + 0.16, an, rama, 7);
    g.box(p[0] + f[0] * 0.08, p[1] + f[1] * 0.08, w, 0.14, y, y + h, an, CIEM, 7);
    g.box(p[0] + f[0] * 0.1, p[1] + f[1] * 0.1, 0.06, 0.14, y, y + h, an, BIEL, 7);
    g.box(p[0] + f[0] * 0.1, p[1] + f[1] * 0.1, w, 0.14, y + h * 0.62, y + h * 0.62 + 0.06, an, BIEL, 7);
  };
  /* barokowy szczyt: cokół, środek, spływy wolutowe, przyczółek. p = środek podstawy, f = normalna, w = szerokość, H = wysokość */
  const szczyt = (g, p, f, w, y, H, c, r, okna) => {
    const t = [-f[1], f[0]],
      an = kat(f),
      K = (x, v, d) => [p[0] + t[0] * x + f[0] * d, v, p[1] + t[1] * x + f[1] * d],
      B = (x, d, sx, sz, a, b, k = c, s = 12) => {
        const q = K(x, 0, d);
        g.box(q[0], q[2], sx, sz, a, b, an, k, s, 0.3);
      },
      b = w * 0.235,
      h1 = y + H * 0.7,
      U = (x, v) => [x + 20, 1, v, 0.4];
    B(0, 0, w + 0.1, 0.7, y - 0.1, y + 0.75);
    B(0, 0.05, w + 0.4, 0.85, y + 0.75, y + 0.93, KAM, 7);
    B(0, 0, b * 2, 0.7, y + 0.9, h1);
    for (const s of [-1, 1]) B(s * (b - 0.28), 0.1, 0.56, 0.7, y + 0.93, h1, KAM, 7);
    for (const s of [-1, 1]) {
      const cx = s * (w / 2 - r - 0.15),
        cy = y + 0.93 + r,
        N = 20,
        pt = i => [cx + Math.cos((i / N) * 6.2832) * r, cy + Math.sin((i / N) * 6.2832) * r];
      for (let i = 0; i < N; i++) {
        const q = pt(i),
          e = pt(i + 1);
        for (const d of [0.4, -0.35]) g.poly([K(cx, cy, d), K(q[0], q[1], d), K(e[0], e[1], d)], [f[0] * d, 0, f[1] * d], c, [U(cx, cy), U(...q), U(...e)], 12);
        g.poly(
          [K(q[0], q[1], 0.4), K(e[0], e[1], 0.4), K(e[0], e[1], -0.35), K(q[0], q[1], -0.35)],
          [t[0] * (q[0] + e[0] - 2 * cx), q[1] + e[1] - 2 * cy, t[1] * (q[0] + e[0] - 2 * cx)],
          LUP,
          Z0,
          7
        );
      }
      /* ślimak */ for (let i = 0; i < 40; i++) {
        const S = (j, o) => {
          const a = (j / 40) * 13 + (s > 0 ? 0.5 : 0),
            R = r * (0.86 - (j / 40) * 0.72) + o;
          return K(cx + s * Math.cos(a) * R, cy + Math.sin(a) * R, 0.43);
        };
        g.poly([S(i, -0.07), S(i + 1, -0.07), S(i + 1, 0.07), S(i, 0.07)], [f[0], 0, f[1]], KAM, Z0, 7);
      }
      /* spływ od woluty do środka */ const top = y + H * 0.52,
        C = i => {
          const k = i / 8;
          return [cx + (s * b - cx) * k, cy + r * 0.95 + (top - cy - r * 0.95) * k * k];
        };
      for (let i = 0; i < 8; i++) {
        const q = C(i),
          e = C(i + 1),
          yb = y + 0.9;
        for (const d of [0.34, -0.35])
          g.poly(
            [K(q[0], yb, d), K(e[0], yb, d), K(e[0], e[1], d), K(q[0], q[1], d)],
            [f[0] * d, 0, f[1] * d],
            c,
            [U(q[0], yb), U(e[0], yb), U(...e), U(...q)],
            12
          );
        g.poly([K(q[0], q[1], 0.5), K(e[0], e[1], 0.5), K(e[0], e[1], -0.4), K(q[0], q[1], -0.4)], [t[0] * s * 0.5, 1, t[1] * s * 0.5], LUP, Z0, 7);
      }
    }
    B(0, 0.1, b * 2 + 0.7, 1, h1, h1 + 0.28, KAM, 7);
    B(0, 0.18, b * 2 + 1.2, 1.25, h1 + 0.28, h1 + 0.48, KAM, 7);
    {
      const e = b + 0.75,
        y0 = h1 + 0.48,
        y1 = y + H;
      g.poly([K(-e, y0, 0.3), K(e, y0, 0.3), K(0, y1, 0.3)], [f[0], 0, f[1]], c, [U(-e, y0), U(e, y0), U(0, y1)], 12);
      g.poly([K(-e, y0, -0.35), K(e, y0, -0.35), K(0, y1, -0.35)], [-f[0], 0, -f[1]], c, [U(-e, y0), U(e, y0), U(0, y1)], 12);
      for (const s of [-1, 1]) {
        g.poly(
          [K(s * (e + 0.2), y0, 0.75), K(s * (e + 0.2), y0, -0.5), K(0, y1 + 0.2, -0.5), K(0, y1 + 0.2, 0.75)],
          [t[0] * s * 0.5, 1, t[1] * s * 0.5],
          LUP,
          Z0,
          7
        );
        g.poly([K(s * (e + 0.2), y0, 0.75), K(s * (e - 0.5), y0, 0.75), K(0, y1 - 0.32, 0.75), K(0, y1 + 0.2, 0.75)], [f[0], 0, f[1]], KAM, Z0, 7);
        g.poly(
          [K(s * (e - 0.5), y0, 0.75), K(s * (e - 0.5), y0, 0.3), K(0, y1 - 0.32, 0.3), K(0, y1 - 0.32, 0.75)],
          [-t[0] * s * 0.5, -1, -t[1] * s * 0.5],
          KAM,
          Z0,
          7
        );
      }
    }
    for (const [x, yy, ww, hh] of okna) {
      const q = K(x, 0, 0.33);
      okno(g, [q[0], q[2]], f, y + yy, ww, hh, ROZ);
    }
  };
  /* boniowany pilaster w narożu a; q, e: kierunki obu ścian od naroża */
  const naroze = (g, a, q, e, y0, y1, c) => {
    for (let y = y0, k = 0; y < y1 - 0.1; y += 0.55, k++) {
      const m = [a[0] + (q[0] + e[0]) * 0.36, a[1] + (q[1] + e[1]) * 0.36];
      g.box(m[0], m[1], 0.98, 0.98, y, Math.min(y1, y + 0.49), Math.atan2(q[1], q[0]), c, 7);
    }
  };
  const listwa = (g, L, y0, y1, d, c, s = 7) =>
    L.forEach((a, i) => {
      const b = L[(i + 1) % L.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l > 0.3) g.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l + d, d, y0, y1, Math.atan2(b[1] - a[1], b[0] - a[0]), c, s);
    });
  const lampa = (g, p, f, y) => {
    g.box(p[0] + f[0] * 0.3, p[1] + f[1] * 0.3, 0.07, 0.6, y, y + 0.07, kat(f), LUP, 7);
    g.cone(p[0] + f[0] * 0.55, p[1] + f[1] * 0.55, 0.1, y - 0.45, y - 0.02, 6, ZLOTO, 0, 0.17);
    g.cone(p[0] + f[0] * 0.55, p[1] + f[1] * 0.55, 0.22, y - 0.02, y + 0.2, 6, LUP);
  };
  const flaga = (g, p, f, y, A, B) => {
    const an = Math.atan2(f[1], f[0]);
    g.box(p[0] + f[0] * 0.85, p[1] + f[1] * 0.85, 1.7, 0.06, y, y + 0.07, an, LUP, 7);
    g.box(p[0] + f[0] * 1.05, p[1] + f[1] * 1.05, 1.15, 0.035, y - 0.95, y - 0.02, an, A, 7);
    g.box(p[0] + f[0] * 1.05, p[1] + f[1] * 1.05, 1.15, 0.035, y - 1.9, y - 0.95, an, B, 7);
  };
  const kolo = (g, p, f, y, r, c, n = 24, od = 0, dl = 6.2832) => {
    const t = [-f[1], f[0]],
      K = a => [p[0] + t[0] * Math.sin(a) * r, y + Math.cos(a) * r, p[1] + t[1] * Math.sin(a) * r];
    for (let i = 0; i < n; i++) g.poly([[p[0], y, p[1]], K(od + (i / n) * dl), K(od + ((i + 1) / n) * dl)], [f[0], 0, f[1]], c, Z0, 7);
  };
  /* drzwi pod łukiem */
  const brama = (g, p, f, w, h) => {
    const t = [-f[1], f[0]],
      an = kat(f),
      Q = (o, d) => [p[0] + t[0] * o + f[0] * d, p[1] + t[1] * o + f[1] * d],
      B = (o, d, sx, sz, a, b, c) => {
        const q = Q(o, d);
        g.box(q[0], q[1], sx, sz, a, b, an, c, 7);
      },
      r = w / 2;
    B(0, 0.02, w + 0.7, 0.14, 0, h, KAM);
    kolo(g, Q(0, 0.09), f, h, r + 0.35, KAM, 14, -1.5708, 3.1416);
    B(0, 0.06, w, 0.14, 0, h, CIEM);
    kolo(g, Q(0, 0.13), f, h, r, CIEM, 14, -1.5708, 3.1416);
    for (const s of [-1, 1]) {
      B((s * w) / 4, 0.1, w / 2 - 0.06, 0.12, 0.06, h, DREW);
      for (const y of [0.25, 1.25]) B((s * w) / 4, 0.15, w / 2 - 0.4, 0.08, y, y + 0.8, col('#4d311d'));
      B(s * 0.12, 0.2, 0.05, 0.06, 1.1, 1.3, ZLOTO);
    }
    B(0, 0.16, 0.34, 0.16, h + r + 0.12, h + r + 0.62, KAM);
  };
  const osm = (p, r, A) => Array.from({ length: 8 }, (_, i) => [p[0] + Math.cos(A + i * 0.7854) * r, p[1] + Math.sin(A + i * 0.7854) * r]),
    helm = (g, p, A, L) => {
      for (const [r, y0, y1, r1, c] of L) g.cone(p[0], p[1], r, y0, y1, 8, c, A, r1);
    },
    sr = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    od = (p, m) => {
      const l = Math.hypot(m[0] - p[0], m[1] - p[1]);
      return [(m[0] - p[0]) / l, (m[1] - p[1]) / l];
    };

  gmachy({ chunk, col, places, signs, blok, kat, mury, dach, listwa, naroze, kolo, osm, helm, lampa });

  /* ---------- zamek ---------- */
  const Z = places.zamek;
  if (Z?.door) {
    const g = chunk(Z.cx, Z.cz),
      h = Z.h,
      D = Z.door,
      P0 = [565.3, 198.8],
      e = [0.8815, -0.4722],
      w = [0.4722, 0.8815],
      F = (u, i) => [P0[0] + e[0] * u + w[0] * i, P0[1] + e[1] * u + w[1] * i],
      fr = [-w[0], -w[1]],
      an = Math.atan2(e[1], e[0]),
      L = [];
    for (let i = 0; i < Z.P.length; i += 2) L.push([Z.P[i], Z.P[i + 1]]);
    L.forEach((a, i) => {
      const b = L[(i + 1) % L.length];
      g.wall(a[0], a[1], b[0], b[1], 0, h, OCH, 11, 0.2 + (i % 5) * 0.13);
    });
    listwa(g, L, 0, 0.8, 0.34, KAM);
    listwa(g, L, 4.12, 4.38, 0.3, KAM);
    listwa(g, L, h - 0.55, h - 0.28, 0.36, KAM);
    listwa(g, L, h - 0.28, h + 0.04, 0.62, KAM);
    L.forEach((a, i) => {
      const p = L[(i + L.length - 1) % L.length],
        n = L[(i + 1) % L.length],
        l0 = Math.hypot(p[0] - a[0], p[1] - a[1]),
        l1 = Math.hypot(n[0] - a[0], n[1] - a[1]);
      if ((l0 < 4.4 && l1 < 9) || (l1 < 4.4 && l0 < 9) || Math.min(l0, l1) < 1.8) return;
      const q = [(p[0] - a[0]) / l0, (p[1] - a[1]) / l0],
        s = [(n[0] - a[0]) / l1, (n[1] - a[1]) / l1];
      if (q[0] * s[1] - q[1] * s[0] > 0 === Math.abs(q[0] * s[0] + q[1] * s[1]) < 0.8) naroze(g, a, q, s, 0.8, h - 0.55, BEZ);
    });
    dach(g, F(0.2, 6.6), F(51, 6.6), 13.4, h, 9, DACH, 7.5, 7.5);
    dach(g, [584.8, 202], [588.9, 224], 15, h, 8.6, DACH, 0, 6.5);
    dach(g, F(46.4, 9), F(43.9, 20.4), 11, h, 6.4, DACH, 0, 5);
    const ud = (D.wx - P0[0]) * e[0] + (D.wz - P0[1]) * e[1] - 0.1;
    dach(g, F(ud, -1.8), F(ud, 6), 5.6, h, 7.4, DACH);
    szczyt(g, F(ud, -1.75), fr, 9.6, h, 10.4, OCH, 1.25, [
      [-1, 1.5, 0.75, 1.7],
      [1, 1.5, 0.75, 1.7],
      [0, 4.6, 0.8, 1.3]
    ]);
    /* lukarny z łukowym daszkiem: po trzy z każdej strony ryzalitu, od dziedzińca też */
    const luk = (u, i, f) => {
      const p = F(u, i),
        t = [-f[1], f[0]],
        K = (x, y, d) => [p[0] + t[0] * x + f[0] * d, y, p[1] + t[1] * x + f[1] * d],
        y = h + 0.9,
        N = 8,
        W = 1.65,
        ln = 3;
      g.box(p[0] - (f[0] * ln) / 2, p[1] - (f[1] * ln) / 2, W * 2, ln, y - 0.6, y + 1.75, kat(f), BEZ, 12);
      for (const x of [-0.72, 0.72]) {
        const q = K(x, 0, 0.02);
        okno(g, [q[0], q[2]], f, y + 0.1, 0.8, 1.35);
      }
      for (let k = 0; k < N; k++) {
        const A = q => {
            const a = -1 + (2 * q) / N;
            return [a * (W + 0.22), y + 1.75 + (1 - a * a) * 0.75];
          },
          a = A(k),
          b = A(k + 1);
        g.poly(
          [K(a[0], a[1], 0.3), K(b[0], b[1], 0.3), K(b[0], b[1], -ln - 1), K(a[0], a[1], -ln - 1)],
          [t[0] * (a[0] + b[0]) * 0.3, 1, t[1] * (a[0] + b[0]) * 0.3],
          MIED,
          Z0,
          7
        );
        g.poly([K(a[0], y + 1.6, 0.28), K(b[0], y + 1.6, 0.28), K(b[0], b[1], 0.28), K(a[0], a[1], 0.28)], [f[0], 0, f[1]], KAM, Z0, 7);
      }
    };
    for (const u of [7, 12, 17, ud + 8.6, ud + 13.6, ud + 18.6]) luk(u, 0.75, fr);
    for (const [u, i] of [
      [14, 8.4],
      [33, 8.4],
      [41, 5]
    ]) {
      const p = F(u, i);
      g.box(p[0], p[1], 1.4, 0.9, h + 4.5, h + 10.4, an, CEG, 8);
      g.box(p[0], p[1], 1.7, 1.2, h + 10.4, h + 10.65, an, KAM, 7);
    }
    /* wieża za ryzalitem: ośmiobok, miedziana latarnia, hełm */
    {
      const p = F(ud, 7),
        A = an + 0.3927,
        H = h + 15,
        q = osm(p, 3.7, A),
        l = osm(p, 2.7, A);
      mury(g, q, h, H, BEZ, 12, 0.3);
      listwa(g, q, H - 1.5, H - 1.2, 0.5, KAM);
      listwa(g, q, H - 1.2, H - 0.95, 0.8, KAM);
      listwa(g, q, H - 0.1, H + 0.1, 0.4, KAM);
      listwa(g, q, H - 6.8, H - 6.6, 0.3, KAM);
      q.forEach((a, i) => {
        const m = sr(a, q[(i + 1) % 8]);
        okno(g, m, od(p, m), H - 5, 1.05, 2.4);
      });
      g.cone(p[0], p[1], 3.5, H, H + 0.12, 8, LUP, A, 2.4);
      mury(g, l, H, H + 4.6, MIED, 7, 0.3);
      l.forEach((a, i) => {
        const m = sr(a, l[(i + 1) % 8]),
          f = od(p, m);
        g.box(m[0] + f[0] * 0.05, m[1] + f[1] * 0.05, 1.05, 0.12, H + 1, H + 3.9, kat(f), CIEM, 7);
        for (const y of [1.9, 2.9]) g.box(m[0] + f[0] * 0.1, m[1] + f[1] * 0.1, 1.05, 0.1, H + y, H + y + 0.07, kat(f), MIED, 7);
        g.box(m[0] + f[0] * 0.1, m[1] + f[1] * 0.1, 0.07, 0.1, H + 1, H + 3.9, kat(f), MIED, 7);
        const k = od(p, a);
        g.box(a[0] + k[0] * 0.05, a[1] + k[1] * 0.05, 0.42, 0.42, H, H + 4.6, kat(k), MIED, 7);
      });
      listwa(g, l, H + 0.7, H + 0.9, 0.4, MIED);
      helm(g, p, A, [
        [2.9, H + 4.4, H + 4.7, 3.5, LUP],
        [3.5, H + 4.7, H + 5.2, 3.5, LUP],
        [3.5, H + 5.2, H + 5.4, 2.9, LUP],
        [2.9, H + 5.4, H + 5.9, 3.15, MIED],
        [3.15, H + 5.9, H + 6.9, 3.1, MIED],
        [3.1, H + 6.9, H + 7.7, 2.3, MIED],
        [2.3, H + 7.7, H + 8.3, 1.2, MIED],
        [1.2, H + 8.3, H + 9.1, 0.5, MIED],
        [0.5, H + 9.1, H + 10.4, 0.2, MIED],
        [0.2, H + 10.4, H + 13.4, 0.06, MIED]
      ]);
      g.cone(p[0], p[1], 0.1, H + 13.3, H + 13.55, 8, ZLOTO, 0, 0.26);
      g.cone(p[0], p[1], 0.26, H + 13.55, H + 13.8, 8, ZLOTO, 0, 0.05);
    }
    /* przedsionek z bramą */ {
      const f = [D.nx, D.nz],
        t = [-f[1], f[0]],
        y = kat(f),
        Q = (o, d) => [D.wx + t[0] * o + f[0] * d, D.wz + t[1] * o + f[1] * d],
        B = (o, d, sx, sz, a, b, c, s = 12) => {
          const q = Q(o, d);
          g.box(q[0], q[1], sx, sz, a, b, y, c, s, 0.4);
        };
      B(0, 0.5, 8.4, 1, 0, 4.7, BEZ);
      B(0, 0.55, 8.8, 1.3, 4.7, 4.95, KAM, 7);
      B(0, 0.55, 8.6, 1.1, 4.95, 5.35, BEZ);
      B(0, 0.55, 8.8, 1.3, 5.35, 5.5, KAM, 7);
      for (const s of [-1, 1]) {
        B(s * 3.75, 0.6, 0.9, 1.06, 0.7, 4.7, KAM, 7);
        lampa(g, Q(s * 2.2, 1), f, 2.9);
        flaga(g, Q(s * 3.7, 1), f, 5.2, s < 0 ? BIEL : CZER, CZER);
      }
      B(0, 0.6, 8.7, 1.2, 0, 0.5, KAM, 7);
      brama(g, Q(0, 1.02), f, 2.1, 2.2);
      B(0, 1.12, 1.1, 0.08, 3.95, 4.5, CZER, 7);
      B(0, 1.15, 0.5, 0.06, 4.05, 4.4, BIEL, 7);
    }
    /* kolumna maryjna z 1733 r. */ const wolne = (x, z) => {
      if (!free(x, z, 2.6)) return 0;
      for (const r of roads)
        for (let i = 2; i < r.P.length; i += 2) {
          const ax = r.P[i - 2],
            az = r.P[i - 1],
            dx = r.P[i] - ax,
            dz = r.P[i + 1] - az,
            t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
          if (Math.hypot(ax + dx * t - x, az + dz * t - z) < r.w / 2 + 2.6) return 0;
        }
      return 1;
    };
    let S = null;
    for (let r = 13; r < 30 && !S; r += 1.5)
      for (const o of [7, -7, 10, -10, 5, -5, 14, -14]) {
        const x = D.x + D.nx * r - D.nz * o,
          z = D.z + D.nz * r + D.nx * o;
        if (wolne(x, z)) {
          S = [x, z];
          break;
        }
      }
    if (S) {
      const [x, z] = S,
        a = Math.atan2(D.nz, D.nx),
        c = SADZA,
        B = (s, y0, y1) => g.box(x, z, s, s, y0, y1, a, c, 7);
      B(3.8, 0, 0.2);
      B(3, 0.2, 0.5);
      B(2, 0.5, 1.9);
      B(2.4, 1.9, 2.1);
      B(1.3, 2.1, 3.5);
      B(1.65, 3.5, 3.7);
      g.cone(x, z, 0.55, 3.7, 4.3, 12, c, 0, 0.38);
      g.cone(x, z, 0.5, 4.3, 4.9, 10, c, 0, 0.5);
      g.cone(x, z, 0.42, 4.9, 6.3, 9, c, 0, 0.24);
      g.cone(x, z, 0.34, 5.9, 6.5, 9, c, 0, 0.18);
      g.cone(x, z, 0.16, 6.5, 6.7, 8, c, 0, 0.17);
      g.cone(x, z, 0.17, 6.7, 6.9, 8, c, 0, 0.06);
      g.cone(x, z, 0.33, 6.86, 6.9, 12, ZLOTO, 0, 0.33);
      for (let i = 0; i < 8; i++) {
        const q = a + 0.785 + i * 1.5708,
          d = i < 4 ? 1.75 : 0.95,
          y = i < 4 ? 0.5 : 2.1,
          u = x + Math.cos(q) * d,
          v = z + Math.sin(q) * d;
        if (i < 4) g.box(u, v, 0.55, 0.55, 0.2, y + 0.6, a, c, 7);
        const b = i < 4 ? y + 0.6 : y;
        g.cone(u, v, 0.22, b, b + 0.7, 8, c, 0, 0.12);
        g.cone(u, v, 0.12, b + 0.7, b + 0.98, 8, c, 0, 0.08);
        for (const s of [-1, 1]) g.box(u - Math.sin(q) * s * 0.2, v + Math.cos(q) * s * 0.2, 0.06, 0.3, b + 0.3, b + 0.8, q, c, 7);
      }
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) blok([x + i, z + j]);
      places.kolumna = { x, z };
    }
  }

  /* ---------- ratusz ---------- */
  const R = places.ratusz;
  if (R?.door) {
    const g = chunk(R.cx, R.cz),
      D = R.door,
      an = Math.atan2(RE[1], RE[0]),
      zach = [-RE[0], -RE[1]],
      polnoc = [-RV[0], -RV[1]],
      pol = RV,
      wsch = RE;
    const korpus = ([u0, u1, v0, v1], h, r, sd) => {
      const L = [R0(u0, v0), R0(u1, v0), R0(u1, v1), R0(u0, v1)];
      mury(g, L, 0, h, KREM, 10, sd);
      listwa(g, L, 0, 1.05, 0.22, ROZ, 12);
      listwa(g, L, 4.36, 4.56, 0.24, KAM);
      listwa(g, L, h - 0.62, h - 0.3, 0.36, ROZ);
      listwa(g, L, h - 0.3, h + 0.02, 0.62, KAM);
      for (const [u, v, a, b] of [
        [u0, v0, wsch, pol],
        [u0, v1, wsch, polnoc],
        [u1, v0, zach, pol],
        [u1, v1, zach, polnoc]
      ])
        naroze(g, R0(u, v), a, b, 1.05, h - 0.62, ROZ);
      dach(g, R0(u0 + 0.1, (v0 + v1) / 2), R0(u1, (v0 + v1) / 2), v1 - v0, h, r, DACH2);
    };
    const h1 = 8.9,
      h2 = 10.4;
    korpus(NIS, h1, 8.6, 0.2);
    korpus(WYS, h2, 9.6, 0.6);
    szczyt(g, R0(NIS[0] + 0.3, -0.2), zach, 14.8, h1, 11.6, KREM, 1.45, [
      [-1.35, 1.6, 0.85, 1.7],
      [1.35, 1.6, 0.85, 1.7],
      [0, 5, 0.85, 1.5]
    ]);
    szczyt(g, R0(0.2, -0.1), zach, 13.4, h2, 12.6, OCH, 1.4, [[0, 6, 0.85, 1.4]]);
    szczyt(g, R0(WYS[1] - 0.2, -0.1), wsch, 13.4, h2, 11.2, OCH, 1.4, []);
    /* maszt nad środkowym szczytem */ {
      const p = R0(0.2, -0.1);
      g.cone(p[0], p[1], 0.07, h2 + 12.4, h2 + 16.6, 6, LUP, 0, 0.04);
      g.box(p[0] + 0.75, p[1], 1.4, 0.04, h2 + 15.8, h2 + 16.4, 0.1, BIEL, 7);
      g.box(p[0] + 0.75, p[1], 1.4, 0.04, h2 + 15.2, h2 + 15.8, 0.1, CZER, 7);
    }
    /* drewniane lukarny */ const luk = (u, s, y, d, v0) => {
      const f = s < 0 ? polnoc : pol,
        p = R0(u, v0),
        t = [-f[1], f[0]],
        K = (x, yy, q) => [p[0] + t[0] * x + f[0] * q, yy, p[1] + t[1] * x + f[1] * q];
      g.box(p[0] - (f[0] * d) / 2, p[1] - (f[1] * d) / 2, 1.3, d, y - 0.5, y + 1.35, kat(f), DREW, 7);
      okno(g, [p[0], p[1]], f, y + 0.1, 0.72, 1.05, DREW);
      for (const q of [-1, 1])
        g.poly(
          [K(q * 0.95, y + 1.2, 0.35), K(0, y + 1.85, 0.35), K(0, y + 1.85, -d - 0.5), K(q * 0.95, y + 1.2, -d - 0.5)],
          [t[0] * q * 0.6, 1, t[1] * q * 0.6],
          DREW,
          Z0,
          7
        );
      g.poly([K(-0.9, y + 1.22, 0.2), K(0.9, y + 1.22, 0.2), K(0, y + 1.8, 0.2)], [f[0], 0, f[1]], DREW, Z0, 7);
    };
    for (const s of [-1, 1]) {
      const V = (y, h, r, w) => -0.15 + s * (w / 2 + 0.5) * (1 - (y - h) / r);
      for (const u of [-9.6, -5]) luk(u, s, h1 + 1.3, 2, V(h1 + 1.1, h1, 8.6, 14.8));
      for (const u of [4.6, 9.5, 14.4]) luk(u, s, h2 + 1.2, 2, V(h2 + 1, h2, 9.6, 13.4));
      for (const u of [7, 12]) luk(u, s, h2 + 4.4, 1.5, V(h2 + 4.2, h2, 9.6, 13.4));
    }
    for (const [u, v, h] of [
      [-7, 1.5, h1 + 5],
      [11.5, 1.6, h2 + 6]
    ]) {
      const p = R0(u, v);
      g.box(p[0], p[1], 1.3, 0.9, h, h + 5.4, an, CEG, 8);
      g.box(p[0], p[1], 1.6, 1.2, h + 5.4, h + 5.6, an, KAM, 7);
    }
    /* wieża z zegarem i czarnym hełmem */
    {
      const p = R0(WIE[0], WIE[1]),
        r = WIE[2],
        A = an + 0.3927,
        H = 27.5,
        q = osm(p, r, A),
        V = [];
      mury(g, q, 0, H, KREM, 12, 0.1);
      listwa(g, q, 0, 1.05, 0.22, ROZ, 12);
      for (const y of [4.36, h2 + 0.4]) listwa(g, q, y, y + 0.2, 0.24, KAM);
      q.forEach((a, i) => {
        const m = sr(a, q[(i + 1) % 8]),
          f = od(p, m),
          y = kat(f),
          B = (d, sx, y0, y1, c) => g.box(m[0] + f[0] * d, m[1] + f[1] * d, sx, 0.08, y0, y1, y, c, 7);
        B(0.02, 1.3, h2 + 5, H - 6.6, ROZ);
        if (i % 2) {
          B(0.05, 2.5, H - 5.4, H - 2.9, LUP);
          kolo(g, [m[0] + f[0] * 0.11, m[1] + f[1] * 0.11], f, H - 4.15, 1.14, BIEL);
          const t = [-f[1], f[0]];
          for (let j = 0; j < 12; j++) {
            const w = (j / 12) * 6.2832,
              s = j % 3 ? 0.04 : 0.07,
              K = (R_, o) => {
                const x = Math.sin(w) * R_ + Math.cos(w) * o,
                  yy = Math.cos(w) * R_ - Math.sin(w) * o;
                return [m[0] + f[0] * 0.13 + t[0] * x, H - 4.15 + yy, m[1] + f[1] * 0.13 + t[1] * x];
              };
            g.poly([K(0.82, -s), K(0.82, s), K(1.06, s), K(1.06, -s)], [f[0], 0, f[1]], CIEM, Z0, 7);
          }
          V.push(f);
        } else {
          okno(g, m, f, H - 5, 0.55, 1.5, ROZ);
          for (const yy of [13.5]) okno(g, m, f, yy, 0.5, 1.2, KAM);
        }
      });
      listwa(g, q, H - 1.9, H - 1.5, 0.35, KAM);
      listwa(g, q, H - 1.5, H - 0.7, 0.6, ROZ);
      listwa(g, q, H - 0.7, H - 0.4, 0.9, KAM);
      listwa(g, q, H - 0.4, H, 1.15, KAM);
      helm(g, p, A, [
        [3.9, H, H + 0.5, 4.05, LUP],
        [4.05, H + 0.5, H + 1.6, 4.1, LUP],
        [4.1, H + 1.6, H + 2.7, 3.5, LUP],
        [3.5, H + 2.7, H + 3.5, 2.3, LUP],
        [2.3, H + 3.5, H + 4, 1.6, LUP],
        [1.6, H + 4, H + 4.5, 1.55, LUP],
        [0.75, H + 4.5, H + 6.3, 0.75, CIEM],
        [1.45, H + 6.3, H + 6.6, 1.6, LUP],
        [1.6, H + 6.6, H + 7.2, 1.35, LUP],
        [1.35, H + 7.2, H + 7.8, 0.8, LUP],
        [0.8, H + 7.8, H + 8.3, 1.05, LUP],
        [1.05, H + 8.3, H + 8.9, 0.7, LUP],
        [0.45, H + 8.9, H + 9.9, 0.45, CIEM],
        [0.85, H + 9.9, H + 10.2, 0.95, LUP],
        [0.95, H + 10.2, H + 10.8, 0.7, LUP],
        [0.7, H + 10.8, H + 11.3, 0.25, LUP],
        [0.25, H + 11.3, H + 13, 0.05, LUP]
      ]);
      osm(p, 1.35, A).forEach(a => g.box(a[0], a[1], 0.2, 0.2, H + 4.5, H + 6.3, A, LUP, 7));
      osm(p, 0.75, A).forEach(a => g.box(a[0], a[1], 0.13, 0.13, H + 8.9, H + 9.9, A, LUP, 7));
      g.cone(p[0], p[1], 0.08, H + 12.9, H + 13.1, 8, ZLOTO, 0, 0.24);
      g.cone(p[0], p[1], 0.24, H + 13.1, H + 13.35, 8, ZLOTO, 0, 0.05);
      places.clock = { x: p[0], z: p[1], y: H - 4.15, V, r: r * 0.9239 + 0.2 };
    }
    /* portal z kartuszem, niskie schody z murkami, figura, lampy i kamienna tablica */
    {
      const f = polnoc,
        t = [-f[1], f[0]],
        y = kat(f),
        Q = (o, d) => [D.wx + t[0] * o + f[0] * d, D.wz + t[1] * o + f[1] * d],
        B = (o, d, sx, sz, a, b, c, s = 7) => {
          const q = Q(o, d);
          g.box(q[0], q[1], sx, sz, a, b, y, c, s, 0.4);
        };
      for (const [d, q] of [
        [2.2, 0.06],
        [1.8, 0.12],
        [1.4, 0.18]
      ])
        B(0, d / 2, 2.8, d, 0, q, KAM);
      brama(g, Q(0, 0.1), f, 1.55, 2.35);
      for (const s of [-1, 1]) {
        B(s * 1.45, 0.2, 0.42, 0.4, 0, 3.6, ROZ);
        B(s * 1.45, 0.24, 0.6, 0.5, 3.6, 3.85, KAM);
        B(s * 1.75, 1.3, 0.5, 2.6, 0, 0.95, ROZ, 12);
        B(s * 1.75, 1.3, 0.62, 2.7, 0.95, 1.1, KAM);
        for (const d of [0.6, 1.6, 2.4]) blok(Q(s * 1.75, d));
        lampa(g, Q(s * 2.2, 0), f, 3.1);
        flaga(g, Q(s * 3.6, 0), f, 7.9, s < 0 ? BIEL : CZER, CZER);
      }
      B(0, 0.22, 3.6, 0.5, 3.85, 4.1, KAM);
      kolo(g, Q(0, 0.34), f, 4.9, 0.85, KAM, 16);
      kolo(g, Q(0, 0.38), f, 4.9, 0.6, ROZ, 16);
      B(0, 0.42, 0.5, 0.06, 4.6, 5.2, CZER);
      B(0, 0.45, 0.24, 0.05, 4.72, 5.05, BIEL);
      B(-1.2, 0.3, 0.7, 0.3, 4.1, 4.7, KAM);
      B(1.2, 0.3, 0.7, 0.3, 4.1, 4.7, KAM);
      {
        const q = Q(-1.75, 2.3);
        g.box(q[0], q[1], 0.8, 0.8, 1.1, 1.9, y, SADZA, 7);
        g.cone(q[0], q[1], 0.34, 1.9, 3, 9, SADZA, 0, 0.19);
        g.cone(q[0], q[1], 0.26, 2.8, 3.15, 9, SADZA, 0, 0.12);
        g.cone(q[0], q[1], 0.13, 3.15, 3.42, 8, SADZA, 0, 0.1);
      }
      const q = R0(-6.7, NIS[2]);
      g.box(q[0] + f[0] * 0.08, q[1] + f[1] * 0.08, 1.15, 0.25, 1.7, 3.5, y, SADZA, 7);
      g.box(q[0] + f[0] * 0.1, q[1] + f[1] * 0.1, 1.4, 0.32, 3.5, 3.75, y, SADZA, 7);
      g.box(q[0] + f[0] * 0.1, q[1] + f[1] * 0.1, 0.75, 0.28, 1.25, 1.7, y, SADZA, 7);
      lampa(g, R0(NIS[0], -5.2), zach, 3.4);
    }
  }
}
/* wskazówki zegara na ratuszu: idą z czasem gry i spóźniają się trzy minuty, jak twierdzi pan Ignacy */
let wsk = null,
  ost = -1;
const m = new THREE.Matrix4(),
  X = new THREE.Vector3(),
  Y = new THREE.Vector3(),
  N = new THREE.Vector3();
export function zegar(scene, mat, Z, t) {
  if (!Z?.V) return;
  if (!wsk) {
    const g = new THREE.BoxGeometry(1, 1, 0.04).translate(0, 0.42, 0),
      n = g.attributes.position.count;
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.01), 3));
    wsk = new THREE.InstancedMesh(g, mat, 8 + TARCZE.length * 2);
    scene.add(wsk);
  }
  const mi = Math.floor(t + 1437) % 1440;
  if (mi === ost) return;
  ost = mi;
  [...Z.V.map(f => ({ x: Z.x + f[0] * Z.r, y: Z.y, z: Z.z + f[1] * Z.r, f, k: 1 })), ...TARCZE].forEach(({ x, y, z, f, k }, i) =>
    [
      [mi / 60, 12, 0.62 * k, 0.12 * k],
      [mi % 60, 60, 0.95 * k, 0.08 * k]
    ].forEach(([v, p, L, w], j) => {
      const a = (v / p) * 6.2832,
        s = Math.sin(a),
        c = Math.cos(a),
        tx = f[1],
        tz = -f[0];
      Y.set(tx * s, c, tz * s).multiplyScalar(L);
      X.set(tx * c, -s, tz * c).multiplyScalar(w);
      N.set(f[0], 0, f[1]);
      m.makeBasis(X, Y, N);
      m.setPosition(x + f[0] * j * 0.05, y, z + f[1] * j * 0.05);
      wsk.setMatrixAt(i * 2 + j, m);
    })
  );
  wsk.instanceMatrix.needsUpdate = true;
  wsk.computeBoundingSphere();
}
