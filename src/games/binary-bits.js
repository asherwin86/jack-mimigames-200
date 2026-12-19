import { Flat, PALETTE } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

const TIME = 75;
/** The number made by a row of bits (left is the biggest). */
export const valueOf = (bits) => bits.reduce((s, b) => s * 2 + (b ? 1 : 0), 0);
/** How many bits to show at a given number of solved targets. */
export const bitsFor = (solved) => (solved < 4 ? 4 : solved < 9 ? 6 : 8);

export default class BinaryBits extends Flat {
  start() {
    this.frame({ top: '#0a2a1a', bottom: '#020a05' });
    this.big = this.text('', 0, 4.5, 4.2, { width: 12, color: '#7bffb0' });
    this.sum = this.text('', 0, -3.8, 1.2, { width: 8, color: '#9fb1d8' });
    this.timeLeft = TIME; this.solved = 0;
    this.switches = []; this.labels = [];
    this.deal();
    this.hud.hint('Turn the number into binary: click the switches (or press 1–8 from the left) so they add up to the number · each switch is worth double the one to its right · 75 seconds');
  }

  deal() {
    for (const s of this.switches) this.remove(s); for (const l of this.labels) this.remove(l);
    this.switches = []; this.labels = [];
    const n = bitsFor(this.solved);
    this.bits = Array(n).fill(false);
    this.target = randInt(1, 2 ** n - 1);
    const gap = Math.min(2.6, 20 / n);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * gap;
      const s = this.rect(x, 0, gap - 0.3, 3.2, 0x2a3350, { d: 0.6 }); s.userData = { i };
      this.switches.push(s);
      this.labels.push(this.text(String(2 ** (n - 1 - i)), x, -1.9, 0.8, { width: gap - 0.3, color: '#9fb1d8' }));
    }
    this.setText(this.big, String(this.target)); this.paint();
  }

  paint() {
    this.switches.forEach((s, i) => { const col = this.bits[i] ? PALETTE.lime : 0x2a3350; s.material.color.set(col); s.material.emissive.set(col); s.position.y = this.bits[i] ? 0.5 : -0.3; });
    this.setText(this.sum, `${valueOf(this.bits)}`, valueOf(this.bits) > this.target ? '#ff5f6d' : '#9fb1d8');
  }

  flip(i) {
    this.bits[i] = !this.bits[i]; this.audio.blip(this.bits[i] ? 5 : 2); this.paint();
    if (valueOf(this.bits) === this.target) { this.solved++; this.score += 20 + this.bits.length * 2; this.audio.win(); this.timeLeft += 3; this.deal(); }
  }

  update(dt) {
    this.timeLeft -= dt;
    for (let i = 0; i < this.bits.length; i++) if (this.input.hit(`Digit${i + 1}`)) { this.flip(i); return; }
    if (this.clickedNow()) { const h = this.pickAt(this.switches); if (h) this.flip(h.object.userData.i); }
    this.fx(dt);
    this.stat('Solved', this.solved);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 10);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `You converted ${this.solved} numbers to binary.`); }
  }
}
