// Pure-WebGL2 glTF 2.0 (.glb) Car Loader with Exact Wheel/Caliper/Steering Pivots & Dynamic PBR Material Tags
window.GlbLoader = (function () {
  const BASE_URL = "https://appassets.androidplatform.net/assets/models/";
  const MODEL_IDS = ["sahin", "serce", "broadway", "egea"];
  const cache = {};
  const loading = {};

  function mat4Identity() {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }

  function mat4Mul(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      out[c * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
      out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
      out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }

  function mat4FromTRS(t, q, s) {
    const x = q[0], y = q[1], z = q[2], w = q[3];
    const x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2;
    const yy = y * y2, yz = y * z2, zz = z * z2;
    const wx = w * x2, wy = w * y2, wz = w * z2;
    const sx = s[0], sy = s[1], sz = s[2];
    const m = new Float32Array(16);
    m[0] = (1 - (yy + zz)) * sx; m[1] = (xy + wz) * sx;       m[2]  = (xz - wy) * sx;       m[3] = 0;
    m[4] = (xy - wz) * sy;       m[5] = (1 - (xx + zz)) * sy; m[6]  = (yz + wx) * sy;       m[7] = 0;
    m[8] = (xz + wy) * sz;       m[9] = (yz - wx) * sz;       m[10] = (1 - (xx + yy)) * sz; m[11] = 0;
    m[12] = t[0];                m[13] = t[1];                m[14] = t[2];                m[15] = 1;
    return m;
  }

  function getNodeLocalMatrix(node) {
    if (node.matrix && node.matrix.length === 16) return new Float32Array(node.matrix);
    const t = node.translation || [0, 0, 0];
    const q = node.rotation || [0, 0, 0, 1];
    const s = node.scale || [1, 1, 1];
    return mat4FromTRS(t, q, s);
  }

  function readAccessor(gltf, binBytes, binView, accessorIdx) {
    if (accessorIdx === undefined || accessorIdx === null) return null;
    const acc = gltf.accessors[accessorIdx];
    const bv = gltf.bufferViews[acc.bufferView || 0];
    const baseOff = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const count = acc.count;
    const compType = acc.componentType;
    const numComp = acc.type === "VEC3" ? 3 : (acc.type === "VEC2" ? 2 : (acc.type === "VEC4" ? 4 : 1));
    const compSize = (compType === 5126 || compType === 5125) ? 4 : ((compType === 5123 || compType === 5122) ? 2 : 1);
    const stride = bv.byteStride || (numComp * compSize);

    if (acc.type === "SCALAR" && (compType === 5125 || compType === 5123 || compType === 5121)) {
      const out = compType === 5125 ? new Uint32Array(count) : new Uint16Array(count);
      for (let i = 0; i < count; i++) {
        const off = baseOff + i * stride;
        if (compType === 5125) out[i] = binView.getUint32(off, true);
        else if (compType === 5123) out[i] = binView.getUint16(off, true);
        else out[i] = binBytes[off];
      }
      return { data: out, compType, count };
    }

    const out = new Float32Array(count * numComp);
    const normDiv = compType === 5121 ? 255 : (compType === 5123 ? 65535 : (compType === 5120 ? 127 : (compType === 5122 ? 32767 : 1)));
    for (let i = 0; i < count; i++) {
      const row = baseOff + i * stride;
      for (let c = 0; c < numComp; c++) {
        const off = row + c * compSize;
        let v = 0;
        if (compType === 5126) v = binView.getFloat32(off, true);
        else if (compType === 5123) v = binView.getUint16(off, true) / (acc.normalized ? normDiv : 1);
        else if (compType === 5121) v = binBytes[off] / (acc.normalized ? normDiv : 1);
        else if (compType === 5122) v = binView.getInt16(off, true) / (acc.normalized ? normDiv : 1);
        else if (compType === 5120) v = binView.getInt8(off) / (acc.normalized ? normDiv : 1);
        out[i * numComp + c] = v;
      }
    }
    return { data: out, compType: 5126, count };
  }

  function decodeTextures(gl, gltf, binBytes) {
    const images = gltf.images || [];
    const glImages = new Array(images.length).fill(null);
    images.forEach((imgDef, idx) => {
      if (imgDef.bufferView === undefined) return;
      const bv = gltf.bufferViews[imgDef.bufferView];
      const slice = binBytes.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
      const blob = new Blob([slice], { type: imgDef.mimeType || "image/png" });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        try {
          const tex = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
          glImages[idx] = tex;
        } catch (_) {}
        URL.revokeObjectURL(url);
      };
      img.onerror = () => URL.revokeObjectURL(url);
      img.src = url;
    });
    return glImages;
  }

  function computeSmoothNormals(pos, indices) {
    const nrm = new Float32Array(pos.length);
    const triCount = indices ? indices.length : (pos.length / 3);
    for (let i = 0; i < triCount; i += 3) {
      const a = indices ? indices[i] : i;
      const b = indices ? indices[i + 1] : (i + 1);
      const c = indices ? indices[i + 2] : (i + 2);
      const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2];
      const bx = pos[b * 3] - ax, by = pos[b * 3 + 1] - ay, bz = pos[b * 3 + 2] - az;
      const cx = pos[c * 3] - ax, cy = pos[c * 3 + 1] - ay, cz = pos[c * 3 + 2] - az;
      const nx = by * cz - bz * cy;
      const ny = bz * cx - bx * cz;
      const nz = bx * cy - by * cx;
      nrm[a * 3] += nx; nrm[a * 3 + 1] += ny; nrm[a * 3 + 2] += nz;
      nrm[b * 3] += nx; nrm[b * 3 + 1] += ny; nrm[b * 3 + 2] += nz;
      nrm[c * 3] += nx; nrm[c * 3 + 1] += ny; nrm[c * 3 + 2] += nz;
    }
    for (let i = 0; i < nrm.length; i += 3) {
      const len = Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]) || 1;
      nrm[i] /= len; nrm[i + 1] /= len; nrm[i + 2] /= len;
    }
    return nrm;
  }

  function parseGLB(gl, buffer, carId) {
    if (buffer.byteLength < 20) return null;
    const view = new DataView(buffer);
    if (view.getUint32(0, true) !== 0x46546C67 || view.getUint32(4, true) !== 2) return null;

    let offset = 12;
    let gltf = null;
    let binBytes = new Uint8Array(0);
    let binView = new DataView(binBytes.buffer);

    while (offset + 8 <= buffer.byteLength) {
      const chunkLen = view.getUint32(offset, true);
      const chunkType = view.getUint32(offset + 4, true);
      const start = offset + 8;
      if (chunkType === 0x4E4F534A) {
        const jsonTxt = new TextDecoder("utf-8").decode(new Uint8Array(buffer, start, chunkLen));
        gltf = JSON.parse(jsonTxt);
      } else if (chunkType === 0x004E4942) {
        binBytes = new Uint8Array(buffer, start, chunkLen);
        binView = new DataView(buffer, start, chunkLen);
      }
      offset = start + ((chunkLen + 3) & ~3);
    }
    if (!gltf || !gltf.meshes || gltf.meshes.length === 0) return null;

    const imageTextures = decodeTextures(gl, gltf, binBytes);
    const rawParts = [];
    const wheelPivots = {};
    const sceneIdx = gltf.scene !== undefined ? gltf.scene : 0;
    const rootNodes = (gltf.scenes && gltf.scenes[sceneIdx] && gltf.scenes[sceneIdx].nodes) || [0];

    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

    function visitNode(nodeIdx, parentMat, wheelTag, caliperTag) {
      const node = gltf.nodes && gltf.nodes[nodeIdx];
      if (!node) return;
      const worldMat = mat4Mul(parentMat, getNodeLocalMatrix(node));
      const rawName = (node.name || "").toLowerCase();

      let curWheelTag = wheelTag;
      const wm = rawName.match(/^wheel_(fl|fr|rl|rr)$/);
      if (wm) {
        curWheelTag = wm[1];
        wheelPivots[curWheelTag] = [worldMat[12], worldMat[13], worldMat[14]];
      }
      let curCaliperTag = caliperTag;
      const cm = rawName.match(/^caliper_(fl|fr|rl|rr)$/);
      if (cm) {
        curCaliperTag = cm[1];
      }

      if (node.mesh !== undefined && gltf.meshes[node.mesh]) {
        const mesh = gltf.meshes[node.mesh];
        mesh.primitives.forEach(prim => {
          if (prim.mode !== undefined && prim.mode !== 4) return;
          const posAcc = readAccessor(gltf, binBytes, binView, prim.attributes && prim.attributes.POSITION);
          if (!posAcc) return;
          const nrmAcc = readAccessor(gltf, binBytes, binView, prim.attributes && prim.attributes.NORMAL);
          const uvAcc = readAccessor(gltf, binBytes, binView, prim.attributes && prim.attributes.TEXCOORD_0);
          const idxAcc = readAccessor(gltf, binBytes, binView, prim.indices);

          const count = posAcc.count;
          const pos = new Float32Array(count * 3);
          const srcPos = posAcc.data;
          let pMinX = Infinity, pMinY = Infinity, pMinZ = Infinity;
          let pMaxX = -Infinity, pMaxY = -Infinity, pMaxZ = -Infinity;
          for (let i = 0; i < count; i++) {
            const x = srcPos[i * 3], y = srcPos[i * 3 + 1], z = srcPos[i * 3 + 2];
            const wx = worldMat[0] * x + worldMat[4] * y + worldMat[8] * z + worldMat[12];
            const wy = worldMat[1] * x + worldMat[5] * y + worldMat[9] * z + worldMat[13];
            const wz = worldMat[2] * x + worldMat[6] * y + worldMat[10] * z + worldMat[14];
            pos[i * 3] = wx; pos[i * 3 + 1] = wy; pos[i * 3 + 2] = wz;
            if (wx < minX) minX = wx; if (wx > maxX) maxX = wx;
            if (wy < minY) minY = wy; if (wy > maxY) maxY = wy;
            if (wz < minZ) minZ = wz; if (wz > maxZ) maxZ = wz;
            if (wx < pMinX) pMinX = wx; if (wx > pMaxX) pMaxX = wx;
            if (wy < pMinY) pMinY = wy; if (wy > pMaxY) pMaxY = wy;
            if (wz < pMinZ) pMinZ = wz; if (wz > pMaxZ) pMaxZ = wz;
          }

          let indices;
          let useUint32 = false;
          if (idxAcc) {
            indices = idxAcc.data;
            useUint32 = idxAcc.compType === 5125 || count > 65535;
          } else {
            useUint32 = count > 65535;
            indices = useUint32 ? new Uint32Array(count) : new Uint16Array(count);
            for (let i = 0; i < count; i++) indices[i] = i;
          }

          const nrm = new Float32Array(count * 3);
          if (nrmAcc) {
            const srcNrm = nrmAcc.data;
            for (let i = 0; i < count; i++) {
              const nx = srcNrm[i * 3], ny = srcNrm[i * 3 + 1], nz = srcNrm[i * 3 + 2];
              const wnx = worldMat[0] * nx + worldMat[4] * ny + worldMat[8] * nz;
              const wny = worldMat[1] * nx + worldMat[5] * ny + worldMat[9] * nz;
              const wnz = worldMat[2] * nx + worldMat[6] * ny + worldMat[10] * nz;
              const len = Math.hypot(wnx, wny, wnz) || 1;
              nrm[i * 3] = wnx / len; nrm[i * 3 + 1] = wny / len; nrm[i * 3 + 2] = wnz / len;
            }
          } else {
            nrm.set(computeSmoothNormals(pos, indices));
          }

          const uv = uvAcc ? uvAcc.data : new Float32Array(count * 2);
          const mat = (prim.material !== undefined && gltf.materials && gltf.materials[prim.material]) || {};
          const matName = (mat.name || "").toLowerCase();
          const pbr = mat.pbrMetallicRoughness || {};
          const bcf = pbr.baseColorFactor || [1, 1, 1, 1];
          const texInfo = pbr.baseColorTexture;
          const texSourceIdx = (texInfo && gltf.textures && gltf.textures[texInfo.index]) ? gltf.textures[texInfo.index].source : -1;

          rawParts.push({
            pos, nrm, uv, indices, useUint32,
            hasTexCoords: !!uvAcc,
            nodeName: rawName,
            matName,
            wheelTag: curWheelTag,
            caliperTag: curCaliperTag,
            boundsCenter: [(pMinX + pMaxX) * 0.5, (pMinY + pMaxY) * 0.5, (pMinZ + pMaxZ) * 0.5],
            baseColor: [bcf[0], bcf[1], bcf[2]],
            alpha: bcf[3] !== undefined ? bcf[3] : 1.0,
            alphaBlend: mat.alphaMode === "BLEND",
            doubleSided: !!mat.doubleSided,
            metal: pbr.metallicFactor !== undefined ? pbr.metallicFactor : 0.35,
            rough: pbr.roughnessFactor !== undefined ? pbr.roughnessFactor : 0.32,
            emissive: mat.emissiveFactor || [0, 0, 0],
            texSourceIdx
          });
        });
      }

      if (node.children) {
        node.children.forEach(cIdx => visitNode(cIdx, worldMat, curWheelTag, curCaliperTag));
      }
    }

    const idMat = mat4Identity();
    rootNodes.forEach(rIdx => visitNode(rIdx, idMat, null, null));
    if (rawParts.length === 0 || !isFinite(minX)) return null;

    const spanX = Math.max(1e-4, maxX - minX);
    const spanY = Math.max(1e-4, maxY - minY);
    const spanZ = Math.max(1e-4, maxZ - minZ);
    const rotate90Y = spanX > spanZ * 1.15;
    const rawLen = rotate90Y ? spanX : spanZ;
    // Preserve true meter dimensions for our 3.8..4.7m Turkish cars; scale only non-metric exports
    const scale = (rawLen >= 3.5 && rawLen <= 4.9) ? 1.0 : ((carId === "serce" ? 4.00 : (carId === "egea" ? 4.53 : (carId === "broadway" ? 4.07 : 4.20))) / rawLen);
    const midX = (minX + maxX) * 0.5;
    const midZ = (minZ + maxZ) * 0.5;

    const normPt = (pt) => {
      let lx = (pt[0] - midX) * scale;
      const ly = (pt[1] - minY) * scale;
      let lz = (pt[2] - midZ) * scale;
      if (rotate90Y) {
        const tmp = lx; lx = lz; lz = -tmp;
      }
      return [lx, ly, lz];
    };

    let totalTris = 0;
    let bMinX = Infinity, bMaxX = -Infinity, bMinY = Infinity, bMaxY = -Infinity, bMinZ = Infinity, bMaxZ = -Infinity;
    const parts = rawParts.map(part => {
      const p = part.pos;
      const n = part.nrm;
      totalTris += Math.floor((part.indices ? part.indices.length : 0) / 3);
      let lMinX = Infinity, lMaxX = -Infinity, lMinY = Infinity, lMaxY = -Infinity, lMinZ = Infinity, lMaxZ = -Infinity;
      for (let i = 0; i < p.length; i += 3) {
        let lx = (p[i] - midX) * scale;
        const ly = (p[i + 1] - minY) * scale;
        let lz = (p[i + 2] - midZ) * scale;
        if (rotate90Y) {
          const tmp = lx; lx = lz; lz = -tmp;
          const ntmp = n[i]; n[i] = n[i + 2]; n[i + 2] = -ntmp;
        }
        p[i] = lx; p[i + 1] = ly; p[i + 2] = lz;
        if (lx < bMinX) bMinX = lx; if (lx > bMaxX) bMaxX = lx;
        if (ly < bMinY) bMinY = ly; if (ly > bMaxY) bMaxY = ly;
        if (lz < bMinZ) bMinZ = lz; if (lz > bMaxZ) bMaxZ = lz;
        if (lx < lMinX) lMinX = lx; if (lx > lMaxX) lMaxX = lx;
        if (ly < lMinY) lMinY = ly; if (ly > lMaxY) lMaxY = ly;
        if (lz < lMinZ) lMinZ = lz; if (lz > lMaxZ) lMaxZ = lz;
      }

      const isWheel = !!part.wheelTag;
      const isCaliper = !!part.caliperTag;
      const isSteering = part.nodeName === "steering_wheel";
      const tag = part.wheelTag || part.caliperTag;
      let pivot = null;
      if ((isWheel || isCaliper) && tag && wheelPivots[tag]) {
        pivot = normPt(wheelPivots[tag]);
      } else if (isSteering) {
        pivot = normPt(part.boundsCenter);
      }

      if (pivot) {
        lMinX -= pivot[0]; lMaxX -= pivot[0];
        lMinY -= pivot[1]; lMaxY -= pivot[1];
        lMinZ -= pivot[2]; lMaxZ -= pivot[2];
        for (let i = 0; i < p.length; i += 3) {
          p[i] -= pivot[0];
          p[i + 1] -= pivot[1];
          p[i + 2] -= pivot[2];
        }
      }

      if (!part.hasTexCoords) {
        const uv = part.uv;
        const mn = part.matName || "";
        const vCount = p.length / 3;
        if (isWheel && (mn.includes("tire") || mn.includes("brake") || mn.includes("disc") || mn.includes("rim"))) {
          const rMax = Math.max(0.18, Math.max(Math.abs(lMinY), Math.abs(lMaxY), Math.abs(lMinZ), Math.abs(lMaxZ)));
          for (let i = 0; i < vCount; i++) {
            const py = p[i * 3 + 1], pz = p[i * 3 + 2];
            uv[i * 2] = 0.5 + (pz / rMax) * 0.48;
            uv[i * 2 + 1] = 0.5 - (py / rMax) * 0.48;
          }
        } else if (mn.includes("licence") || mn.includes("plate")) {
          const sx = Math.max(0.05, lMaxX - lMinX);
          const sy = Math.max(0.02, lMaxY - lMinY);
          for (let i = 0; i < vCount; i++) {
            uv[i * 2] = (p[i * 3] - lMinX) / sx;
            uv[i * 2 + 1] = 1.0 - (p[i * 3 + 1] - lMinY) / sy;
          }
        } else if (mn.includes("grille")) {
          for (let i = 0; i < vCount; i++) {
            uv[i * 2] = p[i * 3] * 3.8 + 0.5;
            uv[i * 2 + 1] = p[i * 3 + 1] * 3.8 + 0.5;
          }
        } else {
          for (let i = 0; i < vCount; i++) {
            const px = p[i * 3], py = p[i * 3 + 1], pz = p[i * 3 + 2];
            const ax = Math.abs(n[i * 3]), ay = Math.abs(n[i * 3 + 1]), az = Math.abs(n[i * 3 + 2]);
            if (ax >= ay && ax >= az) {
              uv[i * 2] = pz * 1.4;
              uv[i * 2 + 1] = py * 1.4;
            } else if (ay >= ax && ay >= az) {
              uv[i * 2] = px * 1.4;
              uv[i * 2 + 1] = pz * 1.4;
            } else {
              uv[i * 2] = px * 1.4;
              uv[i * 2 + 1] = py * 1.4;
            }
          }
        }
      }

      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);

      const pb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, pb);
      gl.bufferData(gl.ARRAY_BUFFER, p, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

      const nb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, nb);
      gl.bufferData(gl.ARRAY_BUFFER, n, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

      const ub = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, ub);
      gl.bufferData(gl.ARRAY_BUFFER, part.uv, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

      const ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, part.indices, gl.STATIC_DRAW);
      gl.bindVertexArray(null);

      const mnLower = part.matName || "";
      const isLowDetail = !!(
        isCaliper ||
        isSteering ||
        mnLower.includes("brake") ||
        mnLower.includes("disc") ||
        mnLower.includes("interior") ||
        mnLower.includes("seat") ||
        mnLower.includes("dash") ||
        mnLower.includes("carpet") ||
        mnLower === "indicator_lens" ||
        mnLower === "licence_plate"
      );
      const isShadowPart = !isLowDetail && mnLower !== "glass" && !part.alphaBlend && part.alpha >= 0.98;

      return {
        vao,
        count: part.indices.length,
        indexType: part.useUint32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT,
        nodeName: part.nodeName,
        matName: part.matName,
        baseColor: part.baseColor,
        alpha: part.alpha,
        alphaBlend: part.alphaBlend,
        doubleSided: part.doubleSided,
        metal: part.metal,
        rough: part.rough,
        emissive: part.emissive,
        getTex: () => (part.texSourceIdx >= 0 ? imageTextures[part.texSourceIdx] : null),
        isWheel,
        wheelIdx: tag === "fl" ? 0 : (tag === "fr" ? 1 : (tag === "rl" ? 2 : (tag === "rr" ? 3 : -1))),
        isFrontWheel: (tag === "fl" || tag === "fr"),
        isCaliper,
        isSteering,
        isLowDetail,
        isShadowPart,
        isLeftSide: tag === "fl" || tag === "rl" || part.nodeName.endsWith("_l"),
        isRightSide: tag === "fr" || tag === "rr" || part.nodeName.endsWith("_r"),
        offset: pivot || [0, 0, 0]
      };
    });

    const shadowParts = parts.filter(pt => pt.isShadowPart);
    return {
      carId,
      parts,
      shadowParts: shadowParts.length > 0 ? shadowParts : parts,
      polyCount: totalTris,
      length: (rotate90Y ? spanX : spanZ) * scale,
      width: (rotate90Y ? spanZ : spanX) * scale,
      height: spanY * scale,
      bounds: { minX: bMinX, maxX: bMaxX, minY: bMinY, maxY: bMaxY, minZ: bMinZ, maxZ: bMaxZ }
    };
  }

  function preloadCarModel(gl, carId) {
    if (!gl || cache[carId] !== undefined || loading[carId]) return;
    loading[carId] = true;
    fetch(BASE_URL + carId + ".glb")
      .then(res => (res.ok ? res.arrayBuffer() : null))
      .then(buf => {
        cache[carId] = buf ? parseGLB(gl, buf, carId) : null;
      })
      .catch(() => {
        cache[carId] = null;
      })
      .finally(() => {
        loading[carId] = false;
      });
  }

  function preloadAllCarModels(gl) {
    MODEL_IDS.forEach(id => preloadCarModel(gl, id));
  }

  const MODEL_ALIAS = { dogan: "sahin", murat131: "serce" };

  function getCarModel(carId) {
    const resolved = MODEL_ALIAS[carId] || carId;
    return cache[resolved] || null;
  }

  return { preloadAllCarModels, preloadCarModel, getCarModel };
})();
