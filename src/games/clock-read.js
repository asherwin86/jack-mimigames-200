import { Flat, PALETTE } from '../engine/Flat.js';
import { randInt, shuffle } from '../engine/utils.js';

const CX = -4.5; const CY = 0.8; const R = 5.4;
const TIME = 60;

/** The hand angles in radians, clockwise from 12. */
export const handAngles = (h, m) => ({ hour: (((h % 12) + m / 60) / 12) * Math.PI * 2, minute: (m / 60) * Math.PI * 2 });
export const timeText = (h, m) => `${h === 0 ? 12 : h}:${String(m).padStart(2, '0')}`;
/** Four different times as text, one of which is the real one; the wrong ones look similar (swapped hands, off by an hour or by minutes). */
export function makeChoices(h, m) {
  const right = timeText(h, m);
  const pool = new Set();
  const hh = (v) => ((v % 12) + 12) % 12;
  const mm = (v) => ((v % 60) + 60) % 60;
  const near = [[h + 1, m], [h - 1, m], [h, m + 5], [h, m - 5], [h, m + 10], [m / 5, h * 5 % 60], [h + 1, m + 5], [h - 1, m - 5], [h + 2, m], [h, m + 15]];
  for (const [a, b] of near) { const t = timeText(hh(Math.round(a)), mm(Math.round(b / 5) * 5)); if (t !== right) pool.add(t); }
  const wrong = shuffle([...pool]).slice(0, 3);
  let k = 0;
  while (wrong.length < 3) { const t = timeText(hh(h + 3 + k), mm(m + 20)); k++; if (t !== right && !wrong.includes(t)) wrong.push(t); }
  return shuffle([right, ...wrong]);
}

export default class ClockRead extends Flat {
  start() {
    this.frame({ top: '#1a2a4a', bottom: '#05080f' });
    this.disc(CX, CY, R, 0xe8ecf8, { z: -0.3, shine: 0.15 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; this.disc(CX + Math.sin(a) * (R - 0.55), CY + Math.cos(a) * (R - 0.55), i % 3 === 0 ? 0.2 : 0.1, 0x2a3350, { z: -0.1 }); }
    this.hourHand = this.rect(0, 0, 0.3, 3, 0x1a2036, { z: 0.2, d: 0.2, shine: 0.2 });
    this.minHand = this.rect(0, 0, 0.18, 4.6, 0xd33c3c, { z: 0.3, d: 0.2, shine: 0.3 });
    this.disc(CX, CY, 0.3, 0x1a2036, { z: 0.5 });
    this.btns = []; this.labels = [];
    for (let i = 0; i < 4; i++) {
      const b = this.rect(6.8, 5 - i * 3.1, 6, 2.1, PALETTE.cyan, { d: 0.5 });
      b.userData = { i };
      this.btns.push(b);
      this.labels.push(this.text('', 6.8, 5 - i * 3.1, 1.2, { width: 4, color: '#0a0f1c', z: 1 }));
    }
    this.timeLeft = TIME; this.streak = 0; this.right = 0;
    this.deal();
    this.hud.hint('Read the clock and pick the matching time (click it, or press 1–4) · wrong answers cost four seconds · 60 seconds');
  }

  deal() {
    this.h = randInt(0, 11); this.m = this.right < 4 ? 0 : this.right < 10 ? randInt(0, 3) * 15 : randInt(0, 11) * 5;
    const a = handAngles(this.h, this.m);
    const set = (hand, len, ang) => { hand.position.set(CX + Math.sin(ang) * len / 2, CY + Math.cos(ang) * len / 2, hand.position.z); hand.rotation.z = -ang; };
    set(this.hourHand, 3, a.hour); set(this.minHand, 4.6, a.minute);
    this.choices = makeChoices(this.h, this.m);
    this.choices.forEach((c, i) => this.setText(this.labels[i], c, '#0a0f1c'));
  }

  pick(i) {
    if (this.choices[i] === timeText(this.h, this.m)) { this.right++; this.streak++; this.score += 10 + Math.min(15, this.streak * 2); this.audio.good(); this.deal(); }
    else { this.streak = 0; this.timeLeft -= 4; this.audio.bad(); }
  }

  update(dt) {
    this.timeLeft -= dt;
    for (let i = 0; i < 4; i++) if (this.input.hit(`Digit${i + 1}`)) this.pick(i);
    if (this.clickedNow()) { const h = this.pickAt(this.btns); if (h) this.pick(h.object.userData.i); }
    this.fx(dt);
    this.stat('Right', this.right);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 10);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `You read ${this.right} clocks correctly.`); }
  }
}
