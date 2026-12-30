import * as THREE from 'three';
import { Settings } from '../engine/Settings.js';
import { Disguise } from '../engine/Disguise.js';
import { startEngines, letGo, chuteOpens, bump } from './planeSounds.js';
import { ignoreNextClick } from './pressGuard.js';
import { bannerPlane, BANNER_PLANE } from './World200.js';

/**
 * How 200 Mimi Games starts: first the camera looks up at a real blue sky and down again (Opening.js). Then an aeroplane, one of those
 * that fly past in the background with their banner, flies by with the menu screen hanging underneath it, lets go in the middle,
 * and the screen comes down on a parachute, grows to full size and lands with a bump that shakes the menu and nothing else.
 *
 * The aeroplane, ropes and parachute are real 3D hung off the camera (like the Christmas trees), so they look the same
 * whatever the background behind them is doing. The screen being dropped is the menu itself: its page element is moved and
 * scaled to hang where the ropes end. When it has landed everything here is taken away and the menu is exactly as it
 * always was. Any click, tap, key or controller button skips to the end.
 *
 * It plays when the app opens on the menu (not after a game), and the "Plane drop at the start" setting turns it off.
 */

/**
 * When things happen, in seconds. It fades up in the first `light` seconds; the camera tilts up and down again (`tilt` seconds each);
 * the aeroplane enters, lets go, the parachute opens, the menu lands and is still.
 */
export const TIMES = { light: 0.9, lookUp: 0.45, tilt: 1.35, lookDown: 2.5, enter: 3.3, release: 5.3, chute: 5.8, land: 7.45, end: 8.25 };

const TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = (k) => Math.min(1, Math.max(0, k));
const smooth = (k) => { const x = clamp01(k); return x * x * (3 - 2 * x); };
/** From p0 (moving at v0) to p1 (moving at v1) in T seconds; k runs from 0 to 1. */
const hermite = (p0, v0, p1, v1, T, k) => {
  const k2 = k * k, k3 = k2 * k;
  return (2 * k3 - 3 * k2 + 1) * p0 + (k3 - 2 * k2 + k) * T * v0 + (3 * k2 - 2 * k3) * p1 + (k3 - k2) * T * v1;
};

/** Sizes for this shape of window. Everything is measured in half-heights of the window: y runs from -1 to 1, x from -aspect to aspect. */
export function layout(aspect) {
  const len = Math.min(0.84, aspect * 0.95);                      // the aeroplane, nose to tail
  const unit = len / (BANNER_PLANE.nose + BANNER_PLANE.tail);
  const s0 = Math.min(0.34, (len * 1.12) / (2 * aspect));         // how small the screen is while it hangs there
  const rope = 0.11 * len + 0.02;
  const away = aspect + BANNER_PLANE.nose * unit + 0.03;          // just out of sight on the left
  return { len, unit, s0, rope, y: 0.68, belly: BANNER_PLANE.belly * unit, away, gone: aspect + BANNER_PLANE.end * unit, speed: away / (TIMES.release - TIMES.enter) };
}

/** Where everything is `t` seconds in. No page and no 3D in here, so it can be checked by itself. */
export function dropAt(t, aspect) {
  const L = layout(aspect);
  const T = TIMES;

  // The aeroplane: steady until it lets go, then lighter, faster and climbing away.
  const since = t - T.release;
  const plane = {
    x: since < 0 ? since * L.speed : since * L.speed + 1.3 * since * since,
    y: L.y + Math.sin(t * 2.6) * 0.014 + (since > 0 ? 0.035 * smooth(since / 0.3) + 0.16 * since * since : 0),
    pitch: Math.sin(t * 2.1) * 0.02 + (since > 0 ? 0.2 * smooth(since / 0.7) : 0),
  };
  plane.on = t >= T.enter - 0.05 && plane.x < L.gone;        // until the end of its banner has gone past

  // Hanging on its ropes: the screen trails a little behind the hook and swings.
  const swing = (at) => -0.07 + Math.sin(at * 3.4) * 0.055;
  const hung = (at) => {
    const a = swing(at);
    const r = L.rope + L.s0;
    const px = (at - T.release) * L.speed;
    const py = L.y + Math.sin(at * 2.6) * 0.014 - L.belly;
    return { x: px + Math.sin(a) * r, y: py - Math.cos(a) * r, s: L.s0, angle: a };
  };
  if (t <= T.release) return { ...L, plane, board: { ...hung(t), on: plane.on }, held: true, chute: 0, landed: false };

  // Let go: it carries on forwards while it falls.
  const from = hung(T.release);
  const fall = (tau) => ({
    x: from.x + L.speed * 0.5 * (1 - Math.exp(-2.4 * tau)) / 2.4,
    y: from.y - 0.95 * tau * tau,
    s: L.s0 * (1 + 0.12 * tau),
    angle: from.angle + 0.62 * tau,
  });
  if (t <= T.chute) return { ...L, plane, board: { ...fall(since), on: true }, held: false, chute: 0, landed: false };

  // The parachute: a tug upwards, then down into place, coming closer all the while.
  const open = fall(T.chute - T.release);
  if (t < T.land) {
    const time = T.land - T.chute;
    const tau = t - T.chute;
    const k = tau / time;
    return {
      ...L, plane, held: false, landed: false, chute: clamp01(tau / 0.34),
      board: {
        x: hermite(open.x, L.speed * 0.15, 0, 0, time, k),
        y: hermite(open.y, 0.3, 0, -0.75, time, k),
        s: 1 / lerp(1 / open.s, 1, k * (0.35 + 0.65 * k)),
        angle: open.angle * Math.cos(tau * 4.6) * (1 - k) ** 1.2,
        on: true,
      },
    };
  }

  // Down: a bounce or two and a good shake, and it is still.
  const tau = t - T.land;
  const left = t >= T.end ? 0 : Math.exp(-5.5 * tau) * (1 - smooth((tau - 0.45) / (T.end - T.land - 0.45)));
  return {
    ...L, plane, held: false, landed: true, chute: 1,
    board: { x: 0.034 * left * Math.sin(tau * 52), y: 0.085 * left * Math.abs(Math.sin((tau * Math.PI) / 0.25)), s: 1, angle: 0.017 * left * Math.sin(tau * 41), on: true },
  };
}

/** Should it play when the app opens? Not for people who asked for less motion, nor inside Corruption's copy of the arcade. */
export function dropAtStart() {
  if (!Settings.get('planeDrop', true) || Disguise.on || window.__corruptCopy) return false;
  if (new URLSearchParams(location.search).get('drop') === 'off') return false;
  try { return !matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return true; }
}

/* ============================================================ the 3D things */

const ORANGE = 0xff7a1a;

/** A round canopy in orange and white stripes, 1 across from the middle to the rim, open side down. */
const GORES = 12;
function buildCanopy() {
  const geo = new THREE.SphereGeometry(1, GORES * 4, 10, 0, TAU, 0, Math.PI * 0.46).toNonIndexed();
  const p = geo.attributes.position;
  const colours = new Float32Array(p.count * 3);
  const a = new THREE.Color(ORANGE), b = new THREE.Color(0xffffff);
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    const c = Math.floor(((Math.atan2(z, x) + TAU) % TAU) / (TAU / GORES)) % 2 ? a : b;
    for (let k = 0; k < 3; k++) colours.set([c.r, c.g, c.b], (i + k) * 3);
  }
  for (let i = 0; i < p.count; i++) {      // the rim is scalloped between the ropes
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y < 0.3) p.setY(i, y + Math.abs(Math.sin((Math.atan2(z, x) * GORES) / 2)) * 0.09 * (1 - y / 0.3));
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  const n = geo.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z); }   // smooth cloth, sharp stripes
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x4a3527, side: THREE.DoubleSide }));
}

const UP = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
/** Stretches a rope from a to b. */
function stretch(rope, a, b, thick) {
  _dir.subVectors(b, a);
  const len = _dir.length() || 1e-4;
  rope.position.copy(a).addScaledVector(_dir, 0.5);
  rope.quaternion.setFromUnitVectors(UP, _dir.divideScalar(len));
  rope.scale.set(thick, len, thick);
}

/* ================================================================= the show */

const FAR = 24;   // how far in front of the camera it all happens: behind the Christmas trees, in front of the world

/**
 * Starts the show on `menuEl` (the menu's page element). Call update() once per frame, after the camera has been placed.
 * `input` is the shared controls object, for skipping with a controller; it waits in the dark until ready() says so; onDone(skipped)
 * runs once the menu is in place.
 */
export function createPlaneDrop({ scene, camera, menuEl, audio, input, ready = () => true, onDone }) {
  if (!camera.parent) scene.add(camera);
  const rig = new THREE.Group();
  camera.add(rig);
  const craft = bannerPlane();
  const canopy = buildCanopy();
  const ropeGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  const ropeMat = new THREE.MeshBasicMaterial({ color: 0xf6ead8, fog: false });
  const ropes = (n) => Array.from({ length: n }, () => { const m = new THREE.Mesh(ropeGeo, ropeMat); rig.add(m); return m; });
  const carry = ropes(2);
  const cords = ropes(8);
  rig.add(craft.root, canopy);
  const parts = [];
  rig.traverse((o) => { o.frustumCulled = false; if (o !== rig) parts.push(o); });
  let warm = 3;                // the first frames draw all of it out of sight, so nothing stutters when it first appears

  let clock = 0;
  let last = 0;                // when the previous frame was, for a clock that keeps real time on a slow computer
  let spent = 0;
  let frozen = false;          // tests hold it still at one moment
  let skipFrom = null;         // where the screen was when somebody skipped
  let skipT = 0;
  let engines = null;
  let landed = false;
  let over = false;
  const said = new Set();
  const dust = document.createElement('div');
  dust.className = 'drop-dust';
  const hint = document.createElement('div');
  hint.className = 'drop-hint';
  hint.textContent = matchMedia('(pointer: coarse)').matches ? 'Tap to skip' : 'Click or press any key to skip';
  document.body.append(hint);

  // On a web page sound has to wait for the first click, and asking early only makes the browser complain. The app may play at once.
  const mayPlay = () => !!audio && !audio.muted && Settings.get('music', true)
    && (/Electron/i.test(navigator.userAgent || '') || !!navigator.userActivation?.hasBeenActive);
  if (mayPlay()) audio.unlock();
  const sound = () => mayPlay() && audio.ctx?.state === 'running';
  /** Plays a sound once, at its moment. */
  const once = (key, at, play) => { if (clock < at || said.has(key)) return; said.add(key); if (clock < at + 0.25 && sound()) play(); };

  menuEl.classList.add('dropping');
  menuEl.style.visibility = 'hidden';
  document.body.classList.add('opening');       // nothing but the picture: the counters in the corner wait as well

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();

  /** Moves the menu's page element: x, y in half-heights from the middle of the window. */
  const placeMenu = (board) => {
    const half = menuEl.offsetHeight / 2;
    menuEl.style.visibility = board.on ? 'visible' : 'hidden';
    menuEl.style.transform = `translate(${(board.x * half).toFixed(2)}px, ${(-board.y * half).toFixed(2)}px) rotate(${(-board.angle).toFixed(5)}rad) scale(${board.s.toFixed(5)})`;
  };

  /** Moves the 3D things to match. */
  const placeRig = (d, t) => {
    const H = FAR * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));   // one half-height, in 3D units
    const at = (v, x, y, z = 0) => v.set(x * H, y * H, -FAR + z);
    const { board, plane } = d;
    // The aeroplane flies a little further off than the rest (and as much bigger), so the parachute opens in front of its banner.
    const back = (FAR + 3) / FAR;
    craft.root.visible = plane.on;
    craft.root.scale.setScalar(d.unit * H * back);
    at(craft.root.position, plane.x * back, plane.y * back, -3);
    craft.body.rotation.set(0.26 + Math.sin(t * 1.7) * 0.03, 0, plane.pitch);       // leaning over a little, so the wings show
    if (plane.on) craft.ripple(t);

    // The top corners of the screen, where every rope ends.
    const aspect = camera.aspect;
    const cos = Math.cos(board.angle), sin = Math.sin(board.angle);
    const onBoard = (v, u, w) => at(v, board.x + (u * cos - w * sin), board.y + (u * sin + w * cos));
    const thick = 0.0055 * H;
    const loose = d.held ? 0 : clamp01((t - TIMES.release) / 0.16);        // let go: the ropes snap back up to the hook
    carry.forEach((r, i) => {
      r.visible = plane.on && loose < 1;
      if (!r.visible) return;
      at(a, plane.x * back, (plane.y - d.belly * 0.9) * back, -3);
      onBoard(b, (i ? 1 : -1) * aspect * board.s * 0.96, board.s * 0.98);
      stretch(r, a, b.lerp(a, loose), thick);
    });

    const open = d.landed ? 0 : d.chute;
    canopy.visible = open > 0;
    for (const r of cords) r.visible = open > 0;
    if (!canopy.visible) return;
    const pop = open < 1 ? 1 + 2.2 * (open - 1) ** 3 + 1.2 * (open - 1) ** 2 : 1;       // springs open a little too far, then settles
    const radius = Math.min(aspect * 0.8, 1.2) * board.s;
    const up = board.s + radius * 0.95 * smooth(open * 1.6);
    onBoard(canopy.position, 0, up);
    canopy.scale.set(radius * H * Math.max(0.08, pop), radius * H * 0.78 * (1.35 - 0.35 * open), radius * H * Math.max(0.08, pop));
    canopy.rotation.set(0.42, 0.13, board.angle, 'ZXY');
    canopy.updateMatrix();
    cords.forEach((r, i) => {
      const ang = ((i + 0.5) / cords.length) * TAU;
      a.set(Math.cos(ang), 0.06, Math.sin(ang)).applyMatrix4(canopy.matrix);
      onBoard(b, (Math.cos(ang) < 0 ? -1 : 1) * aspect * board.s * 0.96, board.s * 0.98);
      stretch(r, a, b, thick * 0.8);
    });
  };

  const land = (quiet = false) => {
    if (landed) return;
    landed = true;
    menuEl.classList.remove('dropping');        // from here on it can be used
    menuEl.classList.add('dropped');            // its solid back fades away
    document.body.classList.remove('opening');
    hint.remove();
    unlisten();
    setTimeout(() => { dust.remove(); menuEl.classList.remove('dropped'); }, 1500);
    if (quiet) return;
    for (let i = 0; i < 18; i++) {
      const puff = document.createElement('i');
      const from = (i + 0.5) / 18;
      puff.style.cssText = `left:${(from * 100).toFixed(1)}%;--s:${(90 + Math.random() * 130).toFixed(0)}px;--x:${((from - 0.5) * 220 + (Math.random() - 0.5) * 60).toFixed(0)}px;--y:${(-30 - Math.random() * 70).toFixed(0)}px;animation-delay:${(Math.random() * 0.09).toFixed(2)}s`;
      dust.append(puff);
    }
    document.body.append(dust);
  };

  const finish = () => {
    if (over) return;
    land(!!skipFrom);
    cleanUp();
    onDone?.(!!skipFrom);
  };

  const cleanUp = () => {
    over = true;
    unlisten();
    engines?.stop();
    hint.remove();
    camera.remove(rig);
    craft.dispose();
    for (const o of [canopy, carry[0]]) { o.geometry.dispose(); o.material.dispose(); }
    menuEl.classList.remove('dropping');
    document.body.classList.remove('opening');
    for (const k of ['transform', 'visibility']) menuEl.style[k] = '';
  };

  /** Straight to the menu: whatever is in the air zooms into place. */
  const skip = () => {
    if (over || landed || skipFrom) return;
    const now = dropAt(clock, camera.aspect).board;
    skipFrom = now.on ? now : { x: 0, y: 0.25, s: 0.5, angle: 0, on: true };
    skipT = 0;
    warm = 0;
    engines?.stop();
    rig.visible = false;
    hint.remove();
  };
  const onPointer = () => {
    audio?.unlock?.();
    skip();
    ignoreNextClick();                                                        // the tap must not also press what lands under it
  };
  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;                            // leave reload, volume, full screen and the like alone
    if (e.key.length > 1 && !/^(Enter|Escape|Tab|Backspace|Shift|Arrow)/.test(e.key)) return;
    e.stopImmediatePropagation();                                             // this press only skips
    e.preventDefault();
    audio?.unlock?.();
    skip();
  };
  addEventListener('pointerdown', onPointer, true);
  addEventListener('keydown', onKey, true);
  const unlisten = () => { removeEventListener('pointerdown', onPointer, true); removeEventListener('keydown', onKey, true); };

  /** Seconds since the last frame. A long stall counts as a short one, so the show waits instead of jumping ahead. */
  const tick = () => {
    const now = performance.now();
    const gone = last ? (now - last) / 1000 : 0;
    last = now;
    if (gone < 1) spent += gone;
    return Math.min(warm > 0 ? 0.02 : 0.12, gone);
  };

  const update = () => {
    if (over) return;
    const dt = tick();
    if (!menuEl.isConnected) { cleanUp(); onDone?.(); return; }               // the menu was closed or rebuilt
    if (skipFrom) {
      skipT += dt;
      const k = smooth(skipT / 0.28);
      if (k >= 1) { finish(); return; }
      placeMenu({ x: lerp(skipFrom.x, 0, k), y: lerp(skipFrom.y, 0, k), s: lerp(skipFrom.s, 1, k), angle: lerp(skipFrom.angle, 0, k), on: true });
      return;
    }
    if (!frozen && (clock > 0 || ready())) clock += dt;
    if (spent > TIMES.end + 6 && !frozen && !landed) { skip(); return; }                  // far too slow here: never keep anyone waiting for the menu
    if (input && [0, 1, 2, 3, 9].some((n) => input.gpButton?.(n))) { skip(); return; }

    const aspect = camera.aspect;
    const d = dropAt(clock, aspect);
    placeRig(d, clock);
    rig.position.y = warm > 0 ? 900 : 0;
    if (warm > 0) { warm--; for (const o of parts) o.visible = true; }
    placeMenu(d.board);
    hint.classList.toggle('on', clock > 1.1 && !d.landed);

    if (!engines && clock < TIMES.release && clock > TIMES.lookDown - 0.4 && sound()) engines = startEngines(audio);   // you hear it before you see it
    if (engines) {
      const far = d.plane.x / d.away;
      engines.set(1 / (1 + (1.1 * far) ** 2), far, far < 0 ? 1.05 : lerp(1.05, 0.86, smooth(far * 2)));
      if (!d.plane.on && clock > TIMES.release) { engines.stop(); engines = null; }
    }
    once('let go', TIMES.release, () => letGo(audio));
    once('chute', TIMES.chute, () => chuteOpens(audio));
    once('bump', TIMES.land, () => bump(audio));

    if (d.landed) land();
    if (clock >= TIMES.end && !d.plane.on) finish();
  };

  return {
    update,
    skip,
    get time() { return clock; },
    get landed() { return landed; },
    /** Jumps to one moment and, with `hold`, stays there (for tests and pictures). */
    seek(t, hold = false) { clock = t; frozen = hold; },
    /** The background is going away: put the menu back as it was, without a fuss. */
    dispose() { if (!over) cleanUp(); dust.remove(); menuEl.classList.remove('dropped'); },
  };
}
