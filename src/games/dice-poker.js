import { Flat, PALETTE } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

/** Scores five dice (values 1-6): [points, name]. */
export function evalDice(d) {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const v of d) counts[v]++;
  const sorted = [...counts.slice(1)].sort((a, b) => b - a);
  const faces = counts.slice(1).map((c, i) => (c ? i + 1 : 0)).filter(Boolean).join('');
  if (sorted[0] === 5) return [100, 'Five of a kind'];
  if (sorted[0] === 4) return [60, 'Four of a kind'];
  if (sorted[0] === 3 && sorted[1] === 2) return [40, 'Full house'];
  if (faces === '12345' || faces === '23456') return [35, 'Straight'];
  if (sorted[0] === 3) return [20, 'Three of a kind'];
  if (sorted[0] === 2 && sorted[1] === 2) return [15, 'Two pair'];
  if (sorted[0] === 2) return [5, 'A pair'];
  return [0, 'Nothing'];
}

const HANDS = 8;

export default class DicePoker extends Flat {
  start() {
    this.frame({ top: '#2a1a1a', bottom: '#0a0505' });
    this.dice = [0, 1, 2, 3, 4].map((i) => {
      const m = this.rect(-8 + i * 4, 2.5, 3, 3, 0xf2f6ff, { d: 0.8, shine: 0.25 });
      m.userData = { i, label: this.text('?', -8 + i * 4, 2.5, 2.2, { width: 2.2, color: '#1b2233' }), held: false, v: 1 };
      return m;
    });
    this.holdMarks = this.dice.map((m) => this.text('', m.position.x, 0, 0.8, { width: 3, color: '#7bffb0' }));
    this.rollBtn = this.rect(-4.5, -3.2, 7, 2, PALETTE.lime, { d: 0.5 });
    this.rollText = this.text('ROLL', -4.5, -3.2, 1.1, { width: 5.5, color: '#06220f', z: 1 });
    this.scoreBtn = this.rect(4.5, -3.2, 7, 2, PALETTE.amber, { d: 0.5 });
    this.text('SCORE', 4.5, -3.2, 1.1, { width: 5.5, color: '#2a1a00', z: 1 });
    this.info = this.text('', 0, 6.7, 1, { width: 18, color: '#ffc861' });
    this.table = this.text('Five 100 · Four 60 · Full house 40 · Straight 35 · Three 20 · Two pair 15 · Pair 5', 0, -6.4, 0.75, { width: 20, color: '#9fb1d8' });
    this.hand = 1;
    this.rolls = 0;
    this.state = 'start';
    this.newHand();
    this.hud.hint('Roll, click dice to hold them, roll again (three rolls a hand) · click SCORE to bank it · eight hands');
  }

  newHand() {
    this.rolls = 0;
    for (const d of this.dice) { d.userData.held = false; this.setText(d.userData.label, '?', '#1b2233'); }
    this.holdMarks.forEach((m) => this.setText(m, ''));
    this.setText(this.rollText, 'ROLL', '#06220f');
    this.setText(this.info, `Hand ${this.hand} of ${HANDS}: roll the dice`);
  }

  roll() {
    for (const d of this.dice) if (!d.userData.held) d.userData.v = randInt(1, 6);
    this.rolls++;
    this.audio.thud();
    for (const d of this.dice) this.setText(d.userData.label, d.userData.v, '#1b2233');
    const [pts, name] = evalDice(this.dice.map((d) => d.userData.v));
    this.setText(this.info, `${name} (${pts})  ·  roll ${this.rolls} of 3`);
    this.setText(this.rollText, this.rolls >= 3 ? 'NO ROLLS' : 'ROLL AGAIN', '#06220f');
  }

  bank() {
    if (this.rolls === 0) return;
    const [pts, name] = evalDice(this.dice.map((d) => d.userData.v));
    this.score += pts;
    this.hud.toast(`${name}: +${pts}`, 900);
    pts ? this.audio.good() : this.audio.bad();
    if (this.hand >= HANDS) { this.audio.win(); this.end(this.score, `Eight hands, ${this.score} points.`); return; }
    this.hand++;
    this.newHand();
  }

  update(dt) {
    if (this.clickedNow()) {
      const die = this.rolls > 0 && this.rolls < 3 ? this.pickAt(this.dice) : null;
      if (die) {
        const d = die.object.userData; d.held = !d.held;
        this.setText(this.holdMarks[d.i], d.held ? 'HELD' : '');
        die.object.material.color.set(d.held ? PALETTE.cyan : 0xf2f6ff); die.object.material.emissive.set(die.object.material.color);
      } else if (this.pickAt([this.rollBtn])) { if (this.rolls < 3) this.roll(); }
      else if (this.pickAt([this.scoreBtn])) this.bank();
    }
    if (this.input.hit('Enter')) this.bank();
    if (this.input.hit('Space') && this.rolls < 3) this.roll();
    for (const d of this.dice) if (this.rolls === 0 || this.rolls >= 3 || !d.userData.held) { d.material.color.set(0xf2f6ff); d.material.emissive.set(0xf2f6ff); }
    this.fx(dt);
    this.stat('Hand', `${this.hand}/${HANDS}`);
    this.stat('Score', this.score);
  }
}
