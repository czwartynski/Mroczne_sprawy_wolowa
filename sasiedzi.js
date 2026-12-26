// Dwunastu sąsiadów: własne domy, rozkład dnia, pamięć i plotki. Włamania do ich mieszkań. Stan: s.sas[id] = { z: stosunek, w: { fakt: {d, o} }, wie, okr }.
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast, picklock } from './ui.js';
import { S } from './audio.js';
import { PL, inH, npc, ITEMS } from './city.js';
import { minie, town, Z } from './zycie.js';
import { notes, heard, tekst } from './targ.js';
import { RYN } from './wspin.js';
import { enter, leave } from './rooms.js';
import { wPok, jestem, pok } from './pokoje.js';
import { bil } from './koniec.js';
const { G, lvl, xp, cash, give, has, pickR, clamp, dist, rnd } = C,
  s = () => C.s,
  D = k => W.places[k]?.door || PL[k]?.door || PL[k];
const k_ = (coat, o = {}) => ({ woman: 1, coat, hat: 'none', ...o }),
  m_ = (coat, o = {}) => ({ coat, hat: 'kaszkiet', hatC: '#2e2a24', long: 0, ...o });
/* h: [od, do, miejsce, co robi]; poza tym w domu. zna: z kim plotkuje. ma: co trzyma w szufladach */
export const SAS = [
  {
    id: 'kwiat',
    n: 'Janina Kwiatkowska',
    kim: 'listonoszka',
    at: [420, 150],
    o: k_('#3a4658', { hat: 'chusta', scarf: '#6a5a3a' }),
    h: [
      [6, 14, 'poczta', 'roznosi listy'],
      [17, 18.5, 'karol', 'siedzi w kościele']
    ],
    zna: ['zajac', 'gil', 'wilk'],
    lubi: 'kawa',
    ma: ['kawa', 'cukier'],
    kasa: [40, 90],
    kol: '#6a5a44',
    hi: ['Znam każdą skrzynkę w tym mieście. Pańskiej nie ma.', 'Listy ciężkie, bo ludzie piszą krótko, a żalą się długo.'],
    sek: ['kwiat', 'Listonoszka trzyma w szufladzie odłożony list: komenda dostaje donosy pisane zielonym atramentem']
  },
  {
    id: 'moraw',
    n: 'Edward Morawiec',
    kim: 'zwrotniczy',
    at: [180, 90],
    o: m_('#1f2a3a', { must: 1, age: 0.5 }),
    h: [[14, 22, 'dworzec', 'pilnuje zwrotnic']],
    zna: ['kalit', 'zuraw', 'drozd'],
    lubi: 'piwo',
    ma: ['piwo', 'papierosy'],
    kasa: [50, 120],
    kol: '#4a5a52',
    plakat: 'bhp',
    hi: ['Pociąg nie pyta, czy się wyspałem.', 'Dwadzieścia lat na torach i ani jednej podróży.'],
    sek: [
      'moraw',
      'W szafie Morawca wisi zapasowy mundur kolejarza',
      () => {
        s().fl.l_kolejarz = 1;
      }
    ]
  },
  {
    id: 'sobcz',
    n: 'Helena Sobczak',
    kim: 'pielęgniarka',
    at: [560, 170],
    o: k_('#6a4a4a', { hair: '#3a2414' }),
    h: [[19, 7, 'szpital', 'ma nocny dyżur']],
    zna: ['wilk', 'kwiat', 'rybka'],
    lubi: 'czekolada',
    ma: ['opatrunek', 'opatrunek'],
    kasa: [30, 80],
    kol: '#5a6a6a',
    hi: ['W nocy ludzie mówią prawdę. Rano proszą, żeby zapomnieć.', 'Śpię, kiedy miasto pracuje. Dobrze mi z tym.'],
    sek: ['sobcz', 'Pielęgniarka prowadzi zeszyt: komu szyto głowę po „upadku ze schodów” na komendzie']
  },
  {
    id: 'rybka',
    n: 'Tadeusz Rybka',
    kim: 'nauczyciel historii',
    at: [400, 20],
    o: m_('#33363c', { hat: 'fedora', hatC: '#26231f', long: 1, age: 0.4 }),
    h: [
      [8, 15, 'liceum', 'uczy historii'],
      [19, 21, 'bar', 'pije jedną herbatę']
    ],
    zna: ['sobcz', 'drozd', 'zuraw'],
    lubi: 'papierosy',
    ma: ['papierosy', 'papierosy'],
    kasa: [20, 60],
    kol: '#5a4a3a',
    plakat: 'mapa',
    hi: ['Uczę historii. Tej z podręcznika, bo za inną nie płacą.', 'Miasto ma dobrą pamięć i złe nawyki.'],
    sek: ['rybka', 'Nauczyciel ma stary plan kanałów. Pod rynkiem zostało suche miejsce, w którym da się przespać noc']
  },
  {
    id: 'zajac',
    n: 'Wiktoria Zając',
    kim: 'sklepowa z Delikatesów',
    at: [520, 130],
    o: k_('#7a5a3a', { hat: 'chusta', scarf: '#c9c0a4', fat: 1.12 }),
    h: [[6, 19, 'mhd', 'stoi za ladą']],
    zna: ['kwiat', 'gil', 'bak'],
    lubi: 'kartka',
    ma: ['kielbasa', 'cukier', 'kartka'],
    kasa: [80, 190],
    kol: '#7a5a4a',
    hi: ['Nie ma. A gdyby było, to spod lady.', 'Kto stoi w kolejce, ten wie wszystko przed gazetą.'],
    sek: ['zajac', 'Sklepowa ma pod łóżkiem dwanaście puszek szynki i zeszyt z nazwiskami. Radni też tam są']
  },
  {
    id: 'pajak',
    n: 'Sierżant Pająk',
    kim: 'milicjant po służbie',
    at: [600, 90],
    o: m_('#3a4238', { hat: 'none', hair: '#4a4238', must: 1 }),
    h: [
      [7, 16, 'komenda', 'siedzi na dyżurce'],
      [18, 20, 'bar', 'pije po służbie']
    ],
    zna: ['wilk', 'zajac'],
    lubi: 'bimber',
    ma: ['naboje', 'papierosy'],
    kasa: [60, 160],
    kol: '#4a4e5a',
    mo: 1,
    hi: ['Po służbie nie widzę. W służbie zresztą też nie wszystko.', 'Pan się kręci, ja się kręcę. Małe miasto.'],
    sek: [
      'pajak',
      'W notesie sierżanta są godziny zmiany warty: 2:00 i 14:00, po pół godziny bez patroli',
      () => {
        s().fl.p_patrole = 1;
      }
    ]
  },
  {
    id: 'gil',
    n: 'Stefania Gil',
    kim: 'wdowa po stolarzu',
    at: [300, 200],
    o: k_('#2a2830', { hat: 'chusta', scarf: '#1a1a1c', age: 0.9 }),
    h: [
      [6, 11, 'targ', 'sprzedaje nici na targu'],
      [17, 19, 'karol', 'modli się za męża']
    ],
    zna: ['kwiat', 'zajac', 'zuraw'],
    lubi: 'cukier',
    ma: ['cukier', 'lupy'],
    kasa: [30, 110],
    kol: '#4e3e4e',
    hi: ['Mąż zostawił mi trzy krzesła i ciszę. Krzesła się przydają.', 'Zamykam na dwa zamki. Jeden z nich jest zepsuty, ale nikomu nie mówię.'],
    sek: ['gil', 'Wdowa trzyma obrączkę męża w cukiernicy. Nie sprzedałaby jej za żadne pieniądze']
  },
  {
    id: 'kalit',
    n: 'Józef Kalita',
    kim: 'piekarz',
    at: [250, 130],
    o: m_('#c9c4b6', { hat: 'none', hair: '#6a6258', fat: 1.2 }),
    h: [[22, 6, 'mleczny', 'piecze chleb']],
    zna: ['moraw', 'zajac'],
    lubi: 'wodka',
    ma: ['chleb', 'drozdze'],
    kasa: [40, 130],
    kol: '#6e6244',
    hi: ['Wstaję, kiedy pan wraca. Widzę różne rzeczy.', 'Chleb nie kłamie. Jak zły, to zły.'],
    sek: ['kalit', 'Piekarz widuje nocą ciężarówkę bez świateł pod Browarną']
  },
  {
    id: 'wilk',
    n: 'Barbara Wilk',
    kim: 'urzędniczka z ratusza',
    at: [470, -40],
    o: k_('#54303a', { hair: '#8a6a3a' }),
    h: [
      [8, 16, 'ratusz', 'przepisuje uchwały'],
      [19, 22, 'bar', 'słucha jazzu']
    ],
    zna: ['pajak', 'kwiat', 'bak'],
    lubi: 'czekolada',
    ma: ['czekolada', 'papierosy'],
    kasa: [50, 140],
    kol: '#6a4a52',
    plakat: 'jazz',
    hi: ['Przepisuję decyzje, których nikt nie podjął.', 'W ratuszu ściany mają uszy, a drzwi mają cenę.'],
    sek: [
      'wilk',
      'Brudnopis z ratusza: przewodniczący Kurek zapłaciłby głosem za miejsce w kolejce po Syrenę',
      () => {
        s().fl.p_kurek = 1;
      }
    ]
  },
  {
    id: 'zuraw',
    n: 'Antoni Żuraw',
    kim: 'emeryt',
    at: [330, 100],
    o: m_('#5a5648', { age: 0.9, must: 1 }),
    h: [
      [9, 13, 'targ', 'siedzi na targu'],
      [16, 18, 'ratusz', 'karmi gołębie']
    ],
    zna: ['gil', 'moraw', 'rybka'],
    lubi: 'papierosy',
    ma: ['bimber', 'lupy'],
    kasa: [20, 70],
    kol: '#5e5a46',
    hi: ['Gołębie wracają. Ludzie nie zawsze.', 'Siedzę i patrzę. Ktoś musi.'],
    sek: ['zuraw', 'Stary Żuraw ma zdjęcie z czterdziestego piątego: on i dzisiejszy sędzia, z jednym workiem na plecach']
  },
  {
    id: 'bak',
    n: 'Krystyna Bąk',
    kim: 'aptekarka',
    at: [450, 190],
    o: k_('#c4bfae', { hair: '#1a1410' }),
    h: [[8, 17, 'apteka', 'wydaje leki']],
    zna: ['zajac', 'wilk'],
    lubi: 'kawa',
    ma: ['opatrunek', 'kawa'],
    kasa: [60, 150],
    kol: '#5a6a4e',
    hi: ['Na sumienie nic nie mam. Na sen owszem.', 'Recepty czytam lepiej niż gazety. Są szczersze.'],
    sek: ['bak', 'W aptecznej księdze: naczelnik banku bierze podwójną porcję kropli na sen']
  },
  {
    id: 'drozd',
    n: 'Leszek Drozd',
    kim: 'saksofonista',
    at: [580, 30],
    o: m_('#26282e', { hat: 'fedora', hatC: '#1a1a1c', scarf: '#8a7a3a' }),
    h: [[18, 24, 'bar', 'gra do kotleta']],
    zna: ['rybka', 'moraw'],
    lubi: 'wodka',
    ma: ['wodka', 'papierosy'],
    kasa: [10, 60],
    kol: '#3e4458',
    plakat: 'jazz',
    hi: ['Gram smutno, bo za wesołe płacą tyle samo.', 'W dzień śpię. Miasto jest wtedy za głośne.'],
    sek: ['drozd', 'Saksofonista chowa w futerale drugi paszport. Czysty, bez zdjęcia']
  }
];
/* fakt: [zmiana stosunku, co mówi sam zainteresowany, co powtarza plotka] */
const FAKT = {
  wlam: [-4, 'Pan był w moim mieszkaniu. Widziałam pana, jak pana widzę teraz.', 'okradł {k}. Na własne oczy go widzieli'],
  pobity: [-4, 'Jeszcze boli. Pan wie, co.', 'podniósł rękę na {k}'],
  ucieczka: [-2, 'Wyszedł pan przez okno. Normalni ludzie wychodzą drzwiami.', 'uciekał oknem z domu {k}'],
  widzial: [-1, 'Widziałam, co pan zrobił. Nie powiem. Na razie.', 'ma coś na sumieniu, {k} widziała'],
  klamstwo: [-1, 'Skłamał pan. Sprawdziłam.', 'kłamie w żywe oczy'],
  prezent: [1, 'Miło, że pan pamiętał.', 'umie się zachować, przyniósł {k} upominek'],
  pomoc: [2, 'Nie zapomnę panu tamtego.', 'pomógł {k}, i to za nic'],
  oddal: [3, 'Oddał pan sam. Tego się nie widuje.', 'oddał {k}, co zabrał. Kto dziś tak robi'],
  slub: [2, 'Dzięki panu był ślub, nie pogrzeb.', 'uratował wesele w remizie'],
  zdrada: [-2, 'Sprzedał pan chłopaka. Pół miasta o tym mówi.', 'sprzedał pana młodego za parę złotych']
};
const st = id => ((s().sas ||= {})[id] ||= { z: 0, w: {} }),
  by = id => SAS.find(p => p.id === id),
  r_ = p => (p.o.woman ? 'a' : '');
const plec = (p, t) => (p.o.woman ? t : t.replace(/Widziałam/g, 'Widziałem').replace(/Sprawdziłam/g, 'Sprawdziłem'));
export function pamietaj(id, k, o = 1) {
  const p = by(id),
    q = st(id);
  if (!p || (q.w[k] && (q.w[k].o || !o))) return;
  q.w[k] = { d: s().day, o };
  const v = FAKT[k][0];
  q.z = clamp(q.z + (o ? v : Math.sign(v)), -5, 5);
  if (o) {
    bil(
      'sas_' + id + k,
      Math.sign(v) * (Math.abs(v) > 2 ? 2 : 1),
      `${p.n}: ${v > 0 ? { prezent: 'dostała od ciebie upominek', pomoc: 'zawdzięcza ci pomoc', oddal: 'odzyskała swoje rzeczy', slub: 'tańczyła na uratowanym weselu' }[k] : { wlam: 'wymieniła zamki przez ciebie', pobity: 'chodzi z laską przez ciebie', ucieczka: 'zakratowała okno', widzial: 'wie, co widziała', klamstwo: 'przestała ci wierzyć', zdrada: 'nie podaje ci ręki' }[k]}`.replace(
        /(dosta|odzyska|tańczy|wymieni|zakratowa|widzia|przesta)ła/g,
        (q, a) => (p.o.woman ? q : a + 'ł')
      )
    );
    if (v < 0 && G.on) toast(`${p.n} to zapamięta`);
  }
}
/* noc: fakty idą po znajomych */
function plotkuj() {
  for (const p of SAS)
    for (const [k, f] of Object.entries(st(p.id).w))
      if (f.o && s().day - f.d < 6)
        for (const q of p.zna)
          if (!st(q).w[k] && Math.random() < 0.5) {
            pamietaj(q, k, 0);
            st(q).w[k].od = p.id;
          }
  for (const p of SAS) {
    const q = st(p.id);
    if (q.z < 0 && Math.random() < 0.12) q.z++;
  }
}
const gdzie = (p, t = s().t / 60) => p.h.find(q => inH(q[0], q[1] === 24 ? 24 : q[1], t)) || null,
  spi = p => !gdzie(p) && (inH(22, 5) || (p.h.some(q => q[0] > q[1]) && inH(8, 15)));
const doPowrotu = p => {
  const g = gdzie(p);
  if (!g) return 0;
  let e = (g[1] % 24) * 60 - s().t;
  if (e < 0) e += 1440;
  return e + 12;
};
const hh = h => `${h | 0}:${h % 1 ? '30' : '00'}`,
  plan = p => p.h.map(q => `${hh(q[0])}–${hh(q[1])}: ${q[3]}`).join('; ');
G.sasOpis = () =>
  SAS.filter(p => st(p.id).wie || st(p.id).z || Object.keys(st(p.id).w).length)
    .map(p => {
      const q = st(p.id);
      return `<p style="margin:4px 0"><b>${p.n}</b>, ${p.kim}: ${q.z > 2 ? 'stoi za tobą murem' : q.z > 0 ? 'lubi cię' : q.z < -2 ? 'wolałaby cię w areszcie'.replace(/aby/, p.o.woman ? 'aby' : 'by') : q.z < 0 ? 'nie ufa ci' : 'jeszcze cię waży'}${q.wie ? `<br><small>${plan(p)}</small>` : ''}</p>`;
    })
    .join('') || '<p>Nikogo jeszcze nie znasz bliżej.</p>';

/* ---------- rozmowa ---------- */
async function pogadaj(p, a) {
  const q = st(p.id),
    g = gdzie(p);
  if (q.z <= -3) {
    const r = await ask(
      p.n,
      p.mo ? 'Mam pana w notesie. Jeszcze jedno słowo i będzie pan też w protokole.' : 'Proszę odejść. Zawołam kogoś. Naprawdę zawołam.',
      ['Odejdź', { t: 'Przeproś i oddaj 150 zł', off: s().money < 150 }],
      a
    );
    if (r === 1) {
      cash(-150, 'zadośćuczynienie');
      q.w.wlam && delete q.w.wlam;
      q.z = -1;
      pamietaj(p.id, 'oddal');
      await ask(p.n, 'Pieniądze przyjmę. Resztę trzeba będzie jeszcze przemilczeć.', ['Rozumiem'], a);
    }
    return;
  }
  const F = Object.entries(q.w)
    .filter(([k]) => FAKT[k])
    .sort((x, y) => Math.abs(FAKT[y[0]][0]) - Math.abs(FAKT[x[0]][0]))[0];
  let t =
    q.okr && !q.okrM
      ? ((q.okrM = 1), 'Ktoś był u mnie w domu. Szuflady na podłodze. Kto? Gdybym to ja wiedział' + (p.o.woman ? 'a.' : '.'))
      : F && Math.random() < 0.6
        ? F[1].o
          ? plec(p, FAKT[F[0]][1])
          : `${by(F[1].od)?.n || 'Ktoś'} mówi, że pan ${FAKT[F[0]][2].replace('{k}', by(F[1].od)?.n.split(' ').at(-1) || 'kogoś')}.`
        : pickR(p.hi);
  for (;;) {
    const z = p.zna.map(by),
      O = [
        { t: 'Co słychać w okolicy?', k: 'co' },
        { t: `Wypytaj o znajomych`, s: 'kto kiedy wychodzi', k: 'zna' },
        {
          t: `Podaruj: ${ITEMS[p.lubi][0].toLowerCase()}`,
          off: !has(p.lubi) || q.dar === s().day,
          s: q.dar === s().day ? 'dziś już coś dałeś' : has(p.lubi) ? 'trafiłeś w gust' : `ucieszyłoby: ${ITEMS[p.lubi][0].toLowerCase()}`,
          k: 'dar'
        }
      ];
    if (q.lup) O.push({ t: 'Oddaj, co zabrałeś z mieszkania', s: 'i przyznaj się', k: 'odd' });
    if (q.z >= 2) O.push({ t: 'Mogę u ciebie przenocować?', s: 'sen do rana', k: 'noc' });
    if (p.mo && q.z >= 2) O.push({ t: 'Gdzie dziś stoją patrole?', k: 'mo' });
    O.push({ t: 'Do widzenia', k: 'no' });
    const k = O[await ask(p.n, t, O, a)].k;
    if (k === 'no') return;
    if (k === 'co') {
      if (q.pyt === s().day) {
        t = 'Dziś już nic więcej nie wiem. Jutro też jest dzień.';
        continue;
      }
      q.pyt = s().day;
      const w =
        q.z >= 0 &&
        heard({ id: 'sas_' + p.id, n: p.n, c: ['rada', 'sklepy', 'ludzie', 'sad', 'klany', 'robota', 'wiez', 'straz', 'ekipa'] }, q.z > 1 ? 0.08 : 0.35);
      xp('gadka', 5);
      t = w ? tekst(w) : 'Cisza. Taka, po której zwykle coś się dzieje.';
      if (w) toast('Nowa wiadomość na karcie informacji. Sprawdź ją u kogoś innego');
    }
    if (k === 'zna') {
      const o = z[(q.zi = (q.zi || 0) + 1) % z.length];
      st(o.id).wie = 1;
      const x = Object.entries(st(o.id).w)[0];
      t = `${o.n}, ${o.kim}? ${o.h.map(h => `Od ${hh(h[0])} do ${hh(h[1])} ${h[3]}`).join('. ')}. Potem siedzi w domu.${x && !x[1].o ? ' I o panu też już coś słyszał' + (o.o.woman ? 'a.' : '.') : ''}`;
      toast(`Znasz rozkład dnia: ${o.n}`);
    }
    if (k === 'dar') {
      give(p.lubi, -1);
      q.dar = s().day;
      delete q.w.prezent;
      pamietaj(p.id, 'prezent');
      xp('gadka', 8);
      S.good();
      t = 'To dla mnie? Dawno nikt mi nic nie przyniósł. Dziękuję.';
    }
    if (k === 'odd') {
      const L = q.lup;
      q.lup = 0;
      for (const [i, n] of Object.entries(L.i)) if (has(i, n)) give(i, -n);
      cash(-Math.min(s().money, L.k), 'oddane');
      pamietaj(p.id, 'oddal');
      town(2);
      t = p.o.woman
        ? 'Pan? To był pan? I przychodzi pan sam? Siadaj pan, bo ja muszę usiąść.'
        : 'To był pan. I przychodzi pan sam. Trzeba mieć odwagę albo wyrzuty.';
    }
    if (k === 'noc') {
      await C.fade(() => {
        let d = 330 - s().t;
        if (d < 0) d += 1440;
        s().t += d;
        while (s().t >= 1440) {
          s().t -= 1440;
          s().day++;
        }
        G.wyspany?.();
        G.p.hp = 100;
        C.save();
      });
      toast('Koc, herbata i cisza. Rano nikt o nic nie pyta', 5000);
      return;
    }
    if (k === 'mo') {
      G.reveal = G.time + 240;
      t = 'Patrzę w okno i mówię do siebie. Pan akurat stoi obok. To wszystko.';
      toast('Patrole na mapie przez cztery minuty');
    }
  }
}

/* ---------- ciała: pojawiają się tylko w pobliżu ---------- */
const LU = {};
let tT = 0;
function chodzi(a, dt) {
  if (a.bT > 0) {
    a.bT -= dt;
    a.step(a.x + a.bx * 4, a.z + a.bz * 4, 5, dt);
    return;
  }
  if (a.st === 'flee') {
    const p = G.p,
      l = dist(a, p) || 1;
    a.step(a.x + ((a.x - p.x) / l) * 5, a.z + ((a.z - p.z) / l) * 5, 5.2, dt);
    if ((a.fl -= dt) < 0) {
      a.st = 'walk';
      a.path = droga(a, a.cel);
    }
    return;
  }
  if (a.zaj) {
    a.v = 0;
    return;
  }
  if (a.path.length) {
    a.follow(1.5, dt);
    return;
  }
  a.v = 0;
  if (dist(a, G.p) < 5) a.yaw += C.angd(a.yaw, Math.atan2(G.p.x - a.x, G.p.z - a.z)) * dt * 3;
}
function droga(a, b) {
  const d = dist(a, b);
  if (d < 60) return W.gridPath(a.x, a.z, b.x, b.z);
  const P = W.roadPath(W.nearNode(a.x, a.z), W.nearNode(b.x, b.z))
    .map(k => W.nodes[k])
    .map((n, i, L) => {
      const m = L[Math.min(L.length - 1, i + 1)],
        o = L[Math.max(0, i - 1)],
        l = Math.hypot(m.x - o.x, m.z - o.z) || 1,
        w = n.e[0]?.w > 4.5 ? n.e[0].w / 2 + 1 : 0.5,
        x = n.x - ((m.z - o.z) / l) * w,
        z = n.z + ((m.x - o.x) / l) * w;
      return W.free(x, z, 0.4) ? [x, z] : [n.x, n.z];
    });
  return [...P, [b.x, b.z]];
}
const miejsce = (p, g) => {
  if (!g) return p.dom.door;
  const d = g[2] === 'targ' ? PL.targ : D(g[2]),
    i = SAS.indexOf(p);
  const [x, z] = W.nearFree(d.x + Math.cos(i * 2.4) * (3 + (i % 3)) + (d.nx || 0) * 3, d.z + Math.sin(i * 2.4) * (3 + (i % 3)) + (d.nz || 0) * 3);
  return { x, z };
};
function stworz(p, x, z) {
  const a = npc(p.o, x, z, p.n, { still: 0, safe: 0, friend: 1 });
  a.kind = 'ped';
  a.sas = p.id;
  a.money = 20;
  a.st = 'walk';
  a.lab = `Pogadaj: ${p.n}`;
  a.fn = async () => {
    if (a.zaj) return;
    a.zaj = 1;
    a.pose.talk = 1;
    try {
      await pogadaj(p, a);
    } catch {
    } finally {
      a.zaj = 0;
      a.pose.talk = 0;
    }
  };
  a.onko = () => {
    pamietaj(p.id, 'pobity');
    town(-3);
  };
  a.script = chodzi;
  LU[p.id] = a;
  return a;
}
function pilnuj() {
  const p0 = G.p;
  for (const p of SAS) {
    let a = LU[p.id];
    if (a?.dead) a = LU[p.id] = null;
    const g = gdzie(p),
      kl = g ? g[2] : 'dom';
    if (a) {
      if (a.down) {
        if (a.downT < 0) {
          a.down = 0;
          a.hp = 40;
          a.path = droga(a, p.dom.door);
          a.dod = 1;
        }
        continue;
      }
      if (a.kl !== kl) {
        a.kl = kl;
        a.cel = miejsce(p, g);
        a.path = droga(a, a.cel);
      }
      const D_ = dist(a, p0);
      if ((kl === 'dom' && !a.path.length && !a.zaj) || D_ > 120 || (p0.indoor && D_ > 60)) {
        a.kill();
        LU[p.id] = null;
        p.kl = kl;
      }
      continue;
    }
    if (p0.indoor) {
      p.kl = kl;
      continue;
    }
    const c = miejsce(p, g);
    if (p.kl !== undefined && p.kl !== kl) {
      const od = miejsce(
        p,
        p.h.find(h => h[2] === p.kl)
      );
      p.kl = kl;
      if (dist(od, p0) < 80) {
        a = stworz(p, od.x, od.z);
        a.kl = kl;
        a.cel = c;
        a.path = droga(a, c);
        continue;
      }
    }
    p.kl = kl;
    const d = dist(c, p0);
    if (g && d < 75 && d > 4) {
      a = stworz(p, c.x, c.z);
      a.kl = kl;
      a.cel = c;
    }
  }
}

/* ---------- włamania ---------- */
let X = null;
const SZ = [
  [3, 1.6, 'Komoda', 'przeszukaj szuflady'],
  [1.6, 2, 'Kuchnia', 'zajrzyj do puszek'],
  [5.5, 1.6, 'Łóżko', 'zajrzyj pod materac'],
  [4.5, 5.6, 'Stół', 'przejrzyj papiery'],
  [7.4, 5, 'Szafa', 'przeszukaj szafę']
];
async function drzwi(p) {
  const q = st(p.id),
    g = gdzie(p),
    sp = spi(p),
    T = q.okr && s().day - q.okr < 4;
  for (;;) {
    const r = await ask(
      `Drzwi: ${p.n}`,
      `Tabliczka „${p.n.split(' ').at(-1)}”. ${g ? 'Za drzwiami cisza.' : sp ? 'Za drzwiami ktoś chrapie.' : 'Za drzwiami gra radio.'}${q.wie ? ' ' + plan(p) + '.' : ''}`,
      [
        { t: 'Zapukaj' },
        { t: 'Poobserwuj z bramy', s: q.wie ? 'rozkład dnia już znasz' : 'pół godziny', off: q.wie },
        {
          t: 'Otwórz wytrychem',
          off: !has('wytrych') || T || s().m < 1,
          s: T
            ? 'nowy zamek, za świeża sprawa'
            : has('wytrych')
              ? sp
                ? 'domownik śpi, na palcach'
                : g
                  ? 'nikogo nie ma'
                  : 'ktoś jest w środku'
              : 'brak wytrycha'
        },
        'Odejdź'
      ]
    );
    if (r === 0) {
      if (g) {
        toast('Cisza. Nikt nie otwiera');
        return;
      }
      if (sp) {
        toast('Zza drzwi: „O tej porze?!”');
        st(p.id).z = Math.max(-5, st(p.id).z - 1);
        return;
      }
      return pogadaj(p, { o: p.o, name: p.n });
    }
    if (r === 1) {
      await minie(30);
      q.wie = 1;
      xp('skr', 6);
      toast(`${p.n}: ${plan(p)}`, 6000);
      continue;
    }
    if (r === 3) return;
    const ok = await picklock(1 + lvl('wlam'), 3);
    if (!ok) {
      S.crash(0.2);
      C.crime(1, G.p.x, G.p.z, 'majstrowanie przy zamku');
      return toast('Drut pękł. Na klatce zapaliło się światło');
    }
    xp('wlam', 18);
    return wejdz(p);
  }
}
async function wejdz(p) {
  const g = gdzie(p),
    sp = spi(p),
    je = !g;
  G.mieszk = { id: p.id, kol: p.kol, plakat: p.plakat, swiatlo: je && !sp };
  G.rooms.odswiez();
  let T = g ? doPowrotu(p) : 1e9,
    wcz = 0;
  if (g && Math.random() < 0.2) {
    T = Math.min(T, rnd(35, 80));
    wcz = 1;
  }
  X = { p, T, sp: je && sp, je: je && !sp, prz: {}, k: 0, i: {}, bal: 0, t: 0, och: 0, wcz };
  await enter('mieszkanie');
  if (X.je) {
    await C.wait(500);
    return nakryty('W kuchni pali się światło. Ktoś odkłada łyżeczkę.');
  }
  if (X.sp) toast('Domownik śpi za ścianą. Każdy głośny krok go obudzi', 5000);
  else toast(T < 90 ? 'Masz bardzo mało czasu' : `Masz około ${Math.round(T / 10) * 10} minut, zanim ktoś wróci. O ile nic się nie zmieni`, 5000);
}
async function szukaj(i) {
  const p = X.p,
    r = SZ[i],
    cicho = G.p.cr;
  if (X.prz[i] || X.zaj) return;
  X.zaj = 1;
  const x = X;
  for (let k = 0; k < (cicho ? 5 : 2); k++) {
    S.tick();
    await C.wait(420);
  }
  if (X !== x) return;
  X.zaj = 0;
  X.prz[i] = 1;
  if (!cicho) {
    X.bal++;
    G.p.noise = 9;
    S.thud();
    X.och += X.sp ? 0.34 : 0;
  }
  xp('wlam', 5);
  if (i === 0) {
    const n = Math.round(rnd(...p.kasa));
    cash(n, 'z komody');
    X.k += n;
    return;
  }
  if (i === 3) {
    const q = p.sek;
    if (!s().fl['sek_' + q[0]]) {
      s().fl['sek_' + q[0]] = 1;
      q[2]?.();
      G.wpis('sek_' + q[0], q[1], { od: 'papiery: ' + p.n, zad: 'Sąsiedzi' });
    } else toast('Rachunki, listy, nic nowego');
    return;
  }
  const k = i === 2 ? (Math.random() < 0.5 ? 'lupy' : null) : p.ma[(i + s().day) % p.ma.length];
  if (!k) return toast('Kurz i jedna skarpeta');
  give(k);
  X.i[k] = (X.i[k] || 0) + 1;
  toast(`${ITEMS[k][0]} do kieszeni`);
}
async function nakryty(t) {
  const p = X.p,
    x = X,
    g = clamp(0.3 + lvl('gadka') * 0.1 + st(p.id).z * 0.06 - Object.keys(X.prz).length * 0.06, 0.05, 0.9),
    a = npc(p.o, G.p.x + 1.4, G.p.z + 0.6, p.n, {});
  X.koniec = 1;
  a.script = q => {
    q.v = 0;
    q.yaw = Math.atan2(G.p.x - q.x, G.p.z - q.z);
  };
  let r = 2;
  try {
    r = await ask(
      p.n,
      `${t} Co pan robi w moim domu?`,
      [
        { t: 'Drzwi były otwarte. Sprawdzałem, czy nikt nie wszedł', s: Math.round(g * 100) + '%' },
        { t: 'Oddaj wszystko i przeproś', off: !X.k && !Object.keys(X.i).length },
        { t: 'Wyskocz przez okno', s: 'zapamięta twarz' },
        { t: 'Połóż na stole 120 zł za milczenie', off: s().money < 120 }
      ],
      a
    );
  } catch {}
  if (r === 0 && Math.random() < g) {
    xp('gadka', 25);
    await ask(p.n, 'Otwarte… Możliwe. Zamek szwankuje od roku. No to dziękuję. Chyba.', ['Proszę wymienić zamek'], a).catch(() => {});
    pamietaj(p.id, 'klamstwo');
  } else if (r === 0) {
    await ask(p.n, 'Zamykałam. Dwa razy. Milicja!'.replace('łam', p.o.woman ? 'łam' : 'łem'), ['W nogi'], a).catch(() => {});
    pamietaj(p.id, 'wlam');
    C.setStars(Math.max(G.stars, 2));
  } else if (r === 1) {
    for (const [i, n] of Object.entries(x.i)) if (has(i, n)) give(i, -n);
    cash(-Math.min(s().money, x.k), 'oddane');
    x.k = 0;
    x.i = {};
    st(p.id).z = Math.max(-5, st(p.id).z - 1);
    toast('Milczenie. Długie. Drzwi zostają otwarte');
  } else if (r === 3) {
    cash(-120, 'za milczenie');
    if (p.mo) {
      pamietaj(p.id, 'wlam');
      C.setStars(2);
      toast('Sierżant nie bierze w domu');
    } else st(p.id).z = Math.max(-5, st(p.id).z - 1);
  } else {
    pamietaj(p.id, 'ucieczka');
    if (Object.keys(x.i).length || x.k) pamietaj(p.id, 'wlam');
    C.setStars(Math.max(G.stars, 1));
    S.crash(0.5);
  }
  a.kill();
  X = x;
  await leave();
  koniec();
}
function koniec() {
  const x = X;
  X = null;
  G.mieszk = null;
  if (!x) return;
  if (x.k || Object.keys(x.i).length) {
    const q = st(x.p.id);
    q.lup = { k: (q.lup?.k || 0) + x.k, i: { ...(q.lup?.i || {}), ...x.i } };
    if (x.bal || Math.random() < 0.5) {
      q.okr = s().day;
      q.okrM = 0;
      town(-1);
    } else toast('Wszystko na swoim miejscu. Nikt się nie zorientuje', 4500);
    G.zdarz?.('wlam');
  }
}
function pilnujWlamu(dt) {
  if (!X || X.koniec) return;
  const p = G.p;
  if (!jestem('mieszkanie')) {
    if (!p.indoor) koniec();
    return;
  }
  X.t += dt;
  if (X.sp) {
    if (p.noise > 4) X.och += dt * (p.noise > 9 ? 0.9 : 0.28);
    if (X.och > 0.5 && !X.ost) {
      X.ost = 1;
      toast('Chrapanie ucichło. Stań');
    }
    if (X.och > 1) {
      X.och = -9;
      nakryty('Kto tam? Mam pogrzebacz.');
    } else X.och = Math.max(0, X.och - dt * 0.03);
    return;
  }
  const l = X.T - X.t;
  if (l < 14 && !X.ost) {
    X.ost = 1;
    toast(X.wcz ? 'Kroki na klatce. Za wcześnie! Schowaj się w szafie albo wyjdź' : 'Klucz w zamku. Schowaj się w szafie albo wyjdź', 6000);
    S.step(1);
  }
  if (X.ost && (X.kr = (X.kr || 0) - dt) < 0 && l > 0) {
    X.kr = 0.55;
    S.step(0.5 + (14 - l) * 0.06);
  }
  if (l < 0) {
    if (!X.schow) return void nakryty('Klucz jeszcze tkwi w zamku.');
    if (l < -9 && !X.zak) {
      X.zak = 1;
      const ok = Math.random() < 0.7 + lvl('skr') * 0.06;
      wyjdzZSzafy();
      if (ok) {
        toast('Woda w kranie szumi. Wymykasz się na palcach', 5000);
        xp('skr', 25);
        X.koniec = 1;
        leave().then(koniec);
      } else nakryty('Drzwi szafy skrzypią.');
    }
  }
}
const wyjdzZSzafy = () => {
  if (!X?.schow) return;
  X.schow = 0;
  G.p.m.visible = true;
  G.p.st0 = 0;
};

export function setupSasiedzi() {
  const zaj = new Set(),
    T = Object.values(PL)
      .map(q => q?.door || q)
      .filter(q => q?.x !== undefined);
  for (const p of SAS) {
    let b = null,
      d = 1e9;
    for (const q of W.doorsAll) {
      if (
        !['kam', 'dom', 'blok'].includes(q.k) ||
        zaj.has(q) ||
        T.some(t => dist(t, q.door) < 7) ||
        G.spots.some(t => dist(t, q.door) < 4.5) ||
        !W.free(q.door.x, q.door.z, 0.4)
      )
        continue;
      const e = Math.hypot(q.door.x - p.at[0], q.door.z - p.at[1]);
      if (e < d) {
        d = e;
        b = q;
      }
    }
    zaj.add(b);
    p.dom = b;
  }
  for (const p of SAS) {
    G.spots.push({
      x: p.dom.door.x,
      z: p.dom.door.z,
      r: 2,
      pri: -0.8,
      get icon() {
        return st(p.id).wie ? 'S' : '';
      },
      ic: '#a8c0a0',
      name: `Dom: ${p.n}`,
      label: () => `Drzwi: ${p.n}`,
      when: () => !G.p.car && !G.job && !G.hold,
      fn: async () => {
        try {
          await drzwi(p);
        } catch {}
      }
    });
    const r = RYN.filter(r => r.b === p.dom)[0];
    if (r)
      (G.naDachu ||= []).push({
        x: r.x - r.nx * 0.8,
        z: r.z - r.nz * 0.8,
        y: r.h + 0.4,
        r: 2.6,
        label: `Zejdź do okna: ${p.n}`,
        when: () => !G.job && !G.hold,
        fn: async () => {
          const q = st(p.id);
          if (q.okr && s().day - q.okr < 4) return toast('W oknie nowa krata. Sam się o nią prosiłeś');
          xp('skr', 10);
          await wejdz(p);
        }
      });
  }
  for (const [i, r] of SZ.entries())
    wPok('mieszkanie', r[0], r[1], {
      label: () => `${r[2]}: ${r[3]}${G.p.cr ? ' (po cichu)' : ''}`,
      when: () => X && !X.prz[i] && !X.schow && !X.zaj && !X.koniec,
      fn: () => szukaj(i)
    });
  wPok('mieszkanie', 7.4, 5, {
    r: 1.7,
    pri: 0.4,
    label: () => (X?.schow ? 'Wyjdź z szafy' : 'Schowaj się w szafie'),
    when: () => X && !X.koniec && ((X.ost && !X.sp) || X.schow),
    fn: () => {
      if (X.schow) return wyjdzZSzafy();
      X.schow = 1;
      G.p.m.visible = false;
      G.p.path = [];
      S.tick();
    }
  });
  wPok('mieszkanie', 4.9, 1.5, {
    r: 1.2,
    pri: -0.4,
    label: 'Wyjdź oknem',
    when: () => X && !X.koniec && !X.schow,
    fn: async () => {
      X.koniec = 1;
      await leave();
      koniec();
    }
  });
  let d0 = null;
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    pilnujWlamu(dt);
    if (X?.schow) {
      G.p.v = 0;
      G.p.path = [];
      const r = pok('mieszkanie');
      G.p.x = r.x + 7.4;
      G.p.z = r.z + 5;
    }
    if ((tT -= dt) > 0) return;
    tT = 0.8;
    if (G.bot) return;
    if (d0 !== null && d0 !== s().day) plotkuj();
    d0 = s().day;
    pilnuj();
  };
  const oc = G.onCrime;
  G.onCrime = (n, x, z, w) => {
    for (const p of SAS) {
      const a = LU[p.id];
      if (a && !a.down && Math.hypot(a.x - x, a.z - z) < 28 && W.los(a.x, a.z, x, z)) pamietaj(p.id, 'widzial');
    }
    return oc?.(n, x, z, w);
  };
  G.sas = { SAS, st, gdzie, LU, pamietaj, wejdz, plotkuj, X: () => X };
}
