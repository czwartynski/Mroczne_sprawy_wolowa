#!/bin/sh
# Czy da się przejść grę: wszystkie rozdziały, 3 drogi do więzienia, 7 sposobów na bank, 6 zakończeń, 4 zakończenia epilogu, zapis i powrót po areszcie.
# sh narzedzia/test_przejscie.sh [ile naraz, domyślnie 3]; kod wyjścia 1, gdy coś nie przeszło. Ok. 3 minuty.
cd "$(dirname "$0")/.." && T=$(mktemp -d) && export T
{
  echo "_b rozdzialy-1-5 0 5"; for d in 0 1 2; do echo "_b wiezienie-droga-$d 5 10 $d"; done; echo "_b rozdzialy-11-14 10 14"
  for s in cicho przekret kupiony protest podkop romans ostro; do echo "_b bank-$s 12 14 0 0 $s"; done
  for e in 0 1 2 3 4 5; do echo "_b zakonczenie-$e 14 16 0 $e"; done; for e in 0 1 2 3; do echo "_b epilog-$e 16 20 0 $e"; done; echo "_t zapis"; echo "_t zgubiony"
} | xargs -P "${1:-3}" -L 1 sh -c 'k=$0; if [ "$k" = _t ]; then timeout 110 node narzedzia/test_nowe.js $1 > $T/test-$1 2>&1; else n=$1; shift; timeout 110 node narzedzia/bot.js "$@" > $T/$n 2>&1; fi; true'
Z=0; for f in "$T"/*; do n=$(basename "$f"); case $n in
  test-zapis) grep -q '"k":true' "$f" && r=OK || r=BŁĄD;;
  test-zgubiony) grep -q '"kon":"dojechal"' "$f" && r=OK || r=BŁĄD;;
  *) if grep -q '^KONIEC' "$f"; then r="OK $(grep '^KONIEC' "$f" | cut -c8-)"; p=$(grep -c '^FAIL' "$f"); [ "$p" -gt 0 ] && r="$r (powtórki: $p, $(grep -m1 '^FAIL' "$f" | cut -c6-70))"; else r=BŁĄD; fi;; esac
  case $r in BŁĄD) Z=1; echo "$n: BŁĄD: $(grep -v '^ *?\|^minigry\|^kasa' "$f" | tail -2 | tr '\n' ' ' | cut -c1-240)";; *) echo "$n: $r";; esac; done
W=$(grep -h '^KONIEC' "$T"/zakonczenie-* | sort -u | wc -l); echo "różnych zakończeń: $W z 6"; [ "$W" = 6 ] || Z=1; E=$(grep -h '^KONIEC' "$T"/epilog-* | sort -u | wc -l); echo "zakończeń epilogu: $E z 4"; [ "$E" = 4 ] || Z=1; rm -rf "$T"; exit $Z
