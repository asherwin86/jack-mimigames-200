import { Flat, FW, FB, FT, PALETTE, clamp } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const BASKET_Y = FB + 1.2;
const HALF = 1.9;
const FRUIT = [PALETTE.red, PALETTE.amber, PALETTE.lime, PALETTE.pink];

/** Is an item at (x, y) inside a basket centred on bx? */
export function caught(x, y, bx, half = HALF) { return y <= BASKET_Y + 0.7 && y >= BASKET_Y - 0.6 && Math.abs(x - bx) <= half + 0.3; }

export default class FruitCatch extends Flat {
  start() {
    this.frame({ top: '#16341f', bottom: '#050f08' });
    this.basket = this.rect(0, BASKET_Y, HALF * 2, 0.9, 0xc99a52, { d: 0.8 });
    this.items = [];
    this.bx = 0;
    this.lastMouse = 0;
    this.spawnIn = 0.6;
    this.t = 0;
    this.lives = 5;
    this.combo = 0;
    this.caught = 0;
    this.hud.hint('Move the mouse (or ← →) to catch the fruit · gold is worth more · do not catch the bombs · you can miss five pieces of fruit');
  }

  update(dt) {
    this.t += dt;
    const mx = this.mouse().x;
    const ax = this.axisX();
    if (ax) this.bx += ax * 18 * dt; else if (Math.abs(mx - this.lastMouse) > 0.001) this.bx = mx;
    this.lastMouse = mx;
    this.bx = clamp(this.bx, -FW + HALF, FW - HALF);
    this.basket.position.x = this.bx;
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnIn = Math.max(0.3, 0.75 - this.t * 0.006);
      const r = Math.random();
      const kind = r < 0.22 + Math.min(0.12, this.t * 0.002) ? 'bomb' : r > 0.94 ? 'gold' : 'fruit';
      const colour = kind === 'bomb' ? 0x333344 : kind === 'gold' ? PALETTE.amber : FRUIT[(Math.random() * FRUIT.length) | 0];
      const m = this.disc(rand(-FW + 1, FW - 1), FT + 1, kind === 'gold' ? 0.55 : 0.7, colour, { z: 0.2 });
      m.userData = { kind, vy: 5.5 + this.t * 0.07 + rand(0, 1.5) };
      this.items.push(m);
    }
    for (let i = this.items.length - 1; i >= 0; i--) {
      const m = this.items[i]; const u = m.userData;
      m.position.y -= u.vy * dt;
      let gone = false;
      if (caught(m.position.x, m.position.y, this.bx)) {
        gone = true;
        if (u.kind === 'bomb') { this.lives--; this.combo = 0; this.audio.boom(); this.pop(m.position.x, m.position.y, PALETTE.red, 14); }
        else { this.combo++; this.caught++; this.score += (u.kind === 'gold' ? 50 : 10) + Math.min(20, this.combo); this.audio.blip(Math.min(12, this.combo)); this.pop(m.position.x, m.position.y, m.material.color.getHex(), 6); }
      } else if (m.position.y < FB - 0.5) {
        gone = true;
        if (u.kind !== 'bomb') { this.lives--; this.combo = 0; this.audio.bad(); }
      }
      if (gone) { this.remove(m); this.items.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Score', this.score);
    this.stat('Lives', this.lives, this.lives <= 1);
    this.stat('Combo', this.combo);
    if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You caught ${this.caught} pieces of fruit.`); }
  }
}
