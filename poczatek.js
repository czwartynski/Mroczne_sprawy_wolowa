// Pierwsze kroki: w nowej grze miasto odsłania się rozdziałami. Znaczniki spoza etapu znikają z mapy i listy miejsc, ale samych miejsc nic nie zamyka.
import * as C from './core.js';
import { toast } from './ui.js';
const { G } = C,
  s = () => C.s;
const PO = [
  /^(Fabuła|Bar Pod Bykiem|Pokój u Haliny)/,
  /^(Delikatesy|Bar mleczny|Kiosk Ruch|Apteka|Szpital: praca|Postój|Ławka w parku)/,
  /^(CPN|Krawiec|Artykuły żelazne|Mechanik|Blacharz|Budka telefoniczna|Targowisko: plotki|Kolejka|Ratusz|Kronikarz|Wycinek|Komenda)/
];
const WIESCI = [
  null,
  'Na mapie doszły sklepy, bar mleczny i pierwsza robota: postój taksówek i karetka w szpitalu.',
  'Na mapie doszły warsztaty, benzyna, targ i budki telefoniczne.',
  'Miasto stoi otworem. Na mapie są już wszyscy, którzy mają do ciebie sprawę.'
];
/* 0, 1, 2 to kolejne rozdziały nowej gry, 9 to całe miasto (także każdy starszy zapis i boty) */
export const etap = () => (G.bot || !s().fl.nowy || s().m > 2 ? 9 : s().m);
export const widac = q => {
  const e = etap();
  return e > 2 || PO.some((r, i) => i <= e && r.test(q.name || ''));
};
G.etapGry = etap;
G.widac = widac;
let byl = null;
export function setupPoczatek() {
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if (!G.on) return;
    const e = etap();
    if (byl !== null && e > byl && s().fl.nowy && !C.ui?.open && !G.cine) {
      toast(WIESCI[Math.min(e, 3)], 7000);
      byl = e;
    } else if (byl === null || e < byl) byl = e;
  };
}
