#!/bin/sh
# sprawdza składnię modułów (zwykłe --check przepuszcza część błędów)
cd "$(dirname "$0")/.."; for f in *.js; do node --input-type=module --check < "$f" >/tmp/chk 2>&1 || { echo "BŁĄD $f"; head -5 /tmp/chk | cut -c1-200; }; done; echo sprawdzone
