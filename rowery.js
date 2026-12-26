// Rowery: ludzie na rowerach w ruchu ulicznym, rowery oparte o mury (cudze i niczyje), właściciel, który biegnie za swoim.
import * as W from './world.js';
import * as C from './core.js';
import { toast } from './ui.js';
import { S } from './audio.js';
import { npc, inH, PL } from './city.js';
const { G, dist, pickR, xp } = C,
  s = () => C.s,
  R = Math.random;
const KTO = [
  { coat: '#2a3a52', hat: 'mo', hatC: '#1e2a3c', must: 1 },
  { coat: '#4a4030', hat: 'kaszkiet', hatC: '#3a3020', must: 1, age: 0.7 },
  { woman: 1, coat: '#5a4038', hat: 'chusta', scarf: '#7a2a24' },
  { woman: 1, coat: '#3c4a48', hat: 'none', hair: '#5a3a1c', scarf: '#8a7a52' },
  { coat: '#33465a', pants: '#33465a', hat: 'kaszkiet', hatC: '#22303f' },
  { coat: '#1a1a1c', hat: 'fedora', hatC: '#131315', age: 0.5 },
  { coat: '#6a6250', hat: 'none', hair: '#6a4a2a', age: 0, fat: 0.92 }
];
G.rowerzysta = () => ({ ...pickR(KTO) });
/* gdzie stoją: [miejsce, czyj]; bez właściciela = niczyj, zardzewiały */
let M = [];
const KOL = ['#1c2a22', '#2a2a30', '#5a2a22', '#3a3a2a', '#22303a'],
  RDZA = '#6a3a20';
export const MIEJSCA = () => M;
function postaw(m) {
  const c = new C.Car('rower', m.x, m.z, m.y, { parked: 1, keep: 1, color: m.kto ? pickR(KOL) : RDZA });
  c.stoj = m;
  c.cudzy = m.kto || null;
  m.c = c;
}
function wlasciciel(c) {
  const m = c.stoj,
    p = G.p;
  if (!inH(6, 22) || R() < 0.25) {
    toast('Nikt nie patrzył. Rower jest twój do pierwszego zakrętu');
    return;
  }
  const [x, z] = W.nearFree(m.d.x, m.d.z),
    a = npc(G.rowerzysta(), x, z, m.kto, { still: 0, safe: 0, friend: 0, keep: 1 });
  a.kind = 'ped';
  a.x = x;
  a.z = z;
  let t = 0;
  toast(`${m.kto}: „Mój rower! Ludzie, łapcie!”`, 4500);
  G.halas?.(x, z, 20, 'krzyk');
  C.crime(1, x, z, 'kradzież roweru');
  a.script = (q, dt) => {
    t += dt;
    const d = dist(q, p);
    if (t > 11 || d > 60 || p.indoor) {
      q.script = null;
      q.keep = 0;
      q.st = 'walk';
      return;
    }
    if (p.car !== c) {
      if (dist(q, c) < 2 || t > 9) {
        q.script = null;
        q.keep = 0;
        q.st = 'walk';
        if (!c.dead && dist(q, c) < 2) {
          c.nouse = 1;
          c.keep = 0;
          toast('Zabiera rower i sprawdza dzwonek');
        }
        return;
      }
      q.chase(c, 5, dt);
      return;
    }
    q.chase(p, 5.6, dt);
    if (d < 1.7 && Math.abs(c.v) < 4.5) {
      c.v = 0;
      C.exitCar(1);
      q.m.userData.punch = 1;
      toast('Łapie za bagażnik. Lądujesz na bruku');
      C.damage(5);
      p.ogl = 0.6;
    }
  };
}
export function setupRowery() {
  const P = W.places,
    D = [
      [PL.mhd?.door, 'Sprzedawczyni Lodzia'],
      [PL.kiosk?.door, 'Kioskarz'],
      [PL.bar?.door, 'Gość baru'],
      [P.dworzec?.door, 'Dróżnik'],
      [P.liceum?.door, 'Nauczyciel'],
      [P.karol?.door, 'Organista'],
      [P.ratusz?.door, 'Woźny'],
      [PL.poczta?.door, 'Listonosz'],
      [P.szpital?.door, 'Pielęgniarz'],
      [P.mlyn?.door, null],
      [PL.remiza?.door, null],
      [P.sad?.door, null],
      [{ x: 126, z: 40 }, null]
    ];
  for (const [d, kto] of D) {
    if (!d) continue;
    let b = null;
    for (const r of [3.2, 4.2, 5.4, 7]) {
      for (let i = 0; i < 12 && !b; i++) {
        const a = i * 0.5236,
          x = d.x + Math.sin(a) * r,
          z = d.z + Math.cos(a) * r;
        if (!W.free(x, z, 0.55) || G.spots.some(q => Math.hypot(q.x - x, q.z - z) < 1.6)) continue;
        /* mur w zasięgu ręki: rower stoi wzdłuż niego */ for (let k = 0; k < 8; k++) {
          const e = k * 0.7854,
            sx = Math.sin(e),
            sz = Math.cos(e);
          if (
            W.solidAt(x + sx * 1.15, z + sz * 1.15) &&
            W.solidAt(x + sx * 1.15 + sz * 0.7, z + sz * 1.15 - sx * 0.7) &&
            W.solidAt(x + sx * 1.15 - sz * 0.7, z + sz * 1.15 + sx * 0.7)
          ) {
            b = { x: x + sx * 0.25, z: z + sz * 0.25, y: e + Math.PI / 2 };
            break;
          }
        }
      }
      if (b) break;
    }
    if (!b) {
      const [x, z] = W.nearFree(d.x + 3, d.z + 2.5, 0.5);
      b = { x, z, y: R() * 6 };
    }
    M.push({ ...b, d, kto, wz: -99 });
  }
  let w = 0,
    za = null;
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    const p = G.p;
    if (p.car !== za) {
      za = p.car;
      if (za?.stoj) {
        const m = za.stoj;
        m.wz = s().day;
        m.c = null;
        za.keep = 0;
        const c = za;
        if (m.kto && c.cudzy) {
          c.cudzy = null;
          wlasciciel(c);
        } else toast('Rdza, dzwonek i jeden hamulec. Jedzie');
        c.stoj = null;
      }
    }
    if ((w += dt) < 1) return;
    w = 0;
    if (G.bot || p.indoor) return;
    for (const m of M) {
      const d = Math.hypot(m.x - p.x, m.z - p.z);
      if (m.c?.dead) m.c = null;
      if (m.c && d > 190) {
        m.c.kill();
        m.c = null;
      }
      if (!m.c && d < 150 && d > 26 && s().day > m.wz && !G.cars.some(c => Math.hypot(c.x - m.x, c.z - m.z) < 1.6)) postaw(m);
    }
    for (const c of G.cars)
      if (c.type === 'rower' && c.ai && c.v > 2 && dist(c, p) < 9 && G.time - (c.dzw || -9) > 7) {
        const f = (p.x - c.x) * Math.sin(c.yaw) + (p.z - c.z) * Math.cos(c.yaw);
        if (f > 1.5) {
          c.dzw = G.time;
          S.klakson('rower', 0.5);
        }
      }
  };
}
