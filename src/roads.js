/* Yol ağı: düğümler + kıvrımlı kenarlar. Trafik, polis, GPS ve şehir kurucu bunu paylaşır. */
export const TYPES = {
  bulvar: { w: 18, lanes: 2, walk: 4, tex: 'asphalt_04', speed: 17 },
  cadde:  { w: 12, lanes: 1, walk: 3, tex: 'asphalt_04', speed: 13 },
  sokak:  { w: 9,  lanes: 1, walk: 2, tex: 'cobblestone_floor_08', speed: 9 },
  sahil:  { w: 14, lanes: 1, walk: 3.5, tex: 'asphalt_04', speed: 15 },
  cevre:  { w: 20, lanes: 2, walk: 2, tex: 'asphalt_04', speed: 22 },
  kopru:  { w: 18, lanes: 2, walk: 0, tex: 'asphalt_04', speed: 20 },
};
export const BRIDGES = [0, -500];
export const shoreW = z => 284 + 5 * Math.sin(z / 85);
export const shoreE = z => 476 - 5 * Math.sin(z / 110);

export const nodes = [];
export const edges = [];
const id = {};
const COLS = [-700, -460, -220, 30, 260, 500, 730, 960];
const ROWS = [-500, -250, 0, 250, 500];
const J = [[18, -12], [-22, 16], [14, 22], [-16, -18], [24, 8], [-10, 26], [20, -20], [-26, -6]];
COLS.forEach((x, i) => ROWS.forEach((z, j) => {
  const coast = i === 4 || i === 5, jit = J[(i * 3 + j * 5) % J.length];
  id[i + ',' + j] = nodes.length;
  nodes.push({ x: coast ? x : x + jit[0], z: coast || BRIDGES.includes(z) && (i === 3 || i === 6) ? z : z + jit[1], adj: [] });
}));
function link(a, b, type, bend = 0) {
  const A = nodes[a], B = nodes[b];
  const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz);
  const c = { x: (A.x + B.x) / 2 - dz / L * bend, z: (A.z + B.z) / 2 + dx / L * bend };
  const n = Math.max(6, Math.ceil(L / 7));
  const pts = [], cum = [0];
  for (let k = 0; k <= n; k++) {
    const t = k / n, u = 1 - t;
    pts.push({ x: u * u * A.x + 2 * u * t * c.x + t * t * B.x, z: u * u * A.z + 2 * u * t * c.z + t * t * B.z });
    if (k) cum.push(cum[k - 1] + Math.hypot(pts[k].x - pts[k - 1].x, pts[k].z - pts[k - 1].z));
  }
  const e = { a, b, type, pts, cum, len: cum[n], i: edges.length, ...TYPES[type] };
  edges.push(e); A.adj.push(e); B.adj.push(e);
}
const BEND = [34, -28, 0, 40, -36, 18, 0, -44, 26];
let bi = 0;
/* yatay yollar */
for (let j = 0; j < ROWS.length; j++) for (let i = 0; i < COLS.length - 1; i++) {
  const a = id[i + ',' + j], b = id[(i + 1) + ',' + j];
  if (i === 4) { if (BRIDGES.includes(ROWS[j])) link(a, b, 'kopru'); continue; }
  if ((i === 1 && j === 1) || (i === 6 && j === 3)) continue;
  const outer = j === 0 || j === ROWS.length - 1;
  const type = outer ? 'cevre' : j === 2 ? 'bulvar' : i < 2 ? 'sokak' : 'cadde';
  const flat = i === 3 && BRIDGES.includes(ROWS[j]) || i === 5 && BRIDGES.includes(ROWS[j]);
  link(a, b, type, flat ? 0 : BEND[bi++ % BEND.length] * (outer ? 1.3 : 1));
}
/* dikey yollar */
for (let i = 0; i < COLS.length; i++) for (let j = 0; j < ROWS.length - 1; j++) {
  if ((i === 2 && j === 2) || (i === 6 && j === 0)) continue;
  const coast = i === 4 || i === 5, outer = i === 0 || i === COLS.length - 1;
  const type = coast ? 'sahil' : outer ? 'cevre' : i === 3 || i === 6 ? 'bulvar' : i === 1 ? 'sokak' : 'cadde';
  link(id[i + ',' + j], id[(i + 1 - 1) + ',' + (j + 1)], type, coast ? (j % 2 ? 7 : -7) * (i === 4 ? -1 : 1) * 0.6 : BEND[bi++ % BEND.length]);
}
link(id['1,1'], id['2,2'], 'cadde', 30);
link(id['2,3'], id['3,2'], 'cadde', -26);

export const at = (i, j) => nodes[id[i + ',' + j]];

export function pointOn(e, s) {
  s = Math.max(0, Math.min(e.len, s));
  let k = 1;
  while (k < e.cum.length - 1 && e.cum[k] < s) k++;
  const a = e.pts[k - 1], b = e.pts[k], d = e.cum[k] - e.cum[k - 1] || 1, t = (s - e.cum[k - 1]) / d;
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: (b.x - a.x) / d, dz: (b.z - a.z) / d };
}

export function nearestRoad(x, z) {
  let best = { d: 1e9 };
  for (const e of edges) for (let k = 1; k < e.pts.length; k++) {
    const a = e.pts[k - 1], b = e.pts[k], vx = b.x - a.x, vz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1)));
    const px = a.x + vx * t, pz = a.z + vz * t, d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { d, e, s: e.cum[k - 1] + (e.cum[k] - e.cum[k - 1]) * t, x: px, z: pz };
  }
  return best;
}
export function nearestNode(x, z) {
  let b = 0, d = 1e9;
  nodes.forEach((n, i) => { const q = (n.x - x) ** 2 + (n.z - z) ** 2; if (q < d) { d = q; b = i; } });
  return b;
}
/* A*: düğüm dizisi */
export function path(from, to) {
  const g = new Map([[from, 0]]), prev = new Map(), open = new Set([from]);
  const h = n => Math.hypot(nodes[n].x - nodes[to].x, nodes[n].z - nodes[to].z);
  while (open.size) {
    let cur, bf = 1e12;
    for (const n of open) { const f = g.get(n) + h(n); if (f < bf) { bf = f; cur = n; } }
    if (cur === to) break;
    open.delete(cur);
    for (const e of nodes[cur].adj) {
      const nx = e.a === cur ? e.b : e.a, c = g.get(cur) + e.len;
      if (c < (g.get(nx) ?? 1e12)) { g.set(nx, c); prev.set(nx, cur); open.add(nx); }
    }
  }
  const out = [to];
  while (prev.has(out[0])) out.unshift(prev.get(out[0]));
  return out;
}
/* GPS çizgisi için nokta dizisi */
export function route(x, z, tx, tz) {
  const r = nearestRoad(x, z), t = nearestRoad(tx, tz);
  const pts = [{ x, z }];
  if (r.e === t.e) { pts.push({ x: tx, z: tz }); return pts; }
  let best;
  for (const a of [r.e.a, r.e.b]) for (const b of [t.e.a, t.e.b]) {
    const p = path(a, b);
    let L = (a === r.e.a ? r.s : r.e.len - r.s) + (b === t.e.a ? t.s : t.e.len - t.s);
    const seq = [];
    for (let i = 1; i < p.length; i++) {
      const e = nodes[p[i - 1]].adj.find(e => e.a === p[i] || e.b === p[i]);
      L += e.len; seq.push(e.a === p[i - 1] ? e.pts : [...e.pts].reverse());
    }
    if (!best || L < best.L) best = { L, seq, a, b };
  }
  const part = (e, s, node) => { const out = e.pts.filter((_, k) => node === e.a ? e.cum[k] < s : e.cum[k] > s); return node === e.a ? out.reverse() : out; };
  pts.push({ x: r.x, z: r.z }, ...part(r.e, r.s, best.a));
  for (const q of best.seq) pts.push(...q);
  pts.push(...part(t.e, t.s, best.b).reverse(), { x: tx, z: tz });
  return pts;
}
