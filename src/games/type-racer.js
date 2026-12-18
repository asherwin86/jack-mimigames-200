import { Flat, PALETTE } from '../engine/Flat.js';
import { shuffle } from '../engine/utils.js';

export const SENTENCES = [
  'the quick brown fox jumps over the lazy dog', 'a good game is always worth playing twice', 'pack my box with five dozen liquor jugs',
  'slow and steady wins the race every time', 'bright stars shine over the quiet mountain lake', 'never stop learning because life never stops teaching',
  'the little robot hummed a tune as it worked', 'jump high and land softly on both feet', 'three green frogs sat on a floating log',
  'cold winds blow across the wide open sea', 'a tiny seed grows into a mighty tree', 'every journey starts with a single step',
];

/** Words per minute for a count of correct characters over some seconds (five characters is a word). */
export const wpm = (chars, seconds) => (seconds > 0 ? Math.round((chars / 5) / (seconds / 60)) : 0);

const TIME = 60;

export default class TypeRacer extends Flat {
  start() {
    this.frame({ top: '#102a2a', bottom: '#030a0a' });
    this.deck = shuffle([...SENTENCES]);
    this.line = this.text('', 0, 3, 1.4, { width: 21, color: '#9fb1d8' });
    this.done = this.text('', 0, 0.5, 1.4, { width: 21, color: '#7bffb0' });
    this.car = this.rect(-10, -5, 1.6, 0.9, PALETTE.red);
    this.rect(0, -6, 21, 0.2, 0x3a4a5a, { z: -0.3 });
    this.timeLeft = TIME;
    this.chars = 0;
    this.errors = 0;
    this.sentences = 0;
    this.nextSentence();
    this.hud.hint('Type the sentence exactly as shown · only the right key moves you on · 60 seconds');
  }

  nextSentence() {
    this.target = this.deck.pop() || SENTENCES[0];
    this.pos = 0;
    this.setText(this.line, this.target, '#9fb1d8');
    this.setText(this.done, '', '#7bffb0');
  }

  update(dt) {
    this.timeLeft -= dt;
    const want = this.target[this.pos];
    for (let c = 65; c < 91; c++) {
      if (!this.input.hit(`Key${String.fromCharCode(c)}`)) continue;
      if (String.fromCharCode(c).toLowerCase() === want) { this.pos++; this.chars++; this.audio.blip(Math.min(12, this.pos % 12)); } else { this.errors++; this.audio.bad(); }
    }
    if (this.input.hit('Space') && want === ' ') { this.pos++; this.chars++; this.audio.blip(2); } else if (this.input.hit('Space') && want !== ' ') { this.errors++; this.audio.bad(); }
    this.setText(this.done, this.target.slice(0, this.pos), '#7bffb0');
    if (this.pos >= this.target.length) { this.sentences++; this.score += this.target.length; this.audio.good(); this.nextSentence(); }
    this.car.position.x = -10 + (this.pos / this.target.length) * 20;
    this.fx(dt);
    const elapsed = TIME - this.timeLeft;
    this.stat('WPM', wpm(this.chars, elapsed));
    this.stat('Errors', this.errors);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 10);
    if (this.timeLeft <= 0) {
      const acc = this.chars + this.errors ? this.chars / (this.chars + this.errors) : 1;
      const w = Math.round(wpm(this.chars, TIME) * acc);
      this.audio.win(); this.end(w, `${wpm(this.chars, TIME)} words a minute at ${Math.round(acc * 100)}% accuracy.`);
    }
  }
}
