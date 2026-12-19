import { Flat, FW, FB, FT, PALETTE, clamp } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

export const PEN = { x0: 5.2, x1: 10.6, y0: -7.4, y1: -1.8 };
export const inPen = (x, y) => x >= PEN.x0 && x <= PEN.x1 && y >= PEN.y0 && y <= PEN.y1;
const SHEEP = 8;
const TIME = 75;

/** Moves a sheep (x, y) away from the dog at (dx, dy). Returns the new position. Sheep further than `radius` stay put. */
export function flee(x, y, dx, dy, dt, radius = 4.5) {
  const ex = x - dx; const ey = y - dy;
  const d = Math.hypot(ex, ey);
  if (d >= radius || d < 1e-6) return [x, y];
  const sp = 2.5 + (1 - d / radius) * 9;
  return [clamp(x + (ex / d) * sp * dt, -FW + 0.6, FW - 0.6), clamp(y + (ey / d) * sp * dt, FB + 0.6, FT - 0.6)];
}

export default class SheepHerd extends Flat {
  start() {
    this.frame({ top: '#2a4a22', bottom: '#0a1a08' });
    const pen = this.rect((PEN.x0 + PEN.x1) / 2, (PEN.y0 + PEN.y1) / 2, PEN.x1 - PEN.x0, PEN.y1 - PEN.y0, 0x3a2a14, { z: -0.5, d: 0.2, shine: 0.1 });
    this.rect(PEN.x0, (PEN.y0 + PEN.y1) / 2 + 2.3, 0.25, PEN.y1 - PEN.y0 - 4.6, 0xc99a52, { z: 0.1 });
    this.rect((PEN.x0 + PEN.x1) / 2, PEN.y1, PEN.x1 - PEN.x0, 0.25, 0xc99a52, { z: 0.1 });
    this.sheep = [];
    for (let i = 0; i < SHEEP; i++) {
      const m = this.disc(rand(-FW + 2, 3), rand(FB + 2, FT - 2), 0.62, 0xf2f2f2, { z: 0.2, shine: 0.3 });
      m.userData = { pen: false, wx: rand(-1, 1), wy: rand(-1, 1) };
      this.sheep.push(m);
    }
    this.dog = this.disc(-6, 0, 0.45, PALETTE.amber, { z: 0.5 });
    this.timeLeft = TIME;
    this.hud.hint('You are the dog: move the mouse near the sheep and they run away from you · herd all eight into the pen at the bottom right');
  }

  update(dt) {
    this.timeLeft -= dt;
    const m = this.mouse();
    this.dog.position.x = m.x; this.dog.position.y = m.y;
    for (const s of this.sheep) {
      const u = s.userData;
      if (u.pen) continue;
      let [x, y] = flee(s.position.x, s.position.y, m.x, m.y, dt);
      if (x === s.position.x && y === s.position.y) {
        if (Math.random() < dt * 0.6) { u.wx = rand(-1, 1); u.wy = rand(-1, 1); }
        x = clamp(x + u.wx * 0.5 * dt, -FW + 0.6, FW - 0.6); y = clamp(y + u.wy * 0.5 * dt, FB + 0.6, FT - 0.6);
      }
      s.position.x = x; s.position.y = y;
      if (inPen(x, y)) { u.pen = true; s.material.color.set(PALETTE.lime); s.material.emissive.set(PALETTE.lime); this.audio.good(); }
    }
    const inside = this.sheep.filter((s) => s.userData.pen).length;
    this.fx(dt);
    this.stat('Penned', `${inside}/${SHEEP}`);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 10);
    if (inside === SHEEP) { this.audio.win(); this.end(SHEEP * 100 + Math.floor(this.timeLeft) * 5, `All ${SHEEP} sheep penned with ${Math.floor(this.timeLeft)} seconds to spare.`); }
    else if (this.timeLeft <= 0) { this.audio.lose(); this.end(inside * 100, `You penned ${inside} of ${SHEEP} sheep.`); }
  }
}
