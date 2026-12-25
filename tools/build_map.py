"""İndirilen veriyi oyun haritasına (public/map.json) çevirir. python tools/build_map.py VERI_KLASORU sehir"""
import json, math, sys, random, collections
from shapely.geometry import shape, box, Point, LineString, Polygon, MultiPolygon
from shapely.ops import unary_union, transform, substring
from shapely.geometry.polygon import orient
from shapely.strtree import STRtree

D, CITY = sys.argv[1], sys.argv[2]
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from cities import CITIES
load = lambda n: json.load(open(f'{D}/{n}.json'))
LAT0, LON0 = CITIES[CITY]['center']
KX, KZ = math.cos(math.radians(LAT0)) * 111320, 110950
def proj(lon, lat, z=None): return ((lon - LON0) * KX, -(lat - LAT0) * KZ)
geom = lambda r: transform(proj, shape(r['geometry']))
XMAX, ZMAX = 1500, 1380
AREA = box(-XMAX, -ZMAX, XMAX, ZMAX)
name_of = lambda r: (r.get('names') or {}).get('primary') or ''
def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for x in getattr(g, 'geoms', []) for p in polys(x)]
def lines(g):
    if g.is_empty: return []
    if g.geom_type == 'LineString': return [g]
    return [p for x in getattr(g, 'geoms', []) for p in lines(x)]
dm = lambda cs: [v for x, z in cs for v in (round(x, 1), round(z, 1))]

# ---------- su ----------
water = unary_union([geom(r).buffer(0) for r in load('water') if r['geometry']['type'].endswith('Polygon') and r['subtype'] in ('water', 'physical', 'ocean')])
water = water.intersection(AREA).buffer(1).buffer(-1).simplify(2)

# ---------- yollar ----------
CLS = {'motorway': 'ana', 'trunk': 'ana', 'primary': 'ana', 'secondary': 'cadde', 'tertiary': 'cadde',
       'residential': 'sokak', 'unclassified': 'sokak', 'living_street': 'dar'}
WIDTH = {'ana': 21, 'cadde': 16.5, 'sokak': 12, 'dar': 10, 'kopru': 23}
raw = []  # [u, v, coords, type, name, oneway, bridge]
for r in load('segment'):
    if r['subtype'] != 'road' or r['class'] not in CLS: continue
    flags = json.dumps(r.get('road_flags') or [])
    if 'is_tunnel' in flags: continue
    ls = geom(r)
    one = 0
    for a in r.get('access_restrictions') or []:
        w = a.get('when') or {}
        if a.get('access_type') == 'denied' and w.get('heading') and not w.get('mode'):
            one = 1 if w['heading'] == 'backward' else -1
    cons = sorted(r.get('connectors') or [], key=lambda c: c['at'])
    for c0, c1 in zip(cons, cons[1:]):
        part = substring(ls, c0['at'], c1['at'], normalized=True)
        if part.geom_type != 'LineString' or part.length < 0.3: continue
        nm = name_of(r)
        br = 'is_bridge' in flags and part.intersects(water)
        raw.append([c0['connector_id'], c1['connector_id'], list(part.coords), 'kopru' if br and nm in ('Galata Köprüsü', 'Atatürk Köprüsü', 'Atatürk Bulvarı', 'Refik Saydam Caddesi') else CLS[r['class']], nm, one, int(br)])
# yakın kavşak noktalarını birleştir
pos = {}
for u, v, cs, *_ in raw: pos[u] = cs[0]; pos[v] = cs[-1]
par = {k: k for k in pos}
def find(k):
    while par[k] != k: par[k] = par[par[k]]; k = par[k]
    return k
for u, v, cs, *_ in raw:
    if LineString(cs).length < 9: par[find(u)] = find(v)
groups = collections.defaultdict(list)
for k in pos: groups[find(k)].append(pos[k])
npos = {k: (sum(p[0] for p in v) / len(v), sum(p[1] for p in v) / len(v)) for k, v in groups.items()}
E = []
seen = set()
for u, v, cs, t, nm, one, br in raw:
    u, v = find(u), find(v)
    if u == v: continue
    cs = [npos[u]] + cs[1:-1] + [npos[v]]
    ls = LineString(cs).simplify(0.6)
    key = (min(u, v), max(u, v), round(ls.length / 8))
    if key in seen or not ls.within(AREA.buffer(-8)): continue
    seen.add(key); E.append([u, v, list(ls.coords), t, nm, one, br])
# ikinci dereceden düğümleri birleştir
def merge():
    adj = collections.defaultdict(list)
    for i, e in enumerate(E): adj[e[0]].append(i); adj[e[1]].append(i)
    dead, moved = set(), False
    for n, l in adj.items():
        if len(l) != 2 or l[0] in dead or l[1] in dead: continue
        a, b = E[l[0]], E[l[1]]
        if a[3:] != b[3:]: continue
        ac, ao = (a[2], a[0]) if a[1] == n else (a[2][::-1], a[1])
        bc, bo = (b[2], b[1]) if b[0] == n else (b[2][::-1], b[0])
        if a[5] and ((a[1] == n) != (b[0] == n)): continue
        if ao == bo or LineString(ac).length + LineString(bc).length > 260: continue
        one = a[5] if a[1] == n else -a[5]
        dead.update(l); E.append([ao, bo, ac + bc[1:], a[3], a[4], one, a[6]]); moved = True
    E[:] = [e for i, e in enumerate(E) if i not in dead]
    return moved
while merge(): pass
# en büyük bağlı parça
adj = collections.defaultdict(list)
for i, e in enumerate(E): adj[e[0]].append(e[1]); adj[e[1]].append(e[0])
comp, best = set(), set()
for n in adj:
    if n in comp: continue
    st, c = [n], {n}
    while st:
        for m in adj[st.pop()]:
            if m not in c: c.add(m); st.append(m)
    comp |= c
    if len(c) > len(best): best = c
E = [e for e in E if e[0] in best]
ids = {}
for e in E:
    for n in e[:2]: ids.setdefault(n, len(ids))
nodes = [None] * len(ids)
for k, i in ids.items(): nodes[i] = [round(npos[k][0], 1), round(npos[k][1], 1)]
names = sorted({e[4] for e in E}); ni = {n: i for i, n in enumerate(names)}

road_area = unary_union([LineString(e[2]).buffer(WIDTH[e[3]] / 2 + 1.3, cap_style=1, quad_segs=3) for e in E])
# köprü güvertesi ve su bariyeri
deck = unary_union([LineString(e[2]).buffer(WIDTH[e[3]] / 2 + 0.2, quad_segs=3) for e in E if LineString(e[2]).intersects(water)])
blocked = water.difference(deck).buffer(-0.3).buffer(0.3).simplify(0.8)
walls = []
for p in polys(blocked):
    p = orient(p, 1.0)
    for ring in [p.exterior, *p.interiors]:
        c = list(ring.coords)
        for (x1, z1), (x2, z2) in zip(c, c[1:]):
            if abs(x1) > XMAX - 2 and abs(x2) > XMAX - 2 or abs(z1) > ZMAX - 2 and abs(z2) > ZMAX - 2: continue
            walls.append([round(x1, 1), round(z1, 1), round(x2, 1), round(z2, 1)])

# ---------- simge yapılar ----------
marks = []
road_lines = [LineString(e[2]).buffer(WIDTH[e[3]] / 2) for e in E]
rt = STRtree(road_lines)
for kind, lat, lon, want in CITIES[CITY]['marks']:
    p = Point(proj(lon, lat))
    d = road_lines[rt.nearest(p)].distance(p)
    s = round(max(0.45, min(1, (d - 1) / want)), 2)
    marks.append({'k': kind, 'x': round(p.x, 1), 'z': round(p.y, 1), 's': s})
mark_area = unary_union([Point(m['x'], m['z']).buffer({'galata': 13, 'cami': 34, 'saat': 8}[m['k']] * m['s']) for m in marks])

# ---------- binalar ----------
random.seed(1971)
block = unary_union([road_area, mark_area, water.buffer(2)])
from shapely.prepared import prep
pblock = prep(block)
B = []
for r in load('building'):
    g = geom(r)
    if g.geom_type != 'Polygon': g = max(polys(g), key=lambda p: p.area, default=None)
    if g is None or not g.within(AREA): continue
    if pblock.intersects(g):
        g = max(polys(g.difference(block)), key=lambda p: p.area, default=None)
        if g is None: continue
    g = Polygon(g.exterior).simplify(1.1)
    if g.geom_type != 'Polygon' or g.area < 35: continue
    g = orient(g, 1.0)
    h = r.get('height') or (r.get('num_floors') or 0) * 3.1
    if not h: h = 3.6 + 3.1 * random.choice([1, 2, 2, 3, 3, 3, 4, 4, 5])
    c = list(g.exterior.coords)[:-1]
    B.append([round(max(6.7, min(h, 60)), 1), dm(c)])

# ---------- park, mahalle ----------
parks = []
for r in load('land_use'):
    if r['class'] not in ('park', 'grass', 'garden', 'cemetery', 'recreation_ground', 'village_green', 'flowerbed', 'meadow'): continue
    if not r['geometry']['type'].endswith('Polygon'): continue
    for p in polys(geom(r).intersection(AREA).difference(unary_union([road_area, water])).simplify(1.5)):
        if p.area > 80: parks.append(dm(list(p.exterior.coords)[:-1]))
hoods, hs = [], set()
for r in load('division'):
    if r['subtype'] not in ('neighborhood', 'macrohood', 'microhood') or r['geometry']['type'] != 'Point': continue
    nm = name_of(r).replace(' Mahallesi', '')
    p = geom(r)
    if nm in hs or not AREA.contains(p): continue
    hs.add(nm); hoods.append([nm, round(p.x), round(p.y)])

land = []
for p in polys(AREA.difference(water)):
    if p.area < 30: continue
    p = orient(p.simplify(1), 1.0)
    land.append([dm(list(p.exterior.coords)[:-1])] + [dm(list(i.coords)[:-1]) for i in p.interiors if Polygon(i).area > 30])

out = {'geo': [LAT0, LON0, KX, KZ], 'size': [XMAX, ZMAX], 'nodes': nodes, 'names': names,
       'edges': [[ids[u], ids[v], t, ni[nm], one, br, dm(cs)] for u, v, cs, t, nm, one, br in E],
       'buildings': B, 'land': land, 'walls': walls, 'parks': parks, 'hoods': hoods, 'marks': marks}
json.dump(out, open(f'public/maps/{CITY}.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print('düğüm', len(nodes), 'yol', len(E), 'bina', len(B), 'bariyer', len(walls), 'park', len(parks), 'mahalle', len(hoods), 'köprü', sum(e[6] for e in E), marks)
print(collections.Counter(e[4] for e in E if e[6]))
