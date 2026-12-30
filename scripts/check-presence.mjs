// Auto fade: "is somebody looking at the screen?" (src/engine/Attention.js) played through with made-up people, and how the camera
// picture is searched and put into words (src/engine/Presence.js). No camera, no browser.
import { Attention, RULES } from '../src/engine/Attention.js';
import { describeFaces, headAngles, readFaces, searchSquares, squareAround } from '../src/engine/Presence.js';

let failures = 0;
const check = (label, ok, note = '') => { console.log(`${ok ? '\x1b[32mPASS\x1b[0m' : '\x1b[31mFAIL\x1b[0m'}  ${label}${note ? `  ${note}` : ''}`); if (!ok) failures++; };

/* ---- people in front of the camera: one look every 400 ms */
let seed = 1;
const noise = (n) => { seed = (seed * 16807) % 2147483647; return ((seed / 2147483647) * 2 - 1) * n; };
const head = (yaw, pitch = 4, size = 0.3) => ({ yaw: yaw + noise(9), pitch: pitch + noise(7), size });
class Scene {
  constructor(rules) { this.t = 1000; this.a = new Attention(this.t, rules); this.log = []; }
  /** `seconds` of looks; who() gives the heads the camera sees; mouse: somebody is using it. Returns the states along the way. */
  go(seconds, who, mouse = false) {
    const states = [];
    for (let i = 0; i < Math.round(seconds / 0.4); i++) { this.t += 400; if (mouse) this.a.used(this.t - 100); this.a.saw(who(i), this.t); states.push(this.a.state(this.t)); }
    return states;
  }
}
const nobody = () => [];
/** Seconds until `state` first shows up. */
const after = (states, state) => { const i = states.indexOf(state); return i < 0 ? Infinity : (i + 1) * 0.4; };
const never = (states, state) => !states.includes(state);

{
  const s = new Scene();
  const long = s.go(300, () => [head(0)]);
  check('looking into the camera for five minutes: here all the time', never(long.slice(1), 'maybe') && never(long, 'away'));
  const glance = s.go(2, () => [head(75)]);
  check('a glance to the side is not looking away', never(glance, 'away'));
  s.go(2, () => [head(0)]);
  const turn = after(s.go(20, () => [head(75)]), 'away');
  check('turning away counts after about four seconds', turn >= 3.6 && turn <= 4.8, `${turn} s`);
  const back = after(s.go(4, () => [head(5)]), 'here');
  check('looking back is noticed within a second', back <= 1, `${back} s`);
  const gone = after(s.go(20, nobody), 'away');
  check('nobody there counts after about ten seconds', gone >= 9.6 && gone <= 10.8, `${gone} s`);
  check('one mistaken look in an empty room changes nothing', never(s.go(0.4, () => [head(0)]), 'here'));
}
{
  // The game is on another screen than the one with the camera: they never face the camera at all.
  const s = new Scene();
  s.go(8, () => [head(56)], true);
  check('it learns where the screen is from whoever uses the mouse', Math.abs(s.a.learned.yaw - 56) < 6, JSON.stringify(s.a.learned));
  const play = s.go(300, () => [head(56)]);
  check('looking at a screen beside the camera for five minutes: here all the time', never(play, 'away') && never(play, 'blind') && play.at(-1) === 'here');
  check('looking into the camera instead still counts', never(s.go(30, () => [head(0)]), 'away'));
  check('...and so does everything in between', never(s.go(30, () => [head(28)]), 'away'));
  const other = after(s.go(20, () => [head(-52)]), 'away');
  check('looking the other way does not', other <= 4.8, `${other} s`);
}
{
  const s = new Scene();
  s.go(12, (i) => [i % 7 === 3 ? head(80) : head(-20)], true);
  check('a few glances while using the mouse do not confuse it', Math.abs(s.a.learned.yaw + 20) < 8, JSON.stringify(s.a.learned));
  const t = new Scene();
  check('before it has learned anything it gives the benefit of the doubt', never(t.go(60, () => [head(26)]), 'away'));
}
{
  const s = new Scene();
  check('somebody it only sees now and then is not "nobody"', never(s.go(120, (i) => (i % 12 === 0 ? [head(0)] : [])), 'away'));
}
{
  // Outside the picture, but the mouse moves: then an empty picture says nothing.
  const s = new Scene();
  s.go(6, nobody, true);
  const quiet = s.go(120, nobody);
  check('it cannot see who uses the mouse: it says so instead of "nobody there"', never(quiet, 'away') && quiet.at(-1) === 'blind');
  s.go(8, () => [head(0)], true);
  check('...until it can', s.a.state(s.t) === 'here' && !s.a.blind);
  check('...and then an empty picture means nobody again', after(s.go(20, nobody), 'away') < 11);
}
{
  const s = new Scene();
  s.go(4, () => [head(0)]);
  s.go(1.2, () => [head(70)]);
  const lost = after(s.go(20, nobody), 'away');
  check('turned so far that the face is lost: that is looking away too', lost < 4.5, `${lost + 1.2} s`);
  const two = new Scene();
  check('two people, one of them looking: here', never(two.go(60, () => [head(80, 0, 0.4), head(3, 0, 0.2)]).slice(1), 'maybe'));
  check('two people, both turned away: away', after(two.go(20, () => [head(80, 0, 0.4), head(-75, 0, 0.2)]), 'away') < 5);
  const near = new Scene();
  near.go(8, () => [head(-60, 0, 0.1), head(12, 0, 0.4)], true);
  check('it learns from the closest person', Math.abs(near.a.learned.yaw - 12) < 6);
  const down = new Scene();
  down.go(8, () => [head(0, 5)], true);
  check('looking down at a phone is looking away', after(down.go(20, () => [head(0, 58)]), 'away') < 5);
}
{
  const s = new Scene({ gone: 25000 });
  check('only watching for movement: sitting still for 20 seconds is fine', never(s.go(20, nobody), 'away') && after(s.go(20, nobody), 'away') < 6);
}

/* ---- searching the picture: wherever a face is, some square shows it whole and big enough for the model (an eighth to a half of the square) */
for (const [w, h] of [[1280, 720], [1920, 1080], [640, 480], [640, 360], [480, 640], [160, 120]]) {
  const { near, far } = searchSquares(w, h);
  const all = [...near, ...far];
  const short = Math.min(w, h);
  let missed = 0; let tried = 0;
  for (const part of [0.07, 0.1, 0.15, 0.2, 0.3, 0.42]) {
    const tall = part * short; const wide = tall * 0.8;
    for (let i = 0; i <= 30; i++) for (let j = 0; j <= 20; j++) {
      const x = wide / 2 + ((w - wide) * i) / 30; const y = tall / 2 + ((h - tall) * j) / 20;
      tried++;
      if (!all.some((s) => x - wide / 2 >= s.x - 1 && x + wide / 2 <= s.x + s.side + 1 && y - tall / 2 >= s.y - 1 && y + tall / 2 <= s.y + s.side + 1 && tall / s.side >= 0.13 && tall / s.side <= 0.5)) missed++;
    }
  }
  const inside = all.every((s) => s.x >= -1e-6 && s.y >= -1e-6 && s.x + s.side <= w + 1e-6 && s.y + s.side <= h + 1e-6);
  check(`a ${w} x ${h} picture: every face shows up in one of the ${near.length} + ${far.length} squares`, missed === 0 && inside, `${missed} of ${tried} missed`);
}
{
  const s = squareAround({ x: 1270, y: 20, size: 90 }, 1280, 720);
  check('it follows a face into the corner without leaving the picture', s.x + s.side <= 1280 && s.y >= 0 && s.x <= 1225 && s.side >= 180, JSON.stringify(s));
}

/* ---- the model's results in numbers and words */
/** A column-major 4x4 turning the head by yaw/pitch degrees (about Y then X). */
const matrix = (yawDeg, pitchDeg = 0) => {
  const y = yawDeg * Math.PI / 180, p = pitchDeg * Math.PI / 180;
  const cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p);
  // R = Ry * Rx
  const R = [[cy, sy * sp, sy * cp], [0, cp, -sp], [-sy, cy * sp, cy * cp]];
  const m = new Float32Array(16);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m[j * 4 + i] = R[i][j];
  m[15] = 1;
  return m;
};
const face = (yaw, pitch, shapes = {}, points = []) => ({ points, matrix: { data: matrix(yaw, pitch) }, blend: { categories: Object.entries(shapes).map(([categoryName, score]) => ({ categoryName, score })) } });
const result = (...faces) => ({ faceLandmarks: faces.map((f) => f.points), facialTransformationMatrixes: faces.map((f) => f.matrix), faceBlendshapes: faces.map((f) => f.blend) });
const told = (...faces) => describeFaces(readFaces(result(...faces)), new Attention(0));

const a = headAngles(matrix(30, 10));
check('head angles read back', Math.abs(Math.abs(a.yaw) - 30) < 0.5 && Math.abs(Math.abs(a.pitch) - 10) < 0.5, JSON.stringify(a));
const [f] = readFaces(result(face(3, 5, {}, [{ x: 0.2, y: 0.3 }, { x: 0.4, y: 0.7 }, { x: 0.3, y: 0.5 }])));
check('where the face is and how big', Math.abs(f.x - 0.3) < 1e-9 && Math.abs(f.y - 0.5) < 1e-9 && Math.abs(f.size - 0.4) < 1e-9);
check('nobody there', told() === 'Nobody in view' && readFaces(undefined).length === 0, told());
check('looking at the screen', told(face(3, 5)) === 'One person, looking at the screen', told(face(3, 5)));
check('looking away', told(face(-70, 0)) === 'One person, looking away', told(face(-70, 0)));
check('eyes to the side do not matter, only the head does', told(face(0, 0, { eyeLookOutRight: 0.8, eyeLookInLeft: 0.7 })) === 'One person, looking at the screen');
check('says when smiling', /smiling/.test(told(face(0, 0, { mouthSmileLeft: 0.8, mouthSmileRight: 0.8 }))));
check('says when eyes are closed', /eyes closed/.test(told(face(0, 0, { eyeBlinkLeft: 0.9, eyeBlinkRight: 0.9 }))));
check('two people, one looking', told(face(70, 0), face(1, 0)) === '2 people, looking at the screen', told(face(70, 0), face(1, 0)));
check('two people, both turned away', told(face(70, 0), face(-65, 0)) === '2 people, looking away');
{ const s = new Scene(); s.go(6, nobody, true); check('says when it cannot see you', /cannot see you/.test(describeFaces([], s.a)), describeFaces([], s.a)); }
check('never guesses age, gender or who someone is', !/\b(age|old|young|man|woman|boy|girl|male|female|name)\b/i.test([told(face(0, 0)), told(face(70, 0)), told(face(0, 0, { mouthSmileLeft: 0.8, mouthSmileRight: 0.8 }))].join(' ')));
check('the numbers make sense', RULES.turned < RULES.gone && RULES.looks >= 2);

console.log(failures ? `\n\x1b[31m${failures} check(s) failed.\x1b[0m` : '\n\x1b[32mPresence OK.\x1b[0m');
process.exit(failures ? 1 : 0);
