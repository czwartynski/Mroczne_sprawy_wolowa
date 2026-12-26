// Rezerwa: gdy w baku zostaje mało, zapala się lampka z napisem, a strzałka i odległość prowadzą do najbliższego CPN-u.
import * as W from './world.js';
import * as C from './core.js';
import { ui } from './ui.js';
import { S } from './audio.js';
import { trasa, dl, ustaw, wybrany } from './cel.js';
const { G, dist } = C,
  ST = [];
let el = null,
  T = 0,
  wl = null,
  moj = 0;
export const PROG = 16;
/* dystrybutor przy krawężniku: słupek, tarcza, kula z napisem i wąż */
export function dystrybutor(q, y) {
  let p = null;
  for (const o of [5, -5, 6.4, -6.4, 8, -8])
    for (const l of [0, 4, -4, 8]) {
      const x = q[0] + Math.cos(y) * o + Math.sin(y) * l,
        z = q[1] - Math.sin(y) * o + Math.cos(y) * l;
      if (!p && W.free(x, z, 0.7) && !W.lampPos.some(L => Math.hypot(L[0] - x, L[1] - z) < 1.6)) p = [x, z];
    }
  if (!p) return null;
  const [x, z] = p,
    a = -y;
  W.prop(C.scene, (g, c) => {
    g.box(x, z, 1.5, 1.1, 0, 0.14, a, c('#8d8a80'), 7);
    g.box(x, z, 0.62, 0.46, 0.14, 1.62, a, c('#a8322a'), 7);
    g.box(x, z, 0.66, 0.5, 0.95, 1.42, a, c('#e2d8bc'), 7);
    g.box(x, z, 0.5, 0.52, 1.08, 1.34, a, c('#22201c'), 7);
    g.cone(x, z, 0.07, 1.62, 1.76, 8, c('#d8d2c0'), 0, 0.07, 7);
    g.cone(x, z, 0.12, 1.76, 1.93, 14, c('#f1e6c2'), 0, 0.22, 7);
    g.cone(x, z, 0.22, 1.93, 2.12, 14, c('#f1e6c2'), 0, 0.1, 7);
    const k = Math.cos(y) * 0.38,
      m = -Math.sin(y) * 0.38;
    g.box(x + k, z + m, 0.05, 0.05, 0.45, 1.3, a, c('#191714'), 7);
    g.box(x + k, z + m, 0.09, 0.16, 1.2, 1.36, a, c('#6a6a66'), 7);
  });
  const i = W.idx(x, z);
  if (!W.solid[i]) W.solid[i] = 1;
  W.build.glow?.(x, z, 7, '255,190,110', 0.5);
  return p;
}
export const stacja = (q, n) => {
  const o = { x: q[0], z: q[1], n };
  ST.push(o);
  return o;
};
/* najbliższa po drogach, nie w linii prostej */
export function najblizsza(p) {
  let b = null,
    d = 1e9,
    P = null;
  for (const q of ST) {
    const t = trasa(p, q),
      l = dl(t);
    if (l < d) {
      d = l;
      b = q;
      P = t;
    }
  }
  return b && { q: b, d, P };
}
const zgas = () => {
  if (wl) {
    wl = null;
    if (el) el.hidden = true;
  }
  if (moj) {
    if (wybrany()?.cpn) ustaw(null, 1);
    moj = 0;
  }
};
G.rezerwa = () => wl;
export function setupRezerwa() {
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if ((T -= dt) > 0 || G.bot) return;
    T = 0.25;
    const p = G.p,
      c = p.car;
    if (!c || c.m.userData.bez || c.pal === undefined || c.pal > (wl === c ? PROG + 4 : PROG) || p.indoor) return zgas();
    const g = najblizsza(p);
    if (!g) return;
    const cel = () => ({ x: g.q.x, z: g.q.z, n: g.q.n, cpn: 1 });
    if (!el) {
      el = document.createElement('button');
      el.id = 'rez';
      el.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21V4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v9h1.5A2.5 2.5 0 0 1 18 15.500V18a1 1 0 0 0 2 0V9.400l-2.700-2.700 1.300-1.300L22 8.700V18a3 3 0 0 1-6 0v-2.500a.5.5 0 0 0-.5-.5H14v6h1v1.500H3V21zM6.500 4.500V10h5V4.500z"/></svg><span><b>Rezerwa</b> Jedź zatankuj<small></small></span><i></i>';
      el.onpointerdown = e => e.stopPropagation();
      el.onclick = e => {
        e.stopPropagation();
        el.blur();
        if (el.q) {
          ustaw(el.q);
          moj = 1;
        }
      };
      document.querySelector('#hud').append(el);
    }
    if (wl !== c) {
      wl = c;
      S.tick?.();
      el.hidden = false;
    }
    el.q = cel();
    /* bez własnego celu prowadzą też strzałki na jezdni; cudzego celu nie ruszam */
    if (!wybrany() && dist(p, g.q) > 14 && !moj) {
      ustaw(cel(), 1);
      moj = 1;
    }
    let i = 1,
      s = 0;
    while (i < g.P.length - 1 && (s = Math.hypot(g.P[i][0] - p.x, g.P[i][1] - p.z)) < 22) i++;
    const [x, z] = g.P[i],
      yaw = Math.atan2(x - p.x, z - p.z),
      k = c.yaw - yaw,
      m = g.d;
    el.lastChild.style.transform = `rotate(${Math.atan2(Math.sin(k), Math.cos(k)).toFixed(2)}rad)`;
    const tx = `${g.q.n}, ${m > 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(10, Math.round(m / 10) * 10) + ' m'}. ${c.pal <= 0 ? 'Bak pusty' : 'W baku ' + Math.ceil(c.pal) + '%'}`;
    const w = el.querySelector('small');
    if (w.textContent !== tx) w.textContent = tx;
    el.classList.toggle('pil', c.pal < 6);
    el.style.visibility = ui.open || G.photo || G.foto || G.cine ? 'hidden' : '';
  };
}
