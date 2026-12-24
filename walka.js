// Walka wręcz: seria ciosów, zamach, odrzut, zachwianie, garda z oddechem i odbiciem. Podmienia C.punch przez G.bij, ciosy wrogów idą przez G.oberwij.
import * as W from './world.js';
import * as C from './core.js';
import { ui, toast } from './ui.js';
import { S } from './audio.js';
const { G, lvl, xp, dist, angd, clamp } = C, R = Math.random;
const u = a => a.m.userData, zach = a => a === G.p ? (G.p.ogl || 0) > 0 : (a.chw || 0) > 0;
/* odrzut: prędkość gaśnie, o mur można się jeszcze stuknąć */
const pchnij = (a, x, z, v) => { a.kx = (a.kx || 0) + x * v; a.kz = (a.kz || 0) + z * v; };
/* reakcja ciała: od = siła 0..1, odk = +1 cios z przodu, -1 w plecy, ods = strona */
const drgnij = (a, z, sila, str) => { const q = u(a), f = Math.cos(a.yaw - Math.atan2(z.x - a.x, z.z - a.z)); q.od = Math.min(1, sila); q.odk = f > -.2 ? 1 : -1; q.ods = str; q.kd = q.odk; };
/* zdarzenia w czasie gry, a nie zegara: działają tak samo przy zwolnieniu i na wolnym telefonie */
const KOL = [], za = (t, f) => KOL.push([G.time + t, f]);
const cisz = a => { const q = u(a); q.zam = 0; a.zamT = 0; };
/* cios gracza: 0 lewy, 1 prawy, 2 sierp; z rozpędu mocniej i z odrzutem */
G.bij = () => {
  const p = G.p; if (p.car || p.cd > 0 || p.ogl > 0 || p.y > .3 || ui.open || G.photo || p.carry) return; const T = G.time, seria = T - (p.ct ?? -9) < 1 ? ((p.cn ?? -1) + 1) % 3 : 0, bieg = p.v > 4.4, wr = G.wreczna?.() || null, slab = p.st < 9, n = wr?.id === 'lom' || bieg ? 2 : seria;
  p.cn = n; p.ct = T; p.st = Math.max(0, p.st - (bieg ? 15 : n === 2 ? 11 : 6)); p.cd = (n === 2 ? .66 : .36) + (wr?.wolno || 0) + (slab ? .25 : 0); p.foe = 1; const q = u(p); q.cios = n; q.punch = 1; S.tick(.3); G.zamach?.();
  const near = () => G.actors.filter(a => !a.down && !a.ghost && !a.leader && dist(a, p) < (bieg ? 2.6 : 1.95) && (Math.abs(angd(p.yaw, Math.atan2(a.x - p.x, a.z - p.z))) < 1 || dist(a, p) < 1)).sort((a, b) => (b.hostile ? 1 : 0) - (a.hostile ? 1 : 0) || dist(a, p) - dist(b, p))[0];
  const c = near(); if (c) { p.yaw = Math.atan2(c.x - p.x, c.z - p.z); if (dist(c, p) > 1.1 && !p.indoor) pchnij(p, Math.sin(p.yaw), Math.cos(p.yaw), bieg ? 2.4 : 1.6); }
  za(n === 2 ? .165 : .105, () => {
    const t = near(); if (!t || p.car) return; if (t.safe) return toast('Lepiej nie. Będzie potrzebny.'); p.yaw = Math.atan2(t.x - p.x, t.z - p.z); const zza = Math.cos(t.yaw - p.yaw) > .45 && !t.hostile && t.st !== 'fight';
    let sila = (n === 2 ? 1.6 : n ? 1.05 : .85) * (bieg ? 1.25 : 1) * (slab ? .5 : 1) * (zza ? 1.7 : 1), dmg = (14 + lvl('walka') * 5 + (wr?.dmg || 0)) * sila;
    if (t.garT > 0 && !zza && n !== 2) { dmg *= .25; sila *= .3; S.thud(); if (!(t.garN = (t.garN || 0) + 1) || t.garN > 3) t.garT = 0; } else { if (t.garT > 0) { t.garT = 0; toast('Sierp rozbija mu gardę'); } t.garN = 0; }
    drgnij(t, p, .35 + sila * .4, n === 1 ? -1 : 1); pchnij(t, Math.sin(p.yaw), Math.cos(p.yaw), sila * (t.zomo ? .8 : 2.1)); if (sila > 1.3) { t.chw = Math.max(t.chw || 0, t.zomo ? .4 : .75); G.shake = Math.max(G.shake || 0, .1); } else if (sila > .6) t.chw = Math.max(t.chw || 0, .26); cisz(t); t.cd = Math.max(t.cd || 0, .5);
    t.hurt(dmg, 1); if (t.down) { pchnij(t, Math.sin(p.yaw), Math.cos(p.yaw), 1.6); G.wolno = .16; } else if ((t.kind === 'gang' || t.kind === 'mo' || t.st === 'fight') && !(t.garT > 0) && R() < .24 + (t.zomo ? .3 : 0)) t.garT = .9 + R(); xp('walka', 4); G.onCios?.(t); if (wr && t.kind === 'ped') C.crime(2, t.x, t.z, 'napaść z narzędziem'); po(t);
  });
};
/* skutki społeczne ciosu, jak dawniej w core.punch */
function po(t) { if (t.kind === 'mo') { C.crime(2, t.x, t.z); C.setStars(Math.max(2, G.stars)); } else if (t.kind === 'gang') { t.hostile = 1; G.onGangHit?.(t); } else if (t.kind === 'guard') t.al = 1; else { C.crime(1, t.x, t.z, 'bójka'); C.s.town -= 1; if (!t.down && t.st !== 'fight') { if (t.nerve > .62 && !t.o.woman) t.st = 'fight'; else { t.st = 'flee'; t.fl = 8; } } } }
/* cios wroga: zamach widać .34 s, dopiero potem ręka leci */
G.zamachnij = (a, dmg) => { if (a.zamT > 0 || a.chw > 0 || a.down) return; a.zamT = .34; a.zamD = dmg; a.zamN = R() < .3 ? 2 : 1; a.garT = 0; };
G.oberwij = (a, dmg, ciezki) => {
  const p = G.p; if (p.car) return; const twarz = Math.cos(p.yaw - Math.atan2(a.x - p.x, a.z - p.z)) > -.1, g = garda() && twarz && !(p.ogl > 0); const od = G.time - (p.garOd ?? -9);
  if (g && od < .24) { S.crash(.25); p.st = Math.min(100, p.st + 12); a.chw = 1.1; cisz(a); a.garT = 0; drgnij(a, p, .8, 1); pchnij(a, Math.sin(p.yaw), Math.cos(p.yaw), 2.4); p.cd = 0; G.wolno = .12; if (!G.odbN) { G.odbN = 1; toast('Odbicie. Jest otwarty, bij'); } xp('walka', 6); return; }
  const x = p.x - a.x, z = p.z - a.z, l = Math.hypot(x, z) || 1; if (g) { p.st -= ciezki ? 26 : 13; S.thud(); u(p).od = .22; u(p).odk = 1; u(p).ods = 0; pchnij(p, x / l, z / l, ciezki ? 2.2 : 1.1); if (p.st <= 0) { p.st = 0; p.ogl = .7; toast('Garda pękła. Złap oddech'); C.damage(dmg * .6); } else C.damage(dmg * (ciezki ? .32 : .18)); return; }
  drgnij(p, a, ciezki ? .95 : .6, R() < .5 ? -1 : 1); if (!p.indoor || 1) pchnij(p, x / l, z / l, ciezki ? 3.2 : 1.7); if (ciezki) p.ogl = Math.max(p.ogl || 0, .42); G.shake = Math.max(G.shake || 0, ciezki ? .22 : .12); C.damage(dmg);
};
export const garda = () => !!G.keys.KeyQ && !G.p.car && G.p.st > 0 && G.p.cd < .3 && G.p.y < .3;
/* ruch z odrzutu i czas zachwiania; zwraca 1, gdy postać nie panuje nad sobą */
function fiz(a, dt) {
  if (a.kx || a.kz) { const v = Math.hypot(a.kx, a.kz), nx = a.x + a.kx * dt, nz = a.z + a.kz * dt; if (W.free(nx, nz, .3)) { a.x = nx; a.z = nz; } else { if (v > 2.2 && a !== G.p && !a.down) { S.thud(); a.chw = Math.max(a.chw || 0, .7); a.hp -= 6; if (a.hp <= 0) a.ko(1); } a.kx = a.kz = 0; } const k = Math.exp(-dt * 6.5); a.kx *= k; a.kz *= k; if (v < .06) a.kx = a.kz = 0; }
  if (a !== G.p && a.garT > 0) a.garT -= dt; if (a.zamT > 0) { a.zamT -= dt; u(a).zam = 1 - Math.max(0, a.zamT) / .34; if (a.zamT <= 0) { const q = u(a); q.zam = 0; q.cios = a.zamN; q.punch = 1; const p = G.p; if (!a.down && dist(a, p) < 1.95 && !p.car && p.y < 1.4) za(.09, () => { if (!a.down && !a.dead && dist(a, p) < 2.05) G.oberwij(a, a.zamD * (a.zamN === 2 ? 1.5 : 1), a.zamN === 2); }); } }
}
G.chwieje = (a, dt) => { fiz(a, dt); a.pose.garda = a.garT > 0; u(a).chw = a.chw > 0 ? 1 : 0; if (a.down || !(a.chw > 0)) return 0; a.chw -= dt; a.v = 0; a.pose.fight = 1; return 1; };
export function setupWalka() {
  const old = G.each; G.each = dt => { old?.(dt); const p = G.p; if (!p?.m) return; for (let i = KOL.length - 1; i >= 0; i--) if (KOL[i][0] <= G.time) KOL.splice(i, 1)[0][1](); if (p.car) { p.kx = p.kz = 0; return; } if (p.y < .3) fiz(p, dt); if (p.ogl > 0) p.ogl -= dt; const g = garda(); if (g && !p.gar) p.garOd = G.time; if (g && p.foe) p.st = Math.max(0, p.st - dt * 2.5); p.gar = g; u(p).chw = p.ogl > 0 ? 1 : 0; };
}
