import { Flat, PALETTE } from '../engine/Flat.js';

export const GOODS = [{ name: 'Ore', base: 20 }, { name: 'Food', base: 35 }, { name: 'Gadgets', base: 80 }, { name: 'Gems', base: 150 }, { name: 'Fuel', base: 12 }];
export const PLANETS = ['Aurora', 'Basalt', 'Cinder', 'Dune'];
const MOD = [[1.0, 0.7, 1.3, 1.1, 0.6], [0.7, 1.2, 0.8, 1.4, 1.2], [1.3, 0.9, 1.0, 0.7, 1.5], [0.9, 1.4, 1.2, 1.0, 0.8]];
export const CAP = 15; export const DAYS = 20; export const TRIP = 10; export const START = 500;
/** What good g costs on planet p on a given day. `phase` makes every run different. */
export const priceOf = (p, g, day, phase = 0) => Math.max(1, Math.round(GOODS[g].base * MOD[p][g] * (1 + 0.28 * Math.sin(day * 1.3 + phase + p * 2.1 + g * 0.9))));

export default class SpaceTrader extends Flat {
  start() {
    this.frame({ top: '#0a0a2a', bottom: '#020208' });
    this.phase = Math.random() * 6;
    this.day = 1; this.planet = 0; this.credits = START; this.held = GOODS.map(() => 0);
    this.top = this.text('', -1.5, 7.7, 0.9, { width: 20, color: '#ffc861' });
    this.rows = GOODS.map((g, i) => {
      const y = 5.4 - i * 2.4;
      this.text(g.name, -8.9, y, 0.95, { width: 3.4, color: '#ffffff' });
      return { y, price: this.text('', -5.9, y, 0.95, { width: 2.2, color: '#7bffb0' }), held: this.text('', -3.7, y, 0.95, { width: 1.6, color: '#6ee7ff' }) };
    });
    this.text('Price', -5.9, 7.0, 0.6, { width: 2.2, color: '#9fb1d8' }); this.text('Held', -3.7, 7.0, 0.6, { width: 1.6, color: '#9fb1d8' });
    this.btns = [];
    const mk = (x, y, label, kind, g, col) => { const b = this.rect(x, y, 1.5, 1.4, col, { d: 0.5 }); b.userData = { kind, g }; this.text(label, x, y, 0.8, { width: 1.4, color: '#0a0f1c', z: 1 }); this.btns.push(b); };
    GOODS.forEach((_, g) => { const y = this.rows[g].y; mk(-1.8, y, '−all', 'sellAll', g, PALETTE.pink); mk(-0.1, y, '−1', 'sell', g, PALETTE.pink); mk(1.6, y, '+1', 'buy', g, PALETTE.lime); mk(3.3, y, '+max', 'buyMax', g, PALETTE.lime); });
    this.planets = PLANETS.map((n, p) => { const b = this.rect(8.3, 5.2 - p * 2.4, 4.6, 1.8, PALETTE.cyan, { d: 0.5 }); b.userData = { p }; this.text(n, 8.3, b.position.y, 0.95, { width: 4, color: '#0a0f1c', z: 1 }); return b; });
    this.text('Fly to:', 8.3, 7.0, 0.6, { width: 3, color: '#9fb1d8' });
    this.info = this.text('', 0, -7.4, 0.9, { width: 20, color: '#9fb1d8' });
    this.refresh();
    this.hud.hint('Buy cheap, fly to another planet, sell dear · prices change every day and from planet to planet · each trip costs 10 credits · your hold fits 15 things · 20 days');
  }

  cargo() { return this.held.reduce((s, n) => s + n, 0); }
  price(g) { return priceOf(this.planet, g, this.day, this.phase); }
  worth() { return this.credits + this.held.reduce((s, n, g) => s + n * this.price(g), 0); }

  refresh() {
    this.setText(this.top, `${PLANETS[this.planet]}  ·  Day ${this.day} of ${DAYS}  ·  Credits ${this.credits}  ·  Hold ${this.cargo()}/${CAP}`, '#ffc861');
    GOODS.forEach((_, g) => { this.setText(this.rows[g].price, this.price(g)); this.setText(this.rows[g].held, this.held[g]); });
    this.planets.forEach((b, p) => { const col = p === this.planet ? 0x56607a : PALETTE.cyan; b.material.color.set(col); b.material.emissive.set(col); });
  }

  buy(g, n) { const k = Math.min(n, CAP - this.cargo(), Math.floor(this.credits / this.price(g))); if (k <= 0) { this.audio.bad(); return; } this.credits -= k * this.price(g); this.held[g] += k; this.audio.blip(3); }
  sell(g, n) { const k = Math.min(n, this.held[g]); if (k <= 0) { this.audio.bad(); return; } this.credits += k * this.price(g); this.held[g] -= k; this.audio.good(); }

  fly(p) {
    if (p === this.planet) return;
    if (this.credits < TRIP) { this.setText(this.info, 'You cannot afford the fuel. Sell something first.', '#ff5f6d'); this.audio.bad(); return; }
    this.credits -= TRIP; this.planet = p; this.day++; this.audio.blip(8);
    if (this.day > DAYS) { this.score = this.worth(); this.audio.win(); this.end(this.score, `You ended with ${this.score} credits.`); return; }
    this.setText(this.info, `Landed on ${PLANETS[p]}.`, '#9fb1d8');
  }

  update(dt) {
    if (this.clickedNow()) {
      const b = this.pickAt(this.btns);
      if (b) {
        const { kind, g } = b.object.userData;
        if (kind === 'buy') this.buy(g, 1); else if (kind === 'buyMax') this.buy(g, 99); else if (kind === 'sell') this.sell(g, 1); else this.sell(g, 99);
        this.refresh();
      } else {
        const pl = this.pickAt(this.planets);
        if (pl) { this.fly(pl.object.userData.p); if (this.finished) return; this.refresh(); }
      }
    }
    this.fx(dt);
    this.stat('Credits', this.credits);
    this.stat('Day', `${Math.min(this.day, DAYS)}/${DAYS}`);
  }
}
