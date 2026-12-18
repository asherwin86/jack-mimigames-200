import { Flat, FW, FB, FT } from '../engine/Flat.js';
import { rand, randInt } from '../engine/utils.js';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export default class FallingLetters extends Flat {
  start() {
    this.frame({ top: '#142a1d', bottom: '#040a07' });
    this.letters = [];
    this.t = 0;
    this.spawnIn = 0.6;
    this.lives = 5;
    this.typed = 0;
    this.combo = 0;
    this.hud.hint('Type each letter before it reaches the ground · five misses and it is over');
  }

  update(dt) {
    this.t += dt;
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnIn = Math.max(0.45, 1.3 - this.t * 0.012);
      const ch = LETTERS[randInt(0, 25)];
      const m = this.text(ch, rand(-FW + 1.5, FW - 1.5), FT + 1, 1.8, { width: 1.8, color: '#7bffb0' });
      m.userData = { ch, vy: rand(1.8, 2.6) + this.t * 0.04 };
      this.letters.push(m);
    }
    for (const code of LETTERS.split('').map((c) => `Key${c}`)) {
      if (!this.input.hit(code)) continue;
      const ch = code.slice(3);
      let best = null;
      for (const l of this.letters) if (l.userData.ch === ch && (!best || l.position.y < best.position.y)) best = l;
      if (best) {
        this.combo++; this.typed++; this.score += Math.min(10, this.combo);
        this.audio.blip(Math.min(12, this.combo));
        this.pop(best.position.x, best.position.y, 0x7bffb0, 8);
        this.remove(best); this.letters.splice(this.letters.indexOf(best), 1);
      } else { this.combo = 0; this.audio.bad(); }
    }
    for (let i = this.letters.length - 1; i >= 0; i--) {
      const l = this.letters[i];
      l.position.y -= l.userData.vy * dt;
      if (l.position.y < FB + 0.6) { this.lives--; this.combo = 0; this.audio.bad(); this.pop(l.position.x, FB + 0.6, 0xff5f6d, 8); this.remove(l); this.letters.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Lives', this.lives, this.lives <= 2);
    this.stat('Typed', this.typed);
    this.stat('Score', this.score);
    if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You typed ${this.typed} letters.`); }
  }
}
