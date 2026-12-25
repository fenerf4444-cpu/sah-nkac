import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TEX, canvasTex, rng, scene } from './gfx.js';
import { nodes, edges, pointOn, shoreW, shoreE, BRIDGES, at } from './roads.js';

export const boxes = [];   // {x,z,hw,hd,a,c,s}  çarpışma kutuları
export const posts = [];   // {x,z,r}
const CELL = 40, grid = new Map();
const key = (i, j) => i * 10000 + j;
function insert(o, r, list) {
  for (let i = Math.floor((o.x - r) / CELL); i <= Math.floor((o.x + r) / CELL); i++)
    for (let j = Math.floor((o.z - r) / CELL); j <= Math.floor((o.z + r) / CELL); j++) {
      const k = key(i, j); (grid.get(k) || grid.set(k, []).get(k)).push(o);
    }
  list.push(o);
}
export const near = (x, z) => grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || [];
export function addBox(x, z, hw, hd, a, extra = {}) {
  const o = { x, z, hw, hd, a, c: Math.cos(a), s: Math.sin(a), ...extra };
  insert(o, Math.hypot(hw, hd) + 2, boxes); return o;
}
const addPost = (x, z, r) => insert({ x, z, r }, r + 2, posts);
/* nokta bir binanın içinde mi (görüş hattı, kamera) */
export function solidAt(x, z, pad = 0) {
  for (const o of near(x, z)) {
    if (o.r !== undefined || o.low) continue;
    const dx = x - o.x, dz = z - o.z;
    if (Math.abs(dx * o.c - dz * o.s) < o.hw + pad && Math.abs(dx * o.s + dz * o.c) < o.hd + pad) return true;
  }
  return false;
}
export function sight(ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 6);
  for (let i = 1; i < n; i++) if (solidAt(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false;
  return true;
}

export const lit = [];       // geceye göre parlayan malzemeler [mat, gündüz, gece]
export const roadMats = [];  // ıslaklık
export let water;
export const signals = new Set();
let signalMats, phase = 0;
export const signalGreen = eastWest => (phase % 2 === 1) === eastWest;
export function updateSignals(t) {
  phase = Math.floor(t / 9);
  signalMats?.forEach((m, i) => { const green = signalGreen(i >= 2); m.emissiveIntensity = (i % 2 === 1) === green ? 3 : 0.06; });
}

/* ---------- geometri toplayıcı: (malzeme, 220m karo) başına tek mesh ---------- */
const CH = 220, bins = new Map();
function bin(mat, x, z) {
  const k = mat.uuid + ':' + Math.floor(x / CH) + ':' + Math.floor(z / CH);
  let b = bins.get(k);
  if (!b) bins.set(k, b = { mat, p: [], n: [], u: [], c: [] });
  return b;
}
const WHITE = new THREE.Color(1, 1, 1);
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), nn = new THREE.Vector3();
function tri(b, P, U, col) {
  v1.set(P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]);
  v2.set(P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]);
  nn.crossVectors(v1, v2).normalize();
  for (let i = 0; i < 3; i++) { b.p.push(...P[i]); b.n.push(nn.x, nn.y, nn.z); b.u.push(...U[i]); const ao = b.mat.userData.cast && P[i][1] < 0.2 ? 0.55 : 1; b.c.push(col.r * ao, col.g * ao, col.b * ao); }
}
/* a,b,c,d: saat yönü tersine (dışarıdan bakınca) */
function quad(mat, a, b, c, d, uv, col = WHITE) {
  const t = bin(mat, a[0], a[2]);
  tri(t, [a, b, c], [uv[0], uv[1], uv[2]], col);
  tri(t, [a, c, d], [uv[0], uv[2], uv[3]], col);
}
function flush(group) {
  for (const b of bins.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    const m = new THREE.Mesh(g, b.mat);
    m.receiveShadow = true; m.castShadow = !!b.mat.userData.cast; m.matrixAutoUpdate = false;
    group.add(m);
  }
  bins.clear();
}
const pbr = (set, o = {}) => new THREE.MeshStandardMaterial({
  map: TEX[set].diff, normalMap: TEX[set].nor, roughnessMap: TEX[set].rough, vertexColors: true, ...o });
const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.8, ...o });
const cast = m => (m.userData.cast = true, m);

/* ---------- cephe dokuları ---------- */
function facade(kind, seed) {
  const R = rng(seed), W = 512;
  const maps = {};
  const cv = ['map', 'emi', 'rgh'].map(() => { const c = document.createElement('canvas'); c.width = c.height = W; return c.getContext('2d'); });
  const [m, e, r] = cv;
  if (kind === 'glass') { m.fillStyle = '#6d8296'; m.fillRect(0, 0, W, W); r.fillStyle = '#222'; r.fillRect(0, 0, W, W); }
  else {
    const img = TEX[kind === 'brick' ? 'red_brick_03' : 'painted_plaster_wall'].diff.image;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) m.drawImage(img, i * 256, j * 256, 256, 256);
    if (kind !== 'brick') { m.fillStyle = 'rgba(255,252,245,.45)'; m.fillRect(0, 0, W, W); }
    r.fillStyle = '#e8e8e8'; r.fillRect(0, 0, W, W);
  }
  e.fillStyle = '#000'; e.fillRect(0, 0, W, W);
  const F = 128;
  for (let fy = 0; fy < 4; fy++) for (let bx = 0; bx < 4; bx++) {
    const x = bx * F, y = fy * F, on = R() < (kind === 'glass' ? 0.2 : 0.3);
    const warm = R() < 0.75 ? `hsl(${32 + R() * 14},90%,${55 + R() * 20}%)` : `hsl(205,60%,${65 + R() * 15}%)`;
    if (kind === 'glass') {
      const g = m.createLinearGradient(x, y, x + F, y + F); g.addColorStop(0, `hsl(208,28%,${24 + R() * 14}%)`); g.addColorStop(1, `hsl(212,30%,${40 + R() * 16}%)`);
      m.fillStyle = g; m.fillRect(x + 3, y + 8, F - 6, F - 16);
      m.fillStyle = '#c9d2da'; m.fillRect(x, y, F, 6); m.fillRect(x, y, 4, F);
      if (on) { e.fillStyle = warm; e.globalAlpha = 0.55 + R() * 0.45; e.fillRect(x + 6, y + 14, F - 12, F - 30); e.globalAlpha = 1; }
    } else {
      const wx = x + 30, wy = y + 24, ww = 68, wh = 82;
      m.fillStyle = 'rgba(0,0,0,.35)'; m.fillRect(wx - 7, wy - 7, ww + 14, wh + 16);
      m.fillStyle = kind === 'brick' ? '#d8cbb4' : '#f4efe6'; m.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);
      const g = m.createLinearGradient(wx, wy, wx + ww, wy + wh); g.addColorStop(0, '#22303c'); g.addColorStop(0.5, '#4b6276'); g.addColorStop(1, '#1c252e');
      m.fillStyle = g; m.fillRect(wx, wy, ww, wh);
      r.fillStyle = '#1a1a1a'; r.fillRect(wx, wy, ww, wh);
      if (R() < 0.45) { m.fillStyle = `hsl(${R() * 360},30%,${55 + R() * 25}%)`; m.fillRect(wx, wy, ww * (0.25 + R() * 0.3), wh); }
      if (R() < 0.25) { m.fillStyle = '#8b6b47'; for (let k = 0; k < 6; k++) m.fillRect(wx, wy + k * 7, ww, 4); }
      m.fillStyle = '#e9e4da'; m.fillRect(wx + ww / 2 - 2, wy, 4, wh); m.fillRect(wx, wy + 26, ww, 3);
      m.fillStyle = 'rgba(0,0,0,.28)'; m.fillRect(wx - 9, wy + wh + 6, ww + 18, 7);
      if (on) { e.fillStyle = warm; e.fillRect(wx + 2, wy + 2, ww - 4, wh - 4); e.fillStyle = '#000'; e.fillRect(wx + ww / 2 - 2, wy, 4, wh); e.fillRect(wx, wy + 26, ww, 3); }
    }
  }
  if (kind !== 'glass') { m.fillStyle = 'rgba(0,0,0,.2)'; for (let fy = 0; fy < 4; fy++) m.fillRect(0, fy * F + F - 4, W, 4); }
  for (const [k, c, s] of [['map', m, true], ['emi', e, true], ['rgh', r, false]]) maps[k] = canvasTex(W, W, x => x.drawImage(c.canvas, 0, 0), s);
  const mat = new THREE.MeshStandardMaterial({ map: maps.map, emissive: 0xffffff, emissiveMap: maps.emi, roughnessMap: maps.rgh, roughness: 1, metalness: kind === 'glass' ? 0.55 : 0.05, vertexColors: true });
  lit.push([mat, 0, 1.25]);
  return cast(mat);
}
const SHOPS = ['BAKKAL', 'ECZANE', 'BERBER', 'KIRAATHANE', 'TAŞ FIRIN', 'LOKANTA', 'PLAKÇI', 'OTO TAMİR', 'MANAV', 'ÇAY OCAĞI', 'SİMİTÇİ', 'KIRTASİYE', 'PASTANE', 'TERZİ', 'KEBAP', 'SAHAF'];
function shopAtlas() {
  const R = rng(9);
  const e = document.createElement('canvas'); e.width = 2048; e.height = 512; const ge = e.getContext('2d');
  ge.fillStyle = '#000'; ge.fillRect(0, 0, 2048, 512);
  const map = canvasTex(2048, 512, g => {
    SHOPS.forEach((name, i) => {
      const x = (i % 8) * 256, y = Math.floor(i / 8) * 256, hue = (i * 47) % 360;
      g.fillStyle = '#5d554c'; g.fillRect(x, y, 256, 256);
      g.fillStyle = `hsl(${hue},55%,30%)`; g.fillRect(x + 8, y + 10, 240, 52);
      g.fillStyle = '#fff6e0'; g.font = '800 34px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(name, x + 128, y + 48, 224);
      ge.fillStyle = '#c9b898'; ge.font = g.font; ge.textAlign = 'center'; ge.fillText(name, x + 128, y + 48, 224);
      for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#f1e9da' : `hsl(${hue},60%,42%)`; g.fillRect(x + 8 + k * 30, y + 66, 30, 26); }
      const gr = g.createLinearGradient(0, y + 96, 0, y + 256); gr.addColorStop(0, '#2a3b48'); gr.addColorStop(1, '#121a20');
      g.fillStyle = gr; g.fillRect(x + 14, y + 100, 150, 140); g.fillRect(x + 176, y + 100, 66, 156);
      ge.fillStyle = `hsl(36,80%,${28 + R() * 20}%)`; ge.fillRect(x + 14, y + 100, 150, 140);
      for (let row = 0; row < 3; row++) {
        const py = y + 160 + row * 30; g.fillStyle = '#8a7258'; g.fillRect(x + 16, py + 16, 146, 4);
        for (let px = x + 20; px < x + 152;) { const w = 5 + R() * 9, h = 7 + R() * 12, col = `hsl(${R() * 60 + (i % 3) * 70},${25 + R() * 25}%,${38 + R() * 25}%)`; g.fillStyle = col; g.fillRect(px, py + 16 - h, w, h); ge.fillStyle = col; ge.globalAlpha = 0.6; ge.fillRect(px, py + 16 - h, w, h); ge.globalAlpha = 1; px += w + 2; }
      }
      g.fillStyle = '#ffffff1c'; g.beginPath(); g.moveTo(x + 30, y + 100); g.lineTo(x + 80, y + 100); g.lineTo(x + 30, y + 240); g.lineTo(x + 14, y + 240); g.fill(); g.fillStyle = '#c8bca6'; g.fillRect(x + 87, y + 100, 5, 140);
      g.strokeStyle = '#c8bca6'; g.lineWidth = 5; g.strokeRect(x + 14, y + 100, 150, 140); g.strokeRect(x + 176, y + 100, 66, 156);
    });
  });
  const mat = new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: canvasTex(2048, 512, g => g.drawImage(e, 0, 0)), roughness: 0.45, vertexColors: true });
  lit.push([mat, 0.05, 1.1]);
  return cast(mat);
}

function leafTex() {
  const R = rng(4);
  return canvasTex(256, 256, g => {
    for (let i = 0; i < 420; i++) {
      const a = R() * 7, d = Math.sqrt(R()) * 112;
      g.save(); g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); g.rotate(R() * 7);
      g.fillStyle = `hsl(${78 + R() * 40},${40 + R() * 25}%,${20 + R() * 26}%)`;
      g.beginPath(); g.ellipse(0, 0, 14, 6, 0, 0, 7); g.fill(); g.restore();
    }
  });
}
function glowTex() {
  return canvasTex(128, 128, g => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,220,170,.5)'); r.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  });
}

function instanced(group, geo, mat, list, shadow = true) {
  const chunks = new Map();
  for (const it of list) { const k = Math.floor(it.x / 300) + ':' + Math.floor(it.z / 300); (chunks.get(k) || chunks.set(k, []).get(k)).push(it); }
  const o = new THREE.Object3D();
  for (const c of chunks.values()) {
    const m = new THREE.InstancedMesh(geo, mat, c.length);
    c.forEach((it, i) => {
      o.position.set(it.x, it.y || 0, it.z); o.rotation.set(0, it.a || 0, 0); o.scale.set(it.sx || it.s || 1, it.sy || it.s || 1, it.sz || it.s || 1);
      o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (it.col) m.setColorAt(i, it.col);
    });
    m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere();
    group.add(m);
  }
}

/* ---------- binalar ---------- */
const obbs = [];
function overlap(a, b) {
  for (const [ux, uz] of [[a.c, -a.s], [a.s, a.c], [b.c, -b.s], [b.s, b.c]]) {
    const d = Math.abs((b.x - a.x) * ux + (b.z - a.z) * uz);
    const ra = a.hw * Math.abs(a.c * ux - a.s * uz) + a.hd * Math.abs(a.s * ux + a.c * uz);
    const rb = b.hw * Math.abs(b.c * ux - b.s * uz) + b.hd * Math.abs(b.s * ux + b.c * uz);
    if (d > ra + rb + 0.3) return false;
  }
  return true;
}
let samples;
function clearOfRoads(o) {
  const R = Math.hypot(o.hw, o.hd) + 14;
  for (const p of samples) {
    const dx = p.x - o.x, dz = p.z - o.z;
    if (Math.abs(dx) > R || Math.abs(dz) > R) continue;
    const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
    if (Math.hypot(Math.max(0, Math.abs(lx) - o.hw), Math.max(0, Math.abs(lz) - o.hd)) < p.r) return false;
  }
  return true;
}
export const reserved = [];
function free(o) {
  const ex = Math.hypot(o.hw, o.hd);
  if (o.x + ex > shoreW(o.z) - 4 && o.x - ex < shoreE(o.z) + 4) return false;
  if (reserved.some(r => Math.hypot(r.x - o.x, r.z - o.z) < r.r + ex)) return false;
  if (!clearOfRoads(o)) return false;
  return !obbs.some(b => Math.abs(b.x - o.x) < 40 && Math.abs(b.z - o.z) < 40 && overlap(o, b));
}

export function buildWorld() {
  const group = new THREE.Group(); scene.add(group);
  const R = rng(1971);
  samples = [];
  for (const e of edges) for (let s = 0; s <= e.len; s += 3) { const p = pointOn(e, s); samples.push({ x: p.x, z: p.z, r: e.w / 2 + e.walk + 0.4 }); }

  const M = {
    facades: [facade('plaster', 3), facade('plaster', 8), facade('brick', 5)], glass: facade('glass', 12), shops: shopAtlas(),
    tiles: cast(pbr('roof_tiles_14')), roof: flat(0x8c8a86, { map: TEX.concrete_pavement.diff }),
    walk: pbr('concrete_pavement'), curb: flat(0xb9b4aa), ground: pbr('concrete_pavement'), grass: pbr('leafy_grass'),
    paint: flat(0xe9e6da, { roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -3 }),
    yellow: flat(0xe7b231, { roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -3 }),
    pipe: flat(0x6d6a66, { metalness: 0.4, roughness: 0.5 }),
    awning: cast(new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 32, 64); }), vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })),
    stone: cast(pbr('stacked_stone_wall')), steel: cast(flat(0xb8342b, { roughness: 0.4, metalness: 0.5 })), concrete: cast(flat(0xa8a49c, { map: TEX.concrete_pavement.diff })),
  };
  const roadMat = {};
  for (const set of ['asphalt_02', 'asphalt_04', 'cobblestone_floor_08']) {
    roadMat[set] = pbr(set, { polygonOffset: true, polygonOffsetFactor: -1, normalScale: new THREE.Vector2(0.55, 0.55) });
    roadMats.push(roadMat[set]);
  }
  roadMat.junction = pbr('asphalt_04', { polygonOffset: true, polygonOffsetFactor: -5, normalScale: new THREE.Vector2(0.55, 0.55) }); roadMats.push(roadMat.junction);

  /* --- yollar --- */
  const flatUV = (a, s = 8) => a.map(p => [p[0] / s, -p[2] / s]);
  const strip = (mat, e, s0, s1, o0, o1, y, col, uvs = 8, step = 6) => {
    for (let s = s0; s < s1 - 0.01; s += step) {
      const p = pointOn(e, s), q = pointOn(e, Math.min(s1, s + step));
      const P = (pt, o) => [pt.x - pt.dz * o, y, pt.z + pt.dx * o];
      const c = [P(p, o1), P(p, o0), P(q, o0), P(q, o1)];
      quad(mat, c[0], c[3], c[2], c[1], flatUV([c[0], c[3], c[2], c[1]], uvs), col);
    }
  };
  const radius = nodes.map(n => Math.max(...n.adj.map(e => e.w)) * 0.62);
  for (const e of edges) {
    const h = e.w / 2, t0 = radius[e.a], t1 = e.len - radius[e.b];
    strip(roadMat[e.tex], e, 0, e.len, -h, h, 0.02);
    for (const side of [-1, 1]) {
      if (e.walk) {
        strip(M.walk, e, t0, t1, side > 0 ? h : -h - e.walk, side > 0 ? h + e.walk : -h, 0.14, WHITE, 3);
        strip(M.curb, e, t0, t1, side * h - 0.18, side * h + 0.18, 0.165, WHITE, 2);
      }
      if (e.type !== 'sokak') strip(M.paint, e, t0, t1, side * (h - 0.55) - 0.08, side * (h - 0.55) + 0.08, 0.03);
    }
    if (e.type === 'sokak') continue;
    if (e.lanes > 1) {
      for (const o of [-0.22, 0.22]) strip(M.yellow, e, t0, t1, o - 0.08, o + 0.08, 0.03);
      for (let s = t0; s < t1 - 4; s += 11) for (const o of [-h / 2, h / 2]) strip(M.paint, e, s, s + 4, o - 0.08, o + 0.08, 0.03);
    } else for (let s = t0; s < t1 - 4; s += 9) strip(M.paint, e, s, s + 4, -0.09, 0.09, 0.03);
    if (e.walk && e.type !== 'cevre') for (const s of [t0 + 1, t1 - 4]) for (let o = -h + 1; o < h - 1; o += 1.3) strip(M.paint, e, s, s + 3, o, o + 0.65, 0.031);
  }
  nodes.forEach((n, i) => {
    const r = radius[i], set = n.adj.every(e => e.type === 'sokak') ? roadMat.cobblestone_floor_08 : roadMat.junction;
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, b = (k + 1) / 16 * Math.PI * 2;
      const P = [[n.x, 0.035, n.z], [n.x + Math.cos(b) * r, 0.035, n.z + Math.sin(b) * r], [n.x + Math.cos(a) * r, 0.035, n.z + Math.sin(a) * r]];
      tri(bin(set, n.x, n.z), P, flatUV(P), WHITE);
    }
  });

  /* --- zemin (iki yaka) ve rıhtım --- */
  for (let z = -760; z < 760; z += 40) {
    for (const [a0, a1, b0, b1] of [[-960, shoreW(z), -960, shoreW(z + 40)], [shoreE(z), 1200, shoreE(z + 40), 1200]]) {
      const n = Math.ceil((a1 - a0) / 80);
      for (let i = 0; i < n; i++) {
        const p = [[a0 + (a1 - a0) * i / n, -0.02, z], [b0 + (b1 - b0) * i / n, -0.02, z + 40], [b0 + (b1 - b0) * (i + 1) / n, -0.02, z + 40], [a0 + (a1 - a0) * (i + 1) / n, -0.02, z]];
        quad(M.ground, ...p, flatUV(p, 6), new THREE.Color(0x9d978b));
      }
    }
    for (const [f, dir] of [[shoreW, 1], [shoreE, -1]]) {
      const a = [f(z), 0.02, z], b = [f(z + 40), 0.02, z + 40], c = [b[0], -7, b[2]], d = [a[0], -7, a[2]];
      const q = dir > 0 ? [d, a, b, c] : [a, d, c, b];
      quad(M.stone, ...q, q.map(p => [p[2] / 4, p[1] / 4]));
      if (!BRIDGES.some(bz => Math.abs(z + 20 - bz) < 34)) {
        for (let k = 0; k < 40; k += 4) addPost(f(z + k) - dir * 1.1, z + k, 0.3);
      }
    }
  }

  /* --- binalar --- */
  const balconies = [], acs = [], tanks = [], dishes = [];
  const PAL = [0xf3e3c3, 0xe8b79a, 0xcfdccb, 0xbfd3df, 0xf0d58c, 0xe9e2d6, 0xd9a0a0, 0xc9bfd6, 0xf6efe2, 0xd6c2a0];
  const flags = [];
  const lbox = (mat, L, x0, x1, y0, y1, z0, z1) => {
    const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    quad(mat, L(x0, y0, z1), L(x1, y0, z1), L(x1, y1, z1), L(x0, y1, z1), uv);
    quad(mat, L(x1, y0, z1), L(x1, y0, z0), L(x1, y1, z0), L(x1, y1, z1), uv);
    quad(mat, L(x0, y0, z0), L(x0, y0, z1), L(x0, y1, z1), L(x0, y1, z0), uv);
    quad(mat, L(x0, y1, z1), L(x1, y1, z1), L(x1, y1, z0), L(x0, y1, z0), uv);
    quad(mat, L(x0, y0, z0), L(x1, y0, z0), L(x1, y0, z1), L(x0, y0, z1), uv);
  };
  const tower = (o, h, facadeMat, col, pitched, shop) => {
    const { x, z, hw, hd, c, s } = o;
    const L = (lx, y, lz) => [x + lx * c + lz * s, y, z - lx * s + lz * c];
    const corners = [[-hw, hd], [hw, hd], [hw, -hd], [-hw, -hd]];
    const base = shop ? 3.6 : 0;
    for (let i = 0; i < 4; i++) {
      const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4], w = Math.hypot(bx - ax, bz - az);
      const bays = Math.max(1, Math.round(w / 3.1)), fl = Math.round((h - base) / 3.1);
      const u0 = Math.floor(R() * 4) / 4;
      quad(facadeMat, L(ax, base, az), L(bx, base, bz), L(bx, h, bz), L(ax, h, az), [[u0, 0], [u0 + bays / 4, 0], [u0 + bays / 4, fl / 4], [u0, fl / 4]], col);
      if (shop) {
        const n = Math.max(1, Math.round(w / 4.4));
        for (let k = 0; k < n; k++) {
          const t0 = k / n, t1 = (k + 1) / n, id = Math.floor(R() * 16), u = (id % 8) / 8, vv = id < 8 ? 0.5 : 0;
          const p = t => [ax + (bx - ax) * t, az + (bz - az) * t];
          const [px, pz] = p(t0), [qx, qz] = p(t1);
          quad(M.shops, L(px, 0, pz), L(qx, 0, qz), L(qx, base, qz), L(px, base, pz), [[u, vv], [u + 0.125, vv], [u + 0.125, vv + 0.5], [u, vv + 0.5]]);
        }
      }
    }
    if (facadeMat !== M.glass) {
      /* kat silmesi, saçak, yağmur borusu */
      lbox(M.concrete, L, -hw - 0.12, hw + 0.12, base - 0.12, base + 0.14, hd, hd + 0.16);
      lbox(M.concrete, L, -hw - 0.2, hw + 0.2, h - 0.25, h + 0.02, hd, hd + 0.24);
      for (const sx of [-hw + 0.25, hw - 0.25]) lbox(M.pipe, L, sx - 0.06, sx + 0.06, 0, h, hd, hd + 0.11);
      /* tente */
      const n = Math.max(1, Math.round(hw * 2 / 4.4)), ww = hw * 2 / n;
      for (let k = 0; k < n; k++) {
        if (R() < 0.5) continue;
        const a0 = -hw + k * ww + 0.2, a1 = a0 + ww - 0.4, tint = new THREE.Color().setHSL(R(), 0.5, 0.55);
        quad(M.awning, L(a0, 2.45, hd + 1.05), L(a1, 2.45, hd + 1.05), L(a1, 2.95, hd + 0.02), L(a0, 2.95, hd + 0.02), [[0, 0], [(a1 - a0) / 1.2, 0], [(a1 - a0) / 1.2, 1], [0, 1]], tint);
      }
      /* cumba */
      if (pitched && h > 8 && R() < 0.6) {
        const cw = Math.min(2.3, hw - 0.6), y0 = base + 0.15, y1 = h - 0.1, d = hd + 0.85, fl = Math.round((y1 - y0) / 3.1);
        quad(facadeMat, L(-cw, y0, d), L(cw, y0, d), L(cw, y1, d), L(-cw, y1, d), [[0, 0], [0.5, 0], [0.5, fl / 4], [0, fl / 4]], col);
        quad(facadeMat, L(cw, y0, d), L(cw, y0, hd), L(cw, y1, hd), L(cw, y1, d), [[0, 0], [0.25, 0], [0.25, fl / 4], [0, fl / 4]], col);
        quad(facadeMat, L(-cw, y0, hd), L(-cw, y0, d), L(-cw, y1, d), L(-cw, y1, hd), [[0, 0], [0.25, 0], [0.25, fl / 4], [0, fl / 4]], col);
        lbox(M.concrete, L, -cw - 0.1, cw + 0.1, y0 - 0.22, y0, hd, d + 0.1);
        lbox(M.tiles, L, -cw - 0.2, cw + 0.2, y1, y1 + 0.18, hd, d + 0.25);
      }
      if (R() < 0.09) { const p = L((R() - 0.5) * hw, Math.min(h - 1.4, 5.8), hd + (pitched ? 0.95 : 0.18)); flags.push({ x: p[0], y: p[1], z: p[2], a: o.a }); }
    }
    if (pitched) {
      const rh = Math.min(3, hw * 0.45), o2 = 0.45, long = hd > hw ? Math.max(0, hd - hw) : 0, lx = hd > hw ? 0 : Math.max(0, hw - hd);
      const A = L(-hw - o2, h, hd + o2), B = L(hw + o2, h, hd + o2), C = L(hw + o2, h, -hd - o2), D = L(-hw - o2, h, -hd - o2);
      const E = L(-lx, h + rh, long), F = L(lx, h + rh, long ? -long : 0);
      const uv = [[0, 0], [hw / 1.5, 0], [hw / 1.5, 2], [0, 2]];
      if (lx >= 0 && !long) { quad(M.tiles, A, B, F, E, uv); quad(M.tiles, C, D, E, F, uv); tri(bin(M.tiles, x, z), [B, C, F], uv, WHITE); tri(bin(M.tiles, x, z), [D, A, E], uv, WHITE); }
      else { quad(M.tiles, B, C, F, E, uv); quad(M.tiles, D, A, E, F, uv); tri(bin(M.tiles, x, z), [A, B, E], uv, WHITE); tri(bin(M.tiles, x, z), [C, D, F], uv, WHITE); }
    } else {
      const P = corners.map(([a, b]) => L(a, h, b));
      quad(M.roof, ...P, [[0, 0], [hw / 3, 0], [hw / 3, hd / 3], [0, hd / 3]]);
      for (let i = 0; i < 4; i++) {
        const a = corners[i], b = corners[(i + 1) % 4];
        quad(M.concrete, L(a[0], h, a[1]), L(b[0], h, b[1]), L(b[0], h + 0.7, b[1]), L(a[0], h + 0.7, a[1]), [[0, 0], [3, 0], [3, 0.3], [0, 0.3]]);
        quad(M.concrete, L(b[0], h, b[1]), L(a[0], h, a[1]), L(a[0], h + 0.7, a[1]), L(b[0], h + 0.7, b[1]), [[0, 0], [3, 0], [3, 0.3], [0, 0.3]]);
      }
      const p = L((R() - 0.5) * hw, h, (R() - 0.5) * hd);
      tanks.push({ x: p[0], y: p[1], z: p[2], a: o.a });
      if (R() < 0.6) { const d = L((R() - 0.5) * hw * 1.4, h, hd - 1); dishes.push({ x: d[0], y: d[1], z: d[2], a: R() * 6 }); }
    }
  };
  const place = (x, z, hw, hd, a) => {
    const o = { x, z, hw, hd, a, c: Math.cos(a), s: Math.sin(a) };
    if (!free(o)) return false;
    obbs.push(o); addBox(x, z, hw, hd, a);
    const old = x < -330, business = x > 560 && Math.abs(z) < 260, coast = (x > 150 && x < 620);
    let h;
    if (business && R() < 0.45) { h = 26 + R() * R() * 80; tower(o, h, M.glass, new THREE.Color().setHSL(0.55 + R() * 0.1, 0.25, 0.8), false, true); return true; }
    h = 3.6 + 3.1 * (old ? 1 + Math.floor(R() * 3) : coast ? 2 + Math.floor(R() * 3) : 3 + Math.floor(R() * 5));
    const fm = old && R() < 0.4 ? M.facades[2] : M.facades[Math.floor(R() * 2)];
    const col = new THREE.Color(fm === M.facades[2] ? 0xffffff : PAL[Math.floor(R() * PAL.length)]);
    tower(o, h, fm, col, old || (coast && R() < 0.5), true);
    for (let fl = 1; fl < (h - 3.6) / 3.1; fl++) {
      if (R() < 0.55) continue;
      const lx = (R() - 0.5) * hw, lz = hd + 0.55, c = Math.cos(a), s = Math.sin(a);
      balconies.push({ x: x + lx * c + lz * s, y: 3.6 + fl * 3.1 - 2.7, z: z - lx * s + lz * c, a, col });
      if (R() < 0.3) acs.push({ x: x + (lx + 1.8) * c + (hd + 0.2) * s, y: 3.6 + fl * 3.1 - 1.2, z: z - (lx + 1.8) * s + (hd + 0.2) * c, a });
    }
    return true;
  };
  /* özel yerler */
  reserved.push({ x: -590, z: 120, r: 42 }, { x: 140, z: 130, r: 46 }, { x: 620, z: -370, r: 40 }, { x: -340, z: -380, r: 44 });
  for (const e of edges) {
    if (e.type === 'kopru') continue;
    for (const side of [-1, 1]) for (let row = 0; row < 2; row++) {
      let s = row ? 6 : 3;
      while (s < e.len - 3) {
        const w = 8 + R() * 9, d = 9 + R() * 7, p = pointOn(e, s + w / 2);
        const off = side * (e.w / 2 + e.walk + d / 2 + 0.8 + row * 18);
        const x = p.x - p.dz * off, z = p.z + p.dx * off;
        /* cephe yola baksın (yerel +z) */
        const a = Math.atan2(p.dz * side, -p.dx * side);
        s += place(x, z, w / 2, d / 2, a) ? w + 0.9 : 3;
      }
    }
  }

  /* --- ağaç, direk, park --- */
  const trunks = [], crowns = [], palms = [], fronds = [], lamps = [], heads = [], glows = [], pools = [];
  const tree = (x, z, s) => {
    trunks.push({ x, z, s }); addPost(x, z, 0.35);
    for (let i = 0; i < 4; i++) crowns.push({ x: x + (R() - 0.5) * 1.6 * s, y: (3.1 + R() * 1.6) * s, z: z + (R() - 0.5) * 1.6 * s, a: R() * 7, s: s * (0.8 + R() * 0.4) });
  };
  const palm = (x, z) => {
    const s = 0.85 + R() * 0.35; palms.push({ x, z, s }); addPost(x, z, 0.35);
    for (let i = 0; i < 9; i++) fronds.push({ x, y: 7 * s, z, a: i / 9 * 6.283, s });
  };
  for (const e of edges) {
    if (e.type === 'kopru') continue;
    for (const side of [-1, 1]) for (let s = 16, k = side > 0 ? 0 : 1; s < e.len - 14; s += 17, k++) {
      const p = pointOn(e, s), off = side * (e.w / 2 + 0.7), x = p.x - p.dz * off, z = p.z + p.dx * off;
      if (k % 2 === 0) {
        const a = Math.atan2(p.dz * side, -p.dx * side);
        lamps.push({ x, z, a }); addPost(x, z, 0.22);
        const hx = x + Math.sin(a) * 1.7, hz = z + Math.cos(a) * 1.7;
        heads.push({ x: hx, y: 6.9, z: hz, a }); glows.push(hx, 6.8, hz); pools.push({ x: hx + Math.sin(a) * 1.2, y: 0.19, z: hz + Math.cos(a) * 1.2 });
      } else if (e.walk >= 3) {
        const q = pointOn(e, s), o2 = side * (e.w / 2 + e.walk - 0.7), tx = q.x - q.dz * o2, tz = q.z + q.dx * o2;
        if (solidAt(tx, tz, 1)) continue;
        if (e.type === 'sahil') palm(tx, tz); else if (R() < 0.8) tree(tx, tz, 0.8 + R() * 0.35);
      }
    }
  }
  /* boş adalar: yeşil */
  for (let x = -760; x < 1020; x += 13) for (let z = -560; z < 560; z += 13) {
    const px = x + R() * 8, pz = z + R() * 8, o = { x: px, z: pz, hw: 3.4, hd: 3.4, a: 0, c: 1, s: 0 };
    if (R() < 0.55 && free(o)) {
      const g = [[px - 6, 0.03, pz - 6], [px - 6, 0.03, pz + 6], [px + 6, 0.03, pz + 6], [px + 6, 0.03, pz - 6]];
      quad(M.grass, ...g, flatUV(g, 4), new THREE.Color(0x8fae6a));
      tree(px, pz, 0.9 + R() * 0.7);
    }
  }

  /* --- bayrak, sokak mobilyası, trafik ışığı, rögar --- */
  const flagTex = canvasTex(192, 128, g => {
    g.fillStyle = '#e30a17'; g.fillRect(0, 0, 192, 128); g.fillStyle = '#fff'; g.beginPath(); g.arc(68, 64, 32, 0, 7); g.fill();
    g.fillStyle = '#e30a17'; g.beginPath(); g.arc(76, 64, 25.6, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI + i * Math.PI / 5, r = i % 2 ? 6.2 : 16; g.lineTo(115 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill();
  });
  instanced(group, new THREE.PlaneGeometry(1.8, 1.2), new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.8 }), flags, false);
  const std2 = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
  const bollards = [], bins2 = [], benches = [], stops = [], holes = [];
  for (const e of edges) {
    if (e.type === 'kopru') continue;
    for (let s = 14; s < e.len - 14; s += 23) { const p = pointOn(e, s), o = (R() - 0.5) * e.w * 0.6; holes.push({ x: p.x - p.dz * o, y: 0.06, z: p.z + p.dx * o, a: R() * 6 }); }
    if (!e.walk || e.type === 'cevre') continue;
    for (const side of [-1, 1]) {
      const spot = (s, inset) => { const p = pointOn(e, s), o = side * (e.w / 2 + inset); return { x: p.x - p.dz * o, z: p.z + p.dx * o, a: Math.atan2(p.dz * side, -p.dx * side) }; };
      if (e.type === 'bulvar') for (let s = 15; s < e.len - 15; s += 3.4) bollards.push({ ...spot(s, 0.35), y: 0.14 });
      for (let s = 24; s < e.len - 20; s += 41) { const q = spot(s + R() * 6, e.walk - 0.6); if (!solidAt(q.x, q.z, 0.4)) { (R() < 0.5 ? bins2 : benches).push({ ...q, y: 0.14 }); addPost(q.x, q.z, 0.4); } }
      if (side > 0 && e.walk >= 3 && e.i % 3 === 0 && e.len > 60) { const q = spot(e.len / 2 + 8, e.walk - 1.1); if (!solidAt(q.x, q.z, 1)) { stops.push({ ...q, y: 0.14 }); addBox(q.x, q.z, 1.7, 0.5, q.a, { low: true }); } }
    }
  }
  instanced(group, mergeGeometries([new THREE.CylinderGeometry(0.07, 0.08, 0.8, 8).translate(0, 0.4, 0), new THREE.SphereGeometry(0.09, 8, 6).translate(0, 0.82, 0)]), std2(0x23262b, { metalness: 0.6 }), bollards, false);
  instanced(group, mergeGeometries([new THREE.CylinderGeometry(0.32, 0.26, 0.9, 12).translate(0, 0.45, 0), new THREE.CylinderGeometry(0.36, 0.36, 0.09, 12).translate(0, 0.95, 0)]), std2(0x2f6b4a, { metalness: 0.3 }), bins2);
  instanced(group, mergeGeometries([new THREE.BoxGeometry(1.8, 0.09, 0.5).translate(0, 0.46, 0), new THREE.BoxGeometry(1.8, 0.4, 0.08).translate(0, 0.78, -0.27), new THREE.BoxGeometry(0.08, 0.46, 0.5).translate(-0.75, 0.23, 0), new THREE.BoxGeometry(0.08, 0.46, 0.5).translate(0.75, 0.23, 0)]), std2(0x8a5a32), benches);
  instanced(group, mergeGeometries([new THREE.BoxGeometry(3.4, 0.12, 1.3).translate(0, 2.55, 0), ...[-1.6, 1.6].map(x => new THREE.BoxGeometry(0.09, 2.55, 0.09).translate(x, 1.27, -0.55)), new THREE.BoxGeometry(2.4, 0.09, 0.4).translate(0, 0.5, -0.4), new THREE.BoxGeometry(3.3, 0.45, 0.06).translate(0, 2.25, -0.6)]), std2(0x1d4f8a, { metalness: 0.5 }), stops);
  instanced(group, new THREE.BoxGeometry(3.2, 1.6, 0.03).translate(0, 1.35, -0.6), new THREE.MeshStandardMaterial({ color: 0x9fc4d8, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.6 }), stops, false);
  const lid = canvasTex(128, 128, g => {
    g.fillStyle = '#4a4845'; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill(); g.strokeStyle = '#2b2a29'; g.lineWidth = 5;
    for (const r of [56, 40, 22]) { g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); }
    for (let a = 0; a < 6.28; a += 0.52) { g.beginPath(); g.moveTo(64 + Math.cos(a) * 22, 64 + Math.sin(a) * 22); g.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); g.stroke(); }
  });
  instanced(group, new THREE.CircleGeometry(0.32, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: lid, metalness: 0.4, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -7 }), holes, false);
  /* trafik ışıkları */
  const lampMats = ['#ff2418', '#19ff6a', '#ff2418', '#19ff6a'].map(c => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: new THREE.Color(c), emissiveIntensity: 0 }));
  signalMats = lampMats;
  const poles = [], cases = [], lights = [[], [], [], []];
  nodes.forEach((n, i) => {
    if (!n.adj.some(e => e.type === 'bulvar') || n.adj.length < 3) return;
    signals.add(i);
    for (const e of n.adj) {
      if (e.type === 'kopru') continue;
      const fromA = e.a === i, p = pointOn(e, fromA ? radius[i] + 1.5 : e.len - radius[i] - 1.5);
      const dx = fromA ? -p.dx : p.dx, dz = fromA ? -p.dz : p.dz, off = e.w / 2 + 0.7;
      const x = p.x - dz * off, z = p.z + dx * off, a = Math.atan2(-dx, -dz), ew = Math.abs(dx) > Math.abs(dz) ? 2 : 0;
      if (solidAt(x, z)) continue;
      poles.push({ x, z }); cases.push({ x, y: 3.5, z, a }); addPost(x, z, 0.18);
      lights[ew].push({ x: x + Math.sin(a) * 0.17, y: 3.78, z: z + Math.cos(a) * 0.17, a }); lights[ew + 1].push({ x: x + Math.sin(a) * 0.17, y: 3.22, z: z + Math.cos(a) * 0.17, a });
    }
  });
  instanced(group, new THREE.CylinderGeometry(0.07, 0.1, 3.4, 8).translate(0, 1.7, 0), std2(0x2c2f33, { metalness: 0.6 }), poles);
  instanced(group, new THREE.BoxGeometry(0.34, 0.95, 0.3), std2(0x17181a), cases);
  lights.forEach((l, i) => instanced(group, new THREE.CircleGeometry(0.12, 12), lampMats[i], l, false));

  /* --- köprüler --- */
  const cables = [];
  for (const bz of BRIDGES) {
    const x0 = shoreW(bz) - 12, x1 = shoreE(bz) + 12;
    const bx = (mx, y0, y1, z0, z1, a0, a1) => {
      const P = (x, y, z) => [x, y, z];
      const F = [[[a0, y0, z1], [a1, y0, z1], [a1, y1, z1], [a0, y1, z1]], [[a1, y0, z0], [a0, y0, z0], [a0, y1, z0], [a1, y1, z0]],
        [[a0, y0, z0], [a0, y0, z1], [a0, y1, z1], [a0, y1, z0]], [[a1, y0, z1], [a1, y0, z0], [a1, y1, z0], [a1, y1, z1]], [[a0, y1, z1], [a1, y1, z1], [a1, y1, z0], [a0, y1, z0]]];
      for (const q of F) quad(mx, ...q.map(v => P(...v)), [[0, 0], [2, 0], [2, 2], [0, 2]]);
    };
    for (let x = x0; x < x1; x += 20) {
      const xe = Math.min(x1, x + 20);
      bx(M.concrete, -1.6, -0.05, bz - 10.4, bz + 10.4, x, xe);
      for (const s of [-1, 1]) { bx(M.concrete, 0, 0.75, bz + s * 9.9 - 0.3, bz + s * 9.9 + 0.3, x, xe); addBox((x + xe) / 2, bz + s * 10, (xe - x) / 2, 0.45, 0, { low: true }); }
    }
    for (const tx of [x0 + 58, x1 - 58]) {
      for (const s of [-1, 1]) { bx(M.steel, -7, 44, bz + s * 11.6 - 1.2, bz + s * 11.6 + 1.2, tx - 1.6, tx + 1.6); }
      for (const y of [22, 41]) bx(M.steel, y, y + 2.4, bz - 11, bz + 11, tx - 1, tx + 1);
    }
    for (const s of [-1, 1]) {
      const pts = [[x0, 2], [x0 + 58, 44], [(x0 + x1) / 2, 9], [x1 - 58, 44], [x1, 2]];
      for (let i = 0; i < 4; i++) {
        const [ax, ay] = pts[i], [cx, cy] = pts[i + 1];
        const mid = i === 1 || i === 2;
        const f = t => ay + (cy - ay) * (mid ? (i === 1 ? 1 - (1 - t) * (1 - t) : t * t) : t);
        for (let k = 0; k < 12; k++) {
          const a = new THREE.Vector3(ax + (cx - ax) * k / 12, f(k / 12), bz + s * 11.2), b = new THREE.Vector3(ax + (cx - ax) * (k + 1) / 12, f((k + 1) / 12), bz + s * 11.2);
          cables.push([a, b, 0.22]); cables.push([a, new THREE.Vector3(a.x, 0.7, a.z), 0.06]);
          glows.push(a.x, a.y, a.z);
        }
      }
    }
  }
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 5).translate(0, 0.5, 0);
  const cm = new THREE.InstancedMesh(cyl, new THREE.MeshStandardMaterial({ color: 0xd9d4cc, metalness: 0.7, roughness: 0.35 }), cables.length);
  const od = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
  cables.forEach(([a, b, r], i) => {
    const d = b.clone().sub(a); od.position.copy(a); od.quaternion.setFromUnitVectors(up, d.clone().normalize()); od.scale.set(r, d.length(), r); od.updateMatrix(); cm.setMatrixAt(i, od.matrix);
  });
  group.add(cm);

  /* --- simge yapılar --- */
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd8c9a8, map: TEX.stacked_stone_wall.diff, normalMap: TEX.stacked_stone_wall.nor, roughness: 0.85 });
  const lead = new THREE.MeshStandardMaterial({ color: 0x6f8590, metalness: 0.6, roughness: 0.4 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffd27a, metalness: 1, roughness: 0.25, emissive: 0x6b4a10 });
  const mesh = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; group.add(o); return o; };
  /* cami */
  mesh(new THREE.BoxGeometry(34, 14, 30), stoneMat, -590, 7, 120); addBox(-590, 120, 17, 15, 0);
  const dome = r => new THREE.SphereGeometry(r, 40, 20, 0, 6.283, 0, Math.PI / 2);
  mesh(new THREE.CylinderGeometry(11.5, 12, 4, 24), stoneMat, -590, 16, 120);
  mesh(dome(11), lead, -590, 18, 120); mesh(new THREE.ConeGeometry(0.6, 5, 8), gold, -590, 31, 120);
  for (const [dx, dz] of [[-12, -10], [12, -10], [-12, 10], [12, 10]]) mesh(dome(5), lead, -590 + dx, 14, 120 + dz);
  for (const [dx, dz] of [[-20, -17], [20, -17], [-20, 17], [20, 17]]) {
    mesh(new THREE.CylinderGeometry(1.1, 1.4, 44, 14), stoneMat, -590 + dx, 22, 120 + dz);
    for (const y of [27, 37]) mesh(new THREE.CylinderGeometry(2.1, 1.3, 1.6, 14), stoneMat, -590 + dx, y, 120 + dz);
    mesh(new THREE.ConeGeometry(1.4, 10, 14), lead, -590 + dx, 49, 120 + dz); addPost(-590 + dx, 120 + dz, 1.5);
  }
  /* kule */
  mesh(new THREE.CylinderGeometry(9, 10.5, 40, 28), stoneMat, -340, 20, -380); addBox(-340, -380, 8.5, 8.5, 0.78);
  mesh(new THREE.CylinderGeometry(10.8, 10.8, 1.2, 28), stoneMat, -340, 40.5, -380);
  mesh(new THREE.CylinderGeometry(8, 8, 8, 28), stoneMat, -340, 45, -380);
  mesh(new THREE.ConeGeometry(9.6, 16, 28), lead, -340, 57, -380);
  /* radyo vericisi */
  const red = new THREE.MeshStandardMaterial({ color: 0xc8332c, emissive: 0x330000 });
  const beacon = new THREE.MeshStandardMaterial({ color: 0xff3020, emissive: 0xff2010, emissiveIntensity: 3 });
  for (let i = 0; i < 9; i++) { const r = 7 - i * 0.65; mesh(new THREE.CylinderGeometry(r - 0.65, r, 8, 4, 1, true), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xc8332c : 0xeeeeee, wireframe: true }), 620, 4 + i * 8, -370); }
  mesh(new THREE.CylinderGeometry(0.4, 0.4, 80, 6), red, 620, 40, -370); mesh(new THREE.SphereGeometry(1.3), beacon, 620, 81, -370);
  mesh(new THREE.BoxGeometry(18, 7, 12), stoneMat, 620, 3.5, -352); addBox(620, -352, 9, 6, 0); addPost(620, -370, 5);
  /* meydan çeşmesi */
  mesh(new THREE.CylinderGeometry(9, 9.5, 0.9, 32), stoneMat, 140, 0.45, 130); addPost(140, 130, 9.4);
  mesh(new THREE.CylinderGeometry(1, 2, 5, 16), stoneMat, 140, 2.5, 130); mesh(new THREE.SphereGeometry(1.6, 24, 16), gold, 140, 6, 130);

  /* --- su --- */
  const wn = canvasTex(256, 256, (g, w) => {
    const img = g.createImageData(w, w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const k = 6.2832 / w;
      const dx = Math.cos((x * 3 + y) * k) + 0.6 * Math.cos((x * 7 - y * 5) * k) + 0.4 * Math.cos((x * 13 + y * 11) * k);
      const dy = Math.cos((y * 4 - x) * k) + 0.6 * Math.cos((y * 8 + x * 3) * k) + 0.4 * Math.cos((y * 15 - x * 9) * k);
      const i = (y * w + x) * 4; img.data[i] = 128 + dx * 26; img.data[i + 1] = 128 + dy * 26; img.data[i + 2] = 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, false);
  wn.repeat.set(60, 90);
  water = new THREE.Mesh(new THREE.PlaneGeometry(1200, 2400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0f4256, roughness: 0.07, metalness: 0.65, normalMap: wn, normalScale: new THREE.Vector2(0.6, 0.6) }));
  water.position.set(380, -4.5, 0); group.add(water);
  /* uzak tepeler ve siluet */
  const hillM = new THREE.MeshStandardMaterial({ color: 0x45563f, roughness: 1 });
  for (let i = 0; i < 46; i++) {
    const a = i / 46 * 6.283, x = 120 + Math.cos(a) * (1150 + R() * 200), z = Math.sin(a) * (900 + R() * 200);
    if (x > 200 && x < 560) continue;
    const h = mesh(new THREE.SphereGeometry(1, 12, 8), hillM, x, -5, z); h.scale.set(160 + R() * 130, 40 + R() * 75, 160 + R() * 100); h.castShadow = false;
  }
  flush(group);

  /* --- örnekli nesneler --- */
  const std = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
  const bal = mergeGeometries([new THREE.BoxGeometry(2.6, 0.14, 1.1), new THREE.BoxGeometry(2.6, 0.07, 0.07).translate(0, 1, 0.5),
    ...Array.from({ length: 11 }, (_, i) => new THREE.BoxGeometry(0.045, 1, 0.045).translate(-1.28 + i * 0.256, 0.5, 0.5)),
    new THREE.BoxGeometry(0.06, 0.07, 1).translate(-1.28, 1, 0), new THREE.BoxGeometry(0.06, 0.07, 1).translate(1.28, 1, 0)]);
  instanced(group, bal, std(0x55565a, { metalness: 0.4 }), balconies.map(b => ({ ...b, col: undefined })));
  instanced(group, new THREE.BoxGeometry(0.9, 0.6, 0.4), std(0xdedbd2), acs, false);
  instanced(group, mergeGeometries([new THREE.CylinderGeometry(0.45, 0.45, 1.7, 10).rotateZ(Math.PI / 2).translate(0, 1.5, 0), new THREE.BoxGeometry(1.9, 0.08, 1.5).rotateX(0.6).translate(0, 0.7, 0.8), new THREE.BoxGeometry(1.6, 1.1, 0.1).translate(0, 0.55, 0)]), std(0x9aa6b0, { metalness: 0.6, roughness: 0.35 }), tanks, false);
  instanced(group, new THREE.SphereGeometry(0.55, 12, 6, 0, 6.283, 0, 1.1).rotateX(-1.9).translate(0, 0.9, 0), std(0xd8d8d8, { side: THREE.DoubleSide }), dishes, false);
  const bark = std(0x5b4331, { roughness: 1 });
  instanced(group, new THREE.CylinderGeometry(0.14, 0.26, 3.4, 8).translate(0, 1.7, 0), bark, trunks);
  const leaf = new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
  const clump = mergeGeometries([0, 1, 2].map(i => new THREE.PlaneGeometry(3, 2.6).rotateY(i * Math.PI / 3)).concat(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2)));
  instanced(group, clump, leaf, crowns);
  instanced(group, new THREE.CylinderGeometry(0.17, 0.3, 7, 8, 6).translate(0, 3.5, 0), bark, palms);
  const frond = new THREE.PlaneGeometry(1, 3.6, 2, 8).rotateX(Math.PI / 2).translate(0, 0, 1.8);
  { const p = frond.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getZ(i) / 3.6; p.setY(i, Math.sin(t * 2.6) * 1.1 - t * t * 1.4 - Math.abs(p.getX(i)) * 0.45); p.setX(i, p.getX(i) * Math.sin(Math.min(1, t + 0.12) * 3.1) * 1.3); } frond.computeVertexNormals(); }
  instanced(group, frond, std(0x4f7a31, { side: THREE.DoubleSide }), fronds);
  const pole = mergeGeometries([new THREE.CylinderGeometry(0.09, 0.15, 7, 8).translate(0, 3.5, 0), new THREE.BoxGeometry(0.09, 0.09, 1.8).translate(0, 7, 0.85), new THREE.CylinderGeometry(0.24, 0.28, 0.4, 8).translate(0, 0.2, 0)]);
  instanced(group, pole, std(0x2f3438, { metalness: 0.7, roughness: 0.4 }), lamps);
  const bulb = std(0xfff1d0, { emissive: 0xffc97a }); lit.push([bulb, 0, 4]);
  instanced(group, new THREE.BoxGeometry(0.34, 0.16, 0.6), bulb, heads, false);
  const glowG = new THREE.BufferGeometry(); glowG.setAttribute('position', new THREE.Float32BufferAttribute(glows, 3));
  const glow = new THREE.PointsMaterial({ map: glowTex(), color: 0xffc680, size: 3.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  group.add(new THREE.Points(glowG, glow)); lit.push([glow, 0, 0.85, 'opacity']);
  const pool = new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xffb566, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  instanced(group, new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), pool, pools, false); lit.push([pool, 0, 0.3, 'opacity']);

  /* reklam panoları ve yön tabelaları */
  const sign = (text, sub, bg, x, z, a, w = 9, h = 3.4, y = 6) => {
    const t = canvasTex(512, Math.round(512 * h / w), (g, W, H) => {
      g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(10, 10, W - 20, H - 20);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `900 ${H * 0.34}px system-ui`; g.fillText(text, W / 2, H * 0.47, W - 40);
      g.font = `600 ${H * 0.18}px system-ui`; g.fillText(sub, W / 2, H * 0.78, W - 40);
    });
    const m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, roughness: 0.6 }); lit.push([m, 0.08, 0.7]);
    mesh(new THREE.PlaneGeometry(w, h), m, x, y, z).rotation.y = a;
    for (const s of [-1, 1]) { const px = x + Math.cos(a) * s * w * 0.4, pz = z - Math.sin(a) * s * w * 0.4; mesh(new THREE.CylinderGeometry(0.14, 0.14, y), lead, px - Math.sin(a) * 0.2, y / 2, pz - Math.cos(a) * 0.2); addPost(px, pz, 0.25); }
  };
  const ADS = [['GECE FREKANSI', '98.7 • Şehir uyurken', '#3b1d6e'], ['YILDIZ GAZOZU', 'Buz gibi nostalji', '#b3282d'], ['RIFAT USTA OTO', 'Kaporta • Boya • Motor', '#14505c'], ['DEMİRKAN İNŞAAT', 'Geleceği biz dikeriz', '#1d3557'], ['ELİF PLAK', 'Kaset doldurulur', '#8a4b14']];
  let ai = 0;
  for (const e of edges) {
    if (e.i % 7 !== 2 || e.type === 'kopru') continue;
    const p = pointOn(e, e.len / 2), off = e.w / 2 + e.walk + 0.2;
    sign(...ADS[ai++ % ADS.length], p.x - p.dz * off, p.z + p.dx * off, Math.atan2(-p.dx, -p.dz) + 0.6, 8, 3.2, 7);
  }
  for (const bz of BRIDGES) {
    sign('BOĞAZ KÖPRÜSÜ', bz ? 'Kuzey geçişi ➜' : 'Karşı yaka ➜', '#0b5d3b', shoreW(bz) - 34, bz - 13, -Math.PI / 2, 9, 3, 6.5);
    sign('BOĞAZ KÖPRÜSÜ', '⬅ Eski şehir', '#0b5d3b', shoreE(bz) + 34, bz + 13, Math.PI / 2, 9, 3, 6.5);
  }
}

export function setNight(t) {
  for (const [m, d, n, prop] of lit) {
    const v = d + (n - d) * t.night;
    if (prop === 'opacity') { m.opacity = v; m.visible = v > 0.02; } else m.emissiveIntensity = v;
  }
  for (const m of roadMats) { m.roughness = 1 - t.wet * 0.72; m.metalness = t.wet * 0.25; m.color.setScalar(0.78 * (1 - t.wet * 0.35)); m.envMapIntensity = 1 + t.wet * 0.6; }
}
