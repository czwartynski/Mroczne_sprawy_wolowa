// Bar Pod Bykiem: siłowanie na rękę, rzutki, kości. Gracze siedzą w pokoju `bar` (rooms.js), rozmowy przez G.fach.
import * as C from './core.js';
import { ask, toast, mini, modal, GO, CV } from './ui.js';
import { S } from './audio.js';
import { raz, bylo, town } from './zycie.js';
const { G, lvl, xp, cash } = C,
  s = () => C.s,
  R = Math.random,
  cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const cx = q => q.querySelector('canvas').getContext('2d'),
  pis = (x, t, a, b, c = '#d9cfb6', f = 18) => {
    x.fillStyle = c;
    x.font = `bold ${f}px "Courier Prime",monospace`;
    x.textAlign = 'center';
    x.fillText(t, a, b);
  };
/* tło: boazeria, lampa nad stołem, dym */
function sala(x, w, h, t, lx = w / 2) {
  x.fillStyle = '#1a0f0b';
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#24140d';
  for (let i = 0; i < w; i += 46) x.fillRect(i, 0, 43, h);
  const g = x.createRadialGradient(lx, 0, 10, lx, 60, w * 0.55);
  g.addColorStop(0, 'rgba(255,190,105,.6)');
  g.addColorStop(0.5, 'rgba(190,100,40,.2)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#6a2418';
  x.beginPath();
  x.moveTo(lx - 46, 16);
  x.lineTo(lx + 46, 16);
  x.lineTo(lx + 18, 0);
  x.lineTo(lx - 18, 0);
  x.fill();
  x.fillStyle = '#ffdca0';
  x.fillRect(lx - 40, 16, 80, 3);
  x.lineWidth = 13;
  x.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    x.strokeStyle = `rgba(210,200,190,${0.045 + i * 0.012})`;
    x.beginPath();
    for (let k = 0; k <= w; k += 28) x.lineTo(k, 50 + i * 24 + Math.sin(k / 75 + t * 0.35 + i * 2) * 13);
    x.stroke();
  }
}
/* siłowanie: uderzaj w chwili, gdy przeciwnik nabiera powietrza (pierścień schodzi na dłoń) */
export const silowanie = (um = 0, wrog = 1, kto = 'Boruta') =>
  mini(
    'Na rękę',
    'Pchaj, gdy pierścień zamyka się na dłoniach. Szarpanie na oślep zabiera oddech.',
    CV(560, 270) + '<button class="go">Pchaj (spacja)</button>',
    (q, end, act, loop) => {
      const x = cx(q);
      let a = 0,
        t = 0,
        f = 0,
        od = 1,
        dr = 0,
        kon = 0,
        uz = 0;
      const T = Math.max(0.72, 1.02 - wrog * 0.06),
        F = () => {
          if (kon) return;
          const d = Math.abs(f - 1);
          if (d < 0.15 + um * 0.012 && !uz) {
            a += 0.2 + um * 0.018;
            dr = 0.3;
            uz = 1;
            S.thud();
          } else {
            a += 0.02 * od;
            od = Math.max(0, od - 0.2);
            S.tick(0.3);
          }
        };
      act(F);
      q.querySelector('.go').onclick = F;
      loop(dt => {
        t += dt;
        if (!kon) {
          f += dt / T;
          if (f > 1.18) {
            f = 0;
            uz = 0;
          }
          od = Math.min(1, od + dt * 0.16);
          a -= dt * (0.045 + wrog * 0.025 + (1 - od) * 0.1 + (Math.sin(t * 0.8) > 0.8 ? 0.07 : 0));
          if (a >= 1 || a <= -1) {
            kon = 1;
            S.crash(0.3);
            end(a > 0);
          }
        }
        dr -= dt;
        a = cl(a, -1, 1);
        sala(x, 560, 270, t);
        x.fillStyle = '#3a2012';
        x.fillRect(0, 212, 560, 58);
        x.fillStyle = '#5a3420';
        x.fillRect(0, 208, 560, 7);
        for (const [X, c] of [
          [66, '#23262c'],
          [494, '#4a2a22']
        ]) {
          x.fillStyle = c;
          x.beginPath();
          x.ellipse(X, 214, 74, 92, 0, Math.PI, 0);
          x.fill();
          x.fillStyle = '#a57a62';
          x.beginPath();
          x.arc(X, 96, 27, 0, 7);
          x.fill();
          x.fillStyle = '#17130f';
          if (X < 99) {
            x.fillRect(X - 38, 72, 76, 9);
            x.fillRect(X - 24, 50, 48, 24);
          } else {
            x.beginPath();
            x.ellipse(X - 2, 78, 31, 13, 0, Math.PI, 0);
            x.fill();
            x.fillRect(X - 40, 76, 30, 5);
            x.fillRect(X - 16, 106, 24, 5);
          }
        }
        /* a>0: dłonie lecą w stronę przeciwnika */
        const r = a * 1.02,
          HX = 280 + Math.sin(r) * 96,
          HY = 206 - Math.cos(r) * 92 + (dr > 0 ? Math.sin(t * 60) * 1.5 : 0);
        x.lineCap = 'round';
        for (const [E, c, b] of [
          [214, '#23262c', '#a57a62'],
          [346, '#4a2a22', '#94684f']
        ]) {
          x.strokeStyle = c;
          x.lineWidth = 36;
          x.beginPath();
          x.moveTo(E < 280 ? 104 : 456, 176);
          x.lineTo(E, 200);
          x.stroke();
          x.strokeStyle = b;
          x.lineWidth = 25;
          x.beginPath();
          x.moveTo(E, 198);
          x.lineTo(HX, HY);
          x.stroke();
        }
        x.fillStyle = '#b0846c';
        x.beginPath();
        x.ellipse(HX, HY, 23, 19, r, 0, 7);
        x.fill();
        x.strokeStyle = '#6a4636';
        x.lineWidth = 2;
        for (let i = -1; i < 3; i++) {
          x.beginPath();
          x.moveTo(HX - 10 + i * 7, HY - 12);
          x.lineTo(HX - 8 + i * 7, HY + 2);
          x.stroke();
        }
        if (!kon) {
          x.strokeStyle = Math.abs(f - 1) < 0.15 + um * 0.012 && !uz ? '#ffd27a' : 'rgba(236,228,210,.55)';
          x.lineWidth = 4;
          x.beginPath();
          x.arc(HX, HY, 26 + Math.max(0, 1 - f) * 74, 0, 7);
          x.stroke();
        }
        x.fillStyle = 'rgba(180,120,40,.85)';
        x.fillRect(152 + Math.sin(t * 40) * (dr > 0 ? 1.5 : 0), 176, 20, 32);
        x.fillStyle = '#efe4c8';
        x.fillRect(152, 171, 20, 7);
        pis(x, 'Ty', 66, 250);
        pis(x, kto, 494, 250);
        x.fillStyle = '#2a241c';
        x.fillRect(190, 246, 180, 9);
        x.fillStyle = od < 0.35 ? '#c8281e' : '#c9b88a';
        x.fillRect(190, 246, 180 * od, 9);
        pis(x, 'oddech', 280, 240, '#a89c82', 13);
      });
    }
  );
/* rzutki: trzy lotki, ręka pływa; zwraca {ok, pkt} */
export const rzutki = (um = 0, prog = 18, kac = 0) => {
  let pkt = 0;
  return mini(
    'Rzutki',
    `Trzy lotki. Rzuć, gdy celownik mija środek. Rywal ma ${prog}, żeby wygrać, musisz mieć więcej.`,
    CV(560, 300) + '<button class="go">Rzuć (spacja)</button>',
    (q, end, act, loop) => {
      const x = cx(q),
        D = [],
        X0 = 280,
        Y0 = 152,
        RR = 104;
      let t = R() * 20,
        l = 0,
        kon = 0;
      const P = () => {
          const A = (80 - um * 5) * (1 + kac * 0.5);
          return [X0 + A * Math.sin(t * 1.75) + A * 0.45 * Math.sin(t * 3.7), Y0 + A * 0.8 * Math.sin(t * 2.05 + 1) + A * 0.3 * Math.sin(t * 4.4)];
        },
        F = () => {
          if (l > 0 || kon || D.length > 2) return;
          const [a, b] = P(),
            d = Math.hypot(a - X0, b - Y0),
            n = d > RR ? 0 : 10 - (((d / RR) * 10) | 0);
          D.push([a, b, n]);
          pkt += n;
          l = 0.65;
          S.thud();
          if (D.length === 3) {
            kon = 1;
            setTimeout(() => end(pkt > prog), 700);
          }
        };
      act(F);
      q.querySelector('.go').onclick = F;
      loop(dt => {
        t += dt;
        l -= dt;
        sala(x, 560, 300, t);
        x.fillStyle = '#2e1a10';
        x.fillRect(X0 - 124, Y0 - 124, 248, 248);
        x.strokeStyle = '#4a2c1a';
        x.lineWidth = 4;
        x.strokeRect(X0 - 124, Y0 - 124, 248, 248);
        for (let i = 0; i < 10; i++) {
          x.fillStyle = i > 8 ? '#8a1f16' : i % 2 ? '#1f1a15' : '#cbb98f';
          x.beginPath();
          x.arc(X0, Y0, (RR * (10 - i)) / 10, 0, 7);
          x.fill();
        }
        for (const [a, b, n] of D) {
          x.strokeStyle = '#c9a24a';
          x.lineWidth = 4;
          x.beginPath();
          x.moveTo(a, b);
          x.lineTo(a + 17, b + 13);
          x.stroke();
          x.fillStyle = '#a3261c';
          x.beginPath();
          x.moveTo(a + 14, b + 10);
          x.lineTo(a + 33, b + 14);
          x.lineTo(a + 24, b + 27);
          x.fill();
        }
        if (l <= 0 && !kon) {
          const [a, b] = P();
          x.strokeStyle = '#ff5a3c';
          x.lineWidth = 3;
          x.beginPath();
          x.arc(a, b, 11, 0, 7);
          x.moveTo(a - 18, b);
          x.lineTo(a + 18, b);
          x.moveTo(a, b - 18);
          x.lineTo(a, b + 18);
          x.stroke();
        }
        x.fillStyle = '#15110d';
        x.fillRect(436, 92, 104, 122);
        x.strokeStyle = '#5a3a24';
        x.strokeRect(436, 92, 104, 122);
        pis(x, 'kreda', 488, 116, '#8a8478', 14);
        pis(x, `Ty ${pkt}`, 488, 148);
        pis(x, `On ${prog}`, 488, 176);
        pis(x, D.map(d => d[2]).join(' '), 488, 202, '#c9b88a', 15);
        pis(x, `Lotki: ${3 - D.length}`, 78, 156);
      });
    }
  ).then(ok => ({ ok, pkt }));
};
/* kości: do dwudziestu jeden; um = zręczność przy podmianie */
export function kosci(um = 0, st = 20) {
  if (window.__win) return Promise.resolve('wygrana');
  return new Promise(res => {
    const o = modal(
        `<button class="x">Wstań</button><h2>Kości, do dwudziestu jeden</h2><p>Dokładasz po jednej. Powyżej 21 przepada. W puli ${st * 2} zł.</p>${CV(560, 230)}<div class="ac"></div>`,
        'mini'
      ),
      x = cx(o.s),
      ac = o.s.querySelector('.ac');
    let raf,
      w = 'przegrana',
      kon = 0,
      dr = 0.5,
      last = performance.now(),
      t = 0,
      info = 'Twój ruch';
    const k = () => 1 + ((R() * 6) | 0),
      H = [k(), k(), k()],
      Z = [k(), k(), k()],
      su = L => L.reduce((a, b) => a + b, 0);
    o.onclose = () => {
      cancelAnimationFrame(raf);
      res(w);
    };
    const kosc = (X, Y, n, r) => {
      x.save();
      x.translate(X, Y);
      x.rotate(r);
      x.fillStyle = 'rgba(0,0,0,.4)';
      x.fillRect(-15, -13, 36, 36);
      x.fillStyle = '#e6dcc0';
      x.beginPath();
      x.roundRect(-18, -18, 36, 36, 6);
      x.fill();
      x.fillStyle = '#1a1410';
      const p = [
        [],
        [[0, 0]],
        [
          [-1, -1],
          [1, 1]
        ],
        [
          [-1, -1],
          [0, 0],
          [1, 1]
        ],
        [
          [-1, -1],
          [1, 1],
          [-1, 1],
          [1, -1]
        ],
        [
          [-1, -1],
          [1, 1],
          [-1, 1],
          [1, -1],
          [0, 0]
        ],
        [
          [-1, -1],
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, 0],
          [1, 0]
        ]
      ][n];
      for (const [a, b] of p) {
        x.beginPath();
        x.arc(a * 9.5, b * 9.5, 3.4, 0, 7);
        x.fill();
      }
      x.restore();
    };
    const L = n => {
      const dt = Math.min(0.05, (n - last) / 1000);
      last = n;
      t += dt;
      dr -= dt;
      sala(x, 560, 230, t);
      x.fillStyle = '#21402e';
      x.beginPath();
      x.roundRect(20, 52, 520, 164, 14);
      x.fill();
      x.strokeStyle = '#5a3420';
      x.lineWidth = 7;
      x.stroke();
      Z.forEach((v, i) => kosc(150 + i * 46, 92, v, i * 0.7));
      H.forEach((v, i) => {
        const l = i === H.length - 1 && dr > 0;
        kosc(150 + i * 46, 168 - (l ? dr * 60 : 0), l ? 1 + (((t * 30) | 0) % 6) : v, i * 1.1 + (l ? t * 18 : 0));
      });
      pis(x, `Zenon ${su(Z)}`, 76, 98);
      pis(x, `Ty ${dr > 0 ? '…' : su(H)}`, 76, 174);
      pis(x, info, 400, 206, '#e9d9a0', 16);
      raf = requestAnimationFrame(L);
    };
    raf = requestAnimationFrame(L);
    const koniec = (r, txt) => {
        kon = 1;
        w = r;
        info = txt;
        r === 'wygrana' ? S.good() : S.bad();
        prz();
      },
      rzut = v => {
        H.push(v);
        dr = 0.5;
        S.tick();
        prz(1);
        setTimeout(() => {
          if (kon || !o.s.isConnected) return;
          su(H) > 21 ? koniec('przegrana', `${su(H)}. Za dużo`) : prz();
        }, 520);
      };
    const stoj = () => {
      prz(1);
      const krok = () => {
        if (!o.s.isConnected || kon) return;
        if (su(Z) < 17 && su(Z) <= su(H)) {
          Z.push(k());
          S.tick();
          setTimeout(krok, 600);
        } else
          su(Z) > 21 || su(H) > su(Z)
            ? koniec('wygrana', 'Pula twoja')
            : su(Z) === su(H)
              ? koniec('remis', 'Po równo. Każdy zabiera swoje')
              : koniec('przegrana', 'Zenon zgarnia pulę');
      };
      krok();
    };
    const prz = off => {
      ac.innerHTML = '';
      const Bb = (n, f) => {
        const b = document.createElement('button');
        b.className = 'op';
        b.textContent = n;
        b.disabled = !!off;
        b.onclick = f;
        ac.append(b);
      };
      if (kon) return Bb('Wstań od stołu', () => o.close());
      Bb('Dołóż kość', () => rzut(k()));
      Bb('Wystarczy', stoj);
      if (H.length > 2)
        Bb(`Podłóż własną kość (${Math.round(cl(0.4 + um * 0.1, 0, 0.9) * 100)}%)`, () => {
          if (R() < cl(0.4 + um * 0.1, 0, 0.9)) {
            rzut(cl(21 - su(H), 1, 6));
          } else koniec('oszust', 'Dwie takie same szóstki. Cisza przy stole');
        });
    };
    prz();
  });
}
const stawka = (a, t, k, L) =>
  ask(
    a.name,
    t,
    [
      { t: 'Zagraj o 20 zł', off: s().money < 20 || bylo(k) > 2, s: bylo(k) > 2 ? 'na dziś dość' : '' },
      { t: 'Zagraj o 100 zł', off: s().money < 100 || bylo(k) > 2 },
      ...L
    ],
    a
  );
async function boruta(a) {
  const w = s().fl.boruta || 0,
    r = await stawka(
      a,
      w > 2
        ? 'Trzy razy mnie położyłeś. Drugiego takiego na bocznicy nie ma. Siadaj, napij się.'
        : 'Noszę worki na bocznicy. Po dwa naraz. Łokieć na stół, a pieniądze obok.',
      'bar_reka',
      [{ t: 'Zapytaj o bocznicę' }, 'Innym razem']
    );
  if (r === 3) return;
  if (r === 2) return void (await ask(a.name, 'Nocne wagony ze zbożem nikt nie liczy dwa razy. Za to ludzi przy nich liczą co godzinę.', ['Rozumiem'], a));
  const st = r ? 100 : 20;
  raz('bar_reka', 9);
  cash(-st);
  const ok = await silowanie(lvl('walka'), r ? 2 : 1, 'Boruta');
  xp('walka', ok ? 14 : 5);
  if (!ok) return void (await ask(a.name, 'Ręka jest dobra. Głowa się spieszy. Czekaj, aż ja wezmę oddech.', ['Zapamiętam'], a));
  cash(st * 2, 'na rękę');
  s().fl.boruta = w + 1;
  if (w === 2) {
    town(4);
    await ask(a.name, 'Trzeci raz. Jak cię będą straszyć na bocznicy, powiedz, że od Boruty.', ['Dzięki'], a);
  } else toast('Boruta rozmasowuje nadgarstek. Sala wraca do kieliszków');
}
async function kulesza(a) {
  const r = await stawka(a, 'Tarczę przywiózł marynarz ze Szczecina i nie miał czym zapłacić rachunku. Od tej pory wszyscy tu trafiają. Prawie.', 'bar_rzut', [
    { t: 'Zapytaj, co słychać w drukarni' },
    'Innym razem'
  ]);
  if (r === 3) return;
  if (r === 2) return void (await ask(a.name, 'Składam jutrzejszą gazetę dzisiaj po południu. Dlatego piję wieczorem.', ['Uczciwie'], a));
  const st = r ? 100 : 20,
    prog = (r ? 20 : 15) + ((R() * 4) | 0),
    kac = C.s.zyc?.kac ? 1 : 0;
  raz('bar_rzut', 9);
  cash(-st);
  const g = await rzutki(lvl('skr'), prog, kac);
  xp('skr', g.ok ? 12 : 4);
  if (g.ok) {
    cash(st * 2, 'rzutki');
    toast('Kulesza wyciąga lotki z tarczy i płaci bez słowa');
  } else
    await ask(a.name, kac ? 'Ręka ci pływa. Wczorajszy wieczór też rzucał.' : 'Nie patrz na środek. Patrz, kiedy ręka tam wraca.', ['Jeszcze się spotkamy'], a);
}
async function zenon(a) {
  if (s().fl.zenonDzien > s().day) return void (await ask(a.name, 'Dla pana stolik zajęty. Do pojutrza.', ['Odejdź'], a));
  const r = await stawka(a, 'Kości nie kłamią. Kłamią ręce, więc proszę trzymać je nad stołem.', 'bar_kosci', ['Innym razem']);
  if (r === 2) return;
  const st = r ? 100 : 20;
  raz('bar_kosci', 9);
  cash(-st);
  const w = await kosci(lvl('skr'), st);
  if (w === 'wygrana') {
    cash(st * 2, 'kości');
    xp('skr', 8);
  }
  if (w === 'remis') cash(st, 'zwrot');
  if (w === 'oszust') {
    s().fl.zenonDzien = s().day + 2;
    town(-2);
    C.damage(12);
    await ask(a.name, 'Ta kość nie jest z mojego kubka. Drzwi pan zna.', ['Wyjdź od stołu'], a);
  }
}
export function setupBar() {
  Object.assign((G.fach ||= {}), { 'Tragarz Boruta': boruta, 'Zecer Kulesza': kulesza, 'Kościarz Zenon': zenon });
}
