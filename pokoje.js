// Nowe wnętrza: mieszkanie sąsiada, kanały, poczekalnia dworcowa, remiza. Dopisują się do ROOMS przed setupRooms.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { ROOMS, basic, bed, wardrobe, radio, armchair, PLAK, winL, noc, clock, txt, old } from './rooms.js';
import { PL } from './city.js';
const { G } = C, PI = Math.PI, R = Math.random;
/* latarka w kanale: światło idzie za graczem */
export const LAT = { p: [2, 1.5, 9], t: [6, .6, 9], c: '#ffd9a0', i: 30, a: .72, n: .8, d: 20 }, LAT2 = { p: [2, 1.9, 9], c: '#c08a50', i: .7, d: 6 };
/* wyjścia z kanału: pokój x,z i strona drabiny */
export const DRAB = [[1.3, 7.8, 'W'], [6.5, 1.3, 'N'], [14.5, 16.7, 'S'], [22.5, 1.3, 'N'], [30.5, 16.7, 'S'], [38.5, 1.3, 'N'], [44.7, 7.8, 'E']];
export const ROZK = [['5:12', 'Głogów'], ['7:40', 'Wrocław'], ['13:05', 'Rudna'], ['16:30', 'Wrocław'], ['21:55', 'Głogów']];
const NOWE = [
  { id: 'mieszkanie', n: 'Cudze mieszkanie', x: 1350, z: 470, w: 9, d: 7, h: 2.9, look: [5, 2], out: [1.4, 6.1],
    solid: [[0, 1, 1, 3, 1], [2, 0, 4, 1, 1], [6, 0, 9, 3, 1], [4, 3, 5, 5, 1], [8, 4, 9, 6, 2]],
    light: d => ({ key: { p: [4.6, 1.9, 4], t: [4.6, 0, 3.8], c: '#ffbe78', i: G.mieszk?.swiatlo ? 13 : 2.2, a: 1.25, n: .7, d: 11 }, win: winL(d, [.1, -.62, .8], 1.25), cool: { p: [5, 2.5, .4], t: [4.4, 0, 5], c: noc(d, '#7f9fe0', '#c8d4dc'), i: 12, a: 1.05, n: 1, d: 10 }, pt: { p: [.8, 1.1, 2], c: '#ff8a48', i: 1.6, d: 4 }, hemi: ['#55607a', '#3a2a1c', .55], ex: 1.7, sat: .76 }),
    build(k) {
      const M = G.mieszk || { kol: '#6a6a50', id: 'x' }; basic(k); k.tex('tapeta', 'tkanina', { c: M.kol, pas: '#8a7a5a', r: .9 }, 1.1, { b: .4 }); k.tex('podl', 'deski', { c: '#523a22', n: 6, wear: .5, r: .5 }, 1.9); k.tex('sufit', 'tynk', { c: '#8d8571', peel: .8 }, 3); k.tex('firana', 'tkanina', { c: '#cfc6ae' }, .4); k.tex('koc', 'tkanina', { c: '#4a5a6a', pas: '#c0a468' }, .55); k.tex('posciel', 'tkanina', { c: '#cfc8b6' }, .3, { b: .6 }); k.tex('dywan', 'tkanina', { c: '#4a2c28', pas: '#a08a4a' }, .8); k.tex('obicie', 'tkanina', { c: '#5a4e3e' }, .35);
      const O = { base: 'drewno', bh: .15 }; k.wall('N', 'tapeta', [{ a: 4.4, b: 5.8, y0: .85, y1: 2.35, t: 'win', cur: 'firana', cl: .12, cw: .45, sk: .08 }], O); k.wall('E', 'tapeta', [], O); k.wall('W', 'tapeta', [], O); k.wall('S', 'tapeta', [{ a: 7.1, b: 8.05, y0: 0, y1: 2.05, t: 'door' }], O); k.slab('podl', 'sufit'); k.sf('dywan', 1, 1, (u, v) => [3 + u * 3, .012, 2.8 + v * 2.4], { sz: [3, 2.4], j: 0 });
      bed(k, 7.4, 1.5, 0, 1.5, 'koc'); wardrobe(k, 8.62, 5, -PI / 2, 1.7);
      /* komoda z szufladami */ k.sh(3, .4, 1.8, .7, .6); k.bx('drewno', 1.7, .95, .55, 3, .06, .34, { r: .02 }); for (const y of [.14, .42, .7]) for (const e of [-1, 1]) { k.bx('drewno', .78, .24, .02, 3 + e * .41, y, .62, { r: .008 }); k.sp('mosiadz', .016, 3 + e * .41, y + .12, .65, { n: 8 }); } radio(k, 2.6, 1.01, .34, .1, .5, M.swiatlo); k.frame(.3, .4, PLAK.slub, 3.5, 1.3, {}); k.glass(3.6, 1.01, .4, { r: .035, h: .1 });
      /* kuchnia węglowa */ k.sh(.5, 2, 1, 1.9, .7); k.bx('biel', .85, .8, 1.7, .46, 0, 2, { r: .02 }); k.bx('zelazo', .9, .05, 1.75, .47, .8, 2, { r: .01 }); k.em(new THREE.BoxGeometry(.01, .06, .2), '#ff6a20', 2, .9, .4, 1.6); k.la('emalia', [[0, 0], [.13, 0], [.15, .02], [.15, .16]], .45, .85, 1.6, { n: 20, two: 1 }); k.la('zelazo', [[0, 0], [.1, 0], [.12, .05], [.05, .16], [0, .17]], .45, .85, 2.4, { n: 18 }); k.cy('rura', .06, .06, 2, .2, .85, 2.75, { n: 12 });
      k.rtable(4.5, 4, .5); k.chair(4.5, 4.9, PI); k.chair(3.7, 3.9, PI / 2); k.ash(4.4, .76, 4.1); k.glass(4.7, .76, 3.85, { r: .035, h: .1, f: '#6a3a18' }); k.paper(4.3, .76, 3.8, .2); if (M.fotel !== 0) armchair(k, 6.6, 4.4, -2.2);
      k.on('W', () => { k.frame(.62, .44, M.id === 'gil' ? PLAK.slub : PLAK.widok, 1.6, 1.8); k.switch_(.5); }); k.on('E', () => k.frame(.8, .55, PLAK.widok, 1.5, 1.9)); k.on('S', () => { clock(k, 4.6, 2); if (M.plakat) k.poster(.5, .7, PLAK[M.plakat], 3, 1.75); }); k.lamp(4.5, 4, 2, { cr: 1.5, ck: M.swiatlo ? .1 : .02 }); k.corners(.5, .6); k.dust(80, 6, 0, 9, 0, 7, .4, .03);
    } },
  { id: 'kanal', n: 'Kanały', x: 1350, z: 500, w: 46, d: 18, h: 2.7, look: [23, 9], out: [1.3, 7.8], lock: () => 1,
    solid: [[0, 0, 5, 7, 4], [8, 0, 21, 7, 4], [24, 0, 37, 7, 4], [40, 0, 46, 7, 4], [0, 11, 13, 18, 4], [16, 11, 29, 18, 4], [32, 11, 46, 18, 4]],
    npc: () => [[{ coat: '#2e3230', pants: '#23261f', hat: 'kaszkiet', hatC: '#22241f', must: 1, long: 0, age: .6 }, 22.6, 8, 'Szczurołap Olek', { yaw: 0, fn: a => G.szczurolap?.(a) }]],
    light: () => ({ key: LAT, pt: LAT2, hemi: ['#5a6c74', '#2c3630', .75], ex: 1.8, sat: .7 }),
    build(k) {
      basic(k); k.tex('mur', 'cegla', { c: '#5a4438', d: '#2e2c28' }, 2.2); k.tex('podl', 'beton', { c: '#3e403a', r: .5 }, 2.4); k.tex('sufit', 'beton', { c: '#34342f' }, 2.4); k.tex('woda', 'gladkie', { c: '#141d1a', r: .06 }, 1, { env: 1.6 });
      for (const q of 'NESW') k.wall(q, 'mur', []); k.slab('podl', 'sufit'); const rr = this.solid; for (const [a, b, c, d] of rr) k.bx('mur', c - a, 2.72, d - b, (a + c) / 2, 0, (b + d) / 2, { r: 0, w: 1, j: 0 });
      k.bx('woda', 46, .012, 1.3, 23, .004, 9.2, { r: 0 }); for (const z of [8.5, 9.9]) k.bx('podl', 46, .05, .12, 23, 0, z, { r: 0, w: 1 });
      for (let x = 2; x < 46; x += 4) { const o = (x > 4.5 && x < 8.5) || (x > 20.5 && x < 24.5) || (x > 36.5 && x < 40.5); if (!o) k.bx('mur', .4, 2.7, .22, x, 0, 7.05, { r: 0, w: 1 }); k.bx('mur', .4, .25, 4, x, 2.45, 9, { r: 0, w: 1 }); }
      k.tu('rura', [[0, 2.2, 10.8], [15, 2.15, 10.8], [30, 2.2, 10.8], [46, 2.15, 10.8]], .09); k.tu('rura', [[0, 1.9, 10.86], [23, 1.88, 10.86], [46, 1.9, 10.86]], .05);
      for (const [x, z, s] of DRAB) { const v = s === 'N' ? [x, z - 1.1, 0] : s === 'S' ? [x, z + 1.1, 0] : s === 'W' ? [x - 1.1, z, PI / 2] : [x + 1.1, z, PI / 2]; k.at(v[0], 0, v[1], v[2], () => { for (const e of [-.22, .22]) k.tu('zelazo', [[e, 0, 0], [e, 2.7, 0]], .022); for (let y = .3; y < 2.7; y += .32) k.tu('zelazo', [[-.22, y, 0], [.22, y, 0]], .016); }); k.em(new THREE.CircleGeometry(.36, 20).rotateX(PI / 2), '#8fa8d0', 1.1, v[0], 2.69, v[1]); }
      for (const [x, z] of [[19, 7.5], [27, 10.6], [34, 7.5]]) { k.crate(.6, .4, .5, x, 0, z, .2); k.sack(x + .7, 0, z, .6); } k.sf('juta', 1, 1, (u, v) => [16.4 + u * 2, .02, 7.15 + v * .9], { sz: [2, 1], j: 0 }); k.dust(120, 0, 0, 46, 7, 11, .5, .04);
    } },
  { id: 'poczekalnia', n: 'Poczekalnia', x: 1420, z: 430, w: 16, d: 10, h: 4.2, look: [8, 3], out: [2, 9], hub: () => W.places.dworzec.door,
    solid: [[12, 0, 16, 2, 2], [3, 3, 11, 4, 1], [3, 6, 11, 7, 1], [15, 4, 16, 6, 1]], npc: () => G.podrozni?.() || [],
    light: d => ({ key: { p: [7, 3.7, 4.8], t: [7, 0, 4.9], c: '#ffd090', i: 34, a: 1.15, n: .8, d: 16 }, win: winL(d, [.2, -.6, .75], 1.1), cool: { p: [15, 3.4, 9], t: [6, .5, 4], c: noc(d, '#6f8fd8', '#c2ced8'), i: 14, a: 1.1, n: 1, d: 18 }, pt: { p: [13.8, 1.9, 1.4], c: '#ffb060', i: 3, d: 5 }, hemi: ['#5a6478', '#3a3026', .6], ex: 1.65, sat: .74 }),
    build(k) {
      basic(k); k.tex('mur', 'tynk', { c: '#8f8a74', d: '#5a4c3a', peel: .7, dirt: .5 }, 2.8); k.tex('olej', 'tynk', { c: '#44564c', d: '#7a7460', peel: .74, r: .35 }, 2.2); k.tex('podl', 'kafle', { c: '#7a7462', d: '#4a4438', n: 5, mode: 1, r: .3 }, 1.6, { env: 1 }); k.tex('sufit', 'tynk', { c: '#77705e', dirt: .6 }, 3);
      const O = { dado: 'olej', hd: 1.5, base: 'drewno' }; k.wall('N', 'mur', [{ a: 1.6, b: 3.6, y0: 1.1, y1: 3.3, t: 'win', nx: 3, sk: .1 }, { a: 6, b: 8, y0: 1.1, y1: 3.3, t: 'win', nx: 3, sk: .1 }], O); k.wall('E', 'mur', [], O); k.wall('W', 'mur', [], O); k.wall('S', 'mur', [{ a: 13.4, b: 14.6, y0: 0, y1: 2.2, t: 'door' }], O); k.slab('podl', 'sufit');
      for (const z of [3.5, 6.5]) for (const x of [4.3, 7, 9.7]) { k.sh(x, z, 2.5, .9, .6); k.bx('drewno', 2.5, .05, .42, x, .42, z + .24, { r: .015 }); k.bx('drewno', 2.5, .05, .42, x, .42, z - .24, { r: .015 }); k.bx('drewno', 2.5, .5, .05, x, .47, z, { r: .015 }); for (const e of [-1.15, 1.15]) k.bx('zelazo', .06, .95, .8, x + e, 0, z, { r: .01 }); }
      /* kasa */ k.bx('drewno', 3.9, 1.05, .12, 14, 0, 1.9, { r: .02 }); k.bx('drewno', 3.9, .06, .5, 14, 1.05, 1.85, { r: .015 }); for (let i = 0; i < 14; i++) k.cy('mosiadz', .012, .012, 1.1, 12.3 + i * .27, 1.1, 1.9, { n: 7 }); k.bx('drewno', 3.9, .2, .14, 14, 2.2, 1.9, { r: .02 }); k.pic(1.4, .2, (g, w, h) => { g.fillStyle = '#1c1a15'; g.fillRect(0, 0, w, h); txt(g, 'KASA BILETOWA', w / 2, h / 2, h * .62, '#e8dcb8'); }, 14, 2.3, 1.98, {}); k.bulbLamp(13, 1.11, 1.7, 0, { k: 4 });
      k.on('N', () => { k.pic(1.5, 1.9, (g, w, h) => { old(g, w, h, '#d5cba6'); txt(g, 'ODJAZDY', w / 2, h * .1, h * .1, '#6a1a14'); ROZK.forEach(([t, m], i) => { txt(g, t, w * .24, h * (.27 + i * .14), h * .08, '#1a1815'); txt(g, m, w * .66, h * (.27 + i * .14), h * .07, '#1a1815'); }); }, 10, 2.2, .03, { px: 260 }); });
      k.on('W', () => { clock(k, 5, 3.1, .34); k.poster(.7, 1, PLAK.bhp, 2.2, 2.1); k.poster(.7, 1, PLAK.jazz, 7.8, 2.1); }); k.on('E', () => { k.radiator(3.6, 1.6); k.poster(.8, 1.1, PLAK.kino, 6.4, 2.3); });
      k.sh(15.5, 5, .9, 1.6, .6); k.bx('kalor', .8, 1.5, .8, 15.5, 0, 5, { r: .03 }); k.em(new THREE.BoxGeometry(.01, .1, .25), '#ff6a20', 2.4, 15.09, .5, 5); k.cy('rura', .08, .08, 2.6, 15.6, 1.5, 5, { n: 12 });
      for (const [x, z, c] of [[3.2, 4.6, '#6a4a2a'], [8.4, 7.6, '#3a4a3a'], [10.6, 4.7, '#7a3a2a']]) { k.bx('skaj', .62, .42, .2, x, 0, z, { r: .03, c }); k.tu('zelazo', [[x - .08, .42, z], [x, .48, z], [x + .08, .42, z]], .01); } k.lamp(7, 4.8, 3.6, { cr: 2.2, ck: .1 }); k.corners(.5, .7); k.dust(140, 4, 0, 14, 0, 9, .5, .03);
    } },
  { id: 'remiza', n: 'Remiza: wesele', x: 1420, z: 470, w: 18, d: 12, h: 4.4, look: [9, 4], out: [2, 11], hub: () => PL.remiza?.door, wid: () => G.wes,
    solid: [[4, 2, 14, 4, 1], [6, 0, 12, 1, 1], [0, 3, 1, 8, 1]], npc: () => G.weselnicy?.() || [],
    light: d => ({ key: { p: [9, 3.9, 6.5], t: [9, 0, 6], c: '#ffc878', i: 40, a: 1.2, n: .8, d: 17 }, cool: { p: [1, 3.6, 11], t: [10, .5, 5], c: '#c86a50', i: 16, a: 1.1, n: 1, d: 18 }, pt: { p: [9, 1.9, 2.4], c: '#ffb060', i: 5, d: 8 }, hemi: ['#6a5a58', '#40301f', .7], ex: 1.65, sat: .85 }),
    build(k) {
      basic(k); k.tex('mur', 'tynk', { c: '#a89a78', d: '#6a4a34', peel: .76, dirt: .4 }, 2.8); k.tex('olej', 'tynk', { c: '#6a2a22', d: '#4a2018', peel: .78, r: .35 }, 2.2); k.tex('podl', 'deski', { c: '#5a3e24', n: 6, wear: .8, r: .5 }, 1.9); k.tex('sufit', 'deski', { c: '#4a3826', n: 5 }, 2.4); k.tex('obrus', 'tkanina', { c: '#dcd6c6' }, .4, { b: .5 });
      const O = { dado: 'olej', hd: 1.4, base: 'drewno' }; k.wall('N', 'mur', [], O); k.wall('E', 'mur', [], O); k.wall('W', 'mur', [], O); k.wall('S', 'mur', [{ a: 15.4, b: 16.6, y0: 0, y1: 2.2, t: 'door' }], O); k.slab('podl', 'sufit');
      /* długi stół z obrusem */ k.sh(9, 3, 10, 1.6, .6); k.bx('obrus', 9.8, .04, 1.3, 9, .75, 3, { r: .01 }); for (const e of [-1, 1]) k.sf('obrus', 60, 3, (u, v) => [4.1 + u * 9.8, .77 - v * .42, 3 + e * (.65 + .025 * Math.sin(u * 90) * v)], { sz: [9.8, .4] }); for (let i = 0; i < 9; i++) { const x = 4.8 + i * 1.05; k.bottle(x, .79, 3 + (i % 2 ? .2 : -.2), { h: .28, r: .04 }); for (const e of [-1, 1]) { k.glass(x + .3, .79, 3 + e * .35, { r: .028, h: .07 }); k.cy('biel', .1, .12, .015, x, .79, 3 + e * .45, { n: 18 }); } } for (let i = 0; i < 8; i++) { k.chair(4.8 + i * 1.2, 4.1, PI); k.chair(4.8 + i * 1.2, 1.9, 0); }
      /* podest orkiestry */ k.bx('podl', 6, .35, 1.2, 9, 0, .6, { r: .01 }); k.cy('skaj', .3, .3, .45, 10.6, .5, .6, { rx: PI / 2, n: 24 }); k.bx('skaj', .46, .38, .22, 8, .36, .5, { r: .04, c: '#7a1c18' }); k.stool(7.6, .7, .8);
      k.sh(.5, 5.5, .9, 5, .6); k.bx('skrz', .8, .85, 4.8, .5, 0, 5.5, { r: .02 }); for (let i = 0; i < 7; i++) k.bottle(.5, .86, 3.6 + i * .6, { h: .26, r: .04, c: i % 2 ? '#4a5a2a' : '#8a5a2a' });
      for (let i = 0; i < 10; i++) { const x = 1 + i * 1.75; k.tu('plain', [[x, 4.2, .2], [x + .9, 3.5, 5.5], [x, 4.2, 11.8]], .012, { c: ['#c8403a', '#e0c050', '#4a7a5a'][i % 3] }); } for (let i = 0; i < 12; i++) k.em(new THREE.SphereGeometry(.04, 8, 6), ['#ffb060', '#ff7050', '#ffe0a0'][i % 3], 2, 2 + i * 1.3, 3.5, 5.5);
      k.on('N', () => { k.pic(3.4, .6, (g, w, h) => { old(g, w, h, '#e0d6b8'); txt(g, 'SZCZĘŚCIA MŁODEJ PARZE', w / 2, h / 2, h * .42, '#8e1b14'); }, 9, 3.3, .04, { px: 200 }); }); k.on('E', () => { k.poster(.7, 1, PLAK.bhp, 3, 2); clock(k, 7, 2.6); }); k.on('W', () => k.frame(1, .7, PLAK.widok, 2.4, 2.3)); k.corners(.5, .7); k.dust(150, 9, 0, 16, 0, 9, .5, .03);
    } },
];
ROOMS.push(...NOWE);
export const pok = id => ROOMS.find(r => r.id === id);
/* punkt w pokoju (współrzędne pokoju) */
export const wPok = (id, x, z, o) => { const r = pok(id), q = { x: r.x + x, z: r.z + z, r: 1.5, ...o }; G.spots.push(q); return q; };
export const jestem = id => { const r = pok(id), p = G.p; return p?.indoor && p.x > r.x - 1 && p.x < r.x + r.w + 1 && p.z > r.z - 1 && p.z < r.z + r.d + 1; };
/* budynek remizy trzeba znać, zanim powstaną wejścia */
export function wybierzRemize() { const T = Object.values(PL).map(q => q?.door).filter(Boolean); let b = null, d = 1e9; for (const q of W.doorsAll) { if (!['kam', 'dom', 'hala'].includes(q.k) || T.some(t => C.dist(t, q.door) < 9) || G.spots.some(t => C.dist(t, q.door) < 6)) continue; const e = Math.hypot(q.door.x - 610, q.door.z - 180); if (e < d) { d = e; b = q; } } PL.remiza = b; W.sign(C.scene, 'STRAŻ POŻARNA', b, { c: '#f0ead8', bg: '#7a1a16', neon: 0, w: 3.8 }); }
