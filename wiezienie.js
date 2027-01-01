// Odsiadka: kilka dni w celi. Czterech ludzi, każdy może pomóc albo zaszkodzić w dalszej historii (s.znaj[id] = 1 | -1).
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast } from './ui.js';
import { npc, job } from './city.js';
import { enter, roomPos } from './rooms.js';
import { FAKTY, odkryj } from './kronika.js';
import { takt, poker, kable, szew } from './gry.js';
import { sprawy, setupCela } from './cela.js';
import { town, Z } from './zycie.js';
const { G, pickR, clamp, dist, lvl, xp, cash, has, give } = C,
  s = () => C.s,
  zn = () => (s().znaj ||= {}),
  SZ = o => ({ coat: '#6a675c', pants: '#6a675c', hat: 'none', long: 0, notie: 1, ...o }),
  los = v => Math.random() < clamp(v, 0.05, 0.95),
  pc = v => Math.round(clamp(v, 0.05, 0.95) * 100) + '%';
/* id: nazwa, wygląd, sprawa(a) => 1 | -1 | 0, efekt(1) */
const LUDZ = {
  rysiek: [
    'Rysiek Kartofel',
    SZ({ hair: '#8a6a3a', fat: 1.25 }),
    async a => {
      const r = await ask(
        a.name,
        'Rządzę kuchnią. Kto ma kuchnię, ma więzienie. Ziemniaki trzeba obrać, trzysta sztuk, a mnie nadgarstek boli od pieczątek.',
        [
          { t: 'Obierz za niego', s: 'praca ręczna' },
          { t: 'Zagraj z nim o obieranie', s: pc(0.45 + lvl('gadka') * 0.08) },
          { t: 'Powiedz klawiszowi o pieczątkach', s: 'dodatkowa zupa' },
          'Nie teraz'
        ],
        a
      );
      if (r === 3) return 0;
      if (r === 2) {
        Z().glod = 100;
        return -1;
      }
      if (r === 1) return los(0.45 + lvl('gadka') * 0.08) ? 1 : 0;
      return (await takt('Trzysta ziemniaków', 'Tnij, gdy obierka jest w jasnym polu.', 9, 0.14, 1.7, ['ziemniaki'])).ok ? 1 : 0;
    },
    () => {
      s().fl.p_klawisze = 1;
      give('pieczec');
      return 'Klawisze jedzą u mnie. Od dziś dla ciebie są tańsi o połowę. I masz tu orła, wycięty z ziemniaka, jak żywy.';
    }
  ],
  profesor: [
    'Profesor',
    SZ({ hair: '#c9c4b8', age: 0.95, must: 1, fat: 0.9 }),
    async a => {
      const r = await ask(
        a.name,
        'Siedzę za wykład. Czterdzieści pięć minut, z czego czterdzieści było na temat. Szuka pan wiedzy czy ciszy?',
        [
          { t: 'Posłuchaj o tych murach' },
          { t: 'Poproś o lekcję zamków', s: 'mechanika precyzyjna' },
          { t: 'Wyśmiej go przy wszystkich', s: 'szacunek w celi' },
          'Nie teraz'
        ],
        a
      );
      if (r === 3) return 0;
      if (r === 2) {
        xp('walka', 15);
        return -1;
      }
      if (r === 0) {
        await ask(a.name, FAKTY.wiezienie[1] + ' Niech pan to kiedyś komuś opowie, kiedy już będzie wolno głośno.', ['Opowiem'], a);
        odkryj('wiezienie');
      }
      return 1;
    },
    () => {
      xp('wlam', 70);
      s().fl.riddle = 1;
      return 'Każdy zamek to zdanie. Trzeba tylko wiedzieć, gdzie postawić kropkę. Skarbnik Teofil lubi daty, proszę o tym pamiętać.';
    }
  ],
  iskra: [
    'Młody Iskra',
    SZ({ hair: '#6a2a14', fat: 0.88, age: 0 }),
    async a => {
      const r = await ask(
        a.name,
        'Odpalam wszystko, co ma dwa kable. Radiowóz też odpaliłem. Tyle że z załogą. Spróbuj się z radiowęzłem, jak dasz radę, to pogadamy.',
        [{ t: 'Spróbuj', s: 'kable' }, { t: 'Oddaj mu swoją porcję chleba', s: 'głodny, ale kolega' }, { t: 'Donieś, kto grzebał w radiowęźle' }, 'Nie teraz'],
        a
      );
      if (r === 3) return 0;
      if (r === 2) return -1;
      if (r === 1) {
        Z().glod = Math.max(5, Z().glod - 25);
        return 1;
      }
      return (await kable(lvl('wlam'), 12)) ? 1 : 0;
    },
    () => {
      xp('jazda', 30);
      xp('wlam', 25);
      return 'Czerwony do żółtego, potem modlitwa. Od dziś auta będą cię słuchać dłużej. A Jadzia z dziupli to moja ciotka.';
    }
  ],
  hipolit: [
    'Dziadek Hipolit',
    SZ({ hair: '#d8d4ca', age: 1, must: 1 }),
    async a => {
      const r = await ask(
        a.name,
        'Pilnowałem kiedyś strażników. To znaczy, siedziałem naprzeciwko. Wiem, o której który ziewa. Ale stary człowiek marznie.',
        [{ t: 'Oddaj mu swój koc', s: 'gorszy sen' }, { t: 'Zagraj z nim w karty o tę wiedzę' }, { t: 'Zabierz mu papierosy', s: 'dwie paczki' }, 'Nie teraz'],
        a
      );
      if (r === 3) return 0;
      if (r === 2) {
        give('papierosy', 2);
        return -1;
      }
      if (r === 0) {
        Z().sen = Math.max(5, Z().sen - 30);
        return 1;
      }
      let w = 0;
      await poker({
        kasa: () => 999,
        plac: n => {
          w += n;
        },
        um: lvl('skr'),
        st: 10,
        ob: ['Dziadek Hipolit', 'Rysiek']
      });
      return w > 0 ? 1 : 0;
    },
    () => {
      s().fl.p_straz = 1;
      s().fl.zmiana = 1;
      return 'Druga w nocy. Zmiana ziewa, stara śpi. Straż z tobą pogada taniej, powiedz, że od Hipolita.';
    }
  ]
};
export async function odsiadka(dni = 3, powod = '') {
  if (G.areszt || G.bot) return;
  G.zdarz?.('areszt');
  G.areszt = 1;
  G.dying = 1;
  C.setStars(0);
  G.p.hp = Math.max(60, G.p.hp);
  let uciekl = 0;
  const A = [];
  const konf = Math.min(400, (s().money * (Z().kies ? 0.1 : 0.3)) | 0);
  try {
    await enter('cela');
    for (const k of ['wytrych', 'pistolet', 'tt', 'obrzyn', 'kastet', 'lom', 'scyzoryk', 'pilnik', 'szydlo'])
      if (has(k)) {
        (s().depo ||= {})[k] = s().inv[k];
        delete s().inv[k];
      }
    if (konf) cash(-konf, 'koszty sądowe');
    const R = roomPos('cela');
    Object.entries(LUDZ).forEach(([k, L], i) => {
      const m = R.m[i],
        a = npc(L[1], m.x, m.z, L[0], { ghost: 1, pose: { sit: m.sit } });
      a.x = m.x;
      a.z = m.z;
      a.yaw = m.yaw;
      a.id = k;
      a.script = () => {
        a.v = 0;
      };
      A.push(a);
    });
    await C.comic([
      {
        s: { p: [R.x, R.z], e: [3.4, 2.1, 1.1], l: [-1.5, 1, 0], a: [{ o: C.LOOKS[s().look], x: 0, z: 0, r: -1.4 }], raw: 0 },
        cap: powod || 'Drzwi mają dwa głosy. Jeden, gdy się otwierają, i ten drugi.'
      }
    ]).catch(() => {});
    await ask(
      'Klawisz Nogaj',
      `Witamy w Wołowie. Dni: ${dni}. Śniadań: ${dni - 1}. Regulamin wisi na ścianie, a kto nie umie czytać, ten też wisi.`,
      ['Rozgościć się'],
      { o: C.KLAW }
    );
    for (let d = 1; d <= dni && !uciekl; d++) {
      let sil = 2;
      while (sil > 0) {
        const O = A.map(a => ({
            t: `${a.name}${zn()[a.id] === 1 ? ' (swój człowiek)' : zn()[a.id] === -1 ? ' (nie patrzy na ciebie)' : ''}`,
            off: !!zn()[a.id],
            a
          })),
          P = [
            { t: 'Pompki na spacerniaku', s: 'walka' },
            { t: 'Praca w szwalni', s: 'lekka ręka i 25 zł' },
            { t: 'Prześpij resztę dnia', s: 'sen' },
            { t: 'Sprawy pod celą', s: 'rura, gryps, krata' }
          ],
          r = await ask('Cela', `Dzień ${d} z ${dni}. Zostało ci sił na ${sil} ${sil > 1 ? 'rzeczy' : 'rzecz'}. Kto wie, kto się jeszcze przyda na wolności.`, [
            ...O,
            ...P
          ]);
        sil--;
        if (r < 4) {
          const a = O[r].a,
            L = LUDZ[a.id],
            w = await L[2](a);
          if (w === 0) toast('Tym razem nic z tego. Jutro też jest dzień, niestety');
          else {
            zn()[a.id] = w;
            if (w === 1) {
              await ask(a.name, L[3](), ['Zapamiętam'], a);
              S(a);
            } else {
              toast(`${a.name} zapamięta. W więzieniu nikt się nie spieszy`, 5000);
              (s().uraz ||= []).push({ o: a.o, n: a.name, d: s().day + 4 });
            }
          }
        } else if (r === 4) {
          xp('walka', 22);
          Z().glod = Math.max(5, Z().glod - 10);
        } else if (r === 5) {
          if (await szew(lvl('skr'))) {
            xp('skr', 14);
            cash(25, 'praca w szwalni');
          } else {
            cash(8, 'praca w szwalni');
            toast('Majster pruje twój szew bez słowa. Płaci za obecność');
          }
        } else if (r === 7) {
          const w = await sprawy();
          if (w === 0) sil++;
          if (w === 'karcer') sil = 0;
          if (w === 'wolny') {
            sil = 0;
            uciekl = 1;
          }
        } else {
          Z().sen = 100;
          sil = 0;
        }
      }
      if (uciekl) break;
      await C.fade(() => {
        s().day++;
        s().t = 7 * 60;
        const z = Z();
        z.sen = Math.min(100, z.sen + 55);
        z.glod = Math.max(45, z.glod - 10);
        z.kac = 0;
      });
    }
    if (!uciekl) await ask('Klawisz Nogaj', 'Koniec pobytu. Tu podpis, tu podpis, sznurówki do odbioru. Wypad.', ['Do niezobaczenia'], { o: C.KLAW });
  } catch (e) {
    if (e !== 'fail') console.error(e);
  } finally {
    A.forEach(a => a.kill());
    await C.fade(() => {
      const [x, z] = W.nearFree(-762, -446, 0.5);
      C.tele(x, z);
      if (s().depo) {
        for (const k in s().depo) if (!['pistolet', 'tt', 'obrzyn', 'kastet'].includes(k)) give(k, s().depo[k]);
        s().depo = null;
      }
      G.p.hp = 100;
    });
    G.areszt = 0;
    G.dying = 0;
    s().fl.siedzial = 1;
    if (uciekl) {
      s().t = 2 * 60;
      s().day++;
      C.setStars(2);
      toast('Na murze zapala się reflektor. Zniknij, zanim policzą łóżka', 5000);
    } else toast('Wolność pachnie mokrym asfaltem i cudzym obiadem', 5000);
    C.save();
  }
}
const S = a => {
  s().town += 1;
  toast(`Nowa znajomość: ${a.name}. Przyda się`, 4500);
};
export function setupWiezienie() {
  G.odsiadka = odsiadka;
  setupCela();
  const d = W.places.komenda.door,
    [x, z] = W.nearFree(d.x - 3, d.z + 3);
  G.spots.push({
    x,
    z,
    r: 2.2,
    label: 'Daj się zamknąć na trzy dni (rozpoznanie)',
    icon: 'M',
    ic: '#7fb0ff',
    name: 'Komenda: dobrowolny areszt',
    when: () => !G.job && !G.hold && s().m > 1 && Object.keys(zn()).length < 4,
    fn: async () => {
      try {
        if (
          (await ask(
            'Dyżurny',
            'Pan się sam zgłasza? Do więzienia? Panie, u nas jest kolejka.',
            [{ t: 'Zjem tę pieczątkę, jeśli mnie nie zamkniecie', s: '3 dni, poznasz ludzi z celi' }, 'Pomyłka, szukałem poczty'],
            { o: C.MO }
          )) === 0
        )
          await odsiadka(3, 'Do więzienia można trafić za coś albo po coś. Ja miałem listę zakupów.');
      } catch {}
    }
  });
}
