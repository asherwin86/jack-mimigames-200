import * as THREE from 'three';
import { rand, TAU } from '../engine/utils.js';

/**
 * The menu background of 200 Mimi Games: a whole world that says
 * "200 Mimi Games" on everything.
 *
 *   - a wall of signs behind it all, rows sliding sideways like a marquee
 *   - a skyline with a sign on every building
 *   - aeroplanes towing banners, each with the name painted on its side
 *   - a motorway of cars, buses and trucks, all with the name on them
 *   - giant signs standing between the lanes, turning slowly
 *
 * Everything is simple boxes and planes with a handful of shared textures.
 */

const STYLES = [
  { bg: '#ffffff', a: '#e8112d', b: '#1769d1', edge: '#1769d1' },
  { bg: '#ffd23f', a: '#d6001c', b: '#10407a', edge: '#10407a' },
  { bg: '#0d1b3d', a: '#ff5252', b: '#46c2ff', edge: '#46c2ff' },
  { bg: '#ff7a1a', a: '#ffffff', b: '#fff2b0', edge: '#ffffff' },
  { bg: '#17a589', a: '#ffffff', b: '#ffe66d', edge: '#0b5345' },
  { bg: '#7b2cbf', a: '#ffe66d', b: '#ffffff', edge: '#ffffff' },
];

const NAME = [['200', 'a'], [' Mimi ', 'b'], ['Games', 'a']];

/** One 4:1 sign reading "200 Mimi Games". */
function signTexture(style, renderer) {
  const w = 1024;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const r = 36;
  g.fillStyle = style.bg;
  g.beginPath();
  g.roundRect?.(0, 0, w, h, r);
  if (!g.roundRect) g.rect(0, 0, w, h);
  g.fill();
  g.lineWidth = 14;
  g.strokeStyle = style.edge;
  g.beginPath();
  g.roundRect?.(10, 10, w - 20, h - 20, r - 8);
  if (!g.roundRect) g.rect(10, 10, w - 20, h - 20);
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
  tex.anisotropy = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() ?? 4);
  return tex;
}

const CAR_COLOURS = [0xe63946, 0x1d7bd8, 0xf4a300, 0x2a9d5c, 0xffffff, 0x7b2cbf, 0xff7a1a, 0x222a35];

export function buildWorld(parent) {
  const group = new THREE.Group();
  parent.add(group);

  const textures = STYLES.map((s) => signTexture(s));
  const signMats = textures.map((map) => new THREE.MeshBasicMaterial({ map, fog: false, side: THREE.DoubleSide }));
  const solid = new Map();
  const lambert = (color) => {
    if (!solid.has(color)) solid.set(color, new THREE.MeshLambertMaterial({ color }));
    return solid.get(color);
  };

  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const WHEEL = new THREE.CylinderGeometry(0.5, 0.5, 0.4, 10).rotateX(Math.PI / 2);
  const PLANE = new THREE.PlaneGeometry(1, 1);
  const geos = [BOX, WHEEL, PLANE];

  const mesh = (geo, mat, [x, y, z], [sx, sy, sz] = [1, 1, 1]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    return m;
  };
  /** A sign on both faces of something, each reading correctly from outside. */
  const decal = (host, style, w, y, x, z) => {
    const h = w / 4;
    host.add(mesh(PLANE, signMats[style], [x, y, z + 0.02], [w, h, 1]));
    const back = mesh(PLANE, signMats[style], [x, y, -z - 0.02], [w, h, 1]);
    back.rotation.y = Math.PI;
    host.add(back);
  };

  // ------------------------------------------------------------------ wall
  const GROUND_Y = -14;
  const WALL_Z = -135;
  const CELL_W = 25.5;
  const CELL_H = 7.2;
  const COLS = 15;
  const ROWS = 15;
  const WALL_W = COLS * CELL_W;
  const wallSlots = STYLES.map(() => []);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) wallSlots[(c + r * 2) % STYLES.length].push({ r, c });
  }
  const rowSpeed = Array.from({ length: ROWS }, (_, r) => (r % 2 ? -1 : 1) * rand(2.5, 7));
  const wall = wallSlots.map((slots, i) => {
    const im = new THREE.InstancedMesh(PLANE, new THREE.MeshBasicMaterial({
      map: textures[i], fog: false, color: 0xe6e6e6,
    }), slots.length);
    im.frustumCulled = false;
    group.add(im);
    return im;
  });
  const dummy = new THREE.Object3D();
  const placeWall = (t) => {
    wallSlots.forEach((slots, i) => {
      slots.forEach(({ r, c }, k) => {
        const x = ((((c * CELL_W + rowSpeed[r] * t) % WALL_W) + WALL_W * 1.5) % WALL_W) - WALL_W / 2;
        dummy.position.set(x, GROUND_Y + 2 + r * CELL_H, WALL_Z);
        dummy.scale.set(CELL_W - 1.6, CELL_H - 1.2, 1);
        dummy.updateMatrix();
        wall[i].setMatrixAt(k, dummy.matrix);
      });
      wall[i].instanceMatrix.needsUpdate = true;
    });
  };
  placeWall(0);

  // --------------------------------------------------------------- skyline
  for (let i = 0, x = -170; x < 170; i++) {
    const w = rand(14, 22);
    const h = rand(26, 72);
    const b = mesh(BOX, lambert([0x2c3a52, 0x3a2c52, 0x2c524a, 0x52412c, 0x3b4a63][i % 5]), [x + w / 2, GROUND_Y + h / 2, -104], [w, h, 12]);
    group.add(b);
    const sw = w * 0.86;
    group.add(mesh(PLANE, signMats[i % STYLES.length], [x + w / 2, GROUND_Y + h * rand(0.45, 0.85), -97.9], [sw, sw / 4, 1]));
    x += w + rand(1, 4);
  }

  // ------------------------------------------------------------------ road
  const road = mesh(PLANE, lambert(0x2b2d36), [0, GROUND_Y, -62], [420, 170, 1]);
  road.rotation.x = -Math.PI / 2;
  group.add(road);
  const dash = document.createElement('canvas');
  dash.width = 64; dash.height = 4;
  const dg = dash.getContext('2d');
  dg.fillStyle = '#f4f4f4'; dg.fillRect(0, 0, 36, 4);
  const dashTex = new THREE.CanvasTexture(dash);
  dashTex.wrapS = THREE.RepeatWrapping;
  dashTex.repeat.set(420 / 9, 1);
  dashTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(dashTex);
  const dashMat = new THREE.MeshBasicMaterial({ map: dashTex, transparent: true, fog: false });
  const LANES = [-12, -22, -32, -42, -52, -62];
  for (let k = 0; k <= LANES.length; k++) {
    const z = -7 + -10 * k;
    const line = mesh(PLANE, dashMat, [0, GROUND_Y + 0.05, z], [420, 0.7, 1]);
    line.rotation.x = -Math.PI / 2;
    group.add(line);
  }

  // ---------------------------------------------------------------- traffic
  const cars = [];
  const makeCar = (kind) => {
    const car = new THREE.Group();
    const colour = CAR_COLOURS[(Math.random() * CAR_COLOURS.length) | 0];
    const style = (Math.random() * STYLES.length) | 0;
    let wheelsAt;
    let wheelR = 0.45;
    if (kind === 'bus') {
      car.add(mesh(BOX, lambert(colour), [0, 1.8, 0], [10, 2.7, 2.6]));
      car.add(mesh(BOX, lambert(0x10161f), [0, 2.65, 0], [9.6, 0.8, 2.64]));
      decal(car, style, 8.6, 1.35, 0, 1.31);
      wheelsAt = [-3.2, 3.2];
      wheelR = 0.6;
    } else if (kind === 'truck') {
      car.add(mesh(BOX, lambert(colour), [3.6, 1.5, 0], [2.4, 2.2, 2.4]));
      car.add(mesh(BOX, lambert(0xdfe6ee), [-1.2, 2.0, 0], [7.4, 3.2, 2.6]));
      decal(car, style, 6.8, 2.0, -1.2, 1.31);
      wheelsAt = [-3.6, -1.6, 3.6];
      wheelR = 0.55;
    } else {
      car.add(mesh(BOX, lambert(colour), [0, 0.8, 0], [4.4, 0.8, 2]));
      car.add(mesh(BOX, lambert(0x9fd3ff), [-0.2, 1.45, 0], [2.3, 0.7, 1.8]));
      decal(car, style, 2.9, 0.8, 0.2, 1.01);
      if (kind === 'taxi') decal(car, (style + 2) % STYLES.length, 1.6, 2.0, -0.2, 0.3);
      wheelsAt = [-1.4, 1.4];
    }
    for (const wx of wheelsAt) {
      for (const wz of [-1, 1]) {
        const w = mesh(WHEEL, lambert(0x111111), [wx, wheelR, wz * (kind === 'bus' ? 1.25 : kind === 'truck' ? 1.2 : 1)], [wheelR * 2, wheelR * 2, 1]);
        car.add(w);
      }
    }
    return car;
  };
  const LANE_LEN = 320;
  LANES.forEach((z, li) => {
    const dir = li % 2 ? -1 : 1;
    const speed = rand(10, 24);
    const n = 7;
    for (let i = 0; i < n; i++) {
      const kind = ['sedan', 'sedan', 'bus', 'truck', 'taxi', 'sedan'][(i + li) % 6];
      const car = makeCar(kind);
      const s = kind === 'sedan' || kind === 'taxi' ? rand(2.0, 2.5) : rand(1.5, 1.8);
      car.scale.setScalar(s);
      car.rotation.y = dir > 0 ? 0 : Math.PI;
      car.position.set(-LANE_LEN / 2 + (i + Math.random() * 0.5) * (LANE_LEN / n), GROUND_Y, z);
      group.add(car);
      cars.push({ car, dir, speed });
    }
  });

  // ----------------------------------------------------- giant spinning signs
  const giants = [];
  [[-98, -27], [-58, -47], [-22, -17], [20, -37], [58, -57], [92, -22], [125, -47], [-132, -37]].forEach(([x, z], i) => {
    const g = new THREE.Group();
    const poleH = rand(20, 26);
    g.add(mesh(BOX, lambert(0x4a4f5c), [0, poleH / 2, 0], [1.6, poleH, 1.6]));
    const board = new THREE.Group();
    board.position.y = poleH + 4.8;
    const bw = rand(30, 38);
    board.add(mesh(BOX, lambert(0x1a1f2b), [0, 0, 0], [bw + 1.6, bw / 4 + 1.6, 0.8]));
    const style = i % STYLES.length;
    board.add(mesh(PLANE, signMats[style], [0, 0, 0.45], [bw, bw / 4, 1]));
    const back = mesh(PLANE, signMats[style], [0, 0, -0.45], [bw, bw / 4, 1]);
    back.rotation.y = Math.PI;
    board.add(back);
    g.add(board);
    g.position.set(x, GROUND_Y, z);
    group.add(g);
    giants.push({ board, spin: (i % 2 ? -1 : 1) * rand(0.6, 1.1), phase: rand(0, TAU) });
  });

  // -------------------------------------------------------------- aeroplanes
  const planes = [];
  const makePlane = (i, dir) => {
    const root = new THREE.Group();
    const body = new THREE.Group();
    const colour = [0xffffff, 0xe63946, 0xffd23f, 0x1d7bd8, 0xf4f4f4][i % 5];
    body.add(mesh(BOX, lambert(colour), [0, 0, 0], [8, 1.5, 1.5]));
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.8, 4), lambert(colour));
    nose.rotation.z = -Math.PI / 2; nose.rotation.x = Math.PI / 4;
    nose.position.x = 4.9;
    geos.push(nose.geometry);
    body.add(nose);
    body.add(mesh(BOX, lambert(0x333a4a), [0.5, -0.12, 0], [1.9, 0.18, 12]));
    body.add(mesh(BOX, lambert(colour), [-3.7, 1.3, 0], [1.5, 2.2, 0.18]));
    body.add(mesh(BOX, lambert(0x333a4a), [-3.7, 0.5, 0], [1.1, 0.14, 4.2]));
    const prop = mesh(BOX, lambert(0x222222), [6, 0, 0], [0.12, 2.6, 0.24]);
    body.add(prop);
    decal(body, (i + 1) % STYLES.length, 5.2, 0, -0.2, 0.76);
    body.rotation.y = dir > 0 ? 0 : Math.PI;
    root.add(body);

    // The banner: a rope and a long sign that ripples behind the plane.
    const bannerW = 25;
    const bannerGeo = new THREE.PlaneGeometry(bannerW, bannerW / 4, 28, 1);
    bannerGeo.translate(-dir * bannerW / 2, 0, 0);
    geos.push(bannerGeo);
    const banner = new THREE.Mesh(bannerGeo, signMats[i % STYLES.length]);
    banner.position.x = -dir * 11;
    root.add(banner);
    const rope = mesh(BOX, lambert(0x222222), [-dir * 7.5, 0, 0], [7, 0.12, 0.12]);
    root.add(rope);
    const base = bannerGeo.attributes.position.array.slice();
    return { root, prop, bannerGeo, base, dir };
  };
  for (let i = 0; i < 9; i++) {
    const dir = i % 2 ? -1 : 1;
    const p = makePlane(i, dir);
    p.root.scale.setScalar(rand(1.5, 2.1));
    p.root.position.set(rand(-120, 120), rand(8, 30), rand(-80, -38));
    p.speed = rand(12, 24);
    p.phase = rand(0, TAU);
    group.add(p.root);
    planes.push(p);
  }

  // ---------------------------------------------------------------- update
  const update = (dt, t) => {
    placeWall(t);

    for (const c of cars) {
      c.car.position.x += c.dir * c.speed * dt;
      if (c.car.position.x > LANE_LEN / 2) c.car.position.x -= LANE_LEN;
      else if (c.car.position.x < -LANE_LEN / 2) c.car.position.x += LANE_LEN;
    }

    for (const g of giants) g.board.rotation.y += g.spin * dt;

    for (const p of planes) {
      const r = p.root;
      r.position.x += p.dir * p.speed * dt;
      r.position.y += Math.sin(t * 0.7 + p.phase) * 1.2 * dt;
      r.rotation.z = Math.sin(t * 0.5 + p.phase) * 0.05;
      p.prop.rotation.x += 40 * dt;
      if (Math.abs(r.position.x) > 210) {
        r.position.x = -p.dir * 205;
        r.position.y = rand(12, 42);
        r.position.z = rand(-75, -32);
      }
      // Ripple: the further from the plane, the bigger the wave.
      const pos = p.bannerGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = p.base[i * 3];
        const d = Math.abs(x);
        pos.setZ(i, Math.sin(d * 0.35 - t * 6 + p.phase) * 0.9 * (d / 25));
        pos.setY(i, p.base[i * 3 + 1] + Math.sin(d * 0.25 - t * 4) * 0.35 * (d / 25));
      }
      pos.needsUpdate = true;
    }
  };

  const dispose = () => {
    textures.forEach((t) => t.dispose());
    geos.forEach((g) => g.dispose());
    signMats.forEach((m) => m.dispose());
    solid.forEach((m) => m.dispose());
    wall.forEach((m) => { m.material.dispose(); m.dispose(); });
    dashMat.dispose();
    parent.remove(group);
  };

  return { group, update, dispose, count: { cars: cars.length, planes: planes.length, signs: giants.length } };
}
