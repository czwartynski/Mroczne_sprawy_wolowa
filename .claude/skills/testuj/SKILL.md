---
name: testuj
description: Test gry w przeglądarce ze zrzutami.
---
1. `for f in *.js; do node --check $f; done`
2. Fabuła równolegle: `node narzedzia/bot.js 0 8 & node narzedzia/bot.js 8 16 & wait`
3. Zakończenia: ostatni argument 0–3.
4. Zrzuty: `node narzedzia/kadr.js`, telefon: `… 390 780`.
5. Wypisz tylko błędy. three.js spoza pamięci podręcznej: `npm i three@0.170.0 playwright`.
