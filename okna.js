// Miejski monitoring: starsi ludzie w oknach, świadkowie, donosy na MO, piwnice i pamiętliwi.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as W from './world.js';
import * as C from './core.js';
import { $, ui, toast, ask } from './ui.js';
import { S } from './audio.js';
import { person, animate } from './people.js';
import { PL, ITEMS, rep, job, gdzieKupic } from './city.js';
const { G, Actor, lvl, xp, cash, give, has, rnd, pickR, clamp, dist } = C,
  s = () => C.s;
const st = () => {
  const o = (s().okna ||= {});
  o.l ||= {};
  o.wiez ||= [];
  o.pam ||= [];
  o.sch ||= {};
  o.bud ||= {};
  return o;
};
const abs = () => s().day * 1440 + s().t,
  H = 3.1;
const rec = e => (st().l[e.id] ||= { z: e.typ === 2 ? -30 : e.typ ? 0 : 30, met: 0 });

/* ---------- obsada parapetów: typ 0 = gada od razu, 1 = wymaga zaufania, 2 = wrogi ---------- */
const PRZY = {
  zakupy: q =>
    'zejdzie pan do Delikatesów: ' + q.map(k => ITEMS[k][0].toLowerCase()).join(' i ') + '. Koszyk spuszczę na sznurku. Na trzecie piętro sama już nie chodzę',
  leki: q => 'przyniesie pan z apteki: ' + q.map(k => ITEMS[k][0].toLowerCase()).join(' i ') + '. Do nóg części nie dowieźli, a schody są w pierwszym gatunku',
  wegiel: () => 'wniesie pan węgiel na piętro. Dwa wiadra. Winda jest w planie pięcioletnim',
  kot: () => 'znajdzie pan Bazylego. To kot. Wyszedł w poniedziałek i do dziś go nie ma',
  gadka: () => 'postoi pan i pogada. Trzy dni z rzędu, bo przez jeden to się nic nie opowie'
};
const L = [
  {
    id: 'zofia',
    n: 'Pani Zofia',
    w: 1,
    at: () => D('bank', 12),
    typ: 0,
    h: [
      [5, 12],
      [14, 21]
    ],
    o: { coat: '#6a5a44', hat: 'chusta', scarf: '#7a2a24', face: 3, age: 0.9 },
    fav: ['zakupy', ['chleb']],
    info: 'bank',
    hi: [
      'Proszę nie zasłaniać. Mam bank na wprost, a pan mi wchodzi w kadr.',
      'Obserwuję plac od trzydziestego dziewiątego roku. Przerw technicznych nie było.'
    ]
  },
  {
    id: 'leokadia',
    n: 'Pani Leokadia',
    w: 1,
    at: () => D('bank', 20, 14),
    typ: 1,
    h: [[20, 5]],
    o: { coat: '#4a4a58', hat: 'none', hair: '#8a857a', face: 8, age: 1 },
    fav: ['leki', ['bandaz']],
    info: 'warta',
    hi: ['Nie śpię od wojny. Przyzwyczaiłam się, że w nocy się słucha.', 'Emeryturę mam za dniówki, a siedzę i na nocną zmianę.']
  },
  {
    id: 'genowefa',
    n: 'Pani Genowefa',
    w: 1,
    at: () => [PL.targ.x, PL.targ.z],
    typ: 1,
    abo: 1,
    h: [[6, 20]],
    o: { coat: '#5a4038', hat: 'chusta', scarf: '#8a7a52', face: 12, age: 0.85, fat: 1.15 },
    fav: ['zakupy', ['ziemniak', 'papierosy']],
    info: 'patrole',
    hi: ['Za darmo to mogę powiedzieć, że pada. I to pan sam widzi.', 'Targ mam jak na dłoni. Dłoń płatna z góry.']
  },
  {
    id: 'felicja',
    n: 'Pani Felicja',
    w: 1,
    at: () => [PL.targ.x + 16, PL.targ.z - 8],
    typ: 2,
    h: [
      [7, 13],
      [15, 21]
    ],
    o: { coat: '#3c4a48', hat: 'chusta', scarf: '#3a4a60', face: 17, age: 1 },
    fav: ['leki', ['spirytus']],
    info: 'patrole',
    hi: ['Stoi pan w strefie objętej dozorem. Dozorem jestem ja.', 'Zeszyt mam w kratkę. Pan jest w rubryce „inne”.']
  },
  {
    id: 'alojzy',
    n: 'Pan Alojzy',
    at: () => D('komenda', 14),
    typ: 2,
    h: [[4, 22]],
    o: { coat: '#3a3630', hat: 'kaszkiet', must: 1, face: 5, age: 0.9, fat: 1.1 },
    fav: ['wegiel'],
    info: 'kapusie',
    hi: ['Zgłaszam wszystko. W marcu zgłosiłem odwilż.', 'Komenda naprzeciwko, budka pod domem. Raz przyjechali, zanim odłożyłem słuchawkę.']
  },
  {
    id: 'euzebiusz',
    n: 'Pan Euzebiusz',
    at: () => D('komenda', 14, 20),
    typ: 1,
    h: [[19, 6]],
    o: { coat: '#4a4640', hat: 'none', hair: '#8a857a', must: 1, face: 9, age: 1 },
    fav: ['zakupy', ['papierosy']],
    info: 'lapowki',
    hi: ['Nie sypiam. Doktor kazał liczyć barany, to liczę patrole.', 'W nocy widać więcej. Mniej jest do zasłaniania.']
  },
  {
    id: 'ignacy',
    n: 'Pan Ignacy',
    at: () => D('ratusz', 14),
    typ: 0,
    h: [[7, 21]],
    o: { coat: '#2e3830', hat: 'fedora', hatC: '#3a332a', face: 2, age: 0.8 },
    fav: ['gadka'],
    info: 'romans',
    hi: ['Zegar na ratuszu spóźnia się trzy minuty. Rada trzy lata.', 'Znam rozkład dnia wszystkich radnych. Najgęstszy mają wieczorem.']
  },
  {
    id: 'marcjanna',
    n: 'Pani Marcjanna',
    w: 1,
    at: () => D('ratusz', 14, -22),
    typ: 2,
    h: [
      [6, 11],
      [13, 20]
    ],
    o: { coat: '#54303a', hat: 'none', hair: '#77736c', face: 14, age: 0.9 },
    fav: ['zakupy', ['czekolada']],
    info: 'budki',
    hi: [
      'U nas w bramie wisi regulamin. Punkt pierwszy: pod oknami się nie wystaje. Drugiego nikt nie doczytał.',
      'A pan tu na kogo czeka? Bo u nas nikt nikogo nie zapraszał.'
    ]
  },
  {
    id: 'bronislawa',
    n: 'Pani Bronisława',
    w: 1,
    at: () => P(PL.bar, 12),
    typ: 1,
    h: [[17, 4]],
    o: { coat: '#7a4a3a', hat: 'chusta', scarf: '#3a5a4a', face: 20, age: 0.8, fat: 1.2 },
    fav: ['gadka'],
    info: 'paser',
    hi: ['Pode mną jazz do drugiej w nocy. Napisałam zażalenie. Odpisali, że nie grają.', 'Wiem, kto z kim wychodzi. Kto do kogo wraca, to już droższa sprawa.']
  },
  {
    id: 'kunegunda',
    n: 'Pani Kunegunda',
    w: 1,
    at: () => D('sad', 14),
    typ: 0,
    h: [[8, 18]],
    o: { coat: '#4a4a58', hat: 'chusta', scarf: '#c9c0a4', face: 6, age: 0.95 },
    fav: ['leki', ['bandaz']],
    info: 'sad',
    hi: ['Najlepsze miejsce na rozprawy mam ja. W sądzie trzeba stać.', 'Sąd wydaje wyroki. Ja wydaję opinie. Od moich nie ma odwołania.']
  },
  {
    id: 'teodor',
    n: 'Pan Teodor',
    at: () => P(PL.mhd, 12),
    typ: 1,
    h: [
      [6, 10],
      [12, 22]
    ],
    o: { coat: '#50382c', hat: 'kaszkiet', hatC: '#22252a', face: 11, age: 0.9 },
    fav: ['zakupy', ['lampy']],
    info: 'patrole',
    hi: ['Radio łapie mi milicję zamiast koncertu życzeń. Nie narzekam, repertuar podobny.', 'Kolejka pod Delikatesami? Nie wiedzą po co. Ja wiem. Po nic.']
  },
  {
    id: 'wanda',
    n: 'Pani Wanda',
    w: 1,
    at: () => P(PL.apteka, 12),
    typ: 1,
    h: [[7, 20]],
    o: { coat: '#3c4a48', hat: 'none', hair: '#8a857a', face: 23, age: 0.85 },
    fav: ['wegiel'],
    info: 'alibi',
    hi: ['Herbata stygnie, miasto też. Pan pewnie nie po zdrowie do tej apteki.', 'Widzę, kto kupuje eter. Nikt tu nie ma aż tylu zębów do rwania.']
  },
  {
    id: 'hipolit',
    n: 'Pan Hipolit',
    at: () => P(PL.pokoj, 10),
    typ: 1,
    h: [
      [8, 13],
      [16, 23]
    ],
    o: { coat: '#453a2c', hat: 'kaszkiet', must: 1, face: 15, age: 1, fat: 0.95 },
    fav: ['wegiel'],
    info: 'talon',
    hi: ['Kaszlę, bo palę. Palę, bo zimno. Zimno, bo węgiel leży na dole.', 'O pana wizytach u Haliny nic nie mówię. Chyba że ktoś zapyta.']
  },
  {
    id: 'wincenty',
    n: 'Pan Wincenty',
    at: () => P(PL.krawiec, 12),
    typ: 1,
    h: [[21, 7]],
    o: { coat: '#33302e', hat: 'none', hair: '#9a958a', face: 18, age: 1 },
    fav: ['gadka'],
    info: 'lapowki',
    hi: ['Trzecia w nocy to najlepsza pora. Nikt nie udaje uczciwego.', 'Śpię szybko. Kwadrans i jestem wyspany do czwartku.']
  },
  {
    id: 'apolonia',
    n: 'Pani Apolonia',
    w: 1,
    at: () => [138, 52],
    typ: 1,
    h: [
      [6, 12],
      [15, 22]
    ],
    o: { coat: '#6a5a44', hat: 'chusta', scarf: '#7a5a7a', face: 21, age: 0.9 },
    fav: ['kot'],
    info: 'pliszka',
    hi: ['Nie widział pan kota? Rudy, naderwane ucho, przychodzi na „chodź”.', 'Park mam pod oknem. Kto z kim siedzi, to ja wiem przed żoną.']
  },
  {
    id: 'pelagia',
    n: 'Pani Pelagia',
    w: 1,
    at: () => P(PL.poczta, 12),
    typ: 0,
    h: [[7, 19]],
    o: { coat: '#5a4038', hat: 'chusta', scarf: '#6a2a2a', face: 10, age: 0.8, fat: 1.25 },
    fav: ['zakupy', ['ziemniak']],
    info: 'zupa',
    hi: ['Chudy pan jest. Kryminaliści zwykle lepiej jedzą.', 'Na poczcie czytają listy. Ja czytam miny tych, co je dostali.']
  }
];
const D = (k, r, t = 0) => {
    const d = W.places[k].door;
    return [d.x + d.nx * r + d.nz * t, d.z + d.nz * r - d.nx * t];
  },
  P = (b, r) => {
    const d = b.door;
    return [d.x + d.nx * r, d.z + d.nz * r];
  };

/* ---------- informacje: tekst i mechaniczny skutek ---------- */
const odkryj = (id, x, z, L) => {
  st().sch[id] = { x, z, L };
  toast('Na mapie nowy punkt: skrytka');
};
const INFO = {
  bank: {
    t: 'Sprzątaczka wchodzi do banku o czwartej. Wychodzi o szóstej, zawsze z tą samą miną. A numer domu to sześć, gdyby pan nie umiał liczyć okien.',
    f() {
      s().fl.code2 = s().fl.code3 = 1;
      toast('Zapamiętane: numer domu 6, sprzątaczka o 4:00');
    }
  },
  warta: {
    t: 'Zmianę warty mam rozpisaną. Przez kwadrans stary już nie patrzy, a nowy jeszcze nie patrzy. To jest cała tajemnica systemu ochrony.',
    f() {
      st().warta = 1;
      toast('Znasz zmiany warty. Dostaniesz znak, gdy strażnicy będą patrzeć o połowę bliżej.', 6000);
    }
  },
  patrole: {
    d: 1,
    t: 'Patrole? Proszę bardzo. Jeden chodzi, drugi udaje, trzeci je pączka za rogiem. Rysuję panu na gazecie.',
    f() {
      G.reveal = Math.max(G.reveal, G.time) + 300;
      toast('Patrole widać na mapie (5 minut)');
    }
  },
  lapowki: {
    d: 1,
    t: 'Kto bierze? Prościej wymienić tych, co nie biorą. Jest ich dwóch, jeden na urlopie.',
    f() {
      st().lap = abs() + 1440;
      toast('Przez dobę wiesz o każdym milicjancie, czy bierze');
    }
  },
  romans: {
    t: 'Radny Gawron, po dziewiętnastej, park pałacowy. Pani w czerwonym, małżonek w delegacji. Więcej nie powiem, bo jestem dyskretna.',
    f() {
      st().romans = 1;
      toast('Miejsce schadzki jest na mapie. Weź aparat.');
    }
  },
  kapusie: {
    t: 'Chce pan wiedzieć, kto donosi? Ja. I jeszcze parę osób, ale z błędami.',
    f() {
      st().kap = 1;
      toast('Donosiciele w oknach są teraz na mapie na czerwono');
    }
  },
  budki: {
    t: 'Budki telefoniczne? Cztery sztuki, dwie sprawne, jedna słucha. Czwarta ma być naprawiona w trzecim kwartale.',
    f() {
      st().bk = 1;
      toast('Budki telefoniczne są na mapie. Bez słuchawki nikt nie zadzwoni.');
    }
  },
  paser: {
    t: 'Paser z baru chowa towar za rogiem, w murze. Myśli, że nikt nie widzi. O czwartej rano. Przy latarni.',
    f() {
      odkryj('paser', ...P(PL.bar, 9), { wytrych: 1, eter: 1 });
    }
  },
  talon: {
    t: 'Pod cegłą leży talon na samochód. Szwagier schował przed żoną, żona przed szwagrem. Oboje zapomnieli, ja nie.',
    f() {
      odkryj('talon', ...P(PL.pokoj, 14), { talon: 1 });
    }
  },
  sad: {
    t: 'Sędzia wyrzuca przez okno talie, które przegrały. Leżą pod rynną. Znaczone, ale kto by tam patrzył.',
    f() {
      odkryj('sad', ...D('sad', 7, 6), { karty: 1, papierosy: 1 });
    }
  },
  pliszka: {
    t: 'Niech pan powie Hrabiemu, że kłania się pani z drugiego piętra. On zrozumie. Widziałam go raz w kapciach.',
    f() {
      rep('zamek', 20);
    }
  },
  alibi: {
    d: 1,
    t: 'Gdyby ktoś pytał: siedział pan u mnie od południa. Trzy herbaty, jeden sernik. Sernik był suchy, proszę zapamiętać, bo będą sprawdzać.',
    f() {
      if (G.stars) C.setStars(G.stars - 1);
      else st().alibi = 1;
      toast(st().alibi ? 'Masz alibi: najbliższy donos pójdzie do kosza' : 'Alibi działa: jedna gwiazdka mniej');
    }
  },
  zupa: {
    d: 1,
    t: 'Najpierw zupa. Potem kryminał. Trzymaj pan garnek, spuszczam na sznurku.',
    f() {
      G.p.hp = 100;
      s().town++;
      S.good();
      toast('Krupnik z drugiego piętra. Zdrowie jak nowe.');
    }
  }
};

/* ---------- geometria: szukanie okna na elewacji ---------- */
const BAY = { kam: [2.7, 0.95, 2.5, 0.52], dom: [2.9, 0.95, 2.5, 0.55], blok: [3.1, 1, 2.45, 0.95] };
const taken = [];
function sciana(ax, az, o = {}) {
  // najbliższe okno (albo kawałek muru) zwrócone do punktu
  let best = null,
    bs = 1e9;
  for (const b of W.buildings) {
    const B = BAY[b.k];
    if (!B || Math.hypot(b.cx - ax, b.cz - az) > (o.R || 95)) continue;
    if (o.okno && H + B[2] + 0.2 > b.h) continue;
    const n = b.P.length;
    for (let i = 0; i < n; i += 2) {
      const x0 = b.P[i],
        z0 = b.P[i + 1],
        x1 = b.P[(i + 2) % n],
        z1 = b.P[(i + 3) % n],
        len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 2.8) continue;
      const tx = (x1 - x0) / len,
        tz = (z1 - z0) / len,
        nx = tz,
        nz = -tx,
        nb = Math.max(1, Math.floor(len / B[0])),
        w = len / nb;
      for (let j = 0; j < nb; j++) {
        const u = (o.okno ? j + 0.5 : j ? j : 0.5) * w,
          x = x0 + tx * u,
          z = z0 + tz * u,
          sx = x + nx * 1.7,
          sz = z + nz * 1.7;
        if (!W.free(sx, sz, 0.4) || !W.free(x + nx * 1.1, z + nz * 1.1, 0.3) || !W.free(x + nx * 3, z + nz * 3, 0.4)) continue;
        const dx = ax - x,
          dz = az - z,
          d = Math.hypot(dx, dz) || 1,
          dot = (dx * nx + dz * nz) / d;
        if (dot < 0.1) continue;
        if (taken.some(q => Math.hypot(q[0] - x, q[1] - z) < (o.gap || 9)) || G.spots.some(q => Math.hypot(q.x - sx, q.z - sz) < 3.6)) continue;
        const sc = d + 14 * (1 - dot);
        if (sc < bs) {
          bs = sc;
          best = { x, z, nx, nz, tx, tz, sx, sz, y0: H + B[1], y1: H + B[2], ww: Math.min(B[3], 0.62) };
        }
      }
    }
  }
  if (best) taken.push([best.x, best.z]);
  return best;
}

/* ---------- wygląd okna ---------- */
let glowM,
  bryly = new Map();
function glowMat() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const x = c.getContext('2d');
  x.fillStyle = '#5a3418';
  x.fillRect(0, 0, 128, 192);
  for (let i = 0; i < 9; i++) {
    x.fillStyle = i % 2 ? '#63401f' : '#553016';
    x.fillRect(i * 15, 0, 8, 192);
  }
  const g = x.createRadialGradient(86, 52, 4, 86, 52, 120);
  g.addColorStop(0, 'rgba(255,226,160,1)');
  g.addColorStop(0.25, 'rgba(255,176,90,.75)');
  g.addColorStop(1, 'rgba(120,50,10,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 192);
  x.fillStyle = '#ffdf9a';
  x.beginPath();
  x.moveTo(74, 34);
  x.lineTo(98, 34);
  x.lineTo(110, 58);
  x.lineTo(62, 58);
  x.fill();
  x.fillStyle = '#2a170b';
  x.fillRect(16, 38, 30, 38);
  x.fillStyle = '#8a6a3a';
  x.fillRect(20, 42, 22, 30);
  x.fillStyle = '#3a2412';
  x.beginPath();
  x.arc(31, 54, 6, 0, 7);
  x.fill();
  x.fillRect(24, 60, 14, 10);
  for (const [a, k] of [
    [0, 1],
    [128, -1]
  ]) {
    for (let i = 0; i < 5; i++) {
      x.fillStyle = `rgba(${225 - i * 14},${205 - i * 16},${165 - i * 16},.92)`;
      x.beginPath();
      x.moveTo(a + k * i * 5, 0);
      x.lineTo(a + k * (i * 5 + 8), 0);
      x.quadraticCurveTo(a + k * (i * 5 + 9), 110, a + k * (i * 2.6 + 3), 192);
      x.lineTo(a, 192);
      x.fill();
    }
  }
  x.fillStyle = 'rgba(230,214,180,.9)';
  x.fillRect(0, 0, 128, 10);
  for (let i = 0; i < 9; i++) {
    x.beginPath();
    x.arc(7 + i * 14, 10, 7, 0, 7);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: t });
}
function bryla(e) {
  // rama, skrzydła, parapet, poduszka, pelargonia: jedna siatka
  const h = e.p.y1 - e.p.y0,
    w = e.p.ww,
    k = e.n + w,
    L = [];
  if (bryly.has(k)) return bryly.get(k);
  const add = (g, c, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => {
      g = g.index ? g.toNonIndexed() : g;
      g.scale(sx, sy, sz);
      g.rotateY(ry);
      g.translate(x, y, z);
      g.deleteAttribute('uv');
      const K = new THREE.Color(c),
        n = g.attributes.position.count,
        a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) K.toArray(a, i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      L.push(g);
    },
    bx = (a, b, c) => new THREE.BoxGeometry(a, b, c),
    f = '#b8ad94';
  for (const q of [-1, 1]) {
    add(bx(0.09, h + 0.1, 0.1), f, q * (w + 0.02), h / 2, 0.05);
    const a = q * (Math.PI / 2 - 0.45),
      lx = q * (w + 0.03),
      cw = w * 0.9;
    for (const u of [0.04, cw]) add(bx(0.05, h, 0.035), f, lx + q * Math.sin(0.45) * u, h / 2, 0.06 + Math.cos(0.45) * u, a);
    for (const y of [0.03, h * 0.62, h - 0.03]) add(bx(cw, 0.05, 0.035), f, lx + (q * Math.sin(0.45) * cw) / 2, y, 0.06 + (Math.cos(0.45) * cw) / 2, a);
  }
  add(bx(w * 2 + 0.2, 0.09, 0.12), f, 0, h, 0.06);
  add(bx(w * 2 + 0.34, 0.07, 0.36), '#8d8677', 0, -0.04, 0.16);
  const p = e.w ? ['#8a3a34', '#5a6a7a', '#7a6a3a'][e.o.face % 3] : '#4a5244';
  add(new THREE.SphereGeometry(0.5, 14, 8), p, 0, 0.05, 0.17, 0, w * 1.75, 0.17, 0.34);
  if (e.o.face % 2) {
    add(new THREE.CylinderGeometry(0.07, 0.055, 0.12, 8), '#8a4a2c', w - 0.1, 0.06, 0.24);
    for (let i = 0; i < 7; i++)
      add(
        new THREE.SphereGeometry(0.05, 5, 4),
        i % 3 ? '#3a5a2c' : '#b83a30',
        w - 0.1 + Math.sin(i * 2.4) * 0.06,
        0.17 + (i % 3) * 0.045,
        0.24 + Math.cos(i * 2.4) * 0.05
      );
  } else {
    add(bx(0.17, 0.03, 0.23), '#24303a', w - 0.13, 0.02, 0.25, 0.3);
    add(bx(0.15, 0.012, 0.21), '#d9cfb6', w - 0.13, 0.04, 0.25, 0.3);
  }
  const g = mergeGeometries(L);
  bryly.set(k, g);
  return g;
}
function zbuduj(e) {
  const g = (e.g = new THREE.Group()),
    p = e.p;
  g.position.set(p.x, p.y0, p.z);
  g.rotation.y = Math.atan2(p.nx, p.nz);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(p.ww * 2, p.y1 - p.y0), glowM);
  m.position.set(0, (p.y1 - p.y0) / 2, 0.02);
  const b = new THREE.Mesh(bryla(e), W.propMat);
  b.receiveShadow = true;
  const h = (e.hold = new THREE.Group()),
    i = new THREE.Group();
  h.position.set(0, 0.06, -0.02);
  h.rotation.x = 0.5;
  i.position.y = -1.08;
  h.add(i);
  e.m = person({ woman: e.w ? 1 : 0, long: 1, skin: '#b08a70', ...e.o });
  i.add(e.m);
  e.m.traverse(q => {
    q.castShadow = false;
    q.frustumCulled = false;
  });
  g.add(m, b, h);
  C.scene.add(g);
}
const angd = (a, b) => {
  let d = (b - a) % 6.28319;
  if (d > Math.PI) d -= 6.28319;
  if (d < -Math.PI) d += 6.28319;
  return d;
};
function ozyw(e, dt, talk) {
  const u = e.m.userData,
    a = Math.atan2(e.p.nx, e.p.nz),
    t = e.widzi || talk ? clamp(angd(a, Math.atan2(G.p.x - e.p.x, G.p.z - e.p.z)), -1.15, 1.15) : Math.sin(G.time * 0.23 + e.o.face) * 0.7;
  e.hy = (e.hy || 0) + (t - (e.hy || 0)) * Math.min(1, dt * 2.2);
  animate(e.m, dt, 0, {});
  e.hold.rotation.y = e.hy * 0.22;
  const pal = e.w8 ? 1 : 0;
  if (u.hd) u.hd.rotation.set(0.12 + (talk ? Math.sin(u.t * 3) * 0.05 : 0), e.hy * 0.72, 0, 'YXZ');
  for (const i of [0, 1])
    if (u.A?.[i]?.[1]) {
      const q = i ? 1 : -1;
      u.A[i][0].rotation.set(-1.0, 0, q * 0.22);
      u.A[i][1].rotation.set(-1.05, q * -0.2, q * -0.75);
      if (pal && i) {
        u.A[i][0].rotation.set(-1.5, 0, 0.5);
        u.A[i][1].rotation.set(-2.2, 0, -0.3);
      }
    }
}

/* ---------- wzrok ---------- */
const dyzur = e => {
  const h = s().t / 60;
  return e.h.some(([a, b]) => (a < b ? h >= a && h < b : h >= a || h < b));
};
export const jasno = (x, z) => clamp(W.lightAt(x, z) * W.U.uLamp.value * 1.7 + W.U.uDay.value * 0.9 + 0.06, 0, 1);
function los3(p, x, z, y1 = 1.3) {
  const ax = p.x + p.nx * 1.1,
    az = p.z + p.nz * 1.1,
    y0 = p.y0 + 0.7,
    d = Math.hypot(x - ax, z - az),
    n = Math.ceil(d / 0.7);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (W.solidAt(ax + (x - ax) * t, az + (z - az) * t) > y0 + (y1 - y0) * t) return false;
  }
  return true;
}
function oknoWidzi(e, x, z, v = jasno(x, z)) {
  if (!dyzur(e) || v < 0.24) return false;
  const dx = x - e.p.x,
    dz = z - e.p.z,
    d = Math.hypot(dx, dz);
  return d < 14 + 34 * v && dx * e.p.nx + dz * e.p.nz > -0.5 && los3(e.p, x, z);
}
const pieszyWidzi = (a, x, z, v = jasno(x, z)) => {
  const d = Math.hypot(a.x - x, a.z - z);
  return d < 5 + 21 * v && W.los(a.x, a.z, x, z);
};

/* ---------- zgłoszenia ---------- */
const wit = [],
  K = [],
  PIW = []; // świadkowie w toku, budki, piwnice
G.okna = { L, wit, budki: K, piwnice: PIW, st, rec };
const zdejmij = w => {
  const i = wit.indexOf(w);
  if (i >= 0) wit.splice(i, 1);
  if (w.e) w.e.w8 = null;
  if (w.a) {
    const a = w.a;
    a.wit = null;
    if (!w.wezel) {
      a.script = null;
      a.fn = w.fn0;
      a.lab = w.lab0;
      a.cicho = 1;
      if (!a.down) {
        a.path = [];
        if (w.sklep) {
          a.keep = 1;
          a.script = (b, dt) => {
            if (!b.path.length && !b.pw) {
              b.pw = 1;
              b.path = W.gridPath(b.x, b.z, w.sklep.x, w.sklep.z);
            }
            if (b.follow(1.6, dt)) b.kill();
          };
        } else {
          a.keep = w.keep0;
          a.st = 'flee';
          a.fl = 2;
        }
      }
    }
  }
};
const spokoj = e => {
  const r = rec(e);
  return r.z >= 60;
};
G.onCrime = (n, x, z, why) => {
  const at = { x, z };
  if (G.actors.some(a => a.kind === 'mo' && !a.down && !a.friend && dist(a, at) < 48 && W.los(a.x, a.z, x, z))) return false;
  if (G.noCops || G.p.indoor) return true;
  const v = jasno(x, z),
    c = { n, x, z, v, look: s().look, why };
  const okna = L.filter(e => e.p && !e.w8 && oknoWidzi(e, x, z, v)).sort((a, b) => dist(a.p, at) - dist(b.p, at));
  let k = 0;
  for (const e of okna) {
    if (spokoj(e)) {
      if (!e.mrug) toast(`${e.n} zaciąga firankę i mruga.`);
      e.mrug = 1;
      continue;
    }
    if (k++ > 1) break;
    e.w8 = { e, c, t: 0, T: e.typ === 2 ? 7 : 9, z: 0 };
    wit.push(e.w8);
    toast(`${e.n} otwiera okno na oścież i nabiera powietrza. Ucisz okno, zanim zacznie krzyczeć.`, 5000);
  }
  const lud = G.actors
    .filter(a => !a.down && !a.wit && !a.cicho && !a.friend && a.kind === 'ped' && a.st !== 'fight' && !a.inCar && pieszyWidzi(a, x, z, v))
    .sort((a, b) => dist(a, at) - dist(b, at));
  let r = wit.filter(w => w.a).length;
  for (const a of lud) {
    if (dist(a, at) < 0.1 && a.nerve > 0.5) continue;
    if (s().town >= 40 || a.nerve > 0.8 || r > 1) {
      a.st = 'flee';
      a.fl = 7;
      continue;
    }
    r++;
    biegnij(a, c);
  }
  if (r < 2) {
    const h = s().t / 60;
    if (h > 8 && h < 19 && s().town < 40)
      for (const b of [PL.mhd, PL.zelazny, PL.apteka, PL.krawiec, PL.poczta]) {
        const d = b?.door;
        if (!d || G.time - (b.wyb || -99) < 90 || Math.hypot(d.x - x, d.z - z) > 24 || !W.los(d.x, d.z, x, z)) continue;
        b.wyb = G.time;
        const a = new Actor({ coat: '#c9c4b6', hat: 'none', long: 1, must: 1, fat: 1.15 }, d.x, d.z, 'ped');
        a.name = b === PL.apteka ? 'Aptekarz' : b === PL.krawiec ? 'Krawiec' : b === PL.poczta ? 'Naczelnik poczty' : 'Sklepikarz';
        a.nerve = 0.4;
        a.money = 40;
        biegnij(a, c, { x: d.x, z: d.z });
        break;
      }
  }
  return true;
};
function cel(a) {
  let g = null,
    d = 230;
  K.forEach((b, i) => {
    if (st().bud[i] === s().day) return;
    const e = Math.hypot(b.gx - a.x, b.gz - a.z);
    if (e < d) {
      d = e;
      g = { x: b.gx, z: b.gz, b: i, n: 'budki telefonicznej' };
    }
  });
  const m = W.places.komenda.door,
    e = Math.hypot(m.x - a.x, m.z - a.z);
  if (e < d) {
    d = e;
    g = { x: m.x, z: m.z, n: 'komendy', kom: 1 };
  }
  if (g) return g;
  let q = null;
  d = 1e9;
  for (const b of W.doorsAll) {
    const f = Math.abs(Math.hypot(b.door.x - a.x, b.door.z - a.z) - 70);
    if (f < d) {
      d = f;
      q = b.door;
    }
  }
  return { x: q.x, z: q.z, n: 'telefonu u sąsiada' };
}
const droga = (a, g) =>
  dist(a, g) < 80 ? W.gridPath(a.x, a.z, g.x, g.z) : W.roadPath(W.nearNode(a.x, a.z), W.nearNode(g.x, g.z)).map(k => [W.nodes[k].x, W.nodes[k].z]);
export function biegnij(a, c, sklep) {
  const g = cel(a),
    w = { a, c, g, t: 0, T: 0, d0: Math.max(8, dist(a, g)), hp: a.hp, fn0: a.fn, lab0: a.lab, keep0: a.keep, sklep, tel: 0, br: 0 };
  a.wit = w;
  a.keep = 1;
  a.st = 'walk';
  a.path = droga(a, g);
  a.lab = 'Zatrzymaj świadka: ' + a.name;
  a.fn = () => zatrzymaj(w);
  wit.push(w);
  toast(`${a.name} biegnie do ${g.n}. Dogoń, zanim wrzuci monetę.`, 5000);
  a.script = (b, dt) => {
    if (G.noCops) return zdejmij(w);
    b.st = 'walk';
    w.t += dt;
    if (b.hp < w.hp) {
      w.hp = b.hp;
      if (Math.random() < 0.55) {
        toast(`${b.name}: „Ja tu tylko przechodziłem. I już przeszedłem.”`);
        s().town--;
        return zdejmij(w);
      }
    }
    if (dist(b, g) < 1.8) {
      b.v = 0;
      b.yaw = Math.atan2(g.x - b.x, g.z - b.z);
      if (g.b !== undefined && st().bud[g.b] === s().day) {
        toast(`${b.name} patrzy na budkę bez słuchawki. Budka patrzy na niego.`);
        return zdejmij(w);
      }
      w.tel += dt;
      b.pose.talk = 1;
      if (w.tel > (g.kom ? 1.5 : 4)) {
        b.pose.talk = 0;
        zglos(w);
      }
      return;
    }
    b.pose.talk = 0;
    if (!b.path.length) {
      w.rp = (w.rp || 0) - dt;
      b.v = 0;
      if (w.rp <= 0) {
        w.rp = 1.5;
        b.path = W.gridPath(b.x, b.z, g.x, g.z);
      }
    }
    b.follow(w.boost > 0 ? 5.3 : 4.2, dt);
    w.boost = (w.boost || 0) - dt;
    if (w.t > 90) zglos(w);
  };
  return w;
}
const postep = w => (w.a ? clamp(w.tel ? 0.75 + w.tel / 16 : 0.75 * (1 - dist(w.a, w.g) / w.d0), 0.02, 1) : w.t / w.T);
export function zglos(w) {
  const c = w.c,
    kto = w.e ? w.e.n : w.a.name;
  for (const q of [...wit]) if (q.c === c) zdejmij(q);
  if (G.noCops) return;
  if (st().alibi) {
    st().alibi = 0;
    return toast('Donos odłożony: siedziałeś u sąsiadki, jest i świadek, i sernik.', 5000);
  }
  const p = clamp(0.3 + c.v * 0.9, 0, 1) * (c.look !== 'plaszcz' ? 0.55 : 1) * (s().look !== c.look ? 0.4 : 1),
    n = Math.random() < p ? c.n : c.n - 1;
  s().town--;
  if (n < 1)
    return toast(
      pickR([
        `${kto}: „Mężczyzna. W kapeluszu. Albo i bez.” Milicja szuka dalej.`,
        `${kto} opisuje sprawcę: wzrost średni, reszta też. Zgłoszenie zamknięto.`,
        'Komenda: „Radiowóz jest jeden i pojechał po benzynę. Proszę czekać.”'
      ]),
      5500
    );
  if (w.e) G.krzyk?.({ n: kto, x: w.e.p.x, z: w.e.p.z }, pickR(['„Milicja! Milicjaaa! Trzeci raz w tym tygodniu!”', '„Ludzie! Tam! W kapeluszu!”']));
  else
    toast(
      pickR([
        `${kto} dopada słuchawki. „Komenda, słucham.” Niestety odebrali.`,
        `${kto} podaje rysopis. Z numerem buta.`,
        `Donos przyjęty. ${kto} prosi o potwierdzenie na piśmie.`
      ]),
      5500
    );
  C.setStars(Math.max(G.stars, n));
}
/* rozmowa z biegnącym świadkiem */
const proc = v => Math.round(clamp(v, 0.05, 0.95) * 100) + '%',
  los = v => Math.random() < clamp(v, 0.05, 0.95);
async function zatrzymaj(w) {
  const a = w.a,
    p = G.p;
  a.yaw = Math.atan2(p.x - a.x, p.z - a.z);
  a.v = 0;
  const cena = 40 * w.c.n + 20;
  a.uczc ??= a.nerve < 0.25;
  const g = 0.4 + lvl('gadka') * 0.1 + s().town * 0.004 - w.br * 0.15,
    f = 0.35 + lvl('walka') * 0.11 - w.br * 0.1,
    k = has('chusta') ? 1 : 0.4 + lvl('walka') * 0.11 + lvl('skr') * 0.05;
  try {
    const r = await ask(
      a.name,
      w.br
        ? 'Znowu pan? Ja mam tylko jedną monetę i jeden kręgosłup!'
        : pickR([
            'Niech mnie pan puści! Ja dzwonię w sprawie obywatelskiej!',
            'Widziałem wszystko! No, prawie wszystko. Resztę dopowiem!',
            'Pan tu nie stał! Do budki jest kolejka. Ja jestem pierwszy!'
          ]),
      [
        { t: `Przekup (${cena} zł)`, off: s().money < cena, s: a.znam ? (a.uczc ? 'uczciwy' : 'łasy') : 'uczciwi biorą rzadziej' },
        { t: 'Zagadaj: „to próba do filmu”', s: proc(g) },
        { t: 'Nastrasz formularzem zeznań w trzech kopiach', s: proc(f) },
        { t: 'Poczęstuj papierosem', off: !has('papierosy'), s: 'zyskasz chwilę i zobaczysz, czy bierze' },
        { t: has('chusta') ? 'Uśpij chustą' : 'Ogłusz po cichu', s: proc(k) + ', potem sznur i piwnica albo bagażnik' },
        'Niech biegnie'
      ],
      a
    );
    if (r === 0) {
      cash(-cena, 'za krótką pamięć');
      if (a.uczc && los(0.6)) {
        toast(`${a.name} zabiera pieniądze jako dowód rzeczowy.`);
        w.c.n = Math.min(5, w.c.n + 1);
        w.boost = 3;
      } else {
        xp('gadka', 14);
        toast('„Nic nie widziałem. Mogę to dać na piśmie.”');
        zdejmij(w);
      }
      return;
    }
    if (r === 1 || r === 2) {
      if (los(r === 1 ? g : f)) {
        xp(r === 1 ? 'gadka' : 'walka', 18);
        if (r === 2) s().town--;
        toast(r === 1 ? '„Do filmu? To ja chcę być w napisach.”' : '„Trzy kopie? Nie, dziękuję. Ja już nic nie wiem.”');
        zdejmij(w);
      } else {
        w.br++;
        w.boost = 3;
        toast('Nie kupił tego. Biegnie dalej, tylko szybciej.');
      }
      return;
    }
    if (r === 3) {
      G.fajka();
      a.znam = 1;
      w.tel = 0;
      toast(a.uczc ? 'Pali i patrzy z pogardą. Ten jest uczciwy.' : 'Pali i patrzy na twój portfel. Ten bierze.');
      return;
    }
    if (r === 4) {
      if (has('chusta')) give('chusta', -1);
      if (los(k)) {
        p.m.userData.punch = 1;
        a.ko(1);
        xp('skr', 15);
        C.crime(2, a.x, a.z, 'ogłuszenie');
      } else {
        w.br++;
        w.boost = 4;
        toast('Uchylił się. Lata w kolejkach dają refleks.');
      }
    }
  } catch {}
}

/* ---------- świadek w piwnicy albo w bagażniku ---------- */
let niose = null,
  bron = 0;
const zwiaz = w => {
  const a = w.a;
  w.wezel = 1;
  zdejmij(w);
  a.wezel = w;
  a.script = null;
  a.fn = null;
  a.keep = 1;
  a.ghost = 1;
  a.downT = 1e9;
  a.m.rotation.order = 'YXZ';
  niose = a;
  G.p.carry = 1;
  s().town -= 2;
  S.thud();
  toast('Świadek zapakowany. Piwnica (P na mapie) albo bagażnik własnego auta.', 6000);
};
function odloz() {
  const a = niose;
  niose = null;
  G.p.carry = 0;
  if (!a) return;
  a.y = 0;
  a.m.position.y = 0.16;
  const w = a.wezel;
  [a.x, a.z] = W.nearFree(a.x, a.z);
  w.wezel = 0;
  a.ghost = 0;
  a.wit = w;
  w.spi = 45;
  a.fn = () => zatrzymaj(w);
  wit.push(w);
}
function schowaj(gdzie, i, min) {
  const a = niose;
  niose = null;
  G.p.carry = 0;
  const e = { id: (Date.now() % 1e9) + ((Math.random() * 999) | 0), n: a.name, o: a.o, gdzie, i, do: abs() + min, look: s().look, c: a.wezel.c.n };
  st().wiez.push(e);
  a.kill();
  C.save();
  return e;
}
const doPiwnicy = i => {
  const e = schowaj('piwnica', i, rnd(240, 900));
  S.click();
  xp('skr', 12);
  toast(`${e.n} trafia do piwnicy. Ziemniaki, koc, drzwi na skobel. Ktoś go kiedyś znajdzie.`, 6500);
};
const doAuta = c => {
  const e = schowaj('auto', 0, rnd(110, 170));
  (c.bag ||= []).push(e.id);
  S.thud();
  toast(`${e.n} jedzie w bagażniku. Wywieź go za rogatki, zanim znajdzie klamkę.`, 6500);
};
function zaMiasto(c) {
  const ids = c.bag;
  c.bag = null;
  for (const e of st().wiez)
    if (ids.includes(e.id)) {
      e.gdzie = 'las';
      e.do = abs() + rnd(420, 1100);
      toast(`${e.n} wysiada w szczerym polu. Powrót we własnym zakresie, PKS we wtorki.`, 6500);
    }
  xp('jazda', 12);
  C.save();
}
function uwolnij(e) {
  const o = st();
  o.wiez.splice(o.wiez.indexOf(e), 1);
  for (const c of G.cars) if (c.bag) c.bag = c.bag.filter(q => q !== e.id);
  if (e.zgoda) return;
  s().town -= e.jadl ? 2 : 5;
  o.pam = [...o.pam.filter(q => q.n !== e.n), { n: e.n, o: e.o, look: e.look }].slice(-6);
  const kto = Math.random() < 0.5 ? 'patrol' : 'przechodzień';
  toast(
    {
      piwnica: `Ktoś zszedł po ziemniaki i znalazł świadka. ${e.n} jest na wolności, znalazł go ${kto}.`,
      auto: `${e.n} wykopał klapę i uciekł.`,
      las: `${e.n} wrócił do miasta piechotą. Miał czas zapamiętać twoją twarz.`
    }[e.gdzie],
    7000
  );
  if (!G.noCops && !G.p.indoor && (kto === 'patrol' ? 0.7 : 0.3) > Math.random()) {
    if (st().alibi) st().alibi = 0;
    else C.setStars(Math.max(G.stars, Math.min(3, e.c)));
  }
  C.save();
}
async function piwnica(i) {
  const L = st().wiez.filter(e => e.gdzie === 'piwnica' && e.i === i),
    e = L[0];
  if (!e) return;
  const who = { o: e.o, name: e.n };
  try {
    const r = await ask(
      e.n,
      pickR([
        'Panie, ja o szóstej mam zmianę! Kto mi usprawiedliwienie wypisze?',
        'Zimno tu. I węgla macie mało, a zima za pasem.',
        'Kapusta w tej beczce sfermentuje, tak panu mówię. Trzeba docisnąć kamieniem.'
      ]),
      [
        { t: 'Podaj chleb: pobyt z wyżywieniem', off: !has('chleb'), s: 'posiedzi dłużej i mniej się obrazi' },
        { t: 'Ugoda: 120 zł i podpis pod milczeniem', off: s().money < 120 },
        { t: 'Wynegocjuj zwolnienie za porozumieniem stron', s: proc(0.25 + lvl('gadka') * 0.12 + (e.jadl ? 0.25 : 0)) },
        'Zamknij drzwi'
      ],
      who
    );
    const pusc = () => {
      e.zgoda = 1;
      uwolnij(e);
      s().town++;
      xp('gadka', 20);
      C.save();
      toast(`${e.n} wychodzi, podpisuje i zapomina. W tej kolejności.`);
    };
    if (r === 0) {
      give('chleb', -1);
      e.do += 300;
      e.jadl = 1;
      toast('„Chleb świeży. No, jeszcze posiedzę.”');
    }
    if (r === 1) {
      cash(-120, 'ugoda');
      pusc();
    }
    if (r === 2) {
      if (los(0.25 + lvl('gadka') * 0.12 + (e.jadl ? 0.25 : 0))) pusc();
      else {
        e.do -= 120;
        toast('Rozmowy zerwane. Druga strona wali w drzwi.');
      }
    }
  } catch {}
}
/* dawny świadek rozpoznaje gracza na ulicy */
let pamT = 60,
  pamA = null;
function pamietliwi(dt) {
  if (pamA && (pamA.dead || pamA.wit || pamA.wezel)) pamA = null;
  if (pamA) {
    const a = pamA;
    if (dist(a, G.p) < 12 && a.sees(G.p, 12, 1.6) && !G.noCops) {
      if (s().look !== a.pam.look) {
        if (!a.but) toast(`${a.name}: „Skądś znam te buty…”`);
        a.but = 1;
      } else if (!G.p.car) {
        a.nerve = 0.3;
        toast(`${a.name}: „To on! Ten od ${pickR(['piwnicy', 'ziemniaków', 'sznura'])}!”`);
        s().town--;
        biegnij(a, { n: 2, x: a.x, z: a.z, v: 1, look: s().look });
      }
    }
    return;
  }
  pamT -= dt;
  if (pamT > 0 || !st().pam.length || G.noCops) return;
  pamT = rnd(60, 140);
  const q = pickR(st().pam);
  for (let i = 0; i < 30; i++) {
    const n = pickR(W.nodes),
      d = Math.hypot(n.x - G.p.x, n.z - G.p.z);
    if (d > 35 && d < 75) {
      spotkaj(q, n.x, n.z);
      break;
    }
  }
}
function spotkaj(q, x, z) {
  [x, z] = W.nearFree(x, z);
  const a = (pamA = new Actor(q.o, x, z, 'ped'));
  a.name = q.n;
  a.pam = q;
  a.money = 20;
  a.role = 'na komendę, uzupełnić zeznania';
  a.st = 'walk';
  a.path = W.gridPath(x, z, G.p.x, G.p.z);
  a.lab = 'Przeproś: ' + q.n;
  a.fn = async () => {
    a.path = [];
    try {
      const r = await ask(
        q.n,
        'Pan! Ja przez pana boję się ziemniaków!',
        [
          { t: 'Zadośćuczynienie (100 zł)', off: s().money < 100 },
          { t: 'Postaw butelkę na zgodę', off: !has('wodka') },
          { t: 'Udawaj własnego brata', s: proc(0.25 + lvl('gadka') * 0.1) },
          'Idź dalej'
        ],
        a
      );
      if (r === 0) cash(-100, 'zadośćuczynienie');
      if (r === 1) give('wodka', -1);
      if (r < 2 || (r === 2 && los(0.25 + lvl('gadka') * 0.1))) {
        st().pam = st().pam.filter(e => e !== q && e.n !== q.n);
        a.fn = null;
        a.cicho = 1;
        a.pam = {};
        pamA = null;
        s().town += 2;
        xp('gadka', 15);
        toast('„Sprawa zamknięta. Ale piwnicy panu nie polecę nikomu.”');
      } else if (r === 2) toast('„Bliźniak? W tym samym płaszczu?”');
    } catch {}
    a.path = W.gridPath(a.x, a.z, ...W.nearFree(a.x + rnd(-40, 40), a.z + rnd(-40, 40)));
  };
  return a;
}
Object.assign(G.okna, {
  biegnij,
  zglos,
  spotkaj,
  uwolnij,
  doPiwnicy,
  zwiaz,
  get niose() {
    return niose;
  }
});

/* ---------- rozmowa pod oknem ---------- */
const NIE = {
  1: [
    'Swoim mówię. Pana pierwszy raz widzę.',
    'Nie znam pana. A znam wszystkich, więc to podejrzane.',
    'Za darmo to już było. Trzeba było coś dla mnie zrobić.'
  ],
  2: [
    'Z elementem nie rozmawiam. Dzielnicowy zabronił.',
    'Tu się nikt nie wychyla. Dla pana to ja nawet okna nie mam.',
    'Pan nie jest z komitetu blokowego. To o czym my mamy rozmawiać?'
  ]
};
const POG = [
  'Kiedyś ludzie mieli tajemnice. Teraz mają sąsiadów.',
  'Deszcz pada od wtorku. Zapowiadali słońce, więc wszystko się zgadza.',
  'Listonosz zostawia awizo, zanim zapuka. Ma normę do wyrobienia.',
  'Na trzecim mają telewizor. Cała klatka przychodzi z własnymi krzesłami.',
  'Mój mąż też wychodził tylko na chwilę. W pięćdziesiątym trzecim.',
  'Reklamację na buty złożyłam w lipcu. Rozpatrzą, jak przyjdzie rzeczoznawca. Rzeczoznawca chodzi boso.',
  'Taksówkarz Benek myje auto co sobotę. Po czym, tego nie mówi.',
  'Dzielnicowy się kłania. Znaczy, ma coś na sumieniu.',
  'Kto dużo widzi, mało śpi. Kto nic nie widzi, ten awansuje.',
  'Sąsiad z dołu mówi, że nic nie słyszy. To skąd wie, co?'
];
const POGM = {
  'Mój mąż też wychodził tylko na chwilę. W pięćdziesiątym trzecim.': 'Moja żona też wychodziła tylko na chwilę. W pięćdziesiątym trzecim.',
  'Reklamację na buty złożyłam w lipcu. Rozpatrzą, jak przyjdzie rzeczoznawca. Rzeczoznawca chodzi boso.':
    'Reklamację na buty złożyłem w lipcu. Rozpatrzą, jak przyjdzie rzeczoznawca. Rzeczoznawca chodzi boso.'
};
let kot = null;
const zauf = (e, n) => {
  const r = rec(e),
    a = r.z;
  r.z = clamp(r.z + n, -60, e.id === 'alojzy' ? 55 : 100);
  if (n > 0 && r.z >= 60 && a < 60) toast(`${e.n} ma do ciebie słabość. Od dziś przymyka oko.`);
};
const prog = e => (e.typ === 2 ? 20 : 30);
function kadrOkna(e) {
  if (G.cine || G.bot) return () => {};
  const p = e.p;
  let r = 5;
  while (r > 2 && !W.free(p.x + p.nx * r + p.tx * 1.3, p.z + p.nz * r + p.tz * 1.3, 0.3)) r -= 0.5;
  const v = new THREE.Vector3(p.x + p.nx * r + p.tx * 1.3, 2.5, p.z + p.nz * r + p.tz * 1.3),
    f = (cam, dt) => {
      cam.position.copy(v);
      if (cam.fov !== 40) {
        cam.fov = 40;
        cam.updateProjectionMatrix();
      }
      cam.lookAt(p.x + p.nx * 0.4, p.y0 + 0.15, p.z + p.nz * 0.4);
      if (e.m) ozyw(e, dt, 1);
    };
  G.cine = f;
  return () => {
    if (G.cine === f) G.cine = null;
  };
}
export async function rozmowa(e) {
  const r = rec(e),
    who = { o: { woman: e.w ? 1 : 0, ...e.o }, name: e.n },
    koniec = kadrOkna(e),
    A = (t, o = ['Dalej']) => ask(e.n, t, o, who);
  r.met = 1;
  G.p.yaw = Math.atan2(e.p.x - G.p.x, e.p.z - G.p.z);
  try {
    if (e.w8) return await ucisz(e, A);
    let t = G.stars
      ? 'Pana szukają. Proszę stać prosto, będzie lepszy rysopis.'
      : s().look !== 'plaszcz' && r.byl
        ? `${C.LOOKN[s().look]}? Ładnie. Ale my tu rozpoznajemy po butach.`
        : r.z >= 60
          ? pickR(['A, pan. Dla pana parapet zawsze otwarty.', 'Dzień dobry, dzień dobry. Dla pana to ja zawsze mam chwilę.'])
          : pickR(e.hi);
    r.byl = 1;
    for (;;) {
      const I = INFO[e.info],
        O = [],
        dz = s().day,
        daw = r.inf && (!I.d || r.inf === dz);
      O.push({ k: 'info', t: 'Co widać z góry?', s: daw ? (I.d ? 'dziś już było' : 'to już wiesz') : r.z >= prog(e) ? 'powie od razu' : 'za mało zaufania' });
      if (r.pog !== dz) O.push({ k: 'pog', t: 'Pogawędka o niczym', s: e.fav[0] === 'gadka' && !r.done ? `dni z rzędu: ${r.ser || 0} z 3` : 'raz dziennie' });
      if (!r.done && e.fav[0] !== 'gadka') O.push(r.fav ? oddaj(e, r) : { k: 'fav', t: 'Może w czymś pomóc?' });
      if (has('czekolada')) O.push({ k: 'czek', t: 'Wrzuć czekoladę do koszyka na sznurku' });
      if (e.abo) O.push({ k: 'abo', t: 'Cennik abonamentu' });
      if (G.stars && r.z >= 60 && r.krycie !== dz) O.push({ k: 'kryj', t: 'Niech pani, pan mnie nie widzi', s: 'jedna gwiazdka mniej' });
      O.push({ k: 'x', t: e.w ? 'Do widzenia pani' : 'Do widzenia panu' });
      const k = O[await A(t, O)].k;
      if (k === 'x') return;
      if (k === 'info') {
        if (daw) {
          t = I.d ? 'Na dziś wystarczy. Jutro też będzie się działo.' : 'O tym już była mowa. Drugi raz nic się nie zmieni.';
          continue;
        }
        if (r.z < prog(e)) {
          t = pickR(NIE[e.typ || 1]) + (r.done ? '' : e.fav[0] === 'gadka' ? ' Niech pan zagląda codziennie.' : '');
          continue;
        }
        r.inf = dz;
        await A(I.t);
        I.f();
        xp('gadka', 12);
        await ocena(e, A);
        C.save();
        return;
      }
      if (k === 'pog') {
        r.ser = r.pog === dz - 1 ? (r.ser || 0) + 1 : 1;
        r.pog = dz;
        zauf(e, e.typ === 2 ? 5 : 10);
        xp('gadka', 3);
        r.i = (r.i ?? e.o.face) + 1;
        t = POG[r.i % POG.length];
        if (!e.w) t = POGM[t] || t;
        if (e.fav[0] === 'gadka' && r.ser >= 3 && !r.done) {
          r.done = 1;
          zauf(e, 35);
          t = 'Trzy dni z rzędu. Nawet dzieci mnie tak nie traktują. Od dziś ma pan u mnie status stałego klienta.';
        }
      }
      if (k === 'fav') {
        if (
          (await A((e.typ === 2 ? 'Pomóc? Podejrzane. Ale niech będzie: ' : 'Skoro pan pyta: ') + PRZY[e.fav[0]](e.fav[1]) + '.', [
            'Załatwione',
            'Nie dziś'
          ])) === 0
        ) {
          r.fav = 1;
          st().ost = e.id;
          if (e.fav[0] === 'wegiel') {
            C.save();
            setTimeout(() => wegiel(e), 60);
            return;
          }
          if (e.fav[0] === 'kot') kotek(e);
          C.save();
          return toast(
            e.fav[0] === 'kot'
              ? 'Bazyli jest gdzieś w pobliżu. Szukaj znaku na mapie.'
              : 'Prowadzą żółte strzałki: najpierw po zakupy, potem z powrotem pod okno.',
            5000
          );
        }
        t = 'Tak myślałem o panu. Pan też tak o sobie myśli.'.replace('myślałem', e.w ? 'myślałam' : 'myślałem');
      }
      if (k === 'brak') {
        t = e.fav[0] === 'kot' ? 'Bez kota proszę nie wracać.' : 'Pusty koszyk to też informacja. Ale nie taka, jakiej chcę.';
        if (e.fav[0] === 'kot') kotek(e);
      }
      if (k === 'oddaj') {
        if (e.fav[0] === 'wegiel') {
          setTimeout(() => wegiel(e), 60);
          return;
        }
        if (e.fav[0] === 'kot') r.kot = 2;
        else for (const q of e.fav[1]) give(q, -1);
        r.done = 1;
        zauf(e, e.typ === 2 ? 60 : 45);
        s().town += 2;
        S.good();
        t = {
          zakupy: 'Koszyk pełny, reszta się zgadza. Pan jest za uczciwy na to, co pan robi.',
          leki: 'Lekarstwo i dobre słowo. Na receptę tylko lekarstwo.',
          kot: 'Bazyli! Gdzieś ty był? Nie mów, sama sprawdzę.'
        }[e.fav[0]];
        C.save();
      }
      if (k === 'czek') {
        give('czekolada', -1);
        zauf(e, e.id === 'alojzy' ? 8 : 18);
        xp('gadka', 6);
        t = e.typ === 2 ? 'To jest próba korupcji. Smaczna, więc umorzona.' : 'Czekolada! Doktor zabronił. Doktor mieszka dwie ulice dalej, nie zobaczy.';
      }
      if (k === 'kryj') {
        r.krycie = dz;
        C.setStars(G.stars - 1);
        t = 'Kogo? Nikogo tu nie ma. Rozmawiam z pelargonią.';
      }
      if (k === 'abo') {
        const z = await A('Swojemu powiem taniej, a resztę powiem i bez pytania.', [
          { t: 'Kto z kim (20 zł)', off: s().money < 20 || st().romans, s: 'radny i jego spacery' },
          { t: 'Kto za ile (45 zł)', off: s().money < 45, s: 'przez dobę widzisz, który milicjant bierze' },
          { t: 'Gdzie patrol (60 zł)', off: s().money < 60, s: 'patrole na mapie, 5 minut' },
          'Dziękuję, wystarczy mi pogoda'
        ]);
        if (z < 3) {
          cash(-[20, 45, 60][z], 'abonament');
          const J = INFO[['romans', 'lapowki', 'patrole'][z]];
          await A(J.t);
          J.f();
          zauf(e, 6);
          t = 'Dziękuję za zaufanie. Faktury nie będzie.';
        } else t = 'Wersja darmowa: pada. Zapraszam ponownie.';
      }
    }
  } catch {
  } finally {
    koniec();
  }
}
/* węgiel: kupka pod murem i brama tej samej kamienicy, oba miejsca zaznaczone */
export async function wegiel(e) {
  const r = rec(e);
  if (r.done) return;
  const b = { x: e.p.sx ?? e.p.x, z: e.p.sz ?? e.p.z },
    L = W.doorsAll
      .map(q => q.door)
      .filter(d => W.free(d.x, d.z, 0.35))
      .sort((p, q) => dist(p, b) - dist(q, b)),
    d = L[0];
  let k = null;
  for (const o of [7, -7, 5, -5, 10, -10, 3.5]) {
    const x = d.x - d.nz * o + d.nx * 0.5,
      z = d.z + d.nx * o + d.nz * 0.5;
    if (W.free(x, z, 0.8)) {
      k = { x, z };
      break;
    }
  }
  if (!k) {
    const [x, z] = W.nearFree(d.x + d.nx * 7, d.z + d.nz * 7);
    k = { x, z };
  }
  await job(async f => {
    const m = W.prop(C.scene, (g, c) => {
      const w = c('#0d0d0f');
      g.cone(0, 0, 0.75, 0, 0.5, 9, w, 0, 0.12, 7);
      g.cone(0.6, 0.35, 0.3, 0, 0.22, 7, w, 0, 0.05, 7);
      g.cone(-0.75, 0.3, 0.13, 0, 0.3, 9, c('#6d7276'), 0, 0.17, 7);
      g.box(0.35, -0.3, 0.035, 0.035, 0.1, 1.25, 0.3, c('#6b5334'), 7);
    });
    m.position.set(k.x, 0, k.z);
    f.clean.push(() => {
      C.scene.remove(m);
      m.geometry.dispose();
      G.p.carry = 0;
    });
    for (let i = 1; i < 3; i++) {
      await f.spot(`Nabierz węgla z kupki pod murem (wiadro ${i} z 2)`, k, 'Nabierz węgla do wiadra', 2.4);
      S.thud();
      G.p.carry = 1;
      await f.spot(`Zanieś wiadro do bramy (wiadro ${i} z 2)`, d, 'Wnieś na piętro', 2.6);
      G.p.carry = 0;
      await C.fade(() => {
        s().t += 15;
        if (s().t >= 1440) {
          s().t -= 1440;
          s().day++;
        }
        G.p.st = 10;
      });
    }
    xp('walka', 10);
    r.done = 1;
    zauf(e, e.typ === 2 ? 60 : 45);
    s().town += 2;
    S.good();
    C.save();
    await ask(e.n, 'Dwa wiadra i ani słowa skargi. Administracja kazała czekać do listopada. Dam panu szklankę kompotu.', ['Na zdrowie'], {
      o: { woman: e.w ? 1 : 0, ...e.o },
      name: e.n
    });
  });
}
/* prośby spod okien: dokąd teraz; najpierw po towar, potem pod okno */
const trwajace = () =>
  L.filter(e => {
    const r = st().l[e.id];
    return e.p && r?.fav && !r.done && e.fav[0] !== 'gadka';
  });
/* wszystkie naraz, do dziennika; wybór przełącza żółte strzałki */ G.prosby = () =>
  trwajace().map(e => ({
    ...prosba(e),
    wybierz: () => {
      st().ost = e.id;
    }
  }));
G.prosba = () => {
  const O = trwajace(),
    e = O.find(q => q.id === st().ost) || O.at(-1);
  return e ? prosba(e) : null;
};
const prosba = e => {
  const okno = { x: e.p.sx ?? e.p.x, z: e.p.sz ?? e.p.z },
    [k, q] = e.fav;
  if (k === 'wegiel') return { obj: `${e.n}: wróć pod okno i wnieś węgiel`, mk: [okno] };
  if (k === 'kot') return rec(e).kot ? { obj: `${e.n}: oddaj Bazylego`, mk: [okno] } : { obj: `${e.n}: znajdź kota Bazylego`, mk: kot ? [kot.q] : [] };
  const br = q.filter(i => !has(i));
  if (!br.length) return { obj: `${e.n}: zanieś zakupy pod okno`, mk: [okno] };
  const sk = gdzieKupic(br[0]);
  return { obj: `${e.n}: kup ${br.map(i => ITEMS[i][0].toLowerCase()).join(' i ')}${sk ? ' (' + sk.n + ')' : ''}`, mk: sk ? [sk.door] : [] };
};
function oddaj(e, r) {
  const [k, q] = e.fav;
  if (k === 'wegiel') return { k: 'oddaj', t: 'Wnieś węgiel na piętro', s: 'dwa wiadra: z kupki pod murem do bramy' };
  if (k === 'kot') return r.kot === 1 ? { k: 'oddaj', t: 'Oddaj kota Bazylego' } : { k: 'brak', t: 'Kota jeszcze nie ma' };
  const ok = q.every(i => has(i));
  return { k: ok ? 'oddaj' : 'brak', t: ok ? 'Włóż zakupy do koszyka' : 'Jeszcze nie mam wszystkiego', s: q.map(i => ITEMS[i][0]).join(', ') };
}
async function ocena(e, A) {
  const z = await A('No i co, zadowolony pan? Bo jak nie, to ja też mam zeszyt.', [
    'Zadowolony. Dziękuję',
    'Średnio, bo wieje',
    'Nie. Z kim mam o tym rozmawiać?'
  ]);
  if (z === 0) {
    zauf(e, 6);
    await A('Dziękuję. Zapiszę sobie.');
  } else if (z === 1) await A('Wieje, bo otwarte. Otwarte, bo pan pyta.');
  else {
    zauf(e, -12);
    await A('Ze mną. Książka życzeń i zażaleń jest u introligatora.');
  }
}
async function ucisz(e, A) {
  const w = e.w8,
    r = rec(e),
    cena = 30 * w.c.n + (e.typ === 2 ? 60 : 20),
    g = 0.35 + lvl('gadka') * 0.1 + r.z * 0.005 - w.z * 0.15,
    f = 0.3 + lvl('walka') * 0.1 - (e.typ === 2 ? 0.15 : 0) - w.z * 0.1;
  const k = await A(
    w.z
      ? 'Halo, centrala? Tak, czekam. On tu dalej stoi i negocjuje.'
      : pickR([
          'Proszę nie przeszkadzać. Centrala łączy od kwadransa.',
          'Halo, komenda? Chciałabym zgłosić pana. Tak, tego pana. Właśnie patrzy.',
          'Ja wszystko zapisuję. Z godziną.'
        ]).replace(e.w ? /$^/ : /siódma|Chciałabym/g, q => (q === 'siódma' ? 'siódmy' : 'Chciałbym')),
    [
      { t: 'Czekolada do koszyka', off: !has('czekolada'), s: 'działa zawsze' },
      { t: `Rekompensata za widok (${cena} zł)`, off: s().money < cena || e.id === 'alojzy', s: e.id === 'alojzy' ? 'ten nie bierze, ten zgłasza' : '' },
      { t: '„To była scenka z teatru amatorskiego”', s: proc(g) },
      { t: 'Powołaj się na regulamin domowy: po dwudziestej drugiej cisza', s: proc(f) },
      'Niech dzwoni'
    ]
  );
  if (k === 4) return;
  const ok = k === 0 ? (give('czekolada', -1), zauf(e, 12), 1) : k === 1 ? (cash(-cena, 'za widok'), zauf(e, 4), 1) : los(k === 2 ? g : f);
  if (ok) {
    zdejmij(w);
    xp('gadka', 15);
    await A(
      k === 0
        ? 'Centrala? Pomyłka. Myślałam, że to przestępstwo, a to był dostawca.'.replace('Myślałam', e.w ? 'Myślałam' : 'Myślałem')
        : k === 1
          ? 'Widok faktycznie poprawił się o tę kwotę.'
          : k === 2
            ? 'Teatr? No, zagrane drętwo. Ale odkładam.'
            : 'Cisza nocna… no rzeczywiście, przez telefon trzeba by krzyczeć.'
    );
  } else {
    w.z++;
    w.t = Math.min(w.T - 1.5, w.t + 1.5);
    await A(k === 2 ? 'Teatr mamy w czwartki. Dziś jest donos.' : 'Regulamin to ja panu mogę wyrecytować. Proszę czekać na patrol.');
  }
}
function kotek(e) {
  if (kot) return;
  const r = rec(e);
  let x, z;
  for (let i = 0; i < 40; i++) {
    const a = rnd(6.28),
      d = rnd(25, 55);
    [x, z] = [e.p.sx + Math.cos(a) * d, e.p.sz + Math.sin(a) * d];
    if (W.free(x, z, 0.8)) break;
  }
  [x, z] = W.nearFree(x, z);
  const L = [],
    c = new THREE.Color('#b5622a'),
    add = (g, a, y, b, sx, sy, sz) => {
      g = g.toNonIndexed();
      g.scale(sx, sy, sz);
      g.translate(a, y, b);
      g.deleteAttribute('uv');
      const n = g.attributes.position.count,
        k = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) c.toArray(k, i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(k, 3));
      L.push(g);
    },
    sp = () => new THREE.SphereGeometry(1, 10, 7);
  add(sp(), 0, 0.15, 0, 0.1, 0.14, 0.19);
  add(sp(), 0, 0.33, 0.16, 0.08, 0.075, 0.08);
  for (const q of [-1, 1]) {
    add(new THREE.ConeGeometry(0.03, 0.07, 4), q * 0.045, 0.42, 0.15, 1, 1, 1);
    add(sp(), q * 0.05, 0.05, 0.13, 0.025, 0.05, 0.03);
  }
  add(sp(), 0.1, 0.05, -0.2, 0.13, 0.03, 0.035);
  const m = new THREE.Mesh(mergeGeometries(L), W.propMat);
  m.position.set(x, 0, z);
  m.castShadow = true;
  C.scene.add(m);
  const q = {
    x,
    z,
    r: 2.4,
    icon: 'k',
    ic: '#e08a4a',
    name: 'Kot Bazyli',
    label: 'Zatrzymaj kota Bazylego',
    pri: 1,
    fn: () => {
      G.spots.splice(G.spots.indexOf(q), 1);
      C.scene.remove(m);
      m.geometry.dispose();
      kot = null;
      r.kot = 1;
      toast('Bazyli pod pachą. Odmawia zeznań.');
      C.save();
    }
  };
  G.spots.push(q);
  kot = { q, m };
}

/* ---------- znaki nad głowami ---------- */
const ZN = [];
let okoT;
function znak(i) {
  if (ZN[i]) return ZN[i];
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 80;
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false }));
  m.layers.set(1);
  m.renderOrder = 50;
  C.scene.add(m);
  return (ZN[i] = { m, cv, t, k: '' });
}
function maluj(z, typ, p) {
  const k = typ + ((p * 12) | 0);
  if (z.k === k) return;
  z.k = k;
  const x = z.cv.getContext('2d');
  x.clearRect(0, 0, 64, 80);
  x.fillStyle = typ === 'oko' ? '#14110cdd' : '#5a120cee';
  x.beginPath();
  x.arc(32, 32, 27, 0, 7);
  x.fill();
  x.strokeStyle = typ === 'oko' ? '#e9c46a' : '#ffdfd0';
  x.lineWidth = 3;
  x.stroke();
  if (typ === 'oko') {
    x.fillStyle = '#ece4d2';
    x.beginPath();
    x.moveTo(12, 32);
    x.quadraticCurveTo(32, 12, 52, 32);
    x.quadraticCurveTo(32, 52, 12, 32);
    x.fill();
    x.fillStyle = '#1a1410';
    x.beginPath();
    x.arc(32, 32, 8, 0, 7);
    x.fill();
  } else {
    x.save();
    x.translate(32, 32);
    x.rotate(-0.7);
    x.lineWidth = 7;
    x.lineCap = 'round';
    x.strokeStyle = '#ffeede';
    x.beginPath();
    x.arc(0, 9, 18, Math.PI + 0.5, -0.5);
    x.stroke();
    x.fillStyle = '#ffeede';
    x.fillRect(-21, 0, 11, 13);
    x.fillRect(10, 0, 11, 13);
    x.restore();
    x.fillStyle = '#000c';
    x.fillRect(4, 66, 56, 10);
    x.fillStyle = '#ff5a3a';
    x.fillRect(6, 68, 52 * p, 6);
  }
  z.t.needsUpdate = true;
}
const ZLE = /ogłusz|uśpij|wybij|wytrych|wyrzuć|przeszukaj|rozbrój|odkręć|skrzynk|krat|zwiąż|słuchawk/i;

/* ---------- budowa i pętla ---------- */
let hint, warm;
export function setupOkna() {
  glowM = glowMat();
  const V = C.scene;
  V.traverse(o => {
    if (o.isPointLight && o.distance === 9) warm ||= o;
  });
  for (const e of L) {
    e.o = { hat: 'none', ...e.o };
    e.p = sciana(...e.at(), { okno: 1 });
    if (!e.p) {
      console.warn('okna: brak okna dla ' + e.n);
      continue;
    }
    G.spots.push({
      x: e.p.sx,
      z: e.p.sz,
      r: 2.3,
      pri: -1.2,
      okno: e,
      label: () => (e.w8 ? `Ucisz okno: ${e.n}` : `Pod oknem: ${e.n}`),
      when: () => !G.p.indoor && dyzur(e),
      fn: () => rozmowa(e)
    });
  }
  const bud = [D('bank', 16, -10), [PL.targ.x - 12, PL.targ.z + 6], P(PL.bar, 14), D('dworzec', 14, 8)];
  bud.forEach((q, i) => {
    const p = sciana(...q, { gap: 5 });
    if (!p) return;
    const x = p.x + p.nx * 0.75,
      z = p.z + p.nz * 0.75,
      a = Math.atan2(p.nx, -p.nz),
      b = (K[i] = { x, z, gx: p.x + p.nx * 2.1, gz: p.z + p.nz * 2.1, i });
    W.prop(V, (g, c) => {
      const R = c('#7a2018'),
        G2 = c('#23303a');
      for (const u of [-0.42, 0.42]) for (const v of [-0.42, 0.42]) g.box(x + p.tx * u + p.nx * v, z + p.tz * u + p.nz * v, 0.08, 0.08, 0, 2.2, a, R, 7);
      g.box(x, z, 0.98, 0.98, 2.2, 2.42, a, R, 7);
      g.box(x, z, 0.95, 0.95, 0, 0.08, a, G2, 7);
      g.box(x - p.nx * 0.4, z - p.nz * 0.4, 0.84, 0.04, 0.08, 2.2, a, G2, 7);
      for (const u of [-0.42, 0.42]) g.box(x + p.tx * u, z + p.tz * u, 0.04, 0.8, 0.08, 0.85, a, R, 7);
      g.box(x - p.nx * 0.3, z - p.nz * 0.3, 0.34, 0.16, 1.1, 1.62, a, c('#0d0d0e'), 7);
      g.box(x - p.nx * 0.2 + p.tx * 0.06, z - p.nz * 0.2 + p.tz * 0.06, 0.07, 0.07, 1.2, 1.48, a, c('#8a8478'), 7);
    });
    W.sign(V, 'TELEFON', { door: { wx: x + p.nx * 0.4, wz: z + p.nz * 0.4, nx: p.nx, nz: p.nz } }, { neon: 0, y: 2.31, w: 0.92, c: '#ece4d2', bg: '#5a1512' });
    W.build.glow(b.gx, b.gz, 5, '255,214,150', 0.45);
    const k = W.idx(x, z);
    if (k >= 0) W.solid[k] = 2;
    G.spots.push({
      x: b.gx,
      z: b.gz,
      r: 1.7,
      pri: -1.4,
      icon: 'T',
      name: 'Budka telefoniczna',
      ic: '#d86a5a',
      label: () => (st().bud[i] === s().day ? 'Budka: słuchawki nie ma' : G.dzwoni === i ? 'Odbierz telefon' : 'Budka telefoniczna'),
      when: () => !wit.some(w => w.tel && w.g.b === i),
      fn: () => {
        if (st().bud[i] === s().day) return toast('Kartka: „Telefon w naprawie. Uwagi prosimy zgłaszać telefonicznie.”');
        if (G.budka)
          return G.budka(i, b, () => {
            wykrec();
          });
        wykrec();
        function wykrec() {
          st().bud[i] = s().day;
          xp('skr', 8);
          S.click();
          toast('Słuchawka w kieszeni. Do północy nikt stąd nie zadzwoni.');
          C.crime(1, b.gx, b.gz, 'budka');
        }
      }
    });
  });
  const piw = [P(PL.bar, 6), D('bank', 10, 24), [PL.targ.x + 4, PL.targ.z + 14], D('komenda', 30, 40), P(PL.pokoj, 8)];
  piw.forEach((q, i) => {
    const p = sciana(...q, { gap: 6 });
    if (!p) return;
    const x = p.x + p.nx * 0.55,
      z = p.z + p.nz * 0.55,
      a = Math.atan2(p.nx, -p.nz);
    PIW[i] = { x: p.sx, z: p.sz, i };
    W.prop(V, (g, c) => {
      g.box(x, z, 1.5, 1.1, 0, 0.22, a, c('#4a4742'), 7);
      for (const u of [-0.35, 0.35]) g.box(x + p.tx * u, z + p.tz * u, 0.66, 1, 0.22, 0.3, a, c('#3a2616'), 7);
      g.box(x, z, 0.3, 0.06, 0.3, 0.34, a, c('#6a675c'), 7);
      g.box(p.x + p.nx * 0.05, p.z + p.nz * 0.05, 1.6, 0.1, 0, 0.55, a, c('#4a4742'), 7);
    });
    G.spots.push({
      x: p.sx,
      z: p.sz,
      r: 2,
      pri: 2,
      get icon() {
        return niose || st().wiez.some(e => e.gdzie === 'piwnica' && e.i === i) ? 'P' : '';
      },
      name: 'Piwnica',
      ic: '#b9a27a',
      when: () => niose || st().wiez.some(e => e.gdzie === 'piwnica' && e.i === i),
      label: () => (niose ? `Zamknij w piwnicy: ${niose.name}` : 'Piwnica: ktoś stuka'),
      fn: () => (niose ? doPiwnicy(i) : piwnica(i))
    });
  });
  /* jeden ruchomy punkt: noszenie, bagażnik, wywózka */
  const dyn = { x: 0, z: 0, r: 2.6, pri: 1.5, car: 1, when: () => !!dyn.f, label: () => dyn.l, fn: () => dyn.f() };
  G.spots.push(dyn);
  const lad = () => {
    const p = G.p;
    dyn.f = null;
    if (p.indoor) return;
    dyn.x = p.x;
    dyn.z = p.z;
    if (p.car) {
      if (p.car.bag?.length && Math.hypot(p.x - 480, p.z - 60) > 620 && Math.abs(p.car.v) < 3) {
        dyn.l = 'Wysadź świadka za miastem';
        dyn.f = () => zaMiasto(p.car);
      }
      return;
    }
    if (niose) {
      const c = G.cars.find(c => c.owned && !c.dead && dist(c, p) < 3.4);
      dyn.l = c ? `Włóż do bagażnika: ${niose.name}` : `Odłóż: ${niose.name}`;
      dyn.f = c ? () => doAuta(c) : odloz;
      dyn.pri = c ? 3 : 0;
      return;
    }
    const w = wit.find(w => w.a?.down && dist(w.a, p) < 2.2);
    if (w) {
      dyn.pri = 1.5;
      dyn.l = `Zwiąż i zarzuć na plecy: ${w.a.name}`;
      dyn.f = () => zwiaz(w);
    }
  };
  /* skrytki i schadzka */
  const skr = id => {
    const o = () => st().sch[id];
    const q = {
      x: 0,
      z: 0,
      r: 2.2,
      icon: '!',
      ic: '#8fd06a',
      name: 'Skrytka z cynku',
      pri: 1,
      label: 'Zajrzyj do skrytki',
      when: () => {
        const c = o();
        if (!c || c.ok) return false;
        if (!q.x || c.x !== q.c) {
          q.c = c.x;
          [q.x, q.z] = W.nearFree(c.x, c.z);
        }
        return true;
      },
      fn: () => {
        const c = o();
        c.ok = 1;
        for (const k in c.L) give(k, c.L[k]);
        xp('skr', 10);
        S.good();
        toast(
          'W skrytce: ' +
            Object.keys(c.L)
              .map(k => ITEMS[k][0].toLowerCase())
              .join(', ')
        );
        C.save();
      }
    };
    G.spots.push(q);
  };
  ['paser', 'talon', 'sad'].forEach(skr);
  if (G.love) {
    const g = G.love[0];
    G.spots.push({
      x: g.x + 2,
      z: g.z + 2,
      r: 0,
      icon: '♥',
      ic: '#d86a8a',
      name: 'Spacery radnego, po 19',
      when: () => st().romans && !s().photos.includes('romans'),
      label: '',
      fn() {}
    });
  }
  hint = document.createElement('div');
  hint.id = 'okoHint';
  hint.style.cssText =
    'position:absolute;left:50%;bottom:26%;transform:translateX(-50%);background:#5a120cee;color:#ffe9dc;padding:5px 12px;display:none;white-space:nowrap;max-width:94vw;overflow:hidden;text-overflow:ellipsis';
  $('#hud').append(hint);
  const old = G.each;
  let T = 0,
    sl = 0;
  G.each = dt => {
    old?.(dt);
    const p = G.p;
    T -= dt;
    sl -= dt;
    for (const w of [...wit]) {
      if (G.noCops) {
        zdejmij(w);
        continue;
      }
      if (w.e) {
        if (!dyzur(w.e)) {
          zdejmij(w);
          continue;
        }
        w.t += dt;
        if (w.t >= w.T) zglos(w);
        continue;
      }
      if (w.a.dead) {
        zdejmij(w);
        continue;
      }
      if (w.a.down) {
        w.a.fn = null;
        w.a.downT = 1e9;
        if (w.spi === undefined) {
          w.spi = 45;
          toast('Świadek ogłuszony. Zwiąż go, zanim wstanie.', 6000);
        }
        w.spi -= dt;
        if (w.spi < 0) {
          w.spi = undefined;
          w.a.down = 0;
          w.a.hp = w.hp = 25;
          w.a.path = [];
          w.a.fn = () => zatrzymaj(w);
          w.d0 = Math.max(8, dist(w.a, w.g));
          w.t = 0;
          w.tel = 0;
          toast(`${w.a.name} wstał. Pamięta mniej, ale głośniej.`);
        }
      }
    }
    if (niose) {
      const a = niose;
      if (p.car) doAuta(p.car);
      else if (p.indoor || p.hp <= 0 || a.dead) odloz();
      else {
        a.yaw = p.yaw + Math.PI / 2;
        a.x = p.x + Math.sin(a.yaw) * 0.9;
        a.z = p.z + Math.cos(a.yaw) * 0.9;
        a.y = 1.32;
        bron -= dt;
        if (bron < 0) {
          bron = 3;
          if (G.stars < 2 && !wit.some(w => !w.spi) && !G.noCops) {
            const mo = G.actors.some(q => q.kind === 'mo' && !q.down && q.sees(p, 40));
            if (mo || L.some(e => e.p && !spokoj(e) && oknoWidzi(e, p.x, p.z)) || G.actors.some(q => q.kind === 'ped' && !q.down && !q.cicho && q.sees(p, 16)))
              C.crime(2, p.x, p.z, 'porwanie');
          }
        }
      }
    }
    lad();
    let m = null,
      md = 60;
    for (const e of L)
      if (e.p) {
        const d = dist(e.p, p),
          on = !p.indoor && d < 60 && dyzur(e);
        if (on && !e.g) zbuduj(e);
        if (e.g) e.g.visible = on;
        if (!on) {
          e.widzi = 0;
          continue;
        }
        if (d < md) {
          md = d;
          m = e;
        }
        if (d < 34) ozyw(e, dt);
      }
    const n = 1 - W.U.uDay.value;
    glowM.color.setScalar(0.34 + n * 0.85);
    if (warm && !p.indoor) {
      if (m && md < 45) {
        warm.position.set(m.p.x + m.p.nx * 0.75 + m.p.tx * 0.5, m.p.y0 + 1.25, m.p.z + m.p.nz * 0.75 + m.p.tz * 0.5);
        warm.intensity = 1.2 + n * 3.4;
      } else warm.intensity = 0;
    }
    if (T <= 0) wolno(p);
    znaki(p);
    if (sl <= 0) {
      sl = 1;
      const o = st(),
        t = abs();
      for (const e of [...o.wiez]) if (t > e.do) uwolnij(e);
      if (o.lap > t) for (const a of G.actors) if (a.kind === 'mo') a.known = 1;
      if (o.warta) {
        const z = (G.hold ? G.time : s().t) % 120 < 15;
        if (z !== !!G.zmiana) {
          G.zmiana = z;
          if (z && G.actors.some(a => a.kind === 'guard' && dist(a, p) < 70)) toast('Zmiana warty. Strażnicy patrzą teraz głównie na siebie.');
        }
        for (const a of G.actors)
          if (a.kind === 'guard') {
            a.r0 ??= a.range;
            a.range = z ? a.r0 * 0.5 : a.r0;
          }
      }
      const lk = L.find(e => e.fav[0] === 'kot');
      if (lk?.p && !kot && rec(lk).fav && !rec(lk).kot && !p.indoor) kotek(lk);
    }
    if (!p.indoor) pamietliwi(dt);
  };
  const v = [];
  function wolno(p) {
    // 4 razy na sekundę: kto widzi, ostrzeżenie, kropki
    T = 0.25;
    v.length = 0;
    const c = (G.oczy = []);
    if (p.indoor) {
      hint.style.display = 'none';
      return;
    }
    const j = jasno(p.x, p.z),
      top = C.candidates()[0]?.label || '',
      zle = ZLE.test(top) || niose || G.zone?.(p);
    let kto = null,
      ped = null;
    for (const e of L)
      if (e.p) {
        const on = dyzur(e),
          d = dist(e.p, p);
        e.widzi = d < 60 && oknoWidzi(e, p.x, p.z, j);
        const wr = st().kap && e.typ === 2;
        if (on || rec(e).met)
          c.push({
            x: e.p.x,
            z: e.p.z,
            c: e.w8 ? '#ff3b2f' : e.widzi ? '#ffd24a' : wr ? '#c0503c' : on ? '#c9b88a' : '#5a5448',
            r: e.w8 ? 9 : 5,
            n: rec(e).met || wr ? e.n : '',
            far: d > 70,
            met: rec(e).met || wr
          });
        if (e.widzi) {
          if (d < 45) v.push(e);
          if (!spokoj(e)) kto ||= e;
        }
      }
    if (zle)
      for (const a of G.actors)
        if ((a.kind === 'ped' || a.kind === 'mo') && !a.down && !a.cicho && !a.wit && dist(a, p) > 1.4 && a.sees(p, 6 + 20 * j, 1.3)) {
          v.push(a);
          ped ||= a;
        }
    for (const w of wit) if (w.a) c.push({ x: w.a.x, z: w.a.z, c: w.a.down ? '#8a8478' : '#ff3b2f', r: 8 });
    const t =
      zle && !G.noCops
        ? kto
          ? `Uwaga, ktoś patrzy z okna: ${kto.n}`
          : ped
            ? ped.kind === 'mo'
              ? 'Uwaga, patrzy milicjant'
              : `Uwaga, patrzy świadek: ${ped.name}`
            : ''
        : '';
    hint.textContent = t;
    hint.style.display = t ? 'block' : 'none';
  }
  const poz = new THREE.Vector3();
  function znaki(p) {
    let i = 0;
    const daj = (x, y, z, typ, q) => {
      if (i > 7) return;
      const o = znak(i++);
      maluj(o, typ, q);
      poz.set(x, y, z);
      const d = poz.distanceTo(C.cam.position),
        k = clamp(d * 0.045, 0.3, 2.4);
      o.m.position.copy(poz);
      o.m.scale.set(k, k * 1.25, 1);
      o.m.visible = true;
    };
    if (!p.indoor) {
      for (const w of wit)
        if (w.e) daj(w.e.p.x + w.e.p.nx * 0.5, w.e.p.y0 + 1.5, w.e.p.z + w.e.p.nz * 0.5, 'tel', postep(w));
        else if (!w.a.down && dist(w.a, p) < 150) daj(w.a.x, 2.25, w.a.z, 'tel', postep(w));
      for (const e of v)
        if (e.p ? !e.w8 : !e.wit && !e.dead) e.p ? daj(e.p.x + e.p.nx * 0.5, e.p.y0 + 1.5, e.p.z + e.p.nz * 0.5, 'oko', 0) : daj(e.x, 2.2, e.z, 'oko', 0);
    }
    for (; i < ZN.length; i++) if (ZN[i]) ZN[i].m.visible = false;
  }
}
