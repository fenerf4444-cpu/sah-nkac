function buildRoadRibbonGeometry(points2D, roadWidth = 9.0, yOffset = 0.02) {
  const positions = [];
  const uvs = [];
  const indices = [];
  let accumulatedLength = 0;

  for (let i = 0; i < points2D.length; i++) {
    const curr = points2D[i];
    const prev = points2D[Math.max(0, i - 1)];
    const next = points2D[Math.min(points2D.length - 1, i + 1)];

    if (i > 0) accumulatedLength += Math.hypot(curr.x - prev.x, curr.z - prev.z);

    // Teğet ve dik (normal) vektör hesabı
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const nx = -tz / len;
    const nz = tx / len;

    const halfW = roadWidth * 0.5;
    positions.push(curr.x + nx * halfW, yOffset, curr.z + nz * halfW);
    positions.push(curr.x - nx * halfW, yOffset, curr.z - nz * halfW);

    uvs.push(0, accumulatedLength / roadWidth);
    uvs.push(1, accumulatedLength / roadWidth);

    if (i < points2D.length - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}