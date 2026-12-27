// Podpowiedzi do zadań (dziennik, B). Dla każdego celu: [wzorzec, lekka wskazówka, dokładnie co zrobić]. Miejsce, odległość i nazwę akcji dopisuje podpowiedz() z tego, co akurat jest na mapie.
import * as C from './core.js';
import * as W from './world.js';
import { ulicaPrzy } from './ulice.js';
import { dotyk } from './core.js';
const { G, dist } = C;
/* {E|Akcja}: klawisz na komputerze | przycisk na telefonie */
const kl = t => t.replace(/\{([^|}]*)\|([^}]*)\}/g, (_, a, b) => (G.padE?.() ? G.padNaz(a) : dotyk ? `przycisk „${b}”` : a));
const P = [
  [
    /połącz lewar z rurami|połącz je z lewarem/,
    'Masz już wszystko w kieszeniach. Trzeba to tylko złożyć.',
    'Otwórz ekwipunek ({klawisz I|Ekwipunek}), dotknij lewara, potem rur, i połącz je. Powstanie przebijak.'
  ],
  [
    /drut i pilnik/,
    'Sklep z żelastwem ma wszystko, o co nikt nie pyta.',
    'Kup drut i pilnik w Artykułach żelaznych. Potem otwórz ekwipunek ({klawisz I|Ekwipunek}), dotknij drutu, potem pilnika, i połącz je.'
  ],
  [
    /lampy i kable/i,
    'Radio składa się z rzeczy, które stoją na półce.',
    'Kup lampy i kable w Artykułach żelaznych, potem połącz je w ekwipunku ({klawisz I|Ekwipunek}). Powstanie podsłuch.'
  ],
  [
    /kombinezon/,
    'Monter wejdzie wszędzie. Najpierw trzeba wyglądać jak monter.',
    'Kup kombinezon u krawca. Otwórz ekwipunek ({klawisz I|Ekwipunek}) i załóż go na liście ubrań.'
  ],
  [
    /Kup saperkę|stalowe rury/,
    'Artykuły żelazne. Sprzedawca nie zapyta, po co.',
    'Wejdź do Artykułów żelaznych, znajdź to na liście i kup. Brakuje pieniędzy? Kurs taksówką albo praca u szewca.'
  ],
  [
    /Aparat \(C\)|zdjęcia banku/,
    'Bank z każdej strony wygląda inaczej. Obejdź go dookoła.',
    'Podejdź do punktu na mapie, wyjmij aparat ({klawisz C|Aparat}), ustaw rzecz pośrodku kadru z bliska, najwyżej z 20 metrów, i zrób zdjęcie. Każda czerwona kropka to jedno brakujące. Patrol chodzi wokół banku, więc poczekaj, aż podejdzie.'
  ],
  [
    /Śledź (Teofila|Rysia)/,
    'Kto idzie za kimś blisko, ten sam jest śledzony. Trzymaj dystans.',
    'Idź pieszo, kilkanaście metrów za nim. Gdy czujność rośnie, zwolnij, skradaj się ({Ctrl|Skradaj}) i stań za rogiem. Nie biegnij. Gdy znika za rogiem, przyspiesz, bo po kilku sekundach go zgubisz.'
  ],
  [/Czekaj pod bankiem/, 'Skarbnik kończy pracę i wychodzi. Trzeba tylko być na miejscu.', 'Stań w zaznaczonym punkcie przed bankiem i poczekaj. Wyjdzie sam.'],
  [
    /Dotrzyj do Teofila/,
    'Dwóch tajniaków chodzi w kółko. Mają plecy, a plecy nie widzą.',
    'Skradaj się ({Ctrl|Skradaj}) i wejdź od strony, od której tajniak właśnie odchodzi. Rzuć butelkę (klawisz G), żeby spojrzeli gdzie indziej. Prościej: przyjdź w garniturze albo daj tajniakowi 180 zł.'
  ],
  [
    /Zabierz lewar spod/,
    'Sokiści pilnują, ale mundur kolejarza widzieli już tysiąc razy.',
    'Najłatwiej: załóż mundur kolejarza i podejdź. Bez munduru skradaj się ({Ctrl|Skradaj}) za plecami sokistów albo zapłać każdemu po 90 zł.'
  ],
  [/Wynieś lewar/, 'Z ciężarem się nie biega.', 'Idź do zaznaczonego punktu poza torami, omijając sokistów łukiem.'],
  [
    /Szopa za murem|Podkop, etap/,
    'Kop równo i cicho. Strażnik słyszy pośpiech.',
    'Podejdź do szopy i wybierz „Kop”. Trzy etapy, po każdym mija doba. Kop tylko wtedy, gdy strażnik jest daleko. Czerwony pasek znaczy, że stoi nad tobą.'
  ],
  [
    /Dostań się do celi/,
    'Reflektory chodzą w kółko. Poczekaj, aż światło odejdzie.',
    'Przejdź przez dziedziniec między plamami światła, skradając się ({Ctrl|Skradaj}). Pod celą Stacha wybierz „Otwórz celę” i otwórz zamek.'
  ],
  [
    /Wyprowadź Stacha|Wróć do podkopu/,
    'Tą samą drogą, tylko we dwóch.',
    'Prowadź Stacha do zaznaczonego punktu. Jeśli zostanie w tyle, wróć po niego. Omijaj światła i strażników.'
  ],
  [/nakaz przy bramie/, 'Papier otwiera więcej niż wytrych.', 'Idź do klawisza przy bramie więzienia i wybierz „Pokaż nakaz”.'],
  [
    /sędziego Rokity|Sędzia odmówił/,
    'Sędzia lubi szacunek i nie lubi pośpiechu.',
    'Wejdź do sądu pieszo i porozmawiaj. Jeśli odmówi, poczekaj kilka sekund przy drzwiach i spróbuj inaczej: grzeczniej albo z kopertą.'
  ],
  [
    /Zgub pościg|Zgub obławę|Zgub milicję/,
    'Oni widzą światła i prostą ulicę. Nie dawaj im ani jednego, ani drugiego.',
    'Skręcaj w boczne uliczki, zgaś światła i zniknij im z oczu. Gdy przez kilkanaście sekund nikt cię nie widzi, gwiazdki gasną. Możesz też stanąć w ciemnej bramie. Fryzjer i nowe ubranie również pomagają.'
  ],
  [
    /bez ogona|Dojedź do kurnika/i,
    'Najpierw zgub ogon, potem jedź do kurnika.',
    'Jeśli masz gwiazdki, kluczuj bocznymi ulicami, aż zgasną. Potem jedź za czerwonymi strzałkami do kurnika na skraju miasta.'
  ],
  [
    /zaufanie miasta/,
    'Miasto lubi tych, którzy coś dla niego robią.',
    'Szukaj na mapie wykrzykników: każda pomoc podnosi zaufanie. Najszybciej idą prośby ludzi z ulicy, dobre uczynki u księdza i praca u szewca albo krawcowej. Bójki, kradzieże i mandaty je obniżają.'
  ],
  [
    /Zdobądź plecy/,
    'Potrzebny ktoś, kto odwróci głowę. Wystarczy jedna z trzech dróg.',
    'Wybierz jedno: przekonaj dwóch radnych w ratuszu, wyświadcz przysługę sędziemu w sądzie albo zrób kilka zleceń dla jednej ekipy (Torowi, Młynarze, Zamkowi), aż jej reputacja dojdzie do 15.'
  ],
  [
    /Tablica u Lampy|Ułóż plan/,
    'Plan bierze się ze zdjęć, znajomości i ubrań. Szare pozycje mówią, czego brakuje.',
    'Podejdź do tablicy u Lampy i wybierz po jednej pozycji w każdej grupie, potem „Tak zrobimy”. Przy szarych jest napisane, co je odblokuje.'
  ],
  [
    /Rozbrój skrzynkę|Alarm/,
    'Każdy przełącznik rusza też sąsiadów. Nie klikaj na oślep.',
    'Otwórz skrzynkę na ścianie banku i zgaś wszystkie lampki. Bezpiecznik przełącza siebie i sąsiadów: nad, pod i po bokach. Zacznij od górnego rzędu, potem gaś go bezpiecznikami z rzędu niżej.'
  ],
  [/Otwórz sejf szyfrem/, 'Masz klucz i liczby. Nic więcej nie trzeba.', 'Podejdź do sejfu i wybierz „Klucz, a potem liczby”.'],
  [/^Otwórz sejf$/, 'Trzy liczby: rok, w którym siedzimy, numer domu i godzina sprzątaczki.', 'Podejdź do sejfu i zakręć tarczą: 62, potem 6, na końcu 4.'],
  [
    /Ustaw przebijak/,
    'Równo i bez szarpania. Beton lubi cierpliwych.',
    'Stań pod łatą w stropie, wybierz „Podstaw lewar” i pompuj tylko wtedy, gdy wskazówka jest w jasnym polu. Pęknie za piątym razem.'
  ],
  [
    /Worek \d z 3/,
    'Czas idzie, a worki są ciężkie. Noś po jednym, najkrótszą drogą.',
    'Weź worek, zanieś do zaznaczonego miejsca i wracaj po następny. Trzy kursy.'
  ],
  [
    /podsłuch/,
    'Wysoko łapie lepiej. Pod wieżą ratusza jest cicho.',
    'Podejdź pod wieżę ratusza, wybierz „Nastaw podsłuch” i kręć gałką, aż szum zamieni się w głos. Wtedy zatrzymaj.'
  ],
  [
    /Okno archiwum/,
    'Komenda śpi od strony bocznej.',
    'Podejdź do okna z boku komendy i wybierz „Otwórz okno”. Czekają trzy rzeczy: zamek, bezpieczniki i klucz w kieszeni dyżurnego.'
  ],
  [/po cichu/, 'Referent drzemie. Nie budź go.', 'Wejdź głównymi drzwiami, wybierz „Wślizgnij się” i wyciągnij teczkę, gdy śpi najgłębiej.'],
  [/Rozlej ropę/, 'Pies idzie za nosem. Daj mu coś mocniejszego.', 'Rozlej ropę w trzech zaznaczonych miejscach, potem wychodź.'],
  [
    /Wezwanie na komendę/,
    'Odpowiadaj krótko i tak samo jak wtedy, gdy nikt nie pytał.',
    'Wejdź na komendę. Wybieraj odpowiedzi spokojne i zwyczajne, bez szczegółów, których nie powinieneś znać. Alibi z baru lub koncertu pomaga.'
  ],
  [
    /Bójka|pojedynek|pokonaj/,
    'Kto bije na oślep, ten szybko się męczy. Zasłoń się, potem oddaj.',
    'Bij ({F albo klik|Cios}), a gdy przeciwnik bierze zamach, trzymaj gardę ({Q|Garda}). Zaraz po zasłonie uderz. Przy trzech naraz cofaj się, żeby mieć ich przed sobą. Możesz też uciec biegiem.'
  ],
  [
    /kota Bazylego/,
    'Rudy, naderwane ucho. Przychodzi na „chodź”.',
    'Idź do zaznaczonego miejsca, niedaleko okna, podejdź do kota i zabierz go. Potem wróć pod to samo okno.'
  ],
  [/oddaj Bazylego/, 'Pod oknem ktoś już trzeci raz podlewa ten sam kwiat.', 'Wróć pod okno, zagadaj i wybierz „Oddaj kota Bazylego”.'],
  [/węgl|wiadr/i, 'Kupka leży pod murem, brama jest obok. Dwa kursy.', 'Podejdź do kupki węgla, nabierz wiadro, zanieś do bramy. I jeszcze raz to samo.'],
  [/: kup /, 'W nawiasie jest sklep, który to ma.', 'Idź do wskazanego sklepu, kup rzecz z listy i wróć pod to samo okno. Sklepy są otwarte w dzień.'],
  [/zanieś zakupy pod okno/, 'Masz już wszystko. Ktoś czeka w oknie.', 'Wróć pod okno, zagadaj i wybierz „Włóż zakupy do koszyka”.'],
  [
    /Wypytaj przechodniów|Sprawdź: /,
    'Każdy widział kawałek. Razem wychodzi jedno miejsce.',
    'Porozmawiaj ze wszystkimi zaznaczonymi przechodniami. Gdy wszyscy powiedzą swoje, idź do miejsca, które pasuje do każdej odpowiedzi. Masz trzy próby.'
  ],
  [/czekoladę/, 'Z dzieckiem negocjuje się słodyczami.', 'Kup czekoladę w Delikatesach i wróć do Jurka.'],
  [
    /gdzie jest Roman|popytaj gości/,
    'Muzyk widzi salę z góry, kuzyn wszystko pamięta, gdy ma kieliszek.',
    'W remizie porozmawiaj z kapelmistrzem i wrzuć 60 zł do kapelusza. Możesz też dogadać się z kuzynem. Powiedzą, że Roman siedzi na dachu.'
  ],
  [
    /Romana na dachu/,
    'Na dach prowadzi to, czym spływa deszcz.',
    'Podejdź do rynny przy ścianie i użyj {E|Akcja}. Na górze idź powoli do Romana, żeby nie zjechać po dachówkach.'
  ],
  [/z Ireną albo z teściem/, 'Dług można oddać pieniędzmi albo słowem.', 'Zagadaj do Ireny lub do teścia i wybierz, kto ma wiedzieć o długu.'],
  [
    /świadka i przemów/,
    'Najpierw sąsiadka. Ona powie, jak z nim rozmawiać.',
    'Porozmawiaj z sąsiadką. Powie, czego świadek się boi albo co lubi. Potem idź do świadka i wybierz odpowiedź, która do tego pasuje.'
  ],
  [
    /Kierownik stoi/,
    'Zdjęcie z szynką jest warte więcej niż szynka.',
    'Podejdź na kilkanaście metrów, wyjmij aparat ({klawisz C|Aparat}) i zrób mu zdjęcie. Możesz też zagadać i sprawę załatwić od ręki.'
  ],
  [
    /Gwizdnij/,
    'Za wcześnie to fałszywy alarm, za późno to już protokół.',
    'Zostań na miejscu i czekaj. Gdy w celu pojawi się „Zbliża się” albo „TERAZ”, wybierz „Zagwiżdż”. Nie schodź z posterunku.'
  ],
  [
    /pierścionka/,
    'Lodowato, zimno, ciepło. Zabawa stara jak park.',
    'Chodź po okolicy i patrz na słowo w celu. Gdy robi się cieplej, idź dalej w tę samą stronę, gdy zimniej, zawróć.'
  ],
  [
    /bordową Warszawą/,
    'Nie za blisko, nie za daleko.',
    'Jedź 20 do 60 metrów za nią, odległość widać w celu. Bliżej niż 9 m pozna wóz, dalej niż 85 m ją zgubisz.'
  ],
  [/Wirówka/, 'Kosmonauta potrzebuje zakrętów, nie prostej.', 'Rozpędź się i skręcaj ciasno w jedną stronę, najlepiej na placu. Wskaźnik ma dojść do 100%.'],
  [
    /Okrążenie/,
    'Wygrywa ten, kto hamuje przed zakrętem, nie w zakręcie.',
    'Przejeżdżaj przez kolejne zaznaczone punkty. Puść gaz przed skrętem, dodaj po wyjściu.'
  ],
  [
    /^Szynka|Magazyn na tyłach/,
    'Milicja ma teraz co innego na głowie. Ale nie na długo.',
    'Otwórz zamek od tyłu Delikatesów, bierz po jednej rzeczy i nie biegaj obok okien. Czas widać w celu.'
  ],
  [/kartki w kolejce/, 'W kolejce wszyscy patrzą do przodu.', 'Podejdź do kogoś od tyłu, skradając się ({Ctrl|Skradaj}), i wyjmij kartkę. Potrzebne cztery.'],
  [
    /transport|latarnią/,
    'Ktoś, kto daje osiemset złotych za nic, zwykle nosi służbowe buty.',
    'Możesz stanąć pod latarnią i poczekać. Pamiętaj tylko, że tak łatwe pieniądze często kończą się radiowozem.'
  ],
  [
    /wąż|Wąż/,
    'Wóz blisko ognia, ale nie w ogniu.',
    'Podjedź wozem na kilkanaście metrów, wysiądź i użyj {E|Akcja}, żeby rozwinąć wąż. Potem celuj w dół płomieni.'
  ],
  [
    /żoną Kazika|drzwi szpitala|Do szpitala/,
    'Ona nie dojdzie sama, a czas płynie.',
    'Podejdź do niej, poprowadź do auta i wsiądź. Nada się każdy wóz z miejscem dla pasażera. Zatrzymaj się na ulicy przed szpitalem, wysiądź i zaprowadź ją do drzwi.'
  ],
  [/Odnajdź /, 'Nie poszedł daleko. Siedzi tam, gdzie go zostawiłeś.', 'Wróć do znacznika i podejdź pieszo na kilka kroków. Ruszy dalej sam.'],
  [
    /Wsiądź|Wsiadaj|Weź jakieś auto|Podjedź autem/,
    'Bez kół ani rusz.',
    'Stań przy drzwiach auta i użyj {E|Akcja}. Jeśli zlecenie wymaga konkretnego wozu, pokazuje go strzałka.'
  ],
  [
    /Zawieź|Dowieź|Dostarcz|Doręcz|Zanieś|Odnieś|Oddaj|Zostaw paczkę/,
    'Najkrótsza droga nie zawsze jest najspokojniejsza.',
    'Jedź albo idź za strzałkami do celu. Pod drzwiami wysiądź z auta, bo z auta nikt nie odbiera.'
  ],
  [/Odprowadź|Zaprowadź/, 'Idź tak, żeby nadążał.', 'Idź do celu normalnym krokiem i oglądaj się za siebie. Gdy zostanie w tyle, poczekaj.'],
  [/Podejdź do Benka/, 'Benek stoi przy taksówce i ma sprawę.', 'Dotknij Benka albo podejdź do niego i użyj {E|Akcja}.'],
  [/Halina śpiewa/, 'Wieczorem w barze jest głośniej niż na komendzie.', 'Idź do baru Pod Bykiem, wejdź do środka i porozmawiaj z Haliną.'],
  [/Rysio wychodzi/, 'Pachnie pastą do butów. Trudno go pomylić.', 'Idź pod bar Pod Bykiem i podejdź na kilka metrów. Potem ruszysz za nim.'],
  [/u Haliny|Halina prosi/, 'Halina nie lubi czekać i nie lubi pytań.', 'Idź do pokoju Haliny i wejdź. Reszta rozstrzygnie się w rozmowie.'],
  [/Lamp[ay]/, 'U Lampy w warsztacie zaczyna się prawie wszystko.', 'Idź do warsztatu Lampy, wejdź i porozmawiaj.'],
  [
    /pocztę jako monter/,
    'W kombinezonie jesteś częścią ściany.',
    'Zostań w kombinezonie, idź na pocztę i wejdź do centrali. Zapamiętaj kolejność mrugających linii i powtórz ją.'
  ],
  [/pocztę, tam jest telefon/, 'Telefonistka lubi krótkie odpowiedzi.', 'Biegnij na pocztę i zadzwoń. Mów po kolei: kto, co się stało i gdzie. Bez dygresji.'],
  [
    /furtkę od strony/,
    'Reflektory też mają bezpieczniki.',
    'Podejdź pod furtkę i zgaś wszystkie lampki w skrzynce. Po ciemku łatwiej otworzyć zamek i przejść dziedziniec.'
  ],
  [/worki|Worek/, 'Łup jest tam, gdzie go zostawiłeś.', 'Podejdź do znacznika i zajmij się workami. Jeśli masz gwiazdki, najpierw zgub pościg.'],
  [/spal łup/, 'Papier pali się szybko. Myśli wolniej.', 'Jedź do kurnika i wybierz „Podłóż ogień”.'],
  [
    /pociąg odjeżdża/,
    'Dworzec, i to już. Milicja też zna rozkład.',
    'Wsiądź w pierwsze auto i jedź na dworzec bocznymi ulicami. Nie zatrzymuj się na gwiazdki, licz sekundy w celu.'
  ],
  [
    /Podburz/,
    'Tłum wierzy w to, co i tak wie. Prawda jest najpewniejsza.',
    'Wejdź na skrzynkę i mów. Prawda daje +2 i częściej się udaje, plotka daje +4 i częściej zawodzi, dwa piwa z kieszeni to pewne +3.'
  ],
  [/trop \d|trop \$/, 'Złodziej mleka zostawia ślady. I okruchy.', 'Obejdź trzy zaznaczone miejsca, w każdym obejrzyj trop. Potem wróć do pani Anieli.'],
  [/Stań na czatach/, 'Ktoś musi patrzeć, gdy inni nie patrzą.', 'Stań w zaznaczonym miejscu, pieszo, i nie odchodź. Potem wypatruj dzielnicowego.'],
  [/masz \S+ z /, 'Zlecenie na zbieranie. Licznik jest w celu.', 'Zdobądź brakujące sztuki. Znaczniki na mapie pokazują, gdzie ich szukać.'],
  [
    /Zgaś światło/,
    'Każdy bezpiecznik rusza sąsiadów.',
    'Otwórz skrzynkę i zgaś wszystkie lampki. Zacznij od górnego rzędu, potem gaś go bezpiecznikami z rzędu niżej. Jeśli się nie uda, uciekaj.'
  ],
  [
    /Odzyskaj dług/,
    'Dłużnik boi się urzędu bardziej niż pięści.',
    'Zagadaj do niego i podaj się za komornika, najlepiej w garniturze. Gdy się postawi, zostają pięści.'
  ],
  [/Zbiórka na dach/, 'Trzy domy, trzy wymówki.', 'Zapukaj do zaznaczonych drzwi i przyjmij ofiarę albo poproś o więcej. Potem wróć do księdza.'],
  [/bochenki/, 'Delikatesy, póki jest co kupić.', 'Wejdź do Delikatesów i kup dwa bochenki chleba ze smalcem. Potem zanieś je pod wskazane drzwi.'],
  [/nuty/, 'Wiatr rozwiał je po okolicy, ale daleko nie poniósł.', 'Obejdź zaznaczone miejsca i podnieś pięć kartek.'],
  [/Odjedź z piwem/, 'Trzy skrzynki brzęczą. Jedź łagodnie.', 'Wsiądź do Nysy i odjedź do baru Pod Bykiem. Z auta nie wysiadaj po drodze.'],
  [/Piwnica sąsiedniej/, 'Bank ma grube drzwi. Podłoga jest cieńsza.', 'Wejdź do piwnicy sąsiedniej kamienicy i kop. Trzy noce, po cichu.'],
  [/dozorcą w cieniu/, 'Dozorca ma cenę, tylko wstydzi się ją podać.', 'Podejdź do niego i zagadaj. Przygotuj 900 zł.'],
  [/Lidia czeka/, 'Ona ryzykuje więcej niż ty.', 'Idź do Lidii i zagadaj. Nie każ jej stać na widoku.'],
  [/banku/, 'Pewny krok i żadnego oglądania się za siebie.', 'Idź do zaznaczonych drzwi banku i wejdź. Nie ściągaj po drodze patrolu.'],
  [/wycieraczką/, 'Kto miał zostawić klucz, ten zostawił.', 'Podejdź do drzwi i podnieś klucz spod wycieraczki.'],
  [/szalik i wejdź/, 'Od tej chwili liczy się czas, nie cisza.', 'Podejdź do drzwi banku i wejdź. W środku mów krótko i nie strzelaj, jeśli nie musisz.'],
  [
    /Pociąg wjeżdża|odjazd za/,
    'Pociąg waży kilkaset ton. Ty nie.',
    'Odejdź kilka kroków od szyn, poczekaj, aż stanie, i dopiero wtedy podejdź do wagonu z tej strony, na którą nikt nie patrzy.'
  ],
  [/torami do drezyny/, 'Między szynami auto nie pojedzie.', 'Biegnij wzdłuż torów do zaznaczonej drezyny. Tam pościg się urywa.'],
  [/Leż cicho/, 'Najtrudniejsza robota: nic nie robić.', 'Poczekaj. Pociąg wywiezie cię sam, potem trzeba będzie zeskoczyć w dobrej chwili.'],
  [/Start za|linię startu/, 'Najpierw ustaw wóz prosto.', 'Podjedź swoim autem na linię i czekaj na gwizdek. Gaz dopiero po „Jedź!”.'],
  [/Zatrzymaj się/, 'Kontroli nie da się przejechać za darmo.', 'Zahamuj od razu i stój. Kto ucieka, dostaje gwiazdkę.'],
  [/Wróć do auta/, 'Robota idzie dalej na kołach.', 'Wróć do swojego wozu i użyj {E|Akcja}.'],
  [
    /^(Awaria|Kontrola|Wizyta domowa|Wezwanie)|przesyłkę/,
    'Służba zaczyna się pod drzwiami.',
    'Jedź pod adres z celu, wysiądź i użyj tego, co pokaże się przy drzwiach.'
  ],
  [/teścia|drużby/, 'Na weselu wszystko załatwia się szeptem.', 'Podejdź do zaznaczonej osoby i zagadaj.'],
  [/kościelnym/, 'Kościelny widzi, kto przychodzi i kto udaje, że przychodzi.', 'Podejdź do kościelnego i zagadaj.'],
  [/targu/, 'Na targu sprzedasz wszystko, byle głośno.', 'Idź na targ do znacznika i ogłoś start. Im lepsza gadka, tym więcej biletów.'],
  [/Mecenas czeka/, 'Mecenas liczy za minuty.', 'Idź pod sąd i zagadaj do mecenasa.'],
  [/^Wychodź/, 'Nie zostawiaj po sobie niczego, nawet powietrza.', 'Idź do wyjścia i wyjdź na zewnątrz.'],
  [/garnek/, 'Garnek ciśnieniowy. W kosmosie i w kuchni działa tak samo.', 'Idź do Artykułów żelaznych i odbierz garnek. Potem zanieś go Leonowi.'],
  [/wieżę ciśnień/, 'Najwyższe miejsce w mieście, na jakie stać Leona.', 'Idź pieszo pod wieżę ciśnień i pilnuj, żeby Leon nadążał.'],
  [
    /spod rampy/,
    'Skrzynki stoją pod rampą, stróż chodzi obok.',
    'Bierz skrzynki po jednej i zanoś do Nysy. Skradaj się ({Ctrl|Skradaj}), gdy stróż patrzy w twoją stronę.'
  ],
  [/portret/, 'Dobre zdjęcie ma dwóch kupców. Jeden z nich jest na zdjęciu.', 'Wróć do kierownika i zaproponuj mu kupno zdjęcia.'],
  [/^Pokaż przebijak/, 'Lewar musi zobaczyć, że to działa.', 'Podejdź do Lewara i wybierz akcję, którą pokaże dół ekranu.'],
  [/^Wróć do/, 'Robota skończona, zostało opowiedzieć.', 'Wróć do osoby, która dała zlecenie, i zagadaj.'],
  [/^Wysiądź/, 'Dalej już pieszo.', 'Zatrzymaj auto, wysiądź ({E|Akcja}) i podejdź do drzwi.'],
  [/młyn/, 'Stary młyn stoi za torami, tam gdzie kończą się latarnie.', 'Idź do młyna za strzałkami. Weź coś na niespodziewane towarzystwo.']
];
const strona = t => {
  const a = Math.atan2(t.x - G.p.x, -(t.z - G.p.z));
  return ['na północ', 'na północny wschód', 'na wschód', 'na południowy wschód', 'na południe', 'na południowy zachód', 'na zachód', 'na północny zachód'][
    Math.round(a / (Math.PI / 4)) & 7
  ];
};
/* gdzie to jest i co tam nacisnąć: z mapy, więc zawsze zgodne ze stanem gry */
function gdzie(t, kolor) {
  if (!t || t.x === undefined) return '';
  const p = G.p,
    d = dist(p, t),
    q = G.spots.filter(s => dist(s, t) < 1.5 && (!s.when || s.when())).sort((a, b) => (b.pri || 0) - (a.pri || 0))[0];
  let l = q ? (typeof q.label === 'function' ? q.label() : q.label) : '';
  const akc = l ? ` Na miejscu użyj ${kl('{klawisza E|Akcja}').replace('przycisk ', 'przycisku ')}: „${l}”.` : '';
  if (p.indoor !== undefined && !p.indoor === !(t.x > 1340)) {
    if (p.indoor) return `Cel jest w tym budynku, ${Math.round(d)} m od ciebie.${akc}`;
    if (d < 4) return `Stoisz na miejscu.${akc}`;
    const u = ulicaPrzy(t.x, t.z, 45);
    return `Miejsce: ${u ? u + ', ' : ''}${Math.round(d / 10) * 10 || 5} m ${strona(t)}. Prowadzą ${kolor} strzałki.${akc}`;
  }
  return p.indoor ? 'Najpierw wyjdź z budynku.' : 'To jest w środku budynku. Wejdź przez zaznaczone drzwi.';
}
/* cel (tekst i znaczniki) -> [lekka wskazówka, wprost] */
export function podpowiedz(obj, mk, glowny) {
  const o = obj || '',
    w = P.find(q => q[0].test(o)),
    g = gdzie(mk, glowny ? 'czerwone' : 'żółte'),
    noc = W.U.uDay.value < 0.3 && /sklep|kup |Kup /.test(o) ? ' Teraz jest noc, więc sklep może być zamknięty. Prześpij się do rana.' : '';
  return [
    w ? w[1] : mk ? 'Cel jest zaznaczony na mapie. Podejdź i rozejrzyj się, co można tam zrobić.' : 'Popytaj ludzi w okolicy. Ktoś zawsze coś widział.',
    [
      w
        ? kl(w[2])
        : mk
          ? 'Idź do znacznika i użyj tego, co pokaże się na dole ekranu.'
          : 'Porozmawiaj z ludźmi, którzy stoją w pobliżu, i spróbuj każdej odpowiedzi.',
      g
    ]
      .filter(Boolean)
      .join(' ') + noc
  ];
}
export const WZORY = P;
