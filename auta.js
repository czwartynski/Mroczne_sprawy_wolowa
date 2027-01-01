// Życie auta: paliwo, wężyk, zamki, kable, wgniecenia, dym, opony, CPN, blacharz, dziupla.
import { stacja, dystrybutor, setupRezerwa } from './rezerwa.js';
import * as THREE from 'three';
import * as W from './world.js';
import { cpn as budkaCpn } from './szyldy.js';
import * as C from './core.js';
import { ask, toast } from './ui.js';
import { S } from './audio.js';
import { POJ } from './pojazdy.js';
import { npc, PL, roadNear } from './city.js';
import { at } from './ulica.js';
import { kable, nalej, takt, kieszen } from './gry.js';
import { lokal, osoba, minie, bylo, raz, robota, oferta, stop } from './zycie.js';
const { G, pickR, clamp, dist, lvl, xp, cash, has, give, rnd } = C,
  s = () => C.s,
  ch = C;
const pal = c => (c.pal ??= c.keep ? 75 : rnd(18, 85));
/* jazda: brak paliwa = pchanie, kapeć ciągnie na bok, zmęczenie rozprasza */
G.autoP = (c, th, st, dt) => {
  if (G.bot || c.m.userData.bez) return [th, st, 1];
  pal(c);
  let k = 1;
  c.pal = Math.max(0, c.pal - (Math.abs(c.v) * dt) / 52 - (th ? dt * 0.02 : 0));
  if (c.pal < 12 && !c.ost) {
    c.ost = 1;
    if (!G.rezerwa) toast('Bak prawie pusty');
  }
  if (c.pal <= 0) {
    if (!c.sucho) {
      c.sucho = 1;
      toast('Koniec benzyny. Zenek Wrona pcha, socjalizm patrzy', 5000);
    }
    k = 0.12;
    if (Math.abs(c.v) > 2.6) th = 0;
  } else c.sucho = c.pal > 12 ? (c.ost = 0) : 0;
  if (c.kola) {
    cegly(c, 0);
    if (!c.kolT) {
      c.kolT = 1;
      toast('Auto bez koła jedzie głównie w dół', 5000);
    }
    st = clamp(st + 0.35, -1, 1);
    if (Math.abs(c.v) > 2.4) th = 0;
    k *= 0.4;
  }
  if (c.flak) {
    st = clamp(st + c.flak * 0.3 * Math.min(1, Math.abs(c.v) / 6), -1, 1);
    if (Math.abs(c.v) > 11) th = 0;
    k *= 0.7;
  }
  if (c.hp < 45) k *= 0.55 + c.hp / 100;
  return [th, st, k];
};
/* wgniecenia: kopia bryły odkształcana w miejscu uderzenia */
const O = new THREE.Vector3();
G.stluczka = (c, f, przod = 1) => {
  if (G.bot || f < 3) return;
  G.halas?.(c.x, c.z, 10 + f * 1.8, 'stluczka', c === G.p.car);
  const u = c.m.userData,
    L = u.L;
  if (!u.body) return;
  const M = c.m.children.filter(
    q => q.isMesh && !q.isInstancedMesh && q !== u.beam && q !== u.roof && q.geometry?.attributes.position && !q.geometry.parameters
  );
  if (!u.wgn) {
    u.wgn = 1;
    u.zg = { 1: 0, [-1]: 0 };
    for (const q of M) q.geometry = q.geometry.clone();
  }
  /* strefa zgniotu: od zderzaka po szybę wszystko się skraca, środek maski staje dęba */
  const mocno = f > 6.5,
    x0 = rnd(-0.6, 0.6),
    g = Math.min(mocno ? clamp((f - 3) * 0.085, 0.3, 0.92) : Math.min((f - 2.5) * 0.022, Math.max(0, 0.16 - u.zg[przod])), 0.95 - u.zg[przod]),
    zc = 0.5,
    z1 = L - u.zg[przod],
    Z = Math.max(0.3, z1 - zc);
  if (g > 0.01) {
    u.zg[przod] += g;
    for (const q of M) {
      const P = q.geometry.attributes.position;
      for (let i = 0; i < P.count; i++) {
        O.fromBufferAttribute(P, i);
        const z = O.z * przod;
        if (z < zc) continue;
        const k = clamp((z - zc) / Z, 0, 1),
          s = 1 - Math.min(0.45, Math.abs(O.x - x0) * 0.3),
          D = g * k * s,
          h = Math.max(0, O.y - 0.5),
          fa = Math.sin(k * 3.1416);
        P.setXYZ(
          i,
          O.x * (1 + fa * g * 0.1) + Math.sin(z * 19 + O.y * 11) * D * 0.1,
          O.y + fa * g * h * 0.75 * s + Math.sin(O.x * 9 + z * 15) * D * 0.13 - k * g * h * 0.22,
          przod * (z - D)
        );
      }
      P.needsUpdate = true;
      q.geometry.computeVertexNormals();
      q.geometry.computeBoundingSphere();
    }
    if (mocno)
      for (const w of u.wheels)
        if (w.userData.f === przod > 0) {
          const s = Math.sign(w.position.x) === Math.sign(x0) ? 1 : 0.35;
          w.position.z -= przod * g * 0.32 * s;
          w.rotation.z += Math.sign(w.position.x) * g * 0.42 * s;
        }
    if (przod > 0) {
      c.skr = (c.skr || 0) + g * 0.85;
      const X = c.x + Math.sin(c.yaw) * g * 0.8,
        Y = c.z + Math.cos(c.yaw) * g * 0.8;
      if (!c.hit(X, Y, c.yaw)) {
        c.x = X;
        c.z = Y;
      }
    }
  }
  if (!mocno) return;
  odlamki(c, f, przod);
  if (przod > 0) {
    u.front.visible = false;
    if (!u.lampa) {
      u.lampa = 1;
      if (c === G.p.car) toast('Reflektory poszły spać');
    }
  }
  if ((f > 9 || c.hp < 50) && u.glass) u.glass.visible = false;
  if (f > 10 && !c.flak && przod > 0) c.flak = x0 > 0 ? 1 : -1;
  for (let i = 0; i < 9; i++) para(c, przod, '#d9d6d0');
  if (c.hp <= 0 && f > 11 && !c.ogien) {
    c.ogien = 24;
    if (c === G.p.car) toast('Auto się pali! Wysiadaj!', 5000);
  }
};
/* odłamki: lakier, chrom, szkło i kołpak, który zawsze ucieka najdalej */
const ODL = [],
  oG = new THREE.TetrahedronGeometry(0.09),
  pG = new THREE.BoxGeometry(0.5, 0.02, 0.3),
  kG = new THREE.CylinderGeometry(0.15, 0.15, 0.03, 14),
  chrM = new THREE.MeshStandardMaterial({ color: '#c8ccd0', metalness: 0.9, roughness: 0.25 }),
  szM = new THREE.MeshStandardMaterial({ color: '#bcd6da', roughness: 0.1, transparent: true, opacity: 0.7 });
function odlamki(c, f, przod) {
  const S1 = Math.sin(c.yaw) * przod,
    C1 = Math.cos(c.yaw) * przod,
    l = c.m.userData.L * 0.7,
    lak = new THREE.MeshStandardMaterial({ color: c.color || c.m.userData.color || '#444', roughness: 0.5 }),
    n = Math.min(26, (6 + f * 1.3) | 0);
  for (let i = 0; i < n; i++) {
    const kol = i === 0,
      m = new THREE.Mesh(kol ? kG : i < 4 ? pG : oG, kol ? chrM : i < 4 ? lak : [chrM, szM, szM, lak][i % 4]);
    m.position.set(c.x + S1 * l + rnd(-0.7, 0.7), rnd(0.4, 1.1), c.z + C1 * l + rnd(-0.7, 0.7));
    m.scale.setScalar(i < 4 ? rnd(0.7, 1.1) : rnd(0.35, 1.2));
    m.castShadow = i < 8;
    C.scene.add(m);
    const v = rnd(1.5, 4.5) * (kol ? 1.7 : 1),
      a = rnd(0, 6.28);
    ODL.push({ m, x: -S1 * 2 + Math.cos(a) * v, y: rnd(1.5, 4.5), z: -C1 * 2 + Math.sin(a) * v, r: rnd(-9, 9), t: 0 });
  }
  while (ODL.length > 90) C.scene.remove(ODL.shift().m);
}
function para(c, przod, kol, og) {
  if (DYM.length > 60) return;
  const q = new THREE.Sprite(dymM()),
    L = c.m.userData.L * 0.6 * przod;
  q.material.color.set(kol);
  if (og) q.material.blending = THREE.AdditiveBlending;
  q.position.set(c.x + Math.sin(c.yaw) * L + rnd(-0.5, 0.5), rnd(0.7, 1.1), c.z + Math.cos(c.yaw) * L + rnd(-0.5, 0.5));
  q.scale.setScalar(0.3);
  C.scene.add(q);
  DYM.push({ s: q, t: og ? 0.5 : rnd(0, 0.6), og });
}
function napraw(c) {
  const { type } = c,
    m = c.m;
  const k = G.nowyM(type, c.color);
  C.scene.remove(m);
  c.m = k;
  k.position.copy(m.position);
  k.rotation.copy(m.rotation);
  C.scene.add(k);
  c.hp = 100;
  c.usz = null;
  c.oskT = 0;
  c.sw = undefined;
  c.flak = 0;
  c.brk = 0;
  c.kola = 0;
  c.ceg = null;
  c.skr = 0;
  c.ogien = 0;
}
/* koła: zdjęte znika z modelu, pod osią zostają cegły */
const CEG = new THREE.BoxGeometry(0.26, 0.3, 0.4),
  cegM = new THREE.MeshStandardMaterial({ color: '#7a3a2a', roughness: 0.95 }),
  stopM = () => stop('mech');
function cegly(c, on, w) {
  if (on) {
    const m = new THREE.Mesh(CEG, cegM);
    m.position.set(w.position.x * 0.82, 0.15, w.position.z);
    m.castShadow = true;
    c.m.add(m);
    (c.ceg ||= []).push(m);
  } else if (c.ceg) {
    for (const m of c.ceg) c.m.remove(m);
    c.ceg = null;
  }
}
function zdejmij(c) {
  const w = c.m.userData.wheels.find(w => w.scale.x > 0.5);
  if (!w || c.m.userData.bez) return false;
  w.scale.setScalar(0.001);
  c.kola = (c.kola || 0) + 1;
  cegly(c, 1, w);
  return true;
}
function zaloz(c) {
  const w = c.m.userData.wheels.find(w => w.scale.x < 0.5);
  if (!w) return;
  w.scale.setScalar(1);
  c.kola--;
  c.kolT = 0;
  if (!c.kola) cegly(c, 0);
}
/* kto patrzy: milicja z 30 m, przechodnie z 16 m, o ile nic nie zasłania */
const patrzy = c => {
  const L = G.actors.filter(
    a => !a.down && !a.inCar && !a.friend && !a.lubi && a.kind !== 'gang' && dist(a, c) < (a.kind === 'mo' ? 30 : 16) && W.los(a.x, a.z, c.x, c.z)
  );
  return { mo: L.find(a => a.kind === 'mo'), n: L.filter(a => a.kind === 'ped').length };
};
const ryzyko = (c, bl = 0) => {
  const q = patrzy(c),
    noc = s().t > 1320 || s().t < 300;
  return clamp((c.type === 'mo' ? 0.3 : 0.16) + (q.mo ? 0.5 : 0) + q.n * 0.1 + bl * 0.09 - (noc ? 0.1 : 0) - lvl('skr') * 0.03 - stopM() * 0.03, 0.04, 0.95);
};
async function kradnijKolo(c) {
  const mo = c.type === 'mo',
    g = await takt(
      'Cztery śruby',
      mo
        ? 'Każda śruba ma numer służbowy. Obracaj, gdy znacznik jest w jasnym polu.'
        : 'Obracaj klucz, gdy znacznik jest w jasnym polu. Zgrzyt słychać na pół ulicy.',
      8,
      0.12 + stopM() * 0.025,
      1.9,
      ['kolo', { typ: c.type, kolor: c.color }]
    ),
    bl = 8 - (g.traf ?? (g.ok ? 7 : 4));
  if (bl > 3) G.halas?.(c.x, c.z, 12 + bl * 1.5, 'krzyk');
  if (!c.owned && Math.random() < ryzyko(c, bl)) return nakryty(c);
  if (!g.ok) {
    toast('Śruba zapieczona. Klucz się ślizga, kostki krwawią');
    return;
  }
  zdejmij(c);
  give(mo ? 'kolomo' : 'opona');
  S.thud();
  xp('wlam', mo ? 18 : 10);
  xp('skr', 5);
  await minie(6);
  if (c.owned) return void toast('Koło zdjęte. Własne, więc bez dreszczyku');
  if (!c.owned) G.zdarz?.(mo ? 'kolmo' : 'kolo');
  if (mo) s().fl.kolmo = s().day;
  s().zyc.kola = (s().zyc.kola || 0) + 1;
  toast(
    c.kola > 3
      ? 'Auto stoi na cegłach. Wygląda, jakby zawsze tu stało'
      : mo
        ? 'Władza straciła oparcie. W zamian zostawiasz cegłę'
        : pickR(['Koło pod pachą, cegła pod osią. Uczciwa wymiana', 'Jedno koło mniej, jedna cegła więcej. Bilans się zgadza']),
    4500
  );
}
/* wpadka: najpierw pała, potem rozmowa; milicja, telefon albo cela */
async function nakryty(c) {
  const mo = c.type === 'mo' || !!patrzy(c).mo,
    bije = !mo && Math.random() < 0.5,
    o = mo ? C.MO : { coat: '#d8cdb4', hat: 'none', must: 1, fat: 1.25, long: 0, age: 0.5 },
    k = { o, name: mo ? 'Milicjant' : 'Właściciel w piżamie' };
  S.whistle();
  await C.comic([
    {
      s: {
        p: [c.x, c.z],
        e: [2.6, 1.5, 3.4],
        l: [0, 1, 0],
        a: [
          { o: C.LOOKS[s().look], x: -0.4, z: 0.9, r: 1.4, pose: { crouch: 1 } },
          { o, x: 0.75, z: 1.1, r: -1.5, pose: { fight: 1 } }
        ]
      },
      say: mo ? 'Obywatel coś zgubił czy coś znalazł?' : 'Halo! To moje koło! Spłacam je od wiosny!'
    }
  ]);
  S.punch?.();
  C.damage(Math.min(mo ? 24 : 16, Math.max(0, G.p.hp - 5)));
  toast(mo ? 'Pała. Regulaminowa, z rozbiegu' : 'Sztachetą przez plecy. Drewno krajowe, sosna', 4000);
  const kr = mo ? 180 : 90,
    r = await ask(
      k.name,
      mo
        ? 'To była uwaga ustna. Pisemna boli bardziej.'
        : bije
          ? 'Osiem lat na nią odkładałem! Osiem! Kładź koło albo ja położę ciebie!'
          : 'Ludzie! Złodziej! Halina, dzwoń po milicję! Halina!',
      [
        { t: 'Wiej z kluczem w ręku', s: `${Math.round(clamp(0.4 + lvl('skr') * 0.1, 0.1, 0.9) * 100)}%, bez koła` },
        { t: `Zapłać za milczenie, ${kr} zł`, off: s().money < kr },
        {
          t: 'Powiedz, że sprawdzasz, czy dokręcone',
          s: `${Math.round(clamp(0.25 + lvl('gadka') * 0.1 + stopM() * 0.08, 0.1, 0.9) * 100)}%, mechanikom wierzą`
        },
        { t: 'Oddaj klucz i ręce', s: mo ? 'dwa dni w celi' : 'milicja i tak już jedzie' },
        ...(mo ? [] : [{ t: 'Rzuć klucz i podnieś pięści', s: 'on też walczy, i to o swoje' }])
      ],
      k
    );
  let ok = r === 1;
  if (r === 0) ok = Math.random() < 0.4 + lvl('skr') * 0.1;
  if (r === 1) cash(-kr, 'za milczenie');
  if (r === 2) {
    ok = Math.random() < 0.25 + lvl('gadka') * 0.1 + stopM() * 0.08;
    if (ok) xp('gadka', 20);
  }
  if (ok) return void toast(['Uciekłeś. Koło zostało, godność prawie', 'Nic nie było. Nawet koła', 'Uwierzył. Prosi, żebyś zajrzał jeszcze do hamulców'][r]);
  if (!mo && (r === 4 || (bije && r !== 3))) return wlasciciel(c, o, 1);
  give('kluczkol', -1);
  s().town -= 2;
  if (r === 0) C.damage(Math.min(14, Math.max(0, G.p.hp - 5)));
  if (mo && G.odsiadka && !G.story?.nomo && !G.job) {
    toast('Klucz do dowodów, ty do celi');
    return void setTimeout(() => G.odsiadka(2), 300);
  }
  if (!mo) return wlasciciel(c, o, 0);
  toast('Klucz przepadł, gwizdek słychać w całym mieście', 4500);
  C.setStars(Math.max(G.stars, 2));
}
/* przechodnie: odważni stają po stronie właściciela, reszta patrzy albo dzwoni; lubianemu miasto odpuszcza */
function przechodnie(c) {
  const L = G.actors
    .filter(a => a.kind === 'ped' && !a.lubi && !a.down && !a.keep && !a.friend && !a.script && a.st !== 'fight' && dist(a, c) < 24)
    .sort((a, b) => dist(a, c) - dist(b, c));
  if (!L.length) return;
  let n = 0,
    tel = null;
  const lub = s().town / 100;
  for (const a of L) {
    const x = Math.random();
    if (n < 2 && a.nerve > 0.5 && x < 0.55 - lub * 0.5) {
      a.st = 'fight';
      n++;
    } else if (!tel && x < 0.75 - lub * 0.6) tel = a;
  }
  if (n) toast(n > 1 ? 'Dwóch przechodniów staje po stronie właściciela' : `${L.find(a => a.st === 'fight').name} staje po stronie właściciela`, 4500);
  if (tel) {
    tel.st = 'flee';
    tel.fl = 9;
    setTimeout(() => toast(`${tel.name} biegnie do budki: „Milicja? Kradną koła!”`, 4500), n ? 1800 : 0);
    setTimeout(() => {
      if (!tel.down) C.setStars(Math.max(G.stars, 2));
    }, 9000);
  } else if (!n) toast('Przechodnie oglądają wystawę. W sklepie, w którym nic nie ma', 4500);
}
/* właściciel wybiega na ulicę: bije się o swoje albo krzyczy, aż ktoś się dodzwoni */
function wlasciciel(c, o, bije) {
  const a = npc(o, c.x + 1.6, c.z + 1.8, 'Właściciel auta', { still: 0, safe: 0, friend: 0, keep: 0, kind: 'gang', hp: 85 });
  let koniec = 0;
  przechodnie(c);
  a.onko = () => {
    koniec = 1;
    s().town -= 3;
    toast('Leży obok swojego koła. Miasto to zapamięta', 4500);
    G.halas?.(a.x, a.z, 20, 'krzyk');
  };
  if (bije) {
    a.hostile = 1;
    toast('Właściciel walczy o swoje! Bij (F) albo uciekaj', 4500);
  } else {
    a.script = q => {
      q.v = 0;
      q.yaw = Math.atan2(G.p.x - q.x, G.p.z - q.z);
      q.pose.talk = 1;
    };
    G.krzyk?.(a);
  }
  setTimeout(
    () => {
      if (koniec || a.dead || a.down) return;
      if (bije && dist(a, G.p) < 25) G.krzyk?.(a, '„Bije się! Złodziej się bije!”');
      else toast('Żona właściciela dodzwoniła się na komendę');
      C.setStars(Math.max(G.stars, bije ? 1 : 2));
    },
    bije ? 14000 : 7000
  );
  setTimeout(() => {
    if (!a.dead) a.kill();
  }, 60000);
}
/* kradzież */
G.kradnij = async c => {
  if (G.bot) return C.enterCar(c);
  const wi = has('wytrych'),
    dr = has('drut'),
    mo = c.type === 'mo';
  let r;
  try {
    r = await ask(
      mo ? 'Radiowóz' : 'Zamknięte auto',
      mo
        ? 'Milicyjna Warszawa. W środku czapka, kanapka i dużo paragrafów.'
        : pickR(['Właściciel zamknął, sprawdził dwa razy i poszedł spać. Porządny człowiek. Szkoda.', 'Na tylnej szybie kartka: „Nic tu nie ma”. Czyli jest.']),
      [
        { t: 'Wytrychem, po cichu', off: !wi, s: wi ? '' : 'nie masz' },
        { t: 'Drutem przez uszczelkę', off: !dr, s: dr ? `${Math.round((0.4 + lvl('wlam') * 0.12) * 100)}%, drut może się złamać` : 'nie masz' },
        { t: 'Wybij szybę', s: 'szybko i głośno' },
        'Zostaw'
      ]
    );
  } catch {
    return;
  }
  if (r === 3) return;
  if (r === 1 && Math.random() > 0.4 + lvl('wlam') * 0.12) {
    give('drut', -1);
    toast('Drut został w drzwiach jako pamiątka');
    xp('wlam', 3);
    return;
  }
  if (r === 2) {
    S.crash(0.5);
    if (c.m.userData.glass) c.m.userData.glass.visible = false;
    G.halas?.(c.x, c.z, 27, 'szyba');
    C.crime(1, c.x, c.z, 'włamanie do auta');
  } else xp('wlam', 6);
  c.locked = 0;
  C.enterCar(c);
  c.owned = 0;
  c.kabl = 1;
  const ok = await kable(lvl('wlam') + (s().znaj?.iskra === 1 ? 4 : 0), mo ? 10 : 13);
  if (!ok) {
    G.halas?.(c.x, c.z, 32, 'klakson');
    toast('Zamiast silnika odpala klakson');
    C.exitCar(1);
    C.crime(1, c.x, c.z, 'włamanie do auta');
    return;
  }
  c.owned = 1;
  c.krad = 1;
  xp('wlam', 14);
  xp('jazda', 5);
  S.tick();
  toast('Silnik mruczy. Kable też, ale ciszej');
};
/* kucnij przy aucie: majsterkowanie */
G.autoOpcje = (c, d, L) => {
  const w = c.owned && (c.hp < 65 || G.krzywe?.(c) || c.flak || c.kola || pal(c) < 10) && !c.keep;
  if (c.nouse || c.m.userData.bez || !(G.p.cr || (w && !G.p.car))) return;
  L.push({ d: G.p.cr ? d - 0.6 : d + 0.7, x: c.x, z: c.z, label: 'Majstruj przy aucie', fn: () => majstruj(c).catch(() => {}) });
};
async function majstruj(c) {
  const cu = !c.owned,
    os = has('szydlo') ? 'szydlo' : has('scyzoryk') ? 'scyzoryk' : null;
  const r = await ask(
    C.ui?.x || 'Przy aucie',
    `${c.type === 'mo' ? 'Radiowóz. ' : ''}Bak: ${pal(c) | 0}%. Stan: ${Math.max(0, c.hp) | 0}%.${c.flak ? ' Kapeć.' : ''}`,
    [
      {
        t: 'Spuść paliwo wężykiem',
        off: !has('wezyk') || !has('kanister') || c.pal < 15,
        s: !has('wezyk') || !has('kanister') ? 'potrzebny wężyk i pusty kanister' : c.pal < 15 ? 'bak pusty' : ''
      },
      { t: 'Przebij oponę', off: !os || c.flak, s: os ? (c.type === 'mo' ? 'pościg będzie krótszy' : '') : 'potrzebne szydło albo scyzoryk' },
      { t: 'Wlej paliwo z kanistra', off: !has('paliwo') },
      { t: 'Napraw silnik i blachy', off: !has('narzedzia') || c.hp > 90, s: has('narzedzia') ? '' : 'potrzebne narzędzia' },
      { t: 'Zmień koło', off: (!has('opona') && !has('kolomo')) || (!c.flak && !c.kola), s: c.kola ? `brakuje: ${c.kola}` : '' },
      {
        t: 'Odkręć koło',
        off: !has('kluczkol') || (c.kola || 0) > 3 || Math.abs(c.v || 0) > 0.5,
        s: !has('kluczkol')
          ? 'potrzebny klucz do kół, ma go mechanik Tłok'
          : c.kola > 3
            ? 'zostały cegły'
            : c.owned
              ? ''
              : `ryzyko wpadki ${Math.round(ryzyko(c) * 100)}%`
      },
      {
        t: 'Wyprostuj półoś',
        off: !G.krzywe?.(c) || !has('narzedzia') || !stopM(),
        s: !G.krzywe?.(c) ? 'zawieszenie całe' : !stopM() ? 'najpierw naucz się fachu u Tłoka' : has('narzedzia') ? '' : 'potrzebne narzędzia'
      },
      'Zostaw'
    ]
  );
  if (r === 6) return (await import('./ruch.js')).wyprostuj(c, 0);
  if (r === 5) return kradnijKolo(c);
  if (r === 0) {
    if (!(await nalej(2, lvl('wlam')))) {
      toast('Benzyna w butach, w kanistrze powietrze');
      G.halas?.(c.x, c.z, 13, 'krzyk');
      return;
    }
    c.pal -= 28;
    if (c.pal < 0) c.pal = 0;
    give('kanister', -1);
    give('paliwo');
    xp('skr', 12);
    if (cu) C.crime(1, c.x, c.z, 'kradzież paliwa');
  }
  if (r === 1) {
    c.flak = Math.random() < 0.5 ? 1 : -1;
    S.tick();
    toast(c.type === 'mo' ? 'Psss. Władza traci ciśnienie' : 'Psss.');
    xp('skr', 10);
    if (c.type === 'mo') s().fl.flakmo = s().day;
    if (cu) C.crime(c.type === 'mo' ? 2 : 1, c.x, c.z, 'przebita opona');
  }
  if (r === 2) {
    give('paliwo', -1);
    give('kanister');
    c.pal = Math.min(100, c.pal + 30);
    c.sucho = 0;
    toast('Bak pełniejszy, sumienie bez zmian');
  }
  if (r === 3) {
    await minie(45);
    if (c.usz) for (const k of ['p', 't', 'l', 'r']) c.usz[k] *= 0.4;
    c.hp = Math.min(100, c.hp + 25 + lvl('wlam') * 9 + stopM() * 8);
    c.brk = 0;
    xp('wlam', 12);
    toast('Trzyma się. Głównie z grzeczności');
  }
  if (r === 4) {
    give(has('opona') ? 'opona' : 'kolomo', -1);
    await minie(15 - stopM() * 3);
    if (c.kola) zaloz(c);
    else c.flak = 0;
  }
}
/* ---------- miejsca ---------- */
const DYM = [];
const dymM = () => new THREE.SpriteMaterial({ map: dymT(), transparent: true, depthWrite: false, opacity: 0.5, color: '#55524e' });
let dT;
const dymT = () => {
  if (dT) return dT;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,.9)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return (dT = new THREE.CanvasTexture(c));
};
/* klakson: ludzie odskakują, auto z przodu rusza, w nocy budzą się okna, a milicja nie lubi koncertów */
let klT = -9,
  klL = [],
  klO = 0;
function klakson() {
  const c = G.p.car;
  if (!c || G.time - klT < 0.3) return;
  klT = G.time;
  S.klakson(c.type);
  const F = [Math.sin(c.yaw), Math.cos(c.yaw)],
    przed = (o, R, w) => {
      const x = o.x - c.x,
        z = o.z - c.z,
        f = x * F[0] + z * F[1];
      return f > 0 && f < R && Math.abs(x * F[1] - z * F[0]) < w;
    };
  for (const a of G.actors)
    if (a.kind === 'ped' && a.st === 'walk' && !a.down && !a.keep && !a.friend && !a.script && przed(a, 24, 3.4)) {
      C.wBok(a, c, 1.1);
      a.uT = 0;
    }
  for (const o of G.cars)
    if (o !== c && o.ai === 'traffic' && !o.keep && przed(o, 20, 3)) {
      o.sp = (o.m.userData.sp || 10) * 1.5;
      o.spT = G.time + 4;
    }
  klL = klL.filter(t => G.time - t < 14);
  klL.push(G.time);
  const noc = s().t > 1320 || s().t < 300;
  if (noc) G.halas?.(c.x, c.z, 24, 'klakson');
  if (klL.length > 6) {
    klL = [];
    if (!G.stars && G.actors.some(a => a.kind === 'mo' && !a.down && dist(a, c) < 32)) {
      const k = Math.min(20, Math.floor(s().money));
      if (k) cash(-k, 'koncert bez zezwolenia');
      toast('Milicjant wypisuje mandat. W rubryce „utwór” wpisał „chaos”', 4500);
    } else toast(pickR(['Ktoś z okna prosi o bis. Ironicznie', 'Klakson działa. Miasto już wie', 'Pies z sąsiedniej ulicy dołącza w drugim głosie']));
  }
}
C.KEYS.KeyH = klakson;
/* kogut: w taksówce gaśnie napis, w radiowozie i karetce włącza się sygnał */
C.KEYS.KeyL = () => {
  const c = G.p.car,
    u = c?.m.userData;
  if (!u?.roof && c?.type !== 'straz') return c && toast('To auto nie ma koguta. Czasem ma ptaki');
  S.click();
  if (c.type === 'taxi') {
    c.zgas = c.zgas ? 0 : 1;
    toast(c.zgas ? 'Kogut zgaszony. Jesteś zwykłą Warszawą w kratkę' : 'Kogut świeci. Wolna taksówka, wolny człowiek');
  } else {
    c.siren = c.siren ? 0 : 1;
    c.recz = c.siren;
    toast(c.siren ? 'Sygnał włączony. Wszyscy myślą, że wiesz, dokąd jedziesz' : 'Sygnał wyłączony');
  }
  koguty();
};
function koguty() {
  for (const c of G.cars) {
    const u = c.m.userData;
    if (c.type === 'taxi' && u.roof && (u.zg_ || 0) !== (c.zgas || 0)) {
      u.zg_ = c.zgas;
      u.roof.material.color.setRGB(...(c.zgas ? [0.07, 0.065, 0.055] : [1.8, 1.1, 0.35]));
    }
    if (c.recz && c !== G.p.car) {
      c.recz = 0;
      c.siren = 0;
    }
  }
}
/* kierowca, któremu coś stoi na drodze, trąbi */
function trabia() {
  for (const c of G.cars) {
    if (c.spT && G.time > c.spT) {
      c.sp = 0;
      c.spT = 0;
    }
    if (c.ai !== 'traffic' || !(c.blk > 1.1) || G.time < (c.klN || 0) || G.time < klO) continue;
    const d = dist(c, G.p);
    if (d > 55 || G.p.indoor) continue;
    c.klN = G.time + rnd(3, 7);
    klO = G.time + 0.8;
    const v = Math.min(0.8, 7 / (d + 4)),
      typ = c.type;
    S.klakson(typ, v, 0.22);
    if (c.blk > 4) setTimeout(() => S.klakson(typ, v, 0.6), 330);
  }
}
export function setupAuta() {
  const punkt = (p, o) => {
      const [q] = roadNear(p.x, p.z);
      G.spots.push({
        x: q[0],
        z: q[1],
        r: 5,
        car: 1,
        ...o,
        fn: async () => {
          try {
            await o.fn(G.p.car);
          } catch {}
        }
      });
      return q;
    },
    brak = t => () => toast(t);
  const cpn = {
      icon: 'C',
      name: 'CPN: benzyna',
      ic: '#ffb24a',
      label: 'CPN: podjedź autem',
      fn: async c => {
        if (c?.m.userData.bez)
          return brak(c.type === 'rower' ? '„Do roweru? Panu to ja naleję najwyżej herbaty.”' : '„Kobyła na niebieską nie pojedzie. Próbowali.”')();
        if (!c) return brak('Do kanistra też leją. Podejdź do pana Rysia')();
        const b = 100 - pal(c),
          k = Math.ceil(b * 0.9),
          r = await ask(
            'Pan Rysio z CPN',
            'Żółta czy niebieska? Obie są z tej samej beczki, ale pytać trzeba.',
            [{ t: `Do pełna, ${k} zł`, off: s().money < k || b < 2 }, { t: 'Za dwadzieścia', off: s().money < 20 || b < 2 }, 'Tylko szyby'],
            { o: { coat: '#c98a2a', hat: 'kaszkiet', must: 1, long: 0 } }
          );
        if (r === 0) {
          cash(-k, 'benzyna');
          c.pal = 100;
        }
        if (r === 1) {
          cash(-20, 'benzyna');
          c.pal = Math.min(100, c.pal + 23);
        }
      }
    },
    cp = punkt({ x: 262, z: 96 }, { ...cpn });
  /* druga stacja po stronie dworca */ const c2 = punkt({ x: -395, z: 300 }, { ...cpn, name: 'CPN przy dworcu: benzyna' });
  for (const [q, n] of [
    [cp, 'CPN'],
    [c2, 'CPN przy dworcu']
  ]) {
    stacja(q, n);
    {
      const y = roadNear(...q)[1];
      budkaCpn(q, y, dystrybutor(q, y));
    }
  }
  setupRezerwa();
  osoba(
    'Pan Rysio',
    { coat: '#c98a2a', hat: 'kaszkiet', must: 1, long: 0 },
    { x: cp[0] + 5, z: cp[1] + 4 },
    {
      fn: async a => {
        const r = await ask(
          a.name,
          'Auto można mieć albo nie mieć, ale kanister mieć trzeba.',
          [
            { t: 'Napełnij kanister, 28 zł', off: !has('kanister') || s().money < 28 },
            { t: 'Kup kanister, 40 zł', off: s().money < 40 },
            { t: 'Kup wężyk, 8 zł', off: s().money < 8, s: 'do akwarium' },
            { t: 'Koło zapasowe, 70 zł', off: s().money < 70 },
            { t: 'Narzędzia, 85 zł', off: s().money < 85 || has('narzedzia') },
            'Nic'
          ],
          a
        );
        if (r === 0) {
          cash(-28);
          give('kanister', -1);
          give('paliwo');
        }
        [
          [1, 40, 'kanister'],
          [2, 8, 'wezyk'],
          [3, 70, 'opona'],
          [4, 85, 'narzedzia']
        ].forEach(([i, k, q]) => {
          if (r === i) {
            cash(-k);
            give(q);
          }
        });
      }
    }
  );
  punkt(
    { x: 300, z: 150 },
    {
      icon: 'W',
      name: 'Blacharz Kazik',
      ic: '#ffb24a',
      label: 'Blacharz Kazik',
      fn: async c => {
        if (!c) return brak('Blacharz ogląda tylko to, co przyjechało')();
        const k = Math.round((100 - Math.max(0, c.hp)) * 2.2 + (c.flak ? 40 : 0) + (c.kola || 0) * 60 + (G.krzywe?.(c) ? 45 : 0) + 15),
          wid = G.stars && G.time - G.seen < 4,
          r = await ask(
            'Blacharz Kazik',
            'Pan w to wjechał czy to wjechało w pana? Pytam do rachunku.',
            [
              { t: `Wyklep i załataj, ${k} zł`, off: s().money < k },
              { t: 'Przemaluj na inny kolor, 120 zł', off: s().money < 120 || c.type === 'mo', s: 'milicja szuka tamtego koloru' },
              'Pojeżdżę z charakterem'
            ],
            { o: { coat: '#33465a', hat: 'kaszkiet', long: 0, fat: 1.2 } }
          );
        if (r === 0) {
          cash(-k, 'blacharz');
          await minie(50);
          napraw(c);
        }
        if (r === 1) {
          cash(-120, 'lakiernik');
          await minie(90);
          c.color = pickR(['#5a1c1c', '#1f3a2a', '#c9bd98', '#24384e', '#4a4a48']);
          const h = c.hp,
            f = c.flak,
            kb = c.kola || 0;
          napraw(c);
          c.hp = h;
          c.flak = f;
          for (let i = 0; i < kb; i++) zdejmij(c);
          c.krad = 0;
          if (G.stars && !wid) {
            C.setStars(0);
            toast('Szukają poprzedniego koloru. Powodzenia im');
          }
        }
      }
    }
  );
  punkt(W.places.mlyn.door, {
    icon: '$',
    name: 'Dziupla przy młynie',
    ic: '#ff8a7a',
    label: 'Dziupla: sprzedaj auto',
    fn: async c => {
      if (!c) return brak('Bez auta nie ma o czym gadać')();
      if (c.keep) return toast('Tego auta nie sprzedasz, jeszcze się przyda');
      const k = Math.round(
        ({ syrena: 260, warszawa: 320, taxi: 340, nysa: 300, mo: 620, sanit: 380 }[c.type] || POJ[c.type]?.cena || 250) *
          clamp(c.hp / 100, 0.2, 1) *
          (1 - (c.kola || 0) * 0.15) *
          (bylo('dziupla') ? 0.6 : 1)
      );
      if (
        (await ask(
          'Pani Jadzia z dziupli',
          c.type === 'mo' ? 'Radiowóz? Synku, ja takie rzeczy biorę, ale najpierw siadam.' : 'Ładny. Szkoda, że go nigdy nie było.',
          [`Sprzedaj, ${k} zł`, 'Szkoda mi go'],
          { o: { woman: 1, coat: '#5a5048', hat: 'chusta', scarf: '#8a3a2a', age: 0.8 } }
        )) === 0
      ) {
        raz('dziupla', 99);
        C.exitCar(1);
        c.kill();
        cash(k, 'auto, którego nie było');
        s().town -= 1;
        xp('jazda', 10);
      }
    }
  });
  /* mechanik: nauka fachu, klucz do kół, skup */
  {
    const [q] = roadNear(300, 150);
    osoba(
      'Mechanik Tłok',
      { coat: '#3a4a3a', hat: 'kaszkiet', must: 1, long: 0, age: 0.6 },
      { x: q[0] + 6, z: q[1] + 5 },
      {
        icon: 'Ś',
        name: 'Mechanik Tłok: fach i koła',
        ic: '#ffb24a',
        when: () => !G.hold && s().t > 360 && s().t < 1260,
        fn: async a => {
          const krz = G.cars.find(c => c.owned && dist(c, a) < 26 && G.krzywe?.(c)),
            kPol = stopM() ? 25 : 45,
            n = s().inv.opona || 0,
            m = s().inv.kolomo || 0,
            kl = has('kluczkol'),
            r = await oferta(
              a,
              'mech',
              stopM()
                ? 'Silnik to prosta rzecz. Albo chodzi, albo ty chodzisz. Fartuch wisi.'
                : 'Nauczę cię fachu. Zaczniesz od kół, bo są okrągłe i trudno pomylić strony.',
              'Dokręcaj koła i słuchaj Tłoka',
              [
                { t: 'Kup klucz do kół, 60 zł', off: kl || s().money < 60, s: kl ? 'już masz' : '' },
                { t: 'Zwędź klucz, kiedy Tłok leży pod autem', off: kl, s: 'widać mu tylko buty' },
                { t: `Sprzedaj koła (${n + m})`, off: !(n + m), s: `45 zł sztuka${m ? ', z radiowozu 90' : ''}` },
                { t: `Wyprostuj półoś w moim aucie, ${kPol} zł`, off: !krz || s().money < kPol, s: krz ? '' : 'podjedź uszkodzonym autem' }
              ]
            );
          if (r === 4) return (await import('./ruch.js')).wyprostuj(krz, kPol);
          if (r === 0)
            await robota(
              'mech',
              42,
              async u =>
                (
                  await takt('Dokręcanie', 'Dokręć śrubę, gdy znacznik jest w jasnym polu.', 9, 0.13 + u * 0.012, 1.7 + stopM() * 0.2, [
                    'kolo',
                    { typ: 'warszawa' }
                  ])
                ).ok,
              'wlam',
              12
            );
          if (r === 1) {
            cash(-60, 'klucz do kół');
            give('kluczkol');
          }
          if (r === 2) {
            if (await kieszen(lvl('skr'), 11, 'klucz', 'Skrzynka Tłoka')) {
              give('kluczkol');
              xp('skr', 15);
              toast('Klucz w rękawie. Tłok spod auta prosi o klucz');
            } else {
              C.damage(Math.min(12, Math.max(0, G.p.hp - 5)));
              s().town -= 1;
              await ask(a.name, 'To był klucz trzynastka. Po plecach. Następna będzie dwudziestka czwórka.', ['Zrozumiałem numerację'], a);
            }
          }
          if (r === 3) {
            cash(n * 45 + m * 90, 'koła z drugiej ręki');
            if (n) give('opona', -n);
            if (m) give('kolomo', -m);
            xp('gadka', 6);
            await ask(
              a.name,
              m ? 'O, z pieczątką. Pieczątkę się zeszlifuje, a milicja kupi je ode mnie w piątek.' : 'Nie pytam skąd. Pytam, czy będzie czwarte do kompletu.',
              ['Będzie'],
              a
            );
          }
        }
      }
    );
  }
  /* radiowóz pod komendą */
  const kr = roadNear(W.places.komenda.door.x + 9, W.places.komenda.door.z),
    stoi = () => {
      const c = new C.Car('mo', kr[0][0], kr[0][1], kr[1], { keep: 1, parked: 1, locked: 1, wart: 1 });
      return c;
    };
  let rad = null;
  let w = 0;
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    for (let i = DYM.length; i--;) {
      const d = DYM[i];
      d.t += dt;
      d.s.position.y += dt * 1.1;
      d.s.position.x += dt * 0.3;
      d.s.scale.setScalar(0.4 + d.t * 1.1);
      d.s.material.opacity = (d.og ? 0.8 : 0.45) * (1 - d.t / 1.9);
      if (d.t > 1.9) {
        C.scene.remove(d.s);
        d.s.material.dispose();
        DYM.splice(i, 1);
      }
    }
    for (let i = ODL.length; i--;) {
      const o = ODL[i],
        q = o.m.position;
      o.t += dt;
      if (o.t > 40) {
        C.scene.remove(o.m);
        ODL.splice(i, 1);
        continue;
      }
      if (o.st) continue;
      o.y -= 9.8 * dt;
      const X = q.x + o.x * dt,
        Y = q.z + o.z * dt;
      if (W.solidAt(X, Y)) {
        o.x *= -0.4;
        o.z *= -0.4;
      } else {
        q.x = X;
        q.z = Y;
      }
      q.y += o.y * dt;
      o.m.rotation.x += o.r * dt;
      o.m.rotation.z += o.r * 0.7 * dt;
      if (q.y < 0.04) {
        q.y = 0.04;
        o.y *= -0.35;
        o.x *= 0.6;
        o.z *= 0.6;
        o.r *= 0.5;
        if (Math.abs(o.y) < 0.5) {
          o.st = 1;
          o.m.rotation.set(0, o.r, 0);
        }
      }
    }
    if ((w += dt) < 0.16 || G.bot) return;
    w = 0;
    trabia();
    koguty();
    for (const c of G.cars)
      if (c.ogien > 0) {
        c.ogien -= 0.16;
        for (let i = 0; i < 3; i++) para(c, 1, pickR(['#ff7a1a', '#ffb03a', '#ff4a10']), 1);
        if (Math.random() < 0.5) para(c, 1, '#1c1a18');
        if (c === G.p.car) C.damage(1.1);
      }
    for (const c of G.cars)
      if (c.hp < 45 && dist(c, G.p) < 60 && DYM.length < 24 && Math.random() < 0.6 - c.hp / 110) {
        const q = new THREE.Sprite(dymM()),
          L = c.m.userData.L * 0.75;
        q.position.set(c.x + Math.sin(c.yaw) * L, 1, c.z + Math.cos(c.yaw) * L);
        C.scene.add(q);
        DYM.push({ s: q, t: 0 });
      }
    for (const c of G.cars)
      if (c.ai === 'chase' && !c.spr) {
        c.spr = 1;
        if (s().fl.flakmo === s().day && Math.random() < 0.6) {
          c.flak = 1;
          toast('Radiowóz rusza na kapciu');
        }
        if (!c.kola && s().fl.kolmo === s().day && Math.random() < 0.5) {
          zdejmij(c);
          cegly(c, 0);
          c.flak = 1;
          toast('Radiowóz rusza na trzech kołach. Ambicji mu nie brakuje', 5000);
        }
      }
    if ((!rad || rad.dead) && dist(G.p, W.places.komenda.door) > 80 && dist(G.p, W.places.komenda.door) < 300 && !G.story?.nomo) rad = stoi();
  };
}
