// Ludzie w autach z dachem (ciężarówka i autobus mają ciemne szyby, więc jadą bez postaci): kierowca, twoi towarzysze, pasażer taksówki, patrol MO. Postacie powstają dopiero blisko kamery i znikają z daleka.
import * as C from './core.js';
import { person, animate } from './people.js';
const { G } = C,
  /* gdzie wypada postać (jej stopy) w układzie auta; lewa strona to dodatnie x */
  MIEJSCA = { warszawa: [0.34, 0.05, -0.26], syrena: [0.33, 0, -0.36], nysa: [0.34, 0.3, 0.66] },
  TYL = { warszawa: -0.82, syrena: -0.62, nysa: -0.86 },
  RODZAJ = { taxi: 'warszawa', mo: 'warszawa', sanit: 'nysa' },
  WIDAC = 34;
/* w aucie kapelusz leży na półce, a płaszcz nie wychodzi przez podłogę */
const doAuta = o => ({ ...o, hat: ['fedora', 'mo'].includes(o.hat) ? 'none' : o.hat, long: 0 });
const ubior = c =>
  c.type === 'mo'
    ? C.MO
    : c.type === 'sanit'
      ? { coat: '#d9d6cc', hat: 'none', long: 0 }
      : c.type === 'taxi'
        ? { coat: '#4a3a28', hat: 'kaszkiet', hatC: '#2e2a24', long: 0, must: 1 }
        : C.look(false);
/* siedzi z nogami wyciągniętymi pod deskę, żeby buty nie wystawały spod podwozia */
const siedz = (m, dt) => {
  animate(m, dt, 0, { sit: 1, drive: m.userData.kier });
  for (const [udo, kolano] of m.userData.L) {
    udo.rotation.x = -1.75;
    kolano.rotation.x = 0.85;
  }
};
const zdejmij = c => {
  for (const q of c.zal?.L || []) {
    c.m.remove(q);
    q.traverse(e => e.skeleton?.dispose());
  }
  c.zal = null;
};
G.zalogaPrecz = zdejmij;
const kto = c => {
  const ja = c === G.p.car,
    L = [];
  if (ja) L.push({ ...C.LOOKS[C.s.look], ...(C.s.wl || {}) });
  else if (c.ai && c.hp > 0 && !c.crew) {
    L.push((c.drvO ||= ubior(c)));
    if (c.type === 'mo') L.push((c.drvO2 ||= { ...C.MO, must: 1 }));
  }
  if (ja) for (const a of G.actors) if (a.inCar && a.leader === G.p && !a.dead) L.push(a.o);
  return L;
};
G.zaloga = (c, dt) => {
  const k = RODZAJ[c.type] || c.type,
    M = MIEJSCA[k];
  if (!M) return;
  const ja = c === G.p.car,
    d = ja ? 0 : Math.hypot(c.x - C.cam.position.x, c.z - C.cam.position.z);
  if ((!ja && !c.ai) || d > WIDAC + (c.zal ? 6 : 0)) return c.zal && zdejmij(c);
  c.zalT = (c.zalT || 0) - dt;
  if (!c.zal || c.zalT < 0) {
    c.zalT = 0.4;
    const L = kto(c),
      tyl = (ja && c.pas) || null,
      kl = JSON.stringify([L, tyl]);
    if (c.zal?.kl !== kl) {
      zdejmij(c);
      const Z = (c.zal = { kl, L: [] });
      const dodaj = (o, x, y, z, kier) => {
        const m = person(doAuta(o));
        m.position.set(x, y, z);
        m.scale.multiplyScalar(0.95);
        m.traverse(q => (q.castShadow = false));
        m.userData.kier = kier;
        c.m.add(m);
        siedz(m, 0.4);
        Z.L.push(m);
      };
      L.slice(0, TYL[k] === undefined ? 2 : 4).forEach((o, i) =>
        i < 2 ? dodaj(o, i ? -M[0] : M[0], M[1], M[2], i ? 0 : 1) : dodaj(o, i > 2 ? 0.3 : -0.3, M[1], TYL[k], 0)
      );
      if (tyl && TYL[k] !== undefined) dodaj(tyl, -0.3, M[1], TYL[k], 0);
    }
  }
  if (d < 22) for (const m of c.zal.L) siedz(m, dt);
};
/* w widoku z kabiny własnej głowy nie widać */
G.zalogaJa = v => {
  const m = G.p.car?.zal?.L[0];
  if (m) m.visible = v;
};
