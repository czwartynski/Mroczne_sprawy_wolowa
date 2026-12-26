# Rolki promocyjne

Pionowe 1080×1920, 30 kl./s, do Reels, TikToka i Facebooka. Wszystkie ujęcia pochodzą z silnika gry.

| Plik | Długość | Otwarcie |
|---|---|---|
| `sekrety-wolowa-trailer-50s.mp4` | 50 s | „Ten bank okradziono podnośnikiem” |
| `sekrety-wolowa-rolka-19s.mp4` | 19 s | „Największy skok na bank w historii Polski? Nie Warszawa. Nie Kraków. Wołów.” |
| `sekrety-wolowa-rolka-16s.mp4` | 16 s | „Ten napad wydarzył się naprawdę...” |

Fakty (data, kwota, podnośnik, los sprawców): [Wikipedia, Napad na bank w Wołowie](https://pl.wikipedia.org/wiki/Napad_na_bank_w_Wołowie). Postacie i fabuła gry są zmyślone.

## Zmiana rolki (z folderu `promo/warsztat`)

1. `node run.js 1080 1920 30 full bank2 sejf` nagrywa kadry z `shots.js` do `klatki/`.
2. `python3 vo.py` nagrywa lektora (`pip install sherpa-onnx soundfile piper-tts scipy numpy pillow`; w `tts/` modele Supertonic 3 i Piper mc_speech z wydań k2-fsa/sherpa-onnx). Głos zmienia `GL` w `vo.py`.
3. `python3 audio.py` składa muzykę i efekty, wszystkie syntezowane w kodzie.
4. `python3 film.py dluga` (albo `krotka`, `pietnastka`) montuje film. Cięcia i teksty są w `edl.py`.

Lektor i Wrona: Supertonic 3 (licencja modelu OpenRAIL-M). Kapitan Zaręba: Piper mc_speech, z tym samym zastrzeżeniem co głosy w grze (główny README). Czcionki: Anton i Courier Prime (SIL OFL 1.1).
