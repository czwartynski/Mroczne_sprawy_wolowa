---
name: nadzor
description: "Prowadzenie agentów w Sekretach Wołowa: komu zlecić, jak napisać zlecenie, jak odebrać pracę. Użyj, zanim uruchomisz któregokolwiek agenta."
---
Główna sesja planuje, zleca i odbiera. Agenci wykonują. Decyzje o fabule, projekcie rozwiązania i wydaniu zostają u głównej sesji.

## Komu
| Praca | Agent | Koszt |
|---|---|---|
| poprawka do kilku linii w znanym miejscu | nikt, zrób sam | – |
| nie wiadomo, gdzie to jest | zwiad | najniższy |
| do 20 linii, jeden plik, pełny opis | programista-junior | najniższy |
| 1–3 pliki według planu | agent obszaru, a gdy brak: programista | średni |
| wytyczne wyglądu, ocena zrzutów | styl | średni |
| szyld, plakat, tekstura | grafik-2d | średni |
| budynek ze zdjęcia | projektant-3d-budynki | wyższy |
| mebel, rekwizyt | projektant-3d-obiekty | niski |
| kontrola 3D | grafik-3d-kontrola | najniższy |

## Zlecenie (do 15 wierszy)
Cel w jednym zdaniu. Pliki do zmiany. Miejsce plik:linia. Gotowe, gdy: warunek do sprawdzenia. Test. Czego nie ruszać. Agent nie zna rozmowy, więc wpisz wszystko, czego potrzebuje; zdjęcie podaj jako ścieżkę pliku.

Gdy typu agenta nie ma na liście (sesja zaczęła się w innym folderze), uruchom zwykłego agenta z tym samym `model` i zacznij zlecenie od: „Przeczytaj .claude/agents/<nazwa>.md i trzymaj się tego”.

## Przebieg
1. Do 3 agentów naraz i nigdy dwóch na tym samym pliku. Pełne testy dopiero po wszystkich.
2. Odbiór: `git diff --stat`, potem diff samych zmienionych miejsc. Raport agenta to nie dowód, więc test uruchom ponownie.
3. Usterka: dopisz ją temu samemu agentowi (SendMessage), nie zakładaj nowego. Po drugiej nieudanej próbie przejdź stopień wyżej: junior, programista, główna sesja.
4. Na koniec `tester`, a po zmianie fabuły, zapisu, aresztu lub walki także `przejscie`. Wydanie robi główna sesja (skill `publikuj`).

## Testerzy i programiści bez głównej sesji
`python3 narzedzia/zgloszenia.py nowa`, potem uruchom naraz testera (`tester`, przy 3D `grafik-3d-kontrola`) i jednego `programista` z dopiskiem „tablica” i listą plików, które wolno zmieniać. Rozmawiają przez tablicę: usterka, naprawa, ponowne sprawdzenie. Czekanie nie zużywa tokenów. Jeden programista na plik; kilku tylko z rozłącznymi listami.
Do głównej sesji wraca samo `raport`: liczba napraw i sprawy, które wróciły dwa razy albo są za trudne. Potem zwykły odbiór: diff i testy.
