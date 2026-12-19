import { Flat, PALETTE } from '../engine/Flat.js';

export const TEMPOS = [72, 96, 120];
export const LEAD = 4; export const BEATS = 12;
/** 20 points for a perfectly timed tap, nothing when it is a fifth of a second out. */
export const tapScore = (dev) => Math.max(0, Math.round(20 - Math.abs(dev) * 100));

export default class MetronomeTap extends Flat {
  start() {
    this.frame({ top: '#142a3a', bottom: '#04080f' });
    this.beat = this.disc(0, 3, 2.2, PALETTE.cyan, { z: 0, shine: 0.3 });
    this.dots = Array.from({ length: BEATS - LEAD }, (_, i) => this.disc((i - 3.5) * 2.2, -3, 0.5, 0x2a3350, { z: 0.1, shine: 0.2 }));
    this.say = this.text('', 0, 7, 1.0, { width: 16, color: '#ffc861' });
    this.ms = this.text('', 0, -5.6, 1.0, { width: 10, color: '#ffffff' });
    this.round = 0; this.taps = 0;
    this.begin();
    this.hud.hint('Listen to four beats, then keep the beat going yourself: tap (click or Space) exactly where the next eight beats would be · the closer you are, the more points · 3 tempos');
  }

  begin() {
    this.tempo = TEMPOS[this.round]; this.period = 60 / this.tempo; this.t0 = 0.8;
    this.rt = 0; this.next = 0; this.used = new Set(); this.flash = 0;
    this.dots.forEach((d) => { d.material.color.set(0x2a3350); d.material.emissive.set(0x2a3350); });
    this.setText(this.say, `Round ${this.round + 1} of ${TEMPOS.length}  ·  ${this.tempo} beats a minute  ·  listen`, '#ffc861');
  }

  tap() {
    const k = Math.round((this.rt - this.t0) / this.period);
    if (k < LEAD || k >= BEATS || this.used.has(k)) { this.audio.bad(); return; }
    this.used.add(k);
    const dev = this.rt - (this.t0 + k * this.period);
    const s = tapScore(dev); this.score += s; this.taps++;
    const col = s >= 14 ? PALETTE.lime : s >= 6 ? PALETTE.amber : PALETTE.red;
    const d = this.dots[k - LEAD]; d.material.color.set(col); d.material.emissive.set(col);
    this.setText(this.ms, `${dev >= 0 ? '+' : ''}${Math.round(dev * 1000)} ms`, col === PALETTE.red ? '#ff5f6d' : '#7bffb0');
    this.audio.tone(660, 0.08, { type: 'sine', gain: 0.2 });
  }

  update(dt) {
    this.rt += dt;
    while (this.next < LEAD && this.rt >= this.t0 + this.next * this.period) { this.audio.tone(880, 0.1, { type: 'square', gain: 0.2 }); this.flash = 1; this.next++; if (this.next === LEAD) this.setText(this.say, 'Now you!', '#7bffb0'); }
    this.flash = Math.max(0, this.flash - dt * 4);
    this.beat.scale.setScalar(1 + this.flash * 0.25);
    if (this.clickedNow() || this.input.hit('Space')) this.tap();
    if (this.rt > this.t0 + (BEATS - 1) * this.period + this.period * 0.6) {
      this.round++;
      if (this.round >= TEMPOS.length) { this.audio.win(); this.end(this.score, `You tapped ${this.taps} beats and scored ${this.score}.`); return; }
      this.begin();
    }
    this.fx(dt);
    this.stat('Score', this.score);
    this.stat('Round', `${Math.min(this.round + 1, TEMPOS.length)}/${TEMPOS.length}`);
  }
}
