// 소리는 전부 코드로 만든다
export class Sound {
  constructor() { this.vol = .7; this.c = null; }
  start() {
    if (this.c) { this.c.resume?.(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C();
    this.out = c.createGain(); this.out.gain.value = this.vol; const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; this.out.connect(lim); lim.connect(c.destination);
    const n = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, q, g) => { const s = c.createBufferSource(); s.buffer = n; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const a = c.createGain(); a.gain.value = g; s.connect(b); b.connect(a); a.connect(this.out); s.start(0, Math.random()); return { b, a }; };
    this.wind = loop('bandpass', 400, .7, 0); this.hiss = loop('highpass', 3500, .3, 0); loop('lowpass', 130, .5, .16); // 마지막은 도시 웅웅거림
  }
  set volume(v) { this.vol = v; if (this.out) this.out.gain.value = v; }
  noise(type, f0, f1, dur, g, q = 1, at = 0) { const c = this.c, t = c.currentTime + at, s = c.createBufferSource(); s.buffer = this.nb; const b = c.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); const a = c.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .006); a.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b); b.connect(a); a.connect(this.out); s.start(t, Math.random()); s.stop(t + dur + .05); }
  tone(type, f0, f1, dur, g, at = 0) { const c = this.c, t = c.currentTime + at, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); const a = c.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .005); a.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(a); a.connect(this.out); o.start(t); o.stop(t + dur + .05); }
  play(k, x) {
    if (!this.c) return;
    if (k === 'hook') { this.tone('triangle', 900, 180, .06, .3); this.noise('bandpass', 2600, 5200, .16, .35, 1.4); this.noise('bandpass', 1800, 900, .07, .5, 2, .1); this.tone('sine', 150, 70, .16, .4, .1); }
    else if (k === 'zip') { this.tone('triangle', 1100, 200, .06, .3); this.noise('bandpass', 900, 4200, .42, .32, 2.5); this.tone('sawtooth', 110, 330, .38, .07); }
    else if (k === 'release') { this.noise('bandpass', 700, 2200, .3, .22, .8); if (x) { this.tone('sine', 740, 745, .32, .13); this.tone('sine', 1110, 1115, .42, .11, .05); } }
    else if (k === 'launch') { this.noise('lowpass', 2600, 300, .5, .6, .6); this.tone('sine', 110, 46, .3, .6); this.tone('sine', 740, 1480, .25, .1); }
    else if (k === 'land') { const g = Math.min(1, .15 + x / 45); this.tone('sine', 120, 42, .16, .7 * g); this.noise('lowpass', 1200, 200, .16, .7 * g); }
    else if (k === 'jump' || k === 'hop' || k === 'vault') { this.noise('bandpass', 500, 1300, .16, .3, .9); if (k === 'hop') this.tone('sine', 300, 520, .14, .12); }
    else if (k === 'wall' || k === 'step') this.noise('lowpass', k === 'wall' ? 1500 : 800, 180, .08, k === 'wall' ? .45 : .2);
    else if (k === 'miss') this.tone('square', 170, 120, .09, .06);
    else if (k === 'hookE') this.play('zip');
    else if (k === 'swing' || k === 'whoosh') this.noise('bandpass', 900, 350, .14, .32, 1.2);
    else if (k === 'hit') { this.noise('lowpass', 2400, 260, .11, .85); this.tone('sine', x ? 150 : 200, x ? 38 : 70, x ? .22 : .12, x ? 1 : .7); this.noise('highpass', 3200, 2400, .035, .4); }
    else if (k === 'down') { this.tone('sine', 95, 34, .3, .8); this.noise('lowpass', 900, 120, .3, .5); }
    else if (k === 'dodge') this.noise('bandpass', 1500, 500, .2, .3, .8);
    else if (k === 'perfect') { this.tone('sine', 1320, 1330, .5, .13); this.tone('sine', 1760, 1770, .6, .1, .04); }
    else if (k === 'warn') { this.tone('square', 880, 860, .09, .07); this.tone('square', 1175, 1150, .1, .07, .08); }
    else if (k === 'ouch') { this.tone('sine', 110, 40, .2, .9); this.noise('lowpass', 700, 150, .2, .8); }
    else if (k === 'shot') { this.noise('highpass', 5000, 700, .16, .7, .5); this.tone('sawtooth', 700, 70, .13, .25); }
    else if (k === 'crack') { this.noise('bandpass', 1500, 500, .16, .55, 1.2); this.noise('highpass', 3500, 2000, .05, .3); this.tone('triangle', 240, 90, .1, .25); }
    else if (k === 'clank') { const g = .05 + x * .22; this.tone('triangle', 820, 760, .16, g); this.tone('sine', 1390, 1350, .22, g * .6); this.noise('highpass', 2600, 1800, .04, g); }
    else if (k === 'orb') this.tone('sine', 520, 180, .3, .14);
    else if (k === 'horn') { this.tone('sawtooth', 392, 388, .55, .32); this.tone('sawtooth', 494, 489, .55, .28); }
    else if (k === 'slam') { this.tone('sine', 80, 26, .6, 1); this.noise('lowpass', 1400, 80, .6, .9); }
    else if (k === 'boom') { this.noise('lowpass', 3000, 90, .7, .8); this.tone('sine', 120, 30, .4, .8); }
    else if (k === 'radio') { this.noise('bandpass', 1800, 2400, .07, .16, 3); this.tone('square', 1250, 1250, .05, .04, .05); this.tone('square', 1660, 1660, .05, .04, .11); }
    else if (k === 'win') [523, 659, 784, 1046].forEach((f, i) => { this.tone('triangle', f, f, .5, .16, i * .1); this.tone('sine', f / 2, f / 2, .5, .12, i * .1); });
    else if (k === 'fail') [330, 262, 196].forEach((f, i) => this.tone('triangle', f, f * .97, .45, .16, i * .16));
    else if (k === 'gate') { this.tone('sine', 660 * x, 660 * x, .3, .16); this.tone('sine', 990 * x, 990 * x, .5, .13, .06); }
  }
  update(sp) { if (!this.c) return; const t = this.c.currentTime, k = Math.min(1, sp / 60); this.wind.a.gain.setTargetAtTime(k * k * .55, t, .08); this.wind.b.frequency.setTargetAtTime(260 + k * 900, t, .1); this.hiss.a.gain.setTargetAtTime(k * k * k * .10, t, .08); }
  // 음악: 분위기(0 산책, 1 이동 미션, 2 전투)에 따라 층이 쌓이는 신스
  music(lv, on) {
    if (!this.c) return; const c = this.c; if (!this.mg) { this.mg = c.createGain(); this.mg.gain.value = 0; this.mg.connect(this.out); this.step = 0; this.next = c.currentTime + .1; this.lv = 0; }
    this.mg.gain.setTargetAtTime(on ? .5 : 0, c.currentTime, .4); this.lv += (lv - this.lv) * .02; if (this.next < c.currentTime - .5) this.next = c.currentTime + .05;
    const R = [55, 55, 43.65, 49], N = (type, f, d, g, cut, t, det = 0) => { const o = c.createOscillator(), b = c.createBiquadFilter(), a = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; b.type = 'lowpass'; b.frequency.setValueAtTime(cut, t); b.frequency.exponentialRampToValueAtTime(Math.max(90, cut * .3), t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .01); a.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(b); b.connect(a); a.connect(this.mg); o.start(t); o.stop(t + d + .05); }, Z = (f, d, g, t) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.nb; b.type = 'highpass'; b.frequency.value = f; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(a); a.connect(this.mg); s.start(t, Math.random()); s.stop(t + d + .02); };
    while (this.next < c.currentTime + .18) {
      const t = this.next, s = this.step++, b = s % 16, r = R[(s >> 4) % 4], l = this.lv, m = [1, 1.189, 1.498, 2, 1.782, 1.498, 1.189, 1.498];
      if (b === 0) for (const k of [2, 2.378, 2.997]) for (const d of [-7, 7]) N('sawtooth', r * k, 2.9, .035, 620 + l * 300, t, d);
      if (l > .35 ? b % 2 === 0 : b % 8 === 0) N('sawtooth', r * (b % 8 === 6 ? 1.498 : 1), .24, .17, 300 + l * 420, t);
      if (s % 32 >= (l > 1.2 ? 0 : 16) && b % 2 === (s >> 5) % 2) N('triangle', r * 8 * m[(b >> 1) % 8], .3, .045, 2600, t);
      if (l > .8 && (b % 4 === 0)) { const o = c.createOscillator(), a = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .11); a.gain.setValueAtTime(.55 * Math.min(1, l), t); a.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(a); a.connect(this.mg); o.start(t); o.stop(t + .25); }
      if (l > 1.3 && b % 8 === 4) Z(1500, .16, .2, t); if (l > .6) Z(8000, b % 4 === 2 ? .09 : .03, .05, t); this.next += 60 / (l > 1.2 ? 124 : 112) / 4;
    }
  }
}
