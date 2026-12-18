import { Flat, PALETTE } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

/** The nim-sum of the piles: zero means the player to move is losing against perfect play. */
export const nimSum = (piles) => piles.reduce((a, b) => a ^ b, 0);

/** The computer's move: [pile, newHeight]. It plays perfectly `skill` of the time, otherwise takes a random stick. */
export function aiMove(piles, skill = 0.8, rng = Math.random) {
  const s = nimSum(piles);
  if (s !== 0 && rng() < skill) {
    for (let p = 0; p < piles.length; p++) if ((piles[p] ^ s) < piles[p]) return [p, piles[p] ^ s];
  }
  const live = piles.map((n, i) => [n, i]).filter(([n]) => n > 0);
  const [n, i] = live[Math.floor(rng() * live.length)];
  return [i, n - 1 - Math.floor(rng() * Math.min(n, 2)) % n];
}

export default class NimSticks extends Flat {
  start() {
    this.frame({ top: '#2b2316', bottom: '#0a0805' });
    this.round = 1;
    this.wins = 0;
    this.sticks = [];
    this.turn = 'you';
    this.wait = 0;
    this.msg = this.text('', 0, 7.2, 1, { width: 18, color: '#ffc861' });
    this.deal();
    this.hud.hint('Click a stick to take it and every stick above it from that pile · whoever takes the last stick wins');
  }

  deal() {
    this.piles = [randInt(2, 3 + Math.min(3, this.round)), randInt(3, 4 + Math.min(3, this.round)), randInt(4, 5 + Math.min(3, this.round))];
    if (nimSum(this.piles) === 0) this.piles[2]++;
    this.turn = 'you';
    this.draw();
  }

  draw() {
    for (const s of this.sticks) this.remove(s);
    this.sticks = [];
    this.piles.forEach((n, p) => {
      for (let k = 0; k < n; k++) {
        const m = this.rect(-6.5 + p * 6.5, -5.2 + k * 1.35, 3.6, 1.0, k % 2 ? PALETTE.amber : PALETTE.pink, { d: 0.5 });
        m.userData = { p, k };
        this.sticks.push(m);
      }
    });
    this.setText(this.msg, this.turn === 'you' ? 'Your move' : 'Thinking...', '#ffc861');
  }

  take(p, newHeight) {
    this.piles[p] = newHeight;
    this.audio.thud();
    if (this.piles.every((n) => n === 0)) return true;
    return false;
  }

  update(dt) {
    this.wait -= dt;
    if (this.turn === 'you' && this.clickedNow()) {
      const hit = this.pickAt(this.sticks);
      if (hit) {
        const { p, k } = hit.object.userData;
        if (this.take(p, k)) { this.wins++; this.score += 100; this.round++; this.audio.win(); this.hud.toast('You won the round', 900); this.deal(); }
        else { this.turn = 'cpu'; this.wait = 0.7; this.draw(); }
      }
    } else if (this.turn === 'cpu' && this.wait <= 0) {
      const [p, h] = aiMove(this.piles, Math.min(0.95, 0.55 + this.round * 0.08));
      if (this.take(p, h)) { this.audio.lose(); this.end(this.score, `You won ${this.wins} round${this.wins === 1 ? '' : 's'} before the computer took the last stick.`); return; }
      this.turn = 'you'; this.draw();
    }
    this.fx(dt);
    this.stat('Round', this.round);
    this.stat('Won', this.wins);
  }
}
