// Walka wręcz: seria ciosów, zamach, odrzut, zachwianie, garda z oddechem i odbiciem. Podmienia C.punch przez G.bij, ciosy wrogów idą przez G.oberwij.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { ui, toast } from './ui.js';
import { S } from './audio.js';
import './uspokoj.js';
const { G, lvl, xp, dist, angd, clamp } = C,
  R = Math.random;
const u = a => a.m.userData,
  zach = a => (a === G.p ? (G.p.ogl || 0) > 0 : (a.chw || 0) > 0);
/* odrzut: prędkość gaśnie, o mur można się jeszcze stuknąć */
const pchnij = (a, x, z, v) => {
  a.kx = (a.kx || 0) + x * v;
  a.kz = (a.kz || 0) + z * v;
};
/* reakcja ciała: od = siła 0..1, odk = +1 cios z przodu, -1 w plecy, ods = strona */
const drgnij = (a, z, sila, str, brzuch = 0) => {
  const q = u(a),
    x = a.x - z.x,
    y = a.z - z.z,
    l = Math.hypot(x, y) || 1,
    s = Math.sin(a.yaw),
    c = Math.cos(a.yaw);
  q.ox = (x * c - y * s) / l;
  q.oz = (x * s + y * c) / l;
  q.od = Math.min(1, sila);
  q.odk = q.oz < 0.2 ? 1 : -1;
  q.ods = str * q.odk;
  q.odb = brzuch && q.odk > 0 ? 1 : 0;
  q.kd = q.odk;
  a.padK = [x / l, y / l];
};
G.drgnij = (a, z, sila) => drgnij(a, z, sila, R() < 0.5 ? -1 : 1, R() < 0.2);
/* zdarzenia w czasie gry, a nie zegara: działają tak samo przy zwolnieniu i na wolnym telefonie */
const KOL = [],
  za = (t, f) => KOL.push([G.time + t, f]);
const cisz = a => {
  const q = u(a);
  q.zam = 0;
  a.zamT = 0;
};
/* cios gracza: 0 lewy, 1 prawy, 2 sierp; z rozpędu mocniej i z odrzutem */
G.bij = () => {
  const p = G.p;
  if (p.car || p.cd > 0 || p.ogl > 0 || p.y > 0.3 || ui.open || G.photo || p.carry) return;
  const T = G.time,
    seria = T - (p.ct ?? -9) < 1 ? ((p.cn ?? -1) + 1) % 3 : 0,
    bieg = p.v > 4.4,
    wr = G.wreczna?.() || null,
    slab = p.st < 9,
    n = wr?.id === 'lom' || bieg ? 2 : seria;
  p.cn = n;
  p.ct = T;
  p.st = Math.max(0, p.st - (bieg ? 15 : n === 2 ? 11 : 6));
  p.cd = (n === 2 ? 0.66 : 0.36) + (wr?.wolno || 0) + (slab ? 0.25 : 0);
  p.foe = 1;
  const q = u(p);
  q.cios = n;
  q.punch = 1;
  q.zw = 0;
  q.pk = n === 2 ? 0.38 : 0.31;
  q.nis = n < 2 && R() < 0.28;
  q.hak = wr?.id === 'lom' ? 2 : n === 2 && R() < 0.45 ? 1 : 0;
  S.tick(0.3);
  G.zamach?.();
  const near = () =>
    G.actors
      .filter(
        a =>
          !a.down &&
          !a.ghost &&
          !a.leader &&
          dist(a, p) < (bieg ? 2.6 : 1.95) &&
          (Math.abs(angd(p.yaw, Math.atan2(a.x - p.x, a.z - p.z))) < 1 || dist(a, p) < 1)
      )
      .sort((a, b) => (b.hostile ? 1 : 0) - (a.hostile ? 1 : 0) || dist(a, p) - dist(b, p))[0];
  const c = near();
  if (c) {
    p.yaw = Math.atan2(c.x - p.x, c.z - p.z);
    if (dist(c, p) > 1.1 && !p.indoor) pchnij(p, Math.sin(p.yaw), Math.cos(p.yaw), bieg ? 2.4 : 1.6);
  }
  za(n === 2 ? 0.19 : 0.12, () => {
    const t = near();
    if (!t || p.car) return;
    if (t.safe) return toast('Lepiej nie. Będzie potrzebny.');
    p.yaw = Math.atan2(t.x - p.x, t.z - p.z);
    const zza = Math.cos(t.yaw - p.yaw) > 0.45 && !t.hostile && t.st !== 'fight';
    let sila = (n === 2 ? 1.6 : n ? 1.05 : 0.85) * (bieg ? 1.25 : 1) * (slab ? 0.5 : 1) * (zza ? 1.7 : 1),
      dmg = (14 + lvl('walka') * 5 + (wr?.dmg || 0)) * sila;
    if (t.garT > 0 && !zza && n !== 2) {
      dmg *= 0.25;
      sila *= 0.3;
      S.thud();
      if (!(t.garN = (t.garN || 0) + 1) || t.garN > 3) t.garT = 0;
    } else {
      if (t.garT > 0) {
        t.garT = 0;
        toast('Sierp rozbija mu gardę');
      }
      t.garN = 0;
    }
    drgnij(t, p, 0.4 + sila * 0.42, n ? -1 : 1, q.nis);
    pchnij(t, Math.sin(p.yaw), Math.cos(p.yaw), sila * (t.zomo ? 0.8 : 2.1));
    if (sila > 1.3) {
      t.chw = Math.max(t.chw || 0, t.zomo ? 0.4 : 0.75);
      G.shake = Math.max(G.shake || 0, 0.1);
    } else if (sila > 0.6) t.chw = Math.max(t.chw || 0, 0.26);
    cisz(t);
    t.cd = Math.max(t.cd || 0, 0.5);
    const obcy = !wr && G.neutralny(t);
    t.hurt(dmg, 1);
    if (t.down) {
      pchnij(t, Math.sin(p.yaw), Math.cos(p.yaw), 1.6);
      G.wolno = 0.16;
    } else if ((t.kind === 'gang' || t.kind === 'mo' || t.st === 'fight') && !(t.garT > 0) && R() < 0.24 + (t.zomo ? 0.3 : 0)) t.garT = 0.9 + R();
    if (G.przypadek(t, obcy)) return;
    xp('walka', 4);
    G.onCios?.(t);
    if (wr && t.kind === 'ped') C.crime(2, t.x, t.z, 'napaść z narzędziem');
    po(t);
  });
};
/* skutki społeczne ciosu, jak dawniej w core.punch */
function po(t) {
  if (t.kind === 'mo') {
    C.crime(2, t.x, t.z);
    C.setStars(Math.max(2, G.stars));
  } else if (t.kind === 'gang') {
    t.hostile = 1;
    G.onGangHit?.(t);
  } else if (t.kind === 'guard') t.al = 1;
  else {
    C.crime(1, t.x, t.z, 'bójka');
    C.s.town -= 1;
    if (!t.down && t.st !== 'fight') {
      t.pose.fight = 0;
      if (t.nerve > 0.62 && !t.o.woman) t.st = 'fight';
      else {
        t.st = 'flee';
        t.fl = 8;
      }
    }
  }
}
/* cios wroga: zamach widać .34 s, dopiero potem ręka leci */
G.zamachnij = (a, dmg) => {
  if (a.zamT > 0 || a.chw > 0 || a.down) return;
  a.zamT = 0.34;
  a.zamD = dmg;
  a.zamN = R() < 0.3 ? 2 : R() < 0.4 ? 0 : 1;
  a.garT = 0;
  const q = u(a);
  q.cios = a.zamN;
  q.hak = 0;
  q.nis = a.zamN < 2 && R() < 0.2;
};
G.oberwij = (a, dmg, ciezki) => {
  const p = G.p;
  if (p.car) return;
  const twarz = Math.cos(p.yaw - Math.atan2(a.x - p.x, a.z - p.z)) > -0.1,
    g = garda() && twarz && !(p.ogl > 0);
  const od = G.time - (p.garOd ?? -9);
  if (g && od < 0.24) {
    S.crash(0.25);
    p.st = Math.min(100, p.st + 12);
    a.chw = 1.1;
    cisz(a);
    a.garT = 0;
    drgnij(a, p, 0.8, 1);
    pchnij(a, Math.sin(p.yaw), Math.cos(p.yaw), 2.4);
    p.cd = 0;
    G.wolno = 0.12;
    if (!G.odbN) {
      G.odbN = 1;
      toast('Odbicie. Jest otwarty, bij');
    }
    xp('walka', 6);
    return;
  }
  const x = p.x - a.x,
    z = p.z - a.z,
    l = Math.hypot(x, z) || 1;
  if (g) {
    p.st -= ciezki ? 26 : 13;
    S.thud();
    drgnij(p, a, ciezki ? 0.5 : 0.34, 0);
    pchnij(p, x / l, z / l, ciezki ? 2.2 : 1.1);
    if (p.st <= 0) {
      p.st = 0;
      p.ogl = 0.7;
      toast('Garda pękła. Złap oddech');
      C.damage(dmg * 0.6);
    } else C.damage(dmg * (ciezki ? 0.32 : 0.18));
    return;
  }
  drgnij(p, a, ciezki ? 1 : 0.7, a.zamN ? -1 : 1, u(a).nis);
  if (!p.indoor || 1) pchnij(p, x / l, z / l, ciezki ? 3.2 : 1.7);
  if (ciezki) p.ogl = Math.max(p.ogl || 0, 0.42);
  G.shake = Math.max(G.shake || 0, ciezki ? 0.22 : 0.12);
  C.damage(dmg);
};
export const garda = () => !!G.keys.KeyQ && !G.p.car && G.p.st > 0 && G.p.cd < 0.3 && G.p.y < 0.3;
/* ruch z odrzutu i czas zachwiania; zwraca 1, gdy postać nie panuje nad sobą */
function fiz(a, dt) {
  if (a.down && a.padK && u(a).dn < 0.7) {
    const [x, z] = a.padK,
      k = u(a).kd < 0 ? 1 : -1;
    a.yaw += angd(a.yaw, Math.atan2(x * k, z * k)) * Math.min(1, dt * 9);
  }
  if (a.kx || a.kz) {
    const v = Math.hypot(a.kx, a.kz),
      nx = a.x + a.kx * dt,
      nz = a.z + a.kz * dt;
    if (W.free(nx, nz, 0.3)) {
      a.x = nx;
      a.z = nz;
    } else {
      if (v > 2.2 && a !== G.p && !a.down) {
        S.thud();
        a.chw = Math.max(a.chw || 0, 0.7);
        a.hp -= 6;
        if (a.hp <= 0) a.ko(1);
      }
      a.kx = a.kz = 0;
    }
    const k = Math.exp(-dt * 6.5);
    a.kx *= k;
    a.kz *= k;
    if (v < 0.06) a.kx = a.kz = 0;
  }
  if (a !== G.p && a.garT > 0) a.garT -= dt;
  if (a.zamT > 0) {
    a.zamT -= dt;
    u(a).zam = 1 - Math.max(0, a.zamT) / 0.34;
    if (a.zamT <= 0) {
      const q = u(a);
      q.zam = 0;
      q.cios = a.zamN;
      q.punch = 1;
      q.zw = 1;
      q.pk = a.zamN === 2 ? 0.19 : 0.23;
      a.kx = (a.kx || 0) + Math.sin(a.yaw) * 1.2;
      a.kz = (a.kz || 0) + Math.cos(a.yaw) * 1.2;
      const p = G.p;
      if (!a.down && dist(a, p) < 1.95 && !p.car && p.y < 1.4)
        za(0.09, () => {
          if (!a.down && !a.dead && dist(a, p) < 2.05) G.oberwij(a, a.zamD * (a.zamN === 2 ? 1.5 : 1), a.zamN === 2);
        });
    }
  }
}
G.chwieje = (a, dt) => {
  fiz(a, dt);
  a.pose.garda = a.garT > 0;
  u(a).chw = a.chw > 0 ? 1 : 0;
  if (a.down || !(a.chw > 0)) return 0;
  a.chw -= dt;
  a.v = 0;
  a.pose.fight = 1;
  return 1;
};
/* praca nóg: krąży, podchodzi do ciosu, po ciosie odskakuje i nie włazi na kolegę */
G.kroki = (a, d, dt) => {
  const p = G.p;
  a.v = 0;
  a.yaw += angd(a.yaw, Math.atan2(p.x - a.x, p.z - a.z)) * Math.min(1, dt * 12);
  if (a.zamT > 0 || a.chw > 0 || p.car || p.indoor) {
    a.pose.krok = 0;
    return;
  }
  if (!(a.krT > 0)) {
    a.krT = 0.7 + R() * 1.3;
    a.krS = R() < 0.25 ? 0 : R() < 0.5 ? 1 : -1;
  }
  a.krT -= dt;
  const cel = a.cd > 0.4 ? 1.62 : 1.18,
    x = (a.x - p.x) / (d || 1),
    z = (a.z - p.z) / (d || 1);
  let vx = x * clamp((cel - d) * 4, -1.7, 1.7) - z * a.krS * 0.75,
    vz = z * clamp((cel - d) * 4, -1.7, 1.7) + x * a.krS * 0.75;
  for (const b of G.actors)
    if (b !== a && !b.down && b.pose.fight) {
      const l = dist(a, b);
      if (l < 1.1 && l > 0.01) {
        vx += ((a.x - b.x) / l) * 1.3;
        vz += ((a.z - b.z) / l) * 1.3;
      }
    }
  const nx = a.x + vx * dt,
    nz = a.z + vz * dt;
  if (W.free(nx, nz, 0.3)) {
    a.x = nx;
    a.z = nz;
  } else a.krS *= -1;
  a.pose.krok = Math.min(1, Math.hypot(vx, vz) / 1.1);
};
/* paski życia: nad przeciwnikiem tylko przy starciu z najwyżej trzema, własny zawsze; przy bójce ulicznej i zadymach sam własny */
let dom = null,
  mojT = 0,
  hp0 = 100;
const PV = new THREE.Vector3(),
  PS = [];
G.wrogowie = () => {
  const p = G.p;
  return G.actors.filter(
    a =>
      !a.dead &&
      !a.ghost &&
      !a.leader &&
      a.kind !== 'guard' &&
      dist(a, p) < 16 &&
      (((a.hostile || a.st === 'fight') && (a.kind !== 'mo' || G.time - (a.bitT ?? -99) < 8)) || G.time - (a.bitT ?? -99) < (a.down ? 1.1 : 5))
  );
};
G.paski = dt => {
  const p = G.p;
  if (!dom) {
    dom = document.createElement('div');
    dom.id = 'walka';
    dom.innerHTML = '<div id="mojez"><span>Zdrowie</span><div><i></i></div><div class="od"><i></i></div></div>' + '<div class="pz"><i></i></div>'.repeat(3);
    document.querySelector('#hud').append(dom);
    PS.push(...dom.querySelectorAll('.pz'));
  }
  if (p.hp < hp0 - 0.5) mojT = 6;
  hp0 = p.hp;
  mojT -= dt;
  const L = p.indoor ? [] : G.wrogowie(),
    tlum = G.bijatyka?.() || L.filter(a => !a.down).length > 3 || G.actors.filter(a => a.hostile && !a.down && dist(a, p) < 25).length > 3;
  if (L.some(a => dist(a, p) < 9 && !a.down) || (tlum && L.length) || G.bijatyka?.()) mojT = Math.max(mojT, 1.5);
  const on = mojT > 0 && !p.car;
  dom.classList.toggle('on', on);
  if (on) {
    const [z, o] = dom.querySelectorAll('#mojez i');
    z.style.width = clamp(p.hp, 0, 100) + '%';
    o.style.width = clamp(p.st, 0, 100) + '%';
    dom.classList.toggle('zle', p.hp < 30);
  }
  const w = innerWidth,
    h = innerHeight;
  PS.forEach((e, i) => {
    const a = !tlum && !p.car && !ui.open && L[i];
    if (!a) {
      if (e.style.display !== 'none') e.style.display = 'none';
      return;
    }
    a.hpM = Math.max(a.hpM || 40, a.hp);
    PV.set(a.x, a.down ? 0.75 : 2.06, a.z).project(C.cam);
    if (PV.z > 1 || Math.abs(PV.x) > 1) {
      e.style.display = 'none';
      return;
    }
    e.style.display = 'block';
    e.style.transform = `translate(${((PV.x * 0.5 + 0.5) * w - 32) | 0}px,${((-PV.y * 0.5 + 0.5) * h - 8) | 0}px)`;
    e.firstChild.style.width = clamp(a.hp / a.hpM, 0, 1) * 100 + '%';
  });
};
export function setupWalka() {
  const hu = C.Actor.prototype.hurt;
  C.Actor.prototype.hurt = function (n, by) {
    this.hpM = Math.max(this.hpM || 40, this.hp);
    if (by) this.bitT = G.time;
    return hu.call(this, n, by);
  };
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    const p = G.p;
    if (!p?.m) return;
    G.paski(dt);
    for (let i = KOL.length - 1; i >= 0; i--) if (KOL[i][0] <= G.time) KOL.splice(i, 1)[0][1]();
    if (p.car) {
      p.kx = p.kz = 0;
      return;
    }
    if (p.y < 0.3) fiz(p, dt);
    if (p.ogl > 0) p.ogl -= dt;
    const g = garda();
    if (!p.car && g && !p.gar) p.garOd = G.time;
    if (g && p.foe) p.st = Math.max(0, p.st - dt * 2.5);
    p.gar = g;
    u(p).chw = p.ogl > 0 ? 1 : 0;
  };
}
