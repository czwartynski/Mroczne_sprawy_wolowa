// Nazwy ulic (aktualne, z czasów PRL albo przedwojenne): napisy wzdłuż ulic na mapach, nazwa ulicy pod nogami, opis zaznaczonego punktu.
import * as W from './world.js';
import { G } from './core.js';
const IM =
  /^(Generała|Marszałka|Księdza|Wincentego|Jana(?= Matejki)|Józefa|Kazimierza|Władysława|Fryderyka|Marii|Jerzego|Elizy|Adama|Juliusza|Tadeusza|Stanisława|Franciszka|Henryka|Mikołaja|Hugo|Emilii|Jarosława|Bolesława|Stefana|Jana III(?= Sobieskiego)) /;
export const skrot = n => {
  let p = '';
  n = n
    .replace(/^plac /, () => ((p = 'pl. '), ''))
    .replace(/^Aleja /, () => ((p = 'al. '), ''))
    .replace('Śródmiejskie ', '');
  while (IM.test(n)) n = n.replace(IM, '');
  return p + n;
};
const pelna = n => (/^(pl\.|al\.|Rondo|Rynek|Droga|Obejście)/.test(n) || NIEM.has(n) ? n : 'ul. ' + n);
/* tylko nazwy znalezione w źródłach (polska-org.pl, fotopolska.eu, Kurier Gmin, spis zabytków); ulica bez pewnej dawnej nazwy zostaje przy obecnej */
export const DAWNE = {
  prl: { 'Marszałka Józefa Piłsudskiego': 'Małgorzaty Fornalskiej', 'Piastów Śląskich': 'Hanki Sawickiej', Trzebnicka: 'Kosmonautów' },
  niem: {
    Rynek: 'Ring',
    'plac Jana III Sobieskiego': 'Gymnasialplatz',
    'Jana Pawła II': 'Wallstrasse',
    'Marszałka Józefa Piłsudskiego': 'Steinauer Strasse',
    'Wojska Polskiego': 'Leubuser Strasse',
    'Adama Mickiewicza': 'Bismarckstrasse',
    'Fryderyka Chopina': 'Neue Schulstrasse',
    Poznańska: 'Winziger Strasse',
    'Piastów Śląskich': 'Lange Strasse',
    Zwycięstwa: 'Siegesstrasse',
    Trzebnicka: 'Steindamm',
    Browarna: 'Braugasse',
    'Komuny Paryskiej': 'Feldstrasse',
    'Inwalidów Wojennych': 'Mühlenstrasse'
  }
};
const NIEM = new Set(Object.values(DAWNE.niem)),
  TRYBY = { '': 'aktualne', prl: 'z czasów PRL, gdzie są znane', niem: 'przedwojenne, niemieckie, gdzie są znane' };
let tryb = '',
  L = null;
try {
  tryb = localStorage.getItem('ulice') || '';
} catch {}
if (!TRYBY[tryb]) tryb = '';
export const nazwy = () => tryb;
export function ustawNazwy(t) {
  tryb = TRYBY[t] ? t : '';
  try {
    localStorage.setItem('ulice', tryb);
  } catch {}
  L = null;
  pam.clear();
}
export function setupUlice() {
  const u = G.ustawienia;
  G.ustawienia = (add, show) => {
    u?.(add, show);
    add(`Nazwy ulic: ${TRYBY[tryb]}. Zmień`, () => {
      const K = Object.keys(TRYBY);
      ustawNazwy(K[(K.indexOf(tryb) + 1) % K.length]);
      show(4);
    });
  };
}
const H = Math.hypot;
/* odcinki tej samej ulicy sklejone w jak najdłuższe ciągi */
function ciagi() {
  if (L) return L;
  const M = new Map();
  for (const r of W.roads)
    if (r.name) {
      const P = [];
      for (let i = 0; i < r.P.length; i += 2) P.push([r.P[i], r.P[i + 1]]);
      const n = skrot(DAWNE[tryb]?.[r.name] || r.name);
      M.has(n) ? M.get(n).push(P) : M.set(n, [P]);
    }
  const bl = (a, b) => H(a[0] - b[0], a[1] - b[1]) < 1;
  L = [];
  for (const [n, S] of M) {
    const S2 = S.map(P => P.slice());
    for (let z = 1; z;) {
      z = 0;
      out: for (let i = 0; i < S2.length; i++)
        for (let j = i + 1; j < S2.length; j++) {
          const a = S2[i],
            b = S2[j];
          let q;
          if (bl(a.at(-1), b[0])) q = [...a, ...b.slice(1)];
          else if (bl(a[0], b.at(-1))) q = [...b, ...a.slice(1)];
          else if (bl(a[0], b[0])) q = [...a.slice(1).reverse(), ...b];
          else if (bl(a.at(-1), b.at(-1))) q = [...a, ...b.slice(0, -1).reverse()];
          if (q) {
            S2[i] = q;
            S2.splice(j, 1);
            z = 1;
            break out;
          }
        }
    }
    for (const P of S2) {
      const D = [0];
      for (let i = 1; i < P.length; i++) D.push(D[i - 1] + H(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      L.push({ n, P, D, l: D.at(-1) });
    }
  }
  return L.sort((a, b) => b.l - a.l);
}
const pkt = (s, d) => {
  let i = 1;
  while (i < s.D.length - 1 && s.D[i] < d) i++;
  const t = (d - s.D[i - 1]) / (s.D[i] - s.D[i - 1] || 1),
    a = s.P[i - 1],
    b = s.P[i];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
};
/* układ napisów zależy tylko od powiększenia i wielkości liter; najdłuższe ulice mają pierwszeństwo */
const pam = new Map();
let mc = null;
function uklad(k, f) {
  const key = k.toFixed(3) + '|' + f.toFixed(1);
  if (pam.has(key)) return pam.get(key);
  mc ||= document.createElement('canvas').getContext('2d');
  mc.font = `bold ${f}px "Courier Prime",monospace`;
  const O = [],
    zaj = [],
    ost = new Map(),
    h = (f * 0.6) / k;
  for (const s of ciagi()) {
    const w = mc.measureText(s.n).width / k,
      co = Math.max(w * 2.4, 420 / k);
    if (s.l < w * 0.8) continue;
    const ile = Math.max(1, Math.floor(s.l / co)),
      kr = s.l / ile;
    for (let i = 0; i < ile; i++) {
      let b = null;
      for (let q = 0; q < 9; q++) {
        const o = ((q % 2 ? -1 : 1) * Math.ceil(q / 2) * kr) / 10,
          m = kr * (i + 0.5) + o,
          a = pkt(s, Math.max(0, m - w / 2)),
          c = pkt(s, Math.min(s.l, m + w / 2)),
          e = pkt(s, m),
          ch = H(c[0] - a[0], c[1] - a[1]);
        let kat = Math.atan2(c[1] - a[1], c[0] - a[0]);
        const X = (a[0] + c[0] + 2 * e[0]) / 4,
          Z = (a[1] + c[1] + 2 * e[1]) / 4,
          wyg = H(e[0] - (a[0] + c[0]) / 2, e[1] - (a[1] + c[1]) / 2);
        if (ch < Math.min(w, s.l) * 0.93 || wyg > h * 1.4) continue;
        if (kat > Math.PI / 2) kat -= Math.PI;
        if (kat <= -Math.PI / 2) kat += Math.PI;
        const K = [];
        for (let u = -w / 2; u <= w / 2 + h; u += h) K.push([X + Math.cos(kat) * Math.min(u, w / 2), Z + Math.sin(kat) * Math.min(u, w / 2)]);
        if (
          K.some(p => zaj.some(z => Math.abs(z[0] - p[0]) < h * 1.9 && Math.abs(z[1] - p[1]) < h * 1.9)) ||
          (ost.get(s.n) || []).some(z => H(z[0] - X, z[1] - Z) < 260 / k)
        )
          continue;
        b = { n: s.n, x: X, z: Z, kat, K, r: w / 2 };
        break;
      }
      if (b) {
        O.push(b);
        zaj.push(...b.K);
        ost.set(s.n, [...(ost.get(s.n) || []), [b.x, b.z]]);
      }
    }
  }
  if (pam.size > 12) pam.clear();
  pam.set(key, O);
  return O;
}
/* x: płótno ustawione we współrzędnych mapy; widok w×h px ze środkiem cx, cz */
export function rysujNazwy(x, k, f, cx, cz, w, h) {
  x.save();
  x.font = `bold ${f}px "Courier Prime",monospace`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = 'round';
  x.lineWidth = f * 0.3;
  x.strokeStyle = '#121211';
  x.fillStyle = '#f3ead2';
  for (const b of uklad(k, f)) {
    if (Math.abs(b.x - cx) > w / 2 / k + b.r || Math.abs(b.z - cz) > h / 2 / k + b.r) continue;
    x.save();
    x.translate(b.x - W.X0, b.z - W.Z0);
    x.rotate(b.kat);
    x.scale(1 / k, 1 / k);
    x.strokeText(b.n, 0, 1);
    x.fillText(b.n, 0, 1);
    x.restore();
  }
  x.restore();
}
/* najbliższa nazwana ulica w promieniu R metrów */
export function ulicaPrzy(px, pz, R = 22) {
  let b = '',
    d = R;
  for (const s of ciagi())
    for (let i = 1; i < s.P.length; i++) {
      const [ax, az] = s.P[i - 1],
        [cx, cz] = s.P[i];
      if (Math.min(ax, cx) - R > px || Math.max(ax, cx) + R < px || Math.min(az, cz) - R > pz || Math.max(az, cz) + R < pz) continue;
      const ux = cx - ax,
        uz = cz - az,
        t = Math.max(0, Math.min(1, ((px - ax) * ux + (pz - az) * uz) / (ux * ux + uz * uz || 1))),
        e = H(ax + ux * t - px, az + uz * t - pz);
      if (e < d) {
        d = e;
        b = s.n;
      }
    }
  return b && pelna(b);
}
