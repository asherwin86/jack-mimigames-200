import { Flat, FW, FB, FT, PALETTE, clamp } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const THROWS = 8;

export default class BeanToss extends Flat {
  start() {
    this.frame({ top: '#2a1f12', bottom: '#0b0804' });
    this.board = this.rect(0, 2.5, 8, 9.5, 0xc79a52, { z: -0.3, d: 0.3 });
    this.holeMark = this.disc(0, 5.2, 0.95, 0x050505, { z: -0.1, shine: 0 });
    this.text('3', 0, 3.6, 1.4, { width: 1.4, color: '#2a1a00' });
    this.text('1', 0, 0.5, 1.4, { width: 1.4, color: '#2a1a00' });
    this.bag = this.rect(0, FB + 1, 1.4, 1.1, PALETTE.red, { d: 0.5 });
    this.track = this.rect(8.8, 0, 0.5, 11, 0x2a3350, { z: 0.2 });
    this.knob = this.rect(8.8, -5, 1.2, 0.4, PALETTE.lime, { z: 0.3 });
    this.t = 0;
    this.left = THROWS;
    this.landed = [];
    this.state = 'aim';
    this.hits = 0;
    this.hud.hint('Move the mouse to line up · click when the marker on the right is where you want it (higher is further) · 8 throws');
  }

  update(dt) {
    const m = this.mouse();
    if (this.state === 'aim') {
      this.t += dt * (1.1 + (THROWS - this.left) * 0.12);
      this.power = (Math.sin(this.t * 2.2) + 1) / 2;
      this.knob.position.y = -5 + this.power * 10;
      this.bag.position.x += (clamp(m.x, -4.5, 4.5) - this.bag.position.x) * Math.min(1, dt * 12);
      if (this.clickedNow() && this.left > 0) {
        this.left--;
        this.from = { x: this.bag.position.x, y: FB + 1 };
        this.to = { x: this.bag.position.x + rand(-0.5, 0.5), y: -4 + this.power * 12 };
        this.fly = 0; this.state = 'fly'; this.audio.blip(3);
      }
    } else if (this.state === 'fly') {
      this.fly += dt * 1.6;
      const k = Math.min(1, this.fly);
      this.bag.position.x = this.from.x + (this.to.x - this.from.x) * k;
      this.bag.position.y = this.from.y + (this.to.y - this.from.y) * k + Math.sin(k * Math.PI) * 3;
      this.bag.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.4);
      if (k >= 1) {
        this.bag.scale.setScalar(1);
        const { x, y } = this.to;
        const inHole = Math.hypot(x, y - 5.2) < 0.95;
        const onBoard = Math.abs(x) < 4 && y > -2.2 && y < 7.2;
        const pts = inHole ? 3 : onBoard ? 1 : 0;
        this.score += pts;
        if (pts) this.hits++;
        pts === 3 ? this.audio.win() : pts ? this.audio.good() : this.audio.bad();
        this.pop(x, y, pts ? PALETTE.lime : PALETTE.red, 10);
        this.hud.toast(pts === 3 ? 'In the hole! +3' : pts ? 'On the board +1' : 'Missed', 700);
        const keep = this.rect(x, y, 1.4, 1.1, PALETTE.red, { z: 0.1, d: 0.3 });
        this.landed.push(keep);
        this.bag.position.set(this.bag.position.x, FB + 1, 0);
        this.state = 'wait'; this.wait = 0.8;
      }
    } else if (this.state === 'wait') {
      this.wait -= dt;
      if (this.wait <= 0) {
        if (this.left <= 0) { this.audio.win(); this.end(this.score, `${this.hits} bags landed on the board.`); return; }
        this.state = 'aim';
      }
    }
    this.fx(dt);
    this.stat('Throws', this.left);
    this.stat('Score', this.score);
  }
}
