/** A press that skips something or wakes something up must not also press whatever is under it: ignores the click that follows. */
export function ignoreNextClick(ms = 600) {
  const stop = (e) => { e.stopPropagation(); e.preventDefault(); };
  addEventListener('click', stop, { capture: true, once: true });
  setTimeout(() => removeEventListener('click', stop, true), ms);
}
