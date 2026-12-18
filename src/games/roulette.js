import { Flat, PALETTE } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const colourOf = (n) => (n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black');

/** The bets on offer: name, win test and what it pays (a winning chip returns this many times itself, stake included). */
export const BETS = [
  { name: 'Red', pays: 2, wins: (n) => colourOf(n) === 'red' },
  { name: 'Black', pays: 2, wins: (n) => colourOf(n) === 'black' },
  { name: 'Odd', pays: 2, wins: (n) => n > 0 && n % 2 === 1 },
  { name: 'Even', pays: 2, wins: (n) => n > 0 && n % 2 === 0 },
  { name: '1-18', pays: 2, wins: (n) => n >= 1 && n <= 18 },
  { name: '19-36', pays: 2, wins: (n) => n >= 19 },
  { name: '1st 12', pays: 3, wins: (n) => n >= 1 && n <= 12 },
  { name: '2nd 12', pays: 3, wins: (n) => n >= 13 && n <= 24 },
  { name: '3rd 12', pays: 3, wins: (n) => n >= 25 },
  { name: 'Zero', pays: 36, wins: (n) => n === 0 },
];
const SPINS = 12;
const CHIP = 10;

export default class Roulette extends Flat {
  start() {
    this.frame({ top: '#0f3a22', bottom: '#03120a' });
    this.cash = 100;
    this.stakes = BETS.map(() => 0);
    this.buttons = BETS.map((b, i) => {
      const col = i % 5; const row = (i / 5) | 0;
      const m = this.rect(-8.8 + col * 4.4, -3 - row * 2.7, 4, 2.2, 0x2a5a3c, { d: 0.5, shine: 0.2 });
      m.userData = { i, label: this.text(b.name, m.position.x, m.position.y + 0.3, 0.9, { width: 3.6 }), chips: this.text('', m.position.x, m.position.y - 0.55, 0.7, { width: 3.6, color: '#ffc861' }) };
      return m;
    });
    this.spinBtn = this.rect(0, -8.2 + 0.1, 7, 1.5, PALETTE.amber, { d: 0.5 });
    this.text('SPIN', 0, -8.1, 0.95, { width: 5, color: '#2a1a00', z: 1 });
    this.number = this.text('--', 0, 4, 5, { width: 6 });
    this.note = this.text(`Click a bet to put ${CHIP} on it (right-click or Backspace clears)`, 0, 7.3, 0.8, { width: 18, color: '#9fb1d8' });
    this.spins = 0;
    this.rolling = 0;
    this.hud.hint(`Click bets to stake ${CHIP} each, then SPIN (or Space) · 12 spins or until you are broke · your score is what you finish with`);
  }

  stakeTotal() { return this.stakes.reduce((a, b) => a + b, 0); }

  paint() {
    this.buttons.forEach((b, i) => { this.setText(b.userData.chips, this.stakes[i] ? `${this.stakes[i]}` : ''); });
    this.stat('Cash', this.cash - this.stakeTotal());
  }

  spin() {
    if (this.rolling > 0 || this.stakeTotal() === 0) return;
    this.cash -= this.stakeTotal();
    this.result = randInt(0, 36);
    this.rolling = 1.6;
    this.audio.thud();
  }

  settle() {
    const n = this.result;
    let won = 0;
    BETS.forEach((b, i) => { if (this.stakes[i] && b.wins(n)) won += this.stakes[i] * b.pays; });
    this.cash += won;
    this.stakes = BETS.map(() => 0);
    this.spins++;
    this.setText(this.number, String(n), colourOf(n) === 'red' ? '#ff5f6d' : colourOf(n) === 'green' ? '#7bffb0' : '#ffffff');
    this.setText(this.note, won ? `${n} ${colourOf(n)}: you won ${won}` : `${n} ${colourOf(n)}: no luck`, won ? '#7bffb0' : '#ff5f6d');
    won ? this.audio.win() : this.audio.bad();
    this.paint();
    if (this.spins >= SPINS || this.cash < CHIP) { this.end(this.cash, `You finished with ${this.cash}.`); }
  }

  update(dt) {
    if (this.rolling > 0) {
      this.rolling -= dt;
      this.setText(this.number, String(randInt(0, 36)));
      if (this.rolling <= 0) this.settle();
    } else {
      if (this.clickedNow()) {
        const hit = this.pickAt(this.buttons);
        if (hit) { const i = hit.object.userData.i; if (this.cash - this.stakeTotal() >= CHIP) { this.stakes[i] += CHIP; this.audio.blip(4); } this.paint(); }
        else if (this.pickAt([this.spinBtn])) this.spin();
      }
      if (this.input.hit('Backspace')) { this.stakes = BETS.map(() => 0); this.paint(); }
      if (this.input.hit('Space')) this.spin();
    }
    this.fx(dt);
    this.stat('Spins', `${this.spins}/${SPINS}`);
    this.stat('Cash', this.cash - this.stakeTotal());
  }
}
