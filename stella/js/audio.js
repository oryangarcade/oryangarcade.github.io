/* STELLA 효과음: 전부 WebAudio 합성 (파일 없음) */
(function () {
'use strict';
let ac = null, out = null, wet = null, muted = false;
try { muted = localStorage.getItem('oa-stella-mute') === '1'; } catch (e) {}
function init() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return true; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
  ac = new A();
  const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
  out = ac.createGain(); out.gain.value = muted ? 0 : .8; out.connect(comp);
  // 간단한 메아리
  const d = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter();
  d.delayTime.value = .17; fb.gain.value = .42; lp.type = 'lowpass'; lp.frequency.value = 3200;
  wet = ac.createGain(); wet.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(out);
  return true;
}
function tone(f, at, dur, type, vol, opt) {
  if (!ac) return; opt = opt || {};
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t + dur);
  if (opt.det) o.detune.value = opt.det;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (opt.a || .008)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(out); if (opt.echo) g.connect(wet);
  o.start(t); o.stop(t + dur + .05);
}
function noise(at, dur, vol, f0, f1, type) {
  if (!ac) return;
  const t = ac.currentTime + at, n = Math.ceil(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; fl.type = type || 'bandpass'; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1 || f0, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(out); s.start(t);
}
const N = n => 440 * Math.pow(2, (n - 69) / 12);
const arp = (notes, step, dur, type, vol, echo) => notes.forEach((n, i) => tone(N(n), i * step, dur, type, vol, { echo }));
const boom = (at, vol) => { tone(130, at, 1.1, 'sine', vol, { to: 32 }); noise(at, .5, vol * .5, 900, 60, 'lowpass'); };

const SND = {
  common: () => arp([72], 0, .22, 'triangle', .18),
  rare: () => arp([74, 81], .07, .4, 'triangle', .2, true),
  epic: () => { arp([69, 73, 76, 81], .065, .55, 'sawtooth', .09, true); tone(N(45), 0, .5, 'sine', .25); },
  legend: () => { boom(0, .6); [55, 62, 67, 71, 74].forEach(n => { tone(N(n), .02, 1.6, 'sawtooth', .07, { a: .05, det: -7 }); tone(N(n), .02, 1.6, 'sawtooth', .07, { a: .05, det: 7 }); }); arp([79, 83, 86, 91], .09, .7, 'triangle', .16, true); },
  mystic: () => { boom(0, .5); arp([76, 79, 83, 86, 88, 91, 95, 98, 100], .075, .9, 'sine', .14, true); [64, 71, 78].forEach(n => tone(N(n), .1, 2, 'triangle', .08, { a: .4, echo: true })); },
  divine: () => { boom(0, .65); [60, 64, 67, 72, 76, 79].forEach((n, i) => { for (const d of [-9, 0, 9]) tone(N(n), i * .05, 2.8, 'sawtooth', .028, { a: .5, det: d, echo: true }); }); arp([84, 88, 91, 96, 100, 103], .11, 1.2, 'sine', .14, true); },
  final: () => { boom(0, .9); boom(.18, .7); noise(0, 2.4, .25, 8000, 200, 'lowpass'); [36, 43, 48, 55, 60, 63, 67].forEach(n => { for (const d of [-12, 12]) tone(N(n), .15, 3.6, 'sawtooth', .035, { a: .6, det: d, echo: true }); }); arp([96, 91, 87, 84, 99], .16, 1.4, 'sine', .13, true); }
};
window.Snd = {
  init,
  get muted() { return muted; },
  toggle() { muted = !muted; try { localStorage.setItem('oa-stella-mute', muted ? '1' : '0'); } catch (e) {} if (out) out.gain.value = muted ? 0 : .8; return muted; },
  rarity(r) { if (SND[r]) SND[r](); },
  click() { tone(660, 0, .08, 'triangle', .15); },
  flip() { noise(0, .18, .25, 700, 3500); },
  tear() { noise(0, .35, .5, 1200, 6000, 'highpass'); noise(.02, .25, .35, 3000, 500); tone(220, 0, .2, 'square', .08, { to: 60 }); },
  tick(p) { noise(0, .04, .18, 1500 + p * 4000); },
  pillar() { tone(80, 0, 1.3, 'sawtooth', .16, { to: 640, a: .5 }); noise(0, 1.3, .14, 200, 6000); },
  glitch() { for (let i = 0; i < 16; i++) { tone(60 + Math.random() * 2400, i * .06, .05, 'square', .1); noise(i * .06 + .02, .04, .2, 500 + Math.random() * 6000); } },
  suck() { tone(500, 0, 2.1, 'sawtooth', .18, { to: 28, a: .1 }); noise(0, 2.1, .3, 5000, 60, 'lowpass'); },
  /* 꾹 누르는 동안 올라가는 소리 */
  charge() {
    if (!ac) return { set() {}, stop() {} };
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'sine'; o.frequency.value = 70; o2.frequency.value = 140; g.gain.value = .0001;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300;
    o.connect(f); o2.connect(f); f.connect(g); g.connect(out); o.start(); o2.start();
    return {
      set(p) { const t = ac.currentTime; o.frequency.setTargetAtTime(70 + p * p * 420, t, .03); o2.frequency.setTargetAtTime(140 + p * p * 900, t, .03); f.frequency.setTargetAtTime(300 + p * 3500, t, .03); g.gain.setTargetAtTime(.03 + p * .14, t, .03); },
      stop() { const t = ac.currentTime; g.gain.setTargetAtTime(.0001, t, .03); o.stop(t + .2); o2.stop(t + .2); }
    };
  }
};
})();
