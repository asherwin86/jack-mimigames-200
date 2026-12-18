import { Flat, PALETTE } from '../engine/Flat.js';
import { shuffle } from '../engine/utils.js';

/** A 5x5 card: column c draws from its own range of fifteen, the middle is free (0). */
export function makeCard(rng = Math.random) {
  const card = [];
  for (let r = 0; r < 5; r++) card.push([0, 0, 0, 0, 0]);
  for (let c = 0; c < 5; c++) {
    const nums = shuffle(Array.from({ length: 15 }, (_, i) => c * 15 + i + 1), rng).slice(0, 5);
    for (let r = 0; r < 5; r++) card[r][c] = nums[r];
  }
  card[2][2] = 0;
  return card;
}
/** How many complete lines (rows, columns, diagonals) a 5x5 grid of booleans holds. */
export function lines(marked) {
  let n = 0;
  for (let i = 0; i < 5; i++) {
    if (marked[i].every(Boolean)) n++;
    if (marked.every((row) => row[i])) n++;
  }
  if ([0, 1, 2, 3, 4].every((i) => marked[i][i])) n++;
  if ([0, 1, 2, 3, 4].every((i) => marked[i][4 - i])) n++;
  return n;
}

const CALLS = 40;

export default class Bingo extends Flat {
  start() {
    this.frame({ top: '#2a1a3a', bottom: '#08040f' });
    this.card = makeCard();
    this.marked = this.card.map((row) => row.map((v) => v === 0));
    this.cells = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
      const m = this.rect(-2.6 + c * 2.6 - 4, 5.2 - r * 2.5, 2.3, 2.2, 0x3a2a5c, { d: 0.4, shine: 0.15 });
      m.userData = { r, c, label: this.text(this.card[r][c] ? this.card[r][c] : 'FREE', m.position.x, m.position.y, this.card[r][c] ? 1.3 : 0.7, { width: 1.8 }) };
      this.cells.push(m);
    }
    this.bag = shuffle(Array.from({ length: 75 }, (_, i) => i + 1));
    this.called = new Set();
    this.ball = this.text('--', 7.5, 2.5, 4, { width: 5, color: '#ffc861' });
    this.text('CALLED', 7.5, 5.6, 0.9, { width: 4, color: '#9fb1d8' });
    this.recent = this.text('', 7.5, -1, 0.8, { width: 6, color: '#9fb1d8' });
    this.callIn = 1.5;
    this.nCalls = 0;
    this.seen = 0;
    this.paint();
    this.hud.hint('Click a number on your card as soon as it is called · complete a line for 50 · wrong clicks cost points · 40 calls');
  }

  paint() {
    for (const m of this.cells) {
      const on = this.marked[m.userData.r][m.userData.c];
      m.material.color.set(on ? PALETTE.pink : 0x3a2a5c); m.material.emissive.set(m.material.color);
    }
  }

  update(dt) {
    this.callIn -= dt;
    if (this.callIn <= 0) {
      this.callIn = Math.max(0.9, 2.4 - this.nCalls * 0.04);
      const n = this.bag.pop();
      this.called.add(n); this.nCalls++;
      this.setText(this.ball, String(n));
      this.setText(this.recent, [...this.called].slice(-6).join('  '));
      this.audio.blip(5);
    }
    if (this.clickedNow()) {
      const hit = this.pickAt(this.cells);
      if (hit) {
        const { r, c } = hit.object.userData;
        const v = this.card[r][c];
        if (v && !this.marked[r][c]) {
          if (this.called.has(v)) {
            const before = lines(this.marked);
            this.marked[r][c] = true; this.score += 5; this.audio.pickup();
            if (lines(this.marked) > before) { this.score += 50; this.audio.win(); this.hud.toast('BINGO line! +50', 900); }
          } else { this.score = Math.max(0, this.score - 5); this.audio.bad(); }
          this.paint();
        }
      }
    }
    this.fx(dt);
    this.stat('Calls', `${this.nCalls}/${CALLS}`);
    this.stat('Lines', lines(this.marked));
    this.stat('Score', this.score);
    if (this.nCalls >= CALLS && this.callIn < 0.2) { this.audio.win(); this.end(this.score, `${lines(this.marked)} line${lines(this.marked) === 1 ? '' : 's'}.`); }
  }
}
