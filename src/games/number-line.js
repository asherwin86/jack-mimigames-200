import { Flat, PALETTE, clamp } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

export const MAXES = [100, 100, 100, 1000, 1000, 1000, 10000, 10000];
export const LINE_X0 = -9; export const LINE_X1 = 9;
export const lineScore = (guess, target, max) => Math.max(0, Math.round(100 - (Math.abs(guess - target) / max) * 500));
export const valueAt = (x, max) => Math.round(clamp((x - LINE_X0) / (LINE_X1 - LINE_X0), 0, 1) * max);
export const xAt = (v, max) => LINE_X0 + (v / max) * (LINE_X1 - LINE_X0);

export default class NumberLine extends Flat {
  start() {
    this.frame({ top: '#142a2a', bottom: '#040f0f' });
    this.rect(0, 0, LINE_X1 - LINE_X0, 0.3, 0x9fb1d8, { z: 0 });
    for (let i = 0; i <= 10; i++) this.rect(LINE_X0 + (i / 10) * (LINE_X1 - LINE_X0), 0, 0.12, i % 5 === 0 ? 1.2 : 0.6, 0x9fb1d8, { z: 0 });
    this.lo = this.text('0', LINE_X0, -1.5, 1.0, { width: 3, color: '#9fb1d8' });
    this.hi = this.text('', LINE_X1, -1.5, 1.0, { width: 4, color: '#9fb1d8' });
    this.ask = this.text('', 0, 4.5, 3.4, { width: 10, color: '#ffffff' });
    this.say = this.text('', 0, -4.5, 1.0, { width: 16, color: '#ffc861' });
    this.guessMark = this.disc(0, 0, 0.45, PALETTE.pink, { z: 0.4 }); this.guessMark.visible = false;
    this.rightMark = this.disc(0, 0, 0.45, PALETTE.lime, { z: 0.4 }); this.rightMark.visible = false;
    this.round = 0; this.hold = 0;
    this.deal();
    this.hud.hint('A number appears: click where it belongs on the line · the line starts at 0 and ends at the number on the right · 8 rounds');
  }

  deal() {
    this.max = MAXES[this.round]; this.target = randInt(1, this.max - 1);
    this.setText(this.hi, this.max); this.setText(this.ask, this.target);
    this.guessMark.visible = false; this.rightMark.visible = false; this.setText(this.say, `Round ${this.round + 1} of ${MAXES.length}`, '#ffc861');
  }

  guess(v) {
    const s = lineScore(v, this.target, this.max); this.score += s; this.audio[s >= 70 ? 'good' : 'bad']();
    this.guessMark.position.x = xAt(v, this.max); this.guessMark.visible = true;
    this.rightMark.position.x = xAt(this.target, this.max); this.rightMark.visible = true;
    this.setText(this.say, `You said ${v}. It was ${this.target}.  ${s} points`, s >= 70 ? '#7bffb0' : '#ff5f6d');
    this.hold = 1.6;
  }

  update(dt) {
    if (this.hold > 0) {
      this.hold -= dt;
      if (this.hold <= 0) { this.round++; if (this.round >= MAXES.length) { this.audio.win(); this.end(this.score, `You scored ${this.score} on the number line.`); return; } this.deal(); }
    } else if (this.clickedNow()) this.guess(valueAt(this.mouse().x, this.max));
    this.fx(dt);
    this.stat('Score', this.score);
    this.stat('Round', `${Math.min(this.round + 1, MAXES.length)}/${MAXES.length}`);
  }
}
