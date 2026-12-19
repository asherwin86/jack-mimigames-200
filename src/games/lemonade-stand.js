import { Flat, PALETTE } from '../engine/Flat.js';

export const WEATHER = [{ name: 'Rainy', mult: 0.4 }, { name: 'Cloudy', mult: 0.8 }, { name: 'Sunny', mult: 1.2 }, { name: 'Hot', mult: 1.7 }];
export const CUP_COST = 20;
export const DAYS = 10;
/** How many people want a cup at this price (in cents) on a day with this weather multiplier. */
export const customers = (price, mult) => Math.max(0, Math.round(40 * mult * (1 - price / 120)));
/** What happens on one day. Money is in cents; cups made are paid for first. */
export function runDay({ price, cups, mult, money }) {
  const made = Math.max(0, Math.min(cups, Math.floor(money / CUP_COST)));
  const sold = Math.min(made, customers(price, mult));
  const revenue = sold * price; const cost = made * CUP_COST;
  return { made, sold, revenue, cost, profit: revenue - cost, money: money + revenue - cost };
}
const dollars = (c) => `$${(c / 100).toFixed(2)}`;

export default class LemonadeStand extends Flat {
  start() {
    this.frame({ top: '#4a3a14', bottom: '#150f04' });
    this.days = Array.from({ length: DAYS }, () => WEATHER[(Math.random() * WEATHER.length) | 0]);
    this.day = 0; this.money = 2000; this.price = 50; this.cups = 20;
    this.lines = [
      this.text('', -3, 6.2, 1.1, { width: 14, color: '#ffc861' }),
      this.text('', -3, 4.6, 1.0, { width: 14, color: '#ffffff' }),
      this.text('', -3, 3.0, 1.0, { width: 14, color: '#7bffb0' }),
      this.text('', -3, 1.4, 1.0, { width: 14, color: '#6ee7ff' }),
    ];
    this.report = [this.text('', -3, -1.2, 0.9, { width: 18, color: '#9fb1d8' }), this.text('', -3, -2.6, 0.9, { width: 18, color: '#9fb1d8' })];
    const mk = (x, y, label, color = PALETTE.cyan, w = 2.2) => { const b = this.rect(x, y, w, 1.5, color, { d: 0.5 }); this.text(label, x, y, 0.9, { width: w - 0.3, color: '#0a0f1c', z: 1 }); return b; };
    this.btns = {
      pm: mk(5, 3.0, '−'), pp: mk(8.2, 3.0, '+'),
      cm: mk(5, 1.4, '−'), cp: mk(8.2, 1.4, '+'),
      go: mk(6.6, -1.9, 'OPEN', PALETTE.amber, 5.2),
    };
    this.state = 'plan';
    this.refresh();
    this.hud.hint('Pick a price and how many cups to make (↑↓ price, ←→ cups, or click the buttons), then press Enter to open for the day · hot days bring more customers · 10 days');
  }

  refresh() {
    const w = this.days[Math.min(this.day, DAYS - 1)];
    this.setText(this.lines[0], `Day ${Math.min(this.day + 1, DAYS)} of ${DAYS}  ·  ${w.name}`, '#ffc861');
    this.setText(this.lines[1], `Money: ${dollars(this.money)}`);
    this.setText(this.lines[2], `Price per cup: ${this.price}c`, '#7bffb0');
    this.setText(this.lines[3], `Cups to make: ${this.cups}  (each costs ${CUP_COST}c)`, '#6ee7ff');
  }

  open() {
    const w = this.days[this.day];
    const r = runDay({ price: this.price, cups: this.cups, mult: w.mult, money: this.money });
    this.money = r.money; this.day++;
    this.setText(this.report[0], `You made ${r.made} cups and sold ${r.sold}.`, '#9fb1d8');
    this.setText(this.report[1], `${r.profit >= 0 ? 'Profit' : 'Loss'}: ${dollars(Math.abs(r.profit))}`, r.profit >= 0 ? '#7bffb0' : '#ff5f6d');
    this.audio[r.profit >= 0 ? 'good' : 'bad']();
    this.score = Math.round(this.money / 100);
    if (this.day >= DAYS || this.money < CUP_COST) { this.audio.win(); this.end(this.score, `You finished with ${dollars(this.money)}.`); return; }
    this.refresh();
  }

  update(dt) {
    let dirty = false;
    const step = (key, fn) => { if (fn) { dirty = true; this.audio.blip(key); } };
    if (this.input.hit('ArrowUp', 'KeyW')) { this.price = Math.min(110, this.price + 5); step(3, true); }
    if (this.input.hit('ArrowDown', 'KeyS')) { this.price = Math.max(10, this.price - 5); step(2, true); }
    if (this.input.hit('ArrowRight', 'KeyD')) { this.cups = Math.min(100, this.cups + 5); step(3, true); }
    if (this.input.hit('ArrowLeft', 'KeyA')) { this.cups = Math.max(0, this.cups - 5); step(2, true); }
    if (this.clickedNow()) {
      const h = this.pickAt(Object.values(this.btns));
      if (h) {
        const k = Object.keys(this.btns).find((n) => this.btns[n] === h.object);
        if (k === 'pm') this.price = Math.max(10, this.price - 5);
        if (k === 'pp') this.price = Math.min(110, this.price + 5);
        if (k === 'cm') this.cups = Math.max(0, this.cups - 5);
        if (k === 'cp') this.cups = Math.min(100, this.cups + 5);
        if (k === 'go') { this.open(); return; }
        dirty = true; this.audio.blip(4);
      }
    }
    if (this.input.hit('Enter', 'Space')) { this.open(); return; }
    if (dirty) this.refresh();
    this.fx(dt);
    this.stat('Day', Math.min(this.day + 1, DAYS));
    this.stat('Money', dollars(this.money));
  }
}
