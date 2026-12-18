import { Flat, PALETTE } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

const TIME = 75;

export default class SumPairs extends Flat {
  start() {
    this.frame({ top: '#2b1d1d', bottom: '#0a0505' });
    this.cells = [];
    this.vals = [];
    for (let i = 0; i < 25; i++) {
      const r = (i / 5) | 0; const c = i % 5;
      const m = this.rect((c - 2) * 2.5, 3.8 - r * 2.5, 2.3, 2.3, 0x3a3a5c, { d: 0.4, shine: 0.15 });
      m.userData = { i, label: this.text('', m.position.x, m.position.y, 1.4, { width: 1.5 }) };
      this.cells.push(m);
      this.vals.push(randInt(1, 9));
    }
    this.target = this.text('', 0, 8, 1.6, { width: 12, color: '#ffc861' });
    this.sel = -1;
    this.timeLeft = TIME;
    this.pairs = 0;
    this.newTarget();
    this.draw();
    this.hud.hint('Click two numbers that add up to the target · they are replaced by new ones · 75 seconds');
  }

  newTarget() {
    const a = randInt(0, 24); let b = randInt(0, 24);
    while (b === a) b = randInt(0, 24);
    this.goal = this.vals[a] + this.vals[b];
    this.setText(this.target, `Make ${this.goal}`, '#ffc861');
  }

  draw() {
    for (const c of this.cells) {
      const i = c.userData.i;
      this.setText(c.userData.label, this.vals[i]);
      c.material.color.set(i === this.sel ? PALETTE.violet : 0x3a3a5c);
      c.material.emissive.set(c.material.color);
    }
  }

  update(dt) {
    this.timeLeft -= dt;
    if (this.clickedNow()) {
      const hit = this.pickAt(this.cells);
      if (hit) {
        const i = hit.object.userData.i;
        if (this.sel < 0 || this.sel === i) this.sel = this.sel === i ? -1 : i;
        else {
          if (this.vals[this.sel] + this.vals[i] === this.goal) {
            this.pairs++; this.score += 10; this.audio.good();
            this.pop(this.cells[i].position.x, this.cells[i].position.y, PALETTE.lime, 10);
            this.vals[this.sel] = randInt(1, 9); this.vals[i] = randInt(1, 9);
            this.sel = -1; this.newTarget();
          } else { this.timeLeft -= 2; this.audio.bad(); this.hud.toast('-2 s', 400); this.sel = -1; }
        }
        this.draw();
      }
    }
    this.fx(dt);
    this.stat('Pairs', this.pairs);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 10);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `You made ${this.pairs} pairs.`); }
  }
}
