import * as THREE from 'three';
import { makeCar, withLOD } from './carmodel.js';
import { Body, clamp, wrap, syncCar, damp } from './car.js';
import { edges, nodes, pointOn, nearestNode, path, nearestRoad, edgesNear } from './roads.js';
import { sight, addBox, solidAt, signals, signalGreen } from './world.js';
import { scene } from './gfx.js';

/* ---------- sivil trafik ---------- */
const COLORS = [0x2e5e8c, 0xd9d4c7, 0x39473a, 0x9a3b2f, 0x1d1f24, 0xc7a13a, 0x6f7a82, 0x2f6f66];
export class Traffic {
  constructor(count) {
    this.cars = [];
    for (let i = 0; i < count; i++) {
      const kind = ['sedan', 'hatch', 'suv', 'sedan', 'van', 'hatch', 'classic'][i % 7], taxi = i % 7 === 3;
      const m = withLOD(makeCar({ kind, taxi, color: taxi ? 0xf2bf10 : kind === 'van' ? 0xe8b51a : COLORS[i % COLORS.length], plateText: `34 ${'ABCDEKLMNP'[i % 10]}${'TRSYZ'[i % 5]} ${100 + i * 37 % 900}` }));
      m.root.visible = false; scene.add(m.root);
      this.cars.push({ m, alive: false, x: 0, z: 0, yaw: 0, v: 0, hit: 0, hx: 0, hz: 0, hw: 0, passed: true });
    }
  }
  spawn(c, px, pz, minD) {
    const list = edgesNear(px, pz, 220);
    for (let tries = 0; tries < 12 && list.length; tries++) {
      const e = list[Math.floor(Math.random() * list.length)], s = Math.random() * e.len, p = pointOn(e, s);
      const d = Math.hypot(p.x - px, p.z - pz);
      if (d < minD || d > 260 || this.cars.some(o => o.alive && Math.hypot(o.x - p.x, o.z - p.z) < 14)) continue;
      c.e = e; c.dir = e.one || (Math.random() < 0.5 ? 1 : -1); c.s = s; c.v = e.speed * 0.7; c.alive = true; c.hit = 0; c.lane = e.lanes > 1 ? Math.floor(Math.random() * 2) : 0;
      this.pose(c, 0, true); c.m.root.visible = true; return;
    }
  }
  pose(c, dt, snap) {
    const e = c.e, s = c.dir > 0 ? c.s : e.len - c.s, p = pointOn(e, s), dx = p.dx * c.dir, dz = p.dz * c.dir;
    const off = e.lanes > 1 ? e.w * (c.lane ? 0.37 : 0.13) : e.w * 0.24;
    const tx = p.x - dz * off, tz = p.z + dx * off, ty = Math.atan2(dx, dz);
    if (snap) { c.x = tx; c.z = tz; c.yaw = ty; }
    else { c.x = damp(c.x, tx, 7, dt); c.z = damp(c.z, tz, 7, dt); c.yaw = wrap(c.yaw + wrap(ty - c.yaw) * (1 - Math.exp(-7 * dt))); }
  }
  update(dt, player, others, events) {
    for (const c of this.cars) {
      if (!c.alive) { this.spawn(c, player.x, player.z, 70); continue; }
      const dp = Math.hypot(c.x - player.x, c.z - player.z);
      if (dp > 300) { c.alive = false; c.m.root.visible = false; continue; }
      if (c.hit > 0) {
        c.x += c.hx * dt; c.z += c.hz * dt; c.yaw += c.hw * dt; c.hx *= Math.exp(-1.8 * dt); c.hz *= Math.exp(-1.8 * dt); c.hw *= Math.exp(-2 * dt);
        if (solidAt(c.x, c.z, 0.8)) { c.x -= c.hx * dt * 2; c.z -= c.hz * dt * 2; c.hx *= -0.3; c.hz *= -0.3; }
        if ((c.hit += dt) > 9 && dp > 90) { c.alive = false; c.m.root.visible = false; }
      } else {
        const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
        let target = c.e.speed * 0.75;
        for (const o of [...this.cars, player, ...others]) {
          if (o === c || o.alive === false) continue;
          const dx = o.x - c.x, dz = o.z - c.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * -fz + dz * fx);
          if (ahead > 0 && ahead < 8 + c.v && side < 2) target = Math.min(target, Math.max(0, (ahead - 7) * 0.8));
        }
        /* kırmızı ışık */
        const end = c.dir > 0 ? c.e.b : c.e.a, left = c.e.len - c.s;
        if (signals.has(end) && left > 9 && left < 17 && !signalGreen(Math.abs(fx) > Math.abs(fz))) target = 0;
        c.v = damp(c.v, target, target < c.v ? 4 : 1, dt);
        c.s += c.v * dt;
        if (c.s >= c.e.len) {
          const n = c.dir > 0 ? c.e.b : c.e.a, all = nodes[n].adj.filter(e => e !== c.e), legal = all.filter(e => !e.one || (e.one > 0 ? e.a : e.b) === n), opts = legal.length ? legal : all;
          const e = opts.length ? opts[Math.floor(Math.random() * opts.length)] : c.e;
          c.dir = e.a === n ? 1 : -1; c.s -= c.e.len; c.e = e; if (e.lanes < 2) c.lane = 0;
        }
        this.pose(c, dt, false);
      }
      /* oyuncu ile temas / makas */
      const dx = player.x - c.x, dz = player.z - c.z, d = Math.hypot(dx, dz);
      if (d < 4.6) {
        const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), a = dx * fx + dz * fz, l = dx * -fz + dz * fx;
        const pf = Math.abs(Math.sin(player.yaw) * fx + Math.cos(player.yaw) * fz);
        const lenR = 1.95 * pf + 1.0 * (1 - pf) + 2.1, widR = 0.85 * pf + 2.1 * (1 - pf) + 0.85;
        if (Math.abs(a) < lenR && Math.abs(l) < widR) {
          const nx = dx / (d || 1), nz = dz / (d || 1);
          const rvx = player.vx - (c.hit ? c.hx : fx * c.v), rvz = player.vz - (c.hit ? c.hz : fz * c.v);
          const vn = rvx * nx + rvz * nz;
          const pen = Math.min(widR - Math.abs(l), lenR - Math.abs(a), 0.6);
          player.x += nx * pen * 0.6; player.z += nz * pen * 0.6; c.x -= nx * pen * 0.4; c.z -= nz * pen * 0.4;
          if (vn < 0) {
            player.vx -= nx * vn * 0.55; player.vz -= nz * vn * 0.55;
            const push = -vn * 0.9;
            c.hx = fx * c.v - nx * push; c.hz = fz * c.v - nz * push; c.hw = (Math.random() - 0.5) * push * 0.4; c.hit = c.hit || 0.01;
            events.crash(-vn, c);
          }
          c.passed = true;
        }
      }
      if (d < 3.6 && !c.hit && player.speed > 19 && !c.passed) { c.passed = true; events.nearMiss(player.speed); }
      else if (d > 9) c.passed = false;
      c.m.root.position.set(c.x, 0, c.z); c.m.root.rotation.y = c.yaw;
      for (const w of c.m.wheels) w.spin.rotation.x += c.v * dt / 0.33;
    }
  }
  clear() { for (const c of this.cars) { c.alive = false; c.m.root.visible = false; } }
}

/* park etmiş araçlar */
export function parkedCars(n, around, plate = '34') {
  const protos = [0x7d8a91, 0x8b2e2a, 0xe1ddd2, 0x27405e, 0x4d5c3c].map((color, i) => withLOD(makeCar({ kind: ['sedan', 'hatch', 'suv', 'classic', 'hatch'][i], color, plateText: `${plate} PK ${210 + i}` })));
  let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const all = edges.filter(e => e.type === 'sokak' && e.len > 40), close = all.filter(e => around.some(p => Math.hypot(e.pts[0].x - p.x, e.pts[0].z - p.z) < 260)), list = close.length > 20 ? close : all;
  for (let i = 0; i < n; i++) {
    const e = list[Math.floor(R() * list.length)], s = 14 + R() * Math.max(1, e.len - 28), p = pointOn(e, s), side = R() < 0.5 ? 1 : -1;
    const off = side * (e.w / 2 - 0.2), x = p.x - p.dz * off, z = p.z + p.dx * off, yaw = Math.atan2(p.dx * side, p.dz * side);
    const root = protos[i % protos.length].root.clone(true);
    root.position.set(x, 0.0, z); root.rotation.y = yaw; scene.add(root);
    addBox(x, z, 0.85, 2.15, yaw, { low: true });
  }
}

/* ---------- polis ---------- */
export class Police {
  constructor(count = 8) {
    this.units = [];
    for (let i = 0; i < count; i++) {
      const m = makeCar({ kind: i % 4 === 3 ? 'suv' : 'sedan', police: true }); m.root.visible = false; scene.add(m.root);
      const b = new Body({ spec: { top: 48, acc: 14, grip: 17 } });
      this.units.push({ m, b, alive: false, path: null, repath: 0, stuck: 0, rev: 0 });
    }
    this.blocks = [];
    /* helikopter */
    const h = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x1b2b4a, metalness: 0.6, roughness: 0.35 });
    const bodyG = new THREE.Mesh(new THREE.SphereGeometry(1.5, 20, 14), dark); bodyG.scale.set(1, 0.85, 1.8); h.add(bodyG);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 5), dark); tail.position.z = -4.3; h.add(tail);
    this.rotor = new THREE.Mesh(new THREE.BoxGeometry(11, 0.05, 0.35), dark); this.rotor.position.y = 1.55; h.add(this.rotor);
    this.spot = new THREE.SpotLight(0xe8f0ff, 3500, 90, 0.2, 0.5, 1.6); h.add(this.spot, this.spot.target);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(7, 34, 28, 1, true).translate(0, -17, 0), new THREE.MeshBasicMaterial({ color: 0xbfd2ff, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    h.add(cone); h.visible = false; scene.add(h); this.heli = h; this.hx = 0; this.hz = 0;
    this.level = 0; this.blockT = 6; this.seen = false; this.evade = 0; this.bust = 0; this.nearest = 999; this.lastSeen = { x: 0, z: 0 };
  }
  setLevel(n) {
    n = clamp(Math.round(n), 0, 5);
    if (n > this.level) this.evade = 0;
    this.level = n;
  }
  clear() {
    this.level = 0; this.evade = 0; this.bust = 0; this.seen = false; this.nearest = 999;
    for (const u of this.units) { u.alive = false; u.block = 0; u.m.root.visible = false; }
    this.heli.visible = false; this.spot.intensity = 0;
  }
  spawn(u, p) {
    const ahead = { x: p.x + p.vx * 3, z: p.z + p.vz * 3 };
    for (let t = 0; t < 30; t++) {
      const pool = edgesNear(ahead.x, ahead.z, 200), pe = pool[Math.floor(Math.random() * pool.length)]; if (!pe) continue;
      const n = nodes[pe.a];
      const d = Math.hypot(n.x - ahead.x, n.z - ahead.z), dp = Math.hypot(n.x - p.x, n.z - p.z);
      if (d > 230 || dp < 80 || (dp < 140 && sight(n.x, n.z, p.x, p.z)) || this.units.some(o => o.alive && Math.hypot(o.b.x - n.x, o.b.z - n.z) < 8)) continue;
      u.b.place(n.x, n.z, Math.atan2(p.x - n.x, p.z - n.z)); u.b.hp = 100; u.alive = true; u.m.root.visible = true; u.path = null; u.stuck = 0; u.rev = 0;
      const v = 14; u.b.vx = Math.sin(u.b.yaw) * v; u.b.vz = Math.cos(u.b.yaw) * v;
      return;
    }
  }
  roadblock(p, events) {
    const fx = p.vx / (p.speed || 1), fz = p.vz / (p.speed || 1);
    const n = nodes.map(n => ({ n, d: Math.hypot(n.x - p.x, n.z - p.z), a: ((n.x - p.x) * fx + (n.z - p.z) * fz) })).filter(o => o.d > 90 && o.d < 210 && o.a > o.d * 0.8).sort((a, b) => a.d - b.d)[0];
    if (!n) return;
    const e = n.n.adj[0], i = nodes[e.a] === n.n ? e.a : e.b;
    const best = nodes[i].adj.reduce((m, e) => { const q = pointOn(e, e.a === i ? 20 : e.len - 20), c = Math.abs(q.dx * fx + q.dz * fz); return c > m.c ? { e, c, q } : m; }, { c: -1 });
    if (!best.e) return;
    const q = best.q, free = this.units.filter(u => !u.alive).slice(0, 2);
    free.forEach((u, k) => {
      const off = (k ? 1 : -1) * best.e.w * 0.24;
      u.b.place(q.x - q.dz * off, q.z + q.dx * off, Math.atan2(q.dx, q.dz) + 1.45);
      u.alive = true; u.block = 14; u.m.root.visible = true;
    });
    if (free.length) events.roadblock();
  }
  update(dt, p, t, events, wet) {
    const want = [0, 1, 2, 3, 4, 6][this.level];
    let alive = 0, seen = false, nearest = 999;
    for (const u of this.units) {
      if (!u.alive) continue;
      alive++;
      const b = u.b, d = Math.hypot(p.x - b.x, p.z - b.z);
      if (u.block > 0) {
        u.block -= dt;
        const dx = p.x - b.x, dz = p.z - b.z, q = Math.hypot(dx, dz);
        if (q < 2.8 && q > 0.01) {
          const nx = dx / q, nz = dz / q, vn = p.vx * nx + p.vz * nz;
          p.x += nx * (2.8 - q); p.z += nz * (2.8 - q);
          if (vn < 0) { p.vx -= nx * vn * 1.15; p.vz -= nz * vn * 1.15; b.x += nx * vn * 0.04; b.z += nz * vn * 0.04; if (-vn > 3) events.crash(-vn, null, true); }
        }
        if (u.block <= 0 || d > 260 || !this.level) { u.block = 0; u.alive = false; u.m.root.visible = false; continue; }
        if (d < 130) seen = seen || sight(b.x, b.z, p.x, p.z);
        syncCar(u.m, b, dt);
        const f = Math.sin(t * 14 + u.block) > 0;
        u.m.bar[0].emissiveIntensity = f ? 2.8 : 0.15; u.m.bar[1].emissiveIntensity = f ? 0.15 : 2.8;
        continue;
      }
      nearest = Math.min(nearest, d);
      if (d > 330 || (!this.level && d > 70)) { u.alive = false; u.m.root.visible = false; continue; }
      const los = d < 130 && sight(b.x, b.z, p.x, p.z);
      if (los && this.level) seen = true;
      let tx, tz;
      if (los && d < 75) { const lead = clamp(d / 45, 0, 1.1); tx = p.x + p.vx * lead; tz = p.z + p.vz * lead; u.path = null; }
      else {
        const goal = seen || this.seen ? p : this.lastSeen;
        u.repath -= dt;
        if (!u.path || u.repath <= 0) { u.path = path(nearestNode(b.x, b.z), nearestNode(goal.x, goal.z)); u.repath = 2.5; if (u.path.length > 1) { const a = nodes[u.path[0]], c = nodes[u.path[1]]; if ((c.x - a.x) * (b.x - a.x) + (c.z - a.z) * (b.z - a.z) > 0) u.path.shift(); } }
        while (u.path.length && Math.hypot(nodes[u.path[0]].x - b.x, nodes[u.path[0]].z - b.z) < 16) u.path.shift();
        const nx = u.path.length ? nodes[u.path[0]] : goal;
        /* kıvrımlı yolu izle */
        const r = nearestRoad(b.x, b.z), e = r.e;
        const toB = nodes[e.b] === nx, toA = nodes[e.a] === nx;
        if ((toA || toB) && r.d < e.w) { const q = pointOn(e, r.s + (toB ? 16 : -16)); tx = q.x; tz = q.z; } else { tx = nx.x; tz = nx.z; }
      }
      const diff = wrap(Math.atan2(tx - b.x, tz - b.z) - b.yaw);
      const base = (25 + this.level * 4.2) * (this.ease || 1);
      const vmax = !this.level ? 12 : Math.abs(diff) > 0.9 ? 13 : Math.abs(diff) > 0.4 ? 24 : base + (d > 90 ? 8 : 0);
      const inp = { steer: clamp(-diff * 2.4, -1, 1), throttle: b.forward < vmax ? 1 : 0, brake: b.forward > vmax + 5 ? 1 : 0, hand: false, nitro: false };
      if (this.bust > 0.4 && d < 7) { inp.throttle = 0; inp.brake = 1; }
      if (u.rev > 0) { u.rev -= dt; inp.throttle = 0; inp.brake = 1; inp.steer = -inp.steer; }
      else if (b.speed < 2 && d > 9) { if ((u.stuck += dt) > 1.2) { u.rev = 1.1; u.stuck = 0; } } else u.stuck = 0;
      b.step(dt, inp, wet);
      /* diğer polislerden ayrıl */
      for (const o of this.units) if (o !== u && o.alive) { const dx = b.x - o.b.x, dz = b.z - o.b.z, q = Math.hypot(dx, dz); if (q < 2.8 && q > 0.01) { b.x += dx / q * (2.8 - q) * 0.5; b.z += dz / q * (2.8 - q) * 0.5; } }
      /* oyuncuya çarpma */
      const dx = p.x - b.x, dz = p.z - b.z, q = Math.hypot(dx, dz);
      if (q < 2.7 && q > 0.01) {
        const nx = dx / q, nz = dz / q, vn = (p.vx - b.vx) * nx + (p.vz - b.vz) * nz;
        p.x += nx * (2.7 - q) * 0.45; p.z += nz * (2.7 - q) * 0.45; b.x -= nx * (2.7 - q) * 0.55; b.z -= nz * (2.7 - q) * 0.55;
        if (vn < 0) { p.vx -= nx * vn * 0.6; p.vz -= nz * vn * 0.6; b.vx += nx * vn * 0.6; b.vz += nz * vn * 0.6; if (-vn > 3) events.crash(-vn, null, true); }
      }
      syncCar(u.m, b, dt);
      const on = Math.sin(t * 14 + alive) > 0;
      u.m.bar[0].emissiveIntensity = on ? 2.8 : 0.15; u.m.bar[1].emissiveIntensity = on ? 0.15 : 2.8;
    }
    if (this.level >= 3 && p.speed > 12 && (this.blockT -= dt) <= 0) { this.blockT = 17 - this.level * 1.5; this.roadblock(p, events); }
    if (alive < want) { const u = this.units.find(u => !u.alive); if (u) this.spawn(u, p); }
    this.seen = seen; this.nearest = nearest;
    if (seen) this.lastSeen = { x: p.x, z: p.z };

    const heliOn = this.level >= 4;
    this.heli.visible = heliOn; this.spot.intensity = heliOn ? 3500 : 0;
    if (heliOn) {
      if (!this.wasHeli) { this.hx = p.x + 60; this.hz = p.z + 60; }
      this.hx = damp(this.hx, p.x + Math.sin(t * 0.5) * 9 - 8, 0.9, dt); this.hz = damp(this.hz, p.z + Math.cos(t * 0.4) * 9 - 8, 0.9, dt);
      this.heli.position.set(this.hx, 30, this.hz);
      this.heli.rotation.y = Math.atan2(p.x - this.hx, p.z - this.hz);
      this.rotor.rotation.y += dt * 28;
      const local = this.heli.worldToLocal(new THREE.Vector3(p.x, 0, p.z));
      this.spot.target.position.copy(local);
      this.heli.children.at(-1).quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), local.normalize());
      if (Math.hypot(this.hx - p.x, this.hz - p.z) < 45) { this.seen = seen = true; this.lastSeen = { x: p.x, z: p.z }; }
    }
    this.wasHeli = heliOn;

    if (!this.level) { this.bust = 0; this.evade = 0; return; }
    const close = nearest < 8.5 && p.speed < 4.5;
    this.bust = clamp(this.bust + (close ? dt / 3 * (this.bustK || 1) : -dt / 2), 0, 1);
    if (this.bust >= 1) { events.busted(); return; }
    const need = 6 + this.level * 2;
    this.evade = seen ? Math.max(0, this.evade - dt * 2) : this.evade + dt;
    if (this.evade >= need) { this.level = 0; this.evade = 0; events.escaped(); }
  }
  get evadeRatio() { return this.level ? this.evade / (6 + this.level * 2) : 0; }
}
