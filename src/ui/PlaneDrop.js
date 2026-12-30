import * as THREE from 'three';
import { Settings } from '../engine/Settings.js';
import { Disguise } from '../engine/Disguise.js';
import { startEngines, letGo, chuteOpens, bump } from './planeSounds.js';
import { ignoreNextClick } from './pressGuard.js';

/**
 * How 200 Mimi Games starts: an orange aeroplane flies in with the menu screen hanging underneath it, lets go in the
 * middle, and the screen comes down on a parachute, grows to full size and lands with a bump.
 *
 * The aeroplane, ropes and parachute are real 3D hung off the camera (like the Christmas trees), so they look the same
 * whatever the background behind them is doing. The screen being dropped is the menu itself: its page element is moved and
 * scaled to hang where the ropes end. When it has landed everything here is taken away and the menu is exactly as it
 * always was. Any click, tap, key or controller button skips to the end.
 *
 * It plays when the app opens on the menu (not after a game), and the "Plane drop at the start" setting turns it off.
 */

/** When things happen, in seconds. The first moments are left for the background to fade up. */
export const TIMES = { enter: 0.7, release: 2.7, chute: 3.2, land: 4.85, end: 5.6 };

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
  const len = Math.min(0.98, aspect * 1.1);                       // the aeroplane, nose to tail
  const s0 = Math.min(0.36, (len * 0.92) / (2 * aspect));         // how small the screen is while it hangs there
  const rope = 0.1 * len + 0.02;
  return { len, s0, rope, y: 0.6, belly: 0.15 * len, away: aspect + len * 0.75, speed: (aspect + len * 0.75) / (TIMES.release - TIMES.enter) };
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
  plane.on = t >= T.enter - 0.05 && plane.x < L.away + 0.1;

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

  // Down: a bounce or two and it is still.
  const tau = t - T.land;
  const left = t >= T.end ? 0 : Math.exp(-5.5 * tau) * (1 - smooth((tau - 0.45) / (T.end - T.land - 0.45)));
  return {
    ...L, plane, held: false, landed: true, chute: 1,
    board: { x: 0, y: 0.085 * left * Math.abs(Math.sin((tau * Math.PI) / 0.25)), s: 1, angle: 0.012 * left * Math.sin(tau * 21), on: true },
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
const CREAM = 0xfff1dc;
const lit = (color, glow = 0.32, more = {}) => new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: glow, ...more });

function nameTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 224;
  const g = c.getContext('2d');
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.font = '800 168px system-ui, "Segoe UI", Arial, sans-serif';
  g.fillStyle = '#ffffff';
  g.fillText('200 Mimi Games', 512, 118, 1000);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** A cargo aeroplane, nose towards +x, about 9 long (LENGTH), wing on top so there is room for the hook underneath. */
const LENGTH = 9;
function buildAeroplane() {
  const g = new THREE.Group();
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const orange = lit(ORANGE), cream = lit(CREAM, 0.3), dark = lit(0x222a3a, 0.2), glass = lit(0x2f6fa8, 0.45);

  // Body: a long round tube that narrows to the tail, orange on top and cream underneath.
  const pts = [[-4.9, 0.12], [-4.6, 0.3], [-3.4, 0.62], [-2, 0.93], [-0.8, 1.02], [2.2, 1.02], [3.1, 0.92], [3.7, 0.68], [4.02, 0.36], [4.1, 0.01]];
  const skin = new THREE.SplineCurve(pts.map(([x, r]) => new THREE.Vector2(r, x))).getPoints(54);
  const body = new THREE.LatheGeometry(skin, 56).rotateZ(-Math.PI / 2);
  const p = body.attributes.position;
  const colours = new Float32Array(p.count * 3);
  const top = new THREE.Color(ORANGE), under = new THREE.Color(CREAM), mix = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setY(i, p.getY(i) + (x < -0.8 ? (-0.8 - x) * 0.14 : 0));    // the tail sweeps up
    mix.copy(p.getY(i) < -0.42 ? under : top);
    colours.set([mix.r, mix.g, mix.b], i * 3);
  }
  body.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  body.computeVertexNormals();
  add(body, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x5a2c10, side: THREE.DoubleSide }));

  // Cockpit glass, a row of round windows and the name along both sides.
  const screen = add(new THREE.SphereGeometry(0.72, 24, 14), glass, 2.98, 0.36, 0);
  screen.scale.set(0.98, 0.78, 1.22);
  const name = new THREE.MeshBasicMaterial({ map: nameTexture(), transparent: true, fog: false });
  for (const side of [1, -1]) {
    const sign = new THREE.PlaneGeometry(4, 0.875, 1, 8);
    const q = sign.attributes.position;
    for (let i = 0; i < q.count; i++) q.setZ(i, Math.sqrt(1.045 ** 2 - (q.getY(i) + 0.06) ** 2));   // follows the curve of the body
    const m = add(sign, name, 0.25, 0.06, 0);
    if (side < 0) { m.rotation.y = Math.PI; }
    for (let i = 0; i < 6; i++) {
      const w = add(new THREE.SphereGeometry(0.13, 12, 8), glass, -1.6 + i * 0.72, 0.68, side * 0.77);
      w.scale.z = 0.5;
    }
  }

  // Wing with orange tips, two engines and their propellers.
  add(new THREE.BoxGeometry(1.9, 0.16, 7.6), cream, 0.7, 1.06, 0);
  for (const side of [1, -1]) add(new THREE.BoxGeometry(1.9, 0.18, 1.1), orange, 0.7, 1.06, side * 4.3);
  const props = [];
  const blur = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, fog: false });
  for (const side of [1, -1]) {
    add(new THREE.CapsuleGeometry(0.4, 1.5, 6, 16).rotateZ(Math.PI / 2), orange, 1.35, 0.86, side * 2.9);
    const hub = new THREE.Group();
    hub.position.set(2.62, 0.86, side * 2.9);
    add(new THREE.ConeGeometry(0.2, 0.42, 14).rotateZ(-Math.PI / 2), cream, 0.1, 0, 0, hub);
    for (let i = 0; i < 2; i++) { const b = add(new THREE.BoxGeometry(0.07, 2.3, 0.2), dark, 0, 0, 0, hub); b.rotation.x = (i * Math.PI) / 2; }
    add(new THREE.CircleGeometry(1.16, 28).rotateY(Math.PI / 2), blur, 0.02, 0, 0, hub);
    g.add(hub);
    props.push(hub);
  }

  // Tail.
  const fin = new THREE.Shape([[0, 0], [1.6, 0], [0.55, 1.85], [-0.25, 1.85]].map(([x, y]) => new THREE.Vector2(x, y)));
  add(new THREE.ExtrudeGeometry(fin, { depth: 0.16, bevelEnabled: false }), orange, -4.75, 0.62, -0.08);
  add(new THREE.BoxGeometry(1.05, 0.12, 4.4), cream, -4.15, 0.78, 0);

  // The hook the screen hangs from.
  add(new THREE.BoxGeometry(0.9, 0.22, 0.5), dark, 0, -1.08, 0);
  return { group: g, props };
}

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
 * `input` is the shared controls object, for skipping with a controller; onDone runs once the menu is in place.
 */
export function createPlaneDrop({ scene, camera, menuEl, audio, input, onDone }) {
  if (!camera.parent) scene.add(camera);
  const rig = new THREE.Group();
  camera.add(rig);
  const craft = buildAeroplane();
  const canopy = buildCanopy();
  const ropeGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  const ropeMat = new THREE.MeshBasicMaterial({ color: 0xf6ead8, fog: false });
  const ropes = (n) => Array.from({ length: n }, () => { const m = new THREE.Mesh(ropeGeo, ropeMat); rig.add(m); return m; });
  const carry = ropes(2);
  const cords = ropes(8);
  rig.add(craft.group, canopy);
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
  let shake = 0;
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
    const size = (d.len * H) / LENGTH;
    craft.group.visible = plane.on;
    craft.group.scale.setScalar(size);
    at(craft.group.position, plane.x, plane.y);
    craft.group.rotation.set(0.24 + Math.sin(t * 1.7) * 0.03, -0.2 + plane.x * 0.1, plane.pitch, 'YXZ');   // turned a little, so the wings show
    for (const hub of craft.props) hub.rotation.x = t * 38;

    // The top corners of the screen, where every rope ends.
    const aspect = camera.aspect;
    const cos = Math.cos(board.angle), sin = Math.sin(board.angle);
    const onBoard = (v, u, w) => at(v, board.x + (u * cos - w * sin), board.y + (u * sin + w * cos));
    const thick = 0.0055 * H;
    const loose = d.held ? 0 : clamp01((t - TIMES.release) / 0.16);        // let go: the ropes snap back up to the hook
    carry.forEach((r, i) => {
      r.visible = plane.on && loose < 1;
      if (!r.visible) return;
      at(a, plane.x, plane.y - d.belly * 0.92);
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
    hint.remove();
    unlisten();
    setTimeout(() => { dust.remove(); menuEl.classList.remove('dropped'); }, 1500);
    if (quiet) return;
    shake = 0.5;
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
    onDone?.();
  };

  const cleanUp = () => {
    over = true;
    unlisten();
    engines?.stop();
    hint.remove();
    camera.remove(rig);
    rig.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } });
    menuEl.classList.remove('dropping');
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
    if (!frozen) clock += dt;
    if (spent > 10 && !frozen && !landed) { skip(); return; }                  // far too slow here: never keep anyone waiting for the menu
    if (input && [0, 1, 2, 3, 9].some((n) => input.gpButton?.(n))) { skip(); return; }

    const aspect = camera.aspect;
    const d = dropAt(clock, aspect);
    placeRig(d, clock);
    rig.position.y = warm > 0 ? 900 : 0;
    if (warm > 0) { warm--; for (const o of parts) o.visible = true; }
    placeMenu(d.board);
    hint.classList.toggle('on', clock > 1.1 && !d.landed);

    if (!engines && clock < TIMES.release && clock > TIMES.enter - 0.4 && sound()) engines = startEngines(audio);
    if (engines) {
      const far = d.plane.x / d.away;
      engines.set(clamp01(1.05 - Math.abs(far)), far, far < 0 ? 1.05 : lerp(1.05, 0.86, smooth(far * 2)));
      if (!d.plane.on && clock > TIMES.release) { engines.stop(); engines = null; }
    }
    once('let go', TIMES.release, () => letGo(audio));
    once('chute', TIMES.chute, () => chuteOpens(audio));
    once('bump', TIMES.land, () => bump(audio));

    if (d.landed) land();
    if (shake > 0) {                                                          // the bump jolts the world behind it too
      shake = Math.max(0, shake - dt);
      camera.position.y += Math.sin(clock * 55) * shake * shake * 2.4;
    }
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
