import { Flat, PALETTE } from '../engine/Flat.js';
import { pick, randInt } from '../engine/utils.js';

export const WIRE_COLOURS = [
  { name: 'red', hex: 0xff5f6d }, { name: 'blue', hex: 0x5b8cff }, { name: 'green', hex: 0x7bffb0 }, { name: 'yellow', hex: 0xffc861 },
];

/** A bomb: some wires, a rule, and the one wire that answers it. */
export function makeBomb(rng = Math.random) {
  for (;;) {
    const n = 4 + Math.floor(rng() * 3);
    const wires = Array.from({ length: n }, () => Math.floor(rng() * 4));
    const kind = Math.floor(rng() * 4);
    let answer = -1; let rule = '';
    if (kind === 0) { rule = 'Cut the first wire that is NOT red.'; answer = wires.findIndex((w) => w !== 0); }
    else if (kind === 1) {
      rule = 'Cut the only blue wire.';
      const idx = wires.map((w, i) => (w === 1 ? i : -1)).filter((i) => i >= 0);
      answer = idx.length === 1 ? idx[0] : -1;
    } else if (kind === 2) { rule = 'Cut the third wire from the left.'; answer = 2; }
    else {
      rule = 'Cut the left-most wire whose colour appears exactly twice.';
      answer = wires.findIndex((w) => wires.filter((x) => x === w).length === 2);
    }
    if (answer >= 0) return { wires, rule, answer };
  }
}

export default class WireCut extends Flat {
  start() {
    this.frame({ top: '#2a1a1a', bottom: '#0a0505' });
    this.timerText = this.text('', 0, 6.6, 2, { width: 6, color: '#ff5f6d' });
    this.ruleText = this.text('', 0, 4.2, 1.0, { width: 20, color: '#ffc861' });
    this.rect(0, -1.5, 19, 8, 0x2a2f3a, { z: -0.2, d: 0.4 });
    this.wires = [];
    this.lives = 3;
    this.defused = 0;
    this.deal();
    this.hud.hint('Read the rule, then click the one wire it describes · a wrong cut or running out of time costs a life');
  }

  deal() {
    for (const w of this.wires) this.remove(w);
    this.wires = [];
    this.bomb = makeBomb();
    this.fuse = Math.max(6, 14 - this.defused * 0.6);
    const n = this.bomb.wires.length;
    this.bomb.wires.forEach((c, i) => {
      const x = (i - (n - 1) / 2) * 2.6;
      const w = this.rect(x, -1.5, 0.7, 6, WIRE_COLOURS[c].hex, { d: 0.5 });
      w.userData = { i };
      this.wires.push(w);
    });
    this.setText(this.ruleText, this.bomb.rule, '#ffc861');
  }

  update(dt) {
    this.fuse -= dt;
    this.setText(this.timerText, Math.max(0, this.fuse).toFixed(1), this.fuse < 3 ? '#ff5f6d' : '#ffc861');
    if (this.clickedNow()) {
      const hit = this.pickAt(this.wires);
      if (hit) {
        if (hit.object.userData.i === this.bomb.answer) { this.defused++; this.score += 100 + Math.floor(this.fuse * 5); this.audio.win(); this.pop(hit.object.position.x, 0, PALETTE.lime, 18); this.deal(); }
        else this.boom('Wrong wire!');
      }
    }
    if (this.fuse <= 0) this.boom('Time ran out!');
    this.fx(dt);
    this.stat('Defused', this.defused);
    this.stat('Lives', this.lives, this.lives === 1);
    this.stat('Score', this.score);
  }

  boom(why) {
    this.lives--; this.audio.boom(); this.hud.toast(why, 900);
    if (this.lives <= 0) { this.end(this.score, `You defused ${this.defused} bomb${this.defused === 1 ? '' : 's'}.`); return; }
    this.deal();
  }
}
