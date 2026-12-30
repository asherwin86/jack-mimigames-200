import * as THREE from 'three';
import { rand, TAU, seeded } from '../engine/utils.js';

/**
 * The menu background of 200 Mimi Games: calm, orange-heavy scenes seen from
 * the sky. It cycles through three places —
 *
 *   1. a highway, looking straight down on the traffic,
 *   2. a coast with boats, a lighthouse and a beach road,
 *   3. up in the air next to an aeroplane towing a "200 Mimi Games" banner —
 *
 * and between places the picture fades right out to black and fades up into
 * the next one. In the two aerial scenes a plane with the banner crosses the
 * sky every so often; nothing else carries the name, so it stays uncluttered.
 * Orange is the most common colour on everything (cars, boats, roofs, trees).
 */

const STYLES = [
  { bg: '#ff7a1a', a: '#ffffff', b: '#fff2b0', edge: '#ffffff' },   // the orange one
  { bg: '#ffffff', a: '#e8112d', b: '#1769d1', edge: '#ff7a1a' },
  { bg: '#0d1b3d', a: '#ff9a3c', b: '#46c2ff', edge: '#ff7a1a' },
  { bg: '#ffd23f', a: '#d6001c', b: '#10407a', edge: '#ff7a1a' },
];
const BANNER_STYLE = () => (Math.random() < 0.65 ? 0 : 1 + ((Math.random() * (STYLES.length - 1)) | 0));

const NAME = [['200', 'a'], [' Mimi ', 'b'], ['Games', 'a']];

/** One 4:1 sign reading "200 Mimi Games". */
function signTexture(style) {
  const w = 1024;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const r = 36;
  g.fillStyle = style.bg;
  g.beginPath();
  if (g.roundRect) g.roundRect(0, 0, w, h, r); else g.rect(0, 0, w, h);
  g.fill();
  g.lineWidth = 14;
  g.strokeStyle = style.edge;
  g.beginPath();
  if (g.roundRect) g.roundRect(10, 10, w - 20, h - 20, r - 8); else g.rect(10, 10, w - 20, h - 20);
  g.stroke();

  g.textBaseline = 'middle';
  g.font = '800 100px system-ui, "Segoe UI", Arial, sans-serif';
  const total = NAME.reduce((n, [s]) => n + g.measureText(s).width, 0);
  const size = Math.floor(100 * (w * 0.86) / total);
  g.font = `800 ${size}px system-ui, "Segoe UI", Arial, sans-serif`;
  let x = (w - NAME.reduce((n, [s]) => n + g.measureText(s).width, 0)) / 2;
  for (const [s, k] of NAME) {
    g.fillStyle = style[k];
    g.fillText(s, x, h / 2 + 6);
    x += g.measureText(s).width;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Orange is the most common colour by far; the rest keep it from being a monotone.
const ORANGES = [0xff7a1a, 0xf26a0d, 0xff8c2e, 0xe65c00, 0xffa040, 0xd95f0e];
const OTHERS = [0xffffff, 0x1d7bd8, 0x2a9d5c, 0x222a35, 0xe63946, 0xf4d03f, 0xdfe6ee];
const pickColour = (rng = Math.random) => (rng() < 0.62
  ? ORANGES[(rng() * ORANGES.length) | 0]
  : OTHERS[(rng() * OTHERS.length) | 0]);

const smooth = (k) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };

/** Everything the scenes share: textures, materials, a few plain shapes. */
function makeKit() {
  const textures = STYLES.map((s) => signTexture(s));
  const signMats = textures.map((map) => new THREE.MeshBasicMaterial({ map, fog: false, side: THREE.DoubleSide, alphaTest: 0.5 }));   // the corners are round: nothing outside them
  const solid = new Map();
  const lambert = (color, opts = {}) => {
    const key = `${color}|${opts.emissive ?? ''}`;
    if (!solid.has(key)) solid.set(key, new THREE.MeshLambertMaterial({ color, ...opts }));
    return solid.get(key);
  };
  const geos = {
    box: new THREE.BoxGeometry(1, 1, 1),
    wheel: new THREE.CylinderGeometry(0.5, 0.5, 0.4, 10).rotateX(Math.PI / 2),
    plane: new THREE.PlaneGeometry(1, 1),
    cone: new THREE.ConeGeometry(1, 1, 7),
    pyramid: new THREE.ConeGeometry(0.75, 1, 4).rotateY(Math.PI / 4),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    ball: new THREE.SphereGeometry(1, 10, 7),
  };
  const extra = [];   // geometries and instanced meshes made on the fly, freed with the rest
  const mesh = (geo, mat, [x, y, z] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    return m;
  };
  return { textures, signMats, lambert, geos, extra, mesh, solid };
}

/** A car, bus or truck built along its local x axis (front at +x), seen from above. */
function makeCar(kit, kind, colour) {
  const { mesh, lambert, geos } = kit;
  const car = new THREE.Group();
  const dark = new THREE.Color(colour).multiplyScalar(0.72).getHex();
  let wheelsAt;
  let wheelR = 0.45;
  let half = 1;
  if (kind === 'bus') {
    car.add(mesh(geos.box, lambert(colour), [0, 1.8, 0], [10, 2.6, 2.6]));
    car.add(mesh(geos.box, lambert(0x101722), [0, 2.55, 0], [9.2, 0.7, 2.66]));
    car.add(mesh(geos.box, lambert(dark), [0, 3.15, 0], [9.6, 0.2, 2.4]));
    wheelsAt = [-3.2, 3.2]; wheelR = 0.6; half = 1.25;
  } else if (kind === 'truck') {
    car.add(mesh(geos.box, lambert(colour), [3.6, 1.5, 0], [2.4, 2.2, 2.4]));
    car.add(mesh(geos.box, lambert(0x101722), [4.2, 2.1, 0], [1.2, 0.8, 2.44]));
    car.add(mesh(geos.box, lambert([0xdfe6ee, 0xffffff, colour][(Math.random() * 3) | 0]), [-1.2, 2.0, 0], [7.4, 3.2, 2.6]));
    wheelsAt = [-3.6, -1.6, 3.6]; wheelR = 0.55; half = 1.2;
  } else {
    car.add(mesh(geos.box, lambert(colour), [0, 0.8, 0], [4.4, 0.8, 2]));
    car.add(mesh(geos.box, lambert(0x101722), [-0.2, 1.45, 0], [2.3, 0.7, 1.84]));
    car.add(mesh(geos.box, lambert(dark), [-0.2, 1.84, 0], [1.9, 0.12, 1.6]));
    wheelsAt = [-1.4, 1.4];
  }
  for (const wx of wheelsAt) {
    for (const wz of [-1, 1]) car.add(mesh(geos.wheel, lambert(0x111111), [wx, wheelR, wz * half], [wheelR * 2, wheelR * 2, 1]));
  }
  return car;
}

/**
 * An aeroplane towing a banner. `dir` is +1 (flies towards +x) or -1.
 * `flat` lays the banner flat so it reads from above; otherwise it hangs
 * upright for a side-on view. `sideSigns` also paints the name on the fuselage.
 */
function makePlane(kit, { dir = 1, flat = false, sideSigns = false, style = BANNER_STYLE(), colour = Math.random() < 0.55 ? ORANGES[(Math.random() * ORANGES.length) | 0] : 0xffffff } = {}) {
  const { mesh, lambert, geos, signMats, extra } = kit;
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.add(mesh(geos.box, lambert(colour), [0, 0, 0], [8, 1.5, 1.5]));
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.8, 4), lambert(colour));
  nose.rotation.z = -Math.PI / 2; nose.rotation.x = Math.PI / 4;
  nose.position.x = 4.9;
  extra.push(nose.geometry);
  body.add(nose);
  body.add(mesh(geos.box, lambert(0xf2f2f2), [0.5, -0.12, 0], [1.9, 0.18, 12]));
  body.add(mesh(geos.box, lambert(colour), [-3.7, 1.3, 0], [1.5, 2.2, 0.18]));
  body.add(mesh(geos.box, lambert(0xf2f2f2), [-3.7, 0.5, 0], [1.1, 0.14, 4.2]));
  const prop = mesh(geos.box, lambert(0x222222), [6, 0, 0], [0.12, 2.6, 0.24]);
  body.add(prop);
  if (sideSigns) {
    for (const s of [1, -1]) {
      const d = mesh(geos.plane, signMats[style], [-0.2, 0, s * 0.77], [5.2, 1.3, 1]);
      if (s < 0) d.rotation.y = Math.PI;
      body.add(d);
    }
  }
  body.rotation.y = dir > 0 ? 0 : Math.PI;
  root.add(body);

  const W = 25;
  const geo = new THREE.PlaneGeometry(W, W / 4, 28, 1);
  if (flat) geo.rotateX(-Math.PI / 2);
  geo.translate(-dir * W / 2, 0, 0);
  extra.push(geo);
  const banner = new THREE.Mesh(geo, signMats[style]);
  banner.position.x = -dir * 11;
  root.add(banner);
  root.add(mesh(geos.box, lambert(0x222222), [-dir * 7.5, 0, 0], [7, 0.12, 0.12]));
  const base = geo.attributes.position.array.slice();

  const ripple = (t, phase = 0) => {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const d = Math.abs(base[i * 3]);
      pos.setZ(i, base[i * 3 + 2] + Math.sin(d * 0.35 - t * 6 + phase) * 0.9 * (d / W));
      pos.setY(i, base[i * 3 + 1] + Math.sin(d * 0.25 - t * 4 + phase) * 0.35 * (d / W));
    }
    pos.needsUpdate = true;
    prop.rotation.x = t * 40;
  };
  return { root, body, ripple, dir };
}

/** One of these aeroplanes by itself, for the start of the arcade (PlaneDrop.js). It flies towards +x; see BANNER_PLANE for its size. */
export function bannerPlane() {
  const kit = makeKit();
  const plane = makePlane(kit, { sideSigns: true, style: 0, colour: ORANGES[0] });
  for (const m of kit.solid.values()) m.emissive.copy(m.color).multiplyScalar(0.5);   // you see the side that is in the shade, from close by
  return {
    ...plane,
    dispose() {
      kit.textures.forEach((x) => x.dispose());
      Object.values(kit.geos).forEach((g) => g.dispose());
      kit.extra.forEach((g) => g.dispose?.());
      kit.signMats.forEach((m) => m.dispose());
      kit.solid.forEach((m) => m.dispose());
    },
  };
}
/** Its measurements, from the middle of the aeroplane: to the nose, to the tail, down to its belly, and back to the end of the banner. */
export const BANNER_PLANE = { nose: 6.1, tail: 4.45, belly: 0.75, end: 36, bannerUp: 3.13 };

/** A plane with its banner that crosses the view every now and then. */
function makeFlyover(kit, group, { flat, y, zRange, speed = [20, 28], gap = [9, 15], scale = 1.3 }) {
  const crafts = [1, -1].map((dir) => {
    const p = makePlane(kit, { dir, flat });
    p.root.scale.setScalar(scale);
    p.root.visible = false;
    group.add(p.root);
    return p;
  });
  let active = null;
  let wait = rand(3, 6);
  let v = 0;
  let phase = 0;
  return {
    get active() { return !!active; },
    reset() { if (active) active.root.visible = false; active = null; wait = rand(3, 6); },
    /** No aeroplane for at least this many seconds. */
    hold(s) { if (!active) wait = Math.max(wait, s); },
    /** Sends a plane over right now (for tests). */
    force() { if (!active) wait = 0; },
    update(dt, t) {
      if (!active) {
        wait -= dt;
        if (wait > 0) return;
        active = crafts[(Math.random() * 2) | 0];
        v = rand(speed[0], speed[1]);
        phase = rand(0, TAU);
        active.root.position.set(-active.dir * 120, y, rand(zRange[0], zRange[1]));
        active.root.visible = true;
        return;
      }
      const r = active.root;
      r.position.x += active.dir * v * dt;
      r.position.y += Math.sin(t * 0.8 + phase) * 0.6 * dt;
      r.rotation.z = Math.sin(t * 0.6 + phase) * 0.04;
      active.ripple(t, phase);
      if (Math.abs(r.position.x) > 125) { r.visible = false; active = null; wait = rand(gap[0], gap[1]); }
    },
  };
}

/** Lays out a repeating strip of scenery: four copies of one tile that scroll past and wrap. */
function makeScroller(group, buildTile, tileLen = 120) {
  const scroll = new THREE.Group();
  group.add(scroll);
  for (let k = 0; k < 4; k++) {
    const tile = buildTile();
    tile.position.z = 60 - k * tileLen;
    scroll.add(tile);
  }
  let s = 0;
  return {
    advance(d) { s = (s + d) % tileLen; scroll.position.z = s; },
    reset() { s = 0; scroll.position.z = 0; },
  };
}

const FIELDS = [0xd9822b, 0xe39a3a, 0xc2691f, 0x8aa63c, 0x6b8f3a, 0xe6b45a, 0xcf7a24, 0xb85d1a];
const LEAVES = [0xe8741c, 0xf08a24, 0xd45f12, 0x4f8a3a, 0xf2b53a, 0x3f7a35, 0xe8741c, 0xc2511a];
const WALLS = [0xf3e4cc, 0xf0d2a8, 0xffffff, 0xe9c9a0];

/** Fills `tile` with random field patches, trees and houses between x0 and x1. */
function scatterLand(kit, tile, rng, { x0, x1, len = 120, houses = 8, trees = 44 }) {
  const { geos, lambert, extra } = kit;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  const cols = Math.max(1, Math.round((x1 - x0) / 15));
  const cw = (x1 - x0) / cols;
  const patches = new THREE.InstancedMesh(geos.box, new THREE.MeshLambertMaterial({ color: 0xffffff }), cols * 6);
  let n = 0;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < 6; r++) {
      dummy.position.set(x0 + cw * (c + 0.5), -0.15, -len + (r + 0.5) * (len / 6));
      dummy.scale.set(cw - 0.8, 0.3, len / 6 - 0.8);
      dummy.updateMatrix();
      patches.setMatrixAt(n, dummy.matrix);
      patches.setColorAt(n, color.setHex(FIELDS[(rng() * FIELDS.length) | 0]));
      n++;
    }
  }
  tile.add(patches);

  const cones = new THREE.InstancedMesh(geos.cone, new THREE.MeshLambertMaterial({ color: 0xffffff }), trees);
  const trunks = new THREE.InstancedMesh(geos.cyl, lambert(0x5a3a1c), trees);
  for (let i = 0; i < trees; i++) {
    const x = x0 + rng() * (x1 - x0);
    const z = -rng() * len;
    const s = 0.8 + rng() * 1.1;
    dummy.position.set(x, 1.3 * s, z);
    dummy.scale.set(1.6 * s, 3.2 * s, 1.6 * s);
    dummy.updateMatrix();
    cones.setMatrixAt(i, dummy.matrix);
    cones.setColorAt(i, color.setHex(LEAVES[(rng() * LEAVES.length) | 0]));
    dummy.position.set(x, 0.4 * s, z);
    dummy.scale.set(0.4 * s, 1.2 * s, 0.4 * s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
  }
  tile.add(cones, trunks);

  const walls = new THREE.InstancedMesh(geos.box, new THREE.MeshLambertMaterial({ color: 0xffffff }), houses);
  const roofs = new THREE.InstancedMesh(geos.pyramid, new THREE.MeshLambertMaterial({ color: 0xffffff }), houses);
  for (let i = 0; i < houses; i++) {
    const x = x0 + 4 + rng() * (x1 - x0 - 8);
    const z = -rng() * len;
    const w = 3.5 + rng() * 3;
    const d = 3 + rng() * 2.5;
    dummy.position.set(x, 1.1, z);
    dummy.scale.set(w, 2.2, d);
    dummy.updateMatrix();
    walls.setMatrixAt(i, dummy.matrix);
    walls.setColorAt(i, color.setHex(WALLS[(rng() * WALLS.length) | 0]));
    dummy.position.set(x, 2.2 + w * 0.2, z);
    dummy.scale.set(w * 1.5, w * 0.7, d * 1.5);
    dummy.updateMatrix();
    roofs.setMatrixAt(i, dummy.matrix);
    roofs.setColorAt(i, color.setHex(rng() < 0.7 ? ORANGES[(rng() * ORANGES.length) | 0] : 0xb23a2a));
  }
  tile.add(walls, roofs);
  extra.push(patches, cones, trunks, walls, roofs);
}

function dashTexture() {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f4f4';
  g.fillRect(0, 0, 4, 30);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ================================================================ scene 1 */

function buildHighway(kit) {
  const { mesh, lambert, geos, textures } = kit;
  const group = new THREE.Group();
  const V = 16;                        // how fast the camera "flies" along the road
  const LANE = 4.2, MEDIAN = 4, SHOULDER = 2.2;
  const EDGE = MEDIAN / 2 + LANE * 3;  // outer lane edge
  const HALF = EDGE + SHOULDER;

  // Ground under everything, then the road and its markings.
  const ground = mesh(geos.plane, lambert(0x6a6a2e), [0, -0.5, -150], [900, 900, 1]);
  ground.rotation.x = -Math.PI / 2;
  group.add(ground);
  const road = mesh(geos.plane, lambert(0x2b2c33), [0, 0.02, -150], [HALF * 2, 700, 1]);
  road.rotation.x = -Math.PI / 2;
  group.add(road);
  group.add(mesh(geos.box, lambert(0x9c9a92), [0, 0.2, -150], [MEDIAN - 0.6, 0.5, 700]));
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xf4f4f4, fog: false });
  kit.solid.set('edgeMat', edgeMat);
  for (const sx of [-1, 1]) {
    const edge = mesh(geos.plane, edgeMat, [sx * EDGE, 0.05, -150], [0.3, 700, 1]);
    edge.rotation.x = -Math.PI / 2;
    group.add(edge);
  }
  const dash = dashTexture();
  textures.push(dash);
  dash.repeat.set(1, 700 / 10);
  const dashMat = new THREE.MeshBasicMaterial({ map: dash, transparent: true, fog: false });
  kit.solid.set('dashMat', dashMat);
  for (const sx of [-1, 1]) {
    for (let k = 1; k <= 2; k++) {
      const line = mesh(geos.plane, dashMat, [sx * (MEDIAN / 2 + LANE * k), 0.06, -150], [0.26, 700, 1]);
      line.rotation.x = -Math.PI / 2;
      group.add(line);
    }
  }

  // Fields, trees and houses either side, scrolling past.
  const scroller = makeScroller(group, () => {
    const tile = new THREE.Group();
    const rng = seeded(7);
    scatterLand(kit, tile, rng, { x0: -HALF - 90, x1: -HALF - 1.5, houses: 7, trees: 36 });
    scatterLand(kit, tile, rng, { x0: HALF + 1.5, x1: HALF + 90, houses: 7, trees: 36 });
    return tile;
  });

  // Traffic: 3 lanes each way, one speed per lane so nobody ever catches up.
  const cars = [];
  const RANGE = [-250, 70];
  const LEN = RANGE[1] - RANGE[0];
  for (const side of [-1, 1]) {
    for (let lane = 0; lane < 3; lane++) {
      const speed = 14 + lane * 6 + rand(0, 3);
      const head = side > 0 ? -1 : 1;      // right side drives away from us
      const n = 6;
      for (let i = 0; i < n; i++) {
        const kind = Math.random() < 0.12 ? 'bus' : Math.random() < 0.2 ? 'truck' : 'sedan';
        const car = makeCar(kit, kind, pickColour());
        car.rotation.y = head < 0 ? Math.PI / 2 : -Math.PI / 2;
        car.position.set(side * (MEDIAN / 2 + LANE * (lane + 0.5)), 0.02, RANGE[0] + (i + Math.random() * 0.6) * (LEN / n));
        car.scale.setScalar(kind === 'sedan' ? 1.05 : 0.9);
        group.add(car);
        cars.push({ car, vz: head * speed + V });
      }
    }
  }

  const flyover = makeFlyover(kit, group, { flat: true, y: 34, zRange: [-34, 4] });

  return {
    group, count: cars.length, cars,
    enter() { scroller.reset(); flyover.reset(); },
    update(dt, t) {
      dash.offset.y += (V * dt) / 10;
      scroller.advance(V * dt);
      for (const c of cars) {
        c.car.position.z += c.vz * dt;
        if (c.car.position.z > RANGE[1]) c.car.position.z -= LEN;
        else if (c.car.position.z < RANGE[0]) c.car.position.z += LEN;
      }
      flyover.update(dt, t);
    },
    aim(camera, t) {
      camera.position.set(Math.sin(t * 0.1) * 4, 58 + Math.sin(t * 0.17) * 2, 40);
      camera.lookAt(0, 0, -18);
    },
    flyover,
  };
}

/* ================================================================ scene 2 */

function buildSeaside(kit) {
  const { mesh, lambert, geos, textures, extra } = kit;
  const group = new THREE.Group();
  const V = 7;

  const sea = mesh(geos.plane, lambert(0x1c7d99), [150, -0.4, -150], [310, 700, 1]);
  sea.rotation.x = -Math.PI / 2;
  group.add(sea);
  // Slow foam strokes drifting over the water.
  const fc = document.createElement('canvas');
  fc.width = fc.height = 256;
  const fg = fc.getContext('2d');
  fg.strokeStyle = 'rgba(255,255,255,0.5)';
  fg.lineWidth = 3;
  fg.lineCap = 'round';
  const fr = seeded(3);
  for (let i = 0; i < 26; i++) {
    const x = fr() * 256, y = fr() * 256, l = 14 + fr() * 26;
    fg.beginPath(); fg.moveTo(x, y); fg.lineTo(x + l, y + (fr() - 0.5) * 4); fg.stroke();
  }
  const foam = new THREE.CanvasTexture(fc);
  foam.wrapS = foam.wrapT = THREE.RepeatWrapping;
  foam.repeat.set(310 / 40, 700 / 40);
  foam.colorSpace = THREE.SRGBColorSpace;
  textures.push(foam);
  const foamMat = new THREE.MeshBasicMaterial({ map: foam, transparent: true, fog: false, opacity: 0.8 });
  kit.solid.set('foamMat', foamMat);
  const foamPlane = mesh(geos.plane, foamMat, [150, -0.3, -150], [310, 700, 1]);
  foamPlane.rotation.x = -Math.PI / 2;
  group.add(foamPlane);

  // Land on the left: sand, then a road, then fields.
  const land = mesh(geos.plane, lambert(0x6a6a2e), [-120, -0.5, -150], [220, 700, 1]);
  land.rotation.x = -Math.PI / 2;
  group.add(land);
  group.add(mesh(geos.box, lambert(0xe8c88a), [-11, 0, -150], [12, 0.5, 700]));
  const shoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, fog: false });
  kit.solid.set('shoreMat', shoreMat);
  const shore = mesh(geos.plane, shoreMat, [-4.6, 0.3, -150], [1.4, 700, 1]);
  shore.rotation.x = -Math.PI / 2;
  group.add(shore);
  const road = mesh(geos.plane, lambert(0x2b2c33), [-27, 0.02, -150], [7, 700, 1]);
  road.rotation.x = -Math.PI / 2;
  group.add(road);

  const scroller = makeScroller(group, () => {
    const tile = new THREE.Group();
    const rng = seeded(11);
    scatterLand(kit, tile, rng, { x0: -110, x1: -32, houses: 9, trees: 40 });
    // Road dashes.
    const dashes = new THREE.InstancedMesh(geos.box, new THREE.MeshBasicMaterial({ color: 0xf4f4f4 }), 10);
    const d = new THREE.Object3D();
    for (let i = 0; i < 10; i++) { d.position.set(-27, 0.1, -i * 12 - 3); d.scale.set(0.25, 0.05, 5); d.updateMatrix(); dashes.setMatrixAt(i, d.matrix); }
    tile.add(dashes);
    // A rocky island with a lighthouse, and a couple of small ones.
    const isle = new THREE.Group();
    isle.position.set(46, 0, -42);
    isle.add(mesh(geos.cone, lambert(0x8d7a64), [0, 2.5, 0], [11, 6, 11]));
    isle.add(mesh(geos.cyl, lambert(0xe8c88a), [0, 0.1, 0], [15, 0.8, 15]));
    isle.add(mesh(geos.cyl, lambert(0xffffff), [0, 8.5, 0], [2.4, 7, 2.4]));
    isle.add(mesh(geos.cyl, lambert(0xff7a1a), [0, 10.3, 0], [2.5, 2, 2.5]));
    isle.add(mesh(geos.cone, lambert(0xd95f0e), [0, 12.4, 0], [3, 2.4, 3]));
    tile.add(isle);
    for (const [x, z, s] of [[26, -92, 4.5], [78, -76, 6]]) {
      const small = new THREE.Group();
      small.position.set(x, 0, z);
      small.add(mesh(geos.cone, lambert(0x9a8468), [0, 1.2, 0], [s * 1.6, s * 0.9, s * 1.6]));
      small.add(mesh(geos.cyl, lambert(0xe8c88a), [0, 0.1, 0], [s * 2.4, 0.6, s * 2.4]));
      tile.add(small);
    }
    extra.push(dashes);
    return tile;
  });

  // Boats: mostly orange.
  const boats = [];
  const RANGE = [-250, 70];
  const LEN = RANGE[1] - RANGE[0];
  const makeBoat = (kind) => {
    const b = new THREE.Group();
    const hull = pickColour();
    if (kind === 'sail') {
      b.add(mesh(geos.box, lambert(hull), [0, 0.5, 0], [6, 1, 2]));
      b.add(mesh(geos.cyl, lambert(0xdddddd), [0, 4, 0], [0.18, 7, 0.18]));
      const sail = mesh(geos.plane, lambert(Math.random() < 0.6 ? 0xff8c2e : 0xffffff, { side: THREE.DoubleSide }), [-0.4, 4.2, 0], [4.4, 5.6, 1]);
      sail.rotation.y = Math.PI / 2;
      b.add(sail);
    } else if (kind === 'ferry') {
      b.add(mesh(geos.box, lambert(hull), [0, 0.8, 0], [14, 1.6, 4.4]));
      b.add(mesh(geos.box, lambert(0xffffff), [-1, 2.4, 0], [9, 1.6, 3.6]));
      b.add(mesh(geos.box, lambert(0x101722), [-1, 2.5, 0], [9.2, 0.5, 3.7]));
      b.add(mesh(geos.box, lambert(pickColour()), [3, 3.7, 0], [3, 1.2, 2.6]));
    } else {
      b.add(mesh(geos.box, lambert(hull), [0, 0.6, 0], [5.4, 1.2, 2.2]));
      b.add(mesh(geos.box, lambert(0xffffff), [-0.6, 1.6, 0], [2.4, 1, 1.8]));
    }
    const wake = mesh(geos.plane, shoreMat, [-9, 0.12, 0], [12, 1.8, 1]);
    wake.rotation.x = -Math.PI / 2;
    b.add(wake);
    return b;
  };
  for (let i = 0; i < 13; i++) {
    const kind = ['sail', 'boat', 'sail', 'ferry', 'boat'][i % 5];
    const boat = makeBoat(kind);
    const head = i % 3 === 0 ? 1 : -1;
    boat.rotation.y = head < 0 ? Math.PI / 2 : -Math.PI / 2;
    const speed = kind === 'ferry' ? 5 : kind === 'sail' ? rand(2, 4) : rand(6, 10);
    boat.position.set(rand(8, 120), 0, RANGE[0] + (i + Math.random() * 0.5) * (LEN / 13));
    boat.scale.setScalar(kind === 'ferry' ? 1.1 : 1.3);
    group.add(boat);
    boats.push({ item: boat, vz: head * speed + V });
  }
  // A few cars on the coast road.
  const cars = [];
  for (let i = 0; i < 7; i++) {
    const car = makeCar(kit, i === 3 ? 'bus' : 'sedan', pickColour());
    const head = i % 2 ? 1 : -1;
    car.rotation.y = head < 0 ? Math.PI / 2 : -Math.PI / 2;
    car.position.set(-27 - head * 1.4, 0.02, RANGE[0] + (i + Math.random() * 0.5) * (LEN / 7));
    car.scale.setScalar(0.9);
    group.add(car);
    cars.push({ item: car, vz: head * rand(10, 16) + V });
  }

  const flyover = makeFlyover(kit, group, { flat: true, y: 34, zRange: [-34, 4] });
  const move = (list, dt) => {
    for (const o of list) {
      o.item.position.z += o.vz * dt;
      if (o.item.position.z > RANGE[1]) o.item.position.z -= LEN;
      else if (o.item.position.z < RANGE[0]) o.item.position.z += LEN;
    }
  };

  return {
    group, count: boats.length + cars.length,
    enter() { scroller.reset(); flyover.reset(); },
    update(dt, t) {
      foam.offset.y += (V * dt) / 40;
      foam.offset.x += (dt * 1.5) / 40;
      scroller.advance(V * dt);
      move(boats, dt);
      move(cars, dt);
      flyover.update(dt, t);
    },
    aim(camera, t) {
      camera.position.set(22 + Math.sin(t * 0.1) * 4, 56 + Math.sin(t * 0.17) * 2, 40);
      camera.lookAt(6, 0, -18);
    },
    flyover,
  };
}

/* ================================================================ scene 3 */

function buildAir(kit) {
  const { geos } = kit;
  const group = new THREE.Group();

  // The plane stays put; the world slides past it.
  const plane = makePlane(kit, { dir: 1, flat: false, sideSigns: true, style: 0 });
  plane.root.scale.setScalar(2.1);
  plane.root.position.set(18, 0, 0);
  group.add(plane.root);

  // The low sun, far behind it.
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xffc05a, fog: false });
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xff8a2a, fog: false, transparent: true, opacity: 0.35 });
  kit.solid.set('sunMat', sunMat);
  kit.solid.set('haloMat', haloMat);
  const sun = new THREE.Mesh(geos.ball, sunMat);
  sun.scale.setScalar(30);
  sun.position.set(-70, 10, -320);
  group.add(sun);
  const halo = new THREE.Mesh(geos.ball, haloMat);
  halo.scale.setScalar(52);
  halo.position.copy(sun.position);
  group.add(halo);

  // Clouds: puffs of white warmed by the sunset.
  const N = 110;
  const cloudGeo = new THREE.SphereGeometry(1, 16, 11);
  kit.extra.push(cloudGeo);
  const puffs = new THREE.InstancedMesh(cloudGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), N);
  const info = [];
  const color = new THREE.Color();
  const tints = [0xffffff, 0xffe6cc, 0xffd0a0, 0xffb878, 0xfff4e6];
  for (let c = 0; c < N / 5; c++) {
    const cx = rand(-260, 260), cy = rand(-34, 30), cz = rand(-170, 0);
    for (let k = 0; k < 5; k++) {
      let y = cy + rand(-2.5, 2.5);
      if (Math.abs(y) < 9) y += (y >= 0 ? 1 : -1) * 10;   // keep the plane's own height clear of cloud
      info.push({ x: cx + rand(-9, 9), y, z: cz + rand(-5, 5), s: rand(4, 8), speed: 28 });
      puffs.setColorAt(info.length - 1, color.setHex(tints[(Math.random() * tints.length) | 0]));
    }
  }
  puffs.frustumCulled = false;
  group.add(puffs);
  const dummy = new THREE.Object3D();
  const place = () => {
    info.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.scale.set(p.s * 1.7, p.s * 0.75, p.s);
      dummy.updateMatrix();
      puffs.setMatrixAt(i, dummy.matrix);
    });
    puffs.instanceMatrix.needsUpdate = true;
  };
  place();
  kit.extra.push(puffs);

  return {
    group, count: 1,
    enter() { },
    update(dt, t) {
      for (const p of info) { p.x -= p.speed * dt; if (p.x < -270) p.x += 540; }
      place();
      plane.ripple(t);
      plane.root.position.y = Math.sin(t * 0.7) * 0.8;
      plane.root.rotation.z = Math.sin(t * 0.5) * 0.04;
      plane.root.rotation.x = Math.sin(t * 0.43) * 0.03;
    },
    aim(camera, t) {
      camera.position.set(-6 + Math.sin(t * 0.13) * 9, 7 + Math.sin(t * 0.21) * 2.5, 58);
      camera.lookAt(-8, 1.5, 0);
    },
  };
}

/* ================================================================ the world */

const SHOW_SECONDS = 26;   // how long each place stays on screen
const FADE_SECONDS = 1.6;  // fading to black, and again fading up

export function buildWorld(parent, camera) {
  const kit = makeKit();
  const root = new THREE.Group();
  parent.add(root);

  const scenes = [buildHighway(kit), buildSeaside(kit), buildAir(kit)];
  for (const s of scenes) { s.group.visible = false; root.add(s.group); }

  // The black veil that fades between places, glued to the camera.
  const veilMat = new THREE.MeshBasicMaterial({ color: 0x080402, transparent: true, opacity: 1, depthTest: false, depthWrite: false, fog: false });
  const veil = new THREE.Mesh(kit.geos.plane, veilMat);
  veil.scale.set(6, 6, 1);
  veil.renderOrder = 1000;
  veil.frustumCulled = false;
  root.add(veil);

  let idx = 0;
  let phase = 'in';
  let clock = 0;
  scenes[idx].group.visible = true;
  scenes[idx].enter();
  const forward = new THREE.Vector3();

  const place = (t) => {
    scenes[idx].aim(camera, t);
    world.guide?.(camera);
    camera.updateMatrixWorld();
    camera.getWorldDirection(forward);
    veil.position.copy(camera.position).addScaledVector(forward, 0.6);
    veil.quaternion.copy(camera.quaternion);
  };

  /** Where in the cycle we are: fading up into a place, showing it, or fading out of it. */
  const update = (dt, t) => {
    clock += dt;
    if (world.curtain !== null) {          // the start of the arcade fades it up in its own time
      phase = 'show'; clock = 0; veilMat.opacity = world.curtain;
    } else if (phase === 'in') {
      veilMat.opacity = 1 - smooth(clock / FADE_SECONDS);
      if (clock >= FADE_SECONDS) { phase = 'show'; clock = 0; veilMat.opacity = 0; }
    } else if (phase === 'show') {
      veilMat.opacity = Math.max(0, veilMat.opacity - dt * 1.5);
      if (clock >= SHOW_SECONDS) { phase = 'out'; clock = 0; }
    } else {
      veilMat.opacity = smooth(clock / FADE_SECONDS);
      if (clock >= FADE_SECONDS) {
        scenes[idx].group.visible = false;
        idx = (idx + 1) % scenes.length;
        scenes[idx].group.visible = true;
        scenes[idx].enter();
        phase = 'in';
        clock = 0;
        veilMat.opacity = 1;
      }
    }
    scenes[idx].update(dt, t);
    place(t);
  };

  const dispose = () => {
    kit.textures.forEach((x) => x.dispose());
    Object.values(kit.geos).forEach((g) => g.dispose());
    kit.extra.forEach((g) => g.dispose?.());
    kit.signMats.forEach((m) => m.dispose());
    kit.solid.forEach((m) => m.dispose());
    veilMat.dispose();
    parent.remove(root);
  };

  /** Jumps straight to place number `i` (for tests). */
  const goTo = (i) => {
    scenes[idx].group.visible = false;
    idx = ((i % scenes.length) + scenes.length) % scenes.length;
    scenes[idx].group.visible = true;
    scenes[idx].enter();
    phase = 'in'; clock = 0; veilMat.opacity = 1;
  };

  const world = {
    guide: null,        // (camera) => void: may move the camera after a scene has placed it (Opening.js)
    curtain: null,      // how dark it is, 0 to 1, while that decides; null: the world fades by itself
    group: root, update, dispose, goTo, scenes,
    get scene() { return idx; },
    get phase() { return phase; },
    get fade() { return veilMat.opacity; },
    count: { scenes: scenes.length, traffic: scenes[0].count, boats: scenes[1].count },
  };
  place(0);
  return world;
}
