// Hałas, gapie, krzyk, zmylanie tropu, wielka bójka i milicja, która rozgania tłum. G.halas(x, z, zasięg, dlaczego).
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast } from './ui.js';
import { S } from './audio.js';
import { npc, inH } from './city.js';
import { town } from './zycie.js';
const { G, pickR, clamp, dist, lvl, xp, cash, rnd } = C,
  s = () => C.s;
let T = null,
  B = null;
const noc = () => inH(22, 5),
  licz = [];
const wolny = a =>
  a.kind === 'ped' && !a.down && !a.script && !a.wit && !a.keep && !a.friend && !a.inCar && a.st !== 'fight' && a.st !== 'flee' && a.st !== 'busy';
const pusc = a => {
  if (a.dead) return;
  a.script = null;
  a.gap = 0;
  a.pose.talk = 0;
  a.st = 'idle';
  a.path = [];
};
const PO = { strzal: 'strzał', szyba: 'brzęk szyby', stluczka: 'huk blachy', bojka: 'odgłosy bójki', krzyk: 'krzyk', klakson: 'klakson' };
function stan(a) {
  a.gap = 1;
  a.fl = 0;
  const k = Math.random() * 6.28,
    r = rnd(3.6, 6.5),
    [x, z] = W.nearFree(T.x + Math.cos(k) * r, T.z + Math.sin(k) * r),
    my = T;
  a.path = dist(a, T) < 60 ? W.gridPath(a.x, a.z, x, z) : [];
  a.script = (q, dt) => {
    if (T !== my || B) return pusc(q);
    if (!q.path.length || q.follow(3.4, dt)) {
      q.v = 0;
      q.path = [];
      q.yaw = Math.atan2(my.x - q.x, my.z - q.z);
      q.pose.talk = q.nerve > 0.5 ? 1 : 0;
    }
  };
  T.L.push(a);
}
G.halas = (x, z, R, why = 'krzyk', wina = 1) => {
  if (G.bot || G.p.indoor) return;
  const Z = R * (noc() ? 1.45 : 1),
    at = { x, z };
  for (const a of G.actors)
    if (wolny(a) && dist(a, at) < Z) {
      a.yaw = Math.atan2(x - a.x, z - a.z);
    }
  for (const a of G.actors)
    if (a.kind === 'mo' && !a.down && !a.hostile && !a.script && !a.keep && dist(a, at) < Z * 1.6) {
      a.path = W.gridPath(a.x, a.z, ...W.nearFree(x, z));
      a.slucha = 1;
    }
  if (R < 12) return;
  if (T && dist(T, at) < 18) {
    T.t = Math.max(T.t, 14);
    T.g += R;
    T.w ||= wina ? why : null;
  } else {
    if (T && T.t > 4) return;
    T?.L.forEach(pusc);
    T = { x, z, t: 20, g: R, w: wina ? why : null, L: [], mow: 0 };
  }
  const N = Math.min((3 + T.g / 14) | 0, 10);
  for (const a of G.actors.filter(a => wolny(a) && dist(a, at) < Z).sort((a, b) => dist(a, at) - dist(b, at))) {
    if (T.L.length >= N) break;
    if (why === 'strzal' && a.nerve < 0.45) {
      a.st = 'flee';
      a.fl = 8;
      continue;
    }
    stan(a);
  }
  if (T.L.length > 1 && !T.o) {
    T.o = 1;
    toast(`${T.L.length} osób idzie sprawdzić, skąd ten ${PO[why] || 'hałas'}`);
  }
};
G.krzyk = (a, t = '„Milicja! Ludzie, milicja!”') => {
  toast(`${a.name || a.n || 'Ktoś'} krzyczy: ${t}`, 4500);
  S.whistle();
  const q = a.p || a;
  G.halas(q.x, q.z, 46, 'krzyk');
};
async function zmyl() {
  const t = T;
  if (!t) return;
  const wid = t.L.some(a => a.sees(G.p, 30, 1.6)) && G.p.vis > 0.35,
    b = 0.2 + lvl('gadka') * 0.1 + s().town * 0.007 - (noc() ? 0.12 : 0) - (wid ? 0.15 : 0),
    P = v => clamp(v, 0.05, 0.95),
    pc = v => Math.round(P(v) * 100) + '%',
    of = t.L.filter(a => !a.dead).sort((x, y) => x.nerve - y.nerve)[0];
  if (!of) return;
  const r = await ask(
    'Gapie',
    pickR(['Co tu się wyprawia? Kto to zrobił?', 'Ja słyszałam! Ja wszystko słyszałam! Tylko nie wiem co.', 'Ludzie, rozstąpcie się, nic nie widać!']),
    [
      { t: 'Wskaż palcem kogoś innego', s: `${pc(b + 0.1)}, ale ten ktoś zapamięta` },
      { t: 'Udaj oburzonego świadka: „Pobiegł tam!”', s: pc(b + 0.2) },
      { t: 'Wmieszaj się w tłum', s: pc(0.25 + lvl('skr') * 0.13 + (G.p.vis < 0.4 ? 0.2 : 0)) },
      { t: 'Połóż na ławce 40 zł „na straty”', off: s().money < 40, s: 'pewne, bo gotówką' },
      'Milcz'
    ],
    of
  );
  if (r === 4) return;
  t.mow = 1;
  if (r === 3) cash(-40, 'na straty');
  const ok = r === 3 || Math.random() < P(r === 0 ? b + 0.1 : r === 1 ? b + 0.2 : 0.25 + lvl('skr') * 0.13 + (G.p.vis < 0.4 ? 0.2 : 0));
  if (ok) {
    t.w = null;
    if (G.stars && G.stars < 3) C.setStars(0);
    G.zmylka = G.time;
    xp(r === 2 ? 'skr' : 'gadka', 18);
    if (r === 0) {
      (s().uraz ||= []).push({ o: of.o, n: 'Niesłusznie oskarżony', d: s().day + 1 });
      of.script = null;
      of.st = 'flee';
      of.fl = 9;
      toast('Tłum patrzy na niego, nie na ciebie. Ucieka, więc winny. Tak to działa', 5000);
    } else
      toast(
        r === 1
          ? 'Pół ulicy biegnie w złą stronę. Prowadzi je pan z siatką'
          : r === 2
            ? 'Stoisz między ludźmi i kręcisz głową najgłośniej ze wszystkich'
            : 'Gapie orzekają: nic się nie stało',
        5000
      );
    t.t = 3;
  } else {
    toast('Tłum patrzy na ciebie. Potem palce też', 4500);
    s().town -= 2;
    C.setStars(Math.max(1, G.stars));
    t.w = null;
  }
}
/* ciosy: ofiara oddaje, koledzy pomagają, a po trzech ofiarach rusza cała ulica */
G.onCios = a => {
  if (G.bot || a.kind !== 'ped') return;
  G.halas(a.x, a.z, 15, 'bojka');
  const n = G.time;
  if (!licz.some(q => q.a === a)) licz.push({ a, n });
  while (licz.length && n - licz[0].n > 45) licz.shift();
  if (a.nerve > 0.75 && !a.pam) {
    a.pam = 1;
    (s().uraz ||= []).push({ o: a.o, n: 'Ktoś, kogo pobiłeś', d: s().day + 1 });
  }
  if (licz.length >= 3 && !B) return bojka(a.x, a.z);
  let k = 0;
  for (const b of G.actors)
    if (b !== a && b.kind === 'ped' && !b.down && !b.keep && !b.friend && !b.o.woman && dist(a, b) < 11 && b.nerve > 0.55 && k < 2 && Math.random() < 0.5) {
      if (b.gap) pusc(b);
      b.script = null;
      b.st = 'fight';
      k++;
    }
  if (k) toast(k > 1 ? 'Dwóch przechodniów staje w jego obronie' : 'Ktoś staje w jego obronie');
};
function bojka(x, z) {
  G.zdarz?.('bojka');
  T?.L.forEach(pusc);
  T = null;
  const L = G.actors.filter(a => a.kind === 'ped' && !a.down && !a.keep && !a.friend && !a.o.woman && !a.wit && dist(a, { x, z }) < 24).slice(0, 9);
  if (L.length < 3) return;
  B = { x, z, t: 0, L, mo: 0 };
  toast('Zaczęło się od jednego. Teraz bije się cała ulica i nikt nie wie o co', 5000);
  S.crash(0.4);
  for (const a of L) {
    a.st = 'idle';
    a.hp = Math.max(a.hp, 40);
    a.cel = null;
    a.bc = rnd(1);
    a.script = (q, dt) => {
      if (!B) {
        q.pose.fight = 0;
        return pusc(q);
      }
      if (!q.cel || q.cel.down || q.cel.dead || Math.random() < dt * 0.12) q.cel = Math.random() < 0.28 ? G.p : pickR(L.filter(b => b !== q && !b.down)) || G.p;
      const d = dist(q, q.cel);
      q.pose.fight = d < 3;
      q.bc -= dt;
      if (d > 1.35) q.chase(q.cel, 3.6, dt);
      else {
        q.v = 0;
        q.yaw = Math.atan2(q.cel.x - q.x, q.cel.z - q.z);
        if (q.bc < 0) {
          q.bc = rnd(0.9, 1.7);
          if (q.cel === G.p) G.zamachnij(q, 5);
          else {
            const v = q.cel,
              l = dist(q, v) || 1;
            q.m.userData.cios = (Math.random() * 3) | 0;
            q.m.userData.punch = 1;
            q.m.userData.hak = 0;
            q.m.userData.zw = 0;
            G.drgnij(v, q, 0.75);
            v.kx = ((v.x - q.x) / l) * 1.6;
            v.kz = ((v.z - q.z) / l) * 1.6;
            v.hurt(rnd(4, 10));
          }
        }
      }
    };
  }
}
function rozgon() {
  const { x, z, L } = B;
  const blisko = dist(G.p, B) < 13;
  B = null;
  licz.length = 0;
  S.whistle();
  for (const a of L)
    if (!a.down && !a.dead) {
      pusc(a);
      a.pose.fight = 0;
      a.st = 'flee';
      a.fl = 10;
    }
  toast('„Rozejść się! Tu nie ma na co patrzeć!” Pałki mówią to samo, tylko krócej', 5000);
  if (blisko && !G.p.car) C.setStars(Math.max(2, G.stars));
  else xp('skr', 15);
}
G.bijatyka = () => !!B && dist(G.p, B) < 30;
let gwizd = 0;
export function setupTlum() {
  const q = {
    x: 0,
    z: 0,
    r: 9,
    pri: 2,
    label: () => `Zagadaj gapiów (${T?.L.length || 0})`,
    when: () => !!T && !T.mow && !!T.w && T.L.length > 1 && !G.p.car,
    fn: () => zmyl().catch(() => {})
  };
  G.spots.push(q);
  let w = 0;
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if (T) {
      q.x = T.x;
      q.z = T.z;
      T.t -= dt;
      T.L = T.L.filter(a => !a.dead && !a.down);
      if (T.t < 0) {
        const t = T;
        T = null;
        t.L.forEach(pusc);
      }
    }
    if (B) {
      B.t += dt;
      G.shake = Math.max(G.shake || 0, 0.02);
      if (B.t > 9 && !B.mo) {
        B.mo = 1;
        S.whistle();
        toast('Gwizdki! Milicja biegnie rozganiać');
        for (let i = 0; i < 3; i++) {
          const k = rnd(6.28),
            [x, z] = W.nearFree(B.x + Math.cos(k) * 34, B.z + Math.sin(k) * 34),
            a = C.cop(x, z, {});
          const cel = { x: B.x, z: B.z };
          a.path = W.gridPath(x, z, ...W.nearFree(cel.x, cel.z));
          a.script = (c, d) => {
            if (!B || c.follow(5.4, d)) {
              c.script = null;
              if (B && dist(c, cel) < 9) rozgon();
              if (G.stars) c.hostile = 1;
            }
          };
        }
      }
      if (B && (B.t > 26 || dist(G.p, B) > 90)) rozgon();
    }
    if ((w += dt) < 2) return;
    w = 0;
    const U = s().uraz;
    if (
      U?.length &&
      U[0].d <= s().day &&
      !G.stars &&
      !G.hold &&
      !G.p.indoor &&
      !G.p.car &&
      !G.job &&
      G.etapGry() > 2 &&
      G.time - gwizd > 240 &&
      Math.random() < 0.12
    ) {
      gwizd = G.time;
      const u = U.shift(),
        k = rnd(6.28),
        [x, z] = W.nearFree(G.p.x + Math.cos(k) * 13, G.p.z + Math.sin(k) * 13),
        a = npc(u.o, x, z, u.n, { still: 0, safe: 0, friend: 0, keep: 0, kind: 'gang', hp: 50 });
      a.hostile = 1;
      toast(`${u.n} wraca wyrównać rachunek. Pamięć ma lepszą niż ty`, 5000);
    }
  };
}
