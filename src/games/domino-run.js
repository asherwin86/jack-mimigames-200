import { Flat, PALETTE } from '../engine/Flat.js';

export const REACH = 2.0;
const GROUND = -5;
const H = 1.6;
const SPACING = 0.45;
export const LEVELS = [
  { fixed: [-9, -5, -1, 3], bell: 8, banned: [] },
  { fixed: [-9, -3, 4], bell: 9, banned: [[-5.5, -4.2], [0.5, 1.8]] },
  { fixed: [-9, 0, 5], bell: 9.5, banned: [[-6.5, -5.5], [-3.8, -3.0], [2.6, 3.2]] },
];
const inBanned = (x, banned) => banned.some(([a, b]) => x >= a - 0.2 && x <= b + 0.2);

/** Do all these dominoes (sorted by position) topple one another and then the bell? */
export function chainReaches(xs, bell) {
  const s = [...xs].sort((a, b) => a - b);
  for (let i = 0; i + 1 < s.length; i++) if (s[i + 1] - s[i] > REACH + 1e-9) return { ok: false, broke: i };
  return { ok: bell - s[s.length - 1] <= REACH + 1e-9, broke: s.length - 1 };
}
/** The extra dominoes the fewest needed, found by always stepping as far as allowed (and null when a banned zone makes it impossible). */
export function planFor(level) {
  const pts = [...level.fixed, level.bell].sort((a, b) => a - b);
  const extras = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    let cur = pts[i];
    while (pts[i + 1] - cur > REACH + 1e-9) {
      let p = Math.round((cur + REACH) * 100) / 100;
      const bad = (q) => inBanned(q, level.banned) || (pts[i + 1] - q < SPACING && pts[i + 1] - q > 1e-9) || Math.abs(pts[i + 1] - q) < 1e-9;
      while (p > cur + SPACING && bad(p)) p = Math.round((p - 0.05) * 100) / 100;
      if (p <= cur + SPACING || bad(p)) return null;
      extras.push(Math.round(p * 100) / 100); cur = p;
    }
  }
  return extras;
}

export default class DominoRun extends Flat {
  start() {
    this.frame({ top: '#2a2a1a', bottom: '#0a0a05' });
    this.rect(0, GROUND - 0.5, 22, 1, 0x4a4a5a, { z: -0.2, d: 0.6 });
    this.level = 0; this.tries = 0;
    this.parts = [];
    this.go = this.rect(8.3, 7.4, 4.6, 1.4, PALETTE.amber, { d: 0.5 });
    this.text('TOPPLE', 8.3, 7.4, 0.9, { width: 4, color: '#2a1a00', z: 1 });
    this.msg = this.text('', -3, 7.4, 0.9, { width: 14, color: '#ffc861' });
    this.begin();
    this.hud.hint('Place dominoes in the gaps so that each one can knock over the next, all the way to the bell · click the ground to place, click one of yours to take it back · TOPPLE (or Enter) starts the chain · you cannot build on the rocks');
  }

  begin() {
    for (const p of this.parts) this.remove(p);
    this.parts = []; this.placed = []; this.state = 'place'; this.tries = 0;
    const L = LEVELS[this.level];
    this.budget = planFor(L).length + 1;
    this.fixed = L.fixed.map((x) => this.domino(x, 0xf2f2f2));
    this.bellX = L.bell;
    this.bell = this.disc(L.bell, GROUND + 0.6, 0.6, PALETTE.amber, { z: 0.1, shine: 0.8 });
    this.parts.push(this.bell);
    for (const [a, b] of L.banned) this.parts.push(this.rect((a + b) / 2, GROUND + 0.35, b - a, 0.7, 0x6a5a4a, { z: 0.1, d: 0.8, shine: 0.1 }));
    this.refreshMsg();
  }

  domino(x, colour) { const m = this.rect(x, GROUND + H / 2, 0.36, H, colour, { z: 0.1, d: 0.5 }); m.userData = { x, fall: 0 }; this.parts.push(m); return m; }
  refreshMsg() { this.setText(this.msg, `Level ${this.level + 1} of ${LEVELS.length}  ·  dominoes left: ${this.budget - this.placed.length}`); }
  all() { return [...this.fixed, ...this.placed]; }

  place(x) {
    const L = LEVELS[this.level];
    if (this.placed.length >= this.budget || inBanned(x, L.banned) || Math.abs(x) > 10.2 || this.all().some((d) => Math.abs(d.userData.x - x) < SPACING)) { this.audio.bad(); return; }
    this.placed.push(this.domino(x, PALETTE.cyan)); this.audio.blip(4); this.refreshMsg();
  }

  topple() {
    const L = LEVELS[this.level];
    const doms = this.all().sort((a, b) => a.userData.x - b.userData.x);
    const r = chainReaches(doms.map((d) => d.userData.x), L.bell);
    this.run = { doms, broke: r.broke, ok: r.ok, t: 0 };
    this.state = 'run'; this.tries++;
  }

  update(dt) {
    if (this.state === 'place') {
      if (this.input.hit('Enter')) this.topple();
      else if (this.input.hit('Backspace') && this.placed.length) { this.remove(this.placed.pop()); this.refreshMsg(); }
      else if (this.clickedNow()) {
        if (this.pickAt([this.go])) this.topple();
        else {
          const mine = this.pickAt(this.placed);
          if (mine) { const i = this.placed.indexOf(mine.object); this.remove(mine.object); this.placed.splice(i, 1); this.refreshMsg(); this.audio.blip(1); }
          else this.place(Math.round(this.mouse().x * 4) / 4);
        }
      }
    } else {
      const r = this.run; r.t += dt;
      r.doms.forEach((d, i) => {
        const start = i * 0.16;
        if (i <= r.broke && r.t > start) {
          const k = Math.min(1, (r.t - start) / 0.28); const a = (Math.PI / 2) * 0.93 * k;
          d.rotation.z = -a; d.position.x = d.userData.x + Math.sin(a) * H / 2; d.position.y = GROUND + Math.cos(a) * H / 2;
          if (d.userData.fall === 0 && k > 0.05) { d.userData.fall = 1; this.audio.blip(Math.min(12, i + 2)); }
        }
      });
      const end = r.doms.length * 0.16 + 0.6;
      if (r.t > end) {
        if (r.ok) {
          this.bell.scale.setScalar(1.4); this.audio.win(); this.score += Math.max(30, 100 - (this.tries - 1) * 25); this.hud.toast('The bell rang!', 900);
          this.level++;
          if (this.level >= LEVELS.length) { this.end(this.score, 'Every chain reached the bell.'); return; }
          this.begin();
        } else {
          this.audio.bad(); this.hud.toast('The chain broke. Try again.', 900);
          for (const d of r.doms) { d.rotation.z = 0; d.position.set(d.userData.x, GROUND + H / 2, 0.1); d.userData.fall = 0; }
          this.state = 'place';
        }
      }
    }
    this.fx(dt);
    this.stat('Level', `${Math.min(this.level + 1, LEVELS.length)}/${LEVELS.length}`);
    this.stat('Tries', this.tries);
    this.stat('Score', this.score);
  }
}
