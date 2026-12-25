/* Çarpma hasarı: göçükler, çatlayan cam, sönen farlar, kopan parçalar, duman ve motor yangını. */
import * as THREE from 'three';
import { scene, canvasTex } from './gfx.js';

const crackTex = () => canvasTex(512, 256, g => {
  g.strokeStyle = 'rgba(235,245,255,.92)';
  for (const [cx, cy, r] of [[150, 100, 130], [380, 160, 90]]) {
    for (let i = 0; i < 16; i++) {
      let x = cx, y = cy, a = i / 16 * 6.28 + Math.random() * 0.3; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { a += (Math.random() - 0.5) * 0.7; x += Math.cos(a) * r / 4; y += Math.sin(a) * r / 4; g.lineTo(x, y); }
      g.stroke();
    }
    g.lineWidth = 1.4; for (const q of [0.25, 0.5]) { g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * 6.28, d = r * q * (0.8 + Math.random() * 0.4); g.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } g.stroke(); }
  }
});

export class Damage {
  constructor(hero) {
    this.hero = hero; this.debris = []; this.fireT = 0; this.acc = 0; this.stage = 0;
    this.meshes = [];
    hero.body.traverse(o => { if (o.isMesh) this.meshes.push([o, o.geometry.attributes.position.array.slice(), o.geometry.attributes.normal.array.slice()]); });
    this.crack = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.62), new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.crack.position.set(0, 1.19, 0.76); this.crack.rotation.x = -0.9; this.crack.visible = false; hero.tilt.add(this.crack);
    this.glow = new THREE.PointLight(0xff6a18, 0, 16, 1.6); this.glow.position.set(0, 1.4, 1.5); hero.root.add(this.glow);
    this.glassColor = hero.glass.color.clone(); this.headColor = hero.head.color.clone();
  }
  reset() {
    for (const [m, pos, nor] of this.meshes) { m.geometry.attributes.position.array.set(pos); m.geometry.attributes.normal.array.set(nor); m.geometry.attributes.position.needsUpdate = m.geometry.attributes.normal.needsUpdate = true; }
    for (const d of this.debris) { scene.remove(d.o); if (d.home) { d.home.position.set(0, 0, 0); d.home.rotation.set(0, 0, 0); this.hero.body.add(d.home); } }
    this.debris = []; this.crack.visible = false; this.glow.intensity = 0; this.fireT = 0; this.stage = 0;
    this.hero.glass.color.copy(this.glassColor); this.hero.head.color.copy(this.headColor); this.dark = false;
    for (const l of this.hero.lights || []) l.visible = true;
  }
  /* (lx, lz): aracın üzerinde darbe noktası; k: şiddet */
  dent(lx, lz, k) {
    const amp = Math.min(0.2, k * 0.011), R = 0.95;
    if (amp < 0.02) return;
    for (const [m] of this.meshes) {
      const P = m.geometry.attributes.position.array; let hit = false;
      for (let i = 0; i < P.length; i += 3) {
        const d = Math.hypot(P[i] - lx, (P[i + 1] - 0.65) * 0.8, P[i + 2] - lz);
        if (d >= R) continue;
        const f = (1 - d / R) ** 1.5 * amp, n = Math.sin(P[i] * 19.3 + P[i + 1] * 27.7 + P[i + 2] * 23.1); /* aynı nokta aynı kayar: yırtılmaz */
        const L = Math.hypot(lx, lz) || 1;
        P[i] -= (lx / L) * f * (1.15 + n * 0.5); P[i + 2] -= (lz / L) * f * (1.15 + n * 0.5); P[i + 1] += n * f * 0.45; hit = true;
      }
      if (hit) { m.geometry.attributes.position.needsUpdate = true; m.geometry.computeVertexNormals(); }
    }
  }
  drop(name, body) {
    const g = this.hero.falling[name];
    if (!g || !g.parent || g.parent !== this.hero.body) return false;
    this.hero.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), o = new THREE.Group();
    o.position.copy(c); scene.add(o); o.attach(g);
    this.debris.push({ o, home: g, v: new THREE.Vector3(body.vx * 0.55 + (Math.random() - 0.5) * 4, 3 + Math.random() * 2, body.vz * 0.55 + (Math.random() - 0.5) * 4), w: new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9), y: 0.08 });
    return true;
  }
  chips(x, z, k, color) {
    for (let i = 0; i < Math.min(9, k / 2); i++) {
      if (this.debris.length > 60) { const d = this.debris.find(d => !d.home); if (d) { scene.remove(d.o); this.debris.splice(this.debris.indexOf(d), 1); } }
      const o = new THREE.Mesh(this.chipGeo ||= new THREE.TetrahedronGeometry(0.07), i % 3 ? this.chipGlass ||= new THREE.MeshStandardMaterial({ color: 0xbfe0ff, metalness: 0.9, roughness: 0.1 }) : new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.4 }));
      o.position.set(x, 0.7, z); scene.add(o);
      this.debris.push({ o, v: new THREE.Vector3((Math.random() - 0.5) * 9, 1 + Math.random() * 4, (Math.random() - 0.5) * 9), w: new THREE.Vector3(9, 7, 5), y: 0.05 });
    }
  }
  /* döner: bu karede yeni bir şey koptuysa adı */
  update(dt, body, hp, effects) {
    let event = null;
    const stage = hp <= 0 ? 5 : hp < 20 ? 4 : hp < 40 ? 3 : hp < 60 ? 2 : hp < 80 ? 1 : 0;
    if (stage > this.stage) {
      if (stage >= 1) this.crack.visible = !this.hero.roofOpen;
      if (stage >= 2) { this.drop('ayna-1', body); this.drop(Math.random() < 0.5 ? 'ontampon' : 'arkatampon', body) && (event = 'tampon'); this.hero.glass.color.set(0x8fa6b5); }
      if (stage >= 3) { this.hero.head.color.set(0x222222); this.dark = true; for (const l of this.hero.lights || []) l.visible = false; this.drop('ayna1', body); this.drop('ontampon', body); event = 'duman'; }
      if (stage >= 4) { this.drop('arkatampon', body); event = 'alev'; }
      if (stage === 5) { event = 'yangin'; this.fireT = 3.6; }
      this.stage = stage;
    }
    if (this.dark) this.hero.head.emissiveIntensity = 0;
    const f = Math.sin(body.yaw), g = Math.cos(body.yaw);
    const at = (x, z) => [body.x + f * z - g * x, body.z + g * z + f * x];
    this.acc += dt;
    while (this.acc > 0.04 && this.stage >= 2) {
      this.acc -= 0.04;
      const [x, z] = at((Math.random() - 0.5) * 0.7, 1.55);
      const vx = body.vx * 0.5 + (Math.random() - 0.5), vz = body.vz * 0.5 + (Math.random() - 0.5);
      if (this.stage === 2) { if (Math.random() < 0.3) effects.smoke.emit(x, 0.95, z, vx, 1.6, vz, 0.8, 0.3, 1.2, 0.2); }
      else effects.soot.emit(x, 1.1, z, vx, 2.8 + Math.random() * 1.4, vz, 1.5, 0.7, this.stage > 3 ? 3.4 : 2.2, this.stage > 3 ? 0.8 : 0.45);
      if (this.stage >= 4) for (let i = 0; i < (this.stage === 5 ? 3 : 1); i++) effects.flame.emit(x + (Math.random() - 0.5) * 1.1, 1.0, z + (Math.random() - 0.5) * 0.8, vx, 2.4 + Math.random() * 3, vz, 0.35 + Math.random() * 0.35, 0.7 + Math.random() * 0.8, -0.4, 1);
    }
    if (this.stage < 2) this.acc = 0;
    this.glow.intensity = this.stage >= 4 ? 30 + Math.random() * 30 : 0;
    for (const d of this.debris) {
      if (d.still) continue;
      d.v.y -= 18 * dt; d.o.position.addScaledVector(d.v, dt);
      d.o.rotation.x += d.w.x * dt; d.o.rotation.y += d.w.y * dt; d.o.rotation.z += d.w.z * dt;
      if (d.o.position.y < d.y) { d.o.position.y = d.y; d.v.y *= -0.35; d.v.x *= 0.6; d.v.z *= 0.6; d.w.multiplyScalar(0.5); if (d.v.length() < 0.6) d.still = true; }
    }
    if (this.fireT > 0) this.fireT -= dt;
    return event;
  }
}
