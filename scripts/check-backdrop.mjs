// Headless check for the menu backdrop (the "200 Mimi Games" world): it builds,
// runs for a while without a bad number, keeps traffic and aeroplanes flying
// in their lanes, turns the giant signs, and honours the props / black sky toggles.
const W = 1280, H = 800;
const DT = 1 / 60;

installShims();
const { buildBackdrop } = await import('../src/ui/Backdrop.js');

let failures = 0;
function check(label, ok, note = '') {
  console.log(`${ok ? '\x1b[32mPASS\x1b[0m' : '\x1b[31mFAIL\x1b[0m'}  ${label}${note ? `  ${note}` : ''}`);
  if (!ok) failures++;
}

const mockAudio = { muted: false, unlock() {}, _ensure: () => null, meow() {} };
const bd = buildBackdrop({ w: W, h: H }, mockAudio);
const { world } = bd;

check('three places: highway, coast, in the air', world.count.scenes === 3, JSON.stringify(world.count));
check('highway has traffic, coast has boats and cars', world.count.traffic === 36 && world.count.boats === 20, JSON.stringify(world.count));

const meshes = [];
bd.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
check('plenty of things in the scene', meshes.length > 300, `${meshes.length} meshes`);

// Only the banners and the aeroplane in the air carry the name: a handful of sign materials, not hundreds of signs.
const signed = meshes.filter((m) => m.material.map && m.material.map.image);
check('the name is only on planes and banners', signed.length > 0 && signed.length < 40, `${signed.length} sign meshes`);

// Fading between places: stay, fade to black, switch, fade up.
world.goTo(0);
check('starts black and fades up', world.fade === 1 && world.phase === 'in');
let sawBlack = false, sawShow = false, sawSwitch = false;
let lastScene = world.scene;
for (let i = 0; i < 60 * 40; i++) {
  bd.update(DT);
  if (world.phase === 'show' && world.fade === 0) sawShow = true;
  if (sawShow && world.fade >= 0.999) sawBlack = true;
  if (world.scene !== lastScene) { sawSwitch = true; lastScene = world.scene; }
}
check('shows the place with no veil', sawShow);
check('fades completely to black before changing place', sawBlack);
check('moves on to the next place', sawSwitch && world.scene === 1, `scene ${world.scene}`);

for (const i of [0, 1, 2]) {
  world.goTo(i);
  world.scenes[i].flyover?.force();
  for (let k = 0; k < 60 * 20; k++) bd.update(DT);
}
let planeSeen = false;
world.goTo(0);
world.scenes[0].flyover.force();
for (let k = 0; k < 60 * 3; k++) { bd.update(DT); planeSeen ||= world.scenes[0].flyover.active; }
check('an aeroplane with a banner flies over now and then', planeSeen);

let bad = 0;
bd.scene.traverse((o) => {
  const p = o.position;
  if (![p.x, p.y, p.z, o.rotation.x, o.rotation.y, o.rotation.z].every(Number.isFinite)) bad++;
});
check('no bad numbers after running every place', bad === 0, `${bad}`);

for (let i = 0; i < 60 * 90; i++) bd.update(DT);
const hw = world.scenes[0];
const strays = hw.cars.filter((c) => c.car.position.z > 71 || c.car.position.z < -251).length;
check('traffic wraps round instead of driving off forever', strays === 0, `${strays}`);

const cam0 = bd.camera.position.x;
for (let i = 0; i < 300; i++) bd.update(DT);
check('camera keeps swaying', bd.camera.position.x !== cam0);

bd.setProps(false);
check('props toggle hides the world', world.group.parent.visible === false);
bd.setProps(true);
check('props toggle shows it again', world.group.parent.visible === true);
bd.setBlack(true);
check('black sky toggle', bd.scene.background.isColor === true);
bd.setBlack(false);
check('sky comes back', bd.scene.background.isTexture === true);
bd.setMusic(false);
bd.setSeasonal(false);
check('music and holiday toggles do not throw', bd.theme() === null);

bd.dispose();
console.log(failures ? `\n\x1b[31m${failures} check(s) failed.\x1b[0m` : '\n\x1b[32mBackdrop OK.\x1b[0m');
process.exit(failures ? 1 : 0);

function installShims() {
  const grad = { addColorStop() {} };
  const base = {
    createLinearGradient: () => grad,
    measureText: (s) => ({ width: String(s).length * 10 }),
  };
  const ctx2d = new Proxy(base, {
    get: (t, k) => (k in t ? t[k] : () => {}),
    set: () => true,
  });
  const el = () => ({ width: 0, height: 0, getContext: () => ctx2d, style: {} });
  globalThis.document = {
    createElement: el, createElementNS: el,
    addEventListener() {}, removeEventListener() {},
  };
  const handlers = {};
  globalThis.window = {
    innerWidth: W, innerHeight: H,
    addEventListener: (k, fn) => { handlers[k] = fn; },
    removeEventListener: (k, fn) => { if (handlers[k] === fn) delete handlers[k]; },
  };
  globalThis.addEventListener = () => {};
  globalThis.removeEventListener = () => {};
  globalThis.self = globalThis;
}
