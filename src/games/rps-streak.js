import { Flat, PALETTE } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

export const MOVES = ['Rock', 'Paper', 'Scissors'];
/** 1 if a beats b, -1 if b beats a, 0 for a draw. */
export const duel = (a, b) => (a === b ? 0 : (a - b + 3) % 3 === 1 ? 1 : -1);
/** What the computer plays: it counters your most common move half of the time once it has seen a few. */
export function cpuPick(history, rng = Math.random) {
  if (history.length >= 3 && rng() < 0.55) {
    const c = [0, 0, 0];
    for (const m of history) c[m]++;
    const fav = c.indexOf(Math.max(...c));
    return (fav + 1) % 3;      // paper beats rock, scissors beats paper, rock beats scissors
  }
  return Math.floor(rng() * 3);
}

export default class RpsStreak extends Flat {
  start() {
    this.frame({ top: '#162a3a', bottom: '#04090e' });
    this.btns = MOVES.map((n, i) => {
      const b = this.rect(-7 + i * 7, -4.6, 5.6, 2.6, [PALETTE.red, PALETTE.cyan, PALETTE.amber][i], { d: 0.5 });
      b.userData = { i };
      this.text(n.toUpperCase(), b.position.x, b.position.y, 1, { width: 5, color: '#0a0f1c', z: 1 });
      return b;
    });
    this.you = this.text('?', -5, 3, 2.4, { width: 8 });
    this.cpu = this.text('?', 5, 3, 2.4, { width: 8 });
    this.text('YOU', -5, 6.4, 0.9, { width: 4, color: '#9fb1d8' }); this.text('COMPUTER', 5, 6.4, 0.9, { width: 6, color: '#9fb1d8' });
    this.verdict = this.text('Pick your move', 0, 0, 1.2, { width: 14, color: '#ffc861' });
    this.history = [];
    this.lives = 3;
    this.streak = 0;
    this.best = 0;
    this.wins = 0;
    this.hud.hint('Rock beats scissors, scissors beats paper, paper beats rock · click or press R / P / S (or 1 2 3) · three losses and it is over');
  }

  play(i) {
    const c = cpuPick(this.history);
    this.history.push(i);
    const r = duel(i, c);
    this.setText(this.you, MOVES[i]); this.setText(this.cpu, MOVES[c]);
    if (r > 0) { this.streak++; this.best = Math.max(this.best, this.streak); this.wins++; this.score += 10 * this.streak; this.audio.good(); this.setText(this.verdict, 'You win!', '#7bffb0'); }
    else if (r < 0) { this.lives--; this.streak = 0; this.audio.bad(); this.setText(this.verdict, 'You lose', '#ff5f6d'); }
    else { this.audio.blip(2); this.setText(this.verdict, 'Draw', '#ffc861'); }
    if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `${this.wins} wins, best streak ${this.best}.`); }
  }

  update(dt) {
    if (this.input.hit('KeyR', 'Digit1')) this.play(0);
    else if (this.input.hit('KeyP', 'Digit2')) this.play(1);
    else if (this.input.hit('KeyS', 'Digit3')) this.play(2);
    else if (this.clickedNow()) { const h = this.pickAt(this.btns); if (h) this.play(h.object.userData.i); }
    this.fx(dt);
    this.stat('Streak', this.streak);
    this.stat('Lives', this.lives, this.lives === 1);
    this.stat('Score', this.score);
  }
}
