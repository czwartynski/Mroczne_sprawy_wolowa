// Własny kąt: melina z garażem i skrytką, ekipa przy stole, pies Paragraf i dalszy ciąg z Lidią.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast } from './ui.js';
import { S } from './audio.js';
import { PL, ITEMS, inH, roadNear, HALINA } from './city.js';
import { takt } from './gry.js';
import { at } from './ulica.js';
import { lokal, town, Z, minie, raz } from './zycie.js';
import { LID } from './watki.js';
import { O as LUD } from './story.js';
import { doPory, zdarz, zlep } from './swiat.js';
const { G, pickR, clamp, dist, lvl, xp, cash, has, give, rnd } = C,
  s = () => C.s,
  X = 1350,
  ZZ = 430,
  w_ = () => (s().watki ||= {});
const los = v => Math.random() < clamp(v, 0.05, 0.95),
  pc = v => Math.round(clamp(v, 0.05, 0.95) * 100) + '%',
  CEN = 700;
/* wołane przed pokojami, żeby drzwi meliny były znane */
export function wybierzMeline() {
  PL.melina = lokal(536, -47, 'SKUP BUTELEK (NIECZYNNY)', { bg: '#2a2420', w: 4.4 });
}

/* ---------- skrytka ---------- */
const zlicz = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
async function skrytka() {
  const m = s().mel,
    S_ = (m.sk ||= { kasa: 0, inv: {} }),
    kw = [100, 500].filter(q => s().money >= q),
    L = [
      ...kw.map(q => ({
        t: `Schowaj ${q} zł`,
        f: () => {
          cash(-q);
          S_.kasa += q;
        }
      })),
      {
        t: `Schowaj całą gotówkę (${Math.floor(s().money)} zł)`,
        off: s().money < 1,
        f: () => {
          S_.kasa += Math.floor(s().money);
          cash(-Math.floor(s().money));
        }
      },
      {
        t: `Wyjmij wszystko (${Math.floor(S_.kasa)} zł)`,
        off: S_.kasa < 1,
        f: () => {
          cash(Math.floor(S_.kasa), 'ze skrytki');
          S_.kasa = 0;
        }
      },
      {
        t: `Schowaj rzeczy trefne (${TREF.filter(k => s().inv[k]).length})`,
        off: !TREF.some(k => s().inv[k]),
        s: 'wytrychy, łupy, broń, cudze koła',
        f: () => {
          for (const k of TREF)
            if (s().inv[k]) {
              S_.inv[k] = (S_.inv[k] || 0) + s().inv[k];
              give(k, -s().inv[k]);
            }
        }
      },
      {
        t: `Wyjmij rzeczy (${zlicz(S_.inv)})`,
        off: !zlicz(S_.inv),
        f: () => {
          for (const k in S_.inv) if (S_.inv[k]) give(k, S_.inv[k]);
          S_.inv = {};
        }
      },
      'Zamknij i zasłoń kocem'
    ];
  const r = await ask(
    'Sejf po spółdzielni',
    `W środku ${Math.floor(S_.kasa).toLocaleString('pl-PL')} zł. ${zlicz(S_.inv) ? 'I rzeczy, o które lepiej nie pytać.' : 'I miejsce na więcej.'} Milicja tu nie zagląda, bo sejf ma napis „makulatura”.`,
    L
  );
  L[r].f?.();
  C.save();
  if (L[r].f) S.click();
}
const TREF = [
  'wytrych',
  'pistolet',
  'tt',
  'obrzyn',
  'srut',
  'kastet',
  'lom',
  'lupy',
  'kluczkol',
  'kolomo',
  'szydlo',
  'pilnik',
  'chusta',
  'blankiet',
  'przepustka'
];

/* ---------- urządzanie ---------- */
const MEB = {
  lozko: ['Łóżko', 120, 'sprężyny śpiewają, ale czysto', 'spanie w każdej chwili'],
  stol: ['Stół i krzesła dla ekipy', 100, 'okrągły, żeby nikt nie był szefem', 'ekipa zaczyna tu siedzieć'],
  warsztat: ['Warsztat', 260, 'imadło, lampa i wszystkie klucze prócz właściwego', 'przeróbki aut i składaki'],
  skrytka: ['Sejf po spółdzielni', 180, 'waży tyle, co wyrzuty sumienia', 'gotówka i trefne rzeczy bezpieczne']
};
async function urzadz(k) {
  const [n, c, o, p] = MEB[k];
  if (
    (await ask('Wrona', `Same graty. A mogłoby tu stać coś ludzkiego. ${n}: ${o}.`, [{ t: `Kup: ${n}, ${c} zł`, off: s().money < c, s: p }, 'Później'])) === 0
  ) {
    cash(-c, n.toLowerCase());
    await C.fade(() => {
      s().mel[k] = 1;
      G.rooms.odswiez();
      s().t += 40;
    });
    S.thud();
    C.save();
    toast(k === 'stol' && Object.keys(s().crew).length ? 'Ekipa pojawiła się przy stole, zanim wyschła politura' : `${n}: jest. Od razu mniej echa`);
  }
}
async function lozko() {
  const k = s().m >= 16,
    r = await ask('Własne łóżko', s().fl.lidka ? 'Dwie poduszki. Jedna pachnie bankiem i lawendą.' : 'Koc drapie, sufit cieknie, ale nikt nie pyta o czynsz.', [
      'Prześpij się do wieczora',
      'Prześpij się do rana',
      { t: 'Zdrzemnij się dwie godziny' },
      { t: 'Przeczekaj do następnej pory roku', off: !k, s: k ? '' : 'dopiero po finale historii' },
      'Jeszcze nie'
    ]);
  if (r < 2)
    await C.fade(() => {
      const h = r ? 7 : 21;
      if (s().t > h * 60) s().day++;
      s().t = h * 60;
      G.p.hp = 100;
      C.setStars(0);
      G.wyspany?.();
      C.save();
    });
  if (r === 2) {
    await minie(120);
    Z().sen = Math.min(100, Z().sen + 30);
  }
  if (r === 3) {
    let q;
    await C.fade(() => {
      q = doPory();
      G.p.hp = 100;
      C.setStars(0);
      G.wyspany?.();
      G.najedzony?.(100);
      C.save();
    });
    toast(`Kartki z kalendarza poszły na podpałkę. Za oknem ${q}`, 5000);
  }
}
/* ---------- ekipa przy stole ---------- */
const ROZ = [
  [
    'Benek',
    'Mówię wam, Syrena to dobre auto. Sama się zatrzymuje, zanim człowiek zdąży zrobić głupstwo.',
    'benek',
    ['Dolej mu i przytaknij', 'Powiedz, że wolisz Warszawę']
  ],
  ['Lampa', 'W tym radiu jest osiem lamp. Pięć krajowych, trzy działają.', 'lampa', ['Wykręć tę ósmą', 'Pozdrów ją serdecznie']],
  [
    'Lewar',
    'Najgorszy sejf, jaki robiłem, stał u teściowej. Pusty. Tylko karteczka: „wiedziałam”.',
    'lewar',
    ['Zapytaj, co było dalej', 'Zapytaj, czemu tam wróciłeś']
  ],
  [
    'Stach',
    'W celi wszystko było moje: ściana, prycza, środa. Na wolności nie wiem, co jest czyje.',
    'stach',
    ['Daj mu klucz do meliny', 'Powiedz, że środa dalej jest jego']
  ],
  [
    'Benek',
    'Jak już będziemy bogaci, kupię sobie drugie buty. Takie z czubkiem, włoskie. I ani razu nie stanę po nie w kolejce.',
    'benek',
    ['Zanotuj to jako cel', 'Dorzuć skarpety']
  ],
  [
    'Lampa',
    'Zepsułem dziś zegar na ratuszu. Teraz dwa razy na dobę mówi prawdę. Przedtem nigdy.',
    'lampa',
    ['Wznieś toast za zegar', 'Zapytaj, która jest naprawdę']
  ],
  [
    'Lewar',
    'Ktoś zjadł moją kiełbasę. Stałem po nią dwie godziny. Nie oskarżam, tylko pytam, kto dziś nie jest głodny.',
    'lewar',
    ['Weź winę na siebie', 'Zarządź śledztwo']
  ]
];
async function stol() {
  const mam = ROZ.filter(q => s().crew[q[2]] !== undefined);
  if (!mam.length)
    return void (await ask('Wrona', 'Cztery krzesła i ja. Najlepiej gra się w karty z kimś, kto też oszukuje. Trzeba zebrać ekipę.', ['Posiedź chwilę']));
  const r = await ask('Ekipa', 'Dym, trzy szklanki na czterech i mapa miasta z kółkiem po śledziach.', [
    { t: 'Posłuchaj, co mówią', s: 'nastrój i doświadczenie' },
    { t: 'Postaw kolację, 40 zł', off: s().money < 40, s: 'cała ekipa się uczy' },
    { t: 'Zagrajcie w wojnę o zapałki', s: 'godzina dobrej zabawy' },
    'Wstań od stołu'
  ]);
  if (r === 0) {
    const q = mam[(s().day + (Z().roz = (Z().roz || 0) + 1)) % mam.length],
      n = raz('gadstol', 3);
    const a = await ask(q[0], q[1], q[3], { o: LUD[q[2]] });
    await ask(
      q[0],
      a
        ? 'Widzisz, i dlatego to ty jesteś od myślenia, a my od pamiętania, żeby ci tego nie mówić.'
        : 'O, to rozumiem. Człowiek od razu mówi ciszej i mądrzej.',
      ['Wasze zdrowie'],
      { o: LUD[q[2]] }
    );
    if (n) {
      s().crew[q[2]] += 10;
      xp('gadka', 5);
      toast(`${q[0]} pracuje chętniej`);
    }
  }
  if (r === 1) {
    if (!raz('kolacja')) return toast('Drugiej kolacji żołądki nie przyjmą');
    cash(-40, 'kolacja');
    for (const k in s().crew) s().crew[k] += 18;
    G.najedzony?.(50);
    await minie(60);
    toast('Cicho było przez cztery minuty. U nich to znaczy „smakowało”');
  }
  if (r === 2) {
    const g = await takt('Wojna na zapałki', 'Rzuć kartę, gdy znacznik jest w jasnym polu.', 7, 0.14, 1.7, ['zapalki']);
    await minie(60);
    xp('gadka', 6);
    toast(g.ok ? 'Masz wszystkie zapałki. Ekipa nie ma czym zapalić i patrzy z szacunkiem' : 'Przegrałeś zapałki. Zmywasz do niedzieli');
  }
}
/* kto dziś siedzi w melinie */
const MIEJ = [
  [3.75, 4, Math.PI / 2],
  [6.25, 4, -Math.PI / 2],
  [5, 2.85, 0],
  [5, 5.15, Math.PI]
];
G.wMelinie = () => {
  const m = s().mel,
    L = [];
  if (!m) return L;
  if (m.stol)
    Object.keys(s().crew)
      .filter(k => LUD[k])
      .slice(0, 4)
      .forEach((k, i) => {
        if ((s().day * 3 + i * 5 + ((s().t / 360) | 0)) % 4 === 0) return;
        const [x, z, y] = MIEJ[i];
        L.push([LUD[k], x, z, k[0].toUpperCase() + k.slice(1), { yaw: y, sit: 1, ghost: 1, fn: () => stol().catch(() => {}), lab: 'Usiądź z ekipą' }]);
      });
  if (s().fl.lidka) L.push([LID, 2.9, 1.9, 'Lidia', { yaw: 0.7, ghost: 1, fix: 1, lab: 'Pogadaj: Lidia', fn: a => dom(a).catch(() => {}) }]);
  return L;
};

/* ---------- garaż ---------- */
const NAZ = {
    ciezarowka: 'Star',
    straz: 'Wóz strażacki',
    motor: 'Junak',
    ciagnik: 'Ursus',
    syrena: 'Syrena',
    warszawa: 'Warszawa',
    taxi: 'Taksówka',
    nysa: 'Nysa',
    mo: 'Radiowóz',
    sanit: 'Karetka'
  },
  gar = () => (s().mel.auta ||= []),
  opis = a =>
    `${a.skl ? 'Składak' : NAZ[a.type] || 'Auto'}, stan ${Math.max(0, a.hp) | 0}%, bak ${a.pal | 0}%${a.tun ? `, silnik +${a.tun}` : ''}${a.sch ? ', schowek' : ''}${a.kola ? `, bez kół: ${a.kola}` : ''}`;
async function garaz(c) {
  if (c) {
    if (c.keep && !c.mel) return toast('To auto jest potrzebne gdzie indziej');
    if (c.m.userData.bez || c.m.userData.L > 3)
      return toast(
        c.type === 'furmanka'
          ? 'Baśka do garażu nie wejdzie. W ciemne nie wchodzi od wojny'
          : c.type === 'rower'
            ? 'Rower oprzyj o ścianę. Garaż jest dla silników'
            : 'Brama ma dwa i pół metra. Ambicje masz większe'
      );
    if (gar().length >= 4) return toast('Cztery auta to już flota. Miejsca brak');
    const a = {
      type: c.type,
      color: c.color || c.m.userData.color,
      hp: Math.max(5, c.hp),
      pal: c.pal ?? 50,
      kola: c.kola || 0,
      flak: c.flak || 0,
      tun: c.tun || 0,
      sch: c.sch || 0,
      skl: c.skl || 0,
      tab: c.tab || 0,
      usz: c.usz || null
    };
    await C.fade(() => {
      C.exitCar(1);
      c.kill();
      gar().push(a);
      C.setStars(Math.max(0, G.stars - 1));
    });
    C.save();
    return toast(`W garażu: ${opis(a)}`);
  }
  if (!gar().length) return toast('Garaż pusty. Podjedź jakimś autem, najlepiej czyimś');
  const r = await ask('Garaż', 'Brama skrzypi tak, że sąsiad z naprzeciwka zna twój rozkład dnia.', [
    ...gar().map(a => ({ t: 'Wyprowadź: ' + opis(a), off: a.kola > 0, s: a.kola ? 'najpierw koła' : '' })),
    'Zostaw'
  ]);
  if (r >= gar().length) return;
  const a = gar().splice(r, 1)[0],
    [p, y] = roadNear(PL.melina.door.x, PL.melina.door.z);
  const c2 = new C.Car(a.type, p[0], p[1], y, { ...a, kola: 0, owned: 1, parked: 1, mel: 1, color: a.color });
  C.enterCar(c2);
  C.save();
}
const wybAuto = async (t, f) => {
  const L = gar();
  if (!L.length) return (toast('W garażu nic nie stoi'), null);
  const r = L.length === 1 ? 0 : await ask('Warsztat', t, [...L.map(a => ({ t: opis(a), off: f && !f(a) })), 'Żadne']);
  return L[r] || null;
};
async function warsztat() {
  const sk = s().mel.sk.inv,
    o = s().inv.opona || 0,
    m = (s().inv.kolomo || 0) + (sk.kolomo || 0),
    nk = o + m,
    zd = n => {
      const a = Math.min(n, o);
      if (a) give('opona', -a);
      for (n -= a; n > 0; n--) sk.kolomo ? sk.kolomo-- : give('kolomo', -1);
    };
  const r = await ask('Warsztat', `Kół w zapasie: ${nk}${m ? `, w tym ${m} z radiowozu` : ''}. Imadło trzyma, lampa mruga, ty myślisz.`, [
    { t: 'Złóż składaka: 4 koła i 220 zł na resztę', off: nk < 4 || s().money < 220 || gar().length >= 4, s: 'auto, którego nie ma w żadnym rejestrze' },
    { t: 'Podkręć silnik, 140 zł', off: s().money < 140 || !gar().length, s: 'do trzech razy' },
    { t: 'Zrób schowek pod siedzeniem, 110 zł', off: s().money < 110 || !gar().length, s: 'przyda się przy blokadach' },
    { t: 'Napraw i załóż brakujące koła, 60 zł', off: s().money < 60 || !gar().length },
    { t: 'Przybij lewe tablice, 70 zł', off: s().money < 70 || !gar().length, s: 'Zaręba traci trop' },
    'Odłóż klucze'
  ]);
  if (r === 5) return;
  if (r === 0) {
    const g = await takt('Składanie składaka', 'Dokręć, gdy znacznik jest w jasnym polu. Części pochodzą z sześciu aut i jednej pralki.', 10, 0.14, 1.7, [
      'kolo',
      { typ: 'syrena', kolor: '#7a2a1a' }
    ]);
    await minie(150);
    if (!g.ok) {
      cash(-60, 'śruby');
      return toast('Zostało jedenaście śrub i żadnego auta');
    }
    zd(4);
    cash(-220, 'części');
    gar().push({ type: 'syrena', color: pickR(['#7a2a1a', '#2a5a4a', '#c08a2a']), hp: 85, pal: 40, tun: 1, skl: 1, sch: 0, kola: 0 });
    xp('wlam', 40);
    G.rooms.odswiez();
    toast('Składak żyje. Drzwi od Syreny, serce od pralki', 5000);
    return C.save();
  }
  const a = await wybAuto('Które bierzesz na kanał?', r === 1 ? a => (a.tun || 0) < 3 : r === 2 ? a => !a.sch : null);
  if (!a) return;
  if (r === 1) {
    if (a.tun >= 3) return toast('Mocniej się nie da. Maska już prosi o litość');
    const g = await takt('Gaźnik', 'Przekręć śrubę, gdy znacznik jest w jasnym polu.', 8, 0.13, 1.9, ['gaznik']);
    await minie(90);
    cash(-140, 'części');
    if (g.ok) {
      a.tun = (a.tun || 0) + 1;
      xp('jazda', 20);
      toast(`Silnik +${a.tun}. Mruczy jak zagraniczny`);
    } else toast('Gaźnik kichnął i zgasł. Pieniądze też');
  }
  if (r === 2) {
    if (a.sch) return toast('Schowek już jest. Tak dobry, że zapomniałeś');
    await minie(70);
    cash(-110, 'schowek');
    a.sch = 1;
    xp('wlam', 15);
    toast('Pod siedzeniem zmieści się skrzynka. Albo niewysoki wspólnik');
  }
  if (r === 3) {
    if (nk < (a.kola || 0)) return toast(`Brakuje kół: ${a.kola - nk}`);
    zd(a.kola || 0);
    cash(-60, 'blacha');
    await minie(80);
    Object.assign(a, { kola: 0, flak: 0, hp: 100, usz: null });
    toast('Jak nowe. Czyli jak dziesięcioletnie');
  }
  if (r === 4) {
    a.tab = (a.tab || 0) + 1;
    cash(-70, 'tablice');
    await minie(20);
    toast('Nowe tablice. Numer podobno należy do kombajnu');
  }
  G.rooms.odswiez();
  C.save();
}
/* ostatnie auto stoi w środku */
let wys = null,
  wysK = '';
function wystawa() {
  const w = G.p.indoor && s().mel && Math.abs(G.p.z - ZZ - 4) < 9 && G.p.x < X + 16,
    a = w && gar().at(-1),
    k = a ? JSON.stringify([a.type, a.color, a.kola]) : '';
  if (k === wysK) return;
  wysK = k;
  if (wys) {
    C.scene.remove(wys);
    wys = null;
  }
  if (!a) return;
  wys = G.nowyM(a.type, a.color);
  wys.position.set(X + 11.4, 0, ZZ + 4.5);
  wys.rotation.y = Math.PI;
  const u = wys.userData;
  if (u.beam) u.beam.visible = false;
  for (let i = 0; i < (a.kola || 0); i++) u.wheels[i]?.scale.setScalar(0.001);
  C.scene.add(wys);
}

/* ---------- pies ---------- */
const pm = c => new THREE.MeshStandardMaterial({ color: c });
function model() {
  const g = new THREE.Group(),
    a = pm('#6a4a2c'),
    b = pm('#2e2119'),
    j = pm('#b79a72'),
    dod = (geo, m, x, y, z, p = g, rx = 0, rz = 0) => {
      const q = new THREE.Mesh(geo, m);
      q.position.set(x, y, z);
      q.rotation.set(rx, 0, rz);
      q.castShadow = true;
      p.add(q);
      return q;
    };
  dod(new THREE.CapsuleGeometry(0.12, 0.34, 5, 12), a, 0, 0.4, 0, g, Math.PI / 2);
  dod(new THREE.SphereGeometry(0.128, 12, 10), j, 0, 0.36, 0.16);
  dod(new THREE.CapsuleGeometry(0.075, 0.12, 4, 10), a, 0, 0.5, 0.25, g, 0.7);
  const h = new THREE.Group();
  h.position.set(0, 0.6, 0.33);
  g.add(h);
  dod(new THREE.SphereGeometry(0.1, 14, 12), a, 0, 0, 0, h);
  dod(new THREE.CapsuleGeometry(0.045, 0.09, 4, 10), j, 0, -0.025, 0.11, h, Math.PI / 2);
  dod(new THREE.SphereGeometry(0.022, 8, 6), b, 0, 0, 0.19, h);
  for (const e of [-1, 1]) {
    dod(new THREE.ConeGeometry(0.04, 0.11, 6), b, e * 0.065, 0.09, -0.015, h, -0.15, e * -0.45);
    dod(new THREE.SphereGeometry(0.013, 8, 6), b, e * 0.042, 0.03, 0.088, h);
  }
  const N = [];
  for (const [x, z] of [
    [-0.07, 0.17],
    [0.07, 0.17],
    [-0.07, -0.17],
    [0.07, -0.17]
  ]) {
    const n = new THREE.Group();
    n.position.set(x, 0.34, z);
    g.add(n);
    dod(new THREE.CapsuleGeometry(0.03, 0.25, 3, 8), a, 0, -0.16, 0, n);
    dod(new THREE.SphereGeometry(0.036, 8, 6), j, 0, -0.31, 0.015, n);
    N.push(n);
  }
  const o = new THREE.Group();
  o.position.set(0, 0.46, -0.27);
  g.add(o);
  dod(new THREE.CapsuleGeometry(0.024, 0.2, 3, 8), b, 0, 0.1, -0.05, o, -0.5);
  g.userData = { h, N, o };
  const VM = W.lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { key: 'pies' });
  [g, h, o, ...N].forEach(q => zlep(q, VM));
  return g;
}
const PI_ = () => (s().pies ||= { m: 0 });
let P = null;
const hau = () => {
    S.hau?.();
  },
  start = () => at(PL.targ, 9, 6);
function pies(dt) {
  if (G.bot) return;
  const q = PI_(),
    p = G.p;
  if (!P) {
    P = { m: model(), x: 0, z: 0, yaw: 0, v: 0, path: [], t: 0, cd: 8, f: 0 };
    C.scene.add(P.m);
    Object.assign(P, q.m ? { x: p.x, z: p.z } : start());
  }
  const m = P.m,
    u = m.userData;
  if (q.m && !q.st && p.car) {
    m.visible = false;
    P.x = p.x;
    P.z = p.z;
    P.path = [];
    ostrzez(dt);
    return;
  }
  m.visible = !G.areszt && dist(P, p) < 90;
  let cel = null,
    sp = 0;
  if (P.akcja) {
    cel = P.akcja;
    sp = 6.2;
  } else if (q.m && !q.st) {
    const d = dist(P, p);
    if (d > 34 || p.indoor !== P.ind) {
      P.ind = p.indoor;
      [P.x, P.z] = W.nearFree(p.x - Math.sin(p.yaw) * 1.4, p.z - Math.cos(p.yaw) * 1.4, 0.3);
      P.path = [];
    }
    if (d > 2.1) {
      cel = p;
      sp = d > 7 ? 6.4 : Math.max(2, p.v + 0.5);
    }
  }
  if (cel) {
    let t = cel;
    if (!W.los(P.x, P.z, cel.x, cel.z, 0.3) || P.path.length) {
      if ((P.t -= dt) < 0) {
        P.t = 0.7;
        P.path = W.los(P.x, P.z, cel.x, cel.z, 0.3) ? [] : W.gridPath(P.x, P.z, cel.x, cel.z);
      }
      if (P.path.length) {
        t = { x: P.path[0][0], z: P.path[0][1] };
        if (dist(t, P) < 0.5) P.path.shift();
      }
    }
    const dx = t.x - P.x,
      dz = t.z - P.z,
      l = Math.hypot(dx, dz) || 1,
      k = Math.min(sp * dt, l),
      nx = P.x + (dx / l) * k,
      nz = P.z + (dz / l) * k;
    if (W.free(nx, nz, 0.2)) {
      P.x = nx;
      P.z = nz;
    } else if (W.free(nx, P.z, 0.2)) P.x = nx;
    else if (W.free(P.x, nz, 0.2)) P.z = nz;
    P.v += (sp - P.v) * 0.2;
    const y = Math.atan2(dx, dz);
    P.yaw += Math.atan2(Math.sin(y - P.yaw), Math.cos(y - P.yaw)) * Math.min(1, dt * 9);
    if (P.akcja && dist(P, P.akcja) < 1.2) {
      const f = P.akcja.f;
      P.akcja = null;
      f();
    }
    if (P.akcja && (P.akcja.t -= dt) < 0) {
      const f = P.akcja.f;
      P.akcja = null;
      f();
    }
  } else {
    P.v *= 0.8;
    const y = Math.atan2(p.x - P.x, p.z - P.z);
    if (dist(P, p) < 6) P.yaw += Math.atan2(Math.sin(y - P.yaw), Math.cos(y - P.yaw)) * Math.min(1, dt * 3);
  }
  P.f += P.v * dt * 7;
  const am = Math.min(0.75, P.v * 0.16);
  u.N.forEach((n, i) => (n.rotation.x = Math.sin(P.f + (i === 0 || i === 3 ? 0 : Math.PI)) * am));
  u.o.rotation.z = Math.sin(G.time * (q.m ? 13 : 4)) * 0.5;
  u.h.rotation.x = q.m && P.v < 0.3 ? Math.sin(G.time * 1.3) * 0.12 : -0.1;
  m.position.set(P.x, Math.abs(Math.sin(P.f)) * 0.025 * am, P.z);
  m.rotation.y = P.yaw;
  ps.x = P.x;
  ps.z = P.z;
  if (q.m) ostrzez(dt);
}
/* węszy patrol, którego jeszcze nie widać */
function ostrzez(dt) {
  if ((P.cd -= dt) > 0 || G.stars || G.p.indoor || PI_().st) return;
  const a =
    G.actors.find(a => a.kind === 'mo' && !a.down && !a.friend && dist(a, G.p) < 38) ||
    G.cars.find(c => c.ai === 'patrol' && c.type === 'mo' && dist(c, G.p) < 45);
  if (!a) return void (P.cd = 1);
  P.cd = 45;
  hau();
  G.reveal = Math.max(G.reveal || 0, G.time + 12);
  toast(
    pickR(['Paragraf warczy. Gdzieś blisko jest mundur', 'Paragraf szczeka cicho i w stronę patrolu. Fachowiec', 'Pies stanął i patrzy za róg. Idzie milicja'])
  );
}
const ps = {
  x: 0,
  z: 0,
  r: 2.2,
  pri: -0.6,
  name: 'Bezpański pies',
  icon: null,
  label: () => (PI_().m ? 'Paragraf' : 'Bezpański pies'),
  when: () => !G.bot && !G.p.car && !P?.akcja && !(G.job && !PI_().m),
  fn: () => zPsem().catch(() => {})
};
async function zPsem() {
  const q = PI_(),
    k = has('kielbasa');
  if (!q.m) {
    const r = await ask('Bezpański pies', 'Uszy każde z innego psa, spojrzenie oskarżyciela. Siedzi obok kiełbas i udaje klienta.', [
      { t: 'Podziel się kiełbasą', off: !k, s: k ? '' : 'potrzebna kiełbasa' },
      { t: 'Podziel się chlebem', off: !has('chleb'), s: pc(0.5) },
      'Tylko podrap za uchem',
      'Idź dalej'
    ]);
    if (r === 3) return;
    if (r === 2) {
      hau();
      return toast('Podniósł łapę, jakby składał zeznania. Woli coś z mięsem');
    }
    give(r ? 'chleb' : 'kielbasa', -1);
    if (r && !los(0.5)) return toast('Zjadł, podziękował i został na stanowisku. Jutro też jest dzień');
    q.m = 1;
    q.st = 0;
    hau();
    zdarz('pies');
    town(2);
    xp('gadka', 10);
    await ask('Wrona', 'Będziesz Paragraf. Bo zawsze się ktoś na ciebie powoła.', ['Chodź, Paragraf']);
    toast('Paragraf ostrzega przed patrolami i zna się na wędlinach', 5000);
    return C.save();
  }
  const t = dist(G.p, PL.targ) < 45 && inH(6, 20),
    r = await ask(
      'Paragraf',
      q.st ? 'Siedzi tam, gdzie kazałeś. Z miną, że to był jego pomysł.' : 'Ogon chodzi jak metronom. Nos ma lepszy niż cała komenda.',
      [
        'Podrap za uchem',
        { t: 'Daj mu kiełbasę', off: !k, s: k ? 'dłużej węszy' : 'nie masz' },
        { t: '„Paragraf, przynieś!”', off: !t, s: t ? 'kradzież kiełbasy ze straganu, ' + pc(0.6 + (q.n || 0) * 0.06) : 'tylko przy targowisku, za dnia' },
        q.st ? 'Chodź ze mną' : 'Zostań tutaj',
        'Nic, tylko patrzę'
      ]
    );
  if (r === 0) {
    hau();
    if (raz('drap')) {
      Z().sen = Math.min(100, Z().sen + 6);
      toast('Świat przez chwilę jest w porządku');
    }
  }
  if (r === 1) {
    give('kielbasa', -1);
    q.n = Math.min(5, (q.n || 0) + 1);
    P.cd = 0;
    G.reveal = Math.max(G.reveal || 0, G.time + 60);
    toast('Zjadł i wskazał nosem wszystkie patrole w okolicy');
  }
  if (r === 3) {
    q.st = q.st ? 0 : 1;
    if (!q.st) P.path = [];
  }
  if (r === 2) {
    if (!raz('kradpies', 3)) return toast('Rzeźnik schował towar i postawił krzesło. Jutro');
    const c = { x: PL.targ.x + 3, z: PL.targ.z + 2, t: 14 };
    P.akcja = {
      ...c,
      f: () => {
        const ok = los(0.6 + (q.n || 0) * 0.06);
        if (ok) {
          P.akcja = {
            get x() {
              return G.p.x;
            },
            get z() {
              return G.p.z;
            },
            t: 14,
            f: () => {
              give('kielbasa', 2);
              xp('skr', 8);
              toast('Paragraf przynosi pęto kiełbasy. Zwyczajna, pierwszy gatunek');
              hau();
            }
          };
          G.halas?.(c.x, c.z, 16, 'krzyk');
        } else {
          hau();
          s().town -= 1;
          toast('Rzeźnik był szybszy. Paragraf wraca z godnością i bez kiełbasy');
        }
      }
    };
    hau();
  }
}

/* ---------- Lidia, dalszy ciąg ---------- */
const lc = () => w_().lid2 || 0,
  ln = () => {
    w_().lid2 = lc() + 1;
    w_().lid2_d = s().day;
    C.save();
  },
  gd = b => b + lvl('gadka') * 0.08;
G.lidiaDalej = async a => {
  if (!s().fl.lidia || w_().lkon) return 0;
  if (w_().lid2_d === s().day || w_().lidia_d === s().day) return 0;
  const e = lc();
  if (e === 0) {
    if (s().fl.lidia === 'klucz') {
      const r = await ask(
        a.name,
        'Znalazłam w torebce wiór mydła w kształcie mojego klucza. Mam pytać czy pan sam?',
        [
          { t: 'Powiedz prawdę i przeproś', s: pc(gd(0.45)) },
          { t: 'Powiedz, że to rzeźba', s: 'sztuka nowoczesna' }
        ],
        a
      );
      if (r || !los(gd(0.45))) {
        w_().lid2_d = s().day;
        await ask(a.name, 'Trzynaście lat pracuję w okienku. Wiem, kiedy ktoś wpłaca fałszywe.', ['Wrócę jutro'], a);
        return 1;
      }
      s().fl.lidia = 'zna';
      await ask(a.name, 'Najpierw prawda, potem przeprosiny. W tej kolejności jeszcze nikt nie próbował.', ['Zaczynam od początku'], a);
    }
    const r = await ask(
      a.name,
      'Zenku, masz nowy szalik, nowe buty i żadnej pracy. Ja jestem z banku. Umiem dodawać.',
      [
        { t: 'Spadek po ciotce z Oławy', s: 'kłamstwo' },
        { t: 'Gram w karty i czasem wygrywam', s: 'pół prawdy' },
        { t: 'Pieniądze są cudze. Były', s: 'prawda' }
      ],
      a
    );
    w_().klam = (w_().klam || 0) + (r === 0 ? 2 : r === 1 ? 1 : 0);
    w_().serce = (w_().serce || 0) + (r === 2 ? 2 : 0);
    await ask(
      a.name,
      ['Ta ciotka umarła już trzeci raz. Zdrowa kobieta.', 'Czasem. A kiedy czasem nie, to co?', 'Dziękuję. Teraz przynajmniej wiem, czego się bać.'][r],
      ['Chodźmy na spacer'],
      a
    );
    ln();
    return 1;
  }
  if (e === 1) {
    await C.comic([
      {
        s: {
          p: [PL.pokoj.door.x, PL.pokoj.door.z],
          e: [PL.pokoj.door.nx * 5 + 1.5, 1.6, PL.pokoj.door.nz * 5 + 1.5],
          l: [0, 1.4, 0],
          a: [
            { o: HALINA, x: PL.pokoj.door.nx * 1.4 - 0.5, z: PL.pokoj.door.nz * 1.4, r: 0.8 },
            { o: LID, x: PL.pokoj.door.nx * 2 + 0.8, z: PL.pokoj.door.nz * 2, r: -1.2, pose: { talk: 1 } }
          ]
        },
        cap: 'Spotkały się pod moimi drzwiami. Na całej klatce zrobiło się cicho, czyli wszyscy słuchali.'
      }
    ]).catch(() => {});
    const r = await ask(
      a.name,
      'Poznałam Halinę. Miła. Bardzo miła. Wie, ile słodzisz. Skąd ona wie, ile ty słodzisz?',
      [
        { t: 'Sypiam tam na kanapie. Sam. Kanapa też jest sama', s: 'prawda' },
        { t: 'Jaka Halina?', s: 'kłamstwo i to nieudane' },
        { t: 'Zaproś obie na herbatę', s: pc(gd(0.4)) }
      ],
      a
    );
    if (r === 1) {
      w_().klam = (w_().klam || 0) + 2;
      await ask(a.name, 'Ta, która stoi za tobą.', ['Dzień dobry, Halino'], a);
    } else if (r === 0) {
      w_().serce = (w_().serce || 0) + 1;
      await ask(a.name, 'Kanapa się nie liczy. Policzyłam.', ['Jesteś z banku'], a);
    } else if (los(gd(0.4))) {
      w_().serce = (w_().serce || 0) + 2;
      await ask('Halina', 'Dwie łyżeczki, i nie miesza. Trzeba mu mówić. Bierz go pani, tylko niech oddaje miski.', ['Oddam miski'], HALINA);
    } else await ask(a.name, 'Wypiłyśmy, wyszłyśmy razem, a ty zostałeś z rachunkiem. Tak to opowiesz kolegom, prawda?', ['Mniej więcej'], a);
    ln();
    return 1;
  }
  if (e === 2) {
    if ((w_().klam || 0) >= 4) {
      const r = await ask(
        a.name,
        'Zapisałam wszystko, co mówiłeś, w dwóch kolumnach. Prawda i reszta. Druga strona się skończyła.',
        [{ t: 'Powiedz wszystko od początku', s: pc(gd(0.5)) }, 'Pozwól jej odejść'],
        a
      );
      if (r || !los(gd(0.5))) {
        w_().lkon = 1;
        s().fl.lidia = '';
        await ask(a.name, 'Dopisuję cię do strat. Proszę się nie martwić, straty też się rozlicza.', ['Żegnaj, Lidio'], a);
        C.save();
        return 1;
      }
      w_().klam = 0;
      await ask(a.name, 'Długo mówiłeś. Kino zdążyli zamknąć. Jutro zaczniemy trzecią kolumnę.', ['Jutro'], a);
      w_().lid2_d = s().day;
      return 1;
    }
    if (!s().mel?.lozko) {
      await ask(
        a.name,
        'Gdybyś miał własny kąt, taki z drzwiami i drugim krzesłem, to może bym przyniosła firanki.',
        [{ t: 'Rozejrzę się za czymś', s: 'skup butelek za rynkiem jest na sprzedaż' }],
        a
      );
      return 1;
    }
    const r = await ask(
      a.name,
      'Widziałam to twoje mieszkanie z garażem. Auto stoi lepiej niż łóżko. Wezmę firanki, dwa garnki i kaktusa. Mogę?',
      ['Klucz jest pod cegłą. Wprowadzaj się', 'Jeszcze nie teraz'],
      a
    );
    if (r) {
      w_().lid2_d = s().day;
      await ask(a.name, 'Kaktus poczeka. Kaktusy to potrafią.', ['Do jutra'], a);
      return 1;
    }
    s().fl.lidka = 1;
    ln();
    town(3);
    await C.fade(() => {
      s().t += 90;
    });
    toast('Lidia mieszka w melinie. Kaktus dostał miejsce przy oknie', 5000);
    return 1;
  }
  return 0;
};
/* codzienność we dwoje: śniadanie, rachunki, pytania zależne od tego, co się działo */
async function dom(a) {
  const w = w_(),
    sk = s().mel.sk;
  if (!raz('lidia'))
    return void (await ask(
      a.name,
      pickR([
        'Firanki wiszą. Teraz nikt nie zobaczy, że nie mamy nic do ukrycia.',
        'Kaktus zakwitł. Sąsiadka już pyta o sadzonkę.',
        'Benek wycierał buty. Sam. Zapisałam datę.'
      ]),
      ['Uśmiechnij się'],
      a
    ));
  G.najedzony?.(45);
  Z().sen = Math.min(100, Z().sen + 10);
  G.p.hp = 100;
  const zl = sk ? Math.min(150, Math.round(sk.kasa * 0.02)) : 0;
  if (zl) {
    sk.kasa += zl;
  }
  const byl = (s().fl.recyd || 0) > (w.rec || 0),
    r = byl
      ? await ask(
          a.name,
          'Jajecznica stygnie od wczoraj. Dzwonili z komendy, pytali, czy znam takiego. Powiedziałam, że z widzenia.',
          [{ t: 'Przeproś i obierz ziemniaki' }, { t: 'Powiedz, że to pomyłka', s: 'kłamstwo' }],
          a
        )
      : await ask(
          a.name,
          `Jajecznica, chleb i prawda na stole. ${zl ? `W sejfie dopisałam ${zl} zł odsetek, żeby się nie zgadzało na korzyść.` : 'Co dzisiaj robisz? Tylko bez ciotki z Oławy.'}`,
          ['Powiedz, jaki masz plan', { t: 'Powiedz, że idziesz na ryby', s: 'kłamstwo' }, 'Zatańcz z nią między stołem a autem'],
          a
        );
  w.rec = s().fl.recyd || 0;
  if (r === 1) {
    w.klam = (w.klam || 0) + 1;
    await ask(
      a.name,
      w.klam > 5 ? 'Zenku, spakowałam kaktusa. Ostatni raz pytam, zanim wezmę też firanki.' : 'Weź chociaż wędkę. Żeby się sąsiadom zgadzało.',
      w.klam > 5 ? ['Powiedz jej wszystko'] : ['Wezmę wędkę'],
      a
    );
    if (w.klam > 5) {
      w.klam = 1;
      await ask(a.name, 'No. Przynajmniej wiem, na co mam nie patrzeć.', ['Dziękuję'], a);
    }
  }
  if (r === 0) {
    w.klam = Math.max(0, (w.klam || 0) - 1);
    xp('gadka', 8);
    await ask(
      a.name,
      pickR([
        'Weź czapkę. W kronikach kryminalnych zawsze są bez czapek.',
        'Kapitan Zaręba wpłaca u nas co piątek. Tyle samo co zawsze i o tej samej porze. Smutny człowiek.',
        'Jak spotkasz milicjanta, powiedz mu dzień dobry. Od tego głupieją.'
      ]),
      ['Wrócę na kolację'],
      a
    );
  }
  if (r === 2) {
    const t = await takt('Fokstrot w melinie', 'Krok, gdy znacznik jest w jasnym polu. Uwaga na zderzak.', 7, 0.16, 1.7, ['taniec', { sala: 1, kto: a.o }]);
    w.serce = (w.serce || 0) + (t.ok ? 1 : 0);
    await ask(a.name, t.ok ? 'Radio gra gorzej niż ty tańczysz. To komplement dla obu.' : 'Zderzak. Drugi raz ten sam zderzak.', ['Jeszcze raz jutro'], a);
  }
}

export function setupMelina() {
  const d = PL.melina.door,
    M = () => s().mel,
    sp = (x, z, label, fn, when, r = 1.7) =>
      G.spots.push({
        x: X + x,
        z: ZZ + z,
        r,
        pri: 0.4,
        room: 1,
        label,
        when: () => M() && (!when || when()),
        fn: () =>
          fn().catch(e => {
            if (e !== 'fail') console.error(e);
          })
      });
  G.spots.push({
    ...at(d, d.nx * 1.5, d.nz * 1.5),
    r: 2.6,
    icon: 'M',
    name: 'Skup butelek: do kupienia',
    ic: '#7ad0c0',
    label: 'Ogłoszenie na drzwiach',
    when: () => !M() && !G.hold,
    fn: async () => {
      try {
        if (
          await ask(
            'Ogłoszenie na drzwiach',
            `„Sprzedam po stryju. Hala, piecyk, brama na auto. Dach częściowy. Butelki zostają. ${CEN} zł, bez pytań, bo i bez odpowiedzi”.`,
            [
              { t: `Kup melinę, ${CEN} zł`, off: s().money < CEN, s: s().money < CEN ? 'za mało gotówki' : 'łóżko, garaż, warsztat i skrytka do urządzenia' },
              'Zapamiętaj adres'
            ]
          )
        )
          return;
      } catch {
        return;
      }
      cash(-CEN, 'melina');
      s().mel = { auta: [], sk: { kasa: 0, inv: {} } };
      S.good();
      C.save();
      toast('Masz swój kąt. Kąt jest wilgotny, ale swój. Wejdź i urządź go', 6000);
    }
  });
  sp(
    2.6,
    1.5,
    () => (M().lozko ? 'Połóż się' : 'Urządź: łóżko'),
    async () => (M().lozko ? lozko() : urzadz('lozko'))
  );
  sp(
    5,
    5.7,
    () => (M().stol ? 'Usiądź z ekipą' : 'Urządź: stół'),
    async () => (M().stol ? stol() : urzadz('stol')),
    null,
    1.5
  );
  sp(
    8,
    1.6,
    () => (M().warsztat ? 'Warsztat' : 'Urządź: warsztat'),
    async () => (M().warsztat ? warsztat() : urzadz('warsztat'))
  );
  sp(
    1.5,
    5,
    () => (M().skrytka ? 'Skrytka' : 'Urządź: sejf'),
    async () => (M().skrytka ? skrytka() : urzadz('skrytka')),
    null,
    1.5
  );
  const [q] = roadNear(d.x, d.z);
  G.spots.push({
    x: q[0],
    z: q[1],
    r: 4.5,
    car: 1,
    icon: 'M',
    name: 'Melina i garaż',
    ic: '#7ad0c0',
    label: () => (G.p.car ? 'Wstaw do garażu' : 'Garaż'),
    when: () => M() && !G.hold,
    fn: () => garaz(G.p.car).catch(() => {})
  });
  G.spots.push(ps);
  const oa = G.autoP;
  G.autoP = (c, th, st, dt) => {
    const r = oa(c, th, st, dt);
    if (c.tun) r[2] *= 1 + c.tun * 0.1;
    return r;
  };
  let t = 0;
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if (G.bot) return;
    pies(dt);
    if ((t += dt) > 0.25) {
      t = 0;
      wystawa();
    }
  };
}
