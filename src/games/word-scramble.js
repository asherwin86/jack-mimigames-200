import { Flat, PALETTE } from '../engine/Flat.js';
import { shuffle, pick } from '../engine/utils.js';

export const WORDS = ['table', 'planet', 'garden', 'rocket', 'castle', 'window', 'pirate', 'jungle', 'bridge', 'dragon', 'silver', 'guitar', 'island', 'wizard', 'rabbit',
  'orange', 'purple', 'summer', 'winter', 'forest', 'basket', 'candle', 'market', 'monkey', 'pencil', 'turtle', 'cheese', 'bubble', 'button', 'mirror', 'ocean', 'cloud',
  'tiger', 'river', 'stone', 'happy', 'music', 'pizza', 'robot', 'horse', 'train', 'beach', 'flame', 'ghost', 'lemon', 'mouse', 'night', 'piano', 'queen', 'smile', 'storm'];

/** Shuffles a word until it is not the word itself. */
export function scramble(word, rng = Math.random) {
  let out = word;
  for (let i = 0; i < 20 && out === word; i++) out = shuffle(word.split(''), rng).join('');
  return out;
}

const TIME = 90;

export default class WordScramble extends Flat {
  start() {
    this.frame({ top: '#2a1d3f', bottom: '#09050f' });
    this.view = this.text('', 0, 3.5, 3, { width: 20, color: '#ffc861' });
    this.entry = this.text('', 0, -1.5, 3, { width: 20, color: '#7bffb0' });
    this.help = this.text('Backspace deletes · Space skips (-5 s)', 0, -6, 0.8, { width: 16, color: '#9fb1d8' });
    this.timeLeft = TIME;
    this.solved = 0;
    this.typed = '';
    this.deck = shuffle([...WORDS]);
    this.next();
    this.hud.hint('Unscramble the word by typing it · a wrong word costs 3 seconds · 90 seconds in all');
  }

  next() {
    this.word = this.deck.pop() || pick(WORDS);
    this.typed = '';
    this.setText(this.view, scramble(this.word).toUpperCase().split('').join(' '), '#ffc861');
    this.setText(this.entry, '_', '#7bffb0');
  }

  update(dt) {
    this.timeLeft -= dt;
    for (let c = 65; c < 91; c++) {
      if (this.input.hit(`Key${String.fromCharCode(c)}`) && this.typed.length < this.word.length) this.typed += String.fromCharCode(c).toLowerCase();
    }
    if (this.input.hit('Backspace')) this.typed = this.typed.slice(0, -1);
    if (this.input.hit('Space')) { this.timeLeft -= 5; this.audio.bad(); this.next(); }
    this.setText(this.entry, this.typed ? this.typed.toUpperCase().split('').join(' ') : '_', '#7bffb0');
    if (this.typed.length === this.word.length) {
      if (this.typed === this.word) {
        this.solved++; this.score += this.word.length * 10; this.audio.good(); this.pop(0, -1.5, PALETTE.lime, 16); this.next();
      } else { this.timeLeft -= 3; this.audio.bad(); this.hud.toast('-3 s', 500); this.typed = ''; }
    }
    this.fx(dt);
    this.stat('Solved', this.solved);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 15);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `You unscrambled ${this.solved} words.`); }
  }
}
