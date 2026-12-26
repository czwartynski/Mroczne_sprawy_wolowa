// node narzedzia/glosy-kwestie.js plik.js…: wypisuje JSON [{kto, tekst, plik}] ze statycznych dialogów (dla glosy.py)
const fs = require('fs'), path = require('path');
let acorn; for (const q of ['acorn', '/opt/node-tools/node_modules/acorn']) try { acorn = require(q); break; } catch { }
if (!acorn) { console.error('Brak acorn: npm i acorn'); process.exit(1); }
const wynik = [], bledy = [];
const dzieci = n => Object.keys(n).filter(k => k !== 'up').flatMap(k => [].concat(n[k])).filter(c => c && typeof c.type === 'string');
for (const plik of process.argv.slice(2)) {
  let ast; try { ast = acorn.parse(fs.readFileSync(plik, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' }); } catch (e) { bledy.push(plik + ': ' + e.message); continue; }
  const wszystkie = []; (function idz(n, up) { n.up = up; wszystkie.push(n); for (const c of dzieci(n)) idz(c, n); })(ast, null);
  /* szuka wartości zmiennej w zakresach nad węzłem: zwraca listę wyrażeń (puste = nieznane) */
  const szukaj = (id, od) => {
    for (let n = od; n; n = n.up) {
      if (/Function/.test(n.type)) {
        for (const [i, p] of n.params.entries()) {
          if (p.type === 'Identifier' && p.name === id) return [];
          const c = n.up, tablica = c?.type === 'CallExpression' && c.callee.property && /^(forEach|map)$/.test(c.callee.property.name) && c.callee.object;
          if (p.type === 'ArrayPattern') { const j = p.elements.findIndex(e => e?.name === id); if (j >= 0) return tablica && i === 0 ? elementy(tablica, c).map(e => e.elements?.[j]).filter(Boolean) : []; }
        }
      }
      if (n.type === 'ForOfStatement') {
        const p = n.left.declarations?.[0].id;
        if (p?.name === id) return elementy(n.right, n);
        const j = p?.type === 'ArrayPattern' ? p.elements.findIndex(e => e?.name === id) : -1;
        if (j >= 0) return elementy(n.right, n).map(e => e.elements?.[j]).filter(Boolean);
      }
      const body = n.type === 'Program' || n.type === 'BlockStatement' ? n.body : [];
      for (let s of body) {
        if (s.type === 'ExportNamedDeclaration' && s.declaration) s = s.declaration;
        if (s.type === 'VariableDeclaration') for (const d of s.declarations) if (d.id.name === id) return d.init ? [d.init] : [];
      }
    }
    return [];
  };
  const elementy = (e, od, g = 0) => {
    if (g > 6 || !e) return [];
    if (e.type === 'ArrayExpression') return e.elements.filter(Boolean);
    if (e.type === 'Identifier') return szukaj(e.name, od).flatMap(x => elementy(x, x, g + 1));
    if (e.type === 'CallExpression' && e.callee.property) return elementy(e.callee.object, od, g + 1);
    return [];
  };
  const klucz = p => p.key?.name ?? p.key?.value;
  /* wszystkie możliwe napisy, jakie może dać wyrażenie */
  const napisy = (e, od, g = 0) => {
    if (!e || g > 8) return [];
    const r = x => napisy(x, od, g + 1);
    switch (e.type) {
      case 'Literal': return typeof e.value === 'string' ? [e.value] : [];
      case 'TemplateLiteral': return e.expressions.length ? [] : [e.quasis[0].value.cooked];
      case 'ConditionalExpression': return [...r(e.consequent), ...r(e.alternate)];
      case 'LogicalExpression': return [...r(e.left), ...r(e.right)];
      case 'BinaryExpression': { if (e.operator !== '+') return []; const a = r(e.left), b = r(e.right); return a.flatMap(x => b.map(y => x + y)); }
      case 'ArrayExpression': return e.elements.flatMap(r);
      case 'Identifier': return szukaj(e.name, od).flatMap(x => napisy(x, x, g + 1));
      case 'MemberExpression': return e.computed ? elementy(e.object, od).flatMap(x => napisy(x, x, g + 1)) : [];
      case 'CallExpression': return /^pick/.test(e.callee.name || '') ? r(e.arguments[0]) : [];
      default: return [];
    }
  };
  /* tablice kwestii odtwarzanych poza zwykłym dialogiem: [rozmówca albo nr kolumny, nr kolumny tekstu] */
  const TAB = { SPIK: ['Spiker radiowy'], KAWA: ['Spiker radiowy'], EXT: ['Spiker radiowy'], MIL: ['Radio milicyjne'], RKAR: ['Radio pogotowia'], RMIL: ['Radio milicyjne'], RSTR: ['Radio straży'], POSC: ['Radio milicyjne'], ROZ: [0, 1], RYW: [0, 4], PAS: [0, 1] };
  for (const d of wszystkie) if (d.type === 'VariableDeclarator' && TAB[d.id.name] && d.init?.type === 'ArrayExpression' && /swiat|melina|akcje|taxi|centrala/.test(plik)) { const [k, c0] = TAB[d.id.name]; for (const e of d.init.elements) for (const c of [].concat(d.id.name === 'PAS' ? [1, 2, 3, 4] : [c0])) { const tekst = c === undefined ? e.value : e.elements?.[c]?.value, kto = c === undefined ? k : e.elements?.[k]?.value; if (tekst && kto) wynik.push({ kto, tekst, plik: path.basename(plik) }); } }
  /* kto mówi: nazwy z obiektu {name|boss|n}, npc(…), cast(…) */
  const mowca = (e, od, g = 0) => {
    if (!e || g > 8) return [];
    const r = (x, o = od) => mowca(x, o, g + 1);
    if (e.type === 'Literal') return typeof e.value === 'string' ? [e.value] : [];
    if (e.type === 'ConditionalExpression') return [...r(e.consequent), ...r(e.alternate)];
    if (e.type === 'Identifier') { const w = szukaj(e.name, od); return w.length > 4 ? ['Wycinek'] : w.flatMap(x => r(x, x)); }
    if (e.type === 'ObjectExpression') { const p = e.properties.find(p => p.key && /^(name|boss|n)$/.test(klucz(p))); return p ? napisy(p.value, od) : []; }
    if (e.type === 'CallExpression') { const f = e.callee.name; return f === 'npc' ? napisy(e.arguments[3], od) : f === 'cast' ? napisy(e.arguments[3], od) : []; }
    if (e.type === 'MemberExpression' && e.object.type === 'Identifier') {
      const pole = e.property.name, o = e.object.name;
      if (pole === 'name') return r(e.object);
      if (pole === 'boss' || pole === 'n') {
        const tab = szukaj(pole === 'boss' ? 'CL' : 'RAD', od)[0];
        let el = tab?.type === 'ObjectExpression' ? tab.properties.map(p => p.value) : tab?.elements || [];
        /* „q.id === 'kurek' && ask(q.n…)” */
        for (let n = od; n; n = n.up) { const t = n.type === 'IfStatement' ? n.test : null; let q = t; while (q?.type === 'LogicalExpression') q = q.left; if (q?.left?.object?.name === o && q.left.property.name === 'id') { el = el.filter(x => x.properties.some(p => klucz(p) === 'id' && p.value.value === q.right.value)); break; } }
        return el.flatMap(x => r(x));
      }
    }
    return [];
  };
  const dodaj = (kto, teksty) => { for (const t of teksty) for (const k of kto.length ? kto : ['?']) wynik.push({ kto: k, tekst: t, plik: path.basename(plik) }); };
  for (const n of wszystkie) {
    if (n.type === 'ObjectExpression') {
      const P = Object.fromEntries(n.properties.filter(p => p.key).map(p => [klucz(p), p.value]));
      if (P.cap) dodaj(['Narrator'], napisy(P.cap, n));
      if (P.say && P.s) dodaj(['Dymek'], napisy(P.say, n));
    }
    /* goście klubu: stałe teksty w tabeli GOSCIE, rada kelnera osobno */
    if (n.type === 'VariableDeclarator' && n.id.name === 'GOSCIE' && n.init?.type === 'ObjectExpression') for (const q of n.init.properties) { const g = Object.fromEntries(q.value.properties.map(z => [z.key.name, z.value])), kto = napisy(g.n, n); dodaj(kto, napisy(g.hi, n)); dodaj(['Kelner Rysio'], napisy(g.kel, n)); if (g.sek) dodaj(kto, napisy(g.sek.elements[1], n)); for (const z of g.od.properties) dodaj(kto, napisy(z.value, n)); }
    if (n.type !== 'CallExpression') continue;
    const f = n.callee.name, a = n.arguments;
    if (f === 'ask' || f === 'say') dodaj([...new Set(mowca(a[0], n))], [...new Set(napisy(a[1], n))]);
    if (f === 'social') dodaj(mowca(a[0], n), napisy(a[1], n));
    if (f === 'lines' && a[1]?.type === 'ArrayExpression') { const kto = mowca(a[0], n); for (const w of a[1].elements) { const [j, t] = w.elements || []; if (t) dodaj(j.value === 1 ? ['Wrona'] : kto, napisy(t, n)); } }
  }
}
if (bledy.length) console.error(bledy.join('\n'));
console.log(JSON.stringify({ kwestie: wynik, bledy }));
