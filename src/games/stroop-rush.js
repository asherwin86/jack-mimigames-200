import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

const TIME = 40;
const INKS = [
  { name: 'RED', hex: '#ff5f6d', num: 0xff5f6d },
  { name: 'GREEN', hex: '#7bffb0', num: 0x7bffb0 },
  { name: 'BLUE', hex: '#5b8cff', num: 0x5b8cff },
  { name: 'YELLOW', hex: '#ffc861', num: 0xffc861 },
];

export default class StroopRush extends Flat {
  start() {
    this.frame({ top: '#222', bottom: '#050505' });
    this.swatches = INKS.map((ink, i) => {
      const s = this.rect(-FW + 3.6 + i * 4.9, FB + 3, 4, 3, ink.num);
      s.userData.i = i;
      return s;
    });
    this.word = this.text('RED', 0, 3.5, 3.4, { width: 12 });
    this.ask = this.text('Click the swatch matching the INK colour, not the word', 0, 7, 0.8, { width: 18, color: '#9fb1d8' });
    this.timeLeft = TIME;
    this.right = 0;
    this.streak = 0;
    this.deal();
    this.hud.hint('Click the swatch that matches the colour the word is written in · a wrong click costs 3 seconds');
  }

  deal() {
    this.inkIndex = randInt(0, 3);
    let w = randInt(0, 3);
    if (Math.random() < 0.75) while (w === this.inkIndex) w = randInt(0, 3);
    this.setText(this.word, INKS[w].name, INKS[this.inkIndex].hex);
  }

  update(dt) {
    this.timeLeft -= dt;
    if (this.clickedNow()) {
      const hit = this.pickAt(this.swatches);
      if (hit) {
        const i = hit.object.userData.i;
        if (i === this.inkIndex) { this.right++; this.streak++; this.score += 10 + Math.min(20, this.streak * 2); this.audio.blip(Math.min(12, this.streak)); this.pop(hit.object.position.x, hit.object.position.y, INKS[i].num, 8); }
        else { this.streak = 0; this.timeLeft -= 3; this.audio.bad(); this.hud.toast('-3 s', 500); }
        this.deal();
      }
    }
    this.fx(dt);
    this.stat('Right', this.right);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 10);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `${this.right} right answers.`); }
  }
}
