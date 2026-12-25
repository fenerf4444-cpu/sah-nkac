// Arcade-Sim Drift Physics, Floating Relative Touch-Drag, Police AI & Pacing Director
window.PhysicsAI = (() => {
  const M = window.Math3D;

  const CAR_SPECS = {
    sahin:    { name: "Şahin S",          maxSpeed: 39, accel: 9.8,  driftGrip: 0.90, turnRate: 2.65, mass: 1.0,  doublePerk: false },
    serce:    { name: "Tofaş Serçe",      maxSpeed: 36, accel: 10.8, driftGrip: 0.93, turnRate: 3.10, mass: 0.86, doublePerk: false },
    broadway: { name: "Renault Broadway", maxSpeed: 42, accel: 10.6, driftGrip: 0.88, turnRate: 2.55, mass: 1.18, doublePerk: false },
    egea:     { name: "Fiat Egea Lounge", maxSpeed: 49, accel: 13.0, driftGrip: 0.96, turnRate: 2.85, mass: 1.40, doublePerk: true },
    dogan:    { name: "Doğan SLX",        maxSpeed: 41, accel: 10.2, driftGrip: 0.88, turnRate: 2.45, mass: 1.38, doublePerk: false },
    murat131: { name: "Murat 131",        maxSpeed: 37, accel: 10.0, driftGrip: 0.86, turnRate: 2.95, mass: 0.90, doublePerk: false },
    kartal:   { name: "Kartal",           maxSpeed: 38, accel: 9.2,  driftGrip: 0.89, turnRate: 2.50, mass: 1.25, doublePerk: true }
  };

  const CHAPTERS = [
    // ANKARA (1-12)
    { id: 1,  city: "ankara",   weather: "clear", difficulty: "KOLAY",  title: "Kızılay'da İlk Gece",        mode: "delivery",    targetDeliveries: 2,   timeLimit: 145, desc: "Güvenpark çevresinde 2 acil paketi bırak, ilk ekipten sıyrıl." },
    { id: 2,  city: "ankara",   weather: "day_sunny", difficulty: "KOLAY",  title: "Bahçeli 7. Cadde Turu",      mode: "drift_score", targetDriftScore: 1400, timeLimit: 120, desc: "7. Cadde'nin geniş bulvarında 1.400 drift puanı topla." },
    { id: 3,  city: "ankara",   weather: "clear", difficulty: "KOLAY",  title: "Gece Dolmuşu: Sıhhiye",      mode: "passenger",   targetPassengers: 2,   timeLimit: 155, desc: "Sıhhiye'den aldığın 2 gece yolcusunu Meşrutiyet'e güvenle bırak." },
    { id: 4,  city: "ankara",   weather: "snow",  difficulty: "ORTA",   title: "Tunalı'da Sıcak Sipariş",    mode: "delivery",    targetDeliveries: 3,   timeLimit: 160, desc: "Kış ayazında 3 sıcak siparişi Bestekar ve Tunalı'ya yetiştir." },
    { id: 5,  city: "ankara",   weather: "snow",  difficulty: "ORTA",   title: "Kuğulu Kavşağı Dansı",       mode: "drift_score", targetDriftScore: 2600, timeLimit: 125, desc: "Kuğulu Park çevresinde buzlu asfaltta 2.600 drift puanı yap." },
    { id: 6,  city: "ankara",   weather: "sunset", difficulty: "ORTA",  title: "Dikmen Yokuşu Kaçışı",       mode: "survival",    targetTime: 85,             desc: "Dikmen yokuşundan aşağı 85 sn boyunca yakalanmadan in." },
    { id: 7,  city: "ankara",   weather: "snow",  difficulty: "ORTA",   title: "Esat Dörtyol Taksi",         mode: "passenger",   targetPassengers: 3,   timeLimit: 175, desc: "Esat'ta mahsur kalan 3 yolcuyu Kızılay durağına ulaştır." },
    { id: 8,  city: "ankara",   weather: "clear", difficulty: "ZOR",    title: "İnönü Bulvarı Barikatı",     mode: "takedown",    targetTakedowns: 2,    timeLimit: 135, desc: "Önünü kesen 2 devriye aracını kafa kafaya devirip yolu aç!" },
    { id: 9,  city: "ankara",   weather: "snow",  difficulty: "ZOR",    title: "Ulus–Kale Labirenti",        mode: "survival",    targetTime: 105,            desc: "Arnavut kaldırımında barikatları aş, 105 sn dayan." },
    { id: 10, city: "ankara",   weather: "snow",  difficulty: "ZOR",    title: "Kocatepe Ekspres Kargo",     mode: "delivery",    targetDeliveries: 4,   timeLimit: 175, desc: "Kar yağışında Kocatepe ve Kolej hattında 4 teslimat tamamla." },
    { id: 11, city: "ankara",   weather: "clear", difficulty: "ZOR",    title: "Cinnah Drift Efsanesi",      mode: "drift_score", targetDriftScore: 4200, timeLimit: 130, desc: "Cinnah yokuşunda polis sirenleri altında 4.200 drift puanı kır!" },
    { id: 12, city: "ankara",   weather: "clear", difficulty: "PATRON", title: "Ankara Gecesi Finali",       mode: "dawn",        targetTime: 125, bossHeli: true, desc: "Helikopter spotu ve özel tim ablukasında 125 sn kaç!" },

    // İSTANBUL (13-24)
    { id: 13, city: "istanbul", weather: "clear", difficulty: "KOLAY",  title: "Karaköy İskele Başlangıcı",  mode: "delivery",    targetDeliveries: 2,   timeLimit: 145, desc: "Karaköy sahilinden 2 paketi Galata eteklerine bırak." },
    { id: 14, city: "istanbul", weather: "day_sunny", difficulty: "KOLAY", title: "Bağdat Caddesi Şovu",     mode: "drift_score", targetDriftScore: 1800, timeLimit: 120, desc: "4 şeritli Bağdat Caddesi'nde 1.800 drift puanı topla." },
    { id: 15, city: "istanbul", weather: "rain",  difficulty: "KOLAY",  title: "Kadıköy Gece Yolcusu",       mode: "passenger",   targetPassengers: 2,   timeLimit: 160, desc: "Rıhtım'daki 2 yolcuyu Moda ve Bahariye duraklarına bırak." },
    { id: 16, city: "istanbul", weather: "rain",  difficulty: "ORTA",   title: "Galata Kulesi Kuryesi",      mode: "delivery",    targetDeliveries: 3,   timeLimit: 165, desc: "Yağmurlu Arnavut kaldırımında simit arabalarını sıyır, 3 teslimat yap." },
    { id: 17, city: "istanbul", weather: "rain",  difficulty: "ORTA",   title: "Taksim Meydanı Kıvılcımı",   mode: "drift_score", targetDriftScore: 3000, timeLimit: 130, desc: "Taksim Meydanı döner kavşağında ıslak zeminde 3.000 drift puanı!" },
    { id: 18, city: "istanbul", weather: "sunset", difficulty: "ORTA",  title: "Boğaz Köprüsü Geçişi",       mode: "survival",    targetTime: 95,             desc: "Avrupa'dan Anadolu'ya köprü üzerinden 95 sn yakalanmadan kaç!" },
    { id: 19, city: "istanbul", weather: "rain",  difficulty: "ORTA",   title: "Üsküdar – Moda Ringi",       mode: "passenger",   targetPassengers: 3,   timeLimit: 180, desc: "T3 tramvay hattı boyunca 3 yolcuyu hedefe yetiştir." },
    { id: 20, city: "istanbul", weather: "rain",  difficulty: "ZOR",    title: "Barbaros Bulvarı Darbesi",   mode: "takedown",    targetTakedowns: 3,    timeLimit: 140, desc: "Beşiktaş'ta peşindeki 3 polis aracını devre dışı bırak!" },
    { id: 21, city: "istanbul", weather: "rain",  difficulty: "ZOR",    title: "Lodos Gecesi",               mode: "survival",    targetTime: 115,            desc: "Şiddetli lodos rüzgarında Rıhtım hattında 115 sn tutun." },
    { id: 22, city: "istanbul", weather: "clear", difficulty: "ZOR",    title: "İki Yaka Kargo Hattı",       mode: "delivery",    targetDeliveries: 4,   timeLimit: 185, desc: "Köprüyü kullanıp iki yakada toplam 4 teslimat gerçekleştir." },
    { id: 23, city: "istanbul", weather: "rain",  difficulty: "ZOR",    title: "Kalamış Sahil Fırtınası",    mode: "drift_score", targetDriftScore: 4800, timeLimit: 135, desc: "Sağanak altında Kadıköy–Bağdat kavsinde 4.800 drift puanı kır!" },
    { id: 24, city: "istanbul", weather: "clear", difficulty: "PATRON", title: "Boğazda Şafak Kaçışı",       mode: "dawn",        targetTime: 135, bossHeli: true, desc: "Büyük final! Güneş Boğaz'dan doğana dek helikopterden kaç!" },

    // İZMİR (25-30)
    { id: 25, city: "izmir", weather: "day_sunny", difficulty: "KOLAY",  title: "Kordon Boyu Güneşli Tur",    mode: "drift_score", targetDriftScore: 1900, timeLimit: 120, desc: "İzmir Körfezi boyunca güneşli sahil yolunda 1.900 drift puanı yap." },
    { id: 26, city: "izmir", weather: "day_sunny", difficulty: "KOLAY",  title: "Alsancak Boyoz Ekspresi",    mode: "delivery",    targetDeliveries: 3,   timeLimit: 150, desc: "Sıcak boyoz ve gevrekleri Kordon'dan Gazi Bulvarı'na yetiştir." },
    { id: 27, city: "izmir", weather: "sunset",    difficulty: "ORTA",   title: "Konak İskele Gün Batımı",    mode: "passenger",   targetPassengers: 3,   timeLimit: 170, desc: "Kızıl gün batımında Konak Saat Kulesi'nden 3 yolcuyu Kültürpark'a taşı." },
    { id: 28, city: "izmir", weather: "day_sunny", difficulty: "ORTA",   title: "Mustafa Kemal Sahil Kaçışı", mode: "survival",    targetTime: 100,            desc: "Uzun sahil bulvarında 100 saniye boyunca polis ekiplerini atlat." },
    { id: 29, city: "izmir", weather: "sunset",    difficulty: "ZOR",    title: "Cumhuriyet Bulvarı Ablukası",mode: "takedown",    targetTakedowns: 3,    timeLimit: 145, desc: "Alsancak–Konak hattındaki 3 devriye aracını saf dışı bırak!" },
    { id: 30, city: "izmir", weather: "day_sunny", difficulty: "PATRON", title: "Ege Fırtınası Finali",       mode: "dawn",        targetTime: 140, bossHeli: true, desc: "Körfez kıyısında helikopter spotu altında 140 sn nefes kesen kaçış!" }
  ];

  let world = null;
  let audio = null;
  let engine = null;

  // Touch-drag input state (Push forward = Gas, Pull back = Brake -> Reverse, Left/Right = Steer)
  const touchState = {
    pointerId: null,
    anchorX: 0,
    anchorY: 0,
    currX: 0,
    currY: 0,
    downX: 0,
    downY: 0,
    downTime: 0,
    maxDragDist: 0,
    active: false,
    steerRaw: 0,
    steerSmoothed: 0,
    throttle: 0,
    brakeRev: 0,
    handbrake: false,
    nosFlick: false,
    lastTapTime: 0,
    lastTapX: 0,
    lastTapY: 0,
    hybridHandbrake: false,
    hybridNos: false,
    keyGasLastDown: 0,
    keyDoubleReverse: false
  };

  const classicInput = {
    left: false,
    right: false,
    gas: false,
    brake: false,
    reverse: false,
    handbrake: false,
    nos: false
  };

  const keys = {};

  let calSettings = {
    sensitivity: 1.0,       // 0.5x - 2.0x
    handbrakeThreshold: "med", // short (14px) | med (18px) | long (26px)
    controlMode: "classic", // classic | single | hybrid
    haptics: true,
    physicsProfile: "balanced", // arcade | balanced | sim
    transmissionMode: "auto"    // auto | manual
  };

  const MISSIONS = [
    { key: "nm",   label: "Kıl payı # kez geç",         goal: 4,   reward: 450 },
    { key: "cr",   label: "# duba/kasa devir",          goal: 5,   reward: 500 },
    { key: "oil",  label: "# yağ lekesinde kay",        goal: 2,   reward: 650 },
    { key: "ko",   label: "# polis aracı devir",        goal: 2,   reward: 800 },
    { key: "dr",   label: "Tek driftte # puan yap",     goal: 650, reward: 900 },
    { key: "bk",   label: "# polis barikatından sıyrıl", goal: 2,   reward: 1100 },
    { key: "wn",   label: "Aranma seviyesi # olsun",    goal: 4,   reward: 1400 }
  ];

  const state = {
    lang: "tr", // tr | en | de | ar
    mode: "menu", // menu | garage | calibration | playing | paused | busted | victory
    cameraMode: "chase", // chase | hood | sky | cockpit
    rearView: false,
    headlightFlash: 0,
    makasChain: 0,
    makasTimer: 0,
    gameMode: "endless", // endless | delivery | campaign
    chapter: 1,
    city: "ankara",
    weather: "clear",
    dawnProgress: 0,
    dynamicCycle: true,
    dynamicTimePhase: 0.0,
    dynamicDaylight: 0.0,
    dynamicRain: 0.0,
    dynamicSnow: 0.0,
    timeOfDay: "night", // night | dawn | day | sunset
    photoMode: false,
    photoCam: { preset: "hero_low", yaw: 0.52, pitch: 0.14, dist: 6.4, panY: 0.0 },
    photoFilter: "none",
    photoBrightness: 1.0,
    photoVignette: 0.34,
    distanceM: 0,
    maxDriftAngle: 0,
    driftAngleDeg: 0,
    previewOrbit: 0.4,
    custom: {
      carId: "sahin",
      colorHex: "#F4F7FC",
      rim: "cms40",
      tint: 0.5,
      lip: false,
      spoiler: "none",
      underglow: "off",
      underglowColorHex: "#00E5FF",
      underglowMode: "solid",
      underglowIntensity: 0.90,
      underglowSpeed: 1.0,
      stance: "stock",
      suspensionHeight: 0.0,
      exhaustPack: "stock",
      livery: "none",
      sticker: "Babam Sağolsun",
      charm: "nazar",
      upgrades: { turbo: 0, diff: 0, bumper: 0, tire: 0 },
      carWearPct: 0
    },
    player: {
      x: 0, z: 0, vx: 0, vz: 0, angle: 0, angVel: 0, speed: 0, speedKmh: 0,
      steer: 0, pitch: 0, roll: 0, wheelSpin: 0, jumpY: 0, jumpVy: 0, groundY: 0,
      airSpin: 0, maxJumpY: 0, wasAirborne: false, revHoldTimer: 0, throttleSmooth: 0,
      braking: false, brakeHeat: 0, flatTire: 0, oilTimer: 0, invulnEscape: 0,
      gear: "N", prevGear: "N", backfireTimer: 0, backfireIntensity: 0, backfireBurstId: 0,
      rpm: 0.14, shiftTimer: 0, shiftCooldown: 0, bridgePitch: 0,
      accelFwd: 0, accelLat: 0, prevVFwd: 0, prevVLat: 0, prevThrottle: 0,
      overrunCooldown: 0, redlinePopCool: 0
    },
    police: [],
    roadblocks: [],
    civilians: [],
    pedestrians: [],
    parkedCars: [],
    surprises: [],
    cones: [],
    popups: [],
    deliveryTarget: null,
    deliveriesDone: 0,
    deliveriesGoal: 3,
    passengerTarget: null,
    passengerState: "none", // none | pickup | dropoff
    passengersDone: 0,
    passengersGoal: 4,
    timeLeft: 0,
    elapsed: 0,
    score: 0,
    driftMultiplier: 1,
    driftTimer: 0,
    activeDriftPts: 0,
    bestDriftPts: 0,
    copsWrecked: 0,
    nearMissCount: 0,
    adrenalineStreak: 0,
    adrenalineTimer: 0,
    nos: 100,
    nosActive: false,
    wantedLevel: 1,
    pinDown: 0,
    trafficStopCooldown: 0,
    violationScore: 0,
    roadblockDeployCool: 0,
    escapeProgress: 0,
    radarHeatCool: 0,
    slipstreamTimer: 0,
    pacing: "BIRIKIM",
    pacingTimer: 0,
    inUnderpass: false,
    currentStreet: "Atatürk Bulvarı",
    currentSurface: "asphalt",
    missionIdx: 0,
    missionStats: { nm: 0, cr: 0, oil: 0, bk: 0, ko: 0, dr: 0, wn: 1 },
    missionText: "",
    missionProgress: 0,
    countdownTimer: 0,
    countdownGoTimer: 0,
    countdownStep: 0,
    countdownLabel: "",
    missionGoalLabel: "",
    missionReward: 0,
    chapterProgress: 0,
    chapterProgressLabel: "",
    objectiveHint: "",
    brandSafe: false,
    chapterTimeTotal: 90,
    camYaw: 0,
    camPos: [0, 32, 12],
    camShake: 0,
    shockwave: 0,
    hitStop: 0,
    timeScale: 1.0,
    impactSlowMoTimer: 0,
    subtitle: "",
    subtitleTimer: 0,
    megaphoneText: "",
    megaphoneTimer: 0,
    lastEventTime: {},
    chapterGoalText: "",
    chapterDriftTotal: 0,
    chapterTakedowns: 0,
    bossHeliActive: false,
    pursuitIntel: {
      style: "balanced",
      tactic: "patrol",
      driftEma: 0,
      speedEma: 0,
      evadeEma: 0,
      aggressionEma: 0,
      lastReportedStyle: "balanced",
      lastStyleCalloutAt: -30,
      lastTacticCalloutAt: -30,
      ambushSpot: null,
      ambushRefreshAt: -10
    },
    touchGizmo: { active: false, anchorX: 0, anchorY: 0, currX: 0, currY: 0, maxRadius: 54, steer: 0, throttle: 0, brakeRev: false, handbrake: false, nos: false }
  };

  let lastMegaphoneTime = -20;
  let lastDispatchTime = 4.0;
  let dispatchCycle = 0;

  function L(tr, en, de, ar) {
    if (state.lang === "en") return en;
    if (state.lang === "de") return de;
    if (state.lang === "ar") return ar;
    return tr;
  }

  function setLanguage(lang) {
    state.lang = (lang === "en" || lang === "de" || lang === "ar") ? lang : "tr";
    updateMissionDisplay();
  }

  const DIFF_LOC = {
    KOLAY: { tr: "KOLAY", en: "EASY", de: "LEICHT", ar: "سهل" },
    ORTA:  { tr: "ORTA",  en: "MEDIUM", de: "MITTEL", ar: "متوسط" },
    ZOR:   { tr: "ZOR",   en: "HARD",   de: "SCHWER", ar: "صعب" },
    PATRON:{ tr: "PATRON",en: "BOSS",   de: "BOSS",   ar: "زعيم" }
  };

  function locDifficulty(d) {
    const row = DIFF_LOC[d];
    if (!row) return d;
    return row[state.lang] || row.tr;
  }

  function getPlayerCarDispatchDesc() {
    const hex = String((state.custom && state.custom.colorHex) || "").toUpperCase();
    let colorWord = L("Modifiyeli", "Modified", "Getunter", "معدّل");
    if (hex.includes("F4F7") || hex.includes("FFF") || hex.includes("EEF")) colorWord = L("Beyaz", "White", "Weißer", "أبيض");
    else if (hex.includes("7D16") || hex.includes("991") || hex.includes("B91") || hex.includes("DC2")) colorWord = L("Bordo", "Burgundy", "Weinroter", "عنابي");
    else if (hex.includes("58B3") || hex.includes("10B") || hex.includes("22C")) colorWord = L("Yeşil", "Green", "Grüner", "أخضر");
    else if (hex.includes("163F") || hex.includes("1D4") || hex.includes("256")) colorWord = L("Mavi", "Blue", "Blauer", "أزرق");
    else if (hex.includes("F4B4") || hex.includes("FBB") || hex.includes("EAC")) colorWord = L("Sarı", "Yellow", "Gelber", "أصفر");
    else if (hex.includes("1C1F") || hex.includes("111") || hex.includes("0F1")) colorWord = L("Siyah", "Black", "Schwarzer", "أسود");
    else if (hex.includes("C8CD") || hex.includes("94A") || hex.includes("CBD")) colorWord = L("Gri", "Silver", "Silberner", "فضي");
    else if (hex.includes("E651") || hex.includes("F97") || hex.includes("EA5")) colorWord = L("Turuncu", "Orange", "Oranger", "برتقالي");
    const carId = (state.custom && state.custom.carId) || "sahin";
    const rawName = (CAR_SPECS[carId] && CAR_SPECS[carId].name) || "Şahin";
    const safeName = state.brandSafe
      ? rawName.replace("Renault ", "").replace("Fiat ", "").replace("Tofaş ", "")
      : rawName;
    return state.lang === "ar" ? `${safeName} ${colorWord}` : `${colorWord} ${safeName}`;
  }

  function computeSpatialPan(tx, tz, scale = 1.4) {
    const p = state.player;
    const dx = tx - p.x;
    const dz = tz - p.z;
    return M.clamp((dx * Math.cos(p.angle) - dz * Math.sin(p.angle)) / scale, -0.9, 0.9);
  }

  function addPopup(text, color = "#FFEA00") {
    if (state.popups.length >= 5) state.popups.shift();
    state.popups.push({
      text,
      color,
      life: 1.5,
      maxLife: 1.5,
      offsetX: (Math.random() - 0.5) * 44
    });
  }

  function vibrate(ms) {
    if (!calSettings.haptics) return;
    if (window.AndroidBridge && typeof window.AndroidBridge.vibrate === "function") {
      window.AndroidBridge.vibrate(ms);
    } else if (navigator.vibrate) {
      navigator.vibrate(ms);
    }
  }

  function setSubtitle(text, dur = 3.2) {
    state.subtitle = text;
    state.subtitleTimer = dur;
  }

  function fireMegaphone(text, minGap = 8.0, kind = "dispatch") {
    if (state.mode !== "playing" || !text) return;
    if ((state.elapsed - lastMegaphoneTime) < minGap) return;
    lastMegaphoneTime = state.elapsed;
    state.megaphoneText = text;
    state.megaphoneTimer = 3.6;
    if (audio && audio.triggerPoliceMegaphone) {
      audio.triggerPoliceMegaphone(text, kind);
    }
  }

  function init(worldData, audioRef, engineRef) {
    world = worldData;
    audio = audioRef;
    engine = engineRef;
  }

  function setWorld(worldData) {
    world = worldData;
  }

  function bindInput(targetEl) {
    // Keyboard controls for emulator/desktop testing
    window.addEventListener("keydown", e => {
      keys[e.code] = true;
      if (audio) audio.unlock();
    });
    window.addEventListener("keyup", e => {
      keys[e.code] = false;
      if (e.code === "KeyW" || e.code === "ArrowUp") {
        touchState.keyDoubleReverse = false;
      }
    });

    // Pointer Events with setPointerCapture & coalesced events
    targetEl.addEventListener("pointerdown", e => {
      if (audio) audio.unlock();
      const now = performance.now();

      // Orbit preview in menu/garage
      if (state.mode === "menu" || state.mode === "garage") {
        touchState.pointerId = e.pointerId;
        touchState.currX = e.clientX;
        touchState.active = true;
        return;
      }

      if (state.mode !== "playing" && state.mode !== "calibration") return;

      // Second finger tap -> NOS ignition!
      if (touchState.pointerId !== null && touchState.pointerId !== e.pointerId) {
        triggerNos();
        return;
      }

      try { targetEl.setPointerCapture(e.pointerId); } catch (_) {}
      touchState.pointerId = e.pointerId;
      touchState.anchorX = e.clientX;
      touchState.anchorY = e.clientY;
      touchState.currX = e.clientX;
      touchState.currY = e.clientY;
      touchState.downX = e.clientX;
      touchState.downY = e.clientY;
      touchState.downTime = now;
      touchState.maxDragDist = 0;
      touchState.active = true;
      touchState.handbrake = false;
      touchState.nosFlick = false;
    }, { passive: false });

    targetEl.addEventListener("pointermove", e => {
      if (!touchState.active) return;

      if (state.mode === "menu" || state.mode === "garage") {
        if (e.pointerId === touchState.pointerId) {
          const dx = e.clientX - touchState.currX;
          state.previewOrbit -= dx * 0.009;
          touchState.currX = e.clientX;
        }
        return;
      }

      if (e.pointerId !== touchState.pointerId) return;
      const coalesced = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
      const latest = (coalesced && coalesced.length > 0) ? coalesced[coalesced.length - 1] : e;
      touchState.currX = latest.clientX;
      touchState.currY = latest.clientY;
      touchState.maxDragDist = Math.max(
        touchState.maxDragDist,
        Math.hypot(touchState.currX - touchState.downX, touchState.currY - touchState.downY)
      );

      const maxRadius = Math.max(26, Math.min(95, 54 / calSettings.sensitivity));
      let dx = touchState.currX - touchState.anchorX;
      let dy = touchState.currY - touchState.anchorY;

      // Floating anchor follow if finger moves past 1.6x radius so thumb never hits edge
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius * 1.6) {
        const excess = (dist - maxRadius * 1.6) / dist;
        touchState.anchorX += dx * excess * 0.55;
        touchState.anchorY += dy * excess * 0.55;
        dx = touchState.currX - touchState.anchorX;
        dy = touchState.currY - touchState.anchorY;
      }

      // Horizontal Steering with 4px deadzone & 1.35 non-linear curve
      const absDx = Math.abs(dx);
      if (absDx <= 4) {
        touchState.steerRaw = 0;
      } else {
        const norm = Math.min((absDx - 4) / (maxRadius - 4), 1);
        touchState.steerRaw = Math.sign(dx) * Math.pow(norm, 1.35);
      }

      // Vertical axis: Push forward (-dy) = Gas, Pull back (+dy) = Brake then Reverse
      if (dy < -8) {
        touchState.throttle = M.clamp((-dy - 8) / 54, 0.06, 1.0);
        touchState.brakeRev = 0;
      } else if (dy > 12) {
        touchState.throttle = 0;
        touchState.brakeRev = M.clamp((dy - 12) / 42, 0.18, 1.0);
      } else {
        touchState.throttle = 0;
        touchState.brakeRev = 0;
      }

      // Smart Handbrake Drift (when pulling down into a turn at speed) & Hard Push Up for NOS
      if (calSettings.controlMode === "single") {
        const hbEnter = calSettings.handbrakeThreshold === "short" ? 16 : (calSettings.handbrakeThreshold === "long" ? 28 : 20);
        const hbExit = hbEnter * 0.55;
        const spd = Math.hypot(state.player.vx, state.player.vz);

        if (!touchState.handbrake && dy > hbEnter && absDx > 10 && spd > 8.5) {
          touchState.handbrake = true;
          if (audio) audio.triggerAraGaz();
        } else if (touchState.handbrake && (dy < hbExit || spd < 4.5)) {
          touchState.handbrake = false;
        }

        // Far forward flick past 84px fires NOS without conflicting with normal gentle forward push
        if (dy < -84 && Math.abs(dx) < 35 && !touchState.nosFlick) {
          touchState.nosFlick = true;
          triggerNos();
        } else if (dy > -55) {
          touchState.nosFlick = false;
        }
      }
    }, { passive: false });

    const endPointer = e => {
      if (e.pointerId === touchState.pointerId) {
        const now = performance.now();
        if (e.type === "pointerup" && (state.mode === "playing" || state.mode === "calibration")) {
          if (touchState.maxDragDist < 22 && (now - touchState.downTime) < 280) {
            const topTapLimit = window.innerHeight * 0.28;
            if (e.clientY <= topTapLimit) {
              touchState.lastTapTime = 0;
              cycleCameraMode();
            } else {
              const tapDist = Math.hypot(e.clientX - touchState.lastTapX, e.clientY - touchState.lastTapY);
              if ((now - touchState.lastTapTime) <= 340 && tapDist < 56) {
                touchState.lastTapTime = 0;
                cycleCameraMode();
              } else {
                touchState.lastTapTime = now;
                touchState.lastTapX = e.clientX;
                touchState.lastTapY = e.clientY;
              }
            }
          }
        }
        touchState.pointerId = null;
        touchState.active = false;
        touchState.steerRaw = 0;
        touchState.throttle = 0;
        touchState.brakeRev = 0;
        touchState.handbrake = false;
        touchState.nosFlick = false;
      }
    };
    targetEl.addEventListener("pointerup", endPointer);
    targetEl.addEventListener("pointercancel", endPointer);
  }

  function triggerNos() {
    if (state.nos >= 18 && !state.nosActive) {
      state.nosActive = true;
      vibrate(20);
      if (audio) audio.playNosBurst();
    }
  }

  function setHybridControls(hb, nos) {
    if (hb && !touchState.hybridHandbrake && audio) audio.triggerAraGaz();
    touchState.hybridHandbrake = hb;
    if (nos) triggerNos();
    touchState.hybridNos = nos;
  }

  function setClassicControls(opts) {
    if (!opts) return;
    classicInput.left = !!opts.left;
    classicInput.right = !!opts.right;
    classicInput.gas = !!opts.gas;
    classicInput.brake = !!opts.brake;
    classicInput.reverse = !!opts.reverse;
    if (opts.handbrake && !classicInput.handbrake && audio) audio.triggerAraGaz();
    classicInput.handbrake = !!opts.handbrake;
    if (opts.nos && !classicInput.nos) triggerNos();
    classicInput.nos = !!opts.nos;
  }

  function resetControls() {
    classicInput.left = false;
    classicInput.right = false;
    classicInput.gas = false;
    classicInput.brake = false;
    classicInput.reverse = false;
    classicInput.handbrake = false;
    classicInput.nos = false;
    touchState.pointerId = null;
    touchState.active = false;
    touchState.steerRaw = 0;
    touchState.throttle = 0;
    touchState.brakeRev = 0;
    touchState.handbrake = false;
    touchState.hybridHandbrake = false;
    touchState.hybridNos = false;
    touchState.nosFlick = false;
    touchState.keyDoubleReverse = false;
    touchState.keyGasLastDown = 0;
  }

  function updateCalibration(cal) {
    Object.assign(calSettings, cal);
  }

  function updateCustom(custom) {
    if (!custom || typeof custom !== "object") return;
    Object.assign(state.custom, custom);
    if (custom.underglow === "rgb_cycle" && !custom.underglowMode) {
      state.custom.underglowMode = "rgb_cycle";
    } else if (custom.underglow === "rgb_wave" && !custom.underglowMode) {
      state.custom.underglowMode = "rgb_wave";
    }
    if (typeof state.custom.underglowIntensity === "number") {
      state.custom.underglowIntensity = M.clamp(state.custom.underglowIntensity, 0.25, 1.40);
    } else {
      state.custom.underglowIntensity = 0.90;
    }
    if (typeof state.custom.underglowSpeed === "number") {
      state.custom.underglowSpeed = M.clamp(state.custom.underglowSpeed, 0.30, 2.50);
    } else {
      state.custom.underglowSpeed = 1.0;
    }
    if (!state.custom.underglowColorHex) state.custom.underglowColorHex = "#00E5FF";
    if (!state.custom.underglowMode) state.custom.underglowMode = "solid";
    if (typeof state.custom.suspensionHeight === "number" && Number.isFinite(state.custom.suspensionHeight)) {
      state.custom.suspensionHeight = M.clamp(state.custom.suspensionHeight, -0.10, 0.08);
    } else {
      const st = state.custom.stance || "stock";
      state.custom.suspensionHeight = st === "basik" ? -0.065 : (st === "air" ? -0.030 : 0.0);
    }
    if (!state.custom.exhaustPack) state.custom.exhaustPack = "stock";
    const tLvl = (state.custom.upgrades && state.custom.upgrades.turbo) || 0;
    if (audio) {
      audio.setMode(state.mode, state.city, state.custom.carId, tLvl);
      if (audio.setExhaustPack) audio.setExhaustPack(state.custom.exhaustPack);
    }
  }

  function getEffectiveSuspensionHeight() {
    if (typeof state.custom.suspensionHeight === "number" && Number.isFinite(state.custom.suspensionHeight)) {
      return M.clamp(state.custom.suspensionHeight, -0.10, 0.08);
    }
    const st = state.custom.stance || "stock";
    return st === "basik" ? -0.065 : (st === "air" ? -0.030 : 0.0);
  }

  function getRpmTorqueFactor(rpm) {
    const r = M.clamp(rpm || 0.25, 0.12, 1.0);
    // Mid-range combustion torque band (0.45..0.82 RPM) with natural low-end & redline taper
    return 0.58 + 0.54 * Math.sin(Math.pow(M.clamp((r - 0.08) / 0.94, 0, 1), 0.78) * Math.PI * 0.92);
  }

  const menuChase = {
    waypoints: [],
    wpIdx: 0,
    driftPulse: 0
  };

  function buildIstanbulBridgeLoop() {
    const oLon = (world && world.origin && world.origin[0]) || 29.0120;
    const oLat = (world && world.origin && world.origin[1]) || 41.0350;
    // Closed scenic Istanbul Bosphorus dual-bridge loop:
    // 15 Temmuz Şehitler Köprüsü (North 41.0406) -> Moda/Bahariye (South, bypassing Altıyol fountain)
    // -> Karaköy-Üsküdar Sahil Köprüsü (South 41.0294) -> İstiklal/Taksim (North, bypassing Taksim fountain)
    const geoLoop = [
      [29.0030, 41.0406],
      [29.0092, 41.0406],
      [29.0120, 41.0406],
      [29.0148, 41.0406],
      [29.0210, 41.0406],
      [29.0218, 41.0350],
      [29.0210, 41.0294],
      [29.0148, 41.0294],
      [29.0120, 41.0294],
      [29.0092, 41.0294],
      [29.0030, 41.0294],
      [29.0022, 41.0350],
      [29.0030, 41.0404]
    ];
    return geoLoop.map(([lon, lat]) => M.projectGeo(lon, lat, oLon, oLat));
  }

  function initMenuChase() {
    state.mode = "menu";
    state.city = "istanbul";
    state.weather = "clear";
    state.elapsed = 0;
    state.dawnProgress = 0;
    state.previewOrbit = 0;
    state.wantedLevel = 3;
    state.pinDown = 0;
    state.escapeProgress = 0;
    state.nos = 100;
    state.nosActive = false;
    state.camShake = 0;
    state.shockwave = 0;
    state.subtitle = "";
    state.subtitleTimer = 0;
    state.megaphoneText = "";
    state.megaphoneTimer = 0;
    state.popups = [];
    state.roadblocks = [];
    state.surprises = [];
    state.cones = [];
    state.parkedCars = [];
    state.police = [];
    state.civilians = [];
    state.pedestrians = [];
    state.deliveryTarget = null;
    state.passengerTarget = null;
    state.passengerState = "none";

    menuChase.waypoints = buildIstanbulBridgeLoop();
    menuChase.wpIdx = 1;
    menuChase.driftPulse = 0;

    const pStart = menuChase.waypoints[0] || [-180, -324];
    const pNext = menuChase.waypoints[1] || [0, -324];
    const startAng = Math.atan2(pNext[0] - pStart[0], pNext[1] - pStart[1]);
    const startBr = getBridgeElevation(pStart[0], pStart[1]);
    const startY = startBr.onBridge ? startBr.y : 0;
    const initSpd = 26.5;

    Object.assign(state.player, {
      x: pStart[0],
      z: pStart[1],
      vx: Math.sin(startAng) * initSpd,
      vz: Math.cos(startAng) * initSpd,
      angle: startAng,
      angVel: 0,
      speed: initSpd,
      speedKmh: Math.round(initSpd * 3.6),
      steer: 0,
      pitch: -0.025,
      roll: 0,
      wheelSpin: 0,
      jumpY: 0,
      jumpVy: 0,
      groundY: startY,
      airSpin: 0,
      maxJumpY: 0,
      wasAirborne: false,
      revHoldTimer: 0,
      braking: false,
      flatTire: 0,
      oilTimer: 0,
      invulnEscape: 0,
      gear: "D4",
      prevGear: "D4",
      backfireTimer: 0,
      rpm: 0.68,
      shiftTimer: 0,
      carId: state.custom.carId
    });
    state.camYaw = startAng;

    const fwdX = Math.sin(startAng), fwdZ = Math.cos(startAng);
    const rightX = Math.cos(startAng), rightZ = -Math.sin(startAng);
    const chaseSlots = [
      { back: 10.5, lat: 2.3, lvl: 1 },
      { back: 17.5, lat: -2.4, lvl: 2 },
      { back: 25.0, lat: 0.4, lvl: 3 }
    ];
    for (let i = 0; i < chaseSlots.length; i++) {
      const sl = chaseSlots[i];
      const cx = pStart[0] - fwdX * sl.back + rightX * sl.lat;
      const cz = pStart[1] - fwdZ * sl.back + rightZ * sl.lat;
      const cBr = getBridgeElevation(cx, cz);
      state.police.push({
        x: cx,
        z: cz,
        vx: fwdX * (initSpd + 0.5),
        vz: fwdZ * (initSpd + 0.5),
        angle: startAng,
        angVel: 0,
        speed: initSpd + 0.5,
        steer: 0,
        pitch: -0.02,
        roll: 0,
        wheelSpin: 0,
        jumpY: 0,
        jumpVy: 0,
        groundY: cBr.onBridge ? cBr.y : startY,
        mass: 1.18,
        policeLevel: sl.lvl,
        wrecked: 0,
        spinOut: 0,
        blinded: 0,
        errorTimer: 0,
        damage: 0,
        flankSide: i % 2 === 0 ? 1 : -1
      });
    }

    spawnCivilians(10);
    spawnPedestrians(18);
    if (engine && engine.resetCamera) engine.resetCamera(state.player, startAng);
  }

  function getFlameScale() {
    if (typeof state.aiFlameLenMul === "number" && Number.isFinite(state.aiFlameLenMul)) {
      return M.clamp(state.aiFlameLenMul, 0.75, 2.25);
    }
    const ep = state.custom.exhaustPack || "stock";
    if (ep === "popcorn_fire") return 2.02;
    if (ep === "straight_pipe") return 1.62;
    if (ep === "turbo_pop") return 1.45;
    if (ep === "abart") return 1.20;
    return 0.96;
  }

  function emitBackfireBurst(car, intensity = 0.85, crackCount = 2, isDownshift = false, withSound = true) {
    if (!car) return;
    const fScale = getFlameScale();
    const isPopcorn = (state.custom.exhaustPack === "popcorn_fire") || (typeof state.aiFlameLenMul === "number" && state.aiFlameLenMul >= 1.4);
    const clampedInt = M.clamp(intensity * (isPopcorn ? 1.18 : 1.0), 0.25, 1.65);
    car.backfireTimer = Math.max(car.backfireTimer || 0, (isDownshift ? 0.30 : 0.22) * (isPopcorn ? 1.28 : 1.0));
    car.backfireIntensity = Math.max(car.backfireIntensity || 0, clampedInt);
    car.flameLenMul = fScale;
    car.backfireBurstId = (car.backfireBurstId || 0) + 1;

    if (withSound && audio && audio.triggerExhaustPop) {
      audio.triggerExhaustPop(clampedInt, {
        isDownshift,
        crackCount: isPopcorn ? Math.max(crackCount, 4) : crackCount,
        profile: car.carId || state.custom.carId
      });
    }

    if (!engine || !engine.addParticle) return;
    const carId = car.carId || state.custom.carId || "sahin";
    const pipes = carId === "egea" ? [[-0.44, -2.14, 0.25], [0.44, -2.14, 0.25]]
      : (carId === "dogan" ? [[-0.50, -2.10, 0.24], [0.50, -2.10, 0.24]]
      : (carId === "broadway" ? [[0.54, -2.00, 0.24]]
      : (carId === "serce" || carId === "murat131" ? [[0.44, -1.92, 0.23]]
      : (carId === "kartal" ? [[0.54, -2.16, 0.24]]
      : [[0.52, -2.10, 0.24]]))));
    const stanceY = getEffectiveSuspensionHeight();
    const sinA = Math.sin(car.angle || 0), cosA = Math.cos(car.angle || 0);
    const rightX = cosA, rightZ = -sinA;
    const gY = (car.groundY || 0) + (car.jumpY || 0);

    for (let pi = 0; pi < pipes.length; pi++) {
      const [pxOff, pzOff, pyOff] = pipes[pi];
      const wx = car.x + rightX * pxOff + sinA * pzOff;
      const wz = car.z + rightZ * pxOff + cosA * pzOff;
      const wy = gY + Math.max(0.08, pyOff + stanceY);

      const sparkN = Math.min(14, Math.round((isDownshift ? 7 : 4) * (isPopcorn ? 1.65 : 1.0)));
      for (let s = 0; s < sparkN; s++) {
        const blast = (4.8 + Math.random() * 6.4) * clampedInt;
        const spreadX = (Math.random() - 0.5) * (isPopcorn ? 2.6 : 1.9);
        const spreadZ = (Math.random() - 0.5) * (isPopcorn ? 2.6 : 1.9);
        const vx = (car.vx || 0) * 0.45 - sinA * blast + spreadX;
        const vz = (car.vz || 0) * 0.45 - cosA * blast + spreadZ;
        const vy = 0.50 + Math.random() * (isPopcorn ? 2.25 : 1.65);
        const col = s % 4 === 0 ? [0.48, 0.88, 1.0] : (s % 2 === 0 ? [1.0, 0.78, 0.20] : [1.0, 0.36, 0.08]);
        engine.addParticle(wx, wy, wz, vx, vy, vz, (0.20 + Math.random() * 0.16) * (isPopcorn ? 1.18 : 1.0), col, 0.22 + Math.random() * 0.16, true);
      }
      // Subtle unburnt fuel soot puff behind flame
      for (let k = 0; k < (isPopcorn ? 3 : 2); k++) {
        const puffSpd = 2.6 + Math.random() * 2.0;
        engine.addParticle(
          wx - sinA * 0.18,
          wy + 0.04,
          wz - cosA * 0.18,
          (car.vx || 0) * 0.30 - sinA * puffSpd + (Math.random() - 0.5) * 0.8,
          0.75 + Math.random() * 0.65,
          (car.vz || 0) * 0.30 - cosA * puffSpd + (Math.random() - 0.5) * 0.8,
          0.34 + Math.random() * 0.18,
          [0.24, 0.25, 0.29],
          0.32
        );
      }
    }
  }

  function stepMenuCinematicChase(rawDt) {
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    const p = state.player;
    state.elapsed += dt;
    if (p.backfireTimer > 0) p.backfireTimer = Math.max(0, p.backfireTimer - dt);
    else p.backfireIntensity = 0;

    if (!menuChase.waypoints || menuChase.waypoints.length < 4) {
      menuChase.waypoints = buildIstanbulBridgeLoop();
      menuChase.wpIdx = 1;
    }
    const wps = menuChase.waypoints;
    const tgt = wps[menuChase.wpIdx % wps.length];
    let dx = tgt[0] - p.x;
    let dz = tgt[1] - p.z;
    if (Math.hypot(dx, dz) < 18) {
      menuChase.wpIdx = (menuChase.wpIdx + 1) % wps.length;
    }
    const nextTgt = wps[menuChase.wpIdx % wps.length];
    dx = nextTgt[0] - p.x;
    dz = nextTgt[1] - p.z;

    const desiredCourse = Math.atan2(dx, dz);
    const courseErr = M.angleDiff(p.angle, desiredCourse);

    // Periodic dramatic drift weave & NOS flame burst on Bosphorus bridges
    const loopPhase = state.elapsed % 8.4;
    const inCornerDrift = Math.abs(courseErr) > 0.24;
    const inShowDrift = loopPhase > 4.8 && loopPhase < 6.5;
    state.nosActive = loopPhase > 1.8 && loopPhase < 3.6;

    const swayAngle = inShowDrift ? Math.sin(state.elapsed * 2.6) * 0.34 : Math.sin(state.elapsed * 0.7) * 0.04;
    const targetBodyAngle = desiredCourse + swayAngle;
    const angErr = M.angleDiff(p.angle, targetBodyAngle);

    p.steer = M.clamp(-angErr * 1.45, -1, 1);
    p.angVel = M.lerp(p.angVel || 0, M.clamp(angErr * 3.8, -2.6, 2.6), Math.min(1, dt * 8.5));
    p.angle += p.angVel * dt;

    const targetSpd = state.nosActive ? 34.5 : (inCornerDrift ? 22.5 : 27.5);
    const travelAng = desiredCourse + M.angleDiff(desiredCourse, p.angle) * 0.35;
    const curSpd = M.lerp(p.speed || 25, targetSpd, Math.min(1, dt * 2.4));
    p.vx = M.lerp(p.vx || 0, Math.sin(travelAng) * curSpd, Math.min(1, dt * 5.2));
    p.vz = M.lerp(p.vz || 0, Math.cos(travelAng) * curSpd, Math.min(1, dt * 5.2));

    p.x += p.vx * dt;
    p.z += p.vz * dt;
    resolveBuildingCollision(p, false);
    enforceWaterAndBridgeBoundary(p, false);

    p.speed = Math.hypot(p.vx, p.vz);
    p.speedKmh = Math.round(p.speed * 3.6);
    p.wheelSpin += p.speed * dt * 1.4;
    p.braking = inCornerDrift && p.speed > 24;

    const fwdX = Math.sin(p.angle), fwdZ = Math.cos(p.angle);
    const rightX = Math.cos(p.angle), rightZ = -Math.sin(p.angle);
    const vLat = p.vx * rightX + p.vz * rightZ;
    const slipRatio = M.clamp(Math.abs(vLat) / 10.5, 0, 1);
    p.roll = M.lerp(p.roll || 0, M.clamp(-p.steer * 0.09 - (vLat / 22) * 0.08, -0.11, 0.11), dt * 9);
    p.pitch = M.lerp(p.pitch || 0, (state.nosActive ? -0.062 : -0.028) + (p.bridgePitch || 0), dt * 9);

    p.gear = p.speedKmh < 42 ? "D2" : (p.speedKmh < 78 ? "D3" : (p.speedKmh < 114 ? "D4" : "D5"));
    p.rpm = M.clamp(0.45 + (p.speedKmh % 36) / 68 + (state.nosActive ? 0.18 : 0), 0.35, 0.96);
    if (p.gear !== p.prevGear) {
      const isMenuDown = (parseInt(p.gear.slice(1), 10) || 2) < (parseInt((p.prevGear || "D2").slice(1), 10) || 2);
      emitBackfireBurst(p, isMenuDown || inCornerDrift ? 0.96 : 0.72, isMenuDown ? 3 : 2, isMenuDown, false);
      p.prevGear = p.gear;
    }

    if ((slipRatio > 0.18 || inShowDrift || state.nosActive) && engine) {
      const backX = p.x - fwdX * 1.45, backZ = p.z - fwdZ * 1.45;
      const skidY = p.groundY || 0;
      if (slipRatio > 0.18 || inShowDrift) {
        engine.addSkid(backX - rightX * 0.85, backZ - rightZ * 0.85, p.angle, 0.45, 0.78, state.nosActive, skidY);
        engine.addSkid(backX + rightX * 0.85, backZ + rightZ * 0.85, p.angle, 0.45, 0.78, state.nosActive, skidY);
      }
      if (Math.random() < 0.72) {
        const smokeCol = state.nosActive ? [0.65, 0.90, 1.0] : [0.92, 0.94, 0.98];
        engine.addParticle(backX + (Math.random() - 0.5) * 1.3, skidY + 0.35, backZ + (Math.random() - 0.5) * 1.3, (Math.random() - 0.5) * 1.8, 1.6, (Math.random() - 0.5) * 1.8, 1.1, smokeCol, 0.52);
      }
    }

    // Pursuing Turkish police cruisers stay right in cinematic bridge chase formation
    for (let i = 0; i < state.police.length; i++) {
      const cop = state.police[i];
      const backSlot = 9.5 + i * 5.8;
      const sideWave = (i === 0 ? 2.3 : (i === 1 ? -2.3 : 0.4)) + Math.sin(state.elapsed * 1.3 + i * 2.1) * 1.1;
      const slotX = p.x - fwdX * backSlot + rightX * sideWave;
      const slotZ = p.z - fwdZ * backSlot + rightZ * sideWave;
      const cdx = slotX - cop.x, cdz = slotZ - cop.z;
      const distSlot = Math.hypot(cdx, cdz);
      const distPlayer = Math.hypot(p.x - cop.x, p.z - cop.z);

      if (distPlayer > 46) {
        const rAng = p.angle;
        cop.x = p.x - Math.sin(rAng) * (14 + i * 5);
        cop.z = p.z - Math.cos(rAng) * (14 + i * 5);
        cop.angle = rAng;
        cop.vx = p.vx;
        cop.vz = p.vz;
        cop.speed = p.speed;
        const rBr = getBridgeElevation(cop.x, cop.z);
        cop.groundY = rBr.onBridge ? rBr.y : (p.groundY || 0);
      } else {
        const aimAng = Math.atan2(cdx, cdz);
        const cDiff = M.angleDiff(cop.angle, distSlot > 5 ? aimAng : p.angle);
        cop.steer = M.clamp(cDiff * 1.8, -1, 1);
        cop.angVel = M.lerp(cop.angVel || 0, cop.steer * 2.5, Math.min(1, dt * 6.5));
        cop.angle += cop.angVel * dt;
        const catchup = distSlot > 12 ? 5.5 : (distSlot < 3.0 ? -1.5 : 1.5);
        const copSpd = M.clamp(p.speed + catchup, 16, 37);
        cop.speed = M.lerp(cop.speed || p.speed, copSpd, Math.min(1, dt * 4.5));
        cop.vx = Math.sin(cop.angle) * cop.speed;
        cop.vz = Math.cos(cop.angle) * cop.speed;
        cop.x += cop.vx * dt;
        cop.z += cop.vz * dt;
        resolveBuildingCollision(cop, false);
        enforceWaterAndBridgeBoundary(cop, false);
      }
      cop.wheelSpin += cop.speed * dt * 1.4;
      cop.roll = M.lerp(cop.roll || 0, -cop.steer * 0.08, dt * 8);
      cop.pitch = M.lerp(cop.pitch || 0, -0.02 + (cop.bridgePitch || 0), dt * 8);
    }

    // Keep civilian traffic & ferries gliding calmly across Istanbul bridges & boulevards
    if (world && world.roads && world.roads.length > 0) {
      for (let i = 0; i < state.civilians.length; i++) {
        const c = state.civilians[i];
        const rd = world.roads[c.roadIdx % world.roads.length];
        const pt = rd.points[c.ptIdx] || rd.points[0];
        const rx = Math.cos(c.angle), rz = -Math.sin(c.angle);
        const laneOff = rd.tramway ? 0 : 2.2;
        const tx = pt[0] + rx * laneOff, tz = pt[1] + rz * laneOff;
        if (Math.hypot(tx - c.x, tz - c.z) < 5.0) {
          c.ptIdx += c.dir;
          if (c.ptIdx >= rd.points.length || c.ptIdx < 0) {
            c.dir *= -1;
            c.ptIdx = M.clamp(c.ptIdx + c.dir * 2, 0, rd.points.length - 1);
          }
        }
        const desiredAng = Math.atan2(tx - c.x, tz - c.z);
        c.angle += M.angleDiff(c.angle, desiredAng) * Math.min(1, dt * 3.5);
        c.vx = Math.sin(c.angle) * (c.baseSpeed || 10);
        c.vz = Math.cos(c.angle) * (c.baseSpeed || 10);
        c.x += c.vx * dt;
        c.z += c.vz * dt;
        const br = getBridgeElevation(c.x, c.z);
        c.groundY = br.onBridge ? br.y : 0;
        c.wheelSpin = (c.wheelSpin || 0) + (c.baseSpeed || 10) * dt * 1.3;
      }
    }

    if (audio) {
      audio.update(rawDt, {
        speedKmh: p.speedKmh,
        throttle: true,
        braking: !!p.braking,
        accelFwd: p.accelFwd || 0,
        slip: slipRatio,
        surface: "asphalt",
        nosActive: state.nosActive,
        wantedLevel: 3,
        pacing: "BIRIKIM",
        pinDown: 0,
        nearestCopDist: 14,
        gear: p.gear,
        rpm: p.rpm
      });
    }
  }

  function startRun(opts) {
    state.gameMode = opts.gameMode || "endless";
    state.chapter = opts.chapter || 1;
    let chap = CHAPTERS.find(c => c.id === state.chapter) || CHAPTERS[0];

    if (state.gameMode === "campaign") {
      state.city = chap.city;
      state.weather = chap.weather;
    } else {
      state.city = opts.city || "ankara";
      state.weather = opts.weather || "clear";
    }

    state.mode = opts.calibration ? "calibration" : "playing";
    state.photoMode = false;
    state.dawnProgress = 0;
    state.distanceM = 0;
    state.maxDriftAngle = 0;
    state.driftAngleDeg = 0;
    if (typeof opts.dynamicCycle === "boolean") state.dynamicCycle = opts.dynamicCycle;
    const baseW = state.weather || "clear";
    state.dynamicTimePhase = baseW === "day_sunny" ? 0.45 : (baseW === "sunset" ? 0.72 : 0.0);
    state.dynamicDaylight = baseW === "day_sunny" ? 1.0 : (baseW === "sunset" ? 0.52 : 0.0);
    state.dynamicRain = baseW === "rain" ? 1.0 : 0.0;
    state.dynamicSnow = baseW === "snow" ? 1.0 : 0.0;
    state.timeOfDay = baseW === "day_sunny" ? "day" : (baseW === "sunset" ? "sunset" : "night");
    state.elapsed = 0;
    state.score = 0;
    state.driftMultiplier = 1;
    state.driftTimer = 0;
    state.activeDriftPts = 0;
    state.bestDriftPts = 0;
    state.copsWrecked = 0;
    state.nearMissCount = 0;
    state.makasChain = 0;
    state.makasTimer = 0;
    state.headlightFlash = 0;
    state.rearView = false;
    state.adrenalineStreak = 0;
    state.adrenalineTimer = 0;
    state.nos = 100;
    state.nosActive = false;
    const isCalmTour = state.gameMode === "freeroam" || state.gameMode === "drift";
    state.wantedLevel = isCalmTour ? 0 : 1;
    state.pinDown = 0;
    state.trafficStopCooldown = 0;
    state.violationScore = 0;
    state.roadblockDeployCool = 4.0;
    state.escapeProgress = 0;
    state.radarHeatCool = 0;
    state.slipstreamTimer = 0;
    state.pacing = isCalmTour ? "NEFES" : "BIRIKIM";
    state.pacingTimer = 0;
    state.camShake = 0;
    state.shockwave = 0;
    state.hitStop = 0;
    state.timeScale = 1.0;
    state.impactSlowMoTimer = 0;
    state.deliveriesDone = 0;
    state.deliveriesGoal = state.gameMode === "delivery" ? 4 : (chap.targetDeliveries || 3);
    state.passengersDone = 0;
    state.passengersGoal = state.gameMode === "campaign" && chap.mode === "passenger" ? (chap.targetPassengers || 2) : 4;
    state.passengerTarget = null;
    state.passengerState = "none";
    state.chapterDriftTotal = 0;
    state.chapterTakedowns = 0;
    state.bossHeliActive = state.gameMode === "campaign" && !!chap.bossHeli;
    state.chapterGoalText = "";
    state.chapterProgress = 0;
    state.chapterProgressLabel = "";
    state.objectiveHint = "";
    state.timeLeft = state.gameMode === "campaign"
      ? (chap.timeLimit || chap.targetTime || 0)
      : (state.gameMode === "delivery" ? 120 : (state.gameMode === "passenger" ? 150 : (state.gameMode === "timed_escape" ? 90 : 0)));
    state.chapterTimeTotal = Math.max(30, state.timeLeft || chap.targetTime || 90);
    state.lastEventTime = {};
    state.megaphoneText = "";
    state.megaphoneTimer = 0;
    lastMegaphoneTime = -20;
    lastDispatchTime = 8.5;
    dispatchCycle = 0;
    state.pursuitIntel = {
      style: "balanced",
      tactic: isCalmTour ? "none" : "patrol",
      driftEma: 0,
      speedEma: 0,
      evadeEma: 0,
      aggressionEma: 0,
      lastReportedStyle: "balanced",
      lastStyleCalloutAt: -30,
      lastTacticCalloutAt: -30,
      ambushSpot: null,
      ambushRefreshAt: 4.5
    };

    if (!opts.calibration && !isCalmTour) {
      state.countdownTimer = 1.2;
      state.countdownGoTimer = 0;
      state.countdownStep = 3;
      state.countdownLabel = "3";
      if (audio && audio.playCountdownBeep) audio.playCountdownBeep(3);
    } else {
      state.countdownTimer = 0;
      state.countdownGoTimer = 0;
      state.countdownStep = 0;
      state.countdownLabel = "";
    }

    // Apply persisted garage wear instead of wiping damage to 0 for free!
    const wearPct = opts.initialDamagePct !== undefined ? opts.initialDamagePct : (state.custom.carWearPct || 0);
    if (engine && engine.setDamageLevel) {
      engine.setDamageLevel(M.clamp((wearPct || 0) / 100, 0, 0.92));
    } else if (engine && engine.repairPlayer) {
      engine.repairPlayer();
    }

    state.missionStats = { nm: 0, cr: 0, oil: 0, bk: 0, ko: 0, dr: 0, wn: isCalmTour ? 0 : 1 };
    updateMissionDisplay();

    // Place player in downtown core boulevard (in Istanbul facing East toward central Bosphorus bridge & Anadolu shore!)
    let startRoad = null;
    if (world && world.roads.length > 0) {
      startRoad = world.roads.find(r =>
        !r.bridge && (r.name.includes("Atatürk") || r.name.includes("Meşrutiyet") || r.name.includes("Tarlabaşı") || r.name.includes("Bağdat") || r.name.includes("Söğütlüçeşme") || r.name.includes("Cumhuriyet") || r.name.includes("Kordon"))
      ) || world.roads[Math.min(2, Math.floor(world.roads.length / 2))];
    }
    const isIstStart = state.city === "istanbul" && startRoad && startRoad.points.length >= 3;
    const midIdx = isIstStart
      ? startRoad.points.length - 2
      : (startRoad && startRoad.points.length > 2 ? Math.floor(startRoad.points.length / 2) - 1 : 0);
    const rawP0 = startRoad ? startRoad.points[midIdx] : [0, 0];
    const rawP1 = startRoad && startRoad.points[midIdx + 1] ? startRoad.points[midIdx + 1] : [0, 20];
    const p0 = [M.lerp(rawP0[0], rawP1[0], isIstStart ? 0.62 : 0.35), M.lerp(rawP0[1], rawP1[1], isIstStart ? 0.62 : 0.35)];
    const p1 = rawP1;
    const ang = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
    state.camYaw = ang;

    Object.assign(state.player, {
      x: p0[0], z: p0[1], vx: 0, vz: 0,
      angle: ang, angVel: 0, speed: 0, speedKmh: 0, steer: 0, pitch: 0, roll: 0,
      wheelSpin: 0, jumpY: 0, jumpVy: 0, groundY: 0, airSpin: 0, maxJumpY: 0, wasAirborne: false, revHoldTimer: 0, throttleSmooth: 0,
      braking: false, brakeHeat: 0, flatTire: 0, oilTimer: 0, invulnEscape: 0, gear: "N", prevGear: "N",
      backfireTimer: 0, backfireIntensity: 0, backfireBurstId: 0,
      rpm: 0.14, shiftTimer: 0, shiftCooldown: 0, bridgePitch: 0,
      accelFwd: 0, accelLat: 0, prevVFwd: 0, prevVLat: 0, prevThrottle: 0,
      overrunCooldown: 0, redlinePopCool: 0,
      carId: state.custom.carId
    });
    if (engine && engine.resetCamera) engine.resetCamera(state.player, state.camYaw);

    state.police = [];
    state.roadblocks = [];
    state.civilians = [];
    state.pedestrians = [];
    state.parkedCars = [];
    state.surprises = [];
    state.cones = [];
    state.popups = [];
    state.deliveryTarget = null;
    if (world) {
      (world.trees || []).forEach(t => { t.bentAngle = 0; t.restAngle = 0; t.bendVel = 0; t.hitCooldown = 0; });
      (world.lamps || []).forEach(l => { l.bentAngle = 0; l.restAngle = 0; l.bendVel = 0; l.broken = false; l.flicker = 0; l.hitCooldown = 0; });
      (world.trafficLights || []).forEach(tl => { tl.bentAngle = 0; tl.restAngle = 0; tl.bendVel = 0; tl.broken = false; tl.flicker = 0; tl.hitCooldown = 0; });
    }
    // Preserve actively held classicInput buttons across async startRun so holding GAZ during map load launches cleanly.
    // Only clear stale drag/reverse flags from prior sessions.
    touchState.pointerId = null;
    touchState.active = false;
    touchState.steerRaw = 0;
    touchState.throttle = 0;
    touchState.brakeRev = 0;
    touchState.handbrake = false;
    touchState.nosFlick = false;
    touchState.keyDoubleReverse = false;
    touchState.keyGasLastDown = 0;

    if (state.mode === "playing") {
      if (state.gameMode !== "freeroam" && state.gameMode !== "drift") {
        spawnPolice(state.bossHeliActive ? 2 : 1, 48);
        if (state.gameMode !== "campaign" || chap.difficulty !== "KOLAY") {
          spawnPolice(1, 64);
        }
      }
      spawnCivilians(22);
      spawnPedestrians(44);
      seedSurprises();
      seedCones();
      seedParkedCars();
      if (state.gameMode === "delivery" || (state.gameMode === "campaign" && chap.mode === "delivery")) {
        pickNextDeliveryTarget();
      } else if (state.gameMode === "passenger" || (state.gameMode === "campaign" && chap.mode === "passenger")) {
        pickNextPassengerTarget(true);
      }
      const cityDisplay = state.city === "ankara" ? "Ankara" : (state.city === "izmir" ? "İzmir" : "İstanbul");
      const routeDisplay = state.city === "ankara" ? "Kızılay–Tunalı" : (state.city === "izmir" ? "Kordon–Konak" : "Karaköy–Galata");
      if (state.gameMode === "campaign") {
        setSubtitle(
          L(
            `Bölüm ${chap.id} (${locDifficulty(chap.difficulty)}): ${chap.title} — ${chap.desc}`,
            `Chapter ${chap.id} (${locDifficulty(chap.difficulty)}) — ${cityDisplay}`,
            `Kapitel ${chap.id} (${locDifficulty(chap.difficulty)}) — ${cityDisplay}`,
            `الفصل ${chap.id} (${locDifficulty(chap.difficulty)}) — ${cityDisplay}`
          ),
          4.2
        );
      } else if (state.gameMode === "drift") {
        setSubtitle(
          L(
            `Ankara Bulvar Drift: Geniş Atatürk & GMK bulvarlarında x1.25 drift kombosu kas!`,
            `Ankara Boulevard Drift: Chain wide drifts across Atatürk & GMK for x1.25 bonus!`,
            `Ankara Boulevard-Drift: Kette weite Drifts auf den Boulevards für x1.25 Bonus!`,
            `درفت أنقرة: استعرض بانجرافات واسعة في جادة أتاتورك لمكافأة x1.25!`
          ),
          4.0
        );
      } else if (state.gameMode === "freeroam") {
        setSubtitle(
          L(
            `Serbest Şehir Turu: ${cityDisplay} caddelerinde keyfine göre yanla!`,
            `Free Roam: Drift freely across ${cityDisplay} streets!`,
            `Freie Fahrt: Drifte frei durch die Straßen von ${cityDisplay}!`,
            `تجول حر: انجرف بحرية في شوارع ${cityDisplay}!`
          ),
          3.6
        );
      } else if (state.gameMode === "timed_escape") {
        setSubtitle(
          L(
            "Süreli Kaçış: 90 saniye boyunca ekiplere yakalanma!",
            "Timed Escape: Outrun the police units for 90 seconds!",
            "Zeitflucht: Entkomme der Polizei 90 Sekunden lang!",
            "هروب مؤقت: لا تدع الشرطة تقبض عليك لمدة 90 ثانية!"
          ),
          3.6
        );
      } else if (state.gameMode === "passenger") {
        setSubtitle(
          L(
            "Yolcu Taşıma: Duraktaki yolcuları alıp işaretli adrese bırak!",
            "Taxi Rush: Pick up passengers at stops and drop them off!",
            "Taxi-Fahrt: Nimm Fahrgäste auf und bring sie ans Ziel!",
            "توصيل الركاب: التقط الركاب من الموقف وأوصلهم للوجهة!"
          ),
          3.6
        );
      } else {
        const ctrlTip = calSettings.controlMode === "classic"
          ? L("GAZ ile fırlat, < > + FREN ile yanla!", "Tap GAS to launch, < > + BRAKE to drift!", "GAS zum Starten, < > + BREMSE zum Driften!", "اضغط غاز للانطلاق، و< > + فرامل للانجراف!")
          : L("İleri it gazla, aşağı çek yanla!", "Push up for gas, pull down to drift!", "Nach oben für Gas, nach unten zum Driften!", "ادفع للأمام للغاز واسحب للخلف للانجراف!");
        setSubtitle(
          L(
            `Telsiz: ${routeDisplay} hattında devriye alarmı — ${ctrlTip}`,
            `Dispatch: Patrol alert on ${routeDisplay} — ${ctrlTip}`,
            `Funk: Streifenalarm auf ${routeDisplay} — ${ctrlTip}`,
            `اللاسلكي: استنفار الدوريات في ${routeDisplay} — ${ctrlTip}`
          ),
          3.8
        );
      }
    }

    const tLvl = (state.custom.upgrades && state.custom.upgrades.turbo) || 0;
    if (audio) audio.setMode(state.mode, state.city, state.custom.carId, tLvl);
  }

  function updateMissionDisplay() {
    const m = MISSIONS[state.missionIdx % MISSIONS.length];
    const mul = 1 + Math.floor(state.missionIdx / MISSIONS.length) * 0.5;
    const goal = Math.round(m.goal * mul);
    const cur = Math.min(goal, Math.round(state.missionStats[m.key] || 0));
    const missionLabelMap = {
      nm:  L(`Kıl payı ${goal} kez geç`, `Near miss ${goal} times`, `${goal}x knapp vorbei`, `تجاوز قريب ${goal} مرات`),
      cr:  L(`${goal} duba/kasa devir`, `Smash ${goal} cones/crates`, `${goal} Pylonen/Kisten umfahren`, `أسقط ${goal} أقماع/صناديق`),
      oil: L(`${goal} yağ lekesinde kay`, `Slide through ${goal} oil slicks`, `Durch ${goal} Ölflecken schlittern`, `انزلق على ${goal} بقع زيت`),
      ko:  L(`${goal} polis aracı devir`, `Takedown ${goal} police cars`, `${goal} Polizeiwagen ausschalten`, `عطّل ${goal} سيارات شرطة`),
      dr:  L(`Tek driftte ${goal} puan yap`, `Score ${goal} in one drift`, `${goal} Pkt in einem Drift`, `حقق ${goal} نقطة في انجراف واحد`),
      bk:  L(`${goal} polis barikatından sıyrıl`, `Clear ${goal} police roadblocks`, `${goal} Straßensperren durchbrechen`, `تجاوز ${goal} حواجز شرطة`),
      wn:  L(`Aranma seviyesi ${goal} olsun`, `Reach Wanted level ${goal}`, `Fahndungsstufe ${goal} erreichen`, `بلغ مستوى المطاردة ${goal}`)
    };
    state.missionText = missionLabelMap[m.key] || m.label.replace("#", goal);
    state.missionProgress = M.clamp(cur / Math.max(1, goal), 0, 1);
    state.missionGoalLabel = `${cur}/${goal}`;
    state.missionReward = Math.round(m.reward * mul);
    if (cur >= goal) {
      state.score += state.missionReward;
      state.nos = Math.min(120, state.nos + 40);
      bumpAdrenaline(L("GÖREV TAMAM!", "MISSION CLEAR!", "MISSION ERFÜLLT!", "اكتملت المهمة!"), 300);
      state.missionIdx++;
      if (audio) audio.playUi("combo");
      setSubtitle(
        L(
          `GÖREV TAMAM! +${state.missionReward} Puan & NOS Doldu!`,
          `MISSION COMPLETE! +${state.missionReward} Pts & NOS Refilled!`,
          `MISSION ERFÜLLT! +${state.missionReward} Pkt & NOS voll!`,
          `اكتملت المهمة! +${state.missionReward} نقطة وامتلاء NOS!`
        ),
        2.8
      );
      updateMissionDisplay();
    }
  }

  function bumpAdrenaline(tag, bonusPts = 120) {
    state.adrenalineStreak = Math.min(15, (state.adrenalineStreak || 0) + 1);
    state.adrenalineTimer = 6.5;
    const mult = 1 + Math.min(2.0, state.adrenalineStreak * 0.15);
    const total = Math.round(bonusPts * mult);
    state.score += total;
    if (state.adrenalineStreak >= 3) {
      addPopup(`${tag} x${state.adrenalineStreak} ${L("ADRENALİN", "ADRENALINE", "ADRENALIN", "أدرينالين")} +${total}`, "#FFEA00");
    }
  }

  function triggerImpactSlowMo(intensity = 0.6) {
    const dip = M.clamp(1.0 - intensity * 0.36, 0.60, 0.86);
    state.timeScale = Math.min(state.timeScale || 1.0, dip);
    state.impactSlowMoTimer = Math.max(state.impactSlowMoTimer || 0, 0.06 + intensity * 0.05);
  }

  function isPointInWater(x, z, pad = 0) {
    if (!world || !world.waterZones) return false;
    for (let i = 0; i < world.waterZones.length; i++) {
      const wz = world.waterZones[i];
      if (x > wz.minX - pad && x < wz.maxX + pad && z > wz.minZ - pad && z < wz.maxZ + pad) {
        return wz;
      }
    }
    return null;
  }

  function getBridgeElevation(x, z, curY = 99) {
    if (!world || !world.roads) return { onBridge: false, y: 0, slopeX: 0, slopeZ: 0 };
    const RAMP_T = 0.19;
    let best = null;
    let bestDist = Infinity;
    for (let r = 0; r < world.roads.length; r++) {
      const rd = world.roads[r];
      if (!rd.bridge || !rd.deckHeight || !rd.points || rd.points.length < 2) continue;
      const pts = rd.points;
      const cum = [0];
      for (let i = 1; i < pts.length; i++) {
        cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      }
      const total = cum[pts.length - 1] || 1;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const segX = b[0] - a[0], segZ = b[1] - a[1];
        const len2 = segX * segX + segZ * segZ;
        if (len2 < 0.001) continue;
        const segLen = Math.sqrt(len2);
        const tSeg = M.clamp(((x - a[0]) * segX + (z - a[1]) * segZ) / len2, 0, 1);
        const cx = a[0] + segX * tSeg, cz = a[1] + segZ * tSeg;
        const dx = x - cx, dz = z - cz;
        const dist = Math.hypot(dx, dz);
        const onDeckSpan = curY >= 1.35 || !!isPointInWater(x, z, 0.4);
        const matchHalf = onDeckSpan ? (rd.width * 0.5 + 4.5) : (rd.width * 0.5 - 0.15);
        if (dist <= matchHalf && dist < bestDist) {
          bestDist = dist;
          const arcDist = cum[i] + (cum[i + 1] - cum[i]) * tSeg;
          const tBridge = arcDist / total;
          let y = rd.deckHeight;
          let dhDs = 0;
          if (tBridge < RAMP_T) {
            const u = tBridge / RAMP_T;
            y = rd.deckHeight * (0.5 - 0.5 * Math.cos(Math.PI * u));
            dhDs = (rd.deckHeight * 0.5 * Math.PI * Math.sin(Math.PI * u)) / (RAMP_T * total);
          } else if (tBridge > 1 - RAMP_T) {
            const u = (1 - tBridge) / RAMP_T;
            y = rd.deckHeight * (0.5 - 0.5 * Math.cos(Math.PI * u));
            dhDs = -(rd.deckHeight * 0.5 * Math.PI * Math.sin(Math.PI * u)) / (RAMP_T * total);
          }
          const dirX = segX / segLen, dirZ = segZ / segLen;
          const nx = dist > 0.001 ? dx / dist : 0;
          const nz = dist > 0.001 ? dz / dist : 0;
          best = {
            onBridge: true, y, road: rd, latDist: dist, nx, nz,
            halfW: rd.width * 0.5, slopeX: dirX * dhDs, slopeZ: dirZ * dhDs
          };
        }
      }
    }
    if (best && curY < 0.85 && best.y > 3.1 && isPointInWater(x, z, -2.0)) {
      return { onBridge: false, y: 0, slopeX: 0, slopeZ: 0 };
    }
    return best || { onBridge: false, y: 0, slopeX: 0, slopeZ: 0 };
  }

  function spawnPolice(level, distBehind = 26) {
    if (!world || world.roads.length === 0) return;
    const px = state.player.x, pz = state.player.z;
    const ang = state.player.angle + (Math.random() - 0.5) * 1.1;
    let sx = px - Math.sin(ang) * distBehind;
    let sz = pz - Math.cos(ang) * distBehind;
    if (world.bounds) {
      sx = M.clamp(sx, world.bounds.minX + 6, world.bounds.maxX - 6);
      sz = M.clamp(sz, world.bounds.minZ + 6, world.bounds.maxZ - 6);
    }
    const br = getBridgeElevation(sx, sz);
    if (!br.onBridge && isPointInWater(sx, sz, 2.0)) {
      sx = px - Math.sin(state.player.angle) * 18;
      sz = pz - Math.cos(state.player.angle) * 18;
    }
    const copModelId = level >= 3 ? "egea" : (state.police.length % 3 === 1 ? "broadway" : (state.police.length % 3 === 2 ? "egea" : "sahin"));
    const initCopSpeed = Math.min(12, Math.max(6, state.player.speed || 6));
    state.police.push({
      x: sx, z: sz, vx: Math.sin(state.player.angle) * initCopSpeed, vz: Math.cos(state.player.angle) * initCopSpeed,
      angle: state.player.angle, angVel: 0,
      speed: initCopSpeed, steer: 0, pitch: 0, roll: 0, wheelSpin: 0, jumpY: 0, jumpVy: 0, groundY: br.onBridge ? br.y : 0,
      mass: 1.15,
      carId: copModelId,
      policeLevel: level,
      wrecked: 0,
      spinOut: 0,
      blinded: 0,
      hesitateTimer: 1.8,
      errorTimer: 0,
      damage: 0,
      flankSide: (state.police.length % 2 === 0 ? 1 : -1),
      tactic: "pursue",
      ambushTarget: null,
      ambushWaitTimer: 0
    });
  }

  function spawnCivilians(count) {
    if (!world || world.roads.length === 0) return;
    const kinds = (state.city === "istanbul" || state.city === "izmir")
      ? ["taxi", "dolmus", "sedan", "tram"]
      : ["taxi", "dolmus", "sedan", "plow"];
    for (let i = 0; i < count; i++) {
      const roadIdx = i % world.roads.length;
      const rd = world.roads[roadIdx];
      const ptIdx = Math.floor(Math.random() * Math.max(1, rd.points.length - 1));
      const nextIdx = Math.min(rd.points.length - 1, ptIdx + 1);
      const p0 = rd.points[ptIdx];
      const p1 = rd.points[nextIdx];
      const ang = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
      const rightX = Math.cos(ang), rightZ = -Math.sin(ang);
      const t = 0.15 + Math.random() * 0.7;
      const laneOff = rd.tramway ? 0 : (rd.bridge ? (i % 2 === 0 ? 2.4 : -2.4) : 2.2);
      const kind = rd.tramway ? "tram" : (rd.bridge ? "taxi" : kinds[i % kinds.length]);
      const cx = M.lerp(p0[0], p1[0], t) + rightX * laneOff;
      const cz = M.lerp(p0[1], p1[1], t) + rightZ * laneOff;
      const br = getBridgeElevation(cx, cz);
      state.civilians.push({
        x: cx,
        z: cz,
        vx: Math.sin(ang) * 10,
        vz: Math.cos(ang) * 10,
        angle: ang,
        angVel: 0,
        pitch: 0,
        roll: 0,
        groundY: br.onBridge ? br.y : 0,
        speed: kind === "tram" ? 8.5 : (9.5 + Math.random() * 5.5),
        baseSpeed: kind === "tram" ? 8.5 : (9.5 + Math.random() * 5.5),
        mass: kind === "tram" ? 4.5 : (kind === "dolmus" ? 1.3 : 1.0),
        kind,
        roadIdx,
        ptIdx: nextIdx,
        dir: 1
      });
    }
  }

  function nearRoundaboutOrSpawn(x, z, minClear = 26) {
    if (Math.hypot(x - state.player.x, z - state.player.z) < minClear) return true;
    if (world && world.roundabouts) {
      for (let i = 0; i < world.roundabouts.length; i++) {
        const rb = world.roundabouts[i];
        if (Math.hypot(x - rb.x, z - rb.z) < (rb.outerR || 22) + 8) return true;
      }
    }
    return false;
  }

  function spawnPedestrians(count) {
    if (!world || world.roads.length === 0) return;
    const usable = world.roads.filter(r => !r.bridge && r.points && r.points.length >= 2);
    if (usable.length === 0) return;
    const jacketCols = [
      [0.82, 0.22, 0.24], [0.16, 0.45, 0.84], [0.92, 0.68, 0.16],
      [0.20, 0.65, 0.44], [0.64, 0.28, 0.78], [0.85, 0.88, 0.94],
      [0.92, 0.46, 0.22], [0.22, 0.74, 0.78]
    ];
    for (let i = 0; i < count; i++) {
      const roadIdx = i % usable.length;
      const rd = usable[roadIdx];
      const segIdx = Math.floor(Math.random() * (rd.points.length - 1));
      const p0 = rd.points[segIdx], p1 = rd.points[segIdx + 1];
      const ang = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
      const rightX = Math.cos(ang), rightZ = -Math.sin(ang);
      const isCrosswalkWalker = i % 7 === 0;
      const sideSign = i % 2 === 0 ? 1 : -1;
      const side = isCrosswalkWalker
        ? ((Math.random() - 0.5) * rd.width * 0.7)
        : sideSign * (rd.width * 0.5 + 1.9 + (i % 3) * 0.35);
      const t = isCrosswalkWalker ? (0.04 + (i % 2) * 0.92) : (0.10 + Math.random() * 0.80);
      const px = M.lerp(p0[0], p1[0], t) + rightX * side;
      const pz = M.lerp(p0[1], p1[1], t) + rightZ * side;
      if (isPointInWater(px, pz, 2.0)) continue;
      state.pedestrians.push({
        x: px, z: pz,
        homeX: px, homeZ: pz,
        walkAng: isCrosswalkWalker ? (ang + Math.PI * 0.5) : (ang + (sideSign > 0 ? 0 : Math.PI)),
        angle: isCrosswalkWalker ? (ang + Math.PI * 0.5) : (ang + (sideSign > 0 ? 0 : Math.PI)),
        walkDir: sideSign,
        speed: 1.45 + (i % 4) * 0.28,
        walkPhase: Math.random() * 6.28,
        panicTimer: 0,
        dodgeVx: 0, dodgeVz: 0,
        scareCool: 0,
        isCrosswalk: isCrosswalkWalker,
        jacketColor: jacketCols[i % jacketCols.length],
        pantsColor: i % 2 === 0 ? [0.14, 0.18, 0.28] : [0.22, 0.22, 0.26]
      });
    }
  }

  function seedSurprises() {
    if (!world) return;
    const kinds = [
      { kind: "oil", beneficial: true },
      { kind: "ramp", beneficial: true },
      { kind: "puddle", beneficial: true },
      { kind: "cones", beneficial: true },
      { kind: "bass", beneficial: true },
      { kind: "simit", beneficial: true },
      { kind: "speedtrap", beneficial: true },
      { kind: "roadwork", beneficial: false },
      { kind: "repair", beneficial: true }
    ];
    const usableRoads = world.roads.filter(r => !r.bridge && r.points.length >= 2);
    // Dedicated Oto Yıkama & Tamirhane bays spread across main avenues (cooldown + repair!)
    for (let c = 0; c < Math.min(3, usableRoads.length); c++) {
      const rd = usableRoads[Math.floor((c + 0.5) * usableRoads.length / 3) % usableRoads.length];
      const segIdx = Math.floor((rd.points.length - 1) * 0.5);
      const p0 = rd.points[segIdx], p1 = rd.points[segIdx + 1];
      const ang = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
      const rightX = Math.cos(ang), rightZ = -Math.sin(ang);
      const sx = M.lerp(p0[0], p1[0], 0.52) + rightX * (rd.width * 0.22);
      const sz = M.lerp(p0[1], p1[1], 0.52) + rightZ * (rd.width * 0.22);
      if (!isPointInWater(sx, sz, 2.5) && !nearRoundaboutOrSpawn(sx, sz, 26)) {
        state.surprises.push({ x: sx, z: sz, angle: ang, kind: "carwash", beneficial: true, active: true, respawn: 0 });
      }
    }
    // Sokak Drift Kapıları (extra gates on wide drift boulevards or Drift mode!)
    const driftGateTarget = (state.gameMode === "drift" || state.city === "ankara") ? 8 : 4;
    const wideDriftRoads = usableRoads.filter(r => (r.width || 0) >= 24 || r.noMedian);
    const gatePool = (state.gameMode === "drift" && wideDriftRoads.length > 0) ? wideDriftRoads : usableRoads;
    for (let dz = 0; dz < Math.min(driftGateTarget, gatePool.length * 2); dz++) {
      const rd = gatePool[dz % gatePool.length];
      const segIdx = Math.min(rd.points.length - 2, Math.max(0, Math.floor((rd.points.length - 1) * ((dz % 2 === 0) ? 0.30 : 0.70))));
      const p0 = rd.points[segIdx], p1 = rd.points[segIdx + 1];
      const ang = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
      const sx = M.lerp(p0[0], p1[0], 0.50);
      const sz = M.lerp(p0[1], p1[1], 0.50);
      if (!isPointInWater(sx, sz, 2.5) && !nearRoundaboutOrSpawn(sx, sz, 26)) {
        state.surprises.push({ x: sx, z: sz, angle: ang, kind: "driftzone", beneficial: true, active: true, respawn: 0 });
      }
    }
    for (let i = 0; i < Math.min(38, usableRoads.length * 2); i++) {
      const rd = usableRoads[i % usableRoads.length];
      const segIdx = (i * 3) % (rd.points.length - 1);
      const p0 = rd.points[segIdx];
      const p1 = rd.points[segIdx + 1];
      const ang = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
      const rightX = Math.cos(ang), rightZ = -Math.sin(ang);
      const t = 0.28 + ((i * 29) % 45) / 100;
      const spec = kinds[i % kinds.length];
      if (spec.kind === "simit" && state.city !== "istanbul") continue;
      const lat = spec.kind === "speedtrap" ? 0 : ((i % 3) - 1) * (rd.width * 0.18);
      const sx = M.lerp(p0[0], p1[0], t) + rightX * lat;
      const sz = M.lerp(p0[1], p1[1], t) + rightZ * lat;
      if (isPointInWater(sx, sz, 2.5) || nearRoundaboutOrSpawn(sx, sz, 24)) continue;
      state.surprises.push({
        x: sx,
        z: sz,
        angle: ang,
        kind: spec.kind,
        beneficial: spec.beneficial,
        active: true,
        respawn: 0
      });
    }
  }

  function seedCones() {
    if (!world || world.roads.length === 0) return;
    const usableRoads = world.roads.filter(r => !r.bridge && r.points.length >= 2);
    for (let i = 0; i < Math.min(28, usableRoads.length * 2); i++) {
      const rd = usableRoads[i % usableRoads.length];
      const segIdx = (i * 5 + 1) % (rd.points.length - 1);
      const p0 = rd.points[segIdx];
      const p1 = rd.points[segIdx + 1];
      const ang = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
      const fwdX = Math.sin(ang), fwdZ = Math.cos(ang);
      const rightX = Math.cos(ang), rightZ = -Math.sin(ang);
      const t = 0.30 + ((i * 37) % 44) / 100;
      const side = (i % 2 === 0 ? 1 : -1) * (rd.width * 0.42);
      const bx = M.lerp(p0[0], p1[0], t) + rightX * side;
      const bz = M.lerp(p0[1], p1[1], t) + rightZ * side;
      if (isPointInWater(bx, bz, 2.5) || nearRoundaboutOrSpawn(bx, bz, 20)) continue;
      for (let c = 0; c < 3; c++) {
        const cx = bx + fwdX * (c * 2.4);
        const cz = bz + fwdZ * (c * 2.4);
        state.cones.push({
          homeX: cx, homeZ: cz, x: cx, y: 0, z: cz,
          vx: 0, vy: 0, vz: 0, rot: 0, flying: false, respawn: 0
        });
      }
    }
  }

  function seedParkedCars() {
    if (!world || world.roads.length === 0) return;
    const palette = [
      [0.86, 0.88, 0.92], [0.58, 0.14, 0.18], [0.16, 0.30, 0.56],
      [0.24, 0.27, 0.33], [0.85, 0.65, 0.14], [0.22, 0.48, 0.32]
    ];
    const usableRoads = world.roads.filter(r => !r.bridge && !r.tramway && r.lanes >= 3 && r.points.length >= 2);
    for (let i = 0; i < Math.min(26, usableRoads.length * 2); i++) {
      const rd = usableRoads[i % usableRoads.length];
      const segIdx = (i * 2 + 1) % (rd.points.length - 1);
      const p0 = rd.points[segIdx], p1 = rd.points[segIdx + 1];
      const ang = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
      const rightX = Math.cos(ang), rightZ = -Math.sin(ang);
      const t = 0.25 + ((i * 19) % 50) / 100;
      const side = (i % 2 === 0 ? 1 : -1) * (rd.width * 0.5 - 1.55);
      const cx = M.lerp(p0[0], p1[0], t) + rightX * side;
      const cz = M.lerp(p0[1], p1[1], t) + rightZ * side;
      if (isPointInWater(cx, cz, 2.5) || nearRoundaboutOrSpawn(cx, cz, 24)) continue;
      state.parkedCars.push({
        x: cx, z: cz, vx: 0, vz: 0,
        angle: i % 2 === 0 ? ang : ang + Math.PI,
        angVel: 0, pitch: 0, roll: 0, groundY: 0,
        carId: i % 3 === 0 ? "kartal" : (i % 3 === 1 ? "dogan" : "sahin"),
        color: palette[i % palette.length],
        mass: 1.35
      });
    }
  }

  function pickNextDeliveryTarget() {
    if (!world || world.roads.length === 0) return;
    const candidates = world.roads.filter(r => !r.bridge);
    const pool = candidates.length > 0 ? candidates : world.roads;
    const preferCrossShore = state.city === "istanbul" && Math.random() < 0.50;
    let best = null, bestD = 0;
    for (let i = 0; i < 14; i++) {
      const rd = pool[Math.floor(Math.random() * pool.length)];
      const pt = rd.points[Math.floor(Math.random() * rd.points.length)];
      const crossOk = !preferCrossShore || (Math.sign(pt[0]) !== Math.sign(state.player.x || -1) && Math.abs(pt[0]) > 45);
      const d = Math.hypot(pt[0] - state.player.x, pt[1] - state.player.z) + (crossOk ? 280 : 0);
      if (d > bestD) { bestD = d; best = { x: pt[0], z: pt[1], name: rd.name }; }
    }
    state.deliveryTarget = best;
    if (best) setSubtitle(L(`Yeni Teslimat Noktası: ${best.name}`, `New Delivery Point: ${best.name}`, `Neues Lieferziel: ${best.name}`, `نقطة تسليم جديدة: ${best.name}`), 3.5);
  }

  function pickNextPassengerTarget(isPickup = true) {
    if (!world || world.roads.length === 0) return;
    const candidates = world.roads.filter(r => !r.bridge);
    const pool = candidates.length > 0 ? candidates : world.roads;
    const preferCrossShore = !isPickup && state.city === "istanbul" && Math.random() < 0.55;
    let best = null, bestScore = -1;
    for (let i = 0; i < 16; i++) {
      const rd = pool[Math.floor(Math.random() * pool.length)];
      if (!rd.points || rd.points.length < 2) continue;
      const segIdx = Math.floor(Math.random() * (rd.points.length - 1));
      const a = rd.points[segIdx], b = rd.points[segIdx + 1];
      const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
      const ang = Math.atan2(b[0] - a[0], b[1] - a[1]);
      const side = (i % 2 === 0 ? 1 : -1) * (rd.width * 0.5 - 1.4);
      const px = mx + Math.cos(ang) * side;
      const pz = mz - Math.sin(ang) * side;
      const crossOk = !preferCrossShore || (Math.sign(px) !== Math.sign(state.player.x || -1) && Math.abs(px) > 45);
      const d = Math.hypot(px - state.player.x, pz - state.player.z);
      if (isPickup && d > 55 && d < 280) {
        best = { x: px, z: pz, name: rd.name };
        break;
      }
      if (d + (crossOk ? 320 : 0) > bestScore) {
        bestScore = d + (crossOk ? 320 : 0);
        best = { x: px, z: pz, name: rd.name };
      }
    }
    state.passengerTarget = best;
    state.passengerState = isPickup ? "pickup" : "dropoff";
    if (best) {
      setSubtitle(
        isPickup
          ? L(`Yolcu Bekliyor: ${best.name} (Yavaşlayıp al!)`, `Passenger Waiting: ${best.name} (Slow down!)`, `Fahrgast wartet: ${best.name} (Abbremsen!)`, `راكب ينتظر: ${best.name} (خفف السرعة!)`)
          : L(`Yolcu Bindi! Varış: ${best.name}`, `Passenger Onboard! Destination: ${best.name}`, `Fahrgast an Bord! Ziel: ${best.name}`, `صعد الراكب! الوجهة: ${best.name}`),
        3.5
      );
    }
  }

  function locateStreetAndSurface(x, z) {
    if (!world) return;
    let bestDist = Infinity;
    let bestRoad = null;
    for (let i = 0; i < world.roads.length; i++) {
      const rd = world.roads[i];
      for (let j = 0; j < rd.points.length - 1; j++) {
        const a = rd.points[j], b = rd.points[j + 1];
        const d2 = M.distToSegSq(x, z, a[0], a[1], b[0], b[1]);
        if (d2 < bestDist) {
          bestDist = d2;
          bestRoad = rd;
        }
      }
    }
    if (bestRoad) {
      state.currentStreet = bestRoad.name;
      state.inUnderpass = !!bestRoad.underpass && bestDist < 60;
      if (bestDist > Math.pow(bestRoad.width * 0.5 + 2.5, 2)) {
        state.currentSurface = state.weather === "snow" ? "snow" : "offroad";
      } else if (bestRoad.cobblestone) {
        state.currentSurface = "cobblestone";
      } else if (state.weather === "rain") {
        state.currentSurface = "wet";
      } else if (state.weather === "snow" && bestRoad.iceRisk) {
        state.currentSurface = "snow";
      } else {
        state.currentSurface = "asphalt";
      }
      return bestRoad;
    }
    return null;
  }

  function step(rawDt) {
    if (state.mode === "garage") {
      state.previewOrbit += rawDt * 0.22;
      if (audio) audio.update(rawDt, { speedKmh: 0, braking: false, accelFwd: 0, wantedLevel: 1, pacing: "NEFES", pinDown: 0, nearestCopDist: 999, gear: "N", rpm: 0.14 });
      return;
    }
    if (state.mode === "menu") {
      stepMenuCinematicChase(rawDt);
      return;
    }
    if (state.photoMode) {
      return;
    }
    if (state.mode !== "playing" && state.mode !== "calibration") return;

    if (state.impactSlowMoTimer > 0) {
      state.impactSlowMoTimer = Math.max(0, state.impactSlowMoTimer - rawDt);
      state.timeScale = M.lerp(state.timeScale || 1.0, 1.0, Math.min(1, rawDt * 12.0));
    } else {
      state.timeScale = M.lerp(state.timeScale || 1.0, 1.0, Math.min(1, rawDt * 16.0));
    }
    if (state.hitStop > 0) {
      state.hitStop = Math.max(0, Math.min(0.035, state.hitStop) - rawDt);
      state.timeScale = Math.min(state.timeScale, 0.58);
    }
    const dt = rawDt * M.clamp(state.timeScale || 1.0, 0.58, 1.0);

    const p = state.player;
    const spec = CAR_SPECS[state.custom.carId] || CAR_SPECS.sahin;
    const upg = state.custom.upgrades || {};

    state.elapsed += dt;
    if (state.subtitleTimer > 0) {
      state.subtitleTimer -= dt;
      if (state.subtitleTimer <= 0) state.subtitle = "";
    }
    if (state.megaphoneTimer > 0) {
      state.megaphoneTimer -= dt;
      if (state.megaphoneTimer <= 0) state.megaphoneText = "";
    }
    if (state.camShake > 0) state.camShake = Math.max(0, state.camShake - dt * 3.5);
    if (state.shockwave > 0) state.shockwave = Math.max(0, state.shockwave - dt * 2.1);

    // Boss / Dawn chapter progression + Smooth Dynamic Day-Night & Weather Cycle mid-run
    const activeChap = CHAPTERS.find(c => c.id === state.chapter);
    if (state.gameMode === "campaign" && activeChap && activeChap.mode === "dawn") {
      const dur = activeChap.targetTime || 130;
      state.dawnProgress = M.clamp(state.elapsed / dur, 0, 1);
      state.dynamicDaylight = Math.min(0.85, state.dawnProgress * 0.85);
      state.timeOfDay = state.dynamicDaylight > 0.60 ? "day" : (state.dynamicDaylight > 0.25 ? "dawn" : "night");
    } else if (state.mode === "playing" && state.dynamicCycle) {
      // Complete smooth day-night cycle every ~160 seconds
      state.dynamicTimePhase = ((state.dynamicTimePhase || 0) + dt / 160.0) % 1.0;
      const ph = state.dynamicTimePhase;
      // 0.00..0.18 night, 0.18..0.34 dawn, 0.34..0.62 day, 0.62..0.78 sunset, 0.78..1.00 night
      let targetDay = 0.0;
      if (ph >= 0.18 && ph < 0.34) targetDay = (ph - 0.18) / 0.16;
      else if (ph >= 0.34 && ph < 0.62) targetDay = 1.0;
      else if (ph >= 0.62 && ph < 0.78) targetDay = 1.0 - (ph - 0.62) / 0.16;
      state.dynamicDaylight = M.lerp(state.dynamicDaylight || 0, targetDay, Math.min(1, dt * 1.2));
      state.timeOfDay = targetDay >= 0.72 ? "day" : (ph >= 0.16 && ph < 0.36 ? "dawn" : (ph >= 0.60 && ph < 0.80 ? "sunset" : "night"));
      // Gentle dynamic weather blend anchored on initial weather
      const isSnowCity = state.city === "ankara" && state.weather === "snow";
      const rainWave = Math.sin(state.elapsed * 0.032 - 0.6);
      const tRain = state.weather === "rain" ? M.clamp(0.75 + 0.25 * rainWave, 0.2, 1.0) : (isSnowCity ? 0.0 : M.clamp((rainWave - 0.62) * 2.2, 0.0, 0.75));
      const tSnow = state.weather === "snow" ? M.clamp(0.75 + 0.25 * Math.sin(state.elapsed * 0.025), 0.25, 1.0) : 0.0;
      state.dynamicRain = M.lerp(state.dynamicRain || 0, tRain, Math.min(1, dt * 0.5));
      state.dynamicSnow = M.lerp(state.dynamicSnow || 0, tSnow, Math.min(1, dt * 0.5));
    } else {
      const bw = state.weather || "clear";
      state.dynamicDaylight = bw === "day_sunny" ? 1.0 : (bw === "sunset" ? 0.52 : Math.min(0.65, (state.dawnProgress || 0) * 0.65));
      state.dynamicRain = bw === "rain" ? 1.0 : 0.0;
      state.dynamicSnow = bw === "snow" ? 1.0 : 0.0;
      state.timeOfDay = bw === "day_sunny" ? "day" : (bw === "sunset" ? "sunset" : "night");
    }

    for (let i = state.popups.length - 1; i >= 0; i--) {
      state.popups[i].life -= dt;
      if (state.popups[i].life <= 0) state.popups.splice(i, 1);
    }

    // Combine Classic Buttons + Floating Touch + Keyboard Steering, Gas & Brake/Reverse
    let targetSteer = touchState.steerRaw;
    if (classicInput.left) targetSteer = -1;
    if (classicInput.right) targetSteer = 1;
    if (keys["ArrowLeft"] || keys["KeyA"]) targetSteer = -1;
    if (keys["ArrowRight"] || keys["KeyD"]) targetSteer = 1;

    let throttle = touchState.throttle;
    let brakeRev = touchState.brakeRev;
    const wantReverse = !!(classicInput.reverse || touchState.keyDoubleReverse);
    if (wantReverse) {
      throttle = 0;
      brakeRev = 1.0;
    } else if (classicInput.brake) {
      throttle = 0;
      brakeRev = 1.0;
    } else if (classicInput.gas) {
      throttle = 1.0;
      brakeRev = 0;
    }
    if (!wantReverse && (keys["ArrowUp"] || keys["KeyW"])) { throttle = 1.0; brakeRev = 0; }
    if (keys["ArrowDown"] || keys["KeyS"]) { throttle = 0; brakeRev = 1.0; }

    // Calibration screen gentle cruise if user hasn't touched controls yet
    const anySteerInput = touchState.active || classicInput.left || classicInput.right || keys["ArrowLeft"] || keys["KeyA"] || keys["ArrowRight"] || keys["KeyD"];
    if (state.mode === "calibration" && !touchState.active && !classicInput.gas && !classicInput.brake && !keys["ArrowUp"] && !keys["KeyW"] && !keys["ArrowDown"] && !keys["KeyS"]) {
      throttle = 0.42;
    }

    if (state.countdownGoTimer > 0) {
      state.countdownGoTimer = Math.max(0, state.countdownGoTimer - dt);
      if (state.countdownGoTimer <= 0) state.countdownLabel = "";
    }
    if (state.countdownTimer > 0) {
      state.countdownTimer = Math.max(0, state.countdownTimer - rawDt);
      const stepNum = state.countdownTimer > 0 ? Math.min(3, Math.ceil(state.countdownTimer / 0.4)) : 0;
      if (stepNum > 0 && stepNum !== state.countdownStep) {
        state.countdownStep = stepNum;
        state.countdownLabel = String(stepNum);
        if (audio && audio.playCountdownBeep) audio.playCountdownBeep(stepNum);
      }
      if (state.countdownTimer <= 0) {
        state.countdownStep = 0;
        state.countdownLabel = L("GAZLA!", "GO!", "LOS!", "انطلق!");
        state.countdownGoTimer = 0.70;
        if (audio && audio.playRaceStart) audio.playRaceStart();
      }
      p.gear = "N";
      p.rpm = M.lerp(p.rpm || 0.14, 0.14 + throttle * 0.58, Math.min(1, rawDt * 11));
      if (throttle > 0.3 && !p.countdownRevved && audio) {
        p.countdownRevved = true;
        emitBackfireBurst(p, 0.85, 3, false, false);
        audio.triggerAraGaz();
      } else if (throttle < 0.1) {
        p.countdownRevved = false;
      }
      if (audio) {
        const dmgCnt = engine && engine.getDamageState ? engine.getDamageState() : null;
        audio.update(rawDt, {
          speedKmh: 0,
          throttle: throttle > 0.1,
          braking: false,
          accelFwd: 0,
          slip: 0,
          surface: state.currentSurface,
          nosActive: false,
          wantedLevel: state.wantedLevel,
          pacing: state.pacing,
          pinDown: 0,
          nearestCopDist: 999,
          gear: "N",
          rpm: p.rpm,
          damagePct: dmgCnt ? (dmgCnt.damagePct || 0) : 0,
          engineFire: !!(dmgCnt && dmgCnt.engineFireActive),
          turboLevel: upg.turbo || 0
        });
      }
      return;
    }

    // Snappy counter-steer / self-centering return when steering input is released
    const lerpRate = anySteerInput ? 0.38 : 0.22;
    touchState.steerSmoothed = M.lerp(touchState.steerSmoothed, targetSteer, lerpRate);
    const dmgState = engine && engine.getDamageState ? engine.getDamageState() : null;
    const dmgPull = dmgState ? (dmgState.steeringPull || 0) : 0;
    p.steer = M.clamp(touchState.steerSmoothed + dmgPull, -1, 1);

    const handbrake = touchState.handbrake || touchState.hybridHandbrake || classicInput.handbrake || keys["Space"];
    if (keys["ShiftLeft"] || keys["ShiftRight"]) triggerNos();

    // Update Touch Gizmo for rendering (only in single/hybrid drag)
    state.touchGizmo.active = calSettings.controlMode !== "classic" && touchState.active;
    state.touchGizmo.anchorX = touchState.anchorX;
    state.touchGizmo.anchorY = touchState.anchorY;
    state.touchGizmo.currX = touchState.currX;
    state.touchGizmo.currY = touchState.currY;
    state.touchGizmo.maxRadius = Math.max(26, Math.min(95, 54 / calSettings.sensitivity));
    state.touchGizmo.steer = p.steer;
    state.touchGizmo.throttle = throttle;
    state.touchGizmo.brakeRev = brakeRev > 0.05;
    state.touchGizmo.handbrake = handbrake;
    state.touchGizmo.nos = state.nosActive;

    // NOS handling
    const nosCap = 100 + (upg.turbo || 0) * 20;
    if (state.nosActive) {
      state.nos -= dt * 36;
      throttle = Math.max(throttle, 1.0);
      if (state.nos <= 0) {
        state.nos = 0;
        state.nosActive = false;
        if (audio) audio.playBlowOff();
        emitBackfireBurst(p, 1.05, 3, false, true);
      }
    } else {
      state.nos = Math.min(nosCap, state.nos + dt * 6.0);
    }

    const road = locateStreetAndSurface(p.x, p.z);
    const slopeAccel = road ? (road.slope || 0) * 16 : 0;

    if (p.flatTire > 0) {
      p.flatTire = Math.max(0, p.flatTire - dt);
      p.steer = M.clamp(p.steer + Math.sin(state.elapsed * 8.5) * 0.42 + 0.10, -1, 1);
      if (p.speed > 7 && Math.random() < 0.55 && engine) {
        const rx = Math.cos(p.angle), rz = -Math.sin(p.angle);
        const fx = Math.sin(p.angle), fz = Math.cos(p.angle);
        engine.addParticle(
          p.x - fx * 1.25 + rx * 0.85,
          (p.groundY || 0) + 0.16,
          p.z - fz * 1.25 + rz * 0.85,
          (Math.random() - 0.5) * 4.5,
          1.4 + Math.random() * 1.8,
          (Math.random() - 0.5) * 4.5,
          0.28,
          [1.0, 0.72, 0.18],
          0.22
        );
      }
    }
    if (p.oilTimer > 0) p.oilTimer -= dt;

    if (state.city === "istanbul" && state.weather === "rain") {
      p.vx += Math.sin(state.elapsed * 0.7) * 1.4 * dt;
    }

    // Real-World RWD Tofaş Vehicle Dynamics: Surface Friction, Aerodynamic Drag, Weight Transfer & Drift Slip!
    const wheelsLost = dmgState ? (dmgState.wheelsLost || 0) : 0;
    const surfMu = state.currentSurface === "snow" ? 0.48
      : (state.currentSurface === "wet" ? 0.70
      : (state.currentSurface === "offroad" ? 0.72
      : (state.currentSurface === "cobblestone" ? 0.86 : 1.0)));

    const maxSpd = (spec.maxSpeed + (upg.turbo || 0) * 2.5 + (state.nosActive ? 15 : 0))
      * (p.flatTire > 0 ? 0.58 : 1.0)
      * (1 - wheelsLost * 0.16);

    if (!Number.isFinite(p.x)) p.x = 0;
    if (!Number.isFinite(p.z)) p.z = 0;
    if (!Number.isFinite(p.vx)) p.vx = 0;
    if (!Number.isFinite(p.vz)) p.vz = 0;
    if (!Number.isFinite(p.angle)) p.angle = 0;
    if (!Number.isFinite(p.rpm)) p.rpm = 0.14;

    const fwdX = Math.sin(p.angle), fwdZ = Math.cos(p.angle);
    const rightX = Math.cos(p.angle), rightZ = -Math.sin(p.angle);

    let vFwd = p.vx * fwdX + p.vz * fwdZ;
    let vLat = p.vx * rightX + p.vz * rightZ;
    const prevVFwd = (p.prevVFwd !== undefined && Number.isFinite(p.prevVFwd)) ? p.prevVFwd : vFwd;
    const prevVLat = (p.prevVLat !== undefined && Number.isFinite(p.prevVLat)) ? p.prevVLat : vLat;

    // Causal longitudinal weight transfer (front dive under braking sharpens turn-in; rear squat boosts traction)
    const frontLoad = M.clamp(0.50 - (p.accelFwd || 0) * 0.011, 0.28, 0.72);
    const rearLoad = 1.0 - frontLoad;
    const frontTurnAuth = 0.78 + frontLoad * 0.44;
    const rearGripAuth = 0.76 + rearLoad * 0.48;

    if (state.adrenalineTimer > 0) {
      state.adrenalineTimer -= dt;
      if (state.adrenalineTimer <= 0) state.adrenalineStreak = 0;
    }
    if (state.makasTimer > 0) {
      state.makasTimer -= dt;
      if (state.makasTimer <= 0) state.makasChain = 0;
    }
    if (state.headlightFlash > 0) {
      state.headlightFlash = Math.max(0, state.headlightFlash - dt);
    }

    const effAccel = spec.accel * (1 - wheelsLost * 0.14);
    const trailBraking = brakeRev > 0.12 && vFwd > 6.5 && Math.abs(p.steer) > 0.20;
    const thTarget = throttle > 0.05 ? throttle : 0;
    const thRate = thTarget > (p.throttleSmooth || 0)
      ? (Math.abs(vFwd) < 6.0 ? 7.8 : 8.5)
      : 10.5;
    p.throttleSmooth = M.lerp(p.throttleSmooth || 0, thTarget, Math.min(1, dt * thRate));
    if (thTarget <= 0.02 && (p.throttleSmooth || 0) < 0.02) p.throttleSmooth = 0;
    const effThrottle = throttle > 0.05 ? M.clamp(p.throttleSmooth, 0.22, 1.0) : 0;
    const curGearNum = (p.gear && p.gear.startsWith("D")) ? Math.max(1, parseInt(p.gear.slice(1), 10) || 1) : (p.gear === "N" ? 0 : 1);
    const isManualTx = calSettings.transmissionMode === "manual";
    const manualGearCapKmh = [44, 78, 114, 152, 200];

    if (throttle > 0.05) {
      p.revHoldTimer = 0;
      if (vFwd < -0.25) {
        vFwd = Math.min(0, vFwd + 36 * effThrottle * surfMu * dt);
      } else {
        const gearRatios = [1.34, 0.96, 0.72, 0.55, 0.41];
        const gearIdx = Math.max(0, Math.min(4, (curGearNum || 1) - 1));
        const gearTorque = gearRatios[gearIdx];
        const clutchLaunch = vFwd < 7.5 ? M.lerp(0.64, 1.0, Math.pow(M.clamp(vFwd / 7.5, 0, 1), 0.78)) : 1.0;
        const rpmTorque = getRpmTorqueFactor(p.rpm);
        const clutchCut = (p.shiftTimer > 0 && p.shiftKind === "up") ? 0.08 : 1.0;
        const turboBonus = 1.0 + (upg.turbo || 0) * 0.14;
        let accelForce = (effAccel * turboBonus * gearTorque * rpmTorque * clutchLaunch * (0.48 + 0.52 * surfMu) + (state.nosActive ? 15 * clutchLaunch : 0) + slopeAccel) * effThrottle * (handbrake ? 0.58 : 1.0) * clutchCut;
        if (isManualTx && gearIdx < 4) {
          const capKmh = manualGearCapKmh[gearIdx] + (state.nosActive ? 8 : 0);
          const curKmh = Math.max(0, vFwd * 3.6);
          if (curKmh >= capKmh) {
            accelForce = 0;
            if (curKmh > capKmh + 1.2) {
              vFwd -= Math.min(vFwd, (curKmh - capKmh) * 0.85 * dt);
            }
          } else if (curKmh > capKmh - 6.0) {
            accelForce *= M.clamp((capKmh - curKmh) / 6.0, 0, 1);
          }
        }
        vFwd += accelForce * dt;
      }
    } else if (brakeRev > 0.05) {
      if (wantReverse) {
        if (vFwd > 0.55) {
          p.revHoldTimer = Math.min(0.24, (p.revHoldTimer || 0) + dt * 1.4);
          vFwd = Math.max(0, vFwd - 34 * surfMu * dt);
        } else {
          p.revHoldTimer = Math.max(p.revHoldTimer || 0, 0.28);
          vFwd = Math.max(-13.5, vFwd - 10.5 * surfMu * dt);
        }
      } else if (vFwd > 0.65) {
        p.revHoldTimer = 0;
        const brakeDecel = (trailBraking ? 15 : 25) * surfMu * brakeRev;
        vFwd = Math.max(0, vFwd - brakeDecel * dt);
      } else {
        p.revHoldTimer = (p.revHoldTimer || 0) + dt;
        if (p.revHoldTimer >= 0.22) {
          vFwd = Math.max(-12.5, vFwd - 9.8 * surfMu * brakeRev * dt);
        } else {
          vFwd = 0;
        }
      }
    } else {
      p.revHoldTimer = 0;
      // Natural engine braking in gear + tire rolling resistance
      if (Math.abs(vFwd) > 0.2) {
        const engineBrake = curGearNum > 0 ? (0.85 + (5 - curGearNum) * 0.42) : 0.35;
        const rollDrag = (state.currentSurface === "offroad" ? 2.8 : 1.15) + wheelsLost * 2.1 + (vFwd > 1.5 ? engineBrake : 0);
        vFwd -= Math.sign(vFwd) * Math.min(Math.abs(vFwd), rollDrag * dt);
      } else {
        vFwd = 0;
      }
    }

    // Quadratic aerodynamic drag + lateral tire scrub drag
    vFwd -= (0.0046 * vFwd * Math.abs(vFwd) + wheelsLost * 1.4 * Math.sign(vFwd)) * dt;
    if (Math.abs(vLat) > 2.5) {
      vFwd *= Math.max(0.85, 1.0 - Math.min(0.32, Math.abs(vLat) * 0.014) * dt);
    }
    vFwd = M.clamp(vFwd, -12.5, maxSpd);

    // Steering + Angular Velocity + Self-Aligning Counter-Steer Caster Torque
    const diffBonus = 1 + (upg.diff || 0) * 0.12;
    const dirSign = vFwd >= -0.35 ? 1 : -1;
    const speedSteerFactor = M.clamp(Math.hypot(vFwd, vLat) / 3.5, 0.0, 1.0);
    const highSpeedTaper = 1.0 - 0.24 * M.clamp((Math.abs(vFwd) - 12) / 24, 0, 1);
    const steerMag = Math.abs(p.steer);

    // Physics Profile tuning (arcade = forgiving drift assist, balanced = default Tofaş feel, sim = raw traction & sharper slip)
    const physProf = calSettings.physicsProfile || "balanced";
    const profGripMul = physProf === "arcade" ? 1.12 : (physProf === "sim" ? 0.88 : 1.0);
    const profCasterMul = physProf === "arcade" ? 1.55 : (physProf === "sim" ? 0.68 : 1.0);
    const profDriftScoreMul = physProf === "sim" ? 1.15 : (physProf === "arcade" ? 0.92 : 1.0);
    const profYawDamp = physProf === "arcade" ? 11.4 : (physProf === "sim" ? 7.6 : 9.8);

    const steerYawTarget = -p.steer * spec.turnRate * diffBonus * frontTurnAuth * (handbrake || trailBraking ? 1.42 : 1.08) * dirSign * speedSteerFactor * highSpeedTaper * (0.42 + 0.58 * surfMu) * (physProf === "sim" ? 1.06 : 1.0);
    // Natural caster self-alignment pulls nose smoothly toward travel velocity when steering is relaxed
    const casterStrength = (steerMag < 0.12 ? 0.16 : 0.065) * profCasterMul;
    const casterTorque = (vFwd > 3.0 && Math.abs(vLat) > 1.0)
      ? M.clamp(vLat * casterStrength * surfMu, -1.65, 1.65)
      : 0;

    p.angVel = M.lerp(p.angVel || 0, steerYawTarget + casterTorque, Math.min(1, dt * (handbrake || trailBraking ? Math.max(profYawDamp, 11.4) : profYawDamp)));
    p.angle += p.angVel * dt;

    // Real Lateral Tire Friction Limit (weighted by rearLoad, CoG suspensionHeight & aero downforce)
    const suspH = getEffectiveSuspensionHeight();
    const stanceGripBonus = M.clamp(1.0 - suspH * 0.85, 0.91, 1.09);
    const aeroMap = { none: 1.0, lip_spoiler: 1.015, ducktail: 1.028, gt_wing: 1.058, drag_wing: 1.072 };
    const aeroBonus = aeroMap[state.custom.spoiler] || 1.0;
    let maxLatAccel = (13.8 + (upg.tire || 0) * 1.8) * spec.driftGrip * rearGripAuth * surfMu * stanceGripBonus * aeroBonus * profGripMul * (1 - wheelsLost * 0.22);
    if (steerMag > 0.20 && Math.abs(vFwd) > 7.0 && throttle > 0.2) {
      maxLatAccel *= (1.0 - steerMag * (physProf === "sim" ? 0.58 : 0.50));
    }
    if (handbrake || trailBraking) maxLatAccel *= (physProf === "arcade" ? 0.29 : 0.24);
    if (p.oilTimer > 0) maxLatAccel *= 0.20;

    const latCorrection = Math.min(Math.abs(vLat), maxLatAccel * dt);
    vLat -= Math.sign(vLat) * latCorrection;

    // Update actual longitudinal & lateral G accelerations for suspension & axle weight transfer
    const invDt = 1.0 / Math.max(0.008, dt);
    p.accelFwd = M.clamp((vFwd - prevVFwd) * invDt, -38, 38);
    p.accelLat = M.clamp((vLat - prevVLat) * invDt, -32, 32);
    p.prevVFwd = vFwd;
    p.prevVLat = vLat;

    const newFwdX = Math.sin(p.angle), newFwdZ = Math.cos(p.angle);
    const newRightX = Math.cos(p.angle), newRightZ = -Math.sin(p.angle);
    p.vx = newFwdX * vFwd + newRightX * vLat;
    p.vz = newFwdZ * vFwd + newRightZ * vLat;

    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.speed = Math.hypot(p.vx, p.vz);
    p.speedKmh = Math.round(p.speed * 3.6);
    if (state.mode === "playing" && p.speed > 0.4) {
      state.distanceM = (state.distanceM || 0) + p.speed * dt;
    }
    const rawSlipDeg = p.speed > 2.2 ? Math.round(Math.atan2(vLat, Math.max(1.5, Math.abs(vFwd))) * (180 / Math.PI)) : 0;
    state.driftAngleDeg = M.clamp(rawSlipDeg, -85, 85);
    if (state.mode === "playing" && Math.abs(state.driftAngleDeg) > (state.maxDriftAngle || 0)) {
      state.maxDriftAngle = Math.abs(state.driftAngleDeg);
    }
    p.wheelSpin += (vFwd >= 0 ? 1 : -1) * p.speed * dt * 1.4;
    p.braking = handbrake || (brakeRev > 0.05 && vFwd > 0.8);

    // Thermal brake rotor heating & airflow cooling
    if (p.braking && p.speed > 5.0) {
      const heatRate = (0.65 + Math.min(0.95, p.speed / 28)) * (brakeRev > 0.1 ? brakeRev : 0.7);
      p.brakeHeat = M.clamp((p.brakeHeat || 0) + dt * heatRate, 0, 1);
    } else {
      p.brakeHeat = Math.max(0, (p.brakeHeat || 0) - dt * (0.28 + p.speed * 0.018));
    }

    if (p.backfireTimer > 0) p.backfireTimer = Math.max(0, p.backfireTimer - dt);
    else p.backfireIntensity = 0;
    if (p.shiftTimer > 0) p.shiftTimer = Math.max(0, p.shiftTimer - dt);
    if (p.shiftCooldown > 0) p.shiftCooldown = Math.max(0, p.shiftCooldown - dt);
    if (p.overrunCooldown > 0) p.overrunCooldown = Math.max(0, p.overrunCooldown - dt);
    if (p.redlinePopCool > 0) p.redlinePopCool = Math.max(0, p.redlinePopCool - dt);

    // Realistic 5-Speed Sport Transmission: Progressive Launch, Throttle-Sensitive Upshift, Corner-Entry Downshift Bias
    const isRevGear = vFwd < -0.25 || (brakeRev > 0.1 && ((p.revHoldTimer || 0) >= 0.22 || (wantReverse && vFwd <= 0.65)));
    if (isRevGear) {
      p.gear = "R";
      const revTargetRpm = M.clamp(0.18 + Math.min(0.76, Math.abs(vFwd) / 13.0) + (wantReverse ? 0.12 : 0) + throttle * 0.08, 0.16, 0.96);
      p.rpm = M.lerp(p.rpm || 0.16, revTargetRpm, Math.min(1, dt * 12));
    } else if (p.speedKmh < 2 && throttle < 0.04 && (p.throttleSmooth || 0) < 0.08 && !state.nosActive) {
      p.gear = "N";
      const idleTarget = M.clamp(0.14 + (p.backfireTimer > 0 ? 0.22 : 0), 0.13, 0.52);
      p.rpm = M.lerp(p.rpm || 0.14, idleTarget, Math.min(1, dt * 10));
    } else {
      let curG = (p.gear && p.gear.startsWith("D")) ? (parseInt(p.gear.slice(1), 10) || 1) : 1;
      const thBias = Math.max(effThrottle, state.nosActive ? 1.0 : 0);
      const nosStretch = state.nosActive ? 8.0 : 0;
      const upSpeeds = [
        0,
        26 + thBias * 15 + nosStretch,
        48 + thBias * 22 + nosStretch,
        74 + thBias * 28 + nosStretch,
        104 + thBias * 32 + nosStretch,
        999
      ];
      const kickdownBoost = thBias > 0.80 ? 8 : 0;
      const brakeDownBias = p.braking ? 14 : 0;
      const driftDownBias = Math.abs(vLat) > 4.0 ? 6 : 0;
      const downBias = kickdownBoost + brakeDownBias + driftDownBias;
      const downSpeeds = [0, 0, 18 + downBias, 40 + downBias, 65 + downBias, 92 + downBias];
      if (calSettings.transmissionMode !== "manual" && (p.shiftCooldown || 0) <= 0) {
        if (curG < 5 && p.speedKmh >= upSpeeds[curG] && !handbrake) {
          curG++;
          p.shiftCooldown = 0.42;
        } else if (curG > 1 && p.speedKmh <= downSpeeds[curG]) {
          curG--;
          p.shiftCooldown = 0.34;
        }
      } else if (calSettings.transmissionMode === "manual") {
        // Clamp manual gear smoothly only if not D1..D5
        curG = M.clamp(curG, 1, 5);
      }
      p.gear = "D" + String(curG);

      const gearRanges = [[0, 0], [0, 44], [18, 78], [38, 114], [62, 152], [90, 200]];
      const range = gearRanges[curG] || [0, 160];
      const inGearFrac = M.clamp((p.speedKmh - range[0]) / Math.max(24, range[1] - range[0]), 0.02, 1.04);
      const slipFlare = Math.min(0.20, M.clamp(Math.abs(vLat) / 10.5, 0, 1) * (throttle > 0.15 ? 0.20 : 0.06));
      const loadAdd = effThrottle > 0.15 ? 0.07 * effThrottle : -0.05;
      const shiftMod = p.shiftTimer > 0 ? (p.shiftKind === "up" ? -0.15 : 0.22) : 0;
      const limiterBounce = (calSettings.transmissionMode === "manual" && inGearFrac >= 0.99 && throttle > 0.25 && curG < 5)
        ? (Math.sin(state.elapsed * 38) * 0.03) : 0;
      const targetRpm = M.clamp(0.16 + inGearFrac * 0.72 + slipFlare + loadAdd + shiftMod + limiterBounce + (state.nosActive ? 0.09 : 0), 0.14, 1.03);
      p.rpm = M.lerp(p.rpm || 0.16, targetRpm, Math.min(1, dt * 13));
    }
    if (p.gear !== p.prevGear) {
      if (p.gear === "R" || p.prevGear === "R") {
        p.shiftTimer = 0.14;
        p.shiftKind = p.gear === "R" ? "down" : "up";
        if (audio && audio.playShiftClunk) audio.playShiftClunk(p.gear !== "R", true);
      } else if (p.prevGear && p.prevGear.startsWith("D") && p.gear.startsWith("D")) {
        const gOld = parseInt(p.prevGear.slice(1), 10) || 1;
        const gNew = parseInt(p.gear.slice(1), 10) || 1;
        if (gNew > gOld) {
          p.shiftTimer = 0.15;
          p.shiftKind = "up";
          if (gNew >= 3 && p.speedKmh > 32) {
            emitBackfireBurst(p, 0.68, 1, false, true);
          } else if (gNew >= 2) {
            emitBackfireBurst(p, 0.45, 1, false, false);
          }
        } else if (gNew < gOld) {
          p.shiftTimer = 0.18;
          p.shiftKind = "down";
          p.rpm = M.clamp((p.rpm || 0.40) + 0.25, 0.48, 1.02);
          if (p.speedKmh > 22) {
            emitBackfireBurst(p, 0.96, 3, true, true);
          } else {
            emitBackfireBurst(p, 0.60, 2, true, false);
          }
        }
      }
      p.prevGear = p.gear;
    } else if (state.mode === "playing") {
      // High-RPM overrun lift-off pops & redline limiter pops (popcorn/AI triggers rapid fireballs)
      const isPopcorn = (state.custom.exhaustPack === "popcorn_fire") || (typeof state.aiFlameLenMul === "number" && state.aiFlameLenMul >= 1.4);
      if ((p.prevThrottle || 0) > 0.30 && throttle <= 0.08 && p.rpm > (isPopcorn ? 0.56 : 0.68) && p.speedKmh > 22 && (p.overrunCooldown || 0) <= 0) {
        p.overrunCooldown = isPopcorn ? 0.34 : 0.68;
        emitBackfireBurst(p, isPopcorn ? 1.18 : 0.72, isPopcorn ? 5 : 2, false, true);
      } else if (throttle > 0.55 && p.rpm > (isPopcorn ? 0.90 : 0.96) && p.gear !== "D5" && (p.redlinePopCool || 0) <= 0) {
        p.redlinePopCool = isPopcorn ? 0.085 : 0.14;
        emitBackfireBurst(p, isPopcorn ? 0.98 : 0.56, isPopcorn ? 3 : 1, false, true);
      }
    }
    p.prevThrottle = throttle;

    // Jump & Mid-Air Spin Physics (BIG AIR +80 / AIR DRIFT! +50 XP)
    if (p.jumpY > 0 || p.jumpVy > 0) {
      p.wasAirborne = true;
      p.jumpY += p.jumpVy * dt;
      p.jumpVy -= 23 * dt;
      p.maxJumpY = Math.max(p.maxJumpY || 0, p.jumpY);
      if (Math.abs(p.steer) > 0.15) {
        p.airSpin = (p.airSpin || 0) - p.steer * dt * 4.8;
      }
      if (p.jumpY <= 0) {
        p.jumpY = 0;
        p.jumpVy = 0;
        if (p.wasAirborne) {
          if ((p.maxJumpY || 0) > 0.85) {
            state.score += 80;
            addPopup("BIG AIR +80", "#FFEA00");
          }
          if (Math.abs(p.airSpin || 0) > 0.45) {
            state.score += 150;
            state.nos = Math.min(nosCap, state.nos + 18);
            addPopup("AIR DRIFT! +50 XP", "#00E5FF");
            if (audio) audio.playUi("combo");
          } else if ((p.maxJumpY || 0) > 0.65 && Math.abs(vLat) < 3.5 && Math.abs(p.steer) < 0.35) {
            state.score += 120;
            state.nos = Math.min(nosCap, state.nos + 12);
            addPopup(L("TEMİZ İNİŞ! +120", "CLEAN LANDING! +120", "SAUBERE LANDUNG! +120", "هبوط مثالي! +120"), "#10B981");
            if (audio) audio.playUi("combo");
          }
          for (let s = 0; s < 7; s++) {
            engine.addParticle(p.x + (Math.random() - 0.5) * 1.8, 0.25, p.z + (Math.random() - 0.5) * 1.8, (Math.random() - 0.5) * 8, 2.2 + Math.random() * 2, (Math.random() - 0.5) * 8, 0.45, [1.0, 0.78, 0.2], 0.35, true);
          }
        }
        p.wasAirborne = false;
        p.maxJumpY = 0;
        p.airSpin = 0;
        vibrate(25);
        if (audio) audio.playCrash("light");
      }
    }

    // Dynamic physics-coupled suspension pitch (dive/squat) & lateral G body roll + suspensionHeight CoG scaling
    const rollHeightFactor = M.clamp(1.0 + suspH * 3.0, 0.72, 1.28);
    const targetRoll = M.clamp((-p.accelLat * 0.0048 - p.steer * 0.042) * rollHeightFactor, -0.135, 0.135);
    const targetPitch = M.clamp(-p.accelFwd * 0.0038 * (0.88 + 0.12 * rollHeightFactor), -0.078, 0.080) + (p.bridgePitch || 0);
    p.roll = M.lerp(p.roll, targetRoll, Math.min(1, dt * 11));
    p.pitch = M.lerp(p.pitch, targetPitch, Math.min(1, dt * 11));

    // Slip & Drift Scoring + Persistent Tire Skidmarks (Black Rubber or Fiery NOS!) + Smoke & Sparks
    const slipRatio = M.clamp(Math.abs(vLat) / 10.5, 0, 1);
    // Gently align overhead camera only when cruising straight (never spin camera mid-drift!)
    if (slipRatio < 0.14 && vFwd > 8.5 && !handbrake && Math.abs(p.angVel || 0) < 0.45) {
      state.camYaw += M.angleDiff(state.camYaw, p.angle) * Math.min(1, dt * 0.65);
    }

    const isSkidding = (slipRatio > 0.14 && p.speed > 5) || (handbrake && p.speed > 5.0) || (trailBraking && p.speed > 9.0);
    if (isSkidding && p.jumpY < 0.2) {
      const smokeCol = state.nosActive ? [0.65, 0.90, 1.0] : [0.92, 0.94, 0.98];
      const backX = p.x - newFwdX * 1.45, backZ = p.z - newFwdZ * 1.45;
      const skidY = p.groundY || 0;
      engine.addSkid(backX - newRightX * 0.85, backZ - newRightZ * 0.85, p.angle, 0.48, 0.86, state.nosActive, skidY);
      engine.addSkid(backX + newRightX * 0.85, backZ + newRightZ * 0.85, p.angle, 0.48, 0.86, state.nosActive, skidY);
      if (Math.random() < 0.82) {
        engine.addParticle(backX + (Math.random() - 0.5) * 1.4, skidY + 0.35, backZ + (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 2, 1.8, (Math.random() - 0.5) * 2, 1.35, smokeCol, 0.58);
      }
      if ((slipRatio > 0.48 || state.nosActive) && Math.random() < 0.50) {
        const sparkCol = state.nosActive ? [0.2, 0.9, 1.0] : [1.0, 0.72, 0.16];
        engine.addParticle(backX, skidY + 0.25, backZ, (Math.random() - 0.5) * 7, 2.2 + Math.random() * 2, (Math.random() - 0.5) * 7, 0.35, sparkCol, 0.28, true);
      }
      const bvdDriftBonus = (road && (road.width >= 24 || road.noMedian)) ? 1.25 : 1.0;
      const pts = Math.round(Math.max(0.25, slipRatio) * p.speed * dt * 34 * state.driftMultiplier * bvdDriftBonus * profDriftScoreMul);
      state.activeDriftPts += pts;
      state.chapterDriftTotal += pts;
      state.score += pts;
      state.nos = Math.min(nosCap, state.nos + Math.max(0.2, slipRatio) * dt * 20);
      state.driftTimer = 2.0;
      state.missionStats.dr = Math.max(state.missionStats.dr, state.activeDriftPts);

      const driftSign = vLat > 1.8 ? 1 : (vLat < -1.8 ? -1 : 0);
      if (driftSign !== 0 && state.lastDriftSign && driftSign !== state.lastDriftSign && state.activeDriftPts > 160) {
        state.score += 350;
        state.nos = Math.min(nosCap, state.nos + 14);
        if (state.driftMultiplier < 10) state.driftMultiplier = Math.min(10, state.driftMultiplier + 2);
        if (audio) audio.playUi("combo");
        addPopup(`${L("KONTRA DRİFT", "COUNTER DRIFT", "KONTER-DRIFT", "انجراف عكسي")} x${state.driftMultiplier}`, "#00E5FF");
        setSubtitle(`${L("KONTRA DRİFT!", "COUNTER DRIFT!", "KONTER-DRIFT!", "انجراف عكسي!")} +350`, 1.5);
      }
      if (driftSign !== 0) state.lastDriftSign = driftSign;

      if (state.activeDriftPts > 280 && state.driftMultiplier < 10) {
        const nextMult = state.activeDriftPts > 3200 ? 10 : (state.activeDriftPts > 1800 ? 8 : (state.activeDriftPts > 850 ? 4 : 2));
        if (nextMult > state.driftMultiplier) {
          state.driftMultiplier = nextMult;
          addPopup(`${L("DRİFT", "DRIFT", "DRIFT", "درفت")} x${nextMult}!`, "#FF9F1C");
          if (audio) audio.playUi("combo");
        }
      }
      if (state.activeDriftPts > state.bestDriftPts) state.bestDriftPts = state.activeDriftPts;
    } else if (state.driftTimer > 0) {
      state.driftTimer -= dt;
      if (state.driftTimer <= 0) {
        state.driftMultiplier = 1;
        state.activeDriftPts = 0;
        state.lastDriftSign = 0;
      }
    }

    // Rigid-body Building, Tree/Pole, Bridge Deck, Water Seawall & City Boundary Collisions for Player
    resolveBuildingCollision(p, true);
    resolvePropCollisions(p, true, spec.mass * (1 + (upg.bumper || 0) * 0.22));
    stepInteractiveProps(dt);
    enforceWaterAndBridgeBoundary(p, true);

    if (!Number.isFinite(p.x) || !Number.isFinite(p.z) || !Number.isFinite(p.vx) || !Number.isFinite(p.vz)) {
      p.x = Number.isFinite(p.x) ? p.x : 0;
      p.z = Number.isFinite(p.z) ? p.z : 0;
      p.vx = 0;
      p.vz = 0;
      p.speed = 0;
      p.speedKmh = 0;
      p.angle = Number.isFinite(p.angle) ? p.angle : (state.camYaw || 0);
    }

    if (state.mode === "calibration") {
      if (audio) audio.update(rawDt, { speedKmh: p.speedKmh, throttle: throttle > 0.1, braking: !!p.braking, accelFwd: p.accelFwd || 0, slip: slipRatio, surface: state.currentSurface, nosActive: state.nosActive, wantedLevel: 1, pacing: "NEFES", pinDown: 0, nearestCopDist: 999, gear: p.gear, rpm: p.rpm, shiftCut: p.shiftTimer > 0 && p.shiftKind === "up", wheelsLost, engineFire: !!(dmgState && dmgState.engineFireActive) });
      return;
    }

    // Update Surprises, Smart Bot Traffic, Pedestrians, Tactical Police & Missions
    if (state.radarHeatCool > 0) state.radarHeatCool = Math.max(0, state.radarHeatCool - dt);
    stepSurprises(dt, spec, upg);
    stepCivilians(dt, spec, upg);
    stepPedestrians(dt);
    const { nearestCopDist, copPan } = stepPolice(dt, spec, upg);
    stepPacingAndObjectives(dt);

    // Slipstream / Hava Koridoru drafting behind moving traffic or police
    let drafting = false;
    if (p.speed > 17 && !p.braking) {
      const pfx = Math.sin(p.angle), pfz = Math.cos(p.angle);
      const prx = Math.cos(p.angle), prz = -Math.sin(p.angle);
      for (let i = 0; i < state.civilians.length; i++) {
        const c = state.civilians[i];
        if (c.speed < 6) continue;
        const dx = c.x - p.x, dz = c.z - p.z;
        const fwdD = dx * pfx + dz * pfz;
        const latD = Math.abs(dx * prx + dz * prz);
        if (fwdD > 4.2 && fwdD < 15.5 && latD < 2.2) {
          drafting = true;
          break;
        }
      }
    }
    if (drafting) {
      const prevT = state.slipstreamTimer || 0;
      state.slipstreamTimer = prevT + dt;
      if (state.slipstreamTimer >= 0.85) {
        state.slipstreamTimer = 0;
        state.nos = Math.min(nosCap, state.nos + 7);
        state.score += 75;
        p.vx += Math.sin(p.angle) * 1.3;
        p.vz += Math.cos(p.angle) * 1.3;
        addPopup(L("HAVA KORİDORU! +75", "SLIPSTREAM! +75", "WINDSCHATTEN! +75", "سحب هوائي! +75"), "#00E5FF");
      }
    } else {
      state.slipstreamTimer = Math.max(0, (state.slipstreamTimer || 0) - dt * 1.5);
    }

    if (audio) {
      audio.update(rawDt, {
        speedKmh: p.speedKmh,
        throttle: throttle > 0.1,
        braking: !!p.braking,
        accelFwd: p.accelFwd || 0,
        slip: slipRatio,
        surface: state.currentSurface,
        inUnderpass: !!state.inUnderpass,
        flatTire: p.flatTire > 0,
        nosActive: state.nosActive,
        wantedLevel: state.wantedLevel,
        pacing: state.pacing,
        pinDown: state.pinDown,
        nearestCopDist,
        copPan,
        gear: p.gear,
        rpm: p.rpm,
        shiftCut: p.shiftTimer > 0 && p.shiftKind === "up",
        wheelsLost,
        damagePct: dmgState ? (dmgState.damagePct || 0) : 0,
        engineFire: !!(dmgState && dmgState.engineFireActive),
        turboLevel: upg.turbo || 0,
        exhaustPack: state.custom.exhaustPack || "stock"
      });
    }
  }

  function triggerPlayerCollisionResponse(hitX, hitZ, impactForce, tangentSpeed = 0) {
    const p = state.player;
    const prevDmg = engine && engine.getDamageState ? engine.getDamageState() : null;
    const prevGlass = prevDmg ? (prevDmg.windshieldBroken || 0) : 0;
    const prevWheels = prevDmg ? (prevDmg.wheelsLost || 0) : 0;

    if (impactForce > 6.2 && engine && engine.applyPlayerImpact) {
      engine.applyPlayerImpact(hitX, hitZ, impactForce, p);
    }
    const postDmg = engine && engine.getDamageState ? engine.getDamageState() : null;
    const brokeGlass = postDmg && (postDmg.windshieldBroken || 0) > prevGlass;
    const lostWheel = postDmg && (postDmg.wheelsLost || 0) > prevWheels;
    const pan = computeSpatialPan(hitX, hitZ, 1.4);

    if (impactForce > 3.5) {
      state.camShake = Math.min(1.0, Math.max(state.camShake, impactForce / 19));
      vibrate(impactForce > 14 ? 42 : 24);
      if (impactForce > 12.5) {
        triggerImpactSlowMo(M.clamp((impactForce - 10) / 18, 0.35, 1.0));
      }
      if (audio) {
        audio.playCrash(impactForce, {
          glass: brokeGlass || impactForce > 14,
          wheel: lostWheel,
          scrape: tangentSpeed > 4.5,
          pan
        });
      }
      const sparkCount = Math.min(14, Math.max(4, Math.floor(impactForce * 0.6)));
      const hitY = (p.groundY || 0) + 0.55;
      for (let s = 0; s < sparkCount; s++) {
        engine.addParticle(
          hitX, hitY, hitZ,
          (Math.random() - 0.5) * 11, 2.5 + Math.random() * 4.5, (Math.random() - 0.5) * 11,
          0.42, [1.0, 0.68, 0.14], 0.36
        );
      }
    } else if (tangentSpeed > 4.5 && audio && audio.playScrape) {
      audio.playScrape(tangentSpeed, pan);
    }
  }

  function enforceWaterAndBridgeBoundary(car, isPlayer) {
    if (!world) return false;
    const br = getBridgeElevation(car.x, car.z, car.groundY || 0);
    if (br.onBridge) {
      car.groundY = Math.max(br.y - 0.10, M.lerp(car.groundY || 0, br.y, 0.85));
      const fwdSlope = Math.sin(car.angle || 0) * (br.slopeX || 0) + Math.cos(car.angle || 0) * (br.slopeZ || 0);
      car.bridgePitch = M.lerp(car.bridgePitch || 0, -Math.atan(fwdSlope), 0.55);
      const hasGuardrail = br.y >= 1.35 || !!isPointInWater(car.x, car.z, 0.8);
      const maxLat = br.halfW - 0.85;
      if (hasGuardrail && br.latDist > maxLat) {
        const push = br.latDist - maxLat;
        car.x -= br.nx * push;
        car.z -= br.nz * push;
        const vn = (car.vx || 0) * br.nx + (car.vz || 0) * br.nz;
        if (vn > 0) {
          car.vx -= br.nx * vn * 1.42;
          car.vz -= br.nz * vn * 1.42;
          if (isPlayer && vn > 4.5) {
            triggerPlayerCollisionResponse(car.x + br.nx * 0.9, car.z + br.nz * 0.9, vn * 1.15, Math.hypot(car.vx, car.vz));
          }
        }
        return true;
      }
      return false;
    }

    car.groundY = M.lerp(car.groundY || 0, 0, 0.65);
    if (car.groundY < 0.015) car.groundY = 0;
    car.bridgePitch = M.lerp(car.bridgePitch || 0, 0, 0.45);
    if (Math.abs(car.bridgePitch) < 0.002) car.bridgePitch = 0;
    const wz = isPointInWater(car.x, car.z, 1.35);
    if (wz) {
      const dLeft = Math.abs(car.x - (wz.minX - 1.35));
      const dRight = Math.abs((wz.maxX + 1.35) - car.x);
      const dTop = Math.abs(car.z - (wz.minZ - 1.35));
      const dBot = Math.abs((wz.maxZ + 1.35) - car.z);
      const m = Math.min(dLeft, dRight, dTop, dBot);
      let nx = 0, nz = 0;
      if (m === dLeft) { car.x = wz.minX - 1.35; nx = -1; }
      else if (m === dRight) { car.x = wz.maxX + 1.35; nx = 1; }
      else if (m === dTop) { car.z = wz.minZ - 1.35; nz = -1; }
      else { car.z = wz.maxZ + 1.35; nz = 1; }
      const vn = (car.vx || 0) * (-nx) + (car.vz || 0) * (-nz);
      if (vn > 0) {
        car.vx += nx * vn * 1.45;
        car.vz += nz * vn * 1.45;
      }
      if (isPlayer && vn > 4.5) {
        triggerPlayerCollisionResponse(car.x, car.z, vn * 1.1, Math.hypot(car.vx, car.vz));
        setSubtitle(L("Boğaz Rıhtım Duvarı! Köprüyü Kullan!", "Bosphorus Seawall! Take the Bridge!", "Bosporus-Kaimauer! Nimm die Brücke!", "حاجز البوسفور البحري! اعبر الجسر!"), 1.8);
      }
      return true;
    }
    return false;
  }

  const _bldQuery = [];
  const _propQuery = [];
  const _tlQuery = [];

  function resolveBuildingCollision(car, isPlayer) {
    if (!world) return false;
    let hit = false;
    const off = car.kind === "tram" ? 2.1 : 1.05;
    const rad = car.kind === "tram" ? 1.25 : 0.98;
    const sinA = Math.sin(car.angle || 0), cosA = Math.cos(car.angle || 0);
    const candBuildings = (world.spatial && world.spatial.buildings)
      ? world.spatial.buildings.queryRadius(car.x, car.z, 7.5, _bldQuery)
      : world.buildings;
    for (let i = 0; i < candBuildings.length; i++) {
      const b = candBuildings[i];
      const bMinX = b.cx - b.w * 0.5, bMaxX = b.cx + b.w * 0.5;
      const bMinZ = b.cz - b.d * 0.5, bMaxZ = b.cz + b.d * 0.5;
      for (let end = -1; end <= 1; end += 2) {
        const cx = car.x + sinA * off * end;
        const cz = car.z + cosA * off * end;
        const clX = M.clamp(cx, bMinX, bMaxX);
        const clZ = M.clamp(cz, bMinZ, bMaxZ);
        const dx = cx - clX;
        const dz = cz - clZ;
        const dSq = dx * dx + dz * dz;
        if (dSq >= rad * rad) continue;

        hit = true;
        let nx = 0, nz = 0, overlap = 0;
        let hitX = clX, hitZ = clZ;
        if (dSq > 1e-6) {
          const d = Math.sqrt(dSq);
          nx = dx / d;
          nz = dz / d;
          overlap = rad - d;
        } else {
          // Center of hull circle is inside building AABB — push along shallowest face
          const ox = (b.w * 0.5 + rad) - Math.abs(cx - b.cx);
          const oz = (b.d * 0.5 + rad) - Math.abs(cz - b.cz);
          if (ox < oz) {
            const sign = cx >= b.cx ? 1 : -1;
            nx = sign;
            hitX = b.cx + sign * b.w * 0.5;
            overlap = ox;
          } else {
            const sign = cz >= b.cz ? 1 : -1;
            nz = sign;
            hitZ = b.cz + sign * b.d * 0.5;
            overlap = oz;
          }
        }
        car.x += nx * overlap;
        car.z += nz * overlap;

        const vn = -((car.vx || 0) * nx + (car.vz || 0) * nz);
        const tx = -nz, tz = nx;
        const vt = (car.vx || 0) * tx + (car.vz || 0) * tz;
        if (vn > 0) {
          // Wall Sliding with corner lever yaw torque (keeps >= 88% tangential momentum!)
          car.vx += nx * vn * 1.18 - tx * vt * 0.06;
          car.vz += nz * vn * 1.18 - tz * vt * 0.06;
          if (car.angVel !== undefined) {
            const lever = (hitX - car.x) * (-nz) - (hitZ - car.z) * nx;
            car.angVel += M.clamp(lever * vn * 0.055, -1.8, 1.8);
          }
        }
        if (isPlayer && vn > 6.5) {
          triggerPlayerCollisionResponse(hitX, hitZ, vn, Math.abs(vt));
        }
      }
    }

    // Roundabout Center Plaza Island Soft Curb
    if (world.roundabouts) {
      for (let i = 0; i < world.roundabouts.length; i++) {
        const rb = world.roundabouts[i];
        const dx = car.x - rb.x, dz = car.z - rb.z;
        const d = Math.hypot(dx, dz);
        const minR = (rb.innerR || 7.2) + 1.15;
        if (d < minR && d > 0.01) {
          hit = true;
          const nx = dx / d, nz = dz / d;
          car.x = rb.x + nx * minR;
          car.z = rb.z + nz * minR;
          const vn = -((car.vx || 0) * nx + (car.vz || 0) * nz);
          if (vn > 0) {
            car.vx += nx * vn * 1.15;
            car.vz += nz * vn * 1.15;
          }
          if (isPlayer && vn > 6.5) {
            triggerPlayerCollisionResponse(rb.x + nx * (rb.innerR || 7.2), rb.z + nz * (rb.innerR || 7.2), vn, Math.hypot(car.vx, car.vz));
          }
        }
      }
    }

    const bx = world.bounds;
    if (bx) {
      let bHit = false;
      let bImpact = 0;
      let hx = car.x, hz = car.z;
      if (car.x < bx.minX) { bImpact = Math.max(bImpact, Math.abs(car.vx || 0)); car.x = bx.minX; car.vx = Math.abs(car.vx || 0) * 0.55; hx = bx.minX; bHit = true; }
      if (car.x > bx.maxX) { bImpact = Math.max(bImpact, Math.abs(car.vx || 0)); car.x = bx.maxX; car.vx = -Math.abs(car.vx || 0) * 0.55; hx = bx.maxX; bHit = true; }
      if (car.z < bx.minZ) { bImpact = Math.max(bImpact, Math.abs(car.vz || 0)); car.z = bx.minZ; car.vz = Math.abs(car.vz || 0) * 0.55; hz = bx.minZ; bHit = true; }
      if (car.z > bx.maxZ) { bImpact = Math.max(bImpact, Math.abs(car.vz || 0)); car.z = bx.maxZ; car.vz = -Math.abs(car.vz || 0) * 0.55; hz = bx.maxZ; bHit = true; }
      if (bHit) {
        hit = true;
        if (isPlayer && bImpact > 6.8) {
          triggerPlayerCollisionResponse(hx, hz, bImpact * 0.85, Math.hypot(car.vx || 0, car.vz || 0));
        }
      }
    }
    return hit;
  }

  function stepInteractiveProps(dt) {
    if (!world) return;
    const trees = world.trees || [];
    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i];
      if (tr.hitCooldown > 0) tr.hitCooldown = Math.max(0, tr.hitCooldown - dt);
      const target = tr.restAngle || 0;
      if (Math.abs(tr.bentAngle - target) > 0.001 || Math.abs(tr.bendVel || 0) > 0.001) {
        tr.bendVel = (tr.bendVel || 0) + ((target - tr.bentAngle) * 28.0 - (tr.bendVel || 0) * 5.2) * dt;
        tr.bentAngle = M.clamp(tr.bentAngle + tr.bendVel * dt, 0, 1.35);
      }
    }
    const poles = [world.lamps || [], world.trafficLights || []];
    for (let g = 0; g < poles.length; g++) {
      const list = poles[g];
      for (let i = 0; i < list.length; i++) {
        const lp = list[i];
        if (lp.hitCooldown > 0) lp.hitCooldown = Math.max(0, lp.hitCooldown - dt);
        if (lp.flicker > 0) lp.flicker = Math.max(0, lp.flicker - dt);
        const target = lp.restAngle || 0;
        if (Math.abs(lp.bentAngle - target) > 0.001 || Math.abs(lp.bendVel || 0) > 0.001) {
          lp.bendVel = (lp.bendVel || 0) + ((target - lp.bentAngle) * 42.0 - (lp.bendVel || 0) * 6.8) * dt;
          lp.bentAngle = M.clamp(lp.bentAngle + lp.bendVel * dt, 0, 1.42);
        }
      }
    }
  }

  function resolvePropCollisions(car, isPlayer, massMult = 1.0) {
    if (!world) return;
    if ((car.jumpY || 0) > 1.8 || (car.groundY || 0) > 1.2) return;
    const carSpd = Math.hypot(car.vx || 0, car.vz || 0);

    // 1. Trees (trunk collision + wood/leaf debris + bending spring)
    const trees = (world.spatial && world.spatial.trees)
      ? world.spatial.trees.queryRadius(car.x, car.z, 6.0, _propQuery)
      : (world.trees || []);
    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i];
      if (Math.abs(car.x - tr.x) > 3.6 || Math.abs(car.z - tr.z) > 3.6) continue;
      const minR = 1.22 * (tr.s || 1.0);
      const dx = car.x - tr.x, dz = car.z - tr.z;
      const d = Math.hypot(dx, dz);
      if (d < minR && d > 0.001) {
        const nx = dx / d, nz = dz / d;
        const overlap = minR - d;
        car.x += nx * overlap;
        car.z += nz * overlap;
        const vn = -((car.vx || 0) * nx + (car.vz || 0) * nz);
        if (vn > 0) {
          car.vx = (car.vx || 0) + nx * vn * 1.12;
          car.vz = (car.vz || 0) + nz * vn * 1.12;
        }
        if ((tr.hitCooldown || 0) <= 0) {
          const imp = Math.max(carSpd, Math.max(0, vn));
          tr.hitCooldown = 0.45;
          const bdx = (car.vx || 0) - nx * 6.0;
          const bdz = (car.vz || 0) - nz * 6.0;
          const bLen = Math.hypot(bdx, bdz) || 1;
          tr.bendDirX = bdx / bLen;
          tr.bendDirZ = bdz / bLen;
          const kick = M.clamp(imp * 0.14 * massMult, 0.35, 4.4);
          tr.bendVel = (tr.bendVel || 0) + kick * 2.2;
          tr.bentAngle = Math.max(tr.bentAngle || 0, Math.min(0.55, kick * 0.12));
          tr.restAngle = Math.max(tr.restAngle || 0, M.clamp(imp * 0.022, 0.12, 0.68));
          if (engine) {
            if (engine.addDebrisBurst) engine.addDebrisBurst(tr.x, tr.z, [0.38, 0.25, 0.15], 5);
            for (let l = 0; l < 6; l++) {
              engine.addParticle(
                tr.x + (Math.random() - 0.5) * 1.4,
                2.8 + Math.random() * 1.6,
                tr.z + (Math.random() - 0.5) * 1.4,
                (Math.random() - 0.5) * 5.5,
                1.5 + Math.random() * 2.4,
                (Math.random() - 0.5) * 5.5,
                0.48,
                [0.16, 0.58, 0.26],
                0.72
              );
            }
          }
          if (isPlayer && imp > 3.5) {
            triggerPlayerCollisionResponse(tr.x, tr.z, imp * 0.72, 2.0);
            state.score += 65;
            addPopup(L("AĞAÇ DARBESİ!", "TREE SMASH!", "BAUMTREFFER!", "اصطدام شجرة!"), "#84CC16");
          }
        }
      }
    }

    // 2. Streetlamps & Traffic Light Poles (metal impact sparks + permanent bend + broken bulbs)
    const hitPoleList = (list, isTrafficLight) => {
      for (let i = 0; i < list.length; i++) {
        const lp = list[i];
        if (Math.abs(car.x - lp.x) > 3.0 || Math.abs(car.z - lp.z) > 3.0) continue;
        const alreadyFlat = (lp.bentAngle || 0) > 0.85;
        const minR = alreadyFlat ? 0.65 : 1.05;
        const dx = car.x - lp.x, dz = car.z - lp.z;
        const d = Math.hypot(dx, dz);
        if (d < minR && d > 0.001) {
          const nx = dx / d, nz = dz / d;
          const overlap = minR - d;
          car.x += nx * overlap * (alreadyFlat ? 0.35 : 0.85);
          car.z += nz * overlap * (alreadyFlat ? 0.35 : 0.85);
          const vn = -((car.vx || 0) * nx + (car.vz || 0) * nz);
          if (vn > 0 && !alreadyFlat) {
            car.vx = (car.vx || 0) + nx * vn * 0.68;
            car.vz = (car.vz || 0) + nz * vn * 0.68;
          }
          if ((lp.hitCooldown || 0) <= 0) {
            const imp = Math.max(carSpd, Math.max(0, vn));
            lp.hitCooldown = 0.45;
            lp.broken = true;
            lp.flicker = 1.8;
            const bdx = (car.vx || 0) - nx * 5.0;
            const bdz = (car.vz || 0) - nz * 5.0;
            const bLen = Math.hypot(bdx, bdz) || 1;
            lp.bendDirX = bdx / bLen;
            lp.bendDirZ = bdz / bLen;
            const kick = M.clamp(imp * 0.16 * massMult, 0.45, 5.2);
            lp.bendVel = (lp.bendVel || 0) + kick * 2.8;
            lp.bentAngle = Math.max(lp.bentAngle || 0, Math.min(0.65, kick * 0.14));
            lp.restAngle = Math.max(lp.restAngle || 0, M.clamp(0.28 + imp * 0.036, 0.30, 1.26));
            if (engine) {
              for (let s = 0; s < 8; s++) {
                engine.addParticle(
                  lp.x + (Math.random() - 0.5) * 0.6,
                  1.1 + Math.random() * 2.5,
                  lp.z + (Math.random() - 0.5) * 0.6,
                  (Math.random() - 0.5) * 8.5,
                  2.0 + Math.random() * 4.0,
                  (Math.random() - 0.5) * 8.5,
                  0.36,
                  s % 2 === 0 ? [1.0, 0.82, 0.25] : [0.35, 0.92, 1.0],
                  0.42
                );
              }
            }
            if (isPlayer && imp > 3.2) {
              triggerPlayerCollisionResponse(lp.x, lp.z, imp * 0.58, 3.0);
              state.score += 120;
              state.missionStats.cr++;
              addPopup(
                isTrafficLight
                  ? L("TRAFİK DİREĞİ! +120", "SIGNAL POLE! +120", "AMPELMAST! +120", "عمود إشارة! +120")
                  : L("DİREK YAMULDU! +120", "POLE SMASH! +120", "LATERNE UMGEHAUEN! +120", "تحطيم عمود! +120"),
                "#FBBF24"
              );
            }
          }
        }
      }
    };
    const qLamps = (world.spatial && world.spatial.lamps)
      ? world.spatial.lamps.queryRadius(car.x, car.z, 5.0, _propQuery)
      : (world.lamps || []);
    hitPoleList(qLamps, false);
    const qLights = (world.spatial && world.spatial.trafficLights)
      ? world.spatial.trafficLights.queryRadius(car.x, car.z, 5.0, _tlQuery)
      : (world.trafficLights || []);
    hitPoleList(qLights, true);
  }

  // Professional 2-Circle Longitudinal Capsule Rigid-Body Car-to-Car Collision (torque + Coulomb friction)
  function resolveCarPair(a, b, mA = 1.0, mB = 1.0, radiusSumOverride = 0) {
    const offA = a.kind === "tram" ? 2.1 : 1.02;
    const radA = a.kind === "tram" ? 1.25 : 0.98;
    const offB = b.kind === "tram" ? 2.1 : 1.02;
    const radB = b.kind === "tram" ? 1.25 : 0.98;
    const minSep = radiusSumOverride > 0 ? Math.min(radA + radB, radiusSumOverride * 0.72) : (radA + radB);

    const sinA = Math.sin(a.angle || 0), cosA = Math.cos(a.angle || 0);
    const sinB = Math.sin(b.angle || 0), cosB = Math.cos(b.angle || 0);

    let bestD = Infinity, bestAx = a.x, bestAz = a.z, bestBx = b.x, bestBz = b.z;
    for (let ia = -1; ia <= 1; ia += 2) {
      const cAx = a.x + sinA * offA * ia;
      const cAz = a.z + cosA * offA * ia;
      for (let ib = -1; ib <= 1; ib += 2) {
        const cBx = b.x + sinB * offB * ib;
        const cBz = b.z + cosB * offB * ib;
        const d = Math.hypot(cBx - cAx, cBz - cAz);
        if (d < bestD) {
          bestD = d;
          bestAx = cAx; bestAz = cAz;
          bestBx = cBx; bestBz = cBz;
        }
      }
    }

    if (bestD >= minSep || bestD < 0.0005) return { impact: 0, tangent: 0, hitX: 0, hitZ: 0 };

    const nx = (bestBx - bestAx) / bestD;
    const nz = (bestBz - bestAz) / bestD;
    const overlap = minSep - bestD;
    const invA = 1 / mA, invB = 1 / mB;
    const invSum = invA + invB;

    // Positional separation (weighted by inverse mass)
    a.x -= nx * overlap * (invA / invSum);
    a.z -= nz * overlap * (invA / invSum);
    b.x += nx * overlap * (invB / invSum);
    b.z += nz * overlap * (invB / invSum);

    const hitX = (bestAx + bestBx) * 0.5;
    const hitZ = (bestAz + bestBz) * 0.5;

    const rAx = hitX - a.x, rAz = hitZ - a.z;
    const rBx = hitX - b.x, rBz = hitZ - b.z;
    const invIA = 1 / (3.1 * mA);
    const invIB = 1 / (3.1 * mB);

    const wA = a.angVel || 0;
    const wB = b.angVel || 0;
    const vAx = (a.vx || 0) + wA * rAz;
    const vAz = (a.vz || 0) - wA * rAx;
    const vBx = (b.vx || 0) + wB * rBz;
    const vBz = (b.vz || 0) - wB * rBx;

    const rvx = vBx - vAx, rvz = vBz - vAz;
    const relNormal = rvx * nx + rvz * nz;

    if (relNormal < 0) {
      const restitution = 0.24;
      const rAcrossN = nx * rAz - nz * rAx;
      const rBcrossN = nx * rBz - nz * rBx;
      const denomN = invA + invB + rAcrossN * rAcrossN * invIA + rBcrossN * rBcrossN * invIB;
      const jn = -(1 + restitution) * relNormal / denomN;

      // Tangential Coulomb friction
      const tx = -nz, tz = nx;
      const relTang = rvx * tx + rvz * tz;
      const rAcrossT = tx * rAz - tz * rAx;
      const rBcrossT = tx * rBz - tz * rBx;
      const denomT = invA + invB + rAcrossT * rAcrossT * invIA + rBcrossT * rBcrossT * invIB;
      const jt = M.clamp(-relTang / denomT, -0.32 * jn, 0.32 * jn);

      const jx = jn * nx + jt * tx;
      const jz = jn * nz + jt * tz;

      a.vx = (a.vx || 0) - jx * invA;
      a.vz = (a.vz || 0) - jz * invA;
      b.vx = (b.vx || 0) + jx * invB;
      b.vz = (b.vz || 0) + jz * invB;

      const tauA = (-jx) * rAz - (-jz) * rAx;
      const tauB = jx * rBz - jz * rBx;
      a.angVel = M.clamp(wA + tauA * invIA, -7.5, 7.5);
      b.angVel = M.clamp(wB + tauB * invIB, -7.5, 7.5);
      if (a.pitch !== undefined) a.pitch = M.clamp(a.pitch + (nx * sinA + nz * cosA) * 0.08, -0.14, 0.14);
      if (b.pitch !== undefined) b.pitch = M.clamp(b.pitch - (nx * sinB + nz * cosB) * 0.08, -0.14, 0.14);

      return { impact: -relNormal, tangent: Math.abs(relTang), hitX, hitZ, nx, nz };
    }
    return { impact: 0.4, tangent: 0, hitX, hitZ, nx, nz };
  }

  function stepSurprises(dt, spec, upg) {
    const p = state.player;
    for (let i = 0; i < state.surprises.length; i++) {
      const s = state.surprises[i];
      if (!s.active) {
        s.respawn -= dt;
        if (s.respawn <= 0) s.active = true;
        continue;
      }
      const d = Math.hypot(p.x - s.x, p.z - s.z);
      if (d < 3.8 && p.jumpY < 0.4) {
        s.active = false;
        s.respawn = 24;
        if (s.kind === "ramp") {
          p.jumpVy = 10.6 + p.speed * 0.12;
          state.score += 300;
          addPopup(L("RAMPA SIÇRAYIŞI!", "RAMP JUMP!", "RAMPENSPRUNG!", "قفزة منحدر!"), "#FF9F1C");
          setSubtitle(L("Asfalt Rampası! Havada yön ver = AIR DRIFT!", "Asphalt Ramp! Steer mid-air = AIR DRIFT!", "Asphaltrampe! In der Luft lenken = AIR DRIFT!", "منحدر! وجّه في الهواء لدرفت جوي!"), 2.2);
        } else if (s.kind === "puddle") {
          state.nos = Math.min(120, state.nos + 35);
          state.score += 200;
          const putOut = engine && engine.extinguishFire && engine.extinguishFire();
          if (putOut) {
            addPopup(L("YANGIN SÖNDÜ!", "FIRE EXTINGUISHED!", "FEUER GELÖSCHT!", "انطفأ الحريق!"), "#00E5FF");
            setSubtitle(L("Su Birikintisi Motor Yangınını Söndürdü & NOS Doldu!", "Splash put out engine fire & filled NOS!", "Pfütze löscht Motorbrand & füllt NOS!", "الماء أطفأ حريق المحرك وملأ NOS!"), 2.4);
          } else {
            setSubtitle(L("Su Birikintisi Drifti! NOS Doldu!", "Splash Drift! NOS Refilled!", "Pfützen-Drift! NOS aufgefüllt!", "انجراف مائي! امتلأ NOS!"), 2.0);
          }
        } else if (s.kind === "oil") {
          p.oilTimer = 1.6;
          state.nos = Math.min(120, state.nos + 25);
          state.score += 220;
          state.missionStats.oil++;
          state.police.forEach(c => { if (Math.hypot(c.x - p.x, c.z - p.z) < 22) c.spinOut = 1.1; });
          setSubtitle(L("YAĞ LEKESİ! KAY VE POLİSİ ŞAŞIRT! +220", "OIL SLICK! SLIDE & SHAKE COPS! +220", "ÖLFLECK! SCHLITTERN & POLIZEI TÄUSCHEN! +220", "بقعة زيت! انزلق وأربك الشرطة! +220"), 2.2);
        } else if (s.kind === "cones") {
          state.police.forEach(c => { if (Math.hypot(c.x - p.x, c.z - p.z) < 28) c.blinded = 2.5; });
          state.score += 250;
          state.missionStats.cr += 2;
          if (engine.addDebrisBurst) engine.addDebrisBurst(s.x, s.z, [1.0, 0.45, 0.08], 8);
          if (audio) audio.playCrash("light");
          setSubtitle(L("Pazar Kasaları Devrildi! Polisler Yavaşladı!", "Market Crates Smashed! Police Slowed!", "Marktkisten umgefahren! Polizei gebremst!", "تحطمت الصناديق! تباطأت الشرطة!"), 2.2);
        } else if (s.kind === "bass") {
          state.shockwave = 1.0;
          if (audio) audio.playShockwave();
          vibrate(25);
          state.police.forEach(c => {
            const dx = c.x - p.x, dz = c.z - p.z;
            const cd = Math.hypot(dx, dz) || 1;
            if (cd < 16) {
              c.vx += (dx / cd) * 26;
              c.vz += (dz / cd) * 26;
              c.spinOut = 1.6;
            }
          });
          setSubtitle(L("BASS BOOST Şok Dalgası!", "BASS BOOST Shockwave!", "BASS-BOOST-Druckwelle!", "موجة صدمة BASS BOOST!"), 2.2);
        } else if (s.kind === "roadwork") {
          p.vx *= 0.5; p.vz *= 0.5;
          state.camShake = 0.8;
          vibrate(30);
          if (audio) audio.playCrash("med");
          setSubtitle(L("Belediye Yol Çalışması! Hız Düştü!", "Roadwork Zone! Speed Dropped!", "Baustelle! Tempo gesunken!", "أعمال طريق! انخفضت السرعة!"), 2.2);
        } else if (s.kind === "spikes") {
          if ((upg.tire || 0) < 3) {
            p.flatTire = (upg.tire || 0) === 2 ? 4.5 : 8.0;
            vibrate(45);
            if (audio && audio.playTireBlowout) audio.playTireBlowout(computeSpatialPan(s.x, s.z, 1.5));
            else if (audio) audio.playCrash("med");
            setSubtitle(L("Polis Kapanı! Lastik Patladı!", "Spike Strip! Flat Tire!", "Nagelband! Reifen platt!", "شريط مسامير! ثقب إطار!"), 2.6);
          } else {
            setSubtitle(L("Zırhlı Lastik Kapanı Aştı!", "Run-Flat Tires Cleared Spikes!", "Pannenlaufreifen meistern Nagelband!", "الإطارات المصفحة تجاوزت الحاجز!"), 2.0);
          }
        } else if (s.kind === "simit") {
          state.police.forEach(c => { if (Math.hypot(c.x - p.x, c.z - p.z) < 25) c.blinded = 3.0; });
          state.missionStats.cr += 2;
          if (engine.addDebrisBurst) engine.addDebrisBurst(s.x, s.z, [0.92, 0.72, 0.28], 10);
          setSubtitle(L("Simit Arabası Devrildi — Martılar Polis Görüşünü Kapattı!", "Simit Cart Hit — Seagulls Blocked Police View!", "Simit-Karren getroffen — Möwen blenden Polizei!", "انقلبت عربة السميت — النوارس حجبت رؤية الشرطة!"), 2.6);
        } else if (s.kind === "speedtrap") {
          if (p.speedKmh >= 62) {
            const spdBonus = Math.round(p.speedKmh * 3.5);
            state.nos = Math.min(120, state.nos + 25);
            bumpAdrenaline(L("EDS RADAR!", "SPEED TRAP!", "BLITZER!", "رادار سرعة!"), spdBonus);
            if (p.speedKmh >= 95 && state.gameMode !== "freeroam" && state.gameMode !== "drift" && state.wantedLevel < 5 && (state.radarHeatCool || 0) <= 0) {
              state.wantedLevel++;
              state.radarHeatCool = 18;
              setSubtitle(L(`EDS Radar Flaş! ${p.speedKmh} km/s — Aranma Seviyesi ${state.wantedLevel}!`, `Speed Trap Flash! ${p.speedKmh} km/h — Wanted ${state.wantedLevel}!`, `Blitzer ausgelöst! ${p.speedKmh} km/h — Fahndung ${state.wantedLevel}!`, `فلاش رادار! ${p.speedKmh} كم/س — مستوى المطاردة ${state.wantedLevel}!`), 2.6);
            } else {
              setSubtitle(L(`EDS Hız Radarı Patladı (${p.speedKmh} km/s)! NOS Doldu!`, `Speed Trap Triggered (${p.speedKmh} km/h)! NOS Refilled!`, `Blitzer passiert (${p.speedKmh} km/h)! NOS voll!`, `تجاوزت الرادار (${p.speedKmh} كم/س)! امتلأ NOS!`), 2.2);
            }
            if (audio) audio.playUi("combo");
            addPopup(`${L("RADAR FLAŞI!", "RADAR FLASH!", "BLITZER!", "فلاش رادار!")} ${p.speedKmh} +${spdBonus}`, "#00E5FF");
          } else {
            s.active = true;
            s.respawn = 0;
          }
        } else if (s.kind === "driftzone") {
          const isDriftingNow = state.driftTimer > 0 || state.activeDriftPts > 0 || Math.abs(p.angVel || 0) > 0.55 || p.braking;
          if (isDriftingNow && p.speedKmh >= 24) {
            s.respawn = 18;
            const dBonus = Math.round(450 * state.driftMultiplier);
            state.nos = Math.min(120, state.nos + 25);
            state.chapterDriftTotal += dBonus;
            bumpAdrenaline(L("DRİFT KAPISI!", "DRIFT GATE!", "DRIFT-TOR!", "بوابة درفت!"), dBonus);
            if (audio) audio.playUi("combo");
            addPopup(`${L("DRİFT KAPISI!", "DRIFT GATE!", "DRIFT-TOR!", "بوابة درفت!")} +${dBonus}`, "#00E5FF");
            setSubtitle(L(`Drift Kapısından Yanlayarak Geçtin! +${dBonus} & NOS!`, `Drifted Through Gate! +${dBonus} & NOS!`, `Durch Drift-Tor gedriftet! +${dBonus} & NOS!`, `انجرفت عبر البوابة! +${dBonus} و NOS!`), 2.4);
          } else {
            s.active = true;
            s.respawn = 0;
          }
        } else if (s.kind === "carwash") {
          s.respawn = 34;
          p.flatTire = 0;
          state.score += 150;
          state.nos = Math.min(120, state.nos + 35);
          state.escapeProgress = 0;
          if (state.gameMode !== "freeroam" && state.gameMode !== "drift") {
            state.wantedLevel = Math.max(1, state.wantedLevel - 2);
          }
          if (engine && engine.fieldPatchPlayer) engine.fieldPatchPlayer(0.45);
          else if (engine && engine.repairPlayer) engine.repairPlayer();
          if (audio && audio.playRepairSound) audio.playRepairSound();
          else if (audio) audio.playUi("wrench");
          addPopup(L("OTO YIKAMA! HASAR -%45 & ARANMA -2", "CAR WASH! DAMAGE -45% & HEAT -2", "WASCHANLAGE! SCHADEN -45% & FAHNDUNG -2", "غسيل! ضرر -45% ومطاردة -2"), "#00E5FF");
          setSubtitle(L("Oto Yıkama & Tamir! Motor soğudu, izler silindi (-2 ★)!", "Car Wash & Repair! Engine cooled & Heat dropped (-2 ★)!", "Waschanlage & Service! Motor kühl & Fahndung -2 ★!", "غسيل وإصلاح! برد المحرك وانخفضت المطاردة (-2 ★)!"), 2.8);
        } else if (s.kind === "repair") {
          p.flatTire = 0;
          state.nos = Math.min(120, state.nos + (spec.doublePerk ? 55 : 30));
          if (engine && engine.fieldPatchPlayer) engine.fieldPatchPlayer(spec.doublePerk ? 0.50 : 0.35);
          else if (engine && engine.repairPlayer) engine.repairPlayer();
          if (audio && audio.playRepairSound) audio.playRepairSound();
          else if (audio) audio.playUi("wrench");
          addPopup(L("SAHA ONARIMI!", "FIELD REPAIR!", "FELDREPARATUR!", "إصلاح ميداني!"), "#10B981");
          setSubtitle(
            spec.doublePerk
              ? L("Saha Tamiri (Kartal Çift)! Motor Söndü, Hasar -%50!", "Field Repair (Double Perk)! Damage -50%!", "Feldreparatur (Doppelbonus)! Schaden -50%!", "إصلاح ميداني مضاعف! ضرر -50%!")
              : L("Hızlı Saha Onarımı! Hasar Azaldı & Tekerler Onarıldı!", "Quick Field Repair! Damage Reduced & Tires Fixed!", "Schnellreparatur! Schaden gesenkt & Reifen geflickt!", "إصلاح سريع! انخفض الضرر وتم إصلاح الإطارات!"),
            2.6
          );
        }
      }
    }

    // Physical Scatterable Traffic Cones (radial launch with zero player slowdown!)
    for (let i = 0; i < state.cones.length; i++) {
      const cn = state.cones[i];
      if (cn.flying) {
        cn.x += cn.vx * dt;
        cn.z += cn.vz * dt;
        cn.y += cn.vy * dt;
        cn.vy -= 20 * dt;
        cn.rot += 10.5 * dt;
        if (cn.y <= 0) {
          cn.y = 0;
          cn.vy = Math.abs(cn.vy) > 2.5 ? -cn.vy * 0.35 : 0;
          cn.vx *= 0.65;
          cn.vz *= 0.65;
        }
        cn.respawn -= dt;
        if (cn.respawn <= 0) {
          cn.flying = false;
          cn.x = cn.homeX; cn.y = 0; cn.z = cn.homeZ;
          cn.vx = 0; cn.vy = 0; cn.vz = 0; cn.rot = 0;
        }
        continue;
      }
      if (Math.hypot(p.x - cn.x, p.z - cn.z) < 2.05 && p.jumpY < 0.8) {
        const dx = cn.x - p.x, dz = cn.z - p.z;
        const dist = Math.hypot(dx, dz) || 1;
        cn.flying = true;
        cn.respawn = 12;
        cn.vx = (dx / dist) * (8 + p.speed * 0.55) + p.vx * 0.35;
        cn.vz = (dz / dist) * (8 + p.speed * 0.55) + p.vz * 0.35;
        cn.vy = 5.5 + Math.random() * 4.5;
        state.missionStats.cr++;
        state.score += 45;
        vibrate(8);
        if (audio) audio.playCrash("light");
      } else {
        for (let c = 0; c < state.police.length; c++) {
          const cop = state.police[c];
          if (cop.wrecked > 0) continue;
          if (Math.hypot(cop.x - cn.x, cop.z - cn.z) < 2.05) {
            const dx = cn.x - cop.x, dz = cn.z - cop.z;
            const dist = Math.hypot(dx, dz) || 1;
            cn.flying = true;
            cn.respawn = 12;
            cn.vx = (dx / dist) * (8 + cop.speed * 0.5) + cop.vx * 0.35;
            cn.vz = (dz / dist) * (8 + cop.speed * 0.5) + cop.vz * 0.35;
            cn.vy = 5.0 + Math.random() * 4.0;
            break;
          }
        }
      }
    }
  }

  function stepPedestrians(dt) {
    if (!state.pedestrians) return;
    const p = state.player;
    const now = performance.now() * 0.001;
    const evalVehicleThreat = (car, isPlayer) => {
      if (!car) return null;
      const spd = Math.hypot(car.vx || 0, car.vz || 0);
      if (spd < 5.0 || (car.jumpY && car.jumpY > 1.2)) return null;
      return { x: car.x, z: car.z, vx: (car.vx || 0) / spd, vz: (car.vz || 0) / spd, spd, isPlayer };
    };
    const threats = [];
    const pt = evalVehicleThreat(p, true);
    if (pt) threats.push(pt);
    for (let c = 0; c < state.police.length; c++) {
      if (state.police[c].wrecked <= 0) {
        const ct = evalVehicleThreat(state.police[c], false);
        if (ct) threats.push(ct);
      }
    }
    for (let c = 0; c < state.civilians.length; c++) {
      const cv = evalVehicleThreat(state.civilians[c], false);
      if (cv && cv.spd > 7.5) threats.push(cv);
    }

    for (let i = 0; i < state.pedestrians.length; i++) {
      const ped = state.pedestrians[i];
      if (ped.scareCool > 0) ped.scareCool -= dt;

      const dx = ped.x - p.x, dz = ped.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 165) {
        ped.x = M.lerp(ped.x, ped.homeX, dt * 0.45);
        ped.z = M.lerp(ped.z, ped.homeZ, dt * 0.45);
        continue;
      }

      // Predictive flee check: detect oncoming vehicles within 19m along their path or 8.5m radial
      let urgentThreat = null;
      let bestScore = 99;
      for (let t = 0; t < threats.length; t++) {
        const th = threats[t];
        const rx = ped.x - th.x, rz = ped.z - th.z;
        const rDist = Math.hypot(rx, rz);
        if (rDist > 21) continue;
        const along = rx * th.vx + rz * th.vz;
        const lat = Math.abs(rx * th.vz - rz * th.vx);
        const isApproaching = along > -1.5 && along < Math.min(20.0, th.spd * 0.85 + 6.0) && lat < 5.6;
        if (rDist < 7.5 || isApproaching) {
          const score = rDist - (isApproaching ? 4.5 : 0);
          if (score < bestScore) {
            bestScore = score;
            urgentThreat = { th, rx, rz, rDist };
          }
        }
      }

      if (urgentThreat) {
        const { th, rx, rz } = urgentThreat;
        // Flee perpendicular to oncoming vehicle's path + slightly away from bumper (onto curb!)
        const crossSign = (rx * th.vz - rz * th.vx) >= 0 ? 1 : -1;
        const latX = th.vz * crossSign, latZ = -th.vx * crossSign;
        const awayLen = Math.hypot(rx, rz) || 1;
        let escX = latX * 0.85 + (rx / awayLen) * 0.45;
        let escZ = latZ * 0.85 + (rz / awayLen) * 0.45;
        const escLen = Math.hypot(escX, escZ) || 1;
        escX /= escLen; escZ /= escLen;
        const runSpd = th.isPlayer ? 8.8 : 7.4;
        ped.dodgeVx = escX * runSpd;
        ped.dodgeVz = escZ * runSpd;
        ped.angle = Math.atan2(ped.dodgeVx, ped.dodgeVz);
        ped.panicTimer = Math.max(ped.panicTimer || 0, 1.35);

        if (dist < 4.9 && p.speed > 12 && ped.scareCool <= 0) {
          ped.scareCool = 5.5;
          state.nearMissCount++;
          state.missionStats.nm++;
          state.nos = Math.min(120, state.nos + 8);
          bumpAdrenaline(L("YAYA KIL PAYI!", "CLOSE CALL!", "KNAPP VORBEI!", "نجاة وشيكة!"), 110);
          if (audio) audio.playUi("combo");
          if (Math.random() < 0.42) setSubtitle(L("Yaya Kıl Payı Kaçtı! ('Aman dikkat abi!')", "Pedestrian Dodged! ('Watch out!')", "Fußgänger ausgewichen! ('Vorsicht!')", "نجا أحد المارة! (انتبه يا أخي!)"), 1.8);
        }
      }

      if (ped.panicTimer > 0) {
        ped.panicTimer -= dt;
        ped.x += ped.dodgeVx * dt;
        ped.z += ped.dodgeVz * dt;
        ped.dodgeVx *= Math.max(0, 1 - dt * 2.2);
        ped.dodgeVz *= Math.max(0, 1 - dt * 2.2);
        ped.walkPhase += dt * 17;
      } else {
        // Steady sidewalk & crosswalk patrol (~28m loop)
        const baseAng = ped.walkAng !== undefined ? ped.walkAng : ped.angle;
        const dHome = Math.hypot(ped.x - ped.homeX, ped.z - ped.homeZ);
        const maxRange = ped.isCrosswalk ? 12 : 28;
        if (dHome > maxRange) {
          const backAng = Math.atan2(ped.homeX - ped.x, ped.homeZ - ped.z);
          ped.angle = backAng;
          ped.walkAng = backAng;
        } else {
          ped.angle = baseAng + Math.sin(now * 0.6 + i) * 0.06;
        }
        ped.x += Math.sin(ped.angle) * ped.speed * dt;
        ped.z += Math.cos(ped.angle) * ped.speed * dt;
        ped.walkPhase += dt * (ped.speed * 4.6);
      }

      // Keep pedestrians out of water and buildings
      if (resolveBuildingCollision(ped, false) || enforceWaterAndBridgeBoundary(ped, false)) {
        ped.angle += Math.PI * 0.75;
        if (ped.walkAng !== undefined) ped.walkAng = ped.angle;
      }
    }
  }

  function stepCivilians(dt, spec, upg) {
    const p = state.player;
    const playerMass = spec.mass * (1 + (upg.bumper || 0) * 0.22);
    const sigNow = performance.now() * 0.001;

    for (let i = 0; i < state.civilians.length; i++) {
      const c = state.civilians[i];
      if (world && world.roads.length > 0) {
        const rd = world.roads[c.roadIdx % world.roads.length];
        const pt = rd.points[c.ptIdx] || rd.points[0];
        const rightX = Math.cos(c.angle), rightZ = -Math.sin(c.angle);
        const laneOff = rd.tramway ? 0 : 2.2;
        const tx = pt[0] + rightX * laneOff;
        const tz = pt[1] + rightZ * laneOff;
        const dPt = Math.hypot(tx - c.x, tz - c.z);

        if (dPt < 4.5) {
          c.ptIdx += c.dir;
          if (c.ptIdx >= rd.points.length || c.ptIdx < 0) {
            // Switch smoothly at intersections to any connected street endpoint (start OR end)
            let switched = false;
            const curEnd = rd.points[c.dir > 0 ? rd.points.length - 1 : 0];
            const candidates = [];
            for (let r = 0; r < world.roads.length; r++) {
              if (r === c.roadIdx) continue;
              const cand = world.roads[r];
              if (!cand.points || cand.points.length < 2) continue;
              if (c.kind === "tram" && !cand.tramway) continue;
              const pFirst = cand.points[0];
              const pLast = cand.points[cand.points.length - 1];
              if (Math.hypot(pFirst[0] - curEnd[0], pFirst[1] - curEnd[1]) < 26) {
                candidates.push({ r, ptIdx: 1, dir: 1 });
              } else if (Math.hypot(pLast[0] - curEnd[0], pLast[1] - curEnd[1]) < 26) {
                candidates.push({ r, ptIdx: cand.points.length - 2, dir: -1 });
              }
            }
            if (candidates.length > 0) {
              const pick = candidates[(i + Math.floor(sigNow)) % candidates.length];
              c.roadIdx = pick.r;
              c.ptIdx = pick.ptIdx;
              c.dir = pick.dir;
              switched = true;
            }
            if (!switched) {
              c.dir *= -1;
              c.ptIdx = M.clamp(c.ptIdx + c.dir * 2, 0, rd.points.length - 1);
            }
          }
        } else {
          const desiredAng = Math.atan2(tx - c.x, tz - c.z);
          const diff = M.angleDiff(c.angle, desiredAng);
          c.angle += M.clamp(diff * 3.0, -2.5, 2.5) * dt;
        }
      }

      // Smart Traffic AI: obey red traffic lights & yield for vehicles/player ahead!
      const fwdX = Math.sin(c.angle), fwdZ = Math.cos(c.angle);
      let desiredSpd = c.baseSpeed || 11;
      let shouldBrake = false;

      if (c.kind !== "tram" && world && world.trafficLights) {
        const nearLights = (world.spatial && world.spatial.trafficLights)
          ? world.spatial.trafficLights.queryRadius(c.x, c.z, 18.0, _tlQuery)
          : world.trafficLights;
        for (let t = 0; t < nearLights.length; t++) {
          const tl = nearLights[t];
          if (tl.broken) continue;
          const dxTl = tl.x - c.x, dzTl = tl.z - c.z;
          const alongTl = dxTl * fwdX + dzTl * fwdZ;
          const latTl = Math.abs(dxTl * Math.cos(c.angle) - dzTl * Math.sin(c.angle));
          if (alongTl > 2.5 && alongTl < 15.0 && latTl < 9.5) {
            const sigCycle = Math.floor(sigNow * 0.35 + (tl.phaseOffset || 0)) % 3;
            if (sigCycle === 0) {
              desiredSpd = 0;
              shouldBrake = true;
              break;
            }
          }
        }
      }

      // Yield / brake for cars ahead in same lane
      const dPlayerFwd = (p.x - c.x) * fwdX + (p.z - c.z) * fwdZ;
      const dPlayerLat = Math.abs((p.x - c.x) * Math.cos(c.angle) - (p.z - c.z) * Math.sin(c.angle));
      if (dPlayerFwd > 2.0 && dPlayerFwd < 14.0 && dPlayerLat < 3.0) {
        desiredSpd = Math.min(desiredSpd, Math.max(0, p.speed * 0.65));
        shouldBrake = true;
      }
      for (let j = 0; j < state.civilians.length; j++) {
        if (i === j) continue;
        const other = state.civilians[j];
        const dxO = other.x - c.x, dzO = other.z - c.z;
        const alongO = dxO * fwdX + dzO * fwdZ;
        if (alongO > 1.8 && alongO < 12.5) {
          const latO = Math.abs(dxO * Math.cos(c.angle) - dzO * Math.sin(c.angle));
          if (latO < 2.6) {
            desiredSpd = Math.min(desiredSpd, Math.max(0, other.speed * 0.85));
            if (alongO < 8.5) shouldBrake = true;
          }
        }
      }

      if (c.angVel) {
        c.angle += c.angVel * dt;
        c.angVel = M.lerp(c.angVel, 0, Math.min(1, dt * 4.5));
      }
      c.roll = M.lerp(c.roll || 0, M.clamp(-(c.angVel || 0) * 0.042, -0.075, 0.075), Math.min(1, dt * 7));
      c.pitch = M.lerp(c.pitch || 0, (shouldBrake ? 0.045 : 0) + (c.bridgePitch || 0), Math.min(1, dt * 8));
      c.braking = shouldBrake || c.speed < 1.5;
      c.speed = M.lerp(c.speed, desiredSpd, dt * (shouldBrake ? 4.2 : 1.7));
      c.vx = M.lerp(c.vx || 0, Math.sin(c.angle) * c.speed, Math.min(1, dt * 4.4));
      c.vz = M.lerp(c.vz || 0, Math.cos(c.angle) * c.speed, Math.min(1, dt * 4.4));
      c.x += c.vx * dt;
      c.z += c.vz * dt;
      c.wheelSpin = (c.wheelSpin || 0) + c.speed * dt * 1.3;

      if (resolveBuildingCollision(c, false) || enforceWaterAndBridgeBoundary(c, false)) {
        c.angle += Math.PI * 0.5;
      }

      // Civilian-Civilian rigid collision (never overlap!)
      for (let j = i + 1; j < state.civilians.length; j++) {
        const other = state.civilians[j];
        const col = resolveCarPair(c, other, c.mass || 1.0, other.mass || 1.0, c.kind === "tram" || other.kind === "tram" ? 4.0 : 2.85);
        if (col.impact > 0) {
          c.speed = Math.hypot(c.vx, c.vz);
          other.speed = Math.hypot(other.vx, other.vz);
        }
      }

      if (c.yieldTimer > 0) {
        c.yieldTimer = Math.max(0, c.yieldTimer - dt);
        const yRightX = Math.cos(c.angle), yRightZ = -Math.sin(c.angle);
        const yLat = (c.yieldDir || 1) * 4.4 * dt;
        c.x += yRightX * yLat;
        c.z += yRightZ * yLat;
        c.angVel = M.lerp(c.angVel || 0, (c.yieldDir || 1) * 0.24, Math.min(1, dt * 5));
      }

      if (c.hazardTimer > 0) c.hazardTimer = Math.max(0, c.hazardTimer - dt);
      // Player-Civilian rigid collision + Kıl Payı / Makas Zinciri (Near Miss Chain)
      const sepMin = c.kind === "tram" ? 3.8 : 2.85;
      const col = resolveCarPair(p, c, playerMass, c.mass || 1.0, sepMin);
      if (col.impact > 0) {
        c.speed = Math.hypot(c.vx, c.vz);
        if (col.impact > 1.8) c.hazardTimer = 3.5;
        if (col.impact > 3.5) {
          state.makasChain = 0;
          state.makasTimer = 0;
          triggerPlayerCollisionResponse(col.hitX, col.hitZ, col.impact, col.tangent);
        } else if (col.tangent > 4.5 && audio && audio.playScrape) {
          audio.playScrape(col.tangent, computeSpatialPan(col.hitX, col.hitZ, 1.4));
        }
      } else {
        const d = Math.hypot(c.x - p.x, c.z - p.z);
        if (d < 5.8 && p.speed > 17 && !c.nearCool) {
          c.nearCool = 3.0;
          state.nearMissCount++;
          state.missionStats.nm++;
          state.makasChain = Math.min(8, (state.makasChain || 0) + 1);
          state.makasTimer = 4.2;
          const chainBonus = state.makasChain > 1 ? state.makasChain * 150 : 150;
          const totalPass = chainBonus * Math.max(1, state.driftMultiplier);
          state.nos = Math.min(120, state.nos + (state.makasChain >= 2 ? 15 : 12));
          bumpAdrenaline(L("KIL PAYI!", "NEAR MISS!", "HAARSCHARF!", "تجاوز خطير!"), totalPass);
          if (audio) {
            audio.playUi("combo");
            if (audio.playNearMissWhoosh) {
              audio.playNearMissWhoosh(computeSpatialPan(c.x, c.z, 2.2), p.speedKmh);
            }
          }
          if (state.makasChain >= 2) {
            addPopup(`${L("MAKAS", "WEAVE", "SLALOM", "مراوغة")} x${state.makasChain}! +${totalPass}`, "#FFEA00");
            setSubtitle(L(`Kusursuz Makas Zinciri x${state.makasChain}! +${totalPass} & NOS!`, `Clean Traffic Weave x${state.makasChain}! +${totalPass} & NOS!`, `Slalom-Kombo x${state.makasChain}! +${totalPass} & NOS!`, `سلسلة تجاوز x${state.makasChain}! +${totalPass}!`), 1.9);
          } else {
            addPopup(L("KIL PAYI! +150", "NEAR MISS! +150", "HAARSCHARF! +150", "تجاوز خطير! +150"), "#00E5FF");
            setSubtitle(L("Kıl Payı! +150 ('Yavaş be abi!')", "Near Miss! +150 ('Whoa, slow down!')", "Haarscharf! +150 ('Langsamer, Chef!')", "تجاوز خطير! +150 (هدئ السرعة!)"), 1.8);
          }
        }
      }
      if (c.nearCool > 0) c.nearCool -= dt;
    }

    // Curbside Parked Cars solid physics (damp back to rest after bump!)
    if (state.parkedCars) {
      for (let i = 0; i < state.parkedCars.length; i++) {
        const pc = state.parkedCars[i];
        if (Math.abs(pc.vx) > 0.02 || Math.abs(pc.vz) > 0.02) {
          pc.x += pc.vx * dt;
          pc.z += pc.vz * dt;
          pc.vx *= Math.max(0, 1 - dt * 5.2);
          pc.vz *= Math.max(0, 1 - dt * 5.2);
          pc.angle += (pc.angVel || 0) * dt;
          pc.angVel = M.lerp(pc.angVel || 0, 0, Math.min(1, dt * 6));
          resolveBuildingCollision(pc, false);
        }
        if (Math.abs(pc.x - p.x) < 6 && Math.abs(pc.z - p.z) < 6) {
          const pCol = resolveCarPair(p, pc, playerMass, pc.mass || 1.35, 2.85);
          if (pCol.impact > 3.5) {
            triggerPlayerCollisionResponse(pCol.hitX, pCol.hitZ, pCol.impact, pCol.tangent);
          }
        }
      }
    }
  }

  function snapRoadblockAhead(minDist = 66, maxDist = 115) {
    if (!world || !world.roads || world.roads.length === 0) return null;
    const p = state.player;
    const fwdX = Math.sin(p.angle), fwdZ = Math.cos(p.angle);
    let best = null;
    let bestScore = Infinity;

    for (let r = 0; r < world.roads.length; r++) {
      const rd = world.roads[r];
      if (rd.bridge || !rd.points || rd.points.length < 2) continue;
      for (let i = 0; i < rd.points.length - 1; i++) {
        const a = rd.points[i], b = rd.points[i + 1];
        const segX = b[0] - a[0], segZ = b[1] - a[1];
        const segLen = Math.hypot(segX, segZ);
        if (segLen < 28) continue;
        const ux = segX / segLen, uz = segZ / segLen;
        // Project player + 84m lookahead onto this segment
        const targetX = p.x + fwdX * 84;
        const targetZ = p.z + fwdZ * 84;
        const tRaw = ((targetX - a[0]) * ux + (targetZ - a[1]) * uz) / segLen;
        const tClamp = M.clamp(tRaw, 0.24, 0.76);
        const cx = a[0] + segX * tClamp;
        const cz = a[1] + segZ * tClamp;

        const dx = cx - p.x, dz = cz - p.z;
        const dist = Math.hypot(dx, dz);
        if (dist < minDist || dist > maxDist) continue;
        const dirDot = (dx * fwdX + dz * fwdZ) / dist;
        if (dirDot < 0.58) continue;
        if (isPointInWater(cx, cz, 5.0) || nearRoundaboutOrSpawn(cx, cz, 24)) continue;

        let segAng = Math.atan2(segX, segZ);
        if (Math.sin(segAng) * fwdX + Math.cos(segAng) * fwdZ < 0) {
          segAng += Math.PI;
        }
        const latErr = Math.abs((cx - targetX) * (-fwdZ) + (cz - targetZ) * fwdX);
        const score = latErr * 1.4 + Math.abs(dist - 84) * 0.45;
        if (score < bestScore) {
          bestScore = score;
          best = { x: cx, z: cz, angle: segAng, width: rd.width || 13, roadName: rd.name || "" };
        }
      }
    }
    return best;
  }

  function findAmbushSpot(p) {
    if (!world || !world.roadGraph || !world.roadGraph.nodes || world.roadGraph.nodes.length === 0) {
      return snapRoadblockAhead(55, 112);
    }
    const nodes = world.roadGraph.nodes;
    const speedMag = Math.hypot(p.vx || 0, p.vz || 0);
    const fwdX = speedMag > 2.5 ? p.vx / speedMag : Math.sin(p.angle);
    const fwdZ = speedMag > 2.5 ? p.vz / speedMag : Math.cos(p.angle);
    const lookDist = M.clamp(58 + p.speed * 1.45, 58, 118);
    const predX = p.x + fwdX * lookDist;
    const predZ = p.z + fwdZ * lookDist;

    let bestNode = null;
    let bestScore = Infinity;
    for (let i = 0; i < nodes.length; i++) {
      const nd = nodes[i];
      if (nd.isBridge) continue;
      const dx = nd.x - p.x, dz = nd.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 44 || dist > 142) continue;
      const dot = (dx * fwdX + dz * fwdZ) / dist;
      if (dot < 0.42) continue;
      if (isPointInWater(nd.x, nd.z, 4.0) || nearRoundaboutOrSpawn(nd.x, nd.z, 18)) continue;
      const deg = nd.edges ? nd.edges.length : 1;
      const juncBonus = deg >= 3 ? -22 : (deg >= 2 ? -6 : 12);
      const predErr = Math.hypot(nd.x - predX, nd.z - predZ);
      const score = predErr + (1 - dot) * 34 + juncBonus;
      if (score < bestScore) {
        bestScore = score;
        bestNode = nd;
      }
    }
    if (!bestNode) return snapRoadblockAhead(55, 112);
    const exitAng = Math.atan2(fwdX, fwdZ);
    return {
      x: bestNode.x,
      z: bestNode.z,
      angle: exitAng,
      width: bestNode.width || 14,
      isIntersection: (bestNode.edges && bestNode.edges.length >= 3),
      roadName: state.currentStreet || ""
    };
  }

  function updatePursuitIntel(dt, p, nearestDist) {
    const intel = state.pursuitIntel || (state.pursuitIntel = {
      style: "balanced", tactic: "patrol", driftEma: 0, speedEma: 0, evadeEma: 0, aggressionEma: 0,
      lastReportedStyle: "balanced", lastStyleCalloutAt: -30, lastTacticCalloutAt: -30, ambushSpot: null, ambushRefreshAt: -10
    });
    const fwdX = Math.sin(p.angle), fwdZ = Math.cos(p.angle);
    const rightX = Math.cos(p.angle), rightZ = -Math.sin(p.angle);
    const vFwd = (p.vx || 0) * fwdX + (p.vz || 0) * fwdZ;
    const vLat = (p.vx || 0) * rightX + (p.vz || 0) * rightZ;
    const slipRatio = M.clamp(Math.abs(vLat) / 10.5, 0, 1);

    const driftSample = (slipRatio > 0.22 && p.speed > 7.0) ? Math.min(1.4, slipRatio * 1.35) : 0;
    const speedSample = (p.speedKmh >= 92 || state.nosActive) ? (state.nosActive ? 1.35 : 1.0) : 0;
    const evadeSample = ((p.braking && p.speed > 9 && Math.abs(p.angVel || 0) > 1.35) || vFwd < -2.0 || Math.abs(p.angVel || 0) > 1.75) ? 1.25 : 0;
    const aggroSample = ((state.copsWrecked || 0) > 0 && nearestDist < 32) ? 0.35 : 0;

    const rate = Math.min(1, dt * 0.38);
    intel.driftEma = M.lerp(intel.driftEma || 0, driftSample, rate);
    intel.speedEma = M.lerp(intel.speedEma || 0, speedSample, rate);
    intel.evadeEma = M.lerp(intel.evadeEma || 0, evadeSample, rate);
    intel.aggressionEma = Math.max(0, M.lerp(intel.aggressionEma || 0, aggroSample, dt * 0.16));

    const prevStyle = intel.style;
    let nextStyle = "balanced";
    let topVal = 0.24;
    if (intel.driftEma > topVal) { topVal = intel.driftEma; nextStyle = "drifter"; }
    if (intel.speedEma > topVal) { topVal = intel.speedEma; nextStyle = "speedster"; }
    if (intel.evadeEma > topVal) { topVal = intel.evadeEma; nextStyle = "evader"; }
    if (intel.aggressionEma > topVal) { nextStyle = "brawler"; }
    intel.style = nextStyle;

    if (!intel.ambushSpot || state.elapsed >= (intel.ambushRefreshAt || 0) || Math.hypot(intel.ambushSpot.x - p.x, intel.ambushSpot.z - p.z) > 155) {
      intel.ambushSpot = findAmbushSpot(p);
      intel.ambushRefreshAt = state.elapsed + (nextStyle === "speedster" ? 2.2 : 3.0);
    }

    if (nextStyle !== "balanced" && nextStyle !== intel.lastReportedStyle && state.elapsed > 7.5 && (state.elapsed - (intel.lastStyleCalloutAt || -30)) > 18.0) {
      intel.lastReportedStyle = nextStyle;
      intel.lastStyleCalloutAt = state.elapsed;
      const st = state.currentStreet || "Atatürk Bulvarı";
      const styleMsgs = {
        drifter: L(
          `Analiz: Şüpheli ${st} virajlarında sürekli yanlıyor! Viraj çıkışlarına pusu kurun!`,
          `Intel: Suspect keeps drifting corners on ${st}! Stage corner-exit ambushes!`,
          `Analyse: Verdächtiger driftet ständig in ${st}-Kurven! Hinterhalt am Ausgang legen!`,
          `تحليل: المشتبه به يعتمد الانجراف في ${st}! انصبوا كميناً عند المخارج!`
        ),
        speedster: L(
          `Analiz: Yüksek sürat hedefi! İleri kavşaklara çivili pusu ve kesme ekibi gönderin!`,
          `Intel: High-speed runner! Deploy forward spike ambush at the next junction!`,
          `Analyse: Hochgeschwindigkeits-Flucht! Voraus-Nagelband und Hinterhalt setzen!`,
          `تحليل: سرعة فائقة! انشروا كميناً أمامياً عند التقاطع القادم!`
        ),
        evader: L(
          `Analiz: Şüpheli ani dönüş ve geri kaçış yapıyor! Arka ve yan çemberi sıkılaştırın!`,
          `Intel: Suspect uses sudden J-turns and reversals! Tighten rear & flank box!`,
          `Analyse: Verdächtiger nutzt abrupte Wendemanöver! Heck und Flanken abriegeln!`,
          `تحليل: المشتبه به يناور بالالتفاف المفاجئ! أحكموا الطوق الخلفي والجانبي!`
        ),
        brawler: L(
          `Analiz: Agresif sürücü barikatları yarıyor! Yanlardan kıstırıp çembere alın!`,
          `Intel: Aggressive rammer! Keep wide flanking pincers and box them in!`,
          `Analyse: Aggressiver Rammer! Flanken-Zange halten und einkesseln!`,
          `تحليل: سائق عدواني يصدم الدوريات! طوّقوه من الأجناب وأغلقوا الدائرة!`
        )
      };
      if (styleMsgs[nextStyle]) {
        fireMegaphone(styleMsgs[nextStyle], 10.0, "dispatch");
      }
    }
    if (prevStyle !== nextStyle && audio && audio.playRadioSquawk && state.elapsed > 5.0) {
      audio.playRadioSquawk();
    }
    return intel;
  }

  function deployPoliceObstacle(kind) {
    if (!state.roadblocks) state.roadblocks = [];
    const style = (state.pursuitIntel && state.pursuitIntel.style) || "balanced";
    const minD = style === "speedster" ? 82 : 62;
    const maxD = style === "speedster" ? 128 : 114;
    const spot = snapRoadblockAhead(minD, maxD);
    if (!spot) return false;
    for (let i = 0; i < state.roadblocks.length; i++) {
      if (Math.hypot(state.roadblocks[i].x - spot.x, state.roadblocks[i].z - spot.z) < 56) {
        return false;
      }
    }

    const halfW = Math.min(8.6, Math.max(4.6, spot.width * 0.38));
    const rx = Math.cos(spot.angle), rz = -Math.sin(spot.angle);
    const fx = Math.sin(spot.angle), fz = Math.cos(spot.angle);
    const sideChoice = Math.random() < 0.5 ? 1 : -1;
    const gapOff = kind === "cones"
      ? sideChoice * (halfW * 0.58)
      : (style === "drifter" ? sideChoice * (halfW * 0.54) : (Math.random() < 0.34 ? 0 : sideChoice * (halfW * 0.62)));

    let cruiserOffs = [];
    let boards = [];
    const cones = [];
    let spikeOff = 0;
    let spikeWidth = 0;

    if (kind === "cones") {
      // Level 2: 1 traffic unit + slanted funnel of 6 orange-white cones blocking opposite lane
      const sideSgn = Math.sign(gapOff || 1);
      cruiserOffs = [-sideSgn * (halfW * 0.68)];
      const startLat = -sideSgn * (halfW * 0.85);
      const endLat = gapOff - sideSgn * 1.85;
      for (let c = 0; c < 6; c++) {
        const frac = c / 5;
        const cLat = M.lerp(startLat, endLat, frac);
        const cFwd = -6.0 + c * 1.8;
        cones.push({
          x: spot.x + rx * cLat + fx * cFwd,
          z: spot.z + rz * cLat + fz * cFwd,
          y: 0, vx: 0, vy: 0, vz: 0, rot: 0, flying: false
        });
      }
    } else {
      // Level 3 ("barricade") or Level 4-5 ("spikes_barricade")
      cruiserOffs = gapOff > 0
        ? [-halfW * 0.72, -halfW * 0.12]
        : (gapOff < 0 ? [halfW * 0.12, halfW * 0.72] : [-halfW * 0.72, halfW * 0.72]);

      if (gapOff === 0) {
        boards.push({ off: -halfW * 0.36, fwd: -1.4, w: 2.8, broken: false });
        boards.push({ off: halfW * 0.36, fwd: -1.4, w: 2.8, broken: false });
      } else {
        const blockedCenter = (cruiserOffs[0] + cruiserOffs[1]) * 0.5;
        boards.push({ off: blockedCenter, fwd: -1.4, w: 3.6, broken: false });
      }

      if (kind === "spikes_barricade") {
        // Place gleaming spike strip across main lane approach (with tight curb bypass around edge or gap)
        spikeOff = gapOff === 0 ? 0 : gapOff * 0.75;
        spikeWidth = Math.min(5.6, Math.max(4.4, spot.width * 0.34));
        // Funnel cones guiding eyes & headlights toward the checkpoint
        [-1, 1].forEach(s => {
          for (let k = 0; k < 3; k++) {
            const cLat = spikeOff + s * (spikeWidth * 0.52 + 0.35);
            const cFwd = -6.5 + k * 3.0;
            cones.push({
              x: spot.x + rx * cLat + fx * cFwd,
              z: spot.z + rz * cLat + fz * cFwd,
              y: 0, vx: 0, vy: 0, vz: 0, rot: 0, flying: false
            });
          }
        });
      } else {
        // Barricade tactical gap cones
        [-1.85, 1.85].forEach(dLat => {
          for (let k = 0; k < 2; k++) {
            const cLat = gapOff + dLat;
            const cFwd = -3.2 + k * 3.2;
            cones.push({
              x: spot.x + rx * cLat + fx * cFwd,
              z: spot.z + rz * cLat + fz * cFwd,
              y: 0, vx: 0, vy: 0, vz: 0, rot: 0, flying: false
            });
          }
        });
      }
    }

    state.roadblocks.push({
      x: spot.x,
      z: spot.z,
      angle: spot.angle,
      roadWidth: spot.width,
      kind,
      cruiserOffs,
      boards,
      cones,
      gapOff,
      hasSpikes: kind === "spikes_barricade",
      spikeOff,
      spikeWidth,
      spikeTriggered: false,
      active: true,
      cleared: false
    });
    return true;
  }

  function stepPolice(dt, spec, upg) {
    if (state.gameMode === "freeroam" || state.gameMode === "drift") {
      state.pinDown = 0;
      state.roadblocks = [];
      return { nearestCopDist: 999, copPan: 0 };
    }

    const p = state.player;
    let nearestDist = 999;
    let nearestPan = 0;
    let pinThreatCount = 0;

    if (state.trafficStopCooldown > 0) state.trafficStopCooldown = Math.max(0, state.trafficStopCooldown - dt);
    if (state.roadblockDeployCool > 0) state.roadblockDeployCool = Math.max(0, state.roadblockDeployCool - dt);

    const playerMass = spec.mass * (1 + (upg.bumper || 0) * 0.25);

    // Balanced police count: starts fair (1 unit on traffic patrol) and escalates up to 4 units
    const targetCops = state.wantedLevel <= 1 ? 1 : Math.min(4, 1 + Math.floor(state.wantedLevel * 0.72));
    if (state.police.length < targetCops) {
      spawnPolice(Math.min(3, Math.ceil(state.wantedLevel / 2)), 44);
    }

    for (let i = 0; i < state.police.length; i++) {
      const cop = state.police[i];
      if (cop.hesitateTimer > 0) cop.hesitateTimer -= dt;
      if (cop.wrecked > 0) {
        cop.wrecked -= dt;
        cop.vx = (cop.vx || 0) * Math.max(0, 1 - dt * 3.5);
        cop.vz = (cop.vz || 0) * Math.max(0, 1 - dt * 3.5);
        cop.x += cop.vx * dt;
        cop.z += cop.vz * dt;
        cop.roll = M.lerp(cop.roll || 0, cop.wreckTilt || 0.22, Math.min(1, dt * 6));
        if (Math.random() < 0.25) {
          engine.addParticle(cop.x, (cop.groundY || 0) + 0.7, cop.z, (Math.random() - 0.5) * 1.4, 1.6 + Math.random() * 1.2, (Math.random() - 0.5) * 1.4, 0.55, [0.22, 0.24, 0.28], 0.55);
        }
        if (cop.wrecked <= 0) {
          const ang = p.angle + (Math.random() - 0.5) * 1.4;
          cop.x = p.x - Math.sin(ang) * 48;
          cop.z = p.z - Math.cos(ang) * 48;
          cop.angle = p.angle;
          cop.angVel = 0;
          cop.speed = Math.max(15, p.speed * 0.85);
          cop.roll = 0;
          cop.wreckTilt = 0;
          cop.damage = 0;
          cop.hesitateTimer = 1.0;
        }
        continue;
      }

      if (cop.spinOut > 0) {
        cop.spinOut -= dt;
        cop.angle += dt * 6;
        cop.x += cop.vx * dt;
        cop.z += cop.vz * dt;
        cop.vx *= 0.94; cop.vz *= 0.94;
        resolveBuildingCollision(cop, false);
        enforceWaterAndBridgeBoundary(cop, false);
        continue;
      }

      const dx = p.x - cop.x, dz = p.z - cop.z;
      const dist = Math.hypot(dx, dz);
      if (dist < nearestDist) {
        nearestDist = dist;
        const relAng = Math.atan2(dx, dz) - p.angle;
        nearestPan = Math.sin(relAng);
      }
    }

    const intel = updatePursuitIntel(dt, p, nearestDist);
    const activeCops = state.police.filter(c => (c.wrecked || 0) <= 0 && (c.spinOut || 0) <= 0).length;
    const pFwdX = Math.sin(p.angle), pFwdZ = Math.cos(p.angle);
    const pRightX = Math.cos(p.angle), pRightZ = -Math.sin(p.angle);
    const pLatSlip = Math.abs((p.vx || 0) * pRightX + (p.vz || 0) * pRightZ);
    const isTightDrift = pLatSlip > 4.2 && p.speed > 7.5;
    const encircleActive = state.wantedLevel >= 2 && activeCops >= 2 && (p.speedKmh < 58 || isTightDrift || (state.wantedLevel >= 3 && nearestDist < 34));
    const ambushReady = state.wantedLevel >= 2 && activeCops >= 2 && !!intel.ambushSpot;
    intel.tactic = encircleActive ? "encircle" : (ambushReady ? "ambush" : (state.wantedLevel >= 2 ? "pincer" : "patrol"));

    if (encircleActive && state.elapsed > 7.5 && (state.elapsed - (intel.lastTacticCalloutAt || -30)) > 19.0) {
      intel.lastTacticCalloutAt = state.elapsed;
      fireMegaphone(
        L(
          `Tüm birimler çemberi daraltın! ${state.currentStreet} üzerinde hedefi dört koldan sarıyoruz!`,
          `All units tighten the ring! Boxing target in from all sides on ${state.currentStreet}!`,
          `Alle Einheiten Einkreisung verengen! Ziel auf ${state.currentStreet} umstellen!`,
          `جميع الوحدات ضيّقوا الطوق! نحاصر الهدف من كل الجهات في ${state.currentStreet}!`
        ),
        10.0,
        "dispatch"
      );
    } else if (ambushReady && state.elapsed > 8.5 && (state.elapsed - (intel.lastTacticCalloutAt || -30)) > 22.0) {
      intel.lastTacticCalloutAt = state.elapsed;
      fireMegaphone(
        L(
          `Pusu ekibi kavşak çıkışında hazır! Şüpheli ${state.currentStreet} tuzağına yöneliyor!`,
          `Ambush unit staged at junction exit! Suspect heading into trap on ${state.currentStreet}!`,
          `Hinterhalt-Team an Kreuzung bereit! Ziel steuert in Falle auf ${state.currentStreet}!`,
          `وحدة الكمين جاهزة عند مخرج التقاطع في ${state.currentStreet}!`
        ),
        10.0,
        "dispatch"
      );
    }

    for (let i = 0; i < state.police.length; i++) {
      const cop = state.police[i];
      if ((cop.wrecked || 0) > 0 || (cop.spinOut || 0) > 0) continue;

      const dx = p.x - cop.x, dz = p.z - cop.z;
      const dist = Math.hypot(dx, dz);

      // Fair rubber-banding: only reposition extremely distant units when not actively losing line of sight
      if (dist > 110 && state.escapeProgress < 0.45 && state.wantedLevel >= 3) {
        const rearAng = p.angle + (Math.random() - 0.5) * 1.2;
        cop.x = p.x - Math.sin(rearAng) * 52;
        cop.z = p.z - Math.cos(rearAng) * 52;
        cop.angle = p.angle;
        cop.angVel = 0;
        cop.speed = Math.max(18, p.speed * 0.95);
      }

      const velDirX = p.speed > 2 ? p.vx / p.speed : pFwdX;
      const velDirZ = p.speed > 2 ? p.vz / p.speed : pFwdZ;
      const velRightX = velDirZ, velRightZ = -velDirX;

      if (cop.wallBlockedTimer > 0) cop.wallBlockedTimer -= dt;
      if (cop.pathTimer > 0) cop.pathTimer -= dt;

      const relX = cop.x - p.x, relZ = cop.z - p.z;
      const along = relX * velDirX + relZ * velDirZ;
      const role = i % 4;
      const isTrafficPatrol = state.wantedLevel <= 1;
      const closeBox = !isTrafficPatrol && (encircleActive || state.wantedLevel >= 4 || p.speedKmh < 32);

      // Check if Bosphorus/water zone separates cop and player so AI uses RoadGraph bridge route
      let separatedByWater = false;
      if (world && world.waterZones && world.waterZones.length > 0) {
        for (let w = 0; w < world.waterZones.length; w++) {
          const wz = world.waterZones[w];
          const wMidX = (wz.minX + wz.maxX) * 0.5;
          if ((cop.x < wMidX && p.x > wMidX) || (cop.x > wMidX && p.x < wMidX)) {
            const copOnBridge = (cop.groundY || 0) > 0.6;
            const pOnBridge = (p.groundY || 0) > 0.6;
            if (!copOnBridge || !pOnBridge || Math.abs(cop.z - p.z) > 36) {
              separatedByWater = true;
            }
            break;
          }
        }
      }

      let tx = p.x, tz = p.z;
      const copTopCap = isTrafficPatrol ? 25.0 : (28.5 + cop.policeLevel * 1.9 + state.wantedLevel * 0.95);
      let targetSpeed = Math.min(copTopCap, Math.max(17 + cop.policeLevel * 1.6, p.speed + (isTrafficPatrol ? 0.6 : 1.5)));

      // Predicted short-term intercept point (adapts to drifts & high-speed trajectory)
      const leadSec = M.clamp(dist / 36, 0.25, 1.35);
      const predPx = p.x + (p.vx || 0) * leadSec * 0.72;
      const predPz = p.z + (p.vz || 0) * leadSec * 0.72;

      const isAmbushUnit = ambushReady && !encircleActive && role === 0 && !separatedByWater;
      const useNavPath = !!(world && world.roadGraph && ((dist > 30 && !isAmbushUnit) || separatedByWater || (cop.wallBlockedTimer || 0) > 0));
      if (useNavPath) {
        cop.tactic = separatedByWater ? "reroute" : "pursue";
        if ((cop.pathTimer || 0) <= 0) {
          const navGoalX = isAmbushUnit && intel.ambushSpot ? intel.ambushSpot.x : p.x;
          const navGoalZ = isAmbushUnit && intel.ambushSpot ? intel.ambushSpot.z : p.z;
          cop.path = world.roadGraph.findPath(cop.x, cop.z, navGoalX, navGoalZ, { maxExpanded: 260 });
          cop.pathTimer = 0.58 + (i % 4) * 0.14;
        }
        if (cop.path && cop.path.length > 0) {
          const lookDist = Math.min(24.0, Math.max(13.0, cop.speed * 0.85));
          const wp = world.roadGraph.steerLookahead(cop.path, cop.x, cop.z, lookDist);
          if (wp) {
            tx = wp.x;
            tz = wp.z;
            targetSpeed = Math.min(copTopCap + 2.5, Math.max(20, p.speed + 2.8));
          }
        }
      } else if (isTrafficPatrol) {
        cop.tactic = "patrol";
        // Escort cleanly behind/beside suspect with safe traffic stop gap (never PIT-ram at Level 1!)
        const stopWaitGap = state.trafficStopCooldown > 0 ? 28.0 : (p.speedKmh < 12 ? 7.6 : 11.5);
        tx = p.x - velDirX * stopWaitGap + velRightX * (i === 0 ? 2.0 : -2.6);
        tz = p.z - velDirZ * stopWaitGap + velRightZ * (i === 0 ? 2.0 : -2.6);
        const dSlot = Math.hypot(tx - cop.x, tz - cop.z);
        targetSpeed = dSlot < 4.5 ? Math.max(0, p.speed * 0.82) : Math.min(copTopCap, Math.max(10, p.speed + Math.min(4.0, dSlot * 0.30)));
      } else if (isAmbushUnit && intel.ambushSpot) {
        // Predictive Road/Intersection Ambush ("Pusu"): race ahead to ambushSpot, wait obliquely, then spring to cut escape!
        cop.tactic = "ambush";
        const amb = intel.ambushSpot;
        const flankOff = (cop.flankSide || 1) * (intel.style === "drifter" ? 5.2 : 3.2);
        const stageX = amb.x + velRightX * flankOff;
        const stageZ = amb.z + velRightZ * flankOff;
        const dStage = Math.hypot(stageX - cop.x, stageZ - cop.z);
        const pToAmb = Math.hypot(amb.x - p.x, amb.z - p.z);
        if (pToAmb < 25.0) {
          // Spring the ambush across predicted path!
          tx = predPx + velDirX * 4.5;
          tz = predPz + velDirZ * 4.5;
          targetSpeed = Math.min(copTopCap + 3.5, Math.max(20, p.speed + 4.5));
        } else if (dStage > 12.0) {
          tx = stageX;
          tz = stageZ;
          targetSpeed = Math.min(copTopCap + 4.0, Math.max(24, p.speed + 6.5));
        } else {
          // Hold ambush angle at junction exit waiting for player
          tx = p.x + velDirX * 6.0;
          tz = p.z + velDirZ * 6.0;
          targetSpeed = 3.2;
        }
      } else if (encircleActive) {
        // Dynamic 360-degree Encirclement ("Çember içine alma") shrinking ring around predicted car trajectory
        cop.tactic = "encircle";
        const ringContract = M.lerp(4.4, 9.6, M.clamp(p.speedKmh / 62, 0, 1));
        const evaderRear = intel.style === "evader" ? 3.8 : 4.8;
        const brawlerStand = intel.style === "brawler" ? 5.0 : 3.8;
        if (role === 0) {
          // Lead Blocker ahead of nose
          tx = predPx + velDirX * Math.max(4.6, ringContract * 0.92);
          tz = predPz + velDirZ * Math.max(4.6, ringContract * 0.92);
          const dSlot = Math.hypot(tx - cop.x, tz - cop.z);
          targetSpeed = dSlot < 4.8 ? Math.max(2.0, p.speed * 0.72) : Math.min(copTopCap + 2.5, Math.max(16, p.speed + 4.0));
        } else if (role === 1) {
          // Rear Pinner preventing reverse/J-turn
          tx = p.x - velDirX * Math.min(ringContract, evaderRear + 1.4);
          tz = p.z - velDirZ * Math.min(ringContract, evaderRear + 1.4);
          const dSlot = Math.hypot(tx - cop.x, tz - cop.z);
          targetSpeed = dSlot < 4.5 ? Math.max(1.5, p.speed * 0.92) : Math.min(copTopCap, Math.max(16, p.speed + Math.min(4.5, dSlot * 0.35)));
        } else {
          // Left & Right Flank Pincers squeezing doors shut
          const sideSign = role === 2 ? -1 : 1;
          const latGap = Math.max(3.3, Math.min(brawlerStand, ringContract * 0.56));
          tx = predPx + velDirX * 1.2 + velRightX * sideSign * latGap;
          tz = predPz + velDirZ * 1.2 + velRightZ * sideSign * latGap;
          const dSlot = Math.hypot(tx - cop.x, tz - cop.z);
          targetSpeed = dSlot < 4.5 ? Math.max(2.5, p.speed * 0.94) : Math.min(copTopCap, Math.max(18, p.speed + Math.min(5.0, dSlot * 0.40)));
        }
      } else if (role === 0) {
        cop.tactic = "pincer";
        if (along < 4.5) {
          const overtakeSide = (relX * velRightX + relZ * velRightZ) >= 0 ? 1 : -1;
          tx = predPx + velDirX * (15.0 + p.speed * 0.25) + velRightX * overtakeSide * 8.0;
          tz = predPz + velDirZ * (15.0 + p.speed * 0.25) + velRightZ * overtakeSide * 8.0;
          targetSpeed = Math.min(copTopCap + 3, Math.max(24, p.speed + 5.0));
        } else {
          tx = predPx + velDirX * 13.5;
          tz = predPz + velDirZ * 13.5;
          const dSlot = Math.hypot(tx - cop.x, tz - cop.z);
          targetSpeed = dSlot < 5.5 ? Math.max(5.0, p.speed * 0.78) : Math.max(14, p.speed + 1.0);
        }
      } else if (role === 1) {
        cop.tactic = "pincer";
        const rearGap = closeBox && p.speedKmh < 30 ? 5.2 : 10.5;
        tx = p.x - velDirX * rearGap;
        tz = p.z - velDirZ * rearGap;
        const dSlot = Math.hypot(tx - cop.x, tz - cop.z);
        targetSpeed = dSlot < 5.0 ? Math.max(3.0, p.speed * 0.96) : Math.min(copTopCap, Math.max(20, p.speed + Math.min(4.8, dSlot * 0.35)));
      } else {
        cop.tactic = "pincer";
        const sideSign = role === 2 ? -1 : 1;
        const latGap = (closeBox && state.pacing === "ZIRVE") || p.speedKmh < 30 ? 3.8 : 5.4;
        tx = predPx + velDirX * 1.6 + velRightX * sideSign * latGap;
        tz = predPz + velDirZ * 1.6 + velRightZ * sideSign * latGap;
        const dSlot = Math.hypot(tx - cop.x, tz - cop.z);
        targetSpeed = dSlot < 5.0 ? Math.max(3.5, p.speed * 0.94) : Math.min(copTopCap, Math.max(21, p.speed + Math.min(5.0, dSlot * 0.38)));
      }

      if (state.pacing === "NEFES" || cop.blinded > 0) {
        if (cop.blinded > 0) cop.blinded -= dt;
        tx += Math.sin(state.elapsed * 3 + i) * 7.5;
        targetSpeed *= 0.78;
      }
      if (cop.hesitateTimer > 0) {
        // Golden recovery window after impacts so police don't glue-clamp!
        targetSpeed *= 0.45;
      } else if (dist > 36 && !isTrafficPatrol) {
        targetSpeed = Math.min(copTopCap + 4, targetSpeed + 5.5);
      }

      if (along < 3.5 && dist < 12.0 && dist > 0.1) {
        const ux = dx / dist, uz = dz / dist;
        const relClosing = ((cop.vx || 0) - (p.vx || 0)) * ux + ((cop.vz || 0) - (p.vz || 0)) * uz;
        if (dist < (isTrafficPatrol ? 10.5 : 9.2) && relClosing > 1.2) {
          targetSpeed = Math.min(targetSpeed, Math.max(isTrafficPatrol ? 0.5 : 2.0, p.speed - 2.2));
          cop.speed = Math.min(cop.speed, targetSpeed + 1.5);
        }
      }

      const desiredAng = Math.atan2(tx - cop.x, tz - cop.z);
      const diff = M.angleDiff(cop.angle, desiredAng);
      cop.steer = M.clamp(diff * 2.0, -1, 1);
      cop.angVel = M.lerp(cop.angVel || 0, cop.steer * (cop.policeLevel >= 2 ? 2.55 : 2.25), Math.min(1, dt * 6.0));
      cop.angle += cop.angVel * dt;
      cop.roll = M.lerp(cop.roll || 0, M.clamp(-cop.steer * 0.075 * Math.min(1, (cop.speed || 0) / 16), -0.09, 0.09), Math.min(1, dt * 8));
      cop.pitch = M.lerp(cop.pitch || 0, (cop.speed > targetSpeed + 2.5 ? 0.045 : -0.018) + (cop.bridgePitch || 0), Math.min(1, dt * 8));

      cop.speed = M.lerp(cop.speed, targetSpeed, dt * 3.0);
      cop.vx = M.lerp(cop.vx || 0, Math.sin(cop.angle) * cop.speed, Math.min(1, dt * 4.8));
      cop.vz = M.lerp(cop.vz || 0, Math.cos(cop.angle) * cop.speed, Math.min(1, dt * 4.8));
      cop.x += cop.vx * dt;
      cop.z += cop.vz * dt;
      cop.wheelSpin += cop.speed * dt * 1.4;
      if (cop.jumpY > 0 || cop.jumpVy > 0) {
        cop.jumpY = (cop.jumpY || 0) + (cop.jumpVy || 0) * dt;
        cop.jumpVy = (cop.jumpVy || 0) - 23 * dt;
        if (cop.jumpY <= 0) { cop.jumpY = 0; cop.jumpVy = 0; }
      } else {
        for (let r = 0; r < state.surprises.length; r++) {
          const s = state.surprises[r];
          if (s.active && s.kind === "ramp" && Math.hypot(cop.x - s.x, cop.z - s.z) < 3.6) {
            cop.jumpVy = 9.2;
            break;
          }
        }
      }

      if (resolveBuildingCollision(cop, false) || enforceWaterAndBridgeBoundary(cop, false)) {
        cop.wallBlockedTimer = 1.4;
        cop.pathTimer = Math.min(cop.pathTimer || 0, 0.12);
        cop.angle = desiredAng;
      }
      resolvePropCollisions(cop, false, cop.mass || 1.15);
      for (let j = 0; j < state.civilians.length; j++) {
        resolveCarPair(cop, state.civilians[j], cop.mass || 1.15, state.civilians[j].mass || 1.0, 2.85);
      }
      for (let j = i + 1; j < state.police.length; j++) {
        if (state.police[j].wrecked <= 0) {
          resolveCarPair(cop, state.police[j], cop.mass || 1.15, state.police[j].mass || 1.15, 2.85);
        }
      }

      const colDist = Math.hypot(p.x - cop.x, p.z - cop.z);
      const pinRange = state.wantedLevel <= 1 ? 11.5 : 3.25;
      if (colDist <= pinRange && (!cop.hesitateTimer || cop.hesitateTimer <= 0)) {
        pinThreatCount++;
      }
      const col = resolveCarPair(p, cop, playerMass, cop.mass || 1.15, 2.85);
      if (col.impact > 0) {
        cop.speed = Math.hypot(cop.vx, cop.vz);
        cop.damage = (cop.damage || 0) + col.impact * 0.055;
        if (intel) intel.aggressionEma = Math.min(1.6, (intel.aggressionEma || 0) + Math.min(0.45, col.impact * 0.045));
        if (state.wantedLevel <= 1 && col.impact > 4.2) {
          state.violationScore = Math.max(state.violationScore, 2.5);
        }
        if (col.impact > 3.5) {
          cop.hesitateTimer = Math.max(cop.hesitateTimer || 0, 1.1);
          triggerPlayerCollisionResponse(col.hitX, col.hitZ, col.impact, col.tangent);
        }
        if ((col.impact > 12.0 && (p.speed * playerMass > 17 || state.nosActive)) || cop.damage >= 1.0) {
          cop.wrecked = 6.5;
          cop.wreckTilt = (Math.random() < 0.5 ? -1 : 1) * (0.18 + Math.random() * 0.14);
          cop.vx = (cop.vx || 0) * 0.45;
          cop.vz = (cop.vz || 0) * 0.45;
          state.copsWrecked++;
          state.chapterTakedowns++;
          state.missionStats.ko++;
          state.score += 500 * state.driftMultiplier;
          triggerImpactSlowMo(0.95);
          state.camShake = 0.85;
          vibrate(45);
          if (audio) audio.playCrash(Math.max(20, col.impact), { glass: true, wheel: true, pan: computeSpatialPan(cop.x, cop.z, 1.8) });
          if (engine.spawnImpactDebris) engine.spawnImpactDebris(cop.x, cop.z, [0.16, 0.34, 0.78], col.impact);
          for (let s = 0; s < 6; s++) {
            engine.addParticle(cop.x, (cop.groundY || 0) + 0.5, cop.z, (Math.random() - 0.5) * 6, 1.5 + Math.random() * 2.2, (Math.random() - 0.5) * 6, 0.35, [1, 0.55, 0.1], 0.35);
          }
          addPopup(L("EKİP DEVİRİLDİ! +500", "COP WRECKED! +500", "STREIFE ZERLEGT! +500", "تم تعطيل الدورية! +500"), "#FF5252");
          setSubtitle(L("Ekip Aracı Devrildi! +500", "Police Cruiser Wrecked! +500", "Polizeiwagen ausgeschaltet! +500", "تم تعطيل سيارة الشرطة! +500"), 2.4);
          fireMegaphone(
            L(
              `Merkeze acil destek! ${state.currentStreet} üzerinde ekip aracımız saf dışı kaldı!`,
              `Urgent backup to Dispatch! Our cruiser is down on ${state.currentStreet}!`,
              `Dringend Verstärkung an Zentrale! Unser Streifenwagen fiel auf ${state.currentStreet} aus!`,
              `دعم عاجل للمركز! تعطلت دوريتنا في شارع ${state.currentStreet}!`
            ),
            7.0,
            "dispatch"
          );
        }
      } else if (colDist < 4.9 && p.speed > 19 && !cop.makasCool) {
        cop.makasCool = 3.5;
        state.nearMissCount++;
        state.missionStats.nm++;
        state.score += 250 * state.driftMultiplier;
        state.nos = Math.min(120, state.nos + 15);
        if (audio) {
          audio.playUi("combo");
          if (audio.playNearMissWhoosh) {
            audio.playNearMissWhoosh(computeSpatialPan(cop.x, cop.z, 2.2), p.speedKmh);
          }
        }
        addPopup(L("POLİS MAKASI! +250", "COP WEAVE! +250", "POLIZEI-SLALOM! +250", "مراوغة شرطة! +250"), "#FFEA00");
        setSubtitle(L("POLİS MAKASI! +250", "COP WEAVE! +250", "POLIZEI-SLALOM! +250", "مراوغة شرطة! +250"), 1.8);
      }
      if (cop.makasCool > 0) cop.makasCool -= dt;
    }

    const streetName = state.currentStreet || "Atatürk Bulvarı";
    const carDesc = getPlayerCarDispatchDesc();

    // Police Megaphone Proximity Warning (<= 15m, delayed until after launch grace window)
    if (state.elapsed > 4.5 && nearestDist <= 15 && state.pinDown <= 0.18 && state.pacing !== "NEFES") {
      const msg = state.wantedLevel <= 1
        ? L(
            `Dur ihtarı! ${carDesc} sürücüsü, ${streetName} üzerinde sağa çek ve kontağı kapat!`,
            `Pull over now! Driver of the ${carDesc}, stop on ${streetName} and shut off the engine!`,
            `Halt! Fahrer des ${carDesc}, auf ${streetName} rechts ranfahren und Motor abstellen!`,
            `قف فوراً! سائق ${carDesc}، توقف على يمين ${streetName} وأطفئ المحرك!`
          )
        : L(
            `Dikkat! ${streetName} hattında kaçmaya çalışma, sağa çek ve teslim ol!`,
            `Attention! Do not flee on ${streetName} — pull over and surrender immediately!`,
            `Achtung! Auf ${streetName} nicht weiter flüchten, sofort anhalten und aufgeben!`,
            `انتباه! لا تحاول الفرار في ${streetName}، توقف وسلم نفسك فوراً!`
          );
      fireMegaphone(msg, 11.0, "megaphone");
      lastDispatchTime = state.elapsed;
    } else if (state.police.length > 0 && state.pinDown <= 0.15 && (state.elapsed - lastDispatchTime) > 15.5) {
      // Periodic authentic police radio chatter naming current streets & pursuit telemetry
      lastDispatchTime = state.elapsed;
      dispatchCycle = (dispatchCycle + 1) % 6;
      const spdKmh = Math.max(40, Math.round(p.speedKmh / 5) * 5);
      let radioMsg = "";
      if (state.inUnderpass) {
        radioMsg = L(
          `Merkez dikkat! Şüpheli ${streetName} alt geçidine girdi, çıkışları tutun!`,
          `Dispatch alert! Suspect entered the ${streetName} underpass, cover all exits!`,
          `Zentrale Achtung! Verdächtiger fährt in Unterführung ${streetName}, Ausfahrten sperren!`,
          `تنبيه المركز! دخل المشتبه به نفق ${streetName}، أغلقوا المخارج!`
        );
      } else if (dispatchCycle === 0) {
        radioMsg = L(
          `Merkezden tüm ekiplere, ${carDesc} ${streetName} üzerinde ilerliyor, takibi sürdürün!`,
          `Dispatch to all units: ${carDesc} heading down ${streetName}, maintain pursuit!`,
          `Zentrale an alle Streifen: ${carDesc} auf ${streetName} gesichtet, Verfolgung fortsetzen!`,
          `من المركز لجميع الدوريات: ${carDesc} يتجه عبر ${streetName}، واصلوا المطاردة!`
        );
      } else if (dispatchCycle === 1) {
        radioMsg = L(
          `Ekipten merkeze, şüpheli ${streetName} kavşağında yanlayarak kaçıyor, destek lazım!`,
          `Unit to Dispatch: suspect drifting through ${streetName} junction, requesting backup!`,
          `Streife an Zentrale: Verdächtiger driftet durch Kreuzung ${streetName}, Verstärkung erbeten!`,
          `من الدورية للمركز: المشتبه به ينجرف عند تقاطع ${streetName}، نطلب دعماً!`
        );
      } else if (dispatchCycle === 2) {
        radioMsg = L(
          `Tüm birimlere anons! Araç ${streetName} yönünde ${spdKmh} kilometre hızla seyrediyor!`,
          `All units be advised! Target clocking ${spdKmh} km/h toward ${streetName}!`,
          `Durchsage an alle Einheiten! Fahrzeug rast mit ${spdKmh} km/h Richtung ${streetName}!`,
          `نداء لجميع الوحدات! المركبة تسير بسرعة ${spdKmh} كم/س باتجاه ${streetName}!`
        );
      } else if (dispatchCycle === 3) {
        radioMsg = L(
          `45-12 ekipten merkeze, ${streetName} çıkışında ${carDesc} ile sıcak temas sürüyor!`,
          `Unit 45-12 to Dispatch: hot pursuit with the ${carDesc} near ${streetName} exit!`,
          `Einheit 45-12 an Zentrale: Sichtkontakt zum ${carDesc} an Ausfahrt ${streetName}!`,
          `الدورية 45-12 للمركز: مطاردة مباشرة مع ${carDesc} عند مخرج ${streetName}!`
        );
      } else if (dispatchCycle === 4) {
        radioMsg = L(
          `Merkez tüm birimlere, ${streetName} bağlantısını kapatın, şüpheli yaklaşıyor!`,
          `Dispatch to all units: seal off the ${streetName} connector, suspect approaching!`,
          `Zentrale an alle: Zufahrt ${streetName} abriegeln, Verdächtiger nähert sich!`,
          `المركز لجميع الوحدات: أغلقوا وصلة ${streetName}، المشتبه به يقترب!`
        );
      } else {
        radioMsg = L(
          `Dikkat tüm ekipler, ${carDesc} ${streetName} istikametinde ters şerit ihlali yapıyor!`,
          `All units alert: ${carDesc} running oncoming traffic along ${streetName}!`,
          `Achtung an alle: ${carDesc} fährt auf ${streetName} im Gegenverkehr!`,
          `انتباه لجميع الدوريات: ${carDesc} يسير عكس السير في اتجاه ${streetName}!`
        );
      }
      fireMegaphone(radioMsg, 9.0, "dispatch");
    }

    // Rule-Based Police Escalation: Level 1 speeding / ignoring pull-over -> Level 2 + Cone Checkpoint
    if (state.wantedLevel === 1) {
      if (p.speedKmh > 78 && nearestDist < 58) {
        state.violationScore += dt * 0.42;
      } else if (nearestDist < 28 && p.speedKmh > 46 && state.trafficStopCooldown <= 0) {
        state.violationScore += dt * 0.28;
      }
      if (state.violationScore >= 2.2) {
        state.violationScore = 0;
        state.wantedLevel = 2;
        state.roadblockDeployCool = 0;
        if (audio && audio.playRadioSquawk) audio.playRadioSquawk();
        setSubtitle(
          L("Dur İhtarına Uyulmadı! Aranma Seviyesi 2 — Duba Kontrolü Kuruluyor!", "Failed to Pull Over! Wanted 2 — Cone Checkpoints Deployed!", "Anhaltegebot missachtet! Fahndung 2 — Pylonensperren!", "لم تستجب لأمر التوقف! المطاردة 2 — نقاط أقماع!"),
          3.2
        );
        fireMegaphone(
          L(`Merkeze: Şüpheli ${streetName} üzerinde dur ihtarına uymadı, önü duba engelleriyle kesilsin!`, `Dispatch: Suspect failed to yield on ${streetName}, deploy cone checkpoints ahead!`, `Zentrale: Verdächtiger hält auf ${streetName} nicht an, Pylonensperre aufbauen!`, `للمركز: المشتبه به رفض التوقف في ${streetName}، انشروا حواجز الأقماع!`),
          5.0,
          "dispatch"
        );
      }
    }

    // Rule-Based Road Deployments: Level 2 -> Cones, Level 3 -> Barricade, Level 4-5 / Final Stretch -> Spike Strip Barricade
    const inFinalStretch = state.chapterProgress >= 0.68 && state.gameMode !== "freeroam" && state.gameMode !== "drift";
    if (state.wantedLevel >= 2 && state.roadblockDeployCool <= 0 && (!state.roadblocks || state.roadblocks.length < 2)) {
      const deployKind = (state.wantedLevel >= 4 || (inFinalStretch && state.wantedLevel >= 2))
        ? "spikes_barricade"
        : (state.wantedLevel >= 3 ? "barricade" : "cones");
      if (deployPoliceObstacle(deployKind)) {
        state.roadblockDeployCool = deployKind === "spikes_barricade" ? 13.5 : 15.5;
        if (deployKind === "spikes_barricade") {
          setSubtitle(L(`DİKKAT! ${streetName} önünde ÇİVİLİ KAPAN & BARİKAT!`, `WARNING! SPIKE STRIP & ROADBLOCK ahead on ${streetName}!`, `ACHTUNG! NAGELBAND & SPERRE auf ${streetName}!`, `تحذير! شريط مسامير وحاجز أمام ${streetName}!`), 3.0);
          fireMegaphone(L(`Merkez onayı alındı! ${streetName} çıkışına lastik patlatan kapan döşendi!`, `Command cleared! Spike strip deployed ahead on ${streetName}!`, `Freigabe erteilt! Nagelband auf ${streetName} ausgelegt!`, `تمت الموافقة! تم نشر شريط المسامير في ${streetName}!`), 5.5, "dispatch");
        } else if (deployKind === "barricade") {
          setSubtitle(L(`${streetName} üzerinde POLİS BARİKATI! Boşluktan sıyrıl!`, `POLICE ROADBLOCK ahead on ${streetName}! Hit the gap!`, `POLIZEISPERRE vor ${streetName}! Lücke nutzen!`, `حاجز شرطة أمام ${streetName}! اعبر من الثغرة!`), 2.6);
        } else {
          setSubtitle(L(`${streetName} üzerinde Duba Kontrol Noktası!`, `Police Cone Checkpoint ahead on ${streetName}!`, `Pylonen-Kontrollpunkt auf ${streetName}!`, `نقطة تفتيش بالأقماع في ${streetName}!`), 2.4);
        }
      }
    }

    // Dynamic Police Roadblock, Cone Funnel & Spike Strip Checks
    if (state.roadblocks) {
      for (let i = state.roadblocks.length - 1; i >= 0; i--) {
        const rb = state.roadblocks[i];
        if (!rb.active) continue;
        const dx = p.x - rb.x, dz = p.z - rb.z;
        const d = Math.hypot(dx, dz);
        if (d > 155) { state.roadblocks.splice(i, 1); continue; }

        const rx = Math.cos(rb.angle), rz = -Math.sin(rb.angle);
        const fx = Math.sin(rb.angle), fz = Math.cos(rb.angle);

        // Scatterable roadblock cones (rb.cones)
        if (rb.cones) {
          for (let c = 0; c < rb.cones.length; c++) {
            const cn = rb.cones[c];
            if (cn.flying) {
              cn.x += cn.vx * dt; cn.z += cn.vz * dt; cn.y += cn.vy * dt;
              cn.vy -= 20 * dt; cn.rot += 10.5 * dt;
              if (cn.y <= 0) {
                cn.y = 0;
                cn.vy = Math.abs(cn.vy) > 2.5 ? -cn.vy * 0.35 : 0;
                cn.vx *= 0.65; cn.vz *= 0.65;
              }
              continue;
            }
            if (Math.hypot(p.x - cn.x, p.z - cn.z) < 2.1 && p.jumpY < 0.8) {
              const cdx = cn.x - p.x, cdz = cn.z - p.z;
              const cd = Math.hypot(cdx, cdz) || 1;
              cn.flying = true;
              cn.vx = (cdx / cd) * (8 + p.speed * 0.55) + p.vx * 0.35;
              cn.vz = (cdz / cd) * (8 + p.speed * 0.55) + p.vz * 0.35;
              cn.vy = 5.5 + Math.random() * 4.5;
              state.missionStats.cr++;
              state.score += 55;
              vibrate(8);
              if (audio) audio.playCrash("light");
            }
          }
        }

        // Breakable red-white "POLİS BARİKAT" sawhorse boards
        if (rb.boards) {
          for (let b = 0; b < rb.boards.length; b++) {
            const bd = rb.boards[b];
            if (bd.broken) continue;
            const bx = rb.x + rx * bd.off + fx * bd.fwd;
            const bz = rb.z + rz * bd.off + fz * bd.fwd;
            if (Math.hypot(p.x - bx, p.z - bz) < 2.65 && p.jumpY < 0.8) {
              bd.broken = true;
              p.vx *= 0.72; p.vz *= 0.72;
              state.camShake = Math.max(state.camShake, 0.38);
              vibrate(24);
              state.score += 180;
              if (audio && audio.playBarricadeSmash) audio.playBarricadeSmash(computeSpatialPan(bx, bz, 1.4));
              else if (audio) audio.playCrash("light");
              if (engine.addDebrisBurst) engine.addDebrisBurst(bx, bz, [0.98, 0.22, 0.24], 10);
              addPopup(L("BARİYER PARÇALANDI! +180", "BARRIER SMASHED! +180", "SPERRE ZERSCHMETTERT! +180", "تم تحطيم الحاجز! +180"), "#FF9F1C");
            }
          }
        }

        // Tire-Popping Spike Strip (Kapan) — Final Escalation Obstacle!
        if (rb.hasSpikes && !rb.spikeTriggered && p.jumpY < 0.35) {
          const sx = rb.x + rx * (rb.spikeOff || 0);
          const sz = rb.z + rz * (rb.spikeOff || 0);
          const relLat = (p.x - sx) * rx + (p.z - sz) * rz;
          const relFwd = (p.x - sx) * fx + (p.z - sz) * fz;
          if (Math.abs(relLat) < ((rb.spikeWidth || 5.2) * 0.5 + 0.75) && Math.abs(relFwd) < 1.35) {
            rb.spikeTriggered = true;
            if ((upg.tire || 0) >= 3) {
              state.score += 320;
              addPopup(L("ZIRHLI LASTİK KAPANI AŞTI! +320", "RUN-FLAT CLEARED SPIKES! +320", "REIFEN MEISTERN NAGELBAND! +320", "إطارات مصفحة! +320"), "#10B981");
              setSubtitle(L("Zırhlı lastikler çivili kapanı parçaladı!", "Run-flat tires shredded right over the spike strip!", "Pannenlaufreifen überrollen das Nagelband!", "الإطارات المصفحة تجاوزت شريط المسامير!"), 2.4);
              if (audio) audio.playUi("combo");
            } else {
              p.flatTire = (upg.tire || 0) === 2 ? 4.5 : 8.5;
              state.camShake = 0.78;
              vibrate(55);
              if (audio && audio.playTireBlowout) audio.playTireBlowout(computeSpatialPan(sx, sz, 1.4));
              else if (audio) audio.playCrash("med");
              if (engine.addDebrisBurst) engine.addDebrisBurst(sx, sz, [0.16, 0.18, 0.22], 12);
              addPopup(L("LASTİK PATLADI! KAPAN!", "FLAT TIRE! SPIKE STRIP!", "REIFEN PLATT! NAGELBAND!", "ثُقب الإطار! شريط مسامير!"), "#FF2A54");
              setSubtitle(L("ÇİVİLİ KAPAN! Lastik patladı — hız düştü, tamir/yıkamaya gir!", "SPIKE STRIP! Blown tire — limp to Repair/Car Wash!", "NAGELBAND! Reifen geplatzt — zur Reparatur fahren!", "شريط مسامير! ثُقب الإطار — اتجه للإصلاح!"), 3.2);
            }
          }
        }

        // Parked angled police cruisers
        let hitCar = false;
        let hitCx = rb.x, hitCz = rb.z;
        const cruiserOffs = rb.cruiserOffs || [-4.8, 4.8];
        cruiserOffs.forEach(sideOff => {
          const cx = rb.x + rx * sideOff, cz = rb.z + rz * sideOff;
          if (Math.hypot(p.x - cx, p.z - cz) < 2.85) { hitCar = true; hitCx = cx; hitCz = cz; }
        });
        const gapCx = rb.x + rx * (rb.gapOff || 0), gapCz = rb.z + rz * (rb.gapOff || 0);
        const dGap = Math.hypot(p.x - gapCx, p.z - gapCz);
        if (hitCar) {
          rb.active = false;
          const impactForce = Math.max(10, p.speed * 0.85);
          p.vx *= 0.55; p.vz *= 0.55;
          triggerPlayerCollisionResponse(hitCx, hitCz, impactForce, p.speed * 0.5);
          if (engine.addDebrisBurst) engine.addDebrisBurst(rb.x, rb.z, [1.0, 0.45, 0.08], 10);
          setSubtitle(L("BARİKATA ÇARPTIN! Çekiş Düştü!", "HIT ROADBLOCK! Traction Lost!", "SPERRE GERAMMT! Traktion gesunken!", "اصطدمت بالحاجز! ضعف التماسك!"), 2.4);
        } else if (!rb.cleared && dGap < 3.8 && p.speed > 11) {
          rb.cleared = true;
          state.missionStats.bk++;
          const clearPts = rb.hasSpikes ? 850 : 650;
          bumpAdrenaline(L("BARİKAT YARILDI!", "ROADBLOCK CLEARED!", "SPERRE DURCHBROCHEN!", "تم اختراق الحاجز!"), clearPts);
          state.nos = Math.min(120, state.nos + 28);
          if (audio) audio.playUi("combo");
          if (engine.addDebrisBurst) engine.addDebrisBurst(rb.x, rb.z, [1.0, 0.45, 0.08], 6);
          addPopup(`${L("BARİKAT YARILDI!", "ROADBLOCK CLEARED!", "SPERRE DURCHBROCHEN!", "تم اختراق الحاجز!")} +${clearPts}`, "#00E5FF");
          setSubtitle(`${L("KONTROL NOKTASINDAN SIYRILDIN!", "THREADED THE ROADBLOCK GAP!", "LÜCKE IN DER SPERRE GENUTZT!", "مررت من ثغرة الحاجز!")} +${clearPts}`, 2.4);
        }
      }
    }

    // Rule-Based Stop / Arrest:
    // Level 1: Stopping voluntarily < 8 km/h triggers Traffic Control & Fine (-250 pts) after initial launch grace window!
    // Level 2+: Stopped < 12 km/h surrounded by police triggers real Arrest (BUSTED).
    if (state.wantedLevel <= 1) {
      if (state.elapsed > 4.5 && p.speedKmh < 8 && pinThreatCount > 0 && state.trafficStopCooldown <= 0 && p.invulnEscape <= 0) {
        if (state.pinDown < 0.20) {
          fireMegaphone(L("Sağa çekip durdun — ehliyet ruhsat kontrolü yapılıyor!", "Pulled over — checking license & registration!", "Rechts rangefahren — Fahrzeugkontrolle läuft!", "توقفت جانباً — جاري فحص الرخصة!"), 5.0, "megaphone");
        }
        state.pinDown = Math.min(1.0, state.pinDown + dt / 2.2);
        if (state.pinDown >= 1.0) {
          state.pinDown = 0;
          state.violationScore = 0;
          state.trafficStopCooldown = 10.0;
          p.invulnEscape = 3.5;
          state.score = Math.max(0, state.score - 250);
          if (audio) audio.playUi("click");
          addPopup(L("TRAFİK CEZASI! -250", "TRAFFIC FINE! -250", "BUSSGELD! -250", "مخالفة مرورية! -250"), "#FF9F1C");
          setSubtitle(L("Trafik cezası yazıldı (-250)! Kurallara uy veya gaza bas!", "Traffic citation issued (-250)! Obey speed limits or floor it!", "Strafzettel ausgestellt (-250)! Langsam fahren oder Gas geben!", "تم تحرير مخالفة (-250)! التزم بالسرعة أو انطلق!"), 3.2);
          fireMegaphone(L("İşlem tamam, cezan yazıldı. Kurallara uyarak devam et!", "Citation logged. Proceed carefully and obey traffic laws!", "Kontrolle beendet. Weiterfahren und Tempolimit beachten!", "تمت المخالفة، واصل القيادة والتزم بالقوانين!"), 4.0, "megaphone");
        }
      } else {
        state.pinDown = Math.max(0, state.pinDown - dt * 2.5);
      }
    } else if (p.speedKmh < 12 && pinThreatCount > 0 && p.invulnEscape <= 0) {
      if (state.pinDown < 0.20) {
        fireMegaphone(L("Etrafın sarıldı! Ellerini direksiyona koy, in araçtan!", "You are surrounded! Hands on the wheel, step out!", "Sie sind umstellt! Hände ans Lenkrad, aussteigen!", "أنت محاصر! ضع يديك على المقود واخرج من السيارة!"), 5.0, "megaphone");
      }
      const pinDur = pinThreatCount >= 2 ? 2.8 : 4.2;
      state.pinDown = Math.min(1.0, state.pinDown + dt / pinDur);
      if (state.pinDown >= 1.0) {
        state.mode = "busted";
        if (audio) audio.setPaused(true);
      }
    } else {
      state.pinDown = Math.max(0, state.pinDown - dt * 2.2);
    }

    // Genuine Escape & Heat Cooldown (pull > 50m ahead or slip into underpass!)
    if ((nearestDist > 50 || (state.inUnderpass && nearestDist > 26)) && p.speedKmh >= 35) {
      const rate = (state.inUnderpass || state.pacing === "NEFES") ? (dt / 5.5) : (dt / 8.0);
      state.escapeProgress = Math.min(1.0, (state.escapeProgress || 0) + rate);
      if (state.escapeProgress >= 1.0) {
        state.escapeProgress = 0;
        if (state.wantedLevel > 1) {
          state.wantedLevel--;
          state.score += 400;
          addPopup(L("İZİNİ KAYBETTİRDİN! +400", "EVADED! +400", "ABGEHÄNGT! +400", "تخلصت من المطاردة! +400"), "#10B981");
          setSubtitle(L(`Polis takibinden sıyrıldın! Aranma seviyesi ${state.wantedLevel} ★`, `Lost the pursuit! Wanted level ${state.wantedLevel} ★`, `Polizei abgeschüttelt! Fahndung ${state.wantedLevel} ★`, `أفلتّ من الشرطة! مستوى المطاردة ${state.wantedLevel} ★`), 2.6);
        } else {
          state.score += 250;
          addPopup(L("SOĞUMA BONUSU! +250", "COOLDOWN BONUS! +250", "FLUCHT-BONUS! +250", "مكافأة الهروب! +250"), "#10B981");
        }
        if (audio) audio.playUi("combo");
      }
    } else if (nearestDist < 34) {
      state.escapeProgress = Math.max(0, (state.escapeProgress || 0) - dt * 0.45);
    } else {
      state.escapeProgress = Math.max(0, (state.escapeProgress || 0) - dt * 0.12);
    }

    return { nearestCopDist: nearestDist, copPan: nearestPan };
  }

  function stepPacingAndObjectives(dt) {
    // Score passive survival points
    state.score += Math.round(dt * 25 * state.driftMultiplier);
    state.missionStats.wn = Math.max(state.missionStats.wn, state.wantedLevel);
    updateMissionDisplay();

    // Ankara Boulevard Drift / Free Roam Tour: zero police escalation, relaxed wide-boulevard drifting
    if (state.gameMode === "drift") {
      state.wantedLevel = 0;
      state.pacing = "NEFES";
      const curTotal = Math.round(state.chapterDriftTotal || 0);
      const tierTarget = Math.max(5000, (Math.floor(curTotal / 5000) + 1) * 5000);
      state.chapterGoalText = L(
        `DRİFT HEDEFİ ${curTotal}/${tierTarget}`,
        `DRIFT TARGET ${curTotal}/${tierTarget}`,
        `DRIFT-ZIEL ${curTotal}/${tierTarget}`,
        `هدف الدرفت ${curTotal}/${tierTarget}`
      );
      state.chapterProgress = M.clamp((curTotal % 5000) / 5000, 0, 1);
      state.chapterProgressLabel = L(
        `ANKARA DRİFT • TOPLAM ${curTotal} • EN İYİ ${state.bestDriftPts}`,
        `ANKARA DRIFT • TOTAL ${curTotal} • BEST ${state.bestDriftPts}`,
        `ANKARA DRIFT • GESAMT ${curTotal} • BEST ${state.bestDriftPts}`,
        `درفت أنقرة • المجموع ${curTotal} • الأفضل ${state.bestDriftPts}`
      );
      state.objectiveHint = L(
        "Geniş Atatürk & GMK bulvarlarında x1.25 bonusla drift kapılarından geç",
        "Chain drifts through wide Ankara boulevards & Drift Gates for x1.25 bonus",
        "Auf breiten Ankara-Boulevards & durch Drift-Tore für x1.25 Bonus driften",
        "انجرف عبر شوارع أنقرة الواسعة وبوابات الدرفت لمكافأة x1.25"
      );
      return;
    }

    if (state.gameMode === "freeroam") {
      state.wantedLevel = 0;
      state.pacing = "NEFES";
      state.chapterProgress = M.clamp((state.bestDriftPts || 0) / 2000, 0, 1);
      state.chapterProgressLabel = L(
        `SERBEST TUR • EN İYİ DRİFT ${state.bestDriftPts}`,
        `FREE ROAM • BEST DRIFT ${state.bestDriftPts}`,
        `FREIE FAHRT • BESTDRIFT ${state.bestDriftPts}`,
        `تجول حر • أفضل درفت ${state.bestDriftPts}`
      );
      state.objectiveHint = L(
        "Serbest sürüş — Rampa, EDS radar ve virajlarda yanla",
        "Free roam — Hit ramps, speed traps & drift corners",
        "Freie Fahrt — Rampen, Blitzer & Kurven driften",
        "قيادة حرة — اقفز على المنحدرات وانجرف في المنعطفات"
      );
      return;
    }

    // Pacing Director: BİRİKİM (24s) -> ZİRVE (16s) -> NEFES (10s)
    state.pacingTimer += dt;
    if (state.pacing === "BIRIKIM" && state.pacingTimer > 24) {
      state.pacing = "ZIRVE";
      state.pacingTimer = 0;
      if (state.wantedLevel < 5 && (state.wantedLevel < 2 || state.elapsed > 35 || state.bossHeliActive || state.chapterProgress > 0.35)) {
        state.wantedLevel = Math.min(5, state.wantedLevel + 1);
      }
      if (state.police.length < Math.min(4, state.wantedLevel + 1)) {
        spawnPolice(Math.min(3, Math.ceil(state.wantedLevel / 2)), 42);
      }
      if (state.wantedLevel >= 2 && (!state.roadblocks || state.roadblocks.length < 2)) {
        const finalPhase = state.chapterProgress >= 0.68 || state.wantedLevel >= 4;
        const obKind = finalPhase ? "spikes_barricade" : (state.wantedLevel >= 3 ? "barricade" : "cones");
        deployPoliceObstacle(obKind);
        state.roadblockDeployCool = 14.0;
      }
      const dispatchZone = state.currentStreet;
      setSubtitle(L(`Aranma Seviyesi ${state.wantedLevel}! Telsiz: Ekipler ${dispatchZone} hattında!`, `Wanted Level ${state.wantedLevel}! Units converging on ${dispatchZone}!`, `Fahndungsstufe ${state.wantedLevel}! Einheiten auf ${dispatchZone}!`, `مستوى المطاردة ${state.wantedLevel}! الدوريات تتجه إلى ${dispatchZone}!`), 3.0);
      if (state.wantedLevel >= 4) {
        fireMegaphone(L(`Son aşama emri! ${dispatchZone} hattına kapan ve tam barikat kuruldu!`, `Final stage alert! Spike strips & full barricade on ${dispatchZone}!`, `Endphase! Nagelband und Vollsperrung auf ${dispatchZone}!`, `إنذار نهائي! تم نشر المسامير والحاجز في ${dispatchZone}!`), 7.0, "dispatch");
      } else if (state.wantedLevel >= 3) {
        fireMegaphone(L(`Dikkat! ${dispatchZone} önünde barikat kuruldu, boşluktan geç!`, `Alert! Roadblock set ahead on ${dispatchZone}, hit the gap!`, `Achtung! Straßensperre vor ${dispatchZone}, Lücke nutzen!`, `تنبيه! تم نصب حاجز أمام ${dispatchZone}، اعبر من الثغرة!`), 7.0, "dispatch");
      } else if (audio && audio.playRadioSquawk) {
        audio.playRadioSquawk();
      }
    } else if (state.pacing === "ZIRVE" && state.pacingTimer > 16) {
      state.pacing = "NEFES";
      state.pacingTimer = 0;
      setSubtitle(L("Sıyırdın! İzini kaybettirmek için ara sokaklara dal!", "Broke free! Duck into side streets to cool the heat!", "Abgeschüttelt! Durch Seitenstraßen abtauchen!", "أفلتّ! ادخل الأزقة لتفقد أثرهم!"), 2.8);
      fireMegaphone(L(`Merkeze, şüpheli ${state.currentStreet} yönünde izini kaybettirdi...`, `Unit to Dispatch: lost visual on suspect near ${state.currentStreet}...`, `Streife an Zentrale: Sichtkontakt bei ${state.currentStreet} verloren...`, `للمركز، فقدنا أثر المشتبه به قرب ${state.currentStreet}...`), 6.5, "dispatch");
    } else if (state.pacing === "NEFES" && state.pacingTimer > 10) {
      state.pacing = "BIRIKIM";
      state.pacingTimer = 0;
    }

    const activeChap = state.gameMode === "campaign" ? (CHAPTERS.find(c => c.id === state.chapter) || CHAPTERS[0]) : null;
    const secU = L("sn", "s", "Sek", "ث");
    if (activeChap) {
      if (activeChap.mode === "delivery") {
        state.chapterGoalText = `${L("KARGO", "CARGO", "FRACHT", "شحن")} ${state.deliveriesDone}/${state.deliveriesGoal}`;
        state.chapterProgress = M.clamp(state.deliveriesDone / Math.max(1, state.deliveriesGoal), 0, 1);
        state.chapterProgressLabel = `${state.deliveriesDone}/${state.deliveriesGoal} ${L("Paket", "Parcels", "Pakete", "طرود")}`;
      } else if (activeChap.mode === "passenger") {
        state.chapterGoalText = `${L("YOLCU", "TAXI", "GAST", "ركاب")} ${state.passengersDone}/${state.passengersGoal}`;
        state.chapterProgress = M.clamp(state.passengersDone / Math.max(1, state.passengersGoal), 0, 1);
        state.chapterProgressLabel = `${state.passengersDone}/${state.passengersGoal} ${L("Yolcu", "Fares", "Gäste", "ركاب")}`;
      } else if (activeChap.mode === "drift_score") {
        const curD = Math.min(activeChap.targetDriftScore, state.chapterDriftTotal);
        state.chapterGoalText = `${L("DRİFT", "DRIFT", "DRIFT", "درفت")} ${curD}/${activeChap.targetDriftScore}`;
        state.chapterProgress = M.clamp(curD / Math.max(1, activeChap.targetDriftScore), 0, 1);
        state.chapterProgressLabel = `${curD}/${activeChap.targetDriftScore}`;
        if (state.chapterDriftTotal >= activeChap.targetDriftScore) {
          state.mode = "victory";
          if (audio) audio.setPaused(true);
          return;
        }
      } else if (activeChap.mode === "takedown") {
        const curK = Math.min(activeChap.targetTakedowns, state.chapterTakedowns);
        state.chapterGoalText = `${L("EKİP DEVİR", "TAKEDOWN", "AUSSCHALTEN", "إسقاط")} ${curK}/${activeChap.targetTakedowns}`;
        state.chapterProgress = M.clamp(curK / Math.max(1, activeChap.targetTakedowns), 0, 1);
        state.chapterProgressLabel = `${curK}/${activeChap.targetTakedowns} ${L("Ekip", "Units", "Streifen", "دوريات")}`;
        if (state.chapterTakedowns >= activeChap.targetTakedowns) {
          state.mode = "victory";
          if (audio) audio.setPaused(true);
          return;
        }
      } else {
        const totT = Math.max(1, activeChap.targetTime || state.chapterTimeTotal || 90);
        state.chapterProgress = M.clamp(state.elapsed / totT, 0, 1);
        state.chapterProgressLabel = `${Math.min(totT, Math.floor(state.elapsed))}/${totT} ${secU}`;
        state.chapterGoalText = activeChap.mode === "dawn"
          ? L("ŞAFAĞA KADAR KAÇ", "SURVIVE UNTIL DAWN", "BIS MORGEN FLIEHEN", "اهرب حتى الفجر")
          : L("HAYATTA KAL", "SURVIVE", "ÜBERLEBEN", "ابقَ حراً");
      }
    } else if (state.gameMode === "delivery") {
      state.chapterGoalText = `${L("KARGO", "CARGO", "FRACHT", "شحن")} ${state.deliveriesDone}/${state.deliveriesGoal}`;
      state.chapterProgress = M.clamp(state.deliveriesDone / Math.max(1, state.deliveriesGoal), 0, 1);
      state.chapterProgressLabel = `${state.deliveriesDone}/${state.deliveriesGoal} ${L("Paket", "Parcels", "Pakete", "طرود")}`;
    } else if (state.gameMode === "passenger") {
      state.chapterGoalText = `${L("YOLCU", "TAXI", "GAST", "ركاب")} ${state.passengersDone}/${state.passengersGoal}`;
      state.chapterProgress = M.clamp(state.passengersDone / Math.max(1, state.passengersGoal), 0, 1);
      state.chapterProgressLabel = `${state.passengersDone}/${state.passengersGoal} ${L("Yolcu", "Fares", "Gäste", "ركاب")}`;
    } else if (state.gameMode === "timed_escape") {
      const totT = Math.max(1, state.chapterTimeTotal || 90);
      state.chapterGoalText = L("SÜRELİ KAÇIŞ", "TIMED ESCAPE", "ZEITFLUCHT", "هروب مؤقت");
      state.chapterProgress = M.clamp(state.elapsed / totT, 0, 1);
      state.chapterProgressLabel = `${Math.min(totT, Math.floor(state.elapsed))}/${totT} ${secU}`;
    } else {
      state.chapterGoalText = "";
      state.chapterProgress = 0;
      state.chapterProgressLabel = "";
    }

    // Clear 1-line Contextual Guidance Hint for HUD
    const dmgInfo = engine && engine.getDamageState ? engine.getDamageState() : null;
    if (dmgInfo && dmgInfo.damagePct >= 62) {
      state.objectiveHint = L("Hasar yüksek — Turkuaz Yıkama/Tamir noktasına gir", "High damage — Drive into a cyan Car Wash/Repair bay", "Hoher Schaden — In die türkise Waschanlage fahren", "الضرر مرتفع — اتجه لنقطة الغسيل/الإصلاح السماوية");
    } else if (state.escapeProgress > 0.25) {
      state.objectiveHint = L("Hızını koru! Polis izini kaybediyor...", "Keep your speed up! Losing police tail...", "Tempo halten! Polizei verliert die Spur...", "حافظ على سرعتك! الشرطة تفقد أثرك...");
    } else if (state.passengerTarget) {
      state.objectiveHint = state.passengerState === "pickup"
        ? L(`Turkuaz ok (${state.passengerTarget.name}): Durakta yavaşlayıp yolcuyu al`, `Cyan arrow (${state.passengerTarget.name}): Slow at stop to pick up`, `Türkiser Pfeil (${state.passengerTarget.name}): Langsam zum Einstieg`, `السهم السماوي (${state.passengerTarget.name}): هدئ السرعة لأخذ الراكب`)
        : L(`Turuncu ok (${state.passengerTarget.name}): Yolcuyu adrese bırak`, `Orange arrow (${state.passengerTarget.name}): Drop off passenger`, `Oranger Pfeil (${state.passengerTarget.name}): Fahrgast absetzen`, `السهم البرتقالي (${state.passengerTarget.name}): أوصل الراكب للوجهة`);
    } else if (state.deliveryTarget) {
      state.objectiveHint = L(`Yeşil ok (${state.deliveryTarget.name}): Teslimat noktasına sür`, `Green arrow (${state.deliveryTarget.name}): Drive to drop-off`, `Grüner Pfeil (${state.deliveryTarget.name}): Zum Lieferziel fahren`, `السهم الأخضر (${state.deliveryTarget.name}): قُد نحو نقطة التسليم`);
    } else if (activeChap && activeChap.mode === "drift_score") {
      state.objectiveHint = L("Virajlarda yanlayarak drift skorunu doldur", "Drift corners to fill the target drift score", "Kurven driften, um Drift-Ziel zu erreichen", "انجرف في المنعطفات لملء نقاط الدرفت المطلوبة");
    } else if (activeChap && activeChap.mode === "takedown") {
      state.objectiveHint = L("NOS basıp polis araçlarına sertçe çarp", "Hit NOS and ram police cruisers hard", "NOS zünden und Polizeiwagen hart rammen", "شغّل NOS واصدم سيارات الشرطة بقوة");
    } else {
      state.objectiveHint = L("Polisten sıyrıl, drift ve makaslarla komboyu büyüt", "Evade police, chain drifts & near misses", "Polizei entkommen, Drifts & Manöver verketten", "اهرب من الشرطة وضاعف الكومبو بالانجراف والمراوغة");
    }

    // Passenger Taxi Mission
    if (state.passengerTarget) {
      const d = Math.hypot(state.player.x - state.passengerTarget.x, state.player.z - state.passengerTarget.z);
      if (d < 8.5) {
        if (state.passengerState === "pickup") {
          if (state.player.speedKmh <= 28) {
            state.score += 350;
            state.timeLeft += 18;
            state.nos = Math.min(120, state.nos + 20);
            addPopup(L("YOLCU ALINDI! +350", "PASSENGER PICKED UP! +350", "FAHRGAST AUFGENOMMEN! +350", "تم ركوب المسافر! +350"), "#00E5FF");
            if (audio) audio.playUi("combo");
            pickNextPassengerTarget(false);
          } else {
            setSubtitle(L("Yolcuyu almak için biraz yavaşla!", "Slow down to pick up passenger!", "Zum Einsteigen abbremsen!", "خفف السرعة لأخذ الراكب!"), 1.1);
          }
        } else if (state.passengerState === "dropoff") {
          if (state.player.speedKmh <= 48) {
            state.passengersDone++;
            state.score += 1200;
            state.nos = Math.min(120, state.nos + 45);
            state.timeLeft += 28;
            addPopup(L("YOLCU BIRAKILDI! +1200", "DROPPED OFF! +1200", "ABGESETZT! +1200", "تم توصيل الراكب! +1200"), "#10B981");
            if (audio) audio.playUi("combo");
            if (state.passengersDone >= state.passengersGoal) {
              state.mode = "victory";
              if (audio) audio.setPaused(true);
              return;
            }
            pickNextPassengerTarget(true);
          } else {
            setSubtitle(L("Yolcuyu indirmek için yavaşla!", "Slow down for drop-off!", "Zum Aussteigen verlangsamen!", "خفف السرعة لإنزال الراكب!"), 1.0);
          }
        }
      }
    }

    // Delivery / Campaign Objectives
    if (state.deliveryTarget) {
      const d = Math.hypot(state.player.x - state.deliveryTarget.x, state.player.z - state.deliveryTarget.z);
      if (d < 7.2) {
        state.deliveriesDone++;
        state.score += 1000;
        state.nos = Math.min(120, state.nos + 40);
        addPopup(L("TESLİMAT! +1000", "DELIVERY! +1000", "GELIEFERT! +1000", "تم التسليم! +1000"), "#10B981");
        if (audio) audio.playUi("combo");
        if ((state.gameMode === "campaign" || state.gameMode === "delivery") && state.deliveriesDone >= state.deliveriesGoal) {
          state.mode = "victory";
          if (audio) audio.setPaused(true);
          return;
        }
        if (state.gameMode === "delivery") {
          state.timeLeft += 28;
        }
        pickNextDeliveryTarget();
      }
    }

    if (state.timeLeft > 0) {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        if ((state.gameMode === "campaign" && activeChap && (activeChap.mode === "survival" || activeChap.mode === "dawn")) || state.gameMode === "timed_escape") {
          state.mode = "victory";
        } else {
          state.mode = "busted";
        }
        if (audio) audio.setPaused(true);
      }
    }
  }

  function cycleCameraMode() {
    const order = ["chase", "hood", "sky", "cockpit"];
    const next = order[(order.indexOf(state.cameraMode) + 1) % order.length];
    state.cameraMode = next;
    const label = next === "hood"
      ? L("KAPUT KAMERASI", "HOOD CAM", "HAUBEN-KAMERA", "منظور الغطاء")
      : (next === "sky"
        ? L("GENİŞ TAKİP KAMERASI", "WIDE CHASE CAM", "WEITE KAMERA", "كاميرا واسعة")
        : (next === "cockpit"
          ? L("ARAÇ İÇİ KOKPİT", "COCKPIT VIEW", "COCKPIT-ANSICHT", "منظور المقصورة")
          : L("TAKİP KAMERASI", "CHASE CAM", "VERFOLGUNGSKAMERA", "كاميرا المطاردة")));
    setSubtitle(`${L("Kamera", "Camera", "Kamera", "الكاميرا")}: ${label}`, 1.6);
    if (audio) audio.playUi("click");
  }

  function setRearView(active) {
    state.rearView = !!active;
  }

  function flashHeadlights() {
    if (state.mode !== "playing" && state.mode !== "calibration") return;
    state.headlightFlash = 0.55;
    if (audio && audio.playHorn) audio.playHorn(true);
    const p = state.player;
    const fx = Math.sin(p.angle), fz = Math.cos(p.angle);
    const rx = Math.cos(p.angle), rz = -Math.sin(p.angle);
    let clearedCount = 0;
    for (let i = 0; i < state.civilians.length; i++) {
      const c = state.civilians[i];
      if (c.kind === "tram" || (c.yieldTimer || 0) > 0) continue;
      const dx = c.x - p.x, dz = c.z - p.z;
      const fwdD = dx * fx + dz * fz;
      const latD = dx * rx + dz * rz;
      if (fwdD > 4.0 && fwdD < 44.0 && Math.abs(latD) < 2.9) {
        c.hazardTimer = 2.2;
        c.yieldTimer = 1.5;
        c.yieldDir = latD >= 0 ? 1 : -1;
        clearedCount++;
      }
    }
    if (clearedCount > 0) {
      state.score += 35 * clearedCount;
      addPopup(L("SELLEKTÖR! YOL AÇILDI +35", "HIGH-BEAM PASS! +35", "LICHTHUPE! +35", "إشارة ضوئية! +35"), "#FFEA00");
    }
  }

  function setBrandSafe(v) {
    state.brandSafe = !!v;
  }

  function shiftGearUp() {
    const p = state.player;
    const g = p.gear || "N";
    if (g === "R") { p.gear = "N"; p.shiftCooldown = 0.20; }
    else if (g === "N") { p.gear = "D1"; p.shiftCooldown = 0.20; }
    else if (g.startsWith("D")) {
      const n = Math.min(5, (parseInt(g.slice(1), 10) || 1) + 1);
      if (n !== parseInt(g.slice(1), 10)) {
        p.gear = "D" + n;
        p.shiftTimer = 0.14;
        p.shiftKind = "up";
        p.shiftCooldown = 0.20;
        if (p.speedKmh > 25) emitBackfireBurst(p, 0.78, 1, false, true);
      }
    }
    if (audio && audio.playUi) audio.playUi("click");
    return p.gear;
  }

  function shiftGearDown() {
    const p = state.player;
    const g = p.gear || "N";
    if (g === "D1") {
      if (p.speedKmh < 8) p.gear = "N";
      else { p.rpm = Math.min(1.0, (p.rpm || 0.5) + 0.22); }
    } else if (g === "N" && p.speedKmh < 6) {
      p.gear = "R";
    } else if (g.startsWith("D")) {
      const n = Math.max(1, (parseInt(g.slice(1), 10) || 1) - 1);
      if (n !== parseInt(g.slice(1), 10)) {
        p.gear = "D" + n;
        p.shiftTimer = 0.16;
        p.shiftKind = "down";
        p.rpm = Math.min(1.04, (p.rpm || 0.5) + 0.28);
        p.shiftCooldown = 0.20;
        if (p.speedKmh > 18) emitBackfireBurst(p, 1.05, 3, true, true);
      }
    }
    if (audio && audio.playUi) audio.playUi("click");
    return p.gear;
  }

  function setDynamicCycle(enabled) {
    state.dynamicCycle = !!enabled;
  }

  const PHOTO_PRESETS = {
    hero_low:     { yaw: 0.54, pitch: 0.10, dist: 5.8, panY: 0.0 },
    rear_34:      { yaw: 2.58, pitch: 0.18, dist: 6.4, panY: 0.0 },
    top_orbit:    { yaw: 0.35, pitch: 0.78, dist: 10.5, panY: 0.0 },
    wheel_detail: { yaw: 1.28, pitch: 0.02, dist: 3.4, panY: -0.25 },
    wide_cinema:  { yaw: 0.85, pitch: 0.22, dist: 12.2, panY: 0.2 }
  };

  function setPhotoMode(active) {
    state.photoMode = !!active;
    if (state.photoMode) {
      const p = PHOTO_PRESETS[state.photoCam.preset] || PHOTO_PRESETS.hero_low;
      state.photoCam = { preset: state.photoCam.preset || "hero_low", yaw: p.yaw, pitch: p.pitch, dist: p.dist, panY: p.panY };
    }
    if (audio && audio.setPaused) audio.setPaused(state.photoMode);
    return state.photoMode;
  }

  function setPhotoOptions(opts) {
    if (!opts || typeof opts !== "object") return;
    if (opts.preset && PHOTO_PRESETS[opts.preset]) {
      const pr = PHOTO_PRESETS[opts.preset];
      state.photoCam = { preset: opts.preset, yaw: pr.yaw, pitch: pr.pitch, dist: pr.dist, panY: pr.panY };
    }
    if (typeof opts.filter === "string") state.photoFilter = opts.filter;
    if (typeof opts.brightness === "number" && Number.isFinite(opts.brightness)) {
      state.photoBrightness = M.clamp(opts.brightness, 0.70, 1.45);
    }
    if (typeof opts.vignette === "number" && Number.isFinite(opts.vignette)) {
      state.photoVignette = M.clamp(opts.vignette, 0.0, 0.90);
    }
    if (typeof opts.dist === "number" && Number.isFinite(opts.dist)) {
      state.photoCam.dist = M.clamp(opts.dist, 2.8, 16.0);
    }
  }

  function orbitPhotoCam(dyaw, dpitch, dzoom = 0) {
    state.photoCam.yaw = (state.photoCam.yaw || 0) + (dyaw || 0);
    state.photoCam.pitch = M.clamp((state.photoCam.pitch || 0.14) + (dpitch || 0), -0.08, 1.25);
    state.photoCam.dist = M.clamp((state.photoCam.dist || 6.4) + (dzoom || 0), 2.8, 16.0);
  }

  function applyAiAcousticProfile(profile) {
    if (!profile || typeof profile !== "object") return;
    if (typeof profile.flameLenMul === "number" && Number.isFinite(profile.flameLenMul)) {
      state.aiFlameLenMul = M.clamp(profile.flameLenMul, 0.75, 2.25);
    }
    state.aiSoundName = String(profile.displayName || "AI Custom");
    if (audio && audio.applyAiAcousticProfile) audio.applyAiAcousticProfile(profile);
  }

  function clearAiAcousticProfile() {
    state.aiFlameLenMul = null;
    state.aiSoundName = "";
    if (audio && audio.clearAiAcousticProfile) audio.clearAiAcousticProfile();
  }

  function previewExhaustShow() {
    if (audio && audio.previewExhaustShow) audio.previewExhaustShow();
    // Fire dramatic backfire flame burst in the live 3D garage / menu preview too!
    const p = state.player;
    if (p) {
      emitBackfireBurst(p, 1.05, 3, true, false);
      setTimeout(() => {
        emitBackfireBurst(p, 1.35, 5, true, false);
      }, 420);
      setTimeout(() => {
        emitBackfireBurst(p, 1.15, 4, false, false);
      }, 640);
    }
  }

  return {
    CHAPTERS, state, calSettings, init, setWorld, initMenuChase, bindInput, setHybridControls, setClassicControls, resetControls,
    updateCalibration, updateCustom, startRun, step, cycleCameraMode, setRearView, flashHeadlights,
    shiftGearUp, shiftGearDown, setDynamicCycle, setPhotoMode, setPhotoOptions, orbitPhotoCam,
    applyAiAcousticProfile, clearAiAcousticProfile, previewExhaustShow,
    setBrandSafe, setLanguage, getBridgeElevation
  };
})();
