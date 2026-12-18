import { Flat, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

/** How fast the gunslinger of a given duel is (seconds to draw). */
export const foeTime = (round) => Math.max(0.2, 0.7 - round * 0.05);

export default class QuickDraw extends Flat {
  start() {
    this.frame({ top: '#4a2a12', bottom: '#120803' });
    this.rect(0, -4.6, 22, 1.2, 0x8a5a2a, { z: -0.3 });
    this.me = this.rect(-6, -2.5, 1.4, 3.2, PALETTE.cyan);
    this.foe = this.rect(6, -2.5, 1.4, 3.2, PALETTE.red);
    this.sign = this.text('', 0, 4, 2.6, { width: 12, color: '#ffc861' });
    this.sub = this.text('', 0, 1.8, 1, { width: 14, color: '#9fb1d8' });
    this.round = 1;
    this.lives = 3;
    this.wins = 0;
    this.best = 9;
    this.state = 'ready';
    this.t = 1;
    this.setText(this.sign, 'Get ready...');
    this.hud.hint('Wait for DRAW! then click (or press Space) as fast as you can · too soon and you lose the duel');
  }

  update(dt) {
    const press = this.clickedNow() || this.input.hit('Space');
    if (this.state === 'ready') {
      this.t -= dt;
      if (press) { this.lose('You fired too soon!'); }
      else if (this.t <= 0) { this.state = 'wait'; this.t = rand(1.2, 3.2); this.setText(this.sign, 'Steady...'); this.setText(this.sub, `Duel ${this.round}`); }
    } else if (this.state === 'wait') {
      this.t -= dt;
      if (press) this.lose('You fired too soon!');
      else if (this.t <= 0) { this.state = 'draw'; this.reaction = 0; this.setText(this.sign, 'DRAW!', '#ff5f6d'); this.audio.blip(10); }
    } else if (this.state === 'draw') {
      this.reaction += dt;
      if (press) {
        const mine = this.reaction;
        if (mine < foeTime(this.round)) { this.best = Math.min(this.best, mine); this.wins++; this.score += 100 + Math.round((foeTime(this.round) - mine) * 400); this.audio.win(); this.pop(6, -2.5, PALETTE.lime, 20); this.setText(this.sign, 'You win!', '#7bffb0'); this.setText(this.sub, `${Math.round(mine * 1000)} ms`); this.round++; this.state = 'after'; this.t = 1.3; }
        else this.lose(`Too slow: ${Math.round(mine * 1000)} ms`);
      } else if (this.reaction > foeTime(this.round)) this.lose('He was faster');
    } else if (this.state === 'after') {
      this.t -= dt;
      if (this.t <= 0) { this.state = 'ready'; this.t = 1; this.setText(this.sign, 'Get ready...', '#ffc861'); }
    }
    this.fx(dt);
    this.stat('Duel', this.round);
    this.stat('Lives', this.lives, this.lives === 1);
    this.stat('Score', this.score);
  }

  lose(why) {
    this.lives--; this.audio.bad(); this.setText(this.sign, why, '#ff5f6d');
    if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You won ${this.wins} duel${this.wins === 1 ? '' : 's'}.`); return; }
    this.state = 'after'; this.t = 1.6;
  }
}
