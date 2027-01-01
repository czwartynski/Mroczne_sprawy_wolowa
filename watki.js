// Wątki poboczne w kilku etapach (s.watki[id] = etap) oraz przerywniki: scena(kadry) z ruchem kamery, klik lub klawisz pomija.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { mow, cisza } from './glosy.js';
import { ask, toast } from './ui.js';
import { S } from './audio.js';
import { PL, npc, job, inH, social } from './city.js';
import { at, punkt, drzwi, postac, auto, spota, fail, zbierz, kurier } from './ulica.js';
import { takt, kieszen, pojedynek } from './gry.js';
import { lokal, osoba, town, Z, minie, bylo, raz } from './zycie.js';
import { odkryj } from './kronika.js';
const { G, pickR, clamp, dist, lvl, xp, cash, has, give, rnd } = C,
  s = () => C.s,
  w_ = () => (s().watki ||= {}),
  etap = k => w_()[k] || 0,
  dalej = (k, n = etap(k) + 1) => {
    w_()[k] = n;
    w_()[k + '_d'] = s().day;
    C.save();
  },
  los = v => Math.random() < clamp(v, 0.05, 0.95),
  pc = v => Math.round(clamp(v, 0.05, 0.95) * 100) + '%';

/* kadry: [{ od:[x,y,z], do:[x,y,z], na:[x,y,z], t, txt }] w świecie; miasto żyje, sterowanie czeka */
export function scena(K) {
  if (G.bot) return Promise.resolve();
  return new Promise(res => {
    const d = document.createElement('div');
    d.style.cssText =
      'position:fixed;inset:0;z-index:6;pointer-events:none;border:solid #000;border-width:11vh 0;box-sizing:border-box;transition:border-width .5s';
    const p = document.createElement('p');
    p.style.cssText =
      'position:absolute;left:4%;right:4%;top:calc(100% + 1.6vh);margin:0;text-align:center;color:#ece4d2;line-height:1.25;font-size:clamp(12px,min(1.7vw,3.4vh),20px)';
    const po = document.createElement('button');
    po.textContent = 'Pomiń';
    po.style.cssText = 'position:absolute;right:14px;top:-8.5vh;pointer-events:auto;opacity:.75';
    d.append(p, po);
    document.body.append(d);
    let i = -1,
      t = 0,
      k = null,
      skip = 0;
    const a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      g0 = G.god,
      pr = G.time;
    G.god = 1;
    G.kino = 1;
    G.keys = {};
    G.p.path = [];
    const st = e => {
        e.stopImmediatePropagation();
        if (e.type !== 'pointerdown' && e.type !== 'keydown') return;
        e.preventDefault?.();
        skip = e.target === po || e.code === 'Escape' ? 2 : 1;
      },
      ev = ['pointerdown', 'pointerup', 'keydown', 'click'];
    ev.forEach(q => addEventListener(q, st, true));
    const koniec = () => {
        ev.forEach(q => removeEventListener(q, st, true));
        d.remove();
        cisza();
        G.cine = null;
        G.god = g0;
        G.kino = 0;
        res();
      },
      nast = () => {
        k = K[++i];
        t = 0;
        if (!k) return koniec();
        k.start?.();
        p.textContent = k.txt || k.cap || '';
        if (k.cap) mow('Narrator', k.cap);
      };
    G.cine = (cam, dt) => {
      if (skip) {
        if (skip > 1) i = K.length;
        skip = 0;
        nast();
        if (!k) return;
      }
      t += dt;
      const q = Math.min(1, t / (k.t || 3)),
        e = q * q * (3 - 2 * q);
      a.fromArray(k.od).lerp(b.fromArray(k.do || k.od), e);
      cam.position.copy(a);
      const n = typeof k.na === 'function' ? k.na() : k.na;
      cam.lookAt(...n);
      if (Math.abs(cam.fov - (k.f || 42)) > 0.1) {
        cam.fov = k.f || 42;
        cam.updateProjectionMatrix();
      }
      G.p.m.visible = !k.ukryj;
      if (q >= 1) nast();
    };
    nast();
  });
}
const wok = (p, r, h, a, dr = 0) => [p.x + Math.cos(a) * (r + dr), h, p.z + Math.sin(a) * (r + dr)];

/* ---------- protest: miasto zajmuje milicję, ty zajmujesz się magazynem ---------- */
const HAS = ['„Kiełbasa tak, kolejki nie!”', '„Precz z suchą bułką!”', '„Oddajcie nam niedzielę!”', '„My chcemy cukru i trochę szacunku!”'];
async function protest(a) {
  G.zdarz?.('protest');
  await job(async f => {
    if (
      await ask(
        a.name,
        'W magazynie na tyłach Delikatesów leży szynka. Cała. Konserwowa. Dla kogo? No właśnie. Milicja pilnuje jej lepiej niż banku.',
        [{ t: 'To dajmy milicji inne zajęcie', s: 'wywołaj protest' }, 'Wolę salceson'],
        a
      )
    )
      fail(f, 'Szynka poczeka');
    await C.comic([
      {
        s: {
          p: [PL.mhd.door.x, PL.mhd.door.z],
          e: [PL.mhd.door.nx * 9, 1.6, PL.mhd.door.nz * 9 + 3],
          l: [0, 1.4, 0],
          a: [{ o: a.o, x: PL.mhd.door.nx * 3, z: PL.mhd.door.nz * 3 + 1, r: 0.4, pose: { talk: 1 } }]
        },
        cap: 'Rewolucje zaczynają się od wielkich idei. Nasza zaczęła się od szynki.'
      }
    ]);
    const P = [
      { ...at(PL.mhd.door, 4, 3), n: 'kolejkę przed Delikatesami', q: 'Podobno od jutra nawet chleb na kartki. Na te kartki też będą kartki.' },
      { ...at(PL.targ, -4, -4), n: 'targowisko', q: 'Słyszeliście? Marchew ma być tylko dla rodzin z trojgiem dzieci.' },
      { ...at(PL.browar.door, 3, 4), n: 'robotników pod browarem', q: 'Panowie, normę podnieśli, a piwo rozcieńczyli. Czy może odwrotnie.' }
    ];
    let sila = 0;
    if (
      etap('kibice') &&
      has('piwo', 2) &&
      (await ask('Wrona', 'Huragan stoi za rogiem i już śpiewa. Zaprosić ich?', [
        { t: 'Zaproś kibiców (2 piwa)', s: 'siła +5, ale może przyjechać ZOMO' },
        'Niech śpiewają gdzie indziej'
      ])) === 0
    ) {
      give('piwo', -2);
      sila = 5;
    }
    for (const q of P) {
      const kup = [0, 1, 2].map(i => postac(f, C.look(), at(q, i * 1.2 - 1, 0.8), 'Niezadowolony obywatel', { ghost: 1 }));
      await f.spot(`Podburz ${q.n} (siła protestu: ${sila})`, q, 'Wejdź na skrzynkę', 3.4);
      const b = 0.4 + lvl('gadka') * 0.1 + s().town * 0.004,
        r = await ask('Wrona', q.q, [
          { t: 'Mów prawdę, tylko głośniej', s: pc(b + 0.15) + ', +2' },
          { t: 'Puść plotkę stulecia', s: pc(b) + ', +4' },
          { t: 'Rozdaj piwo i transparenty', off: !has('piwo', 2), s: has('piwo', 2) ? 'pewne, +3' : 'potrzebne dwa piwa' }
        ]);
      if (r === 2) {
        give('piwo', -2);
        sila += 3;
      } else if (los(r ? b : b + 0.15)) {
        sila += r ? 4 : 2;
        xp('gadka', 14);
      } else {
        sila += 1;
        toast('Oklaski uprzejme. Ktoś pyta, czy to komedia');
      }
      kup.forEach(k => (k.pose.talk = 1));
      toast(pickR(HAS));
      G.halas?.(q.x, q.z, 18, 'krzyk', 0);
    }
    const R = at(W.places.ratusz.door, 5, 8),
      L = [],
      n = Math.min(14, 6 + sila),
      N = [];
    for (let i = 0; i < n; i++) {
      const k = i * 2.4,
        r = 2 + i * 0.42,
        [x, z] = W.nearFree(R.x + Math.cos(k) * r, R.z + Math.sin(k) * r),
        b = postac(f, C.look(), { x, z }, 'Demonstrant', { ghost: 1, pose: { talk: 1 } });
      b.script = (q, dt) => {
        q.v = 0;
        q.yaw = Math.atan2(W.places.ratusz.door.x - q.x, W.places.ratusz.door.z - q.z);
      };
      L.push(b);
    }
    for (let i = 0; i < Math.min(5, 2 + sila / 3); i++) {
      const b = C.cop(...W.nearFree(R.x + 9 + i, R.z - 5 + i * 2.2), { keep: 1, ghost: 1 });
      b.script = q => {
        q.v = 0;
        q.yaw = Math.atan2(R.x - q.x, R.z - q.z);
      };
      N.push(b);
    }
    f.clean.push(() => N.forEach(b => b.kill()));
    const nc = G.noCops;
    G.noCops = 1;
    f.clean.push(() => {
      G.noCops = nc || 0;
    });
    await scena([
      { od: wok(R, 26, 9, 0.4), do: wok(R, 15, 5, 1.1), na: [R.x, 1.5, R.z], t: 4, txt: HAS[0] },
      {
        od: wok(R, 7, 1.7, 2),
        do: wok(R, 6, 1.6, 2.6),
        na: () => [L[0].x, 1.6, L[0].z],
        t: 3,
        txt: 'Cała milicja w Wołowie przyszła popatrzeć. Czyli nie ma jej nigdzie indziej.'
      }
    ]);
    const okno = 70 + sila * 11,
      t1 = G.time,
      tyl = at(PL.mhd.door, 7, -5);
    const zeg = () => {
      const l = (okno - (G.time - t1)) | 0;
      if (l < 0) {
        if (sila > 9) {
          C.setStars(4);
        }
        fail(f, 'Tłum się rozszedł, milicja wróciła do szynki');
      }
      return l;
    };
    let k = 0;
    spota(f, {
      x: tyl.x,
      z: tyl.z,
      r: 2.6,
      pri: 5,
      label: 'Otwórz magazyn',
      fn: async () => {
        if (k) return;
        k = -1;
        const { picklock } = await import('./ui.js');
        k = (await picklock(lvl('wlam'), 3)) ? 1 : 0;
        if (!k) toast('Zapadka trzyma jak ministerstwo');
      }
    });
    f.mk = [tyl];
    await f.until(() => {
      f.obj = `Magazyn na tyłach Delikatesów: otwórz zamek (milicja zajęta: ${zeg()} s)`;
      return k === 1;
    });
    for (let i = 0; i < 2; i++) {
      let q = 0;
      const rm = spota(f, {
        x: tyl.x,
        z: tyl.z,
        r: 2.6,
        pri: 5,
        label: 'Weź skrzynkę szynki',
        fn: () => {
          q = 1;
        }
      });
      f.mk = [tyl];
      await f.until(() => {
        f.obj = `Szynka: ${i} z 2 (${zeg()} s)`;
        return q;
      });
      rm();
      G.p.carry = 1;
      f.clean.push(() => {
        G.p.carry = 0;
      });
      const cel = at(PL.mleczny.door, 3, 2);
      f.mk = [cel];
      await f.until(() => {
        f.obj = `Zanieś skrzynkę do baru mlecznego (${zeg()} s)`;
        return dist(G.p, cel) < 3.5;
      });
      G.p.carry = 0;
      S.thud();
    }
    const r = await ask('Bufetowa', 'Szynka?! Prawdziwa? Ja jej nie widziałam. Ile tego nie widziałam?', [
      { t: 'Rozdajmy ludziom z protestu', s: 'miasto zapamięta' },
      { t: 'Sprzedajmy po cichu', s: '420 zł' }
    ]);
    if (r) cash(420, 'szynka, której nie było');
    else {
      town(9);
      give('kielbasa', 2);
    }
    xp('skr', 25);
    dalej('protest');
    if (sila > 9) {
      toast('Tłum nie chce się rozejść. Komendant dzwoni po posiłki…', 5000);
      await C.wait(1500);
      await zomoWjazd(R);
      C.setStars(5);
    }
  });
}
async function zomoWjazd(R) {
  const o = { coat: '#59646c', pants: '#3a444c', hat: 'mo', long: 0, notie: 1, fat: 1.18 };
  await C.comic([
    {
      s: {
        p: [R.x, R.z],
        e: [6, 1.2, 7],
        l: [0, 1.3, 0],
        a: [0, 1, 2, 3].map(i => ({ o, x: i * 1.1 - 1.6, z: -i * 0.3, r: 0.7, v: 2 })),
        c: [{ t: 'mo', x: -5, z: -5, r: 0.8 }]
      },
      cap: 'Przysłali ZOMO. Tarcze lśniły, pałki też. Tylko poczucie humoru zostało w koszarach.'
    },
    {
      s: { p: [R.x, R.z], e: [2.2, 1.7, 3], l: [0.4, 1.5, 0], a: [{ o: C.LOOKS[s().look], x: 0.4, z: 0.4, r: 0.5 }] },
      cap: 'Szynka stygła. Ja zaczynałem biec.'
    }
  ]).catch(() => {});
}

/* ---------- kibice: za piwo zrobią zadymę ---------- */
const KIB = i => ({
  coat: ['#2a4a3a', '#3a3a34', '#4a3a2a', '#2e3a4a'][i % 4],
  hat: i % 3 ? 'kaszkiet' : 'none',
  hair: '#4a3420',
  scarf: i % 2 ? '#e8e0c8' : '#8a1c1c',
  long: 0,
  fat: 0.95 + (i % 3) * 0.12
});
async function kibice(a) {
  if (!etap('kibice')) {
    const g = 0.35 + lvl('gadka') * 0.12,
      r = await ask(
        a.name,
        'My jesteśmy klub kibica Huraganu. Klub ostatnio nie gra, boisko zaorali pod buraki, ale kibicować trzeba. O co chodzi?',
        [
          { t: 'Postaw cztery piwa i porozmawiajmy o sporcie', off: !has('piwo', 4), s: has('piwo', 4) ? 'pewny sojusz' : 'potrzebne cztery piwa' },
          { t: 'Zaśpiewaj z nimi hymn Huraganu', s: 'traf w rytm' },
          { t: 'Powiedz, że buraki sędziował Rokita', s: pc(g) },
          'Buraki górą'
        ],
        a
      );
    if (r === 3) {
      a.kind = 'gang';
      toast('Cisza. Taka przed burzą, tylko że z szalikami');
      G.halas?.(a.x, a.z, 20, 'krzyk');
      return;
    }
    let ok = 1;
    if (r === 0) give('piwo', -4);
    if (r === 1) ok = (await takt('Hymn Huraganu', 'Klaszcz, gdy znacznik jest w jasnym polu.', 10, 0.15, 1.9, ['klask'])).ok;
    if (r === 2) ok = los(g);
    if (!ok) return void (await ask(a.name, 'Nie czuję tego. Pan kibicuje oczami, a tu trzeba przeponą. Niech pan wróci z piwem.', ['Wrócę'], a));
    dalej('kibice');
    xp('gadka', 25);
    await ask(
      a.name,
      'Swój człowiek! Jakby pan potrzebował trochę hałasu w konkretnym miejscu, to my hałasujemy z zasady. Dwa piwa na rozgrzewkę i jesteśmy.',
      ['Zapamiętam'],
      a
    );
    return;
  }
  const raz2 = w_().zadyma_d === s().day,
    r = await ask(
      a.name,
      raz2 ? 'Dziś już raz byliśmy głośni. Drugi raz to już ZOMO przyjedzie, ale co tam.' : 'Huragan zawsze gotowy. Gdzie dmuchamy?',
      [
        {
          t: 'Zróbcie zadymę pod ratuszem (2 piwa)',
          off: !has('piwo', 2) || G.job,
          s: raz2 ? 'drugi raz dziś: przyjedzie ZOMO' : 'milicja zajęta przez dwie minuty'
        },
        { t: 'Pogonić szabrowników (2 piwa)', off: !has('piwo', 2) || Z().lom, s: 'jedna melina mniej' },
        'Tylko się przywitać'
      ],
      a
    );
  if (r === 2) return;
  give('piwo', -2);
  if (r === 1) {
    Z().szab = Math.max(0, Z().szab || 0) + 1;
    raz('szaber');
    town(2);
    toast('Szabrownicy usłyszeli śpiew i oddali nawet to, co było ich', 5000);
    return;
  }
  await zadyma(raz2);
}
async function zadyma(ostro) {
  const R = at(W.places.ratusz.door, 5, 8),
    L = [];
  for (let i = 0; i < 9; i++) {
    const k = i * 2.4,
      [x, z] = W.nearFree(R.x + Math.cos(k) * (1.6 + i * 0.4), R.z + Math.sin(k) * (1.6 + i * 0.4)),
      b = npc(KIB(i), x, z, 'Kibic Huraganu', { ghost: 1, pose: { talk: 1 } });
    b.script = q => {
      q.v = 0;
      q.yaw += Math.sin(G.time * 3 + i) * 0.02;
    };
    L.push(b);
  }
  w_().zadyma_d = s().day;
  await scena([{ od: wok(R, 17, 5, 0.8), do: wok(R, 8, 2.2, 1.5), na: [R.x, 1.4, R.z], t: 3.8, txt: '„Hu-ra-gan! Od-daj-cie bo-isko!”' }]);
  G.halas?.(R.x, R.z, 60, 'krzyk', 0);
  if (G.stars && G.stars < 5) C.setStars(0);
  G.noCops = 1;
  toast('Cała milicja biegnie pod ratusz. Masz dwie minuty', 5000);
  const t0 = G.time;
  const kon = () => {
    if (G.time - t0 < 120) return void setTimeout(kon, 800);
    L.forEach(b => b.kill());
    if (!G.hold) G.noCops = 0;
    toast('Huragan ucichł. Milicja wraca na posterunki');
    if (ostro) {
      S.whistle();
      C.setStars(dist(G.p, R) < 60 ? 5 : 2);
    }
  };
  kon();
}
G.kibice = () => etap('kibice') > 0;

/* ---------- Lidia z banku: s.watki.lidia 0-3, .serce, potem s.fl.lidia = 'zna' | 'klucz' ---------- */
export const LID = { woman: 1, coat: '#2f4a5c', hat: 'none', hair: '#8a4a22', scarf: '#e8dcc0', age: 0.15 };
async function lidia(a) {
  const e = etap('lidia'),
    w = w_(),
    se = n => {
      w.serce = (w.serce || 0) + n;
    },
    g = 0.4 + lvl('gadka') * 0.1 + (s().look === 'garnitur' ? 0.15 : 0) + (s().wl ? 0.08 : 0);
  if (e && e < 3 && w.lidia_d === s().day)
    return void (await ask(a.name, 'Jutro, panie Zenku. Dziś muszę policzyć cudze pieniądze i własne pończochy.', ['Do jutra'], a));
  if (e === 0) {
    const r = await ask(
      a.name,
      'Przepraszam, pan tu czeka na seans czy na kogoś?',
      [
        { t: 'Na kogoś. Jeszcze nie wiedziałem na kogo', s: pc(g) },
        { t: 'Na seans. Podobno wszyscy giną, więc komedia', s: pc(g + 0.15) },
        { t: 'Zapytaj wprost, czy pracuje w banku', s: 'odważnie i niemądrze' }
      ],
      a
    );
    if (r === 2 || !los(r ? g + 0.15 : g)) {
      w.lidia_d = s().day;
      se(-1);
      w.lidia = 0;
      return void (await ask(
        a.name,
        r === 2 ? 'O, znów ktoś chce pożyczkę. Okienko czynne od ósmej.' : 'Ładne. Pan to zapisał na mankiecie?',
        ['Przepraszam'],
        a
      ));
    }
    se(1);
    await ask(a.name, 'Lidia. Siedzę w banku, w kasie. Cały dzień dotykam milionów, a potem liczę, czy starczy na bilet.', ['Zenek. Dziś starczy na dwa'], a);
    await C.fade(() => {
      s().t += 100;
    });
    cash(-12, 'dwa bilety do kina');
    dalej('lidia');
    xp('gadka', 20);
    await ask(a.name, 'Płakał pan na końcu. Widziałam. Jutro lubię czekoladę i tańczyć. W tej kolejności.', ['Zapamiętam'], a);
    return;
  }
  if (e === 1) {
    if (has('czekolada')) {
      if (
        (await ask(
          a.name,
          'Przyszedł pan. A myślałam, że to był tylko efekt napisów końcowych.',
          ['Daj jej czekoladę', 'Zachowaj czekoladę dla siebie'],
          a
        )) === 0
      ) {
        give('czekolada', -1);
        se(1);
      }
    } else await ask(a.name, 'Bez czekolady? Widzę, że pan nie notuje.', ['Zostaje taniec'], a);
    const t = await takt('Fokstrot przed kinem', 'Krok, gdy znacznik jest w jasnym polu. Nie depcz.', 9, 0.15, 1.8, ['taniec', {}]);
    if (t.ok) {
      se(1);
      await ask(a.name, 'Pan tańczy jak ktoś, kto dużo chodził w kółko. Po dziedzińcu?', ['Po różnych parkietach'], a);
    } else await ask(a.name, 'To była moja stopa. I to też. Nie szkodzi, mam dwie.', ['Miałaś dwie'], a);
    const r = await ask(
      a.name,
      'Wie pan, co jest najgorsze w tej pracy? Nikt nigdy nie pyta, jak mi minął dzień. Pytają o saldo.',
      ['To jak minął?', 'A jakie jest saldo?'],
      a
    );
    se(r ? -1 : 1);
    if (!r)
      await ask(
        a.name,
        'Dyrektor nosi szyfr w głowie, a głowę zostawia w pracy. Pisze go na kalendarzu. Pan się śmieje, a ja muszę przewracać kartki.',
        ['Śmieję się z kalendarza'],
        a
      );
    dalej('lidia');
    return;
  }
  if (e === 2) {
    const sc = (w.serce || 0) >= 3;
    await ask(
      a.name,
      'Dali mi na noc klucz do sejfu, bo dyrektor jedzie na ryby. Do sejfu, panie Zenku, nie do Sejmu. Do Sejmu to by mnie nie puścili nawet z kluczem.',
      ['Ciężki?'],
      a
    );
    const r = await ask(
      a.name,
      'Trochę. Torebka mi od niego opada. Odprowadzi mnie pan?',
      [
        { t: 'Odciśnij klucz w mydle, kiedy szuka parasolki', s: 'zręczność; ona się nie dowie. Od razu' },
        { t: 'Powiedz jej prawdę', s: sc ? 'ona patrzy tak, że chyba można' : 'za mało się znacie' },
        { t: 'Odprowadź ją do domu i zapomnij o banku', s: 'miasto lubi porządnych' }
      ],
      a
    );
    if (r === 0) {
      if (!(await kieszen(lvl('skr'), 10, 'klucz', 'Torebka Lidii', O.lidia))) {
        w.serce = 0;
        w.lidia = 3;
        C.setStars(1);
        return void (await ask(a.name, 'A więc o to chodziło. Czekolada też była na niby?', ['Czekolada była prawdziwa'], a));
      }
      s().fl.lidia = 'klucz';
      dalej('lidia');
      xp('skr', 40);
      toast('Masz odcisk klucza i kartkę z kalendarza dyrektora. I mydło, które patrzy z wyrzutem', 5500);
    }
    if (r === 1) {
      if (!sc && !los(0.25 + lvl('gadka') * 0.06)) {
        w.lidia_d = s().day;
        se(1);
        return void (await ask(a.name, 'Nie słyszałam tego. Pan też nie. Niech pan wróci jutro i powie coś ładniejszego.', ['Wrócę'], a));
      }
      s().fl.lidia = 'zna';
      dalej('lidia');
      xp('gadka', 50);
      await C.comic([
        {
          s: {
            p: [a.x, a.z],
            e: [1.6, 1.6, 2.6],
            l: [0, 1.45, 0],
            a: [
              { o: LID, x: -0.35, z: 0, r: 0.9, pose: { talk: 1 } },
              { o: C.LOOKS[s().look], x: 0.55, z: 0.1, r: -1.1 }
            ]
          },
          say: 'Trzynaście lat liczę cudze. Policzmy raz nasze.'
        }
      ]);
      await ask(a.name, 'Klucz mam ja. Szyfr mam ja. Pan ma plan, prawda? Proszę powiedzieć, że pan ma plan.', ['Mam ciebie i tablicę u Lampy'], a);
    }
    if (r === 2) {
      w.lidia = 3;
      town(6);
      s().fl.lidia = 'kocha';
      await ask(a.name, 'Nikt mnie nigdy nie odprowadził, nie pytając o pożyczkę. Dobranoc, Zenku.', ['Dobranoc, Lidio'], a);
    }
    return;
  }
  if (await G.lidiaDalej?.(a)) return;
  await ask(
    a.name,
    {
      zna: 'Udaję, że cię nie znam. Dobrze mi idzie? Ćwiczyłam przed lustrem.',
      klucz: 'Zniknęło mi mydło. Dziwne, prawda? Nic więcej, samo mydło.',
      kocha: 'Jutro grają coś, na czym można płakać. Przyjdziesz?'
    }[s().fl.lidia] || 'Okienko nieczynne. Dla pana na zawsze.',
    ['Do zobaczenia'],
    a
  );
}

/* ---------- szewc kontra krawcowa ---------- */
async function lokalowa(kto, a) {
  const e = etap('lokal');
  if (e >= 3) return false;
  const sz = kto === 'szewc';
  if (e === 0) {
    if (
      (await ask(
        a.name,
        sz
          ? 'Lokal obok się zwalnia. Pelagia chce tam salon mód. Mód! Tu, gdzie ludzie boso chodzą! Pan jest z miasta, pan się rozejrzy.'
          : 'Kopytko chce ten lokal na magazyn zelówek. Zelówek! A ja mam wizję, manekina i kredyt na manekina.',
        ['Zobaczę, co da się zrobić', 'To między wami'],
        a
      )) === 0
    ) {
      dalej('lokal', 1);
      w_().lokal_k = kto;
      toast('Wysłuchaj też drugiej strony');
    }
    return true;
  }
  if (e === 1) {
    if (w_().lokal_k === kto) {
      await ask(a.name, 'I co, był pan już u tej drugiej strony? Niech pan nie wierzy w ani jedno słowo. W te miłe też.', ['Idę'], a);
      return true;
    }
    dalej('lokal', 2);
    await ask(
      a.name,
      sz
        ? 'Pelagia pana przysłała? Niech zgadnę: wizja, manekin i że ja śmierdzę klejem. Klej to honor.'
        : 'Kopytko się skarżył? On się skarży, odkąd weszły sandały z tworzywa.',
      ['Mam trzy pomysły'],
      a
    );
  }
  const r = await ask(
    a.name,
    'Podanie leży w ratuszu, na biurku. Biurko nie śpi, ale referent owszem.',
    [
      { t: 'Podmień podanie na korzyść szewca', s: 'skradanie, potem zniżka u Kopytki' },
      { t: 'Podmień podanie na korzyść krawcowej', s: 'skradanie, potem prezent od Pelagii' },
      { t: 'Namów ich na wspólny lokal', s: pc(0.3 + lvl('gadka') * 0.13) + ', trudniej, ale najlepiej' },
      'Jeszcze pomyślę'
    ],
    a
  );
  if (r === 3) return true;
  if (r === 2) {
    if (los(0.3 + lvl('gadka') * 0.13)) {
      dalej('lokal', 3);
      town(8);
      xp('gadka', 35);
      Z().spolka = 1;
      cash(150, 'z góry za dobry pomysł');
      await ask(
        a.name,
        '„Od stóp do głów”. Szyld wspólny, kłótnie też. Wie pan, że to się może udać? Ona już mnie poprawiła dwa razy, a jeszcze nie otworzyliśmy.',
        ['Sto lat'],
        a
      );
    } else toast('Usłyszałeś słowo „nigdy” w trzech odmianach. Spróbuj jutro');
    return true;
  }
  C.wait(50).then(() =>
    job(async f => {
      await f.spot('Wejdź do ratusza po cichu', W.places.ratusz.door, 'Wślizgnij się', 2.6);
      if (!(await kieszen(lvl('skr'), 10, 'teczkę', 'Referent drzemie'))) {
        C.crime(1, G.p.x, G.p.z, 'włamanie do ratusza');
        fail(f, 'Referent obudził się i zażądał podania. W trzech egzemplarzach');
      }
      dalej('lokal', 3);
      Z().stronnik = r ? 'krawcowa' : 'szewc';
      if (r) {
        s().fl.l_garnitur = 1;
        toast('Pelagia szyje ci garnitur. Kopytko przestaje ci się kłaniać', 5000);
      } else {
        Z().pod = 1;
        xp('skr', 40);
        toast('Kopytko podbija ci buty filcem. Pelagia przestaje ci się kłaniać', 5000);
      }
      s().town += 2;
    })
  );
  return true;
}

/* ---------- babcia detektyw ---------- */
const TROP = [
  ['Ślad buta przy mleku. Rozmiar 43, podkuty. Takie buty nosi połowa komendy.', 'Obejrzyj ślad buta'],
  ['Kapsel od śmietany w rynsztoku. Obok niedopałek „Sportów” i pół gwizdka.', 'Podnieś kapsel'],
  ['Kot sąsiadki siedzi pod posterunkowym rowerem i się oblizuje. Śmietana na wąsach.', 'Przesłuchaj kota']
];
async function aniela(a) {
  const e = etap('mleko');
  if (e === 0) {
    if (
      await ask(
        a.name,
        'Od dwóch tygodni ktoś mi kradnie mleko spod drzwi. Zeszyt prowadzę: godzina, pogoda, podejrzani. Pan jest na liście, ale nisko.',
        ['Zbadajmy to', 'Proszę wykreślić mnie z listy'],
        a
      )
    )
      return;
    await job(async f => {
      const p = { x: a.x, z: a.z };
      for (let i = 0; i < 3; i++) {
        await f.spot(`Śledztwo pani Anieli: trop ${i + 1} z 3`, punkt(p, 14, 60), TROP[i][1], 2.5);
        await ask('Wrona', TROP[i][0], ['Zanotuj']);
      }
      await f.spot('Wróć do pani Anieli', p, 'Zdaj raport', 3);
      dalej('mleko');
      xp('foto', 20);
      await ask(a.name, 'Czyli mundurowy. Sierżant Bąbel. Wiedziałam! Od razu mu śmietana z wąsów patrzyła. I co my z tym zrobimy?', ['Pomyślę'], a);
    });
    return;
  }
  if (e === 1) {
    const r = await ask(
      a.name,
      'Sierżant Bąbel. Kradnie mleko. Pan decyduje, ja prowadzę zeszyt.',
      [
        { t: 'Weźmy go w garść', s: 'Bąbel będzie ci winien przysługi' },
        { t: 'Powiedzmy całej ulicy', s: 'zaufanie ludzi, złość komendy' },
        { t: 'Kupujmy dwie butelki', s: 'może on po prostu głodny', off: s().money < 40 }
      ],
      a
    );
    dalej('mleko', 2);
    if (r === 0) {
      s().fl.parasol = s().day + 6;
      xp('gadka', 25);
      toast('Sierżant Bąbel przez tydzień nie widzi twoich drobiazgów. Mleko pije już tylko legalnie', 5500);
    }
    if (r === 1) {
      town(7);
      C.setStars(1);
    }
    if (r === 2) {
      cash(-40, 'mleko na miesiąc');
      town(4);
      Z().babel = 1;
      await ask(a.name, 'Okazało się, że ma czwórkę dzieci. Wykreśliłam go z zeszytu. Pana też. Prawie.', ['Dziękuję'], a);
    }
    return;
  }
  const w = G.actors.filter(q => q.kind === 'mo' && !q.down).length;
  G.reveal = G.time + 120;
  await ask(
    a.name,
    `Melduję: patroli w okolicy ${w}, pan z parteru chrapie, a szewc kłamie co do wieku. Patrole zaznaczyłam panu na mapie.`,
    ['Dobra robota'],
    a
  );
}

/* ---------- Mirek z liceum, podchorąży z Dęblina: trzy rozmowy o niebie. Postać prawdziwa, rozmowy zmyślone; nic wspólnego z napadem ---------- */
let przeciera = 0;
async function mirek(a) {
  const e = etap('mirek');
  przeciera = 1;
  G.pogoda = 0.05;
  if (e && e < 3 && w_().mirek_d === s().day) return void (await ask(a.name, 'Jutro też tu będę. Urlop krótki, niebo duże.', ['Do jutra'], a));
  if (e === 0) {
    const r = await ask(
      a.name,
      'Dobry wieczór. Pan też patrzy? W tym miesiącu było ich tam dwóch naraz. Dwa statki, a w każdym człowiek.',
      ['Ja patrzę, czy nie będzie padać', 'I co tam robią?', { t: 'Milicja patrzy na mnie. Dla równowagi patrzę w górę' }],
      a
    );
    await ask(
      a.name,
      [
        'Nie będzie. Cumulusy siadają, noc przyjdzie czysta. Na szybowcu człowiek uczy się czytać chmury szybciej niż gazetę.',
        'Krążą. Cztery doby wokół Ziemi. Ja na razie krążę nad lotniskiem, ale zasada jest ta sama: nie spaść.',
        'Z góry nie widać, kto kogo pilnuje. Sprawdzałem z szybowca.'
      ][r],
      ['Pan lata?'],
      a
    );
    await ask(
      a.name,
      'Mirek Hermaszewski. Chodziłem tu do liceum, teraz jestem w szkole lotniczej w Dęblinie. Najpierw były szybowce. W szybowcu jest tak cicho, że słychać własne serce.',
      ['U mnie serce słychać tylko na schodach'],
      a
    );
    dalej('mirek');
    xp('gadka', 10);
    await ask(a.name, 'Niech pan przyjdzie jutro, jak się ściemni. Pokażę panu, gdzie jest północ. Przydaje się w każdym zawodzie.', ['Przyjdę'], a);
    return;
  }
  if (e === 1) {
    if (!inH(20, 4)) return void (await ask(a.name, 'Za jasno. Gwiazdy są, tylko się nie chwalą. Po dwudziestej.', ['Wrócę po zmroku'], a));
    await ask(a.name, 'Siada pan na trawie, głowa do góry i nic nie mówi. To najtrudniejsza część.', ['Usiądź'], a);
    const w = G.p;
    await scena([
      {
        od: [w.x, 1.2, w.z],
        do: [w.x, 2.4, w.z],
        na: [w.x - 60, 46, w.z - 52],
        t: 5,
        txt: 'Pokazał mi Gwiazdę Polarną. Całe życie miałem ją nad głową i nikt mi jej nie przedstawił.'
      }
    ]);
    const r = await ask(
      a.name,
      'Kiedyś bym tam poleciał. Nie mówię tego głośno, bo w koszarach mają poczucie humoru.',
      ['Polecisz. Masz to w oczach', 'A jak się nie uda?', 'Stąd? Z Wołowa?'],
      a
    );
    await ask(
      a.name,
      [
        'W oczach to ja mam piasek z lądowiska. Ale dziękuję. Zapamiętam, że ktoś powiedział to pierwszy.',
        'To będę latał niżej. Niebo zaczyna się tuż nad trawą, resztę się dokłada.',
        'Wszędzie jest tak samo daleko. Ze sto kilometrów, tylko prosto w górę. Do Warszawy jest dalej.'
      ][r],
      ['Sto kilometrów. Autem dwie godziny'],
      a
    );
    dalej('mirek');
    town(2);
    xp('foto', 15);
    await ask(a.name, 'Jutro wieczorem pociąg. Niech pan zajrzy, mam coś dla pana.', ['Zajrzę'], a);
    return;
  }
  if (e === 2) {
    const r = await ask(
      a.name,
      'Wracam do Dęblina. To dla pana: szybowiec z balsy. Skleiłem go w szkole, w ławce pod oknem. Lata prosto, jeśli się go nie popycha.',
      ['Przywieź mi coś z góry', 'Trzymaj się nieba, Mirek', 'Ludzie też tak mają'],
      a
    );
    await ask(
      a.name,
      ['Przywiozę widok. Więcej do kieszeni nie wejdzie.', 'Nieba się nie da trzymać. Ono trzyma.', 'Właśnie. Dlatego wolę tych, co nie popychają.'][r],
      ['Dobrej drogi'],
      a
    );
    await C.fade(() => dalej('mirek'));
    town(3);
    xp('gadka', 20);
    odkryj('liceum', 1);
    const D = W.places.liceum;
    await C.comic([
      {
        s: {
          p: [D.door.x, D.door.z],
          e: [D.door.nx * 7 + 2, 1.5, D.door.nz * 7 + 2],
          l: [0, 2.6, 0],
          a: [{ o: { ...C.LOOKS.plaszcz, age: 1, hair: '#c9c4b6' }, x: D.door.nx * 2.5, z: D.door.nz * 2.5, r: Math.atan2(D.door.nx, D.door.nz), pose: {} }]
        },
        cap: 'Czerwiec 1978. W radiu powiedzieli, że Polak jest w kosmosie. Podali nazwisko. Znałem je, zanim znało je radio.'
      },
      {
        s: {
          p: [D.door.x, D.door.z],
          e: [D.door.nx * 1.2 + 0.9, 0.35, D.door.nz * 1.2 + 0.9],
          l: [D.door.nx * 4, 1.75, D.door.nz * 4],
          a: [{ o: { ...C.LOOKS.plaszcz, age: 1, hair: '#c9c4b6' }, x: D.door.nx * 4, z: D.door.nz * 4, r: Math.atan2(-D.door.nx, -D.door.nz), pose: {} }]
        },
        cap: 'Spojrzałem w górę i pomachałem. Na wszelki wypadek.'
      }
    ]).catch(() => {});
    toast('Mirosław Hermaszewski naprawdę wychował się w Wołowie i w 1978 r. poleciał w kosmos jako pierwszy Polak. Te rozmowy są zmyślone.', 9000);
  }
}

/* ---------- przyszły kosmonauta ---------- */
async function leon(a) {
  const e = etap('kosmos'),
    dzis = w_().kosmos_d === s().day && e;
  if (dzis && e < 4) return void (await ask(a.name, 'Dziś regeneracja. Kosmonauta musi umieć leżeć. Jutro lecimy dalej.', ['Leż na zdrowie'], a));
  if (e === 0) {
    const r = await ask(
      a.name,
      'Podchorąży Gwiazdowski, na urlopie. Polecę w kosmos. Niech się pan nie śmieje, na razie śmieje się tylko całe miasto. Potrzebuję wirówki.',
      [
        { t: 'Mam Syrenę i zakręty', s: 'trening przeciążeniowy' },
        { t: 'Sprzedajmy bilety na start rakiety', s: 'interes życia, dla ciebie' },
        'Powodzenia, wysoko'
      ],
      a
    );
    if (r === 2) return;
    if (r === 1) {
      await job(async f => {
        await f.spot('Sprzedaj bilety na start rakiety na targu', at(PL.targ, 3, -3), 'Ogłoś start', 3);
        const n = 5 + lvl('gadka') * 2;
        cash(n * 20, `biletów: ${n}`);
        town(-4);
        dalej('kosmos', 9);
        toast('Rakieta nie wystartowała. Leon też już z tobą nie rozmawia', 5000);
      });
      return;
    }
    await job(async f => {
      const c = auto(f, 'syrena', a);
      a.m.visible = false;
      const b = postac(f, a.o, at(c, 2, 1), a.name, { leader: G.p, ghost: 1 });
      f.goal('Wsiądź z Leonem do Syreny', c);
      await f.until(() => G.p.car);
      let g = 0,
        py = G.p.car.yaw,
        t = G.time;
      await f.until(() => {
        const q = G.p.car;
        if (!q) return 0;
        const d = Math.abs(Math.atan2(Math.sin(q.yaw - py), Math.cos(q.yaw - py)));
        py = q.yaw;
        if (Math.abs(q.v) > 5) g += d * Math.abs(q.v) * 0.55;
        f.obj = `Wirówka: kręć ciasne zakręty z prędkością. Przeciążenie ${Math.min(100, g) | 0}% (${(95 - (G.time - t)) | 0} s)`;
        if (G.time - t > 95) fail(f, 'Leon zjadł drugie śniadanie i nic nie poczuł');
        return g > 100;
      });
      xp('jazda', 25);
      dalej('kosmos');
      town(3);
      await ask(a.name, 'Widziałem gwiazdy! Trzy, i jedną latarnię. Jutro po sprzęt.', ['Wytrzyj buzię'], a);
    });
    return;
  }
  if (e === 1) {
    await job(async f => {
      await ask(
        a.name,
        'Hełm. Bez hełmu nie wpuszczą. Szewc obiecał uszczelki, a w żelaznym jest coś, co wygląda jak hełm, jak się zmruży oczy.',
        ['Załatwione'],
        a
      );
      await f.spot('Odbierz garnek ciśnieniowy z Artykułów żelaznych', PL.zelazny.door, 'Zapytaj o hełm');
      const r = await ask('Sklepikarz', 'Garnek ciśnieniowy. Ostatni. Odłożony dla żony przewodniczącego.', [
        { t: 'Zapłać podwójnie, 60 zł', off: s().money < 60 },
        { t: 'Powiedz, że to dla programu kosmicznego', s: pc(0.35 + lvl('gadka') * 0.12) },
        { t: 'Weź, kiedy nie patrzy' }
      ]);
      if (r === 0) cash(-60);
      if (r === 1 && !los(0.35 + lvl('gadka') * 0.12)) fail(f, '„Kosmos kosmosem, a żona żoną”');
      if (r === 2 && !(await kieszen(lvl('skr'), 9, 'garnek', 'Garnek na półce'))) {
        C.crime(1, G.p.x, G.p.z, 'garnek');
        fail(f, 'Garnek zadzwonił');
      }
      await f.spot('Zanieś hełm Leonowi', a, 'Załóż mu hełm', 3);
      dalej('kosmos');
      town(3);
      await ask(a.name, 'Świetnie. Nic nie słyszę i pachnie bigosem. Dokładnie tak musi być w kosmosie.', ['Pasuje ci'], a);
    });
    return;
  }
  if (e === 2) {
    if (!inH(21, 4))
      return void (await ask(a.name, 'Egzamin z nawigacji tylko po zmroku. Gwiazdy pracują na nocną zmianę.', ['Wrócę po dwudziestej pierwszej'], a));
    await job(async f => {
      await f.spot('Idź z Leonem pod wieżę ciśnień', at({ x: W.places.wieza.cx, z: W.places.wieza.cz }, 8, 6), 'Spójrz w górę', 4);
      const w = G.p;
      await scena([
        {
          od: [w.x, 1.4, w.z],
          do: [w.x, 3, w.z],
          na: [w.x - 55, 42, w.z - 60],
          t: 5,
          txt: 'Leżeliśmy na trawie i liczyliśmy gwiazdy. On liczył kilometry, ja lata.'
        }
      ]);
      const r = await ask(
        a.name,
        'Jak pan myśli, stamtąd widać Wołów?',
        ['Widać. Taki mały, a wszystko w nim słychać', 'Zobaczysz i napiszesz', { t: 'Z góry wszyscy wyglądamy na niewinnych' }],
        a
      );
      dalej('kosmos');
      town(4);
      xp('foto', 25);
      await ask(
        a.name,
        r === 1 ? 'Napiszę. Słowo pilota. Tylko niech pan nie zmienia adresu na więzienie.' : 'Zapamiętam to zdanie. Powiem je kiedyś przez radio.',
        ['Leć, chłopaku'],
        a
      );
      odkryj('kolej', 1);
    });
    return;
  }
  if (e === 3) {
    dalej('kosmos', 4);
    cash(120, 'oddany dług za garnek');
    await ask(
      a.name,
      'Urlop się kończy, wracam do szkoły. Niech pan tu zostawi coś lepszego, niż pan zastał. I niech pan czasem patrzy w górę.',
      ['Do zobaczenia wysoko'],
      a
    );
    await C.comic([
      {
        s: {
          p: [W.places.dworzec.door.x, W.places.dworzec.door.z],
          e: [W.places.dworzec.door.nx * 9, 1.7, W.places.dworzec.door.nz * 9],
          l: [0, 1.8, 0],
          a: [{ o: a.o, x: W.places.dworzec.door.nx * 4, z: W.places.dworzec.door.nz * 4, r: 0 }],
          t: 6
        },
        cap: 'Kilkanaście lat później przyszła pocztówka. Z przodu Ziemia, z tyłu trzy słowa: „Widać. Pozdrawiam. Leon”.'
      }
    ]);
  }
}

/* ---------- skrzynka z Wilna ---------- */
async function skrzynka(a) {
  const e = etap('wilno');
  if (e === 0) {
    if (
      await ask(
        a.name,
        'Jechała z nami z Wilna, w wagonie z krową. Skrzynka po dziadku. Dwa dni temu wynieśli. Nie szukam złota, tam są listy.',
        ['Znajdę ją', 'Przykro mi'],
        a
      )
    )
      return;
    await job(async f => {
      const k = drzwi(W.places.mlyn.door, 0, 120);
      await f.go('Wytrop skrzynkę w melinie przy młynie', k, 9, { foot: 1 });
      const r = await ask('Wrona', 'Melina. Dwóch gra w karty na skrzynce. Dosłownie na niej.', [
        { t: 'Usiądź do gry i postaw 100 zł', off: s().money < 100, s: pc(0.45 + lvl('gadka') * 0.09) },
        'Wywróć stolik',
        { t: 'Poczekaj, aż zasną, i wyciągnij skrzynkę', s: 'skradanie, 3 godziny' }
      ]);
      const { bitwa } = await import('./akcja.js');
      if (r === 0) {
        if (!los(0.45 + lvl('gadka') * 0.09)) {
          cash(-100);
          await bitwa(f, k, 2, 0);
        }
      }
      if (r === 1) await bitwa(f, k, 2, 1);
      if (r === 2) {
        await minie(180);
        if (!(await kieszen(lvl('skr'), 9, 'skrzynkę', 'Śpią na skrzynce'))) await bitwa(f, k, 2, 1);
      }
      give('skrzynka');
      dalej('wilno');
      toast('Skrzynka z Wilna. Coś w niej szeleści');
    });
    return;
  }
  if (e === 1) {
    const r = await ask(
      a.name,
      'Jest?! Zamek cały. Otwierał pan?',
      [
        { t: 'Nie. Proszę, nie zaglądałem', s: 'zaufanie' },
        { t: 'Otworzyłem. Tam są listy i mapa', s: 'szczerze' },
        { t: 'Zażądaj 300 zł', s: 'interes to interes' }
      ],
      a
    );
    give('skrzynka', -1);
    dalej('wilno');
    if (r === 2) {
      cash(300, 'za skrzynkę');
      town(-7);
      return;
    }
    town(r ? 6 : 8);
    await ask(
      a.name,
      'Listy od dziadka. I obrączki, które miały czekać na lepsze czasy. No to niech czekają u nas, bo te czasy to chyba my.',
      ['Zostawiam panią z nimi'],
      a
    );
    odkryj('ludzie');
    Z().marc = 1;
    return;
  }
  G.najedzony?.(40);
  await ask(
    a.name,
    w_().wilno_d === s().day
      ? 'Barszcz stoi. Pan siada, pan nie dyskutuje.'
      : 'O, nasz pan w kapeluszu. Barszcz jest zawsze, a uszka tylko dla swoich. Proszę, uszka.',
    ['Dziękuję'],
    a
  );
}

export function setupWatki() {
  const D = PL.halina ? 0 : 0,
    A = {};
  osoba('Pani Danka od kolejek', { woman: 1, coat: '#7a3a2a', hat: 'chusta', scarf: '#c9b46a', fat: 1.2, age: 0.5 }, at(PL.mhd.door, -4, 6), {
    icon: '!',
    name: 'Pani Danka: szynka i protest',
    ic: '#e9b44c',
    when: () => inH(8, 18) && !G.job && !etap('protest') && s().town >= 5,
    fn: protest
  });
  osoba('Pani Aniela, detektyw', { woman: 1, coat: '#4a4658', hat: 'chusta', scarf: '#8a3a4a', age: 1 }, at(PL.pokoj.door, 8, 5), {
    icon: '!',
    name: 'Pani Aniela: śledztwo',
    ic: '#e9b44c',
    when: () => inH(6, 21) && !G.job,
    fn: aniela
  });
  const mi = osoba(
    'Mirek Hermaszewski',
    { coat: '#4a5668', pants: '#2c3644', hat: 'none', hair: '#3a2a1c', long: 0, age: 0, fat: 0.95 },
    at({ x: W.places.wieza.cx, z: W.places.wieza.cz }, -9, 7),
    { icon: '✦', name: 'Mirek, podchorąży: rozmowa o niebie', ic: '#a8d0ff', when: () => !G.hold && !G.job && etap('mirek') < 3 && inH(18, 2), fn: mirek }
  );
  /* przy Mirku niebo się przeciera: o gwiazdach nie rozmawia się w ulewie */
  const kazdy = G.each;
  G.each = dt => {
    kazdy?.(dt);
    const blisko = G.on && !G.p.room && etap('mirek') < 3 && inH(18, 2) && dist(G.p, mi) < 70;
    if (!blisko && !przeciera) return;
    if (!przeciera) G.pogoda = G.rain ?? 1;
    przeciera = 1;
    G.pogoda = clamp((G.pogoda ?? 1) + (blisko ? -dt * 0.35 : dt * 0.2), 0.05, 1);
    if (!blisko && G.pogoda >= 1) {
      przeciera = 0;
      delete G.pogoda;
    }
  };
  A.leon = osoba(
    'Leon Gwiazdowski',
    { coat: '#3a4a5c', pants: '#2c3848', hat: 'none', hair: '#5a4028', long: 0, age: 0, fat: 0.95 },
    at(W.places.liceum.door, -5, 5),
    { icon: '*', name: 'Leon, przyszły kosmonauta', ic: '#e9b44c', when: () => !G.job && etap('kosmos') < 4 && (etap('kosmos') === 2 || inH(8, 22)), fn: leon }
  );
  osoba(
    'Zdzichu, prezes trybuny',
    { coat: '#2a4a3a', hat: 'kaszkiet', hatC: '#8a1c1c', scarf: '#8a1c1c', must: 1, long: 0, fat: 1.2 },
    at(PL.mhd.door, 9, -4),
    { icon: 'H', name: 'Zdzichu: kibice Huraganu', ic: '#8fd06a', when: () => !G.hold && inH(12, 1), fn: kibice }
  );
  osoba('Lidia z banku', LID, at(W.places.kino.door, 4, 4), {
    icon: '♥',
    name: 'Lidia przed kinem',
    ic: '#ff8aa0',
    when: () => !G.hold && !G.job && inH(16, 23),
    fn: lidia
  });
  osoba('Pani Marcjanna', { woman: 1, coat: '#4a4a58', hat: 'chusta', scarf: '#8a7a52', age: 0.8 }, at(W.places.kaplica.door, 5, 4), {
    icon: '!',
    name: 'Pani Marcjanna: skrzynka z Wilna',
    ic: '#e9b44c',
    when: () => inH(7, 21) && !G.job,
    fn: skrzynka
  });
  G.lokalowa = lokalowa;
  G.scena = scena;
}
