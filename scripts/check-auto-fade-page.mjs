// Browser test of "Fade menu: Auto": the real menu and the real face model in front of a pretend camera, with a made-up person who sits in
// the corner, turns their head, walks away and comes back (needs the page at the address given, http://127.0.0.1:5174/ if none, and
// Playwright). Takes about a minute, because it waits like a person would.
import { chromium } from 'playwright';
import fs from 'node:fs';

const [url = 'http://127.0.0.1:5174/', shot] = process.argv.slice(2);
const FACE = fs.readFileSync(new URL('./lib/pretend-face.js', import.meta.url), 'utf8');
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', n, x); };
const errs = [];
async function open(who) {
  const ctx = await b.newContext({ viewport: { width: 700, height: 500 } }); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(FACE);
  await p.addInitScript(({ who }) => {
    localStorage.setItem('mg.settings.v1', JSON.stringify({ fadeMode: 'auto', planeDrop: false, bgProps: false }));
    const W = 1280, H = 720; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
    window.__cam = cv; window.__who = { x: 0.5, y: 0.45, share: 0.25, yaw: 0, light: 1, there: true, ...who };
    setInterval(() => {
      const w = window.__who; const l = w.light; g.filter = 'none'; g.fillStyle = `rgb(${140 * l},${146 * l},${150 * l})`; g.fillRect(0, 0, W, H); g.fillStyle = `rgb(${96 * l},${88 * l},${80 * l})`; g.fillRect(0, H * 0.8, W, H * 0.2);
      if (w.there) {
        const c = window.pretendHead(w.yaw);
        const k = (w.share * H) / (320 * 0.505);          // share: how much of the picture's height the face takes up
        const hw = c.width * k;
        const hh = c.height * k;
        const x = w.x * W + Math.sin(performance.now() / 900) * 4;
        const y = w.y * H;
        g.filter = `brightness(${l})`;
        g.fillStyle = '#3a4a6a'; g.beginPath(); g.ellipse(x, y + hh * 0.74, hh * 0.46, hh * 0.36, 0, 0, 7); g.fill();
        g.fillStyle = '#c08c6d'; g.fillRect(x - hh * 0.1, y + hh * 0.22, hh * 0.2, hh * 0.24);
        g.drawImage(c, x - hw / 2, y - hh / 2, hw, hh);
        g.filter = 'none';
      }
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${Math.random() * 255 | 0},${Math.random() * 255 | 0},${Math.random() * 255 | 0},.05)`; g.fillRect(Math.random() * W, Math.random() * H, 9, 5); }
    }, 100);
    navigator.mediaDevices.getUserMedia = async (c) => { window.__asked = c.video; return cv.captureStream(10); };
    const q = navigator.permissions.query.bind(navigator.permissions); navigator.permissions.query = (d) => (d.name === 'camera' ? Promise.resolve({ state: 'granted' }) : q(d));
  }, { who });
  await p.goto(url, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__mimiMenu?._presence?.landmarker, null, { timeout: 40000 });
  await p.evaluate(() => {
    window.__mimiEngine.paused = true; const pr = window.__mimiMenu._presence;
    pr.__ms = []; const real = pr._readModel.bind(pr); pr._readModel = () => { const t = performance.now(); real(); pr.__ms.push(performance.now() - t); };
  });
  return p;
}
const see = (p) => p.evaluate(() => { const m = window.__mimiMenu; const c = m._presence; return { state: c.state(), guess: c.guess, faded: document.querySelector('.menu').classList.contains('faded'), yaw: c.attention.learned && Math.round(c.attention.learned.yaw), at: c._at && { x: +(c._at.x / 1280).toFixed(2), size: +(c._at.size / 720).toFixed(2), yaw: Math.round(c._at.yaw), pitch: Math.round(c._at.pitch) } }; });
const set = (p, w) => p.evaluate((w) => { Object.assign(window.__who, w); }, w);
/** Waits until `test` holds and says how many seconds that took (or null). */
const until = async (p, test, most) => { const t = Date.now(); while (Date.now() - t < most * 1000) { if (test(await see(p))) return (Date.now() - t) / 1000; await p.waitForTimeout(100); } return null; };
const ms = (p) => p.evaluate(() => { const a = window.__mimiMenu._presence.__ms; const s = [...a].sort((x, y) => x - y); return `${s.length} looks, middle ${s[s.length >> 1]?.toFixed(0)} ms, longest ${s.at(-1)?.toFixed(0)} ms`; });

await Promise.all([
  (async () => {
    const p = await open({ x: 0.5, share: 0.25 });
    let t = await until(p, (s) => s.state === 'here', 6); let s = await see(p);
    ok('somebody in the middle, looking', t !== null && s.guess.includes('looking at the screen'), JSON.stringify(s));
    if (shot) fs.writeFileSync(shot, Buffer.from((await p.evaluate(() => window.__cam.toDataURL())).split(',')[1], 'base64'));
    ok('the camera is asked for a wide, sharp picture', await p.evaluate(() => window.__asked.width.ideal >= 1280 && window.__asked.height.ideal >= 720));
    await set(p, { there: false });
    t = await until(p, (x) => x.faded, 16); ok('they walk away: the menu fades after about ten seconds', t > 8 && t < 14, `${t} s`);
    await set(p, { there: true, x: 0.94, share: 0.11, y: 0.4 });
    t = await until(p, (x) => !x.faded, 8); s = await see(p); ok('they come back, small and in the far corner: the menu is back', t !== null && t < 6, `${t} s ${JSON.stringify(s)}`);
    await set(p, { yaw: 60 }); const t0 = Date.now();
    t = await until(p, (x) => x.faded, 16); s = await see(p); ok('they turn away at once: it still stays about ten seconds, then fades', t > 8.5 && t < 13, `${t} s ${JSON.stringify(s)}`);
    await set(p, { yaw: 0 });
    t = await until(p, (x) => !x.faded, 6); ok('they look again: it comes back at once', t !== null && t < 3, `${t} s`);
    console.log('  time per look:', await ms(p));
  })(),
  (async () => {
    const p = await open({ x: 0.2, share: 0.16, yaw: 45 });
    await until(p, (x) => x.guess.includes('person'), 6);
    for (let i = 0; i < 24; i++) { await p.mouse.move(100 + i * 9, 200); await p.waitForTimeout(200); }
    let s = await see(p); ok('playing on another screen: it learns that way of sitting from the mouse', Math.abs(s.yaw) > 20 && s.state === 'here', JSON.stringify(s)); const learned = s.yaw;
    await p.waitForTimeout(13000); s = await see(p); ok('...and the menu stays without touching anything', !s.faded && s.state === 'here', JSON.stringify(s));
    await set(p, { yaw: -60 }); const t = await until(p, (x) => x.faded, 14); s = await see(p); ok('looking the other way fades it', t !== null, `${t} s ${JSON.stringify(s)}`);
    await set(p, { there: false }); await p.waitForTimeout(500);
    for (let i = 0; i < 30; i++) { await p.mouse.move(300 - i * 5, 220); await p.waitForTimeout(200); }
    s = await see(p); ok('it says so when it cannot see who uses the mouse', s.state === 'blind' && /cannot see you/.test(s.guess), JSON.stringify(s));
    await p.waitForTimeout(13000); s = await see(p); ok('...and does not fade the menu under them', !s.faded, JSON.stringify(s));
    console.log('  time per look:', await ms(p));
  })(),
  (async () => {
    const p = await open({ x: 0.7, share: 0.2, light: 0.1 });
    const t = await until(p, (s) => s.state === 'here', 8); const s = await see(p); ok('in a very dark room it still finds them', t !== null, `${t} s ${JSON.stringify(s)}`);
    const got = []; for (const yaw of [0, 15, 30, 45, 60, 75]) { await set(p, { light: 1, share: 0.3, x: 0.5, yaw }); await p.waitForTimeout(1300); const v = await see(p); got.push(`${yaw}:${v.at ? v.at.yaw : '-'}`); } console.log('  how far it thinks the head is turned:', got.join('  '));
  })(),
]);
ok('no page errors', !errs.length, [...new Set(errs)].slice(0, 3).join(' | '));
await b.close(); console.log(bad ? `${bad} FAILED` : 'All passed'); process.exit(bad ? 1 : 0);
