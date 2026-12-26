// Żywsze miasto: poziom trudności, samouczek, gazeta następnego dnia, pory roku ze śniegiem i śladami, radio w aucie.
import { kawa } from './kawa.js';
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { $, ui, ask, toast, modal } from './ui.js';
import * as Snd from './audio.js';
import { mow } from './glosy.js';
import { inH } from './city.js';
import { Z, osoba } from './zycie.js';
const { G, pickR, clamp, dist, cash, rnd } = C,
  { S } = Snd,
  s = () => C.s;

/* ---------- trudność: 0 spacer, 1 normalny, 2 nie wybacza ---------- */
export const TRUD = [
  ['Spacer po Wołowie', 'mniej bólu, więcej czasu, milicja szybko się nudzi'],
  ['Normalny', 'tak, jak to wymyślono'],
  ['Wołów nie wybacza', 'mocniejsze ciosy, krótszy czas, uparta milicja']
];
const KB = 'wolow-trudnosc';
const tr = () => s().trud ?? 1;
G.trud = k => ({ bol: [0.5, 1, 1.45], czas: [1.6, 1, 0.85], slad: [-5, 0, 7], auto: [0.6, 1, 1.25], glod: [0.55, 1, 1.3], kara: [0.5, 1, 1.5] })[k][tr()];
export const ustawTrud = n => {
  s().trud = n;
  try {
    localStorage.setItem(KB, n);
  } catch {}
  C.save();
};
G.nowaGra = () => {
  s().fl.nowy = 1;
  let n = 1;
  try {
    n = +(localStorage.getItem(KB) ?? 1);
  } catch {}
  s().trud = clamp(n | 0, 0, 2);
};
export function wyborTrud() {
  const r = $('#title .row');
  if (!r || $('#trud')) return;
  let n = 1;
  try {
    n = clamp(+(localStorage.getItem(KB) ?? 1) | 0, 0, 2);
  } catch {}
  const b = document.createElement('button');
  b.id = 'trud';
  const p = () => {
    b.textContent = 'Poziom: ' + TRUD[n][0];
    b.title = TRUD[n][1];
  };
  b.onclick = () => {
    n = (n + 1) % 3;
    try {
      localStorage.setItem(KB, n);
    } catch {}
    if (G.keep || s().m || s().fl.started) ustawTrud(n);
    p();
  };
  if (s().trud !== undefined && (s().m || s().fl.started)) n = s().trud;
  p();
  r.append(b);
}

/* ---------- samouczek: podpowiada to, co właśnie się przyda, i znika po wykonaniu ---------- */
const dt_ = C.dotyk,
  KROKI = [
    [
      'Ruch',
      dt_ ? 'Połóż lewy kciuk na ekranie i przesuń go. Lekko to spacer, do końca to bieg.' : 'Kliknij w ziemię albo użyj W A S D. Shift to bieg.',
      () => ((T.x ??= [G.p.x, G.p.z]), Math.hypot(G.p.x - T.x[0], G.p.z - T.x[1]) > 4),
      () => !G.p.car
    ],
    [
      'Rozglądanie',
      dt_ ? 'Przeciągnij prawym kciukiem po ekranie, żeby obrócić kamerę.' : 'Przeciągnij myszą, żeby obrócić kamerę.',
      () => ((T.y ??= G.camYaw), Math.abs(G.camYaw - T.y) > 0.5),
      () => !G.p.car
    ],
    [
      'Ludzie i drzwi',
      dt_
        ? 'Stuknij w człowieka, auto albo drzwi, a Zenek podejdzie sam. Z bliska wystarczy Akcja.'
        : 'Kliknij człowieka, auto albo drzwi. Z bliska działa też E.',
      () => ui.open > 0 || G.p.car
    ],
    [
      'Za kierownicą',
      dt_
        ? 'Gałka do przodu to gaz, do siebie hamulec, w bok skręt. Mury są twardsze od auta.'
        : 'W i S to gaz i hamulec, A i D skręt. Mury są twardsze od auta.',
      () => (T.j = (T.j || 0) + Math.abs(G.p.car?.v || 0) * 0.3) > 60,
      () => G.p.car
    ],
    [
      'Radio',
      dt_ ? 'W aucie masz radio. Przycisk Radio w menu zmienia stację.' : 'W aucie masz radio. Klawisz N zmienia stację.',
      () => G.radioRuszone,
      () => G.p.car
    ],
    [
      'Mapa',
      dt_
        ? 'Otwórz mapę przyciskiem. Kolorowe kropki to miejsca, w których coś się dzieje.'
        : 'Otwórz mapę klawiszem M. Kolorowe kropki to miejsca, w których coś się dzieje.',
      () => /Wołów/.test($('.modal h2')?.textContent || ''),
      () => !G.p.car
    ],
    [
      'Ekwipunek',
      dt_ ? 'Zajrzyj do ekwipunku. Dwa przedmioty czasem dają trzeci.' : 'Zajrzyj do ekwipunku (I). Dwa przedmioty czasem dają trzeci.',
      () => /Ekwipunek/.test($('.modal h2')?.textContent || ''),
      () => !G.p.car
    ],
    [
      'Cień',
      dt_
        ? 'Włącz Skradaj i stań tam, gdzie ciemno. Pasek na dole pokaże, jak cię widać.'
        : 'Kucnij (Ctrl) i stań tam, gdzie ciemno. Pasek na dole pokaże, jak cię widać.',
      () => G.p.cr && G.p.vis < 0.5,
      () => !G.p.car && !G.p.indoor
    ],
    ['Jedzenie i sen', 'Pilnuj sytości i snu. Bar mleczny karmi, Halina ma kanapę, a melina będzie twoja.', () => (T.g = (T.g || 0) + 0.3) > 14],
    ['Zapis', 'Gra zapisuje się sama. W menu, w zakładce Zapis, masz trzy własne miejsca. Powodzenia, Wrona.', () => (T.h = (T.h || 0) + 0.3) > 14]
  ];
/* część kroków czeka, aż na mapie będzie co oglądać */
const OD = { Radio: 1, Mapa: 1, 'Jedzenie i sen': 1, Zapis: 1, Ekwipunek: 2, Cień: 2 },
  pas = q => (!q[3] || q[3]()) && G.etapGry() >= (OD[q[0]] || 0);
let T = {};
const tut = () => {
  const d = document.createElement('div');
  d.id = 'tut';
  d.innerHTML = '<b></b><p></p><button>Dalej</button><button>Wyłącz samouczek</button>';
  $('#ui').append(d);
  const [a, b] = d.querySelectorAll('button');
  a.onclick = () => {
    s().tut++;
    T = {};
    S.click();
  };
  b.onclick = () => {
    s().tut = 99;
    C.save();
  };
  return d;
};
export const odNowa = () => {
  s().tut = 0;
  T = {};
};
let td = null;
function samouczek() {
  if (s().tut === undefined) s().tut = s().m > 1 ? 99 : 0;
  td ||= tut();
  const i = s().tut,
    K = KROKI[i],
    ok = K && G.on && !G.cine && !G.dying && !G.areszt;
  if (!K) {
    td.className = '';
    return;
  }
  if (ok && pas(K) && K[2]()) {
    s().tut++;
    T = {};
    S.good();
    if (s().tut >= KROKI.length) {
      s().tut = 99;
      toast('Samouczek skończony. Reszty nauczy cię ulica', 5000);
    }
    C.save();
    return;
  }
  /* krok, który teraz nie pasuje, ustępuje miejsca pierwszemu pasującemu */
  if (ok && !pas(K)) {
    const j = KROKI.findIndex((q, n) => n > i && pas(q));
    if (j > 0) {
      const [x] = KROKI.splice(j, 1);
      KROKI.splice(i, 0, x);
      T = {};
      return;
    }
  }
  if (!(dt_ && innerHeight < 560)) {
    const o = $('#obj').getBoundingClientRect();
    td.style.top = Math.max(innerWidth < 700 ? 150 : 90, o.bottom + 12) + 'px';
  } else td.style.top = '';
  const vis = ok && !ui.open && pas(K);
  td.className = vis ? 'on' : '';
  if (td._ !== i + K[0]) {
    td._ = i + K[0];
    td.querySelector('b').textContent = `${K[0]} (${i + 1} z ${KROKI.length})`;
    td.querySelector('p').textContent = K[1];
  }
}

/* ---------- gazeta: dziennik zdarzeń z wczoraj, zniekształcony przez redakcję ---------- */
const gz = () => (s().gaz ||= { dz: s().day, L: {}, nr: null });
export const zdarz = (k, o = {}) => {
  const g = gz();
  (g.L[k] ||= { n: 0 }).n++;
  Object.assign(g.L[k], o);
};
G.zdarz = zdarz;
const NAG = {
    bank: ['BANK LŻEJSZY O DWANAŚCIE MILIONÓW', 'Dyrekcja zapewnia, że braki są przejściowe. Okienko wpłat czynne jak zwykle. Okienko wypłat w remoncie.'],
    pociag: [
      'WAGON POCZTOWY PRZYJECHAŁ BEZ POCZTY',
      'Kolej wyjaśnia, że pociąg był punktualny, więc nikt nie zwrócił uwagi na resztę. Listy mają dojść. Pieniądze już doszły.'
    ],
    kraksa: n => [
      n > 2 ? 'SAMOCHODY MASOWO ATAKUJĄ KAMIENICE' : 'KAMIENICA NIE USTĄPIŁA PIERWSZEŃSTWA',
      `Wczoraj doszło do ${n} ${n < 5 && n > 1 ? 'zderzeń' : n === 1 ? 'zderzenia' : 'zderzeń'} z murami. Murów na razie nie remontowano, bo nie ma cementu. Świadek, który niczego nie widział, opisał kierowcę bardzo dokładnie.`
    ],
    kolo: n => [
      'KTO KRADNIE NAM KOŁA?',
      `Zginęło kół: ${n}. Sprawca zostawia cegły równe i czyste. Spółdzielnia budowlana prosi o kontakt w sprawie zatrudnienia.`
    ],
    kolmo: ['RADIOWÓZ POZBAWIONY KOŁA', 'Komenda uspokaja: części zamienne zamówiono, będą w czwartym kwartale.'],
    bojka: n => [
      'WIECZOREK TANECZNY NA PLACU',
      `Zatańczyło co najmniej ${n + 1} osób. Orkiestry nie było. Zebrano jedenaście guzików i jeden ząb, do odbioru w redakcji.`
    ],
    gwiazdy: n => [
      'MILICJA ĆWICZYŁA NA ULICACH',
      `Ćwiczenia trwały długo i zakończyły się remisem. Obywatel w ${s().look === 'plaszcz' ? 'ciemnym płaszczu' : 'zwyczajnym ubraniu'} proszony jest o zwrot czapki.`
    ],
    zomo: ['HEŁMY NA RYNKU. PRZYJECHAŁ TEATR?', 'Mieszkańcy pytali o bilety. Odpowiedzi udzielano pałką. Repertuar na przyszły tydzień nieznany.'],
    protest: ['KOLEJKA PO SZYNKĘ POSZŁA NA SPACER', 'Kolejka ruszyła i doszła do ratusza. Jest to najszybsza kolejka w powiecie.'],
    wyscig: [
      'HAŁAS NOCNY TO NIE LOTNISKO',
      'Czytelniczka z ulicy Garwolskiej naliczyła osiem okrążeń. Zwycięzcy nie zapisała, bo „wszyscy wyglądali na przegranych”.'
    ],
    przemyt: ['ZNALEZIONO PACHNĄCĄ CIĘŻARÓWKĘ', 'Pachniała kawą, której w sklepach nie ma. Kierowca tłumaczył, że to on tak pachnie.'],
    dzielnica: ['ZMIANA OPIEKUNA DZIELNICY', 'Kupcy chwalą nową opiekę. Pytani, przed czym chroni, wskazywali na opiekuna.'],
    areszt: ['MIESZKANIEC WYPOCZYWAŁ NA KOSZT PAŃSTWA', 'Wyżywienie chwalił, materac mniej. Do książki życzeń i zażaleń go nie dopuszczono.'],
    kapitan: ['TECZKA KAPITANA ZAGINĘŁA', 'Kapitan Zaręba zaprzecza, jakoby jakakolwiek teczka istniała. Znalazcę prosi o zwrot.'],
    wlam: ['SEZON NA OTWARTE DRZWI', 'Milicja prosi, by zamykać mieszkania. Mieszkańcy odpowiadają, że zamykali.'],
    wesele: ['ŚLUB Z PRZERWĄ TECHNICZNĄ', 'Pan młody wrócił z powietrza po trzech godzinach. Orkiestra przez cały czas grała ten sam walc.'],
    wesele2: ['WESELE BEZ PANA MŁODEGO', 'Goście dotrwali do rana. Tort podzielono, prezenty wróciły do domów.'],
    kot: ['KURTYNA NAD SPRAWĄ PROTOKOŁA', 'Zaginiony kot z ratusza się odnalazł. Urząd wznowił podpisywanie.'],
    pies: ['BEZPAŃSKI PIES ZNALAZŁ PANA', 'Rzeźnik wspomina go czule, a kiełbasy wspomina dokładnie.']
  },
  ZAP = [
    ['BABCIA Z OKNA ODEBRAŁA MEDAL', 'Za dwadzieścia lat nieprzerwanej obserwacji ulicy. Dyplom wręczono przez parapet.'],
    ['BROWARNA PACHNIE JAK DAWNIEJ', 'Mieszkańcy głosowali, czy to zaleta. Frekwencja była bardzo wysoka i lekko chwiejna.'],
    ['LEON GWIAZDOWSKI ZNOWU PATRZY W GÓRĘ', 'Maturzysta zgłosił się na lotnika. Dyrekcja prosi, żeby najpierw zdał matematykę.'],
    ['DZIURA W JEZDNI OBCHODZI URODZINY', 'Ma już dziesięć lat. Delegacja złożyła kwiaty. Kwiaty wpadły.'],
    ['ZGINĄŁ PARASOL. CZARNY. MOKRY.', 'Uczciwego znalazcę prosi się o suchy.'],
    ['SPÓŁDZIELNIA WYKONAŁA PLAN W 104 PROCENTACH', 'Czego dotyczył plan, ustala komisja.']
  ],
  POR = ['Jutro deszcz. Kto ma parasol, ten ma rację.', 'Bez opadów, chyba że spadnie.', 'Możliwe przejaśnienia. Prasowalnie proszą o cierpliwość.'],
  OGL = [
    'Zamienię szafę na widok z okna.',
    'Sprzedam buty, noszone, uczciwe.',
    'Poszukuję świadka. Najlepiej takiego, który nic nie widział.',
    'Lekcje fokstrota. Własna stopa mile widziana.',
    'Kupię koło do Syreny. Mam trzy.'
  ];
export function numer() {
  const g = gz();
  if (g.nr?.dz === s().day) return g.nr;
  const L = g.L,
    A = Object.entries(NAG)
      .filter(([k]) => L[k])
      .map(([k, v]) => (typeof v === 'function' ? v(L[k].n) : v))
      .slice(0, 4),
    Q = [...ZAP].sort(() => Math.random() - 0.5);
  while (A.length < 3) A.push(Q.pop());
  g.nr = {
    dz: s().day,
    A,
    p: s().pora === 3 || zima() ? 'Śnieg. Drogowcy zaskoczeni, jak planowano.' : pickR(POR),
    o: [...OGL].sort(() => Math.random() - 0.5).slice(0, 2),
    kup: 0,
    moje: Object.keys(L).length
  };
  g.L = {};
  return g.nr;
}
function czytaj() {
  const n = numer(),
    d = new Intl.DateTimeFormat('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(1962, 7, n.dz)),
    o = modal(
      '<button class="x">Złóż gazetę</button><div class="gaz"><h2>Głos Wołowski</h2><p class="d"></p><div class="k"></div><p class="s"></p></div>',
      'gazs'
    );
  o.s.querySelector('.d').textContent = `${d}. Cena 50 groszy. Pismo niezależne od prądu`;
  const k = o.s.querySelector('.k');
  n.A.forEach(([t, x], i) => {
    const a = document.createElement('article');
    const h = document.createElement('h3'),
      p = document.createElement('p');
    h.textContent = t;
    p.textContent = x;
    if (!i) {
      a.className = 'gl';
      try {
        const D = pickR([W.places.ratusz, W.places.bank, W.places.dworzec]).door;
        const c = C.shot({ p: [D.x, D.z], e: [D.nx * 17 + D.nz * 8, 3, D.nz * 17 - D.nx * 8], l: [0, 4, 0], a: [] }, 560, 300);
        if (c) a.append(h, c, p);
        else a.append(h, p);
      } catch {
        a.append(h, p);
      }
    } else a.append(h, p);
    k.append(a);
  });
  o.s.querySelector('.s').textContent = `Pogoda: ${n.p} Ogłoszenia: ${n.o.join(' ')}`;
  /* co drugi numer ma ogłoszenie z odnośnikiem */
  if (n.dz % 2 === 0) {
    const a = kawa('wG');
    a.querySelector('span').textContent = 'Autor tej gry przyjmie kawę. Dużą. Zbożowej nie zwraca, ale wzdycha. Oferty: buycoffee.to';
    o.s.querySelector('.gaz').append(a);
  }
}
export async function kupGazete() {
  const n = numer();
  if (!n.kup) {
    if (s().money < 1) return toast('Nawet pięćdziesięciu groszy nie masz');
    cash(-1, 'gazeta');
    n.kup = 1;
    if (n.moje) {
      C.xp('gadka', 5);
      toast(n.moje > 1 ? 'Piszą o tobie. Nie wiedzą, że o tobie' : 'Jest o tobie wzmianka');
    }
  }
  czytaj();
}

/* ---------- pory roku ---------- */
export const PORY = ['wiosna', 'lato', 'jesień', 'zima'];
const zKal = () => {
  const m = new Date(1962, 7, s().day).getMonth();
  return m < 2 || m > 10 ? 3 : m < 5 ? 0 : m < 8 ? 1 : 2;
};
export const pora = () => s().pora ?? zKal();
export const zima = () => pora() === 3;
export function doPory() {
  const k = (zKal() + 1) % 4;
  let n = 0;
  while (zKal() !== k && n++ < 130) s().day++;
  s().t = 8 * 60;
  s().pora = undefined;
  return PORY[k];
}
const SL = [];
let slM = null,
  slI = 0,
  slA = null;
const M4 = new THREE.Matrix4(),
  Q4 = new THREE.Quaternion(),
  EU = new THREE.Euler(),
  V1 = new THREE.Vector3(),
  V2 = new THREE.Vector3(1, 1, 1);
function odcisk(x, z, yaw, lewy, r = 1) {
  if (!slM) {
    const g = new THREE.CircleGeometry(0.1, 7);
    g.scale(0.75, 1.7, 1);
    slM = new THREE.InstancedMesh(
      g,
      new THREE.MeshBasicMaterial({ color: '#39465a', transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
      260
    );
    slM.count = 0;
    slM.frustumCulled = false;
    slM.renderOrder = 1;
    C.scene.add(slM);
  }
  EU.set(-Math.PI / 2, 0, yaw, 'XYZ');
  Q4.setFromEuler(EU);
  const b = lewy ? 0.13 : -0.13;
  V1.set(x + Math.cos(yaw) * b, 0.03, z - Math.sin(yaw) * b);
  V2.setScalar(r);
  slM.setMatrixAt(slI, M4.compose(V1, Q4, V2));
  SL[slI] = { x, z, t: G.time };
  slI = (slI + 1) % 260;
  slM.count = Math.min(260, Math.max(slM.count, slI || 260));
  slM.instanceMatrix.needsUpdate = true;
}
/* świeży ślad w śniegu: patrol wie, dokąd iść */
G.slady = () => (zima() && !G.p.car && !G.p.indoor ? 8 : 0);
let last = null,
  stopa = 0,
  pk = -1;
function pory(dt) {
  const k = pora(),
    sn = k === 3 ? 1 : 0,
    u = W.U.uSnow;
  u.value += (sn - u.value) * Math.min(1, dt * 0.8);
  W.U.uFall.value = k;
  W.leafMat?.color.set(['#dfffc8', '#ffffff', '#ffa94a', '#c9ccd0'][k]);
  if (slM) slM.visible = sn && !G.p.indoor;
  if (pk !== k) {
    if (pk >= 0) {
      if (sn) toast('Śnieg. Bruk śliski, a za tobą zostają ślady', 5500);
      if (slM) {
        slM.count = 0;
        slI = 0;
        SL.length = 0;
      }
    }
    pk = k;
  }
  if (!sn || G.p.indoor || G.p.car) {
    last = null;
    return;
  }
  const p = G.p;
  if (!last) last = [p.x, p.z];
  if (Math.hypot(p.x - last[0], p.z - last[1]) > 0.62) {
    last = [p.x, p.z];
    odcisk(p.x, p.z, p.yaw, (stopa ^= 1));
  }
  if (G.stars && G.time - G.seen > 5)
    for (const a of G.actors)
      if (a.kind === 'mo' && a.hostile && !a.script) {
        let b = null;
        for (const q of SL) if (q && G.time - q.t < 40 && dist(q, a) < 30 && (!b || q.t > b.t)) b = q;
        if (b && (!a.slT || G.time > a.slT)) {
          a.slT = G.time + 3;
          a.path = W.gridPath(a.x, a.z, b.x, b.z);
          if (!slA || G.time > slA) {
            slA = G.time + 60;
            toast('Milicjant patrzy na śnieg i idzie po twoich śladach', 5000);
          }
        }
      }
}
/* śliska jezdnia: słabsze hamulce i późny skręt */
G.slisko = () => (W.U.uSnow.value > 0.5 ? 0.45 : 1);

/* ---------- radio w aucie ---------- */
const ST = ['Radio wyłączone', 'Nocny jazz', 'Potańcówka', 'Rozgłośnia Powiatowa', 'Kanał milicyjny'];
let stc = 1,
  rT = 14,
  rI = 0;
const SPIK = [
    'Tu Rozgłośnia Powiatowa. Za chwilę wiadomości, a jeśli ich nie będzie, to je wymyślimy.',
    'Dokładna godzina? Niech państwo spojrzą na ratusz. My też tak robimy.',
    'Komunikat dla rolników: krowa z ulicy Leśnej wróciła sama. Właściciela prosimy o naprawienie płotu.',
    'Nadajemy z trzeciego piętra. Winda nieczynna, więc państwo wybaczą zadyszkę.',
    'Słuchacz pyta, czy to prawda, że w Wołowie nic się nie dzieje. Prawda. Proszę zamknąć drzwi na dwa zamki.',
    'Pogoda na jutro: dyrektor kazał powiedzieć, że ładna.',
    'Kącik porad. Kawę zbożową można parzyć dwa razy. Prawdziwej i tak nie ma.',
    'Konkurs! Kto pierwszy zadzwoni, ten ma telefon. Gratulujemy.'
  ],
  /* żart o autorze gry: najwyżej raz na dziesięć minut */
  KAWA = [
    'Redakcja ustaliła, kto to wszystko wymyślił. Należy mu się wielka kawa. Prawdziwej w sklepach nie ma, więc należy mu się tym bardziej.',
    'List od słuchacza: „Autorowi tej gry postawiłbym kawę”. Popieramy. Dyrektor też poprosił, ale jemu odmówiono.',
    'Autor tej gry nie śpi od tygodnia. Lekarz zaleca kawę, dużą. My tylko powtarzamy, co jest na recepcie.'
  ],
  MIL = [
    'Wszystkie wozy: szukamy człowieka w kapeluszu. Powtarzam, w kapeluszu. Tak, wiem, że wszyscy.',
    'Centrala do trzynastki: skończyliście ten obiad? To jedźcie na drugi.',
    'Uwaga patrole: ktoś zdjął koło z naszego wozu. Szukać kogoś z kołem.',
    'Centrala prosi, żeby nie prosić centrali o papierosy.'
  ];
const POSC = ['Centrala do wszystkich: ucieka! Kierunek: przed nami!', 'Uwaga, podejrzany jest w samochodzie. My też. Na razie remis.'],
  EXT = [
    'Z ostatniej chwili: samochód uderzył w kamienicę. Administracja prosi, by nie robić tego przed remontem.',
    'Zima zaskoczyła drogowców. Drogowcy twierdzą, że to oni ją zaskoczyli.'
  ];
let kawT = 90,
  kawI = 0;
const stacja = n => {
  stc = n;
  Snd.A.st = G.p.car ? n : 1;
};
export function radioDalej() {
  if (!G.p.car) return toast('Radio masz tylko w aucie');
  G.radioRuszone = 1;
  stacja((stc + 1) % ST.length);
  S.tick();
  toast('♪ ' + ST[stc]);
  rT = 3;
  if (stc === 4) {
    G.reveal = Math.max(G.reveal || 0, G.time + 20);
  }
}
function radio(dt) {
  const w = !!G.p.car && !G.p.car.m.userData.otw;
  if (w !== radio.w) {
    radio.w = w;
    Snd.A.st = w ? stc : 1;
    if (w && stc) toast('♪ ' + ST[stc] + (dt_ ? '' : ' (N zmienia stację)'));
  }
  const b = $('#menu [data-k="KeyN"]');
  if (b) b.hidden = !w;
  const kl = $('#menu [data-k="KeyL"]');
  if (kl) kl.hidden = !G.p.car?.m.userData.roof;
  const kf = $('#touch [data-k="KeyF"]'),
    nt = G.p.car ? 'Klakson' : 'Cios';
  if (kf && kf.textContent !== nt) kf.textContent = nt;
  if (!w || stc < 3 || ui.open) return;
  if ((rT -= dt) > 0) return;
  rT = rnd(20, 32);
  let t;
  if (stc === 4) {
    G.reveal = Math.max(G.reveal || 0, G.time + 40);
    t = G.stars ? pickR(POSC) : MIL[rI++ % MIL.length];
  } else {
    const L = gz().L;
    if (G.time > kawT && Math.random() < 0.2) {
      kawT = G.time + 600;
      t = KAWA[kawI++ % KAWA.length];
    } else t = L.kraksa && Math.random() < 0.5 ? EXT[0] : zima() && Math.random() < 0.3 ? EXT[1] : SPIK[rI++ % SPIK.length];
  }
  toast(`♪ ${stc === 4 ? 'Centrala MO' : 'Spiker'}: „${t}”`, 7500);
  mow(stc === 4 ? 'Radio milicyjne' : 'Spiker radiowy', t, { radio: 1 }).catch(() => {});
}

export function setupSwiat() {
  G.nowyDzien = [];
  const R = W.places.ratusz.door;
  const gaz = osoba(
    'Franek z gazetami',
    { coat: '#5a4a30', hat: 'kaszkiet', long: 0, dziecko: 0, age: 0 },
    { x: R.x - 14, z: R.z - 9 },
    {
      icon: 'G',
      name: 'Franek: świeża gazeta',
      ic: '#e8e0c8',
      when: () => inH(6, 19) && !G.hold,
      fn: async a => {
        const n = numer(),
          r = await ask(
            a.name,
            n.moje
              ? 'Głos Wołowski! Sensacja na pierwszej stronie! Sprawca nieznany, ale podobno przystojny!'
              : 'Głos Wołowski! Nic się nie stało, a jest o tym na cztery strony!',
            [{ t: n.kup ? 'Przeczytaj jeszcze raz' : 'Kup gazetę, 1 zł' }, 'Nie czytam o sobie'],
            a
          );
        if (r === 0) await kupGazete();
      }
    }
  );
  C.KEYS.KeyN = radioDalej;
  const oc = G.onCrime;
  G.onCrime = (n, x, z, w) => {
    return oc?.(n, x, z, w);
  };
  const st = G.stluczka;
  G.stluczka = (c, f, k) => {
    if (c === G.p.car && f > 6.5) zdarz('kraksa');
    return st?.(c, f, k);
  };
  let w = 0,
    d0 = s().day,
    g0 = 0;
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if (G.bot) return;
    if (G.stars > g0 && G.stars > 1) zdarz(G.stars > 4 ? 'zomo' : 'gwiazdy');
    g0 = G.stars;
    pory(dt);
    radio(dt);
    if ((w += dt) < 0.3) return;
    w = 0;
    samouczek();
    if (s().day !== d0) {
      d0 = s().day;
      const moje = Object.keys(gz().L).length;
      numer();
      if (moje && s().tut === 99) toast('Nowy dzień, nowa gazeta. Franek stoi przy ratuszu', 5000);
      for (const f of G.nowyDzien)
        try {
          f();
        } catch (e) {
          console.error(e);
        }
    }
  };
}
export function ustawienia(add, show) {
  add(`Trudność: ${TRUD[tr()][0]}, ${TRUD[tr()][1]}`, () => {
    ustawTrud((tr() + 1) % 3);
    show(4);
  });
  add(`Pora roku: ${s().pora === undefined ? 'z kalendarza (' + PORY[zKal()] + ')' : PORY[s().pora]}`, () => {
    const q = s().pora;
    s().pora = q === undefined ? 0 : q < 3 ? q + 1 : undefined;
    C.save();
    show(4);
  });
  add('Samouczek od początku', () => {
    odNowa();
    toast('Samouczek wraca');
    show(4);
  });
}
/* skleja części modelu w jedną bryłę z kolorami wierzchołków: jedno rysowanie zamiast kilkudziesięciu */
export function zlep(g, mat) {
  const K = new Map();
  for (const m of [...g.children])
    if (m.isMesh) {
      const k = m.material.isMeshBasicMaterial ? m.material : mat;
      K.has(k) || K.set(k, []);
      K.get(k).push(m);
      g.remove(m);
    }
  for (const [k, L] of K) {
    const p = [],
      n = [],
      c = [];
    for (const m of L) {
      m.updateMatrix();
      const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      q.applyMatrix4(m.matrix);
      p.push(...q.attributes.position.array);
      n.push(...q.attributes.normal.array);
      const o = m.material.color;
      for (let i = 0; i < q.attributes.position.count; i++) c.push(o.r, o.g, o.b);
    }
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    b.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    if (k === mat) b.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const m = new THREE.Mesh(b, k);
    m.castShadow = k === mat;
    g.add(m);
  }
  return g;
}
