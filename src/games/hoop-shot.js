import { Flat, FW, FB, FT, PALETTE, clamp } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const SHOTS = 10;
const G = 22;
const RIM_L = 0.9;     // half the gap between the rim ends

export default class HoopShot extends Flat {
  start() {
    this.frame({ top: '#2b1d10', bottom: '#0b0703' });
    this.floor = this.rect(0, FB + 0.1, FW * 2, 0.4, 0x7a5a2a, { z: -0.3 });
    this.board = this.rect(0, 0, 0.4, 3.6, 0xf2f6ff, { d: 0.6 });
    this.rimL = this.disc(0, 0, 0.22, PALETTE.red); this.rimR = this.disc(0, 0, 0.22, PALETTE.red);
    this.net = this.rect(0, 0, RIM_L * 2, 0.15, 0xffffff, { shine: 0.2 });
    this.ball = this.disc(-8, FB + 1, 0.5, PALETTE.amber);
    this.aim = this.rect(0, 0, 0.12, 2.5, PALETTE.white, { z: -0.1, shine: 0.3 });
    this.meter = this.rect(-9.5, 0, 0.5, 6, 0x2a3350, { z: 0.2 });
    this.fill = this.rect(-9.5, -3, 0.5, 0.1, PALETTE.lime, { z: 0.3 });
    this.shots = SHOTS;
    this.made = 0;
    this.state = 'aim';
    this.power = 0;
    this.charging = false;
    this.place();
    this.hud.hint('Aim with the mouse · hold the button to charge the power, release to shoot · ten shots');
  }

  place() {
    this.hx = rand(5.2, 8.2); this.hy = rand(-1, 5);
    this.board.position.set(this.hx + RIM_L + 0.5, this.hy + 1.2, 0);
    this.rimL.position.set(this.hx - RIM_L, this.hy, 0); this.rimR.position.set(this.hx + RIM_L, this.hy, 0);
    this.net.position.set(this.hx, this.hy - 0.3, -0.1);
    this.ball.position.set(-8, FB + 1.5, 0);
    this.vx = 0; this.vy = 0;
    this.state = 'aim';
  }

  shoot(angle, power) {
    const v = 8 + power * 18;
    this.vx = Math.cos(angle) * v; this.vy = Math.sin(angle) * v;
    this.state = 'fly'; this.scored = false; this.audio.blip(5);
    this.shots--;
  }

  update(dt) {
    const m = this.mouse();
    if (this.state === 'aim') {
      const a = clamp(Math.atan2(m.y - this.ball.position.y, m.x - this.ball.position.x), 0.15, 1.45);
      this.angle = a;
      this.aim.visible = true;
      this.aim.position.set(this.ball.position.x + Math.cos(a) * 2, this.ball.position.y + Math.sin(a) * 2, -0.1);
      this.aim.rotation.z = a - Math.PI / 2;
      if (this.input.down && this.shots > 0) { this.charging = true; this.power = Math.min(1, this.power + dt * 0.9); }
      else if (this.charging) { this.charging = false; this.shoot(a, this.power); this.power = 0; }
      this.fill.scale.y = Math.max(1, this.power * 60); this.fill.position.y = -3 + (this.fill.scale.y * 0.1) / 2;
    } else if (this.state === 'fly') {
      this.aim.visible = false;
      const steps = 4;
      for (let s = 0; s < steps; s++) {
        const p = this.ball.position;
        const prevY = p.y;
        this.vy -= (G * dt) / steps;
        p.x += (this.vx * dt) / steps; p.y += (this.vy * dt) / steps;
        for (const rim of [this.rimL, this.rimR]) {
          const dx = p.x - rim.position.x; const dy = p.y - rim.position.y; const d = Math.hypot(dx, dy);
          if (d < 0.72 && d > 0) {
            const nx = dx / d; const ny = dy / d; const dot = this.vx * nx + this.vy * ny;
            if (dot < 0) { this.vx -= 1.6 * dot * nx; this.vy -= 1.6 * dot * ny; this.vx *= 0.8; this.vy *= 0.8; p.x = rim.position.x + nx * 0.73; p.y = rim.position.y + ny * 0.73; this.audio.thud(); }
          }
        }
        if (Math.abs(p.y - this.board.position.y) < 1.8 && p.x > this.board.position.x - 0.7 && p.x < this.board.position.x + 0.2 && this.vx > 0) { this.vx *= -0.55; p.x = this.board.position.x - 0.7; this.audio.thud(); }
        if (!this.scored && prevY > this.hy && p.y <= this.hy && this.vy < 0 && p.x > this.hx - RIM_L + 0.1 && p.x < this.hx + RIM_L - 0.1) {
          this.scored = true; this.made++;
          const far = this.hx + 8 > 14;
          this.score += far ? 3 : 2;
          this.audio.good(); this.pop(this.hx, this.hy, PALETTE.amber, 16);
        }
        if (p.y < FB + 0.5 || p.x > FW + 1) break;
      }
      if (this.ball.position.y < FB + 0.5 || this.ball.position.x > FW + 1) {
        if (this.shots <= 0) { this.audio.win(); this.end(this.score, `You made ${this.made} of ${SHOTS}.`); return; }
        this.place();
      }
    }
    this.fx(dt);
    this.stat('Shots', this.shots);
    this.stat('Made', this.made);
    this.stat('Score', this.score);
  }
}
