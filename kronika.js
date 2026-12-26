// Kronika Wołowa: prawdziwe fakty (źródło: pl.wikipedia.org/wiki/Wołów i tablice zabytków). Zmyślonych tu nie dopisujemy.
import * as W from './world.js';
import * as C from './core.js';
import { ask, modal, toast } from './ui.js';
import { npc } from './city.js';
const { G, pickR, cash, xp } = C,
  s = () => C.s;
/* id: [tytuł, tekst, miejsce, jak mówi o tym przechodzień] */
export const FAKTY = {
  nazwa: [
    'Miasto od wołów',
    'Nazwa Wołowa wywodzi się od wołu, a wół trafił też do herbu. W łacińskim dokumencie z 1202 r. zapisano formę „Wolovo”. Dawni badacze tłumaczyli ją jako miasto targów na woły.',
    'mlyn',
    'Wołów, panie, od wołu. Tu się bydłem handlowało, zanim zaczęto handlować znajomościami. W tysiąc dwieście drugim już nas zapisali.'
  ],
  zamek: [
    'Zamek Piastów',
    'W 1157 r. Władysław II Wygnaniec nakazał budowę drewnianego zamku na bagnistym terenie nad Juszką. W XIV w. zastąpił go zamek murowany z cegły. Obecny kształt pochodzi z przebudowy w latach 1923–1928.',
    'zamek',
    'Zamek? Najpierw drewniany stał, na palach, na bagnie. Wygnaniec kazał. Wygnaniec, rozumie pan, a budował na stałe.'
  ],
  prawa: [
    'Prawa miejskie',
    'Wołów otrzymał prawa miejskie około 1285 r. Najstarsza zachowana pieczęć z herbem miasta pochodzi z 1473 r.',
    'ratusz',
    'Prawa miejskie mamy od tysiąc dwieście osiemdziesiątego piątego, mniej więcej. Obowiązki doszły później.'
  ],
  mennica: [
    'Własna mennica',
    'W średniowieczu miasto miało własną mennicę. Działała do 1492 r.',
    'bank',
    'Tu kiedyś pieniądze bili! Legalnie! Do tysiąc czterysta dziewięćdziesiątego drugiego. Potem już tylko nas bili po kieszeni.'
  ],
  dzuma: [
    'Rok zarazy',
    'Najstraszniejsza epidemia dżumy nawiedziła Wołów w 1585 r. W mieście i na przedmieściach przeżyło tylko 375 osób.',
    'szpital',
    'W tysiąc pięćset osiemdziesiątym piątym dżuma była. Trzystu siedemdziesięciu pięciu ludzi zostało. I miasto wstało. Pan też wstanie.'
  ],
  ksiestwo: [
    'Stolica księstwa',
    'W latach 1653–1675 Wołów był stolicą samodzielnego księstwa. Skończyło się to ze śmiercią Jerzego IV Wilhelma, ostatniego śląskiego Piasta.',
    'sad',
    'Stolicą byliśmy, proszę pana. Księstwa! Dwadzieścia dwa lata. Od tamtej pory człowiek czeka na następną okazję.'
  ],
  pozar: [
    'Wielki pożar',
    '12 maja 1689 r. ogień strawił większość zabudowy, w tym ratusz, kościół i szkołę. Po kolejnym pożarze w 1781 r. stawiano już domy z cegły, kryte dachówką.',
    'komenda',
    'Dwa razy się Wołów palił porządnie. Po drugim zmądrzeli i dali dachówkę. U nas mądrość przychodzi z dymem.'
  ],
  karol: [
    'Kościół karmelitów',
    'Barokowy kościół św. Karola Boromeusza z klasztorem karmelitów powstał w latach 1712–1724. Dziś budynek poklasztorny jest plebanią.',
    'karol',
    'Święty Karol to barok, panie, karmelici stawiali, dwanaście lat. Teraz szopę się stawia dłużej.'
  ],
  wawrzyniec: [
    'Organy Caspariniego',
    'W gotyckim kościele św. Wawrzyńca są unikatowe barokowe organy Adama Horatia Caspariniego z 1716 r. Od XVI w. aż do 1973 r. świątynia należała do ewangelików. Dziś odbywa się tu festiwal muzyki organowej.',
    'wawrzyniec',
    'Organy u Wawrzyńca słyszał pan? Casparini robił, tysiąc siedemset szesnasty. Jak zagrają, to nawet dłużnicy się prostują.'
  ],
  ratusz: [
    'Ratusz na rusztowaniach',
    'Ratusz pochodzi z drugiej połowy XV w. Zniszczony w czasie wojny, był odbudowywany w latach 1958–1962. Na południowej ścianie zachowały się średniowieczne kamienne znaki.',
    'ratusz',
    'Ratusz właśnie kończą odbudowywać, od pięćdziesiątego ósmego robią. Znaki na południowej ścianie pan obejrzy, średniowieczne. Majstrowie się podpisywali, nie to co teraz.'
  ],
  kolej: [
    'Pociąg do świata',
    'Linię kolejową z Wrocławia przez Wołów w stronę Szczecina i Berlina otwarto 1 sierpnia 1874 r. Miasto szybko na niej zyskało.',
    'dworzec',
    'Kolej mamy od osiemset siedemdziesiątego czwartego. Pierwszy pociąg był punktualny. Tak dziadek mówił, ale dziadek lubił zmyślać.'
  ],
  wiezienie: [
    'Mury na planie krzyża',
    'Więzienie wzniesiono w latach 1891–1893 w systemie pensylwańskim, na planie krzyża. Po wojnie, do 1949 r., zajmowało je NKWD, a potem przetrzymywano tu także więźniów politycznych.',
    'karny',
    'O tamtych murach się nie żartuje. Po wojnie siedzieli tam ludzie, którzy nic nie zrobili. Pan to zapamięta, dobrze?'
  ],
  ludzie: [
    'Miasto przyjezdnych',
    'W 1945 r. zabudowa była zniszczona w około 70%. Miasto zasiedlili na nowo ludzie z dawnych województw wileńskiego i tarnopolskiego, powracający m.in. z Francji oraz przesiedleni Łemkowie.',
    'liceum',
    'Tu każdy skądś jest. Ja spod Tarnopola, sąsiadka z Wilna, a naprzeciw Łemkowie. Przyjechaliśmy z tobołkiem, a zostało miasto.'
  ],
  ormianki: [
    'Benedyktynki ze Lwowa',
    'Po wojnie w Wołowie zamieszkały ormiańskie benedyktynki ze Lwowa. W 1961 r. przeszły na obrządek łaciński.',
    'kaplica',
    'Siostry przy Poznańskiej to ze Lwowa przyjechały, ormiańskie. Rok temu obrządek zmieniły. Ciasto na szczęście to samo.'
  ],
  kolumna: [
    'Matka Boska przed zamkiem',
    'Na placu Zamkowym stoi kolumna maryjna z 1733 r., otoczona aniołami.',
    'zamek',
    'Przed zamkiem kolumna stoi, z siedemset trzydziestego trzeciego. Dwie wojny, dwa ustroje, a ona patrzy tak samo.'
  ],
  lubiaz: [
    'Opactwo w Lubiążu',
    'Na terenie gminy Wołów leży Lubiąż z ogromnym zespołem dawnego opactwa cystersów.',
    'dworzec',
    'W Lubiążu pan był? Klasztor cystersów taki, że całe miasto by się schowało. Rowerem godzina, z powrotem dwie, bo człowiek się ogląda.'
  ],
  jezierzyca: [
    'Dolina Jezierzycy',
    'Na północny zachód od miasta ciągnie się dolina Jezierzycy: łąki, lasy i mokradła. Dziś to park krajobrazowy z rezerwatem Uroczysko Wrzosy.',
    'wieza',
    'Jak panu smutno, to niech pan idzie nad Jezierzycę. Żurawie tam są. Żuraw nikogo nie sypnie.'
  ]
};
export const NF = Object.keys(FAKTY).length,
  znam = () => (s().kron ||= []);
export function odkryj(id, cicho) {
  if (!FAKTY[id] || znam().includes(id)) return 0;
  znam().push(id);
  xp('gadka', 6);
  if (!cicho) toast(`Kronika Wołowa: „${FAKTY[id][0]}” (${znam().length} z ${NF})`, 5000);
  if (znam().length === NF) cash(400, 'nagroda od kronikarza za komplet');
  return 1;
}
export const nieznany = () => Object.keys(FAKTY).filter(k => !znam().includes(k));
/* przechodzień opowiada; najpierw rzeczy nieznane */
export function opowiesc() {
  const L = nieznany(),
    id = pickR(L.length ? L : Object.keys(FAKTY));
  return { id, t: FAKTY[id][3] };
}
const miejsce = k => W.places[k]?.door || (W.places[k]?.x !== undefined ? W.places[k] : null);
/* widokówka: złota godzina, bez deszczu */
export function widokowka(id) {
  const d = miejsce(FAKTY[id][2]);
  if (!d) return null;
  let c = null;
  const nx = d.nx || 0.7,
    nz = d.nz || 0.7;
  G.pogoda = 0;
  try {
    c = C.shot({ p: [d.x, d.z], e: [nx * 24 - nz * 11, 4.2, nz * 24 + nx * 11], l: [-nx * 4, 7, -nz * 4], f: 52, t: 18.3, raw: 1, nokey: 1 }, 760, 420);
  } catch (e) {
    console.error(e);
  }
  delete G.pogoda;
  return c;
}
const pc = new Map();
export async function karta(id) {
  const F = FAKTY[id];
  if (!pc.has(id)) {
    const c = widokowka(id);
    if (c) pc.set(id, c);
  }
  return new Promise(r => {
    const o = modal(
      '<button class="x">Schowaj</button><h2></h2><div class="k"></div><p class="t"></p><p style="opacity:.65;font-size:14px">Prawdziwa historia miasta. Źródło: Wikipedia, hasło „Wołów”.</p>'
    );
    o.s.querySelector('h2').textContent = F[0];
    o.s.querySelector('.t').textContent = F[1];
    const c = pc.get(id);
    if (c) {
      c.style.cssText = 'width:100%;border:10px solid #f3ead2;box-shadow:0 6px 24px #0008;display:block';
      o.s.querySelector('.k').append(c);
    }
    o.onclose = r;
  });
}
/* zakładka w menu */
export function rysujKronike(v) {
  v.innerHTML = `<p>Zebrane: ${znam().length} z ${NF}. Pytaj ludzi i czytaj tabliczki przy zabytkach. Te wpisy nie są wymyślone: pochodzą głównie z hasła „Wołów” w Wikipedii.</p>`;
  for (const id in FAKTY) {
    const b = document.createElement('button');
    b.className = 'op';
    const k = znam().includes(id);
    b.disabled = !k;
    b.textContent = k ? FAKTY[id][0] : '…';
    b.onclick = () => karta(id);
    v.append(b);
  }
}
const QUIZ = [
  ['Od czego wzięła się nazwa miasta?', ['Od wołu', 'Od wołania', 'Od waluty'], 'nazwa'],
  ['Ile osób przeżyło dżumę w 1585 roku?', ['375', '3750', '37'], 'dzuma'],
  ['Kto zbudował organy u świętego Wawrzyńca?', ['Casparini', 'Chopin', 'Lampa z ekipą'], 'wawrzyniec'],
  ['W którym roku przyjechał pierwszy pociąg?', ['1874', '1922', 'Jeszcze jedzie'], 'kolej'],
  ['Na jakim planie stoi więzienie?', ['Krzyża', 'Pięcioletnim', 'Koła'], 'wiezienie'],
  ['Kto kazał zbudować pierwszy zamek?', ['Władysław Wygnaniec', 'Kazimierz Wielki', 'Rada miejska'], 'zamek'],
  ['Jak długo Wołów był stolicą księstwa?', ['22 lata', '220 lat', 'Do wczoraj'], 'ksiestwo'],
  ['Kto stawiał kościół świętego Karola?', ['Karmelici', 'Krzyżacy', 'Spółdzielnia'], 'karol']
];
export function setupKronika() {
  const uz = {};
  for (const id in FAKTY) {
    const k = FAKTY[id][2],
      d = miejsce(k);
    if (!d) {
      console.warn('kronika: brak miejsca', k);
      continue;
    }
    const i = (uz[k] = (uz[k] || 0) + 1),
      [x, z] = W.nearFree(d.x + (d.nx || 0) * 3 + (d.nz || 0) * (3 + i * 2.4), d.z + (d.nz || 0) * 3 - (d.nx || 0) * (3 + i * 2.4));
    W.prop(C.scene, (g, c) => {
      g.box(x, z, 0.07, 0.07, 0, 1.15, 0, c('#2a2622'));
      g.box(x, z, 0.62, 0.05, 1.0, 1.42, Math.atan2(d.nx || 0, d.nz || 1), c('#8a7a4a'));
    });
    G.spots.push({
      x,
      z,
      r: 2,
      label: () => (znam().includes(id) ? 'Tabliczka: ' : 'Przeczytaj tabliczkę: ') + FAKTY[id][0],
      fn: async () => {
        odkryj(id);
        await karta(id);
      },
      icon: 'i',
      name: 'Tabliczka',
      ic: '#9fb8c8',
      when: () => !G.job
    });
  }
  const d = W.places.ratusz.door,
    [x, z] = W.nearFree(d.x - 7, d.z + 5),
    o = { coat: '#5a5040', hat: 'fedora', hatC: '#3a3428', must: 1, age: 0.9, scarf: '#6a2a2a' },
    a = npc(o, x, z, 'Kronikarz Antoni', { ghost: 1 });
  G.spots.push({
    x: a.x,
    z: a.z,
    r: 2.6,
    label: 'Pogadaj: Kronikarz Antoni',
    icon: 'i',
    ic: '#9fb8c8',
    name: 'Kronikarz Antoni',
    fn: async () => {
      try {
        const r = await ask(
          a.name,
          pickR([
            'Piszę kronikę miasta. Rozdział o dziś zostawiam pusty, bo dziś jeszcze może się wyprzeć.',
            'Ludzie myślą, że historia to wojny. A historia to kto komu nie oddał drabiny.'
          ]),
          [
            'Opowiedz mi coś',
            { t: 'Sprawdź mnie z historii', off: znam().length < 3, s: znam().length < 3 ? 'poznaj najpierw trzy fakty' : 'po 25 zł za dobrą odpowiedź' },
            'Innym razem'
          ],
          a
        );
        if (r === 0) {
          const f = opowiesc();
          await ask(a.name, f.t, ['Zapamiętam'], a);
          odkryj(f.id);
        }
        if (r === 1) {
          const K = (s().quiz ||= {});
          let ok = 0,
            n = 0;
          for (const q of [...QUIZ]
            .sort(() => Math.random() - 0.5)
            .filter(q => K[q[2]] !== s().day)
            .slice(0, 4)) {
            const L = [...q[1]].sort(() => Math.random() - 0.5),
              k = await ask(a.name, q[0], L, a);
            n++;
            K[q[2]] = s().day;
            if (L[k] === q[1][0]) {
              ok++;
              cash(25, 'za wiedzę');
            } else toast('Kronikarz zamyka oczy z bólu');
            odkryj(q[2]);
          }
          if (n) {
            if (ok === n) s().town += 3;
            await ask(
              a.name,
              ok === n
                ? 'Komplet. Pan by mógł prowadzić wycieczki. Uczciwe zajęcie, niech pan rozważy.'
                : `Dobrych odpowiedzi: ${ok}. Reszta wejdzie do rozdziału „Legendy”.`,
              ['Do widzenia'],
              a
            );
          } else await ask(a.name, 'Na dziś wszystko już pana wypytałem. Jutro też jest dzień, a pojutrze już historia.', ['Wrócę'], a);
        }
      } catch {}
    }
  });
}
