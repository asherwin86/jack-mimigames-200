import { Flat, PALETTE } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

export default class NumberMemory extends Flat {
  start() {
    this.frame({ top: '#1a2a3a', bottom: '#05080d' });
    this.big = this.text('', 0, 2.5, 3.6, { width: 18, color: '#ffffff' });
    this.typed = this.text('', 0, -1.5, 3.0, { width: 18, color: '#7bffb0' });
    this.msg = this.text('', 0, 6, 1.0, { width: 16, color: '#ffc861' });
    this.level = 3;
    this.lives = 3;
    this.best = 0;
    this.begin();
    this.hud.hint('Memorise the digits, they vanish, then type them back and press Enter · each round adds one digit · three mistakes and it is over');
  }

  begin() {
    this.digits = Array.from({ length: this.level }, () => randInt(0, 9)).join('');
    this.entry = '';
    this.state = 'show';
    this.t = 0.9 + this.level * 0.45;
    this.setText(this.big, this.digits, '#ffffff'); this.setText(this.typed, '');
    this.setText(this.msg, `Remember ${this.level} digits`);
  }

  update(dt) {
    if (this.state === 'show') {
      this.t -= dt;
      if (this.t <= 0) { this.state = 'type'; this.setText(this.big, '?'.repeat(this.level), '#9fb1d8'); this.setText(this.msg, 'Type them, then press Enter'); }
    } else if (this.state === 'type') {
      for (let d = 0; d <= 9; d++) if (this.input.hit(`Digit${d}`, `Numpad${d}`) && this.entry.length < this.level) this.entry += d;
      if (this.input.hit('Backspace')) this.entry = this.entry.slice(0, -1);
      this.setText(this.typed, this.entry || '_', '#7bffb0');
      if (this.input.hit('Enter') || this.entry.length === this.level) {
        if (this.entry === this.digits) { this.best = this.level; this.score += this.level * 10; this.audio.win(); this.level++; this.begin(); }
        else {
          this.lives--; this.audio.bad(); this.setText(this.big, this.digits, '#ff5f6d'); this.state = 'wrong'; this.t = 1.6;
          this.setText(this.msg, `It was ${this.digits}`, '#ff5f6d');
        }
      }
    } else if (this.state === 'wrong') {
      this.t -= dt;
      if (this.t <= 0) { if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You remembered up to ${this.best} digits.`); return; } this.begin(); }
    }
    this.fx(dt);
    this.stat('Digits', this.level);
    this.stat('Lives', this.lives, this.lives === 1);
    this.stat('Score', this.score);
  }
}
