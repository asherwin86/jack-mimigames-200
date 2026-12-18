import { Flat, PALETTE } from '../engine/Flat.js';
import { newDeck, cardText, cardColour } from './higher-lower.js';

/** Jacks or better: [multiplier, name] for five { rank 1..13, suit } cards. */
export function evalPoker(cards) {
  const ranks = cards.map((c) => c.rank).sort((a, b) => a - b);
  const flush = cards.every((c) => c.suit === cards[0].suit);
  const counts = {};
  for (const r of ranks) counts[r] = (counts[r] || 0) + 1;
  const groups = Object.values(counts).sort((a, b) => b - a);
  const distinct = new Set(ranks).size === 5;
  const straight = distinct && (ranks[4] - ranks[0] === 4 || ranks.join() === '1,10,11,12,13');
  const royal = ranks.join() === '1,10,11,12,13';
  if (straight && flush) return royal ? [250, 'Royal flush'] : [50, 'Straight flush'];
  if (groups[0] === 4) return [25, 'Four of a kind'];
  if (groups[0] === 3 && groups[1] === 2) return [9, 'Full house'];
  if (flush) return [6, 'Flush'];
  if (straight) return [4, 'Straight'];
  if (groups[0] === 3) return [3, 'Three of a kind'];
  if (groups[0] === 2 && groups[1] === 2) return [2, 'Two pair'];
  if (groups[0] === 2) {
    const pairRank = Number(Object.keys(counts).find((r) => counts[r] === 2));
    if (pairRank === 1 || pairRank >= 11) return [1, 'Jacks or better'];
  }
  return [0, 'No win'];
}

const BET = 5;
const HANDS = 10;

export default class VideoPoker extends Flat {
  start() {
    this.frame({ top: '#102a4a', bottom: '#030a14' });
    this.cards = [0, 1, 2, 3, 4].map((i) => {
      const m = this.rect(-8.8 + i * 4.4, 2.2, 3.6, 5.2, 0xf2f6ff, { d: 0.6, shine: 0.25 });
      m.userData = { i, held: false, label: this.text('', m.position.x, m.position.y, 2, { width: 3.4 }), tag: this.text('', m.position.x, m.position.y - 3.4, 0.8, { width: 3, color: '#7bffb0' }) };
      return m;
    });
    this.btn = this.rect(0, -5.4, 8, 2, PALETTE.lime, { d: 0.5 });
    this.btnText = this.text('DEAL', 0, -5.4, 1.1, { width: 6, color: '#06220f', z: 1 });
    this.info = this.text('', 0, 7, 1, { width: 18, color: '#ffc861' });
    this.text('Pair of jacks+ 1 · Two pair 2 · Three 3 · Straight 4 · Flush 6 · Full house 9 · Four 25 · Straight flush 50 · Royal 250', 0, -7.6, 0.65, { width: 22, color: '#9fb1d8' });
    this.cash = 50;
    this.hand = 0;
    this.state = 'bet';
    this.hud.hint(`Deal, hold the cards you like, draw · each hand costs ${BET} · ten hands, your score is your cash at the end`);
    this.setText(this.info, 'Click DEAL (or press Space)');
  }

  deal() {
    this.deck = newDeck();
    this.hand++;
    this.cash -= BET;
    this.held = [false, false, false, false, false];
    this.hold = this.deck.splice(0, 5);
    this.state = 'hold';
    this.paint();
    this.setText(this.btnText, 'DRAW');
    this.setText(this.info, 'Click the cards to hold, then DRAW');
    this.audio.thud();
  }

  paint() {
    this.cards.forEach((m, i) => {
      const c = this.hold[i];
      this.setText(m.userData.label, c ? cardText(c) : '', c ? cardColour(c) : '#000');
      this.setText(m.userData.tag, this.held[i] ? 'HELD' : '');
      m.material.color.set(this.held[i] ? PALETTE.cyan : 0xf2f6ff); m.material.emissive.set(m.material.color);
    });
  }

  draw() {
    for (let i = 0; i < 5; i++) if (!this.held[i]) this.hold[i] = this.deck.pop();
    const [mult, name] = evalPoker(this.hold);
    const win = mult * BET;
    this.cash += win;
    this.state = 'bet';
    this.held = [false, false, false, false, false];
    this.paint();
    this.setText(this.info, `${name}${win ? `: +${win}` : ''}`, win ? '#7bffb0' : '#ff5f6d');
    win ? this.audio.win() : this.audio.bad();
    this.setText(this.btnText, 'DEAL');
    if (this.hand >= HANDS || this.cash < BET) this.end(this.cash, `You finished with ${this.cash}.`);
  }

  update(dt) {
    if (this.state === 'hold' && this.clickedNow()) {
      const hit = this.pickAt(this.cards);
      if (hit) { const i = hit.object.userData.i; this.held[i] = !this.held[i]; this.paint(); return; }
    }
    const press = this.input.hit('Space', 'Enter') || (this.clickedNow() && this.pickAt([this.btn]));
    if (press) { if (this.state === 'bet') this.deal(); else this.draw(); }
    this.fx(dt);
    this.stat('Hand', `${Math.min(this.hand, HANDS)}/${HANDS}`);
    this.stat('Cash', this.cash);
  }
}
