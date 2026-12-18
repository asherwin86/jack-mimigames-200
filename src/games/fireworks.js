import { Flat, FW, FB, FT, PALETTE, COLORS } from '../engine/Flat.js';
import { rand, pick } from '../engine/utils.js';
import * as THREE from 'three';

const POOL = 420;

export default class Fireworks extends Flat {
  start() {
    this.frame({ top: '#050a1f', bottom: '#010208' });
    this.shells = [];
    this.parts = [];
    this.pool = [];
    const geo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    for (let i = 0; i < POOL; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true }));
      m.visible = false; m.frustumCulled = false; this.scene.add(m); this.pool.push(m);
    }
    this.pattern = 0;
    this.bursts = 0;
    this.hud.hint('Click to fire a shell, it bursts where you click · keys 1, 2 and 3 pick round, ring or heart · hold Space for a finale');
  }

  launch(x, y) {
    const m = this.disc(x, FB + 0.5, 0.25, PALETTE.white, { shine: 1.2 });
    m.userData = { tx: x, ty: y, colour: pick(COLORS) };
    this.shells.push(m);
    this.audio.blip(2);
  }

  explode(x, y, colour) {
    this.bursts++;
    this.audio.boom();
    const n = 70;
    for (let i = 0; i < n; i++) {
      const p = this.pool.pop(); if (!p) return;
      const a = (i / n) * Math.PI * 2;
      let vx; let vy;
      if (this.pattern === 1) { vx = Math.cos(a) * 7; vy = Math.sin(a) * 7; }
      else if (this.pattern === 2) { vx = 16 * Math.sin(a) ** 3 * 0.45; vy = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.45; }
      else { const s = rand(2, 8); const b = rand(0, Math.PI * 2); vx = Math.cos(b) * s; vy = Math.sin(b) * s; }
      p.position.set(x, y, 0.3); p.material.color.set(i % 4 === 0 ? 0xffffff : colour); p.material.opacity = 1; p.visible = true; p.scale.setScalar(1);
      p.userData = { vx, vy, age: 0, life: rand(1.1, 1.9) };
      this.parts.push(p);
    }
  }

  update(dt) {
    const m = this.mouse();
    if (this.input.hit('Digit1')) this.pattern = 0;
    if (this.input.hit('Digit2')) this.pattern = 1;
    if (this.input.hit('Digit3')) this.pattern = 2;
    if (this.clickedNow()) this.launch(m.x, m.y);
    if (this.input.key('Space')) { this.finale = (this.finale || 0) - dt; if (this.finale <= 0) { this.finale = 0.12; this.launch(rand(-FW + 1, FW - 1), rand(0, FT - 1)); } }
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.position.y += 16 * dt;
      if (s.position.y >= s.userData.ty) { this.explode(s.position.x, s.position.y, s.userData.colour); this.remove(s); this.shells.splice(i, 1); }
    }
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; const u = p.userData;
      u.age += dt; u.vy -= 6 * dt;
      p.position.x += u.vx * dt; p.position.y += u.vy * dt;
      p.material.opacity = Math.max(0, 1 - u.age / u.life);
      if (u.age >= u.life) { p.visible = false; this.parts.splice(i, 1); this.pool.push(p); }
    }
    this.fx(dt);
    this.stat('Bursts', this.bursts);
  }
}
