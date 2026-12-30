// Browser test of the start of the arcade: the look up at the sky and the plane drop (needs the page at the address given, http://127.0.0.1:5174/ if none, and Playwright).
import { chromium } from 'playwright';

const BASE = process.argv[2] || 'http://127.0.0.1:5174/';
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failures = 0;
const ok = (n, c, x = '') => { if (!c) failures++; console.log(c ? 'PASS' : 'FAIL', n, x); };
const errs = [];

/** Opens the arcade in a small window, with the plain sky unless `world` (much quicker to draw here; the drop itself is the same). */
async function open({ query = '', init, settings = {}, world = false, route, ...opts } = {}) {
  const ctx = await b.newContext({ viewport: { width: 560, height: 360 }, ...opts });
  const p = await ctx.newPage();
  if (route) await p.route('**/opening-sky.webp', route);
  p.on('pageerror', (e) => errs.push(String(e)));
  if (init) await p.addInitScript(init);
  await p.addInitScript((s) => { if (!localStorage.getItem('mg.settings.v1')) localStorage.setItem('mg.settings.v1', JSON.stringify(s)); }, world ? settings : { bgProps: false, ...settings });
  await p.goto(BASE + query, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__mimiEngine, null, { timeout: 30000 });
  return p;
}
const flying = (p) => p.evaluate(() => !!window.__mimiEngine.idleScene?.drop);
/** Moves the show on to `t` seconds and lets a couple of frames be drawn. */
const at = (p, t) => p.evaluate((t) => { window.__mimiEngine.idleScene.drop.seek(t); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }, t);
const setting = (p, k) => p.evaluate((k) => JSON.parse(localStorage.getItem('mg.settings.v1') || '{}')[k], k);
const usable = (p) => p.waitForFunction(() => { const m = document.querySelector('.menu'); return m && !m.classList.contains('dropping'); }, null, { timeout: 25000 });
const state = (p) => p.evaluate(() => { const m = document.querySelector('.menu'); return { style: m?.getAttribute('style') || '', cls: m?.className, clicks: m && getComputedStyle(m).pointerEvents, bits: document.querySelectorAll('.drop-hint, .drop-dust').length, hash: location.hash }; });
/** Is the background back to what it always is: the usual haze, no blue sky left, the camera where it belongs? */
const usualBackground = (p) => p.evaluate(() => { const e = window.__mimiEngine; const s = e.idleScene; const f = e.scene.fog; const skies = e.scene.children.filter((c) => c.children?.some((m) => m.geometry?.parameters?.radius === 640)).length; return { opening: !!s.opening, curtain: s.world.curtain, fog: [f.near, f.far, f.color.getHexString()].join(' '), skies }; });
const usual = (u) => !u.opening && u.curtain === null && u.fog === '150 560 c9742c' && u.skies === 0;
const clean = (s) => !/translate|hidden/.test(s.style) && !/dropp/.test(s.cls) && s.clicks === 'auto' && s.bits === 0;
const settled = async (p) => { await p.waitForFunction(() => !window.__mimiEngine.idleScene?.drop && !document.querySelector('.drop-dust, .dropped'), null, { timeout: 15000 }); return state(p); };

const tests = [
  async () => {
    const p = await open({ world: true });
    ok('plays when the arcade opens', await flying(p));
    ok('the menu cannot be clicked in the air', (await state(p)).clicks === 'none');
    await usable(p);
    const s = await settled(p);
    ok('afterwards the menu is exactly as it always was', clean(s), JSON.stringify(s));
    await p.waitForFunction(() => !window.__mimiEngine.idleScene.opening, null, { timeout: 30000 });
    const u = await usualBackground(p);
    ok('and so is the background', usual(u), JSON.stringify(u));
    await p.evaluate(() => document.querySelector('.tile[data-id="orange-slash"]').click());
    await p.waitForFunction(() => location.hash === '#/orange-slash' && !document.querySelector('.menu'));
    await p.evaluate(() => { location.hash = ''; });
    await p.waitForSelector('.menu');
    ok('it does not play again after a game', !(await flying(p)) && clean(await state(p)));
  },
  async () => {
    // One drawn frame at a time, so it is the same on a slow computer: what does the camera do, and what does the menu do?
    const p = await open({ world: true });
    await p.waitForFunction(() => window.__mimiEngine.idleScene.opening?.ready, null, { timeout: 10000 });
    const film = await p.evaluate(() => {
      const e = window.__mimiEngine; e.paused = true;
      const menu = document.querySelector('.menu'); const out = {};
      const frame = (t) => { e.idleScene.drop.seek(t, true); e.idleScene.update(1 / 60); const d = e.camera.getWorldDirection(e.camera.position.clone()); return { up: Math.round((Math.asin(d.y) * 180) / Math.PI), y: e.camera.position.y, x: e.camera.position.x, menu: menu.style.transform, seen: menu.style.visibility !== 'hidden' }; };
      out.start = frame(0.02); out.sky = frame(2.2); out.normal = frame(4.2);
      out.land = Array.from({ length: 24 }, (_, i) => frame(7.46 + i * 0.02));
      return out;
    });
    ok('the camera begins at the bottom, then looks up at the sky, then normal', Math.abs(film.start.up) < 4 && film.start.y < 4 && film.sky.up > 40 && film.normal.up < 12, JSON.stringify([film.start.up, film.sky.up, film.normal.up]));
    ok('there is no menu while it looks at the sky', !film.start.seen && !film.sky.seen);
    const spots = new Set(film.land.map((f) => f.menu)).size;
    const jolts = film.land.filter((f, i) => i && (f.y < film.land[i - 1].y - 1e-6 || Math.abs(f.x - film.land[0].x) > 0.02 || Math.abs(f.up - film.land[0].up) > 1)).length;
    ok('when it lands the menu shakes and the rest of the screen does not', spots > 12 && jolts === 0, `${spots} places, ${jolts} jolts`);
  },
  async () => {
    // Without the photo of the sky (it cannot be loaded, or takes for ever) the show goes on in front of a plain blue one.
    const p = await open({ route: (r) => r.abort() });
    await p.waitForFunction(() => window.__mimiEngine.idleScene.opening?.ready, null, { timeout: 2000 });
    await at(p, 4);
    ok('no photo of the sky: the show goes on without it', await flying(p));
    await p.keyboard.press('Shift');
    ok('...and ends as it should', clean(await settled(p)));
    const slow = await open({ route: () => {} });
    await slow.waitForFunction(() => window.__mimiEngine.idleScene.opening?.ready, null, { timeout: 6000 });
    ok('a photo that takes for ever does not keep you waiting', await flying(slow));
  },
  async () => {
    const p = await open();
    await at(p, 1.2);
    await p.mouse.click(280, 200);
    await p.waitForFunction(() => !document.querySelector('.menu').classList.contains('dropping'), null, { timeout: 4000 });
    const s = await settled(p);
    ok('a click while it looks at the sky skips to the menu and presses nothing', clean(s) && s.hash === '', JSON.stringify(s));
    await p.waitForFunction(() => !window.__mimiEngine.idleScene.opening, null, { timeout: 15000 });
    const u = await usualBackground(p);
    ok('...and the background is as usual a moment later', usual(u), JSON.stringify(u));
  },
  async () => {
    const p = await open();
    await at(p, 4.4);
    await p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'AudioVolumeDown' })));
    ok('a volume key does not skip', await flying(p) && await p.evaluate(() => !!document.querySelector('.drop-hint')));
    await p.keyboard.press('Shift');
    const s = await settled(p);
    ok('a key skips and does nothing else', clean(s) && (await setting(p, 'bgProps')) === false);
    await p.keyboard.press('Shift');
    ok('...and the next press works as usual', (await setting(p, 'bgProps')) === true);
  },
  async () => {
    const p = await open({ hasTouch: true, isMobile: true, viewport: { width: 380, height: 700 } });
    await at(p, 1);
    ok('on a touch screen the hint says tap', (await p.evaluate(() => document.querySelector('.drop-hint').textContent)) === 'Tap to skip');
    await p.touchscreen.tap(190, 560);
    const s = await settled(p);
    ok('a tap skips and opens nothing', clean(s) && s.hash === '', JSON.stringify(s));
  },
  async () => {
    const off = await open({ query: '?drop=off' });
    ok('?drop=off: straight to the menu', !(await flying(off)) && clean(await state(off)));
    const set = await open({ settings: { planeDrop: false } });
    ok('switched off in Settings: straight to the menu', !(await flying(set)) && clean(await state(set)));
    await set.evaluate(() => document.querySelector('.settings-btn').click());
    await set.evaluate(() => document.querySelector('[data-setting="planeDrop"]').click());
    ok('switching it on shows it once', await flying(set));
    await set.evaluate(() => { window.__mimiEngine.idleScene.drop.skip(); });
    ok('...and leaves the menu clean', clean(await settled(set)));
    await set.evaluate(() => document.querySelector('[data-setting="planeDrop"]').click());
    ok('switching it off does not show it', !(await flying(set)));
  },
  async () => {
    const calm = await open({ reducedMotion: 'reduce' });
    ok('people who asked for less motion go straight to the menu', !(await flying(calm)) && clean(await state(calm)));
    const copy = await open({ init: () => { window.__corruptCopy = true; } });
    ok("not inside Corruption's copy of the arcade", !(await flying(copy)));
  },
  async () => {
    const game = await open({ query: '#/orange-slash' });
    await game.waitForFunction(() => !document.querySelector('.menu'));
    ok('opening straight into a game: no aeroplane', !(await flying(game)) && (await state(game)).bits === 0);
    const mid = await open();
    await at(mid, 4.6);
    await mid.evaluate(() => { location.hash = '#/orange-slash'; });
    await mid.waitForFunction(() => !document.querySelector('.menu') && !document.querySelector('.drop-hint'));
    await mid.evaluate(() => { location.hash = ''; });
    await mid.waitForSelector('.menu');
    ok('leaving for a game half-way tidies up', clean(await state(mid)) && !(await flying(mid)));
  },
];
// a few at a time: each page draws a whole 3D world
let next = 0;
await Promise.all([0, 1, 2].map(async () => { while (next < tests.length) { const t = tests[next++]; try { await t(); } catch (e) { ok('(a test stopped early)', false, String(e).slice(0, 200)); } } }));
ok('no page errors', errs.length === 0, [...new Set(errs)].slice(0, 3).join(' | '));
await b.close();
console.log(failures ? `\n${failures} failed.` : '\nAll passed.');
process.exit(failures ? 1 : 0);
