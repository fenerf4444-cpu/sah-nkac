/* Tüm sesler tarayıcıda üretilir: motor, lastik, rüzgâr, siren, çarpma ve akıllı radyo. */
import { rng } from './gfx.js';
let ac, master, sfxBus, radioBus, radioFilter, noiseBuf, eng, sqk, wind, siren, heli;
export const settings = { music: 0.7, sfx: 0.85, voice: true };

export function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
  master = gain(0.9, comp); sfxBus = gain(settings.sfx, master);
  radioFilter = ac.createBiquadFilter(); radioFilter.type = 'lowpass'; radioFilter.frequency.value = 18000; radioFilter.connect(master);
  radioBus = gain(settings.music * 0.5, radioFilter);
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

export function setVolumes() { if (!ac) return; set(sfxBus.gain, settings.sfx); set(radioBus.gain, settings.music * 0.5); }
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

function tone(f, t, dur, vol, type = 'square', to = radioBus, f2) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(to); o.start(t); o.stop(t + dur + 0.02);
}
function noise(t, dur, vol, type, freq, to = radioBus, q = 1) {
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
  else if (name === 'tune') { noise(t, 0.35, 0.22, 'bandpass', 1500, master, 0.8); tone(1200, t, 0.3, 0.04, 'sine', master, 320); }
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
function duck(on) { if (ac) set(radioBus.gain, settings.music * (on ? 0.18 : 0.5), 0.15); }

/* ---------- radyo ---------- */
const hz = m => 440 * 2 ** ((m - 69) / 12);
export const STATIONS = [
  { id: 'gece', name: 'Gece Frekansı', freq: '98.7', tag: 'Synthwave', color: '#b06bff', bpm: 104, root: 45, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 3, 4], songs: ['Neon Sahil', 'Sabaha Karşı', 'Köprü Işıkları', 'Son Vapur'] },
  { id: 'anadolu', name: 'Anadolu Rock', freq: '101.3', tag: 'Hicaz & distortion', color: '#ff8a3d', bpm: 128, root: 40, scale: [0, 1, 4, 5, 7, 8, 10], prog: [0, 1, 0, 6], songs: ['Toz Duman', 'Kara Şahin', 'Dağ Yolu', 'Usta İşi'] },
  { id: 'turbo', name: 'Turbo FM', freq: '106.0', tag: 'Adrenalin', color: '#ff3d5e', bpm: 164, root: 41, scale: [0, 1, 3, 5, 7, 8, 10], prog: [0, 0, 1, 6], songs: ['Gaz Kökü', 'Siren Kaçışı', 'Son Vites', 'Asfalt Alevi'] },
  { id: 'nostalji', name: 'Nostalji', freq: '92.4', tag: 'Ağır abi saati', color: '#35c9a5', bpm: 84, root: 50, scale: [0, 2, 3, 5, 7, 8, 11], prog: [0, 3, 4, 0], songs: ['Yağmurlu Cadde', 'Eski Plak', 'Çınar Altı', 'Gurbet Frekansı'] },
  { id: 'telsiz', name: 'Polis Telsizi', freq: 'CH 7', tag: 'Gizli dinleme', color: '#4da3ff', bpm: 60, scanner: true, songs: ['Merkez kanalı'] },
];
export const radio = {
  i: 0, on: true, smart: true, song: 0, step: 0, next: 0, user: 0, intense: 0, listeners: [],
  get station() { return STATIONS[this.i]; },
  get title() { return this.on ? this.station.songs[this.song % this.station.songs.length] : 'Kapalı'; },
  emit() { this.listeners.forEach(f => f()); },
  start() { this.next = ac.currentTime + 0.1; setInterval(() => this.tick(), 60); this.compose(); },
  compose() {
    const st = this.station, R = rng(this.i * 101 + this.song % st.songs.length + 5);
    if (st.scanner) return;
    const pick = (n, p) => Array.from({ length: n }, () => R() < p ? Math.floor(R() * 8) : null);
    this.pat = { a: pick(16, 0.55), b: pick(16, 0.5), bass: [0, 3, 6, 8, 10, 14].filter(() => R() < 0.8) };
  },
  tune(i, byUser = true) {
    this.i = (i + STATIONS.length) % STATIONS.length; this.on = true; this.step = 0; this.compose();
    if (byUser) this.user = this.i;
    sfx('tune'); this.emit();
    if (ac) this.next = ac.currentTime + 0.3;
  },
  toggle() { this.on = !this.on; sfx('tune'); this.emit(); },
  skip() { this.song++; this.step = 0; this.compose(); sfx('tune'); this.emit(); },
  /* akıllı mod: kovalamacada Turbo'ya geçer, sakinleşince geri döner */
  context(wanted, speed) {
    this.intense = wanted >= 2 ? 1 : speed > 38 ? 0.6 : 0;
    if (!this.smart || !this.on) return null;
    if (wanted >= 2 && this.i !== 2) { this.back = this.i; this.tune(2, false); return 'chase'; }
    if (wanted === 0 && this.back !== undefined && this.i === 2) { const b = this.back; this.back = undefined; this.tune(b, false); return 'calm'; }
    return null;
  },
  muffle(on) { if (ac) set(radioFilter.frequency, on ? 700 : 18000, 0.2); },
  tick() {
    if (ac.state !== 'running') return;
    const st = this.station, len = 60 / st.bpm / 4;
    if (this.next < ac.currentTime - 0.5) this.next = ac.currentTime + 0.05;
    while (this.next < ac.currentTime + 0.18) {
      if (this.on) this.play(st, this.step, this.next, len);
      this.next += st.scanner ? 0.25 : len; this.step++;
      if (!st.scanner && this.step >= 16 * 48) { this.step = 0; this.song++; this.compose(); this.emit(); }
    }
  },
  play(st, step, t, len) {
    if (st.scanner) {
      if (step % 2 === 0) noise(t, 0.5, 0.05, 'bandpass', 1800, radioBus, 0.6);
      if (Math.random() < 0.06) { tone(1500, t, 0.07, 0.07); tone(1150, t + 0.09, 0.07, 0.07); }
      if (Math.random() < 0.12) for (let i = 0; i < 6; i++) noise(t + i * 0.09, 0.07, 0.2, 'bandpass', 500 + Math.random() * 900, radioBus, 7);
      return;
    }
    const s = step % 16, bar = Math.floor(step / 16), sec = bar < 4 ? 0 : (bar % 16) < 8 ? 1 : 2;
    const deg = (d, oct = 0) => st.root + 12 * (oct + Math.floor(d / 7)) + st.scale[((d % 7) + 7) % 7];
    const chord = st.prog[bar % 4];
    const kick = (v = 0.8) => tone(140, t, 0.16, v, 'sine', radioBus, 45);
    const snare = (v = 0.3) => { noise(t, 0.13, v, 'highpass', 1500); tone(190, t, 0.07, v * 0.6, 'triangle'); };
    const hat = (v = 0.08, d = 0.035) => noise(t, d, v, 'highpass', 7500);
    const full = sec > 0 || this.intense > 0.5;
    if (st.id === 'gece') {
      if (s % 4 === 0) kick(0.7); if (full && (s === 4 || s === 12)) snare(0.22); if (s % 2 === 0) hat(s % 4 === 2 ? 0.09 : 0.04);
      if (s % 2 === 0) tone(hz(deg(chord, s % 4 === 2 ? 0 : -1)), t, len * 1.6, 0.26, 'sawtooth');
      if (s === 0) for (const k of [0, 2, 4]) tone(hz(deg(chord + k, 1)), t, len * 15, 0.045, 'sawtooth');
      tone(hz(deg(chord + [0, 2, 4, 7][s % 4], 2)), t, len * 0.9, sec === 2 ? 0.05 : 0.028, 'square');
      if (sec === 2 && this.pat.a[s] !== null && s % 2 === 0) tone(hz(deg(chord + this.pat.a[s], 2)), t, len * 3, 0.1, 'triangle');
    } else if (st.id === 'anadolu') {
      if ([0, 6, 8, 11].includes(s)) kick(0.75); if (s === 4 || s === 12) snare(0.34); if (s % 2 === 0) hat(0.07);
      if ([2, 3, 7, 10, 14, 15].includes(s)) noise(t, 0.05, 0.16, 'bandpass', s % 3 ? 2400 : 900, radioBus, 4);
      if (this.pat.bass.includes(s)) tone(hz(deg(chord, -1)), t, len * 2, 0.3, 'square');
      if (full && s % 4 === 0) for (const k of [0, 4]) tone(hz(deg(chord + k, 0)), t, len * 3, 0.085, 'sawtooth');
      const mel = bar % 2 ? this.pat.b : this.pat.a;
      if (mel[s] !== null) { const f = hz(deg(chord + mel[s], 2)); tone(f, t, len * 1.8, 0.085, 'sawtooth'); tone(f * 1.006, t, len * 1.8, 0.05, 'square'); }
    } else if (st.id === 'turbo') {
      if ([0, 10].includes(s) || (full && s === 3)) kick(0.9); if (s === 4 || s === 12) snare(0.42); hat(s % 2 ? 0.05 : 0.1);
      if ([0, 3, 6, 10, 13].includes(s)) tone(hz(deg(chord, -1)), t, len * 2.4, 0.34, 'sawtooth', radioBus, hz(deg(chord, -1)) * 0.97);
      if (this.pat.a[s] !== null) { const f = hz(deg(chord + this.pat.a[s], 2)); tone(f, t, 0.11, 0.075, 'square'); tone(f * 1.48, t, 0.11, 0.05, 'square'); }
      if (sec === 2 && s % 8 === 0) tone(hz(deg(chord + 4, 1)), t, len * 7, 0.08, 'sawtooth', radioBus, hz(deg(chord + 7, 1)));
    } else {
      if (s === 0 || s === 10) kick(0.55); if (s === 8) snare(0.16); if (s % 4 === 2) hat(0.05, 0.08);
      if (s === 0 || s === 8) tone(hz(deg(chord, -1)), t, len * 7, 0.26, 'triangle');
      if (s % 4 === 0) tone(hz(deg(chord + [0, 2, 4, 2][s / 4], 0)), t, len * 3.5, 0.11, 'triangle');
      if (this.pat.a[s] !== null && sec > 0) { const f = hz(deg(chord + this.pat.a[s], 1)); for (let i = 0; i < 3; i++) tone(f, t + i * len / 3, len * 0.7, 0.09 / (1 + i * 0.6), 'triangle'); }
    }
  },
};
