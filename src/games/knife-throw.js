import { Flat, PALETTE } from '../engine/Flat.js';

export const GAP = 0.3;
/** Smallest difference between two angles, 0..PI. */
export function angleDiff(a, b) {
  let d = Math.abs(a - b) % (Math.PI * 2);
  if (d > Math.PI) d = Math.PI * 2 - d;
  return d;
}
/** Can a knife stick into the log at relative angle `a` without touching one already there? */
export const canStick = (stuck, a, gap = GAP) => stuck.every((s) => angleDiff(s, a) > gap);
/** Where on the log (relative to its turning) a knife thrown straight up from below lands. */
export const hitAngle = (rot) => -Math.PI / 2 - rot;

const CX = 0; const CY = 2.8; const R = 2.3;
const LEVELS = [{ knives: 6, pre: 2, speed: 1.6, wobble: 0 }, { knives: 8, pre: 3, speed: 2.1, wobble: 0.5 }, { knives: 10, pre: 4, speed: 2.4, wobble: 0.9 }];

export default class KnifeThrow extends Flat {
  start() {
    this.frame({ top: '#2a1a14', bottom: '#0a0604' });
    this.log = this.disc(CX, CY, R, 0x8a5a2a, { z: 0, shine: 0.25 });
    this.log.scale.z = 0.5;
    this.hub = this.disc(CX, CY, 0.4, 0x5a3a1a, { z: 0.3 });
    this.stuck = []; this.meshes = [];
    this.level = 0; this.lives = 3; this.rot = 0; this.t = 0; this.flying = null;
    this.waiting = this.rect(CX, -6.2, 0.3, 1.8, PALETTE.white, { z: 0.3 });
    this.begin();
    this.hud.hint('Click (or Space) to throw a knife into the spinning log · do not hit a knife already stuck in it · three bad throws and it is over');
  }

  begin() {
    for (const m of this.meshes) this.remove(m);
    this.meshes = []; this.stuck = [];
    const L = LEVELS[this.level];
    this.left = L.knives; this.rot = 0;
    for (let i = 0; i < L.pre; i++) this.addKnife((i / L.pre) * Math.PI * 2 + 0.4);
  }

  addKnife(a) {
    this.stuck.push(a);
    const m = this.rect(0, 0, 0.28, 1.7, 0xd9e1f2, { z: 0.2, d: 0.2, shine: 0.5 });
    this.meshes.push(m);
    this.place();
  }

  place() {
    this.stuck.forEach((a, i) => {
      const w = a + this.rot; const m = this.meshes[i];
      m.position.set(CX + Math.cos(w) * (R + 0.7), CY + Math.sin(w) * (R + 0.7), 0.2);
      m.rotation.z = w - Math.PI / 2;
    });
  }

  update(dt) {
    const L = LEVELS[this.level];
    this.t += dt;
    this.rot += L.speed * (1 + L.wobble * Math.sin(this.t * 1.3)) * dt;
    this.log.rotation.z = this.rot;
    this.place();
    if (!this.flying && (this.clickedNow() || this.input.hit('Space'))) { this.flying = { y: -6.2 }; this.audio.blip(5); this.left--; }
    this.waiting.visible = !this.flying && this.left > 0;
    if (this.flying) {
      const f = this.flying;
      f.y += 48 * dt;
      if (!f.mesh) f.mesh = this.rect(CX, f.y, 0.28, 1.7, 0xd9e1f2, { z: 0.3, d: 0.2, shine: 0.5 });
      f.mesh.position.y = f.y;
      if (f.y >= CY - R - 0.85) {
        const a = hitAngle(this.rot);
        this.remove(f.mesh); this.flying = null;
        if (canStick(this.stuck, a)) {
          this.addKnife(a); this.score += 10; this.audio.thud();
          if (this.left <= 0) { this.score += 50; this.audio.win(); this.hud.toast('Level clear!', 800); this.level++; if (this.level >= LEVELS.length) { this.end(this.score, 'The log is covered in knives. Perfect.'); return; } this.begin(); }
        } else {
          this.lives--; this.left++; this.audio.bad(); this.pop(CX, CY - R, PALETTE.red, 10);
          if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You made it to level ${this.level + 1}.`); return; }
        }
      }
    }
    this.fx(dt);
    this.stat('Score', this.score);
    this.stat('Knives', this.left);
    this.stat('Lives', this.lives, this.lives === 1);
    this.stat('Level', this.level + 1);
  }
}
