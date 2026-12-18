import { Flat, PALETTE, clamp } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

/** How far apart two [r,g,b] (0..1) colours are, 0 (same) to 1 (opposite corners). */
export const colourDistance = (a, b) => Math.sqrt(((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) / 3);
/** Points for a match. */
export const pointsFor = (a, b) => Math.max(0, Math.round(100 - colourDistance(a, b) * 260));

const ROUNDS = 10;

export default class ColourMixer extends Flat {
  start() {
    this.frame({ top: '#1f1f1f', bottom: '#050505' });
    this.target = this.rect(-5.5, 3.6, 8.5, 6.5, 0xffffff);
    this.mix = this.rect(5.5, 3.6, 8.5, 6.5, 0xffffff);
    this.text('TARGET', -5.5, 7.5, 0.9, { width: 6, color: '#9fb1d8' });
    this.text('YOURS', 5.5, 7.5, 0.9, { width: 6, color: '#9fb1d8' });
    this.bars = [0xff5f6d, 0x7bffb0, 0x5b8cff].map((col, i) => {
      const y = -1.6 - i * 2;
      const track = this.rect(-1.5, y, 14, 0.7, 0x2a3350, { d: 0.3, shine: 0.1 });
      const knob = this.rect(-8.5, y, 0.7, 1.4, col, { z: 0.3 });
      track.userData = { i, y };
      return { track, knob };
    });
    this.val = [0.5, 0.5, 0.5];
    this.button = this.rect(8.5, -4.2, 4.6, 1.8, PALETTE.lime, { d: 0.5 });
    this.text('MATCH', 8.5, -4.2, 1, { width: 3.6, color: '#06220f', z: 1 });
    this.round = 1;
    this.shown = this.text('', -1.5, -7, 0.9, { width: 16, color: '#ffc861' });
    this.newTarget();
    this.hud.hint('Drag the red, green and blue bars to match the target colour · click MATCH (or press Enter) · 10 rounds');
  }

  newTarget() {
    this.goal = [rand(0.05, 0.95), rand(0.05, 0.95), rand(0.05, 0.95)];
    this.target.material.color.setRGB(...this.goal); this.target.material.emissive.setRGB(...this.goal);
    this.val = [0.5, 0.5, 0.5];
    this.paint();
  }

  paint() {
    this.mix.material.color.setRGB(...this.val); this.mix.material.emissive.setRGB(...this.val);
    this.bars.forEach((b, i) => { b.knob.position.x = -8.5 + this.val[i] * 14; });
  }

  submit() {
    const pts = pointsFor(this.goal, this.val);
    this.score += pts;
    this.audio.blip(pts > 80 ? 12 : 4);
    this.setText(this.shown, `Round ${this.round}: ${pts} points`, pts > 80 ? '#7bffb0' : '#ffc861');
    if (this.round >= ROUNDS) { this.audio.win(); this.end(this.score, `You scored ${this.score} out of 1000.`); return; }
    this.round++;
    this.newTarget();
  }

  update(dt) {
    const m = this.mouse();
    if (this.input.down) {
      for (const b of this.bars) {
        if (Math.abs(m.y - b.track.userData.y) < 1) this.val[b.track.userData.i] = clamp((m.x + 8.5) / 14, 0, 1);
      }
      this.paint();
    }
    const fire = this.input.hit('Enter') || (this.clickedNow() && Math.abs(m.x - 8.5) < 2.4 && Math.abs(m.y + 4.2) < 1);
    if (fire) this.submit();
    this.fx(dt);
    this.stat('Round', `${Math.min(this.round, ROUNDS)}/${ROUNDS}`);
    this.stat('Score', this.score);
  }
}
