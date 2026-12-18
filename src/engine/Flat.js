import * as THREE from 'three';
import { Game } from './Game.js';
import {
  box, ball, lights, sky, glow, mat, Burst, clamp, labelPlane, setLabel, disposeObject, PALETTE, COLORS,
} from './utils.js';

/**
 * A small kit for the flat, one-screen games: everything happens on one plane (x across, y up), seen face-on, so a game is
 * mostly its own rules. The playfield is always the same size whatever the window is:
 *
 *      x from -FW to FW,   y from FB (bottom) to FT (top)
 *
 * What a game gets from here:
 *   this.frame()                     background, lights, the framed board, a particle burst and a camera pointing at it
 *   this.mouse()                     the pointer on the board, as { x, y } (also the controller's cursor)
 *   this.rect(x, y, w, h, color)     a glowing slab                 this.disc(x, y, r, color)   a glowing ball
 *   this.text('A', x, y, size)       a label                        this.setText(label, 'B')
 *   this.pop(x, y, color, n)         a burst of cubes              this.fx(dt)                  call once per frame
 *   this.axisX() / this.axisY()      arrows + WASD + the stick     this.stat(name, value, warn)  a HUD number
 */
export const FW = 11;
export const FT = 9;
export const FB = -8;
export { PALETTE, COLORS, clamp };

const _v = new THREE.Vector3();

export class Flat extends Game {
  frame({ top = '#131f45', bottom = '#05070e', panel = 0x161d38, rails = 0x2b3a6b } = {}) {
    sky(this.scene, top, bottom, 25, 90);
    lights(this.scene, { sky: 0xa8c0ff, groundCol: 0x131a30 });
    const backing = box(FW * 2 + 1, FT - FB + 2, 0.5, mat(panel), { cast: false });
    backing.position.set(0, (FT + FB) / 2, -1.4);
    this.add(backing);
    for (const x of [-FW - 0.4, FW + 0.4]) {
      const rail = box(0.6, FT - FB + 2, 1.4, glow(rails, { emissiveIntensity: 0.3 }), { cast: false });
      rail.position.set(x, (FT + FB) / 2, -0.4);
      this.add(rail);
    }
    for (const y of [FT + 0.6, FB - 0.6]) {
      const bar = box(FW * 2 + 1.6, 0.6, 1.4, glow(rails, { emissiveIntensity: 0.3 }), { cast: false });
      bar.position.set(0, y, -0.4);
      this.add(bar);
    }
    this.burst = new Burst(this.scene, 90, 0.2);
    this.showCursor = true;
    this.camera.position.set(0, 0.5, 25);
    this.camera.lookAt(0, 0.5, 0);
    this.score = 0;
    this._mouse = { x: 0, y: 0 };
  }

  /** The pointer on the board (clamped inside it). */
  mouse() {
    const p = this.planePoint(0, _v);
    if (p) { this._mouse.x = clamp(p.x, -FW, FW); this._mouse.y = clamp(p.y, FB, FT); }
    return this._mouse;
  }

  rect(x, y, w, h, color = PALETTE.cyan, { z = 0, d = 0.8, shine = 0.6 } = {}) {
    const m = box(w, h, d, glow(color, { emissiveIntensity: shine }), { cast: false });
    m.position.set(x, y, z);
    this.add(m);
    return m;
  }

  disc(x, y, r, color = PALETTE.amber, { z = 0, shine = 0.7 } = {}) {
    const m = ball(r, glow(color, { emissiveIntensity: shine }), { cast: false, seg: 18 });
    m.position.set(x, y, z);
    this.add(m);
    return m;
  }

  /** A label in the world. `size` is its height; the plane is as wide as `width`. */
  text(str, x, y, size = 1.2, { width = size * 3, color = '#ffffff', z = 0.9 } = {}) {
    const aspect = width / size;
    const px = Math.max(32, Math.min(128, Math.floor(3000 / aspect)));    // keep the picture under about 3000 pixels wide
    const m = labelPlane(String(str), width, size, { fg: color, aspect, scale: 0.7, size: px });
    m.userData.px = px;
    m.position.set(x, y, z);
    this.add(m);
    return m;
  }

  setText(label, str, color = '#ffffff') { setLabel(label, String(str), { fg: color, scale: 0.7, size: label.userData.px || 128 }); }

  /** Takes a thing off the board and frees what it used (use this for anything that comes and goes during play). */
  remove(obj) { if (!obj) return; this.scene.remove(obj); disposeObject(obj); }

  pop(x, y, color = PALETTE.white, n = 10, speed = 6) { this.burst.burst(_v.set(x, y, 0.5), color, n, speed); }

  fx(dt) { this.burst.update(dt); }

  stat(name, value, warn = false) { this.hud.stat(name, value, warn); }

  /** Arrows / WASD / left stick, -1..1. */
  axisX() { return this.input.axisX(); }
  axisY() { return this.input.axisY(); }
}

/** Does the point (px, py) sit inside the rectangle centred on (x, y) with size w x h? */
export const inRect = (px, py, x, y, w, h) => Math.abs(px - x) <= w / 2 && Math.abs(py - y) <= h / 2;
/** Circle overlap. */
export const hitDisc = (ax, ay, ar, bx, by, br) => (ax - bx) ** 2 + (ay - by) ** 2 <= (ar + br) ** 2;
/** Which of `n` equal columns across the board an x falls in. */
export const columnOf = (x, n) => clamp(Math.floor(((x + FW) / (FW * 2)) * n), 0, n - 1);
/** The centre x of column `i` of `n`. */
export const columnX = (i, n) => -FW + ((i + 0.5) * (FW * 2)) / n;
