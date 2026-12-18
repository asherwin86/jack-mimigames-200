import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';

const THROWS = 3;
const LINE = 8;           // the throwing line, as a position along the run-up

/** How far a javelin goes for a run-up speed (0..1) and a release angle (radians). Best at about 45 degrees. */
export const distanceFor = (speed, angle) => Math.round(Math.max(0, (20 + speed * 70) * Math.sin(2 * angle) * 0.95 + 8 * speed));

export default class Javelin extends Flat {
  start() {
    this.frame({ top: '#1a3a5a', bottom: '#06101a' });
    this.rect(0, FB + 0.2, FW * 2, 0.5, 0x2a7a3a, { z: -0.3 });
    this.rect(LINE - 1.5, FB + 0.9, 0.2, 1.4, PALETTE.white, { z: -0.2 });
    this.runner = this.rect(-9, FB + 1.4, 0.9, 1.8, PALETTE.cyan);
    this.spear = this.rect(-9, FB + 1.9, 2.4, 0.12, PALETTE.amber);
    this.speedBar = this.rect(-9.2, 5, 0.4, 0.1, PALETTE.lime, { z: 0.3 });
    this.angleBar = this.rect(9, 2, 0.4, 0.4, PALETTE.amber, { z: 0.3 });
    this.rect(9, 2, 0.4, 5, 0x2a3350, { z: 0.2 });
    this.msg = this.text('', 0, 7.2, 1, { width: 18, color: '#ffc861' });
    this.throwNo = 1;
    this.best = 0;
    this.begin();
    this.hud.hint('Mash A and D one after the other to run up · press Space to start the angle meter (before the line!) · Space again to throw');
  }

  begin() {
    this.speed = 0; this.px = -9; this.last = '';
    this.state = 'run'; this.t = 0; this.fouled = false;
    this.runner.position.set(this.px, FB + 1.4, 0);
    this.spear.position.set(this.px + 1, FB + 1.9, 0); this.spear.rotation.z = 0;
    this.setText(this.msg, `Throw ${this.throwNo} of ${THROWS}: run up!`);
  }

  update(dt) {
    if (this.state === 'run' || this.state === 'angle') {
      const a = this.input.hit('KeyA', 'ArrowLeft'); const d = this.input.hit('KeyD', 'ArrowRight');
      if (this.state === 'run') {
        if (a && this.last !== 'a') { this.speed = Math.min(1, this.speed + 0.06); this.last = 'a'; }
        if (d && this.last !== 'd') { this.speed = Math.min(1, this.speed + 0.06); this.last = 'd'; }
      }
      this.speed = Math.max(0, this.speed - 0.18 * dt);
      this.px += this.speed * 12 * dt;
      this.runner.position.x = this.px; this.spear.position.x = this.px + 1;
      this.speedBar.scale.y = Math.max(1, this.speed * 100); this.speedBar.position.y = 5 + (this.speedBar.scale.y * 0.1) / 2;
      if (this.px > LINE) { this.px = LINE; this.runner.position.x = LINE; if (this.state === 'run' || this.state === 'angle') this.foul(); return; }
      if (this.input.hit('Space') || this.clickedNow()) {
        if (this.state === 'run' && this.speed > 0.05) { this.state = 'angle'; this.setText(this.msg, 'Press Space to release at the right angle'); }
        else if (this.state === 'angle') this.release();
      }
      if (this.state === 'angle') {
        this.t += dt * 1.6;
        const ang = 0.15 + ((Math.sin(this.t * 2) + 1) / 2) * 1.2;
        this.angle = ang;
        this.spear.rotation.z = ang;
        this.angleBar.position.y = 2 - 2.5 + (ang / 1.35) * 5;
      }
    } else if (this.state === 'fly') {
      this.fly += dt / this.flyTime;
      const k = Math.min(1, this.fly);
      const x = this.fromX + k * Math.min(24, this.dist * 0.2);
      const y = FB + 1.9 + Math.sin(k * Math.PI) * Math.min(8, this.dist * 0.07);
      this.spear.position.set(x, y, 0);
      this.spear.rotation.z = Math.atan2(Math.cos(k * Math.PI) * 1.5, 1);
      if (k >= 1) {
        this.best = Math.max(this.best, this.dist);
        this.setText(this.msg, `${this.dist} m`, '#7bffb0');
        this.audio.good();
        this.state = 'rest'; this.wait = 1.4;
      }
    } else if (this.state === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        if (this.throwNo >= THROWS) { this.audio.win(); this.end(this.best, `Your best throw was ${this.best} metres.`); return; }
        this.throwNo++; this.begin();
      }
    }
    this.fx(dt);
    this.stat('Throw', `${this.throwNo}/${THROWS}`);
    this.stat('Best', `${this.best} m`);
  }

  release() {
    this.dist = distanceFor(this.speed, this.angle);
    this.fly = 0; this.fromX = this.px + 1; this.flyTime = 1.2;
    this.state = 'fly'; this.audio.blip(8);
  }

  foul() {
    this.audio.bad();
    this.setText(this.msg, 'Foul! You crossed the line', '#ff5f6d');
    this.state = 'rest'; this.wait = 1.4; this.dist = 0;
  }
}
