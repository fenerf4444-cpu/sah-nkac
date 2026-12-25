export const touchState = { gas: false, brake: false, left: false, right: false, hand: false, nitro: false, steer: 0 };
const keys = {};
export const actions = {};
const ACT = { KeyC: 'camera', KeyP: 'pause', Escape: 'pause', KeyH: 'horn', KeyR: 'reset', KeyM: 'power', KeyZ: 'prev', KeyX: 'next', KeyT: 'skip', KeyG: 'map', KeyV: 'rev' };
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  if (!e.repeat && ACT[e.code]) actions[ACT[e.code]]?.();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

/* Her parmak ayrı izlenir: gaz + fren + direksiyon + nitro aynı anda basılabilir,
   parmağı bir pedaldan ötekine kaydırınca pedal da değişir. */
const fingers = new Map();
function syncPedals() {
  for (const b of document.querySelectorAll('#touch button[data-k]')) {
    const on = [...fingers.values()].includes(b.dataset.k);
    touchState[b.dataset.k] = on; b.classList.toggle('down', on);
  }
}
/* click yerine pointerdown: başka parmak ekrandayken de çalışır */
export function tap(el, fn) {
  el.addEventListener('pointerdown', e => { e.preventDefault(); fn(e); });
  el.addEventListener('click', e => { if (!e.detail) fn(e); }); /* klavye */
}
export function bindTouch() {
  const pedal = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('#touch button[data-k]')?.dataset.k;
  const touch = document.getElementById('touch');
  touch.addEventListener('contextmenu', e => e.preventDefault());
  touch.addEventListener('pointerdown', e => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    e.preventDefault(); fingers.set(e.pointerId, b.dataset.k); syncPedals();
  });
  addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) return;
    const k = pedal(e); if (k && k !== fingers.get(e.pointerId)) { fingers.set(e.pointerId, k); syncPedals(); }
  });
  const lift = e => { if (fingers.delete(e.pointerId)) syncPedals(); };
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift);

  const zone = document.getElementById('steerZone'), knob = document.getElementById('knob');
  let id = null, x0 = 0;
  zone.addEventListener('pointerdown', e => {
    e.preventDefault(); id = e.pointerId; x0 = e.clientX;
    const r = zone.getBoundingClientRect(); knob.style.left = e.clientX - r.left + 'px'; knob.style.top = e.clientY - r.top + 'px'; knob.style.opacity = 1; knob.style.transform = '';
  });
  addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const R = 62; let d = e.clientX - x0;
    if (Math.abs(d) > R) { x0 = e.clientX - Math.sign(d) * R; d = Math.sign(d) * R; }
    const v = Math.abs(d) < 4 ? 0 : d / R; touchState.steer = Math.sign(v) * Math.pow(Math.abs(v), 1.15);
    knob.style.transform = `translateX(${d}px)`;
  });
  const end = e => { if (e.pointerId !== id) return; id = null; touchState.steer = 0; knob.style.opacity = 0; };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
}
export function releaseAll() { fingers.clear(); document.querySelectorAll('#touch button.down').forEach(b => b.classList.remove('down')); for (const k in keys) keys[k] = false; Object.assign(touchState, { gas: false, brake: false, left: false, right: false, hand: false, nitro: false, steer: 0 }); }

let padPrev = [];
export function read(autoGas = false) {
  const t = touchState;
  const out = {
    throttle: keys.KeyW || keys.ArrowUp || t.gas ? 1 : 0,
    brake: keys.KeyS || keys.ArrowDown || t.brake ? 1 : 0,
    steer: (keys.KeyD || keys.ArrowRight || t.right ? 1 : 0) - (keys.KeyA || keys.ArrowLeft || t.left ? 1 : 0) || t.steer,
    hand: !!(keys.Space || t.hand),
    nitro: !!(keys.ShiftLeft || keys.ShiftRight || keys.KeyN || t.nitro),
  };
  const p = [...(navigator.getGamepads?.() || [])].find(Boolean);
  if (p) {
    const x = p.axes[0]; if (Math.abs(x) > 0.1) out.steer = Math.sign(x) * ((Math.abs(x) - 0.1) / 0.9) ** 1.4;
    out.throttle = Math.max(out.throttle, p.buttons[7]?.value || 0); out.brake = Math.max(out.brake, p.buttons[6]?.value || 0);
    out.hand ||= p.buttons[0]?.pressed; out.nitro ||= p.buttons[1]?.pressed;
    for (const [i, a] of [[3, 'camera'], [8, 'rev'], [9, 'pause'], [4, 'prev'], [5, 'next'], [2, 'horn']]) if (p.buttons[i]?.pressed && !padPrev[i]) actions[a]?.();
    padPrev = p.buttons.map(b => b.pressed);
  }
  if (autoGas && !out.brake) out.throttle = 1;
  return out;
}
