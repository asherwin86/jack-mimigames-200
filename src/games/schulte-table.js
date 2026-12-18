import { Flat, PALETTE } from '../engine/Flat.js';
import { shuffle } from '../engine/utils.js';

export default class SchulteTable extends Flat {
  start() {
    this.frame({ top: '#16282b', bottom: '#050a0b' });
    this.order = shuffle([...Array(25).keys()].map((i) => i + 1));
    this.cells = this.order.map((n, i) => {
      const r = (i / 5) | 0; const c = i % 5;
      const m = this.rect((c - 2) * 2.7, 6 - r * 2.7, 2.5, 2.5, 0x2a4a52, { d: 0.4, shine: 0.15 });
      m.userData = { n, label: this.text(String(n), m.position.x, m.position.y, 1.5, { width: 1.8 }) };
      return m;
    });
    this.next = 1;
    this.t = 0;
    this.penalty = 0;
    this.hud.hint('Click the numbers from 1 to 25 in order, as fast as you can · a wrong click adds a second');
  }

  update(dt) {
    this.t += dt;
    if (this.clickedNow()) {
      const hit = this.pickAt(this.cells);
      if (hit && hit.object.userData.n === this.next) {
        hit.object.material.color.set(PALETTE.lime); hit.object.material.emissive.set(PALETTE.lime);
        this.audio.blip(Math.min(14, this.next / 2));
        this.next++;
        if (this.next > 25) { const s = Math.round((this.t + this.penalty) * 10) / 10; this.audio.win(); this.end(s, `You finished in ${s} seconds.`); return; }
      } else if (hit && hit.object.userData.n > this.next) { this.penalty += 1; this.audio.bad(); this.hud.toast('+1 s', 400); }
    }
    this.fx(dt);
    this.stat('Next', Math.min(25, this.next));
    this.stat('Time', (this.t + this.penalty).toFixed(1));
  }
}
