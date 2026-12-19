import { Flat, FW, FT, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

export const LIGHT_R = 2.4;
export const inLight = (gx, gy, lx, ly, r = LIGHT_R) => (gx - lx) ** 2 + (gy - ly) ** 2 <= r * r;
const HOUSE = [0, -6.2];

export default class NightWatch extends Flat {
  start() {
    this.frame({ top: '#050a1a', bottom: '#010204' });
    this.rect(HOUSE[0], HOUSE[1], 4.4, 2.2, 0x6a5a4a, { z: 0, d: 0.8, shine: 0.2 });
    this.rect(HOUSE[0], HOUSE[1] + 1.5, 3.6, 0.8, 0x4a3a2a, { z: 0, d: 0.8, shine: 0.2 });
    this.light = this.disc(0, 0, LIGHT_R, 0xfff2b0, { z: 0.6, shine: 0.6 });
    this.light.material.transparent = true; this.light.material.opacity = 0.22;
    this.ghosts = []; this.spawnIn = 1; this.t = 0; this.lives = 5; this.banished = 0;
    this.hud.hint('Ghosts are heading for the house: shine the torch (the mouse) on them and they fade away · they slow down in the light · five ghosts reaching the house and it is over');
  }

  update(dt) {
    this.t += dt;
    const m = this.mouse();
    this.light.position.set(m.x, m.y, 0.6);
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnIn = Math.max(0.5, 1.5 - this.t * 0.012);
      const side = Math.random();
      const x = side < 0.6 ? rand(-FW + 1, FW - 1) : side < 0.8 ? -FW - 0.5 : FW + 0.5;
      const y = side < 0.6 ? FT + 0.5 : rand(0, FT);
      const g = this.disc(x, y, 0.55, 0xdde6ff, { z: 0.3, shine: 0.8 });
      g.material.transparent = true; g.userData = { hp: 1, sp: 1.7 + this.t * 0.02 + rand(0, 0.5) };
      this.ghosts.push(g);
    }
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const g = this.ghosts[i]; const u = g.userData;
      const lit = inLight(g.position.x, g.position.y, m.x, m.y);
      const dx = HOUSE[0] - g.position.x; const dy = HOUSE[1] - g.position.y; const d = Math.hypot(dx, dy) || 1;
      const sp = u.sp * (lit ? 0.3 : 1);
      g.position.x += (dx / d) * sp * dt; g.position.y += (dy / d) * sp * dt;
      if (lit) { u.hp -= dt * 1.1; g.material.opacity = Math.max(0.15, u.hp); }
      let gone = false;
      if (u.hp <= 0) { gone = true; this.banished++; this.score += 10; this.audio.blip(Math.min(12, this.banished % 8 + 4)); this.pop(g.position.x, g.position.y, 0xdde6ff, 8); }
      else if (d < 1.9) { gone = true; this.lives--; this.audio.bad(); }
      if (gone) { this.remove(g); this.ghosts.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Score', this.score);
    this.stat('Lives', this.lives, this.lives <= 1);
    if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You banished ${this.banished} ghosts.`); }
  }
}
