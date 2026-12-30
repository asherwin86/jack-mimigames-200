import { Attention } from './Attention.js';

/**
 * "Auto" for the menu's fade: works out whether someone is actually there.
 *
 * Two optional sources, each of which needs the person's permission (the
 * browser, or the desktop app, asks and remembers):
 *
 *   - the CAMERA: is someone in front of the screen, and are they looking at it?
 *     A small face model (MediaPipe Face Landmarker, bundled with the app and
 *     run on this computer: nothing is downloaded or sent anywhere) finds the
 *     faces and says which way each head is turned; Attention.js decides from
 *     that whether anybody is looking. If the model cannot load it falls back
 *     to the browser's face detector, then to "is anything moving". The picture
 *     is looked at right here, a few times a second, and thrown away: it is
 *     never saved, shown or sent anywhere, and the camera is switched off again
 *     as soon as Auto is not in use (or a game starts).
 *   - the SCREEN IDLE state: the system's own "no mouse or keyboard for a
 *     while / screen locked" signal (Idle Detection API).
 *
 * It describes what people are doing, never who they are (no identifying, no
 * age or gender guesses).
 */
const EVERY = 400;         // ms between two looks
const SQUARE = 320;        // pixels: the size of what the model is shown
const MOTION_GONE = 25000; // movement is a weak sign: give somebody who sits still plenty of time

/**
 * The square parts of the camera picture to show the model. It only finds a face that fills at least about an eighth of what it is
 * shown, so in the whole picture it would miss anybody who is not right in front of the camera. `near` covers the picture in big
 * squares; `far` in squares half that size, for people further away.
 */
export function searchSquares(w, h) {
  const big = Math.min(w, h);
  const cover = (side, step) => {
    const along = (len) => { const n = Math.ceil((len - side) / step - 1e-6) + 1; return Array.from({ length: n }, (_, i) => (n === 1 ? 0 : ((len - side) * i) / (n - 1))); };
    return along(h).flatMap((y) => along(w).map((x) => ({ x, y, side })));
  };
  return { near: cover(big, big * 0.5), far: cover(big * 0.5, big * 0.3) };
}

/** The square around a face that was just seen, with room for it to move. */
export function squareAround(face, w, h) {
  const side = Math.min(Math.min(w, h), Math.max(face.size / 0.3, Math.min(w, h) * 0.25));
  const fit = (mid, len) => Math.min(len - side, Math.max(0, mid - side / 2));
  return { x: fit(face.x, w), y: fit(face.y, h), side };
}

export class Presence {
  constructor() {
    this.stream = null;
    this.video = null;
    this.timer = 0;
    this.detector = null;
    this.method = null;          // 'model' | 'face' | 'motion'
    this.attention = new Attention();
    this.landmarker = null;
    this.guess = '';              // what it sees in plain words, e.g. "One person, looking at the screen"
    this.onChange = null;         // called when the method or the guess changes
    this._busy = false;
    this._prev = null;
    this._small = null;
    this._shown = null;           // the canvas the model is shown
    this._at = null;              // where the face was a moment ago
    this._turn = 0;
  }

  get active() { return !!this.stream; }

  /** 'here', 'away', 'maybe' or 'blind': see Attention.js. */
  state() { return this.attention.state(performance.now()); }

  /** The mouse, a key, a finger or a controller was used: somebody is there and looking, so learn what that looks like. */
  used() { this.attention.used(performance.now()); }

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
      // Wide and sharp: small pictures cut the sides off on many cameras, and with them whoever sits there. A few frames a second will do.
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 10 }, facingMode: 'user' },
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

    this._goBy('motion', { gone: MOTION_GONE });
    if (typeof window !== 'undefined' && 'FaceDetector' in window) {
      try {
        this.detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
        this._goBy('face');
      } catch { this.detector = null; }
    }
    this.guess = 'Starting the camera…';
    this.timer = setInterval(() => this._look(), EVERY);
    this._loadModel();           // upgrades to the face model in a moment; until then it watches for movement
    return 'on';
  }

  /** From now on it looks in this way, with a fresh start for whoever is there. */
  _goBy(method, rules) {
    const used = this.attention.lastUsed;
    this.method = method;
    this.attention = new Attention(performance.now(), rules);
    this.attention.lastUsed = used;
    this._at = null;
  }

  /** Loads the bundled face model. Quietly keeps the simpler methods if it cannot. */
  async _loadModel() {
    const token = this._token = {};
    try {
      const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
      const base = new URL('./mediapipe/', document.baseURI).href;
      const fileset = await FilesetResolver.forVisionTasks(base.replace(/\/$/, ''));
      const landmarker = await FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: `${base}face_landmarker.task`, delegate: 'CPU' },
        runningMode: 'IMAGE',              // every look is at another part of the picture
        numFaces: 3,
        minFaceDetectionConfidence: 0.4,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
      });
      if (this._token !== token || !this.stream) { landmarker.close(); return; }   // stopped while loading
      this.landmarker = landmarker;
      this._goBy('model');
      this.guess = 'Looking…';
      this.onChange?.();
    } catch (e) {
      this.modelError = String(e?.message || e);
      this.guess = this.detector ? 'Watching for a face' : 'Watching for movement';
      this.onChange?.();
    }
  }

  stop() {
    clearInterval(this.timer);
    this.timer = 0;
    if (this.stream) for (const t of this.stream.getTracks()) t.stop();
    if (this.video) { this.video.srcObject = null; }
    this.stream = null;
    this.video = null;
    this.detector = null;
    this._prev = this._at = null;
    this._token = null;
    try { this.landmarker?.close(); } catch { /* already closed */ }
    this.landmarker = null;
    this.method = null;
    this.guess = '';
  }

  async _look() {
    if (this._busy || !this.video || this.video.readyState < 2) return;
    this._busy = true;
    try {
      if (this.landmarker) {
        this._readModel();
      } else if (this.detector) {
        let faces;
        try { faces = await this.detector.detect(this.video); } catch { faces = null; }
        if (!this.stream) return;
        if (faces === null) {            // the detector broke: use motion instead
          this.detector = null; this._goBy('motion', { gone: MOTION_GONE });
        } else this.attention.saw(faces.map(() => ({ yaw: 0, pitch: 0 })), performance.now());
      } else {
        this.attention.saw(this._moved() ? [{ yaw: 0, pitch: 0 }] : [], performance.now());
      }
    } finally { this._busy = false; }
  }

  /** Runs the face model on the current picture and turns what it sees into a guess. */
  _readModel() {
    const faces = this._findFaces();
    if (!faces) return;
    this.attention.saw(faces, performance.now());
    const text = describeFaces(faces, this.attention);
    if (text !== this.guess) { this.guess = text; this.onChange?.(); }
  }

  /** The faces in the picture. First it looks where one was a moment ago; if nobody there is looking this way, elsewhere too. */
  _findFaces() {
    const w = this.video.videoWidth;
    const h = this.video.videoHeight;
    if (!w || !h) return null;
    const { near, far } = searchSquares(w, h);
    this._gain = this._brighter();
    const found = [];
    const look = (square) => {
      for (const f of this._facesIn(square)) if (!found.some((o) => Math.hypot(o.x - f.x, o.y - f.y) < (o.size + f.size) * 0.4)) found.push(f);
    };
    if (this._at) look(squareAround(this._at, w, h));
    if (!found.some((f) => this.attention.looks(f))) {
      // A face takes the model several times as long as an empty square, so when there is one the rest is searched more slowly.
      const n = found.length ? 1 : near.length;
      for (let i = 0; i < n; i++) look(near[(this._turn + i) % near.length]);
      for (let i = 0; i < 3; i++) look(far[(this._turn * 3 + i) % far.length]);
      this._turn++;
    }
    const best = (list) => (list.length ? list.reduce((a, b) => (b.size > a.size ? b : a)) : null);
    this._at = best(found.filter((f) => this.attention.looks(f))) ?? best(found);
    return found;
  }

  /** Shows the model one square of the picture; the faces come back in the picture's own pixels. */
  _facesIn({ x, y, side }) {
    if (!this._shown) { this._shown = document.createElement('canvas'); this._shown.width = this._shown.height = SQUARE; }
    const g = this._shown.getContext('2d', { willReadFrequently: true });
    g.filter = this._gain > 1.1 ? `brightness(${this._gain.toFixed(2)})` : 'none';
    let res;
    try {
      g.drawImage(this.video, x, y, side, side, 0, 0, SQUARE, SQUARE);
      res = this.landmarker.detect(this._shown);
    } catch { return []; }
    return readFaces(res).map((f) => ({ ...f, x: x + f.x * side, y: y + f.y * side, size: f.size * side }));
  }

  /** A tiny grey copy of the picture. */
  _tiny() {
    const W = 32, H = 24;
    if (!this._small) { this._small = document.createElement('canvas'); this._small.width = W; this._small.height = H; }
    const g = this._small.getContext('2d', { willReadFrequently: true });
    g.drawImage(this.video, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data;
    const grey = new Float32Array(W * H);
    for (let i = 0; i < grey.length; i++) grey[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    return grey;
  }

  /** How much brighter to make the picture before the model sees it: in a dark room it misses people otherwise. */
  _brighter() {
    const grey = this._tiny();
    const mean = grey.reduce((n, v) => n + v, 0) / grey.length;
    return Math.min(6, Math.max(1, 85 / Math.max(1, mean)));
  }

  /** Has the picture changed since the last look? (mean brightness change over a tiny copy) */
  _moved() {
    const cur = this._tiny();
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
  // The Windows app can read the system idle time itself (no permission needed, and nothing special like
  // administrator rights: Windows tells any program how long since the last key or mouse movement).
  const sys = typeof window !== 'undefined' ? window.mimiDesktop?.system : null;
  if (sys) {
    let last = null;
    const poll = async () => {
      try {
        const r = await sys.idle();
        const idle = !!r.locked || r.seconds >= 60;
        if (idle !== last) { last = idle; onChange({ idle }); }
      } catch { /* the app is closing */ }
    };
    poll();
    const timer = setInterval(poll, 2000);
    return { stop: () => clearInterval(timer) };
  }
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

const score = (shapes, name) => shapes.find((c) => c.categoryName === name)?.score ?? 0;

/** Head angles (degrees) from a 4x4 face transform (column-major). */
export function headAngles(m) {
  const r = (i, j) => m[j * 4 + i];
  const yaw = Math.asin(Math.max(-1, Math.min(1, -r(2, 0)))) * 180 / Math.PI;
  const pitch = Math.atan2(r(2, 1), r(2, 2)) * 180 / Math.PI;
  return { yaw, pitch };
}

/** The faces in one model result: where (middle and height, as parts of the square it was shown), which way the head is turned, and what it is doing. */
export function readFaces(res) {
  return (res?.faceLandmarks ?? []).map((points, i) => {
    const matrix = res.facialTransformationMatrixes?.[i]?.data;
    const shapes = res.faceBlendshapes?.[i]?.categories ?? [];
    const range = (k) => (points.length ? points.reduce(([lo, hi], p) => [Math.min(lo, p[k]), Math.max(hi, p[k])], [Infinity, -Infinity]) : [0.5, 0.5]);
    const [x0, x1] = range('x');
    const [y0, y1] = range('y');
    return {
      x: (x0 + x1) / 2,
      y: (y0 + y1) / 2,
      size: y1 - y0,
      ...(matrix ? headAngles(matrix) : { yaw: 0, pitch: 0 }),
      smiling: (score(shapes, 'mouthSmileLeft') + score(shapes, 'mouthSmileRight')) / 2 > 0.5,
      eyesClosed: (score(shapes, 'eyeBlinkLeft') + score(shapes, 'eyeBlinkRight')) / 2 > 0.6,
      mouthOpen: score(shapes, 'jawOpen') > 0.55,
    };
  });
}

/** What it sees, in plain words. */
export function describeFaces(faces, attention) {
  const n = faces.length;
  if (!n) return attention.blind ? 'I cannot see you from here, so I wait a minute' : 'Nobody in view';
  const here = faces.some((f) => attention.looks(f));
  const extras = [];
  if (n === 1) {
    if (faces[0].smiling) extras.push('smiling');
    if (faces[0].eyesClosed) extras.push('eyes closed');
    else if (faces[0].mouthOpen) extras.push('mouth wide open');
  }
  return [`${n === 1 ? 'One person' : `${n} people`}, ${here ? 'looking at the screen' : 'looking away'}`, ...extras].join(', ');
}
