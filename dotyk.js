// Sterowanie telefonem: gałka pod lewym kciukiem tam, gdzie dotkniesz, płynny kierunek i tempo, przyciski w łuku pod prawym. W aucie gałka to też gaz i hamulec.
import * as C from './core.js';
import { ui, $ } from './ui.js';
const { G, clamp } = C,
  D = document,
  RG = 54,
  KL = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
let gal = null,
  str = null,
  id = null,
  x0 = 0,
  y0 = 0,
  t0 = 0,
  rusz = 0,
  bieg = 0;
const tel = () => D.body.classList.contains('zgalka');
/* G.an: kierunek gałki x (prawo), y (przód), m 0..1; klawisze W A S D zostają jako przybliżenie dla dachów i krawędzi */
function ustaw(dx, dy) {
  const r = Math.hypot(dx, dy),
    m = clamp((r - 7) / (RG - 7), 0, 1),
    k = Math.min(1, RG / (r || 1));
  gal.firstChild.style.transform = `translate(${dx * k}px,${dy * k}px)`;
  const x = r ? dx / r : 0,
    y = r ? -dy / r : 0,
    c = G.p.car;
  bieg = c ? 0 : r > RG * 1.12 || (bieg && r > RG * 0.85) ? 1 : 0;
  gal.classList.toggle('bieg', !!bieg);
  G.an = m > 0 ? { x, y, m } : null;
  G.keys.KeyW = !c && m && y > 0.42 ? 1 : 0;
  G.keys.KeyS = !c && m && y < -0.42 ? 1 : 0;
  G.keys.KeyA = !c && m && x < -0.42 ? 1 : 0;
  G.keys.KeyD = !c && m && x > 0.42 ? 1 : 0;
  G.keys.ShiftRight = bieg;
}
export function puscGalke() {
  if (id === null && !G.an) return;
  id = null;
  G.an = null;
  bieg = 0;
  for (const k of KL) G.keys[k] = 0;
  G.keys.ShiftRight = 0;
  if (gal) {
    gal.firstChild.style.transform = '';
    gal.style.left = gal.style.top = gal.style.bottom = '';
    gal.classList.remove('trzyma', 'bieg');
  }
}
/* stuknięcie w lewej strefie idzie dalej: w to, co leży pod spodem */
function przepusc(x, y) {
  str.style.pointerEvents = 'none';
  const e = D.elementFromPoint(x, y);
  str.style.pointerEvents = '';
  if (e?.id === 'c') G.stuk?.(x, y);
  else e?.click?.();
}
export function setupDotyk() {
  str = D.createElement('div');
  str.id = 'strefa';
  gal = D.createElement('div');
  gal.id = 'galka';
  gal.innerHTML = '<i></i>';
  D.body.append(str, gal);
  str.addEventListener('pointerdown', e => {
    if (id !== null || ui.open || !G.on) return;
    e.preventDefault();
    id = e.pointerId;
    try {
      str.setPointerCapture(id);
    } catch {}
    x0 = clamp(e.clientX, 62, innerWidth);
    y0 = clamp(e.clientY, 0, innerHeight - 62);
    if (Math.hypot(x0 - e.clientX, y0 - e.clientY) > 0) {
      x0 = (x0 + e.clientX) / 2;
      y0 = (y0 + e.clientY) / 2;
    }
    t0 = performance.now();
    rusz = 0;
  });
  str.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - x0,
      dy = e.clientY - y0;
    if (!rusz) {
      if (Math.hypot(dx, dy) < 8) return;
      rusz = 1;
      G.p.path = [];
      gal.style.left = x0 - 65 + 'px';
      gal.style.top = y0 - 65 + 'px';
      gal.style.bottom = 'auto';
      gal.classList.add('trzyma');
    }
    ustaw(dx, dy);
  });
  const up = e => {
    if (e.pointerId !== id) return;
    const st = !rusz && e.type === 'pointerup' && performance.now() - t0 < 350;
    puscGalke();
    if (st) przepusc(e.clientX, e.clientY);
  };
  str.addEventListener('pointerup', up);
  str.addEventListener('pointercancel', up);
  str.addEventListener('contextmenu', e => e.preventDefault());
  /* każdy palec gra osobno: przeglądarka nie dostaje szansy zrobić z dwóch palców powiększania strony i przerwać dotyku */
  const stop = e => e.cancelable && e.preventDefault();
  for (const e of [str, $('#touch'), $('#c')]) for (const t of ['touchstart', 'touchmove']) e.addEventListener(t, stop, { passive: false });
  for (const t of ['gesturestart', 'gesturechange']) D.addEventListener(t, stop, { passive: false });
  D.addEventListener('touchmove', e => e.touches.length > 1 && !ui.open && stop(e), { passive: false });
  /* drugi palec nie daje kliknięcia, więc pozostałe przyciski naciska się tutaj */
  const dru = new Map();
  D.addEventListener('pointerdown', e => {
    const b = e.pointerType === 'touch' && !e.isPrimary && e.target.closest?.('button');
    if (b && !b.closest('#touch,#prompt')) dru.set(e.pointerId, b);
  });
  D.addEventListener('pointerup', e => {
    const b = dru.get(e.pointerId);
    dru.delete(e.pointerId);
    if (b && b === D.elementFromPoint(e.clientX, e.clientY)?.closest('button')) b.click();
  });
  D.addEventListener('pointercancel', e => dru.delete(e.pointerId));
  /* przyciski działają od dotknięcia, także gdy drugi palec trzyma gałkę (przeglądarka nie wysyła wtedy kliknięć) */
  for (const b of D.querySelectorAll('#touch button')) {
    b.addEventListener('contextmenu', e => e.preventDefault());
    const h = b.dataset.h,
      k = b.dataset.k;
    if (h) {
      b.onpointerdown = e => {
        if (ui.open) return;
        try {
          b.setPointerCapture(e.pointerId);
        } catch {}
        G.keys[h] = 1;
        b.classList.add('wc');
      };
      b.onpointerup =
        b.onpointercancel =
        b.onlostpointercapture =
          () => {
            G.keys[h] = 0;
            b.classList.remove('wc');
          };
      b.onpointerleave = null;
    } else if (k) {
      let bylo = 0;
      b.onpointerdown = e => {
        if (e.pointerType === 'mouse' || ui.open) return;
        bylo = performance.now();
        b.classList.add('wc');
        setTimeout(() => b.classList.remove('wc'), 130);
        C.klawisz(k);
      };
      b.onclick = () => {
        if (performance.now() - bylo < 900 || ui.open) return;
        C.klawisz(k);
      };
    }
  }
  const pr = $('#prompt');
  let pt = null;
  pr.addEventListener('pointerdown', e => {
    pt = e.pointerType === 'mouse' ? null : e.target.closest('button');
  });
  pr.addEventListener('pointerup', e => {
    if (pt && pt === e.target.closest('button')) {
      const b = pt;
      pt = null;
      b.click();
      b.onclick = null;
      pr._ = null;
    }
  });
  /* menu zwinięte do dwóch przycisków */
  const mn = $('#menu'),
    w = D.createElement('button');
  w.id = 'wiecej';
  w.textContent = 'Więcej';
  mn.append(w);
  w.onclick = e => {
    e.stopPropagation();
    mn.classList.toggle('otw');
    w.textContent = mn.classList.contains('otw') ? 'Zwiń' : 'Więcej';
  };
  mn.addEventListener('click', e => {
    if (e.target !== w) {
      mn.classList.remove('otw');
      w.textContent = 'Więcej';
    }
  });
  const old = G.each;
  let q = 0;
  G.each = dt => {
    old?.(dt);
    if (!tel()) return;
    if (ui.open || G.cine || G.photo || G.dying) puscGalke();
    if ((q -= dt) > 0) return;
    q = 0.2;
    const B = D.body.classList,
      p = G.p;
    B.toggle('zbron', !!G.maBron?.());
    B.toggle('zakc', !!C.candidates()[0]);
    B.toggle('zcr', !!p.cr);
  };
  addEventListener('blur', puscGalke);
  D.addEventListener('visibilitychange', puscGalke);
}
