// Procedural Web Audio API Engine, Gear-Matched Tofaş Carburetor DSP, Multi-Band Tires, Crash/Glass & Spatial Police Sirens
window.AudioEngine = (() => {
  let ctx = null;
  let masterComp = null;
  let masterGain = null;
  let buses = {};
  let noiseBuf = null;
  let unlocked = false;
  let paused = false;

  // Multi-layer 4-Cylinder Combustion, Induction, Gearbox & Turbo Synth nodes
  let engSubOsc = null;
  let engOsc1 = null;
  let engOscDet = null;
  let engOsc2 = null;
  let engOsc3 = null;
  let engLopeOsc = null;
  let engLopeGain = null;
  let engIntakeNode = null;
  let engIntakeFilter = null;
  let engIntakeGain = null;
  let engTurboOsc = null;
  let engTurboGain = null;
  let gearOsc = null;
  let gearFilter = null;
  let gearGain = null;
  let engFilter = null;
  let engMidFormant = null;
  let engBodyShelf = null;
  let engGain = null;

  // 3D Urban Canyon & Tunnel Reverb Bus
  let streetConvolver = null;
  let streetVerbGain = null;

  // Dual-band Tire + Surface + Rim-Scrape nodes
  let tireNoiseNode = null;
  let tireFilter1 = null;
  let tireFilter2 = null;
  let tireLfo = null;
  let tireGain = null;
  let surfFilter = null;
  let surfGain = null;

  // Procedural sample-free continuous DSP state
  let engineSampleNode = null;
  let engineSampleGain = null;
  let screechSampleNode = null;
  let screechSampleGain = null;
  let fireNode = null;
  let fireGain = null;
  let fireBurning = false;

  // Spatial Dual-Oscillator Turkish Police Siren
  let sirenOsc = null;
  let sirenOsc2 = null;
  let sirenDistLp = null;
  let sirenGain = null;
  let sirenPan = null;

  const STATION_KEYS = ["arabesk", "turkpop", "turku"];
  const STATION_NAMES = [
    "94.8 ARABESK FM",
    "100.2 TÜRKÇE POP",
    "91.6 TÜRKÜ RADYO"
  ];

  let settings = {
    masterMuted: false,
    masterVol: 1.0,
    musicVol: 0.65,
    engineVol: 0.75,
    sfxVol: 0.85,
    policeVol: 0.8,
    ambienceVol: 0.6,
    audioFocus: "balanced", // balanced | engine | music | police | sfx
    culturalAmbience: true,
    radioStation: "arabesk", // arabesk | turkpop | turku | off
    menuRadioEnabled: false
  };

  let radioOn = true;
  let externalRadioActive = false;
  let currentStation = 0; // 0..2 matching STATION_KEYS
  let duckUntil = 0;
  let lastMusicStep = -1;
  let musicClock = 0;
  let lastTensionStep = -1;
  let tensionClock = 0;
  let araGazTimer = 0;
  let hitStopTimer = 0;
  let shiftDipTimer = 0;
  let revSpikeTimer = 0;
  let rpmSmooth = 0.16;
  let lastCulturalTime = 0;
  let lastScrapeTime = 0;
  let lastDecelPopTime = 0;
  let lastMisfireTime = 0;
  let lastLimiterTime = 0;
  let lastWhooshTime = 0;
  let activeLang = "tr";

  function setLanguage(lang) {
    activeLang = (lang === "en" || lang === "de" || lang === "ar") ? lang : "tr";
  }
  let prevGear = "N";
  let prevThrottle = false;
  let currentMode = "menu";
  let currentCity = "ankara";
  let currentWanted = 1;
  let currentPacing = "BIRIKIM";
  let currentPinDown = 0;
  let carProfile = "sahin";
  let turboLevel = 0;
  let exhaustPack = "stock"; // stock | abart | turbo_pop | straight_pipe | popcorn_fire
  let aiCustomProfile = null;
  let lastPreviewTime = -10;

  const EXHAUST_PACKS = {
    stock:         { pitchMul: 1.00, volMul: 0.92, cutoffAdd: 0,    crackAdd: 0, popGain: 0.78, turboBoost: 0.0,  lopeMul: 1.00, flutterCount: 3, spoolFreqHz: 2450, pipeRaspQ: 1.35, flameLenMul: 0.85, crackDecay: 0.082, whooshGain: 0.25 },
    abart:         { pitchMul: 0.87, volMul: 1.24, cutoffAdd: 520,  crackAdd: 1, popGain: 1.18, turboBoost: 0.25, lopeMul: 1.45, flutterCount: 3, spoolFreqHz: 2650, pipeRaspQ: 1.90, flameLenMul: 1.12, crackDecay: 0.095, whooshGain: 0.45 },
    turbo_pop:     { pitchMul: 1.04, volMul: 1.18, cutoffAdd: 780,  crackAdd: 2, popGain: 1.32, turboBoost: 1.25, lopeMul: 1.15, flutterCount: 4, spoolFreqHz: 3150, pipeRaspQ: 2.35, flameLenMul: 1.45, crackDecay: 0.105, whooshGain: 0.72 },
    straight_pipe: { pitchMul: 0.92, volMul: 1.38, cutoffAdd: 1080, crackAdd: 3, popGain: 1.42, turboBoost: 0.65, lopeMul: 1.65, flutterCount: 4, spoolFreqHz: 2900, pipeRaspQ: 3.10, flameLenMul: 1.62, crackDecay: 0.112, whooshGain: 0.88 },
    popcorn_fire:  { pitchMul: 0.85, volMul: 1.46, cutoffAdd: 1420, crackAdd: 4, popGain: 1.56, turboBoost: 1.85, lopeMul: 1.95, flutterCount: 5, spoolFreqHz: 3450, pipeRaspQ: 3.60, flameLenMul: 2.00, crackDecay: 0.128, whooshGain: 1.22 }
  };

  function clampNum(v, lo, hi, fallback) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(lo, Math.min(hi, n));
  }

  function getActiveExhaustSpec() {
    const base = EXHAUST_PACKS[exhaustPack] || EXHAUST_PACKS.stock;
    if (!aiCustomProfile) return { ...base, isAi: false };
    return {
      pitchMul: clampNum(aiCustomProfile.pitchMul, 0.72, 1.38, base.pitchMul),
      volMul: clampNum(aiCustomProfile.volMul, 0.85, 1.48, base.volMul),
      cutoffAdd: clampNum(aiCustomProfile.cutoffAdd, -180, 1600, base.cutoffAdd),
      crackAdd: Math.round(clampNum(aiCustomProfile.crackAdd, 0, 6, base.crackAdd)),
      popGain: clampNum(aiCustomProfile.popGain, 0.50, 1.65, base.popGain),
      turboBoost: clampNum(aiCustomProfile.turboBoost, 0.60, 2.15, base.turboBoost),
      lopeMul: clampNum(aiCustomProfile.lopeMul, 0.80, 2.30, base.lopeMul),
      flutterCount: Math.round(clampNum(aiCustomProfile.flutterCount, 2, 7, base.flutterCount)),
      spoolFreqHz: clampNum(aiCustomProfile.spoolFreqHz, 1700, 5200, base.spoolFreqHz),
      pipeRaspQ: clampNum(aiCustomProfile.pipeRaspQ, 1.0, 5.2, base.pipeRaspQ),
      flameLenMul: clampNum(aiCustomProfile.flameLenMul, 0.75, 2.20, base.flameLenMul),
      crackDecay: clampNum(aiCustomProfile.crackDecay, 0.055, 0.175, base.crackDecay),
      whooshGain: clampNum(aiCustomProfile.whooshGain, 0.25, 1.45, base.whooshGain),
      displayName: String(aiCustomProfile.displayName || "AI Custom"),
      isAi: true
    };
  }

  function getExhaustPackSpec() {
    return getActiveExhaustSpec();
  }

  function setExhaustPack(pack) {
    if (pack && EXHAUST_PACKS[pack]) exhaustPack = pack;
    else exhaustPack = "stock";
  }

  function applyAiAcousticProfile(profile) {
    if (!profile || typeof profile !== "object") return getActiveExhaustSpec();
    aiCustomProfile = {
      displayName: String(profile.displayName || "AI Custom").slice(0, 36),
      tunerNote: String(profile.tunerNote || "").slice(0, 140),
      pitchMul: clampNum(profile.pitchMul, 0.72, 1.38, 0.90),
      volMul: clampNum(profile.volMul, 0.85, 1.48, 1.32),
      cutoffAdd: clampNum(profile.cutoffAdd, -180, 1600, 1150),
      crackAdd: Math.round(clampNum(profile.crackAdd, 0, 6, 4)),
      popGain: clampNum(profile.popGain, 0.50, 1.65, 1.48),
      turboBoost: clampNum(profile.turboBoost, 0.60, 2.15, 1.75),
      lopeMul: clampNum(profile.lopeMul, 0.80, 2.30, 1.70),
      flutterCount: Math.round(clampNum(profile.flutterCount, 2, 7, 5)),
      spoolFreqHz: clampNum(profile.spoolFreqHz, 1700, 5200, 3350),
      pipeRaspQ: clampNum(profile.pipeRaspQ, 1.0, 5.2, 3.2),
      flameLenMul: clampNum(profile.flameLenMul, 0.75, 2.20, 1.85),
      crackDecay: clampNum(profile.crackDecay, 0.055, 0.175, 0.12),
      whooshGain: clampNum(profile.whooshGain, 0.25, 1.45, 1.10)
    };
    return getActiveExhaustSpec();
  }

  function clearAiAcousticProfile() {
    aiCustomProfile = null;
    return getActiveExhaustSpec();
  }

  // Preloaded & RMS-trimmed real car MP3 audio buffers
  const AUDIO_BASE_URL = "https://appassets.androidplatform.net/assets/audio/";
  const SAMPLE_SPECS = {
    stop_screech_rev: { file: "car_stop_screech_rev.mp3", loop: true },
    start_drive_away: { file: "car_start_drive_away.mp3", loop: false },
    engine_revving:   { file: "car_engine_revving.mp3", loop: false },
    motor_revving:    { file: "car_motor_revving.mp3", loop: true },
    crash_1:          { file: "car_crash_1.mp3", loop: false },
    crash_2:          { file: "car_crash_2.mp3", loop: false }
  };
  const SAMPLE_ALIASES = {
    rev_up: "engine_revving",
    ara_gaz: "engine_revving",
    race_start: "start_drive_away",
    ignition: "start_drive_away",
    brake_screech: "stop_screech_rev",
    crash_heavy: "crash_2",
    crash_light: "crash_1"
  };
  const sounds = {};
  const sampleMeta = {};
  let samplesLoadingStarted = false;
  let engineSampleFilter = null;
  let screechSampleFilter = null;
  let crashAlternate = 0;
  let prevSpeedKmh = 0;
  let prevBraking = false;
  let lastLaunchSampleTime = -10;
  let lastBrakeScreechTime = -10;
  let lastSmartAraGazTime = -10;

  let popCrackBuffers = null;
  const cachedSatCurves = {};

  function makeSaturationCurve(drive = 2.0) {
    const key = Math.round(drive * 10);
    if (cachedSatCurves[key]) return cachedSatCurves[key];
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      curve[i] = Math.tanh(x * drive + 0.14 * x * x);
    }
    cachedSatCurves[key] = curve;
    return curve;
  }

  function computeSampleWindow(buf) {
    if (!buf || !buf.getChannelData) return { start: 0, end: 0.5, loopStart: 0.08, loopEnd: 0.4, normGain: 1.0 };
    const sr = buf.sampleRate || 44100;
    const ch = buf.getChannelData(0);
    const len = ch.length;
    const dur = buf.duration || (len / sr);
    let peakAbs = 0;
    for (let i = 0; i < len; i += 4) {
      const a = Math.abs(ch[i]);
      if (a > peakAbs) peakAbs = a;
    }
    const thresh = Math.max(0.012, peakAbs * 0.06);
    let firstIdx = 0;
    while (firstIdx < len - 1 && Math.abs(ch[firstIdx]) < thresh) firstIdx++;
    let lastIdx = len - 1;
    while (lastIdx > firstIdx && Math.abs(ch[lastIdx]) < thresh * 0.7) lastIdx--;

    const start = Math.max(0, firstIdx / sr - 0.008);
    const end = Math.min(dur, Math.max(start + 0.12, lastIdx / sr + 0.02));
    const span = Math.max(0.12, end - start);

    // Find sustained active RMS core window for click-free seamless looping
    const winStep = Math.max(256, Math.floor(sr * 0.02));
    const winRms = [];
    let maxWinRms = 0;
    for (let p = firstIdx; p + winStep <= lastIdx; p += winStep) {
      let sumSq = 0;
      for (let j = 0; j < winStep; j += 4) {
        const s = ch[p + j];
        sumSq += s * s;
      }
      const rms = Math.sqrt(sumSq / Math.max(1, winStep / 4));
      winRms.push({ t: p / sr, rms });
      if (rms > maxWinRms) maxWinRms = rms;
    }
    let loopStart = start + span * 0.16;
    let loopEnd = start + span * 0.84;
    if (winRms.length >= 6 && maxWinRms > 0.01) {
      const coreThresh = maxWinRms * 0.36;
      const firstCore = winRms.find(w => w.rms >= coreThresh);
      let lastCore = null;
      for (let i = winRms.length - 1; i >= 0; i--) {
        if (winRms[i].rms >= coreThresh) { lastCore = winRms[i]; break; }
      }
      if (firstCore && lastCore && (lastCore.t - firstCore.t) >= 0.32) {
        const coreSpan = lastCore.t - firstCore.t;
        loopStart = Math.max(start, firstCore.t + coreSpan * 0.10);
        loopEnd = Math.min(end, lastCore.t - coreSpan * 0.10);
      }
    }
    if (loopEnd <= loopStart + 0.18) {
      loopStart = start + span * 0.12;
      loopEnd = start + span * 0.88;
    }
    const normGain = Math.max(0.50, Math.min(1.55, 0.58 / Math.max(0.18, peakAbs)));
    return { start, end, loopStart, loopEnd, normGain };
  }

  function decodeBufferCompat(arrayBuf) {
    if (!ctx || !ctx.decodeAudioData) return Promise.resolve(null);
    return new Promise(resolve => {
      try {
        const res = ctx.decodeAudioData(arrayBuf, buf => resolve(buf), () => resolve(null));
        if (res && typeof res.then === "function") {
          res.then(buf => resolve(buf)).catch(() => resolve(null));
        }
      } catch (_) {
        resolve(null);
      }
    });
  }

  function attachContinuousSampleLoops() {
    if (!ctx || !buses.engine || !buses.sfx) return;
    if (sounds.motor_revving && !engineSampleNode) {
      try {
        const meta = sampleMeta.motor_revving || { loopStart: 0.2, loopEnd: 1.8 };
        const src = ctx.createBufferSource();
        src.buffer = sounds.motor_revving;
        src.loop = true;
        src.loopStart = meta.loopStart;
        src.loopEnd = meta.loopEnd;

        engineSampleFilter = ctx.createBiquadFilter();
        engineSampleFilter.type = "lowpass";
        engineSampleFilter.frequency.value = 620;
        engineSampleFilter.Q.value = 0.85;

        engineSampleGain = ctx.createGain();
        engineSampleGain.gain.value = 0.0;

        src.connect(engineSampleFilter);
        engineSampleFilter.connect(engineSampleGain);
        engineSampleGain.connect(buses.engine);
        src.start(ctx.currentTime, meta.loopStart);
        engineSampleNode = src;
      } catch (_) {
        engineSampleNode = null;
        engineSampleGain = null;
      }
    }
    if (sounds.stop_screech_rev && !screechSampleNode) {
      try {
        const meta = sampleMeta.stop_screech_rev || { loopStart: 0.25, loopEnd: 1.8 };
        const src = ctx.createBufferSource();
        src.buffer = sounds.stop_screech_rev;
        src.loop = true;
        src.loopStart = meta.loopStart;
        src.loopEnd = meta.loopEnd;

        screechSampleFilter = ctx.createBiquadFilter();
        screechSampleFilter.type = "bandpass";
        screechSampleFilter.frequency.value = 1480;
        screechSampleFilter.Q.value = 0.72;

        screechSampleGain = ctx.createGain();
        screechSampleGain.gain.value = 0.0;

        src.connect(screechSampleFilter);
        screechSampleFilter.connect(screechSampleGain);
        screechSampleGain.connect(buses.sfx);
        src.start(ctx.currentTime, meta.loopStart);
        screechSampleNode = src;
      } catch (_) {
        screechSampleNode = null;
        screechSampleGain = null;
      }
    }
  }

  function loadAudioSamples() {
    if (samplesLoadingStarted || !ctx || typeof fetch !== "function" || !ctx.decodeAudioData) return;
    samplesLoadingStarted = true;
    Object.keys(SAMPLE_SPECS).forEach(key => {
      const spec = SAMPLE_SPECS[key];
      const url = AUDIO_BASE_URL + spec.file;
      Promise.resolve()
        .then(() => fetch(url))
        .then(res => {
          if (!res || !res.ok || typeof res.arrayBuffer !== "function") return null;
          return res.arrayBuffer();
        })
        .then(ab => (ab ? decodeBufferCompat(ab) : null))
        .then(buf => {
          if (!buf || !ctx) return;
          sounds[key] = buf;
          sampleMeta[key] = computeSampleWindow(buf);
          attachContinuousSampleLoops();
        })
        .catch(() => {});
    });
  }

  function getSampleManifest() {
    return Object.keys(SAMPLE_SPECS).map(key => ({
      key,
      url: AUDIO_BASE_URL + SAMPLE_SPECS[key].file,
      loaded: !!sounds[key]
    }));
  }

  function playSample(key, busName = "sfx", rateOrOpts = 1.0, gainVal = 0.8) {
    if (!ctx || !unlocked || paused || settings.masterMuted) return false;
    const resolvedKey = SAMPLE_ALIASES[key] || key;
    const buf = sounds[resolvedKey];
    if (!buf) return false;

    const opts = (typeof rateOrOpts === "object" && rateOrOpts !== null)
      ? rateOrOpts
      : { rate: rateOrOpts, gain: gainVal };
    const rate = Math.max(0.45, Math.min(2.4, Number(opts.rate) || 1.0));
    const amp = Math.max(0.02, Math.min(1.25, Number(opts.gain !== undefined ? opts.gain : gainVal) || 0.75));
    const pan = Math.max(-0.92, Math.min(0.92, Number(opts.pan) || 0));
    const meta = sampleMeta[resolvedKey] || { start: 0, end: buf.duration || 1.0, normGain: 1.0 };
    const offset = Math.max(0, Math.min(Math.max(0, (buf.duration || 1.0) - 0.08), opts.offset !== undefined ? opts.offset : meta.start));
    const avail = Math.max(0.08, (meta.end || buf.duration || 1.0) - offset);
    const playDur = Math.max(0.08, Math.min(avail, Number(opts.duration) || avail));
    const wallDur = playDur / rate;
    const attack = Math.min(wallDur * 0.25, Number(opts.attack) || 0.012);
    const release = Math.min(wallDur * 0.45, Number(opts.release) || 0.065);
    const now = ctx.currentTime;

    try {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;

      let tail = src;
      if (opts.filterHz) {
        const flt = ctx.createBiquadFilter();
        flt.type = opts.filterType || "lowpass";
        flt.frequency.value = opts.filterHz;
        flt.Q.value = opts.filterQ || 0.9;
        tail.connect(flt);
        tail = flt;
      }

      const g = ctx.createGain();
      const targetPeak = Math.min(1.0, amp * (meta.normGain || 1.0));
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(targetPeak, now + Math.max(0.005, attack));
      const fadeStart = Math.max(now + attack + 0.01, now + wallDur - release);
      g.gain.setValueAtTime(targetPeak, fadeStart);
      g.gain.exponentialRampToValueAtTime(0.001, now + wallDur);

      tail.connect(g);
      connectWithSpatial(g, busName, pan);
      src.start(now, offset, playDur + 0.03);
      return true;
    } catch (_) {
      return false;
    }
  }

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC({ latencyHint: "interactive" });
    } catch (_) {
      ctx = new AC();
    }

    masterComp = ctx.createDynamicsCompressor();
    masterComp.threshold.value = -13;
    masterComp.knee.value = 18;
    masterComp.ratio.value = 5.5;
    masterComp.attack.value = 0.004;
    masterComp.release.value = 0.12;

    masterGain = ctx.createGain();
    masterGain.gain.value = settings.masterMuted ? 0 : Math.max(0, Math.min(1.2, settings.masterVol * 0.92));
    masterComp.connect(masterGain);
    masterGain.connect(ctx.destination);

    ["music", "tension", "engine", "sfx", "police", "ambience", "ui"].forEach(name => {
      const g = ctx.createGain();
      g.connect(masterComp);
      buses[name] = g;
    });

    // 2-second pink-tilted white noise buffer for tires, intake air, rain, crashes, fire
    const sr = ctx.sampleRate;
    noiseBuf = ctx.createBuffer(1, sr * 2, sr);
    const data = noiseBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, white * 0.52 + (b0 + b1 + b2) * 1.3));
    }

    // Pre-allocate exhaust pop-bang crack buffers (zero per-shift audio buffer allocation)
    popCrackBuffers = [];
    for (let p = 0; p < 6; p++) {
      const dur = 0.095 + (p % 3) * 0.015;
      const bSize = Math.max(256, Math.floor(sr * dur));
      const pBuf = ctx.createBuffer(1, bSize, sr);
      const pData = pBuf.getChannelData(0);
      for (let i = 0; i < bSize; i++) {
        const env = Math.exp(-i / (bSize * 0.16));
        const grit = i < bSize * 0.18 ? 1.35 : 0.85;
        pData[i] = (Math.random() * 2 - 1) * env * grit;
      }
      popCrackBuffers.push(pBuf);
    }

    // 3D Urban Street Canyon & Underpass Stereo Impulse Response
    try {
      const irLen = Math.floor(sr * 0.72);
      const irBuf = ctx.createBuffer(2, irLen, sr);
      for (let ch = 0; ch < 2; ch++) {
        const chData = irBuf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < irLen; i++) {
          const t = i / sr;
          const decay = Math.exp(-t * 5.8);
          let refl = 0;
          // Distinct building facade slapback taps offset per ear for genuine 3D width
          const t1 = Math.floor((0.016 + ch * 0.005) * sr);
          const t2 = Math.floor((0.034 - ch * 0.004) * sr);
          const t3 = Math.floor((0.062 + ch * 0.007) * sr);
          if (i === t1) refl += 0.65;
          if (i === t2) refl += 0.45;
          if (i === t3) refl += 0.30;
          const diffuse = (Math.random() * 2 - 1) * 0.24 * decay;
          lp = lp * 0.68 + (diffuse + refl) * 0.32;
          chData[i] = lp;
        }
      }
      streetConvolver = ctx.createConvolver();
      streetConvolver.buffer = irBuf;
      streetVerbGain = ctx.createGain();
      streetVerbGain.gain.value = 0.16;
      streetConvolver.connect(streetVerbGain);
      streetVerbGain.connect(masterComp);
      buses.engine.connect(streetConvolver);
      buses.sfx.connect(streetConvolver);
    } catch (_) {}

    setupContinuousNodes();
    applyVolumes();
    loadAudioSamples();
  }

  function buildCombustionWave() {
    if (!ctx || !ctx.createPeriodicWave) return null;
    try {
      const real = new Float32Array([0, 0.12, -0.08, 0.06, -0.04, 0.02, -0.015, 0.01, -0.006]);
      const imag = new Float32Array([0, 0.96, 0.78, 0.56, 0.36, 0.24, 0.14, 0.08, 0.04]);
      return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    } catch (_) {
      return null;
    }
  }

  function connectWithSpatial(node, busName, pan = 0, verbAmt = 1.0) {
    const bus = buses[busName] || masterComp;
    if (ctx.createStereoPanner && Math.abs(pan) > 0.01) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.92, Math.min(0.92, pan));
      node.connect(panner);
      panner.connect(bus);
      if (streetConvolver && verbAmt > 0 && (busName === "sfx" || busName === "engine")) {
        // Connected bus already feeds streetConvolver cleanly
      }
    } else {
      node.connect(bus);
    }
  }

  function setupContinuousNodes() {
    if (!ctx) return;

    // 1. Custom 4-Cylinder Combustion & Resonant Exhaust Pipe Synth
    const combWave = buildCombustionWave();
    engSubOsc = ctx.createOscillator();
    engOsc1 = ctx.createOscillator();
    engOscDet = ctx.createOscillator();
    engOsc2 = ctx.createOscillator();
    engOsc3 = ctx.createOscillator();
    engSubOsc.type = "sine";
    if (combWave) {
      engOsc1.setPeriodicWave(combWave);
      engOscDet.setPeriodicWave(combWave);
    } else {
      engOsc1.type = "sawtooth";
      engOscDet.type = "sawtooth";
    }
    engOsc2.type = "triangle";
    engOsc3.type = "sawtooth";
    engSubOsc.frequency.value = 26;
    engOsc1.frequency.value = 52;
    engOscDet.frequency.value = 52.5;
    engOsc2.frequency.value = 104;
    engOsc3.frequency.value = 78;

    const subGain = ctx.createGain();
    subGain.gain.value = 0.66;
    const osc1Gain = ctx.createGain();
    osc1Gain.gain.value = 0.54;
    const detGain = ctx.createGain();
    detGain.gain.value = 0.36;
    const harm2Gain = ctx.createGain();
    harm2Gain.gain.value = 0.28;
    const harm3Gain = ctx.createGain();
    harm3Gain.gain.value = 0.14;

    const engShaper = ctx.createWaveShaper();
    engShaper.curve = makeSaturationCurve(2.35);

    // Exhaust chest warmth lowshelf + mid combustion formant + dynamic throttle lowpass
    engBodyShelf = ctx.createBiquadFilter();
    engBodyShelf.type = "lowshelf";
    engBodyShelf.frequency.value = 155;
    engBodyShelf.gain.value = 8.5;

    engMidFormant = ctx.createBiquadFilter();
    engMidFormant.type = "peaking";
    engMidFormant.frequency.value = 390;
    engMidFormant.Q.value = 1.85;
    engMidFormant.gain.value = 5.8;

    engFilter = ctx.createBiquadFilter();
    engFilter.type = "lowpass";
    engFilter.frequency.value = 290;
    engFilter.Q.value = 2.3;

    engGain = ctx.createGain();
    engGain.gain.value = 0.0;

    // Cylinder firing-order pulse modulation ("püt-püt-püt" at idle, aggressive growl at high RPM)
    engLopeOsc = ctx.createOscillator();
    engLopeOsc.type = "sine";
    engLopeOsc.frequency.value = 11.5;
    engLopeGain = ctx.createGain();
    engLopeGain.gain.value = 0.04;
    engLopeOsc.connect(engLopeGain);
    engLopeGain.connect(engGain.gain);

    engSubOsc.connect(subGain);
    subGain.connect(engShaper);
    engOsc1.connect(osc1Gain);
    osc1Gain.connect(engShaper);
    engOscDet.connect(detGain);
    detGain.connect(engShaper);
    engOsc2.connect(harm2Gain);
    harm2Gain.connect(engShaper);
    engOsc3.connect(harm3Gain);
    harm3Gain.connect(engShaper);

    engShaper.connect(engBodyShelf);
    engBodyShelf.connect(engMidFormant);
    engMidFormant.connect(engFilter);
    engFilter.connect(engGain);
    engGain.connect(buses.engine);

    // Carburetor / Induction air-intake roar
    engIntakeNode = ctx.createBufferSource();
    engIntakeNode.buffer = noiseBuf;
    engIntakeNode.loop = true;
    engIntakeFilter = ctx.createBiquadFilter();
    engIntakeFilter.type = "bandpass";
    engIntakeFilter.frequency.value = 780;
    engIntakeFilter.Q.value = 1.4;
    engIntakeGain = ctx.createGain();
    engIntakeGain.gain.value = 0.0;
    engIntakeNode.connect(engIntakeFilter);
    engIntakeFilter.connect(engIntakeGain);
    engIntakeGain.connect(buses.engine);

    // Mechanical Transmission & Reverse Gear Whine
    gearOsc = ctx.createOscillator();
    gearOsc.type = "triangle";
    gearOsc.frequency.value = 340;
    gearFilter = ctx.createBiquadFilter();
    gearFilter.type = "bandpass";
    gearFilter.frequency.value = 680;
    gearFilter.Q.value = 2.4;
    gearGain = ctx.createGain();
    gearGain.gain.value = 0.0;
    gearOsc.connect(gearFilter);
    gearFilter.connect(gearGain);
    gearGain.connect(buses.engine);

    // Turbo spool whistle layer (audible with turbo upgrade, Egea, or NOS)
    engTurboOsc = ctx.createOscillator();
    engTurboOsc.type = "sine";
    engTurboOsc.frequency.value = 2400;
    engTurboGain = ctx.createGain();
    engTurboGain.gain.value = 0.0;
    engTurboOsc.connect(engTurboGain);
    engTurboGain.connect(buses.engine);

    engSubOsc.start();
    engOsc1.start();
    engOscDet.start();
    engOsc2.start();
    engOsc3.start();
    engLopeOsc.start();
    engIntakeNode.start();
    gearOsc.start();
    engTurboOsc.start();

    // 2. Dual-Band Resonant Tire Screech + Surface Grit
    tireNoiseNode = ctx.createBufferSource();
    tireNoiseNode.buffer = noiseBuf;
    tireNoiseNode.loop = true;

    tireFilter1 = ctx.createBiquadFilter();
    tireFilter1.type = "bandpass";
    tireFilter1.frequency.value = 980;
    tireFilter1.Q.value = 5.2;

    tireFilter2 = ctx.createBiquadFilter();
    tireFilter2.type = "bandpass";
    tireFilter2.frequency.value = 2160;
    tireFilter2.Q.value = 6.0;

    tireLfo = ctx.createOscillator();
    tireLfo.type = "sine";
    tireLfo.frequency.value = 13.5;
    const tireLfoAmt = ctx.createGain();
    tireLfoAmt.gain.value = 110;
    tireLfo.connect(tireLfoAmt);
    tireLfoAmt.connect(tireFilter1.frequency);

    const tireMix2 = ctx.createGain();
    tireMix2.gain.value = 0.65;

    tireGain = ctx.createGain();
    tireGain.gain.value = 0.0;

    tireNoiseNode.connect(tireFilter1);
    tireNoiseNode.connect(tireFilter2);
    tireFilter1.connect(tireGain);
    tireFilter2.connect(tireMix2);
    tireMix2.connect(tireGain);
    tireGain.connect(buses.sfx);

    surfFilter = ctx.createBiquadFilter();
    surfFilter.type = "bandpass";
    surfFilter.frequency.value = 420;
    surfFilter.Q.value = 1.8;
    surfGain = ctx.createGain();
    surfGain.gain.value = 0.0;
    tireNoiseNode.connect(surfFilter);
    surfFilter.connect(surfGain);
    surfGain.connect(buses.sfx);

    tireLfo.start();
    tireNoiseNode.start();

    // 3. Spatial Dual-Oscillator Turkish Police Siren with Street Slapback Echo
    sirenOsc = ctx.createOscillator();
    sirenOsc.type = "sawtooth";
    sirenOsc.frequency.value = 670;

    sirenOsc2 = ctx.createOscillator();
    sirenOsc2.type = "triangle";
    sirenOsc2.frequency.value = 675;
    const sirenMix2 = ctx.createGain();
    sirenMix2.gain.value = 0.55;

    const sirenHornBp = ctx.createBiquadFilter();
    sirenHornBp.type = "bandpass";
    sirenHornBp.frequency.value = 1120;
    sirenHornBp.Q.value = 1.35;

    sirenDistLp = ctx.createBiquadFilter();
    sirenDistLp.type = "lowpass";
    sirenDistLp.frequency.value = 2800;

    sirenGain = ctx.createGain();
    sirenGain.gain.value = 0.0;

    const sirenDelay = ctx.createDelay(0.2);
    sirenDelay.delayTime.value = 0.085;
    const sirenEchoGain = ctx.createGain();
    sirenEchoGain.gain.value = 0.19;

    sirenPan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    sirenOsc.connect(sirenHornBp);
    sirenOsc2.connect(sirenMix2);
    sirenMix2.connect(sirenHornBp);
    sirenHornBp.connect(sirenDistLp);
    sirenDistLp.connect(sirenGain);

    if (sirenPan) {
      sirenGain.connect(sirenPan);
      sirenPan.connect(buses.police);
      sirenPan.connect(sirenDelay);
    } else {
      sirenGain.connect(buses.police);
      sirenGain.connect(sirenDelay);
    }
    sirenDelay.connect(sirenEchoGain);
    sirenEchoGain.connect(buses.police);

    sirenOsc.start();
    sirenOsc2.start();
    loadAudioSamples();
  }

  function unlock() {
    if (!ctx) init();
    loadAudioSamples();
    if (ctx && ctx.state === "suspended" && !paused) {
      ctx.resume().catch(() => {});
    }
    attachContinuousSampleLoops();
    unlocked = true;
  }

  function setPaused(p, suspendHardware = false) {
    paused = p;
    if (p && typeof window !== "undefined" && window.AndroidBridge && window.AndroidBridge.stopPoliceRadio) {
      try { window.AndroidBridge.stopPoliceRadio(); } catch (_) {}
    }
    if (!ctx) return;
    const now = ctx.currentTime;
    if (p) {
      if (engGain) engGain.gain.setTargetAtTime(0, now, 0.03);
      if (engineSampleGain) engineSampleGain.gain.setTargetAtTime(0, now, 0.03);
      if (engIntakeGain) engIntakeGain.gain.setTargetAtTime(0, now, 0.03);
      if (gearGain) gearGain.gain.setTargetAtTime(0, now, 0.03);
      if (engTurboGain) engTurboGain.gain.setTargetAtTime(0, now, 0.03);
      if (tireGain) tireGain.gain.setTargetAtTime(0, now, 0.03);
      if (screechSampleGain) screechSampleGain.gain.setTargetAtTime(0, now, 0.03);
      if (surfGain) surfGain.gain.setTargetAtTime(0, now, 0.03);
      if (sirenGain) sirenGain.gain.setTargetAtTime(0, now, 0.03);
      if (fireGain) fireGain.gain.setTargetAtTime(0, now, 0.04);
      if (buses.music) {
        const pMusic = isMusicSilenced() ? 0 : settings.musicVol * getFocusWeights().music * 0.25;
        buses.music.gain.setTargetAtTime(pMusic, now, 0.05);
      }
      if (suspendHardware && ctx.state === "running") {
        ctx.suspend().catch(() => {});
      }
    } else {
      if (unlocked && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      applyVolumes();
    }
  }

  function shutdown() {
    paused = true;
    unlocked = false;
    toggleFireSound(false);
    if (typeof window !== "undefined" && window.AndroidBridge && window.AndroidBridge.stopPoliceRadio) {
      try { window.AndroidBridge.stopPoliceRadio(); } catch (_) {}
    }
    if (ctx) {
      try {
        if (engineSampleNode) { try { engineSampleNode.stop(); } catch (_) {} engineSampleNode = null; }
        if (screechSampleNode) { try { screechSampleNode.stop(); } catch (_) {} screechSampleNode = null; }
        if (masterGain) masterGain.gain.setValueAtTime(0, ctx.currentTime);
        if (ctx.state === "running" && ctx.suspend) ctx.suspend().catch(() => {});
        ctx.close().catch(() => {});
      } catch (_) {}
      ctx = null;
      samplesLoadingStarted = false;
    }
  }

  function updateSettings(s) {
    Object.assign(settings, s);
    if (s && s.radioStation) {
      if (s.radioStation === "off") {
        radioOn = false;
      } else {
        radioOn = true;
        const idx = STATION_KEYS.indexOf(s.radioStation);
        if (idx >= 0) {
          currentStation = idx;
        } else {
          currentStation = 0;
          settings.radioStation = STATION_KEYS[0];
        }
      }
    }
    if (s && s.exhaustPack) {
      setExhaustPack(s.exhaustPack);
    }
    applyVolumes();
  }

  function setMasterMute(muted) {
    settings.masterMuted = !!muted;
    applyVolumes();
  }

  function setMasterVolume(vol) {
    settings.masterVol = Math.max(0, Math.min(1, Number(vol) || 0));
    applyVolumes();
  }

  function isMusicSilenced() {
    const inMenuOrStopped = paused || currentMode === "menu" || currentMode === "garage" ||
      currentMode === "paused" || currentMode === "busted" || currentMode === "victory";
    return !settings.menuRadioEnabled && inMenuOrStopped;
  }

  function getFocusWeights() {
    switch (settings.audioFocus) {
      case "engine": return { music: 0.45, engine: 1.48, sfx: 0.95, police: 0.72, ambience: 0.55 };
      case "music":  return { music: 1.45, engine: 0.58, sfx: 0.75, police: 0.68, ambience: 0.50 };
      case "police": return { music: 0.52, engine: 0.75, sfx: 0.85, police: 1.45, ambience: 0.65 };
      case "sfx":    return { music: 0.58, engine: 0.88, sfx: 1.45, police: 0.85, ambience: 0.85 };
      default:       return { music: 1.0,  engine: 1.0,  sfx: 1.0,  police: 1.0,  ambience: 1.0 };
    }
  }

  function applyVolumes() {
    if (!ctx || !buses.music) return;
    const now = ctx.currentTime;
    if (masterGain) {
      const mVal = settings.masterMuted ? 0 : Math.max(0, Math.min(1.2, settings.masterVol * 0.94));
      masterGain.gain.setTargetAtTime(mVal, now, 0.04);
    }
    const fw = getFocusWeights();
    // Gentle non-intrusive ducking so radio keeps playing smoothly in the background during police dispatch
    const duckFactor = now < duckUntil ? 0.56 : 1.0;
    const engDuck = now < duckUntil ? 0.68 : 1.0;
    const musicMult = (externalRadioActive || !radioOn || settings.radioStation === "off" || isMusicSilenced())
      ? 0
      : Math.min(1.0, settings.musicVol * 0.55 * fw.music * duckFactor);
    buses.music.gain.setTargetAtTime(paused ? musicMult * 0.25 : musicMult, now, 0.14);
    if (buses.tension) {
      const playMenuTension = currentMode === "menu" && !paused && !externalRadioActive && !settings.menuRadioEnabled;
      const tensionMult = playMenuTension ? Math.min(0.95, settings.musicVol * 0.72 * fw.music) : 0;
      buses.tension.gain.setTargetAtTime(tensionMult, now, 0.18);
    }
    buses.engine.gain.setTargetAtTime(Math.min(1.22, settings.engineVol * 0.66 * fw.engine * engDuck), now, 0.08);
    buses.sfx.gain.setTargetAtTime(Math.min(1.24, settings.sfxVol * 0.86 * fw.sfx), now, 0.05);
    buses.police.gain.setTargetAtTime(Math.min(1.15, settings.policeVol * 0.65 * fw.police), now, 0.05);
    buses.ambience.gain.setTargetAtTime(Math.min(1.0, settings.ambienceVol * 0.55 * fw.ambience), now, 0.08);
    buses.ui.gain.setTargetAtTime(Math.min(1.0, settings.sfxVol * 0.65), now, 0.05);
  }

  function setExternalRadioActive(active) {
    externalRadioActive = !!active;
    applyVolumes();
  }

  function setStation(stationKey) {
    if (stationKey === "off") {
      radioOn = false;
      settings.radioStation = "off";
    } else {
      const idx = STATION_KEYS.indexOf(stationKey);
      if (idx >= 0) {
        currentStation = idx;
        radioOn = true;
        settings.radioStation = stationKey;
      }
    }
    playStaticBurst(0.085);
    applyVolumes();
    return getRadioState();
  }

  function playStaticBurst(duration = 0.095) {
    if (!ctx || !unlocked || !noiseBuf) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1850;
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(bp);
    bp.connect(g);
    g.connect(masterComp);
    src.start(now);
    src.stop(now + duration + 0.015);
  }

  function toggleRadio() {
    unlock();
    radioOn = !radioOn;
    settings.radioStation = radioOn ? STATION_KEYS[currentStation] : "off";
    playStaticBurst(0.08);
    applyVolumes();
    return {
      radioOn,
      stationKey: settings.radioStation,
      stationName: STATION_NAMES[currentStation]
    };
  }

  function switchStation() {
    unlock();
    radioOn = true;
    currentStation = (currentStation + 1) % STATION_KEYS.length;
    settings.radioStation = STATION_KEYS[currentStation];
    playStaticBurst(0.11);
    applyVolumes();
    return {
      radioOn: true,
      stationKey: settings.radioStation,
      stationName: STATION_NAMES[currentStation]
    };
  }

  function getRadioState() {
    return {
      radioOn: radioOn && settings.radioStation !== "off",
      stationKey: settings.radioStation,
      stationName: STATION_NAMES[currentStation]
    };
  }

  function setMode(mode, city, car, tLevel) {
    currentMode = mode;
    if (city) currentCity = city;
    if (car) carProfile = car;
    if (typeof tLevel === "number") turboLevel = tLevel;
    applyVolumes();
  }

  function triggerAraGaz(intensity = 0.88, opts = {}) {
    araGazTimer = 0.30;
    if (!ctx || !unlocked || paused || settings.masterMuted) return;
    const now = ctx.currentTime;
    const profileRate = carProfile === "serce" ? 1.12
      : (carProfile === "egea" ? 1.06
      : (carProfile === "broadway" ? 0.94
      : (carProfile === "kartal" ? 0.92 : 1.0)));
    const pitchRate = profileRate * (0.94 + Math.min(0.24, rpmSmooth * 0.22) + (Math.random() - 0.5) * 0.06);
    const meta = sampleMeta.engine_revving;
    const revStart = meta ? meta.start : 0.04;
    const played = playSample("engine_revving", "engine", {
      rate: pitchRate,
      gain: Math.min(0.95, 0.56 * intensity + 0.22),
      offset: revStart,
      duration: opts.short ? 0.52 : 0.92,
      attack: 0.015,
      release: 0.14,
      filterHz: 2600
    });
    if (!played) {
      playDownshiftBlip(intensity);
    }
    if (!opts.noPop) {
      setTimeout(() => triggerExhaustPop(0.84 * intensity, { crackCount: opts.short ? 2 : 3 }), 135);
    }
  }

  let popShaperCurve = null;
  function getPopShaperCurve() {
    if (popShaperCurve) return popShaperCurve;
    const n = 256;
    popShaperCurve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      popShaperCurve[i] = Math.tanh(x * 3.2);
    }
    return popShaperCurve;
  }

  function playDownshiftBlip(intensity = 0.85, gearDrop = 1) {
    if (!ctx || !unlocked || paused || settings.masterMuted) return;
    const now = ctx.currentTime;
    const meta = sampleMeta.engine_revving;
    const rate = 0.92 + Math.min(0.32, rpmSmooth * 0.28) + (gearDrop > 1 ? 0.08 : 0);
    playSample("engine_revving", "engine", {
      rate,
      gain: Math.min(0.78, 0.44 * intensity + 0.16),
      offset: meta ? meta.start : 0.04,
      duration: 0.46,
      attack: 0.012,
      release: 0.11,
      filterHz: 2250
    });

    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    const baseHz = (carProfile === "dogan" || carProfile === "kartal") ? 92 : 112;
    osc.frequency.setValueAtTime(baseHz, now);
    osc.frequency.exponentialRampToValueAtTime(baseHz * 1.95, now + 0.065);
    osc.frequency.exponentialRampToValueAtTime(baseHz * 1.25, now + 0.19);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(340, now);
    bp.frequency.exponentialRampToValueAtTime(760, now + 0.07);
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.15 * intensity, now + 0.032);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    osc.connect(bp);
    bp.connect(g);
    g.connect(buses.engine);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  // Multi-Crack Realistic Exhaust Backfire / Popcorn Fireball / Downshift Pop-Bang
  function triggerExhaustPop(level = 1.0, opts = {}) {
    if (!ctx || !unlocked || (paused && !opts.allowPaused) || settings.masterMuted) return;
    const now = ctx.currentTime;
    const intensity = Math.max(0.25, Math.min(1.65, level));
    const isDownshift = !!(opts && opts.isDownshift);
    const profile = (opts && opts.profile) || carProfile;
    const ep = getActiveExhaustSpec();
    const isPopcorn = exhaustPack === "popcorn_fire" || ep.isAi || (ep.crackAdd >= 3);
    const baseCracks = (opts && opts.crackCount) || (isDownshift ? 3 : 2);
    const maxCracks = isPopcorn ? 7 : 5;
    const crackCount = Math.max(1, Math.min(maxCracks, baseCracks + (ep.crackAdd || 0)));
    const deeper = (profile === "broadway" || profile === "kartal" || profile === "dogan" || exhaustPack === "abart" || exhaustPack === "straight_pipe" || exhaustPack === "popcorn_fire");
    const raspQ = ep.pipeRaspQ || 1.9;
    const crackDecay = ep.crackDecay || 0.105;
    const whooshGainAmt = ep.whooshGain || 0.55;

    if (isDownshift) {
      revSpikeTimer = Math.max(revSpikeTimer, 0.26);
      playDownshiftBlip(intensity, opts.gearDrop || 1);
    }

    let offset = 0;
    for (let c = 0; c < crackCount; c++) {
      const t = now + offset;
      const decayAmp = intensity * (c === 0 ? 1.05 : Math.pow(isPopcorn ? 0.84 : 0.76, c)) * (0.88 + Math.random() * 0.26);

      // 1. High-pressure supersonic combustion crack + metallic straight-pipe rasp
      const dur = crackDecay * (0.88 + Math.random() * 0.34);
      const buffer = (popCrackBuffers && popCrackBuffers.length > 0)
        ? popCrackBuffers[Math.floor(Math.random() * popCrackBuffers.length)]
        : noiseBuf;
      if (!buffer) continue;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const lowCrack = ctx.createBiquadFilter();
      lowCrack.type = "bandpass";
      lowCrack.frequency.value = (deeper ? 255 : 335) + Math.random() * 145;
      lowCrack.Q.value = Math.max(1.1, Math.min(4.8, raspQ * 0.68));

      const sharpSnap = ctx.createBiquadFilter();
      sharpSnap.type = "bandpass";
      sharpSnap.frequency.value = (deeper ? 1120 : 1480) + Math.random() * 480;
      sharpSnap.Q.value = Math.max(1.3, Math.min(5.2, raspQ));

      const shaper = ctx.createWaveShaper();
      shaper.curve = getPopShaperCurve();

      const crackGain = ctx.createGain();
      crackGain.gain.setValueAtTime(0.46 * decayAmp * Math.min(1.4, ep.popGain), t);
      crackGain.gain.exponentialRampToValueAtTime(0.005, t + dur);

      const snapGain = ctx.createGain();
      snapGain.gain.setValueAtTime(0.28 * decayAmp * Math.min(1.4, ep.popGain), t);
      snapGain.gain.exponentialRampToValueAtTime(0.004, t + dur * 0.70);

      noise.connect(lowCrack);
      noise.connect(sharpSnap);
      lowCrack.connect(crackGain);
      sharpSnap.connect(snapGain);
      crackGain.connect(shaper);
      snapGain.connect(shaper);
      shaper.connect(buses.engine);
      noise.start(t);
      noise.stop(t + dur + 0.025);

      // 2. Fuel-ignition fireball whoosh tail (unburnt fuel exploding in hot pipe)
      if ((c === 0 || isPopcorn) && whooshGainAmt > 0.25 && noiseBuf) {
        const wSrc = ctx.createBufferSource();
        wSrc.buffer = noiseBuf;
        const wBp = ctx.createBiquadFilter();
        wBp.type = "bandpass";
        wBp.frequency.setValueAtTime(420 + Math.random() * 140, t);
        wBp.frequency.exponentialRampToValueAtTime(140, t + 0.175);
        wBp.Q.value = 1.15;
        const wg = ctx.createGain();
        wg.gain.setValueAtTime(0.001, t);
        wg.gain.linearRampToValueAtTime(0.22 * decayAmp * whooshGainAmt, t + 0.014);
        wg.gain.exponentialRampToValueAtTime(0.001, t + 0.165);
        wSrc.connect(wBp);
        wBp.connect(wg);
        wg.connect(buses.engine);
        wSrc.start(t);
        wSrc.stop(t + 0.19);
      }

      // 3. Chest-thump exhaust pipe sub-bass boom
      const thud = ctx.createOscillator();
      thud.type = "triangle";
      const f0 = (deeper ? 102 : 128) * ep.pitchMul;
      thud.frequency.setValueAtTime(f0 + Math.random() * 22, t);
      thud.frequency.exponentialRampToValueAtTime(30, t + 0.105);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.32 * decayAmp * ep.popGain, t);
      tg.gain.exponentialRampToValueAtTime(0.001, t + 0.118);
      thud.connect(tg);
      tg.connect(buses.engine);
      thud.start(t);
      thud.stop(t + 0.125);

      // Popcorn barrage fires tighter rapid-fire cracks
      offset += isPopcorn ? (0.028 + Math.random() * 0.044) : (0.052 + Math.random() * 0.036);
    }
  }

  function playWastegateFlutter(opts = {}) {
    if (!ctx || !unlocked || (paused && !opts.allowPaused) || !noiseBuf || settings.masterMuted) return;
    const now = ctx.currentTime;
    const ep = getActiveExhaustSpec();
    const pulses = Math.max(2, Math.min(7, ep.flutterCount || 4));
    const boostScale = Math.max(0.75, Math.min(1.65, 0.72 + (ep.turboBoost || 0.8) * 0.45));
    const baseFreq = Math.max(1650, Math.min(4800, (ep.spoolFreqHz || 3100) * 0.86));
    let offset = 0;
    for (let idx = 0; idx < pulses; idx++) {
      const dur = 0.058 + idx * 0.006;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(Math.max(980, baseFreq - idx * 255), now + offset);
      bp.frequency.exponentialRampToValueAtTime(Math.max(760, baseFreq - idx * 290 - 380), now + offset + dur);
      bp.Q.value = 3.8;
      const g = ctx.createGain();
      const peak = (0.21 * boostScale) / (idx * 0.34 + 1);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(peak, now + offset + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
      src.connect(bp); bp.connect(g); g.connect(buses.engine);
      src.start(now + offset); src.stop(now + offset + dur + 0.012);
      // Slight deceleration in STUTUTU cadence mirrors real compressor surge
      offset += 0.062 + idx * 0.009;
    }
  }

  function playShiftClunk(isDown = false, isReverse = false) {
    if (!ctx || !unlocked || paused) return;
    const now = ctx.currentTime;
    // 1. Heavy transmission linkage thud
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(isReverse ? 140 : (isDown ? 168 : 195), now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.068);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.074);
    osc.connect(g);
    g.connect(buses.engine);
    osc.start(now);
    osc.stop(now + 0.08);

    // 2. Crisp metallic shifter gate click ("çat!")
    if (noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = isReverse ? 1450 : 2100;
      bp.Q.value = 2.8;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.16, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
      src.connect(bp); bp.connect(ng); ng.connect(buses.engine);
      src.start(now); src.stop(now + 0.048);
    }
  }

  function createRadioFilterChain() {
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 480;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2950;
    hp.connect(lp);
    lp.connect(buses.police);
    return hp;
  }

  function playRadioSquawk(withRogerBeep = false) {
    if (!ctx || !unlocked || paused) return;
    const now = ctx.currentTime;
    const radioIn = createRadioFilterChain();
    const click = ctx.createOscillator();
    click.type = "triangle";
    click.frequency.setValueAtTime(1680, now);
    click.frequency.setValueAtTime(1320, now + 0.025);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.14, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    click.connect(cg);
    cg.connect(radioIn);
    click.start(now);
    click.stop(now + 0.06);

    if (noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.08, now + 0.02);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      src.connect(sg);
      sg.connect(radioIn);
      src.start(now + 0.02);
      src.stop(now + 0.21);
    }

    if (withRogerBeep) {
      const roger = ctx.createOscillator();
      roger.type = "sine";
      roger.frequency.setValueAtTime(1850, now + 0.06);
      const rg = ctx.createGain();
      rg.gain.setValueAtTime(0.09, now + 0.06);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      roger.connect(rg); rg.connect(radioIn);
      roger.start(now + 0.06); roger.stop(now + 0.15);
    }
  }

  function triggerPoliceMegaphone(warningText, kindOrCb, onSubtitleCallback) {
    const kind = typeof kindOrCb === "string" ? kindOrCb : "dispatch";
    const cb = typeof kindOrCb === "function" ? kindOrCb : onSubtitleCallback;
    if (cb) cb(warningText);
    if (!ctx || !unlocked || paused || settings.masterMuted) return;

    const now = ctx.currentTime;
    // Gentle soft ducking so the background Turkish radio stays clear and uninterrupted
    duckUntil = now + 3.4;
    if (buses.music) {
      const fw = getFocusWeights();
      const targetMusic = (externalRadioActive || !radioOn || settings.radioStation === "off" || isMusicSilenced())
        ? 0
        : Math.min(1.0, settings.musicVol * 0.55 * fw.music);
      buses.music.gain.setTargetAtTime(targetMusic * 0.56, now, 0.14);
      buses.music.gain.setTargetAtTime(targetMusic, now + 3.4, 0.40);
    }
    if (buses.engine) {
      const fw = getFocusWeights();
      const baseEng = Math.min(1.22, settings.engineVol * 0.66 * fw.engine);
      buses.engine.gain.setTargetAtTime(baseEng * 0.68, now, 0.10);
      buses.engine.gain.setTargetAtTime(baseEng, now + 3.4, 0.35);
    }

    // Realistic VHF Police Radio PTT Squelch & Roger Beep (or cruiser megaphone chirp for close Dur İhtarı)
    const radioIn = createRadioFilterChain();
    if (kind === "megaphone") {
      const chirp = ctx.createOscillator();
      chirp.type = "triangle";
      chirp.frequency.setValueAtTime(1120, now);
      chirp.frequency.setValueAtTime(840, now + 0.08);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.16, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      chirp.connect(cg); cg.connect(radioIn);
      chirp.start(now); chirp.stop(now + 0.18);
    } else {
      playRadioSquawk(true);
    }

    if (noiseBuf) {
      const stat = ctx.createBufferSource();
      stat.buffer = noiseBuf;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.065, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      stat.connect(sg); sg.connect(radioIn);
      stat.start(now); stat.stop(now + 0.26);
    }

    // Native Android Turkish TextToSpeech bridge (Android WebView disables window.speechSynthesis)
    const pVol = Math.max(0, Math.min(1, settings.policeVol * settings.masterVol * 0.92));
    if (typeof window !== "undefined" && window.AndroidBridge && typeof window.AndroidBridge.speakPoliceRadio === "function") {
      try {
        window.AndroidBridge.speakPoliceRadio(warningText, kind, pVol);
        return;
      } catch (_) {}
    }

    // Browser fallback if not running inside Android WebView
    try {
      if (typeof window !== "undefined" && "speechSynthesis" in window && window.speechSynthesis) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(warningText);
        utter.lang = activeLang === "en" ? "en-US" : (activeLang === "de" ? "de-DE" : (activeLang === "ar" ? "ar-SA" : "tr-TR"));
        utter.rate = kind === "megaphone" ? 1.08 : 1.05;
        utter.pitch = kind === "megaphone" ? 0.86 : 0.96;
        utter.volume = Math.min(1, pVol);
        window.speechSynthesis.speak(utter);
      }
    } catch (_) {}
  }

  function playRepairSound() {
    if (!ctx || !unlocked || paused) return;
    const now = ctx.currentTime;
    [820, 1080, 1380].forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(hz, now + idx * 0.06);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.22, now + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.14);
      osc.connect(g);
      g.connect(buses.ui);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.15);
    });
  }

  function playNosBurst() {
    if (!ctx || !unlocked || paused || settings.masterMuted) return;
    playSample("nitro_boost", "sfx", 1.0, 0.85);
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(420, now);
    f.frequency.exponentialRampToValueAtTime(2400, now + 0.35);
    f.Q.value = 2.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.45, now);
    g.gain.exponentialRampToValueAtTime(0.01, now + 0.55);
    src.connect(f); f.connect(g); g.connect(buses.sfx);
    src.start(now); src.stop(now + 0.56);

    // Turbine spool whistle
    const spool = ctx.createOscillator();
    spool.type = "sine";
    spool.frequency.setValueAtTime(1400, now);
    spool.frequency.exponentialRampToValueAtTime(3400, now + 0.42);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.09, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    spool.connect(sg); sg.connect(buses.sfx);
    spool.start(now); spool.stop(now + 0.46);
  }

  function toggleFireSound(isBurning) {
    if (!ctx || !unlocked) return;
    const want = !!isBurning && !paused && !settings.masterMuted && (currentMode === "playing" || currentMode === "calibration");
    if (want === fireBurning && fireNode) {
      if (fireGain) fireGain.gain.setTargetAtTime(want ? 0.24 : 0, ctx.currentTime, 0.08);
      return;
    }
    fireBurning = want;
    if (want && !fireNode) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = sounds.fire_loop || noiseBuf;
        src.loop = true;
        fireGain = ctx.createGain();
        fireGain.gain.setValueAtTime(0.001, ctx.currentTime);
        fireGain.gain.setTargetAtTime(sounds.fire_loop ? 0.36 : 0.22, ctx.currentTime, 0.14);
        if (sounds.fire_loop) {
          src.connect(fireGain);
        } else {
          const bp = ctx.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.value = 340;
          bp.Q.value = 0.85;
          const sh = ctx.createWaveShaper();
          sh.curve = makeSaturationCurve(2.2);
          src.connect(bp);
          bp.connect(sh);
          sh.connect(fireGain);
        }
        fireGain.connect(buses.sfx);
        src.start(ctx.currentTime);
        fireNode = src;
      } catch (_) {}
    } else if (!want && fireNode) {
      try {
        fireNode.stop(ctx.currentTime + 0.12);
      } catch (_) {}
      fireNode = null;
      fireGain = null;
    }
  }

  function playCountdownBeep(stepNum = 3) {
    if (!ctx || !unlocked || paused || settings.masterMuted) return;
    if (playSample("countdown_beep", "ui", stepNum === 1 ? 1.06 : 0.98, 0.78)) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.16);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(g); g.connect(buses.ui);
    osc.start(now); osc.stop(now + 0.20);
  }

  function playRaceStart() {
    if (!ctx || !unlocked || paused || settings.masterMuted) return;
    const meta = sampleMeta.start_drive_away;
    playSample("start_drive_away", "engine", {
      rate: 1.0,
      gain: 0.72,
      offset: meta ? Math.min(meta.end - 0.5, meta.start + 0.35) : 0.35,
      duration: 2.1,
      attack: 0.04,
      release: 0.45
    });
    const now = ctx.currentTime;
    [660, 880, 1108].forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(hz, now + idx * 0.025);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, now + idx * 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(g); g.connect(buses.ui);
      osc.start(now + idx * 0.025);
      osc.stop(now + 0.36);
    });
  }

  function playBlowOff(opts = {}) {
    if (!ctx || !unlocked || (paused && !opts.allowPaused) || !noiseBuf || settings.masterMuted) return;
    const now = ctx.currentTime;
    const ep = getActiveExhaustSpec();
    const boostScale = Math.max(0.75, Math.min(1.65, 0.72 + (ep.turboBoost || 0.7) * 0.42));
    // 1. Crisp valve chirp whistle
    const osc = ctx.createOscillator();
    osc.type = "sine";
    const startHz = Math.max(1800, Math.min(5400, (ep.spoolFreqHz || 3100) * 1.15));
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(startHz * 0.56, now + 0.095);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.10 * boostScale, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(og); og.connect(buses.engine);
    osc.start(now); osc.stop(now + 0.12);

    // 2. Pressurized air release hiss
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(3400, now);
    f.frequency.exponentialRampToValueAtTime(1650, now + 0.22);
    f.Q.value = 1.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28 * boostScale, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(f); f.connect(g); g.connect(buses.engine);
    src.start(now); src.stop(now + 0.24);
  }

  function previewExhaustShow() {
    unlock();
    if (!ctx || !unlocked || settings.masterMuted) return false;
    const now = ctx.currentTime;
    if (now - lastPreviewTime < 0.35) return false;
    lastPreviewTime = now;
    const ep = getActiveExhaustSpec();

    // 1. Garage rev-up + rising turbo spool whistle
    triggerAraGaz(Math.min(1.25, 0.92 * ep.volMul), { noPop: true });
    if (ep.turboBoost > 0.2 || exhaustPack === "popcorn_fire" || exhaustPack === "turbo_pop" || ep.isAi) {
      const spool = ctx.createOscillator();
      spool.type = "sine";
      const targetHz = Math.max(1700, Math.min(5200, ep.spoolFreqHz || 3150));
      spool.frequency.setValueAtTime(targetHz * 0.42, now + 0.04);
      spool.frequency.exponentialRampToValueAtTime(targetHz, now + 0.44);
      spool.frequency.exponentialRampToValueAtTime(targetHz * 0.65, now + 0.62);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.001, now + 0.04);
      sg.gain.linearRampToValueAtTime(Math.min(0.14, 0.065 * Math.max(0.8, ep.turboBoost)), now + 0.42);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      spool.connect(sg); sg.connect(buses.engine);
      spool.start(now + 0.04); spool.stop(now + 0.68);
    }

    // 2. Lift-off BOV + authentic STUTUTU flutter + explosive popcorn/fire barrage
    setTimeout(() => {
      if (ep.turboBoost > 0.15 || exhaustPack === "popcorn_fire" || exhaustPack === "turbo_pop" || ep.isAi) {
        playBlowOff({ allowPaused: true });
        playWastegateFlutter({ allowPaused: true });
      }
      triggerExhaustPop(1.38, { crackCount: 4, isDownshift: true, allowPaused: true });
    }, 430);
    return true;
  }

  function playGlassShatter(intensity = 0.7, pan = 0) {
    if (!ctx || !unlocked || paused || !noiseBuf) return;
    const now = ctx.currentTime;
    const shards = [3450, 4480, 5620, 6580];
    shards.forEach((hz, idx) => {
      const delay = idx * 0.026 + Math.random() * 0.020;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(hz + (Math.random() - 0.5) * 340, now + delay);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11 * intensity, now + delay);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.16);
      osc.connect(g);
      connectWithSpatial(g, "sfx", pan + (Math.random() - 0.5) * 0.25);
      osc.start(now + delay);
      osc.stop(now + delay + 0.18);
    });
    // High-frequency glass spray burst
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 4200;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.20 * intensity, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    src.connect(hp); hp.connect(ng); connectWithSpatial(ng, "sfx", pan);
    src.start(now); src.stop(now + 0.27);
  }

  function playScrape(tangentSpeed = 8, pan = 0) {
    if (!ctx || !unlocked || paused || !noiseBuf) return;
    const now = ctx.currentTime;
    if (now - lastScrapeTime < 0.085) return;
    lastScrapeTime = now;
    const amp = Math.min(0.36, Math.max(0.07, tangentSpeed / 30 * 0.30));

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1450 + Math.random() * 620, now);
    bp.Q.value = 3.0;
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeSaturationCurve(2.6);
    const g = ctx.createGain();
    g.gain.setValueAtTime(amp, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    src.connect(bp); bp.connect(shaper); shaper.connect(g); connectWithSpatial(g, "sfx", pan);
    src.start(now); src.stop(now + 0.16);
  }

  // 3D Doppler Pass-By Air Whoosh on Close Overtakes ("Kıl Payı / Makas")
  function playNearMissWhoosh(pan = 0, speedKmh = 80) {
    if (!ctx || !unlocked || paused || !noiseBuf || settings.masterMuted) return;
    const now = ctx.currentTime;
    if (now - lastWhooshTime < 0.24) return;
    lastWhooshTime = now;
    const spdNorm = Math.max(0.4, Math.min(1.25, speedKmh / 90));
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(340, now);
    bp.frequency.exponentialRampToValueAtTime(1250 * spdNorm, now + 0.085);
    bp.frequency.exponentialRampToValueAtTime(210, now + 0.26);
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28 * spdNorm, now + 0.075);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    if (ctx.createStereoPanner) {
      const pNode = ctx.createStereoPanner();
      const sPan = Math.max(-0.9, Math.min(0.9, pan));
      pNode.pan.setValueAtTime(sPan, now);
      pNode.pan.linearRampToValueAtTime(sPan * 0.25, now + 0.26);
      src.connect(bp); bp.connect(g); g.connect(pNode); pNode.connect(buses.sfx);
    } else {
      src.connect(bp); bp.connect(g); g.connect(buses.sfx);
    }
    src.start(now); src.stop(now + 0.29);
  }

  // 3D Spatial Multi-Layer Crash DSP (sample layer + chest thud + 2-stage crumpled sheet-metal + chassis modal ring + glass + wheel/shock)
  function playCrash(severityOrForce, opts = {}) {
    if (!ctx || !unlocked || paused || settings.masterMuted) return;
    const now = ctx.currentTime;
    const pitchVar = 0.93 + Math.random() * 0.14;
    const pan = Math.max(-0.92, Math.min(0.92, Number(opts.pan) || 0));

    let intensity = 0.35;
    if (typeof severityOrForce === "number") {
      intensity = Math.max(0.22, Math.min(1.0, (severityOrForce - 2) / 20));
    } else if (severityOrForce === "heavy") {
      intensity = 0.94;
    } else if (severityOrForce === "med") {
      intensity = 0.58;
    } else {
      intensity = 0.28;
    }

    crashAlternate = 1 - crashAlternate;
    const crashKey = intensity >= 0.52 ? (crashAlternate === 0 ? "crash_2" : "crash_1") : "crash_1";
    playSample(crashKey, "sfx", {
      rate: pitchVar,
      gain: Math.min(0.96, 0.42 + intensity * 0.54),
      pan,
      duration: intensity >= 0.65 ? 1.55 : 0.95,
      attack: 0.006,
      release: 0.16
    });

    // 1. Sub-bass structural thud (centered chest impact + slight stereo offset)
    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.setValueAtTime((98 + intensity * 44) * pitchVar, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.22 + intensity * 0.12);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.28 + intensity * 0.50, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.26 + intensity * 0.14);
    sub.connect(og); connectWithSpatial(og, "sfx", pan * 0.5);
    sub.start(now); sub.stop(now + 0.42);

    // 2. Two-stage saturated sheet-metal crumple burst (initial smash + 48ms rebound rattle)
    if (noiseBuf) {
      [0, 0.048].forEach((offset, stageIdx) => {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const f = ctx.createBiquadFilter();
        f.type = "bandpass";
        f.frequency.value = (stageIdx === 0 ? (1420 - intensity * 420) : 920) * pitchVar;
        f.Q.value = stageIdx === 0 ? 1.15 : 1.75;
        const shaper = ctx.createWaveShaper();
        shaper.curve = makeSaturationCurve(2.0 + intensity * 1.4);
        const ng = ctx.createGain();
        const amp = (0.24 + intensity * 0.46) * (stageIdx === 0 ? 1.0 : 0.52);
        ng.gain.setValueAtTime(amp, now + offset);
        ng.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.15 + intensity * 0.22);
        src.connect(f); f.connect(shaper); shaper.connect(ng);
        connectWithSpatial(ng, "sfx", pan);
        src.start(now + offset); src.stop(now + offset + 0.40);
      });
    }

    // 3. Resonant chassis metal plate modes (non-harmonic metallic crunch)
    [242, 468, 815].forEach((baseHz, idx) => {
      const clang = ctx.createOscillator();
      clang.type = "triangle";
      clang.frequency.setValueAtTime(baseHz * pitchVar, now);
      clang.frequency.exponentialRampToValueAtTime(baseHz * 0.72 * pitchVar, now + 0.16);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = baseHz * 1.1;
      bp.Q.value = 3.2;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime((0.10 + intensity * 0.14) / (idx + 1), now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.15 + intensity * 0.12);
      clang.connect(bp); bp.connect(cg); connectWithSpatial(cg, "sfx", pan);
      clang.start(now); clang.stop(now + 0.30);
    });

    // 4. Glass shatter, axle/wheel snap & suspension bottom-out hiss
    if (opts.glass || intensity >= 0.65) {
      playGlassShatter(Math.max(0.45, intensity), pan);
    }
    if (opts.wheel) {
      const snap = ctx.createOscillator();
      snap.type = "sawtooth";
      snap.frequency.setValueAtTime(220, now + 0.03);
      snap.frequency.exponentialRampToValueAtTime(52, now + 0.24);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.34, now + 0.03);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      snap.connect(sg); connectWithSpatial(sg, "sfx", pan);
      snap.start(now + 0.03); snap.stop(now + 0.27);
    }
    if (opts.scrape) {
      playScrape(14, pan);
    }

    if (intensity >= 0.72) {
      hitStopTimer = 0.14;
      if (buses.music) {
        buses.music.gain.setValueAtTime(settings.musicVol * 0.25, now);
        buses.music.gain.setTargetAtTime(settings.musicVol * 0.55, now + 0.18, 0.14);
      }
    }
  }

  function playTireBlowout(pan = 0) {
    if (!ctx || !unlocked || paused || settings.masterMuted) return;
    const now = ctx.currentTime;
    const p = Math.max(-0.92, Math.min(0.92, Number(pan) || 0));
    playSample("crash_light", "sfx", 1.18, 0.72);

    // Sharp rubber blowout pop
    const pop = ctx.createOscillator();
    pop.type = "triangle";
    pop.frequency.setValueAtTime(210, now);
    pop.frequency.exponentialRampToValueAtTime(34, now + 0.16);
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.62, now);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    pop.connect(pg); connectWithSpatial(pg, "sfx", p);
    pop.start(now); pop.stop(now + 0.21);

    // Pressurized air hiss + metallic spike ping
    if (noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(3600, now);
      bp.frequency.exponentialRampToValueAtTime(980, now + 0.48);
      bp.Q.value = 1.4;
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(0.44, now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      src.connect(bp); bp.connect(hg); connectWithSpatial(hg, "sfx", p);
      src.start(now); src.stop(now + 0.55);
    }
    const rim = ctx.createOscillator();
    rim.type = "sawtooth";
    rim.frequency.setValueAtTime(640, now + 0.02);
    rim.frequency.exponentialRampToValueAtTime(290, now + 0.24);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.18, now + 0.02);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    rim.connect(rg); connectWithSpatial(rg, "sfx", p);
    rim.start(now + 0.02); rim.stop(now + 0.28);
  }

  function playBarricadeSmash(pan = 0) {
    if (!ctx || !unlocked || paused || settings.masterMuted) return;
    const now = ctx.currentTime;
    const p = Math.max(-0.92, Math.min(0.92, Number(pan) || 0));
    playSample("crash_light", "sfx", 0.94 + Math.random() * 0.12, 0.58);
    if (noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1150;
      bp.Q.value = 1.1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.38, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      src.connect(bp); bp.connect(g); connectWithSpatial(g, "sfx", p);
      src.start(now); src.stop(now + 0.26);
    }
    const knock = ctx.createOscillator();
    knock.type = "square";
    knock.frequency.setValueAtTime(280, now);
    knock.frequency.exponentialRampToValueAtTime(75, now + 0.13);
    const kg = ctx.createGain();
    kg.gain.setValueAtTime(0.24, now);
    kg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    knock.connect(kg); connectWithSpatial(kg, "sfx", p);
    knock.start(now); knock.stop(now + 0.15);
  }

  function playUi(type) {
    if (!ctx || !unlocked || !type || type === "none" || type === "silent") return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    if (type === "splash_intro") {
      // High-impact cinematic launch boom + rising ignition whoosh
      osc.type = "sine";
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.45);
      g.gain.setValueAtTime(0.36, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(g); g.connect(buses.ui);
      osc.start(now); osc.stop(now + 0.50);

      const rev = ctx.createOscillator();
      rev.type = "sawtooth";
      rev.frequency.setValueAtTime(58, now + 0.04);
      rev.frequency.exponentialRampToValueAtTime(245, now + 0.52);
      const rf = ctx.createBiquadFilter();
      rf.type = "lowpass";
      rf.frequency.setValueAtTime(420, now + 0.04);
      rf.frequency.exponentialRampToValueAtTime(1800, now + 0.48);
      const rg = ctx.createGain();
      rg.gain.setValueAtTime(0.001, now + 0.04);
      rg.gain.linearRampToValueAtTime(0.18, now + 0.16);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
      rev.connect(rf); rf.connect(rg); rg.connect(buses.ui);
      rev.start(now + 0.04); rev.stop(now + 0.58);
    } else if (type === "ignition") {
      const meta = sampleMeta.start_drive_away;
      const played = playSample("start_drive_away", "engine", {
        rate: 1.02,
        gain: 0.72,
        offset: meta ? meta.start : 0,
        duration: 1.85,
        attack: 0.02,
        release: 0.35
      });
      if (!played) {
        // Starter motor crank + carburetor fire-up fallback
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(62, now);
        osc.frequency.linearRampToValueAtTime(84, now + 0.12);
        osc.frequency.exponentialRampToValueAtTime(225, now + 0.34);
        g.gain.setValueAtTime(0.28, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.connect(g); g.connect(buses.ui);
        osc.start(now); osc.stop(now + 0.44);
      }
    } else if (type === "spray") {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 3600;
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      src.connect(f); f.connect(g); g.connect(buses.ui);
      src.start(now); src.stop(now + 0.23);
    } else if (type === "wrench") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.setValueAtTime(1240, now + 0.04);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(g); g.connect(buses.ui);
      osc.start(now); osc.stop(now + 0.13);
    } else if (type === "combo") {
      const hicaz = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25, 587.33];
      const freq = hicaz[Math.floor(Math.random() * hicaz.length)];
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g); g.connect(buses.ui);
      osc.start(now); osc.stop(now + 0.2);
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.045);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(g); g.connect(buses.ui);
      osc.start(now); osc.stop(now + 0.06);
    }
  }

  function playHorn(shortChirp = false) {
    if (!ctx || !unlocked || paused || settings.masterMuted) return;
    const now = ctx.currentTime;
    const dur = shortChirp ? 0.11 : 0.24;
    // Crisp high-beam relay click
    const clk = ctx.createOscillator();
    clk.type = "square";
    clk.frequency.setValueAtTime(1680, now);
    clk.frequency.exponentialRampToValueAtTime(620, now + 0.018);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.14, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
    clk.connect(cg); cg.connect(buses.ui);
    clk.start(now); clk.stop(now + 0.028);

    // Classic Turkish Tofaş twin-tone Fiamm horn (412 Hz + 518 Hz)
    [412, 518].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = freq * 2.1;
      bp.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.13, now + 0.012);
      g.gain.setValueAtTime(idx === 0 ? 0.15 : 0.12, now + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(bp); bp.connect(g); g.connect(buses.sfx);
      osc.start(now); osc.stop(now + dur + 0.02);
    });
  }

  function playShockwave() {
    if (!ctx || !unlocked || paused) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.55);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.6, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(g); g.connect(buses.sfx);
    osc.start(now); osc.stop(now + 0.62);
  }

  function maybePlayCulturalAmbience(nowSec) {
    if (!ctx || !unlocked || paused || !settings.culturalAmbience) return;
    if (currentMode !== "playing" || (currentPacing !== "NEFES" && currentWanted > 0)) return;
    if (nowSec - lastCulturalTime < 16) return;
    lastCulturalTime = nowSec;

    const now = ctx.currentTime;
    if (currentCity === "istanbul" && Math.random() < 0.6) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1350, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.26);
      osc.frequency.exponentialRampToValueAtTime(1280, now + 0.42);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(g); g.connect(buses.ambience);
      osc.start(now); osc.stop(now + 0.58);
    } else {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 520;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.045, now + 0.9);
      g.gain.exponentialRampToValueAtTime(0.001, now + 3.4);
      const o1 = ctx.createOscillator();
      o1.type = "sine";
      o1.frequency.setValueAtTime(220, now);
      o1.frequency.linearRampToValueAtTime(233.08, now + 1.5);
      o1.frequency.linearRampToValueAtTime(196, now + 3.0);
      o1.connect(f); f.connect(g); g.connect(buses.ambience);
      o1.start(now); o1.stop(now + 3.5);
    }
  }

  function stepMenuTensionMusic(dt) {
    if (!ctx || !unlocked || paused || currentMode !== "menu" || externalRadioActive || settings.menuRadioEnabled || !buses.tension) return;
    const stepDur = 60 / 106 / 2; // Driving 106 BPM pursuit tension 8th-notes
    tensionClock += dt;
    const stepIdx = Math.floor(tensionClock / stepDur);
    if (stepIdx === lastTensionStep) return;
    lastTensionStep = stepIdx;

    const now = ctx.currentTime;
    const barStep = stepIdx % 16;
    const barNum = Math.floor(stepIdx / 16) % 4;

    // 1. Dark Cinema Strings Pad (D minor / Hicaz brooding swell)
    if (barStep === 0 || barStep === 8) {
      const rootHz = barNum === 2 ? 155.56 : (barNum === 3 ? 130.81 : 146.83); // D3 -> Eb3 -> C3 tension shift
      [1.0, 1.498].forEach((ratio, idx) => {
        const pad = ctx.createOscillator();
        pad.type = idx === 0 ? "sawtooth" : "triangle";
        pad.frequency.value = rootHz * ratio;
        const pf = ctx.createBiquadFilter();
        pf.type = "lowpass";
        pf.frequency.setValueAtTime(280, now);
        pf.frequency.linearRampToValueAtTime(720, now + stepDur * 4);
        pf.frequency.exponentialRampToValueAtTime(240, now + stepDur * 7.8);
        const pg = ctx.createGain();
        pg.gain.setValueAtTime(0.001, now);
        pg.gain.linearRampToValueAtTime(idx === 0 ? 0.085 : 0.065, now + 0.36);
        pg.gain.exponentialRampToValueAtTime(0.001, now + stepDur * 7.9);
        pad.connect(pf); pf.connect(pg); pg.connect(buses.tension);
        pad.start(now); pad.stop(now + stepDur * 8.1);
      });
    }

    // 2. Deep Taiko / Sub-Bass Pursuit Pulse
    if (barStep === 0 || barStep === 6 || barStep === 10) {
      const kick = ctx.createOscillator();
      kick.type = "sine";
      kick.frequency.setValueAtTime(barStep === 0 ? 112 : 86, now);
      kick.frequency.exponentialRampToValueAtTime(36, now + 0.22);
      const kg = ctx.createGain();
      kg.gain.setValueAtTime(barStep === 0 ? 0.28 : 0.19, now);
      kg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      kick.connect(kg); kg.connect(buses.tension);
      kick.start(now); kick.stop(now + 0.26);
    }

    // 3. Relentless Low-End Driving Bass Ostinato
    const bassSeq = [73.42, 73.42, 77.78, 73.42, 87.31, 77.78, 73.42, 65.41];
    const bFreq = bassSeq[barStep % bassSeq.length] * (barNum === 2 ? 1.059 : 1.0);
    const bOsc = ctx.createOscillator();
    bOsc.type = "sawtooth";
    bOsc.frequency.value = bFreq;
    const bf = ctx.createBiquadFilter();
    bf.type = "lowpass";
    bf.Q.value = 2.6;
    bf.frequency.setValueAtTime(340, now);
    bf.frequency.exponentialRampToValueAtTime(140, now + stepDur * 0.85);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.001, now);
    bg.gain.linearRampToValueAtTime(barStep % 2 === 0 ? 0.13 : 0.085, now + 0.015);
    bg.gain.exponentialRampToValueAtTime(0.001, now + stepDur * 0.92);
    bOsc.connect(bf); bf.connect(bg); bg.connect(buses.tension);
    bOsc.start(now); bOsc.stop(now + stepDur);

    // 4. Tactical Clockwork / Rim Tick + Distant Radar Sonar Ping
    if (noiseBuf && (barStep % 2 === 1 || barStep === 12)) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const tf = ctx.createBiquadFilter();
      tf.type = "bandpass";
      tf.frequency.value = barStep === 12 ? 3200 : 5400;
      tf.Q.value = 3.5;
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(barStep === 12 ? 0.075 : 0.038, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      src.connect(tf); tf.connect(tg); tg.connect(buses.tension);
      src.start(now); src.stop(now + 0.055);
    }

    // 5. Sparse Haunting Night-Pursuit Motif + Sonar Riser
    if (barStep === 0 || barStep === 3 || barStep === 6 || barStep === 11 || barStep === 14) {
      const motif = [587.33, 622.25, 587.33, 554.37, 440.0, 466.16, 440.0, 392.0];
      const mFreq = motif[(stepIdx + barNum) % motif.length];
      const lead = ctx.createOscillator();
      lead.type = "triangle";
      lead.frequency.setValueAtTime(mFreq, now);
      const lf = ctx.createBiquadFilter();
      lf.type = "bandpass";
      lf.frequency.value = 1100;
      lf.Q.value = 1.2;
      const lg = ctx.createGain();
      lg.gain.setValueAtTime(0.001, now);
      lg.gain.linearRampToValueAtTime(0.068, now + 0.025);
      lg.gain.exponentialRampToValueAtTime(0.001, now + stepDur * 1.9);
      lead.connect(lf); lf.connect(lg); lg.connect(buses.tension);
      lead.start(now); lead.stop(now + stepDur * 2.0);
    }

    if (barNum % 2 === 1 && barStep === 12) {
      const sonar = ctx.createOscillator();
      sonar.type = "sine";
      sonar.frequency.setValueAtTime(932.33, now);
      sonar.frequency.exponentialRampToValueAtTime(880.0, now + 0.55);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(0.048, now + 0.03);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      sonar.connect(sg); sg.connect(buses.tension);
      sonar.start(now); sonar.stop(now + 0.68);
    }
  }

  function stepMusic(dt) {
    if (!ctx || !unlocked || paused || externalRadioActive || !radioOn || settings.radioStation === "off" || isMusicSilenced()) return;
    // 0: Arabesk FM (104 BPM Hicaz), 1: Türkçe Pop (122 BPM Dance), 2: Türkü Radyo (102 BPM Bağlama & Darbuka)
    const baseBpmByStation = [104, 122, 102];
    const stationBpm = baseBpmByStation[currentStation] || 106;
    const bpm = currentMode === "menu" ? Math.min(94, stationBpm) : (currentMode === "garage" ? Math.min(100, stationBpm) : (stationBpm + currentWanted * 2.2));
    const stepDur = 60 / bpm / 2;
    musicClock += dt;
    const stepIdx = Math.floor(musicClock / stepDur);
    if (stepIdx === lastMusicStep) return;
    lastMusicStep = stepIdx;

    const now = ctx.currentTime;
    const muffleCutoff = currentPinDown > 0.12 ? 500 : (currentStation === 0 ? 1180 : (currentStation === 2 ? 2150 : 1850));
    const scales = [
      [146.83, 155.56, 185.0, 196.0, 220.0, 233.08, 261.63], // 0: Arabesk Hicaz
      [130.81, 164.81, 196.0, 220.0, 174.61, 196.0, 146.83], // 1: Türkçe Pop Dance
      [146.83, 164.81, 174.61, 196.0, 220.0, 233.08, 261.63] // 2: Türkü Radyo (Hüseyni / Uşşak)
    ];
    const bassScale = scales[currentStation] || scales[0];
    const leadScale = currentStation === 1
      ? [261.63, 293.66, 329.63, 392.00, 440.00, 392.00, 329.63, 293.66]
      : (currentStation === 2
        ? [293.66, 329.63, 349.23, 392.00, 440.00, 392.00, 349.23, 329.63] // Bağlama tezeneli melodik dizi
        : [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25, 587.33]);
    const arabeskPattern = [0, 3, 2, 1, 0, 4, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0];
    const turkuPattern =   [0, 2, 3, 4, 3, 2, 1, 0, 2, 4, 5, 4, 3, 1, 2, 0];

    const barStep = stepIdx % 16;

    if (barStep === 0) {
      const pad = ctx.createOscillator();
      pad.type = currentStation === 2 ? "sine" : "triangle";
      pad.frequency.value = bassScale[0] * (currentStation === 2 ? 0.5 : 1.0); // Bağlama dem sesi
      const pf = ctx.createBiquadFilter();
      pf.type = "lowpass";
      pf.frequency.value = currentPinDown > 0.12 ? 420 : (hitStopTimer > 0 ? 450 : 720);
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(0.001, now);
      pg.gain.linearRampToValueAtTime(currentStation === 2 ? 0.065 : 0.08, now + 0.32);
      pg.gain.exponentialRampToValueAtTime(0.001, now + stepDur * 15);
      pad.connect(pf); pf.connect(pg); pg.connect(buses.music);
      pad.start(now); pad.stop(now + stepDur * 15.5);
    }

    if (currentMode !== "menu" || currentPinDown > 0.1) {
      const isKick = currentStation === 2
        ? (barStep === 0 || barStep === 5 || barStep === 8 || barStep === 13) // 9/8 & aksak Türkü bendir vurgusu
        : (barStep % 4 === 0 || (currentCity === "istanbul" && barStep % 8 === 6));
      if (isKick) {
        const kick = ctx.createOscillator();
        kick.type = "sine";
        kick.frequency.setValueAtTime(currentStation === 2 ? 128 : (barStep % 4 === 0 ? 115 : 190), now);
        kick.frequency.exponentialRampToValueAtTime(currentStation === 2 ? 52 : 42, now + 0.11);
        const kg = ctx.createGain();
        kg.gain.setValueAtTime(currentPinDown > 0.2 ? 0.22 : (currentStation === 2 ? 0.16 : 0.15), now);
        kg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        kick.connect(kg); kg.connect(buses.music);
        kick.start(now); kick.stop(now + 0.15);
      }
      const isHat = currentStation === 2
        ? (barStep === 2 || barStep === 4 || barStep === 10 || barStep === 14) // Darbuka tek / zil
        : (barStep % 2 === 1);
      if (isHat && currentPinDown < 0.25) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const hf = ctx.createBiquadFilter();
        hf.type = currentStation === 2 ? "bandpass" : "highpass";
        hf.frequency.value = currentStation === 2 ? 2350 : 4800;
        const hg = ctx.createGain();
        hg.gain.setValueAtTime(currentStation === 2 ? 0.062 : 0.045, now);
        hg.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        src.connect(hf); hf.connect(hg); hg.connect(buses.music);
        src.start(now); src.stop(now + 0.06);
      }
    }

    if (currentPinDown < 0.25 && (barStep % 2 === 0 || currentStation === 0 || currentStation === 2)) {
      if (currentStation === 2) {
        // Türkü Radyo: Çift-telli Bağlama Tezene Pluck + Oktav Parlaklığı
        const noteHz = leadScale[turkuPattern[barStep]];
        [1.0, 2.0].forEach((mult, idx) => {
          const saz = ctx.createOscillator();
          saz.type = idx === 0 ? "triangle" : "sine";
          saz.frequency.setValueAtTime(noteHz * mult, now);
          if (idx === 0 && (barStep % 4 === 0)) {
            saz.frequency.linearRampToValueAtTime(noteHz * 1.015, now + 0.06);
          }
          const sf = ctx.createBiquadFilter();
          sf.type = "bandpass";
          sf.frequency.value = idx === 0 ? 1150 : 2100;
          sf.Q.value = 0.9;
          const sg = ctx.createGain();
          const peak = idx === 0 ? 0.105 : 0.045;
          sg.gain.setValueAtTime(0.001, now);
          sg.gain.linearRampToValueAtTime(peak, now + 0.009);
          sg.gain.exponentialRampToValueAtTime(0.001, now + stepDur * (barStep % 2 === 0 ? 1.5 : 0.85));
          saz.connect(sf); sf.connect(sg); sg.connect(buses.music);
          saz.start(now); saz.stop(now + stepDur * 1.6);
        });
      } else {
        const bOsc = ctx.createOscillator();
        bOsc.type = currentStation === 0 ? "sawtooth" : "square";
        const noteHz = currentStation === 0
          ? leadScale[arabeskPattern[barStep]]
          : bassScale[(stepIdx >> 1) % bassScale.length];
        bOsc.frequency.setValueAtTime(noteHz, now);
        if (currentStation === 0) {
          bOsc.frequency.linearRampToValueAtTime(noteHz * 1.012, now + 0.14);
        }
        const bf = ctx.createBiquadFilter();
        bf.type = "lowpass";
        bf.frequency.value = muffleCutoff;
        const bg = ctx.createGain();
        bg.gain.setValueAtTime(0.001, now);
        bg.gain.linearRampToValueAtTime(currentStation === 0 ? 0.10 : 0.11, now + 0.025);
        bg.gain.exponentialRampToValueAtTime(0.001, now + stepDur * 1.4);
        bOsc.connect(bf); bf.connect(bg); bg.connect(buses.music);
        bOsc.start(now); bOsc.stop(now + stepDur * 1.5);
      }
    }

    if (currentMode === "playing" && (currentWanted >= 2 || currentPacing === "ZIRVE" || currentStation === 1) && currentPinDown < 0.25) {
      if (barStep % 3 === 0 || (currentWanted >= 4 && barStep % 2 === 0)) {
        const lOsc = ctx.createOscillator();
        lOsc.type = currentStation === 1 ? "triangle" : (currentStation === 2 ? "sine" : "sawtooth");
        const note = leadScale[(stepIdx * 3 + (currentCity === "ankara" ? 2 : 0)) % leadScale.length];
        lOsc.frequency.setValueAtTime(note, now);
        lOsc.frequency.linearRampToValueAtTime(note * 1.01, now + 0.12);
        const lf = ctx.createBiquadFilter();
        lf.type = "lowpass";
        lf.frequency.value = muffleCutoff;
        const lg = ctx.createGain();
        lg.gain.setValueAtTime(currentStation === 2 ? 0.048 : 0.06, now);
        lg.gain.exponentialRampToValueAtTime(0.001, now + stepDur * 1.4);
        lOsc.connect(lf); lf.connect(lg); lg.connect(buses.music);
        lOsc.start(now); lOsc.stop(now + stepDur * 1.5);
      }
    }
  }

  function update(dt, telemetry) {
    if (!ctx || !unlocked || paused) return;
    const now = ctx.currentTime;
    if (hitStopTimer > 0) hitStopTimer = Math.max(0, hitStopTimer - dt);
    if (araGazTimer > 0) araGazTimer = Math.max(0, araGazTimer - dt);
    if (shiftDipTimer > 0) shiftDipTimer = Math.max(0, shiftDipTimer - dt);
    if (revSpikeTimer > 0) revSpikeTimer = Math.max(0, revSpikeTimer - dt);

    currentWanted = telemetry.wantedLevel || 1;
    currentPacing = telemetry.pacing || "BIRIKIM";
    currentPinDown = telemetry.pinDown || 0;

    if (streetVerbGain) {
      const targetVerb = telemetry.inUnderpass ? 0.44 : 0.16;
      streetVerbGain.gain.setTargetAtTime(targetVerb, now, 0.14);
    }

    const speed = telemetry.speedKmh || 0;
    const gear = telemetry.gear || "N";
    const isThrottling = telemetry.throttle !== false;
    const wheelsLost = telemetry.wheelsLost || 0;
    const engineFire = !!telemetry.engineFire;
    const slipVal = telemetry.slip || 0;
    if (typeof telemetry.turboLevel === "number") turboLevel = telemetry.turboLevel;
    if (telemetry.exhaustPack) setExhaustPack(telemetry.exhaustPack);
    const ep = getActiveExhaustSpec();
    const hasTurbo = turboLevel > 0 || carProfile === "egea" || exhaustPack === "turbo_pop" || exhaustPack === "popcorn_fire" || ep.turboBoost > 0.35 || ep.isAi;

    // Visceral 3-Stage Gear-Shift & Intelligent Telemetry Ara-Gaz Director
    if (currentMode === "playing" || currentMode === "calibration") {
      // Standing launch drive-away swell (0 -> moving in D1 under throttle)
      if (isThrottling && prevSpeedKmh < 6 && speed >= 6 && gear === "D1" && (now - lastLaunchSampleTime) > 5.0) {
        lastLaunchSampleTime = now;
        const mStart = sampleMeta.start_drive_away;
        playSample("start_drive_away", "engine", {
          rate: 0.98 + (carProfile === "serce" ? 0.08 : 0),
          gain: 0.46,
          offset: mStart ? Math.min(mStart.end - 0.5, mStart.start + 0.55) : 0.55,
          duration: 1.55,
          attack: 0.04,
          release: 0.42,
          filterHz: 2400
        });
      }

      if (gear !== prevGear) {
        const gRank = g => (g === "R" ? -1 : (g === "N" ? 0 : (parseInt(g.slice(1), 10) || 1)));
        const curR = gRank(gear), prevR = gRank(prevGear);
        const isDown = curR < prevR;
        if (gear !== "N" && prevGear !== "N") {
          playShiftClunk(isDown, gear === "R");
          if (curR > prevR && speed > 22) {
            shiftDipTimer = 0.17;
            if (hasTurbo) {
              playBlowOff();
              playWastegateFlutter();
            }
          } else if (curR < prevR && curR > 0 && speed > 24) {
            revSpikeTimer = Math.max(revSpikeTimer, 0.22);
            if ((now - lastSmartAraGazTime) > 0.45) {
              lastSmartAraGazTime = now;
              playDownshiftBlip(0.85, prevR - curR);
            }
          }
        }
        prevGear = gear;
      }

      // Adaptive corner-entry / drift clutch-kick ara-gaz blip
      if (currentMode === "playing" && speed > 36 && slipVal > 0.34 && (!prevThrottle && isThrottling) && (now - lastSmartAraGazTime) > 1.5) {
        lastSmartAraGazTime = now;
        triggerAraGaz(0.68, { short: true, noPop: false });
      }

      // Hard-braking tire screech + deceleration rev sample
      const isBrakingNow = !!telemetry.braking;
      if (currentMode === "playing" && isBrakingNow && speed > 44 && (slipVal > 0.28 || !prevBraking) && (now - lastBrakeScreechTime) > 2.4) {
        lastBrakeScreechTime = now;
        const mScreech = sampleMeta.stop_screech_rev;
        const wetGain = telemetry.surface === "wet" ? 0.55 : (telemetry.surface === "snow" ? 0.30 : 1.0);
        playSample("stop_screech_rev", "sfx", {
          rate: 0.92 + Math.min(0.28, speed * 0.0022),
          gain: 0.54 * wetGain,
          offset: mScreech ? mScreech.start : 0.08,
          duration: 1.45,
          attack: 0.03,
          release: 0.35,
          filterHz: telemetry.surface === "wet" ? 1850 : 3400
        });
      }

      if (prevThrottle && !isThrottling && speed > 32 && (now - lastDecelPopTime) > 0.52) {
        lastDecelPopTime = now;
        if (hasTurbo && speed > 52) {
          playBlowOff();
          playWastegateFlutter();
        }
      }
      prevThrottle = isThrottling;
      prevSpeedKmh = speed;
      prevBraking = isBrakingNow;
    }

    // 1. Update 4-Cylinder Combustion, Firing-Order Lope, Gearbox Whine & Induction Synth
    if (engGain && engOsc1 && engOscDet && engOsc2 && engOsc3 && engSubOsc) {
      if (currentMode === "playing" || currentMode === "calibration" || currentMode === "menu" || currentMode === "garage") {
        let targetRpm = 0.10 + Math.sin(now * 8.2) * 0.018;
        const gearNum = gear === "R" ? 1 : (gear.startsWith("D") ? parseInt(gear.slice(1), 10) || 1 : 0);
        if (currentMode === "playing" || currentMode === "calibration") {
          if (typeof telemetry.rpm === "number") {
            targetRpm = telemetry.rpm;
          } else if (gearNum === 0) {
            const idleCam = Math.sin(now * 9.5) * 0.022;
            targetRpm = 0.15 + (isThrottling ? 0.36 : 0) + idleCam;
          } else {
            const gearLowKmh = [0, 0, 21, 45, 73, 102];
            const gearHighKmh = [0, 48, 84, 119, 155, 198];
            const lo = gearLowKmh[gearNum] || 0;
            const hi = gearHighKmh[gearNum] || 160;
            const inGearFrac = Math.max(0, Math.min(1.06, (speed - lo) / Math.max(22, hi - lo)));
            const slipSpinBoost = Math.min(0.24, slipVal * 0.24 * (isThrottling ? 1.0 : 0.35));
            const loadBoost = isThrottling ? 0.09 : -0.05;
            targetRpm = 0.20 + inGearFrac * 0.70 + slipSpinBoost + loadBoost + (telemetry.nosActive ? 0.12 : 0);
          }
          if (shiftDipTimer > 0) targetRpm *= 0.72;
          if (revSpikeTimer > 0) targetRpm = Math.min(1.06, targetRpm + 0.24);
        }
        if (araGazTimer > 0) targetRpm = Math.min(1.06, targetRpm + 0.38);
        targetRpm = Math.max(0.08, Math.min(1.12, targetRpm));
        const rpmAttack = targetRpm > rpmSmooth ? 18.5 : 13.5;
        rpmSmooth += (targetRpm - rpmSmooth) * Math.min(1, dt * rpmAttack);

        // Redline fuel-cut limiter bounce (visual/audio redline pops are triggered synchronously in physics_ai)
        let limiterCut = 1.0;
        if (currentMode === "playing" && isThrottling && rpmSmooth > 0.95 && gearNum > 0 && gearNum < 5 && (now - lastLimiterTime) > 0.092) {
          lastLimiterTime = now;
          limiterCut = 0.56;
        }
        const shiftTorqueCut = (shiftDipTimer > 0 || telemetry.shiftCut) ? 0.44 : 1.0;

        const baseHz = carProfile === "egea" ? 39
          : (carProfile === "broadway" ? 47
          : (carProfile === "dogan" ? 36
          : (carProfile === "murat131" ? 49
          : (carProfile === "serce" ? 54
          : (carProfile === "kartal" ? 41 : 44)))));
        const microFlutter = (isThrottling ? 0.006 : 0.015) * Math.sin(now * (15 + rpmSmooth * 24));
        const freq = (baseHz + Math.pow(rpmSmooth, 1.08) * 148) * ep.pitchMul * (1 + microFlutter);

        // Damaged engine fire sputter
        let fireDip = 1.0;
        if (engineFire && (now - lastMisfireTime) > 0.22 && Math.random() < 0.35) {
          lastMisfireTime = now;
          fireDip = 0.42;
          triggerExhaustPop(0.35);
        }

        engSubOsc.frequency.setTargetAtTime(freq * 0.5, now, 0.016);
        engOsc1.frequency.setTargetAtTime(freq, now, 0.016);
        engOscDet.frequency.setTargetAtTime(freq * 1.007, now, 0.016);
        engOsc2.frequency.setTargetAtTime(freq * 2.0, now, 0.016);
        engOsc3.frequency.setTargetAtTime(freq * 1.5, now, 0.016);

        if (engLopeOsc && engLopeGain) {
          engLopeOsc.frequency.setTargetAtTime(7.5 + rpmSmooth * 18.5, now, 0.035);
          const lopeDepth = (speed < 14 ? 0.048 : 0.015) * ep.lopeMul;
          engLopeGain.gain.setTargetAtTime(lopeDepth, now, 0.05);
        }

        const targetCutoff = hitStopTimer > 0
          ? 210
          : (220 + ep.cutoffAdd + Math.pow(rpmSmooth, 1.22) * (isThrottling ? 2550 : 720) + (telemetry.nosActive ? 1100 : 0));
        engFilter.frequency.setTargetAtTime(targetCutoff, now, 0.022);
        if (engMidFormant) {
          engMidFormant.frequency.setTargetAtTime(310 + rpmSmooth * 560, now, 0.03);
        }

        const baseEngVol = (currentMode === "playing" || currentMode === "calibration")
          ? (0.19 + rpmSmooth * 0.14 + (isThrottling ? 0.08 : 0)) * ep.volMul * fireDip * limiterCut * shiftTorqueCut
          : 0.075 * ep.volMul;
        const sampleLoaded = !!engineSampleNode && !!engineSampleGain;
        engGain.gain.setTargetAtTime(sampleLoaded ? baseEngVol * 0.34 : baseEngVol, now, 0.028);
        if (sampleLoaded) {
          const sampleRate = Math.max(0.56, Math.min(2.35, 0.62 + Math.pow(rpmSmooth, 0.96) * 1.42 + (telemetry.nosActive ? 0.12 : 0)));
          engineSampleNode.playbackRate.setTargetAtTime(sampleRate, now, 0.026);
          if (engineSampleFilter) {
            const sampleCutoff = isThrottling ? (540 + rpmSmooth * 2750) : (300 + rpmSmooth * 960);
            engineSampleFilter.frequency.setTargetAtTime(sampleCutoff, now, 0.032);
          }
          const loadGain = isThrottling ? 1.24 : 0.72;
          engineSampleGain.gain.setTargetAtTime(baseEngVol * loadGain, now, 0.035);
        }

        if (engIntakeGain && engIntakeFilter) {
          const intakeRaw = (currentMode === "playing" || currentMode === "calibration")
            ? Math.min(0.22, (isThrottling ? 0.055 + rpmSmooth * 0.14 : 0.012) + (telemetry.nosActive ? 0.065 : 0))
            : 0;
          const intakeVol = intakeRaw * (shiftTorqueCut < 0.8 ? 0.25 : 1.0);
          engIntakeFilter.frequency.setTargetAtTime(540 + rpmSmooth * 2180, now, 0.03);
          engIntakeGain.gain.setTargetAtTime(intakeVol, now, 0.032);
        }

        // Mechanical Gearbox & Reverse Whine
        if (gearOsc && gearFilter && gearGain) {
          if ((currentMode === "playing" || currentMode === "calibration") && speed > 4) {
            const isRev = gear === "R";
            const gHz = isRev ? (390 + speed * 14.5) : (190 + gearNum * 38 + speed * 3.8 + rpmSmooth * 105);
            const gVol = isRev ? Math.min(0.14, speed * 0.0042) : Math.min(0.064, speed * 0.00052);
            gearOsc.frequency.setTargetAtTime(gHz, now, 0.025);
            gearFilter.frequency.setTargetAtTime(gHz * 1.4, now, 0.025);
            gearGain.gain.setTargetAtTime(gVol, now, 0.03);
          } else {
            gearGain.gain.setTargetAtTime(0, now, 0.04);
          }
        }

        if (engTurboGain && engTurboOsc) {
          const turboGainMul = Math.max(0.55, Math.min(1.85, 0.72 + (ep.turboBoost || 0.4) * 0.55));
          const spoolPeakHz = Math.max(1700, Math.min(5200, ep.spoolFreqHz || 3150));
          const spoolAmt = (currentMode === "playing" && (hasTurbo || telemetry.nosActive) && isThrottling && rpmSmooth > 0.34 && shiftTorqueCut > 0.8)
            ? Math.min(0.14, (rpmSmooth - 0.32) * turboGainMul * (telemetry.nosActive ? 0.18 : (0.068 + turboLevel * 0.026)))
            : 0;
          engTurboOsc.frequency.setTargetAtTime(spoolPeakHz * (0.48 + rpmSmooth * 0.62), now, 0.04);
          engTurboGain.gain.setTargetAtTime(spoolAmt, now, 0.042);
        }
      } else {
        engGain.gain.setTargetAtTime(0, now, 0.06);
        if (engineSampleGain) engineSampleGain.gain.setTargetAtTime(0, now, 0.06);
        if (engIntakeGain) engIntakeGain.gain.setTargetAtTime(0, now, 0.06);
        if (gearGain) gearGain.gain.setTargetAtTime(0, now, 0.06);
        if (engTurboGain) engTurboGain.gain.setTargetAtTime(0, now, 0.06);
      }
    }

    // Engine fire loop if health < 20% (damagePct >= 80) or engineFire active
    toggleFireSound(engineFire || (telemetry.damagePct || 0) >= 80);

    // 2. Update Multi-Band Tire Screech & Road/Rim Surface Noise
    if (tireGain && tireFilter1 && tireFilter2 && surfGain && surfFilter) {
      if (currentMode === "playing" || currentMode === "calibration") {
        const slip = telemetry.slip || 0;
        const surface = telemetry.surface || "asphalt";
        const onFlat = telemetry.flatTire || false;

        // Rubber screech only on dry/cobble or flat rim
        const wetMute = surface === "wet" ? 0.35 : (surface === "snow" ? 0.15 : 1.0);
        const screechVol = Math.min(0.32, Math.max(0, slip - 0.10) * 0.36 * wetMute);
        const f1 = 920 + Math.min(420, speed * 2.8);
        const f2 = 2050 + Math.min(600, speed * 3.5);
        tireFilter1.frequency.setTargetAtTime(f1, now, 0.03);
        tireFilter2.frequency.setTargetAtTime(f2, now, 0.03);
        tireGain.gain.setTargetAtTime(screechSampleGain ? screechVol * 0.45 : screechVol, now, 0.035);
        if (screechSampleGain && screechSampleNode) {
          screechSampleNode.playbackRate.setTargetAtTime(0.88 + Math.min(0.35, speed * 0.003), now, 0.04);
          screechSampleGain.gain.setTargetAtTime(screechVol * 1.15, now, 0.04);
        }

        // Surface rumble + lost-wheel metallic rim scrape
        let sVol = Math.min(0.095, speed * 0.00075);
        let sFreq = 320;
        if (surface === "cobblestone") {
          sVol = Math.min(0.18, speed * 0.0018);
          sFreq = 360 + Math.sin(now * 46) * 110;
        } else if (surface === "wet") {
          sVol = Math.min(0.20, speed * 0.0019 + slip * 0.12);
          sFreq = 2500;
        } else if (surface === "snow") {
          sVol = Math.min(0.16, speed * 0.0016);
          sFreq = 640;
        }
        if (onFlat || wheelsLost > 0) {
          sVol = Math.max(sVol, (wheelsLost > 0 && speed > 8 ? 0.22 : 0.14));
          sFreq = wheelsLost > 0 ? (1580 + Math.sin(now * 34) * 260) : (480 + Math.sin(now * 28) * 140);
        }
        surfFilter.frequency.setTargetAtTime(sFreq, now, 0.03);
        surfGain.gain.setTargetAtTime(sVol, now, 0.04);
      } else {
        tireGain.gain.setTargetAtTime(0, now, 0.05);
        if (screechSampleGain) screechSampleGain.gain.setTargetAtTime(0, now, 0.05);
        surfGain.gain.setTargetAtTime(0, now, 0.05);
      }
    }

    // 3. Spatial Dual-Oscillator Turkish Police Siren
    if (sirenGain && sirenOsc && sirenOsc2 && sirenDistLp) {
      if (currentMode === "playing" && telemetry.nearestCopDist < 125) {
        const dist = Math.max(4, telemetry.nearestCopDist);
        const vol = Math.max(0, Math.min(0.25, (1 - dist / 120) * 0.25));
        const doppler = 1 + (telemetry.copApproachSpeed || 0) * 0.004;
        const freq = currentWanted <= 1
          ? (Math.floor(now * 2.1) % 2 === 0 ? 685 : 515)
          : 640 + Math.sin(now * (currentWanted >= 3 ? 11 : 7.0)) * 240;
        sirenOsc.frequency.setTargetAtTime(freq * doppler, now, 0.018);
        sirenOsc2.frequency.setTargetAtTime((freq * 1.008) * doppler, now, 0.018);
        sirenDistLp.frequency.setTargetAtTime(1050 + (1 - Math.min(1, dist / 110)) * 2500, now, 0.06);
        sirenGain.gain.setTargetAtTime(vol, now, 0.05);
        if (sirenPan) {
          sirenPan.pan.setTargetAtTime(Math.max(-0.88, Math.min(0.88, telemetry.copPan || 0)), now, 0.05);
        }
      } else {
        sirenGain.gain.setTargetAtTime(0, now, 0.06);
      }
    }

    stepMenuTensionMusic(dt);
    stepMusic(dt);
    maybePlayCulturalAmbience(now);
  }

  return {
    init, unlock, setPaused, shutdown, updateSettings, setMode, setLanguage,
    setMasterMute, setMasterVolume, toggleFireSound, playCountdownBeep, playRaceStart,
    toggleRadio, switchStation, setStation, setExternalRadioActive, getRadioState,
    triggerAraGaz, triggerExhaustPop, playExhaustPop: triggerExhaustPop, setExhaustPack,
    applyAiAcousticProfile, clearAiAcousticProfile, getActiveExhaustSpec, previewExhaustShow, getSampleManifest,
    playNosBurst, playBlowOff, playWastegateFlutter, playNearMissWhoosh, playRadioSquawk, triggerPoliceMegaphone,
    playRepairSound, playCrash, playTireBlowout, playBarricadeSmash, playScrape, playGlassShatter, playUi, playHorn, playShockwave, update
  };
})();
