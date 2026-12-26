// Nocne przeszukiwanie lokali: schowki na czas, hałas, ograniczona torba, zawalone przejścia, ludzie w środku i to, co po nich zostaje w głowie.
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast, modal, ui } from './ui.js';
import { S } from './audio.js';
import { ITEMS, npc, inH } from './city.js';
import { picklock } from './ui.js';
import { enter, leave } from './rooms.js';
import { wPok, jestem, pok, LOK } from './pokoje.js';
import { town, Z } from './zycie.js';
const { G, lvl, xp, cash, has, give, clamp, dist, pickR, rnd } = C,
  s = () => C.s,
  R = Math.random,
  pc = v => Math.round(clamp(v, 0.05, 0.95) * 100) + '%';
/* a: okolica, r: rodzaj wnętrza, gosc: kto może być w środku [kto, szansa], lup: pula, skr: skrytka pod podłogą */
export const LOKALE = [
  {
    id: 'ruina',
    n: 'Kamienica do rozbiórki',
    a: [440, 30],
    opis: 'Deski w oknach, kłódka przegryziona. Lokatorów wysiedlono w maju, meble zostały.',
    gosc: [
      ['szabr', 0.5],
      ['dziadek', 0.35]
    ],
    lup: ['drut', 'kable', 'rury', 'butelka', 'szydlo', 'szmatka', 'lampy', 'papierosy', 'lom'],
    skr: ['pistolet', 'naboje', 'lupy'],
    kol: '#5c5344',
    rozw: 0.78
  },
  {
    id: 'willa',
    n: 'Pusta willa przy ogrodach',
    a: [640, 170],
    opis: 'Właściciel wyjechał w czterdziestym szóstym. Następny jeszcze się nie zdecydował.',
    gosc: [
      ['szabr', 0.45],
      ['babcia', 0.4]
    ],
    lup: ['lupy', 'czekolada', 'kawa', 'srut', 'wodka', 'lupy', 'film', 'spirytus'],
    skr: ['obrzyn', 'srut', 'lupy'],
    kol: '#4a5648',
    rozw: 0.55
  },
  {
    id: 'sklep',
    n: 'Zaplecze sklepu',
    a: [540, 40],
    opis: 'Towar przyjechał wczoraj. Na ladzie będzie go połowa.',
    gosc: [['dozorca', 0.7]],
    lup: ['cukier', 'kawa', 'kielbasa', 'chleb', 'papierosy', 'wodka', 'czekolada', 'carmeny', 'kartka'],
    skr: ['kartka', 'wodka', 'carmeny'],
    kol: '#6a6450',
    rozw: 0.4,
    cudze: 1
  },
  {
    id: 'magazyn',
    n: 'Magazyn przy bocznicy',
    a: [330, 130],
    opis: 'Kłódka państwowa, dozorca sezonowy. W środku to, czego oficjalnie brakuje.',
    gosc: [
      ['dozorca', 0.5],
      ['szabr', 0.4]
    ],
    lup: ['paliwo', 'kanister', 'opona', 'olej', 'kable', 'rury', 'kluczkol', 'saperka', 'wezyk'],
    skr: ['tt', 'naboje', 'papierosy'],
    kol: '#4e5254',
    rozw: 0.65,
    cudze: 1
  },
  {
    id: 'gabinet',
    n: 'Zamknięty gabinet lekarza',
    a: [600, 90],
    opis: 'Doktora nie ma od wiosny. Tabliczka została, pacjenci też.',
    gosc: [
      ['babcia', 0.4],
      ['szabr', 0.3]
    ],
    lup: ['bandaz', 'spirytus', 'eter', 'opatrunek', 'bandaz', 'szmatka', 'kawa'],
    skr: ['opatrunek', 'eter', 'lupy'],
    kol: '#5a6a68',
    rozw: 0.5
  }
];
const WAGA = { opona: 3, kanister: 2, paliwo: 3, rury: 3, lewar: 3, saperka: 2, lom: 2, obrzyn: 2, lampy: 1 },
  waga = k => WAGA[k] || 1,
  POJ = () => 8 + (lvl('walka') > 2 ? 2 : 0);
/* schowki: x, z, nazwa, czas w sekundach, potrzebne narzędzie */
const SCH = [
  [1.7, 9.1, 'Skrzynia w sieni', 2.4],
  [1.6, 2.6, 'Kredens', 3],
  [3.6, 1.6, 'Popielnik pieca', 2.2],
  [9, 1.6, 'Biurko', 3],
  [14.6, 1.7, 'Regał', 3.4],
  [7.4, 4.9, 'Luźna deska w podłodze', 4.5, 'deska'],
  [14.4, 9.2, 'Szafa', 3.2],
  [9.9, 9.5, 'Łóżko, pod siennikiem', 2.4],
  [8.4, 11.2, 'Walizka', 2.6]
];
let X = null,
  hud = null;
const m = (x, z) => {
    const r = pok('lokal');
    return [r.x + x, r.z + z];
  },
  w = id => ((s().lok ||= {})[id] ||= { d: -99, prz: {} }),
  dziury = (k, h) => {
    const [a, b] = k === 'drzwi' ? [5, 9] : [5, 3];
    W.solid[W.idx(...m(a + 0.5, b + 0.5))] = h;
  };
const losuj = q => {
  const L = {};
  for (const [i, c] of SCH.entries()) {
    if (q.w.prz[i]) continue;
    const T = [];
    if (c[4]) T.push(...q.L.skr);
    else {
      const n = R() < 0.18 ? 0 : R() < 0.6 ? 1 : 2;
      for (let k = 0; k < n; k++) T.push(pickR(q.L.lup));
    }
    L[i] = { t: T.filter(k => ITEMS[k]), zl: !c[4] && R() < 0.3 ? (5 + R() * 45) | 0 : 0 };
  }
  return L;
};
async function wejdz(L) {
  const q = w(L.id),
    sw = s().day - q.d > 6;
  if (sw) q.prz = {};
  q.d = s().day;
  let g = null;
  for (const [k, p] of L.gosc) if (!g && R() < p) g = k;
  if (q.gosc !== undefined && !sw) g = q.gosc === 'nikt' ? null : q.gosc;
  q.gosc = g || 'nikt';
  Object.assign(LOK, { kol: L.kol, rozw: L.rozw, id: L.id, dom: g === 'dziadek' || g === 'babcia', dziura: 0, drzwi: 0 });
  X = { L, w: q, tor: [], zl: 0, g, a: null, al: 0, t: 0 };
  X.lup = losuj(X);
  dziury('drzwi', 3);
  dziury('gruz', 2);
  G.rooms.odswiez();
  await enter('lokal');
  toast('Po cichu szukasz wolniej. Torba nie pomieści wszystkiego', 5000);
  if (g) setTimeout(() => X && gosc(g), 300);
}
async function wyjdz(uc) {
  const x = X;
  if (!x) return;
  X = null;
  pasek();
  x.a?.kill();
  if (!uc) {
    const n = {};
    x.tor.forEach(k => (n[k] = (n[k] || 0) + 1));
    for (const k in n) give(k, n[k]);
    if (x.zl) cash(x.zl, 'z lokalu');
    if (x.tor.length) {
      xp('skr', 6 + x.tor.length * 2);
      if (x.L.cudze) town(-1);
    }
    if (x.wstyd) {
      Z().sen = Math.max(8, Z().sen - 25);
      town(-4);
      toast('Torba jest cięższa, niż wskazuje waga. Tej nocy nie zaśniesz szybko', 5500);
    }
  }
  C.save();
}
/* ---------- pasek i torba ---------- */
function pasek(t, v) {
  if (!t) {
    hud?.remove();
    hud = null;
    return;
  }
  if (!hud) {
    hud = document.createElement('div');
    hud.id = 'szuk';
    hud.innerHTML = '<span></span><i><b></b></i>';
    document.querySelector('#ui').append(hud);
  }
  hud.firstChild.textContent = t;
  hud.querySelector('b').style.width = Math.min(100, v * 100) + '%';
}
const ciezar = () => X.tor.reduce((a, k) => a + waga(k), 0);
function torba(nazwa, L) {
  if (window.__win) {
    for (const k of L.splice(0)) if (ciezar() + waga(k) <= POJ()) X.tor.push(k);
    return Promise.resolve();
  }
  return new Promise(res => {
    const o = modal(
        '<h2></h2><p class="i"></p><h3>Znalezione</h3><div class="inv a"></div><h3>Torba</h3><div class="inv b"></div><button class="op ok">Dalej</button>'
      ),
      q = c => o.s.querySelector(c);
    q('h2').textContent = nazwa;
    o.onclose = () => res();
    q('.ok').onclick = () => o.close();
    const rys = () => {
      if (!X) return o.close();
      q('.i').textContent = `Miejsce: ${ciezar()} z ${POJ()}. Dotknij rzeczy, żeby ją przełożyć.`;
      for (const [c, A, B] of [
        ['.a', L, X.tor],
        ['.b', X.tor, L]
      ]) {
        q(c).innerHTML = A.length ? '' : '<p>Pusto</p>';
        A.forEach((k, i) => {
          const b = document.createElement('button');
          b.textContent = `${ITEMS[k][0]}${waga(k) > 1 ? ` (${waga(k)})` : ''}`;
          b.disabled = c === '.a' && ciezar() + waga(k) > POJ();
          b.onclick = () => {
            B.push(...A.splice(i, 1));
            S.tick();
            rys();
          };
          q(c).append(b);
        });
      }
    };
    rys();
  });
}
/* ---------- czynności na czas: ruch przerywa ---------- */
function robota(t, T, glos, fn) {
  if (X.akc || ui.open) return;
  const p = G.p,
    cicho = p.cr;
  p.path = [];
  X.akc = { t: 0, T: T * (cicho ? 1.7 : 1), x: p.x, z: p.z, n: t, glos: glos * (cicho ? 0.3 : 1), fn, k: 0 };
}
const szukaj = i => {
  const c = SCH[i];
  if (c[4] && !has('lom') && !has('saperka')) return toast('Deska trzyma. Przydałby się łom albo saperka');
  robota(`${c[2]}…`, c[3], c[4] ? 9 : 5, async () => {
    const x = X,
      q = x.lup[i];
    x.w.prz[i] = 1;
    xp('wlam', 4);
    s().t += 6;
    if (q?.zl) {
      x.zl += q.zl;
      toast(`Drobne w puszce: ${q.zl} zł`);
    }
    if (q?.t.length) await torba(c[2], q.t);
    else if (!q?.zl) toast(pickR(['Kurz i stare gazety', 'Ktoś był tu przed tobą', 'Pusto. Tylko mysie gniazdo']));
  });
};
/* ---------- ludzie w środku ---------- */
const TR = [
  [2.5, 9],
  [3, 5],
  [9, 4],
  [13, 5],
  [12.5, 8.5],
  [8, 9],
  [12.5, 5],
  [9, 3]
];
function gosc(kto) {
  const st = kto === 'dziadek' || kto === 'babcia',
    [x, z] = m(...(st ? [12.4, 10] : [13, 4.5]));
  if (st) {
    const a = (X.a = npc(
      kto === 'babcia'
        ? { woman: 1, coat: '#4a4640', hat: 'chusta', scarf: '#5a5248', age: 1 }
        : { coat: '#4a4236', hat: 'kaszkiet', must: 1, age: 1, long: 1, fat: 0.9 },
      x,
      z,
      kto === 'babcia' ? 'Pani z parteru' : 'Dawny lokator',
      { yaw: -1.6, pose: { crouch: 1 } }
    ));
    a.x = x;
    a.z = z;
    a.script = q => {
      q.v = 0;
      q.yaw = Math.atan2(G.p.x - q.x, G.p.z - q.z);
    };
    a.lab = 'Podejdź';
    a.fn = () => lokator(a).catch(() => {});
    return;
  }
  const doz = kto === 'dozorca',
    a = (X.a = npc(
      doz ? { coat: '#3a4238', hat: 'mo', must: 1, age: 0.7, fat: 1.15 } : { coat: '#3a3428', hat: 'kaszkiet', long: 0, fat: 1.1, must: 1 },
      x,
      z,
      doz ? 'Dozorca' : 'Szabrownik',
      { still: 0, safe: 0, friend: 0, keep: 1, hp: doz ? 50 : 58 }
    ));
  a.kind = doz ? 'guard' : 'gang';
  a.x = x;
  a.z = z;
  a.al = 0;
  let i = (R() * TR.length) | 0,
    pz = 1,
    uw = 0,
    bij = 0,
    kr = 0;
  a.script = (q, dt) => {
    const p = G.p,
      d = dist(q, p);
    if (!X || !jestem('lokal')) {
      q.v = 0;
      return;
    }
    if (ui.open) return;
    q.cd = (q.cd || 0) - 0;
    if ((kr -= dt) < 0 && q.v > 0) {
      kr = 0.6;
      S.step(Math.max(0.1, 0.7 - d * 0.05));
    }
    if (bij || q.hp < q.hp0) {
      bij = 1;
      q.hostile = 1;
      q.pose.fight = d < 3;
      if (d > 1.3)
        W.los(q.x, q.z, p.x, p.z, 1)
          ? ((q.path = []), q.step(p.x, p.z, doz ? 3.9 : 4.3, dt))
          : ((q.rp = (q.rp || 0) - dt) < 0 && ((q.rp = 0.6), (q.path = W.gridPath(q.x, q.z, p.x, p.z))), q.follow(4, dt));
      else {
        q.v = 0;
        q.yaw = Math.atan2(p.x - q.x, p.z - q.z);
        if (q.cd < 0) {
          q.cd = 1.15;
          G.zamachnij(q, doz ? 8 : 10);
        }
      }
      if (doz && !X.gw) {
        X.gw = 1;
        S.whistle();
        toast('Gwizdek. Za chwilę będzie tu patrol', 5000);
        X.pat = 25;
      }
      return;
    }
    const v = q.sees(p, 9, 0.95) * clamp(0.25 + p.vis * 1.3, 0.2, 1.2) * (p.cr ? 0.55 : 1);
    uw = clamp(uw + (v ? v * dt * 1.5 : -dt * 0.15), 0, 1);
    q.al = uw;
    if ((p.noise > d * 1.1 && d < 14) || X.halas > d) {
      uw = Math.max(uw, 0.45);
      if (!q.szuk) {
        q.szuk = 1;
        q.path = W.gridPath(q.x, q.z, p.x, p.z);
        toast(doz ? 'Dozorca nasłuchuje' : 'Ktoś w drugim pokoju przestał szukać');
      }
    }
    if (uw >= 1) {
      uw = 0;
      q.v = 0;
      q.path = [];
      if (doz) {
        bij = 1;
        return;
      }
      spotkanie(q)
        .then(r => {
          if (r === 'bij') bij = 1;
          if (r === 'idzie') {
            q.script = (y, e) => {
              if (y.follow(3.4, e) || !X) {
                y.kill();
                if (X) {
                  X.a = null;
                  X.w.gosc = 'nikt';
                }
              }
            };
            q.path = W.gridPath(q.x, q.z, ...m(2.2, 10.6));
          }
          if (r === 'spokoj') {
            q.script = y => {
              y.v = 0;
              y.pose.crouch = 1;
            };
          }
        })
        .catch(() => {
          bij = 1;
        });
      return;
    }
    if (q.follow(q.szuk ? 2 : 1.25, dt)) {
      q.szuk = 0;
      q.v = 0;
      if ((pz -= dt) < 0) {
        pz = 1.5 + R() * 3;
        i = (i + 1 + ((R() * 2) | 0)) % TR.length;
        q.path = W.gridPath(q.x, q.z, ...m(...TR[i]));
      }
    }
  };
  a.hp0 = a.hp;
  a.onko = () => {
    if (!X) return;
    X.w.gosc = 'nikt';
    if (doz) {
      town(-2);
      C.setStars(Math.max(1, G.stars));
    } else {
      X.lup.x = 1;
      for (const k of [pickR(X.L.lup), pickR(X.L.lup)]) if (ITEMS[k] && ciezar() + waga(k) <= POJ()) X.tor.push(k);
      toast('Jego worek leży obok. To, co się zmieściło, jest teraz w twojej torbie', 5000);
      s().zyc.szabN = (s().zyc.szabN || 0) + 1;
    }
  };
}
async function spotkanie(a) {
  const g = 0.35 + lvl('gadka') * 0.11,
    n = Math.ceil(X.tor.length / 2),
    r = await ask(
      'Szabrownik',
      'Zajęte. Dwie noce tu chodzę i nikomu nie wszedłem w drogę. Pan pierwszy.',
      [
        { t: 'Podzielmy się. Ty kuchnia, ja reszta', s: pc(g) },
        { t: 'Oddaj mu połowę torby', off: !n, s: n ? `rzeczy: ${n}` : 'torba pusta' },
        { t: 'Rozchyl płaszcz i pokaż broń', off: !G.maBron(), s: 'wyjdzie, ale zapamięta' },
        'Zaciśnij pięści'
      ],
      a
    );
  if (r === 0) {
    if (R() < clamp(g, 0.05, 0.95)) {
      X.w.prz[1] = X.w.prz[2] = 1;
      xp('gadka', 14);
      toast('Kiwa głową i wraca do kredensu. Kuchnia jest jego');
      return 'spokoj';
    }
    toast('Nie dzieli się. Nawet spojrzeniem');
    return 'bij';
  }
  if (r === 1) {
    X.tor.splice(0, n);
    toast('Bierze, liczy i odwraca się plecami');
    return 'spokoj';
  }
  if (r === 2) {
    (s().uraz ||= []).push({ o: a.o, n: 'Szabrownik z nocnego lokalu', d: s().day + 2 });
    return 'idzie';
  }
  return 'bij';
}
async function lokator(a) {
  if (X.rozm) return void (await ask(a.name, 'Ja tu tylko siedzę. Do rana.', ['Dobranoc'], a));
  const je = ['chleb', 'kielbasa', 'czekolada', 'bigos'].find(k => X.tor.includes(k) || has(k)),
    b = a.o.woman,
    r = await ask(
      a.name,
      b
        ? 'Niech pan bierze, co chce. Tylko pierzynę zostawi. Mróz będzie wcześnie, kolana mi mówią.'
        : 'Ja tu mieszkałem trzydzieści lat. Znaczy, siedemnaście. Tamte się nie liczą. Pan z urzędu czy z głodu?',
      [
        { t: 'Daj coś do jedzenia', off: !je, s: je ? ITEMS[je][0] : 'nie masz nic' },
        { t: 'Odłóż rzeczy na miejsce i wyjdź', s: 'miasto takie rzeczy pamięta' },
        { t: 'Szukaj dalej, nie patrząc', s: 'zostanie ci to w głowie' }
      ],
      a
    );
  X.rozm = 1;
  if (r === 0) {
    X.tor.includes(je) ? X.tor.splice(X.tor.indexOf(je), 1) : give(je, -1);
    town(5);
    xp('gadka', 10);
    X.deska = 1;
    await ask(
      a.name,
      b
        ? 'Pod trzecią deską od ściany mąż coś trzymał. Nigdy nie spytałam. Teraz już mogę nie pytać.'
        : 'W pokoju od ulicy deska się rusza. Nie moje, nie chcę wiedzieć czyje.',
      ['Dziękuję'],
      a
    );
    robota('Luźna deska…', 2, 2, async () => {
      const x = X;
      x.w.prz[5] = 1;
      if (x.lup[5]?.t.length) await torba('Pod deską', x.lup[5].t);
    });
    if (X.akc) X.akc.daleko = 1;
  }
  if (r === 1) {
    X.tor = [];
    X.zl = 0;
    town(7);
    toast('Odkładasz wszystko. Drzwi zamykasz tak, żeby nie wiało', 5000);
    await leave();
    await wyjdz();
  }
  if (r === 2) X.wstyd = 1;
}
/* ---------- przebieg ---------- */
function tik(dt) {
  if (!X) return;
  const p = G.p,
    r = pok('lokal');
  if (!jestem('lokal')) {
    if (!X.byl) return;
    if (!p.indoor && !G.dying) wyjdz();
    else if (G.dying || G.areszt) wyjdz(1);
    return;
  }
  X.byl = 1;
  X.t += dt;
  const x = p.x - r.x,
    z = p.z - r.z;
  LOK.k.p = [x + Math.sin(p.yaw) * 0.5, 1.3, z + Math.cos(p.yaw) * 0.5];
  LOK.k.t = [x + Math.sin(p.yaw) * 5, 0.45, z + Math.cos(p.yaw) * 5];
  LOK.k.i = p.cr ? 13 : 24;
  LOK.o.p = [x, 2, z];
  X.halas = 0;
  if (X.pat && (X.pat -= dt) <= 0) {
    X.pat = 0;
    C.setStars(Math.max(2, G.stars));
    toast('Milicja jest już na schodach');
  }
  const A = X.akc;
  if (A) {
    if (Math.hypot(p.x - A.x, p.z - A.z) > 0.45 || p.ogl > 0) {
      X.akc = null;
      pasek();
      return void toast('Przerwane');
    }
    p.v = 0;
    A.t += dt;
    X.halas = A.glos;
    if ((A.k -= dt) < 0) {
      A.k = 0.34 + R() * 0.25;
      A.glos > 7 ? S.thud() : S.tick(A.glos > 2 ? 0.5 : 0.15);
    }
    pasek(A.n, A.t / A.T);
    if (A.t >= A.T) {
      X.akc = null;
      pasek();
      A.fn().catch(() => {});
    }
  }
}
export function setupLokale() {
  const zaj = new Set();
  for (const L of LOKALE) {
    let b = null,
      d = 1e9;
    for (const q of W.doorsAll) {
      if (
        !['kam', 'dom', 'szopa', 'hala', 'blok'].includes(q.k) ||
        zaj.has(q) ||
        G.spots.some(t => !t.room && dist(t, q.door) < 5) ||
        !W.free(q.door.x, q.door.z, 0.4)
      )
        continue;
      const e = Math.hypot(q.door.x - L.a[0], q.door.z - L.a[1]);
      if (e < d) {
        d = e;
        b = q;
      }
    }
    if (!b) continue;
    zaj.add(b);
    L.dom = b;
    G.spots.push({
      x: b.door.x,
      z: b.door.z,
      r: 2.1,
      pri: -0.6,
      icon: 'P',
      ic: '#b8a878',
      name: `Do przeszukania: ${L.n}`,
      label: `Obejrzyj: ${L.n}`,
      when: () => !G.p.car && !G.job && !G.hold && s().m > 0,
      fn: async () => {
        try {
          const q = w(L.id),
            pus = SCH.every((c, i) => q.prz[i] || c[4]) && s().day - q.d <= 6;
          if (!inH(21, 5)) return void (await ask(L.n, L.opis + ' Za dużo ludzi na ulicy.', ['Wrócę po dziewiątej wieczór'], undefined));
          if (pus) return toast('Wszystko już stąd wyniesione. Przynajmniej na ten tydzień');
          if (G.stars) return toast('Nie teraz. Milicja patrzy');
          const r = await ask(L.n, L.opis, [{ t: 'Wejdź od podwórza', s: 'pusto albo nie' }, { t: 'Posłuchaj pod oknem', s: '20 minut' }, 'Odejdź']);
          if (r === 2) return;
          if (r === 1) {
            await C.fade(() => {
              s().t += 20;
            });
            const g = q.gosc;
            toast(g && g !== 'nikt' && s().day - q.d <= 6 ? 'Ktoś jest w środku. Chodzi albo oddycha' : 'Cisza. Tylko woda w rynnie');
            return;
          }
          await wejdz(L);
        } catch (e) {
          if (e) console.error(e);
        }
      }
    });
  }
  for (const [i, c] of SCH.entries())
    wPok('lokal', c[0], c[1], {
      r: 1.45,
      label: () => `${c[2]}: szukaj${G.p.cr ? ' po cichu' : ''}`,
      when: () => X && !X.w.prz[i] && !X.akc,
      fn: () => szukaj(i)
    });
  for (const x of [4.3, 6.7])
    wPok('lokal', x, 9.5, {
      r: 1.3,
      pri: 0.5,
      label: () => (has('wytrych') ? 'Zamknięte drzwi: wytrych' : has('lom') ? 'Zamknięte drzwi: podważ łomem' : 'Zamknięte drzwi: wyważ barkiem'),
      when: () => X && !LOK.drzwi && !X.akc,
      fn: async () => {
        const otw = () => {
          LOK.drzwi = 1;
          dziury('drzwi', 0);
          G.rooms.przebuduj();
          S.crash(0.2);
        };
        if (has('wytrych')) {
          if (await picklock(1 + lvl('wlam'), 3)) {
            xp('wlam', 12);
            otw();
          }
          return;
        }
        has('lom')
          ? robota('Zawiasy puszczają…', 2.4, 10, async () => otw())
          : robota('Bark o drzwi…', 5, 13, async () => {
              C.damage(6);
              otw();
            });
      }
    });
  for (const x of [4.3, 6.7])
    wPok('lokal', x, 3.5, {
      r: 1.3,
      pri: 0.5,
      label: () => (has('saperka') ? 'Gruz: odkop saperką' : 'Gruz: rozbieraj rękami'),
      when: () => X && !LOK.dziura && !X.akc,
      fn: () =>
        robota('Cegła po cegle…', has('saperka') ? 4 : 9, has('saperka') ? 6 : 4, async () => {
          LOK.dziura = 1;
          dziury('gruz', 0);
          G.rooms.przebuduj();
          toast('Przejście wolne');
        })
    });
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    tik(dt);
  };
}
export const stanLok = () => X;
