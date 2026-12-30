// Checks the start of the arcade without a browser. The aeroplane (src/ui/PlaneDrop.js) in every shape of window: nothing jumps, the
// screen hangs on its ropes, the aeroplane is out of the way in time, and the menu ends up exactly in place. And the camera
// (src/ui/Opening.js): from the bottom it looks up at the sky, then normal, and it stays still while the menu shakes.
import { dropAt, layout, TIMES as T } from '../src/ui/PlaneDrop.js';
import { lookAt } from '../src/ui/Opening.js';

let failures = 0;
const check = (label, ok, note = '') => { console.log(`${ok ? '\x1b[32mPASS\x1b[0m' : '\x1b[31mFAIL\x1b[0m'}  ${label}${note ? `  ${note}` : ''}`); if (!ok) failures++; };
const SHAPES = { 'tall phone': 0.46, tablet: 0.75, square: 1, 'old monitor': 1.33, 'normal window': 1.78, wide: 2.4, 'extra wide': 3.2 };
/** Runs `test` for every window shape and lists the ones where it is not true. */
const everywhere = (label, test) => { const bad = Object.entries(SHAPES).filter(([, a]) => !test(a, layout(a))).map(([n]) => n); check(label, !bad.length, bad.length ? `not in: ${bad.join(', ')}` : ''); };
const times = (from, to, step = 1 / 120) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

everywhere('starts with the aeroplane and the screen out of sight on the left', (a, L) => { const d = dropAt(T.enter, a); return d.plane.x + L.len * 0.46 < -a && d.board.x + a * d.board.s < -a + 0.02; });
everywhere('the whole aeroplane fits under the top of the window', (a, L) => times(T.enter, T.release).every((t) => dropAt(t, a).plane.y + 0.36 * L.len < 1));
everywhere('the hanging screen fits in the window too', (a) => times(T.enter, T.release).every((t) => { const b = dropAt(t, a).board; return b.y + b.s < 1 && b.y - b.s > -1; }));
everywhere('the screen hangs from the hook on ropes that do not stretch', (a, L) => times(T.enter, T.release).every((t) => {
  const { plane, board: b } = dropAt(t, a);
  const top = [b.x - Math.sin(b.angle) * b.s, b.y + Math.cos(b.angle) * b.s];
  return Math.abs(Math.hypot(top[0] - plane.x, top[1] - (plane.y - L.belly)) - L.rope) < 1e-6;
}));
everywhere('it lets go in the middle of the window', (a) => Math.abs(dropAt(T.release, a).plane.x) < 0.01);
everywhere('it falls before the parachute opens', (a) => dropAt(T.chute, a).board.y < dropAt(T.release, a).board.y - 0.1);
everywhere('the aeroplane is clear of the parachute when that is open', (a, L) => { const d = dropAt(T.chute + 0.2, a); return d.plane.x - L.len * 0.5 > d.board.x + Math.min(a * 0.8, 1.2) * d.board.s * 0.8; });
everywhere('nothing jumps from one frame to the next', (a) => {
  let was = dropAt(T.enter, a).board;
  return times(T.enter, T.land + 0.01).every((t) => { const b = dropAt(t, a).board; const ok = Math.abs(b.x - was.x) < 0.05 && Math.abs(b.y - was.y) < 0.03 && Math.abs(b.s - was.s) < 0.05 && Math.abs(b.angle - was.angle) < 0.03; was = b; return ok; });
});
everywhere('the screen only ever gets bigger', (a) => { let s = 0; return times(T.enter, T.end).every((t) => { const n = dropAt(t, a).board.s; const ok = n >= s - 1e-9; s = n; return ok; }); });
everywhere('it bounces up, never through the floor', (a) => times(T.land, T.end).every((t) => dropAt(t, a).board.y >= 0) && times(T.land, T.end).some((t) => dropAt(t, a).board.y > 0.02));
everywhere('it ends exactly in place, straight and full size', (a) => { const b = dropAt(T.end, a).board; return b.x === 0 && b.y === 0 && b.s === 1 && b.angle === 0; });
everywhere('the aeroplane has left before the menu lands', (a) => !dropAt(T.land, a).plane.on);
everywhere('every number is a real number', (a) => times(0, T.end + 1).every((t) => { const d = dropAt(t, a); return [d.plane.x, d.plane.y, d.plane.pitch, d.board.x, d.board.y, d.board.s, d.board.angle, d.chute].every(Number.isFinite); }));
check('the menu can be used within eight seconds', T.land < 8, `${T.land} s`);
everywhere('it shakes when it lands: from side to side and at an angle', (a) => {
  const swings = (pick) => { let n = 0; let was = 0; for (const t of times(T.land, T.end)) { const v = pick(dropAt(t, a).board); if (Math.abs(v) > 1e-4) { if (was && Math.sign(v) !== was) n++; was = Math.sign(v); } } return n; };
  return swings((b) => b.x) >= 4 && swings((b) => b.angle) >= 4;
});

// ---- the camera
const pitches = times(0, T.end).map((t) => lookAt(t).pitch);
const top = Math.max(...pitches);
check('the camera starts at the bottom, looking straight ahead', lookAt(0).height < 4 && Math.abs(lookAt(0).pitch) < 3, JSON.stringify(lookAt(0)));
check('it looks well up into the sky', top > 40 && top < 60, `${top.toFixed(0)} degrees up`);
check('and holds that for a moment', times(0, T.end).filter((t) => lookAt(t).pitch > top - 2).length / 120 > 0.6);
check('it looks up and down once, without going back and forth', (() => { const i = pitches.indexOf(top); return pitches.every((p, n) => !n || (n <= i ? p >= pitches[n - 1] - 1e-9 : p <= pitches[n - 1] + 1e-9)); })());
check('it looks at normal height again well before the menu is dropped', Math.abs(lookAt(T.release - 1).pitch - lookAt(T.end).pitch) < 0.01 && lookAt(T.end).pitch < 12);
check('there is hardly a menu in view until then', Object.values(SHAPES).every((a) => { const d = dropAt(T.enter, a); return d.board.x + a * d.board.s < -a + 0.02; }));
check('it stays perfectly still while the menu lands and shakes', times(T.release, T.end).every((t) => JSON.stringify(lookAt(t)) === JSON.stringify(lookAt(T.release))));
check('it never jerks', times(1 / 120, T.end).every((t) => { const a = lookAt(t - 1 / 120); const b = lookAt(t); return Math.abs(a.pitch - b.pitch) < 0.9 && Math.abs(a.yaw - b.yaw) < 0.2 && Math.abs(a.height - b.height) < 0.05; }));

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks of the start passed.');
process.exit(failures ? 1 : 0);
