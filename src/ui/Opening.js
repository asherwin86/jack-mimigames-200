import * as THREE from 'three';
import { TIMES } from './PlaneDrop.js';

/**
 * What you see before the aeroplane comes (PlaneDrop.js): the camera stands at the bottom, in the middle of the road. It looks up at a
 * real blue sky with clouds, looks down again to normal, with the sky still above and at both sides, and stays there while the
 * aeroplane flies by and drops the menu. Once that has landed the camera climbs to where the background is always seen from and
 * the blue melts into the usual orange.
 *
 * The sky is a photograph: public/opening-sky.webp, half of "Kloofendal 48d Partly Cloudy (Pure Sky)" by Greg Zaal and Jarod
 * Guest from Poly Haven, which is free for everyone to use (CC0). It is a little brighter here and pale at the horizon.
 */
export const PICTURE = 'opening-sky.webp';
const HAZE = 0xcbdbec;                 // the colour the photo ends in at the horizon
const FAR_AWAY = 640;                  // how far off the sky hangs: behind everything
const CLIMB = 4.6;                     // seconds from the landing until the camera is back where it always is
const CLIMB_SKIPPED = 1.3;
const PATIENCE = 2500;                 // ms to wait for the photo before going on with a plain blue sky

const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = (k) => Math.min(1, Math.max(0, k));
const smoother = (k) => { const x = clamp01(k); return x * x * x * (x * (x * 6 - 15) + 10); };

const START = 1; const SKY = 47; const NORMAL = 7;     // degrees up

/** Where the camera is and how it looks, `t` seconds in: height, and pitch (up is positive) and yaw in degrees. No page and no 3D in here, so it can be checked by itself. */
export function lookAt(t) {
  const up = smoother((t - TIMES.lookUp) / TIMES.tilt);
  const down = smoother((t - TIMES.lookDown) / TIMES.tilt);
  return {
    height: 2.5 + 0.9 * up + 1.4 * down,
    pitch: lerp(lerp(START, SKY, up), NORMAL, down),
    yaw: 7 * (1 - smoother(t / (TIMES.lookDown + TIMES.tilt))),
  };
}

/** A plain blue sky, for when the photo cannot be loaded. */
function plainSky() {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  const blue = g.createLinearGradient(0, 0, 0, 256);
  blue.addColorStop(0, '#3c5fae'); blue.addColorStop(0.7, '#6d97dc'); blue.addColorStop(1, '#cbdbec');
  g.fillStyle = blue;
  g.fillRect(0, 0, 4, 256);
  return new THREE.CanvasTexture(c);
}

/**
 * scene, camera, world: of the background; sink(units) lowers the Christmas trees, which hang off the camera, as if they stood on the
 * ground; usualFog() is the colour of the distance when all this is over. Call update() once per frame before the world, and guide()
 * after something else has put the camera in its usual place.
 */
export function createOpening({ scene, camera, world, sink, usualFog }) {
  const usual = { near: scene.fog.near, far: scene.fog.far };
  const photo = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const plain = new THREE.MeshBasicMaterial({ color: HAZE, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const sky = new THREE.Group();
  const above = new THREE.Mesh(new THREE.SphereGeometry(FAR_AWAY, 64, 32, Math.PI, Math.PI, 0, Math.PI / 2).scale(-1, 1, 1), photo);   // the half in front of the camera
  const below = new THREE.Mesh(new THREE.SphereGeometry(FAR_AWAY, 48, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), plain);           // under the horizon, where there is no ground
  for (const m of [above, below]) { m.renderOrder = -10; m.frustumCulled = false; sky.add(m); }
  scene.add(sky);

  let ready = false;
  const use = (tex) => {
    if (ready) { tex.dispose(); return; }
    ready = true;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    photo.map = tex;
    photo.needsUpdate = true;
  };
  new THREE.TextureLoader().load(PICTURE, use, undefined, () => use(plainSky()));
  const late = setTimeout(() => { if (!ready) use(plainSky()); }, PATIENCE);

  let clock = 0;               // the show's own time
  let up = 0;                  // seconds since the menu landed
  let skipped = false;
  let over = false;
  const low = new THREE.Vector3();
  const aim = new THREE.Quaternion();
  const usualAim = new THREE.Quaternion();
  const turn = new THREE.Euler(0, 0, 0, 'YXZ');
  const haze = new THREE.Color(HAZE);

  const climbed = () => clamp01(up / (skipped ? CLIMB_SKIPPED : CLIMB));

  const update = (dt, drop) => {
    if (over) return;
    if (drop) { clock = drop.time; if (!skipped) up = Math.max(0, clock - TIMES.land); } else up += dt;
    const k = climbed();
    const blue = 1 - smoother(k * 1.15);
    photo.opacity = plain.opacity = blue;
    scene.fog.color.copy(haze).lerp(usualFog(), 1 - blue);
    scene.fog.near = lerp(usual.near, 70, blue);
    scene.fog.far = lerp(usual.far, 430, blue);
    // It starts in the dark. With the background props off there is no world to fade up, only the sky.
    const dark = ready ? 1 - smoother(clock / TIMES.light) : 1;
    world.curtain = k > 0 ? null : dark;
    photo.color.setScalar(1 - dark); plain.color.copy(haze).multiplyScalar(1 - dark);
    if (k >= 1) dispose();
  };

  /** The camera has just been put where it always is: take it back to where the show wants it. */
  const guide = () => {
    if (over) return;
    const k = climbed();
    const l = lookAt(clock);
    low.set(0, l.height, 30);
    turn.set(THREE.MathUtils.degToRad(l.pitch), THREE.MathUtils.degToRad(l.yaw), 0);
    aim.setFromEuler(turn);
    usualAim.copy(camera.quaternion);
    camera.position.lerpVectors(low, camera.position, smoother(k));
    camera.quaternion.slerpQuaternions(aim, usualAim, smoother(k * 1.08));
    sky.position.copy(camera.position);
    sink(k > 0 ? 0 : Math.max(0, 9 * Math.tan(THREE.MathUtils.degToRad(l.pitch - NORMAL))));
  };

  const dispose = () => {
    if (over) return;
    over = true;
    clearTimeout(late);
    scene.remove(sky);
    for (const m of [above, below]) m.geometry.dispose();
    photo.map?.dispose(); photo.dispose(); plain.dispose();
    ready = true;
    scene.fog.color.copy(usualFog()); scene.fog.near = usual.near; scene.fog.far = usual.far;
    world.curtain = null;
    sink(0);
  };

  return {
    update, guide, dispose,
    /** The photo is there (or will not come), so the show can begin. */
    get ready() { return ready; },
    get over() { return over; },
    /** Somebody skipped: hurry back. */
    skip() { skipped = true; up = 0; },
  };
}
