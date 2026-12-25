// Ruch drogowy: pasy, znaki, ustępowanie, kierunkowskazy, światła, mandaty. Uszkodzenia stref i kół z rysunkiem auta.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { $, ask, toast, ui } from './ui.js';
import { S } from './audio.js';
import { minie } from './zycie.js';
const { G, lvl, xp, cash, has, clamp, dist, pickR, angd, rnd } = C, s = () => C.s;

/* ---------- pasy i znaki ---------- */
export const PAS = [], ZNAKI = []; const STOP_ = new Map();
const krz = i => W.nodes[i].e.filter(e => e.car).length > 2;
function rozstaw() {
  const O = ['ratusz', 'dworzec', 'bank', 'szpital', 'komenda'].map(k => W.places[k]?.door).filter(Boolean), K = []; W.nodes.forEach((n, i) => { if (n.car && krz(i)) K.push([Math.min(...O.map(o => dist(o, n))), i]); }); K.sort((a, b) => a[0] - b[0]);
  for (const [d0, i] of K) { const n = W.nodes[i], E = n.e.filter(e => e.car), mx = Math.max(...E.map(e => e.w)); for (const e of E) { const m = W.nodes[e.to], ux = (m.x - n.x) / e.d, uz = (m.z - n.z) / e.d;
    if (e.d > 15 && e.w >= 5 && PAS.length < 46 && d0 < 520) { const q = { x: n.x + ux * (mx / 2 + 4.5), z: n.z + uz * (mx / 2 + 4.5), ux, uz, w: e.w }; if (!PAS.some(p => dist(p, q) < 34) && !W.solidAt(q.x, q.z)) PAS.push(q); }
    /* znak stoi po prawej stronie nadjeżdżającego, czyli jadącego w kierunku (-ux, -uz) */
    const znak = (typ, o, k = 0) => { const x = n.x + ux * o + uz * (e.w / 2 + .9 + k), z = n.z + uz * o - ux * (e.w / 2 + .9 + k); if (W.free(x, z, .3) && !ZNAKI.some(q => dist(q, { x, z }) < 5)) { ZNAKI.push({ x, z, y: Math.atan2(ux, uz), typ }); return 1; } };
    if (e.d > 11 && e.w < mx - .4 && ZNAKI.length < 150) { const st = (i * 7 + e.to) % 4 === 0 ? 'stop' : 'ustap'; if (znak(st, mx / 2 + 3)) STOP_.set(i + ',' + e.to, st); } } }
  for (const p of PAS) for (const k of [1, -1]) { const x = p.x + p.ux * k * 2.6 + p.uz * (p.w / 2 + .9) * k, z = p.z + p.uz * k * 2.6 - p.ux * (p.w / 2 + .9) * k; if (W.free(x, z, .3) && !ZNAKI.some(q => dist(q, { x, z }) < 3)) ZNAKI.push({ x, z, y: Math.atan2(p.ux * k, p.uz * k), typ: 'pasy' }); }
  const H = W.places.szpital?.door; if (H) { const L = K.map(k => W.nodes[k[1]]).filter(n => dist(n, H) < 130).slice(0, 4); for (const n of L) { const e = n.e.find(e => e.car && e.d > 9); if (!e) continue; const m = W.nodes[e.to], ux = (m.x - n.x) / e.d, uz = (m.z - n.z) / e.d, x = n.x + ux * 8 - uz * (e.w / 2 + 1), z = n.z + uz * 8 + ux * (e.w / 2 + 1); if (W.free(x, z, .3)) ZNAKI.push({ x, z, y: Math.atan2(-ux, -uz), typ: 'cisza' }); } }
}
const TYP = ['ustap', 'stop', 'pasy', 'cisza'];
function atlas() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'), tr = (X, r, k, odw) => { x.fillStyle = k; x.beginPath(); for (let i = 0; i < 3; i++) { const a = (odw ? Math.PI / 2 : -Math.PI / 2) + i * 2.0944; x[i ? 'lineTo' : 'moveTo'](X + Math.cos(a) * r, 64 + (odw ? -10 : 10) + Math.sin(a) * r); } x.fill(); }, ko = (X, r, k) => { x.fillStyle = k; x.beginPath(); x.arc(X, 64, r, 0, 7); x.fill(); };
  tr(64, 68, '#a81c14', 1); tr(64, 40, '#e8c34a', 1); ko(192, 60, '#a81c14'); ko(192, 48, '#e8c34a'); x.fillStyle = '#17140f'; x.font = '900 32px Arial,sans-serif'; x.textAlign = 'center'; x.fillText('STOP', 192, 76);
  x.fillStyle = '#e6e0cf'; x.fillRect(262, 6, 116, 116); x.fillStyle = '#1f4a86'; x.fillRect(267, 11, 106, 106); tr(320, 46, '#ece6d6'); x.strokeStyle = '#14130f'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(319, 58); x.lineTo(317, 76); x.lineTo(308, 90); x.moveTo(317, 76); x.lineTo(329, 90); x.moveTo(307, 70); x.lineTo(330, 66); x.stroke(); x.fillStyle = '#14130f'; x.beginPath(); x.arc(320, 49, 5, 0, 7); x.fill();
  ko(448, 60, '#a81c14'); ko(448, 47, '#e6e0cf'); x.fillStyle = '#17140f'; x.beginPath(); x.moveTo(418, 60); x.lineTo(452, 60); x.lineTo(474, 46); x.lineTo(474, 82); x.lineTo(452, 68); x.lineTo(418, 68); x.fill(); x.strokeStyle = '#a81c14'; x.lineWidth = 9; x.beginPath(); x.moveTo(416, 96); x.lineTo(480, 32); x.stroke();
  /* rdza i lata pogody */ for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(60,34,16,${Math.random() * .3})`; x.beginPath(); x.arc(Math.random() * 512, Math.random() * 128, Math.random() * 4, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function buduj() {
  const v = [], n = [], u = [], ix = [], q4 = (P, N, U) => { const b = v.length / 3; for (let i = 0; i < 4; i++) { v.push(...P[i]); n.push(...N); u.push(...U[i]); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (const z of ZNAKI) { const k = TYP.indexOf(z.typ), r = .36, c = Math.cos(z.y), q = Math.sin(z.y), e = .05, pt = (a, h) => [z.x + c * a + q * e, 2.25 + h, z.z - q * a + c * e], U = [[k / 4, 0], [(k + 1) / 4, 0], [(k + 1) / 4, 1], [k / 4, 1]]; q4([pt(-r, -r), pt(r, -r), pt(r, r), pt(-r, r)], [q, 0, c], U); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, W.lit(new THREE.MeshStandardMaterial({ map: atlas(), alphaTest: .5, side: THREE.DoubleSide, roughness: .55 }), { key: 'znak' })); C.scene.add(m);
  W.prop(C.scene, (g, c) => { const k = c('#4c4e4c'); for (const z of ZNAKI) g.cone(z.x, z.z, .035, 0, 2.62, 5, k, 0, .035, 7); }, false);
  /* farba na jezdni: pasy, linie zatrzymania, przerywana oś szerszych ulic */
  const p = [], pi = [], uz_ = [], pas = (x, z, ux, uz, a, b) => { const k = p.length / 3, nx = -uz, nz = ux; for (const [f, l] of [[-a, -b], [a, -b], [a, b], [-a, b]]) p.push(x + ux * f + nx * l, .012, z + uz * f + nz * l); for (let i = 0; i < 4; i++) uz_.push(0, 1, 0); pi.push(k, k + 2, k + 1, k, k + 3, k + 2); };
  for (const q of PAS) { const N = Math.floor((q.w - .4) / .95); for (let i = 0; i < N; i++) { const l = (i - (N - 1) / 2) * .95; pas(q.x - q.uz * l, q.z + q.ux * l, q.ux, q.uz, 1.35, .24); } for (const k of [1, -1]) pas(q.x + q.ux * 2.5 * k + q.uz * q.w / 4 * k, q.z + q.uz * 2.5 * k - q.ux * q.w / 4 * k, q.ux, q.uz, .13, q.w / 4 - .15); }
  for (const r of W.roads) if ((r.c === 'secondary' || r.c === 'tertiary') && r.w >= 6) { let acc = 3; for (let i = 2; i < r.P.length; i += 2) { const ax = r.P[i - 2], az = r.P[i - 1], dx = r.P[i] - ax, dz = r.P[i + 1] - az, L = Math.hypot(dx, dz); while (acc < L) { const x = ax + dx * acc / L, z = az + dz * acc / L, d = Math.hypot(x - 480, z - 50); if (d < 900 && d > 120 && !PAS.some(q => Math.abs(q.x - x) + Math.abs(q.z - z) < 7)) pas(x, z, dx / L, dz / L, 1.1, .06); acc += 6.5; } acc -= L; } }
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(uz_, 3)); f.setIndex(pi); const fm = new THREE.Mesh(f, W.lit(new THREE.MeshStandardMaterial({ color: '#b9b4a4', roughness: .7, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), { key: 'farba' })); fm.renderOrder = -1; fm.receiveShadow = true; C.scene.add(fm);
}

/* ---------- ruch: co widzi kierowca przed maską ---------- */
const napasach = (q, a) => { const dx = a.x - q.x, dz = a.z - q.z; return Math.abs(dx * q.ux + dz * q.uz) < 2 && Math.abs(-dx * q.uz + dz * q.ux) < q.w / 2 + .8; };
/* zwraca dozwoloną prędkość; woła aiCar */
G.przepisy = (c, sp, o, dt) => {
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), p = G.p, L = c.m.userData.L, v = Math.abs(c.v); const kraw = (a, b) => W.nodes[a]?.e.find(e => e.to === b), ro0 = kraw(o.z0, o.w0)?.ro, ro1 = kraw(o.w0, o.w1)?.ro; /* wjazd na rondo bez kierunkowskazu, zjazd w prawo */ c.mig = ro1 ? 0 : ro0 ? -1 : Math.abs(o.tn) > .5 && o.dd < 30 && krz(o.w0) ? Math.sign(o.tn) : c.mig && Math.abs(c.sl) > .25 ? c.mig : 0; if (dist(c, p) > 130) return sp;
  for (const q of PAS) { const dx = q.x - c.x, dz = q.z - c.z; if (Math.abs(dx) + Math.abs(dz) > 26) continue; const f = dx * fx + dz * fz - L; if (f < 1.6 || f > 5 + v * 1.1 || Math.abs(dx * fz - dz * fx) > q.w * .7) continue; if (!p.indoor && !p.car && napasach(q, p) || G.actors.some(a => !a.down && a.v > .2 && napasach(q, a))) { if ((c.prz = (c.prz || 0) + dt) < 9) { c.mig2 = 0; return Math.min(sp, f < 3.4 ? 0 : f * .7); } } }
  c.prz = Math.max(0, (c.prz || 0) - dt * .7);
  /* skrzyżowanie: ustąp drodze głównej i temu z prawej, STOP to pełny postój */
  if (o.dd < 13 && o.dd > 4 && !ro0 && krz(o.w0)) { const z = STOP_.get(o.w0 + ',' + o.z0) || ro1 && 'ustap', n = W.nodes[o.w0], k = o.w0 + ',' + o.z0; if (c.skrz !== k) { c.skrz = k; c.czek = 0; c.stal = 0; } if (z === 'stop' && !c.stal) { if (v < .5) c.stal = 1; return Math.min(sp, o.dd < 8 ? 0 : 3); } if (c.czek < 6) for (const q of G.cars) { if (q === c || q.parked || Math.abs(q.v) < 1.2) continue; const d = dist(q, n); if (d > (z ? 24 : 15) || d < 2) continue; const dx = n.x - q.x, dz = n.z - q.z; if ((dx * Math.sin(q.yaw) + dz * Math.cos(q.yaw)) / d < .7) continue; const w = angd(c.yaw, q.yaw), zp = w > .6 && w < 2.5; if (z ? Math.abs(w) > .5 && Math.abs(w) < 2.6 : zp) { c.czek += dt; return Math.min(sp, o.dd < 8 ? 0 : 3.5); } } sp = Math.min(sp, 7.5); }
  /* przewiduj: jeśli za sekundę byłoby ciasno, hamuj i zjedź do krawężnika */
  c.unik = Math.max(0, (c.unik || 0) - dt); for (const q of G.cars) { if (q === c || q.parked && q !== p.car) continue; const dx = q.x - c.x, dz = q.z - c.z, f = dx * fx + dz * fz; if (f < 1 || f > 24 || Math.abs(dx) + Math.abs(dz) > 30) continue; for (const t of [.6, 1.1]) { const X = dx + (Math.sin(q.yaw) * q.v - fx * c.v) * t, Z = dz + (Math.cos(q.yaw) * q.v - fz * c.v) * t; if (Math.hypot(X, Z) < 2.5) { c.unik = 1.2; return Math.min(sp, f < 9 ? 0 : 3); } } }
  return sp;
};
/* pieszy przy pasach czasem naprawdę przez nie przechodzi */
let tPie = 0; function piesi(dt) { if ((tPie -= dt) > 0) return; tPie = 1.6; for (const q of PAS) { if (dist(q, G.p) > 75 || q.t > G.time) continue; const a = G.actors.find(a => a.kind === 'ped' && a.st === 'walk' && !a.down && !a.keep && !a.script && a.path?.length && !(a.pasT > G.time) && dist(a, q) < q.w / 2 + 7); if (!a) continue; q.t = G.time + rnd(7, 16); a.pasT = G.time + 60; const k = (a.x - q.x) * -q.uz + (a.z - q.z) * q.ux > 0 ? 1 : -1, w = q.w / 2 + 1.1, P = e => [q.x - q.uz * w * e, q.z + q.ux * w * e], A = P(k), B = P(-k); if (W.free(...A, .35) && W.free(...B, .35)) a.path.unshift(A, B); } }

/* ---------- światła i kierunkowskazy ---------- */
let mig = null, klosz; const mM = new THREE.Matrix4(), ML = new THREE.Matrix4(); let tik = 0;
/* klosze widać zawsze, zapalone tylko po stronie skrętu; miejsce liczone od prawdziwych lamp auta */
function mrugaj() {
  if (!mig) { const g = new THREE.BoxGeometry(.1, .065, .06), im = (m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.count = 0; C.scene.add(q); return q; }; mig = im(new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 2.4, .25) }), 80); mig.layers.set(1); klosz = im(W.lit(new THREE.MeshStandardMaterial({ color: '#a8560f', roughness: .25 }), { key: 'klosz' }), 120); }
  const on = G.time % .8 < .42; let n = 0, k = 0;
  for (const c of G.cars) { const u = c.m.userData, d = dist(c, G.p); if (u.bez || !u.lp || d > 120 || d > 60 && !c.mig) continue; c.m.updateWorldMatrix(false, false); for (const [i, [x, y, z, r]] of [u.lp.p, u.lp.t].entries()) for (const s of [1, -1]) { const X = i ? x || .16 : x ? x + r + .04 : .24; ML.makeTranslation(s * X, y + (i ? r + .07 : -.03), z + (i ? .02 : -.06)); mM.multiplyMatrices(c.m.matrixWorld, ML); if (on && c.mig === s) { if (n < 80) mig.setMatrixAt(n++, mM); } else if (k < 120 && d < 60) klosz.setMatrixAt(k++, mM); } }
  mig.count = n; klosz.count = k; mig.instanceMatrix.needsUpdate = klosz.instanceMatrix.needsUpdate = true; const c = G.p.car; if (c?.mig && on !== tik) S.tick(); tik = on;
}
export const swiatla = c => c.sw ?? W.U.uDay.value < .8; G.swiatla = swiatla;
function przelacz() { const c = G.p.car; if (!c) return G.latarka_?.(); if (c.m.userData.bez) return toast('Tu świeci najwyżej księżyc'); if (c.m.userData.lampa) return toast('Reflektory zbite. Blacharz albo ciemność'); c.sw = !swiatla(c); S.click(); toast(c.sw ? 'Światła włączone' : W.U.uDay.value < .8 ? 'Światła zgaszone. Trudniej cię zauważyć, łatwiej wlepić mandat' : 'Światła zgaszone', 2600); }
const kier = k => () => { const c = G.p.car; if (!c || c.m.userData.bez) return; c.mig = c.mig === k ? 0 : k; c.migY = c.yaw; c.migM = 0; };

/* ---------- mandaty ---------- */
let kara = 0, wezw = null; const PRZ = { stop: ['nie zatrzymał się pan na znaku STOP', 30], pasy: ['pieszy był na pasach, a pan był szybszy', 40], predk: ['to jest miasto, a nie tor w Poznaniu', 40], swiatla: ['jedzie pan bez świateł', 25] };
const widzi = () => G.actors.find(a => a.kind === 'mo' && !a.down && !a.keep && dist(a, G.p) < 34 && W.los(a.x, a.z, G.p.x, G.p.z, 1.4)) || G.cars.find(c => c.ai === 'patrol' && dist(c, G.p) < 38 && W.los(c.x, c.z, G.p.x, G.p.z, 1.4));
const luz = () => G.bot || G.stars || G.hold || G.job || G.zone || G.noCops || ui.open || G.time < kara || !s().m && !s().fl.started; function wykr(k) { const c = G.p.car; if (luz() || wezw || !c || c.m.userData.bez || c.siren) return; const m = widzi(); if (!m) return; wezw = { k, m, t: G.time + 11 }; S.whistle(); toast(`Milicjant macha lizakiem: ${PRZ[k][0]}. Zatrzymaj się albo jedź dalej`, 6000); }
let oPas = null, oStop = null, tP = 0, tS = 0; function pilnuj(dt) {
  const p = G.p, c = p.car; if (wezw) { if (!c || G.stars) wezw = null; else if (Math.abs(c.v) < .8) { const w = wezw; wezw = null; kara = G.time + 110; mandat(w, c).catch(() => { }); } else if (G.time > wezw.t) { kara = G.time + 110; const q = s().godz ||= { spis: 0, d: 0 }; wezw = null; if (Math.random() < .55) C.setStars(1); else { q.spis++; q.d = s().day; toast('Spisał numery. Kiedyś się o tym dowiesz'); } } return; } if (!c || luz()) return; const v = Math.abs(c.v), fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  tP = v > 18.5 ? tP + dt : 0; if (tP > 1.4) { tP = 0; wykr('predk'); } tS = W.U.uDay.value < .45 && !c.m.userData.on && v > 3 ? tS + dt : 0; if (tS > 2.5) { tS = 0; wykr('swiatla'); }
  if (v > 4) for (const q of PAS) if (Math.abs(q.x - c.x) + Math.abs(q.z - c.z) < 5 && oPas !== q && Math.abs((c.x - q.x) * q.ux + (c.z - q.z) * q.uz) < 1.2) { oPas = q; if (G.actors.some(a => !a.down && a.kind !== 'mo' && a.v > .2 && napasach(q, a))) { s().town -= .5; wykr('pasy'); } }
  for (const z of ZNAKI) if (z.typ === 'stop' && Math.abs(z.x - c.x) + Math.abs(z.z - c.z) < 14) { const f = (z.x - c.x) * -Math.sin(z.y) + (z.z - c.z) * -Math.cos(z.y), wk = -(fx * Math.sin(z.y) + fz * Math.cos(z.y)); if (wk < .7) continue; if (oStop?.z !== z) oStop = { z, m: 99 }; if (f > -3) oStop.m = Math.min(oStop.m, v); if (f < -2.5 && f > -5 && !oStop.k) { oStop.k = 1; if (oStop.m > 2.6) wykr('stop'); } }
}
async function mandat(w, c) {
  const k = { o: C.MO, name: 'Milicjant z drogówki' }, [t, kw0] = PRZ[w.k], kw = Math.round(kw0 * (G.trud?.('kara') || 1)); if (c.krad || c.kabl && !c.owned) { const ch = clamp(.25 + lvl('gadka') * .11 + (c.sch ? .3 : 0), .1, .85); const r = await ask(k.name, `Obywatelu, ${t}. I jeszcze dokumenty wozu poproszę.`, [{ t: '„Kuzyn pożyczył, papiery ma w domu”', s: Math.round(ch * 100) + '%' }, { t: 'Papiery z wkładką', s: `${kw * 3} zł`, off: s().money < kw * 3 }, { t: 'Gaz', s: 'pościg' }], k); if (r === 0 && Math.random() < ch) { xp('gadka', 20); return toast('„Kuzyn. No dobrze. Pozdrowić kuzyna”'); } if (r === 1) return cash(-kw * 3, 'wkładka'); return C.setStars(2); }
  const ch = clamp(.2 + lvl('gadka') * .1 + (s().look === 'garnitur' ? .15 : 0) + s().town * .002, .1, .85), r = await ask(k.name, `Obywatelu, ${t}. ${pickR(['Przepis jest krótki, mandat też.', 'Proszę nie tłumaczyć, wszyscy tłumaczą.', 'Nocą też obowiązuje.'])}`, [{ t: `Zapłać mandat, ${kw} zł`, off: s().money < kw }, { t: 'Wytłumacz się', s: Math.round(ch * 100) + '%' }, { t: 'Nie mam przy sobie pieniędzy', s: 'spisanie' }], k); if (r === 0) cash(-kw, 'mandat'); else if (r === 1 && Math.random() < ch) { xp('gadka', 12); toast('„Ostatni raz. Proszę uważać”'); } else { const q = s().godz ||= { spis: 0, d: 0 }; q.spis++; q.d = s().day; toast(`Spisany ${q.spis}. raz`); }
}

/* ---------- uszkodzenia: cztery strony i cztery koła ---------- */
const nowe = () => ({ p: 0, t: 0, l: 0, r: 0, k: [0, 0, 0, 0] });
/* koła w kolejności: lewe przód, prawe przód, lewe tył, prawe tył */
const kolaP = c => { const W_ = c.m.userData.wheels, P = [null, null, null, null]; for (const w of W_) { const i = (w.position.z > 0 ? 0 : 2) + (w.position.x > 0 ? 0 : 1); if (!P[i]) P[i] = w; } return P; };
function uderz(c, f, przod) {
  if (f < 3) return; const u = c.usz ||= nowe(), U = c.m.userData; let hx, hz; if (c.bT === G.time && c.hx !== undefined) { hx = c.hx; hz = c.hz; } else { let b = null, d = 9; for (const o of G.cars) if (o !== c) { const e = dist(o, c); if (e < d) { d = e; b = o; } } if (b) { hx = b.x; hz = b.z; const l = Math.hypot(b.x - c.x, b.z - c.z) || 1; hx = c.x + (b.x - c.x) / l * U.L; hz = c.z + (b.z - c.z) / l * U.L; } else { hx = c.x + Math.sin(c.yaw) * U.L * przod; hz = c.z + Math.cos(c.yaw) * U.L * przod; } }
  const dx = hx - c.x, dz = hz - c.z, y = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw), x = dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw), a = clamp((f - 2.4) * .05, .02, .6), dod = (k, v) => { u[k] = clamp(u[k] + v, 0, 1); }; if (Math.abs(y) > U.L * .72) { dod(y > 0 ? 'p' : 't', a); if (Math.abs(x) > U.W * .55) dod(x > 0 ? 'l' : 'r', a * .4); } else dod(x > 0 ? 'l' : 'r', a);
  if (f < 5 || U.bez) return; let sk = 0; kolaP(c).forEach((w, i) => { if (!w) return; const d = Math.hypot(w.position.x - clamp(x, -U.W, U.W), w.position.z - clamp(y, -U.L, U.L)); if (d > 1.25) return; const v = clamp((f - 4.4) * .055 * (1.35 - d * .6), 0, .55); u.k[i] = clamp(u.k[i] + v, 0, 1); if (i < 2) sk += v; }); if (c === G.p.car && sk > .05 && !c.oskT && Math.abs(sciaga(c)) > .02) { c.oskT = 1; toast(`Półoś dostała. Auto lekko ściąga w ${sciaga(c) > 0 ? 'lewo' : 'prawo'}`, 4500); }
}
/* ile auto samo skręca: lekko, zawsze do opanowania kierownicą */
export function sciaga(c) { const k = c.usz?.k; if (!k) return 0; const d = (Math.max(0, k[0] - .15) - Math.max(0, k[1] - .15)) + (Math.max(0, k[2] - .15) - Math.max(0, k[3] - .15)) * .4; return clamp(d * .24, -.17, .17); }
G.sciaga = sciaga; const zle = c => c.usz && Math.max(...c.usz.k) > .15;
G.prostuj = c => { if (c.usz) c.usz.k = [0, 0, 0, 0]; c.oskT = 0; for (const w of c.m.userData.wheels) w.rotation.z = 0; }; G.krzywe = zle;
const KOL = v => v < .08 ? '#8fa08a' : v < .3 ? '#d9b84a' : v < .6 ? '#e08032' : '#d22c1e';
let cv = null, kl = ''; function rysuj() {
  const c = G.p.car; if (!cv) { cv = document.createElement('canvas'); cv.width = 180; cv.height = 250; cv.id = 'autko'; cv.setAttribute('aria-label', 'Stan auta'); $('#hud').append(cv); } const on = !!c && !c.m.userData.bez && c.m.userData.wheels.length > 2; cv.style.display = on ? 'block' : 'none'; if (!on) return; const u = c.usz || nowe(), W4 = kolaP(c), mr = c.mig && G.time % .8 < .42 ? c.mig : 0, sw = c.m.userData.on && !c.m.userData.lampa, key = JSON.stringify([u, c.hp | 0, W4.map(w => w?.scale.x > .5), c.flak, mr, sw, c.type]); if (key === kl) return; kl = key;
  const x = cv.getContext('2d'); x.clearRect(0, 0, 180, 250); x.save(); x.translate(90, 125); x.lineJoin = 'round'; const po = (P, k) => { x.fillStyle = k; x.beginPath(); P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p)); x.closePath(); x.fill(); x.stroke(); };
  if (sw) { const g = x.createLinearGradient(0, -92, 0, -125); g.addColorStop(0, '#ffe2a0cc'); g.addColorStop(1, '#ffe2a000'); x.fillStyle = g; for (const e of [-1, 1]) { x.beginPath(); x.moveTo(e * 24 - 8, -92); x.lineTo(e * 24 + 8, -92); x.lineTo(e * 28 + 18, -125); x.lineTo(e * 28 - 18, -125); x.fill(); } }
  x.strokeStyle = '#0b0b0c'; x.lineWidth = 4; [[-44, -58], [44, -58], [-44, 58], [44, 58]].forEach(([a, b], i) => { const jest = W4[i]?.scale.x > .5, k = u.k[i]; x.save(); x.translate(a, b); if (k > .3) x.rotate((i % 2 ? 1 : -1) * k * .35); if (jest) { x.fillStyle = c.flak && i === (c.flak > 0 ? 0 : 1) ? '#d22c1e' : KOL(k); x.fillRect(-9, -21, 18, 42); x.strokeRect(-9, -21, 18, 42); } else { x.setLineDash([5, 5]); x.strokeStyle = '#d22c1e'; x.strokeRect(-9, -21, 18, 42); } x.restore(); });
  /* bryła z góry: przód, tył, dwa boki i kabina w środku */
  po([[-28, -94], [28, -94], [36, -80], [24, -42], [-24, -42], [-36, -80]], KOL(u.p)); po([[-24, 46], [24, 46], [36, 82], [28, 94], [-28, 94], [-36, 82]], KOL(u.t)); po([[-36, -80], [-24, -42], [-24, 46], [-36, 82]], KOL(u.l)); po([[36, -80], [24, -42], [24, 46], [36, 82]], KOL(u.r)); po([[-24, -42], [24, -42], [24, 46], [-24, 46]], '#1d2226'); x.fillStyle = '#ece4d2'; x.font = '700 22px "Courier Prime",monospace'; x.textAlign = 'center'; x.fillText(Math.max(0, Math.ceil(c.hp)) + '%', 0, 2); x.font = '13px "Courier Prime",monospace'; x.fillText('silnik', 0, 20);
  if (mr) { x.fillStyle = '#ffb01e'; const a = mr > 0 ? -1 : 1; for (const y of [-100, 100]) { x.beginPath(); x.moveTo(a * 74, y); x.lineTo(a * 54, y - 11); x.lineTo(a * 54, y + 11); x.fill(); } } x.restore();
}
export function setupRuch() {
  rozstaw(); buduj(); const st = G.stluczka; G.stluczka = (c, f, k) => { uderz(c, f, k); return st?.(c, f, k); };
  const ap = G.autoP; G.autoP = (c, th, sk, dt) => { let [a, b, k] = ap ? ap(c, th, sk, dt) : [th, sk, 1]; const q = sciaga(c); if (q) b = clamp(b + q * Math.min(1, Math.abs(c.v) / 7), -1, 1); if (c.usz) k *= 1 - .14 * Math.max(...c.usz.k); if (c.mig && c.migY !== undefined) { const d = Math.abs(angd(c.migY, c.yaw)); if (d > .9 && Math.abs(c.sl) < .2) c.mig = 0; } return [a, b, k]; };
  const ko = C.KEYS.KeyL; C.KEYS.KeyL = przelacz; C.KEYS.KeyK = ko; C.KEYS.KeyZ = kier(1); const ox = C.KEYS.KeyX; C.KEYS.KeyX = () => { if (G.p.car) kier(-1)(); else ox?.(); };
  const old = G.each; let t = 0; G.each = dt => { old?.(dt); if (G.bot) return; mrugaj(); piesi(dt); pilnuj(dt); if ((t -= dt) < 0) { t = .1; rysuj(); } }; G.ruch = { PAS, ZNAKI, STOP_, uderz, mandat, wykr };
}
export async function wyprostuj(c, za) { if (za) cash(-za, 'zawieszenie'); await minie(za ? 25 : 40); G.prostuj(c); xp('wlam', za ? 2 : 14); toast(za ? 'Jedzie prosto. Tłok się nie uśmiecha, ale to dobry znak' : 'Półoś wyprostowana. Jedzie, gdzie patrzysz'); }
