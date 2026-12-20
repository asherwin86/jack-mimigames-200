/**
 * "Auto" for the menu's fade: works out whether someone is actually there.
 *
 * Two optional sources, each of which needs the person's permission (the
 * browser, or the desktop app, asks and remembers):
 *
 *   - the CAMERA: is someone in front of the screen, and are they facing it?
 *     A small face model (MediaPipe Face Landmarker, bundled with the app and
 *     run on this computer — nothing is downloaded or sent anywhere) guesses
 *     what it sees: how many people, whether the head is turned or the eyes
 *     are looking off to the side, and a few expressions (smiling, eyes
 *     closed, yawning). If the model cannot load it falls back to the
 *     browser's face detector, then to "is anything moving". The picture is looked at
 *     right here, a few times a second, and thrown away — it is never saved,
 *     shown or sent anywhere, and the camera is switched off again as soon as
 *     Auto is not in use (or a game starts).
 *   - the SCREEN IDLE state: the system's own "no mouse or keyboard for a
 *     while / screen locked" signal (Idle Detection API).
 *
 * "Looking away" means no face is seen facing the screen: head turned,
 * eyes off to the side, or nobody there. It describes what the person is
 * doing, never who they are (no identifying, no age or gender guesses).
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
    this.landmarker = null;
    this.guess = '';              // the model's plain-words guess, e.g. "One person, facing the screen"
    this.onChange = null;         // called when the method or the guess changes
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
    this.guess = 'Starting the camera…';
    this.timer = setInterval(() => this._look(), 500);
    this._loadModel();           // upgrades to the face model in a moment; until then it watches for movement
    return 'on';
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
        runningMode: 'VIDEO',
        numFaces: 3,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
      });
      if (this._token !== token || !this.stream) { landmarker.close(); return; }   // stopped while loading
      this.landmarker = landmarker;
      this.method = 'model';
      this.awayAfter = 3000;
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
    this._prev = null;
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

  /** Runs the face model on the current picture and turns what it sees into a guess. */
  _readModel() {
    let res;
    try { res = this.landmarker.detectForVideo(this.video, performance.now()); } catch { return; }
    const view = describeFaces(res);
    if (view.facing) this.lastSeen = performance.now();
    if (view.text !== this.guess) { this.guess = view.text; this.onChange?.(); }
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

/**
 * Plain-words guess from one model result: { text, facing, people }.
 * `facing` is true when at least one person has their head and eyes on the screen.
 */
export function describeFaces(res) {
  const n = res?.faceLandmarks?.length ?? 0;
  if (!n) return { text: 'Nobody in view', facing: false, people: 0 };
  let facing = false;
  let first = null;
  for (let i = 0; i < n; i++) {
    const shapes = res.faceBlendshapes?.[i]?.categories ?? [];
    const matrix = res.facialTransformationMatrixes?.[i]?.data;
    const { yaw, pitch } = matrix ? headAngles(matrix) : { yaw: 0, pitch: 0 };
    // Both eyes pointing the same way sideways (one looks "in", the other "out").
    const side = (score(shapes, 'eyeLookOutRight') + score(shapes, 'eyeLookInLeft')
      - score(shapes, 'eyeLookOutLeft') - score(shapes, 'eyeLookInRight')) / 2;
    const up = (score(shapes, 'eyeLookUpLeft') + score(shapes, 'eyeLookUpRight')) / 2;
    const headTurned = Math.abs(yaw) > 28;
    const headTilted = pitch > 30 || pitch < -35;
    const eyesAside = Math.abs(side) > 0.45 || up > 0.55;
    const ok = !headTurned && !headTilted && !eyesAside;
    if (ok) facing = true;
    if (!first) first = { shapes, headTurned, headTilted, eyesAside, ok };
  }
  const who = n === 1 ? 'One person' : `${n} people`;
  let doing = 'facing the screen';
  if (!facing) doing = first.headTurned ? 'head turned away' : first.eyesAside ? 'looking off to the side' : 'looking up or down, away from the screen';
  const extras = [];
  if (first && n === 1) {
    if ((score(first.shapes, 'mouthSmileLeft') + score(first.shapes, 'mouthSmileRight')) / 2 > 0.5) extras.push('smiling');
    if ((score(first.shapes, 'eyeBlinkLeft') + score(first.shapes, 'eyeBlinkRight')) / 2 > 0.6) extras.push('eyes closed');
    else if (score(first.shapes, 'jawOpen') > 0.55) extras.push('mouth wide open');
  }
  return { text: `${who}, ${doing}${extras.length ? `, ${extras.join(', ')}` : ''}`, facing, people: n };
}
