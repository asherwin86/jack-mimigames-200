import { startPrank, stopPrank, prankState, onPrankChange } from '../engine/Prank.js';

/**
 * Prank mode: the window you use at the device you are about to prank.
 *   1. Type your name (the "hacked by" screen shows it) and press Start.
 *   2. A QR code appears. Scan it with your own phone: the page it opens connects by itself.
 *   3. The moment it connects this window closes and the arcade turns into "100 Mimi Games"; the phone gives the orders.
 * The second half is for the other way round: you got pranked, now type the address and code shown on THEIR device to take over it.
 */
let open = null;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const NAME_KEY = 'mg.prank.name';
const savedName = () => { try { return localStorage.getItem(NAME_KEY) || ''; } catch { return ''; } };

export function openPrankDialog({ mode = 'start' } = {}) {
  if (open) return;
  const root = document.createElement('div');
  root.className = 'acct-backdrop';
  document.body.appendChild(root);
  let off = null;
  const close = () => { off?.(); root.remove(); removeEventListener('keydown', onKey, true); open = null; };
  const onKey = (e) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); if (prankState().active && !prankState().connected) stopPrank(); close(); } };
  addEventListener('keydown', onKey, true);
  root.addEventListener('mousedown', (e) => { if (e.target === root && !prankState().active) close(); });
  open = { close };

  const showStart = () => {
    root.innerHTML = `
      <div class="acct-card inst" role="dialog" aria-label="Prank mode">
        <button class="acct-x" data-act="close" aria-label="Close">&times;</button>
        <h2>Prank mode</h2>
        <p class="acct-note">Make this device look like the real <b>100 Mimi Games</b> while <b>your phone</b> gives it orders: open games, type in the search box, pop up messages, turn the screen upside down… When you press <b>Reveal</b> it crashes, and next time it starts it says who got it.</p>
        <p class="acct-note">It is only a show: nothing on this device is changed or deleted, and your phone can only press the buttons on its page. <b>To stop it any time, hold Escape for 3 seconds.</b></p>
        <label class="acct-label">Your name (shown on the "hacked by" screen)
          <input type="text" data-el="name" maxlength="30" placeholder="a friend" value="${esc(savedName())}" autocomplete="off">
        </label>
        <div class="inst-row">
          <button class="acct-btn primary" data-el="start">Start prank</button>
          <button class="acct-btn" data-el="other">I got pranked: take over their device</button>
        </div>
        <p class="acct-fine" data-el="msg" aria-live="polite"></p>
      </div>`;
    root.querySelector('[data-act="close"]').onclick = close;
    root.querySelector('[data-el="other"]').onclick = showOther;
    root.querySelector('[data-el="start"]').onclick = async (e) => {
      const name = root.querySelector('[data-el="name"]').value.trim();
      try { localStorage.setItem(NAME_KEY, name); } catch { /* private mode */ }
      e.target.disabled = true;
      const msg = root.querySelector('[data-el="msg"]');
      msg.textContent = 'Getting ready…';
      const r = await startPrank();
      if (!r.ok) { msg.textContent = r.msg; e.target.disabled = false; return; }
      showWaiting(r, name);
    };
  };

  const showWaiting = async (r, name) => {
    const link = `${r.links[0]}${name ? `&name=${encodeURIComponent(name)}` : ''}`;
    root.innerHTML = `
      <div class="acct-card inst" role="dialog" aria-label="Prank mode">
        <h2>Scan this with your phone</h2>
        <p class="acct-note">Open your phone's camera and point it at the code. The page connects by itself and this screen turns into 100 Mimi Games.</p>
        <div data-el="qr" style="width:220px;height:220px;margin:0 auto 10px;background:#fff;padding:10px;border-radius:12px"></div>
        <p class="acct-note" style="text-align:center">No camera? Open <code>${esc(r.links[0].split('?')[0])}</code> and type the code <b style="letter-spacing:.2em">${esc(r.code)}</b></p>
        <div class="inst-row"><button class="acct-btn" data-el="cancel">Cancel</button></div>
      </div>`;
    root.querySelector('[data-el="cancel"]').onclick = async () => { await stopPrank(); close(); };
    try {
      const { default: qrcode } = await import('qrcode-generator');
      const qr = qrcode(0, 'M');
      qr.addData(link);
      qr.make();
      const box = root.querySelector('[data-el="qr"]');
      if (box) { box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); const svg = box.querySelector('svg'); if (svg) { svg.style.width = '100%'; svg.style.height = '100%'; } }
    } catch { /* the typed code still works */ }
    // The moment the phone connects, the window goes away and the disguise takes over.
    off = onPrankChange((st) => { if (st.connected) close(); });
  };

  const showOther = () => {
    root.innerHTML = `
      <div class="acct-card inst" role="dialog" aria-label="Prank them back">
        <button class="acct-x" data-act="close" aria-label="Close">&times;</button>
        <h2>Prank them back</h2>
        <p class="acct-note">Ask them to start <b>Prank mode</b> on their device (Settings → Prank mode). It shows a QR code, a web address and a code. Type the address and code here and you can give <b>their</b> device the orders.</p>
        <label class="acct-label">Address on their screen (like http://192.168.0.5:1964)
          <input type="text" data-el="addr" placeholder="http://192.168.0.5:1964" autocomplete="off" spellcheck="false">
        </label>
        <label class="acct-label">Code
          <input type="text" data-el="code" maxlength="6" placeholder="ABC123" autocomplete="off" style="text-transform:uppercase">
        </label>
        <div class="inst-row">
          <button class="acct-btn primary" data-el="go">Open the remote</button>
          <button class="acct-btn" data-el="back">Back</button>
        </div>
        <p class="acct-fine" data-el="msg" aria-live="polite"></p>
      </div>`;
    root.querySelector('[data-act="close"]').onclick = close;
    root.querySelector('[data-el="back"]').onclick = showStart;
    root.querySelector('[data-el="go"]').onclick = () => {
      const addr = root.querySelector('[data-el="addr"]').value.trim().replace(/\/+$/, '');
      const code = root.querySelector('[data-el="code"]').value.trim().toUpperCase();
      const msg = root.querySelector('[data-el="msg"]');
      if (!/^https?:\/\/[^\s/]+$/i.test(addr) || code.length !== 6) { msg.textContent = 'Type the whole address (with http://) and the 6-letter code.'; return; }
      const name = savedName();
      window.open(`${addr}/prank-remote.html?code=${encodeURIComponent(code)}${name ? `&name=${encodeURIComponent(name)}` : ''}`, '_blank', 'noopener');
      close();
    };
  };

  if (mode === 'other') showOther(); else showStart();
}
