/**
 * "Auto" for the menu's fade: works out whether someone is actually there.
 *
 * Two optional sources, each of which needs the person's permission (the
 * browser, or the desktop app, asks and remembers):
 *
 *   - the CAMERA: is a face in front of the screen? It uses the browser's
 *     built-in face detector when there is one, and otherwise falls back to
 *     "is anything moving in front of the camera". The picture is looked at
 *     right here, a few times a second, and thrown away — it is never saved,
 *     shown or sent anywhere, and the camera is switched off again as soon as
 *     Auto is not in use (or a game starts).
 *   - the SCREEN IDLE state: the system's own "no mouse or keyboard for a
 *     while / screen locked" signal (Idle Detection API).
 *
 * Neither can read where your eyes are pointing; "looking away" here means
 * the face is no longer seen facing the screen.
 */
export class Presence {
  constructor() {
    this.stream = null;
    this.video = null;
    this.timer = 0;
    this.detector = null;
    this.method = null;          // 'face' | 'motion'
    this.lastSeen = 0;
    this.awayAfter = 5000;       // ms with nobody seen before it counts as away
    this._busy = false;
    this._prev = null;
    this._canvas = null;
  }

  get active() { return !!this.stream; }

  /** ms since someone was last seen in front of the camera. */
  awayFor() { return performance.now() - this.lastSeen; }

  /**
   * Starts the camera. With `ask` the browser's permission prompt may appear
   * (call it from a click); without, it only starts if permission was already
   * given. Resolves to 'on', 'needs-permission', 'denied' or 'unavailable'.
   */
  async start({ ask = false } = {}) {
    if (this.stream) return 'on';
    if (!navigator.mediaDevices?.getUserMedia) return 'unavailable';
    if (!ask) {
      try {
        const q = await navigator.permissions.query({ name: 'camera' });
        if (q.state !== 'granted') return 'needs-permission';
      } catch { return 'needs-permission'; }
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 160 }, height: { ideal: 120 }, facingMode: 'user' },
        audio: false,
      });
    } catch (e) {
      return e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'denied' : 'unavailable';
    }
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    try { await video.play(); } catch { /* still try; frames may arrive anyway */ }
    this.stream = stream;
    this.video = video;
    this.lastSeen = performance.now();

    this.method = 'motion';
    this.awayAfter = 25000;      // motion is a weak signal: give a reader plenty of time
    if (typeof window !== 'undefined' && 'FaceDetector' in window) {
      try {
        this.detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
        this.method = 'face';
        this.awayAfter = 5000;
      } catch { this.detector = null; }
    }
    this.timer = setInterval(() => this._look(), 500);
    return 'on';
  }

  stop() {
    clearInterval(this.timer);
    this.timer = 0;
    if (this.stream) for (const t of this.stream.getTracks()) t.stop();
    if (this.video) { this.video.srcObject = null; }
    this.stream = null;
    this.video = null;
    this.detector = null;
    this._prev = null;
  }

  async _look() {
    if (this._busy || !this.video || this.video.readyState < 2) return;
    this._busy = true;
    try {
      if (this.detector) {
        let faces;
        try { faces = await this.detector.detect(this.video); } catch { faces = null; }
        if (faces === null) {            // the detector broke: use motion instead
          this.detector = null; this.method = 'motion'; this.awayAfter = 25000;
        } else if (faces.length) {
          this.lastSeen = performance.now();
        }
      } else if (this._moved()) {
        this.lastSeen = performance.now();
      }
    } finally { this._busy = false; }
  }

  /** Has the picture changed since the last look? (mean brightness change over a tiny copy) */
  _moved() {
    const W = 32, H = 24;
    if (!this._canvas) { this._canvas = document.createElement('canvas'); this._canvas.width = W; this._canvas.height = H; }
    const g = this._canvas.getContext('2d', { willReadFrequently: true });
    g.drawImage(this.video, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data;
    const cur = new Float32Array(W * H);
    for (let i = 0; i < cur.length; i++) cur[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    const prev = this._prev;
    this._prev = cur;
    if (!prev) return true;
    let sum = 0;
    for (let i = 0; i < cur.length; i++) sum += Math.abs(cur[i] - prev[i]);
    return sum / cur.length > 2.2;
  }
}

/**
 * Watches the system idle state (no input anywhere on the computer, or the
 * screen locked). `onChange({ idle })` is called when it flips. Resolves to
 * { stop } when it is running, or null when unsupported / not allowed.
 */
export async function watchScreenIdle(onChange, { ask = false } = {}) {
  if (typeof window === 'undefined' || !('IdleDetector' in window)) return null;
  try {
    if (ask) {
      if (await window.IdleDetector.requestPermission() !== 'granted') return null;
    } else {
      const q = await navigator.permissions.query({ name: 'idle-detection' });
      if (q.state !== 'granted') return null;
    }
    const detector = new window.IdleDetector();
    const ctl = new AbortController();
    const report = () => onChange({ idle: detector.userState === 'idle' || detector.screenState === 'locked' });
    detector.addEventListener('change', report);
    await detector.start({ threshold: 60000, signal: ctl.signal });
    report();
    return { stop: () => ctl.abort() };
  } catch { return null; }
}
