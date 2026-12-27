// Bilans: komu pomogłeś, kogo oszukałeś. Portret gracza i poranna gazeta po finale.
import * as W from './world.js';
import * as C from './core.js';
import { modal } from './ui.js';
const { G } = C,
  s = () => C.s;
/* k: klucz (raz), z: -2..2, t: zdanie do epilogu */
export function bil(k, z, t) {
  const L = (s().bil ||= []);
  const q = L.find(q => q.k === k);
  if (q) {
    q.z = z;
    q.t = t;
  } else L.push({ k, z, t });
  if (L.length > 60)
    L.splice(
      L.findIndex(q => Math.abs(q.z) < 2),
      1
    );
}
export const suma = () => {
  let n = (s().bil || []).reduce((a, q) => a + q.z, 0);
  n += Math.max(-6, Math.min(6, s().town / 12));
  for (const q of Object.values(s().ludzie || {})) if (q.x) n -= Math.min(2, q.x) * 0.5;
  n -= Math.min(5, (s().stats?.ko || 0) / 8);
  return n;
};
const PORT = {
  swoj: [
    'Swój człowiek',
    'MIASTO MILCZY JAK JEDEN MĄŻ',
    'Przesłuchano czterystu mieszkańców. Wszyscy zeznali to samo: nikogo nie widzieli, a gdyby widzieli, to porządnego człowieka.',
    'Rano pod drzwiami stał chleb i słoik kompotu. Bez kartki. W tym mieście to znaczy więcej niż list.'
  ],
  sasiad: [
    'Sąsiad',
    'NIEZNAJOMY Z POCIĄGU ZOSTAJE',
    'Człowiek, który w sierpniu wysiadł z ostatniego pociągu, dostał kartę meldunkową. Komisja nie zgłosiła uwag. Uwagi zgłosiła jedna pani, ale szeptem.',
    'Kłaniają się. Jedni z sympatii, inni na wszelki wypadek.'
  ],
  nikt: [
    'Nikt',
    'NIKT NIE PAMIĘTA JEGO TWARZY',
    'Rysopis sprawcy: średni wzrost, płaszcz, kapelusz. Pasuje do połowy powiatu i do redaktora naczelnego.',
    'Przeszedłeś przez miasto jak deszcz. Mokro było, a kto lał, nie wiadomo.'
  ],
  dluznik: [
    'Człowiek z rachunkiem',
    'RACHUNKI DO ZAPŁACENIA',
    'Do redakcji wpłynęło kilka listów w sprawie tego samego człowieka. Drukujemy tylko podpis: „Pamiętamy”.',
    'Zamki w kamienicach zmieniono na nowe. Ślusarz pytał, dla kogo tyle roboty. Nikt nie powiedział nazwiska, wszyscy je znali.'
  ],
  wrog: [
    'Wróg publiczny',
    'KTOŚ ZADZWONIŁ Z BUDKI PRZY DWORCU',
    'Anonimowy głos podał nazwisko, adres i rozmiar buta. Dyżurny zapytał, skąd ta pewność. „Bo był u mnie w domu”, odpowiedział głos.',
    'Nikt cię nie wydał od razu. Czekali, aż przyjdzie ich kolej w kolejce do telefonu.'
  ]
};
export const portret = () => {
  const n = suma();
  return n >= 9 ? 'swoj' : n >= 3 ? 'sasiad' : n > -3 ? 'nikt' : n > -8 ? 'dluznik' : 'wrog';
};
G.portret = () => PORT[portret()][0];
const RES = {
  'Jak w gazetach': 'Banknot z numerem, sklep w Opolu, dwa wyroki.',
  Popiół: 'Kapitan Zaręba szuka pieniędzy, których już nie ma.',
  'Ostatni pociąg': 'Pociąg do Wrocławia odjechał punktualnie. O jednego pasażera ciężej.',
  'Dwa bilety': 'Bank szuka kasjerki. Szuka też mydła.',
  'Dziurawy worek': 'Koperty bez nadawcy znaleziono w dwustu skrzynkach.',
  'Szara eminencja': 'Rada miejska umorzyła śledztwo jednogłośnie.',
  'Za rogatką': 'Na szosie znaleziono Warszawę z pełnym bakiem. Kierowca nie zostawił nawet niedopałka.',
  Protokół: 'Sprawca przyznał się do wszystkiego i nie podał ani jednego nazwiska poza własnym.',
  'Cztery nazwiska': 'Zatrzymano czterech mężczyzn. Informator prosił o anonimowość. Miasto uszanowało to i przestało mu się kłaniać.',
  'Worek pod lipą': 'Obława zakończona. Znaleziono dwa rowery, jeden zegarek i nic więcej.'
};
export function epilogi() {
  const x = s(),
    L = [...(x.bil || [])]
      .sort((a, b) => Math.abs(b.z) - Math.abs(a.z))
      .slice(0, 7)
      .map(q => q.t + '.'),
    k = Object.keys(x.crew || {}).length;
  if (k > 2) L.unshift('Ekipa podzieliła łup po równo i rozeszła się bez pożegnania. Tak się rozchodzą ludzie, którzy sobie ufają.');
  if (x.fl.lidka) L.push('Lidia zostawiła w banku wypowiedzenie i lawendę w szufladzie.');
  if (x.pies?.m || x.pies?.masz) L.push('Bezpański pies ma teraz pana. Pan nadal nie ma nikogo innego.');
  if ((x.stats?.ko || 0) > 15) L.push(`Szpital powiatowy odnotował ${x.stats.ko} upadków ze schodów. W mieście jest niewiele schodów.`);
  if (!L.length) L.push('O nikim innym nie ma nic. Może tak jest lepiej.');
  return L;
}
export function finalGazeta(t) {
  const P = PORT[portret()],
    o = modal(
      '<div class="gaz"><h2>Głos Wołowski</h2><p class="d"></p><div class="k"></div><p class="s"></p></div><button class="op">Złóż gazetę</button>',
      'gazs'
    ),
    q = o.s.querySelector('.k'),
    d = new Intl.DateTimeFormat('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(1962, 7, s().day + 1));
  (s().fl.portrety ||= []).push(P[0]);
  o.s.querySelector('.d').textContent = `${d}. Wydanie poranne. Cena 50 groszy`;
  const art = (h, x, gl) => {
    const a = document.createElement('article'),
      b = document.createElement('h3'),
      c = document.createElement('p');
    b.textContent = h;
    if (gl) {
      a.className = 'gl';
      try {
        const D = W.places[{ 'Ostatni pociąg': 'dworzec', 'Dwa bilety': 'dworzec', 'Szara eminencja': 'ratusz' }[t] || 'bank'].door,
          cv = C.shot(
            {
              p: [D.x, D.z],
              e: [D.nx * 13 + D.nz * 6, 2.2, D.nz * 13 - D.nx * 6],
              l: [0, 3, 0],
              a: [{ o: C.LOOKS[s().look], x: D.nx * 6, z: D.nz * 6, r: Math.atan2(D.nx, D.nz) + 2.6 }]
            },
            560,
            300
          );
        a.append(b, cv);
      } catch {
        a.append(b);
      }
    } else a.append(b);
    c.textContent = x;
    a.append(c);
    q.append(a);
  };
  art(P[1], P[2], 1);
  art((t || 'Skok').toUpperCase(), RES[t] || 'Sprawa pozostaje otwarta. Jak większość okien w tym mieście.');
  const E = epilogi();
  art('CO SŁYCHAĆ U LUDZI', E.join(' '));
  o.s.querySelector('.s').textContent = `O tobie: „${P[0]}”. ${P[3]}`;
  return new Promise(r => {
    o.onclose = r;
    o.s.querySelector('.op').onclick = () => o.close();
  });
}
G.finalGazeta = finalGazeta;
G.bil = bil;
