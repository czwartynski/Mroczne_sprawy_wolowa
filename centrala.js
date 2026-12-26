// Centrala: radio w karetce, radiowozie i straży nadaje zgłoszenia, J je przyjmuje. Taksówka bierze ludzi tylko na postojach.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { toast, ui } from './ui.js';
import { S } from './audio.js';
import { mow } from './glosy.js';
import { PL, roadNear } from './city.js';
import { ustaw } from './cel.js';
const { G, dist } = C;
/* kwestie w tej samej kolejności co przypadki w dyzur.js (CHO, INT) i straz.js (POZ) */
const RKAR = [
  'Karetka, zgłoś się. Mężczyzna spadł z drabiny. Przytomny, noga złamana.',
  'Karetka, zgłoś się. Starsza kobieta, duszności. Mówi, że od wtorku.',
  'Karetka, zgłoś się. Wypadek przy maszynie. Dużo krwi, jedźcie zaraz.',
  'Karetka, zgłoś się. Dziewczyna siedzi pod ścianą i nie wstaje. Od rana.',
  'Karetka, zgłoś się. Kolejarz zasłabł po służbie. Czeka na progu.'
];
const RMIL = [
  'Do wszystkich wozów. Awantura domowa, sąsiedzi nie śpią. Kto jest blisko?',
  'Do wszystkich wozów. Porzucony rower, dozorca się niecierpliwi. Kto jest blisko?',
  'Do wszystkich wozów. Pobicie, chodzi o karty. Kto jest blisko?',
  'Do wszystkich wozów. Hałasy w piwnicy, podobno ktoś kopie. Kto jest blisko?'
];
const RSTR = [
  'Remiza do wozu. Pali się suterena, w środku starsza kobieta. Jedźcie.',
  'Remiza do wozu. Ogień w warsztacie stolarskim. Jedźcie.',
  'Remiza do wozu. Dym z poddasza, ktoś może tam być. Jedźcie.',
  'Remiza do wozu. Pali się komórka na podwórzu. Jedźcie.'
];
const CEN = { sanit: ['Radio pogotowia', RKAR, 1], mo: ['Radio milicyjne', RMIL, 0], straz: ['Radio straży', RSTR, 0] };
export const maRadio = c => !!(c && CEN[c.type]);
let zgl = null,
  nast = 3,
  ost = null,
  byl = -1;
export const zgloszenie = () => zgl;
export const wywolaj = () => {
  nast = Math.min(nast, 1.2);
  S.trzask();
  toast('„Centrala, tu wóz. Jestem wolny.”', 2500);
};
export const odbierz = () => {
  const z = zgl;
  zgl = null;
  nast = 7 + Math.random() * 8;
  S.trzask();
  return z;
};
/* wolny: można teraz proponować pracę; losuj(typ) -> {n, u, d}: tytuł, ulica, adres dla przypadku i */
export function radio(dt, wolny, losuj) {
  const c = G.p.car;
  if (!maRadio(c)) {
    zgl = null;
    ost = null;
    return;
  }
  if (ost !== c) {
    ost = c;
    zgl = null;
    nast = 3;
  }
  if (!wolny) {
    zgl = null;
    nast = Math.max(nast, 5);
    return;
  }
  if (zgl) {
    if ((zgl.t -= dt) < 0) {
      zgl = null;
      nast = 12 + Math.random() * 14;
      S.trzask();
      toast('Radio: zgłoszenie wziął ktoś inny', 3000);
    }
    return;
  }
  if ((nast -= dt) > 0) return;
  const [kto, L, kob] = CEN[c.type];
  let i = (Math.random() * L.length) | 0;
  if (i === byl) i = (i + 1) % L.length;
  byl = i;
  zgl = { i, typ: c.type, t: 30, ...losuj(c.type, i) };
  S.trzask();
  toast(`${kto}: „${L[i]}” Adres: ${zgl.u}`, 8000);
  setTimeout(() => {
    if (!ui.open) mow(kto, L[i], { radio: 1, kobieta: kob });
  }, 350);
}

/* ---------- postoje ---------- */
export const POSTOJE = [];
let zn = null;
export const postoj = (p, R = 17) => {
  let b = null,
    d = R;
  for (const q of POSTOJE) {
    const e = dist(q, p);
    if (e < d) {
      d = e;
      b = q;
    }
  }
  return b;
};
export const naPostoj = () => {
  const q = postoj(G.p, 1e9);
  if (q) ustaw({ x: q.x, z: q.z, n: q.n });
};
export function setupCentrala() {
  const M = [
    ['Postój przy rynku', PL.taxi],
    ['Postój przy dworcu', W.places.dworzec?.door],
    ['Postój przy szpitalu', W.places.szpital?.door],
    ['Postój przy sądzie', W.places.sad?.door],
    ['Postój przy młynie', W.places.mlyn?.door]
  ].filter(q => q[1]);
  const sl = [],
    pl = [];
  for (const [n, d] of M) {
    const [q, y] = roadNear(d.x, d.z);
    if (POSTOJE.some(s => dist(s, { x: q[0], z: q[1] }) < 60)) continue;
    const bx = -Math.cos(y),
      bz = Math.sin(y),
      t =
        [5, 4.2, 6, 3.6].map(r => [q[0] + bx * r + Math.sin(y) * 7, q[1] + bz * r + Math.cos(y) * 7]).find(q => W.free(q[0], q[1], 0.35)) ||
        W.nearFree(q[0] + bx * 5, q[1] + bz * 5, 0.4);
    POSTOJE.push({ n, x: q[0] + bx * 1.4, z: q[1] + bz * 1.4, y });
    sl.push(t);
    pl.push([t[0], t[1], y]);
    if (d !== PL.taxi)
      G.spots.push({
        x: t[0],
        z: t[1],
        r: 2.6,
        label: 'Postój: zmiana na taksówce',
        icon: 'T',
        name: n,
        when: () => !G.job && !G.hold,
        fn: () => G.taksowka(null, { x: q[0], z: q[1] })
      });
  }
  W.prop(C.scene, (g, c) => {
    for (const [x, z] of sl) {
      g.cone(x, z, 0.035, 0, 2.7, 7, c('#3a3a38'), 0, 0.035, 7);
      g.box(x, z, 0.3, 0.3, 0, 0.06, 0, c('#5a5a56'), 7);
    }
  });
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 160;
  const x = cv.getContext('2d');
  x.fillStyle = '#e3b23a';
  x.fillRect(0, 0, 256, 160);
  for (let i = 0; i < 16; i++)
    for (const r of [0, 1]) {
      x.fillStyle = (i + r) % 2 ? '#15140f' : '#efe6cc';
      x.fillRect(i * 16, 128 + r * 16, 16, 16);
    }
  x.fillStyle = '#15140f';
  x.font = '88px Anton,Impact,sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('TAXI', 128, 68);
  x.strokeStyle = '#15140f';
  x.lineWidth = 6;
  x.strokeRect(3, 3, 250, 154);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const P = [],
    U = [],
    N = [];
  for (const [px, pz, y] of pl)
    for (const s of [1, -1]) {
      const c = Math.cos(y) * s,
        q = Math.sin(y) * s,
        v = (a, h) => [px + c * a + q * 0.045, 2.38 + h, pz - q * a + c * 0.045],
        A = v(-0.42, -0.27),
        B = v(0.42, -0.27),
        D = v(0.42, 0.27),
        E = v(-0.42, 0.27);
      for (const w of [A, B, D, A, D, E]) {
        P.push(...w);
        N.push(q, 0, c);
      }
      U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  zn = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.12 }));
  C.scene.add(zn);
}
