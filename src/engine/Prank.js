import { hubUrl } from './Account.js';
import { desktopHost } from './Host.js';
import { setDisguise, Disguise, visibleCatalog } from './Disguise.js';
import { findGames } from './GameFinder.js';

/**
 * Prank mode (the device being pranked).
 *
 * Someone with this device in their hands starts prank mode from Settings and scans the QR code with their own phone. The
 * moment that phone connects, this arcade turns into a copy of "100 Mimi Games" (see Disguise.js) and takes its orders from the
 * phone: open a game, type in the search box, show a message, turn the screen upside down and so on. When the prankster presses
 * Reveal the app "crashes"; the next time it starts it says who got you, that the real 100 Mimi Games is safe, and offers to go to
 * the real arcade or to prank them back.
 *
 * It is only a show. The phone can do nothing but the fixed list of orders below: no code, no files, no accounts, no saves. Anyone
 * at this device can end it by holding Escape for three seconds, and restarting the app ends it too.
 *
 * Orders travel through the same little relay as the Corruption remote control (hub-server/corruptRelay.js).
 */

const KEY = 'mg.prank.hacked';
export const EFFECTS = ['flip', 'spin', 'shake', 'invert', 'rainbow', 'blur', 'mirror', 'tiny'];
const timeout = (ms) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };
const clip = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n);

let session = null;        // { base, code, token, open, since, info, ... }
let hooks = {};            // { menu, goHome, openGame }
const listeners = new Set();

export const prankState = () => ({ active: !!session?.open, connected: !!session?.connected, name: session?.who || '' });
export const onPrankChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const changed = () => { for (const fn of [...listeners]) { try { fn(prankState()); } catch (e) { console.error(e); } } };

/** Connects the prank to the arcade (menu and navigation). Called once from main.js. */
export function setPrankHooks(h) { hooks = h; }

async function relayBases() {
  const bases = [];
  const add = (b) => { b = String(b || '').replace(/\/+$/, ''); if (b && !bases.includes(b)) bases.push(b); };
  if (typeof location !== 'undefined' && /^https?:$/.test(location.protocol)) add(location.origin);
  try { add(hubUrl()); } catch { /* no hub chosen */ }
  let info = null;
  try { info = await desktopHost()?.info?.(); } catch { /* not the desktop app */ }
  if (info?.ok) add(`http://localhost:${info.port}`);
  return { bases, info };
}

/**
 * Opens a prank session. Resolves to { ok, code, links } (links: the addresses the other phone can open, with the code in them)
 * or { ok:false, msg }.
 */
export async function startPrank() {
  if (session?.open) await stopPrank();
  const { bases, info } = await relayBases();
  let found = null;
  for (const base of bases) {
    try {
      const res = await fetch(`${base}/api/corrupt/open`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', signal: timeout(5000) });
      const j = await res.json();
      if (j.ok) { found = { base, code: j.code, token: j.token }; break; }
    } catch { /* try the next one */ }
  }
  if (!found) return { ok: false, msg: 'Prank mode needs the server inside the Windows app (Host in the menu) or the website\'s server, and none answered.' };
  session = { ...found, open: true, since: 0, connected: false, who: '', info, fx: new Set(), upQueue: [] };
  const here = /\/\/(localhost|127\.0\.0\.1)/.test(found.base);
  const roots = here && info?.addresses?.length ? info.addresses.map((a) => `${info.scheme || 'http'}://${a.ip}:${info.port}`) : [found.base];
  poll();
  pump();
  changed();
  return { ok: true, code: found.code, links: roots.map((r) => `${r}/prank-remote.html?code=${found.code}`) };
}

export async function stopPrank({ keepDisguise = false } = {}) {
  const s = session;
  if (!s) return;
  s.open = false;
  session = null;
  try { await fetch(`${s.base}/api/corrupt/close`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: s.code, token: s.token }), signal: timeout(3000) }); } catch { /* already gone */ }
  clearEffects();
  if (!keepDisguise) { setDisguise(false); hooks.refreshMenu?.(); }
  hideBanner();
  changed();
}

const post = (action, body) => fetch(`${session.base}/api/corrupt/${action}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: session.code, token: session.token, ...body }),
}).then((r) => r.json());

async function poll() {
  const s = session;
  while (s && s.open) {
    try {
      const j = await post('host-poll', { since: s.since });
      if (!j.ok) { stopPrank(); return; }
      s.since = j.last ?? s.since;
      for (const { msg } of j.msgs) if (msg && msg.t === 'prank') order(msg);
    } catch { await new Promise((r) => setTimeout(r, 1500)); }
  }
}

async function pump() {
  const s = session;
  while (s && s.open) {
    await new Promise((r) => setTimeout(r, 400));
    if (!s.upQueue.length) continue;
    const msgs = s.upQueue.splice(0, 20);
    try { await post('up', { msgs }); } catch { /* it will catch up */ }
  }
}

const say = (text) => { if (session?.upQueue) { session.upQueue = session.upQueue.filter((m) => m.t !== 'state' || m.what); session.upQueue.push({ t: 'state', text: clip(text, 120), fx: [...session.fx], disguised: Disguise.on }); } };

/** One order from the phone. Only the cases below do anything. */
function order(m) {
  const s = session;
  if (!s) return;
  switch (m.a) {
    case 'hello':
      s.who = clip(m.name, 30) || 'a friend';
      if (!s.connected) {
        s.connected = true;
        setDisguise(true);
        hooks.refreshMenu?.();
        showBanner();
        changed();
      }
      say('Connected. The arcade now looks like 100 Mimi Games.');
      break;
    case 'open': {
      const q = clip(m.name, 60);
      const hit = findGames(q, visibleCatalog(), {})[0];
      if (hit) { hooks.openGame?.(hit.entry.id); say(`Opened ${hit.entry.name}`); } else say(`No game found for "${q}"`);
      break;
    }
    case 'home': hooks.goHome?.(); say('Back on the menu'); break;
    case 'say': showMessage(clip(m.text, 140)); say(`Showing: ${clip(m.text, 60)}`); break;
    case 'type': ghostType(clip(m.text, 40)); say(`Typing "${clip(m.text, 30)}" in the search box`); break;
    case 'fx': {
      if (!EFFECTS.includes(m.name)) break;
      if (m.on === false) { s.fx.delete(m.name); document.body.classList.remove(`pk-${m.name}`); } else { s.fx.add(m.name); document.body.classList.add(`pk-${m.name}`); }
      say(`${m.name} ${m.on === false ? 'off' : 'on'}`);
      break;
    }
    case 'clear': clearEffects(); say('Effects cleared'); break;
    case 'beep': beep(); say('Beep'); break;
    case 'reveal': reveal(clip(m.name, 30) || s.who || 'a friend'); break;
    default: break;
  }
}

function clearEffects() {
  for (const e of EFFECTS) document.body.classList.remove(`pk-${e}`);
  session?.fx.clear();
}

function beep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'square'; o.frequency.value = 880; g.gain.value = 0.08;
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.25);
    setTimeout(() => ctx.close(), 600);
  } catch { /* no sound available */ }
}

/** A plain pop-up message on top of everything (the arcade's own look, nothing scary). */
function showMessage(text) {
  if (!text) return;
  const box = document.createElement('div');
  box.className = 'pk-msg';
  box.innerHTML = '<div class="pk-msg-card"><div class="pk-msg-text"></div><button type="button">OK</button></div>';
  box.querySelector('.pk-msg-text').textContent = text;
  box.querySelector('button').onclick = () => box.remove();
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 15000);
}

/** Types into the menu's search box one letter at a time, as if by an invisible hand. */
function ghostType(text) {
  const input = document.querySelector('.menu-tools input');
  if (!input || !text) return;
  input.value = '';
  let i = 0;
  const step = () => {
    if (!input.isConnected || i >= text.length) return;
    input.value += text[i++];
    input.dispatchEvent(new Event('input', { bubbles: true }));
    setTimeout(step, 140);
  };
  step();
}

// ------------------------------------------------------------------ the way out

let banner = null;
let escTimer = 0;
function showBanner() { /* nothing visible: the disguise has to be convincing. The way out is holding Escape (see below). */ }
function hideBanner() { banner = null; }

addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || e.repeat || !session?.connected) return;
  clearTimeout(escTimer);
  escTimer = setTimeout(() => { toast('Prank mode off'); stopPrank(); }, 3000);
}, true);
addEventListener('keyup', (e) => { if (e.key === 'Escape') clearTimeout(escTimer); }, true);

function toast(text) {
  const t = document.createElement('div');
  t.className = 'pk-toast';
  t.textContent = text;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2500);
}

// ------------------------------------------------------------------ the reveal

/** Remembers who did it, shows a fake crash, then closes the app (or waits for a reload in a browser). */
function reveal(name) {
  localStorage.setItem(KEY, JSON.stringify({ by: name, at: Date.now() }));
  const s = session;
  if (s) { s.upQueue.push({ t: 'state', text: 'Revealed! It crashed.', fx: [], disguised: true }); }
  const crash = document.createElement('div');
  crash.className = 'pk-crash';
  crash.innerHTML = '<div class="pk-crash-glitch"></div><div class="pk-crash-box" hidden><b>100 Mimi Games</b><span>has stopped working</span><small>Windows is closing the program…</small></div>';
  document.body.appendChild(crash);
  setTimeout(() => { crash.querySelector('.pk-crash-glitch').remove(); crash.classList.add('dark'); crash.querySelector('.pk-crash-box').hidden = false; }, 2200);
  setTimeout(() => { stopPrank({ keepDisguise: true }); }, 3000);
  setTimeout(() => { try { window.close(); } catch { /* a browser tab cannot close itself: it waits for a reload */ } }, 6500);
}

/** Set by a reveal and cleared once the person has seen the hacked screen. */
export const pendingHack = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
export const clearHack = () => { try { localStorage.removeItem(KEY); } catch { /* private mode */ } };
