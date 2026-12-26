// Retro kogut: chromowana podstawa, niebieski szklany klosz i lustro obracające się wokół żarówki. Do tego smugi światła i plama krążąca po ziemi.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { mergeGeometries } from './lib/addons/utils/BufferGeometryUtils.js';
const { G, dist } = C,
  PI = Math.PI,
  MAJA = { mo: [0, 1.585, 0], sanit: [0, 1.97, 0.95], straz: [0, 2.46, 1.35] };
let M = null;
export const maKogut = c => !!(c && MAJA[c.type]);
const wal = (r2, r, h, y, s = 18) => {
  const g = new THREE.CylinderGeometry(r2, r, h, s);
  g.translate(0, y, 0);
  return g;
};
function mat() {
  if (M) return M;
  const pods = mergeGeometries([wal(0.14, 0.16, 0.035, 0.0175), wal(0.115, 0.125, 0.03, 0.05), wal(0.02, 0.02, 0.05, 0.09, 8)]),
    P = [
      [0.108, 0],
      [0.112, 0.05],
      [0.106, 0.12],
      [0.085, 0.175],
      [0.05, 0.205],
      [0.001, 0.215]
    ].map(q => new THREE.Vector2(...q)),
    klosz = new THREE.LatheGeometry(P, 22);
  klosz.translate(0, 0.062, 0);
  const lus = new THREE.SphereGeometry(0.07, 14, 10, 0, PI, 0.25, PI - 0.5);
  lus.scale(1, 1.05, 0.55);
  lus.rotateY(PI);
  lus.translate(0, 0.15, 0);
  /* smugi: dwa przeciwległe wachlarze w powietrzu i dwa na ziemi, jasność w kolorach wierzchołków */
  const poz = [],
    kol = [],
    wach = (a0, sz, R, y0, y1, j, r0) => {
      const N = 10;
      for (let i = 0; i < N; i++)
        for (const q of [
          [i, 0],
          [i, 1],
          [i + 1, 1],
          [i, 0],
          [i + 1, 1],
          [i + 1, 0]
        ]) {
          const t = q[0] / N,
            a = a0 + (t - 0.5) * sz,
            r = q[1] ? R : r0,
            w = q[1] ? 0 : j * Math.sin(t * PI) ** 1.5;
          poz.push(Math.sin(a) * r, q[1] ? y1 : y0, Math.cos(a) * r);
          kol.push(0.12 * w, 0.3 * w, w);
        }
    };
  for (const a of [0, PI]) {
    wach(a, 0.42, 7, 0.15, 0.05, 0.34, 0.1);
  }
  const sm = new THREE.BufferGeometry();
  sm.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
  sm.setAttribute('color', new THREE.Float32BufferAttribute(kol, 3));
  poz.length = kol.length = 0;
  for (const a of [0, PI]) wach(a, 0.75, 15, 0, 0, 0.5, 1.2);
  const zi = new THREE.BufferGeometry();
  zi.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
  zi.setAttribute('color', new THREE.Float32BufferAttribute(kol, 3));
  const add = () =>
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false
    });
  return (M = {
    pods,
    klosz,
    lus,
    sm,
    zi,
    mP: new THREE.MeshStandardMaterial({ color: '#b9bbb8', metalness: 0.85, roughness: 0.28 }),
    k0: new THREE.MeshStandardMaterial({ color: '#0a2a8a', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.78, emissive: '#04103a' }),
    k1: new THREE.MeshStandardMaterial({
      color: '#1b4cff',
      roughness: 0.08,
      transparent: true,
      opacity: 0.55,
      emissive: '#1238ff',
      emissiveIntensity: 1.3,
      depthWrite: false
    }),
    l0: new THREE.MeshStandardMaterial({ color: '#d8d8d2', metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide }),
    l1: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 3.6, 9), side: THREE.DoubleSide }),
    mS: add(),
    mZ: add()
  });
}
function zaloz(c) {
  const m = mat(),
    u = c.m.userData,
    g = new THREE.Group(),
    n = (q, w) => {
      const o = new THREE.Mesh(q, w);
      g.add(o);
      return o;
    };
  g.position.set(...MAJA[c.type]);
  n(m.pods, m.mP).castShadow = true;
  const lus = n(m.lus, m.l0),
    kl = n(m.klosz, m.k0),
    sm = n(m.sm, m.mS),
    zi = n(m.zi, m.mZ);
  kl.renderOrder = 3;
  sm.layers.set(1);
  zi.layers.set(1);
  zi.position.y = 0.07 - MAJA[c.type][1];
  if (u.roof) u.roof.visible = false;
  c.m.add(g);
  u.kog = { g, lus, kl, sm, zi, on: null, a: Math.random() * 6 };
}
export function setupKogut() {
  const old = G.each;
  let zk = null;
  G.each = dt => {
    old?.(dt);
    if (G.bot) return;
    const m = M;
    let d0 = W.U.uDay?.value ?? 1;
    if (m) {
      m.mZ.opacity = 0.16 + (1 - d0) * 0.84;
      m.mS.opacity = 0.3 + (1 - d0) * 0.7;
    }
    for (const c of G.cars)
      if (MAJA[c.type]) {
        const u = c.m.userData;
        if (!u.kog) zaloz(c);
        const k = u.kog,
          on = !!(c.siren || c.blysk) && c.hp > 0,
          bl = dist(c, G.p) < 130,
          cab = c === G.p.car && G.kamU?.kam === 1;
        k.g.visible = bl;
        if (k.on !== on || k.cab !== cab) {
          k.on = on;
          k.cab = cab;
          k.kl.material = on ? M.k1 : M.k0;
          k.lus.material = on ? M.l1 : M.l0;
          k.zi.visible = on;
          k.sm.visible = on && !cab;
        }
        if (on && bl) {
          k.a += dt * 6.6;
          k.lus.rotation.y = k.sm.rotation.y = k.zi.rotation.y = k.a;
        }
      }
    const z = !!G.p.car?.m.userData.roof || maKogut(G.p.car);
    if (z !== zk) {
      zk = z;
      document.body.classList.toggle('zkog', z);
    }
  };
}
