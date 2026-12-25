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

export function bindTouch() {
  for (const b of document.querySelectorAll('#touch button[data-k]')) {
    const k = b.dataset.k, up = () => { touchState[k] = false; b.classList.remove('down'); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); touchState[k] = true; b.classList.add('down'); });
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const zone = document.getElementById('steerZone'), knob = document.getElementById('knob');
  let id = null, x0 = 0;
  zone.addEventListener('pointerdown', e => {
    id = e.pointerId; x0 = e.clientX; zone.setPointerCapture(id);
    const r = zone.getBoundingClientRect(); knob.style.left = e.clientX - r.left + 'px'; knob.style.top = e.clientY - r.top + 'px'; knob.style.opacity = 1; knob.style.transform = '';
  });
  zone.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const R = 70; let d = e.clientX - x0;
    if (Math.abs(d) > R) { x0 = e.clientX - Math.sign(d) * R; d = Math.sign(d) * R; }
    const v = d / R; touchState.steer = Math.sign(v) * Math.pow(Math.abs(v), 1.25);
    knob.style.transform = `translateX(${d}px)`;
  });
  const end = e => { if (e.pointerId !== id) return; id = null; touchState.steer = 0; knob.style.opacity = 0; };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
}
export function releaseAll() { for (const k in keys) keys[k] = false; Object.assign(touchState, { gas: false, brake: false, left: false, right: false, hand: false, nitro: false, steer: 0 }); }

let padPrev = [];
export function read() {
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
  return out;
}
