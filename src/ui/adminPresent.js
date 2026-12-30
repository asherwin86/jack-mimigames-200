import { AdminGift } from '../engine/AdminGift.js';

/**
 * What comes out of the Christmas present (TreeSecret.js): "Admin" appears above it, then flies into Settings and becomes the button
 * right below Fade (or below the last switch, in an arcade without Fade). That button opens the admin console without the password
 * until Christmas is over; after that it is back at the bottom of the list and asks for the password again.
 */

/** Puts the Admin button where it belongs. Returns it. */
export function placeAdminButton(root) {
  const btn = root.querySelector('.settings-box .ad-btn');
  if (!btn || !AdminGift.active()) return btn ?? null;
  const above = root.querySelector('.settings-box [data-cycle="fadeMode"]') ?? root.querySelector('.settings-box [data-setting="compact"]');
  above?.after(btn);
  btn.classList.add('gift');
  btn.innerHTML = '<span aria-hidden="true">&#127873;</span>Admin';
  btn.title = 'Your Christmas present: the admin console, no password needed until 6 January';
  return btn;
}

/** present: { x, y, ok, text } from the present as it opens, x and y in screen pixels. */
export function adminArrives(root, present) {
  const label = document.createElement('div');
  label.className = `xmas-admin${present.ok ? '' : ' no'}`;
  label.setAttribute('role', 'status');
  label.textContent = present.text;
  label.style.left = `${Math.round(Math.min(innerWidth - 90, Math.max(90, present.x)))}px`;
  label.style.top = `${Math.round(present.y)}px`;
  document.body.appendChild(label);
  if (!present.ok) { setTimeout(() => label.remove(), 3600); return; }
  setTimeout(() => {
    const box = root.querySelector('.settings-box');
    if (!box) { label.remove(); return; }              // a game was opened meanwhile: the button is there next time
    box.hidden = false;
    root.querySelector('.settings-btn')?.setAttribute('aria-expanded', 'true');
    const btn = placeAdminButton(root);
    btn.scrollIntoView({ block: 'center' });
    btn.classList.add('arriving');
    const from = label.getBoundingClientRect(); const to = btn.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (from.left + from.width / 2); const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const land = () => { label.remove(); btn.classList.remove('arriving'); btn.classList.add('landed'); };
    const base = 'translate(-50%, -50%)';
    const fly = label.animate?.([
      { transform: `${base} scale(1)` },
      { transform: `translate(calc(-50% + ${dx * 0.35}px), calc(-50% + ${Math.min(dy * 0.35, 0) - 90}px)) scale(1.15)`, offset: 0.4 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.42)` },
    ], { duration: 1050, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'forwards' });
    if (fly) fly.onfinish = land; else land();
  }, 1450);
}
