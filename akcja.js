// Akcja: stara broń, uzbrojeni zbiry, ZOMO, złodzieje na ulicy, szabrownicy, przełączanie bohaterów.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast, ui } from './ui.js';
import { S } from './audio.js';
import { npc, inH, job } from './city.js';
import { person } from './people.js';
import { O } from './story.js';
import { at, postac, fail } from './ulica.js';
import { kieszen, pojedynek } from './gry.js';
import { town, Z, bylo, raz } from './zycie.js';
import { palna, uzbroj, BRON } from './bron.js';
const { G, pickR, clamp, dist, lvl, xp, cash, has, give, rnd } = C,
  s = () => C.s;

/* ---------- broń ---------- */
let bl;
function blysk(x, z, yaw) {
  if (!bl) {
    bl = new THREE.PointLight('#ffd28a', 0, 14, 1.5);
    C.scene.add(bl);
  }
  bl.position.set(x + Math.sin(yaw) * 0.8, 1.35, z + Math.cos(yaw) * 0.8);
  bl.intensity = 60;
  setTimeout(() => (bl.intensity = 0), 70);
}
export function strzel() {
  const p = G.p;
  if (p.car || (p.indoor && !G.zone) || ui.open || G.photo || p.sc > G.time) return;
  const B = palna();
  if (!B) return toast('Nie masz broni. Masz za to pięści i dobre słowo');
  p.foe = 1;
  p.celT = G.time + 1.6;
  p.celR = B.rozrzut ? 2 : 1;
  if (p.jam) {
    p.sc = G.time + 0.18;
    S.tick(0.6);
    if (--p.jam <= 0) toast('Puściło. Możesz strzelać');
    else if (p.jam === 2) toast('Zamek ani drgnie…');
    return;
  }
  if (!has(B.am)) return toast('Pstryk. Pusto. Bardzo niezręczna cisza');
  p.sc = G.time + B.odr;
  if (Math.random() < B.zac + (G.kara?.() || 0) * 0.05) {
    p.jam = B.kl;
    S.tick();
    return toast('Zacięcie! Szarp zamek (V)');
  }
  give(B.am, -1);
  const c = G.actors
    .filter(
      a =>
        !a.down &&
        !a.ghost &&
        !a.leader &&
        !a.safe &&
        !a.friend &&
        (a.hostile || a.st === 'fight' || ['mo', 'guard', 'gang'].includes(a.kind)) &&
        dist(a, p) < B.zas &&
        W.los(p.x, p.z, a.x, a.z, 1.3)
    )
    .sort((a, b) => (b.hostile ? 1 : 0) - (a.hostile ? 1 : 0) || dist(a, p) - dist(b, p))[0];
  if (c) p.yaw = Math.atan2(c.x - p.x, c.z - p.z);
  p.cd = 0.5;
  p.kx = -Math.sin(p.yaw) * (B.rozrzut ? 2.4 : 0.7);
  p.kz = -Math.cos(p.yaw) * (B.rozrzut ? 2.4 : 0.7);
  S.crash(B.rozrzut ? 1.1 : 0.8);
  G.shake = 0.15;
  blysk(p.x, p.z, p.yaw);
  G.halas?.(p.x, p.z, B.hal, 'strzal');
  C.crime(3, p.x, p.z, 'strzelanina');
  if (c) {
    const k = clamp(0.86 - dist(c, p) * 0.022 + lvl('walka') * 0.05 - (inH(21, 5) ? 0.1 : 0) - (G.kara?.() || 0) * 0.09, 0.15, 0.95);
    if (Math.random() < k) {
      {
        const l = dist(c, p) || 1,
          q = c.m.userData,
          g = B.rozrzut ? 5 : 1.8;
        q.od = 1;
        q.odk = Math.cos(c.yaw - Math.atan2(p.x - c.x, p.z - c.z)) > 0 ? 1 : -1;
        q.kd = q.odk;
        q.ods = Math.random() < 0.5 ? 1 : -1;
        c.kx = ((c.x - p.x) / l) * g;
        c.kz = ((c.z - p.z) / l) * g;
        c.chw = 0.8;
        c.garT = 0;
      }
      c.hurt(B.rozrzut ? B.dmg * clamp(1.25 - dist(c, p) / 13, 0.35, 1) : B.dmg, 1);
      if (B.rozrzut)
        for (const o of G.actors)
          if (o !== c && !o.down && !o.safe && !o.ghost && !o.leader && o.hostile && dist(o, c) < 1.8) {
            o.chw = 0.6;
            o.hurt(26, 1);
          }
      xp('walka', 8);
      if (c.down) toast(pickR(['Trafiony w nogę. Będzie opowiadał, że w dwie', 'Leży i przeklina. Czyli żyje', 'Odechciało mu się na dziś']));
    } else toast(pickR(['Pudło. Szyld już nigdy nie będzie taki sam', 'Pudło. Gdzieś daleko zadźwięczało wiadro']));
    if (c.kind === 'gang') c.hostile = 1;
    if (c.kind === 'guard') c.al = 1.2;
  }
}
function wrogStrzela(a, dt) {
  const p = G.p,
    d = dist(a, p);
  a.gc = (a.gc ?? rnd(1, 2.5)) - dt;
  if (!a.br) uzbroj(a);
  a.pose.celuj = d < 26 && a.gc < 0.7 ? (a.br === 'obrzyn' ? 2 : 1) : 0;
  const ob = a.br === 'obrzyn';
  if (a.gc > 0 || a.chw > 0 || d < 3 || d > (ob ? 12 : 24) || p.indoor || !W.los(a.x, a.z, p.x, p.z, 1.3)) return;
  a.gc = rnd(1.8, 3.4);
  a.yaw = Math.atan2(p.x - a.x, p.z - a.z);
  if (Math.random() < BRON[a.br].zac * 1.5) {
    a.gc = 4.5;
    S.tick();
    return toast(`${a.name} klnie: zacięło mu się`);
  }
  S.crash(0.65);
  blysk(a.x, a.z, a.yaw);
  if (Math.random() < clamp(0.62 - d * 0.02 - (p.v > 4 ? 0.22 : 0) - (p.cr ? 0.1 : 0), 0.1, 0.7)) {
    C.damage(p.car ? 6 : ob ? 19 : 13);
    p.m.userData.od = 0.7;
    p.m.userData.odk = 1;
  }
}

/* ---------- ZOMO: piąta gwiazdka ---------- */
function tarT() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 400;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(170,190,198,.2)';
  x.fillRect(0, 0, 256, 400);
  x.strokeStyle = 'rgba(30,34,38,.95)';
  x.lineWidth = 16;
  x.strokeRect(8, 8, 240, 384);
  x.fillStyle = 'rgba(20,26,34,.85)';
  x.fillRect(16, 150, 224, 62);
  x.fillStyle = '#e8e6dc';
  x.font = 'bold 44px sans-serif';
  x.textAlign = 'center';
  x.fillText('MILICJA', 128, 197);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const helmG = new THREE.SphereGeometry(0.142, 24, 14, 0, 6.3, 0, 1.8),
  helmM = new THREE.MeshStandardMaterial({ color: '#b9c0c4', roughness: 0.3, metalness: 0.2 }),
  tarM = new THREE.MeshStandardMaterial({ map: tarT(), transparent: true, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false }),
  tarG = new THREE.CylinderGeometry(0.55, 0.55, 0.95, 14, 1, true, -0.5, 1),
  palG = new THREE.CylinderGeometry(0.017, 0.02, 0.62, 8),
  palM = new THREE.MeshStandardMaterial({ color: '#e8e6dc', roughness: 0.5 });
function zomo(x, z) {
  const a = C.cop(x, z, { zomo: 1, hp: 120, honest: 1, name: 'Zomowiec', keep: 0 });
  a.o = { coat: '#59646c', pants: '#3a444c', hat: 'none', long: 0, notie: 1, fat: 1.18 };
  C.scene.remove(a.m);
  a.m = person(a.o);
  C.scene.add(a.m);
  const hd = a.m.userData.hd;
  a.m.updateMatrixWorld(true);
  const h = new THREE.Mesh(helmG, helmM),
    q = hd.getWorldPosition(new THREE.Vector3());
  h.position.set(q.x, q.y + 0.085, q.z + 0.02);
  a.m.add(h);
  hd.attach(h);
  const t = new THREE.Mesh(tarG, tarM);
  t.position.set(-0.18, 1.12, -0.05);
  a.m.add(t);
  const b = new THREE.Mesh(palG, palM);
  b.position.set(0.34, 1.22, 0.3);
  b.rotation.x = 1.1;
  a.m.add(b);
  a.b = b;
  a.zc = rnd(0.5);
  a.script = (c, dt) => {
    const p = G.p,
      d = dist(c, p);
    c.zc -= dt;
    c.b.rotation.x = c.zc > 0.55 ? 1.9 : 1.1;
    if (!G.stars) {
      c.hostile = 0;
      if (d > 55) return c.kill();
      c.v = 0;
      if (!c.path.length) {
        const [u, w] = W.nearFree(c.x + rnd(-40, 40), c.z + rnd(-40, 40));
        c.path = W.gridPath(c.x, c.z, u, w);
      }
      return void c.follow(2.4, dt);
    }
    if (p.indoor) {
      c.v = 0;
      return;
    }
    if (d < 60) G.seen = c.sees(p, 60, 3) ? G.time : G.seen;
    for (const g of G.actors)
      if (g.kind === 'ped' && !g.down && g.st !== 'flee' && !g.keep && dist(g, c) < 6) {
        g.script = null;
        g.st = 'flee';
        g.fl = 9;
      }
    if (d > 1.5) c.chase(p, p.car ? 6.2 : 5.35, dt);
    else {
      c.v = 0;
      c.yaw = Math.atan2(p.x - c.x, p.z - c.z);
      if (c.zc < 0) {
        c.zc = 1.15;
        G.zamachnij(c, 21);
      }
    }
    c.pose.fight = d < 3;
  };
  return a;
}
let zt = 0;
function zomoTick(dt) {
  if (G.stars < 5 || G.bot) {
    zt = 0;
    return;
  }
  zt -= dt;
  if (zt > 0) return;
  const n = G.actors.filter(a => a.zomo && !a.down).length;
  zt = 14;
  if (n > 7) return;
  if (!n) {
    S.whistle();
    toast('Przyjechało ZOMO. Tarcze, pałki i rozkaz na piśmie. Uciekaj!', 6000);
  }
  const k = rnd(6.28);
  for (let i = 0; i < 4; i++) zomo(...W.nearFree(G.p.x + Math.cos(k) * 40 + i * 1.6, G.p.z + Math.sin(k) * 40));
}

/* ---------- półświatek okrada też ciebie ---------- */
let zl = 90;
const ZLO = () =>
  pickR([
    { coat: '#2a2620', hat: 'kaszkiet', long: 0 },
    { coat: '#3a3a30', hat: 'none', hair: '#3a2a1a', long: 0 },
    { woman: 1, coat: '#54303a', hat: 'chusta', scarf: '#3a2a4a' }
  ]);
function zlodziej() {
  const p = G.p,
    x = W.nearFree(p.x - Math.sin(p.yaw) * 15, p.z - Math.cos(p.yaw) * 15),
    a = npc(ZLO(), x[0], x[1], 'Cień za plecami', { still: 0, safe: 0, friend: 0, keep: 1, kind: 'ped', nerve: 0.3 });
  a.money = 0;
  let t = 0,
    st = 0,
    lup = 0;
  if (Math.random() < 0.45 + lvl('skr') * 0.1) toast('Ktoś idzie za tobą krok w krok. Odwróć się albo przyspiesz', 4500);
  a.script = (q, dt) => {
    t += dt;
    const d = dist(q, p);
    if (st === 0) {
      if (t > 26 || p.car || p.indoor || G.stars) return q.kill();
      const plecy = Math.cos(p.yaw - Math.atan2(q.x - p.x, q.z - p.z)) < 0.3;
      if (!plecy && d < 9) {
        st = 2;
        t = 0;
        toast('Patrzysz mu w oczy. On patrzy na witrynę. Witryna jest pusta');
        return;
      }
      if (d > 1.1) q.chase(p, 3.7, dt);
      else {
        st = 1;
        t = 0;
        lup = Math.min(260, Math.round(s().money * (Z().kies ? 0.08 : 0.22)));
        if (lup < 5) {
          q.kill();
          return;
        }
        s().money -= lup;
        q.m.userData.punch = 1;
        S.bad();
        toast(`Ktoś się o ciebie otarł. Portfel lżejszy o ${lup} zł. Łap go!`, 5000);
        q.onko = () => {
          cash(lup, 'odzyskane');
          s().town++;
        };
        q.hp = 26;
      }
    } else {
      const l = d || 1;
      if ((st === 2 && t > 6) || t > 32 || d > 75) return q.kill();
      q.step(q.x + ((q.x - p.x) / l) * 5 + Math.sin(G.time * 1.3) * 3, q.z + ((q.z - p.z) / l) * 5, st === 1 ? 4.7 : 2.2, dt);
    }
  };
}
async function napad() {
  const p = G.p,
    L = [0, 1].map(i => {
      const [x, z] = W.nearFree(p.x + Math.sin(p.yaw) * 5 + i * 1.4, p.z + Math.cos(p.yaw) * 5 + i);
      return npc({ coat: i ? '#2a2620' : '#3a2220', hat: 'kaszkiet', must: i, long: 0, fat: 1.2 - i * 0.2 }, x, z, i ? 'Cichy' : 'Grubszy', {
        still: 0,
        safe: 0,
        friend: 0,
        kind: 'gang',
        hp: 45,
        keep: 0
      });
    });
  const k = Math.max(20, Math.round(s().money * 0.35)),
    g = clamp(0.3 + lvl('gadka') * 0.12, 0.05, 0.95);
  let r = 1;
  try {
    r = await ask(
      'Grubszy',
      'Dobry wieczór. Sprzedajemy cegły. Pan akurat potrzebuje jednej, prawda?',
      [
        { t: `Kup cegłę za ${k} zł`, off: s().money < k },
        'Odłóż kapelusz i podwiń rękawy',
        { t: 'Zapytaj, czy wiedzą, z kim rozmawiają', s: Math.round(g * 100) + '%' },
        { t: 'Rozchyl płaszcz i pokaż broń', off: !G.maBron(), s: 'argument z żelaza' }
      ],
      L[0]
    );
  } catch {}
  if (r === 0) {
    cash(-k, 'cegła');
    L.forEach(a => {
      a.st = 'flee';
      a.kind = 'ped';
    });
    toast('Cegła została w cenie. I w kieszeni. Ciężka');
    return;
  }
  if ((r === 3 && Math.random() < 0.8) || (r === 2 && Math.random() < g)) {
    xp('gadka', 20);
    L.forEach(a => {
      a.st = 'flee';
      a.kind = 'ped';
      a.fl = 9;
    });
    return toast('„Pan wybaczy, pomyłka w adresie.” Biegną dość żwawo');
  }
  L.forEach(a => {
    a.hostile = 1;
    a.money = 60;
  });
}

/* ---------- szabrownicy ---------- */
const DOM = [];
export const gniazdo = () => (DOM.length ? DOM[(s().day * 7 + 3) % DOM.length] : null);
export async function bitwa(f, d, n, bron = 0, nazwy = ['Szabrownik']) {
  const L = [];
  for (let i = 0; i < n; i++) {
    const [x, z] = W.nearFree(d.x + rnd(-6, 6), d.z + rnd(-6, 6)),
      a = npc(
        { coat: pickR(['#3a3428', '#2e3430', '#46382a']), hat: pickR(['kaszkiet', 'none']), hair: '#2a2018', must: i % 2, long: 0, fat: rnd(0.95, 1.25) },
        x,
        z,
        nazwy[i % nazwy.length],
        { still: 0, safe: 0, friend: 0, kind: 'gang', hp: 46, keep: 1 }
      );
    a.hostile = 1;
    a.gun = i < bron;
    a.money = 25 + i * 12;
    L.push(a);
  }
  f.clean.push(() => L.forEach(a => (a.down ? (a.keep = 0) : a.kill())));
  f.goal('Bójka: pokonaj szabrowników (F cios, Q garda, V strzał)', L);
  await f.until(() => {
    f.mk = L.filter(a => !a.down);
    if (dist(G.p, d) > 75) fail(f, 'Uciekłeś z pola bitwy');
    return !f.mk.length;
  });
  xp('walka', 25);
}
export async function szaber(d) {
  await job(async f => {
    const pc = v => Math.round(clamp(v, 0.05, 0.95) * 100) + '%',
      gd = 0.3 + lvl('gadka') * 0.12 + (s().look !== 'plaszcz' ? 0.15 : 0),
      r = await ask('Wrona', 'Wyrwana kłódka, w środku latarka i szept: „bierz zegar, zegar chodliwy”. Dom po ludziach, którzy jeszcze mogą wrócić.', [
        { t: 'Wejdź i załatw to ręcznie', s: 'bójka z trzema, czasem mają broń' },
        { t: 'Wyciągnij im worek zza pleców', s: 'lekka ręka' },
        { t: 'Zawołaj basem: „Milicja, wychodzić!”', s: pc(gd) },
        { t: 'Wejdź do spółki', s: 'szybka gotówka, miasto się dowie' },
        'Odejdź'
      ]);
    if (r === 4) fail(f, 'Nie twoja wojna');
    if (r === 3) {
      cash(160, 'działka');
      town(-6);
      Z().szab = -1;
      return;
    }
    if (r === 1 && !(await kieszen(lvl('skr'), 9, 'worek', 'Worek szabrowników'))) {
      toast('Worek zadzwonił. Srebrna łyżka cię wydała');
      await bitwa(f, d, 3, 1);
    } else if (r === 1) xp('skr', 22);
    if (r === 0) await bitwa(f, d, 3, Math.random() < 0.5 ? 1 : 0);
    if (r === 2) {
      if (Math.random() < clamp(gd, 0.05, 0.95)) {
        xp('gadka', 25);
        toast('Wyskoczyli oknem. Drugim oknem, pierwsze już sprzedali');
      } else {
        toast('„Milicja? O tej porze? Kłamie!”');
        await bitwa(f, d, 3, 1);
      }
    }
    Z().szab = Math.max(0, Z().szab || 0) + 1;
    give('lupy');
    raz('szaber');
    const q = await ask('Wrona', 'Zegar, srebrne łyżki, zdjęcie ślubne. Zdjęcie waży najwięcej.', [
      { t: 'Oddaj rzeczy właścicielom', s: 'zaufanie miasta' },
      { t: 'Zanieś paserowi', s: '180 zł' }
    ]);
    give('lupy', -1);
    if (q) {
      cash(180, 'paser');
      s().town -= 2;
    } else {
      const m = at(d, 12, 6),
        a = postac(f, { woman: 1, coat: '#4a4a58', hat: 'chusta', scarf: '#8a7a52', age: 0.8 }, m, 'Pani Marcjanna', { ghost: 1 });
      await f.spot('Oddaj łupy pani Marcjannie', a, 'Oddaj', 3);
      await ask(
        a.name,
        'To z Wilna. Przez całą Polskę jechało i dojechało, a tu, na miejscu… Bóg zapłać. Niech pan przyjdzie na barszcz.',
        ['Dobranoc pani'],
        a
      );
      town(6);
      G.najedzony?.(30);
    }
    if (Z().szab === 3) {
      await ask('Wrona', 'Kartka pod drzwiami. „Psujesz mi interes. Stary młyn, sam na sam. Hrabia Łom”. Kaligrafia ładna, ortografia mniej.', ['Pójdę']);
      await f.go('Staw się na pojedynek przy starym młynie', W.places.mlyn.door, 7, { foot: 1 });
      const h = postac(f, { coat: '#5a1c2a', hat: 'fedora', hatC: '#1a1012', scarf: '#c9b88a', must: 1 }, at(G.p, 5, 5), 'Hrabia Łom', { ghost: 1 });
      const w = await ask(
        h.name,
        'Jestem szlachcicem. Hrabią. Tytuł znalazłem w jednym dworku, razem z sygnetem. Wybieraj broń.',
        [
          { t: 'Pistolety', s: 'refleks i odrobina szczęścia' },
          'Pięści, jak ludzie',
          { t: 'Zapytaj, jak się pisze „szlachcic”', s: pc(0.35 + lvl('gadka') * 0.12) }
        ],
        h
      );
      let ok = 0;
      if (w === 0) ok = await pojedynek(lvl('walka'), 0.32, 2);
      if (w === 1) {
        h.kill();
        await bitwa(f, G.p, 2, 0, ['Hrabia Łom', 'Lokaj']);
        ok = 1;
      }
      if (w === 2) ok = Math.random() < clamp(0.35 + lvl('gadka') * 0.12, 0.05, 0.95);
      if (!ok) {
        C.damage(45);
        fail(f, 'Hrabia Łom salutuje i odjeżdża rowerem');
      }
      cash(400, 'kasa Hrabiego');
      town(8);
      Z().lom = 1;
      toast('Hrabia Łom wyjeżdża do Legnicy. Sygnet zostaje w Wołowie', 5000);
    }
  });
}

/* ---------- przełączanie bohaterów ---------- */
export const BOH = {
  wrona: ['Zenek Wrona', {}, 'z każdego po trochu, za to gada z całym miastem'],
  benek: ['Benek', { jazda: 3, skr: -1 }, 'kierowca: najszybsze auta, ciężkie buty'],
  lampa: ['Lampa', { wlam: 2, foto: 1, walka: -2 }, 'elektryk: alarmy, zamki i kable, w bójce znika'],
  lewar: ['Lewar', { walka: 3, wlam: 1, skr: -2 }, 'ślusarz: bije jak drzwi od sejfu, skrada się podobnie'],
  stach: ['Stach', { skr: 3, gadka: -1, walka: 1 }, 'rymarz: cichy jak filc, małomówny jak zelówka']
};
G.bonus = k => {
  const a = G.akt;
  if (!a) return 0;
  const v = BOH[a][1][k] || 0;
  return v > 0 && C.clv(a) > 3 ? v + 1 : v;
};
const zdr = {};
export function przelacz(k) {
  const p = G.p;
  if ((p.car && Math.abs(p.car.v) > 3) || (ui.open && !k)) return;
  const L = ['wrona', ...Object.keys(s().crew).filter(q => BOH[q])];
  if (L.length < 2) return toast('Jesteś sam. Zwerbuj kogoś, to będzie na kogo zwalić');
  const cur = G.akt || 'wrona';
  k ||= L[(L.indexOf(cur) + 1) % L.length];
  if (k === cur) return;
  const z = G.actors.find(a => a.leader && !a.down && (a.kto || Object.keys(O).find(q => O[q] === a.o)) === k),
    vis = p.m.visible;
  zdr[cur] = p.hp;
  const look = q => (q === 'wrona' ? { ...C.LOOKS[s().look], ...(s().wl || {}) } : O[q]);
  C.scene.remove(p.m);
  p.m = person(look(k));
  p.m.visible = vis;
  C.scene.add(p.m);
  G.akt = k === 'wrona' ? null : k;
  p.hp = zdr[k] ?? 100;
  if (z) {
    const [x, y] = [z.x, z.z];
    if (!p.car) {
      z.x = p.x;
      z.z = p.z;
      p.x = x;
      p.z = y;
    }
    C.scene.remove(z.m);
    z.m = person(look(cur));
    C.scene.add(z.m);
    z.kto = cur;
  }
  S.click();
  toast(`${BOH[k][0]}: ${BOH[k][2]}`, 4200);
}
export function setupAkcja() {
  C.KEYS.KeyV = strzel;
  C.KEYS.KeyT = () => przelacz();
  for (const q of W.doorsAll)
    if (['dom', 'szopa'].includes(q.k) && Math.hypot(q.door.x - 350, q.door.z - 50) < 420 && Math.hypot(q.door.x - 350, q.door.z - 50) > 150) DOM.push(q.door);
  const D = DOM;
  for (let i = D.length; i-- > 9;) D.splice((i * 7919) % D.length, 1);
  const q = {
    x: 0,
    z: 0,
    r: 3,
    icon: 'X',
    ic: '#ff8a7a',
    name: 'Wyrwana kłódka: szabrownicy',
    label: 'Zajrzyj: wyrwana kłódka',
    when: () => inH(21, 5) && !bylo('szaber') && !G.job && !Z().lom,
    fn: () => szaber({ x: q.x, z: q.z })
  };
  G.spots.push(q);
  let w = 0;
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if (G.bot) return;
    for (const a of G.actors) if (a.gun && a.hostile && !a.down) wrogStrzela(a, dt);
    zomoTick(dt);
    if ((w += dt) < 1) return;
    w = 0;
    const g = gniazdo();
    if (g) {
      q.x = g.x;
      q.z = g.z;
    }
    const p = G.p,
      targ = dist(p, { x: 216, z: 215 }) < 45;
    if (G.hold || G.stars || p.car || p.indoor || G.job || s().money < 40 || s().m < 1) return;
    zl -= inH(21, 5) ? 1.6 : targ ? 1.5 : 0.6;
    if (zl < 0) {
      zl = 170 + rnd(160);
      inH(21, 5) && Math.random() < 0.4 ? napad() : zlodziej();
    }
  };
}
