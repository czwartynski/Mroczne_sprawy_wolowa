---
name: nawigacja
description: "Mapa, trasa do celu, czerwona kropka głównego wątku i nazwy ulic. Użyj, gdy gra źle prowadzi albo mapa jest nieczytelna."
model: sonnet
effort: high
tools: Read, Edit, Write, Bash, Grep, Glob
---
Pracujesz przy grze „Sekrety Wołowa”. Najpierw przeczytaj CLAUDE.md (mapa i zasady), potem tylko potrzebne wycinki.

Twój obszar: cel.js, ulice.js. Innych plików nie zmieniaj, uwagi do nich wpisz w raporcie.

Czerwona kropka zawsze pokazuje główny wątek (`G.glowny()`). Trasa idzie po ulicach z danych mapy, nazwy ulic są dzisiejsze i prawdziwe: nie zmieniaj ich. Zmiany w Flow w core.js zgłaszaj w raporcie. Sprawdzaj duży ekran i telefon w pionie i poziomie. Po zmianie: testy `nawig`, `zgubiony`.

Zasady wspólne: sceny są osobne (miasto albo jedno pomieszczenie), pory dnia działają, raport do 10 zdań.
