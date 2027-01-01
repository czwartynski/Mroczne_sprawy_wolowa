// Życie miasta: rozmowy, sklepy, frakcje, rada, sędzia, praca, zdjęcia, ekwipunek.
import { opisPada } from './pad.js';
import { kawa, oAutorze } from './kawa.js';
import { oPrywatnosci } from './prywatnosc.js';
import { WERSJA, DATA } from './wersja.js';
import { rysujZapis } from './zapis.js';
import * as W from './world.js';
import * as C from './core.js';
import { $, ui, toast, ask, say, modal, picklock, lightsOut, monte, darkroom, radio, rhythm } from './ui.js';
import { S, mute, A } from './audio.js';
import { L, ustawLektora, poznaj } from './glosy.js';
import { CARN } from './models.js';
const { G, Actor, Car, Flow, lvl, xp, cash, give, has, rnd, pickR, clamp, dist } = C;
const s = () => C.s;
export const ITEMS = {
  papierosy: ['Papierosy Sporty', 5, 'Paczka na pięć częstowań. Dobre na początek rozmowy.'],
  carmeny: ['Papierosy Carmen', 16, 'Lepszy sort, paczka na pięć częstowań. Działają mocniej niż Sporty.'],
  wodka: ['Butelka czystej', 70, 'Waluta uniwersalna.'],
  czekolada: ['Czekolada', 22, 'Prezent, który nie śmierdzi łapówką.'],
  chleb: ['Chleb ze smalcem', 6, 'Leczy 30 zdrowia.', 'heal', 30],
  opatrunek: ['Opatrunek', 0, 'Leczy 80 zdrowia.', 'heal', 80],
  bandaz: ['Bandaż', 12, 'Sam niewiele da.'],
  spirytus: ['Spirytus', 55, 'Do ran i nie tylko.'],
  eter: ['Eter', 48, 'Apteka sprzedaje bez pytań. Prawie.'],
  szmatka: ['Szmatka', 3, 'Czysta, na razie.'],
  chusta: ['Chusta z eterem', 0, 'Usypia od tyłu bez szamotaniny.'],
  drut: ['Drut stalowy', 9, 'Sprężysty.'],
  pilnik: ['Pilnik', 24, 'Do paznokci albo do krat.'],
  wytrych: ['Wytrych', 0, 'Otwiera auta i zamki bez hałasu.'],
  rury: ['Stalowe rury', 45, 'Dwie sztuki, metr każda.'],
  lewar: ['Lewar hydrauliczny', 0, 'Kolejowy, dziesięć ton.'],
  przebijak: ['Przebijak do stropu', 0, 'Lewar i rury. Strop nie ma szans.'],
  saperka: ['Saperka', 60, 'Do kopania. W ziemi.'],
  olej: ['Bańka ropy', 30, 'Psy gubią na niej trop.'],
  butelka: ['Pusta butelka', 1, 'Rzuć (G), żeby odwrócić uwagę.'],
  kamyki: ['Garść kamyków', 0, 'Leżały przy torach.'],
  grzechotka: ['Grzechotka', 0, 'Rzucona hałasuje dwa razy dłużej.'],
  ziemniak: ['Ziemniak', 1, 'Zwykły ziemniak.'],
  scyzoryk: ['Scyzoryk', 35, 'Mały, ale własny.'],
  pieczec: ['Pieczęć z ziemniaka', 0, 'Orzeł trochę krzywy.'],
  blankiet: ['Blankiet urzędowy', 180, 'Czysty druk z ratusza.'],
  przepustka: ['Lewa przepustka', 0, 'Strażnicy z daleka jej wierzą.'],
  aparat: ['Aparat Druh', 0, 'Klawisz C.'],
  film: ['Film 12 klatek', 28, 'Do Druha.'],
  karty: ['Trzy karty', 40, 'Lekko podgięte.'],
  talon: ['Talon na samochód', 380, 'Ludzie zabijali za mniej.'],
  zwolnienie: ['Nakaz zwolnienia', 0, 'Podpis prawdziwy, treść mniej.'],
  lampy: ['Lampy radiowe', 38, 'Do podsłuchu.'],
  kable: ['Kable', 14, 'Do podsłuchu.'],
  podsluch: ['Podsłuch radia MO', 0, 'Użyj, żeby zobaczyć patrole na mapie.', 'radio']
};
export const REC = [
  ['lewar', 'rury', 'przebijak'],
  ['drut', 'pilnik', 'wytrych'],
  ['eter', 'szmatka', 'chusta'],
  ['bandaz', 'spirytus', 'opatrunek'],
  ['ziemniak', 'scyzoryk', 'pieczec'],
  ['pieczec', 'blankiet', 'przepustka'],
  ['butelka', 'kamyki', 'grzechotka'],
  ['lampy', 'kable', 'podsluch']
];
const KEEP = { scyzoryk: 1 },
  IN = k => ITEMS[k][0];

/* ---------- miejsca ---------- */
export const PL = {};
const taken = new Set();
function pick(kinds, x, z) {
  let b = null,
    d = 1e9;
  for (const q of W.doorsAll) {
    if (taken.has(q) || !kinds.includes(q.k)) continue;
    const e = Math.hypot(q.door.x - x, q.door.z - z);
    if (e < d) {
      d = e;
      b = q;
    }
  }
  taken.add(b);
  return b;
}
const spot = (d, label, fn, o = {}) => {
  const q = { x: d.x, z: d.z, r: 2.4, label, fn, ...o };
  G.spots.push(q);
  return q;
};
export function npc(o, x, z, name, extra = {}) {
  const [a, b] = W.nearFree(x, z);
  const n = new Actor(o, a, b, 'npc');
  Object.assign(n, { keep: 1, still: 1, safe: 1, name, friend: 1 }, extra);
  poznaj(name, n.o);
  return n;
}
const SKLEPY = [];
export const gdzieKupic = id => {
  const L = SKLEPY.filter(q => q.L.includes(id));
  return L.sort((a, b) => dist(a.door, G.p) - dist(b.door, G.p))[0] || null;
};
export async function job(fn) {
  if (G.job) return toast('Najpierw skończ to, co zacząłeś');
  const f = new Flow('job');
  G.job = f;
  try {
    await fn(f);
    s().stats.jobs++;
  } catch (e) {
    if (e !== 'fail') console.error(e);
    else toast(f.why || 'Zlecenie przepadło');
  } finally {
    f.end();
    G.job = null;
  }
}
const timed = (f, T, txt, mk, ok) => {
  T *= G.trud?.('czas') || 1;
  const t0 = G.time;
  f.mk = [mk];
  return f.until(() => {
    const l = T - (G.time - t0);
    f.obj = `${txt} (${Math.max(0, l | 0)} s)`;
    if (l < 0) {
      f.why = 'Za późno';
      throw 'fail';
    }
    return ok();
  });
};
const farDoor = (a, b, from = G.p) => {
  for (let i = 0; i < 200; i++) {
    const q = pickR(W.doorsAll),
      d = Math.hypot(q.door.x - from.x, q.door.z - from.z);
    if (d > a && d < b && !taken.has(q)) return q.door;
  }
  return pickR(W.doorsAll).door;
};

/* ---------- pora dnia i wiedza z targu ---------- */
export const hour = () => s().t / 60,
  wie = k => !!s().fl['p_' + k]; // wie: plotka potwierdzona na targowisku
export const inH = (a, b, h = hour()) => (a < b ? h >= a && h < b : h >= a || h < b);
export const HOURS = { Delikatesy: [6, 20], 'Artykuły żelazne': [8, 18], Apteka: [7, 21], Krawiec: [9, 18], 'Kiosk Ruch': [6, 21] },
  isOpen = n => !HOURS[n] || inH(...HOURS[n]);
const hh = h => String(h).padStart(2, '0') + ':00',
  plot = d => !!d && (G.story?.mk || []).some(m => m && dist(m, d) < 4);
const CLOSED = [
  'Zamknięte. W środku ktoś liczy kasę i udaje, że go nie ma.',
  'Krata na oknie, światło na zapleczu. Handel nigdy nie śpi, tylko się przebiera.',
  'Kartka: „Zaraz wracam”. Papier zdążył pożółknąć.',
  'Kartka: „Remanent”. Zza drzwi pachnie kiełbasą i kawą.'
];
/* wejście do sklepu: po godzinach od zaplecza z dopłatą, a sprawy z fabuły bez dopłaty */
async function visit(name, L, door) {
  let mul = wie('zn_' + name) ? 0.8 : 1;
  if (!isOpen(name)) {
    const [a, b] = HOURS[name],
      p = plot(door);
    if (
      (await ask(name, `${pickR(CLOSED)} Czynne ${hh(a)}–${hh(b)}.`, [
        { t: 'Zapukaj od zaplecza', s: p ? '„Od Lampy? To po dziennej cenie.”' : 'ceny o jedną trzecią wyższe' },
        'Wróć w godzinach otwarcia'
      ])) === 1
    )
      return;
    if (!p) mul *= 1.33;
  }
  shop(name, L, mul);
}

/* ---------- socjotechnika ---------- */
export async function social(a, text, o = {}) {
  let base =
      (inH(21, 5) && s().town < 45 && !o.noc ? 0.1 : 0) +
      (o.dc ?? 0) -
      ((a.name === 'Teofil' && wie('teofil')) || (a.name === 'Telefonistka Irena' && wie('irena')) ? 0.2 : 0),
    look = s().look,
    dis = o.look && o.look.includes(look) ? 0.3 : 0,
    P = v => clamp(v - base, 0.05, 0.95),
    pc = v => Math.round(P(v) * 100) + '%';
  let known = a.known ? (a.honest ? 'uczciwy' : 'łasy na pieniądze') : '';
  for (;;) {
    const pr = o.price || 150,
      L = [
        { t: 'Zagadaj po ludzku', s: pc(0.4 + lvl('gadka') * 0.09 + s().town * 0.004), k: 'chat' },
        { t: o.bluff || 'Podaj się za kontrolera z centrali', s: pc(0.25 + lvl('gadka') * 0.1 + dis) + (dis ? ', pomaga przebranie' : ''), k: 'bluff' },
        { t: 'Nastrasz', s: pc(0.3 + lvl('walka') * 0.11), k: 'scare' },
        { t: `Posmaruj (${pr} zł)`, off: s().money < pr, s: known, k: 'pay' }
      ];
    if (has('papierosy') && !a.known) L.push({ t: 'Poczęstuj papierosem i wybadaj', s: 'zdradzi, czy bierze', k: 'probe' });
    if (has('wodka') && !a.wypil) L.push({ t: 'Postaw butelkę i nalej', s: 'po kieliszku łatwiej się dogadać', k: 'wod' });
    L.push({ t: 'Odejdź', k: 'no' });
    const c = L[await ask(a.name, text, L, a)].k;
    if (c === 'no') return false;
    if (c === 'wod') {
      give('wodka', -1);
      a.wypil = 1;
      if (a.honest && Math.random() < 0.35) {
        await ask(a.name, 'Na służbie nie piję. Butelkę zatrzymam jako dowód. Dowód zaraz zbadam.', ['Na zdrowie'], a);
        base -= 0.1;
      } else {
        base -= 0.3;
        a.known = 1;
        known = a.honest ? 'uczciwy, ale już miękki' : 'łasy na pieniądze i na kieliszek';
        text = 'No to siup. Pan jest swój człowiek. Tak właściwie to o co pan pytał?';
      }
      xp('gadka', 8);
      continue;
    }
    if (c === 'probe') {
      G.fajka();
      a.known = 1;
      known = a.honest ? 'uczciwy' : 'łasy na pieniądze';
      xp('gadka', 6);
      await ask(
        a.name,
        a.honest
          ? 'Wie pan, ja tu piętnaście lat i ani jednej skargi. I tak ma zostać.'
          : 'Pensja? Panie, za tę pensję to ja mogę co najwyżej stać i patrzeć w drugą stronę.',
        ['Rozumiem'],
        a
      );
      continue;
    }
    if (c === 'pay') {
      cash(-pr, 'łapówka');
      if (a.honest) {
        await ask(a.name, 'Pan mi to daje? Mnie? Proszę zostać na miejscu.', ['Cholera'], a);
        xp('gadka', 5);
        return 'betrayed';
      }
      xp('gadka', 14);
      return 'paid';
    }
    const p = P(c === 'chat' ? 0.4 + lvl('gadka') * 0.09 + s().town * 0.004 : c === 'bluff' ? 0.25 + lvl('gadka') * 0.1 + dis : 0.3 + lvl('walka') * 0.11);
    if (Math.random() < p) {
      xp(c === 'scare' ? 'walka' : 'gadka', 20);
      return c;
    }
    xp('gadka', 6);
    a.tries = (a.tries || 0) + 1;
    if (a.tries > 1) {
      await ask(a.name, 'Dość tego. Pan mi tu mąci w głowie.', ['Odejdź'], a);
      return 'betrayed';
    }
    text = 'Nie kupuję tego. Mów pan jeszcze raz, tylko do rzeczy.';
  }
}
export const RUM = [
  'Sprzątaczka z banku to wstaje przed kogutem. Na czwartą idzie, codziennie, choćby niedziela.',
  'Bank? Na placu Sobieskiego, numer sześć. Innego w mieście nie ma.',
  'W kościele Świętego Wawrzyńca organy starsze niż wszystkie grzechy w tym mieście. Z tysiąc siedemset szesnastego.',
  'Na targowisku jeden taki kręci trzy karty. Moja siostra przegrała tam palto.',
  'Radny Gawron co wieczór „na spacer” do parku pałacowego chodzi. Z nie swoją żoną.',
  'Więzienie ma kształt krzyża. Kto tam trafi, ma czas pomyśleć dlaczego.',
  'Apteka eter sprzedaje. A ślusarz mówi, że drut i pilnik otworzą wszystko.',
  'Podobno sędzia lubi karty bardziej niż kodeks.',
  'Przy starym młynie po zmroku lepiej nie pytać, co jest w workach.',
  'Pod Bykiem grają jazz. Milicja udaje, że nie słyszy.',
  'Szpital szuka kierowcy karetki. Poprzedni pomylił gaz z hamulcem.',
  'W skarbcu przed wypłatami leży tyle, że można by postawić kilkadziesiąt willi.',
  'Tylko głupi płaci nową pięćsetką. Sklepy mają spisane numery.',
  'Pieczęć z ziemniaka? Nie takie rzeczy się w czterdziestym piątym robiło.'
];
async function talk(a) {
  if (a.kind === 'mo') return talkMO(a);
  if (a.kind === 'guard') return talkGuard(a);
  if (a.kind === 'gang') return toast(`${CL[a.clan].n}: „Z szefem gadaj, nie z nami.”`);
  if (a.kind === 'npc') return toast(`${a.name} nie ma teraz głowy do rozmów`);
  const st = a.st;
  a.st = 'busy';
  a.yaw = Math.atan2(G.p.x - a.x, G.p.z - a.z);
  a.pose.talk = 1;
  try {
    const r = await ask(
      a.name,
      a.said
        ? 'No, co jeszcze?'
        : pickR([
            `Idę ${a.role || 'do domu'}. Pada jak z cebra, a pan mnie zaczepia.`,
            'Ja nic nie widziałem. Cokolwiek to było.',
            'Pan z gazowni? Nie? To dobrze, bo gazu i tak nie ma.',
            'Szybko, bo mi się kolejka rozejdzie.',
            'Pan wygląda na kogoś, kto pyta. Tacy krótko tu mieszkają.',
            `Znamy się? ${a.role ? 'Bo ja akurat ' + a.role + '.' : ''}`,
            'Ma pan ogień? Nie? To po co pan staje.'
          ]),
      [
        'Co słychać w mieście?',
        'Jest jakaś robota?',
        { t: 'Daj czekoladę', off: !has('czekolada') },
        { t: 'Zwiń portfel', s: Math.round((0.35 + lvl('skr') * 0.11) * 100) + '%' },
        'Sprowokuj bójkę',
        'Nic takiego'
      ],
      a
    );
    a.said = 1;
    if (r === 0) {
      const i = (s().fl.rum = (s().fl.rum ?? -1) + 1) % RUM.length;
      await ask(a.name, RUM[i], ['Dzięki'], a);
      xp('gadka', 4);
      G.rumor?.(i, a.name);
      if (i === 0) s().fl.code3 = 1;
      if (i === 1) s().fl.code2 = 1;
    }
    if (r === 1) {
      if (G.job) await ask(a.name, 'Widzę, że pan już zajęty.', ['Fakt'], a);
      else {
        const w = pickR([0, 1]);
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
    if (r === 2) {
      give('czekolada', -1);
      s().town += 3;
      xp('gadka', 8);
      toast('Miasto lubi cię odrobinę bardziej');
    }
    if (r === 3) {
      if (Math.random() < 0.35 + lvl('skr') * 0.11) {
        cash(a.money, 'cudzy portfel');
        a.money = 0;
        xp('skr', 12);
        s().town -= 1;
      } else {
        toast('„Złodziej!”');
        C.crime(1, a.x, a.z);
        a.st = a.nerve > 0.5 ? 'fight' : 'flee';
        a.fl = 8;
        return;
      }
    }
    if (r === 4) {
      a.st = a.nerve > 0.35 ? 'fight' : 'flee';
      a.fl = 8;
      return;
    }
  } catch {
  } finally {
    a.pose.talk = 0;
    if (a.st === 'busy') a.st = st;
  }
}
async function talkMO(a) {
  const v = a.v;
  a.st = 'busy';
  try {
    const r = await ask(
      'Milicjant',
      inH(21, 5)
        ? 'Obywatelu, godzina późna. Jakiś problem?'
        : pickR([
            'Obywatelu, proszę nie tamować ruchu. Jakiś problem?',
            'Dowodzik jest? Żartowałem. Na razie. Czego?',
            'Stoicie, obywatelu. Stanie bywa podejrzane.'
          ]),
      [
        { t: 'Poproś o cynk (80 zł)', off: s().money < 80, s: a.known ? (a.honest ? 'uczciwy' : 'bierze') : 'nie wiesz, czy bierze' },
        { t: 'Poczęstuj papierosem', off: !has('papierosy') },
        'Żaden, dobranoc',
        {
          t: 'Kup parasol ochronny na 2 dni (240 zł)',
          off: s().money < 240 || G.parasol?.(),
          s: G.parasol?.() ? 'masz opłacony' : 'przymknie oko na drobiazgi'
        }
      ],
      a
    );
    if (r === 0) {
      cash(-80);
      if (a.honest) {
        toast('„Próba przekupstwa funkcjonariusza!”');
        C.setStars(2);
      } else {
        G.reveal = G.time + 240;
        xp('gadka', 15);
        toast('Patrole widać teraz na mapie (4 minuty)');
      }
    }
    if (r === 3) {
      cash(-240, 'na fundusz wdów');
      if (a.honest) {
        toast('„Wdów? Moja żona żyje, obywatelu!”');
        C.setStars(2);
      } else {
        s().fl.parasol = s().day + 1;
        xp('gadka', 25);
        toast('„Drobiazgów nie widzę. Grubych rzeczy nie da się nie widzieć.”', 5000);
      }
    }
    if (r === 1) {
      G.fajka();
      a.known = 1;
      toast(a.honest ? 'Ten jest uczciwy. Nie próbuj.' : 'Ten bierze.');
      xp('gadka', 5);
    }
  } catch {
  } finally {
    if (a.st === 'busy') a.st = 'walk';
  }
}
async function talkGuard(a) {
  if (a.bribed) return toast('„Ja tu nikogo nie widzę.”');
  if (has('przepustka') && !a.seenP) {
    a.seenP = 1;
    if ((await ask(a.name, 'Stać. Przepustka jest?', ['Pokaż przepustkę', 'Schowaj ją'], a)) === 0) {
      if (Math.random() < 0.75 + lvl('gadka') * 0.05) {
        a.bribed = 1;
        toast('Strażnik salutuje orłowi z ziemniaka');
        xp('gadka', 20);
        return;
      }
      toast('„Ten orzeł ma dwa ogony!”');
      a.al = 1.2;
      return;
    }
  }
  try {
    const r = await social(a, 'Tu nie wolno. Czego?', {
      price: Math.round((a.price || 120) * (wie(a.name === 'Klawisz' ? 'klawisze' : 'straz') ? 0.5 : 1)),
      dc: 0.1,
      look: a.dis || ['kombinezon', 'garnitur'],
      bluff: 'Podaj się za kontrolę'
    });
    if (r === 'betrayed') a.al = 1.2;
    else if (r) {
      a.bribed = 1;
      toast(r === 'paid' ? 'Kupiony. Patrzy w drugą stronę.' : 'Uwierzył. Masz spokój.');
    }
  } catch {}
}

/* ---------- frakcje ---------- */
export const CL = {
  tory: {
    n: 'Torowi',
    boss: 'Semafor',
    d: 'Kolejarze, bocznice, wagony, które „zgubiły drogę”.',
    o: { coat: '#1f2a3a', pants: '#1f2a3a', hat: 'kaszkiet', hatC: '#141c28', long: 0 }
  },
  mlyn: {
    n: 'Młynarze',
    boss: 'Matka Żyto',
    d: 'Mąka, mięso i wszystko, na co są kartki.',
    o: { coat: '#6a5f4c', pants: '#3a3428', hat: 'kaszkiet', hatC: '#7a705c' }
  },
  zamek: {
    n: 'Zamkowi',
    boss: 'Hrabia',
    d: 'Waluta, blankiety, karty i dobre maniery.',
    o: { coat: '#2a1f2c', pants: '#1a161c', hat: 'fedora', hatC: '#1a141c', scarf: '#8a7a3a' }
  }
};
export function rep(k, n) {
  const r = s().rep;
  r[k] = clamp(r[k] + n, -100, 100);
  toast(`${CL[k].n}: ${n > 0 ? '+' : ''}${n} (${r[k]})`);
  if (n > 5) for (const o in r) if (o !== k) r[o] = clamp(r[o] - 3, -100, 100);
}
export function errand(k, pay, tr = 0) {
  if (k && inH(22, 5)) pay = Math.round(pay * 1.3);
  return job(async f => {
    const d = farDoor(180, 480);
    const T = Math.hypot(d.x - G.p.x, d.z - G.p.z) / 3.1 + 50;
    if (k && !wie('paczki') && Math.random() < 0.5) {
      toast('MO dostała cynk o paczce');
      const w = G.time + 6;
      f.until(() => G.time > w).then(
        () => C.setStars(Math.max(1, G.stars)),
        () => {}
      );
    }
    await timed(f, T, 'Dostarcz paczkę', d, () => !G.p.car && dist(G.p, d) < 2.5);
    cash(pay, 'dostawa');
    xp('jazda', 10);
    if (k) rep(k, 10);
    else s().town += tr;
  });
}
export function debt(k, pay) {
  return job(async f => {
    const d = farDoor(120, 380),
      a = npc(C.look(false), d.x, d.z, 'Dłużnik', { safe: 0, friend: 0 });
    f.clean.push(() => setTimeout(() => a.kill(), 9000));
    let ok = 0;
    a.lab = 'Dłużnik: pogadaj o pieniądzach';
    a.fn = async () => {
      try {
        const r = await social(a, 'Trzysta? Ja nie mam trzystu. Nikt nie ma trzystu.', { price: 20, bluff: 'Podaj się za komornika', look: ['garnitur'] });
        if (r === 'betrayed') {
          a.still = 0;
          a.st = 'fight';
          a.kind = 'ped';
        } else if (r) {
          ok = 1;
          a.fn = null;
        }
      } catch {}
    };
    f.goal('Odzyskaj dług: pogadaj albo użyj pięści', a);
    await f.until(() => ok || a.down);
    cash(pay, 'działka');
    if (a.down) {
      s().town -= 2;
    }
    if (k) rep(k, 12);
  });
}
function sabotage(k) {
  const o = pickR(Object.keys(CL).filter(q => q !== k)),
    d = DEN[o];
  return job(async f => {
    await f.spot(`Zgaś światło u konkurencji: ${CL[o].n}`, { x: d.x + 3, z: d.z + 3, ...near(d, 9) }, 'Otwórz skrzynkę');
    if (!(await lightsOut('Skrzynka: ' + CL[o].n))) {
      f.why = 'Światło zostało, ty musisz znikać';
      for (const a of G.actors) if (a.clan === o) a.hostile = 1;
      throw 'fail';
    }
    xp('wlam', 25);
    cash(160, 'sabotaż');
    rep(k, 15);
    rep(o, -8);
  });
}
const near = (d, r) => {
  const [x, z] = W.nearFree(d.x + r * 0.7, d.z + r * 0.7);
  return { x, z };
};
const DEN = {};
async function boss(k) {
  const c = CL[k],
    r = s().rep[k],
    who = { o: c.o };
  if (r < -40) {
    const p = 200;
    if ((await ask(c.boss, 'Masz tupet, że tu przychodzisz. Dwieście i zapomnimy.', [{ t: `Zapłać ${p} zł`, off: s().money < p }, 'Odejdź'], who)) === 0) {
      cash(-p);
      rep(k, 35);
    }
    return;
  }
  const q = await ask(
    c.boss,
    r > 40 ? 'Dla ciebie zawsze. Mów.' : r > 10 ? 'Dobrze się spisujesz. Czego trzeba?' : 'Nowy. Nowi najpierw pokazują, co potrafią.',
    [
      'Mam ręce do roboty',
      { t: 'Postaw butelkę', off: !has('wodka') },
      { t: 'Ukryjcie mnie przed MO', off: r < 15 || !G.stars, s: r < 15 ? 'wymaga 15 reputacji' : G.stars ? '' : 'nikt cię nie ściga' },
      { t: 'Pożyczcie ludzi na skok', off: r < 40 || s().fl.gang, s: s().fl.gang ? 'załatwione' : 'wymaga 40 reputacji' },
      'Na razie'
    ],
    who
  );
  if (q === 0) {
    const w = await ask(
      c.boss,
      'Są trzy rzeczy do zrobienia.',
      [
        { t: `Dostarcz paczkę (${inH(22, 5) ? 117 : 90} zł)`, s: inH(22, 5) ? 'stawka nocna' : '' },
        'Odzyskaj dług (140 zł)',
        { t: 'Zgaś światło konkurencji (160 zł)', off: !inH(18, 6), s: inH(18, 6) ? '' : 'tylko po zmroku, od 18:00' },
        'Nic z tego'
      ],
      who
    );
    w === 0 ? errand(k, 90) : w === 1 ? debt(k, 140) : w === 2 ? sabotage(k) : 0;
  }
  if (q === 1) {
    give('wodka', -1);
    rep(k, 7);
  }
  if (q === 2) {
    await C.fade(() => {
      C.setStars(0);
      s().t += 90;
      if (s().t >= 1440) {
        s().t -= 1440;
        s().day++;
      }
    });
    toast('Półtorej godziny w piwnicy i cisza');
  }
  if (q === 3) {
    s().fl.gang = k;
    toast(c.n + ' odwrócą uwagę MO w noc skoku');
  }
}

/* ---------- rada miejska i sędzia ---------- */
export const RAD = [
  { id: 'kurek', n: 'Przewodniczący Kurek', d: 'Marzy o samochodzie. Brakuje mu talonu.' },
  { id: 'pliszka', n: 'Radny Pliszka', d: 'Tonie w długach karcianych u Zamkowych.' },
  { id: 'sowa', n: 'Radna Sowa', d: 'Nie bierze. Słucha tylko ludzi z miasta.' },
  { id: 'gawron', n: 'Radny Gawron', d: 'Wieczorami spaceruje z cudzą żoną po parku pałacowym.' },
  { id: 'dudek', n: 'Radny Dudek', d: 'Za butelkę powie wszystko. Wszystkim.' }
];
export const votes = () => Object.values(s().council).filter(v => v === 1).length;
async function council() {
  if (!inH(7, 17)) {
    const p = plot(W.places.ratusz.door);
    if (
      await ask(
        'Woźny ratusza',
        pickR([
          'Urząd śpi, obywatelu. Radni zresztą też, tylko w innych godzinach.',
          'Zamknięte do siódmej. Rada siedzi przy preferansie, ale oficjalnie jej nie ma.'
        ]),
        [
          { t: p ? 'Ja od Lampy. Tylko na słówko' : 'Wciśnij woźnemu 30 zł', off: !p && s().money < 30, s: p ? 'wpuści za darmo' : 'zaprowadzi na górę' },
          'Przyjdę rano'
        ],
        { o: { coat: '#3a4148', hat: 'none', long: 0, must: 1, hair: '#77726a' } }
      )
    )
      return;
    if (!p) cash(-30, 'woźny');
  }
  const c = s().council,
    r = await ask(
      'Ratusz, Prezydium Miejskiej Rady Narodowej',
      `Pięciu radnych, pięć słabości. Po twojej stronie: ${votes()} z 5.`,
      [
        ...RAD.map(q => ({ t: q.n, s: c[q.id] === 1 ? 'twój głos' : c[q.id] === -1 ? 'spalony' : q.d, off: !!c[q.id] })),
        { t: 'Zgłoś wniosek na sesji', off: !votes() },
        'Wyjdź'
      ],
      { o: { coat: '#33363c', long: 0, hat: 'none', hair: '#55504a' } }
    );
  if (r === 6) return;
  if (r === 5) {
    const q = await ask('Sesja rady', 'O co wnosisz?', [
      { t: 'Odwołać nocne patrole przy placu Sobieskiego', off: s().fl.patrole, s: 'większość: 3 głosy' },
      { t: 'Udostępnić plany budynku banku', off: s().fl.plany, s: '2 głosy' },
      { t: 'Umorzyć moje grzywny i gwiazdki', s: '2 głosy' },
      'Rozmyśliłem się'
    ]);
    if (q > 2) return;
    const need = q ? 2 : 3;
    if (c.dudek === 1 && !wie('dudek') && Math.random() < 0.3) {
      c.dudek = -1;
      toast('Dudek się wygadał. Jedzie kontrola z Wrocławia!', 6000);
      C.setStars(3);
      return;
    }
    if (votes() < need) {
      toast('Wniosek przepadł. Ktoś notuje twoje nazwisko.');
      C.setStars(1);
      return;
    }
    if (q === 0) s().fl.patrole = 1;
    if (q === 1) s().fl.plany = 1;
    if (q === 2) C.setStars(0);
    xp('gadka', 40);
    S.good();
    toast('Wniosek przeszedł większością głosów');
    return;
  }
  const q = RAD[r],
    w = {
      o:
        q.id === 'sowa'
          ? { woman: 1, coat: '#3c4a48', hat: 'none' }
          : { coat: pickR(['#2e2c2a', '#3a342c', '#2a2f3a']), hat: 'none', long: 0, fat: 1.15, must: q.id === 'kurek' ? 1 : 0, hair: '#55504a' }
    },
    dn = wie('dudek') ? 1 : 2,
    win = () => {
      c[q.id] = 1;
      xp('gadka', 30);
      S.good();
      toast(q.n + ' głosuje z tobą');
    };
  if (q.id === 'kurek') {
    const z = await ask(
      q.n,
      'Obywatelu, rada jest nieprzekupna. Zwłaszcza pieszo.',
      [
        { t: 'Wręcz talon na samochód', off: !has('talon') },
        ...(wie('kurek') ? [{ t: 'Załatw mu miejsce na czele kolejki po Syrenę (200 zł)', off: s().money < 200, s: 'wiesz z targu, do kogo iść' }] : []),
        'Przyjdę później'
      ],
      w
    );
    if (z === 0) {
      give('talon', -1);
      win();
    }
    if (z === 1 && wie('kurek')) {
      cash(-200, 'kolejka');
      win();
    }
  }
  if (q.id === 'pliszka') {
    const pl = wie('pliszka') ? 125 : 250,
      z = await ask(
        q.n,
        'Wiszę ludziom z zamku dwieście pięćdziesiąt. Oni nie przyjmują uchwał.',
        [
          { t: `Spłać dług (${pl} zł)`, off: s().money < pl, s: pl < 250 ? 'połowę już dawno oddał, targ wie' : '' },
          { t: 'Szepnij słówko Hrabiemu', off: s().rep.zamek < 20, s: 'reputacja u Zamkowych 20' },
          'Później'
        ],
        w
      );
    if (z === 0) {
      cash(-pl);
      win();
    }
    if (z === 1) win();
  }
  if (q.id === 'sowa') {
    if (s().town >= (wie('sowa') ? 6 : 15)) {
      await ask(q.n, 'Ludzie mówią o panu dobrze. To rzadkie w tym mieście. Zagłosuję.', ['Dziękuję'], w);
      win();
    } else await ask(q.n, 'Proszę schować tę kopertę. Niech pan najpierw zrobi coś dla ludzi: karetka, zakupy, dobre słowo.', ['Rozumiem'], w);
  }
  if (q.id === 'gawron') {
    const z = await ask(
      q.n,
      'Spacery są zdrowe. Czego pan chce?',
      [
        { t: 'Połóż zdjęcie na biurku', off: !s().photos.includes('romans'), s: 'potrzebne zdjęcie z parku, wieczorem' },
        { t: 'Podaj imię, ulicę i godzinę', off: !wie('gawron'), s: wie('gawron') ? 'wiesz to z targu' : 'nie znasz szczegółów' },
        'Niczego'
      ],
      w
    );
    if (z < 2) win();
  }
  if (
    q.id === 'dudek' &&
    (await ask(
      q.n,
      'Sucho tu jakoś. Na tej sali.',
      [{ t: wie('dudek') ? 'Postaw butelkę i kiszonego ogórka' : 'Postaw dwie butelki', off: !has('wodka', dn) }, 'Napij się wody'],
      w
    )) === 0
  ) {
    give('wodka', -dn);
    win();
  }
}
export async function judge(need) {
  const a = { o: { coat: '#141416', hat: 'none', hair: '#77726a', must: 1, fat: 1.12 }, name: 'Sędzia Rokita', honest: false, known: 1 },
    kp = wie('sedzia') ? 180 : 300,
    gr = Math.min(0.95, 0.25 + lvl('gadka') * 0.12 + (wie('sedzia') ? 0.3 : 0));
  const L = [
    { t: 'Zagraj z nim o przysługę', s: 'trzy karty, jedna partia' },
    { t: `Koperta (${kp} zł)`, off: s().money < kp },
    { t: 'Zagroź, że rozgłosisz jego hazard', s: Math.round(gr * 100) + '%' },
    'Wyjdź'
  ];
  const r = await ask(
    a.name,
    inH(8, 16) ? 'Sąd ma przerwę. Sąd rozkłada pasjansa. Mów pan szybko.' : 'Sąd zamknięty. Sędzia otwarty. Siadaj pan, brakuje mi czwartego i trzeciego.',
    L,
    a
  );
  let ok = 0;
  if (r === 0) ok = await monte(wie('sedzia') ? 1.2 : 1.7);
  if (r === 1) {
    cash(-kp, 'koperta');
    ok = 1;
  }
  if (r === 2) {
    ok = Math.random() < gr;
    if (!ok) {
      toast('Sędzia dzwoni na komendę');
      C.setStars(3);
      return false;
    }
  }
  if (r === 3) return false;
  if (!ok) {
    await ask(a.name, 'Przegrał pan. Sprawiedliwość bywa ślepa, ale karty widzi.', ['Następnym razem'], a);
    return false;
  }
  xp('gadka', 30);
  if (need) return true;
  s().fl.sedzia = 1;
  await ask(a.name, 'Gdyby pana kiedyś zatrzymali, niech pan poprosi o jeden telefon. Jeden.', ['Zapamiętam'], a);
  return true;
}

/* ---------- sklepy ---------- */
export function shop(name, L, mul = 1) {
  if (typeof mul !== 'number') mul = wie('zn_' + name) ? 0.8 : 1;
  mul *= G.cenaMiasta?.() ?? 1;
  const o = modal(`<button class="x">Wyjdź</button><h2></h2><p class="c"></p><div class="l"></div>`);
  o.s.querySelector('h2').textContent = name;
  const d = () => {
    o.s.querySelector('.c').textContent =
      `Masz ${Math.floor(s().money)} zł.${G.opinia?.() || (mul > 1 ? ' Ceny od zaplecza.' : mul < 1 ? ' Ceny po znajomości.' : '')}`;
    const l = o.s.querySelector('.l');
    l.innerHTML = '';
    for (const k of L) {
      const lk = k.startsWith('@'),
        id = lk ? k.slice(1) : k,
        own = lk && s().fl['l_' + id],
        pr = Math.max(1, Math.round((lk ? { kombinezon: 120, garnitur: 220, kolejarz: 140 }[id] : ITEMS[id][1]) * mul)),
        b = document.createElement('button');
      b.className = 'op';
      b.disabled = own || s().money < pr;
      b.textContent = `${lk ? C.LOOKN[id] : IN(id)}, ${pr} zł`;
      const m = document.createElement('small');
      m.textContent =
        '  ' +
        (lk ? (own ? 'już masz' : 'przebranie, zmienisz w pokoju u Haliny lub w ekwipunku') : ITEMS[id][2] + (s().inv[id] ? ` Masz: ${s().inv[id]}.` : ''));
      b.append(m);
      b.onclick = () => {
        cash(-pr);
        if (lk) s().fl['l_' + id] = 1;
        else if (id === 'film') s().film += 12;
        else give(id);
        d();
      };
      l.append(b);
    }
  };
  d();
}
export function openInv() {
  let sel = null;
  const o = modal(
      '<button class="x">Zamknij</button><h2>Ekwipunek</h2><p>Wskaż dwa przedmioty, żeby spróbować je połączyć. Dwa razy ten sam: użyj. Graty leżą w rupieciach (? na mapie).</p><div class="inv"></div><p class="i"></p><h3>Karta informacji</h3><div class="karta"></div><h3>Ubranie</h3><div class="w inv"></div><h3>Zdjęcia</h3><div class="photos"></div>'
    ),
    q = c => o.s.querySelector(c);
  const d = () => {
    const g = q('.inv');
    g.innerHTML = '';
    const E = Object.keys(s().inv);
    if (!E.length) g.textContent = 'Puste kieszenie.';
    for (const k of E) {
      const b = document.createElement('button');
      b.textContent = IN(k) + (s().inv[k] > 1 ? ' ×' + s().inv[k] : '');
      b.classList.toggle('on', sel === k);
      b.onclick = () => {
        if (!sel) {
          sel = k;
          q('.i').textContent = ITEMS[k][2] + (G.dopisek?.(k) || '');
        } else if (sel === k) {
          use(k);
          sel = null;
        } else {
          const r = REC.find(r => (r[0] === k && r[1] === sel) || (r[1] === k && r[0] === sel));
          if (r) {
            for (const z of [k, sel]) if (!KEEP[z]) give(z, -1);
            give(r[2]);
            xp('wlam', 10);
            S.good();
            q('.i').textContent = 'Zrobione: ' + IN(r[2]) + '. ' + ITEMS[r[2]][2];
          } else {
            S.bad();
            q('.i').textContent = G.zle?.(k, sel) || 'Z tego nic nie będzie.';
          }
          sel = null;
        }
        d();
      };
      g.append(b);
    }
    const w = q('.w');
    w.innerHTML = '';
    for (const k in C.LOOKN)
      if (k === 'plaszcz' || s().fl['l_' + k]) {
        const b = document.createElement('button');
        b.textContent = C.LOOKN[k];
        b.classList.toggle('on', s().look === k);
        b.onclick = () => {
          if (G.stars) return toast('Nie na oczach milicji');
          C.dress(k);
          d();
        };
        w.append(b);
      }
  };
  const use = k => {
    const I = ITEMS[k],
      zj = G.zjedz?.(k);
    if (I[3] === 'grat') {
      const r = G.uzyjGrat(k);
      if (r?.z) {
        o.close();
        toast(r.t, 5500);
      } else q('.i').textContent = r?.t || '';
    } else if (zj) q('.i').textContent = zj;
    else if (I[3] === 'heal') {
      give(k, -1);
      G.p.hp = Math.min(100, G.p.hp + I[4]);
      S.good();
      q('.i').textContent = 'Lepiej.';
    } else if (I[3] === 'radio') {
      o.close();
      radio().then(r => {
        if (r) {
          G.reveal = G.time + 300;
          xp('wlam', 15);
          toast('Słyszysz patrole. Widać je na mapie (5 minut)');
        }
      });
    } else q('.i').textContent = I[2];
  };
  for (const k in s().inv) if (!ITEMS[k]) delete s().inv[k];
  G.karta?.(q('.karta'));
  d();
  const P = q('.photos');
  if (!s().photos.length) P.textContent = 'Jeszcze żadnych.';
  for (const id of s().photos) {
    const f = document.createElement('figure'),
      u = C.shots.get(id);
    if (u) {
      const i = new Image();
      i.src = u;
      i.alt = '';
      f.append(i);
    }
    f.append(PHN[id] || id);
    P.append(f);
  }
}

/* ---------- fotografia ---------- */
export const PHN = {
  kraty: 'Kraty piwnicy banku',
  alarm: 'Skrzynka alarmu',
  drzwi: 'Wejście główne',
  patrol: 'Patrol MO',
  romans: 'Radny Gawron w parku',
  wieza: 'Wieżyczka więzienia'
};
export const photoT = [];
function camera() {
  if (!has('aparat')) return toast('Nie masz aparatu');
  if (G.p.car || G.p.indoor) return;
  if (G.photo) {
    G.photo = null;
    $('#vf').classList.remove('on');
    G.p.m.visible = true;
    G.camP = 0.16;
    return;
  }
  G.photo = { fov: 40 };
  G.camP = 0.06;
  $('#vf').classList.add('on');
  G.p.path = [];
  vf();
}
const vf = () => {
  const t = aim();
  $('#vf p').textContent = `Klatek: ${s().film}. Kółko: zoom, spacja lub dotyk: zdjęcie, C: schowaj.${t ? '  W kadrze: ' + PHN[t.id] : ''}`;
};
function aim() {
  const cam = C.cam,
    v = new cam.position.constructor();
  for (const t of photoT) {
    if (s().photos.includes(t.id) || (t.when && !t.when())) continue;
    const q = t.a || t;
    const d = Math.hypot(q.x - G.p.x, q.z - G.p.z),
      mx = t.r * (1 + lvl('foto') * 0.12);
    if (d > mx) continue;
    v.set(q.x, t.y, q.z).project(cam);
    if (
      v.z < 1 &&
      Math.abs(v.x) < 0.5 &&
      Math.abs(v.y) < 0.62 &&
      (d * cam.fov) / 40 < mx * 0.8 &&
      W.los(G.p.x, G.p.z, q.x + (q.nx || 0), q.z + (q.nz || 0), 2.5)
    )
      return t;
  }
  return null;
}
function snap() {
  if (!G.photo) return;
  if (s().film < 1) return toast('Koniec filmu. Kiosk przy dworcu ma nowe.');
  s().film--;
  S.shutter();
  const t = aim();
  $('#fade').style.transition = 'none';
  $('#fade').style.opacity = 0.8;
  setTimeout(() => {
    $('#fade').style.transition = '';
    $('#fade').style.opacity = 0;
  }, 70);
  if (t) {
    C.render();
    const el = C.R.domElement,
      c = document.createElement('canvas');
    c.width = 360;
    c.height = 240;
    const h = el.height * 0.7,
      w = Math.min(el.width, h * 1.5);
    c.getContext('2d').drawImage(el, (el.width - w) / 2, (el.height - h) / 2, w, h, 0, 0, 360, 240);
    C.shots.set(t.id, c.toDataURL('image/jpeg', 0.8));
    s().photos.push(t.id);
    xp('foto', 28);
    t.on?.();
    S.good();
    toast('Mam to: ' + PHN[t.id]);
  } else xp('foto', 2);
  for (const a of G.actors)
    if (a.kind === 'mo' && !G.stars && a.sees(G.p, 16) && s().look !== 'garnitur') {
      toast('„Obywatelu, co wy tu fotografujecie?!”');
      C.setStars(1);
    }
  vf();
}

/* ---------- praca za kółkiem ---------- */
async function drive(kind) {
  const amb = kind === 'sanit',
    h = hour(),
    stawka = amb ? (inH(22, 6, h) ? 1.4 : 1) : inH(22, 5, h) ? 1.5 : inH(6, 9, h) || inH(14, 18, h) ? 1.2 : 1,
    was = s().look,
    base = amb ? W.places.szpital.door : PL.taxi;
  await job(async f => {
    if (amb) {
      s().fl.l_sanitariusz = 1;
      C.dress('sanitariusz');
    }
    const [x, z] = roadNear(base.x, base.z);
    let car = new Car(kind, x[0], x[1], z, { keep: 1, owned: 1, parked: 1 });
    f.clean.push(() => {
      car.keep = 0;
      car.pas = null;
      if (amb) C.dress(was);
    });
    toast(stawka > 1.3 ? 'Zmiana nocna: stawka wyższa, ulice puste' : stawka > 1 ? 'Godziny szczytu: klienci płacą lepiej' : 'Zwykła zmiana, zwykła stawka');
    f.goal(amb ? 'Wsiądź do sanitarki' : 'Wsiądź do taksówki', car);
    const inn = () => {
      if (car.hp <= 0) {
        f.why = 'Auto rozbite';
        throw 'fail';
      }
      return G.p.car === car;
    };
    await f.until(inn);
    let tot = 0;
    for (let i = 0; i < 3; i++) {
      const d = farDoor(220, 620),
        a = npc(C.look(), d.x, d.z, amb ? 'Ranny' : 'Klient', { friend: 1 });
      f.clean.push(() => a.kill());
      if (amb) a.pose.crouch = 1;
      const D = Math.hypot(d.x - G.p.x, d.z - G.p.z);
      await timed(
        f,
        D / 7 + 45 - i * 4,
        amb ? `Pacjent ${i + 1} z 3` : `Kurs ${i + 1} z 3`,
        W.podjazd(d),
        () => inn() && W.podDrzwiami(car, d, 11) && Math.abs(car.v) < 1.5
      );
      a.kill();
      car.pas = a.o;
      S.click();
      const to = amb ? base : farDoor(250, 650, d),
        hp = car.hp;
      await timed(
        f,
        Math.hypot(to.x - d.x, to.z - d.z) / 7.5 + 40 - i * 4,
        amb ? 'Do szpitala, ostrożnie' : 'Zawieź klienta',
        W.podjazd(to),
        () => inn() && W.podDrzwiami(car, to) && Math.abs(car.v) < 1.5
      );
      car.pas = null;
      const pay = 50 + i * 25 + lvl('jazda') * 8 - Math.round((hp - car.hp) * 0.6);
      cash(Math.round(Math.max(15, pay) * stawka), amb ? 'dyżur' : 'kurs');
      xp('jazda', 18);
      if (amb) {
        s().town += 4;
        tot++;
      }
    }
    toast(amb ? 'Zmiana skończona. Trzy osoby przeżyły noc.' : 'Koniec zmiany');
  });
}
export function roadNear(x, z) {
  const k = W.nearNode(x, z, 1),
    n = W.nodes[k],
    e = n.e.find(e => e.car && !e.pr) || n.e.find(e => e.car),
    m = W.nodes[e.to],
    y = Math.atan2(m.x - n.x, m.z - n.z);
  return [[n.x, n.z], y];
}
async function threeCards() {
  const who = { o: { coat: '#5a4a30', hat: 'kaszkiet', hatC: '#6a5a3a', must: 1, long: 0 } },
    fr = Math.min(0.95, 0.3 + lvl('gadka') * 0.08 + lvl('foto') * 0.08 + (wie('franek') ? 0.35 : 0));
  const r = await ask(
    'Franek Trzykartka',
    'Czerwona wygrywa, czarna przegrywa! Oko szybsze od ręki, ręka szybsza od milicji!',
    [
      { t: 'Postaw 20 zł', off: s().money < 20 },
      { t: 'Postaw 100 zł', off: s().money < 100, s: 'tu już kantuje' },
      { t: 'Przyłap go na podmianie', off: s().fl.frday === s().day, s: s().fl.frday === s().day ? 'dziś już pilnuje rękawów' : Math.round(fr * 100) + '%' },
      { t: 'Rozłóż własny stolik', off: !has('karty'), s: has('karty') ? '' : 'potrzebne trzy karty od pasera' },
      'Nie gram'
    ],
    who
  );
  if (r === 0 || r === 1) {
    const b = r ? 100 : 20,
      w = await monte(r ? 1.8 : 1.1, r === 1 && Math.random() < 0.5);
    cash(w ? b : -b, w ? 'wygrana' : 'przegrana');
  }
  if (r === 2) {
    s().fl.frday = s().day;
    if (Math.random() < fr) {
      cash(150, 'za milczenie');
      xp('gadka', 20);
    } else {
      toast('„Panowie, ten pan mi ubliża!”');
      for (let i = 0; i < 2; i++) {
        const a = npc(CL.zamek.o, G.p.x + 3, G.p.z + i * 2, 'Naganiacz', { still: 0, safe: 0, friend: 0, keep: 0, kind: 'gang', clan: 'zamek' });
        a.hostile = 1;
      }
    }
  }
  if (r === 3)
    for (let i = 0; i < 5; i++) {
      const b = 30 + i * 20,
        q = await ask(
          'Twój stolik',
          `Klient kładzie ${b} zł i mruży oczy. Runda ${i + 1} z 5.`,
          [{ t: 'Graj uczciwie', off: s().money < b }, { t: 'Podmień kartę', off: s().money < b, s: 'zysk pewniejszy, ale patrzą ci na ręce' }, 'Zwiń stolik'],
          who
        );
      if (q === 2) break;
      const hot = Math.random() < 0.07 + i * 0.03 + (q ? 0.1 - lvl('skr') * 0.015 : 0);
      if (hot) {
        toast('Naganiacz gwiżdże: patrol!');
        C.setStars(Math.max(G.stars, 1 + q));
        break;
      }
      const win = Math.random() < (q ? 0.88 : 0.5);
      cash(win ? b : -b);
      xp('gadka', 6);
    }
}
async function band(name, bpm, key) {
  const h = await ask(name, 'Brakuje nam jednego do składu. Umiesz trzymać rytm?', ['Gram', 'Tylko posłucham'], {
    o: { coat: '#26282e', hat: 'fedora', long: 0, scarf: '#8a7a3a' }
  });
  if (h) {
    G.p.hp = 100;
    toast('Trzy kawałki i świat boli mniej');
    return;
  }
  const { ok, q } = await rhythm(name, bpm);
  if (ok) {
    cash((30 + q * 70) | 0, 'do kapelusza');
    s().town += 3;
    xp('gadka', 14);
    if (!s().fl['b_' + key]) {
      s().fl['b_' + key] = 1;
      toast('Masz alibi: cała sala widziała, że grałeś');
    }
    if (G.stars === 1) C.setStars(0);
  } else toast('Perkusista patrzy z litością');
}

/* ---------- wycinki z gazet: fakty ---------- */
export const CLIPS = [
  [
    'bank',
    'Skok stulecia',
    'W nocy 19 sierpnia 1962 r. z oddziału Narodowego Banku Polskiego przy placu Sobieskiego 6 zniknęło 12 531 000 zł, w tym 3,5 mln w banknotach używanych. Przeciętna pensja wynosiła wtedy około 1,7 tys. zł.'
  ],
  [
    'ratusz',
    'Szanowani obywatele',
    'Sprawcami okazali się miejscowi, wcześniej niekarani: m.in. właściciel zakładu naprawy telewizorów, taksówkarz, rymarz, właściciel warsztatu i skarbnik banku.'
  ],
  ['mlyn', 'Lewar i rury', 'Do skarbca dostali się z piwnicy, przez strop. Użyli urządzenia z hydraulicznego lewara i stalowych rur.'],
  [
    'komenda',
    'Taksówka dla milicji',
    'Milicji brakowało radiowozów, więc korzystała z usług taksówkarza, który sam brał udział w napadzie. Słyszał, jak idzie śledztwo.'
  ],
  ['wawrzyniec', 'Ropa na schodach', 'Klatkę schodową banku zalano ropą, żeby psy nie podjęły tropu. Bilonu nie zabrano, był za ciężki.'],
  [
    'dworzec',
    'Pięćset złotych',
    '1 października 1962 r. żona jednego z organizatorów zapłaciła w sklepie banknotem 500 zł. Sprzedawczyni rozpoznała numer serii.'
  ],
  [
    'sad',
    'Wyrok',
    'Pięciu głównych sprawców skazano na dożywocie, zamienione później na 25 lat. Ostatni wyszedł na wolność w 1979 r. Odzyskano niemal cały łup.'
  ],
  ['kino', 'Hazardziści', 'Historia napadu trafiła do komiksu o kapitanie Żbiku i do filmu „Hazardziści” Mieczysława Waśkowskiego.'],
  [
    'liceum',
    'Chłopak, który patrzył w górę',
    'Mirosław Hermaszewski dorastał w Wołowie i zaczynał od szybowców. W listopadzie 1961 r. wstąpił do szkoły lotniczej w Dęblinie. W 1978 r. poleciał w kosmos jako pierwszy Polak, a w 2011 r. został Honorowym Obywatelem Wołowa. Rozmowy z Mirkiem w grze są zmyślone.'
  ],
  [
    'szpital',
    'Fałszywa wymiana',
    'Numery nowych pięćsetek trafiły do niemal wszystkich sklepów w kraju. Żeby wypłoszyć sprawców, ogłoszono nieprawdziwą wiadomość o wymianie pieniędzy. Zaczęli wydawać szybciej i to ich zgubiło.'
  ],
  [
    'zamek',
    'Tryb doraźny',
    'Proces ruszył 4 grudnia 1962 r. przed Sądem Wojewódzkim we Wrocławiu. Groziła kara śmierci. Oprócz siedmiu uczestników skazano dwadzieścia osób z rodziny i znajomych, za paserstwo, pomoc albo milczenie.'
  ],
  [
    'karol',
    'Czego nie ma w aktach',
    'Milicja odzyskała 11 572 000 zł. Część banknotów sprawcy spalili kilka dni przed zatrzymaniem. Niemal wszystkie akta procesu zniszczyła we Wrocławiu powódź z 1997 r.'
  ]
];

/* ---------- budowa miasta ---------- */
export function setupCity() {
  G.talk = talk;
  const P = W.places,
    H = ['kam', 'dom', 'blok'];
  addEventListener('unhandledrejection', e => {
    if (e.reason === 'fail') e.preventDefault();
  });
  PL.lampa = pick(H, 455, 20);
  PL.bar = pick(H, 545, 110);
  PL.mhd = pick(H, 560, 50);
  PL.zelazny = pick(H, 420, 95);
  PL.apteka = pick(H, 480, 120);
  PL.krawiec = pick(H, 350, 60);
  PL.pokoj = pick(H, 330, 20);
  PL.poczta = pick(H, 280, 80);
  PL.kiosk = pick(['kam', 'dom', 'blok', 'hala', 'szopa'], -440, 350);
  const V = C.scene,
    D = q => q.door,
    sg = (b, t, o) => W.sign(V, t, b, o);
  sg(P.komenda, 'KOMENDA MO', { c: '#7fb0ff', w: 2.9, y: 3.62 });
  sg(P.kino, 'KINO ZEW', { c: '#ff4a3a', y: 5, w: 5 });
  sg(PL.bar, 'POD BYKIEM', { c: '#ff4a3a', w: 4 });
  sg(PL.mhd, 'DELIKATESY', { c: '#ffd27a', w: 4 });
  sg(PL.apteka, 'APTEKA', { c: '#7ff0a0', w: 3.2 });
  sg(PL.lampa, 'TELEWIZORY · NAPRAWA', { c: '#9fd0ff', w: 4.4 });
  sg(PL.zelazny, 'ARTYKUŁY ŻELAZNE', { neon: 0, c: '#e8dfc8', bg: '#3a1512', w: 4 });
  sg(PL.krawiec, 'KRAWIEC', { neon: 0, c: '#e8dfc8', bg: '#1c2a3a', w: 3 });
  sg(PL.poczta, 'POCZTA', { neon: 0, c: '#e8dfc8', bg: '#5a1512', w: 3 });
  sg(P.ratusz, 'RATUSZ', { neon: 0, c: '#e8dfc8', bg: '#1d1a16', w: 3 });
  sg(P.sad, 'SĄD', { neon: 0, c: '#e8dfc8', bg: '#1d1a16', w: 2 });
  sg(P.szpital, 'SZPITAL', { c: '#ff5a4a', w: 3.2, y: 4.35 });
  sg(PL.kiosk, 'RUCH', { c: '#ffd27a', w: 2.2, y: 2.8 });
  const sh = (b, icon, name, L) => {
    SKLEPY.push({ n: name, L, door: D(b) });
    return spot(
      D(b),
      () => (isOpen(name) ? name : name + ' (zamknięte, zaplecze)'),
      () => visit(name, L, D(b)),
      { icon, name, ic: '#8fd06a' }
    );
  };
  sh(PL.mhd, 'D', 'Delikatesy', ['chleb', 'wodka', 'czekolada', 'papierosy', 'carmeny', 'ziemniak', 'butelka', 'szmatka']);
  sh(PL.zelazny, 'Ż', 'Artykuły żelazne', ['lom', 'rury', 'drut', 'pilnik', 'saperka', 'scyzoryk', 'olej', 'lampy', 'kable']);
  sh(PL.apteka, 'A', 'Apteka', ['bandaz', 'spirytus', 'eter', 'szmatka']);
  sh(PL.krawiec, 'K', 'Krawiec', ['@kombinezon', '@garnitur', '@kolejarz']);
  sh(PL.kiosk, 'R', 'Kiosk Ruch', ['papierosy', 'carmeny', 'film', 'czekolada']);
  spot(
    D(PL.pokoj),
    'Pokój u Haliny',
    async () => {
      const r = await ask(
        'Halina',
        'Mokry jesteś. Siadaj, zanim kałuża dojdzie do dywanu.',
        ['Prześpij się do wieczora', 'Prześpij się do rana', 'Zjedz coś', { t: 'Posiedź dwie godziny przy herbacie', s: 'czas mija, świat nie' }, 'Wychodzę'],
        HALINA
      );
      if (r === 3)
        await C.fade(() => {
          s().t += 120;
          if (s().t >= 1440) {
            s().t -= 1440;
            s().day++;
          }
        });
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
        G.p.hp = 100;
        G.najedzony?.(60);
      }
    },
    { icon: 'H', name: 'Pokój u Haliny' }
  );
  spot(
    D(PL.bar),
    'Bar Pod Bykiem',
    async () => {
      const n = inH(15, 4),
        r = await ask(
          'Bar Pod Bykiem',
          n ? 'Dym, saksofon i ludzie, którzy nikogo nie znają.' : 'Krzesła na stołach. Barman zmywa wczorajszy wieczór. Paser i tak siedzi.',
          [
            'Paser przy ostatnim stoliku',
            { t: 'Zagraj z triem Mglisty Saksofon', off: !n, s: n ? '' : 'grają od 15:00' },
            { t: 'Postaw kolejkę wszystkim (60 zł)', off: s().money < 60 || !n, s: n ? 'miasto cię polubi' : 'nie ma komu' },
            'Wychodzę'
          ],
          { o: { coat: '#4a2a26', hat: 'none', must: 1, fat: 1.18, long: 0 } }
        );
      if (r === 0) shop('Paser', ['talon', 'blankiet', 'karty', 'wodka', 'eter']);
      if (r === 1) band('Mglisty Saksofon', 100, 'jazz');
      if (r === 2) {
        cash(-60);
        s().town += 6;
        toast('Połowa sali zna teraz twoje imię. To dobrze i źle.');
      }
    },
    { icon: 'B', name: 'Bar Pod Bykiem' }
  );
  const T = W.nearFree(216, 215);
  PL.targ = { x: T[0], z: T[1] };
  W.prop(V, (g, c) => g.box(T[0], T[1], 1.4, 0.8, 0, 0.8, 0.3, c('#3a2c1c'), 7));
  W.build.glow(T[0], T[1], 10, '255,178,96', 0.6);
  const fra = npc({ coat: '#5a4a30', hat: 'kaszkiet', hatC: '#6a5a3a', must: 1, long: 0 }, T[0] + 1, T[1] + 1, 'Franek', { ghost: 1 });
  spot({ x: T[0], z: T[1] }, 'Trzy karty', threeCards, { icon: '3', name: 'Targowisko: trzy karty', r: 2.6, when: () => inH(8, 21) });
  const kapM = [],
    kap = W.nearFree(455, 62);
  for (let i = 0; i < 3; i++) kapM.push(npc(C.look(false), kap[0] + i * 1.2, kap[1] + (i % 2), 'Muzykant', { ghost: 1, pose: { talk: 1 } }));
  spot({ x: kap[0] + 1, z: kap[1] + 1.4 }, 'Kapela Zza Muru', () => band('Kapela Zza Muru', 124, 'pod'), {
    icon: '♪',
    name: 'Kapela Zza Muru',
    r: 3.4,
    when: () => inH(14, 3)
  });
  spot(D(P.kino), 'Próba zespołu Nocne Lampy', () => band('Nocne Lampy', 148, 'beat'), { icon: '♪', name: 'Kino Zew: Nocne Lampy', when: () => inH(15, 2) });
  spot(D(P.ratusz), 'Ratusz', council, { icon: 'M', name: 'Ratusz: rada miejska', ic: '#ece4d2' });
  spot(D(P.sad), 'Sąd Rejonowy', () => judge(0), { icon: 'S', name: 'Sąd Rejonowy', ic: '#ece4d2', when: () => !s().fl.sedzia });
  spot(D(P.szpital), 'Zatrudnij się: karetka', () => drive('sanit'), { icon: '+', name: 'Szpital: praca w karetce', ic: '#ff8a7a' });
  const tx = W.nearFree(345, 86);
  PL.taxi = { x: tx[0], z: tx[1] };
  spot(PL.taxi, 'Postój: zmiana na taksówce', () => (G.taksowka ? G.taksowka() : drive('taxi')), { icon: 'T', name: 'Postój taksówek', r: 3 });
  spot({ ...near(P.dworzec.door, 14) }, 'Zbierz kamyki', () => {
    give('kamyki');
    toast('Garść kamyków');
    S.step();
  });
  const dn = { tory: near(P.dworzec.door, 40), mlyn: P.mlyn.door, zamek: P.zamek.door };
  for (const k in CL) {
    const d = (DEN[k] = { x: dn[k].x, z: dn[k].z });
    const b = npc(CL[k].o, d.x + 1, d.z + 1, CL[k].boss, { ghost: 1, pose: { smoke: 1 } });
    if (k === 'mlyn') {
      b.kill();
      npc({ woman: 1, coat: '#6a5f4c', hat: 'chusta', scarf: '#c9c0a4', fat: 1.2 }, d.x + 1, d.z + 1, 'Matka Żyto', { ghost: 1 });
      CL.mlyn.o = { woman: 1, coat: '#6a5f4c', hat: 'chusta', scarf: '#c9c0a4', fat: 1.2 };
    }
    spot(d, `${CL[k].boss} (${CL[k].n})`, () => boss(k), { icon: '♠', name: `${CL[k].n}: ${CL[k].boss}`, ic: '#c98adf', r: 3.2 });
    W.build.glow(d.x, d.z, 9, '255,150,80', 0.5);
  }
  CLIPS.forEach(([k, t, x], i) => {
    const d = near(D(P[k]), k === 'bank' ? 7 : 4);
    spot(
      d,
      'Podnieś wycinek z gazety',
      async () => {
        s().clips.push(i);
        xp('gadka', 10);
        if (i === 0) s().fl.code2 = 1;
        await ask(t, x, ['Schowaj do kieszeni']);
        toast(`Wycinki: ${s().clips.length} z ${CLIPS.length}`);
        if (s().clips.length === CLIPS.length) cash(500, 'nagroda od kronikarza');
      },
      { when: () => !s().clips.includes(i), icon: '?', name: 'Wycinek z gazety', ic: '#ece4d2' }
    );
    const m = W.prop(V, (g, c) => g.box(d.x, d.z, 0.5, 0.35, 0, 0.03, i, c('#e8dfc8'), 7));
    m.userData.clip = i;
    clipM.push([m, i]);
  });
  const pk = W.nearFree(132, 32);
  const g1 = npc({ coat: '#2e2c2a', hat: 'fedora', fat: 1.15 }, ...pk, 'Radny Gawron', { ghost: 1 }),
    g2 = npc({ woman: 1, coat: '#7a2a2a', hat: 'none', hair: '#8a6a3a' }, pk[0] + 0.7, pk[1], 'Nieznajoma', { ghost: 1 });
  const eve = () => {
    const h = s().t / 60;
    return h > 19 || h < 3;
  };
  photoT.push({ id: 'romans', a: g1, y: 1.4, r: 22, when: eve });
  G.love = [g1, g2, eve];
  C.KEYS.KeyC = camera;
  C.KEYS.Space = snap;
  C.KEYS.KeyG = lure;
  G.onGangHit = a => {
    if (a.clan) rep(a.clan, -12);
    for (const b of G.actors) if (b.clan === a.clan && dist(a, b) < 30) b.hostile = 1;
  };
  let t = 0;
  G.each = dt => {
    t -= dt;
    if (G.photo) vf();
    if (t > 0) return;
    t = 1;
    for (const [m, i] of clipM) m.visible = !s().clips.includes(i);
    const e = eve(),
      kv = inH(14, 3);
    fra.m.visible = inH(8, 21);
    for (const a of kapM) a.m.visible = kv;
    g1.m.visible = g2.m.visible = e;
    for (const k in DEN) {
      const d = DEN[k];
      if (dist(d, G.p) < 80 && G.actors.filter(a => a.clan === k).length < 3) {
        const [x, z] = W.nearFree(d.x + rnd(-9, 9), d.z + rnd(-9, 9));
        const o = { ...CL[k].o };
        if (o.woman) Object.assign(o, { woman: 0, scarf: undefined, hat: 'kaszkiet', hatC: '#7a705c', fat: 1.05 });
        const a = new Actor(o, x, z, 'gang');
        Object.assign(a, { clan: k, still: 1, hp: 55, name: CL[k].n, money: rnd(20, 70) | 0, pose: { smoke: Math.random() < 0.5 } });
      }
    }
    for (const a of G.actors)
      if (a.kind === 'gang' && a.clan && !a.hostile && s().rep[a.clan] <= -25 && dist(a, G.p) < 16) {
        a.hostile = 1;
        toast(`${CL[a.clan].n}: „To on! Brać go!”`);
      }
    G.tense = G.actors.some(a => a.hostile);
    A.tense = G.stars > 0 || G.tense;
    const tw = W.places.tower;
    const bh = hour() | 0;
    if (bh !== lastH) {
      lastH = bh;
      S.bell(0.5 * Math.max(0, 1 - Math.hypot(tw[0] - G.p.x, tw[1] - G.p.z) / 500));
    }
    /* znana zmiana warty: przez pół godziny ulice bez patroli */ const luz = wie('patrole') && !G.hold && !G.stars && (inH(2, 2.5) || inH(14, 14.5));
    if (luz && !G.noCops) {
      G.noCops = own = 1;
      toast('Zmiana warty. Pół godziny bez patroli');
      for (const a of [...G.actors]) if (a.kind === 'mo' && !a.keep && dist(a, G.p) > 40) a.kill();
    } else if (!luz && own) {
      own = 0;
      if (!G.hold) G.noCops = 0;
    }
  };
}
const clipM = [];
let lastH = -1,
  own = 0;
export const HALINA = { woman: 1, coat: '#7a1c1c', hat: 'none', hair: '#1a1210', scarf: '#c9b88a' };
function lure() {
  const k = has('grzechotka') ? 'grzechotka' : has('butelka') ? 'butelka' : null,
    p = G.p;
  if (p.car || (p.indoor && !G.zone)) return;
  if (!k) return toast('Nie masz czym rzucić (butelka z delikatesów)');
  give(k, -1);
  const x = p.x - Math.sin(G.camYaw) * 13,
    z = p.z - Math.cos(G.camYaw) * 13,
    go = () => {
      G.lure = { x, z, t: G.time };
      S.crash(0.25);
      G.ping = { x, z, t: 1 };
    };
  setTimeout(go, 450);
  if (k === 'grzechotka') setTimeout(go, 3500);
  xp('skr', 3);
}

/* ---------- menu ---------- */
export function openMenu(tab = 0) {
  const T = ['Umiejętności', 'Ekipa', 'Frakcje i rada', 'Sterowanie', 'Ustawienia', 'Notes', 'Kronika', 'Zapis', 'O autorze'],
    o = modal(
      `<button class="x">Wróć do gry</button><h2>Sekrety Wołowa</h2><div class="tabs"></div><div class="v"></div><p class="wer">wersja ${WERSJA}, ${DATA}</p>`
    ),
    v = o.s.querySelector('.v'),
    bar = (n, q, d) =>
      `<p style="margin:8px 0"><b>${n}</b> ${d}<span style="display:block;height:10px;background:#0002"><span style="display:block;height:10px;width:${q}%;background:#c8281e"></span></span></p>`;
  const show = i => {
    o.s.querySelectorAll('.tabs button').forEach((b, j) => b.classList.toggle('on', i === j));
    const x = s();
    if (i === 0) {
      const E = {
        skr: 'cichsze kroki, trudniej cię dostrzec',
        wlam: 'szersze pola w zamkach i więcej czasu przy sejfie',
        jazda: 'mocniejszy silnik, lepsze stawki',
        walka: 'mocniejszy cios, skuteczniejsze straszenie',
        gadka: 'lepszy blef, tańsze kłopoty z MO',
        foto: 'zdjęcia z większej odległości'
      };
      v.innerHTML =
        Object.keys(C.SK)
          .map(k => bar(C.SK[k], lvl(k) * 20, `poziom ${lvl(k)} z 5: ${E[k]}`))
          .join('') + `<p>Sympatia miasta: ${x.town}. Wycinki: ${x.clips.length} z ${CLIPS.length}. Zlecenia: ${x.stats.jobs}.</p>`;
    }
    if (i === 1) {
      v.innerHTML = Object.keys(x.crew).length ? '' : '<p>Jeszcze nikogo nie masz.</p>';
      const tr = wie('ekipa') ? 70 : 120;
      for (const k in x.crew) {
        v.insertAdjacentHTML('beforeend', bar(C.CREW[k], C.clv(k) * 20, `poziom ${C.clv(k)} z 5`));
        const b = document.createElement('button');
        b.className = 'op';
        b.textContent = `Zapłać za trening (${tr} zł)`;
        b.disabled = x.money < tr || C.clv(k) > 4;
        b.onclick = () => {
          cash(-tr);
          x.crew[k] += 60;
          show(1);
        };
        v.append(b);
      }
    }
    if (i === 2)
      v.innerHTML =
        Object.keys(CL)
          .map(k => bar(CL[k].n, (x.rep[k] + 100) / 2, `${x.rep[k]}: ${CL[k].d}`))
          .join('') +
        '<h3>Rada miejska</h3>' +
        RAD.map(r => `<p style="margin:4px 0"><b>${r.n}</b>: ${x.council[r.id] === 1 ? 'głosuje z tobą' : x.council[r.id] ? 'spalony' : r.d}</p>`).join('') +
        `<h3>Sąsiedzi</h3>${G.sasOpis?.() || ''}<p>Co mówi o tobie miasto: <b>${G.portret?.() || ''}</b></p>`;
    if (i === 7) return rysujZapis(v);
    if (i === 8) return oAutorze(v);
    if (i === 6) return G.kronika?.(v);
    if (i === 5) {
      v.innerHTML = '';
      G.notes ? G.notes(v) : (v.textContent = 'Pusty.');
    }
    if (i === 3)
      v.innerHTML =
        '<p><b>Mysz lub dotyk:</b> klik prowadzi postać, podwójny klik to bieg, przeciągnięcie obraca kamerę. Klik na osobę, auto lub drzwi podchodzi i działa. W aucie przytrzymaj, żeby jechać w stronę wskaźnika.</p><p><b>W A S D</b> ruch, <b>Shift</b> bieg, <b>Ctrl lub X</b> skradanie, <b>E</b> akcja, <b>J</b> przyjmij zlecenie (w aucie służbowym albo w stroju) lub z niego zrezygnuj, <b>F</b> cios (trzy pod rząd to lewy, prawy i sierp, z biegu cios zwala z nóg), <b>Q</b> garda (podniesiona w ostatniej chwili odbija cios), <b>spacja</b> na krawędzi dachu z kierunkiem to skok, a tuż przed lądowaniem przewrót, <b>R</b> zwolnienie czasu, <b>G</b> rzut butelką, <b>C</b> aparat, <b>I</b> ekwipunek, <b>M</b> mapa, <b>spacja</b> skok, a w aucie hamulec, <b>P</b> tryb foto, w aucie <b>C</b> zmiana kamery (też ze środka), <b>L</b> światła, <b>Z X</b> kierunkowskazy, <b>K</b> kogut, <b>V</b> strzał, <b>T</b> zmiana bohatera, <b>N</b> radio i <b>H</b> klakson w aucie, <b>L</b> kogut w taksówce, radiowozie i karetce. Kucnij przy aucie, żeby przy nim majstrować.</p><p><b>Dachy:</b> rynna to wejście na górę (E). W skoku postać sama łapie krawędź: <b>W</b> lub spacja podciąga, <b>A D</b> przesuwa, <b>S</b> puszcza. Z rozbiegu przeskoczysz wąską ulicę. Milicja nie chodzi po dachach ani po kanałach.</p><p>Cień chroni. Pasek pod zdrowiem pokazuje, jak dobrze cię widać. Gwiazdki znikają, gdy MO straci cię z oczu.</p>' +
        opisPada();
    if (i === 4) {
      v.innerHTML = '';
      const add = (t, f) => {
        const b = document.createElement('button');
        b.className = 'op';
        b.textContent = t;
        b.onclick = f;
        v.append(b);
      };
      ['Grafika: oszczędna', 'Grafika: średnia', 'Grafika: pełna, odbicia i cienie'].forEach((t, q) =>
        add(t + (G.q === q ? ' (teraz)' : ''), () => {
          G.autoQ = 0;
          C.quality(q);
          show(4);
        })
      );
      add(A.on ? 'Wycisz dźwięk' : 'Włącz dźwięk', () => {
        mute(!A.on);
        show(4);
      });
      add(L.on ? 'Rozmowy: głos i tekst' : 'Rozmowy: sam tekst, bez głosów', () => {
        ustawLektora({ on: !L.on });
        show(4);
      });
      if (L.on)
        add(`Głośność rozmów: ${Math.round(L.glosnosc * 100)}%`, () => {
          ustawLektora({ glosnosc: L.glosnosc >= 1.5 ? 0.25 : L.glosnosc + 0.25 });
          show(4);
        });
      G.ustawienia?.(add, show);
      add('Album ze zdjęciami', () => {
        o.close();
        G.album?.();
      });
      add('Zapisz grę', () => {
        C.save();
        toast('Zapisano');
      });
      if (G.story)
        add('Powtórz rozdział od początku', () => {
          o.close();
          C.failAll('Od nowa');
        });
      if (G.job)
        add('Porzuć zlecenie', () => {
          o.close();
          G.job.fail('Porzucone');
        });
      add('Prywatność: co gra zapisuje w przeglądarce', () => oPrywatnosci(v, () => show(4)));
      v.append(kawa('wU'));
    }
  };
  T.forEach((t, i) => {
    const b = document.createElement('button');
    b.textContent = t;
    b.onclick = () => show(i);
    o.s.querySelector('.tabs').append(b);
  });
  show(tab);
}
