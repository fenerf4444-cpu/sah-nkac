/* Lastik dumanı, kıvılcım, egzoz alevi ve arabada gerçek zamanlı yansıma. */
import * as THREE from 'three';
import { scene, renderer, canvasTex } from './gfx.js';

const soft = () => canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });

class Puffs {
  constructor(n, color, additive, tex) {
    this.items = Array.from({ length: n }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, opacity: 0, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
      s.visible = false; scene.add(s); return { s, life: 0, max: 1, v: new THREE.Vector3(), size: 1, grow: 0, a: 1, g: 0 };
    });
    this.i = 0;
  }
  emit(x, y, z, vx, vy, vz, life, size, grow, a, gravity = 0) {
    const p = this.items[this.i = (this.i + 1) % this.items.length];
    p.s.position.set(x, y, z); p.v.set(vx, vy, vz); Object.assign(p, { life, max: life, size, grow, a, g: gravity }); p.s.visible = true;
  }
  update(dt) {
    for (const p of this.items) {
      if (p.life <= 0) continue;
      if ((p.life -= dt) <= 0) { p.s.visible = false; continue; }
      p.v.y -= p.g * dt; p.s.position.addScaledVector(p.v, dt);
      if (p.s.position.y < 0.05) { p.s.position.y = 0.05; p.v.y *= -0.4; }
      const k = p.life / p.max;
      p.s.material.opacity = p.a * k; p.s.scale.setScalar(p.size + p.grow * (1 - k));
    }
  }
  clear() { for (const p of this.items) { p.life = 0; p.s.visible = false; } }
}

export class Effects {
  constructor() {
    const t = soft();
    this.smoke = new Puffs(90, 0xd8d8d8, false, t);
    this.spark = new Puffs(70, 0xffb545, true, t);
    this.soot = new Puffs(70, 0x1b1a19, false, t);
    this.flame = new Puffs(150, 0xff7a1c, true, t);
    this.core = new Puffs(30, 0x7fb4ff, true, t);
  }
  sparks(x, z, k) {
    for (let i = 0; i < Math.min(26, k * 1.6); i++) this.spark.emit(x, 0.5, z, (Math.random() - 0.5) * 11, Math.random() * 6, (Math.random() - 0.5) * 11, 0.25 + Math.random() * 0.45, 0.13, -0.05, 1, 18);
  }
  exhaust(b, x, y, z, big) {
    const f = Math.sin(b.yaw), g = Math.cos(b.yaw), px = b.x + f * z - g * x, pz = b.z + g * z + f * x;
    this.flame.emit(px, y, pz, b.vx * 0.75 - f * 4, 0.3, b.vz * 0.75 - g * 4, 0.09 + Math.random() * 0.07, big ? 0.55 : 0.4, 0.3, 0.95);
    this.core.emit(px, y, pz, b.vx * 0.9 - f * 2, 0, b.vz * 0.9 - g * 2, 0.06, big ? 0.34 : 0.22, 0, 1);
  }
  car(b, inp, dt) {
    const f = Math.sin(b.yaw), g = Math.cos(b.yaw);
    const burn = inp.throttle && b.speed < 9 && b.speed > 0.5;
    if ((b.slip > 4.5 && b.speed > 8) || burn) for (const s of [-0.75, 0.75]) if (Math.random() < dt * (b.drift ? 60 : 30))
      this.smoke.emit(b.x - f * 1.4 - g * s, 0.3, b.z - g * 1.4 + f * s, b.vx * 0.25 + (Math.random() - 0.5), 0.6 + Math.random(), b.vz * 0.25 + (Math.random() - 0.5), 0.9 + Math.random() * 0.5, 0.5, 2.6, burn ? 0.22 : 0.34);
    if (b.boost) this.exhaust(b, -0.48, 0.4, -2.3, true);
  }
  update(dt) { for (const p of [this.smoke, this.spark, this.soot, this.flame, this.core]) p.update(dt); }
  clear() { for (const p of [this.smoke, this.spark, this.soot, this.flame, this.core]) p.clear(); }
}

/* kahraman arabanın boyası ve camı çevreyi gerçek zamanlı yansıtır */
export class Reflection {
  constructor(hero) {
    this.rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
    this.cube = new THREE.CubeCamera(0.5, 260, this.rt);
    this.hero = hero; this.face = 0; this.mats = [];
    hero.body.traverse(o => { if (o.isMesh && o.material.metalness > 0.4 && !this.mats.includes(o.material)) this.mats.push(o.material); });
    /* kahramana özel kopyalar: diğer araçlar etkilenmesin */
    hero.body.traverse(o => { if (!o.isMesh || !this.mats.includes(o.material) || o.material === hero.paint || o.material.userData.own) return; o.material = (this.clones ||= new Map()).get(o.material) || this.clones.set(o.material, o.material.clone()).get(o.material); });
    const own = new Set([hero.paint, ...(this.clones?.values() || [])]);
    hero.body.traverse(o => { if (o.isMesh && o.material.userData.own) own.add(o.material); });
    this.mats = [...own];
    this.on = false;
  }
  enable(on) { this.on = on; for (const m of this.mats) { m.envMap = on ? this.rt.texture : null; m.needsUpdate = true; } this.warm = 0; }
  update(x, z) {
    if (!this.on) return;
    const c = this.cube;
    c.position.set(x, 1.1, z);
    if (c.coordinateSystem !== renderer.coordinateSystem) { c.coordinateSystem = renderer.coordinateSystem; c.updateCoordinateSystem(); }
    c.updateMatrixWorld();
    this.hero.root.visible = false;
    const rt = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    const n = this.warm < 6 ? 6 : 1; this.warm += n;
    for (let i = 0; i < n; i++) { renderer.setRenderTarget(this.rt, this.face); renderer.render(scene, c.children[this.face]); this.face = (this.face + 1) % 6; }
    renderer.setRenderTarget(rt); renderer.shadowMap.autoUpdate = shadows;
    this.hero.root.visible = true;
    this.rt.texture.needsPMREMUpdate = true;
  }
}
