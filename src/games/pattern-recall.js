import { Flat, PALETTE } from '../engine/Flat.js';
import { shuffle } from '../engine/utils.js';

export default class PatternRecall extends Flat {
  start() {
    this.frame({ top: '#1b1a38', bottom: '#06050f' });
    this.level = 1;
    this.lives = 3;
    this.cells = [];
    this.msg = this.text('', 0, 7.4, 1, { width: 18, color: '#ffc861' });
    this.begin();
    this.hud.hint('Remember which squares light up, then click them · a wrong square costs a life');
  }

  begin() {
    for (const c of this.cells) this.remove(c);
    this.cells = [];
    const n = this.level < 4 ? 3 : this.level < 8 ? 4 : 5;
    this.n = n;
    const size = 12 / n;
    for (let i = 0; i < n * n; i++) {
      const r = (i / n) | 0; const c = i % n;
      const m = this.rect((c - (n - 1) / 2) * size, 0.8 + ((n - 1) / 2 - r) * size, size - 0.25, size - 0.25, 0x2a3a5c, { d: 0.4, shine: 0.1 });
      m.userData = { i };
      this.cells.push(m);
    }
    const count = Math.min(n * n - 2, 2 + this.level);
    this.pattern = new Set(shuffle([...Array(n * n).keys()]).slice(0, count));
    this.found = new Set();
    this.state = 'show';
    this.timer = 1.2 + count * 0.2;
    this.paintAll();
    this.setText(this.msg, `Level ${this.level}: remember ${count} squares`);
  }

  paintAll() {
    this.cells.forEach((c, i) => {
      const lit = (this.state === 'show' && this.pattern.has(i)) || this.found.has(i);
      c.material.color.set(lit ? (this.state === 'show' ? PALETTE.amber : PALETTE.lime) : 0x2a3a5c);
      c.material.emissive.set(c.material.color);
    });
  }

  update(dt) {
    if (this.state === 'show') {
      this.timer -= dt;
      if (this.timer <= 0) { this.state = 'recall'; this.paintAll(); this.setText(this.msg, 'Now click them'); }
    } else if (this.state === 'recall' && this.clickedNow()) {
      const hit = this.pickAt(this.cells);
      if (hit) {
        const i = hit.object.userData.i;
        if (this.found.has(i)) { /* already lit */ } else if (this.pattern.has(i)) {
          this.found.add(i); this.score += 10; this.audio.blip(this.found.size * 2); this.paintAll();
          if (this.found.size === this.pattern.size) { this.level++; this.score += 20; this.audio.win(); this.begin(); }
        } else {
          this.lives--; this.audio.bad(); hit.object.material.color.set(PALETTE.red); hit.object.material.emissive.set(PALETTE.red);
          if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You reached level ${this.level}.`); return; }
          this.state = 'oops'; this.timer = 1; this.setText(this.msg, 'Not that one. Look again...', '#ff5f6d');
        }
      }
    } else if (this.state === 'oops') {
      this.timer -= dt;
      if (this.timer <= 0) { this.state = 'show'; this.found = new Set(); this.timer = 1.5; this.paintAll(); this.setText(this.msg, 'Remember them again'); }
    }
    this.fx(dt);
    this.stat('Level', this.level);
    this.stat('Lives', this.lives, this.lives === 1);
  }
}
