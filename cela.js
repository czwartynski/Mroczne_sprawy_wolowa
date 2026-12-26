// Sprawy pod celą: stukanie w rurę, kipisz (przechowanie grypsu), piłowanie kraty i ucieczka; po wyjściu doręczenie grypsu.
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast, mini, CV } from './ui.js';
import { S } from './audio.js';
import { Z, town } from './zycie.js';
const { G, lvl, xp, cash, give } = C,
  s = () => C.s,
  R = Math.random,
  fl = () => s().fl,
  cx = q => q.querySelector('canvas').getContext('2d'),
  pis = (x, t, a, b, c = '#d9cfb6', f = 18) => {
    x.fillStyle = c;
    x.font = `bold ${f}px "Courier Prime",monospace`;
    x.textAlign = 'center';
    x.fillText(t, a, b);
  };
/* przytrzymanie z czasem: spacja/E albo przycisk; wola dol() i gora(sekundy) */
function klucz(q, act, dol, gora) {
  let t0 = 0;
  const b = q.querySelector('.go'),
    d = () => {
      if (!t0) {
        t0 = performance.now();
        dol();
      }
    },
    u = () => {
      if (t0) {
        const t = (performance.now() - t0) / 1000;
        t0 = 0;
        gora(t);
      }
      if (!b.isConnected) {
        removeEventListener('keyup', u);
        removeEventListener('pointerup', u);
      }
    };
  act(d);
  b.onpointerdown = e => {
    e.preventDefault();
    d();
  };
  addEventListener('keyup', u);
  addEventListener('pointerup', u);
  return () => (t0 ? (performance.now() - t0) / 1000 : 0);
}
/* mur celi: tynk, lamperia, drzwi z judaszem; oko 0..1 = światło klawisza */
function mur(x, w, h, oko) {
  x.fillStyle = '#4e4a3e';
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#2f3a33';
  x.fillRect(0, h * 0.52, w, h);
  x.fillStyle = '#25291f';
  x.fillRect(0, h * 0.52, w, 4);
  x.fillStyle = 'rgba(0,0,0,.16)';
  for (let i = 0; i < 9; i++) x.fillRect(37 + ((i * 71) % w), 12 + ((i * 47) % h), 46, 7);
  x.fillStyle = '#23221e';
  x.fillRect(w - 118, 14, 100, h - 14);
  x.strokeStyle = '#3b3932';
  x.lineWidth = 5;
  x.strokeRect(w - 118, 14, 100, h);
  for (let i = 0; i < 6; i++) {
    x.fillStyle = '#4a473e';
    x.fillRect(w - 110, 30 + i * 36, 6, 6);
    x.fillRect(w - 32, 30 + i * 36, 6, 6);
  }
  x.fillStyle = oko > 0 ? `rgba(255,214,130,${0.25 + oko * 0.75})` : '#0b0b0a';
  x.beginPath();
  x.arc(w - 68, 70, 13, 0, 7);
  x.fill();
  x.strokeStyle = '#6a675c';
  x.lineWidth = 3;
  x.stroke();
  if (oko > 0) {
    x.fillStyle = `rgba(255,205,120,${oko * 0.2})`;
    x.beginPath();
    x.moveTo(w - 68, 70);
    x.lineTo(0, h * 0.3);
    x.lineTo(0, h);
    x.fill();
    x.fillStyle = `rgba(255,205,120,${oko * 0.8})`;
    x.fillRect(w - 112, h - 6, 88, 6);
  }
}
/* stukanie: posłuchaj, powtórz krótkie i długie */
export const stuk = (um = 0) =>
  mini(
    'Rura',
    'Posłuchaj sąsiada, potem powtórz: krótko albo przytrzymaj. Gdy w judaszu jest światło, cisza.',
    CV(560, 230) + '<button class="go">Stukaj (spacja)</button>',
    (q, end, act, loop) => {
      const x = cx(q);
      let ru = 0,
        P,
        i,
        t,
        faza,
        wz,
        oko = 0,
        nast = 3 + R() * 2,
        bl = 0,
        mig = 0,
        kon = 0;
      const nowa = () => {
        P = Array.from({ length: 3 + ru }, () => (R() < 0.45 ? 1 : 0));
        i = 0;
        t = -0.7;
        faza = 0;
        wz = [];
      };
      nowa();
      const zle = () => {
          S.bad();
          if (++bl > 2) {
            kon = 1;
            end(false);
          } else nowa();
        },
        h = klucz(
          q,
          act,
          () => {
            if (kon) return;
            if (oko > 0.5) {
              S.bad();
              kon = 1;
              return end(false);
            }
            if (faza === 1) S.tick(1);
          },
          d => {
            if (kon || faza !== 1) return;
            const v = d > 0.27 ? 1 : 0;
            wz.push(v);
            if (v !== P[wz.length - 1]) return zle();
            if (wz.length === P.length) {
              S.good();
              if (++ru > 2) {
                kon = 1;
                end(true);
              } else nowa();
            }
          }
        );
      loop(dt => {
        /* klawisz przechodzi tylko wtedy, gdy ty stukasz: czas staje, sąsiad milknie */
        nast -= dt;
        if (nast < 0.9 && nast > 0 && ((nast * 3) | 0) !== (((nast + dt) * 3) | 0)) S.step(0.8);
        oko = nast < 0 ? Math.min(1, oko + dt * 6) : Math.max(0, oko - dt * 4);
        if (nast < -1.5) nast = 4 + um * 0.4 + R() * 3;
        mig -= dt;
        if (faza === 0 && nast > 0.2 && !kon) {
          t += dt;
          if (t > 0) {
            if (i >= P.length) {
              faza = 1;
            } else {
              S.tick(1);
              mig = P[i] ? 0.42 : 0.14;
              if (P[i]) S.thud();
              t = -(P[i] ? 0.8 : 0.5);
              i++;
            }
          }
        }
        mur(x, 560, 230, oko);
        x.strokeStyle = '#6d6a60';
        x.lineWidth = 20;
        x.beginPath();
        x.moveTo(0, 150);
        x.lineTo(330, 150);
        x.lineTo(330, 0);
        x.stroke();
        x.strokeStyle = 'rgba(255,255,255,.12)';
        x.lineWidth = 4;
        x.beginPath();
        x.moveTo(0, 145);
        x.lineTo(325, 145);
        x.stroke();
        if (mig > 0)
          for (let k = 1; k < 4; k++) {
            x.strokeStyle = `rgba(233,217,160,${0.7 / k})`;
            x.lineWidth = 3;
            x.beginPath();
            x.arc(20, 150, 22 * k, -1, 1);
            x.stroke();
          }
        const X = 210 - (h() ? 0 : 14);
        x.fillStyle = '#a57a62';
        x.beginPath();
        x.ellipse(X, 186 - (h() ? 14 : 0), 24, 17, -0.4, 0, 7);
        x.fill();
        x.fillStyle = '#6a675c';
        x.fillRect(X - 14, 196, 32, 40);
        x.fillStyle = '#c9c4b4';
        x.fillRect(X + 12, 162 - (h() ? 8 : 0), 7, 24);
        for (let k = 0; k < P.length; k++) {
          const on = k < wz.length,
            D = faza === 0 ? k < i : on;
          x.fillStyle = D ? (faza ? '#8fd06a' : '#e9d9a0') : 'rgba(217,207,182,.22)';
          x.fillRect(34 + k * 46, 34, D ? (P[k] ? 34 : 12) : 12, 12);
        }
        pis(x, oko > 0.3 ? 'Klawisz patrzy' : nast < 0.9 ? 'Kroki…' : faza ? 'Teraz ty' : 'Słuchaj', 120, 78, oko > 0.3 ? '#ff6a4a' : '#d9cfb6');
        pis(x, `${ru}/3   ${'✕'.repeat(bl)}`, 120, 106, '#c9b88a', 16);
      });
    }
  );
/* kipisz: przekładaj gryps tam, gdzie klawisz nie zagląda */
const SCH = ['siennik', 'but', 'chleb', 'pod kranem'];
export const kipisz = (um = 0) =>
  mini('Kipisz', 'Klawisz przeszukuje celę. Przełóż gryps, zanim sięgnie do schowka. Kliknij schowek albo naciśnij 1–4.', CV(560, 250), (q, end, act, loop) => {
    const c = q.querySelector('canvas'),
      x = c.getContext('2d');
    let g = 0,
      cel = 2,
      t = 0,
      n = 0,
      kon = 0,
      pr = 0,
      od = -1,
      T = 1.75 + um * 0.06;
    const N = 9,
      idz = i => {
        if (kon || pr > 0 || i === g || i < 0 || i > 3) return;
        od = g;
        g = i;
        pr = 0.32;
        S.tick(0.4);
      };
    c.onclick = e => idz(((e.offsetX * 560) / c.clientWidth / 140) | 0);
    const kd = e => {
      if (!c.isConnected) return removeEventListener('keydown', kd, true);
      const k = +e.key;
      if (k > 0 && k < 5) idz(k - 1);
    };
    addEventListener('keydown', kd, true);
    loop(dt => {
      if (!kon) {
        pr -= dt;
        t += dt;
        if (t > T) {
          t = 0;
          n++;
          if (cel === g || (pr > 0 && od === cel)) {
            kon = 1;
            S.crash(0.3);
            end(false);
          } else if (n >= N) {
            kon = 1;
            end(true);
          } else {
            S.thud();
            T = Math.max(0.95 + um * 0.05, T - 0.09);
            const o = cel;
            cel = R() < 0.55 ? g : (R() * 4) | 0;
            if (cel === o) cel = (cel + 1 + ((R() * 3) | 0)) % 4;
          }
        }
      }
      mur(x, 560, 250, 0);
      x.fillStyle = '#25241f';
      x.fillRect(430, 0, 130, 250);
      x.fillStyle = '#2f3a33';
      x.fillRect(430, 130, 130, 120);
      x.fillStyle = '#4e4a3e';
      x.fillRect(430, 0, 130, 130);
      for (let i = 0; i < 4; i++) {
        const X = 70 + i * 140;
        x.fillStyle = 'rgba(0,0,0,.28)';
        x.fillRect(X - 60, 116, 120, 92);
        if (i === 0) {
          x.fillStyle = '#8a8674';
          x.beginPath();
          x.roundRect(X - 52, 158, 104, 34, 10);
          x.fill();
          x.strokeStyle = '#5a5848';
          x.lineWidth = 3;
          for (let k = 0; k < 5; k++) {
            x.beginPath();
            x.moveTo(X - 40 + k * 20, 160);
            x.lineTo(X - 40 + k * 20, 190);
            x.stroke();
          }
        }
        if (i === 1) {
          x.fillStyle = '#2a1f18';
          x.fillRect(X - 28, 136, 30, 48);
          x.beginPath();
          x.roundRect(X - 28, 170, 64, 24, 9);
          x.fill();
          x.fillStyle = '#4a3828';
          x.fillRect(X - 28, 190, 64, 5);
        }
        if (i === 2) {
          x.fillStyle = '#7a4f28';
          x.beginPath();
          x.ellipse(X, 176, 46, 23, 0, 0, 7);
          x.fill();
          x.strokeStyle = '#a87a48';
          x.lineWidth = 3;
          for (let k = -1; k < 2; k++) {
            x.beginPath();
            x.moveTo(X + k * 20 - 7, 162);
            x.lineTo(X + k * 20 + 7, 180);
            x.stroke();
          }
        }
        if (i === 3) {
          x.fillStyle = '#c9c4b4';
          x.beginPath();
          x.ellipse(X, 184, 42, 16, 0, 0, Math.PI);
          x.fill();
          x.fillRect(X - 42, 178, 84, 7);
          x.fillStyle = '#a5742e';
          x.fillRect(X - 5, 132, 10, 24);
          x.fillRect(X - 5, 132, 28, 8);
        }
        if (g === i) {
          x.save();
          x.translate(X + 26, 142 - Math.max(0, pr) * 50);
          x.rotate(-0.2);
          x.fillStyle = '#f0e6c8';
          x.fillRect(-13, -9, 26, 18);
          x.fillStyle = '#4a4236';
          for (let k = 0; k < 3; k++) x.fillRect(-9, -5 + k * 5, 18, 1.5);
          x.restore();
        }
        pis(x, `${i + 1} ${SCH[i]}`, X, 230, g === i ? '#f0e6c8' : '#a89c82', 15);
      }
      const HX = 70 + cel * 140,
        k = Math.min(1, t / T),
        Y = -20 + k * k * 150;
      x.strokeStyle = '#3e4238';
      x.lineWidth = 34;
      x.lineCap = 'round';
      x.beginPath();
      x.moveTo(HX + 40, -30);
      x.lineTo(HX, Y);
      x.stroke();
      x.fillStyle = '#a57a62';
      x.beginPath();
      x.ellipse(HX - 3, Y + 22, 19, 16, 0, 0, 7);
      x.fill();
      x.fillStyle = `rgba(200,40,30,${0.12 + k * 0.3})`;
      x.fillRect(HX - 60, 116, 120, 92);
      pis(x, `${n}/${N}`, 520, 24, '#c9b88a', 16);
    });
  });
/* krata: przytrzymaj, piłuj; hałas ściąga klawisza */
export const krata = (um = 0) =>
  mini(
    'Krata',
    'Przytrzymaj, żeby piłować. Zgrzyt ściąga klawisza. Puść, gdy usłyszysz kroki.',
    CV(560, 240) + '<button class="go">Piłuj (spacja)</button>',
    (q, end, act, loop) => {
      const x = cx(q);
      let p = 0,
        ha = 0,
        st = 0,
        t = 0,
        oko = 0,
        kon = 0,
        zg = 0,
        w = 0,
        T = 0;
      const h = klucz(
        q,
        act,
        () => {},
        () => {}
      );
      loop(dt => {
        T += dt;
        const on = !kon && h() > 0;
        if (on) {
          p += dt * (0.075 + um * 0.006);
          ha = Math.min(1, ha + dt * 0.3);
          zg -= dt;
          if (zg < 0) {
            zg = 0.21;
            S.tick(0.6);
          }
        } else ha = Math.max(0, ha - dt * 0.4);
        if (!kon) {
          if (st === 0) {
            t += dt * (0.12 + ha * 0.75);
            if (t > 1.1) {
              st = 1;
              t = 0;
            }
          } else if (st === 1) {
            if (((t * 3.2) | 0) !== (((t + dt) * 3.2) | 0)) S.step(1);
            t += dt;
            if (t > 1.25 + um * 0.08) {
              st = 2;
              t = 0;
            }
          } else {
            t += dt;
            if (t > 1.3) {
              st = 0;
              t = R() * 0.3;
            }
          }
          if (st === 2 && on && (w += dt) > 0.12) {
            kon = 1;
            end(false);
          }
          if (st !== 2) w = 0;
          if (p >= 1) {
            kon = 1;
            S.crash(0.3);
            end(true);
          }
          if (T > 60) {
            kon = 1;
            end(false);
          }
        }
        oko += ((st === 2 ? 1 : 0) - oko) * Math.min(1, dt * 9);
        mur(x, 560, 240, oko);
        x.fillStyle = '#0f1520';
        x.fillRect(70, 26, 230, 150);
        x.fillStyle = '#cfd8e0';
        x.beginPath();
        x.arc(250, 62, 15, 0, 7);
        x.fill();
        x.fillStyle = '#080b10';
        x.fillRect(70, 138, 230, 38);
        x.fillRect(110, 100, 26, 40);
        x.fillStyle = '#33302a';
        x.fillRect(58, 176, 254, 12);
        for (let i = 0; i < 5; i++) {
          const X = 96 + i * 44;
          x.fillStyle = i === 2 ? '#7a766a' : '#5c594f';
          x.fillRect(X - 6, 26, 12, 150);
          if (i === 2) {
            x.fillStyle = '#0f1520';
            x.fillRect(X - 6, 118, 12 * p, 4);
          }
        }
        if (on) {
          x.fillStyle = '#ffce7a';
          for (let i = 0; i < 4; i++) x.fillRect(184 + R() * 16, 122 + R() * 20, 2, 2);
        }
        const X = 170 + (on ? Math.sin(T * 26) * 13 : -16);
        x.fillStyle = '#b5b2a6';
        x.fillRect(X - 24, 117, 86, 5);
        x.fillStyle = '#a57a62';
        x.beginPath();
        x.ellipse(X - 32, 124, 19, 14, 0.2, 0, 7);
        x.fill();
        x.strokeStyle = '#6a675c';
        x.lineWidth = 26;
        x.lineCap = 'round';
        x.beginPath();
        x.moveTo(X - 48, 134);
        x.lineTo(20, 236);
        x.stroke();
        for (const [n, v, Y, c] of [
          ['pręt', p, 206, '#c9b88a'],
          ['zgrzyt', ha, 226, ha > 0.6 ? '#c8281e' : '#8a8674']
        ]) {
          pis(x, n, 200, Y + 6, '#d9cfb6', 14);
          x.fillStyle = '#1b1a16';
          x.fillRect(240, Y - 5, 180, 9);
          x.fillStyle = c;
          x.fillRect(240, Y - 5, 180 * v, 9);
        }
        if (st) pis(x, st === 1 ? 'Kroki…' : 'Patrzy', 372, 100, st === 2 ? '#ff6a4a' : '#e9d9a0', 20);
      });
    }
  );
const SAS = 'Sąsiad zza ściany';
/* zwraca: 0 = nic, 1 = zużyta siła, 'karcer' = dzień stracony, 'wolny' = ucieczka */
export async function sprawy() {
  const F = fl(),
    k = F.krata || 0,
    br = F.brzeszczot,
    tani = s().znaj?.rysiek === 1;
  const r = await ask('Pod celą', 'Po apelu więzienie zaczyna rozmawiać. Rurą, okruszkiem, kawałkiem papieru.', [
    { t: 'Postukaj w rurę', s: F.stuk ? 'sąsiad już cię zna' : 'ktoś za ścianą odpowiada', off: F.stuk },
    { t: 'Przechowaj gryps podczas kipiszu', s: !F.stuk ? 'najpierw musi ci ktoś zaufać' : F.gryps ? 'zrobione' : 'wpadka to karcer', off: !F.stuk || F.gryps },
    {
      t: k > 2 ? 'Wyjdź przez okno' : `Piłuj kratę, noc ${k + 1} z 3`,
      s:
        k > 2
          ? 'dziś w nocy; będą cię szukać'
          : br
            ? 'brzeszczot masz w sienniku'
            : tani
              ? 'Rysiek zapiecze brzeszczot w chlebie'
              : 'brzeszczot w bochenku, 40 zł',
      off: k < 3 && !br && !tani && s().money < 40
    },
    'Połóż się'
  ]);
  if (r === 3) return 0;
  if (r === 0) {
    if (!(await stuk(lvl('wlam')))) {
      toast('Rura milknie. Klawisz stoi pod drzwiami dłużej niż zwykle', 4500);
      return 1;
    }
    F.stuk = 1;
    xp('wlam', 14);
    await ask(SAS, 'Stukasz czysto. Mam list do siostry i nie mam rąk po tamtej stronie muru. Pomyśl o tym.', ['Pomyślę']);
    return 1;
  }
  if (r === 1) {
    await ask(SAS, 'Idzie rurą na nitce. Nie czytaj przy świetle. Nogaj robi kipisz o czwartej.', ['Mam go']);
    if (!(await kipisz(lvl('skr')))) {
      Z().glod = Math.max(5, Z().glod - 25);
      Z().sen = Math.max(5, Z().sen - 25);
      await ask('Klawisz Nogaj', 'Papier. A regulamin mówi o papierze jedno zdanie. Do karceru.', ['Wstań'], { o: C.KLAW });
      return 'karcer';
    }
    F.gryps = 1;
    xp('skr', 20);
    toast('Gryps został u ciebie. Po wyjściu zanieś go pod dworzec', 5000);
    return 1;
  }
  if (k > 2) {
    if ((await ask('Okno', 'Pręt trzyma się na włosku. Za murem pada, a na wieży zmienia się wachta.', ['Idę', 'Jeszcze nie'])) === 1) return 0;
    F.krata = 0;
    F.brzeszczot = 0;
    xp('skr', 30);
    return 'wolny';
  }
  if (!br) {
    if (!tani) cash(-40, 'brzeszczot w chlebie');
    F.brzeszczot = 1;
  }
  if (!(await krata(lvl('wlam')))) {
    F.brzeszczot = 0;
    F.krata = Math.max(0, k - 1);
    await ask('Klawisz Nogaj', 'Zgrzyta tu coś. Brzeszczot poproszę. I siennik pod drugą ścianę.', ['Oddaj'], { o: C.KLAW });
    return 1;
  }
  F.krata = k + 1;
  xp('wlam', 16);
  toast(F.krata > 2 ? 'Pręt puścił. Trzyma go już tylko chleb zmieszany z sadzą' : 'Szczelina zaklejona chlebem i sadzą. Do rana nie widać', 5000);
  return 1;
}
export function setupCela() {
  const d = W.places.dworzec.door,
    [x, z] = W.nearFree(d.x + 5, d.z + 4, 0.5),
    M = { o: { woman: 1, coat: '#3f4652', hat: 'chusta', scarf: '#8a8674', age: 0.35 }, name: 'Siostra więźnia' };
  G.spots.push({
    x,
    z,
    r: 2.6,
    label: 'Oddaj gryps',
    icon: 'G',
    ic: '#f0e6c8',
    name: 'Gryps: siostra przy dworcu',
    when: () => fl().gryps === 1 && !G.job && !G.areszt,
    fn: async () => {
      try {
        const r = await ask(
          M.name,
          'Od pół roku nie przyszło nic oprócz zwrotów. Ma pan coś dla mnie?',
          [
            { t: 'Oddaj gryps, nie czytając' },
            { t: 'Oddaj i weź pieniądze za drogę', s: '80 zł' },
            { t: 'Powiedz, że nic nie masz', s: 'kapitan da za niego 200 zł' }
          ],
          M
        );
        fl().gryps = 2 + r;
        if (r === 0) {
          town(6);
          xp('gadka', 15);
          give('papierosy', 3);
          await ask(M.name, 'Napisał, że mu ciepło. Zawsze kłamał w tę samą stronę. Niech pan weźmie chociaż papierosy.', ['Do widzenia'], M);
        }
        if (r === 1) {
          cash(80, 'za drogę');
          town(2);
          await ask(M.name, 'Miałam na węgiel. List grzeje dłużej.', ['Schowaj pieniądze'], M);
        }
        if (r === 2) {
          cash(200, 'kapitan');
          town(-6);
          toast('Koperta zostaje na komendzie. Następnego dnia w celi obok jest cicho', 5000);
        }
        C.save();
      } catch {}
    }
  });
}
