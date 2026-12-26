// Minigry życia codziennego i targowiska: kieszeń, takt (ćwieki, dzwon), szew, rozlew, kubki, poker, pojedynek.
import { mini, modal, toast, GO, CV } from './ui.js';
import { S } from './audio.js';
const cx = s => s.querySelector('canvas').getContext('2d'),
  R = Math.random,
  tlo = (x, w, h) => {
    x.fillStyle = '#17140f';
    x.fillRect(0, 0, w, h);
  },
  pis = (x, t, a, b, c = '#d9cfb6', f = 20) => {
    x.fillStyle = c;
    x.font = `bold ${f}px "Courier Prime",monospace`;
    x.textAlign = 'center';
    x.fillText(t, a, b);
  };
/* przytrzymanie: przycisk .go albo spacja */
function trzym(s, act) {
  let h = 0;
  const b = s.querySelector('.go'),
    up = () => {
      h = 0;
      b.isConnected || (removeEventListener('keyup', up), removeEventListener('pointerup', up));
    };
  act(() => {
    h = 1;
  });
  b.onpointerdown = e => {
    e.preventDefault();
    h = 1;
  };
  addEventListener('keyup', up);
  addEventListener('pointerup', up);
  return () => h;
}

/* kieszonkowiec: przytrzymaj, gdy ofiara nie patrzy. Ćwiczenie: manekin z dzwonkami */
export const kieszen = (um = 0, T = 11, cel = 'portfel', tyt = 'Cudza kieszeń') =>
  mini(
    tyt,
    `Przytrzymaj, żeby sięgać po ${cel}. Puść, zanim ofiara się obejrzy.`,
    CV(560, 200) + '<button class="go">Sięgaj (spacja)</button>',
    (s, end, act, loop) => {
      const x = cx(s),
        h = trzym(s, act);
      let p = 0,
        t = 0,
        n = 1.2 + R(),
        st = 0,
        l = T,
        w = 0;
      loop(dt => {
        l -= dt;
        t += dt;
        if (st === 0 && t > n) {
          st = 1;
          t = 0;
          S.tick();
        } else if (st === 1 && t > 0.42 + um * 0.06) {
          st = 2;
          t = 0;
        } else if (st === 2 && t > 0.8) {
          st = 0;
          t = 0;
          n = 0.8 + R() * 1.7;
        }
        if (h()) {
          p += dt * (0.24 + um * 0.025);
          if (st === 2 && (w += dt) > 0.12) end(false);
        } else {
          p = Math.max(0, p - dt * 0.05);
          w = 0;
        }
        if (p >= 1) end(true);
        if (l < 0) end(false);
        tlo(x, 560, 200);
        x.fillStyle = '#4a4038';
        x.beginPath();
        x.ellipse(440, 175, 95, 120, 0, 0, 7);
        x.fill();
        x.fillStyle = '#2b241f';
        x.fillRect(395, 130, 62, 46);
        x.fillStyle = '#a5742e';
        x.fillRect(405, 118, 40, 24);
        x.fillStyle = '#a9806a';
        x.beginPath();
        x.arc(440, 45, 30, 0, 7);
        x.fill();
        x.fillStyle = '#26211c';
        x.fillRect(402, 12, 76, 14);
        x.fillRect(416, -6, 48, 22);
        if (st) {
          x.fillStyle = st === 2 ? '#c8281e' : '#e9b44c';
          pis(x, st === 2 ? 'PATRZY!' : '…hm?', 300, 48, x.fillStyle, 24);
          x.beginPath();
          x.arc(424, 44, st === 2 ? 5 : 3, 0, 7);
          x.fill();
        }
        const X = 60 + p * 335;
        x.strokeStyle = '#1f1d22';
        x.lineWidth = 26;
        x.beginPath();
        x.moveTo(-10, 190);
        x.lineTo(X - 20, 140);
        x.stroke();
        x.fillStyle = '#a9806a';
        x.beginPath();
        x.ellipse(X, 134, 20, 11, -0.2, 0, 7);
        x.fill();
        x.fillStyle = '#3a352b';
        x.fillRect(20, 14, 180, 10);
        x.fillStyle = '#c8281e';
        x.fillRect(20, 14, 180 * Math.max(0, l / T), 10);
      });
    }
  );
/* n trafień w pole; zwraca wynik 0..1 przez out */
export const takt = (tyt, help, n = 8, tol = 0.12, tempo = 1.6, rys = 'gwozdz') => {
  let traf = 0;
  return mini(tyt, help, CV(560, 180) + GO, (s, end, act, loop) => {
    const x = cx(s);
    let i = 0,
      t = 0,
      f = 0,
      c = 0.5;
    const L = [],
      F = () => {
        if (i >= n) return;
        const p = 0.5 + 0.5 * Math.sin(t),
          ok = Math.abs(p - c) < tol / 2 + 0.02;
        L.push(ok);
        ok ? (traf++, S.thud()) : S.bad();
        f = ok ? 0.25 : -0.25;
        i++;
        c = 0.2 + R() * 0.6;
        if (i === n) end(traf >= Math.ceil(n * 0.6));
      };
    act(F);
    s.querySelector('.go').onclick = F;
    loop(dt => {
      t += dt * tempo * (1 + i * 0.05);
      f *= 1 - dt * 5;
      tlo(x, 560, 180);
      x.fillStyle = '#3a352b';
      x.fillRect(30, 120, 500, 26);
      x.fillStyle = '#d9cfb6';
      x.fillRect(30 + 500 * (c - tol / 2), 120, 500 * tol, 26);
      x.fillStyle = '#c8281e';
      x.fillRect(27 + 500 * (0.5 + 0.5 * Math.sin(t)), 112, 6, 42);
      for (let k = 0; k < n; k++) {
        const X = 280 + (k - n / 2 + 0.5) * 46,
          o = L[k];
        if (rys === 'dzwon') {
          x.fillStyle = o === undefined ? '#4a4030' : o ? '#c79a3c' : '#5a2a24';
          x.beginPath();
          x.moveTo(X - 14, 74);
          x.quadraticCurveTo(X - 10, 30, X, 28);
          x.quadraticCurveTo(X + 10, 30, X + 14, 74);
          x.fill();
        } else {
          x.fillStyle = o === undefined ? '#8a8a88' : o ? '#c9c4b4' : '#8a3a2a';
          const h = o === undefined ? 34 : 8;
          x.fillRect(X - 2, 74 - h, 4, h);
          x.fillRect(X - 7, 74 - h, 14, 4);
        }
      }
      x.fillStyle = '#5a3a24';
      x.fillRect(40, 74, 480, 14);
      if (Math.abs(f) > 0.03) pis(x, f > 0 ? 'Dobrze!' : 'Pudło', 280, 20, f > 0 ? '#8fd06a' : '#ff5a4a', 18);
    });
  }).then(r => ({ ok: r, q: window.__win ? 1 : traf / n }));
};
/* szycie: prowadź igłę po linii kredy (mysz, palec, strzałki) */
export const szew = (um = 0) =>
  mini('Maszyna do szycia', 'Prowadź igłę po linii kredy. Mysz, palec albo strzałki góra i dół.', CV(560, 220), (s, end, act, loop) => {
    const c = s.querySelector('canvas'),
      x = c.getContext('2d'),
      a = R() * 6,
      Y = X => 110 + 46 * Math.sin(X / 62 + a) + 22 * Math.sin(X / 27 + a * 2),
      P = [];
    let X = 20,
      y = Y(20),
      er = 0,
      m = null,
      k = 0;
    c.style.touchAction = 'none';
    c.onpointermove = e => {
      m = (e.offsetY * 220) / c.clientHeight;
    };
    const kd = e => {
        if (!c.isConnected) return removeEventListener('keydown', kd, true);
        if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
          k = e.code === 'ArrowUp' ? -1 : 1;
          m = null;
          e.preventDefault();
        }
      },
      ku = () => {
        k = 0;
        if (!c.isConnected) removeEventListener('keyup', ku);
      };
    addEventListener('keydown', kd, true);
    addEventListener('keyup', ku);
    loop(dt => {
      X += dt * 62;
      if (m !== null) y += Math.max(-150 * dt, Math.min(150 * dt, m - y));
      y += k * 130 * dt;
      er += Math.max(0, Math.abs(y - Y(X)) - 6 - um * 1.5) * dt;
      P.push([X, y]);
      tlo(x, 560, 220);
      x.fillStyle = '#4a4a58';
      x.fillRect(0, 8, 560, 204);
      x.setLineDash([8, 7]);
      x.strokeStyle = '#e8e0cc';
      x.lineWidth = 2;
      x.beginPath();
      for (let i = 0; i < 560; i += 6) x.lineTo(i, Y(i));
      x.stroke();
      x.setLineDash([5, 4]);
      x.strokeStyle = '#c8281e';
      x.lineWidth = 3;
      x.beginPath();
      P.forEach(q => x.lineTo(...q));
      x.stroke();
      x.setLineDash([]);
      x.fillStyle = '#ddd';
      x.fillRect(X - 1.5, y - 44, 3, 44);
      x.fillStyle = '#3a352b';
      x.fillRect(20, 200, 140, 7);
      x.fillStyle = er > 40 ? '#c8281e' : '#8fd06a';
      x.fillRect(20, 200, Math.max(0, 140 * (1 - er / 60)), 7);
      if (er > 60) end(false);
      if (X > 545) end(true);
    });
  });
/* rozlew: przytrzymaj do kreski */
export const nalej = (n = 4, um = 0) =>
  mini(
    'Rozlewnia',
    'Przytrzymaj, żeby lać. Puść na kresce, piana jeszcze podejdzie.',
    CV(420, 260) + '<button class="go">Lej (spacja)</button>',
    (s, end, act, loop) => {
      const x = cx(s),
        h = trzym(s, act);
      let i = 0,
        v = 0,
        p = 0,
        b = 0,
        c = 0.78,
        lal = 0,
        t = 0;
      loop(dt => {
        if (h()) {
          v += dt * (0.42 + i * 0.06);
          p += dt * 0.12;
          lal = 1;
        } else if (lal) {
          t += dt;
          p = Math.max(0, p - dt * 0.06);
          if (t > 0.55) {
            Math.abs(v + p - c) < 0.055 + um * 0.008 ? (S.good(), i++) : (S.bad(), b++);
            v = p = t = lal = 0;
            c = 0.6 + R() * 0.28;
            if (i >= n) end(true);
            if (b > 2) end(false);
          }
        }
        if (v + p > 1.05) {
          S.bad();
          b++;
          v = p = lal = t = 0;
          if (b > 2) end(false);
        }
        tlo(x, 420, 260);
        x.fillStyle = '#5a5a60';
        x.fillRect(190, 0, 40, 34);
        if (h()) {
          x.fillStyle = '#c98a2a';
          x.fillRect(205, 34, 10, 200 - v * 180);
        }
        const H = 190;
        x.fillStyle = '#b87318';
        x.fillRect(150, 240 - v * H, 120, v * H);
        x.fillStyle = '#f0e6cc';
        x.fillRect(150, 240 - (v + p) * H, 120, p * H);
        x.strokeStyle = '#8fb0a0';
        x.lineWidth = 5;
        x.strokeRect(150, 50, 120, 190);
        x.strokeStyle = '#c8281e';
        x.lineWidth = 3;
        x.beginPath();
        x.moveTo(135, 240 - c * H);
        x.lineTo(285, 240 - c * H);
        x.stroke();
        pis(x, `${i}/${n}`, 60, 130);
        pis(x, '✕'.repeat(b), 350, 130, '#c8281e');
      });
    }
  );
/* trzy kubki; um pozwala zauważyć kulkę w rękawie */
export const kubki = (sp = 1, szw = false) => {
  let r = 0;
  return mini('Trzy kubki', 'Patrz, pod który kubek wpada kulka. Gdy staną, wskaż go.', CV(560, 220), (s, end, act, loop) => {
    const c = s.querySelector('canvas'),
      x = c.getContext('2d'),
      P = [0, 1, 2];
    let b = (R() * 3) | 0,
      t = 0,
      n = 0,
      A = null,
      ph = 0;
    const N = (6 + sp * 2) | 0,
      X = i => 120 + i * 160;
    c.onclick = e => {
      if (ph !== 2) return;
      const k = Math.round(((e.offsetX * 560) / c.clientWidth - 120) / 160),
        id = P.findIndex(v => v === k);
      ph = 3;
      t = 0;
      r = id === b && !szw ? 1 : 0;
      A = id;
      setTimeout(() => end(!!r), 900);
    };
    loop(dt => {
      t += dt;
      if (ph === 0 && t > 1.3) {
        ph = 1;
        t = 9;
      }
      let q = null;
      if (ph === 1) {
        const D = 0.55 / (1 + sp * 0.22);
        if (!A || t > D) {
          if (A) [P[A[0]], P[A[1]]] = [P[A[1]], P[A[0]]];
          if (n++ >= N) {
            ph = 2;
            A = null;
          } else {
            const i = (R() * 3) | 0;
            A = [i, (i + 1 + ((R() * 2) | 0)) % 3];
            t = 0;
            S.tick(0.3);
          }
        }
        if (A) q = Math.min(1, t / D);
      }
      tlo(x, 560, 220);
      x.fillStyle = '#4a2f1c';
      x.fillRect(0, 170, 560, 50);
      for (let i = 0; i < 3; i++) {
        let a = X(P[i]),
          y = 0;
        if (q !== null && A.includes(i)) {
          const o = X(P[A[0] === i ? A[1] : A[0]]),
            k = q * q * (3 - 2 * q);
          y = Math.sin(k * 3.14) * (A[0] === i ? 26 : -26);
          a += (o - a) * k;
        }
        const up = ph === 0 && i === b ? Math.sin(Math.min(1, t / 1.2) * 3.14) * 70 : ph === 3 && (i === A || i === b) ? Math.min(60, t * 200) : 0;
        if (i === b && up > 4 && !(ph === 3 && szw)) {
          x.fillStyle = '#c8281e';
          x.beginPath();
          x.arc(a, 172 + y, 13, 0, 7);
          x.fill();
        }
        x.fillStyle = '#8a8f94';
        x.beginPath();
        x.moveTo(a - 44, 184 + y - up);
        x.lineTo(a - 32, 92 + y - up);
        x.lineTo(a + 32, 92 + y - up);
        x.lineTo(a + 44, 184 + y - up);
        x.fill();
        x.fillStyle = '#c2c8cc';
        x.fillRect(a - 24, 100 + y - up, 8, 78);
      }
      if (ph === 2) pis(x, 'Gdzie kulka?', 280, 40);
    });
  });
};
/* pojedynek: czekaj na sygnał, celuj, broń lubi się zaciąć */
export const pojedynek = (um = 0, zac = 0.3, wrog = 1) =>
  mini(
    'Pojedynek',
    'Czekaj, aż spadnie butelka. Potem strzelaj, gdy celownik mija ramię przeciwnika. Zacięcie: klikaj, aż puści.',
    CV(560, 260) + '<button class="go">Strzał (spacja)</button>',
    (s, end, act, loop) => {
      const x = cx(s);
      let t = 0,
        st = 0,
        W_ = 1.4 + R() * 2.6,
        z = R() < zac,
        k = 0,
        fl = 0,
        T = 3.6 - wrog * 0.35 + um * 0.18,
        a = R() * 6;
      const F = () => {
        if (st === 0) {
          st = 3;
          S.bad();
          pis(x, 'Falstart. Honor zostaje na bruku.', 280, 130, '#ff5a4a');
          return end(false);
        }
        if (st !== 1) return;
        if (z) {
          if (++k > 5) {
            z = 0;
            S.tick();
          } else S.tick(0.3);
          return;
        }
        const X = 280 + 170 * Math.sin(a),
          ok = Math.abs(X - 306) < 20 + um * 5;
        fl = 0.15;
        S.crash(0.5);
        if (ok) {
          st = 2;
          end(true);
        } else ((z = R() < zac * 0.7), (k = 0));
      };
      act(F);
      s.querySelector('.go').onclick = F;
      loop(dt => {
        if (st > 1) return;
        t += dt;
        a += dt * (2.3 + wrog * 0.35);
        fl -= dt;
        if (!st && t > W_) {
          st = 1;
          t = 0;
          S.crash(0.2);
        }
        if (st === 1 && t > T) {
          st = 3;
          S.crash(0.6);
          end(false);
        }
        tlo(x, 560, 260);
        x.fillStyle = '#23262e';
        x.fillRect(0, 0, 560, 190);
        x.fillStyle = '#e9d9a0';
        x.beginPath();
        x.arc(450, 50, 22, 0, 7);
        x.fill();
        x.fillStyle = '#0b0b0d';
        x.fillRect(262, 92, 36, 100);
        x.fillRect(250, 84, 60, 8);
        x.fillRect(264, 62, 32, 22);
        x.fillRect(296, 112, 34, 9);
        x.fillStyle = '#c8281e';
        x.fillRect(298, 112, 16, 9);
        x.fillStyle = '#2f7a4a';
        const by = st ? 190 : 150;
        x.fillRect(120, by - (st ? 8 : 24), st ? 26 : 9, st ? 8 : 24);
        pis(x, st ? (z ? `ZACIĘCIE ${k}/6` : 'TERAZ!') : 'Czekaj…', 280, 36, z && st ? '#e9b44c' : '#d9cfb6', 24);
        if (st) {
          const X = 280 + 170 * Math.sin(a);
          x.strokeStyle = '#ece4d2';
          x.lineWidth = 2;
          x.beginPath();
          x.arc(X, 118, 18, 0, 7);
          x.moveTo(X - 26, 118);
          x.lineTo(X + 26, 118);
          x.moveTo(X, 92);
          x.lineTo(X, 144);
          x.stroke();
          x.fillStyle = '#c8281e';
          x.fillRect(30, 236, 500 * Math.max(0, 1 - t / T), 8);
        }
        if (fl > 0) {
          x.fillStyle = 'rgba(255,230,170,.5)';
          x.fillRect(0, 0, 560, 260);
        }
      });
    }
  );

/* ---------- poker pięciokartowy, trzy osoby ---------- */
const KOL = '♠♥♦♣',
  WAR = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'W', 'D', 'K', 'A'];
export function uklad(H) {
  const v = H.map(c => c[0]).sort((a, b) => b - a),
    g = {};
  v.forEach(q => (g[q] = (g[q] || 0) + 1));
  const e = Object.entries(g)
      .map(([a, b]) => [b, +a])
      .sort((a, b) => b[0] - a[0] || b[1] - a[1]),
    fl = H.every(c => c[1] === H[0][1]),
    lw = v.join() === '12,3,2,1,0',
    st = e.length === 5 && (v[0] - v[4] === 4 || lw),
    k = e.map(q => q[0]).join('');
  const r = fl && st ? 8 : k === '41' ? 7 : k === '32' ? 6 : fl ? 5 : st ? 4 : k === '311' ? 3 : k === '221' ? 2 : k === '2111' ? 1 : 0;
  return [r, ...(st && lw ? [3] : e.map(q => q[1]))];
}
const UK = ['wysoka karta', 'para', 'dwie pary', 'trójka', 'strit', 'kolor', 'ful', 'kareta', 'poker'],
  por = (a, b) => {
    for (let i = 0; i < 6; i++) if ((a[i] ?? -1) !== (b[i] ?? -1)) return (a[i] ?? -1) - (b[i] ?? -1);
    return 0;
  };
function wymien(H, T) {
  const g = {};
  H.forEach(c => (g[c[0]] = (g[c[0]] || 0) + 1));
  const u = uklad(H)[0];
  if (u >= 4) return H;
  const mx = Math.max(...H.map(c => c[0])),
    K = H.filter(c => g[c[0]] > 1 || (u === 0 && c[0] === mx));
  while (K.length < 5) K.push(T.pop());
  return K;
}
/* kasa: () => gotówka, plac(n): zmiana; zwraca liczbę rozdań; wpadka() przy oszustwie */
export function poker({ kasa, plac, um = 0, st = 20, ob = ['Franek', 'Rzeźnik Mietek'], wpadka, wygrana }) {
  if (window.__win) return Promise.resolve(0);
  return new Promise(res => {
    const o = modal(
        '<button class="x">Wstań od stołu</button><h2>Poker na skrzynkach</h2><p class="i"></p><div class="ob"></div><div class="rk" style="display:flex;gap:8px;justify-content:center;margin:12px 0;flex-wrap:wrap"></div><div class="ac"></div>'
      ),
      q = c => o.s.querySelector(c);
    let T,
      H,
      P,
      pot,
      faza,
      wym,
      n = 0,
      as = 0;
    o.onclose = () => res(n);
    const kar = (c, on) => {
        const b = document.createElement('button');
        b.style.cssText = `width:62px;height:88px;border:2px solid ${on ? '#c8281e' : '#1a1612'};background:${c ? '#f3ead2' : 'repeating-linear-gradient(45deg,#7a1c1c 0 6px,#5a1414 6px 12px)'};color:${c && (c[1] === 1 || c[1] === 2) ? '#b3201a' : '#15130f'};font:bold 23px Georgia,serif;border-radius:6px;transform:translateY(${on ? -8 : 0}px)`;
        b.textContent = c ? WAR[c[0]] + KOL[c[1]] : '';
        return b;
      },
      ak = L => {
        q('.ac').innerHTML = '';
        for (const [t, f, off] of L) {
          const b = document.createElement('button');
          b.className = 'op';
          b.textContent = t;
          b.disabled = !!off;
          b.onclick = () => {
            S.click();
            f();
          };
          q('.ac').append(b);
        }
      };
    const rys = od => {
      q('.rk').innerHTML = '';
      H.forEach((c, i) => {
        const b = kar(c, wym.has(i));
        b.onclick = () => {
          if (faza !== 1) return;
          wym.has(i) ? wym.delete(i) : wym.size < 4 && wym.add(i);
          rys();
        };
        q('.rk').append(b);
      });
      q('.ob').innerHTML = '';
      ob.forEach((m, i) => {
        const d = document.createElement('div');
        d.style.cssText = 'display:flex;gap:4px;align-items:center;margin:4px 0;zoom:.62';
        const t = document.createElement('b');
        t.style.cssText = 'width:230px;font-size:24px';
        t.textContent = m + (P[i].pas ? ' (pas)' : '');
        d.append(t, ...P[i].H.map(c => kar(od && !P[i].pas ? c : null)));
        q('.ob').append(d);
      });
    };
    const start = () => {
      if (kasa() < st) {
        q('.i').textContent = 'Na wpisowe nie masz. Kibicować można za darmo.';
        return ak([['Wstań', () => o.close()]]);
      }
      n++;
      T = [];
      for (let a = 0; a < 13; a++) for (let b = 0; b < 4; b++) T.push([a, b]);
      T.sort(() => R() - 0.5);
      H = T.splice(0, 5);
      P = ob.map(() => ({ H: T.splice(0, 5), pas: 0 }));
      pot = st * 3;
      plac(-st);
      as = 0;
      faza = 1;
      wym = new Set();
      q('.i').textContent = `W puli ${pot} zł. Wskaż karty do wymiany.`;
      rys();
      ak([
        ['Wymień zaznaczone', dalej],
        [
          `As z rękawa (ryzyko ${Math.round(oszR() * 100)}%)`,
          () => {
            as = 1;
            const g = {};
            H.forEach(c => (g[c[0]] = (g[c[0]] || 0) + 1));
            const b = +Object.entries(g).sort((a, c) => c[1] - a[1] || c[0] - a[0])[0][0],
              i = H.findIndex(c => g[c[0]] === 1 && c[0] !== b);
            if (i >= 0) {
              const c = T.findIndex(c => c[0] === b);
              if (c >= 0) H[i] = T.splice(c, 1)[0];
            }
            if (R() < oszR()) {
              o.close();
              wpadka?.();
              return;
            }
            rys();
            q('.i').textContent = 'Nikt nie zauważył. Chyba.';
            dalej(1);
          }
        ]
      ]);
    };
    const oszR = () => Math.max(0.06, 0.34 - um * 0.06),
      dalej = z => {
        if (z !== 1) H = H.map((c, i) => (wym.has(i) ? T.pop() : c));
        wym.clear();
        P.forEach(p => {
          p.H = wymien(p.H, T);
          p.u = uklad(p.H);
        });
        faza = 2;
        rys();
        q('.i').textContent = `Masz: ${UK[uklad(H)[0]]}. W puli ${pot} zł.`;
        ak([
          [`Podbij o ${st * 2} zł`, () => bet(st * 2), kasa() < st * 2],
          [`Blefuj grubo: ${st * 5} zł`, () => bet(st * 5), kasa() < st * 5],
          ['Sprawdzam bez podbijania', () => bet(0)],
          [
            'Pas',
            () => {
              q('.i').textContent = 'Karty na stół, pieniądze też.';
              faza = 3;
              rys(1);
              ak([
                ['Następne rozdanie', start],
                ['Wstań', () => o.close()]
              ]);
            }
          ]
        ]);
      };
    const bet = b => {
      if (b) {
        plac(-b);
        pot += b;
        P.forEach(p => {
          const sila = p.u[0] + R() * 1.3,
            prog = b > st * 3 ? 1.9 : 0.7;
          if (sila < prog) p.pas = 1;
          else pot += b;
        });
      }
      faza = 3;
      const u = uklad(H),
        zy = P.filter(p => !p.pas);
      const w = zy.every(p => por(u, p.u) > 0),
        i = P.findIndex(p => !p.pas && zy.every(r => r === p || por(p.u, r.u) >= 0));
      rys(1);
      if (w) {
        plac(pot);
        S.good();
        wygrana?.(pot);
      } else S.bad();
      q('.i').textContent = w
        ? zy.length
          ? `${UK[u[0]]}. Zgarniasz ${pot} zł.`
          : `Wszyscy spasowali. Zgarniasz ${pot} zł za samą minę.`
        : `${ob[i]} pokazuje: ${UK[P[i].u[0]]}. Ty masz: ${UK[u[0]]}.`;
      ak([
        ['Następne rozdanie', start],
        ['Wstań', () => o.close()]
      ]);
    };
    start();
  });
}
/* odpalanie na kablach: połącz końcówki w tych samych kolorach, dopóki nikt nie patrzy */
export const kable = (um = 0, T = 13) =>
  mini(
    'Na kable',
    'Połącz końcówki o tym samym kolorze: kliknij lewą, potem prawą (albo klawisze 1–4, potem 1–4). Iskra zjada czas.',
    CV(520, 240),
    (s, end, act, loop) => {
      const c = s.querySelector('canvas'),
        x = c.getContext('2d'),
        K = ['#c8281e', '#d9a72e', '#3f7fc4', '#5d9a4a'],
        N = ['cz', 'żó', 'ni', 'zi'],
        P = [0, 1, 2, 3].sort(() => R() - 0.5),
        D = {};
      let a = -1,
        l = T + um * 1.2,
        isk = 0;
      const wyb = (lewa, i) => {
        if (lewa || a < 0) {
          if (lewa && D[i] === undefined) {
            a = i;
            S.tick(0.3);
          }
          return;
        }
        if (P[i] === a) {
          D[a] = i;
          S.good();
          a = -1;
          if (Object.keys(D).length === 4) end(true);
        } else {
          l -= 3;
          isk = 0.3;
          S.bad();
          a = -1;
        }
      };
      c.onclick = e => {
        const i = Math.max(0, Math.min(3, Math.round(((e.offsetY * 240) / c.clientHeight - 45) / 50)));
        wyb(e.offsetX < c.clientWidth / 2, i);
      };
      const kd = e => {
        if (!c.isConnected) return removeEventListener('keydown', kd, true);
        const n = +e.key;
        if (n > 0 && n < 5) wyb(a < 0, n - 1);
      };
      addEventListener('keydown', kd, true);
      loop(dt => {
        l -= dt;
        isk -= dt;
        if (l < 0) end(false);
        tlo(x, 520, 240);
        x.fillStyle = '#c8281e';
        x.fillRect(10, 8, 500 * Math.max(0, l / (T + um * 1.2)), 8);
        x.lineWidth = 9;
        x.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
          const y = 45 + i * 50;
          x.strokeStyle = K[i];
          x.beginPath();
          x.moveTo(0, y);
          x.lineTo(130, y);
          x.stroke();
          pis(x, `${i + 1} ${N[i]}`, 40, y - 10, '#d9cfb6', 14);
          x.strokeStyle = K[P[i]];
          x.beginPath();
          x.moveTo(390, y);
          x.lineTo(520, y);
          x.stroke();
          pis(x, `${i + 1} ${N[P[i]]}`, 480, y - 10, '#d9cfb6', 14);
          if (D[i] !== undefined) {
            x.strokeStyle = K[i];
            x.beginPath();
            x.moveTo(130, y);
            x.bezierCurveTo(260, y, 260, 45 + D[i] * 50, 390, 45 + D[i] * 50);
            x.stroke();
          }
          if (a === i) {
            x.fillStyle = '#fff';
            x.beginPath();
            x.arc(134, y, 9, 0, 7);
            x.fill();
          }
        }
        if (isk > 0) {
          x.fillStyle = '#ffe9a0';
          x.fillRect(0, 0, 520, 240);
        }
      });
    }
  );
