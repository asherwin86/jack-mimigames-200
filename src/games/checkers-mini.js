import { Flat, PALETTE } from '../engine/Flat.js';

const N = 8;
/** An 8x8 board as 64 cells: null, or { side: 0 | 1, king }. Side 0 (you) starts at the bottom and moves up. */
export function newBoard() {
  const b = Array(64).fill(null);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if ((r + c) % 2 !== 1) continue;
    if (r < 3) b[r * N + c] = { side: 1, king: false };
    else if (r > 4) b[r * N + c] = { side: 0, king: false };
  }
  return b;
}

const dirsFor = (p) => (p.king ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : p.side === 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]);
const inside = (r, c) => r >= 0 && r < N && c >= 0 && c < N;

function jumpsFrom(board, r, c, piece, taken) {
  const out = [];
  for (const [dr, dc] of dirsFor(piece)) {
    const mr = r + dr; const mc = c + dc; const lr = r + 2 * dr; const lc = c + 2 * dc;
    if (!inside(lr, lc)) continue;
    const mid = board[mr * N + mc];
    if (!mid || mid.side === piece.side || taken.has(mr * N + mc) || board[lr * N + lc]) continue;
    const promoted = !piece.king && ((piece.side === 0 && lr === 0) || (piece.side === 1 && lr === N - 1));
    const nextTaken = new Set(taken); nextTaken.add(mr * N + mc);
    const more = promoted ? [] : jumpsFrom(board, lr, lc, piece, nextTaken);
    if (more.length) for (const s of more) out.push({ to: s.to, caps: [mr * N + mc, ...s.caps] });
    else out.push({ to: lr * N + lc, caps: [mr * N + mc] });
  }
  return out;
}

/** Every legal move for a side. If any piece can jump, only jumps are legal. */
export function movesFor(board, side) {
  const jumps = []; const steps = [];
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p || p.side !== side) continue;
    const r = (i / N) | 0; const c = i % N;
    const copy = board.slice(); copy[i] = null;
    for (const j of jumpsFrom(copy, r, c, p, new Set())) jumps.push({ from: i, to: j.to, caps: j.caps });
    for (const [dr, dc] of dirsFor(p)) {
      const tr = r + dr; const tc = c + dc;
      if (inside(tr, tc) && !board[tr * N + tc]) steps.push({ from: i, to: tr * N + tc, caps: [] });
    }
  }
  return jumps.length ? jumps : steps;
}

export function applyMove(board, m) {
  const b = board.slice();
  const p = b[m.from];
  b[m.from] = null;
  for (const i of m.caps) b[i] = null;
  const r = (m.to / N) | 0;
  const king = p.king || (p.side === 0 && r === 0) || (p.side === 1 && r === N - 1);
  b[m.to] = { side: p.side, king };
  return b;
}

const count = (board, side) => board.filter((p) => p && p.side === side).length;

function evaluate(board, side) {
  let v = 0;
  board.forEach((p, i) => {
    if (!p) return;
    const r = (i / N) | 0;
    const adv = p.side === 0 ? (7 - r) : r;
    const val = 1 + (p.king ? 0.7 : 0) + adv * 0.02;
    v += p.side === side ? val : -val;
  });
  return v;
}

/** Minimax with alpha-beta from `side`'s point of view. */
export function search(board, side, turn, depth, alpha = -Infinity, beta = Infinity) {
  const moves = movesFor(board, turn);
  if (!moves.length) return { score: turn === side ? -100 - depth : 100 + depth, move: null };
  if (depth === 0) return { score: evaluate(board, side), move: null };
  let best = null;
  if (turn === side) {
    let bs = -Infinity;
    for (const m of moves) {
      const s = search(applyMove(board, m), side, 1 - turn, depth - 1, alpha, beta).score + Math.random() * 0.01;
      if (s > bs) { bs = s; best = m; }
      alpha = Math.max(alpha, bs); if (alpha >= beta) break;
    }
    return { score: bs, move: best };
  }
  let bs = Infinity;
  for (const m of moves) {
    const s = search(applyMove(board, m), side, 1 - turn, depth - 1, alpha, beta).score;
    if (s < bs) { bs = s; best = m; }
    beta = Math.min(beta, bs); if (alpha >= beta) break;
  }
  return { score: bs, move: best };
}

export default class CheckersMini extends Flat {
  start() {
    this.frame({ top: '#2a1a12', bottom: '#0a0604' });
    this.size = 1.62;
    this.squares = [];
    for (let i = 0; i < 64; i++) {
      const r = (i / N) | 0; const c = i % N;
      const dark = (r + c) % 2 === 1;
      const m = this.rect((c - 3.5) * this.size, (3.5 - r) * this.size + 0.8, this.size - 0.04, this.size - 0.04, dark ? 0x4a3322 : 0xc9a46a, { z: -0.3, d: 0.2, shine: 0.1 });
      m.userData = { i, base: dark ? 0x4a3322 : 0xc9a46a };
      this.squares.push(m);
    }
    this.pieces = [];
    this.board = newBoard();
    this.turn = 0;
    this.sel = -1;
    this.dests = [];
    this.wait = 0;
    this.msg = this.text('Your move (red)', 0, 7.7, 0.9, { width: 12, color: '#ffc861' });
    this.draw();
    this.hud.hint('Click one of your red pieces, then a green square · you must jump when you can · reach the far row to be crowned · beat the computer');
  }

  draw() {
    for (const p of this.pieces) this.remove(p);
    this.pieces = [];
    const legal = this.turn === 0 ? movesFor(this.board, 0) : [];
    const movable = new Set(legal.map((m) => m.from));
    this.board.forEach((p, i) => {
      const r = (i / N) | 0; const c = i % N;
      if (!p) return;
      const d = this.disc((c - 3.5) * this.size, (3.5 - r) * this.size + 0.8, 0.62, p.side === 0 ? PALETTE.red : PALETTE.cyan, { z: 0.2 });
      d.scale.z = 0.4;
      if (p.king) { const k = this.disc(d.position.x, d.position.y, 0.28, PALETTE.amber, { z: 0.5 }); this.pieces.push(k); }
      if (i === this.sel) d.material.emissiveIntensity = 1.6;
      else if (p.side === 0 && movable.has(i)) d.material.emissiveIntensity = 0.95;
      this.pieces.push(d);
    });
    this.squares.forEach((s) => { const hot = this.dests.some((m) => m.to === s.userData.i); const col = hot ? 0x2f9a5a : s.userData.base; s.material.color.set(col); s.material.emissive.set(col); });
  }

  playerMove(m) {
    this.board = applyMove(this.board, m);
    this.sel = -1; this.dests = [];
    this.audio.thud();
    if (m.caps.length) this.audio.blip(6);
    this.turn = 1; this.wait = 0.6;
    this.setText(this.msg, 'Computer is thinking...', '#9fb1d8');
    this.draw();
    if (!movesFor(this.board, 1).length) this.finish(true);
  }

  finish(won) {
    const mine = count(this.board, 0); const theirs = count(this.board, 1);
    this.audio[won ? 'win' : 'lose']();
    this.end(won ? 100 + mine * 10 : (12 - theirs) * 5, won ? `You won with ${mine} piece${mine === 1 ? '' : 's'} left.` : 'The computer won this time.');
  }

  update(dt) {
    if (this.turn === 0) {
      if (this.clickedNow()) {
        const hit = this.pickAt(this.squares);
        if (hit) {
          const i = hit.object.userData.i;
          const legal = movesFor(this.board, 0);
          const dest = this.dests.filter((m) => m.to === i).sort((a, b) => b.caps.length - a.caps.length)[0];
          if (this.sel >= 0 && dest) this.playerMove(dest);
          else if (this.board[i] && this.board[i].side === 0 && legal.some((m) => m.from === i)) { this.sel = i; this.dests = legal.filter((m) => m.from === i); this.audio.blip(3); this.draw(); }
          else { this.sel = -1; this.dests = []; this.draw(); }
        }
      }
    } else {
      this.wait -= dt;
      if (this.wait <= 0 && !this.finished) {
        const { move } = search(this.board, 1, 1, 4);
        if (!move) { this.finish(true); return; }
        this.board = applyMove(this.board, move);
        this.audio.thud();
        this.turn = 0;
        this.setText(this.msg, 'Your move (red)', '#ffc861');
        this.draw();
        if (!movesFor(this.board, 0).length) this.finish(false);
      }
    }
    this.fx(dt);
    this.stat('You', count(this.board, 0));
    this.stat('Computer', count(this.board, 1));
  }
}
