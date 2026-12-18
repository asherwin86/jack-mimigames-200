import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const STOP = 2.6;
const GAP = 2.0;
const SPEED = 5.5;

export default class TrafficControl extends Flat {
  start() {
    this.frame({ top: '#1a2a1a', bottom: '#050a05' });
    this.rect(0, 0, FW * 2, 2.6, 0x2a2f38, { z: -0.4, d: 0.2 });
    this.rect(0, 0, 2.6, FT - FB, 0x2a2f38, { z: -0.4, d: 0.2 });
    this.lightH = this.disc(-STOP - 0.8, 2, 0.5, PALETTE.lime);
    this.lightV = this.disc(2, STOP + 1.3, 0.5, PALETTE.red);
    this.green = 'h';
    this.clear = 0;
    this.cars = [];
    this.spawnIn = 0.5;
    this.t = 0;
    this.passed = 0;
    this.angry = 0;
    this.hud.hint('Click (or press Space) to swap which road has the green light · there is a short all-red pause · do not let cars crash or wait too long');
    this.paint();
  }

  paint() {
    const h = this.clear <= 0 && this.green === 'h'; const v = this.clear <= 0 && this.green === 'v';
    this.lightH.material.color.set(h ? PALETTE.lime : PALETTE.red); this.lightH.material.emissive.set(this.lightH.material.color);
    this.lightV.material.color.set(v ? PALETTE.lime : PALETTE.red); this.lightV.material.emissive.set(this.lightV.material.color);
  }

  canGo(road) { return this.clear <= 0 && this.green === road; }

  spawn() {
    const road = Math.random() < 0.5 ? 'h' : 'v';
    const lane = this.cars.filter((c) => c.userData.road === road);
    const last = lane.reduce((a, c) => (road === 'h' ? Math.min(a, c.position.x) : Math.max(a, c.position.y)), road === 'h' ? 99 : -99);
    if (road === 'h' ? last < -FW - 1.5 + GAP : last > FT + 1.5 - GAP) return;
    const car = road === 'h' ? this.rect(-FW - 1.5, 0, 1.7, 1, PALETTE.cyan) : this.rect(0, FT + 1.5, 1, 1.7, PALETTE.pink);
    car.userData = { road, wait: 0, angry: false };
    this.cars.push(car);
  }

  update(dt) {
    this.t += dt;
    if (this.clear > 0) this.clear -= dt;
    if (this.clickedNow() || this.input.hit('Space')) { this.green = this.green === 'h' ? 'v' : 'h'; this.clear = 0.8; this.audio.blip(3); }
    this.paint();
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) { this.spawnIn = Math.max(0.55, 1.5 - this.t * 0.012); this.spawn(); }
    for (const c of this.cars) {
      const h = c.userData.road === 'h';
      const pos = h ? c.position.x : -c.position.y;      // distance along its road, increasing as it drives
      const stopLine = h ? -STOP : -STOP;                  // both roads stop 2.6 before the middle
      let go = true;
      if (pos < stopLine && pos + SPEED * dt >= stopLine - 0.2 && !this.canGo(c.userData.road)) go = false;
      const ahead = this.cars.filter((o) => o !== c && o.userData.road === c.userData.road && (h ? o.position.x > c.position.x : o.position.y < c.position.y))
        .reduce((a, o) => Math.min(a, h ? o.position.x - c.position.x : c.position.y - o.position.y), 99);
      if (ahead < GAP) go = false;
      if (go) { if (h) c.position.x += SPEED * dt; else c.position.y -= SPEED * dt; c.userData.wait = Math.max(0, c.userData.wait - dt); }
      else c.userData.wait += dt;
      if (c.userData.wait > 9 && !c.userData.angry) { c.userData.angry = true; this.angry++; this.audio.bad(); c.material.color.set(PALETTE.red); c.material.emissive.set(PALETTE.red); }
    }
    for (const a of this.cars) for (const b of this.cars) {
      if (a.userData.road === 'h' && b.userData.road === 'v' && Math.abs(a.position.x - b.position.x) < 1.35 && Math.abs(a.position.y - b.position.y) < 1.35) { this.crash(a, b); return; }
    }
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      if (c.position.x > FW + 2 || c.position.y < FB - 2) { this.passed++; this.score += 10; this.remove(c); this.cars.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Passed', this.passed);
    this.stat('Angry', `${this.angry}/3`, this.angry >= 2);
    if (this.angry >= 3) { this.audio.lose(); this.end(this.score, `${this.passed} cars got through before the drivers gave up.`); }
  }

  crash(a, b) {
    this.audio.boom(); this.pop((a.position.x + b.position.x) / 2, (a.position.y + b.position.y) / 2, PALETTE.red, 30);
    this.end(this.score, `A crash after ${this.passed} cars.`);
  }
}
