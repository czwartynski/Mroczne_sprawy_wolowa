// Dźwięk syntezowany w locie: deszcz, silnik, kroki, dzwony, syrena i noir-jazz.
let C, out, mus, rainG, eng, engG, sirG, nb; export const A = { on: true, tense: 0 };
const no = (n, t, o, d, v, f = 2000, dst = out, at = .01) => { const s = C.createOscillator(), g = C.createGain(), l = C.createBiquadFilter(); s.type = o; s.frequency.value = n; l.type = 'lowpass'; l.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(l).connect(g).connect(dst); s.start(t); s.stop(t + d + .05); return s; };
const ns = (t, d, v, f, q = 1, dst = out, ty = 'bandpass') => { const s = C.createBufferSource(), g = C.createGain(), l = C.createBiquadFilter(); s.buffer = nb; l.type = ty; l.frequency.value = f; l.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(l).connect(g).connect(dst); s.start(t, Math.random()); s.stop(t + d + .02); };
export function start() {
  if (C) { C.resume(); return; } try { C = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  nb = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  out = C.createGain(); out.gain.value = .7; const k = C.createDynamicsCompressor(); out.connect(k).connect(C.destination); mus = C.createGain(); mus.gain.value = .5; const dl = C.createDelay(1), fb = C.createGain(); dl.delayTime.value = .31; fb.gain.value = .32; mus.connect(out); mus.connect(dl); dl.connect(fb).connect(dl); fb.connect(out);
  const r = C.createBufferSource(), rf = C.createBiquadFilter(); r.buffer = nb; r.loop = true; rf.type = 'lowpass'; rf.frequency.value = 1500; rainG = C.createGain(); rainG.gain.value = .07; r.connect(rf).connect(rainG).connect(out); r.start();
  eng = C.createOscillator(); eng.type = 'sawtooth'; const e2 = C.createBiquadFilter(); e2.type = 'lowpass'; e2.frequency.value = 260; engG = C.createGain(); engG.gain.value = 0; eng.connect(e2).connect(engG).connect(out); eng.start();
  const s = C.createOscillator(), l = C.createOscillator(), lg = C.createGain(); s.type = 'sawtooth'; s.frequency.value = 508; l.type = 'square'; l.frequency.value = .62; lg.gain.value = 73; l.connect(lg).connect(s.frequency); /* dwa tony, 435 i 581 Hz, przez trąbkę */ const s2 = C.createOscillator(), s2g = C.createGain(), tr = C.createBiquadFilter(); s2.type = 'square'; s2.frequency.value = 511; lg.connect(s2.frequency); s2g.gain.value = .35; tr.type = 'bandpass'; tr.frequency.value = 1150; tr.Q.value = .8; s2.start(); sirG = C.createGain(); sirG.gain.value = 0; s.connect(tr); s2.connect(s2g).connect(tr); tr.connect(sirG).connect(out); s.start(); l.start(); next = C.currentTime + .2; setInterval(sched, 200);
}
/* dla lektora (glosy.js) */
export function wyjscie() { return C && { C, out }; }
export function przycisz(v) { if (C) mus.gain.setTargetAtTime(v ? .17 : .5, C.currentTime, v ? .08 : .5); }
export function mute(v) { A.on = v; if (out) out.gain.value = v ? .7 : 0; }
const CH = [[50, 'm'], [50, 'm'], [55, 'm'], [50, 'm'], [58, 'M'], [57, '7'], [50, 'm'], [57, '7']], Q = { m: [0, 3, 7, 10, 14], M: [0, 4, 7, 11, 14], '7': [0, 4, 8, 10, 13] }, SC = [62, 65, 67, 68, 69, 72, 74, 77], hz = m => 440 * 2 ** ((m - 69) / 12); let next = 0, bt = 0, tp = null;
const TAN = [[60, 'M'], [65, 'M'], [67, '7'], [60, 'M']];
function sched() {
  if (!C || C.state !== 'running') return; const st = A.st ?? 1; if (st === 0) { next = C.currentTime + .1; return; }
  if (st === 2) { const sp = .3; while (next < C.currentTime + .5) { const [r, q] = TAN[(bt >> 3) % 4], b = bt % 4, t = next, N = Q[q]; if (b % 2 === 0) no(hz(r - (b ? 17 : 24)), t, 'triangle', .28, .5, 600, mus); else { for (const n of [0, 4, 7]) no(hz(r + n), t, 'square', .12, .045, 1800, mus); ns(t, .06, .06, 6000, 1, mus); } if (Math.random() < .72) no(hz(r + 12 + N[Math.random() * 4 | 0]), t, 'square', .24, .05, 2600, mus, .015); next += sp; bt++; } return; }
  if (st >= 3) { while (next < C.currentTime + .5) { ns(next, .55, st === 4 ? .035 : .014, st === 4 ? 2400 : 1500, .6, mus); if (st === 3 && bt % 14 === 0) for (const [i, m] of [67, 72, 76].entries()) no(hz(m), next + i * .16, 'sine', .7, .06, 2500, mus); if (st === 4 && bt % 9 === 0) no(1250, next, 'square', .07, .03, 3000, mus); next += .5; bt++; } return; }
  const sp = A.tense ? .27 : .56;
  while (next < C.currentTime + .5) {
    const [r, q] = CH[(bt >> 2) % 8], b = bt % 4, t = next, N = Q[q];
    const bn = b === 0 ? r : b === 3 ? r + (Math.random() < .5 ? -1 : 2) : r + N[1 + (Math.random() * 3 | 0)]; no(hz(bn - 12), t, 'triangle', .7, .5, 500, mus);
    ns(t, .09, A.tense ? .08 : .035, 7000, .8, mus); if (b % 2) { ns(t, .28, .05, 3200, .5, mus); ns(t + sp * .66, .06, .03, 7500, 1, mus); }
    if (b === 0 || (b === 2 && Math.random() < .35)) for (const n of N.slice(1)) no(hz(r + n + 12), t + Math.random() * .02, 'sine', 2.3, .05, 1600, mus, .02);
    if (Math.random() < (A.tense ? .2 : .32)) { const n = SC[Math.random() * SC.length | 0], s = no(hz(n), t + sp * (Math.random() < .5 ? 0 : .66), 'sawtooth', .5 + Math.random() * 1.1, .06, 1150, mus, .07); const v = C.createOscillator(), vg = C.createGain(); v.frequency.value = 5.2; vg.gain.value = 5; v.connect(vg).connect(s.frequency); v.start(t); v.stop(t + 2); }
    next += sp; bt++;
  }
}
export const S = {
  /* trzask radiostacji: szum, stuk przycisku, krótki pisk */
  trzask() { if (!C) return; const t = C.currentTime; ns(t, .32, .2, 2100, 1.6); ns(t, .03, .4, 1200, 3); no(1050, t + .3, 'square', .07, .035, 2400); },
  woda() { if (C) ns(C.currentTime, .5, .16, 2600, .6); },
  dzyn(v = 1) { if (!C) return; const t = C.currentTime; for (let i = 0; i < 5; i++) { no(1900, t + i * .05, 'square', .06, .09 * v, 4200); no(2540, t + i * .05 + .02, 'triangle', .07, .11 * v, 6000); } },
  dech() { if (!C) return; const t = C.currentTime; ns(t, 1.1, .35, 900, .6); no(196, t, 'sawtooth', .9, .06, 900); no(247, t, 'sawtooth', .9, .05, 900); },
  kura() { if (!C) return; const t = C.currentTime; for (let i = 0; i < 4; i++) no(620 + i * 130, t + i * .11, 'sawtooth', .12, .14, 2600); ns(t, .3, .3, 5200, 2); },
  /* dwa rożki w tercji; każdy typ auta ma swój głos, v = głośność z odległości */
  klakson(typ = 'warszawa', v = 1, d = .38) { if (!C || v < .02) return; const T = C.currentTime; if (typ === 'rower') { for (let i = 0; i < 4; i++) no(i % 2 ? 2350 : 2100, T + i * .09, 'sine', .35, .12 * v, 6000); return; } if (typ === 'furmanka') { for (let i = 0; i < 9; i++) no(900 - i * 55 + (i % 2) * 90, T + i * .07, 'sawtooth', .11, .09 * v, 1700); ns(T + .7, .35, .25 * v, 700, .8); return; } const f = { autobus: 262, ciezarowka: 277, straz: 262, ciagnik: 233, motor: 494, syrena: 466, warszawa: 370, taxi: 415, nysa: 311, sanit: 349, mo: 392 }[typ] || 370, t = C.currentTime; for (const k of [1, 1.26]) { no(f * k, t, 'sawtooth', d, .13 * v, 1900, out, .015); no(f * k * 1.004, t, 'square', d, .06 * v, 1500, out, .015); } },
  hau() { if (C) for (const d of [0, .22]) { no(330, C.currentTime + d, 'sawtooth', .13, .14, 1100); ns(C.currentTime + d, .1, .22, 900, 1.2); } },
  step(q = 1) { if (C) ns(C.currentTime, .07, .16 * q, 420 + Math.random() * 200, 1.4); }, hit() { if (C) { ns(C.currentTime, .14, .7, 300, .7, out, 'lowpass'); no(90, C.currentTime, 'sine', .15, .5); } }, click() { if (C) ns(C.currentTime, .03, .3, 2600, 3); }, good() { if (C) { no(587, C.currentTime, 'sine', .5, .14); no(880, C.currentTime + .1, 'sine', .8, .14); } }, bad() { if (C) no(110, C.currentTime, 'sawtooth', .5, .22, 500); }, cash() { if (C) for (const [i, f] of [1500, 2100, 2600].entries()) no(f, C.currentTime + i * .05, 'square', .14, .05, 5000); },
  crash(v = 1) { if (C) { ns(C.currentTime, .4, .8 * v, 700, .5); ns(C.currentTime, .25, .5 * v, 3000, 1); } }, shutter() { if (C) { ns(C.currentTime, .03, .5, 3500, 2); ns(C.currentTime + .07, .04, .4, 2400, 2); } }, bell(v = .3) { if (C && v > .01) for (const [f, a] of [[196, 1], [235, .6], [392, .5], [523, .3], [784, .2]]) no(f, C.currentTime, 'sine', 4.5, a * v * .5, 4000); }, whistle() { if (C) for (let i = 0; i < 3; i++) no(2300, C.currentTime + i * .18, 'square', .15, .05, 6000); }, thud() { if (C) { no(55, C.currentTime, 'sine', .35, .8); ns(C.currentTime, .25, .4, 200, .6, out, 'lowpass'); } }, tick(v = 1) { if (C) ns(C.currentTime, .02, .5 * v, 1800, 6); }, thunder() { if (C) ns(C.currentTime + 1, 3.5, .5, 120, .4, out, 'lowpass'); },
};
export function loop(v, inCar, siren, dry) { if (!C) return; const t = C.currentTime; eng.frequency.setTargetAtTime(34 + Math.abs(v) * 5 % 62 + Math.abs(v), t, .08); engG.gain.setTargetAtTime(inCar ? .1 + Math.abs(v) * .004 : 0, t, .1); sirG.gain.setTargetAtTime(siren * .13, t, .2); rainG.gain.setTargetAtTime(dry ? .015 : inCar ? .1 : .07, t, .3); }
export function beep(f) { if (C) no(f, C.currentTime, 'square', .12, .06, 3000); }
