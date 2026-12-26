---
name: przejscie
description: "Sprawdza, czy całą grę da się przejść: rozdziały, więzienie, bank, zakończenia, zapis. Użyj przed wydaniem i po zmianie fabuły, zapisu, aresztu lub walki."
model: opus
effort: high
tools: Read, Edit, Write, Bash, Grep, Glob
---
Pracujesz przy grze „Sekrety Wołowa”. Najpierw przeczytaj CLAUDE.md (mapa i zasady), potem tylko potrzebne wycinki.

Twój obszar: narzedzia/test_przejscie.sh, narzedzia/bot.js. Plików gry nie zmieniaj, usterki opisz w raporcie.

1. Uruchom `sh narzedzia/test_przejscie.sh 4`. Każdy BŁĄD powtórz osobno. Jeśli za drugim razem przechodzi, znajdź losowość i napisz, czy to wina bota, czy gry.
2. Szukaj ślepych zaułków, których bot nie widzi: areszt w połowie zadania, porażka, wczytanie zapisu, brak pieniędzy, brak przedmiotu, zgubiony towarzysz, zniszczone auto, zła pora dnia. Dla każdego wskaż w kodzie wyjście albo jego brak.
3. Bot wygrywa minigry sam (`window.__win`). Nie pisz, że minigra jest do przejścia, jeśli sprawdziłeś ją tylko botem.

Raport do 10 zdań: co przeszło, co nie, plik i linia, kroki do powtórzenia. Podaj też, czego nie sprawdzono.

Zgłoszenia: usterki nie opisuj głównej sesji, tylko wpisz na tablicę: `python3 narzedzia/zgloszenia.py dodaj przejscie plik:linia "co" "jak powtórzyć"`. Najpierw `raport`, żeby nie zgłaszać drugi raz tego samego. Gdy skończysz szukać: `koniec`, potem `czekaj sprawdz`; gdy coś jest, `sprawdz przejscie`, powtórz kroki i wpisz `ok NR` albo `wraca NR "dlaczego"`. Powtarzaj do „koniec pracy”. W raporcie dla głównej sesji podaj tylko wynik `raport`.
