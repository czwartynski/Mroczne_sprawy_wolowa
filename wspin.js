// Wspinaczka: skok, chwyt krawędzi, podciąganie, zsuwanie, rynny i dachy. Gracz dostaje wysokość p.y; reszta świata zostaje na ziemi.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { ui, toast, $ } from './ui.js';
import { S } from './audio.js';
import { animate } from './people.js';
const { G, lvl, xp, clamp, pickR, dist } = C,
  s = () => C.s,
  GR = 17;
/* o: stan ruchu; lot, wisi, rynna, wciaga; bez stanu i p.y=0 = zwykły chód */
let o = null;
const K = c => G.keys[c];
export const stan = () => o?.st || (G.p.y > 0.05 ? 'dach' : '');
const H = (x, z) => (G.p.indoor ? (W.solidAt(x, z) ? 99 : 0) : W.wys(x, z));
const wejscie = () => {
  const p = G.p;
  let ix = (K('KeyD') || K('ArrowRight') ? 1 : 0) - (K('KeyA') || K('ArrowLeft') ? 1 : 0),
    iz = (K('KeyW') || K('ArrowUp') ? 1 : 0) - (K('KeyS') || K('ArrowDown') ? 1 : 0),
    mx = 0,
    mz = 0,
    mv = 0;
  const an = G.an;
  if (ix || iz || an) {
    p.path = [];
    const a = Math.sin(G.camYaw),
      b = Math.cos(G.camYaw),
      jx = an ? an.x : ix,
      jz = an ? an.y : iz;
    mx = -a * jz + b * jx;
    mz = -b * jz - a * jx;
    const l = Math.hypot(mx, mz);
    mx /= l;
    mz /= l;
    mv = 1;
  } else if (p.path.length) {
    const t = p.path[0],
      dx = t[0] - p.x,
      dz = t[1] - p.z,
      l = Math.hypot(dx, dz);
    if (l < 0.4) p.path.shift();
    else {
      mx = dx / l;
      mz = dz / l;
      mv = 1;
    }
  }
  return { ix, iz, mx, mz, mv, run: K('ShiftLeft') || K('ShiftRight') || p.runTo };
};
const poza = (dt, st, v = 0, y = 0) => {
  const p = G.p;
  p.m.rotation.y = p.yaw;
  animate(p.m, dt, v, st);
  p.m.position.set(p.x, p.y + y, p.z);
};
/* co może wypaść przy złym lądowaniu; leży tam, gdzie spadło, przez dwie minuty */
const LUZ = ['papierosy', 'carmeny', 'butelka', 'czekolada', 'naboje', 'srut', 'wodka', 'piwo', 'bandaz', 'film', 'chleb', 'kawa'];
function zgub() {
  const p = G.p,
    L = LUZ.filter(k => C.has(k)),
    zl = Math.min(s().money, (5 + Math.random() * 20) | 0),
    k = L.length && Math.random() < 0.7 ? pickR(L) : zl > 2 ? 'zl' : null;
  if (!k) return;
  if (k === 'zl') s().money -= zl;
  else C.give(k, -1);
  const T = p.y > 0.5 ? (G.naDachu ||= []) : G.spots,
    do_ = G.time + 120,
    q = {
      x: p.x,
      z: p.z,
      y: p.y,
      r: 2,
      pri: 1,
      label: 'Podnieś, co wypadło',
      when: () => {
        if (G.time < do_) return 1;
        usun();
        return 0;
      },
      fn: () => {
        usun();
        if (k === 'zl') C.cash(zl, 'z powrotem w kieszeni');
        else C.give(k);
        S.tick();
      }
    },
    usun = () => {
      const i = T.indexOf(q);
      if (i >= 0) T.splice(i, 1);
    };
  T.push(q);
  setTimeout(() => toast('Coś wypadło ci z kieszeni i brzęknęło obok'), 500);
}
/* luźna dachówka: hałas, okna, czasem patrol */
function dachowka(bieg) {
  if (Math.random() > (bieg ? 0.075 : 0.018) * (1 - lvl('skr') * 0.1)) return;
  const p = G.p;
  p.v *= 0.25;
  S.crash(0.35);
  G.shake = 0.12;
  toast(pickR(['Dachówka zjechała spod buta i pękła na bruku', 'Rynna zadzwoniła na całe podwórze', 'Gołębie poderwały się wszystkie naraz']));
  setTimeout(() => S.crash(0.5), 600);
  G.halas?.(p.x, p.z, bieg ? 30 : 20, 'krzyk');
}
const lad = (v, rol, h) => {
  if (rol) {
    const p = G.p;
    v *= 0.62;
    o = { st: 'przew', t: 0, f: [Math.sin(p.yaw), Math.cos(p.yaw)] };
    S.step(1.1);
    xp('skr', 2);
  }
  if (v > 8.5 && !G.p.indoor) {
    if (!rol && Math.random() < 0.4) zgub();
    G.halas?.(G.p.x, G.p.z, h > 2 ? 24 : 15, 'krzyk');
  }
  const p = G.p;
  if (v > 11.5) {
    const b = (v - 11.5) * 9;
    S.thud();
    if (b > 95 - lvl('skr') * 4) toast('Bruk nie wybacza');
    C.damage(b);
    G.shake = 0.4;
  } else if (v > 5) S.step(1.3);
  p.noise = v > 7 ? 14 : 5;
};
/* skok z miejsca albo z rozbiegu */
export function skacz() {
  const p = G.p;
  if (p.car || ui.open || G.photo || G.foto || p.carry) return;
  if (o?.st === 'wisi') {
    const w = wejscie(),
      f = [Math.sin(p.yaw), Math.cos(p.yaw)];
    if (w.iz < 0) {
      if (p.st < 10) return;
      p.st -= 10;
      p.yaw += Math.PI;
      o = { st: 'lot', vx: -f[0] * 5, vz: -f[1] * 5, vy: 6.2, max: p.y };
      return S.step(1);
    }
    if (w.ix) {
      if (p.st < 10) return;
      p.st -= 10;
      o = { st: 'lot', vx: -f[1] * w.ix * 4.2, vz: f[0] * w.ix * 4.2, vy: 5, max: p.y, bok: p.yaw, od: G.time };
      return S.step(1);
    }
    return wciagnij();
  }
  if (o?.st === 'lot') {
    o.rol = G.time;
    if (!(o.kraw && G.time - o.kraw < 0.16)) return;
    o = null;
  }
  if (o?.st === 'rynna') {
    const n = o.n;
    o = { st: 'lot', vx: n[0] * 3.2, vz: n[1] * 3.2, vy: 4, max: 0 };
    p.yaw = Math.atan2(n[0], n[1]);
    return;
  }
  if (o) return;
  if (p.st < 8) return;
  p.st -= p.indoor ? 0 : 8;
  const w = wejscie(),
    sp = p.v > 4.5 ? 6.1 : p.v > 0.8 ? 3.6 : w.mv ? 2.4 : 0,
    a = w.mv ? Math.atan2(w.mx, w.mz) : p.yaw;
  if (w.mv) p.yaw = a;
  /* niska przeszkoda tuż przed nosem: od razu na górę */
  o = { st: 'lot', vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, vy: p.indoor ? 4 : 6.6, max: p.y || 0, chw: 0 };
  p.cr = false;
  S.step(0.8);
}
function chwyt() {
  /* krawędź w zasięgu rąk przed graczem */
  const p = G.p,
    f = [Math.sin(p.yaw), Math.cos(p.yaw)];
  for (const d of [0.45, 0.8]) {
    const h = H(p.x + f[0] * d, p.z + f[1] * d),
      r = h - p.y;
    if (h < 90 && r > 0.5 && r < 2.55) return { h, f, d };
  }
  return null;
}
function przypnij(q) {
  const p = G.p;
  /* ustaw się prostopadle do najbliższej ściany */ const L = [];
  for (let a = 0; a < 16; a++) {
    const x = Math.sin(a * 0.3927),
      z = Math.cos(a * 0.3927);
    if (Math.abs(H(p.x + x * 0.7, p.z + z * 0.7) - q.h) < 1.1) L.push([x, z]);
  }
  if (L.length) {
    const x = L.reduce((a, b) => a + b[0], 0),
      z = L.reduce((a, b) => a + b[1], 0);
    if (Math.hypot(x, z) > 0.3) p.yaw = Math.atan2(x, z);
  }
  o = { st: 'wisi', h: q.h, t: 0 };
  p.y = q.h - 1.95;
  p.v = 0;
  S.step(1.2);
}
function wciagnij() {
  const p = G.p,
    f = [Math.sin(p.yaw), Math.cos(p.yaw)];
  for (const d of [0.7, 1, 1.35]) {
    const x = p.x + f[0] * d,
      z = p.z + f[1] * d,
      h = H(x, z);
    if (h < 90 && h > p.y + 0.3) {
      o = { st: 'wciaga', t: 0, x0: p.x, y0: p.y, z0: p.z, x, y: h, z };
      xp('skr', 1);
      return;
    }
  }
  o = { st: 'lot', vx: 0, vz: 0, vy: 0, max: p.y };
}
export function spadaj() {
  const p = G.p;
  o = { st: 'lot', vx: 0, vz: 0, vy: 0, max: p.y, pusc: 1 };
}
/* zwraca 1, gdy przejmuje ruch */
export function ruch(dt) {
  const p = G.p;
  p.y ??= 0;
  if (!o && p.y < 0.05) {
    p.y = 0;
    if ((!p.indoor && ((p.gx = p.x), (p.gz = p.z)), !p.path.length)) {
    }
    return 0;
  }
  p.noise = 0;
  const w = wejscie();
  p.cd -= dt;
  if (o?.st === 'lot') {
    o.vy -= GR * dt;
    if (w.mv && o.bok === undefined) {
      o.vx += w.mx * 4 * dt;
      o.vz += w.mz * 4 * dt;
      const l = Math.hypot(o.vx, o.vz);
      if (l > 6.4) {
        o.vx *= 6.4 / l;
        o.vz *= 6.4 / l;
      }
      if (l > 0.5) p.yaw += C.angd(p.yaw, Math.atan2(o.vx, o.vz)) * Math.min(1, dt * 6);
    }
    const nx = p.x + o.vx * dt,
      nz = p.z + o.vz * dt,
      r = 0.3,
      wall = (x, z) => {
        for (const [a, b] of [
          [r, 0],
          [-r, 0],
          [0, r],
          [0, -r]
        ])
          if (H(x + a, z + b) > p.y + 0.45) return 1;
        return 0;
      };
    /* z rozbiegu, przodem do muru: jeden krok po ścianie */ const krok = () => {
      if (o.odb || p.indoor || p.v < 4 || o.vy < -5.5 || o.bok !== undefined) return 0;
      if (!wall(p.x + Math.sin(p.yaw) * 0.4, p.z + Math.cos(p.yaw) * 0.4)) return 0;
      o.odb = 1;
      o.vy = Math.max(o.vy, 5 + lvl('skr') * 0.12);
      S.step(1.4);
      return 1;
    };
    if (!wall(nx, nz) || (wall(p.x, p.z) && H(nx, nz) <= p.y + 0.45)) {
      p.x = nx;
      p.z = nz;
    } else if (krok()) {
      o.vx *= 0.2;
      o.vz *= 0.2;
    } else if (!wall(nx, p.z)) {
      p.x = nx;
      o.vz = 0;
    } else if (!wall(p.x, nz)) {
      p.z = nz;
      o.vx = 0;
    } else {
      o.vx *= 0.2;
      o.vz *= 0.2;
    }
    if (!o.pusc && !p.indoor && o.vy < 3.5 && !(o.bok !== undefined && G.time - o.od < 0.22)) {
      const q = chwyt();
      if (q) {
        if (q.h - p.y < 1.1) {
          p.y = Math.max(p.y, q.h - 1);
          return (wciagnij(), 1);
        }
        return (przypnij(q), 1);
      }
    }
    p.y += o.vy * dt;
    o.max = Math.max(o.max, p.y);
    const h = H(p.x, p.z);
    if (h < 90 && p.y <= h && o.vy <= 0) {
      const v = -o.vy;
      p.y = h;
      p.v = Math.hypot(o.vx, o.vz);
      const rol = v > 6.5 && G.time - (o.rol ?? -9) < 0.38;
      o = null;
      lad(v, rol, h);
      if (h < 0.05) p.y = 0;
      if (!W.free(p.x, p.z, 0.33) && !p.y) [p.x, p.z] = W.nearFree(p.x, p.z);
    } else if (p.y < -0.5) {
      p.y = 0;
      o = null;
      [p.x, p.z] = W.nearFree(p.x, p.z);
    }
    poza(dt, { skok: o ? (o.vy > 0 ? 1 : -1) : 0 });
    return 1;
  }
  if (o?.st === 'przew') {
    o.t += dt / 0.52;
    const t = Math.min(1, o.t),
      a = t * 6.283,
      v = 4.6 * (1 - t * 0.5) * dt,
      nx = p.x + o.f[0] * v,
      nz = p.z + o.f[1] * v,
      h = H(nx, nz);
    if (h < 90 && Math.abs(h - p.y) < 0.6 && (p.y > 0.5 || W.free(nx, nz, 0.33))) {
      p.x = nx;
      p.z = nz;
      p.y = h;
    }
    poza(dt, { przew: 1 });
    p.m.rotation.x = a;
    p.m.position.y += 0.5 - 0.5 * Math.cos(a);
    p.m.position.x -= Math.sin(a) * 0.5 * o.f[0];
    p.m.position.z -= Math.sin(a) * 0.5 * o.f[1];
    if (t >= 1) {
      o = null;
      p.m.rotation.x = 0;
      if (p.y < 0.05) p.y = 0;
    }
    return 1;
  }
  if (o?.st === 'wciaga') {
    o.t += dt / 0.62;
    const t = Math.min(1, o.t),
      a = Math.min(1, t / 0.65),
      b = Math.max(0, (t - 0.55) / 0.45);
    p.y = o.y0 + (o.y - o.y0) * a * (2 - a);
    p.x = o.x0 + (o.x - o.x0) * b;
    p.z = o.z0 + (o.z - o.z0) * b;
    if (t >= 1) {
      o = null;
      p.y = H(p.x, p.z);
      if (p.y > 90) p.y = 0;
    }
    poza(dt, o ? (t < 0.5 ? { wisi: 1 } : { crouch: 1 }) : {});
    return 1;
  }
  if (o?.st === 'wisi') {
    o.t += dt;
    p.st = Math.max(0, p.st - dt * 5);
    if (p.st <= 0) {
      toast('Palce puściły');
      spadaj();
      return 1;
    }
    if (K('KeyS') || K('ArrowDown') || K('ControlLeft')) {
      if (o.t > 0.25) {
        spadaj();
        return 1;
      }
    }
    if (((K('KeyW') || K('ArrowUp')) && o.t > 0.3) || (p.path.length && o.t > 0.5)) {
      wciagnij();
      return 1;
    }
    if (w.ix) {
      const f = [Math.sin(p.yaw), Math.cos(p.yaw)],
        q = w.ix * 1.25 * dt,
        x = p.x - f[1] * q,
        z = p.z + f[0] * q,
        h = H(x + f[0] * 0.8, z + f[1] * 0.8);
      if (Math.abs(h - o.h) < 0.5 && H(x, z) < p.y + 0.5) {
        p.x = x;
        p.z = z;
        o.t = Math.max(o.t, 0.3);
      }
    }
    poza(dt, { wisi: 1 });
    return 1;
  }
  if (o?.st === 'rynna') {
    const R = o.r,
      d = K('KeyS') || K('ArrowDown') || o.dol ? -1 : 1,
      stoi = K('KeyA') || K('KeyD');
    if (!stoi) {
      p.y += d * (d > 0 ? 2.1 + lvl('skr') * 0.15 : 3.4) * dt;
      o.f = (o.f || 0) + dt * 7;
      if ((o.k = (o.k || 0) - dt) < 0) {
        o.k = 0.42;
        S.step(0.5);
      }
    }
    if (K('KeyS')) o.dol = 0;
    if (p.y <= 0 && d < 0) {
      p.y = 0;
      o = null;
      [p.x, p.z] = W.nearFree(p.x, p.z);
      poza(dt, {});
      return 1;
    }
    if (p.y >= R.h - 1.6) {
      p.y = R.h - 1.6;
      o = { st: 'wisi', h: R.h, t: 0.1 };
      wciagnij();
    }
    poza(dt, { wspin: 1, faza: o?.f || 0 });
    return 1;
  }
  /* chodzenie po dachu */
  const sp = !w.mv ? 0 : p.cr ? 1.5 : w.run && p.st > 0 ? 5.6 : 2.7;
  if (w.run && w.mv) p.st -= dt * 4;
  else p.st = Math.min(100, p.st + dt * 14);
  p.v += (sp - p.v) * Math.min(1, dt * 9);
  if (w.mv) {
    p.yaw += C.angd(p.yaw, Math.atan2(w.mx, w.mz)) * Math.min(1, dt * 11);
    const go = (x, z) => {
      const h = H(x, z);
      if (h > 90 || h > p.y + 0.62) return 0;
      if (h < p.y - 0.7) {
        if (w.run && !p.path.length) {
          p.x = x;
          p.z = z;
          o = { st: 'lot', vx: w.mx * p.v, vz: w.mz * p.v, vy: 0, max: p.y, kraw: G.time };
          return 2;
        }
        if (!p.kr || G.time - p.kr > 12) {
          p.kr = G.time;
          toast('Krawędź. Skok: spacja, w dół: E');
        }
        p.path = [];
        return 0;
      }
      p.x = x;
      p.z = z;
      p.y = h;
      return 1;
    };
    const q = p.v * dt;
    go(p.x + w.mx * q, p.z + w.mz * q) || go(p.x + w.mx * q, p.z) || go(p.x, p.z + w.mz * q);
  } else if (!o) {
    const h = H(p.x, p.z);
    if (h < 90) p.y = h;
  }
  p.stepT = (p.stepT || 0) + p.v * dt;
  if (p.stepT > 1.4) {
    p.stepT = 0;
    S.step(p.cr ? 0.25 : 0.7);
    if (!p.cr && p.y > 2) dachowka(w.run);
  }
  if (p.y < 0.05 && !o) p.y = 0;
  poza(dt, { crouch: p.cr }, p.v);
  return 1;
}

/* ---------- rynny, dachowe schowki ---------- */
export const RYN = [];
const GO = [];
const wRynne = (r, dol) => {
  const p = G.p;
  p.path = [];
  p.cr = false;
  o = { st: 'rynna', r, n: [r.nx, r.nz], dol, f: 0 };
  p.x = r.x + r.nx * 0.42;
  p.z = r.z + r.nz * 0.42;
  p.yaw = Math.atan2(-r.nx, -r.nz);
  if (dol) p.y = r.h - 1.65;
  p.runTo = 0;
  p.goal = null;
};
/* co można zrobić na wysokości */
G.dachOpcje = () => {
  const p = G.p,
    L = [];
  if (o?.st === 'wisi') return [{ d: 0, x: p.x, z: p.z, label: 'Wciągnij się', fn: wciagnij }];
  if (o) return L;
  for (const r of RYN) {
    const d = Math.hypot(r.x - p.x, r.z - p.z);
    if (d < 2.2 && Math.abs(r.h - p.y) < 3) L.push({ d, x: r.x, z: r.z, label: 'Zejdź rynną', fn: () => wRynne(r, 1) });
  }
  for (const g of G.naDachu || []) {
    const d = Math.hypot(g.x - p.x, g.z - p.z);
    if (d < (g.r || 2) && Math.abs((g.y ?? p.y) - p.y) < 2.5 && (!g.when || g.when())) L.push({ d: d - 2, x: g.x, z: g.z, label: g.label, fn: g.fn });
  }
  if (p.y > 2) {
    const f = [Math.sin(p.yaw), Math.cos(p.yaw)];
    if (H(p.x + f[0] * 0.8, p.z + f[1] * 0.8) < p.y - 1.8)
      L.push({
        d: 1,
        x: p.x,
        z: p.z,
        label: 'Opuść się na rękach',
        fn: () => {
          const y = p.y;
          for (let d = 0.3; d < 1.1; d += 0.1)
            if (H(p.x + f[0] * d, p.z + f[1] * d) < y - 1.8) {
              p.x += f[0] * (d + 0.25);
              p.z += f[1] * (d + 0.25);
              break;
            }
          p.yaw += Math.PI;
          p.y = y - 1.95;
          o = { st: 'wisi', h: y, t: 0 };
        }
      });
  }
  return L.sort((a, b) => a.d - b.d);
};
G.rynny = L => {
  const p = G.p;
  if (p.indoor || p.car || o) return;
  for (const r of RYN) {
    const d = Math.hypot(r.x + r.nx * 0.5 - p.x, r.z + r.nz * 0.5 - p.z);
    if (d < 1.5) L.push({ d: d + 0.4, x: r.x, z: r.z, label: 'Wespnij się po rynnie', fn: () => wRynne(r, 0) });
  }
};
G.zejdz = () => {
  o = null;
  G.p.y = 0;
};
G.rynBlisko = () => {
  const p = G.p;
  let b = null,
    d = 9;
  for (const r of RYN) {
    const e = Math.abs(r.x - p.x) + Math.abs(r.z - p.z);
    if (e < d) {
      d = e;
      b = r;
    }
  }
  return b;
};
export function setupWspin() {
  const R = W.rng(77),
    dr = W.doorsAll;
  for (const b of W.buildings) {
    if (!b.dach || b.h > 15 || b.h < 3 || /wieza|karny|ratusz|zamek|dworzec|szpital|bank|komenda/.test(b.k)) continue;
    let best = null,
      m = -1;
    const n = b.P.length;
    for (let i = 0; i < n; i += 2) {
      const ax = b.P[i],
        az = b.P[i + 1],
        bx = b.P[(i + 2) % n],
        bz = b.P[(i + 3) % n],
        L = Math.hypot(bx - ax, bz - az);
      if (L < 3) continue;
      for (const t of [0.45 / L, 1 - 0.45 / L, 0.5]) {
        const x = ax + (bx - ax) * t,
          z = az + (bz - az) * t;
        let nx = (bz - az) / L,
          nz = (ax - bx) / L;
        if (W.budynek(x + nx * 0.4, z + nz * 0.4) === b) {
          nx = -nx;
          nz = -nz;
        }
        if (!W.free(x + nx * 0.9, z + nz * 0.9, 0.4) || W.budynek(x + nx * 0.5, z + nz * 0.5) || W.wys(x - nx * 0.9, z - nz * 0.9) > 90) continue;
        const dd = b.door ? Math.hypot(b.door.x - x, b.door.z - z) : 9,
          w = Math.min(dd, 8) + R() * 3 - (t === 0.5 ? 3 : 0);
        if (dd > 2.2 && w > m) {
          m = w;
          best = { x: x + nx * 0.1, z: z + nz * 0.1, nx, nz, h: b.h, b };
        }
      }
    }
    if (best) RYN.push(best);
  }
  const kw = new Map();
  for (const r of RYN) {
    const k = Math.floor(r.x / 100) + ',' + Math.floor(r.z / 100);
    kw.has(k) ? kw.get(k).push(r) : kw.set(k, [r]);
  }
  for (const L of kw.values()) {
    const m = W.prop(
      C.scene,
      (g, c) => {
        const k = c('#4a4e4c'),
          k2 = c('#3a3d3b');
        for (const r of L) {
          g.box(r.x, r.z, 0.13, 0.13, 0, r.h + 0.1, 0, k, 7);
          for (const q of [0.18, 0.5, 0.8]) g.box(r.x - r.nx * 0.04, r.z - r.nz * 0.04, 0.22, 0.22, r.h * q, r.h * q + 0.07, 0, k2, 7);
        }
      },
      false
    );
    m.geometry.computeBoundingSphere();
    W.lod.push([m, m.geometry.boundingSphere.center, 130]);
  }
  C.KEYS.Space = (f => () => {
    if (G.photo) return f?.();
    skacz();
  })(C.KEYS.Space);
}
