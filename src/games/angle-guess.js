import { Flat, PALETTE, clamp } from '../engine/Flat.js';
import { randInt, rand } from '../engine/utils.js';

export const angleScore = (guess, target) => Math.max(0, Math.round(100 - Math.abs(guess - target) * 4));
const X0 = 2; const W = 8; const TY = -4.5;
const ROUNDS = 8;
const VX = -4.5; const VY = 0.5; const RAY = 6.6;

export default class AngleGuess extends Flat {
  start() {
    this.frame({ top: '#2a1a3a', bottom: '#08050f' });
    this.ray1 = this.rect(0, 0, RAY, 0.2, PALETTE.cyan, { z: 0, d: 0.2 });
    this.ray2 = this.rect(0, 0, RAY, 0.2, PALETTE.pink, { z: 0, d: 0.2 });
    this.disc(VX, VY, 0.3, PALETTE.white, { z: 0.3 });
    this.rect(X0 + W / 2, TY, W, 0.3, 0x9fb1d8, { z: -0.1, d: 0.2 });
    this.knob = this.disc(X0, TY, 0.6, PALETTE.amber, { z: 0.4 });
    this.read = this.text('', 6, -2.4, 1.6, { width: 5, color: '#ffffff' });
    this.text('0°', X0, -6, 0.8, { width: 2, color: '#9fb1d8' }); this.text('180°', X0 + W, -6, 0.8, { width: 3, color: '#9fb1d8' });
    this.go = this.rect(6, 4, 5, 1.7, PALETTE.amber, { d: 0.5 });
    this.text('CHECK', 6, 4, 1.0, { width: 4, color: '#2a1a00', z: 1 });
    this.say = this.text('', 0, -7.4, 0.9, { width: 16, color: '#ffc861' });
    this.round = 0; this.hold = 0; this.drag = false;
    this.deal();
    this.hud.hint('How wide is the angle between the two lines? Drag the slider (or use ← →) to set your guess in degrees, then CHECK or Enter · 8 angles');
  }

  deal() {
    this.target = randInt(10, 170); this.val = 90; this.rot = rand(-0.6, 0.6);
    const set = (r, a) => { r.position.set(VX + Math.cos(a) * RAY / 2, VY + Math.sin(a) * RAY / 2, 0); r.rotation.z = a; };
    set(this.ray1, this.rot); set(this.ray2, this.rot + (this.target * Math.PI) / 180);
    this.refresh(); this.setText(this.say, `Angle ${this.round + 1} of ${ROUNDS}`);
  }

  refresh() { this.knob.position.x = X0 + (this.val / 180) * W; this.setText(this.read, `${this.val}°`); }

  submit() {
    if (this.hold > 0) return;
    const s = angleScore(this.val, this.target); this.score += s; this.audio[s >= 70 ? 'good' : 'bad']();
    this.setText(this.say, `It was ${this.target}°.  ${s} points`, s >= 70 ? '#7bffb0' : '#ff5f6d'); this.hold = 1.6;
  }

  update(dt) {
    if (this.hold > 0) {
      this.hold -= dt;
      if (this.hold <= 0) { this.round++; if (this.round >= ROUNDS) { this.audio.win(); this.end(this.score, `You scored ${this.score} on angles.`); return; } this.deal(); }
    } else {
      const m = this.mouse();
      if (this.input.down) {
        if (!this.drag && Math.abs(m.y - TY) < 1.2 && m.x > X0 - 1 && m.x < X0 + W + 1) this.drag = true;
        if (this.drag) { this.val = Math.round(clamp((m.x - X0) / W, 0, 1) * 180); this.refresh(); }
      } else this.drag = false;
      if (this.input.hit('ArrowLeft', 'KeyA')) { this.val = Math.max(0, this.val - 1); this.refresh(); }
      if (this.input.hit('ArrowRight', 'KeyD')) { this.val = Math.min(180, this.val + 1); this.refresh(); }
      if (this.input.hit('Enter') || (this.clickedNow() && this.pickAt([this.go]))) this.submit();
    }
    this.fx(dt);
    this.stat('Score', this.score);
    this.stat('Angle', `${Math.min(this.round + 1, ROUNDS)}/${ROUNDS}`);
  }
}
