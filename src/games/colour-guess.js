import { Flat, PALETTE, clamp } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

/** How close two [r, g, b] colours are: 100 for the same colour. */
export function colourScore(a, b) {
  const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 441.673;
  return Math.max(0, Math.round(100 - d * 300));
}
const TRACK_X0 = 2; const TRACK_W = 8;
const TRACK_Y = [3.6, 1.0, -1.6];
const ROUNDS = 6;
const hex = (c) => (c[0] << 16) | (c[1] << 8) | c[2];

export default class ColourGuess extends Flat {
  start() {
    this.frame({ top: '#1a1a2a', bottom: '#05050a' });
    this.targetBox = this.rect(-6.5, 4, 6.4, 4.4, 0x888888, { z: 0, d: 0.3, shine: 0.8 });
    this.mixBox = this.rect(-6.5, -1.8, 6.4, 4.4, 0x888888, { z: 0, d: 0.3, shine: 0.8 });
    this.text('MATCH THIS', -6.5, 6.7, 0.8, { width: 6, color: '#9fb1d8' });
    this.text('YOURS', -6.5, 0.7, 0.8, { width: 6, color: '#9fb1d8' });
    this.knobs = TRACK_Y.map((y, i) => {
      this.rect(TRACK_X0 + TRACK_W / 2, y, TRACK_W, 0.3, [0xff5f6d, 0x7bffb0, 0x6ee7ff][i], { z: -0.1, d: 0.2, shine: 0.3 });
      return this.disc(TRACK_X0, y, 0.6, PALETTE.white, { z: 0.4 });
    });
    this.nums = TRACK_Y.map((y) => this.text('0', 11.2, y, 0.8, { width: 1.8, color: '#ffffff' }));
    this.go = this.rect(6, -4.8, 6, 1.6, PALETTE.amber, { d: 0.5 });
    this.text('CHECK', 6, -4.8, 1.0, { width: 4.5, color: '#2a1a00', z: 1 });
    this.res = this.text('', 0, -7.3, 1.0, { width: 14, color: '#ffffff' });
    this.round = 0; this.hold = 0; this.active = -1;
    this.deal();
    this.hud.hint('Mix the colour: drag the three sliders (red, green, blue) until your colour matches the one on top · CHECK or Enter · 6 colours');
  }

  deal() {
    this.target = [randInt(0, 255), randInt(0, 255), randInt(0, 255)];
    this.vals = [128, 128, 128];
    this.paint(this.targetBox, this.target); this.refresh(); this.setText(this.res, `Colour ${this.round + 1} of ${ROUNDS}`);
  }

  paint(box, c) { box.material.color.set(hex(c)); box.material.emissive.set(hex(c)); }

  refresh() {
    this.paint(this.mixBox, this.vals);
    this.vals.forEach((v, i) => { this.knobs[i].position.x = TRACK_X0 + (v / 255) * TRACK_W; this.setText(this.nums[i], v); });
  }

  submit() {
    if (this.hold > 0) return;
    const s = colourScore(this.target, this.vals);
    this.score += s; this.audio[s >= 70 ? 'good' : 'bad']();
    this.setText(this.res, `${s} points. It was ${this.target.join(', ')}`, s >= 70 ? '#7bffb0' : '#ff5f6d');
    this.paint(this.mixBox, this.vals); this.hold = 1.8;
  }

  update(dt) {
    if (this.hold > 0) {
      this.hold -= dt;
      if (this.hold <= 0) { this.round++; if (this.round >= ROUNDS) { this.audio.win(); this.end(this.score, `You matched ${ROUNDS} colours for ${this.score} points.`); return; } this.deal(); }
    } else {
      const m = this.mouse();
      if (this.input.down) {
        if (this.active < 0) { const i = TRACK_Y.findIndex((y) => Math.abs(m.y - y) < 0.9); if (i >= 0 && m.x > TRACK_X0 - 1 && m.x < TRACK_X0 + TRACK_W + 1) this.active = i; }
        if (this.active >= 0) { this.vals[this.active] = Math.round(clamp((m.x - TRACK_X0) / TRACK_W, 0, 1) * 255); this.refresh(); }
      } else this.active = -1;
      if (this.input.hit('Enter') || (this.clickedNow() && this.pickAt([this.go]))) this.submit();
    }
    this.fx(dt);
    this.stat('Score', this.score);
    this.stat('Colour', `${Math.min(this.round + 1, ROUNDS)}/${ROUNDS}`);
  }
}
