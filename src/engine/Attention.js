/**
 * "Is somebody looking at the screen?", worked out from which way the heads in front of the camera are turned (Presence.js looks a few
 * times a second) and from when the mouse, a key, a finger or a controller was last used. Only numbers go in, so it can be checked
 * without a camera.
 *
 * The camera is often not where the game is: it can sit on a laptop next to the screen you are looking at. So looking at the screen
 * is not the same as looking into the camera. But whoever is using the mouse IS looking at the screen, so the way their head is
 * turned at that moment is learned as what that looks like from here. Looking into the camera always counts as well, and so does
 * everything in between. What the eyes do is ignored: that is far too jumpy to go by.
 */
// Degrees as the face model reports them. It is careful: a head turned 60 degrees comes out as about 44, and further round it loses the face.
export const RULES = {
  camera: { yaw: [-28, 28], pitch: [-30, 36] },   // what counts as looking into the camera
  unsure: { yaw: [-40, 40], pitch: [-40, 46] },   // ...or near enough, as long as nothing has been learned
  around: { yaw: 30, pitch: 30 },                 // how far from the learned direction still counts
  turned: 4000,    // ms with every head turned away before that counts
  gone: 10000,     // ms with nobody in the picture before that counts
  looks: 2,        // looks in a row before somebody counts as looking (one can be a mistake)
};

const LEARN = 15;        // how many of the latest directions make up the learned one...
const ENOUGH = 4;        // ...and how few are too few
const TRUST = 12;        // the camera is trusted by how often, in this many looks, it could see whoever was using the mouse
const USING = 1500;      // ms after an input that somebody still counts as using it

const middle = (list) => { const s = [...list].sort((a, b) => a - b); const n = s.length >> 1; return s.length % 2 ? s[n] : (s[n - 1] + s[n]) / 2; };
const inside = (v, [lo, hi]) => v >= lo && v <= hi;
const add = (list, item, most) => { list.push(item); if (list.length > most) list.shift(); };

export class Attention {
  constructor(now = 0, rules = {}) {
    this.rules = { ...RULES, ...rules };
    this.restart(now);
  }

  /** The camera has just started, or it can see better than before: begin again, and give people the benefit of the doubt. */
  restart(now) {
    this.dirs = [];
    this.uses = [];
    this.lastUsed = -Infinity;
    this.lastHere = this.lastLook = now;
    this.row = 0;
    this.turned = false;
  }

  /** Somebody used the mouse, a key, a finger or a controller just now. */
  used(now) { this.lastUsed = now; }

  /** The direction learned from whoever used the mouse, or null while it is not known. */
  get learned() {
    if (this.dirs.length < ENOUGH) return null;
    return { yaw: middle(this.dirs.map((d) => d.yaw)), pitch: middle(this.dirs.map((d) => d.pitch)) };
  }

  /** The camera cannot see whoever is using the mouse (they sit outside its picture, or it is too dark), so "nobody there" means nothing. */
  get blind() { return this.uses.length >= ENOUGH && this.uses.filter(Boolean).length < this.uses.length * 0.6; }

  /** Is this head, { yaw, pitch } in degrees, turned towards the screen? */
  looks(head) {
    const c = this.learned;
    const { camera, unsure, around } = this.rules;
    if (!c) return inside(head.yaw, unsure.yaw) && inside(head.pitch, unsure.pitch);
    const reach = (k) => [Math.min(camera[k][0], c[k] - around[k]), Math.max(camera[k][1], c[k] + around[k])];
    return inside(head.yaw, reach('yaw')) && inside(head.pitch, reach('pitch'));
  }

  /** What the camera saw just now: a list of heads, { yaw, pitch, size }. */
  saw(heads, now) {
    this.lastLook = now;
    if (now - this.lastUsed < USING) {
      add(this.uses, heads.length > 0, TRUST);
      if (heads.length) add(this.dirs, heads.reduce((a, b) => ((b.size ?? 0) > (a.size ?? 0) ? b : a)), LEARN);   // the closest one is the one with the mouse
    }
    const here = heads.some((h) => this.looks(h));
    if (heads.length) this.turned = !here;
    this.row = here ? this.row + 1 : 0;
    if (here) this.lastHere = now;
    return here;
  }

  /**
   * 'here': somebody is looking at the screen. 'away': nobody has been for a while. 'maybe': too early to say.
   * 'blind': the camera cannot see whoever is there, so go by the mouse and the clock.
   */
  state(now) {
    if (this.row >= this.rules.looks && now - this.lastLook < 2500) return 'here';
    if (this.blind) return 'blind';
    return now - this.lastHere >= (this.turned ? this.rules.turned : this.rules.gone) ? 'away' : 'maybe';
  }
}
