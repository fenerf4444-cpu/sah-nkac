/* Dört silindirli, dört zamanlı motorun ses modeli (AudioWorklet).
   Her ateşleme bir basınç darbesi üretir; darbe egzoz borusunda yankılanır, susturucudan geçer.
   Silindirler arasındaki küçük farklar ve zamanlama oynaması o "lop lop" tınısını verir. */
class Engine extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [['rpm', 850, 500, 8000], ['load', 0, 0, 1], ['grit', 0.5, 0, 1], ['loud', 1, 0, 2]]
      .map(([name, defaultValue, minValue, maxValue]) => ({ name, defaultValue, minValue, maxValue, automationRate: 'k-rate' }));
  }
  constructor() {
    super();
    this.phase = 1; this.cyl = 0; this.env = 0; this.amp = 0; this.body = 0; this.jit = 1;
    this.cylGain = [1, 0.78, 0.93, 0.72];
    this.pipe = new Float32Array(Math.round(sampleRate / 78)); this.pipe2 = new Float32Array(Math.round(sampleRate / 213)); this.i = 0; this.j = 0;
    this.lp = 0; this.lp2 = 0; this.loop = 0; this.dcx = 0; this.dcy = 0; this.n1 = 0; this.n2 = 0;
  }
  process(_in, out, p) {
    const o = out[0][0], rpm = p.rpm[0], load = p.load[0], grit = p.grit[0], loud = p.loud[0];
    const fire = rpm / 30 / sampleRate;                         /* ateşleme / örnek */
    const period = 1 / fire, decay = Math.exp(-1 / (period * (0.13 + load * 0.1)));
    const cut = 1 - Math.exp(-6.2832 * (650 + load * 2600 + rpm * 0.22 + grit * 700) / sampleRate);
    for (let n = 0; n < o.length; n++) {
      this.phase += fire * this.jit;
      if (this.phase >= 1) {
        this.phase -= 1; this.cyl = (this.cyl + 1) & 3;
        this.jit = 1 + (Math.random() - 0.5) * (0.05 + grit * 0.09);
        this.amp = this.cylGain[this.cyl] * (0.42 + load * 0.58) * (0.9 + Math.random() * 0.2);
        /* gaz kesikken egzozda ara sıra çatlama */
        if (load < 0.1 && rpm > 3000 && Math.random() < grit * 0.05) this.amp *= 2.6;
        this.env = 1;
      }
      const w = Math.random() * 2 - 1;
      this.n1 += (w - this.n1) * 0.35; this.n2 += (this.n1 - this.n2) * 0.06;
      const t = this.env; this.env *= decay;
      /* darbe: ani yükselen, sönerken hırıltılı basınç + alçak gövde vuruşu */
      this.body += (t * this.amp - this.body) * 0.09;
      const pulse = this.body * 1.6 + t * t * this.amp * (this.n1 - this.n2) * (0.35 + grit * 1.5);
      const a = this.pipe[this.i], b = this.pipe2[this.j];
      this.loop += (a - this.loop) * 0.45;
      const x = pulse - this.loop * (0.52 + grit * 0.2) + b * 0.28;
      this.pipe[this.i] = x; this.pipe2[this.j] = x * 0.55 - b * 0.2;
      this.i = (this.i + 1) % this.pipe.length; this.j = (this.j + 1) % this.pipe2.length;
      this.lp += (x - this.lp) * cut; this.lp2 += (this.lp - this.lp2) * cut;
      /* emme uğultusu: gazda, ateşlemeyle birlikte nefes alır */
      const y = this.lp2 + this.n2 * load * (0.25 + t * 0.5);
      this.dcy = y - this.dcx + 0.995 * this.dcy; this.dcx = y;
      o[n] = Math.tanh(this.dcy * (1.5 + grit * 2.2 + load)) * 0.55 * loud;
    }
    for (let c = 1; c < out[0].length; c++) out[0][c].set(o);
    return true;
  }
}
registerProcessor('sahin-engine', Engine);
