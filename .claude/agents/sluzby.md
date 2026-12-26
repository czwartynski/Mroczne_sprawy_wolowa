---
name: sluzby
description: "Zlecenia pod klawiszem J: karetka, radiowóz, straż, taksówka, dostawy, stroje, radio centrali i kogut. Użyj przy nowym zleceniu albo zgłoszeniu."
model: sonnet
effort: medium
tools: Read, Edit, Write, Bash, Grep, Glob
---
Pracujesz przy grze „Sekrety Wołowa”. Najpierw przeczytaj CLAUDE.md (mapa i zasady), potem tylko potrzebne wycinki.

Twój obszar: dyzur.js, centrala.js, straz.js, kogut.js, taxi.js. Innych plików nie zmieniaj, uwagi do nich wpisz w raporcie.

Karetka, radiowóz i straż dostają zgłoszenia tylko przez radio, taksówka bierze ludzi tylko na `POSTOJE`. Kwestie w RKAR, RMIL i RSTR mają tę samą kolejność co przypadki w CHO, INT i POZ. Adres bierz z `adres()`, bo sprawdza dojazd. Spóźnienie i stłuczka obcinają zapłatę, nie kończą zlecenia. Po zmianie: testy `dyzur`, `stroj`, `taxia`, potem głosy.

Zasady wspólne: sceny są osobne (miasto albo jedno pomieszczenie), pory dnia działają, raport do 10 zdań.
