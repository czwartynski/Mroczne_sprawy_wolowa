// Reżyserowane wstawki 3D: przyjazd na peron, bank z bliska, podejście ekipy, komenda. Silnik kadrów to scena() z watki.js; klik przewija kadr, Esc całość.
import * as W from './world.js';
import * as C from './core.js';
import { npc } from './city.js';
import { S } from './audio.js';
import { scena } from './watki.js';
import { staje, odjazd } from './akcje.js';
import { uklady } from './gmachy.js';
const { G } = C,
  s = () => C.s;
/* punkt w układzie budynku: u wzdłuż osi, v w poprzek, y wysokość */
const na = k => (u, v, y) => {
  const [x, z] = uklady[k].F(u, v);
  return [x, y, z];
};
const raz = k => {
  if (G.bot || s().fl['sc_' + k]) return false;
  return (s().fl['sc_' + k] = 1);
};
const statysta = (o, p, pose = {}) => npc(o, p[0], p[2], '', { ghost: 1, safe: 1, pose });
const idzie = (a, p, v) => {
  a.path = [[p[0], p[2]]];
  a.script = (q, dt) => (q.path.length ? q.follow(v, dt) : (q.v = 0));
};

/* ostatni pociąg: wjazd, Zenek wysiada, skład odchodzi, zostaje sam pod tablicą */
export async function przyjazd() {
  if (!raz('przyjazd')) return false;
  const D = na('dworzec'),
    p = G.p,
    staw = (u, v, y) => {
      const q = D(u, v, 0);
      p.path = [];
      C.tele(q[0], q[2], y);
    };
  staw(80.6, -656.5, 0);
  p.m.visible = false;
  staje(30);
  await scena([
    {
      od: D(44, -657.2, 1.35),
      do: D(46.5, -657.7, 1.7),
      na: D(78, -654.4, 2),
      t: 7.5,
      f: 38,
      ukryj: 1,
      cap: 'Wołów, sierpień 1962. Ostatni pociąg wyrzucił mnie na peron jak niedopałek.'
    },
    {
      od: D(71.6, -657.7, 1.62),
      do: D(71, -658.2, 1.6),
      na: () => [p.x, 1.5, p.z],
      t: 5.5,
      f: 36,
      start: () => {
        staw(80.6, -656.5, 0);
        const q = D(74.9, -658.2, 0);
        p.path = [[q[0], q[2]]];
      },
      cap: 'Pięć lat za cudze winy. Kieszenie puste, w płucach deszcz.'
    },
    {
      od: D(80, -661.6, 1.7),
      do: D(82, -661.2, 2.1),
      na: () => {
        const q = D(70, -655.4, 1.5);
        return [(p.x + q[0]) / 2, 1.5, (p.z + q[2]) / 2];
      },
      t: 7,
      f: 46,
      start: () => {
        odjazd();
        p.yaw = Math.atan2(...(([x, , z]) => [x - p.x, z - p.z])(D(72, -650, 0)));
      }
    },
    {
      od: D(75.3, -661.6, 1.25),
      do: D(75.8, -661.1, 1.6),
      na: D(80, -660, 2.05),
      t: 6,
      f: 50,
      start: () => {
        staw(79, -660.6, 0);
        p.yaw = Math.atan2(...(([x, , z]) => [x - p.x, z - p.z])(D(70, -662.5, 0)));
      },
      cap: 'Nikt nie czekał. A jednak ktoś zapalił papierosa.'
    }
  ]);
  return true;
}

/* bank z bliska: brama, kraty, wieżyczka */
export async function bank() {
  if (!raz('bank')) return;
  const B = na('bank'),
    t = s().t;
  await scena([
    {
      od: B(331, 176, 2),
      do: B(338, 172, 2.6),
      na: B(354, 167, 7),
      t: 5,
      f: 48,
      cap: 'Plac Sobieskiego 6. Jedyny bank w mieście. Trzymał utargi wszystkich sklepów i wypłaty z całej okolicy.'
    },
    {
      od: B(349, 160.5, 1.5),
      do: B(349.4, 166.5, 1.6),
      na: B(354, 169.5, 2.6),
      t: 4.5,
      f: 50,
      cap: 'Kraty w oknach, mury jak w twierdzy i jeden strażnik na całą noc.'
    },
    { od: B(347, 178.5, 1.4), do: B(348.5, 177.2, 1.6), na: B(354, 176.2, 1.7), t: 3.5, f: 44 }
  ]);
  s().t = t;
}

/* noc skoku: trzy cienie idą wzdłuż muru */
export async function podejscie(L) {
  if (!raz('skok')) return;
  const B = na('bank'),
    E = L.map((o, i) => {
      const a = statysta(o, B(351.4 - (i % 2) * 0.7, 154 - i * 1.7, 0));
      idzie(a, B(351.6 - (i % 2) * 0.6, 174 - i * 1.5, 0), 1.7);
      return a;
    });
  await scena([
    { od: B(348.6, 171.5, 1), do: B(349.2, 170.5, 1.15), na: () => [E[0].x, 1.4, E[0].z], t: 6, f: 40 },
    {
      od: B(350.2, 178.6, 1.5),
      do: B(349.8, 177.6, 1.6),
      na: () => [E[0].x, 1.45, E[0].z],
      t: 4.5,
      f: 38,
      cap: 'Nikt nic nie mówił. Lewar brzęknął raz i wszyscy przestaliśmy oddychać.'
    }
  ]);
  E.forEach(a => a.kill());
}

/* komenda: światło w oknach i człowiek, który nie śpi */
export async function komenda(o) {
  if (!raz('komenda')) return;
  const K = na('komenda'),
    t = s().t,
    a = statysta(o, K(126.6, -8.6, 0), { smoke: 1 }),
    h = K(118, 4, 0);
  a.yaw = Math.atan2(h[0] - a.x, h[2] - a.z);
  a.script = q => (q.v = 0);
  s().t = 22 * 60 + 40;
  await scena([
    {
      od: K(103, 9, 3),
      do: K(108, 6, 2.6),
      na: K(128, -11, 5),
      t: 5.5,
      f: 46,
      cap: 'Po skoku w tym gmachu nie gasło światło. Mieli numery wszystkich nowych pięćsetek.'
    },
    { od: K(123.4, -5, 1.5), do: K(124.2, -5.6, 1.55), na: () => [a.x, 1.5, a.z], t: 4, f: 34, cap: 'A kapitan Zaręba miał czas.' }
  ]);
  a.kill();
  s().t = t;
}
