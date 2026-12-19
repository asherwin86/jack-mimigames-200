import { Flat, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

/** The fraction of a disc (centre cx, cy, radius r) on the left of the line through p1 and p2 (looking from p1 to p2). */
export function shareOf(cx, cy, r, p1, p2) {
  const dx = p2[0] - p1[0]; const dy = p2[1] - p1[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return null;
  const sd = (dx * (cy - p1[1]) - dy * (cx - p1[0])) / len;   // positive when the centre is on the left
  const d = Math.min(Math.abs(sd), r);
  const small = (r * r * Math.acos(d / r) - d * Math.sqrt(Math.max(0, r * r - d * d))) / (Math.PI * r * r);
  return sd >= 0 ? 1 - small : small;
}
/** How good a cut is: 100 for exactly half each. */
export const cutScore = (share) => Math.max(0, Math.round(100 - Math.abs(share - 0.5) * 600));

const CX = 0; const CY = 0.8;
const ROUNDS = 5;

export default class PizzaSlicer extends Flat {
  start() {
    this.frame({ top: '#3a1a14', bottom: '#0f0504' });
    this.pizza = []; this.cut = null; this.drag = null; this.wasDown = false; this.round = 0; this.hold = 0;
    this.info = this.text('', 0, 7.7, 0.9, { width: 14, color: '#ffc861' });
    this.shares = this.text('', 0, -7.3, 1.0, { width: 14, color: '#ffffff' });
    this.line = this.rect(0, 0, 1, 0.12, 0x2a1a0a, { z: 1.2, d: 0.1 }); this.line.visible = false;
    this.deal();
    this.hud.hint('Cut the pizza into two equal halves: press the mouse on one side, drag across to the other side and let go · the line goes right across the pizza · 5 pizzas');
  }

  deal() {
    for (const p of this.pizza) this.remove(p);
    this.pizza = [];
    this.r = rand(3.2, 4.6);
    this.pizza.push(this.disc(CX, CY, this.r, 0xd9a05a, { z: -0.2, shine: 0.3 }));
    this.pizza.push(this.disc(CX, CY, this.r * 0.88, 0xe0553a, { z: -0.1, shine: 0.3 }));
    for (let i = 0; i < 9; i++) { const a = rand(0, Math.PI * 2); const d = rand(0.3, this.r * 0.75); this.pizza.push(this.disc(CX + Math.cos(a) * d, CY + Math.sin(a) * d, 0.34, 0x8a1a1a, { z: 0.1 })); }
    this.line.visible = false; this.cut = null;
    this.setText(this.info, `Pizza ${this.round + 1} of ${ROUNDS}`); this.setText(this.shares, '');
  }

  setLine(a, b) {
    const dx = b[0] - a[0]; const dy = b[1] - a[1]; const len = Math.max(0.01, Math.hypot(dx, dy));
    this.line.scale.x = len; this.line.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1.2); this.line.rotation.z = Math.atan2(dy, dx); this.line.visible = true;
  }

  update(dt) {
    const m = this.mouse(); const down = this.input.down;
    if (this.hold > 0) {
      this.hold -= dt;
      if (this.hold <= 0) { this.round++; if (this.round >= ROUNDS) { this.audio.win(); this.end(this.score, `You cut ${ROUNDS} pizzas for ${this.score} points.`); return; } this.deal(); }
    } else {
      if (down && !this.wasDown) this.drag = [m.x, m.y];
      if (down && this.drag) this.setLine(this.drag, [m.x, m.y]);
      if (!down && this.wasDown && this.drag) {
        const a = this.drag; const b = [m.x, m.y]; this.drag = null;
        const share = shareOf(CX, CY, this.r, a, b);
        if (share === null) { this.line.visible = false; }
        else {
          // stretch the line right across the picture so the cut looks like a cut
          const dx = b[0] - a[0]; const dy = b[1] - a[1]; const l = Math.hypot(dx, dy);
          this.setLine([a[0] - (dx / l) * 30, a[1] - (dy / l) * 30], [b[0] + (dx / l) * 30, b[1] + (dy / l) * 30]);
          const s = cutScore(share); this.score += s; this.audio[s >= 70 ? 'good' : 'bad']();
          this.setText(this.shares, `${Math.round(share * 100)}% / ${Math.round((1 - share) * 100)}%  →  ${s} points`, s >= 70 ? '#7bffb0' : '#ff5f6d');
          this.hold = 1.6;
        }
      }
    }
    this.wasDown = down;
    this.fx(dt);
    this.stat('Score', this.score);
    this.stat('Pizza', `${Math.min(this.round + 1, ROUNDS)}/${ROUNDS}`);
  }
}
