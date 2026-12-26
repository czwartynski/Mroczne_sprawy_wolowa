// Pociąg z 1962: parowóz w typie Ol49 z tendrem, wagony przedziałowe z drzwiami w każdym przedziale i ambulans pocztowy.
// buduj() oddaje człony (oś z do przodu), ruch(s, v, dt) kręci kołami i wiązarami, dymi, sapie i stuka.
import * as THREE from 'three';
import * as W from './world.js';
import { mergeGeometries } from './lib/addons/utils/BufferGeometryUtils.js';
import { S } from './audio.js';
/* środki członów za środkiem parowozu i ich pół długości; ambulans pocztowy ma numer POCZTA */
export const WAG = [0, 9.45, 20.55, 34.25, 47.95],
  POL = [6.2, 4, 6.6, 6.6, 6.6],
  POCZTA = 3;
const T0 = 0.1,
  RK = 0.875,
  RM = 0.5,
  KO = 0.33,
  LK = 2.35,
  OSN = [2.1, 0.15, -1.8],
  Y0 = RK + T0,
  PI = Math.PI;
const ran = (() => {
  let a = 1962;
  return () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
})();

/* ---------- bryły z kolorem wierzchołków ---------- */
const zestaw = () => {
  const L = [],
    dod = (g, c) => {
      const q = g.index ? g.toNonIndexed() : g,
        p = q.attributes.position,
        k = new THREE.Color(c),
        a = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        /* sadza i kurz: ciemniej przy torze, nierówno wszędzie */
        const h = Math.sin(p.getX(i) * 91.7 + p.getY(i) * 47.3 + p.getZ(i) * 63.1) * 43758.5,
          m = (0.8 + 0.34 * (h - Math.floor(h))) * (0.62 + 0.38 * Math.min(1, Math.max(0, (p.getY(i) - 0.2) / 1.4)));
        a.set([k.r * m, k.g * m, k.b * m], i * 3);
      }
      q.setAttribute('color', new THREE.BufferAttribute(a, 3));
      q.deleteAttribute('uv');
      L.push(q);
    };
  return {
    dod,
    box: (c, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => dod(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), c),
    /* walec wzdłuż osi x, y albo z; r2 = promień drugiego końca (dla y: górny) */
    wal: (c, r, l, x, y, z, os = 'z', n = 16, r2 = r, open = false) => {
      const g = new THREE.CylinderGeometry(r2, r, l, n, 1, open);
      if (os === 'z') g.rotateX(PI / 2);
      if (os === 'x') g.rotateZ(-PI / 2);
      dod(g.translate(x, y, z), c);
    },
    kula: (c, r, x, y, z, sy = 1) => dod(new THREE.SphereGeometry(r, 16, 8, 0, PI * 2, 0, PI / 2).scale(1, sy, 1).translate(x, y, z), c),
    /* przekrój (x,y) wyciągnięty wzdłuż z */
    pro: (c, pkt, l, z) =>
      dod(
        new THREE.ExtrudeGeometry(new THREE.Shape(pkt.map(q => new THREE.Vector2(...q))), { depth: l, bevelEnabled: false, steps: 1 }).translate(
          0,
          0,
          z - l / 2
        ),
        c
      ),
    pret: (c, r, a, b) => {
      const A = new THREE.Vector3(...a),
        B = new THREE.Vector3(...b),
        d = B.clone().sub(A),
        g = new THREE.CylinderGeometry(r, r, d.length(), 6);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
      const m = A.add(B).multiplyScalar(0.5);
      dod(g.translate(m.x, m.y, m.z), c);
    },
    gotowe: () => mergeGeometries(L)
  };
};
const CZ = '#121315',
  CZ2 = '#1c1d20',
  CZE = '#7c1a12',
  STAL = '#8b8a86',
  MOS = '#7d6233',
  DREW = '#3d2d1e',
  DACH = '#34342f';

/* koło szprychowe w płaszczyźnie x; e = strona, f = kąt czopa */
function kolo(Z, r, x, e, n, f = null) {
  const g = r > 0.7;
  Z.dod(
    new THREE.TorusGeometry(r - 0.05, 0.05, 6, g ? 36 : 24)
      .scale(1, 1, 1.5)
      .rotateY(PI / 2)
      .translate(x, 0, 0),
    '#4d4b48'
  );
  Z.dod(
    new THREE.TorusGeometry(r - 0.115, 0.04, 5, g ? 36 : 24)
      .scale(1, 1, 1.4)
      .rotateY(PI / 2)
      .translate(x + e * 0.015, 0, 0),
    CZE
  );
  Z.dod(new THREE.TorusGeometry(r + 0.005, 0.03, 5, g ? 36 : 24).rotateY(PI / 2).translate(x - e * 0.075, 0, 0), '#5d5a55');
  Z.wal(CZE, g ? 0.17 : 0.12, 0.2, x + e * 0.02, 0, 0, 'x', 14);
  Z.wal('#5f5c57', g ? 0.09 : 0.06, 0.25, x + e * 0.02, 0, 0, 'x', 10);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + 0.1,
      l = r - 0.2;
    Z.dod(
      new THREE.BoxGeometry(0.05, l, g ? 0.055 : 0.05)
        .translate(0, l / 2 + 0.08, 0)
        .rotateX(a)
        .translate(x, 0, 0),
      CZE
    );
  }
  if (f === null) return;
  /* przeciwwaga po drugiej stronie czopa */
  const s = new THREE.Shape(),
    k = 0.62;
  s.absarc(0, 0, r - 0.13, -k, k, false);
  Z.dod(
    new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false, curveSegments: 10 })
      .rotateY(-PI / 2)
      .rotateX(PI / 2 + f)
      .translate(x + 0.045, 0, 0),
    CZE
  );
  Z.dod(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 12).rotateZ(PI / 2).translate(x + e * 0.06, KO * Math.cos(f), KO * Math.sin(f)), CZE);
  Z.dod(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 10).rotateZ(PI / 2).translate(x + e * 0.22, KO * Math.cos(f), KO * Math.sin(f)), STAL);
}

/* ---------- atlas: boki wagonów, napisy, drugi obraz to światło w oknach ---------- */
const PX = 2048;
function atlas(sk) {
  const cv = document.createElement('canvas'),
    ce = document.createElement('canvas');
  cv.width = cv.height = ce.width = ce.height = PX * sk;
  const x = cv.getContext('2d'),
    e = ce.getContext('2d');
  x.scale(sk, sk);
  e.scale(sk, sk);
  e.fillStyle = '#000';
  e.fillRect(0, 0, PX, PX);
  const M = PX / 12.6;
  const tlo = (y, h, c, w = PX, x0 = 0) => {
    x.fillStyle = c;
    x.fillRect(x0, y, w, h);
    for (let i = 0; i < (w * h) / 420; i++) {
      x.fillStyle = ran() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,240,200,.028)';
      const a = 3 + ran() * 34;
      x.fillRect(x0 + ran() * (w - 4), y + ran() * h, Math.min(a, 40) * 0.5, 2 + ran() * 16);
    }
  };
  const brud = (y, h, w = PX, x0 = 0) => {
    for (let i = 0; i < w / 9; i++) {
      const l = h * (0.12 + ran() * 0.6),
        a = x0 + ran() * w,
        g = x.createLinearGradient(0, y, 0, y + l),
        r = ran() < 0.3;
      g.addColorStop(0, r ? 'rgba(96,48,20,.30)' : 'rgba(12,12,10,.28)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      x.fillRect(a, y, 1 + ran() * 5, l);
    }
    const g = x.createLinearGradient(0, y + h * 0.55, 0, y + h);
    g.addColorStop(0, 'rgba(40,32,22,0)');
    g.addColorStop(1, 'rgba(46,36,24,.62)');
    x.fillStyle = g;
    x.fillRect(x0, y + h * 0.55, w, h * 0.45);
  };
  const rama = (a, b, w, h, l = 3) => {
    x.strokeStyle = 'rgba(0,0,0,.55)';
    x.lineWidth = l;
    x.strokeRect(a, b, w, h);
    x.strokeStyle = 'rgba(190,205,170,.16)';
    x.lineWidth = 1.5;
    x.strokeRect(a + l, b + l, w - 2 * l, h - 2 * l);
  };
  /* okno: w dzień ciemna szyba z odbiciem nieba, w nocy wnętrze przedziału */
  const okno = (a, b, w, h, swieci, kto) => {
    x.fillStyle = '#1a140e';
    x.fillRect(a - 7, b - 7, w + 14, h + 14);
    x.fillStyle = '#5a4327';
    x.fillRect(a - 4, b - 4, w + 8, h + 8);
    const g = x.createLinearGradient(a, b, a + w * 0.4, b + h);
    g.addColorStop(0, '#4c565c');
    g.addColorStop(0.45, '#20262a');
    g.addColorStop(1, '#0d0f11');
    x.fillStyle = g;
    x.fillRect(a, b, w, h);
    x.fillStyle = 'rgba(210,225,235,.10)';
    x.beginPath();
    x.moveTo(a + w * 0.1, b);
    x.lineTo(a + w * 0.45, b);
    x.lineTo(a + w * 0.2, b + h);
    x.lineTo(a, b + h);
    x.lineTo(a, b + h * 0.3);
    x.fill();
    if (swieci) {
      e.save();
      e.beginPath();
      e.rect(a, b, w, h);
      e.clip();
      const q = e.createRadialGradient(a + w / 2, b + h * 0.05, 4, a + w / 2, b + h * 0.3, h * 1.1);
      q.addColorStop(0, '#ffdf9c');
      q.addColorStop(0.4, '#c98a3e');
      q.addColorStop(1, '#4a2a10');
      e.fillStyle = q;
      e.fillRect(a, b, w, h);
      e.fillStyle = 'rgba(50,24,8,.75)';
      e.fillRect(a, b + h * 0.17, w, 4);
      e.fillStyle = 'rgba(44,24,12,.85)';
      e.fillRect(a, b + h * 0.76, w, h * 0.3);
      if (kto) {
        /* siedzący przy oknie: ramiona, szyja, głowa, czasem kapelusz albo chustka */
        const c = a + w * (0.32 + ran() * 0.36),
          r = h * 0.085,
          y = b + h * 0.56,
          k = ran();
        e.save();
        e.filter = `blur(${1.6 * sk}px)`;
        e.fillStyle = '#1c1009';
        e.beginPath();
        e.moveTo(c - r * 2.5, b + h);
        e.quadraticCurveTo(c - r * 2.3, y + r * 1.9, c - r * 0.5, y + r * 1.45);
        e.lineTo(c - r * 0.42, y + r * 0.6);
        e.lineTo(c + r * 0.42, y + r * 0.6);
        e.lineTo(c + r * 0.5, y + r * 1.45);
        e.quadraticCurveTo(c + r * 2.3, y + r * 1.9, c + r * 2.5, b + h);
        e.fill();
        e.beginPath();
        e.ellipse(c, y, r * 0.8, r * 1.08, 0, 0, 7);
        e.fill();
        if (k < 0.45) {
          e.beginPath();
          e.ellipse(c, y - r * 0.62, r * 1.45, r * 0.2, 0, 0, 7);
          e.fill();
          e.beginPath();
          e.ellipse(c, y - r * 0.95, r * 0.85, r * 0.62, 0, 0, 7);
          e.fill();
        } else if (k < 0.75) {
          e.beginPath();
          e.ellipse(c, y - r * 0.1, r * 1.05, r * 1.25, 0, 0, 7);
          e.fill();
        }
        e.restore();
      }
      e.fillStyle = 'rgba(92,52,24,.8)';
      if (ran() < 0.7) e.fillRect(a, b, w * 0.13, h);
      if (ran() < 0.7) e.fillRect(a + w * 0.87, b, w * 0.13, h);
      e.restore();
    }
    x.fillStyle = '#6b5130';
    x.fillRect(a - 9, b + h + 3, w + 18, 6);
  };
  const napis = (t, a, b, r, c = '#cfc08c', al = 'center') => {
    x.fillStyle = c;
    x.font = `bold ${r}px "Courier Prime",monospace`;
    x.textAlign = al;
    x.textBaseline = 'middle';
    x.globalAlpha = 0.85;
    x.fillText(t, a, b);
    x.globalAlpha = 1;
  };
  const listwy = (y, h, q) => {
    for (const t of q) {
      x.fillStyle = 'rgba(0,0,0,.4)';
      x.fillRect(0, y + h * t, PX, 3);
      x.fillStyle = 'rgba(200,215,180,.13)';
      x.fillRect(0, y + h * t - 2, PX, 2);
    }
  };
  /* bok wagonu przedziałowego: 12,6 na 2,35 m */
  {
    const y = 0,
      h = 384,
      pw = PX / 6;
    tlo(y, h, '#2c4130');
    listwy(y, h, [0.06, 0.56, 0.93]);
    for (let i = 0; i < 6; i++) {
      const c = pw * (i + 0.5),
        dw = 0.72 * M,
        sw = i !== 4;
      rama(c - dw / 2, y + 16, dw, h - 26, 4);
      okno(c - 0.24 * M, y + 48, 0.48 * M, 0.98 * M, sw, ran() < 0.45);
      for (const s of [-1, 1]) okno(c + s * 0.7 * M - 0.19 * M, y + 54, 0.38 * M, 0.92 * M, sw, ran() < 0.5);
      x.fillStyle = '#b08d45';
      x.fillRect(c + dw / 2 - 20, y + h * 0.62, 13, 5);
      napis('2', c, y + h * 0.75, 40);
      for (let k = 0; k < 5; k++) {
        x.fillStyle = 'rgba(0,0,0,.35)';
        x.fillRect(c - dw / 2 - 3, y + 40 + k * 78, 6, 12);
      }
    }
    napis('PKP', pw, y + h * 0.74, 44);
    napis('Bi 023 417', pw * 5, y + h * 0.72, 24);
    napis('st. mac. Wrocław Gł.', pw * 5, y + h * 0.82, 15);
    napis('15,8 t   60 miejsc', pw * 2, y + h * 0.76, 17);
    brud(y, h);
  }
  /* bok ambulansu pocztowego */
  {
    const y = 392,
      h = 384;
    tlo(y, h, '#38402c');
    listwy(y, h, [0.06, 0.52, 0.93]);
    for (let i = 0; i < 21; i++) {
      x.fillStyle = 'rgba(0,0,0,.18)';
      x.fillRect((i * PX) / 21, y, 2, h);
    }
    for (const a of [0.17, 0.33, 0.67, 0.83]) {
      okno(PX * a - 0.4 * M, y + 52, 0.8 * M, 0.5 * M, a > 0.3 && a < 0.8, 0);
      for (let k = 0; k < 8; k++) {
        x.fillStyle = '#23211d';
        x.fillRect(PX * a - 0.4 * M + (k + 0.5) * 0.1 * M, y + 50, 4, 0.5 * M + 4);
        e.fillStyle = '#000';
        e.fillRect(PX * a - 0.4 * M + (k + 0.5) * 0.1 * M, y + 50, 4, 0.5 * M + 4);
      }
    }
    for (const s of [-1, 0]) rama(PX / 2 + s * 0.95 * M, y + 18, 0.95 * M, h - 28, 5);
    x.fillStyle = '#1d1b17';
    x.fillRect(PX / 2 - 1.5 * M, y + 12, 3 * M, 8);
    for (const s of [-1, 1]) rama(PX / 2 + s * 5.75 * M - 0.33 * M, y + 18, 0.66 * M, h - 28, 4);
    x.fillStyle = '#a5873f';
    x.fillRect(PX / 2 - 22, y + h * 0.6, 12, 22);
    x.fillRect(PX / 2 + 10, y + h * 0.6, 12, 22);
    napis('POCZTA', PX * 0.29, y + h * 0.68, 58, '#d3b04c');
    napis('POLSKA', PX * 0.71, y + h * 0.68, 58, '#d3b04c');
    /* trąbka pocztowa */
    x.strokeStyle = '#d3b04c';
    x.lineWidth = 7;
    x.beginPath();
    x.arc(PX * 0.12, y + h * 0.68, 24, 0, 7);
    x.moveTo(PX * 0.12 + 20, y + h * 0.68 + 14);
    x.lineTo(PX * 0.12 + 66, y + h * 0.68 + 26);
    x.stroke();
    napis('Fz 071 205', PX * 0.88, y + h * 0.82, 22);
    napis('PKP', PX * 0.88, y + h * 0.68, 36);
    brud(y, h);
  }
  /* czoło wagonu 2,8 na 2,35 m */
  tlo(784, 392, '#293a2c', 468);
  rama(8, 792, 452, 376, 4);
  for (let i = 1; i < 6; i++) {
    x.fillStyle = 'rgba(0,0,0,.35)';
    x.fillRect(i * 78, 784, 3, 392);
  }
  okno(60, 830, 74, 110, 0, 0);
  okno(334, 830, 74, 110, 0, 0);
  brud(784, 392, 468);
  /* bok tendra 7,2 na 1,75 m */
  tlo(784, 272, '#17181a', 1120, 480);
  rama(484, 788, 1112, 264, 4);
  for (let i = 0; i < 74; i++)
    for (const b of [796, 918, 1042]) {
      x.fillStyle = 'rgba(150,150,145,.18)';
      x.fillRect(490 + i * 15, b, 3, 3);
    }
  napis('PKP', 1040, 870, 86, '#cdc6b0');
  napis('25D49-31', 1040, 962, 34, '#cdc6b0');
  brud(784, 272, 1120, 480);
  /* tablice: numer parowozu, kierunek */
  x.fillStyle = '#7c1a12';
  x.fillRect(1620, 784, 400, 100);
  x.strokeStyle = '#d6cdb2';
  x.lineWidth = 6;
  x.strokeRect(1628, 792, 384, 84);
  napis('Ol49-31', 1820, 838, 72, '#e2dac2');
  x.fillStyle = '#d2cbb4';
  x.fillRect(1620, 900, 400, 70);
  napis('WROCŁAW GŁ. – GŁOGÓW', 1820, 937, 30, '#17150f');
  return [cv, ce].map((c, i) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.name = 'pociag' + i;
    return t;
  });
}
const REG = {
  osob: [0, 0, 2048, 384],
  pocz: [0, 392, 2048, 384],
  czolo: [0, 784, 468, 392],
  tend: [480, 784, 1120, 272],
  numer: [1620, 784, 400, 100],
  kier: [1620, 900, 400, 70]
};
/* płaszczyzna z atlasu; strona: P (+x), L (-x), F (+z), B (-z) */
const plansza = (r, w, h, x, y, z, st) => {
  const g = new THREE.PlaneGeometry(w, h),
    [a, b, c, d] = REG[r],
    u = g.attributes.uv;
  for (let i = 0; i < 4; i++) u.setXY(i, (a + 4 + u.getX(i) * (c - 8)) / PX, 1 - (b + 4 + (1 - u.getY(i)) * (d - 8)) / PX);
  return g.rotateY({ P: PI / 2, L: -PI / 2, F: 0, B: PI }[st]).translate(x, y, z);
};

/* ---------- człony ---------- */
const zderzaki = (Z, z, s) => {
  Z.box(CZE, 2.6, 0.36, 0.14, 0, 1.06, z - s * 0.6);
  for (const e of [-0.875, 0.875]) {
    Z.wal(CZ2, 0.1, 0.34, e, 1.06, z - s * 0.4);
    Z.wal(STAL, 0.055, 0.3, e, 1.06, z - s * 0.17);
    Z.wal('#3a3936', 0.21, 0.05, e, 1.06, z - s * 0.025, 'z', 18);
  }
  Z.box('#2b2a28', 0.08, 0.12, 0.34, 0, 1.04, z - s * 0.42);
  Z.box('#2b2a28', 0.06, 0.34, 0.06, 0, 0.9, z - s * 0.3);
  for (const e of [-0.42, 0.42]) Z.pret('#26231f', 0.028, [e, 1, z - s * 0.5], [e * 0.9, 0.62, z - s * 0.36]);
};
function parowoz() {
  const Z = zestaw(),
    { box, wal, kula, pret, pro } = Z;
  /* ostoja, pomosty */
  for (const e of [-1, 1]) {
    box(CZE, 0.06, 0.72, 10.6, e * 0.52, 1.12, 0.2);
    box(CZ, 0.62, 0.05, 7.7, e * 1.12, 1.98, 1.15);
    box(CZE, 0.03, 0.1, 7.7, e * 1.43, 1.95, 1.15);
    box(CZ, 0.62, 0.05, 1.1, e * 1.12, 1.5, 5.35, -0.55);
    for (const z of [-0.8, 1, 2.9]) box(CZ, 0.7, 0.22, 0.05, e * 0.95, 1.86, z);
    /* cylinder, suwak, prowadnice */
    wal(CZ, 0.37, 1.05, e * 1.12, Y0, 4.15, 'z', 20);
    wal(STAL, 0.31, 1.13, e * 1.12, Y0, 4.15, 'z', 18);
    wal(CZ, 0.21, 1.35, e * 1.12, Y0 + 0.52, 4.15, 'z', 16);
    box(CZ, 0.7, 0.72, 0.9, e * 0.85, Y0 + 0.35, 4.15);
    box(STAL, 0.07, 0.05, 1.5, e * 1.12, Y0 + 0.17, 2.9);
    box(STAL, 0.07, 0.05, 1.5, e * 1.12, Y0 - 0.17, 2.9);
    box(CZ2, 0.12, 0.55, 0.07, e * 1.02, Y0 + 0.2, 2.12);
    /* rura parowa z dymnicy do cylindra */
    pret(CZ, 0.13, [e * 0.78, 2.75, 4.35], [e * 0.95, 1.6, 4.2]);
    /* wiatrownice */
    box(CZ, 0.035, 1.5, 1.75, e * 1.32, 2.85, 4.75);
    for (const z of [4.1, 5.4]) pret(CZ2, 0.02, [e * 1.32, 3.3, z], [e * 0.75, 3.2, z]);
    pret(STAL, 0.018, [e * 1.36, 2.35, 4.05], [e * 1.36, 2.35, 5.45]);
    /* poręcz i rury wzdłuż kotła */
    pret(STAL, 0.022, [e * 0.98, 3.02, -2.8], [e * 0.98, 3.02, 3.8]);
    pret('#6b4a26', 0.028, [e * 0.93, 2.45, -2.8], [e * 0.93, 2.45, 3.4]);
    for (const z of [-2.2, -0.6, 1, 2.6]) wal(STAL, 0.03, 0.14, e * 0.92, 3.02, z, 'x', 6);
    /* piasecznica: rurki do kół */
    for (const z of OSN) pret(CZ2, 0.018, [e * 0.82, 2.9, 1.4], [e * 0.74, 0.35, z + RK * 0.93]);
    /* resory */
    for (const z of OSN) for (let k = 0; k < 4; k++) box('#26231f', 0.09, 0.03, 1 - k * 0.2, e * 0.6, 1.62 - k * 0.035, z);
    /* stopnie i poręcze budki */
    box(CZ, 0.4, 0.04, 0.5, e * 1.25, 1.12, -4.85);
    box(CZ, 0.4, 0.04, 0.5, e * 1.25, 0.62, -4.85);
    box(CZ, 0.03, 1.2, 0.5, e * 1.08, 1.15, -4.85);
    pret(MOS, 0.018, [e * 1.47, 1.8, -5.12], [e * 1.47, 3, -5.12]);
    /* latarnie */
    wal(CZ, 0.17, 0.26, e * 0.88, 1.62, 5.72, 'z', 16);
    box(CZ, 0.12, 0.14, 0.12, e * 0.88, 1.42, 5.72);
  }
  wal(CZ, 0.17, 0.26, 0, 3.86, 5.05, 'z', 16);
  box(CZ, 0.1, 0.2, 0.1, 0, 3.66, 5.0);
  /* kocioł, obręcze, dymnica z drzwiami */
  wal('#17181b', 0.84, 6.5, 0, 2.74, 0.35, 'z', 30);
  for (const z of [-2.4, -1.1, 0.2, 1.5, 2.8]) wal('#2b2c2f', 0.855, 0.07, 0, 2.74, z, 'z', 30);
  wal(CZ, 0.88, 1.75, 0, 2.74, 4.35, 'z', 30);
  wal(CZ2, 0.8, 0.08, 0, 2.74, 5.25, 'z', 30);
  Z.dod(
    new THREE.SphereGeometry(0.8, 26, 6, 0, PI * 2, 0, PI / 2)
      .scale(1, 0.17, 1)
      .rotateX(PI / 2)
      .translate(0, 2.74, 5.28),
    CZ
  );
  for (const y of [2.42, 3.06]) box(CZ2, 1.2, 0.07, 0.05, -0.1, y, 5.4);
  wal(STAL, 0.05, 0.14, 0, 2.74, 5.46, 'z', 10);
  pret(STAL, 0.022, [-0.16, 2.86, 5.5], [0.16, 2.62, 5.5]);
  /* komin, zbieralnik pary, piasecznica, gwizdawka, prądnica */
  wal(CZ, 0.36, 0.2, 0, 3.66, 4.55, 'y', 22, 0.27);
  wal(CZ, 0.25, 0.52, 0, 3.95, 4.55, 'y', 22, 0.28);
  wal(CZ2, 0.32, 0.09, 0, 4.22, 4.55, 'y', 22);
  wal('#050505', 0.22, 0.02, 0, 4.27, 4.55, 'y', 18);
  wal(CZ, 0.42, 0.4, 0, 3.62, 2.75, 'y', 22);
  kula(CZ, 0.42, 0, 3.82, 2.75, 0.55);
  wal(CZ, 0.4, 0.34, 0, 3.6, 1.35, 'y', 22);
  kula(CZ, 0.4, 0, 3.77, 1.35, 0.5);
  for (const z of [-1.55, -1.85]) wal(MOS, 0.06, 0.32, 0.14, 3.72, z, 'y', 10);
  wal(MOS, 0.05, 0.36, -0.3, 3.75, -2.4, 'y', 10);
  wal(CZ2, 0.13, 0.5, -0.6, 3.6, 3.9, 'x', 12);
  /* pompa powietrza z boku */
  wal(CZ, 0.16, 0.95, 1.02, 2.5, 2.3, 'y', 14);
  wal(STAL, 0.17, 0.05, 1.02, 2.98, 2.3, 'y', 14);
  /* palenisko i popielnik */
  box(CZ, 1.5, 1.3, 2, 0, 2.05, -2.3);
  box('#241a14', 1.1, 0.5, 1.8, 0, 1.05, -2.75);
  /* budka maszynisty: ściany z oknami, półki dachu */
  for (const e of [-1, 1]) {
    box(CZ, 0.05, 1.25, 2.3, e * 1.42, 2.42, -4.0);
    for (const [z, d] of [
      [-2.95, 0.2],
      [-3.92, 0.12],
      [-4.95, 0.4]
    ])
      box(CZ, 0.05, 0.75, d, e * 1.42, 3.4, z);
    box(CZ, 0.05, 0.16, 2.3, e * 1.42, 3.82, -4.0);
    box(DREW, 0.09, 0.05, 1.55, e * 1.44, 3.07, -3.95);
    box(CZ, 0.42, 0.9, 0.05, e * 1.18, 2.35, -2.86);
    box(CZ, 0.16, 0.8, 0.05, e * 1.36, 3.4, -2.86);
  }
  box(CZ, 2.84, 0.3, 0.05, 0, 3.86, -2.86);
  box(CZ, 1.5, 1.3, 0.05, 0, 3.2, -2.87);
  box('#1b1714', 2.8, 0.06, 2.6, 0, 1.82, -4.1);
  box('#201a16', 1.7, 1.5, 0.3, 0, 2.6, -3.1);
  wal(MOS, 0.1, 0.04, -0.35, 3.05, -3.28, 'z', 14);
  wal(MOS, 0.1, 0.04, 0.1, 3.15, -3.28, 'z', 14);
  pret(CZE, 0.03, [0.35, 3, -3.3], [0.9, 2.8, -3.45]);
  {
    const L = [];
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14 - 0.5) * 1.5;
      L.push([Math.sin(a) * 2.27, 2.6 + Math.cos(a) * 1.72]);
    }
    for (let i = 14; i >= 0; i--) {
      const a = (i / 14 - 0.5) * 1.5;
      L.push([Math.sin(a) * 2.2, 2.55 + Math.cos(a) * 1.7]);
    }
    pro(CZ2, L, 2.9, -4.15);
  }
  box(CZ, 0.7, 0.12, 0.8, 0, 4.36, -4);
  /* pług, belka, zderzaki */
  zderzaki(Z, 6.2, 1);
  box(CZ, 2.5, 0.05, 0.7, 0, 1.28, 5.4);
  for (const e of [-0.72, 0.72]) box('#26231f', 0.08, 0.6, 0.06, e, 0.45, 5.5, 0.12);
  const P = [
    plansza('numer', 0.86, 0.215, 1.452, 2.45, -4, 'P'),
    plansza('numer', 0.86, 0.215, -1.452, 2.45, -4, 'L'),
    plansza('numer', 0.72, 0.18, 0, 1.06, 5.68, 'F')
  ];
  const os = [4.6, -3.75].map(z => [z, 1]);
  return { Z, P, os };
}
function tender() {
  const Z = zestaw(),
    { box, wal, pret } = Z,
    L = 6.9;
  box(CZ, 2.7, 0.2, L + 0.2, 0, 1.28, 0);
  box(CZ, 2.76, 1.75, L, 0, 2.25, 0);
  box(CZ, 2.76, 0.4, 4.4, 0, 3.3, 1.2);
  for (const e of [-1, 1]) {
    box(CZE, 0.04, 0.1, L, e * 1.39, 1.3, 0);
    box(CZ2, 0.05, 0.07, L, e * 1.4, 3.12, 0);
    box(CZ2, 0.05, 0.07, 4.4, e * 1.4, 3.5, 1.2);
    pret(MOS, 0.018, [e * 1.42, 1.5, 3.36], [e * 1.42, 2.9, 3.36]);
    for (const c of [-1.95, 1.95]) {
      box('#26231f', 0.1, 0.34, 2.5, e * 0.98, 0.68, c);
      for (const d of [-0.85, 0.85]) {
        box(CZ, 0.2, 0.3, 0.3, e * 1.04, 0.6, c + d);
        wal(STAL, 0.07, 0.05, e * 1.16, 0.6, c + d, 'x', 10);
      }
      for (let k = 0; k < 5; k++) box('#1f1c19', 0.11, 0.035, 1 - k * 0.16, e * 1.04, 0.98 - k * 0.04, c);
    }
    for (let k = 0; k < 4; k++) box(CZ, 0.34, 0.03, 0.05, e * 0.9, 1.6 + k * 0.42, -L / 2 - 0.05);
    pret(CZ2, 0.018, [e * 0.9 - 0.17, 1.4, -L / 2 - 0.05], [e * 0.9 - 0.17, 3.2, -L / 2 - 0.05]);
    pret(CZ2, 0.018, [e * 0.9 + 0.17, 1.4, -L / 2 - 0.05], [e * 0.9 + 0.17, 3.2, -L / 2 - 0.05]);
    wal(CZ, 0.14, 0.2, e * 0.9, 1.62, -L / 2 - 0.12, 'z', 14);
  }
  /* węgiel: nierówna pryzma */
  const g = new THREE.PlaneGeometry(2.5, 4.2, 16, 26).rotateX(-PI / 2).toNonIndexed(),
    p = g.attributes.position,
    hh = (x, z) => {
      const q = Math.sin(x * 41.3 + z * 77.7) * 9631.3;
      return 3.42 + 0.42 * (1 - (x / 1.3) ** 2) * (0.55 + 0.45 * Math.cos((z - 0.3) * 0.75)) + (q - Math.floor(q)) * 0.13;
    };
  for (let i = 0; i < p.count; i++) p.setY(i, hh(Math.round(p.getX(i) * 100) / 100, Math.round(p.getZ(i) * 100) / 100));
  g.translate(0, 0, 1.2);
  g.computeVertexNormals();
  Z.dod(g, '#0e0e10');
  wal(CZ, 0.32, 0.22, 0, 3.2, -2.3, 'y', 18);
  wal(CZ2, 0.36, 0.05, 0, 3.33, -2.3, 'y', 18);
  box(CZ, 0.3, 0.28, 0.9, 0.95, 3.25, -2.2);
  zderzaki(Z, -4, -1);
  const P = ['P', 'L'].map(s => plansza('tend', 6.8, 1.66, (s === 'P' ? 1 : -1) * 1.386, 2.24, 0, s));
  return { Z, P, os: [-2.8, -1.1, 1.1, 2.8].map(z => [z, 0]) };
}
function wagon(r) {
  const Z = zestaw(),
    { box, wal, pret, pro } = Z,
    L = 12.6,
    poc = r === 'pocz';
  box('#1d1e1c', 2.74, 0.22, L, 0, 0.98, 0);
  box(poc ? '#38402c' : '#2c4130', 2.76, 2.3, L - 0.02, 0, 2.2, 0);
  /* dach: łuk z papą, rynienka, wywietrzniki */
  const D = [];
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * 2 - 1;
    D.push([a * 1.49, 3.33 + 0.62 * Math.pow(1 - Math.abs(a) ** 2.6, 0.62)]);
  }
  pro(DACH, [...D, [1.49, 3.28], [-1.49, 3.28]], L + 0.24, 0);
  for (const z of [-5.2, -3.1, -1, 1, 3.1, 5.2]) {
    wal('#3f3f39', 0.07, 0.2, 0, 4.02, z, 'y', 10);
    wal('#3f3f39', 0.13, 0.36, 0, 4.13, z, 'z', 12);
  }
  for (const e of [-1, 1]) {
    box('#191a18', 0.06, 0.05, L + 0.2, e * 1.47, 3.31, 0);
    box('#241f19', 0.05, 0.16, L, e * 1.33, 1, 0);
    /* stopnie na całą długość */
    box(DREW, 0.3, 0.05, L - 0.7, e * 1.42, 0.86, 0);
    box(DREW, 0.28, 0.05, L - 0.9, e * 1.46, 0.45, 0);
    for (let k = -2.5; k <= 2.5; k++) box('#1d1b18', 0.04, 0.5, 0.05, e * 1.34, 0.66, k * 2.1);
    /* maźnice i resory */
    for (const z of [-4.3, 0, 4.3]) {
      box('#24211d', 0.2, 0.32, 0.26, e * 1, 0.6, z);
      box('#24211d', 0.05, 0.62, 0.06, e * 0.98, 0.72, z - 0.24);
      box('#24211d', 0.05, 0.62, 0.06, e * 0.98, 0.72, z + 0.24);
      for (let k = 0; k < 5; k++) box('#1f1c19', 0.09, 0.03, 1.7 - k * 0.3, e * 1.02, 0.86 - k * 0.032, z);
    }
    if (poc) {
      box('#2a2f22', 0.05, 2.1, 0.06, e * 1.4, 2.2, -1);
      box('#2a2f22', 0.05, 2.1, 0.06, e * 1.4, 2.2, 1);
      box('#1d1b17', 0.08, 0.07, 4, e * 1.42, 3.2, 0);
      for (const z of [-1.25, 1.25, -5.35, 5.35]) pret(MOS, 0.017, [e * 1.44, 1.35, z], [e * 1.44, 2.5, z]);
    } else
      for (let i = 0; i < 6; i++) {
        const z = (i - 2.5) * 2.1;
        pret(MOS, 0.015, [e * 1.43, 1.5, z - 0.46], [e * 1.43, 2.2, z - 0.46]);
        box('#22301f', 0.05, 2.12, 0.03, e * 1.4, 2.2, z - 0.37);
        box('#22301f', 0.05, 2.12, 0.03, e * 1.4, 2.2, z + 0.37);
        box(MOS, 0.07, 0.03, 0.12, e * 1.42, 1.98, z + (e > 0 ? -0.27 : 0.27));
      }
  }
  box('#1f1c19', 0.9, 0.42, 1.4, 0.3, 0.72, 2.1);
  wal('#1f1c19', 0.2, 1.1, -0.45, 0.66, -2.1, 'z', 14);
  pret('#2a2723', 0.035, [0, 0.6, -5], [0, 0.6, 5]);
  zderzaki(Z, 6.85, 1);
  zderzaki(Z, -6.85, -1);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) box('#1d1b18', 0.36, 0.03, 0.05, 1.05, 1.35 + k * 0.42, s * (L / 2 + 0.07));
    wal('#1a1a18', 0.11, 0.18, -1.05, 3.05, s * (L / 2 + 0.12), 'z', 12);
    wal('#1a1a18', 0.05, 0.5, 0.35, 0.95, s * (L / 2 + 0.28), 'y', 8);
  }
  const P = [];
  for (const s of ['P', 'L']) {
    P.push(plansza(r, L, 2.3, (s === 'P' ? 1 : -1) * 1.386, 2.2, 0, s));
    if (!poc) P.push(plansza('kier', 1.7, 0.3, (s === 'P' ? 1 : -1) * 1.4, 3.13, 0, s));
  }
  P.push(plansza('czolo', 2.74, 2.3, 0, 2.2, L / 2 + 0.01, 'F'), plansza('czolo', 2.74, 2.3, 0, 2.2, -L / 2 - 0.01, 'B'));
  return { Z, P, os: [-4.3, 0, 4.3].map(z => [z, 0]) };
}

/* ---------- dym i para: jedna siatka kłębów ustawionych do kamery ---------- */
const KL = 110;
function kleby(sc) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new THREE.InstancedBufferAttribute(new Float32Array(KL * 4), 4),
    B = new THREE.InstancedBufferAttribute(new Float32Array(KL * 3), 3);
  A.setUsage(THREE.DynamicDrawUsage);
  B.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('gdzie', A);
  g.setAttribute('jaki', B);
  const m = new THREE.ShaderMaterial({
    uniforms: { uDay: W.U.uDay },
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec4 gdzie;attribute vec3 jaki;varying vec2 vP;varying vec3 vJ;varying float vY;
void main(){vP=position.xy;vJ=jaki;vY=gdzie.y;float c=cos(jaki.z),s=sin(jaki.z);vec4 q=viewMatrix*vec4(gdzie.xyz,1.);q.xy+=mat2(c,s,-s,c)*position.xy*gdzie.w;gl_Position=projectionMatrix*q;}`,
    fragmentShader: `uniform float uDay;varying vec2 vP;varying vec3 vJ;varying float vY;
float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){float r=length(vP),b=n(vP*2.3+vJ.z*7.)*.6+n(vP*5.1-vJ.z*3.)*.4,a=smoothstep(1.,.15,r+(b-.5)*.75)*vJ.x;if(a<.004)discard;
vec3 c=vec3(vJ.y)*mix(vec3(.1,.115,.15),vec3(.86,.88,.9),uDay)*(.72+.5*b+.16*vP.y);c+=vec3(1.,.55,.22)*vJ.y*.16*(1.-uDay)*smoothstep(4.,.8,vY);gl_FragColor=vec4(c,a);}`
  });
  const M = new THREE.Mesh(g, m);
  M.frustumCulled = false;
  M.renderOrder = 5;
  M.visible = false;
  sc.add(M);
  const L = [];
  return {
    /* p: miejsce, v: prędkość, z: życie, r: promień na początku i przyrost, a: krycie, j: jasność */
    dodaj: (p, v, z, r, dr, a, j) => {
      if (L.length < KL) L.push({ p, v, z, t: 0, r, dr, a, j, f: Math.random() * 6 });
    },
    licz: dt => {
      for (let i = L.length; i--;) {
        const q = L[i];
        q.t += dt;
        if (q.t > q.z) {
          L.splice(i, 1);
          continue;
        }
        const h = Math.exp(-dt * 1.1);
        q.v[0] = q.v[0] * h + 0.55 * (1 - h);
        q.v[1] = q.v[1] * h + 0.5 * (1 - h);
        q.v[2] = q.v[2] * h + 0.25 * (1 - h);
        for (let k = 0; k < 3; k++) q.p[k] += q.v[k] * dt;
      }
      M.visible = L.length > 0;
      g.instanceCount = L.length;
      L.forEach((q, i) => {
        const t = q.t / q.z;
        A.setXYZW(i, q.p[0], q.p[1], q.p[2], q.r + q.dr * Math.sqrt(t));
        B.setXYZ(i, q.a * Math.min(1, q.t * 7) * (1 - t) ** 1.4, q.j, q.f + q.t * 0.25);
      });
      A.needsUpdate = B.needsUpdate = true;
    },
    ile: () => L.length
  };
}

/* ---------- całość ---------- */
export function buduj(sc, duzo = 1) {
  const VM = W.lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0.12 }), { key: 'pociag', snow: 1 }),
    [tx, em] = atlas(duzo ? 1 : 0.5),
    SM = W.lit(new THREE.MeshStandardMaterial({ map: tx, emissiveMap: em, emissive: '#fff', roughness: 0.5 }), { key: 'pociagb' }),
    LM = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.1, 1.9) }),
    OM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.42, 0.08) });
  const Zm = zestaw(),
    Zd = zestaw();
  for (const e of [-1, 1]) {
    kolo(Zm, RM, e * 0.735, e, 9);
    kolo(Zd, RK, e * 0.735, e, 15, e > 0 ? 0 : PI / 2);
  }
  Zm.wal('#3b3936', 0.075, 1.4, 0, 0, 0, 'x', 8);
  Zd.wal('#3b3936', 0.1, 1.4, 0, 0, 0, 'x', 8);
  const gm = Zm.gotowe(),
    gd = Zd.gotowe(),
    KOLA = [];
  const G = [parowoz(), tender(), wagon('osob'), wagon('pocz'), wagon('osob')].map(({ Z, P, os }) => {
    const g = new THREE.Group(),
      a = new THREE.Mesh(Z.gotowe(), VM),
      b = new THREE.Mesh(mergeGeometries(P), SM),
      k = new THREE.InstancedMesh(gm, VM, os.length);
    a.castShadow = a.receiveShadow = b.receiveShadow = true;
    k.frustumCulled = false;
    g.add(a, b, k);
    KOLA.push([k, os.map(q => q[0]), RM]);
    g.visible = false;
    sc.add(g);
    return g;
  });
  const lok = G[0],
    kd = new THREE.InstancedMesh(gd, VM, 3);
  kd.frustumCulled = false;
  kd.castShadow = true;
  lok.add(kd);
  KOLA.push([kd, OSN, RK]);
  /* wiązary, korbowody i krzyżulce */
  const dr = [];
  {
    const w = zestaw(),
      k = zestaw(),
      z = zestaw();
    w.box('#a3a19b', 0.045, 0.11, 3.9, 0, 0, 0.15);
    for (const q of OSN) w.wal('#b5b2aa', 0.115, 0.07, 0, 0, q, 'x', 14);
    k.box('#aaa8a2', 0.045, 0.1, LK, 0, 0, LK / 2);
    k.wal('#b5b2aa', 0.13, 0.08, 0, 0, 0, 'x', 14);
    k.wal('#b5b2aa', 0.09, 0.08, 0, 0, LK, 'x', 12);
    z.box('#9a9892', 0.15, 0.28, 0.24, 0, 0, 0);
    z.wal('#c9c7c0', 0.035, 1.3, 0, 0, 0.72, 'z', 8);
    const ge = [w, k, z].map(q => q.gotowe());
    for (const e of [-1, 1]) {
      const m = ge.map(q => new THREE.Mesh(q, VM));
      m[0].position.x = e * 0.97;
      m[1].position.x = e * 1.06;
      m[2].position.set(e * 1.12, Y0, 0);
      lok.add(...m);
      dr.push([m, e > 0 ? 0 : PI / 2]);
    }
  }
  const lampy = [
    [-0.88, 1.62, 5.86],
    [0.88, 1.62, 5.86],
    [0, 3.86, 5.19]
  ].map(q => new THREE.CircleGeometry(0.135, 16).translate(...q));
  lok.add(new THREE.Mesh(mergeGeometries(lampy), LM));
  /* żar pod rusztem i w drzwiczkach paleniska */
  const zar = new THREE.Mesh(
    mergeGeometries([new THREE.BoxGeometry(0.9, 0.04, 1.4).translate(0, 0.8, -2.75), new THREE.PlaneGeometry(0.5, 0.16).rotateY(PI).translate(0, 2.35, -3.27)]),
    OM
  );
  lok.add(zar);
  /* czerwone światła końca pociągu */
  const kon = new THREE.Mesh(
    mergeGeometries([-0.95, 0.95].map(x => new THREE.CircleGeometry(0.09, 12).rotateY(PI).translate(x, 1.62, -6.42))),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.12, 0.05) })
  );
  G[4].add(kon);
  const D = kleby(sc),
    mt = new THREE.Matrix4(),
    ev = new THREE.Vector3();
  let droga = 0,
    takt = 0,
    zl = 0,
    pt = 0,
    v0 = 0;
  /* punkt w układzie członu */
  const pkt = (g, x, y, z) => ev.set(x, y, z).applyMatrix4(g.matrixWorld).toArray();
  const obrot = () => {
    for (const [k, os, r] of KOLA) {
      os.forEach((z, i) => k.setMatrixAt(i, mt.makeRotationX((droga / r) % (PI * 2)).setPosition(0, r + T0, z)));
      k.instanceMatrix.needsUpdate = true;
    }
    for (const [[w, k, z], f] of dr) {
      const a = droga / RK + f,
        y = KO * Math.cos(a),
        q = KO * Math.sin(a),
        t = Math.sqrt(LK * LK - y * y);
      w.position.y = k.position.y = Y0 + y;
      w.position.z = q;
      k.position.z = OSN[1] + q;
      k.rotation.x = Math.asin(y / LK);
      z.position.z = OSN[1] + q + t;
    }
  };
  obrot();
  return {
    G,
    dym: D,
    /* v m/s, d = odległość słuchacza od parowozu, dw = od najbliższego wagonu */
    ruch(v, dt, d, dw = d) {
      droga += v * dt;
      const day = W.U.uDay.value,
        roz = v > v0 + dt * 0.3 && v < 9;
      v0 = v;
      SM.emissiveIntensity = 1.15 - day * 1.1;
      LM.color.setRGB(4 - day * 2.6, 3.1 - day * 1.9, 1.9 - day);
      if (lok.visible) {
        obrot();
        lok.updateMatrixWorld();
        const yw = lok.rotation.y,
          vx = Math.sin(yw) * v,
          vz = Math.cos(yw) * v,
          gl = Math.max(0, 1 - d / 130) ** 2;
        /* cztery sapnięcia na obrót koła napędnego */
        const n = Math.floor((droga / RK / (PI * 2)) * 4);
        if (n !== takt) {
          takt = n;
          const sil = roz ? 1 : 0.45;
          for (let i = 0; i < (roz ? 2 : 1); i++)
            D.dodaj(
              pkt(lok, 0, 4.35, 4.55),
              [vx * 0.75 + (Math.random() - 0.5) * 0.7, 3.6 + sil * 2.6 + Math.random(), vz * 0.75 + (Math.random() - 0.5) * 0.7],
              3.6 + Math.random() * 1.8,
              0.32,
              2.7 + sil * 1.4,
              0.52 + sil * 0.34,
              roz ? 0.26 + Math.random() * 0.14 : 0.52 + Math.random() * 0.2
            );
          S.sapniecie?.(gl * (0.45 + sil * 0.55), v);
        }
        /* na postoju leniwy dymek i syk zaworów, przy ruszaniu para spod cylindrów */
        if ((pt -= dt) < 0) {
          pt = v < 0.3 ? 0.34 : roz && v < 4 ? 0.09 : 0.6;
          if (v < 0.3) D.dodaj(pkt(lok, 0, 4.35, 4.55), [0.2, 1.7, 0.1], 3.4, 0.25, 1.3, 0.3, 0.55);
          if (v < 4)
            for (const e of [-1, 1])
              if (roz || Math.random() < 0.4)
                D.dodaj(
                  pkt(lok, e * 1.35, 0.5, 4.6 + Math.random() * 0.4),
                  [Math.cos(yw) * e * (roz ? 3.4 : 0.8) + vx, 0.35, -Math.sin(yw) * e * (roz ? 3.4 : 0.8) + vz],
                  1.5 + Math.random(),
                  0.2,
                  roz ? 1.5 : 0.8,
                  roz ? 0.4 : 0.22,
                  0.95
                );
          if (v < 4 && roz) S.syk?.(gl);
        }
        /* stuk na złączach szyn co 15 m */
        const q = Math.floor(droga / 7.5);
        if (q !== zl) {
          zl = q;
          if (v > 1.5) S.zlacze?.(Math.max(0, 1 - dw / 70) ** 2, v);
        }
      }
      D.licz(dt);
    }
  };
}
