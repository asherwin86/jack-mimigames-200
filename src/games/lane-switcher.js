import { Flat, FW, FB, FT, PALETTE, columnX, clamp } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

const LANES = 4;

export default class LaneSwitcher extends Flat {
  start() {
    this.frame({ top: '#16162e', bottom: '#050509' });
    for (let i = 1; i < LANES; i++) this.rect(-FW + (i * FW * 2) / LANES, (FT + FB) / 2, 0.08, FT - FB, 0x3a4a80, { z: -1 });
    this.lane = 1;
    this.car = this.rect(columnX(this.lane, LANES), FB + 1.4, 2, 2.8, PALETTE.lime);
    this.things = [];
    this.t = 0;
    this.spawnIn = 0.6;
    this.coins = 0;
    this.lives = 3;
    this.hurt = 0;
    this.dist = 0;
    this.hud.hint('A / D or ← → (or click left / right of the car) to change lane · grab coins, dodge the blocks');
  }

  update(dt) {
    this.t += dt;
    const speed = 9 + this.t * 0.18;
    this.dist += speed * dt;
    this.hurt = Math.max(0, this.hurt - dt);
    if (this.input.hit('KeyA', 'ArrowLeft')) this.lane--;
    if (this.input.hit('KeyD', 'ArrowRight')) this.lane++;
    if (this.clickedNow()) this.lane += this.mouse().x < this.car.position.x ? -1 : 1;
    this.lane = clamp(this.lane, 0, LANES - 1);
    this.car.position.x += (columnX(this.lane, LANES) - this.car.position.x) * Math.min(1, dt * 16);
    this.car.visible = this.hurt <= 0 || Math.floor(this.hurt * 12) % 2 === 0;

    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnIn = Math.max(0.28, 0.75 - this.t * 0.006);
      const lane = randInt(0, LANES - 1);
      const coin = Math.random() < 0.45;
      const m = coin ? this.disc(columnX(lane, LANES), FT + 2, 0.6, PALETTE.amber) : this.rect(columnX(lane, LANES), FT + 2, 2.2, 2.2, PALETTE.red);
      m.userData = { coin, lane };
      this.things.push(m);
    }
    for (let i = this.things.length - 1; i >= 0; i--) {
      const m = this.things[i];
      m.position.y -= speed * dt;
      const near = Math.abs(m.position.y - this.car.position.y) < (m.userData.coin ? 1.6 : 2.0) && Math.abs(m.position.x - this.car.position.x) < 1.5;
      if (near && (m.userData.coin || this.hurt <= 0)) {
        if (m.userData.coin) { this.coins++; this.audio.pickup(); this.pop(m.position.x, m.position.y, PALETTE.amber, 8); }
        else { this.lives--; this.hurt = 1.3; this.audio.bad(); this.pop(m.position.x, m.position.y, PALETTE.red, 16); }
        this.remove(m);
        this.things.splice(i, 1);
      } else if (m.position.y < FB - 3) { this.remove(m); this.things.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Lives', this.lives, this.lives === 1);
    this.stat('Coins', this.coins);
    if (this.lives <= 0) { this.audio.lose(); this.end(this.coins * 10 + Math.floor(this.dist / 10), `${this.coins} coins over ${Math.floor(this.dist)} m.`); }
  }
}
