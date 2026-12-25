// Blender-Grade Procedural 3D Automotive, Cockpit Steering Wheel & Bendable Urban Prop Mesh Builder
window.VehicleBuilder = (() => {
  const M = window.Math3D;

  function makeVao(gl, pos, nrm, uv, idx, dynamic = false) {
    const posArr = new Float32Array(pos);
    const nrmArr = new Float32Array(nrm);
    const uvArr = new Float32Array(uv);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const posVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posVbo);
    gl.bufferData(gl.ARRAY_BUFFER, posArr, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    const nrmVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, nrmVbo);
    gl.bufferData(gl.ARRAY_BUFFER, nrmArr, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

    const uvVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvVbo);
    gl.bufferData(gl.ARRAY_BUFFER, uvArr, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);

    gl.bindVertexArray(null);
    if (!dynamic) return { vao, count: idx.length };
    return {
      vao,
      count: idx.length,
      posVbo,
      nrmVbo,
      positions: posArr,
      normals: nrmArr,
      originalPositions: new Float32Array(posArr),
      originalNormals: new Float32Array(nrmArr),
      indices: idx
    };
  }

  // Compute smooth vertex normals from triangle soup (strictly outward assuming CCW winding)
  function computeSmoothNormals(pos, idx) {
    const nrm = new Float32Array(pos.length);
    for (let i = 0; i < idx.length; i += 3) {
      const i0 = idx[i] * 3, i1 = idx[i + 1] * 3, i2 = idx[i + 2] * 3;
      const ax = pos[i1] - pos[i0], ay = pos[i1 + 1] - pos[i0 + 1], az = pos[i1 + 2] - pos[i0 + 2];
      const bx = pos[i2] - pos[i0], by = pos[i2 + 1] - pos[i0 + 1], bz = pos[i2 + 2] - pos[i0 + 2];
      const nx = ay * bz - az * by;
      const ny = az * bx - ax * bz;
      const nz = ax * by - ay * bx;
      nrm[i0] += nx; nrm[i0 + 1] += ny; nrm[i0 + 2] += nz;
      nrm[i1] += nx; nrm[i1 + 1] += ny; nrm[i1 + 2] += nz;
      nrm[i2] += nx; nrm[i2 + 1] += ny; nrm[i2 + 2] += nz;
    }
    for (let i = 0; i < nrm.length; i += 3) {
      const len = Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]) || 1;
      nrm[i] /= len; nrm[i + 1] /= len; nrm[i + 2] /= len;
    }
    return nrm;
  }

  // Loft a sequence of closed CCW rings (looking from +Z) with watertight end-caps
  function loftClosedRings(rings, smoothCaps = false) {
    const pos = [], uv = [], idx = [];
    const ringLen = rings[0].pts.length;
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      const v = i / Math.max(1, rings.length - 1);
      for (let j = 0; j < ringLen; j++) {
        const p = r.pts[j];
        pos.push(p[0], p[1], p[2]);
        uv.push(j / ringLen, v);
      }
    }
    for (let i = 0; i < rings.length - 1; i++) {
      const r0 = i * ringLen;
      const r1 = (i + 1) * ringLen;
      for (let j = 0; j < ringLen; j++) {
        const jNext = (j + 1) % ringLen;
        const a = r0 + j;
        const b = r0 + jNext;
        const c = r1 + j;
        const d = r1 + jNext;
        idx.push(a, b, c, b, d, c);
      }
    }

    // Back cap (-Z at i = 0)
    const backCenterIdx = pos.length / 3;
    const rBack = rings[0];
    let bx = 0, by = 0, bz = 0;
    rBack.pts.forEach(p => { bx += p[0]; by += p[1]; bz += p[2]; });
    pos.push(bx / ringLen, by / ringLen, bz / ringLen);
    uv.push(0.5, 0.5);
    const backRingStart = pos.length / 3;
    for (let j = 0; j < ringLen; j++) {
      const p = rBack.pts[j];
      pos.push(p[0], p[1], p[2]);
      uv.push(0.5 + p[0] * 0.4, 0.5 + p[1] * 0.4);
    }
    for (let j = 0; j < ringLen; j++) {
      const jNext = (j + 1) % ringLen;
      idx.push(backCenterIdx, backRingStart + jNext, backRingStart + j);
    }

    // Front cap (+Z at i = rings.length - 1)
    const frontCenterIdx = pos.length / 3;
    const rFront = rings[rings.length - 1];
    let fx = 0, fy = 0, fz = 0;
    rFront.pts.forEach(p => { fx += p[0]; fy += p[1]; fz += p[2]; });
    pos.push(fx / ringLen, fy / ringLen, fz / ringLen);
    uv.push(0.5, 0.5);
    const frontRingStart = pos.length / 3;
    for (let j = 0; j < ringLen; j++) {
      const p = rFront.pts[j];
      pos.push(p[0], p[1], p[2]);
      uv.push(0.5 + p[0] * 0.4, 0.5 + p[1] * 0.4);
    }
    for (let j = 0; j < ringLen; j++) {
      const jNext = (j + 1) % ringLen;
      idx.push(frontCenterIdx, frontRingStart + j, frontRingStart + jNext);
    }

    const nrm = computeSmoothNormals(pos, idx);
    if (!smoothCaps) {
      for (let j = 0; j <= ringLen; j++) {
        const bi = (backCenterIdx + j) * 3;
        nrm[bi] = 0; nrm[bi + 1] = 0; nrm[bi + 2] = -1;
        const fi = (frontCenterIdx + j) * 3;
        nrm[fi] = 0; nrm[fi + 1] = 0; nrm[fi + 2] = 1;
      }
    }
    return { pos, nrm, uv, idx };
  }

  // Sculpted Chassis with Smooth 34-Station Loft, Rounded Shoulders & Semicircular Wheel-Arch Cutouts
  function buildSculptedChassis(gl, dynamic = false) {
    const zStations = [
      -2.18, -2.10, -2.00, -1.89,
      -1.78, -1.70, -1.61, -1.52, -1.43, -1.34, -1.25, -1.16, -1.07, -0.98, -0.89,
      -0.65, -0.32, 0.0, 0.32, 0.65,
      0.93, 1.02, 1.11, 1.20, 1.29, 1.38, 1.47, 1.56, 1.65, 1.74, 1.83,
      1.94, 2.06, 2.17
    ];

    function wheelArchInset(z) {
      let arch = 0;
      const dFront = Math.abs(z - 1.38);
      if (dFront < 0.45) {
        const u = dFront / 0.45;
        arch = Math.max(arch, Math.sqrt(Math.max(0, 1 - u * u)));
      }
      const dRear = Math.abs(z + 1.34);
      if (dRear < 0.45) {
        const u = dRear / 0.45;
        arch = Math.max(arch, Math.sqrt(Math.max(0, 1 - u * u)));
      }
      return arch;
    }

    const rings = zStations.map(z => {
      const arch = wheelArchInset(z);
      const endTaper = z > 1.80
        ? (1.0 - Math.pow((z - 1.80) / 0.37, 1.35) * 0.085)
        : (z < -1.84 ? (1.0 - Math.pow((-1.84 - z) / 0.34, 1.35) * 0.075) : 1.0);
      const flareBoost = arch > 0.04 ? 0.030 * Math.sin(arch * Math.PI * 0.5) : 0;
      const crownW = 0.78 * endTaper + flareBoost * 0.35;
      const shoulderW = 0.928 * endTaper + flareBoost * 0.70;
      const beltW = (0.980 * endTaper + flareBoost) * (1.0 - arch * 0.02);
      const midW = (0.976 * endTaper + flareBoost * 0.55) * (1.0 - arch * 0.22);
      const lowerW = (0.942 * endTaper) * (1.0 - arch * 0.32);
      const sillW = (0.892 * endTaper) * (1.0 - arch * 0.37);
      const underW = 0.76 * endTaper * (1.0 - arch * 0.35);

      const noseDrop = z > 1.32 ? Math.pow((z - 1.32) / 0.85, 1.25) * 0.062 : 0;
      const tailDrop = z < -1.78 ? Math.pow((-1.78 - z) / 0.40, 1.25) * 0.018 : 0;
      const topY = 0.288 - noseDrop - tailDrop;
      const shoulderY = 0.246 - noseDrop * 0.85 - tailDrop * 0.8;
      const beltY = 0.162 - noseDrop * 0.55 + arch * 0.040;
      const midY = -0.040 + arch * 0.260;
      const lowerY = -0.175 + arch * 0.395;
      const botY = -0.246 + arch * 0.452;

      const pts = [
        [ crownW,           topY + 0.012, z ],
        [ 0,                topY + 0.024, z ],
        [-crownW,           topY + 0.012, z ],
        [-shoulderW,        shoulderY,    z ],
        [-beltW,            beltY,        z ],
        [-midW,             midY,         z ],
        [-lowerW,           lowerY,       z ],
        [-sillW,            botY + 0.030, z ],
        [-underW,           botY,         z ],
        [ 0,                botY - 0.014, z ],
        [ underW,           botY,         z ],
        [ sillW,            botY + 0.030, z ],
        [ lowerW,           lowerY,       z ],
        [ midW,             midY,         z ],
        [ beltW,            beltY,        z ],
        [ shoulderW,        shoulderY,    z ]
      ];
      return { pts };
    });

    const geom = loftClosedRings(rings, false);
    return makeVao(gl, geom.pos, geom.nrm, geom.uv, geom.idx, dynamic);
  }

  // Sculpted Hood Panel with Smooth 8-Station Longitudinal Curvature & Center Power Dome
  function buildSculptedHood(gl) {
    const zList = [-0.74, -0.54, -0.32, -0.10, 0.14, 0.38, 0.58, 0.74];
    const rings = zList.map(z => {
      const t = (z + 0.74) / 1.48;
      const w = M.lerp(0.895, 0.815, Math.pow(t, 1.15));
      const drop = Math.pow(t, 1.55) * 0.092;
      const dome = Math.sin(t * Math.PI) * 0.026;
      const topY = 0.086 - drop;
      const botY = -0.052 - drop * 0.6;
      return {
        pts: [
          [ w * 0.76, topY + 0.005, z ],
          [ 0.28,     topY + 0.019 + dome, z ],
          [ 0.00,     topY + 0.024 + dome * 1.1, z ],
          [-0.28,     topY + 0.019 + dome, z ],
          [-w * 0.76, topY + 0.005, z ],
          [-w * 0.94, topY - 0.016, z ],
          [-w,        topY - 0.036, z ],
          [-w * 0.96, botY, z ],
          [ w * 0.96, botY, z ],
          [ w,        topY - 0.036, z ],
          [ w * 0.94, topY - 0.016, z ]
        ]
      };
    });
    const geom = loftClosedRings(rings, false);
    return makeVao(gl, geom.pos, geom.nrm, geom.uv, geom.idx, false);
  }

  // Sculpted Trunk Decklid with Smooth 6-Station Taper & Subtle Integrated Lip
  function buildSculptedTrunk(gl) {
    const zList = [-0.56, -0.44, -0.26, -0.02, 0.26, 0.56];
    const rings = zList.map(z => {
      const t = (z + 0.56) / 1.12;
      const w = M.lerp(0.835, 0.895, t);
      const lipKick = z < -0.36 ? Math.sin(((z + 0.56) / 0.20) * Math.PI * 0.5) * 0.022 : 0;
      const topY = 0.082 + lipKick + t * 0.020;
      const botY = -0.052;
      return {
        pts: [
          [ w * 0.76, topY + 0.004, z ],
          [ 0.24,     topY + 0.014, z ],
          [-0.24,     topY + 0.014, z ],
          [-w * 0.76, topY + 0.004, z ],
          [-w * 0.94, topY - 0.015, z ],
          [-w,        topY - 0.032, z ],
          [-w * 0.96, botY, z ],
          [ w * 0.96, botY, z ],
          [ w,        topY - 0.032, z ],
          [ w * 0.94, topY - 0.015, z ]
        ]
      };
    });
    const geom = loftClosedRings(rings, false);
    return makeVao(gl, geom.pos, geom.nrm, geom.uv, geom.idx, false);
  }

  // Sculpted Greenhouse Cabin ("sedan" | "wagon" | "compact" | "egea") with Smooth 7-8 Station Curvature
  function buildSculptedCabin(gl, variant = "sedan") {
    const isWagon = variant === "wagon";
    const isCompact = variant === "compact";
    const isEgea = variant === "egea";
    const lenMul = isWagon ? 1.36 : (isCompact ? 0.90 : 1.0);
    const specs = isWagon ? [
      [-1.44, 0.79, 0.67, -0.26, 0.24],
      [-1.24, 0.83, 0.69, -0.26, 0.28],
      [-0.72, 0.85, 0.70, -0.26, 0.29],
      [-0.20, 0.86, 0.71, -0.26, 0.295],
      [ 0.26, 0.85, 0.70, -0.26, 0.285],
      [ 0.60, 0.84, 0.68, -0.26, 0.16],
      [ 0.96, 0.82, 0.65, -0.26, -0.18]
    ] : isEgea ? [
      [-1.24, 0.82, 0.66, -0.26, -0.18],
      [-0.88, 0.84, 0.69, -0.26,  0.14],
      [-0.56, 0.86, 0.71, -0.26,  0.27],
      [-0.10, 0.87, 0.72, -0.26,  0.29],
      [ 0.36, 0.86, 0.70, -0.26,  0.27],
      [ 0.72, 0.84, 0.67, -0.26,  0.08],
      [ 1.12, 0.82, 0.64, -0.26, -0.19]
    ] : [
      [-1.08 * lenMul, 0.80, 0.65, -0.26, -0.17],
      [-0.82 * lenMul, 0.82, 0.67, -0.26,  0.12],
      [-0.58 * lenMul, 0.84, 0.69, -0.26,  0.27],
      [-0.12,          0.86, 0.70, -0.26,  0.29],
      [ 0.34 * lenMul, 0.85, 0.69, -0.26,  0.275],
      [ 0.68 * lenMul, 0.83, 0.66, -0.26,  0.08],
      [ 1.00 * lenMul, 0.81, 0.63, -0.26, -0.18]
    ];

    const rings = specs.map(([z, bw, tw, by, ty]) => {
      const midW = (bw + tw) * 0.52;
      const midY = (by + ty) * 0.5;
      return {
        pts: [
          [ tw * 0.74, ty + 0.010, z ],
          [ 0,         ty + 0.028, z ],
          [-tw * 0.74, ty + 0.010, z ],
          [-tw * 0.96, ty - 0.018, z ],
          [-midW,      midY,       z ],
          [-bw,        by + 0.032, z ],
          [-bw * 0.96, by,         z ],
          [ bw * 0.96, by,         z ],
          [ bw,        by + 0.032, z ],
          [ midW,      midY,       z ],
          [ tw * 0.96, ty - 0.018, z ]
        ]
      };
    });
    const geom = loftClosedRings(rings, true);
    return makeVao(gl, geom.pos, geom.nrm, geom.uv, geom.idx, false);
  }

  // Smooth 9-Station Wrap-Around Molded Automotive Bumper with Chamfered Edges
  function buildMoldedBumper(gl, dir = 1) {
    const stations = [
      [-0.96, -0.17 * dir, 0.90],
      [-0.90, -0.07 * dir, 0.94],
      [-0.74, -0.01 * dir, 0.97],
      [-0.38,  0.03 * dir, 1.00],
      [ 0.00,  0.045 * dir, 1.00],
      [ 0.38,  0.03 * dir, 1.00],
      [ 0.74, -0.01 * dir, 0.97],
      [ 0.90, -0.07 * dir, 0.94],
      [ 0.96, -0.17 * dir, 0.90]
    ];
    const pos = [], uv = [], idx = [];
    const ringLen = 10;
    stations.forEach(([x, zOff, hScale], i) => {
      const hy = 0.114 * hScale;
      const hz = 0.124;
      const zc = zOff;
      const ring = [
        [x,  hy * 0.65, zc + hz],
        [x,  hy * 0.95, zc + hz * 0.65],
        [x,  hy,        zc + hz * 0.15],
        [x,  hy,        zc - hz * 0.75],
        [x,  hy * 0.72, zc - hz],
        [x, -hy * 0.72, zc - hz],
        [x, -hy,        zc - hz * 0.75],
        [x, -hy,        zc + hz * 0.15],
        [x, -hy * 0.95, zc + hz * 0.65],
        [x, -hy * 0.65, zc + hz]
      ];
      ring.forEach((p, j) => {
        pos.push(p[0], p[1], p[2]);
        uv.push(i / (stations.length - 1), j / ringLen);
      });
    });
    for (let i = 0; i < stations.length - 1; i++) {
      const r0 = i * ringLen, r1 = (i + 1) * ringLen;
      for (let j = 0; j < ringLen; j++) {
        const jn = (j + 1) % ringLen;
        idx.push(r0 + j, r1 + j, r0 + jn, r0 + jn, r1 + j, r1 + jn);
      }
    }
    const lc = pos.length / 3;
    pos.push(stations[0][0], 0, stations[0][1]); uv.push(0.5, 0.5);
    for (let j = 0; j < ringLen; j++) {
      const jn = (j + 1) % ringLen;
      idx.push(lc, j, jn);
    }
    const rc = pos.length / 3;
    const last = stations.length - 1;
    pos.push(stations[last][0], 0, stations[last][1]); uv.push(0.5, 0.5);
    const rOff = last * ringLen;
    for (let j = 0; j < ringLen; j++) {
      const jn = (j + 1) % ringLen;
      idx.push(rc, rOff + jn, rOff + j);
    }
    const nrm = computeSmoothNormals(pos, idx);
    return makeVao(gl, pos, nrm, uv, idx, false);
  }

  function appendBoxToArrays(pos, nrm, uv, idx, cx, cy, cz, w, h, d, rx = 0, ry = 0, rz = 0) {
    const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
    const m = M.mat4Transform(cx, cy, cz, rx, ry, rz, 1, 1, 1);
    const xf = (x, y, z) => [
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14]
    ];
    const xfN = (nx, ny, nz) => {
      const ox = m[0] * nx + m[4] * ny + m[8] * nz;
      const oy = m[1] * nx + m[5] * ny + m[9] * nz;
      const oz = m[2] * nx + m[6] * ny + m[10] * nz;
      const len = Math.hypot(ox, oy, oz) || 1;
      return [ox / len, oy / len, oz / len];
    };
    const faces = [
      [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd], [0, 1, 0]],
      [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd], [0, -1, 0]],
      [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd], [0, 0, 1]],
      [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd], [0, 0, -1]],
      [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd], [1, 0, 0]],
      [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd], [-1, 0, 0]]
    ];
    faces.forEach(f => {
      const base = pos.length / 3;
      const wn = xfN(f[4][0], f[4][1], f[4][2]);
      for (let k = 0; k < 4; k++) {
        const wp = xf(f[k][0], f[k][1], f[k][2]);
        pos.push(wp[0], wp[1], wp[2]);
        nrm.push(wn[0], wn[1], wn[2]);
        uv.push(k === 1 || k === 2 ? 1 : 0, k === 0 || k === 1 ? 1 : 0);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
  }

  function appendCylinderToArrays(pos, nrm, uv, idx, cx, cy, cz, radTop, radBot, height, segs = 10, rx = 0, ry = 0, rz = 0) {
    const m = M.mat4Transform(cx, cy, cz, rx, ry, rz, 1, 1, 1);
    const xf = (x, y, z) => [
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14]
    ];
    const xfN = (nx, ny, nz) => {
      const ox = m[0] * nx + m[4] * ny + m[8] * nz;
      const oy = m[1] * nx + m[5] * ny + m[9] * nz;
      const oz = m[2] * nx + m[6] * ny + m[10] * nz;
      const len = Math.hypot(ox, oy, oz) || 1;
      return [ox / len, oy / len, oz / len];
    };
    const hh = height * 0.5;
    const base = pos.length / 3;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const ptT = xf(ca * radTop, hh, -sa * radTop);
      const ptB = xf(ca * radBot, -hh, -sa * radBot);
      const nVec = xfN(ca, 0.15, -sa);
      pos.push(ptT[0], ptT[1], ptT[2]); nrm.push(nVec[0], nVec[1], nVec[2]); uv.push(i / segs, 0);
      pos.push(ptB[0], ptB[1], ptB[2]); nrm.push(nVec[0], nVec[1], nVec[2]); uv.push(i / segs, 1);
    }
    for (let i = 0; i < segs; i++) {
      const b = base + i * 2;
      idx.push(b, b + 1, b + 3, b, b + 3, b + 2);
    }
    if (radTop > 0.04) {
      const cTop = pos.length / 3;
      const ptC = xf(0, hh, 0), nUp = xfN(0, 1, 0);
      pos.push(ptC[0], ptC[1], ptC[2]); nrm.push(nUp[0], nUp[1], nUp[2]); uv.push(0.5, 0.5);
      const rStart = pos.length / 3;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const p = xf(Math.cos(a) * radTop, hh, -Math.sin(a) * radTop);
        pos.push(p[0], p[1], p[2]); nrm.push(nUp[0], nUp[1], nUp[2]); uv.push(0.5 + Math.cos(a) * 0.45, 0.5 - Math.sin(a) * 0.45);
      }
      for (let i = 0; i < segs; i++) idx.push(cTop, rStart + i, rStart + i + 1);
    }
    if (radBot > 0.04) {
      const cBot = pos.length / 3;
      const ptC = xf(0, -hh, 0), nDn = xfN(0, -1, 0);
      pos.push(ptC[0], ptC[1], ptC[2]); nrm.push(nDn[0], nDn[1], nDn[2]); uv.push(0.5, 0.5);
      const rStart = pos.length / 3;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const p = xf(Math.cos(a) * radBot, -hh, -Math.sin(a) * radBot);
        pos.push(p[0], p[1], p[2]); nrm.push(nDn[0], nDn[1], nDn[2]); uv.push(0.5 + Math.cos(a) * 0.45, 0.5 - Math.sin(a) * 0.45);
      }
      for (let i = 0; i < segs; i++) idx.push(cBot, rStart + i + 1, rStart + i);
    }
  }

  // Flush Sculpted 3D Multi-Spoke Alloy Rim Faces + Stepped Hub Collar + 5-Lug Detail
  function buildRimSpokeMesh(gl, rimId = "cms40") {
    const pos = [], nrm = [], uv = [], idx = [];
    const spokeCount = rimId === "bbs" ? 10 : (rimId === "mangels" ? 8 : 5);
    const spokeThick = rimId === "bbs" ? 0.018 : (rimId === "mangels" ? 0.040 : 0.052);
    const spokeLen = 0.192;

    [-0.108, 0.108].forEach(xDish => {
      const dishTilt = xDish > 0 ? -0.06 : 0.06;
      const outward = Math.sign(xDish);
      appendCylinderToArrays(pos, nrm, uv, idx, xDish - outward * 0.015, 0, 0, 0.114, 0.114, 0.048, 20, 0, 0, Math.PI * 0.5);
      for (let i = 0; i < spokeCount; i++) {
        const a = (i / spokeCount) * Math.PI * 2;
        const cy = Math.cos(a) * 0.145;
        const cz = Math.sin(a) * 0.145;
        if (rimId === "bbs") {
          [-0.20, 0.20].forEach(yOff => {
            appendBoxToArrays(pos, nrm, uv, idx, xDish, cy, cz, 0.036, spokeLen, spokeThick, -(a + yOff), 0, dishTilt);
          });
        } else {
          appendBoxToArrays(pos, nrm, uv, idx, xDish, cy, cz, 0.042, spokeLen, spokeThick, -a, 0, dishTilt);
        }
      }
      for (let b = 0; b < 5; b++) {
        const ba = (b / 5) * Math.PI * 2 + 0.3;
        appendCylinderToArrays(pos, nrm, uv, idx, xDish + outward * 0.018, Math.cos(ba) * 0.056, Math.sin(ba) * 0.056, 0.012, 0.014, 0.022, 8, 0, 0, Math.PI * 0.5);
      }
    });
    return makeVao(gl, pos, nrm, uv, idx, false);
  }

  // Twin Cylindrical Chrome Exhaust Tailpipes with Inner Depth Collar
  function buildExhaustTipMesh(gl) {
    const pos = [], nrm = [], uv = [], idx = [];
    [-0.068, 0.068].forEach(xOff => {
      appendCylinderToArrays(pos, nrm, uv, idx, xOff, 0, 0, 0.054, 0.058, 0.30, 16, Math.PI * 0.5, 0, 0);
    });
    return makeVao(gl, pos, nrm, uv, idx, false);
  }

  // Sculpted 3D Cockpit Steering Wheel (Smooth Torus Grip + 12-o'clock Marker + 3 Spokes + Horn Hub)
  function buildSteeringWheelMesh(gl) {
    const pos = [], nrm = [], uv = [], idx = [];
    const majorR = 0.172;
    const minorR = 0.024;
    const ringSegs = 40;
    const tubeSegs = 16;
    const baseRing = pos.length / 3;
    for (let i = 0; i <= ringSegs; i++) {
      const u = (i / ringSegs) * Math.PI * 2;
      const cu = Math.cos(u), su = Math.sin(u);
      for (let j = 0; j <= tubeSegs; j++) {
        const v = (j / tubeSegs) * Math.PI * 2;
        const cv = Math.cos(v), sv = Math.sin(v);
        const r = majorR + minorR * cv;
        pos.push(r * cu, r * su, minorR * sv);
        nrm.push(cu * cv, su * cv, sv);
        uv.push(i / ringSegs, j / tubeSegs);
      }
    }
    const stride = tubeSegs + 1;
    for (let i = 0; i < ringSegs; i++) {
      for (let j = 0; j < tubeSegs; j++) {
        const a = baseRing + i * stride + j;
        const b = a + stride;
        const c = b + 1;
        const d = a + 1;
        idx.push(a, b, d, b, c, d);
      }
    }
    // 12-o'clock tactile drift marker ring + 3 Sporty Spokes (left, right, bottom-center)
    appendBoxToArrays(pos, nrm, uv, idx, 0.0, majorR, 0.0, 0.024, 0.056, 0.054, 0, 0, 0);
    appendBoxToArrays(pos, nrm, uv, idx, -0.090, 0.0, -0.01, 0.145, 0.030, 0.020, 0, 0, 0.08);
    appendBoxToArrays(pos, nrm, uv, idx,  0.090, 0.0, -0.01, 0.145, 0.030, 0.020, 0, 0, -0.08);
    appendBoxToArrays(pos, nrm, uv, idx,  0.0,  -0.090, -0.01, 0.034, 0.145, 0.020, 0, 0, 0);
    // Center Horn Pad Cylinder along Z-axis
    appendCylinderToArrays(pos, nrm, uv, idx, 0, 0, -0.005, 0.058, 0.060, 0.044, 16, Math.PI * 0.5, 0, 0);
    return makeVao(gl, pos, nrm, uv, idx, false);
  }

  // Base-Pivoted Tree Trunk & Multi-Tier Foliage (pivot y = 0 at asphalt/curb for bending!)
  function buildTreeTrunkBase(gl) {
    const pos = [], nrm = [], uv = [], idx = [];
    appendCylinderToArrays(pos, nrm, uv, idx, 0, 1.5, 0, 0.21, 0.29, 3.0, 8);
    return makeVao(gl, pos, nrm, uv, idx, false);
  }

  function buildTreeFoliageBase(gl) {
    const pos = [], nrm = [], uv = [], idx = [];
    appendCylinderToArrays(pos, nrm, uv, idx, 0, 3.6, 0, 0.42, 1.48, 2.3, 10);
    appendCylinderToArrays(pos, nrm, uv, idx, 0, 4.7, 0, 0.24, 1.24, 2.1, 10);
    appendCylinderToArrays(pos, nrm, uv, idx, 0, 5.8, 0, 0.06, 0.85, 1.6, 9);
    return makeVao(gl, pos, nrm, uv, idx, false);
  }

  // Base-Pivoted Mediterranean Palm Trunk & Arching Fronds (İzmir Kordon & İstanbul Sahil)
  function buildPalmTrunkBase(gl) {
    const pos = [], nrm = [], uv = [], idx = [];
    const segs = 5;
    for (let i = 0; i < segs; i++) {
      const y0 = i * 1.08 + 0.54;
      const leanX = Math.sin(i * 0.42) * 0.16;
      const rBot = 0.26 - i * 0.024;
      const rTop = 0.22 - i * 0.022;
      appendCylinderToArrays(pos, nrm, uv, idx, leanX, y0, 0, rTop, rBot, 1.14, 8, 0, 0, -0.05);
    }
    return makeVao(gl, pos, nrm, uv, idx, false);
  }

  function buildPalmFrondsBase(gl) {
    const pos = [], nrm = [], uv = [], idx = [];
    const topX = Math.sin(4 * 0.42) * 0.16;
    const crownY = 5.35;
    // Central date-palm heart cluster
    appendCylinderToArrays(pos, nrm, uv, idx, topX, crownY + 0.12, 0, 0.24, 0.34, 0.55, 8);
    // 8 arching frond blades radiating outward
    for (let f = 0; f < 8; f++) {
      const ang = (f / 8) * Math.PI * 2;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const midR = 1.05;
      const tipR = 2.05;
      appendBoxToArrays(pos, nrm, uv, idx, topX + ca * midR, crownY + 0.26, -sa * midR, 0.54, 0.08, 1.25, -0.22, ang + Math.PI * 0.5, 0);
      appendBoxToArrays(pos, nrm, uv, idx, topX + ca * tipR, crownY - 0.18, -sa * tipR, 0.36, 0.06, 1.05, 0.48, ang + Math.PI * 0.5, 0);
    }
    return makeVao(gl, pos, nrm, uv, idx, false);
  }

  // Base-Pivoted Streetlamp Pole + Cantilever Arm & Fixture Head (arm extends toward +X)
  function buildLampPoleBase(gl) {
    const pos = [], nrm = [], uv = [], idx = [];
    appendCylinderToArrays(pos, nrm, uv, idx, 0, 0.26, 0, 0.21, 0.25, 0.52, 8);
    appendCylinderToArrays(pos, nrm, uv, idx, 0, 3.50, 0, 0.085, 0.135, 6.7, 8);
    appendBoxToArrays(pos, nrm, uv, idx, 0.48, 6.72, 0, 1.25, 0.12, 0.12);
    return makeVao(gl, pos, nrm, uv, idx, false);
  }

  function buildLampHeadBase(gl) {
    const pos = [], nrm = [], uv = [], idx = [];
    appendBoxToArrays(pos, nrm, uv, idx, 0.92, 6.66, 0, 0.88, 0.20, 0.44);
    return makeVao(gl, pos, nrm, uv, idx, false);
  }

  // Sculpted Lip / Ducktail / GT Wing / Drag Wing Airfoil Spoilers
  function buildSpoilerMesh(gl, type = "ducktail") {
    const pos = [], nrm = [], uv = [], idx = [];
    if (type === "gt_wing") {
      appendBoxToArrays(pos, nrm, uv, idx, -0.56, 0.14, 0.04, 0.055, 0.30, 0.18, -0.18, 0, 0);
      appendBoxToArrays(pos, nrm, uv, idx,  0.56, 0.14, 0.04, 0.055, 0.30, 0.18, -0.18, 0, 0);
      appendBoxToArrays(pos, nrm, uv, idx,  0.00, 0.30, -0.02, 1.98, 0.06, 0.34, 0.10, 0, 0);
      appendBoxToArrays(pos, nrm, uv, idx, -0.99, 0.30, -0.02, 0.05, 0.22, 0.38, 0.10, 0, 0);
      appendBoxToArrays(pos, nrm, uv, idx,  0.99, 0.30, -0.02, 0.05, 0.22, 0.38, 0.10, 0, 0);
    } else if (type === "drag_wing") {
      // Twin swept struts + cross brace + deep rear-extended drag blade + gurney flap + tall side plates
      appendBoxToArrays(pos, nrm, uv, idx, -0.48, 0.15, -0.04, 0.055, 0.34, 0.22, -0.34, 0, 0);
      appendBoxToArrays(pos, nrm, uv, idx,  0.48, 0.15, -0.04, 0.055, 0.34, 0.22, -0.34, 0, 0);
      appendBoxToArrays(pos, nrm, uv, idx, -0.48, 0.12, -0.14, 0.036, 0.24, 0.045, 0.30, 0, 0);
      appendBoxToArrays(pos, nrm, uv, idx,  0.48, 0.12, -0.14, 0.036, 0.24, 0.045, 0.30, 0, 0);
      appendBoxToArrays(pos, nrm, uv, idx,  0.00, 0.29, -0.15, 1.94, 0.055, 0.44, 0.14, 0, 0);
      appendBoxToArrays(pos, nrm, uv, idx,  0.00, 0.34, -0.34, 1.92, 0.055, 0.045, -0.12, 0, 0);
      appendBoxToArrays(pos, nrm, uv, idx, -0.97, 0.27, -0.16, 0.048, 0.30, 0.50, 0.12, 0, 0);
      appendBoxToArrays(pos, nrm, uv, idx,  0.97, 0.27, -0.16, 0.048, 0.30, 0.50, 0.12, 0, 0);
    } else if (type === "lip_spoiler") {
      // Low-profile sculpted trunk lip
      appendBoxToArrays(pos, nrm, uv, idx, 0, 0.018, 0.0, 1.44, 0.045, 0.14, -0.18, 0, 0);
      appendBoxToArrays(pos, nrm, uv, idx, -0.74, 0.014, 0.02, 0.18, 0.040, 0.12, -0.15, 0.16, 0);
      appendBoxToArrays(pos, nrm, uv, idx,  0.74, 0.014, 0.02, 0.18, 0.040, 0.12, -0.15, -0.16, 0);
    } else {
      appendBoxToArrays(pos, nrm, uv, idx, 0, 0.03, 0, 1.48, 0.11, 0.24, -0.32, 0, 0);
      appendBoxToArrays(pos, nrm, uv, idx, -0.78, 0.02, 0.04, 0.26, 0.10, 0.22, -0.28, 0.22, 0);
      appendBoxToArrays(pos, nrm, uv, idx,  0.78, 0.02, 0.04, 0.26, 0.10, 0.22, -0.28, -0.22, 0);
    }
    return makeVao(gl, pos, nrm, uv, idx, false);
  }

  return {
    buildSculptedChassis,
    buildSculptedHood,
    buildSculptedTrunk,
    buildSculptedCabin,
    buildMoldedBumper,
    buildRimSpokeMesh,
    buildExhaustTipMesh,
    buildSteeringWheelMesh,
    buildTreeTrunkBase,
    buildTreeFoliageBase,
    buildPalmTrunkBase,
    buildPalmFrondsBase,
    buildLampPoleBase,
    buildLampHeadBase,
    buildSpoilerMesh
  };
})();
