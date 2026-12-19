import { Flat, FT, FB, PALETTE } from '../engine/Flat.js';

export const JUNCTION_Y = 1.5;
/** Which way the points must be set for a train of this colour: -1 left, +1 right. */
export const stationFor = (colour) => (colour === 'red' ? -1 : 1);

export default class RailSwitch extends Flat {
  start() {
    this.frame({ top: '#1a2a1a', bottom: '#050a05' });
    this.rect(0, (FT + JUNCTION_Y) / 2, 0.3, FT - JUNCTION_Y, 0x8a8a9a, { z: -0.3, d: 0.2 });
    for (const s of [-1, 1]) {
      const len = Math.hypot(5, 7);
      const r = this.rect(s * 2.5, JUNCTION_Y - 3.5, len, 0.3, 0x8a8a9a, { z: -0.3, d: 0.2 }); r.rotation.z = Math.atan2(-7, s * 5);
      this.rect(s * 5, FB + 1, 0.3, 4.5, 0x8a8a9a, { z: -0.3, d: 0.2 });
      this.rect(s * 5, FB + 0.8, 3.4, 1.4, s < 0 ? PALETTE.red : PALETTE.cyan, { z: -0.1, d: 0.5, shine: 0.4 });
    }
    this.arrow = this.rect(0, JUNCTION_Y, 1.4, 0.5, PALETTE.amber, { z: 0.3 });
    this.dir = -1;
    this.trains = []; this.spawnIn = 1; this.t = 0; this.lives = 5; this.delivered = 0;
    this.refresh();
    this.hud.hint('Red trains must go to the red station on the left, blue trains to the blue one on the right · click (or press ← →) to flip the points before the train gets to the fork');
  }

  refresh() { this.arrow.rotation.z = this.dir < 0 ? 0.6 : -0.6; this.arrow.position.x = this.dir * 0.4; }

  update(dt) {
    this.t += dt;
    if (this.input.hit('ArrowLeft', 'KeyA')) { this.dir = -1; this.refresh(); }
    else if (this.input.hit('ArrowRight', 'KeyD')) { this.dir = 1; this.refresh(); }
    else if (this.clickedNow() || this.input.hit('Space')) { this.dir = -this.dir; this.audio.blip(3); this.refresh(); }
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnIn = Math.max(1.0, 2.3 - this.t * 0.012);
      const colour = Math.random() < 0.5 ? 'red' : 'blue';
      const m = this.rect(0, FT + 1, 1.2, 1.7, colour === 'red' ? PALETTE.red : PALETTE.cyan, { z: 0.1, d: 0.8 });
      m.userData = { colour, branch: 0, vy: 4.6 + this.t * 0.04 };
      this.trains.push(m);
    }
    for (let i = this.trains.length - 1; i >= 0; i--) {
      const m = this.trains[i]; const u = m.userData;
      const before = m.position.y;
      m.position.y -= u.vy * dt;
      if (before > JUNCTION_Y && m.position.y <= JUNCTION_Y && !u.branch) u.branch = this.dir;
      if (u.branch) m.position.x = u.branch * 5 * Math.min(1, (JUNCTION_Y - m.position.y) / 7);
      if (m.position.y < FB + 1.4) {
        const ok = u.branch === stationFor(u.colour);
        if (ok) { this.delivered++; this.score += 10 + Math.min(20, this.delivered); this.audio.good(); this.pop(m.position.x, m.position.y, m.material.color.getHex(), 8); }
        else { this.lives--; this.audio.bad(); this.pop(m.position.x, m.position.y, 0xffffff, 12); }
        this.remove(m); this.trains.splice(i, 1);
      }
    }
    this.fx(dt);
    this.stat('Delivered', this.delivered);
    this.stat('Lives', this.lives, this.lives <= 1);
    this.stat('Score', this.score);
    if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You delivered ${this.delivered} trains.`); }
  }
}
