// 소리는 전부 코드로 만든다
import { Score } from './score.js'; import { Bank } from './sfx.js';
export class Sound {
  constructor() { this.vol = .7; this.c = null; this.sc = new Score(this); }
  start() {
    if (this.c) { this.c.resume?.(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C();
    this.out = c.createGain(); this.out.gain.value = this.vol * .74; const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 5; lim.attack.value = .010; lim.release.value = .16; const low = c.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 130; low.gain.value = -5; this.out.connect(low); low.connect(lim); const ws = c.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i / 512 - 1) * 1.6, m = Math.abs(x); cv[i] = Math.sign(x) * (m < .7 ? m : .7 + .3 * Math.tanh((m - .7) / .3)); } ws.curve = cv; const pre = c.createGain(); pre.gain.value = 1 / 1.6; lim.connect(pre); pre.connect(ws); ws.connect(c.destination); this.mbus = c.createGain(); this.mbus.connect(this.out); try { this.bank = new Bank(c, this.out); } catch (e) { this.bank = null; }
    const n = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, q, g) => { const s = c.createBufferSource(); s.buffer = n; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const a = c.createGain(); a.gain.value = g; s.connect(b); b.connect(a); a.connect(this.out); s.start(0, Math.random()); return { b, a }; };
    this.wind = loop('bandpass', 400, .7, 0); this.hiss = loop('highpass', 3500, .3, 0); loop('lowpass', 130, .5, .16); // 마지막은 도시 웅웅거림
  }
  // 엔진 소리: r은 빠르기(0~1), g는 밟는 세기
  engine(on, r = 0, g = 0) { if (!this.c) return; const c = this.c, t = c.currentTime; if (!this.en) { if (!on) return; const f = c.createBiquadFilter(), a = c.createGain(), O = [1, 1.5, .5].map((k, i) => { const o = c.createOscillator(), q = c.createGain(); o.type = i === 2 ? 'square' : 'sawtooth'; q.gain.value = [.5, .22, .35][i]; o.connect(q); q.connect(f); o.start(); return [o, k]; }); f.type = 'lowpass'; f.Q.value = 1.2; a.gain.value = 0; f.connect(a); a.connect(this.out); this.en = { f, a, O }; } const e = this.en, G = [0, .16, .34, .56, .80, 1.4]; let n = 0; while (n < 4 && r > G[n + 1]) n++; const u = (r - G[n]) / (G[n + 1] - G[n]), hz = 42 + u * 58 + n * 7 + g * 6; for (const [o, k] of e.O) o.frequency.setTargetAtTime(hz * k, t, .05); e.f.frequency.setTargetAtTime(260 + u * 520 + g * 500 + r * 500, t, .06); e.a.gain.setTargetAtTime(on ? .055 + g * .07 + r * .05 : 0, t, on ? .06 : .12); }
  set volume(v) { this.vol = v; if (this.out) this.out.gain.value = v * .74; }
  noise(type, f0, f1, dur, g, q = 1, at = 0) { const c = this.c, t = c.currentTime + at, s = c.createBufferSource(); s.buffer = this.nb; const b = c.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); const a = c.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .006); a.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b); b.connect(a); a.connect(this.out); s.start(t, Math.random()); s.stop(t + dur + .05); }
  tone(type, f0, f1, dur, g, at = 0) { const c = this.c, t = c.currentTime + at, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); const a = c.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .005); a.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(a); a.connect(this.out); o.start(t); o.stop(t + dur + .05); }
  play(k, x, p) {
    if (!this.c || k === 'ui' && !this.bank) return; if (this.fxp(k, x, p)) return;
    if ((k === 'clank' || k === 'land' || k === 'thunder' || k === 'gate') && !Number.isFinite(x)) x = 1;
    if (k === 'glass') { this.noise('highpass', 5200, 7800, .10, .55); this.noise('bandpass', 3800, 6200, .35, .28, 3); for (let i = 0; i < 9; i++) { const f = 2600 + Math.random() * 4200; this.tone('sine', f, f * .98, .10 + Math.random() * .22, .045, .02 + Math.random() * .34); } }
    else if (k === 'scream') { const w = x > .5, f = w ? 760 + x * 260 : 330 + x * 200, d = .42 + Math.random() * .4; this.tone('sawtooth', f * .8, f * 1.25, .12, .030); this.tone('sawtooth', f * 1.25, f * .92, d, .034, .10); this.tone('triangle', f * 2.5, f * 1.8, d, .020, .10); this.noise('bandpass', f * 3, f * 2.2, d * .9, .05, 2); }
    else if (k === 'meow') { const f = 620 + Math.random() * 160; this.tone('sawtooth', f, f * 1.45, .13, .06); this.tone('triangle', f * 1.45, f * .9, .34, .16, .11); this.tone('sawtooth', f * 1.4, f * .85, .32, .035, .12); }
    else if (k === 'beep') { this.tone('square', 760, 755, .20, .10); this.tone('square', 960, 955, .20, .08); }
    else if (k === 'spray') this.noise('highpass', 1800, 1400, .5, .10, .4);
    else if (k === 'hook') { this.tone('triangle', 900, 180, .06, .3); this.noise('bandpass', 2600, 5200, .16, .35, 1.4); this.noise('bandpass', 1800, 900, .07, .5, 2, .1); this.tone('sine', 150, 70, .16, .4, .1); }
    else if (k === 'zip') { this.tone('triangle', 1100, 200, .06, .3); this.noise('bandpass', 900, 4200, .42, .32, 2.5); this.tone('sawtooth', 110, 330, .38, .07); }
    else if (k === 'release') { this.noise('bandpass', 700, 2200, .3, .22, .8); if (x) { this.tone('sine', 740, 745, .32, .13); this.tone('sine', 1110, 1115, .42, .11, .05); } }
    else if (k === 'launch') { this.noise('lowpass', 2600, 300, .5, .6, .6); this.tone('sine', 110, 46, .3, .6); this.tone('sine', 740, 1480, .25, .1); }
    else if (k === 'land') { const g = Math.min(1, .15 + x / 45); this.tone('sine', 120, 42, .16, .7 * g); this.noise('lowpass', 1200, 200, .16, .7 * g); }
    else if (k === 'jump' || k === 'hop' || k === 'vault') { this.noise('bandpass', 500, 1300, .16, .3, .9); if (k === 'hop') this.tone('sine', 300, 520, .14, .12); }
    else if (k === 'wall' || k === 'step') this.noise('lowpass', k === 'wall' ? 1500 : 800, 180, .08, k === 'wall' ? .45 : .2);
    else if (k === 'roar') { for (const [f, a] of [[72, 0], [54, .12], [96, .05]]) { this.tone('sawtooth', f * 1.7, f * .55, 1.9, .20, a); this.tone('square', f * 1.1, f * .4, 1.6, .07, a); } this.noise('bandpass', 900, 160, 1.9, .9, 1.1); this.noise('lowpass', 420, 70, 2.2, .9); }
    else if (k === 'fire') { this.noise('lowpass', 1500, 500, .62, .55, .6); this.noise('bandpass', 420, 240, .6, .45, .8); this.tone('sawtooth', 62, 50, .55, .10); }
    else if (k === 'charge') { this.tone('sine', 90, 520, 1.7, .22); this.tone('triangle', 180, 1040, 1.7, .10); this.noise('bandpass', 300, 3400, 1.7, .30, 1.6); }
    else if (k === 'miss') this.tone('square', 170, 120, .09, .06);
    else if (k === 'hookE') this.play('zip');
    else if (k === 'swing') this.play('slash');
    else if (k === 'whoosh') this.noise('bandpass', 900, 350, .14, .32, 1.2);
    else if (k === 'slash') { this.noise('bandpass', 2600, 900, .13, .34, 1.6); this.noise('highpass', 5200, 2600, .09, .16); }
    else if (k === 'cut') { this.noise('highpass', 6400, 2200, .10, .42); this.tone('triangle', x ? 2350 : 2900, x ? 1500 : 2100, x ? .20 : .10, .10); this.tone('sine', x ? 130 : 170, x ? 40 : 65, x ? .22 : .12, x ? .9 : .55); this.noise('lowpass', 1800, 260, .09, .55); }
    else if (k === 'parry') { this.tone('triangle', 3100, 2900, .34, .13); this.tone('sine', 4650, 4500, .42, .07); this.tone('sine', 220, 90, .10, .5); this.noise('highpass', 5200, 3800, .05, .5); }
    else if (k === 'break') { this.noise('bandpass', 1900, 300, .22, .7, 1.5); this.tone('sawtooth', 320, 70, .24, .22); this.tone('sine', 95, 40, .28, .8); }
    else if (k === 'order') { this.tone('sine', 98, 73, .5, .5); this.tone('triangle', 196, 147, .4, .14); this.noise('lowpass', 500, 90, .3, .3); }
    else if (k === 'cheer') { for (let i = 0; i < 9; i++) { const f = 92 + Math.random() * 90, at = Math.random() * .05; this.tone('sawtooth', f * 1.25, f, .42, .035, at); } this.noise('bandpass', 620, 480, .42, .55, 2.2); this.noise('bandpass', 1150, 900, .36, .30, 2.6, .02); }
    else if (k === 'door') { this.noise('lowpass', 420, 90, 1.0, .75, .8); this.tone('sawtooth', 62, 44, .9, .16); this.tone('sawtooth', 173, 118, .5, .05, .1); this.noise('bandpass', 2400, 700, .16, .25, 2); }
    else if (k === 'flick') { this.noise('bandpass', 3600, 700, .16, .42, 1.3); this.noise('highpass', 6800, 3000, .10, .14, 1, .02); this.tone('triangle', 2600, 1700, .14, .05, .01); }
    else if (k === 'twirl') { this.noise('bandpass', 700, 2600, .22, .20, 1.6, .02); this.noise('bandpass', 2800, 900, .24, .26, 1.6, .20); this.tone('triangle', 1500, 2300, .30, .022, .12); }
    else if (k === 'slide') { const d = Math.max(.12, x || .4); this.noise('bandpass', 2100, 5400, d, .085, 5); this.noise('highpass', 5200, 7600, d, .05, 1); this.tone('sine', 980, 1500, d, .018); }
    else if (k === 'click') { this.noise('highpass', 4200, 2500, .03, .55); this.tone('triangle', 2300, 2100, .09, .20); this.tone('sine', 3450, 3380, .30, .06); this.tone('sine', 190, 90, .06, .35); }
    else if (k === 'bell') { [196, 293.7, 392, 523, 784].forEach((f, i) => this.tone('sine', f, f * .997, 4.2 - i * .5, .30 / (i + 1), 0)); this.noise('lowpass', 700, 80, .3, .3); }
    else if (k === 'march') { const v = .10 + .22 * (x || .5); this.tone('sine', 74, 44, .10, v); this.noise('lowpass', 900, 220, .07, v * .8); this.noise('bandpass', 3400, 2200, .035, v * .18, 2, .02); }
    else if (k === 'stomp') { this.tone('sine', 85, 45, .12, .5); this.noise('lowpass', 700, 150, .09, .35); }
    else if (k === 'choir') { [110, 164.8, 220, 261.6, 329.6].forEach((f, i) => { this.tone('sawtooth', f, f * 1.002, 5, .035, i * .05); this.tone('sine', f * 2, f * 2, 5, .05, i * .05); }); }
    else if (k === 'sheath') { this.noise('bandpass', 5200, 2600, .10, .09, 3); this.tone('triangle', 1500, 900, .07, .05); }
    else if (k === 'draw') { this.noise('bandpass', 3200, 6800, .18, .13, 3); this.tone('triangle', 2100, 3400, .16, .035); }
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
    else if (k === 'power') { this.tone('sawtooth', 120, 24, 2.4, .5); this.tone('sine', 60, 30, 2.6, .8); this.noise('lowpass', 900, 60, 1.8, .4); }
    else if (k === 'relit') { this.tone('sine', 55, 110, 1.2, .5); this.tone('triangle', 440, 880, .5, .22); this.noise('bandpass', 400, 2600, .7, .25); }
    else if (k === 'thunder') { this.noise('lowpass', 900, 50, 2.6, .5 * x, .6, .3); this.noise('lowpass', 300, 40, 3.4, .6 * x, .6, .7); }
    else if (k === 'horn') { this.tone('sawtooth', 392, 388, .55, .32); this.tone('sawtooth', 494, 489, .55, .28); }
    else if (k === 'slam') { this.tone('sine', 80, 26, .6, 1); this.noise('lowpass', 1400, 80, .6, .9); }
    else if (k === 'boom') { this.noise('lowpass', 3000, 90, .7, .8); this.tone('sine', 120, 30, .4, .8); }
    else if (k === 'radio') { this.noise('bandpass', 1800, 2400, .07, .16, 3); this.tone('square', 1250, 1250, .05, .04, .05); this.tone('square', 1660, 1660, .05, .04, .11); }
    else if (k === 'win') [523, 659, 784, 1046].forEach((f, i) => { this.tone('triangle', f, f, .5, .16, i * .1); this.tone('sine', f / 2, f / 2, .5, .12, i * .1); });
    else if (k === 'fail') [330, 262, 196].forEach((f, i) => this.tone('triangle', f, f * .97, .45, .16, i * .16));
    else if (k === 'gate') { this.tone('sine', 660 * x, 660 * x, .3, .16); this.tone('sine', 990 * x, 990 * x, .5, .13, .06); }
  }
  // 바람은 빠를수록 세고 맑아지고, 목도리가 펄럭인다. o: { rope 줄에 매달린 정도, room 실내 울림, ear 듣는 자리, cars 가까운 차, out 바깥 }
  update(sp, o = {}) {
    if (!this.c) return; const t = this.c.currentTime, k = Math.min(1, sp / 60), B = this.bank; if (o.ear) this.ear = o.ear; if (!B || !B.ready) { this.wind.a.gain.setTargetAtTime(k * k * .55, t, .08); this.wind.b.frequency.setTargetAtTime(260 + k * 900, t, .1); this.hiss.a.gain.setTargetAtTime(k * k * k * .10, t, .08); return; }
    if (!this.w0) { this.w0 = 1; this.wind.a.gain.setTargetAtTime(0, t, .2); this.hiss.a.gain.setTargetAtTime(0, t, .2); } const L = B.L, S = (q, g, f, r) => { q.g.gain.setTargetAtTime(g, t, .07); if (f) q.f.frequency.setTargetAtTime(f, t, .09); if (r) q.s.playbackRate.setTargetAtTime(r, t, .12); };
    S(L.wind, (o.out ? .035 : 0) + k ** 1.5 * .40, 420 + k * k * 5200, .8 + k * .55); S(L.flap, Math.max(0, k - .22) ** 1.2 * .24, 700 + k * 1900, .75 + k * .6); S(L.creak, (o.rope || 0) * .12, 2400, .8 + (o.rope || 0) * .35); B.room(!!o.room);
    const e = this.ear; for (let i = 0; i < 3; i++) { const q = L['car' + i], c = o.cars && o.cars[i]; if (!c || !e) { q.g.gain.setTargetAtTime(0, t, .25); continue; } const dx = c.x - e.x, dz = c.z - e.z, d = Math.hypot(dx, dz, e.y || 0) + .1, v = Math.hypot(c.vx, c.vz), ap = -(dx * c.vx + dz * c.vz) / d; S(q, Math.min(1, v / 11) * .46 * (1 - Math.min(1, d / 34)) ** 1.6 * (c.t === 'bus' ? 1.3 : 1), 700 + 6500 * Math.max(0, 1 - d / 26) ** 2, (c.t === 'bus' ? .72 : 1) * (1 + ap * .011)); if (q.p) q.p.pan.setTargetAtTime(this.pan(c.x, c.z), t, .06); }
    // 멀리서 나는 도시 소리
    if (o.out && t > (this.nf || (this.nf = t + 6))) { this.nf = t + 7 + Math.random() * 13; const p = Math.random() * 1.5 - .75, u = Math.random(); if (u < .55) B.play('bike', { g: .30, p, cut: 1500, w: 2.2, r: .8 + Math.random() * .3 }); else if (u < .75) B.play('dog', { g: .12, p, cut: 1700, w: 2.6 }); else if (u < .9) B.play('metal', { g: .06, p, cut: 1500, w: 3 }); }
  }
  pan(x, z) { const e = this.ear; if (!e) return 0; const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); return d < .6 ? 0 : (-dx * Math.cos(e.yaw) + dz * Math.sin(e.yaw)) / d * Math.min(1, d / 4) * .75; }
  // 큰 소리가 날 때 음악이 잠깐 비켜 준다
  duck(v = .5, d = .28) { if (!this.mbus) return; const t = this.c.currentTime, g = this.mbus.gain; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, .012); g.setTargetAtTime(1, t + .07, d); }
  // 효과음 은행에서 낸다. p는 소리 나는 자리
  fxp(k, x, p) {
    const B = this.bank; if (!B) return false; const at = p || this.at, big = x === true || x === 1 || x > .6; let g = 1, pn = 0, cut = 0; if (at && this.ear) { pn = this.pan(at.x, at.z); const d = Math.hypot(at.x - this.ear.x, at.z - this.ear.z, (at.y || 0) - (this.ear.y0 || 0)); if (d > 7) { g = 7 / d; if (d > 18) cut = Math.max(900, 9000 - d * 170); } } const P = (n, o = {}) => B.play(n, { p: pn, cut, ...o, g: g * (o.g ?? 1) });
    switch (k) {
      case 'cut': if (big) this.duck(.55); return P(big ? 'cutB' : 'cut');
      case 'hit': if (big) this.duck(.55); return P(big ? 'hitB' : 'hit');
      case 'swing': case 'slash': return P('slash', { r: 1 });
      case 'heavy': return P('slashB');
      case 'whoosh': return P('whoosh');
      case 'parry': this.duck(.4, .4); return P('parry');
      case 'clank': { const v = Number.isFinite(x) ? x : 1; return P('metal', { g: .35 + v * .65, r: 1.05 }); }
      case 'glass': case 'splash': return P(k);
      case 'break': return P('break');
      case 'crack': return P('break', { g: .6, r: 1.35 });
      case 'boom': this.duck(.35, .6); return P('boom');
      case 'slam': this.duck(.45, .4); return P('slam');
      case 'down': return P('down');
      case 'shot': return P('shot');
      case 'ouch': this.duck(.5); return P('ouch');
      case 'hook': return P('hook');
      case 'zip': case 'hookE': return P('zip');
      case 'release': P('release'); if (x) { this.tone('sine', 740, 745, .32, .07); this.tone('sine', 1110, 1115, .42, .06, .05); } return true;
      case 'launch': P('launch'); return P('cloth', { at: .05 });
      case 'land': { const v = Number.isFinite(x) ? x : 1; if (v < 6) { P(this.sf || 'stepW', { g: 1.2 }); return P('cloth', { g: .4 }); } P('land', { g: Math.min(1.1, .35 + v / 34), r: 1.08 - Math.min(.2, v / 200) }); if (v > 26) P('rocks', { g: .7, at: .03 }); return true; }
      case 'jump': P('cloth', { g: 1.1 }); return P(this.sf || 'stepW', { g: .8 });
      case 'hop': P('cloth', { g: 1.2, r: 1.1 }); return P('whoosh', { g: .5, r: 1.25 });
      case 'vault': P('cloth'); return P('stepS', { g: .8, at: .05 });
      case 'wall': return P('stepS', { g: 1.7, r: .86 });
      case 'step': this.ft = !this.ft; return P(this.sf || 'stepW', { p: this.ft ? .10 : -.10, g: (this.fg || 1), r: .97 });
      case 'stomp': return P('stomp');
      case 'march': return P('stomp', { g: .2 + .5 * (Number.isFinite(x) ? x : .5), r: 1.15 });
      case 'dodge': P('whoosh', { g: .8, r: 1.15 }); return P('cloth', { g: .9, at: .04 });
      case 'draw': return P('drawS');
      case 'sheath': return P('sheath');
      case 'flick': return P('slash', { r: 1.4, g: .8 });
      case 'twirl': P('slash', { r: 1.2, g: .5 }); return P('slash', { r: 1.35, g: .55, at: .16 });
      case 'power': this.duck(.3, 1.2); P('boom', { r: .72, g: .9 }); return false;
      case 'ui': case 'uiok': return P(k);
    }
    return false;
  }
  // 말소리: 사람마다 높이와 빠르기가 다른 짧은 옹알이
  voice(who, text) {
    if (!this.c || this.nov) return; const V = { '유진': [330, 1.25, .8], '한결': [196, 1.05, .9], '순자 사장님': [262, .85, 1.1], '서이현': [294, .8, .7], '제비': [370, 1.4, .8], '곰치': [98, .75, 1.3], '두억시니': [82, .65, 1.4], '백야': [165, .7, .9], '한솔': [175, .9, .9], '마도진': [110, .8, 1.2], '박 씨': [140, .8, 1.1], '경비대': [150, 1.2, 1.2] }[who] || [220, 1, 1], c = this.c, n = Math.min(26, text.replace(/[\s.,!?]/g, '').length), t0 = c.currentTime + .12; let k = 0, t = t0;
    for (const ch of text) { if (k >= n) break; if (/[\s.,!?]/.test(ch)) { t += ch === ' ' ? .035 : .12; continue; } k++; const u = ch.charCodeAt(0), v = Math.floor(((u - 0xac00) % 588) / 28), f1 = [800, 500, 700, 500, 600, 480, 450, 480, 420, 600, 550, 450, 380, 380, 500, 450, 350, 350, 330, 320, 300][v] || 500, f2 = f1 > 550 ? 1300 : v > 17 ? 2200 : 950, d = .085 / V[1], f = V[0] * (1 + ((u * 7) % 9 - 4) * .018) * (/\?$/.test(text) && k > n - 3 ? 1.18 : 1), o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * .94, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.075 * V[2], t + .012); g.gain.exponentialRampToValueAtTime(.001, t + d); g.connect(this.out); for (const [q, a] of [[f1, 1], [f2, .5]]) { const b = c.createBiquadFilter(), h = c.createGain(); b.type = 'bandpass'; b.frequency.value = q; b.Q.value = 5; h.gain.value = a; o.connect(b); b.connect(h); h.connect(g); } o.start(t); o.stop(t + d + .02); t += d * .92; }
  }
  // 음악: 분위기(0 산책, 1 이동 미션, 2 전투)에 따라 층이 쌓이는 신스
  music(lv, on, dt = 0, x = {}) {
    if (!this.c) return; if (this.boss) lv = 2; this.sc.update(dt, { on, act: lv, area: x.area || 'city', heat: x.heat || 0, muff: x.muff }); if (lv < .1 && this.lv < .06) { if (this.mg) { this.mg.gain.setTargetAtTime(0, this.c.currentTime, .4); this.next = this.c.currentTime + .1; } this.lv = 0; this.step = 0; return; } const c = this.c; if (!this.mg) { this.mg = c.createGain(); this.mg.gain.value = 0; this.mg.connect(this.sc.act || this.mbus); this.step = 0; this.next = c.currentTime + .1; this.lv = 0; }
    this.mg.gain.setTargetAtTime(on ? .62 : 0, c.currentTime, .4); this.lv += (lv - this.lv) * .02; if (this.next < c.currentTime - .5) this.next = c.currentTime + .05;
    const bs = this.boss || 0, R = bs === 2 ? [36.71, 43.65, 34.65, 41.2] : bs ? [41.2, 41.2, 32.7, 38.89] : [55, 55, 43.65, 49], N = (type, f, d, g, cut, t, det = 0) => { const o = c.createOscillator(), b = c.createBiquadFilter(), a = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; b.type = 'lowpass'; b.frequency.setValueAtTime(cut, t); b.frequency.exponentialRampToValueAtTime(Math.max(90, cut * .3), t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .01); a.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(b); b.connect(a); a.connect(this.mg); o.start(t); o.stop(t + d + .05); }, Z = (f, d, g, t) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.nb; b.type = 'highpass'; b.frequency.value = f; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(a); a.connect(this.mg); s.start(t, Math.random()); s.stop(t + d + .02); };
    while (this.next < c.currentTime + .18) {
      const t = this.next, s = this.step++, b = s % 16, r = R[(s >> 4) % 4], l = this.lv, m = bs ? [1, 1.498, 1.587, 1.498, 2, 1.887, 1.587, 1.189] : [1, 1.189, 1.498, 2, 1.782, 1.498, 1.189, 1.498]; if (bs) { if (b === 0) for (const k of bs === 2 ? [4, 4.757, 5.993, 8] : [4, 4.757, 5.993]) for (const d of [-9, 0, 9]) N('sawtooth', r * k, 1.5, .022, 1700, t, d); if ([0, 3, 6, 8, 11, 14].includes(b)) N('sawtooth', r * 2, .16, .20, 900, t); if ([0, 6, 10].includes(b)) Z(60, .3, .12, t); if (bs === 2 && b % 2 === 0) N('square', r * 16 * m[(s >> 1) % 8], .2, .018, 3800, t, 4); }
      if (l > 1.2) this.sc.fight(s, b, r, t, bs);
      if (b === 0) for (const k of [2, 2.378, 2.997]) for (const d of [-7, 7]) N('sawtooth', r * k, 2.9, .035, 620 + l * 300, t, d);
      if (l > .35 ? b % 2 === 0 : b % 8 === 0) N('sawtooth', r * (b % 8 === 6 ? 1.498 : 1), .24, .17, 300 + l * 420, t);
      if (s % 32 >= (l > 1.2 ? 0 : 16) && b % 2 === (s >> 5) % 2) N('triangle', r * 8 * m[(b >> 1) % 8], .3, .045, 2600, t);
      if (l > .8 && (b % 4 === 0)) { const o = c.createOscillator(), a = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .11); a.gain.setValueAtTime(.55 * Math.min(1, l), t); a.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(a); a.connect(this.mg); o.start(t); o.stop(t + .25); }
      if (l > 1.3 && b % 8 === 4) Z(1500, .16, .2, t); if (l > .6) Z(8000, b % 4 === 2 ? .09 : .03, .05, t); this.next += 60 / (bs === 2 ? 148 : bs ? 138 : l > 1.2 ? 124 : 112) / 4;
    }
  }
}
