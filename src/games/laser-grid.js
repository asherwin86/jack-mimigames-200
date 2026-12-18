import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

export default class LaserGrid extends Flat {
  start() {
    this.frame({ top: '#220d2d', bottom: '#07030b' });
    this.me = this.disc(0, 0, 0.55, PALETTE.lime);
    this.beams = [];
    this.t = 0;
    this.spawnIn = 0.8;
    this.lives = 3;
    this.hurt = 0;
    this.hud.hint('Keep the green dot out of the red beams · move the mouse (or WASD) · three hits and it is over');
  }

  spawn() {
    const horizontal = Math.random() < 0.5;
    const pos = horizontal ? rand(FB + 1, FT - 1) : rand(-FW + 1, FW - 1);
    const mesh = horizontal ? this.rect(0, pos, FW * 2, 0.15, PALETTE.red, { z: 0.2 }) : this.rect(pos, (FT + FB) / 2, 0.15, FT - FB, PALETTE.red, { z: 0.2 });
    this.beams.push({ mesh, horizontal, pos, age: 0, warn: Math.max(0.55, 1.2 - this.t * 0.01), fire: 0.45 });
  }

  update(dt) {
    this.t += dt;
    this.hurt = Math.max(0, this.hurt - dt);
    const m = this.mouse();
    const k = this.axisX(); const j = this.axisY();
    if (k || j) { this.me.position.x = Math.max(-FW + 0.6, Math.min(FW - 0.6, this.me.position.x + k * 12 * dt)); this.me.position.y = Math.max(FB + 0.6, Math.min(FT - 0.6, this.me.position.y + j * 12 * dt)); }
    else { this.me.position.x += (m.x - this.me.position.x) * Math.min(1, dt * 18); this.me.position.y += (m.y - this.me.position.y) * Math.min(1, dt * 18); }
    this.me.visible = this.hurt <= 0 || Math.floor(this.hurt * 12) % 2 === 0;

    this.spawnIn -= dt;
    if (this.spawnIn <= 0) { this.spawnIn = Math.max(0.35, 1.1 - this.t * 0.012); this.spawn(); if (this.t > 25 && Math.random() < 0.5) this.spawn(); }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.age += dt;
      const firing = b.age >= b.warn;
      const thick = firing ? 1.1 : 0.15;
      if (b.horizontal) b.mesh.scale.y = thick / 0.15; else b.mesh.scale.x = thick / 0.15;
      b.mesh.material.emissiveIntensity = firing ? 1.4 : 0.3;
      if (firing && this.hurt <= 0) {
        const d = b.horizontal ? Math.abs(this.me.position.y - b.pos) : Math.abs(this.me.position.x - b.pos);
        if (d < 0.55 + thick / 2) { this.lives--; this.hurt = 1.4; this.audio.bad(); this.pop(this.me.position.x, this.me.position.y, PALETTE.red, 14); }
      }
      if (b.age > b.warn + b.fire) { this.remove(b.mesh); this.beams.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Lives', this.lives, this.lives === 1);
    this.stat('Time', Math.floor(this.t));
    if (this.lives <= 0) { this.audio.lose(); this.end(Math.floor(this.t * 10), `You lasted ${this.t.toFixed(1)} seconds.`); }
  }
}
