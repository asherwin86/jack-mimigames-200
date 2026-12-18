import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';

const COLS = 9;
const ROWS = 5;
const TIME = 45;

export default class BubbleWrap extends Flat {
  start() {
    this.frame({ top: '#1a2a3a', bottom: '#05080d' });
    this.bubbles = [];
    this.timeLeft = TIME;
    this.popped = 0;
    this.sheets = 0;
    this.fill();
    this.hud.hint('Click or drag across the bubbles to pop them · clear the whole sheet for a bonus · 45 seconds');
  }

  fill() {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const b = this.disc(-8.8 + c * 2.2, 5.6 - r * 2.8 - (c % 2) * 0.0, 1, 0xbfe6ff, { shine: 0.35 });
      b.scale.set(1, 1, 0.5);
      b.userData = { popped: false };
      this.bubbles.push(b);
    }
  }

  update(dt) {
    this.timeLeft -= dt;
    const m = this.mouse();
    if (this.clickedNow() || this.input.down) {
      for (const b of this.bubbles) {
        if (b.userData.popped) continue;
        if (Math.hypot(b.position.x - m.x, b.position.y - m.y) < 1.0) {
          b.userData.popped = true; this.popped++; this.score++;
          b.scale.set(0.35, 0.35, 0.2); b.material.color.set(0x6a7a9a); b.material.emissive.set(0x2a3a5a);
          this.audio.thud(); this.pop(b.position.x, b.position.y, 0xbfe6ff, 5, 4);
        }
      }
    }
    if (this.bubbles.every((b) => b.userData.popped)) {
      this.sheets++; this.score += 20; this.audio.win(); this.hud.toast('Sheet cleared! +20', 900);
      this.bubbles.forEach((b) => this.remove(b)); this.bubbles = []; this.fill();
    }
    this.fx(dt);
    this.stat('Popped', this.popped);
    this.stat('Sheets', this.sheets);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 10);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `You popped ${this.popped} bubbles.`); }
  }
}
