// Sceny do minigier (silnik w scenki.js). Każda: funkcja(Q, opcje), która buduje rekwizyty i zwraca ruch(dt, st). st: p postęp, v wskaźnik, koniec 1/-1, reszta według gry. Q.a = sekundy od ostatniego uderzenia, Q.ok = czy celne.
import * as THREE from 'three';
import * as C from './core.js';
import { car } from './models.js';
import { OBRAZY as O, mat, swieci, obraz, kl, v3 } from './scenki.js';
const PI = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  clamp = C.clamp,
  R = Math.random,
  STAL = () => mat('#8d8b84', 0.35, 0.8),
  DREW = () => mat('#6a4a2c', 0.75),
  CIEM = () => mat('#1c1a18', 0.6),
  MOS = () => mat('#b98f48', 0.3, 0.9),
  LUD = {
    benek: { coat: '#4a3a28', hat: 'kaszkiet', hatC: '#2e2a24', long: 0, must: 1, fat: 1.1 },
    boruta: { coat: '#4a2a22', hat: 'kaszkiet', hatC: '#1f1a16', long: 0, must: 1, fat: 1.25 },
    pani: { woman: 1, coat: '#7a2430', hat: 'none', hair: '#3a2012', long: 1 },
    dama: { woman: 1, coat: '#3a4a6a', hat: 'none', hair: '#1a1210', long: 1 },
    kibic: i => ({
      coat: ['#3a4238', '#4a3a30', '#2e3644', '#54463a'][i % 4],
      hat: i % 3 ? 'kaszkiet' : 'none',
      hatC: '#2a2620',
      long: 0,
      scarf: '#a82a20',
      must: i % 2,
      hair: '#3a2a1a'
    }),
    wiezien: { coat: '#6a675c', pants: '#6a675c', hat: 'none', hair: '#1a1410', long: 0 }
  };
const stol = (Q, x, z, w, d, h, m = DREW()) => {
  Q.bx(w, 0.05, d, m, x, h - 0.025, z);
  for (const a of [-1, 1]) for (const b of [-1, 1]) Q.bx(0.06, h - 0.05, 0.06, m, x + a * (w / 2 - 0.07), (h - 0.05) / 2, z + b * (d / 2 - 0.07));
};
const taboret = (Q, x, z, h = 0.47) => {
  Q.cy(0.18, 0.18, 0.04, DREW(), x, h - 0.02, z);
  for (let i = 0; i < 4; i++) Q.cy(0.018, 0.018, h - 0.04, DREW(), x + cos(i * 1.57 + 0.8) * 0.13, (h - 0.04) / 2, z + sin(i * 1.57 + 0.8) * 0.13, { n: 7 });
};

/* ---------- auta ---------- */
O.kolo = (Q, o) => {
  Q.tlo('warsztat', { pt: { p: [8.1, 1.5, 2.9], c: '#ffc070', i: 6, d: 6 } });
  const typ = ['warszawa', 'syrena', 'nysa', 'mo', 'taxi', 'sanit'].includes(o.typ) ? o.typ : 'syrena',
    a = car(typ, o.kolor),
    w = a.userData.wheels.find(q => q.position.x > 0 && q.position.z > 0),
    wx = 7.25,
    wy = w.position.y,
    wz = 1.5;
  Q.add(a, null, 0, 0, 0, { r: [0, -PI / 2, 0] });
  /* po obrocie przód patrzy w -x, a prawa strona auta w +z */
  a.position.set(wx + w.position.z, 0, wz - w.position.x);
  for (const q of ['beam', 'lp']) if (a.userData[q]?.isObject3D) a.userData[q].visible = false;
  const zz = wz + 0.12,
    sr = [];
  for (let i = 0; i < 5; i++) {
    const k = (i / 5) * 2 * PI;
    sr.push(Q.cy(0.016, 0.016, 0.04, STAL(), wx + cos(k) * 0.075, wy + sin(k) * 0.075, zz, { n: 6, r: [PI / 2, 0, 0] }));
  }
  const kl_ = Q.gr(),
    d = 0.36;
  Q.cy(0.013, 0.013, d, STAL(), 0, d / 2, 0.1, { do: kl_, n: 8 });
  Q.cy(0.022, 0.022, 0.12, STAL(), 0, 0, 0.05, { do: kl_, r: [PI / 2, 0, 0], n: 10 });
  Q.cy(0.018, 0.018, 0.12, mat('#7a1c16', 0.6), 0, d - 0.05, 0.1, { do: kl_, n: 8 });
  const ja = Q.ja(wx + 0.5, wz + 0.45, -2.35);
  Q.kleka(ja, () => 0.42 + (Q.a < 0.3 ? 0.14 : 0));
  ja.pies = [1, 1];
  Q.cy(0.13, 0.13, 0.09, CIEM(), wx - 0.5, 0.045, wz + 0.55);
  Q.kadr([wx + 0.1, 0.62, wz + 0.2], 2.5, 1.5, [-0.75, 0.35, 1]);
  let kat = 1,
    cel = 1;
  const r = (ja.r[1] = v3()),
    l = (ja.r[0] = v3());
  let nr = -1;
  return dt => {
    if (Q.n !== nr) {
      nr = Q.n;
      if (nr) {
        cel -= Q.ok ? 1.15 : 0.25;
        Q.pyl(wx, wy, zz + 0.1, Q.ok ? 3 : 12, Q.ok ? '#8a8070' : '#ffc060', Q.ok ? 0.4 : 0.9, 0.008, Q.ok ? 0 : 3);
      }
    }
    kat += (cel - kat) * Math.min(1, dt * 9);
    const i = Math.floor(Math.max(0, Q.n - (Q.a < 0.4 ? 1 : 0)) / 2) % 5,
      s = sr[i],
      od = Q.a > 0.4 ? 0.02 + 0.015 * sin(Q.t * 3) : 0;
    kl_.position.set(s.position.x, s.position.y, zz + od);
    /* klucz waha się w zasięgu ręki, obrót po uderzeniu */
    const k = ((kat % 1.4) + 1.4) % 1.4;
    const fi = -0.35 - k * 0.75;
    kl_.rotation.z = fi;
    r.set(kl_.position.x - sin(fi) * (d - 0.04), kl_.position.y + cos(fi) * (d - 0.04), kl_.position.z + 0.12);
    l.set(kl_.position.x + 0.03, kl_.position.y + 0.02, kl_.position.z + 0.15);
  };
};
O.gaznik = Q => {
  Q.tlo('warsztat', { pt: { p: [6.2, 2.1, 2.2], c: '#ffd090', i: 8, d: 5 } });
  /* silnik na stojaku */
  const s = Q.gr(7, 0, 1.5),
    zel = mat('#4c5250', 0.5, 0.6),
    al = mat('#9a9a92', 0.4, 0.7);
  for (const a of [-0.42, 0.42]) for (const b of [-0.2, 0.2]) Q.bx(0.05, 0.62, 0.05, mat('#7a2a1c', 0.6), a, 0.31, b, { do: s });
  for (const b of [-0.2, 0.2]) Q.bx(0.95, 0.05, 0.05, mat('#7a2a1c', 0.6), 0, 0.64, b, { do: s });
  const m = Q.gr(0, 0.67, 0, { do: s });
  Q.bx(0.78, 0.3, 0.34, zel, 0, 0.15, 0, { do: m });
  Q.bx(0.72, 0.1, 0.24, al, 0, 0.35, 0, { do: m });
  Q.cy(0.11, 0.11, 0.05, CIEM(), 0.42, 0.16, 0, { do: m, r: [0, 0, PI / 2] });
  const wen = Q.gr(0.47, 0.3, 0, { do: m });
  for (let i = 0; i < 4; i++) Q.bx(0.012, 0.3, 0.05, al, 0, 0, 0, { do: wen, r: [(i * PI) / 4, 0, 0] });
  for (let i = 0; i < 4; i++) {
    Q.cy(0.014, 0.014, 0.09, mat('#e0dccb', 0.4), -0.27 + i * 0.18, 0.43, 0.07, { do: m, n: 8 });
    const k = new THREE.CatmullRomCurve3([v3(-0.27 + i * 0.18, 0.47, 0.07), v3(-0.2 + i * 0.12, 0.56, 0.12), v3(-0.3, 0.42, 0.2)]);
    Q.add(new THREE.TubeGeometry(k, 12, 0.007, 6), CIEM(), 0, 0, 0, { do: m });
  }
  Q.cy(0.07, 0.07, 0.12, mat('#7a5a2c', 0.4, 0.4), 0.12, 0.5, -0.06, { do: m });
  Q.cy(0.12, 0.12, 0.07, mat('#2c3a30', 0.5), 0.12, 0.6, -0.06, { do: m });
  const sz = [0.24, 0.5, 0.02];
  Q.cy(0.012, 0.012, 0.05, MOS(), 0.2, 0.5, 0.0, { do: m, r: [0, 0, PI / 2], n: 8 });
  Q.cy(0.03, 0.03, 0.5, mat('#5a4a3c', 0.7, 0.4), -0.55, 0.12, 0.12, { do: m, r: [0, 0, PI / 2], n: 10 });
  const sr = Q.gr();
  Q.cy(0.006, 0.006, 0.2, STAL(), 0, 0.1, 0, { do: sr, n: 6 });
  Q.cy(0.018, 0.018, 0.11, mat('#a8761c', 0.5), 0, 0.25, 0, { do: sr, n: 8 });
  const ja = Q.ja(7.12, 0.88, 0);
  ja.cialo = u => {
    u.chest.rotation.set(0.42 + (Q.a < 0.3 ? 0.06 : 0), -0.1, 0);
    u.hd.rotation.set(0.25, 0.1, 0);
  };
  ja.pies = [0, 1];
  const r = (ja.r[1] = v3()),
    l = (ja.r[0] = v3(6.72, 1.1, 1.3));
  Q.kadr([7, 1.18, 1.4], 2.1, 1.5, [0.35, 0.3, 1]);
  let nr = 0,
    kr = 0,
    obr = 2;
  return dt => {
    if (Q.n !== nr) {
      nr = Q.n;
      if (Q.ok) {
        obr += 4;
        Q.pyl(6.15, 0.82, 1.6, 8, '#4a4a4a', 0.5, 0.03);
      } else Q.pyl(7.2, 1.22, 1.5, 16, '#9ac8ff', 1, 0.008, 4);
      kr += Q.ok ? 1 : 0.3;
    }
    obr += (2 - obr) * dt * 0.3;
    wen.rotation.x += dt * (3 + obr * 3);
    const dr = (Q.a < 0.5 && !Q.ok ? 0.012 : 0.0022) + obr * 0.0004;
    m.position.set((R() - 0.5) * dr, 0.67 + (R() - 0.5) * dr, 0);
    sr.position.set(7 + sz[0], 0.67 + sz[1], 1.5 + sz[2]);
    sr.rotation.set(0.5, kr * 1.6 * Math.min(1, Q.a * 4), -0.75, 'ZXY');
    sr.updateMatrix();
    r.set(0, 0.25, 0).applyMatrix4(sr.matrix);
  };
};

/* ---------- stół ---------- */
O.zapalki = (Q, o) => {
  Q.tlo('izba', { key: { p: [7, 3.4, 3.2], t: [7, 0.7, 1.4], c: '#ffcf90', i: 30, a: 0.7, n: 0.9, d: 9 }, pt: { p: [7, 2, 1.5], c: '#ffb060', i: 4, d: 4 } });
  stol(Q, 7, 1.4, 1.05, 0.75, 0.74);
  taboret(Q, 6.15, 1.4);
  taboret(Q, 7.85, 1.4);
  Q.cy(0.24, 0.05, 0.16, mat('#2f4a3a', 0.5), 7, 2.25, 1.4, { otw: 1 });
  Q.cy(0.005, 0.005, 1.4, CIEM(), 7, 3, 1.4, { n: 5 });
  const ja = Q.ja(6.2, 1.4, PI / 2, { sit: 1 }),
    on = Q.os(LUD.benek, 7.8, 1.4, -PI / 2, { sit: 1, smoke: 1 });
  const tyl = mat('#7a1c16', 0.6),
    prz = mat('#b9af98', 0.8),
    karta = () => {
      const g = Q.gr();
      Q.bx(0.062, 0.002, 0.092, prz, 0, 0.001, 0, { do: g });
      Q.bx(0.058, 0.002, 0.088, tyl, 0, -0.001, 0, { do: g });
      return g;
    };
  const wa = [ja, on].map((q, j) => {
    const s = j ? 1 : -1,
      g = Q.gr(7 + s * 0.38, 0.9, 1.5 + s * -0.02);
    for (let i = 0; i < 4; i++) {
      const k = karta();
      g.add(k);
      k.rotation.set(0, 0, (s * PI) / 2 + s * 0.25);
      k.position.set(s * i * 0.003, 0, (i - 1.5) * 0.028);
      k.rotation.x = (i - 1.5) * 0.18;
    }
    return g;
  });
  ja.r = [v3(6.58, 0.86, 1.3), v3()];
  on.r = [v3(7.42, 0.86, 1.5), v3()];
  const L = [],
    ZAP = [];
  for (let i = 0; i < 20; i++)
    ZAP.push(
      Q.bx(0.045, 0.004, 0.004, mat('#d8b878', 0.8), 7.3 + (i % 5) * 0.012, 0.745 + ((i / 5) | 0) * 0.005, 1.66 + (i % 3) * 0.02, { r: [0, R() * 3, 0] })
    );
  Q.cy(0.035, 0.035, 0.1, mat('#9ab0a8', 0.15), 6.75, 0.79, 1.68);
  Q.cy(0.035, 0.035, 0.1, mat('#9ab0a8', 0.15), 7.25, 0.79, 1.1);
  Q.kadr([7, 1.02, 1.4], 2.4, 1.35, [0.12, 0.38, 1]);
  let nr = 0,
    rz = 9;
  const rzut = (s, t) => {
    const k = karta();
    L.push({ k, t: 0, s, x: 7 + (R() - 0.5) * 0.16, z: 1.4 + (R() - 0.5) * 0.12, r: R() * 3, y: 0.742 + L.length * 0.004, op: t });
    k.visible = false;
  };
  return dt => {
    if (Q.n !== nr) {
      nr = Q.n;
      rzut(-1, 0.1);
      rzut(1, 0.75);
      rz = 0;
    }
    rz += dt;
    for (const c of L) {
      c.t += dt;
      const u = clamp((c.t - c.op) / 0.28, 0, 1);
      c.k.visible = u > 0;
      c.k.position.set(c.x + c.s * 0.3 * (1 - u), c.y + sin(u * PI) * 0.12, c.z);
      c.k.rotation.set(0, c.r + (1 - u) * 5, (1 - u) * c.s * 0.8);
    }
    ja.r[1].set(
      kl(rz, [
        [0, 6.62],
        [0.16, 6.86],
        [0.45, 6.62]
      ]),
      kl(rz, [
        [0, 0.88],
        [0.1, 1],
        [0.18, 0.8],
        [0.45, 0.88]
      ]),
      1.5
    );
    on.r[1].set(
      kl(rz, [
        [0.6, 7.38],
        [0.8, 7.14],
        [1.1, 7.38]
      ]),
      kl(rz, [
        [0.6, 0.86],
        [0.75, 1],
        [0.85, 0.8],
        [1.1, 0.86]
      ]),
      1.3
    );
    const moje = Q.trafien;
    ZAP.forEach((z, i) => {
      const x = (i < moje * 3 ? 6.62 : 7.3) + (i % 5) * 0.014;
      z.position.x += (x - z.position.x) * Math.min(1, dt * 5);
    });
    wa[0].position.y = 0.9 + sin(Q.t * 1.3) * 0.004;
  };
};
O.cwieki = Q => {
  Q.tlo('izba', { key: { p: [8.6, 3, 3.6], t: [7, 0.8, 1.5], c: '#ffd59a', i: 40, a: 0.6, n: 0.9, d: 10 } });
  stol(Q, 7, 1.62, 1.1, 0.55, 0.72);
  taboret(Q, 7, 1.0);
  const ja = Q.ja(7, 1.0, 0, { sit: 1 }),
    sk = mat('#5a2e1a', 0.45),
    pod = mat('#a8794c', 0.8);
  /* but podeszwą do góry na kopycie */
  Q.cy(0.05, 0.035, 0.12, STAL(), 7, 0.78, 1.55, { n: 10 });
  const b = Q.gr(7, 0.9, 1.56);
  Q.add(new THREE.SphereGeometry(1, 18, 12), sk, 0.045, 0, 0, { do: b }).scale.set(0.15, 0.05, 0.055);
  Q.add(new THREE.SphereGeometry(1, 14, 10), sk, -0.1, -0.015, 0, { do: b }).scale.set(0.055, 0.075, 0.045);
  const p1 = Q.cy(1, 1, 0.012, pod, 0.05, 0.05, 0, { do: b, n: 26 });
  p1.scale.set(0.14, 1, 0.054);
  const p2 = Q.cy(1, 1, 0.03, CIEM(), -0.105, 0.055, 0, { do: b, n: 20 });
  p2.scale.set(0.046, 1, 0.042);
  const C_ = [];
  for (let i = 0; i < 9; i++) {
    const k = (i / 9) * 2 * PI,
      q = Q.gr(0.05 + cos(k) * 0.115, 0.056, sin(k) * 0.04, { do: b });
    Q.cy(0.0025, 0.0025, 0.035, STAL(), 0, 0.017, 0, { do: q, n: 5 });
    Q.cy(0.007, 0.007, 0.004, STAL(), 0, 0.035, 0, { do: q, n: 8 });
    q.visible = false;
    C_.push(q);
  }
  const ml = Q.gr();
  Q.cy(0.011, 0.013, 0.27, DREW(), 0, -0.135, 0, { do: ml, n: 8 });
  Q.cy(0.019, 0.022, 0.11, STAL(), 0, 0, 0, { do: ml, n: 12, r: [0, 0, PI / 2] });
  for (let i = 0; i < 4; i++) {
    const q = Q.gr(6.62 + (i % 2) * 0.1, 0.74, 1.6 + i * 0.06, { r: [0, i, 0] });
    Q.add(new THREE.SphereGeometry(1, 12, 8), CIEM(), 0, 0.03, 0, { do: q }).scale.set(0.12, 0.04, 0.04);
  }
  Q.cy(0.05, 0.05, 0.06, mat('#8a7a5a', 0.5, 0.5), 7.32, 0.75, 1.68);
  ja.cialo = u => {
    u.chest.rotation.set(0.3, 0, 0);
    u.hd.rotation.set(0.42, 0, 0);
  };
  ja.pies = [0, 1];
  const r = (ja.r[1] = v3());
  ja.r[0] = v3(6.84, 0.92, 1.55);
  Q.kadr([7, 1.0, 1.5], 1.5, 1.05, [0.3, 0.42, 1]);
  let nr = 0;
  return dt => {
    if (Q.n !== nr) nr = Q.n;
    const i = clamp(Q.n - (Q.a < 0.5 ? 1 : 0), 0, 8),
      c = C_[i],
      x = b.position.x + c.position.x,
      z = b.position.z + c.position.z;
    c.visible = true;
    C_.forEach((q, j) => {
      const wb = j < Q.n && (j < Q.n - 1 || Q.a > 0.1);
      q.position.y += ((wb ? 0.024 : 0.056) - q.position.y) * Math.min(1, dt * 30);
      if (j === Q.n - 1 && !Q.ok && Q.a > 0.1) q.rotation.z = 0.9;
    });
    const hh =
      Q.a < 0.55
        ? kl(Q.a, [
            [0, 0.16],
            [0.1, 0.035],
            [0.18, 0.06],
            [0.5, 0.16]
          ])
        : 0.16 + sin(Q.t * 4) * 0.012;
    if (Q.a > 0.09 && Q.a - dt <= 0.09) Q.pyl(x, 0.97, z, 6, '#ffd080', 0.5, 0.005, 3);
    ml.position.set(x + 0.02, 0.96 + hh, z);
    ml.rotation.set(0.35 + hh * 2, 0, 1.15 - hh * 1.5, 'YXZ');
    ml.rotation.y = -0.6;
    ml.updateMatrix();
    r.set(0, -0.2, 0).applyMatrix4(ml.matrix);
  };
};
O.reka = Q => {
  Q.tlo('izba', { key: { p: [7, 3.4, 3.4], t: [7, 0.8, 1.4], c: '#ffcf90', i: 48, a: 0.7, n: 0.9, d: 9 } });
  stol(Q, 7, 1.4, 0.8, 0.7, 0.74);
  taboret(Q, 6.3, 1.4);
  taboret(Q, 7.7, 1.4);
  const ja = Q.ja(6.38, 1.33, PI / 2, { sit: 1 }),
    on = Q.os(LUD.boruta, 7.62, 1.47, -PI / 2, { sit: 1 }),
    gap = [];
  for (const [x, z, i] of [
    [5.2, 0.75, 0],
    [8.9, 0.7, 1],
    [9.6, 1, 2]
  ])
    gap.push(Q.os({ ...LUD.kibic(i), scarf: undefined }, x, z, x < 7 ? 0.8 : -0.9, { talk: 1 }));
  for (const [q, s] of [
    [ja, 1],
    [on, -1]
  ]) {
    q.pies = [1, 1];
    q.cialo = u => {
      const a = Q.st.v;
      u.chest.rotation.set(0.34 + (Q.a < 0.3 ? 0.08 : 0), s * 0.12, -a * 0.16);
      u.hd.rotation.set(-0.12, 0, -a * 0.1 + sin(Q.t * 30) * 0.012 * (Q.a < 0.3 ? 1 : 0.2));
    };
    /* łokieć na stole */
    q.pol = [null, [0.1, -1, 0.1]];
  }
  const d = v3(),
    l = v3(6.86, 0.77, 1.22),
    r = v3(7.14, 0.77, 1.58);
  ja.r = [l, d];
  on.r = [r, d.clone()];
  Q.cy(0.035, 0.035, 0.12, mat('#9a6a20', 0.2), 6.78, 0.8, 1.68);
  const pier = Q.add(new THREE.TorusGeometry(1, 0.035, 8, 40), swieci('#e8dcc0', 0.9), 7, 1, 1.4, { bez: 1 });
  Q.kadr([7, 1.05, 1.4], 2.3, 1.25, [0.05, 0.22, 1]);
  return (dt, st) => {
    const k = st.v * 1.05,
      dr = Q.a < 0.3 ? sin(Q.t * 70) * 0.004 : 0;
    /* dłonie chodzą po łuku nad stołem, w poprzek kamery */
    d.set(7 + sin(k) * 0.2 + dr, 0.79 + cos(k) * 0.24, 1.4);
    on.r[1].copy(d).x += 0.03;
    d.x -= 0.03;
    const f = st.f || 0,
      cel = Math.abs(f - 1) < (st.tol || 0.15) && !st.uz;
    pier.visible = !st.koniec;
    pier.position.set(7 + sin(k) * 0.2, 0.79 + cos(k) * 0.24, 1.5);
    pier.scale.setScalar(0.09 + Math.max(0, 1 - f) * 0.3);
    pier.material = cel ? swieci('#ffc040', 2.4) : swieci('#e8dcc0', 0.7);
  };
};
O.rzutki = Q => {
  Q.tlo('izba', { key: { p: [8.6, 3.6, 3], t: [7, 1.8, 0], c: '#ffdcA8', i: 18, a: 0.5, n: 0.9, d: 8 } });
  const Y = 1.95,
    RR = 0.42,
    b = obraz(512, 512, (g, w) => {
      for (let i = 0; i < 10; i++) {
        g.fillStyle = i > 8 ? '#8a1f16' : i % 2 ? '#1f1a15' : '#a08e66';
        g.beginPath();
        g.arc(w / 2, w / 2, (w / 2) * ((10 - i) / 10), 0, 7);
        g.fill();
        g.fillStyle = i % 2 ? '#a08e66' : '#1f1a15';
        g.font = '20px monospace';
        g.textAlign = 'center';
        if (i < 9) g.fillText(i + 1, w / 2, w / 2 - (w / 2) * ((9.5 - i) / 10) + 7);
      }
    });
  Q.bx(1.25, 1.25, 0.05, mat('#3a2214', 0.8), 7, Y, 0.1);
  Q.cy(RR, RR, 0.05, b.m, 7, Y, 0.14, { n: 48, r: [PI / 2, PI / 2, 0] });
  const ja = Q.ja(6.35, 2.25, PI - 0.2);
  const lotka = () => {
    const g = Q.gr();
    Q.cy(0.004, 0.002, 0.07, STAL(), 0, 0, -0.035, { do: g, r: [PI / 2, 0, 0], n: 6 });
    Q.cy(0.011, 0.009, 0.06, MOS(), 0, 0, 0.03, { do: g, r: [PI / 2, 0, 0], n: 8 });
    for (let i = 0; i < 2; i++) Q.bx(0.05, 0.003, 0.05, mat('#a3261c', 0.7), 0, 0, 0.09, { do: g, r: [0, 0, (i * PI) / 2] });
    return g;
  };
  const L = [lotka(), lotka(), lotka()],
    cel = Q.add(new THREE.TorusGeometry(0.045, 0.006, 6, 28), swieci('#ff5030', 2), 7, Y, 0.24, { bez: 1 }),
    r = (ja.r[1] = v3()),
    P = [];
  Q.kadr([6.68, 1.8, 0.6], 2.6, 1.55, [0.28, 0.12, 1]);
  let nr = 0;
  return (dt, st) => {
    const x = 7 + (st.x || 0) * RR,
      y = Y - (st.y || 0) * RR;
    cel.position.set(x, y, 0.22);
    cel.visible = Q.n < 3 && Q.a > 0.6;
    if (Q.n !== nr) {
      P[nr] = [7 + st.dx * RR, Y - st.dy * RR];
      nr = Q.n;
    }
    r.set(
      6.62,
      kl(Q.a, [
        [0, 1.66],
        [0.12, 1.72],
        [0.3, 1.5],
        [0.6, 1.62]
      ]),
      kl(Q.a, [
        [0, 2.05],
        [0.1, 1.84],
        [0.3, 1.8],
        [0.6, 2.0]
      ]) + (Q.a > 0.6 ? sin(Q.t * 5) * 0.02 : 0)
    );
    L.forEach((g, i) => {
      if (i < nr) {
        const u = i === nr - 1 ? clamp((Q.a - 0.08) / 0.2, 0, 1) : 1;
        g.position.set(6.62 + (P[i][0] - 6.62) * u, 1.75 + (P[i][1] - 1.75) * u + sin(u * PI) * 0.06, 1.75 + (0.24 - 1.75) * u);
        g.rotation.set(0.15, 0.1, 0);
      } else if (i === nr) {
        g.position.copy(r);
        g.position.z -= 0.06;
        g.position.y += 0.03;
        g.visible = Q.a > 0.35;
      } else g.visible = false;
      if (i < nr) g.visible = true;
    });
  };
};
O.piwo = (Q, o) => {
  Q.tlo('izba', { key: { p: [8.4, 3, 4], t: [7, 1, 1.4], c: '#ffd59a', i: 22, a: 0.6, n: 0.9, d: 10 } });
  Q.bx(3.4, 0.06, 0.6, DREW(), 7, 0.97, 1.5);
  Q.bx(3.3, 0.94, 0.5, mat('#3e2617', 0.7), 7, 0.47, 1.5);
  /* kran */
  Q.cy(0.035, 0.035, 0.42, MOS(), 7, 1.21, 1.42);
  Q.cy(0.05, 0.05, 0.03, MOS(), 7, 1.43, 1.42);
  Q.cy(0.016, 0.016, 0.14, MOS(), 7, 1.37, 1.49, { r: [PI / 2, 0, 0], n: 10 });
  Q.cy(0.013, 0.016, 0.06, MOS(), 7, 1.345, 1.55, { n: 10 });
  const ra = Q.gr(7, 1.44, 1.42);
  Q.cy(0.014, 0.02, 0.16, mat('#2a1a12', 0.4), 0, 0.09, 0, { do: ra, n: 10 });
  const sz = new THREE.MeshBasicMaterial({ color: '#cfe0d8', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
  sz.userData.wlasny = 1;
  const kufel = () => {
      const g = Q.gr();
      const pi = Q.cy(0.046, 0.05, 1, mat('#9a5208', 0.3, 0, 0.35), 0, 0.5, 0, { do: g, n: 22, bez: 1 }),
        pn = Q.cy(0.05, 0.051, 1, mat('#b8ae94', 0.95), 0, 0.5, 0, { do: g, n: 22, bez: 1 });
      Q.cy(0.05, 0.055, 0.24, sz, 0, 0.12, 0, { do: g, n: 24, otw: 1, bez: 1 });
      Q.cy(0.05, 0.05, 0.012, sz, 0, 0.006, 0, { do: g, n: 24, bez: 1 });
      const kr = Q.add(new THREE.TorusGeometry(0.0545, 0.0022, 6, 32), swieci('#e03020', 1.6), 0, 0.2, 0, { do: g, r: [PI / 2, 0, 0], bez: 1 });
      return { g, pi, pn, kr };
    },
    ust = (k, v, p) => {
      k.pi.scale.y = Math.max(0.001, v * 0.225);
      k.pi.position.y = 0.012 + k.pi.scale.y / 2;
      k.pn.scale.y = Math.max(0.001, p * 0.225);
      k.pn.position.y = 0.012 + v * 0.225 + k.pn.scale.y / 2;
      k.pi.visible = v > 0.005;
      k.pn.visible = p > 0.005;
    };
  const K = kufel(),
    GOT = [],
    str = Q.cy(0.007, 0.005, 1, mat('#d8902a', 0.2, 0, 0.3), 7, 1.2, 1.55, { n: 8, bez: 1 });
  const ja = Q.ja(7.26, 1.0, -0.2);
  ja.cialo = u => {
    u.chest.rotation.set(0.14, 0, 0);
    u.hd.rotation.set(0.35, 0, 0);
  };
  ja.r = [v3(6.9, 1.08, 1.5), v3()];
  ja.pies = [0, 1];
  Q.kadr([7, 1.28, 1.5], 1.35, 0.95, [0.1, 0.12, 1]);
  let il = 0;
  return (dt, st) => {
    const le = st.leje ? 1 : 0;
    ra.rotation.x += (le * 0.7 - ra.rotation.x) * Math.min(1, dt * 14);
    K.g.position.set(7, 1.0, 1.55);
    ust(K, st.v || 0, st.pi || 0);
    K.kr.position.y = 0.012 + (st.c || 0.78) * 0.225;
    str.visible = !!le;
    const y0 = 1.012 + (st.v || 0) * 0.225;
    str.scale.y = 1.315 - y0;
    str.position.y = (1.315 + y0) / 2;
    if ((st.i || 0) > il) {
      const k = kufel();
      k.kr.visible = false;
      ust(k, 0.78, 0.16);
      k.g.position.set(6.55 - il * 0.14, 1.0, 1.58);
      GOT.push(k);
      il = st.i;
    }
    ja.r[1].set(7.0, 1.56 - ra.rotation.x * 0.05, 1.42 + ra.rotation.x * 0.1);
  };
};

/* ---------- cela ---------- */
O.ziemniaki = Q => {
  Q.tlo('cela', { key: { p: [9, 3.6, 4], t: [7, 0.6, 1.5], c: '#ffe0b0', i: 46, a: 0.6, n: 0.9, d: 11 } });
  taboret(Q, 7, 1.1, 0.48);
  const ja = Q.ja(7, 1.1, 0, { sit: 1 }),
    zie = mat('#6a5034', 0.95),
    ob = mat('#b5a468', 0.8),
    mis = mat('#8c9294', 0.4, 0.6);
  Q.cy(0.26, 0.32, 0.34, mis, 6.35, 0.17, 1.6, { otw: 1, n: 26 });
  Q.cy(0.3, 0.3, 0.02, zie, 6.35, 0.24, 1.6);
  for (let i = 0; i < 26; i++)
    Q.add(new THREE.SphereGeometry(0.05 + R() * 0.018, 10, 8), zie, 6.35 + (R() - 0.5) * 0.42, 0.26 + R() * 0.12, 1.6 + (R() - 0.5) * 0.4, {
      r: [R(), R(), 0]
    }).scale.y = 0.78;
  Q.cy(0.22, 0.24, 0.3, mis, 7.68, 0.15, 1.62, { otw: 1, n: 26 });
  Q.cy(0.22, 0.22, 0.01, mat('#4a5a60', 0.1, 0.2), 7.68, 0.2, 1.62);
  const ZI = Q.gr();
  const zg = Q.add(new THREE.SphereGeometry(0.052, 14, 10), zie, 0, 0, 0, { do: ZI }),
    zo = Q.add(new THREE.SphereGeometry(0.0505, 14, 10), ob, 0, 0, 0, { do: ZI });
  zg.scale.y = zo.scale.y = 0.82;
  const noz = Q.gr();
  Q.bx(0.09, 0.016, 0.003, STAL(), 0.045, 0, 0, { do: noz });
  Q.cy(0.01, 0.01, 0.08, DREW(), -0.04, 0, 0, { do: noz, r: [0, 0, PI / 2], n: 8 });
  const OB = [],
    WR = [];
  ja.cialo = u => {
    u.chest.rotation.set(0.28, 0, 0);
    u.hd.rotation.set(0.45, 0, 0);
  };
  ja.pies = [0, 1];
  ja.r = [v3(6.92, 0.86, 1.52), v3()];
  Q.kadr([7, 0.82, 1.45], 2.0, 1.3, [0.18, 0.3, 1]);
  let nr = 0;
  return dt => {
    if (Q.n !== nr) {
      nr = Q.n;
      const q = Q.add(new THREE.TorusGeometry(0.035, 0.006, 5, 18, 4.4), zie, 6.98, 0.84, 1.58, { r: [R() * 3, R() * 3, 0] });
      q.scale.z = 2.4;
      OB.push({ q, b: 0 });
      if (Q.ok) {
        const w = Q.add(new THREE.SphereGeometry(0.05, 12, 9), ob, 6.94, 0.9, 1.56);
        WR.push({ q: w, t: 0, x: 7.68 + (R() - 0.5) * 0.24, z: 1.62 + (R() - 0.5) * 0.22, y: 0.2 + WR.length * 0.016 });
      } else Q.pyl(6.96, 0.88, 1.58, 8, '#a02018', 0.35, 0.007);
    }
    zg.visible = Q.a > 0.3;
    zo.visible = true;
    ZI.visible = !(Q.ok && Q.a < 0.55);
    ZI.position.set(6.95, 0.89, 1.58);
    ZI.rotation.y = Q.t * 0.8;
    const k =
      Q.a < 0.35
        ? kl(Q.a, [
            [0, 0],
            [0.16, 1],
            [0.35, 0]
          ])
        : 0.1 + 0.1 * sin(Q.t * 3);
    noz.position.set(7.0 - k * 0.03, 0.95 - k * 0.1, 1.62 + k * 0.02);
    noz.rotation.set(0.3, 0.3, -2.6 + k * 0.9);
    ja.r[1].set(7.05, 0.94 - k * 0.08, 1.6);
    for (const o of OB) {
      o.b += dt * 9.8;
      o.q.position.y = Math.max(0.015, o.q.position.y - o.b * dt);
    }
    for (const w of WR) {
      w.t = Math.min(1, w.t + dt * 2.4);
      w.q.position.set(6.95 + (w.x - 6.95) * w.t, 0.9 + (w.y - 0.9) * w.t + sin(w.t * PI) * 0.35, 1.57 + (w.z - 1.57) * w.t);
    }
  };
};
O.stuk = Q => {
  Q.tlo('cela', { key: { p: [9.5, 4, 5], t: [7, 0.8, 1], c: '#a8c0e8', i: 70, a: 0.7, n: 1, d: 13 }, pt: { p: [10.6, 1.6, 0.8], c: '#ffc878', i: 0, d: 6 } });
  /* przekrój ściany między celami i wspólna rura */
  Q.bx(0.3, 3.2, 0.7, mat('#5c5f54', 0.95), 6.1, 1.6, 0.35);
  Q.cy(0.045, 0.045, 6.4, mat('#6d6a60', 0.5, 0.6), 6.9, 0.62, 0.45, { r: [0, 0, PI / 2], n: 14 });
  for (const x of [4.6, 7.9, 9.6]) Q.bx(0.05, 0.16, 0.12, STAL(), x, 0.6, 0.35);
  const ja = Q.ja(7.05, 1.05, PI + 0.45),
    on = Q.os({ ...LUD.wiezien, must: 1, age: 0.8, hair: '#8a8680' }, 5.1, 1.05, PI - 0.45);
  Q.kleka(ja, 0.2);
  Q.kleka(on, 0.2);
  const lyz = () => {
    const g = Q.gr();
    Q.cy(0.006, 0.006, 0.17, STAL(), 0, 0, 0, { do: g, n: 6 });
    Q.add(new THREE.SphereGeometry(0.022, 10, 8), STAL(), 0, 0.1, 0, { do: g }).scale.set(1, 1.5, 0.4);
    return g;
  };
  const l1 = lyz(),
    l2 = lyz();
  ja.pies = on.pies = [0, 1];
  ja.r = [v3(7.34, 0.74, 0.64), v3()];
  on.r = [v3(4.86, 0.74, 0.64), v3()];
  const fale = [0, 1, 2].map(() => Q.add(new THREE.TorusGeometry(0.08, 0.006, 6, 30), swieci('#ffd890', 1.6), 0, 0.62, 0.45, { bez: 1, r: [0, PI / 2, 0] }));
  Q.kadr([6.6, 0.95, 0.9], 4.4, 1.7, [0.1, 0.22, 1]);
  const jud = Q.add(
    new THREE.ConeGeometry(0.9, 3, 20, 1, true).translate(0, -1.5, 0),
    new THREE.MeshBasicMaterial({
      color: '#ffdc98',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    }),
    10.6,
    1.55,
    0.2,
    { bez: 1, r: [-0.9, 0, -0.75] }
  );
  jud.material.userData.wlasny = 1;
  let f = 9,
    sk = 1,
    byl = 0;
  return (dt, st) => {
    const a = st.on ? 1 : 0,
      b = st.mig > 0 ? 1 : 0;
    if (a + b * 2 > byl) {
      f = 0;
      sk = b ? 1 : -1;
      Q.pyl(b ? 5.2 : 6.9, 0.66, 0.48, 3, '#c8b890', 0.3, 0.006);
    }
    byl = a + b * 2;
    f += dt;
    ja.r[1].set(6.85, 0.8 - a * 0.1, 0.62 - a * 0.06);
    on.r[1].set(5.25, 0.8 - b * 0.1, 0.62 - b * 0.06);
    l1.position.set(6.84, 0.77 - a * 0.1, 0.56 - a * 0.05);
    l2.position.set(5.26, 0.77 - b * 0.1, 0.56 - b * 0.05);
    l1.rotation.set(-0.9 - a * 0.5, 0, 0);
    l2.rotation.set(-0.9 - b * 0.5, 0, 0);
    fale.forEach((q, i) => {
      const u = f * 1.6 - i * 0.12;
      q.visible = u > 0 && u < 1;
      q.position.x = (sk > 0 ? 5.25 : 6.85) + sk * u * 1.6;
      q.scale.setScalar(0.7 + u * 0.9);
    });
    Q.sw.pt.i = (st.oko || 0) * 16;
    jud.material.opacity = (st.oko || 0) * 0.2;
  };
};
O.krata = Q => {
  Q.tlo('cela', { key: { p: [5, 4, 5], t: [7, 1.4, 0.6], c: '#a8c0e8', i: 60, a: 0.6, n: 0.9, d: 12 }, pt: { p: [10.6, 1.7, 1], c: '#ffc878', i: 0, d: 8 } });
  const zel = mat('#5c594f', 0.5, 0.7);
  for (let i = 0; i < 5; i++) {
    const x = 6.48 + i * 0.26;
    if (i === 2) continue;
    Q.cy(0.017, 0.017, 1, zel, x, 2, -0.1, { n: 10 });
  }
  const g = Q.cy(0.017, 0.017, 0.52, zel, 7, 2.24, -0.1, { n: 10 }),
    dl = Q.cy(0.017, 0.017, 0.47, zel, 7, 1.735, -0.1, { n: 10 }),
    rdz = Q.cy(0.016, 0.016, 0.03, mat('#b8b4a8', 0.3, 0.8), 7, 1.975, -0.1, { n: 10 });
  Q.bx(1.4, 0.03, 0.05, zel, 7, 2.3, -0.1);
  Q.bx(0.55, 0.42, 0.4, DREW(), 6.95, 0.21, 0.62);
  const ja = Q.ja(6.93, 0.5, PI);
  ja.y = 0.42;
  ja.cialo = u => {
    u.chest.rotation.set(0.08, 0.1 * sin(Q.t * 26) * (Q.st.on ? 1 : 0), 0);
  };
  ja.pies = [1, 1];
  const pi = Q.gr();
  Q.bx(0.34, 0.016, 0.003, STAL(), 0, 0, 0, { do: pi });
  Q.bx(0.03, 0.07, 0.02, DREW(), 0.18, 0, 0, { do: pi });
  ja.r = [v3(6.74, 1.9, -0.04), v3()];
  const kl_ = Q.os(C.KLAW, 10.6, 0.9, -PI / 2);
  kl_.m.visible = false;
  Q.kadr([7.5, 1.5, 0.4], 3.9, 1.9, [0.34, 0.1, 1]);
  let w = 0;
  return (dt, st) => {
    const on = st.on && !st.koniec;
    w += dt * (on ? 1 : 0);
    const x = 7.02 + (on ? sin(w * 24) * 0.07 : 0.03);
    pi.position.set(x, 1.975, -0.1 + 0.035 - (st.p || 0) * 0.03);
    ja.r[1].set(x + 0.17, 1.965, -0.03);
    if (on && R() < dt * 40) Q.pyl(7, 1.97, -0.08, 2, '#ffc870', 0.45, 0.004, 4);
    rdz.scale.set(1 - (st.p || 0) * 0.85, 1, 1 - (st.p || 0) * 0.85);
    if (st.koniec > 0) {
      dl.rotation.x = Math.min(1.2, dl.rotation.x + dt * 3);
      dl.position.z = -0.1 - dl.rotation.x * 0.18;
      rdz.visible = false;
    }
    Q.sw.pt.i = (st.oko || 0) * 20;
    kl_.m.visible = (st.oko || 0) > 0.1;
    kl_.x = 10.9 - (st.oko || 0) * 0.7;
    kl_.v = st.oko > 0.1 && st.oko < 0.9 ? 1 : 0;
  };
};

/* ---------- miasto ---------- */
O.taniec = (Q, o) => {
  Q.tlo(
    o.sala ? 'izba' : 'noc',
    o.sala
      ? { key: { p: [9, 4, 5], t: [7, 1, 1.6], c: '#ffcf90', i: 60, a: 0.7, n: 1, d: 12 } }
      : {
          key: { p: [2.6, 3.8, 3.4], t: [7, 1, 1.7], c: '#ffcf90', i: 44, a: 0.8, n: 1, d: 14 },
          cool: { p: [11, 4, 5], t: [7, 1, 1], c: '#8fb0d8', i: 40, a: 0.7, n: 1, d: 14 }
        }
  );
  const ja = Q.ja(7, 1.8, 0),
    pa = Q.os(o.kto || LUD.pani, 7, 1.8, 0);
  ja.r = [v3(), v3()];
  pa.r = [v3(), v3()];
  if (o.sala) {
    /* gramofon */
    Q.bx(0.5, 0.75, 0.42, DREW(), 9.3, 0.375, 0.5);
    Q.bx(0.44, 0.14, 0.38, mat('#3a2214', 0.5), 9.3, 0.82, 0.5);
    Q.cy(0.15, 0.15, 0.01, CIEM(), 9.3, 0.9, 0.5, { n: 30 });
    Q.cy(0.3, 0.03, 0.42, MOS(), 9.5, 1.3, 0.4, { otw: 1, r: [1.9, 0, -0.5], n: 24 });
  }
  Q.kadr([7, 1.0, 1.7], 3.2, 2.0, [0.1, 0.12, 1]);
  let kat = 0.6,
    cel = 0.6,
    nr = 0,
    chw = 0;
  return dt => {
    if (Q.n !== nr) {
      nr = Q.n;
      cel += Q.ok ? 0.9 : -0.2;
      if (!Q.ok) Q.pyl(7, 0.05, 1.8, 8, '#8a7a60', 0.6, 0.014);
    }
    const d = cel - kat;
    kat += d * Math.min(1, dt * 4);
    chw += ((Q.a < 0.5 && !Q.ok ? 1 : 0) - chw) * Math.min(1, dt * 9);
    const b = sin(Q.t * 3.4),
      cx = 7 + sin(Q.t * 0.55) * 0.55,
      cz = 1.8 + cos(Q.t * 0.55) * 0.25,
      s = sin(kat),
      c = cos(kat),
      pol = 0.21 + chw * 0.1;
    ja.x = cx - s * pol;
    ja.z = cz - c * pol;
    ja.ry = kat;
    pa.x = cx + s * pol;
    pa.z = cz + c * pol;
    pa.ry = kat + PI;
    ja.v = pa.v = Math.abs(d) > 0.06 ? 1.3 : 0.5;
    ja.cialo = u => ((u.chest.rotation.z = b * 0.05 + chw * 0.2), (u.chest.rotation.x = -0.02 + chw * 0.15));
    pa.cialo = u => ((u.chest.rotation.z = -b * 0.05 + chw * 0.15), (u.hd.rotation.y = 0.25));
    /* w tańcu: jego lewa trzyma jej prawą z boku, jego prawa na jej plecach */
    ja.r[1].set(cx + c * 0.06 + s * (pol + 0.13), 1.18, cz - s * 0.06 + c * (pol + 0.13));
    ja.r[0].set(cx + c * 0.4, 1.34 + b * 0.02, cz - s * 0.4);
    pa.r[1].copy(ja.r[0]).y += 0.03;
    pa.r[0].set(cx - c * 0.2 - s * (pol - 0.03), 1.42, cz + s * 0.2 - c * (pol - 0.03));
    ja.r[1].x -= c * 0.2;
    ja.r[1].z += s * 0.2;
  };
};
O.klask = Q => {
  Q.tlo('plener', { key: { p: [3, 5, 8], t: [7, 1, 1.5], c: '#ffe0b8', i: 62, a: 0.7, n: 1, d: 18 }, hemi: ['#7a8aa8', '#4a4430', 0.9] });
  const L = [];
  for (let i = 0; i < 9; i++) {
    const t = i > 3 ? 1 : 0,
      x = t ? 4.9 + (i - 4) * 1.02 : 4.9 + (i > 1 ? i + 1 : i) * 1.0 + 0.35;
    L.push(Q.os(LUD.kibic(i), x, t ? 0.7 : 1.7, (R() - 0.5) * 0.3, { talk: 1 }));
  }
  const ja = Q.ja(7.2, 1.85, 0);
  L.push(ja);
  for (const q of L) {
    q.r = [v3(), v3()];
    q.f = R() * 0.07;
  }
  for (const y of [0.85, 0.45]) Q.bx(10, 0.07, 0.06, mat('#8a7a5c', 0.9), 7, y, 2.25);
  for (let i = 0; i < 6; i++) Q.bx(0.08, 1, 0.08, mat('#8a7a5c', 0.9), 2.2 + i * 1.9, 0.5, 2.3);
  const tr = obraz(1024, 128, (g, w, h) => {
    g.fillStyle = '#a82a20';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#b8ad8c';
    g.font = `${h * 0.72}px Anton, Impact, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('HURAGAN WOŁÓW', w / 2, h * 0.54);
  });
  const ba = Q.bx(4.2, 0.52, 0.02, tr.m, 7, 2.45, 0.35);
  for (const s of [-1, 1]) Q.cy(0.02, 0.02, 2.6, DREW(), 7 + s * 2.1, 1.4, 0.33, { n: 7 });
  Q.kadr([7, 1.35, 1.4], 4.4, 2.3, [0, 0.06, 1]);
  return () => {
    ba.rotation.z = sin(Q.t * 1.2) * 0.012;
    for (const q of L) {
      const k = Q.a - (q === ja ? 0 : q.f + (Q.ok ? 0 : 0.25)),
        o =
          k < 0.5 && k >= 0
            ? kl(k, [
                [0, 0.16],
                [0.09, 0.018],
                [0.2, 0.14],
                [0.5, 0.16]
              ])
            : 0.16 + sin(Q.t * 5 + q.f * 90) * 0.01,
        y = (q === ja ? 1.3 : 1.26) + (k < 0.5 && Q.ok ? 0.1 * sin(Math.max(0, k) * 6) : 0),
        s = sin(q.ry),
        c = cos(q.ry);
      q.r[0].set(q.x - c * o + s * 0.34, y, q.z + s * o + c * 0.34);
      q.r[1].set(q.x + c * o + s * 0.34, y, q.z - s * o + c * 0.34);
    }
  };
};
O.kieszen = (Q, o) => {
  Q.tlo('noc', {
    key: { p: [3.2, 3.9, 4.2], t: [7, 1, 1.5], c: '#ffcf90', i: 44, a: 0.7, n: 1, d: 14 },
    cool: { p: [11, 4, 6], t: [7, 1, 1], c: '#8fb0d8', i: 44, a: 0.7, n: 1, d: 15 }
  });
  const of = Q.os(o.kto || { coat: '#4a4038', hat: 'fedora', hatC: '#26211c', long: 1, fat: 1.15 }, 7.35, 1.6, PI / 2),
    ja = Q.ja(6.55, 1.72, PI / 2 + 0.1, { crouch: 0 });
  const pf = Q.gr();
  Q.bx(0.1, 0.07, 0.025, mat('#8a5a24', 0.6), 0, 0, 0, { do: pf });
  const r = (ja.r[1] = v3());
  let ob = 0,
    fi = 0;
  ja.cialo = u => {
    u.chest.rotation.set(0.22 + (Q.st.p || 0) * 0.16, 0, 0);
    u.hd.rotation.set(0.1, 0, 0);
  };
  of.cialo = u => {
    u.chest.rotation.y = ob * 0.75;
    u.hd.rotation.y = ob * 1.15;
  };
  Q.kadr([7, 1.15, 1.6], 2.6, 1.75, [-0.22, 0.12, 1]);
  return (dt, st) => {
    const c = st.s === 2 ? 1 : st.s === 1 ? 0.22 : 0;
    ob += (c - ob) * Math.min(1, dt * 11);
    const p = st.koniec > 0 ? 1 : st.p || 0;
    fi += ((st.koniec > 0 ? 1 : 0) - fi) * Math.min(1, dt * 5);
    r.set(6.86 + p * 0.3 - fi * 0.35, 1.0 - p * 0.06 + sin(Q.t * 9) * 0.004 * (1 + p), 1.82 - p * 0.02);
    pf.position.set(fi > 0.02 ? r.x + 0.05 : 7.24, fi > 0.02 ? r.y + 0.03 : 0.95, 1.8);
    pf.rotation.z = 0.2;
    if (st.koniec < 0) ja.x += (6.1 - ja.x) * Math.min(1, dt * 4);
  };
};
O.pojedynek = Q => {
  Q.tlo('noc', {
    key: { p: [2.8, 3.9, 2.8], t: [7, 1, 1.2], c: '#ffcf90', i: 48, a: 0.8, n: 1, d: 14 },
    cool: { p: [11, 5, 6], t: [7, 1, 1], c: '#8fb0d8', i: 60, a: 0.7, n: 1, d: 16 }
  });
  const on = Q.os({ coat: '#231d1d', hat: 'fedora', hatC: '#15130f', long: 1, fat: 1.1 }, 7, 0.9, 0),
    ja = Q.ja(6.02, 3.7, PI - 0.12),
    bron = () => {
      const g = Q.gr();
      Q.bx(0.026, 0.035, 0.19, mat('#26262a', 0.3, 0.8), 0, 0.02, 0.06, { do: g });
      Q.bx(0.026, 0.11, 0.045, DREW(), 0, -0.04, -0.01, { do: g, r: [0.2, 0, 0] });
      return g;
    },
    b1 = bron(),
    b2 = bron();
  ja.pies = on.pies = [0, 1];
  ja.r = [null, v3()];
  on.r = [null, v3()];
  ja.pol = [null, [0.3, -1, 0]];
  Q.cy(0.2, 0.2, 0.9, DREW(), 5.5, 0.45, 1.1);
  const bu = Q.gr(5.5, 0.9, 1.1),
    sz = mat('#2f6a3c', 0.15);
  Q.cy(0.036, 0.036, 0.2, sz, 0, 0.1, 0, { do: bu, n: 12 });
  Q.cy(0.03, 0.013, 0.1, sz, 0, 0.25, 0, { do: bu, n: 12 });
  const ce = Q.add(new THREE.TorusGeometry(0.11, 0.008, 6, 30), swieci('#ece4d2', 1.4), 7, 1.3, 1.25, { bez: 1 });
  Q.cy(0.004, 0.004, 0.3, swieci('#ece4d2', 1.4), 0, 0, 0, { do: ce, n: 5, bez: 1 });
  Q.cy(0.004, 0.004, 0.3, swieci('#ece4d2', 1.4), 0, 0, 0, { do: ce, n: 5, bez: 1, r: [0, 0, PI / 2] });
  const bl = Q.add(new THREE.SphereGeometry(0.07, 10, 8), swieci('#ffd890', 6), 0, -9, 0, { bez: 1 });
  Q.kadr([6.75, 1.2, 1.6], 3.1, 1.9, [0.2, 0.1, 1]);
  let st0 = 0,
    bb = 0;
  return (dt, st) => {
    if (st.s > 0 && !st0) {
      st0 = 1;
      bb = 0.01;
    }
    if (bb && bu.position.y > 0) {
      bb += dt * 9.8;
      bu.position.y -= bb * dt;
      bu.position.x += dt * 0.5;
      bu.rotation.z -= dt * 5;
      if (bu.position.y <= 0) {
        bu.visible = false;
        Q.pyl(bu.position.x, 0.05, 1.1, 22, '#5a9a68', 1, 0.016);
      }
    }
    /* celownik mierzy w ramię z bronią: środek pola = 0.153 od środka postaci */
    const x = 7 + (st.x || 0) * 0.94,
      wal = st.s === 1;
    ce.visible = wal;
    ce.position.set(x - 0.29, 1.34, 1.3);
    const ce_ = wal || (Q.n && Q.a < 1);
    ja.r[1].set(6.28 + (st.x || 0) * 0.07, ce_ ? 1.42 : 1.02, ce_ ? 3.22 : 3.42);
    b1.position.copy(ja.r[1]);
    b1.rotation.set(0, PI - (st.x || 0) * 0.12 + 0.12, 0);
    const up = st.s >= 1 ? 1 : 0;
    on.r[1].set(6.86, 0.98 + up * 0.36, 1.25 + up * 0.16);
    b2.position.copy(on.r[1]);
    b2.rotation.set(up ? 0 : 0.7, 0, 0);
    const mo = Q.a < 0.08 && Q.n;
    bl.position.set(mo ? b1.position.x : st.koniec < 0 && st.pada ? 6.86 : 0, mo ? 1.42 : st.koniec < 0 && st.pada ? 1.36 : -9, mo ? 3.0 : 1.6);
    bl.scale.setScalar(0.7 + R() * 0.6);
    if (st.koniec < 0 && st.pada) {
      ja.poza = { down: 1 };
      ja.luz = 1;
      st.pada -= dt;
      if (st.pada < 0) st.pada = 0;
    }
    if (st.koniec > 0) {
      on.cialo = u => {
        u.chest.rotation.set(0.35, -0.5, -0.25);
        u.hd.rotation.x = 0.3;
      };
      on.r[1].set(6.8, 0.8, 1.05);
      b2.position.y = Math.max(0.03, (bb = 0) || b2.position.y - Q.a * 2);
    }
  };
};
O.zamek = Q => {
  Q.tlo('noc', {
    key: { p: [5.4, 3.4, 4.6], t: [8.2, 1, 0.6], c: '#ffcf90', i: 24, a: 0.6, n: 1, d: 12 },
    cool: { p: [12, 4, 5], t: [7, 1, 1], c: '#9fc0e8', i: 34, a: 0.7, n: 1, d: 14 },
    pt: { p: [6.4, 1.2, 2.8], c: '#ffd8a0', i: 2, d: 4 }
  });
  /* drzwi tła stoją na 9.4; włamywacz klęczy przy klamce, obok przekrój zamka w powiększeniu */
  const ja = Q.ja(8.98, 0.95, PI - 0.25);
  Q.kleka(ja, 0.16);
  Q.bx(0.07, 0.2, 0.03, MOS(), 9, 1.0, 0.1);
  Q.cy(0.012, 0.012, 0.12, MOS(), 9.05, 1.05, 0.16, { r: [0, 0, PI / 2], n: 8 });
  ja.r = [v3(8.94, 0.95, 0.26), v3()];
  const N = Q.o.ile || 4,
    g = Q.gr(6.95, 1.5, 1.3),
    W_ = 0.3,
    L = N * W_,
    mo = mat('#7a5c2c', 0.5, 0.75),
    cm = mat('#3a3026', 0.6, 0.5);
  /* korpus: góra ze sprężynami, dół z bębenkiem, z przodu otwarte */
  Q.bx(L + 0.3, 1.5, 0.05, cm, 0, 0, -0.14, { do: g });
  Q.bx(L + 0.3, 0.08, 0.3, mo, 0, 0.74, 0, { do: g });
  Q.bx(L + 0.3, 0.1, 0.3, mo, 0, -0.72, 0, { do: g });
  Q.bx(0.1, 1.5, 0.3, mo, L / 2 + 0.12, 0, 0, { do: g });
  Q.bx(0.1, 0.95, 0.3, mo, -L / 2 - 0.12, 0.27, 0, { do: g });
  const Z_ = [];
  for (let i = 0; i <= N; i++) Q.bx(0.05, 0.98, 0.26, mo, -L / 2 + i * W_, 0.24, 0, { do: g });
  for (let i = 0; i < N; i++) {
    const x = -L / 2 + (i + 0.5) * W_,
      sp = Q.add(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(Array.from({ length: 41 }, (_, k) => v3(cos(k * 1.05) * 0.07, k / 40, sin(k * 1.05) * 0.07))),
          120,
          0.009,
          5
        ),
        STAL(),
        x,
        0,
        0,
        { do: g }
      ),
      bo = Q.cy(0.085, 0.085, 0.2, mat('#8f8b80', 0.4, 0.8), x, 0, 0, { do: g }),
      po = Q.bx(W_ - 0.06, 0.1, 0.02, swieci('#8fd06a', 0.7), x, 0, -0.1, { do: g, bez: 1 }),
      kr = Q.bx(W_ - 0.06, 0.018, 0.04, swieci('#ff4030', 1.8), x, 0, 0.1, { do: g, bez: 1 });
    Z_.push({ x, sp, bo, po, kr });
  }
  const dr = Q.gr(0, 0, 0, { do: g });
  Q.cy(0.014, 0.014, L + 0.9, STAL(), -(L + 0.9) / 2, 0, 0, { do: dr, r: [0, 0, PI / 2], n: 8 });
  Q.cy(0.014, 0.014, 0.16, STAL(), 0, 0.07, 0, { do: dr, n: 8 });
  const nap = Q.gr(-L / 2, -0.58, 0.05, { do: g });
  Q.bx(L * 0.6 + 0.6, 0.035, 0.05, STAL(), -0.2, 0, 0, { do: nap });
  Q.kadr([7.5, 1.28, 1], innerWidth < innerHeight ? 4.15 : 3.5, 1.85, [-0.05, 0.05, 1]);
  const yy = v => 0.34 - v * 0.62; /* v 0 góra, 1 dół */
  let px = -L / 2;
  return (dt, st) => {
    Z_.forEach((q, i) => {
      const P = st.P?.[i] || { c: 0.5, v: 0.9, w: 0.2, on: 0 },
        y = yy(P.v);
      q.bo.position.y = y - 0.1;
      q.kr.position.y = y;
      q.kr.visible = P.on === 1;
      q.sp.position.y = y;
      q.sp.scale.y = Math.max(0.05, 0.7 - y);
      q.po.position.y = yy(P.c);
      q.po.scale.y = (P.w * 0.62) / 0.1;
      q.po.material = P.on === 2 ? swieci('#8fd06a', 0.9) : P.on === 1 ? swieci('#e8d8a8', 1.1) : swieci('#6a6048', 0.5);
      if (P.on === 1) {
        px += (q.x - px) * Math.min(1, dt * 12);
        dr.position.set(px, y - 0.36, 0.02);
      }
    });
    if (Q.a < 0.2 && !Q.ok) dr.position.x += sin(Q.t * 90) * 0.015;
    if (Q.a < dt * 1.5 && Q.n) Q.pyl(6.95 + px, 1.5 + dr.position.y + 0.2, 1.45, Q.ok ? 6 : 12, Q.ok ? '#8fd06a' : '#ffb050', 0.5, 0.01, 3);
    nap.rotation.z = -0.03 - (st.p || 0) * 0.06;
    if (st.koniec > 0) g.rotation.y = Math.max(-0.35, g.rotation.y - dt * 0.6);
    const k = sin(Q.t * 6) * 0.008;
    ja.r[1].set(9.06 + k, 1.02 + k, 0.28);
  };
};

/* ---------- bank ---------- */
O.sejf = Q => {
  Q.tlo('piwnica', {
    key: { p: [9.4, 5.4, 4.6], t: [7.4, 3.8, 1], c: '#ffe0b0', i: 34, a: 0.5, n: 1, d: 9 },
    cool: { p: [3, 5.4, 4], t: [7, 3.6, 1], c: '#8fb0d8', i: 20, a: 0.7, n: 1, d: 12 },
    pt: { p: [6.2, 4.3, 1.8], c: '#ffd090', i: 2, d: 4 }
  });
  const Y = 2.9,
    st_ = mat('#49555a', 0.4, 0.6),
    X = 7.5;
  Q.bx(3.4, 0.02, 2.2, mat('#6a6558', 0.5), 7, Y + 0.0, 1.35);
  Q.bx(0.1, 1.55, 0.85, st_, X - 0.58, Y + 0.78, 0.7);
  Q.bx(0.1, 1.55, 0.85, st_, X + 0.58, Y + 0.78, 0.7);
  Q.bx(1.26, 0.1, 0.85, st_, X, Y + 1.52, 0.7);
  Q.bx(1.26, 0.1, 0.85, st_, X, Y + 0.07, 0.7);
  Q.bx(1.1, 1.4, 0.04, CIEM(), X, Y + 0.8, 0.32);
  Q.bx(1.04, 0.03, 0.6, STAL(), X, Y + 0.8, 0.65);
  for (let i = 0; i < 18; i++)
    Q.bx(
      0.17,
      0.07,
      0.09,
      mat(['#7a8a64', '#9a8a64', '#8a6a5a'][i % 3], 0.9),
      X - 0.36 + (i % 5) * 0.18,
      Y + (i < 9 ? 0.15 : 0.85) + (((i % 9) / 5) | 0) * 0.075,
      0.75
    );
  const dz = Q.gr(X + 0.52, Y + 0.795, 1.14);
  Q.bx(1.04, 1.36, 0.12, mat('#56646a', 0.35, 0.6), -0.52, 0, 0, { do: dz });
  Q.bx(0.9, 1.2, 0.02, mat('#4a575c', 0.4, 0.6), -0.52, 0, 0.065, { do: dz });
  for (const y of [-0.45, 0.45]) Q.cy(0.03, 0.03, 0.2, STAL(), 0.02, y, 0.05, { do: dz });
  const t = obraz(512, 512, (g, w) => {
    g.fillStyle = '#1c1b19';
    g.fillRect(0, 0, w, w);
    g.translate(w / 2, w / 2);
    g.fillStyle = '#e4dcc4';
    g.font = 'bold 30px monospace';
    g.textAlign = 'center';
    for (let k = 0; k < 100; k++) {
      g.save();
      g.rotate((k / 100) * 2 * PI);
      g.fillRect(-1.5, -250, 3, k % 10 ? (k % 5 ? 18 : 28) : 40);
      if (k % 10 === 0) g.fillText(k, 0, -178);
      g.restore();
    }
  });
  const ta = Q.gr(-0.52, 0.12, 0.09, { do: dz });
  Q.add(new THREE.CircleGeometry(0.2, 48), t.m, 0, 0, 0.032, { do: ta });
  Q.cy(0.205, 0.215, 0.05, STAL(), 0, 0, 0, { do: ta, r: [PI / 2, 0, 0], n: 40 });
  Q.cy(0.06, 0.07, 0.07, STAL(), 0, 0, 0.06, { do: ta, r: [PI / 2, 0, 0], n: 20 });
  Q.bx(0.014, 0.05, 0.02, swieci('#ff4030', 1.6), -0.52, 0.365, 0.1, { do: dz, bez: 1 });
  const kla = Q.gr(-0.52, -0.32, 0.1, { do: dz });
  Q.cy(0.016, 0.016, 0.3, MOS(), 0, 0, 0.03, { do: kla, r: [0, 0, PI / 2], n: 10 });
  const ja = Q.ja(X - 0.64, 1.56, PI - 0.62);
  ja.y = Y;
  Q.kleka(ja, 0.1);
  ja.r = [v3(X - 0.42, Y + 0.72, 1.24), v3()];
  const la = Q.cy(0.03, 0.03, 0.16, CIEM(), X - 0.95, Y + 0.05, 2.1, { r: [PI / 2, 0, 0.5] });
  Q.kadr([X - 0.15, Y + 0.85, 1.1], 2.2, 1.6, [0.3, 0.14, 1]);
  return (dt, s) => {
    ta.rotation.z = ((s.v || 0) / 100) * 2 * PI;
    const k = ta.rotation.z;
    ja.r[1].set(X - 0.0 - 0.05 + cos(k * 0.15) * 0.0 - 0.06, Y + 0.9 + sin(k * 2) * 0.03, 1.3);
    if (s.koniec > 0) {
      kla.rotation.z = Math.max(-1.3, kla.rotation.z - dt * 6);
      if (Q.a > 0.2 || 1) dz.rotation.y = Math.min(1.7, dz.rotation.y + dt * 1.9);
      ja.luz = 1;
      Q.sw.pt.p = [X, Y + 1.2, 1.3];
    }
    la.visible = true;
  };
};
O.lewar = Q => {
  Q.tlo('piwnica', {
    key: { p: [9.6, 3.8, 6], t: [7, 1.4, 1], c: '#ffcf9a', i: 60, a: 0.6, n: 1, d: 13 },
    pt: { p: [5.7, 1.9, 1.5], c: '#ff9a4a', i: 9, d: 6, fl: 1 }
  });
  /* łata w stropie: dziewięć brył, które pękają i na końcu spadają */
  const be = mat('#8a867a', 0.95),
    B = [];
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const q = Q.bx(0.55, 0.34, 0.64, be, 6.18 + i * 0.55, 2.73, 0.82 + j * 0.64);
      B.push({ q, b: 0, y: 2.73, r: [R() - 0.5, R() - 0.5, R() - 0.5] });
    }
  const po = mat('#5a2418', 0.5, 0.4),
    st = STAL();
  Q.bx(0.5, 0.06, 0.4, po, 7, 0.03, 1.2);
  Q.cy(0.15, 0.13, 0.66, po, 7, 0.38, 1.2);
  const tl = Q.cy(0.07, 0.07, 1, st, 7, 1, 1.2),
    kr = Q.cy(0.1, 0.02, 0.24, st, 7, 2, 1.2, { n: 12 }),
    d1 = Q.gr(7.16, 0.6, 1.2);
  Q.cy(0.02, 0.02, 0.85, st, 0.42, 0, 0, { do: d1, r: [0, 0, PI / 2], n: 8 });
  const ja = Q.ja(8.05, 1.22, -PI / 2);
  ja.pies = [1, 1];
  ja.r = [v3(), v3()];
  ja.cialo = u => {
    const k = clamp(1 - Q.a * 3, 0, 1);
    u.chest.rotation.set(0.45 + k * 0.35, 0, 0);
    u.hd.rotation.set(-0.5, 0, 0);
  };
  Q.kadr([7, 1.65, 1.1], 4.2, 3.1, [0.08, 0.08, 1]);
  let pek = 0;
  return (dt, s) => {
    const k =
      Q.a < 0.4 && Q.n
        ? kl(Q.a, [
            [0, 0],
            [0.14, 1],
            [0.4, 0]
          ])
        : 0;
    d1.rotation.z = 0.52 - k * 0.38;
    const ca = cos(d1.rotation.z) * 0.8,
      sa = sin(d1.rotation.z) * 0.8;
    ja.r[0].set(7.16 + ca, 0.6 + sa + 0.02, 1.27);
    ja.r[1].set(7.16 + ca - 0.14, 0.6 + sa * 0.83 + 0.02, 1.13);
    /* tłok: nacisk wskaźnika wciska przebijak w strop */
    const y = 2.3 + clamp(s.v || 0, 0, 1) * 0.3 + (s.p || 0) * 0.1;
    tl.scale.y = y - 0.5;
    tl.position.y = 0.5 + tl.scale.y / 2;
    kr.position.y = y + 0.1;
    if ((s.n || 0) > pek) {
      pek = s.n;
      Q.pyl(7, 2.5, 1.3, 26, '#a8a294', 1, 0.022);
    }
    if (s.halas > 0.3 && R() < dt * 8) Q.pyl(6.2 + R() * 1.6, 2.52, 1.4, 2, '#a8a294', 0.3, 0.012);
    for (const q of B) {
      if (s.koniec > 0) {
        q.b += dt * 9.8;
        q.y = Math.max(0.16, q.y - q.b * dt);
        if (q.y > 0.17) for (const [i, e] of ['x', 'y', 'z'].entries()) q.q.rotation[e] += q.r[i] * dt * 4;
        q.q.position.y = q.y;
        if (q.q.position.x > 6.5 && q.q.position.x < 7.5) q.q.position.z += dt * 0.5;
      } else {
        const dr = (s.halas || 0) * 0.006;
        q.q.position.y = q.y + pek * 0.014 * (0.5 + q.r[0]) + (R() - 0.5) * dr;
        q.q.rotation.set(q.r[0] * pek * 0.03, q.r[1] * pek * 0.03, q.r[2] * pek * 0.03);
      }
    }
    if (s.koniec > 0) ja.x += (8.9 - ja.x) * Math.min(1, dt * 3);
  };
};
O.ciemnia = Q => {
  Q.tlo('izba', {
    key: { p: [7.6, 3, 2.6], t: [7, 0.9, 1.5], c: '#ff2a18', i: 50, a: 0.7, n: 1, d: 8 },
    cool: { p: [3, 3, 4], t: [7, 1, 1], c: '#ff3a20', i: 8, a: 0.7, n: 1, d: 10 },
    pt: { p: [6.2, 1.9, 1.3], c: '#ff3018', i: 5, d: 5 },
    hemi: ['#5a1410', '#200806', 0.7]
  });
  Q.bx(2.4, 0.06, 0.8, DREW(), 7, 0.87, 1.5);
  const ku = (x, c) => {
    for (const [w, d, a, b] of [
      [0.62, 0.02, 0, -0.23],
      [0.62, 0.02, 0, 0.23],
      [0.02, 0.48, -0.31, 0],
      [0.02, 0.48, 0.31, 0]
    ])
      Q.bx(w, 0.07, d, mat('#d8d0c0', 0.4), x + a, 0.935, 1.55 + b);
    Q.bx(0.6, 0.005, 0.46, mat(c, 0.05, 0.2), x, 0.925, 1.55);
  };
  ku(7, '#3a2420');
  ku(6.25, '#2a2c34');
  ku(7.75, '#2a2c34');
  const f = obraz(420, 300, () => {});
  const pa = Q.add(new THREE.PlaneGeometry(0.46, 0.33), f.m, 7, 0.94, 1.55, { r: [-PI / 2, 0, 0] });
  const ja = Q.ja(7, 0.8, 0);
  ja.cialo = u => {
    u.chest.rotation.set(0.4, 0, 0);
    u.hd.rotation.set(0.4, 0, 0);
  };
  ja.r = [v3(), v3()];
  Q.kadr([7, 1.15, 1.45], 1.35, 1.0, [0, 0.75, 1]);
  Q.cy(0.05, 0.05, 0.2, mat('#5a3018', 0.2), 6.1, 1.0, 1.25);
  let ost = -1,
    wy = 0;
  return (dt, s) => {
    const k = Math.min(1, s.p || 0);
    if (Math.abs(k - ost) > 0.008) {
      ost = k;
      s.rys?.(f.g, 420, 300, k);
      f.t.needsUpdate = true;
    }
    wy += ((s.koniec ? 1 : 0) - wy) * Math.min(1, dt * 5);
    pa.position.set(7, 0.94 + wy * 0.34 + (1 - wy) * sin(Q.t * 1.7) * 0.003, 1.55 + wy * 0.05);
    pa.rotation.set(-PI / 2 + wy * 1.0, 0, (1 - wy) * sin(Q.t * 0.9) * 0.02);
    const y = 1.02 + wy * 0.34;
    ja.r[0].set(6.75 - 0.03, y, 1.5);
    ja.r[1].set(7.25 + 0.03, y, 1.5);
  };
};

/* ---------- dzwonnica i pociąg ---------- */
O.dzwon = Q => {
  Q.tlo('wieza', {
    key: { p: [9.5, 6, 9], t: [7, 2.4, 1], c: '#ffd9a8', i: 110, a: 0.5, n: 1, d: 18 },
    pt: { p: [6.1, 1.7, 1.6], c: '#ffb060', i: 6, d: 5, fl: 1 },
    hemi: ['#6a7a9a', '#2c241c', 0.8]
  });
  const d = Q.gr(7, 4.95, 1.2),
    P = [
      [0.05, 0],
      [0.2, -0.05],
      [0.27, -0.2],
      [0.31, -0.5],
      [0.38, -0.75],
      [0.52, -0.95],
      [0.53, -1.0],
      [0.47, -0.98],
      [0.33, -0.74],
      [0.27, -0.5],
      [0.22, -0.2],
      [0.02, -0.1]
    ].map(p => new THREE.Vector2(...p));
  Q.add(new THREE.LatheGeometry(P, 36), mat('#9a6f30', 0.35, 0.85), 0, -0.2, 0, { do: d }).material.side = THREE.DoubleSide;
  Q.bx(0.9, 0.16, 0.16, DREW(), 0, -0.1, 0, { do: d });
  const se = Q.gr(0, -0.4, 0, { do: d });
  Q.cy(0.02, 0.02, 0.7, STAL(), 0, -0.35, 0, { do: se, n: 8 });
  Q.add(new THREE.SphereGeometry(0.075, 14, 10), STAL(), 0, -0.74, 0, { do: se });
  const ram = Q.gr(0, -0.1, 0, { do: d });
  Q.bx(0.95, 0.05, 0.05, DREW(), 0.6, 0, 0.14, { do: ram });
  const li = Q.cy(0.014, 0.014, 1, mat('#a08a58', 0.9), 0, 0, 0, { n: 7 }),
    l2 = Q.cy(0.014, 0.014, 1, mat('#a08a58', 0.9), 0, 0, 0, { n: 7 }),
    ja = Q.ja(7.62, 1.24, -PI / 2);
  ja.pies = [1, 1];
  ja.r = [v3(), v3()];
  ja.cialo = u => {
    const k = clamp(1 - Q.a * 2.2, 0, 1);
    u.chest.rotation.set(0.05 + k * 0.4, 0, 0);
    u.hd.rotation.set(-0.3 + k * 0.3, 0, 0);
  };
  const fa = [0, 1, 2].map(() => Q.add(new THREE.TorusGeometry(0.6, 0.012, 6, 50), swieci('#ffcf70', 1.5), 7, 4.2, 1.3, { bez: 1 }));
  Q.kadr([7, 2.75, 1.1], 3.9, 5.0, [0.02, 0.0, 1]);
  const A = v3(),
    B = v3(),
    D = v3();
  return (dt, s) => {
    const a = ((s.v ?? 0.5) - 0.5) * 2;
    d.rotation.z = a * 0.62;
    se.rotation.z = -a * 0.35 + (Q.a < 0.4 && Q.ok ? sin(Q.a * 30) * 0.3 : 0);
    d.updateMatrixWorld(true);
    A.set(1.0, -0.1, 0.14);
    d.localToWorld(A).sub(Q.g.position);
    const k =
        Q.a < 0.7 && Q.n
          ? kl(Q.a, [
              [0, 0],
              [0.18, 1],
              [0.7, 0]
            ])
          : 0,
      y = 1.72 - k * 0.72 + a * 0.12;
    B.set(7.28, y + 0.14, 1.26);
    D.set(7.3, 0.12, 1.28);
    Q.miedzy(li, B, A);
    Q.miedzy(l2, D, B);
    ja.r[0].set(7.28, y, 1.26);
    ja.r[1].set(7.28, y + 0.16, 1.26);
    fa.forEach((q, i) => {
      const u = Q.a * 1.1 - i * 0.16;
      q.visible = Q.n > 0 && Q.ok && u > 0 && u < 1;
      q.scale.setScalar(0.9 + u * 2);
    });
  };
};
O.pociag = Q => {
  Q.tlo('plener', { key: { p: [3, 5, 9], t: [7, 1.4, 1], c: '#ffdcb0', i: 62, a: 0.6, n: 1, d: 18 }, hemi: ['#7a8aa8', '#3c3828', 1] });
  const wa = Q.gr(),
    br = mat('#6a3222', 0.85),
    cz = CIEM();
  Q.bx(7, 0.16, 1.1, cz, 5.2, 1.0, 0.2, { do: wa });
  Q.bx(6.4, 2.1, 1.0, br, 4.6, 2.15, 0.15, { do: wa });
  for (let i = 0; i < 12; i++) Q.bx(0.03, 2.1, 0.02, mat('#4a2116', 0.9), 1.6 + i * 0.55, 2.15, 0.66, { do: wa });
  Q.bx(0.9, 0.05, 1.0, DREW(), 8.25, 1.1, 0.2, { do: wa });
  Q.cy(0.022, 0.022, 1.5, STAL(), 8.05, 1.9, 0.72, { do: wa, n: 8 });
  Q.cy(0.02, 0.02, 1.0, STAL(), 8.68, 1.6, 0.66, { do: wa, n: 8 });
  const KO = [];
  for (const x of [3.2, 4.3, 6.6, 7.7]) {
    const q = Q.gr(x, 0.52, 0.75, { do: wa });
    Q.cy(0.42, 0.42, 0.1, STAL(), 0, 0, 0, { do: q, r: [PI / 2, 0, 0], n: 28 });
    for (let i = 0; i < 3; i++) Q.bx(0.72, 0.06, 0.03, cz, 0, 0, 0.06, { do: q, r: [0, 0, (i * PI) / 3] });
    KO.push(q);
  }
  Q.bx(20, 0.1, 0.07, STAL(), 10, 0.06, 0.8);
  const PO = [];
  for (let i = 0; i < 26; i++) PO.push({ q: Q.bx(0.24, 0.07, 1.7, DREW(), 0, 0.02, 0.5), x: i * 0.77, s: 20 });
  for (let i = 0; i < 2; i++) {
    const g = Q.gr(0, 0, 2.5);
    Q.cy(0.09, 0.07, 5, DREW(), 0, 2.5, 0, { do: g, n: 9 });
    Q.bx(1.3, 0.08, 0.08, DREW(), 0, 4.6, 0, { do: g });
    PO.push({ q: g, x: i * 13 + 4, s: 26, slup: 1 });
  }
  const ziel = [mat('#3e4a26', 0.95), mat('#56602e', 0.95), mat('#6a6a38', 0.95)];
  for (let i = 0; i < 30; i++) {
    const q = Q.add(new THREE.IcosahedronGeometry(0.16 + R() * 0.3, 1), ziel[i % 3], 0, 0.06, i % 3 ? 1.7 + R() * 2.1 : -1.5 - R());
    q.scale.y = 0.7;
    PO.push({ q, x: R() * 22, s: 22 });
  }
  const ja = Q.ja(8.25, 0.52, 0.5);
  ja.y = 1.12;
  ja.r = [v3(8.05, 2.45, 0.74), v3(8.64, 2.0, 0.66)];
  ja.cialo = u => {
    const k = clamp(1 - Q.a * 2.5, 0, 1);
    u.hips.position.y -= 0.04 + k * 0.12;
    u.chest.rotation.set(0.15 + k * 0.3, 0, 0);
  };
  Q.kadr([7.6, 1.6, 1.0], 4.6, 2.7, [0.3, 0.1, 1]);
  let sk = 0,
    b = 0;
  return (dt, s) => {
    const V = 7;
    for (const p of PO) {
      p.x -= V * dt;
      if (p.x < -3) p.x += p.s + 3;
      p.q.position.x = p.x;
    }
    for (const k of KO) k.rotation.z += (V / 0.42) * dt;
    wa.position.y = Math.abs(sin(Q.t * 9)) * 0.012;
    if (s.koniec) {
      if (!sk) {
        sk = 1;
        b = 2.4;
      }
      ja.luz = 1;
      b -= 9.8 * dt;
      ja.y = Math.max(0, ja.y + b * dt);
      if (ja.y > 0) ja.z += dt * 2.6;
      ja.x -= dt * (ja.y > 0 ? 1 : 2.4);
      ja.poza = ja.y > 0 ? { crouch: 1 } : { down: 1 };
      if (ja.y === 0 && sk === 1) {
        sk = 2;
        Q.pyl(ja.x, 0.1, ja.z, 24, '#6a7a3a', 1.1, 0.03);
      }
    }
  };
};
