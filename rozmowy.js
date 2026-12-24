// Rozmowy z przechodniami: typ człowieka × pora dnia × opinia o graczu. Historia miasta, plotki, kieszenie.
import * as C from './core.js';
import { ask, toast } from './ui.js';
import { inH, RUM, errand, debt } from './city.js';
import { opowiesc, odkryj } from './kronika.js';
import { okradnij, town, Z } from './zycie.js';
const { G, pickR, clamp, lvl, xp, cash, has, give } = C, s = () => C.s;
/* z: zaufanie bazowe, n: poprawka nocna */
const TYP = {
  gadula: { z: .75, n: -.25, d: ['O, pan! Pan nie wie, co się stało! Ja też nie, ale opowiem.', 'Pan stanie, pan posłucha, bo ja drugi raz nie powtórzę. No, trzeci.'], o: ['Pan mnie nie zaczepia po ciemku, ja mam słabe serce i mocną parasolkę.'], nie: 'Wszystko bym panu powiedziała, ale akurat dziś wiem tylko rzeczy, których nie wolno.' },
  sluzbista: { z: .35, n: -.3, d: ['Pan w jakiej sprawie? Proszę o krótkie zapytanie, najlepiej na piśmie.', 'Informacji udzielam w godzinach urzędowania. Czyli nie.'], o: ['Po zmroku nie udzielam żadnych informacji. Nawet, która godzina.'], nie: 'Nie jestem upoważniony. Do niczego, prawdę mówiąc.' },
  lekliwy: { z: .45, n: -.35, d: ['Ja nic nie wiem! A o co chodzi?', 'Pan nie z urzędu? Na pewno? To proszę mówić ciszej, i tak nie słucham.'], o: ['Proszę! Portfel mam pusty, zegarek stoi, a żona czeka z wałkiem!'], nie: 'Ja mam rodzinę. I kota. Kot jest nerwowy.' },
  cwaniak: { z: .5, n: .2, d: ['Pan szuka czy pan ucieka? Pytam, bo cennik inny.', 'Mam zegarki. Mam też cudze zegarki, dwa razy tańsze.'], o: ['No, wreszcie ktoś normalny. W dzień się tu nie da gadać, same dzienne ludzie.', 'Cicho, noc ma dobre uszy. Ale ja mam dobrą cenę.'], nie: 'Za friko to jest deszcz. A i to nie zawsze.' },
  uczony: { z: .65, n: -.12, d: ['Stoi pan dokładnie na granicy dawnych murów. Prawą nogą w średniowieczu.', 'Pan się rozgląda. Dobrze. Nikt się tu nie rozgląda od wojny.'], o: ['O tej porze widać miasto takie, jakie było. Proszę tylko iść po jasnym.'], nie: 'Przepraszam, śpieszę się. Historia poczeka, robi to zawodowo.' },
  kpiarz: { z: .55, n: -.05, d: ['Ładny płaszcz. Nieboszczyk nie protestował?', 'Pan wygląda, jakby pana narysował ktoś, komu skończyły się kredki.'], o: ['Kapelusz w nocy? Żeby księżyc nie oślepił?'], nie: 'Powiem panu tyle: nie powiem.' },
};
const N = { gadula: 2, sluzbista: 1, lekliwy: 2, cwaniak: 1, uczony: 1.4, kpiarz: 1.4 };
function typ(a) { if (a.typ) return a.typ; const noc = inH(21, 5), L = Object.entries(N).map(([k, w]) => [k, k === 'cwaniak' && noc ? w * 3.5 : noc && k === 'gadula' ? .6 : w]); let r = Math.random() * L.reduce((x, y) => x + y[1], 0); for (const [k, w] of L) if ((r -= w) < 0) return a.typ = k; return a.typ = 'kpiarz'; }
export const ufa = a => { const t = TYP[typ(a)], noc = inH(21, 5); return clamp(t.z + s().town * .007 + lvl('gadka') * .05 + (a.uf || 0) + (noc && s().town < 45 ? t.n : 0) - (G.stars ? .3 : 0), .05, .97); };
const ODP = { histo: ['Ciekawe', 'Pierwsze słyszę'], rum: ['Dzięki', 'Nie było tej rozmowy'] };
export async function rozmowa(a) {
  const k = typ(a), t = TYP[k], noc = inH(21, 5), st = a.st; a.st = 'busy'; a.yaw = Math.atan2(G.p.x - a.x, G.p.z - a.z); a.pose.talk = 1;
  try {
    if (!a.said && Math.random() > ufa(a) + .35) { a.said = 1; await ask(a.name, pickR(noc ? t.o : [t.nie]), ['Spokojnie, już idę'], a); if (noc && k === 'lekliwy') { a.st = 'flee'; a.fl = 6; G.krzyk?.(a, '„Ratunku, zaczepiają!”'); } return; }
    const tk = t => Math.round(clamp(t, .05, .95) * 100) + '%', o = [{ t: 'Co słychać w mieście?', k: 'rum' }, { t: 'Opowiedz coś o Wołowie', k: 'his' }, { t: 'Jest jakaś robota?', k: 'rob' }];
    if (has('papierosy')) o.push({ t: 'Poczęstuj papierosem', s: 'lody pękają', k: 'pap' }); else if (has('czekolada')) o.push({ t: 'Daj czekoladę', k: 'cze' }); if (has('kartka') && k !== 'sluzbista') o.push({ t: 'Daj kartkę na mięso', s: 'łzy wzruszenia', k: 'kar' });
    if (k === 'cwaniak') o.push({ t: 'Kup coś spod płaszcza', s: 'broń, naboje, kartki', k: 'han' }); if (!a.okr) o.push({ t: 'Sięgnij mu do kieszeni', s: 'na czas', k: 'kie' }); if (k === 'kpiarz' || k === 'cwaniak') o.push({ t: 'Odpowiedz tak, żeby zabolało', s: tk(.4 + lvl('gadka') * .1), k: 'rip' }); o.push({ t: 'Sprowokuj bójkę', k: 'boj' }, { t: 'Nic takiego', k: 'no' });
    const c = o[await ask(a.name, a.said ? pickR(['No, co jeszcze?', 'Pan znowu? Czas to pieniądz, a pan mi wisi oba.']) : pickR(noc ? t.o : t.d), o, a)].k; a.said = 1; const p = Math.random() < ufa(a);
    if (c === 'no') return; if (c === 'boj') { a.st = a.nerve > .35 ? 'fight' : 'flee'; a.fl = 8; return; } if (c === 'kie') { await okradnij(a); if (a.st !== 'busy') return; }
    if (c === 'pap' || c === 'cze' || c === 'kar') { give({ pap: 'papierosy', cze: 'czekolada', kar: 'kartka' }[c], -1); a.uf = (a.uf || 0) + (c === 'kar' ? .5 : .25); s().town += c === 'kar' ? 3 : c === 'cze' ? 2 : 0; xp('gadka', 6); toast(c === 'kar' ? 'Do wieczora całe podwórko będzie wiedziało, że jest pan w porządku' : 'Od razu inna rozmowa'); if (Math.random() < .6) { const q = opowiesc(); await ask(a.name, 'To ja panu coś opowiem. ' + q.t, ODP.histo.slice(0, 1), a); odkryj(q.id); } }
    if (c === 'his') { if (!p) await ask(a.name, t.nie, ['Trudno'], a); else { const q = opowiesc(); await ask(a.name, q.t, ODP.histo.slice(0, 1), a); odkryj(q.id); if (k === 'uczony' && Math.random() < .5) { const w = opowiesc(); await ask(a.name, 'Skoro pan słucha, to jeszcze jedno. ' + w.t, ['Pan to powinien uczyć'], a); odkryj(w.id); } } }
    if (c === 'rum') { if (!p) await ask(a.name, t.nie, ['Trudno'], a); else if (Math.random() < .35) { const q = opowiesc(); await ask(a.name, 'Nowości? Żadnych. Ale stare mam dobre. ' + q.t, ODP.histo.slice(0, 1), a); odkryj(q.id); } else { const i = (s().fl.rum = (s().fl.rum ?? -1) + 1) % RUM.length; await ask(a.name, RUM[i], ODP.rum.slice(0, 1), a); xp('gadka', 4); if (i === 0) s().fl.code3 = 1; if (i === 1) s().fl.code2 = 1; } }
    if (c === 'rob') { if (G.job) await ask(a.name, 'Widzę, że pan już zajęty.', ['Fakt'], a); else if (!p) await ask(a.name, noc ? 'Robota? O tej porze? To ja wolę nie wiedzieć jaka.' : 'Obcym nie zlecam. Niech pan najpierw komuś w okolicy pomoże.', ['Rozumiem'], a); else { const w = Math.random() < .5; if (await ask(a.name, w ? 'Szwagier mi wisi trzysta złotych. Przemów mu pan do rozsądku, połowa twoja.' : 'Zaniósłby pan lekarstwo do matki? Ja nie zdążę przed zmianą.', ['Zgoda', 'Nie dziś'], a) === 0) w ? debt(null, 150) : errand(null, 45, 3); } }
    if (c === 'rip') { if (Math.random() < .4 + lvl('gadka') * .1) { xp('gadka', 14); a.uf = .3; await ask(a.name, 'Ha! Dobre. Zapiszę sobie i jutro powiem, że moje.', ['Prawa autorskie: piwo'], a); } else { a.st = 'fight'; toast('Nie ma poczucia humoru. Ma za to pięści'); return; } }
    if (c === 'han') { const L = [['pistolet', 420], ['naboje', 48], ['kartka', 38], ['wytrych', 60]], r = await ask(a.name, 'Tylko szybko, płaszcz mi się nie domyka.', [...L.map(([i, q]) => ({ t: { pistolet: 'Stary pistolet', naboje: 'Sześć nabojów', kartka: 'Kartka na towar', wytrych: 'Wytrych' }[i] + `, ${q} zł`, off: s().money < q || i === 'pistolet' && has('pistolet') })), 'Nic'], a); if (r < 4) { cash(-L[r][1]); give(L[r][0], r === 1 ? 6 : 1); if (r === 0) toast('Klawisz V. I módl się, żeby wypalił'); } }
  } catch { } finally { a.pose.talk = 0; if (a.st === 'busy') a.st = st; }
}
export function setupRozmowy() { const st = G.talk; G.talk = a => a.kind === 'ped' && !a.o.dziecko ? rozmowa(a) : st(a); }
