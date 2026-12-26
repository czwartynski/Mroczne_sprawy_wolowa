// Pasek o pamięci przeglądarki na stronie tytułowej i opis w Ustawieniach. Gdy gra zacznie zapisywać albo wysyłać coś nowego, popraw też ten tekst.
const KL = 'wolow-prywatnosc',
  KROTKO = 'Ta gra nie używa ciasteczek ani reklam i nie śledzi graczy. Strona liczy tylko, ile razy ją otwarto. W pamięci przeglądarki trzyma Twój zapis, ustawienia i pliki gry.',
  PELNE = [
    'Gra nie używa plików cookie, reklam ani śledzenia. Nie zakładasz konta i nie podajesz żadnych danych.',
    'W pamięci Twojej przeglądarki gra trzyma: zapis gry i trzy miejsca na kopie, ustawienia (sterowanie, głos, trudność), album zdjęć z gry, pliki potrzebne do gry bez internetu oraz to, że ten komunikat został zamknięty. Bez tego gra zaczynałaby się za każdym razem od nowa.',
    'Te dane zostają na Twoim urządzeniu. Gra nigdzie ich nie wysyła.',
    'Strona gry prowadzi zwykły licznik na serwerze autora: ile razy danego dnia i o której godzinie ją otwarto, ile razy zaczęto grę, z jakiego serwisu ktoś przyszedł (np. TikTok) i czy z telefonu, czy z komputera. To same sumy. Licznik nie zapisuje adresu IP ani niczego, po czym można rozpoznać osobę.',
    'Serwer, z którego wczytuje się strona, może jak każdy inny notować adres IP i godzinę wejścia. Odnośniki do buycoffee.to i czwartynski.pl prowadzą na osobne strony, które mają własne zasady.'
  ];
const el = (t, x, k) => {
  const e = document.createElement(t);
  if (x) e.textContent = x;
  if (k) e.className = k;
  return e;
};
/* tylko własne dane gry: pod tym samym adresem mogą leżeć inne aplikacje */
async function usun() {
  const moje = k => /^(wolow-|sekrety-wolowa-)/.test(k) || k === 'lektor' || k === 'sterowanie';
  for (const k of Object.keys(localStorage)) if (moje(k)) localStorage.removeItem(k);
  try {
    indexedDB.deleteDatabase('wolow-album');
    for (const k of await caches.keys()) if (k.startsWith('wolow-')) await caches.delete(k);
    const r = await navigator.serviceWorker?.getRegistration();
    if (r?.active?.scriptURL === new URL('sw.js', document.baseURI).href) await r.unregister();
  } catch {}
}
export function oPrywatnosci(v, wroc) {
  v.innerHTML = '';
  v.append(el('h3', 'Prywatność'));
  for (const t of PELNE) v.append(el('p', t, 'oa'));
  const u = el('button', 'Usuń wszystkie dane gry z tej przeglądarki', 'op'),
    w = el('button', 'Wróć do ustawień', 'op');
  let pew = 0;
  u.onclick = async () => {
    if (!pew++) return void (u.textContent = 'Zniknie zapis, kopie i album. Na pewno? Kliknij jeszcze raz');
    const { G } = await import('./core.js');
    G.on = false;
    await usun();
    location.reload();
  };
  w.onclick = wroc;
  v.append(u, w);
}
export function prywatnosc() {
  const T = document.querySelector('#title');
  try {
    if (!T || localStorage.getItem(KL)) return;
  } catch {}
  const p = el('div', '', 'pryw'),
    t = el('p', KROTKO),
    r = el('div'),
    ok = el('button', 'Rozumiem'),
    wi = el('button', 'Więcej');
  p.setAttribute('role', 'region');
  p.setAttribute('aria-label', 'Prywatność');
  ok.onclick = () => {
    try {
      localStorage.setItem(KL, '1');
    } catch {}
    p.remove();
  };
  wi.onclick = () => {
    wi.remove();
    t.remove();
    p.prepend(...PELNE.map(x => el('p', x)));
  };
  r.append(ok, wi);
  p.append(t, r);
  T?.append(p);
}
