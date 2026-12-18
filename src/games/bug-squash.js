import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

export default class BugSquash extends Flat {
  start() {
    this.frame({ top: '#2a3a14', bottom: '#080d03', panel: 0x3a5a1a });
    this.food = this.disc(0, 0, 1.3, PALETTE.amber, { z: -0.1 });
    this.bugs = [];
    this.hp = 12;
    this.t = 0;
    this.spawnIn = 0.4;
    this.squashed = 0;
    this.hud.hint('Click the bugs before they reach the cake · the big ones take two hits · when the cake is gone it is over');
  }

  update(dt) {
    this.t += dt;
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnIn = Math.max(0.28, 0.9 - this.t * 0.012);
      const a = rand(0, Math.PI * 2);
      const big = Math.random() < Math.min(0.35, 0.05 + this.t * 0.006);
      const b = this.disc(Math.cos(a) * 12, Math.sin(a) * 9, big ? 0.9 : 0.5, big ? PALETTE.violet : PALETTE.lime);
      b.userData = { big, hp: big ? 2 : 1, speed: (big ? 1.6 : 2.6) + this.t * 0.03 + rand(0, 1) };
      this.bugs.push(b);
    }
    if (this.clickedNow()) {
      const hit = this.pickAt(this.bugs);
      if (hit) {
        const b = hit.object;
        b.userData.hp--;
        if (b.userData.hp <= 0) { this.squashed++; this.score += b.userData.big ? 15 : 5; this.audio.good(); this.pop(b.position.x, b.position.y, PALETTE.lime, 10); this.remove(b); this.bugs.splice(this.bugs.indexOf(b), 1); }
        else { this.audio.blip(6); b.userData.speed *= 0.6; b.position.x *= 1.1; b.position.y *= 1.1; }
      }
    }
    for (let i = this.bugs.length - 1; i >= 0; i--) {
      const b = this.bugs[i];
      const d = Math.hypot(b.position.x, b.position.y) || 1;
      b.position.x -= (b.position.x / d) * b.userData.speed * dt; b.position.y -= (b.position.y / d) * b.userData.speed * dt;
      if (d < 1.6) { this.hp--; this.audio.bad(); this.remove(b); this.bugs.splice(i, 1); this.food.scale.setScalar(Math.max(0.2, this.hp / 12)); }
    }
    this.fx(dt);
    this.stat('Cake', this.hp, this.hp <= 4);
    this.stat('Squashed', this.squashed);
    this.stat('Score', this.score);
    if (this.hp <= 0) { this.audio.lose(); this.end(this.score, `You squashed ${this.squashed} bugs.`); }
  }
}
