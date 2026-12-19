import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const ORANGE = 0xff8a1a; const FLESH = 0xffc15a; const GOLD = 0xffd84a;
const GRAV = 15;
const MAX_LIVES = 5;

/** Does the straight swipe from (ax, ay) to (bx, by) pass through the circle at (cx, cy) with radius r? */
export function slashHits(ax, ay, bx, by, cx, cy, r) {
  const dx = bx - ax; const dy = by - ay; const len2 = dx * dx + dy * dy;
  const t = len2 < 1e-9 ? 0 : Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / len2));
  return (ax + dx * t - cx) ** 2 + (ay + dy * t - cy) ** 2 <= r * r;
}

export default class OrangeSlash extends Flat {
  start() {
    this.frame({ top: '#7a3a10', bottom: '#1a0c04', panel: 0x2a1408, rails: 0xb5651d });
    this.oranges = []; this.halves = []; this.trail = [];
    this.prev = null; this.swipeT = 0; this.swipeN = 0;
    this.lives = MAX_LIVES; this.sliced = 0; this.best = 0; this.t = 0; this.spawnIn = 0.8;
    this.hud.hint('Hold the mouse button and swipe through the oranges to slash them · slash several in one swipe for a bonus · golden oranges are worth 50 · you can miss five');
  }

  launch(gold = false) {
    const x = rand(-FW + 3, FW - 3);
    const m = this.disc(x, FB - 1, gold ? 0.8 : 1.0, gold ? GOLD : ORANGE, { z: 0.2, shine: gold ? 1 : 0.5 });
    const vy = rand(15, 19) + Math.min(3, this.t * 0.03);
    m.userData = { vx: (-x / 12) * rand(0.6, 1.4) + rand(-1.5, 1.5), vy, gold, spin: rand(-4, 4) };
    this.oranges.push(m);
  }

  slice(m) {
    const u = m.userData; const x = m.position.x; const y = m.position.y;
    for (const dir of [-1, 1]) {
      const h = this.disc(x, y, 0.82, FLESH, { z: 0.3, shine: 0.5 });
      h.scale.x = 0.5; h.position.x = x + dir * 0.25;
      const rind = this.disc(x, y, 1.0, u.gold ? GOLD : ORANGE, { z: 0.25, shine: 0.4 }); rind.scale.x = 0.5; rind.position.x = h.position.x + dir * 0.05;
      h.userData = { vx: u.vx + dir * 4, vy: u.vy * 0.3 + 2, rot: dir * rand(2, 5), rind };
      this.halves.push(h);
    }
    this.pop(x, y, u.gold ? GOLD : ORANGE, 14, 7);
    this.remove(m);
  }

  addTrail(a, b) {
    const dx = b[0] - a[0]; const dy = b[1] - a[1]; const len = Math.hypot(dx, dy);
    if (len < 0.05) return;
    const s = this.rect((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, len, 0.22, 0xffffff, { z: 1.0, d: 0.1, shine: 1 });
    s.rotation.z = Math.atan2(dy, dx); s.userData = { life: 0.18 };
    this.trail.push(s);
  }

  update(dt) {
    this.t += dt;
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnIn = Math.max(0.35, 1.1 - this.t * 0.01);
      const n = this.t > 20 && Math.random() < 0.4 ? 3 : this.t > 8 && Math.random() < 0.4 ? 2 : 1;
      for (let i = 0; i < n; i++) this.launch(Math.random() < 0.06);
    }
    // the swipe
    const m = this.mouse(); const cur = [m.x, m.y];
    this.swipeT -= dt;
    if (this.input.down) {
      const a = this.prev || cur;
      if (!this.prev || this.swipeT <= 0) this.swipeN = 0;
      let hit = 0;
      for (let i = this.oranges.length - 1; i >= 0; i--) {
        const o = this.oranges[i];
        if (slashHits(a[0], a[1], cur[0], cur[1], o.position.x, o.position.y, o.scale.x * (o.userData.gold ? 0.8 : 1.0) + 0.15)) {
          this.score += o.userData.gold ? 50 : 10; this.sliced++; hit++; this.swipeN++; this.swipeT = 0.25;
          this.audio.blip(Math.min(12, 2 + this.swipeN * 2));
          this.slice(o); this.oranges.splice(i, 1);
        }
      }
      if (hit && this.swipeN >= 2) { const bonus = this.swipeN * 5; this.score += bonus; this.hud.toast(`${this.swipeN} in one slash! +${bonus}`, 700); this.best = Math.max(this.best, this.swipeN); }
      this.addTrail(a, cur);
      this.prev = cur;
    } else this.prev = null;
    for (let i = this.trail.length - 1; i >= 0; i--) { const s = this.trail[i]; s.userData.life -= dt; s.scale.y = Math.max(0.01, s.userData.life / 0.18); if (s.userData.life <= 0) { this.remove(s); this.trail.splice(i, 1); } }
    // flight
    for (let i = this.oranges.length - 1; i >= 0; i--) {
      const o = this.oranges[i]; const u = o.userData;
      u.vy -= GRAV * dt; o.position.x += u.vx * dt; o.position.y += u.vy * dt; o.rotation.z += u.spin * dt;
      if (o.position.x < -FW + 1 || o.position.x > FW - 1) u.vx = -u.vx;
      if (u.vy < 0 && o.position.y < FB - 1.5) { this.remove(o); this.oranges.splice(i, 1); this.lives--; this.audio.bad(); }
    }
    for (let i = this.halves.length - 1; i >= 0; i--) {
      const h = this.halves[i]; const u = h.userData;
      u.vy -= GRAV * dt; h.position.x += u.vx * dt; h.position.y += u.vy * dt; h.rotation.z += u.rot * dt;
      u.rind.position.set(h.position.x + Math.sign(u.vx - 0) * 0, h.position.y, 0.25); u.rind.rotation.z = h.rotation.z;
      if (h.position.y < FB - 2) { this.remove(u.rind); this.remove(h); this.halves.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Score', this.score);
    this.stat('Lives', this.lives, this.lives <= 1);
    this.stat('Sliced', this.sliced);
    if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You slashed ${this.sliced} oranges. Best slash: ${this.best || 1} at once.`); }
  }
}
