// Widoki w aucie (z tyłu, ze środka, z przodu, z boków), kamera za plecami i wybór sterowania.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { $, toast, ui } from './ui.js';
const { G, clamp, angd } = C,
  U = { kam: 0, ster: 'auto' };
try {
  Object.assign(U, JSON.parse(localStorage.getItem('sterowanie')));
} catch {}
if (C.dotyk && !U.v2) {
  /* na telefonie gałka od razu, także u tych, którzy mieli stare ustawienie */ U.ster = 'tel';
}
U.v2 = 1;
U.cz ||= 1;
const zap = () => {
  try {
    localStorage.setItem('sterowanie', JSON.stringify(U));
  } catch {}
};
export const WID = ['Za autem', 'Ze środka', 'Od przodu', 'Lewy bok', 'Prawy bok', 'Z góry'];
export const STER = {
  auto: ['Sterowanie: wszystko naraz', 'klawiatura, mysz i dotyk'],
  klaw: ['Sterowanie: sama klawiatura', 'kamera zawsze za plecami'],
  mk: ['Sterowanie: klawiatura i mysz', 'ruch myszy obraca kamerę, Esc oddaje kursor'],
  mysz: ['Sterowanie: sama mysz', 'klikasz, dokąd iść; w aucie trzymasz przycisk'],
  tel: ['Sterowanie: telefon', 'lewy kciuk chodzi, prawy obraca kamerę']
};
G.ster = () => U.ster;
G.kamera_ = () => {
  const c = G.p.car;
  if (!c) return;
  U.kam = (U.kam + 1) % WID.length;
  if (U.kam === 1 && c.m.userData.L > 3 && c.type === 'autobus') {
    /* autobus też ma kabinę */
  }
  zap();
  G.lookT = -9;
  G.camYaw = c.yaw + Math.PI;
  toast('Widok: ' + WID[U.kam].toLowerCase(), 1800);
};

/* ---------- kabina ---------- */
let kab = null;
function kabina() {
  if (kab) return kab;
  const g = new THREE.Group(),
    desk = new THREE.Group(),
    M = (c, r = 0.6, m = 0, e) =>
      new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...(e ? { emissive: e, emissiveIntensity: 0.5 } : {}) }),
    b = (w, h, d, x, y, z, m, rx = 0) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z);
      o.rotation.x = rx;
      desk.add(o);
      return o;
    },
    ciem = M('#1a1512', 0.8),
    blach = M('#4a4136', 0.45, 0.2),
    chrom = M('#b8b8b0', 0.25, 0.9),
    skora = M('#5a3a24', 0.7);
  /* układ: kierowca w (0,0,0) na wysokości oczu, przód w +z, lewa strona auta w +x */
  b(1.62, 0.1, 0.34, -0.36, -0.4, 0.78, ciem, 0.12);
  b(1.62, 0.2, 0.05, -0.36, -0.52, 0.61, blach, -0.12);
  b(0.055, 0.62, 0.05, 0.43, -0.08, 0.8, blach, -0.5);
  b(0.055, 0.62, 0.05, -1.15, -0.08, 0.8, blach, -0.5);
  b(1.66, 0.06, 0.1, -0.36, 0.21, 0.64, ciem);
  b(0.025, 0.5, 0.03, -0.36, -0.09, 0.86, blach, -0.5);
  b(0.24, 0.065, 0.02, -0.36, 0.125, 0.6, ciem);
  const lus = b(0.225, 0.05, 0.01, -0.36, 0.125, 0.588, M('#93a0a8', 0.1, 0.9));
  lus.rotation.y = 0.2;
  b(0.05, 0.05, 1.1, 0.46, -0.38, 0.1, blach);
  b(0.05, 0.05, 1.1, -1.18, -0.38, 0.1, blach);
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 96;
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  const zeg = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.128), new THREE.MeshBasicMaterial({ map: tx }));
  zeg.rotation.set(0, Math.PI, 0);
  g.add(zeg, desk);
  const os = new THREE.Group();
  const k = new THREE.Group();
  os.add(k);
  g.add(os);
  const wie = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.0125, 10, 48), M('#15110e', 0.35));
  k.add(wie);
  const pia = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.03, 20), chrom);
  pia.rotation.x = Math.PI / 2;
  k.add(pia);
  for (const a of [0, Math.PI, -Math.PI / 2]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.017, 0.012), chrom);
    s.position.set(Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0);
    s.rotation.z = a;
    k.add(s);
  }
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), ciem);
  tr.rotation.x = Math.PI / 2;
  tr.position.z = 0.15;
  os.add(tr);
  const rek = [1, -1].map(e => {
    const r = new THREE.Group(),
      d = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 9), skora);
    d.scale.set(0.85, 1.15, 1);
    r.add(d);
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.0105, 0.035, 3, 6), skora);
      p.position.set(-e * 0.008, 0.028 - i * 0.019, 0.032);
      p.rotation.z = Math.PI / 2;
      r.add(p);
    }
    os.add(r);
    const ge = new THREE.CylinderGeometry(0.062, 0.038, 1, 12, 1, true);
    ge.translate(0, 0.5, 0);
    const ra = new THREE.Mesh(ge, M('#2c2620', 0.9));
    g.add(ra);
    return { r, e, ra };
  });
  g.traverse(o => {
    if (o.isMesh) {
      o.castShadow = false;
      o.frustumCulled = false;
    }
  });
  return (kab = { g, os, zeg, desk, k, rek, cv, tx, t: 0, lus });
}
const OKO = {
  warszawa: [0.34, 1.27, -0.16],
  taxi: [0.34, 1.27, -0.16],
  mo: [0.34, 1.27, -0.16],
  syrena: [0.34, 1.2, -0.3],
  nysa: [0.34, 1.6, 0.72],
  sanit: [0.34, 1.6, 0.72],
  ciezarowka: [0.45, 2.13, 1.12],
  straz: [0.45, 2.13, 1.12],
  autobus: [0.6, 2.1, 3.15]
};
function zegary(c, K) {
  const x = K.cv.getContext('2d'),
    v = Math.abs(c.v * 3.6);
  x.fillStyle = '#0c0b09';
  x.fillRect(0, 0, 256, 96);
  const lum = W.U.uDay.value > 0.5 ? '#d8cfb4' : '#e8b45a';
  const tar = (X, r, p, a) => {
    x.strokeStyle = lum;
    x.lineWidth = 2;
    x.beginPath();
    x.arc(X, 50, r, Math.PI * 0.8, Math.PI * 2.2);
    x.stroke();
    for (let i = 0; i <= a; i++) {
      const q = Math.PI * (0.8 + (1.4 * i) / a);
      x.beginPath();
      x.moveTo(X + Math.cos(q) * r, 50 + Math.sin(q) * r);
      x.lineTo(X + Math.cos(q) * (r - 7), 50 + Math.sin(q) * (r - 7));
      x.stroke();
    }
    const q = Math.PI * (0.8 + 1.4 * clamp(p, 0, 1));
    x.strokeStyle = '#e04a2a';
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(X, 50);
    x.lineTo(X + Math.cos(q) * (r - 4), 50 + Math.sin(q) * (r - 4));
    x.stroke();
  };
  tar(70, 40, v / 120, 6);
  tar(186, 28, (c.pal ?? 60) / 100, 4);
  x.fillStyle = lum;
  x.font = '700 17px monospace';
  x.textAlign = 'center';
  x.fillText(v | 0, 70, 82);
  x.font = '12px monospace';
  x.fillText('bak', 186, 82);
  if (c.mig && G.time % 0.8 < 0.42) {
    x.fillStyle = '#ffb01e';
    x.beginPath();
    const e = c.mig > 0 ? -1 : 1;
    x.moveTo(128 + e * 14, 22);
    x.lineTo(128 + e * 2, 14);
    x.lineTo(128 + e * 2, 30);
    x.fill();
  }
  if (c.m.userData.on) {
    x.fillStyle = '#6aa0ff';
    x.beginPath();
    x.arc(128, 48, 5, 0, 7);
    x.fill();
  }
  K.tx.needsUpdate = true;
}
const oko = new THREE.Vector3(),
  cel = new THREE.Vector3(),
  bark = new THREE.Vector3(),
  gora = new THREE.Vector3(0, 1, 0);
let skret = 0;
function chowaj() {
  if (kab?.g.parent) {
    kab.g.parent.remove(kab.g);
  }
  if (kab?.szk) {
    kab.szk.visible = kab.szkV;
    kab.szk = null;
  }
  if (kab?.tr) {
    kab.tr.geometry.setDrawRange(0, Infinity);
    kab.tr = null;
  }
}
/* zwraca true, gdy sama ustawiła kamerę; woła camera() z core.js */
G.widok = (cam, dt) => {
  const p = G.p,
    c = p.car;
  if (!c || !U.kam || p.indoor) {
    chowaj();
    G.zalogaJa?.(true);
    return;
  }
  const u = c.m.userData,
    S1 = Math.sin(c.yaw),
    C1 = Math.cos(c.yaw),
    swieze = G.time - (G.lookT ?? -9) < 1.6,
    od = swieze ? angd(c.yaw + Math.PI, G.camYaw) : 0;
  if (!swieze) G.camYaw = c.yaw + Math.PI;
  const pkt = (x, y, z, o) => o.set(c.x + S1 * z + C1 * x, y, c.z + C1 * z - S1 * x);
  if (U.kam === 1) {
    const E = OKO[c.type] || (u.otw ? [u.otw[0], u.otw[1] + 1.27, u.otw[2] + 0.12] : OKO.warszawa),
      K = kabina(),
      otw = !!u.otw;
    if (otw) chowaj();
    else if (K.g.parent !== c.m) {
      chowaj();
      c.m.add(K.g);
      if (u.glass) {
        K.szk = u.glass;
        K.szkV = u.glass.visible;
        u.glass.visible = false;
      }
      if (u.trimO) {
        K.tr = u.trimO;
        const q = K.tr.geometry;
        q.setDrawRange(0, (q.index ? q.index.count : q.attributes.position.count) - u.kierN);
      }
    }
    if (c.drv) c.drv.visible = false;
    G.zalogaJa?.(false);
    pkt(E[0], E[1] + (c.by || 0) - (c.bp || 0) * E[2] + (c.br || 0) * E[0] + Math.sin(G.time * 13) * 0.003 * Math.min(1, Math.abs(c.v) / 8), E[2], oko);
    if (G.shake > 0) {
      G.shake -= dt;
      oko.x += (Math.random() - 0.5) * G.shake * 0.1;
      oko.y += (Math.random() - 0.5) * G.shake * 0.1;
    }
    const fv = cam.aspect < 1 ? 86 : 72;
    if (cam.fov !== fv) {
      cam.fov = fv;
      cam.updateProjectionMatrix();
    }
    cam.position.copy(oko);
    cam.up.set(0, 1, 0);
    const y = c.yaw + od + (c.sl || 0) * 0.13,
      q = swieze ? -G.camP + 0.16 : otw ? -0.3 : u.kier && u.L > 2.1 && u.L < 2.25 ? -0.2 : -0.075;
    cam.lookAt(oko.x + Math.sin(y) * Math.cos(q), oko.y + Math.sin(q), oko.z + Math.cos(y) * Math.cos(q));
    if (!otw) {
      const Q = u.kier || [E[0], E[1] - 0.41, E[2] + 0.43, 0.42];
      K.desk.visible = !u.kier;
      K.desk.position.set(...E);
      K.os.position.set(Q[0], Q[1], Q[2]);
      K.os.rotation.x = Q[3];
      if (u.kier) K.zeg.position.set(Q[0], Q[1] - 0.035, Q[2] + 0.14);
      else K.zeg.position.set(E[0], E[1] - 0.45, E[2] + 0.55);
      if (W.U.uDay.value < 0.6 && C.warm) {
        C.warm.position.set(c.x + S1 * (Q[2] - 0.3) + C1 * 0.1, Q[1] + 0.22, c.z + C1 * (Q[2] - 0.3) - S1 * 0.1);
        C.warm.intensity = 0.5;
      }
      skret += ((c.sl || 0) * 2.1 - skret) * Math.min(1, dt * 14);
      K.k.rotation.z = -skret;
      /* oś patrzy w przód: skręt w lewo obraca górę koła w lewo */ for (const { r, e, ra } of K.rek) {
        const a = (e > 0 ? 0.3 : Math.PI - 0.3) - clamp(skret, -0.62, 0.62);
        r.position.set(Math.cos(a) * 0.19, Math.sin(a) * 0.19, -0.012);
        /* rękaw od dłoni do barku kierowcy */ cel.copy(r.position).applyEuler(K.os.rotation).add(K.os.position);
        ra.position.copy(cel);
        bark.set(E[0] + e * 0.27, E[1] - 0.36, E[2] - 0.12).sub(cel);
        const dl = bark.length();
        ra.scale.set(1, dl, 1);
        ra.quaternion.setFromUnitVectors(gora, bark.divideScalar(dl));
      }
      if ((K.t -= dt) < 0) {
        K.t = 0.12;
        zegary(c, K);
      }
    }
    return true;
  }
  chowaj();
  if (c.drv) c.drv.visible = true;
  G.zalogaJa?.(true);
  const L = u.L,
    R = { 2: [0, L + 5.2], 3: [Math.PI / 2, L + 4], 4: [-Math.PI / 2, L + 4], 5: [Math.PI, 5] }[U.kam],
    a = c.yaw + R[0] + od,
    h = U.kam === 5 ? 15 : 1.7 + (swieze ? clamp(G.camP - 0.16, -0.1, 1) * 5 : 0);
  let D = R[1];
  for (let t = 0.8; t < R[1]; t += 0.3)
    if (W.solidAt(c.x + Math.sin(a) * (t + 0.3), c.z + Math.cos(a) * (t + 0.3)) > h - 0.4) {
      D = Math.max(1.6, t - 0.1);
      break;
    }
  if (cam.fov !== 56) {
    cam.fov = 56;
    cam.updateProjectionMatrix();
  }
  cam.up.set(0, 1, 0);
  cam.position.set(c.x + Math.sin(a) * D, D < L + 0.6 && U.kam !== 5 ? h + 1 : h, c.z + Math.cos(a) * D);
  pkt(0, 0.85, U.kam === 5 ? 5 : 0, cel);
  cam.lookAt(cel);
  return true;
};
/* pieszo: kamera wraca za plecy, gdy idziesz i nie ruszasz jej ręką */
G.zaPlecy = dt => {
  const p = G.p;
  if (p.car || G.photo || G.cine) return;
  const k = q => G.keys[q],
    tyl = k('KeyS') || k('ArrowDown'),
    idzie = p.v > 0.5,
    kl = U.ster === 'klaw',
    w = kl ? 0.15 : U.ster === 'mk' ? 1e9 : 1.8;
  if (U.ster === 'mk' || G.time - (G.lookT ?? -9) < w || (!kl && !idzie) || (tyl && idzie)) return;
  const d = angd(G.camYaw, p.yaw + Math.PI),
    T = G.an;
  /* gałka: kamera dogania łagodnie, a przy marszu w jej stronę stoi */ if (T) {
    if (T.y < -0.55) return;
    G.camYaw += clamp(d * (T.y > 0.5 ? 1.5 : 0.8), -1.5, 1.5) * dt;
    return;
  }
  const bok = k('KeyA') || k('KeyD') || k('ArrowLeft') || k('ArrowRight');
  G.camYaw += clamp(d * (kl ? 3.2 : 1.5) * (bok ? 0.75 : 1), -2.6, 2.6) * dt;
};

/* ---------- sterowanie ---------- */
function galka() {
  document.body.classList.toggle('zgalka', U.ster === 'tel');
  document.body.classList.toggle('zped', !!U.ped);
}
export function ustawSter(k) {
  U.ster = k;
  zap();
  galka();
  if (k !== 'mk') document.exitPointerLock?.();
}
G.blokMysz = () => {
  const c = $('#c');
  if (U.ster !== 'mk' || G.photo || G.foto || document.pointerLockElement === c) return false;
  try {
    const r = c.requestPointerLock?.();
    r?.catch?.(() => {});
  } catch {}
  return true;
};
export function setupKamery() {
  galka();
  const kc = C.KEYS.KeyC;
  C.KEYS.KeyC = () => (G.p.car && !G.photo ? G.kamera_() : kc?.());
  addEventListener('mousemove', e => {
    if (!document.pointerLockElement || U.ster !== 'mk' || ui.open) return;
    G.camYaw -= e.movementX * 0.0026;
    G.camP = clamp(G.camP + e.movementY * 0.0022, -0.12, 1.15);
    G.lookT = G.time;
  });
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    G.zaPlecy(dt);
  };
  const hud = G.hud;
  G.hud = () => {
    hud?.();
    const c = !!G.p.car;
    if (document.body.classList.contains('wauto') !== c) document.body.classList.toggle('wauto', c);
    if (ui.open && document.pointerLockElement) document.exitPointerLock();
  };
  const u = G.ustawienia;
  G.ustawienia = (add, show) => {
    u?.(add, show);
    const K = Object.keys(STER),
      i = Math.max(0, K.indexOf(U.ster));
    add(`${STER[U.ster][0]} (${STER[U.ster][1]}). Zmień`, () => {
      ustawSter(K[(i + 1) % K.length]);
      show(4);
    });
    if (U.ster === 'tel')
      add(`Jazda: ${U.ped ? 'gałka skręca, osobne pedały' : 'sama gałka'}. Zmień`, () => {
        U.ped = U.ped ? 0 : 1;
        zap();
        galka();
        show(4);
      });
    if (C.dotyk)
      add(`Czułość kamery: ${U.cz < 1 ? 'mała' : U.cz > 1 ? 'duża' : 'średnia'}. Zmień`, () => {
        U.cz = U.cz < 1 ? 1 : U.cz > 1 ? 0.65 : 1.5;
        zap();
        show(4);
      });
    add(`Kamera w aucie: ${WID[U.kam].toLowerCase()}. Zmień`, () => {
      U.kam = (U.kam + 1) % WID.length;
      zap();
      show(4);
    });
  };
  G.kamU = U;
}
