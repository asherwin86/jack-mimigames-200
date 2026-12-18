import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';

const COLS = 8;
const ROWS = 5;
export const NOTES = [523.25, 440, 392, 329.63, 261.63];       // C5 A4 G4 E4 C4: a pentatonic-ish set that always sounds fine

export default class MusicPad extends Flat {
  start() {
    this.frame({ top: '#1a1038', bottom: '#050210' });
    this.on = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
    this.cells = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const m = this.rect(-8.4 + c * 2.4, 5 - r * 2.5, 2.1, 2.1, 0x2a2f55, { d: 0.4, shine: 0.1 });
      m.userData = { r, c };
      this.cells.push(m);
    }
    this.head = this.rect(-8.4, -0.4, 2.3, 13, PALETTE.white, { z: 0.5, shine: 0.1 });
    this.head.material.transparent = true; this.head.material.opacity = 0.18;
    this.step = 0;
    this.tempo = 5;
    this.clock = 0;
    this.hud.hint('Click squares to switch notes on and off · the line plays each column in turn · ↑ / ↓ change the speed · C clears');
  }

  count() { return this.on.flat().filter(Boolean).length; }

  paint() {
    for (const m of this.cells) {
      const { r, c } = m.userData;
      const col = this.on[r][c] ? [PALETTE.pink, PALETTE.amber, PALETTE.lime, PALETTE.cyan, PALETTE.violet][r] : (c % 2 ? 0x2a2f55 : 0x242848);
      m.material.color.set(col); m.material.emissive.set(col); m.material.emissiveIntensity = this.on[r][c] ? 0.7 : 0.1;
    }
  }

  update(dt) {
    if (this.clickedNow()) {
      const hit = this.pickAt(this.cells);
      if (hit) { const { r, c } = hit.object.userData; this.on[r][c] = !this.on[r][c]; if (this.on[r][c]) this.audio.tone(NOTES[r], 0.18, { type: 'triangle', gain: 0.1 }); this.paint(); }
    }
    if (this.input.hit('ArrowUp')) this.tempo = Math.min(10, this.tempo + 1);
    if (this.input.hit('ArrowDown')) this.tempo = Math.max(2, this.tempo - 1);
    if (this.input.hit('KeyC')) { this.on = Array.from({ length: ROWS }, () => Array(COLS).fill(false)); this.paint(); }
    this.clock += dt * this.tempo;
    if (this.clock >= 1) {
      this.clock -= 1;
      this.step = (this.step + 1) % COLS;
      for (let r = 0; r < ROWS; r++) if (this.on[r][this.step]) this.audio.tone(NOTES[r], 0.22, { type: 'triangle', gain: 0.09 });
    }
    this.head.position.x = -8.4 + this.step * 2.4;
    this.fx(dt);
    this.stat('Notes', this.count());
    this.stat('Speed', this.tempo);
  }
}
