import { Flat, PALETTE } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

export const LADDERS = { 4: 25, 13: 46, 27: 56, 33: 49, 42: 63, 50: 69, 62: 81, 74: 92 };
export const SNAKES = { 99: 41, 95: 75, 89: 53, 70: 36, 64: 60, 48: 11, 34: 7, 21: 2 };

/** Where a token stands after landing on square n: ladders go up, snakes go down. */
export const resolve = (n) => LADDERS[n] ?? SNAKES[n] ?? n;
/** Board position of square n (1..100): rows run left to right, then right to left, from the bottom. */
export function squareXY(n) {
  const i = n - 1; const row = Math.floor(i / 10); const col = i % 10;
  const c = row % 2 === 0 ? col : 9 - col;
  return [(c - 4.5) * 1.5 - 3, (row - 4.5) * 1.5 + 0.5];
}

export default class SnakesLadders extends Flat {
  start() {
    this.frame({ top: '#1a3a2a', bottom: '#05120a' });
    for (let n = 1; n <= 100; n++) {
      const [x, y] = squareXY(n);
      const m = this.rect(x, y, 1.5, 1.4, (Math.floor((n - 1) / 10) + (n - 1) % 10) % 2 ? 0x2f5a44 : 0x264a38, { z: -0.3, d: 0.2, shine: 0.1 });
      this.text(String(n), x, y + 0.2, 0.7, { width: 1.0, color: '#9fb1d8', z: 0.0 });
    }
    const link = (a, b, col) => {
      const [x1, y1] = squareXY(a); const [x2, y2] = squareXY(b);
      const len = Math.hypot(x2 - x1, y2 - y1);
      const r = this.rect((x1 + x2) / 2, (y1 + y2) / 2, len, 0.22, col, { z: 0.1, d: 0.2, shine: 0.5 });
      r.rotation.z = Math.atan2(y2 - y1, x2 - x1);
    };
    Object.entries(LADDERS).forEach(([a, b]) => link(Number(a), b, PALETTE.lime));
    Object.entries(SNAKES).forEach(([a, b]) => link(Number(a), b, PALETTE.red));
    this.pos = [0, 0];
    this.tokens = [this.disc(0, 0, 0.42, PALETTE.cyan, { z: 0.5 }), this.disc(0, 0, 0.42, PALETTE.pink, { z: 0.5 })];
    this.place(0); this.place(1);
    this.dice = this.text('', 8.6, 3, 3, { width: 3, color: '#ffffff' });
    this.rollBtn = this.rect(8.6, -0.5, 4, 1.8, PALETTE.amber, { d: 0.5 });
    this.text('ROLL', 8.6, -0.5, 1, { width: 3, color: '#2a1a00', z: 1 });
    this.info = this.text('Your turn', 8.6, 6, 0.8, { width: 5, color: '#ffc861' });
    this.turn = 0; this.turns = 0; this.moveLeft = 0; this.timer = 0;
    this.state = 'wait';
    this.hud.hint('Roll the dice (click ROLL or press Space) and race the computer to 100 · green lines are ladders, red lines are snakes');
  }

  place(who) {
    const n = this.pos[who];
    const [x, y] = n ? squareXY(n) : [-9.75, -7.6];
    this.tokens[who].position.set(x + (who ? 0.28 : -0.28), y, 0.5);
  }

  roll() {
    if (this.state !== 'wait') return;
    this.roll_ = randInt(1, 6);
    this.setText(this.dice, String(this.roll_));
    this.audio.thud();
    this.moveLeft = this.roll_; this.state = 'move'; this.timer = 0;
    if (this.turn === 0) this.turns++;
  }

  update(dt) {
    if (this.state === 'wait') {
      if (this.turn === 0) { if (this.input.hit('Space') || (this.clickedNow() && this.pickAt([this.rollBtn]))) this.roll(); }
      else { this.timer += dt; if (this.timer > 0.9) this.roll(); }
    } else if (this.state === 'move') {
      this.timer += dt;
      if (this.timer > 0.18) {
        this.timer = 0;
        if (this.moveLeft > 0) {
          if (this.pos[this.turn] + 1 <= 100) this.pos[this.turn]++;
          this.moveLeft--; this.place(this.turn); this.audio.blip(2);
        } else {
          const here = this.pos[this.turn]; const there = resolve(here);
          if (there !== here) { this.pos[this.turn] = there; this.place(this.turn); this.audio.blip(there > here ? 12 : 0); this.hud.toast(there > here ? 'A ladder!' : 'A snake!', 700); }
          if (this.pos[this.turn] >= 100) {
            const won = this.turn === 0;
            this.audio[won ? 'win' : 'lose']();
            this.end(won ? Math.max(100, 300 - this.turns * 4) : 30 + Math.floor(this.pos[0] / 4), won ? `You got home in ${this.turns} turns.` : 'The computer got home first.');
            return;
          }
          this.turn = 1 - this.turn; this.state = 'wait'; this.timer = 0;
          this.setText(this.info, this.turn ? 'Computer...' : 'Your turn', '#ffc861');
        }
      }
    }
    this.fx(dt);
    this.stat('You', this.pos[0]);
    this.stat('Computer', this.pos[1]);
    this.stat('Turns', this.turns);
  }
}
