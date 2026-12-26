// Dziennik spraw (B): wątek główny, bieżące zlecenie, prośby spod okien i znajomi, którzy czekają. Dotknięcie pozycji prowadzi na miejsce.
import * as C from './core.js';
import { modal, ui, toast } from './ui.js';
import { podpowiedz } from './podpowiedzi.js';
import { podsumowanie } from './pamiec.js';
import { doWatku, doZlecenia, ustaw } from './cel.js';
const { G, dist } = C,
  odl = t => {
    if (!t || t.x === undefined || G.p.indoor || t.x > 1340) return '';
    const m = dist(G.p, t);
    return m > 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(10, Math.round(m / 10) * 10) + ' m';
  };
/* wszystko, co jest zaczęte: [grupa, tytuł, opis, odległość, co po dotknięciu, styl] */
export function sprawy() {
  const L = [],
    f = G.story,
    g = G.glowny?.();
  if (f || g)
    L.push({
      gr: 'Główny wątek',
      t: f?.title || 'Fabuła',
      o: f?.obj || 'Czeka następny krok',
      d: odl(g),
      fn: g ? doWatku : null,
      k: 'gl',
      hint: () => podpowiedz(f?.obj, g, 1)
    });
  const j = G.job;
  if (j)
    L.push({
      gr: 'Teraz',
      t: j.title || 'Zlecenie',
      o: j.obj || 'W toku',
      d: odl(j.mk?.[0]),
      fn: j.mk?.[0] ? () => doZlecenia() : null,
      k: 'zl',
      job: j,
      hint: () => podpowiedz(j.obj, j.mk?.[0])
    });
  for (const q of G.prosby?.() || []) {
    const [a, ...b] = q.obj.split(': ');
    L.push({
      gr: 'Prośby spod okien',
      t: a,
      o: b.join(': '),
      d: odl(q.mk?.[0]),
      fn: () => {
        q.wybierz();
        if (q.mk?.[0]) G.job ? ustaw({ x: q.mk[0].x, z: q.mk[0].z, n: a }) : doZlecenia();
        else toast('Tu trzeba się rozejrzeć samemu');
      },
      k: 'zl',
      hint: () => podpowiedz(q.obj, q.mk?.[0])
    });
  }
  for (const z of G.znajomi?.() || [])
    L.push({
      gr: 'Pamiętają cię',
      t: z.n,
      o: `${z.t}. ${z.zle ? 'Ma pretensje' : 'Ma następną sprawę'}, ${z.kiedy}`,
      d: odl(z),
      fn: () => ustaw({ x: z.x, z: z.z, n: z.n }),
      hint: () => [
        z.zle ? 'Pamięta, co zrobiłeś. Lepiej przyjść samemu, niż dać się znaleźć.' : 'Dobre słowo wraca. Zajrzyj tam jeszcze raz.',
        `Idź do: ${z.n} i zagadaj, gdy ${/czeka/.test(z.kiedy) ? 'chcesz, bo czeka teraz' : 'przyjdzie pora: ' + z.kiedy}. ${z.zle ? 'Zapłać, przeproś albo wzrusz ramionami. Przeprosiny są tańsze, ale nie zawsze działają.' : 'Będzie druga sprawa i druga zapłata.'}`
      ],
      k: z.zle ? 'zle' : 'dob'
    });
  const pm = podsumowanie();
  if (pm) L.push(pm);
  return L;
}
export function dziennik() {
  if (ui.open || !G.on) return;
  const o = modal('<button class="x">Zamknij</button><h2>Sprawy</h2><div class="dz"></div>', 'dzs'),
    v = o.s.querySelector('.dz');
  const el = (t, c, x, p) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (x) e.textContent = x;
    p.append(e);
    return e;
  };
  const rys = () => {
    v.innerHTML = '';
    const L = sprawy();
    let gr = '';
    for (const q of L) {
      if (q.gr !== gr) el('h3', '', (gr = q.gr), v);
      const b = el('button', 'op ' + q.k, '', v),
        h = el('span', 'dzg', '', b);
      el('b', '', q.t, h);
      if (q.d) el('i', '', q.d, h);
      el('small', '', q.o, b);
      b.disabled = !q.fn;
      b.onclick = () => {
        o.close();
        q.fn();
      };
      if (q.hint) {
        const x = el('button', 'op dzp hin', 'Podpowiedź', v),
          p = el('p', 'dzh', '', v);
        p.hidden = true;
        x.onclick = () => {
          const H = q.hint();
          if (p.hidden) {
            p.hidden = false;
            p.textContent = H[0];
            x.textContent = 'Powiedz wprost';
          } else {
            p.textContent = H[1];
            x.remove();
          }
        };
      }
      if (q.job) {
        const x = el('button', 'op dzp', 'Porzuć zlecenie', v);
        x.onclick = () => {
          if (x.dataset.p) {
            o.close();
            q.job.fail('Zlecenie porzucone');
          } else {
            x.dataset.p = 1;
            x.textContent = 'Na pewno porzucić? Dotknij jeszcze raz';
          }
        };
      }
    }
    if (L.length < 2) el('p', '', 'Poza tym spokój. Ludzie z wykrzyknikiem na mapie mają sprawy, sąsiadki w oknach też.', v);
    return L;
  };
  rys();
}

/* ten sam cel od pięciu minut i ani kroku bliżej: jedno przypomnienie na cel */
let cel = '',
  od = 0,
  bl = 1e9,
  bylo = 0;
const poprz = G.each;
G.each = dt => {
  poprz?.(dt);
  const f = G.job || G.story,
    o = (f?.obj || '').replace(/[\d%]+/g, ''),
    m = f?.mk?.[0];
  if (o !== cel) {
    cel = o;
    od = G.time;
    bl = 1e9;
    bylo = 0;
  }
  if (!o || bylo || G.bot) return;
  const d = m ? dist(G.p, m) : 0;
  if (d < bl - 25) {
    bl = d;
    od = G.time;
  }
  if (G.time - od > 300 && !ui.open) {
    bylo = 1;
    toast(`Nie wiesz, co dalej? ${C.dotyk ? 'Menu, potem „Sprawy”' : 'Klawisz B, „Sprawy”'}: tam jest podpowiedź`, 7000);
  }
};
