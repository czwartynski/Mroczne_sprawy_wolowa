// Nocny klub „Kaskada”: selekcja przy drzwiach, orkiestra, goście zmieniający się co noc. Każdy coś wie, każdy mięknie od czego innego, a w kącie siedzi ktoś, kto słucha.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast, rhythm, ui } from './ui.js';
import { S, wyjscie, przycisz, A as DZ } from './audio.js';
import { npc, inH } from './city.js';
import { lokal, town } from './zycie.js';
import { ROOMS, enter, leave, basic, clock, txt, PLAK } from './rooms.js';
import { jestem } from './pokoje.js';
import { PLOTKI, heard, notes, tekst, check } from './targ.js';
const { G, lvl, xp, cash, give, has, clamp, pickR, dist } = C,
  s = () => C.s,
  R = () => Math.random(),
  PI = Math.PI,
  pc = v => Math.round(clamp(v, 0.05, 0.95) * 100) + '%';
const K = (coat, o = {}) => ({ woman: 1, coat, hat: 'none', ...o }),
  M = (coat, o = {}) => ({ coat, hat: 'none', long: 0, ...o });
/* lub: na co mięknie, nie: co psuje rozmowę, pl: plotki, które potrafi potwierdzić, sek: jednorazowa informacja */
export const GOSCIE = {
  zielonka: {
    n: 'Księgowy Zielonka',
    o: M('#3c4038', { hair: '#6a6258', age: 0.5, fat: 0.92 }),
    lub: 'sluchaj',
    nie: 'kielich',
    pl: ['teofil', 'halina'],
    hi: 'Dwadzieścia lat liczę cudze pieniądze. Wie pan, co z tego mam? Okulary.',
    kel: 'Zielonka z banku. Jego trzeba wysłuchać. Wódki nie stawiać, bo płacze.',
    sek: [
      'bank',
      'Dyrektor układa szyfr dla leniwych: rok, numer domu i godzina, o której przychodzi sprzątaczka. A ona przychodzi o czwartej.',
      () => {
        s().fl.riddle = 1;
        s().fl.code3 = 1;
      },
      'Szyfr sejfu: rok, numer domu, godzina sprzątaczki. Sprzątaczka przychodzi o czwartej'
    ],
    od: {
      kielich: 'Po kieliszku myślę o żonie. A o żonie nie chcę myśleć.',
      sluchaj: 'Pan pierwszy od roku nie przerwał mi w połowie bilansu.',
      pochwal: 'Porządny? Ja jestem przestraszony. To z daleka wygląda tak samo.',
      blef: 'Skoro pan wie, to po co pan pyta?'
    }
  },
  wrzos: {
    n: 'Kapitan Wrzos, po cywilnemu',
    o: M('#2c3440', { must: 1, hair: '#3a3026', age: 0.4 }),
    lub: 'pochwal',
    nie: 'blef',
    pl: ['patrole', 'straz', 'klawisze'],
    hi: 'Tu nie jestem kapitanem. Tu jestem Zbyszek. Zbyszek też wszystko widzi.',
    kel: 'Kapitan lubi usłyszeć, że bez niego miasto by się rozpadło. Tylko niech pan nie udaje mądrzejszego.',
    sek: [
      'alarm',
      'Alarm z banku dzwoni u dyżurnego. Dyżurny ma słaby słuch i mocny sen. Od miesiąca piszę o tym raport.',
      null,
      'Alarm z banku dzwoni tylko u dyżurnego na komendzie, a dyżurny śpi'
    ],
    od: {
      kielich: 'Jednego. Na służbie nie piję, a ja jestem zawsze na służbie.',
      sluchaj: 'Pan tak słucha, jakby pan zeznawał. Przyzwyczajenie, przepraszam.',
      pochwal: 'No, ktoś to wreszcie widzi. Komendant nie widzi.',
      blef: 'Ciekawe. A skąd pan to wie? Proszę powoli i po kolei.'
    }
  },
  eleonora: {
    n: 'Eleonora, wdowa po notariuszu',
    o: K('#4a2438', { hair: '#7a756c', scarf: '#d8cfb4', age: 0.6 }),
    lub: 'pochwal',
    nie: 'blef',
    pl: ['sowa', 'gawron', 'dudek', 'pliszka', 'kurek', 'sedzia'],
    hi: 'Mąż spisał temu miastu wszystkie testamenty. Ja je tylko czytałam na głos.',
    kel: 'Pani Eleonora zna każdego radnego od spodu szuflady. Komplement i proszę nie szarżować.',
    od: {
      kielich: 'Likier, jeśli łaska. Od wódki robię się szczera, a to źle wróży znajomym.',
      sluchaj: 'Uważny mężczyzna. Mąż taki był przez pierwszy tydzień.',
      pochwal: 'Pan kłamie, ale z klasą. Proszę usiąść bliżej.',
      blef: 'Młody człowieku, ja wiedziałam to, zanim to się stało.'
    }
  },
  dolek: {
    n: 'Cinkciarz Dolek',
    o: M('#5a4a24', { hair: '#17120e', fat: 1.1, must: 1 }),
    lub: 'blef',
    nie: 'sluchaj',
    pl: ['paczki', 'tory', 'mlyn', 'zamek', 'rob_przemyt', 'franek'],
    hi: 'Dolary, bony, kartki, wiadomości. Kurs wszystkiego idzie w górę.',
    kel: 'Dolek handluje wszystkim. Udaj pan, że już wiesz, to zacznie poprawiać. Jak pan milczy, myśli, że milicja.',
    od: {
      kielich: 'Stawiaj pan. Kto stawia, ten jest klient, a nie kłopot.',
      sluchaj: 'Co pan tak milczysz? Pan notuje w głowie?',
      pochwal: 'Interes jak interes. Pochwałą dzieci nie nakarmię.',
      blef: 'Kto panu takich głupot naopowiadał? Było zupełnie inaczej.'
    }
  },
  cyprian: {
    n: 'Brygadzista Cyprian',
    o: M('#4a3a2c', { must: 1, fat: 1.2, hair: '#4a3018' }),
    lub: 'kielich',
    nie: 'pochwal',
    pl: ['ekipa', 'zn_Artykuły żelazne', 'okna', 'zn_Krawiec'],
    hi: 'Pół rynku stoi na moim cemencie. Drugie pół na moim słowie.',
    kel: 'Cyprian murował w całym powiecie. Przy kieliszku opowie, gdzie zabrakło cegły.',
    sek: [
      'mur',
      'W banku od strony piwnicy miała być ściana na trzy cegły. Cegły zabrakło. Stoi na jedną i na tynk.',
      null,
      'Ściana banku od piwnicy ma jedną cegłę zamiast trzech'
    ],
    od: {
      kielich: 'To rozumiem. Na suchym gardle nawet zaprawa nie zwiąże.',
      sluchaj: 'Słuchasz pan. To dobrze, bo ja głośno nie powtarzam.',
      pochwal: 'Pan mi tu nie słodzi. Jak się słodzi, to się potem prosi o cement.',
      blef: 'Wie pan, wie pan. To niech pan powie, ile tam worków poszło.'
    }
  },
  wanda: {
    n: 'Wanda z centrali',
    o: K('#28404a', { hair: '#8a4a1c', scarf: '#c9b88a' }),
    lub: 'sluchaj',
    nie: 'kielich',
    pl: ['irena', 'rob_swiadek', 'halina', 'zn_Delikatesy'],
    hi: 'Cały dzień słucham, jak inni mówią. Wieczorem przychodzę, żeby było odwrotnie.',
    kel: 'Wanda łączy rozmowy. Chce, żeby ktoś raz posłuchał jej. Kto zaczyna od kieliszka, ten przegrywa.',
    sek: [
      'linia',
      'Komenda ma jedną linię na zewnątrz. Jak ktoś ją zajmie, to do Wrocławia nie zadzwonią choćby się paliło.',
      null,
      'Komenda ma tylko jedną linię na zewnątrz'
    ],
    od: {
      kielich: 'Pan też zaczyna od kieliszka. Szkoda, miło się zapowiadało.',
      sluchaj: 'Pan nie przerywa. Pan nie wie, jakie to jest rzadkie.',
      pochwal: 'Głos mam ładny, wiem. Dyrektor poczty też mi to mówi. Codziennie.',
      blef: 'Niech pan uważa z tym, co pan wie. Linia ma dwa końce.'
    }
  }
};
const fl = () => {
  const q = s().fl,
    d = Math.floor((s().day * 1440 + s().t - 720) / 1440);
  if (!q.klub || q.klub.d !== d) q.klub = { d, zle: q.klub?.zle > 2 ? 2 : 0, w: {}, g: 0 };
  return q.klub;
};
/* czterech gości na noc, dla danego dnia zawsze ci sami */
export const dzis = () => {
  const L = Object.keys(GOSCIE),
    r = W.rng(fl().d * 97 + 11);
  for (let i = 0; i < 4; i++) r();
  return L.map(k => [r(), k])
    .sort((a, b) => a[0] - b[0])
    .slice(0, 4)
    .map(q => q[1]);
};
const TAK = {
  kielich: ['Postaw kieliszek', '25 zł'],
  sluchaj: ['Milcz i słuchaj', 'czasem to najtrudniejsze'],
  pochwal: ['Powiedz coś miłego', ''],
  blef: ['Udawaj, że już wiesz', '']
};
function wyjaw(id) {
  const g = GOSCIE[id],
    w = fl().w[id];
  if (g.sek && !s().fl['kl_' + g.sek[0]]) {
    s().fl['kl_' + g.sek[0]] = 1;
    g.sek[2]?.();
    G.wpis?.('klub_' + g.sek[0], g.sek[3], { od: g.n, zad: 'Klub Kaskada' });
    return g.sek[1];
  }
  const k = g.pl.find(k => PLOTKI[k]?.gdy() && (notes()[k]?.st || 0) !== 2);
  w.wie = k;
  if (!k) return null;
  notes()[k] = { st: 1, f: 0, i: 0, w: 'klub', d: s().day, od: g.n };
  check(k, { id: 'klub_' + id });
  toast('Pewna wiadomość. ' + PLOTKI[k].ef, 5500);
  return tekst(k);
}
async function gosc(id, a) {
  const F = fl(),
    g = GOSCIE[id],
    w = (F.w[id] ||= { p: F.pies ? 1 : 0, b: 0, u: [] });
  if (w.kon)
    return void (await ask(
      g.n,
      w.kon > 0
        ? g.o.woman
          ? 'Dość już powiedziałam na jedną noc. Jutro się tego wyprę.'
          : 'Dość już powiedziałem na jedną noc. Jutro się tego wyprę.'
        : 'Nie mamy o czym rozmawiać.',
      ['Rozumiem'],
      a
    ));
  let t = g.hi;
  for (;;) {
    const sz = k => clamp((k === g.lub ? 0.95 : k === g.nie ? 0.12 : 0.5) + lvl('gadka') * 0.05 - F.g * 0.06, 0.05, 0.95),
      O = Object.keys(TAK)
        .filter(k => !w.u.includes(k))
        .map(k => ({
          k,
          t: TAK[k][0],
          s: w.kel ? (k === g.lub ? 'kelner radził' : k === g.nie ? 'kelner odradzał' : TAK[k][1]) : TAK[k][1],
          off: k === 'kielich' && s().money < 25
        }));
    O.push({ k: 0, t: 'Wróć później' });
    const c = O[await ask(g.n, t, O, a)]?.k;
    if (!c) return;
    w.u.push(c);
    const ok = R() < sz(c);
    s().t += 8;
    if (c === 'kielich') {
      cash(-25, 'klub');
      F.g++;
      if (F.g >= 5) return void film();
    }
    if (ok) {
      w.p += c === g.lub ? 2 : 1;
      xp('gadka', 6);
    } else {
      w.b++;
      F.zle++;
      S.bad();
    }
    t = g.od[c];
    if (w.p >= 3) {
      w.kon = 1;
      await ask(g.n, t, ['Mów dalej'], a);
      const q =
        wyjaw(id) ||
        (() => {
          const k = heard(null, 0.1);
          return k ? tekst(k) : 'Dziś nic nowego. Miasto trzyma język za zębami.';
        })();
      xp('gadka', 18);
      await ask(g.n, q, ['Zapamiętam'], a);
      return;
    }
    if (w.b >= 2 || w.u.length > 3) {
      w.kon = -1;
      await ask(g.n, t, ['Trudno'], a);
      toast(w.b >= 2 ? `${g.n} odsuwa krzesło. Ktoś w kącie zapisał coś w notesie` : 'Rozmowa się skończyła. Jutro też jest noc', 4500);
      if (F.zle >= 3 && !F.taj) await tajniak();
      return;
    }
  }
}
/* za dużo kieliszków */
async function film() {
  toast('Pięć kieliszków. Orkiestra gra coraz ciszej', 4000);
  fl().g = 2;
  s().t += 150;
  const st = Math.min(80, s().money | 0);
  await leave();
  if (st) cash(-st, 'noc, której nie pamiętasz');
  G.p.hp = Math.max(20, G.p.hp - 10);
  toast('Budzisz się na schodach klubu. Portfel jest lżejszy, głowa cięższa', 5500);
}
async function tajniak() {
  const F = fl();
  F.taj = 1;
  const a = G.actors.find(q => q.name === 'Pan w szarym płaszczu'),
    z = clamp(0.3 + lvl('gadka') * 0.1, 0.1, 0.85),
    r = await ask(
      'Pan w szarym płaszczu',
      'Dużo pan pyta jak na kogoś, kto przyszedł potańczyć. Dowód czy wyjaśnienie?',
      [
        { t: 'Zapłać za jego rachunek (100 zł)', off: s().money < 100 },
        { t: '„Piszę książkę o samotnych ludziach”', s: pc(z) },
        { t: 'Wyjdź, zanim skończy zdanie', s: 'będą szukać' }
      ],
      a
    );
  if (r === 0) {
    cash(-100, 'cudzy rachunek');
    F.zle = 0;
    await ask('Pan w szarym płaszczu', 'Kelner mówi, że rachunek zniknął. W tym klubie wszystko znika. Pan też już może.', ['Dobranoc'], a);
    return;
  }
  if (r === 1 && R() < z) {
    F.zle = 1;
    xp('gadka', 15);
    await ask('Pan w szarym płaszczu', 'Książkę. To proszę mnie w niej nie opisywać. Będę wiedział.', ['Oczywiście'], a);
    return;
  }
  await leave();
  C.setStars(Math.max(1, G.stars + 1));
}
/* ---------- obsługa ---------- */
async function kelner(a) {
  const F = fl(),
    L = dzis().filter(k => !F.w[k]?.kon),
    r = await ask(
      'Kelner Rysio',
      'Stolik wolny, głowa jeszcze wolniejsza. Co podać?',
      [
        { t: 'Napiwek: „Kto dziś siedzi na sali?”', s: '20 zł, powie, kto na co mięknie', off: s().money < 20 || !!F.kel || !L.length },
        { t: 'Śledzik i herbata', s: '18 zł, trzeźwi', off: s().money < 18 },
        { t: 'Kieliszek dla siebie', s: '15 zł', off: s().money < 15 },
        'Nic, dziękuję'
      ],
      a
    );
  if (r === 0) {
    cash(-20, 'napiwek');
    F.kel = 1;
    for (const k of L) {
      (F.w[k] ||= { p: F.pies ? 1 : 0, b: 0, u: [] }).kel = 1;
      await ask('Kelner Rysio', GOSCIE[k].kel, ['Dalej'], a);
    }
  }
  if (r === 1) {
    cash(-18, 'klub');
    F.g = Math.max(0, F.g - 2);
    s().t += 12;
    if (s().zyc) s().zyc.glod = Math.min(100, (s().zyc.glod ?? 60) + 22);
    toast('Śledzik stawia do pionu');
  }
  if (r === 2) {
    cash(-15, 'klub');
    F.g++;
    if (F.g >= 5) return film();
    toast(F.g > 2 ? 'Sala zaczyna się lekko kołysać' : 'Ciepło. Orkiestra gra jakby lepiej');
  }
}
async function wiera(a) {
  const F = fl(),
    r = await ask(
      'Wiera Lorenc, śpiewa',
      'Między piosenkami mam trzy minuty. Pan chce piosenki, rozmowy czy autografu dla żony?',
      [
        { t: 'Zamów piosenkę dla całej sali', s: '40 zł, goście zmiękną', off: s().money < 40 || !!F.pies },
        { t: 'Zastąp pianistę na jeden kawałek', s: 'dostaniesz część z kapelusza', off: !!F.gral },
        { t: '„Kogo tu omijać?”' },
        'Nie przeszkadzam'
      ],
      a
    );
  if (r === 0) {
    cash(-40, 'piosenka');
    nastroj();
    await ask('Wiera Lorenc, śpiewa', 'To będzie ta smutna. Przy smutnej wszyscy myślą, że to o nich, i zaczynają mówić.', ['Proszę śpiewać'], a);
  }
  if (r === 1) {
    F.gral = 1;
    const q = await rhythm('Zastępstwo przy fortepianie', 104);
    if (q.ok) {
      cash(70, 'z kapelusza');
      xp('gadka', 10);
      if (!F.pies) nastroj();
      toast('Sala bije brawo. Pianista mniej', 4500);
    } else {
      F.zle = Math.max(0, F.zle);
      toast('Pianista wraca wcześniej, niż planował', 4000);
    }
  }
  if (r === 2)
    await ask('Wiera Lorenc, śpiewa', 'Tego w szarym płaszczu. Pije wodę, a płaci jak za koniak. Trzy złe rozmowy i wstaje od stolika.', ['Dziękuję'], a);
}
const nastroj = () => {
  const F = fl();
  F.pies = 1;
  for (const k in F.w) if (!F.w[k].kon) F.w[k].p++;
};
async function szatniarz(a) {
  const F = fl();
  const r = await ask(
    'Szatniarz Ferdynand',
    'Numerków nie ma. Pamiętam płaszcze po ludziach, a ludzi po kieszeniach.',
    [{ t: '„Co dziś było w kieszeniach?”', s: '30 zł', off: s().money < 30 || !!F.szat }, 'Dobranoc'],
    a
  );
  if (r) return;
  cash(-30, 'szatnia');
  F.szat = 1;
  const k = heard(null, 0.15);
  if (k) {
    notes()[k].od = 'Szatniarz Ferdynand';
    await ask('Szatniarz Ferdynand', 'Kartka, pół kartki właściwie. ' + tekst(k), ['Zapamiętam'], a);
    toast('Nowa plotka w notesie. Warto ją potwierdzić');
  } else await ask('Szatniarz Ferdynand', 'Bilety tramwajowe. A u nas nie ma tramwajów. Proszę to przemyśleć.', ['Przemyślę'], a);
}
async function bramka() {
  if (!inH(20, 4)) return toast('Kaskada: czynne od 20:00 do 4:00. W dzień to tylko drzwi');
  if (G.stars && G.time - G.seen < 3) return toast('Nie teraz. Milicja patrzy, gdzie wchodzisz.');
  const F = fl(),
    gar = s().look === 'garnitur';
  if (F.wpusc || gar) {
    if (!F.wpusc && gar) toast('Bramkarz patrzy na garnitur i otwiera drzwi');
    F.wpusc = 1;
    return enter('klub');
  }
  const pl = s().look === 'plaszcz',
    z = clamp(0.35 + lvl('gadka') * 0.1 + (pl ? 0.1 : -0.15) + (s().town > 40 ? 0.1 : 0), 0.05, 0.95);
  const r = await ask(
    'Bramkarz Tadek',
    pl ? 'Płaszcz mokry, buty mokre. A u nas parkiet. Jest pan umówiony?' : 'W tym stroju? Tu się tańczy, a nie naprawia.',
    [
      { t: 'Wejściówka (30 zł)', off: s().money < 30 },
      { t: '„Pani Wiera na mnie czeka”', s: pc(z), off: !!F.nie },
      { t: 'Odejdź', s: 'w garniturze wchodzi się bez pytania' }
    ]
  );
  if (r === 2 || r === undefined) return;
  if (r === 0) cash(-30, 'wejściówka');
  else if (R() > z) {
    F.nie = 1;
    return toast('„Pani Wiera na nikogo nie czeka. Od sześciu lat”');
  } else xp('gadka', 10);
  F.wpusc = 1;
  return enter('klub');
}
/* ---------- sala ---------- */
const STOL = [
    [12.5, 3.5],
    [12.5, 6.5],
    [12.5, 9.5],
    [9.5, 9.5]
  ],
  TAN = ['Tancerz', 'Tancerka', 'Para z miasta', 'Pani z miasta'];
const winy = {
  id: 'klub',
  n: 'Klub Kaskada',
  x: 1420,
  z: 540,
  w: 15,
  d: 12,
  h: 3.5,
  look: [7.5, 3],
  out: [2, 10.9],
  solid: [
    [2, 3, 3, 8, 1],
    [0, 2, 1, 9, 2],
    [5, 0, 7, 1, 1],
    [9, 0, 11, 1, 1],
    [4, 10, 6, 11, 1],
    [6, 9, 7, 10, 1],
    ...STOL.map(([x, z]) => [x - 0.5, z - 0.5, x + 0.5, z + 0.5, 1])
  ],
  npc: () => {
    const L = dzis(),
      o = (n, f) => a => {
        if (a.zaj) return;
        a.zaj = 1;
        return f(a)
          .catch(e => {
            if (e !== 'fail') console.error(e);
          })
          .finally(() => {
            a.zaj = 0;
          });
      };
    return [
      ...L.slice(0, 3).map((k, i) => [GOSCIE[k].o, STOL[i][0], STOL[i][1] - 1.15, GOSCIE[k].n, { yaw: 0, sit: 1, fn: o(k, a => gosc(k, a)) }]),
      [GOSCIE[L[3]].o, 3.55, 4.2, GOSCIE[L[3]].n, { yaw: -PI / 2, fix: 1, fn: o(0, a => gosc(L[3], a)) }],
      [
        { coat: '#77736a', hat: 'fedora', hatC: '#3a3630', long: 1, fat: 0.95 },
        9.5,
        8.35,
        'Pan w szarym płaszczu',
        { yaw: 0, sit: 1, fn: o(0, a => ask('Pan w szarym płaszczu', 'Woda. Proszę sobie nie przeszkadzać.', ['Smacznego'], a)) }
      ],
      [M('#e0d8c4', { hair: '#17120e', pants: '#17161a', scarf: '#17161a' }), 4.2, 7.2, 'Kelner Rysio', { yaw: 1, fix: 1, fn: o(0, kelner) }],
      [M('#5a2226', { hair: '#8a857a', must: 1, age: 0.8 }), 5, 11.4, 'Szatniarz Ferdynand', { yaw: PI, fix: 1, fn: o(0, szatniarz) }],
      [
        M('#d8d0bc', { hair: '#3a2a1c', fat: 1.15, pants: '#1c1a1e' }),
        1.45,
        5.4,
        'Barman Zenobiusz',
        { yaw: PI / 2, fix: 1, fn: o(0, a => ask('Barman Zenobiusz', 'Ja tylko nalewam. Od słuchania jest kelner, od mówienia goście.', ['Jasne'], a)) }
      ],
      [K('#7a1c24', { hair: '#1a120e', scarf: '#1a1214', age: 0 }), 8.2, 2.3, 'Wiera Lorenc, śpiewa', { yaw: 0, fix: 1, pose: { talk: 1 }, fn: o(0, wiera) }],
      [M('#1c1c22', { hair: '#6a6258', age: 0.5 }), 6, 1.4, 'Pianista', { yaw: PI, sit: 1, ghost: 1 }],
      [M('#1c1c22', { hair: '#2a1a10' }), 10, 0.55, 'Perkusista', { yaw: 0, sit: 1, ghost: 1 }],
      [M('#26304a', { hair: '#3a2a1c' }), 6.4, 5.2, TAN[0], { ghost: 1, fix: 1 }],
      [K('#8a6a2a', { hair: '#5a2a18' }), 6.4, 5.7, TAN[1], { ghost: 1, fix: 1 }],
      [M('#3a2a2a', { hair: '#77736c', age: 0.6 }), 9, 6, TAN[2], { ghost: 1, fix: 1 }],
      [K('#2a4a3c', { hair: '#77736c', age: 0.5 }), 9, 6.5, TAN[3], { ghost: 1, fix: 1 }]
    ];
  },
  light: () => ({
    key: { p: [7.5, 2.86, 5.4], t: [7.4, 0, 5.4], c: '#ff9a5a', i: 26, a: 1.2, n: 0.75, d: 15 },
    cool: { p: [8.4, 3.3, 5.4], t: [8.2, 1.1, 1.8], c: '#8fa6ff', i: 30, a: 0.42, n: 0.6, d: 9 },
    pt: { p: [1.6, 2.2, 5.4], c: '#ff8a40', i: 8, d: 8 },
    hemi: ['#6a5488', '#5a2620', 1.15],
    ex: 2,
    sat: 0.88,
    pool: [
      [2, 5.4, 3, 0.4],
      [8.2, 2, 2.5, 0.5]
    ]
  }),
  build(k) {
    const V3 = THREE.Vector3,
      rr = v => (R() - 0.5) * 2 * v;
    basic(k);
    k.tex('tapeta', 'tkanina', { c: '#2c1a38', r: 0.8 }, 0.9, { b: 0.5 });
    k.tex('boaz', 'deski', { c: '#2e1a12', n: 5, joints: 0, r: 0.3, wear: 0.1 }, 0.9, { env: 1 });
    k.tex('podl', 'deski', { c: '#4a2f1c', n: 7, r: 0.22, wear: 0.35 }, 1.7, { env: 1.3 });
    k.tex('sufit', 'tynk', { c: '#3a3040', d: '#2c2430', peel: 0.8, dirt: 0.4 }, 3);
    k.tex('lada', 'drewno', { c: '#4a2214', r: 0.16 }, 1.4, { env: 1.3 });
    k.tex('kurt', 'tkanina', { c: '#6a1420', r: 0.75 }, 0.5);
    k.tex('chrom', 'gladkie', { c: '#c0bcb0', r: 0.16 }, 1, { metal: 1, env: 1.4 });
    k.tex('obrus', 'tkanina', { c: '#cfc6b0' }, 0.5);
    k.tex('kilim', 'tkanina', { c: '#4a1420', pas: '#8a6a3a' }, 0.5);
    const O = { dado: 'boaz', hd: 1.1, base: 'drewno', line: '#8a6a30' };
    for (const q of 'NEW') k.wall(q, 'tapeta', [], O);
    k.wall('S', 'tapeta', [{ a: 12.45, b: 13.55, y0: 0, y1: 2.2, t: 'door' }], O);
    k.slab('podl', 'sufit');
    /* estrada: kurtyna w fałdach, napis z rurek, pianino, bębny, mikrofon */
    k.sf('kurt', 150, 6, (u, v) => [4.2 + u * 7.4, 3.35 - v * 3.3, 0.16 + Math.sin(u * 95) * 0.055 * (0.5 + v * 0.5)], { sz: [7, 3] });
    k.bx('kurt', 7.7, 0.4, 0.3, 7.9, 3.1, 0.2, { r: 0.05 });
    k.sf('kilim', 1, 1, (u, v) => [4.6 + u * 6.6, 0.024, 0.3 + v * 2.5], { sz: [2, 1], j: 0 });
    const N = (P, c) =>
        k.em(
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3(
              P.map(p => new V3(p[0], p[1], 0.36)),
              false,
              'catmullrom',
              0.2
            ),
            P.length * 7,
            0.016,
            6
          ),
          c,
          3,
          0,
          0,
          0
        ),
      L = {
        K: [
          [
            [0, 0],
            [0, 0.5]
          ],
          [
            [0.28, 0.5],
            [0, 0.24],
            [0.3, 0]
          ]
        ],
        A: [
          [
            [0, 0],
            [0.15, 0.5],
            [0.3, 0]
          ],
          [
            [0.06, 0.17],
            [0.24, 0.17]
          ]
        ],
        S: [
          [
            [0.27, 0.43],
            [0.14, 0.5],
            [0.02, 0.39],
            [0.15, 0.26],
            [0.28, 0.13],
            [0.14, 0],
            [0.01, 0.07]
          ]
        ],
        D: [
          [
            [0, 0],
            [0, 0.5],
            [0.2, 0.44],
            [0.28, 0.25],
            [0.2, 0.06],
            [0, 0]
          ]
        ]
      };
    [...'KASKADA'].forEach((q, i) =>
      L[q].forEach(P =>
        N(
          P.map(([a, b]) => [6.35 + i * 0.45 + a, 2.35 + b]),
          '#ff5a8a'
        )
      )
    );
    N(
      [
        [6.3, 2.22],
        [7.2, 2.16],
        [8.6, 2.2],
        [9.45, 2.24]
      ],
      '#7fc8ff'
    );
    k.at(6, 0, 0.5, 0, () => {
      k.bx('lada', 1.5, 1.22, 0.36, 0, 0, -0.1, { r: 0.015 });
      k.bx('lada', 1.5, 0.1, 0.3, 0, 0.62, 0.2, { r: 0.015 });
      for (const e of [-1, 1]) k.bx('lada', 0.07, 0.62, 0.07, e * 0.7, 0, 0.3, { r: 0.02 });
      for (let i = 0; i < 36; i++) {
        k.bx('plain', 0.0355, 0.02, 0.15, -0.65 + i * 0.0372, 0.72, 0.27, { r: 0, c: '#e6dfca' });
        if (![2, 6].includes(i % 7)) k.bx('czarne', 0.02, 0.025, 0.09, -0.632 + i * 0.0372, 0.735, 0.235, { r: 0 });
      }
      k.glass(0.5, 1.23, 0, { f: '#b87a2a' });
      k.ash(0.2, 1.23, 0);
    });
    k.stool(6, 1.4, 0.46);
    k.at(10, 0, 1.25, 0, () => {
      k.cy('kurt', 0.3, 0.3, 0.36, 0, 0.05, 0, { rx: PI / 2, n: 24 });
      k.to('chrom', 0.3, 0.014, 0, 0.3, 0.2, {});
      for (const [x, y, r] of [
        [-0.42, 0.55, 0.17],
        [0.4, 0.55, 0.15],
        [0.2, 0.78, 0.12]
      ]) {
        k.cy('obrus', r, r, 0.15, x, y, -0.05, { n: 20 });
        k.cy('chrom', 0.01, 0.01, y, x, 0, -0.05, { n: 6 });
      }
      for (const [x, y] of [
        [-0.62, 1.05],
        [0.66, 1.1]
      ]) {
        k.la(
          'mosiadz',
          [
            [0, 0.012],
            [0.2, 0]
          ],
          x,
          y,
          -0.1,
          { n: 24, two: 1 }
        );
        k.cy('chrom', 0.008, 0.008, y, x, 0, -0.1, { n: 6 });
      }
    });
    k.stool(10, 0.55, 0.46);
    k.la(
      'zelazo',
      [
        [0, 0.02],
        [0.13, 0.02],
        [0.14, 0],
        [0, 0]
      ],
      8.2,
      0.03,
      2.75,
      { n: 20 }
    );
    k.cy('zelazo', 0.01, 0.01, 1.42, 8.2, 0.04, 2.75, { n: 8 });
    k.la(
      'chrom',
      [
        [0, 0],
        [0.02, 0.01],
        [0.034, 0.06],
        [0.03, 0.1],
        [0, 0.12]
      ],
      8.2,
      1.45,
      2.75,
      { rx: -0.5, n: 14 }
    );
    /* bar */
    k.at(2.5, 0, 5.5, PI / 2, () => {
      k.sh(0, 0, 5.2, 0.9, 0.7, 0.3);
      k.bx('boaz', 4.9, 1, 0.66, 0, 0.05, 0, { r: 0.01 });
      k.bx('lada', 5.1, 0.06, 0.9, 0, 1.05, 0, { r: 0.025, g: 2 });
      for (let i = 0; i < 6; i++) k.bx('lada', 0.68, 0.7, 0.03, -2.05 + i * 0.82, 0.2, 0.34, { r: 0.012 });
      k.em(new THREE.CylinderGeometry(0.012, 0.012, 4.8, 8), '#ff7a3a', 2.4, 0, 1.0, 0.4, { rz: PI / 2 });
      for (let i = 0; i < 5; i++) {
        k.glass(-1.9 + i * 0.9 + rr(0.15), 1.11, rr(0.18), { f: i % 2 ? '#b87a2a' : undefined, h: 0.1 });
        if (i % 2) k.ash(-1.6 + i * 0.9, 1.11, 0.1);
      }
      k.bottle(-0.4, 1.11, -0.2);
      k.bottle(1.5, 1.11, -0.15, { c: '#8aa09a' });
      for (let i = 0; i < 4; i++) k.stool(-1.7 + i * 1.15, 0.95, 0.76);
    });
    k.on('W', () => {
      const X = 6.5;
      k.bx('lada', 5.8, 1, 0.5, X, 0, 0.27, { r: 0.015 });
      k.bx('chrom', 5.6, 1.6, 0.01, X, 1.1, 0.02, { r: 0, c: '#8a8a88' });
      for (const y of [1.42, 1.86, 2.3]) k.bx('lada', 5.7, 0.025, 0.22, X, y, 0.14, { r: 0.006 });
      for (const y of [1.02, 1.445, 1.885, 2.325])
        for (let x = X - 2.7; x < X + 2.7; x += 0.13 + R() * 0.07) if (R() < 0.82) k.bottle(x, y, 0.15, { h: 0.24 + R() * 0.1, r: 0.032 + R() * 0.012 });
      for (const x of [-1.5, 1.5]) k.em(new THREE.CylinderGeometry(0.016, 0.016, 1.6, 8), '#ff8a48', 2.4, X + x, 2.72, 0.28, { rz: PI / 2 });
    });
    /* stoliki z obrusem i lampką */
    for (const [x, z] of STOL) {
      k.rtable(x, z, 0.46);
      k.la(
        'obrus',
        [
          [0.47, 0.755],
          [0.49, 0.74],
          [0.53, 0.52]
        ],
        x,
        0,
        z,
        { n: 40, two: 1 }
      );
      k.la(
        'obrus',
        [
          [0, 0.757],
          [0.47, 0.757]
        ],
        x,
        0,
        z,
        { n: 40 }
      );
      k.chair(x, z - 0.95, 0, { s: 'skaj' });
      k.chair(x, z + 0.95, PI, { s: 'skaj' });
      k.chair(x - 0.92, z, PI / 2, { s: 'skaj' });
      k.cy('mosiadz', 0.045, 0.02, 0.12, x + 0.1, 0.757, z, { n: 14 });
      k.em(new THREE.CylinderGeometry(0.045, 0.08, 0.1, 18, 1, true), '#ff8a48', 1.7, x + 0.1, 0.93, z);
      k.glass(x - 0.15, 0.757, z - 0.18, { f: '#b87a2a' });
      k.ash(x - 0.1, 0.757, z + 0.15);
      k.bottle(x + 0.22, 0.757, z + 0.18);
    }
    /* szatnia, wieszaki, ściany */
    k.at(5, 0, 10.5, 0, () => {
      k.sh(0, 0, 2, 0.8, 0.6);
      k.bx('boaz', 1.9, 1, 0.6, 0, 0, 0, { r: 0.01 });
      k.bx('lada', 2, 0.05, 0.75, 0, 1, 0, { r: 0.02 });
      k.bx('mosiadz', 0.07, 0.05, 0.07, 0.6, 1.05, -0.1, { r: 0.02 });
    });
    k.on('S', () => {
      k.tu(
        'mosiadz',
        [
          [8.4, 1.8, 0.22],
          [11.4, 1.8, 0.22]
        ],
        0.014
      );
      for (let i = 0; i < 9; i++)
        k.sf(
          'plain',
          10,
          5,
          (u, v) => [8.6 + i * 0.33 + (u - 0.5) * 0.26 * (0.7 + v * 0.4), 1.76 - v * 1.05, 0.22 + Math.sin(u * 9 + i) * 0.05 * v + (u - 0.5) * 0.1],
          { sz: [0.5, 1], c: ['#3a3630', '#4a3a28', '#2a3038', '#5a4a40'][i % 4] }
        );
      k.frame(0.6, 0.85, PLAK.jazz, 3.2, 1.95);
      k.frame(0.6, 0.85, PLAK.kino, 5.2, 1.95);
      clock(k, 7.2, 2.6);
    });
    k.on('E', () => {
      for (const x of [2, 5, 8]) {
        k.frame(0.62, 0.5, PLAK.widok, x + 1, 1.95);
        k.em(new THREE.SphereGeometry(0.07, 12, 9), '#ffa860', 2.2, x - 0.1, 2.1, 0.12);
        k.tu(
          'mosiadz',
          [
            [x - 0.1, 1.85, 0.01],
            [x - 0.1, 1.88, 0.1],
            [x - 0.1, 2.03, 0.12]
          ],
          0.01
        );
      }
    });
    /* kula lustrzana */ k.cy('czarne', 0.008, 0.008, 0.25, 7.5, 3.25, 5.4, { n: 5 });
    k.add('chrom', new THREE.IcosahedronGeometry(0.2, 2), 7.5, 3.12, 5.4, {});
    for (let i = 0; i < 26; i++) {
      const a = R() * 6.28,
        r = 1 + R() * 2.4;
      k.em(
        new THREE.CircleGeometry(0.022 + R() * 0.022, 8).rotateX(-PI / 2),
        i % 3 ? '#ffd9a8' : '#a8c0ff',
        0.32,
        7.5 + Math.cos(a) * r,
        0.012,
        5.4 + Math.sin(a) * r * 0.8
      );
    }
    k.corners(0.55, 0.8);
    k.dust(150, 30, 0, 15, 0, 11, 0.45, 0.035);
  }
};
if (!ROOMS.some(r => r.id === 'klub')) ROOMS.push(winy);
/* ---------- zespół: kontrabas kroczący, miotełki, fortepian i saksofon ---------- */
let nT = 0,
  bt = 0;
const SK = [
    [0, 3, 7, 10],
    [5, 8, 12, 15],
    [2, 5, 8, 12],
    [7, 11, 14, 17]
  ],
  hz = n => 440 * 2 ** ((n - 69) / 12);
function takt() {
  const q = wyjscie();
  if (!q || !DZ.on) return;
  const { C: c, out } = q;
  if (c.state !== 'running') return;
  if (nT < c.currentTime) nT = c.currentTime + 0.05;
  while (nT < c.currentTime + 0.7) {
    const ak = SK[(bt >> 2) % 4],
      n = (f, t, d, v, typ, lp, atk = 0.012) => {
        const o = c.createOscillator(),
          g = c.createGain(),
          l = c.createBiquadFilter();
        o.type = typ;
        o.frequency.value = f;
        l.type = 'lowpass';
        l.frequency.value = lp;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(v, t + atk);
        g.gain.exponentialRampToValueAtTime(0.0008, t + d);
        o.connect(l).connect(g).connect(out);
        o.start(t);
        o.stop(t + d + 0.02);
      },
      B = 0.56;
    n(hz(36 + (ak[bt % 4] % 12)), nT, 0.5, 0.2, 'triangle', 420);
    const sz = (t, d, v) => {
      const k = (c.sampleRate * d) | 0,
        b = c.createBuffer(1, k, c.sampleRate),
        D = b.getChannelData(0);
      for (let i = 0; i < k; i++) D[i] = (R() * 2 - 1) * (1 - i / k) ** 2;
      const u = c.createBufferSource(),
        h = c.createBiquadFilter(),
        g = c.createGain();
      h.type = 'highpass';
      h.frequency.value = 5200;
      g.gain.value = v;
      u.buffer = b;
      u.connect(h).connect(g).connect(out);
      u.start(t);
    };
    sz(nT, 0.18, 0.035);
    if (bt % 2) sz(nT + B * 0.66, 0.07, 0.03);
    if (bt % 4 === 1 || R() < 0.18) for (const a of ak.slice(1)) n(hz(60 + a), nT + (R() < 0.4 ? B * 0.66 : 0), 0.7, 0.035, 'triangle', 1800);
    if ((bt >> 3) % 2 === 0 && R() < 0.62)
      n(hz(67 + pickR([0, 3, 5, 7, 10, 12])), nT + (R() < 0.3 ? B * 0.66 : 0), 0.3 + R() * 0.8, 0.05, 'sawtooth', 950 + R() * 500, 0.06);
    nT += B;
    bt++;
  }
}
export function setupKlub() {
  const b = lokal(600, 70, 'KASKADA', { neon: 1, c: '#ff6a9a', w: 4 }),
    D = b.door;
  G.klubD = D;
  G.spots.push({
    x: D.x,
    z: D.z,
    r: 2.4,
    pri: -0.8,
    icon: 'K',
    name: 'Klub nocny Kaskada',
    ic: '#ff8ab0',
    label: () => (inH(20, 4) ? 'Wejdź: Klub Kaskada' : 'Klub Kaskada (od 20:00)'),
    fn: bramka
  });
  let w = 0;
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    const j = jestem('klub');
    if (!j) {
      if (w) {
        w = 0;
        przycisz(0);
      }
      return;
    }
    if (!w) {
      w = 1;
      przycisz(1);
      nT = 0;
      if (!s().fl.klubW) {
        s().fl.klubW = 1;
        toast('Kelner wie, kto na co mięknie. Pan w szarym płaszczu liczy twoje potknięcia', 6500);
      }
    }
    if (!G.bot) takt();
    for (const [i, q] of TAN.entries()) {
      const a = G.actors.find(z => z.name === q);
      if (!a) continue;
      const p = i >> 1,
        t = G.time * 0.5 + p * 2.6,
        cx = winy.x + (p ? 9.1 : 6.3) + Math.cos(t * 0.5) * 0.55,
        cz = winy.z + 5.3 + Math.sin(t * 0.7) * 0.7,
        u = t * 0.9 + (i % 2) * PI;
      a.x = cx + Math.sin(u) * 0.27;
      a.z = cz + Math.cos(u) * 0.27;
      a.yaw = u + PI;
      a.v = 0.55;
      a.script = q => {
        q.v = 0.55;
      };
    }
    if (!inH(20, 4) && !ui.open) {
      toast('Ostatni walc. Klub zamykają');
      leave();
    }
  };
}
