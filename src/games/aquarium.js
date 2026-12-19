import { Flat, FW, FB, FT, PALETTE, clamp } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

export const TYPES = [
  { name: 'Minnow', r: 0.35, speed: 3.2, colour: PALETTE.amber }, { name: 'Angelfish', r: 0.7, speed: 1.9, colour: PALETTE.cyan },
  { name: 'Jellyfish', r: 0.6, speed: 0.9, colour: PALETTE.pink }, { name: 'Starfish', r: 0.5, speed: 0, colour: PALETTE.red },
];
const MAX_FISH = 30;
const X0 = -FW + 0.8; const X1 = FW - 0.8; const Y0 = FB + 1.0; const Y1 = FT - 0.8;

/** The nearest food piece within `range` of a fish, or null. Food is { x, y }. */
export function nearestFood(fx, fy, food, range = 6.5) {
  let best = null; let bd = range;
  for (const f of food) { const d = Math.hypot(f.position.x - fx, f.position.y - fy); if (d < bd) { bd = d; best = f; } }
  return best;
}

export default class Aquarium extends Flat {
  start() {
    this.frame({ top: '#0a3a5a', bottom: '#02101a', panel: 0x0a2a44, rails: 0x2a6a8a });
    this.rect(0, FB + 0.4, FW * 2, 0.8, 0xc9b27a, { z: -0.8, d: 0.4, shine: 0.1 });
    this.fish = []; this.food = []; this.bubbles = [];
    this.type = 0; this.fed = 0; this.t = 0;
    for (let i = 0; i < 12; i++) { const b = this.disc(rand(X0, X1), rand(Y0, Y1), rand(0.1, 0.25), 0xbfe6ff, { z: -0.6, shine: 0.3 }); b.material.transparent = true; b.material.opacity = 0.4; b.userData = { v: rand(0.8, 1.8) }; this.bubbles.push(b); }
    this.label = this.text('', 0, 8.2, 0.8, { width: 14, color: '#bfe6ff' });
    this.addFish(0, -3, 2); this.addFish(1, 3, 0);
    this.setSelected(0);
    this.hud.hint('Click to add a creature (pick the kind with 1–4) · press F to sprinkle food where the mouse is · they swim, chase food and eat it');
  }

  setSelected(i) { this.type = i; this.setText(this.label, `Adding: ${TYPES[i].name}   (1 minnow · 2 angelfish · 3 jellyfish · 4 starfish)`, '#bfe6ff'); }

  addFish(t, x, y) {
    if (this.fish.length >= MAX_FISH) return;
    const T = TYPES[t];
    const m = this.disc(x, t === 3 ? FB + 1.0 : y, T.r, T.colour, { z: 0.2 });
    m.scale.x = t === 3 ? 1 : 1.5;
    m.userData = { t, vx: rand(-1, 1) * T.speed, vy: 0, goal: [x, y], wait: 0 };
    this.fish.push(m);
  }

  drop(x) { for (let i = 0; i < 5; i++) { const f = this.disc(x + rand(-0.6, 0.6), FT - 0.5 - rand(0, 1), 0.14, 0xe0a050, { z: 0.3 }); f.userData = { sink: rand(1.3, 2.0) }; this.food.push(f); } this.audio.blip(7); }

  update(dt) {
    this.t += dt;
    for (let i = 0; i < 4; i++) if (this.input.hit(`Digit${i + 1}`)) this.setSelected(i);
    const m = this.mouse();
    if (this.input.hit('KeyF')) this.drop(m.x);
    else if (this.clickedNow()) { this.addFish(this.type, m.x, m.y); this.audio.blip(5); }
    for (let i = this.food.length - 1; i >= 0; i--) { const f = this.food[i]; f.position.y -= f.userData.sink * dt; if (f.position.y < Y0 - 0.3) { this.remove(f); this.food.splice(i, 1); } }
    for (const b of this.bubbles) { b.position.y += b.userData.v * dt; if (b.position.y > Y1 + 0.5) { b.position.y = FB + 1; b.position.x = rand(X0, X1); } }
    for (const f of this.fish) {
      const u = f.userData; const T = TYPES[u.t];
      if (T.speed === 0) continue;
      const food = nearestFood(f.position.x, f.position.y, this.food);
      let gx = u.goal[0]; let gy = u.goal[1];
      if (food) { gx = food.position.x; gy = food.position.y; }
      else { u.wait -= dt; if (u.wait <= 0 || Math.hypot(gx - f.position.x, gy - f.position.y) < 0.6) { u.goal = [rand(X0, X1), rand(Y0 + 0.6, Y1)]; u.wait = rand(1.5, 4); } }
      const dx = gx - f.position.x; const dy = gy - f.position.y; const d = Math.hypot(dx, dy) || 1;
      const sp = T.speed * (food ? 1.6 : 1) * (u.t === 2 ? 0.7 + 0.3 * Math.sin(this.t * 2 + f.position.x) : 1);
      u.vx += ((dx / d) * sp - u.vx) * Math.min(1, dt * 2); u.vy += ((dy / d) * sp - u.vy) * Math.min(1, dt * 2);
      f.position.x = clamp(f.position.x + u.vx * dt, X0, X1); f.position.y = clamp(f.position.y + u.vy * dt, Y0, Y1);
      if (Math.abs(u.vx) > 0.2) f.scale.x = Math.sign(u.vx) * 1.5;
      if (food && Math.hypot(food.position.x - f.position.x, food.position.y - f.position.y) < T.r + 0.25) { this.remove(food); this.food.splice(this.food.indexOf(food), 1); this.fed++; this.pop(f.position.x, f.position.y, 0xe0a050, 4, 3); this.audio.blip(9); }
    }
    this.fx(dt);
    this.stat('Creatures', this.fish.length);
    this.stat('Fed', this.fed);
  }
}
