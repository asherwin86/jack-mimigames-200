import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';

const GOAL = 400;

export default class DragRace extends Flat {
  start() {
    this.frame({ top: '#1a1a2a', bottom: '#05050a' });
    this.rect(0, -1.5, 20, 0.4, 0x3a3a4a, { z: -0.3 });
    this.car = this.rect(-9, -0.6, 1.8, 1, PALETTE.red);
    this.rect(9.6, -0.6, 0.2, 2, PALETTE.white, { z: -0.2 });
    this.lights = [0, 1, 2].map((i) => this.disc(-1.5 + i * 1.5, 6, 0.55, 0x4a1a1a));
    this.gun = this.disc(0, 4, 0.55, 0x1a4a1a);
    this.gun.visible = false;
    this.tach = this.rect(0, -5, 12, 0.7, 0x2a3350, { z: 0.1 });
    this.green = this.rect(-6 + 12 * 0.865, -5, 12 * 0.17, 0.9, PALETTE.lime, { z: 0.15, shine: 0.3 });
    this.needle = this.rect(-6, -5, 0.25, 1.4, PALETTE.white, { z: 0.4 });
    this.msg = this.text('Wait for the green light, then press Space', 0, 3, 0.9, { width: 18, color: '#ffc861' });
    this.gearText = this.text('', 0, -6.8, 0.9, { width: 8, color: '#9fb1d8' });
    this.state = 'lights';
    this.lightIn = 0.8 + Math.random() * 1.2; this.stage = 0;
    this.gear = 1; this.rpm = 0; this.pos = 0; this.speed = 0; this.t = 0; this.penalty = 0; this.launched = false;
    this.hud.hint('Press Space the moment the light goes green · then Space again to change gear when the needle is in the green · 400 metres, best time wins');
  }

  update(dt) {
    const space = this.input.hit('Space') || this.clickedNow();
    if (this.state === 'lights') {
      this.lightIn -= dt;
      if (space) { this.penalty += 1; this.setText(this.msg, 'False start! +1 s', '#ff5f6d'); this.audio.bad(); this.lightIn = 1 + Math.random(); this.stage = 0; this.lights.forEach((l) => l.material.color.set(0x4a1a1a)); }
      if (this.lightIn <= 0) {
        if (this.stage < 3) { this.lights[this.stage].material.color.set(0xffaa33); this.lights[this.stage].material.emissive.set(0xffaa33); this.stage++; this.lightIn = 0.6; this.audio.blip(2); }
        else { this.state = 'go'; this.gun.visible = true; this.gun.material.color.set(0x33ff66); this.gun.material.emissive.set(0x33ff66); this.rpm = 0.3; this.setText(this.msg, 'GO!'); this.audio.good(); }
      }
    } else if (this.state === 'go') {
      this.t += dt;
      if (!this.launched) {
        if (space) { this.launched = true; this.rpm = 0.3; this.setText(this.msg, 'Shift in the green!'); }
      } else {
        this.rpm += dt * (0.62 - this.gear * 0.07);
        const topSpeed = 22 + this.gear * 14;
        this.speed += (topSpeed * Math.min(1, this.rpm + 0.15) - this.speed) * dt * 1.6;
        this.pos += this.speed * dt;
        if (space) {
          if (this.rpm >= 0.83 && this.rpm <= 1.0) { this.rpm = 0.42; this.gear = Math.min(5, this.gear + 1); this.audio.good(); this.setText(this.msg, 'Perfect shift'); }
          else if (this.rpm < 0.83) { this.rpm = 0.25; this.speed *= 0.92; this.audio.bad(); this.setText(this.msg, 'Too early', '#ff5f6d'); }
        }
        if (this.rpm > 1) { this.rpm = 0.3; this.speed *= 0.8; this.t += 0.35; this.audio.bad(); this.setText(this.msg, 'Over-revved!', '#ff5f6d'); }
      }
      this.car.position.x = -9 + (this.pos / GOAL) * 18.6;
      if (this.pos >= GOAL) {
        const time = Math.round((this.t + this.penalty) * 100) / 100;
        this.audio.win(); this.end(time, `${time} seconds for 400 metres.`); return;
      }
    }
    this.needle.position.x = -6 + Math.min(1.05, this.rpm) * 12;
    this.setText(this.gearText, `Gear ${this.gear}  ·  ${Math.round(this.speed * 3.6)} km/h`);
    this.fx(dt);
    this.stat('Time', (this.t + this.penalty).toFixed(2));
    this.stat('Distance', `${Math.floor(this.pos)} m`);
  }
}
