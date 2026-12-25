import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TEX, canvasTex, rng, scene } from './gfx.js';
import { nodes, edges, pointOn, MAP, size, nearestRoad, edgesNear } from './roads.js';

/* nokta herhangi bir yolun asfaltında mı? direk, ağaç, bank yola konmaz */
const onRoad = (x, z, pad = 0.35) => edgesNear(x, z, 30).some(e => e.pts.some((q, k) => {
  if (!k) return false;
  const p = e.pts[k - 1], vx = q.x - p.x, vz = q.z - p.z, t = Math.max(0, Math.min(1, ((x - p.x) * vx + (z - p.z) * vz) / (vx * vx + vz * vz || 1)));
  return Math.hypot(x - p.x - vx * t, z - p.z - vz * t) < e.w / 2 + pad;
}));

export const boxes = [];
const CELL = 40, grid = new Map(), polys = new Map();
const key = (i, j) => i * 10000 + j;
function cells(map, o, x0, x1, z0, z1) {
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
    for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = key(i, j); (map.get(k) || map.set(k, []).get(k)).push(o); }
}
export const near = (x, z) => grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || [];
export function addBox(x, z, hw, hd, a, extra = {}) {
  const o = { x, z, hw, hd, a, c: Math.cos(a), s: Math.sin(a), ...extra }, r = Math.hypot(hw, hd) + 2;
  cells(grid, o, x - r, x + r, z - r, z + r); boxes.push(o); return o;
}
const addPost = (x, z, r) => cells(grid, { x, z, r }, x - r - 2, x + r + 2, z - r - 2, z + r + 2);
/* duvar: (nx,nz) açık tarafa bakar */
function addSeg(x1, z1, x2, z2, low) {
  const L = Math.hypot(x2 - x1, z2 - z1); if (L < 0.05) return;
  cells(grid, { seg: 1, x1, z1, dx: (x2 - x1) / L, dz: (z2 - z1) / L, L, nx: (z2 - z1) / L, nz: -(x2 - x1) / L, low }, Math.min(x1, x2) - 2.5, Math.max(x1, x2) + 2.5, Math.min(z1, z2) - 2.5, Math.max(z1, z2) + 2.5);
}
const inRing = (x, z, r) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};
const addPoly = ring => { const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]); cells(polys, ring, Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)); };
/* nokta bir binanın içinde mi (görüş hattı, kamera) */
export function solidAt(x, z, pad = 0) {
  for (const r of polys.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []) if (inRing(x, z, r)) return true;
  if (pad > 0.5) { if (solidAt(x + pad, z) || solidAt(x - pad, z) || solidAt(x, z + pad) || solidAt(x, z - pad)) return true; }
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
const CH = 260, bins = new Map();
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
/* cam (koyu pürüzlülük) içeride kalacak şekilde yükseklikten normal */
function normalsFrom(canvas, k) {
  const W = canvas.width, tmp = document.createElement('canvas'); tmp.width = tmp.height = W;
  const g = tmp.getContext('2d'); g.filter = 'blur(2px)'; g.drawImage(canvas, 0, 0);
  const src = g.getImageData(0, 0, W, W).data, out = new ImageData(W, W), H = (x, y) => src[(((y + W) % W) * W + (x + W) % W) * 4] / 255;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
    out.data[i] = 128 - dx / l * 127; out.data[i + 1] = 128 + dy / l * 127; out.data[i + 2] = 128 + 127 / l; out.data[i + 3] = 255;
  }
  return out;
}
function facade(kind, seed) {
  const R = rng(seed), W = 512, Q = matchMedia('(pointer:coarse)').matches ? 1 : 2;
  const maps = {};
  const cv = ['map', 'emi', 'rgh'].map(() => { const c = document.createElement('canvas'); c.width = c.height = W * Q; const g = c.getContext('2d'); g.scale(Q, Q); return g; });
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
      /* denizlik, lento, pencere içi gölge, yağmur izi */
      m.fillStyle = '#d9d4c9'; m.fillRect(wx - 8, wy + wh + 2, ww + 16, 5); m.fillRect(wx - 7, wy - 11, ww + 14, 5);
      m.fillStyle = 'rgba(0,0,0,.45)'; m.fillRect(wx, wy, ww, 5); m.fillRect(wx, wy, 4, wh);
      m.fillStyle = 'rgba(255,255,255,.12)'; m.beginPath(); m.moveTo(wx + 8, wy + wh); m.lineTo(wx + 34, wy); m.lineTo(wx + 46, wy); m.lineTo(wx + 20, wy + wh); m.fill();
      if (R() < 0.4) { const sg = m.createLinearGradient(0, wy + wh + 8, 0, wy + wh + 34); sg.addColorStop(0, 'rgba(60,50,40,.22)'); sg.addColorStop(1, 'rgba(60,50,40,0)'); m.fillStyle = sg; m.fillRect(wx + R() * 40, wy + wh + 8, 10 + R() * 20, 26); }
      if (R() < 0.14) { const hue = [15, 205, 140][Math.floor(R() * 3)]; m.fillStyle = `hsl(${hue},28%,38%)`; for (const dx of [-17, ww + 3]) { m.fillRect(wx + dx, wy - 3, 14, wh + 6); m.fillStyle = `hsl(${hue},28%,30%)`; for (let k = 4; k < wh; k += 8) m.fillRect(wx + dx + 2, wy + k, 10, 3); m.fillStyle = `hsl(${hue},28%,38%)`; } }
      if (on) { e.fillStyle = warm; e.fillRect(wx + 2, wy + 2, ww - 4, wh - 4); e.fillStyle = '#000'; e.fillRect(wx + ww / 2 - 2, wy, 4, wh); e.fillRect(wx, wy + 26, ww, 3); }
    }
  }
  if (kind !== 'glass') { m.fillStyle = 'rgba(0,0,0,.2)'; for (let fy = 0; fy < 4; fy++) m.fillRect(0, fy * F + F - 4, W, 4); }
  for (const [k, c, s] of [['map', m, true], ['emi', e, true], ['rgh', r, false]]) maps[k] = canvasTex(W * Q, W * Q, x => x.drawImage(c.canvas, 0, 0), s);
  const nor = canvasTex(W * Q, W * Q, x => x.putImageData(normalsFrom(r.canvas, kind === 'glass' ? 1 : 3.2), 0, 0), false);
  const mat = new THREE.MeshStandardMaterial({ map: maps.map, normalMap: nor, emissive: 0xffffff, emissiveMap: maps.emi, roughnessMap: maps.rgh, roughness: 1, metalness: kind === 'glass' ? 0.55 : 0.05, vertexColors: true });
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

/* ---------- şehir ---------- */
export function buildWorld() {
  const group = new THREE.Group(); scene.add(group);
  const R = rng(1971);
  const flags = [];
  const lbox = (mat, L, x0, x1, y0, y1, z0, z1) => {
    const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    quad(mat, L(x0, y0, z1), L(x1, y0, z1), L(x1, y1, z1), L(x0, y1, z1), uv);
    quad(mat, L(x1, y0, z1), L(x1, y0, z0), L(x1, y1, z0), L(x1, y1, z1), uv);
    quad(mat, L(x0, y0, z0), L(x0, y0, z1), L(x0, y1, z1), L(x0, y1, z0), uv);
    quad(mat, L(x0, y1, z1), L(x1, y1, z1), L(x1, y1, z0), L(x0, y1, z0), uv);
    quad(mat, L(x0, y0, z0), L(x1, y0, z0), L(x1, y0, z1), L(x0, y0, z1), uv);
  };
  const M = {
    facades: [facade('plaster', 3), facade('plaster', 8), facade('brick', 5)], glass: facade('glass', 12), shops: shopAtlas(),
    tiles: cast(pbr('roof_tiles_14', { side: THREE.DoubleSide })), roof: flat(0x8c8a86, { map: TEX.concrete_pavement.diff }),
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
  /* dünya konumuna bağlı ton değişimi ve ince mıcır taneleri */
  for (const m of roadMats) {
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRoad;').replace('#include <project_vertex>', '#include <project_vertex>\nvRoad=(modelMatrix*vec4(transformed,1.0)).xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vRoad;
float rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x),f.y);}`)
        .replace('#include <map_fragment>', `#include <map_fragment>
  float big=rn(vRoad*0.07)*0.6+rn(vRoad*0.31)*0.4;
  float grain=rh(floor(vRoad*38.0));
  float near_=1.0-smoothstep(8.0,45.0,length(vViewPosition));
  diffuseColor.rgb*=0.78+big*0.42+(grain-0.5)*0.34*near_;`);
    };
    m.customProgramCacheKey = () => 'asfalt';
  }
  const wear = new THREE.MeshStandardMaterial({ color: 0x08080a, transparent: true, opacity: 0.2, roughness: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexColors: true });
  const hole = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, g => { g.fillStyle = '#4a4744'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#1c1b1a'; g.lineWidth = 7; g.stroke(); g.lineWidth = 4; for (const r of [44, 26]) { g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); } for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(k * 0.785) * 44, 64 + Math.sin(k * 0.785) * 44); g.stroke(); } }), transparent: true, alphaTest: 0.5, metalness: 0.7, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -4, vertexColors: true });
  const texOf = { ana: roadMat.asphalt_04, cadde: roadMat.asphalt_04, kopru: roadMat.asphalt_04, sokak: roadMat.asphalt_02, dar: roadMat.cobblestone_floor_08 };

  /* --- yollar --- */
  const flatUV = (a, s = 8) => a.map(p => [p[0] / s, -p[2] / s]);
  const strip = (mat, e, s0, s1, o0, o1, y, col, uvs = 8, step = 6) => {
    for (let s = s0; s < s1 - 0.01;) {
      /* köşelerde kır: kıvrımlar düzgün kalsın */
      let n = Math.min(s1, s + step);
      const c0 = e.cum.find(c => c > s + 0.5 && c < n);
      if (c0 !== undefined) n = c0;
      const miter = t => {
        const a = pointOn(e, t - 0.05), b = pointOn(e, t + 0.05), p = pointOn(e, t);
        const dx = a.dx + b.dx, dz = a.dz + b.dz, l = Math.hypot(dx, dz) || 1;
        return { x: p.x, z: p.z, dx: dx / l, dz: dz / l };
      };
      const p = miter(s), q = miter(n);
      const P = (pt, o) => [pt.x - pt.dz * o, y, pt.z + pt.dx * o];
      const v = [P(p, o1), P(q, o1), P(q, o0), P(p, o0)];
      quad(mat, v[0], v[1], v[2], v[3], flatUV(v, uvs), col);
      s = n;
    }
  };
  const radius = nodes.map(n => n.adj.length > 2 ? Math.max(...n.adj.map(e => e.w)) * 0.6 : Math.max(...n.adj.map(e => e.w)) * 0.5);
  for (const e of edges) {
    const h = e.w / 2, t0 = Math.min(radius[e.a], e.len * 0.45), t1 = e.len - Math.min(radius[e.b], e.len * 0.45);
    strip(texOf[e.type], e, 0, e.len, -h, h, 0.02 + (e.i % 7) * 0.001);
    for (const side of [-1, 1]) {
      if (e.walk) {
        strip(M.walk, e, t0, t1, side > 0 ? h : -h - e.walk, side > 0 ? h + e.walk : -h, 0.012, WHITE, 3);
        strip(M.curb, e, t0, t1, side * h - 0.14, side * h + 0.14, 0.05, WHITE, 2);
      }
      if (e.type === 'ana' || e.type === 'cadde' || e.type === 'kopru') strip(M.paint, e, t0, t1, side * (h - 0.5) - 0.07, side * (h - 0.5) + 0.07, 0.036);
    }
    if (e.type !== 'dar') {
      for (const c of e.lanes > 1 ? [-h * 0.72, -h * 0.26, h * 0.26, h * 0.72] : [-h * 0.45, h * 0.45])
        for (const o of [-0.72, 0.72]) strip(wear, e, t0, t1, c + o - 0.24, c + o + 0.24, 0.031);
      for (let s = t0 + 8 + R() * 30; s < t1 - 6; s += 30 + R() * 45) {
        const p = pointOn(e, s), o = (R() - 0.5) * h * 1.3, x = p.x - p.dz * o, z = p.z + p.dx * o, r = 0.46;
        quad(hole, [x - r, 0.033, z + r], [x + r, 0.033, z + r], [x + r, 0.033, z - r], [x - r, 0.033, z - r], [[0, 0], [1, 0], [1, 1], [0, 1]]);
        if (R() < 0.6) { const s0 = s + 6 + R() * 12, o0 = (R() - 0.5) * h; if (s0 + 4 < t1) strip(wear, e, s0, s0 + 1.5 + R() * 3, o0 - 0.8, o0 + 0.8, 0.032); }
      }
    }
    if (e.type === 'sokak' || e.type === 'dar') continue;
    if (e.lanes > 1 && !e.one) for (const o of [-0.2, 0.2]) strip(M.yellow, e, t0, t1, o - 0.07, o + 0.07, 0.036);
    else for (let s = t0; s < t1 - 4; s += 9) strip(M.paint, e, s, s + 4, -0.08, 0.08, 0.036);
    if (e.lanes > 1) for (let s = t0; s < t1 - 4; s += 11) for (const o of [-h / 2, h / 2]) strip(M.paint, e, s, s + 4, o - 0.07, o + 0.07, 0.036);
    for (const [s, n] of [[t0 + 1, e.a], [t1 - 4, e.b]]) if (nodes[n].adj.length > 2 && t1 - t0 > 14) for (let o = -h + 1; o < h - 1; o += 1.3) strip(M.paint, e, s, s + 3, o, o + 0.65, 0.037);
  }
  nodes.forEach((n, i) => {
    const r = radius[i], set = n.adj.every(e => e.type === 'dar') ? roadMat.cobblestone_floor_08 : roadMat.junction;
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * Math.PI * 2, b = (k + 1) / 12 * Math.PI * 2, y = 0.03;
      const P = [[n.x, y, n.z], [n.x + Math.cos(b) * r, y, n.z + Math.sin(b) * r], [n.x + Math.cos(a) * r, y, n.z + Math.sin(a) * r]];
      tri(bin(set, n.x, n.z), P, flatUV(P), WHITE);
    }
  });

  /* --- kara, rıhtım, bariyer --- */
  const pairs = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i], f[i + 1]]); return o; };
  const groundCol = new THREE.Color(0x9d978b);
  for (const rings of MAP.land) {
    const [outer, ...holes] = rings.map(f => pairs(f));
    const all = [outer, ...holes].flat();
    for (const t of THREE.ShapeUtils.triangulateShape(outer.map(p => new THREE.Vector2(...p)), holes.map(h => h.map(p => new THREE.Vector2(...p))))) {
      let P = t.map(i => [all[i][0], -0.02, all[i][1]]);
      if ((P[1][2] - P[0][2]) * (P[2][0] - P[0][0]) - (P[1][0] - P[0][0]) * (P[2][2] - P[0][2]) < 0) P = [P[0], P[2], P[1]];
      tri(bin(M.ground, P[0][0], P[0][2]), P, flatUV(P, 6), groundCol);
    }
    for (const ring of [outer, ...holes]) ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (Math.abs(p[0]) > size.x - 3 && Math.abs(q[0]) > size.x - 3 || Math.abs(p[1]) > size.z - 3 && Math.abs(q[1]) > size.z - 3) return;
      quad(M.stone, [q[0], -5, q[1]], [p[0], -5, p[1]], [p[0], 0, p[1]], [q[0], 0, q[1]], [[L / 4, 0], [0, 0], [0, 1.25], [L / 4, 1.25]]);
    });
  }
  /* su bariyeri: çarpışma + korkuluk */
  const posts2 = [], rails = [];
  for (const [x1, z1, x2, z2] of MAP.walls) {
    addSeg(x1, z1, x2, z2, true);
    const L = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1);
    rails.push({ x: (x1 + x2) / 2, z: (z1 + z2) / 2, a, sz: L });
    for (let d = 0; d < L; d += 3) posts2.push({ x: x1 + (x2 - x1) * d / L, z: z1 + (z2 - z1) * d / L });
  }

  /* --- gerçek bina ayak izleri --- */
  const balconies = [], acs = [], tanks = [], dishes = [];
  const PAL = [0xf3e3c3, 0xe8b79a, 0xcfdccb, 0xbfd3df, 0xf0d58c, 0xe9e2d6, 0xd9a0a0, 0xc9bfd6, 0xf6efe2, 0xd6c2a0, 0xc98f6b, 0xb9c4a8];
  for (const [h0, flat2] of MAP.buildings) {
    const ring = pairs(flat2), n = ring.length;
    let cx = 0, cz = 0; for (const [x, z] of ring) { cx += x / n; cz += z / n; }
    addPoly(ring);
    const old = cz > 0 || cz < -200, brick = R() < (cz > 200 ? 0.3 : 0.14), h = h0;
    const fm = brick ? M.facades[2] : h > 24 && R() < 0.35 ? M.glass : M.facades[Math.floor(R() * 2)];
    const col = new THREE.Color(fm === M.facades[2] ? 0xffffff : fm === M.glass ? 0xcfd9e6 : PAL[Math.floor(R() * PAL.length)]);
    const roadInfo = nearestRoad(cx, cz), shop = fm !== M.glass && roadInfo.e.type !== 'dar' ? true : R() < 0.5;
    const base = 3.4, u0 = Math.floor(R() * 4) / 4;
    for (let i = 0; i < n; i++) {
      const p = ring[i], q = ring[(i + 1) % n], w = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (w < 0.3) continue;
      const tx = (p[0] - q[0]) / w, tz = (p[1] - q[1]) / w;      /* duvar boyunca (dışarıdan soldan sağa) */
      const nx = (q[1] - p[1]) / w, nz = -(q[0] - p[0]) / w;     /* dışa */
      addSeg(p[0], p[1], q[0], q[1]);
      const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
      const rd = nearestRoad(mx + nx * 2, mz + nz * 2);
      const front = w > 3 && rd.d < rd.e.w / 2 + 7 && (rd.x - mx) * nx + (rd.z - mz) * nz > 0;
      const V = (a, y, out = 0) => [q[0] + tx * a + nx * out, y, q[1] + tz * a + nz * out];
      const L = (lx, y, lz) => V(w / 2 + lx, y, lz);
      const low = front && shop ? base : 0;
      const bays = Math.max(1, Math.round(w / 3.1)), fl = Math.max(1, Math.round((h - low) / 3.1));
      quad(fm, V(0, low), V(w, low), V(w, h), V(0, h), [[u0, 0], [u0 + bays / 4, 0], [u0 + bays / 4, fl / 4], [u0, fl / 4]], col);
      if (!front) continue;
      if (shop) {
        const m = Math.max(1, Math.round(w / 4.4));
        for (let k = 0; k < m; k++) {
          const a0 = w * k / m, a1 = w * (k + 1) / m, id = Math.floor(R() * 16), u = (id % 8) / 8, vv = id < 8 ? 0.5 : 0;
          quad(M.shops, V(a0, 0), V(a1, 0), V(a1, base), V(a0, base), [[u, vv], [u + 0.125, vv], [u + 0.125, vv + 0.5], [u, vv + 0.5]]);
          if (R() < 0.35 && rd.d > rd.e.w / 2 + 1.2) {
            const tint = new THREE.Color().setHSL(R(), 0.5, 0.55);
            quad(M.awning, V(a0 + 0.2, 2.45, 1), V(a1 - 0.2, 2.45, 1), V(a1 - 0.2, 2.92, 0.02), V(a0 + 0.2, 2.92, 0.02), [[0, 0], [(a1 - a0) / 1.2, 0], [(a1 - a0) / 1.2, 1], [0, 1]], tint);
          }
        }
      }
      lbox(M.concrete, L, -w / 2, w / 2, base - 0.12, base + 0.12, 0, 0.14);
      lbox(M.concrete, L, -w / 2 - 0.1, w / 2 + 0.1, h - 0.22, h + 0.02, 0, 0.22);
      if (R() < 0.5) lbox(M.pipe, L, -w / 2 + 0.2, -w / 2 + 0.32, 0, h, 0, 0.1);
      if (R() < 0.04) { const f = V(w / 2, Math.min(h - 1.4, 5.8), 0.2); flags.push({ x: f[0], y: f[1], z: f[2], a: Math.atan2(nx, nz) }); }
      const ang = Math.atan2(nx, nz);
      /* cumba */
      if (old && fm !== M.glass && h > 8 && w > 5 && R() < 0.22) {
        const cw = Math.min(2.2, w / 2 - 0.5), y0 = base + 0.2, y1 = h - 0.3, d = 0.75, cf = Math.max(1, Math.round((y1 - y0) / 3.1));
        const uv = [[0, 0], [0.5, 0], [0.5, cf / 4], [0, cf / 4]];
        quad(fm, L(-cw, y0, d), L(cw, y0, d), L(cw, y1, d), L(-cw, y1, d), uv, col);
        quad(fm, L(cw, y0, d), L(cw, y0, 0), L(cw, y1, 0), L(cw, y1, d), uv, col);
        quad(fm, L(-cw, y0, 0), L(-cw, y0, d), L(-cw, y1, d), L(-cw, y1, 0), uv, col);
        lbox(M.concrete, L, -cw - 0.08, cw + 0.08, y0 - 0.2, y0, 0, d + 0.08);
        lbox(M.concrete, L, -cw - 0.1, cw + 0.1, y1, y1 + 0.14, 0, d + 0.12);
      } else for (let f = 1; f < (h - base) / 3.1; f++) {
        if (R() < 0.72 || w < 4) continue;
        const b = V(1.6 + R() * Math.max(0, w - 3.2), base + f * 3.1 - 2.7, 0.55);
        balconies.push({ x: b[0], y: b[1], z: b[2], a: ang });
        if (R() < 0.3) { const c = V(R() * (w - 1) + 0.5, base + f * 3.1 - 1.2, 0.2); acs.push({ x: c[0], y: c[1], z: c[2], a: ang }); }
      }
    }
    /* çatı */
    const tiled = old && n <= 8 && h < 20 && R() < 0.55;
    if (tiled) {
      const rh = 1 + R() * 1.2, top = ring.map(([x, z]) => [cx + (x - cx) * 0.3, h + rh, cz + (z - cz) * 0.3]);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = [cx + (ring[i][0] - cx) * 1.06, h, cz + (ring[i][1] - cz) * 1.06], b = [cx + (ring[j][0] - cx) * 1.06, h, cz + (ring[j][1] - cz) * 1.06];
        const w = Math.hypot(b[0] - a[0], b[2] - a[2]);
        quad(M.tiles, b, a, top[i], top[j], [[w / 3, 0], [0, 0], [0.2, 1.4], [w / 3 - 0.2, 1.4]]);
      }
    }
    const ry = h;
    for (const t of THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(...p)), [])) {
      const k = tiled ? 0.3 : 1, yy = tiled ? h + 1 : h;
      let P = t.map(i => [cx + (ring[i][0] - cx) * k, yy, cz + (ring[i][1] - cz) * k]);
      if ((P[1][2] - P[0][2]) * (P[2][0] - P[0][0]) - (P[1][0] - P[0][0]) * (P[2][2] - P[0][2]) < 0) P = [P[0], P[2], P[1]];
      if (!tiled) tri(bin(M.roof, cx, cz), P, flatUV(P, 3), WHITE);
    }
    if (!tiled) {
      if (R() < 0.45) tanks.push({ x: cx + R() - 0.5, y: ry, z: cz + R() - 0.5, a: R() * 3 });
      if (R() < 0.3) dishes.push({ x: cx + 1.2, y: ry, z: cz + 1, a: R() * 6 });
    }
  }

  /* --- park, ağaç, direk --- */
  const trunks = [], crowns = [], palms = [], fronds = [], lamps = [], heads = [], glows = [], pools = [];
  const tree = (x, z, s) => {
    if (onRoad(x, z)) return;
    trunks.push({ x, z, s }); addPost(x, z, 0.35);
    for (let i = 0; i < 4; i++) crowns.push({ x: x + (R() - 0.5) * 1.6 * s, y: (3.1 + R() * 1.6) * s, z: z + (R() - 0.5) * 1.6 * s, a: R() * 7, s: s * (0.8 + R() * 0.4) });
  };
  for (const f of MAP.parks) {
    const ring = pairs(f), xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
    for (const t of THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(...p)), [])) {
      let P = t.map(i => [ring[i][0], 0.004, ring[i][1]]);
      if ((P[1][2] - P[0][2]) * (P[2][0] - P[0][0]) - (P[1][0] - P[0][0]) * (P[2][2] - P[0][2]) < 0) P = [P[0], P[2], P[1]];
      tri(bin(M.grass, P[0][0], P[0][2]), P, flatUV(P, 4), new THREE.Color(0x8fae6a));
    }
    for (let x = Math.min(...xs); x < Math.max(...xs); x += 9) for (let z = Math.min(...zs); z < Math.max(...zs); z += 9) {
      const px = x + R() * 6, pz = z + R() * 6;
      if (inRing(px, pz, ring) && R() < 0.7 && !solidAt(px, pz, 1.5) && nearestRoad(px, pz).d > 9) tree(px, pz, 0.8 + R() * 0.7);
    }
  }
  for (const e of edges) {
    if (e.type === 'dar') continue;
    for (const side of [-1, 1]) for (let s = 12, k = side > 0 ? 0 : 1; s < e.len - 8; s += 21, k++) {
      const p = pointOn(e, s), off = side * (e.w / 2 + 0.55), x = p.x - p.dz * off, z = p.z + p.dx * off;
      if (k % 2 === 0) {
        if (solidAt(x, z, 0.6) || onRoad(x, z, 0.1)) continue;
        const a = Math.atan2(p.dz * side, -p.dx * side);
        lamps.push({ x, z, a }); addPost(x, z, 0.2);
        const hx = x + Math.sin(a) * 1.7, hz = z + Math.cos(a) * 1.7;
        heads.push({ x: hx, y: 6.9, z: hz, a }); glows.push(hx, 6.8, hz); pools.push({ x: hx + Math.sin(a) * 1.2, y: 0.075, z: hz + Math.cos(a) * 1.2 });
      } else if (e.walk >= 2.2 && e.type !== 'kopru' && R() < 0.45) {
        const o2 = side * (e.w / 2 + e.walk - 0.5), tx = p.x - p.dz * o2, tz = p.z + p.dx * o2;
        if (!solidAt(tx, tz, 1.2)) tree(tx, tz, 0.65 + R() * 0.3);
      }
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
    if (e.walk < 1.2) continue;
    for (const side of [-1, 1]) {
      const spot = (s, inset) => { const p = pointOn(e, s), o = side * (e.w / 2 + inset); return { x: p.x - p.dz * o, z: p.z + p.dx * o, a: Math.atan2(p.dz * side, -p.dx * side) }; };
      if (e.type === 'ana') for (let s = 15; s < e.len - 15; s += 3.4) { const q = spot(s, 0.35); if (!onRoad(q.x, q.z, 0.1)) bollards.push({ ...q, y: 0.14 }); }
      for (let s = 24; s < e.len - 20; s += 41) { const q = spot(s + R() * 6, Math.max(0.5, e.walk - 0.5)); if (!solidAt(q.x, q.z, 0.4) && !onRoad(q.x, q.z, 0.1)) { (R() < 0.5 ? bins2 : benches).push({ ...q, y: 0.14 }); addPost(q.x, q.z, 0.4); } }
      if (side > 0 && e.walk >= 2.2 && e.i % 5 === 0 && e.len > 60) { const q = spot(e.len / 2 + 8, e.walk - 1.1); if (!solidAt(q.x, q.z, 1) && !onRoad(q.x, q.z, 0.3)) { stops.push({ ...q, y: 0.14 }); addBox(q.x, q.z, 1.7, 0.5, q.a, { low: true }); } }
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
  const placed = [];
  nodes.forEach((n, i) => {
    if (n.adj.length < 3 || n.adj.filter(e => e.type === 'ana' || e.type === 'cadde').length < 3 || placed.some(o => Math.hypot(o.x - n.x, o.z - n.z) < 90)) return;
    placed.push(n); signals.add(i);
    for (const e of n.adj) {
      if (e.type === 'kopru' || e.len < 14) continue;
      const fromA = e.a === i, p = pointOn(e, fromA ? radius[i] + 1.5 : e.len - radius[i] - 1.5);
      const dx = fromA ? -p.dx : p.dx, dz = fromA ? -p.dz : p.dz, off = e.w / 2 + 0.7;
      const x = p.x - dz * off, z = p.z + dx * off, a = Math.atan2(-dx, -dz), ew = Math.abs(dx) > Math.abs(dz) ? 2 : 0;
      if (solidAt(x, z) || onRoad(x, z, 0.1)) continue;
      poles.push({ x, z }); cases.push({ x, y: 3.5, z, a }); addPost(x, z, 0.18);
      lights[ew].push({ x: x + Math.sin(a) * 0.17, y: 3.78, z: z + Math.cos(a) * 0.17, a }); lights[ew + 1].push({ x: x + Math.sin(a) * 0.17, y: 3.22, z: z + Math.cos(a) * 0.17, a });
    }
  });
  instanced(group, new THREE.CylinderGeometry(0.07, 0.1, 3.4, 8).translate(0, 1.7, 0), std2(0x2c2f33, { metalness: 0.6 }), poles);
  instanced(group, new THREE.BoxGeometry(0.34, 0.95, 0.3), std2(0x17181a), cases);
  lights.forEach((l, i) => instanced(group, new THREE.CircleGeometry(0.12, 12), lampMats[i], l, false));

  /* --- köprüler: ayaklar, güverte altı, kuleler --- */
  const cyl = (mat, r0, r1, h, x, y, z, seg = 16) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; group.add(o); return o; };
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd8c9a8, map: TEX.stacked_stone_wall.diff, normalMap: TEX.stacked_stone_wall.nor, roughness: 0.85 });
  const lead = new THREE.MeshStandardMaterial({ color: 0x6f8590, metalness: 0.6, roughness: 0.4 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffd27a, metalness: 1, roughness: 0.25, emissive: 0x6b4a10 });
  for (const e of edges) {
    if (!e.bridge) continue;
    const h = e.w / 2;
    for (const side of [-1, 1]) for (let s = 0; s < e.len; s += 8) {
      const a = pointOn(e, s), b = pointOn(e, Math.min(e.len, s + 8)), o = side * (h + 0.2);
      const A = [a.x - a.dz * o, a.z + a.dx * o], B = [b.x - b.dz * o, b.z + b.dx * o];
      const c = [[A[0], -1.4, A[1]], [B[0], -1.4, B[1]], [B[0], 0.01, B[1]], [A[0], 0.01, A[1]]];
      quad(M.concrete, ...(side > 0 ? [c[1], c[0], c[3], c[2]] : c), [[0, 0], [3, 0], [3, 0.5], [0, 0.5]]);
    }
    for (let s = 20; s < e.len - 10; s += 34) { const p = pointOn(e, s); for (const o of [-h * 0.6, h * 0.6]) cyl(stoneMat, 1.2, 1.5, 5, p.x - p.dz * o, -3.5, p.z + p.dx * o, 10); }
  }
  for (const name of ['Galata Köprüsü', 'Atatürk Köprüsü']) {
    const list = edges.filter(e => e.bridge && e.name === name);
    if (!list.length) continue;
    const e = list.sort((a, b) => b.len - a.len)[0];
    if (name === 'Galata Köprüsü') for (const f of [0.38, 0.62]) for (const side of [-1, 1]) {
      const p = pointOn(e, e.len * f), o = side * (e.w / 2 + 2.6), x = p.x - p.dz * o, z = p.z + p.dx * o;
      cyl(stoneMat, 2.3, 2.6, 15, x, 2.5, z, 8); cyl(lead, 0.1, 2.9, 4, x, 12, z, 8); cyl(gold, 0.12, 0.12, 2.4, x, 15, z, 6);
    }
  }

  /* --- simge yapılar --- */
  const mesh = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; group.add(o); return o; };
  const dome = r => new THREE.SphereGeometry(r, 36, 18, 0, 6.283, 0, Math.PI / 2);
  for (const m of MAP.marks) {
    const { x, z, s } = m;
    if (m.k === 'galata') {
      const r = Math.max(5.5, 9 * s);
      cyl(stoneMat, r * 0.92, r, 36, x, 18, z, 28); cyl(stoneMat, r * 1.16, r * 1.16, 1.2, x, 36.5, z, 28);
      cyl(M.facades[2], r * 0.86, r * 0.86, 7, x, 40.5, z, 24); cyl(stoneMat, r, r, 0.8, x, 44.4, z, 28);
      mesh(new THREE.ConeGeometry(r, 16, 28), lead, x, 52.8, z); cyl(gold, 0.15, 0.15, 5, x, 63, z, 6); addPost(x, z, r);
    } else if (m.k === 'saat') {
      /* saat kulesi */
      mesh(new THREE.BoxGeometry(7.4, 1.2, 7.4), stoneMat, x, 0.6, z); mesh(new THREE.BoxGeometry(4.6, 17, 4.6), stoneMat, x, 9.5, z);
      mesh(new THREE.BoxGeometry(5.6, 0.7, 5.6), stoneMat, x, 18.3, z); mesh(new THREE.BoxGeometry(3.6, 4.4, 3.6), stoneMat, x, 20.8, z);
      const face = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, g => { g.fillStyle = '#f5efdc'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = '#2a2118'; g.lineWidth = 6; g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(64, 20); g.lineTo(64, 64); g.lineTo(96, 76); g.stroke(); }), transparent: true, emissive: 0x554a30 });
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, o = mesh(new THREE.PlaneGeometry(2.8, 2.8), face, x + Math.sin(a) * 1.82, 20.9, z + Math.cos(a) * 1.82); o.rotation.y = a; o.castShadow = false; }
      mesh(new THREE.ConeGeometry(3, 4.6, 8), lead, x, 25.3, z); cyl(gold, 0.08, 0.08, 2.4, x, 28.6, z, 6); addPost(x, z, 3.6);
    } else {
      mesh(new THREE.BoxGeometry(34 * s, 14, 30 * s), stoneMat, x, 7, z);
      cyl(stoneMat, 11.5 * s, 12 * s, 4, x, 16, z, 24); mesh(dome(11 * s), lead, x, 18, z); mesh(new THREE.ConeGeometry(0.6, 5, 8), gold, x, 18 + 11 * s + 2, z);
      for (const [dx, dz] of [[-12, -10], [12, -10], [-12, 10], [12, 10]]) mesh(dome(5 * s), lead, x + dx * s, 14, z + dz * s);
      for (const [dx, dz] of [[-18, -16], [18, -16], [-18, 16], [18, 16]]) {
        const px = x + dx * s, pz = z + dz * s;
        cyl(stoneMat, 0.9, 1.2, 44, px, 22, pz, 12); for (const y of [27, 37]) cyl(stoneMat, 1.8, 1.1, 1.4, px, y, pz, 12);
        mesh(new THREE.ConeGeometry(1.2, 10, 12), lead, px, 49, pz); addPost(px, pz, 1.2);
      }
      const c = [[x - 17 * s, z - 15 * s], [x + 17 * s, z - 15 * s], [x + 17 * s, z + 15 * s], [x - 17 * s, z + 15 * s]];
      addPoly(c); c.forEach((p, i) => { const q = c[(i + 1) % 4]; addSeg(p[0], p[1], q[0], q[1]); });
    }
  }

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
  wn.repeat.set(140, 140);
  water = new THREE.Mesh(new THREE.PlaneGeometry(size.x * 2 + 800, size.z * 2 + 800).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0f4256, roughness: 0.07, metalness: 0.65, normalMap: wn, normalScale: new THREE.Vector2(0.6, 0.6) }));
  water.position.y = -2.2; group.add(water);
  const hillM = new THREE.MeshStandardMaterial({ color: 0x45563f, roughness: 1 });
  for (let i = 0; i < 46; i++) {
    const a = i / 46 * 6.283, x = Math.cos(a) * (size.x + 420 + R() * 200), z = Math.sin(a) * (size.z + 420 + R() * 200);
    const h = mesh(new THREE.SphereGeometry(1, 12, 8), hillM, x, -6, z); h.scale.set(220 + R() * 160, 40 + R() * 80, 220 + R() * 120); h.castShadow = false;
  }
  flush(group);
  const std0 = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.6, ...o });
  instanced(group, new THREE.BoxGeometry(0.12, 0.12, 1).translate(0, 1.02, 0), std0(0x3b4650), rails);
  instanced(group, new THREE.BoxGeometry(0.09, 1.05, 0.09).translate(0, 0.52, 0), std0(0x3b4650), posts2, false);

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

  /* yön tabelaları: gerçek cadde adları */
  const signs = new Map();
  for (const e of edges) if (e.name && (e.type === 'ana' || e.type === 'cadde') && e.len > 55 && !signs.has(e.name)) signs.set(e.name, e);
  const boardGeo = new THREE.PlaneGeometry(4.6, 0.95);
  for (const [name, e] of signs) {
    const p = pointOn(e, e.len * 0.3), off = e.w / 2 + 1, x = p.x - p.dz * off, z = p.z + p.dx * off;
    if (solidAt(x, z, 0.5) || onRoad(x, z, 0.1)) continue;
    const t = canvasTex(512, 112, g => { g.fillStyle = '#123f8f'; g.fillRect(0, 0, 512, 112); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(7, 7, 498, 98); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 50px system-ui'; g.fillText(name, 256, 74, 470); });
    const m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, roughness: 0.6, side: THREE.DoubleSide }); lit.push([m, 0.06, 0.55]);
    const yaw = Math.atan2(-p.dx, -p.dz);
    mesh(boardGeo, m, x, 3.5, z).rotation.y = yaw; cyl(lead, 0.07, 0.07, 3.1, x, 1.5, z, 8); addPost(x, z, 0.2);
  }
}

export function setNight(t) {
  for (const [m, d, n, prop] of lit) {
    const v = d + (n - d) * t.night;
    if (prop === 'opacity') { m.opacity = v; m.visible = v > 0.02; } else m.emissiveIntensity = v;
  }
  for (const m of roadMats) { m.roughness = 1 - t.wet * 0.72; m.metalness = t.wet * 0.25; m.color.setScalar(0.78 * (1 - t.wet * 0.35)); m.envMapIntensity = 1 + t.wet * 0.6; }
}
