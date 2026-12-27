// Przypadkowy cios: neutralny przechodzień nie bije się ani nie ucieka od razu, tylko odskakuje i czeka. Można go uspokoić i normalnie pogadać. Drugi cios to już bójka.
import * as C from './core.js';
import { ask, toast, ui } from './ui.js';
import { zapamietaj } from './pamiec.js';
const { G, dist, clamp, angd, pickR, lvl, xp, cash, has } = C,
  s = () => C.s,
  CZEKA = 15;
const neutralny = a =>
  a.kind === 'ped' && !a.down && !a.keep && !a.friend && !a.sas && !a.script && !a.hostile && !a.inCar && !['fight', 'flee', 'busy', 'uraz'].includes(a.st);
/* pierwszy cios gołą ręką; zwraca 1, gdy skutki (świadkowie, obrońcy, milicja) czekają na rozmowę */
G.przypadek = (a, st) => {
  if (a.down || a.przyp || !st) return 0;
  a.przyp = 1;
  if (G.bijatyka?.() || G.actors.some(m => m.kind === 'mo' && !m.down && m.sees(G.p, 30, 2))) return 0;
  a.st = 'uraz';
  a.urT = CZEKA;
  a.path = [];
  s().town -= 1;
  toast(`${a.name}: ${a.nerve > 0.62 && !a.o.woman ? '„Szukasz guza?!”' : '„Za co?!”'} Podejdź i uspokój, zanim zawoła milicję`, 5500);
  return 1;
};
G.neutralny = neutralny;
/* odskakuje na trzy metry, potem stoi przodem do ciebie; po czasie idzie na skargę */
G.urazony = (a, d, dt) => {
  if (ui.open) return;
  const p = G.p;
  a.urT -= dt;
  a.pose.fight = a.nerve > 0.62 && !a.o.woman ? 1 : 0;
  if (a.urT > CZEKA - 1.3 && d < 3.4) {
    const l = d || 1,
      y = a.yaw;
    a.step(a.x + ((a.x - p.x) / l) * 3, a.z + ((a.z - p.z) / l) * 3, 2.6, dt);
    a.yaw = y;
  } else a.v = 0;
  a.yaw += angd(a.yaw, Math.atan2(p.x - a.x, p.z - a.z)) * Math.min(1, dt * 6);
  if (a.urT > 0 && d < 24) return;
  a.pose.fight = 0;
  a.st = 'walk';
  C.crime(1, a.x, a.z, 'bójka');
};
G.moznaUspokoic = a => a.st === 'uraz' || (a.st === 'fight' && a.kind === 'ped' && !a.keep && !a.script && (a.uspN || 0) < 2);
G.uspokoj = async a => {
  const bil = a.st === 'fight',
    zl = bil ? 60 : 20,
    b = clamp((bil ? 0.35 : 0.75) + lvl('gadka') * 0.07 + s().town * 0.003 - (a.uspN || 0) * 0.2, 0.05, 0.95),
    pc = v => Math.round(Math.min(0.95, v) * 100) + '%',
    L = [
      { t: '„Przepraszam, nie chciałem”', s: pc(b), p: b },
      { t: `Daj ${zl} zł na kompres`, off: s().money < zl, s: 'pewne', p: 1, zl }
    ];
  if (has('papierosy') || has('carmeny')) L.push({ t: 'Przeproś i poczęstuj papierosem', s: pc(b + 0.2), p: b + 0.2, pap: 1 });
  L.push({ t: 'Odejdź', p: -1 });
  const st = a.st;
  a.st = 'busy';
  a.pose.fight = 0;
  a.yaw = Math.atan2(G.p.x - a.x, G.p.z - a.z);
  const wroc = () => {
    a.pose.talk = 0;
    a.st = st;
    a.cd = 1.2;
  };
  let q;
  try {
    q =
      L[
        await ask(
          a.name,
          bil
            ? pickR(['Teraz pan chce rozmawiać? Dopiero co pan machał łapami!', 'Co, już się odechciało?'])
            : pickR([
                'Za co to było? Ja pana nawet nie znam!',
                'Pan jest normalny? Człowiek idzie po chleb i dostaje w twarz!',
                'Jeszcze krok i wołam milicję. No, słucham.'
              ]),
          L,
          a
        )
      ];
    if (q.p < 0) return wroc();
    if (q.zl) cash(-q.zl, 'na kompres');
    if (q.pap) {
      G.fajka(1);
      a.zap = 1;
    }
    if (Math.random() > q.p) {
      a.uspN = (a.uspN || 0) + 1;
      xp('gadka', 3);
      await ask(a.name, pickR(['Nie chciał pan. A ręka sama poszła na spacer?', 'Przeprosiny to pan powie sierżantowi.']), ['Trudno'], a);
      if (bil) return wroc();
      a.st = 'walk';
      C.crime(1, a.x, a.z, 'bójka');
      return;
    }
    /* zgoda: pamięć, uraza i zamiar zemsty znikają */
    zapamietaj(a, 'zgoda');
    if (a.pm) a.pm.z = 0;
    s().uraz = (s().uraz || []).filter(u => u.o !== a.o);
    s().town += 1;
    a.przyp = 0;
    a.pam = 0;
    a.uspN = 0;
    a.uf = (a.uf || 0) + 0.3;
    a.said = 1;
    a.hp = Math.max(a.hp, 30);
    xp('gadka', 12);
    a.pose.talk = 1;
    const r = await ask(
      a.name,
      pickR([
        'No dobrze. Każdemu się czasem omsknie. Ząb cały, to najważniejsze.',
        'Dobra, zapomnijmy. W kolejce po mięso gorzej biją.',
        'Niech będzie. Ale następnym razem proszę najpierw powiedzieć dzień dobry.'
      ]),
      ['Skoro już stoimy, to pogadajmy', 'Miłego dnia'],
      a
    );
    a.pose.talk = 0;
    a.path = [];
    a.st = 'walk';
    if (r === 0) await G.talk(a);
  } catch (e) {
    if (e !== 'fail') throw e;
    if (a.st === 'busy') wroc();
  }
};
