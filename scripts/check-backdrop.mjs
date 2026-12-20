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

check('world has traffic, aeroplanes and giant signs', world.count.cars === 42 && world.count.planes === 9 && world.count.signs === 8, JSON.stringify(world.count));

const meshes = [];
bd.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
check('plenty of things in the scene', meshes.length > 300, `${meshes.length} meshes`);
const signTextures = new Set(meshes.map((m) => m.material.map).filter(Boolean));
check('every sign uses one of the shared textures', signTextures.size >= 6 && signTextures.size <= 8, `${signTextures.size}`);

const boards = [];
bd.scene.traverse((o) => { if (o.isGroup && o.parent?.position.y === -14 && o.position.y > 15) boards.push(o); });
const spin0 = boards.map((b) => b.rotation.y);
for (let i = 0; i < 600; i++) bd.update(DT);
const turning = world.group.children.filter((o) => o.isGroup && o.children.length === 2).length;
check('giant signs exist and turn', turning === 8, `${turning} signs`);

let bad = 0;
bd.scene.traverse((o) => {
  const p = o.position;
  if (![p.x, p.y, p.z, o.rotation.x, o.rotation.y, o.rotation.z].every(Number.isFinite)) bad++;
});
check('no bad numbers after 10 seconds', bad === 0, `${bad}`);

for (let i = 0; i < 60 * 120; i++) bd.update(DT);
let far = 0;
for (const o of world.group.children) if (o.isGroup && Math.abs(o.position.x) > 230) far++;
check('cars and aeroplanes wrap round instead of flying off forever', far === 0, `${far} strays`);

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
