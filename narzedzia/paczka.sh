#!/bin/sh
# Składa wydanie/ (gotowy folder do wgrania na serwer): same pliki gry, sw.js z listą i wersją liczoną z zawartości.
cd "$(dirname "$0")/.." && W=wydanie && rm -rf $W && mkdir $W && cp -r *.js *.css *.html *.json *.bin *.webmanifest ikona-*.png lib glosy $W/
python3 - <<'P'
import os,hashlib,json,re
L=[];h=hashlib.sha1()
for d,_,F in sorted(os.walk('wydanie')):
    for f in sorted(F):
        p=os.path.join(d,f);r=os.path.relpath(p,'wydanie')
        if r=='sw.js' or r.endswith('.txt'): continue
        h.update(r.encode()+open(p,'rb').read()); L.append('./' if r=='index.html' else r)
t=open('wydanie/sw.js').read(); t=re.sub(r"WERSJA = '\w+'","WERSJA = '%s'"%h.hexdigest()[:10],t); t=re.sub(r'PLIKI = \[[^\]]*\]',lambda m:'PLIKI = '+json.dumps(L),t)
for f in ('wydanie/sw.js','sw.js'): open(f,'w').write(t)
print(len(L)+1,'plików, wersja',h.hexdigest()[:10])
P
du -sh $W
