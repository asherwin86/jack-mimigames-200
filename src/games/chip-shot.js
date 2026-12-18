import { Flat, FW, FB, FT, PALETTE, clamp } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const HOLES = 6;
const BALL_R = 0.35;
const CUP_R = 0.75;

export default class ChipShot extends Flat {
  start() {
    this.frame({ top: '#143a1a', bottom: '#041208', panel: 0x1f6b2d, rails: 0x6b4a2a });
    this.ball = this.disc(0, 0, BALL_R, PALETTE.white);
    this.cup = this.disc(0, 0, CUP_R, 0x050505, { z: -0.2, shine: 0 });
    this.pin = this.rect(0, 0, 0.12, 2.2, PALETTE.red, { shine: 0.4 });
    this.aim = this.rect(0, 0, 0.1, 3, PALETTE.white, { z: -0.1, shine: 0.3 });
    this.hazards = [];
    this.hole = 0;
    this.total = 0;
    this.strokes = 0;
    this.power = 0;
    this.charging = false;
    this.moving = false;
    this.msg = this.text('', 0, FT - 0.4, 0.9, { width: 14, color: '#ffc861' });
    this.nextHole();
    this.hud.hint('Aim with the mouse · hold to charge, release to hit · sink it in as few strokes as you can · water adds a stroke, sand is slow');
  }

  nextHole() {
    for (const h of this.hazards) this.remove(h.mesh);
    this.hazards = [];
    this.hole++;
    this.strokes = 0;
    this.start = { x: rand(-FW + 2, -FW + 5), y: rand(FB + 2, FT - 3) };
    this.pos = { ...this.start };
    this.vel = { x: 0, y: 0 };
    this.holePos = { x: rand(FW - 6, FW - 2), y: rand(FB + 2, FT - 3) };
    this.par = this.hole <= 2 ? 3 : 4;
    const n = Math.min(4, 1 + Math.floor(this.hole / 2));
    for (let i = 0; i < n; i++) {
      const water = i % 2 === 0;
      const w = rand(2.5, 4); const h = rand(2.5, 5);
      const x = rand(-FW + 7, FW - 7); const y = rand(FB + 3, FT - 3);
      const mesh = this.rect(x, y, w, h, water ? 0x2b6bd6 : 0xd9c27a, { z: -0.25, shine: 0.25, d: 0.2 });
      this.hazards.push({ mesh, x, y, w, h, water });
    }
    // The tee and the cup are never inside a hazard.
    this.hazards = this.hazards.filter((hz) => {
      const near = (p) => Math.abs(p.x - hz.x) < hz.w / 2 + 1 && Math.abs(p.y - hz.y) < hz.h / 2 + 1;
      if (near(this.start) || near(this.holePos)) { this.remove(hz.mesh); return false; }
      return true;
    });
    this.cup.position.set(this.holePos.x, this.holePos.y, -0.2);
    this.pin.position.set(this.holePos.x, this.holePos.y + 1.1, 0);
    this.ball.position.set(this.pos.x, this.pos.y, 0);
    this.setText(this.msg, `Hole ${this.hole} of ${HOLES}  ·  par ${this.par}`);
  }

  hazardAt(p) { return this.hazards.find((hz) => Math.abs(p.x - hz.x) < hz.w / 2 && Math.abs(p.y - hz.y) < hz.h / 2); }

  update(dt) {
    const m = this.mouse();
    if (!this.moving) {
      const a = Math.atan2(m.y - this.pos.y, m.x - this.pos.x);
      this.aim.visible = true;
      this.aim.position.set(this.pos.x + Math.cos(a) * 2, this.pos.y + Math.sin(a) * 2, -0.1);
      this.aim.rotation.z = a - Math.PI / 2;
      this.aim.scale.y = 0.5 + this.power * 1.5;
      if (this.input.down) { this.charging = true; this.power = Math.min(1, this.power + dt * 0.8); }
      else if (this.charging) {
        this.charging = false;
        const v = 6 + this.power * 24;
        this.vel.x = Math.cos(a) * v; this.vel.y = Math.sin(a) * v;
        this.power = 0; this.moving = true; this.strokes++; this.lastSafe = { ...this.pos }; this.audio.blip(4);
      }
    } else {
      this.aim.visible = false;
      const hz = this.hazardAt(this.pos);
      const friction = hz && !hz.water ? 5 : 0.9;
      const sp = Math.hypot(this.vel.x, this.vel.y);
      const k = Math.max(0, 1 - (friction * dt) - (sp < 2 ? 2 * dt : 0));
      this.vel.x *= k; this.vel.y *= k;
      this.pos.x += this.vel.x * dt; this.pos.y += this.vel.y * dt;
      if (this.pos.x < -FW + BALL_R || this.pos.x > FW - BALL_R) { this.vel.x *= -0.7; this.pos.x = clamp(this.pos.x, -FW + BALL_R, FW - BALL_R); }
      if (this.pos.y < FB + BALL_R || this.pos.y > FT - BALL_R) { this.vel.y *= -0.7; this.pos.y = clamp(this.pos.y, FB + BALL_R, FT - BALL_R); }
      const dc = Math.hypot(this.pos.x - this.holePos.x, this.pos.y - this.holePos.y);
      const speed = Math.hypot(this.vel.x, this.vel.y);
      if (dc < CUP_R - 0.1 && speed < 9) {
        this.total += this.strokes; this.audio.win(); this.pop(this.holePos.x, this.holePos.y, PALETTE.lime, 18);
        this.hud.toast(this.strokes === 1 ? 'Hole in one!' : this.strokes - this.par <= 0 ? 'Par or better' : `${this.strokes - this.par} over`, 900);
        this.moving = false;
        if (this.hole >= HOLES) { this.end(this.total, `You took ${this.total} strokes over ${HOLES} holes.`); return; }
        this.nextHole();
      } else if (hz && hz.water && speed < 4) {
        this.strokes++; this.audio.bad(); this.pos = { ...this.lastSafe }; this.vel = { x: 0, y: 0 }; this.moving = false; this.hud.toast('Splash! +1', 700);
      } else if (speed < 0.35) { this.vel = { x: 0, y: 0 }; this.moving = false; }
      this.ball.position.set(this.pos.x, this.pos.y, 0);
    }
    this.fx(dt);
    this.stat('Hole', `${Math.min(this.hole, HOLES)}/${HOLES}`);
    this.stat('Strokes', this.strokes);
    this.stat('Total', this.total + this.strokes);
  }
}
