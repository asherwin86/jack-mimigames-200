import { Flat, FW, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

export const PIVOT = [0, 7.6];
export const LEN = 5.6;
const G_PEND = 14; const G_FLY = 14;
const GROUND = -6.2;
const AMP = 1.15;
const THROWS = 6;

/** Where a ball released at (x, y) with velocity (vx, vy) reaches the ground height. */
export function landing(x, y, vx, vy, ground = GROUND, g = G_FLY) {
  const t = (vy + Math.sqrt(vy * vy + 2 * g * (y - ground))) / g;
  return x + vx * t;
}
/** Position and velocity of the ball at swing angle th with the swing moving at angular speed w. */
export function swingState(th, w) {
  return { x: PIVOT[0] + LEN * Math.sin(th), y: PIVOT[1] - LEN * Math.cos(th), vx: LEN * w * Math.cos(th), vy: LEN * w * Math.sin(th) };
}
/** Swing speed at angle th for a swing of amplitude amp, moving right (+) or left (-). */
export const omegaAt = (th, amp, dir) => dir * Math.sqrt(Math.max(0, (2 * G_PEND / LEN) * (Math.cos(th) - Math.cos(amp))));
/** Three platforms, wide / medium / narrow, spread along the ground without overlapping. */
export function makeLayout(rng = Math.random) {
  const specs = [{ w: 5, pts: 10 }, { w: 3.2, pts: 25 }, { w: 1.7, pts: 60 }];
  for (let tries = 0; tries < 200; tries++) {
    const ps = specs.map((s) => ({ ...s, x: (rng() * 2 - 1) * (FW - 3) }));
    if (ps.every((a, i) => ps.every((b, j) => i === j || Math.abs(a.x - b.x) > (a.w + b.w) / 2 + 0.8))) return ps;
  }
  return specs.map((s, i) => ({ ...s, x: -7 + i * 7 }));
}

export default class PendulumSwing extends Flat {
  start() {
    this.frame({ top: '#2a1a3a', bottom: '#08050f' });
    this.rect(0, GROUND - 0.5, FW * 2, 1, 0x3a3a50, { z: -0.2, d: 0.6 });
    this.disc(PIVOT[0], PIVOT[1], 0.3, 0xc9d3f2, { z: 0.1 });
    this.rope = this.rect(0, 0, 0.12, LEN, 0xc9d3f2, { z: 0.1, d: 0.1, shine: 0.3 });
    this.ball = this.disc(0, 0, 0.6, PALETTE.pink, { z: 0.4 });
    this.plats = [];
    this.th = -AMP; this.w = 0; this.dir = 1; this.amp = AMP; this.fly = null;
    this.throws = 0; this.last = this.text('', 0, 8.2, 0.9, { width: 14, color: '#ffc861' });
    this.layout();
    this.hud.hint('Click (or press Space) to let go of the ball while it swings · land it on a platform · narrow ones score more · 6 throws');
  }

  layout() {
    for (const p of this.plats) { this.remove(p.mesh); this.remove(p.label); }
    this.plats = makeLayout().map((p) => ({ ...p, mesh: this.rect(p.x, GROUND + 0.15, p.w, 0.3, PALETTE.lime, { z: 0, d: 0.5 }), label: this.text(String(p.pts), p.x, GROUND - 0.6, 0.7, { width: 1.5, color: '#7bffb0' }) }));
  }

  update(dt) {
    if (!this.fly) {
      // a swing that keeps its energy, in small steps
      const steps = 6;
      for (let s = 0; s < steps; s++) { this.w += (-(G_PEND / LEN) * Math.sin(this.th)) * (dt / steps); this.th += this.w * (dt / steps); }
      const st = swingState(this.th, this.w);
      this.ball.position.set(st.x, st.y, 0.4);
      const mx = (st.x + PIVOT[0]) / 2; const my = (st.y + PIVOT[1]) / 2;
      this.rope.position.set(mx, my, 0.1); this.rope.rotation.z = -this.th;
      if (this.clickedNow() || this.input.hit('Space')) { this.fly = { x: st.x, y: st.y, vx: st.vx, vy: st.vy }; this.audio.blip(6); this.throws++; this.rope.visible = false; }
    } else {
      const f = this.fly;
      f.vy -= G_FLY * dt; f.x += f.vx * dt; f.y += f.vy * dt;
      this.ball.position.set(f.x, f.y, 0.4);
      if (f.y <= GROUND + 0.6 && f.vy < 0 || Math.abs(f.x) > FW + 4) {
        const hit = this.plats.find((p) => Math.abs(f.x - p.x) <= p.w / 2 + 0.2);
        if (hit && Math.abs(f.x) <= FW + 1) { this.score += hit.pts; this.audio.good(); this.pop(f.x, GROUND + 0.5, PALETTE.lime, 12); this.setText(this.last, `+${hit.pts}`, '#7bffb0'); }
        else { this.audio.bad(); this.setText(this.last, 'Missed', '#ff5f6d'); }
        this.fly = null; this.rope.visible = true; this.th = -AMP; this.w = 0;
        if (this.throws >= THROWS) { this.audio.win(); this.end(this.score, `You scored ${this.score} in ${THROWS} throws.`); return; }
        this.layout();
      }
    }
    this.fx(dt);
    this.stat('Score', this.score);
    this.stat('Throws', `${this.throws}/${THROWS}`);
  }
}
