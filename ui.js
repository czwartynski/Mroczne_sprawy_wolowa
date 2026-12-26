// Interfejs: dialogi, okna, komiks, ekwipunek, minigry.
import { S, beep } from './audio.js';
import { mow, cisza, poznaj } from './glosy.js';
export const $ = s => document.querySelector(s);
export const el = (h, p) => {
  const d = document.createElement('div');
  d.innerHTML = h;
  const e = d.firstElementChild;
  p && p.append(e);
  return e;
};
export const ui = { open: 0, cancel: null, portrait: null };
export function toast(t, ms = 3600) {
  const d = document.createElement('div');
  d.textContent = t;
  $('#toast').append(d);
  setTimeout(() => d.remove(), ms);
  while ($('#toast').children.length > 4) $('#toast').firstChild.remove();
}
let dq = 0;
/* wypowiedź z wyborem; zwraca indeks */
export function ask(who, text, opts = ['Dalej'], npc) {
  /* dwa dialogi naraz: drugi czeka, aż pierwszy się zamknie */
  if ($('#dlg').classList.contains('on'))
    return new Promise(r => {
      const i = setInterval(() => {
        if (!$('#dlg').classList.contains('on')) {
          clearInterval(i);
          r();
        }
      }, 60);
    }).then(() => ask(who, text, opts, npc));
  ui.kto = who;
  return new Promise((res, rej) => {
    const d = $('#dlg'),
      b = d.querySelector('.b'),
      id = ++dq;
    b.innerHTML = '';
    const h = document.createElement('h3'),
      p = document.createElement('p');
    h.textContent = who;
    p.textContent = text;
    b.append(h, p);
    d.classList.add('on');
    ui.open++;
    ui.portrait?.(npc, d.querySelector('canvas'));
    poznaj(who, npc?.o);
    mow(who, text, { kobieta: npc?.o ? !!npc.o.woman : undefined });
    const done = v => {
      if (dq !== id && !d.classList.contains('on')) return;
      removeEventListener('keydown', kd, true);
      d.classList.remove('on');
      ui.open--;
      ui.cancel = null;
      cisza();
      S.click();
      v < 0 ? rej('fail') : res(v);
    };
    ui.cancel = () => done(-1);
    const O = opts.map(o => (typeof o === 'string' ? { t: o } : o));
    O.forEach((o, i) => {
      const q = document.createElement('button');
      q.className = 'op';
      q.disabled = !!o.off;
      q.textContent = (O.length > 1 ? i + 1 + '. ' : '') + o.t;
      if (o.s) {
        const m = document.createElement('small');
        m.textContent = '  ' + o.s;
        q.append(m);
      }
      q.onclick = () => done(i);
      b.append(q);
    });
    const PR = [...b.querySelectorAll('.op')];
    let sel = O.findIndex(o => !o.off);
    const zazn = (i, prz) => {
      sel = i;
      PR.forEach((q, j) => q.classList.toggle('sel', j === i));
      if (prz) PR[i]?.scrollIntoView({ block: 'nearest' });
    };
    PR.forEach((q, i) =>
      q.addEventListener('pointermove', () => {
        if (sel !== i) zazn(i);
      })
    );
    if (matchMedia('(pointer:fine)').matches) zazn(sel);
    const t0 = performance.now(),
      kd = e => {
        const w = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1 }[e.code];
        if (w) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (O.some(o => !o.off)) {
            let i = sel;
            do i = (i + w + O.length) % O.length;
            while (O[i].off);
            zazn(i, 1);
            PR[i].focus({ preventScroll: true });
          }
          return;
        }
        if (performance.now() - t0 < 200) return;
        if (O.length > 1 && ['Enter', 'NumpadEnter', 'KeyE'].includes(e.code) && !e.repeat && O[sel] && !O[sel].off && performance.now() - t0 > 350) {
          e.preventDefault();
          e.stopImmediatePropagation();
          return done(sel);
        }
        const n = +e.key;
        if (n && O[n - 1] && !O[n - 1].off) {
          e.stopImmediatePropagation();
          done(n - 1);
        } else if (O.length === 1 && ['KeyE', 'Space', 'Enter'].includes(e.code)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          done(0);
        }
      };
    addEventListener('keydown', kd, true);
    if (matchMedia('(pointer:fine)').matches) b.querySelector('.op:not(:disabled)')?.focus();
  });
}
export async function say(who, lines, npc) {
  for (const l of [].concat(lines)) await ask(who, l, ['Dalej'], npc);
}
export function modal(html, cls = '') {
  const m = el(`<div class="modal"><div class="sheet ${cls}">${html}</div></div>`, $('#ui'));
  ui.open++;
  const o = {
    m,
    s: m.firstElementChild,
    close() {
      if (o.dead) return;
      o.dead = 1;
      m.remove();
      ui.open--;
      removeEventListener('keydown', kd, true);
      o.onclose?.();
    }
  };
  const kd = e => {
    if (e.code === 'Escape' && o.esc !== 0) {
      e.stopImmediatePropagation();
      o.close();
    }
    const w = { ArrowDown: 1, ArrowUp: -1 }[e.code],
      L = w && m === [...document.querySelectorAll('.modal')].at(-1) ? [...o.s.querySelectorAll('.op:not(:disabled)')] : [];
    if (L.length > 1 && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) {
      e.preventDefault();
      const i = L.indexOf(document.activeElement);
      L[i < 0 ? (w > 0 ? 0 : L.length - 1) : (i + w + L.length) % L.length].focus();
    }
  };
  addEventListener('keydown', kd, true);
  m.querySelectorAll('.x').forEach(b => (b.onclick = () => o.close()));
  return o;
}
/* strona komiksu: [{cv, cap, say, span}] */
const UKL = { 1: [6], 2: [6, 6], 3: [6, 3, 3], 4: [4, 2, 2, 4] };
/* telefon w pionie: kadry jeden pod drugim, najwyżej kwadratowe */
const wysKadru = n => Math.min(innerWidth - 28, (innerHeight - 28 - 12 * (n - 1)) / n);
/* proporcje kadru i-tego z n na tym ekranie */
export const comicKadr = (n, i) => {
  const waski = innerWidth <= 700,
    k = waski ? 6 : UKL[n][i],
    rz = waski ? n : Math.round(UKL[n].reduce((a, b) => a + b, 0) / 6);
  return Math.min(3.6, Math.max(0.6, (((innerWidth - 28) * k) / 6 - 10) / ((waski ? wysKadru(n) : (innerHeight - 28 - 12 * (rz - 1)) / rz) - 8)));
};
function dymek(f, k, cv) {
  const W = f.clientWidth,
    H = f.clientHeight,
    m = Math.max(W / cv.width, H / cv.height),
    gx = W / 2 + (cv._gl[0] - 0.5) * cv.width * m,
    gy = H / 2 + (cv._gl[1] - 0.5) * cv.height * m,
    c = f.querySelector('figcaption'),
    gora = c && c.offsetTop < H / 2 ? c.offsetTop + c.offsetHeight + 8 : 10;
  let w = k.offsetWidth,
    h = k.offsetHeight,
    mx = '',
    x = Math.min(W - w - 12, Math.max(12, gx - w * 0.35)),
    y = gy - H * 0.13 - h - 14,
    bok = 0;
  if (y < gora) {
    bok = gx > W / 2 ? -1 : 1;
    k.style.maxWidth = Math.max(110, (bok < 0 ? gx : W - gx) - H * 0.16 - 14) + 'px';
    w = k.offsetWidth;
    h = k.offsetHeight;
    mx = k.style.maxWidth;
    x = Math.min(W - w - 12, Math.max(12, bok < 0 ? gx - w - H * 0.16 : gx + H * 0.16));
    y = Math.min(H - h - 12, Math.max(gora, gy - h * 0.7));
  }
  k.style.cssText = `left:${x}px;top:${y}px;right:auto;${mx && `max-width:${mx};`}--o:${Math.min(w - 26, Math.max(14, gx - x))}px`;
  k.classList.add(bok ? (bok < 0 ? 'zp' : 'zl') : 'zd');
}
export function comicPage(P) {
  return new Promise(res => {
    const c = $('#comic');
    c.innerHTML = '';
    ui.open++;
    const sp = UKL[P.length];
    P.forEach((p, i) => {
      const f = document.createElement('figure');
      f.style.gridColumn = 'span ' + sp[i];
      f.style.animationDelay = i * 0.55 + 's';
      f.append(p.cv);
      if (p.cv._gl) p.cv.style.transformOrigin = `${p.cv._gl[0] * 100}% ${p.cv._gl[1] * 100}%`;
      if (p.cap) {
        const k = document.createElement('figcaption');
        k.textContent = p.cap;
        f.append(k);
      }
      if (p.say) {
        const k = document.createElement('div');
        k.className = 'say';
        k.textContent = p.say;
        f.append(k);
      }
      c.append(f);
    });
    const b = document.createElement('button');
    b.className = 'nx';
    b.textContent = 'Dalej';
    c.append(b);
    c.style.gridAutoRows = innerWidth <= 700 ? wysKadru(P.length) + 'px' : '';
    c.style.alignContent = innerWidth <= 700 ? 'center' : '';
    c.classList.add('on');
    c.querySelectorAll('.say').forEach(k => {
      const f = k.parentNode,
        cv = f.querySelector('canvas');
      if (cv._gl) dymek(f, k, cv);
    });
    const t0 = performance.now();
    const go = e => {
      if (performance.now() - t0 < 500 || (e.type === 'keydown' && !['Space', 'Enter', 'KeyE'].includes(e.code))) return;
      e.stopImmediatePropagation();
      c.classList.remove('on');
      c.onclick = null;
      removeEventListener('keydown', go, true);
      ui.open--;
      shut = 1;
      cisza();
      S.click();
      res();
    };
    c.onclick = go;
    addEventListener('keydown', go, true);
    let shut = 0;
    (async () => {
      for (const p of P)
        for (const [kto, t] of [
          ['Narrator', p.cap],
          ['Dymek', p.say]
        ])
          if (t && !shut) await mow(kto, t);
    })();
  });
}
/* ---- minigry: zwracają true/false ---- */
export function mini(title, help, body, setup) {
  if (window.__win) return ((window.__minis ||= []).push(title), Promise.resolve(true));
  return new Promise(res => {
    const o = modal(`<button class="x">Przerwij</button><h2>${title}</h2><p>${help}</p>${body}`, 'mini');
    let r = false,
      raf,
      over = 0;
    o.onclose = () => {
      over = 1;
      cancelAnimationFrame(raf);
      removeEventListener('keydown', kd, true);
      res(r);
    };
    const end = v => {
      if (over) return;
      over = 1;
      r = v;
      v ? S.good() : S.bad();
      setTimeout(() => o.close(), 500);
    };
    let act = () => {};
    const kd = e => {
      if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) act();
      }
    };
    addEventListener('keydown', kd, true);
    let last = performance.now();
    setup(
      o.s,
      end,
      f => (act = f),
      f => {
        const L = t => {
          if (over) return;
          const dt = Math.min(0.05, (t - last) / 1000);
          last = t;
          f(Math.max(0, dt));
          raf = requestAnimationFrame(L);
        };
        raf = requestAnimationFrame(L);
      }
    );
  });
}
export const GO = '<button class="go">Teraz (spacja)</button>',
  CV = (w, h) => `<canvas width="${w}" height="${h}"></canvas>`;
export const picklock = (skill = 1, pins = 4) =>
  mini('Zamek', 'Zatrzymaj sprężynę, gdy zapadka jest w jasnym polu. Trzy pomyłki i drut pęka.', CV(560, 170) + GO, (s, end, act, loop) => {
    const x = s.querySelector('canvas').getContext('2d');
    let i = 0,
      t = 0,
      miss = 0;
    const w = 0.13 + skill * 0.035,
      C = Array.from({ length: pins }, () => 0.2 + Math.random() * 0.6),
      F = () => {
        const p = 0.5 + 0.5 * Math.sin(t * (2.1 + i * 0.45));
        if (Math.abs(p - C[i]) < w / 2) {
          S.tick();
          if (++i === pins) end(true);
        } else {
          S.bad();
          if (++miss > 2) end(false);
        }
      };
    act(F);
    s.querySelector('.go').onclick = F;
    loop(dt => {
      t += dt;
      x.fillStyle = '#17140f';
      x.fillRect(0, 0, 560, 170);
      for (let k = 0; k < pins; k++) {
        const X = 40 + (k * 480) / pins,
          W = 440 / pins - 14;
        x.fillStyle = '#3a352b';
        x.fillRect(X, 20, W, 130);
        x.fillStyle = k < i ? '#5d8a4a' : '#d9cfb6';
        x.fillRect(X, 20 + 130 * (C[k] - w / 2), W, 130 * w);
        const p = k < i ? C[k] : k === i ? 0.5 + 0.5 * Math.sin(t * (2.1 + i * 0.45)) : 0.95;
        x.fillStyle = '#c8281e';
        x.fillRect(X - 4, 18 + 130 * p, W + 8, 5);
      }
    });
  });
export const lightsOut = (title = 'Skrzynka alarmu') =>
  mini(
    title,
    'Każdy bezpiecznik przełącza też sąsiadów. Zgaś wszystkie lampki.',
    '<div class="lamps" style="grid-template-columns:repeat(3,74px)"></div><p class="t"></p>',
    (s, end, act, loop) => {
      const g = s.querySelector('.lamps'),
        v = Array(9).fill(0),
        tg = i => {
          for (const [a, b] of [
            [0, 0],
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ]) {
            const r = ((i / 3) | 0) + a,
              c = (i % 3) + b;
            if (r >= 0 && c >= 0 && r < 3 && c < 3) v[r * 3 + c] ^= 1;
          }
        };
      const sc = new Set();
      while (sc.size < 3) sc.add((Math.random() * 9) | 0);
      sc.forEach(tg);
      let T = 75;
      const B = v.map((_, i) => {
          const b = document.createElement('button');
          b.ariaLabel = 'Bezpiecznik ' + (i + 1);
          b.onclick = () => {
            tg(i);
            S.tick();
            draw();
            if (!v.some(Boolean)) end(true);
          };
          g.append(b);
          return b;
        }),
        draw = () => B.forEach((b, i) => b.classList.toggle('on', !!v[i]));
      draw();
      const p = s.querySelector('.t');
      loop(dt => {
        T -= dt;
        p.textContent = 'Patrol wraca za ' + Math.max(0, T | 0) + ' s';
        if (T < 0) end(false);
      });
    }
  );
export const safe = (code, skill = 1, hint = '') =>
  mini(
    'Zamek szyfrowy',
    'Ustaw trzy liczby po kolei. ' + hint,
    `${CV(360, 300)}<div><button class="op" style="display:inline-block;width:auto" data-d="-10">−10</button> <button class="op" style="display:inline-block;width:auto" data-d="-1">−1</button> <button class="op" style="display:inline-block;width:auto" data-d="1">+1</button> <button class="op" style="display:inline-block;width:auto" data-d="10">+10</button></div><button class="go">Zapadka (spacja)</button>`,
    (s, end, act, loop) => {
      const x = s.querySelector('canvas').getContext('2d');
      let v = 0,
        sh = 0,
        i = 0,
        T = 90 + skill * 20,
        miss = 0;
      s.querySelectorAll('[data-d]').forEach(
        b =>
          (b.onclick = () => {
            v = (v + +b.dataset.d + 100) % 100;
            S.tick(Math.abs(v - code[i]) < 3 ? 2.5 : 0.6);
          })
      );
      const F = () => {
        if (v === code[i]) {
          S.thud();
          if (++i === 3) end(true);
        } else {
          S.bad();
          if (++miss > 3 + skill) end(false);
        }
      };
      act(F);
      s.querySelector('.go').onclick = F;
      loop(dt => {
        T -= dt;
        if (T < 0) end(false);
        let d = v - sh;
        if (d > 50) d -= 100;
        if (d < -50) d += 100;
        sh = (sh + d * Math.min(1, dt * 12) + 100) % 100;
        x.fillStyle = '#17140f';
        x.fillRect(0, 0, 360, 300);
        x.save();
        x.translate(180, 150);
        x.rotate((-sh / 100) * 6.2832);
        x.fillStyle = '#4a463e';
        x.beginPath();
        x.arc(0, 0, 125, 0, 7);
        x.fill();
        x.fillStyle = '#d9cfb6';
        x.font = '18px monospace';
        x.textAlign = 'center';
        for (let k = 0; k < 100; k++) {
          x.save();
          x.rotate((k / 100) * 6.2832);
          x.fillRect(-1, -122, 2, k % 10 ? 8 : 16);
          if (k % 10 === 0) x.fillText(k, 0, -88);
          x.restore();
        }
        x.fillStyle = '#17140f';
        x.beginPath();
        x.arc(0, 0, 42, 0, 7);
        x.fill();
        x.restore();
        x.fillStyle = '#c8281e';
        x.beginPath();
        x.moveTo(180, 32);
        x.lineTo(170, 8);
        x.lineTo(190, 8);
        x.fill();
        x.fillStyle = '#ece4d2';
        x.font = '20px monospace';
        x.textAlign = 'left';
        x.fillText('Zapadki ' + i + '/3', 8, 290);
        x.textAlign = 'right';
        x.fillText((T | 0) + ' s', 352, 290);
      });
    }
  );
export const pump = (skill = 1) =>
  mini(
    'Lewar pod stropem',
    'Pompuj, gdy wskazówka jest w jasnym polu. Za mocno: huk na całą ulicę. Pęknie za piątym razem.',
    CV(520, 200) + '<button class="go">Pompuj (spacja)</button>',
    (s, end, act, loop) => {
      const x = s.querySelector('canvas').getContext('2d');
      let p = 0.1,
        n = 0,
        noise = 0,
        t = 0,
        z = 0.55;
      const F = () => {
        p += 0.17 + Math.random() * 0.05;
        S.tick();
      };
      act(F);
      s.querySelector('.go').onclick = F;
      const w = 0.16 + skill * 0.03;
      let hold = 0;
      loop(dt => {
        t += dt;
        p = Math.max(0, p - dt * (0.24 + n * 0.035));
        z = 0.55 + Math.sin(t * 0.6) * 0.14;
        const ok = Math.abs(p - z) < w / 2;
        if (ok) {
          hold += dt;
          if (hold > 0.85) {
            hold = 0;
            n++;
            S.thud();
            if (n > 4) end(true);
          }
        } else hold = Math.max(0, hold - dt);
        if (p > z + w / 2 + 0.08) noise += dt * 0.42;
        if (noise > 1) end(false);
        x.fillStyle = '#17140f';
        x.fillRect(0, 0, 520, 200);
        x.fillStyle = '#3a352b';
        x.fillRect(30, 30, 460, 44);
        x.fillStyle = '#d9cfb6';
        x.fillRect(30 + 460 * (z - w / 2), 30, 460 * w, 44);
        x.fillStyle = '#c8281e';
        x.fillRect(26 + 460 * Math.min(1, p), 20, 8, 64);
        x.fillStyle = '#ece4d2';
        x.font = '18px monospace';
        x.fillText('Pęknięcia: ' + n + '/5', 30, 118);
        x.fillText('Hałas', 30, 160);
        x.fillStyle = '#3a352b';
        x.fillRect(110, 146, 380, 16);
        x.fillStyle = '#c8281e';
        x.fillRect(110, 146, 380 * noise, 16);
      });
    }
  );
export const radio = () =>
  mini(
    'Podsłuch radia MO',
    'Kręć gałką, aż z szumu wyłoni się głos. Potem zatrzymaj.',
    CV(520, 170) +
      '<input type="range" min="0" max="1000" value="80" id="tune" aria-label="Częstotliwość" style="width:100%"><button class="go">Zablokuj (spacja)</button>',
    (s, end, act, loop) => {
      const x = s.querySelector('canvas').getContext('2d'),
        r = s.querySelector('input'),
        T = 250 + Math.random() * 650;
      let t = 0,
        k = 0;
      const F = () => (Math.abs(r.value - T) < 22 ? end(true) : (S.bad(), ++k > 3 && end(false)));
      act(F);
      s.querySelector('.go').onclick = F;
      r.oninput = () => beep(300 + 900 * Math.max(0, 1 - Math.abs(r.value - T) / 160));
      loop(dt => {
        t += dt;
        const q = Math.max(0, 1 - Math.abs(r.value - T) / 160);
        x.fillStyle = '#17140f';
        x.fillRect(0, 0, 520, 170);
        x.strokeStyle = q > 0.86 ? '#8fd06a' : '#e9b44c';
        x.lineWidth = 2;
        x.beginPath();
        for (let i = 0; i < 520; i += 2)
          x.lineTo(i, 85 + Math.sin(i * 0.05 + t * 6) * 55 * q * Math.sin(i * 0.012 + t) + (Math.random() - 0.5) * 110 * (1 - q));
        x.stroke();
      });
    }
  );
export const switchboard = (n = 4) =>
  mini(
    'Centrala telefoniczna',
    'Zapamiętaj kolejność mrugających linii i powtórz ją, żeby rozłączyć alarm w banku.',
    '<div class="lamps" style="grid-template-columns:repeat(3,74px)"></div><p class="t"></p>',
    (s, end, act, loop) => {
      const g = s.querySelector('.lamps'),
        Q = Array.from({ length: n }, () => (Math.random() * 6) | 0),
        p = s.querySelector('.t');
      let i = 0,
        live = 0,
        t = -0.6,
        sh = -1;
      const B = [...Array(6)].map((_, k) => {
        const b = document.createElement('button');
        b.textContent = k + 1;
        b.style.color = '#fff';
        b.onclick = () => {
          if (!live) return;
          beep(330 + k * 70);
          if (k !== Q[i]) return end(false);
          if (++i === n) end(true);
        };
        g.append(b);
        return b;
      });
      loop(dt => {
        if (live) return;
        t += dt;
        const k = Math.floor(t / 0.7);
        if (k !== sh && k >= 0) {
          sh = k;
          if (Q[k] !== undefined) beep(330 + Q[k] * 70);
        }
        B.forEach((b, j) => b.classList.toggle('on', k >= 0 && Q[k] === j && t % 0.7 < 0.5));
        if (k >= n) {
          live = 1;
          p.textContent = 'Teraz Ty';
        } else p.textContent = 'Patrz…';
      });
    }
  );
/* trzy karty: zwraca true gdy trafione; cheat = karta podmieniona */
export const monte = (speed = 1, cheat = false) =>
  mini('Trzy karty', 'Pilnuj czerwonej damy. Gdy karty staną, wskaż ją.', CV(560, 240), (s, end, act, loop) => {
    const c = s.querySelector('canvas'),
      x = c.getContext('2d'),
      P = [0, 1, 2];
    let q = 1,
      t = 0,
      ph = 0,
      a = 0,
      b = 1,
      k = 0,
      N = 6 + speed * 2,
      pick = -1;
    const X = i => 100 + i * 180;
    const D = (px, py, face) => {
      x.fillStyle = face ? '#efe6cf' : '#7a1c16';
      x.fillRect(px - 50, py - 72, 100, 144);
      x.strokeStyle = '#0b0b0c';
      x.lineWidth = 3;
      x.strokeRect(px - 44, py - 66, 88, 132);
      if (face) {
        x.fillStyle = face === 2 ? '#c8281e' : '#111';
        x.font = '60px serif';
        x.textAlign = 'center';
        x.fillText(face === 2 ? '♥' : '♠', px, py + 20);
      }
    };
    c.onclick = e => {
      if (ph !== 2 || pick >= 0) return;
      const r = c.getBoundingClientRect();
      pick = Math.max(0, Math.min(2, Math.floor(((e.clientX - r.left) / r.width) * 3)));
      if (cheat && P[q] === pick) q = (q + 1) % 3;
      t = 0;
      setTimeout(() => end(P[q] === pick), 700);
    };
    loop(dt => {
      t += dt;
      x.fillStyle = '#26351f';
      x.fillRect(0, 0, 560, 240);
      const pos = P.map(v => [X(v), 120]);
      if (ph === 0 && t > 1.6) {
        ph = 1;
        t = 0;
      }
      if (ph === 1) {
        const d = 0.42 / speed,
          f = Math.min(1, t / d);
        const pa = P[a],
          pb = P[b],
          e = f * f * (3 - 2 * f);
        pos[a] = [X(pa) + (X(pb) - X(pa)) * e, 120 - Math.sin(e * 3.14) * 42];
        pos[b] = [X(pb) + (X(pa) - X(pb)) * e, 120 + Math.sin(e * 3.14) * 42];
        if (f >= 1) {
          [P[a], P[b]] = [P[b], P[a]];
          t = 0;
          S.tick(0.4);
          if (++k > N) ph = 2;
          else {
            a = (Math.random() * 3) | 0;
            b = (a + 1 + ((Math.random() * 2) | 0)) % 3;
          }
        }
        if (ph === 2) for (let i = 0; i < 3; i++) pos[i] = [X(P[i]), 120];
      }
      for (let i = 0; i < 3; i++) D(...pos[i], ph === 0 || pick >= 0 ? (i === q ? 2 : 1) : 0);
    });
  });
export const darkroom = () =>
  mini(
    'Ciemnia',
    'Wyjmij odbitkę z wywoływacza, kiedy obraz będzie wyraźny, ale jeszcze nie czarny.',
    CV(420, 260) + '<button class="go">Wyjmij (spacja)</button>',
    (s, end, act, loop) => {
      const x = s.querySelector('canvas').getContext('2d');
      let t = 0;
      const F = () => end(t > 3.2 && t < 4.7);
      act(F);
      s.querySelector('.go').onclick = F;
      loop(dt => {
        t += dt;
        const k = Math.min(1, t / 6.5);
        x.fillStyle = '#5a0f0a';
        x.fillRect(0, 0, 420, 260);
        x.fillStyle = `rgb(${240 - k * 200},${230 - k * 200},${210 - k * 195})`;
        x.fillRect(70, 30, 280, 200);
        x.fillStyle = `rgba(10,8,6,${Math.min(1, k * 1.6)})`;
        x.fillRect(110, 90, 90, 140);
        x.fillRect(220, 60, 100, 170);
        x.fillStyle = `rgba(240,225,190,${Math.max(0, 1 - Math.abs(k - 0.6) * 4)})`;
        for (let i = 0; i < 6; i++) x.fillRect(125 + (i % 2) * 34, 105 + ((i / 2) | 0) * 34, 18, 20);
        if (t > 6.5) end(false);
      });
    }
  );
export const dig = (skill = 1, stage = 1) =>
  mini(
    'Podkop, etap ' + stage,
    'Kop tylko wtedy, gdy strażnik nad głową jest daleko. Kroki słychać: czerwony pasek oznacza, że stoi nad tobą.',
    CV(520, 200) + '<button class="go">Kop (spacja)</button>',
    (s, end, act, loop) => {
      const x = s.querySelector('canvas').getContext('2d');
      let p = 0,
        a = 0,
        t = Math.random() * 6;
      const near = () => 0.5 + 0.5 * Math.sin(t * 0.9 + Math.sin(t * 0.37) * 2);
      const F = () => {
        const n = near();
        p += 0.045 + skill * 0.007;
        S.step(1.5);
        if (n > 0.62) {
          a += (n - 0.5) * 0.75;
          S.bad();
        }
        if (p >= 1) end(true);
        if (a >= 1) end(false);
      };
      act(F);
      s.querySelector('.go').onclick = F;
      loop(dt => {
        t += dt;
        a = Math.max(0, a - dt * 0.03);
        const n = near();
        x.fillStyle = '#17140f';
        x.fillRect(0, 0, 520, 200);
        x.fillStyle = '#6b6a66';
        x.fillRect(0, 34, 520, 10);
        x.fillStyle = n > 0.62 ? '#c8281e' : '#d9cfb6';
        x.fillRect(260 + (1 - n) * 240 * Math.sign(Math.cos(t * 0.45)), 6, 14, 28);
        x.fillStyle = '#3b2c1c';
        x.fillRect(0, 44, 520, 96);
        x.fillStyle = '#0b0b0c';
        x.fillRect(0, 76, 520 * p, 36);
        x.fillStyle = '#ece4d2';
        x.font = '16px monospace';
        x.fillText('Podejrzenia', 10, 182);
        x.fillStyle = '#3a352b';
        x.fillRect(130, 168, 370, 16);
        x.fillStyle = '#c8281e';
        x.fillRect(130, 168, 370 * Math.min(1, a), 16);
      });
    }
  );
/* rytm: zwraca trafność 0..1 */
export const rhythm = (name, bpm = 110, len = 24) => {
  let hit = 0,
    tot = 0;
  return mini(name, 'Graj klawiszami A S D (albo dotknij toru), gdy nuta dojdzie do linii.', CV(420, 380), (s, end, act, loop) => {
    const c = s.querySelector('canvas'),
      x = c.getContext('2d'),
      b = 60 / bpm,
      SC = [
        [0, 3, 7],
        [5, 8, 12],
        [7, 10, 14],
        [3, 7, 10]
      ],
      N = [];
    for (let i = 0; i < len; i++) if (Math.random() < 0.84) N.push({ t: 1.8 + i * b, k: (Math.random() * 3) | 0, m: SC[(i >> 2) % 4] });
    tot = N.length;
    let t = 0,
      fl = [0, 0, 0];
    const press = k => {
      const n = N.find(n => !n.d && n.k === k && Math.abs(n.t - t) < 0.15);
      fl[k] = 0.15;
      if (n) {
        n.d = 1;
        hit++;
        beep(220 * 2 ** (n.m[k] / 12));
      } else S.tick(0.5);
    };
    const kd = e => {
      const k = ['KeyA', 'KeyS', 'KeyD'].indexOf(e.code);
      if (k >= 0 && !e.repeat) {
        e.stopImmediatePropagation();
        press(k);
      }
    };
    addEventListener('keydown', kd, true);
    c.onpointerdown = e => {
      const r = c.getBoundingClientRect();
      press(Math.min(2, (((e.clientX - r.left) / r.width) * 3) | 0));
    };
    loop(dt => {
      t += dt;
      x.fillStyle = '#17140f';
      x.fillRect(0, 0, 420, 380);
      for (let k = 0; k < 3; k++) {
        fl[k] -= dt;
        x.fillStyle = fl[k] > 0 ? '#5a2a20' : '#26221a';
        x.fillRect(12 + k * 135, 0, 126, 380);
        x.fillStyle = '#ece4d2';
        x.font = '20px monospace';
        x.fillText('ASD'[k], 68 + k * 135, 366);
      }
      x.fillRect(0, 320, 420, 4);
      for (const n of N)
        if (!n.d) {
          const y = 320 - (n.t - t) * 210;
          if (y > -20 && y < 390) {
            x.fillStyle = '#c8281e';
            x.fillRect(20 + n.k * 135, y - 9, 110, 18);
          }
        }
      if (t > N.at(-1).t + 0.7) {
        removeEventListener('keydown', kd, true);
        end(hit / tot > 0.55);
      }
    });
  }).then(ok => ({ ok, q: hit / Math.max(1, tot) }));
};
