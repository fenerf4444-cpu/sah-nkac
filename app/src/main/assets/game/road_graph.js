// Connected Urban Road Graph + Bounded A* Pathfinding for Smart Police Pursuit & Intersection Traffic
(function (root) {
  function isInWater(x, z, waterZones, pad = 2.0) {
    if (!waterZones || waterZones.length === 0) return false;
    for (let i = 0; i < waterZones.length; i++) {
      const wz = waterZones[i];
      if (x >= wz.minX + pad && x <= wz.maxX - pad && z >= wz.minZ + pad && z <= wz.maxZ - pad) {
        return true;
      }
    }
    return false;
  }

  function segmentIntersectsWater(ax, az, bx, bz, waterZones) {
    if (!waterZones || waterZones.length === 0) return false;
    // Sample 3 interior points; non-bridge roads inside water are invalid shortcuts
    for (let t = 0.2; t <= 0.85; t += 0.3) {
      const px = ax + (bx - ax) * t;
      const pz = az + (bz - az) * t;
      if (isInWater(px, pz, waterZones, 3.0)) return true;
    }
    return false;
  }

  function build(roads, waterZones = [], roundabouts = []) {
    const nodes = [];
    const snapDist = 6.0;
    const snapDistSq = snapDist * snapDist;

    function addOrMergeNode(x, z, isBridge = false, width = 13.0) {
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const dx = n.x - x, dz = n.z - z;
        if (dx * dx + dz * dz <= snapDistSq) {
          if (isBridge) n.isBridge = true;
          if (width > n.width) n.width = width;
          return n.id;
        }
      }
      const id = nodes.length;
      nodes.push({ id, x, z, isBridge: !!isBridge, width: width || 13.0, edges: [] });
      return id;
    }

    function addEdge(aId, bId, isBridge, isTramOnly, width) {
      if (aId === bId) return;
      const a = nodes[aId], b = nodes[bId];
      if (!isBridge && segmentIntersectsWater(a.x, a.z, b.x, b.z, waterZones)) return;
      const dist = Math.hypot(b.x - a.x, b.z - a.z);
      if (dist < 1.0) return;
      const cost = dist * (isBridge ? 0.92 : (width >= 20 ? 0.95 : 1.0));
      const addDirected = (fromNode, toId) => {
        for (let k = 0; k < fromNode.edges.length; k++) {
          if (fromNode.edges[k].to === toId) {
            if (cost < fromNode.edges[k].cost) {
              fromNode.edges[k].cost = cost;
              fromNode.edges[k].dist = dist;
              fromNode.edges[k].isBridge = isBridge;
            }
            return;
          }
        }
        fromNode.edges.push({ to: toId, dist, cost, isBridge: !!isBridge, tramOnly: !!isTramOnly });
      };
      addDirected(a, bId);
      addDirected(b, aId);
    }

    // Step 1: Extract road segments and collect split points (endpoints + any crossing intersections)
    const rawSegs = [];
    (roads || []).forEach((rd, rdIdx) => {
      const pts = rd.points || [];
      const isBridge = !!rd.bridge;
      const isTramOnly = !!rd.tramway && !rd.bridge && (rd.lanes || 2) <= 2;
      const width = rd.width || 13.0;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i], p1 = pts[i + 1];
        const segLen = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        if (segLen < 1.5) continue;
        rawSegs.push({
          ax: p0[0], az: p0[1],
          bx: p1[0], bz: p1[1],
          rdIdx, isBridge, isTramOnly, width,
          splits: [0, 1]
        });
      }
    });

    // Detect segment-segment crossings so streets without shared explicit vertices still split & connect
    for (let i = 0; i < rawSegs.length; i++) {
      const s1 = rawSegs[i];
      const d1x = s1.bx - s1.ax, d1z = s1.bz - s1.az;
      for (let j = i + 1; j < rawSegs.length; j++) {
        const s2 = rawSegs[j];
        if (s1.isBridge !== s2.isBridge) continue;
        const d2x = s2.bx - s2.ax, d2z = s2.bz - s2.az;
        const denom = d1x * d2z - d1z * d2x;
        if (Math.abs(denom) < 1e-3) continue;
        const t = ((s2.ax - s1.ax) * d2z - (s2.az - s1.az) * d2x) / denom;
        const u = ((s2.ax - s1.ax) * d1z - (s2.az - s1.az) * d1x) / denom;
        if (t > 0.03 && t < 0.97 && u > 0.03 && u < 0.97) {
          s1.splits.push(t);
          s2.splits.push(u);
        }
      }
    }

    // Step 2: Materialize nodes and edges along sorted split intervals
    for (let i = 0; i < rawSegs.length; i++) {
      const s = rawSegs[i];
      s.splits.sort((a, b) => a - b);
      let prevId = null;
      let prevT = -1;
      for (let k = 0; k < s.splits.length; k++) {
        const t = s.splits[k];
        if (prevT >= 0 && Math.abs(t - prevT) < 0.02) continue;
        const px = s.ax + (s.bx - s.ax) * t;
        const pz = s.az + (s.bz - s.az) * t;
        const nId = addOrMergeNode(px, pz, s.isBridge, s.width);
        if (prevId !== null) {
          addEdge(prevId, nId, s.isBridge, s.isTramOnly, s.width);
        }
        prevId = nId;
        prevT = t;
      }
    }

    // Also tag roundabout junctions so pathfinding handles plazas cleanly
    for (let r = 0; r < (roundabouts || []).length; r++) {
      const rb = roundabouts[r];
      const nId = nearestNode(rb.x, rb.z);
      if (nId >= 0) nodes[nId].isRoundabout = true;
    }

    function nearestNode(x, z, opts = {}) {
      if (nodes.length === 0) return -1;
      const avoidWaterSideCheck = !!opts.sameSideOfWater && waterZones && waterZones.length > 0;
      let bestId = -1;
      let bestD2 = Infinity;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (avoidWaterSideCheck) {
          // Avoid snapping straight across a water zone edge if a same-side street exists
          if (segmentIntersectsWater(x, z, n.x, n.z, waterZones)) continue;
        }
        const dx = n.x - x, dz = n.z - z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestId = i;
        }
      }
      if (bestId < 0 && avoidWaterSideCheck) {
        return nearestNode(x, z, { sameSideOfWater: false });
      }
      return bestId;
    }

    function findPath(startX, startZ, goalX, goalZ, opts = {}) {
      if (nodes.length === 0) return [];
      const startId = nearestNode(startX, startZ, { sameSideOfWater: true });
      const goalId = nearestNode(goalX, goalZ, { sameSideOfWater: true });
      if (startId < 0 || goalId < 0) return [];
      if (startId === goalId) {
        const n = nodes[startId];
        return [{ x: n.x, z: n.z, isBridge: n.isBridge }, { x: goalX, z: goalZ, isBridge: false }];
      }

      const maxExpanded = opts.maxExpanded || 260;
      const nCount = nodes.length;
      const gScore = new Float64Array(nCount);
      const fScore = new Float64Array(nCount);
      const cameFrom = new Int32Array(nCount);
      const closed = new Uint8Array(nCount);
      gScore.fill(Infinity);
      fScore.fill(Infinity);
      cameFrom.fill(-1);

      const gx = nodes[goalId].x, gz = nodes[goalId].z;
      gScore[startId] = 0;
      fScore[startId] = Math.hypot(gx - nodes[startId].x, gz - nodes[startId].z);
      const open = [startId];
      let expanded = 0;
      let reachedGoal = false;

      while (open.length > 0 && expanded < maxExpanded) {
        // Linear min-extract is fast for urban graphs (< 250 nodes) with zero heap churn
        let bestIdx = 0;
        let bestF = fScore[open[0]];
        for (let i = 1; i < open.length; i++) {
          const f = fScore[open[i]];
          if (f < bestF) { bestF = f; bestIdx = i; }
        }
        const cur = open[bestIdx];
        open[bestIdx] = open[open.length - 1];
        open.pop();

        if (cur === goalId) {
          reachedGoal = true;
          break;
        }
        if (closed[cur]) continue;
        closed[cur] = 1;
        expanded++;

        const curNode = nodes[cur];
        for (let e = 0; e < curNode.edges.length; e++) {
          const edge = curNode.edges[e];
          const nb = edge.to;
          if (closed[nb]) continue;
          const tentativeG = gScore[cur] + edge.cost;
          if (tentativeG < gScore[nb]) {
            cameFrom[nb] = cur;
            gScore[nb] = tentativeG;
            fScore[nb] = tentativeG + Math.hypot(gx - nodes[nb].x, gz - nodes[nb].z);
            if (!open.includes(nb)) open.push(nb);
          }
        }
      }

      if (!reachedGoal) return [];

      const rev = [];
      let trace = goalId;
      while (trace !== -1) {
        const nd = nodes[trace];
        rev.push({ x: nd.x, z: nd.z, isBridge: nd.isBridge, id: nd.id });
        if (trace === startId) break;
        trace = cameFrom[trace];
      }
      rev.reverse();
      rev.push({ x: goalX, z: goalZ, isBridge: false });
      return rev;
    }

    function steerLookahead(path, x, z, lookaheadDist = 18.0) {
      if (!path || path.length === 0) return null;
      // Drop waypoints already passed
      let bestIdx = 0;
      let bestD2 = Infinity;
      for (let i = 0; i < path.length; i++) {
        const d2 = (path[i].x - x) * (path[i].x - x) + (path[i].z - z) * (path[i].z - z);
        if (d2 < bestD2) { bestD2 = d2; bestIdx = i; }
      }
      const targetIdx = Math.min(path.length - 1, bestIdx + 1);
      for (let i = targetIdx; i < path.length; i++) {
        const d = Math.hypot(path[i].x - x, path[i].z - z);
        if (d >= lookaheadDist || i === path.length - 1) {
          return path[i];
        }
      }
      return path[path.length - 1];
    }

    return {
      nodes,
      nearestNode,
      findPath,
      steerLookahead
    };
  }

  const RoadGraph = { build };
  if (typeof window !== "undefined") window.RoadGraph = RoadGraph;
  if (typeof module !== "undefined" && module.exports) module.exports = RoadGraph;
})(typeof globalThis !== "undefined" ? globalThis : this);
