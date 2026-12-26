// Graty: używane rzeczy i narzędzia z nich, karta informacji w ekwipunku oraz obserwacje z ulicy (humor epoki, nic nierealnego).
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast, ui } from './ui.js';
import { S } from './audio.js';
import { ITEMS, REC } from './city.js';
import { PLOTKI, notes, tekst } from './targ.js';
import { drzwi } from './ulica.js';
const { G, pickR, dist, lvl, xp, cash, give, has, rnd } = C,
  s = () => C.s;

/* ---------- rzeczy ---------- */
export const GRATY = [
  'parasol',
  'magnes',
  'budzik',
  'garnek',
  'akordeon',
  'waz',
  'kalosze',
  'termofor',
  'lustro',
  'kijszczotki',
  'kura',
  'wozek',
  'deska',
  'syfon'
];
Object.assign(ITEMS, {
  parasol: ['Parasol bez drutów', 0, 'Czeka na druty od wiosny. Druty mają być w trzecim kwartale.'],
  magnes: ['Magnes z głośnika', 0, 'Trzyma jak zły. Głośnik poszedł na części.'],
  budzik: ['Budzik bez szkiełka', 0, 'Dzwoni o czwartej, na pierwszą zmianę. Przestawić się nie da.'],
  garnek: ['Garnek po bigosie', 0, 'Emalia odbita, dno całe. Drugiego takiego w żelaznym nie dostaniesz.'],
  akordeon: ['Akordeon bez guzików', 0, 'Miech cały, reszta na zabawie w remizie.'],
  waz: ['Wąż od pralki Frani', 0, 'Czarna guma, na wagę złota. W sklepach „będzie po pierwszym”.'],
  kalosze: ['Kalosze z drugiego gatunku', 0, 'Oba lewe. Takie rzucili, takie ludzie brali.'],
  termofor: ['Termofor po pradziadku', 0, 'Przedwojenna guma, trzyma do dziś. Nowe puszczają po tygodniu.'],
  lustro: ['Lusterko z karuzeli', 0, 'Małe, w blaszanej ramce. Wesołe miasteczko wyjechało bez niego.'],
  kijszczotki: ['Kij od szczotki', 0, 'Szczotka się zużyła, kij przeżyje nas wszystkich.'],
  kura: ['Induktor z telefonu', 0, 'Z polowego aparatu, na korbkę. Kto nie wierzy, że jest prąd, niech złapie za druty.'],
  wozek: ['Kółka od wózka', 0, 'Dziecko chodzi już do szkoły, a kółka jak nowe.'],
  deska: ['Deska z rusztowania', 0, 'Spadła z budowy ratusza. Budowa tego nie zauważyła.'],
  syfon: ['Syfon', 0, 'Pełny. Wymiana tylko za pusty, więc wszyscy trzymają puste.'],
  wedka: ['Wędka na klucze', 0, 'Parasol z magnesem. Użyj przy zamkniętym aucie: klucze same wyjdą przez szparę. Trzy zarzucenia.', 'grat'],
  alarm: ['Budzik w garnku', 0, 'Użyj i uciekaj. Po ośmiu sekundach dzwoni tak, że idą do niego wszyscy strażnicy z okolicy.', 'grat'],
  miech: [
    'Dymarka na mokrą słomę',
    0,
    'Miech i wąż, jak u pszczelarza, tylko większe. Użyj: zadymia ulicę na 18 sekund. W dymie nikt cię nie widzi z daleka.',
    'grat'
  ],
  cichobiegi: ['Kalosze na gumie', 0, 'Kalosze podklejone starym termoforem. Użyj: cztery minuty bez jednego kroku. Stróże nocni znają ten patent.', 'grat'],
  peryskop: ['Peryskop miejski', 0, 'Lusterko na kiju. Użyj: przez trzy minuty widzisz patrole i strażników na mapie. Dwa spojrzenia.', 'grat'],
  kurapr: ['Induktor z kablami', 0, 'Użyj przy kimś, kto stoi obok. Pół obrotu korbką i leży. Starczy na trzy razy.', 'grat'],
  hulaj: ['Hulajnoga na łożyskach', 0, 'Deska na kółkach. Użyj: półtorej minuty pędzisz bez zmęczenia. Słychać cię trzy ulice dalej.', 'grat'],
  slizg: ['Syfon z ropą', 0, 'Użyj, kiedy cię gonią. Kto biegnie za tobą, ten się położy.', 'grat'],
  cos: ['Wniosek racjonalizatorski', 0, 'Wyszło przypadkiem i do niczego nie pasuje. W zakładzie dostałbyś za to dyplom. Użyj, a się okaże.', 'grat']
});
REC.push(
  ['parasol', 'magnes', 'wedka'],
  ['budzik', 'garnek', 'alarm'],
  ['akordeon', 'waz', 'miech'],
  ['kalosze', 'termofor', 'cichobiegi'],
  ['lustro', 'kijszczotki', 'peryskop'],
  ['kura', 'kable', 'kurapr'],
  ['wozek', 'deska', 'hulaj'],
  ['syfon', 'olej', 'slizg']
);
/* nieudane połączenia: pary z własnym zdaniem, reszta z worka */
const PARY = {
  'budzik|kura': 'Dzwonek od budzika i prąd z induktora. Dzwoni ciszej niż przedtem, za to kopie.',
  'garnek|kura': 'Garnek pod prądem. W kuchni lepiej tego nie wieszać.',
  'parasol|akordeon': 'Akordeon pod parasolem. Tak grają na odpustach, po dwa złote od piosenki.',
  'lustro|kura': 'Lusterko nie potrzebuje prądu. To jedna rzecz mniej na raty.',
  'termofor|wodka': 'Wódka w termoforze. Na stadion wchodzi, do baru już nie.',
  'kalosze|wozek': 'Kalosz na kółkach. Dwa kroki i leżysz jak długi.',
  'ziemniak|kable': 'Kable w ziemniaku. Na lekcji fizyki byłaby piątka, tu jest tylko mokro.',
  'chleb|magnes': 'Magnes wyciągnął z chleba spinacz. Piekarnia dostanie list.',
  'karty|deska': 'Karty na desce. Stolik gotowy, brakuje tylko frajera.',
  'syfon|wodka': 'Wódka z wodą sodową. Barman mówi na to „po dyrektorsku”.',
  'akordeon|kura': 'Akordeon nie gra na prąd. Sprawdziłeś, a ktoś zamknął okno.',
  'budzik|termofor': 'Owinięty termoforem prawie nie dzwoni. I tak zaśpisz.'
};
const BEZ = [
  'Z tego nic nie będzie.',
  'Nie pasuje. Jak części zamienne z przydziału.',
  'Trzymało się dwie sekundy. Komisja odbioru by podpisała.',
  'Szwagier zrobiłby z tego samogrzejkę. Ty nie jesteś szwagrem.',
  'W „Młodym Techniku” był na to schemat. Numer pożyczył szwagier.',
  'Brakuje jednej części. Zawsze brakuje jednej części.',
  'Rozleciało się w rękach. Pierwszy gatunek, eksportowe.',
  'Pasuje idealnie, tylko do czego innego.',
  'Lepiej to odłóż, zanim ktoś zobaczy.',
  'Prawie działa. Prawie to norma krajowa.'
];
G.zle = (a, b) => {
  const w = PARY[a + '|' + b] || PARY[b + '|' + a];
  if (Math.random() < 0.12 && !has('cos')) {
    give('cos');
    return 'Coś jednak wyszło. Nie wiadomo, do czego służy, ale trzyma się kupy. Do kieszeni: wniosek racjonalizatorski.';
  }
  return w || wor('zle', BEZ);
};
const WOR = {};
const wor = (k, L) => {
  let q = WOR[k];
  if (!q?.length) {
    const o = q?.o;
    q = WOR[k] = [...L].sort(() => Math.random() - 0.5);
    if (q[q.length - 1] === o) q.reverse();
  }
  const t = q.pop();
  q.o = t;
  return t;
};

/* ---------- działanie narzędzi ---------- */
const zuzyj = (k, n) => {
  const f = s().fl,
    q = 'n_' + k;
  f[q] = (f[q] ?? n) - 1;
  if (f[q] <= 0) {
    give(k, -1);
    f[q] = n;
    return ' To było ostatnie użycie.';
  }
  return ` Zostało: ${f[q]}.`;
};
const PAR = [];
let pm;
function kleby(x, z, n) {
  if (!pm) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'),
      r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    r.addColorStop(0, '#ffffffcc');
    r.addColorStop(1, '#ffffff00');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    pm = new THREE.CanvasTexture(c);
  }
  for (let i = 0; i < n && PAR.length < 40; i++) {
    const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: pm, transparent: true, depthWrite: false, opacity: 0, color: '#c4c8c8' }));
    q.position.set(x + rnd(-2.6, 2.6), rnd(0.4, 2), z + rnd(-2.6, 2.6));
    C.scene.add(q);
    PAR.push({ q, t: rnd(-1.2, 0) });
  }
}
/* zwraca tekst do ekwipunku; { t, z: 1 } zamyka ekwipunek */
G.uzyjGrat = k => {
  const p = G.p,
    blisko = (R, f = () => 1) => G.actors.filter(a => !a.down && !a.ghost && !a.leader && dist(a, p) < R && f(a)).sort((a, b) => dist(a, p) - dist(b, p))[0];
  if (p.car && k !== 'slizg') return { t: 'Najpierw wysiądź. Kierownica i wynalazki to zły związek.' };
  if (k === 'wedka') {
    const c = G.cars.filter(c => c.locked && !c.owned && dist(c, p) < 5).sort((a, b) => dist(a, p) - dist(b, p))[0];
    if (!c) return { t: 'Stań przy zamkniętym aucie i wtedy zarzuć.' };
    c.locked = 0;
    S.click();
    xp('wlam', 14);
    return { z: 1, t: 'Kluczyki wyszły przez szparę w szybie, na magnesie, jak ryba.' + zuzyj(k, 3) };
  }
  if (k === 'alarm') {
    const x = p.x,
      z = p.z;
    give(k, -1);
    setTimeout(() => {
      for (let i = 0; i < 5; i++) setTimeout(() => S.dzyn?.(Math.max(0.15, 1 - Math.hypot(G.p.x - x, G.p.z - z) / 60)), i * 260);
      G.lure = { x, z, t: G.time, r: 48 };
      G.ping = { x, z, t: 1 };
      for (const a of G.actors)
        if (a.kind === 'mo' && !a.down && !a.keep && Math.hypot(a.x - x, a.z - z) < 60) {
          a.hostile = 0;
          a.path = W.gridPath(a.x, a.z, ...W.nearFree(x, z));
        }
      toast('Garnek dzwoni. Kto żyw, idzie sprawdzić, co się dzieje', 4500);
    }, 8000);
    return { z: 1, t: 'Budzik tyka w garnku. Osiem sekund. Idź spokojnie, garnek nie twój' };
  }
  if (k === 'miech') {
    G.mgla = G.time + 18;
    G.mgX = p.x;
    G.mgZ = p.z;
    kleby(p.x, p.z, 26);
    S.dech?.();
    return { z: 1, t: 'Słoma dymi, ulica znika. Ktoś w oknie krzyczy, że pranie wisi.' + zuzyj(k, 2) };
  }
  if (k === 'cichobiegi') {
    give(k, -1);
    G.cicho = G.time + 240;
    return { z: 1, t: 'Cztery minuty ciszy. Niewygodnie, ale cicho' };
  }
  if (k === 'peryskop') {
    G.reveal = G.time + 180;
    xp('foto', 6);
    return { z: 1, t: 'Widzisz patrole zza rogu. I kto stoi w kolejce, chociaż miał być w pracy.' + zuzyj(k, 2) };
  }
  if (k === 'kurapr') {
    const a = blisko(2.6, a => !a.safe);
    if (!a) return { t: 'Druty mają pół metra. Podejdź do kogoś bliżej.' };
    S.iskra?.();
    a.ko(1);
    if (a.kind !== 'gang') C.crime(a.kind === 'mo' ? 2 : 1, a.x, a.z, 'porażenie prądem');
    xp('walka', 12);
    return { z: 1, t: `${a.name || 'Przeciwnik'} leży. Łączność nawiązana.` + zuzyj(k, 3) };
  }
  if (k === 'hulaj') {
    G.hula = G.time + 90;
    return { z: 1, t: 'Łożyska wyją po bruku. Hamulca nie przewidziano.' + zuzyj(k, 2) };
  }
  if (k === 'slizg') {
    const L = G.actors.filter(a => a.hostile && !a.down && dist(a, p) < 13),
      A = G.cars.filter(c => c.ai === 'chase' && dist(c, p) < 24);
    if (!L.length && !A.length) return { t: 'Nikt cię nie goni. Szkoda ropy, jest na przydział.' };
    give(k, -1);
    for (const a of L) a.ko();
    for (const c of A) {
      c.flak = 1;
      c.v *= 0.2;
      c.sr = 3;
    }
    S.dech?.();
    xp('skr', 14);
    return { z: 1, t: `Psssst. Leży: ${L.length}${A.length ? `, tańczy na jezdni: ${A.length}` : ''}. Syfon pusty, można oddać na wymianę` };
  }
  if (k === 'cos') {
    give(k, -1);
    const r = Math.random();
    if (r < 0.3) {
      cash(40, 'za wniosek racjonalizatorski');
      return { t: 'Kierownik warsztatu kupił to bez słowa. Zgłosi jako swoje.' };
    }
    if (r < 0.55) {
      G.p.hp = Math.min(100, G.p.hp + 35);
      return { t: 'Przyłożyłeś do krzyża i trzyma. Plecy przestały boleć.' };
    }
    if (r < 0.75) {
      give(pickR(GRATY));
      return { t: 'Rozpadło się na coś innego. Sprawdź kieszenie.' };
    }
    return { t: 'Rozpadło się na dobre. Dyplomu nie będzie.' };
  }
};

/* ---------- dziwne wstawki ---------- */
export const DZIWNE = [
  'Przed Delikatesami stoi kolejka. Nikt nie wie po co, ale wszyscy wiedzą, kto był pierwszy.',
  'Ktoś w bramie szepcze: „Śledzie rzucili”. Brama pustoszeje.',
  'Pan w berecie niesie muszlę klozetową, dumny jak z orderu.',
  'Kartka na drzwiach sklepu: „Towaru brak”. Ktoś dopisał ołówkiem: „Był o szóstej”.',
  'Listonosz siedzi na schodku i czyta cudzą pocztówkę. Porusza ustami.',
  'Latarnia mruga od wtorku. Zgłoszenie przyjęto, żarówki nie ma.',
  'Dwóch niesie przez ulicę szafę. Trzeci idzie obok i kieruje.',
  'Robotnicy kopią rów. Obok leży tabliczka „zakończono w terminie”.',
  'Z otwartego okna słychać, jak ktoś kłóci się z radiem. Radio wygrywa.',
  'Na ławce ktoś zostawił gazetę. Krzyżówka rozwiązana, wstępniak nietknięty.',
  'Zegar na ratuszu stoi. Pół miasta spóźniło się przez niego do pracy.',
  'Pan z wiadrem pyta, czy u was też nie ma wody.',
  'Pies ciągnie pana do bramy, pan ciągnie psa do baru. Pan jest cięższy.',
  'Przez okno słychać mecz w radiu. Cała klatka milczy, czyli przegrywamy.',
  'Dozorca zamiata kałużę. Kazali, żeby było sucho na wizytę z powiatu.',
  'Dwie panie na ławce milkną, kiedy przechodzisz. Za rogiem słyszysz ciąg dalszy.',
  'W witrynie manekin ma na sobie palto. Kartka: „Eksponat, nie na sprzedaż”.',
  'Pachnie świeżym chlebem. Ludzie przyspieszają, nikt nie biegnie, bo nie wypada.',
  'Dziecko pokazuje cię palcem: „Mamo, ten pan był na zdjęciu na komendzie”.',
  'Na trzepaku wisi dywan i dwóch chłopców. Trzepie się tylko dywan.',
  'Wiatr przynosi strzęp plakatu: „Wykonamy przed terminem”. Reszty nie ma.',
  'W oknie suszą się makaron i pieluchy. Na jednym sznurku, bo sznurek też z przydziału.'
];
const DOP = [
  'Pachnie naftaliną.',
  'Metka: „Wzór zastrzeżony”.',
  'Stempel kontroli jakości przybity krzywo.',
  'Gwarancja wygasła w pięćdziesiątym ósmym.',
  'Drugi gatunek.',
  'Ktoś wydrapał na spodzie nazwisko i skreślił.',
  'Przedwojenne, więc jeszcze pochodzi.',
  'Na metce cena, przekreślona trzy razy w górę.'
];
G.dopisek = k => (Math.random() < 0.07 ? ' ' + wor('dop', DOP) : '');

/* ---------- karta informacji ---------- */
const info = () => (s().info ||= []);
/* st: 1 pewne, 0 do sprawdzenia, 2 bzdura */
G.wpis = (id, t, o = {}) => {
  const L = info();
  if (L.some(q => q.id === id)) return;
  L.push({ id, t, od: o.od || '', zad: o.zad || 'Miasto', st: o.st ?? 1, d: s().day });
  if (!o.cicho) toast('Karta informacji: ' + t, 4500);
};
const RU = {
  0: ['Sprzątaczka banku zaczyna o czwartej rano', 'Skok na bank'],
  1: ['Bank: plac Sobieskiego 6', 'Skok na bank'],
  2: ['Organy u Wawrzyńca: rok 1716', 'Miasto'],
  4: ['Gawron co wieczór spaceruje w parku pałacowym', 'Rada miejska'],
  5: ['Więzienie ma plan krzyża', 'Uwolnić Stacha'],
  6: ['Wytrych: drut i pilnik. Eter: w aptece', 'Narzędzia'],
  7: ['Sędzia lubi karty', 'Sąd'],
  8: ['Stary młyn po zmroku: worki, o które się nie pyta', 'Ekipy'],
  10: ['Szpital szuka kierowcy karetki', 'Praca'],
  12: ['Nowe pięćsetki mają spisane numery', 'Skok na bank'],
  13: ['Pieczęć zrobisz z ziemniaka', 'Narzędzia']
};
G.rumor = (i, od) => RU[i] && G.wpis('rum' + i, RU[i][0], { od, zad: RU[i][1] });
/* fakty, które fabuła zapisuje jako flagi: źródłem jest ostatni rozmówca */
const FL = [
  ['riddle', 'Szyfr sejfu to trzy liczby: rok, numer domu, godzina sprzątaczki', 'Skok na bank'],
  ['code2', 'Bank stoi pod numerem 6', 'Skok na bank'],
  ['code3', 'Sprzątaczka przychodzi o czwartej', 'Skok na bank'],
  ['zmiana', 'Dozorca banku śpi od pierwszej, plecami do schodów', 'Skok na bank'],
  ['lidia', 'Masz klucz albo szyfr od Lidii z banku', 'Skok na bank'],
  ['sedzia', 'Sędzia ma u ciebie dług wdzięczności', 'Sąd'],
  ['teczka', 'Teczka kapitana Zaręby jest u ciebie', 'Milicja']
];
const KAT = {
  rada: 'Rada miejska',
  sad: 'Sąd',
  straz: 'Straż i patrole',
  wiez: 'Więzienie',
  klany: 'Ekipy',
  sklepy: 'Sklepy',
  ekipa: 'Twoja ekipa',
  ludzie: 'Ludzie',
  robota: 'Robota'
};
export function karta(v) {
  const el = (t, x, st = '') => {
      const q = document.createElement(t);
      q.textContent = x;
      q.style.cssText = st;
      return q;
    },
    f = s().fl,
    L = [...info()];
  v.innerHTML = '';
  for (const [k, q] of Object.entries(notes()))
    if (PLOTKI[k])
      L.push({
        t: PLOTKI[k].h + ': ' + (q.st === 2 && PLOTKI[k].ef ? PLOTKI[k].ef.replace(/^[^:]+: /, '') : tekst(k)),
        od: q.od || 'targowisko',
        zad: KAT[PLOTKI[k].c] || 'Miasto',
        st: q.st === 2 ? 1 : q.st === 3 ? 2 : 0,
        d: q.d
      });
  const cel = [G.story?.obj && ['Fabuła', G.story.obj], G.job?.obj && ['Zlecenie', G.job.obj]].filter(Boolean);
  for (const [a, b] of cel) {
    const p = el('p', '', 'margin:4px 0');
    p.append(el('b', a + ': '), b);
    v.append(p);
  }
  const A = f.riddle ? 'rok, w którym siedzimy' : '?',
    B = f.code2 ? '6' : '?',
    D = f.code3 || f.zmiana ? '4' : '?';
  if (A + B + D !== '???') {
    const p = el('p', '', 'margin:8px 0;padding:8px 10px;border:2px dashed currentColor');
    p.append(el('b', 'Szyfr sejfu: '), `${A} – ${B} – ${D}`);
    v.append(p);
  }
  if (!L.length) v.append(el('p', 'Pusta karta. Pytaj ludzi, stawiaj kolejki, czytaj wycinki. Co ważne, zapisze się tu samo.'));
  const M = new Map();
  for (const q of L) (M.get(q.zad) || M.set(q.zad, []).get(q.zad)).push(q);
  for (const [z, Q] of M) {
    v.append(el('h4', z, 'margin:12px 0 2px'));
    for (const q of Q) {
      const p = el('p', '', 'margin:4px 0' + (q.st === 2 ? ';text-decoration:line-through;opacity:.55' : ''));
      p.append((q.st === 1 ? '✓ ' : q.st ? '✗ ' : '? ') + q.t);
      p.append(el('small', `  ${q.od ? 'od: ' + q.od + ', ' : ''}dzień ${q.d}${q.st ? '' : ', niepewne: sprawdź na targu'}`, 'opacity:.7'));
      v.append(p);
    }
  }
}

/* ---------- śmietniki ---------- */
export function setupGraty() {
  const M = [
      [420, 98, 'za sklepem żelaznym'],
      [548, 116, 'za barem'],
      [300, 156, 'u blacharza'],
      [226, 222, 'za targowiskiem'],
      [482, 126, 'za apteką'],
      [352, 66, 'u krawca']
    ],
    V = C.scene,
    ms = new THREE.MeshStandardMaterial({ color: '#4a4f4a', roughness: 0.7, metalness: 0.4 }),
    mp = new THREE.MeshStandardMaterial({ color: '#5a4630', roughness: 0.95 }),
    gc = new THREE.CylinderGeometry(0.34, 0.3, 0.9, 12),
    gb = new THREE.BoxGeometry(0.7, 0.45, 0.5);
  for (const [X, Z, gdzie] of M) {
    const [x, z] = W.nearFree(X, Z),
      k = new THREE.Mesh(gc, ms),
      b = new THREE.Mesh(gb, mp);
    k.position.set(x, 0.45, z);
    b.position.set(x + 0.75, 0.22, z + 0.1);
    b.rotation.y = 0.4;
    k.castShadow = b.castShadow = true;
    V.add(k, b);
    const id = 'gr' + X;
    G.spots.push({
      x,
      z,
      r: 2.1,
      icon: '?',
      ic: '#b9a27a',
      name: 'Rupiecie ' + gdzie,
      label: 'Grzeb w rupieciach',
      when: () => (s().zyc?.[id] || 0) !== s().day,
      fn: async () => {
        try {
          (s().zyc ||= {})[id] = s().day;
          S.thud();
          if (Math.random() < 0.14)
            return void (await ask(
              'Rupiecie',
              wor('sm', [
                'Same obierki. Ktoś już tu był i wziął, co się dało.',
                'Z drugiej strony grzebie starszy pan w krawacie. Kiwacie sobie głowami.',
                'Teczka protokołów z narad. Do palenia w piecu dobre, do czytania mniej.'
              ]),
              ['Zamknij klapę']
            ));
          const br = GRATY.filter(k => !has(k)),
            para = br.filter(k => REC.some(r => (r[0] === k && has(r[1])) || (r[1] === k && has(r[0])))),
            k = para.length && Math.random() < 0.55 ? pickR(para) : pickR(br.length ? br : GRATY);
          give(k);
          xp('skr', 4);
          const w = await ask('Rupiecie', `Znalazłeś: ${ITEMS[k][0]}. ${ITEMS[k][2]}`, ['Do kieszeni', { t: 'Pogrzeb głębiej', s: 'ubrudzisz się' }]);
          if (w === 1) {
            if (Math.random() < 0.5) {
              const j = pickR(GRATY);
              give(j);
              toast(`I jeszcze: ${ITEMS[j][0]}`);
            } else {
              G.p.hp = Math.max(5, G.p.hp - 6);
              toast('Szkło. I gwóźdź, prosty, więc wziąłeś');
            }
          }
          toast('Połącz graty w ekwipunku (I)');
        } catch {}
      }
    });
  }
  let w = 0,
    nast = 700;
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    for (const e of [...PAR]) {
      e.t += dt;
      const k = e.t / 17;
      e.q.scale.setScalar(2.2 + Math.max(0, k) * 4);
      e.q.material.opacity = e.t < 0 ? 0 : Math.min(0.5, e.t) * Math.max(0, 1 - k);
      e.q.position.y += dt * 0.05;
      if (k > 1) {
        C.scene.remove(e.q);
        e.q.material.dispose();
        PAR.splice(PAR.indexOf(e), 1);
      }
    }
    if (G.bot || (w += dt) < 0.7) return;
    const f = s().fl,
      L = info();
    for (const [k, t, z] of FL) if (f[k] && !L.some(q => q.id === k)) G.wpis(k, t, { od: ui.kto || '', zad: z, cicho: w > 1e3 });
    if ((nast -= w) < 0) {
      if (!ui.open && !G.p.indoor && !G.p.car && !G.stars && !G.hold && G.on) {
        nast = rnd(900, 1600);
        toast(wor('dz', DZIWNE), 6000);
      }
    }
    w = 0;
  };
}
