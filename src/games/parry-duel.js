import { Flat, PALETTE } from '../engine/Flat.js';
import { pick } from '../engine/utils.js';

const DIRS = [
  { key: ['KeyA', 'ArrowLeft'], arrow: '←', x: -5 },
  { key: ['KeyW', 'ArrowUp'], arrow: '↑', x: 0 },
  { key: ['KeyD', 'ArrowRight'], arrow: '→', x: 5 },
];

export default class ParryDuel extends Flat {
  start() {
    this.frame({ top: '#2a1a1a', bottom: '#0a0505' });
    this.foe = this.rect(0, 3.5, 3, 4, PALETTE.red);
    this.me = this.rect(0, -4.5, 2, 2.6, PALETTE.cyan);
    this.sign = this.text('', 0, 3.5, 3, { width: 3, color: '#ffffff' });
    this.zones = DIRS.map((d) => this.rect(d.x, -1.2, 4, 0.5, 0x2a3350, { d: 0.3, shine: 0.2 }));
    this.msg = this.text('', 0, 7.2, 1, { width: 16, color: '#ffc861' });
    this.lives = 3;
    this.foeHp = 4;
    this.round = 1;
    this.parries = 0;
    this.state = 'rest';
    this.t = 1;
    this.hud.hint('The enemy shows where the next blow comes from · press that arrow (or A / W / D) in time to parry · three hits and you are out');
  }

  update(dt) {
    this.t -= dt;
    if (this.state === 'rest' && this.t <= 0) {
      this.dir = pick([0, 1, 2]);
      this.window = Math.max(0.35, 1.0 - this.round * 0.09 - (4 - this.foeHp) * 0.02);
      this.left = this.window;
      this.state = 'telegraph';
      this.setText(this.sign, DIRS[this.dir].arrow, '#ffc861');
      this.foe.position.x = DIRS[this.dir].x * 0.4;
      this.setText(this.msg, 'Parry it!');
    } else if (this.state === 'telegraph') {
      this.left -= dt;
      let pressed = -1;
      DIRS.forEach((d, i) => { if (this.input.hit(...d.key)) pressed = i; });
      if (pressed < 0 && this.clickedNow()) { const x = this.mouse().x; pressed = x < -2.5 ? 0 : x > 2.5 ? 2 : 1; }
      if (pressed >= 0) {
        if (pressed === this.dir) this.parried(); else this.hurt('Wrong way!');
      } else if (this.left <= 0) this.hurt('Too slow!');
    }
    this.fx(dt);
    this.stat('Round', this.round);
    this.stat('Lives', this.lives, this.lives === 1);
    this.stat('Score', this.score);
  }

  parried() {
    this.parries++; this.score += 10; this.foeHp--; this.audio.good();
    this.pop(DIRS[this.dir].x, -1.2, PALETTE.lime, 12);
    this.setText(this.sign, '', '#fff'); this.foe.position.x = 0;
    if (this.foeHp <= 0) {
      this.score += 50; this.round++; this.foeHp = 4 + Math.floor(this.round / 3); this.audio.win(); this.hud.toast('Enemy defeated!', 900);
    }
    this.state = 'rest'; this.t = Math.max(0.35, 0.9 - this.round * 0.05);
  }

  hurt(why) {
    this.lives--; this.audio.bad(); this.setText(this.msg, why, '#ff5f6d');
    this.setText(this.sign, '', '#fff'); this.foe.position.x = 0;
    if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You made ${this.parries} parries and beat ${this.round - 1} enem${this.round === 2 ? 'y' : 'ies'}.`); return; }
    this.state = 'rest'; this.t = 1;
  }
}
