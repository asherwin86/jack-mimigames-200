import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand, randInt } from '../engine/utils.js';

const TIME = 45;

export default class WindowShot extends Flat {
  start() {
    this.frame({ top: '#222a3a', bottom: '#07090f' });
    this.wins = [];
    for (let i = 0; i < 9; i++) {
      const r = (i / 3) | 0; const c = i % 3;
      const frame = this.rect((c - 1) * 6, 4 - r * 4.4, 5, 3.8, 0x1a1f2a, { z: -0.2, d: 0.4, shine: 0.05 });
      frame.userData = { i, open: 0, kind: null, life: 0, figure: null };
      this.wins.push(frame);
    }
    this.timeLeft = TIME;
    this.spawnIn = 0.4;
    this.lives = 5;
    this.shot = 0;
    this.hud.hint('Shoot the red bandits when they pop up in a window · do not shoot the blue townsfolk · 45 seconds');
  }

  open(w) {
    const bad = Math.random() < 0.7;
    const fig = this.rect(w.position.x, w.position.y, 1.7, 2.6, bad ? PALETTE.red : PALETTE.blue, { z: 0.2 });
    fig.userData = { win: w, bad };
    w.userData.figure = fig; w.userData.life = rand(0.8, 1.5) * Math.max(0.45, 1 - (TIME - this.timeLeft) * 0.012);
  }

  close(w, escaped) {
    if (w.userData.figure) { if (escaped && w.userData.figure.userData.bad) { this.lives--; this.audio.bad(); } this.remove(w.userData.figure); w.userData.figure = null; }
  }

  update(dt) {
    this.timeLeft -= dt;
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnIn = rand(0.35, 0.8) * Math.max(0.5, 1 - (TIME - this.timeLeft) * 0.01);
      const free = this.wins.filter((w) => !w.userData.figure);
      if (free.length) this.open(free[randInt(0, free.length - 1)]);
    }
    if (this.clickedNow()) {
      const figs = this.wins.map((w) => w.userData.figure).filter(Boolean);
      const hit = this.pickAt(figs);
      if (hit) {
        const f = hit.object;
        if (f.userData.bad) { this.shot++; this.score += 10; this.audio.good(); this.pop(f.position.x, f.position.y, PALETTE.red, 12); }
        else { this.lives--; this.score = Math.max(0, this.score - 15); this.audio.bad(); this.pop(f.position.x, f.position.y, PALETTE.blue, 12); }
        this.close(f.userData.win, false);
      }
    }
    for (const w of this.wins) {
      if (!w.userData.figure) continue;
      w.userData.life -= dt;
      if (w.userData.life <= 0) this.close(w, true);
    }
    this.fx(dt);
    this.stat('Bandits', this.shot);
    this.stat('Lives', this.lives, this.lives <= 2);
    this.stat('Score', this.score);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 10);
    if (this.lives <= 0 || this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `${this.shot} bandits caught.`); }
  }
}
