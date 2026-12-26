// HASLO=... node narzedzia/test_licznik.js: licznik na prawdziwym PHP (kopia gry w katalogu tymczasowym): wejście, start, źródło, współbieżność, panel, przeglądarka autora
const { chromium } = require('playwright'), { spawn, execSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const G = path.join(__dirname, '..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'licz-')), PORT = 8791, U = `http://localhost:${PORT}/`, W = [], z = (k, v) => v || W.push(k);
execSync(`cp -r *.js *.css *.html *.json *.bin *.webmanifest *.png lib glosy licznik.php "${D}"`, { cwd: G });
const php = spawn('php', ['-S', `localhost:${PORT}`, '-t', D], { env: { ...process.env, PHP_CLI_SERVER_WORKERS: '6' }, stdio: 'ignore', detached: true });
const dane = () => Object.values(JSON.parse(fs.readFileSync(D + '/licznik-dane.php', 'utf8').split('\n')[1]))[0];
(async () => {
  await new Promise(r => setTimeout(r, 800));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: 960, height: 540 } }), p = await c.newPage(), E = [];
  p.on('pageerror', e => E.push(e.message));
  p.on('console', m => /Content Security|Refused/.test(m.text()) && E.push(m.text()));
  const wejdz = async q => { await p.goto(U + '?q=0&' + q); await p.waitForFunction(() => window.__g?.G.ready, null, { timeout: 60000 }); await p.waitForTimeout(600); };
  await wejdz('licznik&z=tt');
  let d = dane();
  z('wejście', d.wejscie === 1 && d.z_tiktok === 1 && d.u_komputer === 1 && !d.start);
  await p.evaluate(() => document.querySelector('#play').click());
  await p.waitForFunction(() => !document.querySelector('#title'), null, { timeout: 20000 });
  await p.waitForTimeout(600);
  z('start', dane().start === 1);
  z('ciasteczka gry', (await c.cookies()).length === 0);
  await Promise.all([...Array(60)].map(() => fetch(U + 'licznik.php?k=wejscie&z=instagram', { method: 'POST' })));
  z('współbieżność ' + dane().z_instagram, dane().z_instagram === 60 && dane().wejscie === 61);
  z('śmieci', (await fetch(U + 'licznik.php?k=<x>&z=tiktok', { method: 'POST' })).status === 400);
  z('obca strona', (await fetch(U + 'licznik.php?k=wejscie', { method: 'POST', headers: { 'sec-fetch-site': 'cross-site' } })).status === 400);
  z('dane niewidoczne', !/wejscie/.test(await (await fetch(U + 'licznik-dane.php')).text()));
  z('panel zamknięty', !/Od początku/.test(await (await fetch(U + 'licznik.php')).text()));
  await p.goto(U + 'licznik.php');
  await p.fill('input', 'zle');
  await p.click('button');
  z('złe hasło', await p.locator('text=Złe hasło').count());
  if (process.env.HASLO) {
    await p.fill('input', process.env.HASLO);
    await p.click('button');
    await p.setViewportSize({ width: 420, height: 860 });
    z('panel', /Odpoczątku61/.test((await p.textContent('.k')).replace(/\s/g, '')));
    await p.screenshot({ path: os.tmpdir() + '/licznik.png' });
    await wejdz('licznik');
    z('autor nieliczony', dane().wejscie === 61);
  }
  fs.writeFileSync(D + '/licznik-dane.php', 'popsute');
  z('uszkodzony plik nietknięty', (await fetch(U + 'licznik.php?k=wejscie', { method: 'POST' })).status === 500 && fs.readFileSync(D + '/licznik-dane.php', 'utf8') === 'popsute');
  z('błędy ' + E, !E.length);
  await b.close();
})().catch(e => W.push('ERR ' + e.message)).finally(() => {
  try { process.kill(-php.pid); } catch {}
  fs.rmSync(D, { recursive: true, force: true });
  console.log(W.length ? 'BŁĄD ' + W.join('\n') : 'OK' + (process.env.HASLO ? '' : ' (bez HASLO panel niesprawdzony)'));
  process.exit(W.length ? 1 : 0);
});
