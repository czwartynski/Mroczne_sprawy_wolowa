// Po napadzie: gratulacje z wyborem (wolna gra albo dodatkowe misje) i cztery rozdziały „Gorące pieniądze”.
// Czwarty worek: s.fl.wor (kryjówka), podejrzenia: s.fl.pod (0..10), Benek: s.fl.benek, śledztwo: s.fl.sledz.
import * as W from './world.js';
import * as C from './core.js';
import { ask, modal, toast } from './ui.js';
import { dig } from './podkop.js';
import { S } from './audio.js';
import { PL, HALINA, votes } from './city.js';
import { O, sc } from './story.js';
import { at, postac, auto, spota, fail } from './ulica.js';
import { town } from './zycie.js';
import { bil, suma } from './koniec.js';
const { G, dist, clamp, lvl, xp, cash, has, give, guard } = C,
  s = () => C.s,
  HAL = { o: HALINA, name: 'Halina' },
  ZAR = {
    name: 'Kapitan Zaręba',
    get o() {
      return O.kapitan;
    }
  },
  ja = () => C.LOOKS.plaszcz,
  trwa = () => s().fl.dalej === 'misje' && s().m > 15 && s().m < 20;

/* twarze za ladą */
const LADA = {
  Sklepowa: { o: { woman: 1, coat: '#c9c4b6', hat: 'chusta', scarf: '#6a7a8a', age: 0.5, fat: 1.15 } },
  Krawcowa: { o: { woman: 1, coat: '#4a3a4a', hat: 'none', hair: '#5a4a3a', age: 0.5 } },
  Barman: { o: { coat: '#d8cdb4', hat: 'none', hair: '#3a3028', must: 1, long: 0, fat: 1.15, age: 0.4 } },
  Aptekarz: { o: { coat: '#d9d6cc', hat: 'none', hair: '#8a8478', age: 0.7, fat: 0.9 } },
  'Sprzedawca z żelaznego': { o: { coat: '#3c4a58', hat: 'kaszkiet', long: 0, must: 1, age: 0.5 } }
};

/* ---------- gratulacje ---------- */
const akapit = (o, t) => {
  const p = document.createElement('p');
  p.textContent = t;
  o.s.querySelector('.tx').append(p);
};
function gratulacje() {
  return new Promise(res => {
    const x = s(),
      kon = (x.fl.ends || []).at(-1),
      o = modal(
        '<h2>Gratulacje. Gra ukończona</h2><div class="tx"></div><h3>Co dalej?</h3><button class="op ok">Dodatkowe misje: „Gorące pieniądze”<small>  cztery rozdziały o tym, co się dzieje po skoku</small></button><button class="op wol">Wolna gra<small>  miasto jest twoje, misje zaczniesz później u Lampy</small></button>'
      );
    o.esc = 0;
    akapit(o, 'Wysiadłeś z ostatniego pociągu z pustymi kieszeniami. Teraz jest o tobie w gazetach, tylko bez nazwiska.');
    akapit(
      o,
      `${kon ? `Twoje zakończenie: „${kon}”. ` : ''}Dni w mieście: ${Math.max(1, x.day - 18)}. Skończone zlecenia: ${x.stats.jobs}. Miasto mówi o tobie: „${G.portret()}”.`
    );
    for (const [k, v] of [
      ['.ok', 'misje'],
      ['.wol', 'wolna']
    ])
      o.s.querySelector(k).onclick = () => {
        o.close();
        res(v);
      };
  });
}
/* po finale: wybór, a w wolnej grze znacznik u Lampy, który uruchamia misje */
export async function dalej() {
  const fl = s().fl;
  if (!fl.dalej) {
    fl.dalej = await gratulacje();
    C.save();
    if (fl.dalej === 'wolna') toast('Wolna gra. Dodatkowe misje czekają u Lampy.', 6000);
  }
  if (fl.dalej !== 'wolna') return;
  let go = 0;
  const d = PL.lampa.door,
    q = {
      x: d.x,
      z: d.z,
      r: 3,
      label: 'Zacznij dodatkowe misje: „Gorące pieniądze”',
      icon: '!',
      ic: '#e9b44c',
      name: 'Gorące pieniądze',
      pri: 6,
      fn: () => (go = 1)
    };
  G.spots.push(q);
  while (!go) await C.wait(400);
  G.spots.splice(G.spots.indexOf(q), 1);
  fl.dalej = 'misje';
  C.save();
}

/* ---------- podejrzenia ---------- */
const pod = (n, t) => {
  const f = s().fl;
  f.pod = clamp((f.pod || 0) + n, 0, 10);
  toast(`${t ? t + '. ' : ''}Podejrzenia: ${f.pod} z 10`, 5000);
  if (n > 0) S.bad();
};
let cicho = 0;
const place = (n, w) => {
  cicho = 1;
  cash(-n, w);
  cicho = 0;
};
G.wydatek = n => {
  if (!trwa() || cicho || n < 400) return;
  pod(n < 1500 ? 1 : 2, 'Sklepowa zapisała, ile wydałeś');
};
/* powtórka rozdziału zaczyna z tymi samymi podejrzeniami, bez wstępu i bez przeskakiwania dni; zwraca 1 przy powtórce */
const start = () => {
  const f = s().fl;
  if (f.epm?.m === s().m) {
    f.pod = f.epm.p;
    return 1;
  }
  f.epm = { m: s().m, p: f.pod || 0 };
  return 0;
};
const lines = async (a, L) => {
  for (const [w, t] of L) await ask(w ? 'Wrona' : a.name, t, ['Dalej'], w ? null : a);
};
const pora = (dni, h) =>
  C.fade(() => {
    s().day += dni;
    s().t = h * 60;
  });

/* ---------- kryjówki worka ---------- */
const KR = {
  karol: { n: 'Dzwonnica kościoła', do: 'na dzwonnicę', z: 'z dzwonnicy', d: () => W.places.karol.door, s: 'blisko, ksiądz nie pyta, ale widzi' },
  mlyn: { n: 'Stary młyn', do: 'do starego młyna', z: 'ze starego młyna', d: () => W.places.mlyn.door, s: 'daleko, za to nikt tam nie chodzi' },
  skup: { n: 'Nieczynny skup butelek', do: 'do skupu butelek', z: 'ze skupu butelek', d: () => PL.melina.door, s: 'blisko, wśród ludzi' }
};
const worek = (f, on) => {
  G.p.carry = on ? 1 : 0;
  f.clean.push(() => (G.p.carry = 0));
};
/* patrol krąży przy drzwiach; widzi tylko tego, kto niesie worek albo szuka go po ciemku */
function patrol(f, d, ile, kiedy) {
  const L = [];
  for (let i = 0; i < ile; i++) {
    const r = 9 + i * 7,
      w = [0, 1, 2, 3].map(j => W.nearFree(d.x + d.nx * 6 + Math.cos(j * 1.57 + i * 2) * r, d.z + d.nz * 6 + Math.sin(j * 1.57 + i * 2) * r));
    if (i % 2) w.reverse();
    const a = guard(w[0][0], w[0][1], w, { o: C.MO, name: 'Milicjant', range: 15, honest: true });
    L.push(a);
    f.clean.push(() => a.kill());
  }
  G.zone = p => kiedy() && !p.car && dist(p, d) < 34;
  let raz = 0;
  G.onAlarm = () => {
    if (!raz++) pod(1, 'Patrol zauważył człowieka z workiem');
  };
  f.clean.push(() => (G.zone = G.onAlarm = null));
  return () => {
    G.zone = G.onAlarm = null;
    L.forEach(a => a.kill());
  };
}
/* jeden cel na czas */
async function naCzas(f, t, d, label, T, why, r = 3) {
  let k = 0;
  const t0 = G.time,
    rm = spota(f, { x: d.x, z: d.z, r, label, pri: 5, fn: () => (k = 1) });
  f.mk = [d];
  await f.until(() => {
    const l = T - (G.time - t0);
    f.obj = `${t} (${Math.max(0, l | 0)} s)`;
    if (l < 0) fail(f, why);
    return k;
  });
  rm();
}
/* kilka miejsc w dowolnej kolejności; bez T bez pośpiechu. Zwraca, ile zostało */
async function obchod(f, tekst, L, T) {
  const t0 = G.time,
    Z = L.map(q => {
      const z = { ...q, ok: 0 };
      z.rm = spota(f, {
        x: q.d.x,
        z: q.d.z,
        r: 3,
        label: q.label,
        pri: 5,
        fn: async () => {
          if (z.w) return;
          z.w = 1;
          z.rm();
          await q.fn().catch(() => pod(1, 'Wyszedłeś w pół zdania'));
          z.ok = 1;
        }
      });
      return z;
    });
  let l = 0;
  await f.until(() => {
    const R = Z.filter(z => !z.ok);
    l = T ? T - (G.time - t0) : 1;
    f.mk = R.map(z => z.d).reverse();
    f.obj = `${tekst}: ${Z.length - R.length} z ${Z.length}${T ? ` (${Math.max(0, l | 0)} s)` : ''}`;
    return !R.length || (l <= 0 && !R.some(z => z.w));
  });
  Z.forEach(z => z.rm());
  return Z.filter(z => !z.ok).length;
}

/* ---------- rozdziały ---------- */
const WSTEP = {
  'Jak w gazetach': 'W gazetach stoi, że to koniec. Kapitan wypuścił mnie po trzech tygodniach. Przynęta działa tylko wtedy, gdy pływa.',
  Popiół: 'Trzy worki poszły z dymem. Myślałem, że razem z nimi poszła reszta kłopotów.',
  'Ostatni pociąg': 'Dojechaliśmy do granicy. Dalej trzeba było paszportu. Wróciliśmy tym samym pociągiem, tylko ciszej.',
  'Dwa bilety': 'Lidia czeka u ciotki. Ja wróciłem na kilka dni. Tak się mówi, kiedy nie wiadomo, na ile.',
  'Dziurawy worek': 'Miasto znalazło koperty i zgubiło pamięć. Myślałem, że nie zostało już nic do rozdania.',
  'Szara eminencja': 'Rada wzięła swoje i umorzyła resztę. Kapitan Zaręba nie jest w radzie.'
};
export const EP = [
  {
    t: 'Cisza',
    async run(f) {
      const pow = start();
      G.hold = 0;
      G.p.car && C.exitCar();
      await pora(pow ? 0 : 20, 20);
      const L = PL.lampa;
      if (!pow)
        await C.comic([
          {
            s: sc(W.places.bank, [8, 1.8, 15], [0, 4, 0], [{ o: ja(), at: [2, 8], r: 2.7, pose: { smoke: 1 } }]),
            cap: WSTEP[(s().fl.ends || []).at(-1)] || WSTEP['Popiół']
          },
          {
            s: sc(
              L,
              [2.6, 1.6, 5.4],
              [0, 1.4, 1.6],
              [
                { o: ja(), at: [-0.6, 2.4], r: 1 },
                { o: O.stach, at: [0.7, 2.2], r: -0.9, pose: { talk: 1 } }
              ]
            ),
            say: 'Musimy pogadać. Nie tutaj.'
          }
        ]);
      await f.spot('Stach czeka u Lampy', L.door, 'Wejdź do Lampy', 2.8);
      const st = { o: O.stach, name: 'Stach' };
      if (!pow)
        await lines(st, [
          [0, 'Liczyłeś worki w skarbcu?'],
          [1, 'Trzy. Trzy poszły dziurą, trzy pojechały do kurnika.'],
          [0, 'Były cztery. Jeden spuściłem osobno. Leży tu, pod podłogą. Myślałem, że zapomnę.'],
          [1, 'I co, zapomniałeś?'],
          [0, 'Od miesiąca nie śpię. Zabierz go, Wrona. Tylko nie mów mi, dokąd.']
        ]);
      const K = Object.keys(KR),
        i = await ask(
          'Wrona',
          'Trzy miliony w worku po ziemniakach. Gdzie nikt nie szuka ziemniaków?',
          K.map(k => ({ t: KR[k].n, s: KR[k].s }))
        ),
        k = KR[(s().fl.wor = K[i])];
      s().t = 23 * 60;
      G.hold = 1;
      worek(f, 1);
      toast('Niesiesz worek. Trzymaj się ciemności, przy kryjówce chodzi patrol. C: skradanie.', 7000);
      const zdejmij = patrol(f, k.d(), 2, () => G.p.carry);
      await f.spot(`Zanieś worek ${k.do}. Patrol nie może cię zobaczyć`, k.d(), 'Ukryj worek', 2.6);
      worek(f, 0);
      zdejmij();
      xp('skr', 40);
      S.thud();
      await lines(null, [[1, 'Teraz najtrudniejsze. Żyć tak, jakby nic się nie stało.']]);
      G.hold = 0;
      await pora(1, 9);
      await obchod(f, 'Pokaż się w mieście jak zwykły człowiek', [
        {
          d: PL.mhd.door,
          label: 'Zrób zwykłe zakupy',
          fn: async () => {
            const r = await ask(
              'Sklepowa',
              'Szynka przyszła. Cała. Dla pana mogę odłożyć pod ladą.',
              [
                { t: 'Chleb i ser, jak zawsze', s: '12 zł' },
                { t: 'Biorę całą', s: '180 zł, do domu wrócisz syty', off: s().money < 180 }
              ],
              LADA.Sklepowa
            );
            place(r ? 180 : 12, r ? 'szynka' : 'chleb i ser');
            if (r) {
              s().zyc && (s().zyc.glod = 100);
              pod(2, 'Kolejka policzyła ci szynkę');
            } else toast('Nikt nie podniósł głowy');
          }
        },
        {
          d: PL.krawiec.door,
          label: 'Zajrzyj do krawcowej',
          fn: async () => {
            const r = await ask(
              'Krawcowa',
              'Angielska wełna, jedyna w powiecie. Leży i czeka na kogoś z pieniędzmi. Pan by w niej wyglądał.',
              [
                { t: 'Tylko łata na łokieć', s: '20 zł' },
                { t: 'Szyjemy', s: '900 zł, dostaniesz garnitur', off: s().money < 900 }
              ],
              LADA.Krawcowa
            );
            place(r ? 900 : 20, r ? 'angielska wełna' : 'łata');
            if (r) {
              s().fl.l_garnitur = 1;
              pod(3, 'Krawcowa ma dwie klientki z komendy');
            } else toast('Łata trzyma. Opinia też');
          }
        },
        {
          d: PL.bar.door,
          label: 'Wejdź na piwo',
          fn: async () => {
            const r = await ask(
              'Barman',
              'Dawno pana nie było. Mówią, że się panu powodzi.',
              [
                { t: 'Jedno małe. I na kreskę', s: 'nic nie wydajesz' },
                { t: 'Kolejka dla wszystkich', s: '150 zł, sala cię pokocha', off: s().money < 150 }
              ],
              LADA.Barman
            );
            if (r) {
              place(150, 'kolejka dla sali');
              town(5);
              pod(2, 'Hojność zapamiętują najdłużej');
            } else toast('Barman zapisał kreskę i przestał się przyglądać');
          }
        }
      ]);
      /* ogon */
      const p = G.p,
        dom = PL.pokoj.door,
        [ox, oz] = W.nearFree(p.x - Math.sin(p.yaw) * 14, p.z - Math.cos(p.yaw) * 14),
        o = postac(f, O.tajniak, { x: ox, z: oz }, 'Człowiek w kapeluszu', { still: 0, ghost: 1 });
      let blisko = 0,
        zgub = 0;
      o.script = (a, dt) => {
        const d = dist(a, p);
        if (zgub || p.indoor) {
          a.v = 0;
          return;
        }
        if (d > 9) a.chase(p, d > 20 ? 4.6 : 3, dt);
        else a.v = 0;
        blisko = d > 34 ? blisko + dt : 0;
      };
      toast('Człowiek w kapeluszu wyszedł z baru zaraz po tobie. Nie biegnij do domu, póki idzie za tobą.', 7000);
      await f.until(() => {
        f.mk = [dom];
        if (!zgub && (blisko > 2 || dist(o, p) > 60)) {
          zgub = 1;
          S.good();
          toast('Zgubił cię. Stoi na rogu i udaje, że wiąże but.');
        }
        f.obj = zgub ? 'Wróć do pokoju u Haliny' : 'Zgub ogon, potem wróć do Haliny. Pobiegnij, skręć, wsiądź do auta';
        if (!zgub && dist(p, dom) < 3 && !p.car) {
          zgub = 2;
          pod(1, 'Przyprowadziłeś go pod same drzwi');
        }
        return zgub && dist(p, dom) < 4 && !p.car;
      });
      await lines(HAL, [
        [0, 'Pytali o ciebie. Grzecznie. To gorzej, niż gdyby krzyczeli.'],
        [1, 'Co powiedziałaś?'],
        [0, 'Że płacisz w terminie. Pierwszy raz im skłamałam.']
      ]);
    }
  },
  {
    t: 'Pęknięcie',
    async run(f) {
      const pow = start();
      G.hold = 0;
      await pora(pow ? 0 : 6, 16);
      const la = { o: O.lampa, name: 'Lampa' },
        be = { o: O.benek, name: 'Benek' };
      if (!pow)
        await C.comic([
          {
            s: sc(
              PL.bar,
              [4, 1.6, 8],
              [0, 1.3, 2.5],
              [
                { o: O.benek, at: [0.4, 3.4], r: 0.5, pose: { talk: 1 } },
                { o: C.look(0), at: [2, 2.6], r: -0.7 }
              ],
              [{ t: 'motor', at: [-1.6, 3.6], r: 1.2 }]
            ),
            cap: 'Benek zawsze mówił, że szczęścia nie da się kupić. Potem zobaczył motocykl.'
          },
          { s: sc(PL.lampa, [2, 1.6, 5], [0, 1.4, 1.6], [{ o: O.lampa, at: [0, 2.2], r: 0.4, pose: { talk: 1 } }]), say: 'Zapłacił gotówką. Nowymi.' }
        ]);
      await f.spot('Lampa ma złe wieści', PL.lampa.door, 'Wejdź do Lampy', 2.8);
      if (!pow)
        await lines(la, [
          [0, 'Benek wyjął z kurnika kilka papierków, zanim zabraliście resztę. Dziś płaci nimi w całym mieście.'],
          [0, 'O osiemnastej sklepy oddają utarg do banku. Bank ma listę numerów.'],
          [1, 'Ile sklepów?'],
          [0, 'Trzy. Potem idź do baru, zanim kupi także bar.']
        ]);
      const sklepy = [
        ['Sklepowa', 'Pięćsetka? A, od pana Benka. Mówił, że wygrał w Toto-Lotka.', PL.mhd.door],
        ['Aptekarz', 'Kupił cały zapas witaminy C i zapłacił jak dyrektor.', PL.apteka.door],
        ['Sprzedawca z żelaznego', 'Klucze, świece, kask. Reszty nie chciał. Reszty zawsze ktoś chce.', PL.zelazny.door]
      ].map(([kto, t, d]) => ({
        d,
        label: 'Odzyskaj banknot',
        fn: async () => {
          const sz = clamp(0.4 + lvl('gadka') * 0.1 + s().town * 0.004, 0.1, 0.92),
            r = await ask(
              kto,
              t,
              [
                { t: 'Zamień mi na drobne, dołożę za fatygę', s: '120 zł, pewne', off: s().money < 120 },
                { t: 'To mój, dałem Benkowi przez pomyłkę', s: `gadka, szansa ${Math.round(sz * 100)}%` },
                { t: 'Zostaw. Ryzyko jest małe', s: 'podejrzenia +2' }
              ],
              LADA[kto]
            );
          if (r === 0) {
            place(120, 'za fatygę');
            toast('Pięćsetka wraca do kieszeni. Potem do pieca');
          } else if (r === 1 && (G.bot || Math.random() < sz)) {
            xp('gadka', 20);
            toast('Uwierzyli. Albo nie chcieli wiedzieć');
          } else pod(2, r === 1 ? 'Nie uwierzyli i odłożyli banknot osobno' : 'Banknot jedzie do banku');
        }
      }));
      const zost = await obchod(f, 'Odzyskaj banknoty Benka przed osiemnastą', sklepy, 230);
      if (zost) pod(zost * 2, 'Utarg pojechał do banku');
      s().t = 19 * 60;
      await f.spot('Znajdź Benka w barze', PL.bar.door, 'Wejdź do baru', 2.8);
      await lines(be, [
        [0, 'Wrona! Siadaj, stawiam. Wszystkim stawiam!'],
        [1, 'Ciszej.'],
        [0, 'Całe życie byłem cicho. Wiesz, jak to jest wozić ludzi i nigdy nie dojechać do siebie?']
      ]);
      const r = await ask('Wrona', 'Benek się śmieje, a ręce mu drżą. Co z nim zrobić?', [
        { t: 'Zawieź go na dworzec. Ma siostrę w Oławie', s: 'pomoc, trzeba zgubić ciekawskich' },
        { t: 'Przemów mu do rozumu ręcznie', s: 'nowi koledzy Benka mają inne zdanie' },
        { t: 'Nie znasz go i nigdy nie znałeś', s: 'zabierz motocykl, zanim zabierze go MO' }
      ]);
      if (r === 0) {
        const b = postac(f, O.benek, at(PL.bar.door, 2, 1), 'Benek', { ghost: 1 }),
          D = W.places.dworzec.door;
        if (!G.p.car) auto(f, 'warszawa', PL.bar.door);
        f.prowadz(b, 'Benka', 1);
        await f.until(() => {
          f.mk = [D];
          f.obj = G.stars ? 'Zgub MO, zanim pokażesz się na dworcu' : 'Zawieź Benka na dworzec';
          return !G.stars && dist(G.p, D) < 12;
        });
        await lines(be, [
          [0, 'Siostra mnie nie lubi.'],
          [1, 'To dobrze. Nie będzie zadawać pytań.'],
          [0, 'Powiedz Halinie, że wygrałem w totka. Niech ktoś w to wierzy.']
        ]);
        s().fl.benek = 'pomoc';
        bil('benek_ep', 2, 'Benek siedzi u siostry w Oławie i nikomu nie opowiada o motocyklu');
        pod(-2, 'Benek wyjechał');
        xp('jazda', 40);
      } else if (r === 1) {
        const Z = [0, 1].map(i => {
          const a = postac(f, i ? O.zbir : O.lewar, at(PL.bar.door, 4 + i * 1.5, 4), 'Kolega Benka', { safe: 0, friend: 0, still: 0 });
          a.kind = 'gang';
          a.hp = 45;
          a.hostile = 1;
          return a;
        });
        G.noCops = 1;
        f.clean.push(() => (G.noCops = 0));
        f.goal('Bójka! Koledzy Benka bronią darmowego piwa', Z);
        await f.until(() => {
          f.mk = Z.filter(a => !a.down);
          return !f.mk.length || dist(G.p, Z[0]) > 85;
        });
        G.noCops = 0;
        await lines(be, [
          [0, 'Już. Już rozumiem.'],
          [1, 'Co rozumiesz?'],
          [0, 'Że byłem cicho i jestem cicho. Tylko nie patrz tak na mnie, Wrona.']
        ]);
        s().fl.benek = 'strach';
        bil('benek_ep', -2, 'Benek wzdryga się, kiedy ktoś odsuwa krzesło');
        pod(-1, 'Benek zamilkł');
        xp('walka', 40);
      } else {
        const x = at(PL.bar.door, 5, 4),
          c = new C.Car('motor', x.x, x.z, 0, { keep: 1, owned: 1, parked: 1 }),
          M = W.places.mlyn.door;
        f.clean.push(() => (c.keep = 0));
        f.goal('Wsiądź na motocykl Benka', c);
        await f.until(() => G.p.car);
        await f.until(() => {
          f.mk = [M];
          f.obj = G.stars ? 'Zgub MO, potem jedź pod stary młyn' : 'Dojedź pod stary młyn i zostaw motocykl w krzakach';
          return !G.stars && dist(G.p, M) < 14;
        });
        await lines(null, [[1, 'Ładna maszyna. Szkoda, że umie mówić. Każdy numer na ramie to jedno zdanie.']]);
        s().fl.benek = 'sam';
        bil('benek_ep', -1, 'Benek został ze swoim szczęściem sam');
        pod(1, 'Benek dalej gada');
        xp('jazda', 30);
      }
    }
  },
  {
    t: 'Wielka obława',
    async run(f) {
      const pow = start();
      const K = KR[s().fl.wor] || KR.mlyn,
        dobrze = suma() >= 3;
      await pora(pow ? 0 : 3, 22);
      G.hold = 1;
      if (!pow)
        await C.comic([
          {
            s: sc(
              W.places.ratusz,
              [10, 2, 17],
              [0, 2.5, 5],
              [
                { o: C.MO, at: [-1, 7], r: 0.6 },
                { o: C.MO, at: [0.4, 7.4], r: 0.3 },
                { o: O.kapitan, at: [2.4, 8], r: -0.8, pose: { talk: 1 } }
              ],
              [{ t: 'nysa', at: [-5, 6], r: 1.2, on: 1 }]
            ),
            cap: 'Przyjechali z całego województwa. Dom po domu, piwnica po piwnicy, garnek po garnku.'
          }
        ]);
      await f.spot('Halina woła cię z bramy', PL.pokoj.door, 'Podejdź do Haliny', 2.8);
      if (dobrze)
        await lines(HAL, [
          [0, 'Dzieciak od sąsiadów przybiegł. Mówi, że będą szukać tam, gdzie chodziłeś nocą. Masz jeszcze chwilę.'],
          [1, 'Czemu mi mówi?'],
          [0, 'Bo mu kiedyś pomogłeś. Ludzie tu mają pamięć, Zenek. Czasem to się przydaje.']
        ]);
      else
        await lines(HAL, [
          [0, 'Już tam idą. Pół ulicy wiedziało od godziny i nikt nie przyszedł ci powiedzieć.'],
          [1, 'Czemu?'],
          [0, 'Sam sobie odpowiedz. Po drodze.']
        ]);
      const G1 = patrol(f, K.d(), dobrze ? 2 : 3, () => 1);
      await naCzas(
        f,
        `Zabierz worek ${K.z}, zanim znajdą go oni`,
        K.d(),
        'Zabierz worek',
        dist(G.p, K.d()) / 2.8 + (dobrze ? 130 : 85),
        'Znaleźli worek przed tobą'
      );
      worek(f, 1);
      const R = Object.keys(KR).filter(k => KR[k] !== K),
        i = await ask(
          'Wrona',
          'Nowe miejsce. Takie, które już przeszukali.',
          R.map(k => ({ t: KR[k].n, s: KR[k].s }))
        ),
        N = KR[R[i]];
      G1();
      const G2 = patrol(f, N.d(), 1, () => G.p.carry);
      await naCzas(f, `Przenieś worek ${N.do}`, N.d(), 'Ukryj worek', dist(G.p, N.d()) / 2.4 + 100, 'Świt. Człowieka z workiem widać z daleka', 2.6);
      s().fl.wor = R[i];
      worek(f, 0);
      G2();
      G.hold = 0;
      xp('skr', 50);
      /* przesłuchanie */
      await pora(1, 9);
      await f.spot('Kapitan Zaręba wzywa na rozmowę', W.places.komenda.door, 'Stawić się', 2.8);
      await lines(ZAR, [[0, 'Znowu wy, Wrona. Polubiłem to krzesło, odkąd na nim siadacie.']]);
      let zle = (s().fl.pod || 0) * 0.14;
      for (const [q, A] of [
        [
          'Sąsiedzi mówią, że wracacie po północy. Skąd?',
          [
            ['Bezsenność. Lekarz kazał chodzić.', 0.1],
            ['A którzy sąsiedzi?', 0.6],
            ['Z pracy, panie kapitanie. Ktoś musi.', 0.2]
          ]
        ],
        [
          'Gdybyście znaleźli worek pieniędzy, co byście zrobili?',
          [
            ['Oddałbym na komendę.', 0.5],
            ['Sprawdził, czy to nie wasz.', 0.1],
            ['Trzy miliony? Zemdlałbym.', 1]
          ]
        ]
      ])
        zle +=
          A[
            await ask(
              ZAR.name,
              q,
              A.map(a => a[0]),
              ZAR
            )
          ][1];
      const b = s().fl.benek;
      await lines(ZAR, [
        [
          0,
          b === 'pomoc'
            ? 'Kierowca Benek wyjechał do rodziny. Siostra zeznała, że jest chory na nieśmiałość.'
            : b === 'strach'
              ? 'Kierowca Benek milczy. Ma siniak i mówi, że to od drzwi. Ja znam te drzwi.'
              : 'Kierowca Benek mówi od wczoraj. Na razie o motocyklu, ale ja mam czas.'
        ]
      ]);
      zle += b === 'pomoc' ? -0.3 : b === 'strach' ? 0.15 : 0.6;
      /* miasto zeznaje: dobre i złe uczynki z całej gry */
      const B = [...(s().bil || [])].filter(q => q.k !== 'benek_ep').sort((a, c) => Math.abs(c.z) - Math.abs(a.z)),
        za = B.filter(q => q.z > 0).slice(0, 3),
        pr = B.filter(q => q.z < 0).slice(0, 3);
      if (za.length) {
        await lines(ZAR, [[0, 'Pytałem o was ludzi. Dziwnie dobrze mówią. Jakby się umówili.']]);
        toast(`Zeznają za tobą: ${za.length}. ${za[0].t}.`, 7000);
      }
      if (pr.length) {
        await lines(ZAR, [[0, 'Są też tacy, którzy sami przyszli i prosili o więcej papieru.']]);
        toast(`Zeznają przeciw tobie: ${pr.length}. ${pr[0].t}.`, 7000);
      }
      zle += (pr.length - za.length) * 0.18 - clamp(suma(), -6, 6) * 0.05 - lvl('gadka') * 0.08;
      if (votes() >= 2) {
        zle -= 0.3;
        await lines(ZAR, [[0, 'Dzwonili w waszej sprawie z ratusza. Dwa razy. Nie lubię, jak mi telefon mówi, co mam myśleć.']]);
      }
      s().fl.sledz = zle > 1 ? 'cien' : 'czysto';
      if (zle > 1.7) {
        await lines(ZAR, [[0, 'Czterdzieści osiem godzin. Potem porozmawiamy jeszcze raz, a wy będziecie bardziej wyspani albo mniej.']]);
        await pora(2, 9);
        pod(1, 'Dwie doby w areszcie. Całe miasto wie');
      } else if (zle > 1) await lines(ZAR, [[0, 'Idźcie. Będę szedł kawałek za wami. Nie oglądajcie się, to niegrzeczne.']]);
      else {
        await lines(ZAR, [[0, 'Idźcie. Nie mam na was nic. Pierwszy raz w życiu mam nic na piśmie.']]);
        pod(-2, 'Zaręba odłożył teczkę');
      }
      xp('gadka', 60);
    }
  },
  {
    t: 'Rozliczenie',
    async run(f) {
      const pow = start();
      G.hold = 0;
      await pora(pow ? 0 : 5, 20);
      const K = KR[s().fl.wor] || KR.mlyn,
        cien = s().fl.sledz === 'cien',
        p0 = s().fl.pod || 0;
      await f.spot('Halina czeka z kolacją', PL.pokoj.door, 'Wejdź do Haliny', 2.8);
      await lines(HAL, [
        [0, 'Zupa stygnie, a ty patrzysz w okno. Ile jeszcze będziemy tak jeść?'],
        [1, 'Dopóki on tam leży, dopóty ja tu nie siedzę naprawdę.'],
        [0, 'To zrób z nim coś. Dzisiaj. Jutro nie będę pytać.']
      ]);
      const r = await ask('Wrona', 'Worek, miasto i ja. Jedno z nas musi zniknąć.', [
        { t: 'Zabierz worek i uciekaj za rogatkę', s: cien ? 'śledzą cię, będzie ostro' : 'na drogach stoją patrole' },
        { t: 'Idź do Zaręby', s: 'oddać worek i coś jeszcze' },
        {
          t: 'Zakop go głęboko i zestarzej się tutaj',
          off: p0 > 5,
          s: p0 > 5 ? `za dużo podejrzeń: ${p0} z 10, można najwyżej 5` : 'spokojna starość z tajemnicą'
        }
      ]);
      if (r === 0) {
        await f.spot(`Zabierz worek ${K.z}`, K.d(), 'Zabierz worek', 3);
        const c = auto(f, 'warszawa', K.d()),
          X = rogatka();
        f.goal('Worek na tylne siedzenie. Wsiadaj!', c);
        await f.until(() => G.p.car);
        C.setStars(cien ? 4 : 2);
        const t0 = G.time,
          T = dist(G.p, X) / 5 + 110;
        await f.until(() => {
          const l = T - (G.time - t0);
          f.mk = [X];
          f.obj = `Dojedź do rogatki, zanim zamkną drogę: ${Math.max(0, l | 0)} s`;
          if (l < 0) fail(f, 'Drogę zamknięto. Kolczatka, latarki i kapitan w płaszczu');
          return dist(G.p, X) < 16;
        });
        C.setStars(0);
        await C.comic([
          {
            s: {
              p: [X.x, X.z],
              e: [-5, 1.7, 7],
              l: [0.5, 1, 0],
              a: [{ o: ja(), x: -2.6, z: 2.4, r: 0.4, pose: { smoke: 1 } }],
              c: [{ t: 'warszawa', x: -1, z: 0, r: 0.6, on: 1 }]
            },
            cap: 'Za rogatką zatrzymałem się raz. Nie po to, żeby popatrzeć na miasto. Po to, żeby ono popatrzyło na mnie.'
          },
          {
            s: sc(W.places.dworzec, [-7, 1.7, 11], [0, 2, 1], [{ o: { ...HALINA }, at: [0, 4], r: 0.2 }]),
            cap: 'Halina dostała kartkę bez podpisu. Był na niej tylko rozkład jazdy.'
          }
        ]);
        cash(30000, 'z worka');
        await koniecE('Za rogatką', 'Wyjechałeś z workiem i bez nazwiska. Banknoty wymieniałeś po jednym, w miastach, w których nigdy nie nocowałeś.');
      } else if (r === 1) {
        await f.spot(`Zabierz worek ${K.z}`, K.d(), 'Zabierz worek', 3);
        worek(f, 1);
        await f.spot('Zanieś worek na komendę', W.places.komenda.door, 'Połóż worek na biurku', 3);
        worek(f, 0);
        await lines(ZAR, [
          [0, 'Czekałem na ten dzwonek do drzwi. Myślałem, że będzie głośniejszy.'],
          [1, 'Jest wszystko. Prawie.'],
          [0, 'Zostaje pytanie, kto to zrobił. Mam maszynę, papier i całą noc.']
        ]);
        const q = await ask(
          ZAR.name,
          'To jak będzie? Jedno nazwisko czy więcej?',
          [
            { t: 'Jedno. Moje', s: 'ekipa śpi spokojnie, ty nie' },
            { t: 'Proszę pisać: Stach, Lewar, Lampa, Benek', s: 'wychodzisz wolny, z nagrodą' }
          ],
          ZAR
        );
        if (q === 0) {
          await C.comic([
            {
              s: sc(
                W.places.karny,
                [6, 1.7, 9],
                [0, 2.4, 1],
                [
                  { o: ja(), at: [0, 4], r: 3.1, v: 1 },
                  { o: C.MO, at: [1.1, 4.3], r: 3.1, v: 1 }
                ]
              ),
              cap: 'Podpisałem jedno nazwisko. Najkrótszy protokół w historii powiatu.'
            },
            {
              s: sc(
                W.places.dworzec,
                [5, 1.6, 8],
                [0, 1.6, 2],
                [
                  { o: { ...ja(), age: 0.6 }, at: [0, 3.2], r: 0.3 },
                  { o: O.stach, at: [1.3, 3.4], r: -0.6, pose: { talk: 1 } }
                ]
              ),
              cap: 'Po dwunastu latach na peronie stali wszyscy. Benek przyjechał ostatni. Rowerem.'
            }
          ]);
          s().money = Math.min(s().money, 200);
          town(15);
          bil('protokol', 2, 'Cztery osoby w tym mieście wiedzą, czyjego nazwiska zabrakło w protokole');
          await koniecE('Protokół', 'Wziąłeś całą winę na siebie. Reszta ekipy do dziś zapala świeczkę, kiedy ktoś mówi: porządny człowiek.');
        } else {
          await C.comic([
            {
              s: sc(W.places.komenda, [5, 1.6, 9], [0, 2, 1], [{ o: ja(), at: [0.5, 4], r: 0.4, pose: { smoke: 1 } }]),
              cap: 'Wyszedłem głównymi drzwiami. Deszcz przestał padać, żeby lepiej mnie było widać.'
            }
          ]);
          cash(15000, 'nagroda za pomoc');
          town(-40);
          bil('protokol', -2, 'W protokole są cztery nazwiska i brakuje jednego. Wszyscy wiedzą, którego');
          await koniecE('Cztery nazwiska', 'Jesteś wolny i masz nagrodę. W barze stolik obok ciebie zawsze jest pusty.');
        }
      } else {
        await f.spot(`Zabierz worek ${K.z}`, K.d(), 'Zabierz worek', 3);
        worek(f, 1);
        await f.spot('Zanieś worek za starą kaplicę', W.places.kaplica.door, 'Zacznij kopać', 3);
        for (let i = 1; i < 3; i++)
          while (!(await dig(1 + lvl('wlam'), i, 'kaplica'))) {
            pod(1, 'Ktoś przystanął na ścieżce');
            if (s().fl.pod > 7) fail(f, 'Pod kaplicą zrobiło się tłoczno');
          }
        worek(f, 0);
        await pora(1, 8);
        await f.spot('Stań w kolejce po chleb jak zwykły człowiek', PL.mhd.door, 'Stań w kolejce', 3);
        const st = { coat: '#4a4640', hat: 'kaszkiet', hatC: '#2e2a24', must: 1, age: 1, long: 0, hair: '#b8b2a6' };
        await C.comic([
          {
            s: sc(
              PL.mhd,
              [3, 1.6, 6],
              [0, 1.4, 1.5],
              [
                { o: ja(), at: [0, 2.4], r: 0.4 },
                { o: { ...HALINA }, at: [1.2, 2.5], r: -0.4, pose: { talk: 1 } }
              ]
            ),
            cap: 'Stałem w kolejce po chleb. Najbogatszy człowiek w kolejce. Najnudniejszy też. O to chodziło.'
          },
          {
            s: sc(
              W.places.kaplica,
              [4, 1.6, 8],
              [0, 1.6, 1.5],
              [
                { o: st, at: [0, 3.4], r: 0.5, pose: { smoke: 1 } },
                { o: { ...HALINA, age: 1, hair: '#c9c4b6' }, at: [1.1, 3.5], r: -0.4 }
              ]
            ),
            cap: 'Rok 1987. Lipa za kaplicą rośnie lepiej niż inne. Ogrodnik mówi, że to ziemia. Ma rację.'
          }
        ]);
        town(10);
        bil('lipa', 1, 'Jest w mieście starszy pan, który co niedzielę podlewa cudzą lipę');
        await koniecE('Worek pod lipą', 'Zestarzałeś się tam, gdzie miałeś tylko przenocować. Worek leży do dziś. Pieniądze dawno wycofano, tajemnicy nie.');
      }
      s().fl.pod = 0;
    }
  }
];
/* wylot drogi za miastem, na wschód: najdalszy węzeł, do którego da się dojechać autem */
function rogatka() {
  const n = W.nodes.filter(q => q.x > 900 && q.x < 1250 && q.e.some(e => e.car && !e.pr)).sort((a, b) => b.x - a.x)[0] || W.nodes[0];
  return { x: n.x, z: n.z };
}
async function koniecE(t, x) {
  const o = modal('<h2></h2><div class="tx"></div><button class="op ok">Kup poranną gazetę</button>');
  o.s.querySelector('h2').textContent = 'Koniec: ' + t;
  akapit(o, x);
  akapit(o, 'To już wszystkie rozdziały. Dziękujemy za grę. Miasto zostaje otwarte: jeździj, handluj, pomagaj ludziom albo im przeszkadzaj.');
  (s().fl.ends ||= []).push(t);
  await new Promise(r => {
    o.onclose = r;
    o.s.querySelector('.ok').onclick = () => o.close();
  });
  if (!G.bot) await G.finalGazeta?.(t);
}
