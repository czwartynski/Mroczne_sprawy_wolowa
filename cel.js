// Nawigacja: punkt wybrany na mapie, droga po ulicach, strzałki na jezdni; czerwona kropka zawsze na głównym wątku.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { toast, ui } from './ui.js';
import { zegar } from './zabytki.js';
import { ulicaPrzy } from './ulice.js';
const { G, dist, clamp } = C;
let cel = null,
  droga = [],
  drZ = [],
  gdZ = null,
  tZ = 0,
  wsk = null,
  zle = 0,
  T = 0,
  tU = 0,
  str = null,
  gdzie = null,
  el = null,
  tE = 0;
/* główny wątek: znacznik misji, powrót do fabuły albo ostatnie znane miejsce */
G.glowny = () => {
  const f = G.story,
    t = f ? f.mk[0] || f.nast || f.ost : G.spots.find(q => q.name === 'Fabuła');
  if (!t) return null;
  const p = G.p;
  if (p.indoor && t.x < 1340) {
    const r = G.rooms?.at(p.x, p.z);
    return r?.out ? { x: r.x + r.out[0], z: r.z + r.out[1] } : null;
  }
  return !p.indoor && t.x > 1340 ? f?.ostU || null : t;
};
const pkt = () => (cel?.ruch ? cel.ruch() : cel);
export function ustaw(c, cicho) {
  cel = c;
  T = 0;
  droga = [];
  gdzie = null;
  const t = pkt();
  if (t && !G.p.indoor && dist(G.p, t) > 6) {
    gdzie = { x: t.x, z: t.z };
    droga = licz(G.p, t);
  }
  if (c && !cicho) toast(`Prowadzę: ${c.n}`, 2600);
}
export const wybrany = () => cel;
G.cel = { ustaw, wybrany, pkt, droga: () => droga };
export const doWatku = () => ustaw({ n: 'główny wątek', stale: 1, ruch: () => G.glowny() });
/* bieżące zlecenie albo prośba spod okna: osobne, żółte strzałki i znacznik na ekranie */
G.zlec = () => G.job || G.prosba?.() || null;
const zMk = () => {
  const t = G.zlec()?.mk?.[0];
  return t && t.x !== undefined && !G.p.indoor === !(t.x > 1340) ? t : null;
};
export const doZlecenia = cicho =>
  ustaw(
    {
      n: 'zlecenie',
      get stale() {
        return !!G.zlec();
      },
      ruch: () => G.zlec()?.mk?.[0] || null
    },
    cicho
  );
/* lista znanych miejsc do szybkiego wyboru na mapie */
export function miejsca() {
  const W_ = [],
    N = new Set(),
    g = G.glowny(),
    p = G.p;
  for (const q of G.spots) {
    if (!q.icon || !q.name || q.x > 1340 || !G.widac(q) || (q.when && !q.when())) continue;
    const n = q.name,
      k = n + '|' + Math.round(q.x / 25) + ',' + Math.round(q.z / 25);
    if (N.has(k) || n === 'Fabuła') continue;
    N.add(k);
    W_.push({ n, x: q.x, z: q.z, d: dist(q, p), l: /[!?·]/.test(q.icon) ? 1 : 0 });
  }
  /* to samo w wielu miejscach (tabliczki, wycinki, rupiecie): jedna pozycja, najbliższa */ const J = new Map();
  for (const q of W_) {
    const k = q.n.trim().replace(/\s+\d+$/, ''),
      o = J.get(k);
    if (!o) J.set(k, { ...q, n: k, ile: 1 });
    else {
      const ile = o.ile + 1;
      J.set(k, q.d < o.d ? { ...q, n: k, ile } : { ...o, ile });
    }
  }
  const U = [...J.values()].sort((a, b) => a.n.localeCompare(b.n, 'pl')),
    O = U.filter(q => q.ile > 1 || /^(Tabliczka|Wycinek|Rupiecie|Skrytka|Właz)/.test(q.n)),
    R_ = U.filter(q => !O.includes(q));
  return {
    glowny: !!g,
    zlec: !!zMk(),
    B: R_.filter(q => !/^Dzielnica/.test(q.n))
      .sort((a, b) => a.d - b.d)
      .slice(0, 6),
    L: R_.filter(q => q.l),
    M: R_.filter(q => !q.l),
    O
  };
}
/* punkt z mapy: przyciągnij do ikony, jeśli palec trafił obok niej */
export function zMapy(x, z, r) {
  let b = null,
    d = r;
  const g = G.glowny();
  if (g && Math.hypot(g.x - x, g.z - z) < r) return doWatku();
  const j = zMk();
  if (j && Math.hypot(j.x - x, j.z - z) < r) return doZlecenia();
  for (const q of G.spots)
    if (q.icon && q.x < 1340 && G.widac(q) && (!q.when || q.when())) {
      const e = Math.hypot(q.x - x, q.z - z);
      if (e < d) {
        d = e;
        b = q;
      }
    }
  if (b) return ustaw({ x: b.x, z: b.z, n: b.name || 'wybrane miejsce' });
  const [a, c] = W.nearFree(clamp(x, W.X0 + 5, W.X0 + W.GW - 5), clamp(z, W.Z0 + 5, W.Z0 + W.GH - 5));
  ustaw({ x: a, z: c, n: ulicaPrzy(a, c, 40) || 'zaznaczony punkt' });
}
function licz(p, t) {
  const auto = !!p.car,
    a = W.nearNode(p.x, p.z, auto),
    b = W.nearNode(t.x, t.z, auto);
  if (a < 0 || b < 0 || dist(p, t) < 25)
    return [
      [p.x, p.z],
      [t.x, t.z]
    ];
  const P = W.roadPath(a, b, auto).map(i => [W.nodes[i].x, W.nodes[i].z]),
    h = (q, w) => Math.hypot(q[0] - w[0], q[1] - w[1]),
    me = [p.x, p.z],
    ce = [t.x, t.z];
  /* nie cofaj do węzła, który już minięty, ani nie jedź za cel */
  while (P.length > 1 && h(me, P[1]) < h(P[0], P[1]) + 1) P.shift();
  while (P.length > 1 && h(ce, P.at(-2)) < h(P.at(-1), P.at(-2)) + 1) P.pop();
  return [me, ...P, ce];
}
export { licz as trasa };
export const dl = P => {
  let s = 0;
  for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  return s;
};
export function rysujDroge(x, k, big) {
  if (G.p.indoor) return;
  linia(x, k, big, drZ, '#e9b44c');
  linia(x, k, big, droga, cel?.n === 'zlecenie' ? '#e9b44c' : '#58b7e8');
}
function linia(x, k, big, droga, kol) {
  if (droga.length < 2) return;
  x.lineCap = x.lineJoin = 'round';
  for (const [c, w] of [
    ['#0b0b0c', 12],
    [kol, 8]
  ]) {
    x.strokeStyle = c;
    x.lineWidth = w / k;
    x.beginPath();
    droga.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](q[0] - W.X0, q[1] - W.Z0));
    x.stroke();
  }
  const e = droga.at(-1);
  x.fillStyle = kol;
  x.strokeStyle = '#0b0b0c';
  x.lineWidth = 3 / k;
  x.beginPath();
  x.arc(e[0] - W.X0, e[1] - W.Z0, (big ? 9 : 8) / k, 0, 7);
  x.fill();
  x.stroke();
}
const m4 = new THREE.Matrix4(),
  qt = new THREE.Quaternion(),
  eu = new THREE.Euler(),
  po = new THREE.Vector3(),
  sk = new THREE.Vector3(1, 1, 1);
const ZOL = new THREE.Color('#ffb52e'),
  NIE = new THREE.Color('#58b7e8'),
  DR = () => droga,
  PW = new THREE.Vector3();
/* znacznik zlecenia: rombik nad celem, a gdy cel jest poza kadrem, strzałka na brzegu ekranu z odległością */
function znacznik() {
  if (!wsk) {
    wsk = document.createElement('div');
    wsk.id = 'wsk';
    wsk.innerHTML = '<i></i><b></b>';
    document.querySelector('#hud').append(wsk);
  }
  const t = zMk(),
    p = G.p,
    d = t ? dist(t, p) : 0,
    on = t && d > 3 && !G.photo && !G.foto && !G.cine && !ui.open;
  if (!on) {
    if (wsk.style.display !== 'none') wsk.style.display = 'none';
    return;
  }
  const w = innerWidth,
    h = innerHeight;
  PW.set(t.x, p.indoor ? 1.3 : 2.7, t.z);
  const o = PW.clone().applyMatrix4(C.cam.matrixWorldInverse),
    tyl = o.z > -0.3;
  PW.project(C.cam);
  let x = PW.x,
    y = PW.y,
    kat = 0;
  const mx = 1 - 88 / w,
    my = 0.56;
  if (tyl || Math.abs(x) > mx || y > 0.72 || y < -my) {
    if (tyl) {
      x = o.x;
      y = -Math.abs(o.z) * 0.4 - 0.01;
    } else {
      x *= w / h;
    }
    const q = Math.max(Math.abs(x) / mx, Math.abs(y) / my) || 1;
    kat = Math.atan2(x, y);
    x = x / q;
    y = y / q;
  } else kat = Math.PI;
  wsk.style.display = 'block';
  wsk.style.transform = `translate(${((x * 0.5 + 0.5) * w - 40) | 0}px,${((-y * 0.5 + 0.5) * h - 18) | 0}px)`;
  wsk.firstChild.style.transform = `rotate(${kat.toFixed(2)}rad)`;
  const tx = d > 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d) + ' m';
  if (wsk._ !== tx) {
    wsk._ = tx;
    wsk.lastChild.textContent = tx;
  }
}
function strzalki() {
  if (!str) {
    const s = new THREE.Shape();
    s.moveTo(0, 1.3);
    s.lineTo(0.85, -0.2);
    s.lineTo(0.85, -1.1);
    s.lineTo(0, 0.4);
    s.lineTo(-0.85, -1.1);
    s.lineTo(-0.85, -0.2);
    const g = new THREE.ShapeGeometry(s);
    g.rotateX(Math.PI / 2);
    str = new THREE.InstancedMesh(
      g,
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }),
      24
    );
    str.frustumCulled = false;
    str.layers.set(1);
    C.scene.add(str);
  }
  let n = 0;
  for (const [droga, kol, jest] of [
    [drZ, ZOL, 1],
    [DR(), cel?.n === 'zlecenie' ? ZOL : NIE, cel]
  ]) {
    const N0 = n + 12;
    if (jest && droga.length > 1 && !G.p.indoor && !G.photo && !G.foto && !G.cine) {
      let nast = 5 - ((G.time * 2.4) % 5) + 3,
        s = 0;
      for (let i = 1; i < droga.length && n < N0; i++) {
        const [a, b] = droga[i - 1],
          [c, d] = droga[i],
          L = Math.hypot(c - a, d - b);
        while (nast <= s + L && n < N0 && L > 0) {
          const t = (nast - s) / L;
          qt.setFromEuler(eu.set(0, Math.atan2(c - a, d - b), 0));
          str.setColorAt(n, kol);
          str.setMatrixAt(n++, m4.compose(po.set(a + (c - a) * t, 0.07, b + (d - b) * t), qt, sk));
          nast += 5;
        }
        s += L;
      }
    }
  }
  str.count = n;
  if (n) {
    str.instanceMatrix.needsUpdate = true;
    str.instanceColor.needsUpdate = true;
  }
}
export function setupCel() {
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if (G.bot) return;
    const f = G.story,
      p = G.p;
    if (f?.mk[0]) {
      f.ost = f.mk[0];
      if (f.ost.x < 1340) f.ostU = f.ost;
    }
    const t = pkt();
    if (cel && !p.indoor) {
      if (!t) {
        if (!cel.stale) ustaw(null);
        droga = [];
      } else {
        if (dist(p, t) < (p.car ? 12 : 6)) {
          droga = [];
          if (!cel.stale) {
            toast(`Jesteś na miejscu: ${cel.n}`, 3000);
            ustaw(null);
          }
        } else if ((T -= dt) < 0 || !gdzie || dist(gdzie, t) > 8) {
          T = p.car ? 0.7 : 1.1;
          gdzie = { x: t.x, z: t.z };
          droga = licz(p, t);
        } else if (droga.length) droga[0] = [p.x, p.z];
      }
    }
    {
      const z = zMk();
      if (!z || cel?.n === 'zlecenie' || p.indoor || dist(z, p) < (p.car ? 12 : 5)) {
        drZ = [];
        gdZ = null;
      } else if ((tZ -= dt) < 0 || !gdZ || dist(gdZ, z) > 8) {
        tZ = p.car ? 0.8 : 1.2;
        gdZ = { x: z.x, z: z.z };
        drZ = licz(p, z);
      } else if (drZ.length) drZ[0] = [p.x, p.z];
      const m = G.job?.mk?.[0];
      if (m instanceof C.Car && p.car && p.car !== m) {
        if ((zle += dt) > 4) {
          zle = -14;
          toast('To zlecenie wymaga innego wozu. Pokazuje go żółta strzałka', 4500);
        }
      } else zle = Math.min(0, zle + dt);
    }
    zegar(C.scene, W.propMat, W.places.clock, C.s.t);
    znacznik();
    strzalki();
    if ((tE -= dt) < 0) {
      tE = 0.2;
      if (!el) {
        el = document.createElement('div');
        el.id = 'cel';
        el.innerHTML = '<div></div><b></b>';
        document.querySelector('#hud').append(el);
      }
      const m = droga.length ? dl(droga) : 0,
        x = cel && m ? `Cel: ${cel.n}, ${m > 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(m / 10) * 10 + ' m'}` : '';
      if (el._ !== x) {
        el._ = x;
        el.firstChild.textContent = x;
      }
      if ((tU -= 0.2) < 0) {
        tU = 0.6;
        const u = p.indoor || p.y < -1 ? '' : ulicaPrzy(p.x, p.z);
        if (el.u !== u) {
          el.u = u;
          el.lastChild.textContent = u;
        }
      }
    }
  };
}
