import { Flat, FW, FB, FT, PALETTE, COLORS, hitDisc } from '../engine/Flat.js';
import { rand, pick } from '../engine/utils.js';

const TIME = 60;

export default class BeeGarden extends Flat {
  start() {
    this.frame({ top: '#17381f', bottom: '#06120a' });
    this.bee = this.disc(0, 0, 0.5, PALETTE.amber);
    this.flowers = [];
    this.wasps = [];
    this.timeLeft = TIME;
    this.pollen = 0;
    this.stung = 0;
    this.hurt = 0;
    this.spawnIn = 0.2;
    this.waspIn = 4;
    this.hud.hint('Fly the bee over open flowers to collect pollen · dodge the red wasps · 60 seconds');
  }

  update(dt) {
    this.timeLeft -= dt;
    this.hurt = Math.max(0, this.hurt - dt);
    const m = this.mouse();
    this.bee.position.x += (m.x - this.bee.position.x) * Math.min(1, dt * 10);
    this.bee.position.y += (m.y - this.bee.position.y) * Math.min(1, dt * 10);
    this.bee.visible = this.hurt <= 0 || Math.floor(this.hurt * 12) % 2 === 0;
    this.spawnIn -= dt;
    if (this.spawnIn <= 0 && this.flowers.length < 7) {
      this.spawnIn = rand(0.5, 1.1);
      const f = this.disc(rand(-FW + 1.5, FW - 1.5), rand(FB + 1.5, FT - 1.5), 0.9, pick(COLORS));
      f.userData = { life: rand(3, 5) };
      this.flowers.push(f);
    }
    this.waspIn -= dt;
    if (this.waspIn <= 0) {
      this.waspIn = Math.max(1.6, 5 - (TIME - this.timeLeft) * 0.06);
      const w = this.disc(rand(0, 1) < 0.5 ? -FW - 1 : FW + 1, rand(FB + 1, FT - 1), 0.5, PALETTE.red);
      w.userData = { life: 9 };
      this.wasps.push(w);
    }
    for (let i = this.flowers.length - 1; i >= 0; i--) {
      const f = this.flowers[i];
      f.userData.life -= dt;
      f.scale.setScalar(Math.min(1, f.userData.life / 1) * (0.9 + Math.sin(this.time * 6) * 0.05));
      if (hitDisc(f.position.x, f.position.y, 0.9, this.bee.position.x, this.bee.position.y, 0.5)) {
        this.pollen++; this.audio.pickup(); this.pop(f.position.x, f.position.y, f.material.color.getHex(), 8);
        this.remove(f); this.flowers.splice(i, 1);
      } else if (f.userData.life <= 0) { this.remove(f); this.flowers.splice(i, 1); }
    }
    for (let i = this.wasps.length - 1; i >= 0; i--) {
      const w = this.wasps[i];
      w.userData.life -= dt;
      const dx = this.bee.position.x - w.position.x; const dy = this.bee.position.y - w.position.y;
      const d = Math.hypot(dx, dy) || 1;
      w.position.x += (dx / d) * 4.2 * dt; w.position.y += (dy / d) * 4.2 * dt;
      if (this.hurt <= 0 && d < 0.95) { this.stung++; this.pollen = Math.max(0, this.pollen - 2); this.hurt = 1.2; this.audio.bad(); this.remove(w); this.wasps.splice(i, 1); continue; }
      if (w.userData.life <= 0) { this.remove(w); this.wasps.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Pollen', this.pollen);
    this.stat('Stings', this.stung);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 10);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.pollen, `You gathered ${this.pollen} pollen.`); }
  }
}
