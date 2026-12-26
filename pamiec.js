// Pamięć miasta: przechodnie zapamiętują, co im zrobiłeś, i wracają. Skrzywdzeni donoszą i podbijają ceny, wdzięczni kryją przed milicją. Poznają po twarzy, płaszczu i fryzurze.
import * as C from './core.js';
import * as W from './world.js';
import { ask, toast, ui } from './ui.js';
import { heard, notes, tekst } from './targ.js';
const { G, dist, clamp, pickR, cash, give, xp, lvl } = C,
  s = () => C.s,
  M = () => (s().mem ||= { l: [], n: 0 }),
  R = Math.random;
/* waga czynu i jak o nim mówi miasto; dni pamięci: złe 10, dobre 14 */
export const CZYN = {
  pobil: [-3, 'dostał od ciebie po głowie', 'dostała od ciebie po głowie'],
  okradl: [-2, 'okradłeś go', 'okradłeś ją'],
  potracil: [-3, 'potrąciłeś go autem', 'potrąciłeś ją autem'],
  poczestowal: [1, 'poczęstowałeś go', 'poczęstowałeś ją'],
  pomogl: [2, 'pomogłeś mu', 'pomogłeś jej'],
  zgoda: [1, 'przeprosiłeś i zapłaciłeś', 'przeprosiłeś i zapłaciłeś']
};
const ubior = () => ({ k: s().look, h: s().wl?.hair || '' }),
  dni = r => s().day - r.d,
  swiezy = r => dni(r) < (r.z < 0 ? 10 : 14),
  zywy = r => G.actors.some(a => a.pm === r && !a.dead);
export const lista = () => M().l.filter(swiezy);
/* nowy wpis albo zmiana zdania o kimś, kto już cię zna */
export function zapamietaj(a, w) {
  if (G.bot || !a?.o || a.sas || a.kind !== 'ped' || a.keep || a.o.dziecko) return null;
  const v = CZYN[w][0],
    m = M();
  let r = a.pm;
  if (r) {
    if (r.w === w && r.d === s().day) return r;
    r.z = v < 0 ? Math.min(v, r.z + v) : w === 'zgoda' ? 0 : clamp(r.z + v, -5, 5);
    r.z = Math.max(-5, r.z);
    r.w = w;
    r.d = s().day;
    r.u = ubior();
    return r;
  }
  const o = { ...a.o, face: a.o.face ?? a.o.fid };
  delete o.fid;
  r = a.pm = { id: ++m.n, n: a.name, o, z: v, w, d: s().day, u: ubior() };
  m.l = m.l.filter(swiezy);
  m.l.push(r);
  if (m.l.length > 24) {
    m.l.sort((x, y) => Math.abs(y.z) - Math.abs(x.z) || y.d - x.d);
    m.l.length = 24;
  }
  return r;
}
/* rozpoznanie: ten sam płaszcz i fryzura zdradzają od razu, zmiana jednego myli, obu prawie zawsze */
export const szansa = r => {
  const u = ubior(),
    a = (r.u.k !== u.k) + (r.u.h !== u.h);
  return clamp([1, 0.4, 0.1][a] * (s().t > 1200 || s().t < 360 ? 0.7 : 1), 0, 1);
};
/* ceny: skrzywdzeni opowiadają w kolejkach, wdzięczni też */
export const ceny = () => {
  const L = lista(),
    z = L.filter(r => r.z < 0).length,
    d = L.filter(r => r.z > 0).length;
  return clamp(1 + z * 0.05 - d * 0.03, 0.85, 1.3);
};
G.cenaMiasta = ceny;
G.opinia = () => {
  const k = ceny();
  return k > 1.04 ? ' W sklepach już o tobie mówią, stąd ceny.' : k < 0.96 ? ' Ktoś dobrze o tobie mówił, stąd ceny.' : '';
};
/* znajomy wraca na ulicę zamiast nieznajomego */
G.wraca = () => {
  if (G.bot || R() > 0.4) return null;
  const L = lista().filter(r => r.z && !zywy(r));
  return L.length ? pickR(L) : null;
};
G.wrocil = (a, r) => {
  a.pm = r;
  a.name = r.n;
  if (r.z > 0) {
    a.uf = (a.uf || 0) + 0.25 + r.z * 0.08;
    a.lubi = 1;
  }
};
const pl = (r, a, b) => (r.o.woman ? b : a);
const ZLE = {
  pobil: ['To on! To on mnie wtedy pobił!', 'Poznaję ten płaszcz. Żebra też go poznają.'],
  okradl: ['Mój portfel! Ten człowiek ma mój portfel!', 'Złodziej! Ta twarz mi się śniła przez tydzień!'],
  potracil: ['To ten, co jeździ po chodnikach!', 'Trzy dni w szpitalu przez pana auto!']
};
/* skrzywdzony odchodzi szybkim krokiem na komendę; dogonisz go, to jeszcze można porozmawiać */
function donos(a, r) {
  const t0 = G.time;
  let gdz = null;
  a.don = 1;
  toast(`${r.n} ${pl(r, 'poznał', 'poznała')} cię i idzie po milicję. Dogoń i pogadaj albo zniknij`, 5500);
  G.halas?.(a.x, a.z, 14, 'krzyk');
  a.script = (q, dt) => {
    if (q.st === 'busy' || ui.open) {
      q.v = 0;
      return;
    }
    if (!q.don) {
      q.script = null;
      q.st = 'walk';
      q.path = [];
      return;
    }
    if (!q.path.length) {
      const n = Math.atan2(q.x - G.p.x, q.z - G.p.z);
      gdz = [q.x + Math.sin(n) * 26, q.z + Math.cos(n) * 26];
      q.path = W.gridPath(q.x, q.z, ...gdz);
      if (!q.path.length) q.path = [gdz];
    }
    q.follow(2.7, dt);
    if (G.time - t0 > 16) {
      q.don = 0;
      if (!q.down) {
        C.setStars(Math.max(G.stars, r.z <= -3 ? 2 : 1));
        toast(`${r.n} ${pl(r, 'doniósł', 'doniosła')}. Podaje rysopis: ${C.LOOKN[r.u.k]?.toLowerCase() || 'płaszcz'}`, 5000);
        r.z = Math.min(-1, r.z + 1);
        r.dn = s().day;
      }
    }
  };
}
/* wdzięczny widzi, że cię szukają */
let kryT = 0;
function kryje(a, r) {
  if (G.time < kryT || G.stars > 2 || G.actors.some(m => m.kind === 'mo' && !m.down && dist(m, G.p) < 9)) return;
  kryT = G.time + 90;
  C.setStars(G.stars - 1);
  G.zmylka = G.time;
  a.yaw = Math.atan2(G.p.x - a.x, G.p.z - a.z) + Math.PI;
  r.d = s().day;
  toast(`${r.n} pokazuje milicji drugą stronę: „Tamtędy pobiegł!”`, 5000);
}
/* rozmowa z kimś, kto pamięta; zwraca 1, gdy na tym koniec */
G.pamieta = async a => {
  const r = a.pm;
  if (!r || !swiezy(r) || !r.z) return 0;
  if (r.z < 0) {
    if (!a.poz && R() > szansa(r)) {
      a.poz = 2;
      return 0;
    }
    if (a.poz === 2) return 0;
    a.poz = 1;
    const ile = -r.z * 30,
      sz = clamp(0.35 + lvl('gadka') * 0.09 + (r.w === 'okradl' ? 0 : 0.05), 0.1, 0.85);
    const k = await ask(
      r.n,
      a.don ? 'Niech pan mnie nie zatrzymuje. Idę na komendę i pan wie dlaczego.' : pickR(ZLE[r.w] || ['Ja pana pamiętam. Niedobrze pamiętam.']),
      [
        { t: `Przeproś i daj ${ile} zł`, off: s().money < ile, s: 'zapomni na pewno' },
        { t: 'Przeproś', s: Math.round(sz * 100) + '%' },
        { t: '„Źle pan trafił. To nie ja”', s: Math.round((sz - 0.1) * 100) + '%' },
        'Odejdź'
      ],
      a
    );
    if (k === 0) {
      cash(-ile, 'zadośćuczynienie');
      zapamietaj(a, 'zgoda');
      a.don = 0;
      s().town += 2;
      await ask(r.n, 'Pieniądze wezmę. Twarz zapomnę. Proszę mi w tym nie przeszkadzać.', ['Dziękuję'], a);
      return 1;
    }
    if (k === 3) return 1;
    const ok = R() < sz - (k === 2 ? 0.1 : 0);
    xp('gadka', ok ? 14 : 5);
    if (ok) {
      a.don = 0;
      r.z = k === 1 ? 0 : -1;
      r.w = k === 1 ? 'zgoda' : r.w;
      if (k === 2) a.poz = 2;
      await ask(
        r.n,
        k === 1 ? 'No dobrze. Każdemu się zdarza. Ale nie dwa razy.' : 'Może i nie pan. Wszyscy teraz chodzą w takich płaszczach.',
        ['Miłego dnia'],
        a
      );
      return 1;
    }
    await ask(r.n, k === 1 ? 'Przeprosiny pan powie sierżantowi. On je zapisze.' : 'Oczy mam dobre. Pamięć lepszą.', ['Trudno'], a);
    if (!a.don) {
      a.st = 'walk';
      donos(a, r);
    }
    return 1;
  }
  if (a.dz === s().day) return 0;
  a.dz = s().day;
  if (r.pd === s().day) return 0;
  r.pd = s().day;
  const u = R();
  if (u < 0.4) {
    const q = heard(null, 0.04);
    if (q) {
      notes()[q].od = r.n;
      await ask(r.n, 'Pan mi wtedy pomógł, to i ja panu coś powiem. ' + tekst(q), ['Zapamiętam'], a);
      return 0;
    }
  }
  if (u < 0.7) {
    await ask(r.n, 'A, to pan! Mam jedną kartkę za dużo. Proszę nie dziękować, bo się rozmyślę.', ['Dziękuję'], a);
    give('kartka');
    return 0;
  }
  await ask(
    r.n,
    r.o.woman
      ? 'Dzień dobry panu. Mówiłam mężowi, że są jeszcze w tym mieście ludzie.'
      : 'Dzień dobry panu. Mówiłem żonie, że są jeszcze w tym mieście ludzie.',
    ['Pozdrowienia'],
    a
  );
  return 0;
};
/* wiersz do „Spraw” */
export function podsumowanie() {
  const L = lista(),
    z = L.filter(r => r.z < 0).sort((a, b) => a.z - b.z),
    d = L.filter(r => r.z > 0),
    k = Math.round((ceny() - 1) * 100);
  if (!z.length && !d.length) return null;
  const n = z[0] || d[0];
  return {
    gr: 'Pamięć miasta',
    t: z.length > d.length ? 'Mówią o tobie źle' : d.length > z.length ? 'Mówią o tobie dobrze' : 'Zdania są podzielone',
    o: `${n.n}: ${CZYN[n.w][n.o.woman ? 2 : 1]}. Pamięta źle: ${z.length}, dobrze: ${d.length}.${k ? ` Ceny ${k > 0 ? '+' : '−'}${Math.abs(k)}%` : ''}`,
    d: '',
    fn: null,
    k: z.length > d.length ? 'zle' : 'dob',
    hint: () => [
      'Ludzie poznają po płaszczu i fryzurze. Jedno i drugie można zmienić.',
      'Skrzywdzonego dogoń i przeproś albo zapłać, wtedy zapomina. Fryzjer Brzytwa i inne ubranie sprawiają, że prawie nikt cię nie pozna. Kto dostał papierosa, czekoladę albo kartkę, ten kryje cię przed milicją. Złe rzeczy miasto pamięta dziesięć dni.'
    ]
  };
}
export function setupPamiec() {
  const P = C.Actor.prototype,
    ko = P.ko,
    hu = P.hurt;
  P.ko = function (by) {
    if (by) {
      zapamietaj(this, this.potT === G.time ? 'potracil' : 'pobil');
      this.don = 0;
    }
    return ko.call(this, by);
  };
  P.hurt = function (n, by) {
    const r = hu.call(this, n, by);
    if (by && n > 2 && this.kind === 'ped' && !this.down) zapamietaj(this, this.potT === G.time ? 'potracil' : 'pobil');
    return r;
  };
  let T = 0;
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if ((T -= dt) > 0 || G.bot) return;
    T = 0.3;
    const p = G.p;
    if (p.indoor || p.car || G.story?.nomo || G.areszt || ui.open) return;
    for (const a of G.actors) {
      const r = a.pm;
      if (!r || !r.z || a.down || a.dead || a.don || a.st !== 'walk' || a.script) continue;
      const d = dist(a, p);
      if (d > (r.z > 0 && G.stars ? 24 : 13) || !a.sees(p, 26, 1.4)) continue;
      if (r.z > 0) {
        if (G.stars) kryje(a, r);
        else if (!a.hej && d < 9) {
          a.hej = 1;
          toast(
            `${r.n} ${pl(r, 'uchyla kapelusza', 'kiwa ci głową')}: „Dzień dobry, panie Wrona”`.replace(
              'uchyla kapelusza',
              r.o.hat === 'none' ? 'kiwa ci głową' : 'uchyla kapelusza'
            ),
            3500
          );
        }
        continue;
      }
      if (a.poz || r.dn === s().day) continue;
      a.poz = R() < szansa(r) ? 1 : 2;
      if (a.poz === 1 && !G.hold) donos(a, r);
    }
  };
}
