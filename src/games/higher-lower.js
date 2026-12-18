import { Flat, PALETTE } from '../engine/Flat.js';
import { shuffle } from '../engine/utils.js';

export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
/** A fresh shuffled deck of { rank 1..13, suit 0..3 }. */
export const newDeck = (rng = Math.random) => shuffle(SUITS.flatMap((_, s) => RANKS.map((__, r) => ({ rank: r + 1, suit: s }))), rng);
export const cardText = (c) => `${RANKS[c.rank - 1]}${SUITS[c.suit]}`;
export const cardColour = (c) => (c.suit === 1 || c.suit === 2 ? '#d63a4a' : '#1b2233');

/** 1 if the guess was right, 0 for a tie (nothing happens), -1 if wrong. */
export function judge(prev, next, guessHigher) {
  if (next.rank === prev.rank) return 0;
  return (next.rank > prev.rank) === guessHigher ? 1 : -1;
}

export default class HigherLower extends Flat {
  start() {
    this.frame({ top: '#143324', bottom: '#04100a' });
    this.deck = newDeck();
    this.cardBox = this.rect(-3, 2.5, 5, 7, 0xf2f6ff, { d: 0.6, shine: 0.25 });
    this.cardLabel = this.text('', -3, 2.5, 3, { width: 4.6 });
    this.nextBox = this.rect(4, 2.5, 5, 7, 0x2a5a8a, { d: 0.6, shine: 0.25 });
    this.nextLabel = this.text('?', 4, 2.5, 3, { width: 4.6, color: '#ffffff' });
    this.up = this.rect(-3.2, -5.4, 5.6, 1.9, PALETTE.lime, { d: 0.5 });
    this.down = this.rect(3.2, -5.4, 5.6, 1.9, PALETTE.pink, { d: 0.5 });
    this.text('HIGHER', -3.2, -5.4, 1, { width: 4.6, color: '#06220f', z: 1 });
    this.text('LOWER', 3.2, -5.4, 1, { width: 4.6, color: '#2a0612', z: 1 });
    this.lives = 3;
    this.streak = 0;
    this.best = 0;
    this.pauseT = 0;
    this.cur = this.deck.pop();
    this.show(this.cur);
    this.hud.hint('Will the next card be higher or lower? Click a button (or press ↑ / ↓) · three wrong guesses and it is over');
  }

  show(card) { this.setText(this.cardLabel, cardText(card), cardColour(card)); }

  guess(higher) {
    if (this.pauseT > 0) return;
    if (!this.deck.length) this.deck = newDeck();
    const next = this.deck.pop();
    this.setText(this.nextLabel, cardText(next), cardColour(next));
    this.nextBox.material.color.set(0xf2f6ff); this.nextBox.material.emissive.set(0xf2f6ff);
    const r = judge(this.cur, next, higher);
    if (r > 0) { this.streak++; this.best = Math.max(this.best, this.streak); this.score += 10 * this.streak; this.audio.good(); }
    else if (r < 0) { this.lives--; this.streak = 0; this.audio.bad(); }
    this.pending = next;
    this.pauseT = 0.9;
  }

  update(dt) {
    if (this.pauseT > 0) {
      this.pauseT -= dt;
      if (this.pauseT <= 0) {
        if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `Your best streak was ${this.best}.`); return; }
        this.cur = this.pending; this.show(this.cur);
        this.setText(this.nextLabel, '?', '#ffffff'); this.nextBox.material.color.set(0x2a5a8a); this.nextBox.material.emissive.set(0x2a5a8a);
      }
    } else {
      if (this.input.hit('ArrowUp', 'KeyW')) this.guess(true);
      else if (this.input.hit('ArrowDown', 'KeyS')) this.guess(false);
      else if (this.clickedNow()) {
        const hit = this.pickAt([this.up, this.down]);
        if (hit) this.guess(hit.object === this.up);
      }
    }
    this.fx(dt);
    this.stat('Streak', this.streak);
    this.stat('Lives', this.lives, this.lives === 1);
    this.stat('Score', this.score);
  }
}
