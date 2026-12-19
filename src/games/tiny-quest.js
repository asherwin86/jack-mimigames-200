import { Flat, PALETTE, clamp } from '../engine/Flat.js';

export const MONSTERS = [
  { name: 'Slime', hp: 14, atk: [2, 4], colour: PALETTE.lime }, { name: 'Goblin', hp: 22, atk: [3, 6], colour: 0x6aa84a },
  { name: 'Wolf', hp: 28, atk: [4, 7], colour: 0x9fb1d8 }, { name: 'Ogre', hp: 42, atk: [5, 9], colour: 0xc9824a },
  { name: 'Wizard', hp: 36, atk: [6, 11], colour: PALETTE.pink }, { name: 'Dragon', hp: 70, atk: [7, 13], colour: PALETTE.red },
];
export const HERO_HP = 40;
export const newBattle = () => ({ hp: HERO_HP, potions: 3, energy: 0, mon: 0, monHp: MONSTERS[0].hp, over: false, won: false, killed: 0 });
const between = (a, b, rng) => a + Math.floor(rng() * (b - a + 1));
/**
 * One turn of the fight. action: 'attack' | 'defend' | 'potion' | 'special'. Returns { state, log }; the state is a fresh object.
 * rng gives numbers from 0 up to just under 1 (so the fight can be tested with fixed numbers).
 */
export function turn(s0, action, rng = Math.random) {
  const s = { ...s0 }; const log = [];
  if (s.over) return { state: s, log };
  const M = MONSTERS[s.mon];
  let defending = false;
  if (action === 'attack') { let d = between(4, 8, rng); if (rng() < 0.15) { d *= 2; log.push('Critical hit!'); } s.monHp -= d; log.push(`You hit the ${M.name} for ${d}.`); }
  else if (action === 'special') {
    if (s.energy < 3) { log.push('Not enough energy.'); return { state: s0, log, refused: true }; }
    const d = between(12, 18, rng); s.monHp -= d; s.energy -= 3; log.push(`Your special move hits for ${d}!`);
  } else if (action === 'potion') {
    if (s.potions <= 0) { log.push('No potions left.'); return { state: s0, log, refused: true }; }
    s.potions--; const h = Math.min(15, HERO_HP - s.hp); s.hp += h; log.push(`You drink a potion and heal ${h}.`);
  } else { defending = true; s.energy += 1; log.push('You brace yourself.'); }
  s.energy = clamp(s.energy + 1, 0, 5);
  if (s.monHp <= 0) {
    s.killed++; log.push(`The ${M.name} is beaten!`);
    if (s.mon === MONSTERS.length - 1) { s.over = true; s.won = true; return { state: s, log }; }
    s.mon++; s.monHp = MONSTERS[s.mon].hp; const h = Math.min(8, HERO_HP - s.hp); s.hp += h; log.push(`A ${MONSTERS[s.mon].name} appears. You rest and heal ${h}.`);
    return { state: s, log };
  }
  let dmg = between(M.atk[0], M.atk[1], rng); if (defending) dmg = Math.floor(dmg * 0.4);
  s.hp -= dmg; log.push(`The ${M.name} hits you for ${dmg}.`);
  if (s.hp <= 0) { s.hp = 0; s.over = true; log.push('You have fallen...'); }
  return { state: s, log };
}

export default class TinyQuest extends Flat {
  start() {
    this.frame({ top: '#1a2a1a', bottom: '#050a05' });
    this.b = newBattle();
    this.hero = this.rect(-6.5, 1.5, 2.4, 3.4, PALETTE.cyan, { d: 0.8 });
    this.foe = this.disc(6.5, 1.8, 2.0, PALETTE.lime, { z: 0 });
    this.heroBar = this.rect(-6.5, 4.2, 4, 0.5, PALETTE.lime, { z: 0.2, d: 0.3 }); this.foeBar = this.rect(6.5, 4.6, 4, 0.5, PALETTE.red, { z: 0.2, d: 0.3 });
    this.heroTxt = this.text('', -6.5, 5.2, 0.8, { width: 6, color: '#ffffff' }); this.foeTxt = this.text('', 6.5, 5.6, 0.8, { width: 6, color: '#ffffff' });
    this.stats = this.text('', 0, 7.6, 0.8, { width: 18, color: '#ffc861' });
    this.logs = [0, 1, 2].map((i) => this.text('', 0, -1.4 - i * 0.95, 0.8, { width: 18, color: i === 0 ? '#ffffff' : '#9fb1d8' }));
    this.btns = [['ATTACK', 'attack', PALETTE.red], ['DEFEND', 'defend', PALETTE.cyan], ['POTION', 'potion', PALETTE.lime], ['SPECIAL', 'special', PALETTE.pink]].map(([n, a, c], i) => {
      const b = this.rect(-8.2 + i * 5.5, -6.2, 4.8, 1.9, c, { d: 0.5 }); b.userData = { a }; this.text(`${i + 1} ${n}`, b.position.x, b.position.y, 0.85, { width: 4.4, color: '#0a0f1c', z: 1 }); return b;
    });
    this.history = [];
    this.refresh();
    this.hud.hint('Fight six monsters in turn · 1 attack · 2 defend (and gain energy) · 3 potion (three of them) · 4 special move (needs 3 energy) · you heal a little between fights');
  }

  refresh() {
    const b = this.b; const M = MONSTERS[b.mon];
    this.heroBar.scale.x = Math.max(0.02, b.hp / HERO_HP); this.heroBar.position.x = -6.5 - (4 * (1 - this.heroBar.scale.x)) / 2;
    this.foeBar.scale.x = Math.max(0.02, b.monHp / M.hp); this.foeBar.position.x = 6.5 - (4 * (1 - this.foeBar.scale.x)) / 2;
    this.foe.material.color.set(M.colour); this.foe.material.emissive.set(M.colour);
    this.foe.scale.setScalar(0.7 + b.mon * 0.12);
    this.setText(this.heroTxt, `You  ${b.hp}/${HERO_HP}`); this.setText(this.foeTxt, `${M.name}  ${Math.max(0, b.monHp)}/${M.hp}`);
    this.setText(this.stats, `Monster ${b.mon + 1} of ${MONSTERS.length}  ·  Potions ${b.potions}  ·  Energy ${b.energy}/5`);
    this.history.slice(-3).reverse().forEach((l, i) => this.setText(this.logs[i], l, i === 0 ? '#ffffff' : '#9fb1d8'));
  }

  act(a) {
    const r = turn(this.b, a);
    if (r.refused) { this.audio.bad(); this.history.push(...r.log); this.refresh(); return; }
    this.b = r.state; this.history.push(...r.log);
    this.audio[a === 'potion' ? 'good' : a === 'defend' ? 'blip' : 'thud'](a === 'defend' ? 2 : undefined);
    this.refresh();
    if (this.b.over) {
      this.score = this.b.killed * 100 + (this.b.won ? 100 + this.b.hp * 2 : 0);
      this.audio[this.b.won ? 'win' : 'lose'](); this.end(this.score, this.b.won ? 'You slew the dragon!' : `You beat ${this.b.killed} monster${this.b.killed === 1 ? '' : 's'}.`);
    }
  }

  update(dt) {
    ['attack', 'defend', 'potion', 'special'].forEach((a, i) => { if (this.input.hit(`Digit${i + 1}`)) this.act(a); });
    if (this.clickedNow()) { const h = this.pickAt(this.btns); if (h) this.act(h.object.userData.a); }
    this.fx(dt);
    this.stat('HP', this.b.hp, this.b.hp < 12);
    this.stat('Beaten', this.b.killed);
  }
}
