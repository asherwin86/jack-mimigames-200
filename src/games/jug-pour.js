import { Flat, PALETTE } from '../engine/Flat.js';

/** Each level: jug sizes, the amount to get into any jug, and the fewest moves (fill, empty or pour = one move). */
export const LEVELS = [
  { caps: [5, 8], target: 3, par: 2 },
  { caps: [5, 11, 3], target: 7, par: 5 },
  { caps: [3, 5], target: 4, par: 6 },
  { caps: [4, 9], target: 6, par: 8 },
  { caps: [3, 8], target: 7, par: 8 },
];
/** The fewest moves from empty jugs to some jug holding `target` (-1 if it cannot be done). */
export function fewestMoves(caps, target) {
  const key = (s) => s.join(',');
  const start = caps.map(() => 0);
  const seen = new Set([key(start)]); let frontier = [start]; let d = 0;
  while (frontier.length && d < 60) {
    const next = [];
    for (const s of frontier) {
      if (s.includes(target)) return d;
      for (let i = 0; i < caps.length; i++) {
        const opts = [];
        const f = s.slice(); f[i] = caps[i]; opts.push(f);
        const e = s.slice(); e[i] = 0; opts.push(e);
        for (let j = 0; j < caps.length; j++) if (i !== j) { const a = Math.min(s[i], caps[j] - s[j]); const t = s.slice(); t[i] -= a; t[j] += a; opts.push(t); }
        for (const t of opts) if (!seen.has(key(t))) { seen.add(key(t)); next.push(t); }
      }
    }
    frontier = next; d++;
  }
  return -1;
}
/** Pour jug i into jug j: how much moves. */
export const pourAmount = (levelState, caps, i, j) => Math.min(levelState[i], caps[j] - levelState[j]);

export default class JugPour extends Flat {
  start() {
    this.frame({ top: '#143a4a', bottom: '#041016' });
    this.level = 0; this.parts = [];
    this.msg = this.text('', 0, 7.7, 1.0, { width: 18, color: '#ffc861' });
    this.fillBtn = this.rect(-6, -6.8, 4.6, 1.5, PALETTE.cyan, { d: 0.5 }); this.text('FILL (F)', -6, -6.8, 0.9, { width: 4, color: '#0a0f1c', z: 1 });
    this.emptyBtn = this.rect(0, -6.8, 4.6, 1.5, PALETTE.pink, { d: 0.5 }); this.text('EMPTY (E)', 0, -6.8, 0.9, { width: 4, color: '#0a0f1c', z: 1 });
    this.resetBtn = this.rect(6, -6.8, 4.6, 1.5, 0x56607a, { d: 0.5 }); this.text('RESET (R)', 6, -6.8, 0.9, { width: 4, color: '#ffffff', z: 1 });
    this.begin();
    this.hud.hint('Get exactly the amount shown into any jug · click a jug to pick it up, then click FILL, EMPTY, or another jug to pour into it · the jugs have no markings, only their size');
  }

  begin() {
    for (const p of this.parts) this.remove(p);
    this.parts = []; this.jugs = []; this.waters = []; this.labels = [];
    const L = LEVELS[this.level];
    this.caps = L.caps; this.amount = L.caps.map(() => 0); this.moves = 0; this.sel = -1;
    const unit = Math.min(1.0, 9 / Math.max(...L.caps));
    this.unit = unit;
    const n = L.caps.length; const gap = 4.6;
    L.caps.forEach((c, i) => {
      const x = (i - (n - 1) / 2) * gap; const h = c * unit;
      const j = this.rect(x, -4.6 + h / 2, 2.8, h + 0.1, 0x3a4a6a, { z: 0, d: 0.5, shine: 0.1 }); j.userData = { i };
      const w = this.rect(x, -4.6, 2.5, 0.01, 0x3a8aff, { z: 0.5, d: 0.3, shine: 0.5 });
      const lab = this.text('', x, -4.6 + h + 0.8, 0.9, { width: 3.4, color: '#ffffff' });
      this.jugs.push(j); this.waters.push(w); this.labels.push(lab); this.parts.push(j, w, lab);
    });
    this.refresh();
  }

  refresh() {
    const L = LEVELS[this.level];
    this.setText(this.msg, `Level ${this.level + 1} of ${LEVELS.length}  ·  make ${L.target}  ·  moves: ${this.moves}  (best: ${L.par})`);
    this.amount.forEach((a, i) => {
      const h = Math.max(0.01, a * this.unit); this.waters[i].scale.y = h / 0.01; this.waters[i].position.y = -4.6 + h / 2;
      this.setText(this.labels[i], `${a} / ${this.caps[i]}`, a === L.target ? '#7bffb0' : '#ffffff');
      const col = i === this.sel ? PALETTE.amber : 0x3a4a6a; this.jugs[i].material.color.set(col); this.jugs[i].material.emissive.set(col);
    });
  }

  act(kind, i, j) {
    if (kind === 'fill') this.amount[i] = this.caps[i];
    else if (kind === 'empty') this.amount[i] = 0;
    else { const a = pourAmount(this.amount, this.caps, i, j); if (a <= 0) { this.audio.bad(); return; } this.amount[i] -= a; this.amount[j] += a; }
    this.moves++; this.audio.blip(kind === 'pour' ? 4 : 2); this.sel = -1; this.refresh();
    const L = LEVELS[this.level];
    if (this.amount.includes(L.target)) {
      this.score += Math.max(20, 100 - (this.moves - L.par) * 10); this.audio.win(); this.hud.toast('Exactly right!', 900);
      this.level++;
      if (this.level >= LEVELS.length) { this.end(this.score, 'You measured out every amount.'); return; }
      this.begin();
    }
  }

  update(dt) {
    if (this.input.hit('KeyR')) this.begin();
    if (this.sel >= 0) { if (this.input.hit('KeyF')) this.act('fill', this.sel); else if (this.input.hit('KeyE')) this.act('empty', this.sel); }
    if (this.clickedNow()) {
      if (this.pickAt([this.resetBtn])) this.begin();
      else if (this.sel >= 0 && this.pickAt([this.fillBtn])) this.act('fill', this.sel);
      else if (this.sel >= 0 && this.pickAt([this.emptyBtn])) this.act('empty', this.sel);
      else {
        const h = this.pickAt(this.jugs);
        if (h) { const i = h.object.userData.i; if (this.sel < 0) { this.sel = i; this.audio.blip(3); this.refresh(); } else if (this.sel === i) { this.sel = -1; this.refresh(); } else this.act('pour', this.sel, i); }
      }
    }
    this.fx(dt);
    this.stat('Level', `${Math.min(this.level + 1, LEVELS.length)}/${LEVELS.length}`);
    this.stat('Moves', this.moves);
    this.stat('Score', this.score);
  }
}
