// Straż pożarna: ochotnicy z remizy, czerwony Star, płonące domy i woda, która sama trafia w ogień, gdy stoisz dość blisko.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast } from './ui.js';
import { S } from './audio.js';
import { PL, job, npc, roadNear } from './city.js';
import { doZlecenia } from './cel.js';
import { adres, jedz, plac, ul } from './dyzur.js';
const { G, dist, lvl, xp } = C,
  s = () => C.s,
  rnd = (a, b) => a + Math.random() * (b - a);
/* cząstki: ogień i woda świecą, dym przygasza */
const N = 260;
let P = null,
  OG = [],
  woda = null;
const kropka = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(32, 32, 1, 32, 32, 31);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.4, '#ffffff99');
  g.addColorStop(1, '#fff0');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};
function uklad(o) {
  const g = new THREE.BufferGeometry(),
    p = new Float32Array(N * 3).fill(-99),
    k = new Float32Array(N * 3);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.BufferAttribute(k, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: P?.t || o.t, vertexColors: true, transparent: true, depthWrite: false, ...o.m }));
  m.frustumCulled = false;
  m.layers.set(1);
  C.scene.add(m);
  return { m, p, k, q: Array.from({ length: N }, () => ({ l: 0 })), i: 0 };
}
function startP() {
  const t = kropka();
  P = { t };
  P.o = uklad({ t, m: { size: 1.15, blending: THREE.AdditiveBlending } });
  P.d = uklad({ t, m: { size: 2.6, opacity: 0.34 } });
  P.w = uklad({ t, m: { size: 0.17, opacity: 0.6 } });
}
const nowa = (U, x, y, z, vx, vy, vz, l, g = 0) => {
  const q = U.q[U.i++ % N];
  Object.assign(q, { x, y, z, vx, vy, vz, l, L: l, g });
};
function rusz(U, dt, kol) {
  let zy = 0;
  U.q.forEach((q, i) => {
    if (q.l > 0) {
      q.l -= dt;
      zy = 1;
      q.vy -= q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      const t = Math.max(0, q.l / q.L);
      U.p.set([q.x, q.y, q.z], i * 3);
      U.k.set(kol(t), i * 3);
    } else if (U.p[i * 3 + 1] > -90) {
      U.p[i * 3 + 1] = -99;
    }
  });
  U.m.visible = !!zy;
  if (zy) {
    U.m.geometry.attributes.position.needsUpdate = true;
    U.m.geometry.attributes.color.needsUpdate = true;
  }
}
let akum = 0;
function tik(dt) {
  if (!P) {
    if (!OG.length) return;
    startP();
  }
  akum += dt;
  if (akum > 0.04) {
    akum = 0;
    for (const o of OG) {
      const h = o.h / 100;
      if (h <= 0) {
        if (Math.random() < 0.12) nowa(P.d, o.x, 0.4, o.z, 0, 1, 0, 2);
        continue;
      }
      for (let i = 0; i < 2 + h * 2.2; i++)
        nowa(
          P.o,
          o.x + rnd(-0.8, 0.8) * (0.4 + h * 0.6),
          rnd(0.1, 0.5),
          o.z + rnd(-0.8, 0.8) * (0.4 + h * 0.6),
          rnd(-0.2, 0.2),
          rnd(1.6, 3) * (0.5 + h * 0.6),
          rnd(-0.2, 0.2),
          rnd(0.5, 0.95)
        );
      if (Math.random() < 0.5) nowa(P.d, o.x + rnd(-0.4, 0.4), 1.8, o.z + rnd(-0.4, 0.4), rnd(0.1, 0.5), rnd(1.4, 2.4), rnd(-0.2, 0.2), rnd(2, 3.4));
    }
    if (woda) {
      const a = G.p,
        b = woda,
        d = Math.max(1, dist(a, b)),
        T = 0.55,
        y0 = (a.y || 0) + 1.15;
      for (let i = 0; i < 11; i++)
        nowa(
          P.w,
          a.x + ((b.x - a.x) / d) * 0.5,
          y0,
          a.z + ((b.z - a.z) / d) * 0.5,
          (b.x - a.x) / T + rnd(-0.35, 0.35),
          2 + rnd(-0.3, 0.3),
          (b.z - a.z) / T + rnd(-0.5, 0.5),
          T,
          9.5
        );
    }
  }
  rusz(P.o, dt, t => [0.8 * t + 0.06, 0.34 * t * t, 0.035 * t * t * t]);
  rusz(P.d, dt, t => {
    const v = 0.11 * Math.min(1, t * 2);
    return [v, v, v];
  });
  rusz(P.w, dt, t => [0.62, 0.76, 0.88]);
  woda = null;
}
export const POZ = [
  ['Piec w suterenie', 'Starsza pani', 'Suszyłam grzyby. Jeden widocznie był suchszy.', { woman: 1, coat: '#5a4a3a', hat: 'chusta', age: 0.8 }],
  ['Iskra w warsztacie', 'Stolarz', 'Dwadzieścia lat schnęło to drewno. I wyschło.', { coat: '#5c4a30', hat: 'kaszkiet', long: 0, must: 1 }],
  ['Dym z poddasza', 'Lokator', 'Ktoś mieszkał na strychu. Nikt go nie meldował.', { coat: '#3a3a40', hat: 'none', age: 0.3 }],
  ['Pożar komórki', 'Dozorca', 'Paliły się cudze papiery. Czyje, to pan niech lepiej nie pyta.', { coat: '#3a3a30', hat: 'kaszkiet', long: 0, age: 0.6 }]
];
const woz = (x, z, y) => new C.Car('straz', x, z, y, { keep: 1, owned: 1, parked: 1, sluzb: 1 });
export async function pozar(c, zg) {
  const [t, n, tx, o] = POZ[zg ? zg.i : (Math.random() * POZ.length) | 0];
  await job(async f => {
    doZlecenia(1);
    if (c?.type !== 'straz') {
      const D = PL.remiza.door;
      c = G.cars.find(q => q.type === 'straz' && q.hp > 40 && dist(q, D) < 60);
      if (!c) {
        const [q, y] = roadNear(D.x, D.z);
        c = woz(q[0], q[1], y);
      }
      f.goal('Wsiądź do wozu strażackiego przy remizie', c);
      await f.until(() => G.p.car === c);
    }
    s().fl.l_strazak = 1;
    const was = s().look;
    if (was !== 'strazak') {
      C.dress('strazak');
      f.clean.push(() => {
        if (s().look === 'strazak' && !G.p.car) C.dress(was);
      });
    }
    c.siren = 1;
    c.recz = 1;
    let d = null,
      F = [];
    for (let i = 0; i < 12 && F.length < 3; i++) {
      d = zg && !i ? zg.d : adres(c, 170, 650);
      F = [];
      const nx = d.nx || 0,
        nz = d.nz || 1;
      for (const b of [-3.4, 3.4, 0, -6, 6]) {
        const x = d.x + nz * b + nx * 0.3,
          z = d.z - nx * b + nz * 0.3;
        if (F.length < 3 && W.free(x, z, 0.5) && W.gridPath(d.x, d.z, x, z)) F.push({ x, z, h: 100, ogien: 1 });
      }
    }
    if (!F.length) F = [{ x: d.x, z: d.z, h: 100, ogien: 1 }];
    OG = F;
    f.clean.push(() => {
      OG = [];
      woda = null;
      c.blysk = 0;
    });
    toast(`${t}, ${ul(d)}. Syrena wyje, gasi ją Kogut (K)`, 5000);
    const z = await jedz(f, c, `${t}: ${ul(d)}`, d, dist(c, d) / 7.5 + 45, 19);
    c.siren = 0;
    c.recz = 0;
    c.blysk = 1;
    const a = npc(o, d.x + (d.nx || 0) * 5 + 2, d.z + (d.nz || 0) * 5 + 2, n, { friend: 1 });
    f.clean.push(() => a.kill());
    f.goal('Wysiądź i rozwiń wąż', F);
    await f.until(() => !G.p.car);
    let sy = 0,
      op = 0;
    const t0 = G.time,
      T = 55 * (G.trud?.('czas') || 1);
    let l = G.time;
    await f.until(() => {
      const dt = Math.min(0.2, G.time - l);
      l = G.time;
      const Z = F.filter(q => q.h > 0);
      if (!Z.length) return 1;
      const p = G.p;
      f.mk = Z;
      if (p.car) {
        f.obj = 'Wysiądź i rozwiń wąż';
        return 0;
      }
      if (dist(p, c) > 42) {
        f.obj = 'Wąż nie sięga. Podjedź wozem bliżej';
        return 0;
      }
      const q = Z.sort((x, y) => dist(p, x) - dist(p, y))[0],
        r = dist(p, q);
      for (const x of Z) if (x !== q || r > 8) x.h = Math.min(100, x.h + dt * 1.6);
      if (r < 8 && W.los(p.x, p.z, q.x, q.z, 1.2)) {
        q.h -= dt * (17 + lvl('jazda') * 0.5);
        woda = q;
        if (p.v < 0.4) p.yaw = Math.atan2(q.x - p.x, q.z - p.z);
        if ((sy -= dt) < 0) {
          sy = 0.35;
          S.woda?.();
        }
        if (q.h <= 0) {
          S.good();
          xp('skr', 4);
        }
      }
      if (r < 1.7 && (op -= dt) < 0) {
        op = 0.8;
        C.damage(6);
        toast('Za blisko. Płaszcz się tli', 1500);
      }
      const w = T - (G.time - t0);
      f.obj =
        r < 8
          ? `Lejesz wodę. Ogniska: ${Z.length}, to: ${Math.max(0, q.h | 0)}%`
          : `Podejdź do ognia na kilka kroków. Ogniska: ${Z.length}${w < 0 ? ', dach zaczyna siadać' : ''}`;
      return 0;
    });
    const szyb = G.time - t0 < T,
      r = await ask(n, tx, ['Wszyscy wyszli?', { t: 'Sprawdź jeszcze raz górę', s: 'ryzyko, ale spokojny sen' }], a);
    let u = 0;
    if (r) {
      u = Math.random() < 0.75;
      if (u) {
        s().town += 4;
        await ask('Wrona', 'Na schodach siedział chłopiec z klatką. W klatce kanarek. Oddychali obaj.', ['Wynieś ich'], null);
      } else {
        C.damage(12);
        toast('Pusto. Tylko dym i czyjeś zdjęcia', 4000);
      }
    }
    xp('jazda', 18);
    s().town += 4;
    plac(95 + (z ? 15 : 0) + (szyb ? 25 : 0) + (u ? 30 : 0), 'ochotnicza straż');
  });
}
/* wóz pod remizą i karetka pod szpitalem czekają na miejscu; odjeżdżają z pamięci, gdy zostawisz je daleko */
let T0 = 2;
function sluzbowe(dt) {
  if ((T0 -= dt) > 0) return;
  T0 = 2;
  const p = G.p;
  if (p.indoor || G.stars || G.job || G.hold) return;
  for (const [typ, D] of [
    ['straz', PL.remiza?.door],
    ['sanit', W.places.szpital?.door]
  ]) {
    if (!D) continue;
    const L = G.cars.filter(c => c.type === typ && c.sluzb);
    for (const c of L)
      if (c !== p.car && dist(c, p) > 260) {
        c.keep = 0;
        c.kill();
      }
    const r = dist(D, p);
    if (r < 28 || r > 150 || L.some(c => !c.dead && dist(c, D) < 60)) continue;
    const [q, y] = roadNear(D.x, D.z),
      bx = -Math.cos(y) * 1.6,
      bz = Math.sin(y) * 1.6;
    if (G.cars.some(c => dist(c, { x: q[0], z: q[1] }) < 8)) continue;
    const c = typ === 'straz' ? woz(q[0] + bx, q[1] + bz, y) : new C.Car('sanit', q[0] + bx, q[1] + bz, y, { keep: 1, owned: 1, parked: 1, sluzb: 1 });
    if (c.hit(c.x, c.z, c.yaw)) {
      c.x = q[0];
      c.z = q[1];
    }
  }
}
export function setupStraz() {
  const D = PL.remiza.door,
    [x, z] = W.nearFree(D.x - D.nz * 2.5 + D.nx * 1.5, D.z + D.nx * 2.5 + D.nz * 1.5);
  G.spots.push({
    x,
    z,
    r: 2.4,
    label: 'Zgłoś się do straży',
    icon: 'P',
    ic: '#ff8a7a',
    name: 'Remiza: ochotnicza straż',
    when: () => !G.job && !G.hold,
    fn: () => pozar(null)
  });
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if (G.bot) return;
    tik(dt);
    sluzbowe(dt);
  };
  G.ogniska = () => OG;
}
