import { Flat, FW, FB, FT, PALETTE, clamp } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const TIME = 60;

export default class UfoAbduct extends Flat {
  start() {
    this.frame({ top: '#0b1a3a', bottom: '#050912' });
    this.rect(0, FB + 0.2, FW * 2, 0.5, 0x1c5a34, { z: -0.3 });
    this.ufo = this.rect(0, FT - 1.5, 3, 0.9, PALETTE.violet);
    this.beam = this.rect(0, (FT - 1.5 + FB) / 2, 2.6, FT - 1.5 - FB, PALETTE.lime, { z: -0.5, shine: 0.25 });
    this.beam.material.transparent = true;
    this.beam.material.opacity = 0.3;
    this.cows = [];
    this.timeLeft = TIME;
    this.taken = 0;
    this.spawnIn = 0.5;
    this.on = false;
    this.hud.hint('Move the mouse to fly the saucer · hold the button to beam the cows up · 60 seconds');
  }

  update(dt) {
    this.timeLeft -= dt;
    const m = this.mouse();
    this.ufo.position.x += (clamp(m.x, -FW + 1.5, FW - 1.5) - this.ufo.position.x) * Math.min(1, dt * 9);
    this.on = this.input.down || this.input.key('Space');
    this.beam.visible = this.on;
    this.beam.position.x = this.ufo.position.x;
    this.spawnIn -= dt;
    if (this.spawnIn <= 0 && this.cows.length < 8) {
      this.spawnIn = rand(0.5, 1.2);
      const dir = Math.random() < 0.5 ? 1 : -1;
      const cow = this.rect(-dir * (FW + 1), FB + 0.9, 1.4, 0.9, 0xf2f6ff);
      cow.userData = { vx: dir * rand(1.5, 3.2), lift: 0 };
      this.cows.push(cow);
    }
    for (let i = this.cows.length - 1; i >= 0; i--) {
      const c = this.cows[i];
      const under = Math.abs(c.position.x - this.ufo.position.x) < 1.3;
      if (this.on && under) { c.userData.lift = Math.min(1, c.userData.lift + dt * 1.6); c.position.y += 7 * dt; c.rotation.z += dt * 3; }
      else if (c.position.y > FB + 0.9) { c.position.y = Math.max(FB + 0.9, c.position.y - 9 * dt); c.rotation.z *= 0.9; }
      else c.position.x += c.userData.vx * dt;
      if (c.position.y >= this.ufo.position.y - 0.6) {
        this.taken++; this.audio.pickup(); this.pop(c.position.x, c.position.y, PALETTE.lime, 12);
        this.remove(c); this.cows.splice(i, 1);
      } else if (Math.abs(c.position.x) > FW + 2) { this.remove(c); this.cows.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Cows', this.taken);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 10);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.taken, `You abducted ${this.taken} cows.`); }
  }
}
