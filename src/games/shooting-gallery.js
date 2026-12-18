import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const TIME = 60;
const ROWS = [3.6, 0.6, -2.4];
const KINDS = [
  { name: 'duck', w: 1.8, h: 1.1, color: PALETTE.amber, pts: 10, speed: 3.5, weight: 6 },
  { name: 'rabbit', w: 1.2, h: 0.9, color: PALETTE.cyan, pts: 25, speed: 7, weight: 3 },
  { name: 'star', w: 1.1, h: 1.1, color: PALETTE.lime, pts: 50, speed: 9, weight: 1 },
  { name: 'friend', w: 1.6, h: 1.3, color: PALETTE.red, pts: -30, speed: 4, weight: 2 },
];

export default class ShootingGallery extends Flat {
  start() {
    this.frame({ top: '#2a1a3a', bottom: '#0a050f' });
    ROWS.forEach((y) => this.rect(0, y - 0.9, FW * 2, 0.18, 0x6a4a2a, { z: -0.3 }));
    this.targets = [];
    this.timeLeft = TIME;
    this.hits = 0;
    this.cool = 0;
    this.spawnIn = 0.3;
    this.cross = this.rect(0, 0, 0.9, 0.12, PALETTE.white, { z: 1, shine: 1 });
    this.crossV = this.rect(0, 0, 0.12, 0.9, PALETTE.white, { z: 1, shine: 1 });
    this.hud.hint('Click to shoot the ducks, rabbits and stars · do not shoot the red friends · 60 seconds');
  }

  spawn() {
    const total = KINDS.reduce((a, k) => a + k.weight, 0);
    let r = rand(0, total); let kind = KINDS[0];
    for (const k of KINDS) { if (r < k.weight) { kind = k; break; } r -= k.weight; }
    const row = Math.floor(rand(0, 3));
    const dir = row % 2 ? -1 : 1;
    const t = this.rect(-dir * (FW + 1.5), ROWS[row], kind.w, kind.h, kind.color);
    t.userData = { kind, vx: dir * kind.speed * rand(0.85, 1.2) };
    this.targets.push(t);
  }

  update(dt) {
    this.timeLeft -= dt; this.cool -= dt;
    const m = this.mouse();
    this.cross.position.set(m.x, m.y, 1); this.crossV.position.set(m.x, m.y, 1);
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) { this.spawnIn = rand(0.35, 0.8); this.spawn(); }
    if (this.clickedNow() && this.cool <= 0) {
      this.cool = 0.18;
      const hit = this.pickAt(this.targets);
      this.audio.blip(1);
      if (hit) {
        const t = hit.object; const k = t.userData.kind;
        this.score = Math.max(0, this.score + k.pts);
        if (k.pts > 0) { this.hits++; this.audio.good(); } else this.audio.bad();
        this.pop(t.position.x, t.position.y, k.color, 10);
        this.remove(t); this.targets.splice(this.targets.indexOf(t), 1);
      }
    }
    for (let i = this.targets.length - 1; i >= 0; i--) {
      const t = this.targets[i];
      t.position.x += t.userData.vx * dt;
      if (Math.abs(t.position.x) > FW + 2.5) { this.remove(t); this.targets.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Hits', this.hits);
    this.stat('Score', this.score);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 10);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `${this.hits} targets hit.`); }
  }
}
