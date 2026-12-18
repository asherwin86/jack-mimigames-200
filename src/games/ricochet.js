import { Flat, FW, FB, FT, PALETTE, COLORS } from '../engine/Flat.js';
import { rand, pick, randInt } from '../engine/utils.js';

const SHOTS = 12;
const SPEED = 20;

export default class Ricochet extends Flat {
  start() {
    this.frame({ top: '#1a1a3a', bottom: '#07070f' });
    this.gun = this.rect(0, FB + 0.8, 1.4, 1.4, PALETTE.cyan);
    this.aim = this.rect(0, FB + 3, 0.12, 4, PALETTE.white, { z: -0.2, shine: 0.2 });
    this.targets = [];
    this.bullet = null;
    this.shots = SHOTS;
    this.hits = 0;
    this.angle = Math.PI / 2;
    for (let i = 0; i < 7; i++) this.addTarget();
    this.hud.hint('Aim with the mouse · click to fire a bouncing shot · hit as many blocks as you can with twelve shots');
  }

  addTarget() {
    for (let tries = 0; tries < 30; tries++) {
      const x = rand(-FW + 2, FW - 2); const y = rand(FB + 5, FT - 1.5);
      if (this.targets.some((t) => Math.abs(t.position.x - x) < 2.2 && Math.abs(t.position.y - y) < 1.8)) continue;
      const t = this.rect(x, y, 1.8, 1.2, pick(COLORS));
      this.targets.push(t);
      return;
    }
  }

  update(dt) {
    const m = this.mouse();
    this.angle = Math.max(0.25, Math.min(Math.PI - 0.25, Math.atan2(m.y - this.gun.position.y, m.x - this.gun.position.x)));
    this.aim.position.set(this.gun.position.x + Math.cos(this.angle) * 3, this.gun.position.y + Math.sin(this.angle) * 3, -0.2);
    this.aim.rotation.z = this.angle - Math.PI / 2;
    this.aim.visible = !this.bullet;
    if (!this.bullet && this.shots > 0 && this.clickedNow()) {
      this.shots--;
      this.bullet = { mesh: this.disc(this.gun.position.x, this.gun.position.y + 1, 0.3, PALETTE.white, { shine: 1.2 }), vx: Math.cos(this.angle) * SPEED, vy: Math.sin(this.angle) * SPEED, bounces: 0, hits: 0 };
      this.audio.blip(3);
    }
    const b = this.bullet;
    if (b) {
      const steps = 3;
      for (let s = 0; s < steps && this.bullet; s++) {
        const p = b.mesh.position;
        p.x += (b.vx * dt) / steps; p.y += (b.vy * dt) / steps;
        if (p.x < -FW + 0.3 || p.x > FW - 0.3) { b.vx *= -1; p.x = Math.max(-FW + 0.3, Math.min(FW - 0.3, p.x)); b.bounces++; this.audio.blip(7); }
        if (p.y > FT - 0.3) { b.vy *= -1; p.y = FT - 0.3; b.bounces++; this.audio.blip(7); }
        for (let i = this.targets.length - 1; i >= 0; i--) {
          const t = this.targets[i];
          if (Math.abs(p.x - t.position.x) < 1.1 && Math.abs(p.y - t.position.y) < 0.9) {
            b.hits++; this.hits++;
            this.score += 10 * b.hits;
            this.audio.good();
            this.pop(t.position.x, t.position.y, t.material.color.getHex(), 12);
            this.remove(t); this.targets.splice(i, 1);
            this.addTarget();
            b.vy *= -1;
          }
        }
        if (p.y < FB - 1 || b.bounces > 6) { this.remove(b.mesh); this.bullet = null; }
      }
    }
    this.fx(dt);
    this.stat('Shots', this.shots, this.shots <= 2);
    this.stat('Blocks', this.hits);
    this.stat('Score', this.score);
    if (!this.bullet && this.shots <= 0) { this.audio.win(); this.end(this.score, `${this.hits} blocks hit.`); }
  }
}
