import { Flat, PALETTE } from '../engine/Flat.js';

export const starPoints = () => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 === 0 ? 6.4 : 2.8; return [Math.cos(a) * r, Math.sin(a) * r + 0.5]; });
export const housePoints = () => [[-6, -5], [-6, 1], [-8, 1], [0, 6.5], [8, 1], [6, 1], [6, -5], [2, -5], [2, -1], [-2, -1], [-2, -5]];
export const heartPoints = () => [0, 2, 3, 4, 5, 6, 8, 10, 11, 12, 13, 14].map((k) => { const t = (Math.PI * 2 * k) / 16; return [16 * Math.sin(t) ** 3 * 0.46, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.46 + 0.3]; });
export const PICTURES = [starPoints, housePoints, heartPoints];

export default class DotToDot extends Flat {
  start() {
    this.frame({ top: '#1a2a3a', bottom: '#05080f' });
    this.level = 0; this.parts = []; this.lines = [];
    this.msg = this.text('', 0, 7.9, 0.8, { width: 12, color: '#ffc861' });
    this.begin();
    this.hud.hint('Join the dots in order: click 1, then 2, then 3 and so on, and the picture appears · a wrong dot costs two seconds · 3 pictures');
  }

  begin() {
    for (const p of this.parts) this.remove(p);
    this.parts = []; this.lines = []; this.dots = []; this.labels = [];
    this.pts = PICTURES[this.level](); this.next = 0; this.t = 0;
    this.pts.forEach(([x, y], i) => {
      const d = this.disc(x, y, 0.42, i === 0 ? PALETTE.amber : PALETTE.cyan, { z: 0.2 }); d.userData = { i };
      this.dots.push(d); this.parts.push(d);
      const l = this.text(i + 1, x, y + 0.9, 0.7, { width: 1.0, color: '#ffffff' }); this.labels.push(l); this.parts.push(l);
    });
    this.setText(this.msg, `Picture ${this.level + 1} of ${PICTURES.length}`);
  }

  link(a, b) {
    const dx = b[0] - a[0]; const dy = b[1] - a[1];
    const m = this.rect((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(dx, dy), 0.14, PALETTE.lime, { z: 0.1, d: 0.2 });
    m.rotation.z = Math.atan2(dy, dx); this.lines.push(m); this.parts.push(m);
  }

  update(dt) {
    this.t += dt;
    if (this.clickedNow()) {
      const h = this.pickAt(this.dots);
      if (h) {
        const i = h.object.userData.i;
        if (i === this.next) {
          this.audio.blip(Math.min(12, this.next));
          if (i > 0) this.link(this.pts[i - 1], this.pts[i]);
          this.dots[i].material.color.set(PALETTE.lime); this.dots[i].material.emissive.set(PALETTE.lime);
          this.next++;
          if (this.next < this.pts.length) { this.dots[this.next].material.color.set(PALETTE.amber); this.dots[this.next].material.emissive.set(PALETTE.amber); }
          else {
            this.link(this.pts[this.pts.length - 1], this.pts[0]);
            this.score += Math.max(20, 100 - Math.round(this.t * 2)); this.audio.win(); this.hud.toast('There it is!', 900);
            this.level++;
            if (this.level >= PICTURES.length) { this.end(this.score, 'You joined every picture.'); return; }
            this.begin();
          }
        } else { this.t += 2; this.audio.bad(); }
      }
    }
    this.fx(dt);
    this.stat('Picture', `${Math.min(this.level + 1, PICTURES.length)}/${PICTURES.length}`);
    this.stat('Time', Math.floor(this.t));
    this.stat('Score', this.score);
  }
}
