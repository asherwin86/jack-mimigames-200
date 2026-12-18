import { Flat, PALETTE } from '../engine/Flat.js';
import { shuffle } from '../engine/utils.js';

export const SEARCH_WORDS = ['APPLE', 'BEACH', 'CLOUD', 'DREAM', 'EARTH', 'FLAME', 'GRAPE', 'HOUSE', 'JELLY', 'LEMON', 'MAGIC', 'NIGHT', 'OCEAN', 'PIANO', 'QUEEN',
  'RIVER', 'SMILE', 'TIGER', 'UNCLE', 'VOICE', 'WATER', 'YACHT', 'ZEBRA', 'BRAVE', 'CANDY', 'DANCE', 'EAGLE', 'FROST', 'GIANT', 'HAPPY'];
const SIZE = 9;
const DIRS = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0]];

/** Hides `words` in a SIZE x SIZE grid and fills the gaps. Returns { grid: [letters], found: [{ word, cells: [index] }] }. */
export function placeWords(words, rng = Math.random) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const grid = Array(SIZE * SIZE).fill('');
    const placed = [];
    let ok = true;
    for (const word of words) {
      let done = false;
      for (let t = 0; t < 120 && !done; t++) {
        const [dr, dc] = DIRS[Math.floor(rng() * DIRS.length)];
        const r = Math.floor(rng() * SIZE); const c = Math.floor(rng() * SIZE);
        const er = r + dr * (word.length - 1); const ec = c + dc * (word.length - 1);
        if (er < 0 || er >= SIZE || ec < 0 || ec >= SIZE) continue;
        const cells = word.split('').map((_, k) => (r + dr * k) * SIZE + c + dc * k);
        if (cells.every((idx, k) => !grid[idx] || grid[idx] === word[k])) { cells.forEach((idx, k) => { grid[idx] = word[k]; }); placed.push({ word, cells }); done = true; }
      }
      if (!done) { ok = false; break; }
    }
    if (!ok) continue;
    const letters = 'ABCDEFGHIJKLMNOPRSTUVWY';
    for (let i = 0; i < grid.length; i++) if (!grid[i]) grid[i] = letters[Math.floor(rng() * letters.length)];
    return { grid, found: placed };
  }
  throw new Error('could not place the words');
}

const TIME = 120;

export default class WordSearch extends Flat {
  start() {
    this.frame({ top: '#1a2a3a', bottom: '#05080d' });
    this.cells = [];
    this.words = [];
    this.timeLeft = TIME;
    this.solved = 0;
    this.deal();
    this.hud.hint('Find the hidden words (across, down, diagonal, or backwards) · click the first letter, then the last · 2 minutes');
  }

  deal() {
    for (const c of this.cells) { this.remove(c.userData.label); this.remove(c); }
    for (const w of this.words) this.remove(w.label);
    this.cells = []; this.words = [];
    const list = shuffle([...SEARCH_WORDS]).slice(0, 5);
    const { grid, found } = placeWords(list);
    this.grid = grid; this.hidden = found;
    for (let i = 0; i < SIZE * SIZE; i++) {
      const r = (i / SIZE) | 0; const c = i % SIZE;
      const m = this.rect((c - 4) * 1.5 - 4.5, (4 - r) * 1.5 + 0.8, 1.4, 1.4, 0x2a3a5c, { z: -0.2, d: 0.3, shine: 0.1 });
      m.userData = { i, label: this.text(grid[i], m.position.x, m.position.y, 1.0, { width: 1.0 }), done: false };
      this.cells.push(m);
    }
    found.forEach((f, k) => { f.label = this.text(f.word, 8.3, 4.6 - k * 1.5, 1.0, { width: 4, color: '#ffffff' }); f.done = false; this.words.push(f); });
    this.first = -1;
  }

  paint() {
    for (const m of this.cells) {
      const hot = m.userData.i === this.first;
      const col = m.userData.done ? 0x2f9a5a : hot ? PALETTE.amber : 0x2a3a5c;
      m.material.color.set(col); m.material.emissive.set(col);
    }
  }

  update(dt) {
    this.timeLeft -= dt;
    if (this.clickedNow()) {
      const hit = this.pickAt(this.cells);
      if (hit) {
        const i = hit.object.userData.i;
        if (this.first < 0) { this.first = i; this.audio.blip(2); }
        else {
          const f = this.words.find((w) => !w.done && ((w.cells[0] === this.first && w.cells[w.cells.length - 1] === i) || (w.cells[0] === i && w.cells[w.cells.length - 1] === this.first)));
          if (f) {
            f.done = true; f.cells.forEach((idx) => { this.cells[idx].userData.done = true; });
            this.setText(f.label, f.word, '#7bffb0'); this.score += 50; this.audio.good();
            if (this.words.every((w) => w.done)) { this.solved++; this.score += 50 + Math.floor(this.timeLeft); this.audio.win(); this.hud.toast('All found!', 800); this.deal(); }
          } else this.audio.bad();
          this.first = -1;
        }
        this.paint();
      }
    }
    this.fx(dt);
    this.stat('Found', this.words.filter((w) => w.done).length + this.solved * 5);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 15);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `You found ${this.words.filter((w) => w.done).length + this.solved * 5} words.`); }
  }
}
