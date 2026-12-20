import { clearHack } from '../engine/Prank.js';
import { openPrankDialog } from './PrankDialog.js';

/**
 * The screen you see the next time the app starts after a prank was revealed: who got you, that the real 100 Mimi Games is
 * safe, and two ways on. It is a joke, so it says plainly that nothing was changed.
 */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function showHackedScreen(hack) {
  const root = document.createElement('div');
  root.className = 'pk-hacked';
  const by = esc(hack?.by || 'a friend');
  root.innerHTML = `
    <canvas class="pk-rain"></canvas>
    <div class="pk-hacked-card">
      <div class="pk-skull" aria-hidden="true">&#9760;</div>
      <h1>YOU GOT HACKED</h1>
      <p class="pk-by">by <b>${by}</b></p>
      <p>The real <b>100 Mimi Games</b> is safe.</p>
      <p class="pk-fine">(It was only a prank. Nothing on this device was changed or deleted.)</p>
      <div class="pk-btns">
        <button type="button" data-act="real">Go to the real 200 Mimi Games</button>
        <button type="button" data-act="back">Play a prank on him</button>
      </div>
    </div>`;
  document.body.appendChild(root);

  // Falling green characters behind the card.
  const cv = root.querySelector('.pk-rain');
  const g = cv.getContext('2d');
  let w = 0; let h = 0; let drops = [];
  const size = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; drops = Array.from({ length: Math.ceil(w / 16) }, () => Math.random() * -50); };
  size();
  addEventListener('resize', size);
  const chars = '01アイウエオカキクケコサシスセソ';
  const timer = setInterval(() => {
    g.fillStyle = 'rgba(0,12,4,.12)'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#39ff88'; g.font = '15px monospace';
    drops.forEach((y, i) => {
      g.fillText(chars[(Math.random() * chars.length) | 0], i * 16, y * 16);
      drops[i] = y * 16 > h && Math.random() > 0.97 ? 0 : y + 1;
    });
  }, 60);

  const done = () => { clearInterval(timer); removeEventListener('resize', size); clearHack(); root.remove(); };
  root.querySelector('[data-act="real"]').onclick = done;
  root.querySelector('[data-act="back"]').onclick = () => { done(); openPrankDialog({ mode: 'other' }); };
}
