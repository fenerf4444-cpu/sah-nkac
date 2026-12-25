// Procedural Urban Architecture, Static Geometry Batching & District Zoning Engine
// Adapted from open-source procedural city patterns (jstrait/city-tour zoning & setbacks,
// photonlines/Procedural-City-Generator geometry merging, jeiel85/neon-sprawl neon skylines)
window.CityBuilder = (() => {
  // Deterministic 2D hash & value noise (for skyline heightfields and district variation)
  function hash2(x, z) {
    const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function valueNoise2D(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = x - ix, fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz);
    const b = hash2(ix + 1, iz);
    const c = hash2(ix, iz + 1);
    const d = hash2(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }

  function fbmNoise(x, z) {
    return valueNoise2D(x, z) * 0.65 + valueNoise2D(x * 2.1, z * 2.1) * 0.35;
  }

  // Merged Static Mesh Batcher (reduces hundreds of static city draw calls into 1 VAO per material)
  class MeshBatcher {
    constructor() {
      this.pos = [];
      this.nrm = [];
      this.uv = [];
      this.idx = [];
      this.vertCount = 0;
    }

    // Add a transformed box/tapered-prism directly in world coordinates
    addBox(cx, cy, cz, w, h, d, rotY = 0, topScaleX = 1.0, topScaleZ = 1.0, uvX = 1.0, uvY = 1.0) {
      const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
      const thw = hw * topScaleX, thd = hd * topScaleZ;
      const ca = Math.cos(rotY), sa = Math.sin(rotY);

      const xf = (x, y, z) => [
        cx + x * ca + z * sa,
        cy + y,
        cz - x * sa + z * ca
      ];
      const xfN = (nx, ny, nz) => {
        const rx = nx * ca + nz * sa;
        const rz = -nx * sa + nz * ca;
        const len = Math.hypot(rx, ny, rz) || 1;
        return [rx / len, ny / len, rz / len];
      };

      const faces = [
        [[-thw, hh, thd], [thw, hh, thd], [thw, hh, -thd], [-thw, hh, -thd], [0, 1, 0]],
        [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd], [0, -1, 0]],
        [[-hw, -hh, hd], [hw, -hh, hd], [thw, hh, thd], [-thw, hh, thd], [0, 0.2, 0.98]],
        [[hw, -hh, -hd], [-hw, -hh, -hd], [-thw, hh, -thd], [thw, hh, -thd], [0, 0.2, -0.98]],
        [[hw, -hh, hd], [hw, -hh, -hd], [thw, hh, -thd], [thw, hh, thd], [0.98, 0.2, 0]],
        [[-hw, -hh, -hd], [-hw, -hh, hd], [-thw, hh, thd], [-thw, hh, -thd], [-0.98, 0.2, 0]]
      ];

      for (let fi = 0; fi < faces.length; fi++) {
        const f = faces[fi];
        const base = this.vertCount;
        const wn = xfN(f[4][0], f[4][1], f[4][2]);
        for (let k = 0; k < 4; k++) {
          const wp = xf(f[k][0], f[k][1], f[k][2]);
          this.pos.push(wp[0], wp[1], wp[2]);
          this.nrm.push(wn[0], wn[1], wn[2]);
          this.uv.push((k === 1 || k === 2 ? 1 : 0) * uvX, (k === 0 || k === 1 ? 1 : 0) * uvY);
        }
        this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        this.vertCount += 4;
      }
    }

    // Add a transformed vertical cylinder/frustum/cone directly in world coordinates
    addCylinder(cx, cy, cz, radTop, radBot, height, segs = 10, rotY = 0) {
      const hh = height * 0.5;
      const base = this.vertCount;
      for (let i = 0; i <= segs; i++) {
        const a = rotY + (i / segs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        this.pos.push(cx + ca * radTop, cy + hh, cz - sa * radTop);
        this.nrm.push(ca, 0.2, -sa);
        this.uv.push(i / segs, 0);

        this.pos.push(cx + ca * radBot, cy - hh, cz - sa * radBot);
        this.nrm.push(ca, 0.2, -sa);
        this.uv.push(i / segs, 1);
      }
      for (let i = 0; i < segs; i++) {
        const b = base + i * 2;
        this.idx.push(b, b + 1, b + 3, b, b + 3, b + 2);
      }
      this.vertCount += (segs + 1) * 2;

      if (radTop > 0.06) {
        const cIdx = this.vertCount;
        this.pos.push(cx, cy + hh, cz);
        this.nrm.push(0, 1, 0);
        this.uv.push(0.5, 0.5);
        this.vertCount++;
        const ring = this.vertCount;
        for (let i = 0; i <= segs; i++) {
          const a = rotY + (i / segs) * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          this.pos.push(cx + ca * radTop, cy + hh, cz - sa * radTop);
          this.nrm.push(0, 1, 0);
          this.uv.push(0.5 + ca * 0.45, 0.5 - sa * 0.45);
          this.vertCount++;
        }
        for (let i = 0; i < segs; i++) {
          this.idx.push(cIdx, ring + i, ring + i + 1);
        }
      }
    }

    // Horizontal cylinder along X-axis (for iconic Turkish rooftop solar hot-water drums)
    addCylinderX(cx, cy, cz, rad, len, segs = 10) {
      const hl = len * 0.5;
      const base = this.vertCount;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        this.pos.push(cx - hl, cy + ca * rad, cz + sa * rad);
        this.nrm.push(0, ca, sa);
        this.uv.push(0, i / segs);
        this.pos.push(cx + hl, cy + ca * rad, cz + sa * rad);
        this.nrm.push(0, ca, sa);
        this.uv.push(1, i / segs);
      }
      for (let i = 0; i < segs; i++) {
        const b = base + i * 2;
        this.idx.push(b, b + 2, b + 3, b, b + 3, b + 1);
      }
      this.vertCount += (segs + 1) * 2;
      [-1, 1].forEach(side => {
        const cIdx = this.vertCount;
        this.pos.push(cx + side * hl, cy, cz);
        this.nrm.push(side, 0, 0);
        this.uv.push(0.5, 0.5);
        this.vertCount++;
        const ring = this.vertCount;
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          this.pos.push(cx + side * hl, cy + ca * rad, cz + sa * rad);
          this.nrm.push(side, 0, 0);
          this.uv.push(0.5 + ca * 0.45, 0.5 + sa * 0.45);
          this.vertCount++;
        }
        for (let i = 0; i < segs; i++) {
          if (side > 0) this.idx.push(cIdx, ring + i, ring + i + 1);
          else this.idx.push(cIdx, ring + i + 1, ring + i);
        }
      });
    }

    toVAO(gl) {
      if (this.idx.length === 0) return null;
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);

      const pb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, pb);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.pos), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

      const nb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, nb);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.nrm), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

      const ub = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, ub);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.uv), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

      const ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(this.idx), gl.STATIC_DRAW);

      gl.bindVertexArray(null);
      return { vao, count: this.idx.length, indexType: gl.UNSIGNED_INT };
    }
  }

  // District zoning lookup (inspired by city-tour organic neighborhood zoning)
  function getDistrictZone(city, cx, cz) {
    const distCenter = Math.hypot(cx, cz);
    if (city === "istanbul") {
      if (cx > 15 && cz < -40) return "plaza";        // Taksim / Barbaros commercial towers
      if (cx < -15 && cz > -60) return "historic";    // Galata / Karaköy stone masonry
      if (distCenter < 115) return "plaza";
      return "apartment";                             // Kadıköy / Moda / Bağdat
    } else if (city === "izmir") {
      if (cx < -65 || cz > 95) return "historic";     // Kordon / Alsancak / Kemeraltı coastal & Ottoman stone
      if (distCenter < 110 || (cx > -60 && cx < 30 && Math.abs(cz) < 120)) return "plaza"; // Cumhuriyet / Konak core
      return "apartment";                             // Kültürpark / Basmane avenues
    } else {
      if (distCenter < 110) return "plaza";           // Kızılay / Sıhhiye business core
      if (cz < -130 && cx > 30) return "historic";    // Ulus / Kale historic zone
      return "apartment";                             // Tunalı / Bahçelievler / Esat
    }
  }

  // Enrich buildings with realistic Turkish zoning, cumba bays, balconies, terracotta roofs, and shop awnings
  function enrichWorld(world) {
    const city = world.city || "ankara";
    const plazaColors = city === "istanbul"
      ? ["#526888", "#4B6280", "#5C7292", "#475A76"]
      : (city === "izmir"
        ? ["#5E7D9A", "#507290", "#6A88A4", "#496886"]
        : ["#4D6282", "#455876", "#586E8E", "#4A5C78"]);
    const aptColors = city === "izmir"
      ? ["#E6DEC8", "#EBD8BE", "#DFC2A0", "#D6DCE2", "#E2B596"]
      : (city === "istanbul"
        ? ["#DDD2C0", "#D0C6B8", "#D9BBA2", "#C4CED8", "#CBB6AE"]
        : ["#DFD5C2", "#D2C9B8", "#D6B79E", "#C4CCD8", "#CEB9AC"]);
    const histColors = ["#D4BA9A", "#C7A685", "#DFC6A6", "#BFA082"];
    const awningPalette = [
      [0.86, 0.24, 0.20], // Turkish Cafe Red
      [0.08, 0.56, 0.78], // Aegean / Bosphorus Teal
      [0.88, 0.58, 0.14], // Amber
      [0.14, 0.58, 0.36], // Eczane/Park Emerald
      [0.72, 0.26, 0.52]  // Beyoğlu Magenta
    ];
    const crownPalette = [
      [0.00, 0.85, 1.00],
      [1.00, 0.62, 0.14],
      [0.95, 0.22, 0.56],
      [0.32, 0.92, 0.65]
    ];

    world.buildings.forEach((b, idx) => {
      const zone = getDistrictZone(city, b.cx, b.cz);
      const n = fbmNoise(b.cx * 0.018 + 3.1, b.cz * 0.018 - 1.7);
      const r1 = hash2(b.cx * 0.13, b.cz * 0.17);
      const r2 = hash2(b.cz * 0.21, b.cx * 0.19);

      b.zoning = zone;
      if (zone === "plaza") {
        b.h = Math.max(b.h, 17 + n * 22);
        b.color = plazaColors[idx % plazaColors.length];
        b.facadeIdx = 1; // Glass curtain-wall office tower
        b.roofStyle = r1 > 0.32 ? 1 : 0; // Stepped setback crown
        b.hasCrownGlow = r2 > 0.42;
        b.hasCumba = false;
        b.hasBalcony = false;
      } else if (zone === "historic") {
        b.h = Math.min(20, Math.max(10.5, b.h * 0.88 + n * 4.5));
        b.color = histColors[idx % histColors.length];
        b.facadeIdx = 2; // Historic stone arches
        b.roofStyle = r1 > 0.15 ? 2 : 0; // Traditional pitched kiremit terracotta roof
        b.hasCrownGlow = false;
        b.hasCumba = r2 > 0.32;
        b.hasBalcony = r1 > 0.48;
      } else {
        b.h = Math.max(11.5, b.h * 0.92 + n * 9.5);
        b.color = aptColors[idx % aptColors.length];
        b.facadeIdx = b.shop ? 3 : 0;
        b.roofStyle = r1 > 0.42 ? 2 : (r2 > 0.72 ? 1 : 0); // Authentic red-tiled Turkish apartment roofs!
        b.hasCrownGlow = r2 > 0.86;
        b.hasCumba = r1 > 0.65;
        b.hasBalcony = true;
      }

      b.tierScale = 0.66 + r1 * 0.14;
      b.tierH = zone === "plaza" ? (4.5 + r2 * 7.5) : (2.6 + r2 * 2.8);
      b.awningCol = awningPalette[idx % awningPalette.length];
      b.crownCol = crownPalette[idx % crownPalette.length];
    });

    return world;
  }

  // Create 4 distinct 512x512 Turkish urban facade textures (daylight & night realistic!)
  function createFacadeTextures(uploadTexture) {
    const out = [];

    // 0: Classic Turkish Apartment (warm stucco, panjur shutter boxes, balcony railings, AC units & curtains)
    {
      const c = document.createElement("canvas");
      c.width = 512; c.height = 512;
      const x = c.getContext("2d");
      x.fillStyle = "#E4DDD0";
      x.fillRect(0, 0, 512, 512);
      // Subtle plaster micro-grain + horizontal floor plaster cornice lines
      for (let g = 0; g < 2200; g++) {
        const gx = (g * 73) % 512;
        const gy = (g * 139) % 512;
        x.fillStyle = (g % 2 === 0) ? "rgba(255,252,245,0.14)" : "rgba(92,82,68,0.10)";
        x.fillRect(gx, gy, 2, 2);
      }
      x.fillStyle = "rgba(80, 68, 56, 0.11)";
      for (let sy = 0; sy < 512; sy += 20) x.fillRect(0, sy, 512, 2);
      // Vertical rain gutter downspout (yağmur iniş borusu)
      x.fillStyle = "#7D8590";
      x.fillRect(6, 0, 6, 512);
      x.fillStyle = "#565D68";
      for (let gy = 28; gy < 512; gy += 64) x.fillRect(4, gy, 10, 4);

      for (let row = 0; row < 6; row++) {
        const y = row * 82 + 12;
        // Concrete balcony slab + wrought-iron railing bars + occasional balcony flowerpots
        x.fillStyle = "#B5AEA2";
        x.fillRect(0, y + 60, 512, 16);
        x.fillStyle = "#625D54";
        x.fillRect(0, y + 57, 512, 4);
        for (let bx = 14; bx < 512; bx += 20) {
          x.fillStyle = "#3E434D";
          x.fillRect(bx, y + 57, 3, 15);
        }
        for (let col = 0; col < 5; col++) {
          const wx = col * 96 + 24;
          // Recessed stone sill & exterior panjur shutter box with slats
          x.fillStyle = "#797064";
          x.fillRect(wx - 4, y - 5, 66, 57);
          x.fillStyle = "#C6BEB2";
          x.fillRect(wx - 2, y - 5, 62, 8);
          x.fillStyle = "rgba(84, 76, 66, 0.32)";
          x.fillRect(wx - 2, y - 1, 62, 2);
          const seed = ((row + 1) * 31 + (col + 1) * 17) % 10;
          if (seed >= 4) {
            const g = x.createLinearGradient(wx, y, wx, y + 48);
            if (seed >= 8) {
              g.addColorStop(0, "#B4EEFF");
              g.addColorStop(1, "#52A8D8");
            } else {
              g.addColorStop(0, "#FFE5A3");
              g.addColorStop(1, "#ECA032");
            }
            x.fillStyle = g;
          } else {
            const dg = x.createLinearGradient(wx, y, wx, y + 48);
            dg.addColorStop(0, "#3A5470");
            dg.addColorStop(1, "#1D2B3F");
            x.fillStyle = dg;
          }
          x.fillRect(wx, y + 3, 58, 45);
          // Curtain drapes + PVC mullions
          x.fillStyle = seed >= 4 ? "rgba(255, 245, 224, 0.48)" : "rgba(218, 226, 236, 0.25)";
          x.fillRect(wx + 2, y + 4, 12, 43);
          x.fillRect(wx + 44, y + 4, 12, 43);
          x.fillStyle = "#D8D2C6";
          x.fillRect(wx + 27, y + 3, 4, 45);
          x.fillRect(wx, y + 23, 58, 3);
          // Exterior AC unit or balcony flower box on alternating apartments
          if ((row + col) % 4 === 1) {
            x.fillStyle = "#E8E6E0";
            x.fillRect(wx + 60, y + 32, 18, 14);
            x.fillStyle = "#363D48";
            x.beginPath(); x.arc(wx + 67, y + 39, 5, 0, Math.PI * 2); x.fill();
          } else if ((row + col) % 5 === 2) {
            x.fillStyle = "#A4482D";
            x.fillRect(wx + 12, y + 51, 24, 7);
            x.fillStyle = "#2E7D44";
            x.fillRect(wx + 13, y + 47, 22, 5);
          }
        }
      }
      out.push(uploadTexture(c, true));
    }

    // 1: Modern Glass Curtain-Wall Plaza (steel mullions, reflective sky-cyan spandrels & diagonal sky sheen)
    {
      const c = document.createElement("canvas");
      c.width = 512; c.height = 512;
      const x = c.getContext("2d");
      x.fillStyle = "#384B64";
      x.fillRect(0, 0, 512, 512);
      for (let row = 0; row < 8; row++) {
        const y = row * 64;
        x.fillStyle = "#202E42";
        x.fillRect(0, y + 48, 512, 16);
        x.fillStyle = "#96B0CE";
        x.fillRect(0, y + 46, 512, 2);
        for (let col = 0; col < 8; col++) {
          const wx = col * 64 + 4;
          const seed = ((row + 3) * 19 + (col + 2) * 29) % 11;
          const g = x.createLinearGradient(wx, y + 4, wx, y + 46);
          if (seed >= 6) {
            g.addColorStop(0, seed >= 9 ? "#8CEEFF" : "#FFD584");
            g.addColorStop(1, seed >= 9 ? "#3D8AB8" : "#C9751C");
          } else {
            g.addColorStop(0, "#557CA8");
            g.addColorStop(1, "#2A4466");
          }
          x.fillStyle = g;
          x.fillRect(wx, y + 4, 56, 42);
          // Subtle glass mullion divider + sky highlight streak
          x.fillStyle = "rgba(255, 255, 255, 0.14)";
          x.beginPath();
          x.moveTo(wx + 6, y + 4);
          x.lineTo(wx + 22, y + 4);
          x.lineTo(wx + 10, y + 46);
          x.lineTo(wx + 2, y + 46);
          x.closePath();
          x.fill();
          x.fillStyle = "#2C3D52";
          x.fillRect(wx + 27, y + 4, 2, 42);
        }
      }
      out.push(uploadTexture(c, true));
    }

    // 2: Historic Beyoğlu / Konak / Ulus Cut-Stone Masonry (ashlar blocks, keystones & wrought-iron balconies)
    {
      const c = document.createElement("canvas");
      c.width = 512; c.height = 512;
      const x = c.getContext("2d");
      x.fillStyle = "#D2BEA2";
      x.fillRect(0, 0, 512, 512);
      // Subtle ashlar stone block tinting
      for (let row = 0; row < 16; row++) {
        const sy = row * 32;
        const off = (row % 2) * 32;
        for (let sx = -32 + off; sx < 512; sx += 64) {
          const shade = ((row * 13 + sx * 7) % 16) - 8;
          x.fillStyle = `rgb(${208 + shade}, ${188 + shade}, ${160 + shade})`;
          x.fillRect(sx + 1, sy + 1, 62, 30);
        }
      }
      for (let row = 0; row < 5; row++) {
        const y = row * 102 + 20;
        x.fillStyle = "#9A8268";
        x.fillRect(0, y + 72, 512, 10);
        for (let col = 0; col < 5; col++) {
          const wx = col * 98 + 26;
          x.fillStyle = "#5B4A38";
          x.beginPath();
          x.arc(wx + 24, y + 18, 24, Math.PI, 0);
          x.lineTo(wx + 48, y + 66);
          x.lineTo(wx, y + 66);
          x.closePath();
          x.fill();
          // Carved Ottoman keystone at arch apex
          x.fillStyle = "#B8A084";
          x.fillRect(wx + 20, y - 8, 8, 10);

          const lit = ((row * 13 + col * 23) % 7) >= 3;
          x.fillStyle = lit ? "#FFD082" : "#2D3C4E";
          x.beginPath();
          x.arc(wx + 24, y + 19, 19, Math.PI, 0);
          x.lineTo(wx + 43, y + 62);
          x.lineTo(wx + 5, y + 62);
          x.closePath();
          x.fill();

          // Window wooden bars + wrought-iron French balcony rail
          x.fillStyle = "#6F5943";
          x.fillRect(wx + 22, y + 12, 4, 50);
          x.fillRect(wx + 5, y + 36, 38, 3);
          x.fillStyle = "#26282E";
          x.fillRect(wx - 2, y + 52, 52, 3);
          for (let fb = 0; fb <= 48; fb += 8) x.fillRect(wx + fb, y + 52, 2, 14);
        }
      }
      out.push(uploadTexture(c, true));
    }

    // 3: Commercial Corner Apartment (travertine cladding, balconies, warm shop cornice)
    {
      const c = document.createElement("canvas");
      c.width = 512; c.height = 512;
      const x = c.getContext("2d");
      x.fillStyle = "#DCD2C2";
      x.fillRect(0, 0, 512, 512);
      for (let g = 0; g < 1800; g++) {
        const gx = (g * 97) % 512;
        const gy = (g * 163) % 512;
        x.fillStyle = (g % 2 === 0) ? "rgba(255,250,240,0.12)" : "rgba(86,78,66,0.09)";
        x.fillRect(gx, gy, 2, 2);
      }
      x.strokeStyle = "rgba(92, 82, 70, 0.18)";
      x.lineWidth = 2;
      for (let py = 0; py < 512; py += 41) {
        x.beginPath(); x.moveTo(0, py); x.lineTo(512, py); x.stroke();
      }
      for (let row = 0; row < 6; row++) {
        const y = row * 82 + 14;
        x.fillStyle = "#9E9588";
        x.fillRect(0, y + 60, 512, 16);
        x.fillStyle = "#524E48";
        x.fillRect(0, y + 58, 512, 3);
        for (let col = 0; col < 6; col++) {
          const wx = col * 82 + 18;
          const seed = ((row + 2) * 23 + (col + 5) * 13) % 9;
          x.fillStyle = "#5E564C";
          x.fillRect(wx - 2, y - 2, 54, 54);
          const wg = x.createLinearGradient(wx, y, wx, y + 50);
          if (seed >= 3) {
            if (seed >= 7) {
              wg.addColorStop(0, "#A4EEFF");
              wg.addColorStop(1, "#4CA6D4");
            } else {
              wg.addColorStop(0, "#FFE099");
              wg.addColorStop(1, "#E69828");
            }
          } else {
            wg.addColorStop(0, "#3D5574");
            wg.addColorStop(1, "#1D2C42");
          }
          x.fillStyle = wg;
          x.fillRect(wx, y, 50, 50);
          x.fillStyle = "rgba(255,255,255,0.12)";
          x.fillRect(wx + 4, y + 3, 14, 44);
          x.fillStyle = "#D4CDC0";
          x.fillRect(wx + 23, y, 4, 50);
          x.fillRect(wx, y + 23, 50, 3);
        }
      }
      out.push(uploadTexture(c, true));
    }

    return out;
  }

  // Build GPU-batched static city meshes for 60fps rich Turkish urban density
  function buildCityBatches(gl, world, textures) {
    const padBatch = new MeshBatcher();
    const lawnBatch = new MeshBatcher();
    const stoneTrimBatch = new MeshBatcher();
    const barrierBatch = new MeshBatcher();
    const barrierAmberBatch = new MeshBatcher();
    const podiumBatch = new MeshBatcher();
    const awningBatch = new MeshBatcher();
    const roofHardwareBatch = new MeshBatcher();
    const terracottaRoofBatch = new MeshBatcher();
    const crownNeonBatch = new MeshBatcher();
    const tramGantryBatch = new MeshBatcher();
    const tramWireBatch = new MeshBatcher();
    const skylineBatch = new MeshBatcher();
    const metalBatch = new MeshBatcher();
    const boothBatch = new MeshBatcher();
    const solarTankBatch = new MeshBatcher();
    const solarPanelBatch = new MeshBatcher();
    const shopVitrineBatch = new MeshBatcher();
    const acUnitBatch = new MeshBatcher();
    const planterBatch = new MeshBatcher();
    const shrubBatch = new MeshBatcher();
    const cafeUmbrellaBatch = new MeshBatcher();
    const seawallBatch = new MeshBatcher();

    // 1. Sidewalk block pads, raised concrete curbs & curbside urban furniture (bollards, dumpsters, phone booths, planters)
    (world.blockPads || []).forEach((bp, bpIdx) => {
      padBatch.addBox(bp.cx, 0.055, bp.cz, bp.w, 0.11, bp.d, 0, 1, 1, Math.max(1, Math.round(bp.w / 8)), Math.max(1, Math.round(bp.d / 8)));
      stoneTrimBatch.addBox(bp.cx, 0.115, bp.cz, Math.max(4, bp.w - 0.6), 0.04, Math.max(4, bp.d - 0.6));

      if (bp.w >= 24 && bp.d >= 24) {
        const bx = bp.w * 0.5 - 1.15;
        const bz = bp.d * 0.5 - 1.15;
        if (bpIdx % 2 === 0) {
          [[-bx, -bz], [bx, -bz], [-bx, bz], [bx, bz]].forEach(([cx, cz]) => {
            metalBatch.addCylinder(bp.cx + cx, 0.44, bp.cz + cz, 0.12, 0.14, 0.72, 6);
          });
        }
        // Decorative stone street planters with green boxwood shrubs at corners
        if (bpIdx % 2 === 1) {
          const sx = (bpIdx % 4 === 1) ? 1 : -1;
          planterBatch.addBox(bp.cx - sx * (bp.w * 0.5 - 2.2), 0.34, bp.cz + 4.4, 1.35, 0.46, 1.35);
          shrubBatch.addCylinder(bp.cx - sx * (bp.w * 0.5 - 2.2), 0.72, bp.cz + 4.4, 0.44, 0.56, 0.42, 8);
          metalBatch.addBox(bp.cx + sx * (bp.w * 0.5 - 2.35), 0.56, bp.cz + 3.2, 1.05, 0.96, 1.65);
        }
        if (bpIdx % 3 === 0) {
          const sign = (bpIdx % 6 === 0) ? 1 : -1;
          boothBatch.addBox(bp.cx - sign * (bp.w * 0.5 - 2.45), 1.24, bp.cz - 3.6, 1.15, 2.28, 1.15);
          crownNeonBatch.addBox(bp.cx - sign * (bp.w * 0.5 - 2.45), 2.42, bp.cz - 3.6, 1.24, 0.16, 1.24);
        }
      }
    });

    // 2. Parks: lush lawns, cross-paths, central stone fountain plaza, park benches & Turkish gazebos (kamelya)
    (world.parks || []).forEach(pk => {
      lawnBatch.addBox(pk.cx, 0.145, pk.cz, pk.w, 0.07, pk.d);
      stoneTrimBatch.addBox(pk.cx, 0.185, pk.cz, pk.w * 0.9, 0.03, 2.6);
      stoneTrimBatch.addBox(pk.cx, 0.185, pk.cz, 2.6, 0.03, pk.d * 0.9);
      stoneTrimBatch.addCylinder(pk.cx, 0.36, pk.cz, 3.6, 3.8, 0.42, 16);
      crownNeonBatch.addCylinder(pk.cx, 0.56, pk.cz, 2.7, 2.7, 0.12, 16);
      const bo = Math.min(pk.w, pk.d) * 0.25;
      [[-bo, 1.9], [bo, -1.9]].forEach(([bx, bz]) => {
        roofHardwareBatch.addBox(pk.cx + bx, 0.48, pk.cz + bz, 2.2, 0.38, 0.72);
      });
      // Perimeter park hedge shrubs along park entrances
      [[-bo * 1.2, -bo * 1.2], [bo * 1.2, -bo * 1.2], [bo * 1.2, bo * 1.2]].forEach(([hx, hz]) => {
        planterBatch.addBox(pk.cx + hx, 0.30, pk.cz + hz, 1.4, 0.38, 1.4);
        shrubBatch.addCylinder(pk.cx + hx, 0.65, pk.cz + hz, 0.52, 0.64, 0.46, 8);
      });
      // Corner wooden pergola/kamelya pavilion in larger Turkish neighborhood parks
      if (pk.w >= 18 && pk.d >= 18) {
        const kx = pk.cx - bo * 0.95, kz = pk.cz + bo * 0.95;
        [[-1.35, -1.35], [1.35, -1.35], [-1.35, 1.35], [1.35, 1.35]].forEach(([px, pz]) => {
          roofHardwareBatch.addCylinder(kx + px, 1.35, kz + pz, 0.09, 0.10, 2.35, 6);
        });
        terracottaRoofBatch.addBox(kx, 2.75, kz, 3.45, 0.68, 3.45, 0, 0.24, 0.24);
      }
    });

    // 5. Concrete City Perimeter Jersey Barriers + Amber Reflectors
    (world.perimeterBarriers || []).forEach(pb => {
      barrierBatch.addBox(pb.x, 0.62, pb.z, pb.w, 1.24, 1.35, pb.rot || 0, 1.0, 0.46);
      if (pb.red) {
        barrierAmberBatch.addBox(pb.x, 1.29, pb.z, 1.6, 0.12, 0.58, pb.rot || 0);
      }
    });

    // 6. Turkish Architectural Massing: Podiums, Lit Shop Vitrines, Balconies, AC Units, Kiremit Roofs & Solar Drums
    (world.buildings || []).forEach((b, idx) => {
      podiumBatch.addBox(b.cx, 1.65, b.cz, b.w + 0.35, 3.3, b.d + 0.35);
      stoneTrimBatch.addBox(b.cx, b.h + 0.32, b.cz, b.w + 0.72, 0.64, b.d + 0.72);

      // Authentic Turkish balconies & overhanging "Cumba" bay windows on apartments and historic homes
      if (b.hasBalcony && b.h >= 10) {
        for (let fl = 5.4; fl < b.h - 2.2; fl += 3.6) {
          const bwBal = Math.min(b.w * 0.68, 9.2);
          stoneTrimBatch.addBox(b.cx, fl, b.cz + b.d * 0.5 + 0.36, bwBal, 0.34, 0.72);
          stoneTrimBatch.addBox(b.cx, fl, b.cz - b.d * 0.5 - 0.36, bwBal, 0.34, 0.72);
          // Subtle balcony rail top bar + exterior AC compressor unit
          metalBatch.addBox(b.cx, fl + 0.44, b.cz + b.d * 0.5 + 0.68, bwBal, 0.08, 0.08);
          if (idx % 2 === 0 && fl < 10) {
            acUnitBatch.addBox(b.cx + bwBal * 0.42, fl + 0.52, b.cz + b.d * 0.5 + 0.25, 0.78, 0.54, 0.36);
          }
        }
      }
      if (b.hasCumba && b.h >= 10) {
        const cw = Math.min(b.w * 0.52, 6.2);
        const cd = Math.min(b.d * 0.52, 6.2);
        const ch = Math.max(3.6, b.h - 4.8);
        const cy = 4.2 + ch * 0.5;
        stoneTrimBatch.addBox(b.cx, cy, b.cz + b.d * 0.5 + 0.42, cw, ch, 0.85);
        stoneTrimBatch.addBox(b.cx + b.w * 0.5 + 0.42, cy, b.cz, 0.85, ch, cd);
      }

      if (b.shop) {
        const awW = Math.min(b.w * 0.74, 7.2);
        awningBatch.addBox(b.cx, 3.15, b.cz + b.d * 0.5 + 0.55, awW, 0.24, 1.15, 0, 0.85, 0.72);
        awningBatch.addBox(b.cx, 3.15, b.cz - b.d * 0.5 - 0.55, awW, 0.24, 1.15, 0, 0.85, 0.72);
        // Warm illuminated ground-floor shop vitrine windows
        const vitW = Math.min(b.w * 0.68, 6.6);
        shopVitrineBatch.addBox(b.cx, 1.38, b.cz + b.d * 0.5 + 0.22, vitW, 1.92, 0.14);
        shopVitrineBatch.addBox(b.cx, 1.38, b.cz - b.d * 0.5 - 0.22, vitW, 1.92, 0.14);
        // Outdoor Turkish cafe patio umbrellas & tables on wide shop sidewalks
        if (idx % 3 === 0 && b.w >= 11) {
          const uz = b.cz + b.d * 0.5 + 1.65;
          metalBatch.addCylinder(b.cx - 1.6, 1.15, uz, 0.05, 0.06, 2.2, 6);
          cafeUmbrellaBatch.addCylinder(b.cx - 1.6, 2.22, uz, 0.14, 1.15, 0.48, 8);
          roofHardwareBatch.addBox(b.cx - 1.6, 0.72, uz, 0.75, 0.08, 0.75);
        }
      }

      if (b.roofStyle === 2) {
        // Traditional Turkish pitched kiremit terracotta roof + brick chimney (baca)
        terracottaRoofBatch.addBox(b.cx, b.h + 1.65, b.cz, b.w + 0.65, 2.35, b.d + 0.65, 0, 0.28, 0.28);
        roofHardwareBatch.addBox(b.cx + b.w * 0.22, b.h + 2.65, b.cz - b.d * 0.16, 0.75, 1.45, 0.75);
      } else if (b.roofStyle === 1) {
        const tw = b.w * (b.tierScale || 0.7);
        const td = b.d * (b.tierScale || 0.7);
        const th = b.tierH || 3.2;
        podiumBatch.addBox(b.cx, b.h + 0.64 + th * 0.5, b.cz, tw, th, td);
        if (b.hasCrownGlow) {
          crownNeonBatch.addBox(b.cx, b.h + 0.64 + th + 0.16, b.cz, tw + 0.25, 0.28, td + 0.25);
        }
        roofHardwareBatch.addBox(b.cx, b.h + 0.64 + th + 0.8, b.cz, tw * 0.36, 1.4, td * 0.36);
      } else {
        roofHardwareBatch.addBox(b.cx + b.w * 0.18, b.h + 1.2, b.cz - b.d * 0.15, 2.3, 1.2, 2.1);
        if (idx % 2 === 0) {
          roofHardwareBatch.addCylinder(b.cx - b.w * 0.2, b.h + 1.35, b.cz + b.d * 0.18, 0.85, 0.85, 1.5, 10);
        }
        // Signature Turkish apartment rooftop solar hot-water system (güneş enerjisi tank + panel)
        if (b.zoning === "apartment" && b.w >= 11 && b.d >= 11) {
          const sx = b.cx - b.w * 0.16;
          const sz = b.cz - b.d * 0.18;
          solarTankBatch.addCylinderX(sx, b.h + 1.52, sz - 0.55, 0.30, 1.75, 10);
          solarPanelBatch.addBox(sx, b.h + 1.05, sz + 0.45, 1.85, 0.10, 1.55, 0, 0.96, 0.85);
        }
        if (b.hasCrownGlow) {
          crownNeonBatch.addBox(b.cx, b.h + 0.68, b.cz, b.w + 0.45, 0.20, b.d + 0.45);
        }
      }
    });

    // 7. Tramway Overhead Catenary Gantry Arches & Contact Wires (İstiklal, Galata, Moda, Bahariye)
    (world.roads || []).forEach(rd => {
      if (!rd.tramway || !rd.points || rd.points.length < 2) return;
      for (let i = 0; i < rd.points.length - 1; i++) {
        const a = rd.points[i], b = rd.points[i + 1];
        const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const ang = Math.atan2(b[0] - a[0], b[1] - a[1]);
        const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
        // Continuous overhead contact wire at y = 5.4m
        tramWireBatch.addBox(mx, 5.4, mz, 0.08, 0.08, segLen, ang);
        // Catenary support arches every ~42m
        const steps = Math.max(1, Math.floor(segLen / 42));
        for (let s = 0; s < steps; s++) {
          const t = (s + 0.5) / steps;
          const gx = a[0] + (b[0] - a[0]) * t;
          const gz = a[1] + (b[1] - a[1]) * t;
          const rx = Math.cos(ang), rz = -Math.sin(ang);
          const span = rd.width * 0.5 + 0.9;
          tramGantryBatch.addCylinder(gx - rx * span, 2.85, gz - rz * span, 0.11, 0.14, 5.7, 6);
          tramGantryBatch.addCylinder(gx + rx * span, 2.85, gz + rz * span, 0.11, 0.14, 5.7, 6);
          tramGantryBatch.addBox(gx, 5.65, gz, span * 2.0 + 0.25, 0.16, 0.18, ang);
        }
      }
    });

    // 8. Outer Horizon Skyline Towers (batched into 1 VAO with stepped setbacks + neon crowns!)
    (world.outerSkyline || []).forEach((sb, idx) => {
      skylineBatch.addBox(sb.cx, sb.h * 0.5, sb.cz, sb.w, sb.h, sb.d);
      if (idx % 2 === 0) {
        skylineBatch.addBox(sb.cx, sb.h + 2.8, sb.cz, sb.w * 0.62, 5.6, sb.d * 0.62);
        crownNeonBatch.addBox(sb.cx, sb.h + 5.75, sb.cz, sb.w * 0.65, 0.35, sb.d * 0.65);
      }
    });

    // 9. Coastal Seawall Bollards & Ferries (Vapurlar) along Bosphorus / İzmir Bay waterZones!
    const ferries = [];
    const bridgeList = (world.roads || []).filter(r => r.bridge && r.points && r.points.length >= 2);
    const inBridgeCorridor = (bx, bz) => bridgeList.some(br =>
      br.points.some(pt => Math.abs(bz - pt[1]) < (br.width * 0.5 + 4.0) && bx >= Math.min(br.points[0][0], br.points[br.points.length - 1][0]) - 6 && bx <= Math.max(br.points[0][0], br.points[br.points.length - 1][0]) + 6)
    );
    (world.waterZones || []).forEach((wz, wi) => {
      const zStart = wz.minZ - 120;
      const zEnd = wz.maxZ + 120;
      for (let z = zStart; z <= zEnd; z += 18) {
        if (!inBridgeCorridor(wz.minX - 1.2, z)) seawallBatch.addCylinder(wz.minX - 1.2, 1.55, z, 0.20, 0.24, 0.75, 8);
        if (!inBridgeCorridor(wz.maxX + 1.2, z)) seawallBatch.addCylinder(wz.maxX + 1.2, 1.55, z, 0.20, 0.24, 0.75, 8);
      }
      const cx = (wz.minX + wz.maxX) * 0.5;
      const zMin = wz.minZ - 140;
      const zMax = wz.maxZ + 140;
      [-0.24, 0.0, 0.24].forEach((xOffFrac, fi) => {
        const wSpan = wz.maxX - wz.minX;
        ferries.push({
          x: cx + wSpan * xOffFrac,
          zMin,
          zMax,
          phase: fi * 0.33 + wi * 0.5,
          speed: 7.5 + fi * 1.8,
          dir: fi % 2 === 0 ? 1 : -1
        });
      });
    });

    return {
      padVao: padBatch.toVAO(gl),
      lawnVao: lawnBatch.toVAO(gl),
      stoneTrimVao: stoneTrimBatch.toVAO(gl),
      barrierVao: barrierBatch.toVAO(gl),
      barrierAmberVao: barrierAmberBatch.toVAO(gl),
      podiumVao: podiumBatch.toVAO(gl),
      awningVao: awningBatch.toVAO(gl),
      roofHardwareVao: roofHardwareBatch.toVAO(gl),
      terracottaRoofVao: terracottaRoofBatch.toVAO(gl),
      crownNeonVao: crownNeonBatch.toVAO(gl),
      tramGantryVao: tramGantryBatch.toVAO(gl),
      tramWireVao: tramWireBatch.toVAO(gl),
      skylineVao: skylineBatch.toVAO(gl),
      metalVao: metalBatch.toVAO(gl),
      boothVao: boothBatch.toVAO(gl),
      solarTankVao: solarTankBatch.toVAO(gl),
      solarPanelVao: solarPanelBatch.toVAO(gl),
      shopVitrineVao: shopVitrineBatch.toVAO(gl),
      acUnitVao: acUnitBatch.toVAO(gl),
      planterVao: planterBatch.toVAO(gl),
      shrubVao: shrubBatch.toVAO(gl),
      cafeUmbrellaVao: cafeUmbrellaBatch.toVAO(gl),
      seawallVao: seawallBatch.toVAO(gl),
      ferries
    };
  }

  return {
    enrichWorld,
    createFacadeTextures,
    buildCityBatches
  };
})();
