import { Flat, FW, PALETTE, clamp } from '../engine/Flat.js';

const ROUNDS = 5;

export default class TugOfWar extends Flat {
  start() {
    this.frame({ top: '#2a2a12', bottom: '#0a0a03' });
    this.rect(0, -1, FW * 2, 0.3, 0x6b4a2a, { z: -0.3 });
    this.rope = this.rect(0, 1, 16, 0.35, 0xd9b26a);
    this.flag = this.rect(0, 1, 0.9, 2.2, PALETTE.red, { z: 0.2 });
    this.rect(-9.5, 1, 0.2, 4, PALETTE.cyan, { z: -0.2 }); this.rect(9.5, 1, 0.2, 4, PALETTE.pink, { z: -0.2 });
    this.you = this.rect(-3, 1.2, 1.4, 2.4, PALETTE.cyan);
    this.cpu = this.rect(3, 1.2, 1.4, 2.4, PALETTE.pink);
    this.mark = 0;
    this.round = 1;
    this.wins = 0;
    this.last = '';
    this.msg = this.text('', 0, 5.5, 1.1, { width: 16, color: '#ffc861' });
    this.newRound();
    this.hud.hint('Hit A and D one after the other, as fast as you can, to haul the flag to your side · five rounds, the other side gets stronger');
  }

  newRound() {
    this.mark = 0; this.pause = 0.8;
    this.setText(this.msg, `Round ${this.round}: pull!`);
  }

  update(dt) {
    if (this.pause > 0) this.pause -= dt;
    else {
      const a = this.input.hit('KeyA', 'ArrowLeft'); const d = this.input.hit('KeyD', 'ArrowRight');
      if ((a && this.last !== 'a') || (d && this.last !== 'd')) { this.mark -= 0.075; this.last = a ? 'a' : 'd'; this.audio.blip(2); }
      else if (this.clickedNow()) this.mark -= 0.04;
      this.mark += (0.55 + this.round * 0.22 + Math.sin(this.time * 3) * 0.1) * dt * 0.2;
      this.mark = clamp(this.mark, -1, 1);
      if (this.mark <= -1) { this.wins++; this.score += 100 + Math.max(0, 5 - this.round) * 10; this.audio.win(); this.round++; if (this.round > ROUNDS) { this.end(this.score, `You won all ${ROUNDS} rounds.`); return; } this.newRound(); }
      else if (this.mark >= 1) { this.audio.lose(); this.end(this.score, `You won ${this.wins} round${this.wins === 1 ? '' : 's'}.`); return; }
    }
    const x = this.mark * 8;
    this.flag.position.x = x; this.you.position.x = x - 3; this.cpu.position.x = x + 3;
    this.fx(dt);
    this.stat('Round', `${Math.min(this.round, ROUNDS)}/${ROUNDS}`);
    this.stat('Score', this.score);
  }
}
