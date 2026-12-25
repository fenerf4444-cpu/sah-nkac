/* Sokak hayatı: yürüyen yayalar ve lastik izleri. */
import * as THREE from 'three';
import { edgesNear, pointOn } from './roads.js';
import { solidAt } from './world.js';
import { scene } from './gfx.js';

export class People {
  constructor(n) {
    const mat = () => new THREE.MeshStandardMaterial({ roughness: 0.85 });
    const mk = geo => { const m = new THREE.InstancedMesh(geo, mat(), n); m.frustumCulled = false; scene.add(m); return m; };
    this.torso = mk(new THREE.CapsuleGeometry(0.19, 0.42, 4, 10).scale(1, 1, 0.65));
    this.head = mk(new THREE.SphereGeometry(0.125, 12, 10));
    this.hair = mk(new THREE.SphereGeometry(0.14, 12, 8, 0, 6.3, 0, 1.6).rotateX(-0.5));
    this.legs = [mk(new THREE.CapsuleGeometry(0.08, 0.66, 3, 8).translate(0, -0.41, 0)), mk(new THREE.CapsuleGeometry(0.08, 0.66, 3, 8).translate(0, -0.41, 0))];
    this.arms = [mk(new THREE.CapsuleGeometry(0.055, 0.48, 3, 8).translate(0, -0.29, 0)), mk(new THREE.CapsuleGeometry(0.055, 0.48, 3, 8).translate(0, -0.29, 0))];
    const c = new THREE.Color(), pick = a => a[Math.floor(Math.random() * a.length)];
    this.list = Array.from({ length: n }, (_, i) => {
      const shirt = pick([0x2b3a55, 0x8c2f2f, 0xd8d2c4, 0x35603f, 0x222226, 0xc58a2a, 0x5c4a72, 0x3f7f9c]);
      const pants = pick([0x20242c, 0x2d3b52, 0x4a4036, 0x111114]), skin = pick([0xd9a783, 0xc08a66, 0xa9744f, 0xe2b896]);
      this.torso.setColorAt(i, c.set(shirt)); this.arms.forEach(a => a.setColorAt(i, c.set(shirt)));
      this.legs.forEach(a => a.setColorAt(i, c.set(pants))); this.head.setColorAt(i, c.set(skin)); this.hair.setColorAt(i, c.set(pick([0x15100c, 0x3a2617, 0x6b6560, 0x0c0b0b])));
      return { e: null, x: 0, z: 0, jx: 0, jz: 0, s: 0, phase: Math.random() * 7, size: 0.92 + Math.random() * 0.14 };
    });
    this.o = new THREE.Object3D();
  }
  spawn(p, px, pz) {
    const list = edgesNear(px, pz, 100).filter(e => e.walk >= 1.2);
    for (let i = 0; i < 8 && list.length; i++) {
      const e = list[Math.floor(Math.random() * list.length)], s = 10 + Math.random() * Math.max(1, e.len - 20), q = pointOn(e, s);
      const d = Math.hypot(q.x - px, q.z - pz);
      if (d > 120 || (p.e && d < 45)) continue;
      Object.assign(p, { e, s, side: Math.random() < 0.5 ? 1 : -1, off: e.w / 2 + 0.35 + Math.random() * Math.max(0.2, e.walk - 0.8), dir: Math.random() < 0.5 ? 1 : -1, v: 0.8 + Math.random() * 0.8, jx: 0, jz: 0 });
      return;
    }
  }
  update(dt, t, player) {
    const o = this.o;
    this.list.forEach((p, i) => {
      if (!p.e || Math.hypot(p.x - player.x, p.z - player.z) > 140) this.spawn(p, player.x, player.z);
      if (!p.e) return;
      p.s += p.v * p.dir * dt;
      if (p.s < 8 || p.s > p.e.len - 8) p.dir *= -1;
      const q = pointOn(p.e, p.s), off = p.off * p.side;
      p.x = q.x - q.dz * off; p.z = q.z + q.dx * off;
      /* yaklaşan aracı görür, yolundan yana doğru kendisi kaçar */
      const x = p.x + p.jx, z = p.z + p.jz, dx = x - player.x, dz = z - player.z, d = Math.hypot(dx, dz), v = player.speed;
      if (v > 3) {
        const ux = player.vx / v, uz = player.vz / v, along = dx * ux + dz * uz, perp = dx * uz - dz * ux;
        if (along > -2 && along < 7 + v * 1.3 && Math.abs(perp) < 3.4) {
          if (!p.flee) p.way = Math.sign(perp) || p.side;
          p.flee = 0.7;
        }
      }
      if (p.flee > 0) {
        p.flee -= dt;
        const ux = player.vx / (v || 1), uz = player.vz / (v || 1), pace = (d < 9 ? 9 : 5.5) * dt;
        let ex = uz * p.way, ez = -ux * p.way;
        if (solidAt(x + ex * 1.2, z + ez * 1.2)) { p.way = -p.way; ex = -ex; ez = -ez; } /* duvar varsa öbür yana */
        if (!solidAt(x + ex * pace, z + ez * pace)) { p.jx += ex * pace; p.jz += ez * pace; p.fa = Math.atan2(ex, ez); }
      } else { p.jx *= Math.exp(-0.5 * dt); p.jz *= Math.exp(-0.5 * dt); }
      if (d < 1.9 && d > 0.01) { p.jx += dx / d * (1.9 - d); p.jz += dz / d * (1.9 - d); } /* araç asla içinden geçmez */
      p.x += p.jx; p.z += p.jz;
      const run = p.flee > 0, hidden = solidAt(p.x, p.z);
      const a = run ? p.fa ?? 0 : Math.atan2(q.dx * p.dir, q.dz * p.dir), sw = Math.sin(t * (run ? 14 : p.v * 5) + p.phase) * (run ? 1.1 : 0.5), k = hidden ? 0 : p.size;
      const rx = Math.cos(a), rz = -Math.sin(a), y = 0.02;
      const put = (mesh, side, h, rotX) => { o.position.set(p.x + rx * side * k, y + h * k, p.z + rz * side * k); o.rotation.set(rotX, a, 0, 'YXZ'); o.scale.setScalar(k); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); };
      put(this.torso, 0, 1.17, 0); put(this.head, 0, 1.66, 0); put(this.hair, 0, 1.68, 0);
      put(this.legs[0], 0.1, 0.83, sw); put(this.legs[1], -0.1, 0.83, -sw);
      put(this.arms[0], 0.27, 1.42, run ? -2.3 + sw * 0.4 : -sw * 0.8); put(this.arms[1], -0.27, 1.42, run ? -2.3 - sw * 0.4 : sw * 0.8);
    });
    for (const m of [this.torso, this.head, this.hair, ...this.legs, ...this.arms]) m.instanceMatrix.needsUpdate = true;
  }
}

export class Skids {
  constructor(n = 700) {
    this.n = n; this.i = 0; this.prev = null;
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -9 }), n);
    this.mesh.frustumCulled = false; scene.add(this.mesh); this.o = new THREE.Object3D(); this.clear();
  }
  clear() { this.o.scale.setScalar(0); this.o.updateMatrix(); for (let i = 0; i < this.n; i++) this.mesh.setMatrixAt(i, this.o.matrix); this.mesh.instanceMatrix.needsUpdate = true; this.prev = null; }
  update(b, inp) {
    const on = b.speed > 6 && (b.slip > 4.2 || (inp.hand && b.speed > 9));
    const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
    const now = [-0.74, 0.74].map(s => ({ x: b.x - fx * 1.28 - fz * s, z: b.z - fz * 1.28 + fx * s }));
    if (on && this.prev) now.forEach((p, k) => {
      const q = this.prev[k], dx = p.x - q.x, dz = p.z - q.z, L = Math.hypot(dx, dz);
      if (L < 0.05 || L > 4) return;
      const o = this.o; o.position.set((p.x + q.x) / 2, 0.065, (p.z + q.z) / 2); o.rotation.set(0, Math.atan2(dx, dz), 0); o.scale.set(1, 1, L + 0.05); o.updateMatrix();
      this.mesh.setMatrixAt(this.i, o.matrix); this.i = (this.i + 1) % this.n; this.mesh.instanceMatrix.needsUpdate = true;
    });
    if (!on) this.prev = null; else if (!this.prev || Math.hypot(now[0].x - this.prev[0].x, now[0].z - this.prev[0].z) > 0.6) this.prev = now;
  }
}
