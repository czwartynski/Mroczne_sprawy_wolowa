// Nawigacja: punkt wybrany na mapie, droga po ulicach, strzałki na jezdni; czerwona kropka zawsze na głównym wątku.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { toast } from './ui.js';
import { ulicaPrzy } from './ulice.js';
const { G, dist, clamp } = C; let cel = null, droga = [], T = 0, tU = 0, str = null, gdzie = null, el = null, tE = 0;
/* główny wątek: znacznik misji, powrót do fabuły albo ostatnie znane miejsce */
G.glowny = () => { const f = G.story, t = f ? f.mk[0] || f.nast || f.ost : G.spots.find(q => q.name === 'Fabuła'); if (!t) return null; const p = G.p; if (p.indoor && t.x < 1340) { const r = G.rooms?.at(p.x, p.z); return r?.out ? { x: r.x + r.out[0], z: r.z + r.out[1] } : null; } return !p.indoor && t.x > 1340 ? f?.ostU || null : t; };
const pkt = () => cel?.ruch ? cel.ruch() : cel;
export function ustaw(c, cicho) { cel = c; T = 0; droga = []; gdzie = null; const t = pkt(); if (t && !G.p.indoor && dist(G.p, t) > 6) { gdzie = { x: t.x, z: t.z }; droga = licz(G.p, t); } if (c && !cicho) toast(`Prowadzę: ${c.n}`, 2600); }
export const wybrany = () => cel;
G.cel = { ustaw, wybrany, pkt, droga: () => droga };
export const doWatku = () => ustaw({ n: 'główny wątek', stale: 1, ruch: () => G.glowny() });
export const doZlecenia = cicho => ustaw({ n: 'zlecenie', get stale() { return !!G.job; }, ruch: () => G.job?.mk[0] || null }, cicho);
/* punkt z mapy: przyciągnij do ikony, jeśli palec trafił obok niej */
export function zMapy(x, z, r) { let b = null, d = r; const g = G.glowny(); if (g && Math.hypot(g.x - x, g.z - z) < r) return doWatku(); const j = G.job?.mk[0]; if (j && Math.hypot(j.x - x, j.z - z) < r) return doZlecenia(); for (const q of G.spots) if (q.icon && q.x < 1340 && (!q.when || q.when())) { const e = Math.hypot(q.x - x, q.z - z); if (e < d) { d = e; b = q; } } if (b) return ustaw({ x: b.x, z: b.z, n: b.name || 'wybrane miejsce' }); const [a, c] = W.nearFree(clamp(x, W.X0 + 5, W.X0 + W.GW - 5), clamp(z, W.Z0 + 5, W.Z0 + W.GH - 5)); ustaw({ x: a, z: c, n: ulicaPrzy(a, c, 40) || 'zaznaczony punkt' }); }
function licz(p, t) {
  const auto = !!p.car, a = W.nearNode(p.x, p.z, auto), b = W.nearNode(t.x, t.z, auto); if (a < 0 || b < 0 || dist(p, t) < 25) return [[p.x, p.z], [t.x, t.z]]; const P = W.roadPath(a, b, auto).map(i => [W.nodes[i].x, W.nodes[i].z]), h = (q, w) => Math.hypot(q[0] - w[0], q[1] - w[1]), me = [p.x, p.z], ce = [t.x, t.z];
  /* nie cofaj do węzła, który już minięty, ani nie jedź za cel */
  while (P.length > 1 && h(me, P[1]) < h(P[0], P[1]) + 1) P.shift(); while (P.length > 1 && h(ce, P.at(-2)) < h(P.at(-1), P.at(-2)) + 1) P.pop(); return [me, ...P, ce];
}
const dl = P => { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; };
export function rysujDroge(x, k, big) { if (droga.length < 2 || G.p.indoor) return; x.lineCap = x.lineJoin = 'round'; for (const [c, w] of [['#0b0b0c', 12], ['#58b7e8', 8]]) { x.strokeStyle = c; x.lineWidth = w / k; x.beginPath(); droga.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](q[0] - W.X0, q[1] - W.Z0)); x.stroke(); } const e = droga.at(-1); x.fillStyle = '#58b7e8'; x.strokeStyle = '#0b0b0c'; x.lineWidth = 3 / k; x.beginPath(); x.arc(e[0] - W.X0, e[1] - W.Z0, (big ? 9 : 8) / k, 0, 7); x.fill(); x.stroke(); }
const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), po = new THREE.Vector3(), sk = new THREE.Vector3(1, 1, 1);
function strzalki() {
  if (!str) { const s = new THREE.Shape(); s.moveTo(0, 1.3); s.lineTo(.85, -.2); s.lineTo(.85, -1.1); s.lineTo(0, .4); s.lineTo(-.85, -1.1); s.lineTo(-.85, -.2); const g = new THREE.ShapeGeometry(s); g.rotateX(Math.PI / 2); str = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#58b7e8', transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide }), 12); str.frustumCulled = false; str.layers.set(1); C.scene.add(str); }
  let n = 0; if (cel && droga.length > 1 && !G.p.indoor && !G.photo && !G.foto && !G.cine) { let nast = 5 - (G.time * 2.4) % 5 + 3, s = 0; for (let i = 1; i < droga.length && n < 12; i++) { const [a, b] = droga[i - 1], [c, d] = droga[i], L = Math.hypot(c - a, d - b); while (nast <= s + L && n < 12 && L > 0) { const t = (nast - s) / L; qt.setFromEuler(eu.set(0, Math.atan2(c - a, d - b), 0)); str.setMatrixAt(n++, m4.compose(po.set(a + (c - a) * t, .07, b + (d - b) * t), qt, sk)); nast += 5; } s += L; } } str.count = n; if (n) str.instanceMatrix.needsUpdate = true;
}
export function setupCel() {
  const old = G.each; G.each = dt => {
    old?.(dt); if (G.bot) return; const f = G.story, p = G.p; if (f?.mk[0]) { f.ost = f.mk[0]; if (f.ost.x < 1340) f.ostU = f.ost; } const t = pkt();
    if (cel && !p.indoor) { if (!t) { if (!cel.stale) ustaw(null); droga = []; } else { if (dist(p, t) < (p.car ? 12 : 6)) { droga = []; if (!cel.stale) { toast(`Jesteś na miejscu: ${cel.n}`, 3000); ustaw(null); } } else if ((T -= dt) < 0 || !gdzie || dist(gdzie, t) > 8) { T = p.car ? .7 : 1.1; gdzie = { x: t.x, z: t.z }; droga = licz(p, t); } else if (droga.length) droga[0] = [p.x, p.z]; } } strzalki();
    if ((tE -= dt) < 0) { tE = .2; if (!el) { el = document.createElement('div'); el.id = 'cel'; el.innerHTML = '<div></div><b></b>'; document.querySelector('#hud').append(el); } const m = droga.length ? dl(droga) : 0, x = cel && m ? `Cel: ${cel.n}, ${m > 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(m / 10) * 10 + ' m'}` : ''; if (el._ !== x) { el._ = x; el.firstChild.textContent = x; } if ((tU -= .2) < 0) { tU = .6; const u = p.indoor || p.y < -1 ? '' : ulicaPrzy(p.x, p.z); if (el.u !== u) { el.u = u; el.lastChild.textContent = u; } } }
  };
}
