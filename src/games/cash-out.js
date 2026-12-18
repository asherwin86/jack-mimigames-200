import { Flat, PALETTE } from '../engine/Flat.js';

/** Where the round crashes: usually early, sometimes very late. */
export const crashPoint = (rng = Math.random) => Math.min(60, Math.max(1.0, 0.97 / (1 - rng())));
const STAKES = [10, 20, 50];
const ROUNDS = 10;

export default class CashOut extends Flat {
  start() {
    this.frame({ top: '#0f2a2a', bottom: '#030a0a' });
    this.cash = 100;
    this.round = 0;
    this.stakeIdx = 0;
    this.state = 'wait';
    this.mult = 1;
    this.bar = this.rect(0, -6, 6, 0.4, PALETTE.lime, { d: 0.6 });
    this.big = this.text('1.00x', 0, 2.5, 4.2, { width: 10 });
    this.info = this.text('', 0, 6.8, 1, { width: 18, color: '#ffc861' });
    this.btn = this.rect(0, -6.8, 9, 1.8, PALETTE.lime, { d: 0.5 });
    this.btnText = this.text('START', 0, -6.8, 1.1, { width: 7, color: '#06220f', z: 1 });
    this.text('↑ / ↓ changes the stake', 0, -4.2, 0.8, { width: 12, color: '#9fb1d8' });
    this.hud.hint('The multiplier climbs until it crashes · click CASH OUT (or Space) before it does · ten rounds · crash first and you lose the stake');
    this.ready();
  }

  ready() {
    this.state = 'wait';
    this.mult = 1;
    this.setText(this.big, '1.00x', '#ffffff');
    this.setText(this.btnText, 'START');
    this.setText(this.info, `Stake ${STAKES[this.stakeIdx]}  ·  round ${this.round + 1} of ${ROUNDS}`);
    this.bar.scale.y = 1;
  }

  begin() {
    const stake = STAKES[this.stakeIdx];
    if (this.cash < stake) { this.stakeIdx = 0; }
    if (this.cash < STAKES[0]) { this.end(this.cash, `Out of money. You finished with ${this.cash}.`); return; }
    this.stake = STAKES[this.stakeIdx];
    this.cash -= this.stake;
    this.crash = crashPoint();
    this.state = 'run';
    this.setText(this.btnText, 'CASH OUT');
    this.audio.blip(2);
  }

  finishRound(won) {
    this.round++;
    if (won) { const pay = Math.floor(this.stake * this.mult); this.cash += pay; this.audio.win(); this.setText(this.info, `Cashed out at ${this.mult.toFixed(2)}x: +${pay}`, '#7bffb0'); }
    else { this.audio.bad(); this.setText(this.big, `${this.crash.toFixed(2)}x`, '#ff5f6d'); this.setText(this.info, `Crashed! You lost ${this.stake}`, '#ff5f6d'); }
    this.state = 'after';
    this.wait = 1.3;
  }

  update(dt) {
    if (this.state === 'wait') {
      if (this.input.hit('ArrowUp')) this.stakeIdx = Math.min(STAKES.length - 1, this.stakeIdx + 1);
      if (this.input.hit('ArrowDown')) this.stakeIdx = Math.max(0, this.stakeIdx - 1);
      this.setText(this.info, `Stake ${STAKES[this.stakeIdx]}  ·  round ${this.round + 1} of ${ROUNDS}`);
      if (this.input.hit('Space', 'Enter') || (this.clickedNow() && this.pickAt([this.btn]))) this.begin();
    } else if (this.state === 'run') {
      this.mult *= 1 + dt * (0.22 + Math.log(this.mult + 1) * 0.12);
      this.bar.scale.y = 1 + Math.log(this.mult) * 14;
      this.bar.position.y = -6 + (this.bar.scale.y * 0.4) / 2;
      this.setText(this.big, `${this.mult.toFixed(2)}x`, '#7bffb0');
      if (this.mult >= this.crash) this.finishRound(false);
      else if (this.input.hit('Space', 'Enter') || (this.clickedNow() && this.pickAt([this.btn]))) this.finishRound(true);
    } else if (this.state === 'after') {
      this.wait -= dt;
      if (this.wait <= 0) { if (this.round >= ROUNDS) { this.end(this.cash, `You finished with ${this.cash}.`); return; } this.ready(); }
    }
    this.fx(dt);
    this.stat('Cash', this.cash);
    this.stat('Round', `${Math.min(this.round + 1, ROUNDS)}/${ROUNDS}`);
  }
}
