import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

const BIN_X = [-6, 0, 6];
const KINDS = [{ name: 'circle', colour: PALETTE.cyan }, { name: 'square', colour: PALETTE.lime }, { name: 'diamond', colour: PALETTE.amber }];

export default class ShapeSorter extends Flat {
  start() {
    this.frame({ top: '#1a1a3a', bottom: '#05050f' });
    this.bins = KINDS.map((k, i) => {
      const b = this.rect(BIN_X[i], -6.4, 5, 2.2, 0x2a3350, { d: 0.5, shine: 0.15 });
      b.userData = { i };
      this.showShape(i, BIN_X[i], -6.4, 0.6, true);
      return b;
    });
    this.shapes = [];
    this.spawnIn = 0.5;
    this.t = 0;
    this.lives = 3;
    this.sorted = 0;
    this.streak = 0;
    this.hud.hint('Send each falling shape to its bin: ← / A circle, ↓ / S square, → / D diamond (or click the bin) · three misses and it is over');
  }

  showShape(kind, x, y, r, ghost = false) {
    let m;
    if (kind === 0) m = this.disc(x, y, r, KINDS[0].colour, { z: 0.3 });
    else if (kind === 1) m = this.rect(x, y, r * 1.8, r * 1.8, KINDS[1].colour, { z: 0.3 });
    else { m = this.rect(x, y, r * 1.6, r * 1.6, KINDS[2].colour, { z: 0.3 }); m.rotation.z = Math.PI / 4; }
    if (ghost) { m.material.transparent = true; m.material.opacity = 0.55; }
    return m;
  }

  update(dt) {
    this.t += dt;
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnIn = Math.max(0.55, 1.5 - this.t * 0.012);
      const kind = randInt(0, 2);
      const m = this.showShape(kind, (Math.random() - 0.5) * 6, FT + 1, 0.8);
      m.userData = { kind, vy: 3.6 + this.t * 0.06 };
      this.shapes.push(m);
    }
    let choice = -1;
    if (this.input.hit('ArrowLeft', 'KeyA')) choice = 0;
    else if (this.input.hit('ArrowDown', 'KeyS')) choice = 1;
    else if (this.input.hit('ArrowRight', 'KeyD')) choice = 2;
    else if (this.clickedNow()) { const h = this.pickAt(this.bins); if (h) choice = h.object.userData.i; }
    if (choice >= 0 && this.shapes.length) {
      let low = this.shapes[0];
      for (const s of this.shapes) if (s.position.y < low.position.y) low = s;
      if (low.userData.kind === choice) { this.sorted++; this.streak++; this.score += 10 + Math.min(20, this.streak * 2); this.audio.blip(Math.min(12, this.streak)); this.pop(BIN_X[choice], -5, KINDS[choice].colour, 8); }
      else { this.lives--; this.streak = 0; this.audio.bad(); }
      this.remove(low); this.shapes.splice(this.shapes.indexOf(low), 1);
    }
    for (let i = this.shapes.length - 1; i >= 0; i--) {
      const s = this.shapes[i];
      s.position.y -= s.userData.vy * dt; s.rotation.z += dt * 0.5;
      if (s.position.y < FB + 3) { this.lives--; this.streak = 0; this.audio.bad(); this.remove(s); this.shapes.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Sorted', this.sorted);
    this.stat('Lives', this.lives, this.lives === 1);
    this.stat('Score', this.score);
    if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You sorted ${this.sorted} shapes.`); }
  }
}
