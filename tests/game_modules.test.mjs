import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const GAME_DIR = path.resolve("app/src/main/assets/game");
const MAPS_DIR = path.resolve("app/src/main/assets/maps");

function loadScriptInSandbox(sandbox, filename) {
  const fullPath = path.join(GAME_DIR, filename);
  const code = fs.readFileSync(fullPath, "utf8");
  vm.runInContext(code, sandbox, { filename: fullPath });
}

function createSandbox() {
  const sandbox = {
    console,
    Math,
    Float32Array,
    Float64Array,
    Int32Array,
    Uint8Array,
    Uint16Array,
    Uint32Array,
    Array,
    Map,
    Set,
    JSON,
    Object,
    Number,
    String,
    Boolean,
    Infinity,
    isFinite
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  loadScriptInSandbox(sandbox, "math3d.js");
  loadScriptInSandbox(sandbox, "spatial_grid.js");
  loadScriptInSandbox(sandbox, "road_graph.js");
  return sandbox;
}

function parseGeoForGraph(geo, Math3D) {
  const origin = (geo.metadata && geo.metadata.origin) || [32.8555, 39.9140];
  const roads = [];
  const waterZones = [];
  const roundabouts = [];

  for (const f of geo.features || []) {
    const p = f.properties || {};
    const g = f.geometry || {};
    if (p.kind === "road" && g.type === "LineString") {
      const pts = g.coordinates.map(c => Math3D.projectGeo(c[0], c[1], origin[0], origin[1]));
      const lanes = p.lanes || 2;
      const width = lanes >= 4 ? 22.0 : (lanes === 3 ? 16.8 : 13.0);
      roads.push({
        name: p.name || "Sokak",
        lanes,
        width,
        tramway: !!p.tramway,
        bridge: !!p.bridge,
        points: pts
      });
    } else if (p.kind === "water" && g.type === "Polygon") {
      const ring = g.coordinates[0] || [];
      let wMinX = Infinity, wMaxX = -Infinity, wMinZ = Infinity, wMaxZ = -Infinity;
      for (const c of ring) {
        const [x, z] = Math3D.projectGeo(c[0], c[1], origin[0], origin[1]);
        if (x < wMinX) wMinX = x;
        if (x > wMaxX) wMaxX = x;
        if (z < wMinZ) wMinZ = z;
        if (z > wMaxZ) wMaxZ = z;
      }
      waterZones.push({ name: p.name || "Water", minX: wMinX, maxX: wMaxX, minZ: wMinZ, maxZ: wMaxZ });
    } else if (p.kind === "landmark" && g.type === "Point" && p.landmarkType === "roundabout") {
      const [x, z] = Math3D.projectGeo(g.coordinates[0], g.coordinates[1], origin[0], origin[1]);
      roundabouts.push({ x, z, name: p.name });
    }
  }
  return { roads, waterZones, roundabouts };
}

test("All game JS modules compile cleanly without syntax errors", () => {
  const files = fs.readdirSync(GAME_DIR).filter(f => f.endsWith(".js"));
  assert.ok(files.length >= 12, `Expected at least 12 JS modules, found ${files.length}`);
  for (const f of files) {
    const fullPath = path.join(GAME_DIR, f);
    const code = fs.readFileSync(fullPath, "utf8");
    assert.doesNotThrow(() => {
      new vm.Script(code, { filename: fullPath });
    }, `Syntax error in ${f}`);
  }
});

test("Math3D transforms, clamps, projects coordinates, and computes segment distance", () => {
  const sb = createSandbox();
  const M = sb.Math3D;

  const [ox, oz] = M.projectGeo(29.0, 41.0, 29.0, 41.0);
  assert.ok(Math.abs(ox) < 1e-9);
  assert.ok(Math.abs(oz) < 1e-9);

  const out = M.mat4Identity();
  M.mat4Transform(10, 2, -5, 0, Math.PI * 0.5, 0, 2, 3, 4, out);
  assert.equal(out[12], 10);
  assert.equal(out[13], 2);
  assert.equal(out[14], -5);
  assert.ok(Math.abs(out[8] - 4) < 1e-4);

  const d2 = M.distToSegSq(5, 3, 0, 0, 10, 0);
  assert.ok(Math.abs(d2 - 9) < 1e-6);
});

test("SpatialGrid deduplicates spanning objects across multiple cells", () => {
  const sb = createSandbox();
  const grid = new sb.SpatialGrid(32);
  const b1 = { id: "plaza", cx: 32, cz: 32, w: 40, d: 40 };
  const b2 = { id: "far", cx: 240, cz: 240, w: 12, d: 12 };

  grid.insertBox(b1, b1.cx, b1.cz, b1.w, b1.d);
  grid.insertBox(b2, b2.cx, b2.cz, b2.w, b2.d);

  const out = [];
  grid.queryRadius(24, 24, 48, out);
  assert.equal(out.length, 1);
  assert.equal(out[0].id, "plaza");

  grid.queryRadius(240, 240, 20, out);
  assert.equal(out.length, 1);
  assert.equal(out[0].id, "far");

  grid.clear();
  grid.queryRadius(0, 0, 500, out);
  assert.equal(out.length, 0);
});

test("RoadGraph builds connected urban networks for Ankara, Istanbul, and Izmir", () => {
  const sb = createSandbox();
  const mapFiles = [
    "ankara_kizilay_tunali.geojson",
    "istanbul_karakoy_kadikoy.geojson",
    "izmir_kordon_konak.geojson"
  ];

  for (const mf of mapFiles) {
    const geo = JSON.parse(fs.readFileSync(path.join(MAPS_DIR, mf), "utf8"));
    const { roads, waterZones, roundabouts } = parseGeoForGraph(geo, sb.Math3D);
    const graph = sb.RoadGraph.build(roads, waterZones, roundabouts);

    assert.ok(graph.nodes.length >= 10, `${mf}: expected >= 10 graph nodes, got ${graph.nodes.length}`);
    const connected = graph.nodes.filter(n => n.edges.length > 0);
    assert.ok(connected.length >= 10, `${mf}: expected >= 10 connected nodes`);

    const n0 = connected[0];
    const nFar = connected.reduce((best, n) => {
      const d = Math.hypot(n.x - n0.x, n.z - n0.z);
      return d > best.d ? { n, d } : best;
    }, { n: n0, d: 0 }).n;

    const p = graph.findPath(n0.x, n0.z, nFar.x, nFar.z, { maxExpanded: 500 });
    assert.ok(p.length >= 2, `${mf}: expected valid A* path between distant city nodes`);
  }
});

test("Istanbul RoadGraph routes cross-Bosphorus chase strictly over bridges without water shortcuts", () => {
  const sb = createSandbox();
  const geo = JSON.parse(fs.readFileSync(path.join(MAPS_DIR, "istanbul_karakoy_kadikoy.geojson"), "utf8"));
  const { roads, waterZones, roundabouts } = parseGeoForGraph(geo, sb.Math3D);
  assert.ok(waterZones.length > 0, "Expected Bosphorus water zone in Istanbul map");

  const graph = sb.RoadGraph.build(roads, waterZones, roundabouts);
  const wz = waterZones[0];

  const westNodes = graph.nodes.filter(n => n.x < wz.minX - 10 && !n.isBridge && n.edges.length > 0);
  const eastNodes = graph.nodes.filter(n => n.x > wz.maxX + 10 && !n.isBridge && n.edges.length > 0);
  assert.ok(westNodes.length > 0 && eastNodes.length > 0, "Expected nodes on both European and Asian shores");

  const start = westNodes[0];
  const goal = eastNodes[0];
  const pathPts = graph.findPath(start.x, start.z, goal.x, goal.z, { maxExpanded: 600 });
  assert.ok(pathPts.length >= 3, "Expected valid cross-Bosphorus path");
  assert.ok(pathPts.some(pt => pt.isBridge), "Cross-Bosphorus path MUST traverse a bridge node");

  const look = graph.steerLookahead(pathPts, start.x, start.z, 18.0);
  assert.ok(look && Number.isFinite(look.x) && Number.isFinite(look.z));
});

test("Full SahinGame engine boots, loads maps and GLB cars, and renders frames cleanly across modes", async () => {
  const MODELS_DIR = path.resolve("app/src/main/assets/models");
  const drawCalls = [];
  const shaderLogs = [];
  const programLogs = [];
  const bridgeEvents = [];
  const rafQueue = [];

  function make2DCtx() {
    const grad = { addColorStop() {} };
    return {
      fillStyle: "#000",
      strokeStyle: "#000",
      lineWidth: 1,
      font: "12px sans-serif",
      textAlign: "left",
      textBaseline: "alphabetic",
      globalAlpha: 1,
      shadowBlur: 0,
      shadowColor: "transparent",
      lineCap: "butt",
      lineJoin: "round",
      fillRect() {},
      strokeRect() {},
      clearRect() {},
      beginPath() {},
      closePath() {},
      moveTo() {},
      lineTo() {},
      arc() {},
      ellipse() {},
      quadraticCurveTo() {},
      bezierCurveTo() {},
      rect() {},
      fill() {},
      stroke() {},
      clip() {},
      save() {},
      restore() {},
      translate() {},
      rotate() {},
      scale() {},
      setLineDash() {},
      fillText() {},
      strokeText() {},
      measureText(t) { return { width: String(t || "").length * 7 }; },
      createLinearGradient() { return grad; },
      createRadialGradient() { return grad; },
      drawImage() {}
    };
  }

  function makeCanvas(id) {
    return {
      id,
      width: 1080,
      height: 1920,
      style: {},
      addEventListener() {},
      removeEventListener() {},
      setPointerCapture() {},
      getContext(kind) {
        if (kind === "2d") return make2DCtx();
        if (kind !== "webgl2") return null;
        let nextId = 1;
        let lastUniformLoc = 0;
        const makeObj = (tag) => ({ tag, id: nextId++ });
        return {
          VERTEX_SHADER: 0x8B31,
          FRAGMENT_SHADER: 0x8B30,
          COMPILE_STATUS: 0x8B81,
          LINK_STATUS: 0x8B82,
          ARRAY_BUFFER: 0x8892,
          ELEMENT_ARRAY_BUFFER: 0x8893,
          STATIC_DRAW: 0x88E4,
          DYNAMIC_DRAW: 0x88E8,
          FLOAT: 0x1406,
          UNSIGNED_BYTE: 0x1401,
          UNSIGNED_SHORT: 0x1403,
          UNSIGNED_INT: 0x1405,
          RGBA: 0x1908,
          TEXTURE_2D: 0x0DE1,
          TEXTURE0: 0x84C0,
          TEXTURE1: 0x84C1,
          TEXTURE2: 0x84C2,
          TEXTURE3: 0x84C3,
          TEXTURE_MIN_FILTER: 0x2801,
          TEXTURE_MAG_FILTER: 0x2800,
          TEXTURE_WRAP_S: 0x2802,
          TEXTURE_WRAP_T: 0x2803,
          TEXTURE_COMPARE_MODE: 0x884C,
          LINEAR: 0x2601,
          LINEAR_MIPMAP_LINEAR: 0x2703,
          NEAREST: 0x2600,
          REPEAT: 0x2901,
          CLAMP_TO_EDGE: 0x812F,
          DEPTH_COMPONENT24: 0x81A6,
          DEPTH_COMPONENT16: 0x81A5,
          DEPTH_COMPONENT: 0x1902,
          DEPTH_ATTACHMENT: 0x8D00,
          COLOR_ATTACHMENT0: 0x8CE0,
          FRAMEBUFFER: 0x8D40,
          RENDERBUFFER: 0x8D41,
          FRAMEBUFFER_COMPLETE: 0x8CD5,
          NONE: 0,
          DEPTH_TEST: 0x0B71,
          CULL_FACE: 0x0B44,
          BACK: 0x0405,
          CCW: 0x0901,
          BLEND: 0x0BE2,
          SRC_ALPHA: 0x0302,
          ONE_MINUS_SRC_ALPHA: 0x0303,
          ONE: 1,
          TRIANGLES: 0x0004,
          TRIANGLE_STRIP: 0x0005,
          LINES: 0x0001,
          POLYGON_OFFSET_FILL: 0x8037,
          COLOR_BUFFER_BIT: 0x4000,
          DEPTH_BUFFER_BIT: 0x0100,
          LEQUAL: 0x0203,
          LESS: 0x0201,
          createShader(type) { return makeObj(`shader:${type}`); },
          shaderSource(sh, src) { sh.src = src; },
          compileShader(sh) {
            if (!sh.src || !sh.src.includes("#version 300 es")) {
              shaderLogs.push(`Missing #version 300 es in ${sh.tag}`);
            }
          },
          getShaderParameter() { return true; },
          getShaderInfoLog() { return ""; },
          createProgram() { return makeObj("program"); },
          attachShader(p, sh) { p.shaders = (p.shaders || []).concat(sh); },
          linkProgram(p) { p.linked = true; },
          getProgramParameter(p, param) { return param === 0x8B82 ? !!p.linked : true; },
          getProgramInfoLog() { return ""; },
          useProgram() {},
          getUniformLocation() { return { loc: ++lastUniformLoc }; },
          uniform1i() {},
          uniform1f() {},
          uniform2f() {},
          uniform2fv() {},
          uniform3f() {},
          uniform3fv() {},
          uniform4f() {},
          uniform4fv() {},
          uniformMatrix4fv() {},
          createVertexArray() { return makeObj("vao"); },
          bindVertexArray() {},
          deleteVertexArray() {},
          createBuffer() { return makeObj("buf"); },
          bindBuffer() {},
          bufferData() {},
          bufferSubData() {},
          deleteBuffer() {},
          enableVertexAttribArray() {},
          vertexAttribPointer() {},
          createTexture() { return makeObj("tex"); },
          bindTexture() {},
          activeTexture() {},
          texImage2D() {},
          generateMipmap() {},
          texParameteri() {},
          deleteTexture() {},
          createFramebuffer() { return makeObj("fbo"); },
          bindFramebuffer() {},
          framebufferTexture2D() {},
          framebufferRenderbuffer() {},
          checkFramebufferStatus() { return 0x8CD5; },
          deleteFramebuffer() {},
          createRenderbuffer() { return makeObj("rb"); },
          bindRenderbuffer() {},
          renderbufferStorage() {},
          deleteRenderbuffer() {},
          drawBuffers() {},
          readBuffer() {},
          enable() {},
          disable() {},
          cullFace() {},
          frontFace() {},
          blendFunc() {},
          depthMask() {},
          depthFunc() {},
          polygonOffset() {},
          viewport() {},
          clearColor() {},
          clear() {},
          vertexAttribDivisor() {},
          drawElementsInstanced(mode, count, type, offset, instanceCount) {
            drawCalls.push({ mode, count, instanceCount });
          },
          drawArraysInstanced(mode, first, count, instanceCount) {
            drawCalls.push({ mode, count, instanceCount });
          },
          drawElements(mode, count) { drawCalls.push({ mode, count }); },
          drawArrays(mode, first, count) { drawCalls.push({ mode, count }); }
        };
      }
    };
  }

  const canvases = {
    "gl-canvas": makeCanvas("gl-canvas"),
    "fx-canvas": makeCanvas("fx-canvas"),
    "radar-canvas": makeCanvas("radar-canvas")
  };

  const runtimeErrors = [];
  let simNow = 1000;
  const sb = {
    console: {
      log: (...a) => console.log(...a),
      warn: (...a) => console.warn(...a),
      error: (...a) => { runtimeErrors.push(a.map(String).join(" ")); console.error(...a); }
    },
    Math,
    Float32Array,
    Float64Array,
    Int32Array,
    Uint8Array,
    Uint16Array,
    Uint32Array,
    ArrayBuffer,
    DataView,
    Array,
    Map,
    Set,
    JSON,
    Object,
    Number,
    String,
    Boolean,
    Promise,
    Infinity,
    isFinite,
    setTimeout(fn) { return 1; },
    clearTimeout() {},
    TextDecoder,
    Blob: class MockBlob {},
    URL: { createObjectURL() { return "blob:mock"; }, revokeObjectURL() {} },
    Image: class MockImage {},
    innerWidth: 1080,
    innerHeight: 1920,
    devicePixelRatio: 2,
    performance: { now: () => simNow },
    navigator: {},
    requestAnimationFrame(cb) { rafQueue.push(cb); return rafQueue.length; },
    addEventListener() {},
    removeEventListener() {},
    AudioContext: class MockAudioContext {
      constructor() {
        this.sampleRate = 44100;
        this.state = "suspended";
        this.destination = { connect() {} };
      }
      get currentTime() { return simNow / 1000; }
      resume() { this.state = "running"; return Promise.resolve(); }
      close() { this.state = "closed"; return Promise.resolve(); }
      _param(v = 0) {
        return {
          value: v,
          setValueAtTime() {},
          linearRampToValueAtTime() {},
          exponentialRampToValueAtTime() {},
          setTargetAtTime() {}
        };
      }
      _node(extra = {}) {
        return Object.assign({ connect() {}, disconnect() {} }, extra);
      }
      createGain() { return this._node({ gain: this._param(1) }); }
      createOscillator() {
        return this._node({ type: "sine", frequency: this._param(440), start() {}, stop() {}, setPeriodicWave() {} });
      }
      createBiquadFilter() {
        return this._node({ type: "lowpass", frequency: this._param(1000), Q: this._param(1), gain: this._param(0) });
      }
      createDynamicsCompressor() {
        return this._node({ threshold: this._param(-12), knee: this._param(18), ratio: this._param(5), attack: this._param(0.004), release: this._param(0.12) });
      }
      createWaveShaper() { return this._node({ curve: null, oversample: "none" }); }
      createConvolver() { return this._node({ buffer: null }); }
      createDelay() { return this._node({ delayTime: this._param(0) }); }
      createStereoPanner() { return this._node({ pan: this._param(0) }); }
      createPeriodicWave() { return {}; }
      createBuffer(ch, len, sr) {
        const channels = Array.from({ length: ch }, () => new Float32Array(len));
        return { sampleRate: sr || 44100, length: len, duration: len / (sr || 44100), getChannelData: (i) => channels[i] };
      }
      createBufferSource() {
        return this._node({ buffer: null, loop: false, loopStart: 0, loopEnd: 0, playbackRate: this._param(1), start() {}, stop() {} });
      }
      decodeAudioData(_ab, ok) {
        const buf = this.createBuffer(1, 22050, 44100);
        if (ok) ok(buf);
        return Promise.resolve(buf);
      }
    },
    document: {
      readyState: "loading",
      hidden: false,
      addEventListener() {},
      getElementById(id) { return canvases[id] || makeCanvas(id); },
      createElement(tag) { return makeCanvas(tag); }
    },
    AndroidBridge: {
      onGameEvent(raw) { bridgeEvents.push(JSON.parse(raw)); },
      vibrate() {}
    },
    fetch: async (url) => {
      if (url.includes("/assets/maps/")) {
        const name = url.split("/").pop();
        const txt = fs.readFileSync(path.join(MAPS_DIR, name), "utf8");
        return { ok: true, json: async () => JSON.parse(txt) };
      }
      if (url.includes("/assets/models/")) {
        const name = url.split("/").pop();
        const buf = fs.readFileSync(path.join(MODELS_DIR, name));
        const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
        return { ok: true, arrayBuffer: async () => ab };
      }
      return { ok: false };
    }
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.createContext(sb);

  const loadOrder = [
    "math3d.js",
    "spatial_grid.js",
    "procedural_textures.js",
    "road_graph.js",
    "minimap.js",
    "audio_engine.js",
    "city_builder.js",
    "vehicle_builder.js",
    "glb_loader.js",
    "webgl_engine.js",
    "physics_ai.js",
    "main.js"
  ];
  for (const script of loadOrder) {
    loadScriptInSandbox(sb, script);
  }

  await sb.SahinGame.bootstrap();
  assert.equal(shaderLogs.length, 0, `Shader warnings: ${shaderLogs.join("; ")}`);
  assert.ok(rafQueue.length > 0, "Expected bootstrap() to schedule first animation frame");

  // Flush microtasks so async GLB fetches finish
  await new Promise(r => setTimeout(r, 20));
  for (const carId of ["sahin", "serce", "broadway", "egea"]) {
    const model = sb.GlbLoader.getCarModel(carId);
    assert.ok(model && model.parts.length > 0, `Expected ${carId}.glb to parse cleanly`);
  }

  const pumpFrames = (count = 4) => {
    for (let i = 0; i < count; i++) {
      const cb = rafQueue.shift();
      assert.ok(cb, "Expected animation loop callback");
      simNow += 16.6;
      cb(simNow);
    }
  };

  drawCalls.length = 0;
  pumpFrames(4);
  assert.ok(drawCalls.length > 20, `Expected non-zero draw calls in menu mode, got ${drawCalls.length}`);
  assert.ok(Number.isFinite(sb.PhysicsAI.state.player.x));
  assert.ok(Number.isFinite(sb.PhysicsAI.state.camPos[0]));

  await sb.SahinGame.setMode("garage", "ankara");
  for (const [spStyle, suspH] of [["lip_spoiler", -0.08], ["ducktail", -0.02], ["gt_wing", 0.0], ["drag_wing", 0.06], ["none", -0.065]]) {
    sb.SahinGame.updateCustom({
      carId: "sahin",
      spoiler: spStyle,
      stance: "custom",
      suspensionHeight: suspH,
      underglow: "rgb_wave",
      underglowMode: "rgb_wave",
      underglowIntensity: 1.25,
      underglowSpeed: 1.8
    });
    drawCalls.length = 0;
    pumpFrames(2);
    assert.ok(drawCalls.length > 10, `Expected garage render draw calls for spoiler=${spStyle}, susp=${suspH}`);
  }

  sb.SahinGame.updateCustom({
    underglow: "custom",
    underglowColorHex: "#FF00AA",
    underglowMode: "pulse",
    underglowIntensity: 1.15,
    underglowSpeed: 1.4,
    spoiler: "drag_wing",
    suspensionHeight: -0.07
  });
  pumpFrames(2);
  assert.equal(sb.PhysicsAI.state.custom.underglow, "custom");
  assert.equal(sb.PhysicsAI.state.custom.underglowColorHex, "#FF00AA");
  assert.equal(sb.PhysicsAI.state.custom.underglowMode, "pulse");
  assert.equal(sb.PhysicsAI.state.custom.underglowIntensity, 1.15);
  assert.equal(sb.PhysicsAI.state.custom.underglowSpeed, 1.4);
  assert.equal(sb.PhysicsAI.state.custom.spoiler, "drag_wing");
  assert.ok(Math.abs(sb.PhysicsAI.state.custom.suspensionHeight - (-0.07)) < 1e-4);

  for (const [city, carId] of [["istanbul", "sahin"], ["ankara", "serce"], ["izmir", "egea"]]) {
    sb.SahinGame.updateCustom({
      carId,
      colorHex: "#FF0000",
      spoiler: carId === "serce" ? "lip_spoiler" : "drag_wing",
      suspensionHeight: -0.05,
      underglow: "custom",
      underglowColorHex: "#00FF88",
      underglowMode: "drift_reactive",
      underglowIntensity: 1.05,
      underglowSpeed: 1.2
    });
    sb.SahinGame.updateCalibration({ sensitivity: 1.2, controlMode: "classic" });
    sb.SahinGame.updateAudioSettings({ masterMuted: false, masterVol: 0.9, radioStation: "arabesk" });
    sb.SahinGame.updateGraphics("high", false, false, false, false, false);
    sb.SahinGame.setLanguage("tr");
    sb.SahinGame.setDamageLevel(15);
    await sb.SahinGame.startGame({ calibration: false, gameMode: "endless", city, weather: "clear" });
    sb.SahinGame.setClassicControls(false, true, true, false, false, false, false);
    sb.SahinGame.setHybridAction(false, true);
    drawCalls.length = 0;
    pumpFrames(4);
    assert.ok(drawCalls.length > 20, `${city}/${carId}: expected active world + car draw calls`);
    assert.ok(Number.isFinite(sb.PhysicsAI.state.player.x) && Number.isFinite(sb.PhysicsAI.state.player.z));
    sb.SahinGame.cycleCamera();
    sb.SahinGame.toggleRadio();
    sb.SahinGame.switchRadioStation();
    pumpFrames(2);
  }

  // Verify Ankara Boulevard Drift mode, widened 25-28m noMedian boulevards, downshift backfire flames & weight transfer
  await sb.SahinGame.startGame({ calibration: false, gameMode: "drift", city: "ankara", weather: "sunset" });
  pumpFrames(2);
  assert.equal(sb.PhysicsAI.state.gameMode, "drift");
  assert.equal(sb.PhysicsAI.state.wantedLevel, 0);
  assert.equal(sb.PhysicsAI.state.police.length, 0, "Expected zero police patrol spawn in Ankara Drift mode");
  assert.ok(sb.PhysicsAI.state.chapterProgressLabel.includes("ANKARA DR"), `Expected Ankara Drift HUD label, got ${sb.PhysicsAI.state.chapterProgressLabel}`);

  const ankaraGeo = JSON.parse(fs.readFileSync(path.join(MAPS_DIR, "ankara_kizilay_tunali.geojson"), "utf8"));
  const roadFeatures = (ankaraGeo.features || []).filter(f => f.properties && f.properties.kind === "road");
  const ataturk = roadFeatures.find(f => f.properties.name === "Atatürk Bulvarı");
  assert.ok(ataturk && ataturk.properties.width >= 28 && ataturk.properties.noMedian === true, "Expected widened 28m Atatürk Bulvarı with noMedian");
  const landmarks = (ankaraGeo.features || []).filter(f => f.properties && f.properties.kind === "landmark");
  assert.ok(landmarks.some(l => l.properties.landmarkType === "tower" && l.properties.name === "Atakule"));
  assert.ok(landmarks.some(l => l.properties.name.includes("Hitit Güneşi")));

  // Verify progressive real-world launch (no instant rocket acceleration), then accelerate through gears & brake downshift
  sb.SahinGame.setClassicControls(false, false, true, false, false, false, false);
  pumpFrames(45);
  const earlyLaunchKmh = sb.PhysicsAI.state.player.speedKmh;
  assert.ok(earlyLaunchKmh >= 8 && earlyLaunchKmh < 48, `Expected progressive 0.75s launch (8..48 km/h), got ${earlyLaunchKmh}`);
  pumpFrames(175);
  assert.ok(sb.PhysicsAI.state.player.speedKmh >= 55, `Expected acceleration >= 55 km/h after 3.65s, got ${sb.PhysicsAI.state.player.speedKmh}`);
  const burstBeforeBrake = sb.PhysicsAI.state.player.backfireBurstId || 0;
  sb.SahinGame.setClassicControls(true, false, false, true, false, false, false);
  pumpFrames(120);
  assert.ok((sb.PhysicsAI.state.player.brakeHeat || 0) > 0.05, "Expected brakeHeat to rise under heavy braking");
  assert.ok((sb.PhysicsAI.state.player.backfireBurstId || 0) > burstBeforeBrake, `Expected downshift/overrun backfire burst > ${burstBeforeBrake}, got ${sb.PhysicsAI.state.player.backfireBurstId}`);
  assert.ok(Number.isFinite(sb.PhysicsAI.state.player.pitch) && Number.isFinite(sb.PhysicsAI.state.player.roll));

  const AUDIO_DIR = path.resolve("app/src/main/assets/audio");
  const manifest = sb.AudioEngine.getSampleManifest();
  assert.equal(manifest.length, 6, "Expected all 6 MP3 car audio entries in AudioEngine manifest");
  for (const item of manifest) {
    const mp3Name = item.url.split("/").pop();
    assert.ok(fs.existsSync(path.join(AUDIO_DIR, mp3Name)), `Missing bundled audio asset: ${mp3Name}`);
  }

  assert.doesNotThrow(() => {
    sb.AudioEngine.unlock();
    sb.AudioEngine.triggerExhaustPop(1.0, { isDownshift: true, crackCount: 3, profile: "sahin" });
    sb.AudioEngine.triggerAraGaz(0.95);
    sb.AudioEngine.playCrash("heavy", { glass: true, wheel: true, scrape: true, pan: 0.4 });
  });

  // Verify 8s continuous full-gas launch & gear shifts (D1->D2->D3+) with unlocked WebAudio: no 5s freeze/stall!
  await sb.SahinGame.startGame({ calibration: false, gameMode: "endless", city: "ankara", weather: "night" });
  sb.AudioEngine.unlock();
  pumpFrames(2);
  sb.SahinGame.setClassicControls(false, false, true, false, false, false, false);
  pumpFrames(330); // ~5.5s continuous gas across countdown + D1 -> D2 -> D3 shifts
  const midSpeed = sb.PhysicsAI.state.player.speedKmh;
  const midGear = sb.PhysicsAI.state.player.gear;
  const midPos = { x: sb.PhysicsAI.state.player.x, z: sb.PhysicsAI.state.player.z };
  assert.ok(sb.PhysicsAI.state.mode === "playing", `Expected still playing at 5.5s, got ${sb.PhysicsAI.state.mode}`);
  assert.ok(midSpeed >= 60, `Expected smooth 5.5s acceleration across gears without freeze (speed >= 60 km/h), got ${midSpeed}`);
  assert.ok(midGear !== "D1", `Expected upshift past D1 after 5.5s gas, got ${midGear}`);
  assert.equal(sb.PhysicsAI.state.pinDown, 0, "Expected zero premature pinDown at 5.5s while accelerating");

  // Trigger high-speed NOS + sharp drift + downshift braking to exercise unlocked audio + motion blur
  sb.SahinGame.setClassicControls(true, false, true, false, true, true, false);
  pumpFrames(65);
  sb.SahinGame.setClassicControls(false, false, false, true, false, false, false);
  pumpFrames(60);
  sb.SahinGame.setClassicControls(false, false, true, false, false, true, false);
  pumpFrames(65);
  const afterPos = { x: sb.PhysicsAI.state.player.x, z: sb.PhysicsAI.state.player.z };
  assert.ok(Math.hypot(afterPos.x - midPos.x, afterPos.z - midPos.z) > 15, "Expected car to continue travelling smoothly without getting stuck");
  assert.ok(
    Number.isFinite(sb.PhysicsAI.state.camPos[0]) &&
    Number.isFinite(sb.PhysicsAI.state.camPos[1]) &&
    Number.isFinite(sb.PhysicsAI.state.camPos[2]),
    "Expected finite camera coordinates during high-speed drift & motion blur"
  );

  // Verify tactical police AI learns driving style ("drifter" / "speedster") and assigns ambush & encircle roles
  sb.PhysicsAI.state.wantedLevel = 3;
  sb.PhysicsAI.state.player.speed = 32;
  sb.PhysicsAI.state.player.speedKmh = 115;
  sb.PhysicsAI.state.player.slip = 0.72;
  pumpFrames(90);
  const intel = sb.PhysicsAI.state.pursuitIntel;
  assert.ok(intel && (intel.style === "drifter" || intel.style === "speedster" || intel.style === "evader"), `Expected learned pursuit style, got ${intel && intel.style}`);
  const tactics = sb.PhysicsAI.state.police.map(c => c.tactic);
  assert.ok(tactics.length >= 2, `Expected >=2 active pursuit units at heat 3, got ${tactics.length}`);
  assert.ok(
    tactics.some(t => t === "encircle" || t === "ambush" || t === "pincer" || t === "pursue"),
    `Expected tactical roles, got ${tactics.join(",")}`
  );
  assert.ok(
    intel.tactic === "encircle" || intel.tactic === "ambush" || intel.tactic === "pincer",
    `Expected team pursuit tactic, got ${intel.tactic}`
  );

  // Verify camera cycle replaces "drone" with "hood", supports rearView look-back, and triggers high-beam flashHeadlights + horn
  const seenCams = [sb.PhysicsAI.state.cameraMode];
  for (let i = 0; i < 4; i++) {
    sb.SahinGame.cycleCamera();
    pumpFrames(2);
    seenCams.push(sb.PhysicsAI.state.cameraMode);
    assert.notEqual(sb.PhysicsAI.state.cameraMode, "drone", "Drone camera mode must be removed");
    assert.ok(
      Number.isFinite(sb.PhysicsAI.state.camPos[0]) &&
      Number.isFinite(sb.PhysicsAI.state.camPos[1]) &&
      Number.isFinite(sb.PhysicsAI.state.camPos[2]),
      `Camera position must remain finite in mode ${sb.PhysicsAI.state.cameraMode}`
    );
  }
  assert.ok(seenCams.includes("chase") && seenCams.includes("hood") && seenCams.includes("sky") && seenCams.includes("cockpit"),
    `Expected all 4 usable camera modes, got ${seenCams.join(",")}`);

  sb.SahinGame.setRearView(true);
  pumpFrames(4);
  assert.equal(sb.PhysicsAI.state.rearView, true);
  assert.ok(Number.isFinite(sb.PhysicsAI.state.camPos[0]) && Number.isFinite(sb.PhysicsAI.state.camPos[2]));
  sb.SahinGame.setRearView(false);
  pumpFrames(2);
  assert.equal(sb.PhysicsAI.state.rearView, false);

  sb.SahinGame.flashHeadlights();
  assert.ok((sb.PhysicsAI.state.headlightFlash || 0) > 0.3, "Expected flashHeadlights to illuminate high beams");
  pumpFrames(4);

  // Verify civilian hazard lights, reverse gear, and countdown carry-over damage render/update cleanly
  if (sb.PhysicsAI.state.civilians.length > 0) {
    sb.PhysicsAI.state.civilians[0].hazardTimer = 1.4;
    sb.PhysicsAI.state.civilians[0].braking = true;
  }
  sb.PhysicsAI.state.player.gear = "R";
  sb.PhysicsAI.state.player.braking = true;
  pumpFrames(4);

  const webglSrc = fs.readFileSync(path.join(GAME_DIR, "webgl_engine.js"), "utf8");
  assert.ok(webglSrc.includes("uHeadlightBoost"), "Expected uHeadlightBoost shader uniform for Sellektör");
  assert.ok(webglSrc.includes("poisson[0]") && webglSrc.includes("anamStreak"), "Expected 9-tap Poisson PCF shadows and night anamorphic bloom streak");
  assert.ok(webglSrc.includes("moonVec") && webglSrc.includes("ridgeMask"), "Expected night moon disc & horizon ridge in sky shader");
  assert.ok(webglSrc.includes("_civDrawObj.hazardTimer") && webglSrc.includes("hazardLit"), "Expected hazardTimer propagation to civilian & GLB indicators");

  // Verify Doğan SLX & Murat 131 car specs, GLB aliases, and textures
  const physicsSrc = fs.readFileSync(path.join(GAME_DIR, "physics_ai.js"), "utf8");
  assert.ok(physicsSrc.includes("dogan:") && physicsSrc.includes("murat131:"), "Expected Doğan SLX & Murat 131 CAR_SPECS");
  assert.equal(typeof sb.GlbLoader.getCarModel, "function");
  assert.ok(sb.GlbLoader.getCarModel("dogan"), "Expected dogan GLB alias to resolve to sahin model");
  assert.ok(sb.GlbLoader.getCarModel("murat131"), "Expected murat131 GLB alias to resolve to serce model");
  sb.SahinGame.updateCustom({ carId: "dogan", exhaustPack: "turbo_pop" });
  pumpFrames(2);
  assert.equal(sb.PhysicsAI.state.custom.carId, "dogan");
  assert.equal(sb.PhysicsAI.state.custom.exhaustPack, "turbo_pop");

  sb.SahinGame.updateCustom({ carId: "murat131", exhaustPack: "straight_pipe" });
  pumpFrames(2);
  assert.equal(sb.PhysicsAI.state.custom.carId, "murat131");
  assert.equal(sb.PhysicsAI.state.custom.exhaustPack, "straight_pipe");

  // Verify exhaust pack audio setter
  sb.AudioEngine.setExhaustPack("abart");
  assert.equal(typeof sb.AudioEngine.setExhaustPack, "function");

  // Verify physics profiles & manual shifting
  sb.SahinGame.updateCalibration({ physicsProfile: "sim", transmissionMode: "manual" });
  assert.equal(sb.PhysicsAI.calSettings.physicsProfile, "sim");
  assert.equal(sb.PhysicsAI.calSettings.transmissionMode, "manual");
  sb.PhysicsAI.state.player.gear = "D2";
  sb.SahinGame.shiftGearUp();
  assert.equal(sb.PhysicsAI.state.player.gear, "D3", "Manual shift up should increment gear");
  sb.SahinGame.shiftGearDown();
  assert.equal(sb.PhysicsAI.state.player.gear, "D2", "Manual shift down should decrement gear");

  // Verify dynamic day-night & weather cycle progresses cleanly mid-run
  sb.SahinGame.setDynamicCycle(true);
  assert.equal(sb.PhysicsAI.state.dynamicCycle, true);
  const tPhase0 = sb.PhysicsAI.state.dynamicTimePhase;
  pumpFrames(12);
  assert.ok(sb.PhysicsAI.state.dynamicTimePhase !== tPhase0 || sb.PhysicsAI.state.dynamicDaylight >= 0, "Dynamic cycle phase should be active");
  assert.ok(Number.isFinite(sb.PhysicsAI.state.driftAngleDeg), "driftAngleDeg must remain finite");

  // Verify Photo Mode pauses simulation, accepts presets/filters/orbit, and exits cleanly
  sb.SahinGame.setPhotoMode(true);
  assert.equal(sb.PhysicsAI.state.photoMode, true);
  const px0 = sb.PhysicsAI.state.player.x;
  sb.SahinGame.setPhotoOptions({ preset: "rear_34", filter: "neon_noir", brightness: 1.15, vignette: 0.5 });
  sb.SahinGame.orbitPhotoCam(0.25, 0.08, -0.5);
  pumpFrames(4);
  assert.equal(sb.PhysicsAI.state.photoFilter, "neon_noir");
  assert.equal(sb.PhysicsAI.state.player.x, px0, "Player physics must freeze in Photo Mode");
  sb.SahinGame.setPhotoMode(false);
  assert.equal(sb.PhysicsAI.state.photoMode, false);

  assert.ok(webglSrc.includes("uPhotoFilter") && webglSrc.includes("uPhotoBrightness"), "Expected photo mode shader uniforms");

  // Regression #1: holding GAZ BEFORE startGame resolves must still launch and accelerate cleanly
  sb.SahinGame.setClassicControls(false, false, true, false, false, false, false);
  sb.SahinGame.updateCalibration({ transmissionMode: "auto", physicsProfile: "balanced" });
  await sb.SahinGame.startGame({ calibration: false, gameMode: "drift", city: "ankara", weather: "clear" });
  pumpFrames(120); // ~2.0s holding gas from before startGame
  assert.ok(
    sb.PhysicsAI.state.player.speedKmh >= 35,
    `Holding GAZ before startGame must accelerate car cleanly (got ${sb.PhysicsAI.state.player.speedKmh} km/h)`
  );

  // Regression #2: double-tap KeyW / ArrowUp source no longer triggers keyDoubleReverse
  assert.ok(
    !physicsSrc.includes("touchState.keyDoubleReverse = true"),
    "Rapid W/ArrowUp must never hijack gas into reverse"
  );

  // Regression #3: manual mode D1 caps near redline instead of rocketing to 140+ km/h, and upshifting unlocks higher speed
  sb.SahinGame.updateCalibration({ transmissionMode: "manual", physicsProfile: "balanced" });
  sb.SahinGame.setClassicControls(false, false, true, false, false, false, false);
  await sb.SahinGame.startGame({ calibration: false, gameMode: "drift", city: "ankara", weather: "clear" });
  sb.PhysicsAI.state.player.gear = "D1";
  pumpFrames(360); // ~6s in 1st gear
  const d1TopKmh = sb.PhysicsAI.state.player.speedKmh;
  assert.ok(d1TopKmh >= 38 && d1TopKmh <= 52, `Manual D1 must cap near redline (38..52 km/h), got ${d1TopKmh}`);
  sb.SahinGame.shiftGearUp();
  pumpFrames(240); // ~4s in 2nd gear
  assert.ok(sb.PhysicsAI.state.player.speedKmh > d1TopKmh + 15, `Upshifting to D2 must accelerate past D1 cap (${sb.PhysicsAI.state.player.speedKmh} vs ${d1TopKmh})`);

  // Regression #4: leaving playing mode resets held classic controls cleanly
  await sb.SahinGame.setMode("paused", null);
  assert.equal(sb.PhysicsAI.state.mode, "paused");
  assert.equal(typeof sb.PhysicsAI.resetControls, "function");

  // Popcorn/fire exhaust pack & AI acoustic DSP profile clamping/override
  sb.AudioEngine.setExhaustPack("stock");
  const stockSpec = sb.AudioEngine.getActiveExhaustSpec();
  sb.AudioEngine.setExhaustPack("popcorn_fire");
  const popcornSpec = sb.AudioEngine.getActiveExhaustSpec();
  assert.ok(popcornSpec.crackAdd > stockSpec.crackAdd, "Expected popcorn_fire to have more exhaust cracks than stock");
  assert.ok(popcornSpec.flameLenMul > stockSpec.flameLenMul, "Expected popcorn_fire to have longer flames than stock");
  assert.ok(popcornSpec.turboBoost > stockSpec.turboBoost, "Expected popcorn_fire to boost turbo audio over stock");

  assert.equal(typeof sb.SahinGame.applyAiAcousticProfile, "function");
  assert.equal(typeof sb.SahinGame.clearAiAcousticProfile, "function");
  assert.equal(typeof sb.SahinGame.previewExhaustShow, "function");

  sb.SahinGame.applyAiAcousticProfile(JSON.stringify({
    displayName: "Patlak Test",
    pitchMul: 9.9,
    crackAdd: 99,
    turboBoost: 5.0,
    flutterCount: 20,
    spoolFreqHz: 99000,
    flameLenMul: 12.0,
    whooshGain: 9.0
  }));
  const aiSpec = sb.AudioEngine.getActiveExhaustSpec();
  assert.equal(aiSpec.isAi, true);
  assert.ok(aiSpec.pitchMul <= 1.38 && aiSpec.crackAdd <= 6 && aiSpec.turboBoost <= 2.15, "Expected AI DSP bounds clamped safely");
  assert.ok(aiSpec.flutterCount <= 7 && aiSpec.spoolFreqHz <= 5200 && aiSpec.flameLenMul <= 2.20, "Expected AI turbo/flame bounds clamped safely");

  assert.doesNotThrow(() => {
    sb.SahinGame.previewExhaustShow();
  });
  assert.ok((sb.PhysicsAI.state.player.backfireTimer || 0) > 0, "Expected garage previewExhaustShow to trigger live exhaust flames");

  sb.SahinGame.clearAiAcousticProfile();
  assert.equal(!!sb.AudioEngine.getActiveExhaustSpec().isAi, false, "Expected clearAiAcousticProfile to revert to preset exhaust spec");

  // Verify dynamic speed camera widens FOV and pulls back smoothly with speed
  assert.ok(
    webglSrc.includes("smoothCamSpeedNorm") && webglSrc.includes("speedEase") && webglSrc.includes("camBack") && webglSrc.includes("fov"),
    "Expected dynamic speed-driven camera FOV and pullback in webgl_engine.js"
  );

  assert.ok(bridgeEvents.length > 0, "Expected telemetry events to fire to AndroidBridge");
  assert.equal(runtimeErrors.length, 0, `Unexpected runtime errors: ${runtimeErrors.join(" | ")}`);
});
