#!/bin/sh
# Składa wydanie/ (gotowy folder do wgrania na serwer): same pliki gry, sw.js z listą i wersją liczoną z zawartości.
cd "$(dirname "$0")/.." && python3 - <<'P'
# numer wersji: rośnie o jeden, gdy zmieniło się cokolwiek poza nim samym
import glob,hashlib,re,datetime
h=hashlib.sha1()
for f in sorted(sum((glob.glob(p,recursive=True) for p in ('*.js','*.css','*.html','*.json','*.bin','lib/**/*.js','glosy/*.js')),[])):
    if f not in ('wersja.js','sw.js'): h.update(f.encode()+open(f,'rb').read())
t=open('wersja.js').read(); k=h.hexdigest()[:10]; a,b=re.search(r"WERSJA = '(\d+)\.(\d+)'",t).groups()
if "SKROT = '%s'"%k not in t:
    b=int(b)+1; t=re.sub(r"WERSJA = '[^']*',\s*DATA = '[^']*',\s*SKROT = '[^']*'","WERSJA = '%s.%d', DATA = '%s', SKROT = '%s'"%(a,b,datetime.date.today().strftime('%d.%m.%Y'),k),t); open('wersja.js','w').write(t)
print('wersja gry %s.%s'%(a,b))
P
W=wydanie && rm -rf $W && mkdir $W && cp -r *.js *.css *.html *.json *.bin *.webmanifest robots.txt sitemap.xml obrazy ikona-*.png lib glosy .htaccess licznik.php $W/
python3 - <<'P'
import os,hashlib,json,re
L=[];h=hashlib.sha1()
for d,_,F in sorted(os.walk('wydanie')):
    for f in sorted(F):
        p=os.path.join(d,f);r=os.path.relpath(p,'wydanie')
        if r.startswith('obrazy/') or r in ('sw.js','.htaccess','licznik.php','sitemap.xml','o-grze.html') or r.endswith('.txt'): continue
        h.update(r.encode()+open(p,'rb').read()); L.append('./' if r=='index.html' else r)
t=open('wydanie/sw.js').read(); t=re.sub(r"WERSJA = '\w+'","WERSJA = '%s'"%h.hexdigest()[:10],t); t=re.sub(r'PLIKI = \[[^\]]*\]',lambda m:'PLIKI = '+json.dumps(L),t)
for f in ('wydanie/sw.js','sw.js'): open(f,'w').write(t)
print(len(L)+1,'plików, wersja',h.hexdigest()[:10])
P
du -sh $W
