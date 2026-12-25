// Lightweight 3D Math & GIS Projection Utilities
window.Math3D = (() => {
  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function easeOutBack(x) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }
  function angleDiff(a, b) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }
  function hexToRgb(hex) {
    const clean = (hex || "#ffffff").replace("#", "");
    const n = parseInt(clean, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  // Project WGS84 [lon, lat] to local game meters [x, z]
  // Scale factor 0.36 makes real Ankara/Istanbul districts fast-paced & readable on mobile
  function projectGeo(lon, lat, originLon, originLat) {
    const cosLat = Math.cos(originLat * Math.PI / 180);
    const scale = 0.52;
    const x = (lon - originLon) * 111320 * cosLat * scale;
    const z = -(lat - originLat) * 111320 * scale;
    return [x, z];
  }

  function distToSegSq(px, pz, ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const lenSq = dx * dx + dz * dz;
    if (lenSq < 1e-6) return (px - ax) * (px - ax) + (pz - az) * (pz - az);
    let t = ((px - ax) * dx + (pz - az) * dz) / lenSq;
    t = clamp(t, 0, 1);
    const cx = ax + t * dx;
    const cz = az + t * dz;
    return (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
  }

  // Column-major 4x4 matrix helpers
  function mat4Identity(out = new Float32Array(16)) {
    out.fill(0);
    out[0] = out[5] = out[10] = out[15] = 1;
    return out;
  }
  function mat4Multiply(a, b, out = new Float32Array(16)) {
    for (let i = 0; i < 4; i++) {
      const b0 = b[i * 4], b1 = b[i * 4 + 1], b2 = b[i * 4 + 2], b3 = b[i * 4 + 3];
      out[i * 4]     = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
      out[i * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
      out[i * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[i * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }
  function mat4Perspective(fovyRad, aspect, near, far, out = new Float32Array(16)) {
    const f = 1.0 / Math.tan(fovyRad / 2);
    out.fill(0);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) / (near - far);
    out[11] = -1;
    out[14] = (2 * far * near) / (near - far);
    return out;
  }
  function mat4LookAt(eye, target, up, out = new Float32Array(16)) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;

    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xy /= len; xz /= len;

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    out[0] = xx; out[4] = xy; out[8]  = xz; out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    out[1] = yx; out[5] = yy; out[9]  = yz; out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    out[2] = zx; out[6] = zy; out[10] = zz; out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    out[3] = 0;  out[7] = 0;  out[11] = 0;  out[15] = 1;
    return out;
  }
  function mat4Transform(tx, ty, tz, rx, ry, rz, sx, sy, sz, out = new Float32Array(16)) {
    const cx = Math.cos(rx), sxr = Math.sin(rx);
    const cy = Math.cos(ry), syr = Math.sin(ry);
    const cz = Math.cos(rz), szr = Math.sin(rz);
    // Y * X * Z rotation order
    out[0] = (cy * cz + syr * sxr * szr) * sx;
    out[1] = (cx * szr) * sx;
    out[2] = (-syr * cz + cy * sxr * szr) * sx;
    out[3] = 0;

    out[4] = (-cy * szr + syr * sxr * cz) * sy;
    out[5] = (cx * cz) * sy;
    out[6] = (syr * szr + cy * sxr * cz) * sy;
    out[7] = 0;

    out[8] = (syr * cx) * sz;
    out[9] = (-sxr) * sz;
    out[10] = (cy * cx) * sz;
    out[11] = 0;

    out[12] = tx;
    out[13] = ty;
    out[14] = tz;
    out[15] = 1;
    return out;
  }

  function mat4Ortho(left, right, bottom, top, near, far, out = new Float32Array(16)) {
    out.fill(0);
    out[0] = 2 / (right - left);
    out[5] = 2 / (top - bottom);
    out[10] = -2 / (far - near);
    out[12] = -(right + left) / (right - left);
    out[13] = -(top + bottom) / (top - bottom);
    out[14] = -(far + near) / (far - near);
    out[15] = 1;
    return out;
  }

  return {
    clamp, lerp, easeOutBack, angleDiff, hexToRgb,
    projectGeo, distToSegSq,
    mat4Identity, mat4Multiply, mat4Perspective, mat4Ortho, mat4LookAt, mat4Transform
  };
})();
