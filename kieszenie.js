// Przeszukiwanie leżących i tych, którzy w bójce mieli dość: kieszeń po kieszeni, na oczach ulicy. Zawartość losuje się raz, przy pierwszym dotknięciu.
import * as C from './core.js';
import { zapamietaj } from './pamiec.js';
import * as W from './world.js';
import { S } from './audio.js';
import { toast } from './ui.js';
import { ITEMS } from './city.js';
const { G, lvl, xp, cash, give, dist, pickR, rnd } = C,
  s = () => C.s,
  R = Math.random;

const GDZIE = {
  on: ['Kieszenie płaszcza', 'Marynarka', 'Spodnie', 'Buty'],
  ona: ['Płaszcz', 'Torebka', 'Drugie dno torebki'],
  mundur: ['Kieszenie munduru', 'Raportówka', 'Pas']
};
/* rzeczy, które nic nie dają, tylko mówią, kim ktoś był tego dnia */
const DROBIAZG = {
  ped: [
    'Bilet do Wrocławia, w jedną stronę. Nieskasowany.',
    'Zdjęcie dziewczyny. Na odwrocie data i nic więcej.',
    'Recepta sprzed miesiąca. Nikt jej nie zrealizował.',
    'Lista zakupów. Trzy pozycje, dwie skreślone.',
    'Klucz bez breloka. Do czegoś, co już pewnie nie stoi.',
    'Wezwanie na komendę, na jutro, na ósmą.',
    'Numerek z kolejki po meble. Sto czterdziesty siódmy.',
    'Przydział na węgiel: pół tony, odbiór w lipcu.',
    'Odpowiedź z urzędu: „Sprawę przekazano według właściwości”.',
    'Kawałek papieru toaletowego, złożony starannie jak banknot.'
  ],
  gang: [
    'Czyjaś obrączka. Za mała na jego palec.',
    'Plan piwnicy na papierze po cukrze. Bez adresu.',
    'Kwit z lombardu na cudze nazwisko.',
    'Zwolnienie lekarskie na trzy dni. Data jeszcze nie wpisana.',
    'Różaniec. Nosił go w tej samej kieszeni co kastet.'
  ],
  mo: [
    'Notes. Na ostatniej stronie twój rysopis, prawie trafny.',
    'Nagana na piśmie za zgubiony gwizdek. Złożona w ósemkę.',
    'Podanie o przydział mieszkania. Trzecie, tym razem z załącznikami.',
    'Kanapka w „Żołnierzu Wolności”. Z pasztetową.'
  ]
};
const kto = a => (a.kind === 'mo' || a.kind === 'guard' ? 'mo' : a.kind === 'gang' ? 'gang' : 'ped');
function losuj(a) {
  const k = kto(a),
    m = k === 'mo' ? GDZIE.mundur : a.o?.woman ? GDZIE.ona : GDZIE.on,
    F = [],
    kasa = Math.round(a.money ?? (k === 'mo' ? rnd(20, 70) : rnd(10, 45)));
  if (kasa > 0) F.push({ zl: kasa });
  const daj = (q, w, n = 1) => {
    if (R() < q) F.push({ co: Array.isArray(w) ? pickR(w) : w, n });
  };
  if (k === 'mo') {
    daj(0.55, 'naboje', 2);
    daj(0.45, ['papierosy', 'carmeny']);
    if (a.kind === 'mo') daj(0.05, 'tt');
    F.push(R() < 0.4 ? { patrole: 1 } : { txt: pickR(DROBIAZG.mo) });
  } else if (k === 'gang') {
    daj(0.4, 'lupy');
    daj(0.3, ['kastet', 'wytrych', 'lom']);
    daj(0.4, ['bimber', 'papierosy']);
    if (a.gun) {
      F.push({ co: 'naboje', n: 2 });
      daj(0.18, 'pistolet');
    }
    daj(0.35, 0);
  } else {
    daj(0.4, ['papierosy', 'papierosy', 'chleb', 'czekolada']);
    daj(0.3, 'kartka');
    daj(0.12, a.o?.woman ? 'bandaz' : ['scyzoryk', 'drut', 'wodka']);
  }
  const L = F.filter(q => q.co !== 0 && (!q.co || ITEMS[q.co]));
  if (k !== 'mo' && R() < 0.45) L.push({ txt: pickR(DROBIAZG[k]) });
  while (L.length < m.length) L.push(null);
  L.sort(() => R() - 0.5);
  return m
    .map((n, i) => ({ n, q: L[i] }))
    .concat(
      L.slice(m.length)
        .filter(Boolean)
        .map(q => ({ n: 'Podszewka', q }))
    );
}
function wyjmij(a, { n, q }) {
  if (!q) {
    S.step(0.6);
    return toast(`${n}: pusto`);
  }
  if (q.zl) return cash(q.zl, n.toLowerCase());
  if (q.patrole) {
    G.reveal = Math.max(G.reveal || 0, G.time + 150);
    S.good();
    return toast(`${n}: rozpiska patroli. Przez chwilę wiesz tyle co komenda`, 4500);
  }
  if (q.txt) {
    S.step(0.8);
    return toast(`${n}: ${q.txt}`, 5000);
  }
  give(q.co, q.n);
  S.good();
  toast(`${n}: ${ITEMS[q.co][0].toLowerCase()}${q.n > 1 ? ` (${q.n})` : ''}`, 3500);
}

/* ---------- samo przeszukiwanie trwa: ruch albo cios przerywa, reszta kieszeni czeka ---------- */
let K = null;
const wolny = a => !a.dead && !a.friend && a.kind !== 'npc' && (a.down || a.podd),
  widzi = a =>
    G.actors.some(
      b =>
        b !== a &&
        !b.down &&
        !b.podd &&
        !b.friend &&
        !b.leader &&
        b.kind !== 'gang' &&
        dist(b, a) < (b.kind === 'mo' ? 40 : 22) &&
        W.los(b.x, b.z, a.x, a.z) &&
        b.sees(a, 40, 1.3)
    );
function zacznij(a) {
  const p = G.p;
  if (K) return koniec();
  a.kiesz ||= losuj(a);
  p.path = [];
  p.goal = null;
  p.yaw = Math.atan2(a.x - p.x, a.z - p.z);
  K = { a, t: czas(), x: p.x, z: p.z, hp: p.hp, cr: p.cr };
  p.cr = true;
  if (a.down) a.downT = Math.max(a.downT, 25);
  if (!a.obsz) {
    a.obsz = 1;
    zapamietaj(a, 'okradl');
    if (kto(a) === 'ped') s().town = Math.max(0, s().town - 1);
  }
}
const czas = () => Math.max(0.55, 1.25 - lvl('skr') * 0.13);
function koniec() {
  if (K) {
    G.p.cr = K.cr;
    K = null;
  }
}
function krok(dt) {
  const p = G.p,
    a = K.a;
  if (!wolny(a) || p.car || p.hp < K.hp - 0.5 || Math.hypot(p.x - K.x, p.z - K.z) > 0.45 || p.y > 0.3) return koniec();
  if ((K.t -= dt) > 0) return;
  K.t = czas();
  wyjmij(a, a.kiesz.shift());
  a.money = 0;
  if (!a.wid && a.kind !== 'guard' && widzi(a)) {
    a.wid = 1;
    C.crime(a.kind === 'mo' ? 3 : 1, a.x, a.z, 'okradanie leżącego');
  }
  if (!a.kiesz.length) {
    xp('skr', 6);
    koniec();
    if (a.podd) pusc(a);
  }
}
/* podpowiedź przy leżącym; woła ją candidates() */
G.kieszen = (a, d, L) => {
  if (!wolny(a) || (a.kiesz && !a.kiesz.length)) return;
  const n = a.kiesz?.length,
    ja = K?.a === a;
  L.push({
    d: d - (ja ? 3 : 0),
    x: a.x,
    z: a.z,
    label: ja ? `${a.kiesz[0].n}… (przerwij)` : n ? `Szukaj dalej (zostało ${n})` : a.podd ? 'Przeszukaj, póki trzyma ręce w górze' : 'Przeszukaj',
    fn: () => zacznij(a)
  });
};

/* ---------- ma dość: podnosi ręce, zanim padnie ---------- */
function pusc(a) {
  a.podd = 0;
  a.pose.wisi = 0;
  a.script = null;
  a.st = 'flee';
  a.fl = 9;
}
function poddaj(a) {
  a.podd = 14;
  a.st = 'idle';
  a.path = [];
  a.garT = 0;
  a.zamT = 0;
  toast(pickR(['„Dość. Bierz, co chcesz”', '„Wystarczy. Mam dzieci”', '„Nie bij. Oddam”']));
  a.script = (q, dt) => {
    const p = G.p;
    q.v = 0;
    q.pose.fight = 0;
    q.pose.garda = 0;
    q.pose.wisi = 1;
    q.yaw += C.angd(q.yaw, Math.atan2(p.x - q.x, p.z - q.z)) * Math.min(1, dt * 6);
    if (K?.a !== q) q.podd -= dt;
    if (q.podd <= 0 || dist(q, p) > 9) pusc(q);
  };
}
export function setupKieszenie() {
  const oc = G.onCios;
  G.onCios = a => {
    oc?.(a);
    if (a.podd) return pusc(a);
    if (!a.down && a.hp > 0 && a.hp <= 18 && a.st === 'fight' && a.kind === 'ped' && !a.keep && !a.script && R() < 0.55) poddaj(a);
  };
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if (K) krok(dt);
  };
}
