// Duże akcje: pociąg z wypłatą, nocne wyścigi, przemyt i blokady, dzielnice, kapitan Zaręba, który pamięta.
import * as THREE from 'three';
import { POJ } from './pojazdy.js';
import * as W from './world.js';
import * as C from './core.js';
import { ui, ask, toast, picklock, lightsOut } from './ui.js';
import { S } from './audio.js';
import { PL, job, inH, roadNear, rep, CL } from './city.js';
import { takt, kieszen } from './gry.js';
import { at, postac, fail, drzwi } from './ulica.js';
import { osoba, town, minie, raz } from './zycie.js';
import { bitwa } from './akcja.js';
import { scena } from './watki.js';
import { O as LUD } from './story.js';
import { zdarz, zlep } from './swiat.js';
const { G, pickR, clamp, dist, lvl, xp, cash, has, give, rnd, angd } = C,
  s = () => C.s;
const los = v => Math.random() < clamp(v, 0.05, 0.95),
  pc = v => Math.round(clamp(v, 0.05, 0.95) * 100) + '%',
  ok_ = g => g === true || !!g?.ok,
  cz = () => G.trud?.('czas') || 1,
  bw = a => a?.catch?.(() => {});
const dolu = () => (PL.melina && s().mel ? { ...PL.melina.door, n: 'meliny' } : { ...at(PL.bar.door, 3, 3), n: 'baru Pod Bykiem' });

/* ================= pociąg ================= */
let T = null,
  tor = null;
const ROZKL = [10, 340, 560, 780, 990, 1200],
  WAG = [0, 11.4, 22.2, 33];
export const rozklad = () => ROZKL.map(m => `${String((m / 60) | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
const naTorze = q => {
  const { P, L } = tor;
  q = clamp(q, 0, L.at(-1));
  let i = 1;
  while (i < L.length - 1 && L[i] < q) i++;
  const a = i - 1,
    k = (q - L[a]) / (L[i] - L[a] || 1),
    x0 = P[a * 2],
    z0 = P[a * 2 + 1],
    x1 = P[i * 2],
    z1 = P[i * 2 + 1];
  return { x: x0 + (x1 - x0) * k, z: z0 + (z1 - z0) * k, yaw: Math.atan2(x1 - x0, z1 - z0) };
};
function sklad() {
  const mt = c => new THREE.MeshStandardMaterial({ color: c }),
    cz_ = mt('#17181a'),
    cr = mt('#6a1c14'),
    zi = mt('#2c3f34'),
    br = mt('#4a3524'),
    sz = mt('#5c5a55'),
    G_ = [],
    B = new THREE.BoxGeometry(1, 1, 1),
    K = new THREE.CylinderGeometry(1, 1, 1, 18);
  const b = (g, m, w, h, d, x, y, z) => {
      const q = new THREE.Mesh(B, m);
      q.scale.set(w, h, d);
      q.position.set(x, y, z);
      q.castShadow = true;
      g.add(q);
      return q;
    },
    c = (g, m, r, l, x, y, z, rx = 0, rz = 0) => {
      const q = new THREE.Mesh(K, m);
      q.scale.set(r, l, r);
      q.position.set(x, y, z);
      q.rotation.set(rx, 0, rz);
      q.castShadow = true;
      g.add(q);
      return q;
    };
  const kola = (g, L, r) => {
    for (const z of L) for (const e of [-1, 1]) c(g, cr, r, 0.14, e * 0.75, r + 0.1, z, 0, Math.PI / 2);
  };
  const lo = new THREE.Group();
  b(lo, cz_, 2.4, 0.35, 9.6, 0, 1.15, 0);
  c(lo, cz_, 0.85, 6, 0, 2.2, 1.4, Math.PI / 2);
  c(lo, sz, 0.87, 0.12, 0, 2.2, 4.4, Math.PI / 2);
  c(lo, cz_, 0.26, 1, 0, 3.4, 3.6);
  c(lo, cz_, 0.34, 0.16, 0, 3.95, 3.6);
  c(lo, cz_, 0.32, 0.5, 0, 3.2, 1.6);
  b(lo, zi, 2.6, 2.2, 2.4, 0, 2.4, -2.9);
  b(lo, cz_, 2.9, 0.14, 2.9, 0, 3.6, -2.9);
  b(lo, cr, 2.6, 0.5, 0.18, 0, 0.9, 4.9);
  kola(lo, [-3.4, -1.4, 0.4, 2.2], 0.72);
  kola(lo, [3.9], 0.42);
  const la = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.2, 2) }));
  la.position.set(0, 3.05, 4.55);
  lo.add(la);
  G_.push(lo);
  for (const [i, m] of [zi, br, zi].entries()) {
    const g = new THREE.Group();
    b(g, cz_, 2.4, 0.25, 9.8, 0, 1, 0);
    b(g, m, 2.7, 2.3, 9.6, 0, 2.25, 0);
    const d = c(g, sz, 1.42, 9.8, 0, 3.38, 0, Math.PI / 2);
    d.scale.set(1.42, 9.8, 0.42);
    kola(g, [-3.6, -2.2, 2.2, 3.6], 0.42);
    if (i === 1) {
      for (const e of [-1, 1]) {
        b(g, zi, 0.08, 1.9, 1.9, e * 1.38, 2.1, 0);
        b(g, sz, 0.1, 0.08, 1.7, e * 1.42, 2.1, 0);
      }
    } else {
      const o = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.66, 0.32) });
      for (let k = 0; k < 6; k++)
        for (const e of [-1, 1]) {
          const w = b(g, o, 0.05, 0.75, 0.95, e * 1.36, 2.55, -3.9 + k * 1.56);
          w.castShadow = false;
        }
    }
    G_.push(g);
  }
  const VM = W.lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), { key: 'pociag', snow: 1 });
  G_.forEach(g => {
    zlep(g, VM);
    g.visible = false;
    C.scene.add(g);
  });
  return G_;
}
const DYMP = [];
let dymT = null;
function dym(x, z) {
  if (DYMP.length > 26) return;
  if (!dymT) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const q = c.getContext('2d'),
      g = q.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,.8)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    q.fillStyle = g;
    q.fillRect(0, 0, 64, 64);
    dymT = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dymT, transparent: true, depthWrite: false, opacity: 0.4, color: '#8a8782' }));
  m.position.set(x, 4.3, z);
  C.scene.add(m);
  DYMP.push({ m, t: 0 });
}
/* stan: s = położenie czoła, v, faza jazda|stoi */
export function ruszPociag(od = tor.st - 330) {
  if (!T.G) T.G = sklad();
  T.on = 1;
  T.s = od;
  T.v = 15;
  T.stal = 0;
  T.trz = 0;
  T.G.forEach(g => (g.visible = true));
}
/* wjazd na stację z podanej odległości i odjazd na rozkaz (scena na peronie) */
export const staje = ile => {
  ruszPociag(tor.st - ile);
  T.odj = 0;
  T.v = Math.sqrt(ile * 2.4);
};
export const odjazd = () => {
  if (!T.on) return;
  T.s = tor.st;
  T.v = 0.6;
  T.odj = 1;
  S.whistle();
};
export const wagon = () => naTorze(T.s - WAG[2]);
function pociag(dt) {
  for (let i = DYMP.length; i--;) {
    const d = DYMP[i];
    d.t += dt;
    d.m.position.y += dt * 1.6;
    d.m.scale.setScalar(1.1 + d.t * 1.7);
    d.m.material.opacity = 0.42 * (1 - d.t / 2.6);
    if (d.t > 2.6) {
      C.scene.remove(d.m);
      d.m.material.dispose();
      DYMP.splice(i, 1);
    }
  }
  if (!T.on) {
    const m = s().t;
    if (T.m !== undefined && !G.hold)
      for (const q of ROZKL) {
        const a = (q - 36 + 1440) % 1440;
        if (T.m < a && m >= a && m - T.m < 5) ruszPociag();
      }
    T.m = m;
    return;
  }
  const st = tor.st,
    L = tor.L.at(-1);
  let cel = 16;
  if (!T.odj && T.s < st + 1) {
    cel = Math.min(16, Math.sqrt(Math.max(0, st - T.s) * 2.6));
    if (T.s > st - 0.4 || (T.v < 0.15 && T.s > st - 3)) {
      T.v = 0;
      cel = 0;
      T.stal += dt;
      if (T.stal > 32 && !T.trz) {
        T.odj = 1;
        S.whistle();
      }
    }
  }
  T.v += clamp(cel - T.v, -4 * dt, 1.5 * dt);
  T.s += T.v * dt;
  T.G.forEach((g, i) => {
    const q = naTorze(T.s - WAG[i]);
    g.position.set(q.x, 0, q.z);
    g.rotation.y = q.yaw;
    const d = dist(q, G.p);
    g.visible = d < 260 && T.s - WAG[i] > 0 && T.s < L - 1;
    if (d < 9 && !G.p.indoor && !T.w) {
      const S1 = Math.sin(q.yaw),
        C1 = Math.cos(q.yaw),
        dx = G.p.x - q.x,
        dz = G.p.z - q.z,
        wz = dx * S1 + dz * C1,
        bo = dx * C1 - dz * S1;
      if (Math.abs(wz) < 5.4 && Math.abs(bo) < 1.75) {
        const k = (bo < 0 ? -1 : 1) * 2.1,
          o = G.p.car || G.p;
        if (W.free(q.x + S1 * wz + C1 * k, q.z + C1 * wz - S1 * k, 0.3)) {
          o.x = q.x + S1 * wz + C1 * k;
          o.z = q.z + C1 * wz - S1 * k;
        }
        if (T.v > 3 && G.time - (T.bum || -9) > 2) {
          T.bum = G.time;
          S.crash(1);
          C.damage(34);
          if (G.p.car) {
            G.p.car.hp -= 60;
            G.stluczka?.(G.p.car, 13, 1);
          }
          toast('Pociąg nie ustępuje. Nie musi, ma rozkład');
        }
      }
    }
  });
  if ((T.dy = (T.dy || 0) - dt) < 0 && T.G[0].visible) {
    T.dy = T.v > 1 ? 0.16 : 0.5;
    const q = naTorze(T.s + 3.6 - 0.1);
    dym(q.x, q.z);
  }
  if (T.s >= L - 1) {
    T.on = 0;
    T.odj = 0;
    T.G.forEach(g => (g.visible = false));
  }
}
async function napad(a) {
  const n = s().poc || 0;
  if (s().day < n) return void (await ask(a.name, `Teraz w wagonie jeżdżą tylko pocztówki i komisja śledcza. Przyjdź za ${n - s().day} dni.`, ['Przyjdę'], a));
  const r = await ask(
    a.name,
    'O dwudziestej staje tu osobowy z wagonem pocztowym. Jedzie w nim wypłata dla trzech zakładów i jeden konwojent, który czyta tylko nagłówki.',
    [{ t: 'Ile to stoi?', s: 'napad na wagon pocztowy' }, { t: 'O której coś jedzie?' }, 'Lubię tylko patrzeć na pociągi'],
    a
  );
  if (r === 2) return;
  if (r === 1) return void (await ask(a.name, `Rozkład, proszę bardzo: ${rozklad().join(', ')}. Punktualnie, chyba że nie.`, ['Dziękuję'], a));
  await job(async f => {
    await ask(
      a.name,
      'Minutę, może trochę dłużej. Drzwi od strony peronu, zamek z tych na trzy zapadki. Uciekać radzę torami, bo tam milicyjna Warszawa nie wjedzie. Za torem stoi moja drezyna.',
      ['Czekamy na dwudziestą'],
      a
    );
    if (T.on) {
      T.on = 0;
      T.odj = 0;
      T.G.forEach(g => (g.visible = false));
    }
    await C.fade(() => {
      if (s().t > 1195) s().day++;
      s().t = 1194;
    });
    T.m = undefined;
    ruszPociag();
    T.trz = 1;
    f.clean.push(() => {
      T.trz = 0;
      T.w = 0;
      T.stal = 99;
      G.p.carry = 0;
    });
    f.goal('Pociąg wjeżdża. Nie stój na torach', naTorze(tor.st - WAG[2]));
    await f.until(() => T.v === 0 && T.s > tor.st - 4);
    S.whistle();
    const w = wagon(),
      S1 = Math.sin(w.yaw),
      C1 = Math.cos(w.yaw),
      D = W.places.dworzec.door,
      e = (D.x - w.x) * C1 - (D.z - w.z) * S1 > 0 ? 1 : -1,
      bok = (o, l) => ({ x: w.x + C1 * e * o + S1 * l, z: w.z - S1 * e * o + C1 * l }),
      dr = bok(2.5, 0);
    const k = postac(f, LUD.sok, bok(3.6, 9), 'Konwojent', { ghost: 1 });
    let kier = -1,
      al = 0,
      wykr = 0,
      czas = 85 * cz();
    k.script = (q, dt) => {
      if (wykr) {
        q.chase(G.p, 4.6, dt);
        if (dist(q, G.p) < 1.4 && (q.cio = (q.cio || 0) - dt) < 0) {
          q.cio = 1.4;
          q.m.userData.punch = 1;
          C.damage(9);
        }
        return;
      }
      const c = bok(3.6, kier * 11);
      q.step(c.x, c.z, 1.5, dt);
      if (dist(q, c) < 1) kier *= -1;
      const wid = q.sees(G.p, 15, 0.8);
      al = clamp(al + (wid ? dt * (G.p.cr ? 0.35 : 0.9) * (0.4 + G.p.vis) : -dt * 0.25), 0, 1.2);
      if (al > 1) {
        wykr = 1;
        C.setStars(3);
        toast('„Stój! Poczta Polska!”');
      }
    };
    const g0 = G.time;
    const lim = t =>
      f.until(() => {
        const l = czas - (G.time - g0);
        f.obj = `${t} (odjazd za ${Math.max(0, l | 0)} s${al > 0.4 && !wykr ? ', konwojent się rozgląda' : ''})`;
        if (l < 0) fail(f, 'Pociąg odjechał. Punktualnie, jak na złość');
        return dist(G.p, dr) < 1.9 && !G.p.car && (wykr || dist(k, dr) > 4 || !G.p.vis);
      });
    f.mk = [dr];
    await lim('Podkradnij się do środkowego wagonu, gdy konwojent odejdzie');
    if (!ok_(await picklock(lvl('wlam'), 3))) {
      C.setStars(2);
      fail(f, 'Zamek zgrzytnął na cały peron');
    }
    let wor = 0;
    S.good();
    for (;;) {
      const q = await ask('Wagon pocztowy', `Worki równo ułożone, każdy z plombą i z cudzym piątkiem w środku. Masz: ${wor}.`, [
        { t: 'Wyrzuć następny worek', s: `ryzyko ${Math.round((0.06 + wor * 0.07) * 100)}%`, off: wor > 4 },
        { t: 'Dość, uciekaj torami do drezyny', off: !wor },
        { t: 'Dość, zostań w wagonie i skocz za miastem', off: !wor, s: 'bez pościgu, za to z rozpędu' }
      ]);
      if (q === 1 || q === 2) {
        f.wyj = q;
        break;
      }
      wor++;
      czas -= 11;
      S.thud();
      if (!wykr && los(0.06 + (wor - 1) * 0.07 - 0.04)) {
        wykr = 1;
        C.setStars(3);
        toast('Konwojent skończył gazetę. „Stój! Poczta Polska!”');
      }
    }
    zdarz('pociag');
    s().poc = s().day + 3;
    serce(18);
    if (f.wyj === 1) {
      G.p.carry = 1;
      const c = naTorze(tor.st + 210),
        z = at(c, 1, 1);
      f.clean.push(() => {});
      f.goal(`Uciekaj torami do drezyny. Worki: ${wor}`, z);
      T.trz = 0;
      T.stal = 99;
      await f.until(() => dist(G.p, z) < 4);
      G.p.carry = 0;
      await C.fade(() => {
        const q = naTorze(tor.st + 760);
        C.tele(q.x + 5, q.z);
        C.setStars(Math.max(0, G.stars - 2));
        s().t += 8;
      });
      toast('Drezyna skrzypi, ale jedzie. Za plecami gwizdki robią się coraz mniejsze', 5000);
    } else {
      const p = G.p;
      T.w = 1;
      p.m.visible = false;
      T.trz = 0;
      T.stal = 99;
      k.kill();
      const v = new THREE.Vector3();
      G.god = 1;
      if (!G.bot)
        G.cine = cam => {
          const q = wagon();
          v.set(q.x + Math.cos(q.yaw) * 9 + Math.sin(q.yaw) * 6, 3.2, q.z - Math.sin(q.yaw) * 9 + Math.cos(q.yaw) * 6);
          cam.position.copy(v);
          cam.lookAt(q.x, 2.2, q.z);
        };
      f.goal('Leż cicho między workami', []);
      f.clean.push(() => {
        G.cine = null;
        G.god = 0;
        p.m.visible = true;
      });
      const s0 = T.s;
      try {
        await f.until(() => {
          const q = wagon();
          p.x = q.x;
          p.z = q.z;
          return T.s > s0 + 330;
        });
      } finally {
        G.cine = null;
        G.god = 0;
      }
      const g = await takt('Skok z pociągu', 'Skacz, gdy znacznik jest w jasnym polu: trawa, nie słup.', 3, 0.16, 2);
      const q = wagon();
      p.m.visible = true;
      T.w = 0;
      C.tele(q.x + Math.cos(q.yaw) * 5, q.z - Math.sin(q.yaw) * 5);
      C.setStars(0);
      if (ok_(g)) {
        xp('skr', 25);
        toast('Trawa, rów, kapusta. W tej kolejności');
      } else {
        C.damage(Math.min(30, p.hp - 5));
        toast('To był słup. Słup nic nie zapamięta');
      }
    }
    const m = dolu();
    await f.spot(`Zawieź worki do ${m.n}`, m, 'Podziel łup', 3.2);
    await C.comic([
      {
        s: {
          p: [m.x, m.z],
          e: [m.nx * 5 + 2 || 5, 1.7, m.nz * 5 + 1 || 4],
          l: [0, 1, 0],
          a: [
            { o: C.LOOKS[s().look], x: 0, z: 0.6, r: 0.6 },
            { o: LUD.benek, x: 1.2, z: 0.4, r: -0.8, pose: { talk: 1 } }
          ]
        },
        cap: `Worków było ${wor}. W żadnym nie było listu do mnie.`
      }
    ]).catch(() => {});
    cash(wor * 380, 'wypłata trzech zakładów');
    xp('skr', 40);
    xp('wlam', 25);
    for (const c in s().crew) s().crew[c] += 15;
    town(-3);
  });
}

/* ================= kapitan Zaręba ================= */
const kp = () => (s().kap ||= { h: 0, a: {}, d: 0 });
export const serce = n => {
  const k = kp();
  k.h = clamp(k.h + n * (s().fl.teczka ? 0.5 : 1), 0, 100);
};
const tab = c => [c.type, c.color || c.m.userData.color || '', c.tab || 0].join('|');
const KAP = () => ({ o: LUD.kapitan, name: 'Kapitan Zaręba' });
export const zna = c => !!c && (kp().a[tab(c)] || 0) > s().day;
let kC = 0,
  kG = 0,
  kT = 0;
function kapitan(dt) {
  if (G.stars > kG && G.stars > 1) {
    serce(4 + G.stars * 2);
    const c = G.p.car;
    if (c && !zna(c)) {
      kp().a[tab(c)] = s().day + 5;
      const L = Object.keys(kp().a);
      if (L.length > 6) delete kp().a[L[0]];
      toast('Kapitan Zaręba zapisuje markę, kolor i numer', 4500);
    }
  }
  kG = G.stars;
  if ((kT -= dt) > 0) return;
  kT = 0.8;
  const p = G.p;
  if (G.stars || p.indoor || G.story?.nomo || G.noCops) return;
  if (p.car && zna(p.car) && G.time > kC) {
    const m =
      G.actors.find(a => a.kind === 'mo' && !a.down && dist(a, p) < (p.car.zgas ? 15 : 32) && W.los(a.x, a.z, p.x, p.z)) ||
      G.cars.find(c => c.ai === 'patrol' && c.type === 'mo' && dist(c, p) < (p.car.zgas ? 17 : 36));
    if (m) {
      kC = G.time + 90;
      C.setStars(1);
      toast('Patrol zna to auto z kartki od Zaręby. Przemaluj je albo zmień tablice', 5500);
    }
  }
  if (kp().h > 50 && p.car && !G.job && !G.hold && G.time > (kp()._b || 60)) {
    kp()._b = G.time + 240;
    const F = [Math.sin(p.car.yaw), Math.cos(p.car.yaw)],
      n = W.nodes.filter(q => {
        const dx = q.x - p.x,
          dz = q.z - p.z,
          d = Math.hypot(dx, dz);
        return q.car && d > 95 && d < 160 && (dx * F[0] + dz * F[1]) / d > 0.85;
      })[0];
    if (n) blokada(n);
  }
}
const nyD = () => {
  const k = kp();
  k.h = Math.max(0, k.h - 5);
  for (const a in k.a) if (k.a[a] <= s().day) delete k.a[a];
  if (k.h > 40 && s().day > k.d && Math.random() < 0.6) {
    k.d = s().day + 2;
    k.pul = 1;
    k.pw = (Math.random() * 3) | 0;
    toast('Ktoś wsunął kartkę pod wycieraczkę: „Mam dla pana robotę życia. Informator”', 6000);
  }
};
const PUL = [() => at(W.places.ratusz.door, 26, -14), () => at(PL.bar.door, 12, 8), () => at(PL.targ, -14, 10)];
/* zaproszenie, które pachnie mundurem */
async function pulapka(a) {
  const g = 0.45 + lvl('gadka') * 0.09,
    r = await ask(
      a.name,
      'Wieczór dobry. Jest lewy transport, osiemset złotych, zero ryzyka. Tylko trzeba przyjść samemu i stanąć pod latarnią.',
      [{ t: 'Biorę. Osiemset to osiemset' }, { t: 'Obejrzyj jego buty', s: pc(g) }, 'Mam dziś pranie'],
      a
    );
  if (r === 2) {
    kp().pul = 0;
    return toast('Został pod latarnią i zapisał coś w notesie. Praworęczny');
  }
  if (r === 1 && los(g)) {
    kp().pul = 0;
    xp('gadka', 25);
    serce(-14);
    const q = await ask(
      a.name,
      'Buty? Buty jak buty. Służbo… Służą mi już długo.',
      [
        { t: 'Pozdrów kapitana Zarębę', s: 'szacunek miasta' },
        { t: 'Podaj mu adres konkurencji', s: 'niech Zaręba posiedzi pod młynem' }
      ],
      a
    );
    if (q) {
      rep('mlyn', -10);
      toast('Zaręba przesiedział noc pod młynem. Złapał katar i dwóch Młynarzy', 5000);
    } else town(4);
    return;
  }
  if (r === 1) toast('Czyste, skórzane, na miarę. Czyli bogaty. Czyli w porządku. Prawda?');
  kp().pul = 0;
  await job(async f => {
    const d = drzwi(G.p, 110, 230);
    await f.go('Stań pod latarnią i czekaj na transport', d, 4, { foot: 1 });
    await C.comic([
      {
        s: {
          p: [d.x, d.z],
          e: [d.nx * 7 + 2, 1.7, d.nz * 7 + 2],
          l: [0, 1.4, 0],
          a: [
            { o: LUD.kapitan, x: d.nx * 2, z: d.nz * 2, r: 0.7 },
            { o: C.MO, x: d.nx * 2 + 1.4, z: d.nz * 2 - 0.6, r: 0.5 },
            { o: C.LOOKS[s().look], x: d.nx * 4, z: d.nz * 4 + 0.5, r: -2.3 }
          ]
        },
        say: 'Transport przyjechał, panie Wrona. Wsiada pan z tyłu.'
      }
    ]).catch(() => {});
    const q = await ask(
      'Kapitan Zaręba',
      'Mam o panu trzy teczki i katar. Dwie teczki są przez pana, katar też. Porozmawiamy tutaj czy u mnie, przy lampie?',
      [
        { t: 'Wiej!', s: 'trzy gwiazdki i zasadzka na drodze' },
        { t: 'Kapitanie, ja tu czekam na autobus', s: pc(0.2 + lvl('gadka') * 0.1) },
        { t: 'Zaproponuj wymianę: nazwisko za wolność', s: 'tracisz twarz na mieście' }
      ],
      KAP()
    );
    if (q === 1 && los(0.2 + lvl('gadka') * 0.1)) {
      xp('gadka', 45);
      serce(-10);
      return toast('Autobusu nie było od 1958, ale nie umiał tego udowodnić', 5000);
    }
    if (q === 2) {
      town(-12);
      for (const k in s().rep) s().rep[k] = Math.max(-100, s().rep[k] - 8);
      serce(-25);
      return toast('Zaręba zapisuje. Miasto też', 5000);
    }
    C.setStars(3);
    const n = W.nodes.filter(z => z.car && dist(z, G.p) > 60 && dist(z, G.p) < 120)[0];
    if (n) blokada(n);
    await f.until(() => {
      f.obj = 'Zgub obławę kapitana Zaręby';
      return !G.stars;
    });
    xp('skr', 40);
    toast('Zaręba stoi w kałuży i dopisuje czwartą teczkę');
  });
}
async function teczka() {
  const r = await ask(
    'Wrona',
    `Na trzecim piętrze komendy świeci się jedno okno. Zaręba trzyma tam teczkę z moim nazwiskiem. Gruba, podobno z obrazkami. Jego upór: ${Math.round(kp().h)} na 100.`,
    [
      { t: 'Wejdź nocą przez archiwum', off: !inH(21, 5), s: inH(21, 5) ? 'zamek, bezpieczniki, śpiący dyżurny' : 'dopiero po 21:00' },
      { t: 'Podmień teczkę przez sprzątaczkę, 350 zł', off: s().money < 350, s: pc(0.7) },
      {
        t: 'Wyślij kapitanowi „awans” na lewym blankiecie',
        off: !has('blankiet') || !has('pieczec'),
        s: has('blankiet') && has('pieczec') ? 'pewne i bardzo niegrzeczne' : 'potrzebny blankiet i pieczęć'
      },
      'Zostaw światło w spokoju'
    ]
  );
  if (r === 3) return;
  await job(async f => {
    if (r === 0) {
      const t = at(W.places.komenda.door, W.places.komenda.door.nz * 9, -W.places.komenda.door.nx * 9);
      await f.spot('Okno archiwum, od boku komendy', t, 'Otwórz okno', 2.4);
      if (!ok_(await picklock(lvl('wlam'), 4))) {
        C.setStars(3);
        fail(f, 'Okno zaskrzypiało paragrafem');
      }
      if (!ok_(await lightsOut('Bezpieczniki komendy'))) {
        C.setStars(3);
        fail(f, 'Zapaliło się wszystko, nawet choinka');
      }
      if (!(await kieszen(lvl('skr'), 10, 'klucz do szafy', 'Dyżurny śpi'))) {
        C.setStars(3);
        fail(f, 'Dyżurny śnił o tobie i obudził się w samą porę');
      }
      xp('wlam', 40);
      xp('skr', 40);
    }
    if (r === 1) {
      cash(-350, 'środki czystości');
      if (!los(0.7)) {
        serce(10);
        fail(f, 'Sprzątaczka podmieniła teczkę na inną. Twoją, tylko nowszą');
      }
    }
    if (r === 2) {
      give('blankiet', -1);
      give('pieczec', -1);
      await minie(180);
      xp('gadka', 40);
    }
    await C.comic([
      {
        s: {
          p: [W.places.komenda.door.x, W.places.komenda.door.z],
          e: [W.places.komenda.door.nx * 8, 1.7, W.places.komenda.door.nz * 8 + 2],
          l: [0, 1.4, 0],
          a: [{ o: LUD.kapitan, x: W.places.komenda.door.nx * 3, z: W.places.komenda.door.nz * 3, r: 0.4, pose: { smoke: 1 } }]
        },
        say: r === 2 ? 'Awans. Do Szczecina. Morze podobno dobrze robi na katar.' : 'Trzynaście lat zbierania. I sama tekturka.'
      }
    ]).catch(() => {});
    const k = kp();
    k.h = 0;
    k.a = {};
    k.d = s().day + 6;
    k.pul = 0;
    s().fl.teczka = 1;
    zdarz('kapitan');
    town(4);
    toast('Teczka jest twoja. Zdjęcia nawet ładne. Zaręba zaczyna od zera i idzie mu wolniej', 6500);
  });
}

/* ================= blokady i przemyt ================= */
const BL = [];
let lad = null;
export function blokada(n, o = {}) {
  const [q, y] = roadNear(n.x, n.z),
    b = { x: q[0], z: q[1], t: G.time + 260, c: [], a: [], ...o };
  if (BL.some(z => dist(z, b) < 40)) return null;
  for (const e of [-1, 1]) {
    const x = b.x + Math.cos(y) * e * 2.3,
      z = b.z - Math.sin(y) * e * 2.3,
      c = new C.Car('mo', x, z, y + Math.PI / 2, { keep: 1, parked: 1, nouse: 1, siren: 1, locked: 1 });
    if (c.hit(x, z, c.yaw)) c.kill();
    else b.c.push(c);
    const a = C.cop(...W.nearFree(b.x + Math.cos(y) * e * 3.6 + Math.sin(y) * 2.4, b.z - Math.sin(y) * e * 3.6 + Math.cos(y) * 2.4), { keep: 1 });
    a.script = z => {
      if (G.stars) {
        z.script = null;
        z.keep = 0;
        z.hostile = 1;
        return;
      }
      z.v = 0;
      z.yaw = Math.atan2(G.p.x - z.x, G.p.z - z.z);
    };
    b.a.push(a);
  }
  BL.push(b);
  return b;
}
const zwin = b => {
  b.c.forEach(c => {
    c.keep = 0;
    c.nouse = 0;
    c.siren = 0;
  });
  b.a.forEach(a => {
    a.keep = 0;
    a.script = null;
  });
  const i = BL.indexOf(b);
  if (i >= 0) BL.splice(i, 1);
};
function blokady() {
  for (const b of [...BL]) {
    const p = G.p,
      d = dist(p, b);
    if ((G.time > b.t && d > 70) || d > 420) {
      zwin(b);
      continue;
    }
    if (b.k) {
      if (d > 60) zwin(b);
      continue;
    }
    if (p.car && d < 15 && !ui_()) {
      if (Math.abs(p.car.v) < 5.5) {
        b.k = 1;
        bw(kontrola(b));
      } else b.min = 1;
    }
    if (b.min && d > 23 && !b.k) {
      b.k = 1;
      C.setStars(Math.max(G.stars, 2));
      serce(5);
      toast('Przejechałeś blokadę. Lizak został ci za wycieraczką');
    }
  }
}
const ui_ = () => ui.open;
async function kontrola(b) {
  const c = G.p.car,
    k = { o: C.MO, name: 'Milicjant z lizakiem', honest: 0 };
  if (c) c.v = 0;
  const zn = zna(c),
    n = lad?.n || 0;
  if (!n && !zn && !c?.krad) {
    await ask(
      k.name,
      pickR([
        'Dokumenty. Dobrze. Bagażnik. Pusty. Podejrzanie pusty, ale przepisu na to nie mamy.',
        'Kierowca trzeźwy, auto sprawne. Proszę stąd odjechać, bo psuje pan statystykę.'
      ]),
      ['Szerokiej drogi'],
      k
    );
    return pusc(b);
  }
  const kosz = 60 + n * 45 + (zn ? 60 : 0),
    g = 0.3 + lvl('gadka') * 0.1 + (s().look === 'garnitur' ? 0.15 : 0) + (c?.sch ? 0.4 : 0) - (zn ? 0.2 : 0),
    r = await ask(
      k.name,
      n
        ? `Co tak pachnie w bagażniku? ${lad.co === 'kawa' ? 'Moja żona tak pachniała w pięćdziesiątym szóstym.' : 'Bo jeśli to borygo, to ja jestem primabalerina.'}`
        : 'Ten woz mam na kartce od kapitana. Kolor się zgadza, kierowca też wygląda, jakby się zgadzał.',
      [
        { t: `Dokumenty z wkładką, ${kosz} zł`, off: s().money < kosz },
        { t: n ? '„Leki dla szpitala, panie władzo”' : '„To kuzyna. Kuzyn też jest podobny”', s: pc(g) + (c?.sch ? ', schowek pomaga' : '') },
        { t: 'Gaz do dechy', s: 'dwie gwiazdki i fruwający lizak' }
      ],
      k
    );
  if (r === 0) {
    cash(-kosz, 'wkładka');
    toast('„Szerokiej drogi. I proszę zmienić zapach.”');
    return pusc(b);
  }
  if (r === 1 && los(g)) {
    xp('gadka', 22);
    toast('Zasalutował. Nie wiadomo czemu, ale zasalutował');
    return pusc(b);
  }
  if (r === 1 && lad) {
    lad.n = 0;
    toast('Towar skonfiskowany. Komisyjnie, do trzech szklanek');
  }
  C.setStars(Math.max(G.stars, 2));
  serce(6);
}
/* po kontroli radiowozy odjeżdżają na bok, żeby dało się przejechać */
const pusc = b => {
  const c = b.c[0];
  if (c) c.kill();
  zwin(b);
};
const WYL = [
  ['na Lubin', -898, -830, 1.5],
  ['na Oborniki', 1315, 220, 1],
  ['na Ścinawę', -1140, 673, 1.4],
  ['na Brzeg Dolny', 1261, 830, 1.35]
];
async function przemyt(a) {
  const r = await ask(
    a.name,
    'Kawa nie zna granic, a bimber nie zna umiaru. Trzeba im pomóc się spotkać. Płacę od skrzynki, za stłuczone potrącam, za gadanie też.',
    [{ t: 'Wywieź bimber', s: 'skrzynka po 70 zł' }, { t: 'Przywieź kawę zza powiatu', s: 'dalej i drożej, skrzynka po 110 zł' }, 'Ja piję zbożową'],
    a
  );
  if (r === 2) return;
  await job(async f => {
    if (!raz('przemyt', 3)) fail(f, 'Szwagier rozkłada ręce: dziś już drogi milicja zamiotła');
    const z = pickR(WYL),
      N = W.nodes[W.nearNode(z[1], z[2], 1)],
      cel = { x: N.x, z: N.z },
      dom = roadNear(a.x, a.z)[0],
      baza = { x: dom[0], z: dom[1] };
    f.goal('Weź jakieś auto. Nysa zmieści więcej', []);
    f.obj = 'Podjedź autem pod skład szwagra. Nysa i karetka zmieszczą więcej';
    f.mk = [baza];
    await f.until(() => G.p.car && dist(G.p, baza) < 9 && Math.abs(G.p.car.v) < 3);
    const woz = G.p.car,
      poj = ({ nysa: 6, sanit: 6, warszawa: 4, taxi: 4, mo: 4, syrena: 3 }[woz.type] || POJ[woz.type]?.skrz || 3) + (woz.sch ? 1 : 0),
      ile =
        1 +
        (await ask(
          a.name,
          `Do tego się zmieści ${poj}. Ale im więcej skrzynek, tym głośniej dzwonią.`,
          Array.from({ length: Math.min(6, poj) }, (_, i) => ({ t: `${i + 1} ${i ? (i < 4 ? 'skrzynki' : 'skrzynek') : 'skrzynka'}` })),
          a
        ));
    await minie(6);
    zdarz('przemyt');
    f.clean.push(() => {
      lad = null;
      woz.keep = woz.mel ? woz.keep : 0;
      [...BL].forEach(b => {
        b.t = 0;
      });
    });
    woz.keep = 1;
    const trasa = async (dokad, co, txt) => {
      if (co) lad = { n: ile, co };
      const P = W.roadPath(W.nearNode(G.p.x, G.p.z, 1), W.nearNode(dokad.x, dokad.z, 1), 1),
        q = [0.38, 0.72]
          .filter(() => Math.random() < (co ? 0.8 : 0.25))
          .map(k => blokada(W.nodes[P[(P.length * k) | 0]]))
          .filter(Boolean);
      let hp = woz.hp;
      const psi = s().pies?.m && !s().pies.st;
      if (q.length && psi) toast('Paragraf nadstawia ucha. Na trasie stoją blokady, zaznaczył je na mapie', 5500);
      await f.until(() => {
        if (woz.dead || woz.hp <= 0) fail(f, 'Auto nie przeżyło. Towar częściowo wsiąkł w pobocze');
        if (co && lad && hp - woz.hp > 22) {
          hp = woz.hp;
          if (lad.n) {
            lad.n--;
            toast(co === 'kawa' ? 'Skrzynka pękła. Cała ulica się obudziła' : 'Brzęk. Jedna skrzynka mniej, asfalt pijany');
          }
        }
        if (co && !lad?.n) fail(f, 'Nie ma już czego wieźć');
        f.obj = txt + (co ? ` (skrzynek: ${lad.n})` : '');
        f.mk = [dokad, ...(psi || G.reveal > G.time ? q.filter(b => BL.includes(b)) : [])];
        return G.p.car === woz && dist(G.p, dokad) < 12;
      });
      return lad?.n || 0;
    };
    let n;
    if (r === 0) n = await trasa(cel, 'bimber', `Wywieź bimber drogą ${z[0]}`);
    else {
      await trasa(cel, null, `Jedź po kawę drogą ${z[0]}`);
      await ask('Kontrahent zza powiatu', 'Kawa. Prawdziwa. Niech pan nie wącha przy ludziach, bo się zbiegną.', ['Załaduj skrzynki'], {
        o: { coat: '#3a3a30', hat: 'fedora', must: 1 }
      });
      n = await trasa(baza, 'kawa', 'Dowieź kawę do szwagra');
    }
    lad = null;
    const pl = Math.round(n * (r ? 110 : 70) * z[3]);
    cash(pl, r ? 'kawa bez cła' : 'eksport');
    xp('jazda', 25 + n * 4);
    xp('gadka', 8);
    if (r) give('kawa');
    rep('mlyn', 4);
    toast(n === ile ? 'Wszystkie skrzynki całe. Szwagier płacze ze wzruszenia albo z oparów' : `Dojechało ${n} z ${ile}. Reszta poszła w drogę`, 4500);
  });
}

/* ================= wyścigi ================= */
const RYW = [
    ['Kowal Wiesiek', 'syrena', '#6a1c1c', 12.4, 'Moja Syrena ma dwa cylindry i jedno serce. Moje.'],
    ['Baron z Zamkowej', 'warszawa', '#1a1a1c', 14.2, 'Nie ścigam się. Przyjeżdżam pierwszy i czekam.'],
    ['Dama Pik', 'taxi', '#24384e', 15.6, 'Licznik włączony, mój drogi. Zapłacisz za każdy kilometr za moimi plecami.']
  ],
  TRP = [
    [520, 39],
    [567, 156],
    [365, 215],
    [257, 119],
    [359, -7]
  ];
async function wyscig(a) {
  const lv = Math.min(2, s().wys || 0),
    R = RYW[lv],
    K = [100, 200, 350][lv],
    r = await ask(
      a.name,
      `Dwa kółka wokół rynku, światła zgaszone, sumienie też. Dziś jedzie ${R[0]}.`,
      [{ t: `Postaw ${K} zł`, off: s().money < K }, { t: 'Postaw auto', s: 'wygrany bierze oba' }, 'Popatrzę z chodnika'],
      a
    );
  if (r === 2) return;
  await job(async f => {
    if (!raz('wyscig', 3)) fail(f, 'Na dziś koniec. Opony muszą zapomnieć');
    const N = TRP.map(p => W.nearNode(...p, 1)),
      okr = [];
    for (let i = 0; i < N.length; i++) okr.push(...W.roadPath(N[i], N[(i + 1) % N.length], 1).slice(1));
    const st = W.nodes[N[0]],
      [sp, y0] = roadNear(st.x, st.z),
      n1 = W.nodes[okr[0]],
      y = Math.atan2(n1.x - st.x, n1.z - st.z);
    f.goal('Podjedź swoim autem na linię startu', { x: sp[0], z: sp[1] });
    await f.until(() => G.p.car && dist(G.p, st) < 9 && Math.abs(G.p.car.v) < 3);
    const ja = G.p.car;
    await ask(R[0], R[4], ['Zobaczymy na mecie'], {
      o: { coat: ['#4a3a2a', '#1a1a1c', '#7a1c2c'][lv], woman: lv === 2, hat: lv === 2 ? 'none' : 'kaszkiet', hair: '#1a1210', must: lv === 0 }
    });
    const bk = o => ({ x: st.x + Math.cos(y) * o, z: st.z - Math.sin(y) * o }),
      pj = bk(1.7),
      pr = bk(-1.7);
    if (!ja.hit(pj.x, pj.z, y)) {
      ja.x = pj.x;
      ja.z = pj.z;
    }
    ja.yaw = y;
    ja.v = 0;
    G.camYaw = y + Math.PI;
    const on = new C.Car(R[1], pr.x, pr.z, y, { keep: 1, color: R[2], owned: 1, nouse: 1 }),
      droga = [...okr, ...okr];
    f.clean.push(() => {
      G.traffic = tr;
      on.trasa = 0;
      if (on.ai) {
        on.ai = null;
        on.parked = 1;
      }
      on.keep = 0;
      on.nouse = 0;
    });
    const tr = G.traffic;
    G.traffic = 0;
    for (const c of [...G.cars]) if (c.ai === 'traffic' || (c.parked && !c.owned && !c.keep && dist(c, st) < 60)) c.kill();
    const t0 = G.time;
    let od = 4;
    await f.until(() => {
      ja.v = 0;
      const l = (3 - (G.time - t0)) | 0;
      if (l < od && l >= 0) {
        od = l;
        S.tick();
      }
      f.obj = `Start za ${Math.max(1, l + 1)}`;
      return G.time - t0 > 3;
    });
    S.whistle();
    toast('Jedź!');
    on.trasa = 1;
    on.ai = 'race';
    on.q = [...droga];
    on.n0 = N[0];
    zdarz('wyscig');
    let k = 1,
      naj = 0;
    const raz_ = N.length * 2;
    await f
      .until(() => {
        if (ja.dead || ja.hp <= 0) fail(f, 'Silnik padł. Rywal macha, nie odwracając głowy');
        const c = W.nodes[N[k % N.length]],
          pj = (k - 1) / raz_,
          po = 1 - on.q.length / droga.length;
        on.sp = R[3] + clamp((pj + 0.06 - po) * 34, -2.4, 4.2);
        f.mk = [{ x: c.x, z: c.z }];
        f.obj = `Okrążenie ${Math.min(2, 1 + (((k - 1) / N.length) | 0))} z 2, punkt ${1 + ((k - 1) % N.length)} z ${N.length}. ${pj + 0.04 > po ? 'Prowadzisz' : R[0] + ' prowadzi'}`;
        if (dist(G.p, c) < 15) {
          k++;
          S.tick();
        }
        if (!naj && pj > 0.5) {
          naj = 1;
          if (Math.random() < 0.35) C.setStars(1);
        }
        return k > raz_ ? 1 : on.q.length < 2 ? 2 : 0;
      })
      .then(w => {
        f.wyn = w;
      });
    if (f.wyn === 1) {
      s().wys = Math.min(3, (s().wys || 0) + 1);
      xp('jazda', 60);
      if (r === 0) cash(K, 'wygrany wyścig');
      else {
        on.owned = 1;
        on.krad = 0;
        on.keep = 1;
        setTimeout(() => {
          on.keep = 0;
        }, 120000);
        toast('Kluczyki rywala są ciepłe. Auto stoi za tobą', 5000);
      }
      await ask(
        R[0],
        [
          'Syrena się zagrzała. Ze wstydu.',
          'Pan wygrał, a ja przyjechałem elegancko. Każdy ma swoje.',
          'Pierwszy raz ktoś mi zapłacił i jeszcze wygrał. Rewanż, mój drogi.'
        ][lv],
        ['Do następnej nocy'],
        { o: { coat: '#4a3a2a', hat: 'kaszkiet' } }
      );
    } else {
      xp('jazda', 15);
      if (r === 0) cash(-K, 'przegrany wyścig');
      else {
        C.exitCar(1);
        ja.kill();
        toast('Wracasz pieszo. Buty masz w dobrym stanie', 5000);
      }
      fail(f, `${R[0]} był szybszy i zdążył zapalić`);
    }
  });
}

/* ================= dzielnice ================= */
export const STREFY = [
  { id: 'rynek', n: 'Rynek', k: 'zamek', p: [500, 95], r: 95 },
  { id: 'stacja', n: 'Stacja', k: 'tory', p: [-455, 330], r: 110 },
  { id: 'mlyn', n: 'Młyny', k: 'mlyn', p: [280, -185], r: 100 },
  { id: 'zamek', n: 'Zamkowa', k: 'zamek', p: [600, 210], r: 80 },
  { id: 'targ', n: 'Targowa', k: 'mlyn', p: [225, 190], r: 95 }
];
const dz = id => ((s().dz ||= {})[id] ||= { w: 0, st: 1, h: 60, k: 0 }),
  STW = [
    ['ulgowa', 25, 9],
    ['uczciwa', 55, -2],
    ['zdziercza', 110, -17]
  ];
const moje = () => STREFY.filter(q => dz(q.id).w >= 100);
G.strefy = () =>
  STREFY.map(q => ({
    x: q.p[0],
    z: q.p[1],
    r: q.r,
    c: dz(q.id).w >= 100 ? '#7ad06a' : { tory: '#5a86d8', mlyn: '#d8b85a', zamek: '#b05ad8' }[q.k],
    n: `${q.n}: ${dz(q.id).w >= 100 ? 'twoja' : CL[q.k].n}${dz(q.id).w > 0 && dz(q.id).w < 100 ? `, wpływy ${dz(q.id).w}%` : ''}`
  }));
const zdobyta = q => {
  const d = dz(q.id);
  if (d.w < 100) return;
  d.w = 100;
  d.h = 60;
  d.k = 0;
  zdarz('dzielnica');
  S.good();
  toast(
    moje().length === STREFY.length
      ? 'Całe miasto płaci tobie. Burmistrz pyta, czy mógłby u ciebie na etat'
      : `${q.n} jest twoja. Kupcy przynieśli ciasto i listę usterek`,
    6000
  );
  if (moje().length === STREFY.length) s().fl.krol = 1;
};
async function strefa(q, a) {
  const d = dz(q.id),
    kl = CL[q.k].n;
  if (d.naj)
    return bw(
      job(async f => {
        await ask(a.name, `Weszli od podwórza. ${kl} chcą z powrotem swoją ulicę i nasze pierogi.`, ['Zaraz wyjdą od frontu'], a);
        await bitwa(f, a, 3 + (s().day % 2), 0, ['Człowiek z konkurencji', 'Kuzyn konkurencji']);
        d.naj = 0;
        d.h = Math.min(100, d.h + 15);
        town(3);
        toast(`${q.n} obroniona. Pierogi też`);
      })
    );
  if (d.w >= 100) {
    if (d.bunt) {
      const r = await ask(
        a.name,
        'Kupcy się naradzili. Nie płacimy. Pan nas chroni tylko przed naszymi pieniędzmi.',
        [{ t: 'Obniż stawkę i przeproś' }, { t: 'Postrasz ich', s: pc(0.4 + lvl('walka') * 0.1) }, { t: 'Oddaj im ulicę', s: 'miasto to doceni' }],
        a
      );
      d.bunt = 0;
      if (r === 0) {
        d.st = 0;
        d.h = 60;
        toast('Rozeszli się. Jeden wrócił i dopłacił, z przyzwyczajenia');
      }
      if (r === 1) {
        if (los(0.4 + lvl('walka') * 0.1)) {
          d.h = 40;
          town(-5);
          toast('Płacą. I patrzą tak, że lepiej nie jeść tu zupy');
        } else {
          d.w = 40;
          town(-6);
          toast(`Wygonili cię miotłami. ${q.n} przepadła`);
        }
      }
      if (r === 2) {
        d.w = 0;
        town(12);
      }
      return;
    }
    const r = await ask(
      a.name,
      `Nastroje: ${d.h > 70 ? 'śpiewają przy pracy' : d.h > 40 ? 'narzekają normalnie' : 'milczą, a to gorzej'}. Stawka ${STW[d.st][0]}, w kopercie ${d.k} zł.`,
      [
        { t: `Odbierz kopertę, ${d.k} zł`, off: !d.k },
        { t: 'Zmień stawkę', s: `teraz ${STW[d.st][0]}, dziennie ${STW[d.st][1]} zł` },
        { t: 'Wstaw kupcom nową szybę, 50 zł', off: s().money < 50, s: 'nastroje +25' },
        'Tylko się przechodzę'
      ],
      a
    );
    if (r === 0) {
      cash(d.k, `opieka: ${q.n}`);
      d.k = 0;
    }
    if (r === 1) {
      d.st = await ask(
        a.name,
        'To ile ma nas kosztować spokój?',
        STW.map(z => ({ t: `Stawka ${z[0]}: ${z[1]} zł dziennie`, s: z[2] > 0 ? 'kupcy odetchną' : z[2] < -9 ? 'kupcy się zbuntują' : 'kupcy przełkną' })),
        a
      );
    }
    if (r === 2) {
      cash(-50, 'szyba');
      d.h = Math.min(100, d.h + 25);
      toast('Szyba czysta. Pierwszy raz od wojny widać, że w środku nic nie ma');
    }
    return;
  }
  const g = 0.4 + lvl('gadka') * 0.1 + s().town * 0.004,
    r = await ask(
      a.name,
      `Tu rządzą ${kl}. Bierzemy od nich opiekę, a oni biorą od nas wszystko inne. Pana wpływy: ${d.w}%.`,
      [
        { t: 'Przekonaj kupców do siebie', s: `${pc(g)}, wpływy +25, raz dziennie` },
        { t: 'Zrób im zaopatrzenie, 90 zł', off: s().money < 90, s: 'wpływy +20' },
        { t: `Przegoń ludzi, którzy tu zbierają`, s: 'bójka, wpływy +45' },
        'Na razie się rozglądam'
      ],
      a
    );
  if (r === 0) {
    if (!raz('dz_' + q.id)) return toast('Dziś już przemawiałeś. Kupcy to jeszcze trawią');
    if (los(g)) {
      d.w += 25;
      xp('gadka', 18);
      toast(`Kiwają głowami. ${q.n}: ${Math.min(100, d.w)}%`);
    } else toast('Wysłuchali, pokiwali i zapłacili konkurencji');
  }
  if (r === 1) {
    if (!raz('dzz_' + q.id, 2)) return toast('Magazyn pełny. Pierwszy raz w tej pięciolatce');
    cash(-90, 'zaopatrzenie');
    d.w += 20;
    town(2);
  }
  if (r === 2)
    await job(async f => {
      await bitwa(f, a, 3 + (d.w > 40 ? 1 : 0), 0, [`Człowiek ${CL[q.k].boss}`, 'Inkasent']);
      d.w += 45;
      rep(q.k, -12);
    });
  zdobyta(q);
}
const noweDz = () => {
  let ile = 0;
  for (const q of STREFY) {
    const d = dz(q.id);
    if (d.naj) {
      d.naj = 0;
      d.w = 35;
      toast(`${q.n} przepadła. ${CL[q.k].n} wrócili i zmienili szyld`, 5500);
      continue;
    }
    if (d.w < 100) continue;
    const z = STW[d.st];
    if (!d.bunt) {
      d.k += z[1];
      ile += z[1];
    }
    d.h = clamp(d.h + z[2], 0, 100);
    if (d.h < 22 && !d.bunt) {
      d.bunt = 1;
      toast(`Bunt kupców: ${q.n}. Koperta wróciła pusta, z rysunkiem`, 5500);
    } else if (Math.random() < 0.16 * (G.trud?.('bol') || 1)) {
      d.naj = 1;
      toast(`${CL[q.k].n} weszli na twoją ulicę: ${q.n}. Masz dzień, żeby ich wyprosić`, 6500);
    }
  }
  if (ile) toast(`Koperty w dzielnicach: ${ile} zł`);
};

export function setupAkcje(M) {
  /* najbliższy przelotowy tor przy dworcu */
  const D = W.places.dworzec.door;
  let b = null;
  for (const P of M.rail) {
    const L = [0];
    let m = [1e9, 0];
    for (let i = 0; i < P.length; i += 2) {
      if (i) L.push(L.at(-1) + Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]));
      const d = Math.hypot(P[i] - D.x, P[i + 1] - D.z);
      if (d < m[0]) m = [d, L.at(-1)];
    }
    if (L.at(-1) > 1200 && (!b || m[0] < b.d)) b = { P, L, d: m[0], st: m[1] + 22 };
  }
  tor = b;
  T = { on: 0 };
  osoba(
    'Dróżnik Wajcha',
    { coat: '#1f2a3a', pants: '#1f2a3a', hat: 'kaszkiet', hatC: '#141c28', must: 1, age: 0.6 },
    { x: D.x + D.nx * 6 - D.nz * 11, z: D.z + D.nz * 6 + D.nx * 11 },
    { icon: 'P', name: 'Dróżnik Wajcha: pociąg z wypłatą', ic: '#ff8a7a', when: () => !G.hold && !G.bot, fn: napad }
  );
  osoba(
    'Szwagier Zbyszek',
    { coat: '#5a4a38', hat: 'kaszkiet', must: 1, fat: 1.25, long: 0 },
    { x: 330, z: -120 },
    { icon: 'B', name: 'Szwagier Zbyszek: przemyt', ic: '#ff8a7a', when: () => !G.hold && !G.bot, fn: przemyt }
  );
  osoba(
    'Sprężyna',
    { coat: '#7a2a1a', hat: 'none', hair: '#c9a04a', long: 0, fat: 0.9 },
    { x: 512, z: 52 },
    { icon: 'F', name: 'Sprężyna: nocne wyścigi', ic: '#ff8a7a', when: () => !G.hold && !G.bot && inH(21, 4), fn: wyscig }
  );
  const LK = [
    ['Zegarmistrz Kukułka', { coat: '#3a3a42', hat: 'none', hair: '#8a8478', must: 1, age: 0.7, long: 0 }],
    ['Bufetowa Gienia', { woman: 1, coat: '#c9c4b6', hat: 'chusta', scarf: '#5a7a9a', age: 0.4 }],
    ['Młynarczyk Mączka', { coat: '#d8d0bc', hat: 'kaszkiet', long: 0 }],
    ['Antykwariusz Cymes', { coat: '#4a2a3a', hat: 'fedora', age: 0.8, fat: 0.9 }],
    ['Handlarka Bronia', { woman: 1, coat: '#6a4a2a', hat: 'chusta', scarf: '#a03a2a', fat: 1.2, age: 0.5 }]
  ];
  STREFY.forEach((q, i) => {
    osoba(
      LK[i][0],
      LK[i][1],
      { x: q.p[0] + 5, z: q.p[1] - 6 },
      { icon: '◆', name: `Dzielnica: ${q.n}`, ic: '#7ad06a', when: () => !G.hold && !G.bot && inH(7, 22) && !(G.job && !dz(q.id).naj), fn: a => strefa(q, a) }
    );
  });
  const inf = osoba('Informator w prochowcu', { coat: '#6a6250', hat: 'fedora', hatC: '#4a4438' }, PUL[0](), {
    icon: '?',
    name: 'Informator',
    ic: '#e9b44c',
    when: () => {
      const ok = kp().pul && !G.hold && !G.bot && !G.job;
      if (ok && inf_ !== kp().pw) {
        inf_ = kp().pw;
        const p = PUL[inf_ || 0]();
        inf.x = p.x;
        inf.z = p.z;
        const z = G.spots.find(z => z.name === 'Informator');
        if (z) {
          z.x = p.x;
          z.z = p.z;
        }
      }
      return !!ok;
    },
    fn: pulapka
  });
  let inf_ = 0;
  {
    const d = W.places.komenda.door;
    G.spots.push({
      ...at(d, d.nx * 5 + d.nz * 7, d.nz * 5 - d.nx * 7),
      r: 2.4,
      icon: 'Z',
      name: 'Teczka kapitana Zaręby',
      ic: '#e9b44c',
      label: 'Popatrz w okno Zaręby',
      when: () => kp().h >= 30 && !G.hold && !G.bot && !G.job && !G.stars,
      fn: () => bw(teczka())
    });
  }
  (G.nowyDzien ||= []).push(nyD, noweDz);
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if (G.bot) return;
    pociag(dt);
    blokady();
    kapitan(dt);
  };
}
