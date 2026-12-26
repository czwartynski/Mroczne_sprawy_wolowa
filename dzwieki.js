// Dźwięk otoczenia liczony w locie: gwar targu, psy, wrony, rynny, echo bram i kanałów, telefon, kot.
import * as W from './world.js';
import * as C from './core.js';
import { S, wyjscie } from './audio.js';
import { PL, inH } from './city.js';
import { jestem } from './pokoje.js';
const { G, clamp, dist, rnd } = C,
  s = () => C.s;
let A = null;
const szum = c => {
  const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
};
/* pogłos z szumu o malejącej głośności */
const sala = (c, T, k) => {
  const n = (c.sampleRate * T) | 0,
    b = c.createBuffer(2, n, c.sampleRate);
  for (let h = 0; h < 2; h++) {
    const d = b.getChannelData(h);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, k);
  }
  return b;
};
function start() {
  const q = wyjscie();
  if (!q?.C || q.C.state !== 'running') return;
  const c = q.C;
  A = { c, out: q.out, buf: szum(c) };
  const petla = (f, Q, typ = 'bandpass') => {
    const n = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain();
    n.buffer = A.buf;
    n.loop = true;
    b.type = typ;
    b.frequency.value = f;
    b.Q.value = Q;
    g.gain.value = 0;
    n.connect(b).connect(g).connect(A.out);
    n.start(0, Math.random() * 2);
    return g;
  };
  A.gwar = [petla(420, 2.2), petla(780, 3), petla(1250, 4)];
  A.woda = petla(520, 0.5, 'lowpass');
  A.wiatr = petla(260, 0.8);
  const cv = c.createConvolver();
  cv.buffer = sala(c, 1.7, 3.2);
  const g = c.createGain();
  g.gain.value = 1;
  g.connect(cv).connect(A.out);
  A.echo = g;
}
/* ton z obwiednią, opcjonalnie w pogłos */
function ton(f0, f1, T, v, typ = 'sine', o = {}) {
  if (!A || v < 0.002) return;
  const c = A.c,
    t = c.currentTime + (o.po || 0),
    a = c.createOscillator(),
    g = c.createGain(),
    p = c.createStereoPanner?.();
  a.type = typ;
  a.frequency.setValueAtTime(f0, t);
  a.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + T);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + Math.min(0.02, T * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0008, t + T);
  let n = a;
  if (o.lp) {
    const b = c.createBiquadFilter();
    b.type = 'lowpass';
    b.frequency.value = o.lp;
    n = a.connect(b);
  }
  n = n.connect(g);
  if (p) {
    p.pan.value = o.pan ?? 0;
    n = n.connect(p);
  }
  n.connect(A.out);
  if (o.echo) n.connect(A.echo);
  a.start(t);
  a.stop(t + T + 0.05);
}
const pan = q => {
  const p = G.p,
    a = Math.atan2(q.x - p.x, q.z - p.z) - (G.camYaw + Math.PI);
  return clamp(-Math.sin(a), -1, 1) * 0.8;
};
Object.assign(S, {
  telefon(v = 1) {
    for (let i = 0; i < 14; i++) ton(i % 2 ? 1480 : 1190, i % 2 ? 1470 : 1180, 0.07, 0.07 * v, 'square', { po: i * 0.06, lp: 3200 });
  },
  miau(v = 1) {
    ton(620, 880, 0.18, 0.09 * v, 'sawtooth', { lp: 1700, echo: 1 });
    ton(880, 480, 0.42, 0.1 * v, 'sawtooth', { lp: 1500, po: 0.17, echo: 1 });
  }
});
/* echo: ściany po obu stronach (brama, zaułek) albo kanał */
let ech = 0;
const zamkn = () => {
  const p = G.p;
  if (jestem('kanal')) return 1;
  if (p.indoor || p.car || p.y > 1) return 0;
  let n = 0;
  for (const [a, b] of [
    [1, 0],
    [0, 1],
    [0.7, 0.7],
    [0.7, -0.7]
  ]) {
    const w = k => {
      for (let d = 1; d < 5; d++) if (W.solidAt(p.x + a * d * k, p.z + b * d * k) > 2) return 1;
      return 0;
    };
    if (w(1) && w(-1)) n++;
  }
  return clamp(n / 3, 0, 1);
};
let t1 = 0,
  tK = 0,
  tP = 4,
  tW = 9,
  tG = 1,
  tR = 20;
const cel = (g, v, T = 0.6) => g.gain.setTargetAtTime(v, A.c.currentTime, T);
export function setupDzwieki() {
  const st = S.step;
  S.step = (q = 1) => {
    st(q);
    if (ech > 0.3 && A) {
      const v = 0.05 * q * ech;
      ton(170, 90, 0.09, v, 'triangle', { echo: 1, po: 0.06, lp: 900 });
    }
  };
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if (!A) {
      start();
      return;
    }
    const p = G.p,
      kan = jestem('kanal'),
      zima = W.U.uSnow?.value > 0.4;
    if ((t1 -= dt) < 0) {
      t1 = 0.35;
      ech = zamkn();
      const pt = p.indoor ? 0 : clamp(1 - dist(PL.targ, p) / 75, 0, 1),
        pora = inH(6, 14) ? 1 : inH(14, 19) ? 0.35 : 0.04;
      A.gwar.forEach((g, i) => cel(g, pt * pt * pora * [0.16, 0.1, 0.05][i] * (0.6 + Math.random() * 0.8), 0.25));
      if (jestem('poczekalnia') || jestem('remiza'))
        A.gwar.forEach((g, i) => cel(g, [0.05, 0.03, 0.012][i] * (jestem('remiza') ? 2 : 1) * (0.6 + Math.random() * 0.8), 0.25));
      cel(A.woda, kan ? 0.22 : 0);
      cel(A.wiatr, p.indoor ? 0 : (p.y > 3 ? 0.16 : 0.02) * (0.6 + Math.random()));
    }
    if (kan && (tK -= dt) < 0) {
      tK = 0.5 + Math.random() * 1.6;
      const f = 900 + rnd(900);
      ton(f, f * 1.7, 0.07, 0.05, 'sine', { echo: 1, pan: rnd(-1, 1) });
    }
    if (!p.indoor && !zima && (tR -= dt) < 0) {
      tR = 0.25 + Math.random() * 0.7;
      const r = G.rynBlisko?.();
      if (r) {
        const v = clamp(1 - dist(r, p) / 9, 0, 1) * 0.045,
          f = 700 + rnd(700);
        ton(f, f * 1.5, 0.06, v, 'sine', { pan: pan(r), echo: ech > 0.5 });
      }
    }
    if (p.indoor) return;
    const noc = inH(21, 5);
    if ((tP -= dt) < 0) {
      tP = noc ? 9 + rnd(22) : 30 + rnd(50);
      const a = { x: p.x + rnd(-60, 60), z: p.z + rnd(-60, 60) },
        v = 0.02 + Math.random() * 0.035,
        n = (1 + rnd(4)) | 0,
        f = 230 + rnd(160);
      for (let i = 0; i < n; i++) {
        ton(f, f * 0.55, 0.14, v, 'sawtooth', { po: i * (0.26 + rnd(0.1)), lp: 1000, pan: pan(a), echo: 1 });
      }
    }
    if (!noc && (tW -= dt) < 0) {
      tW = 14 + rnd(35);
      const x = rnd(-0.8, 0.8),
        n = (2 + rnd(3)) | 0;
      for (let i = 0; i < n; i++) ton(560, 420, 0.22, 0.022, 'sawtooth', { po: i * 0.34, lp: 1500, pan: x });
    }
    if (inH(22, 4) && (tG -= dt) < 0) {
      tG = 60 + rnd(90);
      ton(420, 415, 1.5, 0.02, 'sawtooth', { lp: 900, echo: 1, pan: -0.7 });
      ton(530, 524, 1.5, 0.016, 'sawtooth', { lp: 900, echo: 1, pan: -0.7, po: 0.05 });
    }
  };
  G.dzw_ = () => ({ jest: !!A, ech });
}
