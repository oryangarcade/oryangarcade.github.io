// LIGHTS OUT — 탑다운 좀비 서바이벌
'use strict';
const $ = id => document.getElementById(id);
const cv = $('cv'); let g = cv.getContext('2d', { alpha: false });
function swapG(c, f) { const o = g; g = c; try { f(); } finally { g = o; } }
const TOUCH = matchMedia('(pointer:coarse)').matches; if (TOUCH) document.body.classList.add('touch');
const rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), pick = a => a[Math.random() * a.length | 0];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

// ───────────────── 설정 (저장됨) ─────────────────
const OPT = Object.assign({ sfx: .8, amb: .4, mus: .6, shake: 1, dmg: 1, gfx: 1 }, (() => { try { return JSON.parse(localStorage.getItem('nf-opt') || '{}'); } catch (e) { return {}; } })());
function saveOpt() { try { localStorage.setItem('nf-opt', JSON.stringify(OPT)); } catch (e) {} }
// ───────────────── 효과음 (직접 합성) ─────────────────
const SND = (() => {
  let ac = null, out = null, ambOut = null, on = true, nb = null;
  try { on = localStorage.getItem('nf-snd') !== '0'; } catch (e) {}
  function init() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); c.threshold.value = -12; c.connect(ac.destination); out = ac.createGain(); out.gain.value = 0.62 * OPT.sfx; out.connect(c); ambOut = ac.createGain(); ambOut.gain.value = OPT.amb; ambOut.connect(c); } catch (e) { ac = null; } }
  addEventListener('pointerdown', init, true); addEventListener('keydown', init, true);
  const noise = () => { if (nb) return nb; nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return nb; };
  function tone(t, f, f2, len, vol, type = 'sine', att = 0.003, pan = 0) { const o = ac.createOscillator(), gg = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + len); gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(vol, t + att); gg.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(gg); P(gg, pan); o.start(t); o.stop(t + len + 0.05); }
  function nz(t, len, f, f2, vol, type = 'bandpass', q = 1, pan = 0) { const s = ac.createBufferSource(); s.buffer = noise(); s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + len); const gg = ac.createGain(); gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(vol, t + 0.004); gg.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(fl); fl.connect(gg); P(gg, pan); s.start(t); s.stop(t + len + 0.05); }
  function P(node, pan) { if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); node.connect(p); p.connect(out); } else node.connect(out); }
  const S = {
    pistol(v, p) { const t = ac.currentTime; nz(t, 0.18, 3000, 400, 0.5 * v, 'lowpass', 0.7, p); tone(t, 180, 60, 0.12, 0.4 * v, 'triangle', 0.001, p); nz(t, 0.04, 6000, 3000, 0.25 * v, 'highpass', 1, p); },
    smg(v, p) { const t = ac.currentTime; nz(t, 0.1, 3500, 600, 0.38 * v, 'lowpass', 0.7, p); tone(t, 150, 70, 0.07, 0.3 * v, 'triangle', 0.001, p); },
    shotgun(v, p) { const t = ac.currentTime; nz(t, 0.4, 2200, 150, 0.8 * v, 'lowpass', 0.6, p); tone(t, 90, 35, 0.3, 0.7 * v, 'sine', 0.001, p); nz(t + 0.25, 0.06, 2000, 1500, 0.15 * v, 'bandpass', 3, p); nz(t + 0.36, 0.05, 1500, 1200, 0.15 * v, 'bandpass', 3, p); },
    rifle(v, p) { const t = ac.currentTime; nz(t, 0.5, 5000, 200, 0.7 * v, 'lowpass', 0.6, p); tone(t, 120, 40, 0.35, 0.6 * v, 'sine', 0.001, p); nz(t, 0.03, 8000, 5000, 0.4 * v, 'highpass', 1, p); },
    rail(v, p) { const t = ac.currentTime; tone(t, 2400, 90, 0.45, 0.35 * v, 'sawtooth', 0.001, p); nz(t, 0.6, 7000, 200, 0.7 * v, 'lowpass', 0.7, p); tone(t, 70, 30, 0.5, 0.6 * v, 'sine', 0.001, p); },
    spit(v, p) { const t = ac.currentTime; nz(t, 0.25, 900, 2600, 0.3 * v, 'bandpass', 3, p); tone(t, 180, 90, 0.2, 0.15 * v, 'sine', 0.01, p); },
    zap(v, p) { const t = ac.currentTime; tone(t, 90, 900, 0.18, 0.25 * v, 'sawtooth', 0.005, p); nz(t + .1, 0.5, 6000, 600, 0.45 * v, 'bandpass', 1, p); tone(t + .12, 60, 30, 0.5, 0.5 * v, 'sine', 0.002, p); },
    bow(v, p) { const t = ac.currentTime; tone(t, 320, 90, 0.14, 0.4 * v, 'triangle', 0.001, p); nz(t, 0.16, 2600, 700, 0.35 * v, 'bandpass', 2, p); },
    flame(v, p) { const t = ac.currentTime; nz(t, 0.16, 900, 400, 0.22 * v, 'lowpass', 0.8, p); },
    zap2(v, p) { const t = ac.currentTime; nz(t, 0.12, 5200, 2200, 0.32 * v, 'bandpass', 2, p); tone(t, 1300, 260, 0.1, 0.12 * v, 'sawtooth', 0.001, p); },
    fireb(v, p) { const t = ac.currentTime; nz(t, 0.08, 5000, 3000, 0.4, 'highpass', 1); nz(t + .05, 0.9, 900, 200, 0.6, 'lowpass', 1); },
    ice() { const t = ac.currentTime; [2100, 2800, 3500, 4200].forEach((f, i) => tone(t + i * .03, f, f * .96, 0.5, 0.06, 'sine', 0.002)); nz(t, 0.5, 7000, 3000, 0.25, 'highpass', 1); },
    heal() { const t = ac.currentTime; [523, 784, 1046].forEach((f, i) => tone(t + i * .07, f, f, 0.4, 0.08, 'sine', 0.01)); },
    skill() { const t = ac.currentTime; nz(t, 0.3, 600, 4000, 0.3, 'bandpass', 1); tone(t, 180, 720, 0.25, 0.16, 'sawtooth', 0.01); },
    swing() { const t = ac.currentTime; nz(t, 0.16, 700, 2400, 0.4, 'bandpass', 1.2); },
    scream(v, p) { const t = ac.currentTime; tone(t, 900, 1500, 0.35, 0.16, 'sawtooth', 0.03); tone(t + .2, 1500, 700, 0.7, 0.14, 'sawtooth', 0.02); nz(t, 0.9, 2600, 1500, 0.2, 'bandpass', 4); },
    slam() { const t = ac.currentTime; tone(t, 80, 26, 0.7, 0.9, 'sine', 0.002); nz(t, 0.5, 600, 80, 0.7, 'lowpass', 1); },
    mini(v, p) { const t = ac.currentTime; nz(t, 0.07, 4000, 800, 0.32 * v, 'lowpass', 0.7, p); tone(t, 200, 90, 0.05, 0.22 * v, 'square', 0.001, p); },
    turret(v, p) { const t = ac.currentTime; nz(t, 0.08, 5000, 1500, 0.22 * v, 'bandpass', 1.2, p); tone(t, 600, 300, 0.05, 0.08 * v, 'square', 0.001, p); },
    hit(v, p) { const t = ac.currentTime; nz(t, 0.08, 900, 300, 0.3 * v, 'lowpass', 1, p); tone(t, 140, 80, 0.06, 0.2 * v, 'sine', 0.001, p); },
    die(v, p) { const t = ac.currentTime; nz(t, 0.35, 700, 120, 0.4 * v, 'lowpass', 2, p); tone(t, 160, 50, 0.3, 0.2 * v, 'sawtooth', 0.01, p); },
    groan(v, p) { const t = ac.currentTime, f = rnd(70, 120); tone(t, f, f * 0.7, 0.9, 0.1 * v, 'sawtooth', 0.15, p); nz(t, 0.9, 500, 300, 0.08 * v, 'bandpass', 6, p); },
    wood(v, p) { const t = ac.currentTime; nz(t, 0.12, 1400, 500, 0.35 * v, 'bandpass', 2, p); tone(t, 220, 120, 0.08, 0.15 * v, 'triangle', 0.001, p); },
    radio(v = 1) { const t = ac.currentTime; nz(t, .16, 2600, 1800, .22 * v, 'bandpass', 1.5); tone(t + .1, 1180, 1180, .05, .05 * v, 'square', .002); },
    blip(v = 1) { const t = ac.currentTime; tone(t, 330 + Math.random() * 60, 300, .035, .035 * v, 'triangle', .003); },
    off() { const t = ac.currentTime; nz(t, .12, 3000, 400, .6, 'lowpass', 1); tone(t, 240, 28, 1.9, .5, 'sawtooth', .003); tone(t + .05, 60, 24, 2.2, .5, 'sine', .01); },
    gate(v, p) { const t = ac.currentTime; nz(t, 0.42, 500, 1700, 0.28 * v, 'bandpass', 3, p); tone(t, 90, 150, 0.4, 0.12 * v, 'sawtooth', 0.04, p); nz(t + .4, 0.07, 2600, 900, 0.35 * v, 'bandpass', 2, p); },
    metal(v, p) { const t = ac.currentTime; [1200, 1810, 2650].forEach(f => tone(t, f, f * 0.98, 0.25, 0.06 * v, 'square', 0.001, p)); nz(t, 0.05, 6000, 3000, 0.2 * v, 'highpass', 1, p); },
    breakw(v, p) { const t = ac.currentTime; nz(t, 0.35, 1800, 200, 0.5 * v, 'lowpass', 1, p); tone(t, 140, 60, 0.25, 0.25 * v, 'triangle', 0.002, p); },
    pick() { const t = ac.currentTime; tone(t, 880, 1320, 0.09, 0.08, 'square', 0.002); },
    coin() { const t = ac.currentTime; tone(t, 1318, 1318, 0.08, 0.07, 'square', 0.002); tone(t + 0.05, 1976, 1976, 0.15, 0.07, 'square', 0.002); },
    build() { const t = ac.currentTime; for (let i = 0; i < 3; i++) { nz(t + i * 0.09, 0.06, 1500, 600, 0.4, 'bandpass', 2); tone(t + i * 0.09, 260, 140, 0.06, 0.25, 'triangle', 0.001); } },
    nope() { const t = ac.currentTime; tone(t, 220, 150, 0.15, 0.12, 'square', 0.003); },
    empty() { const t = ac.currentTime; tone(t, 1600, 1500, 0.03, 0.06, 'square', 0.001); },
    reload() { const t = ac.currentTime; nz(t, 0.05, 2500, 1800, 0.2, 'bandpass', 4); nz(t + 0.25, 0.06, 1800, 1200, 0.25, 'bandpass', 4); tone(t + 0.25, 700, 500, 0.04, 0.1, 'square', 0.001); },
    reloaded() { const t = ac.currentTime; nz(t, 0.05, 3000, 2000, 0.25, 'bandpass', 4); tone(t, 900, 700, 0.04, 0.1, 'square', 0.001); },
    siren() { const t = ac.currentTime; for (let i = 0; i < 3; i++) { const o = ac.createOscillator(), gg = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(420, t + i * 1.1); o.frequency.linearRampToValueAtTime(820, t + i * 1.1 + 0.55); o.frequency.linearRampToValueAtTime(420, t + i * 1.1 + 1.1); gg.gain.setValueAtTime(0.0001, t + i * 1.1); gg.gain.linearRampToValueAtTime(0.07, t + i * 1.1 + 0.1); gg.gain.linearRampToValueAtTime(0.0001, t + i * 1.1 + 1.1); const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800; o.connect(f); f.connect(gg); gg.connect(out); o.start(t + i * 1.1); o.stop(t + i * 1.1 + 1.15); } tone(t, 55, 45, 3, 0.3, 'sine', 0.3); },
    dawn() { const t = ac.currentTime; [523, 659, 784, 1046].forEach((f, i) => tone(t + i * 0.14, f, f, 0.9, 0.08, 'triangle', 0.01)); },
    alarm() { const t = ac.currentTime; tone(t, 880, 880, 0.12, 0.08, 'square', 0.002); tone(t + 0.14, 660, 660, 0.12, 0.08, 'square', 0.002); },
    hurt() { const t = ac.currentTime; tone(t, 300, 120, 0.18, 0.25, 'sawtooth', 0.003); nz(t, 0.12, 800, 300, 0.25, 'lowpass', 1); },
    boss() { const t = ac.currentTime; tone(t, 45, 30, 2.5, 0.5, 'sawtooth', 0.2); nz(t, 2.4, 300, 80, 0.25, 'lowpass', 2); },
    buy() { S.coin(); },
    boom(v, p) { const t = ac.currentTime; nz(t, 1.2, 1500, 60, 1 * v, 'lowpass', .8, p); tone(t, 70, 28, .9, .9 * v, 'sine', .002, p); nz(t, .1, 6000, 1500, .5 * v, 'highpass', 1, p); },
    plane() { const t = ac.currentTime; const o = ac.createOscillator(), gg = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(90, t); o.frequency.linearRampToValueAtTime(70, t + 4); gg.gain.setValueAtTime(0.0001, t); gg.gain.linearRampToValueAtTime(.05, t + 1.5); gg.gain.linearRampToValueAtTime(0.0001, t + 4); const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; o.connect(f); f.connect(gg); gg.connect(out); o.start(t); o.stop(t + 4.1); },
    tick() { const t = ac.currentTime; nz(t, .03, 3000, 2000, .08, 'bandpass', 3); },
    thunder() { const t = ac.currentTime; nz(t, 2.5, 400, 40, .6, 'lowpass', .7); nz(t, .3, 3000, 800, .2, 'bandpass', 1); },
  };
  // 같은 소리가 한꺼번에 수십 개 겹치지 않게 최소 간격
  const GAP = { hit: .045, die: .05, turret: .055, metal: .07, wood: .07, groan: .25, zap2: .06, flame: .07, spit: .06, breakw: .06, coin: .04 }, lastP = {};
  let amb = null;
  function ambOn(on) {
    if (!on) { if (amb) { const a = amb; amb = null; try { a.g.gain.setTargetAtTime(0, ac.currentTime, .6); setTimeout(() => { a.s.forEach(x => { try { x.stop(); } catch (e) {} }); clearInterval(a.iv); }, 2500); } catch (e) {} } return; }
    init(); if (!ac || amb || !on) return;
    const gg = ac.createGain(); gg.gain.value = 0; gg.connect(ambOut); gg.gain.setTargetAtTime(.55, ac.currentTime, 1.5);
    const w = ac.createBufferSource(); w.buffer = noise(); w.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380; const wg = ac.createGain(); wg.gain.value = .07; const lfo = ac.createOscillator(), lg2 = ac.createGain(); lfo.frequency.value = .09; lg2.gain.value = 220; lfo.connect(lg2); lg2.connect(f.frequency); w.connect(f); f.connect(wg); wg.connect(gg);
    const d1 = ac.createOscillator(), d2 = ac.createOscillator(), dg = ac.createGain(); d1.type = d2.type = 'sawtooth'; d1.frequency.value = 55; d2.frequency.value = 55.7; const df = ac.createBiquadFilter(); df.type = 'lowpass'; df.frequency.value = 160; dg.gain.value = .05; d1.connect(df); d2.connect(df); df.connect(dg); dg.connect(gg);
    [w, lfo, d1, d2].forEach(x => x.start());
    const iv = setInterval(() => { if (!amb || !on) return; if (Math.random() < .45) S.groan(.5 * OPT.amb, rnd(-.8, .8)); }, 3200);
    amb = { g: gg, s: [w, lfo, d1, d2], iv };
  }
  return { ctx() { init(); return ac; }, vol() { if (out) out.gain.value = 0.62 * OPT.sfx; if (ambOut) ambOut.gain.value = OPT.amb; }, amb(v) { if (!on && v) return; try { ambOn(v); } catch (e) {} }, play(k, v = 1, pan = 0) { if (!on) return; init(); if (!ac || !S[k]) return; if (GAP[k]) { const n = ac.currentTime; if (n - (lastP[k] || -9) < GAP[k]) return; lastP[k] = n; } try { S[k](v, pan); } catch (e) {} }, get on() { return on; }, set on(v) { on = v; try { localStorage.setItem('nf-snd', v ? '1' : '0'); } catch (e) {} } };
})();

// ───────────────── 데이터 ─────────────────
const MW = 96, MH = 66;
const T = { GRASS: 0, PAVE: 1, WALL: 2, FLOOR: 3, FENCE: 4, PROP: 5 };
const OBJ = {
  tree: { hp: 70, drop: { w: 4 }, snd: 'wood', solid: 1 },
  desk: { hp: 30, drop: { w: 3 }, snd: 'wood', solid: 1 },
  locker: { hp: 55, drop: { s: 3 }, snd: 'metal', solid: 1 },
  car: { hp: 150, drop: { s: 7 }, snd: 'metal', solid: 1 },
  crate: { hp: 28, drop: { w: 2, s: 1 }, snd: 'wood', solid: 1 },
  bench: { hp: 35, drop: { w: 3 }, snd: 'wood', solid: 1 },
  vend: { hp: 90, drop: { s: 5 }, snd: 'metal', solid: 1 },
  bin: { hp: 20, drop: { s: 1, w: 1 }, snd: 'metal', solid: 1 },
  shelf: { hp: 45, drop: { w: 5 }, snd: 'wood', solid: 1 },
  lab: { hp: 60, drop: { w: 1, s: 4 }, snd: 'metal', solid: 1 },
  pc: { hp: 35, drop: { s: 4 }, snd: 'metal', solid: 1 },
  drum: { hp: 25, drop: { s: 1 }, snd: 'metal', solid: 1, boom: 1 },
  tire: { hp: 40, drop: { s: 2 }, snd: 'wood', solid: 1 },
  pot: { hp: 14, drop: { w: 1 }, snd: 'wood', solid: 1 },
  hydrant: { hp: 60, drop: { s: 4 }, snd: 'metal', solid: 1 },
  mat: { hp: 30, drop: { w: 2 }, snd: 'wood', solid: 1 },
  piano: { hp: 130, drop: { w: 9, s: 2 }, snd: 'wood', solid: 1 },
  safe: { hp: 420, drop: { c: 25, s: 4 }, snd: 'metal', solid: 1 },
  medbox: { hp: 18, drop: { h: 2 }, snd: 'metal', solid: 1 },
  ammo: { hp: 30, drop: { n: 2, s: 1 }, snd: 'wood', solid: 1 },
  bush: { hp: 16, drop: { w: 1 }, snd: 'wood', solid: 1 },
  pine: { hp: 90, drop: { w: 5 }, snd: 'wood', solid: 1 },
};
const BUILD = [
  { id: 'barr', n: '바리케이드', cost: { w: 5 }, hp: 260, solid: 1, d: '좀비를 막는 나무 벽' },
  { id: 'steel', n: '강철벽', cost: { s: 6 }, hp: 650, solid: 1, d: '아주 튼튼한 벽' },
  { id: 'turret', n: '포탑', cost: { s: 12, w: 5 }, hp: 180, solid: 1, d: '가까운 좀비를 자동으로 쏨 · 많이 지을수록 비싸짐' },
  { id: 'spike', n: '가시덫', cost: { w: 4 }, hp: 400, solid: 0, d: '밟은 좀비에게 계속 피해' },
  { id: 'lamp', n: '조명', cost: { w: 2, s: 1 }, hp: 60, solid: 1, d: '밤에 주변을 밝힘' },
  { id: 'mine', n: '지뢰', cost: { s: 3, w: 1 }, hp: 1, solid: 0, d: '밟으면 크게 폭발 (한 번)' },
  { id: 'gate', n: '철문', cost: { w: 5, s: 7 }, hp: 780, solid: 1, cat: 0, d: '두 칸 · 사람이 다가가면 스르륵 열림 · 좀비는 못 지나감 · R로 돌리기' },
  { id: 'wire', n: '철조망', cost: { s: 3 }, hp: 260, solid: 0, cat: 0, d: '좀비를 아주 느리게 만듦' },
  { id: 'flamet', n: '화염탑', cost: { s: 14, w: 4 }, hp: 200, solid: 1, cat: 1, d: '가까운 좀비를 불태움 · 사거리 짧음' },
  { id: 'teslat', n: '전기탑', cost: { s: 18, w: 4 }, hp: 170, solid: 1, cat: 1, d: '번개가 여러 마리에게 튐' },
  { id: 'barrel', n: '폭약통', cost: { w: 2, s: 4 }, hp: 60, solid: 1, cat: 1, d: '총으로 쏘거나 부서지면 대폭발' },
  { id: 'med', n: '치료소', cost: { w: 8, s: 6 }, hp: 160, solid: 1, cat: 2, d: '근처 사람 체력 회복' },
  { id: 'fixer', n: '수리 로봇', cost: { s: 15, c: 25 }, hp: 140, solid: 1, cat: 2, d: '주변 구조물을 자동으로 수리' },
  { id: 'drone', n: '임시 포탑', cost: {}, hp: 120, solid: 1, cat: 9, d: '' },
];
Object.assign(BUILD.find(b => b.id === 'barr'), { cat: 0 }); for (const [k, c] of [['steel', 0], ['spike', 0], ['turret', 1], ['mine', 1], ['lamp', 2]]) BUILD.find(b => b.id === k).cat = c;
const BK = Object.fromEntries(BUILD.map(b => [b.id, b]));
const TUR = { turret: 1, flamet: 1, teslat: 1 }, isTur = t => !!TUR[t];
const WEAP = {
  pistol: { n: '권총', dmg: 20, rate: 0.26, mag: 12, rl: 1.0, spr: 0.035, pel: 1, pierce: 1, range: 16, auto: 0, snd: 'pistol', price: 0, kick: 0.6 },
  revolver: { n: '리볼버', dmg: 52, rate: 0.42, mag: 6, rl: 1.5, spr: 0.015, pel: 1, pierce: 2, range: 18, auto: 0, snd: 'shotgun', price: 20, kick: 1.3 },
  smg: { n: '기관단총', dmg: 13, rate: 0.075, mag: 36, rl: 1.6, spr: 0.09, pel: 1, pierce: 1, range: 14, auto: 1, snd: 'smg', price: 30, kick: 0.4 },
  shotgun: { n: '산탄총', dmg: 12, rate: 0.7, mag: 6, rl: 2.0, spr: 0.24, pel: 8, pierce: 1, range: 10, auto: 0, snd: 'shotgun', price: 45, kick: 1.6 },
  bow: { n: '석궁', dmg: 130, rate: 0.95, mag: 1, rl: 0.9, spr: 0.004, pel: 1, pierce: 4, range: 20, auto: 0, snd: 'bow', price: 50, kick: 0.8 },
  ar: { n: '돌격소총', dmg: 25, rate: 0.11, mag: 30, rl: 1.7, spr: 0.05, pel: 1, pierce: 1, range: 18, auto: 1, snd: 'pistol', price: 75, kick: 0.55 },
  flame: { n: '화염방사기', dmg: 7, rate: 0.07, mag: 90, rl: 2.6, spr: 0.1, pel: 1, pierce: 9, range: 5.2, auto: 1, snd: 'flame', price: 110, kick: 0.1, sp: 'flame' },
  gl: { n: '유탄발사기', dmg: 170, rate: 0.9, mag: 4, rl: 2.8, spr: 0.02, pel: 1, pierce: 1, range: 12, auto: 0, snd: 'shotgun', price: 170, kick: 1.6, sp: 'gl' },
  tesla: { n: '테슬라건', dmg: 48, rate: 0.34, mag: 20, rl: 2.2, spr: 0, pel: 1, pierce: 6, range: 9, auto: 1, snd: 'zap2', price: 220, kick: 0.5, sp: 'tesla' },
  rifle: { n: '저격소총', dmg: 70, rate: 0.5, mag: 8, rl: 1.9, spr: 0.006, pel: 1, pierce: 4, range: 26, auto: 0, snd: 'rifle', price: 80, kick: 1.4 },
  mini: { n: '미니건', dmg: 11, rate: 0.045, mag: 120, rl: 3.2, spr: 0.12, pel: 1, pierce: 1, range: 15, auto: 1, snd: 'mini', price: 140, kick: 0.3 },
  rail: { n: '레일건', dmg: 260, rate: 1.0, mag: 5, rl: 2.4, spr: 0.002, pel: 1, pierce: 12, range: 30, auto: 0, snd: 'rail', price: 300, kick: 2 },
};
const WORDER = ['pistol', 'revolver', 'smg', 'shotgun', 'bow', 'ar', 'rifle', 'flame', 'mini', 'gl', 'tesla', 'rail'];
const ZT = {
  walker: { hp: 45, spd: 1.55, dmg: 9, r: 0.36, col: '#6f9f5c', skin: '#9cc48a', coin: 1 },
  runner: { hp: 26, spd: 3.3, dmg: 6, r: 0.3, col: '#b8a24a', skin: '#d8c77a', coin: 1 },
  tank: { hp: 280, spd: 1.0, dmg: 24, r: 0.56, col: '#4f6d7c', skin: '#87a7b5', coin: 4 },
  boss: { hp: 2000, spd: 1.25, dmg: 45, r: 0.95, col: '#7a2f4f', skin: '#b85a80', coin: 40 },
  spit: { hp: 60, spd: 1.35, dmg: 20, r: 0.38, col: '#7fae2e', skin: '#b6d65a', coin: 2 },
  crawl: { hp: 20, spd: 2.7, dmg: 5, r: 0.24, col: '#7a5a4a', skin: '#c9a48a', coin: 1 },
  boom: { hp: 95, spd: 1.25, dmg: 10, r: 0.46, col: '#c86a3a', skin: '#e0a070', coin: 2 },
  shield: { hp: 150, spd: 1.2, dmg: 13, r: 0.4, col: '#46607a', skin: '#8fb0a0', coin: 3 },
  stalk: { hp: 60, spd: 2.3, dmg: 16, r: 0.34, col: '#4a4668', skin: '#8d88b8', coin: 3 },
  scream: { hp: 120, spd: 1.3, dmg: 8, r: 0.36, col: '#b8a8c8', skin: '#e6dcef', coin: 4 },
  leap: { hp: 75, spd: 2.1, dmg: 12, r: 0.34, col: '#8a3a3a', skin: '#c97a6a', coin: 2 },
  split: { hp: 190, spd: 1.15, dmg: 14, r: 0.5, col: '#8a5a7a', skin: '#c99ab8', coin: 2 },
  boss2: { hp: 3200, spd: 0.95, dmg: 40, r: 1.05, col: '#6a8a2a', skin: '#a8c860', coin: 60 },
};

const isB = t => t === 'boss' || t === 'boss2';
// ───────────────── 상태 ─────────────────
let tile, obj, struct, decals = new Map(), ground, miniBase, gen, bench, gates, corpses = [];
const DC = 8; // 얼룩 조각 크기(칸)
function decalCtx(x, y) { const cx = Math.floor(x / DC), cy = Math.floor(y / DC), k = cx + ',' + cy; let d = decals.get(k); if (!d) { const c = document.createElement('canvas'); c.width = c.height = DC * 32; d = { c, g: c.getContext('2d'), cx, cy }; decals.set(k, d); } return d; }
// 협동: ROLE = 'solo' | 'host'(방장, 게임 계산) | 'guest'(방장 화면을 따라감)
let ROLE = 'solo', OP = {}, netTr = [], netBm = [], netEvQ = [], netT = 0, zid = 0, objSig = '', stSig = '', payQ = {}, myShots = [], lastSnapAt = 0;
const PCOL = [['#3a58a8', '#1d2c5e'], ['#c0463a', '#6e1f18'], ['#2f9a5a', '#155030'], ['#9a4ab8', '#4e1f64']];
const isG = () => ROLE === 'guest', isH = () => ROLE === 'host';
const allP = () => { const L = [P]; for (const q of Object.values(OP)) L.push(q); return L; };
const r1 = v => Math.round(v * 10) / 10;
let P, Z = [], parts = [], tracers = [], pops = [], drops = [];
let res, day, phase, phaseT, toSpawn, spawnT, dark = 0, kills = 0, shake = 0, running = false, over = false;
let flow = null, flowDirty = true, buildSel = null, hint = '', hintT = 0, lastHurt = 0;
const idx = (x, y) => y * MW + x;
const inMap = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;

// ───────────────── 맵 만들기 ─────────────────
function makeMap() {
  tile = new Uint8Array(MW * MH); obj = new Array(MW * MH).fill(null); struct = new Array(MW * MH).fill(null);
  const set = (x, y, t) => { if (inMap(x, y)) tile[idx(x, y)] = t; };
  const rect = (x0, y0, x1, y1, t) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, t); };
  const bld = (x0, y0, x1, y1) => { rect(x0, y0, x1, y1, T.WALL); rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1, T.FLOOR); };
  // 담장
  for (let x = 0; x < MW; x++) { set(x, 0, T.FENCE); set(x, MH - 1, T.FENCE); }
  for (let y = 0; y < MH; y++) { set(0, y, T.FENCE); set(MW - 1, y, T.FENCE); }
  // 길
  rect(46, 19, 49, MH - 2, T.PAVE); rect(1, 30, MW - 2, 33, T.PAVE); rect(12, 34, 15, MH - 2, T.PAVE); rect(80, 34, 83, MH - 2, T.PAVE); rect(88, 1, 91, 29, T.PAVE); rect(25, 21, 28, 29, T.PAVE);
  // 좀비 입구 (담장 틈)
  gates = [];
  const gate = (x0, y0, x1, y1, sx, sy) => { rect(x0, y0, x1, y1, T.PAVE); gates.push({ x0, y0, x1, y1, sx, sy }); };
  gate(12, MH - 1, 15, MH - 1, 0, -1); gate(46, MH - 1, 49, MH - 1, 0, -1); gate(80, MH - 1, 83, MH - 1, 0, -1); gate(0, 30, 0, 33, 1, 0); gate(MW - 1, 30, MW - 1, 33, -1, 0); gate(88, 0, 91, 0, 0, 1);
  // 본관
  bld(30, 3, 65, 18); rect(31, 11, 64, 11, T.WALL); rect(42, 4, 42, 10, T.WALL); rect(54, 4, 54, 10, T.WALL); rect(42, 12, 42, 17, T.WALL); rect(54, 12, 54, 17, T.WALL);
  for (const x of [35, 47, 59]) rect(x, 11, x + 1, 11, T.FLOOR); for (const x of [42, 54]) { rect(x, 7, x, 8, T.FLOOR); rect(x, 14, x, 15, T.FLOOR); }
  rect(46, 18, 49, 18, T.FLOOR); rect(33, 18, 34, 18, T.FLOOR); rect(61, 18, 62, 18, T.FLOOR);
  // 체육관
  bld(4, 4, 22, 20); rect(22, 11, 22, 13, T.FLOOR); rect(12, 20, 14, 20, T.FLOOR);
  // 급식실
  bld(72, 4, 86, 17); rect(78, 17, 80, 17, T.FLOOR); rect(72, 9, 72, 10, T.FLOOR); rect(86, 9, 86, 10, T.FLOOR);
  // 농구장 · 주차장 · 마당
  rect(4, 23, 22, 28, T.PAVE); rect(58, 40, 92, 62, T.PAVE); rect(40, 23, 56, 38, T.PAVE);
  gen = { x: 47, y: 26, w: 2, h: 2, hp: 1500, max: 1500, hitT: 0 };
  bench = { x: 51, y: 26 };
  bigMap(rect, bld, set);
  // 자원
  for (const [x0, x1, y0, y1] of [[32, 41, 5, 10], [43, 53, 5, 10], [55, 64, 5, 10], [32, 41, 12, 17], [43, 53, 13, 17], [55, 64, 12, 17]]) for (let y = y0 + 1; y <= y1 - 1; y += 2) for (let x = x0 + 1; x <= x1 - 1; x += 2) if (Math.random() < 0.75) addObj(x, y, 'desk');
  for (let x = 31; x <= 64; x += 2) if (tile[idx(x, 4)] === T.FLOOR && Math.random() < 0.55) addObj(x, 4, 'locker');
  for (let i = 0; i < 26; i++) { const x = ri(5, 21), y = ri(5, 19); if (!(y >= 10 && y <= 14) || x < 9) addObj(x, y, pick(['crate', 'crate', 'locker', 'bin'])); }
  for (let y = 6; y <= 14; y += 3) for (let x = 74; x <= 84; x += 3) if (Math.random() < .8) addObj(x, y, 'desk');
  for (const x of [73, 75, 77]) addObj(x, 5, 'vend'); addObj(56, 22, 'vend'); addObj(38, 22, 'vend'); addObj(24, 34, 'vend');
  for (let x = 60; x <= 90; x += 3) for (const y of [42, 45, 49, 52, 56, 59]) if (Math.random() < 0.5) addObj(x, y, 'car');
  for (let i = 0; i < 160; i++) { const x = ri(2, MW - 3), y = ri(2, MH - 3); if (tile[idx(x, y)] === T.GRASS && !nearBase(x, y, 8) && !(x >= 4 && x <= 40 && y >= 40 && y <= 62)) addObj(x, y, Math.random() < 0.72 ? (Math.random() < .3 ? 'pine' : Math.random() < .2 ? 'bush' : 'tree') : pick(['bench', 'crate', 'bin', 'pot', 'tire'])); }
  for (let i = 0; i < 10; i++) { const x = ri(5, 39), y = ri(41, 61); if (Math.random() < .5) addObj(x, y, 'crate'); }
  for (let y = gen.y - 4; y <= gen.y + 6; y++) for (let x = gen.x - 5; x <= gen.x + 7; x++) if (inMap(x, y)) obj[idx(x, y)] = null;
  moreObjs();
  P && (P.x = gen.x + 1, P.y = gen.y + 4);
  renderGround(); placeProps(); decals = new Map();
  flowDirty = true;
}
function nearBase(x, y, r) { return Math.abs(x - gen.x - 1) < r && Math.abs(y - gen.y - 1) < r; }
function addObj(x, y, type) { if (!inMap(x, y) || tile[idx(x, y)] === T.WALL || tile[idx(x, y)] === T.FENCE || obj[idx(x, y)]) return; obj[idx(x, y)] = { type, hp: OBJ[type].hp, max: OBJ[type].hp, hitT: 0, var: Math.random() }; }
function isBaseCell(x, y) { return x >= gen.x && x < gen.x + gen.w && y >= gen.y && y < gen.y + gen.h; }
function solidAt(x, y, forZombie) {
  if (!inMap(x, y)) return true; const t = tile[idx(x, y)]; if (t === T.WALL || t === T.FENCE || t === T.PROP) return true;
  if (obj[idx(x, y)]) return true; if (isBaseCell(x, y)) return true; if (x === bench.x && y === bench.y) return true;
  const s = struct[idx(x, y)]; if (s && BK[s.type].solid) return true; return false;
}

// 바닥 그림 (한 번만 그려둠)
function renderGround() {
  const S = 32; ground = document.createElement('canvas'); ground.width = MW * S; ground.height = MH * S; const c = ground.getContext('2d');
  const R = (sd => () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; })(7);
  const at = (x, y) => inMap(x, y) ? tile[idx(x, y)] : T.FENCE; const solidT = t => t === T.WALL || t === T.FENCE;
  // 잔디 바탕: 큰 얼룩 → 풀잎
  c.fillStyle = '#35602f'; c.fillRect(0, 0, MW * S, MH * S);
  for (let i = 0; i < 900; i++) { const x = R() * MW * S, y = R() * MH * S, r = 10 + R() * 50; const gr = c.createRadialGradient(x, y, 0, x, y, r); const l = R() < .5; gr.addColorStop(0, l ? 'rgba(110,150,70,.22)' : 'rgba(20,45,22,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 26000; i++) { const x = R() * MW * S, y = R() * MH * S; c.fillStyle = R() < .5 ? 'rgba(150,200,100,.35)' : 'rgba(18,40,18,.35)'; c.fillRect(x, y, 1.5, 3 + R() * 3); }
  for (let i = 0; i < 160; i++) { const x = R() * MW * S, y = R() * MH * S; c.fillStyle = ['#e8e080', '#f0f0f0', '#e890b0'][i % 3]; c.fillRect(x, y, 2.5, 2.5); }
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const t = tile[idx(x, y)], px = x * S, py = y * S;
    if (t === T.PAVE) { c.fillStyle = `hsl(222,7%,${36 + R() * 3}%)`; c.fillRect(px, py, S, S); for (let k = 0; k < 4; k++) { const off = (k % 2) * 8; for (let j = -1; j < 2; j++) { c.fillStyle = `hsl(222,7%,${33 + R() * 7}%)`; c.fillRect(px + off + j * 16 + 1, py + k * 8 + 1, 14, 6); } } if (R() < .12) { c.fillStyle = 'rgba(30,25,20,.25)'; c.beginPath(); c.ellipse(px + R() * S, py + R() * S, 6 + R() * 8, 3 + R() * 4, R() * 3, 0, 7); c.fill(); } }
    else if (t === T.FLOOR) { for (let k = 0; k < 4; k++) { c.fillStyle = `hsl(30,${30 + R() * 10}%,${33 + R() * 7}%)`; c.fillRect(px, py + k * 8, S, 8); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(px, py + k * 8 + 7, S, 1); c.fillRect(px + ((x * 7 + k * 13) % 4) * 8, py + k * 8, 1, 8); } c.fillStyle = 'rgba(255,240,210,.04)'; c.fillRect(px, py, S, S); }
    else if (t === T.WALL) {
      const southOpen = !solidT(at(x, y + 1));
      c.fillStyle = '#3e4560'; c.fillRect(px, py, S, S); c.fillStyle = '#4c5576'; c.fillRect(px + 2, py + 2, S - 4, (southOpen ? S * .55 : S) - 4); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(px, py, S, 2);
      if (southOpen) { const fy = py + S * .55; c.fillStyle = '#8a6a58'; c.fillRect(px, fy, S, S - S * .55); c.fillStyle = 'rgba(0,0,0,.28)'; for (let k = 0; k < 3; k++) { c.fillRect(px, fy + k * 5, S, 1); c.fillRect(px + ((k % 2) * 8 + 4), fy + k * 5, 1, 5); c.fillRect(px + ((k % 2) * 8 + 20), fy + k * 5, 1, 5); } if ((x * 5 + y) % 4 === 0 && at(x, y + 1) === T.FLOOR || (x % 3 === 1 && at(x, y + 1) !== T.FLOOR && y > 2 && y < 15)) { c.fillStyle = '#9fd3ff'; c.fillRect(px + 7, fy + 2, 18, 9); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(px + 8, fy + 3, 6, 3); } c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(px, py + S - 2, S, 2); }
    }
    else if (t === T.FENCE) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(px, py + S * .55, S, S * .45); c.strokeStyle = 'rgba(190,200,215,.6)'; c.lineWidth = 1.3; c.beginPath(); for (let k = -S; k < S * 2; k += 7) { c.moveTo(px + k, py); c.lineTo(px + k - S, py + S); c.moveTo(px + k - S, py); c.lineTo(px + k, py + S); } c.save(); c.beginPath(); c.rect(px, py, S, S); c.clip(); c.stroke(); c.restore(); c.fillStyle = '#7a8292'; c.fillRect(px + 13, py + 2, 6, S - 4); c.fillStyle = '#a8b0be'; c.fillRect(px + 13, py + 2, 6, 4); c.fillStyle = '#5a6272'; c.fillRect(px, py + 3, S, 3); }
  }
  // 벽·담 아래 그늘(AO)
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const t = tile[idx(x, y)]; if (solidT(t)) continue; const px = x * S, py = y * S;
    if (solidT(at(x, y - 1))) { const gr = c.createLinearGradient(0, py, 0, py + S * .7); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(px, py, S, S * .7); }
    if (solidT(at(x - 1, y))) { const gr = c.createLinearGradient(px, 0, px + S * .4, 0); gr.addColorStop(0, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(px, py, S * .4, S); }
    if (solidT(at(x + 1, y))) { const gr = c.createLinearGradient(px + S, 0, px + S * .6, 0); gr.addColorStop(0, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(px + S * .6, py, S * .4, S); }
    // 잔디-길 경계 흙
    if (t === T.PAVE) for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) if (at(x + dx, y + dy) === T.GRASS) { c.fillStyle = 'rgba(60,50,30,.25)'; c.fillRect(px + (dx > 0 ? S - 3 : 0), py + (dy > 0 ? S - 3 : 0), dx ? 3 : S, dy ? 3 : S); }
  }
  // 운동장 · 주차선 · 마당
  // 축구장
  c.fillStyle = 'rgba(80,140,60,.25)'; for (let x = 4; x < 40; x += 4) c.fillRect(x * S, 41 * S, 2 * S, 21 * S);
  c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 3; c.strokeRect(5 * S, 42 * S, 34 * S, 19 * S); c.beginPath(); c.moveTo(22 * S, 42 * S); c.lineTo(22 * S, 61 * S); c.stroke(); c.beginPath(); c.arc(22 * S, 51.5 * S, 3 * S, 0, 7); c.stroke();
  c.strokeRect(5 * S, 47 * S, 4 * S, 9 * S); c.strokeRect(35 * S, 47 * S, 4 * S, 9 * S);
  c.strokeStyle = '#e8e8e8'; c.lineWidth = 5; c.strokeRect(4 * S, 49.5 * S, 1 * S, 4 * S); c.strokeRect(39 * S, 49.5 * S, 1 * S, 4 * S);
  // 농구장
  c.fillStyle = 'rgba(200,90,50,.35)'; c.fillRect(4 * S, 23 * S, 19 * S, 6 * S); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2.5; c.strokeRect(4.5 * S, 23.5 * S, 18 * S, 5 * S); c.beginPath(); c.moveTo(13.5 * S, 23.5 * S); c.lineTo(13.5 * S, 28.5 * S); c.stroke(); c.beginPath(); c.arc(13.5 * S, 26 * S, 1.3 * S, 0, 7); c.stroke(); c.beginPath(); c.arc(4.5 * S, 26 * S, 2.5 * S, -1.57, 1.57); c.stroke(); c.beginPath(); c.arc(22.5 * S, 26 * S, 2.5 * S, 1.57, 4.71); c.stroke();
  for (const hx of [5, 22]) { c.fillStyle = '#e8e8e8'; c.fillRect(hx * S - 3, 25.5 * S, 6, S); c.strokeStyle = '#ff6a2a'; c.lineWidth = 3; c.beginPath(); c.arc((hx + (hx < 10 ? .5 : -.5)) * S, 26 * S, 8, 0, 7); c.stroke(); }
  // 주차선
  c.strokeStyle = 'rgba(255,220,120,.55)'; c.lineWidth = 2; for (let x = 59; x <= 92; x += 3) for (const [a, b] of [[41, 43.5], [44, 46.5], [48, 50.5], [51, 53.5], [55, 57.5], [58, 60.5]]) { c.beginPath(); c.moveTo(x * S, a * S); c.lineTo(x * S, b * S); c.stroke(); }
  // 화단
  for (const [fx, fy, fw] of [[31, 19, 13], [52, 19, 13]]) { c.fillStyle = '#5a3e28'; c.fillRect(fx * S, fy * S + 6, fw * S, S - 12); for (let k = 0; k < fw * 6; k++) { c.fillStyle = ['#ff7aa8', '#ffd166', '#ffffff', '#c58aff'][k % 4]; c.beginPath(); c.arc(fx * S + 4 + k * 5.2, fy * S + 10 + (k % 3) * 5, 2.4, 0, 7); c.fill(); c.fillStyle = '#3e7a34'; c.fillRect(fx * S + 3 + k * 5.2, fy * S + 13 + (k % 3) * 5, 2, 4); } }
  c.strokeStyle = 'rgba(255,200,40,.55)'; c.lineWidth = 4; c.setLineDash([12, 10]); c.strokeRect((gen.x - 1.5) * S, (gen.y - 1.5) * S, (gen.w + 3) * S, (gen.h + 3) * S); c.setLineDash([]);
  c.save(); c.translate((gen.x + 1) * S, (gen.y + 1) * S); c.strokeStyle = 'rgba(255,200,40,.09)'; c.lineWidth = 7; for (let r = 2; r < 5; r++) { c.beginPath(); c.arc(0, 0, r * S, 0, 7); c.stroke(); } c.restore();
  c.font = '900 22px "Black Han Sans", sans-serif'; c.fillStyle = 'rgba(255,255,255,.14)'; c.textAlign = 'center'; c.fillText('오량고등학교 본관', 48 * S, 11.7 * S);
  c.font = '900 16px "Black Han Sans", sans-serif'; c.fillStyle = 'rgba(255,255,255,.12)'; c.fillText('체육관', 13 * S, 12.4 * S); c.fillText('급식실', 79 * S, 11.4 * S); c.fillText('교직원 주차장', 75 * S, 47.3 * S); c.fillText('운동장', 22 * S, 45 * S);
  // 정적 미니맵
  miniBase = document.createElement('canvas'); miniBase.width = 150; miniBase.height = 104; const m = miniBase.getContext('2d'), sx = 150 / MW, sy = 104 / MH;
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const t = tile[idx(x, y)]; m.fillStyle = solidT(t) ? 'rgba(200,210,230,.45)' : t === T.PAVE ? 'rgba(140,150,170,.18)' : t === T.FLOOR ? 'rgba(180,140,100,.2)' : 'rgba(60,110,60,.15)'; m.fillRect(x * sx, y * sy, sx + .3, sy + .3); }
}
// ───────────────── 길찾기 (발전기까지 거리장) ─────────────────
function buildFlow() {
  const INF = 1e9, d = new Float64Array(MW * MH).fill(INF); const heap = [];
  const push = (i, v) => { heap.push([v, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const popH = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  for (let y = gen.y - 1; y <= gen.y + gen.h; y++) for (let x = gen.x - 1; x <= gen.x + gen.w; x++) if (!isBaseCell(x, y)) { d[idx(x, y)] = 0; push(idx(x, y), 0); }
  const cost = (x, y) => { const t = tile[idx(x, y)]; if (t === T.PROP || t === T.WALL || t === T.FENCE || obj[idx(x, y)] || isBaseCell(x, y) || (x === bench.x && y === bench.y)) return INF; const s = struct[idx(x, y)]; if (s && BK[s.type].solid) return 6 + s.hp / 60; return 1; };
  const N8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [1, -1, 1.41], [-1, 1, 1.41], [-1, -1, 1.41]];
  while (heap.length) {
    const [v, i] = popH(); if (v > d[i]) continue; const x = i % MW, y = (i / MW) | 0;
    for (const [dx, dy, w] of N8) { const nx = x + dx, ny = y + dy; if (!inMap(nx, ny)) continue; if (dx && dy && (cost(x + dx, y) >= INF || cost(x, y + dy) >= INF)) continue; const c = cost(nx, ny); if (c >= INF) continue; const nv = v + c * w; const j = idx(nx, ny); if (nv < d[j]) { d[j] = nv; push(j, nv); } }
  }
  flow = d; flowDirty = false;
}

// ───────────────── 시작 ─────────────────
function newGame(seed) {
  P = { x: 0, y: 0, vx: 0, vy: 0, r: 0.34, hp: 100, max: 100, gren: 2, ang: 0, w: 'pistol', own: { pistol: 1 }, lv: { pistol: 0 }, ammo: { pistol: 12 }, fireT: 0, rlT: 0, dead: 0, inv: 0, kick: 0, step: 0 };
  const R0 = Math.random; if (seed != null) { let a = seed >>> 0; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  try { makeMap(); } finally { Math.random = R0; }
  const myC = ROLE === 'solo' ? 0 : NFN.myC; P.x = gen.x + 1 + myC * .9; P.y = gen.y + 4.5; P.c = myC; P.pl = true; initChar(); P.id = ROLE === 'solo' ? 'me' : NFN.uid; P.n = myNick();
  OP = {}; netTr = []; netBm = []; netEvQ = []; objSig = ''; stSig = ''; payQ = {}; myShots = []; zid = 0;
  Z = []; parts = []; tracers = []; pops = []; drops = []; corpses = []; litCache = new Map();
  res = { w: 12, s: 6, c: 0 }; day = 1; perk = { dmg: 1, spd: 1, rl: 1, tur: 1, wall: 1, loot: 0 }; tm = { tur: 0, gen: 0, shock: 0 }; shockT = 0; nades = []; drop = null; paused = false; moving = null; rain = 0; kills = 0; over = false; dark = 0;
  zones = []; pings = []; ST = newStat(); won = false; bCat = 0; hurtDir = null;
  startDay(true); running = true; buildBar(); hud(); if (isG()) toSpawn = []; TUT.begin();
}
// 낮 길이: 뒤로 갈수록 할 일이 많아져서 같이 길어짐 (1일차 100초 → 9일차부터 180초)
const dayLen = d => Math.min(180, 90 + 10 * d);
// 재료 배율: 날이 갈수록 물건에서 재료가 더 나옴
const waveCnt = (n, k) => Math.round((14 + 8 * (n - 1) + (n > 1 && n < 5 ? 7 : 0)) * (n % 5 ? 1 : .85) * (1 + .25 * k)); // 보스 밤은 잡몹이 조금 적음
const matMul = () => Math.min(2.1, 1.35 + .08 * (day - 1));
const nMat = v => { v *= matMul(); return Math.floor(v) + (Math.random() < v % 1 ? 1 : 0); };
function startDay(first) {
  phase = 'day'; phaseT = dayLen(day); dropAt = day >= 2 ? rnd(12, 35) : -1;
  if (!first) { setTimeout(offerPerk, 1400); netKick(); if (day >= 2) dropAt = rnd(12, 35); gsnd('dawn'); banner(`${day}일차 아침`, '#ffd166', '살아남았다! 재료를 모으고 방어를 보강해'); const bonus = 10 * (day - 1); res.c += bonus; { const cb = allP().reduce((a, q) => a + (CH[q.ch]?.m.coin || 0), 0); if (cb) { res.c += cb; later.push({ t: .7, f: () => popAt(P.x, P.y - 1.6, `축제 예산 +${cb} 코인`, '#ff8a94') }); } } const sw = 6 + 2 * day, ss = 5 + 2 * day; res.w += sw; res.s += ss; for (const d of drops) d.t = Math.min(d.t, 1); popAt(P.x, P.y - 1, `보급 · 코인 +${bonus} 나무 +${sw} 고철 +${ss}`, '#ffd166'); regrow(); }
  else banner('1일차 아침', '#ffd166', '해 지기 전에 방어를 준비해');
  for (const z of Z) z.hp = 0;
  onDawn(first);
}
function regrow() { let n = 0; for (let i = 0; i < 2000 && n < Math.min(75, 40 + 4 * day); i++) { const x = ri(2, MW - 3), y = ri(2, MH - 3); if ((tile[idx(x, y)] === T.GRASS || tile[idx(x, y)] === T.FLOOR) && !obj[idx(x, y)] && !struct[idx(x, y)] && !nearBase(x, y, 5) && dist(x, y, P.x, P.y) > 3) { addObj(x, y, tile[idx(x, y)] === T.FLOOR ? pick(['desk', 'desk', 'locker', 'shelf', 'pc']) : (Math.random() < .7 ? 'tree' : pick(['crate', 'crate', 'tire', 'drum', 'ammo', 'medbox']))); n++; } } flowDirty = true; }
const dmS = () => (1 + 0.07 * (day - 1)) * DIFF[diff].dmg; // 좀비 공격력도 날마다 조금씩
function startNight() {
  phase = 'night'; const n = day, k = allP().length - 1, co = 1 + .2 * k, D = DIFF[diff], hpS = (1 + 0.18 * (n - 1) + 0.015 * (n - 1) * (n - 1) + .25 * Math.max(0, n - 10)) * co * D.hp;
  toSpawn = waveList(n, waveCnt(n, k)).map(t => ({ t, hpS })); rain = n >= 2 && Math.random() < .45 ? 1 : 0;
  for (const b of bossOf(n)) toSpawn.splice(toSpawn.length / 2 | 0, 0, { t: b, hpS: (1 + 0.65 * Math.floor(n / 5 - 1) * (b === 'boss' ? 1 : .4)) * co * D.hp });
  spawnT = 2; gsnd('siren'); const nw = newOf(n); banner(`${n}번째 밤`, '#ff4d5e', n % 5 === 0 ? '거대한 놈이 온다' : nw.length ? '새로운 좀비 · ' + nw.map(t => ZINFO[t].n).join(' · ') : '놈들이 몰려온다');
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function spawnZ(t, hpS, at) {
  if (at) { const d = ZT[t]; Z.push({ id: ++zid, x: at.x, y: at.y, vx: 0, vy: 0, t, hp: d.hp * hpS, max: d.hp * hpS, r: d.r, spd: d.spd * rnd(.9, 1.12), atkT: .5, hitT: 0, ang: 0, wob: Math.random() * 6, groanT: rnd(2, 8), slow: 0 }); return; }
  const gt = pick(gates); const x = rnd(gt.x0 + .5, gt.x1 + .5) + gt.sx * .6, y = rnd(gt.y0 + .5, gt.y1 + .5) + gt.sy * .6;
  const d = ZT[t]; Z.push({ id: ++zid, x, y, vx: 0, vy: 0, t, hp: d.hp * hpS, max: d.hp * hpS, r: d.r, spd: d.spd * rnd(.9, 1.12), atkT: 0, hitT: 0, ang: 0, wob: Math.random() * 6, groanT: rnd(2, 8), slow: 0 });
  const nz = Z[Z.length - 1]; if (day >= 5 && !isB(t) && t !== 'crawl' && Math.random() < .05 + day * .003) { nz.elite = 1; nz.hp = nz.max = nz.hp * 2.6; nz.r *= 1.15; }
  if (isB(t)) { gsnd('boss'); shake = 1.2; banner(ZINFO[t].n + ' 등장!', '#ff3048', ZINFO[t].d); }
}

// ───────────────── 입력 ─────────────────
const K = {}; let mouse = { x: 0, y: 0, down: false }, mouseW = { x: 0, y: 0 };
addEventListener('keydown', e => {
  if (!running) return; if (menuPause && e.code !== 'Escape' && e.code !== 'KeyP') return; K[e.code] = true;
  if (e.code === 'KeyR') { if (inGateMode()) rotGate(); else reload(); } if (e.code === 'KeyQ') swapW(); if (e.code === 'KeyE' && !STY.useE()) tryShop();
  if (e.code.startsWith('Digit')) { const n = +e.code.slice(5) - 1, CB = BUILD.filter(b => b.cat === bCat); if (CB[n]) selBuild(buildSel === CB[n].id ? null : CB[n].id); else if (n === CB.length) selBuild(buildSel === 'tool' ? null : 'tool'); }
  if (e.code === 'KeyG') useTool(); if (e.code === 'KeyT') nextTool(); if (e.code === 'KeyF' || e.code === 'Space') { e.preventDefault(); useSkill(); } if (e.code === 'KeyV') melee(); if (e.code === 'KeyN') skipDay(); if (e.code === 'KeyH') repairAll(); if (e.code === 'KeyB') sendPing(); if (e.code === 'KeyC') selBuild(buildSel === 'tool' ? null : 'tool'); if (e.code === 'KeyZ' || e.code === 'Tab') { e.preventDefault(); setCat((bCat + 1) % 3); }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (e.code === 'Escape' && (buildSel || !$('shop').hidden || !$('mng').hidden)) { selBuild(null); $('shop').hidden = true; $('mng').hidden = true; } else if ($('perk').hidden) togglePause(); }
});
addEventListener('keyup', e => { K[e.code] = false; });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
cv.addEventListener('mousedown', e => { if (TOUCH) return; mouse.x = e.clientX; mouse.y = e.clientY; if (!$('mng').hidden && buildSel !== 'tool') $('mng').hidden = true; if (e.button === 1) { e.preventDefault(); sendPing(); return; } if (e.button === 2) { selBuild(null); return; } if (buildSel) { placeBuild(); return; } mouse.down = true; });
addEventListener('mouseup', () => { mouse.down = false; });
addEventListener('wheel', e => { if (running && !buildSel) swapW(e.deltaY > 0 ? 1 : -1); });
// 터치: 왼쪽 = 이동 스틱, 오른쪽 = 조준+자동 사격 / 건설 모드면 누른 칸에 설치
const TS = { L: null, R: null };
cv.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) { if (t.clientX < innerWidth * 0.45 && !TS.L) TS.L = { id: t.identifier, ox: t.clientX, oy: t.clientY, x: t.clientX, y: t.clientY }; else if (!TS.R) { if (buildSel) { mouse.x = t.clientX; mouse.y = t.clientY; placeBuild(); continue; } TS.R = { id: t.identifier, ox: t.clientX, oy: t.clientY, x: t.clientX, y: t.clientY }; } } }, { passive: false });
cv.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { for (const k of ['L', 'R']) if (TS[k] && TS[k].id === t.identifier) { TS[k].x = t.clientX; TS[k].y = t.clientY; } } }, { passive: false });
const tEnd = e => { for (const t of e.changedTouches) for (const k of ['L', 'R']) if (TS[k] && TS[k].id === t.identifier) TS[k] = null; };
cv.addEventListener('touchend', tEnd); cv.addEventListener('touchcancel', tEnd);
$('tReload').onclick = () => reload(); $('tNade').onclick = () => useTool(); $('tSwap').onclick = () => swapW(); $('tShop').onclick = () => tryShop();
$('tBuild').onclick = () => { const ids = [...BUILD.filter(b => b.cat === bCat).map(b => b.id), 'tool']; const i = buildSel ? ids.indexOf(buildSel) : -1; selBuild(i + 1 < ids.length ? ids[i + 1] : null); };
$('mute').onclick = () => { SND.on = !SND.on; $('mute').classList.toggle('off', !SND.on); }; $('mute').classList.toggle('off', !SND.on);
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { b.closest('.modal').hidden = true; });

// ───────────────── 카메라 ─────────────────
let SC = 40, camX = 0, camY = 0;
function resize() { const dpr = Math.min(OPT.gfx ? 1.5 : 1, typeof QS === 'function' ? QS() : devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); SC = clamp(Math.min(innerWidth / 18, innerHeight / 11), 28, 80); light.width = Math.ceil(innerWidth / 3.5); light.height = Math.ceil(innerHeight / 3.5); }
const light = document.createElement('canvas'), lg = light.getContext('2d');
addEventListener('resize', resize);
const W2S = (x, y) => [(x - camX) * SC + innerWidth / 2, (y - camY) * SC + innerHeight / 2];
const S2W = (x, y) => [(x - innerWidth / 2) / SC + camX, (y - innerHeight / 2) / SC + camY];

// ───────────────── 플레이어 ─────────────────
function W() { return WEAP[P.w]; }
function wDmg(id) { return WEAP[id].dmg * (1 + 0.25 * (P.lv[id] || 0)) * perk.dmg * CM().dmg * (P.bufT > 0 ? 1.4 : 1); }
function reload() { const w = W(); if (P.rlT > 0 || P.ammo[P.w] >= w.mag || P.dead > 0) return; P.rlT = w.rl; SND.play('reload'); }
function swapW(dir = 1) { const own = WORDER.filter(k => P.own[k]); if (own.length < 2) return; const i = own.indexOf(P.w); P.w = own[(i + dir + own.length) % own.length]; P.rlT = 0; P.fireT = 0.15; SND.play('reload'); hud(); }
function tryShop() { if (phase !== 'day') { showHint('작업대는 낮에만 쓸 수 있어'); SND.play('nope'); return; } if (dist(P.x, P.y, bench.x + .5, bench.y + .5) > 2.4) { showHint('작업대(발전기 옆) 가까이 가서 E'); return; } openShop(); }
function shoot() {
  const w = W();
  if (P.rlT > 0 || P.fireT > 0 || P.dead > 0) return;
  if (P.ammo[P.w] <= 0) { SND.play('empty'); P.fireT = 0.25; reload(); return; }
  const rap = P.rapT > 0; if (!rap) P.ammo[P.w]--; P.fireT = w.rate / (rap ? 1.8 : 1); ST.shots++; P.kick = Math.min(1, P.kick + w.kick * 0.4); shake = Math.min(0.6, shake + w.kick * 0.08);
  const mx = P.x + Math.cos(P.ang) * 0.75, my = P.y + Math.sin(P.ang) * 0.75;
  const crit = Math.random() < CM().crit, D0 = wDmg(P.w) * (crit ? 2 : 1); if (crit) popAt(P.x, P.y - .9, '치명타!', '#ffd166');
  const angs = []; for (let k = 0; k < w.pel; k++) { const a = P.ang + rnd(-w.spr, w.spr) * (1 + P.kick * 0.5); angs.push(Math.round(a * 1000) / 1000); if (w.sp) spFire(w.sp, mx, my, a, D0, w.range, P.id); else fireRay(mx, my, a, D0, w.range, w.pierce, true, P.id, k ? '' : w.snd); }
  if (isG()) myShots.push([r1(mx), r1(my), angs, Math.round(D0 * 10) / 10, w.range, w.pierce, w.snd, w.sp || '']);
  STY.noise(P.x, P.y); SND.play(w.snd, 1); muzzle(mx, my, P.ang, 1); parts.push({ x: mx, y: my, vx: Math.cos(P.ang) * .8 + rnd(-.3, .3), vy: Math.sin(P.ang) * .8 + rnd(-.3, .3), life: .5, t: 0, c: '#c8c8c8', s: .1, type: 'smoke' });
  for (let i = 0; i < 1; i++) parts.push({ x: P.x, y: P.y, vx: Math.cos(P.ang + 1.6) * rnd(2, 3), vy: Math.sin(P.ang + 1.6) * rnd(2, 3), life: .5, t: 0, c: '#e8c35a', s: .08, type: 'case', z: 0, vz: rnd(2, 3) });
  if (P.ammo[P.w] === 0) setTimeout(reload, 120);
  hud();
}
let flashes = [];
function muzzle(x, y, a, s) { flashes.push({ x, y, a, t: 0, life: 0.06, s }); }
// 총알: 벽·자원에 막히고 좀비를 관통 수만큼 맞힘
function fireRay(x, y, a, dmg, range, pierce, byPlayer, own = '', snd = '') {
  const dx = Math.cos(a), dy = Math.sin(a); let len = range, hitObj = null, hitBar = null;
  // 벽·자원까지 거리 (작은 걸음으로)
  for (let t = 0; t < range; t += 0.12) { const cx = Math.floor(x + dx * t), cy = Math.floor(y + dy * t); if (!inMap(cx, cy)) { len = t; break; } const tt = tile[idx(cx, cy)]; if (tt === T.WALL || tt === T.FENCE || tt === T.PROP) { len = t; break; } const o = obj[idx(cx, cy)]; if (o) { len = t; hitObj = [cx, cy]; break; } const sb = byPlayer && struct[idx(cx, cy)]; if (sb && sb.type === 'barrel') { len = t; hitBar = [cx, cy]; break; } }
  // 좀비
  const hits = [];
  for (const z of Z) { if (z.hp <= 0) continue; const ox = z.x - x, oy = z.y - y; const p = ox * dx + oy * dy; if (p < 0 || p > len) continue; const q = Math.abs(ox * dy - oy * dx); if (q < z.r + 0.05) hits.push([p, z]); }
  hits.sort((a, b) => a[0] - b[0]);
  let n = 0, end = len;
  for (const [p, z] of hits) { z.lh = own; hurtZ(z, dmg, dx, dy, byPlayer); n++; if (n >= pierce) { end = p; break; } }
  if (n < pierce && hitObj) hitObject(hitObj[0], hitObj[1], dmg, x + dx * len, y + dy * len);
  else if (n < pierce && hitBar) { if (!isG()) breakStruct(hitBar[0], hitBar[1]); }
  else if (n < pierce && end === len) for (let i = 0; i < 3; i++) parts.push({ x: x + dx * len, y: y + dy * len, vx: rnd(-3, 3) - dx * 2, vy: rnd(-3, 3) - dy * 2, life: .25, t: 0, c: '#ffd27a', s: .05, type: 'spark' });
  tracers.push({ x, y, x2: x + dx * end, y2: y + dy * end, t: 0, life: byPlayer ? 0.07 : 0.06, c: byPlayer ? '#fff3c0' : '#9fe8ff' });
  if (isH() && netTr.length < 60) netTr.push([r1(x), r1(y), r1(x + dx * end), r1(y + dy * end), own, snd]);
}
function hitObject(cx, cy, dmg, hx, hy) {
  const o = obj[idx(cx, cy)]; if (!o) return; if (!isG()) o.hp -= dmg; o.hitT = 0.12; const def = OBJ[o.type];
  SND.play(def.snd, 0.6, pan(hx)); for (let i = 0; i < 4; i++) parts.push({ x: hx, y: hy, vx: rnd(-3, 3), vy: rnd(-3, 3), life: .4, t: 0, c: def.snd === 'wood' ? '#b07a42' : '#aab4c2', s: .07, type: 'chip' });
  if (o.hp <= 0) {
    obj[idx(cx, cy)] = null; flowDirty = true; objBreakFx(cx, cy, def); if (def.boom) setTimeout(() => { if (running) boom(cx + .5, cy + .5, 2.8, 160); }, 60);
    for (const [k, v] of Object.entries(def.drop)) for (let i = 0, m = k === 'w' || k === 's' ? nMat(v) : v; i < m; i++) drops.push({ x: cx + .5 + rnd(-.3, .3), y: cy + .5 + rnd(-.3, .3), vx: rnd(-2.5, 2.5), vy: rnd(-2.5, 2.5), k, t: 0 });
  }
}
function objBreakFx(cx, cy, def) {
  { const hx = cx + .5; SND.play('breakw', 0.8, pan(hx));
    for (let i = 0; i < 10; i++) parts.push({ x: cx + .5, y: cy + .5, vx: rnd(-5, 5), vy: rnd(-5, 5), life: rnd(.6, 1), t: 0, c: def.snd === 'wood' ? (i % 2 ? '#9a6a3a' : '#c8945a') : (i % 2 ? '#8a94a2' : '#c5ccd6'), s: rnd(.12, .22), type: 'debris', rot: rnd(0, 6), vr: rnd(-12, 12), z: 0, vz: rnd(3, 6) });
    for (let i = 0; i < 6; i++) parts.push({ x: cx + .5 + rnd(-.3, .3), y: cy + .5 + rnd(-.3, .3), vx: rnd(-1, 1), vy: rnd(-1, 1), life: .8, t: 0, c: '#d8d0c0', s: .18, type: 'dust' }); hitstop = 0.03;
    shake = Math.min(.5, shake + .15);
  }
}
const pan = x => clamp((x - camX) / 14, -1, 1);
function hurtZ(z, dmg, dx, dy, byPlayer) {
  dmg = hurtMod(z, dmg, dx, dy);
  if (!byPlayer && (z.t === 'tank' || isB(z.t))) dmg *= .5; // 두꺼운 놈은 포탑 탄이 잘 안 박힘
  if (!isG()) z.hp -= dmg; z.hitT = 0.1; const kb = isB(z.t) ? 0.02 : z.t === 'tank' ? 0.15 : 0.6; z.vx += dx * kb * 6; z.vy += dy * kb * 6;
  SND.play('hit', 0.35, pan(z.x));
  for (let i = 0; i < 4; i++) parts.push({ x: z.x, y: z.y, vx: dx * rnd(1, 4) + rnd(-1.5, 1.5), vy: dy * rnd(1, 4) + rnd(-1.5, 1.5), life: .45, t: 0, c: '#5a1a1f', s: .08, type: 'blood' });
  popAt(z.x + rnd(-.2, .2), z.y - z.r - .2, Math.round(dmg), z.hp <= 0 ? '#ffd166' : '#fff'); flashes.push({ x: z.x - dx * z.r, y: z.y - dy * z.r, a: Math.atan2(-dy, -dx), t: 0, life: .05, s: .45 });
  if (z.hp <= 0 && !isG()) killZ(z);
}
function killZ(z) {
  onKill(z);
  if (!isG()) kills++; const d = ZT[z.t]; SND.play('die', isB(z.t) ? 1.5 : 0.7, pan(z.x)); hitstop = isB(z.t) ? 0.2 : 0.035; shake = Math.min(1, shake + (z.t === 'tank' ? .3 : .12));
  for (let i = 0; i < 5; i++) parts.push({ x: z.x, y: z.y, vx: rnd(-4, 4), vy: rnd(-4, 4), life: rnd(.5, .8), t: 0, c: i % 2 ? d.skin : z.shirt || d.col, s: rnd(.1, .18), type: 'debris', rot: rnd(0, 6), vr: rnd(-10, 10), z: 0, vz: rnd(2, 5) });
  for (let i = 0; i < (isB(z.t) ? 40 : 12); i++) parts.push({ x: z.x, y: z.y, vx: rnd(-4, 4), vy: rnd(-4, 4), life: .6, t: 0, c: i % 2 ? '#4a1418' : d.col, s: .1, type: 'blood' });
  splat(z.x, z.y, z.r * (isB(z.t) ? 2.2 : 1.6)); corpses.push({ x: z.x, y: z.y, ang: z.ang + rnd(-.5, .5), t: 0, z: { ...z, hitT: 0 } }); if (corpses.length > 40) corpses.shift();
  if (isG()) return;
  for (let i = 0; i < d.coin * (z.elite ? 4 : 1); i++) drops.push({ x: z.x, y: z.y, vx: rnd(-2, 2), vy: rnd(-2, 2), k: 'c', t: 0 });
  if (Math.random() < 0.2) drops.push({ x: z.x, y: z.y, vx: rnd(-2, 2), vy: rnd(-2, 2), k: Math.random() < .5 ? 'w' : 's', t: 0 });
  if (isB(z.t)) { shake = 1.5; res.c += 20; }
  onKillHost(z);
}
function splat(x, y, r) { const d = decalCtx(x, y), ox = d.cx * DC * 32, oy = d.cy * DC * 32, c = d.g; c.save(); c.globalAlpha = 0.5; for (let i = 0; i < 8; i++) { c.fillStyle = i % 3 ? '#3a1014' : '#2a2a12'; c.beginPath(); c.ellipse((x + rnd(-r, r) * .7) * 32 - ox, (y + rnd(-r, r) * .7) * 32 - oy, rnd(.15, .45) * r * 32, rnd(.1, .3) * r * 32, rnd(0, 3), 0, 7); c.fill(); } c.restore(); }
// ───────────────── 건설 ─────────────────
function pay(c, fn, act) {
  if (!isG()) { if ((c.c || 0) > res.c || (c.w || 0) > res.w || (c.s || 0) > res.s) { SND.play('nope'); return; } res.c -= c.c || 0; res.w -= c.w || 0; res.s -= c.s || 0; if (act) hostAct(act); fn && fn(); hud(); return; }
  const rid = Math.random().toString(36).slice(2, 8); payQ[rid] = fn || (() => {}); NFN.ev({ k: 'pay', rid, c, a: act || '' });
}
const TMAX = { tur: 6, gen: 10, shock: 5 };
const tmCost = { tur: l => 60 + 50 * l, gen: l => 50 + 40 * l, shock: l => 120 + 90 * l };
function hostAct(a) {
  if (a === 'gfix') gen.hp = Math.min(gen.max, gen.hp + 300);
  else if (a === 'tur' || a === 'shock') tm[a] = Math.min(TMAX[a], tm[a] + 1);
  else if (a === 'gen') { tm.gen++; gen.max += 300; gen.hp = Math.min(gen.max, gen.hp + 300); }
  else if (a === 'wood') res.w += 12;
  else if (a === 'scrap') res.s += 10;
  else if (a === 'drop' && !drop) spawnDrop();
}
function canPay(c) { return (c.w || 0) <= res.w && (c.s || 0) <= res.s && (c.c || 0) <= res.c; }
function takeCost(c) { res.w -= c.w || 0; res.s -= c.s || 0; res.c -= c.c || 0; }
function nTurret() { let n = 0; for (let i = 0; i < MW * MH; i++) if (struct[i] && isTur(struct[i].type)) n++; if (moving && !moving.g && isTur(moving.s.type)) n++; return n; }
function buildCost(id, ch = P.ch) { const c = BK[id].cost, k = ch === 'eng' ? .8 : 1, f = v => Math.ceil((v || 0) * k); if (!isTur(id)) return { w: f(c.w), s: f(c.s), c: f(c.c) }; const n = nTurret(); return { w: f(c.w), s: f(c.s + 4 * n), c: f(15 * n + (id === 'teslat' ? 25 : id === 'flamet' ? 10 : 0)) }; }
const MAXLV = 5, NOUP = { mine: 1, lamp: 1, barrel: 1, drone: 1, wire: 1 };
function upCost(st) { const c = costMul(BK[st.type].cost, st.lv + .5); c.c = (isTur(st.type) ? [30, 70, 130, 220] : [0, 0, 40, 80])[st.lv - 1] || 0; return c; }
function selBuild(id) { gRot = null; if (buildSel === 'move' && id !== 'move' && moving) { if (!moving.g) putStruct(moving.s, moving.i % MW, (moving.i / MW) | 0, moving.s.o); moving = null; flowDirty = true; } $('mng').hidden = true; buildSel = id; document.querySelectorAll('.bt').forEach(b => b.classList.toggle('on', b.dataset.id === id)); if (id === 'tool') showHint('구조물을 눌러서 수리·강화·이동·철거'); else if (id === 'move') showHint('옮길 곳을 누르기 · 우클릭/ESC 취소'); else if (id) showHint(TOUCH ? '설치할 곳을 누르기 · 건설 버튼 다시 누르면 다음/취소' : '클릭으로 설치 · 우클릭/ESC 취소'); }
let moving = null;
const costMul = (c, k) => ({ w: Math.ceil((c.w || 0) * k), s: Math.ceil((c.s || 0) * k) });
const costTxt = c => (c.w ? `<span class="wood"></span>${c.w} ` : '') + (c.s ? `<span class="scrap"></span>${c.s} ` : '') + (c.c ? `<span class="coin"></span>${c.c}` : '');
function openMng(x, y) {
  const st = inMap(x, y) && struct[idx(x, y)]; const M = $('mng'); if (!st) { SND.play('nope'); showHint('구조물을 눌러줘'); return; } if (isGate(st)) { x = st.i0 % MW; y = (st.i0 / MW) | 0; }
  if (dist(x + .5, y + .5, P.x, P.y) > 7) { SND.play('nope'); showHint('너무 멀어'); return; }
  const b = BK[st.type], miss = 1 - st.hp / st.max, rep = costMul(b.cost, miss * .6), up = upCost(st), ref = costMul(b.cost, .5 * st.lv);
  const canUp = st.lv < MAXLV && !NOUP[st.type];
  M.innerHTML = `<b>${b.n} <small>Lv.${st.lv}</small></b><div class="mhp"><i style="width:${st.hp / st.max * 100}%"></i></div>` +
    `<button data-a="rep" ${miss < .01 || !canPay(rep) ? 'disabled' : ''}>수리 ${miss < .01 ? '(멀쩡함)' : costTxt(rep)}</button>` +
    (canUp ? `<button data-a="up" ${!canPay(up) ? 'disabled' : ''}>강화 ${costTxt(up)}<small>${isTur(st.type) ? '피해·사거리·연사 UP' : st.type === 'med' || st.type === 'fixer' ? '회복량·체력 UP' : '체력 1.6배'}</small></button>` : '') +
    `<button data-a="mv">이동</button>${isGate(st) ? '<button data-a="rot">돌리기</button>' : ''}<button data-a="del" class="red">철거 <small>재료 반 돌려받음 ${costTxt(ref)}</small></button>`;
  const [px, py] = W2S(x + .5, y); M.style.left = clamp(px, 110, innerWidth - 110) + 'px'; M.style.top = clamp(py - 10, 160, innerHeight) + 'px'; M.hidden = false;
  M.querySelectorAll('button').forEach(btn => btn.onclick = ev => { ev.stopPropagation(); const a = btn.dataset.a; const i = idx(x, y);
    if (isG()) { if (a === 'mv') { moving = { s: st, i, g: 1 }; M.hidden = true; selBuild('move'); return; } NFN.ev({ k: 'm', a, x, y }); SND.play(a === 'del' ? 'breakw' : 'build'); M.hidden = true; return; }
    mngApply(a, x, y); if (a === 'mv') { M.hidden = true; return; } M.hidden = true; hud(); buildBar(); });
}
function mngApply(a, x, y) {
  const st = inMap(x, y) && struct[idx(x, y)]; if (!st) return; if (isGate(st)) { x = st.i0 % MW; y = (st.i0 / MW) | 0; } const i = idx(x, y); const b = BK[st.type], miss = 1 - st.hp / st.max, rep = costMul(b.cost, miss * .6), up = upCost(st), ref = costMul(b.cost, .5 * st.lv);
  {
    if (a === 'rep') { if (!canPay(rep)) return; res.w -= rep.w; res.s -= rep.s; st.hp = st.max; SND.play('build'); }
    else if (a === 'up') { if (st.lv >= MAXLV || NOUP[st.type] || !canPay(up)) return; takeCost(up); st.lv++; st.max = Math.round(st.max * 1.6); st.hp = st.max; st.born = 0; SND.play('build'); for (let k = 0; k < 16; k++) parts.push({ x: x + .5, y: y + .5, vx: rnd(-3, 3), vy: rnd(-3, 3), life: .6, t: 0, c: '#ffd166', s: .08, type: 'spark' }); popAt(x + .5, y, 'Lv.' + st.lv, '#ffd166'); }
    else if (a === 'mv') { moving = { s: st, i }; offStruct(i); selBuild('move'); return; }
    else if (a === 'rot') { if (!isGate(st)) return; const o0 = st.o; offStruct(i); if (gCells(x, y, 1 - o0).every(c => cellOk(c[0], c[1], 'gate', { x, y }))) { putStruct(st, x, y, 1 - o0); st.born = 0; SND.play('build'); } else { putStruct(st, x, y, o0); SND.play('nope'); showHint('돌릴 자리가 없어'); } }
    else if (a === 'del') { offStruct(i); res.w += ref.w; res.s += ref.s; SND.play('breakw'); for (let k = 0; k < 10; k++) parts.push({ x: x + .5, y: y + .5, vx: rnd(-3, 3), vy: rnd(-3, 3), life: .6, t: 0, c: '#9a6a3a', s: .12, type: 'debris', rot: 0, vr: rnd(-10, 10), z: 0, vz: 3 }); }
  }
}
function buildCell() { const [wx, wy] = S2W(mouse.x, mouse.y); return [Math.floor(wx), Math.floor(wy)]; }
// 철문은 두 칸: 앞 칸(i0)과 옆/아래 칸이 같은 물건을 가리킴. o: 0 가로, 1 세로
let gRot = null;
const gCells = (x, y, o) => o ? [[x, y], [x, y + 1]] : [[x, y], [x + 1, y]];
const isGate = s => !!s && s.type === 'gate';
const selType = (sel, mv) => sel === 'move' ? mv && mv.s.type : sel;
function gateO(x, y, sel, who, mv, fo) {
  const ok = o => gCells(x, y, o).every(c => cellOk(c[0], c[1], sel, who, mv)); if (fo == null && who === P) fo = gRot; if (fo != null) return ok(fo) ? fo : null;
  const w = (a, b) => !inMap(a, b) ? 0 : tile[idx(a, b)] === T.WALL || tile[idx(a, b)] === T.FENCE ? 1 : struct[idx(a, b)] && BK[struct[idx(a, b)].type].solid ? 2 : 0;
  const pf = w(x, y - 1) + w(x, y + 2) > w(x - 1, y) + w(x + 2, y) ? 1 : 0; return ok(pf) ? pf : ok(1 - pf) ? 1 - pf : null;
}
function putStruct(s, x, y, o) { if (isGate(s)) { s.o = o | 0; s.i0 = idx(x, y); s.ang = 0; for (const [a, b] of gCells(x, y, s.o)) { struct[idx(a, b)] = s; litCache.delete(idx(a, b)); } } else { struct[idx(x, y)] = s; litCache.delete(idx(x, y)); } flowDirty = true; }
function offStruct(i) { const s = struct[i]; if (!s) return null; if (isGate(s)) { for (const [a, b] of gCells(s.i0 % MW, (s.i0 / MW) | 0, s.o)) if (struct[idx(a, b)] === s) { struct[idx(a, b)] = null; litCache.delete(idx(a, b)); } } else { struct[i] = null; litCache.delete(i); } flowDirty = true; return s; }
const inGateMode = () => running && selType(buildSel, moving) === 'gate';
function rotGate() { const [x, y] = buildCell(), c = gateO(x, y, buildSel, P, moving); gRot = gRot != null ? 1 - gRot : c != null ? 1 - c : 1; SND.play('tick'); }
function canPlace(x, y, sel = buildSel, who = P, mv = moving, fo = null) { return selType(sel, mv) === 'gate' ? gateO(x, y, sel, who, mv, fo) != null : cellOk(x, y, sel, who, mv); }
function cellOk(x, y, sel, who, mv) {
  if (!inMap(x, y) || solidAt(x, y) || struct[idx(x, y)]) return false;
  if (dist(x + .5, y + .5, who.x, who.y) > 7.5) return false;
  const t = tile[idx(x, y)]; if (t === T.WALL || t === T.FENCE || t === T.PROP) return false;
  for (const g2 of gates) if (x >= g2.x0 && x <= g2.x1 && y >= g2.y0 && y <= g2.y1) return false;
  const solid = sel === 'move' ? BK[mv.s.type].solid : sel === 'tool' ? 1 : BK[sel].solid;
  if (solid) { for (const q of allP()) if (q.dead <= 0 && Math.abs(q.x - (x + .5)) < .5 + .34 && Math.abs(q.y - (y + .5)) < .5 + .34) return false; for (const z of Z) if (z.hp > 0 && Math.abs(z.x - (x + .5)) < .5 + z.r && Math.abs(z.y - (y + .5)) < .5 + z.r) return false; }
  return true;
}
function placeBuild() {
  if (buildSel === 'tool') { const [x, y] = buildCell(); openMng(x, y); return; }
  if (buildSel === 'move') { const [x, y] = buildCell(); if (!canPlace(x, y)) { SND.play('nope'); showHint('여기엔 못 옮겨'); return; } const o = isGate(moving.s) ? gateO(x, y, 'move', P, moving) : 0; if (isG()) { NFN.ev({ k: 'mv', i: moving.i, x, y, o }); SND.play('build'); moving = null; selBuild(null); return; } moving.s.born = 0; putStruct(moving.s, x, y, o); moving = null; flowDirty = true; SND.play('build'); selBuild(null); return; }
  const b = BK[buildSel]; const [x, y] = buildCell();
  if (!canPay(buildCost(b.id))) { SND.play('nope'); showHint(isTur(b.id) && buildCost(b.id).c > res.c ? '코인이 모자라 · 포탑은 지을수록 비싸져' : '재료가 모자라'); return; }
  if (!canPlace(x, y)) { SND.play('nope'); showHint('여기엔 못 지어 (너무 멀거나 막혀 있음)'); return; }
  const o = b.id === 'gate' ? gateO(x, y, 'gate', P, null) : 0; if (isG()) { NFN.ev({ k: 'b', id: b.id, x, y, o }); SND.play('build'); return; }
  doBuild(b, x, y, P.ch, o);
}
function doBuild(b, x, y, ch = P.ch, o = null) {
  if (b.id === 'gate' && o == null) o = gateO(x, y, 'gate', P, null) | 0;
  if (b.id !== 'drone') { takeCost(buildCost(b.id, ch)); ST.built++; }
  putStruct({ type: b.id, hp: b.hp * (b.id === 'barr' || b.id === 'steel' || b.id === 'gate' ? perk.wall : 1) * (ch === 'eng' ? 1.2 : 1), max: b.hp * (b.id === 'barr' || b.id === 'steel' || b.id === 'gate' ? perk.wall : 1) * (ch === 'eng' ? 1.2 : 1), hitT: 0, ang: -Math.PI / 2, fireT: 0, born: 0, lv: 1 }, x, y, o);
  SND.play('build'); for (let i = 0; i < 10; i++) parts.push({ x: x + .5, y: y + .5, vx: rnd(-3, 3), vy: rnd(-3, 3), life: .5, t: 0, c: '#d9c7a0', s: .07, type: 'chip' });
  hud(); buildBar();
}
function buildBar() {
  const B = $('build'); B.innerHTML = '';
  catTabs(B);
  BUILD.filter(b => b.cat === bCat).forEach((b, i) => {
    const bc = buildCost(b.id);
    const d = document.createElement('button'); d.className = 'bt' + (buildSel === b.id ? ' on' : '') + (canPay(bc) ? '' : ' off'); d.dataset.id = b.id; d.title = b.d;
    const c = document.createElement('canvas'); c.width = 60; c.height = 60; const cg = c.getContext('2d'); cg.scale(60, 60); drawStructIcon(cg, b.id);
    d.innerHTML = `<span class="k">${i + 1}</span>`; d.appendChild(c);
    const ci = (k, cl) => bc[k] ? `<i class="${res[k] < bc[k] ? 'no' : ''}"><span class="${cl}"></span>${bc[k]}</i>` : '';
    d.insertAdjacentHTML('beforeend', `<span>${b.n}</span><span class="c">${ci('w', 'wood')}${ci('s', 'scrap')}${ci('c', 'coin')}</span>`);
    d.onclick = () => selBuild(buildSel === b.id ? null : b.id); B.appendChild(d);
  });
  const t = document.createElement('button'); t.className = 'bt tool' + (buildSel === 'tool' ? ' on' : ''); t.dataset.id = 'tool'; t.innerHTML = `<span class="k">C</span><span class="ico">${ico('fix', 24)}</span><span>관리</span><span class="c">이동·철거</span>`; t.onclick = () => selBuild(buildSel === 'tool' ? null : 'tool'); B.appendChild(t);
}

// ───────────────── 상점 ─────────────────
function reShop() { setTimeout(() => { if (!$('shop').hidden) openShop(); }, isG() ? 260 : 0); }
function openShop() {
  const L = $('shopL'), sc = [L, L.parentElement].map(e => e.scrollTop); L.innerHTML = '';
  const head = t => L.insertAdjacentHTML('beforeend', `<div class="shh">${t}</div>`);
  const item = (ic, n, d, c, fn, act, off) => { const r = document.createElement('div'); r.className = 'wi'; r.innerHTML = `<div style="font-size:26px;text-align:center">${ic}</div><div><b>${n}</b><div class="d">${d}</div></div>`; const b = document.createElement('button'); if (off) { b.textContent = off; b.className = 'own'; b.disabled = true; } else { b.innerHTML = costTxt(c); b.disabled = !canPay(c); b.onclick = () => pay(c, () => { SND.play('buy'); fn && fn(); hud(); reShop(); }, act); } r.appendChild(b); L.appendChild(r); };
  head('무기 · 최대 10단계');
  for (const id of WORDER) {
    const w = WEAP[id], own = P.own[id], lv = P.lv[id] || 0, up = 15 + lv * 20 + Math.floor(w.price * 0.4) + (lv >= 5 ? 15 * (lv - 4) * (lv - 4) : 0);
    const d = document.createElement('div'); d.className = 'wi';
    const c = document.createElement('canvas'); c.width = 108; c.height = 68; const cg = c.getContext('2d'); cg.translate(id === 'pistol' || id === 'revolver' ? 8 : 4, 34); cg.scale(id === 'pistol' ? 125 : 96, id === 'pistol' ? 125 : 96); drawGun(cg, id, 0, 1);
    d.appendChild(c);
    d.insertAdjacentHTML('beforeend', `<div><b>${w.n}</b>${own ? ` <small>강화 ${lv}단계</small>` : ''}<div class="d">피해 ${Math.round(wDmg(id))}${w.pel > 1 ? '×' + w.pel : ''} · 탄창 ${w.mag} · ${w.auto ? '연사' : '단발'}${w.pierce > 1 ? ' · 관통 ' + w.pierce : ''}</div></div>`);
    const btn = document.createElement('button');
    if (!own) { btn.innerHTML = `<span class="coin"></span>${w.price} 구매`; btn.disabled = res.c < w.price; btn.onclick = () => pay({ c: w.price }, () => { P.own[id] = 1; P.lv[id] = 0; P.ammo[id] = w.mag; P.w = id; SND.play('buy'); hud(); reShop(); }); }
    else if (lv < 10) { btn.innerHTML = `<span class="coin"></span>${up} 강화`; btn.disabled = res.c < up; btn.onclick = () => pay({ c: up }, () => { P.lv[id] = lv + 1; SND.play('buy'); hud(); reShop(); }); }
    else { btn.textContent = '최대'; btn.className = 'own'; btn.disabled = true; }
    d.appendChild(btn); L.appendChild(d);
  }
  head('내 장비');
  const vs = P.vest || 0;
  item(ico('vest', 28), `방탄복 <small>${vs}단계</small>`, `최대 체력 +25 · 지금 ${P.max}`, { c: 40 + 35 * vs }, () => { P.vest = vs + 1; P.max += 25; P.hp = Math.min(P.max, P.hp + 25); }, '', vs >= 8 ? '최대' : '');
  head('도구');
  for (const k of TLK) { const t = TOOL[k]; item(ico(k, 28), `${t.n} ${t.k}개`, `${t.d} · 지금 ${tCnt(k)}개`, { c: t.c }, () => tAdd(k, t.k)); }
  head('기지 연구 · 팀 전체');
  item(ico('tur', 28), `포탑 개량 <small>${tm.tur}단계</small>`, '모든 포탑 피해 +15%', { c: tmCost.tur(tm.tur) }, null, 'tur', tm.tur >= TMAX.tur ? '최대' : '');
  item(ico('shock', 28), `발전기 충격파 <small>${tm.shock}단계</small>`, `밤에 7초마다 주변 좀비 감전 · 피해 ${70 * (tm.shock + (tm.shock < TMAX.shock ? 1 : 0))}`, { c: tmCost.shock(tm.shock) }, null, 'shock', tm.shock >= TMAX.shock ? '최대' : '');
  item(ico('gen', 28), `발전기 증설 <small>${tm.gen}단계</small>`, '발전기 최대 체력 +300, 300 수리', { c: tmCost.gen(tm.gen) }, null, 'gen', tm.gen >= TMAX.gen ? '최대' : '');
  item(ico('fix', 28), '발전기 수리', `체력 +300 · 지금 ${Math.ceil(gen.hp)}/${gen.max}`, { s: 5 }, null, 'gfix', gen.hp >= gen.max ? '멀쩡함' : '');
  head('보급');
  item(ico('wood', 28), '나무 12개', '코인으로 바로 사기', { c: 10 }, null, 'wood');
  item(ico('scrap', 28), '고철 10개', '코인으로 바로 사기', { c: 14 }, null, 'scrap');
  item(ico('drop', 28), '보급 상자 부르기', '코인·재료·수류탄이 든 상자가 떨어져', { c: 45 + 6 * day }, null, 'drop', drop ? '오는 중' : '');
  [L, L.parentElement].forEach((el, i) => { el.scrollTop = sc[i]; });
  $('shop').hidden = false;
}

// ───────────────── 업데이트 ─────────────────
function update(dt) {
  if (!running || paused || (menuPause && ROLE === 'solo')) return;
  if (hitstop > 0) { hitstop -= dt; dt *= 0.08; }
  STY.tick(dt); if (!running || paused) return;
  if (isG()) { guestUpdate(dt); return; }
  if (!TUT.on) phaseT -= dt; TUT.tick(dt);
  if (phase === 'day' && dropAt > 0 && phaseT < dayLen(day) - dropAt) { dropAt = -1; spawnDrop(); }
  if (phase === 'day') { dark = lerp(dark, phaseT < 8 ? 0.55 * (1 - phaseT / 8) : 0, Math.min(1, dt * 2)); if (phaseT <= 0) startNight(); }
  else {
    dark = lerp(dark, 0.9, Math.min(1, dt * 0.8));
    if (toSpawn.length) { spawnT -= dt; if (spawnT <= 0) { const k = Math.min(toSpawn.length, ri(1, 3)); for (let i = 0; i < k; i++) { const s = toSpawn.pop(); spawnZ(s.t, s.hpS); } spawnT = rnd(1, 2.6) * Math.max(0.4, 1 - day * 0.05); } }
    else if (!STY.fin && !Z.some(z => z.hp > 0) && !STY.hold()) { day++; startDay(false); }
  }
  if (flowDirty && (phase === 'day' || performance.now() - flowAt > 250)) buildFlow();
  updPlayer(dt); updOP(dt); updZombies(dt); updStructs(dt); updNades(dt); updDrop(dt); updZones(dt); updMisc(dt);
  if (isH()) hostNet(dt);
  cam(dt);
  if (gen.hp <= 0 && !over && !STY.save()) gameOver();
  hudT -= dt; if (hudT <= 0) { hud(); hudT = 0.1; }
}
function cam(dt) {
  const [ax, ay] = TOUCH ? [0, 0] : [(mouse.x - innerWidth / 2) / SC * 0.18, (mouse.y - innerHeight / 2) / SC * 0.18];
  camX = lerp(camX, P.x + ax, Math.min(1, dt * 8)) - Math.cos(P.ang) * P.kick * dt * 3; camY = lerp(camY, P.y + ay, Math.min(1, dt * 8)) - Math.sin(P.ang) * P.kick * dt * 3;
}
let hudT = 0, dropAt = -1, rain = 0, flowAt = 0;
function moveCircle(e, nx, ny) {
  // 축별로 나눠서 벽에 미끄러지기
  e.x = nx; collide(e, 0); e.y = ny; collide(e, 1);
}
function collide(e, axis) {
  const r = e.r, x0 = Math.floor(e.x - r), x1 = Math.floor(e.x + r), y0 = Math.floor(e.y - r), y1 = Math.floor(e.y + r);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!solidAt(x, y)) continue; if (e.pl) { const gs = inMap(x, y) && struct[idx(x, y)]; if (gs && gs.type === 'gate' && tile[idx(x, y)] !== T.WALL && !obj[idx(x, y)]) continue; }
    const cx = clamp(e.x, x, x + 1), cy = clamp(e.y, y, y + 1), dx = e.x - cx, dy = e.y - cy, d = Math.hypot(dx, dy);
    if (d < r) { if (d > 1e-6) { e.x += dx / d * (r - d); e.y += dy / d * (r - d); } else { if (axis === 0) e.x += (e.x < x + .5 ? -1 : 1) * r; else e.y += (e.y < y + .5 ? -1 : 1) * r; } }
  }
}
function updPlayer(dt) {
  plTick(dt);
  if (P.dead > 0) { P.dead -= dt; if (P.dead <= 0) { P.dead = 0; P.fireT = 0; P.rlT = 0; P.ammo[P.w] = W().mag; P.vx = P.vy = 0; P.hp = P.max; P.x = gen.x + 1; P.y = gen.y + 4; P.inv = 2.5; showHint('부활!'); } return; }
  let mx = 0, my = 0;
  if (K.KeyW || K.ArrowUp) my--; if (K.KeyS || K.ArrowDown) my++; if (K.KeyA || K.ArrowLeft) mx--; if (K.KeyD || K.ArrowRight) mx++;
  if (TS.L) { const dx = TS.L.x - TS.L.ox, dy = TS.L.y - TS.L.oy, l = Math.hypot(dx, dy); if (l > 8) { mx = dx / Math.max(l, 50); my = dy / Math.max(l, 50); } }
  const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
  const spd = 4.3 * perk.spd * CM().spd * (P.drinkT > 0 ? 1.3 : 1) * (P.acidT > 0 ? .6 : 1) * (buildSel ? 0.9 : 1) * (STY.dk ? .62 : 1);
  P.vx = lerp(P.vx, mx * spd, Math.min(1, dt * 14)); P.vy = lerp(P.vy, my * spd, Math.min(1, dt * 14));
  if (P.dashT > 0) { P.vx = Math.cos(P.dashA) * 17; P.vy = Math.sin(P.dashA) * 17; }
  moveCircle(P, P.x + P.vx * dt, P.y + P.vy * dt);
  if (Math.hypot(P.vx, P.vy) > 1) { const ps = P.step; P.step += dt * Math.hypot(P.vx, P.vy) * 2.2; if (Math.floor(ps / Math.PI) !== Math.floor(P.step / Math.PI)) parts.push({ x: P.x - Math.cos(P.ang) * .1, y: P.y + .1, vx: rnd(-.4, .4), vy: rnd(-.4, .4), life: .5, t: 0, c: tile[idx(Math.floor(P.x), Math.floor(P.y))] === T.GRASS ? '#a8c890' : '#c8c0b0', s: .08, type: 'dust' }); }
  // 조준
  if (TS.R) { const dx = TS.R.x - TS.R.ox, dy = TS.R.y - TS.R.oy; if (Math.hypot(dx, dy) > 10) P.ang = Math.atan2(dy, dx); }
  else if (TOUCH) { const near = nearestZ(P.x, P.y, 9); if (near && TS.L) P.ang = Math.atan2(near.y - P.y, near.x - P.x); else if (Math.hypot(P.vx, P.vy) > .5) P.ang = Math.atan2(P.vy, P.vx); }
  else { const [wx, wy] = S2W(mouse.x, mouse.y); P.ang = Math.atan2(wy - P.y, wx - P.x); }
  P.fireT -= dt; P.kick = Math.max(0, P.kick - dt * 2.5); P.inv -= dt;
  if (P.rlT > 0) { P.rlT -= dt / perk.rl * CM().rl * (P.bufT > 0 ? 1.5 : 1); if (P.rlT <= 0) { P.ammo[P.w] = W().mag; SND.play('reloaded'); hud(); } }
  const wantFire = (mouse.down && !buildSel) || (TS.R && Math.hypot(TS.R.x - TS.R.ox, TS.R.y - TS.R.oy) > 18);
  if (wantFire && (W().auto || P.fireT <= -0.0 || TOUCH)) shoot();
  if (!W().auto && !TOUCH && mouse.down && P.fireT <= 0) shoot();
  if (phase === 'day' && performance.now() - lastHurt > 4000 && P.hp < P.max) P.hp = Math.min(P.max, P.hp + dt * 4);
  // 작업대 근처 안내
  const nearB = phase === 'day' && dist(P.x, P.y, bench.x + .5, bench.y + .5) < 2.4; $('tShop').hidden = !nearB;
  if (nearB && !TOUCH && !buildSel && hintT <= 0) showHint('E 작업대 열기 (무기 구매·강화)', 0.2);
}
function nearestZ(x, y, r) { let b = null, bd = r; for (const z of Z) if (z.hp > 0) { const d = dist(x, y, z.x, z.y); if (d < bd) { bd = d; b = z; } } return b; }
function los(x0, y0, x1, y1) { const d = dist(x0, y0, x1, y1), n = Math.ceil(d / 0.3); for (let i = 1; i < n; i++) { const t = i / n, x = Math.floor(lerp(x0, x1, t)), y = Math.floor(lerp(y0, y1, t)); const tt = tile[idx(x, y)]; if (tt === T.WALL || tt === T.FENCE || tt === T.PROP || obj[idx(x, y)]) return false; } return true; }
function updZombies(dt) {
  // 서로 밀어내기 (칸 해시)
  const H = new Map(); for (const z of Z) if (z.hp > 0) { const k = (z.y | 0) * 1000 + (z.x | 0); (H.get(k) || H.set(k, []).get(k)).push(z); }
  for (const z of Z) {
    if (z.hp <= 0) continue; const d = ZT[z.t]; if (STY.dk) { STY.darkZ(z, dt); continue; }
    z.hitT -= dt; z.atkT -= dt; z.wob += dt * z.spd * 3; z.groanT -= dt;
    if (z.groanT <= 0) { z.groanT = rnd(4, 10); if (dist(z.x, z.y, P.x, P.y) < 12) SND.play('groan', isB(z.t) ? 1.5 : 0.6, pan(z.x)); }
    if (zTick(z, dt, d)) continue;
    let tx = 0, ty = 0, target = null, tp = null, pd = 99;
    for (const q of allP()) { if (q.dead > 0) continue; const dd = dist(z.x, z.y, q.x, q.y); if (dd < pd) { pd = dd; tp = q; } }
    if (tp && pd < (STY.run ? 13 : 7) && los(z.x, z.y, tp.x, tp.y)) { tx = tp.x - z.x; ty = tp.y - z.y; target = 'p'; if (pd > z.r + .5) { const R = Math.min(z.r, .8) + .3; for (const da of [0, .6, -.6]) { const an = Math.atan2(ty, tx) + da, ax = Math.floor(z.x + Math.cos(an) * R), ay = Math.floor(z.y + Math.sin(an) * R), s = inMap(ax, ay) && struct[idx(ax, ay)]; if (s && BK[s.type].solid) { target = s; break; } } } } // 사람이 보여도 사이에 벽이 있으면 벽부터 부숨
    else {
      const cx = Math.floor(z.x), cy = Math.floor(z.y); let best = flow[idx(cx, cy)], bx = cx, by = cy;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy; if (!inMap(nx, ny)) continue; if (dx && dy && (solidAt(cx + dx, cy) || solidAt(cx, cy + dy))) continue; const v = flow[idx(nx, ny)]; if (v < best) { best = v; bx = nx; by = ny; } }
      tx = bx + .5 - z.x; ty = by + .5 - z.y;
      const s = struct[idx(bx, by)];
      if (s && BK[s.type].solid && dist(z.x, z.y, bx + .5, by + .5) < .5 + z.r + .15) { target = s; }
    }
    const dcy = nearDecoy(z); if (dcy) { tx = dcy.x - z.x; ty = dcy.y - z.y; target = Math.hypot(tx, ty) < .9 ? 'd' : null; }
    // 발전기 공격
    const gx = clamp(z.x, gen.x, gen.x + gen.w), gy = clamp(z.y, gen.y, gen.y + gen.h);
    if (dist(z.x, z.y, gx, gy) < z.r + .2) target = 'g';
    if (z.t === 'spit') {
      z.scan = (z.scan || 0) - dt;
      if (z.scan <= 0) { z.scan = .5; z.tg = null; let bd = 6.5; const cx = z.x | 0, cy = z.y | 0; for (let yy = cy - 6; yy <= cy + 6; yy++) for (let xx = cx - 6; xx <= cx + 6; xx++) { if (!inMap(xx, yy)) continue; const q = struct[idx(xx, yy)]; if (!q || !BK[q.type].solid) continue; const dd = dist(z.x, z.y, xx + .5, yy + .5) - (q.type === 'turret' ? 2 : 0); if (dd < bd && los(z.x, z.y, xx + .5, yy + .5)) { bd = dd; z.tg = { s: q, x: xx, y: yy }; } } if (!z.tg && dist(z.x, z.y, gx, gy) < 5.5) z.tg = { g: 1, x: gx - .5, y: gy - .5 }; }
      if (z.tg && !z.tg.g && struct[idx(z.tg.x, z.tg.y)] !== z.tg.s) z.tg = null;
      if (z.tg) { tx = z.tg.x + .5 - z.x; ty = z.tg.y + .5 - z.y; target = 'a'; if (z.atkT <= 0) { z.atkT = 2.2; const ds = d.dmg * dmS(); acidFx(z.x, z.y, z.tg.x + .5, z.tg.y + .5); if (z.tg.g) { gen.hp -= ds; gen.hitT = .2; } else { z.tg.s.hp -= ds; z.tg.s.hitT = .15; if (z.tg.s.hp <= 0) { breakStruct(z.tg.x, z.tg.y); z.tg = null; } } } }
      else if (target === 'p') { }
    }
    const l = Math.hypot(tx, ty) || 1; let spd = z.spd * (STY.run ? 1.2 : 1) * (z.slow > 0 ? 0.55 : 1) * zSpd(z);
    if (target === 'g' || (target && target !== 'p') || (target === 'p' && pd < z.r + .34 + .1)) spd = 0;
    z.vx = lerp(z.vx, tx / l * spd, Math.min(1, dt * 6)); z.vy = lerp(z.vy, ty / l * spd, Math.min(1, dt * 6));
    z.ang = Math.atan2(ty, tx);
    // 이웃과 밀어내기
    const k0 = z.x | 0, k1 = z.y | 0;
    for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) { const L = H.get((k1 + yy) * 1000 + k0 + xx); if (!L) continue; for (const o of L) { if (o === z) continue; const dx = z.x - o.x, dy = z.y - o.y, dd = Math.hypot(dx, dy), m = z.r + o.r; if (dd < m && dd > 1e-4) { const p = (m - dd) * 0.5; z.x += dx / dd * p; z.y += dy / dd * p; } } }
    { const R1 = z.r; z.r = Math.min(R1, isB(z.t) ? .8 : .46); moveCircle(z, z.x + z.vx * dt, z.y + z.vy * dt); z.r = R1; }
    unstick(z, dt, target, tx, ty);
    z.slow -= dt;
    // 가시덫
    const sp = struct[idx(Math.floor(z.x), Math.floor(z.y))]; if (sp && sp.type === 'mine' && !z.air) { struct[idx(Math.floor(z.x), Math.floor(z.y))] = null; flowDirty = true; boom(Math.floor(z.x) + .5, Math.floor(z.y) + .5, 2.6, 180); continue; }
    if (sp && sp.type === 'wire') { z.slow = .2; z.wire = .2; const dw = 5 * dt; z.hp -= dw; sp.hp -= dt * (isB(z.t) ? 120 : 14); if (z.hp <= 0) killZ(z); if (sp.hp <= 0) breakStruct(Math.floor(z.x), Math.floor(z.y)); }
    if (sp && sp.type === 'spike') { const dmg = 22 * dt; z.hp -= dmg; sp.hp -= dmg * 1.2; z.slow = 0.3; if (Math.random() < dt * 4) { parts.push({ x: z.x, y: z.y, vx: rnd(-1, 1), vy: rnd(-1, 1), life: .3, t: 0, c: '#5a1a1f', s: .06, type: 'blood' }); } if (z.hp <= 0) killZ(z); if (sp.hp <= 0) breakStruct(Math.floor(z.x), Math.floor(z.y)); }
    // 공격
    if (target && target !== 'a' && target !== 'd' && z.atkT <= 0) {
      if (target === 'p' && pd < z.r + .34 + .25) { z.atkT = 0.9; if (tp === P) hurtP(Math.round(d.dmg * dmS()), z); else { NFN.to(tp.id, { k: 'hurt', d: Math.round(d.dmg * dmS()), x: r1(z.x), y: r1(z.y) }); tp.hitT = .2; } }
      else if (target === 'g') { z.atkT = 1.0; gen.hp -= d.dmg * dmS() * (isB(z.t) ? .6 : 1); gen.hitT = 0.2; if (Math.random() < .5) SND.play('metal', 0.5, pan(z.x)); if (!STY.run && performance.now() - (gen.alarmAt || 0) > 2500) { gen.alarmAt = performance.now(); SND.play('alarm'); showHint('발전기가 공격받고 있어!', 1.5); } document.querySelector('.base').classList.remove('hit'); void document.querySelector('.base').offsetWidth; document.querySelector('.base').classList.add('hit'); }
      else if (target && target !== 'p') { z.atkT = 1.0; target.hp -= d.dmg * dmS(); target.hitT = 0.15; SND.play(target.type === 'barr' ? 'wood' : 'metal', 0.4, pan(z.x)); if (target.hp <= 0) { for (let i = 0; i < MW * MH; i++) if (struct[i] === target) { breakStruct(i % MW, (i / MW) | 0); break; } } }
    }
  }
  if (Z.length > 60 || Z.some(z => z.hp <= 0)) Z = Z.filter(z => z.hp > 0);
}
function breakStruct(x, y) { const s = struct[idx(x, y)]; if (!s) return; if (isGate(s)) { x = s.i0 % MW; y = (s.i0 / MW) | 0; } offStruct(idx(x, y)); if (s.type === 'barrel' && !isG()) boom(x + .5, y + .5, 3.4, 320); SND.play('breakw', 0.8, pan(x)); for (let i = 0; i < 14; i++) parts.push({ x: x + .5, y: y + .5, vx: rnd(-4, 4), vy: rnd(-4, 4), life: .6, t: 0, c: s.type === 'barr' || s.type === 'spike' ? '#9a6a3a' : '#8a94a2', s: .1, type: 'chip' }); }
function hurtP(dmg, z) {
  if (P.inv > 0 || P.dead > 0) return; dmg = Math.max(1, Math.round(dmg * CM().armor)); P.hp -= dmg; hurtDir = { a: Math.atan2(z.y - P.y, z.x - P.x), t: 1 }; ST.taken += dmg; lastHurt = performance.now(); SND.play('hurt'); shake = Math.min(1, shake + 0.35); hurtFlash = 0.5;
  const dx = P.x - z.x, dy = P.y - z.y, l = Math.hypot(dx, dy) || 1; P.vx += dx / l * 6; P.vy += dy / l * 6;
  if (P.hp <= 0) { P.hp = 0; P.dead = 8; showHint('쓰러졌다… 8초 뒤 발전기에서 부활', 3); for (let i = 0; i < 20; i++) parts.push({ x: P.x, y: P.y, vx: rnd(-4, 4), vy: rnd(-4, 4), life: .6, t: 0, c: '#7a1020', s: .1, type: 'blood' }); }
}
let hurtFlash = 0, hitstop = 0, nades = [], drop = null, paused = false;
let tm = { tur: 0, gen: 0, shock: 0 }; // 팀 연구 (상점, 코인)
let perk = { dmg: 1, spd: 1, rl: 1, tur: 1, wall: 1, loot: 0 };
const PERKS = [
  { id: 'dmg', n: '날카로운 탄', d: '모든 총 피해 +15%', f: () => perk.dmg *= 1.15 },
  { id: 'hp', n: '강철 체력', d: '최대 체력 +30, 전부 회복', f: () => { P.max += 30; P.hp = P.max; } },
  { id: 'spd', n: '가벼운 발', d: '이동 속도 +10%', f: () => perk.spd *= 1.1 },
  { id: 'rl', n: '빠른 손', d: '장전 속도 30% 빠르게', f: () => perk.rl *= 0.7 },
  { id: 'tur', n: '포탑 개조', d: '포탑 피해 +20%', f: () => perk.tur *= 1.2 },
  { id: 'wall', n: '보강 공사', d: '새로 짓는 벽 체력 +40%', f: () => perk.wall *= 1.4 },
  { id: 'loot', n: '알뜰살뜰', d: '재료 주울 때 가끔 1개 더', f: () => perk.loot += .35 },
  { id: 'gen', n: '발전기 증설', d: '발전기 최대 체력 +400, 전부 수리', f: () => { gen.max += 400; gen.hp = gen.max; } },
  { id: 'nade', n: '폭탄 가방', d: '수류탄 +3, 화염병 +2', f: () => { P.gren += 3; P.tl.molo += 2; } },
  { id: 'heal', n: '비상 약통', d: '구급상자 +2, 최대 체력 +15', f: () => { P.tl.heal += 2; P.max += 15; P.hp += 15; } },
  { id: 'star', n: '숙련된 솜씨', d: '스킬 재사용 시간 -15%', f: () => { perk.cd = (perk.cd || 1) * .85; } },
];
function offerPerk() {
  if (isG() || !running) return;
  paused = true; const L = $('perkL'); L.innerHTML = ''; const opts = shuffle([...PERKS]).slice(0, 3);
  opts.forEach((p, i) => { const b = document.createElement('button'); b.className = 'pk'; b.style.animationDelay = i * .08 + 's'; b.innerHTML = `<i>${ico(p.id, 34)}</i><b>${p.n}</b><span>${p.d}</span>`; b.onclick = () => { p.f(); SND.play('buy'); $('perk').hidden = true; paused = false; hud(); if (isH()) { NFN.toAll({ k: 'perk', id: p.id }); NFN.toAll({ k: 'ban', t: p.n, c: '#7affc4', s: P.n + ' 님이 팀 능력을 골랐어 · ' + p.d }); } }; L.appendChild(b); });
  $('perk').hidden = false;
}
function spawnDrop() { for (let k = 0; k < 200; k++) { const x = ri(4, MW - 5), y = ri(4, MH - 5); if (!solidAt(x, y) && !struct[idx(x, y)] && dist(x, y, gen.x, gen.y) > 10 && tile[idx(x, y)] !== T.FLOOR) { drop = { x: x + .5, y: y + .5, h: 14, t: 0, landed: false }; gsnd('plane'); banner('보급 상자!', '#7affc4', '하늘에서 상자가 떨어진다 · 화살표를 따라가'); return; } } }
function updDrop(dt) { if (!drop) return; drop.t += dt; if (!drop.landed) { drop.h -= dt * 2.4; if (drop.h <= 0) { drop.h = 0; drop.landed = true; SND.play('breakw'); shake = .4; for (let i = 0; i < 16; i++) parts.push({ x: drop.x, y: drop.y, vx: rnd(-3, 3), vy: rnd(-3, 3), life: .8, t: 0, c: '#d8d0c0', s: .2, type: 'dust' }); } } else if (allP().some(q => q.dead <= 0 && dist(drop.x, drop.y, q.x, q.y) < 1)) { const q = allP().find(q => q.dead <= 0 && dist(drop.x, drop.y, q.x, q.y) < 1); const c = ri(15, 30) + day * 3, w = ri(8, 14) + day * 2, sc = ri(8, 14) + day * 2; res.c += c; res.w += w; res.s += sc; if (q === P) P.gren += 2; else NFN.to(q.id, { k: 'gr', n: 2 }); SND.play('buy'); popAt(drop.x, drop.y - .8, `+${c} 코인 · 수류탄 +2`, '#7affc4'); for (let i = 0; i < 24; i++) parts.push({ x: drop.x, y: drop.y, vx: rnd(-4, 4), vy: rnd(-4, 4), life: .7, t: 0, c: '#7affc4', s: .08, type: 'spark' }); drop = null; hud(); } }
function drawDrop() {
  if (!drop) return; const [px, py] = W2S(drop.x, drop.y); const s = SC;
  g.fillStyle = 'rgba(0,0,0,.35)'; const sh = 1 - Math.min(1, drop.h / 14) * .6; g.beginPath(); g.ellipse(px, py + s * .2, s * .5 * sh, s * .3 * sh, 0, 0, 7); g.fill();
  g.save(); g.translate(px, py - drop.h * s * .5);
  if (!drop.landed) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-s * .4, -s * .3); g.lineTo(-s * .7, -s * 1.4); g.moveTo(s * .4, -s * .3); g.lineTo(s * .7, -s * 1.4); g.stroke(); g.fillStyle = '#e8e8e8'; g.beginPath(); g.ellipse(0, -s * 1.5, s * .9, s * .4, 0, Math.PI, 0); g.fill(); g.fillStyle = '#ff5a6a'; g.beginPath(); g.ellipse(0, -s * 1.5, s * .35, s * .4, 0, Math.PI, 0); g.fill(); }
  g.fillStyle = '#4a6a3a'; g.beginPath(); g.roundRect(-s * .42, -s * .42, s * .84, s * .84, s * .08); g.fill(); outl(g); g.strokeStyle = '#c8b060'; g.lineWidth = s * .07; g.beginPath(); g.moveTo(-s * .42, 0); g.lineTo(s * .42, 0); g.moveTo(0, -s * .42); g.lineTo(0, s * .42); g.stroke();
  if (drop.landed) { const b = Math.sin(drop.t * 5) * .5 + .5; g.strokeStyle = `rgba(122,255,196,${.4 + b * .5})`; g.lineWidth = 3; g.strokeRect(-s * .55, -s * .55, s * 1.1, s * 1.1); }
  g.restore();
  // 화면 밖이면 방향 화살표
  if (px < 30 || py < 30 || px > innerWidth - 30 || py > innerHeight - 30) { const cx = innerWidth / 2, cy = innerHeight / 2, a = Math.atan2(py - cy, px - cx); const r = Math.min(innerWidth * .44, innerHeight * .34); g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a); g.fillStyle = '#7affc4'; g.beginPath(); g.moveTo(16, 0); g.lineTo(-8, -10); g.lineTo(-8, 10); g.fill(); g.restore(); }
}
function boom(x, y, r, dmg) {
  if (isH()) netBm.push([r1(x), r1(y), r]);
  SND.play('boom', 1, pan(x)); shake = Math.min(1.6, shake + 1); hitstop = .06; flashes.push({ x, y, a: 0, t: 0, life: .25, s: 3.2 });
  for (let i = 0; i < 40; i++) { const a = rnd(0, 6.28), v = rnd(2, 9); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.3, .7), t: 0, c: i % 3 ? '#ffb347' : '#fff3c0', s: rnd(.06, .14), type: 'spark' }); }
  for (let i = 0; i < 14; i++) parts.push({ x: x + rnd(-.5, .5), y: y + rnd(-.5, .5), vx: rnd(-1.5, 1.5), vy: rnd(-1.5, 1.5), life: rnd(1, 1.8), t: 0, c: '#3a3a3a', s: rnd(.25, .4), type: 'smoke' });
  const dc = decalCtx(x, y); dc.g.save(); dc.g.globalAlpha = .55; const gr = dc.g.createRadialGradient(x * 32 - dc.cx * DC * 32, y * 32 - dc.cy * DC * 32, 0, x * 32 - dc.cx * DC * 32, y * 32 - dc.cy * DC * 32, r * 26); gr.addColorStop(0, '#0a0a0a'); gr.addColorStop(1, 'rgba(0,0,0,0)'); dc.g.fillStyle = gr; dc.g.fillRect(x * 32 - dc.cx * DC * 32 - r * 26, y * 32 - dc.cy * DC * 32 - r * 26, r * 52, r * 52); dc.g.restore();
  if (!isG()) for (const z of Z) { if (z.hp <= 0) continue; const d = dist(x, y, z.x, z.y); if (d < r) { const k = 1 - d / (r * 1.2); const dx = (z.x - x) / (d || 1), dy = (z.y - y) / (d || 1); hurtZ(z, dmg * k, dx * 2, dy * 2, true); } }
  if (!isG()) for (let yy = Math.floor(y - r); yy <= y + r; yy++) for (let xx = Math.floor(x - r); xx <= x + r; xx++) if (inMap(xx, yy) && obj[idx(xx, yy)] && dist(x, y, xx + .5, yy + .5) < r * .7) hitObject(xx, yy, dmg * .5, xx + .5, yy + .5);
  if (!isG() && dist(x, y, P.x, P.y) < r * .6 && P.dead <= 0) { P.hp -= 15; hurtFlash = .5; if (P.hp <= 0) hurtP(1, { x, y }); }
  if (isH()) for (const q of Object.values(OP)) if (q.dead <= 0 && dist(x, y, q.x, q.y) < r * .6) NFN.to(q.id, { k: 'hurt', d: 15, x: r1(x), y: r1(y) });
}
function updNades(dt) {
  for (let i = nades.length - 1; i >= 0; i--) {
    const n = nades[i]; n.t += dt; n.rot += dt * 12;
    const nx = n.x + n.vx * dt, ny = n.y + n.vy * dt;
    if (solidAt(Math.floor(nx), Math.floor(n.y))) n.vx *= -.5; else n.x = nx;
    if (solidAt(Math.floor(n.x), Math.floor(ny))) n.vy *= -.5; else n.y = ny;
    n.z += n.vz * dt; n.vz -= 14 * dt; if (n.z < 0) { n.z = 0; n.vz *= -.35; n.vx *= .6; n.vy *= .6; }
    if (nadeEnd(n)) nades.splice(i, 1);
  }
}
function acidFx(x, y, x2, y2) {
  tracers.push({ x, y, x2, y2, t: 0, life: .22, c: '#b8ff3a' }); SND.play('spit', clamp(1.1 - dist(x, y, P.x, P.y) / 16, .05, .8), pan(x));
  for (let i = 0; i < 9; i++) parts.push({ x: x2, y: y2, vx: rnd(-2.5, 2.5), vy: rnd(-2.5, 2.5), life: rnd(.3, .6), t: 0, c: i % 2 ? '#b8ff3a' : '#6f9a1e', s: rnd(.06, .12), type: 'chip' });
  if (isH() && netTr.length < 60) netTr.push([r1(x), r1(y), r1(x2), r1(y2), 'ac', '']);
}
// 발전기 충격파 (상점 연구)
let shockT = 0;
const shockR = () => 4.2 + tm.shock * .4;
function shockFx(x, y, r) {
  SND.play('zap', clamp(1.2 - dist(x, y, P.x, P.y) / 18, .1, 1), pan(x)); shake = Math.min(1, shake + .25); flashes.push({ x, y, a: 0, t: 0, life: .18, s: 2.4 });
  for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, v = r * 3.4; parts.push({ x: x + Math.cos(a), y: y + Math.sin(a), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .5, t: 0, c: i % 2 ? '#7ae8ff' : '#e6fbff', s: .1, type: 'spark' }); }
}
function updShock(dt) {
  if (!tm.shock || phase !== 'night') return; shockT -= dt; if (shockT > 0) return; const x = gen.x + gen.w / 2, y = gen.y + gen.h / 2, r = shockR(); const L = Z.filter(z => z.hp > 0 && dist(x, y, z.x, z.y) < r); if (!L.length) { shockT = .3; return; }
  shockT = 7; if (isH()) netBm.push([r1(x), r1(y), r, 1]); shockFx(x, y, r); for (const z of L) { const d = dist(x, y, z.x, z.y) || 1; z.slow = 2; hurtZ(z, 70 * tm.shock, (z.x - x) / d * 1.5, (z.y - y) / d * 1.5, true); }
}
function updStructs(dt) {
  if (STY.dk) return; // 전기가 끊기면 포탑도 멈춤
  updShock(dt);
  for (let i = 0; i < MW * MH; i++) {
    const s = struct[i]; if (!s || (s.type === 'gate' && s.i0 !== i)) continue; s.hitT -= dt; s.born += dt;
    structTick(s, i, dt); if (s.type === 'turret' || s.type === 'drone') {
      s.fireT -= dt; const x = i % MW + .5, y = ((i / MW) | 0) + .5;
      const lvT = s.lv || 1; let best = null, bd = 7 + lvT * .6; for (const z of Z) if (z.hp > 0) { const d = dist(x, y, z.x, z.y); if (z.t === 'stalk' && d > 3 && !(z.burn > 0)) continue; if (d < bd && los(x, y, z.x, z.y)) { bd = d; best = z; } }
      if (best) { const a = Math.atan2(best.y - y, best.x - x); let da = a - s.ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; s.ang += clamp(da, -dt * 8, dt * 8); if (s.fireT <= 0 && Math.abs(da) < 0.2) { s.fireT = 0.34 / (1 + .2 * (lvT - 1)); const mx = x + Math.cos(s.ang) * .55, my = y + Math.sin(s.ang) * .55; fireRay(mx, my, s.ang + rnd(-.04, .04), 10 * (1 + .35 * (lvT - 1)) * perk.tur * (1 + .15 * tm.tur), 8 + lvT * .6, 1, false); muzzle(mx, my, s.ang, .7); SND.play('turret', clamp(1.2 - dist(x, y, P.x, P.y) / 14, .1, 1), pan(x)); } }
    }
  }
}
function updMisc(dt) {
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t >= p.life) { if (p.type === 'blood' && Math.random() < .2) { const d = decalCtx(p.x, p.y); d.g.fillStyle = 'rgba(61,18,22,.45)'; d.g.fillRect(p.x * 32 - d.cx * DC * 32, p.y * 32 - d.cy * DC * 32, 3, 3); } parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(p.type === 'debris' ? 0.2 : 0.05, dt); p.vy *= Math.pow(p.type === 'debris' ? 0.2 : 0.05, dt); if (p.vr) { p.rot += p.vr * dt; if (p.z === 0 && p.vz <= 0) p.vr *= 0.9; } if (p.vz !== undefined) { p.z += p.vz * dt; p.vz -= 12 * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.4; } } }
  for (let i = corpses.length - 1; i >= 0; i--) { corpses[i].t += dt; if (corpses[i].t > 2.2) corpses.splice(i, 1); }
  const PC = FX() ? 400 : 160; if (parts.length > PC) parts.splice(0, parts.length - PC);
  for (let i = tracers.length - 1; i >= 0; i--) { tracers[i].t += dt; if (tracers[i].t > tracers[i].life) tracers.splice(i, 1); }
  for (let i = flashes.length - 1; i >= 0; i--) { flashes[i].t += dt; if (flashes[i].t > flashes[i].life) flashes.splice(i, 1); }
  for (let i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; pops[i].y -= dt * .8; if (pops[i].t > .7) pops.splice(i, 1); }
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i]; d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= Math.pow(0.02, dt); d.vy *= Math.pow(0.02, dt);
    if (isG()) continue;
    let q = P, pd = P.dead > 0 ? 99 : dist(d.x, d.y, P.x, P.y); for (const o of Object.values(OP)) if (o.dead <= 0) { const dd = dist(d.x, d.y, o.x, o.y); if (dd < pd) { pd = dd; q = o; } }
    if (d.t > 0.35 && pd < 3.2) { d.x = lerp(d.x, q.x, Math.min(1, dt * 10)); d.y = lerp(d.y, q.y, Math.min(1, dt * 10)); }
    if (d.t > 0.35 && pd < 0.5) { if (res[d.k] !== undefined) res[d.k] += 1 + (d.k !== 'c' && Math.random() < perk.loot ? 1 : 0); drops.splice(i, 1); if (q === P) { gotDrop(d.k); } else NFN.to(q.id, { k: 'pk', c: d.k }); continue; }
    if (d.t > 90) drops.splice(i, 1);
  }
  shake = Math.max(0, shake - dt * 2.5); hurtFlash = Math.max(0, hurtFlash - dt * 1.5); gen.hitT -= dt;
  for (let i = 0; i < MW * MH; i++) if (obj[i] && obj[i].hitT > 0) obj[i].hitT -= dt;
  hintT -= dt; if (hintT <= 0) $('hint').classList.remove('on');
}
function bumpRes(k) { const el = { w: $('rW'), s: $('rS'), c: $('rC') }[k].parentElement; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
function popAt(x, y, t, c) { if (!OPT.dmg && typeof t === 'number') return; pops.push({ x, y, txt: String(t), c, t: 0 }); }
function showHint(t, s = 2) { $('hint').textContent = t; $('hint').classList.add('on'); hintT = s; }
function banner(t, c, sub) { if (isH()) NFN.toAll({ k: 'ban', t, c, s: sub || '' }); const b = $('banner'); b.innerHTML = t + (sub ? `<small>${sub}</small>` : ''); b.style.color = c; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); }

// ───────────────── 그리기 ─────────────────
function view() { const hw = innerWidth / 2 / SC, hh = innerHeight / 2 / SC; return [camX - hw, camY - hh, camX + hw, camY + hh]; }
function blit(img, wx0, wy0, ww, wh, ppu) { // 세계 좌표 영역 중 화면에 보이는 부분만 그림
  const [vx0, vy0, vx1, vy1] = view(); const x0 = Math.max(wx0, vx0), y0 = Math.max(wy0, vy0), x1 = Math.min(wx0 + ww, vx1), y1 = Math.min(wy0 + wh, vy1); if (x1 <= x0 || y1 <= y0) return;
  const [px, py] = W2S(x0, y0); g.drawImage(img, (x0 - wx0) * ppu, (y0 - wy0) * ppu, (x1 - x0) * ppu, (y1 - y0) * ppu, px, py, (x1 - x0) * SC, (y1 - y0) * SC);
}
function outl(c, w = .045) { c.lineWidth = SC * w; c.strokeStyle = 'rgba(8,8,16,.75)'; c.stroke(); }
function draw() {
  const sx = (Math.random() - .5) * shake * 10 * OPT.shake, sy = (Math.random() - .5) * shake * 10 * OPT.shake;
  g.save(); { const [a, b, c, d] = view(); if (shake > 0 || a < 0 || b < 0 || c > MW || d > MH) { g.fillStyle = '#16261a'; g.fillRect(0, 0, innerWidth, innerHeight); } } g.translate(sx, sy);
  blit(ground, 0, 0, MW, MH, 32);
  for (const d of decals.values()) blit(d.c, d.cx * DC, d.cy * DC, DC, DC, 32);
  const [vx0, vy0, vx1, vy1] = view();
  const x0 = Math.max(0, Math.floor(vx0) - 1), x1 = Math.min(MW - 1, Math.ceil(vx1) + 1), y0 = Math.max(0, Math.floor(vy0) - 1), y1 = Math.min(MH - 1, Math.ceil(vy1) + 1);
  // 쓰러진 좀비
  for (const c of corpses) { const a = 1 - Math.max(0, (c.t - 1.4) / .8); drawZombie(c.z, a, c.ang, Math.min(1, c.t * 4)); }
  // 그림자
  g.fillStyle = 'rgba(0,0,0,.3)';
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const o = obj[idx(x, y)]; if (o && o.type === 'tree') { const [px, py] = W2S(x + .7, y + .8); g.beginPath(); g.ellipse(px, py, SC * .62, SC * .36, -.3, 0, 7); g.fill(); } }
  drawZones();
  // 떨어진 재료
  for (const d of drops) { const [px, py] = W2S(d.x, d.y); const bob = Math.sin(d.t * 6) * 2.5; g.save(); g.translate(px, py + bob); const s = SC * .17; g.globalAlpha = d.k === 'c' ? .7 : .4; g.drawImage(SPR(d.k === 'c' ? '255,200,40' : '255,255,255'), -s * 2.6, -s * 2.6, s * 5.2, s * 5.2); g.globalAlpha = 1; if (d.k === 'c') { g.fillStyle = '#f2b300'; g.beginPath(); g.arc(0, 0, s, 0, 7); g.fill(); g.fillStyle = '#fff3a0'; g.beginPath(); g.arc(-s * .3, -s * .3, s * .35, 0, 7); g.fill(); } else if (d.k === 'h' || d.k === 'n') { g.fillStyle = d.k === 'h' ? '#f2f2f2' : '#4a6a3a'; g.fillRect(-s, -s * .8, s * 2, s * 1.6); g.fillStyle = d.k === 'h' ? '#e03040' : '#ffd166'; g.fillRect(-s * .2, -s * .55, s * .4, s * 1.1); if (d.k === 'h') g.fillRect(-s * .55, -s * .2, s * 1.1, s * .4); } else if (d.k === 'w') { g.fillStyle = '#b5773e'; g.fillRect(-s, -s * .6, s * 2, s * 1.2); g.fillStyle = '#8a5428'; g.fillRect(-s, s * .1, s * 2, s * .5); } else { g.rotate(.8); g.fillStyle = '#aab4c2'; g.fillRect(-s * .8, -s * .8, s * 1.6, s * 1.6); g.fillStyle = '#e0e6ee'; g.fillRect(-s * .8, -s * .8, s * 1.6, s * .4); } g.restore(); }
  // 건물·자원·캐릭터를 줄(y) 순서대로
  const ents = Z.filter(z => z.hp > 0 && z.x > vx0 - 2 && z.x < vx1 + 2 && z.y > vy0 - 2 && z.y < vy1 + 2); if (P.dead <= 0) ents.push(P); for (const q of Object.values(OP)) if (q.dead <= 0) ents.push(q); ents.sort((a, b) => a.y - b.y); let ei = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) { const st = struct[idx(x, y)]; if (st) drawStruct(x, y, st); const o = obj[idx(x, y)]; if (o) drawObj(x, y, o); }
    drawProps(y); if (y === gen.y + 1) drawGen(); if (y === DOOR.y) STY.drawDoor();
    if (y === bench.y) drawBench();
    while (ei < ents.length && ents[ei].y < y + 1) { const e = ents[ei++]; e.pl ? drawPlayer(e) : drawZombie(e, 1); }
  }
  while (ei < ents.length) { const e = ents[ei++]; e.pl ? drawPlayer(e) : drawZombie(e, 1); }
  for (const n of nades) { const [px, py] = W2S(n.x, n.y); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(px, py + 3, SC * .12, SC * .07, 0, 0, 7); g.fill(); g.save(); g.translate(px, py - n.z * SC * .5); g.rotate(n.rot); g.fillStyle = NCOL[n.k || 'nade'] || '#3f5a32'; g.beginPath(); g.ellipse(0, 0, SC * .13, SC * .1, 0, 0, 7); g.fill(); outl(g, .03); g.fillStyle = '#c8c8c8'; g.fillRect(-SC * .04, -SC * .16, SC * .08, SC * .07); g.restore(); if (Math.floor(n.t * 8) % 2) { g.fillStyle = '#ff3040'; g.beginPath(); g.arc(px, py - n.z * SC * .5, 3, 0, 7); g.fill(); } }
  drawDrop(); STY.drawRec(); STY.drawHy();
  // 파티클
  for (const p of parts) { if (p.type === 'fire') continue; const [px, py] = W2S(p.x, p.y - (p.z || 0) * .3); const a = 1 - p.t / p.life; g.globalAlpha = p.type === 'dust' ? a * .35 : p.type === 'smoke' ? a * .25 : p.type === 'debris' ? Math.min(1, a * 3) : a; g.fillStyle = p.c; const s = p.s * SC * (p.type === 'dust' || p.type === 'smoke' ? 1 + p.t * 4 : 1); if (p.type === 'dust' || p.type === 'smoke') { g.beginPath(); g.arc(px, py, s, 0, 7); g.fill(); } else if (p.type === 'debris') { g.save(); g.translate(px, py); g.rotate(p.rot); g.fillRect(-s / 2, -s / 4, s, s / 2); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1; g.strokeRect(-s / 2, -s / 4, s, s / 2); g.restore(); } else g.fillRect(px - s / 2, py - s / 2, s, s); }
  g.globalAlpha = 1;
  // 총알 궤적
  g.lineCap = 'round';
  for (const t of tracers) { const a = 1 - t.t / t.life; const [ax, ay] = W2S(t.x, t.y), [bx, by] = W2S(t.x2, t.y2); const gr = g.createLinearGradient(ax, ay, bx, by); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.7, t.c); gr.addColorStop(1, '#fff'); g.strokeStyle = gr; g.globalAlpha = a; g.lineWidth = SC * .07; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
  g.globalAlpha = 1;
  // 건설 미리보기
  if (buildSel && buildSel !== 'tool' && !TOUCH) { const ty = buildSel === 'move' ? moving.s.type : buildSel; const [bx, by] = buildCell(); const ok = canPlace(bx, by) && (buildSel === 'move' || canPay(buildCost(ty))); const [px, py] = W2S(bx, by); g.globalAlpha = .12; g.fillStyle = ok ? '#7affc4' : '#ff4d5e'; g.beginPath(); const [cx, cy] = W2S(P.x, P.y); g.arc(cx, cy, 6 * SC, 0, 7); g.fill(); g.globalAlpha = .65; g.save(); g.translate(px, py); g.scale(SC, SC); const go = ty === 'gate' ? gateO(bx, by, buildSel, P, moving) ?? gRot ?? 0 : 0; if (ty === 'gate') drawGate(g, go, .5 + Math.sin(performance.now() / 500) * .5); else drawStructShape(g, ty, -Math.PI / 2); g.restore(); g.globalAlpha = 1; g.strokeStyle = ok ? '#7affc4' : '#ff4d5e'; g.lineWidth = 2; g.setLineDash([6, 4]); g.strokeRect(px + 1, py + 1, SC * (ty === 'gate' && !go ? 2 : 1) - 2, SC * (ty === 'gate' && go ? 2 : 1) - 2); g.setLineDash([]); if (ty === 'gate') { g.fillStyle = '#fff'; g.font = "700 13px 'Noto Sans KR',sans-serif"; g.textAlign = 'center'; g.fillText('R 돌리기', px + SC * (go ? .5 : 1), py - 8); } }
  ambient();
  // 어둠 · 조명
  if (dark > .1 && OPT.gfx) fog();
  if (dark > 0.02) drawLight();
  glow();
  if (rain && phase === 'night' && FX()) drawRain();
  // 숫자 팝업
  g.textAlign = 'center'; g.font = `400 ${Math.round(SC * .38)}px 'Black Han Sans',sans-serif`;
  for (const p of pops) { const [px, py] = W2S(p.x, p.y); const k = p.t / .7; g.globalAlpha = 1 - k * k; const sc2 = k < .15 ? 1 + (.15 - k) * 4 : 1; drawT(p.txt, px, py, Math.round(SC * .38), p.c, 4, sc2); }
  g.globalAlpha = 1;
  g.restore();
  // 화면 가장자리 어둡게 + 밤 색감
  if (dark <= .02) vign(g, innerWidth, innerHeight);
  if (phase === 'day' && dark > .02 && dark < .3) { g.fillStyle = 'rgba(255,220,150,.05)'; g.fillRect(0, 0, innerWidth, innerHeight); }
  if (hurtFlash > 0 || (P.hp < 30 && P.dead <= 0)) { const a = Math.max(hurtFlash, P.hp < 30 ? .25 + Math.sin(performance.now() / 200) * .1 : 0); hurtVig(a); }
  if (P.dead > 0 && !over) { g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(128,128,128,.85)'; g.fillRect(0, 0, innerWidth, innerHeight); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, innerWidth, innerHeight); g.fillStyle = '#fff'; g.font = `400 ${Math.round(SC * .8)}px 'Black Han Sans',sans-serif`; g.textAlign = 'center'; g.fillText('부활까지 ' + Math.ceil(P.dead), innerWidth / 2, innerHeight / 2); }
  if (TOUCH) for (const k of ['L', 'R']) { const t = TS[k]; if (!t) continue; g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.arc(t.ox, t.oy, 50, 0, 7); g.stroke(); const dx = t.x - t.ox, dy = t.y - t.oy, l = Math.min(50, Math.hypot(dx, dy)), a = Math.atan2(dy, dx); g.fillStyle = k === 'R' ? 'rgba(255,90,100,.6)' : 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(t.ox + Math.cos(a) * l, t.oy + Math.sin(a) * l, 22, 0, 7); g.fill(); }
  overlayX(); animOver(); STY.over(); TUT.draw();
  drawMini();
}
function fog() {
  const t = performance.now() / 1000, [vx0, vy0, vx1, vy1] = view(); g.save(); g.globalAlpha = Math.min(1, dark) * .5;
  for (let i = 0; i < 14; i++) { const fx = ((i * 37.3 + t * (.3 + (i % 3) * .1)) % (MW + 20)) - 10, fy = (i * 17.7) % MH; if (fx < vx0 - 8 || fx > vx1 + 8 || fy < vy0 - 8 || fy > vy1 + 8) continue; const [px, py] = W2S(fx, fy); const r = SC * (5 + (i % 4) * 1.5); const gr = g.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(150,165,190,.22)'); gr.addColorStop(1, 'rgba(150,165,190,0)'); g.fillStyle = gr; g.fillRect(px - r, py - r, r * 2, r * 2); }
  g.restore();
}
let drops2 = [];
function drawRain(noThunder) {
  if (drops2.length < 160) for (let i = 0; i < 160; i++) drops2.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, v: rnd(900, 1300) });
  g.save(); g.strokeStyle = 'rgba(170,190,220,.35)'; g.lineWidth = 1.2; g.beginPath();
  for (const d of drops2) { d.y += d.v / 60; d.x -= d.v / 60 * .25; if (d.y > innerHeight) { d.y = -10; d.x = Math.random() * innerWidth * 1.2; } g.moveTo(d.x, d.y); g.lineTo(d.x + 4, d.y - 16); }
  g.stroke(); g.restore();
  if (!noThunder && Math.random() < .002) { flashes.push({ x: camX, y: camY, a: 0, t: 0, life: .12, s: 12 }); setTimeout(() => SND.play('thunder'), 400); }
}
// 빛 번짐(더하기)
function glow() {
  g.save(); g.globalCompositeOperation = 'lighter';
  const G = (x, y, r, col, a) => { const [px, py] = W2S(x, y); if (px < -r * SC || py < -r * SC || px > innerWidth + r * SC || py > innerHeight + r * SC) return; const gr = g.createRadialGradient(px, py, 0, px, py, r * SC); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.beginPath(); g.arc(px, py, r * SC, 0, 7); g.fill(); };
  for (const f of flashes) G(f.x, f.y, 1.6 * f.s, '255,190,90', .55);
  const n = dark;
  if (n > .05) {
    for (let i = 0; i < MW * MH; i++) { const s2 = struct[i]; if (!s2) continue; if (s2.type === 'lamp') G(i % MW + .5, ((i / MW) | 0) + .25, 3.5, '255,200,120', .45 * n); }
    G(gen.x + 1.45, gen.y + 1.05, 2.4, '60,200,255', .5 * n);
    glowX(G, n); for (const z of Z) if (z.hp > 0 && z.t !== 'stalk') { const s2 = z.r / .36; G(z.x + Math.cos(z.ang) * .2 * s2, z.y + Math.sin(z.ang) * .2 * s2, .13 * s2, '255,30,40', .35 * n); }
  }
  g.restore();
}
function bar(x, y, w, v, col) { const [px, py] = W2S(x, y); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(px - w * SC / 2, py, w * SC, SC * .09); g.fillStyle = col; g.fillRect(px - w * SC / 2, py, w * SC * clamp(v, 0, 1), SC * .09); }
function drawObj(x, y, o) {
  const [px, py] = W2S(x, y), s = SC; g.save(); g.translate(px, py); if (o.hitT > 0) g.translate(rnd(-2, 2), rnd(-2, 2));
  switch (o.type) {
    case 'tree': { const sw = Math.sin(performance.now() / 900 + o.var * 9) * s * .02; const c = o.var < .5 ? ['#244a22', '#356c30', '#4e8e40', '#7ab35a'] : ['#21422e', '#2f6242', '#45845a', '#6fae7c']; g.beginPath(); for (const [ax, ay, ar] of [[.5, .42, .5], [.24, .5, .32], [.76, .5, .32], [.5, .2, .34]]) { g.moveTo(s * ax + sw + s * ar, s * ay); g.arc(s * ax + sw, s * ay, s * ar, 0, 7); } g.fillStyle = c[0]; g.fill(); outl(g, .04); g.fillStyle = c[1]; g.beginPath(); g.arc(s * .44 + sw, s * .36, s * .4, 0, 7); g.fill(); g.fillStyle = c[2]; g.beginPath(); g.arc(s * .38 + sw * 1.3, s * .28, s * .26, 0, 7); g.fill(); g.fillStyle = c[3]; g.beginPath(); g.arc(s * .32 + sw * 1.5, s * .2, s * .11, 0, 7); g.fill(); break; }
    case 'desk': { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(s * .12, s * .22, s * .82, s * .7); g.fillStyle = '#b7895a'; g.fillRect(s * .08, s * .12, s * .84, s * .5); g.fillStyle = '#d6aa76'; g.fillRect(s * .08, s * .12, s * .84, s * .1); g.fillStyle = '#4a5468'; g.fillRect(s * .3, s * .66, s * .4, s * .26); break; }
    case 'locker': { g.fillStyle = '#56708a'; g.fillRect(s * .1, s * .02, s * .8, s * .9); g.fillStyle = '#6d89a6'; g.fillRect(s * .1, s * .02, s * .8, s * .14); g.fillStyle = 'rgba(0,0,0,.35)'; for (let k = 0; k < 3; k++) g.fillRect(s * .22, s * (.3 + k * .1), s * .56, s * .03); g.fillStyle = '#c8d2dc'; g.fillRect(s * .74, s * .5, s * .05, s * .12); break; }
    case 'car': { const col = ['#c0392b', '#2f6fbf', '#e0b030', '#e8e8e8', '#2a2a30'][Math.floor(o.var * 5)]; g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.roundRect(s * .02, s * .14, s * .98, s * .82, s * .18); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(-s * .02, s * .04, s * 1.04, s * .82, s * .2); g.fill(); g.fillStyle = 'rgba(20,30,45,.85)'; g.fillRect(s * .18, s * .14, s * .64, s * .2); g.fillRect(s * .18, s * .56, s * .64, s * .16); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(s * .05, s * .07, s * .9, s * .05); break; }
    case 'crate': { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(s * .18, s * .2, s * .76, s * .76); g.fillStyle = '#a8763e'; g.fillRect(s * .12, s * .12, s * .76, s * .76); g.strokeStyle = '#6e4a22'; g.lineWidth = s * .06; g.strokeRect(s * .15, s * .15, s * .7, s * .7); g.beginPath(); g.moveTo(s * .15, s * .15); g.lineTo(s * .85, s * .85); g.stroke(); break; }
    case 'vend': { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(s * .14, s * .14, s * .82, s * .84); g.fillStyle = o.var < .5 ? '#d63a4a' : '#2f6fbf'; g.beginPath(); g.roundRect(s * .06, s * .02, s * .86, s * .88, s * .08); g.fill(); outl(g, .035); g.fillStyle = '#cfe8ff'; g.fillRect(s * .16, s * .12, s * .5, s * .5); g.fillStyle = ['#ffd166', '#7affc4', '#ff8aa0'][Math.floor(o.var * 3)]; for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) g.fillRect(s * (.2 + k * .15), s * (.18 + j * .22), s * .08, s * .14); g.fillStyle = '#1e222b'; g.fillRect(s * .18, s * .7, s * .46, s * .1); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(s * .72, s * .2, s * .1, s * .06); break; }
    case 'bin': { g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(s * .56, s * .62, s * .32, s * .26, 0, 0, 7); g.fill(); g.fillStyle = '#3f6a4a'; g.beginPath(); g.arc(s * .5, s * .5, s * .3, 0, 7); g.fill(); outl(g, .035); g.fillStyle = '#2a4a32'; g.beginPath(); g.arc(s * .5, s * .5, s * .2, 0, 7); g.fill(); g.fillStyle = '#c8c8b0'; g.fillRect(s * .4, s * .42, s * .14, s * .08); break; }
    default: drawObjX(o, s); break;
    case 'bench': { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(s * .06, s * .42, s * .92, s * .36); g.fillStyle = '#8a5a30'; for (let k = 0; k < 3; k++) g.fillRect(s * .02, s * (.3 + k * .13), s * .96, s * .1); g.fillStyle = '#3a3a42'; g.fillRect(s * .1, s * .3, s * .06, s * .45); g.fillRect(s * .84, s * .3, s * .06, s * .45); break; }
  }
  g.restore();
  if (o.hp < o.max) bar(x + .5, y - .05, .8, o.hp / o.max, '#ffd166');
}
function drawStruct(x, y, s) {
  const [px, py] = W2S(x, y); g.save(); g.translate(px, py); if (s.hitT > 0) g.translate(rnd(-2, 2), rnd(-2, 2)); const k = Math.min(1, s.born * 5); g.translate(SC / 2, SC / 2); g.scale(SC * (0.6 + .4 * k), SC * (0.6 + .4 * k)); g.translate(-.5, -.5); drawStructShape(g, s.type, s.ang); g.restore();
  if (s.hp < s.max) bar(x + .5, y - .05, .8, s.hp / s.max, s.type === 'barr' ? '#ffb347' : '#7affc4');
  if (s.lv > 1) { const [qx, qy] = W2S(x + .5, y + .92); g.fillStyle = '#ffd166'; g.font = `400 ${Math.round(SC * .22)}px 'Black Han Sans',sans-serif`; g.textAlign = 'center'; g.fillText('★'.repeat(s.lv - 1), qx, qy); }
}
function drawStructShape(c, id, ang) {
  if (id === 'barr') { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(.06, .2, .94, .78); c.fillStyle = '#9a6a3a'; c.fillRect(.02, .14, .96, .72); c.fillStyle = '#b8844e'; c.fillRect(.02, .14, .96, .14); c.strokeStyle = '#6a4422'; c.lineWidth = .08; c.beginPath(); c.moveTo(.08, .2); c.lineTo(.92, .8); c.moveTo(.92, .2); c.lineTo(.08, .8); c.stroke(); c.fillStyle = '#c8c8d0'; for (const [a, b] of [[.12, .3], [.84, .3], [.12, .7], [.84, .7]]) c.fillRect(a, b, .05, .05); }
  else if (id === 'steel') { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(.06, .1, .94, .9); c.fillStyle = '#6f7a8a'; c.fillRect(0, .02, 1, .9); c.fillStyle = '#9aa6b6'; c.fillRect(0, .02, 1, .16); c.strokeStyle = '#4a5462'; c.lineWidth = .04; c.strokeRect(.06, .22, .88, .64); c.fillStyle = '#d0d8e2'; for (const [a, b] of [[.12, .3], [.82, .3], [.12, .76], [.82, .76]]) { c.beginPath(); c.arc(a, b, .035, 0, 7); c.fill(); } }
  else if (id === 'turret') { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(.55, .58, .42, 0, 7); c.fill(); c.fillStyle = '#4a5462'; c.beginPath(); c.arc(.5, .5, .42, 0, 7); c.fill(); c.fillStyle = '#6f7a8a'; c.beginPath(); c.arc(.5, .5, .3, 0, 7); c.fill(); c.save(); c.translate(.5, .5); c.rotate(ang); c.fillStyle = '#2a2f3a'; c.fillRect(-recoil(), -.07, .55, .14); c.fillStyle = '#9fe8ff'; c.fillRect(-.12, -.1, .2, .2); c.restore(); }
  else if (id === 'spike') { c.fillStyle = 'rgba(80,60,40,.6)'; c.fillRect(.05, .05, .9, .9); c.fillStyle = '#c8ced8'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const a = .18 + i * .32, b = .18 + j * .32; c.beginPath(); c.moveTo(a - .1, b + .1); c.lineTo(a, b - .12); c.lineTo(a + .1, b + .1); c.fill(); } }
  else if (id === 'mine') { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(.52, .58, .3, .16, 0, 0, 7); c.fill(); c.fillStyle = '#4a5040'; c.beginPath(); c.ellipse(.5, .52, .28, .16, 0, 0, 7); c.fill(); c.fillStyle = '#6a7258'; c.beginPath(); c.ellipse(.5, .46, .2, .1, 0, 0, 7); c.fill(); c.fillStyle = (performance.now() / 400 | 0) % 2 ? '#ff3040' : '#601018'; c.beginPath(); c.arc(.5, .44, .05, 0, 7); c.fill(); }
  else if (structShapeX(c, id, ang)) { }
  else if (id === 'lamp') { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(.5, .8, .25, .1, 0, 0, 7); c.fill(); c.fillStyle = '#3a3f4a'; c.fillRect(.45, .25, .1, .55); c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(.5, .25, .17, 0, 7); c.fill(); c.fillStyle = 'rgba(255,233,160,.35)'; c.beginPath(); c.arc(.5, .25, .3, 0, 7); c.fill(); }
}
function drawStructIcon(c, id) { drawStructShape(c, id, -0.6); }
function drawGen() {
  const [px, py] = W2S(gen.x, gen.y), s = SC; g.save(); g.translate(px, py); if (gen.hitT > 0) g.translate(rnd(-3, 3), rnd(-3, 3));
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(s * .15, s * .3, s * 2, s * 1.9);
  g.fillStyle = '#3d4658'; g.fillRect(0, s * .1, s * 2, s * 1.8); g.fillStyle = '#56627a'; g.fillRect(0, s * .1, s * 2, s * .35);
  g.fillStyle = '#2a303e'; for (let k = 0; k < 5; k++) g.fillRect(s * .2, s * (.65 + k * .2), s * .7, s * .08);
  const t = performance.now() / 300, glow = .6 + Math.sin(t) * .25 * (gen.hp / gen.max);
  g.fillStyle = `rgba(58,214,255,${glow})`; g.beginPath(); g.arc(s * 1.45, s * 1.05, s * .32, 0, 7); g.fill();
  g.strokeStyle = '#9fe8ff'; g.lineWidth = 2; g.beginPath(); g.arc(s * 1.45, s * 1.05, s * .32, 0, 7); g.stroke();
  g.fillStyle = '#ffd166'; g.fillRect(s * 1.2, s * 1.55, s * .5, s * .12);
  g.restore(); bar(gen.x + 1, gen.y - .15, 1.8, gen.hp / gen.max, '#3ad6ff');
}
function drawBench() {
  const [px, py] = W2S(bench.x, bench.y), s = SC; g.save(); g.translate(px, py);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(s * .08, s * .25, s * .96, s * .75); g.fillStyle = '#7a5530'; g.fillRect(0, s * .15, s, s * .7); g.fillStyle = '#9a7040'; g.fillRect(0, s * .15, s, s * .16);
  g.fillStyle = '#c8ced8'; g.fillRect(s * .15, s * .38, s * .35, s * .08); g.fillStyle = '#e05050'; g.fillRect(s * .6, s * .35, s * .2, s * .2);
  if (phase === 'day') { g.fillStyle = '#ffd166'; g.font = `900 ${Math.round(s * .3)}px 'Black Han Sans',sans-serif`; g.textAlign = 'center'; g.fillText('작업대', s * .5, -s * .1 + Math.sin(performance.now() / 300) * 3); }
  g.restore();
}
function drawGun(c, id, kick, sc = 1) {
  c.save(); c.translate(-kick * .12, 0); const L = { pistol: .42, smg: .6, shotgun: .78, rifle: .95, mini: .85 }[id] || .42;
  const mt = c.createLinearGradient(0, -.08, 0, .08); mt.addColorStop(0, '#4a505e'); mt.addColorStop(.45, '#262a33'); mt.addColorStop(1, '#14161c');
  c.lineWidth = .025; c.strokeStyle = 'rgba(5,5,10,.85)';
  const rect = (x, y, w, h, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, .02); c.fill(); c.stroke(); };
  if (id === 'pistol') { rect(.2, -.055, .34, .11, mt); rect(.22, -.07, .26, .05, '#3a3f4b'); }
  if (id === 'smg') { rect(.18, -.06, .5, .12, mt); rect(.36, .04, .07, .17, '#1a1d24'); rect(.62, -.03, .14, .06, '#1a1d24'); }
  if (id === 'shotgun') { rect(.05, -.075, .3, .15, '#6e4424'); rect(.3, -.06, .55, .12, mt); rect(.42, .02, .22, .07, '#5a3820'); }
  if (id === 'rifle') { rect(.02, -.07, .32, .14, '#5d4528'); rect(.3, -.05, .72, .1, mt); rect(.38, -.15, .28, .08, '#20242c'); c.fillStyle = '#6fd0ff'; c.fillRect(.64, -.135, .02, .05); }
  if (id === 'mini') { rect(.15, -.14, .45, .28, '#3d4350'); c.fillStyle = '#ffb347'; c.fillRect(.2, -.12, .06, .24); for (const yy of [-.09, -.03, .03, .09]) rect(.58, yy - .022, .42, .044, mt); }
  gunX(c, id, rect, mt);
  if (id === 'rail') { rect(.05, -.08, .34, .16, '#2b3140'); rect(.36, -.1, .7, .06, mt); rect(.36, .04, .7, .06, mt); c.fillStyle = '#59e0ff'; c.fillRect(.4, -.025, .62, .05); c.fillRect(.12, -.05, .16, .03); }
  c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(.22, -.05, L * .7, .015);
  c.restore();
}
function drawPlayer(P = window.__me) {
  const CC = CH[P.ch], [px, py] = W2S(P.x, P.y), s = SC, JC = CC ? CC.col : PCOL[P.c || 0]; plAura(P, px, py, s); g.save(); g.translate(px, py);
  if (P.inv > 0 && Math.floor(P.inv * 10) % 2) g.globalAlpha = .5;
  const sh = g.createRadialGradient(s * .05, s * .12, 0, s * .05, s * .12, s * .46); sh.addColorStop(0, 'rgba(0,0,0,.42)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.beginPath(); g.ellipse(s * .05, s * .12, s * .46, s * .34, 0, 0, 7); g.fill();
  g.rotate(P.ang); const mv = Math.min(1, Math.hypot(P.vx || 0, P.vy || 0) / 3), st = Math.sin(P.step || 0) * mv, k = P.kick || 0;
  // 운동화
  for (const sd of [-1, 1]) { const fx = st * sd * s * .19 + s * .02, fy = sd * s * .14; g.fillStyle = '#20232b'; g.beginPath(); g.ellipse(fx, fy, s * .13, s * .075, 0, 0, 7); g.fill(); g.fillStyle = '#ecebe6'; g.beginPath(); g.ellipse(fx + s * .02, fy, s * .1, s * .06, 0, 0, 7); g.fill(); g.fillStyle = '#c8353e'; g.fillRect(fx - s * .02, fy - s * .012, s * .06, s * .024); }
  // 가방
  const bgd = g.createLinearGradient(-s * .44, 0, -s * .2, 0); bgd.addColorStop(0, CC ? CC.bag[0] : '#1f2a24'); bgd.addColorStop(1, CC ? CC.bag[1] : '#3b5245'); g.fillStyle = bgd; g.beginPath(); g.roundRect(-s * .44, -s * .2, s * .22, s * .4, s * .08); g.fill(); outl(g, .03);
  g.fillStyle = '#4c6a59'; g.beginPath(); g.roundRect(-s * .43, -s * .13, s * .09, s * .26, s * .04); g.fill(); g.fillStyle = '#c9b27a'; g.fillRect(-s * .395, -s * .03, s * .03, s * .06);
  // 몸 (교복 재킷 + 어깨)
  const bd = g.createLinearGradient(0, -s * .34, 0, s * .34); bd.addColorStop(0, JC[0]); bd.addColorStop(.55, JC[0]); bd.addColorStop(1, JC[1]);
  g.beginPath(); g.moveTo(-s * .2, -s * .3); g.quadraticCurveTo(s * .06, -s * .4, s * .2, -s * .24); g.quadraticCurveTo(s * .28, 0, s * .2, s * .24); g.quadraticCurveTo(s * .06, s * .4, -s * .2, s * .3); g.quadraticCurveTo(-s * .28, 0, -s * .2, -s * .3); g.fillStyle = bd; g.fill(); outl(g);
  g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = s * .02; g.beginPath(); g.moveTo(-s * .2, -s * .2); g.lineTo(-s * .26, -s * .14); g.moveTo(-s * .2, s * .2); g.lineTo(-s * .26, s * .14); g.stroke(); // 가방끈
  g.strokeStyle = '#2b2b33'; g.lineWidth = s * .035; g.beginPath(); g.moveTo(-s * .17, -s * .26); g.lineTo(s * .02, -s * .2); g.moveTo(-s * .17, s * .26); g.lineTo(s * .02, s * .2); g.stroke();
  g.fillStyle = '#f2f2ee'; g.beginPath(); g.moveTo(s * .1, -s * .09); g.lineTo(s * .2, 0); g.lineTo(s * .1, s * .09); g.closePath(); g.fill(); g.fillStyle = '#b3232f'; g.fillRect(s * .12, -s * .025, s * .08, s * .05); // 셔츠 깃 + 넥타이
  // 총
  g.save(); g.scale(s, s); drawGun(g, P.w, k); g.restore();
  // 두 팔로 총 잡기
  const hx1 = s * (.3 - k * .08), hy1 = s * .05, hx2 = s * (.52 - k * .08), hy2 = -s * .01;
  g.lineCap = 'round'; g.strokeStyle = 'rgba(8,8,16,.75)'; g.lineWidth = s * .145; g.beginPath(); g.moveTo(-s * .02, s * .25); g.quadraticCurveTo(s * .12, s * .2, hx1, hy1); g.moveTo(-s * .02, -s * .25); g.quadraticCurveTo(s * .25, -s * .22, hx2, hy2); g.stroke();
  g.strokeStyle = JC[1]; g.lineWidth = s * .11; g.stroke(); g.strokeStyle = JC[0]; g.lineWidth = s * .05; g.stroke();
  g.fillStyle = '#efe9e0'; g.beginPath(); g.arc(hx1 - s * .05, hy1 - s * .005, s * .045, 0, 7); g.arc(hx2 - s * .05, hy2, s * .045, 0, 7); g.fill();
  g.fillStyle = '#f1c9a2'; g.strokeStyle = 'rgba(8,8,16,.6)'; g.lineWidth = s * .02; for (const [hx, hy] of [[hx1, hy1], [hx2, hy2]]) { g.beginPath(); g.arc(hx, hy, s * .06, 0, 7); g.fill(); g.stroke(); }
  // 머리
  g.fillStyle = '#e8b994'; g.beginPath(); g.arc(s * .0, -s * .165, s * .04, 0, 7); g.arc(s * .0, s * .165, s * .04, 0, 7); g.fill();
  const hd = g.createRadialGradient(s * .08, -s * .04, 0, s * .02, 0, s * .19); hd.addColorStop(0, '#ffdcbc'); hd.addColorStop(1, '#e2ab86'); g.beginPath(); g.arc(s * .02, 0, s * .17, 0, 7); g.fillStyle = hd; g.fill(); outl(g, .035);
  const hr = g.createLinearGradient(-s * .15, -s * .1, s * .1, s * .1); hr.addColorStop(0, CC ? CC.hair[0] : '#120c0a'); hr.addColorStop(1, CC ? CC.hair[1] : '#3a2620');
  g.beginPath(); g.moveTo(s * .1, -s * .14); g.quadraticCurveTo(-s * .22, -s * .26, -s * .17, 0); g.quadraticCurveTo(-s * .22, s * .26, s * .1, s * .14); g.quadraticCurveTo(s * .16, s * .06, s * .13, 0); g.quadraticCurveTo(s * .16, -s * .06, s * .1, -s * .14); g.fillStyle = hr; g.fill();
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = s * .03; g.beginPath(); g.arc(-s * .02, 0, s * .1, -1.9, -.9); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = s * .012; g.beginPath(); g.moveTo(s * .11, -s * .03); g.lineTo(-s * .12, -s * .05); g.stroke();
  if (CC) topAcc(g, P.ch, s); if (P.batT > 0) drawBat(s, P.batT);
  g.restore();
  if (P.rlT > 0 && P === window.__me) { const kk = 1 - P.rlT / W().rl; bar(P.x, P.y - .75, .9, kk, '#ffd166'); }
  if (P !== window.__me) { const [nx, ny] = W2S(P.x, P.y - .62); g.font = `700 ${Math.round(SC * .26)}px 'Noto Sans KR',sans-serif`; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(P.n || '', nx, ny); g.fillStyle = PCOL[P.c || 0][0] === '#3a58a8' ? '#9fc0ff' : PCOL[P.c || 0][0]; g.fillText(P.n || '', nx, ny); bar(P.x, P.y - .55, .7, P.hp / (P.max || 100), P.hitT > 0 ? '#fff' : '#ff6b7a'); }
}
const SHIRT = ['#4f6a8a', '#7a7f5a', '#a8acb2', '#6a4a6a', '#4a6a5a', '#8a5a4a', '#3a4a6a'];
function drawZombie(z, alpha = 1, lieAng = null, lie = 0) {
  const [px, py] = W2S(z.x, z.y), s = SC * z.r / .36, d = ZT[z.t]; g.save(); g.translate(px, py); g.globalAlpha = alpha;
  if (!z.shirt) { z.shirt = isB(z.t) ? '#4a1e2c' : z.t === 'tank' ? '#3a4a52' : z.t === 'spit' ? '#46531f' : ZSH[z.t] || SHIRT[Math.random() * SHIRT.length | 0]; z.sd = Math.random(); }
  const sd = z.sd || .5, hit = z.hitT > 0, thin = z.t === 'runner' || z.t === 'leap' ? .82 : 1, wide = z.t === 'tank' || isB(z.t) ? 1.18 : z.t === 'boom' || z.t === 'split' ? 1.3 : 1;
  if (z.air > 0) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, s * .2, s * .3, s * .2, 0, 0, 7); g.fill(); g.translate(0, -s * .55); g.scale(1.18, 1.18); }
  if (z.t === 'stalk' && !lie && running) g.globalAlpha = alpha * (hit0(z) ? 1 : clamp(1.25 - dist(z.x, z.y, P.x, P.y) / 5, .13, 1));
  if (lie) { g.rotate(lieAng); g.scale(1 + lie * .15, 1 - lie * .25); }
  else { if (!NOSH) { const sh = g.createRadialGradient(s * .05, s * .12, 0, s * .05, s * .12, s * .48); sh.addColorStop(0, 'rgba(0,0,0,.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.beginPath(); g.ellipse(s * .05, s * .12, s * .48, s * .36, 0, 0, 7); g.fill(); } g.rotate(z.ang); }
  const sw = lie ? 0 : Math.sin(z.wob) * .1, skin = hit ? '#fff' : d.skin;
  // 다리 (한쪽 질질 끌기)
  g.fillStyle = '#23232a'; g.beginPath(); g.ellipse(sw * s * 1.2, -s * .14 * wide, s * .13, s * .08, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(-s * .06 - sw * s * .4, s * .15 * wide, s * .13, s * .08, .3, 0, 7); g.fill();
  // 팔: 한쪽은 쭉 뻗고 한쪽은 늘어짐
  const a1 = .52 + sw * 1.2, a2 = .34 - sw;
  g.lineCap = 'round'; const arm = (y0, x1, y1) => { g.strokeStyle = 'rgba(8,8,16,.7)'; g.lineWidth = s * .15; g.beginPath(); g.moveTo(0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = skin; g.lineWidth = s * .11; g.stroke(); g.strokeStyle = hit ? '#fff' : z.shirt; g.lineWidth = s * .13; g.beginPath(); g.moveTo(0, y0); g.lineTo(x1 * .42, y0 + (y1 - y0) * .42); g.stroke(); if (!hit) { g.strokeStyle = 'rgba(70,10,14,.55)'; g.lineWidth = s * .04; g.beginPath(); g.moveTo(x1 * .7, y0 + (y1 - y0) * .7); g.lineTo(x1 * .8, y0 + (y1 - y0) * .8); g.stroke(); } g.strokeStyle = skin; g.lineWidth = s * .025; for (const f of [-1, 0, 1]) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + s * .07, y1 + f * s * .035); g.stroke(); } };
  arm(-s * .24 * wide, s * a1, -s * .2 * wide + sw * s * .5); arm(s * .24 * wide, s * a2, s * .26 * wide - sw * s * .3);
  // 몸 (찢어진 옷)
  const bd = g.createLinearGradient(-s * .3, 0, s * .3, 0); bd.addColorStop(0, hit ? '#fff' : shade(z.shirt, -.35)); bd.addColorStop(1, hit ? '#fff' : z.shirt);
  g.beginPath(); const rx = s * .25 * thin, ry = s * .33 * wide; g.moveTo(rx * .8, -ry * .7); g.quadraticCurveTo(rx * 1.2, 0, rx * .8, ry * .7); g.quadraticCurveTo(0, ry * 1.12, -rx * .7, ry * .8);
  for (let i = 0; i <= 6; i++) { const t = i / 6, yy = ry * .8 - t * ry * 1.6, xx = -rx * (.95 + (i % 2 ? .18 : 0) * (.6 + sd)); g.lineTo(xx, yy); }
  g.quadraticCurveTo(0, -ry * 1.12, rx * .8, -ry * .7); g.fillStyle = bd; g.fill(); outl(g);
  if (!hit) { g.fillStyle = 'rgba(80,8,14,.55)'; g.beginPath(); g.ellipse(s * (.02 + sd * .08), s * (sd - .5) * .3, s * .09, s * .06, sd * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(80,8,14,.35)'; g.beginPath(); g.ellipse(-s * .1, s * .12, s * .05, s * .08, 0, 0, 7); g.fill(); }
  if (z.t === 'tank') { g.fillStyle = hit ? '#fff' : '#2a3238'; g.beginPath(); g.roundRect(-s * .18, -s * .3, s * .32, s * .6, s * .06); g.fill(); outl(g, .03); g.fillStyle = '#c8a23a'; g.fillRect(-s * .1, -s * .26, s * .04, s * .52); }
  if (isB(z.t)) { g.fillStyle = '#d6d0c4'; for (const yy of [-.3, -.12, .06, .24]) { g.beginPath(); g.moveTo(-s * .08, s * yy - s * .06); g.lineTo(-s * .38, s * yy); g.lineTo(-s * .08, s * yy + s * .06); g.fill(); outl(g, .02); } }
  if (z.t === 'spit' && !hit) { const pu = .5 + Math.sin(z.wob * 2) * .15; for (const [qx, qy, qr] of [[-.12, -.16, .09], [-.16, .1, .11], [.02, .2, .07]]) { g.fillStyle = `rgba(184,255,58,${pu + .25})`; g.beginPath(); g.arc(s * qx, s * qy, s * qr, 0, 7); g.fill(); outl(g, .02); } }
  // 머리 (앞으로 숙임)
  const hx = s * (z.t === 'runner' ? .14 : .08); const hd = g.createRadialGradient(hx + s * .05, -s * .05, 0, hx, 0, s * .19); hd.addColorStop(0, hit ? '#fff' : shade(d.skin, .12)); hd.addColorStop(1, hit ? '#fff' : shade(d.skin, -.3));
  g.beginPath(); g.arc(hx, 0, s * .175, 0, 7); g.fillStyle = hd; g.fill(); outl(g, .035);
  if (!hit) { g.fillStyle = 'rgba(25,20,18,.85)'; g.beginPath(); g.arc(hx - s * .03, 0, s * .16, Math.PI * (.55 + sd * .1), Math.PI * 1.2); g.fill(); g.beginPath(); g.arc(hx - s * .05, s * .02, s * .07, 0, 7); g.fill(); g.fillStyle = 'rgba(110,10,18,.7)'; g.beginPath(); g.ellipse(hx + s * .02, -s * .1 * (sd > .5 ? 1 : -1), s * .05, s * .03, 0, 0, 7); g.fill(); }
  const glowE = dark > .4 && !lie; if (glowE) { g.save(); if (NOSH) { g.shadowColor = '#ff2030'; g.shadowBlur = s * .25; } } g.fillStyle = glowE ? '#ff4050' : '#3a080c';
  if (!lie) zExtra(z, s, hit); g.fillStyle = glowE ? '#ff4050' : '#3a080c';
  g.beginPath(); g.arc(hx + s * .11, -s * .065, s * .036, 0, 7); g.arc(hx + s * .11, s * .065, s * .03, 0, 7); g.fill(); if (glowE) g.restore();
  g.fillStyle = '#1a0406'; g.beginPath(); g.ellipse(hx + s * .155, 0, s * .02, s * .05 + Math.abs(sw) * s * .2, 0, 0, 7); g.fill();
  g.restore();
  if (!lie) zOver(z, px, py, s);
  if (!lie && z.hp < z.max && !isB(z.t)) bar(z.x, z.y - z.r - .28, isB(z.t) ? 2 : .7, z.hp / z.max, '#ff4d5e');
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = n >> 8 & 255, b = n & 255; const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return `rgb(${f(r)},${f(gg)},${f(b)})`; }
let litCache = new Map();
function visPoly(x, y, a0, a1, R, n) { // 벽에 가려지는 빛 모양
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n, dx = Math.cos(a), dy = Math.sin(a); let d = R;
    for (let t = 0.2; t < R; t += 0.15) { const cx = Math.floor(x + dx * t), cy = Math.floor(y + dy * t); if (!inMap(cx, cy)) { d = t; break; } const tt = tile[idx(cx, cy)]; if (tt === T.WALL) { d = t + 0.1; break; } }
    pts.push(x + dx * d, y + dy * d);
  }
  return pts;
}
function drawLight() {
  const w = light.width, h = light.height, k = light.width / innerWidth;
  lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, w, h); lg.fillStyle = `rgba(6,9,28,${dark})`; lg.fillRect(0, 0, w, h);
  lg.globalCompositeOperation = 'destination-out';
  const grad = (x, y, r, a) => { const [px, py] = W2S(x, y); const gr = lg.createRadialGradient(px * k, py * k, 0, px * k, py * k, r * SC * k); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(.55, `rgba(0,0,0,${a * .7})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); return gr; };
  const L = (x, y, r, a = 1) => { const [px, py] = W2S(x, y); lg.fillStyle = grad(x, y, r, a); lg.beginPath(); lg.arc(px * k, py * k, r * SC * k, 0, 7); lg.fill(); };
  const poly = (x, y, pts, r, a, fan) => { lg.fillStyle = grad(x, y, r, a); lg.beginPath(); if (fan) { const [px, py] = W2S(x, y); lg.moveTo(px * k, py * k); } for (let i = 0; i < pts.length; i += 2) { const [px, py] = W2S(pts[i], pts[i + 1]); lg.lineTo(px * k, py * k); } lg.closePath(); lg.fill(); };
  if (P.dead <= 0) {
    L(P.x, P.y, 2.8, .85);
    const fl = 1 + (Math.random() < .03 ? -.3 : 0);
    poly(P.x, P.y, visPoly(P.x, P.y, P.ang - .46, P.ang + .46, 12, 48), 12, .97 * fl, true);
  }
  for (const q of Object.values(OP)) if (q.dead <= 0) { L(q.x, q.y, 2.2, .75); poly(q.x, q.y, visPoly(q.x, q.y, q.ang - .42, q.ang + .42, 10, 28), 10, .85, true); }
  L(gen.x + 1, gen.y + 1, 4.5, .85);
  for (let i = 0; i < MW * MH; i++) { const s2 = struct[i]; if (!s2) continue; const x = i % MW + .5, y = ((i / MW) | 0) + .4; if (s2.type === 'lamp') { let pts = litCache.get(i); if (!pts) { pts = visPoly(x, y, 0, Math.PI * 2, 7, 64); litCache.set(i, pts); } poly(x, y, pts, 7, .95, false); } else if (s2.type === 'turret') L(x, y, 1.4, .5); }
  for (const f of flashes) L(f.x, f.y, 3.5 * f.s, .9); lightX(L);
  for (const z of Z) if (isB(z.t) && z.hp > 0) L(z.x, z.y, 2, .3);
  g.drawImage(light, 0, 0, innerWidth, innerHeight);
  // 따뜻한 조명 색
  g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = Math.min(1, dark * 1.2);
  for (let i = 0; i < MW * MH; i++) { const s2 = struct[i]; if (s2 && s2.type === 'lamp') { const [px, py] = W2S(i % MW + .5, ((i / MW) | 0) + .4); const gr = g.createRadialGradient(px, py, 0, px, py, SC * 6); gr.addColorStop(0, 'rgba(255,190,100,.9)'); gr.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px, py, SC * 6, 0, 7); g.fill(); } }
  g.restore();
}
function drawMini() {
  if (TOUCH) return; const m = $('mini'), c = m.getContext('2d'), sx = m.width / MW, sy = m.height / MH;
  c.clearRect(0, 0, m.width, m.height); if (miniBase) c.drawImage(miniBase, 0, 0);
  c.fillStyle = '#ffd166'; for (let i = 0; i < MW * MH; i++) if (struct[i]) c.fillRect((i % MW) * sx, ((i / MW) | 0) * sy, sx, sy);
  c.fillStyle = '#3ad6ff'; c.fillRect(gen.x * sx, gen.y * sy, gen.w * sx, gen.h * sy);
  c.fillStyle = '#ff4d5e'; for (const z of Z) if (z.hp > 0) c.fillRect(z.x * sx - 1, z.y * sy - 1, isB(z.t) ? 5 : 2.5, isB(z.t) ? 5 : 2.5);
  { const R = STY.rec; if (R) { c.fillStyle = '#7fe0ff'; c.beginPath(); c.arc(R.x * sx, R.y * sy, 3.2 + Math.sin(performance.now() / 260), 0, 7); c.fill(); } }
  if (drop) { c.fillStyle = (performance.now() / 300 | 0) % 2 ? '#7affc4' : '#fff'; c.fillRect(drop.x * sx - 3, drop.y * sy - 3, 6, 6); }
  for (const q of Object.values(OP)) { c.fillStyle = PCOL[q.c || 0][0] === '#3a58a8' ? '#9fc0ff' : PCOL[q.c || 0][0]; c.beginPath(); c.arc(q.x * sx, q.y * sy, 3, 0, 7); c.fill(); }
  c.fillStyle = '#fff'; c.beginPath(); c.arc(P.x * sx, P.y * sy, 3, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.35)'; const [a, b, cc, dd] = view(); c.strokeRect(a * sx, b * sy, (cc - a) * sx, (dd - b) * sy);
}
// ───────────────── HUD ─────────────────
let lastRes = '';
function hud() {
  $('hpB').style.width = Math.max(0, P.hp / P.max * 100) + '%'; $('hpT').textContent = Math.ceil(P.hp);
  $('wName').textContent = W().n + (P.lv[P.w] ? ' +' + P.lv[P.w] : ''); $('ammo').textContent = P.rlT > 0 ? '장전 중' : `${P.ammo[P.w]} / ${W().mag}`;
  $('rlB').style.width = P.rlT > 0 ? (1 - P.rlT / W().rl) * 100 + '%' : '0';
  $('genB').style.width = Math.max(0, gen.hp / gen.max * 100) + '%';
  const ph = $('phase'); ph.className = phase === 'night' ? 'night' : ''; ph.textContent = phase === 'night' ? `${day}번째 밤` : `${day}일차 낮`;
  $('phaseS').textContent = phase === 'night' ? `남은 좀비 ${Z.filter(z => z.hp > 0).length + toSpawn.length}` : `해 지기까지 ${Math.max(0, Math.ceil(phaseT))}초`;
  hudX(); $('rW').textContent = res.w; $('rS').textContent = res.s; $('rC').textContent = res.c;
  if (phase !== ambPh) { ambPh = phase; SND.amb(phase === 'night'); }
  const key = bCat + BUILD.map(b => { const c = buildCost(b.id); return (c.w || 0) + (c.w > res.w ? 'x' : '') + (c.s || 0) + (c.s > res.s ? 'x' : '') + (c.c || 0) + (c.c > res.c ? 'x' : ''); }).join(); if (key !== lastRes) { lastRes = key; buildBar(); }
}

// ───────────────── 끝 ─────────────────
function gameOver(win) {
  if (isH()) { hostNet(0, true); NFN.toAll({ k: 'over', w: win ? 1 : 0 }); }
  over = true; running = false; SND.play('boss'); shake = 2; SND.amb(false); ambPh = '';
  $('bAgain').hidden = false; $('bAgain').disabled = isG(); $('bAgain').textContent = isH() ? '다 같이 다시 하기' : isG() ? '방장이 다시 시작하길 기다리는 중…' : '다시 하기';
  if (win) SND.play('dawn'); META.runs++; setTimeout(() => { if (over) showResult(win); }, win ? 500 : 1300);
}
$('bStart').onclick = () => { SND.play('pick'); SND.amb(false); ROLE = 'solo'; $('title').hidden = true; $('hud').hidden = false; newGame(); };
$('bAgain').onclick = () => { if (isH()) { NFN.start(Math.random() * 1e9 | 0); return; } if (isG()) return; $('over').hidden = true; $('hud').hidden = false; newGame(); };


// ───────────────── 루프 ─────────────────
let last = performance.now();

// ───────────────── 협동 (방장이 계산, 손님은 따라감) ─────────────────
const ZN = Object.keys(ZT), ZI = Object.fromEntries(ZN.map((k, i) => [k, i])), BI = Object.fromEntries(BUILD.map((b, i) => [b.id, i])), ON = Object.keys(OBJ), OI = Object.fromEntries(ON.map((k, i) => [k, i])), DK = ['c', 'w', 's', 'h', 'n'];
function myNick() { let n = ''; try { n = localStorage.getItem('nf-nick') || ''; } catch (e) {} return n || '생존자'; }
function gsnd(k) { SND.play(k); if (isH()) NFN.toAll({ k: 'snd', s: k }); }
function netKick() { netT = 0; }
function angLerp(a, b, t) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * t; }
function updOP(dt) {
  for (const q of Object.values(OP)) {
    const ox = q.x, oy = q.y, k = Math.min(1, dt * 12); q.x = lerp(q.x, q.tx, k); q.y = lerp(q.y, q.ty, k); q.ang = angLerp(q.ang, q.ta, k);
    if (dt > 0) { q.vx = (q.x - ox) / dt; q.vy = (q.y - oy) / dt; } const sp = Math.hypot(q.vx, q.vy); q.step += dt * sp * 2.2; q.kick = Math.max(0, q.kick - dt * 2.5); q.hitT -= dt;
  }
}
function setOP(id, v) { // v: [x, y, ang, wi, hp, max, dead, c]
  let q = OP[id]; const pm = NFN.players[id] || {};
  if (!q) q = OP[id] = { id, pl: true, x: v[0], y: v[1], tx: v[0], ty: v[1], ang: v[2], ta: v[2], vx: 0, vy: 0, step: 0, kick: 0, inv: 0, hitT: 0, w: 'pistol', hp: 100, max: 100, dead: 0 };
  if (Math.hypot(q.x - v[0], q.y - v[1]) > 4) { q.x = v[0]; q.y = v[1]; }
  q.tx = v[0]; q.ty = v[1]; q.ta = v[2]; const nw = WORDER[v[3]] || 'pistol'; q.w = nw; if (v[4] < q.hp) q.hitT = .2; q.hp = v[4]; q.max = v[5]; q.dead = v[6] ? 1 : 0; q.c = pm.c != null ? pm.c : (v[7] | 0); q.ch = CHK[v[8]] || 'leader'; if (v[9] != null) ST.by[id] = v[9]; q.n = pm.n || '친구';
}
function hostNet(dt, force) {
  while (netEvQ.length) { try { hostEv(netEvQ.shift()); } catch (e) { console.error(e); } }
  netT -= dt; if (netT > 0 && !force) return; netT = 0.1;
  const zz = []; for (const z of Z) if (z.hp > 0) zz.push(z.id, Math.round(z.x * 20), Math.round(z.y * 20), ZI[z.t], Math.max(1, Math.round(z.hp / z.max * 100)), Math.round(z.ang * 10), (z.hitT > 0 ? 1 : 0) | (z.elite ? 2 : 0) | (z.air > 0 ? 4 : 0) | (z.rush > 0 ? 8 : 0) | (z.burn > 0 ? 16 : 0) | (z.frz > 0 ? 32 : 0));
  let st = ''; for (let i = 0; i < MW * MH; i++) { const q = struct[i]; if (q && !(q.type === 'gate' && q.i0 !== i)) st += i + ',' + BI[q.type] + ',' + Math.max(1, Math.round(q.hp / q.max * 100)) + ',' + q.lv + ',' + (q.type === 'gate' ? q.o : Math.round(q.ang * 10)) + ';'; }
  let ob = ''; for (let i = 0; i < MW * MH; i++) { const o = obj[i]; if (o) ob += i + ',' + OI[o.type] + ';'; }
  if (ob !== objSig) { objSig = ob; NFN.setObj(ob); }
  const dr = []; for (const d of drops.slice(0, 80)) dr.push(Math.round(d.x * 10), Math.round(d.y * 10), DK.indexOf(d.k));
  const nd = []; for (const n of nades) nd.push(Math.round(n.x * 10), Math.round(n.y * 10), Math.round(n.z * 10), NK.indexOf(n.k || 'nade'));
  const pl = {}; for (const q of allP()) pl[q.id] = [Math.round(q.x * 100) / 100, Math.round(q.y * 100) / 100, Math.round(q.ang * 100) / 100, WORDER.indexOf(q.w), Math.ceil(q.hp), q.max, q.dead > 0 ? 1 : 0, q.c | 0, CHK.indexOf(q.ch), ST.by[q.id] | 0];
  NFN.snap({ t: phase === 'night' ? 1 : 0, pt: Math.round(phaseT * 10) / 10, d: day, r: [res.w, res.s, res.c], gh: Math.ceil(gen.hp), gm: gen.max, k: kills, ts: toSpawn ? toSpawn.length : 0, rn: rain, tm: [tm.tur, tm.gen, tm.shock], zn: packZones(), df: diff, z: zz, st, dr, nd, ad: drop ? [Math.round(drop.x * 10), Math.round(drop.y * 10), Math.round(drop.h * 10)] : 0, tr: netTr, bm: netBm, pl, ov: over ? 1 : 0, fn: STY.net(), rc: STY.netRec() });
  netTr = []; netBm = [];
}
function hostEv(e) {
  const q = OP[e.u]; if (!q && e.k !== 'pay') return;
  if (e.k === 'sh') { if (e.L && e.L[0]) STY.noise(e.L[0][0], e.L[0][1]); for (const [x, y, angs, d, r, p, snd, sp] of (e.L || [])) { const A = angs || []; for (let k = 0; k < A.length; k++) if (sp) spFire(sp, x, y, A[k], d, r, e.u); else fireRay(x, y, A[k], d, r, p, true, e.u, k ? '' : snd); SND.play(snd, clamp(1.1 - dist(x, y, P.x, P.y) / 16, .05, .8), pan(x)); muzzle(x, y, A[0] || 0, 1); } }
  else if (e.k === 'nd') nades.push({ x: e.x, y: e.y, vx: e.vx, vy: e.vy, z: .4, vz: 4, t: 0, rot: 0, k: e.tk, m: e.m });
  else if (STY.ev(e)) { } else if (hostEvX(e, q)) { }
  else if (e.k === 'pay') { const c = e.c || {}; if ((c.c || 0) <= res.c && (c.w || 0) <= res.w && (c.s || 0) <= res.s) { res.c -= c.c || 0; res.w -= c.w || 0; res.s -= c.s || 0; hostAct(e.a); NFN.to(e.u, { k: 'paid', rid: e.rid }); hud(); } else NFN.to(e.u, { k: 'nopay', rid: e.rid }); }
  else if (e.k === 'b') { const b = BK[e.id]; if (b && b.cat < 9 && canPay(buildCost(e.id, q.ch)) && canPlace(e.x, e.y, e.id, q, null, e.id === 'gate' ? e.o | 0 : null)) doBuild(b, e.x, e.y, q.ch, e.o | 0); else NFN.to(e.u, { k: 'nope' }); }
  else if (e.k === 'm') { if (['rep', 'up', 'del', 'rot'].includes(e.a)) { mngApply(e.a, e.x, e.y); hud(); buildBar(); } }
  else if (e.k === 'mv') { const s0 = struct[e.i]; if (s0) { const o0 = s0.o; offStruct(e.i); if (canPlace(e.x, e.y, 'move', q, { s: s0 }, isGate(s0) ? e.o | 0 : null)) { s0.born = 0; putStruct(s0, e.x, e.y, e.o); SND.play('build', .5); } else { putStruct(s0, e.i % MW, (e.i / MW) | 0, o0); NFN.to(e.u, { k: 'nope' }); } litCache.clear(); flowDirty = true; } }
}
function guestUpdate(dt) {
  phaseT -= dt;
  if (phase === 'day') dark = lerp(dark, phaseT < 8 ? 0.55 * (1 - Math.max(0, phaseT) / 8) : 0, Math.min(1, dt * 2)); else dark = lerp(dark, 0.9, Math.min(1, dt * 0.8));
  updPlayer(dt); updOP(dt);
  for (const z of Z) { const k = Math.min(1, dt * 10); z.x = lerp(z.x, z.tx, k); z.y = lerp(z.y, z.ty, k); z.hitT -= dt; z.wob += dt * z.spd * 3; z.groanT -= dt; if (z.groanT <= 0) { z.groanT = rnd(4, 10); if (dist(z.x, z.y, P.x, P.y) < 12) SND.play('groan', isB(z.t) ? 1.5 : 0.6, pan(z.x)); } }
  for (const n of nades) { n.t += dt; n.rot += dt * 12; }
  if (drop) drop.t += dt; for (const q of zones) q.t += dt;
  for (const k in struct) if (struct[k] && struct[k].hitT > 0) struct[k].hitT -= dt;
  updMisc(dt);
  netT -= dt; if (netT <= 0) { netT = 1 / 12; NFN.input({ x: r1(P.x * 10) / 10, y: r1(P.y * 10) / 10, a: Math.round(P.ang * 100) / 100, w: WORDER.indexOf(P.w), hp: Math.ceil(P.hp), mx: P.max, d: P.dead > 0 ? 1 : 0, ch: CHK.indexOf(P.ch) }); if (myShots.length) { NFN.ev({ k: 'sh', L: myShots }); myShots = []; } }
  if (performance.now() - lastSnapAt > 6000 && !over) { lastSnapAt = performance.now(); showHint('방장 연결이 불안정해…', 2); }
  cam(dt);
  hudT -= dt; if (hudT <= 0) { hud(); hudT = 0.1; }
}
let lastGh = 0;
function gSnap(s) {
  if (!running && !over) return; lastSnapAt = performance.now();
  phase = s.t ? 'night' : 'day'; phaseT = s.pt; day = s.d; res.w = s.r[0]; res.s = s.r[1]; res.c = s.r[2];
  if (s.tm) tm = { tur: s.tm[0], gen: s.tm[1], shock: s.tm[2] };
  unpackZones(s.zn || []); if (s.df != null) diff = s.df;
  if (s.gh < lastGh) gen.hitT = .2; lastGh = gen.hp = s.gh; gen.max = s.gm; kills = s.k; toSpawn = new Array(s.ts | 0); rain = s.rn | 0;
  const zz = s.z || [], seen = new Set(), byId = new Map(Z.map(z => [z.id, z]));
  for (let i = 0; i < zz.length; i += 7) {
    const id = zz[i], t = ZN[zz[i + 3]], x = zz[i + 1] / 20, y = zz[i + 2] / 20; let z = byId.get(id);
    if (!z) { const d = ZT[t]; z = { id, x, y, tx: x, ty: y, vx: 0, vy: 0, t, hp: 100, max: 100, r: d.r, spd: d.spd, atkT: 0, hitT: 0, ang: 0, wob: Math.random() * 6, groanT: rnd(2, 8), slow: 0 }; Z.push(z); }
    z.tx = x; z.ty = y; z.hp = zz[i + 4]; z.ang = zz[i + 5] / 10; const fl = zz[i + 6]; if (fl & 1) z.hitT = .1; z.elite = fl & 2 ? 1 : 0; z.air = fl & 4 ? .2 : 0; z.rush = fl & 8 ? 1 : 0; z.burn = fl & 16 ? 1 : 0; z.frz = fl & 32 ? 1 : 0; seen.add(id);
  }
  for (const z of Z) if (!seen.has(z.id)) { z.x = z.tx; z.y = z.ty; z.hp = 0; killZ(z); }
  Z = Z.filter(z => seen.has(z.id));
  if (s.st !== stSig) {
    stSig = s.st || ''; const M = new Map(); for (const e of stSig.split(';')) { if (!e) continue; const a = e.split(','); M.set(+a[0], a); if (BUILD[+a[1]].id === 'gate') M.set(+a[0] + (+a[4] ? MW : 1), a); }
    let changed = false;
    for (let i = 0; i < MW * MH; i++) { const cur = struct[i]; if (!cur) continue; const a = M.get(i); if (!a || BUILD[+a[1]].id !== cur.type || (isGate(cur) && (+a[0] !== cur.i0 || +a[4] !== cur.o))) { breakStruct(i % MW, (i / MW) | 0); changed = true; } }
    for (const [i, a] of M) { if (i !== +a[0]) continue; const ty = BUILD[+a[1]].id, hp = +a[2]; let cur = struct[i]; if (!cur) { cur = { type: ty, hp, max: 100, hitT: 0, ang: +a[4] / 10, fireT: 0, born: 0, lv: +a[3] }; putStruct(cur, i % MW, (i / MW) | 0, +a[4]); changed = true; } else { if (hp < cur.hp) cur.hitT = .15; cur.hp = hp; cur.lv = +a[3]; if (ty !== 'gate') cur.ang = +a[4] / 10; } }
    if (changed) litCache.clear();
  }
  drops = []; const dr = s.dr || []; for (let i = 0; i < dr.length; i += 3) drops.push({ x: dr[i] / 10, y: dr[i + 1] / 10, k: DK[dr[i + 2]], t: i * .37, vx: 0, vy: 0 });
  const nd = s.nd || []; const nn = []; for (let i = 0; i < nd.length; i += 4) { const o = nades[nn.length]; nn.push({ x: nd[i] / 10, y: nd[i + 1] / 10, z: nd[i + 2] / 10, k: NK[nd[i + 3]], t: o ? o.t : 0, rot: o ? o.rot : 0 }); } nades = nn;
  if (s.ad) { if (!drop) drop = { t: 0 }; drop.x = s.ad[0] / 10; drop.y = s.ad[1] / 10; const h = s.ad[2] / 10; if (drop.h > 0 && h <= 0) { SND.play('breakw'); shake = .4; } drop.h = h; drop.landed = h <= 0; } else drop = null;
  const heard = new Set();
  for (const t of (s.tr || [])) { const [x, y, x2, y2, own, snd] = t; if (own === P.id) continue; if (own === 'ac') { acidFx(x, y, x2, y2); continue; } if (spFxNet(t)) continue; tracers.push({ x, y, x2, y2, t: 0, life: .07, c: own ? '#fff3c0' : '#9fe8ff' }); if (snd && !heard.has(own + snd)) { heard.add(own + snd); SND.play(snd, clamp(1.1 - dist(x, y, P.x, P.y) / 16, .05, .8), pan(x)); muzzle(x, y, Math.atan2(y2 - y, x2 - x), snd === 'turret' ? .7 : 1); } }
  for (const b of (s.bm || [])) b[3] ? shockFx(b[0], b[1], b[2]) : boom(b[0], b[1], b[2], 0);
  const pl = s.pl || {}; for (const id of Object.keys(OP)) if (!pl[id]) delete OP[id];
  for (const [id, v] of Object.entries(pl)) if (id !== P.id) setOP(id, v); else ST.by[id] = v[9] | 0;
  STY.snap(s); if (s.ov && !over) gameOver();
}
function gObj(str) {
  if (!running) return; const M = new Map(); for (const e of str.split(';')) { if (!e) continue; const a = e.split(','); M.set(+a[0], ON[+a[1]]); }
  for (let i = 0; i < MW * MH; i++) { const o = obj[i]; if (o && M.get(i) !== o.type) { obj[i] = null; objBreakFx(i % MW, (i / MW) | 0, OBJ[o.type]); } }
  for (const [i, ty] of M) if (!obj[i]) obj[i] = { type: ty, hp: OBJ[ty].hp, max: OBJ[ty].hp, hitT: 0, var: Math.random() };
}
function gTo(e) {
  if (e.k === 'hurt') hurtP(e.d, { x: e.x, y: e.y });
  else if (e.k === 'pk') gotDrop(e.c);
  else if (STY.to(e)) { } else if (guestToX(e)) { }
  else if (e.k === 'gr') { P.gren += e.n; popAt(P.x, P.y - .8, '수류탄 +' + e.n, '#7affc4'); SND.play('buy'); hud(); }
  else if (e.k === 'paid') { const f = payQ[e.rid]; delete payQ[e.rid]; if (f) f(); hud(); }
  else if (e.k === 'nopay') { delete payQ[e.rid]; SND.play('nope'); showHint('코인·재료가 모자라 (다른 사람이 먼저 썼을 수도)'); }
  else if (e.k === 'nope') { SND.play('nope'); showHint('여기엔 못 지어'); }
  else if (e.k === 'ban') banner(e.t, e.c, e.s);
  else if (e.k === 'snd') SND.play(e.s);
  else if (e.k === 'perk') { const p = PERKS.find(q => q.id === e.id); if (p && p.id !== 'gen') { p.f(); hud(); } }
  else if (e.k === 'over') { if (!over) gameOver(e.w); }
}
NFN.on.ev = e => { if (isH()) netEvQ.push(e); };
NFN.on.inputs = all => { if (!isH()) return; for (const [u, v] of Object.entries(all)) { if (u === NFN.uid || !NFN.players[u] || !v) continue; setOP(u, [v.x, v.y, v.a, v.w, v.hp, v.mx || 100, v.d, 0, v.ch | 0]); } for (const u of Object.keys(OP)) if (!all[u] || !NFN.players[u]) delete OP[u]; };
NFN.on.snap = s => { if (isG()) gSnap(s); };
NFN.on.obj = str => { if (isG()) gObj(str); };
NFN.on.to = e => { if (isG()) gTo(e); };
NFN.on.start = seed => {
  ROLE = NFN.host ? 'host' : 'guest'; ['title', 'lobby', 'over'].forEach(k => $(k).hidden = true); $('hud').hidden = false; selBuild(null); $('shop').hidden = true; $('perk').hidden = true;
  lastGh = 0; lastSnapAt = performance.now(); paused = false; SND.amb(false); newGame(seed); SND.play('pick');
};
NFN.on.players = pl => { drawLobby(); if (isH()) for (const u of Object.keys(OP)) if (!pl[u]) delete OP[u]; };
NFN.on.closed = () => {
  if (running || over) { if (!over) { banner('방장이 나갔어', '#ff4d5e', '게임이 끝났어'); setTimeout(() => { running = false; over = true; showResult(false); $('overS').insertAdjacentHTML('afterbegin', '<p>방장이 나가서 게임이 끝났어</p>'); $('bAgain').hidden = true; }, 1800); } }
  else { $('lobby').hidden = true; $('title').hidden = false; showToast('방이 닫혔어'); }
  ROLE = 'solo';
};
function showToast(t) { const b = $('lbMsg'); if (b) { b.textContent = t; b.hidden = false; } }
// 로비
const lb = { busy: false };
function drawLobby() {
  const L = $('lbP'); if (!L) return; L.innerHTML = '';
  const pl = Object.entries(NFN.players).sort((a, b) => a[1].c - b[1].c);
  for (const [u, p] of pl) { const d = document.createElement('div'); d.className = 'lbp'; d.innerHTML = `<i style="background:${PCOL[p.c || 0][0]}"></i><b></b>${u === NFN.uid ? '<small>나</small>' : ''}${p.c === 0 ? '<small class="hs">방장</small>' : ''}`; d.querySelector('b').textContent = p.n; L.appendChild(d); }
  for (let i = pl.length; i < 4; i++) { const d = document.createElement('div'); d.className = 'lbp empty'; d.innerHTML = '<i></i><b>빈 자리</b>'; L.appendChild(d); }
  $('lbCode').textContent = NFN.code || '----'; $('lbGo').hidden = !NFN.host; $('lbWait').hidden = NFN.host;
  $('lbGo').textContent = pl.length > 1 ? `${pl.length}명이서 시작` : '혼자라도 시작';
}
async function lbEnter(join) {
  if (lb.busy) return; lb.busy = true; const n = ($('nick').value || '').trim().slice(0, 8) || myNick(); try { localStorage.setItem('nf-nick', n); } catch (e) {}
  $('lbMsg').hidden = true; $('lbMsg').textContent = '';
  try {
    $('bCreate').disabled = $('bJoin').disabled = true; showToast('연결 중…');
    await NFN.init();
    const r = join ? await NFN.join($('code').value, n) : await NFN.create(n);
    if (r !== true) { showToast(r); return; }
    $('lbMsg').hidden = true; $('title').hidden = true; $('lobby').hidden = false; drawLobby();
  } catch (e) { console.error(e); showToast('연결 실패 · 잠시 후 다시 해줘'); }
  finally { lb.busy = false; $('bCreate').disabled = $('bJoin').disabled = false; }
}
$('bCreate').onclick = () => { SND.play('pick'); lbEnter(false); };
$('bJoin').onclick = () => { SND.play('pick'); lbEnter(true); };
$('code').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') lbEnter(true); });
$('nick').addEventListener('keydown', e => e.stopPropagation());
$('bJoinOpen').onclick = () => { SND.play('pick'); const j = $('joinr'); j.hidden = !j.hidden; $('bJoinOpen').parentElement.classList.toggle('on', !j.hidden); if (!j.hidden) $('code').focus(); };
$('bHow').onclick = () => { SND.play('pick'); $('how').hidden = false; };
document.querySelector('#how .hx').onclick = () => { $('how').hidden = true; };
function pressStart() { if ($('press').hidden || $('title').hidden) return; $('press').hidden = true; $('menu').hidden = false; SND.play('thunder'); titleFlash = 1; SND.amb(true); }
addEventListener('keydown', e => { if (!$('title').hidden && !$('press').hidden) pressStart(); });
$('press').addEventListener('click', pressStart);
document.querySelectorAll('.mn button, .mn a').forEach(b => b.addEventListener('mouseenter', () => SND.play('tick')));
$('lbGo').onclick = () => { SND.play('pick'); NFN.start(Math.random() * 1e9 | 0); };
$('lbLeave').onclick = () => { NFN.leave(); $('lobby').hidden = true; $('title').hidden = false; };
$('lbCopy').onclick = () => { const u = location.origin + location.pathname + '#' + NFN.code; try { navigator.clipboard.writeText(u); $('lbCopy').textContent = '복사됨!'; setTimeout(() => $('lbCopy').textContent = '초대 링크 복사', 1500); } catch (e) {} };
try { $('nick').value = localStorage.getItem('nf-nick') || ''; } catch (e) {}
{ const h = (location.hash || '').slice(1).toUpperCase(); if (/^[A-Z0-9]{4}$/.test(h)) { $('code').value = h; history.replaceState(null, '', location.pathname); } }
// ───────────────── 일시정지 · 설정 ─────────────────
let menuPause = false;
function togglePause(v = !menuPause) {
  if (!running || over) return; menuPause = v; $('pause').hidden = !v; $('opt').hidden = true; $('pHow').hidden = true;
  $('pNote').textContent = ROLE === 'solo' ? '게임이 멈췄어' : '협동 중에는 게임이 멈추지 않아 · 조심해!';
  if (v) { mouse.down = false; for (const k in K) K[k] = false; SND.play('pick'); } last = performance.now();
}
function drawOpt() {
  const L = $('optL'); L.innerHTML = '';
  const row = (lab, el) => { const d = document.createElement('label'); d.className = 'orow'; d.innerHTML = `<span>${lab}</span>`; d.appendChild(el); L.appendChild(d); };
  const slider = (k, after) => { const i = document.createElement('input'); i.type = 'range'; i.min = 0; i.max = 1; i.step = .05; i.value = OPT[k]; i.oninput = () => { OPT[k] = +i.value; saveOpt(); after && after(); }; return i; };
  const tog = (k, after) => { const b = document.createElement('button'); b.className = 'otg' + (OPT[k] ? ' on' : ''); b.textContent = OPT[k] ? '켜짐' : '꺼짐'; b.onclick = e => { e.preventDefault(); OPT[k] = OPT[k] ? 0 : 1; saveOpt(); after && after(); drawOpt(); }; return b; };
  row('배경 음악', slider('mus', () => MUS.vol())); row('효과음', slider('sfx', () => SND.vol())); row('바람·좀비 소리', slider('amb', () => SND.vol()));
  row('화면 흔들림', tog('shake')); row('피해 숫자', tog('dmg')); row('고급 그래픽 (비·안개·선명도)', tog('gfx', resize));
  const fs = document.createElement('button'); fs.className = 'otg'; fs.textContent = document.fullscreenElement ? '끄기' : '켜기'; fs.onclick = e => { e.preventDefault(); try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (x) {} setTimeout(drawOpt, 300); }; row('전체 화면', fs);
}
function openOpt() { drawOpt(); $('opt').hidden = false; }
function toTitle() {
  if (running && !over) { const r = payRun(false); if (r && r.B) toast(`${ico('badge', 18)} 배지 <b>+${r.B}</b> · XP <b>+${r.X}</b>`); }
  TUT.stop(); if (ROLE !== 'solo') NFN.leave(); ROLE = 'solo'; running = false; over = false; menuPause = false; paused = false; P.dead = 1; OP = {};
  ['hud', 'pause', 'over', 'shop', 'perk', 'lobby'].forEach(k => $(k).hidden = true); $('title').hidden = false; $('menu').hidden = false; $('press').hidden = true; SND.amb(true); STY.begin0(); drawMenu();
}
$('bPause').onclick = () => togglePause(true);
$('pResume').onclick = () => togglePause(false);
$('pOpt').onclick = () => openOpt();
$('pHowB').onclick = () => { $('pHow').hidden = false; };
$('bHome').onclick = () => toTitle();
$('pQuit').onclick = () => { if (ROLE === 'solo' || confirm('방에서 나갈까? (방장이면 방이 끝나)')) toTitle(); };
$('pRestart').onclick = () => { if (ROLE !== 'solo') { showHint('협동 중엔 다시 시작할 수 없어'); return; } togglePause(false); newGame(); };
$('bOpt').onclick = () => { SND.play('pick'); openOpt(); };
document.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { $(b.dataset.x).hidden = true; });
document.addEventListener('visibilitychange', () => { if (document.hidden && running && !over && ROLE === 'solo' && !menuPause && $('perk').hidden) togglePause(true); });
addEventListener('blur', () => { mouse.down = false; for (const k in K) K[k] = false; });
let ambPh = '';
window.__me = null;
function loop() { const t = performance.now(); if (TOUCH && t - last < 9.4) { requestAnimationFrame(loop); return; } let dt = (t - last) / 1000; last = t; qTick(dt * 1000); if (!(dt > 0)) dt = 0; if (dt > 0.05) dt = 0.05; requestAnimationFrame(loop); try { animTick(dt); if (running || over) { window.__me = P; update(dt); draw(); } else drawTitleBg(dt); } catch (e) { console.error(e); } }
let tbT = 0, titleZ = [], titleFlash = 0;
function drawTitleBg(dt) {
  tbT += dt;
  if (!ground) { P = { x: 48, y: 30, r: .34, hp: 1, max: 1, ang: 0, w: 'pistol', own: {}, lv: {}, ammo: {}, dead: 1, inv: 0, kick: 0, step: 0 }; const R0 = Math.random; let a = 99; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; try { makeMap(); } finally { Math.random = R0; } phase = 'night'; rain = 1; }
  if (!titleZ.length) for (let i = 0; i < 34; i++) { const t = i % 9 === 0 ? 'tank' : i % 3 === 0 ? 'runner' : 'walker', d = ZT[t]; titleZ.push({ x: gen.x + 1 + rnd(-24, 24), y: gen.y + 1 + rnd(-16, 16), t, r: d.r, spd: d.spd * .45 * rnd(.8, 1.2), hp: 1, max: 1, ang: 0, wob: rnd(0, 6), hitT: 0, vx: 0, vy: 0 }); }
  const cx = gen.x + 1, cy = gen.y + 1;
  for (const z of titleZ) { const dx = cx - z.x, dy = cy - z.y, l = Math.hypot(dx, dy) || 1; z.ang = Math.atan2(dy, dx) + Math.sin(z.wob * .3) * .3; z.x += Math.cos(z.ang) * z.spd * dt; z.y += Math.sin(z.ang) * z.spd * dt; z.wob += dt * z.spd * 6; if (l < 4.5) { const a = rnd(0, 6.28); z.x = cx + Math.cos(a) * 20; z.y = cy + Math.sin(a) * 13; } }
  const menu = !$('menu').hidden && innerWidth > 700; const tx = cx + (menu ? -7 : 0) + Math.sin(tbT * .05) * 3, ty = cy + 2 + Math.cos(tbT * .04) * 2;
  camX = lerp(camX || tx, tx, Math.min(1, dt * .8)); camY = lerp(camY || ty, ty, Math.min(1, dt * .8)); dark = .74;
  const sc0 = SC; SC = sc0 * (1.15 + Math.sin(tbT * .07) * .05);
  g.fillStyle = '#0d1a10'; g.fillRect(0, 0, innerWidth, innerHeight);
  blit(ground, 0, 0, MW, MH, 32);
  const [vx0, vy0, vx1, vy1] = view();
  const ents = titleZ.filter(z => z.x > vx0 - 2 && z.x < vx1 + 2 && z.y > vy0 - 2 && z.y < vy1 + 2).sort((a, b) => a.y - b.y); let ei = 0;
  for (let y = Math.max(0, Math.floor(vy0) - 1); y <= Math.min(MH - 1, Math.ceil(vy1) + 1); y++) {
    for (let x = Math.max(0, Math.floor(vx0) - 1); x <= Math.min(MW - 1, Math.ceil(vx1) + 1); x++) { const o = obj[idx(x, y)]; if (o) drawObj(x, y, o); }
    drawProps(y); if (y === gen.y + 1) drawGen(); if (y === DOOR.y) STY.drawDoor();
    while (ei < ents.length && ents[ei].y < y + 1) drawZombie(ents[ei++], 1);
  }
  if (Math.random() < dt * .08) { titleFlash = 1; setTimeout(() => SND.play('thunder', .7), 300 + Math.random() * 600); }
  for (let i = flashes.length - 1; i >= 0; i--) { flashes[i].t += dt; if (flashes[i].t > flashes[i].life) flashes.splice(i, 1); }
  fog(); drawLight(); drawRain(true); glow();
  SC = sc0;
  // 붉은 달빛 + 번개
  const rg = g.createRadialGradient(innerWidth * .82, innerHeight * .12, 0, innerWidth * .82, innerHeight * .12, innerWidth * .6); rg.addColorStop(0, 'rgba(160,20,30,.28)'); rg.addColorStop(1, 'rgba(160,20,30,0)'); g.fillStyle = rg; g.fillRect(0, 0, innerWidth, innerHeight);
  if (titleFlash > 0) { g.fillStyle = `rgba(200,215,255,${titleFlash * titleFlash * .55})`; g.fillRect(0, 0, innerWidth, innerHeight); titleFlash -= dt * (titleFlash > .5 ? 6 : 2.2); }
  const vg = g.createRadialGradient(innerWidth / 2, innerHeight / 2, Math.min(innerWidth, innerHeight) * .3, innerWidth / 2, innerHeight / 2, Math.max(innerWidth, innerHeight) * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,6,.75)'); g.fillStyle = vg; g.fillRect(0, 0, innerWidth, innerHeight);
}

window.__opx = () => OP;
window.__nf = { get kills() { return kills; }, spawnDrop, get drop() { return drop; }, offerPerk, openMng, get struct() { return struct; }, W2S, get P() { return P; }, get Z() { return Z; }, get res() { return res; }, get gen() { return gen; }, set phaseT(v) { phaseT = v; }, get phase() { return phase; }, spawnZ, startNight, newGame, K, mouse, selBuild, placeBuild, openShop, get day() { return day; } };
