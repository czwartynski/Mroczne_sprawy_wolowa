#!/usr/bin/env python3
"""Tablica zgłoszeń, przez którą testerzy i programiści rozmawiają bez udziału głównej sesji.
  dodaj KTO PLIK:LINIA "co nie działa" "jak powtórzyć"   nowe zgłoszenie (powtórka tylko dopisuje świadka)
  wez KTO [plik.js ...]          bierze najstarsze otwarte z podanych plików
  gotowe NR "co zmienione"       programista oddaje do sprawdzenia
  sprawdz KTO                    tester bierze najstarsze do sprawdzenia
  ok NR | wraca NR "dlaczego"    wynik; drugi powrót przekazuje sprawę głównej sesji
  trudne NR "dlaczego"           od razu do głównej sesji
  czekaj wez|sprawdz [sekundy]   śpi, aż coś się pojawi (kod 0), praca się skończy (3) albo minie czas (4)
  koniec                         testerzy skończyli szukać; gdy nic nie zostało, czekający się kończą
  raport                         krótko dla głównej sesji
  nowa                           czysta tablica (stara trafia do zgloszenia.stare.json)"""
import json, os, sys, time, fcntl
P = os.environ.get('ZGLOSZENIA') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'zgloszenia.json')
def zmien(f):
    with open(P + '.lock', 'w') as l:
        fcntl.flock(l, fcntl.LOCK_EX)
        d = json.load(open(P)) if os.path.exists(P) else {'koniec': 0, 'z': []}
        w = f(d); t = P + '.tmp'; json.dump(d, open(t, 'w'), ensure_ascii=False, indent=1); os.replace(t, P); return w
def opis(z): return '#%d [%s] %s: %s\n  powtórz: %s%s' % (z['nr'], z['stan'], z['gdzie'], z['co'], z['jak'], ''.join('\n  ' + h for h in z['hist'][-2:]))
def nr(d, n):
    for z in d['z']:
        if z['nr'] == int(n): return z
    sys.exit('nie ma zgłoszenia %s' % n)
def stan(z, wolno, nowy, h):
    if z['stan'] not in wolno: sys.exit('zgłoszenie #%d ma stan „%s”, nie można' % (z['nr'], z['stan']))
    z['stan'] = nowy; z['hist'].append(h[:240])
def main(a):
    k = a[0] if a else ''
    if k == 'dodaj' and len(a) == 5:
        def f(d):
            for z in d['z']:
                if z['gdzie'] == a[2] and z['co'] == a[3][:240] and z['stan'] != 'ok': z['hist'].append('też widział: ' + a[1]); return z
            z = {'nr': len(d['z']) + 1, 'stan': 'otwarte', 'gdzie': a[2], 'co': a[3][:240], 'jak': a[4][:240], 'od': a[1], 'wraca': 0, 'hist': []}; d['z'].append(z); d['koniec'] = 0; return z
        print('#%d' % zmien(f)['nr'])
    elif k in ('wez', 'sprawdz') and len(a) > 1:
        def f(d):
            for z in d['z']:
                if z['stan'] == ('otwarte' if k == 'wez' else 'do sprawdzenia') and (k == 'sprawdz' or not a[2:] or z['gdzie'].split(':')[0] in a[2:]):
                    z['stan'] = 'w naprawie' if k == 'wez' else 'sprawdzane'; z['kto'] = a[1]; return z
        z = zmien(f); print(opis(z) if z else 'nic'); return 0 if z else 1
    elif k == 'gotowe' and len(a) == 3: zmien(lambda d: stan(nr(d, a[1]), ('w naprawie',), 'do sprawdzenia', 'zmiana: ' + a[2])); print('do sprawdzenia')
    elif k == 'ok' and len(a) == 2: zmien(lambda d: stan(nr(d, a[1]), ('sprawdzane',), 'ok', 'sprawdzone')); print('ok')
    elif k == 'wraca' and len(a) == 3:
        def f(d): z = nr(d, a[1]); z['wraca'] += 1; stan(z, ('sprawdzane',), 'dla głównej' if z['wraca'] > 1 else 'otwarte', 'wraca: ' + a[2]); return z['stan']
        print(zmien(f))
    elif k == 'trudne' and len(a) == 3: zmien(lambda d: stan(nr(d, a[1]), ('otwarte', 'w naprawie', 'sprawdzane'), 'dla głównej', 'trudne: ' + a[2])); print('dla głównej')
    elif k == 'koniec': zmien(lambda d: d.update(koniec=1)); print('koniec szukania')
    elif k == 'czekaj' and len(a) > 1 and a[1] in ('wez', 'sprawdz'):
        do = time.time() + min(540, float(a[2]) if len(a) > 2 else 540); szuk = 'otwarte' if a[1] == 'wez' else 'do sprawdzenia'
        while 1:
            d = json.load(open(P)) if os.path.exists(P) else {'koniec': 0, 'z': []}; S = [z['stan'] for z in d['z']]
            if szuk in S: print('jest praca'); return 0
            if d['koniec'] and all(s in ('ok', 'dla głównej') for s in S): print('koniec pracy'); return 3
            if time.time() > do: print('cisza, zakończ albo czekaj dalej'); return 4
            time.sleep(1)
    elif k == 'raport':
        d = json.load(open(P)) if os.path.exists(P) else {'z': []}; Z = d['z']; print('zgłoszeń %d, naprawionych %d' % (len(Z), sum(z['stan'] == 'ok' for z in Z)))
        for z in Z:
            if z['stan'] != 'ok': print(opis(z))
    elif k == 'nowa':
        if os.path.exists(P): os.replace(P, P.replace('.json', '.stare.json'))
        print('czysta tablica')
    else: print(__doc__); return 2
    return 0
if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
