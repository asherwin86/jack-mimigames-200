import { Flat, FW, FB, FT, PALETTE, COLORS } from '../engine/Flat.js';
import { rand, pick } from '../engine/utils.js';

export default class BalloonPop extends Flat {
  start() {
    this.frame({ top: '#1f3a6b', bottom: '#0a1228' });
    this.balloons = [];
    this.t = 0;
    this.spawnIn = 0.4;
    this.misses = 0;
    this.popped = 0;
    this.combo = 0;
    this.comboT = 0;
    this.hud.hint('Click the balloons to pop them · gold ones are worth more · five escapes and it is over');
  }

  update(dt) {
    this.t += dt;
    this.comboT -= dt;
    if (this.comboT <= 0) this.combo = 0;
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnIn = Math.max(0.28, 0.9 - this.t * 0.012);
      const gold = Math.random() < 0.12;
      const b = this.disc(rand(-FW + 1.2, FW - 1.2), FB - 1.5, gold ? 0.9 : 1.15, gold ? PALETTE.amber : pick(COLORS));
      b.scale.set(1, 1.25, 0.6);
      b.userData = { vy: rand(2.6, 4) + this.t * 0.05 + (gold ? 2.5 : 0), sway: rand(0, 6), x0: b.position.x, gold };
      this.balloons.push(b);
    }
    if (this.clickedNow()) {
      const hit = this.pickAt(this.balloons);
      if (hit) {
        const b = hit.object;
        this.combo = this.comboT > 0 ? this.combo + 1 : 1;
        this.comboT = 1.2;
        this.popped++;
        this.score += (b.userData.gold ? 5 : 1) * Math.min(5, this.combo);
        this.audio.blip(Math.min(12, this.combo * 2));
        this.pop(b.position.x, b.position.y, b.material.color.getHex(), 12);
        this.remove(b);
        this.balloons.splice(this.balloons.indexOf(b), 1);
      }
    }
    for (let i = this.balloons.length - 1; i >= 0; i--) {
      const b = this.balloons[i];
      b.position.y += b.userData.vy * dt;
      b.position.x = b.userData.x0 + Math.sin(this.t * 1.6 + b.userData.sway) * 0.9;
      if (b.position.y > FT + 2) {
        if (!b.userData.gold) this.misses++;
        this.remove(b);
        this.balloons.splice(i, 1);
        this.audio.bad();
      }
    }
    this.fx(dt);
    this.stat('Escaped', `${this.misses}/5`, this.misses >= 4);
    this.stat('Popped', this.popped);
    this.stat('Score', this.score);
    if (this.misses >= 5) { this.audio.lose(); this.end(this.score, `You popped ${this.popped} balloons.`); }
  }
}
