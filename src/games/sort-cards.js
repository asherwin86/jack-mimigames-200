import { Flat, PALETTE } from '../engine/Flat.js';
import { shuffle } from '../engine/utils.js';

/** The fewest adjacent swaps that sort a list: its number of inversions. */
export function inversions(list) {
  let n = 0;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (list[i] > list[j]) n++;
  return n;
}

const TIME = 120;

export default class SortCards extends Flat {
  start() {
    this.frame({ top: '#1a2a3a', bottom: '#050a0f' });
    this.cards = [];
    this.timeLeft = TIME;
    this.solved = 0;
    this.msg = this.text('', 0, 6.5, 1, { width: 18, color: '#ffc861' });
    this.deal();
    this.hud.hint('Click two neighbouring cards to swap them · sort from smallest to largest in as few swaps as you can');
  }

  deal() {
    for (const c of this.cards) this.remove(c);
    this.cards = [];
    do { this.nums = shuffle([1, 2, 3, 4, 5, 6, 7]); } while (inversions(this.nums) < 4);
    this.par = inversions(this.nums);
    this.swaps = 0;
    this.sel = -1;
    this.nums.forEach((n, i) => {
      const m = this.rect(-9 + i * 3, 0, 2.6, 3.6, PALETTE.cyan, { d: 0.6 });
      m.userData = { i, label: this.text(String(n), -9 + i * 3, 0, 2, { width: 2, color: '#0a0f1c' }) };
      this.cards.push(m);
    });
    this.paint();
  }

  paint() {
    this.cards.forEach((m, i) => {
      this.setText(m.userData.label, this.nums[i], '#0a0f1c');
      m.material.color.set(i === this.sel ? PALETTE.amber : this.nums[i] === i + 1 ? PALETTE.lime : PALETTE.cyan);
      m.material.emissive.set(m.material.color);
    });
    this.setText(this.msg, `Swaps ${this.swaps}  ·  par ${this.par}`);
  }

  update(dt) {
    this.timeLeft -= dt;
    if (this.clickedNow()) {
      const hit = this.pickAt(this.cards);
      if (hit) {
        const i = hit.object.userData.i;
        if (this.sel < 0) this.sel = i;
        else if (Math.abs(this.sel - i) === 1) {
          [this.nums[this.sel], this.nums[i]] = [this.nums[i], this.nums[this.sel]];
          this.swaps++; this.sel = -1; this.audio.blip(4);
          if (this.nums.every((n, k) => n === k + 1)) {
            const over = Math.max(0, this.swaps - this.par);
            this.solved++; this.score += Math.max(10, 60 - over * 10); this.audio.win(); this.hud.toast(over ? `${over} over par` : 'Par!', 800);
            this.deal();
            return;
          }
        } else this.sel = i === this.sel ? -1 : i;
        this.paint();
      }
    }
    this.fx(dt);
    this.stat('Solved', this.solved);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 15);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `You sorted ${this.solved} rows.`); }
  }
}
