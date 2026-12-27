// Pad (PlayStation, Xbox i zgodne) przez Gamepad API. Udaje klawisze, więc działa też w menu, rozmowach i minigrach; gałki idą płynnie przez G.an i G.gaz.
import * as C from './core.js';
import { ui, $, toast } from './ui.js';
import * as Snd from './audio.js';
const { G, clamp } = C,
  D = document,
  /* numery przycisków w układzie „standard” */
  [X, O, KW, TR, L1, R1, L2, R2, SHARE, OPT, L3, R3, GORA, DOL, LEWO, PRAWO, , TOUCH] = Array(18).keys(),
  PIESZO = {
    [X]: 'KeyE',
    [O]: 'ControlLeft',
    [KW]: 'KeyF',
    [TR]: 'Space',
    [L1]: 'KeyG',
    [R1]: 'KeyV',
    [L2]: 'KeyQ',
    [R2]: 'ShiftLeft',
    [R3]: 'KeyR',
    [PRAWO]: 'KeyC'
  },
  AUTO = { [X]: 'KeyE', [O]: 'KeyL', [KW]: 'KeyF', [TR]: 'Space', [L1]: 'KeyZ', [R1]: 'KeyX', [R3]: 'KeyC', [LEWO]: 'KeyN', [PRAWO]: 'KeyK' },
  ZAWSZE = { [SHARE]: 'KeyJ', [OPT]: 'Escape', [GORA]: 'KeyM', [DOL]: 'KeyI', [LEWO]: 'KeyB', [TOUCH]: 'KeyM' },
  APARAT = { [X]: 'Space', [R2]: 'Space', [O]: 'KeyC', [PRAWO]: 'KeyC' },
  FOTO = { [X]: 'Space', [R2]: 'KeyE', [L2]: 'KeyQ', [O]: 'Escape', [OPT]: 'Escape' },
  STRZ = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'],
  RUCH = ['KeyW', 'KeyS', 'KeyA', 'KeyD'];
let ps = 1,
  jest = 0,
  uzyty = 0,
  tb = [],
  bieg = 0,
  ruch = 0,
  last = 0,
  trz = {},
  kursor = null,
  kx = 0,
  ky = 0,
  kw = 0,
  pow = {},
  zero = null,
  gora = null,
  ws = 0;
const n = i => (ps ? { [X]: '✕', [O]: '○', [KW]: '□', [TR]: '△' } : { [X]: 'A', [O]: 'B', [KW]: 'X', [TR]: 'Y' })[i];
/* znak przycisku „Akcja” do podpowiedzi albo null, gdy gra klawiatura */
G.padE = () => (uzyty ? n(X) : null);
/* „klawisz I” z podpowiedzi po padowemu */
G.padNaz = a => {
  const z = {
    E: n(X),
    Ctrl: n(O),
    F: n(KW),
    I: 'krzyżak w dół',
    M: 'krzyżak w górę',
    B: 'krzyżak w lewo',
    C: 'krzyżak w prawo',
    G: ps ? 'L1' : 'LB',
    V: ps ? 'R1' : 'RB',
    Q: ps ? 'L2' : 'LT'
  };
  return a.replace(/^(klawisz\S* )?(\S+)$/, (w, _, k) => z[k] || w);
};
const ev = (t, code) => {
  const key = code === 'Space' ? ' ' : code.startsWith('Key') ? code[3].toLowerCase() : code;
  (D.activeElement && D.activeElement !== D.body ? D.activeElement : D.body).dispatchEvent(
    new KeyboardEvent(t, { code, key, bubbles: true, cancelable: true })
  );
};
/* trzymany przycisk pamięta, który klawisz wcisnął: puszcza ten sam, choćby w międzyczasie otworzyło się menu */
const wcisk = (id, code) => {
  if (trz[id]) ev('keyup', trz[id]);
  trz[id] = code;
  ev('keydown', code);
};
const pusc = id => {
  if (!trz[id]) return;
  ev('keyup', trz[id]);
  delete trz[id];
};
const stuk = code => {
  ev('keydown', code);
  ev('keyup', code);
};
const widac = e => !e.disabled && !e.hidden && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
const szczyt = () => {
  const d = $('#dlg');
  if (d?.classList.contains('on')) return d;
  return [...D.querySelectorAll('.modal')].at(-1) || (G.on ? null : $('#title'));
};
const guziki = t => [...t.querySelectorAll('button,select,input,a[href]')].filter(widac);
/* najbliższy przycisk w stronę (dx, dy) */
function dalej(t, dx, dy) {
  const L = guziki(t),
    a = D.activeElement;
  if (!L.length) return;
  if (!L.includes(a)) return wybierz(najblizszy(L, zero) || L.find(e => e.matches('.op,#play')) || L[0]);
  if (dx && a.tagName === 'SELECT') {
    a.selectedIndex = clamp(a.selectedIndex + dx, 0, a.options.length - 1);
    a.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }
  if (dx && a.type === 'range') {
    dx > 0 ? a.stepUp() : a.stepDown();
    for (const q of ['input', 'change']) a.dispatchEvent(new Event(q, { bubbles: true }));
    return;
  }
  const r = a.getBoundingClientRect();
  let b = null,
    bd = 1e9;
  for (const e of L) {
    if (e === a) continue;
    const q = e.getBoundingClientRect(),
      w = dy ? (dy > 0 ? q.top - r.bottom : r.top - q.bottom) : dx > 0 ? q.left - r.right : r.left - q.right;
    if (w < -4) continue;
    const bok = dy ? Math.max(0, q.left - r.right, r.left - q.right) : Math.max(0, q.top - r.bottom, r.top - q.bottom),
      sr = dy ? Math.abs(q.left - r.left) : Math.abs(q.top - r.top),
      d = Math.max(0, w) + bok * 3 + sr * 0.05;
    if (d < bd) {
      bd = d;
      b = e;
    }
  }
  if (b) wybierz(b);
}
const najblizszy = (L, p) => p && L.reduce((b, e) => (odl(e, p) < odl(b, p) ? e : b), L[0]);
const odl = (e, p) => {
  const r = e.getBoundingClientRect();
  return Math.hypot(r.left - p[0], r.top - p[1]);
};
function wybierz(e) {
  e.focus({ preventScroll: true });
  e.scrollIntoView({ block: 'nearest' });
  const r = e.getBoundingClientRect();
  zero = [r.left, r.top];
}
/* ---------- kursor pod prawą gałką: mapa i minigry myszą ---------- */
const mysz = (t, w) => {
  const e = D.elementFromPoint(kx, ky);
  if (!e || e.id === 'c') return;
  const o = {
    clientX: kx,
    clientY: ky,
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    pointerType: 'mouse',
    isPrimary: true,
    button: t === 'pointermove' ? -1 : 0,
    buttons: w ? 1 : 0
  };
  e.dispatchEvent(t === 'click' ? new MouseEvent(t, o) : new PointerEvent(t, o));
};
function pokaz(v) {
  if (v === kw) return;
  if (v && !kursor) {
    kursor = D.createElement('div');
    kursor.id = 'padk';
    D.body.append(kursor);
  }
  if (kw && !v && trz.mysz) {
    trz.mysz = 0;
    mysz('pointerup', 0);
  }
  kw = v;
  kursor?.classList.toggle('on', !!v);
}
/* ---------- odczyt ---------- */
const osie = (x, y) => {
  const r = Math.hypot(x, y),
    m = clamp((r - 0.17) / 0.78, 0, 1);
  return m ? [(x / r) * m, (y / r) * m, m] : [0, 0, 0];
};
/* kierunek trzymany dłużej powtarza się jak na klawiaturze */
const powt = (k, v, t) => {
  if (!v) {
    pow[k] = 0;
    return 0;
  }
  if (!pow[k]) {
    pow[k] = t + 380;
    return 1;
  }
  if (t < pow[k]) return 0;
  pow[k] = t + 110;
  return 1;
};
const stoj = () => {
  if (!ruch) return;
  ruch = 0;
  G.an = null;
  for (const k of RUCH) G.keys[k] = 0;
};
const puscWszystko = () => {
  for (const k in trz) k === 'mysz' ? pokaz(0) : pusc(k);
  trz = {};
  stoj();
  G.gaz = 0;
  if (bieg) G.keys.ShiftRight = 0;
  bieg = 0;
};
function pady() {
  try {
    return [...navigator.getGamepads()].filter(p => p?.connected && p.mapping === 'standard');
  } catch {
    return [];
  }
}
function krok(t) {
  if (!jest) return;
  requestAnimationFrame(krok);
  const dt = Math.min(0.05, (t - last) / 1000 || 0);
  last = t;
  const P = pady();
  if (!P.length) return;
  const p = P.find(q => q.buttons.some(b => b.pressed) || q.axes.some(a => Math.abs(a) > 0.3)) || P[0],
    b = p.buttons.map(q => q.pressed || q.value > 0.4),
    now = i => b[i] && !tb[i],
    off = i => !b[i] && tb[i],
    [lx, ly, lm] = osie(p.axes[0], p.axes[1]),
    [rx, ry, rm] = osie(p.axes[2], p.axes[3]),
    ile = b.length;
  if (!uzyty && (b.includes(true) || lm || rm)) {
    uzyty = 1;
    ps = !/xbox|xinput|045e/i.test(p.id);
    D.body.classList.add('zpadem');
  }
  for (let i = 0; i < ile; i++) if (off(i)) pusc('b' + i);
  const g = szczyt();
  if (g !== gora) {
    gora = g;
    zero = null;
    pokaz(0);
  }
  const foto = !!G.foto && !g;
  if (g) menu(g, b, now, off, lx, ly, rx, ry, rm, dt, t);
  else {
    pokaz(0);
    if (foto || (G.on && ui.open) || G.kino) {
      /* tryb foto, komiks albo przerywnik */
      stoj();
      const M = foto ? FOTO : { [X]: 'Enter', [O]: 'Escape', [OPT]: 'Escape' };
      for (const i in M) if (now(i)) wcisk('b' + i, M[i]);
      if (foto) {
        [ly < -0.4, ly > 0.4, lx < -0.4, lx > 0.4].forEach((v, i) => {
          const k = 'r' + i;
          if (v && !trz[k]) wcisk(k, RUCH[i]);
          else if (!v) pusc(k);
        });
        if (rm) G.fotoObrot?.(rx * dt * 1.5, ry * dt * 1.1);
      }
    } else if (G.on) gra(b, now, lx, ly, lm, rx, ry, rm, dt, p);
  }
  if (!foto) for (let i = 0; i < 4; i++) pusc('r' + i);
  /* drgania przy stłuczce i ciosie */
  const s = G.shake || 0;
  if (uzyty && G.on && s > ws + 0.04)
    p.vibrationActuator
      ?.playEffect?.('dual-rumble', { duration: 120 + s * 400, strongMagnitude: clamp(s * 1.8, 0.2, 1), weakMagnitude: clamp(s, 0.1, 0.7) })
      ?.catch?.(() => {});
  ws = s;
  tb = b;
}
function gra(b, now, lx, ly, lm, rx, ry, rm, dt, p) {
  const c = G.p.car,
    M = G.photo ? APARAT : { ...ZAWSZE, ...(c ? AUTO : PIESZO) };
  for (const i in M) if (now(i)) wcisk('b' + i, M[i]);
  if (ui.open) return;
  G.gaz = c ? (p.buttons[R2]?.value || 0) - (p.buttons[L2]?.value || 0) : 0;
  if (Math.abs(G.gaz) < 0.06) G.gaz = 0;
  if (rm) {
    const w = G.photo ? G.photo.fov / 70 : 1;
    G.camYaw -= rx * Math.abs(rx) * dt * 3.4 * w;
    G.camP = clamp(G.camP + ry * Math.abs(ry) * dt * 2 * w, G.photo ? -0.9 : -0.12, 1.15);
    G.lookT = G.time;
  }
  if (G.photo) {
    if (b[GORA] || b[DOL]) G.photo.fov = clamp(G.photo.fov + (b[DOL] ? 30 : -30) * dt, 14, 55);
    return stoj();
  }
  if (G.cine || G.dying) return stoj();
  if (now(L3) && !c) bieg = bieg ? 0 : 1;
  if (!lm) {
    if (bieg && ruch) bieg = 0;
    stoj();
  } else {
    ruch = 1;
    const x = lx / lm,
      y = -ly / lm;
    G.an = c ? { x: Math.sign(lx), y: 0, m: Math.abs(lx) } : { x, y, m: lm };
    [y > 0.42, y < -0.42, x < -0.42, x > 0.42].forEach((v, i) => (G.keys[RUCH[i]] = !c && v ? 1 : 0));
  }
  if (bieg || G.keys.ShiftRight === 'pad') G.keys.ShiftRight = bieg && !c ? 'pad' : 0;
}
function menu(g, b, now, off, lx, ly, rx, ry, rm, dt, t) {
  stoj();
  G.gaz = 0;
  const mini = !!g.querySelector('.mini'),
    dlg = g.id === 'dlg',
    pl = g.querySelector('.sheet canvas'),
    mapa = !mini && !!pl?.onpointerdown,
    K = [b[GORA], b[DOL], b[LEWO], b[PRAWO]],
    S = [ly < -0.55, ly > 0.55, lx < -0.55, lx > 0.55];
  if (mini) {
    /* minigra: strzałki trzymane, a do tego A S D dla gry w rytm */
    for (let i = 0; i < 4; i++) {
      const v = K[i] || S[i];
      if (v && !trz['s' + i]) {
        wcisk('s' + i, STRZ[i]);
        if (i) stuk(['', 'KeyS', 'KeyA', 'KeyD'][i]);
      } else if (!v) pusc('s' + i);
    }
  } else {
    for (let i = 0; i < 4; i++) pusc('s' + i);
    for (let i = 0; i < 4; i++) {
      if (powt('k' + i, K[i] || (!mapa && S[i]), t)) {
        pokaz(0);
        if (dlg) i < 2 && stuk(STRZ[i]);
        else dalej(g, [0, 0, -1, 1][i], [-1, 1, 0, 0][i]);
      }
      if (mapa && powt('m' + i, S[i], t)) stuk(STRZ[i]);
    }
    const T = [...g.querySelectorAll('.tabs button')];
    if (mapa) {
      if (now(R2) && !kw) stuk('Equal');
      if (now(L2)) stuk('Minus');
    }
    if (T.length && (now(L1) || now(R1))) {
      const i = T.findIndex(q => q.classList.contains('on'));
      const q = T[(i + (b[R1] ? 1 : -1) + T.length) % T.length];
      q.click();
      wybierz(q);
    }
  }
  if ((mini || mapa) && rm) {
    if (!kw) {
      const r = pl?.getBoundingClientRect();
      kx = r ? r.left + r.width / 2 : innerWidth / 2;
      ky = r ? r.top + r.height / 2 : innerHeight / 2;
      pokaz(1);
    }
    kx = clamp(kx + rx * Math.abs(rx) * dt * 1100, 2, innerWidth - 2);
    ky = clamp(ky + ry * Math.abs(ry) * dt * 1100, 2, innerHeight - 2);
    kursor.style.transform = `translate(${kx}px,${ky}px)`;
    mysz('pointermove', trz.mysz);
  } else if (rm) {
    const q = [g.querySelector('.b'), g.querySelector('.sheet'), g].find(e => e && e.scrollHeight > e.clientHeight + 4);
    if (q) q.scrollTop += ry * dt * 900;
  }
  if (kw && (now(R2) || (now(X) && !mini))) {
    trz.mysz = 1;
    mysz('pointerdown', 1);
  } else if (trz.mysz && !b[R2] && !(b[X] && !mini)) {
    trz.mysz = 0;
    mysz('pointerup', 0);
    mysz('click', 0);
  } else if (now(X)) {
    if (dlg) wcisk('b' + X, 'Enter');
    else if (mini) wcisk('b' + X, 'Space');
    else {
      const L = guziki(g),
        a = D.activeElement;
      if (L.includes(a)) {
        const id = a.id;
        a.click();
        if (id === 'play' || id === 'newg') dzwiek();
        /* po przerysowaniu menu zaznaczenie zostaje w tym samym miejscu */
        requestAnimationFrame(() => {
          if (szczyt() === g && !g.contains(D.activeElement)) {
            const q = najblizszy(guziki(g), zero);
            q && wybierz(q);
          }
        });
      } else if (L.length) wybierz(L.find(e => e.matches('.op,#play')) || L[0]);
    }
  }
  if ((now(O) || now(OPT)) && !dlg && G.on) {
    const x = g.querySelector('.x');
    ev('keydown', 'Escape');
    ev('keyup', 'Escape');
    if (g.isConnected && x) x.click();
  }
}
/* przeglądarka nie uznaje pada za kliknięcie, więc bez myszy albo klawisza nie włączy dźwięku */
function dzwiek() {
  if (navigator.userActivation?.hasBeenActive !== false) return;
  setTimeout(() => toast('Żeby włączyć dźwięk, kliknij raz myszą albo naciśnij dowolny klawisz', 7000), 1500);
}
export const opisPada = () => {
  const o = (k, t) => `<b>${k}</b> ${t}`;
  return `<h3>Pad</h3><p>PlayStation albo Xbox, po kablu lub Bluetooth. Podłącz i naciśnij dowolny przycisk.</p><p>${[
    o('lewa gałka', 'ruch'),
    o('prawa gałka', 'kamera'),
    o(n(X), 'akcja, w menu wybór'),
    o(n(O), 'skradanie, w menu wstecz'),
    o(n(KW), 'cios'),
    o(n(TR), 'skok'),
    o(ps ? 'R2' : 'RT', 'bieg (albo wciśnij lewą gałkę)'),
    o(ps ? 'L2' : 'LT', 'garda'),
    o(ps ? 'R1' : 'RB', 'strzał'),
    o(ps ? 'L1' : 'LB', 'butelka'),
    o('wciśnięta prawa gałka', 'zwolnienie czasu'),
    o('krzyżak', 'w górę mapa, w dół ekwipunek, w lewo dziennik, w prawo aparat'),
    o(ps ? 'Options' : 'Menu', 'menu'),
    o(ps ? 'Share' : 'View', 'przyjmij zlecenie')
  ].join(', ')}.</p><p><b>W aucie:</b> ${[
    o(ps ? 'R2' : 'RT', 'gaz'),
    o(ps ? 'L2' : 'LT', 'hamulec i wsteczny'),
    o(n(TR), 'ręczny'),
    o(n(X), 'wysiadanie'),
    o(n(KW), 'klakson'),
    o(n(O), 'światła'),
    o(ps ? 'L1 R1' : 'LB RB', 'kierunkowskazy'),
    o('wciśnięta prawa gałka', 'zmiana kamery'),
    o('krzyżak', 'w lewo radio, w prawo kogut')
  ].join(', ')}.</p><p><b>Na mapie i w minigrach</b> prawa gałka prowadzi kursor, a <b>${ps ? 'R2' : 'RT'}</b> klika.</p>`;
};
export function setupPad() {
  const wlacz = () => {
    const P = pady();
    if (!P.length || jest) return;
    jest = 1;
    ps = !/xbox|xinput|045e/i.test(P[0].id);
    toast('Pad podłączony. Lista przycisków: Menu, „Sterowanie”', 5000);
    requestAnimationFrame(krok);
  };
  addEventListener('gamepadconnected', e => {
    if (e.gamepad && e.gamepad.mapping !== 'standard') toast('Ta przeglądarka nie rozpoznaje układu tego pada. Spróbuj w Chrome, Edge albo Safari', 7000);
    wlacz();
  });
  addEventListener('gamepaddisconnected', () => {
    if (!jest || pady().length) return;
    jest = 0;
    uzyty = 0;
    tb = [];
    pokaz(0);
    puscWszystko();
    D.body.classList.remove('zpadem');
    toast('Pad odłączony');
  });
  addEventListener('blur', () => jest && puscWszystko());
  /* klawiatura i mysz wracają do głosu, gdy tylko ktoś ich dotknie */
  for (const q of ['keydown', 'pointerdown'])
    addEventListener(
      q,
      e => {
        if (!e.isTrusted) return;
        if (G.on) Snd.start();
        if (!uzyty) return;
        uzyty = 0;
        pokaz(0);
        D.body.classList.remove('zpadem');
      },
      true
    );
  wlacz();
}
