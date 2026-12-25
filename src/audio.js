/* Motor, lastik, rüzgâr, siren ve çarpma sesleri tarayıcıda üretilir; radyo internetten canlı çalar. */
let ac, master, sfxBus, noiseBuf, eng, sqk, wind, siren, heli;
export const settings = { music: 0.7, sfx: 0.85, voice: true };

export function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
  master = gain(0.9, comp); sfxBus = gain(settings.sfx, master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  eng = { g: gain(0, sfxBus), f: ac.createBiquadFilter(), o: [] };
  eng.f.type = 'lowpass'; eng.f.Q.value = 3; eng.f.connect(eng.g);
  const shaper = ac.createWaveShaper(); shaper.curve = curve(8); shaper.connect(eng.f);
  for (const [type, mul, vol] of [['sawtooth', 1, 0.3], ['square', 0.5, 0.26], ['sawtooth', 1.505, 0.12], ['triangle', 2.01, 0.1]]) {
    const o = ac.createOscillator(); o.type = type; const g = gain(vol, shaper); o.connect(g); o.start(); eng.o.push({ o, mul });
  }
  const loop = (type, freq, q) => { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = gain(0, sfxBus); s.connect(f); f.connect(g); s.start(); return { g, f }; };
  sqk = loop('bandpass', 1350, 7); wind = loop('lowpass', 500, 0.5); heli = loop('lowpass', 140, 1);
  const lfo = ac.createOscillator(); lfo.type = 'sawtooth'; lfo.frequency.value = 17; const la = ac.createGain(); la.gain.value = 0; lfo.connect(la); la.connect(heli.g.gain); lfo.start(); heli.am = la;
  siren = { g: gain(0, sfxBus), o: ac.createOscillator() };
  siren.o.type = 'square'; const sf = ac.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 2200; siren.o.connect(sf); sf.connect(siren.g); siren.o.start();
  radio.start();
}
function gain(v, to) { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }
function curve(k) { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } return c; }
const set = (p, v, t = 0.04) => p.setTargetAtTime(v, ac.currentTime, t);

export function setVolumes() { if (!ac) return; set(sfxBus.gain, settings.sfx); radio.volume(); }
export function engine(rpm, throttle, speed, slip, boost, copDist, heliOn, t) {
  if (!ac) return;
  const f = 34 + rpm * 128 + (boost ? 14 : 0);
  for (const { o, mul } of eng.o) set(o.frequency, f * mul, 0.025);
  set(eng.f.frequency, 260 + rpm * 1500 + throttle * 900);
  set(eng.g.gain, 0.07 + throttle * 0.11 + rpm * 0.05);
  set(sqk.g.gain, Math.min(0.2, Math.max(0, slip - 3) * 0.022)); set(sqk.f.frequency, 1100 + slip * 25);
  set(wind.g.gain, Math.min(0.32, (speed / 60) ** 2 * 0.32) + (boost ? 0.15 : 0)); set(wind.f.frequency, 350 + speed * 16 + (boost ? 900 : 0));
  set(siren.g.gain, copDist < 200 ? 0.075 * (1 - copDist / 200) ** 1.5 : 0, 0.1);
  siren.o.frequency.setTargetAtTime(Math.sin(t * 3.6) > 0 ? 960 : 720, ac.currentTime, 0.07);
  set(heli.g.gain, heliOn ? 0.18 : 0); set(heli.am.gain, heliOn ? 0.16 : 0);
}
export function quiet() { if (!ac) return; for (const g of [eng.g, sqk.g, wind.g, siren.g, heli.g]) set(g.gain, 0, 0.1); set(heli.am.gain, 0); }

function tone(f, t, dur, vol, type = 'square', to = sfxBus, f2) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(to); o.start(t); o.stop(t + dur + 0.02);
}
function noise(t, dur, vol, type, freq, to = sfxBus, q = 1) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(to); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
export function sfx(name, k = 1) {
  if (!ac) return; const t = ac.currentTime;
  if (name === 'crash') { noise(t, 0.35, Math.min(0.9, k / 18), 'lowpass', 900, sfxBus); tone(90, t, 0.25, Math.min(0.6, k / 25), 'sine', sfxBus, 40); noise(t + 0.02, 0.18, Math.min(0.35, k / 40), 'highpass', 3500, sfxBus); }
  else if (name === 'horn') { tone(349, t, 0.45, 0.16, 'sawtooth', sfxBus); tone(440, t, 0.45, 0.16, 'sawtooth', sfxBus); }
  else if (name === 'miss') { noise(t, 0.28, 0.3, 'bandpass', 900, sfxBus, 2); tone(700, t, 0.12, 0.08, 'sine', sfxBus, 1400); }
  else if (name === 'coin') { tone(988, t, 0.09, 0.12, 'square', sfxBus); tone(1319, t + 0.08, 0.2, 0.12, 'square', sfxBus); }
  else if (name === 'ui') tone(720, t, 0.06, 0.07, 'triangle', sfxBus, 1000);
  else if (name === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.12, 0.4, 0.14, 'triangle', sfxBus));
  else if (name === 'lose') [392, 330, 262, 196].forEach((f, i) => tone(f, t + i * 0.18, 0.4, 0.14, 'sawtooth', sfxBus));
  else if (name === 'radio') { noise(t, 0.09, 0.2, 'bandpass', 2400, sfxBus, 3); tone(1700, t + 0.09, 0.05, 0.08, 'square', sfxBus); }
  else if (name === 'tune') { noise(t, 0.35, 0.22, 'bandpass', 1500, sfxBus, 0.8); tone(1200, t, 0.3, 0.04, 'sine', sfxBus, 320); }
  else if (name === 'shift') { noise(t, 0.07, 0.16, 'lowpass', 700, sfxBus); tone(120, t, 0.08, 0.14, 'square', sfxBus, 60); }
  else if (name === 'nitro') noise(t, 0.6, 0.3, 'highpass', 1800, sfxBus);
}

/* ---------- konuşma ---------- */
export function speak(text, who = 'deniz') {
  if (!settings.voice || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(text); u.lang = 'tr-TR';
  const v = speechSynthesis.getVoices().find(v => v.lang.startsWith('tr')); if (v) u.voice = v; else return;
  u.pitch = { deniz: 1.15, elif: 1.25, rifat: 0.7, demirkan: 0.55, telsiz: 0.85 }[who] ?? 1; u.rate = who === 'telsiz' ? 1.2 : 1.05; u.volume = settings.sfx;
  duck(true); u.onend = u.onerror = () => duck(false); speechSynthesis.cancel(); speechSynthesis.speak(u);
}
export function hush() { window.speechSynthesis?.cancel(); duck(false); }
function duck(on) { radio.ducked = on ? 0.3 : 1; radio.volume(); }

/* ---------- radyo: internetten gerçek Türk radyoları ----------
   Yayın adresleri zamanla değiştiği için açılışta açık radyo dizininden (radio-browser.info) alınır. */
export const STATIONS = [
  { name: 'Power Türk', tag: 'Türkçe pop', color: '#ff3d5e', find: ['powerturk', 'powertürk'] },
  { name: 'Kral FM', tag: 'Türkçe hit', color: '#ffb23d', find: ['kralfm'] },
  { name: 'Slow Türk', tag: 'Slow', color: '#b06bff', find: ['slowturk', 'slowtürk'] },
  { name: 'Number1 Türk', tag: 'Pop', color: '#35c9a5', find: ['number1turk', 'number1türk', 'numberoneturk'] },
  { name: 'Metro FM', tag: 'Yabancı hit', color: '#4da3ff', find: ['metrofm'] },
  { name: 'Radyo D', tag: 'Karışık', color: '#ff8a3d', find: ['radyod'] },
  { name: 'Joy Türk', tag: 'Akustik ve pop', color: '#ff6fb5', find: ['joyturk', 'joytürk'] },
  { name: 'TRT FM', tag: 'Devlet radyosu', color: '#e8504a', find: ['trtfm'] },
  { name: 'TRT Türkü', tag: 'Halk müziği', color: '#c9a24e', find: ['trtturku', 'trttürkü'] },
  { name: 'Alem FM', tag: 'Türkçe pop', color: '#7ee07e', find: ['alemfm'] },
];
const DIRS = ['de1', 'de2', 'fi1', 'all'].map(h => `https://${h}.api.radio-browser.info/json/stations/search?countrycode=TR&is_https=true&hidebroken=true&order=clickcount&reverse=true&limit=600`);
const key = n => n.toLocaleLowerCase('tr').replace(/[^a-z0-9çğıöşü]/g, '').replace(/ı/g, 'i');
let listing, player, failed = 0;
async function directory() {
  for (const url of DIRS) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout?.(7000) });
      if (!r.ok) continue;
      const list = (await r.json()).filter(x => !x.hls && /^https:/.test(x.url_resolved));
      STATIONS.forEach(st => {
        const want = st.find.map(key), hits = list.filter(x => want.some(w => key(x.name).includes(w)));
        hits.sort((a, b) => want.includes(key(b.name)) - want.includes(key(a.name)));
        st.urls = hits.slice(0, 4).map(x => x.url_resolved);
      });
      return true;
    } catch { /* sıradaki sunucu */ }
  }
  listing = null; return false;
}
export const radio = {
  i: 0, on: true, smart: true, user: 0, info: 'Bağlanıyor…', listeners: [], ducked: 1, low: 1, chase: false, chat: 0,
  get station() { return STATIONS[this.i]; },
  get title() { return this.on ? this.info : 'Kapalı'; },
  emit() { this.listeners.forEach(f => f()); },
  start() {
    player = new Audio(); player.preload = 'none';
    player.onplaying = () => { failed = 0; this.info = 'Canlı yayın'; this.emit(); };
    player.onwaiting = () => { this.info = 'Yükleniyor…'; this.emit(); };
    player.onerror = () => this.fail();
    setInterval(() => this.tick(), 500);
    this.open();
  },
  volume() { if (player) player.volume = Math.max(0, Math.min(1, settings.music * this.ducked * this.low)); },
  async open() {
    if (!player) return;
    const want = this.i;
    clearTimeout(this.timer); player.pause();
    if (!this.on) return;
    this.info = 'Bağlanıyor…'; this.emit();
    const ok = await (listing ||= directory());
    if (want !== this.i || !this.on) return;
    if (!ok) { this.info = 'İnternet yok: radyo listesi alınamadı'; this.emit(); return; }
    this.at = 0; this.load();
  },
  load() {
    const url = this.station.urls?.[this.at];
    if (!url) return this.next();
    player.src = url; this.volume();
    player.play().catch(e => { if (e.name === 'NotAllowedError') { this.info = 'Başlatmak için dokun'; this.blocked = true; this.emit(); } });
    clearTimeout(this.timer); this.timer = setTimeout(() => { if (this.on && player.readyState < 3 && !this.blocked) this.fail(); }, 12000);
  },
  fail() { if (!this.on || !player.getAttribute('src')) return; this.at++; this.load(); },
  next() {
    if (++failed >= STATIONS.length) { this.info = 'Yayınlara ulaşılamıyor'; this.emit(); return; }
    this.tune(this.i + 1, false);
  },
  resume() { if (this.blocked) { this.blocked = false; this.load(); } },
  tune(i, byUser = true) {
    this.i = (i + STATIONS.length) % STATIONS.length; this.on = true;
    if (byUser) { this.user = this.i; failed = 0; }
    sfx('tune'); this.emit(); this.open();
  },
  toggle() { this.on = !this.on; failed = 0; sfx('tune'); this.open(); this.emit(); },
  /* akıllı mod: kovalamacada müzik biraz kısılır, araya polis telsizi karışır */
  context(wanted) {
    const chase = this.smart && this.on && wanted >= 2;
    if (chase === this.chase) return null;
    this.chase = chase; this.low = chase ? 0.65 : 1; this.volume();
    return chase ? 'chase' : 'calm';
  },
  muffle(on) { this.low = on ? 0.35 : this.chase ? 0.65 : 1; this.volume(); },
  tick() {
    if (!this.chase || !ac || ac.state !== 'running' || (this.chat -= 0.5) > 0) return;
    this.chat = 3 + Math.random() * 5;
    const t = ac.currentTime;
    tone(1500, t, 0.07, 0.05, 'square', sfxBus); tone(1150, t + 0.09, 0.07, 0.05, 'square', sfxBus);
    for (let i = 0; i < 7; i++) noise(t + 0.2 + i * 0.09, 0.07, 0.12, 'bandpass', 500 + Math.random() * 900, sfxBus, 7);
  },
};
