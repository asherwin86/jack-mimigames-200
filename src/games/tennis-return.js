import { Flat, FW, FB, FT, PALETTE, clamp } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

export default class TennisReturn extends Flat {
  start() {
    this.frame({ top: '#2a4a1a', bottom: '#0a1405', panel: 0x2f7a3a, rails: 0xf2f6ff });
    this.rect(0, 0, FW * 2, 0.15, 0xffffff, { z: -0.3, shine: 0.1 });
    this.racket = this.rect(0, FB + 1.2, 3, 0.5, PALETTE.amber);
    this.ball = this.disc(0, FT - 1, 0.3, 0xf2f27a, { shine: 1 });
    this.shadow = this.disc(0, FT - 1, 0.3, 0x000000, { z: -0.2, shine: 0 });
    this.shadow.scale.set(1, 0.4, 0.2);
    this.rally = 0;
    this.lives = 3;
    this.best = 0;
    this.state = 'in';
    this.msg = this.text('', 0, 7.4, 0.9, { width: 16, color: '#ffc861' });
    this.serve();
    this.hud.hint('Slide the racket with the mouse · click as the ball reaches the bottom of the court (green flash) · return it to keep the rally going');
  }

  serve() {
    this.t = 0;
    this.dur = Math.max(0.65, 1.6 - this.rally * 0.05);
    this.x0 = rand(-6, 6); this.x1 = rand(-8, 8);
    this.state = 'in'; this.swung = false;
    this.setText(this.msg, this.rally ? `Rally ${this.rally}` : 'Here comes the serve');
  }

  update(dt) {
    const m = this.mouse();
    this.racket.position.x += (clamp(m.x, -FW + 1.5, FW - 1.5) - this.racket.position.x) * Math.min(1, dt * 16);
    if (this.state === 'in') {
      this.t += dt / this.dur;
      const k = this.t;
      const x = this.x0 + (this.x1 - this.x0) * k;
      const y = FT - 1 + (this.racket.position.y - (FT - 1)) * k;
      this.ball.position.set(x, y + Math.sin(k * Math.PI) * 1.2, 0.2);
      this.shadow.position.set(x, y, -0.2);
      this.ball.scale.setScalar(0.6 + k * 1.6);
      const zone = k > 0.82 && k < 1.04;
      this.racket.material.color.set(zone ? PALETTE.lime : PALETTE.amber); this.racket.material.emissive.set(this.racket.material.color);
      if (this.clickedNow() && !this.swung) {
        this.swung = true;
        if (zone && Math.abs(x - this.racket.position.x) < 2.1) { this.rally++; this.best = Math.max(this.best, this.rally); this.score += this.rally * 5; this.audio.good(); this.pop(x, y, PALETTE.lime, 10); this.state = 'back'; this.back = 0; }
        else this.miss();
      } else if (k > 1.08 && this.state === 'in') this.miss();
    } else if (this.state === 'back') {
      this.back += dt / 0.55;
      const k = this.back;
      this.ball.position.set(this.ball.position.x + (this.x1 > 0 ? -1 : 1) * dt, this.ball.position.y + 14 * dt, 0.2);
      this.ball.scale.setScalar(Math.max(0.3, 2.2 - k * 1.8));
      if (k >= 1) this.serve();
    } else if (this.state === 'lost') {
      this.back -= dt;
      if (this.back <= 0) { if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `Your best rally was ${this.best}.`); return; } this.serve(); }
    }
    this.fx(dt);
    this.stat('Rally', this.rally);
    this.stat('Lives', this.lives, this.lives === 1);
    this.stat('Score', this.score);
  }

  miss() {
    this.lives--; this.rally = 0; this.audio.bad(); this.state = 'lost'; this.back = 0.9;
    this.setText(this.msg, 'Missed it', '#ff5f6d');
  }
}
