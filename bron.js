// Broń z epoki: tetetka, parabellum z ogródka, obrzyn, kastet, łom. Wybór w ekwipunku (s.br palna, s.wr ręczna), modele w dłoni.
import * as THREE from 'three';
import * as C from './core.js';
import { ITEMS } from './city.js';
const { G, has } = C,
  s = () => C.s;
/* zac: szansa zacięcia, zas: zasięg, odr: czas do następnego strzału, zw: podpis w dłoni */
export const BRON = {
  tt: { n: 'TT', am: 'naboje', zac: 0.05, dmg: 42, zas: 28, odr: 0.6, hal: 74, kl: 3, w: 'Tetetka w kieszeni. Ciężka i pewna' },
  pistolet: {
    n: 'parabellum',
    am: 'naboje',
    zac: 0.15,
    dmg: 38,
    zas: 25,
    odr: 0.75,
    hal: 72,
    kl: 4,
    w: 'Parabellum w kieszeni. Siedemnaście lat leżało w ziemi'
  },
  obrzyn: { n: 'obrzyn', am: 'srut', zac: 0.08, dmg: 74, zas: 11, odr: 1.5, hal: 95, kl: 3, rozrzut: 1, w: 'Obrzyn pod płaszczem. Tylko z bliska' }
};
export const RECZNE = { kastet: { dmg: 9, w: 'Kastet na palcach' }, lom: { dmg: 16, wolno: 0.16, w: 'Łom w garści. Wolny, za to przekonuje' } };
Object.assign(ITEMS, {
  pistolet: ['Parabellum z ogródka', 420, 'Wykopane przy studni, oliwione olejem do maszyn. Zacina się. Kliknij, żeby nosić; strzał: V.'],
  naboje: ['Naboje', 8, 'Mieszane, z puszki po kawie. Część pamięta wojnę.'],
  tt: ['Pistolet TT', 900, 'Służbowy, numer spiłowany. Ktoś go zgłosił jako utopiony. Kliknij, żeby nosić; strzał: V.'],
  obrzyn: ['Obrzyn', 650, 'Dubeltówka po gajowym, skrócona piłą do metalu. Działa na dziesięć kroków.'],
  srut: ['Naboje śrutowe', 12, 'Papierowe łuski, spęczniałe od wilgoci.'],
  kastet: ['Kastet', 90, 'Odlany w narzędziowni po godzinach. Kliknij, żeby założyć albo zdjąć.'],
  lom: ['Łom', 45, 'Do skrzyń, desek i drzwi. Kliknij, żeby wziąć do ręki albo odłożyć.']
});
export const palna = () => {
  const k = s().br;
  if (k && has(k)) return { id: k, ...BRON[k] };
  const i = Object.keys(BRON).find(has);
  return i ? { id: i, ...BRON[i] } : null;
};
G.maBron = () => !!palna();
G.wreczna = () => {
  const k = s().wr;
  return k && has(k) ? { id: k, ...RECZNE[k] } : null;
};
const zj = G.zjedz;
G.zjedz = k => {
  if (BRON[k]) {
    s().br = k;
    wez();
    return BRON[k].w;
  }
  if (RECZNE[k]) {
    if (s().wr === k) {
      s().wr = null;
      wez();
      return 'Odłożone. Zostają gołe ręce';
    }
    s().wr = k;
    wez();
    return RECZNE[k].w;
  }
  return zj?.(k);
};
/* modele: lufa wzdłuż -Y dłoni, bo ręka wisi w dół */
const M = {},
  mat = (c, r = 0.45, m = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }),
  ST = mat('#2c2e31'),
  STJ = mat('#6a6c6e', 0.35, 0.8),
  DR = mat('#4a2a16', 0.7, 0),
  CZ = mat('#7a1c14', 0.6, 0.2);
const b = (g, m, w, h, d, x, y, z, rx = 0) => {
    const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    q.position.set(x, y, z);
    q.rotation.x = rx;
    g.add(q);
  },
  c = (g, m, r, h, x, y, z, rx = 0, rz = 0) => {
    const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), m);
    q.position.set(x, y, z);
    q.rotation.set(rx, 0, rz);
    g.add(q);
  };
const ROB = {
  tt: g => {
    b(g, ST, 0.024, 0.17, 0.03, 0, -0.12, 0.03);
    b(g, ST, 0.022, 0.05, 0.1, 0, -0.045, -0.005, 0.2);
    b(g, DR, 0.028, 0.04, 0.075, 0, -0.045, -0.01, 0.2);
  },
  pistolet: g => {
    c(g, ST, 0.009, 0.13, 0, -0.17, 0.032);
    b(g, ST, 0.026, 0.09, 0.032, 0, -0.07, 0.03);
    c(g, STJ, 0.014, 0.03, 0, -0.045, 0.05, 0, 1.57);
    b(g, DR, 0.028, 0.042, 0.1, 0, -0.035, -0.015, 0.38);
  },
  obrzyn: g => {
    for (const x of [-0.013, 0.013]) c(g, ST, 0.013, 0.27, x, -0.24, 0.03);
    b(g, STJ, 0.045, 0.07, 0.045, 0, -0.08, 0.025);
    b(g, DR, 0.04, 0.13, 0.045, 0, -0.19, 0.008);
    b(g, DR, 0.036, 0.13, 0.05, 0, 0.01, -0.015, 0.5);
  },
  kastet: g => {
    for (let i = 0; i < 4; i++) {
      const q = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.005, 6, 12), STJ);
      q.position.set(-0.036 + i * 0.024, -0.095, 0.012);
      g.add(q);
    }
    b(g, STJ, 0.09, 0.012, 0.012, 0, -0.07, 0.012);
  },
  lom: g => {
    c(g, CZ, 0.012, 0.62, 0, -0.08, 0.02, 1.45);
    c(g, CZ, 0.012, 0.09, 0, -0.03, 0.345, 0.5);
  }
};
export function wReku(m, k) {
  const d = m.userData.A?.[1]?.[2];
  if (!d || m.userData.bron === k) return;
  if (m.userData.bronM) d.remove(m.userData.bronM);
  m.userData.bron = k;
  m.userData.bronM = null;
  if (!k) return;
  if (!M[k]) {
    M[k] = new THREE.Group();
    ROB[k](M[k]);
  }
  const g = M[k].clone();
  d.add(g);
  m.userData.bronM = g;
}
/* broń palną widać tylko przy strzale, ręczną w bójce */
function wez() {
  const p = G.p;
  if (!p?.m) return;
  const w = G.wreczna();
  wReku(p.m, p.celT > G.time ? palna()?.id : w && (w.id === 'lom' || (p.cd > -3 && p.foe)) ? w.id : null);
}
/* kto co nosi: szabrownicy mają to, co zostało po froncie */
export const uzbroj = a => {
  a.br = Math.random() < 0.3 ? 'obrzyn' : Math.random() < 0.75 ? 'pistolet' : 'tt';
  wReku(a.m, a.br);
};
export const upusc = a => {
  if (!a.br || a.wzieta) return;
  a.wzieta = 1;
  const k = a.br,
    B = BRON[k],
    q = {
      x: a.x,
      z: a.z,
      r: 2.2,
      pri: 1,
      label: `Zabierz broń: ${B.n}`,
      when: () => !a.dead,
      fn: () => {
        const i = G.spots.indexOf(q);
        if (i >= 0) G.spots.splice(i, 1);
        wReku(a.m, null);
        C.give(B.am, 3);
        if (!has(k)) C.give(k);
      }
    };
  G.spots.push(q);
};
export function setupBron() {
  let w = 0;
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if ((w += dt) < 0.1) return;
    w = 0;
    wez();
    for (const a of G.actors) if (a.br && a.down) upusc(a);
    for (let i = G.spots.length - 1; i > G.spots.length - 9 && i >= 0; i--)
      if (G.spots[i].label?.startsWith?.('Zabierz broń') && !G.spots[i].when()) G.spots.splice(i, 1);
  };
}
