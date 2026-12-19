import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const G = 8; const FINISH = FB + 1.3; const R = 0.42; const PR = 0.3;
const RACES = 5;
const COLS = [PALETTE.red, PALETTE.amber, PALETTE.lime, PALETTE.cyan, PALETTE.pink, 0xffffff];
export const PAYOUT = [100, 40, 15, 0, 0, 0];
/** Bounce a marble (position px, py and velocity vx, vy) off a peg: returns the new velocity, or null if they do not touch. */
export function bounce(px, py, vx, vy, qx, qy, rest = 0.6, r = R + PR) {
  const dx = px - qx; const dy = py - qy; const d = Math.hypot(dx, dy);
  if (d >= r || d < 1e-9) return null;
  const nx = dx / d; const ny = dy / d; const vn = vx * nx + vy * ny;
  if (vn >= 0) return { vx, vy, push: r - d, nx, ny };
  return { vx: vx - (1 + rest) * vn * nx, vy: vy - (1 + rest) * vn * ny, push: r - d, nx, ny };
}

export default class MarbleRace extends Flat {
  start() {
    this.frame({ top: '#1a1a3a', bottom: '#05050f' });
    this.pegs = [];
    for (let row = 0; row < 7; row++) for (let i = 0; i < 11; i++) {
      const x = -FW + 1.2 + i * 2.0 + (row % 2) * 1.0; if (x > FW - 0.8) continue;
      const y = 5.4 - row * 1.7; this.pegs.push([x, y]); this.disc(x, y, PR, 0x6a7aa8, { z: -0.1, shine: 0.3 });
    }
    this.rect(0, FINISH - 0.6, FW * 2, 0.2, PALETTE.amber, { z: -0.2, d: 0.2, shine: 0.8 });
    this.info = this.text('', 0, 8.2, 0.9, { width: 18, color: '#ffc861' });
    this.race = 0; this.bet = -1; this.state = 'bet'; this.order = [];
    this.marbles = COLS.map((c, i) => { const m = this.disc(-7.5 + i * 3, FT - 0.8, R, c, { z: 0.3 }); m.userData = { i, vx: 0, vy: 0, done: false, rest: rand(0.5, 0.72), still: 0 }; return m; });
    this.go = this.rect(8.7, -3, 4.2, 1.4, PALETTE.lime, { d: 0.5 }); this.text('GO!', 8.7, -3, 1.0, { width: 3, color: '#052a10', z: 1 });
    this.refresh();
    this.hud.hint('Pick a marble to back (click it), then press GO or Space · first home wins 100 points, second 40, third 15 · five races');
  }

  refresh() { this.setText(this.info, this.state === 'bet' ? `Race ${this.race + 1} of ${RACES}: click the marble you back, then GO` : `Race ${this.race + 1} of ${RACES}: you back ${['red', 'yellow', 'green', 'blue', 'pink', 'white'][this.bet]}`); }

  reset() {
    this.marbles.forEach((m, i) => { m.position.set(-7.5 + i * 3, FT - 0.8, 0.3); m.scale.setScalar(1); m.userData.vx = rand(-1.2, 1.2); m.userData.vy = 0; m.userData.done = false; m.userData.rest = rand(0.5, 0.72); m.userData.still = 0; m.visible = true; });
    this.order = []; this.state = 'bet'; this.bet = -1; this.refresh();
  }

  update(dt) {
    if (this.state === 'bet') {
      if (this.clickedNow()) { const h = this.pickAt(this.marbles); if (h) { this.bet = h.object.userData.i; this.marbles.forEach((m) => m.scale.setScalar(m.userData.i === this.bet ? 1.4 : 1)); this.audio.blip(4); } else if (this.pickAt([this.go])) this.startRace(); }
      if (this.input.hit('Space')) this.startRace();
    } else if (this.state === 'run') {
      const steps = 2; const h = dt / steps;
      for (let s = 0; s < steps; s++) for (const m of this.marbles) {
        const u = m.userData; if (u.done) continue;
        u.vy -= G * h; m.position.x += u.vx * h; m.position.y += u.vy * h;
        if (m.position.x < -FW + R) { m.position.x = -FW + R; u.vx = Math.abs(u.vx) * 0.6; }
        if (m.position.x > FW - R) { m.position.x = FW - R; u.vx = -Math.abs(u.vx) * 0.6; }
        for (const [qx, qy] of this.pegs) { const b = bounce(m.position.x, m.position.y, u.vx, u.vy, qx, qy, u.rest); if (b) { m.position.x += b.nx * b.push; m.position.y += b.ny * b.push; u.vx = b.vx; u.vy = b.vy; } }
        if (Math.hypot(u.vx, u.vy) < 0.3) { u.still += h; if (u.still > 0.6) { u.vx += rand(-2, 2); u.vy += 1; u.still = 0; } } else u.still = 0;
        if (m.position.y <= FINISH) { u.done = true; this.order.push(u.i); this.audio.blip(Math.min(12, 3 + this.order.length)); }
      }
      if (this.order.length === this.marbles.length) {
        const place = this.order.indexOf(this.bet); const pts = PAYOUT[place]; this.score += pts;
        this.hud.toast(`Your marble came ${['1st', '2nd', '3rd', '4th', '5th', '6th'][place]}: +${pts}`, 1400); this.audio[pts ? 'good' : 'bad']();
        this.state = 'show'; this.holdT = 1.8;
      }
    } else {
      this.holdT -= dt;
      if (this.holdT <= 0) { this.race++; if (this.race >= RACES) { this.audio.win(); this.end(this.score, `You scored ${this.score} backing marbles.`); return; } this.reset(); }
    }
    this.fx(dt);
    this.stat('Score', this.score);
    this.stat('Race', `${Math.min(this.race + 1, RACES)}/${RACES}`);
  }

  startRace() { if (this.bet < 0) { this.audio.bad(); return; } this.state = 'run'; this.refresh(); this.audio.blip(10); }
}
