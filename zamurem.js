// Dziedziniec więzienia: kto się tam znajdzie bez zadania (przez mur albo po wpadce), zawsze ma jak wyjść. Żółty znacznik przy furtce, a po chwili klawisz wyprowadza sam.
import * as W from './world.js';
import * as C from './core.js';
import { toast } from './ui.js';
import { zaMurem, mur as B } from './story.js';
const { G } = C,
  LIMIT = 45;
let t = 0,
  wpadka = -99,
  idzie = 0,
  spot = null;
const wolny = () => !G.bot && !G.zone && !G.areszt && !G.dying && !idzie && !G.p.indoor && zaMurem(G.p);
const usun = () => {
  if (!spot) return;
  const i = G.spots.indexOf(spot);
  if (i >= 0) G.spots.splice(i, 1);
  spot = null;
};
/* za mur: spod furtki od strony torów; towarzysz wychodzi razem z tobą */
async function wyjdz(tekst) {
  if (idzie) return;
  idzie = 1;
  usun();
  try {
    await C.fade(() => {
      const [x, z] = B.out;
      C.tele(x - 1.5, z, -Math.PI / 2);
      for (const a of G.actors) if (a.leader === G.p) [a.x, a.z] = W.nearFree(x - 3, z + 1.5);
      if (G.stars > 1) C.setStars(1);
    });
    toast(tekst, 5500);
  } finally {
    idzie = 0;
    t = 0;
  }
}
/* najbliższe wolne miejsce przy furtce po wewnętrznej stronie, do którego da się dojść */
function furtka() {
  for (const [dx, dz] of [
    [3, 0],
    [4, 2],
    [4, -2],
    [6, 0],
    [7, 4],
    [7, -4]
  ]) {
    const [x, z] = W.nearFree(B.br.x + dx, B.br.z + dz, 0.5);
    if (!zaMurem({ x, z })) continue;
    const e = W.gridPath(G.p.x, G.p.z, x, z).at(-1);
    if (e && Math.hypot(e[0] - x, e[1] - z) < 1.5) return { x, z };
  }
  return { x: G.p.x, z: G.p.z };
}
export const wMurach = () => ({ spot, t });
export function setupZaMurem() {
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    /* misja trwa: wychodzi się tak, jak każe misja */
    if (G.zone && zaMurem(G.p)) {
      wpadka = G.time;
      return;
    }
    if (!wolny()) {
      if (spot && !idzie) usun();
      t = 0;
      return;
    }
    t += dt;
    /* rozdział właśnie się nie udał: nie zostajesz w środku */
    if (G.time - wpadka < 6) {
      if (t > 2) {
        wpadka = -99;
        wyjdz('Klawisz odprowadził cię za furtkę. Bez słowa, za to z kopniakiem');
      }
      return;
    }
    if (!spot && t > 0.5) {
      const f = furtka();
      spot = {
        ...f,
        r: 3,
        label: 'Wymknij się furtką',
        name: 'Wyjście',
        icon: '⇥',
        ic: '#e9b44c',
        pri: 7,
        fn: () => wyjdz('Zasuwa od środka, nikt nie patrzył. Jesteś za murem')
      };
      G.spots.push(spot);
      toast('Jesteś na terenie więzienia. Wyjdź furtką od strony torów (znacznik), zanim zrobi to klawisz', 6500);
    }
    if (t > LIMIT) wyjdz('„A pan do kogo?” Klawisz wyprowadził cię za mur');
  };
}
