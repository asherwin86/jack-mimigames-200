import { Flat, PALETTE } from '../engine/Flat.js';
import { shuffle } from '../engine/utils.js';

export const PICTURES = [
  ['.#.#.', '#####', '#####', '.###.', '..#..'],
  ['..#..', '.###.', '#####', '..#..', '..#..'],
  ['..#..', '.###.', '#####', '#####', '##.##'],
  ['.#.#.', '.#.#.', '.....', '#...#', '.###.'],
  ['#####', '#...#', '#...#', '.###.', '..#..'],
  ['#...#', '##.##', '#####', '.###.', '#...#'],
  ['.###.', '#...#', '#.#.#', '#...#', '.###.'],
  ['##...', '###..', '.###.', '..###', '...##'],
];

/** The run lengths in a row or column of booleans: [1, 3] for #.###. */
export function clueOf(line) {
  const out = []; let run = 0;
  for (const v of line) { if (v) run++; else if (run) { out.push(run); run = 0; } }
  if (run) out.push(run);
  return out.length ? out : [0];
}
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
/** True when a 5x5 grid of booleans satisfies every row and column clue of the picture. */
export function solvedBy(picture, grid) {
  const sol = picture.map((r) => r.split('').map((ch) => ch === '#'));
  for (let i = 0; i < 5; i++) {
    if (!same(clueOf(grid[i]), clueOf(sol[i]))) return false;
    if (!same(clueOf(grid.map((r) => r[i])), clueOf(sol.map((r) => r[i])))) return false;
  }
  return true;
}

const TIME = 300;

export default class Nonogram extends Flat {
  start() {
    this.frame({ top: '#1a1a3a', bottom: '#05050f' });
    this.deck = shuffle([...PICTURES.keys()]);
    this.cells = [];
    this.labels = [];
    this.timeLeft = TIME;
    this.solved = 0;
    this.deal();
    this.hud.hint('The numbers say how many squares in a row are filled, in order · click to fill, click again for a cross, again to clear · 5 minutes');
  }

  deal() {
    for (const c of this.cells) { this.remove(c); }
    for (const l of this.labels) this.remove(l);
    this.cells = []; this.labels = [];
    this.pic = PICTURES[this.deck.pop() ?? 0];
    this.state = Array.from({ length: 5 }, () => Array(5).fill(0));
    const sol = this.pic.map((r) => r.split('').map((ch) => ch === '#'));
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
      const m = this.rect((c - 2) * 2.3, (2 - r) * 2.3 - 0.8, 2.1, 2.1, 0x2a3a5c, { d: 0.4, shine: 0.1 });
      m.userData = { r, c, label: this.text('', m.position.x, m.position.y, 1.2, { width: 1.2, color: '#ff5f6d', z: 1 }) };
      this.cells.push(m);
    }
    for (let r = 0; r < 5; r++) this.labels.push(this.text(clueOf(sol[r]).join(' '), -8.6, (2 - r) * 2.3 - 0.8, 1.1, { width: 3.6, color: '#ffc861' }));
    for (let c = 0; c < 5; c++) this.labels.push(this.text(clueOf(sol.map((row) => row[c])).join('\n').replace(/\n/g, ' '), (c - 2) * 2.3, 6.3, 0.9, { width: 2.1, color: '#6ee7ff' }));
    this.paint();
  }

  paint() {
    for (const m of this.cells) {
      const v = this.state[m.userData.r][m.userData.c];
      const col = v === 1 ? PALETTE.cyan : 0x2a3a5c;
      m.material.color.set(col); m.material.emissive.set(col);
      this.setText(m.userData.label, v === 2 ? 'x' : '', '#ff5f6d');
    }
  }

  update(dt) {
    this.timeLeft -= dt;
    if (this.clickedNow()) {
      const hit = this.pickAt(this.cells);
      if (hit) {
        const { r, c } = hit.object.userData;
        this.state[r][c] = (this.state[r][c] + 1) % 3;
        this.audio.blip(this.state[r][c] === 1 ? 5 : 1);
        this.paint();
        if (solvedBy(this.pic, this.state.map((row) => row.map((v) => v === 1)))) {
          this.solved++; this.score += 100 + Math.floor(this.timeLeft / 3); this.audio.win(); this.hud.toast('Solved!', 800);
          if (this.deck.length === 0) this.deck = shuffle([...PICTURES.keys()]);
          this.deal();
        }
      }
    }
    this.fx(dt);
    this.stat('Solved', this.solved);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 30);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `You solved ${this.solved} picture${this.solved === 1 ? '' : 's'}.`); }
  }
}
