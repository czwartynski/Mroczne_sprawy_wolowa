// Start gry, HUD, mapa, menu.
import * as THREE from 'three';
import * as W from './world.js';
import * as C from './core.js';
import { $, ui, toast, modal } from './ui.js';
import { loadPeople, setupPeopleEnv } from './people.js';
import * as Snd from './audio.js';
import { setupCity, openMenu, openInv } from './city.js';
import { setupUlica } from './ulica.js';
import { setupOkna } from './okna.js';
import { setupTarg } from './targ.js';
import { pwa } from './zapis.js';
import { WERSJA, DATA } from './wersja.js';
import { kawa } from './kawa.js';
{
  const w = document.createElement('small');
  w.id = 'wer';
  w.textContent = `wersja ${WERSJA}, ${DATA}`;
  document.querySelector('#title')?.append(kawa('naT'), w);
}
import { setupZycie } from './zycie.js';
import { setupKronika } from './kronika.js';
import { setupTlum } from './tlum.js';
import { setupAuta } from './auta.js';
import { setupAkcja } from './akcja.js';
import { setupRozmowy } from './rozmowy.js';
import { setupPamiec } from './pamiec.js';
import { setupPoczatek } from './poczatek.js';
import { setupSzyldy } from './szyldy.js';
import { setupKlub } from './klub.js';
import { setupEkran } from './ekran.js';
import { setupWiezienie } from './wiezienie.js';
import { setupBar } from './bar.js';
import { setupBron } from './bron.js';
import { setupLokale } from './lokale.js';
import { setupRowery } from './rowery.js';
import { setupWalka } from './walka.js';
import { setupWatki } from './watki.js';
import { setupSwiat, ustawienia, wyborTrud } from './swiat.js';
import { setupMelina, wybierzMeline } from './melina.js';
import { setupAkcje } from './akcje.js';
import { setupGraty, karta } from './graty.js';
import { setupWspin, ruch as wspin } from './wspin.js';
import { wybierzRemize } from './pokoje.js';
import { setupSasiedzi } from './sasiedzi.js';
import { setupGodzina } from './godzina.js';
import { setupWesele } from './wesele.js';
import { setupRuch } from './ruch.js';
import { setupKamery } from './kamery.js';
import './zaloga.js';
import { setupDotyk } from './dotyk.js';
import { setupPad } from './pad.js';
import { setupKieszenie } from './kieszenie.js';
import { setupFizyka } from './fizyka.js';
import { dziennik } from './dziennik.js';
import { setupCel, rysujDroge, zMapy, doWatku, doZlecenia, ustaw, wybrany, miejsca } from './cel.js';
import { rysujNazwy, setupUlice } from './ulice.js';
import { setupZaMurem } from './zamurem.js';
import './scenki.js';
import { setupKogut } from './kogut.js';
import { setupStraz } from './straz.js';
import { setupCentrala } from './centrala.js';
import { setupDyzur } from './dyzur.js';
import { setupFoto } from './foto.js';
import { setupDzwieki } from './dzwieki.js';
import { setupDrobne } from './drobne.js';
import { taksowka } from './taxi.js';
import { licz } from './licznik.js';
import { setupRooms } from './rooms.js';
import { setupStory, runStory, setPrison } from './story.js';
const { G } = C;
let mm;
const data = d => new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(1962, 7, d)).replace(' r.', '');
function drawMap(x, w, h, cx, cz, k, rot, big) {
  x.save();
  x.fillStyle = '#121211';
  x.fillRect(0, 0, w, h);
  x.translate(w / 2, h / 2);
  x.rotate(rot);
  x.scale(k, k);
  x.translate(-(cx - W.X0), -(cz - W.Z0));
  x.drawImage(W.mapCv, 0, 0);
  const dot = (a, b, c, r = 5) => {
    x.fillStyle = c;
    x.beginPath();
    x.arc(a - W.X0, b - W.Z0, r / k, 0, 7);
    x.fill();
  };
  if (big)
    for (const q of G.strefy?.() || []) {
      x.fillStyle = q.c + '26';
      x.strokeStyle = q.c;
      x.lineWidth = 2 / k;
      x.beginPath();
      x.arc(q.x - W.X0, q.z - W.Z0, q.r, 0, 7);
      x.fill();
      x.stroke();
      x.save();
      x.translate(q.x - W.X0, q.z - W.Z0 - q.r);
      x.rotate(-rot);
      x.scale(1 / k, 1 / k);
      x.fillStyle = q.c;
      x.font = 'bold 13px "Courier Prime",monospace';
      x.textAlign = 'center';
      x.fillText(q.n, 0, -5);
      x.restore();
    }
  rysujDroge(x, k, big);
  {
    const c = x.canvas,
      sk = c.width / (c.clientWidth || c.width);
    if (big || sk < 2.2) rysujNazwy(x, k, Math.round((big ? 12 : 11) * sk), cx, cz, w, h);
  }
  for (const q of G.spots)
    if (q.icon && G.widac(q) && (!q.when || q.when())) {
      x.save();
      x.translate(q.x - W.X0, q.z - W.Z0);
      x.rotate(-rot);
      x.scale(1 / k, 1 / k);
      x.fillStyle = q.ic || '#e9b44c';
      x.beginPath();
      x.arc(0, 0, big ? 11 : 13, 0, 7);
      x.fill();
      x.fillStyle = '#111';
      x.font = 'bold 15px sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(q.icon, 0, 1);
      if (big) {
        x.textAlign = 'left';
        x.font = '13px "Courier Prime",monospace';
        x.lineWidth = 3;
        x.strokeStyle = '#121211';
        x.strokeText(q.name || '', 15, 1);
        x.fillStyle = '#ece4d2';
        x.fillText(q.name || '', 15, 1);
      }
      x.restore();
    }
  for (const a of G.actors)
    if (!a.down && (a.kind === 'mo' || a.kind === 'guard') && (big ? G.reveal > G.time : Math.hypot(a.x - G.p.x, a.z - G.p.z) < 70)) {
      x.save();
      x.translate(a.x - W.X0, a.z - W.Z0);
      x.rotate(-a.yaw);
      x.fillStyle = a.bribed ? '#6b9a5a44' : a.al > 0.5 || a.hostile ? '#ff4a3a66' : '#7fb0ff44';
      x.beginPath();
      x.moveTo(0, 0);
      x.arc(0, 0, 18, Math.PI / 2 - 0.9, Math.PI / 2 + 0.9);
      x.fill();
      x.restore();
      dot(a.x, a.z, a.bribed ? '#8fd06a' : '#7fb0ff', 6);
    }
  for (const c of G.cars) if (c.ai === 'chase') dot(c.x, c.z, '#4a80ff', 8);
  for (const a of G.actors) if (a.kind === 'gang' && a.hostile) dot(a.x, a.z, '#e9b44c', 5);
  for (const q of G.oczy || [])
    if (big ? q.met || !q.far : !q.far) {
      dot(q.x, q.z, '#0b0b0c', q.r + 2);
      dot(q.x, q.z, q.c, q.r);
      if (big && q.n) {
        x.save();
        x.translate(q.x - W.X0, q.z - W.Z0);
        x.rotate(-rot);
        x.scale(1 / k, 1 / k);
        x.fillStyle = q.c;
        x.font = '12px "Courier Prime",monospace';
        x.textAlign = 'left';
        x.fillText(q.n, 9, 4);
        x.restore();
      }
    }
  const gl = G.glowny?.(),
    mk = [
      ...(G.zlec?.()?.mk || []).map(m => [m, '#e9b44c', 9]),
      ...(G.story?.mk || []).slice(1).map(m => [m, '#ff3b2f', 7]),
      ...(gl ? [[gl, '#ff3b2f', big ? 13 : 12]] : [])
    ];
  for (const [m, c, R0] of mk) {
    let a = m.x,
      b = m.z;
    if (!big) {
      const R = w / 2 / k - 14 / k,
        d = Math.hypot(a - cx, b - cz);
      if (d > R) {
        a = cx + ((a - cx) * R) / d;
        b = cz + ((b - cz) * R) / d;
      }
    } else if (m === gl) {
      const A = (w / 2 - 22) / k,
        B = (h / 2 - 22) / k,
        q = Math.max(Math.abs(a - cx) / A, Math.abs(b - cz) / B);
      if (q > 1) {
        a = cx + (a - cx) / q;
        b = cz + (b - cz) / q;
      }
    }
    if (R0 > 10) dot(a, b, '#fff', R0 + 3);
    else dot(a, b, '#0b0b0c', R0 + 3);
    dot(a, b, c, R0);
    if (R0 > 10) dot(a, b, '#fff', 4);
  }
  x.save();
  x.translate(cx * (big ? 0 : 1) + (big ? G.p.x : 0) - W.X0, (big ? G.p.z : cz) - W.Z0);
  x.rotate(-(G.p.car ? G.p.car.yaw : G.p.yaw));
  {
    /* gdzie jestem: zielona strzałka i pulsujący pierścień */ const f = (performance.now() / 1300) % 1,
      S = big ? Math.min(3, Math.max(1, x.canvas.width / (x.canvas.clientWidth || x.canvas.width))) * 1.1 : 1.35;
    x.scale(S / k, S / k);
    x.strokeStyle = `rgba(92,255,122,${(1 - f).toFixed(2)})`;
    x.lineWidth = 4;
    x.beginPath();
    x.arc(0, 0, 14 + f * 26, 0, 7);
    x.stroke();
    x.fillStyle = '#0b0b0cb0';
    x.beginPath();
    x.arc(0, 0, 19, 0, 7);
    x.fill();
    x.fillStyle = '#5cff7a';
    x.strokeStyle = '#06240c';
    x.lineWidth = 2.5;
    x.beginPath();
    x.moveTo(0, 20);
    x.lineTo(13, -13);
    x.lineTo(0, -6);
    x.lineTo(-13, -13);
    x.closePath();
    x.fill();
    x.stroke();
  }
  x.restore();
  x.restore();
}
G.hud = () => {
  const p = G.p;
  $('#hud').classList.toggle('off', !G.on || ui.open > 0 || !!G.cine);
  $('#menu').hidden = !G.on || !!G.photo;
  if (!G.on) return;
  const o = $('#obj');
  const t = [G.story?.obj, G.zlec?.()?.obj, G.story?.title || ''];
  if (o._ !== t.join()) {
    o._ = t.join();
    o.innerHTML = '';
    if (t[0]) {
      const b = document.createElement('b');
      b.textContent = t[2];
      const q = document.createElement('p');
      q.textContent = t[0];
      o.append(b, q);
    }
    if (t[1]) {
      const q = document.createElement('p');
      q.className = 'job';
      q.textContent = t[1];
      o.append(q);
    }
  }
  const st = $('#stars');
  st.innerHTML = G.stars ? '★'.repeat(G.stars) + '<i>' + '★'.repeat(5 - G.stars) + '</i>' : '';
  st.classList.toggle('bl', G.stars > 0 && G.time - G.seen > 3);
  $('#cash').textContent = Math.floor(C.s.money).toLocaleString('pl-PL') + ' zł';
  $('#clock').textContent = `${String((C.s.t / 60) | 0).padStart(2, '0')}:${String((C.s.t % 60) | 0).padStart(2, '0')}, ${data(C.s.day)}`;
  $('#hp').style.width = Math.max(0, p.hp) + '%';
  const zy = C.s.zyc;
  if (zy)
    for (const k of ['glod', 'sen']) {
      const q = $('#' + k);
      q.style.width = zy[k] + '%';
      q.style.background = zy[k] < 20 ? '#c8281e' : '';
    }
  $('#vis').style.width = p.vis * 100 + '%';
  $('#eye').textContent = p.cr ? (p.vis < 0.3 ? 'Ukryty w cieniu' : 'Skradasz się') : p.vis < 0.3 ? 'W cieniu' : 'Widoczny';
  $('#speed').textContent = p.car ? Math.abs((p.car.v * 3.6) | 0) + ' km/h' + (p.car.pal !== undefined ? `, bak ${Math.ceil(p.car.pal)}%` : '') : '';
  const pr = $('#prompt'),
    L = G.photo
      ? []
      : [
          ...new Set(
            C.candidates()
              .map(q => q.label)
              .filter(Boolean)
          )
        ].slice(0, C.dotyk ? 3 : 1),
    zn = G.padE?.() || (C.dotyk ? '' : 'E'),
    tx = L.join('|') + zn;
  if (pr._ !== tx) {
    pr._ = tx;
    pr.innerHTML = '';
    for (const t of L) {
      const b = document.createElement('button');
      if (zn) {
        const k = document.createElement('b');
        k.textContent = zn;
        b.append(k);
      }
      b.append(t);
      b.onclick = () => {
        if (!ui.open)
          C.candidates()
            .find(q => q.label === t)
            ?.fn();
      };
      pr.append(b);
    }
  }
  const x = mm.getContext('2d');
  drawMap(x, 352, 352, p.x, p.z, p.car ? 1.5 : 2.3, 0, false);
};
C.KEYS.KeyM = () => {
  const o = modal(
    '<button class="x">Zamknij</button><h2>Wołów</h2><p style="margin:0 0 6px"></p><div class="mapb"><button class="op">Prowadź do głównego wątku</button><button class="op">Prowadź do zlecenia</button><button class="op">Usuń cel</button><button class="op">Porzuć zlecenie</button><button class="op">Gdzie jestem</button><select class="op" aria-label="Znane miejsca"></select><button class="op" aria-label="Przybliż">+</button><button class="op" aria-label="Oddal">−</button></div><canvas width="1240" height="780" style="width:min(100%,max(460px,calc((94vh - 205px)*1.59)));margin:10px auto 0;touch-action:none;display:block;background:#121211;cursor:grab"></canvas>'
  );
  const c = o.s.querySelector('canvas'),
    x = c.getContext('2d');
  let k = 1.1,
    cx = G.p.indoor ? 400 : G.p.x,
    cz = G.p.indoor ? 0 : G.p.z,
    d = null;
  const r = () => {
    drawMap(x, 1240, 780, cx, cz, k, 0, true);
    x.strokeStyle = '#ece4d288';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(608, 390);
    x.lineTo(632, 390);
    x.moveTo(620, 378);
    x.lineTo(620, 402);
    x.stroke();
  };
  const opis = () => {
      o.s.querySelector('p').textContent =
        `Dotknij albo kliknij miejsce, a poprowadzę do niego. Czerwona kropka to główny wątek.${wybrany() ? ` Teraz: ${wybrany().n}.` : ''}`;
      B[1].disabled = !G.zlec?.()?.mk?.[0];
      B[3].hidden = !G.job;
      B[2].disabled = !wybrany();
      r();
    },
    B = [...o.s.querySelectorAll('.mapb button.op')],
    zoom = q => {
      k = C.clamp(k * q, 0.5, 4);
      r();
    },
    po = () => {
      setTimeout(() => {
        if (!o.dead) opis();
      }, 120);
    };
  B[0].onclick = () => {
    doWatku();
    po();
  };
  B[1].onclick = () => {
    doZlecenia();
    po();
  };
  B[2].onclick = () => {
    ustaw(null);
    opis();
  };
  B[5].onclick = () => zoom(1.35);
  B[6].onclick = () => zoom(0.74);
  B[4].onclick = () => {
    cx = G.p.indoor ? cx : G.p.x;
    cz = G.p.indoor ? cz : G.p.z;
    k = Math.max(k, 1.6);
    r();
  };
  let pew = 0;
  B[3].onclick = () => {
    if (!pew) {
      pew = 1;
      B[3].textContent = 'Na pewno porzucić?';
      return;
    }
    const j = G.job;
    o.close();
    j?.fail('Zlecenie porzucone');
  };
  const se = o.s.querySelector('select'),
    Mi = miejsca(),
    LI = [...Mi.B, ...Mi.L, ...Mi.M, ...Mi.O];
  {
    const op = (t, v) => {
        const e = document.createElement('option');
        e.textContent = t;
        e.value = v;
        return e;
      },
      gr = (t, L) => {
        if (!L.length) return;
        const g = document.createElement('optgroup');
        g.label = t;
        for (const q of L)
          g.append(
            op(
              `${q.n}${q.ile > 1 ? ', najbliższe z ' + q.ile : ''} (${q.d > 950 ? (q.d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(q.d / 10) * 10 + ' m'})`,
              LI.indexOf(q)
            )
          );
        se.append(g);
      };
    se.append(op('Wybierz miejsce z listy…', ''));
    gr('Najbliżej', Mi.B);
    gr('Ludzie i sprawy', Mi.L);
    gr('Sklepy, praca, urzędy', Mi.M);
    gr('Do odkrycia', Mi.O);
    se.onchange = () => {
      const q = LI[+se.value];
      if (se.value === '' || !q) return;
      ustaw({ x: q.x, z: q.z, n: q.n });
      cx = (q.x + (G.p.indoor ? q.x : G.p.x)) / 2;
      cz = (q.z + (G.p.indoor ? q.z : G.p.z)) / 2;
      po();
    };
  }
  const puls = setInterval(() => (o.dead ? clearInterval(puls) : d || r()), 70);
  opis();
  /* klawiatura: strzałki przesuwają, Enter zaznacza środek */ const kd = e => {
    if (o.dead) return removeEventListener('keydown', kd, true);
    const q = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code];
    if (q) {
      cx += (q[0] * 60) / k;
      cz += (q[1] * 60) / k;
      kr = 1;
      r();
    } else if (e.code === 'Enter' && kr) {
      zMapy(cx, cz, 16 / k);
      opis();
    } else if (['Equal', 'NumpadAdd'].includes(e.code)) zoom(1.25);
    else if (['Minus', 'NumpadSubtract'].includes(e.code)) zoom(0.8);
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  let kr = 0;
  addEventListener('keydown', kd, true);
  o.onclose = () => removeEventListener('keydown', kd, true);
  let st = null;
  c.onpointerdown = e => {
    st = [e.clientX, e.clientY];
    d = [e.clientX, e.clientY];
    c.setPointerCapture(e.pointerId);
  };
  c.onpointercancel = () => {
    d = st = null;
  };
  c.onpointerup = e => {
    d = null;
    if (!st) return;
    const m = Math.hypot(e.clientX - st[0], e.clientY - st[1]);
    st = null;
    if (m > (e.pointerType === 'mouse' ? 5 : 12)) return;
    const b = c.getBoundingClientRect(),
      f = 1240 / b.width / k;
    zMapy(cx + (e.clientX - b.left - b.width / 2) * f, cz + (e.clientY - b.top - b.height / 2) * f, 20 * f);
    opis();
  };
  c.onpointermove = e => {
    if (!d) return;
    const f = 1240 / c.clientWidth / k;
    cx -= (e.clientX - d[0]) * f;
    cz -= (e.clientY - d[1]) * f;
    d = [e.clientX, e.clientY];
    r();
  };
  c.onwheel = e => {
    e.preventDefault();
    k = C.clamp(k * (e.deltaY < 0 ? 1.18 : 0.85), 0.5, 4);
    r();
  };
};
C.KEYS.KeyI = () => openInv();
C.KEYS.KeyB = () => dziennik();
C.KEYS.Escape = () => (G.foto ? G.trybFoto() : G.photo ? C.KEYS.KeyC() : openMenu());
C.KEYS.KeyR = () => {
  if (G.focus > 10) G.slowOn = G.slowOn ? 0 : 1;
};
async function boot() {
  mm = $('#mm');
  const M = await (await fetch('map.json')).json();
  await loadPeople();
  await document.fonts?.load('64px Anton').catch(() => {});
  C.initScene();
  setupPeopleEnv(C.R);
  W.build(M, C.scene);
  setupCity();
  setPrison(M.prison);
  setupStory();
  wybierzMeline();
  wybierzRemize();
  setupRooms();
  setupUlica();
  setupTarg();
  setupOkna();
  setupZycie();
  setupKronika();
  setupTlum();
  setupAuta();
  setupAkcja();
  setupRozmowy();
  setupPamiec();
  setupWiezienie();
  setupWatki();
  setupSwiat();
  G.ustawienia = ustawienia;
  setupMelina();
  setupAkcje(M);
  G.taksowka = taksowka;
  setupDrobne();
  setupWspin();
  G.wspin = wspin;
  setupGraty();
  G.karta = karta;
  setupSasiedzi();
  setupGodzina();
  setupWesele();
  setupRuch();
  setupFoto();
  setupKamery();
  setupUlice();
  setupZaMurem();
  setupDotyk();
  setupPad();
  setupKieszenie();
  setupFizyka();
  setupCel();
  setupCentrala();
  setupDyzur();
  setupKogut();
  setupStraz();
  setupBar();
  setupBron();
  setupWalka();
  setupLokale();
  setupRowery();
  setupDzwieki();
  setupKlub();
  setupEkran();
  setupSzyldy();
  setupPoczatek();
  W.build.finishLight();
  const d = W.places.dworzec.door;
  const had = C.load();
  wyborTrud();
  C.spawnPlayer(d.x, d.z);
  if (had && C.s.pos) C.tele(...C.s.pos);
  C.input();
  let a = 0;
  const orbit = (cam, dt) => {
    a += dt * 0.035;
    const r = W.places.ratusz.door,
      q = Math.sin(a) * 0.5;
    cam.position.set(r.x + r.nx * 24 + r.nz * (q * 26 + 6), 2.4 + q, r.z + r.nz * 24 - r.nx * (q * 26 + 6));
    cam.lookAt(r.x - r.nz * 9, 8.5, r.z + r.nx * 9);
  };
  G.cine = orbit;
  if (new URLSearchParams(location.search).get('q')) {
    C.quality(+new URLSearchParams(location.search).get('q'));
    G.autoQ = 0;
  }
  C.startLoop();
  const play = $('#play'),
    ng = $('#newg');
  const go = async nw => {
    Snd.start();
    if (nw && !G.keep) {
      C.reset();
      C.dress('plaszcz');
      C.tele(d.x, d.z);
    }
    $('#title').remove();
    licz('start');
    G.cine = null;
    G.on = true;
    G.p.hp = C.s.hp || 100;
    window.claude?.hot?.snapshot?.(() => ({ s: C.s, on: 1 }));
    runStory();
  };
  play.textContent = had && C.s.m + (C.s.fl.started ? 1 : 0) > 0 ? 'Graj dalej' : 'Graj';
  play.disabled = false;
  play.onclick = () => go(!had);
  if (had) {
    ng.hidden = false;
    ng.onclick = () => go(true);
  }
  const hot = h => {
    if (h?.on && h.s) {
      C.setS(h.s);
      C.dress(C.s.look);
      if (C.s.pos) C.tele(...C.s.pos);
      play.textContent = 'Graj dalej';
      play.onclick = () => go(false);
    }
  };
  window.claude?.hot?.ready ? window.claude.hot.ready(hot) : hot(window.claude?.hot?.data);
  setInterval(() => {
    if (G.on && !G.p.indoor) {
      C.s.pos = [G.p.x, G.p.z];
      C.save();
    }
  }, 5000);
  G.ready = true;
  pwa();
}
window.__g = { G, C, W, THREE, ui };
boot().catch(e => {
  console.error(e);
  const b = $('#play');
  if (b) b.textContent = 'Nie udało się uruchomić 3D (WebGL)';
});
