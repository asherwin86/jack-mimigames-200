import { Flat, FW, FB, FT, PALETTE, COLORS, hitDisc } from '../engine/Flat.js';
import { rand, pick } from '../engine/utils.js';

export default class ChainReaction extends Flat {
  start() {
    this.frame({ top: '#102a35', bottom: '#030a0d' });
    this.level = 1;
    this.total = 0;
    this.msg = this.text('', 0, FT - 0.4, 0.9, { width: 18, color: '#ffc861' });
    this.setup();
    this.hud.hint('Click once to set off a blast · every dot it touches blasts too · pop enough dots to move on');
  }

  setup() {
    for (const d of this.dots || []) this.remove(d);
    for (const e of this.blasts || []) this.remove(e.mesh);
    this.count = 12 + this.level * 3;
    this.need = Math.min(this.count - 2, 2 + this.level * 2);
    this.dots = [];
    this.blasts = [];
    this.popped = 0;
    this.phase = 'aim';
    this.settle = 0;
    for (let i = 0; i < this.count; i++) {
      const d = this.disc(rand(-FW + 1, FW - 1), rand(FB + 1, FT - 2), 0.42, pick(COLORS));
      const a = rand(0, Math.PI * 2);
      d.userData = { vx: Math.cos(a) * 2.6, vy: Math.sin(a) * 2.6 };
      this.dots.push(d);
    }
    this.setText(this.msg, `Level ${this.level}: pop ${this.need} of ${this.count} dots with one click`, '#ffc861');
  }

  blast(x, y, color) {
    const mesh = this.disc(x, y, 1, color, { shine: 0.9 });
    mesh.material.transparent = true;
    mesh.material.opacity = 0.55;
    this.blasts.push({ mesh, age: 0, x, y });
  }

  update(dt) {
    for (const d of this.dots) {
      d.position.x += d.userData.vx * dt; d.position.y += d.userData.vy * dt;
      if (d.position.x < -FW + 0.4 || d.position.x > FW - 0.4) d.userData.vx *= -1;
      if (d.position.y < FB + 0.4 || d.position.y > FT - 0.4) d.userData.vy *= -1;
    }
    if (this.phase === 'aim' && this.clickedNow()) {
      const m = this.mouse();
      this.blast(m.x, m.y, PALETTE.white);
      this.phase = 'run';
      this.audio.boom();
    }
    for (let i = this.blasts.length - 1; i >= 0; i--) {
      const b = this.blasts[i];
      b.age += dt;
      const r = b.age < 0.5 ? 0.3 + (b.age / 0.5) * 2.2 : b.age < 1.6 ? 2.5 : Math.max(0, 2.5 - ((b.age - 1.6) / 0.5) * 2.5);
      b.r = r;
      b.mesh.scale.setScalar(Math.max(0.01, r));
      if (b.age > 2.1) { this.remove(b.mesh); this.blasts.splice(i, 1); }
    }
    for (let i = this.dots.length - 1; i >= 0; i--) {
      const d = this.dots[i];
      if (this.blasts.some((b) => b.r > 0.2 && hitDisc(d.position.x, d.position.y, 0.42, b.x, b.y, b.r))) {
        this.popped++; this.audio.blip(Math.min(14, this.popped));
        this.blast(d.position.x, d.position.y, d.material.color.getHex());
        this.pop(d.position.x, d.position.y, d.material.color.getHex(), 6);
        this.remove(d); this.dots.splice(i, 1);
      }
    }
    if (this.phase === 'run' && this.blasts.length === 0) {
      this.phase = 'done';
      if (this.popped >= this.need) { this.total += this.popped; this.score += this.popped * 10 * this.level; this.level++; this.audio.win(); this.hud.toast('Level cleared!', 900); this.setup(); }
      else { this.audio.lose(); this.end(this.score, `You popped ${this.popped} of the ${this.need} you needed on level ${this.level}.`); return; }
    }
    this.fx(dt);
    this.stat('Level', this.level);
    this.stat('Popped', `${this.popped}/${this.need}`);
    this.stat('Score', this.score);
  }
}
