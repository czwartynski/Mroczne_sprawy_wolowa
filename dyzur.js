// Dyżur pod klawiszem J: zlecenie zależy od auta (karetka, taksówka, radiowóz, dostawczy, autobus), a pieszo od stroju. Trasa włącza się sama.
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast, ui } from './ui.js';
import { S } from './audio.js';
import { PL, job, npc, inH } from './city.js';
import { taksowka } from './taxi.js';
import { kable } from './gry.js';
import { doZlecenia } from './cel.js';
import { ulicaPrzy } from './ulice.js';
import { pozar, POZ } from './straz.js';
import { maRadio, zgloszenie, odbierz, wywolaj, radio, postoj, naPostoj } from './centrala.js';
const { G, dist, lvl, xp, cash } = C,
  s = () => C.s,
  los = a => a[(Math.random() * a.length) | 0];
let seria = 0,
  dzien = -1,
  el = null,
  T = 0,
  kto = '';
/* adres, pod który da się podjechać: drzwi najwyżej 10 m od jezdni */
let DR = null;
const drzwiDrogi = () =>
  (DR ||= W.doorsAll
    .filter(q => {
      const d = q.door;
      if (!W.free(d.x, d.z, 0.4)) return 0;
      for (const n of W.nodes) {
        if (Math.abs(n.x - d.x) > 120 || Math.abs(n.z - d.z) > 120) continue;
        for (const e of n.e)
          if (e.car) {
            const m = W.nodes[e.to],
              ux = m.x - n.x,
              uz = m.z - n.z,
              t = Math.max(0, Math.min(1, ((d.x - n.x) * ux + (d.z - n.z) * uz) / (ux * ux + uz * uz || 1)));
            if (Math.hypot(n.x + ux * t - d.x, n.z + uz * t - d.z) < 10) return 1;
          }
      }
      return 0;
    })
    .map(q => q.door));
export const adres = (p, a, b) => {
  const L = drzwiDrogi(),
    K = L.filter(d => {
      const r = dist(d, p);
      return r > a && r < b;
    });
  return los(K.length ? K : L);
};
export const ul = d => ulicaPrzy(d.x, d.z, 45) || 'na skraju miasta';
const sprawne = (f, c) => {
  if (c.dead || c.hp <= 0) {
    f.why = 'Auto rozbite, zlecenie przepadło';
    throw 'fail';
  }
  return G.p.car === c;
};
/* jazda do celu: po wyjściu z auta cel wraca na auto, a spóźnienie tylko obcina zapłatę */
export async function jedz(f, c, txt, d, czas, R = 13) {
  const t0 = G.time,
    mx = czas && czas * (G.trud?.('czas') || 1);
  await f.until(() => {
    if (!sprawne(f, c)) {
      f.obj = 'Wróć do auta';
      f.mk = [c];
      return 0;
    }
    const l = mx - (G.time - t0);
    f.obj = txt + (czas ? (l > 0 ? ` (${l | 0} s)` : ' (spóźnienie)') : '');
    f.mk = [W.podjazd(d)];
    return W.podDrzwiami(c, d, R) && Math.abs(c.v) < 1.6;
  });
  S.click();
  return !czas || G.time - t0 <= mx;
}
const osoba = (f, o, d, n, x = {}) => {
  const a = npc(o || C.look(), d.x, d.z, n, { friend: 1, ...x });
  f.clean.push(() => a.kill());
  return a;
};
export function plac(kw, za) {
  if (dzien !== s().day) {
    dzien = s().day;
    seria = 0;
  }
  const p = Math.min(seria++, 5) * 0.1,
    n = Math.max(10, Math.round(kw * (1 + p) * (inH(22, 5) ? 1.3 : 1)));
  cash(n, za);
  toast(p ? `Zlecenie ${seria}. z rzędu: dopłata ${Math.round(p * 100)}%` : 'Zrobione. Następne też czeka', 4000);
  C.save();
}

/* ---------- karetka ---------- */
const CHO = [
  [
    'Pan spod drabiny',
    'Zrywałem czereśnie. W sierpniu nie ma czereśni. Teraz już wiem.',
    'Noga. Nie ruszaj pan nogi.',
    ['Unieruchom nogę', 'Pomóż mu wstać'],
    0
  ],
  [
    'Staruszka',
    'Duszno mi, synku. Od wtorku. Ale we wtorek nie chciałam robić kłopotu.',
    'Proszę nie mówić sąsiadkom. I tak już stoją w oknach.',
    ['Połóż ją płasko', 'Posadź i otwórz okno'],
    1
  ],
  [
    'Robotnik z młyna',
    'Pas mnie złapał. Majster mówi, że to ja złapałem pas.',
    'Leci przez palce. Dużo tego jest w człowieku?',
    ['Uciśnij ranę', 'Szukaj majstra'],
    0
  ],
  [
    'Dziewczyna w płaszczu',
    'Nic mi nie jest. Usiadłam tylko na chwilę. Rano.',
    'Niech pan nie pyta, kto. Upadłam.',
    ['Nie pytaj, okryj kocem', 'Wypytaj o nazwisko'],
    0
  ],
  [
    'Kolejarz po nocy',
    'Trzecia zmiana z rzędu. Potem semafor zrobił się podwójny.',
    'Powiedzcie im, że pociąg z Legnicy stoi pod sygnałem.',
    ['Przekaż na stację', 'Nie zawracaj sobie głowy'],
    0
  ]
];
async function karetka(c, zg) {
  const [n, a1, a2, od, ok] = CHO[zg.i];
  await job(async f => {
    doZlecenia(1);
    c.siren = 1;
    c.recz = 1;
    const d = zg.d,
      H = W.places.szpital.door,
      a = osoba(f, null, d, n, { pose: { crouch: 1 } });
    toast(`Wezwanie: ${n}, ${ul(d)}. Syrenę gasi Kogut (K)`, 5000);
    let hp = c.hp;
    const z1 = await jedz(f, c, `Wezwanie: ${ul(d)}`, d, dist(c, d) / 7 + 50);
    await ask(n, a1, ['Już dobrze. Jedziemy'], a);
    const r = await ask(n, a2, od, a);
    a.kill();
    c.pas = a.o;
    f.clean.push(() => (c.pas = null));
    const dobrze = r === ok;
    toast(dobrze ? 'Oddycha spokojniej' : 'Blednie. Jedź szybciej, ale równo', 3500);
    hp = c.hp;
    const z2 = await jedz(f, c, 'Do szpitala, równo i bez wstrząsów', H, dist(d, H) / 7 + (dobrze ? 50 : 32)),
      tr = Math.max(0, hp - c.hp);
    c.pas = null;
    xp('jazda', 16);
    if (dobrze) xp('gadka', 6);
    s().town += z1 && z2 ? 3 : 1;
    await ask(
      'Siostra dyżurna',
      z1 && z2 && tr < 6
        ? 'Zdążył pan. Proszę się nie przyzwyczajać, to nie zawsze tak wychodzi.'
        : tr >= 6
          ? 'Przywiózł pan pacjenta i dwa nowe siniaki.'
          : 'Późno. Będzie żył, ale późno.',
      ['Czekam na następne'],
      { o: { woman: 1, coat: '#d8d4c8', hat: 'none', hair: '#4a3a2a', age: 0.4 }, name: 'Siostra dyżurna' }
    );
    plac(65 + dist(d, H) / 14 + (dobrze ? 15 : 0) - (z1 ? 0 : 20) - (z2 ? 0 : 20) - tr, 'dyżur w karetce');
  });
}
/* ---------- radiowóz ---------- */
const INT = [
  [
    'Awantura za ścianą',
    'Lokatorka spod czwórki',
    'On krzyczy, ona krzyczy, a radio gra marsza. Od godziny.',
    { woman: 1, coat: '#5a4a3a', hat: 'chusta', age: 0.7 }
  ],
  [
    'Rower bez właściciela',
    'Dozorca',
    'Stoi od poniedziałku. Dzwonek ktoś już wziął. Jutro weźmie resztę.',
    { coat: '#3a3a30', hat: 'kaszkiet', long: 0, age: 0.6 }
  ],
  ['Dług karciany', 'Pan z podbitym okiem', 'Byłem mu winien stówę. Teraz mówi, że dwie. Odsetki widać.', { coat: '#2f3338', hat: 'fedora', must: 1 }],
  [
    'Podejrzany hałas',
    'Pani w szlafroku',
    'Ktoś kopie w piwnicy. U nas nikt nie ma łopaty.',
    { woman: 1, coat: '#6a4a5a', hat: 'none', hair: '#8a8478', age: 0.5 }
  ]
];
async function patrol(c, zg) {
  const [t, n, tx, o] = INT[zg.i];
  await job(async f => {
    doZlecenia(1);
    const d = zg.d,
      a = osoba(f, o, d, n);
    toast(`Radiostacja: ${t.toLowerCase()}, ${ul(d)}. Nikt nie pyta, kto odbiera`, 5000);
    const z = await jedz(f, c, `${t}: ${ul(d)}`, d, dist(c, d) / 7.5 + 50),
      sz = Math.min(0.92, 0.45 + lvl('gadka') * 0.08);
    const r = await ask(
      n,
      tx,
      [{ t: 'Uspokój sytuację', s: `${Math.round(sz * 100)}%` }, { t: 'Wypisz mandat do własnej kieszeni', s: '60 zł, ludzie zapamiętają' }, 'Spisz i odjedź'],
      a
    );
    if (r === 1) {
      s().town -= 3;
      if (Math.random() < 0.25) {
        C.setStars(Math.max(G.stars, 1));
        toast('Ktoś zadzwonił na komendę. Zapytali, który radiowóz', 5000);
      }
      return plac(60, 'mandat bez pokwitowania');
    }
    if (r === 0) {
      const u = Math.random() < sz;
      xp('gadka', u ? 14 : 6);
      s().town += u ? 3 : 0;
      await ask(n, u ? 'Zrobiło się cicho. Dawno tu tak nie było.' : 'Poszli. Wrócą, jak pan odjedzie.', ['Dobranoc'], a);
      return plac((u ? 60 : 30) - (z ? 0 : 10), 'wdzięczność lokatorów');
    }
    plac(25, 'zwrot za paliwo');
  });
}
/* ---------- dostawy ---------- */
const TOW = [
  ['skrzynki z mydłem', 'Mydło jest. Ręczników nie będzie.'],
  ['worki z cukrem', 'Dwa worki mniej niż w papierach. Papiery się poprawi.'],
  ['kineskopy', 'Ostrożnie. Każdy wart więcej ode mnie.'],
  ['beczki ze śledziami', 'Okna proszę otworzyć. I współczuję.'],
  ['paczki z gazetami', 'Wczorajsze. Prawda ta sama.']
];
async function dostawa(c) {
  const [t, tx] = los(TOW),
    duze = ['ciezarowka', 'ciagnik'].includes(c.type);
  await job(async f => {
    doZlecenia(1);
    const skl = los([W.places.mlyn?.door, W.places.dworzec.door, PL.zelazny?.door].filter(Boolean)),
      ile = duze ? 3 : 2;
    toast(`Zlecenie: ${t}, adresów: ${ile}`, 4500);
    await jedz(f, c, `Odbierz ładunek: ${t}`, skl);
    const a = osoba(f, { coat: '#4a4a3a', hat: 'kaszkiet', long: 0, fat: 1.1 }, skl, 'Magazynier');
    await ask('Magazynier', tx, ['Ładujemy'], a);
    a.kill();
    let p = skl,
      hp = c.hp,
      sum = 0;
    for (let i = 0; i < ile; i++) {
      const d = adres(p, 130, 460),
        q = dist(p, d),
        z = await jedz(f, c, `Dostawa ${i + 1} z ${ile}: ${ul(d)}`, d, q / 5.5 + 50);
      sum += 22 + q / 14 - (z ? 0 : 10);
      p = d;
    }
    const tr = Math.max(0, hp - c.hp);
    if (tr > 5) toast('Część towaru zmieniła kształt. Potrącą', 4000);
    xp('jazda', 20);
    plac(sum * (duze ? 1.15 : 1) - tr, 'dostawa');
  });
}
/* ---------- autobus ---------- */
async function linia(c) {
  await job(async f => {
    doZlecenia(1);
    let p = c,
      sum = 0,
      lu = 0,
      hp = c.hp;
    const N = 4,
      W_ = (c.pas = []);
    f.clean.push(() => (c.pas = null));
    toast('Kurs: cztery przystanki i dworzec', 4000);
    for (let i = 0; i < N; i++) {
      const d = adres(p, 130, 420),
        z = await jedz(f, c, `Przystanek ${i + 1} z ${N}: ${ul(d)}`, d, dist(p, d) / 5.5 + 50),
        k = 2 + ((Math.random() * 6) | 0);
      lu += k;
      for (let j = 0; j < k && W_.length < 8; j++) W_.push(C.look());
      sum += k * 3 + (z ? 8 : 0);
      p = { x: d.x, z: d.z };
      toast(
        `Wsiada: ${k}. ${los(['Nikt nie patrzy na nikogo', 'Ktoś pyta, czy to do Lubiąża', 'Konduktorka liczy dwa razy', 'Jeden bez biletu udaje, że śpi'])}`,
        3500
      );
    }
    await jedz(f, c, `Dworzec, koniec trasy. Pasażerów: ${lu}`, W.places.dworzec.door, dist(p, W.places.dworzec.door) / 5.5 + 50);
    xp('jazda', 20);
    plac(sum + 15 - Math.max(0, hp - c.hp), 'kurs autobusem');
  });
}
/* ---------- pieszo, w stroju ---------- */
const blisko = () => {
  const p = G.p;
  return adres(p, 70, p.car ? 420 : 240);
};
async function wizyta() {
  await job(async f => {
    doZlecenia(1);
    const d = blisko(),
      [n, a1, a2, od, ok] = los(CHO),
      a = osoba(f, null, d, n);
    toast(`Wizyta domowa: ${ul(d)}`, 4500);
    await f.spot(`Wizyta domowa: ${ul(d)}`, a, 'Zbadaj', 2.8);
    await ask(n, a1, ['Proszę usiąść'], a);
    const r = (await ask(n, a2, od, a)) === ok;
    await ask(n, r ? 'Lepiej. Pan jest prawdziwym sanitariuszem? Nieważne.' : 'Wolę poczekać na doktora.', ['Zdrowia'], a);
    if (r) s().town += 2;
    plac(r ? 45 : 18, 'wizyta domowa');
  });
}
async function awaria() {
  await job(async f => {
    doZlecenia(1);
    const d = blisko(),
      a = osoba(f, { coat: '#4a4438', hat: 'none', age: 0.6 }, d, 'Lokator');
    toast(`Awaria linii: ${ul(d)}`, 4500);
    await f.spot(`Awaria: ${ul(d)}`, a, 'Obejrzyj skrzynkę', 2.8);
    await ask('Lokator', 'Telefon milczy od środy. Najpierw się cieszyłem.', ['Pokaż skrzynkę'], a);
    if (await kable(lvl('wlam'))) {
      xp('wlam', 14);
      s().town += 1;
      await ask('Lokator', 'Dzwoni. Teściowa. Mógł pan się nie spieszyć.', ['Proszę podpisać'], a);
      plac(55, 'naprawa linii');
    } else {
      toast('Poszły korki w całej bramie. Wychodzisz po ciemku', 4500);
      plac(12, 'dojazd do awarii');
    }
  });
}
async function przesylka() {
  await job(async f => {
    doZlecenia(1);
    const D = W.places.dworzec.door,
      a = osoba(f, C.LOOKS.kolejarz, D, 'Bagażowy');
    await f.spot('Odbierz przesyłkę na dworcu', a, 'Podpisz odbiór', 2.8);
    await ask('Bagażowy', 'Bez nadawcy. Lekka. Szeleści. Ja jej nie widziałem.', ['Zaniosę'], a);
    a.kill();
    const d = adres(D, 120, 420),
      b = osoba(f, null, d, 'Adresat');
    await f.spot(`Doręcz: ${ul(d)}`, b, 'Oddaj przesyłkę', 2.8);
    const r = await ask(
      'Adresat',
      'Dwadzieścia lat na to czekałem. Albo na kogoś, kto o to zapyta.',
      ['Proszę pokwitować', { t: 'Zapytaj, co w środku', s: 'gadka' }],
      b
    );
    if (r) {
      xp('gadka', 8);
      await ask('Adresat', 'Listy. Moje własne. Wszystkie wróciły.', ['Do widzenia'], b);
    }
    plac(40 + dist(D, d) / 12, 'przesyłka');
  });
}
async function kontrola() {
  await job(async f => {
    doZlecenia(1);
    const d = blisko(),
      a = osoba(f, { coat: '#5a5040', hat: 'none', must: 1, fat: 1.15 }, d, 'Kierownik');
    toast(`Kontrola: ${ul(d)}`, 4500);
    await f.spot(`Kontrola z powiatu: ${ul(d)}`, a, 'Pokaż teczkę', 2.8);
    const r = await ask(
      'Kierownik',
      'Kontrola? Dzisiaj? A myśmy właśnie wszystko liczyli. Od nowa.',
      [
        { t: 'Znajdźmy wspólny język', s: '70 zł, ludzie gadają' },
        { t: 'Sprawdź księgi uczciwie', s: '40 zł' }
      ],
      a
    );
    if (r === 0) {
      s().town -= 2;
      return plac(70, 'wspólny język');
    }
    xp('gadka', 10);
    s().town += 2;
    plac(40, 'delegacja');
  });
}

const AUTA = {
  straz: ['wyjazd do pożaru', pozar],
  sanit: ['wezwanie karetki', karetka],
  taxi: ['pasażera z postoju', c => (doZlecenia(1), taksowka(c))],
  mo: ['interwencję', patrol],
  nysa: ['dostawę', dostawa],
  ciezarowka: ['dostawę', dostawa],
  ciagnik: ['dostawę', dostawa],
  furmanka: ['dostawę', dostawa],
  autobus: ['kurs autobusem', linia]
};
const STROJ = {
  strazak: ['wyjazd straży', () => pozar(null)],
  sanitariusz: ['wizytę domową', wizyta],
  kombinezon: ['naprawę linii', awaria],
  kolejarz: ['przesyłkę', przesylka],
  garnitur: ['kontrolę', kontrola]
};
const losuj = (typ, i) => {
  const d = adres(G.p, 160, 620);
  return { d, u: ul(d), n: typ === 'sanit' ? CHO[i][0] : typ === 'mo' ? INT[i][0] : POZ[i][0] };
};
export const propozycja = () => {
  const p = G.p;
  if (!G.on || G.bot || G.etapGry() < 1 || G.job || G.hold || G.cine || G.photo || G.foto || G.dying || G.areszt || p.indoor || p.y < -1 || G.stars)
    return null;
  return (p.car && p.car.hp > 0 && AUTA[p.car.type]) || STROJ[s().look] || null;
};
export async function przyjmij() {
  if (ui.open || !G.on || G.cine) return;
  const p = G.p;
  if (G.job) {
    const f = G.job;
    if (
      (await ask('Zlecenie', `${f.obj || 'W toku'}. Zrezygnować?`, ['Robię dalej', { t: 'Rezygnuję', s: 'bez zapłaty' }], null).catch(() => 0)) === 1 &&
      G.job === f
    ) {
      seria = 0;
      f.fail('Zlecenie oddane komuś innemu');
    }
    return;
  }
  const o = propozycja();
  if (o) {
    if (p.car?.type === 'taxi' && !postoj(p)) {
      naPostoj();
      return toast('Pasażerowie czekają na postojach', 3500);
    }
    if (maRadio(p.car)) {
      if (!zgloszenie()) return wywolaj();
      return o[1](p.car, odbierz());
    }
    S.click();
    return o[1](p.car);
  }
  toast(
    G.stars
      ? 'Najpierw zgub milicję, potem praca'
      : G.hold
        ? 'Teraz ważniejsza jest sprawa z ekipą'
        : p.indoor
          ? 'Zlecenia czekają na ulicy'
          : 'Zlecenia przyjmiesz w karetce, straży, taksówce, radiowozie, dostawczym i autobusie albo w stroju roboczym',
    5500
  );
}
export function setupDyzur() {
  C.KEYS.KeyJ = przyjmij;
  el = document.createElement('button');
  el.id = 'zlec';
  el.hidden = true;
  el.onclick = e => {
    e.stopPropagation();
    el.blur();
    przyjmij();
  };
  el.onpointerdown = e => e.stopPropagation();
  document.querySelector('#hud').append(el);
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if ((T -= dt) > 0) return;
    T = 0.25;
    const o = ui.open ? null : propozycja(),
      c = G.p.car;
    if (!G.bot) radio(0.25, !!o, losuj);
    const z = zgloszenie(),
      n = !o ? '' : c?.type === 'taxi' && !postoj(c) ? 'Prowadź na postój' : maRadio(c) ? (z ? `Przyjmij: ${z.n}, ${z.u}` : '') : 'Przyjmij ' + o[0];
    if (n !== kto) {
      kto = n;
      el.hidden = !n;
      el.innerHTML = '<i>J</i> ';
      el.append(n);
      el.classList.toggle('nad', !!z);
    }
  };
}
