import { Flat, PALETTE } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

export const INGREDIENTS = [
  { id: 'bun', name: 'Bun', colour: 0xd9a05a }, { id: 'patty', name: 'Patty', colour: 0x6a3a1a }, { id: 'cheese', name: 'Cheese', colour: 0xffd23a },
  { id: 'lettuce', name: 'Lettuce', colour: 0x4ad15a }, { id: 'tomato', name: 'Tomato', colour: 0xe0403a }, { id: 'onion', name: 'Onion', colour: 0xd8c0f0 }, { id: 'egg', name: 'Egg', colour: 0xfff2c4 },
];
const colourOf = (id) => INGREDIENTS.find((i) => i.id === id).colour;
/** A burger order: bun, some fillings, bun. The longer you have played, the more fillings. */
export function makeOrder(served, rng = Math.random) {
  const fill = INGREDIENTS.filter((i) => i.id !== 'bun');
  const n = Math.min(5, 2 + Math.floor(served / 2));
  const out = ['bun'];
  for (let i = 0; i < n; i++) out.push(fill[Math.floor(rng() * fill.length)].id);
  out.push('bun');
  return out;
}
export const orderMatches = (order, built) => order.length === built.length && order.every((v, i) => v === built[i]);
const TIME = 75;

export default class BurgerStack extends Flat {
  start() {
    this.frame({ top: '#3a2a14', bottom: '#0f0904' });
    this.rect(-4, -6.8, 5, 0.4, 0xdddddd, { z: 0, d: 0.5 });
    this.text('ORDER', -9, 7.6, 0.8, { width: 4, color: '#ffc861' });
    this.text('YOURS', -4, 7.6, 0.8, { width: 4, color: '#9fb1d8' });
    this.bins = INGREDIENTS.map((ing, i) => {
      const b = this.rect(5 + (i % 2) * 5.2, 5.2 - Math.floor(i / 2) * 2.5, 4.6, 2.0, ing.colour, { d: 0.5 });
      b.userData = { id: ing.id };
      this.text(ing.name, b.position.x, b.position.y, 0.9, { width: 4, color: '#1a1008', z: 1 });
      return b;
    });
    this.serve = this.rect(7.6, -4.6, 5, 1.8, PALETTE.lime, { d: 0.5 });
    this.text('SERVE', 7.6, -4.6, 1.0, { width: 4, color: '#052a10', z: 1 });
    this.timeLeft = TIME; this.served = 0;
    this.slabs = []; this.orderSlabs = [];
    this.next();
    this.hud.hint('Build the burger the order shows, from the bottom up: click the ingredients in the same order, then SERVE (or Enter) · Backspace takes the top one off · 75 seconds');
  }

  next() {
    for (const s of this.orderSlabs) this.remove(s); for (const s of this.slabs) this.remove(s);
    this.orderSlabs = []; this.slabs = []; this.built = [];
    this.order = makeOrder(this.served);
    this.order.forEach((id, i) => this.orderSlabs.push(this.rect(-9, -6.2 + i * 0.75, 3.4, 0.62, colourOf(id), { d: 0.4 })));
  }

  stack() {
    for (const s of this.slabs) this.remove(s);
    this.slabs = this.built.map((id, i) => this.rect(-4, -6.2 + i * 0.75, 4.2, 0.62, colourOf(id), { d: 0.5 }));
  }

  serveIt() {
    if (!this.built.length) return;
    if (orderMatches(this.order, this.built)) { this.served++; this.score += 20 + this.order.length * 5; this.audio.win(); this.pop(-4, -2, PALETTE.amber, 14); }
    else { this.timeLeft -= 5; this.audio.bad(); }
    this.next();
  }

  update(dt) {
    this.timeLeft -= dt;
    if (this.clickedNow()) {
      const b = this.pickAt(this.bins);
      if (b && this.built.length < 9) { this.built.push(b.object.userData.id); this.audio.blip(3); this.stack(); }
      else if (this.pickAt([this.serve])) this.serveIt();
    }
    if (this.input.hit('Enter')) this.serveIt();
    if (this.input.hit('Backspace') && this.built.length) { this.built.pop(); this.stack(); }
    this.fx(dt);
    this.stat('Served', this.served);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 10);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `You served ${this.served} burger${this.served === 1 ? '' : 's'}.`); }
  }
}
