// Rozmowy z przechodniami: typ człowieka × pora dnia × opinia o graczu. Historia miasta, plotki, kieszenie.
import * as C from './core.js';
import { zapamietaj } from './pamiec.js';
import { ask, toast, ui } from './ui.js';
import { inH, RUM, errand, debt } from './city.js';
import { opowiesc, odkryj } from './kronika.js';
import { heard, tekst, notes } from './targ.js';
import { okradnij, town, Z } from './zycie.js';
const { G, pickR, dist, clamp, lvl, xp, cash, has, give } = C,
  s = () => C.s;
/* z: zaufanie bazowe, n: poprawka nocna */
const TYP = {
  gadula: {
    z: 0.75,
    n: -0.25,
    d: ['O, pan! Pan nie wie, co się stało! Ja też nie, ale opowiem.', 'Pan stanie, pan posłucha, bo ja drugi raz nie powtórzę. No, trzeci.'],
    o: ['Pan mnie nie zaczepia po ciemku, ja mam słabe serce i mocną parasolkę.'],
    nie: 'Wszystko bym panu powiedziała, ale akurat dziś wiem tylko rzeczy, których nie wolno.'
  },
  sluzbista: {
    z: 0.35,
    n: -0.3,
    d: ['Pan w jakiej sprawie? Proszę o krótkie zapytanie, najlepiej na piśmie.', 'Informacji udzielam w godzinach urzędowania. Czyli nie.'],
    o: ['Po zmroku nie udzielam żadnych informacji. Nawet, która godzina.'],
    nie: 'Nie jestem upoważniony. Do niczego, prawdę mówiąc.'
  },
  lekliwy: {
    z: 0.45,
    n: -0.35,
    d: ['Ja nic nie wiem! A o co chodzi?', 'Pan nie z urzędu? Na pewno? To proszę mówić ciszej, i tak nie słucham.'],
    o: ['Proszę! Portfel mam pusty, zegarek stoi, a żona czeka z wałkiem!'],
    nie: 'Ja mam rodzinę. I kota. Kot jest nerwowy.'
  },
  cwaniak: {
    z: 0.5,
    n: 0.2,
    d: ['Pan szuka czy pan ucieka? Pytam, bo cennik inny.', 'Mam zegarki. Mam też cudze zegarki, dwa razy tańsze.'],
    o: ['No, wreszcie ktoś normalny. W dzień się tu nie da gadać, same dzienne ludzie.', 'Cicho, noc ma dobre uszy. Ale ja mam dobrą cenę.'],
    nie: 'Za friko to jest deszcz. A i to nie zawsze.'
  },
  uczony: {
    z: 0.65,
    n: -0.12,
    d: [
      'Stoi pan dokładnie na granicy dawnych murów. Kto wtedy wracał po dziesiątej, spał przed bramą.',
      'Pan się rozgląda. Dobrze. Nikt się tu nie rozgląda od wojny.'
    ],
    o: ['O tej porze widać miasto takie, jakie było. Proszę tylko iść po jasnym.'],
    nie: 'Przepraszam, śpieszę się. Historia poczeka, robi to zawodowo.'
  },
  kpiarz: {
    z: 0.55,
    n: -0.05,
    d: ['Ładny płaszcz. Nieboszczyk nie protestował?', 'Pan tak blado wygląda. To z przydziału czy z choroby?'],
    o: ['Kapelusz w nocy? Pan na pogrzeb czy z pogrzebu?'],
    nie: 'Powiem panu tyle: nie powiem.'
  }
};
const N = { gadula: 2, sluzbista: 1, lekliwy: 2, cwaniak: 1, uczony: 1.4, kpiarz: 1.4 };
function typ(a) {
  if (a.typ) return a.typ;
  const noc = inH(21, 5),
    L = Object.entries(N).map(([k, w]) => [k, k === 'cwaniak' && noc ? w * 3.5 : noc && k === 'gadula' ? 0.6 : w]);
  let r = Math.random() * L.reduce((x, y) => x + y[1], 0);
  for (const [k, w] of L) if ((r -= w) < 0) return (a.typ = k);
  return (a.typ = 'kpiarz');
}
export const ufa = a => {
  const t = TYP[typ(a)],
    noc = inH(21, 5);
  return clamp(
    t.z + s().town * 0.007 + lvl('gadka') * 0.05 + (a.uf || 0) + (a.prom || 0) * 0.2 + (noc && s().town < 45 ? t.n : 0) - (G.stars ? 0.3 : 0),
    0.05,
    0.97
  );
};
const ODP = { histo: ['Ciekawe', 'Pierwsze słyszę'], rum: ['Dzięki', 'Nie było tej rozmowy'] };
const PIJ = [
  'Pan jest mój przyjaciel. Jedyny. Jak pan ma na imię?',
  'Ja jestem trzeźwy. To chodnik jest krzywy. Od Niemców krzywy.',
  'Żona mówi, że za dużo gadam. Żona! Zaraz panu powiem, co żona mówi o sąsiadach!',
  'Ciii. Kierownik mieszka na pierwszym. A ja jestem dziś na zwolnieniu.'
];
/* podpity: wieczorem co trzeci, resztę załatwia twoja butelka */
export const prom = a => (a.prom ??= inH(18, 4) && !a.o.dziecko && Math.random() < 0.34 ? 0.4 + Math.random() * 0.7 : 0);
/* paczka na pięć częstowań, butelka na cztery kieliszki; zwraca 1, gdy to był lepszy sort */
G.fajka = lep => {
  const k = (lep && has('carmeny')) || !has('papierosy') ? 'carmeny' : 'papierosy',
    f = s().fl;
  f['n_' + k] = (f['n_' + k] ?? 5) - 1;
  if (f['n_' + k] <= 0) {
    give(k, -1);
    f['n_' + k] = 5;
  }
  return k === 'carmeny' ? 1 : 0;
};
G.kieliszek = () => {
  const f = s().fl;
  f.n_wod = (f.n_wod ?? 4) - 1;
  if (f.n_wod <= 0) {
    give('wodka', -1);
    f.n_wod = 4;
  }
};
export async function rozmowa(a) {
  const k = typ(a),
    t = TYP[k],
    noc = inH(21, 5),
    st = a.st;
  a.st = 'busy';
  a.yaw = Math.atan2(G.p.x - a.x, G.p.z - a.z);
  a.pose.talk = 1;
  try {
    if (a.pm && (await G.pamieta(a))) return;
    if (!a.said && Math.random() > ufa(a) + 0.35) {
      a.said = 1;
      await ask(a.name, pickR(noc ? t.o : [t.nie]), ['Spokojnie, już idę'], a);
      if (noc && k === 'lekliwy') {
        a.st = 'flee';
        a.fl = 6;
        G.krzyk?.(a, '„Ratunku, zaczepiają!”');
      }
      return;
    }
    const tk = t => Math.round(clamp(t, 0.05, 0.95) * 100) + '%',
      o = [
        { t: 'Co słychać w mieście?', k: 'rum' },
        { t: 'Opowiedz coś o Wołowie', k: 'his' },
        { t: 'Jest jakaś robota?', k: 'rob' }
      ];
    const pj = prom(a);
    if (pj > 0.3)
      o.splice(2, 0, { t: 'Wyciągnij z niego sekret', s: tk(0.45 + pj * 0.35 + (a.uf || 0) * 0.3) + (pj > 0.9 ? ', może pleść bzdury' : ''), k: 'sek' });
    if (has('papierosy') || has('carmeny')) {
      if (!a.zap) o.push({ t: 'Poczęstuj papierosem', s: has('carmeny') ? 'Carmen, robi wrażenie' : 'lody pękają', k: 'pap' });
      if (G.stars === 1)
        o.push({ t: 'Papieros i 20 zł: „Pobiegł w drugą stronę”', off: s().money < 20, s: tk(0.45 + (a.uf || 0) + lvl('gadka') * 0.05), k: 'zmyl' });
    }
    if (has('wodka') && pj < 1.5) o.push({ t: pj > 0.3 ? 'Dolej wódki' : 'Postaw kieliszek', s: 'rozwiązuje język', k: 'wod' });
    if (has('czekolada')) o.push({ t: 'Daj czekoladę', k: 'cze' });
    if (has('kartka') && k !== 'sluzbista') o.push({ t: 'Daj kartkę na mięso', s: 'łzy wzruszenia', k: 'kar' });
    if (k === 'cwaniak') o.push({ t: 'Kup coś spod płaszcza', s: 'broń, naboje, kartki', k: 'han' });
    if (!a.okr) o.push({ t: 'Sięgnij mu do kieszeni', s: 'na czas', k: 'kie' });
    if (k === 'kpiarz' || k === 'cwaniak') o.push({ t: 'Odpowiedz tak, żeby zabolało', s: tk(0.4 + lvl('gadka') * 0.1), k: 'rip' });
    o.push({ t: 'Sprowokuj bójkę', k: 'boj' }, { t: 'Nic takiego', k: 'no' });
    const c =
      o[
        await ask(
          a.name,
          pj > 0.6 && !a.pjS
            ? ((a.pjS = 1), pickR(PIJ))
            : a.said
              ? pickR(['No, co jeszcze?', 'Pan znowu? Czas to pieniądz, a pan mi wisi oba.'])
              : pickR(noc ? t.o : t.d),
          o,
          a
        )
      ].k;
    a.said = 1;
    const p = Math.random() < ufa(a);
    if (c === 'no') return;
    if (c === 'boj') {
      a.st = a.nerve > 0.35 ? 'fight' : 'flee';
      a.fl = 8;
      return;
    }
    if (c === 'kie') {
      await okradnij(a);
      if (a.st !== 'busy') return;
    }
    if (c === 'pap') {
      const L = G.fajka(1),
        x = (a.faj ??= Math.random());
      a.zap = 1;
      xp('gadka', 6);
      if (x < 0.15) {
        a.uf = (a.uf || 0) + 0.1;
        await ask(a.name, 'Nie palę. Ale miło, że ktoś w tym mieście jeszcze pyta.', ['Zdrowie'], a);
      } else if (x > 0.85 && !L) {
        await ask(a.name, 'Sporty? Panie, ja mam płuca po dziadku, trzeba je szanować. Wezmę dwa.', ['Proszę bardzo'], a);
        a.uf = (a.uf || 0) + 0.1;
      } else {
        a.lubi = 1;
        zapamietaj(a, 'poczestowal');
        a.uf = (a.uf || 0) + (L ? 0.45 : 0.28);
        s().town += L ? 2 : 1;
        await ask(
          a.name,
          pickR([
            'Z panem to by człowiek i w kolejce postał. Jakby co, nic nie widziałem.',
            'Dobry. Od razu mi się pan przyjemniejszy zrobił na twarzy.',
            'Zapamiętam. A jak przyjdą pytać, to zapomnę.'
          ]),
          ['Między nami'],
          a
        );
        toast('Zjednany: nie doniesie na ciebie i chętniej gada', 4500);
      }
      return;
    }
    if (c === 'zmyl') {
      G.fajka(1);
      cash(-20, 'na dobrą pamięć');
      if (Math.random() < clamp(0.45 + (a.uf || 0) + lvl('gadka') * 0.05, 0.05, 0.95)) {
        C.setStars(0);
        a.lubi = 1;
        xp('gadka', 18);
        toast('„W tamtą stronę, panie władzo! Taki niski, gruby, w okularach!”', 5000);
      } else toast('Wziął papierosa, wziął dwie dychy i dalej się rozgląda za milicją');
      return;
    }
    if (c === 'wod') {
      G.kieliszek();
      a.prom = pj + 0.5;
      a.uf = (a.uf || 0) + 0.15;
      xp('gadka', 6);
      if (a.prom > 1.7) {
        await ask(a.name, 'Ja panu powiem… największą tajemnicę… tego… miasta… chrrr.', ['Kolorowych snów'], a);
        a.st = 'walk';
        a.ko();
        toast('Zasnął w połowie największej tajemnicy miasta. Następnym razem polewaj mniej', 5000);
      } else await ask(a.name, a.prom > 0.9 ? pickR(PIJ) : 'No, jednego. Bo zimno. I dlatego, że pan stawia.', ['Na zdrowie'], a);
      return void setTimeout(() => {
        if (!a.down && !a.dead && dist(a, G.p) < 4 && !ui.open) rozmowa(a).catch(() => {});
      }, 60);
    }
    if (c === 'sek') {
      a.prom = Math.max(0.35, pj - 0.15);
      if (Math.random() > clamp(0.45 + pj * 0.35 + (a.uf || 0) * 0.3, 0.05, 0.95)) {
        await ask(a.name, 'Tajemnica to tajemnica. Nie powiem. Nawet tego, że ją mam. A mam.', ['Szkoda'], a);
        return;
      }
      const q = heard(null, 0.08 + Math.max(0, pj - 0.5) * 0.45);
      if (q) {
        notes()[q].od = a.name + (pj > 0.9 ? ' (ledwo stał)' : ' (podpity)');
        xp('gadka', 14);
        await ask(a.name, 'Ćśśś. Ja panu tego nie mówiłem, a pan tu nie stał. ' + tekst(q), ['Nie stałem'], a);
        toast('Zapisane na karcie informacji. Im bardziej pijany, tym więcej zmyśla, więc sprawdź to na targu', 5500);
      } else {
        const w = opowiesc();
        await ask(a.name, 'Największa tajemnica? Proszę. ' + w.t, ['To jest w muzeum'], a);
        odkryj(w.id);
      }
      return;
    }
    if (c === 'cze' || c === 'kar') {
      zapamietaj(a, 'pomogl');
      give({ cze: 'czekolada', kar: 'kartka' }[c], -1);
      a.uf = (a.uf || 0) + (c === 'kar' ? 0.5 : 0.25);
      s().town += c === 'kar' ? 3 : c === 'cze' ? 2 : 0;
      xp('gadka', 6);
      toast(c === 'kar' ? 'Do wieczora całe podwórko będzie wiedziało, że jest pan w porządku' : 'Od razu inna rozmowa');
      if (Math.random() < 0.6) {
        const q = opowiesc();
        await ask(a.name, 'To ja panu coś opowiem. ' + q.t, ODP.histo.slice(0, 1), a);
        odkryj(q.id);
      }
    }
    if (c === 'his') {
      if (!p) await ask(a.name, t.nie, ['Trudno'], a);
      else {
        const q = opowiesc();
        await ask(a.name, q.t, ODP.histo.slice(0, 1), a);
        odkryj(q.id);
        if (k === 'uczony' && Math.random() < 0.5) {
          const w = opowiesc();
          await ask(a.name, 'Skoro pan słucha, to jeszcze jedno. ' + w.t, ['Pan to powinien uczyć'], a);
          odkryj(w.id);
        }
      }
    }
    if (c === 'rum') {
      if (!p) await ask(a.name, t.nie, ['Trudno'], a);
      else if (Math.random() < 0.35) {
        const q = opowiesc();
        await ask(a.name, 'Nowości? Żadnych. Ale stare mam dobre. ' + q.t, ODP.histo.slice(0, 1), a);
        odkryj(q.id);
      } else {
        const i = (s().fl.rum = (s().fl.rum ?? -1) + 1) % RUM.length;
        await ask(a.name, RUM[i], ODP.rum.slice(0, 1), a);
        xp('gadka', 4);
        G.rumor?.(i, a.name);
        if (i === 0) s().fl.code3 = 1;
        if (i === 1) s().fl.code2 = 1;
      }
    }
    if (c === 'rob') {
      if (G.job) await ask(a.name, 'Widzę, że pan już zajęty.', ['Fakt'], a);
      else if (!p)
        await ask(
          a.name,
          noc ? 'Robota? O tej porze? To ja wolę nie wiedzieć jaka.' : 'Obcym nie zlecam. Niech pan najpierw komuś w okolicy pomoże.',
          ['Rozumiem'],
          a
        );
      else {
        const w = Math.random() < 0.5;
        if (
          (await ask(
            a.name,
            w ? 'Szwagier mi wisi trzysta złotych. Przemów mu pan do rozsądku, połowa twoja.' : 'Zaniósłby pan lekarstwo do matki? Ja nie zdążę przed zmianą.',
            ['Zgoda', 'Nie dziś'],
            a
          )) === 0
        )
          w ? debt(null, 150) : errand(null, 45, 3);
      }
    }
    if (c === 'rip') {
      if (Math.random() < 0.4 + lvl('gadka') * 0.1) {
        xp('gadka', 14);
        a.uf = 0.3;
        await ask(a.name, 'Ha! Dobre. Zapiszę sobie i jutro powiem, że moje.', ['Prawa autorskie: piwo'], a);
      } else {
        a.st = 'fight';
        toast('Nie ma poczucia humoru. Ma za to pięści');
        return;
      }
    }
    if (c === 'han') {
      const L = [
          ['pistolet', 420],
          ['naboje', 48],
          ['tt', 900],
          ['obrzyn', 650],
          ['srut', 60],
          ['kastet', 90],
          ['kartka', 38],
          ['wytrych', 60]
        ].filter(([k], i) => i < 2 || i > 5 || ((a.hanS ??= (Math.random() * 3) | 0), [[2], [3, 4], [5]][a.hanS].includes(i))),
        N = {
          pistolet: 'Parabellum z ogródka',
          naboje: 'Sześć nabojów',
          tt: 'Tetetka, numer spiłowany',
          obrzyn: 'Obrzyn po gajowym',
          srut: 'Pięć śrutowych',
          kastet: 'Kastet',
          kartka: 'Kartka na towar',
          wytrych: 'Wytrych'
        },
        r = await ask(
          a.name,
          'Tylko szybko, płaszcz mi się nie domyka.',
          [...L.map(([i, q]) => ({ t: N[i] + `, ${q} zł`, off: s().money < q || (['pistolet', 'tt', 'obrzyn', 'kastet'].includes(i) && has(i)) })), 'Nic'],
          a
        );
      if (r < L.length) {
        const i = L[r][0];
        cash(-L[r][1]);
        give(i, i === 'naboje' ? 6 : i === 'srut' ? 5 : 1);
        if (['pistolet', 'tt', 'obrzyn'].includes(i)) {
          s().br = i;
          toast('Strzał: klawisz V. Oddaj, jeśli ktoś zapyta, skąd to masz');
        }
        if (i === 'kastet') s().wr = i;
      }
    }
  } catch {
  } finally {
    a.pose.talk = 0;
    if (a.st === 'busy') a.st = st;
  }
}
export function setupRozmowy() {
  const st = G.talk;
  G.talk = a => (a.kind === 'ped' && !a.o.dziecko ? rozmowa(a) : st(a));
}
