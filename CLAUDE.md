# Sekrety Wołowa – mapa projektu (czytaj to zamiast całego kodu)
Gra 3D noir w przeglądarce, Wołów 1962. three.js 0.170 (importmap, moduły ES, bez bundlera). Język gry: polski.

## Pliki
| Plik | Co jest w środku | Właściciel (agent) |
|---|---|---|
| world.js, map.json | miasto z danych Overture, kolizje, ścieżki, mapa światła, `places` | miasto |
| rooms.js | pomieszczenia: każde budowane przy wejściu, usuwane przy wyjściu | wnetrza |
| people.js, ludzie.bin | postacie: siatka ze szkieletem, ubrania, twarze, `person`, `animate` | postacie |
| models.js | samochody (`car`, `lights`), wspólne materiały | auta |
| core.js | stan `s`, pętla, kamera, `Flow`, strażnicy, gwiazdki, kadry `shot`, komiks (kreska `tusz`, dymek omija głowę; układ w ui.js, test `plansza`) | wydajnosc |
| city.js | sklepy, przedmioty, rozmowy, klany, radni, prace, menu | miasto-zycie |
| ulica.js | zadania od przechodniów, pamięć ludzi | misje-poboczne |
| targ.js | targowisko: giełda plotek o ludziach, patrolach i robocie | misje-poboczne |
| okna.js | „miejski monitoring”: starsi ludzie w oknach, świadkowie, donosy na MO | misje-poboczne |
| story.js | 16 rozdziałów `MS`, obsada `O`, plan skoku, zakończenia | fabula |
| epilog.js | po napadzie: gratulacje z wyborem `dalej()` (`s.fl.dalej`), rozdziały 17–20 `EP` „Gorące pieniądze”, podejrzenia `s.fl.pod`, kryjówki `KR` | fabula |
| skok.js | siedem sposobów na bank `SPOS`, `skok(f,P)`, skutki u kapitana `slady` | fabula |
| zycie.js | głód, sen, zaufanie, rzemieślnicy (`G.fach`), kartki, ksiądz, browar; progi `G.bramka` | miasto-zycie |
| klub.js | nocny klub „Kaskada” (pokój `klub`): `GOSCIE` (na co miękną, co wiedzą), stan nocy `s.fl.klub`, tajniak, zespół `takt` | misje-poboczne |
| szyldy.js | wszystkie napisy miasta w jednym atlasie (2 wywołania rysowania), nowe zakłady `NOWE`, witryny, budki i neony CPN | grafik-2d |
| ekran.js | pełny ekran: przycisk tytułowy, Ustawienia, klawisz U | grafika |
| pamiec.js | pamięć miasta: `zapamietaj(a, czyn)`, `s.mem`, donos, krycie przed MO, ceny `G.cenaMiasta`, rozpoznanie po ubraniu i fryzurze `szansa` | misje-poboczne |
| zaloga.js | ludzie w autach z dachem (`G.zaloga(c, dt)` z `Car.sync`): kierowca, towarzysze, `c.pas` = pasażer z tyłu (wygląd albo tablica), też motor, rower, traktor, furmanka, autobus; test `zaloga` | grafika |
| kabina.js | wnętrza aut z kabiny: deska, zegary, drzwi, działające lusterko; test `lusterko` | grafika |
| scenki.js | sceny 3D pod minigry: pokoje `sc_*` (x 1350 i 1420), klasa `Scena`, ręce sięgające celu, `SCENA.start`; `mini(tytuł, pomoc, html, setup, ['nazwa', opcje])` i `takt(..., ['nazwa', opcje])` włączają scenę, a minigra podaje jej stan w `st` (`p`, `v`, `traf`, `koniec`) | testy `sceny1`–`sceny4` (też mierzą, czy dłonie dosięgają) |
| obrazki.js | 20 scen `O.*`: kolo, gaznik, zapalki, cwieki, klask, ziemniaki, dzwon, pociag, taniec, zamek, sejf, lewar, ciemnia, kieszen, piwo, pojedynek, reka, rzutki, stuk, krata | `sceny1`–`sceny4` |
| podkop.js | `dig(umiejętność, etap, 'bank'/'wiezienie'/'kaplica')`: kopanie w przekroju 3D (pokoje `tunel_*`), testy `podkop`, `podkopw`, `podkopk`, `podkop2` | zagadki |
| zamurem.js | wyjście z dziedzińca więzienia poza misją (znacznik przy furtce, potem klawisz); test `zamurem` | więzienie |
| o-grze.html, robots.txt, sitemap.xml, obrazy/ | strona „O grze” i pliki dla wyszukiwarek; opis, obrazek i JSON-LD w `index.html` | publikacja |
| pad.js | pad PS/Xbox (Gamepad API, układ standard): udaje klawisze przez `keydown`, gałki `G.an`, spusty `G.gaz`, menu po `focus`, kursor `#padk` w minigrach i na mapie; test `node narzedzia/test_pad.js` | nawigacja |
| uspokoj.js | przypadkowy cios w neutralnego: stan `uraz`, `G.uspokoj(a)`, potem zwykła rozmowa; test `uspokoj` | balans |
| rozmowy.js | typy przechodniów, noc, ufność; `rozmowa(a)` | misje-poboczne |
| kronika.js | `FAKTY` z Wikipedii, tabliczki, quiz | realia |
| tlum.js | hałas `G.halas`, krzyk, gapie, wielka bójka | balans |
| akcja.js | broń, ZOMO, złodzieje, szabrownicy, bohaterowie `BOH` | balans |
| auta.js | paliwo, kable, opony, uszkodzenia, warsztat | auta |
| swiat.js | trudność `G.trud(k)`, samouczek, gazeta `zdarz(k)`, pory roku i ślady (`W.U.uSnow`), radio, `zlep` | swiat |
| melina.js | melina `s.mel` (pokój `melina` w rooms.js), garaż, skrytka, ekipa, pies `s.pies`, Lidia `G.lidiaDalej` | akcje |
| akcje.js | pociąg, wyścigi, przemyt i `blokada`, dzielnice `s.dz`, kapitan `s.kap` | akcje |
| wiezienie.js | odsiadka `G.odsiadka(dni)`, znajomości `s.znaj` | fabula |
| watki.js | protest, kibice, Lidia (romans), lokal, mleko, kosmonauta Leon (zmyślony, inspirowany Hermaszewskim; prawdziwe nazwisko tylko w kronice, tak chciał autor; test `leon`), skrzynka; `scena(kadry)` | misje-poboczne |
| gry.js | minigry ręczne, karty, kubki, pojedynek | zagadki |
| zapis.js, sw.js, manifest.webmanifest | zapisy, kod przenoszenia, PWA | wydajnosc |
| ui.js | okna, dialog `ask`, minigry | zagadki |
| pojazdy.js | ciężarówka, autobus, motocykl, rower, ciągnik, furmanka (POJ: wymiary, tempo, masa) | auta |
| taxi.js | kursy taksówką i pasażerowie (PAS) | sluzby |
| graty.js | graty, narzędzia, karta informacji (G.wpis), dziwne wstawki | przedmioty |
| drobne.js | monety i portfele na chodniku | przedmioty |
| wspin.js | skok, krawędzie, rynny, dachy, upadek; akcje na dachu `G.naDachu`, `p.y` | miasto |
| pokoje.js | wnętrza: mieszkanie, kanał, poczekalnia, remiza; `wPok(id,x,z,o)`, `jestem(id)`, rozkład `ROZK` | wnetrza |
| sasiedzi.js | 12 stałych sąsiadów `SAS`: rozkład dnia, pamięć `pamietaj(id,k)`, plotki, włamania | miasto-zycie |
| godzina.js | godzina milicyjna `G.godzina()`, noclegi, spisywanie `s.godz`, podróżni, kanały, budki | miasto-zycie |
| wesele.js | wesele w remizie i kot Protokół | misje-poboczne |
| koniec.js | bilans czynów `bil(k,z,t)`, portret gracza, gazeta na koniec | fabula |
| ruch.js | znaki i pasy, `G.przepisy` dla aut, mandaty, światła, kierunkowskazy, uszkodzenia `c.usz` i rysunek auta | auta |
| dotyk.js | telefon: gałka `G.an` {x,y,m}, przyciski od dotknięcia, jazda samą gałką (`U.ped` = osobne pedały); układ w style.css pod `.zgalka` | nawigacja |
| kieszenie.js | przeszukiwanie leżących i poddających się: `G.kieszen` woła candidates(), `a.kiesz` zawartość, `a.podd` ręce w górze | postacie |
| kamery.js | widoki w aucie i kabina, kamera za plecami, wybór sterowania `G.ster()` | auta |
| foto.js, dzwieki.js | tryb foto z albumem (IndexedDB); dźwięk otoczenia i echo | dzwiek |
| dyzur.js, centrala.js | zlecenia pod J, radio centrali, postoje taksówek | sluzby |
| straz.js, kogut.js | pożary i wóz strażacki; retro kogut | sluzby |
| cel.js, ulice.js | trasa do celu, główna kropka, nazwy ulic | nawigacja |
| bar.js, cela.js | siłowanie, rzutki, kości; sprawy pod celą: rura, kipisz, krata, gryps | zagadki |
| walka.js, bron.js | `G.bij`, `G.zamachnij`, garda, odrzut, praca nóg `G.kroki`, reakcja `G.drgnij(kogo, od kogo, siła)`, paski życia `G.paski` (wrogowie tylko do 3, w bójce ulicznej sam gracz); poza ciosu i stopy: `bij`/`stopy` w people.js; broń palna `BRON` i ręczna `RECZNE`, zabieranie broni | walka, paski, balans |
| fizyka.js | `Car.drive`, charakter pojazdów `CHAR`, przyczepność `przycz`, poślizg `c.vl` (bok) i obrót `c.wr`, zawieszenie `G.buja`, zderzenia `G.zderz`/`G.odrzuc`, potrąceni `G.potrac`/`G.rzut`, ślady, woda, skrzynki i kanki `G.rzeczy`; jezdnia: `W.jezdnia` | poslizg, zderz, potrac, mury |
| lokale.js | nocne przeszukiwanie: `LOKALE`, schowki `SCH`, torba, ludzie w środku, stan `s.lok`; pokój `lokal` w pokoje.js | przedmioty |
| rowery.js | rowerzyści, rowery przy murach, właściciel w pościgu | auta |
| dziennik.js, podpowiedzi.js | „Sprawy” (B): `sprawy()`, porzucanie zleceń; `podpowiedz(cel, znacznik)` = [lekka, wprost]. Nowy cel zadania: dopisz wzorzec do `P`, inaczej dostanie ogólną wskazówkę | nawigacja |
| gmachy.js | dworzec (`DW` = wymiary, układ u,v), peron z wiatą, wieża ciśnień, szpital, bank i komenda (`uklady[k].F(u,v)` = punkt w układzie budynku, `drzwiBanku`, `drzwiKomendy`); `TARCZE` zegary, `LAMPY` łuny; szyby styl 13, klosz 14, podbitka 15 w world.js | projektant-3d-budynki; testy `dworzec`, `gmach2` |
| prywatnosc.js | pasek na tytule i opis w Ustawieniach, usuwanie danych gry; tekst musi zgadzać się z tym, co gra zapisuje | bezpieczenstwo |
| .htaccess, CSP w index.html | zabezpieczenia strony; po zmianie importmap przelicz sha256. Do artefaktu index.html z CSP nie wysyłaj | bezpieczenstwo |
| kawa.js | odnośnik i kod QR „Postaw kawę” (tytuł, Ustawienia, co drugi numer gazety), tekst zakładki „O autorze” w `O_AUTORZE` | nawigacja |
| pociag.js | wygląd i ruch składu: `buduj()` (parowóz typu Ol49, tender, 2 wagony, ambulans), `WAG`/`POL` = środki i pół długości członów, `POCZTA` = numer ambulansu, koła, wiązary, dym, sapanie; rozkład i napad są w akcje.js | akcje |
| sceny.js | wstawki 3D z aktorami (przyjazd na peron, bank, podejście, komenda); silnik `scena()` w watki.js: kadr = `{od, do, na, t, f, cap, start, ukryj}`; każda raz na grę (`fl.sc_*`), boty pomijają | test `sceny` |
| poczatek.js | nowa gra (`fl.nowy`) odsłania znaczniki rozdziałami: `G.etapGry()` 0,1,2,9 i `G.widac(spot)` | test `poczatek` |
| licznik.js, licznik.php | anonimowy licznik wejść i startów (tylko na sekrety-wolowa.pl), panel po haśle pod `/licznik.php`; dane w `licznik-dane.php` na serwerze; gdy zmieniasz, co liczy, popraw tekst w prywatnosc.js | test `narzedzia/test_licznik.js` |
| wersja.js | numer na tytule i w menu; podnosi go sam paczka.sh | test `wersja` |
| zabytki.js | ratusz i zamek: obrysy, hełmy, szczyty, zegar; elewacje 10–12 w world.js | projektant-3d-budynki |
| rezerwa.js | lampka rezerwy, stacje `stacja(q, nazwa)`, dystrybutor, najbliższy CPN po drogach | auta |
| audio.js, glosy.js, glosy/ | muzyka i efekty na żywo; nagrani lektorzy | dzwiek |

## Zasady
- Sceny: miasto ALBO jedno pomieszczenie. Nigdy oba naraz. Pomieszczenie zwalnia geometrię i tekstury przy wyjściu.
- Budżet klatki: do 150 wywołań rysowania i 450 tys. trójkątów w mieście, 120 tys. w pomieszczeniu. Bohater do 20 tys., przechodzień do 6 tys.
- Misja to `async run(f)`: `f.goal/go/spot/until`, rzut `'fail'` = powtórka; sprzątanie w `f.clean`.
- Ton: krótkie, suche zdania noir, humor bez wulgaryzmów. Postacie zmyślone; prawdziwe fakty tylko w wycinkach `CLIPS`.
- To nie jest komedia. Noir na pierwszym planie, ironia sucha i rzadka, rzadka i tylko taka, która mogła się zdarzyć w 1962 (kolejka, przydział, zażalenie, komisja, części zamienne). Bez rzeczy nierealnych (gadające przedmioty, zjawy) i bez dzisiejszych żartów (oceny w gwiazdkach, abonament, promocja, konto). Sprzęt i ubrania z epoki.
- Bez brutalnych egzekucji: ogłuszenie, ucieczka, przekupstwo. Świadka też można tylko ogłuszyć, związać, zamknąć albo wywieźć; ma to skutki.
- Pora dnia ma działać: sklepy, patrole i zadania zależą od `s.t` (minuty).

## Oszczędzanie tokenów
- Agenci (.claude/agents): główna sesja planuje i odbiera, agent wykonuje. Zanim któregoś uruchomisz, wczytaj skill `nadzor` (komu, jak zlecić, jak odebrać). Drobną zmianę zrób sam.
- Obciążenie agentów (`model` i `effort` w nagłówku): lekkie zwiad, programista-junior, grafik-3d-kontrola, projektant-3d-obiekty, tester, balans, wydajnosc, przedmioty, realia, dzwiek; średnie większość (też bezpieczenstwo); duże projektant-3d-budynki, auta, miasto, nawigacja, akcje; największe fabula, postacie, przejscie. Gdy lekki agent utknie, podnieś `effort` o stopień, zamiast ponawiać to samo.
- Szukaj `grep -n`, czytaj wycinki `sed -n`, kod formatuje prettier (`.prettierrc.json`, do 160 znaków w linii): czytaj tylko potrzebny wycinek. Po większej zmianie: `npx prettier --write plik.js`.
- Nie czytaj map.json, ludzie.bin, glosy/. Zmieniaj tylko swój plik; cudzy zgłoś w raporcie.
- Raport końcowy: najwyżej 10 zdań: co zrobione, co sprawdzone, co nie działa.
- Zrzuty 960×540, najwyżej kilka na zadanie, najlepiej sklejone w jeden arkusz.

## Sprawdzanie
- `sh narzedzia/skladnia.sh` (składnia wszystkich modułów)
- `node narzedzia/bot.js 0 16` – przechodzi fabułę
- `sh narzedzia/test_przejscie.sh 4` – cała gra: rozdziały, trzy drogi z więzienia, siedem sposobów na bank, sześć zakończeń, zapis; ok. 1,5 minuty
- `node narzedzia/bot.js 12 14 0 0 podkop` – skok wybranym sposobem (cicho, przekret, kupiony, protest, podkop, romans, ostro)
- `node narzedzia/test_nowe.js protest` – pojedynczy moduł (nazwy w pliku)
- `SZYBKO=1 node narzedzia/test_nowe.js pociag` – bez rysowania, kilka sekund; też: walka, kieszen, bronie, lokal, rowery, cela2, ucieczka, bar, pociag2, wyscig (WOLNO=1: gracz stoi), przemyt, dzielnica, teczka, pulapka, pamiec, melina, pies, lidia2, samouczek, pora, sasiedzi, wlam, wlam2, nocmo, nocleg, poczek, kanal, wesele, kotr, foto, finalg, znaki, ruchlos, osie_, swiatla, kamauto, wspin, wspinlos
- `sh narzedzia/paczka.sh` składa `wydanie/`; `node narzedzia/test_pwa.js` sprawdza grę bez sieci
- `python3 narzedzia/glosy.py` dogrywa głosy po zmianie dialogów
- `node narzedzia/kadr.js /tmp/k.jpg "C.tele(502,90); C.s.t=720"` – zrzut z dowolnego stanu

Ronda: `node narzedzia/test_ronda.js 0,1,2` i `3,4,5` (krawędź grafu: `e.ro` rondo, `e.pr` pod prąd, lista `RONDA` w world.js; szukając drogi dla auta pomijaj `e.pr`). Dźwięki pojazdów: `node narzedzia/test_dzwieki.js` (tabela `SIL` w audio.js). Lampy auta: `userData.lp` {p,t} = [x,y,z,promień]; snopy, reflektory i kierunkowskazy liczą się z nich.

Gałka: `node narzedzia/test_galka.js h|v` (dwa palce, bieg, kamera, auto, nakładanie się przycisków).

Grafika: `U.uHi` = 1 tylko na najwyższej (wnęki okien, wnętrza, wypukłość z `gHt`, cień przy murach `uAO`); gdy gra zwalnia, gaśnie jako pierwsza.

Dotyk: `node narzedzia/test_dotyk.js h|v` stuka palcem w ludzi, okna i podpowiedzi na emulowanym telefonie. Cel pod palcem wybiera `cel()` w core.js, `pilnujCelu` goni idących. Koła, mechanik Tłok, właściciel i przechodnie: auta.js.

Ściany: `node narzedzia/test_mury.js 1 [ulica|sciana]` mierzy wchodzenie aut w obrysy budynków; `wnik` i `gleb` mają być 0. Zderzenia: `Car.rusz`/`bum` w core.js.

## Nawigacja i towarzysze (cel.js, core.js Flow)

- Zlecenia: `G.zlec()` = `G.job` albo `G.prosba()` (prośby spod okien, okna.js); z niego żółta trasa `drZ`, strzałki i `#wsk`. Każde `f.goal`/`f.mk` musi mieć punkt, inaczej gracz nie wie, dokąd iść.
- Cel jazdy przy drzwiach: `f.mk = [W.podjazd(d)]` i `W.podDrzwiami(auto, d)`, bo od wielu bram do ulicy jest ponad 13 m. Misji nie wiąż z jednym egzemplarzem auta bez potrzeby.
- Pieszy kontra auto: `G.omin` (fizyka.js); znaki: `znakiFiz` (ruch.js); automatyczny kierunkowskaz: `c.migA`. Lista miejsc na mapie: `miejsca()`.
- Testy: porod, wegiel, omin, znakfiz, kierunki, mapka, odcinki.
- `ustaw({x,z,n})`, `doWatku()`, `doZlecenia()`, `zMapy(x,z,r)`: droga po ulicach (niebieska na mapach, strzałki na jezdni, napis #cel). `G.glowny()` = czerwona kropka: znacznik misji, inaczej `f.nast`, ostatni znacznik albo „Wróć do fabuły”.
- `f.prowadz(aktor, 'Stacha')` zamiast `aktor.leader = G.p`: zgubiony (ponad 38 m przez 3 s) czeka, a cel misji to „Odnajdź…”. Areszt i szpital nie kasują wtedy misji (wyjątek: trzeci parametr `lup` i misje z `G.zone`). Po odprowadzeniu `f.esk = null`.
- Testy: `nawig`, `zgubiony`.
- ulice.js: nazwy ulic z `W.roads[].name` (skracane w `skrot`), `rysujNazwy` na mapach, `ulicaPrzy(x,z)` = ulica pod nogami w #cel. Ustawienie „Nazwy ulic”: aktualne / PRL / przedwojenne (`DAWNE`, tylko nazwy ze źródeł; brak dawnej = obecna), test `ulice`.

## Służby (dyzur.js, centrala.js, straz.js, kogut.js)
- J (`przyjmij`): zlecenie wg auta (`AUTA`) albo stroju (`STROJ`); przy zajętym `G.job` pyta o rezygnację. Przycisk `#zlec` robi to samo na dotyk.
- Karetka, radiowóz, straż: zgłoszenia nadaje `radio()` z centrala.js; tablice RKAR/RMIL/RSTR mają tę samą kolejność co CHO/INT/POZ. Taksówka: tylko `POSTOJE`.
- kogut.js: klosz i obrotowe lustro dla mo, sanit, straz; świeci przy `c.siren` albo `c.blysk` (bez dźwięku). K włącza.
- straz.js: typ auta `straz` w pojazdy.js; ogniska `{x,z,h}` gasną, gdy gracz stoi do 8 m, a wóz do 42 m. Wóz i karetka czekają pod remizą i szpitalem.
- Testy: `dyzur`, `stroj`.

## Postacie: ruch i głos
- Chód liczy `chod()` w people.js: podpór i przeniesienie stopy, noga z IK (`stopy`), granice stawów w `stawy`. Test `chod` pilnuje poślizgu stopy i zakresów. Nie wpisuj kątów nóg na stałe w `ruch()`.
- Upadek: kolana, biodra, tułów, głowa na końcu. `u.kd` = -1 to upadek na twarz.
- Dłonie: `fistR/L` zamiast `handR/L` w walce, z bronią i za kierownicą.
- Głos osoby: `glosOsoby(kto)` w glosy.js, obsada w `OBSADA` w narzedzia/glosy.py. Nowa postać z nagraniami musi tam być, inaczej test `stalyglos` nie obejmie jej głosu.
