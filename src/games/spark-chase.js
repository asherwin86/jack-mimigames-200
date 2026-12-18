import { Flat, FW, FB, FT, PALETTE, clamp, hitDisc } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const TIME = 45;

export default class SparkChase extends Flat {
  start() {
    this.frame({ top: '#0d2a2a', bottom: '#03090a' });
    this.me = this.disc(0, FB + 2, 0.7, PALETTE.cyan);
    this.spark = this.disc(0, 3, 0.45, PALETTE.amber, { shine: 1.4 });
    this.vel = { x: 0, y: 0 };
    this.timeLeft = TIME;
    this.caught = 0;
    this.hud.hint('Touch the spark with your dot · it runs away when you get close · 45 seconds');
  }

  update(dt) {
    this.timeLeft -= dt;
    const m = this.mouse();
    this.me.position.x += (m.x - this.me.position.x) * Math.min(1, dt * 11);
    this.me.position.y += (m.y - this.me.position.y) * Math.min(1, dt * 11);
    const s = this.spark.position;
    const dx = s.x - this.me.position.x; const dy = s.y - this.me.position.y;
    const d = Math.hypot(dx, dy) || 0.001;
    const flee = clamp((6 - d) / 6, 0, 1) * (14 + this.caught * 0.7);
    this.vel.x += (dx / d) * flee * dt * 5 + rand(-1, 1) * 40 * dt;
    this.vel.y += (dy / d) * flee * dt * 5 + rand(-1, 1) * 40 * dt;
    // The walls push back, so it cannot be pinned in a corner forever.
    if (s.x > FW - 2) this.vel.x -= 30 * dt; if (s.x < -FW + 2) this.vel.x += 30 * dt;
    if (s.y > FT - 2) this.vel.y -= 30 * dt; if (s.y < FB + 2) this.vel.y += 30 * dt;
    const sp = Math.hypot(this.vel.x, this.vel.y);
    const max = 7 + this.caught * 0.35;
    if (sp > max) { this.vel.x *= max / sp; this.vel.y *= max / sp; }
    s.x = clamp(s.x + this.vel.x * dt, -FW + 0.5, FW - 0.5);
    s.y = clamp(s.y + this.vel.y * dt, FB + 0.5, FT - 0.5);
    if (hitDisc(s.x, s.y, 0.45, this.me.position.x, this.me.position.y, 0.7)) {
      this.caught++;
      this.audio.pickup();
      this.pop(s.x, s.y, PALETTE.amber, 14);
      s.set(rand(-FW + 3, FW - 3), rand(FB + 3, FT - 3), 0);
      this.vel.x = 0; this.vel.y = 0;
    }
    this.fx(dt);
    this.stat('Caught', this.caught);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 10);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.caught, `You caught the spark ${this.caught} times.`); }
  }
}
