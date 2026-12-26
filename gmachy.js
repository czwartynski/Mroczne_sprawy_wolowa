// Dworzec PKP z peronem i wieżą ciśnień oraz szpital, według zdjęć, w stanie na 1962 rok. Geometria trafia do paczek świata, jak w zabytki.js.
/* układ dworca: u wzdłuż budynku (na południe), v w stronę ulicy; tory po stronie malejącego v */
const E = [0.5044, 0.86347],
  N = [0.86347, -0.5044],
  D = (u, v) => [E[0] * u + N[0] * v, E[1] * u + N[1] * v];
export const DW = {
  gl: [60.5, 84, -642.4, -632.7],
  ry: [70.6, 80, -632.35],
  pol: [45, 60.5, -642, -633.3],
  pld: [84, 92.8, -642, -633.3],
  anx: [92.8, 95.2, -640.6, -634.6],
  gan: [76.2, 83.2, -646, -642.4],
  per: [40, 100, -663.3, -655.8],
  drzwi: 75.3
};
const uklad = (e, n) => ({ e, n, F: (u, v) => [e[0] * u + n[0] * v, e[1] * u + n[1] * v] }),
  BA = uklad([0.8805, -0.4741], [0.4741, 0.8805]),
  KM = uklad([0.99997, -0.00738], [0.00738, 0.99997]);
export const uklady = { dworzec: uklad([0.5044, 0.86347], [0.86347, -0.5044]), bank: BA, komenda: KM };
/* prawdziwe wejścia: bank od placu Sobieskiego, komenda pośrodku korpusu */
export function drzwiBanku() {
  const w = BA.F(354, 176.2),
    p = BA.F(352.3, 176.2);
  return { x: p[0], z: p[1], nx: -BA.e[0], nz: -BA.e[1], wx: w[0], wz: w[1], L: 7.6 };
}
export function drzwiKomendy() {
  const w = KM.F(124.83, -11),
    p = KM.F(124.83, -9.1);
  return { x: p[0], z: p[1], nx: KM.n[0], nz: KM.n[1], wx: w[0], wz: w[1], L: 27 };
}
/* tarcze zegarów na dworcu, wskazówki rysuje zabytki.js */
export const TARCZE = [];
/* lampy pod wiatą: łuny dokłada szyldy.js */
export const LAMPY = [];
export function obrysDworca(M) {
  const b = M.b.find(q => q[0] === 'dworzec'),
    g = DW.gl,
    l = DW.pol,
    r = DW.pld,
    a = DW.anx,
    y = DW.ry,
    p = DW.gan;
  if (!b) return;
  b[3] = [
    [l[0], l[3]],
    [l[1], l[3]],
    [g[0], g[3]],
    [y[0], g[3]],
    [y[0], y[2]],
    [y[1], y[2]],
    [y[1], g[3]],
    [g[1], g[3]],
    [r[0], r[3]],
    [r[1], r[3]],
    [r[1], a[3]],
    [a[1], a[3]],
    [a[1], a[2]],
    [r[1], a[2]],
    [r[1], r[2]],
    [g[1], r[2]],
    [g[1], g[2]],
    [p[1], g[2]],
    [p[1], p[2]],
    [p[0], p[2]],
    [p[0], g[2]],
    [g[0], g[2]],
    [l[1], l[2]],
    [l[0], l[2]]
  ].flatMap(q => D(...q));
  b[4] = [
    [l[0], p[2]],
    [a[1], p[2]],
    [a[1], y[2]],
    [l[0], y[2]]
  ].flatMap(q => D(...q));
  b[2] = 0;
  /* zamiast szopy między torami stoi otwarta wiata */ for (const q of M.b)
    if (q[0] === 'szopa' && Math.hypot(q[3][0] + 553.7, q[3][1] - 364.9) < 2) {
      q[3] = q[3].map(v => v - 6000);
      q[4] = q[4]?.map?.(v => v - 6000) || q[4];
    }
}
export function drzwiDworca() {
  const w = D(DW.drzwi, DW.ry[2]),
    p = D(DW.drzwi, DW.ry[2] + 2.75);
  return { x: p[0], z: p[1], nx: N[0], nz: N[1], wx: w[0], wz: w[1], L: 9.4 };
}

export function gmachy({ chunk, col, places, signs, blok, kat, mury, dach, listwa, naroze, kolo, osm, helm, lampa }) {
  const CEG = col('#5f3222'),
    CEG2 = col('#40221a'),
    COK = col('#33231f'),
    PAPA = col('#2a2625'),
    BIEL = col('#b9b19c'),
    BRAZ = col('#3a2114'),
    SZKLO = col('#0b0f14'),
    STAL = col('#3a4038'),
    DESKA = col('#6a533b'),
    DESKA2 = col('#4a3827'),
    BLACHA = col('#5d6163'),
    LUP = col('#23262b'),
    SPOD = col('#a88a66'),
    SPOD2 = col('#8a6f50'),
    BET = col('#6d6a62'),
    Z0 = [[0, 0, 0, 0]];
  let los = 1;
  const ran = () => (los = (los * 16807) % 2147483647) / 2147483647;
  /* płaszczyzna ściany: K(x, y, d) = x w prawo wzdłuż ściany, d od ściany */
  const pl = (p, f) => {
    const t = [-f[1], f[0]];
    return (x, y, d) => [p[0] + t[0] * x + f[0] * d, y, p[1] + t[1] * x + f[1] * d];
  };
  const luk = (w, h, r, n = 8) => {
    const R = ((w * w) / 4 + r * r) / (2 * r),
      A = Math.asin(Math.min(1, w / 2 / R)) * (r > w / 2 + 0.001 ? -1 : 1);
    return Array.from({ length: n + 1 }, (_, i) => {
      const a = -A + (2 * A * i) / n;
      return [Math.sin(a) * R, h + r - R + Math.cos(a) * R];
    });
  };
  /* okno albo drzwi pod łukiem: w, h do nasady łuku, r = strzałka; o.dr drzwi, o.sl ślepa wnęka */
  const okno = (g, p, f, y, w, h, r, o = {}) => {
    const K = pl(p, f),
      an = kat(f),
      F = [f[0], 0, f[1]],
      c = o.dr ? BRAZ : o.c || BIEL,
      tr = (sh, d, k, s, id = Z0) => {
        const b = sh.map(q => K(q[0], y + q[1], d));
        const w0 = -sh[0][0];
        g.poly([K(-w0, y, d), K(w0, y, d), b.at(-1), b[0]], F, k, id, s);
        for (let i = 1; i < b.length - 1; i++) g.poly([b[0], b[i], b[i + 1]], F, k, id, s);
      },
      B = (x, d, sx, sz, a, b, k, s = 7) => {
        const q = K(x, 0, d);
        g.box(q[0], q[2], sx, sz, y + a, y + b, an, k, s);
      };
    if (!o.bh) {
      const N8 = r > 0.4 ? 14 : 8,
        a = luk(w + 0.12, h, r + 0.06, N8),
        b = luk(w + 0.7, h, r + 0.35, N8),
        t = (q, d) => K(q[0], y + q[1], d);
      for (let i = 0; i < N8; i++) {
        const k = i % 2 ? CEG2 : CEG;
        g.poly([t(a[i], 0.07), t(a[i + 1], 0.07), t(b[i + 1], 0.07), t(b[i], 0.07)], F, k, Z0, 7);
        g.poly([t(b[i], 0), t(b[i + 1], 0), t(b[i + 1], 0.07), t(b[i], 0.07)], [0, 1, 0], CEG2, Z0, 7);
      }
    }
    if (o.sl) return tr(luk(w, h, r), 0.012, CEG2, 8, [[0, 9, 99, 0.3]]);
    tr(luk(w, h, r), 0.02, c, 7);
    if (!o.dr) B(0, 0.06, w + 0.24, 0.16, -0.14, 0, o.par || CEG2);
    const e = 0.075,
      q = ran(),
      id = [[q, ran(), 1, 0]],
      gl = luk(w - e * 2, h, r - e);
    if (o.dr) {
      /* skrzydła z listwami, nad nimi półkoliste szkło */ const s = gl.map(z => [z[0], z[1]]),
        b = s.map(z => K(z[0], y + z[1], 0.035));
      for (let i = 1; i < b.length - 1; i++) g.poly([b[0], b[i], b[i + 1]], F, SZKLO, id, 13);
      for (const s of [-1, 1]) {
        B(s * w * 0.24, 0.04, w * 0.4, 0.05, 0.06, h * 0.42, DESKA2);
        B(s * w * 0.24, 0.04, w * 0.4, 0.05, h * 0.47, h * 0.95, DESKA2);
      }
      B(0, 0.06, 0.05, 0.06, 0, h, BRAZ);
      B(0.12, 0.1, 0.05, 0.06, h * 0.43, h * 0.47, col('#8a7a4a'));
      B(0, 0.05, w, 0.08, h - 0.05, h + 0.05, BRAZ);
      return;
    }
    {
      const b = gl.map(z => K(z[0], y + z[1], 0.035)),
        W0 = w / 2 - e;
      g.poly([K(-W0, y + e, 0.035), K(W0, y + e, 0.035), b.at(-1), b[0]], F, SZKLO, id, 13);
      for (let i = 1; i < b.length - 1; i++) g.poly([b[0], b[i], b[i + 1]], F, SZKLO, id, 13);
    }
    B(0, 0.045, 0.07, 0.05, 0, h + r - 0.05, c);
    B(0, 0.045, w, 0.05, h - 0.04, h + 0.04, c);
    B(0, 0.04, w, 0.04, h * 0.5, h * 0.5 + 0.04, c);
  };
  /* prostokątne okno skrzynkowe z opaską */
  const okp = (g, p, f, y, w, h, o = {}) => {
    const K = pl(p, f),
      an = kat(f),
      F = [f[0], 0, f[1]],
      B = (x, d, sx, sz, a, b, k) => {
        const q = K(x, 0, d);
        g.box(q[0], q[2], sx, sz, y + a, y + b, an, k, 7);
      },
      op = o.op,
      ra = o.c || BIEL;
    if (op) {
      B(0, 0.02, w + 0.36, 0.08, -0.1, h + 0.18, op);
      B(0, 0.08, w + 0.5, 0.2, -0.2, -0.08, op);
      if (o.kl) B(0, 0.06, 0.2, 0.12, h + 0.02, h + 0.34, op);
    }
    const d = op ? 0.065 : 0.02;
    g.poly([K(-w / 2, y, d), K(w / 2, y, d), K(w / 2, y + h, d), K(-w / 2, y + h, d)], F, SZKLO, [[ran(), ran(), 1, 0]], 13);
    for (const s of [-1, 1]) B(s * (w / 2 - 0.03), d, 0.07, 0.05, 0, h, ra);
    for (const a of [0, h - 0.07, h * 0.64]) B(0, d, w, 0.05, a, a + 0.07, ra);
    for (let i = 1; i < (o.n || 2); i++) B(-w / 2 + (w * i) / (o.n || 2), d, 0.06, 0.05, 0, h, ra);
  };
  /* belka między dwoma punktami */
  const belka = (g, a, b, t, c) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = Math.hypot(...d),
      u = d.map(v => v / l),
      h = Math.hypot(u[0], u[2]),
      s = h > 0.01 ? [-u[2] / h, 0, u[0] / h] : [1, 0, 0],
      q = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]],
      P = (o, i, j) => [0, 1, 2].map(k => o[k] + (s[k] * i * t) / 2 + (q[k] * j * t) / 2);
    for (const [i, j, m, n, H] of [
      [1, 1, 1, -1, s],
      [-1, 1, -1, -1, s.map(v => -v)],
      [1, 1, -1, 1, q],
      [1, -1, -1, -1, q.map(v => -v)]
    ])
      g.poly([P(a, i, j), P(b, i, j), P(b, m, n), P(a, m, n)], H, c, Z0, 7);
  };
  /* trójkąt szczytu nad ścianą */
  const trojkat = (g, p, f, w, y, r, c, s, d = 0) => {
    const K = pl(p, f);
    g.poly(
      [K(-w / 2, y, d), K(w / 2, y, d), K(0, y + r, d)],
      [f[0], 0, f[1]],
      c,
      [
        [0, 9, 99, 0.4],
        [w, 9, 99, 0.4],
        [w / 2, 9, 99, 0.4]
      ],
      s
    );
  };
  const pas = (g, F, a, b, f, y0, y1, d, c, s = 8) => {
    const p = F(...a),
      q = F(...b),
      l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    g.box((p[0] + q[0]) / 2 + (f[0] * d) / 2, (p[1] + q[1]) / 2 + (f[1] * d) / 2, l, d, y0, y1, kat(f), c, s);
  };
  const komin = (g, p, y, h, an, w = 0.9) => {
    g.box(p[0], p[1], w, 0.7, y, y + h, an, CEG, 8);
    g.box(p[0], p[1], w + 0.22, 0.92, y + h - 0.42, y + h - 0.2, an, CEG2, 8);
    g.box(p[0], p[1], w + 0.36, 1.06, y + h - 0.2, y + h, an, CEG, 8);
    g.box(p[0], p[1], w * 0.6, 0.36, y + h, y + h + 0.03, an, SZKLO, 7);
  };
  const rura = (g, p, f, y0, y1) => {
    const x = p[0] + f[0] * 0.12,
      z = p[1] + f[1] * 0.12;
    g.cone(x, z, 0.06, y0, y1, 6, BLACHA, 0, 0.06, 7);
    for (let y = y0 + 1; y < y1; y += 2.2) g.box(x, z, 0.2, 0.16, y, y + 0.05, kat(f), LUP, 7);
  };

  /* dach z podbitką i deską wiatrową na szczytach; ka, kb = 0 znaczy szczyt */
  const dachp = (g, a, b, w, y, r, c, ka = 0, kb = 0) => {
    dach(g, a, b, w, y, r, c, ka, kb);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
      n = [-u[1], u[0]],
      h = w / 2 + 0.55,
      P = (t, q, v) => [a[0] + u[0] * t + n[0] * q, v, a[1] + u[1] * t + n[1] * q];
    for (const s of [-1, 1]) {
      g.poly(
        [P(ka ? -0.55 : 0, h * s, y - 0.2), P(kb ? L + 0.55 : L, h * s, y - 0.2), P(L - kb, 0, y + r - 0.1), P(ka, 0, y + r - 0.1)],
        [0, -1, 0],
        DESKA2,
        Z0,
        15
      );
      if (!ka) belka(g, P(0, h * s, y - 0.13), P(0, 0, y + r - 0.02), 0.2, DESKA2);
      if (!kb) belka(g, P(L, h * s, y - 0.13), P(L, 0, y + r - 0.02), 0.2, DESKA2);
    }
  };

  /* ---------- dworzec ---------- */
  const S = places.dworzec;
  if (S?.door) {
    const g = chunk(S.cx, S.cz),
      n = N,
      t = [-N[0], -N[1]],
      pd = E,
      pn = [-E[0], -E[1]],
      an = kat(n),
      PR = ([a, b, c, d]) => [D(a, c), D(b, c), D(b, d), D(a, d)],
      H = 8.9,
      h = 4.95,
      U = (u, f) => D(u, f === n ? 0 : 0);
    const { gl: G0, ry, pol, pld, anx, gan } = DW;
    /* bryła: cegła, ciemny cokół, cienkie pasy, gzyms i arkadowy fryz pod okapem */
    const bryla = (R, y1, pasy, cok = 0.95) => {
      const L = PR(R);
      mury(g, L, 0, y1, CEG, 8, 0.25);
      listwa(g, L, 0, cok, 0.16, COK, 8);
      listwa(g, L, cok, cok + 0.1, 0.24, CEG2, 8);
      for (const y of pasy) listwa(g, L, y, y + 0.09, 0.05, CEG2, 7);
    };
    const fryz = (R, y, boki = [0, 1, 2, 3]) => {
      const L = PR(R),
        F = [t, pd, n, pn];
      for (const i of boki) {
        const a = L[i],
          b = L[(i + 1) % 4],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
          f = F[i],
          k = Math.round(l / 0.62),
          m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        g.box(m[0] + f[0] * 0.08, m[1] + f[1] * 0.08, l + 0.1, 0.18, y - 0.22, y, kat(f), CEG, 8);
        for (let j = 0; j < k; j++) {
          const s = ((j + 0.5) * l) / k;
          g.box(a[0] + u[0] * s + f[0] * 0.06, a[1] + u[1] * s + f[1] * 0.06, 0.2, 0.13, y - 0.52, y - 0.22, kat(f), j % 2 ? CEG : CEG2, 7);
        }
      }
    };
    bryla(G0, H, [2.2, 3.3, 5.9, 7.1]);
    bryla(pol, h, [2.2, 3.3]);
    bryla(pld, h, [2.2, 3.3]);
    bryla(anx, 3.3, [2.2]);
    bryla(gan, 4.3, [2.2, 3.3], 0.6);
    listwa(g, PR(G0), 4.86, 5.12, 0.2, CEG2, 8);
    listwa(g, PR(G0), 5.12, 5.22, 0.3, CEG, 8);
    fryz(G0, H - 0.02);
    fryz(pol, h - 0.02, [0, 2, 3]);
    fryz(pld, h - 0.02, [0, 1, 2]);
    /* ryzalit z niskim szczytem po obu stronach */
    for (const [v, f] of [
      [ry[2], n],
      [-642.7, t]
    ]) {
      const s = f === n ? 1 : -1,
        R = f === n ? [ry[0], ry[1], G0[3] - 0.5, v] : [ry[0], ry[1], v, G0[2] + 0.5],
        c = (ry[0] + ry[1]) / 2,
        y = H + 0.35;
      bryla(R, y, [2.2, 3.3, 5.9, 7.1]);
      listwa(g, PR(R), 4.86, 5.12, 0.2, CEG2, 8);
      listwa(g, PR(R), 5.12, 5.22, 0.3, CEG, 8);
      fryz(R, y - 0.02, [f === n ? 2 : 0]);
      trojkat(g, D(c, v), f, 9.4, y, 1.95, CEG, 8, 0.01);
      dachp(g, D(c, v + s * 0.55), D(c, v - s * 5), 9.4, y, 1.95, PAPA);
      const p = D(c, v);
      kolo(g, [p[0] + f[0] * 0.05, p[1] + f[1] * 0.05], f, y + 0.42, 0.72, CEG2, 20);
      kolo(g, [p[0] + f[0] * 0.1, p[1] + f[1] * 0.1], f, y + 0.42, 0.6, BIEL, 20);
      const K = pl(p, f);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.2832,
          q = K(Math.sin(a) * 0.5, 0, 0.12);
        g.box(q[0], q[2], 0.05, 0.02, y + 0.42 + Math.cos(a) * 0.5 - 0.05, y + 0.42 + Math.cos(a) * 0.5 + 0.05, an, LUP, 7);
      }
      TARCZE.push({ x: p[0] + f[0] * 0.15, z: p[1] + f[1] * 0.15, y: y + 0.42, f, k: 0.5 });
    }
    /* dachy z papy, szczyty z cegły */
    const vg = (R, ov = 0) => (R[2] + R[3]) / 2,
      poziomy = (R, y, r, l, p) => {
        const w = R[3] - R[2];
        dachp(g, D(R[0] - l, vg(R)), D(R[1] + p, vg(R)), w, y, r, PAPA);
        if (l) trojkat(g, D(R[0], vg(R)), pn, w, y - 0.05, (r * w) / (w + 1.1) + 0.05, CEG, 8, 0.01);
        if (p) trojkat(g, D(R[1], vg(R)), pd, w, y - 0.05, (r * w) / (w + 1.1) + 0.05, CEG, 8, 0.01);
      };
    poziomy(G0, H, 2.35, 0.6, 0.6);
    poziomy(pol, h, 1.75, 0.6, 0);
    poziomy(pld, h, 1.75, 0, 0.6);
    {
      const c = (gan[0] + gan[1]) / 2;
      trojkat(g, D(c, gan[2]), t, 7, 4.25, 1.25, CEG, 8, 0.01);
      dachp(g, D(c, gan[2] - 0.5), D(c, gan[3]), 7, 4.3, 1.5, PAPA);
      pas(g, D, [gan[0], gan[2]], [gan[1], gan[2]], t, 4, 4.24, 0.12, CEG2);
    }
    {
      const a = D(anx[0], anx[3] + 0.35),
        b = D(anx[0], anx[2] - 0.35),
        c = D(anx[1] + 0.4, anx[2] - 0.35),
        d = D(anx[1] + 0.4, anx[3] + 0.35);
      g.poly(
        [
          [a[0], 4, a[1]],
          [b[0], 4, b[1]],
          [c[0], 3.3, c[1]],
          [d[0], 3.3, d[1]]
        ],
        [E[0], 2, E[1]],
        PAPA,
        Z0,
        9
      );
    }
    /* okna: od ulicy */
    const OS = [62.3, 65.6, 69, 72.2, 75.3, 78.4, 82],
      vf = u => (u > ry[0] && u < ry[1] ? ry[2] : G0[3]),
      vb = u => (u > ry[0] && u < ry[1] ? -642.7 : G0[2]);
    for (const u of OS) {
      const p = D(u, vf(u));
      if (u !== DW.drzwi) {
        okno(g, p, n, 1.6, 1.4, 1.75, 0.7);
        const q = pl(p, n)(0, 0, 0.09);
        g.box(q[0], q[2], 0.8, 0.03, 0.3, 0.72, an, SZKLO, 7);
      }
      okno(g, p, n, 5.85, 1.12, 1.75, 0.2);
      okno(g, D(u, vb(u)), t, 5.85, 1.12, 1.75, 0.2);
    }
    for (const u of [47.7, 51, 54.3, 57.6, 86.6, 90.1]) {
      const p = D(u, pol[3]);
      okno(g, p, n, 1.6, 1.3, 1.45, 0.65);
      const q = pl(p, n)(0, 0, 0.09);
      g.box(q[0], q[2], 0.8, 0.03, 0.3, 0.72, an, SZKLO, 7);
    }
    okno(g, D(94, anx[3]), n, 0.3, 0.95, 2, 0.16, { dr: 1 });
    pas(g, D, [93.4, anx[3]], [94.6, anx[3]], n, 0, 0.16, 0.8, BET, 7);
    pas(g, D, [93.4, anx[3]], [94.6, anx[3]], n, 0.16, 0.3, 0.45, BET, 7);
    for (const v of [-639.6, -637.65, -635.7]) okno(g, D(pol[0], v), pn, 1.6, 1.05, 1.35, 0.52);
    {
      const p = D(G0[0], -637.5),
        q = D(G0[1], -637.5);
      for (const [m, f] of [
        [p, pn],
        [q, pd]
      ])
        for (const x of [-2.1, 0, 2.1]) {
          const k = pl(m, f)(x, 0, 0);
          okno(g, [k[0], k[2]], f, 7.3, 0.5, 0.62, 0.25, { sl: 1 });
        }
    }
    /* od peronu: drzwi do poczekalni i na posterunek, ganek z dwoma oknami, ślepe łuki po bokach */
    for (const [u, dr] of [
      [62.3, 0],
      [65.6, 1],
      [69, 0],
      [72.6, 1]
    ])
      okno(g, D(u, vb(u)), t, dr ? 0.12 : 1.5, 1.4, dr ? 2.9 : 1.85, 0.7, { dr });
    for (const u of [77.9, 81.5]) okno(g, D(u, gan[2]), t, 1.2, 1.5, 1.45, 0.75);
    for (const [u, f] of [
      [gan[0], pn],
      [gan[1], pd]
    ])
      okno(g, D(u, -644.2), f, 0.75, 1.7, 1.75, 0.85, { sl: 1 });
    for (const [u, dr] of [
      [47.6, 0],
      [50.6, 0],
      [53.6, 1],
      [56.6, 0],
      [86, 0],
      [88.6, 0],
      [91.2, 0]
    ])
      okno(g, D(u, pol[2]), t, dr ? 0.12 : 1.5, 1.35, dr ? 2.6 : 1.5, 0.67, { dr });
    /* schody do głównych drzwi, murki z czapami, latarnia */
    {
      const w = DW.drzwi,
        V = ry[2];
      for (let i = 0; i < 6; i++) pas(g, D, [w - 1.35, V], [w + 1.35, V], n, i * 0.16, (i + 1) * 0.16, 2.2 - i * 0.3, i % 2 ? BET : col('#777368'), 7);
      okno(g, D(w, V), n, 0.96, 1.7, 2.3, 0.85, { dr: 1 });
      for (const s of [-1, 1]) {
        const a = w + s * 1.6;
        pas(g, D, [a - 0.22, V], [a + 0.22, V], n, 0, 1.25, 2.1, CEG, 8);
        pas(g, D, [a - 0.29, V], [a + 0.29, V], n, 1.25, 1.36, 2.2, BET, 7);
        const p = D(a, V + 2);
        g.cone(p[0], p[1], 0.035, 1.36, 2.2, 6, LUP, 0, 0.035, 7);
        const q = D(a, V + 0.1);
        belka(g, [q[0], 2.2, q[1]], [p[0], 2.2, p[1]], 0.05, LUP);
        for (const d of [0.4, 1.2, 1.9]) blok(D(a, V + d));
      }
      for (const u of [-0.9, 0, 0.9]) for (const d of [0.5, 1.3]) blok(D(w + u, V + d));
    }
    for (const [u, v, f, y] of [
      [67.3, G0[3], n, H],
      [60.9, G0[3], n, H],
      [83.6, G0[3], n, H],
      [45.4, pol[3], n, h],
      [92.4, pld[3], n, h],
      [83.6, G0[2], t, H],
      [70.2, G0[2], t, H],
      [60.9, G0[2], t, H],
      [45.4, pol[2], t, h],
      [84.4, pld[2], t, h]
    ])
      rura(g, D(u, v), f, 0.1, y);
    for (const [u, v, y, k] of [
      [63.4, -637, H + 1.4, 2.1],
      [68.8, -638.6, H + 1.2, 2.2],
      [81.6, -637, H + 1.4, 2.1],
      [51.2, -638.2, h + 1, 2.2],
      [57.6, -637, h + 1, 2.4],
      [88.4, -638, h + 1, 2.2]
    ])
      komin(g, D(u, v), y, k, an);

    /* ---------- peron wyspowy z wiatą ---------- */
    const P = DW.per,
      vs = (P[2] + P[3]) / 2;
    {
      const L = PR(P),
        p = D((P[0] + P[1]) / 2, vs);
      g.box(p[0], p[1], P[1] - P[0], P[3] - P[2], 0, 0.05, an, BET, 7);
      for (const v of [P[2], P[3]]) {
        const q = D((P[0] + P[1]) / 2, v);
        g.box(q[0], q[1], P[1] - P[0], 0.5, 0, 0.12, an, col('#807c70'), 7);
        const s = D((P[0] + P[1]) / 2, v + (v < vs ? 0.9 : -0.9));
        g.box(s[0], s[1], P[1] - P[0], 0.14, 0.03, 0.056, an, col('#a39c86'), 7);
      }
    }
    const a0 = 42,
      a1 = 92,
      W = 3.6,
      yl = 3.75,
      yh = 4.45,
      X = (u, o, y) => {
        const p = D(u, vs + o);
        return [p[0], y, p[1]];
      };
    for (let u = a0 + 3, i = 0; u < a1; u += 7.35, i++) {
      const p = D(u, vs);
      g.box(p[0], p[1], 0.26, 0.26, 0, 3.3, an, STAL, 7);
      for (const s of [-1, 1]) {
        g.box(p[0] + N[0] * 0.15 * s, p[1] + N[1] * 0.15 * s, 0.32, 0.05, 0, 3.4, an, STAL, 7);
        belka(g, X(u, 0, 2.5), X(u, s * 2.5, 4.06), 0.16, STAL);
        belka(g, X(u, 0, 3.55), X(u, s * W, yh - 0.12), 0.18, STAL);
        for (let y = 0.4; y < 3.2; y += 0.4) {
          const q = D(u, vs + s * 0.185);
          g.box(q[0], q[1], 0.06, 0.05, y, y + 0.06, an, LUP, 7);
        }
      }
      g.box(p[0], p[1], 0.5, 0.5, 0, 0.35, an, BET, 7);
      blok(p);
      if (i % 2) {
        /* ławka */ for (const s of [-1, 1]) {
          const q = D(u + 1.7, vs + s * 0.3);
          g.box(q[0], q[1], 1.9, 0.42, 0.44, 0.5, an, DESKA, 7);
        }
        const q = D(u + 1.7, vs);
        g.box(q[0], q[1], 1.9, 0.06, 0.5, 1, an, DESKA, 7);
        for (const s of [-0.8, 0.8]) {
          const e = D(u + 1.7 + s, vs);
          g.box(e[0], e[1], 0.08, 0.8, 0, 0.44, an, LUP, 7);
        }
        blok(q);
      } else {
        /* lampa pod dachem */ const q = D(u + 3.6, vs);
        g.cone(q[0], q[1], 0.02, 3.2, yl, 5, LUP, 0, 0.02, 7);
        g.cone(q[0], q[1], 0.3, 3.05, 3.25, 10, LUP, 0, 0.08, 7);
        g.cone(q[0], q[1], 0.13, 2.94, 3.06, 8, SZKLO, 0, 0.13, 14);
        LAMPY.push([q[0], q[1]]);
      }
    }
    for (const s of [-1, 1]) {
      for (let u = a0, i = 0; u < a1 - 0.1; u += 2.5, i++) {
        const c = (i * 7) % 5 < 2 ? SPOD2 : SPOD;
        g.poly([X(u, 0, yl - 0.06), X(u + 2.5, 0, yl - 0.06), X(u + 2.5, s * W, yh - 0.06), X(u, s * W, yh - 0.06)], [0, -1, 0], c, Z0, 15);
      }
      g.poly(
        [X(a0 - 0.2, 0, yl + 0.06), X(a1 + 0.2, 0, yl + 0.06), X(a1 + 0.2, s * (W + 0.15), yh + 0.08), X(a0 - 0.2, s * (W + 0.15), yh + 0.08)],
        [0, 1, 0],
        PAPA,
        Z0,
        7
      );
      for (const o of [0.9, 1.8, 2.7]) {
        const y = yl + ((yh - yl) * o) / W - 0.12;
        belka(g, X(a0, s * o, y), X(a1, s * o, y), 0.11, DESKA2);
      }
      const q = D((a0 + a1) / 2, vs + s * (W + 0.1));
      g.box(q[0], q[1], a1 - a0 + 0.4, 0.06, yh - 0.2, yh + 0.1, an, DESKA2, 7);
      for (const u of [a0 - 0.1, a1 + 0.1]) belka(g, X(u, 0, yl), X(u, s * W, yh), 0.2, DESKA2);
    }
    /* tablice z nazwą stacji: biała skrzynka na dwóch prętach, w poprzek peronu i na skraju wiaty */
    const tab = (u, o, f, w = 2.6) => {
      const p = D(u, vs + o),
        hh = w * 0.1875,
        y = 3.02,
        a = kat(f);
      g.box(p[0], p[1], w + 0.1, 0.24, y - hh / 2 - 0.06, y + hh / 2 + 0.06, a, LUP, 7);
      const K = pl(p, f);
      for (const s of [-0.8, 0.8]) {
        const q = K(s, 0, 0);
        g.box(q[0], q[2], 0.04, 0.04, y + hh / 2, 4.2, a, LUP, 7);
      }
      for (const s of [1, -1])
        signs.push({ t: 'WOŁÓW', d: { wx: p[0], wz: p[1], nx: f[0] * s, nz: f[1] * s, x: p[0], z: p[1] }, y, c: '#17150f', w, bg: '#c4bda6', neon: 0 });
    };
    {
      const p = D(DW.drzwi, ry[2] + 0.3);
      g.box(p[0], p[1], 2.9, 0.12, 4.6, 5.16, an, DESKA2, 7);
      signs.push({
        t: 'WOŁÓW',
        d: { wx: p[0] - N[0] * 0.06, wz: p[1] - N[1] * 0.06, nx: N[0], nz: N[1], x: p[0], z: p[1] },
        y: 4.88,
        c: '#17150f',
        w: 2.7,
        bg: '#c4bda6',
        neon: 0
      });
    }
    tab(50.5, 0, pd);
    tab(80, 0, pd);
    tab(66, 2.9, n, 3);
    tab(66, -2.9, n, 3);
    {
      signs.push({
        t: 'POCZEKALNIA',
        d: { wx: D(72.6, -642.7)[0], wz: D(72.6, -642.7)[1], nx: t[0], nz: t[1] },
        y: 4.62,
        c: '#17150f',
        w: 1.9,
        bg: '#c4bda6',
        neon: 0
      });
    }
    /* wózek bagażowy i skrzynie */ {
      const p = D(58, vs + 1.6);
      g.box(p[0], p[1], 1.9, 0.9, 0.5, 0.58, an, DESKA, 7);
      for (const s of [-0.7, 0.7])
        for (const d of [-0.42, 0.42]) {
          const q = D(58 + s, vs + 1.6 + d);
          g.cone(q[0], q[1], 0.2, 0.1, 0.5, 8, LUP, 0, 0.2, 7);
        }
      g.box(p[0], p[1], 0.8, 0.6, 0.58, 1.1, an + 0.2, DESKA2, 7);
      const q = D(58.7, vs + 1.7);
      g.box(q[0], q[1], 0.5, 0.4, 0.58, 0.95, an - 0.3, BRAZ, 7);
      blok(p);
    }
  }

  /* ---------- wieża ciśnień ---------- */
  const T = places.wieza;
  if (T) {
    const p = [-555.2, 309.2],
      g = chunk(...p),
      A = 0.2,
      a = osm(p, 3.5, A),
      b = osm(p, 3.1, A),
      c = osm(p, 4.5, A),
      f8 = L =>
        L.map((q, i) => {
          const r = L[(i + 1) % 8],
            m = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2],
            l = Math.hypot(m[0] - p[0], m[1] - p[1]);
          return [m, [(m[0] - p[0]) / l, (m[1] - p[1]) / l]];
        }),
      TY = col('#8d8570');
    mury(g, a, 0, 5, CEG, 8, 0.2);
    listwa(g, a, 0, 0.9, 0.16, COK, 8);
    listwa(g, a, 5, 5.3, 0.3, CEG2, 8);
    mury(g, b, 5, 16, CEG, 8, 0.4);
    for (const y of [7.5, 10, 12.5]) listwa(g, b, y, y + 0.12, 0.06, CEG2, 7);
    listwa(g, b, 15.3, 15.7, 0.4, CEG2, 8);
    g.cone(p[0], p[1], 3.15, 15.7, 17, 8, CEG2, A, 4.5, 8);
    mury(g, c, 17, 22.6, TY, 12, 0.3);
    listwa(g, c, 17, 17.3, 0.24, DESKA2);
    listwa(g, c, 22.2, 22.6, 0.3, DESKA2);
    for (const q of c) g.box(q[0], q[1], 0.26, 0.26, 17, 22.6, A, DESKA2, 7);
    helm(g, p, A, [
      [5.1, 22.5, 22.7, 5.1, LUP],
      [5.1, 22.7, 25.4, 1.5, LUP],
      [1.2, 25.4, 26.9, 1.2, DESKA2],
      [1.65, 26.9, 27.1, 1.65, LUP],
      [1.65, 27.1, 28.5, 0.1, LUP],
      [0.05, 28.4, 30, 0.03, LUP]
    ]);
    f8(a).forEach(([m, f], i) => (i === 0 ? okno(g, m, f, 0.1, 1.1, 2, 0.5, { dr: 1 }) : i % 2 ? 0 : okno(g, m, f, 1.6, 0.9, 1.4, 0.45)));
    f8(b).forEach(([m, f], i) => {
      if (i % 2 === 0) for (const y of [8.2, 13]) okno(g, m, f, y, 0.7, 1.1, 0.3);
    });
    f8(c).forEach(([m, f], i) => {
      if (i % 2) okp(g, m, f, 19, 0.8, 1.2);
    });
  }

  /* ---------- szpital: u wzdłuż frontu na wschód, v w stronę wejścia ---------- */
  const Q = places.szpital;
  if (Q?.door) {
    const g = chunk(Q.cx, Q.cz),
      e = [0.9775, 0.2109],
      n = [-0.2109, 0.9775],
      ty = [0.2109, -0.9775],
      w = [-0.9775, -0.2109],
      F = (u, v) => [e[0] * u + n[0] * v, e[1] * u + n[1] * v],
      an = kat(n),
      TYNK = col('#8a7f6c'),
      OP = col('#a89e86'),
      KAM = col('#6d675a'),
      DA = col('#6b3021'),
      DA2 = col('#5c291d'),
      PR = ([a, b, c, d]) => [F(a, c), F(b, c), F(b, d), F(a, d)],
      H = 9.3,
      FF = [ty, e, n, w];
    const SW = [-201.4, -181.9, -378.5, -363.8],
      SB = [-181.9, -151.7, -379.1, -363.6],
      RL = [-181.9, -173.4, -366, -361.85],
      RP = [-160.2, -151.7, -366, -361.85],
      TYL = [-187.5, -180.7, -387.2, -378],
      y0 = 1.25;
    const bryla = (R, nar = []) => {
      const L = PR(R);
      mury(g, L, 0, H, TYNK, 12, 0.3);
      listwa(g, L, 0, y0, 0.14, KAM, 12);
      listwa(g, L, y0, y0 + 0.12, 0.24, OP);
      listwa(g, L, 5.05, 5.27, 0.16, OP);
      listwa(g, L, H - 0.5, H - 0.28, 0.2, OP);
      listwa(g, L, H - 0.28, H, 0.5, OP);
      for (const i of nar) {
        const p = L[i],
          q = L[(i + 1) % 4],
          r = L[(i + 3) % 4],
          k = (a, b) => {
            const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
            return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
          };
        naroze(g, p, k(p, q), k(p, r), y0 + 0.14, H - 0.5, OP);
      }
    };
    bryla(SW, [0, 3]);
    bryla(SB, [0, 1]);
    bryla(TYL, [0, 1]);
    bryla(RL, [2, 3]);
    bryla(RP, [2, 3]);
    const osie = (R, i, L, o = {}) => {
      const v = i ? R[3] : R[2],
        f = i ? n : ty;
      for (const u of L) {
        const p = F(u, v);
        if (!o.bez?.includes(u)) {
          okp(g, p, f, 1.95, 1.25, 2.35, { op: OP, kl: o.kl });
          okp(g, F(u, v + (i ? 0.075 : -0.075)), f, 0.3, 1, 0.65);
        }
        okp(g, p, f, 6.1, 1.2, 2.25, { op: OP, kl: o.kl });
      }
    };
    osie(SW, 1, [-199.4, -196.5, -193.6, -190.7, -187.8, -184.6], { bez: [-190.7] });
    osie(RL, 1, [-179.6, -175.7], { kl: 1 });
    osie(RP, 1, [-157.9, -154], { kl: 1 });
    osie(SW, 0, [-199.2, -195.8, -192.4, -189.2]);
    osie(SB, 0, [-178.6, -175, -171.4, -167.8, -164.2, -160.6, -157, -153.6]);
    osie(TYL, 0, [-185.8, -182.4]);
    for (const [u, f, V] of [
      [SW[0], w, [-376, -372.8, -369.5, -366.3]],
      [SB[1], e, [-376.6, -373, -369.4]],
      [RP[1], e, [-364]],
      [TYL[0], w, [-383.4]],
      [TYL[1], e, [-383.4]]
    ])
      for (const v of V) {
        const p = F(u, v);
        okp(g, p, f, 1.95, 1.2, 2.35, { op: OP });
        okp(g, p, f, 6.1, 1.2, 2.25, { op: OP });
      }
    /* weranda między ryzalitami: na dole szerokie przeszklenia, na górze balkon z tralkami i drewnianymi słupami */
    {
      const a = RL[1],
        b = RP[0],
        V = -362.1,
        c = (a + b) / 2,
        l = b - a,
        p = F(c, V - 0.9);
      g.box(p[0], p[1], l, 1.8, 0, 5.3, an, TYNK, 12);
      pas(g, F, [a, V], [b, V], n, 0, y0, 0.08, KAM, 12);
      pas(g, F, [a, V], [b, V], n, y0, y0 + 0.12, 0.14, OP, 7);
      pas(g, F, [a, V], [b, V], n, 5.05, 5.36, 0.2, OP, 7);
      for (let i = 0; i < 5; i++) {
        const u = a + (l * (i + 0.5)) / 5;
        okp(g, F(u, V), n, 1.75, 2.15, 2.75, { op: OP, n: 4 });
        okp(g, F(u, V + 0.08), n, 0.3, 1.05, 0.65);
        okp(g, F(u, SB[3]), n, 5.6, 1.15, 2.6, { op: OP });
      }
      pas(g, F, [a, V - 0.12], [b, V - 0.12], n, 6.25, 6.4, 0.22, OP, 7);
      for (let u = a + 0.2; u < b; u += 0.33) {
        const q = F(u, V);
        g.cone(q[0], q[1], 0.055, 5.36, 5.8, 5, OP, 0, 0.1, 7);
        g.cone(q[0], q[1], 0.1, 5.8, 6.25, 5, OP, 0, 0.05, 7);
      }
      for (let i = 0; i <= 5; i++) {
        const u = a + 0.12 + ((l - 0.24) * i) / 5,
          q = F(u, V);
        g.box(q[0], q[1], 0.26, 0.26, 5.36, 6.5, an, OP, 7);
        g.box(q[0], q[1], 0.16, 0.16, 6.4, 8.7, an, DESKA2, 7);
        for (const s of [-1, 1])
          if (i + s >= 0 && i + s <= 5) {
            const r = F(u + s * 0.6, V);
            belka(g, [q[0], 7.95, q[1]], [r[0], 8.6, r[1]], 0.1, DESKA2);
          }
      }
      pas(g, F, [a, V - 0.1], [b, V - 0.1], n, 8.6, 8.8, 0.2, DESKA2, 7);
      {
        const A = F(a, V + 0.6),
          B = F(b, V + 0.6),
          C = F(b, SB[3]),
          G1 = F(a, SB[3]);
        g.poly(
          [
            [A[0], 8.75, A[1]],
            [B[0], 8.75, B[1]],
            [C[0], 9.5, C[1]],
            [G1[0], 9.5, G1[1]]
          ],
          [n[0], 2, n[1]],
          LUP,
          Z0,
          7
        );
        g.poly(
          [
            [A[0], 8.7, A[1]],
            [B[0], 8.7, B[1]],
            [C[0], 9.4, C[1]],
            [G1[0], 9.4, G1[1]]
          ],
          [0, -1, 0],
          DESKA2,
          Z0,
          7
        );
      }
    }
    /* dachy */
    const vB = (SB[2] + SB[3]) / 2,
      vW = (SW[2] + SW[3]) / 2;
    dach(g, F(SW[0], vW), F(SW[1] + 5, vW), 14.7, H, 6.2, DA, 6.5, 0);
    dach(g, F(SB[0], vB), F(SB[1], vB), 15.5, H, 8, DA2, 6, 6);
    for (const R of [RL, RP]) dach(g, F((R[0] + R[1]) / 2, R[3]), F((R[0] + R[1]) / 2, vB), 8.5, H, 6, DA, 4, 0);
    dach(g, F(-184.1, TYL[2]), F(-184.1, vB), 6.8, H, 4.6, DA2, 3, 0);
    /* lukarny z daszkiem namiotowym */
    const lukarna = (u, v, f, y, W, h, d) => {
      const p = F(u, v),
        K = pl(p, f);
      g.box(p[0] - (f[0] * d) / 2, p[1] - (f[1] * d) / 2, W, d, y - 0.8, y + h, kat(f), OP, 12);
      okp(g, p, f, y + 0.25, W * 0.52, h - 0.55);
      const o = W / 2 + 0.25,
        a = K(-o, y + h, 0.3),
        b = K(o, y + h, 0.3),
        t = K(0, y + h + W * 0.5, -W * 0.6),
        c = K(o, y + h, -d),
        e_ = K(-o, y + h, -d),
        r = K(0, y + h + W * 0.5, -d);
      g.poly(
        [a, b, t],
        [f[0], 1, f[1]],
        DA2,
        [
          [0, 0, 0, 0],
          [W, 0, 0, 0],
          [W / 2, 1, 0, 0]
        ],
        9
      );
      const s = [-f[1], f[0]];
      g.poly(
        [b, c, r, t],
        [s[0], 1, s[1]],
        DA2,
        [
          [0, 0, 0, 0],
          [d, 0, 0, 0],
          [d, 1, 0, 0],
          [1, 1, 0, 0]
        ],
        9
      );
      g.poly(
        [a, e_, r, t],
        [-s[0], 1, -s[1]],
        DA2,
        [
          [0, 0, 0, 0],
          [d, 0, 0, 0],
          [d, 1, 0, 0],
          [1, 1, 0, 0]
        ],
        9
      );
    };
    for (const R of [RL, RP]) lukarna((R[0] + R[1]) / 2, R[3] - 1, n, H + 1.2, 2, 2.4, 3.2);
    for (const u of [-196.6, -192.4, -188]) {
      lukarna(u, SW[3] - 0.9, n, H + 1, 1.35, 1.6, 2.6);
      lukarna(u, SW[2] + 0.9, ty, H + 1, 1.35, 1.6, 2.6);
    }
    for (const u of [-172.4, -161.2]) lukarna(u, SB[3] - 1, n, H + 1.2, 1.1, 1.3, 2.2);
    for (const u of [-173, -166.7, -160.4]) lukarna(u, SB[2] + 1, ty, H + 1.2, 1.3, 1.6, 2.6);
    /* środkowy szczyt, za nim sygnaturka */
    {
      const c = (RL[1] + RP[0]) / 2,
        V = SB[3] + 0.25,
        W = 9,
        p = F(c, V),
        y1 = 12.7,
        r = 5.1,
        K = pl(p, n),
        q = F(c, V - 3);
      g.box(q[0], q[1], W, 6, H - 0.3, y1, an, TYNK, 12);
      trojkat(g, p, n, W, y1, r, TYNK, 12, 0.01);
      dach(g, F(c, V + 0.1), F(c, vB), W - 0.9, y1, r, DA);
      for (const s of [-1, 1]) {
        belka(g, K(s * (W / 2 + 0.3), y1 + 0.02, 0.12), K(0, y1 + r + 0.28, 0.12), 0.38, OP);
        const m = K(s * (W / 2 - 0.3), 0, 0.05);
        g.box(m[0], m[2], 0.6, 0.2, H, y1, an, OP, 7);
        const j = K(s * 1.42, 0, 0.05);
        g.box(j[0], j[2], 0.34, 0.16, H, y1, an, OP, 7);
      }
      pas(g, F, [c - W / 2 - 0.2, V], [c + W / 2 + 0.2, V], n, y1 - 0.12, y1 + 0.14, 0.3, OP, 7);
      pas(g, F, [c - W / 2, V], [c + W / 2, V], n, 10.1, 10.25, 0.16, OP, 7);
      for (const x of [-3.35, -2.25, -0.6, 0.6, 2.25, 3.35]) {
        const m = K(x, 0, 0.02);
        okp(g, [m[0], m[2]], n, 10.45, 0.85, 1.85);
      }
      for (const x of [-1.45, 0, 1.45]) {
        const m = K(x, 0, 0.02);
        okp(g, [m[0], m[2]], n, 13.5, 0.75, 1.35, { op: OP });
      }
      const z = F(c - 1.2, vB + 2.2),
        A = an + 0.39;
      g.box(z[0], z[1], 2.6, 2.6, 15.4, 17.7, an, LUP, 7);
      for (const o of osm(z, 1.1, A)) g.box(o[0], o[1], 0.2, 0.2, 17.7, 19.5, an, DESKA2, 7);
      g.cone(z[0], z[1], 0.6, 17.7, 19.5, 8, SZKLO, A, 0.6, 7);
      helm(g, z, A, [
        [1.5, 19.4, 19.6, 1.55, LUP],
        [1.55, 19.6, 20.3, 1.4, DESKA2],
        [1.4, 20.3, 21, 0.9, DESKA2],
        [0.9, 21, 21.5, 0.2, DESKA2],
        [0.12, 21.4, 21.9, 0.12, LUP],
        [0.05, 21.9, 23.4, 0.02, LUP]
      ]);
    }
    for (const [u, v, y] of [
      [-176, vB - 1, H + 5.4],
      [-163.4, vB - 2, H + 5.6],
      [-156.4, vB + 1.6, H + 5],
      [-194, vW - 1, H + 4.6]
    ])
      komin(g, F(u, v), y, 3.4, an, 1.2);
    /* wejście w skrzydle: drewniane drzwi, daszek na wspornikach, niski próg */
    {
      const d = Q.door,
        p = [d.wx, d.wz],
        K = pl(p, n),
        u0 = 0;
      okp(g, p, n, 2.75, 1.7, 0.7, { n: 4 });
      okno(g, p, n, 0.1, 1.7, 2.35, 0.05, { dr: 1, bh: 1 });
      for (const s of [-1, 1]) {
        const m = K(s * 1.12, 0, 0.1);
        g.box(m[0], m[2], 0.34, 0.26, 0, 3.6, an, OP, 7);
        belka(g, K(s * 1.12, 2.9, 0.2), K(s * 1.12, 3.62, 1.2), 0.12, DESKA2);
      }
      const m = K(0, 0, 0.75);
      g.box(m[0], m[2], 3.2, 1.5, 3.62, 3.74, an, LUP, 7);
      const q = K(0, 0, 0.6);
      g.box(q[0], q[2], 2.6, 1.2, 0, 0.1, an, KAM, 7);
    }
    for (const [u, v, f] of [
      [-201.1, SW[3], n],
      [-182.3, SW[3], n],
      [-173.1, SB[3] + 1.6, n],
      [-160.5, SB[3] + 1.6, n],
      [-201.1, SW[2], ty],
      [-180.3, SB[2], ty],
      [-152.1, SB[2], ty]
    ])
      rura(g, F(u, v), f, 0.1, H - 0.3);
  }

  /* spód okapu albo płyty gzymsu: prostokąt u0..u1, v0..v1 powiększony o d */
  const spod = (g, F, [u0, u1, v0, v1], d, y, c) =>
    g.poly(
      [F(u0 - d, v0 - d), F(u1 + d, v0 - d), F(u1 + d, v1 + d), F(u0 - d, v1 + d)].map(([x, z]) => [x, y, z]),
      [0, -1, 0],
      c,
      Z0,
      7
    );

  /* ---------- bank: ściana frontowa na plac Sobieskiego, u w głąb budynku, v wzdłuż frontu ---------- */
  const Bk = places.bank;
  if (Bk?.door) {
    const g = chunk(Bk.cx, Bk.cz),
      F = BA.F,
      e = BA.e,
      n = BA.n,
      w = [-e[0], -e[1]],
      s = [-n[0], -n[1]],
      an = kat(w),
      H = 13;
    const TYNK = col('#8f8878'),
      OP = col('#aaa28f'),
      COK2 = col('#66625a'),
      BL = col('#6f7679'),
      KRA = col('#15161a');
    const PR = ([a, b, c, d]) => [F(a, c), F(b, c), F(b, d), F(a, d)],
      FF = [s, e, n, w],
      KO = [354, 365.2, 156.9, 178.2],
      PN = [365.2, 368.8, 173, 178.2],
      KL = [365.2, 366.6, 165.4, 169.1],
      RY = [353.4, 356, 165.3, 170.6],
      c = 167.95;
    const bryla2 = (R, h, dol = 1) => {
      const L = PR(R);
      mury(g, L, 0, h, TYNK, 12, 0.35);
      if (!dol) return;
      listwa(g, L, 0, 1.35, 0.16, COK2, 12);
      for (let y = 1.75; y < 4.6; y += 0.42) listwa(g, L, y, y + 0.035, 0.03, COK2, 7);
      listwa(g, L, 4.72, 4.86, 0.3, OP);
      listwa(g, L, 4.86, 5.06, 0.62, OP);
      listwa(g, L, 5.06, 5.14, 0.74, BL);
      for (const y of [8.25, 8.95, 11.45, 12.5]) if (y < h) listwa(g, L, y, y + 0.1, 0.16, COK2, 7);
    };
    bryla2(KO, H);
    spod(g, F, KO, 0.7, H - 0.13, OP);
    spod(g, F, PN, 0.7, H - 0.13, OP);
    for (const R of [KO, PN, KL, RY]) spod(g, F, R, 0.3, 4.87, OP);
    bryla2(PN, H);
    bryla2(KL, 10.4);
    bryla2(RY, 4.9);
    /* fryz arkadowy i okap */
    for (const [R, boki] of [
      [KO, [0, 1, 2, 3]],
      [PN, [0, 1, 2]]
    ]) {
      const L = PR(R);
      listwa(g, L, H - 0.14, H + 0.02, 0.5, BL);
      for (const i of boki) {
        const a = L[i],
          b = L[(i + 1) % 4],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          k = Math.round(l / 0.55),
          f = FF[i];
        for (let j = 0; j < k; j++) {
          const t = (j + 0.5) / k;
          g.box(a[0] + (b[0] - a[0]) * t + f[0] * 0.06, a[1] + (b[1] - a[1]) * t + f[1] * 0.06, 0.26, 0.14, H - 0.4, H - 0.14, kat(f), OP, 7);
        }
      }
    }
    dach(g, F(359.6, 156.9), F(359.6, 178.2), 11.2, H, 3.3, BL, 5, 5);
    dach(g, F(359.6, 175.6), F(368.8, 175.6), 5.2, H, 1.8, BL, 0, 2.4);
    {
      const [p, q, r, t] = PR(KL);
      g.poly(
        [
          [p[0], 11.2, p[1]],
          [t[0], 11.2, t[1]],
          [r[0], 10.3, r[1]],
          [q[0], 10.3, q[1]]
        ],
        [e[0], 2, e[1]],
        BL,
        Z0,
        7
      );
    }
    /* okna: krata na parterze, wyżej łuk odcinkowy */
    const krata = (p, f, y, sz, h) => {
      const K = pl(p, f),
        a = kat(f);
      for (let x = -sz / 2 + 0.08; x < sz / 2; x += 0.17) {
        const q = K(x, 0, 0.13);
        g.box(q[0], q[2], 0.025, 0.025, y, y + h, a, KRA, 7);
      }
      for (const t of [0.12, 0.5, 0.88]) {
        const q = K(0, 0, 0.13);
        g.box(q[0], q[2], sz, 0.03, y + h * t, y + h * t + 0.03, a, KRA, 7);
      }
    };
    const pietra = (p, f, sz = 1.15, dol = 1) => {
      for (const [y, h] of [
        [5.65, 1.85],
        [9.2, 1.75]
      ])
        okno(g, p, f, y, sz, h, 0.13, { bh: 1, par: COK2 });
      okp(g, p, f, 11.8, 0.5, 0.48, { n: 1 });
      if (dol) {
        okp(g, p, f, 1.8, 0.95, 2.05);
        krata(p, f, 1.8, 0.95, 2.05);
      }
    };
    for (const v of [159, 161.55, 164.1, 171.9, 174, 176.2]) pietra(F(354, v), w, 1.15, 0);
    for (const u of [356.2, 359.2, 362.2, 366.6]) pietra(F(u, 178.2), n);
    for (const u of [359.7, 364]) pietra(F(u, 156.9), s);
    for (const v of [158.8, 162.4, 171.2]) pietra(F(365.2, v), e, 1.05, v < 170 ? 1 : 0);
    pietra(F(368.8, 175.6), e);
    okno(g, F(354, 158.9), w, 1.8, 1, 1.55, 0.5, { bh: 1, par: COK2 });
    krata(F(354, 158.9), w, 1.8, 1, 1.9);
    for (const [v, u] of [
      [162.9, 354],
      [c, 353.4],
      [172.4, 354]
    ])
      for (const d of [-1.2, 0, 1.2]) {
        const p = F(u, v + d);
        okp(g, p, w, 1.8, 0.85, 2.05);
        krata(p, w, 1.8, 0.85, 2.05);
      }
    /* ryzalit: pilastry, spływy, wieżyczka z podwójnym oknem i ciężkim gzymsem */
    {
      const T = [353.4, 357.5, 165.95, 169.95],
        L = PR(T),
        top = 15.3,
        p = F(353.4, c),
        K = pl(p, w);
      mury(g, L, 5.1, top, TYNK, 12, 0.6);
      for (const y of [8.25, 8.95, 11.45]) listwa(g, L, y, y + 0.1, 0.16, COK2, 7);
      for (const x of [-1.72, 1.72]) {
        const q = K(x, 0, 0.06);
        g.box(q[0], q[2], 0.56, 0.3, 5.1, top, an, OP, 12);
      }
      for (const x of [-2.35, 2.35]) {
        const q = K(x, 0, 0.04);
        g.box(q[0], q[2], 0.55, 0.22, 1.35, 4.72, an, OP, 12);
        g.box(q[0], q[2], 0.68, 0.3, 4.4, 4.72, an, OP, 7);
      }
      for (const [d, a, b] of [
        [0.3, top, top + 0.22],
        [0.7, top + 0.22, top + 0.42],
        [1.05, top + 0.42, top + 0.62]
      ]) {
        const q = F(355.45, c);
        g.box(q[0], q[1], 4 + d, 4.1 + d, a, b, an, OP, 7);
        spod(g, F, [353.45, 357.45, c - 2.05, c + 2.05], d / 2, a, OP);
      }
      {
        const q = F(355.4, c);
        g.box(q[0], q[1], 5, 5.1, top + 0.6, top + 0.72, an, BL, 7);
        spod(g, F, [355.4, 355.4, c, c], 2.52, top + 0.61, BL);
        spod(g, F, [353.05, 357.75, c - 1.4, c + 1.4], 0, top + 1.16, BL);
        g.box(q[0], q[1], 2.5, 4.4, top + 0.7, top + 1.15, an, OP, 12);
        g.box(q[0], q[1], 2.8, 4.7, top + 1.15, top + 1.25, an, BL, 7);
      }
      for (const [y, h] of [
        [5.65, 1.85],
        [9.2, 1.75]
      ])
        okno(g, p, w, y, 1.55, h, 0.14, { bh: 1, par: COK2 });
      for (const x of [-0.44, 0.44]) {
        const q = K(x, 0, 0);
        okno(g, [q[0], q[2]], w, 12, 0.62, 1.15, 0.31, { bh: 1, par: COK2 });
      }
      for (const z of [-1, 1]) {
        const x0 = z * 2.42,
          y0 = 5.72;
        for (let i = 0; i < 26; i++) {
          const P = (k, o) => {
            const a = (k / 26) * 9.4,
              R = 0.5 - (k / 26) * 0.4 + o;
            return K(x0 + z * Math.cos(a) * R, y0 + Math.sin(a) * R, 0.2);
          };
          g.poly([P(i, -0.05), P(i + 1, -0.05), P(i + 1, 0.05), P(i, 0.05)], [w[0], 0, w[1]], OP, Z0, 7);
        }
        kolo(g, [K(x0, 0, 0.12)[0], K(x0, 0, 0.12)[2]], w, y0, 0.55, TYNK, 18);
        const A = i => {
          const t = i / 8;
          return [z * (2 + 0.62 * (1 - t) ** 2), 5.15 + 2.3 * t];
        };
        for (let i = 0; i < 8; i++) {
          const a = A(i),
            b = A(i + 1);
          g.poly([K(z * 1.95, a[1], 0.08), K(a[0], a[1], 0.08), K(b[0], b[1], 0.08), K(z * 1.95, b[1], 0.08)], [w[0], 0, w[1]], OP, Z0, 7);
        }
      }
      signs.push({
        t: 'NARODOWY BANK POLSKI',
        d: { wx: p[0], wz: p[1], nx: w[0], nz: w[1], x: p[0] + w[0] * 2, z: p[1] + w[1] * 2 },
        y: 4.31,
        c: '#d8cfb6',
        w: 3.7,
        bg: '#1d1a16',
        neon: 0
      });
    }
    /* brama pod jasnym łukiem, tabliczka z numerem */
    {
      const D = Bk.door,
        p = [D.wx, D.wz],
        K = pl(p, w),
        J = col('#c2baa6');
      for (const x of [-1.02, 1.02]) {
        const q = K(x, 0, 0.04);
        g.box(q[0], q[2], 0.32, 0.24, 0, 2.45, an, J, 7);
      }
      const a = luk(1.72, 2.45, 0.86, 14),
        b = luk(2.36, 2.45, 1.18, 14);
      for (let i = 0; i < 14; i++)
        g.poly(
          [K(a[i][0], a[i][1], 0.16), K(a[i + 1][0], a[i + 1][1], 0.16), K(b[i + 1][0], b[i + 1][1], 0.16), K(b[i][0], b[i][1], 0.16)],
          [w[0], 0, w[1]],
          J,
          Z0,
          7
        );
      okno(g, p, w, 0.12, 1.72, 2.33, 0.86, { bh: 1, dr: 1 });
      const q = K(0, 0, 0.35);
      g.box(q[0], q[2], 2.5, 0.7, 0, 0.12, an, COK2, 7);
      const m = K(1.68, 0, 0.02);
      signs.push({
        t: 'PL. SOBIESKIEGO 6',
        d: { wx: m[0], wz: m[2], nx: w[0], nz: w[1], x: m[0], z: m[2] },
        y: 2.62,
        c: '#e6e0cf',
        w: 0.86,
        bg: '#22355a',
        neon: 0
      });
      lampa(g, [K(1.75, 0, 0)[0], K(1.75, 0, 0)[2]], w, 3.6);
    }
    for (const [u, v, f] of [
      [354, 157.2, w],
      [354, 177.9, w],
      [354, 165.1, w],
      [354, 170.9, w],
      [368.5, 178.2, n]
    ])
      rura(g, F(u, v), f, 0.1, H - 0.2);
    for (const [u, v] of [
      [360.5, 171.6],
      [362.6, 161],
      [358.4, 164]
    ])
      komin(g, F(u, v), H + 1.8, 2.6, an, 0.9);
  }

  /* ---------- komenda: dawny gmach z barokowymi szczytami ---------- */
  const Ko = places.komenda;
  if (Ko?.door) {
    const g = chunk(Ko.cx, Ko.cz),
      F = KM.F,
      e = KM.e,
      n = KM.n,
      w = [-e[0], -e[1]],
      s = [-n[0], -n[1]],
      an = kat(n),
      H = 8.3,
      FF = [s, e, n, w];
    const TYNK = col('#9c8a68'),
      ROZ = col('#7d5140'),
      KAP = col('#4c423b'),
      DA = col('#4f2a22'),
      BL = col('#25282b'),
      COK2 = col('#5c4038'),
      RAMA = col('#2b2018');
    const PR = ([a, b, c, d]) => [F(a, c), F(b, c), F(b, d), F(a, d)],
      KO = [111.25, 138.6, -20.9, -11],
      SK = [138.4, 147, -22.9, -8.9];
    for (const R of [KO, SK]) {
      const L = PR(R);
      mury(g, L, 0, H, TYNK, 12, 0.45);
      listwa(g, L, 0, 0.7, 0.14, COK2, 12);
      listwa(g, L, 4.05, 4.5, 0.1, ROZ, 12);
      listwa(g, L, 4.5, 4.58, 0.2, ROZ);
      listwa(g, L, H - 0.62, H - 0.34, 0.16, ROZ);
      listwa(g, L, H - 0.34, H - 0.12, 0.5, KAP);
      spod(g, F, R, 0.75, H - 0.11, KAP);
      listwa(g, L, H - 0.12, H + 0.04, 0.9, BL);
    }
    /* oś okienna: opaska z uszami, płycina pod oknem; sl = ślepa blenda */
    const os = (p, f, y, h, sl) => {
      const K = pl(p, f),
        a = kat(f),
        B = (x, d, sx, sz, y0, y1, c) => {
          const q = K(x, 0, d);
          g.box(q[0], q[2], sx, sz, y0, y1, a, c, 7);
        };
      B(0, 0.02, 1.62, 0.07, y - 1.02, y + h + 0.24, ROZ);
      B(0, 0.04, 1.3, 0.09, y - 0.9, y - 0.2, TYNK);
      B(0, 0.08, 1.8, 0.16, y + h + 0.24, y + h + 0.36, ROZ);
      B(0, 0.09, 1.5, 0.2, y - 0.14, y - 0.04, KAP);
      if (sl) B(0, 0.04, 1.22, 0.09, y, y + h, TYNK);
      else {
        okp(g, [K(0, 0, 0.06)[0], K(0, 0, 0.06)[2]], f, y, 1.2, h, { c: RAMA });
      }
    };
    const pilaster = (p, f, sz = 0.5) => {
      const K = pl(p, f),
        a = kat(f),
        B = (d, sx, gl, y0, y1, c) => {
          const q = K(0, 0, d);
          g.box(q[0], q[2], sx, gl, y0, y1, a, c, 7);
        };
      B(0.05, sz, 0.12, 4.58, H - 0.95, ROZ);
      B(0.075, sz - 0.2, 0.12, 4.8, H - 1.1, TYNK);
      for (const [i, y] of [
        [0, 0],
        [1, 0.16],
        [2, 0.32]
      ].entries())
        B(0.09 + i * 0.03, sz + 0.1 + i * 0.12, 0.2 + i * 0.05, H - 0.95 + y[1], H - 0.95 + y[1] + 0.12, KAP);
      B(0.09, sz + 0.1, 0.24, 3.8, 4.1, KAP);
      B(0.07, sz - 0.12, 0.2, 3.55, 3.8, KAP);
    };
    const G1 = 1.45,
      H1 = 2,
      G2 = 5.45,
      H2 = 1.95,
      k = (138.4 - 111.25) / 9,
      U = Array.from({ length: 9 }, (_, i) => 111.25 + k * (i + 0.5));
    U.forEach((u, i) => {
      const p = F(u, -11);
      if (i !== 4) os(p, n, G1, H1);
      os(p, n, G2, H2);
      const q = F(u, -20.9);
      os(q, s, G1, H1, i === 7);
      os(q, s, G2, H2);
      if (i) {
        pilaster(F(u - k / 2, -11), n);
        pilaster(F(u - k / 2, -20.9), s);
      }
    });
    for (const v of [-19.2, -15.95, -12.7]) {
      os(F(111.25, v), w, G1, H1, 1);
      os(F(111.25, v), w, G2, H2, v === -15.95);
    }
    for (const v of [-20.6, -17.6, -14.3, -11.2]) pilaster(F(111.25, v), w);
    pilaster(F(111.6, -11), n);
    pilaster(F(111.6, -20.9), s);
    for (const [v, f] of [
      [-8.9, n],
      [-22.9, s]
    ]) {
      for (const u of [139.95, 142.7, 145.45]) {
        os(F(u, v), f, G1, H1);
        os(F(u, v), f, G2, H2);
      }
      for (const u of [138.75, 141.3, 144.1, 146.65]) pilaster(F(u, v), f);
    }
    for (const v of [-20.6, -17.4, -14.4, -11.2]) {
      os(F(147, v), e, G1, H1, v === -14.4);
      os(F(147, v), e, G2, H2);
    }
    for (const v of [-22.5, -19, -15.9, -12.8, -9.3]) pilaster(F(147, v), e);
    /* esowaty szczyt: linia boku od podstawy do kalenicy, blaszana czapa, ślimaki, dwa okna i oculus */
    const esy = (p, f, W) => {
      const K = pl(p, f),
        h = W / 2,
        PT = [
          [h, 0],
          [h, 0.35]
        ],
        S = [f[0], 0, f[1]],
        T = [-f[0], 0, -f[1]];
      const luczek = (x0, y0, x1, y1, m) => {
        for (let i = 1; i <= 7; i++) {
          const t = i / 7,
            a = m ? 1 - Math.cos(t * 1.5708) : Math.sin(t * 1.5708);
          PT.push([x0 + (x1 - x0) * a, y0 + (y1 - y0) * t]);
        }
      };
      luczek(h, 0.35, h * 0.66, 2.5, 0);
      PT.push([h * 0.6, 2.62], [h * 0.6, 3]);
      luczek(h * 0.6, 3, h * 0.33, 4.7, 0);
      PT.push([h * 0.29, 4.8], [h * 0.27, 5.3]);
      luczek(h * 0.27, 5.3, 0.02, 6.25, 1);
      const UV = q => [q[0] + 20, 1, 99, 0.4];
      for (let i = 0; i < PT.length - 1; i++) {
        const a = PT[i],
          b = PT[i + 1];
        if (b[1] - a[1] > 0.001)
          for (const [d, N] of [
            [0.05, S],
            [-0.45, T]
          ])
            g.poly(
              [K(-a[0], H + a[1], d), K(a[0], H + a[1], d), K(b[0], H + b[1], d), K(-b[0], H + b[1], d)],
              N,
              TYNK,
              [UV([-a[0]]), UV(a), UV(b), UV([-b[0]])],
              12
            );
        for (const z of [-1, 1]) {
          const m = K(z, 0, 0),
            o = K(0, 0, 0);
          g.poly(
            [K(z * a[0], H + a[1], 0.16), K(z * b[0], H + b[1], 0.16), K(z * b[0], H + b[1], -0.55), K(z * a[0], H + a[1], -0.55)],
            [m[0] - o[0], 0.8, m[2] - o[2]],
            BL,
            Z0,
            7
          );
          const L = 0.14;
          g.poly(
            [
              K(z * a[0], H + a[1], 0.16),
              K(z * b[0], H + b[1], 0.16),
              K(z * Math.max(0, b[0] - L), H + b[1] - 0.05, 0.16),
              K(z * Math.max(0, a[0] - L), H + a[1] - 0.05, 0.16)
            ],
            S,
            ROZ,
            Z0,
            7
          );
        }
      }
      for (const z of [-1, 1])
        for (const [x, y, r] of [
          [h * 0.86, 0.75, 0.42],
          [h * 0.52, 2.95, 0.42]
        ])
          for (let i = 0; i < 22; i++) {
            const P = (j, o) => {
              const a = (j / 22) * 9,
                R = r * (1 - (j / 22) * 0.8) + o;
              return K(z * (x + Math.cos(a) * R), H + y + Math.sin(a) * R, 0.09);
            };
            g.poly([P(i, -0.05), P(i + 1, -0.05), P(i + 1, 0.05), P(i, 0.05)], S, ROZ, Z0, 7);
          }
      for (const x of [-0.95, 0.95]) {
        const q = K(x, 0, 0.06),
          a = kat(f);
        g.box(q[0], q[2], 1.02, 0.1, H + 0.75, H + 2.45, a, ROZ, 7);
        g.box(q[0], q[2], 1.2, 0.24, H + 0.62, H + 0.75, a, KAP, 7);
        const r = K(x, 0, 0.1);
        okp(g, [r[0], r[2]], f, H + 0.85, 0.72, 1.45);
      }
      {
        const q = K(0, 0, 0.08),
          r = K(0, 0, 0.12);
        kolo(g, [q[0], q[2]], f, H + 3.75, 0.58, ROZ, 18);
        kolo(g, [r[0], r[2]], f, H + 3.75, 0.42, SZKLO, 18);
      }
      const t = K(0, 0, -0.2);
      g.cone(t[0], t[2], 0.05, H + 6.2, H + 7.4, 5, BL, 0, 0.02, 7);
      g.box(t[0], t[2], 0.5, 0.03, H + 6.95, H + 7.02, kat(f), BL, 7);
    };
    esy(F(111.3, -15.95), w, 9.9);
    esy(F(142.7, -8.95), n, 8.6);
    esy(F(142.7, -22.85), s, 8.6);
    dach(g, F(111.6, -15.95), F(142.7, -15.95), 9.9, H, 5.5, DA);
    dach(g, F(142.7, -22.5), F(142.7, -9.3), 8.6, H, 5.4, DA);
    /* lukarny z łukowym daszkiem */
    for (const [v, f, z] of [
      [-11, n, 1],
      [-20.9, s, -1]
    ])
      for (const u of [113.9, 119, 124.1, 129.2, 134.3]) {
        const p = F(u, v - z * 0.55),
          K = pl(p, f),
          a = kat(f),
          q = K(0, 0, -1.3);
        g.box(q[0], q[2], 2.1, 2.6, H - 0.1, H + 1.85, a, BL, 7);
        for (const x of [-0.48, 0.48]) {
          const r = K(x, 0, 0.02);
          okp(g, [r[0], r[2]], f, H + 0.45, 0.82, 1.2);
        }
        const A = luk(2.5, H + 1.85, 0.42, 6);
        for (let i = 0; i < 6; i++) {
          g.poly(
            [K(A[i][0], A[i][1], 0.25), K(A[i + 1][0], A[i + 1][1], 0.25), K(A[i + 1][0], A[i + 1][1], -3.2), K(A[i][0], A[i][1], -3.2)],
            [0, 1, 0],
            BL,
            Z0,
            7
          );
          g.poly([K(0, H + 1.85, 0.25), K(A[i][0], A[i][1], 0.25), K(A[i + 1][0], A[i + 1][1], 0.25)], [f[0], 0, f[1]], BL, Z0, 7);
        }
      }
    for (const [u, v] of [
      [116.5, -15.4],
      [125, -16.6],
      [133, -15.4],
      [142.2, -18]
    ])
      komin(g, F(u, v), H + 4.4, 2.4, an, 1.1);
    /* wejście: kamienna opaska, podest, dwie latarnie, tablica pod spodem łuku w gzymsie */
    {
      const D = Ko.door,
        p = [D.wx, D.wz],
        K = pl(p, n),
        B = (x, d, sx, sz, y0, y1, c) => {
          const q = K(x, 0, d);
          g.box(q[0], q[2], sx, sz, y0, y1, an, c, 7);
        };
      B(0, 0.04, 2, 0.12, 0, 3.05, ROZ);
      B(0, 0.12, 2.3, 0.3, 3.05, 3.2, KAP);
      okno(g, [K(0, 0, 0.1)[0], K(0, 0, 0.1)[2]], n, 0.2, 1.4, 2.6, 0.05, { bh: 1, dr: 1 });
      B(0, 0.55, 2.6, 1.1, 0, 0.12, KAP);
      B(0, 0.4, 2.2, 0.8, 0.12, 0.2, KAP);
      for (const x of [-3.1, 3.1]) {
        const q = K(x, 0, 0);
        lampa(g, [q[0], q[2]], n, 4.9);
      }
      kolo(g, [K(0, 0, 0.1)[0], K(0, 0, 0.1)[2]], n, H - 0.1, 0.95, ROZ, 12, -1.5708, 3.1416);
      kolo(g, [K(0, 0, 0.5)[0], K(0, 0, 0.5)[2]], n, H - 0.1, 0.8, KAP, 12, -1.5708, 3.1416);
    }
    for (const [u, v, f] of [
      [111.25, -11.3, w],
      [138.1, -11, n],
      [138.1, -20.9, s],
      [146.8, -8.9, n],
      [111.25, -20.6, w]
    ])
      rura(g, F(u, v), f, 0.1, H - 0.4);
  }
}
