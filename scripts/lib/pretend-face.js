// A made-up person for testing the camera: a painted face on a head shape with a nose, lit from the upper left, turned by `yaw` degrees. window.pretendHead(yaw) gives a canvas (200 x 250, see-through around the head).
(() => {
  const N = 512;                                       // the painted skin: u from -1 (left ear) to 1 (right ear), v from -1 (top) to 1 (chin)
  let tex = null; const cache = {};
  const paint = () => {
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true });
    const P = (u, v) => [N / 2 + (u * N) / 2, N / 2 + (v * N) / 2]; const el = (u, v, a, b, col, rot = 0) => { const [x, y] = P(u, v); g.fillStyle = col; g.beginPath(); g.ellipse(x, y, (a * N) / 2, (b * N) / 2, rot, 0, 7); g.fill(); };
    const soft = (u, v, a, b, col) => { const [x, y] = P(u, v); g.save(); g.translate(x, y); g.scale((a * N) / 2, (b * N) / 2); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, col); r.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
    g.fillStyle = '#d9a583'; g.fillRect(0, 0, N, N);
    soft(-0.42, 0.28, 0.3, 0.24, 'rgba(214,120,100,.4)'); soft(0.42, 0.28, 0.3, 0.24, 'rgba(214,120,100,.4)');
    soft(0, -0.38, 0.6, 0.3, 'rgba(255,225,200,.35)'); soft(0, 0.9, 0.8, 0.3, 'rgba(110,60,45,.55)');
    for (const s of [-1, 1]) {
      soft(s * 0.34, -0.07, 0.25, 0.16, 'rgba(120,70,55,.6)');
      el(s * 0.34, -0.055, 0.145, 0.062, '#f6f3ef'); el(s * 0.34, -0.055, 0.064, 0.062, '#4b3322'); el(s * 0.34, -0.055, 0.032, 0.032, '#0b0807'); el(s * 0.325, -0.075, 0.013, 0.013, '#fff');
      g.strokeStyle = '#3a221a'; g.lineWidth = N * 0.012; g.lineCap = 'round'; g.beginPath(); { const [x, y] = P(s * 0.34, -0.05); g.ellipse(x, y, N * 0.076, N * 0.038, 0, Math.PI * 1.02, Math.PI * 1.98); g.stroke(); }
      g.lineWidth = N * 0.03; g.strokeStyle = '#3b2519'; g.beginPath(); { const a = P(s * 0.17, -0.225), m = P(s * 0.34, -0.3), b = P(s * 0.52, -0.22); g.moveTo(...a); g.quadraticCurveTo(...m, ...b); g.stroke(); }
      soft(s * 0.1, 0.235, 0.075, 0.05, 'rgba(70,30,22,.95)'); soft(s * 0.13, 0.12, 0.07, 0.2, 'rgba(140,85,66,.45)');
    }
    soft(0, 0.08, 0.07, 0.24, 'rgba(255,228,205,.75)'); soft(0, 0.31, 0.2, 0.06, 'rgba(120,65,50,.6)');
    el(0, 0.47, 0.235, 0.075, '#b4524d'); el(0, 0.5, 0.2, 0.05, '#c9706a'); g.strokeStyle = '#5d2320'; g.lineWidth = N * 0.012; g.beginPath(); { const a = P(-0.24, 0.462), m = P(0, 0.5), b = P(0.24, 0.462); g.moveTo(...a); g.quadraticCurveTo(...m, ...b); g.stroke(); }
    soft(0, 0.62, 0.2, 0.06, 'rgba(120,65,50,.5)');
    g.fillStyle = '#2d1c14'; g.beginPath(); g.moveTo(0, 0); g.lineTo(N, 0); g.lineTo(N, N * 0.55); g.quadraticCurveTo(N * 0.9, N * 0.3, N * 0.74, N * 0.21); g.quadraticCurveTo(N * 0.5, N * 0.15, N * 0.26, N * 0.21); g.quadraticCurveTo(N * 0.1, N * 0.3, 0, N * 0.55); g.closePath(); g.fill();
    return g.getImageData(0, 0, N, N).data;
  };
  /** How far the head reaches from its middle in a direction (radius 1 = half the head's height). */
  const reach = (x, y, z) => { const v = y; const front = z > 0 ? 1 : 0; const jaw = v > 0.1 ? 1 - 0.27 * Math.min(1, (v - 0.1) / 0.9) : 1; let r = 1 / Math.sqrt((x * x) / (0.72 * jaw) ** 2 + y * y + (z * z) / (0.8 * (front ? 1 : 1.12)) ** 2); if (front) { const nx = x / 0.13, ny = (y - 0.17) / 0.17; r += 0.17 * Math.exp(-(nx * nx + ny * ny)) * front; const ey = Math.exp(-(((Math.abs(x) - 0.24) / 0.12) ** 2 + ((y + 0.04) / 0.09) ** 2)); r -= 0.035 * ey; } return r; };
  window.pretendHead = (yaw) => {
    const key = Math.round(yaw / 5) * 5; if (cache[key]) return cache[key]; tex ??= paint();
    const w = 200, h = 250, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const out = g.createImageData(w, h); const a = (key * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a), R = 118;
    const at = (px, py) => {                                 // the nearest point of the head behind this pixel: walk in from the front
      let was = 0; for (let pz = 1.15; pz > -0.4; pz -= 0.02) { const l = Math.hypot(px, py, pz); const x = (co * px - si * pz) / l, y = py / l, z = (si * px + co * pz) / l; const d = l - reach(x, y, z); if (d <= 0) { const z2 = pz + (0.02 * -d) / (was - d + 1e-9); const l2 = Math.hypot(px, py, z2); return [(co * px - si * z2) / l2, py / l2, (si * px + co * z2) / l2, z2]; } was = d; } return null; };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const px = (i - w / 2) / R, py = (j - h / 2) / R; const q = at(px, py); if (!q) continue; const [x, y, z, pz] = q; const o = (j * w + i) * 4;
      const qx = at(px + 0.012, py), qy = at(px, py + 0.012); const n = [-((qx?.[3] ?? pz - 0.05) - pz) / 0.012, -((qy?.[3] ?? pz - 0.05) - pz) / 0.012, 1]; const nl = Math.hypot(...n); const lit = Math.max(0, (n[0] * -0.35 + n[1] * -0.5 + n[2] * 0.8) / nl); const k = 0.42 + 0.68 * lit;
      const u = Math.atan2(x, z) / 1.45, v = Math.asin(Math.max(-1, Math.min(1, y))) / 1.35; let col = [45, 28, 20];
      if (Math.abs(u) < 1 && z > -0.1) { const s = ((Math.min(N - 1, Math.max(0, ((v + 1) / 2) * N)) | 0) * N + (Math.min(N - 1, Math.max(0, ((u + 1) / 2) * N)) | 0)) * 4; col = [tex[s], tex[s + 1], tex[s + 2]]; }
      for (let c3 = 0; c3 < 3; c3++) out.data[o + c3] = Math.min(255, col[c3] * k); out.data[o + 3] = 255;
    }
    g.putImageData(out, 0, 0); return (cache[key] = c);
  };
})();
