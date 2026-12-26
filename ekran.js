// Pełny ekran: przycisk na stronie tytułowej, w Ustawieniach i klawisz U. iPhone nie daje go stronom, wtedy podpowiedź o ekranie początkowym.
import * as C from './core.js';
import { toast } from './ui.js';
const d = document,
  el = () => d.documentElement,
  jest = () => d.fullscreenElement || d.webkitFullscreenElement,
  wol = () => (d.fullscreenEnabled ?? d.webkitFullscreenEnabled) && (el().requestFullscreen || el().webkitRequestFullscreen);
const appka = () => (matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches && !jest()) || navigator.standalone;
export async function pelny() {
  if (jest()) return void (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  if (!wol())
    return toast(
      /iPhone|iPad|iPod/.test(navigator.userAgent)
        ? 'Na iPhonie: Udostępnij, potem „Do ekranu początkowego”. Gra otworzy się bez paska'
        : 'Ta strona nie pozwala na pełny ekran. Otwórz grę w osobnej karcie albo pobraną wersję',
      6500
    );
  try {
    await (el().requestFullscreen ? el().requestFullscreen({ navigationUI: 'hide' }) : el().webkitRequestFullscreen());
    if (C.dotyk) await screen.orientation?.lock?.('landscape').catch(() => {});
  } catch {
    toast('Przeglądarka odmówiła pełnego ekranu. Na komputerze zadziała F11', 5000);
  }
}
export function setupEkran() {
  C.KEYS.KeyU = pelny;
  const u = C.G.ustawienia;
  C.G.ustawienia = (add, show) => {
    add(jest() ? 'Pełny ekran: włączony. Wyłącz' : `Pełny ekran: wyłączony. Włącz${C.dotyk ? '' : ' (U)'}`, async () => {
      await pelny();
      setTimeout(() => show(4), 250);
    });
    u?.(add, show);
  };
  const r = d.querySelector('#title .row');
  if (r && !appka()) {
    const b = d.createElement('button');
    b.id = 'pelny';
    b.textContent = 'Pełny ekran';
    b.onclick = pelny;
    r.append(b);
    const t = () => {
      b.textContent = jest() ? 'Wyjdź z pełnego ekranu' : 'Pełny ekran';
    };
    for (const e of ['fullscreenchange', 'webkitfullscreenchange']) d.addEventListener(e, t);
  }
}
