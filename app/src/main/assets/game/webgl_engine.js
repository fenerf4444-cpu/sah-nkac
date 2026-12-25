// Self-Contained WebGL2 Pixar-Stylized 3D Renderer (High-Detail Multi-Part Cars, Textured City & Lighting)
window.WebGLEngine = (() => {
  const M = window.Math3D;
  let gl = null;
  let canvas = null;
  let fxCanvas = null;
  let fxCtx = null;

  let program = null;
  let shadowProgram = null;
  let skyProgram = null;
  let unlitProgram = null;
  let unlitInstancedProgram = null;
  let headlightProgram = null;
  let exhaustProgram = null;
  let underglowProgram = null;
  let bloomExtractProgram = null;
  let bloomBlurProgram = null;
  let postProgram = null;
  let uniforms = {};
  let shadowUniforms = {};
  let skyUniforms = {};
  let unlitUniforms = {};
  let unlitInstancedUniforms = {};
  let headlightUniforms = {};
  let exhaustUniforms = {};
  let underglowUniforms = {};
  let bloomExtractUniforms = {};
  let bloomBlurUniforms = {};
  let postUniforms = {};
  const activeExhaustFlames = [];

  let postFBO = null;
  let postColorTex = null;
  let postDepthRB = null;
  let shadowFBO = null;
  let shadowTex = null;
  let shadowSize = 1024;
  let shadowEnabled = true;
  let bloomFBO1 = null;
  let bloomTex1 = null;
  let bloomFBO2 = null;
  let bloomTex2 = null;
  let bloomW = 1;
  let bloomH = 1;
  let bloomEnabled = true;
  let postEnabled = true;
  let smoothNosAmount = 0;
  let smoothUnderglowDrift = 0;
  let smoothMotionBlur = 0;
  let smoothDriftBlur = 0;
  let smoothCamRoll = 0;
  let shadowFrameCounter = 0;
  let shadowCadence = 1;
  let hasCachedShadow = false;
  const _pkDrawObj = { x: 0, z: 0, angle: 0, color: null, carId: "sahin", groundY: 0, isPolice: false };
  const _civDrawObj = { x: 0, z: 0, angle: 0, groundY: 0, pitch: 0, roll: 0, steerAngle: 0, wheelSpin: 0, braking: false, wrecked: 0, jumpY: 0, kind: "sedan", color: null, carId: "sahin", isPolice: false, hazardTimer: 0, gear: "D" };
  const _rbDrawObj = { x: 0, z: 0, angle: 0, color: null, carId: "sahin", isPolice: true, policeLevel: 2, braking: true };
  const _shCivDrawObj = { x: 0, z: 0, angle: 0, groundY: 0, pitch: 0, roll: 0, jumpY: 0, carId: "sahin" };
  const frameUnderglow = {
    enabled: false,
    color: [0.0, 0.9, 1.0],
    intensity: 0.0,
    mode: 0.0,
    speed: 1.0,
    drift: 0.0,
    rain: 0.0
  };

  let maxDprCap = 1.75;
  let dprCap = 1.75;
  let currentDpr = 1.5;
  let quality = "high";
  let photosensitiveSafe = false;
  let retroMode = false;
  let reduceShake = false;
  let colorblindSafe = false;
  let slowFrameEma = 0.0167;
  let recoveryTimer = 0;
  let activeWeather = "night";
  let activeHeadlightFlash = 0;
  let activeDaylight = 0;

  let meshes = {};
  let textures = {};
  let worldRenderData = {
    roads: [],
    roadRibbons: [],
    roundabouts: [],
    trafficLights: [],
    streetProps: [],
    waterZones: [],
    buildings: [],
    outerSkyline: [],
    perimeterBarriers: [],
    landmarks: [],
    trees: [],
    signs: [],
    lamps: [],
    bounds: { minX: -400, maxX: 400, minZ: -400, maxZ: 400 },
    city: "ankara",
    spatial: null
  };

  const MAX_SKIDS = 1800;
  const skidRing = new Array(MAX_SKIDS);
  let skidHead = 0;
  let skidCount = 0;
  const particles = [];
  const MAX_PARTICLES = 400;
  let particleOverwrite = 0;
  const debrisList = [];
  const flyingParts = [];
  const weatherDrops = [];
  const _qResB = [];
  const _qResT = [];
  const _qResL = [];
  const _qResTL = [];
  const _qResSP = [];
  const instFloatData = new Float32Array(MAX_SKIDS * 12);

  const projMat = M.mat4Identity();
  const viewMat = M.mat4Identity();
  const vpMat = M.mat4Identity();
  const modelMat = M.mat4Identity();
  const mvMat = M.mat4Identity();
  const lightProjMat = M.mat4Identity();
  const lightViewMat = M.mat4Identity();
  const lightVPMat = M.mat4Identity();
  let smoothCamPos = [0, 32, 12];
  let smoothCamTarget = [0, 0.6, 0];
  let smoothCamSpeedNorm = 0;
  let smoothNosCam = 0;
  let lastMenuCut = -1;
  let lastImpactTime = -10;

  // Progressive Vehicle Collision Damage (dents, detaching bumpers/hood/trunk/wheels, shattered glass, engine fire)
  const damageState = {
    damageLevel: 0,
    bumperHanging: false,
    bumperDetached: false,
    rearBumperHanging: false,
    rearBumperDetached: false,
    leftHeadlightBroken: false,
    rightHeadlightBroken: false,
    leftMirrorBroken: false,
    rightMirrorBroken: false,
    hoodPop: 0,
    hoodDetached: false,
    trunkPop: 0,
    trunkDetached: false,
    windshieldBroken: 0, // 0: intact, 1: cracked, 2: shattered
    rearGlassBroken: false,
    wheelWobble: [0, 0, 0, 0], // FL, FR, RL, RR
    wheelDetached: [false, false, false, false],
    steeringPull: 0,
    engineSteamActive: false,
    heavySmokeActive: false,
    engineFireActive: false
  };

  const VS_SHADOW = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 aPos;
    uniform mat4 uLightVP;
    uniform mat4 uModel;
    void main() {
      gl_Position = uLightVP * uModel * vec4(aPos, 1.0);
    }`;

  const FS_SHADOW = `#version 300 es
    precision mediump float;
    void main() {}`;

  const VS_PBR = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec3 aNorm;
    layout(location=2) in vec2 aUv;
    uniform mat4 uVP;
    uniform mat4 uModel;
    uniform mat4 uLightVP;
    out vec3 vWorldPos;
    out vec3 vNorm;
    out vec2 vUv;
    out vec4 vLightSpacePos;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vNorm = normalize(mat3(uModel) * aNorm);
      vUv = aUv;
      vLightSpacePos = uLightVP * wp;
      gl_Position = uVP * wp;
    }`;

  // Blender-Grade Cook-Torrance GGX PBR + Dual Clearcoat + 5-Tap PCF Shadows + Studio/Night HDRI + Water Ripples
  const FS_PBR = `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    in vec3 vNorm;
    in vec2 vUv;
    in vec4 vLightSpacePos;
    uniform vec3 uCamPos;
    uniform vec3 uBaseColor;
    uniform float uMetalness;
    uniform float uRoughness;
    uniform float uClearcoat;
    uniform vec3 uEmissive;
    uniform float uAlpha;
    uniform vec3 uMoonDir;
    uniform vec3 uMoonColor;
    uniform vec3 uSkyColor;
    uniform vec3 uGroundColor;
    uniform vec3 uFogColor;
    uniform float uFogDensity;
    uniform vec3 uCarPos;
    uniform vec3 uCarFwd;
    uniform float uSurfaceKind; // 0:std, 1:asphalt, 2:wetAsphalt, 3:snow, 4:building, 5:water
    uniform float uRain;
    uniform float uSnow;
    uniform float uTime;
    uniform sampler2D uTex;
    uniform float uUseTex;
    uniform vec2 uUvScale;
    uniform sampler2D uShadowMap;
    uniform vec2 uShadowTexel;
    uniform float uShadowEnabled;
    uniform float uEnvMode; // 0: City, 1: Blender Studio Softbox
    uniform float uDaylight; // 0: Night, 0.52: Sunset, 1.0: Sunny Day
    uniform sampler2D uDetailTex;
    uniform vec3 uUnderglowColor;
    uniform float uUnderglowIntensity;
    uniform float uUnderglowMode; // 0:solid, 1:rgb_cycle, 2:rgb_wave, 3:pulse, 4:drift_reactive
    uniform float uUnderglowSpeed;
    uniform float uUnderglowDrift;
    uniform float uPhotoSafe;
    uniform float uHeadlightBoost;

    out vec4 fragColor;

    // Ashima 2D Simplex Noise (GitHub: ashima/webgl-noise)
    vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
    float snoise(vec2 v) {
      const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
      vec2 i  = floor(v + dot(v, C.yy));
      vec2 x0 = v - i + dot(i, C.xx);
      vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod(i, 289.0);
      vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
      vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
      m = m * m; m = m * m;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 ox = floor(x + 0.5);
      vec3 a0 = x - ox;
      m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
      vec3 g;
      g.x  = a0.x  * x0.x  + h.x  * x0.y;
      g.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m, g);
    }

    vec3 neonHue2Rgb(float h) {
      vec3 k = vec3(1.0, 2.0 / 3.0, 1.0 / 3.0);
      vec3 p = abs(fract(vec3(h) + k) * 6.0 - 3.0);
      return clamp(p - 1.0, 0.0, 1.0);
    }

    vec4 computeUnderglowState(vec3 baseCol, float mode, float speed, float time, float spatialPhase, float driftAmt, float photoSafe) {
      float effSpeed = photoSafe > 0.5 ? min(speed, 0.85) : speed;
      vec3 neonCol = baseCol;
      float modeBoost = 1.0;
      if (mode > 0.5 && mode < 1.5) {
        neonCol = neonHue2Rgb(time * 0.22 * effSpeed);
        modeBoost = 1.08;
      } else if (mode >= 1.5 && mode < 2.5) {
        neonCol = neonHue2Rgb(time * 0.24 * effSpeed + spatialPhase * 0.48);
        modeBoost = 1.12;
      } else if (mode >= 2.5 && mode < 3.5) {
        float breath = 0.5 + 0.5 * sin(time * (photoSafe > 0.5 ? 2.2 : 3.4 * effSpeed));
        modeBoost = mix(photoSafe > 0.5 ? 0.65 : 0.42, 1.28, breath);
      } else if (mode >= 3.5) {
        vec3 hotRgb = neonHue2Rgb(time * 0.34 * effSpeed + spatialPhase * 0.36);
        float d = clamp(driftAmt, 0.0, 1.0);
        neonCol = mix(baseCol, mix(baseCol * 1.22, hotRgb, 0.55), d);
        float pulseD = photoSafe > 0.5 ? 1.0 : (0.88 + 0.12 * sin(time * 4.2 * effSpeed));
        modeBoost = mix(0.68, 1.55, d) * pulseD;
      }
      return vec4(neonCol, modeBoost);
    }

    vec3 sampleEnvHDRI(vec3 R, float rough, float envMode, float daylight, vec3 sunDir) {
      float sharpness = 1.0 - clamp(rough, 0.0, 1.0);
      if (envMode > 0.5) {
        // Blender Cycles Studio Softbox HDRI for Garage & Menu Turntable
        vec3 base = mix(vec3(0.04, 0.06, 0.11), vec3(0.16, 0.24, 0.38), clamp(R.y * 0.5 + 0.5, 0.0, 1.0));
        float topSoftbox = smoothstep(0.62 - (1.0 - sharpness) * 0.25, 0.90, R.y) * smoothstep(0.55, 0.05, abs(R.z));
        base += vec3(1.18, 1.16, 1.12) * topSoftbox * (0.45 + sharpness * 0.75);
        float cyanRim = smoothstep(0.45, 0.92, R.x) * smoothstep(0.48, 0.02, abs(R.y - 0.16));
        base += vec3(0.12, 0.92, 1.15) * cyanRim * (0.40 + sharpness * 0.55);
        float amberKey = smoothstep(0.45, 0.92, -R.x) * smoothstep(0.48, 0.02, abs(R.y - 0.22));
        base += vec3(1.10, 0.64, 0.16) * amberKey * (0.35 + sharpness * 0.50);
        return base;
      }
      // Night City Urban Dome Reflection (Moon + Sodium Horizon + Neon Strips)
      vec3 nightEnv = mix(vec3(0.03, 0.045, 0.085), vec3(0.09, 0.16, 0.30), clamp(R.y * 0.65 + 0.35, 0.0, 1.0));
      float horizonGlow = smoothstep(0.38, 0.0, abs(R.y - 0.04));
      nightEnv += vec3(0.95, 0.52, 0.16) * horizonGlow * (0.28 + 0.22 * abs(sin(R.x * 4.2)));
      float sodiumStrip = smoothstep(0.30, 0.74, R.y) * smoothstep(0.55, 0.95, abs(sin(R.x * 3.14159)));
      nightEnv += vec3(1.0, 0.58, 0.18) * sodiumStrip * (0.35 + sharpness * 0.45);
      float cyanNeon = smoothstep(0.52, 0.92, R.x) * smoothstep(0.52, 0.04, abs(R.y - 0.18));
      nightEnv += vec3(0.04, 0.92, 1.05) * cyanNeon * (0.30 + sharpness * 0.45);
      float pinkNeon = smoothstep(0.52, 0.92, -R.x) * smoothstep(0.52, 0.04, abs(R.y - 0.18));
      nightEnv += vec3(1.0, 0.18, 0.54) * pinkNeon * (0.26 + sharpness * 0.40);

      // Sunset Warm Amber-Violet Horizon & Setting Sun Glint HDRI Dome
      vec3 sunsetEnv = mix(vec3(0.46, 0.22, 0.34), vec3(0.18, 0.14, 0.34), clamp(R.y * 0.85 + 0.15, 0.0, 1.0));
      sunsetEnv = mix(vec3(0.20, 0.13, 0.16), sunsetEnv, smoothstep(-0.10, 0.08, R.y));
      float sunsetHorizon = smoothstep(0.35, 0.0, abs(R.y - 0.02));
      sunsetEnv += vec3(1.18, 0.56, 0.22) * sunsetHorizon * 0.55;
      float sunsetSun = pow(max(dot(R, normalize(sunDir)), 0.0), 14.0 + sharpness * 56.0);
      sunsetEnv += vec3(1.45, 0.78, 0.32) * sunsetSun * (0.55 + sharpness * 0.85);

      // Sunny Aegean / Mediterranean Sky & Sun Glint HDRI Dome
      vec3 daySky = mix(vec3(0.68, 0.80, 0.92), vec3(0.28, 0.58, 0.96), clamp(R.y * 0.8 + 0.2, 0.0, 1.0));
      daySky = mix(vec3(0.36, 0.38, 0.35), daySky, smoothstep(-0.12, 0.08, R.y));
      float sunSpot = pow(max(dot(R, normalize(sunDir)), 0.0), 18.0 + sharpness * 72.0);
      daySky += vec3(1.35, 1.24, 1.02) * sunSpot * (0.55 + sharpness * 0.95);

      float sunsetBand = clamp(1.0 - abs(daylight - 0.52) * 2.2, 0.0, 1.0);
      vec3 baseMix = mix(nightEnv, daySky, daylight);
      return mix(baseMix, sunsetEnv, sunsetBand * 0.82);
    }

    float computeShadow(vec4 lightPos, float NdotL) {
      if (uShadowEnabled < 0.5) return 1.0;
      vec3 proj = lightPos.xyz / max(lightPos.w, 1e-4);
      proj = proj * 0.5 + 0.5;
      if (proj.z > 0.995 || proj.x < 0.005 || proj.x > 0.995 || proj.y < 0.005 || proj.y > 0.995) {
        return 1.0;
      }
      float edgeFade = smoothstep(0.0, 0.12, min(min(proj.x, 1.0 - proj.x), min(proj.y, 1.0 - proj.y)));
      float bias = max(0.0020 * (1.0 - NdotL), 0.00062);
      float curD = proj.z - bias;
      // 9-tap rotated Poisson disc PCF for smooth soft-edged penumbras
      float ang = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.283185;
      float ca = cos(ang), sa = sin(ang);
      mat2 rot = mat2(ca, -sa, sa, ca);
      vec2 poisson[9];
      poisson[0] = vec2(-0.61, -0.34);
      poisson[1] = vec2(-0.18, -0.78);
      poisson[2] = vec2( 0.44, -0.62);
      poisson[3] = vec2(-0.74,  0.22);
      poisson[4] = vec2( 0.00,  0.00);
      poisson[5] = vec2( 0.68, -0.14);
      poisson[6] = vec2(-0.32,  0.66);
      poisson[7] = vec2( 0.28,  0.74);
      poisson[8] = vec2( 0.72,  0.42);
      vec2 spread = uShadowTexel * 1.95;
      float vis = 0.0;
      for (int i = 0; i < 9; i++) {
        vec2 off = (rot * poisson[i]) * spread;
        vis += curD <= texture(uShadowMap, proj.xy + off).r ? 1.0 : 0.0;
      }
      vis *= 0.111111;
      return mix(1.0, mix(0.28, 1.0, vis), edgeFade);
    }

    void main() {
      vec3 N = normalize(vNorm);
      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 col = uBaseColor;
      float effRough = clamp(uRoughness, 0.04, 0.98);
      float effClearcoat = uClearcoat;
      vec3 texEmissive = vec3(0.0);

      if (uUseTex > 0.5) {
        vec4 tex = texture(uTex, vUv * uUvScale);
        col *= tex.rgb;
        if (uSurfaceKind > 3.5 && uSurfaceKind < 4.5) {
          float luma = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
          float canyonAo = mix(0.72, 1.12, smoothstep(0.0, 14.0, vWorldPos.y));
          col *= canyonAo;
          // Subtle pre-baked architectural stone/mullion relief bump
          vec4 bTex = texture(uDetailTex, vUv * uUvScale * 0.85);
          N = normalize(N + vec3((bTex.g - 0.5) * 0.24, (bTex.b - 0.5) * 0.16, (bTex.g - 0.5) * 0.14));
          vec2 winCell = floor(vUv * uUvScale * 6.0) + floor(vWorldPos.xz * 0.08);
          float roomRand = fract(sin(dot(winCell, vec2(12.9898, 78.233))) * 43758.5453);
          float litMask = smoothstep(0.62, 0.78, luma) * (0.45 + roomRand * 0.85);
          float shopBounce = smoothstep(4.2, 0.4, vWorldPos.y) * 0.22;
          texEmissive = (tex.rgb * litMask * 0.84 + vec3(1.0, 0.74, 0.38) * shopBounce * max(0.0, 1.0 - abs(N.y))) * mix(1.0, 0.07, uDaylight);
          // Make building glass panes much glossier than matte stone walls
          effRough = mix(effRough, 0.12, smoothstep(0.42, 0.75, luma));
        }
      } else if (uSurfaceKind > 3.5 && uSurfaceKind < 4.5) {
        col *= mix(0.74, 1.08, smoothstep(0.0, 14.0, vWorldPos.y));
      }

      // Bosphorus Strait & İzmir Bay Water: procedural triple-wave ripples + crisp sun/moon shimmer
      if (uSurfaceKind > 4.5) {
        vec2 wp = vWorldPos.xz;
        float w1 = snoise(wp * 0.18 + vec2(uTime * 0.32, uTime * 0.18));
        float w2 = snoise(wp * 0.48 - vec2(uTime * 0.24, uTime * 0.42));
        float w3 = snoise(wp * 1.15 + vec2(-uTime * 0.52, uTime * 0.36));
        N = normalize(vec3((w1 * 0.14 + w2 * 0.09 + w3 * 0.05), 1.0, (w2 * 0.14 - w1 * 0.09 + w3 * 0.05)));
        col = mix(col, col * 1.28 + vec3(0.02, 0.12, 0.18), smoothstep(0.10, 0.65, w1));
        effRough = 0.045;
        effClearcoat = 1.0;
      }

      // Automotive Metallic Micro-Flake Shimmer & Clearcoat Polish (pre-baked lookup)
      if (uSurfaceKind < 0.5 && uMetalness > 0.45 && uClearcoat > 0.5) {
        float flake = (texture(uDetailTex, vWorldPos.xz * 3.8 + vWorldPos.yy * 3.8).r - 0.5) * 2.0;
        effRough = clamp(effRough + flake * 0.024, 0.05, 0.94);
        col *= 1.0 + max(0.0, flake) * 0.055 * uMetalness;
      }

      // Modül A: Rain Puddles (mirror sheen), Pre-Baked Asphalt Aggregate + Tar Crack Bump & Snow Accumulation
      float puddleMask = 0.0;
      if (uSurfaceKind > 0.5 && uSurfaceKind < 3.5) {
        vec4 dHi = texture(uDetailTex, vWorldPos.xz * 0.18);
        vec4 dLo = texture(uDetailTex, vWorldPos.xz * 0.022);
        float grain = (dHi.r - 0.5) * 1.4;
        float gx = (dHi.g - 0.5) * 0.85;
        float gz = (dHi.b - 0.5) * 0.85;
        float crackWave = abs(dLo.a - 0.5) * 2.0;
        float tarSeam = 1.0 - smoothstep(0.0, 0.055, crackWave);
        col = mix(col, col * 0.64, tarSeam * 0.55);
        effRough = clamp(effRough + grain * 0.10 - tarSeam * 0.14, 0.06, 0.96);
        puddleMask = smoothstep(0.55, 0.78, dLo.a) * uRain;
        // Micro-aggregate bump smooths out cleanly inside mirror rain puddles
        float bumpAmp = (1.0 - puddleMask * 0.9) * 0.34;
        N = normalize(N + vec3(-gx * bumpAmp, 0.0, -gz * bumpAmp));
        effRough = mix(effRough, 0.04, puddleMask);
        col = mix(col, col * 0.68 + vec3(0.03, 0.06, 0.12), puddleMask * 0.74);

        float snowMask = smoothstep(0.52, 0.74, dLo.a) * uSnow * clamp(N.y, 0.0, 1.0);
        col = mix(col, vec3(0.88, 0.92, 0.98), snowMask * 0.85);
        effRough = mix(effRough, 0.76, snowMask);
      }

      vec3 L = normalize(uMoonDir);
      vec3 H = normalize(L + V);
      float NdotV = max(dot(N, V), 0.001);
      float NdotL = max(dot(N, L), 0.0);
      float NdotH = max(dot(N, H), 0.0);
      float VdotH = max(dot(V, H), 0.0);

      float shadowVis = computeShadow(vLightSpacePos, NdotL);

      // Cook-Torrance GGX PBR BRDF
      vec3 F0 = mix(vec3(0.04), col, uMetalness);
      vec3 F = F0 + (1.0 - F0) * pow(1.0 - VdotH, 5.0);
      float a = effRough * effRough;
      float a2 = max(0.0016, a * a);
      float dDen = (NdotH * NdotH * (a2 - 1.0) + 1.0);
      float D = a2 / (3.14159 * dDen * dDen + 1e-5);
      float k = ((effRough + 1.0) * (effRough + 1.0)) * 0.125;
      float G = (NdotV / (NdotV * (1.0 - k) + k)) * (NdotL / (NdotL * (1.0 - k) + k));
      vec3 specBRDF = (D * G * F) / (4.0 * NdotV * NdotL + 0.002);
      vec3 kD = (vec3(1.0) - F) * (1.0 - uMetalness);

      // Dual-Lobe Automotive Clearcoat GGX
      float ccDen = (NdotH * NdotH * (0.0004 - 1.0) + 1.0);
      float D_cc = 0.0004 / (3.14159 * ccDen * ccDen + 1e-5);
      float F_cc = 0.04 + 0.96 * pow(1.0 - VdotH, 5.0);
      float ccSpec = D_cc * F_cc * effClearcoat * 0.28;

      // Hemisphere Ambient + IBL Reflections
      float hemi = N.y * 0.5 + 0.5;
      vec3 ambient = mix(uGroundColor, uSkyColor, hemi) * col * 1.15;

      vec3 R = reflect(-V, N);
      vec3 envRefl = sampleEnvHDRI(R, effRough, uEnvMode, uDaylight, L);
      float fresnel = pow(1.0 - NdotV, 3.2);
      float iblWeight = clamp(
        fresnel * (0.14 + effClearcoat * 0.62 + uMetalness * 0.35) +
        uMetalness * (1.0 - effRough) * 0.42 +
        puddleMask * (1.0 - effRough) * 0.52,
        0.0, 0.95
      );
      // Wet asphalt longitudinal streetlamp & skylight reflections
      float wetGlint = 0.0;
      if (uSurfaceKind > 0.5 && uSurfaceKind < 3.5) {
        float wetPow = puddleMask * 0.85 + uRain * 0.28 + (uSurfaceKind > 1.5 && uSurfaceKind < 2.5 ? 0.20 : 0.0);
        wetGlint = pow(max(dot(R, normalize(vec3(L.x * 0.4, 0.45, L.z * 0.4))), 0.0), 14.0) * wetPow * 0.42;
      }
      vec3 iblSpec = envRefl * iblWeight + vec3(1.0, 0.86, 0.68) * wetGlint * mix(1.0, 0.35, uDaylight);

      // Soft eye-comfortable headlight bounce onto road & nearby objects (surges during Sellektör flash)
      vec3 toFrag = vWorldPos - uCarPos;
      float distCar = length(toFrag.xz);
      float beamCos = dot(normalize(vec2(toFrag.x, toFrag.z) + 1e-4), normalize(uCarFwd.xz + 1e-4));
      float reach = 26.0 + uHeadlightBoost * 24.0;
      float coneMin = mix(0.66, 0.56, uHeadlightBoost);
      float headMask = smoothstep(coneMin, 0.95, beamCos) * smoothstep(reach, 2.0, distCar);
      float headPower = (0.18 + uHeadlightBoost * 0.46) * mix(1.0, 0.08 + uHeadlightBoost * 0.42, uDaylight);
      vec3 headGlow = vec3(0.94, 0.90, 0.80) * headMask * headPower * max(0.35, N.y + 0.55);

      // Customisable RGB Neon Underglow Bounce onto Asphalt, Wet Puddles & Lower Vehicle Bodywork
      vec3 underglowBounce = vec3(0.0);
      if (uUnderglowIntensity > 0.01 && distCar < 6.0) {
        vec2 fwdXZ = normalize(uCarFwd.xz + vec2(0.0, 1e-4));
        vec2 rightXZ = vec2(fwdXZ.y, -fwdXZ.x);
        float localX = dot(toFrag.xz, rightXZ);
        float localZ = dot(toFrag.xz, fwdXZ);
        float spatialPhase = localZ * 0.28 + localX * 0.36;
        vec4 ugState = computeUnderglowState(uUnderglowColor, uUnderglowMode, uUnderglowSpeed, uTime, spatialPhase, uUnderglowDrift, uPhotoSafe);
        vec3 ugCol = ugState.rgb;
        float ugBoost = ugState.a * uUnderglowIntensity;
        float ugDayAtten = uEnvMode > 0.5 ? 1.0 : mix(1.0, 0.24, uDaylight);

        vec2 ugExt = vec2(0.95, 2.05);
        vec2 ud = abs(vec2(localX, localZ)) - ugExt;
        float uBoxDist = length(max(ud, 0.0)) + min(max(ud.x, ud.y), 0.0);

        if (uSurfaceKind > 0.5 && uSurfaceKind < 3.5) {
          float spill = exp(-max(uBoxDist, 0.0) * 0.92) * smoothstep(5.8, 0.4, distCar);
          float heightAtten = clamp(1.0 - abs(vWorldPos.y - (uCarPos.y - 0.80)) * 0.65, 0.0, 1.0);
          float puddleRefl = 1.0 + puddleMask * 1.45;
          vec3 ugDir = normalize(vec3(-toFrag.x * 0.35, 1.0, -toFrag.z * 0.35));
          float wetSpec = pow(max(dot(R, ugDir), 0.0), 10.0) * (puddleMask * 0.85 + (1.0 - effRough) * 0.42);
          underglowBounce = ugCol * ugBoost * ugDayAtten * heightAtten * (spill * 0.42 * puddleRefl + wetSpec * spill * 0.58);
        } else if (uSurfaceKind < 0.5 && distCar < 3.1) {
          float lowerHeightMask = smoothstep(1.08, 0.04, vWorldPos.y - (uCarPos.y - 0.80));
          float bodyProx = smoothstep(3.0, 0.25, distCar) * exp(-max(uBoxDist, 0.0) * 1.10);
          float normalCatch = clamp(0.66 - N.y * 0.52, 0.08, 1.0);
          float sillSpec = pow(max(dot(R, vec3(0.0, -1.0, 0.0)), 0.0), 4.0) * (0.20 + effClearcoat * 0.45);
          underglowBounce = ugCol * ugBoost * ugDayAtten * lowerHeightMask * bodyProx * normalCatch * (col * 0.50 + vec3(sillSpec));
        }
      }

      vec3 direct = (kD * col / 3.14159 * 2.2 + specBRDF + vec3(ccSpec)) * uMoonColor * NdotL * shadowVis;
      vec3 lit = ambient * mix(0.76, 1.0, shadowVis) + direct + iblSpec + headGlow + underglowBounce + uEmissive + texEmissive;

      float camDist = length(uCamPos - vWorldPos);
      float fogFactor = 1.0 - exp(-camDist * uFogDensity);
      float heightHaze = smoothstep(2.0, 42.0, vWorldPos.y);
      vec3 aerialFog = mix(uFogColor, mix(uFogColor, uSkyColor, 0.34), heightHaze * 0.55);
      lit = mix(lit, aerialFog, clamp(fogFactor, 0.0, 0.82));

      fragColor = vec4(lit, uAlpha);
    }`;

  // Modül B: Volumetric Headlight Cone ShaderMaterial (Fresnel edge softness)
  const VS_HEADLIGHT = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec3 aNorm;
    layout(location=2) in vec2 aUv;
    uniform mat4 uVP;
    uniform mat4 uModel;
    uniform mat4 uView;
    out vec2 vUv;
    out vec3 vNormalView;
    out vec3 vViewPos;
    void main() {
      vUv = aUv;
      vec4 wp = uModel * vec4(aPos, 1.0);
      vec4 mvPos = uView * wp;
      vViewPos = -mvPos.xyz;
      vNormalView = normalize(mat3(uView) * (mat3(uModel) * aNorm));
      gl_Position = uVP * wp;
    }`;

  const FS_HEADLIGHT = `#version 300 es
    precision mediump float;
    in vec2 vUv;
    in vec3 vNormalView;
    in vec3 vViewPos;
    uniform vec3 uColor;
    uniform float uIntensity;
    out vec4 fragColor;
    void main() {
      vec3 viewDir = normalize(vViewPos);
      float fresnel = pow(abs(dot(normalize(vNormalView), viewDir)), 1.8);
      float longitudinalFade = smoothstep(0.0, 0.15, vUv.y) * pow(max(0.0, 1.0 - vUv.y), 1.6);
      float alpha = fresnel * longitudinalFade * uIntensity;
      if (alpha < 0.004) discard;
      fragColor = vec4(uColor, alpha);
    }`;

  // Volumetric Exhaust Backfire & NOS Afterburner Shader (Mach Shock Diamonds + Turbulent Flame)
  const VS_EXHAUST = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec3 aNorm;
    layout(location=2) in vec2 aUv;
    uniform mat4 uVP;
    uniform mat4 uModel;
    uniform mat4 uView;
    uniform float uTime;
    uniform float uIntensity;
    out vec2 vUv;
    out vec3 vNormalView;
    out vec3 vViewPos;
    void main() {
      vUv = aUv;
      float wobble = sin(aUv.y * 14.0 - uTime * 54.0) * 0.08 * aUv.y * uIntensity;
      vec3 p = aPos + vec3(wobble, wobble * 0.7, 0.0);
      vec4 wp = uModel * vec4(p, 1.0);
      vec4 mvPos = uView * wp;
      vViewPos = -mvPos.xyz;
      vNormalView = normalize(mat3(uView) * (mat3(uModel) * aNorm));
      gl_Position = uVP * wp;
    }`;

  const FS_EXHAUST = `#version 300 es
    precision highp float;
    in vec2 vUv;
    in vec3 vNormalView;
    in vec3 vViewPos;
    uniform float uTime;
    uniform float uIntensity;
    uniform float uIsNos;
    uniform float uSeed;
    out vec4 fragColor;

    float flameHash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float flameNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(flameHash(i), flameHash(i + vec2(1.0, 0.0)), u.x),
        mix(flameHash(i + vec2(0.0, 1.0)), flameHash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    void main() {
      vec3 viewDir = normalize(vViewPos);
      float fresnel = pow(clamp(abs(dot(normalize(vNormalView), viewDir)), 0.0, 1.0), 1.15);
      float ax = clamp(vUv.y, 0.0, 1.0);
      float flow = uTime * 28.0 + uSeed * 9.7;
      float turb1 = flameNoise(vec2(vUv.x * 8.0 + uSeed, ax * 6.5 - flow * 0.55));
      float turb2 = flameNoise(vec2(vUv.x * 16.0 - uTime * 4.0, ax * 13.0 - flow));
      float turb = turb1 * 0.62 + turb2 * 0.38;

      // Mach shock-diamond standing pressure nodes near the tailpipe throat
      float shockWave = pow(max(0.0, cos(ax * 25.0 - flow * 0.65) * 0.5 + 0.5), 2.4);
      float shockCore = shockWave * (1.0 - ax * 0.68) * smoothstep(0.0, 0.07, ax);

      float tipErosion = smoothstep(0.0, 0.05, ax) * pow(max(0.0, 1.0 - ax * (0.84 + turb * 0.24)), 1.35);
      float plume = (tipErosion * (0.68 + turb * 0.58) + shockCore * 0.85) * fresnel * uIntensity;
      if (plume < 0.01) discard;

      vec3 backfireThroat = vec3(0.55, 0.86, 1.00);
      vec3 backfireMid = vec3(1.00, 0.58, 0.14);
      vec3 backfireTip = vec3(0.95, 0.20, 0.03);
      vec3 nosThroat = vec3(0.88, 0.98, 1.00);
      vec3 nosMid = vec3(0.18, 0.85, 1.00);
      vec3 nosTip = vec3(0.14, 0.36, 1.00);

      vec3 colThroat = mix(backfireThroat, nosThroat, uIsNos);
      vec3 colMid = mix(backfireMid, nosMid, uIsNos);
      vec3 colTip = mix(backfireTip, nosTip, uIsNos);

      vec3 col = mix(colThroat, colMid, smoothstep(0.03, 0.34, ax));
      col = mix(col, colTip, smoothstep(0.32, 0.92, ax));
      col += vec3(1.0, 0.96, 0.88) * shockCore * (uIsNos > 0.5 ? 0.95 : 1.15);

      float alpha = clamp(plume * 1.15, 0.0, 0.96);
      fragColor = vec4(col * (1.2 + uIntensity * 0.85), alpha);
    }`;

  // Customisable RGB Neon Underglow Shader (Oriented Underbody LED Tube Strip + Asphalt Spill Halo)
  const VS_UNDERGLOW = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 aPos;
    layout(location=2) in vec2 aUv;
    uniform mat4 uVP;
    uniform mat4 uModel;
    out vec2 vLocalXZ;
    out vec2 vWorldXZ;
    void main() {
      vLocalXZ = aPos.xz;
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldXZ = wp.xz;
      gl_Position = uVP * wp;
    }`;

  const FS_UNDERGLOW = `#version 300 es
    precision highp float;
    in vec2 vLocalXZ;
    in vec2 vWorldXZ;
    uniform vec3 uColor;
    uniform float uIntensity;
    uniform float uMode;
    uniform float uSpeed;
    uniform float uTime;
    uniform float uDrift;
    uniform float uRain;
    uniform float uAirFade;
    uniform float uPhotoSafe;
    out vec4 fragColor;

    vec3 neonHue2Rgb(float h) {
      vec3 k = vec3(1.0, 2.0 / 3.0, 1.0 / 3.0);
      vec3 p = abs(fract(vec3(h) + k) * 6.0 - 3.0);
      return clamp(p - 1.0, 0.0, 1.0);
    }

    void main() {
      vec2 p = vLocalXZ;
      float effSpeed = uPhotoSafe > 0.5 ? min(uSpeed, 0.85) : uSpeed;
      float spatialPhase = p.y * 1.40 + p.x * 0.90;

      vec3 neonCol = uColor;
      float modeBoost = 1.0;
      if (uMode > 0.5 && uMode < 1.5) {
        neonCol = neonHue2Rgb(uTime * 0.22 * effSpeed);
        modeBoost = 1.08;
      } else if (uMode >= 1.5 && uMode < 2.5) {
        neonCol = neonHue2Rgb(uTime * 0.24 * effSpeed + spatialPhase * 0.55);
        modeBoost = 1.12;
      } else if (uMode >= 2.5 && uMode < 3.5) {
        float breath = 0.5 + 0.5 * sin(uTime * (uPhotoSafe > 0.5 ? 2.2 : 3.4 * effSpeed));
        modeBoost = mix(uPhotoSafe > 0.5 ? 0.65 : 0.42, 1.28, breath);
      } else if (uMode >= 3.5) {
        vec3 hotRgb = neonHue2Rgb(uTime * 0.34 * effSpeed + spatialPhase * 0.45);
        float d = clamp(uDrift, 0.0, 1.0);
        neonCol = mix(uColor, mix(uColor * 1.22, hotRgb, 0.55), d);
        float pulseD = uPhotoSafe > 0.5 ? 1.0 : (0.88 + 0.12 * sin(uTime * 4.2 * effSpeed));
        modeBoost = mix(0.68, 1.55, d) * pulseD;
      }

      vec2 halfExt = vec2(0.215, 0.310);
      vec2 q = abs(p) - halfExt;
      float rectDist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);

      float tubeCore = exp(-abs(rectDist) * 44.0);
      float outerHalo = exp(-max(rectDist, 0.0) * 10.5) * 0.72 + exp(-max(rectDist, 0.0) * 4.2) * 0.25;
      float innerCavity = exp(min(rectDist, 0.0) * 7.5) * 0.34;
      float edgeFade = smoothstep(0.50, 0.36, max(abs(p.x), abs(p.y)));
      float shimmer = 1.0 + uRain * 0.22 * sin(vWorldXZ.x * 11.0 + vWorldXZ.y * 9.0 + uTime * 1.5);

      float energy = (tubeCore * 1.65 + outerHalo * 0.88 + innerCavity) * edgeFade * uIntensity * modeBoost * uAirFade * shimmer;
      if (energy < 0.005) discard;

      vec3 outRgb = mix(neonCol, vec3(1.0), clamp(tubeCore * 0.42, 0.0, 0.55)) * clamp(0.68 + tubeCore * 0.92, 0.5, 1.6);
      float alpha = clamp(energy * 0.78, 0.0, 0.96);
      fragColor = vec4(outRgb, alpha);
    }`;

  // Modül C: Quarter-Res HDR Bloom + SahinCinematicShader (ACES Filmic Curve, NOS Aberration, Grading & Busted Pulse)
  const VS_POST = `#version 300 es
    precision highp float;
    layout(location=0) in vec2 aPos;
    out vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }`;

  const FS_BLOOM_EXTRACT = `#version 300 es
    precision mediump float;
    in vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float uThreshold;
    out vec4 fragColor;
    void main() {
      vec3 c = texture(tDiffuse, vUv).rgb;
      float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float contrib = smoothstep(uThreshold, uThreshold + 0.35, luma);
      fragColor = vec4(c * contrib, 1.0);
    }`;

  const FS_BLOOM_BLUR = `#version 300 es
    precision mediump float;
    in vec2 vUv;
    uniform sampler2D tTex;
    uniform vec2 uTexelDir;
    out vec4 fragColor;
    void main() {
      vec3 sum = texture(tTex, vUv).rgb * 0.227027;
      sum += texture(tTex, vUv + uTexelDir * 1.3846).rgb * 0.316216;
      sum += texture(tTex, vUv - uTexelDir * 1.3846).rgb * 0.316216;
      sum += texture(tTex, vUv + uTexelDir * 3.2307).rgb * 0.070270;
      sum += texture(tTex, vUv - uTexelDir * 3.2307).rgb * 0.070270;
      fragColor = vec4(sum, 1.0);
    }`;

  const FS_POST = `#version 300 es
    precision mediump float;
    in vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform sampler2D tBloom;
    uniform float uBloomStrength;
    uniform float uNosAmount;
    uniform float uVignette;
    uniform float uHeartbeat;
    uniform float uRetroMode;
    uniform float uMotionBlur;
    uniform float uDriftAmount;
    uniform float uSpeedNorm;
    uniform float uTime;
    uniform float uPhotoSafe;
    uniform float uDaylight;
    uniform float uPhotoFilter;
    uniform float uPhotoBrightness;
    out vec4 fragColor;
    void main() {
      vec2 dir = vUv - 0.5;
      float dist = length(dir);
      float edgeMask = smoothstep(0.16, 0.74, dist);

      // NOS + high-speed radial Chromatic Aberration (speed tunnel)
      float caOffset = (uNosAmount * 0.015 + uSpeedNorm * uMotionBlur * 0.0042) * dist * (uPhotoSafe > 0.5 ? 0.55 : 1.0);
      float r = texture(tDiffuse, vUv + dir * caOffset).r;
      float g = texture(tDiffuse, vUv).g;
      float b = texture(tDiffuse, vUv - dir * caOffset).b;
      vec3 col = vec3(r, g, b);

      // Peripheral Radial Speed + Lateral Drift Motion Blur (center stays crisp, mobile-friendly 3-tap)
      float blurAmp = clamp(uMotionBlur, 0.0, 1.0) * edgeMask * (uPhotoSafe > 0.5 ? 0.42 : 1.0);
      if (blurAmp > 0.025) {
        vec2 perp = vec2(-dir.y, dir.x);
        vec2 blurVec = (dir * (0.011 * uSpeedNorm + 0.014 * uNosAmount) + perp * (uDriftAmount * 0.010)) * (0.62 * blurAmp);
        vec3 acc = col * 0.44;
        acc += texture(tDiffuse, clamp(vUv - blurVec, 0.002, 0.998)).rgb * 0.28;
        acc += texture(tDiffuse, clamp(vUv + blurVec, 0.002, 0.998)).rgb * 0.28;
        col = acc;
      }

      // Quarter-res multi-pass HDR bloom + subtle cinematic horizontal anamorphic streak at night
      if (uBloomStrength > 0.01) {
        vec3 bloomMain = texture(tBloom, vUv).rgb;
        float anamWeight = mix(1.0, 0.22, uDaylight) * (uPhotoSafe > 0.5 ? 0.45 : 1.0);
        vec3 anamStreak = (
          texture(tBloom, clamp(vUv + vec2(0.016, 0.0), 0.002, 0.998)).rgb +
          texture(tBloom, clamp(vUv - vec2(0.016, 0.0), 0.002, 0.998)).rgb +
          texture(tBloom, clamp(vUv + vec2(0.036, 0.0), 0.002, 0.998)).rgb * 0.55 +
          texture(tBloom, clamp(vUv - vec2(0.036, 0.0), 0.002, 0.998)).rgb * 0.55
        ) * 0.14 * anamWeight;
        col += bloomMain * uBloomStrength + anamStreak * vec3(0.86, 0.94, 1.15) * uBloomStrength;
      }

      // True ACES Filmic Tone Mapping (clean bright highlights + rich contrast without shadow crush)
      vec3 x = max(col * 0.96, vec3(0.0));
      col = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);

      // Subtle Teal Shadows + Sodium Warm Highlights Grading
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 tealShadow = vec3(0.03, 0.11, 0.18);
      vec3 warmHighlight = vec3(1.03, 0.96, 0.88);
      col = mix(col + tealShadow * (1.0 - luma) * 0.22, col * warmHighlight, smoothstep(0.35, 0.94, luma));

      // Retro GTA2 Classic Look (subtle 24-level palette quantization + crisp CRT scanlines)
      if (uRetroMode > 0.5) {
        col = floor(col * 24.0 + 0.5) / 24.0;
        float scan = 0.94 + 0.06 * sin(gl_FragCoord.y * 1.65);
        col *= scan;
        col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, 1.18);
      }

      // Photo Mode Creative Filters (0=none, 1=neon_noir, 2=golden_hour, 3=retro_vhs, 4=bw_chrome, 5=cyber_teal)
      if (uPhotoFilter > 0.5) {
        if (uPhotoFilter < 1.5) {
          float gL = dot(col, vec3(0.299, 0.587, 0.114));
          col = mix(vec3(gL * 0.25, gL * 0.35, gL * 0.65), col * vec3(0.92, 1.08, 1.24), smoothstep(0.10, 0.85, gL));
          col = pow(max(col, vec3(0.0)), vec3(1.12)) * 1.08;
        } else if (uPhotoFilter < 2.5) {
          col = col * vec3(1.16, 0.99, 0.78) + vec3(0.04, 0.02, 0.0);
          col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, 1.14);
        } else if (uPhotoFilter < 3.5) {
          float scan = 0.95 + 0.05 * sin(gl_FragCoord.y * 1.9);
          col = (col * vec3(1.06, 0.98, 0.88) + vec3(0.03, 0.015, 0.04)) * scan;
          col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, 0.82);
        } else if (uPhotoFilter < 4.5) {
          float bw = dot(col, vec3(0.299, 0.587, 0.114));
          bw = smoothstep(0.04, 0.96, pow(max(bw, 0.0), 1.06));
          col = vec3(bw * 0.98, bw * 1.00, bw * 1.03);
        } else {
          float cL = dot(col, vec3(0.299, 0.587, 0.114));
          col = mix(col * vec3(0.76, 1.12, 1.18), col * vec3(1.18, 0.96, 0.78), smoothstep(0.32, 0.88, cL));
        }
      }
      col *= uPhotoBrightness;

      // Vignette + Busted heartbeat pulse
      float vig = smoothstep(0.88, 0.24, dist * (1.0 + uVignette));
      col *= mix(0.68, 1.0, vig);
      col.r += uHeartbeat * smoothstep(0.35, 0.75, dist) * 0.45;

      fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`;

  const VS_UNLIT = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 aPos;
    layout(location=2) in vec2 aUv;
    uniform mat4 uVP;
    uniform mat4 uModel;
    out vec2 vUv;
    void main() {
      vUv = aUv;
      gl_Position = uVP * uModel * vec4(aPos, 1.0);
    }`;

  const FS_UNLIT = `#version 300 es
    precision mediump float;
    in vec2 vUv;
    uniform vec4 uColor;
    uniform sampler2D uTex;
    uniform float uUseTex;
    out vec4 fragColor;
    void main() {
      vec4 c = uColor;
      if (uUseTex > 0.5) {
        c *= texture(uTex, vUv);
      }
      if (c.a < 0.02) discard;
      fragColor = c;
    }`;

  const VS_UNLIT_INSTANCED = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 aPos;
    layout(location=2) in vec2 aUv;
    layout(location=3) in vec4 aInstPosYaw;
    layout(location=4) in vec4 aInstScaleAlpha;
    layout(location=5) in vec4 aInstColor;
    uniform mat4 uVP;
    out vec2 vUv;
    out vec4 vColor;
    void main() {
      vUv = aUv;
      vColor = vec4(aInstColor.rgb, aInstScaleAlpha.w);
      vec3 sp = aPos * aInstScaleAlpha.xyz;
      float sy = sin(aInstPosYaw.w);
      float cy = cos(aInstPosYaw.w);
      vec3 wp = vec3(
        sp.x * cy + sp.z * sy + aInstPosYaw.x,
        sp.y + aInstPosYaw.y,
        -sp.x * sy + sp.z * cy + aInstPosYaw.z
      );
      gl_Position = uVP * vec4(wp, 1.0);
    }`;

  const FS_UNLIT_INSTANCED = `#version 300 es
    precision mediump float;
    in vec2 vUv;
    in vec4 vColor;
    uniform sampler2D uTex;
    uniform float uUseTex;
    out vec4 fragColor;
    void main() {
      vec4 c = vColor;
      if (uUseTex > 0.5) {
        c *= texture(uTex, vUv);
      }
      if (c.a < 0.02) discard;
      fragColor = c;
    }`;

  // Procedural 3D Sky Dome Shader (Sunny Azure + Soft Clouds, Fiery Sunset, Starry Night)
  const VS_SKY = `#version 300 es
    precision highp float;
    layout(location=0) in vec2 aPos;
    uniform vec3 uCamRight;
    uniform vec3 uCamUp;
    uniform vec3 uCamFwd;
    uniform float uTanHalfFov;
    uniform float uAspect;
    out vec3 vRayDir;
    void main() {
      vRayDir = uCamFwd + uCamRight * (aPos.x * uTanHalfFov * uAspect) + uCamUp * (aPos.y * uTanHalfFov);
      gl_Position = vec4(aPos, 0.9999, 1.0);
    }`;

  const FS_SKY = `#version 300 es
    precision highp float;
    in vec3 vRayDir;
    uniform vec3 uSunDir;
    uniform vec3 uSkyColor;
    uniform vec3 uFogColor;
    uniform float uDaylight;
    uniform float uTime;
    out vec4 fragColor;

    float hashSky(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }
    float noiseSky(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hashSky(i), hashSky(i + vec2(1.0, 0.0)), f.x),
        mix(hashSky(i + vec2(0.0, 1.0)), hashSky(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }

    void main() {
      vec3 dir = normalize(vRayDir);
      vec3 sDir = normalize(uSunDir);
      float h = clamp(dir.y, -0.2, 1.0);
      float horizonT = smoothstep(-0.04, 0.52, h);

      float sunsetBand = clamp(1.0 - abs(uDaylight - 0.52) * 2.2, 0.0, 1.0);
      vec3 zenithNight = vec3(0.03, 0.055, 0.13);
      vec3 zenithSunset = vec3(0.22, 0.17, 0.42);
      vec3 zenithDay = vec3(0.16, 0.46, 0.88);
      vec3 zenith = mix(mix(zenithNight, zenithDay, uDaylight), zenithSunset, sunsetBand * 0.88);

      vec3 horCol = mix(uFogColor, vec3(0.95, 0.50, 0.24), sunsetBand * 0.72);
      vec3 sky = mix(horCol, zenith, pow(horizonT, 0.72));

      float sunDot = max(dot(dir, sDir), 0.0);
      float sunHalo = pow(sunDot, 7.0) * (0.28 + 0.52 * sunsetBand + 0.22 * uDaylight);
      float sunDisc = smoothstep(0.9965, 0.9986, sunDot) * smoothstep(-0.06, 0.08, dir.y);
      vec3 sunGlowCol = mix(vec3(0.85, 0.92, 1.0), mix(vec3(1.0, 0.58, 0.22), vec3(1.0, 0.96, 0.80), uDaylight), clamp(uDaylight * 1.4, 0.0, 1.0));
      sky += sunGlowCol * sunHalo + sunGlowCol * sunDisc * 1.45;

      // Crisp Night Moon Disc + Cool Atmospheric Halo
      if (uDaylight < 0.35) {
        float nightVis = 1.0 - smoothstep(0.10, 0.35, uDaylight);
        vec3 moonVec = normalize(vec3(-0.34, 0.52, -0.78));
        float mDot = max(dot(dir, moonVec), 0.0);
        float mHalo = pow(mDot, 16.0) * 0.26 * nightVis;
        float mDisc = smoothstep(0.9982, 0.9992, mDot) * nightVis;
        sky += vec3(0.55, 0.72, 0.98) * mHalo + vec3(0.92, 0.96, 1.05) * mDisc * 1.15;
      }

      // Dual-layer atmospheric clouds (sun/sunset-lit in day, soft silver-blue moonlight edge at night)
      if (dir.y > 0.015) {
        vec2 cuv1 = dir.xz / (dir.y + 0.18) * 1.32 + vec2(uTime * 0.012, uTime * 0.004);
        vec2 cuv2 = dir.xz / (dir.y + 0.24) * 2.45 - vec2(uTime * 0.008, -uTime * 0.005);
        float c1 = noiseSky(cuv1) * 0.65 + noiseSky(cuv1 * 2.3) * 0.35;
        float c2 = noiseSky(cuv2) * 0.70 + noiseSky(cuv2 * 2.1) * 0.30;
        float cVal = c1 * 0.68 + c2 * 0.32;
        float cMask = smoothstep(0.53, 0.82, cVal) * smoothstep(0.015, 0.18, dir.y) * smoothstep(0.92, 0.28, dir.y);
        float silverEdge = pow(sunDot, 4.0) * 0.32;
        vec3 dayCloud = mix(vec3(0.95, 0.97, 1.0), vec3(1.0, 0.74, 0.50), sunsetBand * 0.85) + vec3(silverEdge);
        vec3 nightCloud = vec3(0.10, 0.16, 0.28);
        vec3 cloudCol = mix(nightCloud, dayCloud, clamp(uDaylight * 1.35, 0.0, 1.0));
        float cloudAlpha = mix(0.24, 0.56, uDaylight);
        sky = mix(sky, cloudCol, cMask * cloudAlpha);
      }

      // Distant Anatolian / Bosphorus Hill Ridge Silhouette along the horizon
      float az = atan(dir.z, dir.x);
      float ridgeH = 0.024
        + 0.022 * sin(az * 3.0 + 0.7)
        + 0.013 * sin(az * 7.0 - 1.3)
        + 0.007 * cos(az * 13.0 + 2.1);
      float ridgeMask = smoothstep(ridgeH + 0.006, ridgeH - 0.004, dir.y) * smoothstep(-0.06, 0.005, dir.y);
      vec3 ridgeCol = mix(vec3(0.045, 0.065, 0.12), mix(vec3(0.26, 0.20, 0.32), vec3(0.32, 0.44, 0.58), uDaylight), clamp(uDaylight * 1.1, 0.0, 1.0));
      ridgeCol = mix(ridgeCol, horCol, 0.48);
      sky = mix(sky, ridgeCol, ridgeMask * 0.86);

      // Twinkling stars in night sky (above horizon ridge)
      if (dir.y > 0.055 && uDaylight < 0.32) {
        vec2 suv = floor(dir.xz / (dir.y + 0.35) * 128.0);
        float st = hashSky(suv);
        float starMask = smoothstep(0.986, 0.998, st) * smoothstep(0.055, 0.28, dir.y) * (1.0 - uDaylight / 0.32);
        sky += vec3(0.85, 0.92, 1.0) * starMask * (0.55 + 0.45 * sin(uTime * 2.4 + st * 40.0));
      }

      fragColor = vec4(sky, 1.0);
    }`;

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn("Shader error:", gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function linkProgram(vsSrc, fsSrc) {
    const vs = compileShader(gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const p = gl.createProgram();
    if (!p) return null;
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.warn("Program link error:", gl.getProgramInfoLog(p));
      gl.deleteProgram(p);
      return null;
    }
    return p;
  }

  function createVAO(positions, normals, uvs, indices) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const pb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    const nb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, nb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

    const ub = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, ub);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    gl.bindVertexArray(null);
    return { vao, count: indices.length };
  }

  // Watertight Tapered/Sloped Prism with strictly verified CCW outward winding
  function buildSlopeBox(w, h, d, topScaleX = 1.0, topScaleZ = 1.0, topShiftZ = 0.0) {
    const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
    const thw = hw * topScaleX, thd = hd * topScaleZ;
    const pos = [], nrm = [], uv = [], idx = [];
    const faces = [
      // +Y top (CCW looking from +Y)
      [[-thw, hh, thd + topShiftZ], [thw, hh, thd + topShiftZ], [thw, hh, -thd + topShiftZ], [-thw, hh, -thd + topShiftZ], [0, 1, 0]],
      // -Y bottom (CCW looking from -Y)
      [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd], [0, -1, 0]],
      // +Z front (CCW looking from +Z)
      [[-hw, -hh, hd], [hw, -hh, hd], [thw, hh, thd + topShiftZ], [-thw, hh, thd + topShiftZ], [0, 0.35, 0.94]],
      // -Z back (CCW looking from -Z)
      [[hw, -hh, -hd], [-hw, -hh, -hd], [-thw, hh, -thd + topShiftZ], [thw, hh, -thd + topShiftZ], [0, 0.35, -0.94]],
      // +X right (CCW looking from +X)
      [[hw, -hh, hd], [hw, -hh, -hd], [thw, hh, -thd + topShiftZ], [thw, hh, thd + topShiftZ], [0.94, 0.35, 0]],
      // -X left (CCW looking from -X)
      [[-hw, -hh, -hd], [-hw, -hh, hd], [-thw, hh, thd + topShiftZ], [-thw, hh, -thd + topShiftZ], [-0.94, 0.35, 0]]
    ];
    let vOff = 0;
    faces.forEach(f => {
      for (let k = 0; k < 4; k++) {
        pos.push(f[k][0], f[k][1], f[k][2]);
        nrm.push(f[4][0], f[4][1], f[4][2]);
        uv.push(k === 1 || k === 2 ? 1 : 0, k === 0 || k === 1 ? 1 : 0);
      }
      idx.push(vOff, vOff + 1, vOff + 2, vOff, vOff + 2, vOff + 3);
      vOff += 4;
    });
    return createVAO(pos, nrm, uv, idx);
  }

  // v6: Subdivided Tapered Chassis Prism with DYNAMIC_DRAW VBOs for real-time collision crumpling
  function buildDynamicChassis(w, h, d, topScaleX = 0.96, topScaleZ = 0.97) {
    const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
    const thw = hw * topScaleX, thd = hd * topScaleZ;
    const pos = [], nrm = [], uv = [], idx = [];

    function addSubdividedQuad(p00, p10, p11, p01, defNrm, segU, segV) {
      const base = pos.length / 3;
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV;
        for (let iu = 0; iu <= segU; iu++) {
          const u = iu / segU;
          const x = M.lerp(M.lerp(p00[0], p10[0], u), M.lerp(p01[0], p11[0], u), v);
          const y = M.lerp(M.lerp(p00[1], p10[1], u), M.lerp(p01[1], p11[1], u), v);
          const z = M.lerp(M.lerp(p00[2], p10[2], u), M.lerp(p01[2], p11[2], u), v);
          pos.push(x, y, z);
          nrm.push(defNrm[0], defNrm[1], defNrm[2]);
          uv.push(u, v);
        }
      }
      const stride = segU + 1;
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = base + iv * stride + iu;
          const b = a + 1;
          const c = a + stride + 1;
          const e = a + stride;
          idx.push(a, b, c, a, c, e);
        }
      }
    }

    // +Y top
    addSubdividedQuad([-thw, hh, thd], [thw, hh, thd], [thw, hh, -thd], [-thw, hh, -thd], [0, 1, 0], 4, 6);
    // -Y bottom
    addSubdividedQuad([-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd], [0, -1, 0], 4, 6);
    // +Z front
    addSubdividedQuad([-hw, -hh, hd], [hw, -hh, hd], [thw, hh, thd], [-thw, hh, thd], [0, 0.35, 0.94], 4, 2);
    // -Z back
    addSubdividedQuad([hw, -hh, -hd], [-hw, -hh, -hd], [-thw, hh, -thd], [thw, hh, -thd], [0, 0.35, -0.94], 4, 2);
    // +X right
    addSubdividedQuad([hw, -hh, hd], [hw, -hh, -hd], [thw, hh, -thd], [thw, hh, thd], [0.94, 0.35, 0], 6, 2);
    // -X left
    addSubdividedQuad([-hw, -hh, -hd], [-hw, -hh, hd], [-thw, hh, thd], [-thw, hh, -thd], [-0.94, 0.35, 0], 6, 2);

    const posArr = new Float32Array(pos);
    const nrmArr = new Float32Array(nrm);
    const origPos = new Float32Array(posArr);
    const origNrm = new Float32Array(nrmArr);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const posVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posVbo);
    gl.bufferData(gl.ARRAY_BUFFER, posArr, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    const nrmVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, nrmVbo);
    gl.bufferData(gl.ARRAY_BUFFER, nrmArr, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

    const uvVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);

    gl.bindVertexArray(null);
    return {
      vao,
      count: idx.length,
      posVbo,
      nrmVbo,
      positions: posArr,
      normals: nrmArr,
      originalPositions: origPos,
      originalNormals: origNrm,
      indices: idx
    };
  }

  function recomputeDynamicChassisNormals(mesh) {
    if (!mesh || !mesh.normals) return;
    const p = mesh.positions;
    const n = mesh.normals;
    const idx = mesh.indices;
    n.fill(0);
    for (let i = 0; i < idx.length; i += 3) {
      const i0 = idx[i] * 3, i1 = idx[i + 1] * 3, i2 = idx[i + 2] * 3;
      const ax = p[i1] - p[i0], ay = p[i1 + 1] - p[i0 + 1], az = p[i1 + 2] - p[i0 + 2];
      const bx = p[i2] - p[i0], by = p[i2 + 1] - p[i0 + 1], bz = p[i2 + 2] - p[i0 + 2];
      const nx = ay * bz - az * by;
      const ny = az * bx - ax * bz;
      const nz = ax * by - ay * bx;
      n[i0] += nx; n[i0 + 1] += ny; n[i0 + 2] += nz;
      n[i1] += nx; n[i1 + 1] += ny; n[i1 + 2] += nz;
      n[i2] += nx; n[i2 + 1] += ny; n[i2 + 2] += nz;
    }
    for (let i = 0; i < n.length; i += 3) {
      const len = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
      n[i] /= len; n[i + 1] /= len; n[i + 2] /= len;
    }
  }

  function spawnFlyingPart(type, wx, wy, wz, angle, color, baseVx = 0, baseVz = 0) {
    if (flyingParts.length > 26) flyingParts.shift();
    const outAng = Math.random() * Math.PI * 2;
    const spd = type === "wheel" ? (4.5 + Math.random() * 4.5) : (2.8 + Math.random() * 4.5);
    flyingParts.push({
      type,
      x: wx,
      y: Math.max(0.28, wy),
      z: wz,
      vx: baseVx * 0.52 + Math.cos(outAng) * spd,
      vy: type === "wheel" ? (2.2 + Math.random() * 1.8) : (2.6 + Math.random() * 2.4),
      vz: baseVz * 0.52 + Math.sin(outAng) * spd,
      rx: (Math.random() - 0.5) * 0.6,
      ry: angle || 0,
      rz: (Math.random() - 0.5) * 0.6,
      avx: (Math.random() - 0.5) * 6,
      avy: (Math.random() - 0.5) * 5,
      avz: (Math.random() - 0.5) * 6,
      color: color || [0.2, 0.22, 0.26],
      life: type === "wheel" ? 4.5 : 3.0
    });
  }

  function spawnGlassShatter(wx, wy, wz, count = 10) {
    for (let i = 0; i < count; i++) {
      if (flyingParts.length > 38) flyingParts.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.4 + Math.random() * 4.8;
      flyingParts.push({
        type: "glass",
        x: wx + (Math.random() - 0.5) * 0.7,
        y: wy + Math.random() * 0.3,
        z: wz + (Math.random() - 0.5) * 0.7,
        vx: Math.cos(ang) * spd,
        vy: 1.8 + Math.random() * 2.8,
        vz: Math.sin(ang) * spd,
        rx: Math.random() * 4,
        ry: Math.random() * 4,
        rz: Math.random() * 4,
        avx: (Math.random() - 0.5) * 14,
        avy: (Math.random() - 0.5) * 14,
        avz: (Math.random() - 0.5) * 14,
        color: [0.68, 0.88, 1.0],
        life: 1.3
      });
    }
  }

  function spawnImpactDebris(wx, wz, color, force = 12) {
    addDebrisBurst(wx, wz, color || [0.25, 0.28, 0.34], Math.min(8, Math.max(3, Math.round(force * 0.32))));
    if (force > 14.0) {
      spawnGlassShatter(wx, 0.95, wz, 6);
    }
  }

  function applyPlayerImpact(worldHitX, worldHitZ, impactForce, player) {
    if (!player || impactForce < 6.4) return;
    const nowT = performance.now() * 0.001;
    if (nowT - lastImpactTime < (impactForce > 26 ? 0.16 : 0.38)) return;
    lastImpactTime = nowT;

    const dx = worldHitX - player.x;
    const dz = worldHitZ - player.z;
    const ca = Math.cos(player.angle || 0);
    const sa = Math.sin(player.angle || 0);
    // Transform world delta into car-local space (+Z forward, +X right)
    const lx = M.clamp(dx * ca - dz * sa, -0.98, 0.98);
    const lz = M.clamp(dx * sa + dz * ca, -2.14, 2.14);
    const fwdX = sa, fwdZ = ca;
    const rightX = ca, rightZ = -sa;

    // 1. Real-time vertex crumpling on player's deformable chassis (tempered for progressive aging)
    const mesh = meshes.playerChassis;
    if (mesh && gl) {
      const p = mesh.positions;
      const op = mesh.originalPositions;
      const deformRadius = 1.35;
      const strength = Math.min(0.24, impactForce * 0.0085);
      for (let i = 0; i < p.length; i += 3) {
        const vx = p[i], vy = p[i + 1], vz = p[i + 2];
        const dist = Math.hypot(vx - lx, vz - lz);
        if (dist < deformRadius) {
          const falloff = Math.pow(1 - dist / deformRadius, 1.45);
          const toCenterLen = Math.hypot(vx, vz) || 1;
          const crumple = Math.sin(vx * 18 + vz * 11) * 0.028;
          const push = strength * falloff;
          p[i]     = Math.max(op[i] - 0.28, Math.min(op[i] + 0.28, vx - (vx / toCenterLen) * push + crumple));
          p[i + 1] = Math.max(op[i + 1] - 0.11, Math.min(op[i + 1] + 0.12, vy + Math.abs(crumple) * 0.85));
          p[i + 2] = Math.max(op[i + 2] - 0.30, Math.min(op[i + 2] + 0.30, vz - (vz / toCenterLen) * push + crumple));
        }
      }
      recomputeDynamicChassisNormals(mesh);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posVbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.positions);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.nrmVbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.normals);
    }

    // 2. Gradual cumulative wear & staggered mechanical aging (no instant destruction!)
    const gY = player.groundY || 0;
    damageState.damageLevel = Math.min(1.0, damageState.damageLevel + Math.min(0.085, impactForce * 0.0034));
    const dmg = damageState.damageLevel;

    // Frontal hit
    if (lz > 0.65) {
      if (lx <= 0.25 && (impactForce > 12.5 || dmg > 0.30) && !damageState.leftHeadlightBroken) {
        damageState.leftHeadlightBroken = true;
        spawnGlassShatter(worldHitX, gY + 0.7, worldHitZ, 6);
      }
      if (lx >= -0.25 && (impactForce > 13.5 || dmg > 0.44) && !damageState.rightHeadlightBroken) {
        damageState.rightHeadlightBroken = true;
        spawnGlassShatter(worldHitX, gY + 0.7, worldHitZ, 6);
      }
      if (impactForce > 13.5 || dmg > 0.25) damageState.bumperHanging = true;
      if ((impactForce > 24.0 || dmg > 0.68) && !damageState.bumperDetached) {
        damageState.bumperDetached = true;
        spawnFlyingPart("bumper", player.x + fwdX * 2.2, gY + 0.55, player.z + fwdZ * 2.2, player.angle, [0.14, 0.16, 0.20], player.vx, player.vz);
      }
      if (impactForce > 14.5 || dmg > 0.45) {
        damageState.hoodPop = Math.min(0.28, damageState.hoodPop + 0.055);
      }
      if (((impactForce > 24.0 && dmg > 0.78) || dmg > 0.84) && !damageState.hoodDetached) {
        damageState.hoodDetached = true;
        spawnFlyingPart("hood", player.x + fwdX * 1.3, gY + 1.0, player.z + fwdZ * 1.3, player.angle, [0.9, 0.92, 0.96], player.vx, player.vz);
      }
    }

    // Rear hit
    if (lz < -0.65) {
      if (impactForce > 13.5 || dmg > 0.28) damageState.rearBumperHanging = true;
      if ((impactForce > 24.0 || dmg > 0.70) && !damageState.rearBumperDetached) {
        damageState.rearBumperDetached = true;
        spawnFlyingPart("bumper", player.x - fwdX * 2.2, gY + 0.55, player.z - fwdZ * 2.2, player.angle, [0.14, 0.16, 0.20], player.vx, player.vz);
      }
      if (impactForce > 15.0 || dmg > 0.50) {
        damageState.trunkPop = Math.min(0.25, damageState.trunkPop + 0.055);
      }
      if (((impactForce > 24.0 && dmg > 0.80) || dmg > 0.86) && !damageState.trunkDetached) {
        damageState.trunkDetached = true;
        spawnFlyingPart("trunk", player.x - fwdX * 1.5, gY + 1.0, player.z - fwdZ * 1.5, player.angle, [0.85, 0.88, 0.94], player.vx, player.vz);
      }
      if ((impactForce > 17.0 || dmg > 0.62) && !damageState.rearGlassBroken) {
        damageState.rearGlassBroken = true;
        spawnGlassShatter(player.x - fwdX * 1.1, gY + 1.15, player.z - fwdZ * 1.1, 8);
      }
    }

    // Side / Mirror hit
    if (Math.abs(lx) > 0.46 && (impactForce > 12.0 || dmg > 0.42)) {
      if (lx < 0 && !damageState.leftMirrorBroken) {
        damageState.leftMirrorBroken = true;
        spawnFlyingPart("mirror", player.x - rightX * 1.0, gY + 0.95, player.z - rightZ * 1.0, player.angle, [0.85, 0.88, 0.92], player.vx, player.vz);
      } else if (lx > 0 && !damageState.rightMirrorBroken) {
        damageState.rightMirrorBroken = true;
        spawnFlyingPart("mirror", player.x + rightX * 1.0, gY + 0.95, player.z + rightZ * 1.0, player.angle, [0.85, 0.88, 0.92], player.vx, player.vz);
      }
    }

    // Windshield progressive crack -> shatter
    if ((impactForce > 15.0 || dmg > 0.42) && damageState.windshieldBroken < 2) {
      const nextGlass = dmg > 0.74 ? 2 : (dmg > 0.42 || impactForce > 15.0 ? 1 : 0);
      if (nextGlass > damageState.windshieldBroken) {
        damageState.windshieldBroken = nextGlass;
        spawnGlassShatter(player.x + fwdX * 0.55, gY + 1.22, player.z + fwdZ * 0.55, nextGlass === 2 ? 12 : 7);
      }
    }

    // Corner Wheel Wobble & Detachment ONLY after high cumulative wear (FL=0, FR=1, RL=2, RR=3)
    const wheelIdx = (lz >= 0 ? 0 : 2) + (lx >= 0 ? 1 : 0);
    const detachedCount = damageState.wheelDetached.filter(Boolean).length;
    if (impactForce > 14.0) {
      damageState.wheelWobble[wheelIdx] = Math.min(1.0, damageState.wheelWobble[wheelIdx] + 0.32);
      if (!damageState.wheelDetached[wheelIdx] && detachedCount < 2 &&
          dmg > 0.72 && damageState.wheelWobble[wheelIdx] >= 0.92) {
        damageState.wheelDetached[wheelIdx] = true;
        const ox = (wheelIdx % 2 === 0 ? -0.95 : 0.95);
        const oz = (wheelIdx < 2 ? 1.38 : -1.34);
        spawnFlyingPart(
          "wheel",
          player.x + fwdX * oz + rightX * ox,
          gY + 0.42,
          player.z + fwdZ * oz + rightZ * ox,
          player.angle,
          [0.16, 0.18, 0.22],
          player.vx,
          player.vz
        );
      }
    }

    // Progressive Steam (36%) -> Heavy Smoke (52%) -> Engine Fire ONLY at critical wear (88%+)
    if (dmg >= 0.36) damageState.engineSteamActive = true;
    if (dmg >= 0.52) damageState.heavySmokeActive = true;
    if (dmg >= 0.88) damageState.engineFireActive = true;

    // Wheel detachment pulls steering gently toward damaged side
    let pullDelta = -Math.sign(lx || 1) * Math.min(0.045, impactForce * 0.0018);
    if (damageState.wheelDetached[0] || damageState.wheelDetached[2]) pullDelta -= 0.03;
    if (damageState.wheelDetached[1] || damageState.wheelDetached[3]) pullDelta += 0.03;
    damageState.steeringPull = M.clamp(damageState.steeringPull + pullDelta, -0.20, 0.20);
  }

  function extinguishFire() {
    if (damageState.engineFireActive) {
      damageState.engineFireActive = false;
      damageState.heavySmokeActive = false;
      damageState.engineSteamActive = true;
      return true;
    }
    return false;
  }

  function setDamageLevel(norm) {
    const n = M.clamp(norm || 0, 0, 0.95);
    if (n <= 0.01) {
      repairPlayer();
      return;
    }
    damageState.damageLevel = n;
    damageState.bumperHanging = n >= 0.25;
    damageState.bumperDetached = n >= 0.68;
    damageState.rearBumperHanging = n >= 0.28;
    damageState.rearBumperDetached = n >= 0.70;
    damageState.leftHeadlightBroken = n >= 0.30;
    damageState.rightHeadlightBroken = n >= 0.44;
    damageState.leftMirrorBroken = n >= 0.42;
    damageState.rightMirrorBroken = n >= 0.58;
    damageState.hoodPop = n >= 0.45 ? Math.min(0.24, (n - 0.42) * 0.5) : 0;
    damageState.hoodDetached = n >= 0.78;
    damageState.trunkPop = n >= 0.50 ? Math.min(0.20, (n - 0.48) * 0.4) : 0;
    damageState.trunkDetached = n >= 0.80;
    damageState.windshieldBroken = n >= 0.74 ? 2 : (n >= 0.42 ? 1 : 0);
    damageState.rearGlassBroken = n >= 0.62;
    damageState.wheelWobble = [0, 0, 0, 0];
    damageState.wheelDetached = [false, false, false, false];
    damageState.steeringPull = n >= 0.52 ? 0.05 : 0;
    damageState.engineSteamActive = n >= 0.36;
    damageState.heavySmokeActive = n >= 0.52;
    damageState.engineFireActive = n >= 0.88;

    const mesh = meshes.playerChassis;
    if (mesh && gl && n < 0.25) {
      mesh.positions.set(mesh.originalPositions);
      mesh.normals.set(mesh.originalNormals);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posVbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.positions);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.nrmVbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.normals);
    }
  }

  function fieldPatchPlayer(reduceAmount = 0.35) {
    const next = Math.max(0, damageState.damageLevel - reduceAmount);
    if (next <= 0.05) {
      repairPlayer();
      return;
    }
    damageState.damageLevel = next;
    damageState.engineFireActive = false;
    damageState.heavySmokeActive = next >= 0.52;
    damageState.engineSteamActive = next >= 0.36;
    damageState.wheelWobble = [0, 0, 0, 0];
    damageState.wheelDetached = [false, false, false, false];
    damageState.steeringPull = 0;
    if (next < 0.25) damageState.bumperHanging = false;
    if (next < 0.28) damageState.rearBumperHanging = false;
    if (next < 0.45) damageState.hoodPop = 0;
    if (next < 0.50) damageState.trunkPop = 0;
    if (next < 0.68) damageState.bumperDetached = false;
    if (next < 0.70) damageState.rearBumperDetached = false;
  }

  function repairPlayer() {
    damageState.damageLevel = 0;
    damageState.bumperHanging = false;
    damageState.bumperDetached = false;
    damageState.rearBumperHanging = false;
    damageState.rearBumperDetached = false;
    damageState.leftHeadlightBroken = false;
    damageState.rightHeadlightBroken = false;
    damageState.leftMirrorBroken = false;
    damageState.rightMirrorBroken = false;
    damageState.hoodPop = 0;
    damageState.hoodDetached = false;
    damageState.trunkPop = 0;
    damageState.trunkDetached = false;
    damageState.windshieldBroken = 0;
    damageState.rearGlassBroken = false;
    damageState.wheelWobble = [0, 0, 0, 0];
    damageState.wheelDetached = [false, false, false, false];
    damageState.steeringPull = 0;
    damageState.engineSteamActive = false;
    damageState.heavySmokeActive = false;
    damageState.engineFireActive = false;

    const mesh = meshes.playerChassis;
    if (mesh && gl) {
      mesh.positions.set(mesh.originalPositions);
      mesh.normals.set(mesh.originalNormals);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posVbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.positions);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.nrmVbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.normals);
    }
  }

  function getDamageState() {
    return {
      damagePct: Math.round(damageState.damageLevel * 100),
      steeringPull: damageState.steeringPull,
      bumperHanging: damageState.bumperHanging,
      bumperDetached: damageState.bumperDetached,
      leftHeadlightBroken: damageState.leftHeadlightBroken,
      rightHeadlightBroken: damageState.rightHeadlightBroken,
      windshieldBroken: damageState.windshieldBroken,
      wheelDetached: damageState.wheelDetached.slice(),
      wheelsLost: damageState.wheelDetached.filter(Boolean).length,
      engineSteamActive: damageState.engineSteamActive,
      engineFireActive: damageState.engineFireActive
    };
  }

  // Smooth Beveled/Chamfered Box with strictly verified CCW outward winding (Pixar-stylized chunky automotive look)
  function buildBeveledBox(w, h, d, bevel = 0.09, topScaleX = 1.0, topScaleZ = 1.0, topShiftZ = 0.0, segs = 6) {
    const hx = w * 0.5, hy = h * 0.5, hz = d * 0.5;
    const r = Math.min(bevel, hx * 0.42, hy * 0.42, hz * 0.42);
    const ixMax = Math.max(0, hx - r), iyMax = Math.max(0, hy - r), izMax = Math.max(0, hz - r);
    const pos = [], nrm = [], uv = [], idx = [];

    function projectPoint(px, py, pz) {
      const ix = M.clamp(px, -ixMax, ixMax);
      const iy = M.clamp(py, -iyMax, iyMax);
      const iz = M.clamp(pz, -izMax, izMax);
      let dx = px - ix, dy = py - iy, dz = pz - iz;
      const len = Math.hypot(dx, dy, dz);
      let ox, oy, oz, nx, ny, nz;
      if (len > 1e-6) {
        nx = dx / len; ny = dy / len; nz = dz / len;
        ox = ix + nx * r; oy = iy + ny * r; oz = iz + nz * r;
      } else {
        ox = px; oy = py; oz = pz;
        const ax = Math.abs(px / (hx || 1)), ay = Math.abs(py / (hy || 1)), az = Math.abs(pz / (hz || 1));
        if (ay >= ax && ay >= az) { nx = 0; ny = Math.sign(py) || 1; nz = 0; }
        else if (ax >= az) { nx = Math.sign(px) || 1; ny = 0; nz = 0; }
        else { nx = 0; ny = 0; nz = Math.sign(pz) || 1; }
      }
      const t = M.clamp((oy + hy) / (2 * hy || 1), 0, 1);
      ox *= M.lerp(1, topScaleX, t);
      oz = oz * M.lerp(1, topScaleZ, t) + topShiftZ * t;
      return [ox, oy, oz, nx, ny, nz];
    }

    function addFace(p00, p10, p11, p01) {
      const base = pos.length / 3;
      for (let iv = 0; iv <= segs; iv++) {
        const v = iv / segs;
        for (let iu = 0; iu <= segs; iu++) {
          const u = iu / segs;
          const px = M.lerp(M.lerp(p00[0], p10[0], u), M.lerp(p01[0], p11[0], u), v);
          const py = M.lerp(M.lerp(p00[1], p10[1], u), M.lerp(p01[1], p11[1], u), v);
          const pz = M.lerp(M.lerp(p00[2], p10[2], u), M.lerp(p01[2], p11[2], u), v);
          const [ox, oy, oz, nx, ny, nz] = projectPoint(px, py, pz);
          pos.push(ox, oy, oz);
          nrm.push(nx, ny, nz);
          uv.push(u, v);
        }
      }
      const stride = segs + 1;
      for (let iv = 0; iv < segs; iv++) {
        for (let iu = 0; iu < segs; iu++) {
          const a = base + iv * stride + iu;
          const b = a + 1;
          const c = a + stride + 1;
          const e = a + stride;
          idx.push(a, b, c, a, c, e);
        }
      }
    }

    addFace([-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]);     // +Y
    addFace([-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]); // -Y
    addFace([-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]);     // +Z
    addFace([hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]); // -Z
    addFace([hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]);     // +X
    addFace([-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]); // -X

    return createVAO(pos, nrm, uv, idx);
  }

  // Mathematically verified CCW closed-profile lathe mesh around X-axis for smooth 36-segment curved rubber tires
  function buildTireMesh(rad = 0.39, innerR = 0.235, width = 0.33, segs = 36) {
    const pos = [], nrm = [], uv = [], idx = [];
    const hw = width * 0.5;
    // Smooth 11-point curved shoulder & sidewall profile going CCW in (x, r)
    const prof = [
      [ hw * 0.62, rad ],
      [-hw * 0.62, rad ],
      [-hw * 0.86, rad * 0.97],
      [-hw * 0.97, rad * 0.90],
      [-hw * 1.00, rad * 0.77],
      [-hw * 0.86, innerR],
      [ hw * 0.86, innerR],
      [ hw * 1.00, rad * 0.77],
      [ hw * 0.97, rad * 0.90],
      [ hw * 0.86, rad * 0.97],
      [ hw * 0.62, rad ]
    ];
    for (let k = 0; k < prof.length - 1; k++) {
      const [x0, r0] = prof[k];
      const [x1, r1] = prof[k + 1];
      const dx = x1 - x0;
      const dr = r1 - r0;
      const nLen = Math.hypot(dr, -dx) || 1;
      const nx = dr / nLen;
      const nr = -dx / nLen;
      const base = pos.length / 3;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        pos.push(x0, ca * r0, sa * r0, x1, ca * r1, sa * r1);
        nrm.push(nx, ca * nr, sa * nr, nx, ca * nr, sa * nr);
        uv.push(i / segs, k / 10, i / segs, (k + 1) / 10);
      }
      for (let i = 0; i < segs; i++) {
        const b = base + i * 2;
        idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    return createVAO(pos, nrm, uv, idx);
  }

  // Deep-dish stepped metallic rim barrel & outer lip around X-axis (32 segs, verified outward CCW winding)
  function buildRimBarrelMesh(innerR = 0.19, outerR = 0.255, width = 0.29, segs = 32) {
    const pos = [], nrm = [], uv = [], idx = [];
    const hw = width * 0.5;
    const prof = [
      [ hw * 0.99, outerR ],
      [ hw * 0.82, outerR * 0.96 ],
      [ hw * 0.58, innerR ],
      [-hw * 0.58, innerR ],
      [-hw * 0.82, outerR * 0.96 ],
      [-hw * 0.99, outerR ],
      [-hw * 0.99, outerR * 0.90 ],
      [-hw * 0.56, innerR * 0.92 ],
      [ hw * 0.56, innerR * 0.92 ],
      [ hw * 0.99, outerR * 0.90 ],
      [ hw * 0.99, outerR ]
    ];
    for (let k = 0; k < prof.length - 1; k++) {
      const [x0, r0] = prof[k];
      const [x1, r1] = prof[k + 1];
      const dx = x1 - x0;
      const dr = r1 - r0;
      const nLen = Math.hypot(dr, -dx) || 1;
      const nx = dr / nLen;
      const nr = -dx / nLen;
      const base = pos.length / 3;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        pos.push(x0, ca * r0, sa * r0, x1, ca * r1, sa * r1);
        nrm.push(nx, ca * nr, sa * nr, nx, ca * nr, sa * nr);
        uv.push(i / segs, 0, i / segs, 1);
      }
      for (let i = 0; i < segs; i++) {
        const b = base + i * 2;
        idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    return createVAO(pos, nrm, uv, idx);
  }

  // Fallback combined wheel for flying detached wheel debris
  function buildSculptedWheel(rad = 0.38, width = 0.32, segs = 22) {
    return buildTireMesh(rad, rad * 0.58, width, segs);
  }

  function buildCylinder(radTop, radBot, height, segs = 18, axis = "y") {
    const pos = [], nrm = [], uv = [], idx = [];
    const hh = height * 0.5;
    // Side barrel (CCW outward)
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      if (axis === "x") {
        pos.push(hh, ca * radTop, sa * radTop, -hh, ca * radBot, sa * radBot);
        nrm.push(0, ca, sa, 0, ca, sa);
      } else {
        pos.push(ca * radTop, hh, -sa * radTop, ca * radBot, -hh, -sa * radBot);
        nrm.push(ca, 0, -sa, ca, 0, -sa);
      }
      uv.push(i / segs, 0, i / segs, 1);
    }
    for (let i = 0; i < segs; i++) {
      const b = i * 2;
      idx.push(b, b + 1, b + 3, b, b + 3, b + 2);
    }

    // Caps (with rim UV mapping for wheels!)
    [-1, 1].forEach(dir => {
      const r = dir > 0 ? radTop : radBot;
      const centerIdx = pos.length / 3;
      if (axis === "x") {
        pos.push(dir * hh, 0, 0);
        nrm.push(dir, 0, 0);
      } else {
        pos.push(0, dir * hh, 0);
        nrm.push(0, dir, 0);
      }
      uv.push(0.5, 0.5);

      const ringStart = pos.length / 3;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2 * (dir > 0 ? 1 : -1);
        const ca = Math.cos(a), sa = Math.sin(a);
        if (axis === "x") {
          pos.push(dir * hh, ca * r, sa * r);
          nrm.push(dir, 0, 0);
          uv.push(0.5 + ca * 0.48, 0.5 + sa * 0.48);
        } else {
          pos.push(ca * r, dir * hh, -sa * r);
          nrm.push(0, dir, 0);
          uv.push(0.5 + ca * 0.48, 0.5 - sa * 0.48);
        }
      }
      for (let i = 0; i < segs; i++) {
        idx.push(centerIdx, ringStart + i, ringStart + i + 1);
      }
    });

    return createVAO(pos, nrm, uv, idx);
  }

  // Horizontal Quad strictly CCW looking from +Y (normal = [0, 1, 0])
  function buildQuad() {
    return createVAO(
      [-0.5, 0, 0.5,  0.5, 0, 0.5,  0.5, 0, -0.5,  -0.5, 0, -0.5],
      [0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0],
      [0, 1,  1, 1,  1, 0,  0, 0],
      [0, 1, 2, 0, 2, 3]
    );
  }

  function buildVerticalPlane() {
    return createVAO(
      [-0.5, -0.5, 0,  0.5, -0.5, 0,  0.5, 0.5, 0,  -0.5, 0.5, 0],
      [0, 0, 1,  0, 0, 1,  0, 0, 1,  0, 0, 1],
      [0, 1,  1, 1,  1, 0,  0, 0],
      [0, 1, 2, 0, 2, 3]
    );
  }

  // Modül B: Volumetric Cone Geometry with uv.y 0 (lamp) -> 1 (beam tip)
  function buildHeadlightCone(radNear = 0.24, radFar = 2.6, length = 14.0, segs = 16) {
    const pos = [], nrm = [], uv = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      pos.push(ca * radNear, sa * radNear, 0);
      nrm.push(ca, sa * 0.6, 0.15);
      uv.push(i / segs, 0.0);

      pos.push(ca * radFar, sa * radFar * 0.42 - 0.35, length);
      nrm.push(ca, sa * 0.6, 0.15);
      uv.push(i / segs, 1.0);
    }
    for (let i = 0; i < segs; i++) {
      const b = i * 2;
      idx.push(b, b + 1, b + 3, b, b + 3, b + 2);
    }
    return createVAO(pos, nrm, uv, idx);
  }

  // Dual-Shell Volumetric Exhaust Backfire Plume extending rearward along -Z (uv.y 0=tip -> 1=tail)
  function buildExhaustPlumeMesh(segs = 18) {
    const pos = [], nrm = [], uv = [], idx = [];
    const rings = [
      { z: 0.0, r: 0.56, v: 0.0 },
      { z: -0.22, r: 1.00, v: 0.22 },
      { z: -0.58, r: 0.72, v: 0.58 },
      { z: -1.00, r: 0.14, v: 1.0 }
    ];
    const shells = [1.0, 0.58];
    shells.forEach(sc => {
      const baseV = pos.length / 3;
      for (let ri = 0; ri < rings.length; ri++) {
        const rg = rings[ri];
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          pos.push(ca * rg.r * sc, sa * rg.r * sc, rg.z * (sc < 0.8 ? 0.82 : 1.0));
          nrm.push(ca, sa, -0.25);
          uv.push(i / segs, rg.v);
        }
      }
      const stride = segs + 1;
      for (let ri = 0; ri < rings.length - 1; ri++) {
        for (let i = 0; i < segs; i++) {
          const a = baseV + ri * stride + i;
          const b = a + stride;
          idx.push(a, b, b + 1, a, b + 1, a + 1);
        }
      }
    });
    return createVAO(pos, nrm, uv, idx);
  }

  // Modül E: Turf.js-style Road & Elevated Bridge Ribbon Extrusion with continuous UV mapping
  function buildRoadRibbonGeometry(points2D, roadWidth = 9.0, yOffset = 0.02, latShift = 0.0, heights = null) {
    const positions = [], normals = [], uvs = [], indices = [];
    let accumulatedLength = 0;

    for (let i = 0; i < points2D.length; i++) {
      const curr = points2D[i];
      const prev = points2D[Math.max(0, i - 1)];
      const next = points2D[Math.min(points2D.length - 1, i + 1)];

      if (i > 0) accumulatedLength += Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);

      const tx = next[0] - prev[0];
      const tz = next[1] - prev[1];
      const len = Math.hypot(tx, tz) || 1;
      const nx = -tz / len;
      const nz = tx / len;

      const cx = curr[0] + nx * latShift;
      const cz = curr[1] + nz * latShift;
      const cy = yOffset + (heights && heights[i] !== undefined ? heights[i] : 0);
      const halfW = roadWidth * 0.5;
      positions.push(cx + nx * halfW, cy, cz + nz * halfW);
      positions.push(cx - nx * halfW, cy, cz - nz * halfW);
      normals.push(0, 1, 0, 0, 1, 0);

      const vCoord = accumulatedLength / Math.max(4, roadWidth);
      uvs.push(0, vCoord, 1, vCoord);

      if (i < points2D.length - 1) {
        const base = i * 2;
        // Strictly CCW winding looking down from +Y so roads & sidewalks are never back-face culled!
        indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
      }
    }
    return createVAO(positions, normals, uvs, indices);
  }

  function buildFullscreenQuad() {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const pb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return { vao, count: 4 };
  }

  // Procedural Canvas2D Textures delegated cleanly to window.ProceduralTextures
  const PT = () => window.ProceduralTextures;
  function uploadTexture(srcCanvas, repeat = false) {
    return PT().uploadTexture(gl, srcCanvas, repeat);
  }
  function createCarRearTexture(city, variant) {
    return PT().createCarRearTexture(gl, city, variant);
  }
  function createPlateOnlyTexture(city, variant) {
    return PT().createPlateOnlyTexture(gl, city, variant);
  }
  function createSignTexture(text, style, isShop = false) {
    return PT().createSignTexture(gl, text, style, isShop);
  }
  function createStickerTexture(text) {
    return PT().createStickerTexture(gl, text);
  }
  function createGlowTexture(r, g, b, innerAlpha = 0.75) {
    return PT().createGlowTexture(gl, r, g, b, innerAlpha);
  }

  function buildInstancedUnlitVAO(isVerticalPlane, maxInstances) {
    const pos = isVerticalPlane
      ? new Float32Array([-0.5, -0.5, 0,  0.5, -0.5, 0,  0.5, 0.5, 0,  -0.5, 0.5, 0])
      : new Float32Array([-0.5, 0, 0.5,  0.5, 0, 0.5,  0.5, 0, -0.5,  -0.5, 0, -0.5]);
    const uv = new Float32Array([0, 1,  1, 1,  1, 0,  0, 0]);
    const idx = new Uint16Array([0, 1, 2, 0, 2, 3]);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const pb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    const ub = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, ub);
    gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

    const instBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    gl.bufferData(gl.ARRAY_BUFFER, maxInstances * 48, gl.DYNAMIC_DRAW);
    const stride = 48; // 12 floats: [x, y, z, yaw, sx, sy, sz, alpha, r, g, b, pad]
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 4, gl.FLOAT, false, stride, 0);
    gl.vertexAttribDivisor(3, 1);

    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 4, gl.FLOAT, false, stride, 16);
    gl.vertexAttribDivisor(4, 1);

    gl.enableVertexAttribArray(5);
    gl.vertexAttribPointer(5, 4, gl.FLOAT, false, stride, 32);
    gl.vertexAttribDivisor(5, 1);

    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, instBuf, count: 6, maxInstances };
  }

  function init(glCanvas, overlayCanvas) {
    canvas = glCanvas;
    fxCanvas = overlayCanvas;
    fxCtx = fxCanvas ? fxCanvas.getContext("2d") : null;

    gl = canvas.getContext("webgl2", { antialias: true, powerPreference: "high-performance", alpha: false }) ||
         canvas.getContext("webgl2", { antialias: false, alpha: false }) ||
         canvas.getContext("webgl2");
    if (!gl) return false;

    program = linkProgram(VS_PBR, FS_PBR);
    if (!program) return false;
    shadowProgram = linkProgram(VS_SHADOW, FS_SHADOW);
    skyProgram = linkProgram(VS_SKY, FS_SKY);
    unlitProgram = linkProgram(VS_UNLIT, FS_UNLIT);
    unlitInstancedProgram = linkProgram(VS_UNLIT_INSTANCED, FS_UNLIT_INSTANCED);
    headlightProgram = linkProgram(VS_HEADLIGHT, FS_HEADLIGHT);
    exhaustProgram = linkProgram(VS_EXHAUST, FS_EXHAUST);
    underglowProgram = linkProgram(VS_UNDERGLOW, FS_UNDERGLOW);
    bloomExtractProgram = linkProgram(VS_POST, FS_BLOOM_EXTRACT);
    bloomBlurProgram = linkProgram(VS_POST, FS_BLOOM_BLUR);
    postProgram = linkProgram(VS_POST, FS_POST);

    ["uVP", "uModel", "uLightVP", "uCamPos", "uBaseColor", "uMetalness", "uRoughness", "uClearcoat",
     "uEmissive", "uAlpha", "uMoonDir", "uMoonColor", "uSkyColor", "uGroundColor",
     "uFogColor", "uFogDensity", "uCarPos", "uCarFwd", "uSurfaceKind", "uRain", "uSnow",
     "uTime", "uTex", "uUseTex", "uUvScale", "uShadowMap", "uShadowTexel", "uShadowEnabled", "uEnvMode", "uDaylight", "uDetailTex",
     "uUnderglowColor", "uUnderglowIntensity", "uUnderglowMode", "uUnderglowSpeed", "uUnderglowDrift", "uPhotoSafe", "uHeadlightBoost"].forEach(u => {
      uniforms[u] = gl.getUniformLocation(program, u);
    });
    if (shadowProgram) {
      ["uLightVP", "uModel"].forEach(u => {
        shadowUniforms[u] = gl.getUniformLocation(shadowProgram, u);
      });
    }
    if (skyProgram) {
      ["uCamRight", "uCamUp", "uCamFwd", "uTanHalfFov", "uAspect", "uSunDir", "uSkyColor", "uFogColor", "uDaylight", "uTime"].forEach(u => {
        skyUniforms[u] = gl.getUniformLocation(skyProgram, u);
      });
    }
    if (unlitProgram) {
      ["uVP", "uModel", "uColor", "uTex", "uUseTex"].forEach(u => {
        unlitUniforms[u] = gl.getUniformLocation(unlitProgram, u);
      });
    }
    if (unlitInstancedProgram) {
      ["uVP", "uTex", "uUseTex"].forEach(u => {
        unlitInstancedUniforms[u] = gl.getUniformLocation(unlitInstancedProgram, u);
      });
    }
    if (headlightProgram) {
      ["uVP", "uModel", "uView", "uColor", "uIntensity"].forEach(u => {
        headlightUniforms[u] = gl.getUniformLocation(headlightProgram, u);
      });
    }
    if (exhaustProgram) {
      ["uVP", "uModel", "uView", "uTime", "uIntensity", "uIsNos", "uSeed"].forEach(u => {
        exhaustUniforms[u] = gl.getUniformLocation(exhaustProgram, u);
      });
    }
    if (underglowProgram) {
      ["uVP", "uModel", "uColor", "uIntensity", "uMode", "uSpeed", "uTime", "uDrift", "uRain", "uAirFade", "uPhotoSafe"].forEach(u => {
        underglowUniforms[u] = gl.getUniformLocation(underglowProgram, u);
      });
    }
    if (bloomExtractProgram) {
      ["tDiffuse", "uThreshold"].forEach(u => {
        bloomExtractUniforms[u] = gl.getUniformLocation(bloomExtractProgram, u);
      });
    }
    if (bloomBlurProgram) {
      ["tTex", "uTexelDir"].forEach(u => {
        bloomBlurUniforms[u] = gl.getUniformLocation(bloomBlurProgram, u);
      });
    }
    if (postProgram) {
      ["tDiffuse", "tBloom", "uBloomStrength", "uNosAmount", "uVignette", "uHeartbeat", "uRetroMode", "uMotionBlur", "uDriftAmount", "uSpeedNorm", "uTime", "uPhotoSafe", "uDaylight", "uPhotoFilter", "uPhotoBrightness"].forEach(u => {
        postUniforms[u] = gl.getUniformLocation(postProgram, u);
      });
    }

    const VB = window.VehicleBuilder;
    // Sculpted Blender-style multi-part automotive geometries
    meshes.box = buildSlopeBox(1, 1, 1, 1, 1, 0);
    meshes.bevelBox = buildBeveledBox(1, 1, 1, 0.14, 1, 1, 0, 5);
    meshes.chassis = VB ? VB.buildSculptedChassis(gl, false) : buildBeveledBox(1.94, 0.50, 4.30, 0.11, 0.96, 0.98, 0, 6);
    meshes.playerChassis = VB ? VB.buildSculptedChassis(gl, true) : buildDynamicChassis(1.94, 0.50, 4.30, 0.96, 0.98);
    meshes.hood = VB ? VB.buildSculptedHood(gl) : buildBeveledBox(1.80, 0.18, 1.48, 0.08, 0.94, 0.88, -0.07, 5);
    meshes.trunk = VB ? VB.buildSculptedTrunk(gl) : buildBeveledBox(1.80, 0.17, 1.12, 0.08, 0.94, 0.88, 0.06, 5);
    meshes.cabinSedan = VB ? VB.buildSculptedCabin(gl, "sedan") : buildBeveledBox(1.68, 0.54, 2.04, 0.10, 0.80, 0.74, -0.06, 5);
    meshes.cabinWagon = VB ? VB.buildSculptedCabin(gl, "wagon") : buildBeveledBox(1.70, 0.56, 2.86, 0.10, 0.84, 0.88, -0.02, 5);
    meshes.cabinCompact = VB ? VB.buildSculptedCabin(gl, "compact") : buildBeveledBox(1.62, 0.52, 1.84, 0.10, 0.80, 0.74, -0.04, 5);
    meshes.cabinEgea = VB ? VB.buildSculptedCabin(gl, "egea") : meshes.cabinSedan;
    meshes.roofCap = buildBeveledBox(1.38, 0.075, 1.46, 0.036, 0.93, 0.92, 0, 4);
    meshes.bumper = buildBeveledBox(1.98, 0.22, 0.30, 0.08, 0.95, 0.92, 0, 5);
    meshes.frontBumper = VB ? VB.buildMoldedBumper(gl, 1) : meshes.bumper;
    meshes.rearBumper = VB ? VB.buildMoldedBumper(gl, -1) : meshes.bumper;
    meshes.wheelWell = buildCylinder(0.355, 0.355, 0.20, 24, "x");
    meshes.tire = buildTireMesh(0.355, 0.225, 0.30, 36);
    meshes.rimBarrel = buildRimBarrelMesh(0.212, 0.245, 0.28, 32);
    meshes.rimSpokes = VB ? {
      cms40: VB.buildRimSpokeMesh(gl, "cms40"),
      mangels: VB.buildRimSpokeMesh(gl, "mangels"),
      bbs: VB.buildRimSpokeMesh(gl, "bbs")
    } : null;
    meshes.exhaustPipe = (VB && VB.buildExhaustTipMesh) ? VB.buildExhaustTipMesh(gl) : null;
    meshes.steeringWheel = VB ? VB.buildSteeringWheelMesh(gl) : null;
    meshes.treeTrunkBase = VB ? VB.buildTreeTrunkBase(gl) : null;
    meshes.treeFoliageBase = VB ? VB.buildTreeFoliageBase(gl) : null;
    meshes.palmTrunkBase = VB ? VB.buildPalmTrunkBase(gl) : null;
    meshes.palmFrondsBase = VB ? VB.buildPalmFrondsBase(gl) : null;
    meshes.lampPoleBase = VB ? VB.buildLampPoleBase(gl) : null;
    meshes.lampHeadBase = VB ? VB.buildLampHeadBase(gl) : null;
    meshes.lipSpoiler = VB ? VB.buildSpoilerMesh(gl, "lip_spoiler") : null;
    meshes.ducktail = VB ? VB.buildSpoilerMesh(gl, "ducktail") : null;
    meshes.gtWing = VB ? VB.buildSpoilerMesh(gl, "gt_wing") : null;
    meshes.dragWing = VB ? VB.buildSpoilerMesh(gl, "drag_wing") : null;
    meshes.hubCap = buildCylinder(0.082, 0.082, 0.25, 20, "x");
    meshes.brakeDisc = buildCylinder(0.208, 0.208, 0.175, 24, "x");
    meshes.wheel = buildSculptedWheel(0.355, 0.30, 28);
    meshes.tower = buildCylinder(0.48, 0.56, 1.0, 20, "y");
    meshes.cone = buildCylinder(0.06, 1.0, 1.0, 16, "y");
    meshes.headlightBeam = buildHeadlightCone(0.22, 2.4, 14.5, 16);
    meshes.exhaustPlume = buildExhaustPlumeMesh(18);
    meshes.fsQuad = buildFullscreenQuad();
    meshes.quad = buildQuad();
    meshes.vplane = buildVerticalPlane();
    meshes.skidInst = buildInstancedUnlitVAO(false, MAX_SKIDS);
    meshes.particleInst = buildInstancedUnlitVAO(true, MAX_PARTICLES);

    // Rich Procedural Textures + Pre-Baked PBR Detail Map
    textures = PT().createTextureSuite(gl);

    meshes.glowWarm = createGlowTexture(245, 195, 110, 0.42);
    meshes.glowRed = createGlowTexture(255, 42, 84, 0.88);
    meshes.glowBlue = createGlowTexture(41, 121, 255, 0.88);
    meshes.glowCyan = createGlowTexture(0, 229, 255, 0.75);
    meshes.glowSmoke = createGlowTexture(235, 242, 252, 0.58);
    meshes.stickerTex = {};

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.frontFace(gl.CCW);

    setupShadowFBO();
    resize();
    if (window.GlbLoader && window.GlbLoader.preloadAllCarModels) {
      window.GlbLoader.preloadAllCarModels(gl);
    }
    if (typeof ResizeObserver !== "undefined" && canvas) {
      try {
        new ResizeObserver(() => resize()).observe(canvas);
      } catch (_) {}
    }
    return true;
  }

  function setupShadowFBO() {
    if (!gl) return;
    if (shadowFBO) { gl.deleteFramebuffer(shadowFBO); shadowFBO = null; }
    if (shadowTex) { gl.deleteTexture(shadowTex); shadowTex = null; }
    if (quality === "low") {
      shadowEnabled = false;
      return;
    }
    shadowSize = quality === "ultra" ? 1536 : (quality === "high" ? 1024 : 768);
    shadowTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, shadowSize, shadowSize, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.NONE);

    shadowFBO = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFBO);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);

    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      gl.bindTexture(gl.TEXTURE_2D, shadowTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT16, shadowSize, shadowSize, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_SHORT, null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
    }
    shadowEnabled = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  function createColorFBO(w, h) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fbo, tex };
  }

  function setupPostFBO(w, h) {
    if (!gl) return;
    if (postFBO) { gl.deleteFramebuffer(postFBO); postFBO = null; }
    if (postColorTex) { gl.deleteTexture(postColorTex); postColorTex = null; }
    if (postDepthRB) { gl.deleteRenderbuffer(postDepthRB); postDepthRB = null; }
    if (bloomFBO1) { gl.deleteFramebuffer(bloomFBO1); bloomFBO1 = null; }
    if (bloomTex1) { gl.deleteTexture(bloomTex1); bloomTex1 = null; }
    if (bloomFBO2) { gl.deleteFramebuffer(bloomFBO2); bloomFBO2 = null; }
    if (bloomTex2) { gl.deleteTexture(bloomTex2); bloomTex2 = null; }

    postColorTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, postColorTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    postDepthRB = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, postDepthRB);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);

    postFBO = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, postFBO);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, postColorTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, postDepthRB);

    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      postEnabled = false;
    }

    bloomW = Math.max(2, Math.floor(w * 0.25));
    bloomH = Math.max(2, Math.floor(h * 0.25));
    const b1 = createColorFBO(bloomW, bloomH);
    const b2 = createColorFBO(bloomW, bloomH);
    bloomFBO1 = b1.fbo; bloomTex1 = b1.tex;
    bloomFBO2 = b2.fbo; bloomTex2 = b2.tex;
    bloomEnabled = postEnabled && quality !== "low";

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  function resize() {
    if (!canvas) return;
    const cssW = Math.max(1, Math.floor(window.innerWidth || canvas.clientWidth || 1080));
    const cssH = Math.max(1, Math.floor(window.innerHeight || canvas.clientHeight || 1920));
    const rawDpr = window.devicePixelRatio || 1;
    currentDpr = Math.min(rawDpr, dprCap);
    const w = Math.max(1, Math.floor(cssW * currentDpr));
    const h = Math.max(1, Math.floor(cssH * currentDpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      setupPostFBO(w, h);
    }
    if (fxCanvas) {
      if (fxCanvas.width !== cssW || fxCanvas.height !== cssH) {
        fxCanvas.width = cssW;
        fxCanvas.height = cssH;
      }
    }
    if (gl) gl.viewport(0, 0, w, h);
  }

  function setQuality(q, photoSafe, retro, rShake, cbSafe) {
    quality = q || "high";
    photosensitiveSafe = !!photoSafe;
    if (retro !== undefined) retroMode = !!retro;
    if (rShake !== undefined) reduceShake = !!rShake;
    if (cbSafe !== undefined) colorblindSafe = !!cbSafe;
    maxDprCap = quality === "low" ? 1.0 : (quality === "med" ? 1.35 : (quality === "ultra" ? 2.0 : 1.75));
    dprCap = maxDprCap;
    slowFrameEma = 0.0167;
    recoveryTimer = 0;
    shadowCadence = 1;
    shadowFrameCounter = 0;
    hasCachedShadow = false;
    smoothMotionBlur = 0;
    smoothDriftBlur = 0;
    smoothCamRoll = 0;
    postEnabled = quality !== "low";
    bloomEnabled = quality !== "low";
    setupShadowFBO();
    resize();
    if (window.GlbLoader && window.GlbLoader.preloadAllCarModels) {
      window.GlbLoader.preloadAllCarModels(gl);
    }
  }

  function setAccessibility(opts) {
    if (!opts) return;
    if (opts.retroMode !== undefined) retroMode = !!opts.retroMode;
    if (opts.reduceShake !== undefined) reduceShake = !!opts.reduceShake;
    if (opts.colorblindSafe !== undefined) colorblindSafe = !!opts.colorblindSafe;
    if (opts.photosensitiveSafe !== undefined) photosensitiveSafe = !!opts.photosensitiveSafe;
  }

  function computeBridgePointHeights(rd) {
    if (!rd.bridge || !rd.deckHeight) return null;
    const RAMP_T = 0.19;
    const pts = rd.points;
    const n = pts.length;
    const cum = [0];
    for (let i = 1; i < n; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    const total = cum[n - 1] || 1;
    return cum.map(d => {
      const t = d / total;
      if (t < RAMP_T) {
        const u = t / RAMP_T;
        return rd.deckHeight * (0.5 - 0.5 * Math.cos(Math.PI * u));
      }
      if (t > 1 - RAMP_T) {
        const u = (1 - t) / RAMP_T;
        return rd.deckHeight * (0.5 - 0.5 * Math.cos(Math.PI * u));
      }
      return rd.deckHeight;
    });
  }

  function buildWorld(world) {
    if (!gl || !world) return;
    const roadRibbons = [];
    const bridgeGuardRails = [];
    const bridgeDeckSlabs = [];
    world.roads.forEach(rd => {
      if (rd.points && rd.points.length >= 2) {
        const heights = computeBridgePointHeights(rd);
        const sidewalkVao = buildRoadRibbonGeometry(rd.points, rd.width + 4.4, 0.015, 0, heights);
        const roadVao = buildRoadRibbonGeometry(rd.points, rd.width, 0.032, 0, heights);
        const rails = rd.tramway ? [
          buildRoadRibbonGeometry(rd.points, 0.16, 0.044, -1.15, heights),
          buildRoadRibbonGeometry(rd.points, 0.16, 0.044, 1.15, heights)
        ] : null;
        roadRibbons.push({
          cobblestone: !!rd.cobblestone,
          primary: (rd.lanes || 2) >= 3,
          bridge: !!rd.bridge,
          coastal: !!rd.coastal,
          sidewalkVao,
          roadVao,
          rails
        });
        if (rd.bridge && heights) {
          for (let i = 0; i < rd.points.length - 1; i++) {
            const a = rd.points[i], b = rd.points[i + 1];
            const ha = heights[i], hb = heights[i + 1];
            const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
            const mh = (ha + hb) * 0.5;
            const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
            const ang = Math.atan2(b[0] - a[0], b[1] - a[1]);
            const pitch = Math.atan2(hb - ha, segLen || 1);
            const rx = Math.cos(ang), rz = -Math.sin(ang);
            bridgeDeckSlabs.push({
              x: mx,
              y: mh - 0.36,
              z: mz,
              rot: ang,
              pitch: -pitch,
              w: rd.width + 4.8,
              h: 0.72,
              len: segLen + 0.8,
              pierH: mh > 1.4 ? mh - 0.3 : 0,
              pierRx: rx,
              pierRz: rz,
              pierOff: rd.width * 0.42
            });
            if (mh >= 1.35) {
              [-1, 1].forEach(side => {
                const off = side * (rd.width * 0.5 + 0.5);
                bridgeGuardRails.push({
                  x: mx + rx * off,
                  y: mh + 0.6,
                  z: mz + rz * off,
                  rot: ang,
                  pitch: -pitch,
                  len: segLen + 0.5
                });
              });
            }
          }
        }
      }
    });

    const bnds = world.bounds || { minX: -400, maxX: 400, minZ: -400, maxZ: 400 };
    const perimeterBarriers = [];
    const span = 18;
    for (let x = bnds.minX; x < bnds.maxX; x += span) {
      const wSeg = Math.min(span, bnds.maxX - x);
      const cx = x + wSeg * 0.5;
      perimeterBarriers.push({ x: cx, z: bnds.minZ, rot: 0, w: wSeg, red: Math.floor(x / span) % 2 === 0 });
      perimeterBarriers.push({ x: cx, z: bnds.maxZ, rot: 0, w: wSeg, red: Math.floor(x / span) % 2 === 1 });
    }
    for (let z = bnds.minZ; z < bnds.maxZ; z += span) {
      const dSeg = Math.min(span, bnds.maxZ - z);
      const cz = z + dSeg * 0.5;
      perimeterBarriers.push({ x: bnds.minX, z: cz, rot: Math.PI * 0.5, w: dSeg, red: Math.floor(z / span) % 2 === 0 });
      perimeterBarriers.push({ x: bnds.maxX, z: cz, rot: Math.PI * 0.5, w: dSeg, red: Math.floor(z / span) % 2 === 1 });
    }

    // Outer skyline blocks outside city border so horizon never looks like an empty black void
    const outerSkyline = [];
    const waterZones = world.waterZones || [];
    let sSeed = 77;
    const sRand = () => { sSeed = (sSeed * 16807) % 2147483647; return (sSeed - 1) / 2147483646; };
    const padOut = 22;
    for (let k = 0; k < 115; k++) {
      const side = k % 4;
      let bx, bz;
      const distOut = 18 + sRand() * 145;
      if (side === 0) { bx = M.lerp(bnds.minX - 150, bnds.maxX + 150, sRand()); bz = bnds.minZ - distOut - padOut; }
      else if (side === 1) { bx = M.lerp(bnds.minX - 150, bnds.maxX + 150, sRand()); bz = bnds.maxZ + distOut + padOut; }
      else if (side === 2) { bx = bnds.minX - distOut - padOut; bz = M.lerp(bnds.minZ - 150, bnds.maxZ + 150, sRand()); }
      else { bx = bnds.maxX + distOut + padOut; bz = M.lerp(bnds.minZ - 150, bnds.maxZ + 150, sRand()); }
      let inWater = false;
      for (let wi = 0; wi < waterZones.length; wi++) {
        const wz = waterZones[wi];
        if (bx > wz.minX - 14 && bx < wz.maxX + 14) inWater = true;
      }
      if (!inWater) {
        outerSkyline.push({
          cx: bx, cz: bz,
          w: 22 + sRand() * 24,
          d: 22 + sRand() * 24,
          h: 18 + sRand() * 32,
          facadeTex: textures.facades[k % textures.facades.length],
          color: k % 2 === 0 ? "#46577A" : "#514668"
        });
      }
    }

    worldRenderData = {
      city: world.city,
      roads: world.roads,
      roadRibbons,
      intersections: world.intersections || [],
      roundabouts: world.roundabouts || [],
      trafficLights: world.trafficLights || [],
      streetProps: world.streetProps || [],
      blockPads: world.blockPads || [],
      parks: world.parks || [],
      bridgeGuardRails,
      bridgeDeckSlabs,
      waterZones,
      bounds: bnds,
      perimeterBarriers,
      outerSkyline,
      buildings: world.buildings,
      landmarks: world.landmarks,
      trees: world.trees || [],
      signs: [],
      lamps: world.lamps || [],
      spatial: world.spatial || null,
      cityBatches: null
    };

    textures.carRear = createCarRearTexture(world.city, "sahin");
    textures.doganRear = createCarRearTexture(world.city, "dogan");
    textures.murat131Rear = createCarRearTexture(world.city, "murat131");
    textures.serceRear = createCarRearTexture(world.city, "serce");
    textures.broadwayRear = createCarRearTexture(world.city, "broadway");
    textures.egeaRear = createCarRearTexture(world.city, "egea");
    textures.trPlates = {
      sahin: createPlateOnlyTexture(world.city, "sahin"),
      dogan: createPlateOnlyTexture(world.city, "dogan"),
      murat131: createPlateOnlyTexture(world.city, "murat131"),
      serce: createPlateOnlyTexture(world.city, "serce"),
      broadway: createPlateOnlyTexture(world.city, "broadway"),
      egea: createPlateOnlyTexture(world.city, "egea"),
      police: createPlateOnlyTexture(world.city, "police")
    };

    const signStyle = world.city === "ankara" ? "ankara" : (world.city === "izmir" ? "izmir" : "istanbul");
    const seenNames = new Set();
    world.roads.forEach(rd => {
      if (!seenNames.has(rd.name) && rd.points.length >= 2) {
        seenNames.add(rd.name);
        const p0 = rd.points[0], p1 = rd.points[1];
        const mx = (p0[0] + p1[0]) * 0.5;
        const mz = (p0[1] + p1[1]) * 0.5;
        const ang = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
        const off = rd.width * 0.5 + 2.0;
        worldRenderData.signs.push({
          x: mx + Math.cos(ang) * off,
          z: mz - Math.sin(ang) * off,
          rot: ang,
          tex: createSignTexture(rd.name, signStyle, false)
        });
      }
    });

    world.buildings.forEach((b, idx) => {
      const fIdx = b.facadeIdx !== undefined ? b.facadeIdx : idx;
      b.facadeTex = textures.facades[fIdx % textures.facades.length];
      if (b.shop) b.shopTex = createSignTexture(b.shop, signStyle, true);
    });

    if (window.CityBuilder && window.CityBuilder.buildCityBatches) {
      worldRenderData.cityBatches = window.CityBuilder.buildCityBatches(gl, {
        roads: world.roads,
        blockPads: world.blockPads || [],
        parks: world.parks || [],
        perimeterBarriers,
        buildings: world.buildings,
        outerSkyline,
        waterZones
      }, textures);
    }

    weatherDrops.length = 0;
    const count = quality === "low" ? 45 : 115;
    for (let i = 0; i < count; i++) {
      weatherDrops.push({
        x: (Math.random() - 0.5) * 70,
        y: Math.random() * 24,
        z: (Math.random() - 0.5) * 70,
        speed: 8 + Math.random() * 14
      });
    }
    skidHead = 0;
    skidCount = 0;
    particles.length = 0;
    particleOverwrite = 0;
    debrisList.length = 0;
    flyingParts.length = 0;
  }

  function addParticle(x, y, z, vx, vy, vz, size, color, life, additive = false) {
    const cap = quality === "low" ? 130 : MAX_PARTICLES;
    if (particles.length >= cap) {
      const idx = particleOverwrite % cap;
      particleOverwrite = (idx + 1) % cap;
      const p = particles[idx];
      p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz;
      p.size = size; p.color = color; p.life = life; p.maxLife = life; p.additive = !!additive;
      return;
    }
    particles.push({ x, y, z, vx, vy, vz, size, color, life, maxLife: life, additive: !!additive });
  }

  function queueCarExhaustFlames(car, modelId, isGlb, isNos, lenScale, airScale, yOrigin, fwdX, fwdZ, rightX, rightZ, drawAngle, effPitch, effRoll, now) {
    const bf = car.backfireTimer || 0;
    const bfInt = car.backfireIntensity || (bf > 0 ? Math.min(1.0, bf * 4.5) : 0);
    const intensity = isNos ? 1.15 : Math.max(0.25, Math.min(1.25, bfInt * (0.75 + 0.35 * Math.sin(now * 64))));
    let pipes;
    if (isGlb) {
      if (modelId === "egea") {
        pipes = [{ r: -0.50, y: 0.22, b: 2.12 }, { r: 0.50, y: 0.22, b: 2.12 }];
      } else if (modelId === "serce") {
        pipes = [{ r: -0.40, y: 0.21, b: 1.88 }];
      } else if (modelId === "broadway") {
        pipes = [{ r: -0.44, y: 0.21, b: 1.98 }];
      } else if (modelId === "kartal") {
        pipes = [{ r: -0.48, y: 0.22, b: 2.18 }];
      } else {
        pipes = [{ r: -0.46, y: 0.22, b: 2.04 }];
      }
    } else {
      pipes = modelId === "egea"
        ? [{ r: -0.54, y: -0.13, b: 2.24 * lenScale }, { r: 0.54, y: -0.13, b: 2.24 * lenScale }]
        : [{ r: -0.54, y: -0.13, b: 2.24 * lenScale }];
    }
    const flameMul = Math.max(0.75, Math.min(2.35, car.flameLenMul || 1.0));
    for (let pi = 0; pi < pipes.length; pi++) {
      const pp = pipes[pi];
      const tx = car.x - fwdX * (pp.b * airScale) + rightX * (pp.r * airScale);
      const tz = car.z - fwdZ * (pp.b * airScale) + rightZ * (pp.r * airScale);
      const ty = yOrigin + pp.y * airScale - Math.sin(effPitch) * (pp.b * 0.45);
      const flameLen = ((isNos ? 1.02 : 0.72 * intensity) + Math.random() * (isNos ? 0.48 : 0.42)) * (isNos ? Math.max(1.0, flameMul * 0.78) : flameMul);
      const flameRad = (isNos ? 0.21 : 0.185) * (0.85 + 0.30 * intensity) * Math.min(1.55, 0.75 + flameMul * 0.32) * airScale;
      activeExhaustFlames.push({
        x: tx,
        y: ty,
        z: tz,
        pitch: effPitch,
        angle: drawAngle,
        roll: effRoll,
        len: flameLen * airScale,
        rad: flameRad,
        isNos: !!isNos,
        intensity: isNos ? intensity : Math.min(1.55, intensity * (0.85 + flameMul * 0.22)),
        seed: pi * 3.17 + (car.backfireBurstId || 0) * 1.31
      });
    }
  }

  function addDebrisBurst(x, z, color, count = 6) {
    for (let i = 0; i < count; i++) {
      if (debrisList.length > 48) debrisList.shift();
      debrisList.push({
        x: x + (Math.random() - 0.5) * 0.9,
        y: 0.25 + Math.random() * 0.35,
        z: z + (Math.random() - 0.5) * 0.9,
        vx: (Math.random() - 0.5) * 6.5,
        vy: 1.6 + Math.random() * 2.6,
        vz: (Math.random() - 0.5) * 6.5,
        rot: Math.random() * 6,
        color,
        life: 1.35
      });
    }
  }

  function drawShadowMesh(mesh, tx, ty, tz, rx, ry, rz, sx, sy, sz) {
    M.mat4Transform(tx, ty, tz, rx, ry, rz, sx, sy, sz, modelMat);
    gl.uniformMatrix4fv(shadowUniforms.uModel, false, modelMat);
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.count, mesh.indexType || gl.UNSIGNED_SHORT, 0);
  }

  function drawMesh(mesh, tx, ty, tz, rx, ry, rz, sx, sy, sz, baseCol, metal = 0.2, rough = 0.5, clearcoat = 0.1, emissive = [0, 0, 0], surfaceKind = 0, tex = null, uvScale = [1, 1], alpha = 1.0) {
    M.mat4Transform(tx, ty, tz, rx, ry, rz, sx, sy, sz, modelMat);
    gl.uniformMatrix4fv(uniforms.uModel, false, modelMat);
    gl.uniform3fv(uniforms.uBaseColor, baseCol);
    gl.uniform1f(uniforms.uMetalness, metal);
    gl.uniform1f(uniforms.uRoughness, rough);
    gl.uniform1f(uniforms.uClearcoat, clearcoat);
    gl.uniform3fv(uniforms.uEmissive, emissive);
    gl.uniform1f(uniforms.uAlpha, alpha);
    gl.uniform1f(uniforms.uSurfaceKind, surfaceKind);
    gl.uniform2fv(uniforms.uUvScale, uvScale);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex || textures.white1x1);
    gl.uniform1i(uniforms.uTex, 0);
    gl.uniform1f(uniforms.uUseTex, tex ? 1.0 : 0.0);
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.count, mesh.indexType || gl.UNSIGNED_SHORT, 0);
  }

  function drawUnlit(mesh, tx, ty, tz, rx, ry, rz, sx, sy, sz, rgba, tex = null) {
    M.mat4Transform(tx, ty, tz, rx, ry, rz, sx, sy, sz, modelMat);
    gl.uniformMatrix4fv(unlitUniforms.uModel, false, modelMat);
    gl.uniform4fv(unlitUniforms.uColor, rgba);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex || textures.white1x1);
    gl.uniform1i(unlitUniforms.uTex, 0);
    gl.uniform1f(unlitUniforms.uUseTex, tex ? 1.0 : 0.0);
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.count, mesh.indexType || gl.UNSIGNED_SHORT, 0);
  }

  function drawInstancedUnlit(meshInst, instanceCount, tex = null) {
    if (!meshInst || instanceCount <= 0 || !unlitInstancedProgram) return;
    gl.useProgram(unlitInstancedProgram);
    gl.uniformMatrix4fv(unlitInstancedUniforms.uVP, false, vpMat);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex || textures.white1x1);
    gl.uniform1i(unlitInstancedUniforms.uTex, 0);
    gl.uniform1f(unlitInstancedUniforms.uUseTex, tex ? 1.0 : 0.0);
    gl.bindVertexArray(meshInst.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, meshInst.instBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, instFloatData.subarray(0, instanceCount * 12));
    gl.drawElementsInstanced(gl.TRIANGLES, meshInst.count, gl.UNSIGNED_SHORT, 0, instanceCount);
    gl.bindVertexArray(null);
  }

  function resolveUnderglowConfig(custom, state, now, isGaragePreview, rainAmt, updateDrift = true) {
    const c = custom || {};
    const ug = c.underglow || "off";
    if (ug === "off") {
      frameUnderglow.enabled = false;
      frameUnderglow.intensity = 0;
      return frameUnderglow;
    }
    const presetHex = {
      cyan: "#00EBFF",
      amber: "#FF9E1A",
      pink: "#FF298F",
      emerald: "#14EB8A",
      white: "#F2FAFF"
    };
    const hex = c.underglowColorHex || presetHex[ug] || "#00E5FF";
    const rgb = M.hexToRgb(hex);
    let modeStr = c.underglowMode || "solid";
    if (ug === "rgb_cycle" && (!c.underglowMode || c.underglowMode === "solid")) modeStr = "rgb_cycle";
    if (ug === "rgb_wave" && (!c.underglowMode || c.underglowMode === "solid")) modeStr = "rgb_wave";
    const modeMap = { solid: 0.0, rgb_cycle: 1.0, rgb_wave: 2.0, pulse: 3.0, drift_reactive: 4.0 };
    const modeVal = modeMap[modeStr] !== undefined ? modeMap[modeStr] : 0.0;

    const rawIntensity = typeof c.underglowIntensity === "number" ? c.underglowIntensity : 0.90;
    const intensity = M.clamp(rawIntensity, 0.25, 1.40);
    const rawSpeed = typeof c.underglowSpeed === "number" ? c.underglowSpeed : 1.0;
    const speed = M.clamp(rawSpeed, 0.30, 2.50);

    if (updateDrift) {
      let targetDrift = 0.0;
      if (isGaragePreview) {
        targetDrift = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(now * 1.4));
      } else if (state && state.player) {
        const p = state.player;
        const drifting = (state.activeDriftPts || 0) > 0 ? 0.52 : 0.0;
        const yawRate = Math.min(1.0, Math.abs(p.angVel || 0) * 0.42);
        const nosBoost = state.nosActive ? 0.35 : 0.0;
        targetDrift = Math.min(1.0, Math.max(drifting, yawRate) + nosBoost);
      }
      smoothUnderglowDrift = M.lerp(smoothUnderglowDrift, targetDrift, 0.14);
    }

    frameUnderglow.enabled = true;
    frameUnderglow.color[0] = rgb[0];
    frameUnderglow.color[1] = rgb[1];
    frameUnderglow.color[2] = rgb[2];
    frameUnderglow.intensity = intensity;
    frameUnderglow.mode = modeVal;
    frameUnderglow.speed = speed;
    frameUnderglow.drift = smoothUnderglowDrift;
    frameUnderglow.rain = rainAmt || 0.0;
    return frameUnderglow;
  }

  function applyPbrUnderglowUniforms(state, now, isGaragePreview, rainAmt) {
    const ug = resolveUnderglowConfig(state ? state.custom : null, state, now, isGaragePreview, rainAmt, true);
    gl.uniform3fv(uniforms.uUnderglowColor, ug.color);
    gl.uniform1f(uniforms.uUnderglowIntensity, ug.enabled ? ug.intensity : 0.0);
    gl.uniform1f(uniforms.uUnderglowMode, ug.mode);
    gl.uniform1f(uniforms.uUnderglowSpeed, ug.speed);
    gl.uniform1f(uniforms.uUnderglowDrift, ug.drift);
    gl.uniform1f(uniforms.uPhotoSafe, photosensitiveSafe ? 1.0 : 0.0);
  }

  function hueToRgbCpu(h) {
    const k0 = Math.abs((((h + 1.0) % 1 + 1) % 1) * 6.0 - 3.0);
    const k1 = Math.abs((((h + 2.0 / 3.0) % 1 + 1) % 1) * 6.0 - 3.0);
    const k2 = Math.abs((((h + 1.0 / 3.0) % 1 + 1) % 1) * 6.0 - 3.0);
    return [M.clamp(k0 - 1.0, 0, 1), M.clamp(k1 - 1.0, 0, 1), M.clamp(k2 - 1.0, 0, 1)];
  }

  function evalUnderglowTubeRgb(ugCfg, now, spatialPhase) {
    const effSpeed = photosensitiveSafe ? Math.min(ugCfg.speed, 0.85) : ugCfg.speed;
    let col = [ugCfg.color[0], ugCfg.color[1], ugCfg.color[2]];
    let boost = 1.0;
    if (ugCfg.mode > 0.5 && ugCfg.mode < 1.5) {
      col = hueToRgbCpu(now * 0.22 * effSpeed);
      boost = 1.08;
    } else if (ugCfg.mode >= 1.5 && ugCfg.mode < 2.5) {
      col = hueToRgbCpu(now * 0.24 * effSpeed + (spatialPhase || 0) * 0.45);
      boost = 1.12;
    } else if (ugCfg.mode >= 2.5 && ugCfg.mode < 3.5) {
      const breath = 0.5 + 0.5 * Math.sin(now * (photosensitiveSafe ? 2.2 : 3.4 * effSpeed));
      boost = M.lerp(photosensitiveSafe ? 0.65 : 0.42, 1.28, breath);
    } else if (ugCfg.mode >= 3.5) {
      const hot = hueToRgbCpu(now * 0.34 * effSpeed + (spatialPhase || 0) * 0.35);
      const d = M.clamp(ugCfg.drift, 0, 1);
      col = [
        M.lerp(col[0], M.lerp(col[0] * 1.22, hot[0], 0.55), d),
        M.lerp(col[1], M.lerp(col[1] * 1.22, hot[1], 0.55), d),
        M.lerp(col[2], M.lerp(col[2] * 1.22, hot[2], 0.55), d)
      ];
      const pulseD = photosensitiveSafe ? 1.0 : (0.88 + 0.12 * Math.sin(now * 4.2 * effSpeed));
      boost = M.lerp(0.68, 1.55, d) * pulseD;
    }
    const mult = 1.45 * ugCfg.intensity * boost;
    return { base: col, emissive: [col[0] * mult, col[1] * mult, col[2] * mult] };
  }

  function renderCar(car, custom, isPlayer, now, isGarageClose = false, nosActive = false) {
    const bodyCol = custom ? M.hexToRgb(custom.colorHex || "#F4F7FC") : (car.color || [0.95, 0.96, 0.98]);
    const tintVal = custom && custom.tint !== undefined ? custom.tint : 0.5;
    const tintLight = Math.max(0.02, 0.24 - tintVal * 0.22);
    const modelId = (custom && custom.carId) || car.carId || "sahin";
    const liveryMode = (isPlayer && custom && custom.livery) ? custom.livery : "none";

    const pitch = car.pitch || 0;
    const roll = (car.roll || 0) + (isPlayer && car.flatTire > 0 ? Math.sin(now * 26) * 0.045 : 0);
    const gY = car.groundY || 0;
    const jumpY = (car.jumpY || 0);
    const airScale = 1.0 + Math.min(0.24, jumpY * 0.065);
    const drawAngle = car.angle + (car.airSpin || 0);
    const yBase = 0.45 + gY + jumpY;
    const lenScale = modelId === "serce" ? 0.88 : (modelId === "kartal" ? 1.08 : (modelId === "egea" ? 1.04 : 1.0));
    const fwdX = Math.sin(drawAngle), fwdZ = Math.cos(drawAngle);
    const rightX = Math.cos(drawAngle), rightZ = -Math.sin(drawAngle);

    const isCockpitSelf = isPlayer && isGarageClose === "cockpit";
    const applyDmg = isPlayer && isGarageClose !== "cockpit" && isGarageClose !== "menu";
    const dmgAmt = applyDmg ? damageState.damageLevel : 0;

    // Sag body & tilt toward missing wheels + Adjustable Suspension Height ("stock" | "basik" | "air" | "custom")
    const stanceMode = (isPlayer && custom && custom.stance) || "stock";
    const baseSusp = (isPlayer && custom && typeof custom.suspensionHeight === "number" && Number.isFinite(custom.suspensionHeight))
      ? Math.max(-0.10, Math.min(0.08, custom.suspensionHeight))
      : (stanceMode === "basik" ? -0.065 : (stanceMode === "air" ? -0.030 : 0.0));
    const airWave = stanceMode === "air" ? Math.sin(now * 2.4) * 0.032 : 0.0;
    const stanceOffsetY = Math.max(-0.105, Math.min(0.085, baseSusp + airWave));
    const suspPuddleBoost = Math.max(0.82, Math.min(1.26, 1.0 - stanceOffsetY * 2.4));

    // Grounded Dynamic Shadow + Customisable RGB Neon Underglow Shader
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);

    const ugCfg = (isPlayer && custom && custom.underglow && custom.underglow !== "off")
      ? resolveUnderglowConfig(custom, null, now, !!isGarageClose, frameUnderglow.rain, false)
      : null;
    if (ugCfg && ugCfg.enabled && !isCockpitSelf) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      const airFade = Math.max(0.24, 1.0 - jumpY * 0.26);
      const spreadScale = 1.0 + Math.min(0.45, jumpY * 0.14);
      if (underglowProgram) {
        gl.useProgram(underglowProgram);
        gl.uniformMatrix4fv(underglowUniforms.uVP, false, vpMat);
        M.mat4Transform(car.x, gY + 0.048, car.z, 0, drawAngle, 0, 4.35 * spreadScale, 1, 6.65 * lenScale * spreadScale, modelMat);
        gl.uniformMatrix4fv(underglowUniforms.uModel, false, modelMat);
        gl.uniform3fv(underglowUniforms.uColor, ugCfg.color);
        gl.uniform1f(underglowUniforms.uIntensity, ugCfg.intensity * suspPuddleBoost);
        gl.uniform1f(underglowUniforms.uMode, ugCfg.mode);
        gl.uniform1f(underglowUniforms.uSpeed, ugCfg.speed);
        gl.uniform1f(underglowUniforms.uTime, now);
        gl.uniform1f(underglowUniforms.uDrift, frameUnderglow.drift);
        gl.uniform1f(underglowUniforms.uRain, frameUnderglow.rain);
        gl.uniform1f(underglowUniforms.uAirFade, airFade);
        gl.uniform1f(underglowUniforms.uPhotoSafe, photosensitiveSafe ? 1.0 : 0.0);
        gl.bindVertexArray(meshes.quad.vao);
        gl.drawElements(gl.TRIANGLES, meshes.quad.count, gl.UNSIGNED_SHORT, 0);
      } else {
        gl.useProgram(unlitProgram);
        gl.uniformMatrix4fv(unlitUniforms.uVP, false, vpMat);
        const pulse = (0.62 + Math.sin(now * 3.8) * 0.10) * ugCfg.intensity * suspPuddleBoost * airFade;
        drawUnlit(meshes.quad, car.x, gY + 0.048, car.z, 0, drawAngle, 0, 3.65, 1, 5.85 * lenScale, [ugCfg.color[0], ugCfg.color[1], ugCfg.color[2], pulse], meshes.glowSmoke);
      }
    }

    gl.useProgram(unlitProgram);
    gl.uniformMatrix4fv(unlitUniforms.uVP, false, vpMat);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const shScale = Math.max(0.62, 1.0 - jumpY * 0.075);
    const shAlpha = Math.max(0.32, 0.84 - jumpY * 0.08);
    drawUnlit(meshes.quad, car.x, gY + 0.042, car.z, 0, drawAngle, 0, 2.75 * shScale, 1, 5.15 * lenScale * shScale, [1.0, 1.0, 1.0, shAlpha], textures.carShadowAO);
    gl.enable(gl.CULL_FACE);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    gl.useProgram(program);
    gl.uniformMatrix4fv(uniforms.uVP, false, vpMat);

    let sagY = 0, sagPitch = 0, sagRoll = 0;
    if (applyDmg) {
      const wd = damageState.wheelDetached;
      const lostCount = (wd[0] ? 1 : 0) + (wd[1] ? 1 : 0) + (wd[2] ? 1 : 0) + (wd[3] ? 1 : 0);
      if (lostCount > 0) {
        sagY = -0.10 * Math.min(2, lostCount);
        sagPitch = ((wd[0] || wd[1]) ? 0.07 : 0) - ((wd[2] || wd[3]) ? 0.07 : 0);
        sagRoll = ((wd[0] || wd[2]) ? -0.10 : 0) + ((wd[1] || wd[3]) ? 0.10 : 0);
      }
    }
    const effPitch = pitch + sagPitch;
    const effRoll = roll + sagRoll;
    const rideDeltaY = Math.max(-0.14, Math.min(0.10, sagY + stanceOffsetY));
    const effYBase = yBase + rideDeltaY;

    // Progressive patina & clearcoat aging as cumulative wear rises
    const patinaT = dmgAmt > 0.04 ? Math.min(0.65, dmgAmt * 0.58) : 0;
    const paintCol = patinaT > 0
      ? [
          M.lerp(bodyCol[0], 0.28, patinaT),
          M.lerp(bodyCol[1], 0.22, patinaT),
          M.lerp(bodyCol[2], 0.19, patinaT)
        ]
      : bodyCol;
    const paintCoat = Math.max(0.14, 1.0 - dmgAmt * 0.80);
    const paintRough = Math.min(0.76, 0.20 + dmgAmt * 0.55);
    const bodyLuma = paintCol[0] * 0.3 + paintCol[1] * 0.59 + paintCol[2] * 0.11;
    const stripeCol = bodyLuma > 0.65 ? [0.10, 0.14, 0.24] : [0.96, 0.98, 1.0];
    const accentStripeCol = [0.0, 0.88, 1.0];

    // Custom glTF 2.0 (.glb) model override when present in assets/models/{carId}.glb
    const glbModel = (!isCockpitSelf && window.GlbLoader)
      ? window.GlbLoader.getCarModel(modelId)
      : null;
    if (glbModel && glbModel.parts && glbModel.parts.length > 0) {
      const glbWheelY = gY + 0.032 + jumpY;
      const glbBaseY = glbWheelY + rideDeltaY;
      const spin = car.wheelSpin || 0;
      const rimId = (custom && custom.rim) || "cms40";
      const spoilerChoice = (custom && custom.spoiler) || "none";
      const lightsOn = isGarageClose || car.isPolice || activeWeather !== "day_sunny";
      const brakingNow = !!car.braking;
      const brakeHeat = brakingNow ? Math.min(1.0, Math.max(0.0, ((car.speed || 0) - 9.0) / 22.0)) : 0.0;
      const steerVal = car.steer || 0;
      const blinkPulse = Math.sin(now * 9.5) > 0;
      const blinkLeft = steerVal < -0.26 && blinkPulse;
      const blinkRight = steerVal > 0.26 && blinkPulse;
      const copFlashHz = (car.policeLevel || 1) >= 3 ? 16 : 9;
      const copPhase = photosensitiveSafe ? (Math.sin(now * 6) > 0 ? 1 : 0) : (Math.sin(now * copFlashHz) > 0 ? 1 : 0);
      const wheelScaleW = stanceMode === "basik" ? 1.05 : 1.0;

      const distCamSq = (isPlayer || isGarageClose) ? 0
        : ((car.x - smoothCamPos[0]) * (car.x - smoothCamPos[0]) + (car.z - smoothCamPos[2]) * (car.z - smoothCamPos[2]));
      const lodSimple = distCamSq > 1764; // > 42m

      const drawGlbPass = (transparentPass) => {
        for (let pi = 0; pi < glbModel.parts.length; pi++) {
          const part = glbModel.parts[pi];
          if (lodSimple && part.isLowDetail) continue;
          const mn = part.matName || "";
          const nn = part.nodeName || "";

          // Hide stock ducktail/trunk spoiler whenever player equips none, lip_spoiler, gt_wing, or drag_wing
          if (isPlayer && spoilerChoice !== "ducktail" && (nn === "ducktail_spoiler" || nn === "trunk_spoiler")) continue;

          const isGlass = mn === "glass";
          const isTrans = !!(isGlass || part.alphaBlend || part.alpha < 0.98);
          if (isTrans !== transparentPass) continue;

          let tex = part.getTex ? part.getTex() : null;
          let pCol = part.baseColor;
          let pMetal = part.metal;
          let pRough = part.rough;
          let pCoat = part.rough < 0.42 ? Math.max(0.24, 0.92 * paintCoat) : 0.14;
          let pEmissive = part.emissive;
          let pAlpha = part.alpha;
          let pUvScale = [1, 1];

          if (mn === "body_paint") {
            pCol = paintCol;
            pMetal = Math.max(0.52, part.metal);
            pRough = Math.min(0.42, 0.14 + dmgAmt * 0.34);
            pCoat = Math.max(0.22, 0.98 * paintCoat);
          } else if (isGlass) {
            const gShade = Math.max(0.02, 0.18 - tintVal * 0.14);
            pCol = [gShade, gShade + 0.02, gShade + 0.05];
            pRough = 0.03;
            pCoat = 1.0;
            pAlpha = M.lerp(0.42, 0.90, tintVal);
          } else if (mn === "rim_silver" || mn === "rim_gold") {
            if (isPlayer || isGarageClose) {
              pCol = rimId === "bbs" ? [0.92, 0.74, 0.24] : (rimId === "mangels" ? [0.92, 0.96, 1.0] : [0.80, 0.84, 0.90]);
              pMetal = rimId === "mangels" ? 0.96 : 0.92;
              pRough = rimId === "mangels" ? 0.09 : 0.16;
            } else {
              pMetal = 0.90;
              pRough = 0.16;
            }
            pCoat = 0.92;
          } else if (mn.includes("tire") || mn.includes("rubber")) {
            tex = tex || textures.tireTread;
            pCol = [0.85, 0.87, 0.90];
            pMetal = 0.02;
            pRough = 0.86;
            pCoat = 0.04;
          } else if (mn.includes("brake") || mn.includes("disc")) {
            tex = tex || textures.brakeRotor;
            pCol = brakeHeat > 0.05 ? [0.98, 0.72, 0.62] : [0.92, 0.94, 0.98];
            pMetal = 0.90;
            pRough = 0.26;
            pCoat = 0.55;
            if (brakeHeat > 0.05) {
              pEmissive = [1.45 * brakeHeat, 0.28 * brakeHeat, 0.04 * brakeHeat];
            }
          } else if (mn.includes("grille")) {
            tex = tex || textures.grilleMesh;
            pCol = [0.95, 0.96, 0.98];
            pMetal = 0.38;
            pRough = 0.44;
            pCoat = 0.25;
            pUvScale = [1.4, 1.4];
          } else if (mn.includes("chrome") || mn.includes("trim") || mn.includes("metal")) {
            pMetal = Math.max(0.85, part.metal);
            pRough = Math.min(0.22, part.rough);
            pCoat = 0.92;
          } else if (mn.includes("interior") || mn.includes("seat") || mn.includes("dash") || mn.includes("carpet")) {
            tex = tex || textures.interiorCloth;
            pMetal = 0.04;
            pRough = 0.84;
            pCoat = 0.02;
          } else if (mn === "licence_plate" && textures.trPlates) {
            tex = (car.isPolice && textures.trPlates.police) ? textures.trPlates.police : (textures.trPlates[modelId] || textures.trPlates.sahin);
            pCol = [1, 1, 1];
            pRough = 0.32;
            pCoat = 0.35;
          } else if (mn === "headlight_lens") {
            const intact = (!applyDmg || !((part.isLeftSide && damageState.leftHeadlightBroken) || (part.isRightSide && damageState.rightHeadlightBroken)));
            if (intact) {
              if (car.isPolice && !car.wrecked) {
                const copFlash = (part.isLeftSide ? copPhase > 0.5 : copPhase <= 0.5);
                pCol = copFlash ? [0.85, 0.95, 1.0] : [0.95, 0.98, 1.0];
                pEmissive = copFlash ? [1.95, 2.15, 2.55] : [0.95, 0.95, 1.05];
              } else {
                const flashBoost = isPlayer ? Math.min(1.0, activeHeadlightFlash * 2.5) : 0.0;
                const hBoost = (lightsOn ? 1.95 : 0.42) + flashBoost * 2.65;
                pCol = [0.96, 0.98, 1.0];
                pEmissive = [0.95 * hBoost, 0.92 * hBoost, 0.80 * hBoost];
              }
            } else {
              pCol = [0.06, 0.07, 0.09];
              pEmissive = [0, 0, 0];
            }
          } else if (mn === "drl_strip") {
            const flashBoost = isPlayer ? Math.min(1.0, activeHeadlightFlash * 2.5) : 0.0;
            const dBoost = (lightsOn ? 1.95 : 1.05) + flashBoost * 1.45;
            pCol = [0.92, 0.97, 1.0];
            pEmissive = [0.72 * dBoost, 0.90 * dBoost, 1.05 * dBoost];
          } else if (mn === "taillight_lens" || mn === "taillight_smoked") {
            if (car.gear === "R") {
              pCol = [0.95, 0.98, 1.0];
              pEmissive = [1.85, 1.88, 2.05];
            } else if (modelId === "dogan") {
              // Doğan SLX signature smoked rear lens styling
              const tBoost = brakingNow ? 2.55 : (lightsOn ? 0.80 : 0.16);
              pCol = [0.36, 0.04, 0.06];
              pEmissive = [1.10 * tBoost, 0.04 * tBoost, 0.05 * tBoost];
            } else {
              const tBoost = brakingNow ? 2.65 : (lightsOn ? 0.88 : 0.22);
              pCol = [0.82, 0.05, 0.07];
              pEmissive = [1.05 * tBoost, 0.05 * tBoost, 0.06 * tBoost];
            }
          } else if (mn === "indicator_lens") {
            const hazardLit = !car.isPolice && (car.hazardTimer || 0) > 0 && Math.sin(now * 14) > 0;
            const lit = hazardLit || (part.isLeftSide && blinkLeft) || (part.isRightSide && blinkRight);
            if (lit) {
              pCol = [1.0, 0.65, 0.08];
              pEmissive = [2.4, 0.96, 0.08];
            }
          } else if (patinaT > 0) {
            pCol = [
              M.lerp(pCol[0], 0.30, patinaT * 0.45),
              M.lerp(pCol[1], 0.24, patinaT * 0.45),
              M.lerp(pCol[2], 0.20, patinaT * 0.45)
            ];
          }

          if (part.doubleSided) gl.disable(gl.CULL_FACE);
          else gl.enable(gl.CULL_FACE);

          if (part.isWheel) {
            const wIdx = part.wheelIdx;
            if (applyDmg && wIdx >= 0 && damageState.wheelDetached[wIdx]) continue;
            const [ox, oy, oz] = part.offset;
            const wx = car.x + fwdX * (oz * airScale) + rightX * (ox * airScale);
            const wz = car.z + fwdZ * (oz * airScale) + rightZ * (ox * airScale);
            const wobble = (applyDmg && wIdx >= 0) ? Math.sin(now * 28 + wIdx) * (damageState.wheelWobble[wIdx] || 0) * 0.16 : 0;
            const wAng = drawAngle - (part.isFrontWheel ? steerVal * 0.54 : 0) + wobble;
            const negCamber = stanceOffsetY < -0.030 ? Math.min(0.075, Math.abs(stanceOffsetY) * 1.05) : 0;
            const camber = ox < 0 ? -negCamber : negCamber;
            const wRoll = effRoll * 0.28 + camber + wobble * 0.5;
            drawMesh(part, wx, glbWheelY + oy * airScale, wz, spin, wAng, wRoll, airScale * wheelScaleW, airScale, airScale, pCol, pMetal, pRough, pCoat, pEmissive, 0, tex, pUvScale, pAlpha);
          } else if (part.isCaliper) {
            const [ox, oy, oz] = part.offset;
            const wx = car.x + fwdX * (oz * airScale) + rightX * (ox * airScale);
            const wz = car.z + fwdZ * (oz * airScale) + rightZ * (ox * airScale);
            const wAng = drawAngle - (part.isFrontWheel ? steerVal * 0.54 : 0);
            drawMesh(part, wx, glbWheelY + oy * airScale, wz, effPitch, wAng, effRoll * 0.28, airScale, airScale, airScale, pCol, pMetal, pRough, pCoat, pEmissive, 0, tex, pUvScale, pAlpha);
          } else if (part.isSteering) {
            const [ox, oy, oz] = part.offset;
            const sx = car.x + fwdX * (oz * airScale) + rightX * (ox * airScale);
            const sz = car.z + fwdZ * (oz * airScale) + rightZ * (ox * airScale);
            drawMesh(part, sx, glbBaseY + oy * airScale, sz, effPitch, drawAngle, effRoll - steerVal * 1.45, airScale, airScale, airScale, pCol, pMetal, pRough, pCoat, pEmissive, 0, tex, pUvScale, pAlpha);
          } else {
            drawMesh(part, car.x, glbBaseY, car.z, effPitch, drawAngle, effRoll, airScale, airScale, airScale, pCol, pMetal, pRough, pCoat, pEmissive, 0, tex, pUvScale, pAlpha);
          }
        }
      };

      drawGlbPass(false);
      if (!lodSimple) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        drawGlbPass(true);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
      gl.enable(gl.CULL_FACE);

      // Police Emniyet Livery Side Door Decals + Roof Red/Blue Strobing Siren Lightbar mounted flush atop GLB roof!
      if (car.isPolice) {
        const roofY = glbBaseY + ((glbModel.bounds ? glbModel.bounds.maxY : glbModel.height) || 1.42) * airScale;
        const halfCarW = ((glbModel.width || 1.76) * 0.502) * airScale;
        const rGlow = copPhase > 0.5 ? [2.8, 0.18, 0.32] : [0.2, 0.02, 0.04];
        const bGlow = copPhase <= 0.5 ? [0.18, 0.62, 2.8] : [0.02, 0.08, 0.22];
        drawMesh(meshes.bevelBox, car.x - fwdX * 0.10, roofY + 0.04 * airScale, car.z - fwdZ * 0.10, effPitch, drawAngle, effRoll, 1.06 * airScale, 0.10 * airScale, 0.26 * airScale, [0.16, 0.18, 0.24], 0.45, 0.28, 0.45);
        drawMesh(meshes.bevelBox, car.x - fwdX * 0.10 - rightX * (0.31 * airScale), roofY + 0.06 * airScale, car.z - fwdZ * 0.10 - rightZ * (0.31 * airScale), effPitch, drawAngle, effRoll, 0.46 * airScale, 0.13 * airScale, 0.24 * airScale, [1, 0.2, 0.25], 0, 0.16, 0.75, rGlow);
        drawMesh(meshes.bevelBox, car.x - fwdX * 0.10 + rightX * (0.31 * airScale), roofY + 0.06 * airScale, car.z - fwdZ * 0.10 + rightZ * (0.31 * airScale), effPitch, drawAngle, effRoll, 0.46 * airScale, 0.13 * airScale, 0.24 * airScale, [0.2, 0.5, 1], 0, 0.16, 0.75, bGlow);

        const doorY = glbBaseY + 0.62 * airScale;
        drawMesh(meshes.vplane, car.x + fwdX * 0.16 + rightX * halfCarW, doorY, car.z + fwdZ * 0.16 + rightZ * halfCarW, effPitch, drawAngle + Math.PI * 0.5, effRoll, 1.05 * airScale, 0.30 * airScale, 1, [1, 1, 1], 0, 0.3, 0, [0.20, 0.34, 0.55], 0, textures.policeDoor);
        drawMesh(meshes.vplane, car.x + fwdX * 0.16 - rightX * halfCarW, doorY, car.z + fwdZ * 0.16 - rightZ * halfCarW, effPitch, drawAngle - Math.PI * 0.5, effRoll, 1.05 * airScale, 0.30 * airScale, 1, [1, 1, 1], 0, 0.3, 0, [0.20, 0.34, 0.55], 0, textures.policeDoor);
      }

      // Distinct visual signatures for GLB-aliased classics (Doğan SLX fog pods, Murat 131 chrome bumper trim)
      if (!lodSimple && !car.isPolice && modelId === "dogan") {
        const fogGlow = lightsOn ? [1.65, 1.32, 0.18] : [0.22, 0.18, 0.04];
        [-0.56, 0.56].forEach(fx => {
          drawMesh(meshes.bevelBox, car.x + fwdX * (2.09 * airScale) + rightX * (fx * airScale), glbBaseY + 0.36 * airScale, car.z + fwdZ * (2.09 * airScale) + rightZ * (fx * airScale), effPitch, drawAngle, effRoll, 0.18 * airScale, 0.09 * airScale, 0.08 * airScale, [1.0, 0.82, 0.08], 0.2, 0.2, 0.8, fogGlow);
        });
      } else if (!lodSimple && !car.isPolice && modelId === "murat131") {
        drawMesh(meshes.bevelBox, car.x + fwdX * (1.98 * airScale), glbBaseY + 0.36 * airScale, car.z + fwdZ * (1.98 * airScale), effPitch, drawAngle, effRoll, 1.66 * airScale, 0.08 * airScale, 0.10 * airScale, [0.90, 0.93, 0.98], 0.96, 0.14, 1.0);
        drawMesh(meshes.bevelBox, car.x - fwdX * (1.94 * airScale), glbBaseY + 0.36 * airScale, car.z - fwdZ * (1.94 * airScale), effPitch, drawAngle, effRoll, 1.66 * airScale, 0.08 * airScale, 0.10 * airScale, [0.90, 0.93, 0.98], 0.96, 0.14, 1.0);
      }

      const glbTrunk = modelId === "egea" ? [0.98, -2.04]
        : (modelId === "broadway" ? [0.93, -1.84]
        : (modelId === "serce" || modelId === "murat131" ? [0.91, -1.78] : [0.90, -1.86]));
      const spX = car.x + fwdX * (glbTrunk[1] * airScale);
      const spY = glbBaseY + glbTrunk[0] * airScale;
      const spZ = car.z + fwdZ * (glbTrunk[1] * airScale);
      if (spoilerChoice === "lip_spoiler" && meshes.lipSpoiler) {
        drawMesh(meshes.lipSpoiler, spX, spY, spZ, effPitch, drawAngle, effRoll, airScale, airScale, airScale, [0.12, 0.14, 0.18], 0.55, 0.22, 0.85);
      } else if (isPlayer && spoilerChoice === "ducktail" && (modelId === "serce" || modelId === "broadway") && meshes.ducktail) {
        drawMesh(meshes.ducktail, spX, spY, spZ, effPitch, drawAngle, effRoll, airScale * 0.96, airScale, airScale, paintCol, 0.65, 0.22, paintCoat);
      } else if (spoilerChoice === "gt_wing" && meshes.gtWing) {
        drawMesh(meshes.gtWing, spX, spY - 0.02 * airScale, spZ, effPitch, drawAngle, effRoll, airScale, airScale, airScale, [0.11, 0.13, 0.17], 0.65, 0.22, 0.85);
      } else if (spoilerChoice === "drag_wing" && meshes.dragWing) {
        drawMesh(meshes.dragWing, spX, spY - 0.02 * airScale, spZ, effPitch, drawAngle, effRoll, airScale, airScale, airScale, [0.10, 0.12, 0.16], 0.72, 0.20, 0.88);
      }

      if (applyDmg && damageState.engineFireActive) {
        const f1 = 0.55 + Math.random() * 0.55;
        const f2 = 0.45 + Math.random() * 0.45;
        drawMesh(meshes.cone, car.x + fwdX * (1.28 * lenScale) - rightX * 0.24, effYBase + 0.52 + f1 * 0.28, car.z + fwdZ * (1.28 * lenScale) - rightZ * 0.24, 0, drawAngle, 0.12, 0.42, f1, 0.42, [1.0, 0.38, 0.05], 0, 0.1, 0, [2.4, 0.95, 0.15]);
        drawMesh(meshes.cone, car.x + fwdX * (1.42 * lenScale) + rightX * 0.22, effYBase + 0.50 + f2 * 0.25, car.z + fwdZ * (1.42 * lenScale) + rightZ * 0.22, 0, drawAngle, -0.14, 0.34, f2, 0.34, [1.0, 0.82, 0.18], 0, 0.1, 0, [2.8, 1.8, 0.35]);
      }
      if (isPlayer && (nosActive || (car.backfireTimer || 0) > 0)) {
        queueCarExhaustFlames(car, modelId, true, nosActive, lenScale, airScale, glbBaseY, fwdX, fwdZ, rightX, rightZ, drawAngle, effPitch, effRoll, now);
      }
      if (ugCfg && ugCfg.enabled && !isCockpitSelf) {
        const tubeY = glbBaseY + 0.155 * airScale;
        const sideTubeX = ((glbModel.width || 1.76) * 0.44) * airScale;
        [-sideTubeX, sideTubeX].forEach((sx, idx) => {
          const tubeCol = evalUnderglowTubeRgb(ugCfg, now, idx === 0 ? -0.35 : 0.35);
          drawMesh(meshes.bevelBox, car.x + rightX * sx, tubeY, car.z + rightZ * sx, effPitch, drawAngle, effRoll, 0.045 * airScale, 0.036 * airScale, 2.05 * lenScale * airScale, tubeCol.base, 0, 0.18, 0.4, tubeCol.emissive);
        });
      }
      return;
    }

    // 1. Sculpted beveled lower chassis + sealed dark underbody tray + flared body sides
    if (!isCockpitSelf) {
      const chassisMesh = (applyDmg && meshes.playerChassis) ? meshes.playerChassis : meshes.chassis;
      drawMesh(chassisMesh, car.x, effYBase + 0.11, car.z, effPitch, drawAngle, effRoll, airScale, airScale, lenScale * airScale, paintCol, 0.68, paintRough, paintCoat);
      drawMesh(meshes.bevelBox, car.x, effYBase - 0.09, car.z, effPitch, drawAngle, effRoll, 1.56 * airScale, 0.08 * airScale, 3.72 * lenScale * airScale, [0.04, 0.045, 0.06], 0.15, 0.85, 0.05);
      if (liveryMode === "drift_tribal") {
        // Bold side racing accent stripe & quarter decal
        [-0.99, 0.99].forEach(side => {
          drawMesh(meshes.bevelBox, car.x - fwdX * 0.20 + rightX * (side * airScale), effYBase + 0.13, car.z - fwdZ * 0.20 + rightZ * (side * airScale), effPitch, drawAngle, effRoll, 0.04 * airScale, 0.14 * airScale, 2.75 * lenScale * airScale, accentStripeCol, 0.3, 0.25, 0.7, [0.04, 0.22, 0.28]);
        });
      }
    }

    // 2. Sculpted sloped hood (pops & rattles, or detaches completely!) + Livery / Carbon Hood / Air Intake
    if (!applyDmg || !damageState.hoodDetached) {
      const hoodRattle = (applyDmg && damageState.hoodPop > 0.05) ? Math.sin(now * 26) * 0.025 : 0;
      const hoodPitch = effPitch - (applyDmg ? damageState.hoodPop + hoodRattle : 0);
      const hoodY = effYBase + 0.35 * airScale + (applyDmg ? damageState.hoodPop * 0.38 : 0);
      const hoodCol = liveryMode === "hood_black" ? [0.11, 0.13, 0.17] : paintCol;
      const hoodCoat = liveryMode === "hood_black" ? 0.35 : paintCoat;
      drawMesh(meshes.hood, car.x + fwdX * (1.28 * lenScale * airScale), hoodY, car.z + fwdZ * (1.28 * lenScale * airScale), hoodPitch, drawAngle, effRoll, airScale, airScale, lenScale * airScale, hoodCol, 0.65, 0.21 + dmgAmt * 0.32, hoodCoat);
      if (liveryMode === "double_stripe") {
        [-0.24, 0.24].forEach(sx => {
          drawMesh(meshes.bevelBox, car.x + fwdX * (1.28 * lenScale * airScale) + rightX * (sx * airScale), hoodY + 0.095, car.z + fwdZ * (1.28 * lenScale * airScale) + rightZ * (sx * airScale), hoodPitch - 0.06, drawAngle, effRoll, 0.16 * airScale, 0.025 * airScale, 1.32 * lenScale * airScale, stripeCol, 0.35, 0.22, 0.8);
        });
      }
      if (modelId === "dogan" || liveryMode === "drift_tribal" || (custom && custom.upgrades && (custom.upgrades.turbo || 0) >= 2)) {
        drawMesh(meshes.bevelBox, car.x + fwdX * (1.22 * lenScale * airScale), hoodY + 0.09, car.z + fwdZ * (1.22 * lenScale * airScale), hoodPitch, drawAngle, effRoll, 0.56 * airScale, 0.08 * airScale, 0.66 * airScale, [0.10, 0.12, 0.16], 0.35, 0.35, 0.45);
      }
    } else if (!isCockpitSelf) {
      // Exposed dark engine bay block when hood has flown off!
      drawMesh(meshes.bevelBox, car.x + fwdX * (1.28 * lenScale * airScale), effYBase + 0.25, car.z + fwdZ * (1.28 * lenScale * airScale), effPitch, drawAngle, effRoll, 1.05 * airScale, 0.22 * airScale, 0.92 * airScale, [0.18, 0.20, 0.24], 0.75, 0.5, 0.1);
    }

    // 3. Trunk deck, Tinted/Shattered Greenhouse Glass, Painted/Carbon Roof Cap & A/B/C Pillars
    if (!isCockpitSelf) {
      if (modelId !== "kartal" && (!applyDmg || !damageState.trunkDetached)) {
        const trunkPitch = effPitch + (applyDmg ? damageState.trunkPop : 0);
        const trunkY = effYBase + 0.34 * airScale + (applyDmg ? damageState.trunkPop * 0.3 : 0);
        drawMesh(meshes.trunk, car.x - fwdX * (1.45 * lenScale * airScale), trunkY, car.z - fwdZ * (1.45 * lenScale * airScale), trunkPitch, drawAngle, effRoll, airScale, airScale, lenScale * airScale, paintCol, 0.68, 0.22 + dmgAmt * 0.32, paintCoat);
        if (liveryMode === "double_stripe") {
          [-0.24, 0.24].forEach(sx => {
            drawMesh(meshes.bevelBox, car.x - fwdX * (1.45 * lenScale * airScale) + rightX * (sx * airScale), trunkY + 0.09, car.z - fwdZ * (1.45 * lenScale * airScale) + rightZ * (sx * airScale), trunkPitch + 0.05, drawAngle, effRoll, 0.16 * airScale, 0.025 * airScale, 0.96 * lenScale * airScale, stripeCol, 0.35, 0.22, 0.8);
          });
        }
      }
      const cabinMesh = modelId === "kartal" ? meshes.cabinWagon
        : (modelId === "serce" ? meshes.cabinCompact
        : (modelId === "egea" ? (meshes.cabinEgea || meshes.cabinSedan) : meshes.cabinSedan));
      const cabinOff = (modelId === "kartal" ? -0.34 : (modelId === "egea" ? -0.22 : -0.18)) * airScale;
      const brokenGlass = applyDmg && damageState.windshieldBroken >= 2;
      const crackedGlass = applyDmg && damageState.windshieldBroken === 1;
      const glassCol = brokenGlass ? [0.04, 0.05, 0.08] : (crackedGlass ? [0.28, 0.34, 0.42] : [tintLight, tintLight + 0.04, tintLight + 0.09]);
      drawMesh(cabinMesh, car.x + fwdX * cabinOff, effYBase + 0.59 * airScale, car.z + fwdZ * cabinOff, effPitch, drawAngle, effRoll, airScale, airScale, airScale, glassCol, brokenGlass ? 0.05 : 0.42, brokenGlass ? 0.85 : 0.04, brokenGlass ? 0.0 : 1.0, crackedGlass ? [0.12, 0.16, 0.22] : [0.01, 0.02, 0.05]);

      const roofLenScale = modelId === "kartal" ? 1.65 : (modelId === "serce" ? 0.90 : (modelId === "egea" ? 1.06 : 1.0));
      const roofCol = liveryMode === "hood_black" ? [0.11, 0.13, 0.17] : paintCol;
      drawMesh(meshes.roofCap, car.x + fwdX * (cabinOff - 0.06), effYBase + 0.87 * airScale, car.z + fwdZ * (cabinOff - 0.06), effPitch, drawAngle, effRoll, airScale, airScale, roofLenScale * airScale, roofCol, 0.68, 0.22 + dmgAmt * 0.25, paintCoat);
      if (liveryMode === "double_stripe") {
        [-0.24, 0.24].forEach(sx => {
          drawMesh(meshes.bevelBox, car.x + fwdX * (cabinOff - 0.06) + rightX * (sx * airScale), effYBase + 0.918 * airScale, car.z + fwdZ * (cabinOff - 0.06) + rightZ * (sx * airScale), effPitch, drawAngle, effRoll, 0.16 * airScale, 0.022 * airScale, 1.44 * roofLenScale * airScale, stripeCol, 0.35, 0.22, 0.8);
        });
      }

      // Painted A, B, C Pillars framing the windows cleanly
      [-0.73, 0.73].forEach(side => {
        drawMesh(meshes.bevelBox, car.x + fwdX * (cabinOff + 0.66) + rightX * (side * airScale), effYBase + 0.60 * airScale, car.z + fwdZ * (cabinOff + 0.66) + rightZ * (side * airScale), -0.46 + effPitch, drawAngle, effRoll, 0.09 * airScale, 0.54 * airScale, 0.10 * airScale, paintCol, 0.65, 0.24, paintCoat);
        drawMesh(meshes.bevelBox, car.x + fwdX * (cabinOff - 0.06) + rightX * (side * 1.02 * airScale), effYBase + 0.60 * airScale, car.z + fwdZ * (cabinOff - 0.06) + rightZ * (side * 1.02 * airScale), effPitch, drawAngle, effRoll, 0.08 * airScale, 0.50 * airScale, 0.11 * airScale, [0.10, 0.12, 0.16], 0.2, 0.5, 0.2);
        const cOff = modelId === "kartal" ? cabinOff - 1.18 : cabinOff - 0.78;
        drawMesh(meshes.bevelBox, car.x + fwdX * cOff + rightX * (side * airScale), effYBase + 0.60 * airScale, car.z + fwdZ * cOff + rightZ * (side * airScale), 0.42 + effPitch, drawAngle, effRoll, 0.10 * airScale, 0.54 * airScale, 0.14 * airScale, paintCol, 0.65, 0.24, paintCoat);
      });
    }

    // 4. Sculpted Molded Front & Rear Bumpers, Dramatic Chin Lip + Side Skirts + Clean Fender Flares
    if (!applyDmg || !damageState.bumperDetached) {
      const hang = applyDmg && damageState.bumperHanging;
      const bY = hang ? effYBase - 0.16 : effYBase - 0.07;
      const bRoll = hang ? effRoll + 0.14 + Math.sin(now * 12) * 0.09 : effRoll;
      const bPitch = hang ? effPitch + 0.15 : effPitch;
      drawMesh(meshes.frontBumper || meshes.bumper, car.x + fwdX * (2.15 * lenScale * airScale), bY, car.z + fwdZ * (2.15 * lenScale * airScale), bPitch, drawAngle, bRoll, airScale, airScale, airScale, [0.12, 0.13, 0.17], 0.28, 0.44, 0.25);
    }
    if (!applyDmg || !damageState.rearBumperDetached) {
      const rHang = applyDmg && damageState.rearBumperHanging;
      const rbY = rHang ? effYBase - 0.16 : effYBase - 0.07;
      const rbRoll = rHang ? effRoll - 0.13 + Math.sin(now * 11) * 0.08 : effRoll;
      drawMesh(meshes.rearBumper || meshes.bumper, car.x - fwdX * (2.15 * lenScale * airScale), rbY, car.z - fwdZ * (2.15 * lenScale * airScale), effPitch, drawAngle, rbRoll, airScale, airScale, airScale, [0.12, 0.13, 0.17], 0.28, 0.44, 0.25);
    }
    const hasAeroKit = modelId === "dogan" || (custom && custom.lip);
    if (hasAeroKit && (!applyDmg || !damageState.bumperDetached)) {
      drawMesh(meshes.bevelBox, car.x + fwdX * (2.25 * lenScale * airScale), effYBase - 0.14, car.z + fwdZ * (2.25 * lenScale * airScale), effPitch, drawAngle, effRoll, 2.04 * airScale, 0.09 * airScale, 0.30 * airScale, [0.10, 0.12, 0.16], 0.45, 0.25, 0.7);
      drawMesh(meshes.bevelBox, car.x + fwdX * (2.28 * lenScale * airScale), effYBase - 0.17, car.z + fwdZ * (2.28 * lenScale * airScale), effPitch, drawAngle, effRoll, 2.08 * airScale, 0.03 * airScale, 0.32 * airScale, paintCol, 0.65, 0.22, paintCoat);
      [-1.00, 1.00].forEach(side => {
        drawMesh(meshes.bevelBox, car.x + rightX * (side * airScale), effYBase - 0.12, car.z + rightZ * (side * airScale), effPitch, drawAngle, effRoll, 0.11 * airScale, 0.08 * airScale, 1.84 * lenScale * airScale, [0.11, 0.13, 0.17], 0.35, 0.3, 0.6);
      });
    }

    // Side rub-strips, Chrome door handles & Underglow neon tubes (clean wheel arches without jutting slabs!)
    [-0.96, 0.96].forEach(side => {
      const sOff = side * airScale;
      drawMesh(meshes.bevelBox, car.x + rightX * sOff, effYBase + 0.02, car.z + rightZ * sOff, effPitch, drawAngle, effRoll, 0.05 * airScale, 0.055 * airScale, 1.72 * lenScale * airScale, [0.12, 0.14, 0.18], 0.4, 0.4, 0.4);
      if (ugCfg && ugCfg.enabled && !isCockpitSelf) {
        const tubeCol = evalUnderglowTubeRgb(ugCfg, now, side * 0.35);
        drawMesh(meshes.bevelBox, car.x + rightX * (sOff * 0.94), effYBase - 0.14, car.z + rightZ * (sOff * 0.94), effPitch, drawAngle, effRoll, 0.06, 0.05, 1.95 * lenScale, tubeCol.base, 0, 0.2, 0, tubeCol.emissive);
      }
      if (!isCockpitSelf) {
        drawMesh(meshes.bevelBox, car.x - fwdX * 0.12 + rightX * (sOff * 1.0), effYBase + 0.23, car.z - fwdZ * 0.12 + rightZ * (sOff * 1.0), effPitch, drawAngle, effRoll, 0.05, 0.045, 0.18, [0.85, 0.89, 0.95], 0.94, 0.14, 0.85);
      }
    });
    // Twin round cylindrical chrome exhaust tailpipes
    if (meshes.exhaustPipe) {
      drawMesh(meshes.exhaustPipe, car.x - fwdX * (2.23 * lenScale * airScale) - rightX * 0.54, effYBase - 0.13, car.z - fwdZ * (2.23 * lenScale * airScale) - rightZ * 0.54, effPitch, drawAngle, effRoll, airScale, airScale, airScale, [0.86, 0.90, 0.96], 0.96, 0.10, 0.95);
    } else {
      drawMesh(meshes.bevelBox, car.x - fwdX * (2.25 * lenScale * airScale) - rightX * 0.54, effYBase - 0.13, car.z - fwdZ * (2.25 * lenScale * airScale) - rightZ * 0.54, effPitch, drawAngle, effRoll, 0.22, 0.12, 0.30, [0.84, 0.88, 0.95], 0.95, 0.12, 0.92);
    }

    // 5. Sculpted Side Mirrors (Housing + Reflective Glass), Windshield Wipers & Rear Spoiler (none / ducktail / gt_wing)
    if (!isCockpitSelf) {
      [-1.01, 1.01].forEach(side => {
        if (applyDmg && ((side < 0 && damageState.leftMirrorBroken) || (side > 0 && damageState.rightMirrorBroken))) return;
        const mx = car.x + fwdX * 0.58 + rightX * (side * airScale);
        const mz = car.z + fwdZ * 0.58 + rightZ * (side * airScale);
        drawMesh(meshes.bevelBox, mx, effYBase + 0.43, mz, effPitch, drawAngle, effRoll, 0.21 * airScale, 0.115 * airScale, 0.15 * airScale, paintCol, 0.55, 0.24, paintCoat);
        drawMesh(meshes.vplane, mx - fwdX * 0.08, effYBase + 0.43, mz - fwdZ * 0.08, effPitch, drawAngle + Math.PI, effRoll, 0.15 * airScale, 0.08 * airScale, 1, [0.76, 0.88, 0.98], 0.95, 0.04, 1.0, [0.08, 0.12, 0.18]);
      });
      // Windshield wipers & subtle roof antenna
      [-0.28, 0.24].forEach(wxOff => {
        drawMesh(meshes.box, car.x + fwdX * (0.78 * lenScale * airScale) + rightX * wxOff, effYBase + 0.415, car.z + fwdZ * (0.78 * lenScale * airScale) + rightZ * wxOff, -0.05 + effPitch, drawAngle + 0.24, effRoll, 0.46, 0.024, 0.03, [0.08, 0.09, 0.12], 0.2, 0.7, 0.1);
      });
      if (modelId === "egea") {
        drawMesh(meshes.bevelBox, car.x - fwdX * 0.65, effYBase + 0.93 * airScale, car.z - fwdZ * 0.65, effPitch, drawAngle, effRoll, 0.08, 0.09, 0.18, [0.10, 0.12, 0.16], 0.5, 0.22, 0.85);
      }
    }
    const spoilerChoice = (custom && custom.spoiler) || "none";
    const hasDucktail = isPlayer
      ? spoilerChoice === "ducktail"
      : (spoilerChoice === "ducktail" || modelId === "dogan" || modelId === "egea");
    if (!isCockpitSelf && modelId !== "kartal") {
      const pSpX = car.x - fwdX * (1.89 * lenScale * airScale);
      const pSpZ = car.z - fwdZ * (1.89 * lenScale * airScale);
      if (spoilerChoice === "lip_spoiler" && meshes.lipSpoiler) {
        drawMesh(meshes.lipSpoiler, pSpX, effYBase + 0.46, pSpZ, effPitch, drawAngle, effRoll, airScale, airScale, airScale, [0.12, 0.14, 0.18], 0.55, 0.22, 0.85);
      } else if (spoilerChoice === "gt_wing") {
        if (meshes.gtWing) {
          drawMesh(meshes.gtWing, pSpX, effYBase + 0.48, pSpZ, effPitch, drawAngle, effRoll, airScale, airScale, airScale, [0.11, 0.13, 0.17], 0.65, 0.22, 0.85);
        } else {
          drawMesh(meshes.bevelBox, car.x - fwdX * (1.90 * lenScale * airScale), effYBase + 0.80, car.z - fwdZ * (1.90 * lenScale * airScale), effPitch + 0.08, drawAngle, effRoll, 2.02 * airScale, 0.07 * airScale, 0.38 * airScale, [0.10, 0.12, 0.16], 0.55, 0.22, 0.85);
        }
      } else if (spoilerChoice === "drag_wing" && meshes.dragWing) {
        drawMesh(meshes.dragWing, pSpX, effYBase + 0.48, pSpZ, effPitch, drawAngle, effRoll, airScale, airScale, airScale, [0.10, 0.12, 0.16], 0.72, 0.20, 0.88);
      } else if (hasDucktail) {
        if (meshes.ducktail) {
          drawMesh(meshes.ducktail, car.x - fwdX * (1.90 * lenScale * airScale), effYBase + 0.46, car.z - fwdZ * (1.90 * lenScale * airScale), effPitch, drawAngle, effRoll, airScale, airScale, airScale, paintCol, 0.65, 0.22, paintCoat);
        } else {
          drawMesh(meshes.bevelBox, car.x - fwdX * (1.92 * lenScale * airScale), effYBase + 0.49, car.z - fwdZ * (1.92 * lenScale * airScale), effPitch - 0.28, drawAngle, effRoll, 1.76 * airScale, 0.12 * airScale, 0.26 * airScale, paintCol, 0.65, 0.22, paintCoat);
        }
      }
    }

    // 6. Crisp 512x256 Front Grille/Headlamps + Rear Taillights & Chrome Bezel Trim
    drawMesh(meshes.bevelBox, car.x + fwdX * (2.11 * lenScale * airScale), effYBase + 0.14, car.z + fwdZ * (2.11 * lenScale * airScale), effPitch, drawAngle, effRoll, 1.78 * airScale, 0.38 * airScale, 0.08 * airScale, [0.12, 0.14, 0.18], 0.45, 0.32, 0.45);
    drawMesh(meshes.bevelBox, car.x - fwdX * (2.11 * lenScale * airScale), effYBase + 0.14, car.z - fwdZ * (2.11 * lenScale * airScale), effPitch, drawAngle, effRoll, 1.78 * airScale, 0.38 * airScale, 0.08 * airScale, [0.12, 0.14, 0.18], 0.45, 0.32, 0.45);
    gl.disable(gl.CULL_FACE);
    const frontTex = car.isPolice ? textures.policeFront
      : (modelId === "dogan" ? (textures.doganFront || textures.carFront)
      : (modelId === "murat131" ? (textures.murat131Front || textures.serceFront)
      : (modelId === "serce" ? textures.serceFront
      : (modelId === "broadway" ? textures.broadwayFront
      : (modelId === "egea" ? textures.egeaFront : textures.carFront)))));
    const rearTex = car.isPolice ? textures.policeRear
      : (modelId === "dogan" ? (textures.doganRear || textures.carRear)
      : (modelId === "murat131" ? (textures.murat131Rear || textures.serceRear)
      : (modelId === "serce" ? textures.serceRear
      : (modelId === "broadway" ? textures.broadwayRear
      : (modelId === "egea" ? textures.egeaRear : textures.carRear)))));
    const intactLamps = (!applyDmg || !damageState.leftHeadlightBroken ? 0.5 : 0) + (!applyDmg || !damageState.rightHeadlightBroken ? 0.5 : 0);
    const procFlash = isPlayer ? Math.min(1.0, activeHeadlightFlash * 2.5) * 1.45 : 0;
    drawMesh(meshes.vplane, car.x + fwdX * (2.155 * lenScale * airScale), effYBase + 0.14, car.z + fwdZ * (2.155 * lenScale * airScale), effPitch, drawAngle, effRoll, 1.74 * airScale, 0.36 * airScale, 1, [1, 1, 1], 0.2, 0.2, 0.35, [(0.30 + procFlash) * intactLamps, (0.28 + procFlash) * intactLamps, (0.22 + procFlash) * intactLamps], 0, frontTex);
    if (applyDmg && damageState.leftHeadlightBroken) {
      drawMesh(meshes.box, car.x + fwdX * (2.165 * lenScale) - rightX * 0.64, effYBase + 0.15, car.z + fwdZ * (2.165 * lenScale) - rightZ * 0.64, effPitch, drawAngle, effRoll, 0.34, 0.22, 0.06, [0.06, 0.07, 0.09], 0.1, 0.9, 0.0);
    }
    if (applyDmg && damageState.rightHeadlightBroken) {
      drawMesh(meshes.box, car.x + fwdX * (2.165 * lenScale) + rightX * 0.64, effYBase + 0.15, car.z + fwdZ * (2.165 * lenScale) + rightZ * 0.64, effPitch, drawAngle, effRoll, 0.34, 0.22, 0.06, [0.06, 0.07, 0.09], 0.1, 0.9, 0.0);
    }
    const rearEmissive = car.gear === "R" ? [1.05, 1.05, 1.1] : (car.braking ? [1.25, 0.20, 0.20] : [0.52, 0.13, 0.13]);
    drawMesh(meshes.vplane, car.x - fwdX * (2.155 * lenScale * airScale), effYBase + 0.14, car.z - fwdZ * (2.155 * lenScale * airScale), effPitch, drawAngle + Math.PI, effRoll, 1.74 * airScale, 0.36 * airScale, 1, [1, 1, 1], 0.2, 0.2, 0.35, rearEmissive, 0, rearTex);
    if (!car.isPolice && (car.hazardTimer || 0) > 0 && Math.sin(now * 14) > 0) {
      [-0.74, 0.74].forEach(sideX => {
        drawMesh(meshes.bevelBox, car.x - fwdX * (2.14 * lenScale * airScale) + rightX * (sideX * airScale), effYBase + 0.16, car.z - fwdZ * (2.14 * lenScale * airScale) + rightZ * (sideX * airScale), effPitch, drawAngle, effRoll, 0.16, 0.11, 0.08, [1.0, 0.62, 0.05], 0.1, 0.2, 0.8, [2.4, 1.25, 0.08]);
      });
    }

    if (car.isPolice) {
      drawMesh(meshes.bevelBox, car.x, effYBase + 0.14, car.z, effPitch, drawAngle, effRoll, 2.00 * airScale, 0.15 * airScale, 2.25 * airScale, [0.06, 0.34, 0.90], 0.35, 0.26, 0.70);
      drawMesh(meshes.vplane, car.x + fwdX * 0.38 + rightX * (1.00 * airScale), effYBase + 0.17, car.z + fwdZ * 0.38 + rightZ * (1.00 * airScale), effPitch, drawAngle + Math.PI * 0.5, effRoll, 1.15, 0.34, 1, [1, 1, 1], 0, 0.3, 0, [0.22, 0.34, 0.55], 0, textures.policeDoor);
      drawMesh(meshes.vplane, car.x + fwdX * 0.38 - rightX * (1.00 * airScale), effYBase + 0.17, car.z + fwdZ * 0.38 - rightZ * (1.00 * airScale), effPitch, drawAngle - Math.PI * 0.5, effRoll, 1.15, 0.34, 1, [1, 1, 1], 0, 0.3, 0, [0.22, 0.34, 0.55], 0, textures.policeDoor);
    }

    // Rear window sticker angled flush along rear glass
    if (!isCockpitSelf && custom && custom.sticker && (!applyDmg || !damageState.rearGlassBroken)) {
      if (!meshes.stickerTex[custom.sticker]) meshes.stickerTex[custom.sticker] = createStickerTexture(custom.sticker);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      drawMesh(meshes.vplane, car.x - fwdX * 0.98, effYBase + 0.66, car.z - fwdZ * 0.98, effPitch - 0.42, drawAngle + Math.PI, effRoll, 1.05, 0.20, 1, [1, 1, 1], 0, 0.4, 0, [0.85, 0.85, 0.85], 0, meshes.stickerTex[custom.sticker]);
      gl.disable(gl.BLEND);
    }
    gl.enable(gl.CULL_FACE);

    // Kartal Roof Rack + Luggage
    if (!isCockpitSelf && modelId === "kartal") {
      drawMesh(meshes.bevelBox, car.x - fwdX * 0.48, effYBase + 0.96, car.z - fwdZ * 0.48, effPitch, drawAngle, effRoll, 1.12, 0.18, 1.25, [0.65, 0.48, 0.28], 0.1, 0.75, 0);
    }

    // Full Panorama Cockpit Interior: Wide-Angle Framing, Raised Dash Cowl, Live 3D Animated Gauges, Dikiz Mirror & Dual Side Mirrors!
    if (isCockpitSelf) {
      const dashTex = modelId === "egea" ? textures.cockpitDashModern : textures.cockpitDash;
      const dashW = 1.12;
      const dashH = 0.34;
      const dashX = car.x + fwdX * 0.48 - rightX * 0.20;
      const dashY = effYBase + 0.50;
      const dashZ = car.z + fwdZ * 0.48 - rightZ * 0.20;

      // Lower dashboard shelf & clean cowl hood
      drawMesh(meshes.bevelBox, car.x + fwdX * 0.64, effYBase + 0.33, car.z + fwdZ * 0.64, effPitch, drawAngle, effRoll, 1.72, 0.24, 0.44, [0.11, 0.13, 0.17], 0.18, 0.62, 0.20);
      drawMesh(meshes.bevelBox, dashX + fwdX * 0.04, dashY + 0.19, dashZ + fwdZ * 0.04, effPitch, drawAngle, effRoll, 0.94, 0.06, 0.26, [0.08, 0.10, 0.14], 0.15, 0.65, 0.15);

      // Glowing instrument cluster panel + live RPM/KMH 3D animated needles & gear display
      const rpmVal = M.clamp(car.rpm !== undefined ? car.rpm : Math.min(1.0, (car.speedKmh || 0) / 140), 0.12, 1.0);
      const spdVal = M.clamp((car.speedKmh || 0) / 220, 0, 1.0);
      const dashGlow = nosActive ? [0.46, 0.92, 1.20] : [0.52 + rpmVal * 0.24, 0.60 + rpmVal * 0.12, 0.56];
      gl.disable(gl.CULL_FACE);
      drawMesh(meshes.vplane, dashX, dashY, dashZ, effPitch, drawAngle + Math.PI, effRoll, dashW, dashH, 1, [1, 1, 1], 0, 0.35, 0, dashGlow, 0, dashTex);
      gl.enable(gl.CULL_FACE);

      // Live rotating Tachometer needle (u = 136/512 -> +0.2625 along right) & Speedometer needle (u = 286/512 -> -0.0656 along right)
      const needlePitch = effPitch;
      const drawGaugeNeedle = (rightOff, normVal, needleCol, needleEm) => {
        const cx = dashX - fwdX * 0.012 + rightX * rightOff;
        const cz = dashZ - fwdZ * 0.012 + rightZ * rightOff;
        const cy = dashY - 0.004;
        const rz = M.lerp(2.22, -2.22, M.clamp(normVal, 0, 1));
        const halfLen = 0.039;
        const sinRz = Math.sin(rz), cosRz = Math.cos(rz);
        const nx = cx + rightX * (sinRz * halfLen);
        const nz = cz + rightZ * (sinRz * halfLen);
        const ny = cy + cosRz * halfLen;
        drawMesh(meshes.box, nx, ny, nz, needlePitch, drawAngle + Math.PI, effRoll + rz, 0.011, halfLen * 2.0, 0.008, needleCol, 0.1, 0.2, 0.8, needleEm);
        drawMesh(meshes.bevelBox, cx, cy, cz, needlePitch, drawAngle + Math.PI, effRoll, 0.026, 0.026, 0.014, [0.85, 0.90, 0.96], 0.8, 0.2, 0.8, [0.2, 0.25, 0.3]);
      };
      drawGaugeNeedle(0.2625, rpmVal, rpmVal > 0.82 ? [1.0, 0.22, 0.26] : [0.20, 0.96, 0.56], rpmVal > 0.82 ? [1.8, 0.24, 0.28] : [0.24, 1.35, 0.65]);
      drawGaugeNeedle(-0.0656, spdVal, nosActive ? [0.0, 0.95, 1.0] : [1.0, 0.42, 0.12], nosActive ? [0.1, 1.5, 1.9] : [1.65, 0.45, 0.12]);

      // Live Digital Gear / Boost status strip inside the right instrument pod (u = 435/512 -> -0.3915 along right)
      const gearStr = car.gear || "N";
      const gearLvl = gearStr === "R" ? 1 : (gearStr === "N" ? 0 : (parseInt(gearStr.slice(1), 10) || 1));
      const gCol = gearStr === "R" ? [1.0, 0.68, 0.12] : (gearStr === "N" ? [0.0, 0.88, 1.0] : (gearLvl >= 4 ? [1.0, 0.28, 0.32] : [0.16, 0.94, 0.54]));
      const gEm = gearStr === "R" ? [1.4, 0.85, 0.12] : (gearStr === "N" ? [0.08, 1.15, 1.45] : (gearLvl >= 4 ? [1.5, 0.28, 0.34] : [0.18, 1.25, 0.62]));
      const podCx = dashX - fwdX * 0.012 - rightX * 0.3915;
      const podCz = dashZ - fwdZ * 0.012 - rightZ * 0.3915;
      for (let seg = 1; seg <= 5; seg++) {
        const lit = seg <= gearLvl || (gearStr === "N" && seg === 1);
        const sx = podCx + rightX * ((3 - seg) * 0.032);
        const sz = podCz + rightZ * ((3 - seg) * 0.032);
        drawMesh(
          meshes.box, sx, dashY - 0.015, sz, needlePitch, drawAngle + Math.PI, effRoll,
          0.022, lit ? 0.056 : 0.026, 0.010,
          lit ? gCol : [0.14, 0.18, 0.24], 0.1, 0.25, 0.5,
          lit ? gEm : [0.02, 0.03, 0.05]
        );
      }
      // Subtle center-console glow strip
      drawMesh(meshes.box, car.x + fwdX * 0.66 + rightX * 0.34, effYBase + 0.45, car.z + fwdZ * 0.66 + rightZ * 0.34, effPitch, drawAngle, effRoll, 0.56, 0.028, 0.22, modelId === "egea" ? [0.10, 0.12, 0.18] : [0.78, 0.12, 0.18], 0, 0.9, 0, modelId === "egea" ? [0.02, 0.12, 0.18] : [0.14, 0.02, 0.04]);

      // Slimmer, wider-set A-pillars & higher windshield header for unobstructed peripheral vision!
      [-0.87, 0.87].forEach(side => {
        drawMesh(meshes.bevelBox, car.x + fwdX * 0.52 + rightX * side, effYBase + 0.78, car.z + fwdZ * 0.52 + rightZ * side, -0.42 + effPitch, drawAngle, effRoll, 0.060, 0.64, 0.08, bodyCol, 0.5, 0.3, 0.8);
      });
      drawMesh(meshes.bevelBox, car.x + fwdX * 0.36, effYBase + 1.09, car.z + fwdZ * 0.36, effPitch, drawAngle, effRoll, 1.78, 0.07, 0.18, [0.15, 0.17, 0.22], 0.1, 0.7, 0);

      // Sporty 3D Steering Wheel seated cleanly below the gauges so dials stay 100% readable!
      const wheelRot = -(car.steer || 0) * 1.45;
      const swX = car.x + fwdX * 0.22 - rightX * 0.23;
      const swZ = car.z + fwdZ * 0.22 - rightZ * 0.23;
      drawMesh(meshes.box, car.x + fwdX * 0.31 - rightX * 0.23, effYBase + 0.39, car.z + fwdZ * 0.31 - rightZ * 0.23, -0.34 + effPitch, drawAngle, effRoll, 0.08, 0.08, 0.20, [0.11, 0.13, 0.17], 0.25, 0.5, 0.2);
      if (meshes.steeringWheel) {
        drawMesh(meshes.steeringWheel, swX, effYBase + 0.41, swZ, -0.34 + effPitch, drawAngle, effRoll + wheelRot, 0.94, 0.94, 0.94, [0.14, 0.16, 0.20], 0.35, 0.35, 0.50);
      } else {
        drawMesh(meshes.box, swX, effYBase + 0.41, swZ, effPitch, drawAngle, effRoll + wheelRot, 0.38, 0.05, 0.06, [0.16, 0.18, 0.22], 0.2, 0.5, 0.3);
      }

      // Upper Interior Rear-View Mirror (Dikiz Aynası) raised cleanly + Swinging Charm
      const dmX = car.x + fwdX * 0.42, dmZ = car.z + fwdZ * 0.42;
      drawMesh(meshes.bevelBox, dmX, effYBase + 0.99, dmZ, effPitch, drawAngle, effRoll, 0.32, 0.08, 0.05, [0.09, 0.11, 0.14], 0.3, 0.4, 0.35);
      gl.disable(gl.CULL_FACE);
      drawMesh(meshes.vplane, dmX - fwdX * 0.028, effYBase + 0.99, dmZ - fwdZ * 0.028, effPitch, drawAngle + Math.PI, effRoll, 0.28, 0.062, 1, [0.78, 0.89, 0.98], 0.96, 0.04, 1.0, [0.14, 0.20, 0.28]);
      gl.enable(gl.CULL_FACE);

      const sway = Math.sin(now * 4.2) * 0.14 - (car.roll || 0) * 2.8 - (car.steer || 0) * 0.38;
      const charmType = (custom && custom.charm) || "nazar";
      const charmCol = charmType === "cam" ? [0.10, 0.72, 0.30] : (charmType === "tespih" ? [0.88, 0.22, 0.14] : [0.06, 0.46, 1.0]);
      drawMesh(meshes.box, dmX, effYBase + 0.92, dmZ, 0, drawAngle, sway, 0.012, 0.11, 0.012, [0.85, 0.85, 0.88], 0.1, 0.5, 0);
      drawMesh(meshes.box, dmX + rightX * (Math.sin(sway) * 0.07), effYBase + 0.84, dmZ + rightZ * (Math.sin(sway) * 0.07), 0, drawAngle, sway, charmType === "tespih" ? 0.068 : 0.095, charmType === "cam" ? 0.13 : 0.095, 0.028, charmCol, 0.3, 0.2, 0.8, [0.18, 0.35, 0.55]);
      if (charmType === "nazar") {
        drawMesh(meshes.box, dmX - fwdX * 0.005 + rightX * (Math.sin(sway) * 0.07), effYBase + 0.84, dmZ - fwdZ * 0.005 + rightZ * (Math.sin(sway) * 0.07), 0, drawAngle, sway, 0.048, 0.048, 0.036, [0.96, 0.98, 1.0], 0.1, 0.2, 0.9, [0.4, 0.5, 0.6]);
      }

      // Left & Right Exterior Side-View Mirrors (Yan Aynalar) positioned visibly with angled reflective glass!
      [-1, 1].forEach(sideDir => {
        const smX = car.x + fwdX * 0.66 + rightX * (sideDir * 0.95);
        const smZ = car.z + fwdZ * 0.66 + rightZ * (sideDir * 0.95);
        const yawAim = drawAngle + Math.PI - sideDir * 0.22;
        drawMesh(meshes.bevelBox, smX, effYBase + 0.56, smZ, effPitch, drawAngle - sideDir * 0.20, effRoll, 0.23, 0.12, 0.10, bodyCol, 0.55, 0.24, paintCoat);
        gl.disable(gl.CULL_FACE);
        drawMesh(meshes.vplane, smX - fwdX * 0.055, effYBase + 0.56, smZ - fwdZ * 0.055, effPitch, yawAim, effRoll, 0.19, 0.09, 1, [0.80, 0.90, 0.99], 0.96, 0.04, 1.0, [0.15, 0.22, 0.30]);
        gl.enable(gl.CULL_FACE);
      });

      // Twin windshield wiper blades resting near hood cowl (actively sweep in rainy weather!)
      const wipeSweep = activeWeather === "rain" ? (Math.sin(now * 6.5) * 0.58 + 0.34) : 0;
      [-0.24, 0.22].forEach(wxOff => {
        drawMesh(meshes.box, car.x + fwdX * (0.86 - wipeSweep * 0.10) + rightX * (wxOff + wipeSweep * 0.12), effYBase + 0.45 + wipeSweep * 0.18, car.z + fwdZ * (0.86 - wipeSweep * 0.10) + rightZ * (wxOff + wipeSweep * 0.12), -0.04 + effPitch, drawAngle + 0.22 + wipeSweep * 0.85, effRoll + wipeSweep * 0.45, 0.46, 0.022, 0.028, [0.08, 0.09, 0.12], 0.2, 0.7, 0.1);
      });
    } else if (isGarageClose === true || isGarageClose === "garage" || isGarageClose === "menu") {
      const sway = Math.sin(now * 3.5) * 0.28 + (car.steer || 0) * 0.45;
      const charmCol = custom && custom.charm === "cam" ? [0.1, 0.72, 0.32] : (custom && custom.charm === "tespih" ? [0.85, 0.22, 0.16] : [0.06, 0.48, 1.0]);
      drawMesh(meshes.box, car.x + fwdX * 0.46, effYBase + 0.66, car.z + fwdZ * 0.46, 0, drawAngle, sway, 0.12, 0.16, 0.04, charmCol, 0.2, 0.2, 0.8, [0.15, 0.35, 0.55]);
    }

    // Police Sleek Aerodynamic Lightbar on Roof
    if (car.isPolice) {
      const flashHz = car.policeLevel >= 3 ? 16 : 9;
      const phase = photosensitiveSafe ? (Math.sin(now * 6) > 0 ? 1 : 0) : (Math.sin(now * flashHz) > 0 ? 1 : 0);
      const rGlow = phase > 0.5 ? [2.8, 0.18, 0.32] : [0.2, 0.02, 0.04];
      const bGlow = phase <= 0.5 ? [0.18, 0.62, 2.8] : [0.02, 0.08, 0.22];
      drawMesh(meshes.bevelBox, car.x - fwdX * 0.12, effYBase + 0.94 * airScale, car.z - fwdZ * 0.12, effPitch, drawAngle, effRoll, 1.08 * airScale, 0.12 * airScale, 0.28 * airScale, [0.18, 0.20, 0.26], 0.4, 0.3, 0.4);
      drawMesh(meshes.bevelBox, car.x - fwdX * 0.12 - rightX * (0.32 * airScale), effYBase + 0.96 * airScale, car.z - fwdZ * 0.12 - rightZ * (0.32 * airScale), effPitch, drawAngle, effRoll, 0.48 * airScale, 0.15 * airScale, 0.26 * airScale, [1, 0.2, 0.25], 0, 0.18, 0.7, rGlow);
      drawMesh(meshes.bevelBox, car.x - fwdX * 0.12 + rightX * (0.32 * airScale), effYBase + 0.96 * airScale, car.z - fwdZ * 0.12 + rightZ * (0.32 * airScale), effPitch, drawAngle, effRoll, 0.48 * airScale, 0.15 * airScale, 0.26 * airScale, [0.2, 0.5, 1], 0, 0.18, 0.7, bGlow);
    }

    // 4 Chunky 3D Multi-Part Wheels (Tucked Inner Arch Liners + Matte Tire + Flush Rim + Solid Brake Disc + Caliper!)
    const rimId = (custom && custom.rim) || "cms40";
    const rimCol = rimId === "bbs" ? [0.92, 0.74, 0.24] : (rimId === "mangels" ? [0.88, 0.92, 0.98] : [0.76, 0.80, 0.88]);
    const capCol = rimId === "bbs" ? [0.82, 0.14, 0.18] : (rimId === "mangels" ? [0.12, 0.34, 0.82] : [0.12, 0.14, 0.18]);
    const trackSpread = stanceMode === "basik" ? 0.955 : (stanceMode === "air" ? 0.945 : 0.925);
    const wheelScaleW = stanceMode === "basik" ? 1.06 : 1.0;
    const wheelOffsets = [
      [-trackSpread, 1.38 * lenScale, true],
      [trackSpread, 1.38 * lenScale, true],
      [-trackSpread, -1.34 * lenScale, false],
      [trackSpread, -1.34 * lenScale, false]
    ];
    const WHEEL_CENTER_Y = 0.387; // Tire radius (0.355) + road asphalt surface (0.032)
    const sampleWheelSurface = (wx, wz) => {
      if (!isGarageClose && (gY > 0.04 || Math.abs(pitch) > 0.025) && window.PhysicsAI && window.PhysicsAI.getBridgeElevation) {
        const br = window.PhysicsAI.getBridgeElevation(wx, wz, gY + 1.5);
        if (br && br.onBridge) return br.y;
      }
      return gY;
    };
    wheelOffsets.forEach(([ox, oz, isFront], wIdx) => {
      const wx = car.x + fwdX * (oz * airScale) + rightX * (ox * airScale);
      const wz = car.z + fwdZ * (oz * airScale) + rightZ * (ox * airScale);
      const wheelGroundY = sampleWheelSurface(wx, wz);
      if (!isCockpitSelf && meshes.wheelWell) {
        const lnx = car.x + fwdX * (oz * airScale) + rightX * (ox * 0.62 * airScale);
        const lnz = car.z + fwdZ * (oz * airScale) + rightZ * (ox * 0.62 * airScale);
        drawMesh(meshes.wheelWell, lnx, WHEEL_CENTER_Y + wheelGroundY + jumpY + sagY * 0.35, lnz, 0, drawAngle, 0, airScale, 0.93 * airScale, 0.93 * airScale, [0.035, 0.04, 0.055], 0.05, 0.92, 0.0);
      }
      if (applyDmg && damageState.wheelDetached[wIdx]) {
        const hx = car.x + fwdX * (oz * airScale) + rightX * (ox * 0.86 * airScale);
        const hz = car.z + fwdZ * (oz * airScale) + rightZ * (ox * 0.86 * airScale);
        drawMesh(meshes.brakeDisc, hx, 0.22 + wheelGroundY + jumpY, hz, 0, drawAngle, 0, 1, 1, 1, [0.22, 0.25, 0.30], 0.8, 0.4, 0.2);
        return;
      }
      const wy = WHEEL_CENTER_Y + wheelGroundY + jumpY;
      const wobble = applyDmg ? Math.sin(now * 28 + wIdx) * (damageState.wheelWobble[wIdx] || 0) * 0.16 : 0;
      const wAng = drawAngle - (isFront ? (car.steer || 0) * 0.54 : 0) + wobble;
      const negCamber = stanceOffsetY < -0.030 ? Math.min(0.078, Math.abs(stanceOffsetY) * 1.10) : 0;
      const camber = ox > 0 ? -negCamber : negCamber;
      const wRoll = camber + wobble * 0.5;
      const spin = car.wheelSpin || 0;

      // (a) Matte Black Rubber Tire + Deep-Dish Metallic Rim Barrel + Solid Brake Rotor Backing + Center Hub
      const brakeHeat = car.braking ? Math.min(1.0, Math.max(0.0, ((car.speed || 0) - 9.0) / 22.0)) : 0.0;
      const discEm = brakeHeat > 0.05 ? [1.45 * brakeHeat, 0.28 * brakeHeat, 0.04 * brakeHeat] : [0, 0, 0];
      drawMesh(meshes.tire, wx, wy, wz, spin, wAng, wRoll, airScale * wheelScaleW, airScale, airScale, [0.065, 0.07, 0.085], 0.02, 0.88, 0.0);
      drawMesh(meshes.rimBarrel, wx, wy, wz, spin, wAng, wRoll, airScale * wheelScaleW, airScale, airScale, rimCol, 0.94, 0.14, 0.92);
      drawMesh(meshes.brakeDisc, wx, wy, wz, spin, wAng, wRoll, airScale * wheelScaleW, airScale, airScale, brakeHeat > 0.05 ? [0.85, 0.42, 0.32] : [0.22, 0.25, 0.30], 0.86, 0.34, 0.40, discEm);
      drawMesh(meshes.hubCap, wx, wy, wz, spin, wAng, wRoll, airScale * wheelScaleW, airScale, airScale, capCol, 0.74, 0.20, 0.82);

      // (b) Single-Draw 3D Flush Rim Spokes + Lug Nuts + Painted Brake Caliper
      const spokeMesh = meshes.rimSpokes && (meshes.rimSpokes[rimId] || meshes.rimSpokes.cms40);
      if (spokeMesh) {
        drawMesh(spokeMesh, wx, wy, wz, spin, wAng, wRoll, airScale * wheelScaleW, airScale, airScale, rimCol, 0.94, 0.14, 0.92);
      }
      const sFwdX = Math.sin(wAng), sFwdZ = Math.cos(wAng);
      const sRightX = Math.cos(wAng), sRightZ = -Math.sin(wAng);
      const dishOff = (ox > 0 ? 0.055 : -0.055) * airScale * wheelScaleW;
      if (isPlayer || isGarageClose) {
        drawMesh(meshes.bevelBox, wx - sRightX * (dishOff * 0.38) + sFwdX * 0.11, wy + 0.075, wz - sRightZ * (dishOff * 0.38) + sFwdZ * 0.11, 0, wAng, wRoll, 0.05, 0.10, 0.075, [0.92, 0.14, 0.18], 0.4, 0.22, 0.75);
      }
    });

    // Flickering Engine Fire Cones under/above hood at critical damage!
    if (applyDmg && damageState.engineFireActive) {
      const f1 = 0.55 + Math.random() * 0.55;
      const f2 = 0.45 + Math.random() * 0.45;
      drawMesh(meshes.cone, car.x + fwdX * (1.28 * lenScale) - rightX * 0.24, effYBase + 0.52 + f1 * 0.28, car.z + fwdZ * (1.28 * lenScale) - rightZ * 0.24, 0, drawAngle, 0.12, 0.42, f1, 0.42, [1.0, 0.38, 0.05], 0, 0.1, 0, [2.4, 0.95, 0.15]);
      drawMesh(meshes.cone, car.x + fwdX * (1.42 * lenScale) + rightX * 0.22, effYBase + 0.50 + f2 * 0.25, car.z + fwdZ * (1.42 * lenScale) + rightZ * 0.22, 0, drawAngle, -0.14, 0.34, f2, 0.34, [1.0, 0.82, 0.18], 0, 0.1, 0, [2.8, 1.8, 0.35]);
    }

    // Flickering NOS / Ara-gaz / Downshift Volumetric Exhaust Backfire Flame!
    if (isPlayer && (nosActive || (car.backfireTimer || 0) > 0)) {
      queueCarExhaustFlames(car, modelId, false, nosActive, lenScale, airScale, effYBase, fwdX, fwdZ, rightX, rightZ, drawAngle, effPitch, effRoll, now);
    }
  }

  function renderCarShadow(car, custom, isPlayer) {
    const modelId = (custom && custom.carId) || car.carId || "sahin";
    const gY = car.groundY || 0;
    const jumpY = car.jumpY || 0;
    const airScale = 1.0 + Math.min(0.24, jumpY * 0.065);
    const drawAngle = car.angle + (car.airSpin || 0);
    const glbModel = window.GlbLoader ? window.GlbLoader.getCarModel(modelId) : null;
    if (glbModel && glbModel.parts && glbModel.parts.length > 0) {
      const glbBaseY = gY + 0.032 + jumpY;
      const fwdX = Math.sin(drawAngle), fwdZ = Math.cos(drawAngle);
      const rightX = Math.cos(drawAngle), rightZ = -Math.sin(drawAngle);
      const sParts = glbModel.shadowParts || glbModel.parts;
      for (let pi = 0; pi < sParts.length; pi++) {
        const part = sParts[pi];
        if (part.isWheel) {
          const [ox, oy, oz] = part.offset;
          drawShadowMesh(part, car.x + fwdX * (oz * airScale) + rightX * (ox * airScale), glbBaseY + oy * airScale, car.z + fwdZ * (oz * airScale) + rightZ * (ox * airScale), car.pitch || 0, drawAngle, car.roll || 0, airScale, airScale, airScale);
        } else {
          drawShadowMesh(part, car.x, glbBaseY, car.z, car.pitch || 0, drawAngle, car.roll || 0, airScale, airScale, airScale);
        }
      }
      return;
    }
    const yBase = 0.45 + gY + jumpY;
    const lenScale = modelId === "serce" ? 0.88 : (modelId === "kartal" ? 1.08 : (modelId === "egea" ? 1.04 : 1.0));
    const fwdX = Math.sin(drawAngle), fwdZ = Math.cos(drawAngle);
    const cabinMesh = modelId === "kartal" ? meshes.cabinWagon
      : (modelId === "serce" ? meshes.cabinCompact
      : (modelId === "egea" ? (meshes.cabinEgea || meshes.cabinSedan) : meshes.cabinSedan));
    const cabinOff = (modelId === "kartal" ? -0.34 : (modelId === "egea" ? -0.22 : -0.18)) * airScale;
    const chassisMesh = (isPlayer && meshes.playerChassis) ? meshes.playerChassis : meshes.chassis;
    drawShadowMesh(chassisMesh, car.x, yBase + 0.11, car.z, car.pitch || 0, drawAngle, car.roll || 0, airScale, airScale, lenScale * airScale);
    drawShadowMesh(cabinMesh, car.x + fwdX * cabinOff, yBase + 0.59 * airScale, car.z + fwdZ * cabinOff, car.pitch || 0, drawAngle, car.roll || 0, airScale, airScale, airScale);
  }

  function renderShadowPass(targetX, targetZ, lightDir, halfExtent, distCam, state, now, isGarageOrMenu) {
    if (!shadowEnabled || !shadowFBO || !shadowProgram) return false;
    const texelWorld = (halfExtent * 2.0) / Math.max(1, shadowSize);
    const snapX = isGarageOrMenu ? targetX : Math.round(targetX / texelWorld) * texelWorld;
    const snapZ = isGarageOrMenu ? targetZ : Math.round(targetZ / texelWorld) * texelWorld;
    const eye = [
      snapX + lightDir[0] * distCam,
      lightDir[1] * distCam,
      snapZ + lightDir[2] * distCam
    ];
    M.mat4Ortho(-halfExtent, halfExtent, -halfExtent, halfExtent, 2.0, distCam * 2.2, lightProjMat);
    M.mat4LookAt(eye, [snapX, 0, snapZ], [0, 1, 0], lightViewMat);
    M.mat4Multiply(lightProjMat, lightViewMat, lightVPMat);

    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFBO);
    gl.viewport(0, 0, shadowSize, shadowSize);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.8, 3.5);

    gl.useProgram(shadowProgram);
    gl.uniformMatrix4fv(shadowUniforms.uLightVP, false, lightVPMat);

    if (isGarageOrMenu) {
      const stageSpin = now * 0.24;
      const carAngle = 0.38 + stageSpin;
      drawShadowMesh(meshes.tower, 0, 0.14, 0, 0, stageSpin, 0, 6.85, 0.12, 6.85);
      renderCarShadow({ x: 0, z: 0, angle: carAngle, groundY: 0.168, carId: state.custom.carId }, state.custom, true);
    } else {
      const px = state.player.x, pz = state.player.z;
      renderCarShadow(state.player, state.custom, true);
      for (let i = 0; i < state.police.length; i++) {
        const cop = state.police[i];
        if (Math.abs(cop.x - px) < 62 && Math.abs(cop.z - pz) < 62) renderCarShadow(cop, null, false);
      }
      for (let i = 0; i < state.civilians.length; i++) {
        const civ = state.civilians[i];
        if (Math.abs(civ.x - px) < 62 && Math.abs(civ.z - pz) < 62) {
          if (civ.kind === "tram") drawShadowMesh(meshes.box, civ.x, 1.45, civ.z, 0, civ.angle, 0, 2.3, 2.8, 9.2);
          else {
            const civId = civ.kind === "dolmus" ? "kartal" : (civ.kind === "sedan" ? (i % 3 === 0 ? "broadway" : (i % 3 === 1 ? "egea" : "serce")) : "sahin");
            _shCivDrawObj.x = civ.x;
            _shCivDrawObj.z = civ.z;
            _shCivDrawObj.angle = civ.angle;
            _shCivDrawObj.groundY = civ.groundY || 0;
            _shCivDrawObj.pitch = civ.pitch || 0;
            _shCivDrawObj.roll = civ.roll || 0;
            _shCivDrawObj.jumpY = civ.jumpY || 0;
            _shCivDrawObj.carId = civId;
            renderCarShadow(_shCivDrawObj, null, false);
          }
        }
      }
      if (state.parkedCars) {
        for (let i = 0; i < state.parkedCars.length; i++) {
          const pk = state.parkedCars[i];
          if (Math.abs(pk.x - px) < 62 && Math.abs(pk.z - pz) < 62) renderCarShadow(pk, null, false);
        }
      }
      const shBlds = (worldRenderData.spatial && worldRenderData.spatial.buildings)
        ? worldRenderData.spatial.buildings.queryRadius(px, pz, 85, _qResB)
        : worldRenderData.buildings;
      for (let i = 0; i < shBlds.length; i++) {
        const b = shBlds[i];
        if (Math.abs(b.cx - px) > 85 || Math.abs(b.cz - pz) > 85) continue;
        drawShadowMesh(meshes.box, b.cx, b.h * 0.5, b.cz, 0, 0, 0, b.w, b.h, b.d);
      }
      const cb = worldRenderData.cityBatches;
      if (cb) {
        if (cb.terracottaRoofVao) drawShadowMesh(cb.terracottaRoofVao, 0, 0, 0, 0, 0, 0, 1, 1, 1);
        if (cb.tramGantryVao) drawShadowMesh(cb.tramGantryVao, 0, 0, 0, 0, 0, 0, 1, 1, 1);
      }
      if (meshes.treeTrunkBase && meshes.treeFoliageBase) {
        const wTrees = (worldRenderData.spatial && worldRenderData.spatial.trees)
          ? worldRenderData.spatial.trees.queryRadius(px, pz, 75, _qResT)
          : (worldRenderData.trees || []);
        for (let i = 0; i < wTrees.length; i++) {
          const tr = wTrees[i];
          if (Math.abs(tr.x - px) > 75 || Math.abs(tr.z - pz) > 75) continue;
          const b = tr.bentAngle || 0;
          const ry = b > 0.002 ? Math.atan2(tr.bendDirX || 0, tr.bendDirZ || 1) : 0;
          const s = tr.s || 1.0;
          if (tr.kind === "palm" && meshes.palmTrunkBase && meshes.palmFrondsBase) {
            drawShadowMesh(meshes.palmTrunkBase, tr.x, 0, tr.z, b, ry, 0, s, s, s);
            drawShadowMesh(meshes.palmFrondsBase, tr.x, 0, tr.z, b, ry, 0, s, s, s);
          } else {
            drawShadowMesh(meshes.treeTrunkBase, tr.x, 0, tr.z, b, ry, 0, s, s, s);
            drawShadowMesh(meshes.treeFoliageBase, tr.x, 0, tr.z, b, ry, 0, s, s, s);
          }
        }
      }
    }

    gl.disable(gl.POLYGON_OFFSET_FILL);
    return true;
  }

  function renderWorld(state, now, targetFbo) {
    activeExhaustFlames.length = 0;
    const city = worldRenderData.city;
    const dynActive = !!state.dynamicCycle && state.mode === "playing";
    const rainWeight = dynActive ? M.clamp(state.dynamicRain || 0, 0, 1) : (state.weather === "rain" ? 1.0 : 0.0);
    const snowWeight = dynActive ? M.clamp(state.dynamicSnow || 0, 0, 1) : (state.weather === "snow" ? 1.0 : 0.0);
    const isRain = rainWeight > 0.25;
    const isSnow = snowWeight > 0.25;
    const dawnT = state.dawnProgress || 0;
    const daylight = dynActive
      ? M.clamp(state.dynamicDaylight || 0, 0, 1)
      : (state.weather === "day_sunny" ? 1.0 : (state.weather === "sunset" ? 0.52 : Math.min(0.65, dawnT * 0.65)));
    const isDay = daylight > 0.72;
    const isSunset = !isDay && daylight > 0.28;
    const dayDim = 1.0 - daylight * 0.88;

    const nightSky = city === "istanbul" ? [0.06, 0.12, 0.24] : (city === "izmir" ? [0.05, 0.14, 0.26] : [0.07, 0.11, 0.22]);
    const nightFog = city === "istanbul" ? [0.04, 0.08, 0.16] : (city === "izmir" ? [0.04, 0.10, 0.19] : [0.05, 0.07, 0.14]);
    const sunsetBand = M.clamp(1.0 - Math.abs(daylight - 0.52) * 2.2, 0.0, 1.0);
    let skyCol = [
      M.lerp(M.lerp(nightSky[0], 0.46, daylight), 0.48, sunsetBand * 0.85),
      M.lerp(M.lerp(nightSky[1], 0.74, daylight), 0.32, sunsetBand * 0.85),
      M.lerp(M.lerp(nightSky[2], 0.98, daylight), 0.50, sunsetBand * 0.85)
    ];
    let fogCol = [
      M.lerp(M.lerp(nightFog[0], 0.68, daylight), 0.78, sunsetBand * 0.85),
      M.lerp(M.lerp(nightFog[1], 0.84, daylight), 0.48, sunsetBand * 0.85),
      M.lerp(M.lerp(nightFog[2], 0.96, daylight), 0.36, sunsetBand * 0.85)
    ];
    let moonCol = [
      M.lerp(M.lerp(0.95, 1.46, daylight), 1.42, sunsetBand * 0.80),
      M.lerp(M.lerp(0.98, 1.38, daylight), 0.88, sunsetBand * 0.80),
      M.lerp(M.lerp(1.15, 1.22, daylight), 0.52, sunsetBand * 0.80)
    ];
    let groundAmbient = [
      M.lerp(0.14, 0.42, daylight),
      M.lerp(0.13, 0.40, daylight),
      M.lerp(0.15, 0.38, daylight)
    ];
    let sunDir = [
      M.lerp(0.45, 0.54, daylight) + sunsetBand * 0.24,
      M.lerp(0.88, 0.96, daylight) - sunsetBand * 0.48,
      M.lerp(0.38, 0.42, daylight) + sunsetBand * 0.08
    ];

    const px = state.player.x, pz = state.player.z;
    const moonDir = sunDir;
    shadowFrameCounter = (shadowFrameCounter + 1) % shadowCadence;
    let hasShadow = hasCachedShadow && shadowEnabled && !!shadowTex;
    if (shadowFrameCounter === 0 || !hasCachedShadow) {
      hasShadow = renderShadowPass(px, pz, moonDir, 56, 86, state, now, false);
      hasCachedShadow = hasShadow;
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, targetFbo || null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(fogCol[0], fogCol[1], fogCol[2], 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    if (skyProgram && meshes.fsQuad) {
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(skyProgram);
      gl.uniform3f(skyUniforms.uCamRight, viewMat[0], viewMat[4], viewMat[8]);
      gl.uniform3f(skyUniforms.uCamUp, viewMat[1], viewMat[5], viewMat[9]);
      gl.uniform3f(skyUniforms.uCamFwd, -viewMat[2], -viewMat[6], -viewMat[10]);
      const tanHalfFov = 1.0 / (projMat[5] || 1.0);
      const aspect = (projMat[5] || 1.0) / (projMat[0] || 1.0);
      gl.uniform1f(skyUniforms.uTanHalfFov, tanHalfFov);
      gl.uniform1f(skyUniforms.uAspect, aspect);
      gl.uniform3fv(skyUniforms.uSunDir, moonDir);
      gl.uniform3fv(skyUniforms.uSkyColor, skyCol);
      gl.uniform3fv(skyUniforms.uFogColor, fogCol);
      gl.uniform1f(skyUniforms.uDaylight, daylight);
      gl.uniform1f(skyUniforms.uTime, now);
      gl.bindVertexArray(meshes.fsQuad.vao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.enable(gl.CULL_FACE);
    }

    gl.useProgram(program);
    gl.uniformMatrix4fv(uniforms.uVP, false, vpMat);
    gl.uniformMatrix4fv(uniforms.uLightVP, false, lightVPMat);
    gl.uniform3fv(uniforms.uCamPos, state.camPos);
    gl.uniform3fv(uniforms.uMoonDir, moonDir);
    gl.uniform3fv(uniforms.uMoonColor, moonCol);
    gl.uniform3fv(uniforms.uSkyColor, skyCol);
    gl.uniform3fv(uniforms.uGroundColor, groundAmbient);
    gl.uniform3fv(uniforms.uFogColor, fogCol);
    const baseFog = M.lerp(M.lerp(0.00105, 0.00056, daylight), 0.0018, rainWeight * 0.85);
    gl.uniform1f(uniforms.uFogDensity, state.cameraMode === "sky" ? baseFog * 0.42 : baseFog);
    gl.uniform3fv(uniforms.uCarPos, [state.player.x, 0.8 + (state.player.groundY || 0) + (state.player.jumpY || 0), state.player.z]);
    gl.uniform3fv(uniforms.uCarFwd, [Math.sin(state.player.angle), 0, Math.cos(state.player.angle)]);
    gl.uniform1f(uniforms.uRain, rainWeight);
    gl.uniform1f(uniforms.uSnow, snowWeight);
    gl.uniform1f(uniforms.uTime, now);
    gl.uniform1f(uniforms.uEnvMode, 0.0);
    gl.uniform1f(uniforms.uDaylight, daylight);
    gl.uniform1f(uniforms.uHeadlightBoost, Math.min(1.0, activeHeadlightFlash * 2.5));
    applyPbrUnderglowUniforms(state, now, false, rainWeight);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, textures.white1x1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, textures.pbrDetail || textures.white1x1);
    gl.uniform1i(uniforms.uDetailTex, 2);
    if (hasShadow) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, shadowTex);
      gl.uniform1i(uniforms.uShadowMap, 1);
      gl.uniform2f(uniforms.uShadowTexel, 1.0 / shadowSize, 1.0 / shadowSize);
      gl.uniform1f(uniforms.uShadowEnabled, 1.0);
    } else {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, textures.white1x1);
      gl.uniform1i(uniforms.uShadowMap, 1);
      gl.uniform1f(uniforms.uShadowEnabled, 0.0);
    }

    // Ground apron (sunlit greenery in day, crisp slate at night, crisp snow in winter)
    const groundCol = isSnow ? [0.74, 0.80, 0.90] : (isDay ? [0.34, 0.42, 0.30] : (isSunset ? [0.24, 0.22, 0.24] : [0.09, 0.11, 0.16]));
    drawMesh(meshes.quad, px, -0.05, pz, 0, 0, 0, 1400, 1, 1400, groundCol, 0.08, isRain ? 0.25 : 0.8, 0.0, [0, 0, 0], isSnow ? 3 : 0);

    // Shimmering Bosphorus Strait Water Zones (Avrupa <-> Anadolu, uSurfaceKind = 5 animated wave normals!)
    const wZones = worldRenderData.waterZones || [];
    for (let i = 0; i < wZones.length; i++) {
      const wz = wZones[i];
      const wCx = (wz.minX + wz.maxX) * 0.5;
      const wCz = (wz.minZ + wz.maxZ) * 0.5;
      const wW = Math.max(60, wz.maxX - wz.minX);
      const wD = Math.max(400, wz.maxZ - wz.minZ + 600);
      drawMesh(meshes.quad, wCx, -0.01, wCz, 0, 0, 0, wW, 1, wD, [0.04, 0.22, 0.42], 0.65, 0.06, 1.0, [0.02, 0.10, 0.20], 5);
      drawMesh(meshes.box, wz.minX - 1.5, 0.65, wCz, 0, 0, 0, 3.0, 1.4, wD, [0.42, 0.48, 0.58], 0.2, 0.7, 0.1, [0.05, 0.08, 0.12]);
      drawMesh(meshes.box, wz.maxX + 1.5, 0.65, wCz, 0, 0, 0, 3.0, 1.4, wD, [0.42, 0.48, 0.58], 0.2, 0.7, 0.1, [0.05, 0.08, 0.12]);
    }

    const cb = worldRenderData.cityBatches;

    // Animated Bosphorus Ferries (Şehir Hatları Vapurları) & Coastline
    if (cb && cb.ferries && cb.ferries.length > 0) {
      for (let i = 0; i < cb.ferries.length; i++) {
        const fr = cb.ferries[i];
        const spanZ = Math.max(120, fr.zMax - fr.zMin);
        const rawT = ((now * fr.speed / spanZ) + fr.phase) % 1.0;
        const fz = fr.dir > 0 ? (fr.zMin + rawT * spanZ) : (fr.zMax - rawT * spanZ);
        const bob = Math.sin(now * 2.1 + i * 1.7) * 0.14;
        const fAng = fr.dir > 0 ? 0 : Math.PI;
        // Hull + Upper passenger deck + glowing cabin strip + funnel
        drawMesh(meshes.bevelBox, fr.x, 0.72 + bob, fz, 0, fAng, 0, 5.4, 1.35, 18.0, [0.92, 0.95, 0.98], 0.25, 0.35, 0.7);
        drawMesh(meshes.bevelBox, fr.x, 1.95 + bob, fz, 0, fAng, 0, 4.4, 1.2, 12.8, [0.96, 0.97, 1.0], 0.15, 0.3, 0.6, [0.16, 0.12, 0.06]);
        drawMesh(meshes.box, fr.x, 1.92 + bob, fz, 0, fAng, 0, 4.5, 0.42, 11.4, [1.0, 0.80, 0.38], 0, 0.2, 0, [0.95, 0.68, 0.22]);
        drawMesh(meshes.tower, fr.x, 3.25 + bob, fz - (fr.dir > 0 ? 2.2 : -2.2), 0, 0, 0, 1.15, 1.8, 1.15, [0.92, 0.56, 0.14], 0.2, 0.4, 0.4, [0.15, 0.08, 0.02]);
      }
    }

    // Batched Concrete City Perimeter Guardrails with Amber Reflectors (single draw call!)
    if (cb && cb.barrierVao) {
      drawMesh(cb.barrierVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.36, 0.40, 0.48], 0.25, 0.55, 0.2, [0.03, 0.04, 0.06]);
      if (cb.barrierAmberVao) {
        drawMesh(cb.barrierAmberVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [1.0, 0.62, 0.12], 0.1, 0.2, 0.8, [0.75, 0.42, 0.06]);
      }
    } else {
      const pBarriers = worldRenderData.perimeterBarriers || [];
      for (let i = 0; i < pBarriers.length; i++) {
        const pb = pBarriers[i];
        if (Math.abs(pb.x - px) > 360 || Math.abs(pb.z - pz) > 360) continue;
        drawMesh(meshes.box, pb.x, 0.65, pb.z, 0, pb.rot, 0, pb.w, 1.3, 1.2, [0.36, 0.40, 0.48], 0.25, 0.55, 0.2, [0.03, 0.04, 0.06]);
        if (pb.red) {
          drawMesh(meshes.box, pb.x, 1.36, pb.z, 0, pb.rot, 0, 1.8, 0.14, 1.3, [1.0, 0.62, 0.12], 0.1, 0.2, 0.8, [0.75, 0.42, 0.06]);
        }
      }
    }

    // Modül E: Continuous UV-Mapped Thickened Road Ribbons & Crosswalk Intersections (City-Authentic Styling!)
    const roadSurf = isRain ? 2 : (isSnow ? 3 : 1);
    const roadTint = isRain ? [0.78, 0.82, 0.92] : (isSnow ? [0.85, 0.90, 1.0] : [1.0, 1.0, 1.0]);
    const isIst = city === "istanbul";
    const isIzm = city === "izmir";
    const swTex = isIst ? textures.istanbulSidewalk : (isIzm ? textures.izmirSidewalk : textures.sidewalk);
    const interTex = isIst ? textures.istanbulIntersection : textures.intersection;
    for (let i = 0; i < worldRenderData.roadRibbons.length; i++) {
      const rb = worldRenderData.roadRibbons[i];
      drawMesh(rb.sidewalkVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.88, 0.89, 0.94], 0.05, 0.82, 0, [0, 0, 0], isSnow ? 3 : 0, swTex, [1, 1]);
      let rTex;
      if (rb.cobblestone) {
        rTex = isIst ? textures.istanbulTramCobble : textures.cobble;
      } else if (isIst) {
        rTex = rb.primary ? textures.istanbulAsphaltPrimary : textures.istanbulAsphalt;
      } else if (isIzm) {
        rTex = (rb.primary || rb.coastal) ? textures.izmirAsphaltPrimary : textures.izmirAsphalt;
      } else {
        rTex = rb.primary ? textures.asphaltPrimary : textures.asphalt;
      }
      drawMesh(rb.roadVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, roadTint, 0.18, isRain ? 0.16 : 0.52, 0.25, [0, 0, 0], roadSurf, rTex, [1, 1]);
      if (rb.rails) {
        drawMesh(rb.rails[0], 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.75, 0.85, 0.95], 0.9, 0.18, 0.7);
        drawMesh(rb.rails[1], 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.75, 0.85, 0.95], 0.9, 0.18, 0.7);
      }
    }

    // Crisp Zebra Crosswalk & Turkish Sarı Taramalı Kavşak Junction Pads
    const skyExpand = state.cameraMode === "sky" ? 1.65 : 1.32;
    const inters = worldRenderData.intersections || [];
    for (let i = 0; i < inters.length; i++) {
      const it = inters[i];
      if (Math.abs(it.x - px) > 280 * skyExpand || Math.abs(it.z - pz) > 280 * skyExpand) continue;
      drawMesh(meshes.quad, it.x, 0.039, it.z, 0, it.rot || 0, 0, it.w, 1, it.d, roadTint, 0.16, isRain ? 0.18 : 0.55, 0.2, [0, 0, 0], roadSurf, interTex, [1, 1]);
    }

    // Illuminated Turkish City Roundabouts & Meydan Monuments (Kızılay, Taksim, Boğa, Sıhhiye Hitit Güneşi, Kuğulu)
    const rbs = worldRenderData.roundabouts || [];
    for (let i = 0; i < rbs.length; i++) {
      const rb = rbs[i];
      if (Math.abs(rb.x - px) > 320 * skyExpand || Math.abs(rb.z - pz) > 320 * skyExpand) continue;
      const outerDia = (rb.outerR || 22) * 2.0;
      const innerDia = (rb.innerR || 7.2) * 2.0;
      drawMesh(meshes.tower, rb.x, 0.024, rb.z, 0, 0, 0, outerDia, 0.045, outerDia, [0.14, 0.18, 0.25], 0.16, isRain ? 0.16 : 0.55, 0.25, [0, 0, 0], roadSurf);
      drawMesh(meshes.tower, rb.x, 0.26, rb.z, 0, 0, 0, innerDia, 0.52, innerDia, [0.68, 0.70, 0.76], 0.1, 0.65, 0.15);
      // Glowing fountain pool ring + animated central water spray jets inside roundabout
      drawMesh(meshes.tower, rb.x, 0.54, rb.z, 0, 0, 0, innerDia * 0.86, 0.08, innerDia * 0.86, [0.06, 0.52, 0.76], 0.4, 0.12, 0.9, [0.04, 0.40, 0.58]);
      drawMesh(meshes.tower, rb.x, 0.58, rb.z, 0, 0, 0, innerDia * 0.54, 0.14, innerDia * 0.54, isSnow ? [0.80, 0.88, 0.94] : [0.14, 0.46, 0.26], 0.02, 0.85, 0.05);
      if (rb.name && (rb.name.includes("Hitit") || rb.name.includes("Sıhhiye"))) {
        // Sıhhiye Hitit Güneşi Anıtı: bronze-patina pedestal + Hittite ceremonial sun-disc & horned stag emblem
        const bronze = [0.68, 0.46, 0.20];
        const bronzeEm = [0.42 * dayDim + 0.05, 0.26 * dayDim + 0.03, 0.08 * dayDim];
        drawMesh(meshes.box, rb.x, 1.35, rb.z, 0, 0.3, 0, 3.2, 1.4, 3.2, [0.64, 0.62, 0.58], 0.15, 0.72, 0.1);
        drawMesh(meshes.tower, rb.x, 3.0, rb.z, 0, 0, 0, 1.9, 2.2, 1.9, [0.58, 0.56, 0.52], 0.2, 0.68, 0.15);
        // Large ceremonial sun ring (12 radial bronze rays forming the Anatolian Hitit Sun-Disc)
        const sunCenterY = 6.2;
        drawMesh(meshes.tower, rb.x, sunCenterY, rb.z, Math.PI * 0.5, 0, 0, 0.65, 0.48, 0.65, bronze, 0.88, 0.28, 0.65, bronzeEm);
        for (let rIdx = 0; rIdx < 12; rIdx++) {
          const ra = (rIdx / 12) * Math.PI * 2;
          const rxOff = Math.cos(ra) * 2.15;
          const ryOff = Math.sin(ra) * 2.15;
          drawMesh(meshes.box, rb.x + rxOff, sunCenterY + ryOff, rb.z, 0, 0, ra + Math.PI * 0.5, 0.22, 0.95, 0.22, bronze, 0.88, 0.26, 0.65, bronzeEm);
        }
        // Stylized twin ceremonial stag antlers & inner bronze stag silhouette
        [-1.35, 1.35].forEach(side => {
          drawMesh(meshes.box, rb.x + side, sunCenterY + 0.4, rb.z, 0, 0, side * -0.45, 0.22, 3.4, 0.22, bronze, 0.90, 0.24, 0.70, bronzeEm);
        });
        drawMesh(meshes.bevelBox, rb.x, sunCenterY - 0.1, rb.z, 0, 0, 0, 1.25, 1.35, 0.34, [0.78, 0.54, 0.22], 0.90, 0.24, 0.75, [0.56 * dayDim + 0.08, 0.36 * dayDim + 0.04, 0.10 * dayDim]);
      } else {
        drawMesh(meshes.tower, rb.x, 2.35, rb.z, 0, 0, 0, 2.4, 3.8, 2.4, [0.82, 0.84, 0.90], 0.45, 0.35, 0.45, [0.08, 0.14, 0.22]);
        drawMesh(meshes.cone, rb.x, 5.1, rb.z, 0, now * 0.8, 0, 1.65, 2.0, 1.65, [0.0, 0.88, 1.0], 0.2, 0.2, 0.9, [0.12, 0.82, 1.05]);
      }
      // 4 radial fountain spray plumes around monument pool
      const plumeH = 1.15 + 0.32 * Math.sin(now * 6.5 + i);
      [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach(fa => {
        const fx = rb.x + Math.cos(fa) * (innerDia * 0.36);
        const fz = rb.z + Math.sin(fa) * (innerDia * 0.36);
        drawMesh(meshes.cone, fx, 0.58 + plumeH * 0.5, fz, 0, 0, 0, 0.52, plumeH, 0.52, [0.76, 0.94, 1.0], 0.1, 0.15, 0.9, [0.18, 0.62, 0.85]);
      });
    }

    // Batched Urban Sidewalk Block Islands, Park Lawns, Stone Plazas, Shop Podiums & Vitrines, AC Units, Planters, Umbrellas & Seawall
    if (cb) {
      if (cb.padVao) drawMesh(cb.padVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.92, 0.93, 0.95], 0.05, 0.85, 0, [0, 0, 0], isSnow ? 3 : 0, swTex, [1, 1]);
      if (cb.stoneTrimVao) drawMesh(cb.stoneTrimVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.78, 0.74, 0.68], 0.10, 0.72, 0.08);
      if (cb.lawnVao) drawMesh(cb.lawnVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, isSnow ? [0.78, 0.86, 0.92] : [0.16, 0.44, 0.24], 0.02, 0.88, 0.05);
      if (cb.podiumVao) drawMesh(cb.podiumVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.24, 0.26, 0.32], 0.22, 0.48, 0.35, [0.04 * dayDim, 0.05 * dayDim, 0.07 * dayDim], 4);
      if (cb.shopVitrineVao) drawMesh(cb.shopVitrineVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.85, 0.92, 0.98], 0.45, 0.10, 0.95, [0.72 * dayDim + 0.12, 0.56 * dayDim + 0.10, 0.32 * dayDim + 0.06]);
      if (cb.awningVao) drawMesh(cb.awningVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.80, 0.30, 0.22], 0.08, 0.65, 0.15, [0.12 * dayDim, 0.04 * dayDim, 0.03 * dayDim]);
      if (cb.terracottaRoofVao) drawMesh(cb.terracottaRoofVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, isSnow ? [0.80, 0.84, 0.92] : [0.72, 0.30, 0.20], 0.05, 0.78, 0.05);
      if (cb.roofHardwareVao) drawMesh(cb.roofHardwareVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.42, 0.44, 0.50], 0.38, 0.52, 0.25);
      if (cb.acUnitVao) drawMesh(cb.acUnitVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.82, 0.84, 0.86], 0.25, 0.55, 0.20);
      if (cb.planterVao) drawMesh(cb.planterVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.72, 0.68, 0.62], 0.05, 0.84, 0.05);
      if (cb.shrubVao) drawMesh(cb.shrubVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, isSnow ? [0.70, 0.82, 0.88] : [0.16, 0.52, 0.26], 0.04, 0.76, 0.08);
      if (cb.cafeUmbrellaVao) drawMesh(cb.cafeUmbrellaVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.88, 0.24, 0.22], 0.08, 0.62, 0.12, [0.14 * dayDim, 0.04 * dayDim, 0.04 * dayDim]);
      if (cb.seawallVao) drawMesh(cb.seawallVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.28, 0.32, 0.40], 0.72, 0.34, 0.35);
      if (cb.crownNeonVao) {
        const cGlow = city === "istanbul" ? [0.06, 0.78, 0.98] : (city === "izmir" ? [0.10, 0.88, 0.82] : [0.98, 0.64, 0.14]);
        drawMesh(cb.crownNeonVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, cGlow, 0.1, 0.2, 0.8, [cGlow[0] * 0.95 * dayDim, cGlow[1] * 0.95 * dayDim, cGlow[2] * 0.95 * dayDim]);
      }
      if (cb.tramGantryVao) drawMesh(cb.tramGantryVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.34, 0.40, 0.48], 0.75, 0.35, 0.35);
      if (cb.tramWireVao) drawMesh(cb.tramWireVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.65, 0.78, 0.92], 0.9, 0.2, 0.8, [0.08 * dayDim, 0.16 * dayDim, 0.22 * dayDim]);
      if (cb.skylineVao) drawMesh(cb.skylineVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.40, 0.46, 0.58], 0.2, 0.65, 0.2, [0.02 * dayDim, 0.04 * dayDim, 0.08 * dayDim], 4, textures.facades[1], [3, 4]);
      if (cb.metalVao) drawMesh(cb.metalVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.28, 0.34, 0.38], 0.65, 0.42, 0.25);
      if (cb.boothVao) drawMesh(cb.boothVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.14, 0.44, 0.78], 0.35, 0.28, 0.65, [0.03 * dayDim, 0.08 * dayDim, 0.16 * dayDim]);
      if (cb.solarTankVao) drawMesh(cb.solarTankVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.78, 0.82, 0.88], 0.88, 0.24, 0.65);
      if (cb.solarPanelVao) drawMesh(cb.solarPanelVao, 0, 0, 0, 0, 0, 0, 1, 1, 1, [0.08, 0.18, 0.36], 0.55, 0.12, 0.90);
    }

    // Solid Concrete Bridge Under-Deck Viaduct Slabs, Support Piers & Illuminated Guardrails
    const bSlabs = worldRenderData.bridgeDeckSlabs || [];
    for (let i = 0; i < bSlabs.length; i++) {
      const sl = bSlabs[i];
      if (Math.abs(sl.x - px) > 420 * skyExpand || Math.abs(sl.z - pz) > 420 * skyExpand) continue;
      drawMesh(meshes.box, sl.x, sl.y, sl.z, sl.pitch, sl.rot, 0, sl.w, sl.h, sl.len, [0.46, 0.50, 0.58], 0.25, 0.65, 0.15, [0.02, 0.04, 0.07]);
      if (sl.pierH > 0) {
        drawMesh(meshes.box, sl.x - sl.pierRx * sl.pierOff, sl.pierH * 0.5, sl.z - sl.pierRz * sl.pierOff, 0, sl.rot, 0, 1.8, sl.pierH, 2.2, [0.54, 0.58, 0.65], 0.18, 0.72, 0.12);
        drawMesh(meshes.box, sl.x + sl.pierRx * sl.pierOff, sl.pierH * 0.5, sl.z + sl.pierRz * sl.pierOff, 0, sl.rot, 0, 1.8, sl.pierH, 2.2, [0.54, 0.58, 0.65], 0.18, 0.72, 0.12);
      }
    }
    const bRails = worldRenderData.bridgeGuardRails || [];
    for (let i = 0; i < bRails.length; i++) {
      const gr = bRails[i];
      if (Math.abs(gr.x - px) > 420 * skyExpand || Math.abs(gr.z - pz) > 420 * skyExpand) continue;
      drawMesh(meshes.box, gr.x, gr.y, gr.z, gr.pitch, gr.rot, 0, 0.65, 1.1, gr.len, [0.82, 0.88, 0.96], 0.5, 0.35, 0.4, [0.10, 0.34, 0.48]);
    }

    // Textured Multi-Story Turkish Buildings (Apartment, Plaza & Historic Facades with SpatialGrid culling + X-Ray occlusion safeguard)
    const occludingBuildings = [];
    const camToPlayerLen = Math.hypot(state.camPos[0] - px, state.camPos[2] - pz);
    const visBlds = (worldRenderData.spatial && worldRenderData.spatial.buildings)
      ? worldRenderData.spatial.buildings.queryRadius(px, pz, 360 * skyExpand, _qResB)
      : worldRenderData.buildings;
    for (let i = 0; i < visBlds.length; i++) {
      const b = visBlds[i];
      if (Math.abs(b.cx - px) > 360 * skyExpand || Math.abs(b.cz - pz) > 360 * skyExpand) continue;
      if ((state.mode === "playing" || state.mode === "menu") && state.cameraMode !== "cockpit" && state.cameraMode !== "hood" && state.camPos[1] < b.h + 4.0) {
        const occRad = Math.max(b.w, b.d) * 0.40 + 1.2;
        const d2 = M.distToSegSq(b.cx, b.cz, state.camPos[0], state.camPos[2], px, pz);
        if (d2 < occRad * occRad && Math.hypot(b.cx - px, b.cz - pz) < camToPlayerLen + 2.5) {
          occludingBuildings.push({ b, i });
          continue;
        }
      }
      const bCol = M.hexToRgb(b.color || "#6B7894");
      const uvW = Math.max(1, Math.round(b.w / 12));
      const uvH = Math.max(1, Math.round(b.h / 11));
      const isGlass = b.zoning === "plaza";
      drawMesh(meshes.box, b.cx, b.h * 0.5, b.cz, 0, 0, 0, b.w, b.h, b.d, bCol, isGlass ? 0.52 : 0.12, isGlass ? 0.24 : 0.70, isGlass ? 0.82 : 0.14, [0, 0, 0], 4, b.facadeTex, [uvW, uvH]);
      if (b.shopTex) {
        const flicker = (!photosensitiveSafe && Math.sin(now * 19 + i * 3.1) > 0.96) ? 0.35 : 1.0;
        gl.disable(gl.CULL_FACE);
        drawMesh(meshes.vplane, b.cx, 2.55, b.cz + b.d * 0.5 + 0.24, 0, 0, 0, Math.min(b.w * 0.72, 6.2), 1.65, 1, [1, 1, 1], 0, 0.2, 0, [0.9 * flicker, 0.9 * flicker, 0.9 * flicker], 0, b.shopTex);
        drawMesh(meshes.vplane, b.cx, 2.55, b.cz - b.d * 0.5 - 0.24, 0, Math.PI, 0, Math.min(b.w * 0.72, 6.2), 1.65, 1, [1, 1, 1], 0, 0.2, 0, [0.9 * flicker, 0.9 * flicker, 0.9 * flicker], 0, b.shopTex);
        gl.enable(gl.CULL_FACE);
      }
    }

    // Dynamic Interactive Urban Trees & Mediterranean Palms (bend & sway visibly on impact!)
    if (meshes.treeTrunkBase && meshes.treeFoliageBase) {
      const wTrees = (worldRenderData.spatial && worldRenderData.spatial.trees)
        ? worldRenderData.spatial.trees.queryRadius(px, pz, 190 * skyExpand, _qResT)
        : (worldRenderData.trees || []);
      const leafCol = isSnow ? [0.68, 0.80, 0.84] : [0.14, 0.44, 0.25];
      const palmCol = isSnow ? [0.64, 0.78, 0.82] : [0.18, 0.52, 0.24];
      for (let i = 0; i < wTrees.length; i++) {
        const tr = wTrees[i];
        if (Math.abs(tr.x - px) > 190 * skyExpand || Math.abs(tr.z - pz) > 190 * skyExpand) continue;
        const b = tr.bentAngle || 0;
        const ry = b > 0.002 ? Math.atan2(tr.bendDirX || 0, tr.bendDirZ || 1) : ((i * 1.17) % (Math.PI * 2));
        const s = tr.s || 1.0;
        if (tr.kind === "palm" && meshes.palmTrunkBase && meshes.palmFrondsBase) {
          drawMesh(meshes.palmTrunkBase, tr.x, 0, tr.z, b, ry, 0, s, s, s, [0.46, 0.34, 0.24], 0.05, 0.9, 0);
          drawMesh(meshes.palmFrondsBase, tr.x, 0, tr.z, b, ry, 0, s, s, s, palmCol, 0.05, 0.64, 0.14, [0.02, 0.07, 0.02]);
        } else {
          drawMesh(meshes.treeTrunkBase, tr.x, 0, tr.z, b, ry, 0, s, s, s, [0.38, 0.26, 0.18], 0.05, 0.9, 0);
          drawMesh(meshes.treeFoliageBase, tr.x, 0, tr.z, b, ry, 0, s, s, s, leafCol, 0.05, 0.72, 0.1, [0.02, 0.06, 0.02]);
        }
      }
    }

    // Dynamic Interactive Streetlamps (bend around base & lose glow when broken!)
    if (meshes.lampPoleBase && meshes.lampHeadBase) {
      const wLamps = (worldRenderData.spatial && worldRenderData.spatial.lamps)
        ? worldRenderData.spatial.lamps.queryRadius(px, pz, 190 * skyExpand, _qResL)
        : (worldRenderData.lamps || []);
      for (let i = 0; i < wLamps.length; i++) {
        const lp = wLamps[i];
        if (Math.abs(lp.x - px) > 190 * skyExpand || Math.abs(lp.z - pz) > 190 * skyExpand) continue;
        const ang = (lp.rot || 0) + ((lp.dir || 1) < 0 ? Math.PI : 0);
        const b = lp.bentAngle || 0;
        let rx = 0, rz = 0;
        if (b > 0.002) {
          const bx = lp.bendDirX || 0, bz = lp.bendDirZ || 1;
          rx = b * (bx * Math.sin(ang) + bz * Math.cos(ang));
          rz = b * (-bx * Math.cos(ang) + bz * Math.sin(ang));
        }
        drawMesh(meshes.lampPoleBase, lp.x, 0, lp.z, rx, ang, rz, 1, 1, 1, [0.44, 0.50, 0.58], 0.72, 0.3, 0.3);
        const bulbFlicker = lp.broken ? ((lp.flicker > 0 && Math.sin(now * 38 + i) > 0.2) ? 0.55 : 0.04) : 1.0;
        drawMesh(
          meshes.lampHeadBase, lp.x, 0, lp.z, rx, ang, rz, 1, 1, 1,
          lp.broken ? [0.30, 0.28, 0.24] : [1.0, 0.82, 0.42], 0, 0.1, 0,
          [1.8 * bulbFlicker, 1.25 * bulbFlicker, 0.45 * bulbFlicker]
        );
      }
    }

    // Dynamic Interactive City Traffic Signals at Intersections (tilt & kill lights when struck!)
    const tLights = (worldRenderData.spatial && worldRenderData.spatial.trafficLights)
      ? worldRenderData.spatial.trafficLights.queryRadius(px, pz, 190 * skyExpand, _qResTL)
      : (worldRenderData.trafficLights || []);
    for (let i = 0; i < tLights.length; i++) {
      const tl = tLights[i];
      if (Math.abs(tl.x - px) > 190 * skyExpand || Math.abs(tl.z - pz) > 190 * skyExpand) continue;
      const ry = tl.rot || 0;
      const b = tl.bentAngle || 0;
      let rx = 0, rz = 0;
      if (b > 0.002) {
        const bx = tl.bendDirX || 0, bz = tl.bendDirZ || 1;
        rx = b * (bx * Math.sin(ry) + bz * Math.cos(ry));
        rz = b * (-bx * Math.cos(ry) + bz * Math.sin(ry));
      }
      const ux = -Math.cos(ry) * Math.sin(rz) + Math.sin(ry) * Math.sin(rx) * Math.cos(rz);
      const uy = Math.cos(rx) * Math.cos(rz);
      const uz = Math.sin(ry) * Math.sin(rz) + Math.cos(ry) * Math.sin(rx) * Math.cos(rz);
      drawMesh(meshes.tower, tl.x + ux * 2.5, uy * 2.5, tl.z + uz * 2.5, rx, ry, rz, 0.22, 5.0, 0.22, [0.34, 0.38, 0.46], 0.7, 0.35, 0.3);
      drawMesh(meshes.box, tl.x + ux * 4.9, uy * 4.9, tl.z + uz * 4.9, rx, ry, rz, 0.42, 1.05, 0.42, [0.10, 0.12, 0.16], 0.4, 0.4, 0.3);
      const alive = tl.broken ? ((tl.flicker > 0 && Math.sin(now * 34 + i) > 0.3) ? 0.5 : 0.05) : 1.0;
      const sigCycle = Math.floor(now * 0.35 + (tl.phaseOffset || 0)) % 3;
      const rOn = sigCycle === 0, yOn = sigCycle === 1, gOn = sigCycle === 2;
      drawMesh(meshes.box, tl.x + ux * 5.22, uy * 5.22, tl.z + uz * 5.22, rx, ry, rz, 0.46, 0.22, 0.46, [0.95, 0.16, 0.22], 0, 0.2, 0, rOn ? [2.2 * alive, 0.22 * alive, 0.28 * alive] : [0.08 * alive, 0.01, 0.02]);
      drawMesh(meshes.box, tl.x + ux * 4.90, uy * 4.90, tl.z + uz * 4.90, rx, ry, rz, 0.46, 0.22, 0.46, [1.0, 0.72, 0.12], 0, 0.2, 0, yOn ? [2.1 * alive, 1.35 * alive, 0.12 * alive] : [0.08 * alive, 0.04 * alive, 0.01]);
      drawMesh(meshes.box, tl.x + ux * 4.58, uy * 4.58, tl.z + uz * 4.58, rx, ry, rz, 0.46, 0.22, 0.46, [0.10, 0.92, 0.48], 0, 0.2, 0, gOn ? [0.18 * alive, 2.0 * alive, 0.88 * alive] : [0.01, 0.08 * alive, 0.03 * alive]);
    }

    // Lit Turkish Bus & Dolmuş Shelters (DURAK), Taksi Durağı, Büfe, Medians & Highway Gantries
    const sProps = (worldRenderData.spatial && worldRenderData.spatial.streetProps)
      ? worldRenderData.spatial.streetProps.queryRadius(px, pz, 210 * skyExpand, _qResSP)
      : (worldRenderData.streetProps || []);
    const cityGantryArr = (textures.cityGantries && textures.cityGantries[city]) || textures.gantries;
    for (let i = 0; i < sProps.length; i++) {
      const sp = sProps[i];
      if (Math.abs(sp.x - px) > 210 * skyExpand || Math.abs(sp.z - pz) > 210 * skyExpand) continue;
      if (sp.kind === "stop") {
        drawMesh(meshes.box, sp.x, 1.35, sp.z, 0, sp.rot || 0, 0, 1.4, 2.4, 4.2, [0.16, 0.22, 0.34], 0.4, 0.3, 0.5);
        drawMesh(meshes.box, sp.x, 2.60, sp.z, 0, sp.rot || 0, 0, 1.7, 0.22, 4.5, [0.0, 0.76, 0.98], 0.2, 0.2, 0.7, [0.04, 0.58, 0.85]);
        drawMesh(meshes.box, sp.x, 0.55, sp.z, 0, sp.rot || 0, 0, 0.6, 0.18, 3.0, [0.85, 0.58, 0.14], 0.2, 0.6, 0.2);
      } else if (sp.kind === "taxi_stand") {
        drawMesh(meshes.bevelBox, sp.x, 1.20, sp.z, 0, sp.rot || 0, 0, 2.0, 2.3, 2.6, [0.96, 0.76, 0.14], 0.25, 0.40, 0.5);
        drawMesh(meshes.box, sp.x, 2.52, sp.z, 0, sp.rot || 0, 0, 1.3, 0.34, 1.6, [1.0, 0.84, 0.16], 0.1, 0.2, 0.8, [0.92, 0.68, 0.08]);
        drawMesh(meshes.box, sp.x, 1.35, sp.z, 0, sp.rot || 0, 0, 2.08, 0.95, 1.9, [0.16, 0.28, 0.42], 0.5, 0.15, 0.9, [0.22 * dayDim, 0.38 * dayDim, 0.52 * dayDim]);
      } else if (sp.kind === "kiosk") {
        drawMesh(meshes.bevelBox, sp.x, 1.25, sp.z, 0, sp.rot || 0, 0, 2.2, 2.4, 2.6, [0.86, 0.22, 0.20], 0.2, 0.5, 0.3);
        drawMesh(meshes.box, sp.x, 2.52, sp.z, 0, sp.rot || 0, 0, 2.5, 0.24, 2.9, [0.96, 0.96, 0.98], 0.1, 0.4, 0.4);
        drawMesh(meshes.box, sp.x, 1.45, sp.z, 0, sp.rot || 0, 0, 2.28, 0.92, 1.95, [0.98, 0.88, 0.66], 0.1, 0.2, 0.7, [0.88 * dayDim + 0.15, 0.68 * dayDim + 0.10, 0.34 * dayDim]);
      } else if (sp.kind === "median") {
        const ang = sp.rot || 0;
        const mLen = sp.len || 18;
        drawMesh(meshes.box, sp.x, 0.14, sp.z, 0, ang, 0, 0.48, 0.22, mLen, [0.64, 0.68, 0.74], 0.15, 0.72, 0.1);
        const fx = Math.sin(ang), fz = Math.cos(ang);
        for (let d = -mLen * 0.42; d <= mLen * 0.42; d += 4.2) {
          drawMesh(meshes.box, sp.x + fx * d, 0.44, sp.z + fz * d, 0, ang, 0, 0.14, 0.48, 0.14, [1.0, 0.66, 0.08], 0.15, 0.3, 0.5, [0.75 * dayDim, 0.42 * dayDim, 0.04]);
        }
      } else if (sp.kind === "gantry") {
        const ang = sp.rot || 0;
        const rx = Math.cos(ang), rz = -Math.sin(ang);
        const span = (sp.width || 16) * 0.5 + 0.95;
        drawMesh(meshes.tower, sp.x - rx * span, 2.9, sp.z - rz * span, 0, 0, 0, 0.34, 5.8, 0.34, [0.56, 0.62, 0.70], 0.75, 0.35, 0.2);
        drawMesh(meshes.tower, sp.x + rx * span, 2.9, sp.z + rz * span, 0, 0, 0, 0.34, 5.8, 0.34, [0.56, 0.62, 0.70], 0.75, 0.35, 0.2);
        drawMesh(meshes.box, sp.x, 5.7, sp.z, 0, ang, 0, span * 2.04, 0.32, 0.36, [0.52, 0.58, 0.66], 0.75, 0.35, 0.2);
        const gTex = cityGantryArr[(sp.gantryIdx || 0) % cityGantryArr.length];
        drawMesh(meshes.box, sp.x, 5.45, sp.z, 0, ang, 0, 7.6, 1.9, 0.22, [1, 1, 1], 0.15, 0.35, 0.4, [0.16 * dayDim, 0.42 * dayDim, 0.24 * dayDim], 0, gTex);
      }
    }

    // Blue-White Ankara & Red-White Istanbul 3D Street Signs
    gl.disable(gl.CULL_FACE);
    for (let i = 0; i < worldRenderData.signs.length; i++) {
      const s = worldRenderData.signs[i];
      if (Math.abs(s.x - px) > 190 * skyExpand || Math.abs(s.z - pz) > 190 * skyExpand) continue;
      drawMesh(meshes.tower, s.x, 2.0, s.z, 0, 0, 0, 0.20, 4.0, 0.20, [0.58, 0.64, 0.72], 0.7, 0.3, 0.2);
      drawMesh(meshes.vplane, s.x, 3.9, s.z, 0, s.rot + Math.PI * 0.5, 0, 2.8, 1.05, 1, [1, 1, 1], 0, 0.2, 0, [0.55, 0.55, 0.55], 0, s.tex);
    }
    gl.enable(gl.CULL_FACE);

    // Iconic Landmarks (Galata Kulesi, Atakule, Ankara Kalesi, Bosphorus Suspension Bridge, Kız Kulesi, Kocatepe Camii)
    for (let i = 0; i < worldRenderData.landmarks.length; i++) {
      const lm = worldRenderData.landmarks[i];
      if (Math.abs(lm.x - px) > 520 * skyExpand || Math.abs(lm.z - pz) > 520 * skyExpand) continue;
      if (lm.type === "galata") {
        drawMesh(meshes.tower, lm.x, 15, lm.z, 0, 0, 0, 6.8, 30, 6.8, [0.58, 0.52, 0.45], 0.1, 0.65, 0.2, [0.24, 0.16, 0.08]);
        drawMesh(meshes.tower, lm.x, 30.8, lm.z, 0, 0, 0, 8.2, 2.4, 8.2, [0.76, 0.72, 0.64], 0.2, 0.5, 0.3, [0.55, 0.38, 0.16]);
        drawMesh(meshes.cone, lm.x, 36.2, lm.z, 0, 0, 0, 7.6, 8.6, 7.6, [0.22, 0.32, 0.44], 0.3, 0.4, 0.5, [0.25, 0.18, 0.08]);
        drawMesh(meshes.tower, lm.x, 42.5, lm.z, 0, 0, 0, 0.35, 4.5, 0.35, [0.95, 0.78, 0.28], 0.9, 0.2, 0.8, [0.8, 0.58, 0.12]);
      } else if (lm.type === "tower") {
        // Atakule (Ankara Çankaya): tiered limestone podium + ribbed concrete tower shaft + cantilevered observation deck + rotating glazed restaurant disc + ribbed dome & aviation mast!
        const ataSpin = now * 0.22;
        drawMesh(meshes.bevelBox, lm.x, 2.1, lm.z, 0, 0, 0, 16.5, 4.2, 16.5, [0.78, 0.76, 0.74], 0.15, 0.62, 0.22, [0.06 * dayDim, 0.08 * dayDim, 0.12 * dayDim]);
        drawMesh(meshes.bevelBox, lm.x, 4.6, lm.z, 0, 0, 0, 12.2, 1.2, 12.2, [0.18, 0.32, 0.46], 0.55, 0.20, 0.85, [0.22 * dayDim + 0.04, 0.48 * dayDim + 0.06, 0.68 * dayDim + 0.08]);
        // Sculptural concrete tower shaft + 4 fluted buttress ribs
        drawMesh(meshes.tower, lm.x, 19.5, lm.z, 0, 0, 0, 3.9, 32.0, 3.9, [0.80, 0.82, 0.86], 0.20, 0.56, 0.24, [0.10 * dayDim, 0.12 * dayDim, 0.18 * dayDim]);
        [0, Math.PI * 0.5].forEach(ra => {
          drawMesh(meshes.box, lm.x, 19.2, lm.z, 0, ra, 0, 4.5, 31.0, 0.58, [0.72, 0.75, 0.80], 0.24, 0.54, 0.25);
        });
        // Cantilevered lower observation ring + glowing golden perimeter lights
        drawMesh(meshes.cone, lm.x, 33.4, lm.z, Math.PI, 0, 0, 12.0, 2.2, 12.0, [0.72, 0.76, 0.82], 0.35, 0.42, 0.45);
        drawMesh(meshes.tower, lm.x, 34.8, lm.z, 0, 0, 0, 12.6, 0.55, 12.6, [1.0, 0.72, 0.22], 0.2, 0.2, 0.9, [1.15 * dayDim + 0.15, 0.74 * dayDim + 0.10, 0.22 * dayDim]);
        // Revolving panoramic glass restaurant deck with dark structural steel mullions
        drawMesh(meshes.tower, lm.x, 36.8, lm.z, 0, ataSpin, 0, 11.4, 3.2, 11.4, [0.18, 0.34, 0.48], 0.65, 0.12, 0.94, [0.72 * dayDim + 0.12, 0.54 * dayDim + 0.10, 0.24 * dayDim + 0.05]);
        for (let m = 0; m < 8; m++) {
          const ma = ataSpin + (m / 8) * Math.PI * 2;
          drawMesh(meshes.box, lm.x + Math.sin(ma) * 5.75, 36.8, lm.z + Math.cos(ma) * 5.75, 0, ma, 0, 0.22, 3.3, 0.28, [0.16, 0.19, 0.24], 0.75, 0.3, 0.5);
        }
        // Upper crown + ribbed dome + spire mast + pulsing red aviation beacon
        drawMesh(meshes.tower, lm.x, 38.8, lm.z, 0, 0, 0, 10.6, 0.85, 10.6, [0.84, 0.86, 0.90], 0.45, 0.32, 0.5, [0.12, 0.56, 0.82]);
        drawMesh(meshes.cone, lm.x, 41.2, lm.z, 0, ataSpin * 0.5, 0, 7.6, 3.8, 7.6, [0.22, 0.38, 0.56], 0.55, 0.25, 0.8, [0.14 * dayDim, 0.42 * dayDim, 0.68 * dayDim]);
        drawMesh(meshes.cone, lm.x, 48.0, lm.z, 0, 0, 0, 1.35, 11.5, 1.35, [0.86, 0.90, 0.96], 0.88, 0.2, 0.85, [0.18, 0.42, 0.75]);
        const beaconOn = Math.sin(now * 4.5) > 0.15;
        drawMesh(meshes.bevelBox, lm.x, 54.0, lm.z, 0, 0, 0, 0.65, 0.65, 0.65, [1.0, 0.18, 0.18], 0.2, 0.2, 0.8, beaconOn ? [2.6, 0.25, 0.25] : [0.25, 0.04, 0.04]);
      } else if (lm.type === "castle") {
        // Ankara Kalesi: hilltop stone keep + outer curtain wall + 4 corner bastion towers + Turkish red flag
        drawMesh(meshes.box, lm.x, 2.8, lm.z, 0, 0, 0, 30, 5.6, 28, [0.48, 0.42, 0.36], 0.06, 0.84, 0.06, [0.14 * dayDim, 0.09 * dayDim, 0.05 * dayDim]);
        drawMesh(meshes.box, lm.x, 7.2, lm.z, 0, 0, 0, 23, 13.5, 21, [0.58, 0.50, 0.42], 0.08, 0.78, 0.08, [0.26 * dayDim, 0.16 * dayDim, 0.07 * dayDim]);
        [[-11, -10], [11, -10], [-11, 10], [11, 10]].forEach(([cx, cz]) => {
          drawMesh(meshes.tower, lm.x + cx, 10.0, lm.z + cz, 0, 0, 0, 4.4, 20, 4.4, [0.64, 0.56, 0.47], 0.08, 0.75, 0.08, [0.32 * dayDim, 0.18 * dayDim, 0.08 * dayDim]);
        });
        drawMesh(meshes.tower, lm.x, 17.5, lm.z, 0, 0, 0, 0.3, 8, 0.3, [0.85, 0.88, 0.92], 0.8, 0.2, 0.5);
        drawMesh(meshes.box, lm.x + 1.9, 20.2, lm.z, 0, Math.sin(now * 2.4) * 0.06, 0, 3.8, 2.3, 0.16, [0.92, 0.12, 0.18], 0.1, 0.5, 0.2, [0.82, 0.08, 0.12]);
      } else if (lm.type === "bridge") {
        const r = 0.55 + 0.45 * Math.sin(now * 0.9);
        const g = 0.45 + 0.45 * Math.sin(now * 0.9 + 2.1);
        const b = 0.65 + 0.35 * Math.cos(now * 0.9);
        [-68, 68].forEach(pxOff => {
          [-12.6, 12.6].forEach(pzOff => {
            drawMesh(meshes.box, lm.x + pxOff, 22, lm.z + pzOff, 0, 0, 0, 3.2, 44, 3.2, [0.80, 0.85, 0.94], 0.6, 0.3, 0.5, [r * 0.85, g * 0.85, b * 0.85]);
          });
          // Underwater concrete pier caisson base
          drawMesh(meshes.box, lm.x + pxOff, 1.2, lm.z, 0, 0, 0, 7.6, 2.6, 27, [0.52, 0.56, 0.64], 0.15, 0.72, 0.1);
          drawMesh(meshes.box, lm.x + pxOff, 39, lm.z, 0, 0, 0, 2.8, 2.4, 25.5, [0.82, 0.88, 0.96], 0.6, 0.3, 0.5, [r, g, b]);
          drawMesh(meshes.box, lm.x + pxOff, 21, lm.z, 0, 0, 0, 2.6, 2.2, 25.5, [0.82, 0.88, 0.96], 0.6, 0.3, 0.5, [r * 0.7, g * 0.7, b * 0.7]);
        });
        [-12.6, 12.6].forEach(pzOff => {
          drawMesh(meshes.box, lm.x, 26, lm.z + pzOff, 0, 0, 0, 140, 0.65, 0.65, [0.9, 0.95, 1.0], 0.8, 0.2, 0.8, [r * 1.1, g * 1.1, b * 1.1]);
          drawMesh(meshes.box, lm.x, 4.75, lm.z + pzOff, 0, 0, 0, 154, 0.24, 0.32, [0.92, 0.96, 1.0], 0.5, 0.2, 0.8, [r * 0.75, g * 0.75, b * 0.75]);
          for (let hx = -56; hx <= 56; hx += 16) {
            drawMesh(meshes.box, lm.x + hx, 15, lm.z + pzOff, 0, 0, 0, 0.25, 22, 0.25, [0.85, 0.90, 0.98], 0.8, 0.2, 0.6, [r * 0.4, g * 0.4, b * 0.4]);
          }
        });
      } else if (lm.type === "maiden") {
        drawMesh(meshes.box, lm.x, 0.5, lm.z, 0, 0, 0, 16, 1.2, 16, [0.64, 0.60, 0.54], 0.1, 0.7, 0.1, [0.15, 0.12, 0.08]);
        drawMesh(meshes.tower, lm.x, 9, lm.z, 0, 0, 0, 4.6, 17, 4.6, [0.86, 0.82, 0.76], 0.1, 0.5, 0.2, [0.42, 0.30, 0.14]);
        drawMesh(meshes.cone, lm.x, 20, lm.z, 0, 0, 0, 5.2, 5.5, 5.2, [0.22, 0.30, 0.42], 0.2, 0.4, 0.4, [0.35, 0.25, 0.10]);
      } else if (lm.type === "mosque") {
        drawMesh(meshes.box, lm.x, 1.0, lm.z, 0, 0, 0, 26, 2.0, 26, [0.78, 0.74, 0.68], 0.08, 0.72, 0.12);
        drawMesh(meshes.box, lm.x, 8.2, lm.z, 0, 0, 0, 18, 13.5, 18, [0.86, 0.82, 0.76], 0.1, 0.62, 0.2, [0.24 * dayDim, 0.18 * dayDim, 0.10 * dayDim]);
        drawMesh(meshes.cone, lm.x, 18.8, lm.z, 0, 0, 0, 13.5, 8.6, 13.5, [0.55, 0.60, 0.68], 0.35, 0.38, 0.45, [0.26 * dayDim, 0.20 * dayDim, 0.12 * dayDim]);
        drawMesh(meshes.tower, lm.x, 24.0, lm.z, 0, 0, 0, 0.35, 2.6, 0.35, [0.95, 0.78, 0.28], 0.92, 0.18, 0.85, [0.65 * dayDim, 0.45 * dayDim, 0.12 * dayDim]);
        [[-10.5, -10.5], [10.5, -10.5], [-10.5, 10.5], [10.5, 10.5]].forEach(([mx, mz]) => {
          drawMesh(meshes.tower, lm.x + mx, 19.5, lm.z + mz, 0, 0, 0, 1.35, 38, 1.35, [0.88, 0.86, 0.82], 0.12, 0.5, 0.2, [0.22 * dayDim, 0.18 * dayDim, 0.10 * dayDim]);
          drawMesh(meshes.tower, lm.x + mx, 26.5, lm.z + mz, 0, 0, 0, 2.05, 0.55, 2.05, [0.98, 0.80, 0.32], 0.3, 0.3, 0.7, [0.88 * dayDim, 0.56 * dayDim, 0.14 * dayDim]);
          drawMesh(meshes.tower, lm.x + mx, 33.0, lm.z + mz, 0, 0, 0, 1.85, 0.55, 1.85, [0.98, 0.80, 0.32], 0.3, 0.3, 0.7, [0.88 * dayDim, 0.56 * dayDim, 0.14 * dayDim]);
          drawMesh(meshes.cone, lm.x + mx, 40.5, lm.z + mz, 0, 0, 0, 1.5, 5.2, 1.5, [0.44, 0.50, 0.58], 0.55, 0.28, 0.6);
        });
      } else if (lm.type === "clocktower") {
        // Konak Saat Kulesi (İzmir): stepped octagonal sandstone plinth, ornate stone shaft, glowing 4-way clock faces, and copper dome
        drawMesh(meshes.tower, lm.x, 1.2, lm.z, 0, 0, 0, 7.6, 2.4, 7.6, [0.84, 0.78, 0.68], 0.1, 0.72, 0.1);
        drawMesh(meshes.tower, lm.x, 8.8, lm.z, 0, 0, 0, 4.4, 13.0, 4.4, [0.88, 0.82, 0.72], 0.12, 0.66, 0.15, [0.22 * dayDim, 0.16 * dayDim, 0.08 * dayDim]);
        drawMesh(meshes.tower, lm.x, 17.5, lm.z, 0, 0, 0, 3.6, 4.8, 3.6, [0.92, 0.88, 0.80], 0.15, 0.55, 0.2, [0.35 * dayDim, 0.28 * dayDim, 0.16 * dayDim]);
        [[0, 1.85], [0, -1.85], [1.85, 0], [-1.85, 0]].forEach(([cx, cz]) => {
          drawMesh(meshes.box, lm.x + cx, 17.6, lm.z + cz, 0, cx !== 0 ? Math.PI * 0.5 : 0, 0, 1.5, 1.5, 0.25, [0.98, 0.96, 0.88], 0.1, 0.2, 0.6, [0.95, 0.88, 0.65]);
        });
        drawMesh(meshes.cone, lm.x, 22.0, lm.z, 0, 0, 0, 4.1, 4.2, 4.1, [0.22, 0.44, 0.48], 0.45, 0.35, 0.5);
        drawMesh(meshes.tower, lm.x, 25.0, lm.z, 0, 0, 0, 0.24, 2.6, 0.24, [0.94, 0.78, 0.28], 0.9, 0.2, 0.8);
      } else if (lm.type === "asansor") {
        // Tarihi Asansör (İzmir Karataş): brick elevator shaft, stone entry base, upper panoramic skybridge & terrace
        drawMesh(meshes.box, lm.x, 2.4, lm.z, 0, 0, 0, 8.6, 4.8, 8.6, [0.76, 0.70, 0.60], 0.08, 0.78, 0.1);
        drawMesh(meshes.box, lm.x, 15.0, lm.z, 0, 0, 0, 6.2, 24.0, 6.2, [0.74, 0.34, 0.22], 0.12, 0.72, 0.12, [0.16 * dayDim, 0.08 * dayDim, 0.04 * dayDim]);
        drawMesh(meshes.box, lm.x + 4.8, 25.6, lm.z, 0, 0, 0, 12.5, 2.4, 5.2, [0.22, 0.28, 0.36], 0.55, 0.26, 0.65, [0.35 * dayDim, 0.24 * dayDim, 0.10 * dayDim]);
        drawMesh(meshes.box, lm.x + 11.0, 14.0, lm.z, 0, 0, 0, 6.0, 28.0, 11.0, [0.58, 0.54, 0.48], 0.08, 0.82, 0.08);
        drawMesh(meshes.box, lm.x + 4.8, 27.1, lm.z, 0, 0, 0, 12.8, 0.35, 5.6, [1.0, 0.76, 0.30], 0.2, 0.2, 0.8, [0.85 * dayDim, 0.58 * dayDim, 0.16 * dayDim]);
      } else if (lm.type === "mausoleum") {
        // Anıtkabir (Ankara Anıttepe): travertine ceremonial plaza, broad steps, colonnaded Hall of Honor & Aslanlı Yol torches
        drawMesh(meshes.box, lm.x, 0.8, lm.z, 0, 0, 0, 34, 1.6, 28, [0.84, 0.78, 0.66], 0.08, 0.75, 0.08);
        drawMesh(meshes.box, lm.x, 2.2, lm.z, 0, 0, 0, 26, 1.6, 20, [0.88, 0.82, 0.69], 0.08, 0.72, 0.1);
        drawMesh(meshes.box, lm.x, 7.6, lm.z, 0, 0, 0, 20, 9.6, 14, [0.90, 0.84, 0.70], 0.10, 0.68, 0.12, [0.38 * dayDim, 0.28 * dayDim, 0.12 * dayDim]);
        for (let cx = -8.4; cx <= 8.4; cx += 2.8) {
          drawMesh(meshes.box, lm.x + cx, 7.6, lm.z + 7.5, 0, 0, 0, 0.95, 9.8, 0.95, [0.94, 0.88, 0.76], 0.1, 0.62, 0.12, [0.46 * dayDim, 0.34 * dayDim, 0.15 * dayDim]);
          drawMesh(meshes.box, lm.x + cx, 7.6, lm.z - 7.5, 0, 0, 0, 0.95, 9.8, 0.95, [0.94, 0.88, 0.76], 0.1, 0.62, 0.12, [0.46 * dayDim, 0.34 * dayDim, 0.15 * dayDim]);
        }
        [-13.5, 13.5].forEach(lx => {
          drawMesh(meshes.box, lm.x + lx, 3.2, lm.z + 11.2, 0, 0, 0, 1.6, 3.2, 1.6, [0.86, 0.80, 0.68], 0.12, 0.70, 0.1);
          drawMesh(meshes.cone, lm.x + lx, 5.2, lm.z + 11.2, 0, 0, 0, 0.7, 1.1, 0.7, [1.0, 0.68, 0.18], 0.1, 0.2, 0.7, [1.1 * dayDim + 0.1, 0.56 * dayDim + 0.05, 0.10]);
        });
        drawMesh(meshes.box, lm.x, 12.8, lm.z, 0, 0, 0, 22, 1.2, 16.5, [0.86, 0.80, 0.66], 0.1, 0.68, 0.12);
      } else if (lm.type === "pier") {
        // Vapur İskelesi (Karaköy, Kadıköy, Pasaport, Konak): timber dock + Ottoman ferry terminal + glowing roof
        drawMesh(meshes.box, lm.x, 0.55, lm.z, 0, 0, 0, 14.0, 1.1, 9.5, [0.52, 0.42, 0.32], 0.08, 0.82, 0.08);
        drawMesh(meshes.bevelBox, lm.x, 2.5, lm.z, 0, 0, 0, 7.8, 3.0, 5.8, [0.92, 0.88, 0.80], 0.12, 0.62, 0.18, [0.22 * dayDim, 0.16 * dayDim, 0.08 * dayDim]);
        drawMesh(meshes.box, lm.x, 4.15, lm.z, 0, 0, 0, 9.4, 0.38, 6.8, city === "izmir" ? [0.06, 0.64, 0.72] : [0.84, 0.18, 0.24], 0.2, 0.35, 0.6, city === "izmir" ? [0.06, 0.52, 0.62] : [0.55, 0.12, 0.16]);
      }
    }

    // Street Surprises & Barricades
    for (let i = 0; i < state.surprises.length; i++) {
      const s = state.surprises[i];
      if (!s.active) continue;
      if (Math.abs(s.x - px) > 160 * skyExpand || Math.abs(s.z - pz) > 160 * skyExpand) continue;
      if (s.kind === "ramp") {
        drawMesh(meshes.box, s.x, 0.45, s.z, -0.22, s.angle || 0, 0, 4.8, 0.7, 5.6, [0.92, 0.72, 0.38], 0.05, 0.85, 0, [0.35, 0.22, 0.04]);
      } else if (s.kind === "puddle") {
        drawMesh(meshes.quad, s.x, 0.045, s.z, 0, 0, 0, 6.2, 1, 6.2, [0.16, 0.58, 0.82], 0.9, 0.06, 1.0, [0.06, 0.22, 0.36]);
      } else if (s.kind === "bass") {
        drawMesh(meshes.box, s.x, 0.95 + Math.sin(now * 5) * 0.25, s.z, 0, now * 2.5, 0, 1.6, 1.6, 1.6, [0.0, 0.95, 1.0], 0.4, 0.2, 0.9, [0.0, 0.9, 1.3]);
      } else if (s.kind === "cones") {
        drawMesh(meshes.cone, s.x - 1.2, 0.65, s.z, 0, 0, 0, 0.85, 1.3, 0.85, [1.0, 0.45, 0.08], 0.1, 0.4, 0.3, [0.4, 0.14, 0]);
        drawMesh(meshes.cone, s.x + 1.2, 0.65, s.z, 0, 0, 0, 0.85, 1.3, 0.85, [1.0, 0.45, 0.08], 0.1, 0.4, 0.3, [0.4, 0.14, 0]);
      } else if (s.kind === "roadwork") {
        drawMesh(meshes.box, s.x, 0.55, s.z, 0, s.angle || 0, 0, 5.4, 1.1, 1.5, [1.0, 0.52, 0.06], 0.1, 0.5, 0.2, [0.5, 0.18, 0]);
      } else if (s.kind === "spikes") {
        drawMesh(meshes.box, s.x, 0.14, s.z, 0, s.angle || 0, 0, 6.4, 0.26, 0.72, [0.95, 0.16, 0.22], 0.8, 0.2, 0.5, [0.65, 0.08, 0.08]);
      } else if (s.kind === "simit") {
        drawMesh(meshes.box, s.x, 0.85, s.z, 0, 0, 0, 1.9, 1.5, 1.2, [0.92, 0.24, 0.20], 0.2, 0.4, 0.4, [0.35, 0.12, 0.05]);
      } else if (s.kind === "repair") {
        drawMesh(meshes.box, s.x, 0.9 + Math.sin(now * 5) * 0.2, s.z, 0, now * 2, 0, 1.4, 1.4, 1.4, [0.1, 0.92, 0.48], 0.3, 0.3, 0.8, [0.08, 0.9, 0.42]);
      } else if (s.kind === "carwash") {
        const ang = s.angle || 0;
        const rx = Math.cos(ang), rz = -Math.sin(ang);
        const pulse = 0.65 + 0.35 * Math.sin(now * 5.0);
        // Oto Yıkama & Tamirhane Arch Portal
        drawMesh(meshes.box, s.x - rx * 3.6, 1.9, s.z - rz * 3.6, 0, ang, 0, 0.48, 3.8, 0.48, [0.16, 0.24, 0.36], 0.6, 0.3, 0.4);
        drawMesh(meshes.box, s.x + rx * 3.6, 1.9, s.z + rz * 3.6, 0, ang, 0, 0.48, 3.8, 0.48, [0.16, 0.24, 0.36], 0.6, 0.3, 0.4);
        drawMesh(meshes.bevelBox, s.x, 3.7, s.z, 0, ang, 0, 7.8, 0.72, 1.15, [0.0, 0.88, 1.0], 0.3, 0.2, 0.8, [0.05 * pulse, 0.88 * pulse, 1.15 * pulse]);
        drawMesh(meshes.quad, s.x, 0.055, s.z, 0, ang, 0, 6.4, 1, 6.4, [0.06, 0.88, 0.72], 0.4, 0.15, 0.6, [0.04, 0.55 * pulse, 0.48 * pulse]);
      } else if (s.kind === "oil") {
        drawMesh(meshes.quad, s.x, 0.046, s.z, 0, 0, 0, 6.8, 1, 6.8, [0.04, 0.05, 0.08], 0.95, 0.04, 1.0, [0.02, 0.03, 0.06]);
      } else if (s.kind === "speedtrap") {
        const ang = s.angle || 0;
        const rx = Math.cos(ang), rz = -Math.sin(ang);
        const pulse = 0.6 + 0.4 * Math.sin(now * 6.5);
        // EDS Radar Gantry Pillars & Crossbar
        drawMesh(meshes.box, s.x - rx * 4.4, 2.3, s.z - rz * 4.4, 0, ang, 0, 0.32, 4.6, 0.32, [0.22, 0.25, 0.30], 0.7, 0.35, 0.2);
        drawMesh(meshes.box, s.x + rx * 4.4, 2.3, s.z + rz * 4.4, 0, ang, 0, 0.32, 4.6, 0.32, [0.22, 0.25, 0.30], 0.7, 0.35, 0.2);
        drawMesh(meshes.box, s.x, 4.45, s.z, 0, ang, 0, 9.2, 0.28, 0.34, [0.26, 0.29, 0.35], 0.7, 0.3, 0.25);
        // Overhead EDS Camera & Cyan Laser Sensor
        drawMesh(meshes.box, s.x, 4.18, s.z, 0, ang, 0, 1.35, 0.42, 0.52, [0.08, 0.14, 0.22], 0.5, 0.25, 0.8, [0.0, 0.75 * pulse, 1.15 * pulse]);
        drawMesh(meshes.quad, s.x, 0.055, s.z, 0, ang, 0, 7.2, 1, 1.1, [0.0, 0.85, 1.0], 0.2, 0.2, 0.4, [0.0, 0.42 * pulse, 0.65 * pulse]);
      } else if (s.kind === "driftzone") {
        const ang = s.angle || 0;
        const rx = Math.cos(ang), rz = -Math.sin(ang);
        const pulse = 0.7 + 0.3 * Math.sin(now * 6.0);
        // Sokak Drift Kapısı: glowing twin slanted pylons + overhead drift crown + floor chevrons
        drawMesh(meshes.bevelBox, s.x - rx * 4.8, 2.2, s.z - rz * 4.8, 0, ang, -0.14, 0.46, 4.5, 0.62, [0.0, 0.90, 1.0], 0.35, 0.22, 0.8, [0.05 * pulse, 0.95 * pulse, 1.25 * pulse]);
        drawMesh(meshes.bevelBox, s.x + rx * 4.8, 2.2, s.z + rz * 4.8, 0, ang,  0.14, 0.46, 4.5, 0.62, [1.0, 0.55, 0.10], 0.35, 0.22, 0.8, [1.25 * pulse, 0.62 * pulse, 0.08 * pulse]);
        drawMesh(meshes.bevelBox, s.x, 4.35, s.z, 0, ang, 0, 9.6, 0.42, 0.72, [0.16, 0.22, 0.32], 0.5, 0.25, 0.6, [0.22 * pulse, 0.82 * pulse, 1.05 * pulse]);
        drawMesh(meshes.quad, s.x, 0.06, s.z, 0, ang, 0, 8.2, 1, 2.8, [1.0, 0.62, 0.10], 0.3, 0.2, 0.5, [0.85 * pulse, 0.42 * pulse, 0.06 * pulse]);
      }
    }

    // Grounded Metallic/Trim Crash Debris + Flying Car Parts (Wheels, Bumpers, Hood, Trunk, Glass Shards!)
    for (let i = debrisList.length - 1; i >= 0; i--) {
      const db = debrisList[i];
      db.x += db.vx * 0.016;
      db.z += db.vz * 0.016;
      db.y += db.vy * 0.016;
      db.vy -= 24 * 0.016;
      if (db.y < 0.08) {
        db.y = 0.08;
        db.vy = Math.abs(db.vy) > 1.5 ? -db.vy * 0.26 : 0;
        db.vx *= 0.78;
        db.vz *= 0.78;
      }
      db.rot += 0.14;
      db.life -= 0.016;
      if (db.life <= 0) { debrisList.splice(i, 1); continue; }
      drawMesh(meshes.bevelBox, db.x, db.y, db.z, db.rot, db.rot * 0.6, 0, 0.24, 0.07, 0.30, db.color, 0.45, 0.45, 0.25);
    }

    for (let i = flyingParts.length - 1; i >= 0; i--) {
      const fp = flyingParts[i];
      fp.x += fp.vx * 0.016;
      fp.z += fp.vz * 0.016;
      fp.y += fp.vy * 0.016;
      fp.vy -= 21 * 0.016;
      const fpBr = (window.PhysicsAI && window.PhysicsAI.getBridgeElevation)
        ? window.PhysicsAI.getBridgeElevation(fp.x, fp.z, fp.y + 1.0)
        : null;
      const fpSurfaceY = (fpBr && fpBr.onBridge) ? fpBr.y : 0;
      const floorY = fpSurfaceY + (fp.type === "wheel" ? 0.387 : 0.16);
      if (fp.y <= floorY) {
        fp.y = floorY;
        fp.vy = Math.abs(fp.vy) > 2.2 ? -fp.vy * 0.48 : 0;
        fp.vx *= fp.type === "wheel" ? 0.94 : 0.72;
        fp.vz *= fp.type === "wheel" ? 0.94 : 0.72;
        if (fp.type !== "wheel") {
          fp.avx *= 0.6; fp.avy *= 0.6; fp.avz *= 0.6;
        }
      }
      fp.rx += fp.avx * 0.016;
      fp.ry += fp.avy * 0.016;
      fp.rz += fp.avz * 0.016;
      fp.life -= 0.016;
      if (fp.life <= 0) { flyingParts.splice(i, 1); continue; }
      if (fp.type === "wheel") {
        drawMesh(meshes.wheel, fp.x, fp.y, fp.z, fp.rx * 1.5, fp.ry, 0, 1, 1, 1, [1, 1, 1], 0.55, 0.3, 0.4, [0.05, 0.05, 0.06], 0, textures.wheels.cms40);
      } else if (fp.type === "bumper") {
        drawMesh(meshes.bumper, fp.x, fp.y, fp.z, fp.rx, fp.ry, fp.rz, 1, 1, 1, fp.color, 0.25, 0.5, 0.2);
      } else if (fp.type === "hood") {
        drawMesh(meshes.hood, fp.x, fp.y, fp.z, fp.rx, fp.ry, fp.rz, 1, 1, 1, fp.color, 0.6, 0.3, 0.7);
      } else if (fp.type === "trunk") {
        drawMesh(meshes.trunk, fp.x, fp.y, fp.z, fp.rx, fp.ry, fp.rz, 1, 1, 1, fp.color, 0.6, 0.3, 0.7);
      } else if (fp.type === "glass") {
        drawMesh(meshes.box, fp.x, fp.y, fp.z, fp.rx, fp.ry, fp.rz, 0.22, 0.04, 0.22, [0.75, 0.94, 1.0], 0.2, 0.08, 1.0, [0.22, 0.36, 0.48]);
      } else {
        drawMesh(meshes.bevelBox, fp.x, fp.y, fp.z, fp.rx, fp.ry, fp.rz, 0.24, 0.14, 0.18, fp.color, 0.5, 0.3, 0.5);
      }
    }

    // Parked Curbside Cars (urban density & physical collision obstacles!)
    if (state.parkedCars) {
      for (let i = 0; i < state.parkedCars.length; i++) {
        const pk = state.parkedCars[i];
        if (Math.abs(pk.x - px) > 155 * skyExpand || Math.abs(pk.z - pz) > 155 * skyExpand) continue;
        _pkDrawObj.x = pk.x;
        _pkDrawObj.z = pk.z;
        _pkDrawObj.angle = pk.angle;
        _pkDrawObj.color = pk.color;
        _pkDrawObj.carId = pk.carId || "sahin";
        _pkDrawObj.groundY = pk.groundY || 0;
        renderCar(_pkDrawObj, null, false, now, false, false);
      }
    }

    // Sidewalk & Crosswalk Pedestrians (articulated walking/fleeing citizens with LOD distance culling)
    if (state.pedestrians) {
      const pedLimit = 86 * skyExpand;
      for (let i = 0; i < state.pedestrians.length; i++) {
        const ped = state.pedestrians[i];
        const adx = Math.abs(ped.x - px), adz = Math.abs(ped.z - pz);
        if (adx > pedLimit || adz > pedLimit) continue;
        const nearArms = adx < 42 && adz < 42;
        const panicking = ped.panicTimer > 0;
        const swing = Math.sin(ped.walkPhase || 0) * (panicking ? 0.68 : 0.48);
        const lean = panicking ? 0.24 : 0.03;
        const pedCos = Math.cos(ped.angle), pedSin = Math.sin(ped.angle);
        const sideX = pedCos * 0.14, sideZ = -pedSin * 0.14;
        const pants = ped.pantsColor || [0.16, 0.20, 0.30];
        const jacket = ped.jacketColor || [0.85, 0.42, 0.16];
        // Torso / Jacket
        drawMesh(meshes.bevelBox, ped.x, 1.04, ped.z, lean, ped.angle, 0, 0.44, 0.64, 0.26, jacket, 0.08, 0.72, 0.12);
        // Head
        drawMesh(meshes.bevelBox, ped.x + pedSin * lean * 0.4, 1.54, ped.z + pedCos * lean * 0.4, lean * 0.5, ped.angle, 0, 0.24, 0.26, 0.24, [0.88, 0.72, 0.62], 0.05, 0.68, 0.1);
        if (nearArms) {
          drawMesh(meshes.box, ped.x - sideX, 0.38, ped.z - sideZ, swing, ped.angle, 0, 0.17, 0.72, 0.18, pants, 0.05, 0.82, 0.05);
          drawMesh(meshes.box, ped.x + sideX, 0.38, ped.z + sideZ, -swing, ped.angle, 0, 0.17, 0.72, 0.18, pants, 0.05, 0.82, 0.05);
          const armSideX = pedCos * 0.30, armSideZ = -pedSin * 0.30;
          if (panicking) {
            const wave = Math.sin(now * 16 + i) * 0.42;
            drawMesh(meshes.box, ped.x - armSideX, 1.48, ped.z - armSideZ, -2.3 + wave, ped.angle, -0.35, 0.13, 0.52, 0.13, jacket, 0.08, 0.72, 0.1);
            drawMesh(meshes.box, ped.x + armSideX, 1.48, ped.z + armSideZ, -2.3 - wave, ped.angle, 0.35, 0.13, 0.52, 0.13, jacket, 0.08, 0.72, 0.1);
          } else {
            drawMesh(meshes.box, ped.x - armSideX, 1.04, ped.z - armSideZ, -swing * 0.85, ped.angle, -0.06, 0.13, 0.52, 0.13, jacket, 0.08, 0.72, 0.1);
            drawMesh(meshes.box, ped.x + armSideX, 1.04, ped.z + armSideZ, swing * 0.85, ped.angle, 0.06, 0.13, 0.52, 0.13, jacket, 0.08, 0.72, 0.1);
          }
        } else {
          drawMesh(meshes.box, ped.x, 0.38, ped.z, 0, ped.angle, 0, 0.32, 0.72, 0.20, pants, 0.05, 0.82, 0.05);
        }
      }
    }

    // Civilian Traffic
    for (let i = 0; i < state.civilians.length; i++) {
      const civ = state.civilians[i];
      if (Math.abs(civ.x - px) > 170 * skyExpand || Math.abs(civ.z - pz) > 170 * skyExpand) continue;
      const cCol = civ.kind === "taxi" ? [1.0, 0.78, 0.08]
        : (civ.kind === "tram" ? [0.85, 0.18, 0.20]
        : (civ.kind === "plow" ? [1.0, 0.58, 0.08] : [0.92, 0.94, 0.98]));
      if (civ.kind === "tram") {
        drawMesh(meshes.box, civ.x, 1.45, civ.z, 0, civ.angle, 0, 2.3, 2.8, 9.2, cCol, 0.4, 0.3, 0.8, [0.22, 0.06, 0.06]);
      } else {
        const civId = civ.kind === "dolmus" ? "kartal" : (civ.kind === "sedan" ? (i % 3 === 0 ? "broadway" : (i % 3 === 1 ? "egea" : "serce")) : "sahin");
        _civDrawObj.x = civ.x;
        _civDrawObj.z = civ.z;
        _civDrawObj.angle = civ.angle;
        _civDrawObj.groundY = civ.groundY || 0;
        _civDrawObj.pitch = civ.pitch || 0;
        _civDrawObj.roll = civ.roll || 0;
        _civDrawObj.steerAngle = civ.steerAngle || 0;
        _civDrawObj.wheelSpin = civ.wheelSpin || 0;
        _civDrawObj.braking = !!civ.braking;
        _civDrawObj.wrecked = civ.wrecked || 0;
        _civDrawObj.jumpY = civ.jumpY || 0;
        _civDrawObj.hazardTimer = civ.hazardTimer || 0;
        _civDrawObj.gear = civ.gear || "D";
        _civDrawObj.kind = civ.kind;
        _civDrawObj.color = cCol;
        _civDrawObj.carId = civId;
        renderCar(_civDrawObj, null, false, now, false, false);
      }
    }

    // Player & Police 3D Multi-Part Cars
    renderCar(state.player, state.custom, true, now, state.cameraMode === "cockpit" ? "cockpit" : false, state.nosActive);
    for (let i = 0; i < state.police.length; i++) {
      const cop = state.police[i];
      if (Math.abs(cop.x - px) > 190 * skyExpand || Math.abs(cop.z - pz) > 190 * skyExpand) continue;
      const pCol = cop.policeLevel >= 3 ? [0.16, 0.20, 0.30] : (cop.policeLevel === 2 ? [0.12, 0.36, 0.84] : [0.95, 0.97, 1.0]);
      cop.color = pCol;
      cop.isPolice = true;
      if (!cop.carId) {
        cop.carId = cop.policeLevel >= 3 ? "egea" : (cop.policeLevel === 2 ? (i % 2 === 0 ? "egea" : "broadway") : (i % 3 === 0 ? "sahin" : (i % 3 === 1 ? "broadway" : "egea")));
      }
      renderCar(cop, null, false, now, false, false);
    }

    // Dynamic Police Roadblocks (Cone Checkpoints, Barricades & Final-Stage Spike Strips!)
    if (state.roadblocks) {
      const strobeFlash = Math.sin(now * 16) > 0;
      for (let i = 0; i < state.roadblocks.length; i++) {
        const rb = state.roadblocks[i];
        if (!rb.active || Math.abs(rb.x - px) > 175 * skyExpand || Math.abs(rb.z - pz) > 175 * skyExpand) continue;
        const rx = Math.cos(rb.angle), rz = -Math.sin(rb.angle);
        const fx = Math.sin(rb.angle), fz = Math.cos(rb.angle);
        const cruiserOffs = rb.cruiserOffs || [-4.8, 4.8];
        for (let idx = 0; idx < cruiserOffs.length; idx++) {
          const sideOff = cruiserOffs[idx];
          _rbDrawObj.x = rb.x + rx * sideOff;
          _rbDrawObj.z = rb.z + rz * sideOff;
          _rbDrawObj.angle = rb.angle + (sideOff < 0 ? 1.15 : -1.15);
          _rbDrawObj.carId = rb.hasSpikes ? "egea" : (idx % 2 === 0 ? "sahin" : "broadway");
          _rbDrawObj.color = rb.hasSpikes ? [0.16, 0.20, 0.30] : [0.95, 0.97, 1.0];
          _rbDrawObj.policeLevel = rb.hasSpikes ? 3 : 2;
          renderCar(_rbDrawObj, null, false, now, false, false);
        }

        // Red-white striped "POLİS" barricade sawhorse boards
        if (rb.boards) {
          for (let b = 0; b < rb.boards.length; b++) {
            const bd = rb.boards[b];
            if (bd.broken) continue;
            const bx = rb.x + rx * bd.off + fx * bd.fwd;
            const bz = rb.z + rz * bd.off + fz * bd.fwd;
            const bw = bd.w || 3.4;
            drawMesh(meshes.box, bx, 0.88, bz, 0, rb.angle, 0, bw, 0.62, 0.16, [1, 1, 1], 0.1, 0.4, 0.3, [0.45, 0.16, 0.16], 0, textures.policeBarricade);
            drawMesh(meshes.box, bx - rx * (bw * 0.42), 0.42, bz - rz * (bw * 0.42), 0, rb.angle, 0, 0.14, 0.84, 0.62, [0.35, 0.40, 0.48], 0.5, 0.4, 0.2);
            drawMesh(meshes.box, bx + rx * (bw * 0.42), 0.42, bz + rz * (bw * 0.42), 0, rb.angle, 0, 0.14, 0.84, 0.62, [0.35, 0.40, 0.48], 0.5, 0.4, 0.2);
          }
        }

        // Physical scatterable cones deployed with roadblock
        if (rb.cones) {
          for (let c = 0; c < rb.cones.length; c++) {
            const cn = rb.cones[c];
            const tilt = cn.flying ? cn.rot : 0;
            drawMesh(meshes.cone, cn.x, 0.48 + (cn.y || 0), cn.z, tilt, cn.rot || 0, tilt * 0.6, 0.52, 1.0, 0.52, [1.0, 0.44, 0.06], 0.1, 0.35, 0.4, [0.48, 0.18, 0.02]);
            drawMesh(meshes.cone, cn.x, 0.56 + (cn.y || 0), cn.z, tilt, cn.rot || 0, tilt * 0.6, 0.38, 0.24, 0.38, [0.96, 0.98, 1.0], 0.1, 0.2, 0.5, [0.35, 0.35, 0.38]);
          }
        }

        // 3D Metallic Spike Strip (Kapan) with gleaming spikes & dual strobe warning pods!
        if (rb.hasSpikes) {
          const sx = rb.x + rx * (rb.spikeOff || 0);
          const sz = rb.z + rz * (rb.spikeOff || 0);
          const sw = rb.spikeWidth || 5.2;
          drawMesh(meshes.box, sx, 0.07, sz, 0, rb.angle, 0, sw, 0.10, 0.64, [0.16, 0.18, 0.22], 0.8, 0.35, 0.4);
          const spCount = 13;
          for (let k = 0; k < spCount; k++) {
            const lat = ((k / (spCount - 1)) - 0.5) * (sw - 0.35);
            drawMesh(meshes.cone, sx + rx * lat, 0.22, sz + rz * lat, 0, 0, 0, 0.14, 0.32, 0.14, [0.88, 0.92, 0.98], 0.95, 0.18, 0.85, [0.22, 0.24, 0.30]);
          }
          const podCol = strobeFlash ? [1.0, 0.18, 0.24] : [1.0, 0.68, 0.08];
          const podEm = strobeFlash ? [1.6, 0.15, 0.22] : [1.4, 0.85, 0.08];
          drawMesh(meshes.box, sx - rx * (sw * 0.5 + 0.2), 0.20, sz - rz * (sw * 0.5 + 0.2), 0, rb.angle, 0, 0.36, 0.26, 0.36, podCol, 0.2, 0.2, 0.8, podEm);
          drawMesh(meshes.box, sx + rx * (sw * 0.5 + 0.2), 0.20, sz + rz * (sw * 0.5 + 0.2), 0, rb.angle, 0, 0.36, 0.26, 0.36, podCol, 0.2, 0.2, 0.8, podEm);
        }
      }
    }

    // Physical Scatterable Roadside Traffic Cones
    if (state.cones) {
      for (let i = 0; i < state.cones.length; i++) {
        const cn = state.cones[i];
        if (Math.abs(cn.x - px) > 130 * skyExpand || Math.abs(cn.z - pz) > 130 * skyExpand) continue;
        const tilt = cn.flying ? cn.rot : 0;
        drawMesh(meshes.cone, cn.x, 0.48 + (cn.y || 0), cn.z, tilt, cn.rot || 0, tilt * 0.6, 0.48, 0.95, 0.48, [1.0, 0.44, 0.06], 0.1, 0.35, 0.4, [0.38, 0.14, 0.02]);
        drawMesh(meshes.cone, cn.x, 0.56 + (cn.y || 0), cn.z, tilt, cn.rot || 0, tilt * 0.6, 0.36, 0.24, 0.36, [0.96, 0.98, 1.0], 0.1, 0.2, 0.5, [0.3, 0.3, 0.32]);
      }
    }

    // Dynamic X-Ray Occluding Buildings (drawn semi-transparently so car & cops stay visible!)
    if (occludingBuildings.length > 0) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      for (let k = 0; k < occludingBuildings.length; k++) {
        const { b } = occludingBuildings[k];
        const bCol = M.hexToRgb(b.color || "#6B7894");
        const uvW = Math.max(1, Math.round(b.w / 14));
        const uvH = Math.max(1, Math.round(b.h / 12));
        drawMesh(meshes.box, b.cx, b.h * 0.5, b.cz, 0, 0, 0, b.w, b.h, b.d, bCol, 0.1, 0.72, 0.12, [0, 0, 0], 4, b.facadeTex, [uvW, uvH], 0.16);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    // Additive Volumetric Light Pools, Skidmarks (Normal + Fiery NOS), & Billboard Smoke
    gl.useProgram(unlitProgram);
    gl.uniformMatrix4fv(unlitUniforms.uVP, false, vpMat);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);

    const pgY = state.player.groundY || 0;
    const skidRange = 130 * skyExpand;
    const skidBase = skidCount < MAX_SKIDS ? 0 : skidHead;
    if (meshes.skidInst && unlitInstancedProgram) {
      let normCount = 0;
      for (let k = 0; k < skidCount; k++) {
        const sk = skidRing[(skidBase + k) % MAX_SKIDS];
        if (!sk || sk.flame || Math.abs(sk.x - px) > skidRange || Math.abs(sk.z - pz) > skidRange) continue;
        const o = normCount * 12;
        instFloatData[o] = sk.x;
        instFloatData[o + 1] = (sk.y || 0) + 0.055;
        instFloatData[o + 2] = sk.z;
        instFloatData[o + 3] = sk.angle;
        instFloatData[o + 4] = sk.w;
        instFloatData[o + 5] = 1;
        instFloatData[o + 6] = 1.25;
        instFloatData[o + 7] = sk.alpha;
        instFloatData[o + 8] = 0.02;
        instFloatData[o + 9] = 0.02;
        instFloatData[o + 10] = 0.03;
        instFloatData[o + 11] = 0;
        normCount++;
      }
      if (normCount > 0) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        drawInstancedUnlit(meshes.skidInst, normCount, null);
      }

      let flameCount = 0;
      for (let k = 0; k < skidCount; k++) {
        const sk = skidRing[(skidBase + k) % MAX_SKIDS];
        if (!sk || !sk.flame || Math.abs(sk.x - px) > skidRange || Math.abs(sk.z - pz) > skidRange) continue;
        if (flameCount + 2 > MAX_SKIDS) break;
        let o = flameCount * 12;
        instFloatData[o] = sk.x;
        instFloatData[o + 1] = (sk.y || 0) + 0.06;
        instFloatData[o + 2] = sk.z;
        instFloatData[o + 3] = sk.angle;
        instFloatData[o + 4] = sk.w * 1.45;
        instFloatData[o + 5] = 1;
        instFloatData[o + 6] = 1.35;
        instFloatData[o + 7] = sk.alpha * 0.78;
        instFloatData[o + 8] = 1.0;
        instFloatData[o + 9] = 0.48;
        instFloatData[o + 10] = 0.08;
        instFloatData[o + 11] = 0;
        flameCount++;
        o = flameCount * 12;
        instFloatData[o] = sk.x;
        instFloatData[o + 1] = (sk.y || 0) + 0.065;
        instFloatData[o + 2] = sk.z;
        instFloatData[o + 3] = sk.angle;
        instFloatData[o + 4] = sk.w * 0.65;
        instFloatData[o + 5] = 1;
        instFloatData[o + 6] = 1.25;
        instFloatData[o + 7] = sk.alpha * 0.82;
        instFloatData[o + 8] = 0.25;
        instFloatData[o + 9] = 0.92;
        instFloatData[o + 10] = 1.0;
        instFloatData[o + 11] = 0;
        flameCount++;
      }
      if (flameCount > 0) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        drawInstancedUnlit(meshes.skidInst, flameCount, null);
      }
      gl.useProgram(unlitProgram);
      gl.uniformMatrix4fv(unlitUniforms.uVP, false, vpMat);
    } else {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      for (let k = 0; k < skidCount; k++) {
        const sk = skidRing[(skidBase + k) % MAX_SKIDS];
        if (!sk || sk.flame || Math.abs(sk.x - px) > skidRange || Math.abs(sk.z - pz) > skidRange) continue;
        drawUnlit(meshes.quad, sk.x, (sk.y || 0) + 0.055, sk.z, 0, sk.angle, 0, sk.w, 1, 1.25, [0.02, 0.02, 0.03, sk.alpha]);
      }
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      for (let k = 0; k < skidCount; k++) {
        const sk = skidRing[(skidBase + k) % MAX_SKIDS];
        if (!sk || !sk.flame || Math.abs(sk.x - px) > skidRange || Math.abs(sk.z - pz) > skidRange) continue;
        drawUnlit(meshes.quad, sk.x, (sk.y || 0) + 0.06, sk.z, 0, sk.angle, 0, sk.w * 1.45, 1, 1.35, [1.0, 0.48, 0.08, sk.alpha * 0.78]);
        drawUnlit(meshes.quad, sk.x, (sk.y || 0) + 0.065, sk.z, 0, sk.angle, 0, sk.w * 0.65, 1, 1.25, [0.25, 0.92, 1.0, sk.alpha * 0.82]);
      }
    }

    // Modül B: Soft Eye-Comfortable Fresnel Volumetric Headlight Cones + Ground Beam
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    const pFwdX = Math.sin(state.player.angle), pFwdZ = Math.cos(state.player.angle);
    const pRightX = Math.cos(state.player.angle), pRightZ = -Math.sin(state.player.angle);
    const leftIntact = !damageState.leftHeadlightBroken;
    const rightIntact = !damageState.rightHeadlightBroken;
    const beamFactor = (leftIntact ? 0.5 : 0) + (rightIntact ? 0.5 : 0);
    const flashBoost = state.headlightFlash > 0 ? Math.min(1.0, state.headlightFlash * 2.5) : 0.0;
    const beamVis = Math.max(dayDim, flashBoost);
    if (beamFactor > 0 && (dayDim > 0.18 || flashBoost > 0.05)) {
      const poolLen = 15.0 + flashBoost * 16.0;
      const poolDist = 8.5 + flashBoost * 7.5;
      const poolAlpha = (0.10 * dayDim + flashBoost * 0.24) * beamFactor;
      drawUnlit(meshes.quad, state.player.x + pFwdX * poolDist, pgY + 0.06, state.player.z + pFwdZ * poolDist, 0, state.player.angle, 0, 8.2 + flashBoost * 2.5, 1, poolLen, [1.0, 0.96, 0.86, poolAlpha], meshes.glowWarm);
    }

    if (damageState.engineSteamActive && !damageState.engineFireActive && state.mode === "playing" && Math.random() < 0.38) {
      addParticle(
        state.player.x + pFwdX * 1.45 + (Math.random() - 0.5) * 0.4,
        pgY + 1.02,
        state.player.z + pFwdZ * 1.45 + (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 1.2,
        2.4 + Math.random() * 1.4,
        (Math.random() - 0.5) * 1.2,
        0.95,
        damageState.heavySmokeActive ? [0.28, 0.30, 0.34] : [0.88, 0.92, 0.98],
        0.68
      );
    }

    if (damageState.engineFireActive && state.mode === "playing") {
      // Roaring hood fire glow on asphalt + rising flames & thick black smoke!
      drawUnlit(meshes.quad, state.player.x + pFwdX * 1.4, pgY + 0.07, state.player.z + pFwdZ * 1.4, 0, 0, 0, 6.2, 1, 6.2, [1.0, 0.42, 0.08, 0.36], meshes.glowWarm);
      if (Math.random() < 0.85) {
        const fx = state.player.x + pFwdX * 1.38 + (Math.random() - 0.5) * 0.55;
        const fz = state.player.z + pFwdZ * 1.38 + (Math.random() - 0.5) * 0.55;
        addParticle(fx, pgY + 1.0, fz, (Math.random() - 0.5) * 1.5, 2.8 + Math.random() * 2.2, (Math.random() - 0.5) * 1.5, 0.85, [1.0, 0.45 + Math.random() * 0.35, 0.08], 0.42);
      }
      if (Math.random() < 0.55) {
        const sx = state.player.x + pFwdX * 1.25 + (Math.random() - 0.5) * 0.6;
        const sz = state.player.z + pFwdZ * 1.25 + (Math.random() - 0.5) * 0.6;
        addParticle(sx, pgY + 1.45, sz, (Math.random() - 0.5) * 1.6, 3.4 + Math.random() * 1.8, (Math.random() - 0.5) * 1.6, 1.35, [0.16, 0.16, 0.20], 0.95);
      }
    }

    // Scraping hub sparks when a wheel has detached and car is rolling!
    if (state.mode === "playing" && state.player.speed > 3.5 && damageState.wheelDetached.some(Boolean)) {
      const wheelOffsets = [[-0.95, 1.38], [0.95, 1.38], [-0.95, -1.34], [0.95, -1.34]];
      for (let wi = 0; wi < 4; wi++) {
        if (damageState.wheelDetached[wi] && Math.random() < 0.7) {
          const [ox, oz] = wheelOffsets[wi];
          const hx = state.player.x + pFwdX * oz + pRightX * ox;
          const hz = state.player.z + pFwdZ * oz + pRightZ * ox;
          addParticle(hx, pgY + 0.14, hz, (Math.random() - 0.5) * 5 - state.player.vx * 0.2, 1.6 + Math.random() * 2.2, (Math.random() - 0.5) * 5 - state.player.vz * 0.2, 0.32, [1.0, 0.72, 0.18], 0.28);
        }
      }
    }

    if (activeExhaustFlames.length > 0 && meshes.exhaustPlume) {
      // Dynamic asphalt & rear bumper flame bounce light pool (scales with fireball length)
      for (let ei = 0; ei < activeExhaustFlames.length; ei++) {
        const fl = activeExhaustFlames[ei];
        const glowScale = Math.max(1.0, Math.min(1.9, 0.85 + fl.len * 0.55));
        const glowCol = fl.isNos
          ? [0.18, 0.90, 1.0, Math.min(0.68, 0.48 * fl.intensity)]
          : [1.0, 0.52, 0.10, Math.min(0.75, 0.54 * fl.intensity)];
        const glowTex = fl.isNos ? meshes.glowCyan : meshes.glowWarm;
        drawUnlit(meshes.quad, fl.x - Math.sin(fl.angle) * (0.48 * glowScale), pgY + 0.068, fl.z - Math.cos(fl.angle) * (0.48 * glowScale), 0, fl.angle, 0, 2.9 * glowScale, 1, 3.4 * glowScale, glowCol, glowTex);
      }
      if (exhaustProgram) {
        gl.useProgram(exhaustProgram);
        gl.uniformMatrix4fv(exhaustUniforms.uVP, false, vpMat);
        gl.uniformMatrix4fv(exhaustUniforms.uView, false, viewMat);
        gl.uniform1f(exhaustUniforms.uTime, now);
        gl.bindVertexArray(meshes.exhaustPlume.vao);
        for (let ei = 0; ei < activeExhaustFlames.length; ei++) {
          const fl = activeExhaustFlames[ei];
          M.mat4Transform(fl.x, fl.y, fl.z, fl.pitch, fl.angle, fl.roll, fl.rad, fl.rad, fl.len, modelMat);
          gl.uniformMatrix4fv(exhaustUniforms.uModel, false, modelMat);
          gl.uniform1f(exhaustUniforms.uIntensity, fl.intensity);
          gl.uniform1f(exhaustUniforms.uIsNos, fl.isNos ? 1.0 : 0.0);
          gl.uniform1f(exhaustUniforms.uSeed, fl.seed);
          gl.drawElements(gl.TRIANGLES, meshes.exhaustPlume.count, gl.UNSIGNED_SHORT, 0);
        }
        gl.bindVertexArray(null);
        gl.useProgram(unlitProgram);
        gl.uniformMatrix4fv(unlitUniforms.uVP, false, vpMat);
      }
    }

    if (headlightProgram && meshes.headlightBeam && beamFactor > 0 && (dayDim > 0.18 || flashBoost > 0.05)) {
      gl.useProgram(headlightProgram);
      gl.uniformMatrix4fv(headlightUniforms.uVP, false, vpMat);
      gl.uniformMatrix4fv(headlightUniforms.uView, false, viewMat);
      gl.uniform3fv(headlightUniforms.uColor, flashBoost > 0.1 ? [1.0, 0.98, 0.90] : [1.0, 0.94, 0.78]);
      const baseInt = state.cameraMode === "cockpit" ? 0.09 : (state.cameraMode === "hood" ? 0.12 : 0.15);
      gl.uniform1f(headlightUniforms.uIntensity, baseInt * Math.max(dayDim, flashBoost * 0.8) + flashBoost * 0.26);
      const beamScaleLen = 1.0 + flashBoost * 0.65;
      const beamScaleW = 1.0 + flashBoost * 0.22;
      [-0.64, 0.64].forEach(side => {
        if ((side < 0 && !leftIntact) || (side > 0 && !rightIntact)) return;
        const hx = state.player.x + pFwdX * 2.15 + pRightX * side;
        const hz = state.player.z + pFwdZ * 2.15 + pRightZ * side;
        M.mat4Transform(hx, 0.56 + pgY + (state.player.jumpY || 0), hz, state.player.pitch || 0, state.player.angle, state.player.roll || 0, beamScaleW, beamScaleW, beamScaleLen, modelMat);
        gl.uniformMatrix4fv(headlightUniforms.uModel, false, modelMat);
        gl.bindVertexArray(meshes.headlightBeam.vao);
        gl.drawElements(gl.TRIANGLES, meshes.headlightBeam.count, gl.UNSIGNED_SHORT, 0);
      });
      gl.useProgram(unlitProgram);
      gl.uniformMatrix4fv(unlitUniforms.uVP, false, vpMat);
    }

    if (dayDim > 0.18) {
      const glowLamps = (worldRenderData.spatial && worldRenderData.spatial.lamps)
        ? worldRenderData.spatial.lamps.queryRadius(px, pz, 130 * skyExpand, _qResL)
        : (worldRenderData.lamps || []);
      for (let i = 0; i < glowLamps.length; i++) {
        const lp = glowLamps[i];
        if (Math.abs(lp.x - px) > 130 * skyExpand || Math.abs(lp.z - pz) > 130 * skyExpand) continue;
        if (lp.broken) {
          if (lp.flicker > 0 && Math.sin(now * 38 + i) > 0.2) {
            drawUnlit(meshes.quad, lp.x, 0.055, lp.z, 0, 0, 0, 14, 1, 14, [0.95, 0.70, 0.30, 0.14 * dayDim], meshes.glowWarm);
          }
        } else {
          drawUnlit(meshes.quad, lp.x, 0.055, lp.z, 0, 0, 0, 18, 1, 18, [0.95, 0.70, 0.30, 0.20 * dayDim], meshes.glowWarm);
        }
      }
    }

    const sirenFlash = photosensitiveSafe ? (Math.sin(now * 5) > 0) : (Math.sin(now * 13) > 0);
    // Player & Vehicle Rear Brake / Reverse Light Asphalt Pools
    const rearPoolAlpha = state.player.gear === "R" ? 0.36 : (state.player.braking ? 0.32 : (dayDim > 0.18 ? 0.12 * dayDim : 0));
    if (rearPoolAlpha > 0.02 && state.cameraMode !== "cockpit") {
      const rCol = state.player.gear === "R" ? [0.92, 0.96, 1.0, rearPoolAlpha] : [1.0, 0.16, 0.22, rearPoolAlpha];
      const rTex = state.player.gear === "R" ? meshes.glowCyan : meshes.glowRed;
      drawUnlit(meshes.quad, state.player.x - pFwdX * 3.1, pgY + 0.06, state.player.z - pFwdZ * 3.1, 0, state.player.angle, 0, 3.8, 1, 4.6, rCol, rTex);
    }
    for (let i = 0; i < state.civilians.length; i++) {
      const civ = state.civilians[i];
      if (!civ.braking || civ.kind === "tram" || Math.abs(civ.x - px) > 75 || Math.abs(civ.z - pz) > 75) continue;
      const cfX = Math.sin(civ.angle || 0), cfZ = Math.cos(civ.angle || 0);
      drawUnlit(meshes.quad, civ.x - cfX * 2.8, (civ.groundY || 0) + 0.06, civ.z - cfZ * 2.8, 0, civ.angle || 0, 0, 3.2, 1, 3.8, [1.0, 0.16, 0.22, 0.24], meshes.glowRed);
    }
    for (let i = 0; i < state.police.length; i++) {
      const cop = state.police[i];
      if (cop.wrecked > 0 || Math.abs(cop.x - px) > 130 * skyExpand || Math.abs(cop.z - pz) > 130 * skyExpand) continue;
      drawUnlit(meshes.quad, cop.x, (cop.groundY || 0) + 0.065, cop.z, 0, 0, 0, 16, 1, 16, sirenFlash ? [1, 0.20, 0.34, 0.48] : [0.18, 0.52, 1, 0.48], sirenFlash ? meshes.glowRed : meshes.glowBlue);
    }

    if (state.deliveryTarget) {
      const pulse = 11 + Math.sin(now * 5) * 1.8;
      drawUnlit(meshes.quad, state.deliveryTarget.x, 0.085, state.deliveryTarget.z, 0, 0, 0, pulse, 1, pulse, [0.1, 0.98, 0.58, 0.85], meshes.glowCyan);
      drawUnlit(meshes.vplane, state.deliveryTarget.x, 6.0, state.deliveryTarget.z, 0, now * 1.8, 0, 2.2, 12.0, 1, [0.1, 0.98, 0.58, 0.30], meshes.glowCyan);
    }

    if (state.passengerTarget) {
      const isPickup = state.passengerState === "pickup";
      const pCol = isPickup ? [0.0, 0.92, 1.0, 0.88] : [1.0, 0.72, 0.12, 0.90];
      const pTex = isPickup ? meshes.glowCyan : meshes.glowWarm;
      const pulse = 10 + Math.sin(now * 6) * 2.0;
      drawUnlit(meshes.quad, state.passengerTarget.x, 0.09, state.passengerTarget.z, 0, 0, 0, pulse, 1, pulse, pCol, pTex);
      drawUnlit(meshes.vplane, state.passengerTarget.x, 6.0, state.passengerTarget.z, 0, -now * 1.6, 0, 2.0, 12.0, 1, [pCol[0], pCol[1], pCol[2], 0.34], pTex);
      if (isPickup) {
        // Stylized 3D Waving Passenger NPC waiting at street stop
        const waveY = Math.abs(Math.sin(now * 5.2)) * 0.25;
        const px0 = state.passengerTarget.x, pz0 = state.passengerTarget.z;
        gl.useProgram(program);
        gl.enable(gl.CULL_FACE);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        drawMesh(meshes.box, px0, 0.95 + waveY * 0.3, pz0, 0, now * 1.4, 0, 0.65, 1.15, 0.45, [0.98, 0.74, 0.12], 0.1, 0.5, 0.2, [0.22, 0.14, 0.02]);
        drawMesh(meshes.box, px0, 1.75 + waveY * 0.3, pz0, 0, now * 1.4, 0, 0.44, 0.44, 0.44, [0.96, 0.84, 0.74], 0.05, 0.5, 0.1, [0.12, 0.10, 0.08]);
        drawMesh(meshes.box, px0 + 0.42, 1.72 + waveY, pz0, 0, 0, -0.45, 0.22, 0.72, 0.22, [0.98, 0.74, 0.12], 0.1, 0.5, 0.2, [0.22, 0.14, 0.02]);
        gl.useProgram(unlitProgram);
        gl.uniformMatrix4fv(unlitUniforms.uVP, false, vpMat);
        gl.enable(gl.BLEND);
        gl.depthMask(false);
        gl.disable(gl.CULL_FACE);
      }
    }

    // Glowing 3D Ground GPS Directional Arrow toward active delivery/passenger/carwash target
    let gpsTarget = state.passengerTarget || state.deliveryTarget;
    let gpsCol = state.passengerTarget
      ? (state.passengerState === "pickup" ? [0.0, 0.92, 1.0] : [1.0, 0.70, 0.12])
      : [0.08, 0.95, 0.55];
    if (!gpsTarget && state.mode === "playing" && (damageState.damageLevel >= 0.48 || state.wantedLevel >= 3)) {
      let bestBay = null, bestBayD = 260;
      for (let i = 0; i < state.surprises.length; i++) {
        const s = state.surprises[i];
        if (!s.active || s.kind !== "carwash") continue;
        const d = Math.hypot(s.x - state.player.x, s.z - state.player.z);
        if (d < bestBayD) { bestBayD = d; bestBay = s; }
      }
      if (bestBay) { gpsTarget = bestBay; gpsCol = [0.0, 0.92, 0.78]; }
    }
    if (gpsTarget && state.mode === "playing") {
      const dx = gpsTarget.x - state.player.x;
      const dz = gpsTarget.z - state.player.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 11) {
        const gpsAng = Math.atan2(dx, dz);
        const ax = state.player.x + Math.sin(gpsAng) * 4.8;
        const az = state.player.z + Math.cos(gpsAng) * 4.8;
        const pulse = 0.72 + 0.28 * Math.sin(now * 6.5);
        gl.useProgram(program);
        gl.enable(gl.CULL_FACE);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        drawMesh(meshes.cone, ax, pgY + 0.34, az, Math.PI * 0.5, gpsAng, 0, 0.48, 1.05, 0.30, gpsCol, 0.2, 0.2, 0.8, [gpsCol[0] * 1.15 * pulse, gpsCol[1] * 1.15 * pulse, gpsCol[2] * 1.15 * pulse]);
        gl.useProgram(unlitProgram);
        gl.uniformMatrix4fv(unlitUniforms.uVP, false, vpMat);
        gl.enable(gl.BLEND);
        gl.depthMask(false);
        gl.disable(gl.CULL_FACE);
        drawUnlit(meshes.quad, ax, pgY + 0.08, az, 0, gpsAng, 0, 2.4, 1, 2.4, [gpsCol[0], gpsCol[1], gpsCol[2], 0.36 * pulse], meshes.glowCyan);
      }
    }

    if (state.shockwave > 0) {
      const sRad = (1 - state.shockwave) * 32 + 4;
      drawUnlit(meshes.quad, state.player.x, 0.12, state.player.z, 0, 0, 0, sRad, 1, sRad, [0, 0.9, 1, state.shockwave * 0.9], meshes.glowCyan);
    }

    if ((state.bossHeliActive || state.wantedLevel >= 5) && !state.inUnderpass) {
      const hx = state.player.x + Math.sin(now * 1.6) * 4.8;
      const hz = state.player.z + Math.cos(now * 1.25) * 4.8;
      const heliGlow = state.bossHeliActive ? [0.95, 0.98, 1.0, 0.52] : [0.85, 0.95, 1.0, 0.38];
      drawUnlit(meshes.quad, hx, pgY + 0.095, hz, 0, 0, 0, 17.5, 1, 17.5, heliGlow, meshes.glowSmoke);
      drawUnlit(meshes.vplane, hx, pgY + 13.5, hz, 0, now * 1.2, 0, 6.2, 27.0, 1, [0.75, 0.92, 1.0, 0.14], meshes.glowCyan);
    }

    let pInstCount = 0;
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * 0.016;
      pt.y += pt.vy * 0.016;
      pt.z += pt.vz * 0.016;
      pt.life -= 0.016;
      if (pt.life <= 0) {
        particles[i] = particles[particles.length - 1];
        particles.pop();
        continue;
      }
      if (pt.additive) continue;
      const a = Math.max(0, pt.life / pt.maxLife);
      const sz = pt.size * (1.8 - a * 0.7);
      if (meshes.particleInst && unlitInstancedProgram && pInstCount < MAX_PARTICLES) {
        const o = pInstCount * 12;
        instFloatData[o] = pt.x;
        instFloatData[o + 1] = pt.y;
        instFloatData[o + 2] = pt.z;
        instFloatData[o + 3] = 0;
        instFloatData[o + 4] = sz;
        instFloatData[o + 5] = sz;
        instFloatData[o + 6] = 1;
        instFloatData[o + 7] = a * 0.75;
        instFloatData[o + 8] = pt.color[0];
        instFloatData[o + 9] = pt.color[1];
        instFloatData[o + 10] = pt.color[2];
        instFloatData[o + 11] = 0;
        pInstCount++;
      } else {
        drawUnlit(meshes.vplane, pt.x, pt.y, pt.z, 0, 0, 0, sz, sz, 1, [pt.color[0], pt.color[1], pt.color[2], a * 0.75], meshes.glowSmoke);
      }
    }
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    if (pInstCount > 0) {
      drawInstancedUnlit(meshes.particleInst, pInstCount, meshes.glowSmoke);
    }

    // Additive glowing backfire embers & sparks pass
    let addCount = 0;
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      if (!pt.additive) continue;
      const a = Math.max(0, pt.life / pt.maxLife);
      const sz = pt.size * (0.65 + a * 0.75);
      if (meshes.particleInst && unlitInstancedProgram && addCount < MAX_PARTICLES) {
        const o = addCount * 12;
        instFloatData[o] = pt.x;
        instFloatData[o + 1] = pt.y;
        instFloatData[o + 2] = pt.z;
        instFloatData[o + 3] = 0;
        instFloatData[o + 4] = sz;
        instFloatData[o + 5] = sz;
        instFloatData[o + 6] = 1;
        instFloatData[o + 7] = a * 0.96;
        instFloatData[o + 8] = pt.color[0];
        instFloatData[o + 9] = pt.color[1];
        instFloatData[o + 10] = pt.color[2];
        instFloatData[o + 11] = 0;
        addCount++;
      } else {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        drawUnlit(meshes.vplane, pt.x, pt.y, pt.z, 0, 0, 0, sz, sz, 1, [pt.color[0], pt.color[1], pt.color[2], a * 0.96], meshes.glowSmoke);
      }
    }
    if (addCount > 0) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      drawInstancedUnlit(meshes.particleInst, addCount, meshes.glowSmoke);
    }

    gl.enable(gl.CULL_FACE);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  function renderGarageOrMenu(state, now, isGarage, targetFbo) {
    const studioDir = [0.55, 0.92, 0.42];
    const hasShadow = renderShadowPass(0, 0, studioDir, 8.5, 22, state, now, true);

    gl.bindFramebuffer(gl.FRAMEBUFFER, targetFbo || null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.03, 0.06, 0.13, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const orbit = state.previewOrbit || 0;
    const aspect = canvas.width / Math.max(1, canvas.height);
    const portraitZoom = aspect < 0.90 ? (0.90 / Math.max(0.42, aspect)) : 1.0;
    const isWideGarage = isGarage && aspect > 1.25;
    const dist = (isWideGarage ? 7.65 : (isGarage ? 6.95 : 7.55)) * Math.min(1.68, Math.pow(portraitZoom, 0.65));
    const camX = Math.sin(orbit) * dist;
    const camZ = Math.cos(orbit) * dist;
    const camY = (isWideGarage ? 2.10 : (isGarage ? 2.18 : 2.28)) * Math.min(1.34, Math.pow(portraitZoom, 0.38));
    const camPos = [camX, camY, camZ];
    // Shift camera target cleanly so the 3D car sits in the open viewport (left 50% in landscape garage)
    const targetX = isWideGarage ? Math.cos(orbit) * 1.15 : 0;
    const targetZ = isWideGarage ? -Math.sin(orbit) * 1.15 : 0;
    const targetY = isWideGarage ? -0.15 : (isGarage ? -0.96 : -0.10);
    M.mat4Perspective(isGarage ? 0.70 : 0.73, aspect, 0.2, 240, projMat);
    M.mat4LookAt(camPos, [targetX, targetY, targetZ], [0, 1, 0], viewMat);
    M.mat4Multiply(projMat, viewMat, vpMat);

    const stageSpin = now * 0.24;
    const carAngle = 0.38 + stageSpin;

    gl.useProgram(program);
    gl.uniformMatrix4fv(uniforms.uVP, false, vpMat);
    gl.uniformMatrix4fv(uniforms.uLightVP, false, lightVPMat);
    gl.uniform3fv(uniforms.uCamPos, camPos);
    gl.uniform3fv(uniforms.uMoonDir, studioDir);
    gl.uniform3fv(uniforms.uMoonColor, [1.26, 1.16, 1.02]);
    gl.uniform3fv(uniforms.uSkyColor, [0.18, 0.28, 0.46]);
    gl.uniform3fv(uniforms.uGroundColor, [0.18, 0.15, 0.14]);
    gl.uniform3fv(uniforms.uFogColor, [0.03, 0.06, 0.13]);
    gl.uniform1f(uniforms.uFogDensity, 0.012);
    gl.uniform3fv(uniforms.uCarPos, [0, 0.8 + 0.168, 0]);
    gl.uniform3fv(uniforms.uCarFwd, [Math.sin(carAngle), 0, Math.cos(carAngle)]);
    gl.uniform1f(uniforms.uRain, 0.35);
    gl.uniform1f(uniforms.uSnow, 0.0);
    gl.uniform1f(uniforms.uTime, now);
    gl.uniform1f(uniforms.uEnvMode, 1.0);
    gl.uniform1f(uniforms.uDaylight, 0.0);
    gl.uniform1f(uniforms.uHeadlightBoost, 0.0);
    applyPbrUnderglowUniforms(state, now, true, 0.35);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, textures.white1x1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, textures.pbrDetail || textures.white1x1);
    gl.uniform1i(uniforms.uDetailTex, 2);
    if (hasShadow) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, shadowTex);
      gl.uniform1i(uniforms.uShadowMap, 1);
      gl.uniform2f(uniforms.uShadowTexel, 1.0 / shadowSize, 1.0 / shadowSize);
      gl.uniform1f(uniforms.uShadowEnabled, 1.0);
    } else {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, textures.white1x1);
      gl.uniform1i(uniforms.uShadowMap, 1);
      gl.uniform1f(uniforms.uShadowEnabled, 0.0);
    }

    // Sleek Dark Wet Studio Showfloor + Architectural Garage Backdrop Wall
    drawMesh(meshes.quad, 0, 0, 0, 0, 0, 0, 56, 1, 56, [0.16, 0.20, 0.28], 0.38, 0.12, 0.90, [0, 0, 0], 2, textures.sidewalk, [8, 8]);
    drawMesh(meshes.box, 0, 3.8, -10.5, 0, 0, 0, 26, 8.2, 0.8, [0.14, 0.18, 0.28], 0.15, 0.65, 0.2, [0, 0, 0], 4, textures.facades[0], [3, 1]);
    drawMesh(meshes.box, 0, 6.2, -9.8, 0, 0, 0, 12.5, 0.32, 0.3, [1, 0.64, 0.12], 0, 0.2, 0, [1.4, 0.80, 0.14]);

    // 3D Rotating Turntable Pedestal Stage (surfaceKind=2 so neon bounce spills onto turntable deck!)
    drawMesh(meshes.tower, 0, 0.045, 0, 0, 0, 0, 7.6, 0.09, 7.6, [0.10, 0.14, 0.22], 0.72, 0.26, 0.6, [0.0, 0.24, 0.34], 2);
    drawMesh(meshes.tower, 0, 0.10, 0, 0, 0, 0, 7.15, 0.05, 7.15, [0.0, 0.88, 1.0], 0.2, 0.15, 0.9, [0.0, 0.95, 1.35]);
    drawMesh(meshes.tower, 0, 0.14, 0, 0, stageSpin, 0, 6.85, 0.12, 6.85, [0.18, 0.22, 0.30], 0.82, 0.22, 0.75, [0.02, 0.05, 0.09], 2);
    for (let s = 0; s < 4; s++) {
      const a = stageSpin + s * (Math.PI * 0.5);
      drawMesh(meshes.bevelBox, Math.sin(a) * 2.1, 0.202, Math.cos(a) * 2.1, 0, a, 0, 0.10, 0.02, 2.2, [0.95, 0.65, 0.12], 0.4, 0.2, 0.8, [0.65, 0.38, 0.06]);
    }
    drawMesh(meshes.tower, 0, 5.4, 0, 0, -stageSpin * 0.5, 0, 5.2, 0.12, 5.2, [0.16, 0.20, 0.28], 0.8, 0.2, 0.8, [0.10, 0.48, 0.62]);

    const previewCar = {
      x: 0, z: 0, angle: carAngle,
      groundY: 0.168,
      steer: Math.sin(now * 0.8) * 0.26,
      pitch: Math.sin(now * 7.5) * 0.003,
      roll: 0, wheelSpin: 0, carId: state.custom.carId
    };
    renderCar(previewCar, state.custom, true, now, isGarage ? "garage" : "menu", false);

    gl.useProgram(unlitProgram);
    gl.uniformMatrix4fv(unlitUniforms.uVP, false, vpMat);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    drawUnlit(meshes.quad, Math.sin(carAngle) * 7.2, 0.06, Math.cos(carAngle) * 7.2, 0, carAngle, 0, 7.6, 1, 11.2, [0.95, 0.90, 0.76, 0.20], meshes.glowWarm);
    drawUnlit(meshes.quad, -Math.sin(carAngle) * 3.8, 0.21, -Math.cos(carAngle) * 3.8, 0, carAngle, 0, 3.6, 1, 3.8, [1.0, 0.18, 0.24, 0.16], meshes.glowRed);
    drawUnlit(meshes.quad, Math.cos(stageSpin) * 4.8, 0.065, -Math.sin(stageSpin) * 4.8, 0, 0, 0, 6.2, 1, 6.2, [1.0, 0.62, 0.14, 0.15], meshes.glowWarm);
    drawUnlit(meshes.quad, 0, 0.05, 0, 0, 0, 0, 12.6, 1, 12.6, [0.0, 0.85, 1.0, 0.26], meshes.glowCyan);
    drawUnlit(meshes.quad, 0, 0.205, 0, 0, stageSpin, 0, 7.8, 1, 7.8, [0.0, 0.90, 1.0, 0.16], meshes.glowCyan);
    gl.enable(gl.CULL_FACE);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  function renderOverlay2D(state, now) {
    if (!fxCtx || !fxCanvas) return;
    const w = fxCanvas.width;
    const h = fxCanvas.height;
    fxCtx.clearRect(0, 0, w, h);

    const ovDyn = !!state.dynamicCycle && state.mode === "playing";
    const ovRain = ovDyn ? M.clamp(state.dynamicRain || 0, 0, 1) : (state.weather === "rain" ? 1.0 : 0.0);
    const ovSnow = ovDyn ? M.clamp(state.dynamicSnow || 0, 0, 1) : (state.weather === "snow" ? 1.0 : 0.0);
    const ovDay = ovDyn ? M.clamp(state.dynamicDaylight || 0, 0, 1) : (state.weather === "day_sunny" ? 1.0 : (state.weather === "sunset" ? 0.52 : 0.0));
    if (ovRain > 0.18 || ovSnow > 0.18) {
      fxCtx.save();
      fxCtx.globalAlpha = Math.max(ovRain, ovSnow);
      if (state.cameraMode === "cockpit" && state.player) {
        // Project 3D exterior windshield bounds into screen space so precipitation never enters the cabin interior!
        const pCar = state.player;
        const pAng = pCar.angle + (pCar.airSpin || 0);
        const fX = Math.sin(pAng), fZ = Math.cos(pAng);
        const rX = Math.cos(pAng), rZ = -Math.sin(pAng);
        const baseY = 0.45 + (pCar.groundY || 0) + (pCar.jumpY || 0);
        const projPt = (rxOff, yOff, fzOff) => {
          const wx = pCar.x + fX * fzOff + rX * rxOff;
          const wy = baseY + yOff;
          const wz = pCar.z + fZ * fzOff + rZ * rxOff;
          const cx = vpMat[0] * wx + vpMat[4] * wy + vpMat[8] * wz + vpMat[12];
          const cy = vpMat[1] * wx + vpMat[5] * wy + vpMat[9] * wz + vpMat[13];
          const cw = vpMat[3] * wx + vpMat[7] * wy + vpMat[11] * wz + vpMat[15];
          if (cw <= 0.05) return null;
          return [((cx / cw) * 0.5 + 0.5) * w, (0.5 - (cy / cw) * 0.5) * h];
        };
        const tl = projPt(-0.82, 1.04, 0.38);
        const tr = projPt(0.82, 1.04, 0.38);
        const br = projPt(0.84, 0.46, 0.74);
        const bl = projPt(-0.84, 0.46, 0.74);
        // Rear-view mirror housing box in upper-center windshield
        const mTL = projPt(-0.17, 1.04, 0.41);
        const mTR = projPt(0.17, 1.04, 0.41);
        const mBR = projPt(0.17, 0.92, 0.41);
        const mBL = projPt(-0.17, 0.92, 0.41);

        fxCtx.beginPath();
        if (tl && tr && br && bl) {
          fxCtx.moveTo(tl[0], tl[1]);
          fxCtx.lineTo(tr[0], tr[1]);
          fxCtx.lineTo(br[0], br[1]);
          fxCtx.lineTo(bl[0], bl[1]);
          fxCtx.closePath();
          if (mTL && mTR && mBR && mBL) {
            // Even-odd cutout so snow/rain doesn't render over the dikiz mirror
            fxCtx.moveTo(mTL[0], mTL[1]);
            fxCtx.lineTo(mBL[0], mBL[1]);
            fxCtx.lineTo(mBR[0], mBR[1]);
            fxCtx.lineTo(mTR[0], mTR[1]);
            fxCtx.closePath();
          }
          fxCtx.clip("evenodd");
        } else {
          fxCtx.rect(w * 0.14, h * 0.10, w * 0.72, h * 0.44);
          fxCtx.clip();
        }
      }
      const isRain = ovRain >= ovSnow;
      fxCtx.strokeStyle = isRain ? "rgba(180, 215, 255, 0.35)" : "rgba(240, 248, 255, 0.65)";
      fxCtx.fillStyle = "rgba(240, 248, 255, 0.65)";
      fxCtx.lineWidth = isRain ? 1.4 : 1;
      fxCtx.beginPath();
      for (let i = 0; i < weatherDrops.length; i++) {
        const d = weatherDrops[i];
        d.y -= d.speed * 0.03;
        if (d.y < 0) d.y = 24;
        const sx = ((d.x + 35) / 70) * w;
        const sy = ((24 - d.y) / 24) * h;
        if (isRain) {
          fxCtx.moveTo(sx, sy);
          fxCtx.lineTo(sx - 4, sy + 16);
        } else {
          const sxS = sx + Math.sin(now * 2 + i) * 6;
          fxCtx.moveTo(sxS + 2.2, sy);
          fxCtx.arc(sxS, sy, 2.2, 0, Math.PI * 2);
        }
      }
      if (isRain) fxCtx.stroke(); else fxCtx.fill();
      fxCtx.restore();
    }

    if (ovDay > 0.30 && state.cameraMode !== "sky" && state.mode !== "menu" && state.mode !== "garage") {
      fxCtx.save();
      const sx = w * 0.84, sy = h * 0.16;
      const sunR = Math.min(w, h) * 0.18;
      const sGrad = fxCtx.createRadialGradient(sx, sy, 4, sx, sy, sunR);
      if (ovDay > 0.72) {
        sGrad.addColorStop(0, "rgba(255, 250, 224, 0.42)");
        sGrad.addColorStop(0.35, "rgba(255, 232, 160, 0.16)");
        sGrad.addColorStop(1, "rgba(255, 220, 120, 0)");
      } else {
        sGrad.addColorStop(0, "rgba(255, 198, 110, 0.38)");
        sGrad.addColorStop(0.4, "rgba(255, 120, 68, 0.15)");
        sGrad.addColorStop(1, "rgba(255, 90, 60, 0)");
      }
      fxCtx.fillStyle = sGrad;
      fxCtx.beginPath();
      fxCtx.arc(sx, sy, sunR, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();
    }

    if (state.mode !== "playing" && state.mode !== "calibration") return;

    const speedKmh = state.player.speedKmh || 0;
    const slipAbs = Math.abs(state.player.slip || 0);
    const driftStreak = slipAbs > 0.34 && speedKmh > 46 ? M.clamp((slipAbs - 0.34) * 1.1, 0, 1) : 0;
    const speedStreak = speedKmh > 78 ? M.clamp((speedKmh - 78) / 135, 0, 1) : 0;
    if (state.nosActive || speedStreak > 0.04 || driftStreak > 0.08) {
      fxCtx.save();
      const photoMult = photosensitiveSafe ? 0.50 : 1.0;
      const baseAlpha = Math.min(0.28, (state.nosActive ? 0.28 : 0) + speedStreak * 0.18 + driftStreak * 0.14) * photoMult;
      fxCtx.strokeStyle = state.nosActive
        ? `rgba(0, 229, 255, ${baseAlpha})`
        : (driftStreak > speedStreak
          ? `rgba(255, 196, 120, ${baseAlpha})`
          : `rgba(255, 232, 185, ${baseAlpha})`);
      fxCtx.lineWidth = state.nosActive ? 2.2 : (1.2 + speedStreak * 0.9);
      const streakCount = 20;
      const rotSpeed = state.nosActive ? 5.2 : (2.2 + speedStreak * 2.4);
      const cx = w * 0.5, cy = h * 0.5;
      const minR = Math.min(w, h) * 0.34;
      const maxR = Math.max(w, h) * 0.72;
      fxCtx.beginPath();
      for (let i = 0; i < streakCount; i++) {
        const ang = (i / streakCount) * Math.PI * 2 + now * rotSpeed + Math.sin(i * 1.7) * 0.08;
        const phase = (now * (2.6 + speedStreak * 3.0) + i * 0.37) % 1.0;
        const r1 = M.lerp(minR, maxR * 0.72, phase * 0.55);
        const r2 = Math.min(maxR, r1 + (maxR - minR) * (0.34 + 0.36 * (state.nosActive ? 1 : speedStreak)));
        const cosA = Math.cos(ang), sinA = Math.sin(ang);
        fxCtx.moveTo(cx + cosA * r1, cy + sinA * r1);
        fxCtx.lineTo(cx + cosA * r2, cy + sinA * r2);
      }
      fxCtx.stroke();
      fxCtx.restore();
    }

    if (state.mode === "playing") {
      const flash = photosensitiveSafe ? (Math.sin(now * 6) > 0) : (Math.sin(now * 14) > 0);
      const baseYaw = (state.cameraMode === "chase" && state.camYaw !== undefined) ? state.camYaw : state.player.angle;
      const refYaw = baseYaw + (state.rearView ? Math.PI : 0);
      state.police.forEach(cop => {
        if (cop.wrecked > 0) return;
        const dx = cop.x - state.player.x;
        const dz = cop.z - state.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 22 || dist > 130) return;

        const relAngle = Math.atan2(dx, dz) - refYaw;
        const scrAng = -relAngle - Math.PI * 0.5;
        const ix = w * 0.5 + Math.cos(scrAng) * (w * 0.42);
        const iy = h * 0.5 + Math.sin(scrAng) * (h * 0.36);

        fxCtx.save();
        fxCtx.translate(ix, iy);
        fxCtx.save();
        fxCtx.rotate(scrAng);
        fxCtx.fillStyle = colorblindSafe ? (flash ? "#FFEA00" : "#00E5FF") : (flash ? "#FF2A54" : "#2979FF");
        fxCtx.strokeStyle = "#081022";
        fxCtx.lineWidth = 2.0;
        fxCtx.beginPath();
        fxCtx.moveTo(14, 0);
        fxCtx.lineTo(-9, -9);
        fxCtx.lineTo(-9, 9);
        fxCtx.closePath();
        fxCtx.fill();
        fxCtx.stroke();
        fxCtx.restore();
        if (colorblindSafe) {
          fxCtx.font = "900 10px sans-serif";
          fxCtx.textAlign = "center";
          fxCtx.fillStyle = "#FFFFFF";
          fxCtx.fillText("P", 0, 18);
        }
        fxCtx.restore();
      });

      // Nearest Oto Yıkama / Tamirhane edge indicator when damaged or high Heat
      if (damageState.damageLevel >= 0.45 || state.wantedLevel >= 3) {
        let bestBay = null, bestBayDist = 240;
        state.surprises.forEach(s => {
          if (!s.active || s.kind !== "carwash") return;
          const d = Math.hypot(s.x - state.player.x, s.z - state.player.z);
          if (d < bestBayDist) { bestBayDist = d; bestBay = s; }
        });
        if (bestBay && bestBayDist > 16) {
          const dx = bestBay.x - state.player.x;
          const dz = bestBay.z - state.player.z;
          const relAngle = Math.atan2(dx, dz) - refYaw;
          const scrAng = -relAngle - Math.PI * 0.5;
          const ix = w * 0.5 + Math.cos(scrAng) * (w * 0.39);
          const iy = h * 0.5 + Math.sin(scrAng) * (h * 0.33);
          fxCtx.save();
          fxCtx.translate(ix, iy);
          fxCtx.fillStyle = "#00E5FF";
          fxCtx.strokeStyle = "#081022";
          fxCtx.lineWidth = 2.5;
          fxCtx.beginPath();
          fxCtx.arc(0, 0, 8, 0, Math.PI * 2);
          fxCtx.fill();
          fxCtx.stroke();
          fxCtx.font = "bold 10px sans-serif";
          fxCtx.textAlign = "center";
          fxCtx.fillStyle = "#00E5FF";
          const washTag = state.lang === "en" ? "WASH" : (state.lang === "de" ? "WÄSCHE" : (state.lang === "ar" ? "غسيل" : "YIKAMA"));
          fxCtx.strokeText(`${washTag} ${Math.round(bestBayDist)}m`, 0, 19);
          fxCtx.fillText(`${washTag} ${Math.round(bestBayDist)}m`, 0, 19);
          fxCtx.restore();
        }
      }

      // Target Waypoint Direction Arrow + Action Badge + Distance (for Passenger / Delivery missions)
      const navTgt = state.passengerTarget || state.deliveryTarget;
      if (navTgt) {
        const dx = navTgt.x - state.player.x;
        const dz = navTgt.z - state.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 12) {
          const relAngle = Math.atan2(dx, dz) - refYaw;
          const scrAng = -relAngle - Math.PI * 0.5;
          const ix = w * 0.5 + Math.cos(scrAng) * (w * 0.36);
          const iy = h * 0.5 + Math.sin(scrAng) * (h * 0.30);
          const isPick = state.passengerTarget && state.passengerState === "pickup";
          const col = isPick ? "#00E5FF" : (state.passengerTarget ? "#FF9F1C" : "#10B981");
          const lg = state.lang || "tr";
          const tag = isPick
            ? (lg === "en" ? "PICKUP" : (lg === "de" ? "GAST" : (lg === "ar" ? "راكب" : "YOLCU")))
            : (state.passengerTarget
              ? (lg === "en" ? "DROP" : (lg === "de" ? "ZIEL" : (lg === "ar" ? "توصيل" : "BIRAK")))
              : (lg === "en" ? "CARGO" : (lg === "de" ? "FRACHT" : (lg === "ar" ? "شحن" : "KARGO"))));

          fxCtx.save();
          fxCtx.translate(ix, iy);
          fxCtx.save();
          fxCtx.rotate(scrAng);
          fxCtx.fillStyle = col;
          fxCtx.strokeStyle = "#081022";
          fxCtx.lineWidth = 2.5;
          fxCtx.beginPath();
          fxCtx.moveTo(19, 0);
          fxCtx.lineTo(-10, -11);
          fxCtx.lineTo(-5, 0);
          fxCtx.lineTo(-10, 11);
          fxCtx.closePath();
          fxCtx.fill();
          fxCtx.stroke();
          fxCtx.restore();

          fxCtx.font = "bold 11px sans-serif";
          fxCtx.textAlign = "center";
          fxCtx.fillStyle = col;
          fxCtx.strokeStyle = "rgba(8, 12, 24, 0.94)";
          fxCtx.lineWidth = 3.5;
          const distLabel = `${tag} • ${Math.round(dist)}m`;
          fxCtx.strokeText(distLabel, 0, 24);
          fxCtx.fillText(distLabel, 0, 24);
          fxCtx.restore();
        }
      }
    }

    if (state.cameraMode === "cockpit" && damageState.windshieldBroken > 0) {
      fxCtx.save();
      fxCtx.strokeStyle = damageState.windshieldBroken >= 2 ? "rgba(220, 240, 255, 0.58)" : "rgba(220, 240, 255, 0.35)";
      fxCtx.lineWidth = damageState.windshieldBroken >= 2 ? 2.0 : 1.3;
      const cx = w * 0.48, cy = h * 0.36;
      const rays = damageState.windshieldBroken >= 2 ? 14 : 7;
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2 + 0.3;
        const rLen = (damageState.windshieldBroken >= 2 ? 0.36 : 0.20) * Math.min(w, h);
        fxCtx.beginPath();
        fxCtx.moveTo(cx, cy);
        fxCtx.lineTo(cx + Math.cos(a) * rLen * 0.45, cy + Math.sin(a) * rLen * 0.45);
        fxCtx.lineTo(cx + Math.cos(a + 0.08) * rLen, cy + Math.sin(a + 0.08) * rLen);
        fxCtx.stroke();
      }
      fxCtx.restore();
    }

    if (state.pinDown > 0.05) {
      fxCtx.save();
      const grad = fxCtx.createRadialGradient(w * 0.5, h * 0.5, w * 0.25, w * 0.5, h * 0.5, w * 0.72);
      grad.addColorStop(0, "rgba(255,42,84,0)");
      grad.addColorStop(1, `rgba(255,42,84,${0.50 * state.pinDown})`);
      fxCtx.fillStyle = grad;
      fxCtx.fillRect(0, 0, w, h);

      fxCtx.strokeStyle = Math.sin(now * 16) > 0 ? "#FF2A54" : "#2979FF";
      fxCtx.lineWidth = 6;
      fxCtx.beginPath();
      fxCtx.arc(w * 0.5, h * 0.54, 54, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * state.pinDown);
      fxCtx.stroke();
      fxCtx.restore();
    }

    const tz = state.touchGizmo;
    if (tz && tz.active) {
      fxCtx.save();
      fxCtx.strokeStyle = "rgba(255, 255, 255, 0.22)";
      fxCtx.fillStyle = "rgba(0, 229, 255, 0.08)";
      fxCtx.lineWidth = 2;
      fxCtx.beginPath();
      fxCtx.arc(tz.anchorX, tz.anchorY, tz.maxRadius, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.stroke();

      // Subtle Gaz ▲ / Fren-Geri ▼ cues inside floating gizmo
      fxCtx.fillStyle = tz.throttle > 0.1 ? "rgba(16, 185, 129, 0.65)" : "rgba(255, 255, 255, 0.25)";
      fxCtx.font = "bold 9px sans-serif";
      fxCtx.textAlign = "center";
      fxCtx.fillText("▲ GAZ", tz.anchorX, tz.anchorY - tz.maxRadius + 13);
      fxCtx.fillStyle = tz.brakeRev ? "rgba(255, 159, 28, 0.72)" : "rgba(255, 255, 255, 0.22)";
      fxCtx.fillText("▼ FREN/R", tz.anchorX, tz.anchorY + tz.maxRadius - 7);

      if (Math.abs(tz.steer) > 0.04) {
        fxCtx.strokeStyle = tz.handbrake ? "rgba(255, 159, 28, 0.45)" : "rgba(0, 229, 255, 0.38)";
        fxCtx.lineWidth = 4;
        const startA = -Math.PI * 0.5;
        const endA = startA + tz.steer * 1.1;
        fxCtx.beginPath();
        fxCtx.arc(tz.anchorX, tz.anchorY, tz.maxRadius - 5, Math.min(startA, endA), Math.max(startA, endA));
        fxCtx.stroke();
      }

      fxCtx.fillStyle = tz.nos ? "rgba(0, 229, 255, 0.55)" : (tz.handbrake ? "rgba(255, 159, 28, 0.55)" : (tz.throttle > 0.1 ? "rgba(16, 185, 129, 0.45)" : "rgba(255, 255, 255, 0.35)"));
      fxCtx.beginPath();
      fxCtx.arc(tz.currX, tz.currY, 14, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();
    }

    // Floating Arcade Action Popups (BIG AIR +80, AIR DRIFT! +50 XP, KIL PAYI!)
    if (state.popups && state.popups.length > 0) {
      fxCtx.save();
      fxCtx.textAlign = "center";
      fxCtx.textBaseline = "middle";
      for (let i = 0; i < state.popups.length; i++) {
        const pop = state.popups[i];
        const age = 1 - Math.max(0, pop.life / pop.maxLife);
        const alpha = Math.min(1, pop.life * 2.2);
        const scale = 1.0 + Math.sin(Math.min(1, age * 4) * Math.PI) * 0.20;
        const px = w * 0.5 + (pop.offsetX || 0);
        const py = h * 0.38 - age * 52 - i * 26;
        fxCtx.save();
        fxCtx.translate(px, py);
        fxCtx.scale(scale, scale);
        fxCtx.globalAlpha = alpha;
        fxCtx.font = "900 22px sans-serif";
        fxCtx.lineWidth = 5;
        fxCtx.strokeStyle = "rgba(8, 12, 24, 0.88)";
        fxCtx.strokeText(pop.text, 0, 0);
        fxCtx.fillStyle = pop.color || "#FFEA00";
        fxCtx.fillText(pop.text, 0, 0);
        fxCtx.restore();
      }
      fxCtx.restore();
    }
  }

  function render(state, dt) {
    if (!gl) return;
    const now = performance.now() * 0.001;

    // Smooth Frame Pacing (toggle bloom/shadow cadence under load without reallocating FBOs mid-race!)
    const clampedDt = Math.min(0.1, Math.max(0.001, dt));
    slowFrameEma = slowFrameEma * 0.92 + clampedDt * 0.08;
    if (quality !== "low") {
      if (slowFrameEma > 0.025) {
        recoveryTimer = 0;
        if (bloomEnabled) { bloomEnabled = false; slowFrameEma = 0.017; }
        else if (shadowCadence < 2) { shadowCadence = 2; slowFrameEma = 0.017; }
        else if (postEnabled) { postEnabled = false; slowFrameEma = 0.017; }
      } else if (slowFrameEma < 0.0145) {
        recoveryTimer += clampedDt;
        if (recoveryTimer > 4.0) {
          recoveryTimer = 0;
          if (!postEnabled) { postEnabled = true; }
          else if (shadowCadence > 1) { shadowCadence = 1; }
          else if (!bloomEnabled) { bloomEnabled = true; }
        }
      } else {
        recoveryTimer = Math.max(0, recoveryTimer - clampedDt * 0.5);
      }
    }

    activeWeather = state.weather || "night";
    activeDaylight = (state.dynamicCycle && state.mode === "playing" && typeof state.dynamicDaylight === "number")
      ? M.clamp(state.dynamicDaylight, 0, 1)
      : ((activeWeather === "day_sunny" || activeWeather === "day") ? 1.0 : (activeWeather === "sunset" ? 0.52 : 0.0));
    activeHeadlightFlash = state.mode === "garage" ? 0 : (state.headlightFlash || 0);
    const usePost = postEnabled && postFBO && postProgram && meshes.fsQuad;
    const targetFbo = usePost ? postFBO : null;

    if (state.mode === "garage") {
      smoothMotionBlur = 0;
      smoothDriftBlur = 0;
      smoothCamRoll = 0;
      renderGarageOrMenu(state, now, true, targetFbo);
    } else {
      const speedNorm = M.clamp(state.player.speed / 36, 0, 1);
      smoothCamSpeedNorm = M.lerp(smoothCamSpeedNorm, speedNorm, Math.min(1, dt * 2.4));
      smoothNosCam = M.lerp(smoothNosCam, state.nosActive ? 1 : 0, Math.min(1, dt * 3.5));

      const slipVal = state.player.slip || 0;
      const driftIntensity = M.clamp((Math.abs(slipVal) - 0.14) / 0.92, 0, 1) * M.clamp((state.player.speedKmh || 0) / 50, 0, 1);
      const targetBlur = state.mode === "playing"
        ? M.clamp(Math.max(0, speedNorm - 0.36) * 1.18 + (state.nosActive ? 0.55 : 0) + driftIntensity * 0.45, 0, 1)
        : 0;
      smoothMotionBlur = M.lerp(smoothMotionBlur, targetBlur, Math.min(1, dt * 6.5));
      smoothDriftBlur = M.lerp(smoothDriftBlur, state.mode === "playing" ? driftIntensity * Math.sign(slipVal || 1) : 0, Math.min(1, dt * 7.0));

      const camMode = state.cameraMode || "chase";
      const shakeScale = reduceShake ? 0.18 : 1.0;
      const impactShake = (state.camShake || 0) * 0.45;
      const speedVib = state.mode === "playing" ? (Math.max(0, speedNorm - 0.42) * 0.11 + (state.nosActive ? 0.08 : 0)) : 0;
      const driftVib = state.mode === "playing" ? (driftIntensity * 0.095) : 0;
      const sx = ((Math.random() - 0.5) * impactShake + Math.sin(now * 37.0) * speedVib + Math.sin(now * 53.0) * driftVib) * shakeScale;
      const sy = ((Math.random() - 0.5) * impactShake + Math.cos(now * 43.0) * speedVib * 0.8 + Math.cos(now * 61.0) * driftVib * 0.7) * shakeScale;

      const targetRoll = (state.mode === "playing" && !reduceShake && camMode !== "sky")
        ? M.clamp((state.player.roll || 0) * (camMode === "cockpit" ? 0.35 : 0.65) + driftIntensity * Math.sign(slipVal || 1) * (camMode === "cockpit" ? 0.025 : 0.045), -0.075, 0.075)
        : 0;
      smoothCamRoll = M.lerp(smoothCamRoll, targetRoll, Math.min(1, dt * 7.5));

      const fwdX = Math.sin(state.player.angle);
      const fwdZ = Math.cos(state.player.angle);
      const rightX = Math.cos(state.player.angle);
      const rightZ = -Math.sin(state.player.angle);

      let fov = 0.60 + smoothCamSpeedNorm * 0.34 + smoothNosCam * 0.08 + driftIntensity * 0.045;
      let desiredCam;
      let desiredTgt;
      let camSmooth = Math.min(1, dt * 8.5);
      let snapCut = false;

      if (state.photoMode) {
        const pc = state.photoCam || { yaw: 0.54, pitch: 0.12, dist: 6.2, panY: 0.0 };
        const pYaw = (state.player.angle || 0) + (pc.yaw || 0);
        const pPitch = M.clamp(pc.pitch || 0.12, -0.08, 1.25);
        const pDist = M.clamp(pc.dist || 6.2, 2.8, 16.0);
        const gY = (state.player.groundY || 0) + (state.player.jumpY || 0);
        fov = 0.64;
        smoothMotionBlur = 0;
        smoothDriftBlur = 0;
        smoothCamRoll = 0;
        desiredCam = [
          state.player.x + Math.sin(pYaw) * Math.cos(pPitch) * pDist,
          gY + 0.92 + Math.sin(pPitch) * pDist + (pc.panY || 0),
          state.player.z + Math.cos(pYaw) * Math.cos(pPitch) * pDist
        ];
        desiredTgt = [
          state.player.x,
          gY + 0.88 + (pc.panY || 0) * 0.5,
          state.player.z
        ];
        camSmooth = Math.min(1, dt * 14.0);
      } else if (state.mode === "menu") {
        // Live Istanbul Bosphorus Bridge Police Chase Cinematic Director (4 rotating trailer shots)
        const cutElapsed = state.elapsed || 0;
        const cutIdx = Math.floor(cutElapsed / 4.8) % 4;
        const cutLocal = (cutElapsed % 4.8) / 4.8;
        if (cutIdx !== lastMenuCut) {
          lastMenuCut = cutIdx;
          snapCut = true;
        }
        const gY = state.player.groundY || 0;
        const orbitNudge = M.clamp(state.previewOrbit || 0, -0.55, 0.55);
        const dirAng = state.player.angle + orbitNudge * 0.45;
        const mFwdX = Math.sin(dirAng), mFwdZ = Math.cos(dirAng);
        const mRightX = Math.cos(dirAng), mRightZ = -Math.sin(dirAng);

        if (cutIdx === 0) {
          // Cut 0: Heroic low-angle pursuit behind player showing customized car, Bosphorus bridge towers & flashing Turkish police behind
          fov = 0.72 + smoothNosCam * 0.06;
          const sideSway = 2.6 - cutLocal * 1.4;
          desiredCam = [
            state.player.x - mFwdX * 10.5 + mRightX * sideSway,
            gY + 2.55 + cutLocal * 0.55,
            state.player.z - mFwdZ * 10.5 + mRightZ * sideSway
          ];
          desiredTgt = [
            state.player.x + mFwdX * 8.0,
            gY + 1.05,
            state.player.z + mFwdZ * 8.0
          ];
        } else if (cutIdx === 1) {
          // Cut 1: Front 3/4 Action Tracking Shot — looking back at player's grille/headlights with 3 Turkish police cruisers chasing right behind!
          fov = 0.68;
          const sweepX = -5.6 + cutLocal * 2.2;
          desiredCam = [
            state.player.x + mFwdX * 12.2 + mRightX * sweepX,
            gY + 2.45,
            state.player.z + mFwdZ * 12.2 + mRightZ * sweepX
          ];
          desiredTgt = [
            state.player.x - mFwdX * 4.2,
            gY + 0.95,
            state.player.z - mFwdZ * 4.2
          ];
        } else if (cutIdx === 2) {
          // Cut 2: Bosphorus Strait Side Helicopter Sweep across bridge deck, cables & ferries
          fov = 0.66;
          desiredCam = [
            state.player.x - mFwdX * 4.5 + mRightX * 16.5,
            gY + 9.2 + Math.sin(cutLocal * Math.PI) * 2.0,
            state.player.z - mFwdZ * 4.5 + mRightZ * 16.5
          ];
          desiredTgt = [
            state.player.x - mFwdX * 3.0,
            gY + 1.1,
            state.player.z - mFwdZ * 3.0
          ];
        } else {
          // Cut 3: Tight Police Hood Chase framing NOS flames, tire smoke & flashing siren bars
          fov = 0.78 + smoothNosCam * 0.06;
          desiredCam = [
            state.player.x - mFwdX * 7.4 - mRightX * (1.8 - cutLocal * 2.6),
            gY + 1.78,
            state.player.z - mFwdZ * 7.4 - mRightZ * (1.8 - cutLocal * 2.6)
          ];
          desiredTgt = [
            state.player.x + mFwdX * 11.0,
            gY + 1.0,
            state.player.z + mFwdZ * 11.0
          ];
        }
        camSmooth = snapCut ? 1.0 : Math.min(1, dt * 6.5);
      } else if (camMode === "hood") {
        // Hood / Bonnet Action Camera: low cowl mount over the painted hood with wide unobstructed forward road sightline!
        const aspect = canvas.width / Math.max(1, canvas.height);
        const isPortrait = aspect < 0.95;
        fov = (isPortrait ? 1.06 : 0.90) + smoothCamSpeedNorm * 0.14 + smoothNosCam * 0.06 + driftIntensity * 0.03;
        const gY = (state.player.groundY || 0) + (state.player.jumpY || 0);
        if (state.rearView) {
          desiredCam = [
            state.player.x - fwdX * 1.15 + sx * 0.24,
            1.42 + gY + sy * 0.24,
            state.player.z - fwdZ * 1.15
          ];
          desiredTgt = [
            state.player.x - fwdX * 26.0,
            1.05 + gY,
            state.player.z - fwdZ * 26.0
          ];
        } else {
          desiredCam = [
            state.player.x + fwdX * 0.56 + sx * 0.24,
            1.24 + gY + sy * 0.24,
            state.player.z + fwdZ * 0.56
          ];
          desiredTgt = [
            state.player.x + fwdX * 28.0,
            0.88 + gY,
            state.player.z + fwdZ * 28.0
          ];
        }
        camSmooth = 1.0;
      } else if (camMode === "sky") {
        // Wide Elevated Street Pursuit Camera (~13.5-20m altitude, rear-offset): great forward visibility + wide flanking view!
        const yaw = state.camYaw !== undefined ? state.camYaw : state.player.angle;
        const camFwdX = Math.sin(yaw), camFwdZ = Math.cos(yaw);
        fov = 0.72 + smoothCamSpeedNorm * 0.14 + smoothNosCam * 0.05;
        const skyH = 13.5 + smoothCamSpeedNorm * 6.5 + smoothNosCam * 2.0 + (state.player.groundY || 0);
        const skyBack = 17.5 + smoothCamSpeedNorm * 3.5;
        const leadX = M.clamp((state.player.vx || 0) * 0.24, -9.0, 9.0);
        const leadZ = M.clamp((state.player.vz || 0) * 0.24, -9.0, 9.0);
        if (state.rearView) {
          desiredCam = [
            state.player.x + camFwdX * skyBack + sx,
            skyH + sy,
            state.player.z + camFwdZ * skyBack
          ];
          desiredTgt = [
            state.player.x - camFwdX * 15.5,
            1.1 + (state.player.groundY || 0),
            state.player.z - camFwdZ * 15.5
          ];
          camSmooth = Math.min(1, dt * 14.0);
        } else {
          desiredCam = [
            state.player.x - camFwdX * skyBack + leadX * 0.22 + sx,
            skyH + sy,
            state.player.z - camFwdZ * skyBack + leadZ * 0.22
          ];
          desiredTgt = [
            state.player.x + camFwdX * 16.0 + leadX * 0.45,
            1.2 + (state.player.groundY || 0),
            state.player.z + camFwdZ * 16.0 + leadZ * 0.45
          ];
          camSmooth = Math.min(1, dt * 7.2);
        }
      } else if (camMode === "cockpit") {
        // Inside Tofaş/Egea Cabin: wide panoramic view showing Dikiz mirror, BOTH side mirrors, hood edge & long road ahead!
        const aspect = canvas.width / Math.max(1, canvas.height);
        const isPortrait = aspect < 0.95;
        fov = (isPortrait ? 1.24 : 1.06) + smoothCamSpeedNorm * 0.07 + smoothNosCam * 0.05;
        const seatBack = isPortrait ? -0.30 : -0.24;
        const seatY = (isPortrait ? 1.28 : 1.24) + (state.player.groundY || 0) + (state.player.jumpY || 0);
        const latOff = isPortrait ? 0.21 : 0.25;
        if (state.rearView) {
          desiredCam = [
            state.player.x - fwdX * 0.9 + sx * 0.22,
            seatY + 0.14 + sy * 0.22,
            state.player.z - fwdZ * 0.9
          ];
          desiredTgt = [
            state.player.x - fwdX * 24.0,
            seatY - 0.12,
            state.player.z - fwdZ * 24.0
          ];
        } else {
          desiredCam = [
            state.player.x + fwdX * seatBack - rightX * latOff + sx * 0.22,
            seatY + sy * 0.22,
            state.player.z + fwdZ * seatBack - rightZ * latOff
          ];
          desiredTgt = [
            state.player.x + fwdX * 24.0 - rightX * (latOff * 0.65),
            seatY - (isPortrait ? 0.06 : 0.04),
            state.player.z + fwdZ * 24.0 - rightZ * (latOff * 0.65)
          ];
        }
        camSmooth = 1.0;
      } else {
        // Dynamic Screen-Filling Speed Camera: tight & intimate when slow, smoothly widens FOV & pulls back at high speed!
        const aspect = canvas.width / Math.max(1, canvas.height);
        const isPortrait = aspect < 0.95;
        const yaw = state.camYaw !== undefined ? state.camYaw : state.player.angle;
        const camFwdX = Math.sin(yaw), camFwdZ = Math.cos(yaw);
        const speedEase = Math.pow(smoothCamSpeedNorm, 0.92);
        const baseFov = isPortrait ? 0.64 : 0.58;
        fov = M.clamp(baseFov + speedEase * 0.34 + smoothNosCam * 0.075 + driftIntensity * 0.04, 0.56, 1.08);
        const camHeight = (isPortrait ? 2.65 : 2.38) + speedEase * 1.48 + smoothNosCam * 0.30 + (state.player.groundY || 0);
        const camBack = (isPortrait ? 7.20 : 6.45) + speedEase * 4.85 + smoothNosCam * 1.15 + driftIntensity * 0.45;
        const leadX = M.clamp((state.player.vx || 0) * (0.14 + speedEase * 0.09), -8.5, 8.5);
        const leadZ = M.clamp((state.player.vz || 0) * (0.14 + speedEase * 0.09), -8.5, 8.5);
        if (state.rearView) {
          desiredCam = [
            state.player.x + camFwdX * (6.8 + speedEase * 2.2) + sx,
            (isPortrait ? 2.75 : 2.55) + speedEase * 0.75 + (state.player.groundY || 0) + sy,
            state.player.z + camFwdZ * (6.8 + speedEase * 2.2)
          ];
          desiredTgt = [
            state.player.x - camFwdX * 18.0,
            1.28 + (state.player.groundY || 0),
            state.player.z - camFwdZ * 18.0
          ];
          camSmooth = Math.min(1, dt * 15.0);
        } else {
          desiredCam = [
            state.player.x - camFwdX * camBack + leadX * 0.20 + sx,
            camHeight + sy,
            state.player.z - camFwdZ * camBack + leadZ * 0.20
          ];
          desiredTgt = [
            state.player.x + camFwdX * (13.0 + speedEase * 11.5) + leadX * 0.45,
            1.25 + speedEase * 0.28 + (state.player.groundY || 0),
            state.player.z + camFwdZ * (13.0 + speedEase * 11.5) + leadZ * 0.45
          ];
        }
      }

      // Safeguard: keep camera out of building interiors without rocketing low chase cameras onto roofs!
      if (camMode !== "cockpit" && camMode !== "hood" && worldRenderData.buildings) {
        const isElevated = camMode === "sky";
        const pad = isElevated ? 3.5 : 0.7;
        const camBlds = (worldRenderData.spatial && worldRenderData.spatial.buildings)
          ? worldRenderData.spatial.buildings.queryRadius(desiredCam[0], desiredCam[2], 32, _qResB)
          : worldRenderData.buildings;
        for (let i = 0; i < camBlds.length; i++) {
          const b = camBlds[i];
          if (Math.abs(desiredCam[0] - b.cx) < b.w * 0.5 + pad && Math.abs(desiredCam[2] - b.cz) < b.d * 0.5 + pad) {
            if (isElevated) {
              if (desiredCam[1] < b.h + 6.0) desiredCam[1] = b.h + 6.0;
            } else if (desiredCam[1] < b.h + 0.5) {
              desiredCam[0] = M.lerp(desiredCam[0], state.player.x, 0.48);
              desiredCam[2] = M.lerp(desiredCam[2], state.player.z, 0.48);
            }
          }
        }
      }

      smoothCamPos[0] = M.lerp(smoothCamPos[0], desiredCam[0], camSmooth);
      smoothCamPos[1] = M.lerp(smoothCamPos[1], desiredCam[1], camSmooth);
      smoothCamPos[2] = M.lerp(smoothCamPos[2], desiredCam[2], camSmooth);
      smoothCamTarget[0] = M.lerp(smoothCamTarget[0], desiredTgt[0], camSmooth);
      smoothCamTarget[1] = M.lerp(smoothCamTarget[1], desiredTgt[1], camSmooth);
      smoothCamTarget[2] = M.lerp(smoothCamTarget[2], desiredTgt[2], camSmooth);

      state.camPos = [smoothCamPos[0], smoothCamPos[1], smoothCamPos[2]];

      M.mat4Perspective(fov, canvas.width / Math.max(1, canvas.height), (camMode === "cockpit" || camMode === "hood") ? 0.12 : 0.55, camMode === "sky" ? 820 : 760, projMat);
      let camUp = [0, 1, 0];
      if (Math.abs(smoothCamRoll) > 0.002) {
        const fdx = smoothCamTarget[0] - smoothCamPos[0];
        const fdz = smoothCamTarget[2] - smoothCamPos[2];
        const flen = Math.hypot(fdx, fdz) || 1;
        const rx = -fdz / flen, rz = fdx / flen;
        const sr = Math.sin(smoothCamRoll), cr = Math.cos(smoothCamRoll);
        camUp = [rx * sr, cr, rz * sr];
      }
      M.mat4LookAt(smoothCamPos, smoothCamTarget, camUp, viewMat);
      M.mat4Multiply(projMat, viewMat, vpMat);

      renderWorld(state, now, targetFbo);
    }

    // Modül C: Quarter-Res Multi-Pass HDR Bloom + SahinCinematicShader Post-Processing
    if (usePost) {
      smoothNosAmount = M.lerp(smoothNosAmount, state.nosActive ? 1.0 : 0.0, Math.min(1, dt * 8));
      const hb = state.pinDown > 0.1 ? (Math.sin(now * 14) * 0.5 + 0.5) * state.pinDown : 0.0;

      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.bindVertexArray(meshes.fsQuad.vao);

      const useBloom = bloomEnabled && bloomFBO1 && bloomFBO2 && bloomExtractProgram && bloomBlurProgram;
      if (useBloom) {
        // 1. Extract bright emissive & specular highlights into quarter-res bloomFBO1
        gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFBO1);
        gl.viewport(0, 0, bloomW, bloomH);
        gl.useProgram(bloomExtractProgram);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, postColorTex);
        gl.uniform1i(bloomExtractUniforms.tDiffuse, 0);
        gl.uniform1f(bloomExtractUniforms.uThreshold, 0.68);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        // 2. Separable Horizontal + Vertical Gaussian Blur
        gl.useProgram(bloomBlurProgram);
        gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFBO2);
        gl.bindTexture(gl.TEXTURE_2D, bloomTex1);
        gl.uniform1i(bloomBlurUniforms.tTex, 0);
        gl.uniform2f(bloomBlurUniforms.uTexelDir, 1.4 / bloomW, 0.0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFBO1);
        gl.bindTexture(gl.TEXTURE_2D, bloomTex2);
        gl.uniform2f(bloomBlurUniforms.uTexelDir, 0.0, 1.4 / bloomH);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      // 3. Final Composite onto screen
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);

      gl.useProgram(postProgram);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, postColorTex);
      gl.uniform1i(postUniforms.tDiffuse, 0);
      if (useBloom) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, bloomTex1);
        gl.uniform1i(postUniforms.tBloom, 1);
        gl.uniform1f(postUniforms.uBloomStrength, 0.58);
      } else {
        gl.uniform1i(postUniforms.tBloom, 0);
        gl.uniform1f(postUniforms.uBloomStrength, 0.0);
      }
      gl.uniform1f(postUniforms.uNosAmount, state.photoMode ? 0.0 : smoothNosAmount);
      gl.uniform1f(postUniforms.uVignette, state.photoMode ? (state.photoVignette !== undefined ? state.photoVignette : 0.34) : 0.34);
      gl.uniform1f(postUniforms.uHeartbeat, state.photoMode ? 0.0 : hb);
      gl.uniform1f(postUniforms.uRetroMode, retroMode ? 1.0 : 0.0);
      gl.uniform1f(postUniforms.uMotionBlur, state.photoMode ? 0.0 : smoothMotionBlur);
      gl.uniform1f(postUniforms.uDriftAmount, state.photoMode ? 0.0 : smoothDriftBlur);
      gl.uniform1f(postUniforms.uSpeedNorm, state.photoMode ? 0.0 : smoothCamSpeedNorm);
      gl.uniform1f(postUniforms.uTime, now);
      gl.uniform1f(postUniforms.uPhotoSafe, photosensitiveSafe ? 1.0 : 0.0);
      gl.uniform1f(postUniforms.uDaylight, activeDaylight);
      const filterMap = { none: 0, neon_noir: 1, golden_hour: 2, retro_vhs: 3, bw_chrome: 4, cyber_teal: 5 };
      const fVal = state.photoMode ? (filterMap[state.photoFilter] || 0) : 0;
      gl.uniform1f(postUniforms.uPhotoFilter, fVal);
      gl.uniform1f(postUniforms.uPhotoBrightness, state.photoMode ? (state.photoBrightness || 1.0) : 1.0);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, textures.white1x1);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures.white1x1);

      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
    }

    renderOverlay2D(state, now);
  }

  function resetCamera(player, yaw) {
    if (!player) return;
    const y = yaw !== undefined ? yaw : (player.angle || 0);
    const fx = Math.sin(y), fz = Math.cos(y);
    lastMenuCut = -1;
    smoothCamSpeedNorm = 0;
    smoothNosCam = 0;
    smoothCamPos = [player.x - fx * 9.0, 3.25 + (player.groundY || 0), player.z - fz * 9.0];
    smoothCamTarget = [player.x + fx * 16.5, 1.45 + (player.groundY || 0), player.z + fz * 16.5];
  }

  function addSkidWithY(x, z, angle, width = 0.44, alpha = 0.84, isFlame = false, y = 0) {
    const slot = skidRing[skidHead];
    if (slot) {
      slot.x = x; slot.z = z; slot.angle = angle; slot.w = width;
      slot.alpha = alpha; slot.flame = !!isFlame; slot.y = y || 0;
    } else {
      skidRing[skidHead] = { x, z, angle, w: width, alpha, flame: !!isFlame, y: y || 0 };
    }
    skidHead = (skidHead + 1) % MAX_SKIDS;
    if (skidCount < MAX_SKIDS) skidCount++;
  }

  return {
    init, resize, setQuality, setAccessibility, buildWorld, resetCamera,
    addSkid: addSkidWithY, addParticle, addDebrisBurst, spawnImpactDebris,
    applyPlayerImpact, extinguishFire, setDamageLevel, fieldPatchPlayer, repairPlayer, getDamageState,
    render
  };
})();
