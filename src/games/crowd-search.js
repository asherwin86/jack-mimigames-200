import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

export const BODY = [{ n: 'red', c: PALETTE.red }, { n: 'green', c: PALETTE.lime }, { n: 'blue', c: PALETTE.cyan }, { n: 'pink', c: PALETTE.pink }, { n: 'yellow', c: PALETTE.amber }];
export const HAT = [{ n: 'white', c: 0xffffff }, { n: 'purple', c: 0x8a5acf }, { n: 'orange', c: 0xe8742a }, { n: 'black', c: 0x222233 }, { n: 'brown', c: 0x8a5a2a }];
/** A crowd of n (body, hat) pairs where exactly one person is the target pair. */
export function makeCrowd(n, rng = Math.random) {
  const target = [Math.floor(rng() * BODY.length), Math.floor(rng() * HAT.length)];
  const crowd = [{ body: target[0], hat: target[1] }];
  while (crowd.length < n) {
    const b = Math.floor(rng() * BODY.length); const h = Math.floor(rng() * HAT.length);
    if (b === target[0] && h === target[1]) continue;
    crowd.push({ body: b, hat: h });
  }
  return { target, crowd };
}
const TIME = 90;

export default class CrowdSearch extends Flat {
  start() {
    this.frame({ top: '#2a2a3a', bottom: '#08080f' });
    this.ask = this.text('', 0, 8.2, 1.0, { width: 18, color: '#ffc861' });
    this.people = []; this.found = 0; this.timeLeft = TIME;
    this.deal();
    this.hud.hint('Find the one person who matches the description exactly (the right body colour AND the right hat) and click them · wrong clicks cost three seconds · 90 seconds');
  }

  deal() {
    for (const p of this.people) { this.remove(p.userData.hat); this.remove(p); }
    this.people = [];
    const n = Math.min(70, 24 + this.found * 4);
    const { target, crowd } = makeCrowd(n);
    this.target = target;
    crowd.forEach((c, k) => {
      const p = this.disc(rand(-FW + 1, FW - 1), rand(FB + 1, FT - 2), 0.5, BODY[c.body].c, { z: 0.2 });
      const hat = this.rect(p.position.x, p.position.y + 0.55, 0.7, 0.28, HAT[c.hat].c, { z: 0.3, d: 0.3 });
      p.userData = { hat, isTarget: k === 0, vx: rand(-1, 1), vy: rand(-1, 1) };
      this.people.push(p);
    });
    this.setText(this.ask, `Find the ${BODY[target[0]].n} person in the ${HAT[target[1]].n} hat`);
  }

  update(dt) {
    this.timeLeft -= dt;
    for (const p of this.people) {
      const u = p.userData;
      p.position.x += u.vx * dt; p.position.y += u.vy * dt;
      if (p.position.x < -FW + 0.6 || p.position.x > FW - 0.6) u.vx = -u.vx;
      if (p.position.y < FB + 0.6 || p.position.y > FT - 1.6) u.vy = -u.vy;
      if (Math.random() < dt * 0.4) { u.vx = rand(-1.3, 1.3); u.vy = rand(-1.3, 1.3); }
      u.hat.position.set(p.position.x, p.position.y + 0.55, 0.3);
    }
    if (this.clickedNow()) {
      const h = this.pickAt(this.people);
      if (h) {
        if (h.object.userData.isTarget) { this.found++; this.score += 10 + Math.max(0, Math.floor(this.timeLeft / 6)); this.audio.good(); this.pop(h.object.position.x, h.object.position.y, PALETTE.amber, 12); this.deal(); }
        else { this.timeLeft -= 3; this.audio.bad(); }
      }
    }
    this.fx(dt);
    this.stat('Found', this.found);
    this.stat('Time', Math.ceil(Math.max(0, this.timeLeft)), this.timeLeft < 15);
    if (this.timeLeft <= 0) { this.audio.win(); this.end(this.score, `You spotted ${this.found} people in the crowd.`); }
  }
}
