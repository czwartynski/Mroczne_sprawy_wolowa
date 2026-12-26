// Dźwięk syntezowany w locie: deszcz, silnik, kroki, dzwony, syrena i noir-jazz.
let C, out, mus, rainG, moj, obcy, sirG, nb;
export const A = { on: true, tense: 0 };
const no = (n, t, o, d, v, f = 2000, dst = out, at = 0.01) => {
  const s = C.createOscillator(),
    g = C.createGain(),
    l = C.createBiquadFilter();
  s.type = o;
  s.frequency.value = n;
  l.type = 'lowpass';
  l.frequency.value = f;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + at);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(l).connect(g).connect(dst);
  s.start(t);
  s.stop(t + d + 0.05);
  return s;
};
const ns = (t, d, v, f, q = 1, dst = out, ty = 'bandpass') => {
  const s = C.createBufferSource(),
    g = C.createGain(),
    l = C.createBiquadFilter();
  s.buffer = nb;
  l.type = ty;
  l.frequency.value = f;
  l.Q.value = q;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(l).connect(g).connect(dst);
  s.start(t, Math.random());
  s.stop(t + d + 0.02);
};
export function start() {
  if (C) {
    C.resume();
    return;
  }
  try {
    C = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return;
  }
  nb = C.createBuffer(1, C.sampleRate * 2, C.sampleRate);
  const d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  out = C.createGain();
  out.gain.value = 0.7;
  const k = C.createDynamicsCompressor();
  out.connect(k).connect(C.destination);
  mus = C.createGain();
  mus.gain.value = 0.5;
  const dl = C.createDelay(1),
    fb = C.createGain();
  dl.delayTime.value = 0.31;
  fb.gain.value = 0.32;
  mus.connect(out);
  mus.connect(dl);
  dl.connect(fb).connect(dl);
  fb.connect(out);
  const r = C.createBufferSource(),
    rf = C.createBiquadFilter();
  r.buffer = nb;
  r.loop = true;
  rf.type = 'lowpass';
  rf.frequency.value = 1500;
  rainG = C.createGain();
  rainG.gain.value = 0.07;
  r.connect(rf).connect(rainG).connect(out);
  r.start();
  moj = glos();
  obcy = glos();
  const s = C.createOscillator(),
    l = C.createOscillator(),
    lg = C.createGain();
  s.type = 'sawtooth';
  s.frequency.value = 508;
  l.type = 'square';
  l.frequency.value = 0.62;
  lg.gain.value = 73;
  l.connect(lg).connect(s.frequency);
  /* dwa tony, 435 i 581 Hz, przez trąbkę */ const s2 = C.createOscillator(),
    s2g = C.createGain(),
    tr = C.createBiquadFilter();
  s2.type = 'square';
  s2.frequency.value = 511;
  lg.connect(s2.frequency);
  s2g.gain.value = 0.35;
  tr.type = 'bandpass';
  tr.frequency.value = 1150;
  tr.Q.value = 0.8;
  s2.start();
  sirG = C.createGain();
  sirG.gain.value = 0;
  s.connect(tr);
  s2.connect(s2g).connect(tr);
  tr.connect(sirG).connect(out);
  s.start();
  l.start();
  next = C.currentTime + 0.2;
  setInterval(sched, 200);
}
/* dla lektora (glosy.js) */
export function wyjscie() {
  return C && { C, out };
}
export function przycisz(v) {
  if (C) mus.gain.setTargetAtTime(v ? 0.17 : 0.5, C.currentTime, v ? 0.08 : 0.5);
}
export function mute(v) {
  A.on = v;
  if (out) out.gain.value = v ? 0.7 : 0;
}
const CH = [
    [50, 'm'],
    [50, 'm'],
    [55, 'm'],
    [50, 'm'],
    [58, 'M'],
    [57, '7'],
    [50, 'm'],
    [57, '7']
  ],
  Q = { m: [0, 3, 7, 10, 14], M: [0, 4, 7, 11, 14], 7: [0, 4, 8, 10, 13] },
  SC = [62, 65, 67, 68, 69, 72, 74, 77],
  hz = m => 440 * 2 ** ((m - 69) / 12);
let next = 0,
  bt = 0,
  tp = null;
const TAN = [
  [60, 'M'],
  [65, 'M'],
  [67, '7'],
  [60, 'M']
];
function sched() {
  if (!C || C.state !== 'running') return;
  const st = A.st ?? 1;
  if (st === 0) {
    next = C.currentTime + 0.1;
    return;
  }
  if (st === 2) {
    const sp = 0.3;
    while (next < C.currentTime + 0.5) {
      const [r, q] = TAN[(bt >> 3) % 4],
        b = bt % 4,
        t = next,
        N = Q[q];
      if (b % 2 === 0) no(hz(r - (b ? 17 : 24)), t, 'triangle', 0.28, 0.5, 600, mus);
      else {
        for (const n of [0, 4, 7]) no(hz(r + n), t, 'square', 0.12, 0.045, 1800, mus);
        ns(t, 0.06, 0.06, 6000, 1, mus);
      }
      if (Math.random() < 0.72) no(hz(r + 12 + N[(Math.random() * 4) | 0]), t, 'square', 0.24, 0.05, 2600, mus, 0.015);
      next += sp;
      bt++;
    }
    return;
  }
  if (st >= 3) {
    while (next < C.currentTime + 0.5) {
      ns(next, 0.55, st === 4 ? 0.035 : 0.014, st === 4 ? 2400 : 1500, 0.6, mus);
      if (st === 3 && bt % 14 === 0) for (const [i, m] of [67, 72, 76].entries()) no(hz(m), next + i * 0.16, 'sine', 0.7, 0.06, 2500, mus);
      if (st === 4 && bt % 9 === 0) no(1250, next, 'square', 0.07, 0.03, 3000, mus);
      next += 0.5;
      bt++;
    }
    return;
  }
  const sp = A.tense ? 0.27 : 0.56;
  while (next < C.currentTime + 0.5) {
    const [r, q] = CH[(bt >> 2) % 8],
      b = bt % 4,
      t = next,
      N = Q[q];
    const bn = b === 0 ? r : b === 3 ? r + (Math.random() < 0.5 ? -1 : 2) : r + N[1 + ((Math.random() * 3) | 0)];
    no(hz(bn - 12), t, 'triangle', 0.7, 0.5, 500, mus);
    ns(t, 0.09, A.tense ? 0.08 : 0.035, 7000, 0.8, mus);
    if (b % 2) {
      ns(t, 0.28, 0.05, 3200, 0.5, mus);
      ns(t + sp * 0.66, 0.06, 0.03, 7500, 1, mus);
    }
    if (b === 0 || (b === 2 && Math.random() < 0.35))
      for (const n of N.slice(1)) no(hz(r + n + 12), t + Math.random() * 0.02, 'sine', 2.3, 0.05, 1600, mus, 0.02);
    if (Math.random() < (A.tense ? 0.2 : 0.32)) {
      const n = SC[(Math.random() * SC.length) | 0],
        s = no(hz(n), t + sp * (Math.random() < 0.5 ? 0 : 0.66), 'sawtooth', 0.5 + Math.random() * 1.1, 0.06, 1150, mus, 0.07);
      const v = C.createOscillator(),
        vg = C.createGain();
      v.frequency.value = 5.2;
      vg.gain.value = 5;
      v.connect(vg).connect(s.frequency);
      v.start(t);
      v.stop(t + 2);
    }
    next += sp;
    bt++;
  }
}
export const S = {
  /* trzask radiostacji: szum, stuk przycisku, krótki pisk */
  trzask() {
    if (!C) return;
    const t = C.currentTime;
    ns(t, 0.32, 0.2, 2100, 1.6);
    ns(t, 0.03, 0.4, 1200, 3);
    no(1050, t + 0.3, 'square', 0.07, 0.035, 2400);
  },
  woda() {
    if (C) ns(C.currentTime, 0.5, 0.16, 2600, 0.6);
  },
  dzyn(v = 1) {
    if (!C) return;
    const t = C.currentTime;
    for (let i = 0; i < 5; i++) {
      no(1900, t + i * 0.05, 'square', 0.06, 0.09 * v, 4200);
      no(2540, t + i * 0.05 + 0.02, 'triangle', 0.07, 0.11 * v, 6000);
    }
  },
  dech() {
    if (!C) return;
    const t = C.currentTime;
    ns(t, 1.1, 0.35, 900, 0.6);
    no(196, t, 'sawtooth', 0.9, 0.06, 900);
    no(247, t, 'sawtooth', 0.9, 0.05, 900);
  },
  pisk(v = 1, sn) {
    if (!C) return;
    const t = C.currentTime;
    if (sn) return ns(t, 0.12, 0.16 * v, 700, 0.8);
    ns(t, 0.13, 0.2 * v, 1500 + Math.random() * 500, 7);
    ns(t, 0.12, 0.1 * v, 3200, 1);
  },
  kraw(v = 1) {
    if (!C) return;
    const t = C.currentTime;
    ns(t, 0.1, 0.45 * v, 190, 0.9, out, 'lowpass');
    no(62, t, 'sine', 0.14, 0.3 * v, 400);
  },
  kanka(v = 1) {
    if (!C) return;
    const t = C.currentTime;
    for (const [f, g] of [
      [640, 0.16],
      [1130, 0.1],
      [1870, 0.07]
    ])
      no(f + Math.random() * 40, t, 'sine', 0.35, g * v, 5000);
    ns(t, 0.06, 0.2 * v, 2600, 2);
  },
  deska(v = 1) {
    if (!C) return;
    const t = C.currentTime;
    ns(t, 0.07, 0.4 * v, 520 + Math.random() * 200, 2.5);
    no(170, t, 'triangle', 0.06, 0.2 * v, 900);
  },
  iskra() {
    if (!C) return;
    const t = C.currentTime;
    for (let i = 0; i < 5; i++) ns(t + i * 0.05, 0.05, 0.32, 3800 + i * 500, 1.2);
    no(98, t, 'sawtooth', 0.3, 0.12, 900);
  },
  /* dwa rożki w tercji; każdy typ auta ma swój głos, v = głośność z odległości */
  klakson(typ = 'warszawa', v = 1, d = 0.38) {
    if (!C || v < 0.02) return;
    const T = C.currentTime;
    if (typ === 'rower') {
      for (let i = 0; i < 4; i++) no(i % 2 ? 2350 : 2100, T + i * 0.09, 'sine', 0.35, 0.12 * v, 6000);
      return;
    }
    if (typ === 'furmanka') {
      for (let i = 0; i < 9; i++) no(900 - i * 55 + (i % 2) * 90, T + i * 0.07, 'sawtooth', 0.11, 0.09 * v, 1700);
      ns(T + 0.7, 0.35, 0.25 * v, 700, 0.8);
      return;
    }
    const f =
        { autobus: 262, ciezarowka: 277, straz: 262, ciagnik: 233, motor: 494, syrena: 466, warszawa: 370, taxi: 415, nysa: 311, sanit: 349, mo: 392 }[typ] ||
        370,
      t = C.currentTime;
    for (const k of [1, 1.26]) {
      no(f * k, t, 'sawtooth', d, 0.13 * v, 1900, out, 0.015);
      no(f * k * 1.004, t, 'square', d, 0.06 * v, 1500, out, 0.015);
    }
  },
  hau() {
    if (C)
      for (const d of [0, 0.22]) {
        no(330, C.currentTime + d, 'sawtooth', 0.13, 0.14, 1100);
        ns(C.currentTime + d, 0.1, 0.22, 900, 1.2);
      }
  },
  step(q = 1) {
    if (C) ns(C.currentTime, 0.07, 0.16 * q, 420 + Math.random() * 200, 1.4);
  },
  hit() {
    if (C) {
      ns(C.currentTime, 0.14, 0.7, 300, 0.7, out, 'lowpass');
      no(90, C.currentTime, 'sine', 0.15, 0.5);
    }
  },
  click() {
    if (C) ns(C.currentTime, 0.03, 0.3, 2600, 3);
  },
  good() {
    if (C) {
      no(587, C.currentTime, 'sine', 0.5, 0.14);
      no(880, C.currentTime + 0.1, 'sine', 0.8, 0.14);
    }
  },
  bad() {
    if (C) no(110, C.currentTime, 'sawtooth', 0.5, 0.22, 500);
  },
  cash() {
    if (C) for (const [i, f] of [1500, 2100, 2600].entries()) no(f, C.currentTime + i * 0.05, 'square', 0.14, 0.05, 5000);
  },
  crash(v = 1) {
    if (C) {
      ns(C.currentTime, 0.4, 0.8 * v, 700, 0.5);
      ns(C.currentTime, 0.25, 0.5 * v, 3000, 1);
    }
  },
  shutter() {
    if (C) {
      ns(C.currentTime, 0.03, 0.5, 3500, 2);
      ns(C.currentTime + 0.07, 0.04, 0.4, 2400, 2);
    }
  },
  bell(v = 0.3) {
    if (C && v > 0.01)
      for (const [f, a] of [
        [196, 1],
        [235, 0.6],
        [392, 0.5],
        [523, 0.3],
        [784, 0.2]
      ])
        no(f, C.currentTime, 'sine', 4.5, a * v * 0.5, 4000);
  },
  whistle() {
    if (C) for (let i = 0; i < 3; i++) no(2300, C.currentTime + i * 0.18, 'square', 0.15, 0.05, 6000);
  },
  /* parowóz: sapnięcie, syk pary, stuk na złączu szyn, gwizd na trzy tony */
  sapniecie(k = 1, v = 5) {
    if (!C || k < 0.01) return;
    const t = C.currentTime,
      d = Math.min(0.34, 0.16 + 0.5 / (1 + v));
    ns(t, d, 0.5 * k, 420, 0.7, out, 'lowpass');
    ns(t, d * 0.8, 0.16 * k, 1300, 0.8);
  },
  syk(k = 1) {
    if (C && k > 0.01) ns(C.currentTime, 0.5, 0.07 * k, 5200, 0.6, out, 'highpass');
  },
  zlacze(k = 1, v = 5) {
    if (!C || k < 0.01) return;
    const t = C.currentTime,
      d = Math.min(0.5, 2.2 / v);
    for (const q of [0, d]) {
      ns(t + q, 0.07, 0.4 * k, 210, 1.4);
      ns(t + q, 0.03, 0.12 * k, 1700, 3);
    }
  },
  gwizd(k = 1, za = 0) {
    if (!C || k < 0.01) return;
    for (const [o, l] of [
      [0, 0.35],
      [0.5, 1.5]
    ]) {
      const t = C.currentTime + za + o;
      for (const [f, a] of [
        [523, 1],
        [659, 0.8],
        [784, 0.7]
      ]) {
        no(f, t, 'triangle', l + 0.25, 0.09 * a * k, 3000, out, 0.07);
        no(f * 2.01, t, 'sine', l + 0.2, 0.025 * a * k, 5000, out, 0.09);
      }
      ns(t, l + 0.2, 0.05 * k, 2600, 0.7);
    }
  },
  thud() {
    if (C) {
      no(55, C.currentTime, 'sine', 0.35, 0.8);
      ns(C.currentTime, 0.25, 0.4, 200, 0.6, out, 'lowpass');
    }
  },
  tick(v = 1) {
    if (C) ns(C.currentTime, 0.02, 0.5 * v, 1800, 6);
  },
  thunder() {
    if (C) ns(C.currentTime + 1, 3.5, 0.5, 120, 0.4, out, 'lowpass');
  }
};
/* ---------- głosy pojazdów ----------
   f: obroty jałowe i pełne [Hz], b: bieg ma tyle przełożeń, o: kształt fali, lp: tłumik, am: jak mocno słychać pojedyncze wybuchy, na: co który obrót,
   sz: stuk i syk mechaniki [głośność, Hz], v: prędkość pełnych obrotów, g: głośność, op: opony na bruku */
const SIL = {
  warszawa: { f: [34, 92], b: 3, o: 'sawtooth', lp: 260, am: 0.12, na: 0.5, sz: [0.012, 900], v: 30, g: 0.12, op: 0.05 },
  syrena: { f: [52, 158], b: 4, o: 'square', lp: 620, am: 0.42, na: 0.5, sz: [0.03, 2300], v: 27, g: 0.055, op: 0.045 },
  nysa: { f: [31, 84], b: 3, o: 'sawtooth', lp: 330, am: 0.2, na: 0.5, sz: [0.022, 1100], v: 25, g: 0.115, op: 0.06 },
  motor: { f: [22, 88], b: 4, o: 'square', lp: 950, am: 0.75, na: 0.5, sz: [0.035, 1600], v: 26, g: 0.06, op: 0.02 },
  ciezarowka: { f: [24, 60], b: 4, o: 'sawtooth', lp: 420, am: 0.5, na: 0.5, sz: [0.05, 1500], v: 18, g: 0.14, op: 0.08 },
  straz: { f: [27, 74], b: 4, o: 'sawtooth', lp: 480, am: 0.45, na: 0.5, sz: [0.05, 1700], v: 21, g: 0.14, op: 0.08 },
  autobus: { f: [21, 50], b: 3, o: 'triangle', lp: 380, am: 0.4, na: 0.5, sz: [0.045, 700], v: 16, g: 0.15, op: 0.09 },
  ciagnik: { f: [46, 62], b: 1, o: 'sawtooth', lp: 300, am: 1, na: 0.11, sz: [0.1, 420], v: 7.5, g: 0.22, op: 0.05 },
  rower: { op: 0.08, opf: 1500 },
  furmanka: { op: 0.16, opf: 260 }
};
SIL.taxi = SIL.mo = SIL.warszawa;
SIL.sanit = SIL.nysa;
function glos() {
  const o = C.createOscillator(),
    l = C.createBiquadFilter(),
    am = C.createGain(),
    g = C.createGain(),
    lfo = C.createOscillator(),
    lg = C.createGain(),
    szum = () => {
      const s = C.createBufferSource(),
        f = C.createBiquadFilter(),
        q = C.createGain();
      s.buffer = nb;
      s.loop = true;
      f.type = 'bandpass';
      f.Q.value = 0.7;
      q.gain.value = 0;
      s.connect(f).connect(q);
      s.start(0, Math.random());
      return [f, q];
    },
    [mf, mg] = szum(),
    [tf, tg] = szum();
  l.type = 'lowpass';
  g.gain.value = 0;
  lfo.type = 'sawtooth';
  lg.gain.value = 0;
  lfo.connect(lg).connect(am.gain);
  o.connect(l).connect(am);
  mg.connect(am);
  am.connect(g).connect(out);
  tg.connect(out);
  o.start();
  lfo.start();
  return { o, l, am, g, lfo, lg, mf, mg, tf, tg, ph: 0, ob: 0 };
}
/* p: { t: typ, v: prędkość, g: gaz, k: głośność z odległości, id: które auto } */
function graj(n, p, dt) {
  const t = C.currentTime,
    na = (q, v, c = 0.08) => q.setTargetAtTime(v, t, c);
  if (!p) {
    na(n.g.gain, 0, 0.1);
    na(n.tg.gain, 0, 0.1);
    n.id = null;
    return;
  }
  if (n.id !== p.id) {
    n.id = p.id;
    n.ob = 0;
  }
  const D = SIL[p.t] || SIL.warszawa,
    v = Math.abs(p.v),
    k = p.k;
  na(n.tg.gain, D.op * k * Math.min(1, v / 7), 0.12);
  n.tf.frequency.value = (D.opf || 420) * (1 + v * 0.02);
  if (D.f) {
    const u = Math.min(0.999, v / D.v) * D.b,
      c = v < 0.5 ? 0 : (u % 1) * (u < 1 ? 1 : 0.62) + (u < 1 ? 0 : 0.38),
      cel = c * (p.g ? 1 : 0.72) + (p.g && v < 1 ? 0.25 : 0);
    n.ob += (cel - n.ob) * Math.min(1, dt * 7);
    const f = D.f[0] + (D.f[1] - D.f[0]) * n.ob;
    if (n.o.type !== D.o) n.o.type = D.o;
    na(n.o.frequency, f, 0.05);
    na(n.lfo.frequency, f * D.na, 0.05);
    n.l.frequency.value = D.lp * (p.g ? 1.25 : 0.9);
    n.lg.gain.value = -D.am / 2;
    n.am.gain.value = 1 - D.am / 2;
    n.mf.frequency.value = D.sz[1];
    n.mg.gain.value = D.sz[0] / D.g;
    na(n.g.gain, D.g * k * (0.75 + n.ob * 0.3 + (p.g ? 0.15 : 0)), 0.1);
    return;
  }
  na(n.g.gain, 0, 0.1);
  if (v < 0.25) return;
  const p0 = n.ph;
  if (p.t === 'rower') {
    /* łańcuch przy pedałowaniu, wolnobieg, gdy się toczy, błotnik na kocich łbach */ n.ph += dt * (p.g ? (v * 1.7) / Math.PI : v * 2.6);
    if (Math.floor(n.ph) !== Math.floor(p0)) {
      if (p.g) {
        ns(t, 0.09, 0.05 * k, 3100, 5);
        if (Math.floor(n.ph) % 2) no(1480 + Math.random() * 60, t + 0.03, 'sine', 0.09, 0.016 * k, 4000);
      } else ns(t, 0.012, 0.13 * k, 4600, 5);
    }
    if (Math.random() < dt * v * 0.5) ns(t, 0.05, 0.09 * k, 1900 + Math.random() * 900, 6);
  } else {
    /* kopyta po dwa, koła w obręczach i skrzypiąca oś */ n.ph += ((dt * (2.2 + v * 1.9)) / Math.PI) * 2;
    if (Math.floor(n.ph) !== Math.floor(p0)) {
      const q = Math.floor(n.ph) % 2;
      for (const d of [0, 0.055]) {
        ns(t + d, 0.05, 0.5 * k * (q ? 1 : 0.8), q ? 1250 : 980, 5);
        no(q ? 330 : 270, t + d, 'sine', 0.05, 0.12 * k, 1200);
      }
    }
    if (Math.random() < dt * 0.5) no(420 + Math.random() * 160, t, 'sawtooth', 0.28, 0.02 * k, 1500, out, 0.1);
  }
}
export function loop(ja, inny, dt, siren, dry) {
  if (!C) return;
  const t = C.currentTime;
  graj(moj, ja, dt);
  graj(obcy, inny, dt);
  const wAucie = ja && !['rower', 'motor', 'furmanka', 'ciagnik'].includes(ja.t);
  sirG.gain.setTargetAtTime(siren * 0.13, t, 0.2);
  rainG.gain.setTargetAtTime(dry ? 0.015 : wAucie ? 0.1 : 0.07, t, 0.3);
}
export function beep(f) {
  if (C) no(f, C.currentTime, 'square', 0.12, 0.06, 3000);
}
