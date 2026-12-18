import { Flat, PALETTE, COLORS } from '../engine/Flat.js';

/** [fewest moves, board]. The board is 36 cells, row by row: '.' empty, 'X' your car, other letters other cars. */
export const BOARDS = [
  [6, '....AAIJJJ..I.XXFBICC.FBDD.HF..GGHEE'],
  [9, '..CC...GGAAHXXD..HIID..E..D..E.BBB.E'],
  [12, '......AHFFIGAHXXIGE..J.GECCJBB..DD..'],
  [15, '.FF..B...AEBGXXAEBG..CKK..DCJJHHDII.'],
  [18, '.GGG..FFJ.I.XXJDIEAA.DBEKCCDB.K...HH'],
  [20, '....GHIII.GHE.XXG.EDBCCFKDBAAFK.JJ..'],
];

/** The cars on a board: { id, len, horiz, pos } where pos is the first cell. */
export function parseBoard(str) {
  const cars = {};
  for (let i = 0; i < 36; i++) if (str[i] !== '.') (cars[str[i]] ??= []).push(i);
  return Object.entries(cars).map(([id, cells]) => ({ id, len: cells.length, horiz: cells[1] - cells[0] === 1, pos: cells[0] }));
}
/** Cells a car covers. */
export const cellsOf = (c, pos = c.pos) => Array.from({ length: c.len }, (_, k) => pos + (c.horiz ? k : 6 * k));
/** How far can car `i` slide in direction d (-1 or +1)? Returns the number of free cells. */
export function room(cars, i, d) {
  const occ = new Set();
  cars.forEach((c, j) => { if (j !== i) cellsOf(c).forEach((x) => occ.add(x)); });
  const car = cars[i]; let n = 0;
  for (;;) {
    const p = car.pos + d * (n + 1) * (car.horiz ? 1 : 6);
    const r = Math.floor(p / 6); const col = p % 6;
    if (car.horiz ? (col < 0 || col + car.len - 1 > 5 || r !== Math.floor(car.pos / 6)) : (r < 0 || r + car.len - 1 > 5)) break;
    if (cellsOf(car, p).some((x) => occ.has(x))) break;
    n++;
  }
  return n;
}
/** Fewest moves (a slide of any length is one move) to get the X car out, by search. -1 if it cannot. */
export function fewestMoves(str) {
  const cars = parseBoard(str);
  const xi = cars.findIndex((c) => c.id === 'X');
  const key = (cs) => cs.map((c) => c.pos).join(',');
  const seen = new Set([key(cars)]);
  let frontier = [cars]; let moves = 0;
  while (frontier.length && moves < 60) {
    const next = [];
    for (const cs of frontier) {
      if (cs[xi].pos % 6 === 4) return moves;
      cs.forEach((c, i) => {
        for (const d of [-1, 1]) {
          const n = room(cs, i, d);
          for (let s = 1; s <= n; s++) {
            const moved = cs.map((o, j) => (j === i ? { ...o, pos: o.pos + d * s * (o.horiz ? 1 : 6) } : o));
            const k = key(moved);
            if (!seen.has(k)) { seen.add(k); next.push(moved); }
          }
        }
      });
    }
    frontier = next; moves++;
  }
  return -1;
}

const S = 1.7;

export default class RushHour extends Flat {
  start() {
    this.frame({ top: '#2a2a2a', bottom: '#080808' });
    this.rect(0, 0.6, 6 * S + 0.4, 6 * S + 0.4, 0x3a3a44, { z: -0.4, d: 0.2 });
    this.rect(6 * S / 2 + 0.7, 0.6 + S * 0.5, 1.2, S, 0x2a5a3a, { z: -0.3, d: 0.2 });
    this.text('EXIT', 6 * S / 2 + 0.7, 0.6 + S * 0.5, 0.6, { width: 1.1, color: '#7bffb0' });
    this.level = 0;
    this.moves = 0;
    this.meshes = [];
    this.msg = this.text('', 0, 7.5, 0.9, { width: 14, color: '#ffc861' });
    this.load();
    this.hud.hint('Slide the cars to clear a way for the red one · click a car, then click a free square in its row or column (or use the arrow keys) · R restarts the puzzle');
  }

  load() {
    for (const m of this.meshes) this.remove(m);
    const [par, board] = BOARDS[this.level];
    this.par = par; this.cars = parseBoard(board); this.moves = 0; this.sel = -1; this.last = null;
    this.meshes = this.cars.map((c, i) => {
      const w = (c.horiz ? c.len : 1) * S - 0.16; const h = (c.horiz ? 1 : c.len) * S - 0.16;
      const m = this.rect(0, 0, w, h, c.id === 'X' ? PALETTE.red : COLORS[i % COLORS.length], { d: 0.7, shine: 0.35 });
      m.userData = { i };
      return m;
    });
    this.layout();
    this.setText(this.msg, `Puzzle ${this.level + 1} of ${BOARDS.length}  ·  best possible: ${par} moves`);
  }

  cellPos(p) { return [((p % 6) - 2.5) * S, 0.6 + (2.5 - Math.floor(p / 6)) * S]; }

  layout() {
    this.cars.forEach((c, i) => {
      const a = this.cellPos(c.pos); const b = this.cellPos(cellsOf(c)[c.len - 1]);
      this.meshes[i].position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0);
      this.meshes[i].material.emissiveIntensity = i === this.sel ? 1.2 : 0.35;
    });
  }

  slide(i, d, steps) {
    const n = Math.min(steps, room(this.cars, i, d));
    if (n <= 0) { this.audio.bad(); return; }
    const c = this.cars[i];
    c.pos += d * n * (c.horiz ? 1 : 6);
    if (!(this.last && this.last.i === i && this.last.d === d)) this.moves++;
    this.last = { i, d };
    this.audio.thud(); this.layout();
    if (this.cars.find((x) => x.id === 'X').pos % 6 === 4) {
      this.score += Math.max(20, 100 - (this.moves - this.par) * 5); this.audio.win(); this.hud.toast(this.moves <= this.par ? 'Perfect!' : `${this.moves} moves`, 900);
      this.level++;
      if (this.level >= BOARDS.length) { this.end(this.score, 'You cleared every puzzle.'); return; }
      this.load();
    }
  }

  update(dt) {
    if (this.input.hit('KeyR')) this.load();
    if (this.sel >= 0) {
      const c = this.cars[this.sel];
      if (c.horiz) { if (this.input.hit('ArrowLeft', 'KeyA')) this.slide(this.sel, -1, 1); if (this.input.hit('ArrowRight', 'KeyD')) this.slide(this.sel, 1, 1); }
      else { if (this.input.hit('ArrowUp', 'KeyW')) this.slide(this.sel, -1, 1); if (this.input.hit('ArrowDown', 'KeyS')) this.slide(this.sel, 1, 1); }
    }
    if (this.clickedNow()) {
      const hit = this.pickAt(this.meshes);
      if (hit) { this.sel = hit.object.userData.i; this.last = null; this.audio.blip(3); this.layout(); }
      else if (this.sel >= 0) {
        const m = this.mouse();
        const col = Math.floor((m.x + 3 * S) / S); const row = Math.floor((0.6 + 3 * S - m.y) / S);
        const c = this.cars[this.sel];
        if (col >= 0 && col < 6 && row >= 0 && row < 6) {
          const cr = Math.floor(c.pos / 6); const cc = c.pos % 6;
          if (c.horiz && row === cr) { const d = col > cc ? 1 : -1; this.slide(this.sel, d, d > 0 ? col - (cc + c.len - 1) : cc - col); }
          else if (!c.horiz && col === cc) { const d = row > cr ? 1 : -1; this.slide(this.sel, d, d > 0 ? row - (cr + c.len - 1) : cr - row); }
        }
      }
    }
    this.fx(dt);
    this.stat('Puzzle', `${Math.min(this.level + 1, BOARDS.length)}/${BOARDS.length}`);
    this.stat('Moves', this.moves);
  }
}
