---
name: dodaj-pomieszczenie
description: Dodaje wnętrze renderowane jako osobna scena.
---
1. Wpis w `ROOMS` (rooms.js) z `build`.
2. Wejście z miasta przez `enter(id)`, wyjście przez `leave()`.
3. Geometria i tekstury tylko przez pomocników pliku, żeby `leave()` mogło je zwolnić.
4. Sprawdź: zrzut, przejścia między meblami, `renderer.info.memory` po 10 wejściach.
