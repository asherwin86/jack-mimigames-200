import { Flat, PALETTE, clamp } from '../engine/Flat.js';

export const DECAY = { hunger: 0.9, fun: 0.7, energy: 0.5 };
/** The pet's mood from its three needs (each 0 to 100). */
export function moodOf(s, sleeping = false) {
  if (sleeping) return 'Sleeping';
  const low = Math.min(s.hunger, s.fun, s.energy);
  if (low > 60) return 'Happy';
  if (low === s.hunger && low < 40) return 'Hungry';
  if (low === s.energy && low < 40) return 'Sleepy';
  if (low === s.fun && low < 40) return 'Bored';
  return 'Fine';
}
export const COLOURS = { Happy: PALETTE.lime, Fine: PALETTE.cyan, Hungry: PALETTE.amber, Sleepy: 0x8a7acf, Bored: PALETTE.pink, Sleeping: 0x56607a };

export default class PetCare extends Flat {
  start() {
    this.frame({ top: '#3a2a4a', bottom: '#0a0610' });
    this.stats = { hunger: 80, fun: 80, energy: 80 };
    this.sleeping = false; this.age = 0; this.t = 0;
    this.body = this.disc(0, 0.5, 2.4, PALETTE.lime, { z: 0 });
    this.eyeL = this.disc(-0.8, 1.1, 0.35, 0x0a0f1c, { z: 2.3, shine: 0.1 }); this.eyeR = this.disc(0.8, 1.1, 0.35, 0x0a0f1c, { z: 2.3, shine: 0.1 });
    this.mouth = this.rect(0, -0.1, 1.2, 0.2, 0x0a0f1c, { z: 2.3, d: 0.2, shine: 0.1 });
    this.mood = this.text('', 0, 4.8, 1.1, { width: 8, color: '#ffffff' });
    this.bars = Object.keys(this.stats).map((k, i) => {
      const y = 6.6 - i * 1.5;
      this.text(k, -8.6, y, 0.7, { width: 2.8, color: '#9fb1d8' });
      this.rect(-5.2, y, 4, 0.5, 0x2a3350, { z: -0.1, d: 0.2, shine: 0.1 });
      return { k, bar: this.rect(-7.2, y, 0.1, 0.5, PALETTE.lime, { z: 0.1, d: 0.3 }) };
    });
    this.btns = ['FEED', 'PLAY', 'SLEEP'].map((n, i) => { const b = this.rect(-6 + i * 6, -5.4, 5, 1.8, [PALETTE.amber, PALETTE.pink, 0x8a7acf][i], { d: 0.5 }); b.userData = { n }; this.text(n, b.position.x, b.position.y, 1.0, { width: 4, color: '#0a0f1c', z: 1 }); return b; });
    this.hud.hint('Look after your pet: FEED when it is hungry, PLAY when it is bored, SLEEP when it is tired (F, P, S also work) · it grows the longer you take care of it');
  }

  act(n) {
    const s = this.stats;
    if (n === 'FEED' && !this.sleeping) { s.hunger = clamp(s.hunger + 30, 0, 100); this.audio.good(); }
    else if (n === 'PLAY' && !this.sleeping) { s.fun = clamp(s.fun + 30, 0, 100); s.energy = clamp(s.energy - 10, 0, 100); s.hunger = clamp(s.hunger - 5, 0, 100); this.audio.blip(9); this.body.position.y = 1.6; }
    else if (n === 'SLEEP') { this.sleeping = !this.sleeping; this.audio.blip(2); }
  }

  update(dt) {
    this.t += dt; this.age += dt;
    const s = this.stats;
    if (this.input.hit('KeyF')) this.act('FEED'); if (this.input.hit('KeyP')) this.act('PLAY'); if (this.input.hit('KeyS')) this.act('SLEEP');
    if (this.clickedNow()) { const h = this.pickAt(this.btns); if (h) this.act(h.object.userData.n); }
    const k = this.sleeping ? 0.3 : 1;
    s.hunger = clamp(s.hunger - DECAY.hunger * k * dt, 0, 100); s.fun = clamp(s.fun - DECAY.fun * k * dt, 0, 100);
    s.energy = clamp(s.energy + (this.sleeping ? 8 : -DECAY.energy) * dt, 0, 100);
    if (this.sleeping && s.energy >= 100) this.sleeping = false;
    const mood = moodOf(s, this.sleeping);
    const col = COLOURS[mood]; this.body.material.color.set(col); this.body.material.emissive.set(col);
    this.setText(this.mood, mood + (mood === 'Sleeping' ? '  z z z' : ''), '#ffffff');
    const grow = 1 + Math.min(0.6, this.age / 600);
    this.body.scale.setScalar(grow * (1 + 0.03 * Math.sin(this.t * 3)));
    this.body.position.y += (0.5 - this.body.position.y) * Math.min(1, dt * 6);
    const open = this.sleeping ? 0.06 : 0.35; this.eyeL.scale.y = this.eyeR.scale.y = open / 0.35;
    this.mouth.scale.x = mood === 'Happy' ? 1.4 : mood === 'Hungry' ? 0.5 : 1; this.mouth.position.y = mood === 'Happy' ? -0.3 : -0.1;
    this.bars.forEach(({ k: name, bar }) => { const v = s[name]; bar.scale.x = Math.max(0.1, v * 0.4); bar.position.x = -7.2 + bar.scale.x * 0.05; bar.material.color.set(v < 30 ? PALETTE.red : v < 60 ? PALETTE.amber : PALETTE.lime); bar.material.emissive.set(bar.material.color); });
    this.fx(dt);
    this.stat('Age', `${Math.floor(this.age / 60)}m ${Math.floor(this.age % 60)}s`);
    this.stat('Mood', mood);
  }
}
