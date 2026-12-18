import { Flat, PALETTE } from '../engine/Flat.js';
import { pick, shuffle } from '../engine/utils.js';

export const SYMBOLS = [{ s: '★', prize: 10 }, { s: '♥', prize: 20 }, { s: '♦', prize: 50 }, { s: '♣', prize: 100 }, { s: '7', prize: 500 }];
/** Six symbols for a card: with `win` three match (symbol index given), otherwise no symbol appears three times. */
export function dealCard(winSymbol = -1, rng = Math.random) {
  if (winSymbol >= 0) {
    const others = SYMBOLS.map((_, i) => i).filter((i) => i !== winSymbol);
    for (;;) {
      const out = [winSymbol, winSymbol, winSymbol];
      while (out.length < 6) out.push(others[Math.floor(rng() * others.length)]);
      if (others.every((o) => out.filter((v) => v === o).length < 3)) return shuffle(out, rng);
    }
  }
  for (;;) {
    const out = Array.from({ length: 6 }, () => Math.floor(rng() * SYMBOLS.length));
    if (SYMBOLS.every((_, i) => out.filter((v) => v === i).length < 3)) return out;
  }
}
/** The prize on a finished card (0 if none). */
export function prizeOf(card) {
  for (let i = 0; i < SYMBOLS.length; i++) if (card.filter((v) => v === i).length >= 3) return SYMBOLS[i].prize;
  return 0;
}

const CARDS = 10;

export default class ScratchCards extends Flat {
  start() {
    this.frame({ top: '#3a2a1a', bottom: '#0d0805' });
    this.n = 0;
    this.cells = [];
    this.msg = this.text('', 0, 6.8, 1.1, { width: 18, color: '#ffc861' });
    this.next = this.rect(0, -6.6, 8, 1.8, PALETTE.lime, { d: 0.5 });
    this.nextText = this.text('NEXT CARD', 0, -6.6, 1, { width: 6, color: '#06220f', z: 1 });
    this.next.visible = false; this.nextText.visible = false;
    this.newCard();
    this.hud.hint('Click the silver squares to scratch them · match three symbols to win that prize · ten cards');
  }

  newCard() {
    for (const c of this.cells) this.remove(c);
    this.cells = [];
    this.n++;
    const win = Math.random() < 0.4 ? pick([0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 4]) : -1;
    this.card = dealCard(win);
    this.card.forEach((sym, i) => {
      const c = i % 3; const r = (i / 3) | 0;
      const m = this.rect(-5 + c * 5, 2.6 - r * 4.6, 4.4, 4, 0xb8c4d8, { d: 0.6, shine: 0.3 });
      m.userData = { i, label: this.text(SYMBOLS[sym].s, m.position.x, m.position.y, 2.6, { width: 3, color: '#ffc861' }), open: false };
      m.userData.label.visible = false;
      this.cells.push(m);
    });
    this.done = false;
    this.next.visible = false; this.nextText.visible = false;
    this.setText(this.msg, `Card ${this.n} of ${CARDS}: scratch the squares`);
  }

  update(dt) {
    if (this.clickedNow()) {
      const hit = this.pickAt(this.cells);
      if (hit && !hit.object.userData.open && !this.done) {
        hit.object.userData.open = true;
        hit.object.userData.label.visible = true;
        hit.object.material.color.set(0x2a3a5c); hit.object.material.emissive.set(0x2a3a5c);
        this.audio.blip(3);
        if (this.cells.every((c) => c.userData.open)) {
          const p = prizeOf(this.card);
          this.done = true; this.score += p;
          this.setText(this.msg, p ? `Three alike! +${p}` : 'No match this time', p ? '#7bffb0' : '#ff5f6d');
          p ? this.audio.win() : this.audio.bad();
          if (this.n >= CARDS) { this.end(this.score, `You won ${this.score} from ${CARDS} cards.`); return; }
          this.next.visible = true; this.nextText.visible = true;
        }
      } else if (this.done && this.pickAt([this.next])) this.newCard();
    }
    if (this.done && this.input.hit('Space', 'Enter')) this.newCard();
    this.fx(dt);
    this.stat('Card', `${this.n}/${CARDS}`);
    this.stat('Won', this.score);
  }
}
