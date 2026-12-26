// Anonimowe zliczanie wejść i rozpoczętych gier: licznik.php na serwerze autora. Bez ciasteczek i bez identyfikatorów; opis dla graczy w prywatnosc.js.
const SKAD = { tt: 'tiktok', ig: 'instagram', fb: 'facebook', yt: 'youtube' },
  ADRES = { tiktok: /(^|\.)tiktok\.com$/, instagram: /(^|\.)instagram\.com$/, facebook: /(^|\.)(facebook\.com|fb\.com)$/, youtube: /(^|\.)(youtube\.com|youtu\.be)$/, google: /(^|\.)google\.[a-z.]+$/ };
function zrodlo() {
  const z = SKAD[new URLSearchParams(location.search).get('z')];
  if (z) return z;
  try {
    const h = new URL(document.referrer).hostname;
    if (h === location.hostname) return 'wprost';
    return Object.keys(ADRES).find(k => ADRES[k].test(h)) || 'inne';
  } catch {
    return 'wprost';
  }
}
const byly = {};
/* co: 'wejscie' albo 'start'; każde raz na otwarcie strony */
export function licz(co) {
  try {
    const tu = /(^|\.)sekrety-wolowa\.pl$/.test(location.hostname) || (location.hostname === 'localhost' && /licznik/.test(location.search));
    if (!tu || byly[co] || localStorage.getItem('wolow-nie-licz')) return;
    byly[co] = 1;
    const u = matchMedia('(pointer: coarse)').matches ? 'telefon' : 'komputer';
    fetch(`licznik.php?k=${co}&z=${zrodlo()}&u=${u}`, { method: 'POST', keepalive: true }).catch(() => {});
  } catch {}
}
