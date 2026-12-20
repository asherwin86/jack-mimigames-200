import { CATALOG } from '../games/catalog.js';

/**
 * Prank mode's disguise: while it is on, this arcade calls itself "100 Mimi Games", shows only the first 100 games
 * (plus Corruption as the one bonus, numbered 101, like the real 100 app) and swaps in the real 100 app's sky and flying
 * props. Nothing is changed on disk; turning it off (or restarting the app) puts everything back.
 */
export const Disguise = { on: false, title: '', };

const listeners = new Set();
export const onDisguise = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

const TITLE_ON = '100 Mimi Games - free 3D arcade with 100 mini-games';

export function setDisguise(on) {
  on = !!on;
  if (Disguise.on === on) return;
  if (on) Disguise.title = document.title;
  Disguise.on = on;
  document.title = on ? TITLE_ON : Disguise.title || document.title;
  for (const fn of [...listeners]) { try { fn(on); } catch (e) { console.error(e); } }
}

/** The catalogue as this arcade presents itself right now. */
export function visibleCatalog() {
  if (!Disguise.on) return CATALOG;
  return CATALOG
    .filter((e) => e.n <= 100 || e.id === 'corruption')
    .map((e) => (e.id === 'corruption' ? { ...e, n: 101 } : e));
}
