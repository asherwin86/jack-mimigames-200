import { Flat, PALETTE } from '../engine/Flat.js';
import { shuffle, randInt } from '../engine/utils.js';

const TIME = 180;

/** A solved 4x4 grid (two-by-two boxes), randomly relabelled and shuffled. */
export function solvedGrid(rng = Math.random) {
  const base = [[1, 2, 3, 4], [3, 4, 1, 2], [2, 3, 4, 1], [4, 1, 2, 3]];
  const digits = shuffle([1, 2, 3, 4], rng);
  const rows = [...shuffle([0, 1], rng), ...shuffle([2, 3], rng)];
  const cols = [...shuffle([0, 1], rng), ...shuffle([2, 3], rng)];
  return rows.map((r) => cols.map((c) => digits[base[r][c] - 1]));
}

/** Cells (index 0..15) whose number clashes with another in its row, column or box. */
export function clashes(g) {
  const bad = new Set();
  for (let a = 0; a < 16; a++) {
    if (!g[a]) continue;
    for (let b = a + 1; b < 16; b++) {
      if (g[a] !== g[b]) continue;
      const ra = a >> 2; const ca = a & 3; const rb = b >> 2; const cb = b & 3;
      if (ra === rb || ca === cb || ((ra >> 1) === (rb >> 1) && (ca >> 1) === (cb >> 1))) { bad.add(a); bad.add(b); }
    }
  }
  return bad;
}

export default class SudokuMini extends Flat {
  start() {
    this.frame({ top: '#1d2b3a', bottom: '#06090d' });
    this.cells = [];
    for (let i = 0; i < 16; i++) {
      const r = i >> 2; const c = i & 3;
      const m = this.rect(-3.6 + c * 2.4 + (c > 1 ? 0.3 : 0), 5.4 - r * 2.4 - (r > 1 ? 0.3 : 0), 2.2, 2.2, 0x2a3a5c, { shine: 0.2, d: 0.4 });
      m.userData = { i, label: this.text('', m.position.x, m.position.y, 1.6, { width: 1.6 }) };
      this.cells.push(m);
    }
    this.pad = [1, 2, 3, 4].map((n, k) => {
      const b = this.rect(-4.5 + k * 3, -5.2, 2.4, 2, PALETTE.violet, { d: 0.4 });
      b.userData = { n, label: this.text(String(n), b.position.x, b.position.y, 1.5, { width: 1.5 }) };
      return b;
    });
    this.sel = -1;
    this.solved = 0;
    this.timeLeft = TIME;
    this.deal();
    this.hud.hint('Fill every row, column and 2×2 box with 1 to 4 · click a cell then press 1-4 (or click a number) · 3 minutes');
  }

  deal() {
    const full = solvedGrid().flat();
    this.given = full.map(() => true);
    this.grid = [...full];
    const holes = shuffle([...Array(16).keys()]).slice(0, 8 + Math.min(3, this.solved));
    for (const h of holes) { this.grid[h] = 0; this.given[h] = false; }
    this.sel = -1;
    this.draw();
  }

  draw() {
    const bad = clashes(this.grid);
    for (const c of this.cells) {
      const i = c.userData.i;
      this.setText(c.userData.label, this.grid[i] || '', this.given[i] ? '#ffc861' : '#7bffb0');
      c.material.color.set(i === this.sel ? 0x4d6aa8 : bad.has(i) ? 0x8a2f3c : 0x2a3a5c);
      c.material.emissive.set(c.material.color);
    }
  }

  put(n) {
    if (this.sel < 0 || this.given[this.sel]) return;
    this.grid[this.sel] = n;
    this.audio.blip(n * 2);
    this.draw();
    if (this.grid.every((v) => v) && clashes(this.grid).size === 0) {
      this.solved++; this.score += 100 + Math.floor(this.timeLeft / 4); this.audio.win(); this.pop(0, 2, PALETTE.lime, 24); this.deal();
    }
  }

  update(dt) {
    this.timeLeft -= dt;
    if (this.clickedNow()) {
      const cell = this.pickAt(this.cells);
      if (cell) { this.sel = cell.object.userData.i; this.draw(); }
      else { const p = this.pickAt(this.pad); if (p) this.put(p.object.userData.n); }
    }
    for (let n = 1; n <= 4; n++) if (this.input.hit(`Digit${n}`, `Numpad${n}`)) this.put(n);
    if (this.input.hit('Backspace', 'Delete', 'Digit0') && this.sel >= 0 && !this.given[this.sel]) { this.grid[this.sel] = 0; this.draw(); }
    this.fx(dt);
    this.stat('Solved', this.solved);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 20);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `You solved ${this.solved} puzzles.`); }
  }
}
