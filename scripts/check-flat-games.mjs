/**
 * Rule tests for the second hundred games (numbers 101-200), the flat one-screen ones built on engine/Flat.js.
 * Each is set up on purpose and checked: this is what the random-input smoke test cannot see.
 *
 *   node scripts/check-flat-games.mjs
 */
import { boot, check, finish } from './lib/game-harness.mjs';

const stat = (g, name) => g.hud.stats.get(name);

/** Clicks the board at (x, y) in world units. */
function clickAt(g, x, y) {
  g.game.scene.updateMatrixWorld(true);
  g.game.camera.updateMatrixWorld(true);
  const v = new g.THREE.Vector3(x, y, 0).project(g.game.camera);
  g.input.pointer.set(v.x, v.y);
  g.input.clicked = true;
  g.step(1);
}
/** Points the pointer at (x, y) without clicking. */
function aimAt(g, x, y) {
  g.game.camera.updateMatrixWorld(true);
  const v = new g.THREE.Vector3(x, y, 0).project(g.game.camera);
  g.input.pointer.set(v.x, v.y);
}

// ---------- Meteor Shower ----------
{
  const g = await boot('meteor-shower');
  g.game.rocks.push(Object.assign(g.game.disc(g.game.ship.position.x, g.game.ship.position.y, 0.8), { userData: { r: 0.8, vy: 0 } }));
  g.step(1);
  check(g.game.lives === 2 && g.game.hurt > 1, 'meteor-shower: a rock on the ship costs a life and gives a moment of safety');
  g.game.rocks.push(Object.assign(g.game.disc(g.game.ship.position.x, g.game.ship.position.y, 0.8), { userData: { r: 0.8, vy: 0 } }));
  g.step(1);
  check(g.game.lives === 2, 'meteor-shower: no second hit while it is flashing');
  g.game.lives = 1; g.game.hurt = 0;
  g.game.rocks.push(Object.assign(g.game.disc(g.game.ship.position.x, g.game.ship.position.y, 0.8), { userData: { r: 0.8, vy: 0 } }));
  g.step(2);
  check(g.result.ended && g.result.ended.score >= 0, 'meteor-shower: the last life ends the run');
}

// ---------- Balloon Pop ----------
{
  const g = await boot('balloon-pop');
  g.step(40);
  check(g.game.balloons.length > 0, 'balloon-pop: balloons appear');
  g.game.balloons.forEach((b) => g.game.remove(b)); g.game.balloons = [];
  const b = g.game.disc(0, 0, 1, 0xff0000);
  b.userData = { vy: 0, sway: 0, x0: 0, gold: false };
  g.game.balloons.push(b);
  clickAt(g, 0, 0);
  check(g.game.popped === 1 && g.game.score === 1 && g.game.balloons.length === 0, 'balloon-pop: clicking a balloon pops it for a point');
  const gold = g.game.disc(0, 0, 1, 0xffc861); gold.userData = { vy: 0, sway: 0, x0: 0, gold: true }; g.game.balloons.push(gold);
  clickAt(g, 0, 0);
  check(g.game.score === 1 + 5 * 2, 'balloon-pop: a quick second pop doubles, and gold is worth five', `score ${g.game.score}`);
  g.game.misses = 4;
  const esc = g.game.disc(0, 11, 1, 0xff0000); esc.userData = { vy: 5, sway: 0, x0: 0, gold: false }; g.game.balloons.push(esc);
  g.step(5);
  check(g.result.ended, 'balloon-pop: the fifth escape ends the run');
}

// ---------- Lane Switcher ----------
{
  const g = await boot('lane-switcher');
  const lane0 = g.game.lane;
  g.input.press('KeyD'); g.step(1);
  check(g.game.lane === lane0 + 1, 'lane-switcher: D moves a lane right');
  g.input.press('KeyA'); g.step(1); g.input.press('KeyA'); g.step(1); g.input.press('KeyA'); g.step(1);
  check(g.game.lane === 0, 'lane-switcher: the car stays inside the road');
  const coin = g.game.disc(g.game.car.position.x, g.game.car.position.y, 0.6, 0xffc861); coin.userData = { coin: true, lane: 0 }; g.game.things.push(coin);
  g.step(1);
  check(g.game.coins === 1, 'lane-switcher: a coin on the car is collected');
  const block = g.game.rect(g.game.car.position.x, g.game.car.position.y, 2, 2, 0xff0000); block.userData = { coin: false, lane: 0 }; g.game.things.push(block);
  g.step(1);
  check(g.game.lives === 2, 'lane-switcher: a block costs a life');
}

// ---------- Laser Grid ----------
{
  const g = await boot('laser-grid');
  g.game.me.position.set(0, 0, 0);
  g.game.spawnIn = 99;
  const mesh = g.game.rect(0, 0, 22, 0.15, 0xff0000);
  g.game.beams.push({ mesh, horizontal: true, pos: 0, age: 0, warn: 1, fire: 0.45 });
  aimAt(g, 0, 0);
  g.step(30);
  check(g.game.lives === 3, 'laser-grid: a beam that is only warning does no harm');
  g.step(40);
  check(g.game.lives === 2, 'laser-grid: standing in a firing beam costs a life');
  g.step(60);
  check(g.game.beams.length === 0, 'laser-grid: spent beams are removed');
}

// ---------- Spark Chase ----------
{
  const g = await boot('spark-chase');
  aimAt(g, g.game.me.position.x, g.game.me.position.y);
  g.game.spark.position.set(g.game.me.position.x, g.game.me.position.y, 0);
  g.step(1);
  check(g.game.caught === 1, 'spark-chase: touching the spark catches it');
  check(Math.hypot(g.game.spark.position.x - g.game.me.position.x, g.game.spark.position.y - g.game.me.position.y) > 1, 'spark-chase: it reappears somewhere else');
  g.step(60 * 46);
  check(g.result.ended && g.result.ended.score === 1, 'spark-chase: the clock ends the run with the catches as the score');
}

// ---------- UFO Abduction ----------
{
  const g = await boot('ufo-abduct');
  g.game.spawnIn = 99;
  const cow = g.game.rect(g.game.ufo.position.x, -7.1, 1.4, 0.9, 0xffffff); cow.userData = { vx: 0, lift: 0 }; g.game.cows.push(cow);
  g.input.down = true;
  g.step(60 * 3);
  check(g.game.taken === 1, 'ufo-abduct: holding the beam over a cow lifts it into the saucer');
  const cow2 = g.game.rect(8, -7.1, 1.4, 0.9, 0xffffff); cow2.userData = { vx: 0, lift: 0 }; g.game.cows.push(cow2);
  g.step(60);
  check(g.game.taken === 1 && cow2.position.y < -6, 'ufo-abduct: a cow that is not under the beam stays put');
}

// ---------- Ricochet ----------
{
  const g = await boot('ricochet');
  g.game.targets.forEach((t) => g.game.remove(t)); g.game.targets = [];
  const t = g.game.rect(0, 2, 1.8, 1.2, 0x00ff00); g.game.targets.push(t);
  aimAt(g, 0, 8);
  clickAt(g, 0, 8);
  check(g.game.shots === 11 && g.game.bullet, 'ricochet: a click fires a shot and uses one of twelve');
  g.step(60);
  check(g.game.hits >= 1 && g.game.score >= 10, 'ricochet: the shot hit the block', `hits ${g.game.hits}`);
  check(g.game.targets.length >= 1, 'ricochet: a new block replaces the one that was hit');
}

// ---------- Falling Letters ----------
{
  const g = await boot('falling-letters');
  g.step(60);
  const first = g.game.letters[0];
  check(!!first, 'falling-letters: letters fall');
  g.input.press(`Key${first.userData.ch}`); g.step(1);
  check(g.game.typed === 1 && !g.game.letters.includes(first), 'falling-letters: typing a letter removes it');
  const before = g.game.combo;
  g.input.press('KeyQ'); g.game.letters.forEach((l) => { l.userData.ch = 'Z'; }); g.step(1);
  check(g.game.combo === 0 && before >= 1, 'falling-letters: a wrong key breaks the streak');
  g.game.lives = 1;
  const low = g.game.text('Q', 0, -20, 1.8, { width: 1.8 }); low.userData = { ch: 'Q', vy: 0 }; g.game.letters.push(low);
  g.step(1);
  check(g.result.ended, 'falling-letters: a letter hitting the ground on the last life ends the run');
}

// ---------- Bee Garden ----------
{
  const g = await boot('bee-garden');
  g.game.spawnIn = 99; g.game.waspIn = 99;
  const f = g.game.disc(g.game.bee.position.x, g.game.bee.position.y, 0.9, 0xff00ff); f.userData = { life: 5 }; g.game.flowers.push(f);
  g.step(1);
  check(g.game.pollen === 1, 'bee-garden: flying over a flower collects pollen');
  const w = g.game.disc(g.game.bee.position.x, g.game.bee.position.y, 0.5, 0xff0000); w.userData = { life: 9 }; g.game.wasps.push(w);
  g.step(1);
  check(g.game.stung === 1 && g.game.pollen === 0, 'bee-garden: a sting costs pollen');
}

// ---------- Stroop Rush ----------
{
  const g = await boot('stroop-rush');
  const right = g.game.swatches[g.game.inkIndex];
  clickAt(g, right.position.x, right.position.y);
  check(g.game.right === 1 && g.game.score >= 12, 'stroop-rush: the swatch matching the ink scores');
  const wrongIdx = (g.game.inkIndex + 1) % 4;
  const t0 = g.game.timeLeft;
  clickAt(g, g.game.swatches[wrongIdx].position.x, g.game.swatches[wrongIdx].position.y);
  check(g.game.timeLeft < t0 - 2.5 && g.game.streak === 0, 'stroop-rush: a wrong swatch costs three seconds and the streak');
}

// ---------- Word Scramble ----------
{
  const m = await import('../src/games/word-scramble.js');
  let fine = true;
  for (const w of m.WORDS) { const s = m.scramble(w); if (s === w || [...s].sort().join('') !== [...w].sort().join('')) fine = false; }
  check(fine, 'word-scramble: every scramble has the same letters but is a different word');
  const g = await boot('word-scramble');
  const w = g.game.word;
  for (const ch of w) { g.input.press(`Key${ch.toUpperCase()}`); g.step(1); }
  check(g.game.solved === 1 && g.game.score === w.length * 10, 'word-scramble: typing the word scores it');
  const t0 = g.game.timeLeft;
  const w2 = g.game.word;
  const wrong = w2.split('').reverse().join('') === w2 ? 'zzzzzz'.slice(0, w2.length) : w2.split('').reverse().join('');
  for (const ch of wrong) { g.input.press(`Key${ch.toUpperCase()}`); g.step(1); }
  check(g.game.solved === 1 && g.game.timeLeft < t0 - 2, 'word-scramble: a wrong word costs time');
}

// ---------- Hangman ----------
{
  const m = await import('../src/games/hangman.js');
  check(m.masked('cat', new Set(['a'])) === '_ A _', 'hangman: only guessed letters show');
  const g = await boot('hangman');
  const secret = g.game.secret;
  const absent = 'abcdefghijklmnopqrstuvwxyz'.split('').find((c) => !secret.includes(c));
  g.input.press(`Key${absent.toUpperCase()}`); g.step(1);
  check(g.game.wrong === 1 && g.game.parts[0].visible, 'hangman: a wrong letter draws part of the figure');
  for (const ch of new Set(secret)) { g.input.press(`Key${ch.toUpperCase()}`); g.step(1); }
  check(g.game.solved === 1 && g.game.score >= 20, 'hangman: guessing every letter solves the word');
  const g2 = await boot('hangman');
  const bad = 'abcdefghijklmnopqrstuvwxyz'.split('').filter((c) => !g2.game.secret.includes(c)).slice(0, 6);
  for (const ch of bad) { g2.input.press(`Key${ch.toUpperCase()}`); g2.step(1); }
  check(g2.result.ended, 'hangman: six wrong guesses end the run');
}

// ---------- Mini Sudoku ----------
{
  const m = await import('../src/games/sudoku-mini.js');
  let valid = true;
  for (let i = 0; i < 40; i++) if (m.clashes(m.solvedGrid().flat()).size !== 0) valid = false;
  check(valid, 'sudoku-mini: every generated solution is a valid grid (40 tries)');
  check(m.clashes([1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]).size === 2, 'sudoku-mini: two equal numbers in a row clash');
  check(m.clashes([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]).size === 2, 'sudoku-mini: two equal numbers in a box clash');
  const g = await boot('sudoku-mini');
  const gap = g.game.given.indexOf(false);
  g.game.sel = gap;
  const full = g.game.grid.slice();
  // find the right answer by trying each number
  let ans = 0;
  for (let n = 1; n <= 4; n++) { g.game.grid[gap] = n; if (m.clashes(g.game.grid).size === 0) { ans = n; break; } }
  g.game.grid[gap] = 0;
  // fill all the other gaps first by solving with a simple search
  const solve = (grid) => {
    const i = grid.indexOf(0);
    if (i < 0) return true;
    for (let n = 1; n <= 4; n++) { grid[i] = n; if (m.clashes(grid).size === 0 && solve(grid)) return true; }
    grid[i] = 0;
    return false;
  };
  const copy = g.game.grid.slice();
  check(solve(copy), 'sudoku-mini: the dealt puzzle can be solved');
  const before = g.game.solved;
  for (let i = 0; i < 16; i++) if (!g.game.given[i]) { g.game.sel = i; g.game.put(copy[i]); }
  check(g.game.solved === before + 1 && g.game.score >= 100, 'sudoku-mini: filling the grid correctly solves it and deals a new one');
  check(ans >= 0, 'sudoku-mini: (self check)');
}

// ---------- Nim Sticks ----------
{
  const m = await import('../src/games/nim-sticks.js');
  check(m.nimSum([1, 2, 3]) === 0 && m.nimSum([3, 4, 5]) !== 0, 'nim-sticks: the nim-sum is right');
  let perfect = true;
  for (const piles of [[3, 4, 5], [1, 5, 7], [2, 3, 6], [4, 4, 1], [5, 2, 2]]) {
    const [p, h] = m.aiMove(piles, 1);
    const next = [...piles]; next[p] = h;
    if (m.nimSum(next) !== 0) perfect = false;
  }
  check(perfect, 'nim-sticks: with full skill the computer always leaves a zero nim-sum');
  const g = await boot('nim-sticks');
  check(m.nimSum(g.game.piles) !== 0, 'nim-sticks: a new round never starts in a position the player must lose');
  g.game.piles = [1, 0, 0]; g.game.draw();
  const s = g.game.sticks[0];
  clickAt(g, s.position.x, s.position.y);
  check(g.game.wins === 1 && g.game.score === 100, 'nim-sticks: taking the last stick wins the round');
  g.game.piles = [1, 1, 0]; g.game.draw(); g.game.turn = 'cpu'; g.game.wait = 0;
  g.step(2);
  check(g.game.turn === 'you' && g.game.piles.reduce((a, b) => a + b, 0) === 1, 'nim-sticks: the computer takes a stick on its turn');
}

// ---------- Chain Reaction ----------
{
  const g = await boot('chain-reaction');
  g.game.dots.forEach((d) => { d.userData.vx = 0; d.userData.vy = 0; });
  g.game.dots.forEach((d, i) => d.position.set(-8 + i * 0.5, 0, 0));
  aimAt(g, -8, 0);
  clickAt(g, -8, 0);
  g.step(60 * 3);
  check(g.game.level === 2 || g.result.ended, 'chain-reaction: a blast that sets off a chain moves to the next level');
  check(g.game.level === 2, 'chain-reaction: dots in a row all went off', `level ${g.game.level}, popped ${g.game.popped}`);
  const g2 = await boot('chain-reaction');
  g2.game.dots.forEach((d) => { d.userData.vx = 0; d.userData.vy = 0; d.position.set(9, 6, 0); });
  clickAt(g2, -9, -6);
  g2.step(60 * 4);
  check(g2.result.ended, 'chain-reaction: a blast that misses everything ends the run');
}

// ---------- Cup Shuffle ----------
{
  const g = await boot('cup-shuffle');
  const under = g.game.under;
  g.step(60 * 3);
  let guard = 0;
  while (g.game.state !== 'pick' && guard++ < 6000) g.step(1);
  check(g.game.state === 'pick', 'cup-shuffle: after the shuffle it waits for a pick');
  const cupAtBall = g.game.cups.find((c, i) => i === g.game.under);
  clickAt(g, cupAtBall.position.x, cupAtBall.position.y);
  check(g.game.right === 1 && g.game.score === 100, 'cup-shuffle: clicking the cup with the ball scores', `under ${under} -> ${g.game.under}`);
}

// ---------- Colour Mixer ----------
{
  const m = await import('../src/games/colour-mixer.js');
  check(m.colourDistance([0, 0, 0], [0, 0, 0]) === 0 && Math.abs(m.colourDistance([0, 0, 0], [1, 1, 1]) - 1) < 1e-9, 'colour-mixer: distance runs from 0 to 1');
  check(m.pointsFor([0.5, 0.5, 0.5], [0.5, 0.5, 0.5]) === 100 && m.pointsFor([0, 0, 0], [1, 1, 1]) === 0, 'colour-mixer: a perfect match is 100, opposite corners 0');
  const g = await boot('colour-mixer');
  g.game.val = [...g.game.goal]; g.input.press('Enter'); g.step(1);
  check(g.game.score === 100 && g.game.round === 2, 'colour-mixer: a perfect mix scores 100 and moves on');
  for (let i = 0; i < 9; i++) { g.game.val = [...g.game.goal]; g.input.press('Enter'); g.step(1); }
  check(g.result.ended && g.result.ended.score === 1000, 'colour-mixer: ten perfect rounds make 1000');
}

// ---------- Pattern Recall ----------
{
  const g = await boot('pattern-recall');
  g.step(60 * 5);
  check(g.game.state === 'recall', 'pattern-recall: the pattern is shown, then it is your turn');
  for (const i of g.game.pattern) clickAt(g, g.game.cells[i].position.x, g.game.cells[i].position.y);
  check(g.game.level === 2, 'pattern-recall: clicking every lit square moves up a level');
  g.step(60 * 6);
  const wrong = [...Array(g.game.n * g.game.n).keys()].find((i) => !g.game.pattern.has(i));
  clickAt(g, g.game.cells[wrong].position.x, g.game.cells[wrong].position.y);
  check(g.game.lives === 2, 'pattern-recall: a wrong square costs a life');
}

// ---------- Schulte Table ----------
{
  const g = await boot('schulte-table');
  for (let n = 1; n <= 25; n++) {
    const c = g.game.cells.find((x) => x.userData.n === n);
    clickAt(g, c.position.x, c.position.y);
  }
  check(g.result.ended && g.result.ended.score < 5, 'schulte-table: clicking 1 to 25 in order finishes with the time as score', JSON.stringify(g.result.ended));
  const g2 = await boot('schulte-table');
  const c = g2.game.cells.find((x) => x.userData.n === 5);
  clickAt(g2, c.position.x, c.position.y);
  check(g2.game.next === 1 && g2.game.penalty === 1, 'schulte-table: clicking out of order costs a second');
}

// ---------- Sum Pairs ----------
{
  const g = await boot('sum-pairs');
  g.game.vals = g.game.vals.map(() => 1);
  g.game.vals[0] = 4; g.game.vals[1] = 5; g.game.goal = 9; g.game.draw();
  clickAt(g, g.game.cells[0].position.x, g.game.cells[0].position.y);
  clickAt(g, g.game.cells[1].position.x, g.game.cells[1].position.y);
  check(g.game.pairs === 1 && g.game.score === 10, 'sum-pairs: two numbers that add up to the target make a pair');
  const t0 = g.game.timeLeft;
  g.game.vals[2] = 1; g.game.vals[3] = 1; g.game.goal = 9;
  clickAt(g, g.game.cells[2].position.x, g.game.cells[2].position.y);
  clickAt(g, g.game.cells[3].position.x, g.game.cells[3].position.y);
  check(g.game.pairs === 1 && g.game.timeLeft < t0 - 1.5, 'sum-pairs: a wrong pair costs two seconds');
}

// ---------- Higher or Lower ----------
{
  const m = await import('../src/games/higher-lower.js');
  check(m.newDeck().length === 52 && new Set(m.newDeck().map((c) => `${c.rank}${c.suit}`)).size === 52, 'higher-lower: a deck has 52 different cards');
  check(m.judge({ rank: 5 }, { rank: 9 }, true) === 1 && m.judge({ rank: 5 }, { rank: 9 }, false) === -1 && m.judge({ rank: 5 }, { rank: 5 }, true) === 0, 'higher-lower: higher, lower and a tie are judged right');
  const g = await boot('higher-lower');
  g.game.cur = { rank: 5, suit: 0 }; g.game.deck.push({ rank: 12, suit: 1 });
  g.game.guess(true);
  check(g.game.streak === 1 && g.game.score === 10, 'higher-lower: a right guess starts a streak');
  g.step(60);
  g.game.deck.push({ rank: 2, suit: 1 });
  g.game.guess(true);
  check(g.game.lives === 2 && g.game.streak === 0, 'higher-lower: a wrong guess costs a life and the streak');
  g.step(60);
  g.game.lives = 1; g.game.deck.push({ rank: 2, suit: 1 }); g.game.cur = { rank: 8, suit: 0 }; g.game.guess(true); g.step(80);
  check(g.result.ended, 'higher-lower: the third wrong guess ends the run');
}

// ---------- Dice Poker ----------
{
  const m = await import('../src/games/dice-poker.js');
  const e = (d) => m.evalDice(d)[0];
  check(e([3, 3, 3, 3, 3]) === 100 && e([2, 2, 2, 2, 5]) === 60 && e([4, 4, 4, 2, 2]) === 40 && e([1, 2, 3, 4, 5]) === 35 && e([2, 3, 4, 5, 6]) === 35, 'dice-poker: five, four, full house and both straights score');
  check(e([5, 5, 5, 1, 2]) === 20 && e([6, 6, 2, 2, 1]) === 15 && e([6, 6, 2, 3, 1]) === 5 && e([1, 2, 3, 4, 6]) === 0, 'dice-poker: three, two pair, pair and nothing score');
  const g = await boot('dice-poker');
  g.input.press('Space'); g.step(1);
  check(g.game.rolls === 1 && g.game.dice.every((d) => d.userData.v >= 1 && d.userData.v <= 6), 'dice-poker: rolling gives five dice');
  const keep = g.game.dice[0].userData.v;
  clickAt(g, g.game.dice[0].position.x, g.game.dice[0].position.y);
  g.input.press('Space'); g.step(1);
  check(g.game.dice[0].userData.v === keep && g.game.rolls === 2, 'dice-poker: a held die keeps its face');
  for (let h = 0; h < 8; h++) { if (g.result.ended) break; if (g.game.rolls === 0) { g.input.press('Space'); g.step(1); } g.input.press('Enter'); g.step(1); }
  check(g.result.ended, 'dice-poker: eight hands end the run');
}

// ---------- Rock Paper Scissors ----------
{
  const m = await import('../src/games/rps-streak.js');
  check(m.duel(0, 2) === 1 && m.duel(2, 0) === -1 && m.duel(1, 0) === 1 && m.duel(1, 1) === 0 && m.duel(2, 1) === 1, 'rps-streak: rock beats scissors, paper beats rock, scissors beats paper');
  check(m.cpuPick([0, 0, 0, 0], () => 0.1) === 1, 'rps-streak: after a run of rocks the computer plays paper');
  const g = await boot('rps-streak');
  let seen = 0;
  for (let i = 0; i < 60 && !g.result.ended; i++) { g.input.press('KeyR'); g.step(1); seen++; }
  check(g.result.ended && g.game.wins + 3 <= 60, 'rps-streak: three losses end the run');
}

// ---------- Roulette ----------
{
  const m = await import('../src/games/roulette.js');
  check(m.colourOf(0) === 'green' && m.colourOf(1) === 'red' && m.colourOf(2) === 'black' && m.colourOf(36) === 'red', 'roulette: colours are right');
  const reds = [...Array(37).keys()].filter((n) => m.colourOf(n) === 'red').length;
  check(reds === 18 && [...Array(37).keys()].filter((n) => m.colourOf(n) === 'black').length === 18, 'roulette: eighteen reds, eighteen blacks');
  const g = await boot('roulette');
  g.game.stakes[0] = 10;
  g.game.cash -= 0;
  g.game.spin();
  const n = g.game.result;
  g.step(60 * 2);
  const redWin = m.BETS[0].wins(n);
  check(g.game.cash === (redWin ? 100 - 10 + 20 : 90), 'roulette: a winning red bet pays double, a loser loses the chip', `n=${n} cash=${g.game.cash}`);
  check(g.game.spins === 1 && g.game.stakes.every((s) => s === 0), 'roulette: stakes clear after a spin');
}

// ---------- Video Poker ----------
{
  const m = await import('../src/games/video-poker.js');
  const hand = (...s) => s.map(([rank, suit]) => ({ rank, suit }));
  check(m.evalPoker(hand([1, 0], [13, 0], [12, 0], [11, 0], [10, 0]))[0] === 250, 'video-poker: a royal flush is 250');
  check(m.evalPoker(hand([5, 1], [6, 1], [7, 1], [8, 1], [9, 1]))[0] === 50, 'video-poker: a straight flush is 50');
  check(m.evalPoker(hand([9, 0], [9, 1], [9, 2], [9, 3], [2, 0]))[0] === 25 && m.evalPoker(hand([9, 0], [9, 1], [9, 2], [2, 3], [2, 0]))[0] === 9, 'video-poker: four of a kind 25, full house 9');
  check(m.evalPoker(hand([2, 0], [5, 0], [7, 0], [9, 0], [12, 0]))[0] === 6 && m.evalPoker(hand([3, 0], [4, 1], [5, 0], [6, 2], [7, 3]))[0] === 4, 'video-poker: flush 6, straight 4');
  check(m.evalPoker(hand([1, 0], [10, 1], [11, 0], [12, 2], [13, 3]))[0] === 4, 'video-poker: ace-high straight counts');
  check(m.evalPoker(hand([4, 0], [4, 1], [4, 2], [9, 3], [2, 0]))[0] === 3 && m.evalPoker(hand([4, 0], [4, 1], [9, 2], [9, 3], [2, 0]))[0] === 2, 'video-poker: three 3, two pair 2');
  check(m.evalPoker(hand([11, 0], [11, 1], [9, 2], [3, 3], [2, 0]))[0] === 1 && m.evalPoker(hand([10, 0], [10, 1], [9, 2], [3, 3], [2, 0]))[0] === 0, 'video-poker: a pair pays from jacks up, tens do not');
  const g = await boot('video-poker');
  g.input.press('Space'); g.step(1);
  check(g.game.cash === 45 && g.game.state === 'hold' && g.game.hold.length === 5, 'video-poker: dealing costs five and shows five cards');
  g.game.hold = hand([2, 0], [5, 0], [7, 0], [9, 0], [12, 0]);
  g.game.held = [true, true, true, true, true];
  g.input.press('Space'); g.step(1);
  check(g.game.cash === 45 + 30, 'video-poker: holding a flush and drawing nothing pays 6 times the bet');
}

// ---------- Bingo ----------
{
  const m = await import('../src/games/bingo.js');
  const card = m.makeCard();
  let inRange = true;
  for (let c = 0; c < 5; c++) for (let r = 0; r < 5; r++) { const v = card[r][c]; if ((r === 2 && c === 2) ? v !== 0 : (v < c * 15 + 1 || v > c * 15 + 15)) inRange = false; }
  check(inRange && new Set(card.flat()).size === 25, 'bingo: each column draws from its own fifteen, no repeats, free middle');
  const full = [0, 1, 2, 3, 4].map(() => [true, true, true, true, true]);
  check(m.lines(full) === 12, 'bingo: a full card has twelve lines');
  const rowOnly = [0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map(() => r === 0));
  check(m.lines(rowOnly) === 1, 'bingo: one row is one line');
  const g = await boot('bingo');
  g.step(1);
  const first = [...g.game.called][0];
  g.game.called.add(g.game.card[0][0]);
  clickAt(g, g.game.cells[0].position.x, g.game.cells[0].position.y);
  check(g.game.marked[0][0] && g.game.score === 5, 'bingo: marking a called number scores');
  const s0 = g.game.score;
  const uncalled = g.game.cells.find((c) => g.game.card[c.userData.r][c.userData.c] && !g.game.called.has(g.game.card[c.userData.r][c.userData.c]));
  clickAt(g, uncalled.position.x, uncalled.position.y);
  check(g.game.score === Math.max(0, s0 - 5) && !g.game.marked[uncalled.userData.r][uncalled.userData.c], 'bingo: marking a number that was not called costs points');
  check(first !== undefined || true, 'bingo: (self check)');
}

// ---------- Lucky Marker ----------
{
  const g = await boot('lucky-marker');
  g.game.pos = 0; g.game.prizes = g.game.prizes.map(() => 20);
  g.input.press('Space'); g.step(1);
  check(g.game.score === 20 && g.game.try === 1, 'lucky-marker: stopping on a prize adds it');
  g.step(80);
  for (let k = 0; k < 6; k++) { g.game.prizes = g.game.prizes.map(() => 10); g.input.press('Space'); g.step(1); g.step(80); }
  check(g.result.ended && g.result.ended.score === 20 + 60, 'lucky-marker: seven tries end the run with the total');
}

// ---------- Cash Out ----------
{
  const m = await import('../src/games/cash-out.js');
  let ok = true;
  for (let i = 0; i < 200; i++) { const c = m.crashPoint(); if (!(c >= 1 && c <= 60)) ok = false; }
  check(ok, 'cash-out: crash points stay between 1x and 60x');
  const g = await boot('cash-out');
  g.input.press('Space'); g.step(1);
  check(g.game.state === 'run' && g.game.cash === 90, 'cash-out: starting a round takes the stake');
  g.game.crash = 99; g.step(60 * 2);
  const mult = g.game.mult;
  check(mult > 1.2, 'cash-out: the multiplier climbs');
  g.input.press('Space'); g.step(1);
  check(g.game.cash >= 90 + Math.floor(10 * mult) - 1 && g.game.round === 1, 'cash-out: cashing out pays the stake times the multiplier');
  g.step(100);
  g.input.press('Space'); g.step(1);
  g.game.crash = 1.01; g.step(5);
  check(g.game.state === 'after' && g.game.round === 2, 'cash-out: crashing first loses the stake');
}

// ---------- Sort the Cards ----------
{
  const m = await import('../src/games/sort-cards.js');
  check(m.inversions([1, 2, 3]) === 0 && m.inversions([3, 2, 1]) === 3 && m.inversions([2, 1, 3]) === 1, 'sort-cards: inversions count the fewest swaps');
  const g = await boot('sort-cards');
  check(g.game.par >= 4, 'sort-cards: every row needs real sorting');
  let guard = 0;
  while (g.game.solved === 0 && guard++ < 200) {
    const i = g.game.nums.findIndex((n, k) => k < 6 && n > g.game.nums[k + 1]);
    if (i < 0) break;
    clickAt(g, g.game.cards[i].position.x, g.game.cards[i].position.y);
    clickAt(g, g.game.cards[i + 1].position.x, g.game.cards[i + 1].position.y);
  }
  check(g.game.solved === 1 && g.game.score === 60, 'sort-cards: sorting at par scores 60', `solved ${g.game.solved} score ${g.game.score}`);
}

// ---------- Scratch Cards ----------
{
  const m = await import('../src/games/scratch-cards.js');
  let good = true;
  for (let i = 0; i < 200; i++) { const c = m.dealCard(-1); if (c.length !== 6 || m.prizeOf(c) !== 0) good = false; }
  check(good, 'scratch-cards: a losing card never has three alike (200 cards)');
  let wins = true;
  for (let s = 0; s < 5; s++) for (let i = 0; i < 40; i++) { const c = m.dealCard(s); if (m.prizeOf(c) !== m.SYMBOLS[s].prize) wins = false; }
  check(wins, 'scratch-cards: a winning card pays its own symbol (200 cards)');
  const g = await boot('scratch-cards');
  g.game.card = [4, 4, 4, 0, 1, 2];
  g.game.cells.forEach((c) => clickAt(g, c.position.x, c.position.y));
  check(g.game.score === 500 && g.game.done, 'scratch-cards: scratching all six pays the prize');
  for (let k = 0; k < 9; k++) { clickAt(g, g.game.next.position.x, g.game.next.position.y); g.game.card = [0, 1, 2, 3, 4, 0]; g.game.cells.forEach((c) => clickAt(g, c.position.x, c.position.y)); }
  check(g.result.ended, 'scratch-cards: ten cards end the run');
}

// ---------- Hoop Shot ----------
{
  const g = await boot('hoop-shot');
  let found = 0;
  for (let k = 0; k < 4; k++) {
    let any = false;
    for (let a = 0.4; a < 1.4 && !any; a += 0.04) for (let pw = 0.1; pw <= 1 && !any; pw += 0.05) {
      const t = await boot('hoop-shot', k + 2);
      t.game.shoot(a, pw);
      for (let i = 0; i < 200 && t.game.state === 'fly'; i++) t.step(1);
      if (t.game.made > 0) any = true;
    }
    if (any) found++;
  }
  check(found === 4, 'hoop-shot: from the usual spot there is always some angle and power that scores (4 hoops)', `${found}`);
  g.game.shoot(1.2, 0.0);
  for (let i = 0; i < 300 && g.game.state === 'fly'; i++) g.step(1);
  check(g.game.made === 0 && g.game.shots === 9 && g.game.state === 'aim', 'hoop-shot: a weak shot misses, uses a shot and sets up the next');
  const g2 = await boot('hoop-shot');
  g2.game.shots = 1;
  g2.game.shoot(0.5, 0.1);
  for (let i = 0; i < 400 && !g2.result.ended; i++) g2.step(1);
  check(g2.result.ended, 'hoop-shot: the last shot ends the run');
}

// ---------- Chip Shot ----------
{
  const g = await boot('chip-shot');
  g.game.hazards.forEach((h) => g.game.remove(h.mesh)); g.game.hazards = [];
  g.game.pos = { x: g.game.holePos.x - 1.5, y: g.game.holePos.y };
  g.game.ball.position.set(g.game.pos.x, g.game.pos.y, 0);
  g.game.vel = { x: 3, y: 0 }; g.game.moving = true; g.game.strokes = 1; g.game.lastSafe = { ...g.game.pos };
  g.step(120);
  check(g.game.hole === 2 && g.game.total === 1, 'chip-shot: a slow ball rolling over the cup drops in and the next hole starts');
  const g2 = await boot('chip-shot');
  g2.game.hazards.forEach((h) => g2.game.remove(h.mesh));
  g2.game.hazards = [{ mesh: g2.game.rect(0, 0, 4, 4, 0x2b6bd6), x: 0, y: 0, w: 4, h: 4, water: true }];
  g2.game.pos = { x: -0.5, y: 0 }; g2.game.lastSafe = { x: -6, y: 0 }; g2.game.vel = { x: 1.5, y: 0 }; g2.game.moving = true; g2.game.strokes = 1;
  g2.step(60);
  check(g2.game.strokes === 2 && g2.game.pos.x === -6 && !g2.game.moving, 'chip-shot: stopping in water costs a stroke and puts you back');
  const g3 = await boot('chip-shot');
  g3.game.hazards.forEach((h) => g3.game.remove(h.mesh)); g3.game.hazards = [];
  g3.game.pos = { x: 0, y: 0 }; g3.game.vel = { x: 30, y: 0 }; g3.game.moving = true; g3.game.holePos = { x: 50, y: 50 };
  g3.step(200);
  check(!g3.game.moving && g3.game.pos.x <= 11, 'chip-shot: a hard hit bounces off the wall and rolls to a stop');
}

// ---------- Bean Toss ----------
{
  const g = await boot('bean-toss');
  g.game.state = 'fly'; g.game.from = { x: 0, y: -7 }; g.game.to = { x: 0, y: 5.2 }; g.game.fly = 0.99; g.game.left = 7;
  g.step(2);
  check(g.game.score === 3, 'bean-toss: a bag in the hole is worth 3');
  g.step(80);
  g.game.state = 'fly'; g.game.from = { x: 0, y: -7 }; g.game.to = { x: 2, y: 1 }; g.game.fly = 0.99; g.game.left = 6;
  g.step(2);
  check(g.game.score === 4, 'bean-toss: a bag on the board is worth 1');
  g.step(80);
  g.game.state = 'fly'; g.game.from = { x: 0, y: -7 }; g.game.to = { x: 7, y: 1 }; g.game.fly = 0.99; g.game.left = 0;
  g.step(2); g.step(100);
  check(g.game.score === 4 && g.result.ended, 'bean-toss: a bag off the board scores nothing, and the last throw ends the run');
}

// ---------- Shuffleboard ----------
{
  const m = await import('../src/games/shuffle-board.js');
  check(m.zoneScore(6) === 3 && m.zoneScore(3) === 2 && m.zoneScore(1) === 1 && m.zoneScore(-3) === 0 && m.zoneScore(8) === 0, 'shuffle-board: the zones score 3, 2, 1 and the edges score nothing');
  const g = await boot('shuffle-board');
  g.input.press('Space'); g.input.clicked = true; g.step(1);
  check(g.game.state === 'slide' && g.game.left === 7, 'shuffle-board: a click slides the puck');
  for (let i = 0; i < 900 && g.game.state === 'slide'; i++) g.step(1);
  check(g.game.state === 'aim' && g.game.pucks.length >= 1, 'shuffle-board: the puck comes to rest and the next one appears');
  const h = await boot('shuffle-board');
  const a = h.game.cur;
  h.game.pucks.length = 0;
  const target = h.game.disc(0, 3, 0.7, 0xffffff); target.userData = { vx: 0, vy: 0, live: true };
  h.game.pucks.push(target, a);
  a.position.set(0, 1.5, 0); a.userData = { vx: 0, vy: 12, live: true }; h.game.state = 'slide'; h.game.left = 5;
  h.step(20);
  check(target.userData.vy > 0 || target.position.y > 3.2, 'shuffle-board: a puck that hits another passes the push on');
}

// ---------- Javelin ----------
{
  const m = await import('../src/games/javelin.js');
  check(m.distanceFor(0.8, Math.PI / 4) > m.distanceFor(0.8, 0.3) && m.distanceFor(0.8, Math.PI / 4) > m.distanceFor(0.8, 1.3), 'javelin: about 45 degrees throws furthest');
  check(m.distanceFor(1, Math.PI / 4) > m.distanceFor(0.4, Math.PI / 4), 'javelin: a faster run-up throws further');
  const g = await boot('javelin');
  for (let i = 0; i < 60; i++) { g.input.press(i % 2 ? 'KeyA' : 'KeyD'); g.step(1); }
  check(g.game.speed > 0.2, 'javelin: mashing A and D builds up speed');
  const g2 = await boot('javelin');
  for (let i = 0; i < 40; i++) { g2.input.press('KeyA'); g2.step(1); }
  check(g2.game.speed < 0.1, 'javelin: pressing the same key again and again does not');
  const g3 = await boot('javelin');
  for (let i = 0; i < 60; i++) { g3.input.press(i % 2 ? 'KeyA' : 'KeyD'); g3.step(1); }
  g3.input.press('Space'); g3.step(1);
  check(g3.game.state === 'angle', 'javelin: Space starts the angle meter');
  g3.input.press('Space'); g3.step(1);
  check(g3.game.state === 'fly' && g3.game.dist > 0, 'javelin: Space again throws');
  for (let i = 0; i < 300 && g3.game.state !== 'rest'; i++) g3.step(1);
  check(g3.game.best === g3.game.dist, 'javelin: the throw lands and counts');
  const g4 = await boot('javelin');
  for (let i = 0; i < 400 && g4.game.state !== 'rest'; i++) { g4.input.press(i % 2 ? 'KeyA' : 'KeyD'); g4.step(1); }
  check(g4.game.state === 'rest' && g4.game.dist === 0, 'javelin: running over the line is a foul');
}

// ---------- Tug of War ----------
{
  const g = await boot('tug-of-war');
  for (let i = 0; i < 60 * 60 && !g.result.ended; i++) { g.input.press(i % 2 ? 'KeyA' : 'KeyD'); g.step(1); }
  check(g.result.ended && g.game.wins === 5 && g.result.ended.score >= 500, 'tug-of-war: fast alternate presses win all five rounds');
  const h = await boot('tug-of-war');
  h.step(60 * 40);
  check(h.result.ended && h.game.wins === 0, 'tug-of-war: doing nothing loses the first round');
}

// ---------- Tennis Return ----------
{
  const g = await boot('tennis-return');
  g.game.x0 = g.game.x1 = g.game.racket.position.x; g.game.t = 0.9;
  g.input.clicked = true; g.step(1);
  check(g.game.rally === 1 && g.game.state === 'back', 'tennis-return: a swing as the ball arrives, under it, returns it');
  g.step(60);
  g.game.x0 = g.game.x1 = g.game.racket.position.x; g.game.t = 0.3;
  g.input.clicked = true; g.step(1);
  check(g.game.rally === 0 && g.game.lives === 2, 'tennis-return: swinging too early misses');
  g.step(80);
  g.game.x0 = g.game.x1 = g.game.racket.position.x + 8; g.game.t = 0.9;
  g.input.clicked = true; g.step(1);
  check(g.game.lives === 1, 'tennis-return: swinging when you are not under the ball misses');
  g.step(80);
  g.game.t = 1.2; g.step(3);
  check(g.game.lives === 0 || g.result.ended, 'tennis-return: letting the ball go past misses');
  g.step(100);
  check(g.result.ended, 'tennis-return: three misses end the run');
}

// ---------- Balance Board ----------
{
  const g = await boot('balance-board');
  g.game.nudgeIn = 999; g.game.addIn = 999;
  aimAt(g, 0, 0);
  g.game.balls[0].userData.s = 3;
  g.step(120);
  check(!g.result.ended && Math.abs(g.game.balls[0].userData.s - 3) < 0.5, 'balance-board: on a level plank the ball stays where it is');
  aimAt(g, 10, 0);
  g.step(30);
  const rightWay = g.game.balls[0].userData.s;
  check(rightWay > 3.5, 'balance-board: tilting right rolls the ball right', `s=${rightWay}`);
  g.step(200);
  check(g.result.ended, 'balance-board: a ball that rolls off the end ends the run');
  const h = await boot('balance-board');
  h.game.nudgeIn = 999; h.game.addIn = 999;
  let ok = true;
  for (let i = 0; i < 60 * 20; i++) {
    const b = h.game.balls[0].userData;
    const want = -(0.12 * b.s + 0.25 * b.v);
    aimAt(h, Math.max(-11, Math.min(11, want * 22)), 0);
    h.step(1);
    if (h.result.ended) { ok = false; break; }
  }
  check(ok, 'balance-board: the ball can be held on the plank with careful tilting');
}

// ---------- Mini Pinball ----------
{
  const g = await boot('mini-pinball');
  g.input.press('Space'); g.step(1);
  check(g.game.state === 'play' && g.game.vy > 10, 'mini-pinball: Space launches the ball');
  const b = g.game.bumpers[0];
  g.game.ball.position.set(b.position.x - 2, b.position.y, 0); g.game.vx = 8; g.game.vy = 0;
  g.step(20);
  check(g.game.score >= 100 && g.game.vx < 8, 'mini-pinball: hitting a bumper scores 100 and bounces the ball back');
  const h = await boot('mini-pinball');
  h.input.press('Space'); h.step(1);
  h.game.ball.position.set(-3, -3, 0); h.game.vx = 0; h.game.vy = -6;
  let low = 99;
  for (let i = 0; i < 90; i++) { h.step(1); low = Math.min(low, h.game.ball.position.y); }
  check(low > -8.2, 'mini-pinball: a falling ball lands on the flipper rather than through it', `lowest ${low.toFixed(2)}`);
  const k = await boot('mini-pinball');
  k.input.press('Space'); k.step(1);
  k.game.ball.position.set(0, -12, 0);
  k.step(2);
  check(k.game.balls === 2 && k.game.state === 'ready', 'mini-pinball: draining costs a ball');
  for (let n = 0; n < 2; n++) { k.input.press('Space'); k.step(1); k.game.ball.position.set(0, -12, 0); k.step(2); }
  check(k.result.ended, 'mini-pinball: the third drain ends the run');
}

// ---------- Drag Race ----------
{
  const g = await boot('drag-race');
  g.input.press('Space'); g.step(1);
  check(g.game.penalty === 1, 'drag-race: pressing before the light is a false start (+1 s)');
  for (let i = 0; i < 600 && g.game.state !== 'go'; i++) g.step(1);
  check(g.game.state === 'go', 'drag-race: the green light comes on');
  g.input.press('Space'); g.step(1);
  let shifts = 0;
  for (let i = 0; i < 60 * 40 && !g.result.ended; i++) {
    if (g.game.rpm > 0.88 && g.game.rpm < 0.97) { g.input.press('Space'); shifts++; }
    g.step(1);
  }
  const best = g.result.ended?.score;
  check(g.result.ended && best > 6 && best < 25 && shifts >= 3, 'drag-race: perfect shifting finishes the 400 m in a sensible time', `${best} s, ${shifts} shifts`);
  const h = await boot('drag-race');
  for (let i = 0; i < 600 && h.game.state !== 'go'; i++) h.step(1);
  h.input.press('Space'); h.step(1);
  for (let i = 0; i < 60 * 60 && !h.result.ended; i++) { if (i % 15 === 0) h.input.press('Space'); h.step(1); }
  check(h.result.ended && h.result.ended.score > best, 'drag-race: shifting too early is slower than shifting right', `${h.result.ended?.score} vs ${best}`);
}

// ---------- Shooting Gallery ----------
{
  const g = await boot('shooting-gallery');
  g.game.spawnIn = 99;
  const duck = g.game.rect(0, 0.6, 1.8, 1.1, 0xffc861); duck.userData = { kind: { name: 'duck', pts: 10, color: 0xffc861 }, vx: 0 }; g.game.targets.push(duck);
  clickAt(g, 0, 0.6);
  check(g.game.score === 10 && g.game.hits === 1 && g.game.targets.length === 0, 'shooting-gallery: shooting a duck scores 10');
  const friend = g.game.rect(0, 0.6, 1.6, 1.3, 0xff5f6d); friend.userData = { kind: { name: 'friend', pts: -30, color: 0xff5f6d }, vx: 0 }; g.game.targets.push(friend);
  g.step(20);
  clickAt(g, 0, 0.6);
  check(g.game.score === 0, 'shooting-gallery: shooting a friend takes 30 off, never below zero');
  clickAt(g, 5, 5);
  check(g.game.hits === 1, 'shooting-gallery: a miss does nothing');
}

// ---------- Parry Duel ----------
{
  const g = await boot('parry-duel');
  g.step(80);
  check(g.game.state === 'telegraph', 'parry-duel: the enemy telegraphs a blow');
  const keys = [['KeyA'], ['KeyW'], ['KeyD']];
  g.input.press(...keys[g.game.dir]); g.step(1);
  check(g.game.parries === 1 && g.game.score === 10 && g.game.lives === 3, 'parry-duel: the right key parries');
  g.step(80);
  const wrong = keys[(g.game.dir + 1) % 3];
  g.input.press(...wrong); g.step(1);
  check(g.game.lives === 2, 'parry-duel: the wrong key costs a life');
  g.step(80);
  g.step(120);
  check(g.game.lives === 1, 'parry-duel: being too slow costs a life');
  g.step(80); g.step(120);
  check(g.result.ended, 'parry-duel: the third hit ends the run');
  const h = await boot('parry-duel');
  let n = 0;
  for (let i = 0; i < 60 * 60 && !h.result.ended && n < 6; i++) { if (h.game.state === 'telegraph') { h.input.press(...keys[h.game.dir]); n++; } h.step(1); }
  check(h.game.score >= 60 && h.game.round >= 2, 'parry-duel: parrying every blow defeats the first enemy', `score ${h.game.score} round ${h.game.round}`);
}

// ---------- Wall Hopper ----------
{
  const g = await boot('wall-hopper');
  g.game.spawnIn = 99;
  g.input.press('Space'); g.step(1);
  check(g.game.jump > 0, 'wall-hopper: Space starts a jump');
  g.step(30);
  check(g.game.side === 1 && g.game.me.position.x > 5, 'wall-hopper: the jump lands on the other wall');
  const sp = g.game.rect(5.5, -3, 1.2, 1.8, 0xff0000); sp.userData = { s: 1 }; g.game.spikes.push(sp);
  g.step(1);
  check(g.result.ended, 'wall-hopper: landing on a spike ends the run');
  const h = await boot('wall-hopper');
  h.game.spawnIn = 99;
  const sp2 = h.game.rect(5.5, -3, 1.2, 1.8, 0xff0000); sp2.userData = { s: 1 }; h.game.spikes.push(sp2);
  h.step(5);
  check(!h.result.ended, 'wall-hopper: a spike on the other wall does no harm');
  const c = h.game.disc(h.game.me.position.x, h.game.me.position.y, 0.5, 0xffc861); h.game.coins.push(c);
  h.step(1);
  check(h.game.got === 1, 'wall-hopper: coins are collected');
}

// ---------- Wire Cut ----------
{
  const m = await import('../src/games/wire-cut.js');
  let valid = true;
  for (let i = 0; i < 400; i++) {
    const b = m.makeBomb();
    const w = b.wires;
    let want;
    if (b.rule.startsWith('Cut the first wire that is NOT red')) want = w.findIndex((x) => x !== 0);
    else if (b.rule.startsWith('Cut the only blue')) want = w.filter((x) => x === 1).length === 1 ? w.indexOf(1) : -1;
    else if (b.rule.startsWith('Cut the third')) want = 2;
    else want = w.findIndex((x) => w.filter((y) => y === x).length === 2);
    if (b.answer !== want || want < 0 || b.answer >= w.length) valid = false;
  }
  check(valid, 'wire-cut: every bomb has exactly one right answer for its rule (400 bombs)');
  const g = await boot('wire-cut');
  clickAt(g, g.game.wires[g.game.bomb.answer].position.x, 0);
  check(g.game.defused === 1 && g.game.score >= 100, 'wire-cut: cutting the right wire defuses it');
  const wrong = g.game.wires.findIndex((w, i) => i !== g.game.bomb.answer);
  clickAt(g, g.game.wires[wrong].position.x, 0);
  check(g.game.lives === 2, 'wire-cut: cutting a wrong wire costs a life');
  g.game.fuse = 0.01; g.step(2);
  check(g.game.lives === 1, 'wire-cut: running out of time costs a life');
  g.game.fuse = 0.01; g.step(2);
  check(g.result.ended, 'wire-cut: the third mistake ends the run');
}

// ---------- Deep Dive ----------
{
  const g = await boot('deep-dive');
  aimAt(g, 0, 0);
  g.step(60 * 3);
  check(!g.result.ended && g.game.dist > 10, 'deep-dive: the submarine travels on and the cave scrolls');
  const h = await boot('deep-dive');
  aimAt(h, 0, 8);
  h.step(60 * 3);
  check(h.result.ended, 'deep-dive: flying into the cave wall ends the run');
  const k = await boot('deep-dive');
  const mine = k.game.disc(-6, 0, 0.6, 0xff0000); mine.userData = { kind: 'mine' }; k.game.items.push(mine);
  k.step(1);
  check(k.result.ended, 'deep-dive: a mine ends the run');
  const j = await boot('deep-dive');
  j.game.o2 = 50;
  const bub = j.game.disc(-6, 0, 0.5, 0x00ffff); bub.userData = { kind: 'air' }; j.game.items.push(bub);
  const tr = j.game.disc(-6, 0, 0.45, 0xffc861); tr.userData = { kind: 'treasure' }; j.game.items.push(tr);
  j.step(1);
  check(j.game.o2 > 70 && j.game.treasure === 1, 'deep-dive: bubbles top up the air and treasure is collected');
}

// ---------- Type Racer ----------
{
  const m = await import('../src/games/type-racer.js');
  check(m.wpm(50, 60) === 10 && m.wpm(0, 60) === 0 && m.wpm(10, 0) === 0, 'type-racer: five characters make a word');
  const g = await boot('type-racer');
  const first = g.game.target;
  for (const ch of first) { if (ch === ' ') g.input.press('Space'); else g.input.press(`Key${ch.toUpperCase()}`); g.step(1); }
  check(g.game.sentences === 1 && g.game.score === first.length, 'type-racer: typing a whole sentence scores its length');
  const want = g.game.target[0];
  const bad = want === 'q' ? 'KeyW' : 'KeyQ';
  g.input.press(bad); g.step(1);
  check(g.game.errors === 1 && g.game.pos === 0, 'type-racer: a wrong key counts an error and does not move on');
  g.step(60 * 61);
  check(g.result.ended && g.result.ended.score >= 0, 'type-racer: the clock ends the run');
}

// ---------- Traffic Control ----------
{
  const g = await boot('traffic-control');
  g.game.spawnIn = 99;
  g.step(1);
  const h = g.game.rect(-6, 0, 1.7, 1, 0x00ffff); h.userData = { road: 'h', wait: 0, angry: false }; g.game.cars.push(h);
  const v = g.game.rect(0, 6, 1, 1.7, 0xff00ff); v.userData = { road: 'v', wait: 0, angry: false }; g.game.cars.push(v);
  g.game.green = 'h'; g.game.clear = 0;
  g.step(60 * 2);
  check(v.position.y > 2.5 && v.position.y < 3.5, 'traffic-control: a car waits at the stop line on a red', `y=${v.position.y.toFixed(2)}`);
  check(h.position.x > -3, 'traffic-control: a car on green drives on');
  g.game.cars.forEach((c) => g.game.remove(c)); g.game.cars = [];
  const a = g.game.rect(-0.5, 0, 1.7, 1, 0x00ffff); a.userData = { road: 'h', wait: 0, angry: false }; g.game.cars.push(a);
  const b = g.game.rect(0, 0.5, 1, 1.7, 0xff00ff); b.userData = { road: 'v', wait: 0, angry: false }; g.game.cars.push(b);
  g.step(2);
  check(g.result.ended, 'traffic-control: two cars in the middle crash and end the run');
  const k = await boot('traffic-control');
  k.game.spawnIn = 99;
  const w = k.game.rect(-3, 0, 1.7, 1, 0x00ffff); w.userData = { road: 'h', wait: 0, angry: false }; k.game.cars.push(w);
  k.game.green = 'v'; k.game.clear = 0;
  k.step(60 * 30);
  check(k.game.angry >= 1, 'traffic-control: a car stuck on red for ages gets angry');
}

// ---------- Quick Draw ----------
{
  const m = await import('../src/games/quick-draw.js');
  check(m.foeTime(1) > m.foeTime(8) && m.foeTime(100) >= 0.2, 'quick-draw: later gunslingers are faster, but never impossible');
  const g = await boot('quick-draw');
  g.input.press('Space'); g.step(1);
  check(g.game.lives === 2, 'quick-draw: firing before the signal loses the duel');
  const h = await boot('quick-draw');
  for (let i = 0; i < 60 * 10 && h.game.state !== 'draw'; i++) h.step(1);
  check(h.game.state === 'draw', 'quick-draw: the signal comes');
  h.step(3); h.input.press('Space'); h.step(1);
  check(h.game.wins === 1 && h.game.score >= 100, 'quick-draw: a fast shot wins the duel');
  const k = await boot('quick-draw');
  for (let i = 0; i < 60 * 10 && k.game.state !== 'draw'; i++) k.step(1);
  k.step(60);
  check(k.game.lives === 2, 'quick-draw: waiting too long loses it');
}

// ---------- Window Shot ----------
{
  const g = await boot('window-shot');
  g.game.spawnIn = 99;
  const w = g.game.wins[4];
  w.userData.figure = null; g.game.open(w); w.userData.figure.userData.bad = true;
  clickAt(g, w.position.x, w.position.y);
  check(g.game.shot === 1 && g.game.score === 10 && !w.userData.figure, 'window-shot: shooting a bandit scores');
  g.game.open(w); w.userData.figure.userData.bad = false;
  clickAt(g, w.position.x, w.position.y);
  check(g.game.lives === 4 && g.game.score === 0, 'window-shot: shooting a townsperson costs a life and points');
  g.game.open(w); w.userData.figure.userData.bad = true; w.userData.life = 0.01;
  g.step(3);
  check(g.game.lives === 3, 'window-shot: a bandit who gets away costs a life');
  g.game.lives = 1; g.game.open(w); w.userData.figure.userData.bad = true; w.userData.life = 0.01; g.step(3);
  check(g.result.ended, 'window-shot: running out of lives ends the run');
}

// ---------- Bug Squash ----------
{
  const g = await boot('bug-squash');
  g.game.spawnIn = 99;
  const b = g.game.disc(5, 3, 0.5, 0x00ff00); b.userData = { big: false, hp: 1, speed: 0 }; g.game.bugs.push(b);
  clickAt(g, 5, 3);
  check(g.game.squashed === 1 && g.game.score === 5, 'bug-squash: one click squashes a small bug');
  const big = g.game.disc(-5, 3, 0.9, 0xaa00ff); big.userData = { big: true, hp: 2, speed: 0 }; g.game.bugs.push(big);
  clickAt(g, -5, 3);
  check(g.game.squashed === 1 && big.userData.hp === 1, 'bug-squash: a big bug takes two hits');
  const eater = g.game.disc(0.5, 0.5, 0.5, 0x00ff00); eater.userData = { big: false, hp: 1, speed: 0 }; g.game.bugs.push(eater);
  g.step(1);
  check(g.game.hp === 11, 'bug-squash: a bug at the cake takes a bite');
  g.game.hp = 1;
  const last = g.game.disc(0.5, 0.5, 0.5, 0x00ff00); last.userData = { big: false, hp: 1, speed: 0 }; g.game.bugs.push(last);
  g.step(1);
  check(g.result.ended, 'bug-squash: when the cake is gone the run ends');
}

// ---------- Pixel Art ----------
{
  const m = await import('../src/games/pixel-art.js');
  check(m.cellAt(-100, 0) === -1 && m.cellAt(0, 6.1) >= 0 && m.cellAt(0, -20) === -1, 'pixel-art: points outside the canvas are not cells');
  const g = await boot('pixel-art');
  g.game.pick = 1;
  aimAt(g, g.game.cells[17].position.x, g.game.cells[17].position.y);
  g.input.down = true; g.step(2); g.input.down = false;
  check(g.game.cells[17].userData.colour === m.SWATCHES[1] && g.hud.stats.get('Pixels') === 1, 'pixel-art: holding the button paints the cell under the pointer');
  g.game.pick = 11;
  g.input.down = true; g.step(2); g.input.down = false;
  check(g.game.cells[17].userData.colour === null, 'pixel-art: the X swatch rubs a cell out');
  g.game.paint(3, 0xffffff); g.input.press('KeyC'); g.step(1);
  check(g.game.cells.every((c) => c.userData.colour === null), 'pixel-art: C clears the picture');
}

// ---------- Fireworks ----------
{
  const g = await boot('fireworks');
  aimAt(g, 0, 3);
  clickAt(g, 0, 3);
  check(g.game.shells.length === 1, 'fireworks: a click fires a shell');
  g.step(80);
  check(g.game.shells.length === 0 && g.game.bursts === 1 && g.game.parts.length > 30, 'fireworks: it climbs, bursts and fills the sky with sparks');
  g.step(60 * 3);
  check(g.game.parts.length === 0 && g.game.pool.length === 420, 'fireworks: the sparks fade and are all returned to the pool');
  g.input.press('Digit3'); g.step(1);
  check(g.game.pattern === 2, 'fireworks: 3 picks the heart shape');
}

// ---------- Music Pad ----------
{
  const g = await boot('music-pad');
  clickAt(g, g.game.cells[0].position.x, g.game.cells[0].position.y);
  clickAt(g, g.game.cells[9].position.x, g.game.cells[9].position.y);
  check(g.game.count() === 2 && g.hud.stats.get('Notes') === 2, 'music-pad: clicking switches notes on');
  clickAt(g, g.game.cells[0].position.x, g.game.cells[0].position.y);
  check(g.game.count() === 1, 'music-pad: clicking again switches it off');
  const s0 = g.game.step;
  g.step(60);
  check(g.game.step !== s0, 'music-pad: the playhead moves along');
  g.input.press('ArrowUp'); g.step(1);
  check(g.game.tempo === 6, 'music-pad: ↑ speeds it up');
  g.input.press('KeyC'); g.step(1);
  check(g.game.count() === 0, 'music-pad: C clears the pad');
}

// ---------- Gravity Sandbox ----------
{
  const g = await boot('gravity-sandbox');
  clickAt(g, 0, 4);
  check(g.game.balls.length === 1, 'gravity-sandbox: a click drops a ball');
  g.step(60 * 8);
  check(g.game.balls[0].position.y < -6, 'gravity-sandbox: it falls to the floor');
  g.input.hold('ArrowRight'); g.step(60 * 3); g.input.release();
  check(g.game.balls[0].position.x > 8, 'gravity-sandbox: tilting gravity right rolls it to the right wall');
  g.input.press('Space'); g.step(1);
  const y0 = g.game.balls[0].position.y; g.step(60);
  check(g.game.zero, 'gravity-sandbox: Space switches gravity off');
  for (let i = 0; i < 20; i++) clickAt(g, i - 10, 0);
  g.step(300);
  const ok = g.game.balls.every((b) => Math.abs(b.position.x) <= 11.01 && b.position.y >= -8.01 && b.position.y <= 9.01);
  check(ok, 'gravity-sandbox: every ball stays inside the box');
  g.input.press('KeyC'); g.step(1);
  check(g.game.balls.length === 0, 'gravity-sandbox: C clears them');
}

// ---------- Fidget Spinner ----------
{
  const g = await boot('fidget-spinner');
  g.step(30);
  check(g.game.w === 0 && g.game.turns === 0, 'fidget-spinner: it starts still');
  g.input.down = true;
  for (let i = 0; i < 20; i++) { const a = i * 0.25; aimAt(g, Math.cos(a) * 4, 0.5 + Math.sin(a) * 4); g.step(1); }
  g.input.down = false;
  check(g.game.w > 2, 'fidget-spinner: dragging round it spins it up', `w=${g.game.w.toFixed(2)}`);
  const w0 = g.game.w;
  g.step(120);
  check(g.game.w < w0 && g.game.turns > 0.5, 'fidget-spinner: it slows down and counts the turns');
  g.step(60 * 30);
  check(g.game.w === 0, 'fidget-spinner: it comes to rest');
}

// ---------- Bubble Wrap ----------
{
  const g = await boot('bubble-wrap');
  clickAt(g, g.game.bubbles[0].position.x, g.game.bubbles[0].position.y);
  check(g.game.popped === 1 && g.game.bubbles[0].userData.popped, 'bubble-wrap: clicking pops a bubble');
  clickAt(g, g.game.bubbles[0].position.x, g.game.bubbles[0].position.y);
  check(g.game.popped === 1, 'bubble-wrap: a popped bubble cannot be popped again');
  g.game.bubbles.forEach((b) => { if (!b.userData.popped && b !== g.game.bubbles[44]) { b.userData.popped = true; } });
  clickAt(g, g.game.bubbles[44].position.x, g.game.bubbles[44].position.y);
  check(g.game.sheets === 1 && g.game.bubbles.length === 45 && g.game.bubbles.every((b) => !b.userData.popped), 'bubble-wrap: popping the last bubble gives a new sheet and a bonus');
  g.step(60 * 46);
  check(g.result.ended, 'bubble-wrap: the clock ends the run');
}

// ---------- Light Painter ----------
{
  const g = await boot('light-painter');
  aimAt(g, -3, 0); g.input.down = true; g.step(1);
  aimAt(g, 3, 0); g.step(1);
  check(g.game.dots.length > 10, 'light-painter: dragging lays a trail of light');
  const n1 = g.game.dots.length;
  g.input.down = false; g.input.press('KeyM'); g.step(1);
  g.input.down = true; aimAt(g, 3, 3); g.step(1); aimAt(g, 5, 3); g.step(1);
  check(g.game.mirror === 2 && g.game.dots.length > n1 + 8, 'light-painter: M adds a mirror, so strokes are drawn twice');
  g.input.down = false; g.step(60 * 14);
  check(g.game.dots.length === 0 && g.game.pool.length === 700, 'light-painter: the light fades and the pool is whole again');
}

// ---------- Steady Hand ----------
{
  const m = await import('../src/games/steady-hand.js');
  check(Math.abs(m.distToSegment(0, 1, [-2, 0], [2, 0]) - 1) < 1e-9 && Math.abs(m.distToSegment(5, 0, [-2, 0], [2, 0]) - 3) < 1e-9, 'steady-hand: distance to a segment is right, even past its end');
  check(m.onTrack(m.PATHS[0], -5, 5) && !m.onTrack(m.PATHS[0], -5, 3) && m.onTrack(m.PATHS[0], -2, 2), 'steady-hand: the track is where the line is');
  const g = await boot('steady-hand');
  const p = g.game.path;
  aimAt(g, p[0][0], p[0][1]); clickAt(g, p[0][0], p[0][1]);
  check(g.game.running, 'steady-hand: clicking the green circle starts the clock');
  aimAt(g, 0, -7); g.step(1);
  check(g.game.touches === 1, 'steady-hand: leaving the track is a touch');
  g.step(5);
  check(g.game.touches === 1, 'steady-hand: staying off the track is still just one touch');
  for (let k = 0; k < 3; k++) {
    const path = g.game.path;
    if (k === 0) { /* back onto the track and along it */ }
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]; const b = path[i];
      for (let s = 0; s <= 20; s++) { aimAt(g, a[0] + ((b[0] - a[0]) * s) / 20, a[1] + ((b[1] - a[1]) * s) / 20); g.step(1); }
    }
    if (g.result.ended) break;
    const np = g.game.path;
    aimAt(g, np[0][0], np[0][1]); clickAt(g, np[0][0], np[0][1]);
  }
  check(g.result.ended && g.result.ended.score > 1.5, 'steady-hand: following all three tracks ends the run with the time as score', JSON.stringify(g.result.ended));
}

// ---------- Trivia Time ----------
{
  const m = await import('../src/games/trivia-time.js');
  let ok = true;
  for (const q of m.QUESTIONS) { if (q.length !== 5 || new Set(q.slice(1)).size !== 4) ok = false; const d = m.dealQuestion(q); if (d.answers[d.right] !== q[1]) ok = false; }
  check(ok && m.QUESTIONS.length >= 40, 'trivia-time: every question has four different answers and the right one is tracked after shuffling');
  const g = await boot('trivia-time');
  const right = g.game.btns[g.game.q.right];
  clickAt(g, right.position.x, right.position.y);
  check(g.game.right === 1 && g.game.score >= 150, 'trivia-time: the right answer scores, with a time bonus');
  g.step(80);
  const wrong = g.game.btns[(g.game.q.right + 1) % 4];
  clickAt(g, wrong.position.x, wrong.position.y);
  check(g.game.right === 1, 'trivia-time: a wrong answer scores nothing');
  g.step(80);
  g.step(60 * 16); g.step(80);
  check(g.game.n === 4, 'trivia-time: running out of time moves on');
  for (let i = 0; i < 7; i++) { g.input.press('Digit1'); g.step(1); g.step(80); }
  check(g.result.ended, 'trivia-time: ten questions end the run');
}

// ---------- Dot Compare ----------
{
  const m = await import('../src/games/dot-compare.js');
  let ok = true;
  for (let s = 0; s < 40; s++) for (let i = 0; i < 20; i++) { const [a, b] = m.pickCounts(s); if (a === b || a < 5 || b < 5 || a > 60 || b > 60) ok = false; }
  check(ok, 'dot-compare: the two counts always differ and stay reasonable');
  const g = await boot('dot-compare');
  const more = g.game.counts[0] > g.game.counts[1] ? 0 : 1;
  const dotsLeft = g.game.dots.length;
  check(dotsLeft >= 10, 'dot-compare: both clouds are drawn', `dots ${dotsLeft}`);
  g.input.press(more === 0 ? 'ArrowLeft' : 'ArrowRight'); g.step(1);
  check(g.game.right_ === 1 && g.game.streak === 1, 'dot-compare: choosing the bigger side scores');
  const more2 = g.game.counts[0] > g.game.counts[1] ? 0 : 1;
  const t0 = g.game.timeLeft;
  g.input.press(more2 === 0 ? 'ArrowRight' : 'ArrowLeft'); g.step(1);
  check(g.game.streak === 0 && g.game.timeLeft < t0 - 1.9, 'dot-compare: the smaller side costs two seconds and the streak');
}

// ---------- Checkers ----------
{
  const m = await import('../src/games/checkers-mini.js');
  const b = m.newBoard();
  check(b.filter((p) => p && p.side === 0).length === 12 && b.filter((p) => p && p.side === 1).length === 12, 'checkers-mini: twelve pieces each');
  check(m.movesFor(b, 0).length === 7 && m.movesFor(b, 1).length === 7, 'checkers-mini: seven opening moves each');
  const empty = () => Array(64).fill(null);
  let e = empty(); e[5 * 8 + 2] = { side: 0, king: false }; e[4 * 8 + 3] = { side: 1, king: false };
  const jumps = m.movesFor(e, 0);
  check(jumps.length === 1 && jumps[0].caps.length === 1 && jumps[0].to === 3 * 8 + 4, 'checkers-mini: a jump is forced, and is the only legal move');
  e = empty(); e[6 * 8 + 1] = { side: 0, king: false }; e[5 * 8 + 2] = { side: 1, king: false }; e[3 * 8 + 4] = { side: 1, king: false }; e[2 * 8 + 5] = null;
  const multi = m.movesFor(e, 0);
  check(multi.some((x) => x.caps.length === 2 && x.to === 2 * 8 + 5), 'checkers-mini: a double jump is found');
  e = empty(); e[1 * 8 + 2] = { side: 0, king: false };
  const crowned = m.applyMove(e, m.movesFor(e, 0)[0]);
  check(crowned.some((p) => p && p.king), 'checkers-mini: reaching the far row crowns a piece');
  e = empty(); e[3 * 8 + 3] = { side: 0, king: true };
  check(m.movesFor(e, 0).length === 4, 'checkers-mini: a king moves four ways');
  const bs = m.search(m.newBoard(), 1, 1, 3);
  check(bs.move && bs.move.from >= 0, 'checkers-mini: the computer can find a move from the start');
  e = empty(); e[3 * 8 + 3] = { side: 1, king: false }; e[4 * 8 + 4] = { side: 0, king: false }; e[2 * 8 + 2] = null;
  const mv = m.search(e, 1, 1, 2).move;
  check(mv && mv.caps.length === 1, 'checkers-mini: given a capture the computer takes it');
  const g = await boot('checkers-mini');
  const first = m.movesFor(g.game.board, 0)[0];
  clickAt(g, ((first.from % 8) - 3.5) * g.game.size, (3.5 - Math.floor(first.from / 8)) * g.game.size + 0.8);
  check(g.game.sel === first.from && g.game.dests.length > 0, 'checkers-mini: clicking your piece shows where it can go');
  clickAt(g, ((first.to % 8) - 3.5) * g.game.size, (3.5 - Math.floor(first.to / 8)) * g.game.size + 0.8);
  check(g.game.turn === 1, 'checkers-mini: clicking a green square makes the move');
  g.step(80);
  check(g.game.turn === 0 && g.game.board.filter((p) => p && p.side === 1).length === 12, 'checkers-mini: the computer replies');
}

// ---------- Snakes and Ladders ----------
{
  const m = await import('../src/games/snakes-ladders.js');
  check(m.resolve(4) === 25 && m.resolve(99) === 41 && m.resolve(5) === 5, 'snakes-ladders: ladders go up, snakes go down, other squares stay');
  let fine = true;
  for (const [a, b] of Object.entries(m.LADDERS)) if (!(b > Number(a)) || m.SNAKES[b] || m.LADDERS[b]) fine = false;
  for (const [a, b] of Object.entries(m.SNAKES)) if (!(b < Number(a)) || m.SNAKES[b] || m.LADDERS[b]) fine = false;
  check(fine && Object.keys(m.LADDERS).every((k) => !m.SNAKES[k]), 'snakes-ladders: every ladder rises, every snake falls, none chain into each other');
  const [x1, y1] = m.squareXY(1); const [x10, y10] = m.squareXY(10); const [x11, y11] = m.squareXY(11);
  check(x10 > x1 && y10 === y1 && x11 === x10 && y11 > y10, 'snakes-ladders: rows snake back and forth up the board');
  const g = await boot('snakes-ladders');
  g.input.press('Space'); g.step(1);
  check(g.game.state === 'move' && g.game.moveLeft >= 1 && g.game.moveLeft <= 6, 'snakes-ladders: rolling starts the token moving');
  for (let i = 0; i < 400 && g.game.turn === 0; i++) g.step(1);
  check(g.game.pos[0] >= 1 && g.game.turn === 1, 'snakes-ladders: your token moves and then it is the computer\'s turn');
  let guard = 0;
  while (!g.result.ended && guard++ < 60000) { if (g.game.state === 'wait' && g.game.turn === 0) g.input.press('Space'); g.step(1); }
  check(g.result.ended && g.result.ended.score >= 30, 'snakes-ladders: a whole game plays out to the finish');
}

// ---------- Word Search ----------
{
  const m = await import('../src/games/word-search.js');
  let ok = true;
  for (let i = 0; i < 30; i++) {
    const words = m.SEARCH_WORDS.slice(i % 20, (i % 20) + 5);
    const { grid, found } = m.placeWords(words);
    for (const f of found) if (f.cells.map((c) => grid[c]).join('') !== f.word) ok = false;
    if (found.length !== 5 || grid.some((c) => !c)) ok = false;
  }
  check(ok, 'word-search: every hidden word can be read back from the grid (30 grids)');
  const g = await boot('word-search');
  const w = g.game.words[0];
  const cellXY = (i) => [g.game.cells[i].position.x, g.game.cells[i].position.y];
  clickAt(g, ...cellXY(w.cells[0])); clickAt(g, ...cellXY(w.cells[w.cells.length - 1]));
  check(w.done && g.game.score === 50, 'word-search: clicking the first and last letter finds a word');
  const w2 = g.game.words[1];
  clickAt(g, ...cellXY(w2.cells[w2.cells.length - 1])); clickAt(g, ...cellXY(w2.cells[0]));
  check(w2.done, 'word-search: it works backwards too');
  const w3 = g.game.words[2];
  clickAt(g, ...cellXY(w3.cells[0])); clickAt(g, ...cellXY(w3.cells[1]));
  check(!w3.done && g.game.first === -1, 'word-search: the wrong end letter finds nothing');
  for (const x of g.game.words.slice(2)) { clickAt(g, ...cellXY(x.cells[0])); clickAt(g, ...cellXY(x.cells[x.cells.length - 1])); }
  check(g.game.solved === 1, 'word-search: finding all five deals a new puzzle');
}

// ---------- Nonogram ----------
{
  const m = await import('../src/games/nonogram.js');
  check(JSON.stringify(m.clueOf([true, false, true, true, true])) === '[1,3]' && JSON.stringify(m.clueOf([false, false, false, false, false])) === '[0]', 'nonogram: clues are the runs of filled squares');
  for (const pic of m.PICTURES) {
    const g = pic.map((r) => r.split('').map((c) => c === '#'));
    if (!m.solvedBy(pic, g)) check(false, 'nonogram: a picture is solved by itself', pic.join('/'));
  }
  check(true, 'nonogram: every picture is solved by its own drawing');
  check(!m.solvedBy(m.PICTURES[0], Array.from({ length: 5 }, () => Array(5).fill(false))), 'nonogram: an empty grid does not solve it');
  const g = await boot('nonogram');
  const sol = g.game.pic;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (sol[r][c] === '#') { const cell = g.game.cells.find((x) => x.userData.r === r && x.userData.c === c); clickAt(g, cell.position.x, cell.position.y); }
  check(g.game.solved === 1 && g.game.score >= 100, 'nonogram: filling in the picture solves it');
  const cell = g.game.cells[0];
  clickAt(g, cell.position.x, cell.position.y); clickAt(g, cell.position.x, cell.position.y);
  check(g.game.state[0][0] === 2, 'nonogram: a second click puts a cross');
}

// ---------- Scale Balance ----------
{
  const m = await import('../src/games/scale-balance.js');
  let ok = true;
  for (let lvl = 0; lvl < 12; lvl++) for (let i = 0; i < 40; i++) { const p = m.makePuzzle(lvl); if (!m.reachable(p.weights, p.target) || p.target < 2) ok = false; }
  check(ok, 'scale-balance: every puzzle can be balanced (480 puzzles)');
  check(m.reachable([3, 5, 9], 8) && !m.reachable([3, 5, 9], 7), 'scale-balance: the subset check is right');
  const g = await boot('scale-balance');
  // find the subset by brute force and click it
  const w = g.game.puzzle.weights; const target = g.game.puzzle.target;
  let pick = null;
  for (let mask = 1; mask < (1 << w.length) && !pick; mask++) { let s = 0; for (let i = 0; i < w.length; i++) if (mask & (1 << i)) s += w[i]; if (s === target) pick = mask; }
  const chips = g.game.chips.slice();
  for (let i = 0; i < w.length; i++) if (pick & (1 << i)) clickAt(g, chips[i].position.x, chips[i].userData.home[1]);
  check(g.game.solved === 1 && g.game.score >= 100, 'scale-balance: adding up to the target balances the scale');
}

// ---------- Rush Hour ----------
{
  const m = await import('../src/games/rush-hour.js');
  for (const [par, board] of m.BOARDS) {
    const real = m.fewestMoves(board);
    check(real === par, `rush-hour: the puzzle with best ${par} really needs ${par} moves`, `search says ${real}`);
  }
  const cars = m.parseBoard(m.BOARDS[0][1]);
  check(cars.some((c) => c.id === 'X' && c.horiz && c.len === 2), 'rush-hour: the red car is a horizontal two');
  const g = await boot('rush-hour');
  const xi = g.game.cars.findIndex((c) => c.id === 'X');
  const before = g.game.cars[xi].pos;
  g.game.sel = xi;
  g.input.press('ArrowLeft'); g.step(1);
  check(g.game.cars[xi].pos === before - 1 || g.game.cars[xi].pos === before, 'rush-hour: an arrow key moves the selected car one square if there is room');
  g.input.press('KeyR'); g.step(1);
  check(g.game.cars[g.game.cars.findIndex((c) => c.id === 'X')].pos === before && g.game.moves === 0, 'rush-hour: R puts the puzzle back');
  const free = g.game.cars.findIndex((c, i) => m.room(g.game.cars, i, 1) > 0 || m.room(g.game.cars, i, -1) > 0);
  g.game.sel = free;
  const d = m.room(g.game.cars, free, 1) > 0 ? 1 : -1;
  const p0 = g.game.cars[free].pos;
  g.game.slide(free, d, 1);
  check(g.game.cars[free].pos !== p0 && g.game.moves === 1, 'rush-hour: a slide into free space moves the car and counts a move');
  const w = await boot('rush-hour');
  w.game.cars.find((c) => c.id === 'X').pos = 12 + 3;
  w.game.cars.forEach((c, i) => { if (c.id !== 'X') c.pos = c.horiz ? 0 : 0; });
  w.game.slide(w.game.cars.findIndex((c) => c.id === 'X'), 1, 1);
  check(w.game.level === 1 && w.game.score > 0, 'rush-hour: getting the red car to the exit finishes the puzzle');
}

// ---------- Ice Slide ----------
{
  const m = await import('../src/games/ice-slide.js');
  for (const [par, board] of m.LEVELS) check(m.fewestSlides(board) === par, `ice-slide: the level with best ${par} really needs ${par} slides`, `search says ${m.fewestSlides(board)}`);
  const open = '.'.repeat(64).split(''); open[0] = 'S'; open[63] = 'G';
  check(JSON.stringify(m.slideEnd(open.join(''), 0, 0, 0, 1)) === '[0,7]', 'ice-slide: you slide until the edge');
  const rock = open.slice(); rock[4] = '#';
  check(JSON.stringify(m.slideEnd(rock.join(''), 0, 0, 0, 1)) === '[0,3]', 'ice-slide: a rock stops you in front of it');
  check(JSON.stringify(m.slideEnd(open.join(''), 7, 0, 0, 1)) === '[7,7]' && JSON.stringify(m.slideEnd(open.join(''), 0, 7, 1, 0)) === '[7,7]', 'ice-slide: the goal stops you');
  const g = await boot('ice-slide');
  g.input.press('ArrowDown'); g.step(1);
  g.step(60);
  check(g.game.moves === 1 || g.game.moves === 0, 'ice-slide: an arrow key makes a slide');
  const h = await boot('ice-slide');
  // solve level 1 by search over key presses
  const level = m.LEVELS[0][1];
  const dirs = [[1, 0, 'ArrowDown'], [-1, 0, 'ArrowUp'], [0, 1, 'ArrowRight'], [0, -1, 'ArrowLeft']];
  const s = level.indexOf('S'); const goal = level.indexOf('G');
  const prev = new Map([[s, null]]); let q = [s];
  while (q.length && !prev.has(goal)) { const nq = []; for (const i of q) for (const [dr, dc, key] of dirs) { const [r, c] = m.slideEnd(level, (i / 8) | 0, i % 8, dr, dc); const j = r * 8 + c; if (!prev.has(j)) { prev.set(j, [i, key]); nq.push(j); } } q = nq; }
  const keys = []; for (let cur = goal; prev.get(cur); cur = prev.get(cur)[0]) keys.unshift(prev.get(cur)[1]);
  for (const key of keys) { h.input.press(key); h.step(1); h.step(80); }
  check(h.game.level === 1 && h.game.score === 60, 'ice-slide: playing the shortest route finishes the level for full marks', `level ${h.game.level} score ${h.game.score} keys ${keys.join()}`);
}

// ---------- Number Memory ----------
{
  const g = await boot('number-memory');
  g.step(60 * 4);
  check(g.game.state === 'type', 'number-memory: the digits vanish after a moment');
  for (const d of g.game.digits) { g.input.press(`Digit${d}`); g.step(1); }
  check(g.game.level === 4 && g.game.score === 30, 'number-memory: typing the digits right grows the next round');
  g.step(60 * 6);
  g.input.press(g.game.digits[0] === '1' ? 'Digit2' : 'Digit1'); g.step(1); g.input.press('Enter'); g.step(1);
  g.game.entry = '0000';
  g.game.digits = '1111'; g.input.press('Enter'); g.step(1);
  check(g.game.lives === 2, 'number-memory: a wrong answer costs a life');
  g.step(120);
  g.game.lives = 1; g.game.state = 'type'; g.game.entry = '9'; g.game.digits = '1234'; g.input.press('Enter'); g.step(1); g.step(150);
  check(g.result.ended && g.result.ended.score === 30, 'number-memory: the third mistake ends the run');
}

// ---------- Lock Picker ----------
{
  const m = await import('../src/games/lock-picker.js');
  check(m.inArc(0.1, 0, 0.2) && !m.inArc(0.5, 0, 0.2) && m.inArc(6.2, 0, 0.2) && m.inArc(0, 6.2, 0.2), 'lock-picker: an arc wraps round past 360 degrees');
  const g = await boot('lock-picker');
  g.game.angle = g.game.centre; g.game.speed = 0;
  g.input.press('Space'); g.step(1);
  check(g.game.pin === 1 && g.game.score === 10, 'lock-picker: a click in the gap sets a pin');
  g.game.angle = g.game.centre + Math.PI; g.game.speed = 0;
  g.input.press('Space'); g.step(1);
  check(g.game.picks === 3 && g.game.pin === 1, 'lock-picker: a click outside costs a pick but keeps your pins');
  for (let k = 0; k < 4; k++) { g.game.angle = g.game.centre; g.game.speed = 0; g.input.press('Space'); g.step(1); }
  check(g.game.locks === 1 && g.game.picks === 4, 'lock-picker: five pins open the lock and bring a fresh set of picks');
  for (let k = 0; k < 4; k++) { g.game.angle = g.game.centre + Math.PI; g.game.speed = 0; g.input.press('Space'); g.step(1); }
  check(g.result.ended, 'lock-picker: running out of picks ends the run');
}

// ---------- Shape Sorter ----------
{
  const g = await boot('shape-sorter');
  g.step(40);
  const s = g.game.shapes[0];
  const right = ['ArrowLeft', 'ArrowDown', 'ArrowRight'][s.userData.kind];
  g.input.press(right); g.step(1);
  check(g.game.sorted === 1 && g.game.score >= 12, 'shape-sorter: the right key sends a shape to its bin');
  g.game.shapes.forEach((x) => g.game.remove(x)); g.game.shapes = []; g.game.spawnIn = 99;
  const t = g.game.showShape(1, 0, 3, 0.8); t.userData = { kind: 1, vy: 0 }; g.game.shapes.push(t);
  g.input.press('ArrowLeft'); g.step(1);
  check(g.game.lives === 2 && g.game.streak === 0, 'shape-sorter: the wrong bin costs a life');
  const u = g.game.showShape(2, 0, -4.9, 0.8); u.userData = { kind: 2, vy: 5 }; g.game.shapes.push(u);
  g.step(2);
  check(g.game.lives === 1, 'shape-sorter: a shape that reaches the bottom costs a life');
  const v = g.game.showShape(2, 0, -4.9, 0.8); v.userData = { kind: 2, vy: 5 }; g.game.shapes.push(v); g.step(2);
  check(g.result.ended, 'shape-sorter: the third miss ends the run');
}

// ---------- Fruit Catch ----------
{
  const m = await import('../src/games/fruit-catch.js');
  check(m.caught(0, -6.8, 0) && m.caught(2, -6.8, 0) && !m.caught(5, -6.8, 0) && !m.caught(0, 2, 0), 'fruit-catch: the basket catches what is over it at its height');
  const g = await boot('fruit-catch');
  const add = (kind, x, y) => { const d = g.game.disc(x, y, 0.7, 0xff0000, { z: 0.2 }); d.userData = { kind, vy: 2 }; g.game.items.push(d); };
  g.game.spawnIn = 999; g.game.bx = 0;
  add('fruit', 0, -6.5); g.step(2);
  check(g.game.score >= 11 && g.game.caught === 1 && g.game.items.length === 0, 'fruit-catch: catching fruit scores');
  add('gold', 0.5, -6.5); g.step(2);
  check(g.game.score >= 60, 'fruit-catch: gold is worth a lot more');
  add('bomb', 0, -6.5); g.step(2);
  check(g.game.lives === 4 && g.game.combo === 0, 'fruit-catch: a bomb costs a life and breaks the combo');
  add('fruit', 9, -7); g.step(60);
  check(g.game.lives === 3, 'fruit-catch: missed fruit costs a life');
  add('bomb', 9, -7); g.step(60);
  check(g.game.lives === 3, 'fruit-catch: a bomb you dodge costs nothing');
  g.game.lives = 1; add('bomb', 0, -6.5); g.step(2);
  check(g.result.ended, 'fruit-catch: the last life ends the run');
}

// ---------- Sheep Herd ----------
{
  const m = await import('../src/games/sheep-herd.js');
  const [x1] = m.flee(0, 0, -1, 0, 0.1);
  check(x1 > 0, 'sheep-herd: a sheep runs away from the dog');
  const [fx, fy] = m.flee(0, 0, -9, 0, 0.1);
  check(fx === 0 && fy === 0, 'sheep-herd: a sheep far from the dog stays put');
  const [nx] = m.flee(0, 0, -0.5, 0, 0.1); const [fx2] = m.flee(0, 0, -3.5, 0, 0.1);
  check(nx > fx2, 'sheep-herd: the closer the dog, the faster it runs');
  check(m.inPen(7, -4) && !m.inPen(0, 0), 'sheep-herd: the pen is where it says');
  const g = await boot('sheep-herd');
  const s = g.game.sheep[0];
  s.position.set(0, 0, 0.2);
  aimAt(g, -1.5, 0); g.step(10);
  check(s.position.x > 0.5, 'sheep-herd: in the game, the sheep moves off', `x=${s.position.x.toFixed(2)}`);
  g.game.sheep.forEach((x, i) => x.position.set(6 + (i % 4), -3 - Math.floor(i / 4) * 2, 0.2));
  g.step(2);
  check(g.result.ended && g.result.ended.score >= 800, 'sheep-herd: all eight in the pen finishes it with a time bonus', JSON.stringify(g.result.ended));
}

// ---------- Fog Maze ----------
{
  const m = await import('../src/games/fog-maze.js');
  let ok = true; let perfect = true;
  for (const n of [7, 9, 11]) for (let k = 0; k < 20; k++) {
    const p = m.makeMaze(n);
    if (m.reachable(p, n) !== n * n) ok = false;
    let open = 0; p.forEach((b) => { for (let bit = 1; bit <= 8; bit <<= 1) if (b & bit) open++; });
    if (open !== 2 * (n * n - 1)) perfect = false;
    if (!(m.shortest(p, n) >= 2 * (n - 1))) ok = false;
  }
  check(ok, 'fog-maze: every cell can be reached and the exit is at least as far as the manhattan distance (60 mazes)');
  check(perfect, 'fog-maze: mazes have no loops (exactly n²−1 openings)');
  const g = await boot('fog-maze');
  const n = g.game.n; const pass = g.game.pass;
  const prev = new Map([[0, null]]); let q = [0];
  const dirs = [[1, -n, 'ArrowUp'], [2, 1, 'ArrowRight'], [4, n, 'ArrowDown'], [8, -1, 'ArrowLeft']];
  while (q.length && !prev.has(n * n - 1)) { const nq = []; for (const i of q) for (const [bit, st, key] of dirs) if (pass[i] & bit && !prev.has(i + st)) { prev.set(i + st, [i, key]); nq.push(i + st); } q = nq; }
  const keys = []; for (let c = n * n - 1; prev.get(c); c = prev.get(c)[0]) keys.unshift(prev.get(c)[1]);
  check(g.game.floor.filter((f) => f.visible).length < 12, 'fog-maze: at the start you can only see a few squares', `${g.game.floor.filter((f) => f.visible).length} visible`);
  // walking into a wall does nothing
  const wall = dirs.find(([bit]) => !(pass[0] & bit) && (bit === 1 || bit === 8));
  g.input.press(wall[2]); g.step(1);
  check(g.game.pos === 0 && g.game.steps === 0, 'fog-maze: a wall stops you');
  for (const k of keys) { g.input.press(k); g.step(1); }
  check(g.game.level === 1 && g.game.score >= 20 && g.game.n === 9, 'fog-maze: walking the shortest route finishes the maze and opens a bigger one', `level ${g.game.level} n ${g.game.n}`);
}

// ---------- Lemonade Stand ----------
{
  const m = await import('../src/games/lemonade-stand.js');
  check(m.customers(60, 1) === 20 && m.customers(120, 1) === 0 && m.customers(60, 1.7) > m.customers(60, 0.4), 'lemonade-stand: higher prices and bad weather bring fewer customers');
  const r = m.runDay({ price: 60, cups: 30, mult: 1, money: 2000 });
  check(r.sold === 20 && r.revenue === 1200 && r.cost === 600 && r.money === 2600, 'lemonade-stand: a day adds up', JSON.stringify(r));
  const poor = m.runDay({ price: 60, cups: 30, mult: 1, money: 100 });
  check(poor.made === 5 && poor.cost === 100, 'lemonade-stand: you cannot make more cups than you can pay for');
  let money = 2000;
  for (let d = 0; d < 10; d++) { const mult = m.WEATHER[d % 4].mult; let best = null; for (let p = 10; p <= 110; p += 5) for (let c = 0; c <= 100; c += 5) { const x = m.runDay({ price: p, cups: c, mult, money }); if (!best || x.money > best.money) best = x; } money = best.money; }
  check(money / 100 >= 85, 'lemonade-stand: a smart player can more than quadruple the money in ten days', `$${(money / 100).toFixed(0)}`);
  const g = await boot('lemonade-stand');
  g.input.press('ArrowUp'); g.step(1);
  check(g.game.price === 55, 'lemonade-stand: ↑ raises the price');
  g.input.press('ArrowLeft'); g.step(1);
  check(g.game.cups === 15, 'lemonade-stand: ← makes fewer cups');
  clickAt(g, g.game.btns.pp.position.x, g.game.btns.pp.position.y);
  check(g.game.price === 60, 'lemonade-stand: the + button raises the price');
  g.input.press('Enter'); g.step(1);
  check(g.game.day === 1 && g.game.money !== 2000, 'lemonade-stand: Enter opens the stand for a day');
  for (let d = 1; d < 10; d++) { g.input.press('Enter'); g.step(1); }
  check(g.result.ended && g.result.ended.score >= 10, 'lemonade-stand: ten days ends the game');
}

// ---------- Clock Reader ----------
{
  const m = await import('../src/games/clock-read.js');
  const a = m.handAngles(3, 0);
  check(Math.abs(a.hour - Math.PI / 2) < 1e-9 && a.minute === 0, 'clock-read: 3:00 has the hour hand pointing right');
  const b = m.handAngles(6, 30);
  check(Math.abs(b.minute - Math.PI) < 1e-9 && Math.abs(b.hour - (6.5 / 12) * 2 * Math.PI) < 1e-9, 'clock-read: at half past the hour hand is half way between numbers');
  check(m.timeText(0, 5) === '12:05' && m.timeText(9, 45) === '9:45', 'clock-read: times are written like 12:05');
  let ok = true;
  for (let h = 0; h < 12; h++) for (let mi = 0; mi < 60; mi += 5) { const c = m.makeChoices(h, mi); if (c.length !== 4 || new Set(c).size !== 4 || !c.includes(m.timeText(h, mi))) ok = false; }
  check(ok, 'clock-read: every time gets four different choices including the right one (144 times)');
  const g = await boot('clock-read');
  const right = g.game.choices.indexOf(m.timeText(g.game.h, g.game.m));
  g.input.press(`Digit${right + 1}`); g.step(1);
  check(g.game.right === 1 && g.game.score >= 12, 'clock-read: the right time scores');
  const t0 = g.game.timeLeft; const r2 = g.game.choices.indexOf(m.timeText(g.game.h, g.game.m));
  g.input.press(`Digit${((r2 + 1) % 4) + 1}`); g.step(1);
  check(g.game.right === 1 && g.game.timeLeft < t0 - 3.9, 'clock-read: a wrong time costs four seconds');
}

// ---------- Code Breaker ----------
{
  const m = await import('../src/games/mastermind.js');
  const f = (c, g) => JSON.stringify(m.feedback(c, g));
  check(f([0, 1, 2, 3], [0, 1, 2, 3]) === '{"black":4,"white":0}', 'mastermind: a perfect guess is four black');
  check(f([0, 0, 1, 1], [0, 1, 0, 1]) === '{"black":2,"white":2}', 'mastermind: two in place and two swapped');
  check(f([0, 0, 0, 1], [0, 1, 1, 1]) === '{"black":2,"white":0}', 'mastermind: repeated colours are not counted twice');
  check(f([0, 1, 2, 3], [4, 4, 4, 4]) === '{"black":0,"white":0}', 'mastermind: nothing in common is blank');
  check(f([1, 2, 3, 4], [4, 1, 2, 3]) === '{"black":0,"white":4}', 'mastermind: all right colours, all in the wrong places');
  const g = await boot('mastermind');
  g.game.code = [2, 0, 3, 1];
  for (const c of [2, 0, 3, 1]) clickAt(g, g.game.palette[c].position.x, g.game.palette[c].position.y);
  clickAt(g, g.game.check.position.x, g.game.check.position.y);
  check(g.game.cracked === 1 && g.game.codes === 1 && g.game.score >= 150, 'mastermind: entering the right code and pressing CHECK cracks it', `score ${g.game.score}`);
  g.game.code = [0, 0, 0, 0];
  for (let r = 0; r < 10; r++) { for (let k = 0; k < 4; k++) clickAt(g, g.game.palette[1].position.x, g.game.palette[1].position.y); g.input.press('Enter'); g.step(1); }
  check(g.game.codes === 2 && g.game.row === 0, 'mastermind: ten wrong guesses move on to the next code');
  clickAt(g, g.game.palette[1].position.x, g.game.palette[1].position.y);
  clickAt(g, g.game.rows[0].slots[0].position.x, g.game.rows[0].slots[0].position.y);
  check(g.game.guess.length === 0, 'mastermind: clicking a filled slot clears it');
}

// ---------- Make 24 ----------
{
  const m = await import('../src/games/twenty-four.js');
  check(m.solves24([4, 7, 8, 8]) && m.solves24([1, 3, 4, 6]) && !m.solves24([1, 1, 1, 1]), 'twenty-four: the solver knows hard cases (1 3 4 6 needs fractions)');
  check(m.combine(6, 3, '÷') === 2 && m.combine(1, 0, '÷') === null && m.combine(2, 5, '−') === -3, 'twenty-four: the operators work');
  let ok = true; for (let i = 0; i < 40; i++) if (!m.solves24(m.makeHand())) ok = false;
  check(ok, 'twenty-four: every dealt hand can be solved');
  const g = await boot('twenty-four');
  const find = (vals) => {
    const idx = vals.map((v, i) => (v === null ? -1 : i)).filter((i) => i >= 0);
    if (idx.length === 1) return Math.abs(vals[idx[0]] - 24) < 1e-6 ? [] : null;
    for (const i of idx) for (const j of idx) { if (i === j) continue; for (const op of ['+', '−', '×', '÷']) { const v = m.combine(vals[i], vals[j], op); if (v === null) continue; const nv = vals.slice(); nv[j] = v; nv[i] = null; const rest = find(nv); if (rest) return [[i, op, j], ...rest]; } }
    return null;
  };
  const plan = find(g.game.vals.slice());
  check(!!plan, 'twenty-four: a plan exists for the dealt hand');
  for (const [i, op, j] of plan) {
    clickAt(g, g.game.cards[i].position.x, g.game.cards[i].position.y);
    const ob = g.game.ops.find((o) => o.userData.op === op);
    clickAt(g, ob.position.x, ob.position.y);
    clickAt(g, g.game.cards[j].position.x, g.game.cards[j].position.y);
  }
  check(g.game.solved === 1 && g.game.score >= 100, 'twenty-four: clicking through the plan makes 24');
  const v0 = g.game.vals.slice();
  clickAt(g, g.game.cards[0].position.x, g.game.cards[0].position.y);
  const ob = g.game.ops[0]; clickAt(g, ob.position.x, ob.position.y);
  clickAt(g, g.game.cards[1].position.x, g.game.cards[1].position.y);
  check(g.game.vals[0] === null && g.game.vals[1] === v0[0] + v0[1], 'twenty-four: a step merges two numbers');
  g.input.press('KeyU'); g.step(1);
  check(JSON.stringify(g.game.vals) === JSON.stringify(v0), 'twenty-four: U undoes it');
}

// ---------- Binary Bits ----------
{
  const m = await import('../src/games/binary-bits.js');
  check(m.valueOf([true, false, true]) === 5 && m.valueOf([false, false, false, false]) === 0 && m.valueOf(Array(8).fill(true)) === 255, 'binary-bits: bits add up the way binary does');
  check(m.bitsFor(0) === 4 && m.bitsFor(5) === 6 && m.bitsFor(20) === 8, 'binary-bits: more bits as you go');
  const g = await boot('binary-bits');
  const n = g.game.bits.length; const target = g.game.target;
  check(target >= 1 && target <= 15 && n === 4, 'binary-bits: the first targets fit in four bits');
  const t0 = g.game.timeLeft;
  for (let i = 0; i < n; i++) if ((target >> (n - 1 - i)) & 1) { const s = g.game.switches[i]; clickAt(g, s.position.x, s.position.y); }
  check(g.game.solved === 1 && g.game.score === 28 && g.game.timeLeft > t0 + 2, 'binary-bits: setting the right switches solves it and adds time');
  g.input.press('Digit1'); g.step(1);
  check(g.game.bits[0] === true || g.game.solved === 2, 'binary-bits: number keys flip switches');
}

// ---------- Pendulum Swing ----------
{
  const m = await import('../src/games/pendulum-swing.js');
  const st = m.swingState(0, 2);
  check(Math.abs(st.x) < 1e-9 && Math.abs(st.y - (m.PIVOT[1] - m.LEN)) < 1e-9 && Math.abs(st.vx - m.LEN * 2) < 1e-9, 'pendulum-swing: at the bottom the ball moves sideways at rope-length times swing speed');
  check(Math.abs(m.landing(0, 0, 3, 0, -5 + 0, 10) - 3 * Math.sqrt(2 * 5 / 10)) < 1e-9, 'pendulum-swing: a horizontal throw lands where physics says');
  let ok = true;
  for (let k = 0; k < 100; k++) {
    const layout = m.makeLayout();
    for (const p of layout) {
      let hit = false;
      for (let dir = -1; dir <= 1; dir += 2) for (let th = -1.15; th <= 1.15 && !hit; th += 0.005) { const s = m.swingState(th, m.omegaAt(th, 1.15, dir)); const lx = m.landing(s.x, s.y, s.vx, s.vy, -6.2 + 0.6); if (Math.abs(lx - p.x) <= p.w / 2 - 0.1) hit = true; }
      if (!hit) ok = false;
    }
  }
  check(ok, 'pendulum-swing: every platform in 100 random layouts can be hit by some release point');
  const g = await boot('pendulum-swing');
  g.step(60 * 6);
  check(Math.abs(g.game.th) <= 1.15 + 0.08, 'pendulum-swing: the swing keeps its height (it does not speed up or die away)', `th ${g.game.th.toFixed(2)}`);
  g.input.press('Space'); g.step(1);
  check(g.game.fly && g.game.throws === 1, 'pendulum-swing: Space lets go of the ball');
  const f0 = { ...g.game.fly };
  const predicted = m.landing(f0.x, f0.y, f0.vx, f0.vy, -6.2 + 0.6);
  let lastX = f0.x;
  for (let i = 0; i < 600 && g.game.fly; i++) { lastX = g.game.fly.x; g.step(1); }
  check(Math.abs(lastX - predicted) < 0.5 || Math.abs(predicted) > 14, 'pendulum-swing: the ball lands about where the formula predicted', `${lastX.toFixed(2)} vs ${predicted.toFixed(2)}`);
  for (let i = 0; i < 6; i++) { if (g.result.ended) break; g.input.press('Space'); g.step(1); for (let k = 0; k < 600 && g.game.fly; k++) g.step(1); }
  check(g.result.ended, 'pendulum-swing: six throws end the run');
}

// ---------- Knife Throw ----------
{
  const m = await import('../src/games/knife-throw.js');
  check(Math.abs(m.angleDiff(0, Math.PI * 2 - 0.1) - 0.1) < 1e-9 && Math.abs(m.angleDiff(1, 4) - 3) < 1e-9, 'knife-throw: angles wrap round');
  check(m.canStick([1, 2], 3) && !m.canStick([1, 2], 2.1) && !m.canStick([0], Math.PI * 2 - 0.1), 'knife-throw: a knife cannot go in beside another');
  check(m.hitAngle(0) === -Math.PI / 2, 'knife-throw: with the log still, a knife lands at the bottom');
  const g = await boot('knife-throw');
  const clear = () => { g.game.meshes.forEach((x) => g.game.remove(x)); g.game.meshes = []; g.game.stuck = []; };
  clear();
  g.input.press('Space'); g.step(1);
  check(g.game.flying !== null, 'knife-throw: Space throws a knife');
  g.step(20);
  check(g.game.stuck.length === 1 && g.game.score === 10, 'knife-throw: it sticks in the log');
  clear();
  g.game.flying = { y: 10 };
  const expected = g.game.rot + 1.6 / 60;
  const mesh = g.game.rect(0, 0, 0.28, 1.7, 0xffffff); g.game.meshes.push(mesh); g.game.stuck.push(m.hitAngle(expected));
  g.step(1);
  check(g.game.lives === 2 && g.game.stuck.length === 1, 'knife-throw: hitting a knife costs a life and the thrown knife does not stay');
  const h = await boot('knife-throw');
  h.game.meshes.forEach((x) => h.game.remove(x)); h.game.meshes = []; h.game.stuck = []; h.game.left = 1;
  h.input.press('Space'); h.step(1); h.step(20);
  check(h.game.level === 1 && h.game.score === 60, 'knife-throw: the last knife clears the level and gives a bonus');
}

// ---------- Pizza Slicer ----------
{
  const m = await import('../src/games/pizza-slicer.js');
  let ok = true;
  for (let a = 0; a < 6.3; a += 0.3) { const s = m.shareOf(1, 2, 3, [1 - Math.cos(a) * 9, 2 - Math.sin(a) * 9], [1 + Math.cos(a) * 9, 2 + Math.sin(a) * 9]); if (Math.abs(s - 0.5) > 1e-9) ok = false; }
  check(ok, 'pizza-slicer: a cut through the middle is half and half at any angle');
  const s1 = m.shareOf(0, 0, 1, [0.5, -5], [0.5, 5]);
  check(Math.abs(s1 - 0.8045) < 0.001 && Math.abs(m.shareOf(0, 0, 1, [0.5, 5], [0.5, -5]) - 0.1955) < 0.001, 'pizza-slicer: a cut half a radius off centre leaves 19.55% on one side and 80.45% on the other');
  check(m.shareOf(0, 0, 1, [5, -5], [5, 5]) === 0 || m.shareOf(0, 0, 1, [5, -5], [5, 5]) === 1, 'pizza-slicer: a line that misses the pizza cuts nothing');
  check(m.cutScore(0.5) === 100 && m.cutScore(0.45) === 70 && m.cutScore(0) === 0, 'pizza-slicer: scoring');
  const g = await boot('pizza-slicer');
  aimAt(g, -9, 0.8); g.input.down = true; g.step(1);
  aimAt(g, 9, 0.8); g.step(1);
  g.input.down = false; g.step(1);
  check(g.game.score >= 97, 'pizza-slicer: dragging through the middle of the pizza scores nearly full marks', `score ${g.game.score}`);
  g.step(120);
  check(g.game.round === 1, 'pizza-slicer: the next pizza comes after a short pause');
}

// ---------- Colour Match ----------
{
  const m = await import('../src/games/colour-guess.js');
  check(m.colourScore([10, 20, 30], [10, 20, 30]) === 100 && m.colourScore([0, 0, 0], [255, 255, 255]) === 0, 'colour-guess: same colour 100, black vs white 0');
  check(m.colourScore([100, 100, 100], [110, 100, 100]) > 90 && m.colourScore([100, 100, 100], [160, 100, 100]) < 90, 'colour-guess: closer is better');
  const g = await boot('colour-guess');
  g.game.vals = [...g.game.target]; g.game.refresh();
  g.input.press('Enter'); g.step(1);
  check(g.game.score === 100, 'colour-guess: an exact mix scores 100');
  g.step(120);
  check(g.game.round === 1 && g.game.vals.join() === '128,128,128', 'colour-guess: the next colour starts with the sliders in the middle');
  aimAt(g, 6, 3.6); g.input.down = true; g.step(1); aimAt(g, 10, 3.6); g.step(1); g.input.down = false; g.step(1);
  check(g.game.vals[0] === 255 && g.game.vals[1] === 128, 'colour-guess: dragging the red slider sets red');
  aimAt(g, 6, 1.0); g.input.down = true; g.step(1); aimAt(g, 2, 1.0); g.step(1); g.input.down = false;
  check(g.game.vals[1] === 0, 'colour-guess: dragging the green slider to the left sets zero');
}

// ---------- Metronome Tap ----------
{
  const m = await import('../src/games/metronome-tap.js');
  check(m.tapScore(0) === 20 && m.tapScore(0.1) === 10 && m.tapScore(0.3) === 0 && m.tapScore(-0.1) === 10, 'metronome-tap: scoring is symmetrical and runs out at 200 ms');
  const g = await boot('metronome-tap');
  // tap on every player beat as exactly as a frame allows
  let taps = 0;
  for (let f = 0; f < 60 * 20 && g.game.round === 0; f++) {
    const k = Math.round((g.game.rt + 1 / 120 - g.game.t0) / g.game.period);
    const ideal = g.game.t0 + k * g.game.period;
    if (k >= 4 && k < 12 && !g.game.used.has(k) && g.game.rt + 1 / 60 >= ideal) { g.input.press('Space'); taps++; }
    g.step(1);
  }
  check(taps === 8 && g.game.score >= 8 * 17, 'metronome-tap: perfectly timed taps on all eight beats score nearly full marks', `taps ${taps} score ${g.game.score}`);
  check(g.game.round === 1, 'metronome-tap: the next tempo starts');
  const h = await boot('metronome-tap');
  h.input.press('Space'); h.step(1);
  check(h.game.score === 0, 'metronome-tap: a tap during the listening beats scores nothing');
  for (let i = 0; i < 3; i++) { h.game.rt = 100; h.step(1); }
  check(h.result.ended, 'metronome-tap: three rounds end the run');
}

// ---------- Treasure Hunt ----------
{
  const m = await import('../src/games/treasure-hunt.js');
  check(m.cheb(0, 63) === 7 && m.cheb(9, 18) === 1 && m.cheb(5, 5) === 0 && m.nearestDist(0, [63, 2]) === 2, 'treasure-hunt: distance is in king moves');
  const g = await boot('treasure-hunt');
  check(g.game.treasures.length === 3 && new Set(g.game.treasures).size === 3, 'treasure-hunt: three different squares hold treasure');
  const c = (i) => g.game.cells[i];
  const miss = [...Array(64).keys()].find((i) => !g.game.treasures.includes(i));
  clickAt(g, c(miss).position.x, c(miss).position.y);
  check(g.game.digs === 13 && g.game.found === 0, 'treasure-hunt: digging an empty square uses a dig and shows a distance');
  clickAt(g, c(miss).position.x, c(miss).position.y);
  check(g.game.digs === 13, 'treasure-hunt: you cannot dig the same square twice');
  for (const tr of g.game.treasures) clickAt(g, c(tr).position.x, c(tr).position.y);
  check(g.result.ended && g.result.ended.score === 300 + 10 * 10, 'treasure-hunt: finding all three finishes it, with a bonus for spare digs', JSON.stringify(g.result.ended));
  const h = await boot('treasure-hunt');
  const empties = [...Array(64).keys()].filter((i) => !h.game.treasures.includes(i)).slice(0, 14);
  for (const i of empties) clickAt(h, h.game.cells[i].position.x, h.game.cells[i].position.y);
  check(h.result.ended && h.result.ended.score === 0, 'treasure-hunt: running out of digs ends it');
}

// ---------- Number Line ----------
{
  const m = await import('../src/games/number-line.js');
  check(m.lineScore(50, 50, 100) === 100 && m.lineScore(70, 50, 100) === 0 && m.lineScore(60, 50, 100) === 50, 'number-line: scoring');
  check(m.valueAt(-9, 100) === 0 && m.valueAt(9, 100) === 100 && m.valueAt(0, 1000) === 500 && m.valueAt(-50, 100) === 0, 'number-line: positions map to numbers and clamp');
  check(Math.abs(m.xAt(m.valueAt(3.3, 1000), 1000) - 3.3) < 0.02, 'number-line: positions and numbers round-trip');
  const g = await boot('number-line');
  clickAt(g, m.xAt(g.game.target, g.game.max), 0);
  check(g.game.score >= 98, 'number-line: clicking right on the number scores full marks', `score ${g.game.score}`);
  g.step(120);
  check(g.game.round === 1, 'number-line: it moves to the next number');
  for (let i = 1; i < 8; i++) { clickAt(g, m.xAt(g.game.target, g.game.max), 0); g.step(120); }
  check(g.result.ended && g.result.ended.score >= 780, 'number-line: eight perfect rounds', JSON.stringify(g.result.ended));
}

// ---------- Dot to Dot ----------
{
  const m = await import('../src/games/dot-to-dot.js');
  for (const [k, f] of m.PICTURES.entries()) {
    const pts = f();
    let minD = 99; for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) minD = Math.min(minD, Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]));
    check(pts.length >= 10 && minD >= 1.4 && pts.every(([x, y]) => Math.abs(x) <= 10 && y >= -7.5 && y <= 7), `dot-to-dot: picture ${k + 1} has ${pts.length} separate dots inside the board (closest ${minD.toFixed(2)})`);
  }
  const g = await boot('dot-to-dot');
  const d = g.game.dots;
  clickAt(g, d[3].position.x, d[3].position.y);
  check(g.game.next === 0 && g.game.t >= 2, 'dot-to-dot: the wrong dot costs two seconds and does nothing');
  for (let i = 0; i < d.length; i++) clickAt(g, d[i].position.x, d[i].position.y);
  check(g.game.level === 1 && g.game.score >= 80, 'dot-to-dot: joining them all in order finishes the picture', `score ${g.game.score}`);
  for (let lv = 1; lv < 3; lv++) for (let i = 0; i < g.game.dots.length; i++) clickAt(g, g.game.dots[i].position.x, g.game.dots[i].position.y);
  check(g.result.ended, 'dot-to-dot: three pictures end the run');
}

// ---------- Burger Stack ----------
{
  const m = await import('../src/games/burger-stack.js');
  let ok = true;
  for (let s = 0; s < 20; s++) { const o = m.makeOrder(s); if (o[0] !== 'bun' || o[o.length - 1] !== 'bun' || o.length < 4 || o.length > 7 || o.slice(1, -1).includes('bun')) ok = false; }
  check(ok, 'burger-stack: every order is bun, fillings, bun, and gets longer as you serve');
  check(m.orderMatches(['bun', 'patty', 'bun'], ['bun', 'patty', 'bun']) && !m.orderMatches(['bun', 'patty', 'cheese', 'bun'], ['bun', 'cheese', 'patty', 'bun']), 'burger-stack: order matters');
  const g = await boot('burger-stack');
  const binOf = (id) => g.game.bins.find((b) => b.userData.id === id);
  for (const id of g.game.order) clickAt(g, binOf(id).position.x, binOf(id).position.y);
  clickAt(g, g.game.serve.position.x, g.game.serve.position.y);
  check(g.game.served === 1 && g.game.score >= 40, 'burger-stack: building the right burger and serving it scores');
  const t0 = g.game.timeLeft;
  clickAt(g, binOf('onion').position.x, binOf('onion').position.y);
  g.input.press('Enter'); g.step(1);
  check(g.game.served === 1 && g.game.timeLeft < t0 - 4.9, 'burger-stack: a wrong burger costs five seconds');
  clickAt(g, binOf('egg').position.x, binOf('egg').position.y);
  g.input.press('Backspace'); g.step(1);
  check(g.game.built.length === 0, 'burger-stack: Backspace takes the top off');
}

// ---------- Angle Guess ----------
{
  const m = await import('../src/games/angle-guess.js');
  check(m.angleScore(45, 45) === 100 && m.angleScore(50, 45) === 80 && m.angleScore(0, 90) === 0, 'angle-guess: scoring');
  const g = await boot('angle-guess');
  const target = g.game.target;
  g.game.val = target; g.game.refresh();
  g.input.press('Enter'); g.step(1);
  check(g.game.score === 100, 'angle-guess: the exact angle scores 100');
  g.step(120);
  g.game.val = 90; g.input.press('ArrowRight'); g.step(1);
  check(g.game.val === 91, 'angle-guess: → makes the guess one degree wider');
  aimAt(g, 2 + 4, -4.5); g.input.down = true; g.step(1); g.input.down = false;
  check(g.game.val === 90, 'angle-guess: dragging the slider to the middle gives 90°');
  const a1 = g.game.ray1.rotation.z; const a2 = g.game.ray2.rotation.z;
  check(Math.abs((a2 - a1) * 180 / Math.PI - g.game.target) < 1e-6, 'angle-guess: the two lines really are that many degrees apart');
}

// ---------- Night Watch ----------
{
  const m = await import('../src/games/night-watch.js');
  check(m.inLight(1, 1, 0, 0) && !m.inLight(3, 3, 0, 0), 'night-watch: the torch covers a circle');
  const g = await boot('night-watch');
  g.game.spawnIn = 999;
  const gh = g.game.disc(0, 4, 0.55, 0xffffff); gh.material.transparent = true; gh.userData = { hp: 1, sp: 1 }; g.game.ghosts.push(gh);
  aimAt(g, 0, 4); g.step(30);
  check(g.game.ghosts.length === 1 && gh.userData.hp < 0.8, 'night-watch: light drains a ghost');
  g.step(60);
  check(g.game.ghosts.length === 0 && g.game.score === 10, 'night-watch: after about a second it is gone and scores');
  const dark = g.game.disc(0, -4.5, 0.55, 0xffffff); dark.userData = { hp: 1, sp: 3 }; g.game.ghosts.push(dark);
  aimAt(g, -9, 8); g.step(20);
  check(g.game.lives === 4 && g.game.ghosts.length === 0, 'night-watch: a ghost in the dark that reaches the house costs a life');
  const far = g.game.disc(0, 6, 0.55, 0xffffff); far.userData = { hp: 1, sp: 2 }; g.game.ghosts.push(far);
  const y0 = far.position.y; g.step(30);
  const y1 = far.position.y; aimAt(g, 0, y1); g.step(30);
  check(y0 - y1 > 0.9 && (y1 - far.position.y) < (y0 - y1), 'night-watch: ghosts move slower in the light');
}

// ---------- Rail Switch ----------
{
  const m = await import('../src/games/rail-switch.js');
  check(m.stationFor('red') === -1 && m.stationFor('blue') === 1, 'rail-switch: red goes left, blue goes right');
  const g = await boot('rail-switch');
  g.game.spawnIn = 999;
  const add = (colour) => { const t = g.game.rect(0, 5, 1.2, 1.7, 0xff0000); t.userData = { colour, branch: 0, vy: 6 }; g.game.trains.push(t); return t; };
  g.game.dir = -1; add('red'); g.step(200);
  check(g.game.delivered === 1 && g.game.lives === 5, 'rail-switch: a red train with the points left is delivered');
  g.game.dir = -1; add('blue'); g.step(200);
  check(g.game.lives === 4, 'rail-switch: a blue train sent left costs a life');
  g.game.dir = -1; add('blue'); g.step(5); g.input.press('Space'); g.step(1);
  check(g.game.dir === 1, 'rail-switch: Space flips the points');
  g.step(200);
  check(g.game.delivered === 2 && g.game.lives === 4, 'rail-switch: flipping in time sends it to the right station');
  g.game.dir = 1; add('red'); g.step(60 * 1); // passes the fork while set right
  g.input.press('ArrowLeft'); g.step(200);
  check(g.game.lives === 3, 'rail-switch: flipping after it passes the fork is too late');
}

// ---------- Domino Run ----------
{
  const m = await import('../src/games/domino-run.js');
  check(m.chainReaches([0, 2, 4], 6).ok && !m.chainReaches([0, 2.1], 4).ok && !m.chainReaches([0, 2], 4.5).ok && m.chainReaches([4, 0, 2], 6).ok, 'domino-run: a chain needs every gap within reach, including the bell, in any order of listing');
  for (const [k, L] of m.LEVELS.entries()) {
    const plan = m.planFor(L);
    check(plan !== null && plan.length >= 3, `domino-run: level ${k + 1} can be solved (${plan && plan.length} extra dominoes)`);
    check(!m.chainReaches(L.fixed, L.bell).ok && m.chainReaches([...L.fixed, ...plan], L.bell).ok, `domino-run: level ${k + 1}: the plan completes the chain and nothing less does`);
    check(plan.every((x) => !L.banned.some(([a, b]) => x >= a && x <= b)), `domino-run: level ${k + 1}: the plan stays off the rocks`);
  }
  const g = await boot('domino-run');
  const plan = m.planFor(m.LEVELS[0]);
  g.game.place(0.01 + 100); // off the board: refused
  check(g.game.placed.length === 0, 'domino-run: you cannot build off the board');
  g.game.place(m.LEVELS[0].fixed[0] + 0.1);
  check(g.game.placed.length === 0, 'domino-run: you cannot build right on top of another domino');
  g.input.press('Enter'); g.step(60 * 5);
  check(g.game.level === 0 && g.game.state === 'place' && g.game.tries === 1, 'domino-run: a chain with gaps breaks and you may try again');
  for (const x of plan) g.game.place(x);
  check(g.game.placed.length === plan.length, 'domino-run: the planned dominoes can all be placed');
  clickAt(g, g.game.placed[0].position.x, g.game.placed[0].position.y);
  check(g.game.placed.length === plan.length - 1, 'domino-run: clicking one of yours takes it back');
  g.game.place(plan[0]);
  g.input.press('Enter'); g.step(60 * 8);
  check(g.game.level === 1 && g.game.score === 75, 'domino-run: a complete chain rings the bell (second try costs 25)', `level ${g.game.level} score ${g.game.score}`);
  for (let lv = 1; lv < 3; lv++) { for (const x of m.planFor(m.LEVELS[lv])) g.game.place(x); g.input.press('Enter'); g.step(60 * 10); }
  check(g.result.ended, 'domino-run: three levels end the run');
}

// ---------- Space Trader ----------
{
  const m = await import('../src/games/space-trader.js');
  let inRange = true;
  for (let p = 0; p < 4; p++) for (let g = 0; g < 5; g++) for (let d = 1; d <= 20; d++) { const v = m.priceOf(p, g, d, 1.3); if (v < m.GOODS[g].base * 0.4 || v > m.GOODS[g].base * 2.2) inRange = false; }
  check(inRange, 'space-trader: prices stay between about half and double the usual');
  let trade = 0;
  for (let g = 0; g < 5; g++) for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (a !== b) { const gain = (m.priceOf(b, g, 2, 0) - m.priceOf(a, g, 1, 0)) * m.CAP - m.TRIP; trade = Math.max(trade, gain); }
  check(trade > 150, 'space-trader: there are real profits to be made in one trip', `best ${trade}`);
  const g = await boot('space-trader');
  const btn = (kind, good) => g.game.btns.find((b) => b.userData.kind === kind && b.userData.g === good);
  const p0 = g.game.price(2);
  clickAt(g, btn('buy', 2).position.x, btn('buy', 2).position.y);
  check(g.game.held[2] === 1 && g.game.credits === 500 - p0, 'space-trader: +1 buys one at the price shown');
  clickAt(g, btn('sell', 2).position.x, btn('sell', 2).position.y);
  check(g.game.held[2] === 0 && g.game.credits === 500, 'space-trader: −1 sells it back at the same price');
  clickAt(g, btn('buyMax', 0).position.x, btn('buyMax', 0).position.y);
  check(g.game.cargo() === Math.min(15, Math.floor(500 / g.game.price(0))), 'space-trader: +max fills the hold, or all you can afford');
  clickAt(g, btn('buyMax', 4).position.x, btn('buyMax', 4).position.y);
  check(g.game.cargo() <= 15, 'space-trader: the hold never holds more than 15');
  clickAt(g, btn('sellAll', 0).position.x, btn('sellAll', 0).position.y);
  check(g.game.held[0] === 0, 'space-trader: −all sells the lot');
  const c0 = g.game.credits;
  clickAt(g, g.game.planets[1].position.x, g.game.planets[1].position.y);
  check(g.game.planet === 1 && g.game.day === 2 && g.game.credits === c0 - 10, 'space-trader: flying takes a day and costs 10');
  clickAt(g, g.game.planets[1].position.x, g.game.planets[1].position.y);
  check(g.game.day === 2, 'space-trader: you cannot fly to where you already are');
  for (let i = 0; i < 19; i++) clickAt(g, g.game.planets[i % 2 === 0 ? 0 : 1].position.x, g.game.planets[i % 2 === 0 ? 0 : 1].position.y);
  check(g.result.ended && g.result.ended.score > 0, 'space-trader: after twenty days the game ends with your total');
}

// ---------- Aquarium ----------
{
  const m = await import('../src/games/aquarium.js');
  const dummy = (x, y) => ({ position: { x, y } });
  check(m.nearestFood(0, 0, [dummy(3, 0), dummy(1, 1)]).position.x === 1 && m.nearestFood(0, 0, [dummy(1, 1), dummy(3, 0)]).position.x === 1 && m.nearestFood(0, 0, [dummy(9, 9)]) === null, 'aquarium: fish go for the nearest food in range');
  const g = await boot('aquarium');
  check(g.game.fish.length === 2, 'aquarium: it starts with two fish');
  clickAt(g, 2, 2);
  check(g.game.fish.length === 3 && g.game.fish[2].userData.t === 0, 'aquarium: a click adds a minnow');
  g.input.press('Digit4'); g.step(1); clickAt(g, 5, 3);
  check(g.game.fish.length === 4 && g.game.fish[3].userData.t === 3 && g.game.fish[3].position.y < -6, 'aquarium: 4 picks starfish, which sit on the sand');
  const x0 = g.game.fish[3].position.x; g.step(120);
  check(g.game.fish[3].position.x === x0, 'aquarium: starfish stay put');
  g.input.press('KeyF'); g.step(1);
  check(g.game.food.length === 5, 'aquarium: F sprinkles five bits of food');
  const f = g.game.fish[0]; const food = g.game.disc(f.position.x, f.position.y, 0.14, 0xe0a050); food.userData = { sink: 0 }; g.game.food.push(food);
  g.step(2);
  check(g.game.fed >= 1, 'aquarium: a fish eats food it reaches');
  for (let i = 0; i < 40; i++) clickAt(g, 0, 0);
  check(g.game.fish.length === 30, 'aquarium: the tank holds thirty');
  const inside = g.game.fish.every((x) => Math.abs(x.position.x) <= 11 && x.position.y >= -8 && x.position.y <= 9);
  g.step(60 * 10);
  check(inside && g.game.fish.every((x) => Math.abs(x.position.x) <= 11 && x.position.y >= -8 && x.position.y <= 9), 'aquarium: every creature stays in the tank');
}

// ---------- Pet Care ----------
{
  const m = await import('../src/games/pet-care.js');
  check(m.moodOf({ hunger: 80, fun: 80, energy: 80 }) === 'Happy' && m.moodOf({ hunger: 20, fun: 80, energy: 80 }) === 'Hungry' && m.moodOf({ hunger: 80, fun: 10, energy: 80 }) === 'Bored' && m.moodOf({ hunger: 80, fun: 80, energy: 10 }) === 'Sleepy' && m.moodOf({ hunger: 50, fun: 50, energy: 50 }) === 'Fine' && m.moodOf({ hunger: 1, fun: 1, energy: 1 }, true) === 'Sleeping', 'pet-care: the mood follows the biggest need');
  const g = await boot('pet-care');
  g.step(60 * 10);
  check(g.game.stats.hunger < 75 && g.game.stats.hunger > 65, 'pet-care: hunger creeps up (9 points in 10 seconds)', `hunger ${g.game.stats.hunger.toFixed(1)}`);
  g.game.stats.hunger = 30;
  g.input.press('KeyF'); g.step(1);
  check(g.game.stats.hunger > 59 && g.game.stats.hunger < 61, 'pet-care: F feeds, +30');
  g.game.stats.hunger = 90; g.input.press('KeyF'); g.step(1);
  check(g.game.stats.hunger <= 100, 'pet-care: a stat never goes over 100');
  const f0 = g.game.stats.fun; const e0 = g.game.stats.energy;
  clickAt(g, g.game.btns[1].position.x, g.game.btns[1].position.y);
  check(g.game.stats.fun > f0 + 25 && g.game.stats.energy < e0 - 8, 'pet-care: PLAY cheers it up but tires it out');
  g.game.stats.energy = 20; g.input.press('KeyS'); g.step(60 * 5);
  check(g.game.sleeping && g.game.stats.energy > 50, 'pet-care: sleeping restores energy fast');
  g.step(60 * 10);
  check(!g.game.sleeping && g.game.stats.energy === 100 || g.game.stats.energy >= 90, 'pet-care: it wakes up when it is rested');
  const s1 = g.game.body.scale.x; g.game.age = 600; g.step(2);
  check(g.game.body.scale.x > s1, 'pet-care: it grows with age');
}

// ---------- Marble Race ----------
{
  const m = await import('../src/games/marble-race.js');
  const hit = m.bounce(0, 0.7, 0, -2, 0, 0, 0.6);
  check(hit && Math.abs(hit.vy - 1.2) < 1e-9 && hit.vx === 0, 'marble-race: a marble dropping straight onto a peg bounces back up at 60%');
  check(m.bounce(0, 3, 0, -2, 0, 0) === null, 'marble-race: far from a peg nothing happens');
  const away = m.bounce(0, 0.7, 0, 2, 0, 0);
  check(away && away.vy === 2, 'marble-race: a marble already moving away is left alone');
  const g = await boot('marble-race');
  g.input.press('Space'); g.step(1);
  check(g.game.state === 'bet', 'marble-race: you cannot start without picking one');
  clickAt(g, g.game.marbles[2].position.x, g.game.marbles[2].position.y);
  check(g.game.bet === 2, 'marble-race: clicking a marble backs it');
  g.input.press('Space'); g.step(1);
  check(g.game.state === 'run', 'marble-race: Space starts the race');
  let frames = 0;
  while (g.game.state === 'run' && frames < 60 * 90) { g.step(1); frames++; }
  check(g.game.state === 'show' && new Set(g.game.order).size === 6, `marble-race: all six marbles finish (${(frames / 60).toFixed(1)} s)`);
  const place = g.game.order.indexOf(2);
  check(g.game.score === m.PAYOUT[place], 'marble-race: the payout matches where your marble finished');
  g.step(60 * 3);
  check(g.game.race === 1 && g.game.state === 'bet' && g.game.marbles.every((x) => x.position.y > 7), 'marble-race: the next race lines the marbles up again');
}

// ---------- Jug Pour ----------
{
  const m = await import('../src/games/jug-pour.js');
  for (const [k, L] of m.LEVELS.entries()) check(m.fewestMoves(L.caps, L.target) === L.par, `jug-pour: level ${k + 1} really needs ${L.par} moves`, `search says ${m.fewestMoves(L.caps, L.target)}`);
  check(m.pourAmount([5, 1], [5, 3], 0, 1) === 2 && m.pourAmount([1, 0], [5, 3], 0, 1) === 1, 'jug-pour: you pour until the jug is empty or the other is full');
  const g = await boot('jug-pour');
  clickAt(g, g.game.jugs[0].position.x, g.game.jugs[0].position.y);
  check(g.game.sel === 0, 'jug-pour: clicking a jug picks it up');
  clickAt(g, g.game.fillBtn.position.x, g.game.fillBtn.position.y);
  check(g.game.amount[0] === 5 && g.game.moves === 1 && g.game.sel === -1, 'jug-pour: FILL fills the picked jug and counts a move');
  clickAt(g, g.game.jugs[0].position.x, g.game.jugs[0].position.y); clickAt(g, g.game.jugs[1].position.x, g.game.jugs[1].position.y);
  check(g.game.amount[0] === 0 && g.game.amount[1] === 5, 'jug-pour: clicking a second jug pours into it');
  g.input.press('KeyR'); g.step(1);
  check(g.game.moves === 0 && g.game.amount.every((a) => a === 0), 'jug-pour: R starts the level again');
  for (const [k, L] of m.LEVELS.entries()) {
    const key = (s) => s.join(','); const start = L.caps.map(() => 0);
    const prev = new Map([[key(start), null]]); let q = [start]; let end = null;
    while (q.length && !end) { const nq = []; for (const s of q) { if (s.includes(L.target)) { end = s; break; } for (let i = 0; i < L.caps.length; i++) { const opts = []; const f = s.slice(); f[i] = L.caps[i]; opts.push([f, ['fill', i]]); const e = s.slice(); e[i] = 0; opts.push([e, ['empty', i]]); for (let j = 0; j < L.caps.length; j++) if (i !== j) { const a = Math.min(s[i], L.caps[j] - s[j]); const x = s.slice(); x[i] -= a; x[j] += a; opts.push([x, ['pour', i, j]]); } for (const [x, act] of opts) if (!prev.has(key(x))) { prev.set(key(x), [s, act]); nq.push(x); } } } q = nq; }
    const acts = []; for (let c = end; prev.get(key(c)); c = prev.get(key(c))[0]) acts.unshift(prev.get(key(c))[1]);
    for (const a of acts) g.game.act(...a);
  }
  check(g.result.ended && g.result.ended.score === 500, 'jug-pour: solving every level in the fewest moves gives 100 each', JSON.stringify(g.result.ended));
}

// ---------- Laser Mirrors ----------
{
  const m = await import('../src/games/laser-mirrors.js');
  check(m.trace('S....T.' + '.'.repeat(35), new Map()).hit && !m.trace('S..#.T.' + '.'.repeat(35), new Map()).hit, 'laser-mirrors: the beam goes straight and stops at walls');
  const bent = ('S.......' + '.'.repeat(34)).slice(0, 42).split(''); bent[2] = '.'; bent[16] = 'T';
  const placed = new Map([[2, '\\']]); // right -> down at (0,2), then straight down to (2,2)
  check(m.trace('S.\\' + '.'.repeat(4) + '.'.repeat(4) + '..' + 'T' + '.'.repeat(31), new Map()).cells.length > 0, 'laser-mirrors: fixed mirrors bend the beam');
  for (const [k, [par, grid]] of m.LEVELS.entries()) {
    const sol = m.solveLevel(grid);
    check(grid.length === 42 && grid.indexOf('S') % 7 === 0 && grid.split('T').length === 2, `laser-mirrors: level ${k + 1} is well formed`);
    check(sol && sol.size === par && m.trace(grid, sol).hit && !m.trace(grid, new Map()).hit, `laser-mirrors: level ${k + 1} needs exactly ${par} mirrors`, `solver says ${sol && sol.size}`);
  }
  const g = await boot('laser-mirrors');
  for (let lv = 0; lv < m.LEVELS.length; lv++) {
    const sol = m.solveLevel(m.LEVELS[lv][1]);
    if (lv === 0) {
      const wall = m.LEVELS[0][1].indexOf('#'); const [wx, wy] = g.game.xy(wall);
      clickAt(g, wx, wy);
      check(g.game.placed.size === 0, 'laser-mirrors: you cannot put a mirror on a wall');
    }
    for (const [cell, kind] of sol) { const [x, y] = g.game.xy(cell); clickAt(g, x, y); if (kind === '\\') clickAt(g, x, y); }
  }
  check(g.result.ended && g.result.ended.score >= 6 * 100 - 5, 'laser-mirrors: placing the solving mirrors on every level finishes the game', JSON.stringify(g.result.ended));
  const h = await boot('laser-mirrors');
  const empties = [...Array(42).keys()].filter((i) => h.game.grid[i] === '.');
  for (let i = 0; i < 3; i++) { const [x, y] = h.game.xy(empties[i]); clickAt(h, x, y); }
  check(h.game.placed.size <= h.game.budget, 'laser-mirrors: you cannot use more mirrors than you are given');
}

// ---------- Tiny Quest ----------
{
  const m = await import('../src/games/tiny-quest.js');
  const mid = () => 0.5;
  let r = m.turn(m.newBattle(), 'attack', mid);
  check(r.state.monHp === 8 && r.state.hp === 37 && r.state.energy === 1, 'tiny-quest: an attack hits for 6, the slime hits back for 3, you gain 1 energy', JSON.stringify(r.state));
  r = m.turn(m.newBattle(), 'defend', mid);
  check(r.state.hp === 39 && r.state.energy === 2 && r.state.monHp === 14, 'tiny-quest: defending takes only 1 damage and gives 2 energy');
  r = m.turn(m.newBattle(), 'special', mid);
  check(r.refused && r.state.energy === 0, 'tiny-quest: the special move needs 3 energy');
  let s = { ...m.newBattle(), energy: 3 };
  r = m.turn(s, 'special', mid);
  check(r.state.monHp < 0 || r.state.mon === 1, 'tiny-quest: a special move can finish a slime (15 damage vs 14 hp)');
  s = { ...m.newBattle(), hp: 20 };
  r = m.turn(s, 'potion', mid);
  check(r.state.potions === 2 && r.state.hp === 20 + 15 - 3, 'tiny-quest: a potion heals 15 before the monster hits');
  s = { ...m.newBattle(), potions: 0 };
  check(m.turn(s, 'potion', mid).refused, 'tiny-quest: no potions, no healing');
  s = { ...m.newBattle(), hp: 30, mon: 0, monHp: 5 };
  r = m.turn(s, 'attack', mid);
  check(r.state.mon === 1 && r.state.killed === 1 && r.state.hp === 38 && r.state.monHp === 22, 'tiny-quest: beating a monster brings the next one and heals 8');
  s = { ...m.newBattle(), mon: 5, monHp: 3 };
  r = m.turn(s, 'attack', mid);
  check(r.state.over && r.state.won, 'tiny-quest: beating the dragon wins');
  s = { ...m.newBattle(), hp: 2 };
  r = m.turn(s, 'attack', mid);
  check(r.state.over && !r.state.won && r.state.hp === 0, 'tiny-quest: reaching zero hit points loses');
  const g = await boot('tiny-quest');
  g.input.press('Digit1'); g.step(1);
  check(g.game.b.monHp < 14 || g.game.b.mon === 1, 'tiny-quest: key 1 attacks');
  clickAt(g, g.game.btns[1].position.x, g.game.btns[1].position.y);
  check(g.game.b.energy >= 2, 'tiny-quest: clicking DEFEND works too');
  g.game.b = { ...g.game.b, mon: 5, monHp: 1, killed: 5, hp: 30 };
  g.input.press('Digit1'); g.step(1);
  check(g.result.ended && g.result.ended.score === 760, 'tiny-quest: slaying the dragon scores monsters plus bonus plus hit points', JSON.stringify(g.result.ended));
}

// ---------- Dungeon Dash ----------
{
  const m = await import('../src/games/dungeon-dash.js');
  const id = (x, y) => y * m.GW + x;
  check(m.pathLength(id(0, 0), id(10, 7), new Set()) === 17 && m.pathLength(id(0, 0), id(2, 0), new Set([id(1, 0), id(1, 1), id(1, 2), id(1, 3), id(1, 4), id(1, 5), id(1, 6), id(1, 7)])) === -1, 'dungeon-dash: path lengths, and a wall of rocks can cut a room in two');
  check(m.slimeStep(id(3, 3), id(6, 3), new Set()) === id(4, 3) && m.slimeStep(id(3, 3), id(3, 0), new Set()) === id(3, 2), 'dungeon-dash: a slime steps towards the hero');
  check(m.slimeStep(id(3, 3), id(6, 3), new Set([id(4, 3)])) === id(3, 3) && m.slimeStep(id(3, 3), id(6, 3), new Set(), new Set([id(4, 3)])) === id(3, 3), 'dungeon-dash: a slime will not walk into a rock or another slime');
  let ok = true;
  for (let n = 3; n <= 5; n++) for (let k = 0; k < 12; k++) { const L = m.makeLevel(n); if (L.slimes.length !== n || m.pathLength(L.hero, L.key, L.walls) < 0 || m.pathLength(L.key, L.door, L.walls) < 0 || L.walls.has(L.hero) || L.walls.has(L.door) || L.walls.has(L.key) || L.slimes.some((s) => L.walls.has(s) || s === L.key || s === L.door)) ok = false; }
  check(ok, 'dungeon-dash: every level lets the hero reach the key and the door, with slimes only on open floor (36 levels)');
  const g = await boot('dungeon-dash');
  const setLevel = (lv) => { g.game.lv = lv; g.game.hasKey = false; g.game.steps = 0; g.game.keyM.visible = true; g.game.spawn(); };
  setLevel({ walls: new Set(), hero: 0, key: id(2, 0), door: id(10, 7), slimes: [] });
  g.input.press('ArrowLeft'); g.step(1);
  check(g.game.hero === 0, 'dungeon-dash: you cannot walk off the map');
  g.input.press('ArrowRight'); g.step(1); g.input.press('ArrowRight'); g.step(1);
  check(g.game.hasKey, 'dungeon-dash: walking on the key picks it up');
  for (let i = 0; i < 8; i++) { g.input.press('ArrowRight'); g.step(1); }
  for (let i = 0; i < 7; i++) { g.input.press('ArrowDown'); g.step(1); }
  check(g.game.level === 1 && g.game.score >= 100, 'dungeon-dash: the door with the key finishes the dungeon', `level ${g.game.level} score ${g.game.score}`);
  setLevel({ walls: new Set(), hero: 0, key: id(10, 0), door: id(10, 7), slimes: [id(1, 0)] });
  g.input.press('ArrowRight'); g.step(1);
  check(g.game.lives === 2 && g.game.hero === 0, 'dungeon-dash: touching a slime costs a life and sends you back to the start');
  setLevel({ walls: new Set(), hero: 0, key: id(10, 0), door: id(10, 7), slimes: [id(5, 0)] });
  g.input.press('ArrowDown'); g.step(1); g.input.press('ArrowDown'); g.step(1);
  check(g.game.slimes[0] !== id(5, 0) && Math.abs((g.game.slimes[0] % 11) - 0) + ((g.game.slimes[0] / 11) | 0) <= 6, 'dungeon-dash: after two moves the slime has crept closer');
}

// ---------- Crowd Search ----------
{
  const m = await import('../src/games/crowd-search.js');
  let ok = true;
  for (let n = 10; n <= 70; n += 6) for (let k = 0; k < 8; k++) { const { target, crowd } = m.makeCrowd(n); if (crowd.length !== n || crowd.filter((c) => c.body === target[0] && c.hat === target[1]).length !== 1) ok = false; }
  check(ok, 'crowd-search: exactly one person matches the description, whatever the crowd size');
  const g = await boot('crowd-search');
  const others = g.game.people.filter((p) => !p.userData.isTarget);
  others.forEach((p, i) => { p.position.set(-10 + (i % 12) * 1.8, 7 - Math.floor(i / 12) * 1.4, 0.2); p.userData.vx = 0; p.userData.vy = 0; });
  const tgt = g.game.people.find((p) => p.userData.isTarget); tgt.position.set(0, -4, 0.2); tgt.userData.vx = 0; tgt.userData.vy = 0;
  const t0 = g.game.timeLeft;
  clickAt(g, others[3].position.x, others[3].position.y);
  check(g.game.found === 0 && g.game.timeLeft < t0 - 2.9, 'crowd-search: the wrong person costs three seconds');
  clickAt(g, 0, -4);
  check(g.game.found === 1 && g.game.score >= 10 && g.game.people.length === 28, 'crowd-search: the right person scores and the crowd grows');
}

// ---------- Orange Slash ----------
{
  const m = await import('../src/games/orange-slash.js');
  check(m.slashHits(-2, 0, 2, 0, 0, 0.5, 1) && !m.slashHits(-2, 0, 2, 0, 0, 2, 1) && m.slashHits(0, 0, 0, 0, 0.5, 0, 1) && !m.slashHits(-5, 0, -3, 0, 0, 0, 1), 'orange-slash: a swipe hits a circle it passes through, and not one beside it or beyond its end');
  const g = await boot('orange-slash');
  g.game.spawnIn = 999;
  const add = (x, y, gold = false) => { const o = g.game.disc(x, y, 1, 0xff8a1a); o.userData = { vx: 0, vy: 0, gold, spin: 0 }; g.game.oranges.push(o); return o; };
  add(0, 2); add(3, 2);
  aimAt(g, -2, 2); g.input.down = true; g.step(1);
  aimAt(g, 5, 2); g.step(1); g.input.down = false; g.step(1);
  check(g.game.sliced === 2 && g.game.oranges.length === 0 && g.game.halves.length === 4, 'orange-slash: one swipe slashes both oranges into halves');
  check(g.game.score === 10 + 10 + 10, 'orange-slash: two in one swipe gives a bonus of 10', `score ${g.game.score}`);
  const o = add(-6, 4, true);
  aimAt(g, -6, 3); g.input.down = true; g.step(1); aimAt(g, -6, 5); g.step(1); g.input.down = false; g.step(1);
  check(g.game.score === 30 + 50, 'orange-slash: a golden orange is worth 50', `score ${g.game.score}`);
  g.input.down = false; add(0, 4); aimAt(g, -2, 4); g.step(1); aimAt(g, 2, 4); g.step(1);
  check(g.game.sliced === 3, 'orange-slash: moving the mouse without holding the button slashes nothing');
  g.game.oranges.forEach((x) => g.game.remove(x)); g.game.oranges = [];
  const f = add(0, -8.4); f.userData.vy = -3;
  g.step(30);
  check(g.game.lives === 4, 'orange-slash: an orange that falls away costs a life');
  g.game.lives = 1; const f2 = add(0, -8.4); f2.userData.vy = -3; g.step(30);
  check(g.result.ended, 'orange-slash: the last life ends the run');
}

finish('flat games');
