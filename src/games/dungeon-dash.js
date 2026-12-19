import { Flat, PALETTE } from '../engine/Flat.js';
import { shuffle } from '../engine/utils.js';

export const GW = 11; export const GH = 8;
const idx = (x, y) => y * GW + x;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** Breadth-first steps from a to b through anything not blocked (or -1). */
export function pathLength(a, b, blocked) {
  const dist = new Map([[a, 0]]); const q = [a];
  for (let h = 0; h < q.length; h++) {
    const i = q[h]; if (i === b) return dist.get(i);
    const x = i % GW; const y = (i / GW) | 0;
    for (const [dx, dy] of DIRS) { const nx = x + dx; const ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue; const j = idx(nx, ny); if (!blocked.has(j) && !dist.has(j)) { dist.set(j, dist.get(i) + 1); q.push(j); } }
  }
  return -1;
}
/** Where a slime at cell s goes next, one step towards the hero at cell h (it will not walk into walls or other slimes). */
export function slimeStep(s, h, blocked, others = new Set()) {
  const sx = s % GW; const sy = (s / GW) | 0; const hx = h % GW; const hy = (h / GW) | 0;
  let best = s; let bd = Math.abs(sx - hx) + Math.abs(sy - hy);
  for (const [dx, dy] of shuffle([...DIRS])) {
    const nx = sx + dx; const ny = sy + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
    const j = idx(nx, ny); if (blocked.has(j) || others.has(j)) continue;
    const d = Math.abs(nx - hx) + Math.abs(ny - hy); if (d < bd) { bd = d; best = j; }
  }
  return best;
}
/** A random level where the hero can reach the key and then the door. */
export function makeLevel(slimes, rng = Math.random) {
  for (;;) {
    const walls = new Set();
    for (let k = 0; k < 14; k++) walls.add(Math.floor(rng() * GW * GH));
    const free = [...Array(GW * GH).keys()].filter((i) => !walls.has(i));
    const hero = idx(0, 0); const door = idx(GW - 1, GH - 1);
    walls.delete(hero); walls.delete(door);
    const spots = free.filter((i) => i !== hero && i !== door);
    const key = spots[Math.floor(rng() * spots.length)];
    if (key === undefined || key % GW + ((key / GW) | 0) < 6) continue;
    if (pathLength(hero, key, walls) < 0 || pathLength(key, door, walls) < 0) continue;
    const sl = [];
    for (const i of spots) { if (i !== key && (i % GW) + ((i / GW) | 0) >= 7 && sl.length < slimes && Math.floor(rng() * 6) === 0) sl.push(i); }
    if (sl.length < slimes) continue;
    return { walls, hero, key, door, slimes: sl };
  }
}
const MOVE_EVERY = [2, 2, 1];
const CS = 1.55;

export default class DungeonDash extends Flat {
  start() {
    this.frame({ top: '#1a1420', bottom: '#050308' });
    this.level = 0; this.lives = 3; this.parts = [];
    this.msg = this.text('', 0, 8.0, 0.8, { width: 14, color: '#ffc861' });
    this.begin();
    this.hud.hint('Arrow keys or WASD: get the key, then the door · every time you move, the slimes crawl closer (the first levels they only move every other step) · touch a slime and you lose a life');
  }

  xy(i) { return [((i % GW) - (GW - 1) / 2) * CS, ((GH - 1) / 2 - Math.floor(i / GW)) * CS + 0.2]; }

  begin() {
    for (const p of this.parts) this.remove(p);
    this.parts = []; this.steps = 0;
    this.lv = makeLevel(this.level + 3);
    for (let i = 0; i < GW * GH; i++) { const [x, y] = this.xy(i); const w = this.lv.walls.has(i); this.parts.push(this.rect(x, y, CS - 0.05, CS - 0.05, w ? 0x56607a : 0x2a2438, { z: w ? 0.1 : -0.3, d: w ? 0.8 : 0.1, shine: 0.15 })); }
    this.hasKey = false;
    const [kx, ky] = this.xy(this.lv.key); this.keyM = this.disc(kx, ky, 0.4, PALETTE.amber, { z: 0.3, shine: 1 }); this.parts.push(this.keyM);
    const [dx, dy] = this.xy(this.lv.door); this.doorM = this.rect(dx, dy, CS * 0.8, CS * 0.9, 0x8a4a2a, { z: 0.2, d: 0.6 }); this.parts.push(this.doorM);
    this.spawn();
  }

  spawn() {
    for (const s of this.slimeM || []) this.remove(s);
    this.hero = this.lv.hero; this.slimes = [...this.lv.slimes];
    if (this.heroM) this.remove(this.heroM);
    this.heroM = this.disc(0, 0, 0.5, PALETTE.cyan, { z: 0.5 });
    this.slimeM = this.slimes.map(() => this.disc(0, 0, 0.5, PALETTE.lime, { z: 0.4 }));
    this.keyM.visible = !this.hasKey; this.layout();
  }

  layout() {
    const [hx, hy] = this.xy(this.hero); this.heroM.position.set(hx, hy, 0.5);
    this.slimes.forEach((s, i) => { const [x, y] = this.xy(s); this.slimeM[i].position.set(x, y, 0.4); });
    const col = this.hasKey ? PALETTE.lime : 0x8a4a2a; this.doorM.material.color.set(col); this.doorM.material.emissive.set(col);
    this.setText(this.msg, `Dungeon ${this.level + 1} of 3  ·  ${this.hasKey ? 'you have the key: go to the door' : 'find the key'}`);
  }

  move(dx, dy) {
    const x = (this.hero % GW) + dx; const y = ((this.hero / GW) | 0) + dy;
    if (x < 0 || y < 0 || x >= GW || y >= GH || this.lv.walls.has(idx(x, y))) { this.audio.bad(); return; }
    this.hero = idx(x, y); this.steps++; this.audio.blip(2);
    if (this.hero === this.lv.key && !this.hasKey) { this.hasKey = true; this.keyM.visible = false; this.audio.good(); }
    if (this.slimes.includes(this.hero)) { this.hurt(); return; }
    if (this.hero === this.lv.door && this.hasKey) {
      this.score += 100 + Math.max(0, 80 - this.steps); this.audio.win(); this.hud.toast('Escaped!', 800); this.level++;
      if (this.level >= 3) { this.end(this.score, 'You escaped every dungeon.'); return; }
      this.hasKey = false; this.begin(); return;
    }
    if (this.steps % MOVE_EVERY[this.level] === 0) {
      const taken = new Set(this.slimes);
      this.slimes = this.slimes.map((s) => { taken.delete(s); const n = slimeStep(s, this.hero, this.lv.walls, taken); taken.add(n); return n; });
      if (this.slimes.includes(this.hero)) { this.hurt(); return; }
    }
    this.layout();
  }

  hurt() {
    this.lives--; this.audio.bad(); this.pop(this.heroM.position.x, this.heroM.position.y, PALETTE.red, 12);
    if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You made it to dungeon ${this.level + 1}.`); return; }
    this.hasKey = false; this.steps = 0; this.spawn();
  }

  update(dt) {
    if (this.input.hit('ArrowUp', 'KeyW')) this.move(0, -1);
    else if (this.input.hit('ArrowDown', 'KeyS')) this.move(0, 1);
    else if (this.input.hit('ArrowLeft', 'KeyA')) this.move(-1, 0);
    else if (this.input.hit('ArrowRight', 'KeyD')) this.move(1, 0);
    this.fx(dt);
    this.stat('Level', `${Math.min(this.level + 1, 3)}/3`);
    this.stat('Lives', this.lives, this.lives === 1);
    this.stat('Score', this.score);
  }
}
