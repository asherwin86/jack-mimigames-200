import { Flat, FW, FB, FT, PALETTE, clamp } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const HALF = 8;       // half the plank's length

export default class BalanceBoard extends Flat {
  start() {
    this.frame({ top: '#1a2a3a', bottom: '#05080f' });
    this.rect(0, -3.2, 1.2, 2.2, 0x6a7aa8, { z: -0.3 });
    this.plank = this.rect(0, -1.8, HALF * 2, 0.5, 0xc79a52, { d: 0.8 });
    this.tilt = 0;
    this.balls = [];
    this.t = 0;
    this.addIn = 8;
    this.addBall(0);
    this.nudgeIn = 2;
    this.hud.hint('Tilt the plank with the mouse (left / right, or A / D) and keep every ball on it · a new ball joins every few seconds');
  }

  addBall(s) {
    const b = this.disc(0, 0, 0.6, [PALETTE.pink, PALETTE.cyan, PALETTE.lime, PALETTE.amber][this.balls.length % 4]);
    b.userData = { s, v: 0 };
    this.balls.push(b);
  }

  update(dt) {
    this.t += dt;
    const m = this.mouse();
    const k = this.axisX();
    const target = k ? k * 0.5 : clamp(m.x / FW, -1, 1) * 0.5;
    this.tilt += (target - this.tilt) * Math.min(1, dt * 7);
    this.plank.rotation.z = -this.tilt;     // the mouse side goes down, so the balls roll that way
    const c = Math.cos(this.tilt); const s = -Math.sin(this.tilt);
    this.addIn -= dt;
    if (this.addIn <= 0 && this.balls.length < 4) { this.addIn = 9; this.addBall(rand(-2, 2)); }
    this.nudgeIn -= dt;
    let nudge = 0;
    if (this.nudgeIn <= 0) { this.nudgeIn = rand(1.2, 2.6); nudge = rand(-3, 3); }
    let fell = false;
    for (const b of this.balls) {
      const u = b.userData;
      u.v += (Math.sin(this.tilt) * 26 - u.v * 0.25) * dt + (nudge ? nudge * 0.5 : 0);
      u.s += u.v * dt;
      b.position.set(u.s * c - s * 0.85, -1.8 + u.s * s + c * 0.85, 0);
      if (Math.abs(u.s) > HALF) fell = true;
    }
    this.fx(dt);
    this.stat('Balls', this.balls.length);
    this.stat('Time', Math.floor(this.t));
    if (fell) { this.audio.lose(); this.end(Math.floor(this.t * 10), `You balanced for ${this.t.toFixed(1)} seconds.`); }
  }
}
