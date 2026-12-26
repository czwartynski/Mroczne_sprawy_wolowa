// Noc: godzina milicyjna (22–5), legitymowanie, noclegi awaryjne; poczekalnia z podróżnymi, kanały, budki telefoniczne.
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast, modal } from './ui.js';
import { S } from './audio.js';
import { PL, inH } from './city.js';
import { minie, town, okradnij, raz } from './zycie.js';
import { heard, tekst, notes } from './targ.js';
import { enter } from './rooms.js';
import { wPok, jestem, pok, LAT, LAT2, DRAB, ROZK } from './pokoje.js';
import { bil } from './koniec.js';
const { G, lvl, xp, cash, give, has, pickR, clamp, dist, rnd } = C,
  s = () => C.s,
  g_ = () => (s().godz ||= { spis: 0, d: 0 });
const noc = () => inH(22, 5),
  wolno = () => G.bot || (!s().fl.started && !s().m) || G.hold || G.zone || G.story?.nomo || G.noCops;
/* działa tylko, gdy fabuła nie każe chodzić nocą */
G.godzina = () => noc() && !wolno();
const przeb = () => ['sanitariusz', 'kolejarz'].includes(s().look) || g_().prz > s().day * 1440 + s().t;
const doRana = f =>
  C.fade(() => {
    let d = 330 - s().t;
    if (d < 0) d += 1440;
    s().t += d;
    while (s().t >= 1440) {
      s().t -= 1440;
      s().day++;
    }
    f?.();
    G.wyspany?.();
    C.save();
  });
/* gdzie można spać: od najlepszego */
const noclegi = () => {
  const L = [];
  if (s().mel?.lozko && PL.melina) L.push(['Własna melina', 'łóżko, które nie zadaje pytań', () => PL.melina.door]);
  L.push(['Pokój u Haliny', 'kozetka i herbata', () => PL.pokoj.door]);
  const q = G.sas?.SAS.find(p => G.sas.st(p.id).z >= 2);
  if (q) L.push([`Kąt u sąsiada: ${q.n}`, 'wpuści, bo cię lubi', () => q.dom.door]);
  L.push(['Poczekalnia na dworcu', 'twarda ławka, lekkie kieszenie', () => W.places.dworzec.door, 1]);
  return L;
};
async function przenies(q) {
  G.job?.fail('Noc przerwała robotę');
  await doRana(() => {
    const d = q[2]();
    C.tele(d.x, d.z);
    G.p.hp = 100;
    if (q[3] && Math.random() < 0.35) {
      const n = Math.min(s().money, (10 + rnd(30)) | 0);
      s().money -= n;
      setTimeout(() => toast(`Rano kieszeń lżejsza o ${n} zł. Sąsiad z ławki zdążył na pociąg`, 6000), 900);
    }
  });
  toast(`${q[0]}. Świta, ulice znowu są wolne`, 5000);
}
async function uprzedz() {
  const L = noclegi().slice(0, 3),
    r = await ask(
      'Megafon na rynku',
      `Za pół godziny godzina milicyjna. Od dwudziestej drugiej do piątej na ulicach tylko patrole i ci, którzy mają powód.${g_().spis ? ` Jesteś już spisany ${g_().spis} ${g_().spis === 1 ? 'raz' : 'razy'}.` : ''}`,
      [...L.map((q, i) => ({ t: `Idź spać: ${q[0]}`, s: i ? q[1] : 'od razu, sen do rana' })), { t: 'Ryzykuj i zostań na ulicy', s: 'nie każdy patrol zamyka' }]
    );
  if (r < L.length) await przenies(L[r]);
  else g_().ryz = s().day;
}
/* patrol zatrzymuje, ale nie każdy ma ochotę pisać */
let zaczep = null,
  przerwa = 0;
async function legit(a) {
  const q = g_(),
    sluz = a.honest,
    ch = clamp(0.35 + lvl('gadka') * 0.1 - (sluz ? 0.15 : 0) - q.spis * 0.05 + s().town * 0.002, 0.1, 0.9),
    pc = v => Math.round(v * 100) + '%';
  a.v = 0;
  S.whistle();
  przerwa = G.time + 80;
  if (przeb()) {
    await ask(
      'Milicjant',
      s().look === 'plaszcz' ? 'Przepustka w porządku. Proszę nie marudzić po drodze.' : 'A, nocna zmiana. Proszę iść, tylko cicho.',
      ['Dobranoc'],
      a
    );
    return;
  }
  const T = [
      q.spis > 2 ? 'Znowu pan. W zeszycie kończy mi się na pana miejsce. Jeszcze raz i śpi pan u nas.' : null,
      'Obywatelu, po dziesiątej uczciwi ludzie śpią. Dokąd to?',
      'Stój. Dokumenty. O tej porze nawet koty mają przepustki.',
      'Późno. Pan mieszka w tę stronę czy w ogóle?'
    ],
    t = T[0] || pickR(T.slice(1));
  const r = await ask(
    'Milicjant',
    t,
    [
      { t: 'Już idę do domu', s: sluz ? 'wygląda na służbistę' : 'może machnie ręką' },
      { t: 'Wracam z nocnej zmiany', s: pc(ch) },
      { t: 'Poczęstuj papierosem', off: !has('papierosy'), s: sluz ? 'nie każdy pali na służbie' : 'zwykle pomaga' },
      { t: 'Daj nogę', s: 'gwizdek i pościg' }
    ],
    a
  );
  if (r === 3) {
    C.setStars(Math.max(1, G.stars));
    return;
  }
  if (r === 2) {
    G.fajka?.();
    if (Math.random() < (sluz ? 0.45 : 0.85)) {
      xp('gadka', 8);
      await ask('Milicjant', 'Dobry tytoń. Nie widziałem pana, bo mgła.', ['Spokojnej służby'], a);
      return;
    }
  }
  if (r === 1 && Math.random() < ch) {
    xp('gadka', 14);
    await ask('Milicjant', 'Zmiana, powiada pan. Dobrze. Najkrótszą drogą i bez postojów.', ['Tak jest'], a);
    return;
  }
  if (r === 0 && Math.random() < (sluz ? 0.35 : 0.75) - q.spis * 0.12) {
    const L = noclegi()[0];
    if (
      (await ask(
        'Milicjant',
        'No to proszę iść. Popatrzę, czy pan idzie.',
        [{ t: `Idź prosto spać: ${L[0]}`, s: 'sen do rana' }, 'Skręć za róg i wróć do swoich spraw'],
        a
      )) === 0
    )
      await przenies(L);
    return;
  }
  q.spis++;
  q.d = s().day;
  toast(`Spisany ${q.spis}. raz`);
  if (q.spis >= 5) {
    q.spis = 2;
    await ask('Milicjant', 'Ostrzegałem. Trzy razy ostrzegałem. Zapraszam.', ['Idę'], a);
    C.failAll('Zatrzymany w godzinie milicyjnej');
    await doRana(() => {
      const d = W.places.komenda.door,
        k = Math.min(s().money, Math.round(80 * (G.trud?.('kara') || 1)));
      s().money -= k;
      C.setStars(0);
      C.tele(d.x, d.z);
      setTimeout(() => toast(`Noc na dołku i ${k} zł grzywny. Rano oddali sznurówki`, 6000), 900);
    });
    G.zdarz?.('areszt');
    return;
  }
  await ask(
    'Milicjant',
    q.spis >= 4
      ? 'Zapisane. To było ostatnie ostrzeżenie. Następnym razem zamykam.'
      : q.spis === 3
        ? 'Trzeci raz pana wpisuję. Przy czwartym porozmawiamy inaczej.'
        : 'Zapisane. Nazwisko, godzina, mina. Do domu.',
    ['Zrozumiałem'],
    a
  );
}
function pilnujNocy(dt) {
  const q = g_(),
    p = G.p;
  if (s().t >= 1290 && s().t < 1300 && q.uprz !== s().day && !wolno() && !p.indoor && !C.G.stars) {
    if (G.job || p.car) {
      q.uprz = s().day;
      toast('Megafon: za pół godziny godzina milicyjna. Dokończ i znikaj z ulicy', 6000);
    } else {
      q.uprz = s().day;
      uprzedz().catch(() => {});
    }
  }
  if (q.spis && s().day - q.d > 1 && q.d2 !== s().day) {
    q.d2 = s().day;
    q.spis--;
  }
  if (!G.godzina() || G.stars || p.indoor || p.y > 2 || G.job) {
    if (zaczep && G.stars) ((zaczep.script = null), (zaczep = null));
    return;
  }
  if (zaczep) {
    const a = zaczep;
    if (a.dead || a.down) {
      zaczep = null;
      return;
    }
    const d = dist(a, p);
    a.goni = (a.goni || 0) + dt;
    if (d > 38 || a.goni > 16) {
      a.script = null;
      zaczep = null;
      przerwa = G.time + 40;
      if (d < 60 && Math.random() < 0.4) C.setStars(1);
      return;
    }
    if (d < 2.4 && (!p.car || Math.abs(p.v) < 1)) {
      a.script = q => {
        q.v = 0;
        q.yaw = Math.atan2(p.x - q.x, p.z - q.z);
      };
      zaczep = null;
      legit(a)
        .catch(() => {})
        .finally(() => {
          a.script = null;
        });
    }
    return;
  }
  if (G.time < przerwa || p.car) return;
  for (const a of G.actors)
    if (a.kind === 'mo' && !a.down && !a.keep && !a.script && a.sees(p, p.vis < 0.3 || p.cr ? 9 : 19)) {
      zaczep = a;
      a.goni = 0;
      a.script = (q, dt) => q.chase(p, 3.6, dt);
      toast('„Obywatelu! Chwileczkę!”');
      break;
    }
}

/* ---------- poczekalnia ---------- */
const WSZ = ['rada', 'sklepy', 'ludzie', 'sad', 'klany', 'robota', 'wiez', 'straz', 'ekipa'],
  K = (coat, o = {}) => ({ woman: 1, coat, hat: 'none', ...o }),
  M = (coat, o = {}) => ({ coat, hat: 'kaszkiet', long: 0, ...o });
/* sc: skłonność do ściemy; t: podróżny albo pijany */
const LUD = [
  {
    n: 'Komiwojażer Szulc',
    t: 'pod',
    sc: 0.55,
    o: M('#4a4e58', { hat: 'fedora', hatC: '#26262a', must: 1 }),
    hi: 'Guziki, igły, grzebienie. W każdym mieście mówią mi wszystko, bo wiedzą, że wyjadę.'
  },
  {
    n: 'Panna Zosia',
    t: 'pod',
    sc: 0.1,
    o: K('#7a6a5a', { hair: '#6a3a1a', age: 0 }),
    hi: 'Jadę do Wrocławia na egzamin. Trzy godziny za wcześnie. Boję się, że zasnę.'
  },
  { n: 'Pan z teczką', t: 'pod', sc: 0.8, o: M('#2a2c33', { hat: 'fedora', hatC: '#1c1c20', long: 1 }), hi: 'Jestem tu przejazdem. Zawsze jestem przejazdem.' },
  {
    n: 'Babcia Rozalia',
    t: 'pod',
    sc: 0.15,
    o: K('#4a3a34', { hat: 'chusta', scarf: '#8a7a52', age: 1 }),
    hi: 'Wiozę wnukom pierzynę. Siedzę na niej, bo tu kradną.'
  },
  {
    n: 'Żołnierz na przepustce',
    t: 'pod',
    sc: 0.35,
    o: M('#5a5a3e', { hat: 'none', hair: '#3a2a1a', age: 0 }),
    hi: 'Dwie doby wolnego. Jedną przesiedzę tutaj, taki rozkład.'
  },
  { n: 'Wdowiec z Rudnej', t: 'pod', sc: 0.2, o: M('#3a3630', { age: 0.8 }), hi: 'Przyjechałem na grób. Teraz nie bardzo wiem, po co wracać.' },
  {
    n: 'Fotograf z Głogowa',
    t: 'pod',
    sc: 0.5,
    o: M('#5a3a2c', { hat: 'none', hair: '#1a1410', scarf: '#8a7a3a' }),
    hi: 'Widziałem przez obiektyw więcej, niż chciałem. Nie wszystko wywołałem.'
  },
  { n: 'Zygmunt spod grzejnika', t: 'pij', sc: 0.45, o: M('#4a3a2a', { must: 1, age: 0.6, fat: 1.1 }), hi: 'Ja tu nie śpię. Ja tu pilnuję grzejnika.' },
  { n: 'Były maszynista', t: 'pij', sc: 0.3, o: M('#1f2a3a', { age: 0.7 }), hi: 'Kiedyś prowadziłem ekspres. Teraz ekspres prowadzi mnie. Do baru.' },
  { n: 'Lucek Bezbilet', t: 'pij', sc: 0.65, o: M('#3a4238', { fat: 0.94 }), hi: 'Na wszystko jest cena. Na prawdę zniżka, bo się psuje.' },
  {
    n: 'Pani Mela',
    t: 'pij',
    sc: 0.4,
    o: K('#6a2a34', { hair: '#8a4a22', scarf: '#c9b88a' }),
    hi: 'Śpiewałam kiedyś w kasynie. Nikt nie pamięta, a ja pamiętam wszystkich.'
  }
];
const zla = () => pickR(['3:20', '9:15', '11:40', '18:50', '23:10', '2:05']);
G.podrozni = () => {
  const blok = s().day * 6 + ((s().t / 240) | 0),
    R = W.rng(blok * 7 + 3),
    n = noc() ? 4 : 5,
    L = LUD.map((q, i) => [R() + (q.t === 'pij' && !noc() ? 0.45 : 0) - (q.t === 'pij' && noc() ? 0.3 : 0), q, i])
      .sort((a, b) => a[0] - b[0])
      .slice(0, n),
    P = [
      [4.4, 3.78, 0],
      [8, 3.78, 0],
      [10.2, 6.22, PI],
      [6, 6.22, PI],
      [14.2, 5.4, -1.6]
    ];
  return L.map(([, q], i) => {
    const id = q.n + blok,
      T = {},
      a = [
        q.o,
        P[i][0],
        P[i][1] + (q.t === 'pij' ? 0 : 0),
        q.n,
        {
          yaw: P[i][2],
          sit: i < 4 ? 1 : 0,
          pose: q.t === 'pij' && i > 3 ? { crouch: 1 } : i % 2 ? { smoke: 1 } : {},
          fix: 1,
          fn: a => czlowiek(q, a, id, R() < q.sc)
        }
      ];
    return a;
  });
};
const PI = Math.PI,
  TL = {};
async function czlowiek(q, a, id, lze) {
  if (a.zaj) return;
  a.zaj = 1;
  const T = (TL[id] ||= { poc: lze ? zla() : pickR(ROZK)[0], kub: 0 });
  let t = q.hi;
  a.pose.talk = 1;
  try {
    for (;;) {
      const O = [
        {
          t: q.t === 'pij' ? 'Co ciekawego widać spod grzejnika?' : 'Co słychać w świecie?',
          k: 'inf',
          off: T.inf,
          s: T.inf ? 'już opowiedział' + (q.o.woman ? 'a' : '') : ''
        },
        { t: 'Którym pociągiem pan przyjechał?'.replace('pan przyjechał', q.o.woman ? 'pani przyjechała' : 'pan przyjechał'), k: 'poc' }
      ];
      if (T.inf && !T.przy) O.push({ t: 'To nieprawda. Przyłap na kłamstwie', s: 'porównaj z rozkładem na ścianie', k: 'przy' });
      if (q.t === 'pij' && !T.kub)
        for (const w of ['piwo', 'wodka', 'bimber'])
          if (has(w)) {
            O.push({ t: `Postaw: ${{ piwo: 'piwo', wodka: 'wódkę', bimber: 'bimber' }[w]}`, s: 'rozwiąże język', k: w });
            break;
          }
      if (q.t === 'pod' && !T.wal) O.push({ t: 'Popilnować walizki?', s: 'wróci za pół godziny', k: 'wal' });
      O.push({ t: 'Szerokiej drogi', k: 'no' });
      const k = O[await ask(q.n, t, O, a)].k;
      if (k === 'no') break;
      if (k === 'poc') {
        t = `Tym o ${T.poc}. ${lze ? 'Punktualny był, co do minuty.' : pickR(['Spóźnił się, jak to on.', 'Stał w polu pod Rudną, ale dojechał.', 'Tłok, że nogi zostały w Głogowie.'])}`;
        T.wie = 1;
      }
      if (k === 'inf') {
        T.inf = 1;
        const w = heard({ id: 'podr_' + q.n, n: q.n, c: WSZ }, lze ? 1 : 0);
        if (!w) {
          t = 'Nic takiego, co by panu pomogło. Ludzie wszędzie mówią o mięsie.';
          continue;
        }
        T.w = w;
        t = `${T.kub ? 'Panu powiem, bo pan jest człowiek. ' : lze ? 'Mam to z pierwszej ręki, z samego ministerstwa. ' : ''}${tekst(w)}`;
        toast('Zapisane jako niepewne. Zapytaj, którym pociągiem przyjechał'.replace('przyjechał', q.o.woman ? 'przyjechała' : 'przyjechał'), 5000);
      }
      if (k === 'przy') {
        T.przy = 1;
        if (lze) {
          xp('gadka', 20);
          if (T.w && notes()[T.w]) {
            notes()[T.w].st = notes()[T.w].f ? 3 : 2;
            if (!notes()[T.w].f) s().fl['p_' + T.w] = 1;
          }
          S.good();
          t = `Pociąg o ${T.poc}… No dobrze. Nie ma takiego. Zmyśliłem, bo ludzie lubią słuchać. Proszę to wykreślić.`.replace(
            'Zmyśliłem',
            q.o.woman ? 'Zmyśliłam' : 'Zmyśliłem'
          );
        } else {
          t = 'Kłamię? Ja? Proszę przeczytać rozkład, zanim pan kogoś obrazi.';
          s().town--;
        }
      }
      if (['piwo', 'wodka', 'bimber'].includes(k)) {
        give(k, -1);
        T.kub = 1;
        T.inf = 0;
        lze = lze && Math.random() < 0.35;
        T.poc = lze ? T.poc : pickR(ROZK)[0];
        bil('kolejka_' + q.n, 1, `${q.n} do dziś wspomina, kto postawił kolejkę`);
        xp('gadka', 8);
        t = 'No. To jest rozmowa. Pytaj pan, póki pamiętam odpowiedzi.';
      }
      if (k === 'wal') {
        T.wal = 1;
        const r = await ask(
          q.n,
          'Naprawdę? Tylko do kiosku i z powrotem. Nic cennego, same drobiazgi.',
          ['Popilnuj uczciwie', { t: 'Zajrzyj do środka, gdy zniknie za drzwiami', s: 'okazja' }],
          a
        );
        await minie(30);
        if (!r) {
          const z = (10 + rnd(15)) | 0;
          cash(z, 'za fatygę');
          town(1);
          bil('wal_' + q.n, 1, `${q.n} odnalazł${q.o.woman ? 'a' : ''} walizkę tam, gdzie ją zostawił${q.o.woman ? 'a' : ''}`);
          t = 'Stoi, jak stała. Są jeszcze ludzie na dworcach.';
        } else if (Math.random() < 0.55 + lvl('skr') * 0.08) {
          const z = (30 + rnd(60)) | 0;
          cash(z, 'z cudzej walizki');
          if (Math.random() < 0.4) give(pickR(['kawa', 'czekolada', 'papierosy']));
          bil('wal_' + q.n, -2, `${q.n} pojechał${q.o.woman ? 'a' : ''} z lżejszą walizką`);
          xp('skr', 12);
          t = 'Dziękuję panu. Jakaś lżejsza się zrobiła, ale to pewnie ja odpocząłem.'.replace('odpocząłem', q.o.woman ? 'odpoczęłam' : 'odpocząłem');
        } else {
          bil('wal_' + q.n, -2, `${q.n} zapamiętał${q.o.woman ? 'a' : ''} twoje ręce w cudzej walizce`);
          town(-3);
          C.setStars(1);
          t = 'Co pan robi z moją walizką?!';
          await ask(q.n, t, ['Pilnuję. Z bliska'], a);
          break;
        }
      }
    }
  } catch {
  } finally {
    a.zaj = 0;
    a.pose.talk = 0;
  }
}
async function lawka() {
  const b = has('bilet'),
    r = await ask('Ławka w poczekalni', `Twarda, ale pod dachem. ${b ? 'Bilet masz, nikt cię nie ruszy.' : 'Bez biletu patrol może zapytać, na co czekasz.'}`, [
      { t: 'Prześpij się do piątej' },
      { t: 'Zdrzemnij się dwie godziny' },
      'Nie teraz'
    ]);
  if (r === 2) return;
  const m0 = s().money;
  if (r === 0)
    await doRana(() => {
      s().zyc && (s().zyc.sen = 75);
    });
  else {
    await minie(120);
    if (s().zyc) s().zyc.sen = Math.min(100, s().zyc.sen + 35);
  }
  G.p.hp = Math.min(100, G.p.hp + 25);
  if (Math.random() < 0.38) {
    const n = Math.min(m0, (8 + rnd(45)) | 0);
    if (n) {
      s().money -= n;
      toast(`Budzisz się, a portfel chudszy o ${n} zł`, 6000);
    }
  } else toast('Kręgosłup boli, ale kieszenie całe', 4500);
  if (!b && Math.random() < 0.35) {
    const q = g_();
    const w = await ask('Milicjant', 'Obywatel tu śpi czy podróżuje? Bilecik poproszę.', [{ t: 'Wsuń w dłoń 30 zł', off: s().money < 30 }, 'Zgubiłem'], {
      o: C.MO,
      name: 'Milicjant'
    });
    if (w) {
      q.spis++;
      q.d = s().day;
      toast(`Spisany ${q.spis}. raz`);
    } else cash(-30, 'bilecik');
  }
  if (b) give('bilet', -1);
}

/* ---------- kanały ---------- */
const WL = [];
let ruszt = null;
function setupKanal() {
  const d = (k, a = 0, b = 0) => {
      const q = W.places[k]?.door || PL[k]?.door || PL[k];
      const [x, z] = W.nearFree(q.x + (q.nx || 0) * 5 + a, q.z + (q.nz || 0) * 5 + b);
      return { x, z };
    },
    G_ = [
      ['przy dworcu', d('dworzec', 6, 4)],
      ['przy targu', d('targ', 6, 8)],
      ['za barem', d('bar', 3, 2)],
      ['pod ratuszem', d('ratusz', 8, 5)],
      ['przy banku', d('bank', -7, 5)],
      ['naprzeciw komendy', d('komenda', 6, 6)],
      ['przy szpitalu', d('szpital', 4, 4)]
    ];
  W.prop(
    C.scene,
    (g, c) => {
      for (const [, q] of G_) {
        g.cone(q.x, q.z, 0.52, 0.02, 0.05, 18, c('#2a2c2c'), 0, 0.5, 7);
        g.cone(q.x, q.z, 0.4, 0.05, 0.062, 18, c('#4a4c49'), 0, 0.38, 7);
        for (let i = -1; i < 2; i++) g.box(q.x, q.z + i * 0.2, 0.5, 0.06, 0.06, 0.075, 0, c('#1c1d1d'), 7);
      }
    },
    false
  );
  G_.forEach(([n, q], i) => {
    WL.push({ n, ...q });
    G.spots.push({
      ...q,
      r: 1.6,
      pri: -0.6,
      icon: 'K',
      ic: '#8a9a94',
      name: 'Właz ' + n,
      label: 'Zejdź do kanału',
      when: () => !G.p.car && !(G.hold && s().m !== 12),
      fn: () => zejdz(i)
    });
    const D_ = DRAB[i];
    wPok('kanal', D_[0], D_[1], {
      r: 1.7,
      label: `Wyjdź ${n}`,
      fn: async () => {
        S.crash(0.12);
        const w = WL[i];
        await C.fade(() => {
          C.tele(w.x, w.z);
          G.rooms.tick(G.p);
        });
        xp('skr', 6);
        if (G.stars && Math.random() < 0.5) toast('Nad tobą cicho. Szukają po drugiej stronie miasta');
      }
    });
  });
  wPok('kanal', 17.5, 7.8, {
    r: 1.7,
    label: 'Prześpij się w suchym kącie',
    fn: async () => {
      if (await ask('Suchy kąt', 'Juta, cegła pod głowę i szum wody. Nikt tu nie legitymuje. Rano bolą kości.', ['Prześpij się do rana', 'Nie tutaj'])) return;
      await doRana(() => {
        s().zyc && (s().zyc.sen = 70);
      });
      G.p.hp = Math.max(20, G.p.hp - 10);
      toast('Zimno, mokro, bezpiecznie');
    }
  });
  wPok('kanal', 34, 8, {
    r: 1.6,
    label: 'Przeszukaj skrzynię',
    when: () => s().day - (s().fl.kanS ?? -9) > 2,
    fn: () => {
      s().fl.kanS = s().day;
      const k = pickR(['wytrych', 'papierosy', 'bimber', 'naboje', 'srut', 'kastet', 'lupy', 'chusta']);
      give(k);
      xp('skr', 6);
      toast('Ktoś trzymał tu zapas na czarną godzinę');
    }
  });
  G.szczurolap = async a => {
    const t = await ask(
      'Szczurołap Olek',
      'Na górze wszyscy się gonią, a tu spokój. Czego pan szuka, wyjścia czy schowania?',
      [{ t: 'Gdzie wychodzą te drabiny?' }, { t: 'Kto tędy chodzi?', s: 'plotka' }, 'Spokoju'],
      a
    );
    if (t === 0)
      await ask('Szczurołap Olek', `Od zachodu: ${WL.map(w => w.n).join(', ')}. Woda zawsze płynie na wschód, więc się pan nie zgubi.`, ['Zapamiętam'], a);
    if (t === 1) {
      const w = raz('olek') && heard({ id: 'olek', n: 'Szczurołap Olek', c: WSZ }, 0.1);
      await ask('Szczurołap Olek', w ? tekst(w) : 'Dziś tylko pan i szczury. Szczury były pierwsze.', ['Dzięki'], a);
    }
  };
}
async function zejdz(i) {
  const c = G.actors.find(a => a.hostile && !a.down && dist(a, G.p) < 6);
  if (c) return toast('Za blisko siedzą ci na plecach. Zgub ich choć na chwilę');
  S.crash(0.15);
  const r = pok('kanal'),
    D_ = DRAB[i];
  r.out = [D_[0], D_[1]];
  await enter('kanal', i);
  if (G.stars) toast('Pokrywa nad głową. Gwizdki cichną', 4500);
}
function latarka() {
  if (!jestem('kanal')) return;
  const p = G.p,
    r = pok('kanal'),
    x = p.x - r.x,
    z = p.z - r.z;
  LAT.p = [x + Math.sin(p.yaw) * 0.55, 1.25, z + Math.cos(p.yaw) * 0.55];
  LAT.t = [x + Math.sin(p.yaw) * 6, 0.5, z + Math.cos(p.yaw) * 6];
  LAT2.p = [x, 2, z];
  G.seen = Math.min(G.seen, G.time - 8);
}

/* ---------- budki ---------- */
let dzw = 0,
  nastD = 200,
  brzmi = 0;
const dziala = i => G.okna.st().bud[i] !== s().day;
const cicho = (sek, t) => {
  G.noCops = 1;
  for (const a of [...G.actors]) if (a.kind === 'mo' && !a.keep) a.kill();
  C.setStars(0);
  toast(t, 5000);
  const k = G.time + sek,
    f = () => {
      if (G.time < k) return setTimeout(f, 700);
      if (!G.hold) G.noCops = 0;
    };
  f();
};
const DZWON = [
  [
    'Szary głos',
    'Czy zastałem pana Wronę? Nie? A z kim mówię?',
    [
      [
        'Z Wroną',
        () => {
          s().fl.szaryT = 1;
          toast('Cisza. Ktoś odkłada słuchawkę bardzo powoli');
          C.setStars(1);
        }
      ],
      [
        'Pomyłka, tu piekarnia',
        () => {
          xp('gadka', 12);
          toast('„To poproszę dwa chleby”. Rozłączył się');
        }
      ],
      [
        'Kto pyta?',
        () => {
          G.wpis('szary', 'Ktoś dzwoni po budkach i pyta o Wronę. Zna nazwisko, nie zna twarzy', { od: 'budka telefoniczna', zad: 'Miasto' });
        }
      ]
    ]
  ],
  [
    'Kobiecy głos',
    'Niech pan dziś nie idzie pod komendę. Tylko tyle.',
    [
      [
        'Dziękuję',
        () => {
          G.reveal = G.time + 200;
          toast('Patrole na mapie przez trzy minuty', 5000);
        }
      ],
      [
        'Kim pani jest?',
        () => {
          toast('Sygnał ciągły');
        }
      ]
    ]
  ],
  [
    'Zdyszany głos',
    'Paczka pod budką, tak jak się umawialiśmy. Pieniądze pan dostał. Halo, to pan?',
    [
      [
        'Tak, to ja',
        () => {
          cash(60, 'z cudzej paczki');
          give('papierosy');
          bil('paczka', -1, 'Ktoś do dziś szuka paczki spod budki');
        }
      ],
      [
        'Nie, pomylił pan budki',
        () => {
          town(1);
          bil('paczka', 1, 'Paczka spod budki trafiła do właściciela');
        }
      ]
    ]
  ],
  [
    'Dyżurny MO',
    'Tu komenda. Sprawdzamy, czy budka działa. Działa?',
    [
      [
        'Działa',
        () => {
          toast('„To dobrze. Bo ta druga słucha gorzej”');
          xp('gadka', 5);
        }
      ],
      [
        'Tu kapitan Zaręba. Co wy tam robicie po nocy?',
        () => {
          if (Math.random() < 0.35 + lvl('gadka') * 0.11) {
            cicho(90, 'Patrole wracają na komendę. Półtorej minuty spokoju');
            xp('gadka', 20);
          } else {
            toast('„Kapitan siedzi obok mnie”');
            C.setStars(2);
          }
        }
      ]
    ]
  ]
];
G.budka = async (i, b, wykrec) => {
  try {
    if (G.dzwoni === i) {
      G.dzwoni = undefined;
      const oskar = G.sas?.SAS.find(p => G.sas.st(p.id).z <= -3);
      if (oskar && Math.random() < 0.5) {
        await ask(oskar.n, 'Wiem, że pan tam stoi. Widzę pana z okna. Moje rzeczy mają wrócić na miejsce.', ['Odłóż słuchawkę']);
        return;
      }
      const [n, t, O] = pickR(DZWON),
        r = await ask(
          n,
          t,
          O.map(q => q[0])
        );
      O[r][1]();
      return;
    }
    const cr = s().crew || {},
      kto = Object.keys(cr),
      r = await ask('Budka telefoniczna', 'Słuchawka pachnie cudzym tytoniem. Żeton: 1 zł.', [
        {
          t: 'Zadzwoń do Benka: podstaw auto',
          off: cr.benek === undefined,
          s: cr.benek === undefined ? 'jeszcze go nie masz w ekipie' : 'przyjedzie pod budkę'
        },
        {
          t: 'Zadzwoń do Lampy: zakłóć radio milicji',
          off: cr.lampa === undefined || bylD('lampa'),
          s: cr.lampa === undefined ? 'jeszcze go nie masz w ekipie' : bylD('lampa') ? 'dziś już ryzykował' : 'dwie minuty bez wsparcia'
        },
        {
          t: 'Fałszywy alarm na drugim końcu miasta',
          off: bylD('alarm', 2),
          s: bylD('alarm') ? 'drugi raz dziś: mogą namierzyć budkę' : 'patrole pojadą sprawdzić'
        },
        { t: 'Podaj się za komendanta', off: bylD('kom'), s: Math.round(100 * kom()) + '%, przepustka na noc' },
        { t: 'Zadzwoń do Haliny', s: 'co dalej i gdzie spać' },
        { t: 'Wykręć słuchawkę', s: 'nikt stąd nie zadzwoni' },
        'Odwieś'
      ]);
    if (r === 6) return;
    if (r === 5) return wykrec();
    if (s().money < 1) return toast('Nawet na żeton nie masz');
    cash(-1, 'żeton');
    S.click();
    if (r === 0) {
      const { roadNear } = await import('./city.js');
      toast('Benek: „Za chwilę. Nie stój pod lampą”');
      await minie(8);
      const [x, y] = roadNear(b.gx, b.gz);
      new C.Car('warszawa', x[0], x[1], y, { owned: 1, parked: 1 });
      S.klakson?.('warszawa', 0.6);
      return toast('Warszawa stoi przy krawężniku. Kluczyki w środku');
    }
    if (r === 1) {
      raz('t_lampa');
      return cicho(120, 'Lampa: „Radio gada teraz samo ze sobą”. Dwie minuty');
    }
    if (r === 2) {
      const dr = bylD('alarm');
      raz('t_alarm', 2);
      if (Math.random() < (dr ? 0.55 : 0.15) - lvl('gadka') * 0.03) {
        toast('Trzask na linii. Centrala pyta, z której budki pan dzwoni');
        return C.setStars(Math.max(1, G.stars));
      }
      xp('gadka', 12);
      bil('alarm', -1, 'Milicja trzy razy szukała pożaru, którego nie było');
      return cicho(110, 'Syreny oddalają się w stronę Browarnej');
    }
    if (r === 3) {
      raz('t_kom');
      if (Math.random() < kom()) {
        xp('gadka', 25);
        C.setStars(0);
        g_().prz = s().day * 1440 + s().t + 420;
        g_().spis = Math.max(0, g_().spis - 1);
        return toast('„Tak jest, towarzyszu komendancie. Obywatela Wrony nie zatrzymywać”. Przepustka na siedem godzin', 6000);
      }
      toast('„Komendant właśnie wszedł. Z kim mówię?”');
      return C.setStars(Math.max(G.stars, 2));
    }
    if (r === 4)
      await ask(
        'Halina',
        `${G.story?.obj ? 'Pamiętasz jeszcze, co masz zrobić? ' + G.story.obj + '.' : 'Nic pilnego. Uważaj na siebie.'} ${noc() ? 'I nie włócz się, drzwi są otwarte.' : 'Wieczorem zostawię światło.'}`,
        ['Dobrze'],
        { woman: 1, coat: '#7a1c1c', hat: 'none', hair: '#1a1210', scarf: '#c9b88a' }
      );
  } catch {}
};
const kom = () => clamp(0.2 + lvl('gadka') * 0.13 - (s().godz?.spis || 0) * 0.04, 0.1, 0.85),
  bylD = (k, n = 1) => {
    const q = s().zyc?.st?.['t_' + k];
    return q?.[0] === s().day && q[1] >= n;
  };
function telefony(dt) {
  const p = G.p;
  if (G.dzwoni !== undefined) {
    const b = G.okna.budki[G.dzwoni];
    dzw -= dt;
    brzmi -= dt;
    if (dzw < 0 || !dziala(G.dzwoni)) {
      G.dzwoni = undefined;
      return;
    }
    if (brzmi < 0) {
      brzmi = 2.6;
      const d = dist(b, p);
      if (!p.indoor) S.telefon?.(clamp(1 - d / 55, 0, 1));
    }
    return;
  }
  if ((nastD -= dt) > 0 || p.indoor || p.car || G.stars || G.hold) return;
  nastD = 20;
  G.okna.budki.forEach((b, i) => {
    const d = b && dist(b, p);
    if (d > 7 && d < 42 && dziala(i) && G.dzwoni === undefined) {
      G.dzwoni = i;
      dzw = 26;
      brzmi = 0;
      nastD = rnd(260, 480);
    }
  });
}

export function setupGodzina() {
  setupKanal();
  wPok('poczekalnia', 5, 7.8, { r: 2, label: 'Połóż się na ławce', fn: () => lawka().catch(() => {}) });
  wPok('poczekalnia', 14, 2.9, {
    r: 1.7,
    label: 'Kasa: kup bilet (6 zł)',
    when: () => !has('bilet'),
    fn: () => {
      if (s().money < 6) return toast('Kasjerka patrzy na twoje drobne i zasuwa okienko');
      cash(-6, 'bilet');
      give('bilet');
    }
  });
  wPok('poczekalnia', 6, 1.3, {
    r: 2,
    label: 'Rozkład jazdy',
    fn: () => {
      const o = modal('<button class="x">Zamknij</button><h2>Odjazdy</h2><div></div>');
      for (const [t, m] of ROZK) {
        const p = document.createElement('p');
        p.textContent = `${t}   ${m}`;
        o.s.querySelector('div').append(p);
      }
    }
  });
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    latarka();
    if (G.bot) return;
    pilnujNocy(dt);
    telefony(dt);
  };
  G.legit = legit;
  G.uprzedz = uprzedz;
}
