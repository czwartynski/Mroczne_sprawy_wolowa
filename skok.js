// Siedem sposobów na bank. „cicho” (klasyczny) jest w story.js; tu sześć pozostałych. Każdy: warunek, przebieg, ślad na dalszą historię (s.fl.spos).
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast, safe } from './ui.js';
import { dig } from './podkop.js';
import { S } from './audio.js';
import { npc } from './city.js';
import { O, sc } from './story.js';
import { at, postac, spota, fail } from './ulica.js';
import { town } from './zycie.js';
const { G, clamp, lvl, xp, cash, has, give } = C,
  s = () => C.s,
  VX = 1400,
  SEJF = { x: VX + 31.5, z: 2.6 },
  pc = v => Math.round(clamp(v, 0.05, 0.95) * 100) + '%',
  los = v => G.bot || Math.random() < clamp(v, 0.05, 0.95);
/* id: nazwa, godzina, warunek, czego brakuje, opis */
export const SPOS = {
  cicho: ['Nocą po cichu', 0, () => 1, '', 'Klasyka: krata albo drzwi, dozorca, strop i sejf. Układasz szczegóły sam.'],
  przekret: [
    'Kontrola z centrali',
    10,
    () => s().fl.l_garnitur || s().fl.l_kombinezon,
    'garnitur od krawcowej albo kombinezon',
    'W biały dzień, z teczką i miną. Bank sam otworzy sejf, jeśli nie parskniesz śmiechem.'
  ],
  kupiony: [
    'Kupiony dozorca',
    1,
    () => s().money >= 900,
    '900 zł na łapówkę',
    'Dozorca zostawia klucz pod wycieraczką. Cicho i szybko, ale jeden człowiek wie wszystko.'
  ],
  protest: [
    'Pod osłoną protestu',
    15,
    () => s().watki?.protest,
    'protest z panią Danką',
    'Miasto krzyczy na rynku, milicja patrzy na rynek, a na bank nie patrzy nikt.'
  ],
  podkop: [
    'Podkop z sąsiedniej piwnicy',
    3,
    () => has('saperka') || s().money >= 60,
    'saperka albo 60 zł',
    'Trzy noce kopania. Żadnego dozorcy, za to rury, sąsiedzi i dużo czasu na myślenie.'
  ],
  romans: [
    'Klucz Lidii',
    22,
    () => ['zna', 'klucz'].includes(s().fl.lidia),
    'klucz od Lidii, spotkasz ją wieczorem przed kinem',
    'Klucz i szyfr masz od kasjerki. Wchodzisz jak do siebie, tylko serce bije za głośno.'
  ],
  ostro: ['Na ostro, w południe', 12, () => G.maBron(), 'broń palna', 'Drzwi, broń i dwie minuty. Zobaczą cię wszyscy, a całe MO ruszy za tobą.']
};
async function worki(f, T, kto = 'Do przyjazdu MO') {
  const t0 = G.time,
    hole = { x: VX + 34.6, z: 6.2 };
  for (let n = 0; n < 3; n++)
    for (const [a, lb] of [
      [SEJF, 'Weź worek'],
      [hole, 'Podaj worek ekipie']
    ]) {
      let k = 0;
      const rm = spota(f, {
        x: a.x,
        z: a.z,
        r: 1.7,
        pri: 5,
        label: lb,
        fn: () => {
          k = 1;
        }
      });
      f.mk = [a];
      await f.until(() => {
        const l = T - (G.time - t0);
        if (l < 0) fail(f, 'Za długo. Na schodach już słychać buty');
        f.obj = `Worek ${n + 1} z 3. ${kto}: ${l | 0} s`;
        return k;
      });
      rm();
      G.p.carry = lb === 'Weź worek' ? 1 : 0;
      S.step();
    }
}
async function szyfr(f, max = 3) {
  let l = 0;
  const h = `${s().fl.riddle ? 'Rok, w którym siedzimy. Numer domu. Godzina sprzątaczki.' : 'Teofil mówił o trzech liczbach.'}${s().fl.code3 || s().fl.zmiana ? ' Sprzątaczka przychodzi o czwartej.' : ''}`;
  await f.spot('Otwórz sejf', SEJF, 'Zakręć tarczą', 1.8);
  while (!(await safe([62, 6, 4], lvl('wlam'), h))) {
    if (++l >= max) fail(f, 'Tarcza wygrała. Czas nie');
    await ask('Stach', 'Liczby, Wrona. To tylko trzy liczby.', ['Jeszcze raz'], { o: O.stach });
  }
  return l;
}
const srodek = f => C.fade(() => C.tele(VX + 34.5, 7.4));

const JAK = {
  async przekret(f, d) {
    C.dress(s().fl.l_garnitur ? 'garnitur' : 'kombinezon');
    const el = s().look === 'garnitur',
      a = postac(f, { woman: 1, coat: '#3a4456', hat: 'none', hair: '#5a4a3a', age: 0.55 }, at(d, 1, 1), 'Naczelnik Wrzos', { ghost: 1 });
    await f.spot('Wejdź do banku jak do siebie', d, el ? 'Przedstaw się jako rewizor' : 'Przedstaw się jako konserwator', 2.8);
    let pod = 0;
    const g = lvl('gadka') * 0.09 + (el ? 0.14 : 0) + (has('pieczec') ? 0.12 : 0);
    const Q = [
      [
        el ? 'Rewizor? Nikt nas nie uprzedził.' : 'Konserwator sejfu? Sejf działa.',
        [
          ['Gdybym uprzedził, to byłaby wizyta, a nie kontrola', 0.5],
          ['Proszę zadzwonić do Wrocławia. Poczekam, mam czas i notes', 0.4],
          ['Uśmiechnij się i podziwiaj paprotkę', 0.3]
        ]
      ],
      [
        'Poproszę o dokument z pieczęcią.',
        [
          [has('pieczec') ? 'Pokaż pieczęć z ziemniaka' : 'Pokaż bilet do kina, szybko', has('pieczec') ? 0.75 : 0.25],
          ['Zapytaj, kto tu podpisuje listę obecności, bo brakuje dwóch nazwisk', 0.5],
          ['Westchnij jak ktoś, kto widział już wiele zamkniętych banków', 0.42]
        ]
      ],
      [
        'Skarbiec otwieramy tylko komisyjnie.',
        [
          ['Pani, ja i Bóg. Mamy komisję', 0.52],
          ['Zanotuj coś powoli i podkreśl dwa razy', 0.48],
          [s().fl.riddle ? 'Pozdrowienia od Teofila. Mówił, że pani zna się na liczbach' : 'Powiedz, że to dla dobra paprotki', s().fl.riddle ? 0.7 : 0.3]
        ]
      ]
    ];
    for (const [q, A] of Q) {
      const r = await ask(
        a.name,
        q,
        A.map(([t, v]) => ({ t, s: pc(v + g) })),
        a
      );
      if (los(A[r][1] + g)) xp('gadka', 18);
      else {
        pod++;
        toast(pod > 1 ? 'Naczelnik patrzy na telefon' : 'Naczelnik unosi brew. Jedną, na razie');
      }
      if (pod > 1) {
        C.setStars(2);
        fail(f, 'Naczelnik Wrzos zadzwoniła do Wrocławia. We Wrocławiu nikt o tobie nie słyszał');
      }
    }
    await C.comic([
      {
        s: sc(
          W.places.bank,
          [2.4, 1.6, 6],
          [0, 1.5, 2],
          [
            { o: C.LOOKS[s().look], at: [-0.5, 2.6], r: 0.6 },
            { o: a.o, at: [0.8, 2.4], r: -0.7, pose: { talk: 1 } }
          ]
        ),
        say: 'Proszę tędy. Tylko niech pan nie patrzy na bałagan.'
      }
    ]);
    await srodek(f);
    await ask(
      a.name,
      'Dwanaście i pół miliona. Wszystko się zgadza, co do złotówki.',
      [{ t: 'Zabieram do przeliczenia w centrali', s: 'pokwitowanie z orłem' }],
      a
    );
    await worki(f, 150, 'Naczelnik parzy herbatę');
    s().fl.pokw = 1;
    return pod;
  },
  async kupiony(f, d) {
    const a = postac(f, { coat: '#3a3a34', hat: 'kaszkiet', must: 1, age: 0.8 }, at(d, 7, 5), 'Dozorca Maliniak', { ghost: 1 });
    await f.spot('Spotkaj się z dozorcą w cieniu', a, 'Dogadaj się', 2.8);
    const r = await ask(
      a.name,
      'Ja mam emeryturę za cztery lata. Pan ma pomysł na dziś. Spotkajmy się w połowie: dziewięćset.',
      [
        { t: 'Zapłać 900 zł', off: s().money < 900, s: 'milczy, póki go nie zapytają' },
        { t: 'Zapłać 900 i obiecaj procent', off: s().money < 900, s: 'drożej później, milczy na zawsze' },
        { t: 'Targuj się do 500', off: s().money < 500, s: pc(0.35 + lvl('gadka') * 0.1) }
      ],
      a
    );
    if (r === 2 && !los(0.35 + lvl('gadka') * 0.1)) fail(f, 'Dozorca się obraził. „Ja się szanuję, od sześciuset w górę”');
    cash(r === 2 ? -500 : -900, 'emerytura dozorcy');
    s().fl.maliniak = r === 1 ? 1 : 2;
    await f.spot('Klucz jest pod wycieraczką', d, 'Weź klucz i wejdź', 2.6);
    await srodek(f);
    const l = await szyfr(f);
    await worki(f, 140, 'Do obchodu');
    const z = await ask(
      a.name,
      'Tylko musi to jakoś wyglądać. Zwiąże mnie pan? Byle nie za mocno, mam krążenie.',
      ['Zwiąż go fachowo, z poduszką', { t: 'Zostaw go tak, niech się tłumaczy', s: 'szybciej, ale gorzej dla was obu' }],
      a
    );
    return l + z;
  },
  async protest(f, d) {
    s().t = 15 * 60;
    const R = at(W.places.ratusz.door, 5, 8),
      L = [];
    for (let i = 0; i < 9; i++)
      L.push(postac(f, C.look(), at(R, Math.cos(i * 2.4) * (2 + i * 0.5), Math.sin(i * 2.4) * (2 + i * 0.5)), 'Demonstrant', { ghost: 1, pose: { talk: 1 } }));
    L.forEach(
      a =>
        (a.script = q => {
          q.v = 0;
        })
    );
    G.noCops = 1;
    const r = await ask(
      'Pani Danka',
      'Ludzie już są. Co im powiedzieć? Tylko krótko, bo stoją od rana i to nawet nie w kolejce.',
      [
        { t: 'Że w ratuszu jest kawa. Prawdziwa', s: 'dużo czasu, wielki tłum' },
        { t: 'Że chodzi o godność', s: 'spokojnie i krócej' }
      ],
      { o: { woman: 1, coat: '#7a3a2a', hat: 'chusta', scarf: '#c9b46a', fat: 1.2, age: 0.5 } }
    );
    await G.scena([
      {
        od: [R.x + 18, 8, R.z + 10],
        do: [R.x + 9, 3.5, R.z + 9],
        na: [R.x, 1.5, R.z],
        t: 3.6,
        txt: r ? '„Godności! I pół kilo zwyczajnej!”' : '„Kawy! Kawy! Kawy!”'
      },
      {
        od: [d.x + d.nx * 14, 5, d.z + d.nz * 14 + 5],
        do: [d.x + d.nx * 8, 2, d.z + d.nz * 8],
        na: [d.wx ?? d.x, 2.2, d.wz ?? d.z],
        t: 3,
        txt: 'Przed bankiem został tylko kot. Kot nie był na służbie.'
      }
    ]);
    await f.spot('Wejdź do pustego banku', d, 'Wejdź', 2.8);
    await srodek(f);
    const l = await szyfr(f);
    if (G.kibice?.()) toast('Huragan dokłada zwrotkę. Masz więcej czasu');
    await worki(f, (r ? 90 : 125) + (G.kibice?.() ? 35 : 0), 'Do końca protestu');
    town(r ? -2 : 5);
    s().fl.tlum = 1;
    return l + (r ? 0 : 0) + (r ? 0 : 1);
  },
  async podkop(f, d) {
    if (!has('saperka')) {
      cash(-60, 'saperka');
      give('saperka');
    }
    const k = at(d, 16, 9);
    let l = 0;
    const Z = [
      [
        'Lampa',
        'Rura. Gruba. Woda albo gaz.',
        [
          ['Obejdź ją łukiem', 'dłużej, bezpiecznie'],
          ['Przesuń ją lewarem', 'szybciej']
        ]
      ],
      [
        'Sąsiad z góry',
        'Halo! Co wy tam tak dudnicie po nocy?',
        [
          ['Kapustę kisimy. Ubijamy', 'gadka'],
          ['Zacznij chrapać', 'klasyka']
        ]
      ]
    ];
    for (let i = 1; i < 4; i++) {
      await f.spot(`Piwnica sąsiedniej kamienicy. Noc ${i} z 3`, k, 'Kop', 2.6);
      if (!(await dig(lvl('wlam'), i))) {
        l++;
        toast('Zawał! Nic się nikomu nie stało, poza kapeluszem');
        if (l > 1) fail(f, 'Tunel siadł, a razem z nim morale');
      }
      xp('wlam', 12);
      if (i < 3) {
        const [n, q, A] = Z[i - 1],
          r = await ask(
            n,
            q,
            A.map(([t, x]) => ({ t, s: x })),
            { o: i > 1 ? C.look() : O.lampa }
          );
        if (r && !los(0.5)) {
          l++;
          toast(i > 1 ? '„Pan chrapie rytmicznie, panie sąsiedzie”' : 'Przeciek. Od dziś kopiecie w kaloszach');
        }
        await C.fade(() => {
          s().day++;
          s().t = 3 * 60;
        });
      }
    }
    await C.comic([
      {
        s: { p: [VX + 31.5, 3], e: [2.6, 1.2, 4.4], l: [1.5, 0.6, 2.6], a: [{ o: C.LOOKS.plaszcz, x: 2.4, z: 3, r: 3.1 }], L: [0, 0, 0] },
        cap: 'Trzy noce pod ziemią. Wyszliśmy prosto w skarbiec, brudni i punktualni.'
      }
    ]);
    await srodek(f);
    l += await szyfr(f);
    await worki(f, 170, 'Do świtu');
    return l;
  },
  async romans(f, d) {
    const zna = s().fl.lidia !== 'klucz',
      a = zna ? postac(f, { woman: 1, coat: '#2f4a5c', hat: 'none', hair: '#8a4a22', scarf: '#e8dcc0', age: 0.15 }, at(d, 2, 3), 'Lidia', { ghost: 1 }) : null;
    if (zna) {
      await f.spot('Lidia czeka przy bocznym wejściu', a, 'Weź ją pod rękę', 2.8);
      await ask(a.name, 'Jeśli ktoś spyta, zgubiłam rękawiczkę. Jeśli spyta drugi raz, zgubiłam drugą.', ['Chodźmy po rękawiczki'], a);
    }
    await f.spot('Otwórz drzwi banku kluczem', d, 'Przekręć klucz', 2.8);
    if (!zna) {
      const r = await ask(
        'Dozorca',
        'Kto tam? Bank śpi!',
        [
          { t: 'Naśladuj głos dyrektora', s: pc(0.45 + lvl('gadka') * 0.1) },
          { t: 'Zamrucz jak kot', s: pc(0.4 + lvl('skr') * 0.12) }
        ],
        { o: { coat: '#3a3a34', hat: 'kaszkiet', must: 1, age: 0.8 } }
      );
      if (!los(r ? 0.4 + lvl('skr') * 0.12 : 0.45 + lvl('gadka') * 0.1)) {
        C.setStars(2);
        fail(f, 'Dozorca zna głos dyrektora. I kota też');
      }
    }
    await srodek(f);
    await f.spot('Otwórz sejf szyfrem z kalendarza', SEJF, 'Klucz, a potem liczby', 1.8);
    S.thud();
    await C.comic([
      {
        s: {
          p: [VX + 31.5, 3],
          e: [1.8, 1.6, 3.4],
          l: [0, 1.3, -0.6],
          a: zna
            ? [
                { o: C.LOOKS.plaszcz, x: -0.6, z: 0, r: 2.6 },
                { o: a.o, x: 0.6, z: 0.1, r: -2.4 }
              ]
            : [{ o: C.LOOKS.plaszcz, x: 0, z: 0, r: 3.1 }],
          L: [0, 0, 0]
        },
        cap: zna
          ? 'Dwanaście i pół miliona. Ona patrzyła na mnie. To było dużo gorsze niż alarm.'
          : 'Sejf otworzył się od jednego kłamstwa. Reszta poszła już sama.'
      }
    ]);
    await worki(f, zna ? 165 : 130, 'Do powrotu dyrektora z ryb');
    if (zna) await ask('Lidia', 'Zamknęłam sejf na klucz. Z przyzwyczajenia. Teraz będą się głowić.', ['Kocham twoje przyzwyczajenia'], a);
    return zna ? 0 : 1;
  },
  async ostro(f, d) {
    await f.spot('Naciągnij szalik i wejdź', d, 'To jest napad', 2.8);
    await C.comic([
      {
        s: sc(
          W.places.bank,
          [-2.2, 1.5, 6.5],
          [0, 1.5, 3],
          [
            { o: { ...C.LOOKS.plaszcz, scarf: '#111' }, at: [-0.5, 4], r: 3.1 },
            { o: { ...O.lewar, scarf: '#111' }, at: [0.8, 4.3], r: 3 }
          ],
          [],
          { L: [0, 0, 0] }
        ),
        say: 'Dzień dobry. Proszę usiąść i pomyśleć o wakacjach.'
      }
    ]);
    let l = 2;
    const r = await ask(
      'Kasjerka',
      'Panie, ja mam okienko nieczynne! Napad proszę zgłosić w okienku drugim!',
      [
        { t: 'Poproś grzecznie, z bronią przy boku', s: pc(0.45 + lvl('gadka') * 0.1) },
        { t: 'Strzel w sufit', s: 'szybko i głośno, może się zaciąć' },
        { t: 'Stań w kolejce do okienka drugiego', s: 'dziwnie skuteczne' }
      ],
      { o: { woman: 1, coat: '#c9c0a8', hat: 'none', hair: '#7a3a1a', age: 0.45 } }
    );
    let T = 95;
    if (r === 0) los(0.45 + lvl('gadka') * 0.1) ? (T = 115) : toast('Ktoś wcisnął guzik pod ladą');
    if (r === 1) {
      give('naboje', -1);
      if (Math.random() < 0.25 && !G.bot) {
        S.tick();
        T = 80;
        toast('Klik. Zacięcie. Nikt nie wie, czy się śmiać, czy leżeć');
      } else {
        S.crash(1);
        G.shake = 0.3;
        T = 110;
        l = 3;
      }
    }
    if (r === 2) {
      T = 105;
      await ask('Pan z kolejki', 'Pan był za mną.', ['Oczywiście, przepraszam'], { o: C.look() });
    }
    await srodek(f);
    await ask('Kasjer Mucha', 'Sejf jest otwarty, bo o dwunastej liczymy. Panowie to mają wyczucie.', ['Mamy'], {
      o: { coat: '#4a4a44', hat: 'none', hair: '#3a3028', long: 0, age: 0.4 }
    });
    await worki(f, T);
    xp('walka', 40);
    s().fl.widzieli = 1;
    return l;
  }
};
export async function skok(f, P) {
  G.zdarz?.('bank');
  const d = W.places.bank.door;
  G.hold = 1;
  s().t = (SPOS[P.spos][1] || 12) * 60;
  f.clean.push(() => {
    G.noCops = 0;
    G.p.carry = 0;
    if (G.p.indoor) C.tele(...W.nearFree(d.x + d.nx * 4, d.z + d.nz * 4));
  });
  if (C.dist(G.p, d) < 45 || G.p.indoor) C.tele(...W.nearFree(d.x + d.nx * 55, d.z + d.nz * 55));
  G.noCops = 1;
  const l = await JAK[P.spos](f, d);
  await C.fade(() => C.tele(...W.nearFree(d.x + d.nx * 3, d.z + d.nz * 3)));
  s().fl.loud = l;
  s().fl.lup = 1;
  C.crewXp(70);
  xp('skr', 40);
  xp('wlam', 40);
}
/* skutki u kapitana Zaręby: dodatkowe pytanie i podejrzenia zależne od sposobu */
export async function slady(k) {
  const sp = s().plan?.spos,
    f = s().fl;
  if (sp === 'przekret')
    return [0.7, 0, 0.3][
      await ask(
        k.name,
        'Mam pokwitowanie z orłem. Orzeł ma oczko, jak ziemniak. Skojarzenia?',
        ['Orzeł jak orzeł', 'Panie kapitanie, mnie nawet do kina nie wpuszczają', 'Może to orzeł przedwojenny'],
        k
      )
    ];
  if (sp === 'kupiony') {
    if (f.maliniak === 1) {
      await ask(k.name, 'Dozorca Maliniak zeznał, że związało go siedmiu Szwedów. Trzyma się tej wersji.', ['Szwedzi. No proszę'], k);
      return -0.2;
    }
    return [0.6, 0.1][
      await ask(k.name, 'Maliniak kupił motorower. Z emerytury, mówi. Wspomniał też o kapeluszu.', ['O moim?!', 'W Wołowie jest dwieście kapeluszy'], k)
    ];
  }
  if (sp === 'romans') {
    if (f.lidia === 'zna') {
      await ask(k.name, 'Kasjerka zeznała, że zgubiła rękawiczki. Obie. Protokół ma cztery strony i jest o rękawiczkach.', ['Zima idzie, panie kapitanie'], k);
      return -0.15;
    }
    return [0.7, 0.15][
      await ask(k.name, 'Kasjerka płacze. Mówi, że ktoś tańczył z nią fokstrota i ukradł jej mydło.', ['Nie umiem tańczyć', 'Mydło to dziś poważna strata'], k)
    ];
  }
  if (sp === 'ostro') {
    const fry = s().wl;
    await ask(
      k.name,
      fry
        ? 'Dziewięciu świadków. Opisali człowieka z zupełnie inną fryzurą niż wasza.'
        : 'Dziewięciu świadków, Wrona. Ośmiu opisało was, dziewiąty nie dowidzi. Też opisał was.',
      [fry ? 'Chodzę do dobrego fryzjera' : 'Mam pospolitą urodę'],
      k
    );
    return fry ? 0 : 0.5;
  }
  if (sp === 'protest')
    return [0.1, 0.7][
      await ask(
        k.name,
        'Wszyscy byli na rynku. Całe miasto. Pytam każdego i każdy widział was w pierwszym rzędzie. Ciekawe.',
        ['Stałem po kawę', 'Mnie tam nie było'],
        k
      )
    ];
  if (sp === 'podkop')
    return [0.6, 0][await ask(k.name, 'Tunel. Wzorowo stemplowany. Kto u nas tak kopie?', ['Fachowiec, od razu widać', 'Krety. Podobno plaga'], k)];
  return 0;
}
