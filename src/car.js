import * as THREE from 'three';
import { near, solidAt } from './world.js';
import { size } from './roads.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const GEARS = [0, 12, 22, 33, 44, 56, 75];

export class Body {
  constructor(o = {}) {
    Object.assign(this, { x: 0, z: 0, yaw: 0, vx: 0, vz: 0, w: 0, steer: 0, gear: 1, rpm: 0.15, nitro: 1, boost: false, slip: 0, ax: 0, ay: 0, hp: 100, shiftT: 0 }, o);
    this.spec = { top: 52, acc: 13.5, grip: 16.5, brake: 32, ...(o.spec || {}) };
  }
  get speed() { return Math.hypot(this.vx, this.vz); }
  get forward() { return this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw); }
  place(x, z, yaw) { Object.assign(this, { x, z, yaw, vx: 0, vz: 0, w: 0, steer: 0, drift: 0, flick: 0, kick: 0, calm: 0 }); }

  /* Drift: gidiş yönü (hız) ile burnun baktığı yön ayrıdır; aradaki açı göt atmadır.
     drift = dönüş yönü (+1 sol, -1 sağ). Direksiyon açıyı ve çizgiyi yönetir, gaz kaymayı sürdürür,
     ters direksiyonu basılı tutmak arkayı öbür yana savurur. */
  driftStep(dt, inp, wet) {
    const S = this.spec, d = this.drift;
    let V = this.speed;
    const path = Math.atan2(this.vx, this.vz);
    let beta = wrap(this.yaw - path);
    this.steer = damp(this.steer, inp.steer, 13, dt);
    const s = clamp(-this.steer * d, -1, 1); /* +1: viraja doğru, -1: ters kontra */
    const gas = inp.throttle > 0, hold = gas || inp.hand;

    this.flick = gas && s < -0.7 ? this.flick + dt : 0;
    if (this.flick > 0.32 && V > 11) { this.drift = -d; this.flick = 0; return this.driftStep(dt, inp, wet); }

    const target = hold && (inp.hand || Math.abs(s) > 0.14) ? d * (0.6 + 0.36 * s + (inp.hand ? 0.24 : 0) + wet * 0.12 + (this.boost ? 0.08 : 0)) : 0;
    const before = beta;
    beta = damp(beta, target, hold ? (inp.hand ? 5.5 : 3.6) : 3, dt);
    const turn = d * (S.grip * (1 - wet * 0.2) / Math.max(11, V)) * (hold ? clamp(0.72 + 0.62 * s + (inp.hand ? 0.18 : 0), 0.05, 1.5) : 0.35);
    const next = path + turn * dt;

    const top = S.top * (this.boost ? 1.22 : 1) * 0.86;
    if (gas) V += S.acc * (this.boost ? 1.6 : 1) * 0.55 * (1 - Math.pow(clamp(V / top, 0, 1), 2)) * dt;
    else V -= 3 * dt;
    V -= V * (0.02 + 0.15 * Math.abs(Math.sin(beta))) * dt;
    if (inp.hand) V -= 5.5 * dt;
    if (inp.brake > 0) V -= S.brake * 0.6 * dt;
    V = Math.max(0, V);

    const yaw = wrap(next + beta);
    this.w = damp(this.w, turn + (beta - before) / dt, 20, dt);
    this.yaw = yaw; this.vx = Math.sin(next) * V; this.vz = Math.cos(next) * V;

    this.calm = !inp.hand && Math.abs(beta) < 0.17 ? this.calm + dt : 0;
    if (V < 6.5 || inp.brake > 0 && !inp.hand && Math.abs(beta) < 0.3 || this.calm > (gas ? 0.3 : 0.05)) this.drift = 0;
  }


  /* in: {throttle, brake, steer(-1..1, sağ +), hand, nitro} ; döner: çarpma şiddeti */
  step(dt, inp, wet = 0) {
    const S = this.spec, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = -fz, rz = fx;
    let vf = this.vx * fx + this.vz * fz, vl = this.vx * rx + this.vz * rz;
    const vf0 = vf, av = Math.abs(vf);
    this.boost = inp.nitro && this.nitro > 0.02 && inp.throttle > 0;
    this.nitro = clamp(this.nitro + (this.boost ? -0.28 : 0.025) * dt, 0, 1);
    const top = S.top * (this.boost ? 1.22 : 1) * (0.55 + 0.45 * clamp(this.hp / 60, 0, 1));
    if (this.canDrift) {
      /* drifte giriş: el freni + direksiyon, ya da hızda gaz + tam direksiyon (güçle arkayı atma) */
      this.kick = inp.throttle > 0 && Math.abs(inp.steer) > 0.92 && vf > 19 ? this.kick + dt : 0;
      if (this.drift && (vf < -1 || Math.abs(wrap(this.yaw - Math.atan2(this.vx, this.vz))) > 1.75)) this.drift = 0;
      if (!this.drift && vf > 8 && Math.abs(inp.steer) > 0.18 && (inp.hand || this.kick > 0.3)) { this.drift = -Math.sign(inp.steer); this.calm = 0; this.flick = 0; }
      if (this.drift) {
        this.driftStep(dt, inp, wet);
        const f = this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw), l = -this.vx * Math.cos(this.yaw) + this.vz * Math.sin(this.yaw);
        return this.finish(dt, inp, vf0, f, l);
      }
    }
    this.shiftT = Math.max(0, this.shiftT - dt);
    if (inp.throttle > 0 && vf > -0.5) {
      const curve = 1 - Math.pow(clamp(av / top, 0, 1), 2.6);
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
    this.steer = damp(this.steer, inp.steer, Math.abs(inp.steer) > Math.abs(this.steer) ? 15 : 19, dt);
    const lock = 0.64 / (1 + av / 24);
    let yawT = -vf * Math.tan(this.steer * lock) / 2.6;
    const gripG = S.grip * (1 - wet * 0.22) * (inp.hand ? 1.35 : 1);
    const maxW = gripG / Math.max(6, av);
    yawT = clamp(yawT, -maxW * 1.12, maxW * 1.12);
    if (inp.hand && av > 8) yawT *= 1.35;
    this.w = damp(this.w, yawT, inp.hand ? 6 : 13, dt);
    this.yaw = wrap(this.yaw + this.w * dt);

    /* yanal tutunma: el freninde ve sert gazda arka kayar */
    const sliding = Math.abs(vl) > 4.5;
    let k = inp.hand ? 1.3 : sliding ? 3.6 : 10;
    k *= 1 - wet * 0.3;
    let wx = fx * vf + rx * vl, wz = fz * vf + rz * vl;
    const nfx = Math.sin(this.yaw), nfz = Math.cos(this.yaw), nrx = -nfz, nrz = nfx;
    vf = wx * nfx + wz * nfz; vl = wx * nrx + wz * nrz;
    const before = Math.abs(vl);
    vl *= Math.exp(-k * dt);
    if (!inp.hand) vf += Math.sign(vf) * (before - Math.abs(vl)) * 0.45; /* drift çıkışında hız korunur */
    this.vx = nfx * vf + nrx * vl; this.vz = nfz * vf + nrz * vl;
    return this.finish(dt, inp, vf0, vf, vl);
  }

  finish(dt, inp, vf0, vf, vl) {
    const S = this.spec;
    this.slip = Math.abs(vl) + (inp.brake > 0 && Math.abs(vf0) > 15 ? 3 : 0);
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
        if (o.seg) {
          const dx = cx - o.x1, dz = cz - o.z1, along = dx * o.dx + dz * o.dz, side = dx * o.nx + dz * o.nz;
          if (along > 0 && along < o.L) { if (side >= R || side < -1.4) continue; nx = o.nx; nz = o.nz; pen = R - side; }
          else {
            const ex = along <= 0 ? dx : dx - o.dx * o.L, ez = along <= 0 ? dz : dz - o.dz * o.L, d = Math.hypot(ex, ez);
            if (d >= R || d < 1e-4 || ex * o.nx + ez * o.nz < 0) continue; nx = ex / d; nz = ez / d; pen = R - d;
          }
        } else if (o.r !== undefined) {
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
    if (Math.abs(this.x) > size.x) hit = Math.max(hit, this.bounce(-Math.sign(this.x), 0, Math.abs(this.x) - size.x, 0));
    if (Math.abs(this.z) > size.z) hit = Math.max(hit, this.bounce(0, -Math.sign(this.z), Math.abs(this.z) - size.z, 0));
    return hit;
  }
  bounce(nx, nz, pen, off) {
    this.x += nx * pen; this.z += nz * pen;
    const vn = this.vx * nx + this.vz * nz;
    if (vn >= 0) return 0;
    if (-vn > (this.hitV || 0)) { /* darbe noktası, araç koordinatında */
      const f = Math.sin(this.yaw), g = Math.cos(this.yaw), dx = f * off - nx * 0.9, dz = g * off - nz * 0.9;
      this.hitV = -vn; this.hitAt = { x: -dx * g + dz * f, z: dx * f + dz * g };
    }
    this.vx -= nx * vn * 1.25; this.vz -= nz * vn * 1.25;
    const scrape = 1 - Math.min(0.22, -vn * 0.01);
    this.vx *= scrape; this.vz *= scrape;
    this.w += clamp((Math.sin(this.yaw) * nz - Math.cos(this.yaw) * nx) * off * vn * 0.04, -1.2, 1.2);
    return -vn;
  }
}

/* araç görselini fiziğe bağla */
export function syncCar(m, b, dt) {
  m.root.position.set(b.x, 0, b.z); m.root.rotation.y = b.yaw;
  m.tilt.rotation.z = damp(m.tilt.rotation.z, clamp(-b.ay * 0.0055, -0.095, 0.095), 9, dt);
  const v = Math.min(1, b.speed / 34);
  m.root.position.y = (Math.sin(b.x * 2.3 + b.z * 1.9) + Math.sin(b.x * 5.1 - b.z * 4.3) * 0.5) * 0.009 * v;
  m.tilt.rotation.x = damp(m.tilt.rotation.x, clamp(-b.ax * 0.0048, -0.085, 0.085), 8, dt);
  const roll = b.forward * dt / 0.33;
  for (const w of m.wheels) { w.spin.rotation.x += roll; if (w.front) w.hub.rotation.y = b.drift ? clamp(-wrap(b.yaw - Math.atan2(b.vx, b.vz)), -0.7, 0.7) : -b.steer * 0.52 / (1 + Math.abs(b.forward) / 40); }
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
    if (v > 5 && b.forward > 0) target = b.yaw + wrap(Math.atan2(b.vx, b.vz) - b.yaw) * (b.drift ? 0.74 : 0.55);
    if (this.first) { this.yaw = target; this.s = raw; }
    this.yaw = wrap(this.yaw + wrap(target - this.yaw) * (1 - Math.exp(-5.5 * dt)));
    const brake = clamp(-b.ax / 30, 0, 1);
    const cfg = [{ d: [5.5, 6.8], h: [2.2, 1.95] }, { d: [7.4, 9.4], h: [3.3, 3.2] }, null, null][this.mode];
    let fov = 50 + 47 * Math.pow(s, 0.8) + (b.boost ? 10 : 0) - brake * 7;
    const port = this.cam.aspect < 1 ? (1 - this.cam.aspect) * 22 : 0;
    this.fov = damp(this.fov, fov, b.boost ? 6 : 4, dt);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    let px, py, pz, lx, ly, lz;
    if (this.mode === 3) { /* helikopter çekimi: çatıların üstünden, yavaşça süzülerek */
      const a = this.yaw + Math.sin(t * 0.13) * 0.75, d = 30 + s * 16;
      px = b.x - Math.sin(a) * d; pz = b.z - Math.cos(a) * d; py = 52 + s * 14 + Math.sin(t * 0.7) * 1.2;
      lx = b.x + b.vx * 0.35; lz = b.z + b.vz * 0.35; ly = 0; fov = 46 + 14 * s; this.fov = damp(this.fov, fov, 8, dt);
    } else if (cfg) {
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
    const q = this.mode === 3 ? this.shake * 0.5 : this.shake * 0.35 + (b.boost ? 0.04 : 0) + Math.max(0, s - 0.35) * 0.055;
    px += (Math.sin(t * 47) + Math.sin(t * 31)) * q * 0.4; py += Math.sin(t * 53) * q * 0.5; pz += Math.cos(t * 41) * q * 0.4;
    if (this.first) { this.p.set(px, py, pz); this.first = false; }
    else if (this.mode === 3) { this.p.x = damp(this.p.x, px, 3, dt); this.p.y = damp(this.p.y, py, 3, dt); this.p.z = damp(this.p.z, pz, 3, dt); }
    else if (cfg) { this.p.x = damp(this.p.x, px, 16, dt); this.p.z = damp(this.p.z, pz, 16, dt); this.p.y = damp(this.p.y, py, 8, dt); }
    else this.p.set(px, py, pz);
    /* hızda gerilik tabanlı gecikmeyi sınırla */
    const off = Math.hypot(this.p.x - px, this.p.z - pz);
    if (off > 1.1 && this.mode !== 3) { this.p.x = px + (this.p.x - px) * 1.1 / off; this.p.z = pz + (this.p.z - pz) * 1.1 / off; }
    this.cam.position.copy(this.p);
    this.cam.lookAt(lx, ly, lz);
    if (this.mode !== 3) this.cam.rotateZ(clamp(b.ay * 0.0016, -0.05, 0.05));
    this.cam.fov = this.fov + port; this.cam.updateProjectionMatrix();
  }
}
