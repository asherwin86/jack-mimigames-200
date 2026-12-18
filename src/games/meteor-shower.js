import { Flat, FW, FB, FT, PALETTE, clamp, hitDisc } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

export default class MeteorShower extends Flat {
  start() {
    this.frame();
    this.ship = this.rect(0, FB + 1.2, 1.8, 1, PALETTE.cyan);
    this.rocks = [];
    this.t = 0;
    this.spawnIn = 0.5;
    this.lives = 3;
    this.hurt = 0;
    this.dodged = 0;
    this.hud.hint('Move the mouse (or A / D) to dodge the falling rocks · three hits and it is over');
  }

  update(dt) {
    this.t += dt;
    const m = this.mouse();
    const k = this.axisX();
    const x = this.ship.position.x;
    this.ship.position.x = clamp(k ? x + k * 18 * dt : x + (m.x - x) * Math.min(1, dt * 14), -FW + 1, FW - 1);
    this.hurt = Math.max(0, this.hurt - dt);
    this.ship.visible = this.hurt <= 0 || Math.floor(this.hurt * 12) % 2 === 0;

    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnIn = Math.max(0.16, 0.7 - this.t * 0.008);
      const r = rand(0.45, 1.2);
      const rock = this.disc(rand(-FW + r, FW - r), FT + 2, r, PALETTE.amber);
      rock.userData = { r, vy: rand(6, 9) + this.t * 0.12 };
      this.rocks.push(rock);
    }
    for (let i = this.rocks.length - 1; i >= 0; i--) {
      const rk = this.rocks[i];
      rk.position.y -= rk.userData.vy * dt;
      rk.rotation.z += dt;
      if (this.hurt <= 0 && hitDisc(rk.position.x, rk.position.y, rk.userData.r, this.ship.position.x, this.ship.position.y, 0.7)) {
        this.lives--;
        this.hurt = 1.4;
        this.audio.bad();
        this.pop(rk.position.x, rk.position.y, PALETTE.red, 14);
        this.remove(rk);
        this.rocks.splice(i, 1);
        continue;
      }
      if (rk.position.y < FB - 2) { this.dodged++; this.remove(rk); this.rocks.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Lives', this.lives, this.lives === 1);
    this.stat('Dodged', this.dodged);
    if (this.lives <= 0) { this.audio.lose(); this.end(this.dodged * 5 + Math.floor(this.t), `${this.dodged} rocks dodged in ${Math.floor(this.t)} seconds.`); }
  }
}
