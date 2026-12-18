import { Flat, PALETTE } from '../engine/Flat.js';

const N = 8;
/** [fewest moves, board]. 64 cells: '.' ice, '#' rock, 'S' where you start, 'G' the goal. */
export const LEVELS = [
  [3, '.....#...#...#G....#.#...#....#..##.....#......S....#.#.........'],
  [4, '....S.#.........#.....#...#........#..#................G...#..#.'],
  [5, '........S.......###.#.......#.##.#....#.#......##........G......'],
  [6, '.........#.#S#....#.#....#.#.#.............#.#..##..#......G.#.#'],
  [7, '..#.................#.....G..........#S.......#....#.........#..'],
  [8, '..........#.....#.....#................S#....#...#....#....G..#.'],
];

/** Where a slide from (r, c) in direction (dr, dc) ends: it stops at a rock, the edge, or on the goal. */
export function slideEnd(board, r, c, dr, dc) {
  let nr = r; let nc = c;
  for (;;) {
    const tr = nr + dr; const tc = nc + dc;
    if (tr < 0 || tc < 0 || tr >= N || tc >= N || board[tr * N + tc] === '#') break;
    nr = tr; nc = tc;
    if (board[nr * N + nc] === 'G') break;
  }
  return [nr, nc];
}
/** The fewest slides from S to G. */
export function fewestSlides(board) {
  const s = board.indexOf('S'); const g = board.indexOf('G');
  const seen = new Set([s]); let frontier = [s]; let d = 0;
  while (frontier.length && d < 60) {
    const next = [];
    for (const i of frontier) {
      if (i === g) return d;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [r, c] = slideEnd(board, (i / N) | 0, i % N, dr, dc);
        const j = r * N + c;
        if (!seen.has(j)) { seen.add(j); next.push(j); }
      }
    }
    frontier = next; d++;
  }
  return -1;
}

const S = 1.55;

export default class IceSlide extends Flat {
  start() {
    this.frame({ top: '#143a4a', bottom: '#041016' });
    this.level = 0;
    this.items = [];
    this.msg = this.text('', 0, 7.7, 0.9, { width: 14, color: '#ffc861' });
    this.load();
    this.hud.hint('Arrow keys (or WASD, or click the side you want) slide you until something stops you · stop on the star · R restarts');
  }

  xy(i) { return [((i % N) - 3.5) * S, (3.5 - Math.floor(i / N)) * S + 0.4]; }

  load() {
    for (const m of this.items) this.remove(m);
    this.items = [];
    const [par, board] = LEVELS[this.level];
    this.par = par; this.board = board; this.moves = 0; this.anim = null;
    for (let i = 0; i < 64; i++) {
      const [x, y] = this.xy(i);
      this.items.push(this.rect(x, y, S - 0.05, S - 0.05, board[i] === '#' ? 0x5a6a8a : 0x2a5a7a, { z: board[i] === '#' ? 0 : -0.3, d: board[i] === '#' ? 0.8 : 0.2, shine: board[i] === '#' ? 0.2 : 0.15 }));
    }
    const g = this.xy(board.indexOf('G'));
    this.items.push(this.disc(g[0], g[1], 0.5, PALETTE.amber, { z: 0.1, shine: 1 }));
    this.pos = board.indexOf('S');
    const p = this.xy(this.pos);
    this.me = this.disc(p[0], p[1], 0.55, PALETTE.pink, { z: 0.4 });
    this.items.push(this.me);
    this.setText(this.msg, `Level ${this.level + 1} of ${LEVELS.length}  ·  best possible: ${par} slides`);
  }

  slide(dr, dc) {
    const [r, c] = slideEnd(this.board, (this.pos / N) | 0, this.pos % N, dr, dc);
    const to = r * N + c;
    if (to === this.pos) { this.audio.bad(); return; }
    this.moves++;
    this.anim = { from: this.xy(this.pos), to: this.xy(to), t: 0, dist: Math.abs(to - this.pos) };
    this.target = to; this.audio.blip(4);
  }

  update(dt) {
    if (this.input.hit('KeyR')) this.load();
    if (this.anim) {
      const a = this.anim;
      a.t += dt * 22 / Math.max(1, Math.hypot(a.to[0] - a.from[0], a.to[1] - a.from[1]) / S);
      const k = Math.min(1, a.t);
      this.me.position.set(a.from[0] + (a.to[0] - a.from[0]) * k, a.from[1] + (a.to[1] - a.from[1]) * k, 0.4);
      if (k >= 1) {
        this.pos = this.target; this.anim = null;
        if (this.board[this.pos] === 'G') {
          this.score += Math.max(10, 60 - (this.moves - this.par) * 10); this.audio.win(); this.pop(this.me.position.x, this.me.position.y, PALETTE.amber, 16);
          this.level++;
          if (this.level >= LEVELS.length) { this.end(this.score, 'You crossed every ice field.'); return; }
          this.load();
        }
      }
    } else {
      if (this.input.hit('ArrowUp', 'KeyW')) this.slide(-1, 0);
      else if (this.input.hit('ArrowDown', 'KeyS')) this.slide(1, 0);
      else if (this.input.hit('ArrowLeft', 'KeyA')) this.slide(0, -1);
      else if (this.input.hit('ArrowRight', 'KeyD')) this.slide(0, 1);
      else if (this.clickedNow()) {
        const m = this.mouse(); const p = this.me.position;
        const dx = m.x - p.x; const dy = m.y - p.y;
        if (Math.abs(dx) > Math.abs(dy)) this.slide(0, dx > 0 ? 1 : -1); else this.slide(dy > 0 ? -1 : 1, 0);
      }
    }
    this.fx(dt);
    this.stat('Level', `${Math.min(this.level + 1, LEVELS.length)}/${LEVELS.length}`);
    this.stat('Slides', this.moves);
  }
}
