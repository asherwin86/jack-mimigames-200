import { Flat, PALETTE } from '../engine/Flat.js';
import { rand, randInt } from '../engine/utils.js';

const TIME = 35;

/** Two dot counts: the ratio between them shrinks as `streak` grows, so it gets harder to tell by eye. */
export function pickCounts(streak, rng = Math.random) {
  const base = 8 + Math.floor(rng() * 14);
  const ratio = Math.max(1.08, 1.7 - streak * 0.04);
  let other = Math.round(base * ratio);
  if (other === base) other++;
  return rng() < 0.5 ? [base, other] : [other, base];
}

export default class DotCompare extends Flat {
  start() {
    this.frame({ top: '#142a3a', bottom: '#050a0f' });
    this.left = this.rect(-5.8, 0.5, 10.4, 11, 0x1a2540, { z: -0.3, d: 0.3, shine: 0.1 });
    this.right = this.rect(5.8, 0.5, 10.4, 11, 0x1a2540, { z: -0.3, d: 0.3, shine: 0.1 });
    this.dots = [];
    this.timeLeft = TIME;
    this.streak = 0;
    this.right_ = 0;
    this.deal();
    this.hud.hint('Which side has more dots? Click it (or press ← / →) · no time to count · a wrong answer costs 2 seconds');
  }

  deal() {
    for (const d of this.dots) this.remove(d);
    this.dots = [];
    this.counts = pickCounts(this.streak);
    [-5.8, 5.8].forEach((cx, side) => {
      const placed = [];
      for (let i = 0; i < this.counts[side]; i++) {
        for (let tries = 0; tries < 40; tries++) {
          const x = cx + rand(-4.6, 4.6); const y = 0.5 + rand(-5, 5);
          if (placed.every((p) => Math.hypot(p[0] - x, p[1] - y) > 0.75)) { placed.push([x, y]); this.dots.push(this.disc(x, y, 0.3, side ? PALETTE.pink : PALETTE.cyan, { shine: 0.5 })); break; }
        }
      }
    });
  }

  answer(side) {
    const more = this.counts[0] > this.counts[1] ? 0 : 1;
    if (side === more) { this.streak++; this.right_++; this.score += 10 + Math.min(30, this.streak * 2); this.audio.blip(Math.min(12, this.streak)); }
    else { this.streak = 0; this.timeLeft -= 2; this.audio.bad(); this.hud.toast('-2 s', 400); }
    this.deal();
  }

  update(dt) {
    this.timeLeft -= dt;
    if (this.input.hit('ArrowLeft', 'KeyA')) this.answer(0);
    else if (this.input.hit('ArrowRight', 'KeyD')) this.answer(1);
    else if (this.clickedNow()) { const h = this.pickAt([this.left, this.right]); if (h) this.answer(h.object === this.left ? 0 : 1); }
    this.fx(dt);
    this.stat('Right', this.right_);
    this.stat('Streak', this.streak);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 8);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `${this.right_} right answers.`); }
  }
}
