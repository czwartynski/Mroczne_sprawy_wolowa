// Targowisko: giełda plotek. Plotka: 1 zasłyszana, 2 potwierdzona (działa), 3 obalona. Stan w s.plotki, premie w s.fl.p_<klucz>.
import * as W from './world.js';
import * as C from './core.js';
import { ui, toast, ask, modal, monte } from './ui.js';
import { S } from './audio.js';
import { ITEMS, npc, social, inH, rep } from './city.js';
const { G, xp, cash, give, pickR, dist } = C,
  s = () => C.s;
export const notes = () => (s().plotki ||= {});
const rada = k => () => !s().council[k];

/* ---------- plotki: t prawda, n fałsz, ok potwierdzenie, nie sprostowanie, ef skutek w grze ---------- */
export const PLOTKI = {
  kurek: {
    c: 'rada',
    h: 'Kurek i kolejka',
    gdy: rada('kurek'),
    t: [
      'Kurek marzy o Syrenie. Talonu nie trzeba, wystarczy szepnąć kierownikowi Motozbytu, żeby go przesunął na liście.',
      'Kolejkę po auta układa szwagier Kurka. Tylko że szwagier z Kurkiem nie gada. Z tobą by pogadał.'
    ],
    n: ['Kurek? Ten bierze tylko w rowerach. Ma ich już jedenaście.'],
    ok: 'Zgadza się. Lista jest ołówkiem. Gumka kosztuje dwieście.',
    nie: 'Bzdura. Kurek ma lęk przed wszystkim, co ma mniej niż cztery koła. Chodzi o Syrenę.',
    ef: 'Kurek: zamiast talonu wystarczy 200 zł za miejsce w kolejce'
  },
  pliszka: {
    c: 'rada',
    h: 'Dług Pliszki',
    gdy: rada('pliszka'),
    t: [
      'Pliszka wisi Zamkowym, ale połowę już spłacił. W serwantkach żony.',
      'Hrabia odpuścił Pliszce połowę długu. Pliszka się wstydzi i mówi wszystkim, że całość.'
    ],
    n: ['Pliszka? On nie jest dłużny. To jemu wiszą. Nawet Hrabia.'],
    ok: 'Tak jest. Sto dwadzieścia pięć i chłop śpi spokojnie.',
    nie: 'Kto panu to wcisnął? Pliszka jest dłużny nawet szatniarzowi. Ale połowę Zamkowym oddał.',
    ef: 'Pliszka: dług do spłacenia spada z 250 do 125 zł'
  },
  sowa: {
    c: 'rada',
    h: 'Zeszyt radnej Sowy',
    gdy: rada('sowa'),
    t: [
      'Sowa zbiera opinie o ludziach. W zeszycie, stopnie jak w szkole. Trójka jej wystarcza.',
      'Radna Sowa udaje kamień, ale jak dwie babcie wystawią dobrą opinię, to mięknie.'
    ],
    n: ['Sowa bierze. W złocie. Trzyma to w wypchanej sowie.'],
    ok: 'Prawda. Ja jej sama powiedziałam o panu: trója z plusem. Plus za kapelusz.',
    nie: 'Sowa? W złocie? Ona zwraca nawet próbki. Trzeba po prostu kilku dobrych opinii.',
    ef: 'Sowa: wystarczy 6 sympatii miasta zamiast 15'
  },
  gawron: {
    c: 'rada',
    h: 'Spacery Gawrona',
    gdy: rada('gawron'),
    t: [
      'Ta w czerwonym płaszczu od Gawrona to żona weterynarza. Wtorki, czwartki i kiedy weterynarz jedzie do krowy.',
      'Gawron i pani weterynarzowa. Pod trzecim kasztanem. Mam nawet rozkład.'
    ],
    n: ['Gawron chodzi do parku karmić kaczki. Tylko tyle. Człowiek o czystym sercu.'],
    ok: 'Trzeci kasztan, wpół do dziewiątej. Punktualny bardziej niż pociąg.',
    nie: 'Kaczek tam nie ma od wojny. Jest weterynarzowa i trzeci kasztan.',
    ef: 'Gawron: przekonasz go bez zdjęcia'
  },
  dudek: {
    c: 'rada',
    h: 'Ogórek Dudka',
    gdy: rada('dudek'),
    t: [
      'Dudek po jednej butelce i kiszonym ogórku podpisze akt chrztu. I zapomni, co podpisał.',
      'Dudek gada tylko o suchym pysku. Daj ogórka, a będzie milczał jak ogórek.'
    ],
    n: ['Dudek? Od Wielkanocy nie pije. Liczy dni kreskami na mównicy.'],
    ok: 'Ogórek, tak. Najlepiej od Genowefy. Potem milczy jak beczka.',
    nie: 'Kreski na mównicy to butelki, nie dni. Jedna i ogórek wystarczą.',
    ef: 'Dudek: jedna butelka zamiast dwóch, nie wygada się na sesji'
  },
  sedzia: {
    c: 'sad',
    h: 'Weksle sędziego',
    gdy: () => 1,
    t: [
      'Rokita przegrał togę. Dosłownie. Sądzi w pożyczonej.',
      'Sędzia ma weksle u trzech ludzi. Do pierwszego krucho, więc teraz taniej go kupić niż pożyczyć.'
    ],
    n: ['Rokita nie gra. Karty trzyma, bo zbiera obrazki.'],
    ok: 'Toga jest z teatru w Legnicy. Metka jeszcze wisi, na wypadek zwrotu.',
    nie: 'Zbiera obrazki, owszem. Głównie damy. I głównie nie w tę stronę.',
    ef: 'Sędzia: koperta 180 zł zamiast 300, łatwiejsza partia i groźba'
  },
  straz: {
    c: 'straz',
    h: 'Taryfa strażników',
    gdy: () => 1,
    t: ['Strażnikom nie wypłacili premii. Biorą połowę, byle dziś.', 'Pensje strażnikom obcięli o jedną trzecią. Sumienia same obcięły się o połowę.'],
    n: ['Strażnikom podnieśli pensje. Teraz to już tylko w dewizach.'],
    ok: 'Brat szwagra tam stoi. Połowa ceny i jeszcze wyda resztę.',
    nie: 'Podnieśli? Chyba kołnierze. Biedni są, biorą połowę.',
    ef: 'Strażnicy: łapówka o połowę tańsza'
  },
  klawisze: {
    c: 'wiez',
    h: 'Klawisze i motocykl',
    gdy: () => s().m < 9,
    t: [
      'Klawisze w więzieniu jedzą to samo co więźniowie. Za pół ceny udadzą ślepych.',
      'Na murze stoi taki, co robi zbiórkę na motocykl. Brakuje mu dwóch kół i ramy. Każda wpłata się liczy.'
    ],
    n: ['Klawiszy wymienili na nowych, z Wrocławia. Nikt nie bierze, nikt nie mówi, nikt nie mruga.'],
    ok: 'Potwierdzam. Siedziałem. Zupa ta sama po obu stronach krat, tylko łyżki mają lepsze.',
    nie: 'Nowi? To ci sami, tylko im czapki wyprali.',
    ef: 'Klawisze: łapówka o połowę tańsza'
  },
  patrole: {
    c: 'straz',
    h: 'Zmiana warty',
    gdy: () => 1,
    t: [
      'Patrole zmieniają się o drugiej. W nocy i po południu. Pół godziny szukają ołówka, żeby się podpisać.',
      'O drugiej milicja zdaje zmianę. Do wpół do trzeciej miasto pilnuje się samo.'
    ],
    n: ['Zmianę patroli mają o ósmej wieczorem. Wtedy całe miasto jest puste, mówię panu.'],
    ok: 'O drugiej, tak. Mają jeden ołówek kopiowy na całą komendę.',
    nie: 'O ósmej to oni jedzą kolację. Na ulicy. Zmiana jest o drugiej, dzień i noc.',
    ef: 'Od 2:00 do 2:30 i od 14:00 do 14:30 na ulicach nie ma patroli'
  },
  paczki: {
    c: 'klany',
    h: 'Kto sypie paczki',
    gdy: () => 1,
    t: [
      'Cynki o paczkach daje kioskarz. Chodź drugą stroną ulicy i po krzyku.',
      'Kioskarz śledzi każdą paczkę. Wszystko zapisuje na marginesie „Trybuny”. Wystarczy omijać kiosk.'
    ],
    n: ['O paczkach sypie sam Semafor. Pije z komendantem z jednego kieliszka.'],
    ok: 'Kioskarz. Donosi razem z poranną prasą.',
    nie: 'Semafor pije sam, nikt mu nie dorówna. To kioskarz, mówię panu.',
    ef: 'Paczki dla ekip: koniec z cynkami na MO'
  },
  tory: {
    c: 'klany',
    h: 'Imieniny Semafora',
    gdy: () => 1,
    t: ['Semafor ma w tym tygodniu imieniny. Nikt mu nigdy nie złożył życzeń. Bał się każdy.'],
    n: ['Semafor nienawidzi, jak się mu kłaniać. Najlepiej przejść i splunąć.'],
    ok: 'Imieniny, tak. Kalendarz mu o wszystkich przypomina, a o nim nikomu. Przekażę, że pan pamiętał.',
    nie: 'Splunąć? Ostatni, co splunął, pilnuje bocznicy w Rawiczu. Życzenia mu pan złóż.',
    ef: 'Torowi: +10 reputacji',
    z: () => rep('tory', 10)
  },
  mlyn: {
    c: 'klany',
    h: 'Sernik Matki Żyto',
    gdy: () => 1,
    t: ['Matka Żyto szuka przepisu na sernik po babce. Ma go zielarka. Kto przekaże, ten rodzina.'],
    n: ['Matka Żyto zamyka interes i idzie do klasztoru. Od poniedziałku.'],
    ok: 'Mam ten przepis. Zapisz pan: dwa kilo sera i żadnych rodzynek. Żadnych. Ludzie się o to rozwodzą.',
    nie: 'Do klasztoru? Ona? Chyba z dostawą. Przepis na sernik jej pan zanieś.',
    ef: 'Młynarze: +10 reputacji',
    z: () => rep('mlyn', 10)
  },
  zamek: {
    c: 'klany',
    h: 'Herb Hrabiego',
    gdy: () => 1,
    t: ['Hrabia nie jest hrabią. Jest z Brzegu Dolnego. Kto udaje, że nie wie, ma u niego otwarte drzwi.'],
    n: ['Hrabia ma papiery od samego cesarza. Oprawione. Pytać go o nie, to się ucieszy.'],
    ok: 'Z Brzegu, z Brzegu. To taki wizerunek, rozumie pan. Mówić „jaśnie panie” i nie mrugać.',
    nie: 'Od cesarza? To etykieta z czekolady. Proszę o to nie pytać.',
    ef: 'Zamkowi: +10 reputacji',
    z: () => rep('zamek', 10)
  },
  franek: {
    c: 'sad',
    h: 'Rękaw Franka',
    gdy: () => 1,
    t: [
      'Franek chowa damę w lewym rękawie. Ma tam nawet kieszonkę. Żona mu wyszyła.',
      'Patrz Frankowi na lewy mankiet. Kichnie, to dama już pojechała. Frajer mówi mu jeszcze „na zdrowie”.'
    ],
    n: ['Franek gra czysto. Oko w oko. Ludzie po prostu nie umieją przegrywać.'],
    ok: 'Lewy mankiet. Szwagierka szyła kieszonkę, była z niej bardzo dumna.',
    nie: 'Czysto? On kantuje nawet w pasjansa. Lewy mankiet.',
    ef: 'Franek Trzykartka: +35% szans, że złapiesz go na podmianie'
  },
  zn_Delikatesy: {
    c: 'sklepy',
    h: 'Waga w Delikatesach',
    gdy: () => 1,
    t: ['W Delikatesach waga waży razem z palcem kierownika. Szepnij, że wiesz, a palec zejdzie.'],
    n: ['W Delikatesach w piątek rozdają szynkę. Za darmo. Trzeba tylko powiedzieć, że się jest z komitetu.'],
    ok: 'Palec, tak. Czterdzieści deka palca. Proszę powiedzieć, że z polecenia.',
    nie: 'Za darmo to tam jest kolejka. Ale palec na wadze jest prawdziwy.',
    ef: 'Delikatesy: ceny niższe o 20%'
  },
  'zn_Artykuły żelazne': {
    c: 'sklepy',
    h: 'Drugi gatunek',
    gdy: () => 1,
    t: ['W żelaznym jest drugi gatunek. Taki sam jak pierwszy, tylko tańszy i trzeba mrugnąć.'],
    n: ['Żelazny jutro zamykają. Kierownik uciekł z gwoździami.'],
    ok: 'Drugi gatunek leży pod ladą. Różni się tym, że jest.',
    nie: 'Kierownik był u dentysty. Gwoździe też są. I drugi gatunek pod ladą.',
    ef: 'Artykuły żelazne: ceny niższe o 20%'
  },
  zn_Krawiec: {
    c: 'sklepy',
    h: 'Nadwyżka krawca',
    gdy: () => 1,
    t: ['Krawcowi zostają ścinki z mundurów. Z tych ścinków szyje całe mundury. Dla stałych klientów taniej.'],
    n: ['Krawiec szyje tylko z papieru. Po deszczu człowiek zostaje w guzikach.'],
    ok: 'Mąż ma od niego spodnie. Państwowe z przodu, prywatne z tyłu.',
    nie: 'Z papieru to on ma rachunki. Sukno jest milicyjne i dla swoich tańsze.',
    ef: 'Krawiec: ceny niższe o 20%'
  },
  ekipa: {
    c: 'ekipa',
    h: 'Szkolenie wyjazdowe',
    gdy: () => 1,
    t: ['Ci pana koledzy mają szkolenia po nocach w suterenie szkoły wieczorowej. Woźny wpuszcza za flaszkę, nie za sto dwadzieścia.'],
    n: ['Ten pana Lampa to milicjant. Od urodzenia. Ma legitymację pod wąsem, którego nie nosi.'],
    ok: 'Suterena, tak. Po kursie dają dyplom, ale bez nazwiska.',
    nie: 'Lampa milicjantem? On się boi własnego dzwonka. Ćwiczą w suterenie, to prawda.',
    ef: 'Trening ekipy: 70 zł zamiast 120'
  },
  teofil: {
    c: 'ludzie',
    h: 'Skarbnik się poci',
    gdy: () => s().m < 5,
    t: [
      'Teofil z banku ma siedmioro dzieci i ósme w drodze. Kto go spyta o dzieci, temu powie wszystko.',
      'Teofil kupuje marchew na sztuki. Przy siódemce dzieci. Mięknie, jak mu ktoś współczuje.'
    ],
    n: ['Teofil z banku to kawaler. Bogaty. Jada kawior i śmieje się przez sen.'],
    ok: 'Ósme w drodze. W przychodni mówią do niego po imieniu.',
    nie: 'Kawaler? To siedem małych Teofilów wzięło się z loterii? Pan go o dzieci spyta.',
    ef: 'Teofil: wszystkie rozmowy łatwiejsze o 20%'
  },
  irena: {
    c: 'ludzie',
    h: 'Irena z centrali',
    gdy: () => s().m < 8,
    t: ['Irena z centrali mówi każdemu, że rozmowa jest nagrywana. Nie ma czym. Zapamiętuje. Kto o tym wie, tego się boi.'],
    n: ['Irena z centrali jest głucha jak pień. Dlatego tak dobrze łączy.'],
    ok: 'Jak z siostrą rozmawiałam, to się Irena wtrąciła, że siostra kłamie. I miała rację.',
    nie: 'Głucha? Ona słyszy, jak pan podnosi słuchawkę. I jeszcze doradzi, czy warto dzwonić.',
    ef: 'Telefonistka Irena: rozmowa łatwiejsza o 20%'
  },
  halina: {
    c: 'ludzie',
    h: 'Halina poleca',
    gdy: () => 1,
    t: ['Halina z Byka poleca pana całej ulicy. Nie wiem, za co. Pan pewnie też nie.'],
    n: ['Halina wychodzi za kierownika kina. Zaproszenia już drukują, tylko on o tym jeszcze nie słyszał.'],
    ok: 'Poleca, poleca. Moja siostra też już poleca, chociaż pana nie widziała.',
    nie: 'Za kierownika? On jest żonaty z projektorem. Halina za panem stoi murem.',
    ef: 'Miasto: +5 sympatii',
    z: () => {
      s().town += 5;
    }
  },
  okna: {
    c: 'ludzie',
    h: 'Miejski monitoring',
    gdy: () => 1,
    t: [
      'Babcie w oknach mają dyżury. Trzy zmiany, poduszka pod łokcie, widać aż do rogu. Kto się ukłoni, tego nie zapisują.',
      'Miejski monitoring ma w tym mieście siedemdziesiąt lat i chustkę. Ukłon w stronę firanki działa cuda.'
    ],
    n: ['Te babcie w oknach to dekoracja. Komitet kazał siedzieć na Pierwszego Maja i tak już zostało.'],
    ok: 'Ukłon, dwa słowa o stawach i i zapominają. Do środy.',
    nie: 'Jaki komitet? Moja matka tam siedzi! Trzecia zmiana. Trzeba się po prostu kłaniać.',
    ef: 'Ukłony dla okien: +4 sympatii miasta',
    z: () => {
      s().town += 4;
    }
  },
  rob_przemyt: {
    c: 'robota',
    h: 'Gruby Olo szuka kierowcy',
    gdy: () => 1,
    t: ['Gruby Olo szuka kierowcy. Nocą, przy szpitalu. Towar nazywa się „meble”. Meble podobno chlupią.'],
    n: ['Olo skończył z wożeniem. Zapisał się do spółdzielni i śpiewa w chórze.'],
    ok: 'Olo stoi przy szpitalu po dwudziestej. Mówi, że to przedsiębiorstwo. Przedsiębiorstwo to on i Nysa.',
    nie: 'W chórze to on wozi organistę. Szuka kierowcy, przy szpitalu, nocą.',
    ef: 'Nowe zlecenie: Gruby Olo, okolice szpitala, od 20:00 do 5:00'
  },
  rob_swiadek: {
    c: 'robota',
    h: 'Mecenas potrzebuje świadka',
    gdy: () => 1,
    t: ['Mecenas Tarnina kręci się pod sądem. Świadek mu się rozmyślił. Płaci temu, kto świadka domyśli z powrotem.'],
    n: ['Mecenas Tarnina rzucił prawo i hoduje nutrie. Na czapki. Zamówienia ma do wiosny.'],
    ok: 'Pod sądem, w godzinach urzędowania. Pozna go pan po teczce i rozpaczy.',
    nie: 'Nutrie hoduje jego brat. Mecenas stoi pod sądem i szuka kogoś z gadką.',
    ef: 'Nowe zlecenie: mecenas Tarnina, przy sądzie, od 8:00 do 17:00'
  }
};
const CN = {
  rada: 'radnych',
  sad: 'sędziego i karty',
  straz: 'patrole',
  wiez: 'więzienie',
  klany: 'ekipy',
  sklepy: 'sklepy',
  ekipa: 'twoją ekipę',
  ludzie: 'ludzi z miasta',
  robota: 'robotę'
};

/* ---------- stali bywalcy ---------- */
const w = (coat, o = {}) => ({ woman: 1, coat, hat: 'chusta', scarf: '#7a2a24', ...o }),
  m = (coat, o = {}) => ({ coat, hat: 'kaszkiet', hatC: '#2e2a24', long: 0, ...o });
export const BYWALCY = [
  {
    id: 'genia',
    n: 'Genowefa Pietruszka',
    h: [5, 15],
    at: [214, 209.9],
    o: w('#4c5a3c', { fat: 1.18 }),
    c: ['rada', 'sklepy', 'ludzie'],
    sell: ['ziemniak', 9],
    promo: 1,
    hi: [
      'Kto kupi dwa kilo, temu trzecią plotkę powiem za darmo. Trochę przechodzona.',
      'Ziemniak do ręki, ucho do mnie. Tak się tu robi zakupy.',
      'Siatkę pan ma? Papieru nie ma od wiosny. Gazetę daję, ale z wczoraj.',
      'Marchew świeża, wieści świeższe. Jedno i drugie zwiędnie do kolacji.'
    ]
  },
  {
    id: 'fela',
    n: 'Ciotka Fela od jaj',
    h: [6, 14],
    at: [222, 209.9],
    o: w('#6a4a44', { scarf: '#c9c0a4' }),
    c: ['ludzie', 'ekipa', 'rada'],
    sell: ['chleb', 12],
    hi: [
      'Jajka swojskie, spod kury. Państwowe są tańsze, ale ich nie ma.',
      'Pan od Lampy? Nie, nie mówię głośno. Ja mówię średnio.',
      'Kto smaruje, ten słucha. Smalec dziś z cebulką.',
      'Przez ostatnie pół godziny zmieniło się wszystko. Pan stanie bliżej, bo krzyczeć nie będę.'
    ]
  },
  {
    id: 'cegielka',
    n: 'Pan Cegiełka od starzyzny',
    h: [8, 17],
    at: [230, 209.9],
    o: m('#4a3a28', { must: 1, fat: 1.12 }),
    c: ['sklepy', 'wiez', 'ekipa'],
    sell: ['drut', 14],
    hi: [
      'Wszystko używane. Informacje też. Stan: dobry minus.',
      'Ten zegar chodził jeszcze przedwczoraj. Potem poszedł.',
      'Mam klucz do drzwi, których już nie ma. Kolekcjonerski.',
      'Zwrotów nie przyjmuję. Jutro stoję w Oleśnicy.'
    ]
  },
  {
    id: 'zyga',
    n: 'Zyga Dychawica, tragarz',
    h: [7, 19],
    at: [209.5, 213],
    o: m('#3a4148', { fat: 1.2 }),
    c: ['klany', 'robota', 'straz'],
    hi: [
      'Noszę. Paczki, szafy i to, co ludzie gadają przy szafach.',
      'Pracuję na własny kręgosłup. Umowa ustna, kręgosłup też.',
      'Na parter taniej. Na trzecie piętro dopłata, bo prawdę też trzeba wnieść.',
      'Szukasz pan roboty czy tylko tak stoisz? Bo za stanie to płacą w urzędzie.'
    ]
  },
  {
    id: 'walenty',
    n: 'Pan Walenty, emeryt',
    h: [10, 20],
    at: [221.2, 215.6],
    o: m('#55504a', { hat: 'fedora', hatC: '#33302a', must: 1, hair: '#8a857a', long: 1 }),
    c: ['sad', 'straz', 'rada'],
    card: 1.0,
    hi: [
      'Zasady są proste. Pan patrzy, ja mieszam, pan płaci.',
      'Trzydzieści lat w urzędzie. Wiem, gdzie leży każda teczka i kto pod nią.',
      'Ja nie plotkuję. Ja prowadzę archiwum. Opłata skarbowa do ręki.',
      'Za moich czasów donosiło się na piśmie. W trzech egzemplarzach.'
    ]
  },
  {
    id: 'bronka',
    n: 'Bronka od kwiatów',
    h: [13, 22],
    at: [226, 209.9],
    o: w('#54303a', { hat: 'none', hair: '#8a6a3a' }),
    c: ['ludzie', 'rada', 'klany'],
    sell: ['czekolada', 28],
    hi: [
      'Goździk dla żony, róża dla drugiej, wieniec dla obu? Zestaw wychodzi taniej.',
      'Z bukietów wiem więcej niż ksiądz. I u mnie bez pokuty.',
      'Pan to z tych, co kupują kwiaty dopiero po fakcie.',
      'Goździki na Dzień Kobiet, goździki na akademię, goździki na pogrzeb. Innych nie przysyłają.'
    ]
  },
  {
    id: 'mietek',
    n: 'Rudy Mietek, karciarz',
    h: [14, 22],
    at: [223.6, 215.4],
    o: m('#5a3a28', { hair: '#8a4a1c', hat: 'fedora', hatC: '#3a2a1c' }),
    c: ['sad', 'klany', 'robota'],
    card: 1.4,
    hi: [
      'Pan siada, pan się godzi na zasady. Zasady mam w głowie. Dziś trochę inne niż wczoraj.',
      'Karta nie kłamie. Kłamie ten, kto rozdaje.',
      'Jak przyjdzie milicja, to gramy w wojnę. O zapałki.',
      'Na kredyt nie gram. Ostatni, co był winien, przeniósł się do Zgorzelca.'
    ]
  },
  {
    id: 'szczurek',
    n: 'Szczurek',
    h: [21, 5],
    at: [207.4, 216.4],
    o: m('#23211f', { fat: 0.94 }),
    c: ['wiez', 'klany', 'straz', 'robota'],
    sell: ['butelka', 15],
    hi: [
      'Światło mi szkodzi. Mów pan ciszej.',
      'Nocna zmiana, panie. Bez kolejki i bez pokwitowania.',
      'Faktury za milczenie nie wystawiam. Domiaru od milczenia jeszcze nie wymyślili.',
      'O panu nic nie powiem. O innych owszem.'
    ]
  },
  {
    id: 'marta',
    n: 'Cicha Marta',
    h: [22, 5],
    at: [231.5, 214.5],
    o: w('#2a2830', { hat: 'none', hair: '#1a1410' }),
    c: ['rada', 'ludzie', 'sad', 'sklepy', 'ekipa'],
    sell: ['papierosy', 14],
    hi: [
      'Mówią na mnie Cicha, bo słucham.',
      'O tej porze prawda jest tańsza, bo nikt jej nie widzi.',
      'Dzień dobry jest za darmo. Dalej jest płatne.',
      'Proszę nie patrzeć w okna. Okna patrzą same i mają lepszą pamięć.'
    ]
  }
];
const day = () => {
  const f = s().fl;
  if (!f.targ || f.targ.d !== s().day) f.targ = { d: s().day };
  return f.targ;
};
const zna = (b, k) => b.c.includes(PLOTKI[k].c),
  st = k => notes()[k]?.st || 0;
/* losuje plotkę; raz obalona wraca już tylko jako prawda */
export function heard(b, fp = 0.35, only) {
  const L = Object.keys(PLOTKI).filter(k => (!b || zna(b, k)) && (!only || PLOTKI[k].c === only) && PLOTKI[k].gdy() && st(k) % 3 === 0);
  if (!L.length) return null;
  const k = pickR(L),
    P = PLOTKI[k],
    f = !notes()[k] && Math.random() < fp,
    i = (Math.random() * (f ? P.n : P.t).length) | 0;
  notes()[k] = { st: 1, f: f ? 1 : 0, i, w: b?.id || 'ucho', d: s().day, od: b?.n || 'podsłuchane' };
  xp('gadka', 5);
  return k;
}
export const tekst = k => {
  const q = notes()[k],
    P = PLOTKI[k];
  return (q.f ? P.n : P.t)[q.i] || P.t[0];
};
const who = id => (id === 'ucho' ? 'podsłuchane' : BYWALCY.find(b => b.id === id)?.n || 'ktoś z targu');
/* druga osoba potwierdza (true) albo prostuje (false) */
export function check(k, b) {
  const q = notes()[k],
    P = PLOTKI[k];
  if (!q || q.st !== 1 || (b && q.w === b.id)) return null;
  q.kto = b?.id;
  if (q.f) {
    q.st = 3;
    xp('gadka', 6);
    return false;
  }
  q.st = 2;
  s().fl['p_' + k] = 1;
  P.z?.();
  xp('gadka', 14);
  S.good();
  return true;
}
const HE = [
  'Niech pan pochyli głowę. ',
  'Nie ode mnie pan to ma. ',
  'Mówię raz, bez powtórek. ',
  'Pan siada, bo pan upadnie. ',
  'Między nami i całym targiem: ',
  'Proszę nie notować. No dobrze, proszę notować. ',
  'Treść dla dorosłych. ',
  'Źródło: ja. '
];
const NIC = [
  'Dziś już nic nie mam. Miasto też musi czasem odpocząć.',
  'Wszystko panu powiedziałem. Teraz to pan mógłby mnie.',
  'Pusto. Nawet zmyślone się skończyły.',
  'Wszystko poszło. Dostawa jutro, jak dowiozą.'
];
const tell = async (a, b, fp, only) => {
  const k = heard(b, fp, only);
  if (!k) {
    await ask(b.n, b.o.woman ? NIC[2] : pickR(NIC), ['Szkoda'], a);
    return;
  }
  await ask(b.n, pickR(HE) + tekst(k), ['Zapamiętam'], a);
  toast('Nowa plotka w notesie. Sprawdź ją u kogoś innego.');
};

async function gadaj(a, b) {
  const D = day();
  let hi = pickR(b.hi);
  if (D['zly_' + b.id]) return toast(`${b.n}: „Z panem dziś nie gadam. Jutro mi przejdzie.”`);
  for (;;) {
    const U = k => D[k + b.id],
      N = notes(),
      K = Object.keys(N).filter(k => PLOTKI[k]),
      open = K.filter(k => st(k) === 1 && N[k].w !== b.id && !N[k]['x' + b.id]),
      sell = K.filter(k => (st(k) === 2 || st(k) === 1) && !N[k].sp && !zna(b, k)),
      O = [],
      lim = b.promo ? 2 : 1,
      kup = U('buy') || 0;
    if (b.sell)
      O.push({
        k: 'buy',
        t: `Kup: ${ITEMS[b.sell[0]][0].toLowerCase()} (${b.sell[1]} zł)`,
        off: s().money < b.sell[1],
        s: kup >= lim ? 'towar jest, plotki na dziś już nie' : b.promo ? `co trzecia plotka gratis, kupione: ${kup}` : 'plotka w cenie'
      });
    if (b.card)
      O.push({
        k: 'card',
        t: 'Zagraj o plotkę (stawka 20 zł)',
        off: s().money < 20 || (U('card') || 0) > 2,
        s: (U('card') || 0) > 2 ? 'na dziś ma dość' : 'trzy karty'
      });
    O.push(
      { k: 'talk', t: `Pociągnij za język o ${CN[b.c[0]]} i nie tylko`, off: !!U('talk'), s: U('talk') ? 'już dziś próbowałeś' : 'rozmowa' },
      { k: 'chk', t: 'Sprawdź zasłyszaną plotkę', off: !open.length, s: open.length ? `do sprawdzenia: ${open.length}` : 'nie masz czego sprawdzać' }
    );
    if (b.c.includes('robota')) O.push({ k: 'job', t: 'Kto szuka kogoś do roboty?', off: !!U('job') || s().money < 10, s: '10 zł za adres' });
    O.push(
      { k: 'sell', t: 'Sprzedaj plotkę', off: !sell.length, s: sell.length ? '' : 'nic, czego by tu nie wiedzieli' },
      { k: 'note', t: 'Zajrzyj do notesu' },
      { k: 'no', t: 'Odejdź' }
    );
    const c = O[await ask(b.n, hi, O, a)].k;
    hi = pickR([
      'Coś jeszcze? Stoi pan na miejscu dla klientów.',
      'No, słucham. A właściwie to mówię.',
      'I co dalej?',
      'Dodać do koszyka?',
      'Tylko niech pan nie mówi, że ode mnie. No, chyba że dobrze zapłacą.'
    ]);
    if (c === 'no') return;
    if (c === 'buy') {
      cash(-b.sell[1], ITEMS[b.sell[0]][0].toLowerCase());
      give(b.sell[0]);
      if (kup < lim) {
        D['buy' + b.id] = kup + 1;
        await tell(a, b, 0.35);
        if (b.promo && kup === 1) {
          await ask(b.n, 'Dwie pieczątki. Trzecia plotka gratis, zgodnie z regulaminem promocji.', ['Należy mi się'], a);
          await tell(a, b, 0.5);
        }
      }
    }
    if (c === 'card') {
      D['card' + b.id] = (U('card') || 0) + 1;
      if (await monte(b.card)) {
        cash(20, 'wygrana');
        await tell(a, b, 0.2);
      } else {
        cash(-20, 'przegrana');
        hi = 'Przegrał pan, ale z klasą. Klasa trzecia. Pieniędzy nie zwracam.';
      }
    }
    if (c === 'talk') {
      D['talk' + b.id] = 1;
      const r = await social(
        a,
        pickR(['A co ja z tego będę miał? Oprócz satysfakcji.', 'Pan pyta, jakby pan wiedział, o co.', 'Zależy, kto pyta i czy to nie do protokołu.']),
        { price: 30, bluff: 'Podaj się za reportera z gazety', look: ['garnitur'] }
      );
      if (r === 'betrayed') {
        D['zly_' + b.id] = 1;
        s().town -= 1;
        return toast(`${b.n}: obraza do jutra. Publiczna.`);
      }
      if (r) await tell(a, b, r === 'scare' ? 0.5 : 0.25);
    }
    if (c === 'job') {
      D['job' + b.id] = 1;
      cash(-10, 'adres');
      await tell(a, b, 0.25, 'robota');
    }
    if (c === 'chk') {
      const L = open.slice(0, 7),
        k = L[await ask(b.n, 'Co pan niby słyszał?', [...L.map(k => ({ t: PLOTKI[k].h, s: 'źródło: ' + who(N[k].w) })), 'Nic takiego'], a)];
      if (!k) continue;
      if (!zna(b, k)) {
        N[k]['x' + b.id] = 1;
        const e = BYWALCY.filter(q => zna(q, k) && q.id !== N[k].w);
        await ask(
          b.n,
          `Nie mój dział. Przełączam: ${e
            .map(q => `${q.n} (${q.h[0]}:00–${q.h[1]}:00)`)
            .slice(0, 3)
            .join(', ')}.`,
          ['Dzięki'],
          a
        );
        continue;
      }
      const P = PLOTKI[k];
      if (check(k, b)) {
        await ask(b.n, P.ok, ['No proszę'], a);
        toast('Potwierdzone. ' + P.ef, 6000);
      } else {
        await ask(b.n, P.nie, ['Czyli bujda'], a);
        toast('Obalone. Prawdziwa wersja jeszcze do ciebie wróci.');
      }
    }
    if (c === 'sell') {
      const L = sell.slice(0, 7),
        k =
          L[
            await ask(
              b.n,
              'Pan ma coś dla mnie? To jakby kot przyniósł mysz z kokardą.',
              [...L.map(k => ({ t: PLOTKI[k].h, s: st(k) === 2 ? 'pewna, 25 zł' : 'niesprawdzona, 12 zł' })), 'Jednak nie'],
              a
            )
          ];
      if (!k) continue;
      N[k].sp = 1;
      cash(st(k) === 2 ? 25 : 12, 'za plotkę');
      xp('gadka', 4);
      if (st(k) === 1 && N[k].f) {
        s().town -= 3;
        toast('Do wieczora całe miasto powtarza bzdurę z twoim nazwiskiem', 5000);
      }
    }
    if (c === 'note')
      await new Promise(r => {
        openNotes().onclose = r;
      });
  }
}

/* ---------- notes ---------- */
export function renderNotes(v) {
  const N = notes(),
    K = Object.keys(N),
    add = (t, x) => {
      const e = document.createElement(t);
      e.textContent = x;
      v.append(e);
      return e;
    };
  if (!K.length) add('p', 'Żadnych plotek. Na targowisku miejskim sprzedają je na sztuki: kup coś, zagraj w karty, zagadaj albo stań w cieniu i słuchaj.');
  for (const [n, h] of [
    [2, 'Potwierdzone, działają'],
    [1, 'Zasłyszane, do sprawdzenia u kogoś innego'],
    [3, 'Obalone']
  ]) {
    const L = K.filter(k => N[k].st === n && PLOTKI[k]);
    if (!L.length) continue;
    add('h3', `${h} (${L.length})`);
    for (const k of L) {
      const p = add('p', '');
      p.style.margin = '6px 0';
      const b = document.createElement('b');
      b.textContent = PLOTKI[k].h + '. ';
      p.append(b, n === 2 ? `${PLOTKI[k].ef}.` : `„${tekst(k)}” ${n === 1 ? `(${who(N[k].w)})` : 'To była bujda.'}`);
    }
  }
  G.notesLudzie?.(v);
}
export function openNotes() {
  const o = modal('<button class="x">Zamknij</button><h2>Notes</h2><div class="v"></div>');
  renderNotes(o.s.querySelector('.v'));
  return o;
}

/* ---------- miejsce, ludzie, podsłuch ---------- */
export const ears = { a: [], p: 0, next: 0, at: { x: 236, z: 219 } };
const PARY = [
  ['No i mówię ci, Hela, ', 'Ty wiesz, co ona na to? ', 'Podaj dalej: '],
  ['Słuchaj, stary, ', 'Tylko nikomu, bo mnie zamkną. ', 'Mam to z pewnego źródła, od szwagra. ']
];
export function setupTarg() {
  G.notes = renderNotes;
  const V = C.scene,
    wood = ['#4a3a28', '#3f3222', '#55452f'],
    dach = ['#6a1f18', '#4a5a44', '#7a6638', '#3a4a60', '#6a1f18'],
    tow = [
      ['#8a4a1c', '#6a7a3a'],
      ['#b0a488', '#8a7a60'],
      ['#7a2a2a', '#a08a3a'],
      ['#a03a4a', '#c9b070'],
      ['#5a5a58', '#7a6a4a']
    ];
  W.prop(V, (g, c) => {
    for (let i = 0; i < 5; i++) {
      const x = 214 + i * 4,
        z = 211;
      g.box(x, z, 2.8, 1, 0, 0.85, 0, c(wood[i % 3]), 7);
      for (const [a, b] of [
        [-1.5, -0.8],
        [1.5, -0.8],
        [-1.5, 0.7],
        [1.5, 0.7]
      ])
        g.box(x + a, z + b, 0.09, 0.09, 0, 2.3, 0, c('#2e241a'), 7);
      for (let k = 0; k < 6; k++)
        g.box(x - 1.4 + k * 0.56, z - 0.1, 0.56, 2.3, 2.3 + (k % 2) * 0.015, 2.36 + (k % 2) * 0.015, 0, c(k % 2 ? '#a89c80' : dach[i]), 7);
      for (let k = 0; k < 14; k++) {
        const q = x - 1.2 + (k % 7) * 0.4,
          r = 0.13 + ((k * 7) % 3) * 0.02,
          y = z - 0.22 + ((k / 7) | 0) * 0.42,
          cc = c(tow[i][k % 2]);
        g.cone(q, y, r, 0.85, 0.97, 7, cc, k, r * 0.8, 7);
        g.cone(q, y, r * 0.8, 0.97, 1.04, 7, cc, k, 0, 7);
      }
    }
    g.cone(222.4, 214.7, 0.62, 0.7, 0.76, 12, c('#4a3420'), 0, 0.62, 7);
    g.cone(222.4, 214.7, 0.62, 0.755, 0.765, 12, c('#4a3420'), 0, 0, 7);
    g.cone(222.4, 214.7, 0.08, 0, 0.7, 6, c('#2e241a'), 0, 0.08, 7);
    g.box(222.4, 214.7, 0.12, 0.18, 0.76, 0.775, 0.4, c('#e8dfc8'), 7);
    g.box(222.2, 214.55, 0.12, 0.18, 0.76, 0.775, -0.5, c('#a02820'), 7);
    for (const [x, z, r] of [
      [208, 211.6, 0.5],
      [208.9, 211.1, 0.1],
      [206.4, 217.2, 0.4],
      [232.6, 211.6, 0.2]
    ]) {
      g.box(x, z, 0.6, 0.5, 0, 0.42, r, c('#4f3d28'), 7);
      g.box(x, z, 0.64, 0.06, 0.16, 0.22, r, c('#33271a'), 7);
    }
    g.box(208.2, 211.4, 0.55, 0.5, 0.42, 0.84, 0.9, c('#58462f'), 7);
  });
  for (let i = 0; i < 5; i++) for (let x = -1.2; x <= 1.2; x += 0.6) W.solid[W.idx(214 + i * 4 + x, 211)] = 1;
  W.solid[W.idx(222.4, 214.7)] = 1;
  for (const [x, z] of [
    [214, 212.4],
    [222, 212.4],
    [230, 212.4]
  ])
    W.build.glow(x, z, 7, '255,190,110', 0.55);
  W.build.glow(208, 217, 4, '255,150,80', 0.3);
  G.spots.push({ x: 222, z: 212.6, r: 0, icon: 'P', name: 'Targowisko: plotki', label: 'Targowisko', ic: '#e9b44c', fn: () => {} });
  const E = ears.at;
  [E.x, E.z] = W.nearFree(E.x, E.z);
  const by = new Map(),
    rm = () => {
      ears.a.forEach(q => q.kill());
      ears.a = [];
      ears.p = 0;
    };
  let t = 0;
  G.spots.push({
    x: E.x,
    z: E.z,
    r: 9,
    pri: -9,
    when: () => ears.a.length && !G.p.car,
    label: () => (ears.p ? `Podsłuchujesz: ${Math.min(99, (ears.p * 100) | 0)}%` : 'Ktoś tu szepcze. Przykucnij (Ctrl) albo stań w cieniu'),
    fn: () => toast('Nie bliżej niż trzy kroki. W cieniu albo w kucki. I nie ruszaj się.')
  });
  const old = G.each;
  G.each = dt => {
    old?.(dt);
    if ((t += dt) < 0.25) return;
    const q = t;
    t = 0;
    const p = G.p,
      d = Math.hypot(p.x - 222, p.z - 213),
      near = d < 120 && !p.indoor;
    for (const b of BYWALCY) {
      let a = by.get(b.id);
      const on = near && inH(...b.h);
      if (a && (a.dead || !on)) {
        if (!a.dead) a.kill();
        by.delete(b.id);
        a = null;
      }
      if (on && !a) {
        a = npc(b.o, ...b.at, b.n, { yaw: 0, fn: a => gadaj(a, b), lab: `Pogadaj: ${b.n}` });
        [a.x, a.z] = b.at;
        if (b.id === 'szczurek') a.pose.smoke = 1;
        by.set(b.id, a);
      }
    }
    if (!near || G.time < ears.next) return rm();
    if (!ears.a.length && Object.keys(PLOTKI).some(k => PLOTKI[k].gdy() && st(k) % 3 === 0)) {
      const n = inH(5, 18) ? 0 : 1;
      ears.k = n;
      ears.a = [0, 1].map(i =>
        npc(n ? m(['#26282e', '#3a2c22'][i], { hat: 'fedora', long: 1 }) : w(['#4a4a58', '#6a5a44'][i], { fat: 1.1 }), E.x + i * 0.95, E.z, 'Szept', {
          ghost: 1,
          st: 'busy',
          yaw: i ? -1.57 : 1.57,
          pose: { talk: 1 }
        })
      );
    }
    if (!ears.a.length) return;
    const e = dist(p, E),
      hid = p.cr || p.vis < 0.35;
    if (e < 2.4 || (e < 5 && !hid)) {
      if (ears.p || e < 2.4) {
        toast(
          pickR([
            'Rozmowa urywa się. Nagle obie strony interesują się pogodą.',
            '„A pan to z której redakcji?”',
            'Milkną. Liczą ci guziki.',
            '„A pan co? Kolejka jest z tamtej strony.”'
          ])
        );
        ears.next = G.time + 60;
        rm();
      }
      return;
    }
    if (e < 9 && hid && p.v < 0.4 && W.los(p.x, p.z, E.x, E.z, 1.4)) {
      if (!ears.p) toast('Nadstawiasz ucha');
      ears.p += q / 6;
      if (ears.p >= 1) {
        const k = heard(null, 0.12),
          P = PARY[ears.k];
        ears.next = G.time + 90;
        rm();
        if (k) {
          xp('skr', 10);
          ask('Podsłuchane', '„' + pickR(P) + tekst(k) + '”', ['Zapamiętaj']).then(
            () => toast('Nowa plotka w notesie. Sprawdź ją u kogoś innego.'),
            () => {}
          );
        }
      }
    } else ears.p = Math.max(0, ears.p - q / 12);
  };
}
