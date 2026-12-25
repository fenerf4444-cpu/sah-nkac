class SahinProceduralAudio {
  constructor() {
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = this.ctx.createDynamicsCompressor();
    this.master.connect(this.ctx.destination);
    this.setupEngine();
    this.setupSiren();
  }

  setupEngine() {
    // Karbüratörlü Tofaş Motoru: Testere + Kare + Alt-oktav osilatörleri
    this.osc1 = this.ctx.createOscillator();
    this.osc2 = this.ctx.createOscillator();
    this.osc1.type = 'sawtooth';
    this.osc2.type = 'square';

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 280;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.18;

    this.osc1.connect(this.engineFilter);
    this.osc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.master);

    this.osc1.start();
    this.osc2.start();
  }

  // Her karede RPM (900 - 6500) ve gaz durumuna göre güncellenir
  updateEngine(rpm, throttle, isNos) {
    const now = this.ctx.currentTime;
    const baseFreq = (rpm / 60) * 2.0; // 4 silindir ateşleme frekansı
    this.osc1.frequency.setTargetAtTime(baseFreq, now, 0.03);
    this.osc2.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.03);
    const cutoff = 180 + (rpm / 6500) * (throttle ? 1400 : 600) + (isNos ? 900 : 0);
    this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.04);
  }

  // NOS Sonrası Egzoz Kesme Patlaması ("Pat-Pat")
  triggerExhaustPop() {
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.12;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 320;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

    noise.connect(filter); filter.connect(gain); gain.connect(this.master);
    noise.start(now);
  }

  // Klasik Türk Polis Ekibi "Dii-Duu" Sireni (Seviye 1)
  setupSiren() {
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'triangle';
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0.0; // Yakınlık ve aranma seviyesine göre açılır
    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.master);
    this.sirenOsc.start();
  }

  updateSiren(timeSec, closestPoliceDist, wantedLevel) {
    const now = this.ctx.currentTime;
    if (wantedLevel === 0 || closestPoliceDist > 80) {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.1);
      return;
    }
    const vol = Math.max(0, 1 - closestPoliceDist / 80) * 0.14;
    this.sirenGain.gain.setTargetAtTime(vol, now, 0.05);
    // L1: Klasik iki tonlu Dii-Duu (670Hz <-> 510Hz, 0.5sn periyot)
    const freq = wantedLevel === 1
      ? (Math.floor(timeSec * 2) % 2 === 0 ? 670 : 510)
      : 600 + Math.sin(timeSec * 8) * 220; // L2/L3 hızlı Yelp
    this.sirenOsc.frequency.setTargetAtTime(freq, now, 0.015);
  }

  // Polis Telsizi Bandpass Filtre Zinciri (400Hz - 3400Hz + PTT Tıkı)
  createRadioFilterChain() {
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 400;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 3400;
    hp.connect(lp); lp.connect(this.master);
    return hp;
  }
}