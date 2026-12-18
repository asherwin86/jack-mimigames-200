import { Flat, FW, FB, FT, PALETTE, clamp } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const R = 0.4;
const FLIP_LEN = 3.2;

export default class MiniPinball extends Flat {
  start() {
    this.frame({ top: '#1a1038', bottom: '#050210' });
    this.bumpers = [[-4, 3.5], [4, 3.5], [0, 6], [-6, -0.5], [6, -0.5]].map(([x, y]) => {
      const b = this.disc(x, y, 1.1, PALETTE.pink, { shine: 0.9 });
      b.userData = { r: 1.1, glow: 0 };
      return b;
    });
    this.flippers = [
      { side: -1, px: -4.2, py: FB + 1.8, rest: -0.45, up: 0.45, angle: -0.45, w: 0, mesh: this.rect(0, 0, FLIP_LEN, 0.55, PALETTE.cyan) },
      { side: 1, px: 4.2, py: FB + 1.8, rest: Math.PI + 0.45, up: Math.PI - 0.45, angle: Math.PI + 0.45, w: 0, mesh: this.rect(0, 0, FLIP_LEN, 0.55, PALETTE.cyan) },
    ];
    this.ball = this.disc(FW - 1, FB + 1, R, PALETTE.white, { shine: 1 });
    this.vx = 0; this.vy = 0;
    this.state = 'ready';
    this.balls = 3;
    this.hud.hint('Space (or click) launches · A / ← and D / → work the flippers · hit the bumpers for points · three balls');
    this.updateFlippers(0);
  }

  updateFlippers(dt) {
    const left = this.input.key('KeyA', 'ArrowLeft') || (this.input.down && this.mouse().x < 0);
    const right = this.input.key('KeyD', 'ArrowRight') || (this.input.down && this.mouse().x >= 0);
    this.flippers.forEach((f) => {
      const want = (f.side < 0 ? left : right) ? f.up : f.rest;
      const prev = f.angle;
      const step = 22 * dt;
      f.angle += clamp(want - f.angle, -step, step);
      f.w = dt ? (f.angle - prev) / dt : 0;
      f.mesh.position.set(f.px + Math.cos(f.angle) * FLIP_LEN / 2, f.py + Math.sin(f.angle) * FLIP_LEN / 2, 0);
      f.mesh.rotation.z = f.angle;
    });
  }

  update(dt) {
    this.updateFlippers(dt);
    const p = this.ball.position;
    if (this.state === 'ready') {
      p.set(FW - 1, FB + 1, 0);
      if (this.input.hit('Space') || this.clickedNow()) { this.vx = rand(-4, -1); this.vy = 26; this.state = 'play'; this.audio.blip(6); }
    } else {
      const steps = 4;
      for (let s = 0; s < steps; s++) {
        this.vy -= (14 * dt) / steps;
        p.x += (this.vx * dt) / steps; p.y += (this.vy * dt) / steps;
        if (p.x < -FW + R) { p.x = -FW + R; this.vx = Math.abs(this.vx) * 0.8; }
        if (p.x > FW - R) { p.x = FW - R; this.vx = -Math.abs(this.vx) * 0.8; }
        if (p.y > FT - R) { p.y = FT - R; this.vy = -Math.abs(this.vy) * 0.8; }
        for (const b of this.bumpers) {
          const dx = p.x - b.position.x; const dy = p.y - b.position.y; const d = Math.hypot(dx, dy);
          if (d < b.userData.r + R && d > 0) {
            const nx = dx / d; const ny = dy / d;
            const dot = this.vx * nx + this.vy * ny;
            this.vx -= 2 * dot * nx; this.vy -= 2 * dot * ny;
            this.vx += nx * 8; this.vy += ny * 8;
            p.x = b.position.x + nx * (b.userData.r + R); p.y = b.position.y + ny * (b.userData.r + R);
            this.score += 100; b.userData.glow = 0.25; this.audio.blip(10); this.pop(p.x, p.y, PALETTE.pink, 6);
          }
        }
        for (const f of this.flippers) {
          const ex = f.px + Math.cos(f.angle) * FLIP_LEN; const ey = f.py + Math.sin(f.angle) * FLIP_LEN;
          const sx = ex - f.px; const sy = ey - f.py;
          const t = clamp(((p.x - f.px) * sx + (p.y - f.py) * sy) / (sx * sx + sy * sy), 0, 1);
          const cx = f.px + sx * t; const cy = f.py + sy * t;
          const dx = p.x - cx; const dy = p.y - cy; const d = Math.hypot(dx, dy);
          if (d < R + 0.3 && d > 0) {
            const nx = dx / d; const ny = dy / d;
            const arm = t * FLIP_LEN;
            const tipVx = -Math.sin(f.angle) * f.w * arm; const tipVy = Math.cos(f.angle) * f.w * arm;
            const relx = this.vx - tipVx; const rely = this.vy - tipVy;
            const dot = relx * nx + rely * ny;
            if (dot < 0) { this.vx = tipVx + relx - 1.7 * dot * nx; this.vy = tipVy + rely - 1.7 * dot * ny; }
            p.x = cx + nx * (R + 0.31); p.y = cy + ny * (R + 0.31);
          }
        }
      }
      const sp = Math.hypot(this.vx, this.vy);
      if (sp > 34) { this.vx *= 34 / sp; this.vy *= 34 / sp; }
      if (p.y < FB - 1.5) {
        this.balls--; this.audio.bad();
        if (this.balls <= 0) { this.audio.lose(); this.end(this.score, `Final score ${this.score}.`); return; }
        this.state = 'ready';
      }
    }
    for (const b of this.bumpers) { b.userData.glow = Math.max(0, b.userData.glow - dt); b.scale.setScalar(1 + b.userData.glow * 1.2); }
    this.fx(dt);
    this.stat('Balls', this.balls);
    this.stat('Score', this.score);
  }
}
