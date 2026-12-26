// Nowe wnętrza: mieszkanie sąsiada, kanały, poczekalnia dworcowa, remiza. Dopisują się do ROOMS przed setupRooms.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { ROOMS, basic, bed, wardrobe, radio, armchair, PLAK, winL, noc, clock, txt, old } from './rooms.js';
import { PL } from './city.js';
const { G } = C,
  PI = Math.PI,
  R = Math.random;
/* latarka w kanale: światło idzie za graczem */
export const LOK = {
  kol: '#5c5344',
  rozw: 0.7,
  id: '',
  dom: 0,
  dziura: 0,
  drzwi: 0,
  k: { p: [2, 1.3, 10], t: [2, 0.5, 5], c: '#ffd9a0', i: 24, a: 0.7, n: 0.85, d: 17 },
  o: { p: [2, 2, 10], c: '#c08a50', i: 0.6, d: 6 }
};
const pickC = () => ['#5a2a22', '#2a3a4a', '#4a4a2a', '#6a5a3a', '#33302a'][(R() * 5) | 0];
export const LAT = { p: [2, 1.5, 9], t: [6, 0.6, 9], c: '#ffd9a0', i: 30, a: 0.72, n: 0.8, d: 20 },
  LAT2 = { p: [2, 1.9, 9], c: '#c08a50', i: 0.7, d: 6 };
/* wyjścia z kanału: pokój x,z i strona drabiny */
export const DRAB = [
  [1.3, 7.8, 'W'],
  [6.5, 1.3, 'N'],
  [14.5, 16.7, 'S'],
  [22.5, 1.3, 'N'],
  [30.5, 16.7, 'S'],
  [38.5, 1.3, 'N'],
  [44.7, 7.8, 'E']
];
export const ROZK = [
  ['5:12', 'Głogów'],
  ['7:40', 'Wrocław'],
  ['13:05', 'Rudna'],
  ['16:30', 'Wrocław'],
  ['21:55', 'Głogów']
];
const NOWE = [
  {
    id: 'mieszkanie',
    n: 'Cudze mieszkanie',
    x: 1350,
    z: 470,
    w: 9,
    d: 7,
    h: 2.9,
    look: [5, 2],
    out: [1.4, 6.1],
    solid: [
      [0, 1, 1, 3, 1],
      [2, 0, 4, 1, 1],
      [6, 0, 9, 3, 1],
      [4, 3, 5, 5, 1],
      [8, 4, 9, 6, 2]
    ],
    light: d => ({
      key: { p: [4.6, 1.9, 4], t: [4.6, 0, 3.8], c: '#ffbe78', i: G.mieszk?.swiatlo ? 13 : 2.2, a: 1.25, n: 0.7, d: 11 },
      win: winL(d, [0.1, -0.62, 0.8], 1.25),
      cool: { p: [5, 2.5, 0.4], t: [4.4, 0, 5], c: noc(d, '#7f9fe0', '#c8d4dc'), i: 12, a: 1.05, n: 1, d: 10 },
      pt: { p: [0.8, 1.1, 2], c: '#ff8a48', i: 1.6, d: 4 },
      hemi: ['#55607a', '#3a2a1c', 0.55],
      ex: 1.7,
      sat: 0.76
    }),
    build(k) {
      const M = G.mieszk || { kol: '#6a6a50', id: 'x' };
      basic(k);
      k.tex('tapeta', 'tkanina', { c: M.kol, pas: '#8a7a5a', r: 0.9 }, 1.1, { b: 0.4 });
      k.tex('podl', 'deski', { c: '#523a22', n: 6, wear: 0.5, r: 0.5 }, 1.9);
      k.tex('sufit', 'tynk', { c: '#8d8571', peel: 0.8 }, 3);
      k.tex('firana', 'tkanina', { c: '#cfc6ae' }, 0.4);
      k.tex('koc', 'tkanina', { c: '#4a5a6a', pas: '#c0a468' }, 0.55);
      k.tex('posciel', 'tkanina', { c: '#cfc8b6' }, 0.3, { b: 0.6 });
      k.tex('dywan', 'tkanina', { c: '#4a2c28', pas: '#a08a4a' }, 0.8);
      k.tex('obicie', 'tkanina', { c: '#5a4e3e' }, 0.35);
      const O = { base: 'drewno', bh: 0.15 };
      k.wall('N', 'tapeta', [{ a: 4.4, b: 5.8, y0: 0.85, y1: 2.35, t: 'win', cur: 'firana', cl: 0.12, cw: 0.45, sk: 0.08 }], O);
      k.wall('E', 'tapeta', [], O);
      k.wall('W', 'tapeta', [], O);
      k.wall('S', 'tapeta', [{ a: 7.1, b: 8.05, y0: 0, y1: 2.05, t: 'door' }], O);
      k.slab('podl', 'sufit');
      k.sf('dywan', 1, 1, (u, v) => [3 + u * 3, 0.012, 2.8 + v * 2.4], { sz: [3, 2.4], j: 0 });
      bed(k, 7.4, 1.5, 0, 1.5, 'koc');
      wardrobe(k, 8.62, 5, -PI / 2, 1.7);
      /* komoda z szufladami */ k.sh(3, 0.4, 1.8, 0.7, 0.6);
      k.bx('drewno', 1.7, 0.95, 0.55, 3, 0.06, 0.34, { r: 0.02 });
      for (const y of [0.14, 0.42, 0.7])
        for (const e of [-1, 1]) {
          k.bx('drewno', 0.78, 0.24, 0.02, 3 + e * 0.41, y, 0.62, { r: 0.008 });
          k.sp('mosiadz', 0.016, 3 + e * 0.41, y + 0.12, 0.65, { n: 8 });
        }
      radio(k, 2.6, 1.01, 0.34, 0.1, 0.5, M.swiatlo);
      k.frame(0.3, 0.4, PLAK.slub, 3.5, 1.3, {});
      k.glass(3.6, 1.01, 0.4, { r: 0.035, h: 0.1 });
      /* kuchnia węglowa */ k.sh(0.5, 2, 1, 1.9, 0.7);
      k.bx('biel', 0.85, 0.8, 1.7, 0.46, 0, 2, { r: 0.02 });
      k.bx('zelazo', 0.9, 0.05, 1.75, 0.47, 0.8, 2, { r: 0.01 });
      k.em(new THREE.BoxGeometry(0.01, 0.06, 0.2), '#ff6a20', 2, 0.9, 0.4, 1.6);
      k.la(
        'emalia',
        [
          [0, 0],
          [0.13, 0],
          [0.15, 0.02],
          [0.15, 0.16]
        ],
        0.45,
        0.85,
        1.6,
        { n: 20, two: 1 }
      );
      k.la(
        'zelazo',
        [
          [0, 0],
          [0.1, 0],
          [0.12, 0.05],
          [0.05, 0.16],
          [0, 0.17]
        ],
        0.45,
        0.85,
        2.4,
        { n: 18 }
      );
      k.cy('rura', 0.06, 0.06, 2, 0.2, 0.85, 2.75, { n: 12 });
      k.rtable(4.5, 4, 0.5);
      k.chair(4.5, 4.9, PI);
      k.chair(3.7, 3.9, PI / 2);
      k.ash(4.4, 0.76, 4.1);
      k.glass(4.7, 0.76, 3.85, { r: 0.035, h: 0.1, f: '#6a3a18' });
      k.paper(4.3, 0.76, 3.8, 0.2);
      if (M.fotel !== 0) armchair(k, 6.6, 4.4, -2.2);
      k.on('W', () => {
        k.frame(0.62, 0.44, M.id === 'gil' ? PLAK.slub : PLAK.widok, 1.6, 1.8);
        k.switch_(0.5);
      });
      k.on('E', () => k.frame(0.8, 0.55, PLAK.widok, 1.5, 1.9));
      k.on('S', () => {
        clock(k, 4.6, 2);
        if (M.plakat) k.poster(0.5, 0.7, PLAK[M.plakat], 3, 1.75);
      });
      k.lamp(4.5, 4, 2, { cr: 1.5, ck: M.swiatlo ? 0.1 : 0.02 });
      k.corners(0.5, 0.6);
      k.dust(80, 6, 0, 9, 0, 7, 0.4, 0.03);
    }
  },
  {
    id: 'kanal',
    n: 'Kanały',
    x: 1350,
    z: 500,
    w: 46,
    d: 18,
    h: 2.7,
    look: [23, 9],
    out: [1.3, 7.8],
    lock: () => 1,
    solid: [
      [0, 0, 5, 7, 4],
      [8, 0, 21, 7, 4],
      [24, 0, 37, 7, 4],
      [40, 0, 46, 7, 4],
      [0, 11, 13, 18, 4],
      [16, 11, 29, 18, 4],
      [32, 11, 46, 18, 4]
    ],
    npc: () => [
      [
        { coat: '#2e3230', pants: '#23261f', hat: 'kaszkiet', hatC: '#22241f', must: 1, long: 0, age: 0.6 },
        22.6,
        8,
        'Szczurołap Olek',
        { yaw: 0, fn: a => G.szczurolap?.(a) }
      ]
    ],
    light: () => ({ key: LAT, pt: LAT2, hemi: ['#5a6c74', '#2c3630', 0.75], ex: 1.8, sat: 0.7 }),
    build(k) {
      basic(k);
      k.tex('mur', 'cegla', { c: '#5a4438', d: '#2e2c28' }, 2.2);
      k.tex('podl', 'beton', { c: '#3e403a', r: 0.5 }, 2.4);
      k.tex('sufit', 'beton', { c: '#34342f' }, 2.4);
      k.tex('woda', 'gladkie', { c: '#141d1a', r: 0.06 }, 1, { env: 1.6 });
      for (const q of 'NESW') k.wall(q, 'mur', []);
      k.slab('podl', 'sufit');
      const rr = this.solid;
      for (const [a, b, c, d] of rr) k.bx('mur', c - a, 2.72, d - b, (a + c) / 2, 0, (b + d) / 2, { r: 0, w: 1, j: 0 });
      k.bx('woda', 46, 0.012, 1.3, 23, 0.004, 9.2, { r: 0 });
      for (const z of [8.5, 9.9]) k.bx('podl', 46, 0.05, 0.12, 23, 0, z, { r: 0, w: 1 });
      for (let x = 2; x < 46; x += 4) {
        const o = (x > 4.5 && x < 8.5) || (x > 20.5 && x < 24.5) || (x > 36.5 && x < 40.5);
        if (!o) k.bx('mur', 0.4, 2.7, 0.22, x, 0, 7.05, { r: 0, w: 1 });
        k.bx('mur', 0.4, 0.25, 4, x, 2.45, 9, { r: 0, w: 1 });
      }
      k.tu(
        'rura',
        [
          [0, 2.2, 10.8],
          [15, 2.15, 10.8],
          [30, 2.2, 10.8],
          [46, 2.15, 10.8]
        ],
        0.09
      );
      k.tu(
        'rura',
        [
          [0, 1.9, 10.86],
          [23, 1.88, 10.86],
          [46, 1.9, 10.86]
        ],
        0.05
      );
      for (const [x, z, s] of DRAB) {
        const v = s === 'N' ? [x, z - 1.1, 0] : s === 'S' ? [x, z + 1.1, 0] : s === 'W' ? [x - 1.1, z, PI / 2] : [x + 1.1, z, PI / 2];
        k.at(v[0], 0, v[1], v[2], () => {
          for (const e of [-0.22, 0.22])
            k.tu(
              'zelazo',
              [
                [e, 0, 0],
                [e, 2.7, 0]
              ],
              0.022
            );
          for (let y = 0.3; y < 2.7; y += 0.32)
            k.tu(
              'zelazo',
              [
                [-0.22, y, 0],
                [0.22, y, 0]
              ],
              0.016
            );
        });
        k.em(new THREE.CircleGeometry(0.36, 20).rotateX(PI / 2), '#8fa8d0', 1.1, v[0], 2.69, v[1]);
      }
      for (const [x, z] of [
        [19, 7.5],
        [27, 10.6],
        [34, 7.5]
      ]) {
        k.crate(0.6, 0.4, 0.5, x, 0, z, 0.2);
        k.sack(x + 0.7, 0, z, 0.6);
      }
      k.sf('juta', 1, 1, (u, v) => [16.4 + u * 2, 0.02, 7.15 + v * 0.9], { sz: [2, 1], j: 0 });
      k.dust(120, 0, 0, 46, 7, 11, 0.5, 0.04);
    }
  },
  {
    id: 'poczekalnia',
    n: 'Poczekalnia',
    x: 1420,
    z: 430,
    w: 16,
    d: 10,
    h: 4.2,
    look: [8, 3],
    out: [2, 9],
    hub: () => W.places.dworzec.door,
    solid: [
      [12, 0, 16, 2, 2],
      [3, 3, 11, 4, 1],
      [3, 6, 11, 7, 1],
      [15, 4, 16, 6, 1]
    ],
    npc: () => G.podrozni?.() || [],
    light: d => ({
      key: { p: [7, 3.7, 4.8], t: [7, 0, 4.9], c: '#ffd090', i: 34, a: 1.15, n: 0.8, d: 16 },
      win: winL(d, [0.2, -0.6, 0.75], 1.1),
      cool: { p: [15, 3.4, 9], t: [6, 0.5, 4], c: noc(d, '#6f8fd8', '#c2ced8'), i: 14, a: 1.1, n: 1, d: 18 },
      pt: { p: [13.8, 1.9, 1.4], c: '#ffb060', i: 3, d: 5 },
      hemi: ['#5a6478', '#3a3026', 0.6],
      ex: 1.65,
      sat: 0.74
    }),
    build(k) {
      basic(k);
      k.tex('mur', 'tynk', { c: '#8f8a74', d: '#5a4c3a', peel: 0.7, dirt: 0.5 }, 2.8);
      k.tex('olej', 'tynk', { c: '#44564c', d: '#7a7460', peel: 0.74, r: 0.35 }, 2.2);
      k.tex('podl', 'kafle', { c: '#7a7462', d: '#4a4438', n: 5, mode: 1, r: 0.3 }, 1.6, { env: 1 });
      k.tex('sufit', 'tynk', { c: '#77705e', dirt: 0.6 }, 3);
      const O = { dado: 'olej', hd: 1.5, base: 'drewno' };
      k.wall(
        'N',
        'mur',
        [
          { a: 1.6, b: 3.6, y0: 1.1, y1: 3.3, t: 'win', nx: 3, sk: 0.1 },
          { a: 6, b: 8, y0: 1.1, y1: 3.3, t: 'win', nx: 3, sk: 0.1 }
        ],
        O
      );
      k.wall('E', 'mur', [], O);
      k.wall('W', 'mur', [], O);
      k.wall('S', 'mur', [{ a: 13.4, b: 14.6, y0: 0, y1: 2.2, t: 'door' }], O);
      k.slab('podl', 'sufit');
      for (const z of [3.5, 6.5])
        for (const x of [4.3, 7, 9.7]) {
          k.sh(x, z, 2.5, 0.9, 0.6);
          k.bx('drewno', 2.5, 0.05, 0.42, x, 0.42, z + 0.24, { r: 0.015 });
          k.bx('drewno', 2.5, 0.05, 0.42, x, 0.42, z - 0.24, { r: 0.015 });
          k.bx('drewno', 2.5, 0.5, 0.05, x, 0.47, z, { r: 0.015 });
          for (const e of [-1.15, 1.15]) k.bx('zelazo', 0.06, 0.95, 0.8, x + e, 0, z, { r: 0.01 });
        }
      /* kasa */ k.bx('drewno', 3.9, 1.05, 0.12, 14, 0, 1.9, { r: 0.02 });
      k.bx('drewno', 3.9, 0.06, 0.5, 14, 1.05, 1.85, { r: 0.015 });
      for (let i = 0; i < 14; i++) k.cy('mosiadz', 0.012, 0.012, 1.1, 12.3 + i * 0.27, 1.1, 1.9, { n: 7 });
      k.bx('drewno', 3.9, 0.2, 0.14, 14, 2.2, 1.9, { r: 0.02 });
      k.pic(
        1.4,
        0.2,
        (g, w, h) => {
          g.fillStyle = '#1c1a15';
          g.fillRect(0, 0, w, h);
          txt(g, 'KASA BILETOWA', w / 2, h / 2, h * 0.62, '#e8dcb8');
        },
        14,
        2.3,
        1.98,
        {}
      );
      k.bulbLamp(13, 1.11, 1.7, 0, { k: 4 });
      k.on('N', () => {
        k.pic(
          1.5,
          1.9,
          (g, w, h) => {
            old(g, w, h, '#d5cba6');
            txt(g, 'ODJAZDY', w / 2, h * 0.1, h * 0.1, '#6a1a14');
            ROZK.forEach(([t, m], i) => {
              txt(g, t, w * 0.24, h * (0.27 + i * 0.14), h * 0.08, '#1a1815');
              txt(g, m, w * 0.66, h * (0.27 + i * 0.14), h * 0.07, '#1a1815');
            });
          },
          10,
          2.2,
          0.03,
          { px: 260 }
        );
      });
      k.on('W', () => {
        clock(k, 5, 3.1, 0.34);
        k.poster(0.7, 1, PLAK.bhp, 2.2, 2.1);
        k.poster(0.7, 1, PLAK.jazz, 7.8, 2.1);
      });
      k.on('E', () => {
        k.radiator(3.6, 1.6);
        k.poster(0.8, 1.1, PLAK.kino, 6.4, 2.3);
      });
      k.sh(15.5, 5, 0.9, 1.6, 0.6);
      k.bx('kalor', 0.8, 1.5, 0.8, 15.5, 0, 5, { r: 0.03 });
      k.em(new THREE.BoxGeometry(0.01, 0.1, 0.25), '#ff6a20', 2.4, 15.09, 0.5, 5);
      k.cy('rura', 0.08, 0.08, 2.6, 15.6, 1.5, 5, { n: 12 });
      for (const [x, z, c] of [
        [3.2, 4.6, '#6a4a2a'],
        [8.4, 7.6, '#3a4a3a'],
        [10.6, 4.7, '#7a3a2a']
      ]) {
        k.bx('skaj', 0.62, 0.42, 0.2, x, 0, z, { r: 0.03, c });
        k.tu(
          'zelazo',
          [
            [x - 0.08, 0.42, z],
            [x, 0.48, z],
            [x + 0.08, 0.42, z]
          ],
          0.01
        );
      }
      k.lamp(7, 4.8, 3.6, { cr: 2.2, ck: 0.1 });
      k.corners(0.5, 0.7);
      k.dust(140, 4, 0, 14, 0, 9, 0.5, 0.03);
    }
  },
  {
    id: 'remiza',
    n: 'Remiza: wesele',
    x: 1420,
    z: 470,
    w: 18,
    d: 12,
    h: 4.4,
    look: [9, 4],
    out: [2, 11],
    hub: () => PL.remiza?.door,
    wid: () => G.wes,
    solid: [
      [4, 2, 14, 4, 1],
      [6, 0, 12, 1, 1],
      [0, 3, 1, 8, 1]
    ],
    npc: () => G.weselnicy?.() || [],
    light: d => ({
      key: { p: [9, 3.9, 6.5], t: [9, 0, 6], c: '#ffc878', i: 40, a: 1.2, n: 0.8, d: 17 },
      cool: { p: [1, 3.6, 11], t: [10, 0.5, 5], c: '#c86a50', i: 16, a: 1.1, n: 1, d: 18 },
      pt: { p: [9, 1.9, 2.4], c: '#ffb060', i: 5, d: 8 },
      hemi: ['#6a5a58', '#40301f', 0.7],
      ex: 1.65,
      sat: 0.85
    }),
    build(k) {
      basic(k);
      k.tex('mur', 'tynk', { c: '#a89a78', d: '#6a4a34', peel: 0.76, dirt: 0.4 }, 2.8);
      k.tex('olej', 'tynk', { c: '#6a2a22', d: '#4a2018', peel: 0.78, r: 0.35 }, 2.2);
      k.tex('podl', 'deski', { c: '#5a3e24', n: 6, wear: 0.8, r: 0.5 }, 1.9);
      k.tex('sufit', 'deski', { c: '#4a3826', n: 5 }, 2.4);
      k.tex('obrus', 'tkanina', { c: '#dcd6c6' }, 0.4, { b: 0.5 });
      const O = { dado: 'olej', hd: 1.4, base: 'drewno' };
      k.wall('N', 'mur', [], O);
      k.wall('E', 'mur', [], O);
      k.wall('W', 'mur', [], O);
      k.wall('S', 'mur', [{ a: 15.4, b: 16.6, y0: 0, y1: 2.2, t: 'door' }], O);
      k.slab('podl', 'sufit');
      /* długi stół z obrusem */ k.sh(9, 3, 10, 1.6, 0.6);
      k.bx('obrus', 9.8, 0.04, 1.3, 9, 0.75, 3, { r: 0.01 });
      for (const e of [-1, 1])
        k.sf('obrus', 60, 3, (u, v) => [4.1 + u * 9.8, 0.77 - v * 0.42, 3 + e * (0.65 + 0.025 * Math.sin(u * 90) * v)], { sz: [9.8, 0.4] });
      for (let i = 0; i < 9; i++) {
        const x = 4.8 + i * 1.05;
        k.bottle(x, 0.79, 3 + (i % 2 ? 0.2 : -0.2), { h: 0.28, r: 0.04 });
        for (const e of [-1, 1]) {
          k.glass(x + 0.3, 0.79, 3 + e * 0.35, { r: 0.028, h: 0.07 });
          k.cy('biel', 0.1, 0.12, 0.015, x, 0.79, 3 + e * 0.45, { n: 18 });
        }
      }
      for (let i = 0; i < 8; i++) {
        k.chair(4.8 + i * 1.2, 4.1, PI);
        k.chair(4.8 + i * 1.2, 1.9, 0);
      }
      /* podest orkiestry */ k.bx('podl', 6, 0.35, 1.2, 9, 0, 0.6, { r: 0.01 });
      k.cy('skaj', 0.3, 0.3, 0.45, 10.6, 0.5, 0.6, { rx: PI / 2, n: 24 });
      k.bx('skaj', 0.46, 0.38, 0.22, 8, 0.36, 0.5, { r: 0.04, c: '#7a1c18' });
      k.stool(7.6, 0.7, 0.8);
      k.sh(0.5, 5.5, 0.9, 5, 0.6);
      k.bx('skrz', 0.8, 0.85, 4.8, 0.5, 0, 5.5, { r: 0.02 });
      for (let i = 0; i < 7; i++) k.bottle(0.5, 0.86, 3.6 + i * 0.6, { h: 0.26, r: 0.04, c: i % 2 ? '#4a5a2a' : '#8a5a2a' });
      for (let i = 0; i < 10; i++) {
        const x = 1 + i * 1.75;
        k.tu(
          'plain',
          [
            [x, 4.2, 0.2],
            [x + 0.9, 3.5, 5.5],
            [x, 4.2, 11.8]
          ],
          0.012,
          { c: ['#c8403a', '#e0c050', '#4a7a5a'][i % 3] }
        );
      }
      for (let i = 0; i < 12; i++) k.em(new THREE.SphereGeometry(0.04, 8, 6), ['#ffb060', '#ff7050', '#ffe0a0'][i % 3], 2, 2 + i * 1.3, 3.5, 5.5);
      k.on('N', () => {
        k.pic(
          3.4,
          0.6,
          (g, w, h) => {
            old(g, w, h, '#e0d6b8');
            txt(g, 'SZCZĘŚCIA MŁODEJ PARZE', w / 2, h / 2, h * 0.42, '#8e1b14');
          },
          9,
          3.3,
          0.04,
          { px: 200 }
        );
      });
      k.on('E', () => {
        k.poster(0.7, 1, PLAK.bhp, 3, 2);
        clock(k, 7, 2.6);
      });
      k.on('W', () => k.frame(1, 0.7, PLAK.widok, 2.4, 2.3));
      k.corners(0.5, 0.7);
      k.dust(150, 9, 0, 16, 0, 9, 0.5, 0.03);
    }
  },
  {
    id: 'lokal',
    n: 'Ciemne wnętrze',
    x: 1420,
    z: 500,
    w: 16,
    d: 12,
    h: 3,
    look: [2, 5],
    out: [2.2, 10.8],
    solid: [
      [5, 0, 6, 12, 3],
      [0, 6, 2, 7, 3],
      [3, 6, 5, 7, 3],
      [6, 6, 12, 7, 3],
      [13, 6, 16, 7, 3],
      [0, 8, 1, 10, 1],
      [0, 1, 1, 4, 2],
      [3, 0, 5, 1, 1],
      [8, 0, 10, 1, 1],
      [14, 0, 16, 1, 2],
      [10, 3, 12, 4, 1],
      [15, 8, 16, 10, 2],
      [9, 10, 11, 12, 1],
      [7, 11, 8, 12, 1]
    ],
    light: d => ({
      key: LOK.k,
      win: winL(d, [0.12, -0.6, 0.8], 1.5),
      cool: { p: [12, 2.7, 0.5], t: [11, 0, 6], c: noc(d, '#7f9fe0', '#c8d4dc'), i: 14, a: 1.1, n: 1, d: 13 },
      pt: LOK.o,
      hemi: ['#55647e', '#2e2620', 0.62],
      ex: 1.75,
      sat: 0.66
    }),
    build(k) {
      const v = LOK.rozw;
      basic(k);
      k.tex('tapeta', 'tynk', { c: LOK.kol, d: '#7a6a54', peel: v, dirt: 0.6 }, 2.2);
      k.tex('podl', 'deski', { c: '#4a3622', n: 6, wear: 0.9, r: 0.7 }, 1.9);
      k.tex('sufit', 'tynk', { c: '#7d7663', d: '#4a4030', peel: v, dirt: 0.6 }, 3);
      k.tex('mur', 'cegla', { c: '#6a3324', wap: 0.25, w: '#8a8272' }, 1.6);
      k.tex('koc', 'tkanina', { c: '#4a4a44', pas: '#6a6250' }, 0.55);
      k.tex('firana', 'tkanina', { c: '#8f8870' }, 0.4);
      k.tex('posciel', 'tkanina', { c: '#8f8a78' }, 0.3, { b: 0.6 });
      const O = { base: 'drewno', bh: 0.12 };
      k.wall(
        'N',
        'tapeta',
        [
          { a: 7, b: 8.3, y0: 0.9, y1: 2.35, t: 'win', cur: 'firana', cl: 0.3, cw: 0.3, sk: 0.12 },
          { a: 11.6, b: 13, y0: 0.9, y1: 2.35, t: 'win', sk: 0.16 }
        ],
        O
      );
      k.wall('E', 'tapeta', [], O);
      k.wall('W', 'tapeta', [], O);
      k.wall('S', 'tapeta', [{ a: 13.3, b: 14.3, y0: 0, y1: 2.05, t: 'door' }], O);
      k.slab('podl', 'sufit');
      /* ściany działowe z przejściami */ const S_ = (a, b, c, d, y0 = 0, y1 = 3) =>
        k.bx('tapeta', b - a, y1 - y0, d - c, (a + b) / 2, y0, (c + d) / 2, { r: 0, j: 0, w: 1 });
      S_(5.3, 5.7, 0, 3);
      S_(5.3, 5.7, 4, 9);
      S_(5.3, 5.7, 10, 12);
      S_(5.3, 5.7, 3, 4, 2.15);
      S_(5.3, 5.7, 9, 10, 2.15);
      S_(0, 2, 6.3, 6.7);
      S_(3, 5.3, 6.3, 6.7);
      S_(2, 3, 6.3, 6.7, 2.15);
      S_(5.7, 12, 6.3, 6.7);
      S_(13, 16, 6.3, 6.7);
      S_(12, 13, 6.3, 6.7, 2.15);
      for (const [x, z, r] of [
        [2.5, 6.5, 0],
        [12.5, 6.5, 0],
        [5.5, 9.5, 1],
        [5.5, 3.5, 1]
      ])
        for (const e of [-1, 1])
          r ? k.bx('drewno', 0.46, 2.18, 0.07, x, 0, z + e * 0.5, { r: 0.01 }) : k.bx('drewno', 0.07, 2.18, 0.46, x + e * 0.5, 0, z, { r: 0.01 });
      if (!LOK.drzwi) {
        k.bx('drewno', 0.06, 2.12, 0.96, 5.5, 0, 9.5, { r: 0.01 });
        k.sp('mosiadz', 0.03, 5.44, 1.05, 9.86, { n: 8 });
        k.sp('mosiadz', 0.03, 5.56, 1.05, 9.86, { n: 8 });
      } else k.at(5.72, 0, 9.05, 0.9, () => k.bx('drewno', 0.06, 2.1, 0.9, 0, 0, 0.1, { r: 0.01 }));
      const ceg = (n, x, z, sx, sz, h) => {
        for (let i = 0; i < n; i++)
          k.bx('mur', 0.24, 0.09, 0.13, x + (R() - 0.5) * sx, R() * h * (1 - (i / n) * 0.4), z + (R() - 0.5) * sz, {
            r: 0,
            ry: R() * 3,
            rx: R() * 0.8,
            rz: R() * 0.6
          });
      };
      if (!LOK.dziura) {
        ceg(95, 5.5, 3.5, 0.9, 0.95, 1.7);
        k.bx('drewno', 0.1, 2.1, 0.14, 5.35, 0.1, 3.5, { rz: 0.3, rx: 0.35 });
        k.bx('drewno', 0.1, 1.9, 0.14, 5.7, 0.1, 3.4, { rz: -0.35, rx: -0.3 });
      } else {
        ceg(26, 6.6, 4.6, 1.2, 0.8, 0.25);
        ceg(20, 4.4, 4.7, 0.9, 0.7, 0.2);
      }
      k.sh(5.5, 3.5, 1.4, 1.4, 0.6);
      for (let i = 0; i < 16; i++) ceg(1, 1 + R() * 14, 1 + R() * 10, 0.3, 0.3, 0.02);
      /* sień: skrzynia, wieszak */ k.sh(0.5, 9, 0.9, 1.8, 0.7);
      k.bx('skrz', 0.75, 0.6, 1.6, 0.45, 0, 9, { r: 0.01 });
      for (const z of [8.45, 9.55]) k.bx('zelazo', 0.77, 0.62, 0.05, 0.45, 0, z, { r: 0 });
      k.on('W', () => {
        for (let i = 0; i < 4; i++)
          k.tu(
            'mosiadz',
            [
              [7.4 + i * 0.2, 1.7, 0.01],
              [7.4 + i * 0.2, 1.68, 0.08],
              [7.4 + i * 0.2, 1.74, 0.1]
            ],
            0.01
          );
      });
      /* kuchnia: kredens z wyrwanymi drzwiczkami, piec */ k.sh(0.5, 2.5, 0.9, 3, 0.7);
      k.bx('drewno', 0.62, 0.85, 2.8, 0.34, 0.04, 2.5, { r: 0.015 });
      k.bx('drewno', 0.3, 1.1, 2.7, 0.18, 0.95, 2.5, { r: 0.01 });
      for (const y of [1.25, 1.6])
        for (let i = 0; i < 6; i++)
          if (R() < 0.6)
            k.la(
              'emalia',
              [
                [0, 0],
                [0.06, 0.004],
                [0.09, 0.02]
              ],
              0.36,
              y,
              1.4 + i * 0.42,
              { n: 14, two: 1 }
            );
      k.at(0.72, 0.1, 3.4, 0.8, () => k.bx('drewno', 0.03, 0.7, 0.6, 0, 0, 0.3, { r: 0.005 }));
      k.bx('biel', 1.7, 0.82, 0.8, 4, 0, 0.45, { r: 0.02 });
      k.bx('zelazo', 1.75, 0.05, 0.85, 4, 0.82, 0.45, { r: 0.01 });
      k.bx('czarne', 0.4, 0.25, 0.03, 3.6, 0.2, 0.86, { r: 0.01 });
      k.cy('rura', 0.06, 0.06, 2.1, 4.6, 0.87, 0.2, { n: 12 });
      k.la(
        'zelazo',
        [
          [0, 0],
          [0.1, 0],
          [0.12, 0.05],
          [0.05, 0.16],
          [0, 0.17]
        ],
        3.7,
        0.87,
        0.45,
        { n: 16 }
      );
      k.stool(3.4, 4.7, 0.45);
      /* salon: biurko, regał, stół, deska */ k.table(1.9, 0.8, 9, 0.5, 0, {
        f: () => {
          k.paper(-0.4, 0, 0.1, 0.3);
          k.paper(0.1, 0, -0.1, -0.5);
          k.bottle(0.6, 0, 0);
        }
      });
      k.sh(15, 0.5, 1.9, 0.8, 0.7);
      for (const y of [0.05, 0.5, 0.95, 1.4, 1.85]) k.bx('drewno', 1.9, 0.04, 0.4, 15, y, 0.3, { r: 0.005 });
      for (const x of [14.07, 15.93]) k.bx('drewno', 0.04, 2, 0.42, x, 0, 0.3, { r: 0.005 });
      for (const y of [0.54, 0.99, 1.44])
        for (let i = 0; i < 13; i++)
          if (R() < 0.55) k.bx('plain', 0.05, 0.2 + R() * 0.08, 0.16, 14.2 + i * 0.13, y, 0.3, { r: 0.003, rz: R() < 0.2 ? 0.3 : 0, c: pickC() });
      k.rtable(11, 3.5, 0.55);
      k.chair(11.1, 4.6, 2.8);
      k.at(9.4, 0.2, 3.6, 0.7, () => k.chair(0, 0, 0));
      k.bx('drewno', 0.22, 0.03, 1.1, 7.4, 0.012, 4.9, { r: 0.004, ry: 0.06, c: '#8a6a48' });
      k.quad('D', [7.1, 0.009, 4.3], [7.1, 0.009, 5.5], [7.75, 0.009, 5.5], [7.75, 0.009, 4.3], 0.5, 0.5);
      /* sypialnia: szafa, łóżko, walizka */ wardrobe(k, 15.6, 9, -PI / 2, 1.8);
      bed(k, 10, 11, 0, 1.3, 'koc');
      k.at(7.5, 0, 11.4, 0.2, () => {
        k.bx('skrz', 0.72, 0.24, 0.46, 0, 0, 0, { r: 0.03, g: 2 });
        for (const x of [-0.2, 0.2]) k.bx('mosiadz', 0.05, 0.06, 0.02, x, 0.1, -0.24, { r: 0.004 });
      });
      if (LOK.dom) {
        k.sf('koc', 1, 1, (u, v) => [11.7 + u * 1.5, 0.014, 9.4 + v * 1.4], { sz: [1.5, 1.4], j: 0 });
        k.em(new THREE.SphereGeometry(0.03, 8, 6), '#ffb050', 6, 13.4, 0.2, 10);
        k.la(
          'mosiadz',
          [
            [0, 0],
            [0.05, 0],
            [0.05, 0.12],
            [0.03, 0.16]
          ],
          13.4,
          0,
          10,
          { n: 12 }
        );
      }
      k.on('E', () => k.frame(0.7, 0.5, PLAK.widok, 3, 1.7));
      k.on('N', () =>
        k.pic(
          0.7,
          0.5,
          (g, w, h) => {
            g.fillStyle = '#6a6250';
            g.fillRect(0, 0, w, h);
          },
          9.6,
          1.8,
          0.012,
          { px: 60 }
        )
      );
      k.lamp(10.5, 3.4, 2.1, { cone: 0, k: 0.1 });
      k.corners(0.75, 0.8);
      k.dust(170, 7, 0, 16, 0, 12, 0.5, 0.035);
    }
  }
];
ROOMS.push(...NOWE);
export const pok = id => ROOMS.find(r => r.id === id);
/* punkt w pokoju (współrzędne pokoju) */
export const wPok = (id, x, z, o) => {
  const r = pok(id),
    q = { x: r.x + x, z: r.z + z, r: 1.5, ...o };
  G.spots.push(q);
  return q;
};
export const jestem = id => {
  const r = pok(id),
    p = G.p;
  return p?.indoor && p.x > r.x - 1 && p.x < r.x + r.w + 1 && p.z > r.z - 1 && p.z < r.z + r.d + 1;
};
/* budynek remizy trzeba znać, zanim powstaną wejścia */
export function wybierzRemize() {
  const T = Object.values(PL)
    .map(q => q?.door)
    .filter(Boolean);
  let b = null,
    d = 1e9;
  for (const q of W.doorsAll) {
    if (!['kam', 'dom', 'hala'].includes(q.k) || T.some(t => C.dist(t, q.door) < 9) || G.spots.some(t => C.dist(t, q.door) < 6)) continue;
    const e = Math.hypot(q.door.x - 610, q.door.z - 180);
    if (e < d) {
      d = e;
      b = q;
    }
  }
  PL.remiza = b;
  W.sign(C.scene, 'STRAŻ POŻARNA', b, { c: '#f0ead8', bg: '#7a1a16', neon: 0, w: 3.8 });
}
