// Życie: głód, sen, kac, jedzenie, kartki, prace warsztatowe, ksiądz, fryzjer, browar, żule, kieszonkowcy, bramki zaufania.
import * as W from './world.js';
import * as C from './core.js';
import { zapamietaj } from './pamiec.js';
import { ask, toast, modal } from './ui.js';
import { S } from './audio.js';
import { ITEMS, REC, PL, npc, inH, job, rep, shop } from './city.js';
import { at, punkt, drzwi, postac, auto, spota, szansa, fail, zbierz } from './ulica.js';
import { kieszen, takt, szew, nalej, kubki, poker } from './gry.js';
import { ROOMS } from './rooms.js';
import { odkryj, opowiesc, rysujKronike } from './kronika.js';
const { G, pickR, clamp, dist, lvl, xp, cash, has, give, rnd } = C,
  s = () => C.s;
export const Z = () => (s().zyc ||= { glod: 80, sen: 85, kac: 0, st: {}, zaw: {}, kosc: 0, zul: 0 });
export const town = n => {
  s().town = clamp(s().town + n, -50, 100);
  if (n) toast(`${n > 0 ? 'Miasto ci ufa' : 'Miasto marszczy brwi'}: ${n > 0 ? '+' : ''}${n} (razem ${s().town})`);
};
export const raz = (k, n = 1) => {
    const q = Z().st,
      d = s().day;
    if (q[k]?.[0] !== d) q[k] = [d, 0];
    return q[k][1] < n ? (q[k][1]++, true) : false;
  },
  bylo = k => (Z().st[k]?.[0] === s().day ? Z().st[k][1] : 0);
export const minie = m =>
  C.fade(() => {
    s().t += m;
    while (s().t >= 1440) {
      s().t -= 1440;
      s().day++;
    }
  });

/* ---------- przedmioty ---------- */
Object.assign(ITEMS, {
  bilet: ['Bilet kolejowy', 6, 'Trzecia klasa, dokądkolwiek. Z nim ławka na dworcu jest legalna.'],
  kartka: ['Kartka na towar', 0, 'Zniesiono je w 1953, ale w Wołowie „tymczasowo” wróciły. Bez niej mięsa nie ma. Z nią też nie zawsze.'],
  kielbasa: ['Kiełbasa zwyczajna', 24, 'Zwyczajna, więc niezwykle rzadka.'],
  cukier: ['Cukier, kilogram', 14, 'Do herbaty. Albo do drożdży.'],
  kawa: ['Kawa plujka', 9, 'Fusy gratis. Stawia na nogi.'],
  drozdze: ['Drożdże', 6, 'Rosną szybciej niż plan pięcioletni.'],
  bimber: ['Bimber', 0, 'Księżycówka z dobrego domu. Ludzie robią się po niej rozmowni.'],
  piwo: ['Piwo z Browarnej', 8, 'Butelka z pałąkiem. Uspokaja świadków pod sklepem.'],
  bigos: ['Słoik bigosu', 16, 'Od wczoraj lepszy.'],
  pistolet: ['Stary pistolet', 420, 'Z demobilu. Klawisz V. Zacina się w najgorszym momencie, czyli zwykle.'],
  naboje: ['Naboje', 8, 'Pakowane po jednym, jak cukierki.'],
  kanister: ['Pusty kanister', 40, 'Dziesięć litrów nadziei.'],
  wezyk: ['Gumowy wężyk', 8, 'Do akwarium. Oczywiście.'],
  paliwo: ['Pełny kanister', 0, 'Wlej do baku. Kucnij przy aucie.'],
  narzedzia: ['Skrzynka z narzędziami', 85, 'Młotek, klucze i słownictwo.'],
  opona: ['Koło zapasowe', 70, 'Prawie okrągłe.'],
  kolomo: ['Koło z radiowozu', 0, 'Ma pieczątkę na każdej śrubie. Mechanik Tłok nie pyta.'],
  kluczkol: ['Klucz do kół', 60, 'Krzyżak. Jedyny krzyż, przy którym się klęka po ciemku.'],
  szydlo: ['Szydło', 12, 'Rymarskie. Opony go nie lubią.'],
  lupy: ['Odzyskane łupy', 0, 'Zegar, srebrna łyżka, czyjeś zdjęcie ślubne.'],
  skrzynka: ['Skrzynka z Wilna', 0, 'Zamknięta. Coś w niej szeleści.']
});
REC.push(['cukier', 'drozdze', 'bimber'], ['pistolet', 'olej', 'pistolet']);
const JE = { chleb: 26, czekolada: 12, kielbasa: 45, bigos: 40, ziemniak: 5, opatrunek: 0 };
G.zjedz = k => {
  const z = Z();
  if (JE[k]) {
    give(k, -1);
    z.glod = Math.min(100, z.glod + JE[k]);
    G.p.hp = Math.min(100, G.p.hp + JE[k]);
    S.good();
    return 'Zjedzone. Żołądek przestaje pisać skargi.';
  }
  if (k === 'kawa') {
    give(k, -1);
    z.sen = Math.min(100, z.sen + 20);
    z.kac = Math.max(0, z.kac - 60);
    return 'Oczy szeroko, fusy w zębach.';
  }
  if (k === 'piwo' || k === 'bimber' || k === 'wodka') {
    give(k, -1);
    z.kac = Math.min(600, z.kac + (k === 'piwo' ? 60 : 240));
    z.glod = Math.min(100, z.glod + (k === 'piwo' ? 8 : 0));
    return 'Od razu jakoś cieplej. Ręka już nie tak pewna.';
  }
  return null;
};
G.wyspany = () => {
  const z = Z();
  z.sen = 100;
  z.kac = 0;
  z.glod = Math.max(12, z.glod - 28);
};
G.najedzony = n => {
  Z().glod = Math.min(100, Z().glod + n);
};
/* kara do wszystkich umiejętności: zmęczenie, głód, kac; w nocy zmęczenie liczy się podwójnie */
G.kara = () => {
  if (G.bot) return 0;
  const z = Z(),
    n = inH(22, 5);
  return Math.min(3, (z.glod < 18) + (z.sen < (n ? 40 : 20)) + (z.sen < 10) + (z.kac > 90));
};

/* ---------- bramki zaufania: miasto musi cię poznać, zanim pomoże ---------- */
const BR = { 3: 4, 5: 8, 7: 13, 8: 16, 10: 20, 11: 25, 12: 30, 13: 0 };
G.bramka = async (i, f) => {
  const c = BR[i];
  if (!c || G.bot || s().town >= c) return;
  s().fl.bramka = 1;
  await ask(
    'Halina',
    i < 8
      ? 'Zenek, w tym mieście nikt nie sypnie słówka obcemu. Popracuj, pomóż komuś, zjedz jak człowiek. Niech cię poznają.'
      : 'Za duża robota jak na kogoś, kogo ludzie znają tylko z listów gończych. Najpierw zaufanie, potem dynamit.',
    ['Ile tego zaufania?'],
    PL.halina
  ).catch(() => {});
  await f.until(() => {
    f.obj = `Zdobądź zaufanie miasta: ${Math.max(0, s().town)} z ${c}. Pomagaj ludziom z ulicy i księdzu, pracuj u szewca, krawcowej albo w browarze, gadaj na targu.`;
    return s().town >= c;
  });
  toast('Miasto zaczyna mówić ci „dzień dobry”. To dobry znak.', 5000);
};

/* ---------- prace ---------- */
const zaj = new Set();
export function lokal(x, z, nazwa, o = {}) {
  let b = null,
    d = 1e9;
  const T = Object.values(PL)
    .map(q => q?.door)
    .filter(Boolean);
  for (const q of W.doorsAll) {
    if (zaj.has(q) || !['kam', 'dom', 'blok', 'hala'].includes(q.k) || T.some(t => dist(t, q.door) < 5)) continue;
    const e = Math.hypot(q.door.x - x, q.door.z - z);
    if (e < d) {
      d = e;
      b = q;
    }
  }
  zaj.add(b);
  W.sign(C.scene, nazwa, b, { c: '#f0ead8', bg: '#22301e', neon: 0, w: 3.6, ...o });
  return b;
}
export function osoba(n, o, p, q) {
  const [x, z] = W.nearFree(p.x, p.z),
    a = npc(o, x, z, n, { ghost: 1 });
  a.x = x;
  a.z = z;
  const w = q.when || (() => 1);
  const sp = { x, z, r: 2.6, label: `Pogadaj: ${n}`, name: n, ic: '#c9b88a', ...q, when: () => !a.dead && w() };
  sp.fn = async () => {
    if (a.zaj) return;
    a.zaj = 1;
    a.pose.talk = 1;
    try {
      await q.fn(a);
    } catch (e) {
      if (e !== 'fail') console.error(e);
    } finally {
      a.zaj = 0;
      a.pose.talk = 0;
    }
  };
  G.spots.push(sp);
  ludz.push([a, w]);
  return a;
}
const ludz = [];
const STOPIEN = ['uczeń', 'pomocnik', 'czeladnik', 'mistrz'],
  stop = k => Math.min(3, ((Z().zaw[k] || 0) / 4) | 0);
export async function robota(k, b, gra, um, uczy) {
  if (!raz('pr_' + k, 3)) return toast('Na dziś roboty nie ma. Jutro też trzeba z czegoś żyć.');
  const q = await gra(lvl(um));
  await minie(75);
  Z().sen = Math.max(0, Z().sen - 4);
  const st = stop(k);
  if (!q) {
    toast('Fuszerka. Płacą połowę, i to z westchnieniem');
    return cash((b / 2) | 0, 'fucha');
  }
  Z().zaw[k] = (Z().zaw[k] || 0) + 1;
  cash(b + st * 15, 'dniówka');
  xp(um, uczy);
  s().town = Math.min(100, s().town + 1);
  if (stop(k) > st) {
    toast(`Awans: ${STOPIEN[stop(k)]}. Dyplom na odwrocie kwitu`, 5000);
    town(3);
  }
}
export const oferta = (a, k, txt, praca, extra = []) =>
  ask(a.name, txt, [{ t: praca, s: `${STOPIEN[stop(k)]}, dziś ${bylo('pr_' + k)} z 3` }, ...extra, 'Innym razem'], a);

/* ---------- kieszonkowcy ---------- */
export async function okradnij(a, o = {}) {
  const ok = await kieszen(lvl('skr'), 10 - (inH(21, 5) ? 1.5 : 0) + lvl('skr') * 0.5, o.co || 'portfel');
  if (!ok) {
    s().town -= 2;
    zapamietaj(a, 'okradl');
    toast('„Złodziej! Łapać!”');
    C.crime(1, a.x, a.z, 'kieszonkowiec');
    a.st = a.nerve > 0.5 ? 'fight' : 'flee';
    a.fl = 8;
    return 0;
  }
  xp('skr', 14);
  a.okr = 1;
  const L = Math.random();
  if (L < 0.45 || o.karta) {
    give('kartka', 1);
    toast('Kartka na towar. Lepsza niż gotówka, bo gotówka mięsa nie ma');
  } else if (a.money > 5) {
    cash(a.money | 0, 'cudzy portfel');
    a.money = 0;
  } else toast('W portfelu: zdjęcie kota i kwit z pralni. Bierzesz kwit');
  if (G.actors.some(m => m.kind === 'mo' && !m.down && dist(m, G.p) < 14 && m.sees(G.p, 14))) C.crime(1, G.p.x, G.p.z, 'kieszonkowiec');
  return 1;
}
async function kolejka(a) {
  await job(async f => {
    await ask(
      a.name,
      'Kolejka po mięso, pięćdziesiąt osób. Każda ma w kieszeni kartkę. Cztery kartki w sto dwadzieścia sekund i jesteś w cechu. Bez kopania i bez „przepraszam”.',
      ['Start'],
      a
    );
    const L = [];
    for (let i = 0; i < 6; i++) {
      const p = at(PL.mhd.door, i * 1.3 - 3, 2.4),
        b = postac(f, C.look(), p, pickR(['Pani z siatką', 'Emeryt z teczką', 'Kolejkowicz', 'Sąsiadka']), { ghost: 0 });
      b.money = 12;
      L.push(b);
    }
    let n = 0,
      w = 0;
    const t0 = G.time;
    for (const b of L) {
      b.lab = 'Sięgnij do kieszeni';
      b.fn = async () => {
        b.fn = null;
        b.ghost = 1;
        if (await kieszen(lvl('skr'), 8, 'kartkę', b.name)) {
          n++;
          give('kartka', 1);
          xp('skr', 12);
          S.good();
        } else {
          w++;
          toast(w > 1 ? '„Trzymać go!”' : '„Pan mi się tu nie wierci!”');
          if (w > 1) {
            C.crime(1, G.p.x, G.p.z, 'kieszonkowiec');
            fail(f, 'Kolejka cię zapamiętała');
          }
        }
      };
    }
    await f.until(() => {
      const l = (120 - (G.time - t0)) | 0;
      f.mk = L.filter(b => b.fn);
      f.obj = `Zdobądź kartki w kolejce: ${n} z 4 (${Math.max(0, l)} s)`;
      if (l < 0) fail(f, 'Mięso się skończyło. Kolejka też');
      if (n + f.mk.length < 4) fail(f, 'Za mało kieszeni');
      return n > 3;
    });
    cash(60, 'premia');
    xp('skr', 25);
    s().town -= 1;
    Z().cech = 1;
    toast('Cech kieszonkowców wita nowego członka. Legitymacji nie szukaj, już ktoś ją wyjął.', 5000);
  });
}

/* ---------- ksiądz: pięć próśb ---------- */
const KS = [
  [
    'Dzwonnik zachorował, na święty nigdy. Trzeba uderzyć w dzwon osiem razy, równo. Bóg wybaczy, parafianie nie.',
    async (f, a) => {
      const r = await takt('Dzwon świętego Karola', 'Pociągnij linę, gdy wahadło jest w jasnym polu.', 8, 0.15, 1.5, ['dzwon']);
      if (!r.ok) fail(f, 'Parafia wzięła to za alarm przeciwlotniczy');
    }
  ],
  [
    'Zbieramy na dach. Trzy domy obiecały ofiarę, tylko nikt nie pamięta które. Pokażę palcem.',
    async (f, a) => {
      let t = 0;
      for (let i = 0; i < 3; i++) {
        const d = drzwi(a, 40, 190);
        await f.spot(`Zbiórka na dach: dom ${i + 1} z 3`, d, 'Zapukaj');
        const r = await ask(
          'Gospodarz',
          pickR([
            'Na dach? Mój też cieknie. Ale niech będzie.',
            'Trzydzieści złotych i proszę mnie wspomnieć. Głośno.',
            'A pan to z parafii czy z urzędu? Bo różnie bywa.'
          ]),
          ['Bóg zapłać', { t: 'Zagadaj o większą sumę', s: szansa(0.3 + lvl('gadka') * 0.12)[1] }]
        );
        t += r && Math.random() < 0.3 + lvl('gadka') * 0.12 ? 60 : 30;
      }
      const r = await ask('Wrona', `W puszce jest ${t} zł. Puszka jest lekka, sumienie nie bardzo.`, [
        'Oddaj wszystko',
        { t: 'Weź sobie połowę', s: `${t / 2} zł` }
      ]);
      if (r) {
        cash(t / 2, 'z puszki');
        Z().puszka = 1;
      }
    }
  ],
  [
    'Pięć osób samotnych w parafii, a jedna z nich na pewno dziś nie jadła. Zaniesie pan chleb? Własny, bo mój już zaniosłem.',
    async (f, a) => {
      f.goal('Kup dwa bochenki chleba ze smalcem (Delikatesy)', PL.mhd.door);
      await f.until(() => has('chleb', 2));
      for (let i = 0; i < 2; i++) {
        await f.spot(`Zanieś chleb: ${i + 1} z 2`, drzwi(a, 60, 210), 'Zapukaj');
        give('chleb', -1);
        const o = opowiesc();
        await ask('Samotna staruszka', 'Proszę usiąść chociaż na chwilę. ' + o.t, ['Posłuchaj do końca']);
        odkryj(o.id);
      }
    }
  ],
  [
    'Ktoś pije wino mszalne. Kościelny klnie się, że nie on, i chwieje się przy tym. Proszę to wyjaśnić po ludzku.',
    async (f, a) => {
      const c = postac(f, { coat: '#26262a', hat: 'none', hair: '#8a8478', age: 0.7, fat: 1.15 }, at(a, 6, 3), 'Kościelny Alojzy', { ghost: 1 });
      await f.spot('Porozmawiaj z kościelnym', c, 'Zagadaj kościelnego', 3);
      const r = await ask(
        c.name,
        'Ja? Wino? Panie, to z nerwów mnie kołysze. I od pokoleń.',
        [
          { t: 'Zaprowadź go do lekarza i nikomu nie mów', s: 'po ludzku' },
          { t: 'Zagroź, że powiesz proboszczowi', s: 'skutecznie' },
          { t: 'Dorzuć mu butelkę piwa', off: !has('piwo'), s: 'grzech, ale uprzejmy' }
        ],
        c
      );
      if (r === 2) {
        give('piwo', -1);
        Z().alojzy = 1;
        toast('Alojzy ma u ciebie dług. Kościelna wieża otwarta.');
      }
      if (r === 0) town(2);
      if (r === 1) xp('walka', 10);
    }
  ],
  [
    'Od Wawrzyńca, znaczy od ewangelików, pastor prosi o pomoc: nuty do organów Caspariniego rozwiał wiatr. My się różnimy, ale wiatr mamy ten sam.',
    async (f, a) => {
      const z = { p: W.places.wawrzyniec.door, n: 'Pastor' };
      for (let i = 0; i < 5; i++) await f.spot(`Pozbieraj nuty: ${i} z 5`, punkt(z.p, 8, 45), 'Podnieś kartkę', 2.4);
      await f.spot('Oddaj nuty u świętego Wawrzyńca', z.p, 'Zapukaj');
      await ask('Pastor', 'Dziękuję. Organy z tysiąc siedemset szesnastego, a najtrudniej o papier. Niech pan powie proboszczowi, że zapraszam na próbę.', [
        'Przekażę'
      ]);
      odkryj('wawrzyniec');
    }
  ]
];
async function ksiadz(a0) {
  const kd = W.places.karol.door,
    a = { o: a0.o, name: a0.name, x: kd.x, z: kd.z };
  const n = Z().kosc,
    r = await ask(
      a.name,
      n >= 5
        ? 'Pan już tu prawie na etacie. Niebo prowadzi lepszą księgowość niż spółdzielnia.'
        : pickR([
            'Pan nowy? Każdy nowy ma dwie rzeczy: grzechy i wolne ręce. Zacznijmy od rąk.',
            'Szczęść Boże. Kapelusz proszę zdjąć, maskę też, jeśli pan ma.'
          ]),
      [
        {
          t: n < 5 ? `Pomóż parafii (${n + 1} z 5)` : 'Pomóż przy dzwonie',
          off: bylo('ksiadz') > 0,
          s: bylo('ksiadz') ? 'na dziś wystarczy' : 'miasto to zauważy'
        },
        { t: 'Zjedz obiad na plebanii', off: Z().glod > 70, s: Z().glod > 70 ? 'nie jesteś głodny' : 'zupa bez pytań' },
        { t: 'Schroń się w zakrystii', off: n < 5 || !G.stars, s: n < 5 ? 'dla sprawdzonych' : 'raz dziennie' },
        'Z Bogiem'
      ],
      a
    );
  if (r === 0)
    await job(async f => {
      const K = KS[Math.min(n, 4)];
      await ask(a.name, n < 5 ? K[0] : KS[0][0], ['Zrobione'], a);
      await (n < 5 ? K : KS[0])[1](f, a);
      if (n > 0) await f.spot('Wróć do księdza', a, 'Zamelduj', 3);
      raz('ksiadz');
      Z().kosc = n + 1;
      town(n < 5 ? 5 : 2);
      xp('gadka', 15);
      await ask(
        a.name,
        n === 4
          ? 'Pięć dobrych uczynków. Gdyby pana kiedyś szukali, w zakrystii jest ciepło i cicho.'
          : Z().puszka && n === 1
            ? 'W puszce jakby lekko. Ale dach też jest lekki, zwłaszcza że go nie ma.'
            : 'Dobrze. Ludzie już pytają, kto to był. Powiedziałem, że anioł, ale taki po przejściach.',
        ['Do usług'],
        a
      );
    });
  if (r === 1) {
    await minie(40);
    G.najedzony(45);
    toast('Rosół. Prawdziwy, z oczkami. Modlitwa w cenie.');
  }
  if (r === 2) {
    if (!raz('azyl')) return toast('„Dziś już pana ukrywałem. Drugi raz sąsiadki nie uwierzą.”');
    await minie(120);
    C.setStars(0);
    toast('Milicja pytała. Ksiądz powiedział prawdę: „Nie widzę tu żadnego przestępcy”, i nie spojrzał w bok.', 6000);
  }
}

/* ---------- fryzjer ---------- */
const FRY = [
  ['Na zapałkę', { hat: 'none', hair: '#2a2018', must: 0 }],
  ['Blond „Gwiazda Ekranu”', { hat: 'none', hair: '#c9a24a', must: 0 }],
  ['Siwizna i wąs dyrektora', { hat: 'none', hair: '#9a958c', must: 1 }],
  ['Rudy z charakterem', { hat: 'none', hair: '#8a3a1a', must: 1 }]
];
async function fryzjer(a) {
  const wid = (G.stars && G.time - G.seen < 4) || G.actors.some(m => m.kind === 'mo' && !m.down && dist(m, G.p) < 40 && m.sees(G.p, 40, 1.4));
  if (wid && G.stars) {
    await ask(a.name, 'Panie, oni patrzą, jak pan wchodzi! Mogę pana ogolić najwyżej do zdjęcia w aktach. Zgub ich pan i wróć.', ['Zaraz wracam'], a);
    return;
  }
  const r = await ask(
    a.name,
    G.stars ? 'Szukają pana? Szukają pana z TAMTĄ fryzurą. Proszę siadać.' : 'Strzyżenie, golenie, plotka. Plotka gratis, bo z drugiej ręki.',
    [...FRY.map(q => ({ t: q[0], s: '35 zł', off: s().money < 35 })), { t: 'Załóż z powrotem kapelusz', off: !s().wl }, 'Tylko popatrzę'],
    a
  );
  if (r < 4) {
    cash(-35, 'fryzjer');
    s().wl = FRY[r][1];
    await C.fade(() => {
      s().t = (s().t + 30) % 1440;
      C.dress(s().look);
      if (G.stars) {
        C.setStars(0);
        G.zmylka = G.time;
      }
    });
    toast('Patrzysz w lustro. Lustro prosi o dokumenty. Milicja zgubiła trop.', 5000);
    if (raz('plotka')) {
      const o = opowiesc();
      await ask(a.name, 'A słyszał pan? ' + o.t, ['Nie słyszałem'], a);
      odkryj(o.id);
    }
  }
  if (r === 4) {
    s().wl = null;
    C.dress(s().look);
  }
}

/* ---------- browar i żule ---------- */
async function browarNoc(a, B) {
  await job(async f => {
    const r = await ask('Wrona', 'Dwadzieścia skrzynek stoi pod rampą. Stróż ma latarkę i zasady. Jedno z tych dwojga da się obejść.', [
      { t: 'Po cichu, w cieniu', s: 'skradanie' },
      { t: 'Zagadaj stróża', s: 'gadka' },
      { t: 'Powiedz, że to rewizja drożdży', s: s().look === 'kombinezon' || s().look === 'garnitur' ? 'pomaga przebranie' : 'bez przebrania trudniej' },
      'Nie dziś'
    ]);
    if (r === 3) fail(f, 'Innym razem');
    const c = auto(f, 'nysa', B.door),
      g = C.guard(...W.nearFree(B.door.x + 5, B.door.z + 4), [W.nearFree(B.door.x + 9, B.door.z + 5), W.nearFree(B.door.x - 8, B.door.z + 5)], {
        name: 'Stróż Walenty',
        price: 70
      });
    f.clean.push(() => {
      G.zone = null;
      g.kill();
    });
    G.zone = p => dist(p, B.door) < 16;
    if (r) {
      const p = (r === 1 ? 0.35 : 0.3 + (s().look === 'kombinezon' || s().look === 'garnitur' ? 0.35 : 0)) + lvl('gadka') * 0.11;
      if (Math.random() < p) {
        g.bribed = 1;
        xp('gadka', 20);
        toast(r === 1 ? 'Walenty opowiada o kolanie. Kolano zajmie mu pół godziny.' : 'Walenty prostuje czapkę: „Drożdże w porządku, panie kontrolerze!”');
      } else {
        g.al = 0.6;
        toast('Stróż nie kupuje tej historii. Zostaje skradanie.');
      }
    }
    for (let i = 0; i < 3; i++) {
      await f.spot(`Weź skrzynkę piwa spod rampy: ${i} z 3`, B.door, 'Podnieś skrzynkę', 2.6);
      G.p.carry = 1;
      f.clean.push(() => {
        G.p.carry = 0;
      });
      S.thud();
      await f.spot('Zanieś skrzynkę do Nysy', c, 'Załaduj', 3.6);
      G.p.carry = 0;
    }
    G.zone = null;
    await f.go('Odjedź z piwem spod browaru (Nysa)', at(PL.bar.door, 0, 0), 14, { car: 1 });
    give('piwo', 9);
    xp('skr', 25);
    toast('Dziewięć butelek dla ciebie, reszta „wyparowała przy fermentacji”');
    const q = await ask('Barman Bolek', 'O, dostawa bez faktury. Moja ulubiona. Biorę dwie skrzynki.', [
      'Sprzedaj za 160 zł',
      { t: 'Rozdaj ludziom na targu', s: 'zaufanie' }
    ]);
    q ? town(5) : cash(160, 'dostawa bez faktury');
  });
}
/* ---------- targ: gry ---------- */
async function gryT(a) {
  const r = await ask(
    a.name,
    'Szanowny pan szuka szczęścia? Szczęście stoi pod środkowym kubkiem. Albo pod innym.',
    [
      { t: 'Trzy kubki', s: 'stawka 30 zł', off: s().money < 30 },
      { t: 'Poker na skrzynkach', s: 'wpisowe 20 zł', off: s().money < 20 },
      { t: 'Trening na manekinie z dzwonkami', s: '15 zł, uczy lekkiej ręki', off: s().money < 15 },
      { t: 'Numer z kolejką po mięso', off: inH(20, 7), s: inH(20, 7) ? 'kolejka stoi od siódmej' : 'kieszonkowcy, na czas' },
      'Dziękuję, wolę bank'
    ],
    a
  );
  if (r === 0) {
    const sz = Math.random() < 0.3;
    cash(-30);
    const ok = await kubki(1 + Math.min(3, bylo('kubki') * 0.6), sz && !Z().kub);
    raz('kubki', 99);
    if (ok) {
      cash(70, 'kubki');
      xp('gadka', 6);
    } else if (sz && lvl('skr') > 0 && !Z().kub) {
      const q = await ask(
        'Wrona',
        'Kulki nie było pod żadnym kubkiem. Była w jego rękawie. Stary numer, widziałem go w wojsku.',
        ['Złap go za rękaw', 'Przemilcz i zapamiętaj'],
        null
      );
      if (q === 0) {
        Z().kub = 1;
        cash(90, 'zwrot z odsetkami');
        xp('skr', 15);
        await ask(a.name, 'Cicho pan! Od dziś dla pana kulka jest zawsze. Słowo rzemieślnika.', ['Trzymam za słowo'], a);
      }
    }
  }
  if (r === 1)
    await poker({
      kasa: () => s().money,
      plac: n => {
        s().money = Math.max(0, s().money + n);
      },
      um: lvl('skr'),
      wygrana: () => xp('gadka', 6),
      wpadka: () => {
        toast('„As pik był już w talii! Drugi raz!”');
        const b = npc({ coat: '#5a2a24', hat: 'none', hair: '#3a2a1c', fat: 1.3, must: 1, long: 0 }, G.p.x + 2, G.p.z + 1, 'Rzeźnik Mietek', {
          still: 0,
          safe: 0,
          friend: 0,
          keep: 0,
          kind: 'gang',
          hp: 60
        });
        b.hostile = 1;
        town(-2);
      }
    });
  if (r === 2) {
    cash(-15);
    if (await kieszen(lvl('skr'), 12, 'portfel manekina', 'Palto z dzwonkami')) {
      xp('skr', 22);
      toast('Ani dzwoneczka. Manekin nawet się nie obejrzał');
    } else xp('skr', 6);
  }
  if (r === 3) await kolejka(a);
}
/* ---------- kolejka po towar na kartki ---------- */
async function naKartki() {
  const L = [
      ['kielbasa', 24],
      ['cukier', 14],
      ['kawa', 9]
    ],
    r = await ask(
      'Kolejka po towar',
      `Stoisz osiemdziesiąty trzeci. Przed tobą pani, która „tylko na chwilę”, i pan, który „był tu wcześniej, w kwietniu”. Masz kartek: ${s().inv.kartka || 0}.`,
      [
        ...L.map(([k, c]) => ({ t: `${ITEMS[k][0]}, ${c} zł i kartka`, off: !has('kartka') || s().money < c })),
        { t: 'Drożdże, 6 zł bez kartki', off: s().money < 6 },
        { t: 'Sprzedaj kartkę w kolejce', off: !has('kartka'), s: '35 zł spod palta' },
        { t: 'Oddaj kartkę matce z wózkiem', off: !has('kartka'), s: 'miasto patrzy' },
        'Wyjdź z kolejki'
      ]
    );
  if (r < 3) {
    await minie(35);
    give('kartka', -1);
    cash(-L[r][1]);
    give(L[r][0]);
  }
  if (r === 3) {
    cash(-6);
    give('drozdze');
  }
  if (r === 4) {
    give('kartka', -1);
    cash(35, 'kartka');
  }
  if (r === 5) {
    give('kartka', -1);
    town(3);
  }
}

G.fach = {};
export function setupZycie() {
  const P = W.places,
    D = b => b.door,
    sp = (b, label, fn, o = {}) => {
      const d = b.door || b;
      G.spots.push({
        x: d.x,
        z: d.z,
        r: 2.4,
        label,
        fn: async () => {
          try {
            await fn();
          } catch (e) {
            if (e !== 'fail') console.error(e);
          }
        },
        ...o
      });
    };
  /* bar mleczny */
  const bm = (PL.mleczny = lokal(470, 62, 'BAR MLECZNY', { bg: '#1e3a4a' }));
  sp(
    bm,
    'Bar mleczny „Pod Krową”',
    async () => {
      if (!inH(6, 19)) return toast('Bar mleczny zamknięty. Krowa śpi.');
      const r = await ask(
        'Bufetowa',
        'Zupa jest, drugiego nie ma, łyżka na łańcuszku. Następny!',
        [
          { t: 'Mleczna z makaronem, 5 zł', s: 'syci na pół dnia', off: s().money < 5 },
          { t: 'Leniwe z cukrem, 11 zł', s: 'syci na cały dzień', off: s().money < 11 },
          { t: 'Zmywaj naczynia za obiad', s: 'dla pustej kieszeni' },
          { t: 'Kup bigos na wynos, 16 zł', off: s().money < 16 },
          'Zrezygnuj'
        ],
        { o: { woman: 1, coat: '#c9c4b6', hat: 'chusta', scarf: '#e8e4d8', fat: 1.2 } }
      );
      if (r === 0) {
        cash(-5);
        G.najedzony(45);
      }
      if (r === 1) {
        cash(-11);
        G.najedzony(85);
      }
      if (r === 2) {
        await minie(60);
        G.najedzony(50);
        xp('walka', 3);
        toast('Trzysta talerzy. Kierowniczka policzyła, dwieście dziewięćdziesiąt dziewięć');
      }
      if (r === 3) {
        cash(-16);
        give('bigos');
      }
      if (r < 2) G.p.hp = 100;
    },
    { icon: 'B', name: 'Bar mleczny „Pod Krową”', ic: '#8fd06a' }
  );
  sp(at(D(PL.mhd), 5, 2), 'Stań w kolejce (towar na kartki)', naKartki, {
    icon: 'K',
    name: 'Kolejka: towar na kartki',
    ic: '#8fd06a',
    when: () => inH(7, 19) && !G.job
  });
  /* rzemiosło */
  for (const [id, n] of [
    ['szewc', 'SZEWC'],
    ['krawcowa', 'KRAWCOWA'],
    ['fryzjer', 'FRYZJER']
  ]) {
    const h = ROOMS.find(r => r.id === id).hub(),
      b = W.doorsAll.find(q => q.door === h) || W.doorsAll.reduce((a, q) => (dist(q.door, h) < dist(a.door, h) ? q : a));
    zaj.add(b);
    if (b !== PL.krawiec) W.sign(C.scene, n, b, { c: '#f0ead8', bg: '#22301e', neon: 0, w: 3.4 });
  }
  const fach = (n, q) => {
      G.fach[n] = q.fn;
    },
    br = (PL.browar = lokal(520, 186, 'BROWAR', { bg: '#3a2a12', w: 4.4 })),
    dz = inH.bind(null, 7, 19);
  fach('Szewc Kopytko', {
    icon: 'Z',
    name: 'Szewc Kopytko: praca',
    when: dz,
    fn: async a => {
      if (Z().zaw.szewc >= 2 && (await G.lokalowa('szewc', a))) return;
      const r = await oferta(a, 'szewc', 'But jak człowiek: ma duszę, język i zawsze ktoś go wydeptuje. Umiesz trafić w ćwiek?', 'Wbijaj ćwieki', [
        { t: 'Szydło, 12 zł', off: s().money < 12 },
        { t: 'Miękkie podeszwy, 90 zł', s: Z().pod ? 'już masz' : 'ciszej chodzisz', off: s().money < 90 || Z().pod }
      ]);
      if (r === 0)
        await robota(
          'szewc',
          40,
          async u => (await takt('Ćwieki', 'Uderz młotkiem, gdy wskaźnik jest w jasnym polu.', 9, 0.12 + u * 0.012, 1.7 + stop('szewc') * 0.25, ['cwieki'])).ok,
          'wlam',
          10
        );
      if (r === 1) {
        cash(-12);
        give('szydlo');
      }
      if (r === 2) {
        cash(-90);
        Z().pod = 1;
        xp('skr', 60);
        toast('Podeszwy z filcu. Nawet ty siebie nie słyszysz');
      }
    }
  });
  fach('Krawcowa Pelagia', {
    icon: 'N',
    name: 'Krawcowa Zofia: praca',
    when: dz,
    fn: async a => {
      if (Z().zaw.kraw >= 1 && (await G.lokalowa('krawcowa', a))) return;
      const r = await oferta(a, 'kraw', 'Szyję z tego, co jest. A że nic nie ma, szyję głównie z pomysłu. Ręka panu nie drży?', 'Siądź do maszyny', [
        { t: 'Ukryta kieszeń w płaszczu, 80 zł', s: Z().kies ? 'już masz' : 'złodzieje i MO zabiorą mniej', off: s().money < 80 || Z().kies }
      ]);
      if (r === 0) await robota('kraw', 45, u => szew(u + stop('kraw')), 'skr', 10);
      if (r === 1) {
        cash(-80);
        Z().kies = 1;
        toast('Kieszeń w podszewce. Sama krawcowa już jej nie znajdzie');
      }
    }
  });
  fach('Fryzjer Brzytwa', { icon: 'F', name: 'Fryzjer Figaro: gubi trop', when: () => inH(7, 22), fn: fryzjer });
  osoba('Piwowar Chmiel', { coat: '#5a4a24', hat: 'kaszkiet', must: 1, fat: 1.3, long: 0 }, D(br), {
    icon: 'P',
    name: 'Browar na Browarnej',
    when: () => inH(6, 22),
    fn: async a => {
      const r = await oferta(a, 'browar', 'Ulica Browarna, browar, wszystko się zgadza, tylko norma się nie zgadza. Butelki czekają.', 'Rozlewaj piwo', [
        { t: 'Kup piwo, 8 zł', off: s().money < 8 }
      ]);
      if (r === 0) await robota('browar', 38, u => nalej(4, u), 'walka', 10);
      if (r === 1) {
        cash(-8);
        give('piwo');
      }
    }
  });
  sp(at(D(br), -4, 3), 'Skrzynki pod rampą browaru', () => browarNoc(null, br), {
    icon: 'P',
    name: 'Browar nocą',
    ic: '#ff8a7a',
    when: () => inH(22, 4) && !G.job && !bylo('piwo_noc')
  });
  fach('Ksiądz Walenty', { icon: '†', name: 'Ksiądz Szczepan', ic: '#ece4d2', when: () => inH(6, 21), fn: ksiadz });
  osoba(
    'Kuglarz Wicek',
    { coat: '#6a2a3a', hat: 'fedora', hatC: '#2a1418', must: 1 },
    { x: PL.targ.x - 5, z: PL.targ.z + 4 },
    { icon: '3', name: 'Targ: kubki, poker, kieszonkowcy', when: () => inH(8, 22), fn: gryT }
  );
  /* żule: widzą wszystko, piją prawie wszystko */
  const zu = at(D(PL.mhd), -9, 5),
    ZO = [
      { coat: '#4a4030', hat: 'kaszkiet', must: 1, age: 0.8, hatC: '#3a3020' },
      { coat: '#3a4038', hat: 'none', hair: '#8a8478', age: 0.7, fat: 0.9 }
    ],
    zz = ZO.map((o, i) =>
      osoba(
        ['Pan Heniu', 'Pan Zdzisio'][i],
        o,
        { x: zu.x + i * 1.4, z: zu.z + i * 0.5 },
        {
          r: i ? 0.1 : 3.2,
          label: 'Pogadaj z klubem spod sklepu',
          icon: i ? undefined : 'Ż',
          name: 'Klub Spod Sklepu',
          ic: '#8fd06a',
          fn: async a => {
            const zad = Z().zul >= s().day;
            const r = await ask(
              a.name,
              zad
                ? 'Szefie złoty! Myśmy nic nie widzieli. A widzieliśmy dużo.'
                : pickR(['Kierowniku, dwa złote na mleko. Koło mleka stoi piwo.', 'My tu siedzimy społecznie. Monitoring miejski, ale z ludzką twarzą.']),
              [
                { t: 'Postaw im piwo', off: !has('piwo') && !has('bimber'), s: 'dziś nikogo nie zobaczą' },
                'Co widzieliście?',
                { t: 'Pogadaj o historii', s: 'o dziwo znają się' },
                'Trzymajcie się'
              ],
              a
            );
            if (r === 0) {
              give(has('piwo') ? 'piwo' : 'bimber', -1);
              Z().zul = s().day;
              toast('Klub Spod Sklepu dostaje amnezji do jutra');
              s().town++;
            }
            if (r === 1) {
              if (zad) {
                const w = G.actors.filter(q => q.kind === 'mo' && !q.down).sort((x, y) => dist(x, G.p) - dist(y, G.p))[0];
                G.reveal = G.time + 150;
                await ask(
                  a.name,
                  w
                    ? `Najbliższy mundur krąży jakieś ${dist(w, G.p) | 0} kroków stąd. Zaznaczymy panu na mapie. Palcem w błocie.`
                    : 'Mundurów nie ma. Pewnie obiad.',
                  ['Złoto, nie ludzie'],
                  a
                );
              } else await ask(a.name, 'Widzieliśmy. Ale gardło suche, a suche gardło ma słabą pamięć. Chyba że do milicji, wtedy dobrą.', ['Rozumiem'], a);
            }
            if (r === 2) {
              const o = opowiesc();
              await ask(a.name, o.t, ['No proszę'], a);
              odkryj(o.id);
            }
          }
        }
      )
    );
  const stC = G.onCrime;
  G.onCrime = (n, x, z, why) => {
    if (n === 1 && G.parasol && G.parasol() && !G.bot) {
      toast('Dzielnicowy odwraca głowę. Drobiazgu nie widział');
      return true;
    }
    if (Z().zul < s().day && !G.stars && zz.some(a => a.m.visible && dist(a, { x, z }) < 30 && W.los(a.x, a.z, x, z))) {
      toast('Pan Heniu widział. Pan Heniu już macha na radiowóz. Trzeba było postawić piwo', 5500);
      setTimeout(() => {
        if (Z().zul < s().day) C.setStars(Math.max(1, G.stars));
      }, 9000);
    }
    return stC?.(n, x, z, why);
  };
  G.parasol = () => (s().fl.parasol || 0) >= s().day;
  /* ławki */
  sp(
    at({ x: 126, z: 40 }),
    'Zdrzemnij się na ławce',
    async () => {
      if (Z().sen > 65) return toast('Nie jesteś zmęczony. Ławka zresztą twarda');
      await minie(240);
      Z().sen = Math.min(100, Z().sen + 45);
      if (Math.random() < 0.35) {
        const k = Math.min(60, (s().money * 0.2) | 0);
        if (k) cash(-k, 'ktoś przeszukał śpiącego');
      }
    },
    { icon: 'z', name: 'Ławka w parku', ic: '#9fb8c8' }
  );

  let last = null,
    w = 0,
    ost = 0;
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    const now = s().day * 1440 + s().t,
      z = Z();
    if (last === null) last = now;
    const dm = clamp(now - last, 0, 600);
    last = now;
    if (!G.bot) {
      z.glod = clamp(z.glod - dm * 0.058 * (G.trud?.('glod') || 1) * (G.etapGry() < 9 ? 0.5 : 1), 0, 100);
      z.sen = clamp(z.sen - dm * 0.05 * (G.trud?.('glod') || 1) * (G.etapGry() < 9 ? 0.5 : 1) * (inH(23, 5) ? 1.35 : 1), 0, 100);
      z.kac = Math.max(0, z.kac - dm);
    }
    if ((w += dt) < 1) return;
    w = 0;
    const hid = new Set();
    for (const [a, f] of ludz) if (!a.dead) a.m.visible = !!f();
    if (G.bot) return;
    const o = z.glod < 18 ? 1 : z.sen < 20 ? 2 : 0;
    if (o && G.time - ost > 70) {
      ost = G.time;
      toast(
        o === 1
          ? pickR(['Burczy ci w brzuchu tak, że słychać na komendzie', 'Głód. Myślisz o pierogach zamiast o alarmie'])
          : pickR(['Oczy same się zamykają. Ręka drży', 'Ziewasz. Przechodzień też ziewa. To zaraźliwe'])
      );
    }
    if (z.glod <= 0 && G.p.hp > 25) G.p.hp -= 1.4;
    if (z.sen <= 0 && !G.stars && !G.hold && !G.job && !G.p.car && !G.p.indoor && !C.ui?.open) {
      z.sen = 50;
      toast('Zasypiasz na stojąco', 5000);
      minie(300);
    }
  };
  G.kronika = rysujKronike;
}
export { stop };
