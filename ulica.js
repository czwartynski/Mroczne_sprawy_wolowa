// Ulica: sprawy przechodniów. ZADANIA to pierwsze i drugie spotkania, pamięć w s.ludzie[id] = { e: etap, w: wynik, od: minuta, x: wpadki }.
import * as W from './world.js';
import * as C from './core.js';
import { toast, ask } from './ui.js';
import { S } from './audio.js';
import { PL, PHN, photoT, gdzieKupic, npc, social, job, inH, wie, roadNear, rep } from './city.js';
const { G, Car, lvl, xp, cash, give, has, rnd, pickR, clamp, dist } = C,
  s = () => C.s,
  me = 'Wrona';
export const ludzie = () => (s().ludzie ||= {});
const teraz = () => s().day * 1440 + s().t,
  town = n => {
    s().town += n;
  },
  P = W.places;
export const at = (d, a = 0, b = 0) => {
    const [x, z] = W.nearFree(d.x + a, d.z + b);
    return { x, z };
  },
  w = (coat, o = {}) => ({ woman: 1, coat, hat: 'chusta', scarf: '#8a7a52', ...o }),
  m = (coat, o = {}) => ({ coat, hat: 'kaszkiet', hatC: '#2e2a24', long: 0, ...o });
/* losowy punkt przy drodze, więc zawsze da się dojść */
export function punkt(p, a, b) {
  const L = W.nodes.filter(n => {
      const d = dist(n, p);
      return n.e.length && d > a && d < b;
    }),
    n = L.length ? pickR(L) : { x: p.x + a, z: p.z };
  return at(n, rnd(-3, 3), rnd(-3, 3));
}
export const drzwi = (p, a, b) => {
  const L = W.doorsAll.filter(q => {
    const d = dist(q.door, p);
    return d > a && d < b && W.free(q.door.x, q.door.z, 0.4);
  });
  return (L.length ? pickR(L) : W.doorsAll[0]).door;
};
const lines = async (z, L) => {
  for (const [k, t] of L) await ask(k ? me : z.n, t, ['Dalej'], k ? null : z);
};
export const postac = (f, o, p, n, x = {}) => {
  const a = npc(o, p.x, p.z, n, x);
  f.clean.push(() => a.kill());
  return a;
};
export const auto = (f, typ, p) => {
  const [x, y] = roadNear(p.x, p.z),
    c = new Car(typ, x[0], x[1], y, { keep: 1, owned: 1, parked: 1 });
  f.clean.push(() => {
    c.keep = 0;
  });
  return c;
};
export const spota = (f, q) => {
  G.spots.push(q);
  const rm = () => {
    const i = G.spots.indexOf(q);
    if (i >= 0) G.spots.splice(i, 1);
  };
  f.clean.push(rm);
  return rm;
};
export const szansa = v => {
    const p = clamp(v, 0.05, 0.95);
    return [Math.random() < p, Math.round(p * 100) + '%'];
  },
  gadka = (b = 0.4) => b + lvl('gadka') * 0.1 + s().town * 0.004;
const wroc = (f, z, t = 'Wróć i opowiedz') => f.spot(`${t}: ${z.n}`, z.p, 'Pogadaj', 3);
export const fail = (f, why) => {
  f.why = why;
  throw 'fail';
};

/* ---------- drobne sprawy: kurier, czaty, zbieranie, zakupy ---------- */
export async function kurier(f, z, co, plac) {
  const d = drzwi(z.p, 90, 260),
    T = dist(d, G.p) / 3 + 45,
    t0 = G.time;
  f.mk = [d];
  await f.until(() => {
    const l = T - (G.time - t0);
    f.obj = `${co} (${Math.max(0, l | 0)} s)`;
    if (l < 0) fail(f, 'Za późno. Adresat już napisał zażalenie');
    return dist(G.p, d) < 2.6 && !G.p.car;
  });
  cash(plac, 'dostawa');
  xp('jazda', 8);
}
export async function zbierz(f, z, co, lab, n, plac) {
  const L = Array.from({ length: n }, () => punkt(z.p, 12, 65));
  for (let i = 0; i < n; i++) {
    L.sort((a, b) => dist(a, G.p) - dist(b, G.p));
    await f.spot(`${co}: ${i} z ${n}`, L[0], lab, 2.4);
    L.shift();
    S.step();
  }
  await wroc(f, z, 'Oddaj, co zebrałeś');
  cash(plac, 'zapłata');
  xp('skr', 8);
}
export async function czaty(f, z, gdzie, plac) {
  await f.go('Stań na czatach', gdzie, 3, { foot: 1 });
  const c = postac(f, C.MO, punkt(gdzie, 38, 60), 'Dzielnicowy', { ghost: 1 });
  let k = 0,
    t = 0;
  c.path = W.gridPath(c.x, c.z, gdzie.x, gdzie.z);
  c.script = (a, dt) => {
    if (!a.path.length && (t -= dt) < 0) {
      t = 3;
      a.path = W.gridPath(a.x, a.z, gdzie.x, gdzie.z);
    }
    a.follow(2, dt);
  };
  spota(f, {
    x: gdzie.x,
    z: gdzie.z,
    r: 6,
    pri: 5,
    label: 'Zagwiżdż',
    fn: () => {
      k = 1;
      S.whistle?.();
    }
  });
  f.mk = [gdzie, c];
  await f.until(() => {
    const d = dist(c, gdzie);
    f.obj = `Gwizdnij, gdy dzielnicowy będzie blisko. ${d > 22 ? 'Daleko' : d > 13 ? 'Zbliża się' : 'TERAZ'}`;
    if (dist(G.p, gdzie) > 18) fail(f, 'Zszedłeś z posterunku');
    if (d < 5) fail(f, 'Zagapiłeś się. Dzielnicowy nie');
    if (k) {
      if (d > 22) fail(f, 'Fałszywy alarm. Wszyscy uciekli, nikt nie wie przed kim');
      return 1;
    }
  });
  toast('Rozeszli się jak dym. Dzielnicowy zapisuje w notesie: „cisza”.');
  cash(plac, 'za czujność');
  xp('skr', 14);
}
const kup = async (f, z, id, n, plac, co) => {
  f.goal(co, gdzieKupic(id)?.door || z.p);
  await f.until(() => {
    f.obj = `${co}: masz ${Math.min(n, s().inv?.[id] || 0)} z ${n}`;
    return has(id, n);
  });
  await wroc(f, z, 'Oddaj zakupy');
  if (!has(id, n)) fail(f, 'Towar zniknął po drodze');
  give(id, -n);
  cash(plac, 'z nawiązką');
};
/* pretensje: zapłać, przeproś albo wzrusz ramionami */
async function pretensje(z, txt, kwota, kara) {
  const [ok, pc] = szansa(gadka(0.35)),
    r = await ask(z.n, txt, [{ t: `Wyrównaj rachunek (${kwota} zł)`, off: s().money < kwota }, { t: 'Przeproś po ludzku', s: pc }, 'Wzrusz ramionami'], z);
  if (r === 0) {
    cash(-kwota, 'zadośćuczynienie');
    town(3);
    xp('gadka', 8);
    await ask(
      z.n,
      pickR(['Przyjmuję. Pokwitowania nie będzie, druki się skończyły.', 'No dobrze. Zażalenie wycofam, jak znajdę kopię.', 'Uczciwie. Późno, ale uczciwie.']),
      ['W porządku'],
      z
    );
    return 'zgoda';
  }
  if (r === 1 && ok) {
    town(2);
    xp('gadka', 18);
    await ask(
      z.n,
      pickR([
        'Jeszcze nikt mnie tak ładnie nie przepraszał. Zwłaszcza ktoś w takim kapeluszu.',
        'Niech będzie. Ale wpis w zeszycie zostaje.',
        'Przeprosiny przyjęte.'
      ]),
      ['Dziękuję'],
      z
    );
    return 'zgoda';
  }
  await ask(z.n, r === 1 ? 'Słowa. Wie pan, ile kosztują słowa? Właśnie tyle.' : 'Tak pan to widzi. To proszę patrzeć, co będzie dalej.', ['Odejdź'], z);
  town(-4);
  kara();
  return 'uraza';
}
const osilek = n => () => {
    const a = npc(m('#231d1d', { fat: 1.2 }), G.p.x + 5, G.p.z + 4, n, { still: 0, safe: 0, friend: 0, keep: 0, kind: 'gang', hp: 45 });
    a.hostile = 1;
    toast(`${n} ma do ciebie sprawę`);
  },
  donos = () => {
    toast('Dziesięć minut później komenda ma twój rysopis. Z oceną.');
    C.setStars(Math.max(G.stars, 1));
  },
  obmowa = () => {
    town(-3);
    toast('Do wieczora wie o tym cała ulica. Łącznie z oknami.');
  };

/* ---------- kot ---------- */
export function kot(f, p, c1, c2) {
  const ms = W.prop(C.scene, (g, c) => {
    const b = c(c1),
      k = c(c2);
    g.cone(0, -0.02, 0.1, 0.13, 0.3, 8, b, 0, 0.07, 7);
    g.box(0, -0.02, 0.15, 0.36, 0.14, 0.29, 0, b, 7);
    g.box(0, 0.19, 0.13, 0.12, 0.24, 0.37, 0, b, 7);
    g.box(0, 0.26, 0.06, 0.04, 0.25, 0.3, 0, k, 7);
    g.box(0, 0.165, 0.1, 0.02, 0.14, 0.25, 0, k, 7);
    for (const x of [-0.045, 0.045]) {
      g.cone(x, 0.19, 0.03, 0.37, 0.43, 4, b, 0, 0, 7);
      g.box(x, 0.1, 0.04, 0.04, 0, 0.16, 0, k, 7);
      g.box(x, -0.15, 0.045, 0.05, 0, 0.16, 0, b, 7);
    }
    g.cone(0, -0.23, 0.025, 0.24, 0.52, 5, b, 0, 0.018, 7);
  });
  const a = { x: p.x, z: p.z, m: ms, v: 0 };
  f.clean.push(() => {
    C.scene.remove(ms);
    ms.geometry.dispose();
  });
  a.sync = () => {
    ms.position.set(a.x, a.v ? Math.abs(Math.sin(G.time * 14)) * 0.05 : 0, a.z);
    if (a.yaw !== undefined) ms.rotation.y = a.yaw;
  };
  a.sync();
  return a;
}
const LM = [
  [
    'kościół Świętego Wawrzyńca',
    () => P.wawrzyniec.door,
    'Mówił, że idzie posłuchać tego wielkiego radia z rurami.',
    'Pytał, gdzie jest najwyższa wieża i czy widać z niej Wrocław.'
  ],
  ['zamek', () => P.zamek.door, 'Miał drewniany miecz i mówił, że idzie na Krzyżaków.', 'Pytał, czy w zamku jest jeszcze jakiś hrabia i czy przyjmuje.'],
  ['sąd', () => P.sad.door, 'Pytał, czy można skarżyć stołówkę za szpinak.', 'Pytał, od ilu lat można się wymeldować.'],
  ['pocztę', () => PL.poczta.door, 'Niósł list do Gagarina. Bez znaczka.', 'Pytał, ile kosztuje paczka do Warszawy, taka na trzydzieści kilo.']
];
const IVR = [
  [
    'Dodzwonił się pan na centralę. Proszę mówić wolno, bo pióro mi zacina. Nazwisko, ulica, co się stało?',
    ['Poród! Garwolska, szybko!', 'Reklamacja, telefon trzeszczy', 'Halo? Halo, centrala?']
  ],
  [
    'Rodzi, rozumiem. A meldunek pacjentka ma stały czy tymczasowy? Bo mam tu rubrykę.',
    ['Nie wiem, krzyczy', 'Stały. Niech pani pisze: stały', 'Proszę łączyć z kierownikiem']
  ],
  [
    'Karetka jest jedna. Kierowca je obiad, ale jak pan ładnie poprosi, to zje w drodze.',
    ['To ja poczekam', 'Naskarżę w powiecie', 'Bardzo ładnie proszę. Niech już jadą']
  ]
];

/* ---------- ZADANIA: t tytuł, h godziny, gdy warunek, hi zagajenie, run(f, z) zwraca wynik, w: wynik -> [ocena, opis], dobrze / zle: druga sprawa ---------- */
export const ZADANIA = [
  {
    id: 'pierscionek',
    n: 'Krystyna z parku',
    t: 'Zgubiony pierścionek',
    h: [6, 21],
    gdy: () => s().town > -15,
    o: w('#54303a', { hat: 'none', hair: '#8a6a3a' }),
    gdzie: () => at({ x: 118, z: 44 }),
    hi: [
      'Pierścionek zaręczynowy wpadł mi w trawę. Narzeczony jeszcze nie wie. Trawa też udaje, że nie wie.',
      'Pan ma oko? Ja mam pusty palec i dwie godziny do kolacji z teściową.'
    ],
    zg: ['Poszukam', 'To nie mój dział'],
    async run(f, z) {
      const q = (f.cel = punkt(z.p, 14, 48));
      let k = 0;
      spota(f, {
        x: q.x,
        z: q.z,
        r: 2.6,
        pri: 5,
        label: 'Podnieś pierścionek',
        fn: () => {
          k = 1;
        }
      });
      await f.until(() => {
        const d = dist(G.p, q);
        f.obj = `Szukaj pierścionka w okolicy parku. ${d > 45 ? 'Lodowato' : d > 28 ? 'Zimno' : d > 16 ? 'Letnio' : d > 8 ? 'Ciepło' : 'Gorąco, patrz pod nogi'}`;
        if (d > 170) fail(f, 'Odszedłeś za daleko, ktoś inny miał lepsze oko');
        return k;
      });
      if (
        (await ask(me, 'Pierścionek. Złoty, z oczkiem. Oczko patrzy na mnie z wyrzutem, na zapas.', [
          'Oddaj Krystynie',
          { t: 'Zanieś paserowi Pod Bykiem', s: '140 zł od ręki' }
        ])) === 1
      ) {
        await f.spot('Zanieś pierścionek paserowi', PL.bar.door, 'Wejdź od podwórza', 2.6);
        cash(140, 'paser');
        xp('skr', 8);
        return 'paser';
      }
      await wroc(f, z, 'Oddaj pierścionek');
      if (
        await ask(
          z.n,
          'Boże, jest! Kolacja uratowana, teściowa niestety też przyjdzie. Ile jestem winna?',
          [{ t: 'Nic. Proszę mnie polecać', s: 'miasto to zapamięta' }, { t: 'Znaleźne, 60 zł' }],
          z
        )
      ) {
        cash(60, 'znaleźne');
        return 'znalezne';
      }
      town(5);
      return 'oddal';
    },
    w: { oddal: [1, 'oddałeś pierścionek za dobre słowo'], znalezne: [1, 'oddałeś pierścionek za znaleźne'], paser: [-1, 'pierścionek poszedł do pasera'] },
    dobrze: {
      hi: 'Ślub jest w sobotę! Zaproszenia trzeba roznieść, a listonosz się na nas obraził. Pomoże pan?',
      run: (f, z) => zbierz(f, z, 'Zbierz kwiaty do bukietu ślubnego', 'Zerwij kwiaty', 4, 70)
    },
    zle: z =>
      pretensje(
        z,
        'Byłam w barze. Na ladzie leżał mój pierścionek. Kosztował czterysta i miał naklejkę „okazja”. Zna pan kogoś, kto znajduje cudze rzeczy?',
        140,
        obmowa
      )
  },
  {
    id: 'list',
    n: 'Olek, maturzysta',
    t: 'List miłosny',
    h: [15, 23],
    o: m('#3a4a60', { hat: 'none', hair: '#4a3420', fat: 0.92 }),
    gdzie: () => at(P.liceum.door, 5, 4),
    hi: [
      'Napisałem list do Danuty. Jedenaście stron. Jej ojciec stoi pod domem i sprawdza korespondencję osobiście.',
      'Pan wygląda na kogoś, kto umie dostarczyć wiadomość i nie zajrzeć do środka.'
    ],
    zg: ['Daj ten list', 'Napisz telegram'],
    async run(f, z) {
      const d = drzwi(z.p, 70, 200),
        o = { ...m('#33302a', { fat: 1.2, must: 1 }), hat: 'none' },
        tx = -d.nz,
        tz = d.nx,
        pt = [1, -1].map(i => W.nearFree(d.x + d.nx * 3 + tx * 7 * i, d.z + d.nz * 3 + tz * 7 * i)),
        a = postac(f, o, { x: pt[0][0], z: pt[0][1] }, 'Ojciec Danuty', { ghost: 0 });
      let sus = 0,
        k = 0,
        i = 0,
        pz = 0;
      a.script = (q, dt) => {
        if (q.follow(1.4, dt) && (pz -= dt) < 0) {
          pz = 3;
          i ^= 1;
          q.path = W.gridPath(q.x, q.z, ...pt[i]);
        }
        sus = clamp(sus + (q.sees(G.p, 13, 0.95) * (G.p.vis > 0.35 ? 1.3 : 0.5) * (G.p.cr ? 0.6 : 1) - 0.12) * dt, 0, 1.1);
      };
      a.lab = 'Ojciec Danuty: zagadaj';
      a.fn = async () => {
        try {
          const c = await ask(
            a.name,
            'Do kogo? Danuta się uczy. Do trzydziestki.',
            [{ t: 'Zagadaj go' }, { t: 'Daj mu ten list', s: 'zapłaci 50 zł za czujność' }, 'Nic, spaceruję'],
            a
          );
          if (c === 1) k = 'ojciec';
          if (c === 0) {
            const r = await social(a, 'Proszę mówić. Mam czas i widły.', {
              price: 60,
              bluff: 'Podaj się za inkasenta z gazowni',
              look: ['kombinezon', 'garnitur']
            });
            if (r === 'betrayed') sus = 2;
            else if (r) {
              a.script = null;
              a.fn = null;
              a.yaw = Math.atan2(-d.nx, -d.nz) + Math.PI;
              sus = -9;
              toast('Ojciec idzie sprawdzić gazomierz. Droga wolna.');
              a.path = [];
              const [x, y] = W.nearFree(d.x + tx * 26, d.z + tz * 26);
              a.script = (q, dt) => {
                if (!q.path.length && dist(q, { x, z: y }) > 3) q.path = W.gridPath(q.x, q.z, x, y);
                q.follow(2, dt);
              };
            }
          }
        } catch {}
      };
      spota(f, {
        x: d.x,
        z: d.z,
        r: 2.2,
        pri: 5,
        label: 'Wsuń list pod drzwi',
        fn: () => {
          k ||= 'ok';
        }
      });
      f.goal('', d);
      await f.until(() => {
        f.obj = `Dostarcz list Danucie. ${sus < -1 ? 'Droga wolna' : `Czujność ojca: ${(clamp(sus, 0, 1) * 100) | 0}%`}`;
        return k || sus > 1;
      });
      if (!k) {
        if (
          await ask(a.name, 'Stać! Co tam za pazuchą? Listonosz przychodzi rano i jest niższy.', ['Oddaj list', { t: 'Zjedz list', s: 'jedenaście stron' }], a)
        ) {
          G.p.hp = Math.max(20, G.p.hp - 15);
          await wroc(f, z, 'Wyznaj prawdę');
          await lines(z, [
            [0, 'Zjadł pan? Całość?'],
            [1, 'Od „Najdroższa” do „post scriptum”. Mocny styl. Trochę suchy.'],
            [0, 'Suchy? Przepisywałem trzy razy!']
          ]);
          town(2);
          return 'zjadl';
        }
        k = 'ojciec';
      }
      if (k === 'ojciec') {
        cash(50, 'od ojca');
        toast('Ojciec czyta na głos. Z podziałem na role.');
        return 'ojciec';
      }
      xp('skr', 25);
      await wroc(f, z, 'Powiedz Olkowi');
      await lines(z, [
        [0, 'I co? Wzięła? Czytała? Uśmiechnęła się chociaż?!'],
        [1, 'Zapaliła światło. Prąd kosztuje, czyli czyta.']
      ]);
      cash(35, 'z kieszonkowego');
      town(3);
      return 'ok';
    },
    w: { ok: [1, 'list trafił do Danuty'], zjadl: [1, 'zjadłeś list, żeby go nie oddać'], ojciec: [-1, 'list przeczytał ojciec'] },
    dobrze: {
      hi: 'Danuta odpisała! Jedno słowo: „Może”. Mam spotkanie za kamienicą. Postoi pan na czatach?',
      run: (f, z) => czaty(f, z, punkt(z.p, 25, 60), 60)
    },
    zle: z => pretensje(z, 'Jej ojciec czytał mój list w kolejce po mięso. Bisowali. Mam teraz publiczność, ale nie mam Danuty.', 60, obmowa)
  },
  {
    id: 'maz',
    n: 'Wanda Podejrzliwa',
    t: 'Mąż po godzinach',
    h: [17, 23],
    o: w('#4a4a58', { fat: 1.12 }),
    gdzie: () => at(PL.krawiec.door, 7, 5),
    hi: [
      'Mój Rysio od miesiąca wraca o jedenastej i pachnie pastą do podłóg. Chcę wiedzieć, czyich podłóg.',
      'Mąż mówi, że ma nadgodziny. Zakład zamknęli w maju. Pójdzie pan za nim?'
    ],
    zg: ['Pójdę za nim', 'Lepiej nie wiedzieć'],
    async run(f, z) {
      const r0 = at(PL.bar.door, 6, 6),
        c = P.karol.door,
        r = postac(f, m('#3c3a44', { must: 1, hat: 'fedora' }), r0, 'Rysio', { ghost: 1 });
      await f.go('Rysio wychodzi z baru Pod Bykiem. Znajdź go.', r, 22);
      r.path = W.gridPath(r.x, r.z, c.x, c.z);
      let sus = 0,
        lost = 0,
        pz = 0;
      toast('Trzymaj dystans. Rysio ogląda się częściej niż ma powody.');
      r.script = (a, dt) => {
        if (pz > 0) {
          pz -= dt;
          a.v = 0;
          a.yaw += dt * 2.2;
        } else {
          a.follow(2, dt);
          if (Math.random() < dt * 0.1) pz = 2;
        }
        const d = dist(a, G.p);
        sus = Math.max(0, sus + (a.sees(G.p, 26, 0.9) * (G.p.vis > 0.3 ? 1 : 0.35) * (G.p.cr ? 0.6 : 1) * 0.55 + (d < 5 ? 0.6 : 0) - 0.08) * dt);
        lost = d > 50 ? lost + dt : 0;
      };
      f.goal('', r);
      await f.until(() => {
        f.obj = `Śledź Rysia. Czujność: ${Math.min(100, (sus * 100) | 0)}%${lost > 1 ? '. Znika za rogiem!' : ''}`;
        if (lost > 8) fail(f, 'Zgubiłeś Rysia. Pachniało pastą i tyle');
        return sus > 1 || dist(r, c) < 3.5 || !r.path.length;
      });
      r.script = null;
      r.path = [];
      if (sus > 1) {
        const [ok, pc] = szansa(gadka(0.45)),
          q = await ask(
            'Rysio',
            'Panie, albo mnie pan okradnij, albo się przedstaw. Bo ja mam o ósmej zajęcia.',
            [
              { t: 'Powiedz, kto cię przysłał', s: 'prawda' },
              { t: 'Podaj się za wielbiciela tańca', s: pc }
            ],
            r
          );
        if (q === 1 && !ok) fail(f, 'Rysio wskoczył do bramy, której nie było na planie');
      } else xp('skr', 30);
      await lines({ n: 'Rysio', o: r.o }, [
        [0, 'Kurs tanga. W salce przy kościele. Na dwudziestą rocznicę. Wanda zawsze chciała, a ja mam dwie lewe nogi i obie do kaftana.'],
        [1, 'Miesiąc pan to ukrywa?'],
        [0, 'Dwadzieścia lat ukrywam, że jej słucham.']
      ]);
      const q = await ask(me, 'Niewierny mąż zdradza żonę z tangiem. Nie mam na to osobnej stawki.', [
        'Zachowaj sekret, uspokój Wandę',
        'Powiedz Wandzie wszystko',
        { t: 'Wystaw Rysiowi fakturę za milczenie', s: '90 zł' }
      ]);
      if (q === 2) {
        cash(90, 'faktura za milczenie');
        return 'szantaz';
      }
      await wroc(f, z);
      if (q === 0) {
        await lines(z, [
          [0, 'I co? Blondynka czy brunetka?'],
          [1, 'Nadgodziny. Społeczne. Bardzo dużo stania na palcach.'],
          [0, 'Mój Rysio? Społecznie? No to może jednak jestem szczęśliwa.']
        ]);
        cash(60, 'honorarium');
        town(4);
        return 'sekret';
      }
      await lines(z, [
        [0, 'Tango? Rysio? On się potyka o wzór na dywanie.'],
        [0, 'I teraz muszę udawać zaskoczoną. Dziękuję panu bardzo. Zepsute, ale prawdziwe.']
      ]);
      cash(80, 'honorarium');
      return 'prawda';
    },
    w: {
      sekret: [1, 'zachowałeś tajemnicę tanga'],
      prawda: [1, 'zepsułeś Rysiowi niespodziankę'],
      szantaz: [-1, 'wziąłeś pieniądze od Rysia, a Wandzie nie powiedziałeś nic']
    },
    dobrze: {
      hi: 'Rysio zatańczył. Złamał tylko jedno krzesło. Robimy przyjęcie i brakuje jednej czystej. Pan ma dojścia?',
      run: (f, z) => kup(f, z, 'wodka', 1, 130, 'Przynieś Wandzie butelkę czystej')
    },
    zle: z =>
      pretensje(
        z,
        'Rysio ma w portfelu dziurę na dziewięćdziesiąt złotych i pokwitowanie: „za milczenie”. Charakter pisma mam z naszej umowy. Pańskiej.',
        90,
        osilek('Brat Wandy')
      )
  },
  {
    id: 'dlug',
    n: 'Kutwa, pożyczki od ręki',
    t: 'Odzyskany dług',
    h: [8, 20],
    gdy: () => s().town < 60,
    o: m('#2a2f3a', { hat: 'fedora', hatC: '#1d2028', long: 1, fat: 0.92 }),
    gdzie: () => at(PL.poczta.door, 6, 5),
    hi: [
      'Lolek Szpryca wisi mi trzysta złotych. Pożyczka była na chwilę, chwila minęła w kwietniu.',
      'Udzielam pożyczek w piętnaście minut. Odzyskuję w piętnaście tygodni. Skróci mi pan ten drugi termin?'
    ],
    zg: ['Znajdę Lolka', 'Sam go sobie goń'],
    async run(f, z) {
      const l = postac(f, m('#5a4a30', { fat: 0.94 }), punkt(z.p, 60, 130), 'Lolek Szpryca', { ghost: 1 });
      let run = 0,
        t = 0,
        far = 0;
      const nowa = () => {
        const n = punkt(l, 60, 120);
        l.path = W.roadPath(W.nearNode(l.x, l.z), W.nearNode(n.x, n.z))
          .slice(1)
          .map(k => [W.nodes[k].x, W.nodes[k].z]);
      };
      l.script = (a, dt) => {
        const d = dist(a, G.p);
        if (!run) {
          a.v = 0;
          if (d < (G.p.cr ? 1.5 : 9) && W.los(a.x, a.z, G.p.x, G.p.z)) {
            run = 1;
            toast('„O, windykacja!” Lolek bierze nogi za pas');
            nowa();
          }
          return;
        }
        t += dt;
        if (!a.path.length) nowa();
        a.follow(t < 7 ? 5.4 : t < 16 ? 4.5 : 3.4, dt);
        far = d > 75 ? far + dt : 0;
      };
      toast('Podkradnij się w kucki albo przygotuj na bieg (Shift). Lolek szybko się męczy.');
      f.goal('', l);
      await f.until(() => {
        f.obj = run ? 'Goń Lolka! Zaraz dostanie zadyszki.' : 'Znajdź Lolka Szprycę i podejdź tak, żeby nie uciekł';
        if (far > 6) fail(f, 'Lolek uciekł. Buty miał też na kredyt');
        return dist(G.p, l) < 2 && !G.p.car;
      });
      l.script = null;
      l.path = [];
      xp(run ? 'walka' : 'skr', 20);
      const [ok, pc] = szansa(gadka(0.5)),
        r = await ask(
          'Lolek Szpryca',
          `${run ? 'Czekaj pan… tylko… złapię… oddech. ' : 'O matko, pan znikąd! '}Mam trzysta, ale to na buty dla małej. Zima idzie szybciej niż ja.`,
          [
            'Zabierz trzysta dla Kutwy',
            { t: 'Wymyśl z Lolkiem raty i sprzedaj je Kutwie', s: pc },
            { t: 'Weź stówę dla siebie, powiedz, że uciekł', s: 'nikt nie musi wiedzieć' }
          ],
          l
        );
      if (r === 2) {
        cash(100, 'od Lolka');
        return 'kant';
      }
      await wroc(f, z, r ? 'Przedstaw plan spłaty' : 'Oddaj dług');
      if (r === 0) {
        await lines(z, [[0, 'Trzysta. Co do grosza. Odsetki spiszę na straty moralne. Jego.']]);
        cash(120, 'prowizja');
        town(-2);
        return 'twardo';
      }
      if (ok) {
        await lines(z, [
          [0, 'Trzydzieści rat po dziesięć? Bez procentu? To jest działalność charytatywna.'],
          [1, 'To brzmi jak ORS, tylko bez zaświadczenia z zakładu. Ludzie będą walić drzwiami.'],
          [0, '„Na raty, bez żyrantów, u Kutwy”. Pan jest potworem. Biorę.']
        ]);
        cash(70, 'za pomysł');
        town(6);
        xp('gadka', 20);
        return 'raty';
      }
      await lines(z, [[0, 'Raty? U mnie? To ja dołożę ostatnią pana premię do jego długu.']]);
      town(3);
      cash(20, 'na odczepne');
      return 'raty';
    },
    w: { twardo: [1, 'przyniosłeś Kutwie całe trzysta'], raty: [1, 'załatwiłeś Lolkowi raty'], kant: [-1, 'wziąłeś stówę od Lolka i skłamałeś'] },
    dobrze: {
      hi: 'Raty chodzą jak ciepłe bułki. Potrzebuję kogoś, kto rozniesie umowy. Drobny druk jest z drugiej strony.',
      run: (f, z) => kurier(f, z, 'Dostarcz umowę kredytową', 85)
    },
    zle: z =>
      pretensje(
        z,
        'Lolek przyszedł sam. Z dwiema stówami i historią o panu, który wziął trzecią. Lubię historie. Szczególnie te z nazwiskiem.',
        130,
        osilek('Windykator Kutwy')
      )
  },
  {
    id: 'podwozka',
    n: 'Kazik, prawie ojciec',
    t: 'Rodzimy!',
    h: [17, 8],
    o: m('#38342c', { hat: 'none', hair: '#2a1a10' }),
    gdzie: () => at(PL.pokoj.door, -9, 8),
    hi: [
      'Rodzimy! To znaczy żona rodzi. Ja mdleję. Szwagier zostawił Syrenę, ale nie zostawił szwagra!',
      'Pan prowadzi? Bo ja umiem tylko w teorii, a dziecko chce praktyki!'
    ],
    zg: ['Wsiadajcie do auta', { t: 'Biegnę zadzwonić po karetkę', s: 'poczta jest niedaleko' }, 'Powodzenia, Kaziku'],
    nie: 2,
    async run(f, z, r) {
      const zo = w('#7a5a5a', { hat: 'none', hair: '#5a3a1c', fat: 1.4 }),
        sz = P.szpital.door;
      if (r === 1) {
        const p = PL.poczta.door,
          t0 = G.time,
          T = 75;
        f.mk = [p];
        let k = 0;
        spota(f, {
          x: p.x,
          z: p.z,
          r: 2.6,
          pri: 5,
          label: 'Dzwoń po karetkę',
          fn: () => {
            k = 1;
          }
        });
        await f.until(() => {
          const l = T - (G.time - t0);
          f.obj = `Biegnij na pocztę, tam jest telefon (${l | 0} s)`;
          if (l < 0) fail(f, 'Za długo. Kazik zemdlał na telefon');
          return k;
        });
        const ok = [0, 1, 2];
        let e = 0;
        for (let i = 0; i < 3; i++)
          if ((await ask('Telefonistka Irena', IVR[i][0], IVR[i][1], { o: w('#3c4a48', { hat: 'none', hair: '#5a3a1c' }) })) !== ok[i]) e++;
        if (e > 1) fail(f, 'Połączono pana z działem reklamacji. Przyjmują do piętnastej');
        await wroc(f, z, 'Powiedz, że karetka jedzie');
        await lines(z, [
          [0, e ? 'Przyjechali z wiadrem i drabiną, ale przyjechali!' : 'Już są! Mówili, że zgłoszenie było wzorowe. Wszystkie rubryki!'],
          [0, 'Chłopak. Trzy osiemset. Ja też już oddycham.']
        ]);
        town(4);
        cash(30, 'na szczęście');
        return 'karetka';
      }
      const c = auto(f, 'syrena', z.p),
        a = postac(f, zo, { x: c.x + 2, z: c.z + 1 }, 'Żona Kazika', { ghost: 1, leader: G.p });
      a.name = 'Żona Kazika';
      const wozi = () => {
        const q = G.p.car;
        return q && !['rower', 'motor', 'ciagnik', 'furmanka'].includes(q.type) && (a.inCar || q === c) ? q : null;
      };
      f.goal('Wsiądź do auta razem z żoną Kazika. Syrena szwagra stoi obok', c);
      await f.until(() => {
        if (G.p.car && !wozi() && !(f.nie > G.time)) {
          f.nie = G.time + 7;
          toast(dist(a, G.p) > 14 ? 'Żona Kazika została z tyłu. Podjedź po nią' : 'Tym jej nie zawieziesz. Potrzebne auto z siedzeniem', 4000);
        }
        return wozi();
      });
      const pj = W.podjazd(sz),
        T = dist(G.p, sz) / 6 + 60,
        t0 = G.time;
      let q0 = wozi(),
        hp = q0.hp,
        kara = 0;
      f.mk = [pj];
      toast('Szpital jest zaznaczony. Prowadzą żółte strzałki, zegar już tyka', 5000);
      const kw = ['„Dziury pan zbiera?!”', '„To nie karuzela!”', '„Jeszcze raz tak skręcisz, a nazwę go po tobie!”'];
      const zd = await f.until(() => {
        const l = T - kara - (G.time - t0),
          q = wozi(),
          d = Math.min(dist(G.p, sz), dist(G.p, pj));
        f.mk = [q ? pj : dist(G.p, pj) < 45 || dist(G.p, sz) < 45 ? sz : a];
        if (q && q !== q0) {
          q0 = q;
          hp = q.hp;
        }
        f.obj = `${!q ? (d < 45 ? 'Zaprowadź ją pod drzwi szpitala' : 'Wróć z nią do auta') : d < 26 ? 'Zatrzymaj się przed szpitalem' : 'Do szpitala, szybko i miękko'} (${Math.max(0, l | 0)} s)`;
        if (q && q.hp < hp - 5) {
          hp = q.hp;
          kara += 8;
          toast(pickR(kw) + ' −8 s');
        }
        if (q && q.hp <= 0) fail(f, 'Auto oddało ducha. Kazik też był blisko');
        if (!q && dist(a, G.p) > 60) fail(f, 'Zostawiłeś rodzącą na ulicy. Zabrał ją przejezdny');
        return l < 0 ? 2 : q ? (W.podDrzwiami(q, sz, 16) && Math.abs(q.v) < 1.6 ? 1 : 0) : dist(G.p, sz) < 7 || dist(G.p, pj) < 7 ? 1 : 0;
      });
      a.leader = null;
      if (a.inCar) {
        a.inCar = 0;
        a.m.visible = true;
        [a.x, a.z] = W.nearFree(G.p.x + Math.cos(G.p.yaw) * 2, G.p.z - Math.sin(G.p.yaw) * 2);
      }
      if (zd === 1) {
        a.script = (q, dt) => {
          if (q.step(sz.x, sz.z, 3, dt)) q.v = 0;
        };
        toast('Pielęgniarka już czeka w drzwiach');
        let t = G.time;
        await f.until(() => dist(a, sz) < 1.6 || G.time - t > 9);
        a.kill();
      }
      xp('jazda', 30);
      if (zd === 2) {
        await lines({ n: 'Żona Kazika', o: zo }, [
          [0, 'Za późno. Już jest. Dziewczynka. Na tylnym siedzeniu Syreny.'],
          [1, 'Gratuluję. Pasażerów więcej, kurs ten sam.'],
          [0, 'Dam jej Syrena na drugie. I pana nie zaproszę na chrzciny.']
        ]);
        town(2);
        return 'auto';
      }
      await lines(z, [
        [0, 'Zdążyliśmy! Lekarz mówi, że jeszcze pół godziny. To co ja mam teraz robić?!'],
        [1, 'Mdleć, Kaziku. Po kolei.']
      ]);
      cash(60, 'na benzynę i szczęście');
      town(5);
      return 'zdazyl';
    },
    w: {
      zdazyl: [1, 'dowiozłeś rodzącą na czas'],
      karetka: [1, 'przebrnąłeś przez centralę i ściągnąłeś karetkę'],
      auto: [-1, 'dziecko urodziło się w Syrenie szwagra']
    },
    dobrze: {
      hi: 'Mały ma na imię Zenon. Po panu. Pieluch w sklepach nie ma, ale pięć szmatek by nas uratowało.',
      run: (f, z) => kup(f, z, 'szmatka', 5, 60, 'Zdobądź pięć szmatek (Delikatesy albo apteka)')
    },
    zle: z =>
      pretensje(
        z,
        'Szwagier zobaczył tapicerkę. Szwagier jest rzeźnikiem i mówi, że takiego widoku nie miał. Kto zapłaci za pranie?',
        80,
        osilek('Szwagier Kazika')
      )
  },
  {
    id: 'kot',
    n: 'Leokadia od kaplicy',
    t: 'Major zaginął',
    h: [6, 20],
    o: w('#3c4a48', { scarf: '#c9c0a4', fat: 1.05 }),
    gdzie: () => at(P.kaplica.door, 6, 5),
    hi: [
      'Zaginął mój Major. Szary, biały krawat, stopień oficerski. Nie reaguje na „kici”, reaguje na smalec.',
      'Kot mi uciekł. Kartki rozwiesiłam, ale deszcz mi wszystkie zmył.'
    ],
    zg: ['Znajdę Majora', 'Koty wracają same'],
    async run(f, z) {
      const a = kot(f, punkt(z.p, 28, 65), '#6a6c70', '#d8d4c8'),
        b = kot(f, punkt(z.p, 28, 65), '#5c5a56', '#4a4844');
      f.cel = a;
      f.cel2 = b;
      let k = 0,
        tr = null,
        sm = 0,
        last = G.time;
      spota(f, {
        get x() {
          return a.x;
        },
        get z() {
          return a.z;
        },
        r: 1.6,
        pri: 6,
        label: 'Weź Majora na ręce',
        fn: () => {
          k = 'major';
        }
      });
      spota(f, {
        x: b.x,
        z: b.z,
        r: 1.8,
        pri: 5,
        label: 'Weź tego drugiego kota (bez krawata)',
        fn: () => {
          k = 'inny';
        }
      });
      spota(f, {
        get x() {
          return G.p.x;
        },
        get z() {
          return G.p.z;
        },
        r: 1,
        pri: 4,
        when: () => has('chleb') && !sm && dist(G.p, a) < 24,
        label: 'Połóż chleb ze smalcem',
        fn: () => {
          give('chleb', -1);
          sm = { x: G.p.x, z: G.p.z };
          toast('Zapach smalcu rozchodzi się szybciej niż plotka');
        }
      });
      toast('Major ucieka przed krokami. Podejdź w kucki albo zwab go chlebem ze smalcem.', 6000);
      f.mk = [a, b];
      await f.until(() => {
        const dt = Math.min(0.1, G.time - last);
        last = G.time;
        const d = dist(a, G.p);
        if (sm) tr = dist(a, sm) > 0.5 ? [sm.x, sm.z] : null;
        else if (!tr && d < 8 && !(G.p.cr && G.p.v < 2.2)) {
          const q = punkt(a, 10, 28);
          tr = [q.x, q.z];
          S.tick?.(0.4);
        }
        a.v = tr ? (sm ? 2.5 : 6) : 0;
        if (tr) {
          const dx = tr[0] - a.x,
            dz = tr[1] - a.z,
            l = Math.hypot(dx, dz);
          if (l < 0.4) tr = null;
          else {
            const q = Math.min(l, a.v * dt);
            a.x += (dx / l) * q;
            a.z += (dz / l) * q;
            a.yaw = Math.atan2(dx, dz);
          }
        }
        a.sync();
        f.mk[0] = { x: a.x, z: a.z };
        f.obj = sm
          ? 'Major idzie za nosem. Weź go na ręce.'
          : d < 14 && !G.p.cr
            ? 'Major strzyże uszami. Zwolnij i przykucnij (Ctrl).'
            : 'Znajdź Majora: szary kot z białym krawatem';
        if (d > 240) fail(f, 'Major złożył meldunek beze mnie');
        return k;
      });
      const t = k === 'major' ? a : b;
      t.m.visible = false;
      await wroc(f, z, 'Zanieś kota');
      if (k === 'major') {
        await lines(z, [
          [0, 'Major! Gdzieś ty był, ty dezerterze!'],
          [1, 'Prowadził działania w terenie.']
        ]);
        cash(25, 'ze skarpety');
        town(5);
        xp('skr', 15);
        return 'major';
      }
      await lines(z, [[0, 'Trochę urósł. I zgubił krawat. I ma inne oczy. Ale w tym wieku każdy się zmienia.']]);
      cash(25, 'ze skarpety');
      return 'inny';
    },
    w: { major: [1, 'przyniosłeś Majora'], inny: [-1, 'przyniosłeś jakiegoś kota'] },
    dobrze: {
      hi: 'Major schudł od przygód. Trzeba mu trzech chlebów ze smalcem. Mnie wystarczy, że pan zje jeden ze mną.',
      run: async (f, z) => {
        await kup(f, z, 'chleb', 3, 50, 'Przynieś trzy chleby ze smalcem');
        G.p.hp = 100;
      }
    },
    zle: z => pretensje(z, 'Prawdziwy Major wrócił wczoraj. Teraz mam dwóch i ten drugi go nie salutuje. Jeden jest pana. Z wyżywieniem.', 45, obmowa)
  },
  {
    id: 'zdjecie',
    n: 'Zofia z kolejki',
    t: 'Szynka, której nie było',
    h: [16, 23],
    gdy: () => s().town > -20,
    o: w('#6a5a44', { scarf: '#3a4a60' }),
    gdzie: () => at(PL.mhd.door, 8, 6),
    hi: [
      'Stoję po szynkę od wtorku. Szynki nie ma. A kierownik co wieczór coś niesie na zamek i to coś ma kość.',
      'Potrzebuję zdjęcia kierownika z szynką. Bez zdjęcia to plotka, ze zdjęciem to skarga.'
    ],
    zg: ['Zrobię zdjęcie', 'Lubię mięso bez twarzy'],
    async run(f, z) {
      const moj = has('aparat');
      if (!moj) {
        give('aparat');
        f.clean.push(() => {
          if (s().m < 3) give('aparat', -1);
        });
        toast('Zofia pożycza ci Druha po mężu');
      }
      s().film = Math.max(3, s().film);
      s().photos = s().photos.filter(q => q !== 'szynka');
      PHN.szynka = 'Kierownik i szynka';
      const k0 = at(P.zamek.door, -13, -9),
        a = postac(f, m('#c9c4b6', { hat: 'none', hair: '#55504a', fat: 1.22, must: 1 }), k0, 'Kierownik Delikatesów');
      let k = 0;
      const T = {
        id: 'szynka',
        a,
        y: 1.3,
        r: 20,
        on: () => {
          k ||= 'foto';
        }
      };
      photoT.push(T);
      f.clean.push(() => {
        const i = photoT.indexOf(T);
        if (i >= 0) photoT.splice(i, 1);
      });
      f.cel = a;
      a.lab = 'Kierownik: zagadaj o szynkę';
      a.fn = async () => {
        try {
          const [ok, pc] = szansa(gadka(0.4)),
            c = await ask(
              a.name,
              'Jaka szynka? To jest… teczka. Wędzona.',
              [{ t: 'Sprzedaj mu spokój', s: '110 zł' }, { t: 'Nakłoń go, żeby otworzył sprzedaż', s: pc }, 'Nic, ładna teczka'],
              a
            );
          if (c === 0) k = 'kierownik';
          if (c === 1) {
            if (ok) k = 'sumienie';
            else {
              a.fn = null;
              toast('„Proszę złożyć pismo. W trzech egzemplarzach i na czczo.”');
            }
          }
        } catch {}
      };
      f.goal('Kierownik stoi pod zamkiem. Sfotografuj go z szynką (C) albo zagadaj.', a);
      await f.until(() => k);
      if (k === 'kierownik') {
        cash(110, 'za nieostrość');
        return k;
      }
      if (
        k === 'foto' &&
        (await ask(me, 'Ostre. Widać kierownika, szynkę i brak wstydu. Kto zapłaci więcej?', [
          'Zanieś Zofii',
          { t: 'Odsprzedaj kierownikowi', s: '150 zł' }
        ])) === 1
      ) {
        await f.spot('Sprzedaj kierownikowi jego portret', a, 'Zaproponuj odbitkę', 3.2);
        cash(150, 'za odbitkę i kliszę');
        return 'kierownik';
      }
      await wroc(f, z, k === 'foto' ? 'Zanieś zdjęcie' : 'Przekaż dobrą nowinę');
      if (k === 'foto') {
        await lines(z, [
          [0, 'Piękne. Wyślę do gazety, do rady i do jego matki. W tej kolejności.'],
          [0, 'A panu szynka się należy. Plasterek. Nie bądźmy zachłanni.']
        ]);
        cash(55, 'zrzutka kolejki');
        town(6);
        xp('foto', 12);
        return 'foto';
      }
      await lines(z, [[0, 'Rzucił szynkę do sprzedaży! Sam! Płakał przy krojeniu.']]);
      cash(40, 'zrzutka kolejki');
      town(8);
      return 'sumienie';
    },
    w: {
      foto: [1, 'zdjęcie z szynką trafiło do Zofii'],
      sumienie: [1, 'przemówiłeś kierownikowi do sumienia'],
      kierownik: [-1, 'sprzedałeś się za cenę szynki']
    },
    dobrze: {
      hi: 'Mamy teraz komitet kolejkowy. Lista, dyżury, nawet skarbnik jest. Trzeba stać na czatach, jak będziemy pisać listę.',
      run: (f, z) => czaty(f, z, at(PL.mhd.door, -8, 14), 75)
    },
    zle: z =>
      pretensje(
        z,
        'Kierownik kupił nową wagę i opowiada, jaki ma dobry kontakt z fotografem. Kolejka już wie, który to fotograf. Kolejka ma trzydzieści osób.',
        100,
        obmowa
      )
  },
  {
    id: 'przemyt',
    n: 'Gruby Olo',
    t: 'Meble, które chlupią',
    h: [20, 5],
    gdy: () => wie('rob_przemyt'),
    o: m('#3a2c22', { fat: 1.3, hatC: '#1c1a18' }),
    gdzie: () => at(P.szpital.door, 12, 8),
    hi: [
      'Nysa stoi, meble stoją, tylko kierowca się położył. Do młyna. Po drodze jest kontrola. Kontrola też lubi meble.',
      'Szukam kierowcy. Praca zdalna: im dalej ode mnie, tym lepiej.'
    ],
    zg: ['Daj kluczyki', 'Nie lubię mebli'],
    async run(f, z) {
      const cel = at(P.mlyn.door, 8, 8),
        c = auto(f, 'nysa', z.p),
        R = W.roadPath(W.nearNode(c.x, c.z, 1), W.nearNode(cel.x, cel.z, 1), 1),
        n = W.nodes[R[Math.floor(R.length * 0.55)] ?? R.at(-1)],
        chk = { x: n.x, z: n.z };
      f.cel = chk;
      const ml = at(chk, 3, 3),
        mo = postac(f, C.MO, ml, 'Sierżant z lizakiem', { ghost: 1 }),
        mc = new Car('mo', chk.x + 5, chk.z + 5, 1, { keep: 1, parked: 1, nouse: 1 });
      if (mc.hit(mc.x, mc.z, 1)) mc.kill();
      else f.clean.push(() => mc.kill());
      f.goal('Wsiądź do Nysy z meblami', c);
      await f.until(() => G.p.car === c);
      let ok = 0,
        war = 0,
        st = 0;
      toast('Kontrola jest zaznaczona na mapie. Zatrzymaj się przed lizakiem albo znajdź objazd.', 6500);
      f.mk = [cel, chk];
      for (;;) {
        const e = await f.until(() => {
          if (c.hp <= 0) fail(f, 'Meble rozlały się po całej ulicy');
          if (G.p.car !== c && dist(G.p, c) > 40) fail(f, 'Porzuciłeś Nysę. Olo porzuci ciebie');
          const d = dist(c, chk),
            v = Math.abs(c.v);
          f.obj = `Dowieź meble do młyna. ${ok ? 'Kontrola za tobą' : d < 70 ? `Kontrola za ${d | 0} m` : 'Kontrola po drodze'}${G.stars ? '. Najpierw zgub MO' : ''}`;
          if (!ok && d < 32 && !war) {
            war = 1;
            toast('Lizak w górę: zatrzymaj się albo skręć');
          }
          if (!ok && G.p.car === c && d < 16 && v < 1.3) return 'stop';
          if (!ok && d < 9 && v > 6) return 'taran';
          return W.podDrzwiami(c, cel) && !G.stars && v < 2 ? 'cel' : 0;
        });
        if (e === 'cel') break;
        ok = 1;
        f.mk = [cel];
        if (e === 'taran') {
          st = 1;
          toast('Lizak pękł. Sierżant wpisuje go na twój rachunek');
          C.setStars(Math.max(2, G.stars));
          continue;
        }
        const [g, pc] = szansa(gadka(0.35)),
          r = await ask(
            mo.name,
            'Kontrola. Co wieziemy, że tak chlupie?',
            [
              { t: 'Pokaż lewą przepustkę', off: !has('przepustka') },
              { t: '„Szafa trzydrzwiowa. Bieszczadzka. Mokre drewno”', s: pc },
              { t: 'Opłata ekspresowa (80 zł)', off: s().money < 80, s: 'sierżant nie lubi kolejek' },
              { t: 'Sypnij Ola', s: 'nagroda 100 zł, spokój z MO' }
            ],
            mo
          );
        if (r === 3) {
          cash(100, 'nagroda obywatelska');
          C.setStars(0);
          C.exitCar(1);
          await C.fade(() => c.kill());
          return 'sypnal';
        }
        if (r === 2) cash(-80, 'opłata ekspresowa');
        if (r === 1 && !g) {
          toast('„Szafa? To niech pan ją otworzy.” Lepiej jedź!');
          C.setStars(Math.max(2, G.stars));
          st = 1;
        } else toast('„Szerokiej drogi. Proszę wypełnić ankietę.”');
      }
      cash(st ? 180 : 240, 'za meble');
      xp('jazda', 40);
      rep('mlyn', 6);
      if (G.p.car === c) C.exitCar(1);
      c.kill();
      return st ? 'halas' : 'cicho';
    },
    w: { cicho: [1, 'dowiozłeś meble po cichu'], halas: [1, 'dowiozłeś meble na sygnale'], sypnal: [-1, 'sypnąłeś Ola przy kontroli'] },
    dobrze: {
      hi: 'Klient zachwycony. Szafa weszła, wszyscy wyszli na czworakach. Teraz paczka, mała, ale ma się nie obijać.',
      run: (f, z) => kurier(f, z, 'Dostarcz „krzesło” w papierze', 140)
    },
    zle: z =>
      pretensje(
        z,
        'Dwie doby na dołku. Dali mi do podpisu, że jestem zadowolony z pobytu. A potem pokazali, kto mnie polecił.',
        200,
        osilek('Chłopak od mebli')
      )
  },
  {
    id: 'swiadek',
    n: 'Mecenas Tarnina',
    t: 'Świadek z odzysku',
    h: [8, 17],
    gdy: () => wie('rob_swiadek'),
    o: m('#26282e', { hat: 'fedora', hatC: '#1b1d22', scarf: '#26435a', fat: 0.94 }),
    gdzie: () => at(P.sad.door, -8, 7),
    hi: [
      'Mój świadek widział wszystko. Od wczoraj widział tylko deszcz. Pomoże mu pan odzyskać wzrok?',
      'Klient siedzi za cudzy rower. Świadek się rozmyślił. Ja się rozpłaczę, ale to kosztuje dodatkowo.'
    ],
    zg: ['Pogadam ze świadkiem', 'Sprawiedliwość ma dyżur'],
    async run(f, z) {
      const kol = pickR(['zielony', 'czerwony', 'czarny']),
        go = pickR(['siódma', 'ósma', 'dziewiąta']),
        typ = (Math.random() * 3) | 0;
      await lines(z, [[0, `Zapamiętaj pan, bo akta mi zjadła wilgoć. Rower był ${kol}, godzina ${go} wieczorem. Złodziej kulał, mój klient tańczy.`]]);
      const p = punkt(z.p, 60, 130),
        o = m('#4a4640', { must: 1, fat: 0.95 }),
        a = postac(f, o, p, 'Świadek Wątły'),
        b = postac(f, w('#5a4038'), at(p, 7, 6), 'Sąsiadka świadka');
      let k = 0,
        wsk = 0;
      const ch = [
        'Boi się. Odkąd dostał cegłę przez okno, śpi w hełmie.',
        'Honorowy. Trzeci raz oddał ten sam medal, bo mu się wydawał za duży.',
        'Liczy. On nawet pacierz odmawia z resztą.'
      ];
      b.lab = 'Sąsiadka: spytaj o świadka';
      b.fn = async () => {
        wsk = 1;
        await ask(b.name, 'Wątły? ' + ch[typ] + ' Proszę bardzo, konsultacja gratis.', ['Dziękuję'], b).catch(() => {});
      };
      const AR = [
          ['Mecenas załatwi panu ochronę. I szybę.', 'Człowiek siedzi za niewinność, a pan wie i śpi.', 'Za stawiennictwo jest dieta. I zwrot za bilet.'],
          ['Złodziej już wie, że pan milczy. Milczący jest następny.', 'Ojciec by pana zapytał, co pan zrobił.', 'Pan straci dniówkę, mecenas odda dwie.'],
          [
            'Po zeznaniach nikt pana nie tknie, będzie pan sławny.',
            'W tym mieście został jeden porządny świadek. To pan.',
            'Kto zeznaje, ten ma u sędziego pierwszeństwo w kolejce.'
          ]
        ],
        NO = ['Nie trafia to do mnie.', 'Ładnie pan mówi. Jak radio. Też wyłączam.', 'Proszę zostawić ulotkę.'],
        TAK = ['Hm. Tu mnie pan ma.', 'Tego mi nikt nie powiedział.', 'Żona mówiła to samo, ale pan krócej.'];
      a.lab = 'Przekonaj świadka';
      let zaj = 0;
      a.fn = async () => {
        if (zaj || k) return;
        zaj = 1;
        try {
          const [ok, pc] = szansa(0.35 + lvl('walka') * 0.1),
            c = await ask(
              a.name,
              'Ja nic nie widziałem. Było ciemno, padało, a w ogóle to mnie nie ma.',
              [
                { t: 'Przekonuj go po kolei', s: wsk ? 'wiesz już, co na niego działa' : 'najpierw warto spytać sąsiadkę' },
                { t: 'Zapłać za odzyskanie pamięci (120 zł)', off: s().money < 120 },
                { t: 'Nastrasz', s: pc },
                { t: 'Zostaw go. Sam zeznasz', s: 'pamiętasz szczegóły?' },
                'Przyjdę za chwilę'
              ],
              a
            );
          if (c === 1) {
            cash(-120, 'pamięć świadka');
            k = 'kupiony';
          }
          if (c === 2) {
            if (ok) k = 'strach';
            else {
              k = 'uciekl';
            }
          }
          if (c === 3) k = 'sam';
          if (c === 0) {
            let pt = 0;
            for (let i = 0; i < 3; i++) {
              const L = [0, 1, 2].sort(() => Math.random() - 0.5),
                r =
                  L[
                    await ask(
                      a.name,
                      i ? 'No i co z tego?' : 'To niech pan próbuje. Mam czas do obiadu.',
                      L.map(j => AR[i][j]),
                      a
                    )
                  ];
              if (r === typ) pt++;
              await ask(a.name, r === typ ? TAK[i] : NO[i], ['…'], a);
            }
            k = pt > 1 ? 'przekonany' : 'uciekl';
          }
        } catch {
        } finally {
          zaj = 0;
        }
      };
      f.goal('Znajdź świadka i przemów mu do pamięci. Obok kręci się sąsiadka, która wie o nim wszystko.', [a, b]);
      await f.until(() => k);
      a.fn = b.fn = null;
      if (k === 'uciekl') {
        toast('Świadek wyjechał do siostry. Siostry podobno nie ma.');
        if (await ask(me, 'Świadek przepadł. Zostaje jeszcze jeden. Nosi mój kapelusz.', ['Zeznam sam', 'Odpuść sprawę']))
          fail(f, 'Świadek przepadł, mecenas płacze za dopłatą');
        k = 'sam';
      }
      await f.spot('Mecenas czeka pod sądem', z.p, 'Wejdź na rozprawę', 3);
      if (k === 'sam') {
        const sd = { o: m('#141416', { hat: 'none', hair: '#77726a', must: 1, fat: 1.12 }) };
        let e = 0;
        const K = ['zielony', 'czerwony', 'czarny'],
          H = ['siódma', 'ósma', 'dziewiąta'];
        if (
          (await ask(
            'Sędzia Rokita',
            'Świadek widział rower. Jakiego koloru?',
            K.map(q => q[0].toUpperCase() + q.slice(1)),
            sd
          )) !== K.indexOf(kol)
        )
          e++;
        if (
          (await ask(
            'Sędzia Rokita',
            'O której?',
            H.map(q => q[0].toUpperCase() + q.slice(1)),
            sd
          )) !== H.indexOf(go)
        )
          e++;
        if ((await ask('Sędzia Rokita', 'A sprawca jak się poruszał?', ['Tanecznie', 'Kulał', 'Samochodem'], sd)) !== 1) e++;
        if (e) {
          cash(-60, 'grzywna za fantazję');
          await lines(z, [[0, 'Kolor pan pomylił, zegar pan pomylił. Klient dostał rok, ja dostałem migreny.']]);
          return 'fantazja';
        }
        xp('gadka', 40);
        cash(180, 'honorarium');
        await lines(z, [[0, 'Sam bym panu uwierzył, gdybym nie wiedział.']]);
        return 'sam';
      }
      await lines(z, [
        [
          0,
          {
            przekonany: 'Zeznał pięknie. Połowa sali płakała, druga połowa to był mój klient.',
            kupiony: 'Zeznał. Tylko czemu pytał sędziego, czy dostanie rachunek?',
            strach: 'Zeznał. Pod stołem, ale do protokołu.'
          }[k]
        ]
      ]);
      cash({ przekonany: 200, kupiony: 190, strach: 150 }[k], 'honorarium');
      town(k === 'przekonany' ? 5 : k === 'strach' ? -3 : 0);
      xp('gadka', 25);
      return k;
    },
    w: {
      przekonany: [1, 'świadek zeznał z przekonania'],
      kupiony: [1, 'świadek zeznał za pieniądze'],
      sam: [1, 'zeznałeś sam, bez zająknięcia'],
      strach: [-1, 'świadek zeznawał spod stołu'],
      fantazja: [-1, 'pomyliłeś kolor roweru przed sądem']
    },
    dobrze: {
      hi: 'Klient wolny. Wrócił po swój rower. Roweru nie ma, ale to już następna sprawa. Rozniesie pan wezwania?',
      run: async (f, z) => {
        await kurier(f, z, 'Doręcz wezwanie sądowe', 90);
        await kurier(f, z, 'Doręcz drugie wezwanie', 90);
      }
    },
    zle: z => pretensje(z, 'Sąd przysłał mi upomnienie. Za jakość świadków. Reklamację kieruję do dostawcy.', 110, donos)
  },
  {
    id: 'dziecko',
    n: 'Jadwiga, mama Jurka',
    t: 'Jurek na gigancie',
    h: [13, 21],
    o: w('#5a4038', { hat: 'none', hair: '#2a1a10' }),
    gdzie: () => at(P.ratusz.door, -9, 9),
    hi: ['Jurek wyszedł po chleb. Sześć lat, czapka z gazety. Chleb wrócił, Jurka nie ma.', 'Widział pan chłopca? Taki mały, z dużymi planami.'],
    zg: ['Znajdę Jurka', 'Dzieci wracają na kolację'],
    async run(f, z) {
      const i = (Math.random() * LM.length) | 0,
        zl = ((i + 1 + Math.random() * 3) | 0) % LM.length,
        L = [
          [LM[i][2], 'Kioskarz z rowerem'],
          [LM[i][3], 'Pani z siatką'],
          [LM[zl][2] + ' Chyba. Bo ja mam minus osiem.', 'Pan bez okularów']
        ].sort(() => Math.random() - 0.5),
        KW = L.map(([t, n], j) => {
          const a = postac(f, j % 2 ? w('#6a5a44') : m('#38342c'), punkt(z.p, 18, 55), n);
          a.lab = `Zapytaj o Jurka: ${n}`;
          a.fn = async () => {
            a.byl = 1;
            await ask(n, t, ['Dziękuję'], a).catch(() => {});
          };
          return a;
        });
      let zle = 0,
        k = 0;
      const t0 = G.time,
        wer = LM.map(([n, d], j) => {
          const p = d(),
            q = {
              x: p.x,
              z: p.z,
              r: 3.4,
              pri: 5,
              label: 'Rozejrzyj się za Jurkiem',
              fn: () => {
                if (j === i) k = 1;
                else {
                  zle++;
                  toast(pickR(['Pusto. Tylko gołąb, ale bez czapki.', 'Nikogo. Echo mówi, że też nikogo nie widziało.']));
                  rm();
                  q.x = 1e5;
                }
              }
            },
            rm = spota(f, q);
          return q;
        });
      f.cel = wer[i];
      await f.until(() => {
        const l = 330 - (G.time - t0),
          n = KW.filter(a => !a.byl);
        f.mk = n.length ? n : wer.filter(q => q.x < 1e4);
        f.obj = `${
          n.length
            ? 'Wypytaj przechodniów i zgadnij, dokąd poszedł Jurek'
            : 'Sprawdź: ' +
              LM.filter((_, j) => wer[j].x < 1e4)
                .map(q => q[0])
                .join(', ')
        } (${l | 0} s)`;
        if (l < 0) fail(f, 'Jurek wrócił sam i zdążył już opowiedzieć o tobie');
        if (zle > 2) fail(f, 'Trzy pudła. Jurka znalazł listonosz');
        return k;
      });
      const jo = { coat: '#6a3a2a', pants: '#2a2520', hat: 'none', hair: '#8a6a3a', long: 0, fat: 0.95 },
        p = at(G.p, 1.5, 1),
        j = postac(f, jo, p, 'Jurek', { ghost: 1 });
      j.m.scale.setScalar(0.68);
      const r = await ask(
        'Jurek',
        'Nie uciekłem. Jestem w delegacji. Wrócę, jak dostanę czekoladę i przeprosiny za szpinak.',
        [
          'Wracamy do mamy. Teraz',
          {
            t: has('czekolada') ? 'Masz czekoladę. Opowiadaj' : 'Najpierw po czekoladę do Delikatesów',
            s: has('czekolada') ? '' : '22 zł, sklep jest po drodze'
          }
        ],
        { o: jo }
      );
      f.prowadz(j, 'Jurka');
      if (r) {
        if (has('czekolada')) give('czekolada', -1);
        else {
          await f.spot('Kup Jurkowi czekoladę w Delikatesach', PL.mhd.door, 'Kup czekoladę dla Jurka', 2.6);
          cash(-Math.min(22, s().money), 'czekolada');
        }
        await lines({ n: 'Jurek', o: jo }, [[0, 'Dobra. Pan jest w porządku. Będę dla pana słuchał pod stołem. Dorośli nie sprawdzają pod stołem.']]);
      }
      await f.go('Odprowadź Jurka do mamy', z.p, 4, { foot: 1 });
      await lines(z, [
        [0, 'Jurek! Gdzie masz czapkę?!'],
        [1, 'Czapka zeznawała. Zostaje w aktach.']
      ]);
      town(r ? 7 : 4);
      cash(40, 'z portmonetki');
      xp('gadka', 15);
      return r ? 'czekolada' : 'dom';
    },
    w: { dom: [1, 'odprowadziłeś Jurka prosto do domu'], czekolada: [1, 'kupiłeś Jurkowi czekoladę i masz informatora'] },
    dobrze: {
      hi: 'Jurek założył biuro detektywistyczne. Zgubił wszystkie dowody. Pozbiera je pan? On zapłaci, ja dołożę.',
      run: async (f, z) => {
        await zbierz(f, z, 'Pozbieraj dowody Jurka', 'Podnieś dowód rzeczowy', 5, 65);
        G.reveal = G.time + 240;
        toast('Jurek wie, gdzie stoją milicjanci. Patrole widać na mapie (4 minuty)', 5000);
      }
    },
    zle: z => pretensje(z, 'Jurek mówi, że pan go zgubił drugi raz.', 40, obmowa)
  }
];
/* kolejne dni: drobne sprawy od starych znajomych */
const DROBNE = [
  ['Znowu pan! Drobiazg mam. Paczuszka, dwie ulice dalej. Pan patrzy na paczuszkę, nie na mnie, i idzie.', (f, z) => kurier(f, z, 'Dostarcz drobiazg', 50)],
  ['Wiatr mi rozniósł papiery. Trzy sztuki. Jedna ważna, nie wiem która.', (f, z) => zbierz(f, z, 'Pozbieraj papiery', 'Podnieś papier', 3, 45)],
  ['Potrzebne oczy na pięć minut. Pan ma dwa, mnie jedno drży.', (f, z) => czaty(f, z, punkt(z.p, 25, 55), 55)]
];

/* ---------- stan ludzi i wejście w rozmowę ---------- */
let akt = null;
export function stan(z) {
  const l = ludzie()[z.id],
    e = l?.e || 0;
  if (akt === z.id) return 'trwa';
  if (G.job || !inH(...z.h) || (z.gdy && !z.gdy() && !e)) return null;
  if (l && teraz() < l.od) return null;
  return !e ? 'nowe' : e === 1 ? (z.w[l.w]?.[0] < 0 ? 'zle' : 'dobrze') : l.u ? null : 'drobne';
}
/* do dziennika: znajomi, z którymi sprawa jeszcze się nie skończyła */
G.znajomi = () =>
  ZADANIA.filter(z => z.p && ludzie()[z.id]?.e === 1 && akt !== z.id).map(z => {
    const l = ludzie()[z.id],
      ile = l.od - teraz(),
      zle = z.w[l.w]?.[0] < 0;
    return {
      n: z.n,
      x: z.p.x,
      z: z.p.z,
      t: z.w[l.w]?.[1] || z.t,
      zle,
      kiedy:
        ile > 0
          ? ile > 1440
            ? 'za dobę lub dłużej'
            : `za ${Math.max(1, Math.round(ile / 60))} godz.`
          : inH(...z.h)
            ? 'czeka teraz'
            : `bywa od ${z.h[0]}:00 do ${z.h[1]}:00`
    };
  });
const PO = ['Tylko tym razem z głową.', 'Druga szansa. Trzeciej nie ma w cenniku.', 'Pan od ostatniej wpadki? Dobrze. To teraz będę patrzył na ręce.'];
export async function zagadaj(z) {
  const st = stan(z),
    l = (ludzie()[z.id] ||= { e: 0, od: 0 });
  if (!st || st === 'trwa') return;
  if (G.job) return toast('Najpierw skończ to, co zacząłeś');
  if (st === 'zle') {
    const w2 = await z.zle(z);
    l.e = 2;
    l.w2 = w2;
    l.u = w2 === 'uraza' ? 1 : 0;
    l.od = teraz() + 720;
    return;
  }
  let hi,
    zg = z.zg,
    run = z.run,
    nie = z.nie ?? 1;
  if (st === 'dobrze') {
    hi = z.dobrze.hi;
    zg = ['Pomogę', 'Innym razem'];
    nie = 1;
    run = z.dobrze.run;
  } else if (st === 'drobne') {
    const d = pickR(DROBNE);
    hi = d[0];
    run = d[1];
    zg = ['Niech będzie', 'Innym razem'];
    nie = 1;
  } else hi = (l.x ? pickR(PO) + ' ' : '') + pickR(z.hi);
  const r = await ask(z.n, hi, zg, z);
  if (r === nie) return;
  akt = z.id;
  let ok = 0;
  await job(async f => {
    f.zid = z.id;
    const w1 = await run(f, z, r);
    ok = 1;
    if (st === 'nowe') {
      l.w = w1;
      l.e = 1;
      l.od = teraz() + 240;
      const q = z.w[w1];
      toast(`${z.n} zapamięta: ${q[1]}`, 5000);
    } else {
      l.e = 2;
      l.od = teraz() + 720;
      town(2);
      toast(`${z.n}: od dziś jesteś swój`);
    }
  });
  akt = null;
  if (!ok) {
    l.x = (l.x || 0) + 1;
    l.od = teraz() + 20;
  }
  C.save();
}
const KOL = { nowe: ['!', '#e9b44c'], dobrze: ['!', '#8fd06a'], zle: ['?', '#ff5a4a'], drobne: ['·', '#e9b44c'], trwa: ['!', '#e9b44c'] };
export function setupUlica() {
  for (const z of ZADANIA) {
    z.p = z.gdzie();
    const q = {
      x: z.p.x,
      z: z.p.z,
      r: 2.8,
      label: () => `Pogadaj: ${z.n}`,
      when: () => {
        const t = stan(z);
        if (!t || t === 'trwa') return false;
        [q.icon, q.ic] = KOL[t];
        return true;
      },
      icon: '!',
      name: `${z.n}: ${z.t.toLowerCase()}`,
      fn: () => zagadaj(z)
    };
    G.spots.push(q);
  }
  let t = 0;
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if ((t += dt) < 0.4) return;
    t = 0;
    for (const z of ZADANIA) {
      const on = !G.p.indoor && dist(z.p, G.p) < 110 && stan(z);
      if (z.a && (z.a.dead || !on)) {
        if (!z.a.dead) z.a.kill();
        z.a = null;
      }
      if (on && !z.a) {
        z.a = npc(z.o, z.p.x, z.p.z, z.n, { ghost: 1 });
        [z.a.x, z.a.z] = [z.p.x, z.p.z];
      }
      if (z.a) z.a.pose.talk = on === 'zle' ? 1 : 0;
    }
  };
  G.notesLudzie = v => {
    const L = ZADANIA.filter(z => ludzie()[z.id]?.e);
    if (!L.length) return;
    const h = document.createElement('h3');
    h.textContent = `Ludzie, którzy cię pamiętają (${L.length} z ${ZADANIA.length})`;
    v.append(h);
    for (const z of L) {
      const l = ludzie()[z.id],
        p = document.createElement('p'),
        b = document.createElement('b');
      p.style.margin = '6px 0';
      b.textContent = z.n + ': ';
      p.append(b, `${z.w[l.w]?.[1] || ''}${l.w2 === 'uraza' ? ', nie wybaczono' : l.w2 === 'zgoda' ? ', wyrównane' : l.e > 1 ? ', stały kontakt' : ''}.`);
      v.append(p);
    }
  };
}
