// Taksówka: spokojny zarobek. Pasażer mówi, czego chce, a spóźnienie czy stłuczka obcina zapłatę, zamiast kończyć zmianę.
import * as W from './world.js';
import * as C from './core.js';
import { ask, toast } from './ui.js';
import { S } from './audio.js';
import { PL, job, inH, roadNear, npc } from './city.js';
import { drzwi } from './ulica.js';
import { serce } from './akcje.js';
import { postoj } from './centrala.js';
const { G, pickR, clamp, dist, lvl, xp, cash, give, rnd } = C,
  s = () => C.s;
/* nazwa, zagajenie, w trakcie, gdy dobrze, gdy źle, odpowiedzi, dobra odpowiedź, rodzaj, wygląd */
const PAS = [
  [
    'Pani z jajkami',
    'Sześćdziesiąt jaj, młody człowieku. Jedno pęknie, a będzie pan jechał sam ze sobą.',
    'Moja siostra też miała taksówkarza. Trzy lata się leczyła. Pan długo jeździ?',
    'Wszystkie całe! W sklepie sprzedają mi gorsze.',
    'Wiozę panu jajecznicę zamiast napiwku. Sam pan ją zrobił.',
    ['Od rana, a jakby od zawsze', 'Dopiero się uczę'],
    0,
    'ostroznie',
    { woman: 1, coat: '#6a5a4a', hat: 'chusta', scarf: '#a03a2a', age: 0.7, fat: 1.15 }
  ],
  [
    'Pan do pociągu',
    'Na dworzec i proszę wcisnąć ten pedał z prawej. Pociąg jest punktualny, tylko ja nigdy.',
    'Zostawiłem żelazko włączone. Albo żonę. Coś zostawiłem.',
    'Zdążyłem! Pierwszy raz od ślubu. A wtedy żałowałem.',
    'Tylny wagon mi pomachał. Ładny był, ale odjechał.',
    ['Żelazko poczeka', 'To zawracamy?'],
    0,
    'szybko',
    { coat: '#3a4048', hat: 'fedora', must: 1 }
  ],
  [
    'Pan po weselu',
    'Do domu. Tylko nie pamiętam którego. Jedźmy, poznam po psie.',
    'Panie kierowco, niech pan stanie. Teraz. Tapicerka będzie panu wdzięczna.',
    'Pan jest anioł. Taki z licznikiem.',
    'Przepraszam za tapicerkę. I za kapelusz, bo to był pana kapelusz.',
    ['Zatrzymuję się'],
    0,
    'postoj',
    { coat: '#26282e', hat: 'none', hair: '#3a2a1a', must: 1, fat: 1.2 }
  ],
  [
    'Zdradzona pani',
    'Za tamtym autem! Siedzi w nim mój mąż i, jak podejrzewam, moja kuzynka.',
    'Nie za blisko, bo pozna mój kapelusz. Sam mi go kupił, z wyrzutów sumienia.',
    'Do teatru! On chodzi sam do teatru! Dwanaście lat się z tym krył, biedak.',
    'Zgubił go pan. Trudno, przeszukam mu kieszenie, jak zwykle.',
    ['Trzymam się z tyłu'],
    0,
    'sledz',
    { woman: 1, coat: '#5a1c2c', hat: 'none', hair: '#1a1210', scarf: '#c9b88a' }
  ],
  [
    'Człowiek z workiem',
    'Proszę jechać i nie pytać, co dzwoni. To cukier. Twardy cukier.',
    'Gdyby ktoś pytał, jestem pana wujkiem. Z której strony, ustalimy.',
    'Uczciwy z pana człowiek. Szkoda, że się takich nie spotyka częściej.',
    'Pan jechał tak, że cukier się obudził.',
    ['Wujku, zapnij płaszcz', 'Wysiadka, jestem porządny'],
    0,
    'worek',
    { coat: '#231d1d', hat: 'kaszkiet', long: 0, fat: 1.1 }
  ],
  [
    'Pan w szarym płaszczu',
    'Niech pan po prostu jedzie. Lubię patrzeć na miasto, kiedy ono nie wie, że patrzę.',
    'Szukam niejakiego Wrony. Podobno chodzi w kapeluszu i ma smutne oczy. Zna pan kogoś takiego?',
    'Dobrze się panu patrzy na drogę. I dobrze pan milczy.',
    'Zapamiętam numer boczny. Mam do tego osobny zeszyt.',
    ['Wszyscy tu mają smutne oczy', 'A kto pyta?'],
    0,
    'szary',
    { coat: '#4a4438', hat: 'fedora', hatC: '#3a352b' }
  ],
  [
    'Dziewczyna z walizką',
    'Dokądkolwiek, byle dalej niż wczoraj. No dobrze, pod ten adres.',
    'Uciekam z domu już czwarty raz. Zawsze wracam na obiad. Czy to jest tchórzostwo?',
    'Pan powinien wozić ludzi w życiu, nie tylko w taksówce.',
    'Nawet uciec się nie da spokojnie.',
    ['To jest dobry obiad', 'To jest tchórzostwo'],
    0,
    'rozmowa',
    { woman: 1, coat: '#8a6a3a', hat: 'none', hair: '#6a3a1a', age: 0 }
  ],
  [
    'Organista Miech',
    'Pod kościół, a jeśli można, w rytmie na trzy czwarte.',
    'Pan słyszy ten silnik? To jest czyste es. No, prawie czyste.',
    'Pięknie, z wyczuciem. Na zakrętach słychać było amen.',
    'Gdybym tak grał, jak pan jeździ, wierni by wyszli.',
    ['Na zakrętach daje w fis', 'To jest panewka'],
    0,
    'ostroznie',
    { coat: '#1a1a1c', hat: 'none', hair: '#8a8478', age: 0.7, fat: 0.9 }
  ]
];
const ok_ = c => c && !c.dead && c.hp > 0;
let kol = [];
export async function taksowka(auto, gdzie) {
  await job(async f => {
    const st0 = inH(22, 5) ? 1.5 : inH(6, 9) || inH(14, 18) ? 1.2 : 1;
    let car = auto?.type === 'taxi' ? auto : G.cars.find(c => c.type === 'taxi' && c.owned && dist(c, gdzie || PL.taxi) < 28 && ok_(c)),
      swoje = !!car;
    if (!car) {
      const [x, y] = roadNear((gdzie || PL.taxi).x, (gdzie || PL.taxi).z);
      car = new C.Car('taxi', x[0], x[1], y, { keep: 1, owned: 1, parked: 1 });
    }
    const k0 = car.keep;
    car.keep = 1;
    f.clean.push(() => {
      car.keep = swoje ? k0 : 0;
      car.pas = null;
    });
    toast(st0 > 1.3 ? 'Nocna taryfa: stawka razy półtora' : st0 > 1 ? 'Godziny szczytu: klienci płacą lepiej' : 'Zwykła zmiana. Wozisz, dopóki chcesz');
    f.goal('Wsiądź do taksówki', car);
    await f.until(() => G.p.car === car);
    const inn = () => {
        if (!ok_(car)) {
          f.why = `Taksówka rozbita. Zostaje to, co zarobione`;
          throw 'fail';
        }
        return G.p.car === car;
      },
      stoi = d => inn() && W.podDrzwiami(car, d, 12) && Math.abs(car.v) < 1.6;
    let n = 0,
      suma = 0;
    for (;;) {
      if (!kol.length) kol = G.taxiKol?.slice() || PAS.map((_, i) => i).sort(() => Math.random() - 0.5);
      car.pas = null;
      const P = PAS[kol.pop()],
        [im, hi, sr, dob, zle, odp, dobra, typ, o] = P,
        P0 = postoj(G.p, 1e9),
        d = { x: P0.x, z: P0.z },
        a = npc(o, d.x - Math.cos(P0.y) * 3.6, d.z + Math.sin(P0.y) * 3.6, im, { friend: 1 });
      f.clean.push(() => a.kill());
      f.mk = [d];
      await f.until(() => {
        inn();
        f.obj = car.zgas ? 'Zgaszony kogut, nikt nie macha. Zapal go (K)' : `${P0.n}: czeka ${im}`;
        return stoi(d) && !car.zgas;
      });
      S.click();
      const w = await ask(
        im,
        hi,
        [{ t: 'Wsiadać, jedziemy' }, { t: 'Zajęte, następny proszę' }, { t: 'Kończę zmianę', s: suma ? `zarobione ${suma} zł` : '' }],
        a
      );
      if (w === 2) {
        a.kill();
        break;
      }
      a.kill();
      if (w === 1) continue;
      car.pas = o;
      let cel = typ === 'szybko' ? W.places.dworzec.door : im === 'Organista Miech' ? W.places.wawrzyniec.door : drzwi(d, 230, 620);
      if (dist(cel, d) < 150) cel = drzwi(d, 230, 620);
      let D = dist(cel, d),
        T = D / (typ === 'szybko' ? 9 : 6) + 35,
        humor = 0,
        hp = car.hp,
        traf = 0,
        pol = 0,
        post = 0,
        t0 = G.time,
        zg = 0;
      T *= G.trud?.('czas') || 1;
      if (typ === 'sledz') {
        const [q, y] = roadNear(d.x, d.z),
          k = W.nearNode(q[0], q[1], 1),
          e = W.nearNode(cel.x, cel.z, 1),
          R = W.roadPath(k, e, 1) || [],
          i0 = Math.min(3, R.length - 2),
          z = W.nodes[R[i0]] || W.nodes[k],
          z2 = W.nodes[R[i0 + 1]] || z,
          m = new C.Car('warszawa', z.x, z.z, Math.atan2(z2.x - z.x, z2.z - z.z), {
            keep: 1,
            color: '#5a1c1c',
            ai: 'traffic',
            trasa: 1,
            sp: 9,
            n0: R[i0],
            np: -1,
            q: R.slice(i0 + 1),
            nouse: 1
          });
        f.clean.push(() => {
          m.keep = 0;
          m.trasa = 0;
          m.nouse = 0;
        });
        let daleko = 0,
          bl = 0,
          l = G.time;
        await f.until(() => {
          inn();
          const r = dist(car, m),
            dt = G.time - l;
          l = G.time;
          daleko = r > 85 ? daleko + dt : 0;
          if (r < 9 && G.time > bl) {
            bl = G.time + 6;
            humor -= 0.15;
            toast('„Za blisko! Pozna kapelusz!”');
          }
          m.sp = r > 55 ? 6 : 9.5;
          f.mk = [m];
          f.obj = `Jedź za bordową Warszawą, nie za blisko (${r | 0} m)`;
          if (daleko > 9) {
            zg = 1;
            return 1;
          }
          if (!pol && m.q.length < R.length / 2) {
            pol = 1;
            toast(`${im}: „${sr}”`, 6500);
          }
          return m.q.length < 2 && r < 45;
        });
        m.keep = 0;
        m.trasa = 0;
        m.ai = null;
        m.parked = 1;
        humor += zg ? -0.6 : 0.6;
      } else {
        f.mk = [W.podjazd(cel)];
        await f.until(() => {
          inn();
          const l = T - (G.time - t0);
          if (hp - car.hp > 6) {
            traf++;
            hp = car.hp;
            toast(
              typ === 'ostroznie'
                ? pickR(['Chrup. To było jajko albo nuta', 'Z tylnego siedzenia słychać modlitwę'])
                : pickR(['„Ja tu jeszcze siedzę!”', '„To był chodnik. Na pewno chodnik”'])
            );
          }
          if (!pol && dist(car, cel) < D * 0.55) {
            pol = 1;
            f.gad = 1;
            return 1;
          }
          f.obj = `Zawieź: ${im} (${l > 0 ? (l | 0) + ' s' : 'spóźnienie obcina zapłatę'})`;
          return stoi(cel);
        });
        if (f.gad) {
          f.gad = 0;
          if (typ === 'postoj') {
            toast(`${im}: „${sr}”`, 6000);
            const p0 = G.time;
            await f.until(() => {
              inn();
              f.obj = `Zatrzymaj się natychmiast! (${Math.max(0, 9 - (G.time - p0)) | 0} s)`;
              f.mk = [];
              if (Math.abs(car.v) < 0.6) {
                post = 1;
                return 1;
              }
              return G.time - p0 > 9;
            });
            if (post) {
              toast('Zdążył. Krzak przy drodze trochę mniej');
              humor += 0.5;
            } else humor -= 0.5;
            t0 += 6;
          } else {
            const r = await ask(im, sr, odp, { o, name: im });
            if (r === dobra) humor += 0.3;
            else humor -= 0.1;
            if (typ === 'szary') serce(r === dobra ? -6 : 5);
            if (typ === 'worek' && r === 1) {
              toast('Wysiadł na skrzyżowaniu. Zostawił łyżeczkę. Srebrną. Cukier');
              cash(25, 'łyżeczka');
              s().town += 2;
              continue;
            }
            if (typ === 'worek' && Math.random() < 0.45 && !G.stars) {
              C.setStars(1);
              toast('Ktoś rozpoznał worek. Milicja rusza za tobą', 4500);
            }
          }
          f.mk = [W.podjazd(cel)];
          await f.until(() => {
            inn();
            if (hp - car.hp > 6) {
              traf++;
              hp = car.hp;
            }
            const l = T - (G.time - t0);
            f.obj = `Zawieź: ${im} (${l > 0 ? (l | 0) + ' s' : 'spóźnienie obcina zapłatę'})`;
            if (typ === 'worek' && G.stars) {
              f.obj = `Zgub milicję i dowieź: ${im}`;
              return 0;
            }
            return stoi(cel);
          });
        }
      }
      const late = typ !== 'sledz' && G.time - t0 > T;
      humor +=
        (late ? (typ === 'szybko' ? -0.8 : -0.3) : typ === 'szybko' ? 0.6 : 0.1) -
        traf * (typ === 'ostroznie' ? 0.35 : 0.15) +
        (typ === 'ostroznie' && !traf ? 0.5 : 0) +
        (typ === 'worek' ? 1.2 : 0);
      n++;
      const kurs = Math.round((40 + Math.min(D, 700) / 8) * st0 * (late ? 0.8 : 1) + lvl('jazda') * 4),
        nap = Math.max(0, Math.round(kurs * clamp(humor, 0, 1.8) * 0.7)) + Math.min(n - 1, 5) * 5;
      cash(kurs + nap, nap ? `kurs i ${nap} zł napiwku` : 'kurs');
      suma += kurs + nap;
      xp('jazda', 14);
      if (humor > 0.2) {
        s().town += 1;
        xp('gadka', 4);
      }
      if (typ === 'ostroznie' && !traf && im === 'Pani z jajkami') give('chleb');
      await ask(im, humor >= 0 ? dob : zle, [{ t: 'Polecam się' }, { t: 'Kończę zmianę', s: `razem ${suma} zł` }], { o, name: im }).then(r => {
        f.kon = r;
      });
      if (f.kon) break;
    }
    toast(suma ? `Koniec zmiany. Kursów: ${n}, zarobek: ${suma} zł. Uczciwie, aż dziwnie` : 'Koniec zmiany. Licznik nawet nie zdążył się rozgrzać', 5500);
    C.save();
  });
}
