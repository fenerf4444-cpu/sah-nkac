// Modular Procedural Canvas2D & Pre-Baked Tileable PBR Detail Texture Suite
window.ProceduralTextures = (() => {
  function uploadTexture(gl, srcCanvas, repeat = false) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, srcCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    return tex;
  }

  // Tileable 256x256 RGBA PBR detail map baked once on GPU init:
  // R: multi-octave grain/relief, G: finite diff d/dx, B: finite diff d/dz, A: organic puddle/tar-seam field
  function createDetailNoiseTexture(gl) {
    const size = 256;
    const raw = new Float32Array(size * size);
    const organic = new Float32Array(size * size);
    const TAU = Math.PI * 2;
    for (let y = 0; y < size; y++) {
      const v = (y / size) * TAU;
      for (let x = 0; x < size; x++) {
        const u = (x / size) * TAU;
        // Seamless multi-frequency periodic grain
        const g1 = Math.sin(u * 3 + Math.cos(v * 2) * 1.4) * Math.cos(v * 3 - Math.sin(u * 2) * 1.3);
        const g2 = Math.sin(u * 7 - v * 5 + 0.9) * Math.cos(u * 5 + v * 7 - 0.4) * 0.55;
        const g3 = Math.sin(u * 13 + v * 11) * Math.cos(u * 11 - v * 13) * 0.30;
        const nHash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const micro = ((nHash - Math.floor(nHash)) - 0.5) * 0.36;
        raw[y * size + x] = (g1 * 0.48 + g2 * 0.32 + g3 * 0.20) * 0.5 + micro;

        // Low-frequency organic puddle / crack wave
        const w1 = Math.sin(u * 1 + Math.cos(v * 1) * 1.1) * Math.cos(v * 1 + Math.sin(u * 2) * 0.65);
        const w2 = Math.sin(u * 2 - v * 2 + 1.2) * 0.45;
        organic[y * size + x] = Math.max(0, Math.min(1, 0.5 + (w1 * 0.72 + w2 * 0.38) * 0.46));
      }
    }

    const rgba = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        const idx = y * size + x;
        const g = raw[idx];
        const dx = raw[y * size + xp] - raw[y * size + xm];
        const dz = raw[yp * size + x] - raw[ym * size + x];
        rgba[idx * 4] = Math.max(0, Math.min(255, Math.round((g * 0.5 + 0.5) * 255)));
        rgba[idx * 4 + 1] = Math.max(0, Math.min(255, Math.round((dx * 0.5 + 0.5) * 255)));
        rgba[idx * 4 + 2] = Math.max(0, Math.min(255, Math.round((dz * 0.5 + 0.5) * 255)));
        rgba[idx * 4 + 3] = Math.max(0, Math.min(255, Math.round(organic[idx] * 255)));
      }
    }

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    return tex;
  }

  function createAsphaltTexture(gl, cobble = false, primary = false) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const x = c.getContext("2d");

    x.fillStyle = cobble ? "#4A4E5C" : "#282D38";
    x.fillRect(0, 0, 512, 512);

    if (cobble) {
      for (let row = 0; row < 16; row++) {
        for (let col = 0; col < 16; col++) {
          const ox = (row % 2) * 16;
          const shade = 68 + ((row * 13 + col * 29) % 28);
          x.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 8})`;
          x.fillRect(col * 32 + ox - 14, row * 32 + 2, 28, 28);
        }
      }
    } else {
      for (let i = 0; i < 11000; i++) {
        const px = Math.random() * 512;
        const py = Math.random() * 512;
        const v = 28 + Math.floor(Math.random() * 34);
        x.fillStyle = `rgb(${v},${v + 2},${v + 8})`;
        x.fillRect(px, py, 1.5, 1.5);
      }
      x.fillStyle = "rgba(10, 12, 18, 0.34)";
      if (primary) {
        x.fillRect(70, 0, 52, 512);
        x.fillRect(166, 0, 52, 512);
        x.fillRect(294, 0, 52, 512);
        x.fillRect(390, 0, 52, 512);
        // Subtle swept drift tire marks across wide boulevard lanes
        x.strokeStyle = "rgba(8, 10, 15, 0.28)";
        x.lineWidth = 7;
        for (let k = 0; k < 2; k++) {
          const sx = k === 0 ? 112 : 340;
          x.beginPath();
          x.moveTo(sx, 0);
          x.bezierCurveTo(sx + 28, 170, sx - 16, 340, sx + 14, 512);
          x.stroke();
          x.beginPath();
          x.moveTo(sx + 22, 0);
          x.bezierCurveTo(sx + 50, 170, sx + 6, 340, sx + 36, 512);
          x.stroke();
        }
      } else {
        x.fillRect(105, 0, 80, 512);
        x.fillRect(327, 0, 80, 512);
      }
      x.fillStyle = "rgba(18, 21, 29, 0.45)";
      x.fillRect(142, 168, 72, 44);
      x.strokeStyle = "rgba(12, 14, 20, 0.72)";
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(92, 60); x.lineTo(132, 92); x.lineTo(118, 126);
      x.moveTo(356, 330); x.lineTo(394, 368); x.lineTo(378, 412);
      x.stroke();

      [34, 456].forEach(gx => {
        x.fillStyle = "#11151E";
        x.fillRect(gx, 218, 22, 34);
        x.fillStyle = "#525D73";
        for (let gy = 222; gy < 250; gy += 6) {
          x.fillRect(gx + 2, gy, 18, 3);
        }
      });

      if (primary) {
        x.fillStyle = "rgba(232, 240, 255, 0.54)";
        [[184, 120], [312, 370]].forEach(([ax, ay]) => {
          x.fillRect(ax + 6, ay + 16, 8, 34);
          x.beginPath();
          x.moveTo(ax + 10, ay);
          x.lineTo(ax + 22, ay + 18);
          x.lineTo(ax - 2, ay + 18);
          x.closePath();
          x.fill();
        });
      }
    }

    // Crisp outer shoulder asphalt contrast & white/amber boulevard edge markings
    x.fillStyle = "rgba(14, 17, 24, 0.55)";
    x.fillRect(0, 0, 14, 512);
    x.fillRect(498, 0, 14, 512);
    x.fillStyle = "rgba(244, 247, 255, 0.94)";
    x.fillRect(14, 0, 13, 512);
    x.fillRect(485, 0, 13, 512);

    if (primary && !cobble) {
      x.fillStyle = "rgba(255, 198, 42, 0.94)";
      x.fillRect(243, 0, 9, 512);
      x.fillRect(260, 0, 9, 512);

      x.fillStyle = "rgba(232, 240, 255, 0.88)";
      for (let y = 16; y < 512; y += 64) {
        x.fillRect(136, y, 10, 36);
        x.fillRect(366, y, 10, 36);
      }
    } else {
      x.fillStyle = cobble ? "rgba(245, 245, 255, 0.78)" : "rgba(255, 198, 48, 0.94)";
      for (let y = 16; y < 512; y += 64) {
        x.fillRect(248, y, 16, 36);
      }
    }

    return uploadTexture(gl, c, true);
  }

  function createIntersectionTexture(gl) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const x = c.getContext("2d");
    x.fillStyle = "#191E2B";
    x.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 2400; i++) {
      const px = Math.random() * 512;
      const py = Math.random() * 512;
      const v = 22 + Math.floor(Math.random() * 19);
      x.fillStyle = `rgb(${v},${v + 2},${v + 8})`;
      x.fillRect(px, py, 2, 2);
    }

    x.strokeStyle = "rgba(10, 13, 20, 0.36)";
    x.lineWidth = 18;
    x.beginPath();
    x.arc(256, 256, 98, 0, Math.PI * 2);
    x.stroke();

    x.fillStyle = "#2E3546";
    x.beginPath();
    x.arc(256, 256, 16, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = "#121620";
    x.lineWidth = 2;
    x.stroke();

    x.fillStyle = "rgba(244, 248, 255, 0.94)";
    for (let k = 64; k <= 424; k += 40) {
      x.fillRect(k, 14, 22, 62);
      x.fillRect(k, 436, 22, 62);
      x.fillRect(14, k, 62, 22);
      x.fillRect(436, k, 62, 22);
    }
    x.fillStyle = "rgba(255, 200, 48, 0.78)";
    x.fillRect(88, 86, 336, 6);
    x.fillRect(88, 420, 336, 6);
    x.fillRect(86, 88, 6, 336);
    x.fillRect(420, 88, 6, 336);

    return uploadTexture(gl, c, false);
  }

  function createSidewalkTexture(gl) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const x = c.getContext("2d");
    x.fillStyle = "#8C8B88";
    x.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 16; row++) {
      for (let col = 0; col < 8; col++) {
        const ox = (row % 2) * 16;
        const v = 136 + ((row * 19 + col * 31) % 26);
        x.fillStyle = `rgb(${v + 4}, ${v + 2}, ${v - 2})`;
        x.fillRect(((col * 32 + ox) % 256) + 1, row * 16 + 1, 29, 14);
      }
    }
    x.fillStyle = "rgba(228, 182, 34, 0.72)";
    x.fillRect(16, 0, 8, 256);
    x.fillRect(232, 0, 8, 256);
    x.fillStyle = "rgba(165, 124, 18, 0.55)";
    for (let y = 4; y < 256; y += 8) {
      x.fillRect(17, y, 6, 3);
      x.fillRect(233, y, 6, 3);
    }
    for (let y = 0; y < 256; y += 32) {
      const curbCol = (y / 32) % 2 === 0 ? "#D6D8DE" : "#8A92A0";
      x.fillStyle = curbCol;
      x.fillRect(0, y, 9, 31);
      x.fillRect(247, y, 9, 31);
    }
    return uploadTexture(gl, c, true);
  }

  function createIstanbulAsphaltTexture(gl, cobble = false, primary = false) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const x = c.getContext("2d");

    if (cobble) {
      x.fillStyle = "#483A3B";
      x.fillRect(0, 0, 512, 512);
      for (let row = 0; row < 20; row++) {
        for (let col = 0; col < 16; col++) {
          const ox = (row % 2) * 16;
          const v = 64 + ((row * 17 + col * 23) % 24);
          x.fillStyle = `rgb(${v + 12}, ${v + 2}, ${v + 4})`;
          x.fillRect(col * 32 + ox - 14, row * 26 + 2, 27, 22);
        }
      }
      x.fillStyle = "rgba(240, 224, 180, 0.85)";
      x.fillRect(16, 0, 10, 512);
      x.fillRect(486, 0, 10, 512);
      return uploadTexture(gl, c, true);
    }

    x.fillStyle = "#1E222B";
    x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8600; i++) {
      const px = Math.random() * 512;
      const py = Math.random() * 512;
      const v = 22 + Math.floor(Math.random() * 28);
      x.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      x.fillRect(px, py, 1.5, 1.5);
    }

    if (primary) {
      x.fillStyle = "rgba(138, 52, 42, 0.56)";
      x.fillRect(392, 0, 96, 512);
      x.fillStyle = "rgba(255, 212, 82, 0.88)";
      x.fillRect(388, 0, 6, 512);

      x.fillStyle = "rgba(8, 10, 16, 0.34)";
      x.fillRect(68, 0, 50, 512);
      x.fillRect(162, 0, 50, 512);
      x.fillRect(288, 0, 50, 512);

      x.save();
      x.fillStyle = "rgba(248, 250, 255, 0.72)";
      x.font = "bold 20px sans-serif";
      x.textAlign = "center";
      x.translate(440, 256);
      x.rotate(-Math.PI * 0.5);
      x.fillText("İETT OTOBÜS", 0, 6);
      x.restore();

      x.fillStyle = "rgba(255, 224, 120, 0.55)";
      x.font = "bold 18px sans-serif";
      x.textAlign = "center";
      x.fillText("YAVAŞ", 186, 130);
      x.fillText("YAVAŞ", 322, 385);
    } else {
      x.fillStyle = "rgba(8, 10, 16, 0.30)";
      x.fillRect(102, 0, 76, 512);
      x.fillRect(334, 0, 76, 512);
    }

    x.fillStyle = "#313746";
    x.beginPath(); x.arc(146, 360, 14, 0, Math.PI * 2); x.fill();
    x.strokeStyle = "#12151C"; x.lineWidth = 2; x.stroke();
    [30, 464].forEach(gx => {
      x.fillStyle = "#10141C";
      x.fillRect(gx, 180, 18, 32);
      x.fillStyle = "#5B667C";
      for (let gy = 184; gy < 210; gy += 6) x.fillRect(gx + 2, gy, 14, 3);
    });

    x.fillStyle = "rgba(246, 249, 255, 0.94)";
    x.fillRect(12, 0, 12, 512);
    x.fillRect(488, 0, 12, 512);

    if (primary) {
      x.fillStyle = "rgba(250, 194, 36, 0.96)";
      x.fillRect(243, 0, 9, 512);
      x.fillRect(260, 0, 9, 512);
      x.fillStyle = "rgba(236, 244, 255, 0.88)";
      for (let y = 14; y < 512; y += 64) {
        x.fillRect(134, y, 9, 34);
      }
    } else {
      x.fillStyle = "rgba(250, 194, 36, 0.94)";
      for (let y = 16; y < 512; y += 64) {
        x.fillRect(249, y, 14, 34);
      }
    }
    return uploadTexture(gl, c, true);
  }

  function createIstanbulIntersectionTexture(gl) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const x = c.getContext("2d");
    x.fillStyle = "#1A1E28";
    x.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 2400; i++) {
      const px = Math.random() * 512;
      const py = Math.random() * 512;
      const v = 22 + Math.floor(Math.random() * 18);
      x.fillStyle = `rgb(${v},${v + 2},${v + 7})`;
      x.fillRect(px, py, 2, 2);
    }

    x.save();
    x.beginPath();
    x.rect(126, 126, 260, 260);
    x.clip();
    x.strokeStyle = "rgba(248, 192, 34, 0.62)";
    x.lineWidth = 7;
    for (let d = -260; d <= 520; d += 36) {
      x.beginPath(); x.moveTo(126 + d, 126); x.lineTo(126 + d + 260, 386); x.stroke();
      x.beginPath(); x.moveTo(126 + d + 260, 126); x.lineTo(126 + d, 386); x.stroke();
    }
    x.restore();
    x.strokeStyle = "rgba(252, 200, 42, 0.88)";
    x.lineWidth = 8;
    x.strokeRect(126, 126, 260, 260);

    x.fillStyle = "rgba(246, 250, 255, 0.95)";
    for (let k = 68; k <= 424; k += 38) {
      x.fillRect(k, 12, 22, 64);
      x.fillRect(k, 436, 22, 64);
      x.fillRect(12, k, 64, 22);
      x.fillRect(436, k, 64, 22);
    }
    x.fillStyle = "rgba(246, 250, 255, 0.85)";
    x.fillRect(88, 92, 336, 8);
    x.fillRect(88, 412, 336, 8);
    x.fillRect(92, 88, 8, 336);
    x.fillRect(412, 88, 8, 336);

    return uploadTexture(gl, c, false);
  }

  function createIstanbulSidewalkTexture(gl) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const x = c.getContext("2d");
    x.fillStyle = "#8C8B8A";
    x.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 16; row++) {
      for (let col = 0; col < 8; col++) {
        const isWarm = (row + col) % 2 === 0;
        const v = isWarm ? 154 : 126;
        x.fillStyle = isWarm ? `rgb(${v + 12},${v + 2},${v})` : `rgb(${v},${v + 2},${v + 8})`;
        x.fillRect(col * 32 + 1, row * 16 + 1, 30, 14);
      }
    }
    x.fillStyle = "rgba(238, 188, 34, 0.80)";
    x.fillRect(18, 0, 8, 256);
    x.fillRect(230, 0, 8, 256);
    for (let y = 0; y < 256; y += 32) {
      x.fillStyle = (y / 32) % 2 === 0 ? "#F4F6FA" : "#D63031";
      x.fillRect(0, y, 10, 31);
      x.fillStyle = (y / 32) % 2 === 0 ? "#FBBF24" : "#181C24";
      x.fillRect(246, y, 10, 31);
    }
    return uploadTexture(gl, c, true);
  }

  function createPoliceBarricadeTexture(gl) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 96;
    const x = c.getContext("2d");
    x.fillStyle = "#F4F6FA";
    x.fillRect(0, 0, 256, 96);
    x.fillStyle = "#D62828";
    for (let sx = -96; sx < 320; sx += 44) {
      x.beginPath();
      x.moveTo(sx, 0);
      x.lineTo(sx + 22, 0);
      x.lineTo(sx + 56, 96);
      x.lineTo(sx + 34, 96);
      x.closePath();
      x.fill();
    }
    x.fillStyle = "#0F172A";
    x.fillRect(46, 22, 164, 52);
    x.strokeStyle = "#FFFFFF";
    x.lineWidth = 3;
    x.strokeRect(46, 22, 164, 52);
    x.fillStyle = "#FFFFFF";
    x.font = "bold 28px sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText("POLİS", 128, 48);
    return uploadTexture(gl, c, false);
  }

  function createIzmirAsphaltTexture(gl, primary = false) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const x = c.getContext("2d");
    x.fillStyle = "#222732";
    x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 7800; i++) {
      const px = Math.random() * 512;
      const py = Math.random() * 512;
      const v = 26 + Math.floor(Math.random() * 28);
      x.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
      x.fillRect(px, py, 1.5, 1.5);
    }
    if (primary) {
      x.fillStyle = "rgba(18, 138, 148, 0.56)";
      x.fillRect(410, 0, 76, 512);
      x.fillStyle = "rgba(246, 250, 255, 0.90)";
      x.fillRect(404, 0, 6, 512);
      x.fillStyle = "rgba(12, 16, 22, 0.30)";
      x.fillRect(72, 0, 52, 512);
      x.fillRect(172, 0, 52, 512);
      x.fillRect(298, 0, 52, 512);
      x.save();
      x.fillStyle = "rgba(240, 252, 255, 0.72)";
      x.font = "bold 18px sans-serif";
      x.textAlign = "center";
      x.translate(448, 256);
      x.rotate(-Math.PI * 0.5);
      x.fillText("BİSİKLET", 0, 6);
      x.restore();
    } else {
      x.fillStyle = "rgba(12, 16, 22, 0.28)";
      x.fillRect(105, 0, 76, 512);
      x.fillRect(331, 0, 76, 512);
    }
    x.fillStyle = "rgba(246, 250, 255, 0.94)";
    x.fillRect(14, 0, 12, 512);
    x.fillRect(486, 0, 12, 512);
    if (primary) {
      x.fillStyle = "rgba(252, 198, 42, 0.94)";
      x.fillRect(243, 0, 9, 512);
      x.fillRect(259, 0, 9, 512);
      x.fillStyle = "rgba(238, 246, 255, 0.86)";
      for (let y = 16; y < 512; y += 64) x.fillRect(136, y, 9, 34);
    } else {
      x.fillStyle = "rgba(252, 198, 42, 0.92)";
      for (let y = 16; y < 512; y += 64) x.fillRect(249, y, 14, 34);
    }
    return uploadTexture(gl, c, true);
  }

  function createIzmirSidewalkTexture(gl) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const x = c.getContext("2d");
    x.fillStyle = "#B8A890";
    x.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 16; row++) {
      for (let col = 0; col < 8; col++) {
        const ox = (row % 2) * 16;
        const warm = (row + col) % 3 === 0;
        const v = warm ? 176 : 192;
        x.fillStyle = warm ? `rgb(${v + 12},${v - 18},${v - 34})` : `rgb(${v + 8},${v - 2},${v - 16})`;
        x.fillRect(((col * 32 + ox) % 256) + 1, row * 16 + 1, 29, 14);
      }
    }
    x.fillStyle = "rgba(18, 148, 158, 0.78)";
    x.fillRect(16, 0, 8, 256);
    x.fillRect(232, 0, 8, 256);
    for (let y = 0; y < 256; y += 32) {
      x.fillStyle = (y / 32) % 2 === 0 ? "#F4EFE6" : "#0E8A98";
      x.fillRect(0, y, 9, 31);
      x.fillRect(247, y, 9, 31);
    }
    return uploadTexture(gl, c, true);
  }

  function createGantrySignTexture(gl, line1, line2, routeBadge = "O-1") {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 128;
    const x = c.getContext("2d");
    x.fillStyle = "#0D6E48";
    x.fillRect(0, 0, 512, 128);
    x.strokeStyle = "#FFFFFF";
    x.lineWidth = 7;
    x.strokeRect(6, 6, 500, 116);
    x.fillStyle = "#1453B8";
    x.fillRect(22, 22, 82, 34);
    x.strokeStyle = "#FFFFFF";
    x.lineWidth = 2;
    x.strokeRect(22, 22, 82, 34);
    x.fillStyle = "#FFFFFF";
    x.font = "bold 18px sans-serif";
    x.textAlign = "center";
    x.fillText(routeBadge, 63, 45);
    x.font = "bold 27px sans-serif";
    x.fillText(line1, 294, 52);
    x.fillStyle = "#FDE047";
    x.font = "bold 20px sans-serif";
    x.fillText(line2, 272, 94);
    return uploadTexture(gl, c, false);
  }

  function createBuildingFacadeTexture(gl, variant) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const x = c.getContext("2d");
    const palettes = [
      ["#5C6882", "#3E475C"],
      ["#7A6356", "#544239"],
      ["#4D5F75", "#354354"],
      ["#695A72", "#483C52"]
    ];
    const [base, trim] = palettes[variant % palettes.length];
    x.fillStyle = base;
    x.fillRect(0, 0, 512, 512);

    for (let row = 0; row < 6; row++) {
      const y = row * 80 + 16;
      x.fillStyle = trim;
      x.fillRect(0, y + 62, 512, 12);

      for (let col = 0; col < 5; col++) {
        const wx = col * 96 + 24;
        x.fillStyle = "#1B2233";
        x.fillRect(wx - 3, y - 3, 62, 54);
        const seed = ((row + 1) * 31 + (col + 1) * 17 + variant * 7) % 10;
        if (seed >= 4) {
          const grad = x.createLinearGradient(wx, y, wx, y + 48);
          if (seed >= 8) {
            grad.addColorStop(0, "#A8EEFF");
            grad.addColorStop(1, "#4CB5E8");
          } else {
            grad.addColorStop(0, "#FFE099");
            grad.addColorStop(1, "#F59E28");
          }
          x.fillStyle = grad;
        } else {
          x.fillStyle = "#18243D";
        }
        x.fillRect(wx, y, 56, 48);
        x.fillStyle = "#222A3D";
        x.fillRect(wx + 26, y, 4, 48);
        x.fillRect(wx, y + 22, 56, 3);
      }
    }
    return uploadTexture(gl, c, true);
  }

  function createWheelTexture(gl, rimType) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const x = c.getContext("2d");
    x.fillStyle = "#181A20";
    x.fillRect(0, 0, 256, 256);
    x.strokeStyle = "#292D38";
    x.lineWidth = 22;
    x.beginPath();
    x.arc(128, 128, 108, 0, Math.PI * 2);
    x.stroke();
    x.strokeStyle = "#12141A";
    x.lineWidth = 2;
    x.beginPath(); x.arc(128, 128, 96, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.arc(128, 128, 118, 0, Math.PI * 2); x.stroke();

    const rimGrad = x.createRadialGradient(128, 128, 14, 128, 128, 78);
    if (rimType === "bbs") {
      rimGrad.addColorStop(0, "#E4B944"); rimGrad.addColorStop(0.75, "#C79628"); rimGrad.addColorStop(1, "#F4E29C");
    } else if (rimType === "mangels") {
      rimGrad.addColorStop(0, "#ECEFF6"); rimGrad.addColorStop(0.75, "#B6C0D2"); rimGrad.addColorStop(1, "#FFFFFF");
    } else {
      rimGrad.addColorStop(0, "#D6DCE8"); rimGrad.addColorStop(0.75, "#9BA5B8"); rimGrad.addColorStop(1, "#E5EBF5");
    }
    x.fillStyle = rimGrad;
    x.beginPath();
    x.arc(128, 128, 76, 0, Math.PI * 2);
    x.fill();

    const spokes = rimType === "bbs" ? 12 : (rimType === "mangels" ? 8 : 5);
    x.strokeStyle = "#1D212B";
    x.lineWidth = rimType === "bbs" ? 5.5 : 10.5;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      x.beginPath();
      x.moveTo(128 + Math.cos(a) * 24, 128 + Math.sin(a) * 24);
      x.lineTo(128 + Math.cos(a) * 72, 128 + Math.sin(a) * 72);
      x.stroke();
    }

    x.fillStyle = "#161922";
    x.beginPath();
    x.arc(128, 128, 21, 0, Math.PI * 2);
    x.fill();
    for (let b = 0; b < 5; b++) {
      const ba = (b / 5) * Math.PI * 2;
      x.fillStyle = "#D4DCE8";
      x.beginPath();
      x.arc(128 + Math.cos(ba) * 14, 128 + Math.sin(ba) * 14, 2.5, 0, Math.PI * 2);
      x.fill();
    }
    x.fillStyle = "#D92638";
    x.beginPath();
    x.arc(128, 128, 7, 0, Math.PI * 2);
    x.fill();

    return uploadTexture(gl, c, false);
  }

  function createCarFrontTexture(gl, variant) {
    const isPolice = variant === "police" || variant === true;
    const c = document.createElement("canvas");
    c.width = 512; c.height = 256;
    const x = c.getContext("2d");
    x.fillStyle = "#121620";
    x.fillRect(0, 0, 512, 256);

    if (variant === "serce") {
      x.fillStyle = "#10141D";
      x.fillRect(108, 42, 296, 136);
      x.strokeStyle = "#C6D0E0";
      x.lineWidth = 6;
      x.strokeRect(108, 42, 296, 136);
      x.fillStyle = "#8C99B0";
      for (let y = 58; y < 168; y += 22) x.fillRect(114, y, 284, 7);
      x.fillStyle = "#D63031";
      x.fillRect(232, 86, 48, 48);
      x.strokeStyle = "#FFFFFF";
      x.lineWidth = 4;
      x.strokeRect(232, 86, 48, 48);
      [58, 454].forEach(cx => {
        x.fillStyle = "#D0DAE8";
        x.beginPath(); x.arc(cx, 102, 46, 0, Math.PI * 2); x.fill();
        const grad = x.createRadialGradient(cx, 102, 4, cx, 102, 40);
        grad.addColorStop(0, "#FFFFFF"); grad.addColorStop(0.65, "#FFF3C4"); grad.addColorStop(1, "#B8A87A");
        x.fillStyle = grad;
        x.beginPath(); x.arc(cx, 102, 39, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#FF981A";
        x.fillRect(cx - 28, 160, 56, 22);
      });
    } else if (variant === "broadway") {
      x.fillStyle = "#0D1017";
      x.fillRect(112, 46, 288, 128);
      x.fillStyle = "#2E3545";
      x.fillRect(116, 78, 280, 14);
      x.fillRect(116, 118, 280, 14);
      x.save();
      x.translate(256, 105);
      x.rotate(Math.PI * 0.25);
      x.fillStyle = "#E4ECF8";
      x.fillRect(-18, -18, 36, 36);
      x.fillStyle = "#161B24";
      x.fillRect(-9, -9, 18, 18);
      x.restore();
      [18, 396].forEach(hx => {
        x.fillStyle = "#1F2634";
        x.fillRect(hx - 4, 38, 102, 114);
        const grad = x.createRadialGradient(hx + 47, 94, 5, hx + 47, 94, 54);
        grad.addColorStop(0, "#FFFFFF"); grad.addColorStop(0.55, "#F2F7FF"); grad.addColorStop(1, "#A8B8CC");
        x.fillStyle = grad;
        x.fillRect(hx, 42, 94, 104);
        x.fillStyle = "#FFA020";
        x.fillRect(hx, 154, 94, 24);
      });
    } else if (variant === "egea") {
      x.fillStyle = "#090C14";
      x.fillRect(102, 36, 308, 142);
      x.strokeStyle = "#DCE4F2";
      x.lineWidth = 4;
      x.strokeRect(102, 36, 308, 142);
      x.fillStyle = "#C8D3E6";
      x.fillRect(110, 98, 292, 9);
      x.fillRect(126, 62, 260, 5);
      x.fillRect(126, 138, 260, 5);
      x.fillStyle = "#B81D2B";
      x.fillRect(232, 74, 48, 54);
      x.strokeStyle = "#F5F8FF";
      x.lineWidth = 4;
      x.strokeRect(232, 74, 48, 54);
      [14, 394].forEach((hx, side) => {
        x.fillStyle = "#0F141F";
        x.fillRect(hx, 34, 104, 108);
        x.fillStyle = "#E8F8FF";
        x.fillRect(hx + 4, 38, 96, 12);
        const cx = hx + (side === 0 ? 64 : 40);
        const grad = x.createRadialGradient(cx, 88, 4, cx, 88, 30);
        grad.addColorStop(0, "#FFFFFF"); grad.addColorStop(0.5, "#C8EEFF"); grad.addColorStop(1, "#263854");
        x.fillStyle = grad;
        x.beginPath(); x.arc(cx, 88, 26, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#FF9F1C";
        x.fillRect(hx + 8, 166, 72, 22);
      });
    } else if (variant === "dogan") {
      // Doğan SLX: signature dual-slat sport grille + yellow lower fog lamps + smoked headlamps
      x.strokeStyle = "#AEB9CE";
      x.lineWidth = 6;
      x.strokeRect(110, 34, 292, 148);
      x.fillStyle = "#080B12";
      x.fillRect(114, 38, 284, 140);
      x.fillStyle = "#6F7C94";
      x.fillRect(118, 72, 276, 12);
      x.fillRect(118, 118, 276, 12);
      x.fillStyle = "#D63031";
      x.fillRect(226, 74, 60, 56);
      x.strokeStyle = "#F4F7FC";
      x.lineWidth = 5;
      x.strokeRect(226, 74, 60, 56);
      [14, 402].forEach(hx => {
        x.fillStyle = "#181E2B";
        x.fillRect(hx - 4, 28, 102, 118);
        const grad = x.createRadialGradient(hx + 46, 86, 6, hx + 46, 86, 54);
        grad.addColorStop(0, "#FFFFFF");
        grad.addColorStop(0.55, "#E8F4FF");
        grad.addColorStop(1, "#8A9BB8");
        x.fillStyle = grad;
        x.fillRect(hx, 32, 94, 108);
        x.fillStyle = "#FF9E18";
        x.fillRect(hx, 148, 94, 24);
        // Classic yellow SLX fog pods below bumper line
        x.fillStyle = "#FFD60A";
        x.fillRect(hx + 10, 188, 74, 32);
        x.strokeStyle = "#222938";
        x.lineWidth = 4;
        x.strokeRect(hx + 10, 188, 74, 32);
      });
    } else if (variant === "murat131") {
      // Murat 131: iconic 1970s retro quad round headlights + full chrome grille surround
      x.fillStyle = "#0E121B";
      x.fillRect(118, 44, 276, 134);
      x.strokeStyle = "#E4EAF5";
      x.lineWidth = 7;
      x.strokeRect(118, 44, 276, 134);
      x.fillStyle = "#9BA8BD";
      for (let y = 60; y < 170; y += 19) x.fillRect(126, y, 260, 6);
      x.fillStyle = "#B81D2B";
      x.fillRect(236, 90, 40, 40);
      x.strokeStyle = "#FFFFFF";
      x.lineWidth = 4;
      x.strokeRect(236, 90, 40, 40);
      [40, 100, 412, 472].forEach((cx, i) => {
        const rOuter = (i === 0 || i === 3) ? 31 : 25;
        x.fillStyle = "#DCE4F0";
        x.beginPath(); x.arc(cx, 108, rOuter + 5, 0, Math.PI * 2); x.fill();
        const grad = x.createRadialGradient(cx, 108, 3, cx, 108, rOuter);
        grad.addColorStop(0, "#FFFFFF"); grad.addColorStop(0.65, "#FFF0BA"); grad.addColorStop(1, "#A8986E");
        x.fillStyle = grad;
        x.beginPath(); x.arc(cx, 108, rOuter, 0, Math.PI * 2); x.fill();
      });
      [26, 434].forEach(bx => {
        x.fillStyle = "#FF981A";
        x.fillRect(bx, 168, 52, 22);
      });
    } else {
      x.strokeStyle = "#8C98B0";
      x.lineWidth = 6;
      x.strokeRect(114, 34, 284, 152);
      x.fillStyle = "#080B12";
      x.fillRect(118, 38, 276, 144);
      x.fillStyle = "#3E4759";
      for (let y = 48; y < 176; y += 18) x.fillRect(122, y, 268, 7);

      x.fillStyle = isPolice ? "#1E6BFF" : "#D63031";
      x.fillRect(228, 84, 56, 56);
      x.strokeStyle = "#F0F4FA";
      x.lineWidth = 5;
      x.strokeRect(228, 84, 56, 56);

      [16, 404].forEach(hx => {
        x.fillStyle = "#222938";
        x.fillRect(hx - 4, 30, 100, 128);
        const grad = x.createRadialGradient(hx + 46, 92, 6, hx + 46, 92, 56);
        grad.addColorStop(0, "#FFFFFF");
        grad.addColorStop(0.55, "#FFF4C8");
        grad.addColorStop(1, "#C4B488");
        x.fillStyle = grad;
        x.fillRect(hx, 34, 92, 118);
        x.strokeStyle = "#D4DCF0";
        x.lineWidth = 3;
        x.strokeRect(hx + 4, 38, 84, 110);
        x.fillStyle = "#FF981A";
        x.fillRect(hx, 162, 92, 34);
      });
    }
    return uploadTexture(gl, c, false);
  }

  function createCarRearTexture(gl, city, variant) {
    const isPolice = variant === "police" || variant === true;
    const c = document.createElement("canvas");
    c.width = 512; c.height = 256;
    const x = c.getContext("2d");
    x.fillStyle = "#181D28";
    x.fillRect(0, 0, 512, 256);

    if (variant === "egea") {
      [10, 366].forEach((tx, side) => {
        x.fillStyle = "#0F131D";
        x.fillRect(tx - 4, 28, 142, 118);
        x.fillStyle = "#FF1E38";
        x.fillRect(tx, 32, 134, 28);
        x.fillRect(tx, 108, 134, 24);
        x.fillRect(side === 0 ? tx : tx + 106, 32, 28, 100);
        x.fillStyle = "#F0F6FF";
        x.fillRect(side === 0 ? tx + 34 : tx + 6, 70, 94, 26);
      });
    } else if (variant === "broadway") {
      [14, 372].forEach((tx, side) => {
        x.fillStyle = "#10131C";
        x.fillRect(tx - 4, 36, 132, 112);
        x.fillStyle = "#D81E2E";
        x.fillRect(tx, 40, 124, 68);
        x.fillStyle = "#FF9818";
        x.fillRect(side === 0 ? tx : tx + 78, 40, 46, 36);
        x.fillStyle = "#E8EEF8";
        x.fillRect(side === 0 ? tx + 68 : tx, 112, 56, 28);
        x.fillStyle = "#161B24";
        x.fillRect(tx, 74, 124, 5);
        x.fillRect(tx, 106, 124, 5);
      });
    } else if (variant === "dogan") {
      // Doğan SLX: signature wide smoked red-black tail lamps + thin reflector bar
      x.fillStyle = "#2A0A10";
      x.fillRect(142, 42, 228, 22);
      [10, 368].forEach((tx, side) => {
        x.fillStyle = "#080A10";
        x.fillRect(tx - 4, 26, 138, 124);
        x.fillStyle = "#A41020";
        x.fillRect(tx, 32, 130, 74);
        x.fillStyle = "#2A1F24";
        x.fillRect(side === 0 ? tx : tx + 78, 32, 52, 38);
        x.fillStyle = "#D4DCE8";
        x.fillRect(side === 0 ? tx + 82 : tx, 112, 48, 30);
        x.fillStyle = "#10121A";
        x.fillRect(tx, 70, 130, 6);
        x.fillRect(tx, 106, 130, 6);
      });
    } else if (variant === "murat131") {
      // Murat 131: retro horizontal triple-pod tail lamps with chrome frames
      [16, 376].forEach((tx, side) => {
        x.fillStyle = "#DCE4F0";
        x.fillRect(tx - 5, 42, 130, 96);
        x.fillStyle = "#141822";
        x.fillRect(tx - 1, 46, 122, 88);
        x.fillStyle = "#E0222E";
        x.fillRect(tx + 4, 52, 52, 76);
        x.fillStyle = "#FF961A";
        x.fillRect(side === 0 ? tx + 60 : tx + 4, 52, 30, 76);
        x.fillStyle = "#EFF4FB";
        x.fillRect(side === 0 ? tx + 94 : tx + 38, 52, 22, 76);
      });
    } else {
      [14, 378].forEach((tx, side) => {
        x.fillStyle = "#10131C";
        x.fillRect(tx - 4, 30, 128, 120);
        x.fillStyle = "#FF2236";
        x.fillRect(tx, 34, 120, 74);
        x.fillStyle = "#FF9E18";
        x.fillRect(side === 0 ? tx : tx + 74, 34, 46, 42);
        x.fillStyle = "#E8EEF8";
        x.fillRect(side === 0 ? tx + 74 : tx, 112, 46, 32);
        x.fillStyle = "#C81424";
        x.fillRect(side === 0 ? tx : tx + 48, 112, 72, 32);
      });
    }

    x.fillStyle = "#11151E";
    x.fillRect(154, 72, 204, 88);
    x.fillStyle = "#FFFFFF";
    x.fillRect(164, 82, 184, 68);
    x.fillStyle = "#0A4D9B";
    x.fillRect(164, 82, 28, 68);
    x.fillStyle = "#FFFFFF";
    x.font = "bold 14px sans-serif";
    x.textAlign = "center";
    x.fillText("TR", 178, 130);

    const pref = city === "istanbul" ? "34" : (city === "izmir" ? "35" : "06");
    const plateTxt = isPolice ? `${pref} A 155`
      : (variant === "egea" ? `${pref} EGE 26`
      : (variant === "broadway" ? `${pref} BRD 94`
      : (variant === "serce" ? `${pref} SRC 88`
      : (variant === "dogan" ? `${pref} SLX 93`
      : (variant === "murat131" ? `${pref} M 131`
      : (city === "istanbul" ? "34 SHN 34" : (city === "izmir" ? "35 SHN 35" : "06 DRF 06")))))));

    x.fillStyle = "#111111";
    x.font = "bold 30px sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(plateTxt, 270, 118);
    return uploadTexture(gl, c, false);
  }

  function createPlateOnlyTexture(gl, city, variant) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 64;
    const x = c.getContext("2d");
    x.fillStyle = "#F4F6FA";
    x.fillRect(0, 0, 256, 64);
    x.strokeStyle = "#161B26";
    x.lineWidth = 4;
    x.strokeRect(2, 2, 252, 60);
    x.fillStyle = "#0A4D9B";
    x.fillRect(4, 4, 32, 56);
    x.fillStyle = "#FFFFFF";
    x.font = "bold 14px sans-serif";
    x.textAlign = "center";
    x.fillText("TR", 20, 48);
    const pref = city === "istanbul" ? "34" : (city === "izmir" ? "35" : "06");
    const plateTxt = variant === "police" ? `${pref} A 155`
      : (variant === "egea" ? `${pref} EGE 26`
      : (variant === "broadway" ? `${pref} BRD 94`
      : (variant === "serce" ? `${pref} SRC 88`
      : (variant === "dogan" ? `${pref} SLX 93`
      : (variant === "murat131" ? `${pref} M 131`
      : (city === "istanbul" ? "34 SHN 34" : (city === "izmir" ? "35 SHN 35" : "06 DRF 06")))))));
    x.fillStyle = "#101218";
    x.font = "900 30px sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(plateTxt, 144, 34);
    return uploadTexture(gl, c, false);
  }

  function createCarShadowAOTexture(gl) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 512;
    const x = c.getContext("2d");
    x.clearRect(0, 0, 256, 512);
    x.save();
    x.translate(128, 256);
    x.scale(0.95, 1.92);
    const bodyGrad = x.createRadialGradient(0, 0, 28, 0, 0, 128);
    bodyGrad.addColorStop(0.0, "rgba(4, 7, 14, 0.86)");
    bodyGrad.addColorStop(0.58, "rgba(5, 9, 18, 0.62)");
    bodyGrad.addColorStop(0.84, "rgba(6, 10, 20, 0.22)");
    bodyGrad.addColorStop(1.0, "rgba(6, 10, 20, 0.0)");
    x.fillStyle = bodyGrad;
    x.beginPath();
    x.arc(0, 0, 128, 0, Math.PI * 2);
    x.fill();
    x.restore();
    [[54, 118], [202, 118], [54, 392], [202, 392]].forEach(([tx, ty]) => {
      x.save();
      x.translate(tx, ty);
      x.scale(0.8, 1.45);
      const tGrad = x.createRadialGradient(0, 0, 4, 0, 0, 32);
      tGrad.addColorStop(0.0, "rgba(2, 4, 8, 0.92)");
      tGrad.addColorStop(0.6, "rgba(3, 5, 10, 0.45)");
      tGrad.addColorStop(1.0, "rgba(3, 5, 10, 0.0)");
      x.fillStyle = tGrad;
      x.beginPath();
      x.arc(0, 0, 32, 0, Math.PI * 2);
      x.fill();
      x.restore();
    });
    return uploadTexture(gl, c, false);
  }

  function createTireTreadTexture(gl) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const x = c.getContext("2d");
    x.fillStyle = "#1B1E26";
    x.fillRect(0, 0, 256, 256);
    for (let r = 118; r >= 68; r -= 5) {
      x.strokeStyle = r > 106 ? "#14171D" : (r % 2 === 0 ? "#242833" : "#181B22");
      x.lineWidth = r > 106 ? 4 : 2;
      x.beginPath();
      x.arc(128, 128, r, 0, Math.PI * 2);
      x.stroke();
    }
    x.strokeStyle = "#101218";
    x.lineWidth = 3.2;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      x.beginPath();
      x.moveTo(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102);
      x.lineTo(128 + Math.cos(a + 0.05) * 124, 128 + Math.sin(a + 0.05) * 124);
      x.stroke();
    }
    return uploadTexture(gl, c, false);
  }

  function createBrakeRotorTexture(gl) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(128, 128, 22, 128, 128, 124);
    g.addColorStop(0, "#4A5260");
    g.addColorStop(0.45, "#8E98A8");
    g.addColorStop(0.85, "#B0BACB");
    g.addColorStop(1, "#555E6E");
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    for (let r = 46; r <= 116; r += 8) {
      x.strokeStyle = r % 16 === 0 ? "rgba(30,36,46,0.38)" : "rgba(255,255,255,0.22)";
      x.lineWidth = 1.5;
      x.beginPath();
      x.arc(128, 128, r, 0, Math.PI * 2);
      x.stroke();
    }
    x.fillStyle = "rgba(18, 22, 30, 0.72)";
    for (let s = 0; s < 12; s++) {
      const a = (s / 12) * Math.PI * 2;
      for (let d = 0; d < 3; d++) {
        const rad = 64 + d * 19;
        const da = a + d * 0.10;
        x.beginPath();
        x.arc(128 + Math.cos(da) * rad, 128 + Math.sin(da) * rad, 2.8, 0, Math.PI * 2);
        x.fill();
      }
    }
    return uploadTexture(gl, c, false);
  }

  function createGrilleMeshTexture(gl) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const x = c.getContext("2d");
    x.fillStyle = "#10141C";
    x.fillRect(0, 0, 128, 128);
    x.strokeStyle = "#2A3242";
    x.lineWidth = 2.5;
    for (let y = 0; y < 128; y += 16) {
      for (let xx = 0; xx < 128; xx += 16) {
        const ox = ((y / 16) % 2) * 8;
        x.strokeRect(xx + ox - 4, y + 2, 12, 10);
      }
    }
    return uploadTexture(gl, c, true);
  }

  function createInteriorClothTexture(gl) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const x = c.getContext("2d");
    x.fillStyle = "#222732";
    x.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 4) {
      x.fillStyle = y % 8 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.14)";
      x.fillRect(0, y, 128, 2);
    }
    for (let xx = 0; xx < 128; xx += 8) {
      x.fillStyle = "rgba(255,255,255,0.025)";
      x.fillRect(xx, 0, 2, 128);
    }
    return uploadTexture(gl, c, true);
  }

  function createGlowTexture(gl, r, g, b, innerAlpha = 0.75) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const x = c.getContext("2d");
    const grad = x.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, `rgba(${r},${g},${b},${innerAlpha})`);
    grad.addColorStop(0.42, `rgba(${r},${g},${b},${innerAlpha * 0.45})`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = grad;
    x.fillRect(0, 0, 128, 128);
    return uploadTexture(gl, c, false);
  }

  function createSignTexture(gl, text, style, isShop = false) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 96;
    const x = c.getContext("2d");
    if (isShop) {
      x.fillStyle = "#121A32";
      x.fillRect(0, 0, 256, 96);
      x.strokeStyle = style === "ankara" ? "#FF9F1C" : (style === "izmir" ? "#14B8A6" : "#00E5FF");
      x.lineWidth = 7;
      x.strokeRect(4, 4, 248, 88);
      x.fillStyle = "#FFF4D6";
      x.font = "bold 28px sans-serif";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(text, 128, 48);
    } else {
      x.fillStyle = style === "ankara" ? "#0A4D9B" : (style === "izmir" ? "#0E7490" : "#C81E2B");
      x.fillRect(0, 0, 256, 96);
      x.strokeStyle = "#FFFFFF";
      x.lineWidth = 6;
      x.strokeRect(5, 5, 246, 86);
      x.fillStyle = "#FFFFFF";
      x.font = "bold 24px sans-serif";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(text, 128, 48);
    }
    return uploadTexture(gl, c, false);
  }

  function createStickerTexture(gl, text) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 64;
    const x = c.getContext("2d");
    x.clearRect(0, 0, 256, 64);
    x.fillStyle = "rgba(255,255,255,0.95)";
    x.font = "bold 24px sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(text, 128, 32);
    return uploadTexture(gl, c, false);
  }

  function createCockpitDashTexture(gl, modern = false) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 160;
    const x = c.getContext("2d");
    x.fillStyle = modern ? "#0B111B" : "#141822";
    x.fillRect(0, 0, 512, 160);
    x.strokeStyle = modern ? "#00B4D8" : "#3A4458";
    x.lineWidth = 5;
    x.strokeRect(6, 6, 500, 148);

    const dials = [
      { cx: 136, label: "DEVİR", sub: "x1000", ring: modern ? "#00E5FF" : "#4ADE80", ticks: 8, redStart: 6 },
      { cx: 286, label: "KM/H", sub: "0-220", ring: modern ? "#38BDF8" : "#F59E0B", ticks: 11, redStart: 9 }
    ];
    dials.forEach((d) => {
      x.fillStyle = "#060B15";
      x.beginPath();
      x.arc(d.cx, 82, 55, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = d.ring;
      x.lineWidth = 3.2;
      x.stroke();

      const startA = Math.PI * 0.75;
      const sweepA = Math.PI * 1.5;
      for (let t = 0; t <= d.ticks; t++) {
        const a = startA + (t / d.ticks) * sweepA;
        const isRed = t >= d.redStart;
        x.strokeStyle = isRed ? "#FF3B4E" : (modern ? "#CAF0F8" : "#E2E8F0");
        x.lineWidth = t % 2 === 0 ? 2.8 : 1.6;
        x.beginPath();
        x.moveTo(d.cx + Math.cos(a) * 35, 82 + Math.sin(a) * 35);
        x.lineTo(d.cx + Math.cos(a) * 48, 82 + Math.sin(a) * 48);
        x.stroke();
      }
      x.fillStyle = modern ? "#90E0EF" : "#CBD5E1";
      x.font = "bold 10px sans-serif";
      x.textAlign = "center";
      x.fillText(d.label, d.cx, 112);
      x.fillStyle = "rgba(255,255,255,0.45)";
      x.font = "9px monospace";
      x.fillText(d.sub, d.cx, 123);
    });

    x.fillStyle = "#0B101A";
    x.fillRect(374, 24, 122, 112);
    x.strokeStyle = modern ? "#00E5FF" : "#475569";
    x.lineWidth = 2;
    x.strokeRect(374, 24, 122, 112);
    x.fillStyle = modern ? "#00E5FF" : "#FF9F1C";
    x.font = "bold 12px monospace";
    x.textAlign = "center";
    x.fillText(modern ? "EGEA SPORT" : "TOFAŞ S", 435, 44);
    x.fillStyle = "#64748B";
    x.font = "bold 10px sans-serif";
    x.fillText("VİTES • DEVİR", 435, 124);
    return uploadTexture(gl, c, false);
  }

  function createWhite1x1Texture(gl) {
    const wc = document.createElement("canvas");
    wc.width = 2; wc.height = 2;
    const wx = wc.getContext("2d");
    wx.fillStyle = "#FFFFFF";
    wx.fillRect(0, 0, 2, 2);
    return uploadTexture(gl, wc, false);
  }

  function createTextureSuite(gl) {
    const textures = {
      pbrDetail: createDetailNoiseTexture(gl),
      asphalt: createAsphaltTexture(gl, false, false),
      asphaltPrimary: createAsphaltTexture(gl, false, true),
      cobble: createAsphaltTexture(gl, true, false),
      intersection: createIntersectionTexture(gl),
      sidewalk: createSidewalkTexture(gl),
      istanbulAsphalt: createIstanbulAsphaltTexture(gl, false, false),
      istanbulAsphaltPrimary: createIstanbulAsphaltTexture(gl, false, true),
      istanbulTramCobble: createIstanbulAsphaltTexture(gl, true, false),
      istanbulIntersection: createIstanbulIntersectionTexture(gl),
      istanbulSidewalk: createIstanbulSidewalkTexture(gl),
      izmirAsphaltPrimary: createIzmirAsphaltTexture(gl, true),
      izmirAsphalt: createIzmirAsphaltTexture(gl, false),
      izmirSidewalk: createIzmirSidewalkTexture(gl),
      policeBarricade: createPoliceBarricadeTexture(gl),
      cityGantries: {
        istanbul: [
          createGantrySignTexture(gl, "15 TEMMUZ KÖPRÜSÜ", "BEŞİKTAŞ  •  ZİNCİRLİKUYU", "O-1"),
          createGantrySignTexture(gl, "TAKSİM  •  GALATA", "KARAKÖY  •  KABATAŞ", "O-1"),
          createGantrySignTexture(gl, "KADIKÖY  •  BAĞDAT", "MODA  •  BOSTANCI", "O-1"),
          createGantrySignTexture(gl, "AVRUPA  <->  ANADOLU", "FSM KÖPRÜSÜ  •  TEM", "O-2")
        ],
        ankara: [
          createGantrySignTexture(gl, "KIZILAY  •  ÇANKAYA", "ATATÜRK BULVARI  •  TUNALI", "O-20"),
          createGantrySignTexture(gl, "ULUS  •  SIHHİYE", "ANITKABİR  •  KALE", "O-20"),
          createGantrySignTexture(gl, "ESKİŞEHİR YOLU", "BAHÇELİEVLER  •  DİKMEN", "D-200")
        ],
        izmir: [
          createGantrySignTexture(gl, "KONAK  •  ALSANCAK", "KORDON BOYU  •  SAAT KULESİ", "O-30"),
          createGantrySignTexture(gl, "KARŞIYAKA  •  BAYRAKLI", "PASAPORT  •  CUMHURİYET", "O-30"),
          createGantrySignTexture(gl, "ÜÇKUYULAR  •  GÖZTEPE", "SAHİL BULVARI  •  ÇEŞME", "O-32")
        ]
      },
      facades: (window.CityBuilder && window.CityBuilder.createFacadeTextures)
        ? window.CityBuilder.createFacadeTextures((cv, rep) => uploadTexture(gl, cv, rep))
        : [
            createBuildingFacadeTexture(gl, 0),
            createBuildingFacadeTexture(gl, 1),
            createBuildingFacadeTexture(gl, 2),
            createBuildingFacadeTexture(gl, 3)
          ],
      wheels: {
        cms40: createWheelTexture(gl, "cms40"),
        mangels: createWheelTexture(gl, "mangels"),
        bbs: createWheelTexture(gl, "bbs")
      },
      carFront: createCarFrontTexture(gl, "sahin"),
      doganFront: createCarFrontTexture(gl, "dogan"),
      murat131Front: createCarFrontTexture(gl, "murat131"),
      serceFront: createCarFrontTexture(gl, "serce"),
      broadwayFront: createCarFrontTexture(gl, "broadway"),
      egeaFront: createCarFrontTexture(gl, "egea"),
      policeFront: createCarFrontTexture(gl, "police"),
      carRear: createCarRearTexture(gl, "ankara", "sahin"),
      doganRear: createCarRearTexture(gl, "ankara", "dogan"),
      murat131Rear: createCarRearTexture(gl, "ankara", "murat131"),
      serceRear: createCarRearTexture(gl, "ankara", "serce"),
      broadwayRear: createCarRearTexture(gl, "ankara", "broadway"),
      egeaRear: createCarRearTexture(gl, "ankara", "egea"),
      policeRear: createCarRearTexture(gl, "ankara", "police"),
      trPlates: {
        sahin: createPlateOnlyTexture(gl, "ankara", "sahin"),
        dogan: createPlateOnlyTexture(gl, "ankara", "dogan"),
        murat131: createPlateOnlyTexture(gl, "ankara", "murat131"),
        serce: createPlateOnlyTexture(gl, "ankara", "serce"),
        broadway: createPlateOnlyTexture(gl, "ankara", "broadway"),
        egea: createPlateOnlyTexture(gl, "ankara", "egea"),
        police: createPlateOnlyTexture(gl, "ankara", "police")
      },
      carShadowAO: createCarShadowAOTexture(gl),
      tireTread: createTireTreadTexture(gl),
      brakeRotor: createBrakeRotorTexture(gl),
      grilleMesh: createGrilleMeshTexture(gl),
      interiorCloth: createInteriorClothTexture(gl),
      policeDoor: createSignTexture(gl, "POLİS", "ankara", false),
      cockpitDash: createCockpitDashTexture(gl, false),
      cockpitDashModern: createCockpitDashTexture(gl, true),
      white1x1: createWhite1x1Texture(gl)
    };
    textures.gantries = textures.cityGantries.istanbul;
    return textures;
  }

  return {
    uploadTexture,
    createDetailNoiseTexture,
    createTextureSuite,
    createCarRearTexture,
    createPlateOnlyTexture,
    createSignTexture,
    createStickerTexture,
    createGlowTexture
  };
})();
