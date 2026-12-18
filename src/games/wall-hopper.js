import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const WALL_X = 5.5;

export default class WallHopper extends Flat {
  start() {
    this.frame({ top: '#16283a', bottom: '#04080d' });
    this.rect(-WALL_X - 1.2, 0.5, 1.6, FT - FB + 2, 0x3a4a6a, { z: -0.2 }); this.rect(WALL_X + 1.2, 0.5, 1.6, FT - FB + 2, 0x3a4a6a, { z: -0.2 });
    this.me = this.rect(-WALL_X, -3, 1.2, 1.4, PALETTE.lime);
    this.side = -1;
    this.jump = 0;
    this.spikes = [];
    this.coins = [];
    this.t = 0;
    this.spawnIn = 0.6;
    this.got = 0;
    this.hud.hint('Click, Space or ↑ to jump to the other wall · do not land on a spike · grab the coins in the middle');
  }

  update(dt) {
    this.t += dt;
    const speed = 7 + this.t * 0.16;
    if (this.jump === 0 && (this.clickedNow() || this.input.hit('Space', 'ArrowUp', 'KeyW'))) { this.jump = 0.0001; this.from = this.side; this.audio.blip(6); }
    if (this.jump > 0) {
      this.jump += dt / 0.32;
      const k = Math.min(1, this.jump);
      this.me.position.x = this.from * WALL_X * (1 - 2 * k);
      this.me.position.y = -3 + Math.sin(k * Math.PI) * 1.2;
      if (k >= 1) { this.jump = 0; this.side = -this.from; this.me.position.x = this.side * WALL_X; this.me.position.y = -3; }
    }
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnIn = Math.max(0.35, 0.95 - this.t * 0.01);
      if (Math.random() < 0.65) { const s = Math.random() < 0.5 ? -1 : 1; const sp = this.rect(s * WALL_X, FT + 2, 1.2, 1.8, PALETTE.red); sp.userData = { s }; this.spikes.push(sp); }
      else { const c = this.disc(rand(-2, 2), FT + 2, 0.5, PALETTE.amber); this.coins.push(c); }
    }
    for (let i = this.spikes.length - 1; i >= 0; i--) {
      const sp = this.spikes[i];
      sp.position.y -= speed * dt;
      if (this.jump === 0 && sp.userData.s === this.side && Math.abs(sp.position.y - this.me.position.y) < 1.3) {
        this.audio.lose(); this.pop(this.me.position.x, this.me.position.y, PALETTE.red, 20);
        this.end(Math.floor(this.t * 10) + this.got * 25, `You hopped for ${this.t.toFixed(1)} seconds and grabbed ${this.got} coins.`); return;
      }
      if (sp.position.y < FB - 2) { this.remove(sp); this.spikes.splice(i, 1); }
    }
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.position.y -= speed * dt;
      if (Math.hypot(c.position.x - this.me.position.x, c.position.y - this.me.position.y) < 1.2) { this.got++; this.audio.pickup(); this.pop(c.position.x, c.position.y, PALETTE.amber, 8); this.remove(c); this.coins.splice(i, 1); }
      else if (c.position.y < FB - 2) { this.remove(c); this.coins.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Time', Math.floor(this.t));
    this.stat('Coins', this.got);
  }
}
