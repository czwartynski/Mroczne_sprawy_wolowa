// Fizyka jazdy: przyczepność i poślizg, zawieszenie, charakter pojazdów, obroty po zderzeniu, lot potrąconych, ślady opon, woda spod kół, skrzynki i kanki.
import * as THREE from 'three';
import { mergeGeometries } from './lib/addons/utils/BufferGeometryUtils.js';
import * as W from './world.js';
import * as C from './core.js';
import { S } from './audio.js';
import { lampy } from './ruch.js';
const { G, clamp, dist } = C,
  R = Math.random,
  { sin, cos, abs, hypot, sign, PI } = Math;
/* a przyspieszenie, h hamulce, s szybkość kierownicy, z zwrotność, g przyczepność boczna, mk miękkość zawieszenia, tl tłumienie, kol jednoślad */
const Z0 = { a: 1, h: 1, s: 1, z: 1, g: 1, mk: 1, tl: 1 },
  CHAR = {
    warszawa: { a: 0.92, h: 0.95, s: 0.9, z: 0.96, g: 0.97, mk: 1.25, tl: 0.85 },
    syrena: { a: 0.85, h: 0.95, s: 1.2, z: 1.14, g: 1.02, mk: 0.95 },
    mo: { a: 1.08, h: 1.05, mk: 1.15 },
    nysa: { a: 0.78, h: 0.85, s: 0.82, z: 0.92, g: 0.85, mk: 1.35, tl: 0.75 },
    ciezarowka: { a: 0.5, h: 0.62, s: 0.55, z: 0.72, g: 0.82, mk: 0.75, tl: 0.7 },
    straz: { a: 0.62, h: 0.7, s: 0.6, z: 0.74, g: 0.85, mk: 0.75, tl: 0.75 },
    autobus: { a: 0.45, h: 0.6, s: 0.5, z: 0.62, g: 0.85, mk: 1, tl: 0.6 },
    motor: { a: 1.35, h: 1.1, s: 1.35, z: 1.12, g: 1, mk: 0.6, kol: 1 },
    rower: { a: 0.55, h: 0.75, s: 1.5, z: 1.25, g: 1, mk: 0.3, kol: 1 },
    ciagnik: { a: 0.5, h: 0.8, s: 0.6, z: 0.95, g: 1.1, mk: 0.3 },
    furmanka: { a: 0.4, h: 0.6, s: 0.5, z: 0.85, g: 1, mk: 0.5 }
  };
CHAR.taxi = CHAR.warszawa;
CHAR.sanit = CHAR.nysa;
const ch = c => ({ ...Z0, ...CHAR[c.type] });
const PAM = {};
const D_ = c => (PAM[c.type] ||= ch(c));
/* przyczepność: mokry asfalt, mokry bruk, śnieg */
export const przycz = c => (W.U.uSnow.value > 0.5 ? 0.55 : W.jezdnia[W.idx(c.x, c.z)] === 2 ? 0.84 : 1) * (c.flak ? 0.75 : 1);
const LAT = 14.5; // m/s² w bok przy pełnej przyczepności

C.Car.prototype.drive = function (th, st, br, dt, boost = 1) {
  if (!dt) return;
  const D = D_(this),
    u = this.m.userData,
    P = przycz(this),
    mx = (u.vm || (this.type === 'mo' ? 25 : this.type === 'syrena' ? 20 : 23)) * boost;
  let v = this.v,
    vl = this.vl || 0;
  const v0 = v;
  if (th > 0) v += 8.2 * boost * D.a * Math.max(-0.3, 1 - Math.max(0, v) / mx) * (P < 0.6 ? 0.7 : 1) * (v < 0 ? 2 : 1) * dt;
  else if (th < 0) v += (v > 0 ? -17 * D.h * Math.max(0.45, P) : v > -6 ? -6 * D.a : 0) * dt;
  v -= v * 0.32 * (th > 0 ? D.a : 1) * dt;
  if (br) v -= clamp(v, -1, 1) * Math.min(abs(v) / dt, (5.5 + abs(v) * 0.32) * Math.max(0.5, P)) * dt;
  this.sl = (this.sl || 0) + (st - (this.sl || 0)) * Math.min(1, dt * 6 * D.s * Math.max(0.6, P));
  const av = abs(v),
    lim = LAT * D.g * P;
  let tr = this.sl * Math.min(1, av / 5) * (1.75 - Math.min(av, 26) * 0.035) * D.z * sign(v) * (br ? 1.45 : 1);
  const chce = av * abs(tr),
    max = lim * (br ? 2.2 : 1.22);
  if (chce > max) tr *= max / chce; /* koła przednie też mają dość: auto jedzie szerzej */
  if (u.bez && this.type === 'rower' && av > 0.4 && av < 2.4) tr += sin(G.time * 3.1) * 0.16 * (1 - av / 2.4);
  const w = tr + (this.wr || 0),
    d = w * dt,
    c1 = cos(d),
    s1 = sin(d);
  const nv = v * c1 + vl * s1;
  vl = vl * c1 - v * s1;
  v = nv;
  if (!br && abs(d) < 0.3) v += (sign(v0) || 1) * Math.min(0.02, abs(v) * (1 - c1));
  const tr0 = lim * (br && av > 3 ? 0.3 : abs(vl) > 1 ? 0.85 : 1) * dt;
  vl -= clamp(vl, -tr0, tr0);
  const mb = (br ? 1.5 : 0.55) * Math.max(2, abs(v));
  vl = clamp(vl, -mb, mb);
  v -= sign(v) * Math.min(abs(v), abs(vl) * 0.22 * dt);
  this.wr = (this.wr || 0) * Math.exp(-dt * 2.6);
  if (abs(this.wr) < 0.03) this.wr = 0;
  this.ham = (th < 0 && v > 5) || (br && av > 4) ? 1 : 0;
  this.v = v;
  this.vl = abs(vl) < 0.02 ? 0 : vl;
  this.rusz(this.yaw + d, dt);
};

/* ---------- zderzenie dwóch aut: pęd, masa i ramię siły ---------- */
const pred = c => {
  const s = sin(c.yaw),
    k = cos(c.yaw),
    v = c.v || 0,
    l = c.vl || 0;
  return [s * v + k * l + (c.ix || 0), k * v - s * l + (c.iz || 0)];
};
G.predk = pred;
const dodaj = (c, x, z, w) => {
  c.wr = clamp((c.wr || 0) + w, -4.2, 4.2);
  if (c === G.p.car) {
    const s = sin(c.yaw),
      k = cos(c.yaw);
    c.v += x * s + z * k;
    c.vl = (c.vl || 0) + x * k - z * s;
  } else {
    c.ix = (c.ix || 0) + x;
    c.iz = (c.iz || 0) + z;
    const m = hypot(c.ix, c.iz);
    if (m > 13) {
      c.ix *= 13 / m;
      c.iz *= 13 / m;
    }
  }
};
/* n: wersor od c do o; pc, po: punkt styku względem środków */
G.zderz = (c, o, nx, nz, f, pc, po) => {
  const mc = c.m.userData.masa || 1,
    mo = o.m.userData.masa || 1,
    J = (1.18 * f * mc * mo) / (mc + mo),
    mom = (q, m, p, s) => {
      const u = q.m.userData;
      return (s * J * (p[1] * nx - p[0] * nz)) / ((m * (u.L * u.L + u.W * u.W)) / 2.2);
    };
  dodaj(o, (nx * J) / mo, (nz * J) / mo, mom(o, mo, po, 1));
  dodaj(c, (-nx * J) / mc, (-nz * J) / mc, mom(c, mc, pc, -1) * 0.7);
  if (o.ai && f > 2.5) {
    o.osz = Math.min(1.7, 0.3 + f * 0.13);
    if (o.ai !== 'chase') o.v *= 0.4;
  }
};
/* auta, które ktoś uderzył: toczą się i obracają, aż opony złapią bruk; 1 = kierowca jeszcze nie panuje nad kierownicą */
G.odrzuc = (c, dt) => {
  if (c === G.p.car) {
    c.ix = c.iz = 0;
    return;
  }
  if (c.ix || c.iz || c.wr) {
    const m = hypot(c.ix || 0, c.iz || 0),
      P = przycz(c),
      x = c.x + (c.ix || 0) * dt,
      z = c.z + (c.iz || 0) * dt,
      y = c.yaw + (c.wr || 0) * dt;
    if (!c.hit(x, z, y)) {
      c.x = x;
      c.z = z;
      c.yaw = y;
    } else if (!c.hit(x, z, c.yaw)) {
      c.x = x;
      c.z = z;
      c.wr *= -0.2;
    } else {
      if (m > 2) c.bum(m * 0.8, 1);
      c.ix = (c.ix || 0) * -0.2;
      c.iz = (c.iz || 0) * -0.2;
      c.wr = (c.wr || 0) * -0.3;
    }
    const q = m ? Math.max(0, m - 8.5 * P * dt) / m : 0;
    c.ix = (c.ix || 0) * q;
    c.iz = (c.iz || 0) * q;
    c.wr = (c.wr || 0) * Math.exp(-dt * 2.4 * P);
    if (hypot(c.ix, c.iz) < 0.06) c.ix = c.iz = 0;
    if (abs(c.wr) < 0.04) c.wr = 0;
  }
  if (c.osz > 0) {
    c.osz -= dt;
    c.v *= Math.exp(-dt * 2.2);
    return 1;
  }
  return 0;
};

/* ---------- zawieszenie: nurkuje, przysiada, kładzie się na zakręcie, podskakuje na krawężniku ---------- */
const sprez = (o, k, cel, ks, tl, dt) => {
  const v = k + 'v';
  o[v] = (o[v] || 0) + ((cel - (o[k] || 0)) * ks - (o[v] || 0) * tl) * dt;
  o[k] = (o[k] || 0) + o[v] * dt;
};
G.buja = (c, dt) => {
  const m = c.m,
    u = m.userData;
  if (!dt) return;
  if (dist(c, G.p) > 70) {
    c.py = c.yaw;
    c.pv2 = c.v;
    return;
  }
  const D = D_(c),
    n = dt > 0.026 ? 2 : 1,
    h = dt / n;
  m.rotation.order = 'YXZ';
  const dv = clamp((c.v - (c.pv2 ?? c.v)) / dt, -30, 30),
    dy = clamp(C.angd(c.py ?? c.yaw, c.yaw) / dt, -4, 4);
  c.pv2 = c.v;
  c.py = c.yaw;
  c.ax = (c.ax || 0) + (dv - (c.ax || 0)) * Math.min(1, dt * 9);
  c.ay = (c.ay || 0) + (dy * c.v - (c.ay || 0)) * Math.min(1, dt * 9);
  const av = abs(c.v),
    J = W.jezdnia,
    i0 = W.idx(c.x + sin(c.yaw) * u.L * 0.7, c.z + cos(c.yaw) * u.L * 0.7),
    i1 = W.idx(c.x - sin(c.yaw) * u.L * 0.7, c.z - cos(c.yaw) * u.L * 0.7),
    p = J[i0] > 0,
    t = J[i1] > 0;
  if (av > 2.2) {
    const k = Math.min(1, av / 12);
    if (c.kp !== undefined && c.kp !== p) {
      c.bpv = (c.bpv || 0) - (p ? -0.5 : 0.75) * k * (D.kol ? 0.6 : 1);
      c.byv = (c.byv || 0) + 0.75 * k;
      if (c === G.p.car) {
        S.kraw(k);
        if (k > 0.75) G.shake = Math.max(G.shake || 0, 0.05);
      }
    }
    if (c.kt !== undefined && c.kt !== t) {
      c.bpv = (c.bpv || 0) + (t ? -0.5 : 0.75) * k * (D.kol ? 0.6 : 1);
      c.byv = (c.byv || 0) + 0.5 * k;
      if (c === G.p.car) S.kraw(k * 0.7);
    }
  }
  c.kp = p;
  c.kt = t;
  const br = J[i0] === 2 ? 1 : p ? 0.25 : 1.3,
    dr = av > 0.5 ? br * Math.min(1, av / 9) : 0;
  let rol = D.kol ? -clamp(Math.atan(c.ay / 9.8) * 0.85, -0.62, 0.62) : clamp(c.ay * 0.0036 * D.mk, -0.085, 0.085);
  if (c.type === 'rower' && av > 0.4 && av < 2.4) rol += sin(G.time * 3.1) * 0.07;
  const pit = clamp(-c.ax * (D.kol ? 0.003 : 0.0044) * D.mk, -0.07, 0.08);
  for (let i = 0; i < n; i++) {
    sprez(c, 'bp', pit + (R() - 0.5) * dr * 0.05, 95 / D.mk, 9 * D.tl, h);
    sprez(c, 'br', rol + (D.kol ? 0 : (R() - 0.5) * dr * 0.05), D.kol ? 120 : 85 / D.mk, (D.kol ? 20 : 8) * D.tl, h);
    sprez(c, 'by', 0, 160, 10 * D.tl, h);
  }
  c.by = clamp(c.by, -0.05, 0.16);
  m.rotation.x = c.bp;
  m.rotation.z = c.br;
  m.position.y += c.by;
  if (!D.kol)
    for (const w of u.wheels) {
      const y0 = (w.userData.y0 ??= w.position.y);
      w.position.y = y0 + w.position.z * c.bp - w.position.x * c.br - c.by * 0.75;
    }
  if (abs(c.v) + abs(c.vl || 0) > 3) opony(c, u, av, dt);
};

/* ---------- ślady gumy i woda spod kół ---------- */
let sl = null,
  si = 0,
  wo = null,
  wi = 0,
  pisk = 0;
const KR = [],
  MW = 110,
  M4 = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  V = new THREE.Vector3(),
  J1 = new THREE.Vector3(1, 1, 1);
function slad(x, z, yaw, l) {
  if (!sl) {
    const g = new THREE.PlaneGeometry(0.15, 1);
    g.rotateX(-PI / 2);
    sl = new THREE.InstancedMesh(
      g,
      new THREE.MeshBasicMaterial({ color: '#08080a', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
      420
    );
    sl.count = 0;
    sl.frustumCulled = false;
    sl.renderOrder = 1;
    C.scene.add(sl);
  }
  sl.setMatrixAt(si, M4.compose(V.set(x, 0.025, z), Q.setFromEuler(E.set(0, yaw, 0)), J1.set(1, 1, l)));
  si = (si + 1) % 420;
  sl.count = Math.max(sl.count, si || 420);
  sl.instanceMatrix.needsUpdate = true;
  J1.set(1, 1, 1);
}
function krople(c, n, sila, bok) {
  if (!wo) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 32;
    const x = cv.getContext('2d'),
      g = x.createRadialGradient(16, 16, 1, 16, 16, 15);
    g.addColorStop(0, '#fffc');
    g.addColorStop(1, '#fff0');
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MW * 3).fill(-9), 3));
    wo = new THREE.Points(
      q,
      new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), color: '#8f9aa4', size: 0.42, transparent: true, opacity: 0.2, depthWrite: false })
    );
    wo.frustumCulled = false;
    wo.layers.set(1);
    C.scene.add(wo);
    for (let i = 0; i < MW; i++) KR.push({ t: 9 });
  }
  const u = c.m.userData,
    [vx, vz] = pred(c),
    sn = W.U.uSnow.value > 0.5;
  wo.material.color.set(sn ? '#c6ccd4' : W.U.uDay.value > 0.5 ? '#a4adb5' : '#59636e');
  for (let i = 0; i < n; i++) {
    const s = R() < 0.5 ? 1 : -1,
      w = u.W * 0.85 * s,
      l = -u.L * 0.62,
      k = KR[(wi = (wi + 1) % MW)];
    k.x = c.x + sin(c.yaw) * l + cos(c.yaw) * w;
    k.z = c.z + cos(c.yaw) * l - sin(c.yaw) * w;
    k.y = 0.12;
    k.vx = vx * 0.35 + cos(c.yaw) * (s * 0.8 + bok) + (R() - 0.5);
    k.vz = vz * 0.35 - sin(c.yaw) * (s * 0.8 + bok) + (R() - 0.5);
    k.vy = (0.7 + R() * 1.4) * sila;
    k.t = 0;
  }
}
function opony(c, u, av, dt) {
  const D = D_(c),
    ja = c === G.p.car,
    pos = abs(c.vl || 0),
    wir = hypot(c.ix || 0, c.iz || 0) > 2.5,
    slz = pos > 1.3 || (c.ham && av > 6) || wir,
    mroz = W.U.uSnow.value > 0.5;
  if (u.bez) return;
  if (slz && W.idx(c.x, c.z) >= 0) {
    c.sm = (c.sm || 0) + hypot(...pred(c)) * dt;
    if (c.sm > 0.5) {
      const l = Math.min(1.4, c.sm + 0.12),
        [vx, vz] = pred(c),
        y = Math.atan2(vx, vz);
      c.sm = 0;
      for (const s of D.kol ? [0] : [1, -1])
        for (const e of pos > 1.3 && !wir ? [-0.6] : [-0.6, 0.6])
          slad(c.x + sin(c.yaw) * u.L * e + cos(c.yaw) * u.W * 0.82 * s, c.z + cos(c.yaw) * u.L * e - sin(c.yaw) * u.W * 0.82 * s, y, l);
    }
    if (ja && (pisk -= dt) < 0) {
      pisk = 0.075;
      S.pisk(Math.min(1, 0.25 + pos * 0.09), mroz);
    }
  } else c.sm = 0;
  if (av > 6 && (ja || dist(c, G.p) < 30) && G.q !== 0) {
    c.kr = (c.kr || 0) + dt * (av * 1.1 + pos * 7);
    const n = c.kr | 0;
    c.kr -= n;
    if (n) krople(c, Math.min(6, n), Math.min(1.3, av / 16), sign(c.vl || 0) * Math.min(3, pos * 0.6));
  }
}
function kropleKrok(dt) {
  if (!wo) return;
  const a = wo.geometry.attributes.position;
  let z = 0;
  for (let i = 0; i < MW; i++) {
    const k = KR[i];
    if (k.t > 1) {
      if (a.array[i * 3 + 1] > -5) a.setY(i, -9);
      continue;
    }
    k.t += dt * 1.9;
    k.vy -= 5.5 * dt;
    k.x += k.vx * dt;
    k.z += k.vz * dt;
    k.y += k.vy * dt;
    if (k.y < 0.02) k.t = 2;
    a.setXYZ(i, k.x, k.t > 1 ? -9 : k.y, k.z);
    z++;
  }
  wo.visible = z > 0 && !G.p.indoor;
  a.needsUpdate = true;
}

/* ---------- potrąceni: lekko odpycha, mocno rzuca tam, dokąd jechało auto ---------- */
const LOT = new Set();
G.rzut = (a, vx, vz, vy) => {
  a.lot = { vx, vz, vy, y: 0.05, o: 0, k: a.m.userData.kd < 0 ? -1 : 1 };
  a.kx = a.kz = 0;
  LOT.add(a);
};
G.potrac = (c, a) => {
  const [vx, vz] = pred(c),
    v = hypot(vx, vz);
  if (v < 2.2 || G.time - (a.potT ?? -9) < 0.8) return;
  a.potT = G.time;
  const nx = vx / v,
    nz = vz / v,
    bx = a.x - c.x,
    bz = a.z - c.z,
    bok = clamp(bx * nz - bz * nx, -1, 1),
    m = Math.min(1.25, 0.8 + (c.m.userData.masa || 1) * 0.15),
    q = a.m.userData,
    przod = cos(a.yaw - Math.atan2(-nx, -nz)) > 0;
  q.kd = q.odk = przod ? 1 : -1;
  q.ods = sign(bok) || 1;
  if (v < 6.2 || (c.m.userData.masa || 1) < 0.3) {
    a.hurt(v * 3, 1);
    q.od = 0.8;
    a.kx = (a.kx || 0) + (nx + nz * bok) * v * 0.9;
    a.kz = (a.kz || 0) + (nz - nx * bok) * v * 0.9;
    a.chw = 0.9;
    if (a.kind !== 'guard') C.crime(a.kind === 'mo' ? 3 : 1, a.x, a.z, 'potrącenie');
    if (!a.down && a.kind === 'ped' && a.st !== 'fight') {
      a.st = 'flee';
      a.fl = 6;
    }
    C.s.town -= 1;
    c.v *= 0.9;
    return;
  }
  a.hurt(100, 1);
  if (a.down) {
    const k = Math.min(8.5, v * 0.52) * m;
    G.rzut(a, (nx + nz * bok * 0.35) * k, (nz - nx * bok * 0.35) * k, Math.min(3.4, 1 + v * 0.13));
    a.yaw = Math.atan2(-nx, -nz) + (przod ? 0 : PI) + bok * 0.5;
  }
  c.v *= 1 - 0.1 / (c.m.userData.masa || 1);
  c.byv = (c.byv || 0) + 0.4;
  if (c === G.p.car) {
    S.crash(0.3);
    G.shake = Math.max(G.shake || 0, 0.12);
  }
  if (a.kind !== 'guard') C.crime(a.kind === 'mo' ? 4 : 2, a.x, a.z, 'potrącenie');
  C.s.town -= 3;
};
function lotKrok(dt) {
  for (const a of LOT) {
    const l = a.lot;
    if (!l || a.dead) {
      LOT.delete(a);
      continue;
    }
    const nx = a.x + l.vx * dt,
      nz = a.z + l.vz * dt;
    if (W.free(nx, nz, 0.3)) {
      a.x = nx;
      a.z = nz;
    } else {
      if (hypot(l.vx, l.vz) > 2) S.thud();
      l.vx *= -0.18;
      l.vz *= -0.18;
    }
    l.vy -= 9.8 * dt;
    l.y += l.vy * dt;
    const wp = l.y > 0;
    if (!wp) {
      l.y = 0;
      if (l.vy < -1.6) {
        S.thud();
        l.vy *= -0.22;
        l.vx *= 0.7;
        l.vz *= 0.7;
      } else l.vy = 0;
      const v = hypot(l.vx, l.vz),
        k = v ? Math.max(0, v - 6.5 * dt) / v : 0;
      l.vx *= k;
      l.vz *= k;
    }
    a.y = l.y + 0.16;
    a.pose.lot = wp ? 1 : 0;
    if (hypot(l.vx, l.vz) < 0.1 && !wp) {
      a.y = 0;
      a.lot = null;
      a.pose.lot = 0;
      LOT.delete(a);
    }
  }
}

/* ---------- auto to nie mgła: pieszy obchodzi karoserię, gracz się po niej ślizga ---------- */
G.omin = (a, dt) => {
  if (a.inCar || a.lot || a.y > 0.5 || a.x > 1340 || (a !== G.p && (!a.m.visible || dist(a, G.p) > 95))) return;
  /* latarnia: obejście bokiem */ if (!a.down)
    for (const [x, z] of lampy(a.x, a.z)) {
      const dx = a.x - x,
        dz = a.z - z,
        q = hypot(dx, dz);
      if (q >= 0.38 || q < 0.001) continue;
      const st = a !== G.p && a.v > 0.1 ? a.v * dt * 0.8 : 0,
        X = x + (dx / q) * 0.38 - (dz / q) * st,
        Z = z + (dz / q) * 0.38 + (dx / q) * st;
      if (W.free(X, Z, 0.18)) {
        a.x = X;
        a.z = Z;
      }
    }
  for (const c of G.cars) {
    const dx = a.x - c.x,
      dz = a.z - c.z;
    if (abs(dx) > 5.5 || abs(dz) > 5.5) continue;
    const u = c.m.userData,
      s = sin(c.yaw),
      k = cos(c.yaw),
      f = dx * s + dz * k,
      l = dx * k - dz * s,
      L = u.L + 0.26,
      B = u.W + 0.24;
    if (abs(f) >= L || abs(l) >= B || (a.down && abs(c.v) > 1)) continue;
    let nf = f,
      nl = l;
    const bok = B - abs(l) < L - abs(f);
    if (bok) nl = (sign(l) || 1) * B;
    else nf = (sign(f) || 1) * L;
    const ix = a !== G.p && a.v > 0.1 && !a.down;
    if (ix) {
      /* obejście: wzdłuż boku do bliższego końca, potem prosto */ if (!a.ob || a.ob.c !== c || G.time - a.ob.t > 0.6) {
        const t = a.path?.[0],
          h = t ? (t[0] - c.x) * s + (t[1] - c.z) * k : 0,
          w = t ? (t[0] - c.x) * k - (t[1] - c.z) * s : 0;
        if (t && abs(h) < L + 0.3 && abs(w) < B + 0.3) a.path.shift();
        a.ob = { c, f: sign(abs(h) > L ? h : abs(f) > L * 0.35 ? f : h || f) || 1, l: sign(w || l) || 1 };
      }
      a.ob.t = G.time;
      if (bok) nf += a.ob.f * a.v * dt;
      else nl += a.ob.l * a.v * dt;
    }
    const x = c.x + s * nf + k * nl,
      z = c.z + k * nf - s * nl;
    if (W.free(x, z, 0.22)) {
      a.x = x;
      a.z = z;
    } else if (ix && a.ob) {
      a.ob.f *= -1;
      a.ob.l *= -1;
    }
  }
};

/* ---------- skrzynki i kanki na chodnikach: lekkie, więc latają ---------- */
const RZ = [],
  TY = [];
const kol = (g, c) => {
  g = g.index ? g.toNonIndexed() : g;
  const q = new THREE.Color(c),
    n = g.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) q.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
};
function rzeczy() {
  const b = (w, h, d, x, y, z, c) => {
      const g = new THREE.BoxGeometry(w, h, d);
      g.translate(x, y, z);
      return kol(g, c);
    },
    cy = (r, r2, h, y, c) => {
      const g = new THREE.CylinderGeometry(r, r2, h, 12);
      g.translate(0, y, 0);
      return kol(g, c);
    };
  const sk = [];
  for (const s of [1, -1])
    for (let i = 0; i < 3; i++)
      sk.push(b(0.56, 0.09, 0.02, 0, -0.15 + i * 0.13, 0.19 * s, i % 2 ? '#6b5334' : '#5d482c'), b(0.02, 0.09, 0.38, 0.27 * s, -0.15 + i * 0.13, 0, '#64502f'));
  sk.push(b(0.54, 0.02, 0.36, 0, -0.19, 0, '#4b3a24'));
  for (const x of [1, -1]) for (const z of [1, -1]) sk.push(b(0.04, 0.38, 0.04, x * 0.25, 0, z * 0.165, '#54412a'));
  const ka = [
    cy(0.15, 0.16, 0.42, -0.07, '#8d9296'),
    cy(0.085, 0.15, 0.09, 0.185, '#84898d'),
    cy(0.085, 0.085, 0.07, 0.265, '#8d9296'),
    cy(0.1, 0.1, 0.03, 0.31, '#a5abae'),
    b(0.03, 0.14, 0.03, 0.17, 0.12, 0, '#767b7f'),
    b(0.03, 0.14, 0.03, -0.17, 0.12, 0, '#767b7f')
  ];
  const rg = W.rng(1962),
    KA = { secondary: 1, tertiary: 1, residential: 1, living_street: 1 },
    M = [[], []];
  let acc = 20;
  for (const r of W.roads)
    if (KA[r.c])
      for (let i = 2; i < r.P.length; i += 2) {
        const ax = r.P[i - 2],
          az = r.P[i - 1],
          dx = r.P[i] - ax,
          dz = r.P[i + 1] - az,
          l = hypot(dx, dz) || 1;
        for (; acc < l; acc += 26 + rg() * 34) {
          const s = rg() < 0.5 ? 1 : -1,
            o = r.w / 2 + 1.35,
            x = ax + (dx * acc) / l - (dz / l) * s * o,
            z = az + (dz * acc) / l + (dx / l) * s * o,
            n = rg() < 0.4 ? 2 : 1,
            t = rg() < 0.62 ? 0 : 1;
          if (hypot(x - 470, z - 90) > 420) continue;
          for (let j = 0; j < n; j++) {
            const X = x + (dx / l) * j * 0.62,
              Z = z + (dz / l) * j * 0.62;
            if (M[t].length < 80 && W.free(X, Z, 0.45) && !W.jezdnia[W.idx(X, Z)] && !W.doorsAll.some(d => hypot(d.x - X, d.z - Z) < 2.4))
              M[t].push([X, Z, rg() * 6.3]);
          }
        }
        acc -= l;
      }
  [
    [sk, 0.2],
    [ka, 0.29]
  ].forEach(([g, h], t) => {
    const im = new THREE.InstancedMesh(mergeGeometries(g), W.propMat, Math.max(1, M[t].length));
    im.frustumCulled = false;
    im.count = M[t].length;
    C.scene.add(im);
    TY.push(im);
    M[t].forEach(([x, z, y], i) => {
      const r = { t, i, h, x0: x, z0: z, y0: y, x, z, y: h, yaw: y, a: 0, os: 0, vx: 0, vy: 0, vz: 0, w: 0, akt: 0 };
      RZ.push(r);
      ustaw(r);
    });
  });
}
const Q2 = new THREE.Quaternion(),
  OS = new THREE.Vector3();
function ustaw(r) {
  Q.setFromAxisAngle(OS.set(0, 1, 0), r.yaw);
  Q2.setFromAxisAngle(OS.set(cos(r.os), 0, -sin(r.os)), r.a);
  TY[r.t].setMatrixAt(r.i, M4.compose(V.set(r.x, r.y, r.z), Q2.multiply(Q), J1.set(1, 1, 1)));
  TY[r.t].instanceMatrix.needsUpdate = true;
}
const kopnij = (r, vx, vz, vy) => {
  r.vx = vx;
  r.vz = vz;
  r.vy = vy;
  r.os = Math.atan2(vx, vz);
  r.w = Math.min(11, 2 + hypot(vx, vz) * 1.1);
  r.akt = 1;
  r.rusz = 1;
  r.nT = G.time;
  if (r.t) S.kanka(Math.min(1, hypot(vx, vz) / 9));
  else S.deska(Math.min(1, hypot(vx, vz) / 9));
};
let rT = 0;
function rzeczyKrok(dt) {
  const p = G.p;
  if (p.indoor) return;
  const c = p.car,
    blisko = RZ.filter(r => abs(r.x - p.x) < 34 && abs(r.z - p.z) < 34),
    A = G.cars.filter(q => dist(q, p) < 40 && hypot(...pred(q)) > 1);
  for (const r of blisko) {
    if (G.time - (r.nT ?? -9) > 0.35 && r.y < 1) {
      for (const q of A) {
        const u = q.m.userData,
          dx = r.x - q.x,
          dz = r.z - q.z,
          s = sin(q.yaw),
          k = cos(q.yaw);
        if (abs(dx * s + dz * k) < u.L + 0.28 && abs(dx * k - dz * s) < u.W + 0.25) {
          const [vx, vz] = pred(q),
            v = hypot(vx, vz),
            b = (dx * k - dz * s) * 1.6;
          kopnij(r, vx * 1.08 + k * b, vz * 1.08 - s * b, 1 + v * 0.16);
          if (q === c) {
            q.v *= 0.985;
            if (v > 6) G.halas?.(r.x, r.z, 9, 'stluczka', 1);
          }
          break;
        }
      }
      if (!c && p.v > 1 && !(p.y > 0.5) && hypot(r.x - p.x, r.z - p.z) < 0.55) kopnij(r, sin(p.yaw) * p.v * 0.75, cos(p.yaw) * p.v * 0.75, p.v > 4 ? 0.9 : 0.2);
    }
    if (!r.akt) continue;
    const nx = r.x + r.vx * dt,
      nz = r.z + r.vz * dt;
    if (W.solidAt(nx, nz) > r.y) {
      r.vx *= -0.3;
      r.vz *= -0.3;
      r.w *= 0.5;
    } else {
      r.x = nx;
      r.z = nz;
    }
    r.vy -= 9.8 * dt;
    r.y += r.vy * dt;
    r.a += r.w * dt;
    const lez = Math.round(r.a / (PI / 2)),
      hh = lez % 2 ? (r.t ? 0.16 : 0.2) : r.h;
    if (r.y < hh) {
      r.y = hh;
      if (r.vy < -1.5) {
        r.vy *= -0.33;
        r.w *= 0.7;
        if (r.t) S.kanka(0.3);
        else S.deska(0.3);
      } else {
        r.vy = 0;
        const v = hypot(r.vx, r.vz),
          q = v ? Math.max(0, v - 5 * dt) / v : 0;
        r.vx *= q;
        r.vz *= q;
        r.w *= Math.exp(-dt * 6);
        r.a += ((lez * PI) / 2 - r.a) * Math.min(1, dt * 9);
        if (v < 0.05 && abs(r.a - (lez * PI) / 2) < 0.01) {
          r.akt = 0;
          r.a = (lez * PI) / 2;
        }
      }
    }
    ustaw(r);
  }
  if ((rT -= dt) < 0) {
    rT = 4;
    for (const r of RZ)
      if (r.rusz && hypot(r.x - p.x, r.z - p.z) > 95 && hypot(r.x0 - p.x, r.z0 - p.z) > 95) {
        Object.assign(r, { x: r.x0, z: r.z0, y: r.h, yaw: r.y0, a: 0, rusz: 0, akt: 0 });
        ustaw(r);
      }
  }
}
export function setupFizyka() {
  rzeczy();
  G.rzeczy = RZ;
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    lotKrok(dt);
    rzeczyKrok(dt);
    kropleKrok(dt);
  };
}
