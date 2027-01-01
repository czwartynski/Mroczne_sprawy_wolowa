// Fabuła: 16 rozdziałów i cztery po napadzie (epilog.js). Każdy to { t: tytuł, run(f) }. Rzucone 'fail' = powtórka rozdziału.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { ui, toast, ask, say, modal, picklock, lightsOut, safe, pump, radio, switchboard, darkroom } from './ui.js';
import { dig } from './podkop.js';
import { S } from './audio.js';
import { przyjazd, bank, podejscie, komenda } from './sceny.js';
import { SPOS, skok, slady } from './skok.js';
import { EP, dalej } from './epilog.js';
import { PL, npc, social, judge, photoT, PHN, votes, HALINA, CL, roadNear, rep } from './city.js';
const { G, Car, guard, lvl, xp, cash, give, has, dist, rnd } = C,
  s = () => C.s;
/* ---------- obsada ---------- */
export const O = {
  benek: { coat: '#4a3a28', hat: 'kaszkiet', hatC: '#2e2a24', long: 0, must: 1, fat: 1.1 },
  lampa: { coat: '#5c5648', hat: 'none', hair: '#6a6258', long: 1, fat: 0.94 },
  lewar: { coat: '#33302a', hat: 'kaszkiet', hatC: '#1c1a18', long: 0, fat: 1.22 },
  stach: { coat: '#6a675c', pants: '#6a675c', hat: 'none', hair: '#1a1410', long: 0 },
  teofil: { coat: '#2c3038', hat: 'fedora', hatC: '#22252c', fat: 0.92, must: 1, scarf: '#3a4a60' },
  kapitan: { coat: '#1f2226', hat: 'fedora', hatC: '#15171a', scarf: '#2a2a2a', fat: 1.05 },
  halina: HALINA,
  zbir: { coat: '#231d1d', hat: 'kaszkiet', fat: 1.2, long: 0 },
  tajniak: { coat: '#4a4438', hat: 'fedora', hatC: '#3a352b' },
  sok: { coat: '#1f2a3a', pants: '#1f2a3a', hat: 'mo', long: 1 }
};
const me = 'Wrona',
  B = {};
let X = {};
const night = (h = 23, hold = 1) => {
  if ((s().t / 60 > 5 && s().t / 60 < 20.5) || h !== 23) s().t = h * 60;
  G.hold = !!hold;
};
const at = (d, a = 0, b = 0) => {
  const [x, z] = W.nearFree(d.x + a, d.z + b);
  return { x, z };
};
const cast = (f, k, d, name, o = {}) => {
  const a = npc(O[k], d.x, d.z, name, o);
  f.clean.push(() => a.kill());
  return a;
};
const mine = (f, type, d) => {
  const [x, y] = roadNear(d.x, d.z);
  if (G.p.car) return G.p.car;
  const c = new Car(type, x[0], x[1], y, { keep: 1, owned: 1, parked: 1 });
  f.clean.push(() => {
    c.keep = 0;
  });
  return c;
};
const guards = (f, L, o) =>
  L.map(w => {
    const [x, z] = W.nearFree(w[0][0], w[0][1]);
    const g = guard(
      x,
      z,
      w.map(q => W.nearFree(q[0], q[1])),
      o
    );
    f.clean.push(() => g.kill());
    return g;
  });
const zone = (f, fn) => {
  G.zone = fn;
  f.clean.push(() => {
    G.zone = null;
    G.onAlarm = null;
  });
};
const front = (b, k = 1) => {
  const d = b.door;
  return { p: [d.wx, d.wz], n: [d.nx, d.nz], r: Math.atan2(d.nx, d.nz) };
};
/* kadr przed budynkiem: e, l w układzie [w bok, wysokość, od ściany] */
export const sc = (b, e, l, a = [], c = [], x = {}) => {
  const F = front(b),
    T = q => [F.n[1] * q[0] + F.n[0] * q[2], q[1], -F.n[0] * q[0] + F.n[1] * q[2]];
  return {
    p: F.p,
    e: T(e),
    l: T(l),
    a: a.map(q => {
      const v = T([q.at[0], 0, q.at[1]]);
      return { ...q, x: v[0], z: v[2], r: F.r + (q.r || 0) };
    }),
    c: c.map(q => {
      const v = T([q.at[0], 0, q.at[1]]);
      return { ...q, x: v[0], z: v[2], r: F.r + (q.r || 0) };
    }),
    ...x
  };
};
const hero = (x, z, r, pose = { smoke: 1 }, v = 0) => ({ o: C.LOOKS.plaszcz, at: [x, z], r, pose, v });
const rich = (n, k) => {
  if (s().money < n) cash(n - s().money, k || 'zaliczka od Lampy');
};

/* ---------- wnętrza ---------- */
const VX = 1400;
let vault = {};
export function setupStory() {
  const V = C.scene; // piwnica i skarbiec: rooms.js (VX, VX+26)
  // elementy banku do sfotografowania
  const b = W.places.bank,
    E = [];
  for (let i = 0; i < b.P.length; i += 2) {
    const n = b.P.length,
      ax = b.P[i],
      az = b.P[i + 1],
      bx = b.P[(i + 2) % n],
      bz = b.P[(i + 3) % n],
      L = Math.hypot(bx - ax, bz - az),
      nx = (bz - az) / L,
      nz = (ax - bx) / L;
    for (const t of [0.25, 0.75]) {
      const x = ax + (bx - ax) * t,
        z = az + (bz - az) * t;
      if (L > 5 && W.free(x + nx * 3, z + nz * 3, 0.5)) E.push({ x, z, nx: nx * 1.6, nz: nz * 1.6, d: Math.hypot(x - b.door.wx, z - b.door.wz) });
    }
  }
  E.sort((p, q) => q.d - p.d);
  const kr = E[0],
    al = E.find(q => Math.hypot(q.x - kr.x, q.z - kr.z) > 7) || E.at(-1);
  B.kr = kr;
  B.al = al;
  const bx = (q, w, h0, h1, d, col) =>
    W.prop(V, (g, c) => g.box(q.x + q.nx * 0.06, q.z + q.nz * 0.06, w, d, h0, h1, Math.atan2(q.nz, q.nx) + Math.PI / 2, c(col), 7));
  bx(kr, 1.5, 0.05, 0.75, 0.1, '#050506');
  for (let i = -2; i < 3; i++) {
    const l = Math.hypot(kr.nx, kr.nz);
    W.prop(V, (g, c) =>
      g.box(kr.x + kr.nx * 0.12 - (kr.nz / l) * i * 0.3, kr.z + kr.nz * 0.12 + (kr.nx / l) * i * 0.3, 0.05, 0.05, 0.05, 0.78, 0, c('#8a8a84'), 7)
    );
  }
  bx(al, 0.7, 2.1, 3, 0.35, '#8a1c14');
  W.build.glow(al.x + al.nx * 0.6, al.z + al.nz * 0.6, 5, '255,60,40', 0.35);
  W.build.glow(kr.x + kr.nx, kr.z + kr.nz, 5, '255,190,120', 0.3);
  photoT.push(
    { id: 'kraty', x: kr.x, z: kr.z, y: 0.5, nx: kr.nx, nz: kr.nz, r: 17 },
    { id: 'alarm', x: al.x, z: al.z, y: 2.5, nx: al.nx, nz: al.nz, r: 17 },
    { id: 'drzwi', x: b.door.wx, z: b.door.wz, nx: b.door.nx * 1.6, nz: b.door.nz * 1.6, y: 1.5, r: 24 }
  );
  // więzienie: furtka w murze i cela w narożu krzyża
  const br = [-755, -437];
  B.br = { x: br[0], z: br[1] };
  B.out = W.nearFree(-760, -437, 0.5);
  let c = null;
  for (const q of [
    [-712, -420],
    [-705, -424],
    [-720, -414],
    [-700, -430]
  ]) {
    const p = W.nearFree(...q, 0.5),
      P = W.gridPath(-750, -437, ...p),
      l = P.at(-1);
    if (l && Math.hypot(l[0] - p[0], l[1] - p[1]) < 2) {
      c = p;
      break;
    }
  }
  B.cell = { x: (c || [-745, -437])[0], z: (c || [-745, -437])[1] };
  W.prop(V, (g, c) => {
    g.box(-755.1, -437, 1, 1.5, 0, 2.3, 0.13, c('#2a2018'), 7);
    g.box(B.cell.x, B.cell.z, 1.2, 0.3, 0, 0.02, 0, c('#777'), 7);
  });
  W.build.glow(B.cell.x, B.cell.z, 6, '255,190,120', 0.5);
  B.shed = at({ x: -668, z: -262 });
  B.yard = at(W.places.wieza?.cx < 0 ? { x: W.places.wieza.cx, z: W.places.wieza.cz } : { x: -555, z: 309 }, 7, 4);
  B.kur = at({ x: 1010, z: 210 });
  W.prop(V, (g, c) => {
    const k = B.kur;
    g.box(k.x + 4, k.z, 5, 4, 0, 2.2, 0.2, c('#4a3b28'), 7);
    g.cone(k.x + 4, k.z, 3.9, 2.2, 3.6, 4, c('#2e2a26'), 0.98);
  });
  for (const o of [
    [2, 0],
    [4, 1],
    [6, 0],
    [4, -1]
  ])
    W.solid[W.idx(B.kur.x + o[0], B.kur.z + o[1])] = 3;
  B.jack = W.prop(V, (g, c) => {
    const y = B.yard;
    g.box(y.x, y.z, 0.7, 0.5, 0, 0.35, 0.4, c('#7a1c14'), 7);
    g.cone(y.x, y.z, 0.16, 0.35, 0.95, 8, c('#9a958a'), 0, 0.14, 7);
  });
  B.jack.visible = false;
}
const lines = async (a, L) => {
  for (const [w, t] of L) await ask(w === 1 ? me : a.name, t, ['Dalej'], w === 1 ? null : a);
};

/* ---------- rozdziały ---------- */
export const MS = [
  {
    t: 'Ostatni pociąg',
    async run(f) {
      night(22);
      s().t = 22 * 60 + 10;
      const D = W.places.dworzec,
        d = D.door;
      s().fl.started = 1;
      C.tele(d.x + d.nx * 2, d.z + d.nz * 2, Math.atan2(d.nx, d.nz));
      const film = await przyjazd();
      if (film) C.tele(d.x + d.nx * 2, d.z + d.nz * 2, Math.atan2(d.nx, d.nz));
      const kadry = [
        {
          s: sc(D, [7, 1.7, 9], [0, 2.4, 0], [hero(1, 3.4, 0.5, {}, 1.4)]),
          cap: 'Wołów, sierpień 1962. Ostatni pociąg wyrzucił mnie na peron jak niedopałek.'
        },
        { s: sc(D, [1.5, 1.7, 6], [0.9, 1.55, 3.4], [hero(1, 3.4, 0.3)]), cap: 'Pięć lat za cudze winy. Kieszenie puste, w płucach deszcz.' },
        {
          s: sc(
            D,
            [-3, 1.4, 8],
            [2, 1.2, 4],
            [hero(1, 3.4, -1), { o: O.benek, at: [3.2, 4.6], r: -2, pose: { talk: 1 } }],
            [{ t: 'taxi', at: [6, 6], r: 1.4 }]
          ),
          say: 'Wrona? Mów mi, że to duch.'
        }
      ];
      await C.comic(film ? kadry.slice(2) : kadry);
      const q = at(d, d.nx * 9, d.nz * 9),
        b = cast(f, 'benek', q, 'Benek'),
        c = mine(f, 'taxi', q);
      await f.spot('Podejdź do Benka przy taksówce. Kliknij go albo użyj WASD.', b, 'Pogadaj z Benkiem', 3);
      await lines(b, [
        [0, 'Zenek Wrona. Pięć lat i ani jednego listu.'],
        [1, 'Pisanie szło mi gorzej niż siedzenie.'],
        [0, 'Lampa na ciebie czeka. Ma warsztat z telewizorami i pomysł, od którego bolą mnie zęby.'],
        [0, 'Siadaj za kółko. Mnie po zmierzchu literki na tablicach się rozłażą.']
      ]);
      b.ghost = 1;
      f.prowadz(b, 'Benka');
      f.goal('Wsiądź do taksówki (E)', c);
      await f.until(() => G.p.car);
      toast('W S gaz i hamulec, A D skręt. Myszą: przytrzymaj kierunek.', 6000);
      await f.go('Zawieź Benka do warsztatu Lampy', PL.lampa.door, 13, { car: 1 });
      await f.go('Wysiądź i podejdź do drzwi', PL.lampa.door, 2.6, { foot: 1 });
      const l = { o: O.lampa, name: 'Lampa' };
      await lines(l, [
        [0, 'Wchodź, nie kap na odbiorniki. Każdy ma czyjeś nazwisko, a każde nazwisko ma dług.'],
        [0, 'Na placu Sobieskiego stoi bank. Przed wypłatami leży tam dwanaście i pół miliona.'],
        [1, 'A po wypłatach?'],
        [0, 'A po nas już nic.']
      ]);
      s().crew.benek = 0;
      s().crew.lampa = 0;
      cash(150, 'na start');
      toast('Do ekipy dołączają Benek i Lampa');
    }
  },
  {
    t: 'Stare rachunki',
    async run(f) {
      night();
      const h = { o: O.halina, name: 'Halina' };
      await f.spot('Halina śpiewa w barze Pod Bykiem. Odwiedź ją.', PL.bar.door, 'Wejdź do baru', 2.6);
      await lines(h, [
        [0, 'Myślałam, że trafisz tu prędzej. Albo wcale.'],
        [1, 'Potrzebuję pokoju. I kogoś, kto nie zadaje pytań.'],
        [0, 'Pokój mam. Pytania też. A przed drzwiami masz dwóch panów od starego długu.']
      ]);
      const d = PL.bar.door,
        z = [0, 1].map(i => {
          const a = cast(f, 'zbir', at(d, 5 + i * 1.4, 4), 'Zbir', { safe: 0, friend: 0, still: 0 });
          a.kind = 'gang';
          a.hp = 48;
          a.hostile = 1;
          return a;
        });
      G.noCops = 1;
      f.clean.push(() => (G.noCops = 0));
      f.goal('Bójka! F albo klik: cios, Q: garda. Możesz też uciec bieganiem.', z);
      await f.until(() => {
        f.mk = z.filter(a => !a.down);
        return !f.mk.length || dist(G.p, z[0]) > 85;
      });
      xp('walka', 30);
      await f.go('Obejrzyj pokój u Haliny', PL.pokoj.door, 2.8, { foot: 1 });
      await lines(h, [[0, 'Tu śpisz, tu się przebierasz. Krawiec szyje mundury, jeśli wiesz, po co komu mundur.']]);
      s().fl.home = 1;
    }
  },
  {
    t: 'Oko',
    async run(f) {
      const l = { o: O.lampa, name: 'Lampa' };
      await f.spot('Wróć do Lampy po sprzęt', PL.lampa.door, 'Warsztat Lampy', 2.6);
      await lines(l, [
        [0, 'Masz tu Druha i dwanaście klatek. Bank ma piwnicę, alarm i frontowe drzwi. Chcę zobaczyć wszystko.'],
        [0, 'Zdjęcie patrolu też. Milicjant chodzi wokół jak wskazówka zegara.']
      ]);
      await bank();
      if (!has('aparat')) give('aparat');
      s().film = Math.max(12, s().film);
      const b = W.places.bank,
        w = [];
      for (let i = 0; i < 8; i++) w.push(W.nearFree(b.cx + Math.cos(i * 0.785) * 24, b.cz + Math.sin(i * 0.785) * 22));
      const [m] = guards(f, [w], { o: C.MO, name: 'Patrol MO' });
      m.range = 0;
      const T = { id: 'patrol', a: m, y: 1.3, r: 22 };
      photoT.push(T);
      f.clean.push(() => photoT.splice(photoT.indexOf(T), 1));
      const N = ['kraty', 'alarm', 'drzwi', 'patrol'];
      f.goal('', []);
      await f.until(() => {
        const L = N.filter(k => !s().photos.includes(k));
        f.obj = `Aparat (C), cztery zdjęcia banku. Brakuje: ${L.map(k => PHN[k].toLowerCase()).join(', ')}`;
        f.mk = L.map(k => (k === 'patrol' ? m : k === 'kraty' ? B.kr : k === 'alarm' ? B.al : b.door));
        return !L.length;
      });
      await f.spot('Zanieś film do ciemni u Lampy', PL.lampa.door, 'Ciemnia', 2.6);
      while (!(await darkroom())) {
        if (await ask('Lampa', 'Prześwietlone. Albo czarne jak sumienie sędziego. Mamy jeszcze jedną odbitkę.', ['Jeszcze raz', 'Sam to zrób'], l)) break;
      }
      xp('foto', 20);
      await lines(l, [
        [0, 'Kraty stare, śruby nowe. Alarm idzie kablem przez pocztę. A strop nad piwnicą ma łatę.'],
        [1, 'Skąd wiesz, że łata jest pod skarbcem?'],
        [0, 'Nie wiem. Wie skarbnik. Teofil. Co wieczór wychodzi z banku i idzie grzeszyć albo się spowiadać.']
      ]);
    }
  },
  {
    t: 'Cień skarbnika',
    async run(f) {
      night(21);
      G.hold = 1;
      const b = W.places.bank.door;
      await f.go('Czekaj pod bankiem na Teofila', b, 26);
      const t = cast(f, 'teofil', at(b), 'Teofil', { still: 0, ghost: 1 }),
        g = W.places.wawrzyniec.door;
      t.path = W.gridPath(t.x, t.z, g.x, g.z);
      let sus = 0,
        lost = 0,
        pz = 0;
      t.script = (a, dt) => {
        if (pz > 0) {
          pz -= dt;
          a.v = 0;
          a.yaw += dt * 2.2;
        } else {
          a.follow(2.1, dt);
          if (Math.random() < dt * 0.09) pz = 2.2;
        }
        const d = dist(a, G.p);
        sus += (a.sees(G.p, 30, 0.9) * (G.p.vis > 0.3 ? 1 : 0.35) * (G.p.cr ? 0.6 : 1) + (d < 6 ? 0.8 : 0)) * dt * 0.55 - dt * 0.07;
        sus = Math.max(0, sus);
        lost = d > 48 ? lost + dt : 0;
      };
      toast('Trzymaj się z tyłu i w cieniu. Czasem się obraca.', 6000);
      f.goal('', t);
      await f.until(() => {
        f.obj = `Śledź Teofila. Czujność: ${Math.min(100, (sus * 100) | 0)}%${lost > 1 ? '. Tracisz go!' : ''}`;
        if (sus > 1) {
          f.why = 'Teofil zorientował się, że ktoś za nim idzie';
          throw 'fail';
        }
        if (lost > 7) {
          f.why = 'Zgubiłeś Teofila';
          throw 'fail';
        }
        return dist(t, g) < 3 || !t.path.length;
      });
      xp('skr', 40);
      await C.comic([
        {
          s: sc(W.places.wawrzyniec, [6, 1.5, 9], [0, 4, 0], [{ o: O.teofil, at: [0, 2.4], r: 3.1 }]),
          cap: 'Świętego Wawrzyńca. Skarbnik wchodził tam jak do sejfu: z oporem i po cichu.'
        },
        {
          s: sc(W.places.wawrzyniec, [-3, 1.6, 6], [2, 1.4, 5], [{ o: O.tajniak, at: [3, 5], r: -1, pose: { smoke: 1 } }, hero(-1, 4.2, 2)]),
          cap: 'Nie tylko ja za nim chodziłem. Dwa płaszcze, jeden krój, ta sama pralnia.'
        }
      ]);
    }
  },
  {
    t: 'Spowiedź',
    async run(f) {
      night(23);
      const k = W.places.wawrzyniec,
        d = k.door;
      let best = null,
        v = 9;
      for (let i = 0; i < 160; i++) {
        const a = rnd(6.28),
          r = rnd(12, 32),
          x = d.x + Math.cos(a) * r,
          z = d.z + Math.sin(a) * r;
        if (!W.free(x, z, 0.8)) continue;
        const l = W.lightAt(x, z) + r * 0.004,
          P = W.gridPath(d.x, d.z, x, z).at(-1);
        if (l < v && P && Math.hypot(P[0] - x, P[1] - z) < 2) {
          v = l;
          best = { x, z };
        }
      }
      const t = cast(f, 'teofil', best || at(d, 14), 'Teofil');
      if (dist(G.p, t) < 40) {
        const [x, z] = W.nearFree(d.x + d.nx * 48, d.z + d.nz * 48);
        C.tele(x, z);
      }
      const w = a => [0, 1, 2, 3].map(i => [t.x + Math.cos(a + i * 1.57) * 13, t.z + Math.sin(a + i * 1.57) * 13]);
      guards(f, [w(0), w(3.1).reverse()], { o: O.tajniak, name: 'Tajniak', range: 17, price: 180, dis: ['garnitur'] });
      zone(f, p => dist(p, t) < 38 && !p.car);
      toast('Ctrl: skradanie. Butelką (G) odwrócisz uwagę.', 6000);
      await f.spot('Dotrzyj do Teofila tak, żeby tajniacy cię nie widzieli', t, 'Szepnij do Teofila', 2.4);
      G.zone = null;
      await lines(t, [
        [0, 'Niech pan zgasi papierosa. Oni liczą światełka.'],
        [1, 'Ósme dziecko w drodze, panie Teofilu. A pensja wciąż jedna.'],
        [0, 'Skąd pan… Nie. Nie chcę wiedzieć.']
      ]);
      const r = await social(t, 'Czego pan ode mnie chce?', { price: 200, bluff: 'Podaj się za kontrolera z centrali NBP', look: ['garnitur'] });
      if (r === 'betrayed' || !r) {
        await lines(t, [
          [0, 'Powiem jedno i znikam. Szyfr to trzy liczby: rok, w którym siedzimy, numer naszego domu i godzina, o której przychodzi sprzątaczka.']
        ]);
      } else {
        s().fl.zmiana = 1;
        s().fl.code3 = 1;
        await lines(t, [
          [0, 'Szyfr to trzy liczby. Rok, w którym siedzimy. Numer domu, pod którym stoi bank. I godzina, o której przychodzi sprzątaczka, czwarta rano.'],
          [0, 'Dozorca zasypia koło pierwszej. Zawsze przy stoliku, zawsze plecami do schodów.'],
          [1, 'Nigdy pana nie spotkałem.'],
          [0, 'Szkoda. Może miałbym wtedy lepsze życie.']
        ]);
        toast('Wiesz, kiedy dozorca śpi');
      }
      s().fl.riddle = 1;
    }
  },
  {
    t: 'Dziesięć ton',
    async run(f) {
      night();
      const m = W.places.mlyn.door,
        a = cast(f, 'lewar', at(m, 2, 2), 'Lewar');
      await f.spot('Znajdź ślusarza przy starym młynie', a, 'Pogadaj ze ślusarzem', 3);
      await lines(a, [
        [0, 'Strop na trzydzieści centymetrów? Młotem to do Gwiazdki.'],
        [0, 'Ale kolejowy lewar, dziesięć ton, i dwie stalowe rury. Wciskasz od dołu i beton sam prosi o litość.'],
        [1, 'Gdzie stoi taki lewar?'],
        [0, 'Pod wieżą ciśnień, przy torach. Pilnuje go dwóch sokistów i jeden zły humor.']
      ]);
      if (!has('lewar') && !has('przebijak')) {
        B.jack.visible = true;
        f.clean.push(() => (B.jack.visible = false));
        const y = B.yard,
          w = (o, r) => [0, 1, 2, 3].map(i => [y.x + Math.cos(o + i * 1.57) * r, y.z + Math.sin(o + i * 1.57) * r]);
        guards(f, [w(0, 9), w(2.4, 15).reverse()], { o: O.sok, name: 'Sokista', range: 19, price: 90, dis: ['kolejarz'] });
        zone(f, p => (dist(p, y) < 27 && s().look !== 'kolejarz') || dist(p, y) < 3);
        await f.spot('Zabierz lewar spod wieży ciśnień: po cichu, za łapówkę albo w mundurze kolejarza', y, 'Weź lewar');
        give('lewar');
        xp('skr', 25);
        B.jack.visible = false;
        G.p.carry = 1;
        f.clean.push(() => (G.p.carry = 0));
        await f.go('Wynieś lewar poza teren kolei', at(y, 34, 34), 9);
        G.p.carry = 0;
      }
      G.zone = null;
      if (!has('przebijak')) {
        rich(45);
        f.goal('Kup stalowe rury i połącz je z lewarem w ekwipunku (I)', has('rury') ? [] : PL.zelazny.door);
        await f.until(() => {
          if (has('rury')) {
            f.mk = [];
            f.obj = 'Otwórz ekwipunek (I) i połącz lewar z rurami';
          }
          return has('przebijak');
        });
      }
      await f.spot('Pokaż przebijak Lewarowi', a, 'Pokaż przebijak', 3);
      await lines(a, [[0, 'Piękny. Brzydki jak noc, ale piękny. Wchodzę.']]);
      s().crew.lewar = 0;
      toast('Do ekipy dołącza Lewar');
    }
  },
  {
    t: 'Fala 62',
    async run(f) {
      const l = { o: O.lampa, name: 'Lampa' };
      await f.spot('Lampa ma pomysł na milicyjne radio', PL.lampa.door, 'Warsztat Lampy', 2.6);
      await lines(l, [
        [0, 'Milicja gada przez radio, a radio gada z każdym, kto umie słuchać.'],
        [0, 'Przynieś lampy i kable. Resztę zrobią twoje palce.']
      ]);
      rich(60);
      f.goal('Kup lampy i kable w Artykułach żelaznych, potem połącz je w ekwipunku (I)', PL.zelazny.door);
      await f.until(() => has('podsluch'));
      const T = W.places.tower,
        h = at({ x: W.places.ratusz.door.x, z: W.places.ratusz.door.z }, 6, 6);
      await f.spot('Najlepszy odbiór jest pod wieżą ratusza. Ustaw tam podsłuch.', h, 'Nastaw podsłuch', 2.8);
      if (!(await radio())) {
        f.why = 'Złapałeś tylko Radio Luksemburg';
        throw 'fail';
      }
      G.reveal = G.time + 420;
      xp('wlam', 25);
      const k = { o: C.MO, name: 'Głos z radia' };
      await lines(k, [
        [0, 'Tu Kasztan. Od jutra kapitan Zaręba z Wrocławia przejmuje sprawę skarbnika. Obserwować bank.'],
        [0, 'Taksówka obywatela Benka znów wozi naszych. Radiowóz w naprawie.']
      ]);
      await lines({ o: O.benek, name: 'Benek' }, [[0, 'Wożę ich po całym mieście, a oni gadają. Człowiek się nasłucha. Za darmo!']]);
      s().fl.radio = 1;
      s().crew.benek += 40;
      s().crew.lampa += 40;
    }
  },
  {
    t: 'Panienka z centrali',
    async run(f) {
      const p = PL.poczta.door;
      if (s().look !== 'kombinezon') {
        if (!s().fl.l_kombinezon) {
          rich(120);
          await (f.goal('Kup kombinezon montera u krawca i załóż go w ekwipunku (I)', PL.krawiec.door), f.until(() => s().fl.l_kombinezon));
        }
        f.goal('Załóż kombinezon montera w ekwipunku (I)', []);
        await f.until(() => s().look === 'kombinezon');
      }
      await f.spot('Wejdź na pocztę jako monter z telefonów', p, 'Wejdź do centrali', 2.6);
      const a = { o: { woman: 1, coat: '#3c4a48', hat: 'none', hair: '#5a3a1c' }, name: 'Telefonistka Irena', honest: true };
      await lines(a, [[0, 'Pan do kogo? O tej porze to tylko kable szumią.']]);
      const r = await social(a, 'Nikt nie zgłaszał awarii.', {
        dc: 0.05,
        look: ['kombinezon'],
        bluff: 'Awaria linii alarmowej, plac Sobieskiego 6',
        price: 100
      });
      if (r === 'betrayed') {
        C.setStars(2);
        f.why = 'Irena podniosła słuchawkę szybciej niż ty kapelusz';
        throw 'fail';
      }
      if (!r) {
        f.why = 'Wycofałeś się';
        throw 'fail';
      }
      await lines(a, [[0, 'To niech pan robi, tylko szybko. Linia banku mruga w trójkącie z komendą.']]);
      if (!(await switchboard(4 + (lvl('wlam') < 2 ? 0 : 1)))) {
        f.why = 'Zła linia. Dodzwoniłeś się do komendanta';
        throw 'fail';
      }
      s().fl.centrala = 1;
      xp('wlam', 35);
      toast('W noc skoku linia alarmu będzie głucha');
      await C.comic([
        {
          s: sc(PL.poczta, [4, 1.6, 6], [0, 1.6, 1], [{ o: C.LOOKS.kombinezon, at: [0.6, 2], r: 0.5, v: 1.3 }]),
          cap: 'Kłamstwo jest jak kabel. Działa, dopóki nikt nie pociągnie za drugi koniec.'
        }
      ]);
    }
  },
  {
    t: 'Odbicie',
    async run(f) {
      const l = { o: O.lewar, name: 'Lewar' };
      await f.spot('Ekipa czeka u Lampy', PL.lampa.door, 'Narada', 2.6);
      await lines(l, [[0, 'Brakuje nam Stacha. Rymarz, silny jak koń, zwinny jak pasek. Siedzi. W naszym więzieniu.']]);
      const w = await ask(
        'Lampa',
        'Są trzy drogi do Stacha. Każda zła na swój sposób.',
        [
          { t: 'Nocą przez furtkę w murze', s: 'wytrych, bezpieczniki, skradanie' },
          { t: 'Podkop z szopy za murem', s: 'saperka, trzy etapy kopania' },
          { t: 'Lewe zwolnienie od sędziego', s: 'karty, koperta albo groźba' }
        ],
        { o: O.lampa }
      );
      const J = B.cell,
        st = npc(O.stach, J.x, J.z, 'Stach', { ghost: 1 });
      f.clean.push(() => st.kill());
      const inside = p => p.x > -760 && p.x < -640 && p.z > -484 && p.z < -330 && !p.car && W.gridPath && inPoly(p);
      const cx = J.x,
        cz = J.z;
      if (w === 2) {
        await f.go('Idź do sędziego Rokity', W.places.sad.door, 3, { foot: 1 });
        while (!(await judge(1))) {
          f.goal('Sędzia odmówił. Spróbuj znowu za chwilę', W.places.sad.door);
          const t = G.time;
          await f.until(() => G.time - t > 8 && dist(G.p, W.places.sad.door) < 3);
        }
        give('zwolnienie');
        const [gx, gz] = W.nearFree(-692, -250),
          a = npc(C.KLAW, gx, gz, 'Klawisz', { fn: null });
        f.clean.push(() => a.kill());
        await f.spot('Pokaż nakaz przy bramie więzienia', a, 'Pokaż nakaz', 3);
        await lines(a, [
          [0, 'Podpis się zgadza. Pieczęć też. Tylko mina mi się nie zgadza.'],
          [1, 'Mina jest służbowa.']
        ]);
        give('zwolnienie', -1);
        [st.x, st.z] = W.nearFree(gx + 2, gz + 2);
      } else {
        night(23);
        const wy = [
          [
            [-748, -470],
            [-752, -440],
            [-757, -405]
          ],
          [
            [cx + 2, cz + 8],
            [cx - 14, cz - 4],
            [cx - 25, cz + 6]
          ]
        ].slice(0, w === 1 ? 1 : 2);
        const gs = guards(f, wy, { price: 160, name: 'Klawisz', range: 20 });
        let dark = 0;
        const beams = [
          [-748, -480],
          [-759, -391]
        ];
        zone(f, inside);
        const lamps = searchlights(
          f,
          beams,
          () => dark,
          () => inside(G.p)
        );
        if (w === 0) {
          if (!has('wytrych')) {
            rich(33);
            f.goal('Zrób wytrych: drut i pilnik z Artykułów żelaznych, połącz w ekwipunku', PL.zelazny.door);
            await f.until(() => has('wytrych'));
          }
          const o = { x: B.out[0], z: B.out[1] };
          await f.spot('Podejdź pod furtkę od strony torów', o, 'Skrzynka z bezpiecznikami', 2.6);
          if (await lightsOut('Reflektory wieżyczek')) {
            dark = 1;
            toast('Reflektory zgasły');
            xp('wlam', 20);
          } else toast('Reflektory świecą dalej. Uważaj na światło.');
          while (!(await picklock(lvl('wlam')))) {
            if (await ask(me, 'Zapadka odskoczyła. Ktoś kaszle za murem.', ['Próbuj dalej', 'Wycofaj się'])) throw 'fail';
          }
          openGate(1);
          f.clean.push(() => openGate(0));
          toast('Furtka otwarta');
        } else {
          if (!has('saperka')) {
            rich(60);
            f.goal('Kup saperkę w Artykułach żelaznych', PL.zelazny.door);
            await f.until(() => has('saperka'));
          }
          for (let i = 1; i < 4; i++) {
            await f.spot(`Szopa za murem. Podkop, etap ${i} z 3`, B.shed, 'Kop', 2.6);
            if (!(await dig(lvl('wlam'), i, 'wiezienie'))) {
              f.why = 'Strażnicy usłyszeli kopanie';
              throw 'fail';
            }
            xp('wlam', 15);
            if (i < 3)
              await C.fade(() => {
                s().day++;
              });
          }
          await C.fade(() => C.tele(cx - 7, cz + 2));
          toast('Wyszedłeś na dziedzińcu. Trzy metry od szczurów, trzydzieści od Stacha.');
        }
        await f.spot('Dostań się do celi Stacha', J, 'Otwórz celę', 2.8);
        while (!(await picklock(lvl('wlam'), 3))) if (await ask('Stach', 'Ty to otwierasz czy stroisz?', ['Jeszcze raz', 'Odpuść'], st)) throw 'fail';
        await lines(st, [
          [0, 'Wrona. Wiedziałem, że jak już ktoś, to najgorszy z możliwych.'],
          [1, 'Mów ciszej. I schyl się.']
        ]);
        f.prowadz(st, 'Stacha');
        if (w === 0) {
          await f.go('Wyprowadź Stacha przez furtkę', { x: B.out[0] - 2, z: B.out[1] }, 3.5);
          G.zone = null;
        } else {
          await f.spot('Wróć do podkopu ze Stachem', at({ x: cx - 7, z: cz + 2 }), 'Zejdź do tunelu', 2.6);
          G.zone = null;
          await C.fade(() => {
            C.tele(B.shed.x, B.shed.z);
            [st.x, st.z] = [G.p.x + 1, G.p.z];
          });
        }
      }
      G.zone = null;
      s().fl.jak = w;
      s().crew.stach = 0;
      toast('Do ekipy dołącza Stach');
    }
  },
  {
    t: 'Obława',
    async run(f) {
      night(23);
      G.hold = 1;
      const st = cast(f, 'stach', at(G.p, 1.5), 'Stach', { leader: G.p, ghost: 1 }),
        c = mine(f, 'warszawa', G.p);
      f.prowadz(st, 'Stacha');
      f.nast = PL.lampa.door;
      f.goal('Wsiadaj do auta, syrena wyje', c);
      await f.until(() => G.p.car);
      C.setStars(3);
      await lines({ o: O.stach, name: 'Stach' }, [[0, 'Za nami! Trzy światła, a ty jeździsz jak ksiądz po kolędzie!']]);
      f.goal('Zgub pościg. Boczne uliczki, cień, prędkość.', []);
      G.seen = G.time;
      const t0 = G.time;
      await f.until(() => {
        if (G.time - t0 < 25) G.seen = Math.max(G.seen, G.time - 4);
        return G.stars === 0;
      });
      xp('jazda', 50);
      await f.go('Dowieź Stacha do Lampy', PL.lampa.door, 14);
      await lines({ o: O.stach, name: 'Stach' }, [[0, 'Pięć lat szyłem w celi siodła. Konia nie widziałem ani jednego. Komu teraz robimy przykrość?']]);
    }
  },
  {
    t: 'Plecy',
    async run(f) {
      const l = { o: O.lampa, name: 'Lampa' };
      await f.spot('Lampa chce mówić o polityce', PL.lampa.door, 'Warsztat Lampy', 2.6);
      await lines(l, [
        [0, 'Skok bez pleców to samobójstwo z workiem pieniędzy. Potrzebny nam ktoś, kto odwróci głowę.'],
        [0, 'Radny, sędzia albo któraś z ekip. Wybierz sam, kogo wolisz nie szanować.']
      ]);
      const ok = () => votes() >= 2 || s().fl.sedzia || Object.values(s().rep).some(r => r >= 15);
      f.goal('Zdobądź plecy: dwa głosy w ratuszu, przysługę sędziego albo 15 reputacji u jednej z ekip', [W.places.ratusz.door, W.places.sad.door]);
      await f.until(ok);
      await lines({ o: O.halina, name: 'Halina' }, [[0, 'Miasto zaczyna mówić o tobie szeptem. To gorsze niż krzyk, Zenek. Szept zostaje.']]);
    }
  },
  {
    t: 'Plan',
    async run(f) {
      await f.spot('Tablica u Lampy. Ułóż plan skoku.', PL.lampa.door, 'Tablica planu', 2.6);
      s().plan = await board();
      await lines({ o: O.lampa, name: 'Lampa' }, [[0, 'Plan jest jak telewizor. Wygląda dobrze, dopóki go nie włączysz.']]);
      s().fl.risk = risk(s().plan);
    }
  },
  {
    t: 'Skok stulecia',
    async run(f) {
      const P = s().plan,
        R = risk(P);
      s().fl.spos = P.spos || 'cicho';
      if (P.spos && P.spos !== 'cicho') return skok(f, P);
      G.hold = 1;
      night(P.godz === 1 ? 1 : P.godz);
      G.noCops = s().fl.patrole ? 1 : 0;
      f.clean.push(() => {
        G.noCops = 0;
        G.p.carry = 0;
      });
      if (!has('przebijak')) give('przebijak');
      const b = W.places.bank,
        d = b.door,
        zb = { x: b.cx, z: b.cz };
      if (dist(G.p, zb) < 45 || G.p.indoor) {
        const [x, z] = W.nearFree(d.x + d.nx * 60, d.z + d.nz * 60);
        C.tele(x, z);
      }
      await podejscie([C.LOOKS.plaszcz, { ...O.lewar, scarf: '#111' }, { ...O.stach, coat: '#2a2826', pants: '#1a1a1a' }]);
      await C.comic([
        {
          s: sc(b, [9, 1.6, 14], [0, 4, 0], [], [{ t: 'warszawa', at: [4, 9], r: 1.5, on: 0 }]),
          cap: `Plac Sobieskiego, godzina ${P.godz === 1 ? 'pierwsza' : P.godz === 3 ? 'trzecia' : 'dwudziesta trzecia'}. Miasto spało z otwartymi ustami.`
        },
        {
          s: sc(
            b,
            [2.6, 1.6, 8],
            [0, 1.4, 5],
            [
              hero(-0.9, 5, 0.5, {}),
              { o: { ...O.lewar, scarf: '#111' }, at: [0.3, 4.6], r: 0.2 },
              { o: { ...O.stach, coat: '#2a2826', pants: '#1a1a1a' }, at: [1.4, 5.2], r: -0.3 }
            ]
          ),
          cap: 'Rymarz, ślusarz i ja. Trzech ludzi, którym zabrakło cierpliwości do uczciwości.'
        }
      ]);
      if (!s().fl.patrole) {
        const w = r => [0, 1, 2, 3, 4, 5].map(i => [b.cx + Math.cos(i * 1.047) * r, b.cz + Math.sin(i * 1.047) * r]);
        guards(f, R.patrol ? [w(20), w(25).reverse(), w(17)] : [w(22), w(27).reverse()], { o: C.MO, name: 'Milicjant', range: 18, price: 200 });
        zone(f, p => dist(p, zb) < 34 && !p.car && !(P.wej === 'drzwi' && s().look === 'kombinezon'));
      }
      let loud = 0;
      if (P.alarm === 'skrzynka') {
        await f.spot('Rozbrój skrzynkę alarmu na ścianie', { x: B.al.x + B.al.nx, z: B.al.z + B.al.nz }, 'Otwórz skrzynkę', 2.8);
        if (!(await lightsOut('Alarm banku'))) loud = 1;
      } else if (P.alarm === 'nic') loud = 1;
      const E = P.wej === 'drzwi' ? d : { x: B.kr.x + B.kr.nx, z: B.kr.z + B.kr.nz };
      await f.spot(
        P.wej === 'drzwi' ? 'Wejdź frontem jak monter' : 'Wejdź przez kratę do piwnicy',
        E,
        P.wej === 'drzwi' ? 'Zadzwoń do drzwi' : 'Odkręć kratę',
        2.8
      );
      if (P.wej !== 'drzwi')
        while (!(await picklock(lvl('wlam') + C.clv('lewar') * 0.4, 3)))
          if (await ask('Lewar', 'Śruba się omsknęła. Jeszcze raz czy do domu?', ['Jeszcze raz', 'Do domu'], { o: O.lewar })) throw 'fail';
      G.zone = null;
      await C.fade(() => C.tele(VX + 2.5, 8.5));
      f.clean.push(() => {
        if (G.p.indoor) C.tele(E.x, E.z);
      });
      const g = guard(VX + 12, 7.4, [[VX + 12, 7.4]], {
        sit: 1,
        keep: 1,
        name: 'Dozorca',
        range: P.godz === 1 ? 3 : 11,
        price: 220,
        honest: Math.random() < 0.3,
        yaw: Math.PI,
        pose: { sit: 1, sleep: P.godz === 1 }
      });
      f.clean.push(() => g.kill());
      if (P.wej === 'drzwi') g.pose = {};
      zone(f, p => p.indoor && p.x < VX + 20);
      G.onAlarm = null;
      f.goal(P.godz === 1 ? 'Dozorca śpi. Podejdź od tyłu na palcach (Ctrl).' : 'Dozorca czuwa. Podejdź od tyłu, przekup go albo zagadaj.', g);
      await f.until(() => {
        if (g.down || g.bribed) return 1;
      });
      G.zone = null;
      if (g.down) {
        await ask(me, 'Chustka w usta, ręcznik na twarz, węzeł rymarski. Będzie bolało tylko dumę.', ['Dalej']);
      }
      const sc1 = Math.max(lvl('wlam'), C.clv('lewar'));
      await f.spot('Ustaw przebijak pod łatą w stropie', { x: VX + 5, z: 6 }, 'Podstaw lewar', 1.8);
      if (!(await pump(sc1 + (P.sprzet === 'szmaty' ? 1.5 : 0)))) {
        loud++;
        toast('Huk poszedł po całym placu!');
        C.G.risk = 1;
      }
      G.shake = 0.5;
      S.crash(1);
      await C.fade(() => C.tele(VX + 34.5, 7.4));
      await ask(me, 'Skarbiec. Pachniało tu farbą, metalem i cudzym strachem.', ['Dalej']);
      const hint = `${s().fl.riddle ? 'Rok, w którym siedzimy. Numer domu. Godzina sprzątaczki.' : 'Teofil mówił o trzech liczbach.'}${s().fl.code3 || s().fl.zmiana ? ' Sprzątaczka przychodzi o czwartej.' : ''}`;
      await f.spot('Otwórz sejf', { x: VX + 31.5, z: 2.6 }, 'Zakręć tarczą', 1.8);
      while (!(await safe([62, 6, 4], lvl('wlam'), hint))) {
        loud++;
        if (loud > 2) {
          f.why = 'Czas minął. Sprzątaczka jest za progiem.';
          throw 'fail';
        }
        await ask('Stach', 'Liczby, Wrona. To tylko trzy liczby.', ['Jeszcze raz'], { o: O.stach });
      }
      S.thud();
      const T0 = G.time,
        T = 100 + C.clv('stach') * 15 - loud * 15;
      let n = 0;
      const hole = { x: VX + 34.6, z: 6.2 };
      await C.comic([
        {
          s: { p: [VX + 31.5, 3], e: [1.6, 1.7, 3.4], l: [0, 1.2, -1.2], a: [{ o: C.LOOKS.plaszcz, x: -0.5, z: 0, r: 3.1 }], L: [0, 0, 0] },
          cap: 'Dwanaście i pół miliona. Papier. Cała różnica między nami a uczciwymi ludźmi mieściła się w workach.'
        }
      ]);
      while (n < 3) {
        const left = () => {
          const l = T - (G.time - T0);
          if (l < 0) {
            f.why = 'Czwarta. Klucz w zamku. Sprzątaczka.';
            throw 'fail';
          }
          return l | 0;
        };
        for (const [a, lb] of [
          [{ x: VX + 31.5, z: 2.6 }, 'Weź worek'],
          [hole, 'Spuść worek do piwnicy']
        ]) {
          const q = {
            x: a.x,
            z: a.z,
            r: 1.7,
            label: lb,
            pri: 5,
            fn: () => {
              q.k = 1;
            }
          };
          G.spots.push(q);
          try {
            await f.until(() => {
              f.mk = [a];
              f.obj = `Worek ${n + 1} z 3. Do czwartej: ${left()} s`;
              return q.k;
            });
          } finally {
            G.spots.splice(G.spots.indexOf(q), 1);
          }
          G.p.carry = lb === 'Weź worek';
          S.step();
        }
        n++;
      }
      await C.fade(() => C.tele(VX + 6, 8.4));
      if (P.sprzet === 'ropa') {
        for (const q of [
          [VX + 8, 8],
          [VX + 3, 5],
          [VX + 2, 9]
        ])
          await f.spot('Rozlej ropę, żeby psy zgubiły trop', { x: q[0], z: q[1] }, 'Lej ropę', 1.6);
      } else toast('Nie masz ropy. Psy będą miały używanie.');
      await f.spot('Wychodź', { x: VX + 1.6, z: 9.4 }, 'Na zewnątrz', 1.9);
      await C.fade(() => C.tele(E.x, E.z));
      s().fl.loud = loud + (P.sprzet === 'ropa' ? 0 : 1) + (g.bribed && g.honest ? 1 : 0);
      s().fl.lup = 1;
      give('przebijak', -1);
      C.crewXp(70);
      xp('skr', 60);
      xp('wlam', 60);
    }
  },
  {
    t: 'Gorący towar',
    async run(f) {
      G.hold = 1;
      const P = s().plan,
        L = s().fl.loud || 0,
        znowu = s().fl.wpadka;
      /* po wpadce worki nie czekają w aucie pod komendą: cały odwrót od nowa, spod banku i z pościgiem */
      if (znowu) {
        const d = W.places.bank.door;
        await C.fade(() => {
          C.tele(d.x + d.nx * 2, d.z + d.nz * 2);
          s().t = 2 * 60;
        });
        toast('Łup przepadł razem z tobą. Odwrót od początku: noc, bank, worki w bagażniku', 6500);
      }
      const c = mine(f, P.kier === 'nysa' ? 'nysa' : 'warszawa', W.places.bank.door);
      if (P.kier !== 'ty') c.hp = 100 + C.clv('benek') * 20;
      const a = cast(f, 'benek', at(G.p, 2), 'Benek', { leader: G.p, ghost: 1 });
      f.prowadz(a, 'Benka', 1);
      f.clean.push(() => {
        if (f.why) s().fl.wpadka = 1;
      });
      f.goal('Worki w bagażniku. Wsiadaj!', c);
      await f.until(() => G.p.car);
      const st = Math.max(znowu ? 2 : 0, clampS((L ? 2 + L : 1) - (s().fl.gang ? 1 : 0) - (s().fl.patrole ? 1 : 0)));
      if (st) C.setStars(st);
      s().fl.gang = 0;
      toast(st > 2 ? 'Ktoś zadzwonił. Całe miasto na sygnale.' : 'Na razie cicho');
      f.goal('Dojedź do kurnika na skraju miasta. Bez ogona!', B.kur);
      await f.until(() => {
        f.obj = G.stars ? 'Zgub MO, potem jedź do kurnika' : 'Dojedź do kurnika na skraju miasta';
        if (G.p.car && G.p.car.hp <= 0 && !f.t) {
          f.t = 1;
          toast('Auto stoi. Znajdź inne, łup niesie Benek.');
        }
        return !G.stars && dist(G.p, B.kur) < 14;
      });
      await f.spot('Ukryj worki pod grzędą', B.kur, 'Schowaj łup', 3);
      s().fl.wpadka = 0;
      xp('jazda', 60);
      await C.comic([
        {
          s: {
            p: [B.kur.x, B.kur.z],
            e: [-5, 1.6, 6],
            l: [1.5, 1.2, 0],
            a: [
              { o: C.LOOKS.plaszcz, x: 0.5, z: 1, r: -0.8 },
              { o: O.benek, x: 1.7, z: 1.6, r: -1.6, pose: { talk: 1 } }
            ],
            c: [{ t: 'warszawa', x: -3, z: -2, r: 1, on: 1 }]
          },
          cap: 'Najbogatszy kurnik w Polsce Ludowej.'
        },
        {
          s: { p: [B.kur.x, B.kur.z], e: [-1.2, 1.7, 3], l: [0.5, 1.5, 1], a: [{ o: C.LOOKS.plaszcz, x: 0.5, z: 1, r: -0.6, pose: { smoke: 1 } }] },
          say: 'Pięć lat nikt nie rusza ani złotówki.'
        }
      ]);
    }
  },
  {
    t: 'Kapitan Zaręba',
    async run(f) {
      G.hold = 0;
      await C.fade(() => {
        s().day += 4;
        s().t = 9 * 60;
      });
      s().fl.lup2 = 1;
      const k = { o: O.kapitan, name: 'Kapitan Zaręba' };
      await komenda(O.kapitan);
      await f.spot('Wezwanie na komendę. Lepiej przyjść samemu.', W.places.komenda.door, 'Stawić się', 2.8);
      const alibi = s().fl.b_jazz || s().fl.b_pod || s().fl.b_beat,
        jak = s().fl.jak;
      let bad = 0;
      await lines(k, [[0, 'Siadajcie, Wrona. Pada od tygodnia, a bank jakoś wysechł.']]);
      const h = s().plan.godz,
        Q = [
          [
            'Gdzie byliście w noc skoku?',
            [
              [alibi ? 'Grałem z kapelą. Sala świadkiem.' : 'Spałem u Haliny. Sam.', alibi ? 0 : 0.45],
              ['Na placu Sobieskiego, ale przypadkiem.', 1],
              ['Nie pamiętam. Piłem.', 0.6]
            ]
          ],
          [
            'O której bank stracił cnotę? No, proszę zgadywać.',
            [
              ['O której? Przecież gazety nie podały.', 0],
              [
                h === 1
                  ? 'Koło pierwszej, tak słyszałem.'
                  : h === 3
                    ? 'Koło trzeciej, tak słyszałem.'
                    : h > 8 && h < 20
                      ? 'W biały dzień, tak słyszałem.'
                      : 'Przed północą, tak słyszałem.',
                1
              ],
              h > 8 && h < 20 ? ['Nocą, jak to złodzieje.', 0.1] : ['Może w południe? Wtedy najwięcej ludzi.', 0.2]
            ]
          ],
          [
            'Na schodach znaleźliśmy ślad. Wiecie, czego?',
            [
              ['Nie, panie kapitanie.', 0],
              ['Ropy? Każdy by tak zrobił.', 1],
              ['Butów? W tym mieście wszyscy mają te same.', 0.15]
            ]
          ],
          [
            'Rymarz Stach zniknął z więzienia. Znacie go?',
            [
              ['Znam. Szył mi pasek przed odsiadką.', 0.1],
              ['Nie znam żadnego Stacha.', 0.8],
              [jak === 2 ? 'Podobno sąd go zwolnił. Pan ma papiery.' : 'Mówią, że uciekł. Ja bym nie potrafił.', 0.1]
            ]
          ]
        ];
      for (const [q, A] of Q) {
        const o = A.slice(),
          r = await ask(
            k.name,
            q,
            o.map(z => z[0]),
            k
          );
        bad += o[r][1];
        if (o[r][1] > 0.5) toast('Zaręba coś zapisuje');
      }
      bad += await slady(k);
      bad -= lvl('gadka') * 0.12 + (s().fl.teczka ? 0.3 : 0);
      if (bad > 1.15) {
        await lines(k, [[0, 'Za dużo wiecie, Wrona. Albo za mało. Jedno i drugie jest na to paragraf.']]);
        f.why = 'Alibi się posypało';
        C.setStars(2);
        throw 'fail';
      }
      xp('gadka', 60);
      await lines(k, [[0, 'Idźcie. Ale numery banknotów ma każda sklepowa od Szczecina po Przemyśl. Ja mam czas.']]);
    }
  },
  {
    t: 'Pięćset złotych',
    async run(f) {
      await C.fade(() => {
        s().day += 12;
        s().t = 19 * 60 + 30;
      });
      await f.spot('Halina prosi o rozmowę', PL.pokoj.door, 'Wejdź do Haliny', 2.8);
      const h = { o: O.halina, name: 'Halina' };
      await lines(h, [
        [0, 'Jest taki płaszcz w Opolu. Czerwony jak grzech. Kosztuje tyle, co jeden papierek z twojego kurnika.'],
        [1, 'Każdy papierek ma numer, Halina.'],
        [0, 'A ja mam jedno życie, Zenek.']
      ]);
      const c4 = votes() >= 4,
        r = await ask(me, 'Jeden banknot. Fortuna w kurniku. Kapitan, który ma czas.', [
          'Daj jej pięćsetkę',
          'Spal wszystko, zanim spali nas',
          'Zabierz łup i zdąż na ostatni pociąg',
          { t: 'Oddaj połowę radzie miejskiej', off: !c4, s: c4 ? 'masz cztery głosy' : 'potrzebne cztery głosy w radzie' },
          {
            t: 'Rozdaj wszystko miastu, nocą, przez skrzynki na listy',
            off: s().town < 45,
            s: s().town < 45 ? `zaufanie miasta ${s().town | 0} z 45` : 'miasto za ciebie poręczy'
          },
          ...(['zna', 'kocha'].includes(s().fl.lidia) ? [{ t: 'Wyjedź z Lidią, dopóki grają muzykę', s: 'dwa bilety, jedna walizka' }] : [])
        ]);
      if (r === 0) {
        await C.comic([
          {
            s: sc(PL.mhd, [3, 1.6, 6], [0, 1.4, 1.5], [{ o: O.halina, at: [0, 2.2], r: 0.4, v: 1.2 }]),
            cap: 'Pierwszy października. Halina wyjęła banknot z torebki, jakby wyjmowała chusteczkę.'
          },
          {
            s: sc(
              PL.mhd,
              [-2, 1.6, 4.4],
              [0, 1.45, 2],
              [
                { o: O.halina, at: [0, 2.2], r: -0.4 },
                { o: C.MO, at: [1.2, 1.6], r: -0.6 }
              ]
            ),
            say: 'Obywatelka pozwoli z nami.'
          },
          {
            s: sc(
              W.places.komenda,
              [6, 1.6, 9],
              [0, 2, 1],
              [
                { o: C.LOOKS.plaszcz, at: [0, 4], r: 3.1, v: 1 },
                { o: C.MO, at: [1, 4.2], r: 3.1, v: 1 },
                { o: C.MO, at: [-1, 4.3], r: 3.1, v: 1 }
              ]
            ),
            cap: 'Reszta jest w gazetach. Dożywocie, potem dwadzieścia pięć lat. Tak było naprawdę, tylko nazwiska były inne.'
          }
        ]);
        await end('Jak w gazetach', 'Wpadliście przez jeden banknot, dokładnie tak jak prawdziwi sprawcy z 1962 roku.');
        s().money = Math.min(s().money, 200);
      } else if (r === 1) {
        await f.spot('Jedź do kurnika i spal łup', B.kur, 'Podłóż ogień', 3);
        await C.comic([
          {
            s: { p: [B.kur.x, B.kur.z], e: [-3, 1.5, 4], l: [1, 1.2, 0], a: [{ o: C.LOOKS.plaszcz, x: 0, z: 1.4, r: 1.3 }], w: [1.4, 0.5, 1] },
            cap: 'Dwanaście milionów pali się dokładnie tak samo jak dwanaście złotych.'
          },
          { s: sc(W.places.ratusz, [8, 1.7, 16], [0, 7, 0], [hero(2, 9, 2.6, {}, 1.4)]), cap: 'Nikt nas nigdy nie złapał. Nikt nam też nigdy nie zazdrościł.' }
        ]);
        s().town += 20;
        await end('Popiół', 'Wolność za dwanaście i pół miliona. Kapitan Zaręba umarł z otwartą teczką.');
      } else if (r === 2) {
        s().t = 21 * 60 + 40;
        const k = B.kur,
          d = W.places.dworzec.door;
        await f.spot('Zabierz worki z kurnika', k, 'Wykop łup', 3);
        C.setStars(4);
        const t0 = G.time,
          T = 240 + C.clv('benek') * 15;
        await f.until(() => {
          const l = T - (G.time - t0);
          f.mk = [d];
          f.obj = `Ostatni pociąg odjeżdża za ${l | 0} s`;
          if (l < 0) {
            f.why = 'Pociąg odjechał bez ciebie';
            throw 'fail';
          }
          return dist(G.p, d) < 9;
        });
        C.setStars(0);
        await C.comic([
          {
            s: sc(W.places.dworzec, [-6, 1.6, 9], [0, 2, 1], [hero(0, 3, 3.1, {}, 2), { o: O.halina, at: [1, 3.3], r: 3.1, v: 2 }]),
            cap: 'Ostatnim pociągiem przyjechałem, ostatnim odjechałem. Różniła nas tylko waga bagażu.'
          }
        ]);
        cash(50000, 'na początek');
        await end('Ostatni pociąg', 'Uciekliście. Banknoty miały numery, ale za granicą nikt nie czytał polskich gazet.');
      } else if (r === 5) {
        const L = { woman: 1, coat: '#2f4a5c', hat: 'none', hair: '#8a4a22', scarf: '#e8dcc0', age: 0.15 },
          D = W.places.dworzec,
          zn = s().fl.lidia === 'zna';
        await f.spot('Lidia czeka na peronie', D.door, 'Podaj jej rękę', 3);
        await ask(
          'Lidia',
          zn
            ? 'Wzięłam kanapki i jeden worek. Resztę zostawiłam kapitanowi, niech ma coś z życia.'
            : 'Nie pytam, co jest w kurniku. Pytam, czy zostanie w kurniku.',
          [zn ? 'Jeden worek wystarczy' : 'Zostanie'],
          { o: L }
        );
        await C.comic([
          {
            s: sc(D, [3, 1.6, 7], [0, 1.6, 2], [hero(-0.5, 3, 0.5, {}), { o: L, at: [0.5, 3], r: -0.4, pose: { talk: 1 } }]),
            say: 'Fokstrot zna pan już dobrze. Teraz walc.'
          },
          {
            s: sc(D, [-7, 1.7, 12], [0, 2.4, 0], [hero(-0.4, 5, 3.1, {}, 1.4), { o: L, at: [0.5, 5], r: 3.1, v: 1.4 }]),
            cap: 'Przyjechałem ostatnim pociągiem sam. Odjechałem pierwszym, we dwoje.'
          }
        ]);
        if (zn) cash(20000, 'jeden worek');
        await end('Dwa bilety', 'Bank odzyskał prawie wszystko. Brakowało jednej kasjerki, dwóch rękawiczek i, w pierwszej wersji raportu, mydła.');
      } else if (r === 4) {
        s().t = 23 * 60;
        await f.spot('Zabierz worki z kurnika', B.kur, 'Wykop łup', 3);
        for (const [n, q] of [
          ['pod dom Haliny', PL.pokoj.door],
          ['pod szpital', W.places.szpital.door],
          ['pod szkołę', W.places.liceum.door],
          ['pod kościół', W.places.karol.door]
        ])
          await f.spot(`Zostaw paczkę ${n}`, q, 'Wsuń kopertę', 3.2);
        await C.comic([
          {
            s: sc(
              W.places.liceum,
              [4, 1.6, 9],
              [0, 1.6, 2],
              [
                { o: C.look(), at: [0, 3], r: 0.3 },
                { o: { ...HALINA }, at: [1.3, 3.3], r: -0.5, pose: { talk: 1 } }
              ]
            ),
            cap: 'Rano pół miasta znalazło koperty. Druga połowa przysięgała, że nic nie widziała.'
          },
          {
            s: sc(W.places.ratusz, [8, 1.7, 16], [0, 7, 0], [hero(2, 9, 2.6, {}, 1.4)]),
            cap: 'Kapitan Zaręba przesłuchał dwa tysiące osób. Wszyscy pytali go tylko, czy nie zmarzł.'
          }
        ]);
        s().town = Math.min(100, s().town + 30);
        await end(
          'Dziurawy worek',
          'Pieniądze rozeszły się po mieście, a miasto nabrało wody w usta. Numerów banknotów nikt nie sprawdzał, bo wszystkie sklepowe akurat zgubiły okulary.'
        );
      } else {
        await f.go('Zanieś teczkę do ratusza', W.places.ratusz.door, 3, { foot: 1 });
        await C.comic([
          {
            s: sc(
              W.places.ratusz,
              [3, 1.6, 7],
              [0, 1.6, 2],
              [
                hero(-0.6, 3, 0.8, {}),
                { o: { coat: '#33363c', long: 0, hat: 'none', must: 1, fat: 1.15, hair: '#55504a' }, at: [0.7, 2.6], r: -0.8, pose: { talk: 1 } }
              ]
            ),
            say: 'Rada wyraża zgodę. Jednogłośnie.'
          },
          {
            s: sc(W.places.ratusz, [10, 1.8, 18], [0, 12, 0], [hero(1, 10, 0.2)]),
            cap: 'W tym mieście można było obrabować bank albo je mieć. Wybrałem jedno i drugie.'
          }
        ]);
        cash(20000, 'pierwsza działka');
        await end('Szara eminencja', 'Śledztwo umorzono. Od tej pory miasto pyta cię o zdanie, zanim zada pytanie.');
      }
    }
  },
  ...EP
];
const clampS = n => Math.max(0, Math.min(4, n));
export const mur = B;
export const zaMurem = p => p.x > -760 && p.x < -540 && p.z > -500 && p.z < -240 && inPoly(p);
const inPoly = p => {
  const P = B.poly;
  if (!P) return p.x > -757 && p.x < -640;
  let c = 0;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2)
    if (P[i + 1] > p.z !== P[j + 1] > p.z && p.x < ((P[j] - P[i]) * (p.z - P[i + 1])) / (P[j + 1] - P[i + 1]) + P[i]) c ^= 1;
  return !!c;
};
function openGate(o) {
  for (let x = -757.5; x < -752; x += 0.5)
    for (let z = -438.2; z < -435.7; z += 0.5) {
      const k = W.idx(x, z);
      if (o) {
        if (W.solid[k]) {
          (X.g ||= []).push([k, W.solid[k]]);
          W.solid[k] = 0;
        }
      }
    }
  if (!o && X.g) {
    X.g.forEach(([k, v]) => (W.solid[k] = v));
    X.g = null;
  }
}
/* reflektory: plama światła krąży po dziedzińcu */
function searchlights(f, B2, dark, inside) {
  const T = B2.map((b, i) => {
    const m = W.prop(
      C.scene,
      (g, c) => {
        g.cone(0, 0, 3.6, 0.03, 0.04, 26, c('#fff1c8'), 0, 3.4, 7);
      },
      false
    );
    m.material = new THREE.MeshStandardMaterial({
      color: '#fff0c0',
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      emissive: '#ffe9b0',
      emissiveIntensity: 0.8
    });
    f.clean.push(() => C.scene.remove(m));
    return m;
  });
  let h = 0;
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    T.forEach((m, i) => {
      const a = G.time * 0.32 * (i ? 1 : -1) + i * 2,
        x = -731 + Math.cos(a) * 17,
        z = -432 + (i ? 16 : -14) + Math.sin(a * 1.3) * 13;
      m.position.set(x, 0, z);
      m.visible = !dark();
      if (!dark() && inside() && Math.hypot(G.p.x - x, G.p.z - z) < 3.6 && !G.p.car) {
        h += dt;
        if (h > 0.55) {
          h = 0;
          S.whistle();
          C.failAll('Złapał cię reflektor');
        }
      }
    });
    h = Math.max(0, h - dt * 0.3);
  };
  f.clean.push(() => {
    G.each = old;
  });
}
/* tablica planu */
const risk = P => ({ patrol: !s().photos.includes('patrol') });
export function board() {
  return new Promise(res => {
    const ph = s().photos,
      L = {
        spos: ['Jak bierzemy bank', Object.entries(SPOS).map(([k, q]) => [k, q[0], q[2](), q[3]])],
        wej: [
          'Którędy',
          [
            ['piwnica', 'Przez kratę do piwnicy', ph.includes('kraty') || s().fl.plany, 'zdjęcie krat'],
            ['drzwi', 'Frontem, jako monter', ph.includes('drzwi') && s().fl.l_kombinezon, 'zdjęcie drzwi i kombinezon']
          ]
        ],
        godz: [
          'O której',
          [
            [23, '23:00, przed północą', 1],
            [1, '1:00, gdy dozorca śpi', s().fl.zmiana, 'wiedza od Teofila'],
            [3, '3:00, godzina do sprzątaczki', 1]
          ]
        ],
        alarm: [
          'Alarm',
          [
            ['centrala', 'Głucha linia przez centralę', s().fl.centrala, 'rozdział z centralą'],
            ['skrzynka', 'Rozbroić skrzynkę na ścianie', ph.includes('alarm') || s().fl.plany, 'zdjęcie alarmu'],
            ['nic', 'Zaryzykować', 1]
          ]
        ],
        sprzet: [
          'Na wszelki wypadek',
          [
            ['ropa', 'Bańka ropy na psy (30 zł)', s().money >= 30 || has('olej'), '30 zł'],
            ['szmaty', 'Szmaty tłumiące hałas', 1]
          ]
        ],
        kier: [
          'Kierowca i auto',
          [
            ['benek', 'Benek i Warszawa', 1],
            ['nysa', 'Nysa: większa, wolniejsza', 1],
            ['ty', 'Sam prowadzę', 1]
          ]
        ]
      },
      P = {};
    const o = modal(
      `<h2>Tablica planu</h2><p>Co wiesz, to możesz wybrać. Czego nie wiesz, wyjdzie w trakcie.</p><div class="photos"></div><div class="r"></div><button class="op ok"><b>Tak zrobimy</b></button>`
    );
    o.esc = 0;
    const q = o.s.querySelector('.photos');
    for (const id of ph) {
      const g = document.createElement('figure'),
        u = C.shots.get(id);
      if (u) {
        const i = new Image();
        i.src = u;
        i.alt = '';
        g.append(i);
      }
      g.append(PHN[id]);
      q.append(g);
    }
    const d = () => {
      const r = o.s.querySelector('.r');
      r.innerHTML = '';
      for (const k in L) {
        if (P.spos && P.spos !== 'cicho' && ['wej', 'godz', 'alarm'].includes(k)) continue;
        const h = document.createElement('h3');
        h.textContent = L[k][0];
        r.append(h);
        const w = document.createElement('div');
        w.className = 'inv';
        for (const [v, t, ok, need] of L[k][1]) {
          if (P[k] === undefined && ok) P[k] = v;
          const b = document.createElement('button');
          b.disabled = !ok;
          b.style.opacity = ok ? 1 : 0.45;
          b.textContent = t + (ok ? '' : ` (brakuje: ${need})`);
          b.classList.toggle('on', P[k] === v);
          b.onclick = () => {
            P[k] = v;
            S.click();
            d();
          };
          w.append(b);
        }
        r.append(w);
        if (k === 'spos') {
          const n = document.createElement('p');
          n.textContent = SPOS[P.spos][4];
          r.append(n);
        }
      }
    };
    d();
    o.s.querySelector('.ok').onclick = () => {
      if (P.sprzet === 'ropa') has('olej') ? give('olej', -1) : cash(-30, 'ropa');
      if (P.spos !== 'cicho') P.godz = SPOS[P.spos][1];
      o.close();
      res(P);
    };
  });
}
const EPI = {
  cicho: 'O skoku mówiono: robota zegarmistrza.',
  przekret: 'Naczelnik Wrzos do dziś czeka na wynik kontroli.',
  kupiony: 'Maliniak przeszedł na emeryturę i hoduje pomidory.',
  protest: 'Kawę do Wołowa przywieźli tydzień później. Starczyła na godzinę.',
  romans: 'Dyrektor nie pisze już szyfru na kalendarzu. Pisze go pod kalendarzem.',
  podkop: 'Tunel zalano betonem. Sąsiad z góry nadal pyta o kapustę.',
  ostro: 'Kasjerka opowiada o tym na każdych imieninach i za każdym razem jest was więcej.'
};
async function end(t, x) {
  x += ' ' + (EPI[s().fl.spos] || '');
  const o = modal(`<h2></h2><p></p><button class="op">Zostań w mieście</button>`);
  o.s.querySelector('h2').textContent = 'Koniec: ' + t;
  o.s.querySelector('p').textContent = x + ' Miasto dalej żyje: możesz jeździć karetką, grać z kapelami, zbierać wycinki i robić interesy.';
  (s().fl.ends ||= []).push(t);
  o.s.querySelector('.op').textContent = 'Kup poranną gazetę';
  await new Promise(r => {
    o.onclose = r;
    o.s.querySelector('.op').onclick = () => o.close();
  });
  if (!G.bot) await G.finalGazeta?.(t);
}
export function setPrison(P) {
  B.poly = P;
}
let running = 0;
export async function runStory() {
  if (running) return;
  running = 1;
  while (s().m < MS.length) {
    if (s().m === 16 && s().fl.dalej !== 'misje') await dalej();
    const M = MS[s().m],
      f = new C.Flow('story');
    f.title = `${s().m + 1}. ${M.t}`;
    G.story = f;
    toast('Rozdział ' + f.title, 4500);
    try {
      await G.bramka?.(s().m, f);
      await M.run(f);
      f.end();
      G.story = null;
      G.hold = false;
      s().m++;
      C.crewXp(18);
      C.save();
      S.good();
      await C.wait(1600);
    } catch (e) {
      if (e !== 'fail') console.error('misja', s().m, e);
      f.end();
      G.story = null;
      G.hold = false;
      G.zone = null;
      await C.wait(900);
      while (ui.open || G.dying) await C.wait(300);
      const r = await ask('Nie wyszło', (f.why || 'Coś poszło nie tak') + '.', ['Jeszcze raz', 'Najpierw się rozejrzę'], null).catch(() => 1);
      if (r === 1) {
        let go = 0;
        const q = {
          x: PL.lampa.door.x,
          z: PL.lampa.door.z,
          r: 3,
          label: 'Wróć do fabuły: ' + M.t,
          icon: '!',
          ic: '#ff3b2f',
          name: 'Fabuła',
          pri: 6,
          fn: () => {
            go = 1;
          }
        };
        G.spots.push(q);
        while (!go) await C.wait(400);
        G.spots.splice(G.spots.indexOf(q), 1);
      }
    }
  }
  running = 0;
}
