import { Flat, PALETTE } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

const OPS = ['+', '−', '×', '÷'];
const TIME = 150;

/** Does `op` give a value for a and b? Returns the number, or null for dividing by zero. */
export function combine(a, b, op) {
  if (op === '+') return a + b;
  if (op === '−') return a - b;
  if (op === '×') return a * b;
  return Math.abs(b) < 1e-9 ? null : a / b;
}
/** Can these numbers make 24 using + − × ÷ and each number once? */
export function solves24(nums, target = 24) {
  if (nums.length === 1) return Math.abs(nums[0] - target) < 1e-6;
  for (let i = 0; i < nums.length; i++) for (let j = 0; j < nums.length; j++) {
    if (i === j) continue;
    const rest = nums.filter((_, k) => k !== i && k !== j);
    for (const op of OPS) { const v = combine(nums[i], nums[j], op); if (v !== null && solves24([...rest, v], target)) return true; }
  }
  return false;
}
export function makeHand() {
  for (;;) { const h = Array.from({ length: 4 }, () => randInt(1, 9)); if (solves24(h)) return h; }
}
const show = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(2));

export default class TwentyFour extends Flat {
  start() {
    this.frame({ top: '#143a3a', bottom: '#04100f' });
    this.cards = [];
    const xs = [-7.5, -2.5, 2.5, 7.5];
    for (let i = 0; i < 4; i++) { const c = this.rect(xs[i], 2.5, 4, 4, PALETTE.cyan, { d: 0.8 }); c.userData = { i, label: this.text('', xs[i], 2.5, 2.4, { width: 3.6, color: '#0a0f1c', z: 1 }) }; this.cards.push(c); }
    this.ops = OPS.map((o, i) => { const b = this.rect(-7.5 + i * 5, -3, 3.4, 2.2, PALETTE.amber, { d: 0.6 }); b.userData = { op: o }; this.text(o, b.position.x, b.position.y, 1.6, { width: 2.4, color: '#2a1a00', z: 1 }); return b; });
    this.info = this.text('', 0, -6.2, 0.9, { width: 20, color: '#ffc861' });
    this.timeLeft = TIME; this.solved = 0;
    this.deal();
    this.hud.hint('Make exactly 24: click a number, an operator, then another number · U undoes a step · S skips a hand (−10 seconds) · 2½ minutes');
  }

  deal() { this.vals = makeHand(); this.original = [...this.vals]; this.history = []; this.sel = -1; this.op = null; this.paint(); this.setText(this.info, 'Make 24'); }

  paint() {
    this.cards.forEach((c, i) => {
      const v = this.vals[i];
      c.visible = v !== null; c.userData.label.visible = v !== null;
      if (v !== null) { this.setText(c.userData.label, show(v), '#0a0f1c'); const col = i === this.sel ? PALETTE.pink : PALETTE.cyan; c.material.color.set(col); c.material.emissive.set(col); }
    });
    this.ops.forEach((o) => { const col = o.userData.op === this.op ? PALETTE.pink : PALETTE.amber; o.material.color.set(col); o.material.emissive.set(col); });
  }

  update(dt) {
    this.timeLeft -= dt;
    if (this.input.hit('KeyU') && this.history.length) { this.vals = this.history.pop(); this.sel = -1; this.op = null; this.paint(); this.audio.blip(1); }
    if (this.input.hit('KeyS')) { this.timeLeft -= 10; this.deal(); }
    if (this.clickedNow()) {
      const o = this.pickAt(this.ops);
      const c = this.pickAt(this.cards.filter((x) => x.visible));
      if (o && this.sel >= 0) { this.op = o.object.userData.op; this.audio.blip(4); }
      else if (c) {
        const i = c.object.userData.i;
        if (this.sel < 0) { this.sel = i; this.audio.blip(3); }
        else if (i === this.sel) { this.sel = -1; this.op = null; }
        else if (this.op) {
          const v = combine(this.vals[this.sel], this.vals[i], this.op);
          if (v === null) { this.audio.bad(); this.sel = -1; this.op = null; }
          else {
            this.history.push([...this.vals]);
            this.vals[i] = v; this.vals[this.sel] = null; this.sel = -1; this.op = null; this.audio.blip(6);
            const left = this.vals.filter((x) => x !== null);
            if (left.length === 1) {
              if (Math.abs(left[0] - 24) < 1e-6) { this.solved++; this.score += 100 + Math.floor(this.timeLeft / 3); this.audio.win(); this.hud.toast('24!', 700); this.deal(); return; }
              this.vals = this.history.pop(); this.audio.bad(); this.setText(this.info, `That made ${show(left[0])}, not 24. Try again.`, '#ff5f6d');
            }
          }
        } else this.sel = i;
        this.paint();
      }
    }
    this.fx(dt);
    this.stat('Solved', this.solved);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 20);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `You made 24 ${this.solved} time${this.solved === 1 ? '' : 's'}.`); }
  }
}
