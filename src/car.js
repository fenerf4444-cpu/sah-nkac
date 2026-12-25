import * as THREE from 'three';
import { boxes, posts, near, solidAt } from './world.js';
import { shoreW, shoreE, BRIDGES } from './roads.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const GEARS = [0, 12, 22, 33, 44, 56, 75];

export class Body {
  constructor(o = {}) {
    Object.assign(this, { x: 0, z: 0, yaw: 0, vx: 0, vz: 0, w: 0, steer: 0, gear: 1, rpm: 0.15, nitro: 1, boost: false, slip: 0, ax: 0, ay: 0, hp: 100, shiftT: 0 }, o);
    this.spec = { top: 52, acc: 13.5, grip: 14.5, brake: 30, ...(o.spec || {}) };
  }
  get speed() { return Math.hypot(this.vx, this.vz); }
  get forward() { return this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw); }
  place(x, z, yaw) { Object.assign(this, { x, z, yaw, vx: 0, vz: 0, w: 0, steer: 0 }); }

  /* in: {throttle, brake, steer(-1..1, sağ +), hand, nitro} ; döner: çarpma şiddeti */
  step(dt, inp, wet = 0) {
    const S = this.spec, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = -fz, rz = fx;
    let vf = this.vx * fx + this.vz * fz, vl = this.vx * rx + this.vz * rz;
    const vf0 = vf, av = Math.abs(vf);
    this.boost = inp.nitro && this.nitro > 0.02 && inp.throttle > 0;
    this.nitro = clamp(this.nitro + (this.boost ? -0.28 : 0.025) * dt, 0, 1);
    const top = S.top * (this.boost ? 1.22 : 1) * (0.55 + 0.45 * clamp(this.hp / 60, 0, 1));
    this.shiftT = Math.max(0, this.shiftT - dt);
    if (inp.throttle > 0 && vf > -0.5) {
      const curve = 1 - Math.pow(clamp(av / top, 0, 1), 2.2);
      vf += inp.throttle * (S.acc * (this.boost ? 1.75 : 1)) * curve * (this.shiftT > 0 ? 0.35 : 1) * (1.15 - 0.05 * this.gear) * dt;
    }
    if (inp.brake > 0) {
      if (vf > 0.6) vf = Math.max(0, vf - S.brake * (1 - wet * 0.25) * inp.brake * dt);
      else vf = Math.max(-11, vf - 8 * inp.brake * dt);
    } else if (inp.throttle > 0 && vf < -0.5) vf = Math.min(0, vf + S.brake * dt);
    vf -= (vf * 0.012 + vf * av * 0.00035 + (inp.throttle ? 0 : Math.sign(vf) * 1.2)) * dt;
    if (!inp.throttle && !inp.brake && Math.abs(vf) < 0.3) vf = 0;
    if (av > top) vf = damp(vf, Math.sign(vf) * top, 1.5, dt);

    /* direksiyon: hızlı tepki, hıza duyarlı açı */
    this.steer = damp(this.steer, inp.steer, Math.abs(inp.steer) > Math.abs(this.steer) ? 11 : 15, dt);
    const lock = 0.62 / (1 + av / 19);
    let yawT = -vf * Math.tan(this.steer * lock) / 2.6;
    const gripG = S.grip * (1 - wet * 0.22) * (inp.hand ? 1.35 : 1);
    const maxW = gripG / Math.max(6, av);
    yawT = clamp(yawT, -maxW * 1.12, maxW * 1.12);
    if (inp.hand && av > 8) yawT *= 1.35;
    this.w = damp(this.w, yawT, inp.hand ? 5 : 10, dt);
    this.yaw = wrap(this.yaw + this.w * dt);

    /* yanal tutunma: el freninde ve sert gazda arka kayar */
    const sliding = Math.abs(vl) > 4.5;
    let k = inp.hand ? 1.3 : sliding ? 3.2 : 8.5;
    k *= 1 - wet * 0.3;
    let wx = fx * vf + rx * vl, wz = fz * vf + rz * vl;
    const nfx = Math.sin(this.yaw), nfz = Math.cos(this.yaw), nrx = -nfz, nrz = nfx;
    vf = wx * nfx + wz * nfz; vl = wx * nrx + wz * nrz;
    const before = Math.abs(vl);
    vl *= Math.exp(-k * dt);
    if (!inp.hand) vf += Math.sign(vf) * (before - Math.abs(vl)) * 0.45; /* drift çıkışında hız korunur */
    this.slip = Math.abs(vl) + (inp.brake > 0 && av > 15 ? 3 : 0);
    this.vx = nfx * vf + nrx * vl; this.vz = nfz * vf + nrz * vl;
    this.x += this.vx * dt; this.z += this.vz * dt;
    this.ax = damp(this.ax, (vf - vf0) / dt, 8, dt);
    this.ay = damp(this.ay, this.w * vf, 8, dt);

    const sp = Math.abs(vf);
    let g = this.gear;
    if (g < 6 && sp > GEARS[g] * (S.top / 56)) g++; else if (g > 1 && sp < GEARS[g - 1] * (S.top / 56) * 0.86) g--;
    if (g !== this.gear) { if (g > this.gear) this.shiftT = 0.14; this.gear = g; }
    const lo = GEARS[g - 1] * (S.top / 56), hi = GEARS[g] * (S.top / 56);
    this.rpm = damp(this.rpm, clamp(0.3 + 0.68 * (sp - lo) / (hi - lo), 0.14, 1) + (inp.throttle && sp < 2 ? 0.2 : 0), 14, dt);
    return this.collide();
  }

  collide() {
    let hit = 0;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    for (const off of [1.35, 0, -1.35]) {
      const cx = this.x + fx * off, cz = this.z + fz * off, R = 0.9;
      for (const o of near(cx, cz)) {
        let nx, nz, pen;
        if (o.r !== undefined) {
          const dx = cx - o.x, dz = cz - o.z, d = Math.hypot(dx, dz);
          pen = R + o.r - d; if (pen <= 0 || d < 1e-4) continue; nx = dx / d; nz = dz / d;
        } else {
          const dx = cx - o.x, dz = cz - o.z, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
          const qx = clamp(lx, -o.hw, o.hw), qz = clamp(lz, -o.hd, o.hd);
          let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
          if (d > 1e-4) { pen = R - d; if (pen <= 0) continue; ex /= d; ez /= d; }
          else if (o.hw - Math.abs(lx) < o.hd - Math.abs(lz)) { ex = Math.sign(lx) || 1; ez = 0; pen = o.hw - Math.abs(lx) + R; }
          else { ex = 0; ez = Math.sign(lz) || 1; pen = o.hd - Math.abs(lz) + R; }
          nx = ex * o.c + ez * o.s; nz = -ex * o.s + ez * o.c;
        }
        hit = Math.max(hit, this.bounce(nx, nz, pen, off));
      }
    }
    /* su kıyısı / köprü */
    const w = shoreW(this.z), e = shoreE(this.z);
    if (this.x > w - 1.5 && this.x < e + 1.5) {
      const bz = BRIDGES.find(b => Math.abs(this.z - b) < 12);
      if (bz !== undefined) { const d = this.z - bz; if (Math.abs(d) > 8.5) hit = Math.max(hit, this.bounce(0, -Math.sign(d), Math.abs(d) - 8.5, 0)); }
      else if (this.x < (w + e) / 2) hit = Math.max(hit, this.bounce(-1, 0, this.x - (w - 1.5), 0));
      else hit = Math.max(hit, this.bounce(1, 0, e + 1.5 - this.x, 0));
    }
    if (this.x < -940 || this.x > 1180) { hit = Math.max(hit, this.bounce(this.x < 0 ? 1 : -1, 0, 1, 0)); }
    if (Math.abs(this.z) > 720) hit = Math.max(hit, this.bounce(0, -Math.sign(this.z), Math.abs(this.z) - 720, 0));
    return hit;
  }
  bounce(nx, nz, pen, off) {
    this.x += nx * pen; this.z += nz * pen;
    const vn = this.vx * nx + this.vz * nz;
    if (vn >= 0) return 0;
    this.vx -= nx * vn * 1.25; this.vz -= nz * vn * 1.25;
    const scrape = 1 - Math.min(0.35, -vn * 0.015);
    this.vx *= scrape; this.vz *= scrape;
    this.w += clamp((Math.sin(this.yaw) * nz - Math.cos(this.yaw) * nx) * off * vn * 0.04, -1.2, 1.2);
    return -vn;
  }
}

/* araç görselini fiziğe bağla */
export function syncCar(m, b, dt) {
  m.root.position.set(b.x, 0, b.z); m.root.rotation.y = b.yaw;
  m.tilt.rotation.z = damp(m.tilt.rotation.z, clamp(-b.ay * 0.0042, -0.075, 0.075), 9, dt);
  m.tilt.rotation.x = damp(m.tilt.rotation.x, clamp(-b.ax * 0.0032, -0.055, 0.055), 9, dt);
  const roll = b.forward * dt / 0.33;
  for (const w of m.wheels) { w.spin.rotation.x += roll; if (w.front) w.hub.rotation.y = -b.steer * 0.52 / (1 + Math.abs(b.forward) / 40); }
}

/* Hızlandıkça geniş açı + geriye; yavaşlayınca yakın plan */
export class ChaseCam {
  constructor(cam) { this.cam = cam; this.mode = 0; this.yaw = 0; this.s = 0; this.shake = 0; this.fov = 55; this.p = new THREE.Vector3(); this.first = true; }
  reset() { this.first = true; }
  update(dt, b, t) {
    const v = b.speed, raw = clamp(v / 55, 0, 1.25);
    this.s = damp(this.s, raw, raw > this.s ? 2.4 : 3.6, dt);
    const s = this.s;
    let target = b.yaw;
    if (v > 5 && b.forward > 0) target = b.yaw + wrap(Math.atan2(b.vx, b.vz) - b.yaw) * 0.55;
    if (this.first) { this.yaw = target; this.s = raw; }
    this.yaw = wrap(this.yaw + wrap(target - this.yaw) * (1 - Math.exp(-5.5 * dt)));
    const brake = clamp(-b.ax / 30, 0, 1);
    const cfg = [{ d: [5.6, 7.7], h: [2.25, 2.6] }, { d: [7.4, 10], h: [3.3, 3.9] }, null][this.mode];
    let fov = 50 + 42 * Math.pow(s, 0.85) + (b.boost ? 9 : 0) - brake * 6;
    const port = this.cam.aspect < 1 ? (1 - this.cam.aspect) * 22 : 0;
    this.fov = damp(this.fov, fov, b.boost ? 6 : 4, dt);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    let px, py, pz, lx, ly, lz;
    if (cfg) {
      let d = cfg.d[0] + (cfg.d[1] - cfg.d[0]) * s - brake * 0.9 + (this.cam.aspect < 1 ? 1.2 : 0);
      const h = cfg.h[0] + (cfg.h[1] - cfg.h[0]) * s;
      for (let k = d; k > 2; k -= 0.6) if (solidAt(b.x - fx * k, b.z - fz * k, 0.3)) d = k - 0.6;
      d = Math.max(2.4, d);
      px = b.x - fx * d; pz = b.z - fz * d; py = h + (cfg.d[0] > d ? (cfg.d[0] - d) * 0.5 : 0);
      lx = b.x + fx * 3.2; lz = b.z + fz * 3.2; ly = 0.95;
    } else {
      const f = Math.sin(b.yaw), g = Math.cos(b.yaw);
      px = b.x + f * 0.55; pz = b.z + g * 0.55; py = 1.42; lx = b.x + f * 12; lz = b.z + g * 12; ly = 1.0;
    }
    this.shake = Math.max(0, this.shake - dt * 2.2);
    const q = this.shake * 0.35 + (b.boost ? 0.035 : 0) + Math.max(0, s - 0.55) * 0.045;
    px += (Math.sin(t * 47) + Math.sin(t * 31)) * q * 0.4; py += Math.sin(t * 53) * q * 0.5; pz += Math.cos(t * 41) * q * 0.4;
    if (this.first) { this.p.set(px, py, pz); this.first = false; }
    else if (cfg) { this.p.x = damp(this.p.x, px, 16, dt); this.p.z = damp(this.p.z, pz, 16, dt); this.p.y = damp(this.p.y, py, 8, dt); }
    else this.p.set(px, py, pz);
    /* hızda gerilik tabanlı gecikmeyi sınırla */
    const off = Math.hypot(this.p.x - px, this.p.z - pz);
    if (off > 1.1) { this.p.x = px + (this.p.x - px) * 1.1 / off; this.p.z = pz + (this.p.z - pz) * 1.1 / off; }
    this.cam.position.copy(this.p);
    this.cam.lookAt(lx, ly, lz);
    this.cam.rotateZ(clamp(b.ay * 0.0016, -0.05, 0.05));
    this.cam.fov = this.fov + port; this.cam.updateProjectionMatrix();
  }
}
