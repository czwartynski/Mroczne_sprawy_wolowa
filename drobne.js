// Drobne z chodnika: grosze, guziki, czasem banknot albo cudzy portfel. Tyle, żeby cieszyło, nie tyle, żeby rzucić robotę.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast } from './ui.js';
import { S } from './audio.js';
import { job, npc } from './city.js';
import { drzwi } from './ulica.js';
const { G, pickR, dist, cash, give, xp, rnd } = C,
  s = () => C.s,
  L = [];
const mo = new THREE.CylinderGeometry(0.075, 0.075, 0.02, 14),
  ba = new THREE.BoxGeometry(0.24, 0.012, 0.12),
  po = new THREE.BoxGeometry(0.2, 0.05, 0.14),
  M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.5, emissive: c, emissiveIntensity: 0.25 });
const TY = { moneta: [mo, M('#d8c890')], guzik: [mo, M('#6a5a8a')], banknot: [ba, M('#8a9a6a')], portfel: [po, M('#6a3a1e')] };
let blT, blM;
const blysk = () => {
  if (!blM) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'),
      g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.18, '#ffe9a8aa');
    g.addColorStop(1, '#0000');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = '#fff';
    x.fillRect(31, 6, 2, 52);
    x.fillRect(6, 31, 52, 2);
    blT = new THREE.CanvasTexture(c);
    blM = new THREE.SpriteMaterial({ map: blT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  }
  const q = new THREE.Sprite(blM);
  q.position.y = 0.16;
  return q;
};
const zdejmij = q => {
  C.scene.remove(q.m);
  const i = L.indexOf(q);
  if (i >= 0) L.splice(i, 1);
  if (q.sp) {
    const k = G.spots.indexOf(q.sp);
    if (k >= 0) G.spots.splice(k, 1);
  }
};
export function poloz(typ, x, z) {
  const [g, mt] = TY[typ],
    m = new THREE.Group(),
    b = new THREE.Mesh(g, mt),
    bl = blysk();
  b.position.y = 0.03;
  b.rotation.y = rnd(6);
  m.add(b, bl);
  m.position.set(x, 0, z);
  C.scene.add(m);
  const q = { typ, x, z, m, bl, t: G.time + 240 };
  L.push(q);
  if (typ === 'portfel') {
    q.sp = { x, z, r: 1.8, pri: 1, label: 'Podnieś portfel', fn: () => portfel(q).catch(() => {}) };
    G.spots.push(q.sp);
  }
  return q;
}
const TX = [
  'Grosz do grosza, a będzie kieliszek',
  'Orzeł do góry. Dziś to ty jesteś na górze',
  'Ktoś zgubił, ktoś znalazł, gospodarka działa',
  'Moneta leżała sama. Już nie jest sama',
  'Schylanie się po pieniądze to też praca'
];
function wez(q) {
  zdejmij(q);
  S.click();
  if (q.typ === 'guzik') {
    s().zyc.guz = (s().zyc.guz || 0) + 1;
    toast(s().zyc.guz % 5 ? 'Guzik. Błyszczał jak pieniądz, czyli kłamał' : 'Piąty guzik. Krawiec da za komplet 15 zł, więc już dał');
    if (!(s().zyc.guz % 5)) cash(15, 'komplet guzików');
    return;
  }
  const k = q.typ === 'banknot' ? 20 : 1 + ((Math.random() * 5) | 0);
  s().zyc.gr = (s().zyc.gr || 0) + 1;
  cash(k, 'z chodnika');
  toast(q.typ === 'banknot' ? 'Dwadzieścia złotych, lekko przydeptane. Socjalizm czasem oddaje' : pickR(TX));
  if (s().zyc.gr === 10) {
    xp('skr', 20);
    toast('Dziesiąte znalezisko. Masz już oko do cudzego nieszczęścia', 5000);
  }
}
async function portfel(q) {
  const zl = 60 + ((Math.random() * 9) | 0) * 10,
    im = pickR(['Kazimierz Mydłowski', 'Zofia Wieczorek-Poranna', 'Alojzy Parasol', 'Teodora Kapusta']),
    r = await ask('Zgubiony portfel', `W środku ${zl} zł, bilet do Wrocławia i legitymacja: ${im}. Na zdjęciu wygląda na kogoś, komu to zawsze wypada.`, [
      { t: `Zatrzymaj ${zl} zł`, s: 'sumienie wliczone w cenę' },
      { t: 'Odnieś właścicielowi', off: !!G.job, s: G.job ? 'najpierw skończ, co zacząłeś' : 'adres jest w środku' },
      { t: 'Wrzuć do skrzynki na listy', s: 'poczta odda, minus bilet' }
    ]);
  zdejmij(q);
  if (r === 0) {
    cash(zl, 'zgubiony portfel');
    s().town = Math.max(0, s().town - 2);
    return toast('Legitymację wyrzucasz. Zdjęcie patrzy do końca');
  }
  if (r === 2) {
    s().town += 2;
    return toast('Portfel wpada do skrzynki. Miasto coś słyszało');
  }
  await job(async f => {
    const d = drzwi(G.p, 90, 320),
      a = npc(C.look(/^(Zofia|Teodora)/.test(im)), d.x, d.z, im, { friend: 1 });
    f.clean.push(() => a.kill());
    f.goal(`Odnieś portfel: ${im}`, d);
    await f.until(() => !G.p.car && dist(G.p, a) < 2.6);
    s().town += 5;
    xp('gadka', 12);
    const n = Math.random();
    if (n < 0.6) {
      await ask(im, 'Wszystko jest! Nawet bilet! Pan nie jest stąd, prawda?', ['Drobiazg'], a);
      cash(Math.round(zl * 0.5), 'znaleźne');
    } else {
      await ask(im, 'Pieniędzy było więcej. Zawsze jest więcej, jak się pomyśli. Ale mam dla pana czekoladę.', ['Wezmę'], a);
      give('czekolada');
    }
  });
}
export function setupDrobne() {
  let w = 0,
    nast = 8;
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if (G.bot || G.p.indoor) return;
    for (const q of [...L]) {
      const d = dist(q, G.p);
      q.bl.scale.setScalar(0.14 + Math.max(0, Math.sin(G.time * 3 + q.x)) ** 6 * 0.5);
      if (q.typ !== 'portfel' && !G.p.car && !(G.p.y > 0.5) && d < 1.15) wez(q);
      else if (G.time > q.t || d > 170) zdejmij(q);
    }
    if ((w += dt) < 1) return;
    nast -= w;
    w = 0;
    if (nast > 0 || L.length > 3 || G.p.car) return;
    nast = rnd(35, 70);
    if (s().zyc.grD !== s().day) {
      s().zyc.grD = s().day;
      s().zyc.grN = 0;
    }
    if (s().zyc.grN >= 14) return;
    for (let i = 0; i < 12; i++) {
      const n = W.nodes[W.nearNode(G.p.x + rnd(-45, 45), G.p.z + rnd(-45, 45))],
        e = n?.e[0];
      if (!e) continue;
      const m = W.nodes[e.to],
        l = Math.hypot(m.x - n.x, m.z - n.z) || 1,
        t = Math.random(),
        b = (e.w / 2 + 0.9) * pickR([1, -1]),
        x = n.x + (m.x - n.x) * t - ((m.z - n.z) / l) * b,
        z = n.z + (m.z - n.z) * t + ((m.x - n.x) / l) * b,
        d = Math.hypot(x - G.p.x, z - G.p.z);
      if (d < 9 || d > 60 || !W.free(x, z, 0.4)) continue;
      s().zyc.grN++;
      const r = Math.random();
      poloz(r < 0.68 ? 'moneta' : r < 0.84 ? 'guzik' : r < 0.92 ? 'banknot' : 'portfel', x, z);
      break;
    }
  };
}
