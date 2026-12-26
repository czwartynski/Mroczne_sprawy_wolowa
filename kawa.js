// Kawa dla autora: mały odnośnik na stronie tytułowej i w Ustawieniach, z kodem QR. Zawsze otwiera się w nowej karcie.
const ADRES = 'https://buycoffee.to/marek_czwartynski',
  /* kod QR adresu wyżej (bok 29 pól); po zmianie adresu trzeba go wygenerować od nowa */
  QR =
    'M0 0h7v1h-7zM8 0h4v1h-4zM14 0h3v1h-3zM18 0h1v1h-1zM22 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM9 1h2v1h-2zM14 1h1v1h-1zM16 1h1v1h-1zM18 1h2v1h-2zM22 1h1v1h-1zM28 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM9 2h2v1h-2zM12 2h1v1h-1zM14 2h1v1h-1zM16 2h3v1h-3zM20 2h1v1h-1zM22 2h1v1h-1zM24 2h3v1h-3zM28 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h1v1h-1zM11 3h1v1h-1zM13 3h3v1h-3zM18 3h2v1h-2zM22 3h1v1h-1zM24 3h3v1h-3zM28 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h2v1h-2zM11 4h1v1h-1zM14 4h3v1h-3zM22 4h1v1h-1zM24 4h3v1h-3zM28 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM12 5h3v1h-3zM17 5h3v1h-3zM22 5h1v1h-1zM28 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h7v1h-7zM8 7h1v1h-1zM14 7h1v1h-1zM17 7h1v1h-1zM19 7h2v1h-2zM0 8h1v1h-1zM4 8h1v1h-1zM6 8h4v1h-4zM11 8h5v1h-5zM17 8h1v1h-1zM20 8h6v1h-6zM28 8h1v1h-1zM1 9h2v1h-2zM7 9h1v1h-1zM12 9h5v1h-5zM18 9h1v1h-1zM20 9h1v1h-1zM22 9h7v1h-7zM4 10h3v1h-3zM9 10h2v1h-2zM12 10h1v1h-1zM15 10h1v1h-1zM17 10h2v1h-2zM20 10h1v1h-1zM24 10h1v1h-1zM28 10h1v1h-1zM4 11h1v1h-1zM9 11h1v1h-1zM11 11h1v1h-1zM15 11h6v1h-6zM23 11h1v1h-1zM25 11h1v1h-1zM27 11h2v1h-2zM2 12h2v1h-2zM6 12h2v1h-2zM9 12h1v1h-1zM11 12h7v1h-7zM20 12h2v1h-2zM27 12h1v1h-1zM1 13h1v1h-1zM4 13h1v1h-1zM7 13h2v1h-2zM14 13h5v1h-5zM22 13h7v1h-7zM0 14h4v1h-4zM6 14h1v1h-1zM9 14h2v1h-2zM12 14h5v1h-5zM22 14h1v1h-1zM25 14h2v1h-2zM28 14h1v1h-1zM4 15h1v1h-1zM8 15h2v1h-2zM13 15h1v1h-1zM15 15h1v1h-1zM17 15h2v1h-2zM20 15h2v1h-2zM23 15h2v1h-2zM27 15h2v1h-2zM3 16h2v1h-2zM6 16h1v1h-1zM9 16h1v1h-1zM13 16h1v1h-1zM16 16h1v1h-1zM19 16h1v1h-1zM21 16h1v1h-1zM23 16h1v1h-1zM27 16h1v1h-1zM0 17h1v1h-1zM4 17h2v1h-2zM11 17h7v1h-7zM22 17h4v1h-4zM27 17h2v1h-2zM2 18h3v1h-3zM6 18h2v1h-2zM15 18h2v1h-2zM18 18h1v1h-1zM22 18h1v1h-1zM26 18h1v1h-1zM28 18h1v1h-1zM3 19h3v1h-3zM10 19h1v1h-1zM12 19h1v1h-1zM14 19h1v1h-1zM16 19h6v1h-6zM27 19h2v1h-2zM0 20h2v1h-2zM3 20h1v1h-1zM6 20h1v1h-1zM8 20h3v1h-3zM12 20h3v1h-3zM16 20h2v1h-2zM20 20h6v1h-6zM28 20h1v1h-1zM8 21h1v1h-1zM11 21h1v1h-1zM15 21h2v1h-2zM18 21h3v1h-3zM24 21h1v1h-1zM28 21h1v1h-1zM0 22h7v1h-7zM8 22h4v1h-4zM13 22h3v1h-3zM19 22h2v1h-2zM22 22h1v1h-1zM24 22h3v1h-3zM28 22h1v1h-1zM0 23h1v1h-1zM6 23h1v1h-1zM9 23h1v1h-1zM11 23h3v1h-3zM15 23h4v1h-4zM20 23h1v1h-1zM24 23h1v1h-1zM27 23h1v1h-1zM0 24h1v1h-1zM2 24h3v1h-3zM6 24h1v1h-1zM8 24h2v1h-2zM11 24h3v1h-3zM17 24h1v1h-1zM19 24h7v1h-7zM27 24h1v1h-1zM0 25h1v1h-1zM2 25h3v1h-3zM6 25h1v1h-1zM9 25h1v1h-1zM12 25h6v1h-6zM20 25h2v1h-2zM23 25h1v1h-1zM28 25h1v1h-1zM0 26h1v1h-1zM2 26h3v1h-3zM6 26h1v1h-1zM9 26h2v1h-2zM12 26h4v1h-4zM19 26h1v1h-1zM21 26h1v1h-1zM25 26h4v1h-4zM0 27h1v1h-1zM6 27h1v1h-1zM9 27h1v1h-1zM11 27h1v1h-1zM13 27h1v1h-1zM17 27h1v1h-1zM20 27h1v1h-1zM22 27h4v1h-4zM27 27h2v1h-2zM0 28h7v1h-7zM8 28h5v1h-5zM14 28h1v1h-1zM16 28h2v1h-2zM20 28h2v1h-2zM24 28h2v1h-2zM27 28h1v1h-1z';
export function kawa(klasa) {
  const a = document.createElement('a');
  a.className = 'kawa ' + klasa;
  a.href = ADRES;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.innerHTML = `<svg viewBox="-3 -3 35 35" shape-rendering="crispEdges" role="img" aria-label="Kod QR do strony buycoffee.to"><path fill="#f4ecd8" d="M-3-3h35v35h-35z"/><path fill="#14110c" d="${QR}"/></svg><span>Postaw kawę autorowi gry ☕</span>`;
  return a;
}
/* zakładka „O autorze”: słowa autora, bez zmian; element z http to odnośnik */
const O_AUTORZE = [
  'Cześć! Tu Marek Czwartyński 👋',
  'Jestem informatykiem i fotografem, a od niedawna także entuzjastą vibe codingu, czyli tworzenia projektów z pomocą AI. Nie nazywam się programistą, ale lubię wpadać na pomysły i zamieniać je w coś, z czego mogą korzystać inni.',
  'Mam już za sobą kilka gier i aplikacji. Większość udostępniam zupełnie za darmo, więc zajrzyj i sprawdź, czy coś Ci się przyda:',
  'https://www.czwartynski.pl/dev/',
  'Jeśli któryś projekt przypadnie Ci do gustu, możesz postawić mi wirtualną kawę ☕ Każda pomaga mi opłacić narzędzia AI, dzięki którym powstają kolejne.',
  'Bez presji – najważniejsze, żeby moje projekty sprawiały Ci frajdę!'
];
export function oAutorze(v) {
  v.innerHTML = '';
  O_AUTORZE.forEach((t, i) => {
    const p = document.createElement(i ? 'p' : 'h3');
    if (t.startsWith('http')) {
      const a = document.createElement('a');
      a.href = t;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = t;
      p.append('🌐 ', a);
    } else p.textContent = t;
    p.className = 'oa';
    v.append(p);
  });
  v.append(kawa('wU'));
}
