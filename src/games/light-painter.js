import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import * as THREE from 'three';

const POOL = 700;

export default class LightPainter extends Flat {
  start() {
    this.frame({ top: '#02030a', bottom: '#000000' });
    this.dots = [];
    this.pool = [];
    const geo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    for (let i = 0; i < POOL; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true }));
      m.visible = false; m.frustumCulled = false; this.scene.add(m); this.pool.push(m);
    }
    this.hue = 0;
    this.mirror = 1;
    this.drawn = 0;
    this.last = null;
    this.hud.hint('Hold the button and paint with light · M turns mirrors on (2 or 4 ways) · C clears · it fades away slowly');
  }

  stamp(x, y) {
    const p = this.pool.pop() || this.dots.shift();
    if (!p) return;
    p.position.set(x, y, 0.2); p.material.color.setHSL(this.hue, 1, 0.6); p.material.opacity = 1; p.visible = true; p.scale.setScalar(1);
    p.userData = { age: 0 };
    this.dots.push(p);
  }

  update(dt) {
    const m = this.mouse();
    this.hue = (this.hue + dt * 0.18) % 1;
    if (this.input.hit('KeyM')) this.mirror = this.mirror === 1 ? 2 : this.mirror === 2 ? 4 : 1;
    if (this.input.hit('KeyC')) { this.dots.forEach((d) => { d.visible = false; this.pool.push(d); }); this.dots = []; }
    if (this.input.down) {
      const l = this.last || m;
      const dist = Math.hypot(m.x - l.x, m.y - l.y);
      const n = Math.max(1, Math.ceil(dist / 0.25));
      for (let i = 1; i <= n; i++) {
        const x = l.x + ((m.x - l.x) * i) / n; const y = l.y + ((m.y - l.y) * i) / n;
        this.stamp(x, y);
        if (this.mirror >= 2) this.stamp(-x, y);
        if (this.mirror === 4) { this.stamp(x, -y); this.stamp(-x, -y); }
      }
      this.drawn += n;
      this.last = { x: m.x, y: m.y };
    } else this.last = null;
    for (let i = this.dots.length - 1; i >= 0; i--) {
      const d = this.dots[i];
      d.userData.age += dt;
      d.material.opacity = Math.max(0, 1 - d.userData.age / 12);
      if (d.material.opacity <= 0) { d.visible = false; this.dots.splice(i, 1); this.pool.push(d); }
    }
    this.fx(dt);
    this.stat('Mirrors', this.mirror);
  }
}
