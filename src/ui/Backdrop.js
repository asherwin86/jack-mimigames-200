import * as THREE from 'three';
import { lights } from '../engine/utils.js';
import { buildWorld } from './World200.js';
import { Settings } from '../engine/Settings.js';
import { buildChristmas, isChristmas } from './Christmas.js';
import { createPlaneDrop } from './PlaneDrop.js';
import { createOpening } from './Opening.js';
import { MenuTrack } from '../engine/MenuTrack.js';
import { themeFor, seasonOverride, flashColour } from '../engine/Seasons.js';

const GRAD_H = 256;
const STOPS = 12;

/** Paints a vertical rainbow, offset by `shift` degrees of hue. */
function paintRainbow(ctx, shift) {
  const grad = ctx.createLinearGradient(0, 0, 0, GRAD_H);
  for (let i = 0; i <= STOPS; i++) {
    const t = i / STOPS;
    // 200 Mimi Games: the whole sky is orange, drifting a little between red-orange and amber.
    const hue = 24 + Math.sin(t * Math.PI * 2 + shift * 0.0175) * 9;
    // Held back from full saturation so the menu text stays readable on top.
    const light = 34 + Math.sin(t * Math.PI) * 16;
    grad.addColorStop(t, `hsl(${hue.toFixed(1)}, 64%, ${light.toFixed(1)}%)`);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2, GRAD_H);
}

/** The school holiday sky: one flat colour at a time, flashing through the palette. Returns the colour shown (kept dark enough for the menu text). */
function paintTheme(ctx, palette, time) {
  const c = new THREE.Color(flashColour(palette, time));
  const hsl = {};
  c.getHSL(hsl);
  ctx.fillStyle = `hsl(${(hsl.h * 360).toFixed(1)}, ${(Math.min(0.85, hsl.s) * 100).toFixed(1)}%, 36%)`;
  ctx.fillRect(0, 0, 2, GRAD_H);
  return c;
}

export function buildBackdrop(size, audio) {
  const scene = new THREE.Scene();

  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = GRAD_H;
  const ctx = canvas.getContext('2d');
  let theme = null;   // 200 Mimi Games keeps its orange sky all year round
  let skyTime = 0;
  const paintSky = (shift) => (theme ? paintTheme(ctx, theme.palette, skyTime) : paintRainbow(ctx, shift));
  paintSky(0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  scene.background = tex;
  const FOG = 0xc9742c;   // a warm haze over the distance
  scene.fog = new THREE.Fog(FOG, 150, 560);
  const fogColour = new THREE.Color(FOG);   // what it is when nothing special is going on

  lights(scene, { sky: 0xffffff, groundCol: 0x2a2340, intensity: 1.05 });

  const camera = new THREE.PerspectiveCamera(55, size.w / size.h, 0.1, 700);
  camera.position.set(0, 2, 26);
  const christmas = buildChristmas(scene, camera, audio);
  const showChristmas = () => christmas.setVisible(isChristmas(new Date(), seasonOverride()));   // whatever "Holiday colours" says: it cannot be turned off
  showChristmas();

  // Everything in the world hangs off this group: one flag hides the lot and
  // leaves the orange sky.
  const props = new THREE.Group();
  scene.add(props);
  const world = buildWorld(props, camera);

  let unlocked = false;
  let musicOn = true;   // the "Music" menu toggle
  const track = audio ? new MenuTrack(audio) : { tick() {}, stop() {} };
  // Browsers refuse to start any audio until a real click/tap has landed, and
  // audio.unlock() has to run synchronously inside that handler to count.
  const onDown = () => { if (audio && !unlocked) { unlocked = true; audio.unlock(); } };
  window.addEventListener('pointerdown', onDown);
  window.addEventListener('keydown', onDown);
  let drop = null;
  let opening = null;
  world.guide = () => opening?.guide();
  /** The start of the arcade: a look up at the sky (Opening.js), then an aeroplane drops the menu screen into place (PlaneDrop.js). */
  const startDrop = (menuEl, input) => {
    if (drop || !menuEl) return;
    opening?.dispose();
    world.goTo(0);
    for (const s of world.scenes) s.flyover?.hold(20);   // one aeroplane at a time
    opening = createOpening({ scene, camera, world, sink: christmas.sink, usualFog: () => fogColour });
    drop = createPlaneDrop({ scene, camera, menuEl, audio, input, ready: () => opening.ready, onDone: (skipped) => { drop = null; if (skipped) opening?.skip(); } });
  };
  const dispose = () => {
    drop?.dispose();
    opening?.dispose();
    christmas.dispose();
    track.stop();
    world.dispose();
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('keydown', onDown);
  };

  let t = 0;
  let shift = 0;
  let repaint = 0;
  let blackSky = false;

  /** The slow lateral sway; runs whether or not the props are showing. */
  const aimCamera = () => {
    camera.position.set(Math.sin(t * 0.12) * 3, 2, 26);
    camera.lookAt(0, 0, -20);
  };

  /** Swaps the cycling sky for a plain dark one — the "Black sky" menu toggle. */
  const setBlack = (on) => {
    blackSky = !!on;
    scene.background = blackSky ? new THREE.Color(0x05060a) : tex;
    fogColour.setHex(blackSky ? 0x05060a : FOG);
    scene.fog.color.copy(fogColour);
  };

  const update = (dt) => {
    t += dt;
    skyTime = t;
    christmas.update(dt, t);

    shift = (shift + dt * 16) % 360;
    repaint -= dt;
    if (repaint <= 0) {
      repaint = 1 / 24;
      if (!blackSky) {
        paintSky(shift);
        tex.needsUpdate = true;
      }
    }

    // The menu plays our own electro track (MenuTrack).
    if (audio && unlocked && musicOn) track.tick();
    else track.stop();

    // The world moves the camera itself (it flies over the scenes); with the
    // props hidden the camera just rests on the plain sky.
    opening?.update(dt, drop);
    if (props.visible) world.update(dt, t);
    else { aimCamera(); opening?.guide(); }
    if (opening?.over) opening = null;
    drop?.update();   // after the camera has been placed: it hangs off it
    christmas.secret.paused = !!drop;   // the plane first, then you can play with the trees
  };

  /** Shows or hides the whole world. Persisted by the menu toggle. */
  const setProps = (on) => { props.visible = !!on; };
  setProps(Settings.get('bgProps', true));
  setBlack(Settings.get('bgBlack', false));
  const setMusic = (on) => { musicOn = !!on; };
  setMusic(Settings.get('music', true));
  const setSeasonal = () => { showChristmas(); theme = null; paintSky(shift); tex.needsUpdate = true; };

  return { scene, camera, update, dispose, setProps, setBlack, setMusic, setSeasonal, startDrop, christmas, theme: () => theme, world, get drop() { return drop; }, get opening() { return opening; } };
}
