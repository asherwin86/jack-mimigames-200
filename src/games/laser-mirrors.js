import { Flat, PALETTE } from '../engine/Flat.js';

export const W = 7; export const H = 6;
/** [fewest mirrors, 42 cells]: S the laser (always in the left column, it fires right), T the target, # a wall, / and \ mirrors already there. */
export const LEVELS = [[2, "........#........##.......T..#.....S..#..."], [2, "..../..............\\.S.....#...#..T#.#...."], [3, "S..#............##T.....................#."], [3, "....#....\\#T.#..#..................S.#.#/."], [4, "...........#...#.##........#S..#..#....#.T"], [5, "...#.......#..S.#.......#....#..#T........"]];

/** Follows the beam. `placed` maps a cell index to '/' or '\\'. Returns the cells it crosses and whether it hits the target. */
export function trace(grid, placed) {
  let r = 0; let c = 0;
  for (let i = 0; i < H * W; i++) if (grid[i] === 'S') { r = (i / W) | 0; c = i % W; }
  let dr = 0; let dc = 1; const cells = [];
  for (let s = 0; s < 100; s++) {
    r += dr; c += dc;
    if (r < 0 || r >= H || c < 0 || c >= W) return { hit: false, cells };
    const i = r * W + c; const ch = grid[i];
    cells.push(i);
    if (ch === '#') return { hit: false, cells };
    if (ch === 'T') return { hit: true, cells };
    const m = placed.get(i) ?? (ch === '/' || ch === '\\' ? ch : null);
    if (m === '/') [dr, dc] = [-dc, -dr]; else if (m === '\\') [dr, dc] = [dc, dr];
  }
  return { hit: false, cells };
}
/** The fewest mirrors needed (searching along the beam), and where to put them. null if it cannot be done in `budget`. */
export function solveLevel(grid, budget = 6) {
  let best = null;
  let sr = 0; for (let i = 0; i < H * W; i++) if (grid[i] === 'S') sr = (i / W) | 0;
  const go = (r, c, dr, dc, placed, steps) => {
    if (steps > 80 || (best && placed.size >= best.size)) return;
    r += dr; c += dc;
    if (r < 0 || r >= H || c < 0 || c >= W) return;
    const i = r * W + c; const ch = grid[i];
    if (ch === '#') return;
    if (ch === 'T') { if (!best || placed.size < best.size) best = new Map(placed); return; }
    const fixed = ch === '/' || ch === '\\' ? ch : placed.get(i);
    if (fixed === '/') return go(r, c, -dc, -dr, placed, steps + 1);
    if (fixed === '\\') return go(r, c, dc, dr, placed, steps + 1);
    go(r, c, dr, dc, placed, steps + 1);
    if (placed.size < budget) {
      const a = new Map(placed); a.set(i, '/'); go(r, c, -dc, -dr, a, steps + 1);
      const b = new Map(placed); b.set(i, '\\'); go(r, c, dc, dr, b, steps + 1);
    }
  };
  go(sr, 0, 0, 1, new Map(), 0);
  return best;
}

const CS = 1.85;

export default class LaserMirrors extends Flat {
  start() {
    this.frame({ top: '#1a0a2a', bottom: '#05020a' });
    this.level = 0; this.parts = []; this.beam = [];
    this.msg = this.text('', 6.4, 5.5, 0.9, { width: 6.2, color: '#ffc861' });
    this.left = this.text('', 6.4, 3.4, 1.0, { width: 6.2, color: '#ffffff' });
    this.begin();
    this.hud.hint('Guide the laser to the gold target: click a square to put in a mirror, click again to turn it the other way, again to take it out · you only have a few mirrors · you cannot move the ones already there');
  }

  xy(i) { return [((i % W) - (W - 1) / 2) * CS - 3.2, ((H - 1) / 2 - Math.floor(i / W)) * CS + 0.4]; }

  begin() {
    for (const p of this.parts) this.remove(p);
    this.parts = []; this.cells = []; this.marks = new Map(); this.placed = new Map();
    const [par, grid] = LEVELS[this.level];
    this.grid = grid; this.par = par; this.budget = par;
    for (let i = 0; i < H * W; i++) {
      const [x, y] = this.xy(i); const ch = grid[i];
      const c = this.rect(x, y, CS - 0.06, CS - 0.06, ch === '#' ? 0x56607a : 0x1e2848, { z: ch === '#' ? 0.1 : -0.3, d: ch === '#' ? 0.8 : 0.1, shine: 0.15 });
      c.userData = { i }; this.cells.push(c); this.parts.push(c);
      if (ch === '/' || ch === '\\') this.parts.push(this.mirror(x, y, ch, 0xd9e1f2));
      if (ch === 'S') this.parts.push(this.disc(x, y, 0.5, PALETTE.cyan, { z: 0.3 }));
      if (ch === 'T') this.parts.push(this.disc(x, y, 0.55, PALETTE.amber, { z: 0.3, shine: 1 }));
    }
    this.retrace(); this.refresh();
  }

  mirror(x, y, ch, colour) { const m = this.rect(x, y, CS * 1.15, 0.2, colour, { z: 0.4, d: 0.3, shine: 0.7 }); m.rotation.z = ch === '/' ? Math.PI / 4 : -Math.PI / 4; return m; }

  refresh() { this.setText(this.msg, `Level ${this.level + 1} of ${LEVELS.length}`); this.setText(this.left, `Mirrors left: ${this.budget - this.placed.size}`); }

  retrace() {
    for (const b of this.beam) this.remove(b);
    this.beam = [];
    const t = trace(this.grid, this.placed);
    let prev = null;
    for (const i of t.cells) {
      const [x, y] = this.xy(i);
      if (prev) { for (const f of [0.33, 0.66]) this.beam.push(this.disc(prev[0] + (x - prev[0]) * f, prev[1] + (y - prev[1]) * f, 0.12, PALETTE.red, { z: 0.6, shine: 1 })); }
      else { const [sx, sy] = this.xy(this.grid.indexOf('S')); this.beam.push(this.disc((sx + x) / 2, (sy + y) / 2, 0.12, PALETTE.red, { z: 0.6, shine: 1 })); }
      this.beam.push(this.disc(x, y, 0.15, PALETTE.red, { z: 0.6, shine: 1 }));
      prev = [x, y];
    }
    return t;
  }

  click(i) {
    const ch = this.grid[i];
    if (ch !== '.') { this.audio.bad(); return; }
    const cur = this.placed.get(i);
    const old = this.marks.get(i); if (old) { this.remove(old); this.marks.delete(i); }
    if (!cur) { if (this.placed.size >= this.budget) { this.audio.bad(); return; } this.placed.set(i, '/'); }
    else if (cur === '/') this.placed.set(i, '\\');
    else this.placed.delete(i);
    if (this.placed.has(i)) { const [x, y] = this.xy(i); this.marks.set(i, this.mirror(x, y, this.placed.get(i), PALETTE.amber)); }
    this.audio.blip(3);
    const t = this.retrace(); this.refresh();
    if (t.hit) {
      this.score += Math.max(40, 100 - (this.placed.size - this.par) * 10); this.audio.win(); this.hud.toast('Target hit!', 900);
      this.level++;
      if (this.level >= LEVELS.length) { this.end(this.score, 'The laser found every target.'); return; }
      this.begin();
    }
  }

  update(dt) {
    if (this.input.hit('KeyR')) { this.placed.clear(); this.begin(); this.level = Math.min(this.level, LEVELS.length - 1); }
    if (this.clickedNow()) { const h = this.pickAt(this.cells); if (h) this.click(h.object.userData.i); }
    this.fx(dt);
    this.stat('Level', `${Math.min(this.level + 1, LEVELS.length)}/${LEVELS.length}`);
    this.stat('Mirrors', `${this.placed.size}/${this.budget}`);
    this.stat('Score', this.score);
  }
}
