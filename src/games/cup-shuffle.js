import { Flat, PALETTE } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

export default class CupShuffle extends Flat {
  start() {
    this.frame({ top: '#2a1a12', bottom: '#0a0604' });
    this.rect(0, -3.2, 22, 0.4, 0x6b4a2a, { z: -0.4 });
    this.cups = [0, 1, 2].map((i) => {
      const c = this.rect(-6 + i * 6, -1.2, 3.4, 4, PALETTE.red, { d: 1 });
      c.userData = { slot: i, x: -6 + i * 6 };
      return c;
    });
    this.ball = this.disc(0, -2.6, 0.7, PALETTE.amber, { z: -0.1 });
    this.level = 1;
    this.lives = 3;
    this.right = 0;
    this.state = 'show';
    this.swaps = 0;
    this.swapT = 0;
    this.timer = 1.2;
    this.msg = this.text('', 0, 6, 1.1, { width: 16, color: '#ffc861' });
    this.newRound();
    this.hud.hint('Watch which cup hides the ball · after the shuffle click the right cup · three wrong guesses and it is over');
  }

  newRound() {
    this.under = randInt(0, 2);
    this.cups.forEach((c, i) => { c.userData.slot = i; c.userData.x = -6 + i * 6; c.position.x = c.userData.x; c.position.y = -1.2; });
    this.ball.position.x = this.cups[this.under].position.x;
    this.ball.visible = true;
    this.cups[this.under].position.y = 1.4;
    this.state = 'show';
    this.timer = 1.3;
    this.swaps = 4 + this.level * 2;
    this.setText(this.msg, `Round ${this.level}: watch the ball`);
  }

  update(dt) {
    const speed = 5 + this.level * 1.4;
    if (this.state === 'show') {
      this.timer -= dt;
      if (this.timer <= 0) { this.cups[this.under].position.y = -1.2; this.ball.visible = false; this.state = 'swap'; this.pickSwap(); this.setText(this.msg, 'Shuffling...'); }
    } else if (this.state === 'swap') {
      this.swapT += dt * speed;
      const t = Math.min(1, this.swapT);
      const [a, b] = this.pair;
      a.position.x = a.userData.x + (b.userData.x - a.userData.x) * t; b.position.x = b.userData.x + (a.userData.x - b.userData.x) * t;
      a.position.y = -1.2 + Math.sin(t * Math.PI) * 1.2; b.position.y = -1.2 - Math.sin(t * Math.PI) * 0.4;
      if (t >= 1) {
        const ax = a.userData.x; a.userData.x = b.userData.x; b.userData.x = ax;
        a.position.y = -1.2; b.position.y = -1.2;
        this.swaps--;
        if (this.swaps <= 0) { this.state = 'pick'; this.setText(this.msg, 'Click the cup with the ball'); } else this.pickSwap();
      }
    } else if (this.state === 'pick' && this.clickedNow()) {
      const hit = this.pickAt(this.cups);
      if (hit) {
        const cup = hit.object;
        const win = this.cups.indexOf(cup) === this.under;
        cup.position.y = 1.4;
        this.ball.position.x = this.cups[this.under].position.x; this.ball.visible = true; this.cups[this.under].position.y = 1.4;
        this.state = 'reveal'; this.timer = 1.2;
        if (win) { this.right++; this.score += 100 * this.level; this.level++; this.audio.win(); this.setText(this.msg, 'Correct!', '#7bffb0'); }
        else { this.lives--; this.audio.bad(); this.setText(this.msg, 'Wrong cup', '#ff5f6d'); }
      }
    } else if (this.state === 'reveal') {
      this.timer -= dt;
      if (this.timer <= 0) { if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You found the ball ${this.right} times.`); return; } this.newRound(); }
    }
    this.fx(dt);
    this.stat('Round', this.level);
    this.stat('Lives', this.lives, this.lives === 1);
  }

  pickSwap() {
    let i = randInt(0, 2); let j = randInt(0, 2);
    while (j === i) j = randInt(0, 2);
    this.pair = [this.cups[i], this.cups[j]];
    this.swapT = 0;
  }
}
