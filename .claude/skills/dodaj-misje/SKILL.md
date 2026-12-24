---
name: dodaj-misje
description: Dodaje rozdział fabuły lub zadanie poboczne do Sekretów Wołowa.
---
1. Rozdział: nowy wpis w `MS` (story.js). Zadanie z ulicy: wpis w `ZADANIA` (ulica.js).
2. Wzór: `{ t: 'Tytuł', async run(f) { await f.spot('cel', miejsce, 'przycisk'); … } }`.
3. Miejsca: `W.places.*.door`, `PL.*.door`. Strażnicy: `guards(f, trasy, opcje)`, strefa: `zone(f, fn)`.
4. Nagroda: `cash`, `give`, `xp`, `rep`. Ślad wyboru: `s().fl.nazwa`.
5. `node --check`, potem `node narzedzia/bot.js N N+1`.
6. Nowe kwestie: `python3 narzedzia/glosy.py`.
