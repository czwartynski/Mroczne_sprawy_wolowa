#!/usr/bin/env python3
"""Nagrani lektorzy: wyciąga kwestie z gry, dogrywa brakujące (Piper) i pakuje do glosy/pN.js + glosy/spis.js.
  python3 narzedzia/glosy.py                  wszystkie pliki, usuwa nagrania nieaktualnych kwestii
  python3 narzedzia/glosy.py story.js city.js tylko te pliki (nic nie usuwa)
  --lista  tylko policz   --procesy 2   --modele DIR (albo GLOSY_MODELE)
Wymaga: pip install piper-tts numpy, ffmpeg, node z acorn. Modele: DIR/{darkman,gosia,mc_speech}/*.onnx(+.json)."""
import argparse, base64, glob, json, os, re, subprocess, sys, unicodedata, warnings
from multiprocessing import Pool
warnings.filterwarnings('ignore', category=DeprecationWarning)

GRA = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WYJ = os.path.join(GRA, 'glosy')
MODELE = os.environ.get('GLOSY_MODELE', 'tts')
PLIKI = ['story.js', 'epilog.js', 'uspokoj.js', 'pamiec.js', 'klub.js', 'city.js', 'core.js', 'ulica.js', 'targ.js', 'rooms.js', 'okna.js', 'zycie.js', 'watki.js', 'wiezienie.js', 'akcja.js', 'skok.js', 'auta.js', 'kronika.js', 'swiat.js', 'melina.js', 'akcje.js', 'taxi.js', 'drobne.js', 'graty.js', 'rozmowy.js', 'dyzur.js', 'straz.js', 'bar.js', 'cela.js', 'lokale.js', 'rowery.js', 'centrala.js', 'sasiedzi.js', 'godzina.js', 'pokoje.js', 'wesele.js', 'ruch.js', 'koniec.js', 'sceny.js']
NA_PACZKE = 60
HZ = 22050

# klucz głosu: (model, tempo = length_scale, wysokość). Zmiana wartości wymaga skasowania glosy/.
GLOSY = {
    'wrona': ('darkman', 1.0, .96), 'narrator': ('darkman', 1.14, .90),
    'benek': ('mc_speech', 1.0, .92), 'lampa': ('mc_speech', 1.12, 1.08), 'lewar': ('darkman', 1.08, .84),
    'stach': ('mc_speech', .96, .96), 'teofil': ('mc_speech', .94, 1.13), 'kapitan': ('mc_speech', 1.16, .88),
    'sedzia': ('mc_speech', 1.2, .84), 'milicjant': ('darkman', .96, 1.09), 'radio': ('darkman', .95, 1.02),
    'boss': ('darkman', 1.05, .88), 'radny': ('mc_speech', 1.08, 1.02), 'cwaniak': ('mc_speech', .9, 1.06),
    'mezczyzna': ('mc_speech', 1.0, 1.0),
    'halina': ('gosia', 1.08, .94), 'kobieta': ('gosia', 1.0, 1.02), 'matka': ('gosia', 1.18, .86),
    'sowa': ('gosia', 1.1, .93), 'irena': ('gosia', .94, 1.08),
}
# rozmówca (jak w dialogu) -> głos; nieznany: mezczyzna
OBSADA = {
    'Wrona': 'wrona', 'Narrator': 'narrator', 'Wycinek': 'narrator', 'Nie wyszło': 'narrator',
    'Ratusz, Prezydium Miejskiej Rady Narodowej': 'narrator', 'Sesja rady': 'radny', 'Bar Pod Bykiem': 'narrator',
    'Twój stolik': 'narrator', 'Benek': 'benek', 'Lampa': 'lampa', 'Lewar': 'lewar', 'Stach': 'stach',
    'Teofil': 'teofil', 'Kapitan Zaręba': 'kapitan', 'Sędzia Rokita': 'sedzia', 'Milicjant': 'milicjant',
    'Klawisz': 'milicjant', 'Strażnik': 'milicjant', 'Dozorca': 'lampa', 'Sokista': 'milicjant', 'Tajniak': 'kapitan',
    'Głos z radia': 'radio', 'Semafor': 'boss', 'Hrabia': 'kapitan', 'Torowi': 'boss', 'Zamkowi': 'kapitan',
    'Młynarze': 'matka', 'Matka Żyto': 'matka', 'Przewodniczący Kurek': 'radny', 'Radny Pliszka': 'teofil',
    'Radny Dudek': 'stach', 'Radny Gawron': 'radny', 'Radna Sowa': 'sowa', 'Halina': 'halina',
    'Nieznajoma': 'kobieta', 'Telefonistka Irena': 'irena', 'Franek Trzykartka': 'cwaniak',
    'Lidia': 'kobieta', 'Lidia z banku': 'kobieta', 'Zdzichu, prezes trybuny': 'boss',
    'Klawisz Nogaj': 'milicjant', 'Dyżurny': 'milicjant', 'Dziadek Hipolit': 'sedzia', 'Hrabia Łom': 'boss', 'Grubszy': 'boss',
    'Bufetowa': 'matka', 'Pani Danka': 'kobieta', 'Pani Danka od kolejek': 'kobieta', 'Pani Marcjanna': 'matka', 'Pani Aniela, detektyw': 'matka',
    'Krawcowa Pelagia': 'sowa', 'Naczelnik Wrzos': 'sowa', 'Kasjerka': 'irena', 'Szewc Kopytko': 'lampa', 'Kasjer Mucha': 'teofil',
    'Spiker radiowy': 'radio', 'Radio pogotowia': 'irena', 'Radio straży': 'boss', 'Siostra dyżurna': 'sowa', 'Magazynier': 'boss', 'Bagażowy': 'lampa', 'Adresat': 'sedzia', 'Kierownik': 'radny', 'Radio milicyjne': 'milicjant', 'Milicjant z lizakiem': 'milicjant', 'Dama Pik': 'sowa', 'Baron z Zamkowej': 'kapitan', 'Kowal Wiesiek': 'boss',
    'Semafor': 'boss', 'Roman': 'cwaniak', 'Roman, z dachu': 'cwaniak', 'Roman, pan młody': 'cwaniak', 'Irena': 'irena', 'Siostra więźnia': 'kobieta', 'Żona Kazika': 'kobieta', 'Pani Jadzia z dziupli': 'matka', 'Pani Jadzia': 'matka',
    'Pastor': 'sedzia', 'Teść Kosma': 'boss', 'Woźny ratusza': 'lampa', 'Radiowóz': 'narrator', 'Zamknięte auto': 'narrator', 'Pod celą': 'narrator', 'Okno': 'narrator', 'Suchy kąt': 'narrator', 'Budka telefoniczna': 'narrator',
    'Tajniak w płaszczu': 'kapitan', 'Informator w prochowcu': 'kapitan', 'Informator': 'kapitan', 'Dzielnicowy': 'milicjant', 'Sierżant z lizakiem': 'milicjant', 'Konwojent': 'milicjant', 'Pan z tranzystorem': 'mezczyzna',
    'Ekipa': 'narrator', 'Wagon pocztowy': 'narrator', 'Ogłoszenie na drzwiach': 'narrator', 'Własne łóżko': 'narrator', 'Garaż': 'narrator', 'Paragraf': 'narrator', 'Bezpański pies': 'narrator',
    'Pani z jajkami': 'matka', 'Pan do pociągu': 'teofil', 'Pan po weselu': 'boss', 'Zdradzona pani': 'halina', 'Człowiek z workiem': 'cwaniak', 'Pan w szarym płaszczu': 'kapitan', 'Dziewczyna z walizką': 'irena', 'Organista Miech': 'sedzia',
    'Księgowy Zielonka': 'teofil', 'Kapitan Wrzos, po cywilnemu': 'kapitan', 'Eleonora, wdowa po notariuszu': 'sowa', 'Cinkciarz Dolek': 'cwaniak', 'Brygadzista Cyprian': 'boss', 'Wanda z centrali': 'irena', 'Kelner Rysio': 'cwaniak', 'Wiera Lorenc, śpiewa': 'halina', 'Szatniarz Ferdynand': 'lampa', 'Bramkarz Tadek': 'boss', 'Barman Zenobiusz': 'stach',
    'Sklepowa': 'matka', 'Krawcowa': 'sowa', 'Barman': 'stach', 'Aptekarz': 'teofil', 'Sprzedawca z żelaznego': 'boss',
    'Dozorca Maliniak': 'lampa', 'Pani Rozalia': 'matka', 'Pastor Heyer': 'sedzia', 'Ksiądz Walenty': 'radny', 'Młody Iskra': 'cwaniak', 'Leon Gwiazdowski': 'teofil', 'Mirek Hermaszewski': 'stach',
}
# dymki w komiksie (nie widać, kto mówi): początek tekstu -> głos
DYMKI = {'Musimy pogadać. Nie': 'stach', 'Zapłacił gotówką': 'lampa', 'Fokstrot zna pan': 'kobieta', 'Trzynaście lat liczę': 'kobieta', 'Proszę tędy. Tylko': 'sowa', 'Dzień dobry. Proszę usiąść i pom': 'lewar', 'Transport przyjechał': 'kapitan', 'Awans. Do': 'kapitan', 'Trzynaście lat zbierania': 'kapitan', 'Obywatel coś zgubił': 'milicjant', 'Wrona? Mów mi': 'benek', 'Pięć lat nikt': 'wrona', 'Obywatelka pozwoli': 'milicjant', 'Rada wyraża': 'radny'}


def norm(t):
    return re.sub(r'\s+', ' ', unicodedata.normalize('NFC', t)).strip()


def skrot(s):
    """FNV-1a 32 bit po jednostkach UTF-16, identycznie jak w glosy.js."""
    h = 0x811c9dc5
    b = s.encode('utf-16-le')
    for i in range(0, len(b), 2):
        h = ((h ^ (b[i] | b[i + 1] << 8)) * 0x01000193) & 0xffffffff
    return format(h, '08x')


# kwestie bez stałego rozmówcy, które może powiedzieć ktoś o niskim głosie (milicjant, strażnik, Lewar, prezes trybuny): plik albo początek tekstu
NISKIE_PLIKI = {'city.js', 'core.js', 'rozmowy.js', 'pamiec.js', 'akcja.js', 'bar.js'}
NISKIE = ('Rewizor?', 'Stać! Co tam', 'Kontrola. Co wiez', 'My jesteśmy klub', 'Nie czuję tego', 'Dziś już raz byliśmy', 'Widzisz, i dlatego', 'O, to rozumiem', 'Ja mam emeryturę', 'Tylko musi to jakoś')


def kwestie(pliki):
    """{skrót: (głos, tekst)} w kolejności występowania, plus błędy parsowania."""
    sc = [os.path.join(GRA, p) for p in pliki if os.path.exists(os.path.join(GRA, p))]
    out = subprocess.run(['node', os.path.join(GRA, 'narzedzia', 'glosy-kwestie.js'), *sc], capture_output=True, text=True, check=True)
    j = json.loads(out.stdout)
    K = {}
    for w in j['kwestie']:
        t, kto = norm(w['tekst']), w['kto']
        if not re.search(r'[a-ząćęłńóśźż]{2}', t, re.I) or '${' in t:
            continue
        if kto == '?':          # przypadkowy przechodzień: mężczyzna albo kobieta
            glosy = ['mezczyzna', 'kobieta'] + (['milicjant'] if w['plik'] in NISKIE_PLIKI or t.startswith(NISKIE) else [])
        elif kto == 'Dymek':
            glosy = [next((g for p, g in DYMKI.items() if t.startswith(p)), 'mezczyzna')]
        else:
            glosy = [OBSADA.get(kto, 'mezczyzna')]
        for g in glosy:
            K.setdefault(skrot(g + '|' + t), (g, t))
    return K, j['bledy']


def czytaj_paczki():
    P = {}
    for f in glob.glob(os.path.join(WYJ, 'p*.js')):
        s = open(f, encoding='utf-8').read()
        P[int(re.search(r'p(\d+)\.js$', f)[1])] = json.loads(s[s.index('{'):s.rindex('}') + 1])
    return P


def zapisz(sciezka, tresc):
    with open(sciezka + '.tmp', 'w', encoding='utf-8') as f:
        f.write(tresc)
    os.replace(sciezka + '.tmp', sciezka)


def zapisz_spis(P):
    spis = {h: n for n in sorted(P) for h in P[n]}
    J = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    zapisz(os.path.join(WYJ, 'spis.js'), '// Tworzy narzedzia/glosy.py. S: skrót(głos|tekst) -> paczka, OB: rozmówca -> głos, GP: głos -> [model, wysokość].\n'
           f'export const S={J(spis)};\nexport const OB={J(OBSADA)};\nexport const GP={J({k: [v[0], v[2]] for k, v in GLOSY.items()})};\n')


def zapisz_paczke(n, d):
    zapisz(os.path.join(WYJ, f'p{n}.js'), 'export default ' + json.dumps(d, separators=(',', ':')) + ';\n')


# ---------- synteza (w procesach potomnych) ----------
_modele = {}


def model(nazwa, katalog):
    if nazwa not in _modele:
        import onnxruntime
        from piper import PiperVoice
        onnx = glob.glob(os.path.join(katalog, nazwa, '*.onnx'))[0]
        so = onnxruntime.SessionOptions()
        so.intra_op_num_threads = 2
        v = PiperVoice.load(onnx)
        v.session = onnxruntime.InferenceSession(onnx, sess_options=so, providers=['CPUExecutionProvider'])
        _modele[nazwa] = v
    return _modele[nazwa]


def nagraj(zad):
    import numpy as np
    from piper import SynthesisConfig
    h, g, tekst, katalog = zad
    nazwa, tempo, wys = GLOSY[g]
    v = model(nazwa, katalog)
    # length_scale * wys, bo zmiana wysokości przez przepróbkowanie skraca nagranie
    cfg = SynthesisConfig(length_scale=tempo * wys, normalize_audio=False)
    czesci = [c.audio_float_array for c in v.synthesize(tekst.replace('„', '"').replace('”', '"'), cfg)]
    pauza = np.zeros(int(HZ * .22), np.float32)
    x = np.concatenate([y for c in czesci for y in (c, pauza)][:-1]).astype(np.float32)
    glosne = np.flatnonzero(np.abs(x) > .012 * np.abs(x).max())
    x = x[max(0, glosne[0] - int(HZ * .03)):glosne[-1] + int(HZ * .08)]
    ff = lambda dane, *a: subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(HZ), '-ac', '1', '-i', 'pipe:0', *a, 'pipe:1'], input=dane, capture_output=True, check=True).stdout
    if wys != 1:
        x = np.frombuffer(ff(x.tobytes(), '-af', f'asetrate={int(HZ * wys)},aresample={HZ}', '-f', 'f32le'), np.float32)
    # wyrównanie głośności: RMS części mówionej ok. -20 dBFS, szczyt najwyżej -2 dBFS
    mowa = x[np.abs(x) > .02 * np.abs(x).max()]
    wzm = min(.1 / np.sqrt(np.mean(mowa ** 2)), .8 / np.abs(x).max())
    x = (x * wzm).astype(np.float32)
    mp3 = ff(x.tobytes(), '-ar', str(HZ), '-c:a', 'libmp3lame', '-b:a', '32k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3')
    return h, base64.b64encode(mp3).decode()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('pliki', nargs='*')
    ap.add_argument('--lista', action='store_true')
    ap.add_argument('--procesy', type=int, default=2)
    ap.add_argument('--modele', default=MODELE)
    a = ap.parse_args()
    os.makedirs(WYJ, exist_ok=True)
    K, bledy = kwestie(a.pliki or PLIKI)
    P = czytaj_paczki()
    mam = {h for d in P.values() for h in d}
    brak = [(h, g, t, a.modele) for h, (g, t) in K.items() if h not in mam]
    stare = mam - set(K) if not a.pliki and not bledy else set()
    print(f'kwestie: {len(K)}, nagrane: {len(set(K) & mam)}, do nagrania: {len(brak)}, nieaktualne: {len(stare)}', flush=True)
    for b in bledy:
        print('BŁĄD PARSOWANIA (nie usuwam starych):', b)
    if a.lista:
        return
    for n, d in list(P.items()):
        if stare & set(d):
            P[n] = {h: v for h, v in d.items() if h not in stare}
            if P[n]:
                zapisz_paczke(n, P[n])
            else:
                del P[n]
                os.remove(os.path.join(WYJ, f'p{n}.js'))
    zapisz_spis(P)
    if brak:
        n = max(P, default=0)
        if not n or len(P[n]) >= NA_PACZKE:
            n += 1
        P.setdefault(n, {})
        with Pool(max(1, a.procesy)) as pula:
            for i, (h, b64) in enumerate(pula.imap(nagraj, brak), 1):
                if len(P[n]) >= NA_PACZKE:
                    n += 1
                    P[n] = {}
                P[n][h] = b64
                if len(P[n]) >= NA_PACZKE or i % 20 == 0 or i == len(brak):   # przerwanie nie gubi pracy
                    zapisz_paczke(n, P[n])
                    zapisz_spis(P)
                    print(f'  {i}/{len(brak)}', flush=True)
    rozmiar = sum(os.path.getsize(f) for f in glob.glob(os.path.join(WYJ, '*.js')))
    print(f'gotowe: {sum(map(len, P.values()))} nagrań w {len(P)} paczkach, {rozmiar / 1e6:.2f} MB')


if __name__ == '__main__':
    main()
