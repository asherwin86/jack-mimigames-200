import { Flat, FW, FB, FT, PALETTE, clamp } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const COL_W = 1.6;
const SUB_X = -6;

export default class DeepDive extends Flat {
  start() {
    this.frame({ top: '#0a2a4a', bottom: '#020a14' });
    this.sub = this.rect(SUB_X, 0, 2, 0.9, PALETTE.amber);
    this.fin = this.rect(SUB_X - 1.1, 0, 0.5, 0.9, PALETTE.red);
    this.cols = [];
    this.items = [];
    this.centre = 0.5;
    this.target = 0.5;
    this.dist = 0;
    this.o2 = 100;
    this.treasure = 0;
    this.scroll = 0;
    this.nextX = -FW - 2;
    while (this.nextX < FW + 3) this.addColumn();
    this.hud.hint('Move the mouse up and down to steer the submarine · stay inside the cave, avoid the mines, grab treasure and air bubbles');
  }

  addColumn() {
    const progress = this.dist / 400;
    const gap = Math.max(5.2, 10 - progress * 4);
    if (Math.random() < 0.15) this.target = rand(-2.5, 2.5);
    this.centre += (this.target - this.centre) * 0.15;
    const top = this.centre + gap / 2; const bot = this.centre - gap / 2;
    const tTop = this.rect(this.nextX, (top + FT + 1) / 2, COL_W + 0.02, FT + 1 - top, 0x2a4a6a, { z: -0.1, d: 1.2 });
    const tBot = this.rect(this.nextX, (bot + FB - 1) / 2, COL_W + 0.02, bot - (FB - 1), 0x2a4a6a, { z: -0.1, d: 1.2 });
    const col = { x: this.nextX, top, bot, meshes: [tTop, tBot] };
    this.cols.push(col);
    const r = Math.random();
    if (r < 0.16) { const mine = this.disc(this.nextX, rand(bot + 1, top - 1), 0.6, PALETTE.red); mine.userData = { kind: 'mine' }; this.items.push(mine); }
    else if (r < 0.26) { const t = this.disc(this.nextX, rand(bot + 0.8, top - 0.8), 0.45, PALETTE.amber); t.userData = { kind: 'treasure' }; this.items.push(t); }
    else if (r < 0.31) { const o = this.disc(this.nextX, rand(bot + 0.8, top - 0.8), 0.5, PALETTE.cyan); o.userData = { kind: 'air' }; this.items.push(o); }
    this.nextX += COL_W;
  }

  update(dt) {
    const speed = 6 + this.dist * 0.008;
    this.dist += speed * dt;
    const m = this.mouse();
    const y = this.sub.position.y + (clamp(m.y, FB, FT) - this.sub.position.y) * Math.min(1, dt * 8);
    this.sub.position.y = y; this.fin.position.y = y;
    this.sub.rotation.z = clamp((m.y - y) * 0.1, -0.4, 0.4);
    const dx = speed * dt;
    for (const c of this.cols) { c.x -= dx; for (const mm of c.meshes) mm.position.x = c.x; }
    for (const it of this.items) it.position.x -= dx;
    this.nextX -= dx;
    while (this.nextX < FW + 3) this.addColumn();
    while (this.cols.length && this.cols[0].x < -FW - 3) { const c = this.cols.shift(); c.meshes.forEach((mm) => this.remove(mm)); }
    this.o2 -= dt * 4.2;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      const d = Math.hypot(it.position.x - SUB_X, it.position.y - y);
      if (it.position.x < -FW - 3) { this.remove(it); this.items.splice(i, 1); continue; }
      if (d < (it.userData.kind === 'mine' ? 1.2 : 1.1)) {
        if (it.userData.kind === 'mine') { this.crash('You hit a mine'); return; }
        if (it.userData.kind === 'treasure') { this.treasure++; this.audio.pickup(); }
        else { this.o2 = Math.min(100, this.o2 + 30); this.audio.blip(9); }
        this.pop(it.position.x, it.position.y, PALETTE.amber, 8); this.remove(it); this.items.splice(i, 1);
      }
    }
    const here = this.cols.find((c) => Math.abs(c.x - SUB_X) < COL_W / 2 + 0.3);
    if (here && (y + 0.45 > here.top || y - 0.45 < here.bot)) { this.crash('You hit the cave wall'); return; }
    if (this.o2 <= 0) { this.crash('Out of air'); return; }
    this.fx(dt);
    this.stat('Depth', `${Math.floor(this.dist)} m`);
    this.stat('Air', Math.max(0, Math.round(this.o2)), this.o2 < 25);
    this.stat('Treasure', this.treasure);
  }

  crash(why) {
    this.audio.boom(); this.audio.lose();
    this.end(Math.floor(this.dist) + this.treasure * 20, `${why} after ${Math.floor(this.dist)} metres with ${this.treasure} treasures.`);
  }
}
