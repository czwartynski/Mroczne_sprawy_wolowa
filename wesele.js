// Wesele w remizie i kot radnego: dwa zadania z kilkoma wyjściami.
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast, rhythm } from './ui.js';
import { S } from './audio.js';
import { PL, job, inH, npc, social } from './city.js';
import { osoba, town } from './zycie.js';
import { spota, kot, fail, szansa } from './ulica.js';
import { RYN } from './wspin.js';
import { enter, leave } from './rooms.js';
import { jestem } from './pokoje.js';
import { bil } from './koniec.js';
const { G, lvl, xp, cash, give, has, pickR, clamp, dist } = C,
  s = () => C.s,
  K = (coat, o = {}) => ({ woman: 1, coat, hat: 'none', ...o }),
  M = (coat, o = {}) => ({ coat, hat: 'none', long: 0, ...o });
const OS = {
  mloda: ['Irena, panna młoda', K('#e4ded0', { hair: '#5a3a1c', scarf: '#f0ece2', age: 0 }), 8.4, 5.4, PI()],
  tesc: ['Teść Kosma', M('#26262a', { must: 1, fat: 1.25, hair: '#6a6258', age: 0.6 }), 3, 4.4, 1.2],
  kapel: ['Kapelmistrz Wit', M('#3a1c1c', { hat: 'fedora', hatC: '#1a1010', scarf: '#c9b88a' }), 13, 1.4, 0.4],
  ciotka: ['Ciotka Bronia', K('#5a3a5a', { hair: '#77736c', fat: 1.2, age: 0.8 }), 11.6, 6.4, -2],
  kuzyn: ['Kuzyn z Brzegu', M('#4a4a3a', { fat: 1.2, hair: '#3a2414' }), 15, 8, -1.4],
  gosc1: ['Gość weselny', M('#33363c', { must: 1 }), 5.4, 7, 0.6],
  gosc2: ['Druhna', K('#8a5a5a', { hair: '#8a6a3a', age: 0 }), 6.4, 7.6, -2.2]
};
function PI() {
  return 0.3;
}
const ROMAN = { coat: '#1c1c20', hat: 'none', hair: '#4a3018', long: 0, age: 0, scarf: '#e4ded0' };
G.weselnicy = () =>
  Object.entries(OS)
    .filter(([k]) => !(G.wes?.pob && k === 'kuzyn'))
    .map(([k, [n, o, x, z, y]]) => [o, x, z, n, { yaw: y, fix: k !== 'kuzyn', pose: k.startsWith('gosc') ? { talk: 1 } : {}, fn: a => G.wes?.gadaj?.(k, a) }]);
async function wesele(a0) {
  if (
    await ask(
      a0.name,
      'Wesele jest, orkiestra jest, wódka jest. Pana młodego nie ma. Wyszedł po powietrze dwie godziny temu. Teść chodzi po sali i liczy naboje.',
      [{ t: 'Znajdę go', s: '200 zł od drużby' }, 'Nie moje wesele'],
      a0
    )
  )
    return;
  await job(async f => {
    const w = (G.wes = { tr: new Set(), pob: 0 }),
      T = new Set(),
      wie = (k, t) => {
        if (T.has(k)) return;
        T.add(k);
        G.wpis('wes_' + k, t, { od: OS[k][0], zad: 'Wesele w remizie' });
      };
    f.clean.push(() => {
      G.wes = null;
      if (jestem('remiza')) leave();
    });
    const D = PL.remiza.door,
      ry = RYN.filter(r => {
        const d = dist(r, D);
        return d > 25 && d < 190 && r.h > 4 && r.h < 10.5 && r.b.dach.t !== 'p' && W.wys(r.x - r.nx * 2, r.z - r.nz * 2) < 90;
      }).sort((a, b) => Math.abs(dist(a, D) - 70) - Math.abs(dist(b, D) - 70))[0],
      gx = ry.x - ry.nx * 2,
      gz = ry.z - ry.nz * 2,
      gy = W.wys(gx, gz);
    let koniec = 0,
      tanczy = 0,
      zl = 0;
    w.gadaj = async (k, a) => {
      if (a.zaj) return;
      a.zaj = 1;
      try {
        if (f.et === 'final') {
          if (['mloda', 'tesc'].includes(k)) koniec = 1;
          else await ask(a.name, 'Jest! Żyje! Orkiestra, tusz!', ['Na zdrowie'], a);
          return;
        }
        if (k === 'mloda') {
          wie('mloda', 'Irena: Roman bał się czegoś od tygodnia i sypiał w butach');
          await ask(a.name, 'Nie uciekł przede mną. Od tygodnia sypiał w butach i patrzył w okno. Proszę go znaleźć przed ojcem.', ['Znajdę'], a);
        } else if (k === 'tesc') {
          const r = await ask(
            a.name,
            'Dwieście osób, dwa prosiaki i jeden tchórz. Kto mi go przyprowadzi za kołnierz, dostanie trzysta.',
            [{ t: 'Trzysta to ładna suma', s: 'zapamięta umowę' }, 'Proszę odłożyć dubeltówkę'],
            a
          );
          w.tesc = !r;
          wie('tesc', 'Teść Kosma płaci 300 zł za przyprowadzenie Romana za kołnierz');
        } else if (k === 'kapel') {
          if (T.has('kapel')) return void (await ask(a.name, 'Mówiłem. Na dachu. Teraz gram, żeby nikt nie usłyszał, jak tupie.', ['Graj pan'], a));
          const r = await ask(
            a.name,
            'Widziałem, którędy wyszedł. Ale muzyk za darmo nie śpiewa.',
            [
              { t: 'Do kapelusza (60 zł)', off: s().money < 60 },
              { t: 'Postaw orkiestrze butelkę', off: !has('wodka') && !has('bimber') },
              { t: 'Zagraj z nimi jeden numer', s: 'rytm' },
              'Później'
            ],
            a
          );
          if (r === 3) return;
          if (r === 0) cash(-60, 'orkiestra');
          if (r === 1) give(has('wodka') ? 'wodka' : 'bimber', -1);
          if (r === 2) {
            const q = await rhythm('Oberek w remizie', 118);
            if (!q.ok) return toast('Bęben zagrał co innego. Spróbuj jeszcze raz albo zapłać');
            xp('gadka', 10);
          }
          wie('kapel', 'Kapelmistrz: pan młody wszedł po rynnie i siedzi na dachu niedaleko remizy');
        } else if (k === 'ciotka') {
          if (tanczy) return void (await ask(a.name, 'Nogi już nie te. Ale co powiedziałam, to powiedziałam.', ['Dziękuję'], a));
          if (
            await ask(
              a.name,
              'Kto ze mną zatańczy, temu powiem, czego się Romek boi. Kto nie zatańczy, ten sobie poczeka.',
              ['Zatańcz z ciotką', 'Mam dwie lewe nogi'],
              a
            )
          )
            return;
          const q = await rhythm('Walc z ciotką Bronią', 92);
          if (!q.ok) return toast('Nadepnąłeś jej na stopę. Obraziła się na jeden kawałek');
          tanczy = 1;
          town(1);
          wie('ciotka', 'Ciotka Bronia: Roman jest winien Zamkowym 150 zł, a oni przyszli na wesele bez zaproszenia');
          await ask(
            a.name,
            'Dług ma u tych z zamku. Sto pięćdziesiąt złotych. Śmieszna suma, a chłopak siwieje. I lubi wysokie miejsca, od dziecka.',
            ['Pani prowadzi, ja słucham'],
            a
          );
        } else if (k === 'kuzyn') {
          const r = await ask(
            a.name,
            'Ty! Pytasz o Romka? Każdy, kto pyta o Romka, dostaje ode mnie w pysk. Taka tradycja.',
            [{ t: 'To dawaj', s: 'bójka' }, { t: 'Napij się ze mną', off: !has('wodka') && !has('piwo') }, 'Odejdź'],
            a
          );
          if (r === 0) {
            w.pob = 1;
            a.kind = 'gang';
            a.safe = 0;
            a.friend = 0;
            a.hp = 55;
            a.keep = 1;
            a.script = null;
            a.st = 'fight';
            const ob = f.obj,
              mk = f.mk;
            f.goal('Bójka! Uspokój kuzyna z Brzegu', a);
            await f.until(() => a.down || !jestem('remiza'));
            f.goal(ob, mk);
            if (a.down) {
              xp('walka', 20);
              town(-1);
              toast('Kuzyn leży. Sala bije brawo, bo myśli, że to z programu');
              wie('kuzyn', 'Kuzyn z Brzegu, już na podłodze: „Na dachu siedzi. Sam go podsadziłem”');
            }
          }
          if (r === 1) {
            give(has('piwo') ? 'piwo' : 'wodka', -1);
            wie('kuzyn', 'Kuzyn z Brzegu przyznał przy kieliszku: sam podsadził Romana na rynnę');
            await ask(a.name, 'Swój chłop. Na dachu siedzi. Sam go podsadziłem.', ['Zdrowie'], a);
          }
        } else
          await ask(
            a.name,
            pickR([
              'Podobno uciekł z orkiestrą. Ale orkiestra jest.',
              'Ja przyszłam od strony pana młodego. Teraz siedzę po stronie bufetu.',
              'Dobre wesele. Tylko cicho jakoś przy głównym stole.'
            ]),
            ['Dziękuję'],
            a
          );
      } catch (e) {
        if (e === 'fail') throw e;
      } finally {
        a.zaj = 0;
      }
    };
    f.goal('Wejdź do remizy i popytaj gości', D);
    await f.until(() => jestem('remiza'));
    await f.until(() => {
      f.mk = [];
      f.obj = `Dowiedz się, gdzie jest Roman (${T.size} z 5 tropów). Kapelmistrz i kuzyn coś widzieli`;
      return T.has('kapel') || T.has('kuzyn');
    });
    toast('Roman siedzi na dachu. Wyjdź i rozejrzyj się', 5000);
    const r0 = npc(ROMAN, ry.x + ry.nx * 2, ry.z + ry.nz * 2, 'Roman, pan młody', { ghost: 1, pose: { crouch: 1 } });
    r0.x = gx;
    r0.z = gz;
    r0.y = gy;
    r0.script = a => {
      a.v = 0;
      if (dist(a, G.p) < 14) a.yaw = Math.atan2(G.p.x - a.x, G.p.z - a.z);
    };
    f.clean.push(() => r0.kill());
    let gad = 0;
    const na = {
      x: gx,
      z: gz,
      y: gy,
      r: 3,
      label: 'Usiądź obok Romana',
      fn: () => {
        gad = 1;
      }
    };
    (G.naDachu ||= []).push(na);
    f.clean.push(() => {
      G.naDachu.splice(G.naDachu.indexOf(na), 1);
    });
    spota(f, {
      x: ry.x + ry.nx * 3,
      z: ry.z + ry.nz * 3,
      r: 3.2,
      pri: 3,
      label: 'Zawołaj w górę',
      when: () => !(G.p.y > 0.5),
      fn: async () => {
        const [ok, pc] = szansa(0.25 + lvl('gadka') * 0.1 + (T.has('ciotka') ? 0.15 : 0));
        if (
          await ask('Roman, z dachu', 'Nie zejdę! Tu jest ładnie i nikt nie strzela!', [{ t: 'Zejdź, pogadamy jak ludzie', s: pc }, 'Wejdę do ciebie rynną'], {
            o: ROMAN
          }).catch(() => 1)
        )
          return;
        if (ok) gad = 2;
        else {
          xp('gadka', 5);
          toast('Dachówka spada obok twojego buta');
        }
      }
    });
    f.goal('Znajdź Romana na dachu. Rynna (E) prowadzi na górę', { x: ry.x + ry.nx, z: ry.z + ry.nz });
    await f.until(() => gad);
    if (gad === 1) xp('skr', 15);
    const r = await ask(
      'Roman',
      'Jestem winien Zamkowym sto pięćdziesiąt. Powiedzieli, że odbiorą przy torcie. Przy Irenie. Co ja mam zrobić?',
      [
        { t: 'Spłacę cię. Prezent ślubny (150 zł)', off: s().money < 150 },
        { t: 'Zejdź i powiedz jej prawdę. Reszta się ułoży', s: Math.round(100 * clamp(0.4 + lvl('gadka') * 0.1 + (T.has('mloda') ? 0.2 : 0), 0, 0.95)) + '%' },
        { t: 'Zawiozę cię na dworzec. Znikaj', s: 'panna młoda zostanie sama' },
        { t: 'Zawołaj teścia', s: '300 zł, a chłopaka szkoda' }
      ],
      { o: ROMAN, name: 'Roman' }
    );
    const zejdz = async () => {
      await C.fade(() => {
        C.tele(ry.x + ry.nx * 1.6, ry.z + ry.nz * 1.6);
        r0.y = 0;
        r0.m.position.y = 0;
        r0.pose.crouch = 0;
        const [x, z] = W.nearFree(ry.x + ry.nx * 2.6, ry.z + ry.nz * 2.6);
        r0.x = x;
        r0.z = z;
      });
    };
    let jak = ['slub', 'slub', 'ucieczka', 'zdrada'][r];
    if (r === 0) cash(-150, 'dług Romana');
    if (r === 1 && Math.random() > clamp(0.4 + lvl('gadka') * 0.1 + (T.has('mloda') ? 0.2 : 0), 0, 0.95)) {
      toast('„Prawdę? Pan mnie nie zna”. Roman ucieka po dachach');
      jak = 'ucieczka2';
    }
    if (jak === 'slub') {
      await zejdz();
      r0.script = null;
      f.prowadz(r0, 'Romana');
      f.et = 'final';
      f.goal('Zaprowadź Romana do remizy', D);
      await f.until(() => jestem('remiza'));
      f.esk = null;
      r0.leader = null;
      r0.kill();
      f.obj = 'Porozmawiaj z Ireną albo z teściem';
      await f.until(() => koniec);
      await ask(
        'Irena',
        r ? 'Sto pięćdziesiąt złotych? I o to siedziałeś na dachu? Roman, my mamy dwa prosiaki.' : 'Nie pytam, gdzie był. Pytam, czy zostaje.',
        ['Zostaje'],
        { o: OS.mloda[1], name: 'Irena' }
      );
      await C.comic([
        {
          s: {
            p: [D.x, D.z],
            e: [D.nx * 7 + 2, 1.6, D.nz * 7 + 1],
            l: [D.nx * 2, 1.4, D.nz * 2],
            t: 23,
            a: [
              { o: OS.mloda[1], x: D.nx * 2.4 - 0.5, z: D.nz * 2.4, r: 0.6, pose: { talk: 1 } },
              { o: ROMAN, x: D.nx * 2.4 + 0.5, z: D.nz * 2.4, r: -0.6 }
            ]
          },
          cap: 'Tańczyli do rana. Zamkowi wypili swoje i wyszli przed tortem. Dług to dług, ale wesele to wesele.'
        }
      ]);
      cash(200, 'od drużby');
      town(6);
      bil('wesele', 2, 'Irena i Roman mają ślubne zdjęcie. Na zdjęciu widać cię z tyłu, rozmazanego');
      for (const k of ['gil', 'zajac']) G.sas?.pamietaj(k, 'slub');
      G.zdarz?.('wesele');
      S.good();
    }
    if (jak === 'ucieczka') {
      await zejdz();
      r0.script = null;
      f.prowadz(r0, 'Romana');
      r0.ghost = 1;
      const st = W.places.dworzec.door;
      await f.go('Odprowadź Romana na dworzec', st, 9);
      f.esk = null;
      r0.leader = null;
      await ask('Roman', 'Niech pan jej powie, że… Albo niech pan nic nie mówi.', ['Powodzenia'], { o: ROMAN, name: 'Roman' });
      cash(80, 'obrączka w zastaw');
      town(-2);
      bil('wesele', -1, 'Roman wysłał z Głogowa jedną kartkę. Bez adresu zwrotnego');
      G.zdarz?.('wesele2');
    }
    if (jak === 'ucieczka2') {
      r0.kill();
      await f.spot('Wróć do drużby z pustymi rękami', D, 'Powiedz, jak było', 4);
      town(-1);
      bil('wesele', -1, 'Wesele w remizie skończyło się bez pana młodego');
      G.zdarz?.('wesele2');
    }
    if (jak === 'zdrada') {
      await zejdz();
      r0.script = a => {
        a.v = 0;
      };
      await f.spot('Odbierz pieniądze od teścia', D, 'Powiedz, gdzie siedzi', 4);
      await ask('Teść Kosma', 'Mówiłem trzysta, jest trzysta. A pan niech już idzie. Takich się nie zaprasza na poprawiny.', ['Pieniądze nie śmierdzą'], {
        o: OS.tesc[1],
        name: 'Teść Kosma'
      });
      cash(300, 'od teścia');
      town(-6);
      bil('wesele', -2, 'Roman ożenił się pod lufą. Wie, kto go sprzedał');
      for (const k of ['gil', 'wilk']) G.sas?.pamietaj(k, 'zdrada');
      G.zdarz?.('wesele');
    }
    s().fl.wesele = jak;
  });
}
/* kot przewodniczącego Kurka siedzi na dachu przy ratuszu */
async function kotRadnego(a0) {
  if (
    await ask(
      a0.name,
      'Przewodniczący Kurek od trzech dni niczego nie podpisał. Protokół mu uciekł. Protokół to kot. Rudy, obrażony na świat.',
      [{ t: 'Poszukam. Kto kota znajdzie, ten ma przewodniczącego', s: 'głos w radzie' }, 'Koty wracają same'],
      a0
    )
  )
    return;
  await job(async f => {
    const R = W.places.ratusz.door,
      L = RYN.filter(r => {
        const d = dist(r, R);
        return d > 22 && d < 190 && r.h < 11 && r.b.dach.t !== 'p' && W.wys(r.x - r.nx * 2.4, r.z - r.nz * 2.4) < 90;
      }).sort((a, b) => dist(a, R) - dist(b, R)),
      P = [L[3] || L[0], L[9] || L[1]].map(r => ({ r, x: r.x - r.nx * 2.4, z: r.z - r.nz * 2.4 }));
    let i = 0,
      mam = 0,
      mt = 0;
    const k = kot(f, P[0], '#a8602a', '#d8c8a8'),
      ust = () => {
        k.x = P[i].x;
        k.z = P[i].z;
        k.sync();
        k.m.position.y = W.wys(k.x, k.z);
      };
    ust();
    const cel = {
      get x() {
        return k.x;
      },
      get z() {
        return k.z;
      },
      get y() {
        return k.m.position.y;
      },
      r: 2.4,
      get label() {
        return has('kielbasa') ? 'Podaj kiełbasę i weź kota' : 'Weź kota na ręce';
      },
      when: () => !mam,
      fn: () => {
        mam = 1;
      }
    };
    (G.naDachu ||= []).push(cel);
    f.clean.push(() => G.naDachu.splice(G.naDachu.indexOf(cel), 1));
    toast('Kot ucieka przed hałasem. Podejdź w kucki albo miej przy sobie kiełbasę', 6000);
    await f.until(() => {
      const p = G.p,
        d = dist(p, k),
        r = P[i].r;
      f.mk = [{ x: r.x + r.nx, z: r.z + r.nz }];
      f.obj = p.y > 2 && d < 20 ? 'Podejdź do Protokoła po cichu' : 'Protokół miauczy na dachu. Wespnij się rynną (E)';
      if ((mt -= 0.05) < 0) {
        mt = 6;
        S.miau?.(clamp(1 - d / 60, 0, 1));
      }
      if (!mam && p.y > 2 && d < 5 && !p.cr && p.v > 2 && !has('kielbasa') && i < 1) {
        i = 1;
        ust();
        S.miau?.(0.8);
        toast('Prychnął i skoczył na inny dach');
      }
      return mam;
    });
    if (has('kielbasa')) give('kielbasa', -1);
    C.scene.remove(k.m);
    xp('skr', 20);
    S.good();
    toast('Protokół siedzi pod płaszczem i mruczy jak traktor');
    f.goal('Zanieś kota do ratusza', R);
    await f.until(() => dist(G.p, R) < 3 && !(G.p.y > 1));
    const W_ = { o: { coat: '#2e2c2a', hat: 'none', long: 0, fat: 1.15, must: 1, hair: '#55504a' }, name: 'Przewodniczący Kurek' },
      gil = G.sas?.SAS.find(p => p.id === 'gil');
    const r = await ask(
      W_.name,
      'Protokół! Chudy jakiś. Obywatelu… co ja panu jestem winien?',
      [
        { t: 'Nic. Kot to kot', s: 'dobre imię w mieście, a głos i tak sam przyjdzie' },
        { t: 'Głos w radzie i 200 zł', s: 'zapłaci, ale zapamięta' },
        { t: 'Kot woli wdowę Gil, u której jadł przez pół roku', s: 'stracisz głos, zyskasz przyjaciółkę', off: !gil }
      ],
      W_
    );
    if (r === 0) {
      s().council.kurek = 1;
      town(4);
      bil('kot', 2, 'Kot Protokół wrócił do ratusza, a z nim podpisy');
      await ask(W_.name, 'Za nic? W tym mieście nikt nic nie robi za nic. Ma pan mój głos.', ['Proszę go lepiej karmić'], W_);
    }
    if (r === 1) {
      s().council.kurek = 1;
      cash(200, 'znaleźne');
      bil('kot', -1, 'Przewodniczący Kurek zapłacił okup za własnego kota');
      await ask(W_.name, 'Kwit na głos. Kwit na dwieście. Pan by i ze świętym się targował.', ['Do zobaczenia na sesji'], W_);
    }
    if (r === 2) {
      G.sas.pamietaj('gil', 'pomoc');
      bil('kot', 1, 'Kot Protokół mieszka u wdowy Gil i już nie ucieka');
      await ask(W_.name, 'U wdowy? Pół roku? A ja myślałem, że on jest na diecie.', ['Każdy myśli'], W_);
    }
    s().fl.kotk = r + 1;
    G.zdarz?.('kot');
  });
}
export function setupWesele() {
  const D = PL.remiza.door;
  osoba(
    'Drużba Marian',
    M('#26282e', { hat: 'fedora', hatC: '#1c1c20', scarf: '#e4ded0' }),
    { x: D.x + D.nx * 2.5 + D.nz * 2.5, z: D.z + D.nz * 2.5 - D.nx * 2.5 },
    { icon: '!', ic: '#e9b44c', when: () => s().m >= 1 && !s().fl.wesele && inH(14, 24) && !G.hold, fn: wesele }
  );
  const R = W.places.ratusz.door;
  osoba(
    'Sekretarka Wanda',
    K('#3c4a48', { hair: '#6a3a1a', scarf: '#c9c0a4' }),
    { x: R.x + R.nx * 3 - R.nz * 4, z: R.z + R.nz * 3 + R.nx * 4 },
    { icon: '!', ic: '#e9b44c', when: () => s().m >= 1 && !s().fl.kotk && !s().council.kurek && inH(7, 18) && !G.hold, fn: kotRadnego }
  );
  G.wesele_ = wesele;
  G.kotRadnego = kotRadnego;
}
