import { Flat, PALETTE, clamp } from '../engine/Flat.js';
import { randInt, shuffle } from '../engine/utils.js';

const PRIZES = [0, 10, 20, 50, 100, -30, 10, 20, 0, 200, 10, -30];
const TRIES = 7;

export default class LuckyMarker extends Flat {
  start() {
    this.frame({ top: '#3a2a10', bottom: '#0d0903' });
    this.n = PRIZES.length;
    this.w = 20 / this.n;
    this.prizes = shuffle([...PRIZES]);
    this.cells = this.prizes.map((p, i) => {
      const m = this.rect(-10 + this.w * (i + 0.5), 0, this.w - 0.15, 3.4, p < 0 ? PALETTE.red : p >= 100 ? PALETTE.amber : p === 0 ? 0x3a4a6a : PALETTE.cyan, { d: 0.5, shine: 0.3 });
      this.text(p === 0 ? '0' : String(p), m.position.x, 0, 1, { width: this.w - 0.3, color: '#0a0f1c' });
      return m;
    });
    this.marker = this.rect(0, 0, 0.5, 5.4, PALETTE.white, { z: 0.6, shine: 1 });
    this.pos = 0;
    this.dir = 1;
    this.try = 0;
    this.msg = this.text('Click to stop the marker', 0, 5.2, 1.1, { width: 16, color: '#ffc861' });
    this.freeze = 0;
    this.hud.hint('Click to stop the marker on a prize · it moves faster each time · negative squares take points away · seven tries');
  }

  update(dt) {
    if (this.freeze > 0) {
      this.freeze -= dt;
      if (this.freeze <= 0) { if (this.try >= TRIES) { this.audio.win(); this.end(Math.max(0, this.score), `You finished on ${this.score}.`); return; } this.setText(this.msg, 'Click to stop the marker', '#ffc861'); }
    } else {
      const speed = 11 + this.try * 3.2;
      this.pos += this.dir * speed * dt;
      if (this.pos > 10) { this.pos = 10; this.dir = -1; }
      if (this.pos < -10) { this.pos = -10; this.dir = 1; }
      this.marker.position.x = this.pos;
      if (this.clickedNow() || this.input.hit('Space')) {
        const i = clamp(Math.floor((this.pos + 10) / this.w), 0, this.n - 1);
        const p = this.prizes[i];
        this.score += p; this.try++;
        this.audio[p < 0 ? 'bad' : p > 0 ? 'good' : 'thud']();
        this.pop(this.pos, 0, p < 0 ? PALETTE.red : PALETTE.amber, 14);
        this.setText(this.msg, p < 0 ? `Ouch: ${p}` : p ? `Nice: +${p}` : 'Nothing', p < 0 ? '#ff5f6d' : '#7bffb0');
        this.freeze = 1;
        // The prizes are reshuffled between tries, so you cannot memorise the board.
        this.prizes = shuffle([...PRIZES]);
        this.cells.forEach((c, k) => { /* colours follow the prizes */ c.material.color.set(this.prizes[k] < 0 ? PALETTE.red : this.prizes[k] >= 100 ? PALETTE.amber : this.prizes[k] === 0 ? 0x3a4a6a : PALETTE.cyan); c.material.emissive.set(c.material.color); });
      }
    }
    this.fx(dt);
    this.stat('Try', `${Math.min(this.try + 1, TRIES)}/${TRIES}`);
    this.stat('Score', this.score);
  }
}
