import { Flat, PALETTE } from '../engine/Flat.js';

const COLS = [PALETTE.red, PALETTE.amber, PALETTE.lime, PALETTE.cyan, PALETTE.pink, 0xffffff];
const SLOTS = 4; const ROWS = 10; const CODES = 3;

/** Mastermind feedback: black = right colour in the right place, white = right colour in the wrong place. */
export function feedback(code, guess) {
  let black = 0;
  const cc = Array(COLS.length).fill(0); const gc = Array(COLS.length).fill(0);
  for (let i = 0; i < code.length; i++) { if (code[i] === guess[i]) black++; else { cc[code[i]]++; gc[guess[i]]++; } }
  let white = 0;
  for (let k = 0; k < COLS.length; k++) white += Math.min(cc[k], gc[k]);
  return { black, white };
}

export default class Mastermind extends Flat {
  start() {
    this.frame({ top: '#2a1a3a', bottom: '#0a050f' });
    this.rows = [];
    for (let r = 0; r < ROWS; r++) {
      const y = 6.8 - r * 1.55;
      const slots = Array.from({ length: SLOTS }, (_, k) => this.disc(-7.5 + k * 1.7, y, 0.55, 0x2a3350, { z: -0.1, shine: 0.15 }));
      const pegs = Array.from({ length: SLOTS }, (_, k) => this.disc(-0.2 + (k % 2) * 0.55, y + (k < 2 ? 0.3 : -0.3), 0.18, 0x2a3350, { z: -0.1, shine: 0.15 }));
      this.rows.push({ slots, pegs });
    }
    this.palette = COLS.map((c, i) => { const d = this.disc(5 + (i % 3) * 2.4, 3.6 - Math.floor(i / 3) * 2.4, 0.8, c, { z: 0.2 }); d.userData = { i }; return d; });
    this.check = this.rect(7.4, -2, 5.6, 1.7, PALETTE.amber, { d: 0.5 });
    this.text('CHECK', 7.4, -2, 1, { width: 4, color: '#2a1a00', z: 1 });
    this.info = this.text('', 7.4, 6.8, 0.9, { width: 8, color: '#ffc861' });
    this.codes = 0; this.cracked = 0;
    this.newCode();
    this.hud.hint('Crack the secret colour code: click a colour to fill the next slot, click a slot to clear it, CHECK (or Enter) to guess · dark peg = right place, white peg = right colour, wrong place');
  }

  newCode() {
    this.code = Array.from({ length: SLOTS }, () => (Math.random() * COLS.length) | 0);
    this.row = 0; this.guess = [];
    for (const r of this.rows) { r.slots.forEach((s) => { s.material.color.set(0x2a3350); s.material.emissive.set(0x2a3350); }); r.pegs.forEach((p) => { p.material.color.set(0x2a3350); p.material.emissive.set(0x2a3350); }); }
    this.setText(this.info, `Code ${this.codes + 1} of ${CODES}`);
  }

  paintRow() {
    const r = this.rows[this.row];
    r.slots.forEach((s, k) => { const c = this.guess[k] === undefined ? 0x2a3350 : COLS[this.guess[k]]; s.material.color.set(c); s.material.emissive.set(c); });
  }

  submit() {
    if (this.guess.length < SLOTS) { this.audio.bad(); return; }
    const f = feedback(this.code, this.guess);
    const r = this.rows[this.row];
    for (let k = 0; k < SLOTS; k++) { const c = k < f.black ? 0xff3355 : k < f.black + f.white ? 0xffffff : 0x2a3350; r.pegs[k].material.color.set(c); r.pegs[k].material.emissive.set(c); }
    this.audio.blip(f.black + 2);
    if (f.black === SLOTS) {
      this.cracked++; this.score += (ROWS + 1 - (this.row + 1)) * 15 + 20; this.audio.win(); this.hud.toast('Cracked it!', 800); this.codes++;
      if (this.codes >= CODES) { this.end(this.score, `You cracked ${this.cracked} codes.`); return; }
      this.newCode(); return;
    }
    this.row++; this.guess = [];
    if (this.row >= ROWS) {
      this.audio.lose(); this.codes++; this.hud.toast('Out of guesses!', 800);
      if (this.codes >= CODES) { this.end(this.score, `You cracked ${this.cracked} of ${CODES} codes.`); return; }
      this.newCode();
    }
  }

  update(dt) {
    if (this.clickedNow()) {
      const p = this.pickAt(this.palette);
      if (p && this.guess.length < SLOTS) { this.guess.push(p.object.userData.i); this.audio.blip(3); this.paintRow(); }
      else if (this.pickAt([this.check])) this.submit();
      else {
        const s = this.pickAt(this.rows[this.row].slots);
        if (s) { const k = this.rows[this.row].slots.indexOf(s.object); if (k < this.guess.length) { this.guess.splice(k, 1); this.audio.blip(1); this.paintRow(); } }
      }
    }
    if (this.input.hit('Enter')) this.submit();
    if (this.input.hit('Backspace') && this.guess.length) { this.guess.pop(); this.paintRow(); }
    this.fx(dt);
    this.stat('Guess', `${Math.min(this.row + 1, ROWS)}/${ROWS}`);
    this.stat('Cracked', this.cracked);
  }
}
