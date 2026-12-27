// Tryb foto (P) i album w przeglądarce (IndexedDB). Świat stoi, kamera krąży; co lepsze dzwony zapisują się same.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { $, ui, toast, modal } from './ui.js';
import { S } from './audio.js';
const { G, clamp } = C,
  MAX = 48,
  AUTO = 14;
let db = null;
const PAM = [];
const otworz = () =>
  (db ||= new Promise((r, x) => {
    const q = indexedDB.open('wolow-album', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('z', { keyPath: 'id' });
    q.onsuccess = () => r(q.result);
    q.onerror = () => x(q.error);
  }));
const tx = async (m, f) => {
  try {
    const d = await otworz();
    return await new Promise((r, x) => {
      const t = d.transaction('z', m),
        q = f(t.objectStore('z'));
      t.oncomplete = () => r(q?.result);
      t.onerror = () => x(t.error);
    });
  } catch {
    return null;
  }
};
export const lista = async () => ((await tx('readonly', o => o.getAll())) || PAM).slice().sort((a, b) => b.id - a.id);
async function zapisz(z) {
  const L = await lista(),
    A = L.filter(q => q.auto);
  if (z.auto && A.length >= AUTO) await usun(A.at(-1).id);
  if (L.length >= MAX) {
    const st = L.filter(q => !q.ulub).at(-1);
    if (st) await usun(st.id);
  }
  if ((await tx('readwrite', o => o.put(z))) === null && !db_ok) PAM.push(z);
}
let db_ok = 0;
otworz()
  .then(() => {
    db_ok = 1;
  })
  .catch(() => {});
const usun = async id => {
  await tx('readwrite', o => o.delete(id));
  const i = PAM.findIndex(q => q.id === id);
  if (i >= 0) PAM.splice(i, 1);
};
const FIL = { kolor: 'Kolor', noir: 'Noir', sepia: 'Sepia', zimny: 'Zimny druk' };
function filtr(cv, f) {
  if (f === 'kolor') return cv;
  const x = cv.getContext('2d'),
    I = x.getImageData(0, 0, cv.width, cv.height),
    d = I.data;
  for (let i = 0; i < d.length; i += 4) {
    let g = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    if (f === 'noir') {
      g = 255 * clamp((g / 255 - 0.5) * 1.45 + 0.5, 0, 1);
      d[i] = d[i + 1] = d[i + 2] = g;
    } else if (f === 'sepia') {
      d[i] = g * 1.08 + 14;
      d[i + 1] = g * 0.92 + 6;
      d[i + 2] = g * 0.7;
    } else {
      d[i] = g * 0.8;
      d[i + 1] = g * 0.95 + 4;
      d[i + 2] = g * 1.12 + 10;
    }
  }
  x.putImageData(I, 0, 0);
  return cv;
}
function kadr(w, h, f) {
  C.render();
  const el = C.R.domElement,
    c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const A = el.width / el.height,
    B = w / h;
  let sw = el.width,
    sh = el.height;
  if (A > B) sw = sh * B;
  else sh = sw / B;
  c.getContext('2d').drawImage(el, (el.width - sw) / 2, (el.height - sh) / 2, sw, sh, 0, 0, w, h);
  return filtr(c, f);
}
const podpis = () => `Wołów, dzień ${C.s.day}, ${String((C.s.t / 60) | 0).padStart(2, '0')}:${String((C.s.t % 60) | 0).padStart(2, '0')}`;
let ost = -99;
G.autofoto = (t, k = 1) => {
  if (G.bot || !G.on || G.foto || G.time - ost < 40) return;
  ost = G.time;
  setTimeout(() => {
    if (ui.open || !G.on) return;
    try {
      zapisz({ id: Date.now(), auto: 1, t, p: podpis(), src: kadr(800, 450, 'noir').toDataURL('image/jpeg', 0.8) });
      if (k) toast('W albumie: ' + t, 2600);
    } catch {}
  }, 160);
};

let F = null;
const kl = {};
export function tryb() {
  if (F) return zamknij();
  if (ui.open || !G.on || G.photo) return;
  const p = G.p,
    c = p.car;
  F = { yaw: G.camYaw, pit: clamp(G.camP, -0.2, 1), d: c ? 7 : 3.6, fov: 50, x: p.x, y: (p.y || 0) + 1.3, z: p.z, rol: 0, f: 'noir', ja: 1 };
  G.foto = 1;
  ui.open++;
  G.cineF = G.cine;
  G.cine = cam => {
    const v = 0.09;
    if (kl.KeyW || kl.ArrowUp) {
      F.x -= Math.sin(F.yaw) * v;
      F.z -= Math.cos(F.yaw) * v;
    }
    if (kl.KeyS || kl.ArrowDown) {
      F.x += Math.sin(F.yaw) * v;
      F.z += Math.cos(F.yaw) * v;
    }
    if (kl.KeyA || kl.ArrowLeft) {
      F.x -= Math.cos(F.yaw) * v;
      F.z += Math.sin(F.yaw) * v;
    }
    if (kl.KeyD || kl.ArrowRight) {
      F.x += Math.cos(F.yaw) * v;
      F.z -= Math.sin(F.yaw) * v;
    }
    if (kl.KeyE) F.y += v;
    if (kl.KeyQ) F.y -= v;
    const l = Math.hypot(F.x - p.x, F.z - p.z);
    if (l > 16) {
      F.x = p.x + ((F.x - p.x) * 16) / l;
      F.z = p.z + ((F.z - p.z) * 16) / l;
    }
    F.y = clamp(F.y, 0.3, (p.y || 0) + 14);
    let D = F.d;
    const cq = Math.cos(F.pit),
      sq = Math.sin(F.pit);
    for (let t = 0.3; t <= F.d; t += 0.2) {
      const x = F.x + Math.sin(F.yaw) * cq * t,
        z = F.z + Math.cos(F.yaw) * cq * t,
        y = F.y + sq * t;
      if (W.solidAt(x, z) > y - 0.2) {
        D = Math.max(0.4, t - 0.3);
        break;
      }
    }
    cam.fov = F.fov;
    cam.up.set(Math.sin(F.rol) * Math.cos(F.yaw), Math.cos(F.rol), -Math.sin(F.rol) * Math.sin(F.yaw));
    cam.updateProjectionMatrix();
    cam.position.set(F.x + Math.sin(F.yaw) * cq * D, Math.max(0.15, F.y + sq * D), F.z + Math.cos(F.yaw) * cq * D);
    cam.lookAt(F.x, F.y, F.z);
  };
  const o = document.createElement('div');
  o.id = 'foto';
  o.innerHTML = `<div class="pow"></div><div class="pas"><label>Zbliżenie <input type="range" min="18" max="80" value="50" data-f="fov"></label><label>Przechył <input type="range" min="-30" max="30" value="0" data-f="rol"></label><select aria-label="Filtr">${Object.entries(
    FIL
  )
    .map(([k, n]) => `<option value="${k}"${k === 'noir' ? ' selected' : ''}>${n}</option>`)
    .join(
      ''
    )}</select><button data-a="ja">Ukryj postać</button><button data-a="alb">Album</button><button data-a="x">Zamknij</button><button data-a="cyk" class="cyk">Zrób zdjęcie</button></div><p>Przeciągnij: obrót. Kółko lub dwa palce: odległość. WASD, Q i E: przesuń kamerę.</p>`;
  document.body.append(o);
  F.o = o;
  const st = () => {
    o.querySelector('.pow').style.background = { kolor: 'none', noir: 'none', sepia: 'none', zimny: 'none' }[F.f];
    C.R.domElement.style.filter = { kolor: '', noir: 'grayscale(1) contrast(1.35)', sepia: 'sepia(.85)', zimny: 'grayscale(.8) hue-rotate(180deg)' }[F.f];
  };
  st();
  o.querySelectorAll('input').forEach(
    i =>
      (i.oninput = () => {
        F[i.dataset.f] = i.dataset.f === 'rol' ? (-i.value * Math.PI) / 180 : +i.value;
      })
  );
  o.querySelector('select').onchange = e => {
    F.f = e.target.value;
    st();
  };
  const A = {
    x: zamknij,
    alb: () => album(),
    ja: b => {
      F.ja = !F.ja;
      (c ? c.drv || p.m : p.m).visible = F.ja;
      if (!c) p.m.visible = F.ja;
      b.textContent = F.ja ? 'Ukryj postać' : 'Pokaż postać';
    },
    cyk: () => cyk()
  };
  o.querySelectorAll('[data-a]').forEach(b => (b.onclick = () => A[b.dataset.a](b)));
  const pt = new Map(),
    P = o.querySelector('.pow');
  let roz = 0;
  P.onpointerdown = e => {
    P.setPointerCapture(e.pointerId);
    pt.set(e.pointerId, [e.clientX, e.clientY]);
    roz = 0;
  };
  P.onpointerup = P.onpointercancel = e => {
    pt.delete(e.pointerId);
    roz = 0;
  };
  P.onpointermove = e => {
    const q = pt.get(e.pointerId);
    if (!q) return;
    const dx = e.clientX - q[0],
      dy = e.clientY - q[1];
    q[0] = e.clientX;
    q[1] = e.clientY;
    if (pt.size > 1) {
      const [a, b] = [...pt.values()],
        r = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (roz) F.d = clamp((F.d * roz) / r, 0.8, 18);
      roz = r;
    } else {
      F.yaw -= dx * 0.006;
      F.pit = clamp(F.pit + dy * 0.005, -0.6, 1.4);
    }
  };
  P.onwheel = e => {
    e.preventDefault();
    F.d = clamp(F.d * (e.deltaY > 0 ? 1.1 : 0.9), 0.8, 18);
  };
  toast('Tryb foto: świat zatrzymany');
}
async function cyk() {
  S.shutter();
  $('#foto').classList.add('bl');
  setTimeout(() => $('#foto')?.classList.remove('bl'), 90);
  await zapisz({ id: Date.now(), p: podpis(), src: kadr(1280, 720, F.f).toDataURL('image/jpeg', 0.86) });
  C.xp('foto', 1);
  toast('Zdjęcie w albumie');
}
function zamknij() {
  if (!F) return;
  const p = G.p;
  F.o.remove();
  C.R.domElement.style.filter = '';
  p.m.visible = !p.car;
  if (p.car?.drv) p.car.drv.visible = true;
  F = null;
  G.foto = 0;
  ui.open--;
  G.cine = G.cineF;
  G.cineF = null;
  C.cam.up.set(0, 1, 0);
  for (const k in kl) kl[k] = 0;
}
export async function album() {
  const o = modal('<button class="x">Zamknij</button><h2>Album</h2><p class="i"></p><div class="alb"></div>'),
    v = o.s.querySelector('.alb');
  const rys = async () => {
    const L = await lista();
    if (o.dead) return;
    o.s.querySelector('.i').textContent = L.length
      ? `Zdjęć: ${L.length} z ${MAX}. Zostają w tej przeglądarce. Dotknij, żeby powiększyć.`
      : 'Pusto. Zrób zdjęcie w trybie foto (P) albo rozbij się w ładnym miejscu.';
    v.innerHTML = '';
    for (const z of L) {
      const f = document.createElement('figure'),
        i = new Image(),
        t = document.createElement('figcaption');
      i.src = z.src;
      i.alt = z.t || z.p;
      t.textContent = `${z.ulub ? '★ ' : ''}${z.t ? z.t + '. ' : ''}${z.p}`;
      f.append(i, t);
      f.onclick = () => duze(z);
      v.append(f);
    }
  };
  const duze = z => {
    const q = modal('<button class="x">Wróć</button><img style="width:100%;display:block" alt=""><p></p><div class="row"></div>'),
      r = q.s.querySelector('.row');
    q.s.querySelector('img').src = z.src;
    q.s.querySelector('p').textContent = (z.t ? z.t + '. ' : '') + z.p;
    const b = (t, f) => {
      const e = document.createElement('button');
      e.className = 'op';
      e.textContent = t;
      e.onclick = f;
      r.append(e);
    };
    b(z.ulub ? 'Odznacz ulubione' : 'Ulubione: nie kasuj', async () => {
      z.ulub = !z.ulub;
      await tx('readwrite', s => s.put(z));
      q.close();
      rys();
    });
    b('Zapisz jako plik', () => {
      const a = document.createElement('a');
      a.href = z.src;
      a.download = `wolow-${z.id}.jpg`;
      a.click();
    });
    b('Usuń zdjęcie', async () => {
      await usun(z.id);
      q.close();
      rys();
    });
  };
  await rys();
}
export function setupFoto() {
  G.fotoObrot = (a, b) => {
    if (!F) return;
    F.yaw -= a;
    F.pit = clamp(F.pit + b, -0.9, 1.2);
  };
  C.KEYS.KeyP = tryb;
  addEventListener(
    'keydown',
    e => {
      if (!F || document.querySelector('.modal')) return;
      kl[e.code] = 1;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.stopImmediatePropagation();
        e.preventDefault();
        zamknij();
      }
      if (e.code === 'Space') {
        e.preventDefault();
        cyk();
      }
    },
    true
  );
  addEventListener(
    'keyup',
    e => {
      kl[e.code] = 0;
    },
    true
  );
  const st = G.stluczka;
  G.stluczka = (c, f, k) => {
    const r = st?.(c, f, k);
    if (c === G.p.car && f > 10) G.autofoto(f > 15 ? 'Dzwon' : 'Stłuczka');
    return r;
  };
  G.album = album;
  G.trybFoto = tryb;
}
