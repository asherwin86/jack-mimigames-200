import { Flat, FW, FB, FT, PALETTE, COLORS } from '../engine/Flat.js';
import { rand, pick } from '../engine/utils.js';

const MAX = 90;

export default class GravitySandbox extends Flat {
  start() {
    this.frame({ top: '#102a2a', bottom: '#030a0a' });
    this.balls = [];
    this.gx = 0; this.gy = -22;
    this.arrow = this.rect(0, FT - 0.3, 1.6, 0.25, PALETTE.white, { z: 0.6 });
    this.hud.hint('Click to drop a ball · arrows or WASD tilt gravity · Space switches gravity off and on · C clears');
    this.zero = false;
  }

  update(dt) {
    const m = this.mouse();
    if (this.clickedNow() && this.balls.length < MAX) {
      const r = rand(0.3, 0.8);
      const b = this.disc(m.x, m.y, r, pick(COLORS));
      b.userData = { r, vx: rand(-4, 4), vy: rand(-2, 4) };
      this.balls.push(b); this.audio.blip(4);
    }
    if (this.input.hit('Space')) this.zero = !this.zero;
    if (this.input.hit('KeyC')) { this.balls.forEach((b) => this.remove(b)); this.balls = []; }
    const ax = this.axisX(); const ay = this.axisY();
    if (ax || ay) { this.gx = ax * 22; this.gy = ay * 22; } else if (!this.zero) { this.gx = 0; this.gy = -22; }
    const gxx = this.zero ? 0 : this.gx; const gyy = this.zero ? 0 : this.gy;
    this.arrow.rotation.z = Math.atan2(gyy, gxx);
    this.arrow.visible = !this.zero;
    for (const b of this.balls) {
      const u = b.userData;
      u.vx += gxx * dt; u.vy += gyy * dt;
      u.vx *= 1 - 0.12 * dt; u.vy *= 1 - 0.12 * dt;
      b.position.x += u.vx * dt; b.position.y += u.vy * dt;
      if (b.position.x < -FW + u.r) { b.position.x = -FW + u.r; u.vx = Math.abs(u.vx) * 0.75; }
      if (b.position.x > FW - u.r) { b.position.x = FW - u.r; u.vx = -Math.abs(u.vx) * 0.75; }
      if (b.position.y < FB + u.r) { b.position.y = FB + u.r; u.vy = Math.abs(u.vy) * 0.7; if (Math.abs(u.vy) < 1.5) u.vy = 0; u.vx *= 0.97; }
      if (b.position.y > FT - u.r) { b.position.y = FT - u.r; u.vy = -Math.abs(u.vy) * 0.75; }
    }
    for (let i = 0; i < this.balls.length; i++) for (let j = i + 1; j < this.balls.length; j++) {
      const a = this.balls[i]; const b = this.balls[j];
      const dx = b.position.x - a.position.x; const dy = b.position.y - a.position.y; const d = Math.hypot(dx, dy); const min = a.userData.r + b.userData.r;
      if (d > 0 && d < min) {
        const nx = dx / d; const ny = dy / d; const push = (min - d) / 2;
        a.position.x -= nx * push; a.position.y -= ny * push; b.position.x += nx * push; b.position.y += ny * push;
        const rel = (a.userData.vx - b.userData.vx) * nx + (a.userData.vy - b.userData.vy) * ny;
        if (rel > 0) { a.userData.vx -= rel * nx; a.userData.vy -= rel * ny; b.userData.vx += rel * nx; b.userData.vy += rel * ny; }
      }
    }
    this.fx(dt);
    this.stat('Balls', this.balls.length);
  }
}
