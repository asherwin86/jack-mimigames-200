import { Flat, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const PINS = 5;
const RING = 4.6;
const DOTS = 60;

/** Is angle a (radians) inside the arc centred on c with the given half-width? */
export function inArc(a, c, half) {
  let d = (a - c) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d) <= half;
}

export default class LockPicker extends Flat {
  start() {
    this.frame({ top: '#2a2a1a', bottom: '#0a0a05' });
    this.dots = [];
    for (let i = 0; i < DOTS; i++) { const a = (i / DOTS) * Math.PI * 2; this.dots.push(this.disc(Math.cos(a) * RING, Math.sin(a) * RING + 0.5, 0.2, 0x4a5a7a)); }
    this.pick = this.disc(0, 0, 0.55, PALETTE.white, { z: 0.5, shine: 1 });
    this.pinText = this.text('', 0, 0.5, 1.4, { width: 5, color: '#ffc861' });
    this.locks = 0;
    this.picks = 4;
    this.pin = 0;
    this.angle = 0;
    this.dir = 1;
    this.newPin();
    this.hud.hint('Click (or press Space) when the white marker is over the green gap · set all five pins to open the lock · four picks per lock');
  }

  newPin() {
    this.centre = rand(0, Math.PI * 2);
    this.half = Math.max(0.16, 0.42 - this.locks * 0.04 - this.pin * 0.015);
    this.speed = 2.2 + this.locks * 0.35 + this.pin * 0.12;
    this.paint();
    this.setText(this.pinText, `Pin ${this.pin + 1} / ${PINS}`);
  }

  paint() {
    this.dots.forEach((d, i) => { const a = (i / DOTS) * Math.PI * 2; const on = inArc(a, this.centre, this.half); d.material.color.set(on ? PALETTE.lime : 0x4a5a7a); d.material.emissive.set(d.material.color); d.scale.setScalar(on ? 1.5 : 1); });
  }

  update(dt) {
    this.angle += this.dir * this.speed * dt;
    this.pick.position.set(Math.cos(this.angle) * RING, Math.sin(this.angle) * RING + 0.5, 0.5);
    if (this.clickedNow() || this.input.hit('Space')) {
      if (inArc(this.angle, this.centre, this.half)) {
        this.pin++; this.score += 10; this.audio.good(); this.dir = Math.random() < 0.5 ? 1 : -1;
        if (this.pin >= PINS) { this.locks++; this.score += 50; this.pin = 0; this.picks = 4; this.audio.win(); this.hud.toast('Lock open!', 800); }
        this.newPin();
      } else {
        this.picks--; this.audio.bad(); this.pop(this.pick.position.x, this.pick.position.y, PALETTE.red, 10);
        if (this.picks <= 0) { this.audio.lose(); this.end(this.score, `You opened ${this.locks} lock${this.locks === 1 ? '' : 's'}.`); return; }
      }
    }
    this.fx(dt);
    this.stat('Locks', this.locks);
    this.stat('Picks', this.picks, this.picks === 1);
    this.stat('Score', this.score);
  }
}
