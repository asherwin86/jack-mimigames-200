import { Flat, PALETTE } from '../engine/Flat.js';
import { shuffle, pick } from '../engine/utils.js';

export const SECRETS = ['adventure', 'keyboard', 'mountain', 'elephant', 'sandwich', 'treasure', 'umbrella', 'volcano', 'butterfly', 'chocolate', 'dinosaur', 'fireworks',
  'giraffe', 'hospital', 'invention', 'kangaroo', 'lighthouse', 'notebook', 'octopus', 'penguin', 'rainbow', 'scooter', 'telescope', 'universe', 'waterfall', 'zeppelin',
  'blanket', 'compass', 'diamond', 'engine', 'feather', 'galaxy', 'harvest', 'journey', 'lantern', 'meadow', 'orchard', 'pyramid', 'quarter', 'thunder'];

/** The word with only the guessed letters showing. */
export const masked = (word, guessed) => word.split('').map((c) => (guessed.has(c) ? c : '_')).join(' ').toUpperCase();

export default class Hangman extends Flat {
  start() {
    this.frame({ top: '#15233a', bottom: '#05080f' });
    this.parts = [];
    const dark = 0x6a7aa8;
    this.rect(-6, -2, 4, 0.4, dark); this.rect(-7.5, 1.5, 0.4, 7.2, dark); this.rect(-5, 5, 3.4, 0.4, dark); this.rect(-3.4, 4.3, 0.2, 1.4, dark);
    this.parts.push(this.disc(-3.4, 3.3, 0.75, PALETTE.amber), this.rect(-3.4, 1.7, 0.3, 2.4, PALETTE.amber), this.rect(-4.2, 2.3, 1.6, 0.25, PALETTE.amber),
      this.rect(-2.6, 2.3, 1.6, 0.25, PALETTE.amber), this.rect(-4.1, 0.1, 0.25, 1.8, PALETTE.amber), this.rect(-2.7, 0.1, 0.25, 1.8, PALETTE.amber));
    for (const p of this.parts) p.visible = false;
    this.word = this.text('', 3, 2.5, 2.2, { width: 14, color: '#ffffff' });
    this.used = this.text('', 3, -2.5, 1.0, { width: 14, color: '#9fb1d8' });
    this.deck = shuffle([...SECRETS]);
    this.solved = 0;
    this.next();
    this.hud.hint('Type letters to guess the word · six wrong guesses and the round is lost');
  }

  next() {
    this.secret = this.deck.pop() || pick(SECRETS);
    this.guessed = new Set();
    this.wrong = 0;
    for (const p of this.parts) p.visible = false;
    this.show();
  }

  show() {
    this.setText(this.word, masked(this.secret, this.guessed));
    this.setText(this.used, [...this.guessed].sort().join(' ').toUpperCase() || 'letters you have tried', '#9fb1d8');
  }

  update(dt) {
    for (let c = 97; c < 123; c++) {
      const ch = String.fromCharCode(c);
      if (!this.input.hit(`Key${ch.toUpperCase()}`) || this.guessed.has(ch)) continue;
      this.guessed.add(ch);
      if (this.secret.includes(ch)) this.audio.blip(6);
      else { this.parts[this.wrong].visible = true; this.wrong++; this.audio.bad(); }
      this.show();
    }
    if (!masked(this.secret, this.guessed).includes('_')) {
      this.solved++; this.score += 20 + (6 - this.wrong) * 10; this.audio.win(); this.pop(3, 2.5, PALETTE.lime, 24); this.next();
    }
    this.fx(dt);
    this.stat('Words', this.solved);
    this.stat('Misses', `${this.wrong}/6`, this.wrong >= 5);
    if (this.wrong >= 6) { this.audio.lose(); this.end(this.score, `The word was ${this.secret.toUpperCase()}. You solved ${this.solved}.`); }
  }
}
