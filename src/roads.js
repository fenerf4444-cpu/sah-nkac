/* Gerçek yol ağı (public/map.json, OpenStreetMap/Overture). Trafik, polis, GPS ve şehir kurucu bunu paylaşır. */
export const TYPES = {
  ana:   { w: 15, lanes: 2, walk: 2.6, speed: 17 },
  cadde: { w: 11.5, lanes: 1, walk: 2.2, speed: 13 },
  sokak: { w: 8.4, lanes: 1, walk: 1.3, speed: 9 },
  dar:   { w: 7.2, lanes: 1, walk: 0, speed: 7 },
  kopru: { w: 18, lanes: 2, walk: 2.4, speed: 17 },
};
export let MAP;
export const nodes = [];
export const edges = [];
export const size = { x: 1500, z: 1380 };
const CELL = 90, grid = new Map();
const key = (i, j) => i * 4096 + j;

export function initRoads(map) {
  MAP = map; [size.x, size.z] = map.size;
  for (const [x, z] of map.nodes) nodes.push({ x, z, adj: [] });
  for (const [a, b, type, ni, one, br, flat] of map.edges) {
    const pts = [], cum = [0];
    for (let k = 0; k < flat.length; k += 2) {
      pts.push({ x: flat[k], z: flat[k + 1] });
      if (k) cum.push(cum.at(-1) + Math.hypot(flat[k] - flat[k - 2], flat[k + 1] - flat[k - 1]));
    }
    const e = { a, b, type, name: map.names[ni], one, bridge: br, pts, cum, len: cum.at(-1) || 0.1, i: edges.length, ...TYPES[type] };
    edges.push(e); nodes[a].adj.push(e); nodes[b].adj.push(e);
    for (let k = 1; k < pts.length; k++) {
      const p = pts[k - 1], q = pts[k], seg = { e, k };
      for (let i = Math.floor(Math.min(p.x, q.x) / CELL); i <= Math.floor(Math.max(p.x, q.x) / CELL); i++)
        for (let j = Math.floor(Math.min(p.z, q.z) / CELL); j <= Math.floor(Math.max(p.z, q.z) / CELL); j++) (grid.get(key(i, j)) || grid.set(key(i, j), []).get(key(i, j))).push(seg);
    }
  }
}
/* yakındaki yollar (yarıçap ~ r) */
export function edgesNear(x, z, r) {
  const out = new Set();
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
    for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const s of grid.get(key(i, j)) || []) out.add(s.e);
  return [...out];
}
export function pointOn(e, s) {
  s = Math.max(0, Math.min(e.len, s));
  let k = 1;
  while (k < e.cum.length - 1 && e.cum[k] < s) k++;
  const a = e.pts[k - 1], b = e.pts[k], d = e.cum[k] - e.cum[k - 1] || 1, t = (s - e.cum[k - 1]) / d;
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: (b.x - a.x) / d, dz: (b.z - a.z) / d };
}
export function nearestRoad(x, z) {
  let best = { d: 1e9 };
  const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
  for (let R = 1; R < 40; R++) {
    for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) {
      if (R > 1 && Math.abs(i - ci) < R && Math.abs(j - cj) < R) continue;
      for (const { e, k } of grid.get(key(i, j)) || []) {
        const a = e.pts[k - 1], b = e.pts[k], vx = b.x - a.x, vz = b.z - a.z;
        const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1)));
        const px = a.x + vx * t, pz = a.z + vz * t, d = Math.hypot(x - px, z - pz);
        if (d < best.d) best = { d, e, s: e.cum[k - 1] + (e.cum[k] - e.cum[k - 1]) * t, x: px, z: pz };
      }
    }
    if (best.d < R * CELL) break;
  }
  return best;
}
export function nearestNode(x, z) {
  let b = 0, d = 1e18;
  for (let i = 0; i < nodes.length; i++) { const q = (nodes[i].x - x) ** 2 + (nodes[i].z - z) ** 2; if (q < d) { d = q; b = i; } }
  return b;
}
/* A* (ikili yığınlı): düğüm dizisi */
export function path(from, to) {
  const g = new Float64Array(nodes.length).fill(Infinity), prev = new Int32Array(nodes.length).fill(-1), heap = [[0, from]];
  const h = n => Math.hypot(nodes[n].x - nodes[to].x, nodes[n].z - nodes[to].z);
  g[from] = 0;
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[i] = heap[c]; i = c; } heap[i] = last; }
    return top;
  };
  const push = v => { let i = heap.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= v[0]) break; heap[i] = heap[p]; i = p; } heap[i] = v; };
  while (heap.length) {
    const [f, cur] = pop();
    if (cur === to) break;
    if (f - h(cur) > g[cur] + 1e-6) continue;
    for (const e of nodes[cur].adj) {
      const nx = e.a === cur ? e.b : e.a, c = g[cur] + e.len;
      if (c < g[nx]) { g[nx] = c; prev[nx] = cur; push([c + h(nx), nx]); }
    }
  }
  const out = [to];
  while (prev[out[0]] >= 0) out.unshift(prev[out[0]]);
  return out;
}
const link = (a, b) => nodes[a].adj.filter(e => e.a === b || e.b === b).sort((p, q) => p.len - q.len)[0];
/* GPS çizgisi için nokta dizisi */
export function route(x, z, tx, tz) {
  const r = nearestRoad(x, z), t = nearestRoad(tx, tz);
  const pts = [{ x, z }];
  if (r.e === t.e) { pts.push({ x: tx, z: tz }); return pts; }
  const a = Math.hypot(nodes[r.e.a].x - tx, nodes[r.e.a].z - tz) + r.s < Math.hypot(nodes[r.e.b].x - tx, nodes[r.e.b].z - tz) + r.e.len - r.s ? r.e.a : r.e.b;
  const b = Math.hypot(nodes[t.e.a].x - x, nodes[t.e.a].z - z) + t.s < Math.hypot(nodes[t.e.b].x - x, nodes[t.e.b].z - z) + t.e.len - t.s ? t.e.a : t.e.b;
  const part = (e, s, node) => { const out = e.pts.filter((_, k) => node === e.a ? e.cum[k] < s : e.cum[k] > s); return node === e.a ? out.reverse() : out; };
  pts.push({ x: r.x, z: r.z }, ...part(r.e, r.s, a));
  const p = path(a, b);
  for (let i = 1; i < p.length; i++) { const e = link(p[i - 1], p[i]); pts.push(...(e.a === p[i - 1] ? e.pts : [...e.pts].reverse())); }
  pts.push(...part(t.e, t.s, b).reverse(), { x: tx, z: tz });
  return pts;
}
export const routeLength = pts => pts.reduce((L, p, i) => L + (i ? Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z) : 0), 0);
export function geo(lat, lon) { const [la, lo, kx, kz] = MAP.geo; return { x: (lon - lo) * kx, z: -(lat - la) * kz }; }
export function latlon(x, z) { const [la, lo, kx, kz] = MAP.geo; return [la - z / kz, lo + x / kx]; }
export function hoodAt(x, z) {
  let best = '', d = 1e18;
  for (const [n, hx, hz] of MAP.hoods) { const q = (hx - x) ** 2 + (hz - z) ** 2; if (q < d) { d = q; best = n; } }
  return best;
}
