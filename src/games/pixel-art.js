import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';

const N = 16;
const SIZE = 0.62;
const X0 = -(N * SIZE) / 2;
const Y0 = 6.2;
export const SWATCHES = [0xffffff, 0xff5f6d, 0xffc861, 0xf2f27a, 0x7bffb0, 0x6ee7ff, 0x5b8cff, 0xb08cff, 0xff6ea9, 0x6b4a2a, 0x2a2f3a, null];

/** Which cell of the canvas a board point is over, or -1. */
export function cellAt(x, y) {
  const c = Math.floor((x - X0) / SIZE); const r = Math.floor((Y0 - y) / SIZE);
  return c < 0 || c >= N || r < 0 || r >= N ? -1 : r * N + c;
}

export default class PixelArt extends Flat {
  start() {
    this.frame({ top: '#1a1a2a', bottom: '#05050a' });
    this.cells = [];
    for (let i = 0; i < N * N; i++) {
      const c = i % N; const r = (i / N) | 0;
      const m = this.rect(X0 + (c + 0.5) * SIZE, Y0 - (r + 0.5) * SIZE, SIZE - 0.04, SIZE - 0.04, (c + r) % 2 ? 0x20263a : 0x1a2030, { d: 0.2, shine: 0.05, z: -0.2 });
      m.userData = { i, base: (c + r) % 2 ? 0x20263a : 0x1a2030, colour: null };
      this.cells.push(m);
    }
    this.swatches = SWATCHES.map((col, i) => {
      const s = this.rect(-8.2 + i * 1.5, -6.6, 1.2, 1.2, col === null ? 0x555555 : col, { d: 0.5 });
      s.userData = { i, col };
      if (col === null) this.text('X', s.position.x, s.position.y, 0.8, { width: 0.8, color: '#ffffff', z: 1 });
      return s;
    });
    this.pick = 1;
    this.mark = this.rect(this.swatches[1].position.x, -7.5, 1.2, 0.2, PALETTE.white);
    this.hint2 = this.text('C clears the picture', 0, -8.2 + 0.1, 0.6, { width: 8, color: '#9fb1d8' });
    this.hud.hint('Click or drag on the grid to paint · pick a colour below (the X rubs out) · C clears · it is only for fun, nothing is scored');
  }

  paint(i, col) {
    const m = this.cells[i];
    m.userData.colour = col;
    const c = col === null ? m.userData.base : col;
    m.material.color.set(c); m.material.emissive.set(c); m.material.emissiveIntensity = col === null ? 0.05 : 0.5;
  }

  update(dt) {
    const m = this.mouse();
    if (this.clickedNow()) {
      const hit = this.pickAt(this.swatches);
      if (hit) { this.pick = hit.object.userData.i; this.mark.position.x = hit.object.position.x; this.audio.blip(3); }
    }
    if (this.input.down) {
      const i = cellAt(m.x, m.y);
      if (i >= 0) { const col = SWATCHES[this.pick]; if (this.cells[i].userData.colour !== col) this.paint(i, col); }
    }
    if (this.input.hit('KeyC')) this.cells.forEach((c, i) => this.paint(i, null));
    this.fx(dt);
    this.stat('Pixels', this.cells.filter((c) => c.userData.colour !== null).length);
  }
}
