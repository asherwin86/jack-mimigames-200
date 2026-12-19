import { Flat, PALETTE } from '../engine/Flat.js';
import { shuffle } from '../engine/utils.js';

const N = 8; const TREASURES = 3; const DIGS = 14;
/** Chess-king distance between two cells of the 8x8 grid. */
export const cheb = (a, b) => Math.max(Math.abs((a % N) - (b % N)), Math.abs(((a / N) | 0) - ((b / N) | 0)));
export const nearestDist = (cell, treasures) => Math.min(...treasures.map((t) => cheb(cell, t)));
const hot = (d) => (d <= 1 ? 0xe0403a : d === 2 ? 0xe08a3a : d <= 4 ? 0xe0d03a : 0x3a7ae0);

export default class TreasureHunt extends Flat {
  start() {
    this.frame({ top: '#3a2a14', bottom: '#0f0a04' });
    this.treasures = shuffle([...Array(N * N).keys()]).slice(0, TREASURES);
    this.cells = []; this.labels = [];
    for (let i = 0; i < N * N; i++) {
      const x = ((i % N) - 3.5) * 1.7 - 2.5; const y = (3.5 - Math.floor(i / N)) * 1.7 + 0.7;
      const c = this.rect(x, y, 1.6, 1.6, 0x6a4a22, { d: 0.5, shine: 0.15 }); c.userData = { i, done: false };
      this.cells.push(c);
      this.labels.push(this.text('', x, y, 1.0, { width: 1.3, color: '#ffffff', z: 1 }));
    }
    this.digs = DIGS; this.found = 0;
    this.msg = this.text('', 8.2, 3, 0.9, { width: 5.6, color: '#ffc861' });
    this.text('Hot: red = next to one\nBlue = far away'.split('\n')[0], 8.2, -2, 0.7, { width: 5.6, color: '#e0403a' });
    this.text('Blue = far away', 8.2, -3.2, 0.7, { width: 5.6, color: '#6ea8ff' });
    this.hud.hint('Treasure is buried in three of the squares · dig one and the number tells you how many squares away the nearest treasure is · 14 digs');
  }

  update(dt) {
    if (this.clickedNow()) {
      const h = this.pickAt(this.cells.filter((c) => !c.userData.done));
      if (h) {
        const i = h.object.userData.i; h.object.userData.done = true; this.digs--;
        const left = this.treasures.filter((t) => !this.cells[t].userData.found);
        if (this.treasures.includes(i)) {
          h.object.userData.found = true; this.found++; this.audio.win(); this.pop(h.object.position.x, h.object.position.y, PALETTE.amber, 16);
          h.object.material.color.set(PALETTE.amber); h.object.material.emissive.set(PALETTE.amber); this.setText(this.labels[i], '$', '#2a1a00');
        } else {
          const d = nearestDist(i, left);
          h.object.material.color.set(hot(d)); h.object.material.emissive.set(hot(d)); this.setText(this.labels[i], d, '#ffffff'); this.audio.blip(Math.max(0, 8 - d));
        }
        this.setText(this.msg, `Found ${this.found} of ${TREASURES}`);
        if (this.found === TREASURES) { this.score = TREASURES * 100 + this.digs * 10; this.end(this.score, `All the treasure with ${this.digs} digs to spare.`); return; }
        if (this.digs <= 0) { this.score = this.found * 100; this.audio.lose(); this.end(this.score, `You found ${this.found} of ${TREASURES} treasures.`); return; }
      }
    }
    this.fx(dt);
    this.stat('Digs', this.digs, this.digs <= 3);
    this.stat('Treasure', `${this.found}/${TREASURES}`);
  }
}
