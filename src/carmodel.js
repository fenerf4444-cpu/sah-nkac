/* Özgün klasik sedan / minibüs / kamyonet modelleri (kod ile üretilir). +z ileri. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MeshoptSimplifier } from 'meshoptimizer';
import { canvasTex } from './gfx.js';
import { lit } from './world.js';

export const simplifierReady = MeshoptSimplifier.ready;

const std = o => new THREE.MeshStandardMaterial(o);
let SH;
function shared() {
  if (SH) return SH;
  SH = {
    glass: new THREE.MeshPhysicalMaterial({ color: 0x1b2c38, metalness: 0.85, roughness: 0.03, transparent: true, opacity: 0.8, envMapIntensity: 1.5, side: THREE.DoubleSide }),
    chrome: std({ color: 0xe8ecef, metalness: 1, roughness: 0.14 }),
    black: std({ color: 0x0c0d0f, roughness: 0.6 }),
    tire: std({ color: 0x141414, roughness: 0.92 }),
    disc: std({ color: 0x55585c, metalness: .8, roughness: .45 }),
    rim: std({ color: 0xc9ced3, metalness: 0.95, roughness: 0.28 }),
    head: std({ color: 0xffffff, emissive: 0xfff2cf, emissiveIntensity: 0.4, roughness: 0.15, metalness: 0.3 }),
    amber: std({ color: 0xff9d1e, emissive: 0x7a3c00, roughness: 0.3 }),
    interior: std({ color: 0x241c18, roughness: 0.9 }),
    skin: std({ color: 0xc08a66, roughness: 0.8 }),
  };
  lit.push([SH.head, 0.25, 1.15]);
  return SH;
}
export const paintMat = color => new THREE.MeshPhysicalMaterial({ color, metalness: 0.62, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.55 });
const plate = text => std({ map: canvasTex(256, 64, g => {
  g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#1746a2'; g.fillRect(0, 0, 28, 64);
  g.fillStyle = '#fff'; g.font = '700 16px system-ui'; g.fillText('TR', 4, 54);
  g.fillStyle = '#111'; g.font = '800 40px system-ui'; g.textAlign = 'center'; g.fillText(text, 142, 46, 216);
}), roughness: 0.4 });

const WR = 0.33;
function beam(a, b, t, t2 = t) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  const g = new THREE.BoxGeometry(t, t2, d.length());
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize()));
  return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}
const rbox = (w, h, d, r, x, y, z) => new RoundedBoxGeometry(w, h, d, 2, r).translate(x, y, z);
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/* kesit halkalarından örgü; pick(i, k) hangi listeye gideceğini söyler */
const toGeo = (P, crease) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  return toCreasedNormals(g, crease);
};
function loft(zs, ring, pick, caps, crease) {
  const R = zs.map(ring), n = R[0].length, out = [[], []];
  const v = (i, k) => [R[i][k][0], R[i][k][1], zs[i]];
  for (let i = 0; i < zs.length - 1; i++) for (let k = 0; k < n - (caps ? 0 : 1); k++) {
    const a = v(i, k), b = v(i, (k + 1) % n), c = v(i + 1, k), d = v(i + 1, (k + 1) % n);
    out[pick((zs[i] + zs[i + 1]) / 2, k, n)].push(...a, ...b, ...d, ...a, ...d, ...c);
  }
  if (caps) for (const [i, flip] of [[0, true], [zs.length - 1, false]]) for (let k = 1; k < n - 1; k++)
    out[0].push(...v(i, 0), ...v(i, flip ? k + 1 : k), ...v(i, flip ? k : k + 1));
  return out.map(P => P.length ? toGeo(P, crease) : null);
}
const curve = (pts, z) => {
  let i = 1; while (i < pts.length - 1 && pts[i][0] < z) i++;
  const [a, va] = pts[i - 1], [b, vb] = pts[i], t = Math.max(0, Math.min(1, (z - a) / (b - a)));
  return va + (vb - va) * t;
};

/* gerçek dünya oranları: üst çizgi, genişlik, cam kabini */
const STYLES = {
  classic: { top: [[-2.16, .82], [-2.08, .93], [-1.2, .95], [-.9, .92], [.95, .92], [1.2, .89], [2.0, .83], [2.14, .74]],
    wid: [[-2.16, .76], [-2.0, .815], [-1, .84], [1, .84], [2.0, .81], [2.14, .76]], cab: [[-1.22, .93], [-.8, 1.4], [-.66, 1.445], [.28, 1.45], [.44, 1.41], [1.05, .93]],
    roof: [-.76, .4], wBelt: .79, wRoof: .64, axle: [1.32, -1.4], sill: .27, crease: .55, cz: -.8, bz: -.14 },
  sedan: { top: [[-2.2, .9], [-2.08, 1.04], [-1.4, 1.03], [-1.0, .98], [.6, .93], [1.1, .9], [1.8, .8], [2.08, .7], [2.2, .55]],
    wid: [[-2.2, .72], [-2.0, .84], [-1.2, .885], [1.2, .885], [1.9, .84], [2.2, .7]], cab: [[-1.55, 1.02], [-.85, 1.38], [-.55, 1.45], [-.15, 1.47], [.15, 1.42], [1.15, .91]],
    roof: [-.75, .12], wBelt: .815, wRoof: .63, axle: [1.36, -1.34], sill: .26, crease: .8, cz: -.95, bz: -.2 },
  hatch: { top: [[-2.0, .8], [-1.92, 1.02], [-1.2, 1.02], [.6, .95], [1.2, .9], [1.8, .8], [2.05, .68], [2.14, .55]],
    wid: [[-2.0, .76], [-1.8, .855], [1.1, .865], [1.85, .82], [2.14, .7]], cab: [[-1.96, 1.02], [-1.78, 1.4], [-1.4, 1.5], [-.3, 1.54], [.15, 1.48], [1.15, .92]],
    roof: [-1.7, .1], wBelt: .805, wRoof: .65, axle: [1.34, -1.3], sill: .27, crease: .8, cz: -1.3, bz: -.25 },
  suv: { top: [[-2.18, .95], [-2.1, 1.14], [.7, 1.1], [1.3, 1.06], [1.9, .98], [2.14, .86], [2.2, .7]],
    wid: [[-2.18, .82], [-2.0, .92], [1.2, .93], [1.9, .89], [2.2, .76]], cab: [[-2.12, 1.14], [-1.95, 1.68], [-1.6, 1.78], [0, 1.8], [.4, 1.72], [1.15, 1.08]],
    roof: [-1.85, .35], wBelt: .86, wRoof: .72, axle: [1.38, -1.34], sill: .38, crease: .7, cz: -1.45, bz: -.2 },
  van: { top: [[-2.25, .9], [-2.15, 1.12], [1.7, 1.12], [2.05, 1.0], [2.2, .8]],
    wid: [[-2.25, .85], [-2.1, .92], [1.8, .92], [2.2, .83]], cab: [[-2.22, 1.12], [-2.18, 2.15], [-1.9, 2.3], [1.0, 2.3], [1.35, 2.18], [2.02, 1.08]],
    roof: [-2.1, 1.3], wBelt: .9, wRoof: .82, axle: [1.45, -1.4], sill: .34, crease: .7, cz: -1.75, bz: -.45 },
};

function bodyGeo(S) {
  const set = new Set(S.top.map(p => p[0]));
  for (const wz of S.axle) for (let k = -7; k <= 7; k++) set.add(wz + k * .064);
  const zf = S.top.at(-1)[0], zr = S.top[0][0];
  const ring = z => {
    const yt = curve(S.top, z), w = curve(S.wid, z);
    let yb = z < zr + .55 ? S.sill + .2 : z > zf - .5 ? S.sill + .11 : S.sill;
    for (const wz of S.axle) if (Math.abs(z - wz) < .43) yb = Math.max(yb, WR + Math.sqrt(.43 * .43 - (z - wz) ** 2) - .02);
    const m = y => Math.max(yb + .02, y);
    const half = [[w * .84, yb], [w * .965, yb + .05], [w, m(yt - .34)], [w * 1.008, m(yt - .2)], [w * .99, m(yt - .09)], [w * .955, m(yt - .03)], [w * .86, yt], [w * .45, yt + .03], [0, yt + .04]];
    return [[0, yb], ...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
  };
  return loft([...set].sort((a, b) => a - b), ring, () => 0, true, S.crease)[0];
}
function cabGeo(S) {
  const [a, b] = [S.cab[0][0], S.cab.at(-1)[0]], hmax = Math.max(...S.cab.map(p => p[1]));
  const set = new Set([...S.cab.map(p => p[0]), ...S.roof, S.cz]);
  const ring = z => {
    const h = curve(S.cab, z), yb = Math.min(curve(S.top, z), h) - .01, f = Math.max(0, (h - yb) / (hmax - yb)), wT = S.wBelt + (S.wRoof - S.wBelt) * f;
    const half = [[S.wBelt, yb], [S.wBelt + (wT - S.wBelt) * .62, yb + (h - yb) * .6], [wT, h - .07 * Math.min(1, f)], [wT * .87, h - .012], [wT * .45, h + .012], [0, h + .02]];
    return [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
  };
  const pick = (z, k, n) => {
    const s = Math.min(k, n - 2 - k), roof = z > S.roof[0] && z < S.roof[1];
    if (s === 2) return 0;                      /* direkler ve tavan kenarı */
    if (s > 2) return roof ? 0 : 1;             /* tavan / ön-arka cam */
    return z < S.cz ? 0 : 1;                    /* kalın arka direk, yan camlar */
  };
  return { geo: loft([...set].filter(z => z >= a && z <= b).sort((x, y) => x - y), ring, pick, false, .6), ring };
}
function wheelGeo(modern) {
  const tire = new THREE.LatheGeometry([[.215, -.11], [.27, -.122], [.31, -.112], [.328, -.085], [.33, -.04], [.322, -.033], [.333, -.026], [.333, .026], [.322, .033], [.33, .04], [.328, .085], [.31, .112], [.27, .122], [.215, .11]].map(p => new THREE.Vector2(...p)), 32).rotateZ(Math.PI / 2);
  const rim = [new THREE.CylinderGeometry(.222, .222, .2, 24, 1, true).rotateZ(Math.PI / 2)];
  for (const s of [-1, 1]) {
    rim.push(new THREE.TorusGeometry(.212, .018, 10, 44).rotateY(Math.PI / 2).translate(s * .1, 0, 0));
    rim.push(new THREE.CylinderGeometry(modern ? .06 : .115, modern ? .06 : .12, .035, 20).rotateZ(Math.PI / 2).translate(s * .1, 0, 0));
    if (modern) for (let k = 0; k < 5; k++) for (const d of [-.17, .17]) rim.push(new THREE.BoxGeometry(.028, .16, .03).translate(s * .092, .13, 0).rotateX(k * Math.PI * .4 + d));
    else for (let k = 0; k < 10; k++) rim.push(new THREE.BoxGeometry(.028, .11, .04).translate(s * .086, .16, 0).rotateX(k * Math.PI / 5));
  }
  return { tire, rim: mergeGeometries(rim.map(p => p.index ? p : mergeVertices(p))), disc: new THREE.CylinderGeometry(.18, .18, .05, 24).rotateZ(Math.PI / 2) };
}
const WG = {};
function wheel(modern) {
  const S = shared(), G = WG[modern] ||= wheelGeo(modern), g = new THREE.Group();
  g.add(new THREE.Mesh(G.tire, S.tire), new THREE.Mesh(G.rim, S.rim), new THREE.Mesh(G.disc, S.disc));
  return g;
}
let shadowMat;
function contactShadow(len, w) {
  shadowMat ||= new THREE.MeshBasicMaterial({ map: canvasTex(128, 256, g => {
    g.filter = 'blur(13px)'; g.fillStyle = 'rgba(0,0,0,.82)'; g.beginPath(); g.roundRect(24, 26, 80, 204, 24); g.fill();
  }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.45, len * 1.22).rotateX(-Math.PI / 2), shadowMat);
  m.position.y = .055; m.renderOrder = 1; return m;
}
const decal = (w, h, draw, o = {}) => std({ map: canvasTex(w, h, draw), transparent: true, roughness: .3, metalness: .3, polygonOffset: true, polygonOffsetFactor: -4, ...o });
let POL;
function policeMats() {
  return POL ||= {
    side: decal(1024, 192, g => {
      g.fillStyle = '#10398f'; g.beginPath(); g.moveTo(0, 60); g.lineTo(1024, 60); g.lineTo(1024, 150); g.lineTo(0, 150); g.fill();
      g.fillStyle = '#2f9bdc'; g.fillRect(0, 42, 1024, 14); g.fillStyle = '#d3202f'; g.fillRect(0, 156, 1024, 14);
      g.fillStyle = '#fff'; g.font = '900 86px system-ui'; g.textAlign = 'center'; g.fillText('POLİS', 512, 137);
      g.font = '800 44px system-ui'; g.fillText('112', 850, 122); g.fillText('★', 180, 122);
    }),
    top: decal(512, 160, g => { g.fillStyle = '#10398f'; g.font = '900 120px system-ui'; g.textAlign = 'center'; g.fillText('POLİS', 256, 124); }),
    black: std({ color: 0x101114, roughness: .45, metalness: .5 }),
  };
}

/* ---------- modifiye parçaları (oyuncunun Şahin'i) ---------- */
function styleRim(spin, kind, S) {
  const [tire, rim, disc] = spin.children;
  const chrome = S.chrome, black = std({ color: 0x0b0c0f, metalness: .8, roughness: .3 }), red = std({ color: 0xd11226, metalness: .6, roughness: .3 });
  const gold = std({ color: 0xd9a834, metalness: 1, roughness: .22 });
  rim.visible = false; disc.material = kind === 4 ? red : disc.material;
  const add = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = true; spin.add(x); };
  for (const s of [-1, 1]) {
    const face = s * .1, lip = kind === 3 ? .258 : .24;
    add(new THREE.TorusGeometry(lip, kind === 3 ? .034 : .02, 10, 36).rotateY(Math.PI / 2).translate(s * (kind === 3 ? .13 : .11), 0, 0), chrome);
    add(new THREE.CylinderGeometry(.065, .08, .06, 14).rotateZ(Math.PI / 2).translate(face, 0, 0), kind === 4 ? red : chrome);
    const m = kind === 2 ? gold : kind === 4 ? black : chrome;
    if (kind === 1) for (let k = 0; k < 28; k++) add(new THREE.BoxGeometry(.012, .2, .012).translate(face - s * .012, .13, k % 2 ? .022 : -.022).rotateX(k * Math.PI / 14), m);
    else if (kind === 3) for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(.03, .2, .075).translate(s * .05, .13, 0).rotateX(k * Math.PI / 2), m);
    else for (let k = 0; k < 5; k++) for (const d of [-.16, .16]) add(new THREE.BoxGeometry(.035, .18, .032).translate(face - s * .008, .14, 0).rotateX(k * Math.PI * .4 + d), m);
  }
}
function addMods({ M, S, paint, two, add, st, W, Y, zf, zr }) {
  const trim = M.chrome ? S.chrome : S.black;
  if (M.fender) for (const wz of st.axle) for (const s of [-1, 1]) { /* geniş çamurluk */
    const arch = new THREE.TorusGeometry(.47, .075, 8, 28, Math.PI).rotateY(Math.PI / 2).scale(1.5, 1, 1).translate(s * (W(wz) + .03), WR - .01, wz);
    add(M.fender === 2 ? S.black : paint, arch);
    if (M.chrome) add(S.chrome, new THREE.TorusGeometry(.545, .012, 6, 28, Math.PI).rotateY(Math.PI / 2).translate(s * (W(wz) + .08), WR - .01, wz));
  }
  if (M.wing === 1) add(two || paint, rbox(1.46, .07, .22, .03, 0, Y(zr + .12) + .07, zr + .12));
  if (M.wing === 2) { /* GT kanat */
    const y = Y(zr + .3) + .34;
    add(two || S.black, rbox(1.72, .045, .34, .02, 0, y, zr + .22));
    for (const s of [-1, 1]) add(trim, box(.05, .34, .1, s * .5, y - .17, zr + .28), box(.035, .18, .4, s * .87, y + .02, zr + .22));
  }
  if (M.lip) { /* karlık, marşpiyel, kırmızı sis */
    add(S.black, rbox(1.76, .035, .26, .015, 0, .27, zf + .02), rbox(1.76, .035, .3, .015, 0, .27, zr + .06));
    for (const s of [-1, 1]) add(S.black, rbox(.1, .11, 1.9, .03, s * (W(0) + .02), st.sill - .02, 0));
    add(S.chrome, box(1.8, .012, .012, 0, .29, zf + .19));
    const red = std({ color: 0xff1a22, emissive: 0xff0a14, emissiveIntensity: 1.6 });
    for (const s of [-1, 1]) add(red, rbox(.2, .07, .04, .015, s * .55, .37, zf + .02));
    for (const s of [-1, 1]) add(std({ color: 0xd9a834, metalness: 1, roughness: .25 }), beam([s * .32, .48, zf + .1], [s * .62, .28, zf + .18], .016));
  }
  const pipe = (r, len, x, y) => { add(S.chrome, new THREE.CylinderGeometry(r, r * .82, len, 20, 1, true).rotateX(Math.PI / 2).translate(x, y, zr - len * .3)); add(S.black, new THREE.CircleGeometry(r * .9, 18).rotateY(Math.PI).translate(x, y, zr - len * .5)); };
  if (M.exhaust === 1) for (const x of [-.6, -.44]) pipe(.062, .34, x, .34);
  if (M.exhaust === 2) { pipe(.13, .5, -.52, .36); pipe(.13, .5, .52, .36); }
  if (M.chrome) { /* boydan boya krom */
    for (const s of [-1, 1]) add(S.chrome, box(.022, .07, 3.9, s * (W(0) + .006), st.sill + .09, -.02), box(.02, .025, 3.9, s * (W(0) + .004), Y(0) - .03, -.02));
    add(S.chrome, box(1.5, .025, .03, 0, Y(zr + .05) - .02, zr - .02), rbox(.9, .24, .03, .02, 0, .65, zf + .002));
  }
  if (M.neon) {
    const c = [0, 0x1f7bff, 0xa23bff, 0xff2038, 0x22ff88][M.neon];
    add(new THREE.MeshBasicMaterial({ map: canvasTex(128, 256, g => { g.filter = 'blur(16px)'; g.fillStyle = '#fff'; g.fillRect(34, 36, 60, 184); }), color: c, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false }),
      new THREE.PlaneGeometry(2.9, 5.2).rotateX(-Math.PI / 2).translate(0, .07 + [0, .065, .125][M.drop || 0], 0));
  }
  if (M.banner && M.roof !== 2) { /* ön cam yazısı */
    const top = M.roof === 1 ? 1.2 : 1.38;
    add(decal(512, 96, g => { g.fillStyle = '#fff'; g.font = 'italic 900 58px system-ui'; g.textAlign = 'center'; g.fillText(M.banner, 256, 68, 500); }, { emissive: 0x333333 }),
      new THREE.PlaneGeometry(1.0, .19).rotateX(-(M.roof === 1 ? 1.15 : .9)).translate(0, top - .07, M.roof === 1 ? .66 : .6));
  }
}

/* kind: classic | sedan | hatch | suv | van */
export function makeCar({ kind = 'sedan', color = 0x8e1f1f, police = false, taxi = false, plateText = '34 ŞHN 71', hero = false, mod = null } = {}) {
  const M = mod || {}, base = STYLES[kind], modern = kind !== 'classic', paint = paintMat(police ? 0xf4f6f9 : color);
  let S = shared();
  if (hero) { /* oyuncunun aracı: hasar ve modifiye için kendine ait malzemeler */
    S = { ...S, glass: S.glass.clone(), head: S.head.clone(), chrome: S.chrome.clone() };
    if (M.tint) { S.glass.color.set(0x05070a); S.glass.opacity = 0.96; }
    if (M.light) { S.head.emissive.set([0, 0x2a7bff, 0xa23bff, 0xff2a2a][M.light]); S.head.color.set([0, 0x9cc4ff, 0xd3a8ff, 0xffb0b0][M.light]); }
    if (M.finish === 1) { paint.metalness = 0.15; paint.roughness = 0.75; paint.clearcoat = 0; }
    if (M.finish === 2) { paint.color.set(0xdfe6ee); paint.metalness = 1; paint.roughness = 0.08; paint.envMapIntensity = 1.6; }
    for (const m of [S.glass, S.head, S.chrome, paint]) m.userData.own = true;
  }
  /* tavan kesme: kabin yüksekliği kemer çizgisine doğru basılır */
  let st = base;
  if (M.roof === 1) st = { ...base, cab: base.cab.map(([z, y]) => [z, 0.93 + (y - 0.93) * 0.62]) };
  const open = M.roof === 2;
  const two = M.finish === 3 ? std({ color: 0x050506, metalness: 0.25, roughness: 0.38, envMapIntensity: 0.5 }) : null;
  const loose = new Map(); /* kopabilen parçalar: tamponlar, aynalar */
  const drop = (name, mat, ...g) => { if (!hero) return add(mat, ...g); (loose.get(name) || loose.set(name, []).get(name)).push([mat, g]); };
  if (police) { paint.metalness = .25; paint.envMapIntensity = .9; }
  const parts = new Map();
  const add = (mat, ...g) => (parts.get(mat) || parts.set(mat, []).get(mat)).push(...g.filter(Boolean));
  const zf = st.top.at(-1)[0], zr = st.top[0][0], W = z => curve(st.wid, z), Y = z => curve(st.top, z);
  add(paint, bodyGeo(st));
  const cab = cabGeo(st);
  if (!open) { add(two || paint, cab.geo[0]); add(S.glass, cab.geo[1]); }
  else { /* üstü kesik: yalnız ön cam, çerçevesi ve koruma barı */
    const z0 = st.cab.at(-1)[0] - .02, y0 = .94, z1 = .5, y1 = 1.33;
    for (const s of [-1, 1]) { add(S.chrome, beam([s * .76, y0, z0], [s * .66, y1, z1], .05), beam([s * .62, .9, -.75], [s * .62, 1.28, -.75], .07)); }
    add(S.chrome, beam([-.66, y1, z1], [.66, y1, z1], .05), beam([-.62, 1.28, -.75], [.62, 1.28, -.75], .07));
    add(S.glass, new THREE.PlaneGeometry(1.36, Math.hypot(z0 - z1, y1 - y0)).rotateX(-Math.atan2(z0 - z1, y1 - y0)).translate(0, (y0 + y1) / 2, (z0 + z1) / 2));
  }
  if (two) add(two, box(1.3, .012, .95, 0, Y(1.55) + .045, 1.5), box(1.3, .012, .5, 0, Y(-1.75) + .045, -1.75));
  const at = (z, i) => cab.ring(z)[i];
  /* çamurluk kemerleri, davlumbaz */
  for (const wz of st.axle) {
    add(S.black, box(1.1, .34, .8, 0, .5, wz));
    for (const s of [-1, 1]) add(kind === 'suv' ? S.black : paint, new THREE.TorusGeometry(.432, kind === 'suv' ? .05 : .015, 6, 28, Math.PI).rotateY(Math.PI / 2).translate(s * (W(wz) - .006), WR - .01, wz));
  }
  for (const s of [-1, 1]) {
    const x = y => s * (W(y) + .004), yb = Y(.3);
    /* orta direk, cam çıtaları, kapı derzleri, kollar, aynalar */
    const p0 = at(st.bz, 0), p2 = at(st.bz, 2);
    if (!open) add(S.black, beam([s * p0[0], p0[1], st.bz], [s * p2[0], p2[1], st.bz], .045, .085));
    const [a, b] = [st.cz, st.cab.at(-1)[0] - .08];
    for (let z = a; !open && z < b - .01; z += .2) { const z2 = Math.min(b, z + .2), q = at(z, 0), r = at(z2, 0); add(modern ? S.black : S.chrome, beam([s * (q[0] + .006), q[1] + .012, z], [s * (r[0] + .006), r[1] + .012, z2], .022)); }
    for (const z of [st.cz - .12, st.bz, st.cab.at(-1)[0] - .12]) add(S.black, box(.008, yb - st.sill - .12, .012, x(z), (yb + st.sill) / 2 - .01, z));
    for (const z of [st.cz + .1, st.bz + .16]) add(modern ? paint : S.chrome, box(.028, .032, .16, x(z), Y(z) - .12, z));
    add(modern ? S.black : S.chrome, box(.012, modern ? .05 : .03, st.axle[0] - st.axle[1] - 1, x(0), modern ? st.sill + .07 : .66, (st.axle[0] + st.axle[1]) / 2));
    add(S.black, box(.05, .1, st.axle[0] - st.axle[1] - .9, s * (W(0) - .06), st.sill + .02, (st.axle[0] + st.axle[1]) / 2));
    const mz = st.cab.at(-1)[0] - .18, my = Y(mz) + .1;
    drop('ayna' + s, M.chrome ? S.chrome : paint, rbox(.2, .12, .13, .045, s * (W(mz) + .1), my, mz)); drop('ayna' + s, S.black, box(.1, .03, .06, s * (W(mz) + .01), my - .05, mz), box(.16, .09, .006, s * (W(mz) + .1), my, mz - .068));
  }
  const tail = std({ color: 0x9c0c0c, emissive: 0xff1508, emissiveIntensity: .35, roughness: .12, metalness: .3 });
  const fz = zf + .012, rz = zr - .012;
  if (hero) { /* yakından görünen ayrıntılar: silecek, paspas, benzin kapağı, sinyal, reflektör, kaput derzi */
    const wz0 = st.cab.at(-1)[0] - .06, red = std({ color: 0xb3121a, emissive: 0x3a0306, roughness: .2 });
    for (const x of [-.34, .24]) if (!open) add(S.black, beam([x, .975, wz0 - .02], [x + .46, 1.075, wz0 - .15], .016));
    for (const s of [-1, 1]) {
      add(S.black, box(.04, .3, .24, s * (W(st.axle[1]) - .1), .3, st.axle[1] - .42));
      add(S.amber, box(.014, .045, .11, s * (W(1.75) + .006), Y(1.75) - .2, 1.75));
      add(S.black, box(.006, .008, zf - wz0 - .2, s * W(1.5) * .82, Y(1.55) + .034, (zf + wz0) / 2));
      add(red, box(.16, .04, .012, s * .62, .4, rz - .006));
    }
    add(S.chrome, new THREE.CylinderGeometry(.065, .065, .016, 20).rotateZ(Math.PI / 2).translate(W(-1.75) + .004, .78, -1.75));
    add(S.black, box(.008, .008, .95, 0, Y(1.55) + .05, 1.55));
  }
  if (!modern) {
    for (const [z, d] of [[zf + .03, 1], [zr - .03, -1]]) {
      const who = d > 0 ? 'ontampon' : 'arkatampon';
      drop(who, S.chrome, rbox(1.66, .11, .14, .05, 0, .47, z));
      for (const s of [-1, 1]) { drop(who, S.chrome, rbox(.14, .1, .34, .04, s * .8, .47, z - d * .15)); drop(who, S.black, box(.07, .15, .05, s * .45, .47, z + d * .075)); }
    }
    add(S.black, box(.86, .19, .03, 0, .65, fz));
    for (let i = 0; i < 4; i++) add(S.chrome, box(.86, .012, .012, 0, .58 + i * .047, fz + .02));
    add(S.chrome, box(.9, .018, .02, 0, .752, fz + .01), new THREE.TorusGeometry(.05, .01, 8, 20).translate(0, .652, fz + .03));
    for (const s of [-1, 1]) {
      add(S.chrome, rbox(.29, .19, .04, .02, s * .58, .65, fz - .007));
      add(S.head, rbox(.25, .15, .04, .02, s * .58, .65, fz + .01));
      add(S.amber, box(.08, .06, .03, s * .7, .535, fz), box(.09, .17, .052, s * .66, .7, rz - .002));
      add(tail, rbox(.38, .17, .05, .02, s * .52, .7, rz));
    }
    add(S.chrome, beam([.72, .94, -1.55], [.74, 1.7, -1.75], .008));
  } else {
    const hy = Y(zf - .1) - .05, ty = Y(zr + .06) - .14;
    add(paint, rbox(W(zf) * 2 - .02, .24, .2, .09, 0, st.sill + .19, zf - .07), rbox(W(zr) * 2, .28, .2, .09, 0, st.sill + .28, zr + .08));
    add(S.black, rbox(W(zf) * 1.3, .13, .05, .02, 0, st.sill + .13, zf + .02), rbox(.62, .13, .05, .02, 0, hy - .02, zf - .005), box(W(zr) * 1.6, .09, .05, 0, st.sill + .16, zr - .005));
    for (let i = 0; i < 3; i++) add(S.chrome, box(.6, .008, .012, 0, hy - .06 + i * .04, zf + .022));
    for (const s of [-1, 1]) {
      add(S.black, rbox(.36, .12, .09, .035, s * (W(zf) - .21), hy, zf - .03));
      add(S.head, rbox(.29, .055, .04, .018, s * (W(zf) - .22), hy + .015, zf + .012));
      add(S.head, box(.09, .025, .02, s * (W(zf) - .17), st.sill + .17, zf + .03));
      add(S.black, rbox(.4, .14, .08, .03, s * (W(zr) - .22), ty, zr + .01));
      add(tail, rbox(.36, .1, .05, .024, s * (W(zr) - .22), ty, rz));
      add(S.chrome, new THREE.CylinderGeometry(.05, .05, .08, 14).rotateX(Math.PI / 2).translate(s * .48, st.sill + .12, zr + .02));
    }
    add(S.black, new THREE.ConeGeometry(.04, .14, 6).rotateX(-1.2).translate(0, curve(st.cab, -.55) + .06, -.55));
  }
  const pm = plate(police ? '34 A 0112' : taxi ? '34 TDM 61' : plateText);
  add(pm, new THREE.PlaneGeometry(.52, .12).translate(0, modern ? st.sill + .26 : .48, zf + (modern ? .045 : .11)), new THREE.PlaneGeometry(.52, .12).rotateY(Math.PI).translate(0, modern ? st.sill + .36 : .68, zr - (modern ? .03 : .045)));
  /* iç mekân ve sürücü */
  const by = Y(0);
  add(S.interior, box(1.4, .05, 1.9, 0, by + .02, -.1), rbox(.42, .38, .15, .06, .34, by + .14, -.3), rbox(.42, .38, .15, .06, -.34, by + .14, -.3), box(1.34, .08, .24, 0, by + .06, .75));
  add(S.skin, new THREE.SphereGeometry(.095, 14, 10).translate(.34, by + .32, -.1));
  add(S.black, new THREE.SphereGeometry(.107, 14, 8, 0, 6.3, 0, 1.7).rotateX(-.45).translate(.34, by + .335, -.11), rbox(.4, .28, .2, .08, .34, by + .1, -.13), new THREE.TorusGeometry(.14, .016, 8, 22).rotateX(-.45).translate(.34, by + .12, .52));

  if (hero) addMods({ M, S, paint, two, add, st, W, Y, zf, zr });
  const body = new THREE.Group();
  const bake = (mat, list) => {
    const g = mergeGeometries(list.map(x => { const y = x.index ? x.toNonIndexed() : x; for (const k of Object.keys(y.attributes)) if (!['position', 'normal', 'uv'].includes(k)) y.deleteAttribute(k); return y; }));
    const m = new THREE.Mesh(g, mat); m.castShadow = mat !== S.glass; m.receiveShadow = true; return m;
  };
  for (const [mat, list] of parts) body.add(bake(mat, list));
  const falling = {};
  for (const [name, list] of loose) { const g = falling[name] = new THREE.Group(); for (const [mat, geo] of list) g.add(bake(mat, geo)); body.add(g); }
  const extra = {};
  const roofY = curve(st.cab, -.2);
  if (police) {
    const P = policeMats();
    for (const s of [-1, 1]) {
      const d = new THREE.Mesh(new THREE.PlaneGeometry(2.0, .375), P.side);
      d.position.set(s * (W(0) + .016), st.sill + .34, -.02); d.rotation.y = s * Math.PI / 2; body.add(d);
    }
    for (const [z, ry] of [[1.55, 0], [-1.82, Math.PI]]) {
      const d = new THREE.Mesh(new THREE.PlaneGeometry(.9, .28).rotateX(-Math.PI / 2), P.top);
      d.position.set(0, Y(z) + .048, z); d.rotation.y = ry; d.rotation.x = z > 0 ? (Y(z + .14) < Y(z - .14) ? .12 : 0) : 0; body.add(d);
    }
    const bars = [0xff1420, 0x1450ff].map(c => std({ color: c, emissive: c, emissiveIntensity: 1, roughness: .15 }));
    body.add(new THREE.Mesh(rbox(1.2, .05, .3, .02, 0, roofY + .06, -.2), P.black));
    for (let i = 0; i < 6; i++) body.add(new THREE.Mesh(rbox(.18, .1, .26, .035, -.48 + i * .192, roofY + .13, -.2), bars[i < 3 ? 0 : 1]));
    extra.bar = bars;
    for (const x of [-.45, .45]) body.add(new THREE.Mesh(box(.05, .42, .05, x, st.sill + .34, zf + .13), P.black));
    body.add(new THREE.Mesh(box(1.25, .05, .05, 0, st.sill + .5, zf + .13), P.black), new THREE.Mesh(box(1.25, .05, .05, 0, st.sill + .28, zf + .13), P.black));
    body.add(new THREE.Mesh(beam([-.6, Y(-1.8), -1.85], [-.6, Y(-1.8) + .7, -2.0], .01), P.black));
  }
  if (taxi) {
    const sign = decal(128, 48, g => { g.fillStyle = '#ffd21c'; g.fillRect(0, 0, 128, 48); g.fillStyle = '#111'; g.font = '900 32px system-ui'; g.textAlign = 'center'; g.fillText('TAKSİ', 64, 36); }, { emissive: 0x554400 });
    for (const [z, ry] of [[-.02, 0], [-.19, Math.PI]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.46, .16), sign); m.position.set(0, roofY + .13, z); m.rotation.y = ry; body.add(m); }
    body.add(new THREE.Mesh(box(.48, .18, .16, 0, roofY + .12, -.105), std({ color: 0xffd21c })));
  }

  const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt, contactShadow(zf - zr, W(0) * 2)); tilt.add(body);
  const wheels = [];
  for (const [wz, front] of [[st.axle[0], true], [st.axle[1], false]]) for (const s of [-1, 1]) {
    const hub = new THREE.Group(), spin = wheel(modern);
    if (hero && M.rim) styleRim(spin, M.rim, S);
    hub.position.set(s * (W(wz) - .085 + (M.fender ? .06 : 0)), WR, wz); hub.add(spin); root.add(hub);
    if (M.drop) spin.rotation.z = 0, hub.rotation.z = s * .035 * M.drop;
    spin.children.forEach(c => { c.castShadow = true; });
    wheels.push({ hub, spin, front });
  }
  const ride = [0, .065, .125][M.drop || 0]; tilt.position.y = -ride;
  return { root, tilt, body, wheels, paint, tail, falling, glass: S.glass, head: S.head, ride, roofOpen: open, ...extra };
}

/* uzak araçlar için meshoptimizer ile sadeleştirilmiş tek parça LOD */
export function withLOD(car) {
  const low = new THREE.Group();
  car.root.updateMatrixWorld(true);
  const byMat = new Map();
  car.root.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    const x = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(x.attributes)) if (!['position', 'normal'].includes(k)) x.deleteAttribute(k);
    (byMat.get(o.material) || byMat.set(o.material, []).get(o.material)).push(x);
  });
  for (const [mat, list] of byMat) {
    if (mat.map && !mat.transparent) continue;
    if (mat.map) continue;
    const g = mergeVertices(mergeGeometries(list), 1e-3);
    const idx = new Uint32Array(g.index.array), pos = g.attributes.position.array;
    const [out] = MeshoptSimplifier.simplify(idx, pos, 3, Math.floor(idx.length * 0.18 / 3) * 3, 0.03);
    if (!out.length) continue;
    g.setIndex(new THREE.BufferAttribute(out.slice(), 1));
    low.add(new THREE.Mesh(g, mat));
  }
  const lod = new THREE.LOD();
  const full = new THREE.Group(); full.add(car.tilt, ...car.wheels.map(w => w.hub));
  lod.addLevel(full, 0); lod.addLevel(low, 38); lod.addLevel(new THREE.Group(), 270);
  car.root.add(lod);
  return car;
}
