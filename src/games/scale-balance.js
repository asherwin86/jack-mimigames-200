import { Flat, PALETTE, clamp } from '../engine/Flat.js';
import { randInt, shuffle } from '../engine/utils.js';

/** A puzzle: a target weight and a handful of weights, some of which add up to it exactly. */
export function makePuzzle(level, rng = Math.random) {
  const n = Math.min(8, 5 + Math.floor(level / 2));
  const weights = [];
  while (weights.length < n) { const w = 1 + Math.floor(rng() * (6 + level * 2)); weights.push(w); }
  const idx = shuffle([...weights.keys()], rng).slice(0, 2 + Math.floor(rng() * 2));
  const target = idx.reduce((s, i) => s + weights[i], 0);
  return { target, weights };
}
/** Can some subset of the weights make exactly `target`? */
export function reachable(weights, target) {
  let sums = new Set([0]);
  for (const w of weights) sums = new Set([...sums, ...[...sums].map((s) => s + w)]);
  return sums.has(target);
}

const TIME = 90;

export default class ScaleBalance extends Flat {
  start() {
    this.frame({ top: '#2a2a1a', bottom: '#0a0a05' });
    this.beam = this.rect(0, 3.2, 14, 0.4, 0xc79a52, { z: 0 });
    this.rect(0, 0.8, 0.6, 5, 0x8a6a3a, { z: -0.2 });
    this.leftPan = this.rect(-6.5, 1.6, 4.4, 0.35, 0xd9b26a); this.rightPan = this.rect(6.5, 1.6, 4.4, 0.35, 0xd9b26a);
    this.targetBlock = this.rect(-6.5, 2.6, 2.2, 1.6, PALETTE.pink);
    this.targetText = this.text('', -6.5, 2.6, 1.0, { width: 2, color: '#2a0612', z: 1 });
    this.sumText = this.text('0', 6.5, 4.1, 1.0, { width: 2, color: '#ffffff' });
    this.chips = [];
    this.timeLeft = TIME;
    this.solved = 0;
    this.deal();
    this.hud.hint('Put weights on the right pan until they balance the pink block exactly · click a weight to add it, click again to take it off · 90 seconds');
  }

  deal() {
    for (const c of this.chips) { this.remove(c.userData.label); this.remove(c); }
    this.chips = [];
    this.puzzle = makePuzzle(this.solved);
    this.setText(this.targetText, this.puzzle.target, '#2a0612');
    this.puzzle.weights.forEach((w, i) => {
      const chip = this.rect(-8.4 + i * 2.4, -4.2, 2.0, 2.0, PALETTE.cyan, { d: 0.5 });
      chip.userData = { w, on: false, home: [chip.position.x, chip.position.y], label: this.text(String(w), chip.position.x, chip.position.y, 1.1, { width: 1.4, color: '#0a0f1c', z: 1 }) };
      this.chips.push(chip);
    });
    this.refresh();
  }

  sum() { return this.chips.filter((c) => c.userData.on).reduce((s, c) => s + c.userData.w, 0); }

  refresh() {
    let k = 0;
    for (const c of this.chips) {
      const u = c.userData;
      const pos = u.on ? [4.5 + (k % 3) * 1.6 - 0.8, 2.6 + Math.floor(k / 3) * 0.0 + (k % 2 ? 0.0 : 0.0)] : u.home;
      if (u.on) k++;
      c.position.set(u.on ? 4.6 + ((k - 1) % 3) * 1.6 : u.home[0], u.on ? 2.6 + Math.floor((k - 1) / 3) * 1.6 : u.home[1], 0);
      u.label.position.set(c.position.x, c.position.y, 1);
      c.material.color.set(u.on ? PALETTE.amber : PALETTE.cyan); c.material.emissive.set(c.material.color);
    }
    this.setText(this.sumText, this.sum(), this.sum() > this.puzzle.target ? '#ff5f6d' : '#ffffff');
  }

  update(dt) {
    this.timeLeft -= dt;
    if (this.clickedNow()) {
      const hit = this.pickAt(this.chips);
      if (hit) {
        hit.object.userData.on = !hit.object.userData.on; this.audio.blip(hit.object.userData.on ? 5 : 2);
        this.refresh();
        if (this.sum() === this.puzzle.target) { this.solved++; this.score += 100 + Math.floor(this.timeLeft); this.audio.win(); this.hud.toast('Balanced!', 800); this.deal(); }
      }
    }
    const diff = clamp((this.puzzle.target - this.sum()) * 0.04, -0.35, 0.35);
    this.tilt = (this.tilt ?? 0) + (diff - (this.tilt ?? 0)) * Math.min(1, dt * 6);
    this.beam.rotation.z = this.tilt;
    this.fx(dt);
    this.stat('Solved', this.solved);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 15);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `You balanced the scale ${this.solved} times.`); }
  }
}
