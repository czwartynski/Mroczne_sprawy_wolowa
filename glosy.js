// Lektor: nagrania z glosy/pN.js (tworzy narzedzia/glosy.py), zapas: polski speechSynthesis, inaczej cisza.
import { S as SPIS, OB, GP } from './glosy/spis.js';
import { wyjscie, przycisz } from './audio.js';

export const L = { on: true, glosnosc: 1 };
try {
  Object.assign(L, JSON.parse(localStorage.getItem('lektor')));
} catch {}
export function ustawLektora(o) {
  Object.assign(L, o);
  try {
    localStorage.setItem('lektor', JSON.stringify(L));
  } catch {}
  if (!L.on) cisza();
  if (szyna) szyna.gain.value = 1.35 * L.glosnosc;
}
export const STAN = {}; // ostatnia kwestia, do testów

const norm = t => String(t).normalize('NFC').replace(/\s+/g, ' ').trim();
export function skrot(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}
/* jedna osoba = jeden głos, w fabule i w zwykłej rozmowie. Obsadzeni mają głos z listy OB; pozostali stałą barwę wyliczoną z imienia, a bezimienni (przechodzień, milicjant) z twarzy */
const OSOBY = new Map(),
  OGOLNE = /^(Przecho|Sąsiad|Lokator|Klient|Kibic|Kolejkowicz|Demonstrant|Pasażer|Szabrownik|Ranny|Muzykant|Naganiacz)/;
export function poznaj(kto, o) {
  if (kto && o) OSOBY.set(kto, { w: !!o.woman, f: o.face ?? o.fid ?? 0 });
}
export function glosOsoby(kto, kobieta) {
  const q = OSOBY.get(kto),
    w = kobieta ?? q?.w ?? false;
  if (OB[kto]) return { g: OB[kto], wys: GP[OB[kto]][1] };
  const g = w ? 'kobieta' : 'mezczyzna';
  if (kto === 'Dymek') return { g, wys: GP[g][1] };
  const n = parseInt(skrot(kto + (OGOLNE.test(kto) ? q?.f || 0 : '')), 16) % 9;
  return { g, wys: GP[g][1] * (0.92 + n * 0.02) };
}
/* nagranie tej osoby, a gdy jest tylko w głosie podstawowym tego samego lektora: przestrojone na nią. Obcy lektor to ostateczność */
export function znajdz(kto, tekst, kobieta) {
  const t = norm(tekst),
    { g, wys } = glosOsoby(kto, kobieta),
    m = GP[g][0],
    V = Object.keys(GP),
    plec = v => (GP[v][0] === 'gosia') === (m === 'gosia');
  for (const v of [g, ...V.filter(v => v !== g && GP[v][0] === m), ...V.filter(v => GP[v][0] !== m && plec(v)), ...V.filter(v => !plec(v))]) {
    const h = skrot(v + '|' + t);
    if (SPIS[h]) return { h, glos: g, zrodlo: v, tempo: GP[v][0] === m ? wys / GP[v][1] : 1, obcy: GP[v][0] !== m, paczka: SPIS[h] };
  }
  return null;
}

/* korekcja: hp/lp – pasmo, dol – ciepło (dB), f/db – charakter, echo – pogłos */
const E = { hp: 75, lp: 9500, dol: 0, f: 2800, db: 1, echo: 0.1 };
const EQ = {
  wrona: { dol: 3, f: 3200, db: 2, echo: 0.08 },
  narrator: { dol: 5, lp: 7500, echo: 0.18 },
  benek: { dol: 3, f: 900, db: 2 },
  lampa: { hp: 130, f: 1700, db: 3 },
  lewar: { dol: 6, lp: 6500 },
  stach: { dol: 2, echo: 0.22 },
  teofil: { hp: 150, f: 2300, db: 3 },
  kapitan: { dol: 3, f: 2000, db: 2, echo: 0.16 },
  sedzia: { dol: 4, lp: 6000, echo: 0.2 },
  milicjant: { f: 1500, db: 3 },
  boss: { dol: 5, echo: 0.15 },
  halina: { dol: 2, f: 3500, db: 2, echo: 0.2 },
  matka: { dol: 3, lp: 6500 },
  radio: { hp: 400, lp: 3000, f: 1400, db: 6, echo: 0.02 }
};
let K,
  szyna,
  mokre,
  zrodlo,
  nr = 0,
  koniec = null;
const paczki = {},
  bufory = new Map();
function tor() {
  const w = wyjscie();
  if (!w) return null;
  if (K === w.C) return K;
  K = w.C;
  szyna = K.createGain();
  szyna.gain.value = 1.35 * L.glosnosc;
  szyna.connect(w.out);
  const imp = K.createBuffer(2, (K.sampleRate * 0.9) | 0, K.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = imp.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2;
  }
  mokre = K.createConvolver();
  mokre.buffer = imp;
  mokre.connect(szyna);
  return K;
}
function lancuch(src, e) {
  const f = (type, hz, db = 0) => {
    const n = K.createBiquadFilter();
    n.type = type;
    n.frequency.value = hz;
    n.gain.value = db;
    n.Q.value = 0.8;
    return n;
  };
  const L2 = [f('highpass', e.hp), f('lowshelf', 220, e.dol), f('peaking', e.f, e.db), f('lowpass', e.lp)];
  let x = src;
  for (const n of L2) x = x.connect(n);
  const s = K.createGain();
  s.gain.value = e.echo;
  x.connect(szyna);
  x.connect(s).connect(mokre);
}
async function bufor(z) {
  if (bufory.has(z.h)) return bufory.get(z.h);
  const p = await (paczki[z.paczka] ||= import(`./glosy/p${z.paczka}.js`)
    .then(m => m.default)
    .catch(e => {
      delete paczki[z.paczka];
      throw e;
    }));
  const s = atob(p[z.h]),
    a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  const b = await K.decodeAudioData(a.buffer);
  bufory.set(z.h, b);
  if (bufory.size > 24) bufory.delete(bufory.keys().next().value);
  return b;
}

export function cisza() {
  nr++;
  if (zrodlo) {
    try {
      zrodlo.stop();
    } catch {}
    zrodlo = null;
  }
  try {
    speechSynthesis.cancel();
  } catch {}
  przycisz(false);
  koniec?.();
  koniec = null;
}

/* mow(kto, tekst, {kobieta, radio}) -> obietnica spełniana po wybrzmieniu lub przerwaniu; nigdy nie rzuca */
export async function mow(kto, tekst, o = {}) {
  cisza();
  const moj = nr,
    wynik = (zr, czas = 0) => Object.assign(STAN, { kto, tekst, zrodlo: zr, czas });
  if (!L.on || !L.glosnosc) return wynik('wyłączony');
  const czekaj = () =>
      new Promise(r => {
        koniec = r;
      }),
    skoncz = () => {
      if (moj !== nr) return;
      zrodlo = null;
      przycisz(false);
      koniec?.();
      koniec = null;
    };
  try {
    const z = znajdz(kto, tekst, o.kobieta);
    if (z && tor()) {
      const b = await bufor(z);
      if (moj !== nr) return STAN;
      const radio = o.radio || /radi|telefon/i.test(kto),
        src = K.createBufferSource();
      src.buffer = b;
      src.playbackRate.value = z.tempo;
      if (kto === 'Dymek') z.glos = z.zrodlo;
      lancuch(src, { ...E, ...EQ[radio ? 'radio' : z.glos] });
      zrodlo = src;
      wynik('nagranie', b.duration / z.tempo);
      STAN.glos = z.glos;
      przycisz(true);
      const c = czekaj();
      src.onended = skoncz;
      src.start(K.currentTime + 0.05);
      await c;
      return STAN;
    }
  } catch (e) {
    console.warn('lektor:', e.message);
  }
  try {
    const v = speechSynthesis.getVoices().find(v => /^pl/i.test(v.lang)),
      w = wyjscie();
    if (moj === nr && v && (!w || w.out.gain.value > 0)) {
      const u = new SpeechSynthesisUtterance(tekst);
      u.voice = v;
      u.lang = v.lang;
      u.volume = Math.min(1, L.glosnosc);
      wynik('synteza');
      przycisz(true);
      const c = czekaj();
      u.onend = u.onerror = skoncz;
      speechSynthesis.speak(u);
      await c;
      return STAN;
    }
  } catch {}
  return moj === nr ? wynik('cisza') : STAN;
}
