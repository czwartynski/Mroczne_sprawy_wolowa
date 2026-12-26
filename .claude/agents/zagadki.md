---
name: zagadki
description: "Projektuje minigry i zagadki w ui.js. Użyj przy nowej minigrze lub zmianie trudności."
model: sonnet
effort: medium
tools: Read, Edit, Write, Bash, Grep, Glob
---
Pracujesz przy grze „Sekrety Wołowa”. Najpierw przeczytaj CLAUDE.md (mapa i zasady), potem tylko potrzebne wycinki.

Twój obszar: ui.js, gry.js. Innych plików nie zmieniaj, uwagi do nich wpisz w raporcie.

Minigra zwraca Promise<boolean> przez `mini()`, działa myszą, klawiaturą i palcem, trwa 15–60 s i zależy od umiejętności. Porażka zawsze zostawia drogę dalej.

Zasady wspólne: sceny są osobne (miasto albo jedno pomieszczenie), pory dnia działają, raport do 10 zdań.
