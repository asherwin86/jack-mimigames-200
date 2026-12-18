import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';

const HW = 0.7;     // half the width of the track
export const PATHS = [
  [[-8.5, 5], [-2, 5], [-2, -1], [3, -1], [3, 5], [8.5, 5]],
  [[-8.5, -5], [-5, -5], [-5, 5], [-1, 5], [-1, -3], [3, -3], [3, 3], [8.5, 3]],
  [[-8.5, 6], [8, 6], [8, 2], [-8, 2], [-8, -2], [8, -2], [8, -6], [-8.5, -6]],
];

/** Distance from point (px, py) to the segment a-b. */
export function distToSegment(px, py, a, b) {
  const dx = b[0] - a[0]; const dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (a[0] + dx * t), py - (a[1] + dy * t));
}
/** Is the point on the track (within HW of its centre line)? */
export const onTrack = (path, x, y, hw = HW) => path.slice(1).some((p, i) => distToSegment(x, y, path[i], p) <= hw);

export default class SteadyHand extends Flat {
  start() {
    this.frame({ top: '#1a1a1a', bottom: '#050505' });
    this.level = 0;
    this.total = 0;
    this.pieces = [];
    this.touches = 0;
    this.msg = this.text('', 0, FT - 0.2, 0.9, { width: 16, color: '#ffc861' });
    this.build();
    this.hud.hint('Click inside the green circle to start, then follow the track to the red one without touching the edge · every touch adds 1.5 seconds');
  }

  build() {
    for (const p of this.pieces) this.remove(p);
    this.pieces = [];
    const path = PATHS[this.level];
    this.path = path;
    path.slice(1).forEach((p, i) => {
      const a = path[i];
      const len = Math.hypot(p[0] - a[0], p[1] - a[1]);
      const r = this.rect((a[0] + p[0]) / 2, (a[1] + p[1]) / 2, len + HW * 2, HW * 2, 0x2a3a5c, { z: -0.3, d: 0.2, shine: 0.15 });
      r.rotation.z = Math.atan2(p[1] - a[1], p[0] - a[0]);
      this.pieces.push(r);
    });
    this.startDot = this.disc(path[0][0], path[0][1], 0.55, PALETTE.lime);
    this.endDot = this.disc(path[path.length - 1][0], path[path.length - 1][1], 0.55, PALETTE.red);
    this.pieces.push(this.startDot, this.endDot);
    this.running = false;
    this.t = 0;
    this.setText(this.msg, `Track ${this.level + 1} of ${PATHS.length}: start in the green circle`);
  }

  update(dt) {
    const m = this.mouse();
    const s = this.path[0]; const e = this.path[this.path.length - 1];
    if (!this.running) {
      if (Math.hypot(m.x - s[0], m.y - s[1]) < 0.7 && this.clickedNow()) { this.running = true; this.t = 0; this.touches = 0; this.inside = true; this.setText(this.msg, 'Go!'); }
    } else {
      this.t += dt;
      const on = onTrack(this.path, m.x, m.y);
      if (!on && this.inside) { this.touches++; this.audio.bad(); this.hud.toast('Touch! +1.5 s', 500); }
      this.inside = on;
      this.startDot.material.color.set(on ? PALETTE.lime : PALETTE.red);
      if (Math.hypot(m.x - e[0], m.y - e[1]) < 0.7) {
        const time = this.t + this.touches * 1.5;
        this.total += time; this.audio.win(); this.level++;
        if (this.level >= PATHS.length) { const r = Math.round(this.total * 10) / 10; this.end(r, `All three tracks in ${r} seconds.`); return; }
        this.build();
      }
    }
    this.fx(dt);
    this.stat('Track', `${Math.min(this.level + 1, PATHS.length)}/${PATHS.length}`);
    this.stat('Time', (this.running ? this.t + this.touches * 1.5 : 0).toFixed(1));
    this.stat('Touches', this.touches);
  }
}
