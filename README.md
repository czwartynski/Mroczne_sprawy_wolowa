# Sekrety Wołowa

Gra 3D noir w przeglądarce. Wołów, rok 1962: prawdziwy plan ulic, zmyślona fabuła, w tle prawdziwy napad na bank.

16 rozdziałów i 4 dodatkowe po napadzie, siedem sposobów na bank, trzy drogi z więzienia i sześć zakończeń. Do tego prace, karty, bójki, wątki poboczne i kronika miasta.

Poza fabułą: własna melina z garażem i warsztatem, napad na pociąg z wypłatą, nocne wyścigi, przemyt z blokadami na drogach, pięć dzielnic do przejęcia, kapitan Zaręba, który pamięta auta, pies Paragraf, dalszy ciąg z Lidią, gazeta z opisem wczorajszych wyczynów, radio w aucie (N) i cztery pory roku. Samouczek można wyłączyć, a trudność i porę roku zmienić w Menu → Ustawienia.

## Uruchomienie na GitHub Pages

1. W repozytorium wejdź w **Settings → Pages**.
2. W **Source** wybierz **Deploy from a branch**, gałąź **main**, folder **/ (root)** i zapisz.
3. Po chwili gra działa pod adresem `https://<konto>.github.io/<nazwa-repo>/`. W menu przeglądarki albo w grze (Menu → Zapis) można ją zainstalować jako aplikację.

## Własny serwer

Wgraj pliki gry, bez `narzedzia/` i `.claude/`. Ścieżki są względne, więc podfolder też działa. Instalacja i gra bez sieci wymagają HTTPS. Otwarcie `index.html` prosto z dysku nie zadziała, bo przeglądarka blokuje moduły.

## Zapis gry

Gra zapisuje się sama w przeglądarce. W Menu → Zapis są trzy dodatkowe miejsca i kod do przeniesienia postępu na inne urządzenie. Wyczyszczenie danych strony usuwa zapisy.

## Zmiany w grze

Edytuj pliki, a potem uruchom `sh narzedzia/paczka.sh`: złoży folder `wydanie/` i wpisze nową wersję do `sw.js`. Bez tego gracze z zainstalowaną grą zobaczą starą wersję.

## Źródła i licencje

- Mapa: Overture Maps, © autorzy OpenStreetMap (ODbL). Wysokości i wygląd budynków są przybliżone, układ ulic współczesny.
- three.js (MIT), czcionki Anton i Courier Prime (SIL OFL 1.1), postacie z MakeHuman (CC0).
- Głosy: syntezator Piper, polskie modele darkman, gosia i mc_speech. Zostały dostrojone z modelu lessac, którego dane mają ograniczenia licencyjne; przed użyciem komercyjnym trzeba to sprawdzić albo wymienić głosy.
- Fakty w Kronice: głównie hasło [Wołów w Wikipedii](https://pl.wikipedia.org/wiki/Wołów), częściowo bez przypisów.

Świadome odstępstwa: kartek na żywność w 1962 roku nie było, a browar, postacie i zdarzenia poza opisami w Kronice i wycinkach są zmyślone.

## Nowsze dodatki

- **Sprawy (B)**: jedna lista zleceń, próśb i ludzi, którzy coś pamiętają. Przy każdej sprawie jest „Podpowiedź”: najpierw lekka, potem wprost.
- **Klub nocny Kaskada** (20:00–4:00): orkiestra, bramkarz, kelner i goście zmieniający się co noc. Każdy mięknie od czego innego, a wyciągnięte informacje naprawdę pomagają w napadzie.
- **Dworzec, wieża ciśnień i szpital** odtworzone według zdjęć, w stanie na 1962 rok: ceglany dworzec z zegarami, peron pod wiatą z tablicami stacji i lampami, szpital z werandą i sygnaturką.
- **Szyldy i stacje CPN**: malowane szyldy, witryny i neony w śródmieściu, dwie stacje z budką i świecącą tablicą.
- **Pełny ekran**: przycisk na stronie tytułowej, w Ustawieniach albo klawisz U.
- **Pamięć miasta**: kogo pobijesz, okradniesz albo potrącisz, ten wraca, poznaje cię i idzie na komendę. Komu pomożesz, ten kryje cię przed milicją. Od opinii zależą ceny, a zmiana płaszcza i fryzury myli ludzi.
- **Rezerwa**: gdy w baku robi się pusto, zapala się lampka, a strzałka prowadzi do najbliższego CPN-u. Stacje są dwie, druga przy dworcu.
- **Zamek i ratusz** odtworzone ze zdjęć, z tynkiem sprzed remontu. Kamienice mają gzymsy, boniowanie i nadokienniki.
- **Ludzie**: nowe twarze, dłonie i tkaniny. Chód, bieg, ciosy i upadki liczone z długości kości i zakresów stawów.
- **Głosy**: każda osoba mówi zawsze tym samym głosem, w fabule i w zwykłej rozmowie.
- **Latarnie** zatrzymują auto tak jak znaki. Za przewrócony znak jest mandat, jeśli widział to milicjant, a piesi odskakują przed autem.
- **Taksówka** (T na mapie): wozisz, dopóki chcesz. Ośmioro pasażerów, każdy chce czegoś innego, napiwki za dobrą jazdę.
- **Pojazdy z epoki**: Star, San, Junak, rower, Ursus i furmanka. Każdym możesz pojechać. H trąbi, K włącza koguta.
- **Fizyka jazdy**: auta nurkują przy hamowaniu, kładą się w zakręcie, na mokrym i śniegu lekko zarzuca, po zderzeniu się obracają. Skrzynki i kanki z chodnika fruwają.
- **Prowadzenie do zleceń**: żółte strzałki na ulicy i na mapie, znacznik z odległością na ekranie. Główny wątek jest czerwony, a cel wybrany ręcznie niebieski.
- **Mapa (M)**: pulsująca zielona strzałka to ty. Lista znanych miejsc prowadzi bez szukania, „Porzuć zlecenie” kończy sprawę, której nie chcesz.
- **Kierunkowskazy** włączają się same przy skręcaniu, Z i X działają jak dotąd. Znak drogowy da się przewrócić, ale nie przejechać na wylot.
- **Walka**: zamach, ciosy proste, sierpy i podbródkowe, przeciwnicy krążą. Paski życia widać przy najwyżej trzech przeciwnikach, w większej burdzie tylko własny.
- **Papierosy i wódka**: zjednują i rozwiązują języki. Pijany zdradza sekrety, ale też zmyśla.
- **Karta informacji** w ekwipunku (I): hasła, liczby i sekrety, z podanym źródłem.
- **Graty** z rupieci (? na mapie) łączysz w narzędzia, na przykład parasol z magnesem w wędkę na klucze.
- **Rozmowy bez głosów**: Menu, Ustawienia, „Rozmowy: sam tekst”.
- **Dachy i kanały**: skok, łapanie krawędzi, rynny, przeskakiwanie między dachami. Siedem włazów łączy najważniejsze miejsca.
- **Sąsiedzi**: dwanaście stałych osób z rozkładem dnia, pamięcią i plotkami. Do ich mieszkań można się włamać, gdy wyjdą.
- **Godzina milicyjna** od 22 do 5: wcześniej ostrzeżenie i możliwość przeniesienia do łóżka. Patrole upominają, spisują i dopiero potem zamykają.
- **Poczekalnia na dworcu**: podróżni i pijani, jedni mówią prawdę, inni zmyślają. Kłamcę zdradza rozkład jazdy.
- **Budki telefoniczne**: ekipa, fałszywy alarm, podszywanie się pod komendanta. Czasem dzwonią same.
- **Wesele w remizie** i **kot przewodniczącego rady**, oba z kilkoma wyjściami.
- **Ruch drogowy**: pasy, znaki, ustępowanie, kierunkowskazy (Z, X), światła (L), mandaty. Krzywa półoś lekko ściąga auto, a rysunek pokazuje stan każdej strony i każdego koła.
- **Kamera w aucie** (C): z tyłu, ze środka, z przodu, z boków i z góry. Sterowanie do wyboru w Menu, Ustawienia.
- **Tryb foto** (P) z albumem i **gazeta na koniec**, która zależy od tego, komu pomogłeś.

**Mapa (M):** kliknij albo dotknij miejsca, a gra poprowadzi do niego po ulicach. Czerwona kropka to zawsze główny wątek. Zgubiony towarzysz czeka, aż po niego wrócisz, także po areszcie.

**Zlecenia (J):** w karetce, radiowozie i straży przyjmij zgłoszenie z radia, w taksówce weź pasażera na postoju, w dostawczym i autobusie albo w stroju roboczym po prostu przyjmij pracę. **K** włącza koguta.
- **Bójki**: seria ciosów (F), garda (Q), odbicie w ostatniej chwili, zachwianie i odrzut. Broń z epoki leży przy tym, kto ją upuścił.
- **Dachy**: odbicie od muru, skok w bok z krawędzi, przewrót przy lądowaniu. Złe lądowanie kosztuje rzeczy z kieszeni i ciszę.
- **Nocne lokale**: pięć miejsc do przeszukania po 21. Torba jest mała, a w środku ktoś może być.
- **Bar i cela**: siłowanie na rękę, rzutki, kości, rura, gryps i krata.
- **Rowery**: jeżdżą po mieście i stoją pod murami. Cudze mają właścicieli.
- **Telefon**: lewy kciuk chodzi (do końca to bieg), prawy obraca kamerę, przyciski pod prawym kciukiem. W aucie wystarczy gałka: do przodu gaz, do siebie hamulec i cofanie, w bok skręt (osobne pedały włączysz w Ustawieniach). Czułość kamery w Menu, Ustawienia.
- **Grafika**: okna z głębią i odbiciem nieba, wnętrza za szybą, faktura tynku, cegły, dachówki i bruku.
- **Kieszenie**: leżącego albo takiego, który w bójce podniósł ręce, można przeszukać (E). Trwa to kilka sekund i ktoś może to zobaczyć.

Od wersji 1.25: bank i komenda odtworzone według zdjęć, scena przyjazdu na peron i inne wstawki 3D, nowa kreska plansz komiksowych, spokojniejszy początek (miasto odsłania się rozdziałami).
