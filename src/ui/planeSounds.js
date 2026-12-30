/**
 * The sounds of the plane drop at the start (PlaneDrop.js), made on the spot like every other sound here. They are kept about as
 * loud as the menu music: this is the first thing anyone hears. `audio` is the shared Audio object, already allowed to play.
 */

/** Two droning propellers that pass from left to right. Steer them with set() every frame. */
export function startEngines(audio) {
  const ctx = audio.ctx;
  const out = ctx.createGain();
  out.gain.value = 0;
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (pan) out.connect(pan).connect(ctx.destination); else out.connect(ctx.destination);
  const soft = ctx.createBiquadFilter();
  soft.type = 'lowpass';
  soft.frequency.value = 620;
  const beat = ctx.createGain();
  beat.gain.value = 0.7;
  soft.connect(beat).connect(out);
  const flutter = ctx.createOscillator();      // the chop of the blades
  const depth = ctx.createGain();
  flutter.type = 'triangle';
  flutter.frequency.value = 23;
  depth.gain.value = 0.3;
  flutter.connect(depth).connect(beat.gain);
  const voices = [[86, 'sawtooth'], [89.5, 'sawtooth'], [43, 'triangle']].map(([f, type]) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.connect(soft);
    o.start();
    return { o, f };
  });
  flutter.start();
  let off = false;
  return {
    /** near: 1 right in front of you, 0 far away; side: -1 left to 1 right; pitch drops as it leaves. */
    set(near, side, pitch) {
      if (off) return;
      const now = ctx.currentTime;
      out.gain.setTargetAtTime(0.008 + 0.07 * near * near, now, 0.08);
      if (pan) pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, side)) * 0.8, now, 0.08);
      for (const v of voices) v.o.frequency.setTargetAtTime(v.f * pitch, now, 0.15);
    },
    stop() {
      if (off) return;
      off = true;
      const now = ctx.currentTime;
      out.gain.cancelScheduledValues(now);
      out.gain.setTargetAtTime(0, now, 0.08);
      for (const o of [flutter, ...voices.map((v) => v.o)]) o.stop(now + 0.6);
    },
  };
}

/** The hook opens and the screen whistles down. */
export function letGo(audio) {
  audio.tone([480, 190], 0.09, { gain: 0.03 });
  audio.tone([1180, 560], 0.42, { type: 'sine', gain: 0.025, delay: 0.05 });
}

/** A parachute catching the air. */
export function chuteOpens(audio) {
  audio.noise(0.3, { gain: 0.1, cutoff: 1900, sweep: 0.2 });
  audio.tone([170, 85], 0.2, { type: 'sine', gain: 0.07 });
}

/** The screen lands. */
export function bump(audio) {
  audio.noise(0.36, { gain: 0.15, cutoff: 520, sweep: 0.12 });
  audio.tone([96, 38], 0.4, { type: 'sine', gain: 0.17 });
}
