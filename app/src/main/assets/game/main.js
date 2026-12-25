// Main Game Loop, GeoJSON GIS-to-3D Urban Grid Planner & Android Bridge Coordinator
window.SahinGame = (() => {
  const M = window.Math3D;
  const Engine = window.WebGLEngine;
  const Phys = window.PhysicsAI;
  const Audio = window.AudioEngine;
  const Radar = window.MiniMapRadar;

  const loadedWorlds = {};
  let activeCity = "ankara";
  let activeLang = "tr";
  let lastFrameMs = performance.now();
  let bridgeAccum = 0;
  let lastSentMode = "";

  async function loadGeoWorld(city) {
    if (loadedWorlds[city]) return loadedWorlds[city];
    const file = city === "istanbul"
      ? "https://appassets.androidplatform.net/assets/maps/istanbul_karakoy_kadikoy.geojson"
      : (city === "izmir"
        ? "https://appassets.androidplatform.net/assets/maps/izmir_kordon_konak.geojson"
        : "https://appassets.androidplatform.net/assets/maps/ankara_kizilay_tunali.geojson");

    const res = await fetch(file);
    if (!res || !res.ok) {
      throw new Error(`Failed to fetch map ${city}: ${res ? res.status : "no response"}`);
    }
    const geo = await res.json();
    const origin = (geo.metadata && geo.metadata.origin) || [32.8555, 39.9140];
    const roads = [];
    const buildings = [];
    const blockPads = [];
    const parks = [];
    const intersections = [];
    const roundabouts = [];
    const landmarks = [];
    const waterZones = [];
    const trees = [];
    const lamps = [];
    const trafficLights = [];
    const streetProps = [];

    function addTree(tx, tz, forceKind) {
      let nearWater = false;
      for (let wi = 0; wi < waterZones.length; wi++) {
        const wz = waterZones[wi];
        if (tx >= wz.minX - 65 && tx <= wz.maxX + 65 && tz >= wz.minZ - 20 && tz <= wz.maxZ + 20) {
          nearWater = true;
          break;
        }
      }
      const kind = forceKind || ((city === "izmir" || nearWater) ? (trees.length % 4 === 0 && city !== "izmir" ? "deciduous" : "palm") : (trees.length % 3 === 0 ? "cypress" : "deciduous"));
      trees.push({
        x: tx,
        z: tz,
        s: 0.85 + (trees.length % 5) * 0.11,
        kind,
        bentAngle: 0,
        bendVel: 0,
        bendDirX: 0,
        bendDirZ: 1,
        hitCooldown: 0
      });
    }

    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;

    (geo.features || []).forEach(f => {
      const p = f.properties || {};
      const g = f.geometry || {};
      if (p.kind === "road" && g.type === "LineString") {
        const pts = g.coordinates.map(c => {
          const [x, z] = M.projectGeo(c[0], c[1], origin[0], origin[1]);
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
          return [x, z];
        });
        const lanes = p.lanes || 2;
        const width = p.width ? Number(p.width) : (lanes >= 4 ? 22.0 : (lanes === 3 ? 16.8 : 13.0));
        roads.push({
          name: p.name || "Sokak",
          district: p.district || "",
          highway: p.highway || "secondary",
          lanes,
          width,
          noMedian: !!p.noMedian,
          slope: p.slope || 0,
          tramway: !!p.tramway,
          cobblestone: !!p.cobblestone,
          iceRisk: !!p.iceRisk,
          underpass: !!p.underpass,
          bridge: !!p.bridge,
          deckHeight: p.deckHeight || 0,
          coastal: !!p.coastal,
          points: pts
        });
      } else if (p.kind === "water" && g.type === "Polygon") {
        const ring = g.coordinates[0] || [];
        let wMinX = Infinity, wMaxX = -Infinity, wMinZ = Infinity, wMaxZ = -Infinity;
        ring.forEach(c => {
          const [x, z] = M.projectGeo(c[0], c[1], origin[0], origin[1]);
          if (x < wMinX) wMinX = x; if (x > wMaxX) wMaxX = x;
          if (z < wMinZ) wMinZ = z; if (z > wMaxZ) wMaxZ = z;
        });
        waterZones.push({
          name: p.name || "Boğaz",
          minX: wMinX, maxX: wMaxX,
          minZ: wMinZ, maxZ: wMaxZ
        });
      } else if (p.kind === "landmark" && g.type === "Point") {
        const [x, z] = M.projectGeo(g.coordinates[0], g.coordinates[1], origin[0], origin[1]);
        const lm = { x, z, name: p.name, type: p.landmarkType || "tower", district: p.district || "" };
        landmarks.push(lm);
        if (lm.type === "roundabout") {
          roundabouts.push({ x, z, name: p.name, outerR: 22.0, innerR: 7.2 });
        }
      }
    });

    // Extract clean N-S and E-W street centerlines & half-widths for structured Turkish city blocks
    const vSegs = [];
    const hSegs = [];
    const allSegs = [];
    roads.forEach(rd => {
      if (rd.bridge) return;
      for (let i = 0; i < rd.points.length - 1; i++) {
        const a = rd.points[i], b = rd.points[i + 1];
        allSegs.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], halfW: rd.width * 0.5 });
        const dx = Math.abs(b[0] - a[0]), dz = Math.abs(b[1] - a[1]);
        if (dx < 2.5 && dz > 8) {
          vSegs.push({
            x: (a[0] + b[0]) * 0.5,
            zMin: Math.min(a[1], b[1]),
            zMax: Math.max(a[1], b[1]),
            halfW: rd.width * 0.5
          });
        } else if (dz < 2.5 && dx > 8) {
          hSegs.push({
            z: (a[1] + b[1]) * 0.5,
            xMin: Math.min(a[0], b[0]),
            xMax: Math.max(a[0], b[0]),
            halfW: rd.width * 0.5
          });
        }
      }
    });

    function mergeLines(rawValues) {
      const sorted = rawValues.slice().sort((a, b) => a - b);
      const out = [];
      for (let i = 0; i < sorted.length; i++) {
        if (out.length === 0 || Math.abs(sorted[i] - out[out.length - 1]) > 8.0) {
          out.push(sorted[i]);
        }
      }
      return out;
    }

    const xLines = mergeLines(vSegs.map(s => s.x));
    const zLines = mergeLines(hSegs.map(s => s.z));

    function maxHalfWidthAtX(xVal, z0, z1) {
      let hw = 6.5;
      for (let i = 0; i < vSegs.length; i++) {
        const s = vSegs[i];
        if (Math.abs(s.x - xVal) < 4.0 && s.zMax > z0 + 2 && s.zMin < z1 - 2) {
          if (s.halfW > hw) hw = s.halfW;
        }
      }
      return hw;
    }

    function maxHalfWidthAtZ(zVal, x0, x1) {
      let hw = 6.5;
      for (let i = 0; i < hSegs.length; i++) {
        const s = hSegs[i];
        if (Math.abs(s.z - zVal) < 4.0 && s.xMax > x0 + 2 && s.xMin < x1 - 2) {
          if (s.halfW > hw) hw = s.halfW;
        }
      }
      return hw;
    }

    function ptClearOfRoads(px, pz, pad = 2.6) {
      for (let i = 0; i < roundabouts.length; i++) {
        const rb = roundabouts[i];
        if (Math.hypot(px - rb.x, pz - rb.z) < rb.outerR + pad) return false;
      }
      for (let i = 0; i < allSegs.length; i++) {
        const s = allSegs[i];
        const minDist = s.halfW + pad;
        if (M.distToSegSq(px, pz, s.ax, s.az, s.bx, s.bz) < minDist * minDist) return false;
      }
      return true;
    }

    // Accurate 9-point footprint check so buildings line diagonal streets tightly without giant holes
    function rectClearOfRoadsAndPlazas(cx, cz, w, d, pad = 2.6) {
      const hw = w * 0.5, hd = d * 0.5;
      const pts = [
        [cx, cz],
        [cx - hw, cz - hd], [cx + hw, cz - hd],
        [cx - hw, cz + hd], [cx + hw, cz + hd],
        [cx - hw, cz], [cx + hw, cz],
        [cx, cz - hd], [cx, cz + hd]
      ];
      for (let i = 0; i < pts.length; i++) {
        if (!ptClearOfRoads(pts[i][0], pts[i][1], pad)) return false;
      }
      return true;
    }

    // Build Crisp Crosswalk Intersection Pads + Traffic Lights where V & H streets cross, plus diagonal street crossings
    const seenInter = new Set();
    const addIntersectionAt = (ix, iz, iw, id, rot = 0, heavy = false) => {
      const kx = Math.round(ix / 6), kz = Math.round(iz / 6);
      const key = `${kx}_${kz}`;
      if (seenInter.has(key)) return;
      if (roundabouts.some(rb => Math.hypot(ix - rb.x, iz - rb.z) < (rb.outerR || 22) * 0.72)) return;
      seenInter.add(key);
      intersections.push({ x: ix, z: iz, w: iw, d: id, rot });
      if (heavy) {
        const ox = iw * 0.5 + 1.6, oz = id * 0.5 + 1.6;
        if (ptClearOfRoads(ix + ox, iz + oz, 0.9)) {
          trafficLights.push({
            x: ix + ox, z: iz + oz, rot: Math.PI, phaseOffset: (kx + kz) * 1.1,
            bentAngle: 0, bendVel: 0, bendDirX: 0, bendDirZ: 1, hitCooldown: 0, broken: false, flicker: 0
          });
        }
        if (ptClearOfRoads(ix - ox, iz - oz, 0.9)) {
          trafficLights.push({
            x: ix - ox, z: iz - oz, rot: 0, phaseOffset: (kx + kz) * 1.1,
            bentAngle: 0, bendVel: 0, bendDirX: 0, bendDirZ: 1, hitCooldown: 0, broken: false, flicker: 0
          });
        }
      }
    };

    vSegs.forEach(vs => {
      hSegs.forEach(hs => {
        if (vs.x >= hs.xMin - 4 && vs.x <= hs.xMax + 4 && hs.z >= vs.zMin - 4 && hs.z <= vs.zMax + 4) {
          addIntersectionAt(vs.x, hs.z, vs.halfW * 2.0 + 0.6, hs.halfW * 2.0 + 0.6, 0, vs.halfW >= 8.0 || hs.halfW >= 8.0);
        }
      });
    });

    // Also detect non-axis-aligned / diagonal road crossings so angled avenues have crisp junction pads
    for (let i = 0; i < allSegs.length; i++) {
      const a = allSegs[i];
      const dax = a.bx - a.ax, daz = a.bz - a.az;
      const aDiag = Math.abs(dax) > 4.0 && Math.abs(daz) > 4.0;
      if (!aDiag) continue;
      for (let j = 0; j < allSegs.length; j++) {
        if (i === j) continue;
        const b = allSegs[j];
        const dbx = b.bx - b.ax, dbz = b.bz - b.az;
        const denom = dax * dbz - daz * dbx;
        if (Math.abs(denom) < 1e-3) continue;
        const t = ((b.ax - a.ax) * dbz - (b.az - a.az) * dbx) / denom;
        const u = ((b.ax - a.ax) * daz - (b.az - a.az) * dax) / denom;
        if (t >= -0.04 && t <= 1.04 && u >= -0.04 && u <= 1.04) {
          const ix = a.ax + t * dax;
          const iz = a.az + t * daz;
          const ang = Math.atan2(dax, daz);
          addIntersectionAt(ix, iz, Math.max(a.halfW, b.halfW) * 2.15, Math.max(a.halfW, b.halfW) * 2.15, ang, false);
        }
      }
    }

    function nearIntersection(px, pz, margin = 12.0) {
      for (let i = 0; i < intersections.length; i++) {
        const it = intersections[i];
        const rad = Math.max(it.w, it.d) * 0.5 + margin;
        if (Math.hypot(px - it.x, pz - it.z) < rad) return true;
      }
      return false;
    }

    const shops = city === "istanbul"
      ? ["SİMİTÇİ", "ÇAY OCAĞI", "MİDYECİ", "NÖBETÇİ ECZANE", "TEKEL", "BÖREKÇİ", "BALIK EKMEK", "KAFE", "KUMPİR", "TAKSİ DURAĞI"]
      : (city === "izmir"
        ? ["BOYOZCU", "KUMRUCU", "GEVREKÇİ", "MİDYE DOLMA", "SAKIZLI DONDURMA", "ÇAY BAHÇESİ", "NÖBETÇİ ECZANE", "İZMİR KAFE", "BALIKÇI", "OTO YIKAMA"]
        : ["ASPAVA", "DÖNERCİ", "NÖBETÇİ ECZANE", "TEKEL", "BÖREKÇİ", "OTO LASTİK", "ÇİĞKÖFTE", "KIRAATHANE", "PİDECİ", "FIRIN"]);
    const bColors = city === "istanbul"
      ? ["#8C96AA", "#B38A74", "#7C91A6", "#A68C72", "#9A808D", "#B8A894"]
      : (city === "izmir"
        ? ["#D6C7B2", "#C99679", "#A8B8C8", "#DECBA8", "#B58E74", "#C2B9AE"]
        : ["#9BA3B4", "#B88D78", "#8B9EB5", "#A690A2", "#B5A592", "#C2AE96"]);

    let seed = city === "istanbul" ? 202 : (city === "izmir" ? 303 : 101);
    const nextRand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    function rectHitsWater(x0, x1, z0, z1, pad = 2.0) {
      for (let i = 0; i < waterZones.length; i++) {
        const wz = waterZones[i];
        if (x1 + pad > wz.minX && x0 - pad < wz.maxX && z1 + pad > wz.minZ && z0 - pad < wz.maxZ) {
          return true;
        }
      }
      return false;
    }

    function landmarkInRect(x0, x1, z0, z1) {
      for (let i = 0; i < landmarks.length; i++) {
        const lm = landmarks[i];
        if (lm.type === "roundabout") continue;
        if (lm.x >= x0 - 4 && lm.x <= x1 + 4 && lm.z >= z0 - 4 && lm.z <= z1 + 4) {
          return lm;
        }
      }
      return null;
    }

    // Helper: split a sidewalk block safely around diagonal roads & populate dense realistic buildings
    function populateBlockBuildings(bx0, bx1, bz0, bz1, sidewalkMargin = 3.6) {
      const coreX0 = bx0 + sidewalkMargin;
      const coreX1 = bx1 - sidewalkMargin;
      const coreZ0 = bz0 + sidewalkMargin;
      const coreZ1 = bz1 - sidewalkMargin;
      const coreW = coreX1 - coreX0;
      const coreD = coreZ1 - coreZ0;
      if (coreW < 12 || coreD < 12) return;

      const cols = Math.max(1, Math.min(6, Math.floor((coreW + 4.0) / 28)));
      const rows = Math.max(1, Math.min(6, Math.floor((coreD + 4.0) / 28)));
      const alleyGap = 4.4;
      const cellW = (coreW - alleyGap * (cols - 1)) / cols;
      const cellD = (coreD - alleyGap * (rows - 1)) / rows;

      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          // Leave inner Turkish courtyard (avlu) open in 3x3+ super-blocks for realism
          if (cols >= 3 && rows >= 3 && c >= 1 && c <= cols - 2 && r >= 1 && r <= rows - 2 && (c + r) % 2 === 0) continue;
          const cx = coreX0 + c * (cellW + alleyGap) + cellW * 0.5;
          const cz = coreZ0 + r * (cellD + alleyGap) + cellD * 0.5;
          let bw = cellW, bd = cellD;
          if (!rectClearOfRoadsAndPlazas(cx, cz, bw, bd, 2.5)) {
            // Try smaller corner infill building if near diagonal avenue
            bw *= 0.64; bd *= 0.64;
            if (bw < 9 || bd < 9 || !rectClearOfRoadsAndPlazas(cx, cz, bw, bd, 2.2)) continue;
          }

          const isCorner = (c === 0 || c === cols - 1) && (r === 0 || r === rows - 1);
          const levels = isCorner
            ? (4 + Math.floor(nextRand() * 4))
            : (3 + Math.floor(nextRand() * 4));
          const faceShop = (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) && nextRand() > 0.28;

          buildings.push({
            cx,
            cz,
            w: bw,
            d: bd,
            h: levels * 3.25,
            shop: faceShop ? shops[Math.floor(nextRand() * shops.length)] : "",
            color: bColors[Math.floor(nextRand() * bColors.length)],
            roofStyle: Math.floor(nextRand() * 3)
          });
        }
      }
    }

    // Build Clean, Symmetric City Blocks inside every road grid cell
    for (let xi = 0; xi < xLines.length - 1; xi++) {
      const rx0 = xLines[xi];
      const rx1 = xLines[xi + 1];
      for (let zi = 0; zi < zLines.length - 1; zi++) {
        const rz0 = zLines[zi];
        const rz1 = zLines[zi + 1];

        if (rectHitsWater(rx0, rx1, rz0, rz1, -4.0)) continue;

        const hwLeft = maxHalfWidthAtX(rx0, rz0, rz1);
        const hwRight = maxHalfWidthAtX(rx1, rz0, rz1);
        const hwTop = maxHalfWidthAtZ(rz0, rx0, rx1);
        const hwBot = maxHalfWidthAtZ(rz1, rx0, rx1);

        const bx0 = rx0 + hwLeft + 0.35;
        const bx1 = rx1 - hwRight - 0.35;
        const bz0 = rz0 + hwTop + 0.35;
        const bz1 = rz1 - hwBot - 0.35;
        const blockW = bx1 - bx0;
        const blockD = bz1 - bz0;
        if (blockW < 20 || blockD < 20) continue;

        const padCx = (bx0 + bx1) * 0.5;
        const padCz = (bz0 + bz1) * 0.5;
        // Full-footprint clearance check so sidewalk pads never poke through diagonal avenues
        if (rectClearOfRoadsAndPlazas(padCx, padCz, blockW * 0.94, blockD * 0.94, 0.1)) {
          blockPads.push({ cx: padCx, cz: padCz, w: blockW, d: blockD });
        }

        const lm = landmarkInRect(bx0, bx1, bz0, bz1);
        if (lm && (lm.type === "park" || lm.type === "mosque" || lm.type === "galata" || lm.type === "clocktower" || lm.type === "mausoleum" || lm.type === "asansor")) {
          if (lm.type === "park") {
            parks.push({ cx: padCx, cz: padCz, w: Math.max(12, blockW - 6.5), d: Math.max(12, blockD - 6.5) });
            for (let txOff = -0.26; txOff <= 0.26; txOff += 0.26) {
              for (let tzOff = -0.26; tzOff <= 0.26; tzOff += 0.26) {
                if (Math.abs(txOff) < 0.05 && Math.abs(tzOff) < 0.05) continue;
                const tx = padCx + blockW * txOff, tz = padCz + blockD * tzOff;
                if (ptClearOfRoads(tx, tz, 1.8)) addTree(tx, tz);
              }
            }
          }
          continue;
        }

        populateBlockBuildings(bx0, bx1, bz0, bz1, 3.6);

        // Boulevard trees & Dolmuş/Bus stops along outer sidewalk edges
        const treeInset = 2.0;
        const midX = (bx0 + bx1) * 0.5, midZ = (bz0 + bz1) * 0.5;
        const candidates = [
          [bx0 + treeInset, bz0 + treeInset],
          [bx1 - treeInset, bz0 + treeInset],
          [bx0 + treeInset, bz1 - treeInset],
          [bx1 - treeInset, bz1 - treeInset],
          [bx0 + treeInset, midZ],
          [bx1 - treeInset, midZ],
          [midX, bz0 + treeInset],
          [midX, bz1 - treeInset]
        ];
        candidates.forEach(([tx, tz], cIdx) => {
          if (ptClearOfRoads(tx, tz, 1.8) && !nearIntersection(tx, tz, 3.5)) {
            if (cIdx >= 4 && (xi + zi + cIdx) % 3 === 0) {
              streetProps.push({ kind: "stop", x: tx, z: tz, rot: cIdx < 6 ? Math.PI * 0.5 : 0 });
            } else {
              addTree(tx, tz);
            }
          }
        });
      }
    }

    // Outer Border Street Buildings & Sidewalks (lines BOTH sides of Bahçelievler, Kale, Ulus, Cinnah, Bağdat, Barbaros!)
    if (xLines.length >= 2 && zLines.length >= 2) {
      const outerDepth = 36;
      // Left & Right borders along zLines intervals
      for (let zi = 0; zi < zLines.length - 1; zi++) {
        const bz0 = zLines[zi] + maxHalfWidthAtZ(zLines[zi], minX, maxX) + 0.5;
        const bz1 = zLines[zi + 1] - maxHalfWidthAtZ(zLines[zi + 1], minX, maxX) - 0.5;
        if (bz1 - bz0 < 22) continue;

        // West outer strip
        const wx1 = xLines[0] - maxHalfWidthAtX(xLines[0], bz0, bz1) - 0.5;
        const wx0 = wx1 - outerDepth;
        if (!rectHitsWater(wx0, wx1, bz0, bz1, 1.0)) {
          blockPads.push({ cx: (wx0 + wx1) * 0.5, cz: (bz0 + bz1) * 0.5, w: outerDepth, d: bz1 - bz0 });
          populateBlockBuildings(wx0, wx1, bz0, bz1, 3.0);
          if (ptClearOfRoads(wx1 - 2.0, (bz0 + bz1) * 0.5, 1.4)) addTree(wx1 - 2.0, (bz0 + bz1) * 0.5);
        }

        // East outer strip
        const ex0 = xLines[xLines.length - 1] + maxHalfWidthAtX(xLines[xLines.length - 1], bz0, bz1) + 0.5;
        const ex1 = ex0 + outerDepth;
        if (!rectHitsWater(ex0, ex1, bz0, bz1, 1.0)) {
          blockPads.push({ cx: (ex0 + ex1) * 0.5, cz: (bz0 + bz1) * 0.5, w: outerDepth, d: bz1 - bz0 });
          populateBlockBuildings(ex0, ex1, bz0, bz1, 3.0);
          if (ptClearOfRoads(ex0 + 2.0, (bz0 + bz1) * 0.5, 1.4)) addTree(ex0 + 2.0, (bz0 + bz1) * 0.5);
        }
      }

      // North & South borders along xLines intervals
      for (let xi = 0; xi < xLines.length - 1; xi++) {
        const bx0 = xLines[xi] + maxHalfWidthAtX(xLines[xi], minZ, maxZ) + 0.5;
        const bx1 = xLines[xi + 1] - maxHalfWidthAtX(xLines[xi + 1], minZ, maxZ) - 0.5;
        if (bx1 - bx0 < 22) continue;

        // North outer strip
        const nz1 = zLines[0] - maxHalfWidthAtZ(zLines[0], bx0, bx1) - 0.5;
        const nz0 = nz1 - outerDepth;
        if (!rectHitsWater(bx0, bx1, nz0, nz1, 1.0)) {
          blockPads.push({ cx: (bx0 + bx1) * 0.5, cz: (nz0 + nz1) * 0.5, w: bx1 - bx0, d: outerDepth });
          populateBlockBuildings(bx0, bx1, nz0, nz1, 3.0);
          if (ptClearOfRoads((bx0 + bx1) * 0.5, nz1 - 2.0, 1.4)) addTree((bx0 + bx1) * 0.5, nz1 - 2.0);
        }

        // South outer strip
        const sz0 = zLines[zLines.length - 1] + maxHalfWidthAtZ(zLines[zLines.length - 1], bx0, bx1) + 0.5;
        const sz1 = sz0 + outerDepth;
        if (!rectHitsWater(bx0, bx1, sz0, sz1, 1.0)) {
          blockPads.push({ cx: (bx0 + bx1) * 0.5, cz: (sz0 + sz1) * 0.5, w: bx1 - bx0, d: outerDepth });
          populateBlockBuildings(bx0, bx1, sz0, sz1, 3.0);
          if (ptClearOfRoads((bx0 + bx1) * 0.5, sz0 + 2.0, 1.4)) addTree((bx0 + bx1) * 0.5, sz0 + 2.0);
        }
      }
    }

    // Populate interactive streetlamps, boulevard medians, overhead highway gantries & urban kiosks
    let gantryIdx = 0;
    let propIdx = 0;
    roads.forEach(rd => {
      if (!rd.bridge && rd.points && rd.points.length >= 2) {
        for (let i = 0; i < rd.points.length - 1; i++) {
          const a = rd.points[i], b = rd.points[i + 1];
          const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const steps = Math.max(1, Math.floor(segLen / 34));
          const ang = Math.atan2(b[0] - a[0], b[1] - a[1]);
          for (let s = 0; s < steps; s++) {
            const t = (s + 0.5) / steps;
            const lx = M.lerp(a[0], b[0], t);
            const lz = M.lerp(a[1], b[1], t);
            const sgn = (i + s) % 2 === 0 ? 1 : -1;
            const side = sgn * (rd.width * 0.5 + 1.4);
            const px = lx + Math.cos(ang) * side;
            const pz = lz - Math.sin(ang) * side;
            if (ptClearOfRoads(px, pz, 0.7)) {
              lamps.push({
                x: px,
                z: pz,
                rot: ang,
                dir: -sgn,
                bentAngle: 0,
                bendVel: 0,
                bendDirX: 0,
                bendDirZ: 1,
                broken: false,
                flicker: 0,
                hitCooldown: 0
              });
              // Occasional Taksi Durağı or Sokak Büfesi tucked neatly on wide avenue sidewalks
              if (s === 0 && (rd.lanes || 2) >= 3 && (propIdx++ % 5 === 0)) {
                const kx = lx - Math.cos(ang) * (rd.width * 0.5 + 2.35);
                const kz = lz + Math.sin(ang) * (rd.width * 0.5 + 2.35);
                if (ptClearOfRoads(kx, kz, 1.1)) {
                  streetProps.push({
                    kind: (propIdx % 2 === 0) ? "taxi_stand" : "kiosk",
                    x: kx,
                    z: kz,
                    rot: ang
                  });
                }
              }
            }
          }

          // Boulevard center median dividers & overhead highway gantries on 4-lane avenues (skip intersections, roundabouts & wide drift boulevards!)
          if ((rd.lanes || 2) >= 4 && !rd.tramway && segLen >= 52) {
            const mx = (a[0] + b[0]) * 0.5;
            const mz = (a[1] + b[1]) * 0.5;
            if (!roundabouts.some(rb => Math.hypot(mx - rb.x, mz - rb.z) < (rb.outerR || 22) + 14) && !nearIntersection(mx, mz, 9.0)) {
              if (!rd.noMedian) {
                streetProps.push({
                  kind: "median",
                  x: mx,
                  z: mz,
                  rot: ang,
                  len: Math.min(24, segLen * 0.36)
                });
              }
              if (i % 2 === 0 && (city === "istanbul" || i % 4 === 0)) {
                streetProps.push({
                  kind: "gantry",
                  x: mx,
                  z: mz,
                  rot: ang,
                  width: rd.width,
                  gantryIdx: gantryIdx++
                });
              }
            }
          }
        }
      }
    });

    // Coastal promenade palms along İzmir Kordon & İstanbul Bosphorus seawall (excluding bridge corridors)
    if (waterZones.length > 0 && (city === "izmir" || city === "istanbul")) {
      const clearOfBridges = (tx, tz) => {
        for (let r = 0; r < roads.length; r++) {
          const rd = roads[r];
          if (!rd.bridge || !rd.points) continue;
          const minD = rd.width * 0.5 + 4.5;
          for (let k = 0; k < rd.points.length - 1; k++) {
            const a = rd.points[k], b = rd.points[k + 1];
            if (M.distToSegSq(tx, tz, a[0], a[1], b[0], b[1]) < minD * minD) return false;
          }
        }
        return true;
      };
      waterZones.forEach(wz => {
        const zStart = Math.max(minZ, wz.minZ + 18);
        const zEnd = Math.min(maxZ, wz.maxZ - 18);
        for (let z = zStart; z <= zEnd; z += 44) {
          if (city === "izmir") {
            const px = wz.maxX + 3.2;
            if (ptClearOfRoads(px, z, 1.2) && clearOfBridges(px, z)) addTree(px, z, "palm");
          } else {
            if (ptClearOfRoads(wz.minX - 3.2, z, 1.2) && clearOfBridges(wz.minX - 3.2, z)) addTree(wz.minX - 3.2, z, "palm");
            if (ptClearOfRoads(wz.maxX + 3.2, z, 1.2) && clearOfBridges(wz.maxX + 3.2, z)) addTree(wz.maxX + 3.2, z, "palm");
          }
        }
      });
    }

    const SG = window.SpatialGrid;
    const spatial = SG ? {
      buildings: new SG(56),
      trees: new SG(42),
      lamps: new SG(42),
      trafficLights: new SG(42),
      streetProps: new SG(48)
    } : null;
    if (spatial) {
      buildings.forEach(b => spatial.buildings.insertBox(b, b.cx, b.cz, b.w, b.d));
      trees.forEach(tr => spatial.trees.insertPoint(tr, tr.x, tr.z, 2.0));
      lamps.forEach(lp => spatial.lamps.insertPoint(lp, lp.x, lp.z, 2.0));
      trafficLights.forEach(tl => spatial.trafficLights.insertPoint(tl, tl.x, tl.z, 2.0));
      streetProps.forEach(sp => spatial.streetProps.insertPoint(sp, sp.x, sp.z, sp.len ? sp.len * 0.5 : 4.5));
    }

    const roadGraph = window.RoadGraph ? window.RoadGraph.build(roads, waterZones, roundabouts) : null;

    const wObj = {
      city,
      title: (geo.metadata && geo.metadata.title) || city,
      roads,
      intersections,
      roundabouts,
      blockPads,
      parks,
      waterZones,
      buildings,
      landmarks,
      trees,
      lamps,
      trafficLights,
      streetProps,
      spatial,
      roadGraph,
      bounds: { minX: minX - 15, maxX: maxX + 15, minZ: minZ - 15, maxZ: maxZ + 15 }
    };
    if (window.CityBuilder && window.CityBuilder.enrichWorld) {
      window.CityBuilder.enrichWorld(wObj);
    }
    loadedWorlds[city] = wObj;
    return wObj;
  }

  function createFallbackWorld(city) {
    const fallbackRoad = {
      name: "Ana Cadde",
      district: "",
      highway: "primary",
      lanes: 4,
      width: 22.0,
      slope: 0,
      tramway: false,
      cobblestone: false,
      iceRisk: false,
      underpass: false,
      bridge: false,
      deckHeight: 0,
      coastal: false,
      points: [[-220, 0], [0, 0], [220, 0]]
    };
    return {
      city: city || "istanbul",
      title: city || "istanbul",
      roads: [fallbackRoad],
      intersections: [],
      roundabouts: [],
      blockPads: [],
      parks: [],
      waterZones: [],
      buildings: [],
      landmarks: [],
      trees: [],
      lamps: [],
      trafficLights: [],
      streetProps: [],
      spatial: new window.SpatialGrid(36),
      roadGraph: window.RoadGraph ? window.RoadGraph.build([fallbackRoad], [], []) : null,
      bounds: { minX: -260, maxX: 260, minZ: -260, maxZ: 260 }
    };
  }

  let modeSeq = 0;
  let cityLoadSeq = 0;

  async function ensureCity(city) {
    const reqSeq = ++cityLoadSeq;
    const requestedCity = city || "ankara";
    let worldData;
    try {
      worldData = await loadGeoWorld(requestedCity);
    } catch (err) {
      console.error("Map load failed, using fallback world:", err);
      worldData = createFallbackWorld(requestedCity);
      loadedWorlds[requestedCity] = worldData;
    }
    if (reqSeq !== cityLoadSeq) return loadedWorlds[activeCity] || worldData;
    activeCity = requestedCity;
    Phys.setWorld(worldData);
    Engine.buildWorld(worldData);
    return worldData;
  }

  function pushTelemetry() {
    if (!window.AndroidBridge || typeof window.AndroidBridge.onGameEvent !== "function") return;
    const s = Phys.state;
    const radio = Audio.getRadioState ? Audio.getRadioState() : { radioOn: true, stationName: "94.8 ARABESK FM" };
    const dmg = Engine.getDamageState ? Engine.getDamageState() : { damagePct: 0, steeringPull: 0 };
    const activeTarget = s.passengerTarget || s.deliveryTarget;
    const targetDistM = activeTarget ? Math.round(Math.hypot(activeTarget.x - s.player.x, activeTarget.z - s.player.z)) : 0;

    const payload = {
      mode: s.mode,
      gameMode: s.gameMode || "endless",
      city: s.city,
      street: s.currentStreet,
      surface: s.currentSurface,
      speedKmh: s.player.speedKmh,
      score: s.score,
      driftMult: s.driftMultiplier,
      activeDrift: s.activeDriftPts,
      bestDrift: s.bestDriftPts,
      elapsed: Math.floor(s.elapsed),
      timeLeft: Math.max(0, Math.ceil(s.timeLeft)),
      wanted: s.wantedLevel,
      nos: Math.round(s.nos),
      nosActive: s.nosActive,
      pinDown: s.pinDown,
      pacing: s.pacing,
      copsWrecked: s.copsWrecked,
      nearMiss: s.nearMissCount,
      deliveriesDone: s.deliveriesDone,
      deliveriesGoal: s.deliveriesGoal,
      passengersDone: s.passengersDone || 0,
      passengersGoal: s.passengersGoal || 4,
      passengerState: s.passengerState || "none",
      targetDistM,
      subtitle: s.subtitle,
      megaphoneText: s.megaphoneText || "",
      radioOn: !!radio.radioOn,
      radioStation: radio.stationName || "94.8 ARABESK FM",
      damagePct: dmg.damagePct || 0,
      steeringPull: dmg.steeringPull || 0,
      flatTire: s.player.flatTire > 0,
      wheelsLost: dmg.wheelsLost || 0,
      engineFire: !!dmg.engineFireActive,
      glassBroken: (dmg.windshieldBroken || 0) > 0,
      cameraMode: s.cameraMode || "chase",
      gear: s.player.gear || "N",
      missionText: s.missionText || "",
      missionReward: s.missionReward || 0,
      missionProgress: Number((s.missionProgress || 0).toFixed(3)),
      missionGoalLabel: s.missionGoalLabel || "",
      chapterGoalText: s.chapterGoalText || "",
      chapterProgress: Number((s.chapterProgress || 0).toFixed(3)),
      chapterProgressLabel: s.chapterProgressLabel || "",
      escapeProgress: Number((s.escapeProgress || 0).toFixed(3)),
      objectiveHint: s.objectiveHint || "",
      adrenalineStreak: s.adrenalineStreak || 0,
      countdownLabel: s.countdownLabel || "",
      bossHeliActive: !!(s.bossHeliActive || s.wantedLevel >= 5),
      pursuitStyle: (s.pursuitIntel && s.pursuitIntel.style) || "balanced",
      pursuitTactic: (s.pursuitIntel && s.pursuitIntel.tactic) || "patrol",
      driftAngleDeg: s.driftAngleDeg || 0,
      rpm: Number((s.player.rpm || 0.14).toFixed(2)),
      transmissionMode: (Phys.calSettings && Phys.calSettings.transmissionMode) || "auto",
      physicsProfile: (Phys.calSettings && Phys.calSettings.physicsProfile) || "balanced",
      timeOfDay: s.timeOfDay || "night",
      photoMode: !!s.photoMode,
      photoFilter: s.photoFilter || "none",
      distanceM: Math.round(s.distanceM || 0),
      maxDriftAngle: Math.round(s.maxDriftAngle || 0)
    };
    window.AndroidBridge.onGameEvent(JSON.stringify(payload));
  }

  let lastLoopErrMs = -9999;

  function loop(nowMs) {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;

    try {
      Phys.step(dt);
    } catch (err) {
      if (nowMs - lastLoopErrMs > 2000) {
        lastLoopErrMs = nowMs;
        console.error("Physics step error:", err);
      }
    }

    try {
      Engine.render(Phys.state, dt);

      const wObj = loadedWorlds[activeCity];
      Radar.setVisible(Phys.state.mode === "playing" && !Phys.state.photoMode);
      if (Phys.state.mode === "playing" && !Phys.state.photoMode && wObj) {
        Radar.render(Phys.state, wObj);
      }

      bridgeAccum += dt;
      if (bridgeAccum >= 0.065 || Phys.state.mode !== lastSentMode) {
        bridgeAccum = 0;
        lastSentMode = Phys.state.mode;
        pushTelemetry();
      }
    } catch (err) {
      if (nowMs - lastLoopErrMs > 2000) {
        lastLoopErrMs = nowMs;
        console.error("Render loop error:", err);
      }
    }

    requestAnimationFrame(loop);
  }

  let bootPromise = null;

  function bootstrap() {
    if (bootPromise) return bootPromise;
    bootPromise = (async () => {
      const glCanvas = document.getElementById("gl-canvas");
      const fxCanvas = document.getElementById("fx-canvas");
      const radarCanvas = document.getElementById("radar-canvas");

      const ok = Engine.init(glCanvas, fxCanvas);
      if (!ok) {
        console.error("WebGL2 context initialization failed");
        return;
      }

      Radar.init(radarCanvas);
      Phys.init(null, Audio || null, Engine);
      Phys.bindInput(fxCanvas);

      try {
        const wObj = await ensureCity("istanbul");
        if (modeSeq === 0) {
          Phys.setWorld(wObj);
          if (Phys.initMenuChase) Phys.initMenuChase();
        }
      } catch (err) {
        console.error("Bootstrap city/chase setup failed:", err);
      }

      if (Audio && modeSeq === 0) {
        try {
          Audio.setMode("menu", "istanbul", Phys.state.custom.carId);
        } catch (err) {
          console.warn("Audio bootstrap warning:", err);
        }
      }

      const firstGestureUnlock = () => {
        if (Audio) Audio.unlock();
        window.removeEventListener("pointerdown", firstGestureUnlock, true);
        window.removeEventListener("touchstart", firstGestureUnlock, true);
        window.removeEventListener("keydown", firstGestureUnlock, true);
      };
      window.addEventListener("pointerdown", firstGestureUnlock, true);
      window.addEventListener("touchstart", firstGestureUnlock, true);
      window.addEventListener("keydown", firstGestureUnlock, true);

      window.addEventListener("resize", () => Engine.resize());
      window.addEventListener("orientationchange", () => {
        setTimeout(() => Engine.resize(), 80);
        setTimeout(() => Engine.resize(), 260);
      });
      window.addEventListener("pagehide", () => { if (Audio) Audio.shutdown(); });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          if (Audio) Audio.setPaused(true, true);
          if (Phys.state.mode === "playing") {
            Phys.state.mode = "paused";
            pushTelemetry();
          }
        }
      });

      lastFrameMs = performance.now();
      requestAnimationFrame(loop);
    })();
    return bootPromise;
  }

  return {
    bootstrap,
    setMode: async (mode, city) => {
      const seq = ++modeSeq;
      const targetCity = mode === "menu" ? "istanbul" : city;
      if (targetCity && targetCity !== activeCity) await ensureCity(targetCity);
      if (seq !== modeSeq) return;
      Phys.state.mode = mode;
      if (mode !== "playing" && mode !== "calibration" && Phys.resetControls) {
        Phys.resetControls();
      }
      if (mode === "menu" && Phys.initMenuChase) {
        Phys.initMenuChase();
      }
      Audio.unlock();
      Audio.setPaused(mode === "paused" || mode === "busted" || mode === "victory");
      Audio.setMode(mode, activeCity, Phys.state.custom.carId);
      pushTelemetry();
    },
    startGame: async (optsJson) => {
      const seq = ++modeSeq;
      const opts = typeof optsJson === "string" ? JSON.parse(optsJson) : optsJson;
      const targetCity = opts.gameMode === "campaign"
        ? ((Phys.CHAPTERS.find(c => c.id === opts.chapter) || Phys.CHAPTERS[0]).city)
        : (opts.city || "ankara");
      await ensureCity(targetCity);
      if (seq !== modeSeq) return;
      Audio.unlock();
      Audio.setPaused(false);
      Phys.startRun(opts);
      Audio.playUi("ignition");
      pushTelemetry();
    },
    updateCustom: (customJson) => {
      const c = typeof customJson === "string" ? JSON.parse(customJson) : customJson;
      Phys.updateCustom(c);
    },
    setDamageLevel: (pct) => {
      if (Engine.setDamageLevel) Engine.setDamageLevel((pct || 0) / 100);
      Phys.state.custom.carWearPct = pct || 0;
    },
    updateCalibration: (calJson) => {
      const c = typeof calJson === "string" ? JSON.parse(calJson) : calJson;
      Phys.updateCalibration(c);
    },
    updateAudioSettings: (aJson) => {
      const a = typeof aJson === "string" ? JSON.parse(aJson) : aJson;
      Audio.updateSettings(a);
    },
    setMasterAudio: (muted, vol) => {
      if (Audio.setMasterMute) Audio.setMasterMute(!!muted);
      if (typeof vol === "number" && Audio.setMasterVolume) Audio.setMasterVolume(vol);
    },
    updateGraphics: (quality, photoSafe, retroMode, reduceShake, colorblindSafe, brandSafe) => {
      Engine.setQuality(quality, photoSafe, retroMode, reduceShake, colorblindSafe);
      if (brandSafe !== undefined && Phys.setBrandSafe) Phys.setBrandSafe(brandSafe);
    },
    setAccessibility: (retroMode, reduceShake, colorblindSafe, brandSafe) => {
      if (Engine.setAccessibility) Engine.setAccessibility({ retroMode, reduceShake, colorblindSafe });
      if (brandSafe !== undefined && Phys.setBrandSafe) Phys.setBrandSafe(brandSafe);
    },
    setHybridAction: (hb, nos) => {
      Phys.setHybridControls(!!hb, !!nos);
    },
    setClassicControls: (l, r, g, b, hb, nos, rev) => {
      Phys.setClassicControls({ left: !!l, right: !!r, gas: !!g, brake: !!b, handbrake: !!hb, nos: !!nos, reverse: !!rev });
    },
    setExternalRadioActive: (active) => {
      if (Audio.setExternalRadioActive) Audio.setExternalRadioActive(!!active);
    },
    setRadioStation: (stationKey) => {
      if (Audio.setStation) Audio.setStation(stationKey);
      pushTelemetry();
    },
    playUiSound: (kind) => {
      Audio.unlock();
      Audio.playUi(kind);
    },
    pauseFromLifecycle: () => {
      Audio.setPaused(true, true);
      if (Phys.state.mode === "playing") {
        Phys.state.mode = "paused";
        pushTelemetry();
      }
    },
    resumeFromLifecycle: () => {
      if (Phys.state.mode === "menu" || Phys.state.mode === "garage" || Phys.state.mode === "calibration") {
        Audio.setPaused(false);
      }
    },
    shutdownAudio: () => {
      Audio.shutdown();
    },
    setLanguage: (lang) => {
      activeLang = (lang === "en" || lang === "de" || lang === "ar") ? lang : "tr";
      if (Phys.setLanguage) Phys.setLanguage(activeLang);
      if (Audio.setLanguage) Audio.setLanguage(activeLang);
      pushTelemetry();
    },
    cycleCamera: () => {
      Phys.cycleCameraMode();
      pushTelemetry();
    },
    setRearView: (active) => {
      if (Phys.setRearView) Phys.setRearView(!!active);
    },
    flashHeadlights: () => {
      if (Phys.flashHeadlights) Phys.flashHeadlights();
      pushTelemetry();
    },
    toggleRadio: () => {
      const r = Audio.toggleRadio();
      const onTxt = activeLang === "en" ? `Radio On: ${r.stationName}`
        : (activeLang === "de" ? `Radio An: ${r.stationName}`
        : (activeLang === "ar" ? `الراديو قيد التشغيل: ${r.stationName}`
        : `Radyo Açık: ${r.stationName}`));
      const offTxt = activeLang === "en" ? "Radio Off"
        : (activeLang === "de" ? "Radio Aus"
        : (activeLang === "ar" ? "الراديو مغلق"
        : "Radyo Kapatıldı"));
      Phys.state.subtitle = r.radioOn ? onTxt : offTxt;
      Phys.state.subtitleTimer = 1.8;
      pushTelemetry();
    },
    switchRadioStation: () => {
      const r = Audio.switchStation();
      Phys.state.subtitle = activeLang === "en" ? `Station: ${r.stationName}`
        : (activeLang === "de" ? `Sender: ${r.stationName}`
        : (activeLang === "ar" ? `المحطة: ${r.stationName}`
        : `Kanal Değişti: ${r.stationName}`));
      Phys.state.subtitleTimer = 1.8;
      pushTelemetry();
    },
    shiftGearUp: () => {
      if (Phys.shiftGearUp) Phys.shiftGearUp();
      pushTelemetry();
    },
    shiftGearDown: () => {
      if (Phys.shiftGearDown) Phys.shiftGearDown();
      pushTelemetry();
    },
    setDynamicCycle: (enabled) => {
      if (Phys.setDynamicCycle) Phys.setDynamicCycle(!!enabled);
      pushTelemetry();
    },
    setPhotoMode: (active) => {
      if (Phys.setPhotoMode) Phys.setPhotoMode(!!active);
      pushTelemetry();
    },
    setPhotoOptions: (optsJson) => {
      const opts = typeof optsJson === "string" ? JSON.parse(optsJson) : optsJson;
      if (Phys.setPhotoOptions) Phys.setPhotoOptions(opts);
      pushTelemetry();
    },
    orbitPhotoCam: (dyaw, dpitch, dzoom) => {
      if (Phys.orbitPhotoCam) Phys.orbitPhotoCam(dyaw || 0, dpitch || 0, dzoom || 0);
    },
    applyAiAcousticProfile: (profileJson) => {
      const profile = typeof profileJson === "string" ? JSON.parse(profileJson) : profileJson;
      if (Phys.applyAiAcousticProfile) Phys.applyAiAcousticProfile(profile);
      else if (Audio.applyAiAcousticProfile) Audio.applyAiAcousticProfile(profile);
    },
    clearAiAcousticProfile: () => {
      if (Phys.clearAiAcousticProfile) Phys.clearAiAcousticProfile();
      else if (Audio.clearAiAcousticProfile) Audio.clearAiAcousticProfile();
    },
    previewExhaustShow: () => {
      if (Phys.previewExhaustShow) Phys.previewExhaustShow();
      else if (Audio.previewExhaustShow) Audio.previewExhaustShow();
    }
  };
})();

if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", () => {
    window.SahinGame.bootstrap();
  });
} else {
  window.SahinGame.bootstrap();
}
