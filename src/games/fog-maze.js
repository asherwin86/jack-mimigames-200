import { Flat, PALETTE } from '../engine/Flat.js';

const N_ = 1; const E_ = 2; const S_ = 4; const W_ = 8;
const SIZES = [7, 9, 11];

/** A perfect maze of n x n cells as bit masks of open sides (1 north, 2 east, 4 south, 8 west). */
export function makeMaze(n, rng = Math.random) {
  const pass = new Array(n * n).fill(0);
  const seen = new Array(n * n).fill(false);
  const stack = [0]; seen[0] = true;
  while (stack.length) {
    const i = stack[stack.length - 1]; const r = (i / n) | 0; const c = i % n;
    const opts = [];
    if (r > 0 && !seen[i - n]) opts.push([i - n, N_, S_]);
    if (c < n - 1 && !seen[i + 1]) opts.push([i + 1, E_, W_]);
    if (r < n - 1 && !seen[i + n]) opts.push([i + n, S_, N_]);
    if (c > 0 && !seen[i - 1]) opts.push([i - 1, W_, E_]);
    if (!opts.length) { stack.pop(); continue; }
    const [j, a, b] = opts[Math.floor(rng() * opts.length)];
    pass[i] |= a; pass[j] |= b; seen[j] = true; stack.push(j);
  }
  return pass;
}
/** How many cells can be reached from cell 0? (all of them in a good maze) */
export function reachable(pass, n) {
  const seen = new Set([0]); const q = [0];
  while (q.length) {
    const i = q.pop();
    if (pass[i] & N_ && !seen.has(i - n)) { seen.add(i - n); q.push(i - n); }
    if (pass[i] & S_ && !seen.has(i + n)) { seen.add(i + n); q.push(i + n); }
    if (pass[i] & E_ && !seen.has(i + 1)) { seen.add(i + 1); q.push(i + 1); }
    if (pass[i] & W_ && !seen.has(i - 1)) { seen.add(i - 1); q.push(i - 1); }
  }
  return seen.size;
}
/** Fewest steps from the top-left cell to the bottom-right one. */
export function shortest(pass, n) {
  const dist = new Map([[0, 0]]); const q = [0];
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    for (const [bit, step] of [[N_, -n], [E_, 1], [S_, n], [W_, -1]]) if (pass[i] & bit && !dist.has(i + step)) { dist.set(i + step, dist.get(i) + 1); q.push(i + step); }
  }
  return dist.get(n * n - 1);
}

export default class FogMaze extends Flat {
  start() {
    this.frame({ top: '#161a2a', bottom: '#04050a' });
    this.level = 0;
    this.parts = [];
    this.t = 0;
    this.begin();
    this.hud.hint('Arrow keys or WASD walk you through the maze · you can only see two squares around you · reach the star in the far corner · 3 mazes, each bigger');
  }

  begin() {
    for (const p of this.parts) this.remove(p);
    this.parts = []; this.walls = [];
    const n = SIZES[this.level];
    this.n = n; this.pass = makeMaze(n); this.cs = Math.min(1.5, 15 / n);
    this.pos = 0; this.steps = 0; this.t = 0;
    this.known = new Set([0]);
    this.floor = [];
    for (let i = 0; i < n * n; i++) { const [x, y] = this.xy(i); const f = this.rect(x, y, this.cs - 0.05, this.cs - 0.05, 0x2a3a5c, { z: -0.3, d: 0.1, shine: 0.25 }); this.floor.push(f); this.parts.push(f); }
    const wall = (x, y, w, h, cells) => { const m = this.rect(x, y, w, h, 0x8aa0d8, { d: 0.6, shine: 0.5 }); m.userData = { cells }; this.walls.push(m); this.parts.push(m); };
    const t = 0.14;
    for (let i = 0; i < n * n; i++) {
      const [x, y] = this.xy(i); const r = (i / n) | 0; const c = i % n; const h = this.cs / 2;
      if (!(this.pass[i] & N_)) wall(x, y + h, this.cs + t, t, [i]);
      if (!(this.pass[i] & W_)) wall(x - h, y, t, this.cs + t, [i]);
      if (r === n - 1) wall(x, y - h, this.cs + t, t, [i]);
      if (c === n - 1) wall(x + h, y, t, this.cs + t, [i]);
    }
    const g = this.xy(n * n - 1);
    this.star = this.disc(g[0], g[1], this.cs * 0.3, PALETTE.amber, { z: 0.2, shine: 1 });
    this.parts.push(this.star);
    const p = this.xy(0);
    this.me = this.disc(p[0], p[1], this.cs * 0.3, PALETTE.pink, { z: 0.5 });
    this.parts.push(this.me);
    this.reveal();
  }

  xy(i) { const n = this.n; return [((i % n) - (n - 1) / 2) * this.cs, ((n - 1) / 2 - Math.floor(i / n)) * this.cs + 0.5]; }

  reveal() {
    const n = this.n; const r0 = (this.pos / n) | 0; const c0 = this.pos % n;
    for (let i = 0; i < n * n; i++) if (Math.abs(((i / n) | 0) - r0) + Math.abs((i % n) - c0) <= 2) this.known.add(i);
    this.floor.forEach((f, i) => {
      const near = Math.abs(((i / n) | 0) - r0) + Math.abs((i % n) - c0) <= 2;
      f.visible = this.known.has(i);
      f.material.emissiveIntensity = near ? 0.5 : 0.1;
    });
    for (const w of this.walls) w.visible = w.userData.cells.some((i) => this.known.has(i));
    this.star.visible = this.known.has(n * n - 1);
    const p = this.xy(this.pos);
    this.me.position.set(p[0], p[1], 0.5);
  }

  move(bit, step) {
    if (!(this.pass[this.pos] & bit)) { this.audio.bad(); return; }
    this.pos += step; this.steps++; this.audio.blip(2); this.reveal();
    if (this.pos === this.n * this.n - 1) {
      this.score += Math.max(20, Math.round(150 - this.t * 2)); this.audio.win(); this.hud.toast('Found the way out!', 900);
      this.level++;
      if (this.level >= SIZES.length) { this.end(this.score, 'You found your way out of every maze.'); return; }
      this.begin();
    }
  }

  update(dt) {
    this.t += dt;
    if (this.input.hit('ArrowUp', 'KeyW')) this.move(N_, -this.n);
    else if (this.input.hit('ArrowDown', 'KeyS')) this.move(S_, this.n);
    else if (this.input.hit('ArrowLeft', 'KeyA')) this.move(W_, -1);
    else if (this.input.hit('ArrowRight', 'KeyD')) this.move(E_, 1);
    this.fx(dt);
    this.stat('Maze', `${Math.min(this.level + 1, SIZES.length)}/${SIZES.length}`);
    this.stat('Time', Math.floor(this.t));
    this.stat('Steps', this.steps);
  }
}
