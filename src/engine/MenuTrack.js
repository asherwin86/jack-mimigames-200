/**
 * An original uplifting electro track for the menu, written for this arcade.
 * It is NOT "Unity" or any other real song: the notes, chords and rhythm below
 * are our own. It only borrows the general feel of that style (128 BPM,
 * four-on-the-floor kick, pumping side-chain, offbeat bass, glittering
 * arpeggio, big saw lead on the drop), which belongs to a whole genre.
 *
 * Everything is synthesised with WebAudio — no audio file ships with the app.
 * 32 bars (about one minute) that loop: intro, build-up, drop.
 */
const BPM = 128;
const STEP = 60 / BPM / 4;     // one sixteenth note, in seconds
const BARS = 32;
const STEPS = BARS * 16;

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// A minor, the classic four-chord loop: Am  F  C  G
const CHORDS = [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]];
const BASS = [45, 41, 48, 43];

// The lead: one bar per chord, eight eighth-notes each (0 = rest).
const LEAD = [
  [76, 0, 72, 0, 76, 79, 0, 76],
  [77, 0, 72, 0, 77, 81, 0, 77],
  [79, 0, 76, 0, 72, 76, 79, 0],
  [74, 0, 71, 0, 74, 79, 0, 74],
];

export class MenuTrack {
  constructor(audio) {
    this.audio = audio;
    this.timer = null;
    this.lastTick = 0;
    this.nodes = null;
    this.i = 0;
    this.next = 0;
  }

  get playing() { return !!this.timer; }

  /** Call every frame while the menu is on screen. Starts the track if it is
   *  not running; if the calls stop (a game started), the track fades out. */
  tick() {
    this.lastTick = performance.now();
    if (!this.timer) this._start();
  }

  stop() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    const n = this.nodes;
    this.nodes = null;
    if (!n) return;
    const t = n.ctx.currentTime;
    n.master.gain.cancelScheduledValues(t);
    n.master.gain.setValueAtTime(n.master.gain.value, t);
    n.master.gain.linearRampToValueAtTime(0.0001, t + 0.25);
    setTimeout(() => { try { n.master.disconnect(); n.comp.disconnect(); } catch { /* already gone */ } }, 600);
  }

  _start() {
    const a = this.audio;
    if (!a || a.muted) return;
    const ctx = a._ensure();
    if (!ctx || ctx.state !== 'running') return;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.42, ctx.currentTime + 1.2);
    master.connect(comp).connect(ctx.destination);

    // Everything except the kick goes through `duck`, which dips on each kick
    // so the music "pumps" with the beat.
    const duck = ctx.createGain();
    duck.connect(master);
    const delay = ctx.createDelay(1);
    delay.delayTime.value = STEP * 3;            // dotted eighth
    const fb = ctx.createGain(); fb.gain.value = 0.34;
    const wet = ctx.createGain(); wet.gain.value = 0.3;
    delay.connect(fb).connect(delay);
    delay.connect(wet).connect(duck);

    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;

    this.nodes = { ctx, comp, master, duck, delay, noise };
    this.i = 0;
    this.next = ctx.currentTime + 0.08;
    this.timer = setInterval(() => this._pump(), 60);
    this._pump();
  }

  _pump() {
    const n = this.nodes;
    if (!n) return;
    // The menu stopped ticking (a game opened) or sound was muted: fade out.
    if (performance.now() - this.lastTick > 500 || this.audio.muted) { this.stop(); return; }
    while (this.next < n.ctx.currentTime + 0.3) {
      this._step(this.i % STEPS, this.next);
      this.next += STEP;
      this.i++;
    }
  }

  // ---- voices -----------------------------------------------------------

  _saw(freq, t, dur, { gain = 0.1, cutoff = 2400, voices = 2, spread = 9, attack = 0.01, to = null, echo = 0 } = {}) {
    const { ctx, duck, delay } = this.nodes;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(cutoff, t);
    filt.Q.value = 0.6;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + attack);
    amp.gain.setValueAtTime(gain, t + Math.max(attack, dur - 0.05));
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (let v = 0; v < voices; v++) {
      const o = ctx.createOscillator();
      o.type = to || 'sawtooth';
      o.frequency.value = freq;
      o.detune.value = voices === 1 ? 0 : (v / (voices - 1) - 0.5) * 2 * spread;
      o.connect(filt);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
    filt.connect(amp);
    amp.connect(duck);
    if (echo) {
      const send = ctx.createGain(); send.gain.value = echo;
      amp.connect(send).connect(delay);
    }
  }

  _kick(t) {
    const { ctx, master, duck } = this.nodes;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + 0.35);
    duck.gain.cancelScheduledValues(t);
    duck.gain.setValueAtTime(0.3, t);
    duck.gain.linearRampToValueAtTime(1, t + STEP * 3.2);
  }

  _noise(t, dur, { gain = 0.1, type = 'highpass', freq = 7000, to = null, loop = false } = {}) {
    const { ctx, duck, noise } = this.nodes;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = loop;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.01, dur / 2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(duck);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  // ---- the arrangement --------------------------------------------------

  _step(i, t) {
    const bar = i >> 4;
    const s = i & 15;
    const ch = bar % 4;
    const chord = CHORDS[ch];
    const build = bar >= 8 && bar < 16;
    const drop = bar >= 16;
    const beat = s % 4 === 0;

    // Pad: a slow chord under everything.
    if (s === 0) {
      chord.forEach((m) => this._saw(mtof(m), t, STEP * 16, {
        gain: drop ? 0.028 : 0.04, cutoff: 1100, voices: 2, spread: 12, attack: 0.5,
      }));
    }

    // Glittering arpeggio: eighths in the second half of the intro, then sixteenths.
    if (bar >= 4) {
      const every = bar < 8 ? 2 : 1;
      if (s % every === 0) {
        const m = chord[[0, 1, 2, 1][(s / every | 0) % 4]] + 12;
        this._saw(mtof(m), t, STEP * 1.6, {
          gain: drop ? 0.04 : 0.055, cutoff: drop ? 3800 : 2600, voices: 1, attack: 0.004, to: 'square', echo: 0.7,
        });
      }
    }

    // Drums.
    if (build || drop) {
      const gap = bar === 15 && s >= 12;   // a breath before the drop
      if (beat && !gap) this._kick(t);
      if (s % 4 === 2) this._noise(t, 0.09, { gain: drop ? 0.07 : 0.045, freq: 8000 });          // offbeat hat
      if (drop && s % 2 === 1) this._noise(t, 0.03, { gain: 0.03, freq: 9500 });                   // 16th hats
      if ((drop || bar >= 12) && (s === 4 || s === 12)) this._noise(t, 0.16, { gain: 0.1, type: 'bandpass', freq: 1700, to: 1200 }); // clap
    } else if (bar >= 6 && s % 4 === 2) {
      this._noise(t, 0.07, { gain: 0.025, freq: 8500 });
    }

    // Snare roll and riser into the drop.
    if (bar === 14 && s === 0) this._noise(t, STEP * 32, { gain: 0.09, type: 'bandpass', freq: 400, to: 7000, loop: true });
    if (bar === 15 && s % 2 === 0) this._noise(t, 0.08, { gain: 0.04 + s * 0.006, type: 'bandpass', freq: 2200 });
    if (bar === 16 && s === 0) this._noise(t, 1.4, { gain: 0.13, type: 'highpass', freq: 5000, to: 1500 });   // crash

    if (drop) {
      // Rolling offbeat bass.
      if (s % 4 === 2 || s % 4 === 3) this._saw(mtof(BASS[ch]), t, STEP * 1.7, { gain: 0.16, cutoff: 480, voices: 1, attack: 0.005 });
      if (s % 4 === 2) this._saw(mtof(BASS[ch] - 12), t, STEP * 3.5, { gain: 0.18, cutoff: 200, voices: 1, attack: 0.005, to: 'sine' });

      // Chord stabs on a syncopated 3 + 3 + 2 pattern.
      if (s === 0 || s === 6 || s === 10) {
        chord.forEach((m) => this._saw(mtof(m + 12), t, STEP * 2.4, { gain: 0.034, cutoff: 3000, voices: 2, spread: 14, attack: 0.004 }));
      }

      // The lead melody, doubled an octave up in the final eight bars.
      if (s % 2 === 0) {
        const m = LEAD[ch][s >> 1];
        if (m) {
          this._saw(mtof(m), t, STEP * 3.6, { gain: 0.06, cutoff: 4200, voices: 3, spread: 10, attack: 0.006, echo: 0.5 });
          if (bar >= 24) this._saw(mtof(m + 12), t, STEP * 3.6, { gain: 0.025, cutoff: 5200, voices: 2, spread: 8, attack: 0.006 });
        }
      }
    }
  }
}
