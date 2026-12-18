import { Flat, PALETTE } from '../engine/Flat.js';

export default class FidgetSpinner extends Flat {
  start() {
    this.frame({ top: '#1a2a3a', bottom: '#05080d' });
    this.hub = this.disc(0, 0.5, 1.1, PALETTE.white);
    this.arms = [0, 1, 2].map((i) => {
      const a = this.disc(Math.cos((i * 2 * Math.PI) / 3) * 3.2, 0.5 + Math.sin((i * 2 * Math.PI) / 3) * 3.2, 1.5, [PALETTE.pink, PALETTE.cyan, PALETTE.lime][i]);
      return a;
    });
    this.spokes = [0, 1, 2].map((i) => {
      const s = this.rect(0, 0, 3.2, 0.5, 0x6a7aa8, { z: -0.2 });
      return s;
    });
    this.angle = 0;
    this.w = 0;
    this.turns = 0;
    this.lastTick = 0;
    this.prev = null;
    this.hud.hint('Drag round the spinner (or click and flick) to spin it up · it slowly comes to rest · count the turns');
  }

  update(dt) {
    const m = this.mouse();
    if (this.input.down) {
      const dx = m.x; const dy = m.y - 0.5;
      const a = Math.atan2(dy, dx);
      if (this.prev !== null && Math.hypot(dx, dy) > 1) {
        let d = a - this.prev;
        while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        this.w += (d / Math.max(dt, 0.001)) * 0.2 * Math.min(1, dt * 30);
      }
      this.prev = a;
    } else this.prev = null;
    this.w = Math.max(-60, Math.min(60, this.w));
    this.w *= Math.exp(-0.45 * dt);
    if (Math.abs(this.w) < 0.02) this.w = 0;
    this.angle += this.w * dt;
    this.turns += Math.abs(this.w * dt) / (Math.PI * 2);
    const tick = Math.floor(this.angle / ((Math.PI * 2) / 3));
    if (tick !== this.lastTick) { this.lastTick = tick; if (Math.abs(this.w) > 1) this.audio.blip(Math.min(12, Math.abs(this.w) / 3)); }
    this.arms.forEach((a, i) => {
      const ang = this.angle + (i * Math.PI * 2) / 3;
      a.position.set(Math.cos(ang) * 3.2, 0.5 + Math.sin(ang) * 3.2, 0);
      this.spokes[i].position.set(Math.cos(ang) * 1.6, 0.5 + Math.sin(ang) * 1.6, -0.2);
      this.spokes[i].rotation.z = ang;
    });
    this.fx(dt);
    this.stat('Turns', Math.floor(this.turns));
    this.stat('Speed', Math.round(Math.abs(this.w) * 10) / 10);
  }
}
