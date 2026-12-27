// Zapis gry: trzy miejsca w przeglądarce, kod do przeniesienia na inne urządzenie, rejestracja PWA.
import * as C from './core.js';
import { toast } from './ui.js';
import { prywatnosc } from './prywatnosc.js';
import { licz } from './licznik.js';
const { G } = C,
  K = i => 'wolow-zapis-' + i,
  NAZ = ['A', 'B', 'C'];
const wez = i => {
  try {
    return JSON.parse(localStorage.getItem(K(i)));
  } catch {
    return null;
  }
};
const kod = o => {
  const b = new TextEncoder().encode(JSON.stringify(o));
  let t = '';
  for (const x of b) t += String.fromCharCode(x);
  return 'WOLOW1:' + btoa(t);
};
const odkod = t => {
  t = t.trim();
  if (!t.startsWith('WOLOW1:') || t.length > 2e6) return null;
  try {
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.slice(7).replace(/\s/g, '')), c => c.charCodeAt(0))));
    return o && o.v === 1 && Number.isFinite(o.m) && Number.isFinite(o.money) && o.inv && o.fl ? o : null;
  } catch {
    return null;
  }
};
export function wczytaj(o) {
  G.on = false;
  C.setS(o);
  C.save();
  location.reload();
}
function opis(q) {
  const s = q.s;
  return `${(s.m === 16 && s.fl?.dalej !== 'misje') || s.m > 19 ? 'wolna gra' : 'rozdział ' + (s.m + 1)}, dzień ${s.day}, ${Math.floor(s.money)} zł. Zapisano ${new Date(q.kiedy).toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'short' })}`;
}
export function rysujZapis(v) {
  v.innerHTML =
    '<p>Gra zapisuje się sama co kilka sekund. Tu możesz odłożyć kopię na później. Rozdział fabuły zaczyna się po wczytaniu od początku, a zdobyte rzeczy zostają.</p>';
  const przy = (t, f, off, d = v) => {
    const b = document.createElement('button');
    b.className = 'op';
    b.textContent = t;
    b.disabled = !!off;
    b.onclick = () => f(b);
    d.append(b);
    return b;
  };
  const pewny = f => b => {
    if (b._p) return f();
    b._p = 1;
    b.textContent += '. Na pewno? Kliknij jeszcze raz';
  };
  NAZ.forEach((n, i) => {
    const q = wez(i),
      h = document.createElement('p');
    h.style.margin = '12px 0 4px';
    const m = document.createElement('b');
    m.textContent = `Miejsce ${n}: `;
    h.append(m, q ? opis(q) : 'puste');
    v.append(h);
    const z = () => {
      C.save();
      try {
        localStorage.setItem(K(i), JSON.stringify({ kiedy: Date.now(), s: C.s }));
        toast(`Zapisano w miejscu ${n}`);
      } catch {
        toast('Przeglądarka nie pozwala zapisać. Użyj kodu poniżej', 5000);
      }
      rysujZapis(v);
    };
    przy(q ? 'Nadpisz' : 'Zapisz tutaj', q ? pewny(z) : z);
    if (q)
      przy(
        'Wczytaj',
        pewny(() => wczytaj(q.s))
      );
  });
  const h = document.createElement('p');
  h.style.margin = '14px 0 4px';
  h.innerHTML = '<b>Przenoszenie:</b> skopiuj kod i wklej go w tej samej grze na innym urządzeniu.';
  const a = document.createElement('textarea');
  a.id = 'kod-zapisu';
  a.setAttribute('aria-label', 'Kod zapisu');
  a.rows = 3;
  a.style.cssText = 'width:100%;box-sizing:border-box;font:14px monospace';
  a.onkeydown = e => e.stopPropagation();
  v.append(h, a);
  przy('Pokaż i skopiuj kod', async () => {
    a.value = kod(C.s);
    a.select();
    try {
      await navigator.clipboard.writeText(a.value);
      toast('Kod skopiowany');
    } catch {
      toast('Zaznaczyłem kod, skopiuj go ręcznie');
    }
  });
  przy(
    'Wczytaj z kodu',
    pewny(() => {
      const o = odkod(a.value);
      if (!o) return (toast('Ten kod jest niepełny albo z innej gry'), rysujZapis(v));
      wczytaj(o);
    })
  );
  if (inst)
    przy('Zainstaluj grę na urządzeniu', async () => {
      inst.prompt();
      await inst.userChoice;
      inst = null;
      rysujZapis(v);
    });
}
let inst = null;
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  inst = e;
});
export function pwa() {
  prywatnosc();
  licz('wejscie');
  try {
    if (
      ('serviceWorker' in navigator && location.protocol === 'https:' && !window.claude) ||
      (location.hostname === 'localhost' && /pwa/.test(location.search))
    )
      navigator.serviceWorker.register('sw.js').catch(() => {});
  } catch {}
}
