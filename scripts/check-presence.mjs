// The camera AI's "who is there and are they facing the screen" logic, with made-up model results.
const { describeFaces, headAngles } = await import('../src/engine/Presence.js');
let failures = 0;
const check = (label, ok, note = '') => { console.log(`${ok ? '\x1b[32mPASS\x1b[0m' : '\x1b[31mFAIL\x1b[0m'}  ${label}${note ? `  ${note}` : ''}`); if (!ok) failures++; };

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
const face = (yaw, pitch, shapes = {}) => ({
  landmarks: [],
  matrix: { data: matrix(yaw, pitch) },
  blend: { categories: Object.entries(shapes).map(([categoryName, score]) => ({ categoryName, score })) },
});
const result = (...faces) => ({
  faceLandmarks: faces.map((f) => f.landmarks),
  facialTransformationMatrixes: faces.map((f) => f.matrix),
  faceBlendshapes: faces.map((f) => f.blend),
});

const a = headAngles(matrix(30, 10));
check('head angles read back', Math.abs(Math.abs(a.yaw) - 30) < 0.5 && Math.abs(Math.abs(a.pitch) - 10) < 0.5, JSON.stringify(a));

let d = describeFaces({ faceLandmarks: [] });
check('nobody there', d.text === 'Nobody in view' && !d.facing && d.people === 0);
d = describeFaces(result(face(3, 5)));
check('facing the screen', d.facing && d.text === 'One person, facing the screen', d.text);
d = describeFaces(result(face(-40, 0)));
check('head turned away', !d.facing && /head turned away/.test(d.text), d.text);
d = describeFaces(result(face(0, 0, { eyeLookOutRight: 0.8, eyeLookInLeft: 0.7 })));
check('eyes off to the side', !d.facing && /off to the side/.test(d.text), d.text);
d = describeFaces(result(face(0, 40)));
check('head tipped right back or down', !d.facing, d.text);
d = describeFaces(result(face(2, 8, { eyeLookDownLeft: 0.4, eyeLookDownRight: 0.4 })));
check('reading (eyes a bit down) still counts as facing', d.facing, d.text);
d = describeFaces(result(face(0, 0, { mouthSmileLeft: 0.8, mouthSmileRight: 0.8 })));
check('says when smiling', /smiling/.test(d.text), d.text);
d = describeFaces(result(face(0, 0, { eyeBlinkLeft: 0.9, eyeBlinkRight: 0.9 })));
check('says when eyes are closed', /eyes closed/.test(d.text), d.text);
d = describeFaces(result(face(60, 0), face(1, 0)));
check('two people, one facing: still counts as there', d.facing && d.people === 2 && /^2 people/.test(d.text), d.text);
d = describeFaces(result(face(60, 0), face(-50, 0)));
check('two people, both turned away', !d.facing && d.people === 2, d.text);
const t = JSON.stringify(describeFaces(result(face(0, 0, { mouthSmileLeft: 0.8, mouthSmileRight: 0.8 }))));
check('never guesses age, gender or who someone is', !/age|man|woman|male|female|name/i.test(t.replace(/people|smiling/g, '')), t);

console.log(failures ? `\n\x1b[31m${failures} check(s) failed.\x1b[0m` : '\n\x1b[32mPresence OK.\x1b[0m');
process.exit(failures ? 1 : 0);
