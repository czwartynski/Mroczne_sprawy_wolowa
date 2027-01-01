// Ludzie w pojazdach: kierowca, twoi towarzysze, pasażerowie (`c.pas`: wygląd albo lista wyglądów), patrol MO. Na motocyklu, wozie i ciągniku kierowcę rysuje core.js, a tu siada reszta. Postacie powstają dopiero blisko kamery i znikają z daleka.
import * as C from './core.js';
import { person, animate } from './people.js';
const { G } = C,
  /* gdzie wypada postać (jej stopy) w układzie auta; lewa strona to dodatnie x. Pierwsze miejsce ma kierowca, dalej towarzysze, na końcu pasażerowie */
  rz = (x, y, ...Z) =>
    Z.flatMap(z => [
      [-x, y, z],
      [x, y, z]
    ]),
  STAR = [
    [0.45, 0.84, 0.92],
    [-0.45, 0.84, 0.92],
    [0.4, 0.97, -1.95],
    [-0.5, 0.97, -2.15],
    [-0.3, 0.97, -1.05]
  ],
  MIEJSCA = {
    warszawa: [[0.34, 0.05, -0.26], [-0.34, 0.05, -0.26], ...rz(0.3, 0.05, -0.82)],
    syrena: [[0.33, 0, -0.36], [-0.33, 0, -0.36], ...rz(0.27, 0, -0.62)],
    nysa: [[0.34, 0.3, 0.66], [-0.34, 0.3, 0.66], ...rz(0.3, 0.3, -0.05, -0.86)],
    ciezarowka: STAR,
    straz: STAR.slice(0, 2),
    autobus: [[0.6, 0.74, 2.94], ...rz(0.56, 0.7, 2.36, 1.5, 0.64, -0.22, -1.08, -1.94)],
    /* na widoku: kierowcę rysuje core.js, tu siada tylko reszta */
    motor: [0, [0, 0.27, -0.62]],
    rower: [0, [0, 0.34, -0.6]],
    ciagnik: [0, [-0.56, 1.0, -0.85], [0.56, 1.0, -0.85]],
    furmanka: [0, [-0.42, 0.52, -0.62], [0.35, 0.5, -1.5], [-0.35, 0.5, -1.7]]
  },
  RODZAJ = { taxi: 'warszawa', mo: 'warszawa', sanit: 'nysa' },
  /* pasażer „na tył”: w taksówce nikt obcy nie siada obok kierowcy */
  TYL = { warszawa: 2, syrena: 2, nysa: 4, autobus: 1 },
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
  if (m.userData.widok) return;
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
  if (c.m.userData.otw) L.push(null);
  else if (ja) L.push({ ...C.LOOKS[C.s.look], ...(C.s.wl || {}) });
  else if (c.ai && c.hp > 0 && !c.crew) {
    L.push((c.drvO ||= ubior(c)));
    if (c.type === 'mo') L.push((c.drvO2 ||= { ...C.MO, must: 1 }));
  }
  const n = L.length || 1;
  L.length = n;
  if (ja) for (const a of G.actors) if (a.inCar && a.leader === G.p && !a.dead) L.push(a.o);
  return L;
};
/* w autobusie na linii zawsze ktoś jedzie */
const pasaz = c => {
  if (c === G.p.car) return [].concat(c.pas || []);
  if (c.type !== 'autobus' || !c.ai) return [];
  return (c.pasO ||= Array.from({ length: G.q ? 2 + ((Math.random() * 4) | 0) : 1 }, () => C.look()));
};
G.zaloga = (c, dt) => {
  const k = RODZAJ[c.type] || c.type,
    M = MIEJSCA[k];
  if (!M) return;
  const ja = c === G.p.car,
    d = ja ? 0 : Math.hypot(c.x - C.cam.position.x, c.z - C.cam.position.z);
  if ((!ja && (!c.ai || !M[0])) || d > WIDAC + (c.zal ? 6 : 0)) return c.zal && zdejmij(c);
  c.zalT = (c.zalT || 0) - dt;
  if (!c.zal || c.zalT < 0) {
    c.zalT = 0.4;
    const L = kto(c),
      P = pasaz(c),
      kl = JSON.stringify([L, P]);
    if (c.zal?.kl !== kl) {
      zdejmij(c);
      const Z = (c.zal = { kl, L: [], M: {} }),
        S = [];
      L.slice(0, M.length).forEach((o, i) => (S[i] = o));
      for (const o of P) {
        let i = TYL[k] || 1;
        while (S[i] && i < M.length) i++;
        if (i >= M.length) for (i = 1; S[i] && i < M.length;) i++;
        if (i < M.length) S[i] = o;
      }
      S.forEach((o, i) => {
        if (!o || !M[i]) return;
        const m = person(M[0] ? doAuta(o) : { ...o, long: 0 });
        m.position.set(...M[i]);
        m.scale.multiplyScalar(0.95);
        m.traverse(q => (q.castShadow = !M[0]));
        m.userData.kier = !i;
        m.userData.widok = !M[0] || k === 'autobus' || M === STAR;
        c.m.add(m);
        siedz(m, 0.4);
        Z.L.push(m);
        Z.M[i] = m;
      });
    }
  }
  if (d < 22) for (const m of c.zal.L) siedz(m, dt);
};
/* w widoku z kabiny własnej głowy nie widać */
G.zalogaJa = v => {
  const m = G.p.car?.zal?.M[0];
  if (m) m.visible = v;
};
