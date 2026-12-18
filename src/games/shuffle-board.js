import { Flat, FW, FB, FT, PALETTE, clamp } from '../engine/Flat.js';

const PUCKS = 8;
const R = 0.7;

/** The points a puck resting at height y earns. */
export const zoneScore = (y) => (y > 7 ? 0 : y > 4.5 ? 3 : y > 2 ? 2 : y > -0.5 ? 1 : 0);

export default class ShuffleBoard extends Flat {
  start() {
    this.frame({ top: '#2a2112', bottom: '#0a0803' });
    this.rect(0, 0.2, 14, 15, 0x9a7a3a, { z: -0.4, d: 0.2 });
    this.rect(0, 5.7, 14, 2.5, 0x2a5a8a, { z: -0.3, d: 0.2 });
    this.rect(0, 3.25, 14, 2.4, 0x2a7a8a, { z: -0.3, d: 0.2 });
    this.rect(0, 0.75, 14, 2.5, 0x2a8a6a, { z: -0.3, d: 0.2 });
    this.text('3', 5.2, 5.7, 1.3, { width: 1.3 }); this.text('2', 5.2, 3.25, 1.3, { width: 1.3 }); this.text('1', 5.2, 0.75, 1.3, { width: 1.3 });
    this.pucks = [];
    this.left = PUCKS;
    this.state = 'aim';
    this.t = 0;
    this.sx = 0;
    this.knob = this.rect(9.4, -4, 0.8, 0.4, PALETTE.lime, { z: 0.3 });
    this.rect(9.4, -4, 0.5, 8, 0x2a3350, { z: 0.2 });
    this.cur = null;
    this.spawnPuck();
    this.hud.hint('Move the mouse to line up · click to slide the puck with the power on the right · stop in the high zones, knock others away · 8 pucks');
  }

  spawnPuck() {
    const mesh = this.disc(0, FB + 1.2, R, this.left % 2 ? PALETTE.pink : PALETTE.cyan);
    mesh.scale.set(1, 1, 0.5);
    mesh.userData = { vx: 0, vy: 0, live: false };
    this.cur = mesh;
    this.pucks.push(mesh);
    this.state = 'aim';
  }

  update(dt) {
    const m = this.mouse();
    if (this.state === 'aim') {
      this.t += dt * 1.7;
      const power = (Math.sin(this.t * 2) + 1) / 2;
      this.knob.position.y = -4 + power * 8;
      this.cur.position.x += (clamp(m.x, -5.5, 5.5) - this.cur.position.x) * Math.min(1, dt * 12);
      if (this.clickedNow()) { this.cur.userData.vy = 9 + power * 12; this.cur.userData.live = true; this.left--; this.state = 'slide'; this.audio.blip(2); }
    } else if (this.state === 'slide') {
      let still = true;
      for (let s = 0; s < 3; s++) {
        for (const p of this.pucks) {
          const u = p.userData;
          p.position.x += (u.vx * dt) / 3; p.position.y += (u.vy * dt) / 3;
          const k = Math.max(0, 1 - (0.55 * dt) / 3);
          u.vx *= k; u.vy *= k;
          const sp = Math.hypot(u.vx, u.vy);
          if (sp < 0.15) { u.vx = 0; u.vy = 0; }
          if (sp > 0) still = false;
          if (p.position.x < -7 + R || p.position.x > 7 - R) { u.vx *= -0.6; p.position.x = clamp(p.position.x, -7 + R, 7 - R); }
        }
        for (let i = 0; i < this.pucks.length; i++) for (let j = i + 1; j < this.pucks.length; j++) {
          const a = this.pucks[i]; const b = this.pucks[j];
          const dx = b.position.x - a.position.x; const dy = b.position.y - a.position.y; const d = Math.hypot(dx, dy);
          if (d > 0 && d < R * 2) {
            const nx = dx / d; const ny = dy / d; const rel = (a.userData.vx - b.userData.vx) * nx + (a.userData.vy - b.userData.vy) * ny;
            if (rel > 0) { a.userData.vx -= rel * nx; a.userData.vy -= rel * ny; b.userData.vx += rel * nx; b.userData.vy += rel * ny; this.audio.thud(); }
            const push = (R * 2 - d) / 2; a.position.x -= nx * push; a.position.y -= ny * push; b.position.x += nx * push; b.position.y += ny * push;
          }
        }
      }
      if (still) {
        this.pucks = this.pucks.filter((p) => { if (p.position.y > 8.2) { this.remove(p); return false; } return true; });
        this.score = this.pucks.reduce((s, p) => s + zoneScore(p.position.y), 0);
        if (this.left <= 0) { this.audio.win(); this.end(this.score, `${this.pucks.length} pucks on the board.`); return; }
        this.spawnPuck();
      }
    }
    this.fx(dt);
    this.stat('Pucks', this.left);
    this.stat('Score', this.pucks.reduce((s, p) => s + (p.userData.live ? zoneScore(p.position.y) : 0), 0));
  }
}
