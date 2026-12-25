// Google Maps Night-Navigation Style Circular Radar Mini-Map
window.MiniMapRadar = (() => {
  let canvas = null;
  let ctx = null;
  let visible = false;
  const trail = [];
  const MAX_TRAIL = 48;

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas ? canvas.getContext("2d") : null;
  }

  function setVisible(v) {
    visible = v;
    if (canvas) {
      canvas.style.display = v ? "block" : "none";
    }
  }

  function render(state, world) {
    if (!visible || !ctx || !canvas || !world) return;
    const w = canvas.width;
    const h = canvas.height;
    const r = w * 0.5;
    const px = state.player.x;
    const pz = state.player.z;
    const heading = state.player.angle;
    const zoom = 0.42; // pixels per meter (shows bridges & opposite shore clearly!)
    const now = performance.now() * 0.001;
    const activeTarget = state.passengerTarget || state.deliveryTarget;

    ctx.clearRect(0, 0, w, h);
    ctx.save();

    // Circular radar mask
    ctx.beginPath();
    ctx.arc(r, r, r - 3, 0, Math.PI * 2);
    ctx.clip();

    // Track fading player path breadcrumb history (highlights drifts in amber/cyan!)
    if (state.mode === "playing") {
      const last = trail.length > 0 ? trail[trail.length - 1] : null;
      if (!last || Math.hypot(px - last.x, pz - last.z) > 2.6) {
        trail.push({ x: px, z: pz, drift: Math.abs(state.driftAngleDeg || 0) >= 12 });
        if (trail.length > MAX_TRAIL) trail.shift();
      }
    } else if (trail.length > 0) {
      trail.length = 0;
    }

    // Adaptive Google Maps Navigation background (smoothly follows dynamicDaylight)
    const daylight = (state.dynamicCycle && state.mode === "playing" && typeof state.dynamicDaylight === "number")
      ? state.dynamicDaylight
      : (state.weather === "day_sunny" ? 1.0 : (state.weather === "sunset" ? 0.5 : 0.0));
    const isDay = daylight > 0.65;
    const isSunset = !isDay && daylight > 0.25;
    const bgGrad = ctx.createRadialGradient(r, r, 6, r, r, r);
    bgGrad.addColorStop(0, isDay ? "#EAEFF5" : (isSunset ? "#251832" : "#101E3A"));
    bgGrad.addColorStop(1, isDay ? "#CFD9E6" : (isSunset ? "#120B1C" : "#070E20"));
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle nav grid rings
    ctx.strokeStyle = isDay ? "rgba(30, 80, 140, 0.16)" : "rgba(45, 90, 160, 0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(r, r, r * 0.45, 0, Math.PI * 2);
    ctx.arc(r, r, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    // Rotate world around player heading (heading-up navigation!)
    ctx.translate(r, r);
    ctx.rotate(heading);

    // Bosphorus / İzmir Bay / Water Channels on Radar
    if (world.waterZones && world.waterZones.length > 0) {
      ctx.fillStyle = isDay ? "rgba(42, 144, 214, 0.88)" : "rgba(8, 76, 134, 0.80)";
      for (let i = 0; i < world.waterZones.length; i++) {
        const wz = world.waterZones[i];
        const x1 = (wz.minX - px) * zoom;
        const z1 = (wz.minZ - pz) * zoom;
        ctx.fillRect(x1, z1, (wz.maxX - wz.minX) * zoom, (wz.maxZ - wz.minZ) * zoom);
      }
    }

    // City Outer Boundary Border on Radar
    if (world.bounds) {
      const b = world.bounds;
      ctx.strokeStyle = "rgba(255, 82, 82, 0.65)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect((b.minX - px) * zoom, (b.minZ - pz) * zoom, (b.maxX - b.minX) * zoom, (b.maxZ - b.minZ) * zoom);
      ctx.setLineDash([]);
    }

    // Subdued Buildings so streets and intersections stand out cleanly
    ctx.fillStyle = isDay ? "rgba(148, 163, 184, 0.52)" : "rgba(26, 44, 78, 0.50)";
    for (let i = 0; i < world.buildings.length; i++) {
      const b = world.buildings[i];
      const dx = (b.cx - px) * zoom;
      const dz = (b.cz - pz) * zoom;
      if (Math.abs(dx) > r * 1.4 || Math.abs(dz) > r * 1.4) continue;
      ctx.fillRect(dx - b.w * zoom * 0.5, dz - b.d * zoom * 0.5, b.w * zoom, b.d * zoom);
    }

    // Helper to trace road polyline
    const traceRoad = (rd) => {
      ctx.beginPath();
      for (let j = 0; j < rd.points.length; j++) {
        const pt = rd.points[j];
        const rx = (pt[0] - px) * zoom;
        const rz = (pt[1] - pz) * zoom;
        if (j === 0) ctx.moveTo(rx, rz);
        else ctx.lineTo(rx, rz);
      }
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    };

    // Pass 1 & 2: Non-bridge roads with high-contrast outer casing + crisp core
    for (let i = 0; i < world.roads.length; i++) {
      const rd = world.roads[i];
      if (rd.bridge) continue;
      const coreW = rd.highway === "primary" ? 6.4 : 4.2;

      traceRoad(rd);
      ctx.strokeStyle = isDay ? "rgba(8, 14, 28, 0.82)" : "rgba(4, 9, 22, 0.92)";
      ctx.lineWidth = coreW + 3.2;
      ctx.stroke();

      ctx.strokeStyle = isDay
        ? (rd.highway === "primary" ? "#F59E0B" : "#FFFFFF")
        : (rd.highway === "primary" ? "#3B6EC2" : "#254782");
      ctx.lineWidth = coreW;
      ctx.stroke();

      // Highlight tramway lines in cyan-dashed style
      if (rd.tramway) {
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = isDay ? "rgba(14, 116, 144, 0.72)" : "rgba(0, 229, 255, 0.55)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Pass 3: Bosphorus Bridges drawn ON TOP of water & shore avenues in glowing cyan
    for (let i = 0; i < world.roads.length; i++) {
      const rd = world.roads[i];
      if (!rd.bridge) continue;
      traceRoad(rd);
      ctx.strokeStyle = "rgba(4, 9, 22, 0.95)";
      ctx.lineWidth = 10.5;
      ctx.stroke();

      ctx.strokeStyle = "#00E5FF";
      ctx.lineWidth = 7.2;
      ctx.stroke();

      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Fading Player Drift & Pursuit Breadcrumb Trail
    if (trail.length > 1) {
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1];
        const b = trail[i];
        const frac = i / trail.length;
        ctx.strokeStyle = b.drift
          ? `rgba(255, 159, 28, ${(frac * 0.82).toFixed(2)})`
          : `rgba(0, 229, 255, ${(frac * 0.48).toFixed(2)})`;
        ctx.lineWidth = b.drift ? 2.6 : 1.7;
        ctx.beginPath();
        ctx.moveTo((a.x - px) * zoom, (a.z - pz) * zoom);
        ctx.lineTo((b.x - px) * zoom, (b.z - pz) * zoom);
        ctx.stroke();
      }
    }

    // Dashed GPS Guide Line toward active Delivery / Passenger target
    if (activeTarget) {
      const gx = (activeTarget.x - px) * zoom;
      const gz = (activeTarget.z - pz) * zoom;
      const gDist = Math.hypot(gx, gz);
      if (gDist > 8) {
        const clampedG = Math.min(gDist, r - 12);
        const gAng = Math.atan2(gz, gx);
        ctx.save();
        ctx.strokeStyle = state.passengerTarget
          ? (state.passengerState === "pickup" ? "rgba(0, 229, 255, 0.72)" : "rgba(255, 159, 28, 0.72)")
          : "rgba(16, 185, 129, 0.72)";
        ctx.lineWidth = 2.0;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(gAng) * clampedG, Math.sin(gAng) * clampedG);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    // Delivery / Escape / Passenger Waypoint
    if (state.deliveryTarget) {
      const tx = (state.deliveryTarget.x - px) * zoom;
      const tz = (state.deliveryTarget.z - pz) * zoom;
      const dist = Math.hypot(tx, tz);
      const clampedDist = Math.min(dist, r - 12);
      const ang = Math.atan2(tz, tx);
      const wx = Math.cos(ang) * clampedDist;
      const wz = Math.sin(ang) * clampedDist;

      ctx.fillStyle = "#10B981";
      ctx.beginPath();
      ctx.arc(wx, wz, 5.5 + Math.sin(now * 6) * 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    if (state.passengerTarget) {
      const tx = (state.passengerTarget.x - px) * zoom;
      const tz = (state.passengerTarget.z - pz) * zoom;
      const dist = Math.hypot(tx, tz);
      const clampedDist = Math.min(dist, r - 12);
      const ang = Math.atan2(tz, tx);
      const wx = Math.cos(ang) * clampedDist;
      const wz = Math.sin(ang) * clampedDist;

      ctx.fillStyle = state.passengerState === "pickup" ? "#00E5FF" : "#FF9F1C";
      ctx.beginPath();
      ctx.arc(wx, wz, 6.0 + Math.sin(now * 6) * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // City Landmarks & Piers on Radar
    if (world.landmarks) {
      for (let i = 0; i < world.landmarks.length; i++) {
        const lm = world.landmarks[i];
        if (lm.type === "roundabout") continue;
        const lx = (lm.x - px) * zoom;
        const lz = (lm.z - pz) * zoom;
        if (lx * lx + lz * lz > r * r) continue;
        ctx.fillStyle = lm.type === "park" ? "rgba(16, 185, 129, 0.72)" : (lm.type === "pier" ? "#38BDF8" : "#F59E0B");
        ctx.beginPath();
        ctx.arc(lx, lz, lm.type === "park" ? 5.5 : 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Street Surprises, Drift Gates, Oto Yıkama & EDS Speed Traps icons
    for (let i = 0; i < state.surprises.length; i++) {
      const s = state.surprises[i];
      if (!s.active) continue;
      const sx = (s.x - px) * zoom;
      const sz = (s.z - pz) * zoom;
      if (sx * sx + sz * sz > r * r) continue;
      if (s.kind === "carwash") {
        ctx.fillStyle = "#00E5FF";
        ctx.beginPath();
        ctx.arc(sx, sz, 5.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#10B981";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "#061029";
        ctx.font = "bold 7px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("Y", sx, sz + 0.4);
      } else if (s.kind === "driftzone") {
        ctx.save();
        ctx.translate(sx, sz);
        ctx.rotate(Math.PI * 0.25);
        ctx.fillStyle = "#FF9F1C";
        ctx.fillRect(-3.6, -3.6, 7.2, 7.2);
        ctx.strokeStyle = "#00E5FF";
        ctx.lineWidth = 1.4;
        ctx.strokeRect(-3.6, -3.6, 7.2, 7.2);
        ctx.restore();
      } else if (s.kind === "speedtrap") {
        ctx.strokeStyle = "#00E5FF";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sx, sz, 4.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(sx, sz, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = s.beneficial ? "#00E5FF" : "#FF9F1C";
        ctx.beginPath();
        ctx.arc(sx, sz, 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Tactical Police Roadblocks (Cone Checkpoints, Barricades & Spike Strips)
    if (state.roadblocks) {
      const spikeBlink = Math.sin(now * 16) > 0;
      for (let i = 0; i < state.roadblocks.length; i++) {
        const rb = state.roadblocks[i];
        if (!rb.active) continue;
        const bx = (rb.x - px) * zoom;
        const bz = (rb.z - pz) * zoom;
        if (bx * bx + bz * bz > r * r) continue;
        ctx.save();
        ctx.translate(bx, bz);
        ctx.rotate(-rb.angle);
        if (rb.kind === "cones") {
          ctx.fillStyle = "#FF8C1A";
          for (let k = -6; k <= 6; k += 4) {
            ctx.beginPath();
            ctx.arc(k, 0, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.fillStyle = "#FF2A54";
          ctx.fillRect(-7, -2.2, 14, 4.4);
          ctx.fillStyle = "#00E5FF";
          const gx = (rb.gapOff || 0) * zoom;
          ctx.fillRect(gx - 2, -2.2, 4, 4.4);
          if (rb.hasSpikes && !rb.spikeTriggered) {
            ctx.fillStyle = spikeBlink ? "#FFEA00" : "#FFFFFF";
            for (let t = -5; t <= 5; t += 2.5) {
              ctx.beginPath();
              ctx.moveTo(t - 1.1, 2.5);
              ctx.lineTo(t, -2.8);
              ctx.lineTo(t + 1.1, 2.5);
              ctx.closePath();
              ctx.fill();
            }
          }
        }
        ctx.restore();
      }
    }

    // Police blinking red-blue dots + tactical ring when executing ambush/encircle/pincer
    const sirenFlash = Math.sin(now * 14) > 0;
    const tactic = (state.pursuitIntel && state.pursuitIntel.tactic) || "patrol";
    const isTactical = tactic === "encircle" || tactic === "ambush" || tactic === "pincer";
    for (let i = 0; i < state.police.length; i++) {
      const cop = state.police[i];
      if (cop.wrecked > 0) continue;
      const cx = (cop.x - px) * zoom;
      const cz = (cop.z - pz) * zoom;
      const d = Math.hypot(cx, cz);
      const clampedD = Math.min(d, r - 9);
      const ang = Math.atan2(cz, cx);
      const mx = Math.cos(ang) * clampedD;
      const mz = Math.sin(ang) * clampedD;

      if (isTactical && d < r - 8) {
        const ringR = 6.5 + (Math.sin(now * 7 + i) * 0.5 + 0.5) * 4.5;
        ctx.strokeStyle = tactic === "ambush" ? "rgba(255, 159, 28, 0.78)" : "rgba(255, 42, 84, 0.72)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(mx, mz, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = sirenFlash ? "#FF2A54" : "#2979FF";
      ctx.beginPath();
      ctx.arc(mx, mz, d > r - 10 ? 3.5 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(mx, mz, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Player navigation chevron + directional headlight / vision cone in center
    ctx.save();
    ctx.translate(r, r);
    const coneLen = 28 + Math.min(20, (state.player.speedKmh || 0) * 0.12);
    const coneGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, coneLen);
    coneGrad.addColorStop(0, "rgba(0, 229, 255, 0.36)");
    coneGrad.addColorStop(1, "rgba(0, 229, 255, 0.0)");
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, coneLen, -Math.PI * 0.5 - 0.38, -Math.PI * 0.5 + 0.38);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(0, 229, 255, 0.28)";
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#061029";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Outer navigation ring + North indicator
    ctx.save();
    ctx.strokeStyle = state.pinDown > 0.15 ? "#FF2A54" : "#2D5A9E";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(r, r, r - 2.5, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating North 'K' (Kuzey) marker on rim
    const northAng = -Math.PI / 2 + heading;
    const nx = r + Math.cos(northAng) * (r - 9);
    const ny = r + Math.sin(northAng) * (r - 9);
    ctx.fillStyle = "#FF2A54";
    ctx.beginPath();
    ctx.arc(nx, ny, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 8px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const northTxt = state.lang === "tr" ? "K" : (state.lang === "ar" ? "ش" : "N");
    ctx.fillText(northTxt, nx, ny + 0.5);
    ctx.restore();

    // Upright distance badge to active waypoint inside bottom edge of radar
    if (activeTarget) {
      const distMeters = Math.round(Math.hypot(activeTarget.x - px, activeTarget.z - pz));
      const label = distMeters + "m";
      ctx.save();
      ctx.font = "bold 9px sans-serif";
      const tw = Math.max(28, ctx.measureText(label).width + 10);
      const bx = r - tw * 0.5;
      const by = h - 20;
      ctx.fillStyle = "rgba(6, 16, 41, 0.88)";
      ctx.beginPath();
      if (typeof ctx.roundRect === "function") {
        ctx.roundRect(bx, by, tw, 13, 6.5);
      } else {
        ctx.rect(bx, by, tw, 13);
      }
      ctx.fill();
      ctx.strokeStyle = state.passengerTarget
        ? (state.passengerState === "pickup" ? "#00E5FF" : "#FF9F1C")
        : "#10B981";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, r, by + 6.8);
      ctx.restore();
    }
  }

  return { init, setVisible, render };
})();
