// 오량 프로토콜 3:3 — 요원 · 스킬 · 3D 팀 데스매치
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { NET, net } from './net.js?v=22';
import { HP, RESPAWN, MATCH_T, WIN_K, EYE, EYE_C, RAD, GRAV, JUMP, RUN, WALK, CROUCH, W, PRIMARY, WDESC, AG, AK, BOT_NAMES, LVL, MAPS, MAPK } from './config.js?v=22';
import { clamp, rnd, AX, AZ, MSC, BOX, SMOKES, SPAWN, groundAt, ceilAt, pushOut, rayBox, rayWorld, raySphere, los, astar, freeSpot, buildWorld, boxMesh, addDynBox, removeDynBox, HITN, HITB, loadMap, mapTheme, MAP_ID } from './world.js?v=22';
import { ViewModel, gunModel } from './chars.js?v=22';
import { Char, loadAgentModel } from './models.js?v=22';
import { I, WI } from './icons.js?v=22';

const $ = id => document.getElementById(id);
const TOUCH = (() => { try { return matchMedia('(pointer:coarse)').matches; } catch (e) { return 'ontouchstart' in window; } })();
if (TOUCH) document.body.classList.add('touch');
const lerp = (a, b, t) => a + (b - a) * t;
const angD = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const now = () => performance.now() / 1000;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const hex = c => '#' + new THREE.Color(c).getHexString();
const SKILLICON = { sonic: I.sonic, fence: I.fence, storm: I.storm, wave: I.wave, rage: I.fire, boomer: I.boomer, mine: I.mine, punch: I.punch, frost: I.shard, knife: WI.knife, fireDrop: I.fire, coffin: I.coffin, crow: I.crow };
for (const el of document.querySelectorAll('[data-i]')) el.outerHTML = I[el.dataset.i] || '';
const wIcon = w => (W[w] && W[w].ic) || SKILLICON[w] || I.skull;
const SKILLNAME = { sonic: '음파탄', fence: '전기 울타리', storm: '낙뢰', wave: '해일', rage: '화염 폭주', boomer: '화염 부메랑', mine: '자기 지뢰', punch: '충전 펀치', frost: '얼음', knife: '칼', fireDrop: '화염 폭주' };

/* ───────── 설정 ───────── */
const OLD = (() => { try { return JSON.parse(localStorage.getItem('fps-s') || '{}'); } catch (e) { return {}; } })();
const S = Object.assign({ nick: OLD.nick || '', tro: OLD.tro || 0, sens: 0.5, adsMul: 1, tsens: 1, fov: 72, gq: TOUCH ? 'mid' : 'high', adsHold: !TOUCH, xc: '#00ffb0', vol: 0.8, snd: OLD.snd ?? true, auto: TOUCH, w: 'rifle', ag: 'wind', tr: true, fs: !TOUCH, rule: 'tdm' },
  (() => { try { return JSON.parse(localStorage.getItem('fps-s2') || '{}'); } catch (e) { return {}; } })());
const saveS = () => { try { localStorage.setItem('fps-s2', JSON.stringify(S)); } catch (e) {} };
if (!S.nick) S.nick = '플레이어' + Math.floor(Math.random() * 900 + 100);
if (!PRIMARY.includes(S.w)) S.w = 'rifle'; if (!AG[S.ag]) S.ag = 'wind';
const Q = S.gq;

/* ───────── 오디오 ───────── */
let AC = null, master = null, noiseBuf = null, OUT = null, REV = null;
// 잔향(울림) 버스 — 총소리 꼬리
function revBus() {
  if (REV || !AC) return REV; try {
    const len = AC.sampleRate * 1.8, b = AC.createBuffer(2, len, AC.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) { const k = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 3.2) * (i < 900 ? i / 900 : 1); } }
    const cv = AC.createConvolver(); cv.buffer = b; const g = AC.createGain(); g.gain.value = 0.32; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3500; cv.connect(lp); lp.connect(g); g.connect(master); REV = cv;
  } catch (e) { REV = null; } return REV;
}
// 위치 있는 소리: 좌우 방향 + 멀면 먹먹하게 + 울림
function at(pos, fn, wet = 0.35) {
  const a = ac(); if (!a || !S.snd) return; let pan = 0, far = 0;
  if (pos && ME) { const dx = pos.x - ME.pos.x, dz = pos.z - ME.pos.z; const d = Math.hypot(dx, dz); far = clamp(d / 55, 0, 1); const ang = Math.atan2(-dx, -dz); pan = clamp(-Math.sin(angD(ME.ry, ang)), -1, 1) * Math.min(1, d / 3) * 0.85; }
  const bus = a.createGain(); let node = bus;
  if (far > 0.05) { const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000 * Math.pow(1 - far, 2) + 900; node.connect(lp); node = lp; }
  if (a.createStereoPanner && pan) { const p = a.createStereoPanner(); p.pan.value = pan; node.connect(p); node = p; }
  node.connect(master); const r = revBus(); if (r) { const s = a.createGain(); s.gain.value = wet * (0.6 + far); bus.connect(s); s.connect(r); }
  OUT = bus; try { fn(); } finally { OUT = null; }
  setTimeout(() => { try { bus.disconnect(); } catch (e) {} }, 3000);
}
function gunSfx(kind, pos, vol) {
  const far = pos && ME ? pos.distanceTo(ME.pos) : 0;
  at(pos, () => { sfx(kind, vol); if (far > 28 && AC) { const t = AC.currentTime + far / 340; tone(t, 0.45, 75, 38, Math.min(0.35, 0.12 + far / 300), 'sine', 0.004); nz(t, 0.5, 500, 80, 0.08, 'lowpass'); } }, kind === 'sniper' || kind === 'shotgun' ? 0.5 : 0.35);
}
// 밟은 바닥 재질
function surfOf(e) { if (e.pos.y > 0.05) for (const b of BOX) if (Math.abs(b.y1 - e.pos.y) < 0.08 && e.pos.x > b.x0 - 0.3 && e.pos.x < b.x1 + 0.3 && e.pos.z > b.z0 - 0.3 && e.pos.z < b.z1 + 0.3) return b.c === 'cont' || b.c === 'vent' || b.c === 'trim' || b.c === 'tank' || b.c === 'skill' ? 'stepm' : b.c === 'crate' || b.c === 'wood' ? 'stepw' : 'step'; return MAP_ID === 'roof' ? 'steps' : 'step'; }
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); const comp = AC.createDynamicsCompressor(); master.connect(comp); comp.connect(AC.destination); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); if (master) master.gain.value = S.snd ? S.vol : 0; return AC; }
function noise() { if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.8, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return noiseBuf; }
function nz(t, len, f0, f1, vol, type = 'lowpass', q = 0.7) { const s = AC.createBufferSource(); s.buffer = noise(); s.loop = true; const f = AC.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + len); const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(f); f.connect(g); g.connect(OUT || master); s.start(t); s.stop(t + len + 0.02); }
function tone(t, len, f0, f1, vol, type = 'sine', att = 0.006) { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + len); const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g); g.connect(OUT || master); o.start(t); o.stop(t + len + 0.02); }
// FM 종소리: 반짝이는 금속성 '팅'
function fm(t, f, ratio, idx, len, vol, att = 0.002) {
  const c = AC.createOscillator(), m = AC.createOscillator(), mg = AC.createGain(), g = AC.createGain();
  c.frequency.setValueAtTime(f, t); m.frequency.setValueAtTime(f * ratio, t); mg.gain.setValueAtTime(f * idx, t); mg.gain.exponentialRampToValueAtTime(f * 0.02 + 1, t + len * 0.6);
  m.connect(mg); mg.connect(c.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0006, t + len);
  c.connect(g); g.connect(OUT || master); c.start(t); m.start(t); c.stop(t + len + 0.05); m.stop(t + len + 0.05);
}
// 금관 스탭: 디튠된 톱니파 여러 개 + 필터가 확 열렸다 닫힘 (오케스트라 히트 느낌)
function brass(t, fs, len, vol, att = 0.015, open = 3200) {
  const a = AC, lp = a.createBiquadFilter(), g = a.createGain(); lp.type = 'lowpass'; lp.Q.value = 2;
  lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(open, t + att + 0.03); lp.frequency.exponentialRampToValueAtTime(500, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.setValueAtTime(vol, t + Math.min(len * 0.3, 0.25)); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
  lp.connect(g); g.connect(OUT || master);
  for (const f of fs) for (const dt of [-7, 0, 7]) { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.detune.setValueAtTime(dt, t); o.connect(lp); o.start(t); o.stop(t + len + 0.05); }
}
// 킬 사운드: 팀파니 쿵 + 금관 화음 스탭, 연속 킬마다 화음이 올라가고 커짐
const KROOT = [73.42, 82.41, 98.0, 110.0, 130.81];
function killSnd(t, n, vol) {
  const r = KROOT[n - 1], len = 0.55 + n * 0.18;
  tone(t, 0.9, 95, 38, 0.95 * vol, 'sine', 0.002); nz(t, 0.35, 900, 60, 0.45 * vol, 'lowpass', 0.8); // 팀파니
  nz(t, 0.05, 9000, 2500, 0.3 * vol, 'highpass', 0.7); // 타격 어택
  brass(t + 0.005, [r * 2, r * 3, r * 4], len, 0.05 * vol * (1 + n * 0.12), 0.012, 2600 + n * 500);
  brass(t + 0.005, [r], len * 1.1, 0.06 * vol, 0.01, 900);
  if (n >= 2) brass(t + 0.01, [r * 5, r * 6], len, 0.025 * vol * n, 0.02, 4200); // 위로 화음 쌓기
  if (n >= 3) { nz(t + 0.02, 1.6, 7000, 3000, 0.14 * vol, 'highpass', 0.5); tone(t, 1.5, 48, 30, 0.6 * vol, 'sine', 0.004); } // 심벌 + 서브
}
function aceSnd(t, vol) {
  tone(t, 2.0, 80, 28, 1.0 * vol, 'sine', 0.002); nz(t, 0.6, 900, 50, 0.6 * vol, 'lowpass', 0.8); nz(t, 0.06, 9000, 2500, 0.4 * vol, 'highpass');
  const r = 65.41; [[r, r * 1.5, r * 2], [r * 1.1225, r * 1.6818, r * 2.245], [r * 1.335, r * 2, r * 2.67]].forEach((ch, i) => brass(t + i * 0.16, ch.flatMap(f => [f * 2, f * 4]), i === 2 ? 2.4 : 0.5, 0.045 * vol, 0.015, 3600));
  tone(t + 0.32, 2.0, 55, 40, 0.5 * vol, 'sine', 0.01); nz(t + 0.3, 2.4, 8000, 2500, 0.16 * vol, 'highpass', 0.5);
}
function crack(t, vol) { nz(t, 0.025, 11000, 5000, 0.55 * vol, 'highpass', 0.9); }
function mech(t, vol) { tone(t + 0.004, 0.025, 2600, 1700, 0.045 * vol, 'square', 0.001); nz(t + 0.006, 0.03, 4500, 2500, 0.06 * vol, 'bandpass', 4); }
function bell(t, f, len, vol) { for (const [r, a] of [[1, 1], [2.76, 0.45], [5.4, 0.25], [8.93, 0.12]]) tone(t, len / (0.6 + r * 0.25), f * r, 0, vol * a, 'sine', 0.002); }
function sfx(kind, vol = 1, lv = 1) {
  if (!S.snd) return; const a = ac(); if (!a || vol < 0.02) return; const t = a.currentTime;
  switch (kind) {
    case 'pistol': crack(t, vol * 0.8); nz(t, 0.12, 4000, 500, 0.5 * vol); tone(t, 0.08, 180, 60, 0.45 * vol, 'sine', 0.001); mech(t, vol); break;
    case 'smg': crack(t, vol * 0.6); nz(t, 0.08, 5000, 700, 0.42 * vol); tone(t, 0.06, 170, 70, 0.35 * vol, 'sine', 0.001); mech(t, vol * 0.7); break;
    case 'rifle': crack(t, vol); nz(t, 0.16, 3400, 260, 0.6 * vol); tone(t, 0.13, 140, 40, 0.75 * vol, 'sine', 0.001); tone(t, 0.06, 420, 160, 0.2 * vol, 'triangle', 0.001); nz(t + 0.02, 0.3, 900, 100, 0.16 * vol); mech(t, vol); break;
    case 'shotgun': crack(t, vol * 1.1); nz(t, 0.38, 2800, 140, 0.85 * vol); tone(t, 0.22, 100, 32, 0.9 * vol, 'sine', 0.001); nz(t + 0.03, 0.5, 700, 80, 0.22 * vol); break;
    case 'sniper': crack(t, vol * 1.3); nz(t, 0.5, 3800, 110, 0.85 * vol); tone(t, 0.35, 120, 28, 1.0 * vol, 'sine', 0.001); nz(t + 0.05, 0.8, 600, 70, 0.26 * vol); mech(t + 0.35, vol * 1.4); break;
    case 'blade': nz(t, 0.15, 6000, 2500, 0.3 * vol, 'bandpass', 3); tone(t, 0.12, 1800, 900, 0.08 * vol); break;
    case 'knife': nz(t, 0.18, 1500, 7000, 0.3 * vol, 'bandpass', 2); break;
    case 'stab': nz(t, 0.1, 900, 300, 0.5 * vol); tone(t, 0.1, 160, 60, 0.3 * vol, 'triangle'); break;
    case 'hit': tone(t, 0.05, 1600, 1300, 0.14 * vol, 'square'); nz(t, 0.03, 5000, 3000, 0.06 * vol, 'highpass'); break;
    case 'head': bell(t, 2600, 0.35, 0.2 * vol); nz(t, 0.04, 7000, 4000, 0.08 * vol, 'highpass'); break;
    case 'whiz': nz(t, 0.18, 2500, 6000, 0.22 * vol, 'bandpass', 4); break;
    case 'kill': killSnd(t, Math.min(lv || 1, 5), vol); break;
    case 'ace': aceSnd(t, vol); break;
    case 'fb': bell(t, 784, 1.2, 0.2 * vol); bell(t + 0.12, 1175, 1.0, 0.15 * vol); tone(t, 0.8, 98, 0, 0.35 * vol, 'triangle'); break;
    case 'streak': [659, 784, 988, 1319].forEach((f, i) => bell(t + i * 0.06, f * 2, 0.7, 0.12 * vol)); break;
    case 'wipe': [440, 554, 659, 880].forEach((f, i) => bell(t + i * 0.07, f * 2, 0.8, 0.12 * vol)); break;
    case 'lose1': [440, 349, 262].forEach((f, i) => tone(t + i * 0.12, 0.6, f, 0, 0.14 * vol, 'sine')); break;
    case 'hurt': nz(t, 0.12, 900, 200, 0.3 * vol); tone(t, 0.1, 200, 90, 0.2 * vol, 'sawtooth'); break;
    case 'ring': tone(t, 2.2, 3800, 3600, 0.09 * vol, 'sine', 0.01); tone(t, 2.0, 4300, 4100, 0.05 * vol, 'sine', 0.01); break;
    case 'flashhit': bell(t, 1760, 0.5, 0.15 * vol); bell(t + 0.08, 2349, 0.5, 0.1 * vol); break;
    case 'rel1': nz(t, 0.06, 3200, 1400, 0.16 * vol, 'bandpass', 2.5); tone(t + 0.005, 0.03, 1900, 1200, 0.05 * vol, 'square', 0.001); nz(t + 0.03, 0.12, 1800, 600, 0.08 * vol, 'bandpass', 1.5); break;
    case 'rel2': nz(t, 0.05, 2400, 900, 0.24 * vol, 'bandpass', 2.5); tone(t, 0.04, 520, 220, 0.12 * vol, 'square', 0.001); tone(t + 0.08, 0.03, 2400, 1800, 0.06 * vol, 'square', 0.001); nz(t + 0.08, 0.04, 4000, 2000, 0.1 * vol, 'bandpass', 3); break;
    case 'shellin': nz(t, 0.05, 2500, 1200, 0.18 * vol, 'bandpass', 3); tone(t + 0.02, 0.03, 700, 500, 0.06 * vol, 'square'); break;
    case 'equip': nz(t, 0.08, 2500, 1200, 0.12 * vol, 'bandpass', 2); break;
    case 'step': nz(t, 0.05, 1800, 300, 0.16 * vol, 'bandpass', 1.2); nz(t, 0.07, 400, 120, 0.2 * vol); tone(t, 0.04, 120, 70, 0.08 * vol, 'sine', 0.001); break;
    case 'stepm': nz(t, 0.05, 2500, 800, 0.14 * vol, 'bandpass', 2); tone(t, 0.18, 820 + Math.random() * 120, 780, 0.05 * vol, 'triangle', 0.001); tone(t, 0.12, 1340, 1300, 0.025 * vol, 'sine', 0.001); break;
    case 'stepw': nz(t, 0.08, 700, 200, 0.22 * vol, 'bandpass', 1.5); tone(t, 0.07, 180, 110, 0.12 * vol, 'sine', 0.001); break;
    case 'steps': nz(t, 0.07, 600, 200, 0.18 * vol); break;
    case 'jump': nz(t, 0.08, 700, 200, 0.15 * vol); break;
    case 'dash': nz(t, 0.35, 1200, 5000, 0.3 * vol, 'bandpass', 1); break;
    case 'flash': tone(t, 0.6, 3000, 4000, 0.15 * vol); nz(t, 0.3, 8000, 2000, 0.4 * vol, 'highpass'); break;
    case 'pulse': tone(t, 0.7, 300, 1200, 0.2 * vol); break;
    case 'boom': nz(t, 1.2, 1400, 40, 1.0 * vol); tone(t, 0.8, 70, 25, 0.9 * vol, 'triangle'); break;
    case 'heal': tone(t, 0.5, 500, 900, 0.15 * vol); tone(t + 0.1, 0.5, 750, 1200, 0.1 * vol); break;
    case 'wall': nz(t, 0.4, 300, 80, 0.5 * vol); tone(t, 0.3, 120, 60, 0.3 * vol, 'square'); break;
    case 'smoke': nz(t, 0.9, 900, 300, 0.25 * vol); break;
    case 'ice': nz(t, 0.4, 7000, 2000, 0.25 * vol, 'highpass'); bell(t, 1400, 0.6, 0.1 * vol); break;
    case 'zap': nz(t, 0.25, 4000, 800, 0.3 * vol, 'bandpass', 4); tone(t, 0.2, 90, 60, 0.2 * vol, 'sawtooth'); break;
    case 'ult': [440, 660, 880].forEach((f, i) => bell(t + i * 0.1, f, 0.6, 0.13 * vol)); break;
    case 'ping': bell(t, 1320, 0.4, 0.14 * vol); bell(t + 0.08, 1760, 0.35, 0.1 * vol); break;
    case 'pingE': tone(t, 0.12, 900, 0, 0.14 * vol, 'square'); tone(t + 0.13, 0.12, 900, 0, 0.14 * vol, 'square'); break;
    case 'tick': tone(t, 0.05, 800, 0, 0.12 * vol); break;
    case 'onetap': tone(t, 0.5, 2600, 2500, 0.16 * vol, 'sine', 0.002); tone(t, 0.6, 1300, 1290, 0.12 * vol, 'sine', 0.002); bell(t + 0.02, 1975, 0.9, 0.12 * vol); nz(t, 0.25, 9000, 3000, 0.12 * vol, 'highpass'); tone(t, 0.25, 90, 40, 0.5 * vol, 'sine', 0.001); break;
    case 'beep': tone(t, 0.09, 1900, 1850, 0.16 * vol, 'square', 0.002); break;
    case 'plantS': nz(t, 0.25, 2000, 600, 0.35 * vol, 'bandpass', 1.5); tone(t, 0.3, 140, 70, 0.4 * vol, 'sine', 0.003); tone(t + 0.05, 0.12, 1400, 1400, 0.12 * vol, 'square', 0.002); tone(t + 0.17, 0.12, 1760, 1760, 0.12 * vol, 'square', 0.002); break;
    case 'plantK': { const f = [1200, 1350, 1500, 1650, 1800][Math.random() * 5 | 0]; tone(t, 0.06, f, f, 0.13 * vol, 'square', 0.002); nz(t, 0.02, 6000, 3000, 0.12 * vol, 'highpass'); break; }
    case 'defS': nz(t, 0.18, 5000, 1500, 0.45 * vol, 'bandpass', 2); tone(t, 0.5, 90, 160, 0.35 * vol, 'sawtooth', 0.01); tone(t + 0.08, 0.35, 2200, 2600, 0.12 * vol, 'sine', 0.005); break;
    case 'defK': nz(t, 0.04, 7000, 4000, 0.3 * vol, 'highpass'); tone(t, 0.05, 2600, 2000, 0.12 * vol, 'square', 0.001); nz(t + 0.09, 0.05, 3500, 1200, 0.22 * vol, 'bandpass', 3); tone(t, 0.32, 110, 115, 0.1 * vol, 'sawtooth', 0.02); break;
    case 'go': bell(t, 784, 0.6, 0.18 * vol); bell(t + 0.1, 1047, 0.7, 0.16 * vol); break;
    case 'click': tone(t, 0.03, 300, 0, 0.1 * vol, 'square'); break;
  }
}
const distVol = (p, max = 45) => ME ? clamp(1.1 - p.distanceTo(ME.pos) / max, 0, 0.9) : 0.3;

/* ───────── 렌더 ───────── */
const cv = $('gl');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: Q !== 'low', powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio || 1, Q === 'high' ? 1.5 : Q === 'mid' ? 1.25 : 1));
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
if (Q !== 'low') { R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; }
const scene = new THREE.Scene();
const FOG = new THREE.Color(0xdfd2c0), DARKC = new THREE.Color(0x05030a); scene.fog = new THREE.Fog(FOG, 60, 230);
const cam = new THREE.PerspectiveCamera(S.fov, 1, 0.03, 600); scene.add(cam);
buildWorld(scene, Q);
FOG.setHex(mapTheme().fog);
const VM = new ViewModel(cam);
try { const pm = new THREE.PMREMGenerator(R); const env = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = env; VM.setEnv(env); pm.dispose(); } catch (e) { console.warn(e); }
const muzzleLight = new THREE.PointLight(0xffc070, 0, 7, 2); scene.add(muzzleLight);
// 후처리: 빛 번짐 + 색감 + 비네팅 (+ 계단 현상 줄이기)
const GRADE = {
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.12 }, vig: { value: 0.32 }, warm: { value: 0.03 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform sampler2D tDiffuse; uniform float sat; uniform float vig; uniform float warm; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); float l = dot(c.rgb, vec3(.2126,.7152,.0722)); c.rgb = mix(vec3(l), c.rgb, sat); c.rgb *= vec3(1.+warm, 1., 1.-warm); vec2 d = vUv - .5; c.rgb *= 1. - vig * smoothstep(.25, .85, dot(d, d) * 2.2); gl_FragColor = c; }',
};
let composer = null, vmPass = null, fxaa = null, bloom = null;
if (false) { // 빛 번짐 후처리는 너무 무거워서 게임 화면에선 끔 (무기 보기 화면에서만 씀)
  try {
    const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: Q === 'high' ? 4 : 0 });
    composer = new EffectComposer(R, rt);
    composer.addPass(new RenderPass(scene, cam));
    vmPass = new RenderPass(VM.scene, VM.vcam); vmPass.clear = false; vmPass.clearDepth = true; composer.addPass(vmPass);
    bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), Q === 'high' ? 0.42 : 0.32, 0.45, 0.9); composer.addPass(bloom);
    composer.addPass(new ShaderPass(GRADE)); composer.addPass(new OutputPass());
    if (Q !== 'high') { fxaa = new ShaderPass(FXAAShader); composer.addPass(fxaa); }
  } catch (e) { console.warn('post', e); composer = null; }
}
const BASES = {};
async function preload(agents) { for (const a of new Set(agents)) { const k = (AG[a] || AG.wind).model; if (!BASES[k]) BASES[k] = await loadAgentModel(a); } }
preload(AK).catch(e => console.warn('model', e)); // 미리 불러오기

/* 효과 */
const FX = [];
const trGeo = new THREE.BoxGeometry(1, 1, 1); trGeo.translate(0, 0, -0.5);
function tracer(a, b, col, mine) {
  if (!S.tr) return; const L = a.distanceTo(b); if (L < 0.3) return;
  const line = new THREE.Mesh(trGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  line.position.copy(a); line.lookAt(b); line.scale.set(0.012, 0.012, L); scene.add(line); FX.push({ o: line, t: 0.12, T: 0.12, k: 'fade', op: 0.35 });
  const st = new THREE.Mesh(trGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
  st.position.copy(a); st.lookAt(b); const len = Math.min(L, mine ? 2.2 : 3); st.scale.set(0.035, 0.035, len);
  const g = new THREE.Mesh(trGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })); g.scale.set(2.6, 2.6, 1); st.add(g);
  scene.add(st); const T = Math.max(0.03, (L - len) / 260); FX.push({ o: st, t: T, T, k: 'bullet', a: a.clone(), d: b.clone().sub(a).normalize(), L: L - len });
}
const pGeo = new THREE.BoxGeometry(1, 1, 1);
function parts(p, col, n, spd = 3, size = 0.06, life = 0.4, grav = 12) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true })); m.scale.setScalar(size * rnd(0.6, 1.3)); m.position.copy(p); scene.add(m); FX.push({ o: m, t: life, T: life, k: 'p', g: grav, v: V3(rnd(-spd, spd), rnd(0, spd * 1.2), rnd(-spd, spd)) }); } }
const holeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(8,8,8,1)'); gr.addColorStop(0.22, 'rgba(20,18,16,.95)'); gr.addColorStop(0.35, 'rgba(60,55,50,.6)'); gr.addColorStop(0.7, 'rgba(90,85,80,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(20,20,20,.5)'; g.lineWidth = 1; for (let i = 0; i < 7; i++) { const a = Math.random() * 6.3; g.beginPath(); g.moveTo(32 + Math.cos(a) * 6, 32 + Math.sin(a) * 6); g.lineTo(32 + Math.cos(a + 0.2) * (14 + Math.random() * 10), 32 + Math.sin(a + 0.2) * (14 + Math.random() * 10)); g.stroke(); } return new THREE.CanvasTexture(c); })();
const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const decalGeo = new THREE.PlaneGeometry(0.16, 0.16), decalMat = new THREE.MeshBasicMaterial({ map: holeTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
function puff(p, col, size, life, rise = 0.6, op = 0.7) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: col, transparent: true, opacity: op, depthWrite: false })); s.position.copy(p); s.scale.setScalar(size * 0.4); s.material.rotation = Math.random() * 6; scene.add(s); FX.push({ o: s, t: life, T: life, k: 'puff', s: size, op, rise }); }
const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, blending: THREE.AdditiveBlending, transparent: true });
function sparks(p, n, n2) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(pGeo, sparkMat); m.scale.set(0.012, 0.012, rnd(0.06, 0.14)); m.position.copy(p); const v = n2.clone().multiplyScalar(rnd(2, 6)).add(V3(rnd(-3, 3), rnd(0, 4), rnd(-3, 3))); m.lookAt(p.clone().add(v)); scene.add(m); FX.push({ o: m, t: rnd(0.15, 0.35), T: 0.35, k: 'p', g: 9, v, noFade: 1, look: 1 }); } }
// 맞은 재질별 탄착 효과
function impact(end, n, box) {
  const c = box ? box.c : 'floor'; const metal = c === 'cont' || c === 'vent' || c === 'trim' || c === 'tank' || c === 'fence', wood = c === 'crate' || c === 'wood';
  const p = end.clone().addScaledVector(n, 0.03);
  if (metal) { sparks(p, 6, n); glow(p, 0xffc070, 0.35, 0.06); puff(p, 0x8a8a8a, 0.35, 0.4, 0.3, 0.35); if (ME && ME.pos.distanceTo(end) < 20) at(end, () => { const t = AC.currentTime; tone(t, 0.08, 2400 + Math.random() * 800, 1600, 0.05, 'triangle', 0.001); }, 0.2); }
  else if (wood) { parts(p, 0x8a5a2c, 5, 2.5, 0.03, 0.45); puff(p, 0xb08a60, 0.45, 0.5, 0.4, 0.45); }
  else { parts(p, 0xb8b0a0, 4, 2.2, 0.03, 0.4); puff(p, 0xc8c0b0, 0.6, 0.7, 0.5, 0.55); glow(p, 0xffd890, 0.2, 0.05); }
  if (Q !== 'low' && c !== 'fence') decal(end, n);
}
const decals = [];
function decal(p, n) { const m = new THREE.Mesh(decalGeo, decalMat); m.position.copy(p).addScaledVector(n, 0.01); m.lookAt(p.clone().add(n)); m.rotateZ(Math.random() * 6.3); m.scale.setScalar(rnd(0.7, 1.1)); scene.add(m); decals.push(m); if (decals.length > 60) scene.remove(decals.shift()); }
const shellMat = new THREE.MeshLambertMaterial({ color: 0xd9a63c });
function shell(p, dir) { const m = new THREE.Mesh(pGeo, shellMat); m.scale.set(0.012, 0.012, 0.03); m.position.copy(p); scene.add(m); FX.push({ o: m, t: 0.8, T: 0.8, k: 'p', g: 14, v: dir, spin: 1, noFade: 1 }); }
function ring(p, r0, r1, col, life, op = 0.7) { const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.copy(p); m.position.y += 0.05; scene.add(m); FX.push({ o: m, t: life, T: life, k: 'ring', r0, r1, op }); }
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
function glow(p, col, size, life) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.copy(p); s.scale.setScalar(size); scene.add(s); const f = { o: s, t: life, T: life, k: 'glow', s: size }; FX.push(f); return f; }
function beam(a, b, col, life, w = 0.04) { const m = new THREE.Mesh(trGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.copy(a); m.lookAt(b); m.scale.set(w, w, a.distanceTo(b)); scene.add(m); FX.push({ o: m, t: life, T: life, k: 'fade', op: 0.85 }); }
function stepFX(dt) {
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i]; f.t -= dt; const k = Math.max(0, f.t / f.T);
    if (f.k === 'p') { f.v.y -= f.g * dt; f.o.position.addScaledVector(f.v, dt); if (f.look) f.o.lookAt(f.o.position.x + f.v.x, f.o.position.y + f.v.y, f.o.position.z + f.v.z); if (f.spin) { f.o.rotation.x += dt * 20; f.o.rotation.y += dt * 13; } if (f.o.position.y < 0.01) { f.o.position.y = 0.01; f.v.multiplyScalar(0.3); f.v.y = Math.abs(f.v.y); } if (!f.noFade) f.o.material.opacity = k; }
    else if (f.k === 'fade') f.o.material.opacity = f.op * k;
    else if (f.k === 'bullet') f.o.position.copy(f.a).addScaledVector(f.d, f.L * (1 - k));
    else if (f.k === 'ring') { const r = lerp(f.r1, f.r0, k); f.o.scale.set(r, r, 1); f.o.material.opacity = f.op * k; }
    else if (f.k === 'puff') { f.o.scale.setScalar(f.s * (1 - 0.6 * k * k)); f.o.material.opacity = f.op * k; f.o.position.y += f.rise * dt; }
    else if (f.k === 'glow') { f.o.material.opacity = k; f.o.scale.setScalar(f.s * (1.4 - 0.4 * k)); }
    if (f.t <= 0) { scene.remove(f.o); if (!f.noFade && f.o.material && f.o.material.dispose) f.o.material.dispose(); if (f.o.children[0] && f.o.children[0].material) f.o.children[0].material.dispose(); if (f.k === 'ring') f.o.geometry.dispose(); FX.splice(i, 1); }
  }
}

/* ───────── 경기 ───────── */
let G = null, ME = null;
const ZONES = [];
function newEnt(slot, info) {
  const e = {
    slot, team: slot < 3 ? 0 : 1, name: info.n || '???', uid: info.u || null, agent: AG[info.a] ? info.a : AK[slot % AK.length], prim: PRIMARY.includes(info.w) ? info.w : 'rifle', nextPrim: null,
    pos: V3(), vel: V3(), ry: 0, rx: 0, hp: HP, armor: 0, alive: true, onG: true, crouch: false, walk: false,
    cur: 'rifle', ammo: {}, rlT: 0, rlMax: 1, fireT: 0, equipT: 0, spray: 0, trig: false, seq: 0, lastSeq: 0,
    ctrl: 'remote', kills: 0, deaths: 0, dmg: 0, streak: 0, lastDmg: -99, respT: 0, prot: 0, ult: 0, cdQ: 0, cdE: 0, hot: 0, blind: 0, dark: 0, reveal: 0, bladeT: 0, dashT: 0, seenT: 0, shotT: -9, stepT: 0, diedAt: 0, spawnedAt: 0,
    slowT: 0, rootT: 0, invT: 0, shieldT: 0, overT: 0, lsT: 0, boostT: 0, typhT: 0, rageT: 0, coffinT: 0, cloakT: 0, huntT: 0, resoT: 0, dazeT: 0, slideT: 0, pullT: 0, pullTo: null, tether: null, hist: [], fx: 0, rageDrop: 0, noJump: 0, warpT: 0, punching: 0,
    snaps: [], has: false, brain: null, sentAt: 0, lastSent: '', C: null, spd: 0, fwd: 1, side: 0, ultReady: false,
  };
  e.sec = e.sec || 'pistol'; e.ammo = { [e.prim]: W[e.prim].mag, [e.sec]: W[e.sec].mag, pistol: W.pistol.mag, knife: 1 };
  buildModel(e); spawnAt(e); return e;
}
function buildModel(e) {
  const k = (AG[e.agent] || AG.wind).model;
  if (!BASES[k]) { loadAgentModel(e.agent).then(b => { BASES[k] = b; if (G && G.ents.includes(e)) buildModel(e); }); return; }
  if (e.C) scene.remove(e.C.root);
  e.C = new Char(e.agent, BASES[k], { outline: Q !== 'low' }); scene.add(e.C.root); e.C.setGun(e.cur); e._tag = '';
  if (ME) e.C.setOutline(enemyOf(e, ME), false);
  e.C.root.visible = e !== ME || !e.alive;
}
function spawnAt(e, at) {
  const p = SPAWN[spawnSide(e)][e.slot % 3];
  if (at) e.pos.copy(at); else e.pos.set(p[0] + rnd(-0.6, 0.6), 0, p[1] + rnd(-0.6, 0.6));
  e.vel.set(0, 0, 0);
  if (!at) e.ry = e.team ? Math.PI / 2 : -Math.PI / 2;
  e.rx = 0; e.hp = HP; e.armor = 0; e.alive = true; e.prot = 1.5; e.crouch = false;
  if (e.nextPrim) { e.prim = e.nextPrim; e.nextPrim = null; }
  e.cur = e.prim; e.ammo[e.prim] = W[e.prim].mag; e.ammo[e.sec || 'pistol'] = W[e.sec || 'pistol'].mag; e.rlT = 0; e.equipT = 0.35; e.spray = 0; e.bladeT = 0; e.hot = 0; e.blind = 0; e.dark = 0;
  e.slowT = e.rootT = e.invT = e.shieldT = e.overT = e.lsT = e.boostT = e.typhT = e.rageT = e.coffinT = e.slideT = e.pullT = e.warpT = e.noJump = 0; e.tether = null; e.hist = [];
  e.has = false; e.snaps.length = 0; e.spawnedAt = now();
  if (e.C) { e.C.revive(); e.C.root.visible = e !== ME; }
}
const eyeH = e => e.crouch ? EYE_C : EYE;
const eyeOf = (e, v = V3()) => v.set(e.pos.x, e.pos.y + eyeH(e), e.pos.z);
const dirOf = (ry, rx, v = V3()) => v.set(-Math.sin(ry) * Math.cos(rx), Math.sin(rx), -Math.cos(ry) * Math.cos(rx));
const enemyOf = (a, b) => a.team !== b.team;
const local = e => e.ctrl === 'me' || e.ctrl === 'bot';
function clock() { return G && G.net ? net.serverNow() : Date.now(); }
const busy = e => e.coffinT > 0 || e.shieldT > 0;

/* ── 사격 ── */
let punchX = 0, punchY = 0, sprayN = 0, lastShotT = -9, lastFire = -9, ads = false, adsK = 0;
function spreadOf(e) {
  const w = W[e.cur]; const hs = Math.hypot(e.vel.x, e.vel.z);
  if (e.typhT > 0 || e.overT > 0) return w.sp * 0.3;
  if (w.scope) { const sc = e === ME ? adsK > 0.9 : e.ctrl === 'bot'; return sc ? w.ads + (hs > 2 ? w.mv * 0.5 : 0) + (e.onG ? 0 : 0.15) : w.sp + w.mv * clamp(hs / RUN, 0, 1); }
  let s = w.sp + w.mv * clamp((hs - 0.5) / RUN, 0, 1) + (e.onG ? 0 : 0.12) + e.spray;
  if (e.crouch) s *= 0.7; if (e === ME && ads) s *= w.ads; if (e.walk && hs > 0.3) s *= 0.8;
  return s;
}
const PENETRABLE = { crate: 1, wood: 1, vent: 1, cont: 1, trim: 1, tank: 1 };
function rayExit(o, d, b) { let tmax = 1e9; for (let a = 0; a < 3; a++) { const oo = a === 0 ? o.x : a === 1 ? o.y : o.z, dd = a === 0 ? d.x : a === 1 ? d.y : d.z; if (Math.abs(dd) < 1e-9) continue; const lo = a === 0 ? b.x0 : a === 1 ? b.y0 : b.z0, hi = a === 0 ? b.x1 : a === 1 ? b.y1 : b.z1; const t2 = Math.max((lo - oo) / dd, (hi - oo) / dd); if (t2 < tmax) tmax = t2; } return tmax; }
function hitTest(e, eye, d, range, pen = 0) {
  let t = rayWorld(eye, d, range); const n = HITN.clone(), box = HITB; let hitE = null, part = 0; const t1 = t; let thruT = -1, thruN = null, thruBox = null;
  if (pen > 0 && box && PENETRABLE[box.c] && t < range) { // 얇은 엄폐물 뚫기
    const tx = rayExit(eye, d, box); if (tx - t1 <= pen) { const ex = eye.clone().addScaledVector(d, tx + 0.01); const t2 = rayWorld(ex, d, range - tx); thruT = tx; thruN = HITN.clone(); thruBox = HITB; t = tx + 0.01 + t2; }
  }
  for (const o of G.ents) {
    if (!o || o === e || !o.alive || !enemyOf(o, e)) continue;
    const cy = o.crouch ? 0.72 : 1; const P = o.pos;
    const th = raySphere(eye, d, { x: P.x, y: P.y + 1.62 * cy, z: P.z }, 0.19);
    if (th >= 0 && th < t) { t = th; hitE = o; part = 2; }
    const tb = rayBox(eye, d, { x0: P.x - 0.28, x1: P.x + 0.28, y0: P.y + 0.78 * cy, y1: P.y + 1.46 * cy, z0: P.z - 0.28, z1: P.z + 0.28 });
    if (tb >= 0 && tb < t) { t = tb; hitE = o; part = 1; }
    const tl = rayBox(eye, d, { x0: P.x - 0.24, x1: P.x + 0.24, y0: P.y, y1: P.y + 0.78 * cy, z0: P.z - 0.24, z1: P.z + 0.24 });
    if (tl >= 0 && tl < t) { t = tl; hitE = o; part = 0; }
  }
  const thru = hitE ? t > t1 + 0.001 : false;
  return { t, hitE, part, n: thruT >= 0 && !hitE && t > t1 ? thruN : n, box: thruT >= 0 && !hitE && t > t1 ? thruBox : box, thru, t1, n1: n, box1: box, pierced: thruT >= 0 };
}
function nearMiss(eye, d, t) { if (!ME || !ME.alive) return; const me = eyeOf(ME, V3()); const v = me.clone().sub(eye); const proj = v.dot(d); if (proj < 1 || proj > t) return; if (v.addScaledVector(d, -proj).length() < 1.6) sfx('whiz', 0.7); }
function shoot(e) {
  e.cloakT = 0;
  const w = W[e.cur]; const eye = eyeOf(e, V3());
  const sp = spreadOf(e) + (e.ctrl === 'bot' ? e.brain.err * (e.blind > 0 ? 6 : 1) * (e.dazeT > 0 ? 3 : 1) : 0);
  const baseRy = e.ry + (e === ME ? punchY : 0), baseRx = e.rx + (e === ME ? punchX : 0);
  const dmgTo = {}; let anyHead = false, wallbang = false; if (e === ME && isRange()) G.rs.sh++;
  const mz = e === ME ? VM.muzzleWorld(V3()) : muzzleOf(e);
  for (let p = 0; p < w.pel; p++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * sp;
    const d = dirOf(baseRy + Math.cos(a) * r, baseRx + Math.sin(a) * r, V3()).normalize();
    const h = hitTest(e, eye, d, w.range, w.pen || 0); const end = eye.clone().addScaledVector(d, h.t);
    if (h.pierced && (h.thru || !h.hitE)) { const p1 = eye.clone().addScaledVector(d, h.t1); impact(p1, h.n1, h.box1); }
    if (p < 4) tracer(mz, end, w.col, e === ME);
    if (e !== ME && p === 0 && h.hitE !== ME) nearMiss(eye, d, h.t);
    if (h.hitE) {
      let dmg = w.dmg * (h.part === 2 ? w.hd : h.part === 0 ? w.lg : 1);
      if (w.fall) dmg *= clamp(1 - (h.t - 6) / 20, 0.35, 1);
      if (w.fo) dmg *= lerp(1, w.fo[2], clamp((h.t - w.fo[0]) / (w.fo[1] - w.fo[0]), 0, 1)); // 거리 감소
      if (h.thru) { dmg *= 0.55; if (e === ME) wallbang = true; }
      if (e.lsT > 0) dmg *= 1.2;
      dmgTo[h.hitE.slot] = (dmgTo[h.hitE.slot] || 0) + dmg; if (h.part === 2) anyHead = true;
      parts(end, h.part === 2 ? 0xffffff : 0xb01020, 6, 2.2, 0.035, 0.35); puff(end, 0x9a0a1a, h.part === 2 ? 0.7 : 0.5, 0.35, 0.1, 0.8);
    } else if (h.t < w.range - 0.1) { impact(end, h.n, h.box); }
  }
  if (e === ME && isRange() && Object.keys(dmgTo).length) { G.rs.hit++; if (anyHead) G.rs.hs++; }
  for (const s in dmgTo) dealDmg(e, +s, Math.round(dmgTo[s]), anyHead);
  if (e === ME && Object.keys(dmgTo).length) hitMark(anyHead);
  e.shotT = now();
}
function dealDmg(e, to, d, head, kb, src) {
  e.dmg += d; e.ult = Math.min(100, e.ult + d * 0.12);
  if (e.lsT > 0) e.hp = Math.min(HP, e.hp + d * 0.6);
  hitEnt(e.slot, to, d, head, kb, src);
}
function muzzleOf(e) { if (e.C && e.C.muzzleWorld) { const m = e.C.muzzleWorld(V3()); if (m) return m; } const v = eyeOf(e, V3()); v.y -= 0.25; const d = dirOf(e.ry, e.rx, V3()); const r = V3(Math.cos(e.ry), 0, -Math.sin(e.ry)); return v.addScaledVector(d, 0.85).addScaledVector(r, 0.15); }
function remoteShotFX(e, n) {
  const w = W[e.cur] || W.rifle; if (w.melee) { sfx('knife', distVol(e.pos, 20)); if (e.C) e.C.slash = 1; return; }
  const eye = eyeOf(e, V3()); const mz = muzzleOf(e);
  for (let p = 0; p < Math.min(n * w.pel, 4); p++) { const d = dirOf(e.ry + rnd(-w.sp, w.sp) * 2, e.rx + rnd(-w.sp, w.sp) * 2, V3()).normalize(); const t = rayWorld(eye, d, w.range); const hn = HITN.clone(), hb = HITB; const end = eye.clone().addScaledVector(d, t); tracer(mz, end, w.col); if (p === 0) { if (t < w.range - 0.1) impact(end, hn, hb); nearMiss(eye, d, t); } }
  glow(mz, 0xffc070, 0.7, 0.05); gunSfx(e.cur, e.pos, distVol(e.pos, 70) * 1.15); e.shotT = now(); if (e.C && e.C.fire) e.C.fire(W[e.cur].pel > 1 ? 1.3 : 0.8);
}
// 칼: 앞쪽 부채꼴 안 가장 가까운 적
function melee(e, heavy) {
  const eye = eyeOf(e, V3()), d = dirOf(e.ry, e.rx, V3()); let best = null, bd = 9;
  for (const o of G.ents) {
    if (!o || !o.alive || !enemyOf(o, e)) continue;
    const c = V3(o.pos.x, o.pos.y + (o.crouch ? 0.8 : 1.1), o.pos.z); const to = c.clone().sub(eye); const dist = to.length();
    if (dist > (heavy ? 2.2 : 2.6)) continue; if (to.normalize().dot(d) < 0.72) continue; if (!los(eye, c, false)) continue;
    if (dist < bd) { bd = dist; best = o; }
  }
  e.seq++; e.shotT = now();
  if (best) {
    const back = Math.abs(angD(best.ry, Math.atan2(-(best.pos.x - e.pos.x), -(best.pos.z - e.pos.z)))) > 2.2; // 등 찌르기
    const dmg = heavy ? (back ? 150 : 75) : (back ? 100 : 50);
    dealDmg(e, best.slot, dmg, false, null, 'knife'); if (e === ME) { hitMark(back); sfx('stab'); }
    parts(V3(best.pos.x, best.pos.y + 1.1, best.pos.z), 0xff4060, 8, 2, 0.05, 0.35);
  }
}

/* ── 피해 ── */
function hitEnt(from, to, dmg, head, kb, src) {
  const v = G.ents[to]; if (!v) return;
  if (local(v)) damage(v, dmg, from, head, src, kb ? [kb.x, kb.y, kb.z] : null);
  else emit({ k: 'h', f: from, t: to, d: dmg, hd: head ? 1 : 0, kb: kb ? [+kb.x.toFixed(1), +kb.y.toFixed(1), +kb.z.toFixed(1)] : null, s: src || null });
  if (v.C) v.C.hit();
}
function damage(v, dmg, from, head, src, kb) {
  if (!v.alive || v.prot > 0 || v.invT > 0 || !G || G.over || !G.live) return;
  const a = G.ents[from];
  if (v.shieldT > 0 && a && a !== v) { const to = Math.atan2(-(a.pos.x - v.pos.x), -(a.pos.z - v.pos.z)); if (Math.abs(angD(v.ry, to)) < 1.25) { parts(eyeOf(v, V3()).addScaledVector(dirOf(v.ry, 0, V3()), 0.6), 0x8fffa0, 4, 2, 0.05, 0.25); return; } }
  if (kb) { v.vel.x += kb[0]; v.vel.y += kb[1]; v.vel.z += kb[2]; v.onG = false; v.dashT = 0.25; }
  if (v.resoT > 0) dmg *= 0.6;
  if (v.armor > 0) { const ab = Math.min(v.armor, dmg * 0.66); v.armor -= ab; dmg -= ab; }
  const hpB = v.hp; v.hp -= dmg; v.lastDmg = now();
  if (v === ME) { sfx('hurt', 0.8); hurtFX(dmg, a); }
  if (v.ctrl === 'bot' && v.brain && a) { v.brain.aggro = from; v.brain.last = a.pos.clone(); v.brain.react = Math.min(v.brain.react, 0.2); }
  if (v.hp <= 0) { v.hp = 0; v.alive = false; v.respT = isRange() ? 1 : RESPAWN; v.rlT = 0; emit({ k: 'k', f: from, t: v.slot, w: src || (a ? a.cur : 'rifle'), hd: head ? 1 : 0, kh: a ? Math.round(a.hp) : 0, ot: head && hpB >= HP && !(W[src] && W[src].pel > 1) && !(W[src] && W[src].melee) ? 1 : 0 }); }
}
function emit(ev) { if (G.net) net.push(ev); else onEvent(ev); }
let multi = { n: 0, t: 0 };
const flashHits = [];
function onEvent(ev) {
  if (!G) return;
  if (ev.k === 'rs' || ev.k === 'by' || ev.k === 'sp' || ev.k === 'pl' || ev.k === 'df' || ev.k === 're') { if (isBomb()) bombEvent(ev); return; }
  if (ev.k === 'h') { const v = G.ents[ev.t]; if (v && local(v)) damage(v, ev.d, ev.f, ev.hd, ev.s, ev.kb); if (v && v.C) v.C.hit(); }
  else if (ev.k === 'k') {
    const a = G.ents[ev.f], v = G.ents[ev.t]; if (!a || !v) return;
    const first = !G.firstBlood; G.firstBlood = true;
    a.kills++; v.deaths++; if (a.team !== v.team) { if (isBomb()) addCr(a.slot, 200); else G.score[a.team]++; }
    a.streak++; v.streak = 0;
    v.alive = false; v.hp = 0; v.diedAt = now(); v.killedBy = a.slot;
    if (v.C) v.C.kill(v.pos.clone().sub(a.pos));
    parts(V3(v.pos.x, v.pos.y + 1.2, v.pos.z), 0xff3050, 16, 3.5, 0.06, 0.6); glow(V3(v.pos.x, v.pos.y + 1.2, v.pos.z), 0xff4060, 2.2, 0.25);
    if (local(a) && a.huntT > 0) a.cdQ = 0;
    if (local(a)) { a.ult = Math.min(100, a.ult + 18); if (a.cur === 'blade') a.ammo.blade = W.blade.mag; }
    feed(a, v, ev.w, ev.hd);
    const vTeam = G.ents.filter(o => o && o.team === v.team); const wiped = vTeam.length >= 2 && vTeam.every(o => !o.alive);
    const aceByA = wiped && vTeam.length >= 3 && vTeam.every(o => o.killedBy === a.slot && now() - o.diedAt < 12);
    if (a === ME) {
      const t = now(); multi.n = t - multi.t < 4.5 ? multi.n + 1 : 1; multi.t = t;
      if (aceByA) { killBanner(5, ev.hd, '에이스!', ev.w); at(null, () => sfx('ace', 1), 0.7); shake = Math.max(shake, 0.2); }
      else { killBanner(multi.n, ev.hd, first ? '퍼스트 블러드' : null, ev.w, ev.ot); at(null, () => sfx('kill', 1, multi.n), 0.55); if (ev.hd) at(null, () => { const t = AC.currentTime; nz(t, 0.03, 12000, 6000, 0.3, 'highpass'); tone(t, 0.18, 260, 120, 0.25, 'triangle', 0.001); }, 0.3); if (first) setTimeout(() => sfx('fb', 0.7), 280); }
      if (ev.ot) { sfx('onetap', 1); oneTapFX(v); }
      statKill(ev);
      killFlash(aceByA || multi.n >= 3 ? 'gold' : 'red'); fovPunch = 3.5;
      if (!aceByA && [3, 5, 7, 10].includes(a.streak)) setTimeout(() => { center({ 3: '3연속 처치!', 5: '폭주 중! 5연속', 7: '막을 수 없어! 7연속', 10: '전설! 10연속' }[a.streak], '#ffb347'); sfx('streak', 0.8); }, 600);
    } else if (wiped) {
      if (v.team !== ME.team) { center(aceByA ? `${a.name} 에이스!` : '적 팀 전멸!', '#7fd0ff'); sfx(aceByA ? 'ace' : 'wipe', 0.7); }
      else { center('우리 팀 전멸…', '#ff7080'); sfx('lose1', 0.7); }
    } else if (first && a.team === ME.team) center(`퍼스트 블러드 — ${a.name}`, '#7fd0ff');
    if (v === ME) deathInfo(a, ev);
    updTop();
  } else if (ev.k === 'sk') { if (ev.s === 'fireDrop') fireDrop(ev); else skillFX(ev); }
  else if (ev.k === 'fh') { // 섬광 적중 → 던진 사람에게 알림
    const a = G.ents[ev.f], v = G.ents[ev.t]; if (!a || !v) return;
    v.flashedT = now() + ev.d;
    if (a === ME) { flashHits.push(v.name); clearTimeout(flashHits._t); flashHits._t = setTimeout(() => { if (flashHits.length) { flashMark(flashHits.slice()); sfx('flashhit'); } flashHits.length = 0; }, 150); }
  } else if (ev.k === 'pg') onPing(ev);
  else if (ev.k === 'e') endMatch(ev);
}

/* ───────── 스킬 ───────── */
function aimPoint(e, max, ground) {
  const eye = eyeOf(e, V3()), d = dirOf(e.ry, e.rx, V3());
  const t = rayWorld(eye, d, max); const p = eye.clone().addScaledVector(d, Math.max(0, t - 0.4));
  if (ground) p.y = groundAt(p.x, p.z, p.y + 0.3, 0.2);
  return p;
}
function canSkill(e, k) {
  if (!e.alive || !G || !G.live || e.coffinT > 0) return false;
  if (k === 'x') return e.ult >= 100;
  if (k === 'q') return e.cdQ <= 0;
  return e.cdE <= 0;
}
const SKN = {
  wind: { q: 'grapple', e: 'lane', x: 'typhoon' }, blaze: { q: 'flash', e: 'boomer', x: 'rage' },
  guard: { q: 'shield', e: 'pad', x: 'grav' }, shade: { q: 'smoke', e: 'warp', x: 'swap' },
  bolt: { q: 'mine', e: 'punch', x: 'over' }, frost: { q: 'frost', e: 'slide', x: 'coffin' },
  raven: { q: 'rewind', e: 'crow', x: 'pact' }, nova: { q: 'tether', e: 'stairs', x: 'revive' },
  spark: { q: 'radar', e: 'fence', x: 'storm' }, tide: { q: 'wall', e: 'spring', x: 'wave' },
  ghost: { q: 'blink', e: 'cloak', x: 'hunt' }, echo: { q: 'sonic', e: 'mark', x: 'reso' },
};
const GUIDED = { flash: { col: 0xffffff, spd: 15, life: 3 }, smoke: { col: 0xb79bff, spd: 16, life: 3.5 }, frost: { col: 0x9fe6ff, spd: 18, life: 3 }, crow: { col: 0x331122, spd: 13, life: 3.2 } };
let guide = null; // 내가 조종하는 투사체
function useSkill(e, k, tgt) {
  const name = SKN[e.agent][k];
  if (e === ME && guide && guide.k === k) { if (guide.s === 'crow') endGuide(); else detonateGuide(); return; }
  if (!canSkill(e, k)) { if (e === ME) sfx('click'); return; }
  const A = AG[e.agent];
  const go = () => { if (k === 'q') e.cdQ = A.q.cd; else if (k === 'e') e.cdE = A.e.cd; else e.ult = 0; if (e === ME) VM.cast = 1; if (e === ME && k === 'x') sfx('ult'); };
  const ev = { k: 'sk', s: name, f: e.slot, ts: Math.round(clock()) };
  const P = (max, ground) => { const p = tgt ? tgt.clone() : aimPoint(e, max, ground); if (ground) p.y = groundAt(p.x, p.z, p.y + 0.3, 0.2); return p; };
  const fwd = dirOf(e.ry, 0, V3());
  switch (name) {
    case 'grapple': { const eye = eyeOf(e, V3()), d = dirOf(e.ry, tgt ? 0.25 : e.rx, V3()); const t = rayWorld(eye, d, 32); if (t >= 31.5) { if (e === ME) { sfx('click'); toast('갈고리가 닿을 곳이 없어', 900); } return; } const hp = eye.clone().addScaledVector(d, t - 0.5); e.pullTo = hp; e.pullT = 0.9; e.onG = false; e.vel.y = Math.max(e.vel.y, 4); Object.assign(ev, xyz(hp)); go(); break; }
    case 'lane': Object.assign(ev, xyz(e.pos), { dx: +fwd.x.toFixed(2), dz: +fwd.z.toFixed(2) }); go(); break;
    case 'typhoon': e.typhT = 4; go(); break;
    case 'flash': case 'smoke': case 'frost': case 'crow':
      go();
      if (e === ME && !tgt) { startGuide(k, name); return; }
      { const p = tgt ? tgt.clone() : aimPoint(e, 20); setTimeout(() => { if (!G) return; if (name === 'crow') { for (const o of G.ents) if (o && o.alive && enemyOf(o, e) && o.pos.distanceTo(p) < 3) emit({ k: 'sk', s: 'crowHit', f: e.slot, t: o.slot, ts: Math.round(clock()) }); } else emit(Object.assign({ k: 'sk', s: name, f: e.slot, ts: Math.round(clock()) }, xyz(p))); }, 600); }
      return;
    case 'boomer': Object.assign(ev, xyz(eyeOf(e, V3())), { dx: +fwd.x.toFixed(2), dz: +fwd.z.toFixed(2) }); go(); break;
    case 'rage': e.rageT = 7; go(); break;
    case 'shield': e.shieldT = 4; if (e === ME) ads = false; go(); break;
    case 'pad': Object.assign(ev, xyz(P(9, true))); go(); break;
    case 'grav': Object.assign(ev, xyz(P(45, true))); go(); break;
    case 'warp': Object.assign(ev, xyz(P(25, true))); go(); break;
    case 'swap': {
      const eye = eyeOf(e, V3()), d = dirOf(e.ry, e.rx, V3()); let o = hitTest(e, eye, d, 45).hitE;
      if (!o && e.brain && e.brain.tgt) o = e.brain.tgt;
      if (!o) { if (e === ME) { sfx('click'); toast('조준선에 적이 있어야 해', 900); } return; }
      Object.assign(ev, { t: o.slot, a: [+e.pos.x.toFixed(2), +e.pos.y.toFixed(2), +e.pos.z.toFixed(2)], b: [+o.pos.x.toFixed(2), +o.pos.y.toFixed(2), +o.pos.z.toFixed(2)] }); go(); break;
    }
    case 'mine': Object.assign(ev, xyz(P(12, true)), { id: Math.random().toString(36).slice(2, 8) }); go(); break;
    case 'punch': e.vel.x = fwd.x * 24; e.vel.z = fwd.z * 24; e.dashT = 0.3; e.punchHit = false; e.punching = 0.32; go(); break;
    case 'over': e.overT = 7; e.rlT = 0; go(); break;
    case 'slide': e.slideT = 3; e.crouch = true; go(); break;
    case 'coffin': e.coffinT = 3; e.invT = 3; if (e === ME) ads = false; go(); break;
    case 'rewind': { const h = e.hist.find(x => now() - x.t <= 3.1) || e.hist[0]; if (!h) { if (e === ME) sfx('click'); return; } Object.assign(ev, xyz(e.pos)); e.pos.set(h.x, h.y, h.z); e.hp = Math.max(e.hp, h.hp); e.vel.set(0, 0, 0); go(); break; }
    case 'pact': e.hp = Math.max(1, e.hp * 0.6); e.lsT = 10; go(); break;
    case 'tether': {
      let best = null; const eye = eyeOf(e, V3()), d = dirOf(e.ry, e.rx, V3()); let bd = 1e9;
      for (const o of G.ents) { if (!o || o === e || !o.alive || o.team !== e.team) continue; const to = V3(o.pos.x, o.pos.y + 1.2, o.pos.z).sub(eye); const dist = to.length(); if (dist > 20) continue; const sc = (1 - to.normalize().dot(d)) * 40 + dist * 0.2; if (sc < bd) { bd = sc; best = o; } }
      Object.assign(ev, { t: best ? best.slot : -1 }); go(); break;
    }
    case 'stairs': Object.assign(ev, xyz(P(12, true)), { ax: Math.abs(fwd.x) > Math.abs(fwd.z) ? (fwd.x > 0 ? 1 : 3) : (fwd.z > 0 ? 2 : 0) }); go(); break;
    case 'revive': Object.assign(ev, xyz(e.pos)); go(); break;
    case 'radar': Object.assign(ev, xyz(e.pos)); go(); break;
    case 'fence': { const p = P(15, true); const ax = Math.abs(fwd.x) > Math.abs(fwd.z); Object.assign(ev, xyz(p), { dx: ax ? 0 : 1, dz: ax ? 1 : 0 }); go(); break; }
    case 'storm': Object.assign(ev, xyz(P(40, true))); go(); break;
    case 'wall': { const p = P(10, true); Object.assign(ev, xyz(p), { ax: Math.abs(fwd.x) > Math.abs(fwd.z) ? 1 : 0 }); go(); break; }
    case 'spring': Object.assign(ev, xyz(e.pos)); go(); break;
    case 'wave': Object.assign(ev, xyz(e.pos), { dx: +fwd.x.toFixed(2), dz: +fwd.z.toFixed(2) }); go(); break;
    case 'blink': {
      const eye = eyeOf(e, V3()), d = dirOf(e.ry, Math.max(-0.2, Math.min(0.35, e.rx)), V3()); const t = Math.min(8, rayWorld(eye, d, 8.5) - 0.7);
      if (t < 1) { if (e === ME) { sfx('click'); toast('앞이 막혀서 못 가', 800); } return; }
      Object.assign(ev, xyz(e.pos)); const np = e.pos.clone().addScaledVector(d, t); np.y = Math.max(groundAt(np.x, np.z, np.y + 0.5), np.y - 0.5); e.pos.copy(np); pushOut(e.pos); e.vel.y = Math.max(e.vel.y, 0); go(); break;
    }
    case 'cloak': e.cloakT = 4; go(); break;
    case 'hunt': e.huntT = 8; go(); break;
    case 'sonic': Object.assign(ev, xyz(P(22, false))); go(); break;
    case 'mark': Object.assign(ev, xyz(P(25, true))); go(); break;
    case 'reso': Object.assign(ev, xyz(e.pos)); e.resoOwn = 8; go(); break;
  }
  emit(ev);
}
const cloaked = o => o.cloakT > 0 || (o.ctrl === 'remote' && (o.fx & 512));
const hunting = o => o.huntT > 0 || (o.ctrl === 'remote' && (o.fx & 1024));
const xyz = p => ({ x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2) });
function startGuide(k, name) {
  const G0 = GUIDED[name]; const eye = eyeOf(ME, V3()); const d = dirOf(ME.ry, ME.rx, V3());
  guide = { k, s: name, pos: eye.clone().addScaledVector(d, 0.8), t: G0.life, spd: G0.spd, hit: new Set(), orb: glow(eye.clone(), G0.col, name === 'crow' ? 1.0 : 0.7, 99) };
  guide.orb.k = 'static';
  center(name === 'crow' ? '마우스로 까마귀 조종 · E로 돌아오기' : `마우스로 조종 · ${k.toUpperCase()} 또는 클릭으로 터뜨리기`, '#e8e8ff');
  sfx('dash', 0.5);
}
function stepGuide(dt) {
  if (!guide) return;
  if (!ME || !ME.alive) { endGuide(); return; }
  const d = dirOf(ME.ry + punchY, ME.rx, V3());
  const step = guide.spd * dt; const t = rayWorld(guide.pos, d, step + 0.3);
  guide.t -= dt;
  if (guide.s === 'crow') {
    for (const o of G.ents) { if (!o || !o.alive || !enemyOf(o, ME) || guide.hit.has(o.slot)) continue; if (V3(o.pos.x, o.pos.y + 1.1, o.pos.z).distanceTo(guide.pos) < 2.2) { guide.hit.add(o.slot); emit({ k: 'sk', s: 'crowHit', f: ME.slot, t: o.slot, ts: Math.round(clock()) }); } }
    if (Math.random() < 0.6) parts(guide.pos.clone(), 0x221018, 1, 1, 0.08, 0.5, -1);
  } else if (Math.random() < 0.5) parts(guide.pos.clone(), GUIDED[guide.s].col, 1, 0.3, 0.05, 0.4, 0);
  if (t < step + 0.3 || guide.t <= 0) { if (guide.s === 'crow') endGuide(); else detonateGuide(); return; }
  guide.pos.addScaledVector(d, step); guide.orb.o.position.copy(guide.pos); guide.orb.t = 99;
}
function detonateGuide() { if (!guide) return; if (guide.s !== 'crow') emit(Object.assign({ k: 'sk', s: guide.s, f: ME.slot, ts: Math.round(clock()) }, xyz(guide.pos))); endGuide(); }
function endGuide() { if (!guide) return; guide.orb.t = 0.01; guide = null; }

function skillFX(ev) {
  const e = G.ents[ev.f]; if (!e) return; const team = e.team;
  const P = V3(ev.x ?? e.pos.x, ev.y ?? 0, ev.z ?? e.pos.z);
  const eye = eyeOf(e, V3()); const A = AG[e.agent]; const mine = e.team === ME.team;
  const vol = e === ME ? 0.8 : distVol(e.pos, 50);
  switch (ev.s) {
    case 'grapple': beam(eye, P, 0x9ff7ff, 0.4, 0.03); sfx('dash', vol); break;
    case 'lane': {
      const d = V3(ev.dx, 0, ev.dz); const len = 14; const c = P.clone().addScaledVector(d, len / 2); c.y = groundAt(c.x, c.z, P.y + 0.3, 0.2);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, len), new THREE.MeshBasicMaterial({ color: 0x9ff7ff, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(ev.dx, ev.dz); m.position.copy(c).setY(c.y + 0.04); scene.add(m);
      ZONES.push({ k: 'lane', p: P.clone(), d, len, team, m, t: 6 }); sfx('dash', vol); break;
    }
    case 'typhoon': if (enemyOf(e, ME) && ME.pos.distanceTo(e.pos) < 14) center('태풍에 끌려가는 중!', '#9ff7ff'); sfx('dash', vol); ring(e.pos, 1, 12, 0x9ff7ff, 1.0); break;
    case 'flash': {
      glow(P, 0xffffff, 9, 0.35); sfx('flash', distVol(P, 50));
      for (const o of G.ents) {
        if (!o || !local(o) || !o.alive || o.team === team) continue;
        const oe = eyeOf(o, V3()); const to = P.clone().sub(oe); const d = to.length(); if (d > 40) continue; to.divideScalar(d);
        if (!los(oe, P)) continue; const f = dirOf(o.ry, o.rx, V3()).dot(to);
        const dur = f > 0.35 ? 2.6 : f > -0.2 ? 1.2 : 0.3; o.blind = Math.max(o.blind, dur);
        if (o === ME) blindFX(dur, P);
        if (dur >= 0.3) emit({ k: 'fh', f: ev.f, t: o.slot, d: dur });
      }
      break;
    }
    case 'boomer': {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 6, 16), new THREE.MeshBasicMaterial({ color: 0xff8a3d })); m.rotation.x = Math.PI / 2; m.position.copy(P); scene.add(m);
      const gl = glow(P.clone(), 0xff6020, 1.6, 99); gl.k = 'static';
      ZONES.push({ k: 'boomer', p0: P.clone(), d: V3(ev.dx, 0, ev.dz), f: ev.f, team, m, gl, t: 1.6, T: 1.6, hit: new Set() }); sfx('dash', vol); break;
    }
    case 'rage': glow(eye, 0xff6020, 3, 0.6); sfx('ult', vol); if (e === ME) center('화염 폭주!', '#ff9040'); break;
    case 'shield': sfx('wall', vol * 0.6); break;
    case 'pad': {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.12, 20), new THREE.MeshStandardMaterial({ color: 0x67d86a, emissive: 0x2a8a30, emissiveIntensity: 1 })); m.position.copy(P).setY(P.y + 0.06); scene.add(m);
      ZONES.push({ k: 'pad', p: P.clone(), team, m, t: 20 }); sfx('wall', vol); break;
    }
    case 'grav': {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 4, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0x67d86a, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.copy(P).setY(P.y + 2); scene.add(m);
      ring(P, 1, 8, 0x8fff8f, 0.8); ZONES.push({ k: 'grav', p: P.clone(), team, m, t: 6 }); sfx('ult', vol); if (!mine) center('중력 감옥!', '#8fff8f'); break;
    }
    case 'smoke': {
      sfx('smoke', distVol(P, 50));
      const s = { x: P.x, y: P.y + 0.6, z: P.z, r: 4.6, until: performance.now() + 12000 }; SMOKES.push(s);
      const m = new THREE.Mesh(new THREE.SphereGeometry(4.6, 24, 16), smokeMat(A.col)); m.position.set(s.x, s.y, s.z); m.scale.setScalar(0.1); m.renderOrder = 4; scene.add(m);
      ZONES.push({ k: 'smoke', s, m, t: 12, grow: 0 }); break;
    }
    case 'warp': {
      const m = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.MeshBasicMaterial({ color: 0x8a6bff, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.position.copy(P).setY(P.y + 1); scene.add(m);
      ZONES.push({ k: 'warp', p: P.clone(), team, m, t: 5 }); sfx('pulse', vol); break;
    }
    case 'swap': {
      const o = G.ents[ev.t]; if (!o) break; const a = V3(...ev.a), b = V3(...ev.b);
      glow(a.clone().setY(a.y + 1), 0xa77bff, 2.5, 0.4); glow(b.clone().setY(b.y + 1), 0xa77bff, 2.5, 0.4); sfx('dash', 0.8);
      if (local(e)) { e.pos.copy(b); e.vel.set(0, 0, 0); }
      if (local(o)) { o.pos.copy(a); o.vel.set(0, 0, 0); if (o === ME) center('위치가 바뀌었어!', '#c9a8ff'); }
      break;
    }
    case 'mine': {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.1, 12), new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xffd21f, emissiveIntensity: 0.6 })); m.position.copy(P).setY(P.y + 0.05); scene.add(m);
      m.visible = mine; ZONES.push({ k: 'mine', id: ev.id, p: P.clone(), team, f: ev.f, m, t: 60, arm: 1 }); sfx('zap', vol * 0.5); break;
    }
    case 'mineHit': { const i = ZONES.findIndex(z => z.k === 'mine' && z.id === ev.id); if (i >= 0) { const z = ZONES[i]; scene.remove(z.m); ZONES.splice(i, 1); glow(z.p.clone().setY(z.p.y + 0.5), 0xffd21f, 3, 0.4); parts(z.p.clone().setY(z.p.y + 0.4), 0xffe060, 16, 3, 0.05, 0.5); sfx('zap', distVol(z.p, 40)); } const v = G.ents[ev.t]; if (v) { v.reveal = Math.max(v.reveal, 4); v.seenT = now() + 4; } break; }
    case 'punch': sfx('dash', vol); parts(e.pos.clone().setY(e.pos.y + 1), 0xffd21f, 10, 3, 0.05, 0.4, 2); break;
    case 'over': sfx('zap', vol); if (e === ME) center('오버클럭!', '#ffd21f'); break;
    case 'frost': {
      glow(P, 0x9fe6ff, 5, 0.35); parts(P.clone(), 0xdff6ff, 22, 4, 0.06, 0.6); sfx('ice', distVol(P, 50));
      for (const o of G.ents) { if (!o || !local(o) || !o.alive || o.team === team) continue; if (o.pos.distanceTo(P) < 3.4 || V3(o.pos.x, o.pos.y + 1, o.pos.z).distanceTo(P) < 3.4) { o.rootT = 1.6; damage(o, 20, ev.f, false, 'frost'); if (o === ME) center('얼었어!', '#9fe6ff'); } }
      break;
    }
    case 'slide': sfx('ice', vol * 0.6); break;
    case 'coffin': sfx('ice', vol); break;
    case 'shatter': {
      glow(P.clone().setY(P.y + 1), 0x9fe6ff, 7, 0.4); parts(P.clone().setY(P.y + 1), 0xdff6ff, 30, 6, 0.08, 0.7); sfx('ice', distVol(P, 50)); ring(P, 1, 6, 0x9fe6ff, 0.5);
      for (const o of G.ents) { if (!o || !local(o) || !o.alive || o.team === team) continue; if (o.pos.distanceTo(P) < 6) damage(o, 60, ev.f, false, 'frost'); }
      break;
    }
    case 'rewind': glow(P.clone().setY(P.y + 1), 0xff3d6e, 2, 0.5); glow(eye, 0xff3d6e, 2, 0.5); sfx('dash', vol); break;
    case 'crowHit': { const o = G.ents[ev.t]; if (!o) break; o.reveal = Math.max(o.reveal, 3); o.seenT = now() + 3; if (local(o)) { o.dark = Math.max(o.dark, 2.5); if (o === ME) center('까마귀에 당했어!', '#ff6080'); } parts(V3(o.pos.x, o.pos.y + 1.6, o.pos.z), 0x221018, 12, 2, 0.08, 0.6); if (e === ME) { toast(`까마귀 적중: ${o.name}`, 1200); sfx('flashhit', 0.7); } break; }
    case 'pact': glow(eye, 0xff2040, 3, 0.6); sfx('ult', vol); if (e === ME) center('피의 계약!', '#ff4060'); break;
    case 'tether': { const o = G.ents[ev.t]; e.tether = { o: o && o.alive ? o : null, until: now() + 6 }; sfx('heal', vol); if (o === ME) center(`${e.name}의 치유`, '#ff8fd8'); break; }
    case 'stairs': {
      const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]]; const [dx, dz] = dirs[ev.ax];
      for (let i = 0; i < 4; i++) {
        const cx = P.x + dx * i, cz = P.z + dz * i, h = 0.55 * (i + 1);
        const b = addDynBox({ x0: cx - (dx ? 0.5 : 1.3), x1: cx + (dx ? 0.5 : 1.3), z0: cz - (dz ? 0.5 : 1.3), z1: cz + (dz ? 0.5 : 1.3), y0: P.y, y1: P.y + h, c: 'skill' });
        const m = boxMesh(b, new THREE.MeshStandardMaterial({ color: 0xffd6f2, emissive: 0xff8fd8, emissiveIntensity: 0.35, transparent: true, opacity: 0.9 })); m.scale.y = 0.01; scene.add(m);
        ZONES.push({ k: 'stair', b, m, t: 12, grow: -i * 0.15 });
      }
      sfx('wall', vol); break;
    }
    case 'radar': {
      ring(P, 1, 30, 0xc6ff3d, 1.2, 0.8); sfx('pulse', vol);
      for (const o of G.ents) if (o && o.alive && o.team !== team && o.pos.distanceTo(P) < 30) { o.reveal = Math.max(o.reveal, 3); o.seenT = now() + 3; }
      if (enemyOf(e, ME) && ME.pos.distanceTo(P) < 30) center('레이더에 잡혔어!', '#c6ff3d'); break;
    }
    case 'fence': {
      const d = V3(ev.dx, 0, ev.dz); const a = P.clone().addScaledVector(d, -4), b = P.clone().addScaledVector(d, 4);
      const g = new THREE.Group(); const post = new THREE.MeshStandardMaterial({ color: 0x2a2f36, emissive: 0xc6ff3d, emissiveIntensity: 0.6 });
      for (const q of [a, b]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.5, 8), post); m.position.copy(q).setY(q.y + 1.25); g.add(m); }
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(8, 2.3), new THREE.MeshBasicMaterial({ color: 0xc6ff3d, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); pl.position.copy(P).setY(P.y + 1.2); pl.rotation.y = Math.atan2(d.x, d.z) - Math.PI / 2; g.add(pl);
      // 총알만 막는 벽 (사람은 지나감)
      const bb = addDynBox({ x0: Math.min(a.x, b.x) - 0.12, x1: Math.max(a.x, b.x) + 0.12, z0: Math.min(a.z, b.z) - 0.12, z1: Math.max(a.z, b.z) + 0.12, y0: P.y, y1: P.y + 2.4, c: 'fence', nocol: true });
      scene.add(g); ZONES.push({ k: 'fence', a, b, team, f: ev.f, m: g, pl, t: 10, hit: {}, bb }); sfx('zap', vol); break;
    }
    case 'storm': {
      const m = new THREE.Mesh(new THREE.RingGeometry(3.6, 4, 48), new THREE.MeshBasicMaterial({ color: 0xc6ff3d, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.copy(P).setY(P.y + 0.06); scene.add(m);
      ZONES.push({ k: 'storm', p: P.clone(), team, f: ev.f, m, t: 1.4 }); sfx('pulse', distVol(P, 60)); if (!mine && ME.pos.distanceTo(P) < 6) center('번개가 떨어져! 피해!', '#c6ff3d'); break;
    }
    case 'wall': {
      const w = 5, th = 0.6, h = 3; const bx = ev.ax ? { x0: P.x - th / 2, x1: P.x + th / 2, z0: P.z - w / 2, z1: P.z + w / 2 } : { x0: P.x - w / 2, x1: P.x + w / 2, z0: P.z - th / 2, z1: P.z + th / 2 };
      const b = addDynBox(Object.assign(bx, { y0: P.y, y1: P.y + h, c: 'skill' }));
      const m = boxMesh(b, new THREE.MeshStandardMaterial({ color: 0x6fb6ff, emissive: 0x1d5bd6, emissiveIntensity: 0.5, transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.2 })); m.scale.y = 0.01; scene.add(m);
      ZONES.push({ k: 'stair', b, m, t: 8, grow: 0 }); parts(P.clone().setY(P.y + 0.3), 0x9fd0ff, 14, 3, 0.07, 0.6); sfx('wall', vol); break;
    }
    case 'spring': {
      const m = new THREE.Mesh(new THREE.CircleGeometry(4, 40), new THREE.MeshBasicMaterial({ color: 0x5fb0ff, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.copy(P).setY(P.y + 0.05); scene.add(m);
      ZONES.push({ k: 'spring', p: P.clone(), team, m, t: 6 }); sfx('heal', vol); break;
    }
    case 'wave': {
      const d = V3(ev.dx, 0, ev.dz); const m = new THREE.Mesh(new THREE.BoxGeometry(7, 2.4, 0.8), new THREE.MeshStandardMaterial({ color: 0x4aa0ff, emissive: 0x1a4cc0, emissiveIntensity: 0.6, transparent: true, opacity: 0.6, roughness: 0.05 }));
      m.position.copy(P).setY(P.y + 1.2); m.rotation.y = Math.atan2(d.x, d.z); scene.add(m);
      ZONES.push({ k: 'wave', p0: P.clone(), d, team, f: ev.f, m, t: 1.3, T: 1.3, hit: new Set() }); sfx('ult', vol); break;
    }
    case 'blink': glow(P.clone().setY(P.y + 1), 0xd8dee8, 2.2, 0.35); parts(P.clone().setY(P.y + 1), 0x9aa3b5, 10, 2, 0.06, 0.5, -2); sfx('dash', vol); break;
    case 'cloak': parts(eye.clone(), 0xd8dee8, 12, 1.5, 0.05, 0.6, -2); sfx('pulse', vol * 0.6); break;
    case 'hunt': sfx('ult', vol); if (e === ME) center('유령 사냥! 적이 다 보여', '#e8eef8'); else if (!mine) center('고스트가 사냥 중…', '#ff8090'); break;
    case 'sonic': {
      ring(P, 0.5, 5, 0xffb02e, 0.5); glow(P, 0xffd080, 3, 0.3); sfx('pulse', distVol(P, 50));
      for (const o of G.ents) { if (!o || !local(o) || !o.alive || o.team === team) continue; if (V3(o.pos.x, o.pos.y + 1, o.pos.z).distanceTo(P) < 5) { o.slowT = Math.max(o.slowT, 2.5); o.dazeT = 2.5; damage(o, 20, ev.f, false, 'sonic'); if (o === ME) { shake = Math.max(shake, 0.6); center('음파에 맞았어!', '#ffb02e'); } } }
      break;
    }
    case 'mark': {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6, 6), new THREE.MeshStandardMaterial({ color: 0x3a2a12, emissive: 0xffb02e, emissiveIntensity: 1 })); m.position.copy(P).setY(P.y + 0.3); m.rotation.x = Math.PI; scene.add(m);
      ZONES.push({ k: 'mark', p: P.clone(), team, m, t: 6, tick: 0 }); sfx('click', vol); break;
    }
    case 'reso': {
      const m = new THREE.Mesh(new THREE.SphereGeometry(7, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffb02e, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.copy(e.pos); scene.add(m);
      ZONES.push({ k: 'reso', f: ev.f, team, m, t: 8 }); sfx('ult', vol); if (mine) center('공명장! 받는 피해 감소', '#ffb02e'); break;
    }
    case 'revive': {
      sfx('ult', 0.9); ring(P, 1, 8, 0xff8fd8, 1); glow(P.clone().setY(P.y + 1), 0xff8fd8, 4, 0.8);
      for (const o of G.ents) if (o && o.team === team && !o.alive && local(o)) { spawnAt(o, P.clone().add(V3(rnd(-1.2, 1.2), 0, rnd(-1.2, 1.2)))); if (o === ME) { onRespawn(); center('부활!', '#ff8fd8'); } }
      if (mine && e !== ME) center('재기! 아군 부활', '#ff8fd8');
      break;
    }
  }
}
function fireDrop(ev) {
  const e = G.ents[ev.f]; if (!e) return; const P = V3(ev.x, ev.y, ev.z);
  const m = new THREE.Mesh(new THREE.CircleGeometry(1.1, 16), new THREE.MeshBasicMaterial({ color: 0xff6a20, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.copy(P).setY(P.y + 0.05); scene.add(m);
  ZONES.push({ k: 'fire', p: P, team: e.team, f: ev.f, m, t: 2.5 });
}
function smokeMat(col) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { c: { value: new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.35) }, t: { value: 0 }, a: { value: 1 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 c; uniform float t; uniform float a; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ float f = abs(dot(vN,vV)); float n = sin(vP.x*1.3+t)*sin(vP.y*1.7-t*.7)*sin(vP.z*1.1+t*.5)*.12; vec3 col = c*(0.75+0.25*f+n); gl_FragColor = vec4(col, (0.6+0.4*f)*a); }',
  });
}
function stepZones(dt) {
  for (let i = ZONES.length - 1; i >= 0; i--) {
    const z = ZONES[i]; z.t -= dt; const done = z.t <= 0;
    if (z.k === 'smoke') {
      z.grow = Math.min(1, z.grow + dt * 2.5); z.m.scale.setScalar(0.1 + 0.9 * (1 - Math.pow(1 - z.grow, 3))); z.m.material.uniforms.t.value += dt;
      if (z.t < 1.2) z.m.material.uniforms.a.value = Math.max(0, z.t / 1.2);
      if (done) { const j = SMOKES.indexOf(z.s); if (j >= 0) SMOKES.splice(j, 1); }
    } else if (z.k === 'fence') {
      z.pl.material.opacity = 0.25 + Math.random() * 0.2; if (z.t < 0.6) z.pl.material.opacity *= z.t / 0.6;
      const ab = z.b.clone().sub(z.a); const L2 = ab.lengthSq();
      for (const o of G.ents) { if (!o || !local(o) || !o.alive || o.team === z.team) continue; const ap = V3(o.pos.x - z.a.x, 0, o.pos.z - z.a.z); const t = clamp((ap.x * ab.x + ap.z * ab.z) / L2, 0, 1); const dx = z.a.x + ab.x * t - o.pos.x, dz = z.a.z + ab.z * t - o.pos.z; if (dx * dx + dz * dz < 0.5 && Math.abs(o.pos.y - z.a.y) < 1.5 && !(z.hit[o.slot] > now())) { z.hit[o.slot] = now() + 1.5; o.slowT = Math.max(o.slowT, 1.5); damage(o, 30, z.f, false, 'fence'); parts(V3(o.pos.x, o.pos.y + 1, o.pos.z), 0xc6ff3d, 10, 3, 0.05, 0.3); sfx('zap', 0.6); } }
    } else if (z.k === 'storm') {
      z.m.material.opacity = 0.4 + Math.sin(now() * 25) * 0.3; z.m.scale.setScalar(0.6 + 0.4 * (1 - z.t / 1.4));
      if (done) {
        const top = z.p.clone().setY(z.p.y + 30); const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 30, 6), new THREE.MeshBasicMaterial({ color: 0xf4ffd0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); bolt.position.copy(z.p).setY(z.p.y + 15); scene.add(bolt); FX.push({ o: bolt, t: 0.25, T: 0.25, k: 'glow', s: 1 });
        glow(z.p.clone().setY(z.p.y + 1), 0xeaffb0, 9, 0.4); ring(z.p, 0.5, 5, 0xc6ff3d, 0.6); parts(z.p.clone().setY(z.p.y + 0.3), 0xeaffb0, 24, 6, 0.07, 0.5); sfx('ult', distVol(z.p, 70)); if (ME && ME.pos.distanceTo(z.p) < 25) shake = Math.max(shake, 0.5);
        for (const o of G.ents) { if (!o || !local(o) || !o.alive || o.team === z.team) continue; const d = Math.hypot(o.pos.x - z.p.x, o.pos.z - z.p.z); if (d < 4 && Math.abs(o.pos.y - z.p.y) < 3) damage(o, Math.round(120 - d * 15), z.f, false, 'storm'); }
      }
    } else if (z.k === 'spring') {
      z.m.material.opacity = 0.22 + Math.sin(now() * 4) * 0.08; if (Math.random() < 0.3) parts(z.p.clone().add(V3(rnd(-3, 3), 0.1, rnd(-3, 3))), 0x9fd0ff, 1, 0.3, 0.05, 0.8, -3);
      for (const o of G.ents) { if (!o || !local(o) || !o.alive || o.team !== z.team) continue; if (Math.hypot(o.pos.x - z.p.x, o.pos.z - z.p.z) < 4 && Math.abs(o.pos.y - z.p.y) < 2) o.hp = Math.min(HP, o.hp + 15 * dt); }
    } else if (z.k === 'wave') {
      const k = 1 - z.t / z.T; const p = z.p0.clone().addScaledVector(z.d, 1.5 + k * 24); z.m.position.set(p.x, z.p0.y + 1.2 - k * 0.6, p.z); z.m.material.opacity = 0.6 * (1 - k * 0.6);
      if (Math.random() < 0.8) parts(p.clone().setY(z.p0.y + 0.4), 0x9fd0ff, 2, 2, 0.07, 0.5);
      for (const o of G.ents) { if (!o || !local(o) || !o.alive || o.team === z.team || z.hit.has(o.slot)) continue; const rel = o.pos.clone().sub(p); const along = rel.x * z.d.x + rel.z * z.d.z, side = Math.abs(rel.x * z.d.z - rel.z * z.d.x); if (Math.abs(along) < 1.2 && side < 3.6) { z.hit.add(o.slot); o.slowT = Math.max(o.slowT, 2); damage(o, 45, z.f, false, 'wave', [z.d.x * 14, 4, z.d.z * 14]); if (o === ME) center('해일에 휩쓸렸어!', '#6fb6ff'); } }
    } else if (z.k === 'mark') {
      z.tick -= dt; z.m.rotation.y += dt * 3;
      if (z.tick <= 0) { z.tick = 1.5; ring(z.p, 0.5, 12, 0xffb02e, 0.8, 0.5); for (const o of G.ents) if (o && o.alive && o.team !== z.team && o.pos.distanceTo(z.p) < 12) { o.reveal = Math.max(o.reveal, 1.2); o.seenT = now() + 1.2; } }
    } else if (z.k === 'reso') {
      const c = G.ents[z.f]; if (c && c.alive) z.m.position.copy(c.pos).setY(c.pos.y + 1); z.m.material.opacity = 0.1 + Math.sin(now() * 4) * 0.04; z.m.rotation.y += dt * 0.5;
      for (const o of G.ents) { if (!o || !o.alive || o.team !== z.team) continue; if (o.pos.distanceTo(z.m.position) < 7.5) o.resoT = 0.2; }
    } else if (z.k === 'stair') {
      z.grow = Math.min(1, z.grow + dt * 4); const g = Math.max(0.01, z.grow); z.m.scale.y = g; z.m.position.y = z.b.y0 + (z.b.y1 - z.b.y0) * g / 2;
      if (z.t < 1) z.m.material.opacity = 0.9 * Math.max(0, z.t);
      if (done) removeDynBox(z.b);
    } else if (z.k === 'lane') {
      z.m.material.opacity = 0.25 + Math.sin(now() * 6) * 0.08; if (z.t < 0.6) z.m.material.opacity *= z.t / 0.6;
      for (const o of G.ents) { if (!o || !local(o) || !o.alive || o.team !== z.team) continue; const rel = o.pos.clone().sub(z.p); const along = rel.x * z.d.x + rel.z * z.d.z; const side = Math.abs(rel.x * z.d.z - rel.z * z.d.x); if (along > -0.5 && along < z.len && side < 1.4) o.boostT = Math.max(o.boostT, 0.4); }
    } else if (z.k === 'boomer') {
      const k = 1 - z.t / z.T; const out = Math.sin(k * Math.PI); const caster = G.ents[z.f];
      const back = caster && caster.alive ? eyeOf(caster, V3()) : z.p0;
      const p = z.p0.clone().lerp(back, k * k).addScaledVector(z.d, out * 16); p.y = lerp(z.p0.y, back.y, k) - 0.2;
      p.addScaledVector(V3(z.d.z, 0, -z.d.x), Math.sin(k * Math.PI * 2) * 2);
      z.m.position.copy(p); z.m.rotation.z += dt * 25; z.gl.o.position.copy(p); z.gl.t = 99;
      if (Math.random() < 0.5) parts(p.clone(), 0xff7020, 1, 0.5, 0.07, 0.3, -2);
      for (const o of G.ents) { if (!o || !local(o) || !o.alive || o.team === z.team || z.hit.has(o.slot)) continue; if (V3(o.pos.x, o.pos.y + 1, o.pos.z).distanceTo(p) < 1.4) { z.hit.add(o.slot); damage(o, 35, z.f, false, 'boomer'); } }
      if (done) z.gl.t = 0.01;
    } else if (z.k === 'fire') {
      z.m.material.opacity = 0.6 * Math.min(1, z.t) * (0.8 + Math.sin(now() * 20 + z.p.x) * 0.2);
      if (Math.random() < 0.15) parts(z.p.clone().add(V3(rnd(-0.6, 0.6), 0.1, rnd(-0.6, 0.6))), 0xff8030, 1, 0.4, 0.07, 0.5, -3);
      for (const o of G.ents) { if (!o || !local(o) || !o.alive || o.team === z.team) continue; if (Math.hypot(o.pos.x - z.p.x, o.pos.z - z.p.z) < 1.1 && Math.abs(o.pos.y - z.p.y) < 1.2) { o._acc = (o._acc || 0) + 28 * dt; if (o._acc >= 5) { const d = Math.floor(o._acc); o._acc -= d; damage(o, d, z.f, false, 'rage'); } } }
    } else if (z.k === 'pad') {
      z.m.rotation.y += dt; z.m.material.emissiveIntensity = 0.8 + Math.sin(now() * 6) * 0.4;
      for (const o of G.ents) { if (!o || !local(o) || !o.alive || o.team !== z.team) continue; if (Math.hypot(o.pos.x - z.p.x, o.pos.z - z.p.z) < 1.1 && Math.abs(o.pos.y - z.p.y) < 0.4 && o.vel.y <= 0.1) { o.vel.y = 13; o.onG = false; const f = dirOf(o.ry, 0, V3()); o.vel.x += f.x * 3; o.vel.z += f.z * 3; if (o === ME) sfx('jump', 1); } }
    } else if (z.k === 'grav') {
      z.m.rotation.y += dt * 0.8; z.m.material.opacity = 0.14 + Math.sin(now() * 5) * 0.05; if (z.t < 0.6) z.m.material.opacity *= Math.max(0, z.t / 0.6);
      for (const o of G.ents) { if (!o || !local(o) || !o.alive || o.team === z.team) continue; const dx = z.p.x - o.pos.x, dz = z.p.z - o.pos.z, d = Math.hypot(dx, dz); if (d < 8) { o.slowT = Math.max(o.slowT, 0.3); o.noJump = 0.3; if (o.vel.y > 0) o.vel.y *= 0.5; if (d > 0.5) { o.pos.x += dx / d * 2.2 * dt; o.pos.z += dz / d * 2.2 * dt; } } }
    } else if (z.k === 'warp') {
      z.m.material.opacity = 0.18 + Math.sin(now() * 3) * 0.05; z.m.rotation.y += dt;
      for (const o of G.ents) { if (!o || !local(o) || !o.alive || o.team === z.team) continue; if (o.pos.distanceTo(z.p) < 5) { o.slowT = Math.max(o.slowT, 0.3); o.warpT = 0.3; } }
    } else if (z.k === 'mine') {
      z.arm -= dt; z.m.material.emissiveIntensity = z.arm > 0 ? 0.2 : 0.5 + Math.sin(now() * 8) * 0.4;
      if (z.arm <= 0) for (const o of G.ents) {
        if (!o || !local(o) || !o.alive || o.team === z.team) continue;
        if (Math.hypot(o.pos.x - z.p.x, o.pos.z - z.p.z) < 3.5 && Math.abs(o.pos.y - z.p.y) < 2) {
          const d = z.p.clone().sub(o.pos).setY(0); o.vel.x += d.x * 3.5; o.vel.z += d.z * 3.5; o.slowT = Math.max(o.slowT, 2); damage(o, 25, z.f, false, 'mine');
          emit({ k: 'sk', s: 'mineHit', f: z.f, id: z.id, t: o.slot, ts: Math.round(clock()) }); if (o === ME) center('자기 지뢰!', '#ffd21f'); break;
        }
      }
    }
    if (done) { if (z.m) scene.remove(z.m); if (z.bb) removeDynBox(z.bb); ZONES.splice(i, 1); }
  }
}
function clearZones() { for (const z of ZONES) { if (z.m) scene.remove(z.m); if (z.b) removeDynBox(z.b); if (z.bb) removeDynBox(z.bb); if (z.gl) z.gl.t = 0.01; } ZONES.length = 0; SMOKES.length = 0; endGuide(); for (const m of PINGS) scene.remove(m.s); PINGS.length = 0; }

/* ── 핑 ── */
const PINGS = [];
function ping() {
  if (!ME || !ME.alive) return;
  const eye = eyeOf(ME, V3()), d = dirOf(ME.ry, ME.rx, V3()); const h = hitTest(ME, eye, d, 120);
  const p = eye.clone().addScaledVector(d, Math.max(0, h.t - 0.2));
  emit({ k: 'pg', f: ME.slot, team: ME.team, en: h.hitE ? h.hitE.slot : -1, ...xyz(p) });
}
const pingTex = en => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 60); g.fillStyle = en ? '#ff4655' : '#ffd447'; g.strokeStyle = '#000'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 50); g.lineTo(-27, 4); g.arc(0, -12, 31, Math.PI * 0.82, Math.PI * 2.18); g.closePath(); g.stroke(); g.fill(); g.fillStyle = '#111'; g.font = '900 44px sans-serif'; g.textAlign = 'center'; g.fillText(en ? '!' : '•', 0, 4); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const PT = [pingTex(false), pingTex(true)];
function onPing(ev) {
  if (!ME || ev.team !== ME.team) return;
  const en = ev.en >= 0; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: PT[en ? 1 : 0], depthTest: false, transparent: true, sizeAttenuation: false })); s.scale.set(0.055, 0.055, 1); s.renderOrder = 11;
  s.position.set(ev.x, ev.y + 0.7, ev.z); scene.add(s); PINGS.push({ s, t: en ? 4 : 5, x: ev.x, z: ev.z, en });
  ring(V3(ev.x, ev.y, ev.z), 0.2, 1.6, en ? 0xff4655 : 0xffd447, 0.8, 0.9);
  if (en) { const o = G.ents[ev.en]; if (o) { o.reveal = Math.max(o.reveal, 1.5); o.seenT = now() + 2; } }
  sfx(en ? 'pingE' : 'ping', 0.8); const a = G.ents[ev.f];
  if (a && a !== ME) toast(`${a.name}: ${en ? '적 발견!' : '여기!'}`, 1400);
  while (PINGS.length > 6) { scene.remove(PINGS[0].s); PINGS.shift(); }
}
function stepPings(dt) { for (let i = PINGS.length - 1; i >= 0; i--) { const p = PINGS[i]; p.t -= dt; p.s.material.opacity = Math.min(1, p.t); if (p.t <= 0) { scene.remove(p.s); PINGS.splice(i, 1); } } }

/* ───────── 입력 ───────── */
const K = {}; let mdx = 0, mdy = 0, fireHeld = false, fire2 = false, locked = false, wantJump = false, vmdx = 0, vmdy = 0;
const TT = { joy: null, look: null, fire: null, mx: 0, my: 0, crouch: false, act: false };
function moveInput() {
  let x = 0, z = 0;
  if (K.KeyW || K.ArrowUp) z -= 1; if (K.KeyS || K.ArrowDown) z += 1; if (K.KeyA || K.ArrowLeft) x -= 1; if (K.KeyD || K.ArrowRight) x += 1;
  x += TT.mx; z += TT.my; const L = Math.hypot(x, z); if (L > 1) { x /= L; z /= L; } return { x, z };
}
function pickPrimary(k) {
  S.w = k; saveS(); if (!ME) return;
  const early = ME.alive && (isRange() || now() - ME.spawnedAt < 8 || Math.abs(ME.pos.x - SPAWN[spawnSide(ME)][0][0]) < 5);
  if (early) { ME.prim = k; ME.ammo[k] = W[k].mag; ME.nextPrim = null; swap(ME, k, true); toast(`${W[k].n}(으)로 바꿨어`, 1000); }
  else { ME.nextPrim = k; toast(`다음 부활 때 ${W[k].n}`, 1000); }
  wpnButtons($('dW'), k, pickPrimary); wpnButtons($('loW'), k, pickPrimary);
}
const GAMEKEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyX', 'KeyR', 'KeyC', 'KeyZ', 'KeyB', 'KeyF', 'KeyY', 'Space', 'Tab', 'ShiftLeft', 'ControlLeft', 'ControlRight', 'AltLeft', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash', 'Quote']);
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
  // 게임 중엔 브라우저 단축키(Ctrl+D 북마크, Ctrl+S 저장, Ctrl+F 찾기, Alt 메뉴 등) 막기
  if (G && !G.over && (e.ctrlKey || e.metaKey || e.altKey || GAMEKEYS.has(e.code)) && !(e.code === 'F5' || e.code === 'F11' || e.code === 'F12')) e.preventDefault();
  if (e.code === 'Escape' && G && !G.over && kbLocked && $('pause').hidden) { openPause(); return; }
  K[e.code] = true;
  if (!G || !ME) return;
  if (e.code === 'Space') { wantJump = true; e.preventDefault(); }
  if (e.code === 'Tab') { e.preventDefault(); showBoard(true); }
  if (e.repeat) return;
  if (!ME.alive) { const n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5 }[e.code]; if (n !== undefined) pickPrimary(PRIMARY[n]); return; }
  if (e.code === 'KeyR') reload(ME);
  if (e.code === 'Digit1') swap(ME, ME.prim); if (e.code === 'Digit2') swap(ME, ME.sec || 'pistol'); if (e.code === 'Digit3') swap(ME, 'knife'); if (e.code === 'Digit4' && ME.bladeT > 0) swap(ME, 'blade');
  if (e.code === 'KeyQ') useSkill(ME, 'q'); if (e.code === 'KeyE') useSkill(ME, 'e'); if (e.code === 'KeyX') useSkill(ME, 'x');
  if (e.code === 'KeyY') { const was = VM.inspect > 0; VM.look(); if (!was && VM.inspect > 0 && ME && ME.cur === 'knife') for (const [t, k] of [[0.5, 'knife'], [0.9, 'knife'], [1.6, 'blade'], [2.45, 'stab'], [3.95, 'knife'], [4.35, 'knife']]) setTimeout(() => { if (VM.inspect > 0) sfx(k, 0.45); }, t * 1000); }
  if (e.code === 'KeyZ') ping();
  if (e.code === 'KeyB') { if (isBomb()) { if (canBuy()) buyMenu(); else toast('상점은 라운드 시작 전에만 열려', 1000); } else toggleLoadout(); }
});
addEventListener('keyup', e => { K[e.code] = false; if (G && !G.over && (e.ctrlKey || e.altKey || GAMEKEYS.has(e.code))) e.preventDefault(); if (e.code === 'Tab') showBoard(false); });
addEventListener('wheel', ev => { if (!G || !ME || !locked || !ME.alive) return; const order = [ME.prim, ME.sec || 'pistol', 'knife']; const i = Math.max(0, order.indexOf(ME.cur)); swap(ME, order[(i + (ev.deltaY > 0 ? 1 : 2)) % 3]); }, { passive: true });
cv.addEventListener('mousedown', e => {
  if (!G || TOUCH) return; ac();
  if (!locked) { lockMouse(); return; }
  if (ME && !ME.alive && e.button === 0 && !isBomb() && !isRange()) { pickPrimary(PRIMARY[(PRIMARY.indexOf(S.w) + 1) % PRIMARY.length]); return; }
  if (e.button === 1) { ping(); return; }
  if (e.button === 0) { if (guide) { if (guide.s === 'crow') endGuide(); else detonateGuide(); return; } fireHeld = true; }
  if (e.button === 2) { fire2 = true; ads = S.adsHold ? true : !ads; }
});
addEventListener('mouseup', e => { if (e.button === 0) fireHeld = false; if (e.button === 2) { fire2 = false; if (S.adsHold) ads = false; } });
cv.addEventListener('contextmenu', e => e.preventDefault());
let kbLocked = false, lockFailT = 0;
// 브라우저 단축키에 걸리는 키만 잡음 (Tab·Alt·Win은 안 잡아서 Alt+Tab은 그대로 됨)
const KBLOCK = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR', 'KeyF', 'KeyC', 'KeyX', 'KeyZ', 'KeyB', 'KeyY', 'KeyT', 'KeyN', 'KeyP', 'KeyH', 'KeyJ', 'KeyL', 'KeyG', 'KeyU', 'KeyO', 'KeyK', 'KeyV', 'KeyM', 'KeyI', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Space', 'Escape'];
async function lockMouse() {
  if (S.fs && !TOUCH && !document.fullscreenElement) { try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) {} }
  if (document.fullscreenElement && navigator.keyboard && navigator.keyboard.lock) { try { await navigator.keyboard.lock(KBLOCK); kbLocked = true; } catch (e) { kbLocked = false; } }
  const fail = () => { lockFailT = now(); toast('마우스를 잡지 못했어 — 1초 뒤에 다시 클릭해줘', 1600); if (G && !G.over) $('lockHint').hidden = false; };
  try { const p = cv.requestPointerLock({ unadjustedMovement: true }); if (p && p.catch) p.catch(() => { try { const q = cv.requestPointerLock(); if (q && q.catch) q.catch(fail); } catch (e) { fail(); } }); } catch (e) { try { cv.requestPointerLock(); } catch (e2) { fail(); } }
}
document.addEventListener('pointerlockerror', () => { toast('마우스를 잡지 못했어 — 1초 뒤에 다시 클릭해줘', 1600); });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { kbLocked = false; try { navigator.keyboard && navigator.keyboard.unlock(); } catch (e) {} } });
// 실수로 탭 닫기(Ctrl+W)·뒤로가기 막기
addEventListener('beforeunload', e => { if (G && !G.over && G.started) { e.preventDefault(); e.returnValue = ''; } });
// 탭 나갔다 오기 / 앱 전환
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = performance.now(); $('buy').hidden = true; fireHeld = false; fire2 = false; for (const k in K) K[k] = false; if (TOUCH) { TT.joy = TT.look = TT.fire = null; TT.mx = TT.my = 0; } return; }
  last = performance.now(); resize(); VM.fixState && VM.fixState();
  try { ac(); if (AC && AC.state !== 'running') AC.resume(); } catch (e) {}
  if (G && !G.over && G.started && !TOUCH && !locked) { $('pause').hidden = false; }
});
// 탭이 숨겨져 있어도 경기 진행 (봇·방장 역할·위치 전송 유지)
setInterval(() => {
  if (!document.hidden || !G) return;
  const t = performance.now(); let el = Math.min(3, (t - last) / 1000); last = t;
  while (el > 0) { const d = Math.min(0.05, el); el -= d; try { step(d); } catch (e) { console.error(e); break; } }
}, 250);
// 그래픽 문맥 잃어버림(폰 앱 전환 등) 처리
let ctxLost = false; const LOSE = (() => { try { return R.getContext().getExtension('WEBGL_lose_context'); } catch (e) { return null; } })();
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ctxLost = true; toast('그래픽 복구 중…', 2000); const tryR = n => setTimeout(() => { if (!ctxLost) return; try { LOSE && LOSE.restoreContext(); } catch (er) {} if (n > 0) tryR(n - 1); }, 1000); tryR(5); }, false);
cv.addEventListener('webglcontextrestored', () => { ctxLost = false; toast('복구 완료', 1000); resize(); VM.fixState && VM.fixState(); }, false);
addEventListener('focus', () => { resize(); VM.fixState && VM.fixState(); });
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === cv;
  if (locked) { $('pause').hidden = true; $('buy').hidden = true; $('lockHint').hidden = true; } // 마우스 다시 잡히면 일시정지·상점 닫기
  if (!locked) { fireHeld = false; fire2 = false; ads = false; }
  if (G && !TOUCH) { $('lockHint').hidden = locked || !!G.over || !$('pause').hidden || !$('set').hidden || !$('lo').hidden || !$('buy').hidden; if (!locked && !G.over && G.started && $('set').hidden && $('lo').hidden && $('buy').hidden) $('pause').hidden = false; }
});
addEventListener('mousemove', e => { if (locked) { if (Math.abs(e.movementX) > 700 || Math.abs(e.movementY) > 700) return; mdx += e.movementX; mdy += e.movementY; } }); // 가끔 튀는 값 무시

function setupTouch() {
  const joy = $('joy'), knob = joy.querySelector('i');
  const btn = (id, fn) => { const b = $(id); if (!b) return; b.addEventListener('touchstart', ev => { ev.preventDefault(); ev.stopPropagation(); ac(); if (G && ME) fn(ev); }, { passive: false }); };
  btn('mJump', () => wantJump = true); btn('mRel', () => reload(ME)); btn('mAds', () => { if (W[ME.cur].melee) { fire2 = true; setTimeout(() => fire2 = false, 80); } else ads = !ads; });
  btn('mCrouch', () => { TT.crouch = !TT.crouch; $('mCrouch').classList.toggle('on', TT.crouch); });
  btn('mSwap', () => { const order = [ME.prim, ME.sec || 'pistol', 'knife']; swap(ME, order[(Math.max(0, order.indexOf(ME.cur)) + 1) % 3]); });
  btn('mQ', () => useSkill(ME, 'q')); btn('mE', () => useSkill(ME, 'e')); btn('mX', () => useSkill(ME, 'x'));
  btn('mPing', () => ping()); btn('mBuy', () => { if (isBomb()) { if (canBuy()) buyMenu(); } else toggleLoadout(); });
  { const b = $('mAct'); b.addEventListener('touchstart', ev => { ev.preventDefault(); ev.stopPropagation(); TT.act = true; }, { passive: false }); b.addEventListener('touchend', () => TT.act = false); b.addEventListener('touchcancel', () => TT.act = false); } btn('mLo', () => toggleLoadout());
  btn('bMenu', () => openPause()); btn('bBoard', () => showBoard($('board').hidden));
  addEventListener('touchstart', e => {
    if (!G) return; ac();
    for (const t of e.changedTouches) {
      const el = t.target;
      if (el.closest && el.closest('#mFire')) { if (guide) { if (guide.s === 'crow') endGuide(); else detonateGuide(); } else { TT.fire = t.identifier; fireHeld = true; } if (TT.look == null) { TT.look = t.identifier; TT.lx = t.clientX; TT.ly = t.clientY; } continue; }
      if (el.closest && el.closest('button, .scr, #dead, #set, #lo')) continue;
      if (t.clientX < innerWidth * 0.4 && TT.joy == null) { TT.joy = t.identifier; TT.jx = t.clientX; TT.jy = t.clientY; joy.style.left = (t.clientX - 65) + 'px'; joy.style.top = (t.clientY - 65) + 'px'; joy.style.bottom = 'auto'; knob.style.transform = ''; joy.classList.add('on'); }
      else if (TT.look == null) { TT.look = t.identifier; TT.lx = t.clientX; TT.ly = t.clientY; }
    }
  }, { passive: false });
  addEventListener('touchmove', e => {
    if (!G) return; if (!(e.target.closest && e.target.closest('#set, .scr, #lo'))) e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === TT.joy) { let dx = t.clientX - TT.jx, dy = t.clientY - TT.jy; const L = Math.hypot(dx, dy); if (L > 55) { dx *= 55 / L; dy *= 55 / L; } TT.mx = dx / 55; TT.my = dy / 55; knob.style.transform = `translate(${dx}px,${dy}px)`; }
      if (t.identifier === TT.look) { mdx += (t.clientX - TT.lx); mdy += (t.clientY - TT.ly); TT.lx = t.clientX; TT.ly = t.clientY; }
    }
  }, { passive: false });
  const end = e => {
    for (const t of e.changedTouches) {
      if (t.identifier === TT.joy) { TT.joy = null; TT.mx = TT.my = 0; knob.style.transform = ''; joy.style.left = '28px'; joy.style.top = 'auto'; joy.style.bottom = '36px'; joy.classList.remove('on'); }
      if (t.identifier === TT.look) TT.look = null;
      if (t.identifier === TT.fire) { TT.fire = null; fireHeld = false; }
    }
  };
  addEventListener('touchend', end); addEventListener('touchcancel', end);
}
if (TOUCH) setupTouch();

function reload(e) {
  if (!e || !e.alive || e.rlT > 0 || W[e.cur].melee || e.cur === 'blade' || e.equipT > 0 || e.overT > 0) return; const w = W[e.cur];
  if (e.ammo[e.cur] >= w.mag) return;
  e.rlT = w.shell ? w.rl + 0.2 : w.rl; e.rlMax = e.rlT; e.spray = 0;
  if (e === ME) { ads = false; if (!w.shell) { sfx('rel1'); setTimeout(() => { if (ME === e && e.rlT > 0) sfx('rel1'); }, w.rl * 420); setTimeout(() => { if (ME === e && e.rlT > 0) sfx('rel2'); }, w.rl * 720); } }
}
function swap(e, key, force) {
  if (!e || !e.alive || (e.cur === key && !force)) return; if (key === 'blade' && e.bladeT <= 0) return;
  e.cur = key; e.rlT = 0; e.equipT = 0.32; e.spray = 0; if (e === ME) { ads = false; sfx('equip'); VM.setGun(key); }
}

/* ───────── 내 조작 ───────── */
let shake = 0, fovPunch = 0;
const STEPDOWN = 0.45;
function moveMul(e) { return (e.slowT > 0 ? 0.55 : 1) * (e.boostT > 0 ? 1.35 : 1) * (e.huntT > 0 ? 1.18 : 1) * (e.rageT > 0 ? 1.2 : 1) * (e.lsT > 0 ? 1.1 : 1) * (W[e.cur].melee ? 1.12 : 1); }
function punchCheck(e, dt) {
  if (!(e.punching > 0)) return; e.punching -= dt; if (e.punchHit) return;
  for (const o of G.ents) { if (!o || !o.alive || !enemyOf(o, e)) continue; if (o.pos.distanceTo(e.pos) < 1.7) { e.punchHit = true; const d = dirOf(e.ry, 0, V3()); dealDmg(e, o.slot, 65, false, V3(d.x * 14, 6, d.z * 14), 'punch'); if (e === ME) { hitMark(false); shake = 0.25; sfx('stab'); } e.vel.multiplyScalar(0.2); e.dashT = 0; break; } }
}
function stepMe(dt) {
  const e = ME;
  if (!e.alive) { mdx = mdy = 0; return; }
  const w = W[e.cur];
  const zoom = adsK > 0.5 ? w.zoom : 1;
  const base = TOUCH ? 0.0045 * S.tsens : 0.07 * S.sens * Math.PI / 180; // 발로란트와 같은 공식
  const sens = base * (zoom > 1.01 ? S.adsMul / zoom : 1);
  vmdx = mdx; vmdy = mdy;
  e.ry -= mdx * sens; e.rx = clamp(e.rx - mdy * sens, -1.5, 1.5); mdx = mdy = 0;
  if (!G.live) { e.vel.x = e.vel.z = 0; physics(e, dt); return; }
  if ((e.rlT > 0 && !w.shell) || e.equipT > 0.12 || busy(e) || w.melee) ads = false; // 재장전 중엔 조준 불가
  e.walk = !!(K.ShiftLeft || K.ShiftRight);
  const wantC = !!(K.KeyC || K.ControlLeft || TT.crouch) || e.slideT > 0;
  if (!(!wantC && e.crouch && ceilAt(e.pos.x, e.pos.z, e.pos.y, 1.8) < e.pos.y + 1.8)) e.crouch = wantC || !!e.act;
  const m = moveInput();
  let sp = e.crouch ? CROUCH : e.walk ? WALK : RUN; if (ads) sp *= w.scope ? 0.55 : 0.78; if (W[e.cur].slot === 2 || e.cur === 'blade') sp *= 1.04; if (e.cur === 'lmg') sp *= 0.9; if (e.cur === 'sniper') sp *= 0.95;
  sp *= moveMul(e); if (e.slideT > 0) sp = 11; if (e.rootT > 0 || e.coffinT > 0) sp = 0;
  const s = Math.sin(e.ry), c = Math.cos(e.ry);
  let mx = m.x, mz = m.z; if (e.slideT > 0 && !mx && !mz) mz = -1;
  const tx = (mx * c + mz * s) * sp, tz = (-mx * s + mz * c) * sp;
  e.fwd = mz <= 0 ? 1 : -1; e.side = mx;
  if (e.pullT > 0 && e.pullTo) { const d = e.pullTo.clone().sub(e.pos); d.y += 0.3; const L = d.length(); if (L < 1.2) e.pullT = 0; else e.vel.copy(d.divideScalar(L).multiplyScalar(22)); e.pullT -= dt; }
  else if (e.dashT > 0) e.dashT -= dt;
  else if (e.onG && e.slideT <= 0) { // 땅: 빠르게 붙고 빠르게 멈춤 (반대키로 바로 서기)
    const vx = e.vel.x, vz = e.vel.z, dx = tx - vx, dz = tz - vz, L = Math.hypot(dx, dz);
    const speeding = tx * vx + tz * vz >= vx * vx + vz * vz - 0.01 && (tx || tz); const rate = (speeding ? 58 : 80) * dt;
    if (L <= rate) { e.vel.x = tx; e.vel.z = tz; } else { e.vel.x += dx / L * rate; e.vel.z += dz / L * rate; }
  } else { const acc = e.slideT > 0 ? 6 : 3.2; e.vel.x += (tx - e.vel.x) * Math.min(1, acc * dt); e.vel.z += (tz - e.vel.z) * Math.min(1, acc * dt); }
  if (wantJump && e.onG && !e.crouch && !(e.noJump > 0) && e.rootT <= 0) { e.vel.y = JUMP; e.onG = false; sfx('jump', 0.6); } wantJump = false;
  const wasAir = !e.onG; const vy = e.vel.y;
  physics(e, dt);
  if (wasAir && e.onG && vy < -4) { VM.land = clamp(-vy / 12, 0, 1); sfx('step', 0.6); }
  if (e.onG && Math.hypot(e.vel.x, e.vel.z) > 4 && !e.walk && !e.crouch) { e.stepT -= dt; if (e.stepT <= 0) { e.stepT = 0.34; sfx(surfOf(e), 0.3); } }
  let trig = fireHeld && !guide;
  const onEnemy = aimOnEnemy(e);
  if (S.auto && TOUCH && !trig && !w.melee && !guide) trig = onEnemy;
  $('xh').classList.toggle('on', onEnemy);
  const canFire = e.fireT <= 0 && e.equipT <= 0 && !busy(e);
  if (w.melee) {
    if (canFire && (trig || fire2)) { const heavy = !trig && fire2; e.fireT = heavy ? 1.0 : w.rof; VM.swing(heavy); sfx('knife', 0.6); setTimeout(() => { if (ME === e && e.alive) melee(e, heavy); }, heavy ? 220 : 90); }
  } else if (trig && (w.auto || !e.trig) && canFire) {
    if (w.shell && e.rlT > 0 && e.ammo[e.cur] > 0) e.rlT = 0; // 샷건: 장전 중에도 쏘면 끊고 발사
    if (e.rlT <= 0) {
      if (e.ammo[e.cur] <= 0) { if (e.cur === 'blade') { e.bladeT = 0; swap(e, e.prim); } else reload(e); }
      else {
        if (e.overT <= 0) e.ammo[e.cur]--;
        e.fireT = w.rof * (e.overT > 0 ? 0.55 : 1) * (e.warpT > 0 ? 1.8 : 1); e.seq++;
        shoot(e); gunSfx(e.cur, null, 0.75); VM.fire(); lastFire = now();
        const kick = e.overT > 0 ? 0.25 : 1;
        sprayN = now() - lastShotT < Math.max(0.3, w.rof * 2.5) ? sprayN + 1 : 0; lastShotT = now(); // 연사 몇 발째인지 → 정해진 반동 패턴
        const up = sprayN < 7 ? 1 : 0.35; punchX = Math.min(0.2, punchX + w.kick * up * (ads ? 0.65 : 1) * (e.crouch ? 0.8 : 1) * kick);
        punchY += (sprayN < 5 ? rnd(-0.2, 0.2) * w.kx : Math.sin(sprayN * 0.55) * w.kx * 1.6 + rnd(-0.3, 0.3) * w.kx) * kick;
        e.spray = Math.min(0.06, e.spray + w.spray * kick);
        muzzleLight.position.copy(VM.muzzleWorld(V3())); muzzleLight.intensity = 2.5;
        if (e.cur !== 'blade' && e.cur !== 'shotgun') { const ej = VM.ejectWorld(V3()); const r = V3(Math.cos(e.ry), 0, -Math.sin(e.ry)); shell(ej, r.multiplyScalar(rnd(1.5, 2.5)).setY(rnd(1.5, 2.5))); }
        if (w.scope) setTimeout(() => { if (ME === e) ads = false; }, 150);
        if (e.ammo[e.cur] <= 0 && e.cur !== 'blade') setTimeout(() => reload(e), 220);
        if (e.cur === 'blade' && e.ammo.blade <= 0) setTimeout(() => { if (ME === e && e.cur === 'blade' && e.ammo.blade <= 0) { e.bladeT = 0; swap(e, e.prim); } }, 600);
      }
    }
  }
  e.trig = trig;
  if (now() - lastFire > 0.12) { const k = Math.min(1, dt * 7); punchX -= punchX * k; punchY -= punchY * k; }
  punchCheck(e, dt);
}
let aimCache = { t: 0, v: false };
function aimOnEnemy(e) {
  const t = now(); if (t - aimCache.t < 0.05) return aimCache.v; aimCache.t = t;
  const eye = eyeOf(e, V3()), d = dirOf(e.ry + punchY, e.rx + punchX, V3());
  const h = hitTest(e, eye, d, W[e.cur].melee ? 2.6 : W[e.cur].range); let v = !!h.hitE;
  if (v && SMOKES.length) for (const s of SMOKES) { const ts = raySphere(eye, d, s, s.r * 0.9); if (ts >= 0 && ts < h.t) { v = false; break; } }
  aimCache.v = v; return v;
}
function physics(e, dt) {
  e.vel.y -= GRAV * dt;
  const p = e.pos; const ox = p.x, oz = p.z; const h = e.crouch ? 1.3 : 1.8;
  p.x += e.vel.x * dt; p.z += e.vel.z * dt;
  pushOut(p, h);
  p.x = clamp(p.x, -AX + RAD, AX - RAD); p.z = clamp(p.z, -AZ + RAD, AZ - RAD);
  const prevY = p.y; p.y += e.vel.y * dt;
  if (e.vel.y > 0) { const c = ceilAt(p.x, p.z, prevY, h); if (p.y + h > c) { p.y = c - h; e.vel.y = 0; } }
  const g = groundAt(p.x, p.z, Math.max(p.y, prevY));
  if (p.y <= g) { p.y = g; if (e.vel.y < 0) e.vel.y = 0; e.onG = true; }
  else if (e.onG && p.y - g < STEPDOWN && e.vel.y <= 0) { p.y = g; e.vel.y = 0; }
  else e.onG = false;
  if (p.y < -5) p.y = 0;
  e.spd = dt > 0 ? Math.hypot(p.x - ox, p.z - oz) / dt : 0;
}

/* ───────── 봇 ───────── */
function brainOf(e) {
  if (!e.brain) e.brain = { tgt: null, path: [], pathT: 0, react: 0.6, strafe: 1, strT: 0, err: LVL[G.lvl].err * rnd(0.8, 1.2), aggro: -1, jumpT: 0, seeT: 0, last: null, skT: rnd(1, 3), crT: 0, aimOff: new THREE.Vector2() };
  return e.brain;
}
function botSkills(e, T, dist) {
  const ag = e.agent, tp = T ? T.pos.clone() : null; const c = k => canSkill(e, k);
  if (T) {
    if (c('x') && Math.random() < 0.6) {
      if (ag === 'guard') useSkill(e, 'x', tp);
      else if (ag === 'nova') { if (G.ents.some(o => o && o.team === e.team && !o.alive)) useSkill(e, 'x'); }
      else if (ag === 'frost') { if (e.hp < 45 || dist < 6) useSkill(e, 'x'); }
      else if (ag === 'shade') { if (dist < 40) useSkill(e, 'x', tp); }
      else if (ag === 'raven') { if (e.hp > 60) useSkill(e, 'x'); }
      else if (ag === 'spark') { if (dist < 40) useSkill(e, 'x', tp); }
      else if (ag === 'tide') { if (dist < 20) useSkill(e, 'x'); }
      else if (ag === 'echo') { if (dist < 25) useSkill(e, 'x'); }
      else useSkill(e, 'x');
      return;
    }
    const pick = Math.random() < 0.5 ? 'q' : 'e';
    if (!c(pick)) return;
    const s = SKN[ag][pick];
    if (s === 'flash' && dist < 22) useSkill(e, 'q', tp.clone().lerp(e.pos, 0.35).setY(tp.y + 2));
    else if (s === 'frost' && dist < 20) useSkill(e, 'q', tp.clone().setY(tp.y + 1));
    else if (s === 'smoke' && e.hp < 55) useSkill(e, 'q', e.pos.clone().lerp(tp, 0.45).setY(e.pos.y + 1));
    else if (s === 'crow' && dist < 25) useSkill(e, 'e', tp.clone().setY(tp.y + 1.2));
    else if (s === 'boomer' && dist < 15) useSkill(e, 'e');
    else if (s === 'warp' && dist < 20) useSkill(e, 'e', tp);
    else if (s === 'mine' && dist < 10) useSkill(e, 'q', tp);
    else if (s === 'punch' && dist < 7) useSkill(e, 'e');
    else if (s === 'shield' && e.hp < 60) useSkill(e, 'q');
    else if (s === 'grapple' && Math.random() < 0.3) useSkill(e, 'q', tp);
    else if (s === 'slide' && e.hp < 50) useSkill(e, 'e');
    else if (s === 'rewind' && e.hp < 40) useSkill(e, 'q');
    else if (s === 'tether' && e.hp < 70) useSkill(e, 'q');
    else if (s === 'radar') useSkill(e, 'q');
    else if (s === 'fence' && dist < 15) useSkill(e, 'e', tp.clone().lerp(e.pos, 0.3));
    else if (s === 'wall' && e.hp < 65 && dist > 6) useSkill(e, 'q', e.pos.clone().lerp(tp, 0.15));
    else if (s === 'spring' && e.hp < 60) useSkill(e, 'e');
    else if (s === 'blink' && Math.random() < 0.4) useSkill(e, 'q');
    else if (s === 'cloak' && e.hp < 55) useSkill(e, 'e');
    else if (s === 'sonic' && dist < 20) useSkill(e, 'q', tp.clone().setY(tp.y + 1));
    else if (s === 'mark' && dist < 25) useSkill(e, 'e', tp);
  } else {
    if (ag === 'nova' && c('x') && G.ents.some(o => o && o.team === e.team && !o.alive)) useSkill(e, 'x');
    if (ag === 'wind' && c('e') && Math.random() < 0.3) useSkill(e, 'e');
  }
}
// 사격장 과녁 봇: 안 쏘고, 서 있거나 좌우로 움직임, 죽으면 1초 뒤 다른 자리에서 다시 나옴
const RANGE_POST = [[-19, -6], [-15, 3], [-10, -10], [-6, 7], [0, -3], [6, 12], [10, -14], [-2, 15], [-12, -16]];
function dummyStep(e, dt) {
  if (!e.alive) return;
  if (e._life !== e.spawnedAt) { e._life = e.spawnedAt; const p = RANGE_POST[Math.random() * RANGE_POST.length | 0]; const [fx, fz] = freeSpot(p[0], p[1]); e.pos.set(fx, groundAt(fx, fz, 5), fz); e.mvT = 0; e.mode = Math.random() < 0.55 ? 1 : 0; e.crouch = Math.random() < 0.2; }
  const to = Math.atan2(-(ME.pos.x - e.pos.x), -(ME.pos.z - e.pos.z)); e.ry = to; e.rx = 0;
  e.mvT -= dt; if (e.mvT <= 0) { e.mvT = rnd(0.6, 1.6); e.dir = Math.random() < 0.5 ? -1 : 1; }
  const sp = e.mode ? 3.4 : 0; e.vel.x = Math.cos(to) * sp * e.dir; e.vel.z = -Math.sin(to) * sp * e.dir;
  physics(e, dt);
}
function stepBot(e, dt) {
  const b = brainOf(e), L = LVL[G.lvl];
  if (isRange()) { dummyStep(e, dt); return; }
  if (!e.alive) return;
  if (isBomb() && G.live && botAct(e, dt)) { e.vel.x = e.vel.z = 0; physics(e, dt); return; }
  if (!G.live) { e.vel.x = e.vel.z = 0; physics(e, dt); return; }
  const w = W[e.cur]; const eye = eyeOf(e, V3());
  const range = e.dark > 0 ? 8 : 60;
  b.seeT -= dt;
  if (b.seeT <= 0) {
    b.seeT = 0.22; let best = null, bd = 1e9;
    if (e.blind <= 0) for (const o of G.ents) {
      if (!o || !enemyOf(o, e) || !o.alive) continue;
      const d = o.pos.distanceTo(e.pos); if (d > range) continue;
      const to = Math.atan2(-(o.pos.x - e.pos.x), -(o.pos.z - e.pos.z)); const fov = Math.abs(angD(e.ry, to)) < 1.4 || d < 6 || o.slot === b.aggro || o.reveal > 0;
      if (!fov) continue; if (cloaked(o) && d > 5) continue;
      const vis = los(eye, { x: o.pos.x, y: o.pos.y + (o.crouch ? 1.1 : 1.45), z: o.pos.z }) || los(eye, { x: o.pos.x, y: o.pos.y + 0.6, z: o.pos.z });
      const score = d - (o.slot === b.aggro ? 15 : 0);
      if (vis && score < bd) { bd = score; best = o; }
    }
    if (best && best !== b.tgt) { b.react = L.react * rnd(0.8, 1.4); b.aimOff.set(rnd(-0.25, 0.25), rnd(-0.12, 0.18)); }
    if (best) b.last = best.pos.clone();
    b.tgt = best;
  }
  if (w.melee) swap(e, e.prim);
  if (e.ammo[e.cur] <= 0 && e.rlT <= 0) { if (e.cur === 'blade') { e.bladeT = 0; swap(e, e.prim); } else reload(e); }
  let mvx = 0, mvz = 0; const T = b.tgt;
  b.skT -= dt;
  if (T && T.alive) {
    const tp = T.pos; const dx = tp.x - e.pos.x, dz = tp.z - e.pos.z, dist = Math.hypot(dx, dz);
    b.aimOff.multiplyScalar(Math.max(0, 1 - dt * 2.2));
    const aimY = tp.y + (T.crouch ? 1.1 : 1.45) + b.aimOff.y * dist * 0.1;
    const want = Math.atan2(-dx, -dz) + b.aimOff.x * 0.3, wantX = Math.atan2(aimY - (e.pos.y + eyeH(e)), dist);
    const dy = angD(e.ry, want);
    b.av = lerp(b.av || 0, clamp(dy * 14, -L.turn, L.turn), Math.min(1, dt * 18)); e.ry += b.av * dt; // 조준 속도에 관성 e.rx += clamp((wantX - e.rx) * Math.min(1, dt * 12), -L.turn * dt, L.turn * dt);
    const pref = e.cur === 'shotgun' ? 5 : e.cur === 'sniper' ? 24 : e.cur === 'smg' ? 9 : 14;
    const runGun = e.cur === 'shotgun' || e.cur === 'smg' || dist < 6;
    // 사람처럼: 옆으로 피킹(AD) → 멈춰서 짧게 끊어쏘기 → 다시 이동. 체력 낮거나 장전 중이면 뒤로 빠짐
    const low = e.hp < 35 || e.rlT > 0; let fwd = low ? -0.8 : dist > pref + 3 ? 0.8 : dist < pref - 4 ? -0.6 : 0;
    b.mode = b.mode || 'move'; b.modeT = (b.modeT || 0) - dt;
    if (b.modeT <= 0) {
      if (b.mode === 'move') { b.mode = 'shoot'; b.modeT = runGun ? rnd(0.5, 0.9) : rnd(0.32, 0.6); if (Math.random() < 0.22 && !runGun) b.crT = rnd(0.4, 0.9); }
      else { b.mode = 'move'; b.modeT = rnd(0.28, 0.6); b.strafe = Math.random() < 0.7 ? -(b.strafe || 1) : (b.strafe || 1); if (Math.random() < 0.04 && e.onG && !low) e.vel.y = JUMP; }
    }
    b.crT = (b.crT || 0) - dt; e.crouch = b.crT > 0 || e.slideT > 0;
    const s = Math.sin(e.ry), c = Math.cos(e.ry); const shooting = b.mode === 'shoot' && b.react <= 0;
    const st = shooting && !runGun ? 0 : shooting ? 0.45 : 1, fw = shooting && !runGun ? 0 : fwd;
    mvx = (-s * fw + c * (b.strafe || 1) * 0.9) * st; mvz = (-c * fw - s * (b.strafe || 1) * 0.9) * st;
    if (!shooting && !low) { mvx *= 0.62; mvz *= 0.62; } // 교전 중엔 뛰지 않고 걷기
    b.react -= dt;
    const settled = runGun || Math.hypot(e.vel.x, e.vel.z) < 2.2;
    if (b.react <= 0 && settled && (shooting || runGun) && Math.abs(dy) < 0.12 && dist < w.range * 0.9 && e.fireT <= 0 && e.equipT <= 0 && e.blind <= 0 && !busy(e)) {
      if (w.shell && e.rlT > 0 && e.ammo[e.cur] > 0) e.rlT = 0;
      if (e.rlT <= 0 && e.ammo[e.cur] > 0) { if (e.overT <= 0) e.ammo[e.cur]--; e.fireT = w.rof * (w.auto ? rnd(1, 1.5) : rnd(1.2, 2.2)) * (e.overT > 0 ? 0.55 : 1) * (e.warpT > 0 ? 1.8 : 1); e.seq++; e.spray = Math.min(0.05, e.spray + w.spray); shoot(e); gunSfx(e.cur, e.pos, distVol(e.pos, 70) * 1.15); if (e.C && e.C.fire) e.C.fire(w.pel > 1 ? 1.3 : 0.8); }
    }
    if (b.skT <= 0) { b.skT = rnd(1.2, 2.6); if (Math.random() < L.skill) botSkills(e, T, dist); }
    b.path = [];
  } else {
    e.crouch = e.slideT > 0;
    if (b.skT <= 0) { b.skT = rnd(3, 6); if (Math.random() < L.skill) botSkills(e, null, 0); }
    b.pathT -= dt;
    if (b.pathT <= 0 || !b.path.length) {
      b.pathT = 3;
      let dest = b.last;
      if (isBomb() && (!dest || dest.distanceTo(e.pos) < 2)) { b.last = null; dest = bombDest(e); if (dest) { const [fx, fz] = freeSpot(dest.x, dest.z); dest.set(fx, 0, fz); } }
      if (!dest || dest.distanceTo(e.pos) < 2) { b.last = null; const sgn = e.team ? -1 : 1; const [fx, fz] = freeSpot(rnd(-4, 24) * sgn * AX / 32, rnd(-AZ + 3, AZ - 3)); dest = V3(fx, 0, fz); }
      b.path = astar(e.pos.x, e.pos.z, dest.x, dest.z);
    }
    if (b.path.length) {
      const [px, pz] = b.path[0]; const dx = px - e.pos.x, dz = pz - e.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.7) b.path.shift();
      else { mvx = dx / d; mvz = dz / d; const want = Math.atan2(-dx, -dz); e.ry += clamp(angD(e.ry, want) * Math.min(1, dt * 8), -4.5 * dt, 4.5 * dt); e.rx *= 1 - Math.min(1, dt * 4); }
    }
    if (e.ammo[e.cur] < W[e.cur].mag * 0.4) reload(e);
  }
  let sp = (e.crouch ? CROUCH : RUN) * 0.95 * moveMul(e); if (e.rootT > 0 || e.coffinT > 0) sp = 0; if (e.slideT > 0) sp = 10;
  if (e.pullT > 0 && e.pullTo) { const d = e.pullTo.clone().sub(e.pos); const L2 = d.length(); if (L2 < 1.2) e.pullT = 0; else e.vel.copy(d.divideScalar(L2).multiplyScalar(22)); e.pullT -= dt; }
  else if (e.dashT > 0) e.dashT -= dt; else { e.vel.x += (mvx * sp - e.vel.x) * Math.min(1, 10 * dt); e.vel.z += (mvz * sp - e.vel.z) * Math.min(1, 10 * dt); }
  physics(e, dt);
  const mvA = Math.atan2(-e.vel.x, -e.vel.z); const rel = angD(e.ry, mvA); e.fwd = Math.abs(rel) < 1.8 ? 1 : -1; e.side = Math.abs(rel) > 0.6 && Math.abs(rel) < 2.5 ? -Math.sign(rel) : 0;
  if ((mvx || mvz) && e.spd < 1 && e.onG && sp > 0) { b.jumpT += dt; if (b.jumpT > 0.45) { e.vel.y = JUMP; b.jumpT = 0; b.pathT = 0; } } else b.jumpT = 0;
  punchCheck(e, dt);
}

function stepEnt(e, dt) {
  e.fireT -= dt; e.prot = Math.max(0, e.prot - dt); e.equipT = Math.max(0, e.equipT - dt); e.reveal = Math.max(0, e.reveal - dt);
  if (now() - e.shotT > 0.15) e.spray = Math.max(0, e.spray - dt * 0.12);
  if (!local(e)) return;
  for (const k of ['blind', 'dark', 'slowT', 'rootT', 'invT', 'shieldT', 'overT', 'lsT', 'boostT', 'typhT', 'slideT', 'noJump', 'warpT', 'cloakT', 'huntT', 'resoT', 'dazeT']) if (e[k] > 0) e[k] = Math.max(0, e[k] - dt);
  if (e.coffinT > 0) { e.coffinT -= dt; e.hp = Math.min(HP, e.hp + 34 * dt); if (e.coffinT <= 0) { e.coffinT = 0; emit({ k: 'sk', s: 'shatter', f: e.slot, ...xyz(e.pos), ts: Math.round(clock()) }); } }
  if (e.rlT > 0) {
    e.rlT -= dt;
    if (e.rlT <= 0) {
      const w = W[e.cur];
      if (w.shell) { e.ammo[e.cur] = Math.min(w.mag, e.ammo[e.cur] + 1); if (e === ME) sfx('shellin', 0.7); if (e.ammo[e.cur] < w.mag) { e.rlT = w.rl; e.rlMax = w.rl; } else { e.rlT = 0; if (e === ME) sfx('rel2', 0.6); } }
      else { e.ammo[e.cur] = w.mag; e.rlT = 0; }
    }
  }
  if (e.cdQ > 0) e.cdQ -= dt; if (e.cdE > 0) e.cdE -= dt;
  if (e.bladeT > 0) { e.bladeT -= dt; if (e.bladeT <= 0 && e.cur === 'blade') swap(e, e.prim); }
  if (e.alive && G.live) {
    e.ult = Math.min(100, e.ult + dt * 0.45);
    if (e.hot > 0) { e.hot -= dt; e.hp = Math.min(HP, e.hp + 20 * dt); }
    else if (e.hp < HP && now() - e.lastDmg > 5) e.hp = Math.min(HP, e.hp + 12 * dt);
    if (e.typhT > 0) for (const o of G.ents) { if (!o || !local(o) || !o.alive || !enemyOf(o, e)) continue; const d = e.pos.clone().sub(o.pos); const L2 = d.length(); if (L2 < 12 && L2 > 1.5) { o.vel.x += d.x / L2 * 30 * dt; o.vel.z += d.z / L2 * 30 * dt; } }
    if (e.rageT > 0) { e.rageT -= dt; e.rageDrop -= dt; if (e.rageDrop <= 0 && e.onG) { e.rageDrop = 0.28; emit({ k: 'sk', s: 'fireDrop', f: e.slot, ...xyz(e.pos), ts: Math.round(clock()) }); } }
    if (e.tether && now() < e.tether.until) { const o = e.tether.o; e.hp = Math.min(HP, e.hp + 6 * dt); if (o && o.alive && local(o) && o.pos.distanceTo(e.pos) < 22) o.hp = Math.min(HP, o.hp + 18 * dt); }
    const tn = now(); if (!e.hist.length || tn - e.hist[e.hist.length - 1].t > 0.1) { e.hist.push({ t: tn, x: e.pos.x, y: e.pos.y, z: e.pos.z, hp: e.hp }); while (e.hist.length && tn - e.hist[0].t > 3.2) e.hist.shift(); }
  }
  if (!e.alive && G.live && !isBomb()) {
    e.respT -= dt;
    if (e.respT <= 0) { if (e.ctrl === 'bot' && Math.random() < 0.35) e.prim = PRIMARY[Math.random() * PRIMARY.length | 0]; spawnAt(e); if (e === ME) onRespawn(); }
  }
  e.fx = (e.shieldT > 0 ? 1 : 0) | (e.coffinT > 0 ? 2 : 0) | (e.overT > 0 ? 4 : 0) | (e.typhT > 0 ? 8 : 0) | (e.rageT > 0 ? 16 : 0) | (e.lsT > 0 ? 32 : 0) | (e.rootT > 0 || e.slowT > 0 ? 64 : 0) | (e.boostT > 0 ? 128 : 0) | (e.cloakT > 0 ? 512 : 0) | (e.huntT > 0 ? 1024 : 0) | (e.resoT > 0 ? 2048 : 0) | (e.act ? 4096 : 0);
}
function stepTethers(dt) {
  for (const a of G.ents) {
    if (!a || !a.tether || now() > a.tether.until || !a.alive) continue; const o = a.tether.o;
    if (!local(a) && o && o.alive && local(o) && o.pos.distanceTo(a.pos) < 22) o.hp = Math.min(HP, o.hp + 18 * dt);
    if (o && o.alive && Math.random() < 0.6) beam(V3(a.pos.x, a.pos.y + 1.2, a.pos.z), V3(o.pos.x, o.pos.y + 1.2, o.pos.z), 0xff8fd8, 0.06, 0.05);
  }
}

/* 원격 보간 */
function applyRemote(e, s) {
  if (!s || typeof s.t !== 'number') return;
  const sn = e.snaps; if (sn.length && s.t <= sn[sn.length - 1].t) return;
  sn.push(s); if (sn.length > 30) sn.shift();
  if (s.ag && s.ag !== e.agent && AG[s.ag]) { e.agent = s.ag; buildModel(e); }
  e.hp = s.h; e.armor = s.ar || 0; e.cur = W[s.w] ? s.w : e.cur; e.crouch = !!s.c; e.rlFlag = !!s.rl; e.fx = s.fx || 0;
  const wasAlive = e.alive; e.alive = !!s.a;
  if (!wasAlive && e.alive) { e.has = false; sn.length = 0; sn.push(s); if (e.C) e.C.revive(); }
  if (s.q > e.lastSeq && e.alive && e.lastSeq) remoteShotFX(e, s.q - e.lastSeq);
  e.lastSeq = s.q;
  if (!e.has) { e.pos.set(s.x, s.y, s.z); e.ry = s.r; e.rx = s.p; e.has = true; }
}
function stepRemote(e, dt) {
  const sn = e.snaps; if (!sn.length) return;
  const rt = clock() - 110;
  let a = null, b = null;
  for (let i = sn.length - 1; i >= 0; i--) { if (sn[i].t <= rt) { a = sn[i]; b = sn[i + 1] || null; break; } }
  let x, y, z, r, p;
  if (!a) { a = sn[0]; x = a.x; y = a.y; z = a.z; r = a.r; p = a.p; }
  else if (!b) { const pr = sn[sn.length - 2]; const ex = pr ? clamp((rt - a.t) / 1000, 0, 0.12) : 0; const dtt = pr ? Math.max(1, a.t - pr.t) / 1000 : 1; x = a.x + (pr ? (a.x - pr.x) / dtt * ex : 0); y = a.y; z = a.z + (pr ? (a.z - pr.z) / dtt * ex : 0); r = a.r; p = a.p; }
  else { const k = clamp((rt - a.t) / Math.max(1, b.t - a.t), 0, 1); x = lerp(a.x, b.x, k); y = lerp(a.y, b.y, k); z = lerp(a.z, b.z, k); r = a.r + angD(a.r, b.r) * k; p = lerp(a.p, b.p, k); }
  const ox = e.pos.x, oz = e.pos.z; const sm = Math.min(1, dt * 25);
  e.pos.x += (x - e.pos.x) * sm; e.pos.y += (y - e.pos.y) * sm; e.pos.z += (z - e.pos.z) * sm;
  e.ry += angD(e.ry, r) * sm; e.rx += (p - e.rx) * sm;
  e.spd = lerp(e.spd, Math.hypot(e.pos.x - ox, e.pos.z - oz) / Math.max(dt, 1e-3), Math.min(1, dt * 10));
  if (e.spd > 0.3) { const mvA = Math.atan2(-(e.pos.x - ox), -(e.pos.z - oz)); const rel = angD(e.ry, mvA); e.fwd = Math.abs(rel) < 1.8 ? 1 : -1; e.side = Math.abs(rel) > 0.6 && Math.abs(rel) < 2.5 ? -Math.sign(rel) : 0; }
  e.onG = e.pos.y - groundAt(e.pos.x, e.pos.z, e.pos.y + 0.1) < 0.15;
}
function stateOf(e) { return { t: Math.round(clock()), x: +e.pos.x.toFixed(2), y: +e.pos.y.toFixed(2), z: +e.pos.z.toFixed(2), r: +e.ry.toFixed(3), p: +e.rx.toFixed(3), h: Math.round(e.hp), ar: Math.round(e.armor), a: e.alive ? 1 : 0, w: e.cur, ag: e.agent, q: e.seq, c: e.crouch ? 1 : 0, rl: e.rlT > 0 ? 1 : 0, fx: e.fx }; }

/* ───────── HUD ───────── */
function resize() { const w = innerWidth, h = innerHeight; if (!w || !h) return; /* 창 최소화로 0이 되면 총 카메라가 깨짐 */ R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); VM.setAspect(w / h); if (composer) { composer.setPixelRatio(R.getPixelRatio()); composer.setSize(w, h); if (fxaa) fxaa.material.uniforms.resolution.value.set(1 / (w * R.getPixelRatio()), 1 / (h * R.getPixelRatio())); } drawMiniBase(); }
addEventListener('resize', resize);
function toast(t, ms = 2200) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), ms); }
function center(t, col = '#fff') { const el = $('center'); el.textContent = t; el.style.color = col; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); clearTimeout(center._t); center._t = setTimeout(() => el.textContent = '', 1800); }
function hitMark(head) { const h = $('hm'); h.className = head ? 'hd on' : 'on'; sfx(head ? 'head' : 'hit'); clearTimeout(hitMark._t); hitMark._t = setTimeout(() => h.className = '', 140); }
// 맞은 방향: 내가 돌아도 공격한 쪽을 계속 가리킴
const HURT = [];
function hurtTick(dt) { for (let i = HURT.length - 1; i >= 0; i--) { const h = HURT[i]; h.t -= dt; if (h.t <= 0 || !ME) { h.el.remove(); HURT.splice(i, 1); continue; } const ang = Math.atan2(-(h.x - ME.pos.x), -(h.z - ME.pos.z)); h.el.style.transform = `rotate(${-angD(ME.ry, ang)}rad)`; h.el.style.opacity = Math.min(1, h.t / 0.5); } }
function hurtFX(dmg, a) {
  const vg = $('vig'); vg.style.opacity = clamp(0.35 + dmg / 70, 0, 0.9); clearTimeout(hurtFX._t); hurtFX._t = setTimeout(() => vg.style.opacity = 0, 220);
  if (a && a !== ME) { let h = HURT.find(x => x.a === a); if (!h) { const d = document.createElement('div'); d.className = 'dmgdir'; $('dirs').append(d); h = { a, el: d }; HURT.push(h); } h.x = a.pos.x; h.z = a.pos.z; h.t = 1.4; h.el.style.setProperty('--hi', clamp(0.55 + dmg / 60, 0.55, 1)); h.el.classList.remove('pop'); void h.el.offsetWidth; h.el.classList.add('pop'); }
  shake = Math.max(shake, 0.12);
}
// 섬광: 화면이 하얗게, 터진 쪽이 더 밝게 + 귀 울림 + "섬광" 표시
let blindT = 0, blindMax = 1;
function blindFX(dur, src) {
  blindT = Math.max(blindT, dur); blindMax = blindT; sfx('ring', clamp(dur / 2.6, 0.3, 1));
  const ic = $('flashIc'); ic.innerHTML = I.flash + `<span>${dur > 2 ? '섬광 — 앞이 안 보여' : '섬광'}</span>`; ic.classList.remove('on'); void ic.offsetWidth; ic.classList.add('on');
  if (src && ME) { const ang = Math.atan2(-(src.x - ME.pos.x), -(src.z - ME.pos.z)); $('blind').style.setProperty('--fx', `${50 - Math.sin(angD(ME.ry, ang)) * 45}%`); }
}
function flashMark(names) { // 내가 던진 섬광이 맞았을 때
  const el = $('fhit'); el.replaceChildren(); const t = document.createElement('b'); t.innerHTML = `${I.flash}<span>섬광 적중 ×${names.length}</span>`; const s = document.createElement('small'); s.textContent = names.join(', '); el.append(t, s); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
}
function killFlash(kind) { const k = $('kf'); k.className = ''; void k.offsetWidth; k.className = 'on ' + kind; }
function killBanner(n, hd, title, w, ot) {
  const names = ['', '처치', '더블 킬', '트리플 킬', '쿼드라 킬', '펜타 킬'];
  const k = $('kb'); k.replaceChildren(); k.className = title === '에이스!' ? 'ace' : n >= 3 ? 'hot' : '';
  const em = document.createElement('div'); em.className = 'kbe';
  for (let i = 0; i < 2; i++) { const rg = document.createElement('i'); rg.className = 'kr r' + i; em.append(rg); }
  const ic = document.createElement('span'); ic.className = 'kic'; ic.innerHTML = wIcon(w); em.append(ic);
  const pips = document.createElement('div'); pips.className = 'kbi'; for (let i = 0; i < 5; i++) { const s = document.createElement('i'); if (i < Math.min(n, 5)) { s.className = 'f'; s.style.animationDelay = (0.05 + i * 0.06) + 's'; } pips.append(s); }
  const t = document.createElement('b'); t.textContent = title || names[Math.min(n, 5)]; const sub = document.createElement('small'); sub.innerHTML = ot ? `${I.head}<span>원탭</span>` : hd ? `${I.head}<span>헤드샷</span>` : ''; if (ot) k.classList.add('ot');
  k.append(em, pips, t, sub); void k.offsetWidth; k.classList.add('on');
  const x = $('xk'); x.classList.remove('on'); void x.offsetWidth; x.classList.add('on');
}
// 원탭 연출: 금빛 링 + 머리 위 터짐 + 화면 번쩍
function oneTapFX(v) {
  const p = v.C && v.C.head ? v.C.head.getWorldPosition(V3()) : V3(v.pos.x, v.pos.y + 1.65, v.pos.z);
  glow(p, 0xffe08a, 3.5, 0.35); ring(p, 0.1, 1.6, 0xffd447, 0.45); parts(p, 0xffe08a, 22, 6, 0.05, 0.5); sparks(p, 10, V3(0, 1, 0));
  const f = $('kf'); f.classList.remove('ot'); void f.offsetWidth; f.classList.add('ot');
}
function deathInfo(a, ev) {
  const el = $('dBy'); el.replaceChildren();
  const s1 = document.createElement('div'); s1.className = 'dk'; s1.style.setProperty('--c', hex(AG[a.agent].col)); s1.innerHTML = `<i class="agi">${AG[a.agent].ic}</i>`; s1.append(a.name);
  const s2 = document.createElement('div'); s2.className = 'dw2'; s2.textContent = `${(W[ev.w] && W[ev.w].n) || SKILLNAME[ev.w] || '스킬'}${ev.hd ? ' · 헤드샷' : ''} · 상대 남은 체력 ${ev.kh}`;
  el.append(s1, s2);
}
function feed(a, v, w, hd) {
  const d = document.createElement('div'); d.className = 'kl ' + (a === ME ? 'mine' : v === ME ? 'died' : '') + (a.team === ME.team ? ' al' : ' en');
  const who = (e, rev) => { const s = document.createElement('span'); s.className = 'kn ' + (e.team === ME.team ? 'al' : 'en'); const ic = document.createElement('i'); ic.className = 'agi'; ic.innerHTML = AG[e.agent].ic; ic.style.setProperty('--c', hex(AG[e.agent].col)); const b = document.createElement('b'); b.textContent = e.name; if (rev) s.append(b, ic); else s.append(ic, b); return s; };
  const mid = document.createElement('span'); mid.className = 'kw'; mid.innerHTML = wIcon(w) + (hd ? `<em class="hs">${I.head}</em>` : '');
  d.append(who(a), mid, who(v, true)); const f = $('feed'); f.prepend(d); while (f.children.length > 6) f.lastChild.remove(); setTimeout(() => d.classList.add('out'), 6200); setTimeout(() => d.remove(), 6600);
}
function updTop() {
  if (!ME) return;
  $('s0').textContent = G.score[ME.team]; $('s1').textContent = G.score[1 - ME.team];
  for (const side of [0, 1]) {
    const el = $(side ? 'tp1' : 'tp0'); const team = side ? 1 - ME.team : ME.team; el.replaceChildren();
    for (const e of G.ents) { if (!e || e.team !== team) continue; const i = document.createElement('i'); i.innerHTML = AG[e.agent].ic; i.style.setProperty('--c', hex(AG[e.agent].col)); if (!e.alive) i.className = 'dead'; i.title = e.name; el.append(i); }
  }
}
function showBoard(on) {
  $('board').hidden = !on; if (!on || !G) return;
  const tb = $('bT'); tb.replaceChildren();
  const list = G.ents.filter(Boolean).sort((a, b) => (a.team === ME.team ? 0 : 1) - (b.team === ME.team ? 0 : 1) || b.kills - a.kills);
  for (const e of list) { const tr = document.createElement('tr'); tr.className = (e.team === ME.team ? 'al' : 'en') + (e === ME ? ' mine' : ''); [AG[e.agent].ic, e.name + (!e.uid || e.ctrl === 'bot' ? ' (봇)' : ''), AG[e.agent].n, e.kills, e.deaths, e.dmg].forEach((v, i) => { const td = document.createElement('td'); if (i === 0) { td.innerHTML = `<i class="agi" style="--c:${hex(AG[e.agent].col)}">${v}</i>`; } else td.textContent = v; tr.append(td); }); tb.append(tr); }
}
function onRespawn() { $('dead').hidden = true; ads = false; VM.setAgent(ME.agent); VM.key = ''; VM.setGun(ME.cur); sfx('equip'); }
function toggleLoadout(force) {
  const lo = $('lo'); const on = force ?? lo.hidden; lo.hidden = !on;
  if (on) { wpnButtons($('loW'), S.w, pickPrimary); if (document.pointerLockElement) document.exitPointerLock(); }
  else if (G && !TOUCH && !G.over) lockMouse();
}
$('bLoClose').onclick = () => toggleLoadout(false);

/* 미니맵 */
const mm = $('mini'), mg = mm.getContext('2d'); let mmBase = null;
function drawMiniBase() {
  const S2 = mm.width = mm.height = TOUCH ? 120 : 176; mmBase = document.createElement('canvas'); mmBase.width = mmBase.height = S2; const g = mmBase.getContext('2d');
  const sc = S2 / (AX * 2 + 4); g.fillStyle = 'rgba(16,20,36,.82)'; g.fillRect(0, 0, S2, S2);
  g.save(); g.translate(S2 / 2, S2 / 2); g.scale(sc, sc); g.fillStyle = 'rgba(160,175,200,.25)'; g.fillRect(-AX, -AZ, AX * 2, AZ * 2);
  for (const b of BOX) { if (b.c === 'outer' || b.dyn || b.y0 > 0.5) continue; g.fillStyle = b.y1 > 2 ? '#dfe6f2' : b.y1 > 1.3 ? '#a9b4c8' : '#7c879c'; g.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); }
  g.restore();
}
function drawMini() {
  if (!mmBase || !ME) return; const S2 = mm.width; const sc = S2 / (AX * 2 + 4);
  mg.clearRect(0, 0, S2, S2); mg.drawImage(mmBase, 0, 0); mg.save(); mg.translate(S2 / 2, S2 / 2); mg.scale(sc, sc);
  if (isBomb() && G.R) { for (const k of ['A', 'B']) { const st = siteOf(k); mg.strokeStyle = 'rgba(255,214,90,.8)'; mg.lineWidth = 0.4; mg.beginPath(); mg.arc(st.x, st.z, SITE_R, 0, 7); mg.stroke(); mg.fillStyle = 'rgba(255,214,90,.95)'; mg.font = '900 5px sans-serif'; mg.textAlign = 'center'; mg.textBaseline = 'middle'; mg.fillText(k, st.x, st.z); }
    const B = G.R, sp = B.planted || B.dropped || (B.carrier >= 0 && ME.team === B.atk && G.ents[B.carrier] ? G.ents[B.carrier].pos : null); if (sp && (B.planted || ME.team === B.atk)) { mg.fillStyle = B.planted ? '#ff3050' : '#ffb0b8'; mg.fillRect(sp.x - 0.9, sp.z - 0.9, 1.8, 1.8); } }
  for (const z of ZONES) {
    if (z.k === 'smoke') { mg.fillStyle = 'rgba(180,150,255,.5)'; mg.beginPath(); mg.arc(z.s.x, z.s.z, z.s.r, 0, 7); mg.fill(); }
    if (z.k === 'grav') { mg.strokeStyle = '#8fff8f'; mg.lineWidth = 0.6; mg.beginPath(); mg.arc(z.p.x, z.p.z, 8, 0, 7); mg.stroke(); }
    if (z.k === 'warp') { mg.fillStyle = 'rgba(140,110,255,.3)'; mg.beginPath(); mg.arc(z.p.x, z.p.z, 5, 0, 7); mg.fill(); }
    if (z.k === 'stair') { mg.fillStyle = '#ffb8e8'; mg.fillRect(z.b.x0, z.b.z0, z.b.x1 - z.b.x0, z.b.z1 - z.b.z0); }
    if (z.k === 'mine' && z.team === ME.team) { mg.fillStyle = '#ffd21f'; mg.fillRect(z.p.x - 0.6, z.p.z - 0.6, 1.2, 1.2); }
  }
  for (const p of PINGS) { mg.fillStyle = p.en ? '#ff4655' : '#ffd447'; mg.beginPath(); mg.arc(p.x, p.z, 1.4 + Math.sin(now() * 8) * 0.4, 0, 7); mg.fill(); }
  for (const e of G.ents) {
    if (!e || !e.alive) continue; const ally = e.team === ME.team;
    if (!ally && !(e.seenT > now() || e.reveal > 0)) continue;
    mg.save(); mg.translate(e.pos.x, e.pos.z); mg.rotate(-e.ry);
    if (e === ME) { mg.fillStyle = 'rgba(255,224,102,.15)'; mg.beginPath(); mg.moveTo(0, 0); mg.arc(0, 0, 12, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); mg.fill(); }
    mg.fillStyle = e === ME ? '#ffe066' : ally ? '#4fb0ff' : '#ff4655'; mg.beginPath(); mg.moveTo(0, -1.9); mg.lineTo(1.2, 1); mg.lineTo(-1.2, 1); mg.closePath(); mg.fill();
    mg.restore();
  }
  if (guide) { mg.fillStyle = '#fff'; mg.beginPath(); mg.arc(guide.pos.x, guide.pos.z, 1, 0, 7); mg.fill(); }
  mg.restore();
}
function updSight() {
  const allies = G.ents.filter(e => e && e.alive && e.team === ME.team);
  for (const o of G.ents) {
    if (!o || !o.alive || o.team === ME.team) continue;
    for (const a of allies) { if (a.blind > 0) continue; if (a.pos.distanceTo(o.pos) < 50 && los(eyeOf(a, V3()), { x: o.pos.x, y: o.pos.y + 1.2, z: o.pos.z })) { o.seenT = now() + 0.6; break; } }
    if (now() - o.shotT < 0.3 && o.pos.distanceTo(ME.pos) < 35) o.seenT = Math.max(o.seenT, now() + 0.5);
  }
}
function abilityHUD() {
  const A = AG[ME.agent];
  const set = (id, cd, max) => { const el = $(id); const r = cd > 0 ? clamp(cd / max, 0, 1) : 0; el.style.setProperty('--cd', (r * 360) + 'deg'); el.classList.toggle('cool', cd > 0); el.querySelector('em').textContent = cd > 0 ? Math.ceil(cd) : ''; };
  set('aQ', ME.cdQ, A.q.cd); set('aE', ME.cdE, A.e.cd);
  const x = $('aX'); x.style.setProperty('--u', ME.ult + '%'); x.classList.toggle('ready', ME.ult >= 100); x.querySelector('em').textContent = ME.ult >= 100 ? '' : Math.floor(ME.ult) + '%';
  if (ME.ult >= 100 && !ME.ultReady) { ME.ultReady = true; center('궁극기 준비 완료! (X)', '#ffd447'); sfx('ult', 0.5); } if (ME.ult < 100) ME.ultReady = false;
  for (const k of ['q', 'e', 'x']) {
    const el = $('a' + k.toUpperCase()); if (el._a !== ME.agent) { el._a = ME.agent; el.querySelector('span').innerHTML = A[k].ic; el.title = `${A[k].n} — ${A[k].d}`; el.querySelector('u').textContent = A[k].n; }
    el.classList.toggle('act', !!(guide && guide.k === k));
    const b = $('m' + k.toUpperCase()); if (b) { if (b._a !== ME.agent) { b._a = ME.agent; b.querySelector('span').innerHTML = A[k].ic; } b.classList.toggle('cool', !canSkill(ME, k) && !(guide && guide.k === k)); b.classList.toggle('ready', k === 'x' && ME.ult >= 100); }
  }
  const st = []; if (ME.slowT > 0) st.push('느려짐'); if (ME.rootT > 0) st.push('얼음'); if (ME.boostT > 0) st.push('가속'); if (ME.shieldT > 0) st.push('방패'); if (ME.overT > 0) st.push('오버클럭'); if (ME.lsT > 0) st.push('흡혈'); if (ME.typhT > 0) st.push('태풍'); if (ME.rageT > 0) st.push('폭주'); if (ME.coffinT > 0) st.push('얼음 관'); if (ME.dark > 0) st.push('시야 차단'); if (ME.warpT > 0) st.push('시간 왜곡'); if (ME.blind > 0) st.push('섬광'); if (ME.cloakT > 0) st.push('투명'); if (ME.huntT > 0) st.push('유령 사냥'); if (ME.resoT > 0) st.push('공명'); if (ME.dazeT > 0) st.push('어지러움');
  const s = st.join(' · '); if ($('stat').textContent !== s) $('stat').textContent = s;
}

/* ───────── 폭탄전 (라운드제) ───────── */
const BOMB_SC = 1; // 폭탄전은 전용 큰 맵(공사장)에서 // 폭탄전은 맵을 넓게
const BOMB = { WIN: 7, BUY: 15, ROUND: 110, SPIKE: 40, PLANT: 3.5, DEFUSE: 6, HALF: 6, START: 800, MAXC: 9000 };
const SHOP = [['smg', 1600], ['shotgun', 1850], ['dmr', 2500], ['rifle', 2900], ['lmg', 3200], ['sniper', 4700], ['revolver', 800], ['a25', 400], ['a50', 1000]];
const SHOPN = { a25: '가벼운 방어구 (+25)', a50: '무거운 방어구 (+50)' };
const isBomb = () => G && G.rule === 'bomb';
const isRange = () => G && G.rule === 'range';
// 사이트: 수비 팀이 1(오른쪽)일 때 기준, 0이면 원점 대칭
const SITES = { harbor: { A: [17.5, 17.5], B: [19.5, -13] }, yard: { A: [30, 26], B: [30, -27] } };
function siteOf(k) { const B = G.R; const d = B ? 1 - B.atk : 1; const SS = SITES[MAP_ID] || { A: [16, 15], B: [16, -15] }; const p = SS[k]; const x = siteAt(p[0], p[1]); return d === 1 || SIDE_SPAWN() ? x : { x: -x.x, z: -x.z }; }
// 비대칭 큰 맵: 사이트는 항상 오른쪽, 대신 공격·수비에 따라 스폰 위치를 바꿈
const SIDE_SPAWN = () => MAP_ID === 'yard' && isBomb();
function spawnSide(e) { return SIDE_SPAWN() && G.R ? (e.team === G.R.atk ? 0 : 1) : e.team; }
// 넓힌 맵에서 사이트 위치: 가장 가까운 엄폐물 묶음과 같이 이동한 것처럼 그냥 배율 적용 후 빈 자리로
const siteAt = (x, z) => ({ x: x * MSC, z: z * MSC });
const SITE_R = 4.2;
function inSite(p) { for (const k of ['A', 'B']) { const s = siteOf(k); if (Math.hypot(p.x - s.x, p.z - s.z) < SITE_R) return k; } return null; }
let siteMeshes = [], spikeMesh = null;
function siteTex(ch) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.strokeStyle = 'rgba(255,214,90,.9)'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,214,90,.85)'; g.font = '900 150px "Black Han Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 128, 136); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function drawSites() {
  for (const m of siteMeshes) scene.remove(m); siteMeshes = [];
  if (!isBomb()) return;
  for (const k of ['A', 'B']) { const s = siteOf(k); const m = new THREE.Mesh(new THREE.PlaneGeometry(SITE_R * 2, SITE_R * 2), new THREE.MeshBasicMaterial({ map: siteTex(k), transparent: true, depthWrite: false, opacity: 0.75 })); m.rotation.x = -Math.PI / 2; m.position.set(s.x, 0.03, s.z); scene.add(m); siteMeshes.push(m); }
}
function spikeObj() {
  if (spikeMesh) return spikeMesh; const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.32, 8), new THREE.MeshStandardMaterial({ color: 0x2a2e36, metalness: 0.6, roughness: 0.4 })); body.position.y = 0.16; g.add(body);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8), new THREE.MeshBasicMaterial({ color: 0xff3050 })); core.position.y = 0.21; g.add(core);
  const lt = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff3050, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); lt.position.y = 0.45; lt.scale.setScalar(0.8); g.add(lt);
  g.userData = { core, lt }; spikeMesh = g; return g;
}
function credits(s) { return G.cr ? G.cr[s] || 0 : 0; }
function addCr(s, n) { if (G.cr) G.cr[s] = clamp((G.cr[s] || 0) + n, 0, BOMB.MAXC); }
// 이벤트 처리 (모든 사람이 같은 순서로 받음)
function bombEvent(ev) {
  const B = G.R;
  if (ev.k === 'rs') { // 라운드 시작
    const half = ev.n === BOMB.HALF + 1;
    const prev = G.R; G.R = { n: ev.n, atk: ev.atk, carrier: ev.sp, dropped: null, planted: null, t0: ev.t, phase: 'buy', over: false };
    if (ev.n === 1 || half) for (let s = 0; s < 6; s++) G.cr[s] = BOMB.START;
    for (const e of G.ents) { if (!e) continue;
      const keep = prev && !half && e.alive; if (!keep) { e.prim = 'pistol'; e.sec = 'pistol'; }
      if (local(e)) { spawnAt(e); e.cdQ = 0; e.cdE = 0; if (e === ME) onRespawn(); } else { e.alive = true; e.hp = HP; if (e.C) e.C.revive(); }
      e.act = null;
    }
    drawSites(); clearZones(); if (spikeMesh) scene.remove(spikeMesh);
    const atkMe = ME.team === ev.atk; updTop();
    center(`${ev.n}라운드 · ${atkMe ? '공격 — 폭탄을 설치해!' : '수비 — 사이트를 지켜!'}`, atkMe ? '#ff8a94' : '#7fd0ff');
    if (half) setTimeout(() => center('공수 교대!', '#ffd447'), 1600);
    if (!TOUCH) toast('B 상점 · F 꾹 눌러서 설치/해체', 3000);
    $('dead').hidden = true; sfx('go', 0.6);
  } else if (ev.k === 'by') {
    const e = G.ents[ev.s]; if (!e || !B) return; const it = SHOP.find(x => x[0] === ev.it); if (!it || credits(ev.s) < it[1]) return;
    addCr(ev.s, -it[1]);
    if (ev.it === 'a25' || ev.it === 'a50') { e.armor = Math.max(e.armor, ev.it === 'a50' ? 50 : 25); }
    else if (W[ev.it].slot === 2) { e.sec = ev.it; e.ammo[ev.it] = W[ev.it].mag; if (local(e)) swap(e, ev.it, true); }
    else { e.prim = ev.it; e.ammo[ev.it] = W[ev.it].mag; if (local(e)) swap(e, ev.it, true); }
    if (e === ME) { sfx('equip'); buyMenu(true); }
  } else if (ev.k === 'sp') { // 폭탄 줍기
    if (!B || B.planted || B.carrier >= 0) return; B.carrier = ev.s; B.dropped = null; if (spikeMesh) scene.remove(spikeMesh);
    if (G.ents[ev.s] === ME) center('폭탄을 주웠어!', '#ff8a94');
  } else if (ev.k === 'pl') {
    if (!B || B.planted) return; B.planted = { x: ev.x, y: ev.y, z: ev.z, t: ev.t, site: ev.site }; B.carrier = -1; B.dropped = null; addCr(ev.s, 300);
    const m = spikeObj(); m.position.set(ev.x, ev.y, ev.z); scene.add(m);
    center(`폭탄 설치됨 — ${ev.site} 사이트`, '#ff5060'); sfx('ult', 0.8);
  } else if (ev.k === 'df') {
    if (!B || !B.planted) return; B.planted.defused = true; center('폭탄 해체!', '#7fd0ff'); sfx('heal', 0.9);
  } else if (ev.k === 're') { // 라운드 끝
    if (!B || B.over) return; B.over = true; B.phase = 'end'; B.endT = now(); G.score[ev.w]++;
    for (let s = 0; s < 6; s++) if (G.ents[s]) addCr(s, G.ents[s].team === ev.w ? 3000 : 1900);
    if (ev.why === 'boom' && B.planted) { const p = V3(B.planted.x, B.planted.y + 0.5, B.planted.z); glow(p, 0xff6030, 30, 1.2); ring(p, 1, 16, 0xff6030, 1.2); parts(p, 0xffa040, 40, 12, 0.12, 1); sfx('boom', 1); shake = Math.max(shake, 1); for (const e of G.ents) if (e && local(e) && e.alive && e.pos.distanceTo(p) < 14) { e.alive = false; e.hp = 0; if (e.C) e.C.kill(e.pos.clone().sub(p)); } }
    if (spikeMesh && ev.why !== 'boom') {} else if (spikeMesh) setTimeout(() => spikeMesh && scene.remove(spikeMesh), 600);
    const win = ev.w === ME.team; const why = { elim: '전멸', time: '시간 종료', boom: '폭탄 폭발', defuse: '폭탄 해체' }[ev.why] || '';
    center(`${win ? '라운드 승리' : '라운드 패배'} · ${why}`, win ? '#ffd447' : '#ff7080'); sfx(win ? 'wipe' : 'lose1', 0.8); updTop();
  }
}
function buyMenu(refresh) {
  const el = $('buy'); if (!refresh) el.hidden = !el.hidden; if (el.hidden) { if (!refresh && G && !TOUCH && !G.over) lockMouse(); return; }
  $('pause').hidden = true;
  if (document.pointerLockElement) document.exitPointerLock();
  const me = ME.slot; $('buyCr').textContent = credits(me);
  const list = $('buyL'); list.replaceChildren();
  for (const [k, p] of SHOP) {
    const b = document.createElement('button'); const own = k === ME.prim || k === ME.sec || (k === 'a25' && ME.armor >= 25) || (k === 'a50' && ME.armor >= 50);
    b.className = (own ? 'own' : '') + (credits(me) < p && !own ? ' no' : '');
    b.innerHTML = `<span class="ic">${W[k] ? W[k].ic : I.shield}</span><b>${W[k] ? W[k].n : SHOPN[k]}</b><em>${p}</em>`;
    b.onclick = () => { if (!canBuy()) return toast('상점은 라운드 시작 전에만 열려', 1200); if (own) return; if (credits(me) < p) return toast('돈이 모자라', 900); emit({ k: 'by', s: me, it: k }); };
    list.append(b);
  }
}
function specTarget() { if (!ME || ME.alive) return null; if (G._spec && G._spec.alive && G._spec.team === ME.team) return G._spec; G._spec = G.ents.find(o => o && o !== ME && o.alive && o.team === ME.team) || null; return G._spec; }
const canBuy = () => isBomb() && G.R && G.R.phase === 'buy' && ME && ME.alive;
// 설치 / 해체 (로컬 엔티티)
function actTick(e, dt, want) {
  const B = G.R; if (!B || B.phase !== 'live' || !e.alive) { e.act = null; return; }
  let kind = null;
  if (want) {
    if (e.team === B.atk && B.carrier === e.slot && !B.planted && e.onG && inSite(e.pos)) kind = 'plant';
    else if (e.team !== B.atk && B.planted && !B.planted.defused && Math.hypot(e.pos.x - B.planted.x, e.pos.z - B.planted.z) < 1.6) kind = 'defuse';
  }
  if (!kind) { e.act = null; return; }
  if (!e.act || e.act.k !== kind) { e.act = { k: kind, t: 0 }; if (e === ME) sfx('click'); }
  e.act.t += dt; e.vel.x = e.vel.z = 0;
  const need = kind === 'plant' ? BOMB.PLANT : BOMB.DEFUSE;
  if (e.act.t >= need) { e.act = null; if (kind === 'plant') emit({ k: 'pl', s: e.slot, ...xyz(e.pos), site: inSite(e.pos), t: Math.round(clock()) }); else emit({ k: 'df', s: e.slot }); }
}
// 폭탄 떨어뜨림/줍기 (로컬)
// 설치·해체 소리: 근처 모두에게 들림 (상대 해체 소리 듣고 견제 가능)
function actSounds() {
  const B = G.R; const tn = now();
  for (const o of G.ents) {
    if (!o) continue; const acting = o.alive && (o.act || (o.ctrl === 'remote' && (o.fx & 4096)));
    if (!acting) { o._acting = false; continue; }
    const kind = o.act ? o.act.k : (o.team === B.atk ? 'plant' : 'defuse'); const loud = o === ME ? 0.7 : 1.25;
    if (!o._acting) { o._acting = true; o._asT = tn; at(o.pos, () => sfx(kind === 'plant' ? 'plantS' : 'defS', loud), 0.5);
      if (o !== ME && kind === 'defuse' && ME.team === B.atk) center('적이 폭탄 해체 중!', '#ff6b78'); else if (o !== ME && kind === 'plant' && ME.team !== B.atk) center('적이 폭탄 설치 중!', '#ff6b78'); }
    const iv = kind === 'plant' ? 0.22 : 0.3; if (tn - o._asT > iv) { o._asT = tn; at(o.pos, () => sfx(kind === 'plant' ? 'plantK' : 'defK', loud), 0.45); }
  }
}
function spikeTick() {
  const B = G.R; if (!B || B.planted) return;
  const c = B.carrier >= 0 ? G.ents[B.carrier] : null;
  if (c && !c.alive) { B.carrier = -1; B.dropped = { x: c.pos.x, y: c.pos.y, z: c.pos.z }; const m = spikeObj(); m.position.set(c.pos.x, c.pos.y, c.pos.z); scene.add(m); if (ME.team === B.atk) center('폭탄이 떨어졌어!', '#ff8a94'); }
  if (B.dropped) for (const e of G.ents) { if (!e || !local(e) || !e.alive || e.team !== B.atk) continue; if (Math.hypot(e.pos.x - B.dropped.x, e.pos.z - B.dropped.z) < 1.3) { B.dropped = null; emit({ k: 'sp', s: e.slot }); break; } }
}
// 방장: 라운드 진행·승패 판정
function roundHost() {
  const t = clock(); const B = G.R;
  if (!B) { if (t >= G.start) emit({ k: 'rs', n: 1, atk: 0, sp: pickCarrier(0), t }); return; }
  if (B.phase === 'end') { if (!B.next && now() - B.endT > 4.5) { B.next = true; const w0 = G.score[0], w1 = G.score[1]; if (w0 >= BOMB.WIN || w1 >= BOMB.WIN) emit({ k: 'e', s0: w0, s1: w1 }); else { const n = B.n + 1; const atk = n > BOMB.HALF ? 1 : 0; emit({ k: 'rs', n, atk, sp: pickCarrier(atk), t: clock() }); } } return; }
  if (B.over) return;
  const el = (t - B.t0) / 1000; const atkAlive = G.ents.filter(e => e && e.team === B.atk && e.alive).length, defAlive = G.ents.filter(e => e && e.team !== B.atk && e.alive).length;
  const end = (w, why) => emit({ k: 're', w, why, n: B.n });
  if (B.phase !== 'live') return;
  if (B.planted) {
    if (B.planted.defused) return end(1 - B.atk, 'defuse');
    if ((t - B.planted.t) / 1000 >= BOMB.SPIKE) return end(B.atk, 'boom');
    if (defAlive === 0) return end(B.atk, 'elim');
  } else {
    if (atkAlive === 0) return end(1 - B.atk, 'elim');
    if (defAlive === 0) return end(B.atk, 'elim');
    if (el - BOMB.BUY >= BOMB.ROUND) return end(1 - B.atk, 'time');
  }
}
function pickCarrier(atk) { const c = G.ents.filter(e => e && e.team === atk); return c.length ? c[Math.random() * c.length | 0].slot : -1; }
function botBuy() { // 방장이 봇 대신 사기
  if (!G.R || G.R.phase !== 'buy' || G.R.botBought) return; G.R.botBought = true;
  for (const e of G.ents) { if (!e || e.ctrl !== 'bot') continue; let c = credits(e.slot);
    const want = c >= 3900 ? ['rifle', 'lmg', 'dmr', 'sniper'][Math.random() * 4 | 0] : c >= 2900 ? 'rifle' : c >= 1600 ? (Math.random() < 0.5 ? 'smg' : 'shotgun') : c >= 800 ? 'revolver' : null;
    if (want && e.prim !== want && W[want].slot === 1 && e.prim === 'pistol') { emit({ k: 'by', s: e.slot, it: want }); c -= SHOP.find(x => x[0] === want)[1]; }
    else if (want === 'revolver' && e.sec === 'pistol') { emit({ k: 'by', s: e.slot, it: want }); c -= 800; }
    if (c >= 1000) emit({ k: 'by', s: e.slot, it: 'a50' }); else if (c >= 400) emit({ k: 'by', s: e.slot, it: 'a25' });
  }
}
// 매 프레임: 단계·시간·HUD
function roundStep(dt) {
  const B = G.R; const t = clock(); const amHost = !G.net || G.host === ME.slot;
  if (amHost && !G.over) roundHost();
  if (!B) { G.live = false; return; }
  const el = (t - B.t0) / 1000;
  if (B.phase === 'buy' && el >= BOMB.BUY) { B.phase = 'live'; $('buy').hidden = true; center('시작!', '#fff'); sfx('go'); }
  G.live = B.phase === 'live'; G.started = true;
  if (B.phase === 'buy' && amHost) botBuy();
  if (B.phase === 'live') spikeTick();
  actSounds();
  // 시간 표시
  let left, red = false;
  if (B.phase === 'buy') left = BOMB.BUY - el; else if (B.planted && !B.over) { left = BOMB.SPIKE - (t - B.planted.t) / 1000; red = true; } else if (B.phase === 'live') left = BOMB.ROUND - (el - BOMB.BUY); else left = 0;
  left = Math.max(0, left); $('tm').textContent = B.phase === 'buy' ? `구매 ${Math.ceil(left)}` : `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
  $('tm').classList.toggle('low', red || (B.phase === 'live' && left < 20));
  // 폭탄 소리·빛
  if (B.planted && !B.over && spikeMesh) { const k = 1 - left / BOMB.SPIKE; const iv = lerp(1.0, 0.12, k * k); B.beep = (B.beep || 0) - dt; const u = spikeMesh.userData; u.lt.scale.setScalar(0.6 + Math.max(0, B.beep / iv) * 1.2); if (B.beep <= 0) { B.beep = iv; at(V3(B.planted.x, B.planted.y, B.planted.z), () => sfx('beep', 0.6), 0.2); } }
  if (B.dropped && spikeMesh) spikeMesh.rotation.y += dt * 2;
  // 내 설치/해체
  if (ME.alive && B.phase === 'live') actTick(ME, dt, !!(K.KeyF || TT.act));
  const a = ME.act; $('actBar').hidden = !a; if (a) { $('actT').textContent = a.k === 'plant' ? '폭탄 설치 중…' : '폭탄 해체 중…'; $('actI').style.width = (a.t / (a.k === 'plant' ? BOMB.PLANT : BOMB.DEFUSE) * 100) + '%'; }
  let hint = '';
  if (ME.alive && B.phase === 'live') { if (B.carrier === ME.slot && !B.planted) hint = inSite(ME.pos) ? 'F 꾹 눌러서 폭탄 설치' : '폭탄 소지 중 — A·B 사이트로'; else if (ME.team !== B.atk && B.planted && Math.hypot(ME.pos.x - B.planted.x, ME.pos.z - B.planted.z) < 1.6) hint = 'F 꾹 눌러서 해체'; }
  if (B.phase === 'buy') hint = `상점 B · 돈 ${credits(ME.slot)}`;
  if ($('bombHint').textContent !== hint) $('bombHint').textContent = hint; $('bombHint').hidden = !hint || !!ME.act;
  if ($('mAct')) $('mAct').hidden = !(TOUCH && hint && B.phase === 'live');
  // 구매 단계엔 스폰 밖으로 못 나감
  if (B.phase === 'buy') for (const e of G.ents) if (e && local(e)) { const sx = SPAWN[spawnSide(e)][0][0]; if (sx > 0) e.pos.x = Math.max(e.pos.x, AX - 6); else e.pos.x = Math.min(e.pos.x, -AX + 6); }
}
// 봇: 폭탄전 목표 지점
function bombDest(e) {
  const B = G.R; if (!B || B.phase !== 'live') return null;
  if (!e.bSite || e.bRound !== B.n) { e.bRound = B.n; e.bSite = G.R.siteGo || (G.R.siteGo = Math.random() < 0.5 ? 'A' : 'B'); if (e.team !== B.atk) e.bSite = e.slot % 2 ? 'A' : 'B'; }
  if (B.planted) { const p = V3(B.planted.x, 0, B.planted.z); return e.team === B.atk ? p.add(V3(rnd(-4, 4), 0, rnd(-4, 4))) : p; }
  if (e.team === B.atk) { if (B.dropped) return V3(B.dropped.x, 0, B.dropped.z); const s = siteOf(e.bSite); return B.carrier === e.slot ? V3(s.x + rnd(-1, 1), 0, s.z + rnd(-1, 1)) : V3(s.x + rnd(-4, 4), 0, s.z + rnd(-4, 4)); }
  const s = siteOf(e.bSite); return V3(s.x + rnd(-5, 5), 0, s.z + rnd(-5, 5));
}
function botAct(e, dt) { // 봇 설치/해체: 적이 안 보이고 목표 위에 있으면
  const B = G.R; if (!B || B.phase !== 'live') return;
  const want = !(e.brain && e.brain.tgt) && ((B.carrier === e.slot && !B.planted && inSite(e.pos)) || (e.team !== B.atk && B.planted && Math.hypot(e.pos.x - B.planted.x, e.pos.z - B.planted.z) < 1.5));
  actTick(e, dt, want); return !!e.act;
}

/* ───────── 경기 시작/진행 ───────── */
async function startMatch(cfg) {
  if (G) cleanupMatch();
  showScreen(null); $('loading').hidden = false;
  const mapId = cfg.rule === 'bomb' ? 'yard' : cfg.map && MAPS[cfg.map] ? cfg.map : 'plaza';
  const msc = cfg.rule === 'bomb' ? BOMB_SC : 1;
  if (mapId !== MAP_ID || msc !== MSC) { loadMap(mapId, msc); buildWorld(scene, Q); }
  try { await preload([S.ag, ...cfg.slots.filter(Boolean).map(s => s.a || 'wind')]); } catch (e) { console.warn(e); }
  $('loading').hidden = true;
  for (const m of siteMeshes) scene.remove(m); siteMeshes = []; if (spikeMesh) scene.remove(spikeMesh);
  G = { rule: cfg.rule === 'bomb' ? 'bomb' : cfg.rule === 'range' ? 'range' : 'tdm', rs: { sh: 0, hit: 0, hs: 0 }, cr: [0, 0, 0, 0, 0, 0], R: null, mode: cfg.mode, lvl: cfg.lvl || 'normal', ents: [], score: [0, 0], start: cfg.start, net: !!cfg.net, mid: cfg.mid, over: false, live: false, started: false, host: -1, pres: {}, sendT: 0, hcT: 0, sightT: 0, mmT: 0, firstBlood: false };
  ME = null;
  for (let s = 0; s < 6; s++) G.ents[s] = cfg.slots[s] ? newEnt(s, cfg.slots[s]) : null;
  ME = G.ents[cfg.mySlot];
  ME.ctrl = 'me'; ME.agent = S.ag; ME.prim = S.w; ME.ammo[S.w] = W[S.w].mag; buildModel(ME); spawnAt(ME); if (ME.C) ME.C.root.visible = false;
  if (!G.net) for (const e of G.ents) if (e && e !== ME) e.ctrl = 'bot';
  for (const e of G.ents) if (e && e.C) e.C.setOutline(enemyOf(e, ME), false);
  $('hud').hidden = false; document.body.classList.add('playing');
  $('mob').hidden = !TOUCH; $('dead').hidden = true; $('feed').replaceChildren(); $('lo').hidden = true;
  $('goal').textContent = `${MAPS[mapId].n} · ${G.rule === 'bomb' ? `폭탄전 ${BOMB.WIN}선승` : `먼저 ${WIN_K}킬`} · ${cfg.mode === 'friendly' ? '친선전' : '빠른 대전'}`; $('buy').hidden = true; $('actBar').hidden = true; $('bombHint').hidden = true;
  if (G.rule === 'bomb') for (const e of G.ents) if (e) { e.prim = 'pistol'; e.sec = 'pistol'; if (local(e)) spawnAt(e); }
  center(MAPS[mapId].n, '#fff');
  VM.setAgent(ME.agent); VM.key = ''; VM.setGun(ME.cur); ads = false; fireHeld = false; punchX = punchY = 0; multi = { n: 0, t: 0 };
  clearZones(); updTop(); drawMiniBase();
  if (!TOUCH) $('lockHint').hidden = false;
  if (TOUCH && window.oaLand && !startMatch._land) { startMatch._land = 1; try { oaLand({ playing: () => !!G && !G.over, pause: () => {} }); } catch (e) {} }
  wakeLock(true);
}
function cleanupMatch() {
  if (!G) return;
  for (const m of siteMeshes) scene.remove(m); siteMeshes = []; if (spikeMesh) scene.remove(spikeMesh); $('buy').hidden = true;
  for (const e of G.ents) if (e && e.C) { scene.remove(e.C.root); if (e.C._fl) scene.remove(e.C._fl); }
  clearZones(); if (G.net && net._m && net._m.id === G.mid) net.leaveMatch();
  G = null; ME = null; ads = false;
}
function hostCheck() {
  if (!G.net) return;
  const t = clock(); let host = -1;
  for (let s = 0; s < 6; s++) { const e = G.ents[s]; if (e && e.uid && G.pres[s]) { host = s; break; } }
  G.host = host; const iAmHost = host === ME.slot;
  for (const e of G.ents) {
    if (!e || e === ME) continue;
    const human = e.uid && (G.pres[e.slot] || t < G.start + 4000);
    const want = human ? 'remote' : iAmHost ? 'bot' : 'remote';
    if (want !== e.ctrl) {
      if (want === 'bot') { e.brain = null; e.snaps.length = 0; if (!e.alive) e.respT = RESPAWN; }
      if (want === 'remote') { e.snaps.length = 0; e.has = false; }
      e.ctrl = want;
    }
  }
}
let wl = null; async function wakeLock(on) { try { if (on && navigator.wakeLock && !wl) wl = await navigator.wakeLock.request('screen'); if (!on && wl) { wl.release(); wl = null; } } catch (e) {} }

function step(dt) {
  if (!(dt > 0)) return; if (dt > 0.1) dt = 0.1;
  if (G) for (const o of G.ents) if (o) { if (isFinite(o.pos.x) && isFinite(o.pos.y) && isFinite(o.pos.z)) { (o._okP || (o._okP = o.pos.clone())).copy(o.pos); } else { if (o._okP) o.pos.copy(o._okP); else spawnAt(o); o.vel.set(0, 0, 0); } if (!isFinite(o.ry)) o.ry = 0; if (!isFinite(o.rx)) o.rx = 0; } // 혹시 깨진 위치는 마지막 정상 위치로
  hurtTick(dt);
  if (isRange() && ME) { ME.cdQ = Math.min(ME.cdQ, 1.5); ME.cdE = Math.min(ME.cdE, 1.5); ME.ult = 100; G._rsT = (G._rsT || 0) - dt; if (G._rsT <= 0) { G._rsT = 0.4; const r = G.rs; $('goal').textContent = `사격장 · 처치 ${ME.kills} · 명중 ${r.sh ? Math.round(r.hit / r.sh * 100) : 0}% · 헤드샷 ${r.hit ? Math.round(r.hs / r.hit * 100) : 0}% · B 무기 바꾸기`; $('tm').textContent = '연습'; } }
  if (!G) return;
  const t = clock(); const pre = (G.start - t) / 1000; const cd = $('cd');
  let left = 1;
  if (isBomb()) {
    if (pre > 0) { const n = Math.ceil(pre); cd.textContent = n <= 3 ? n : ''; if (n <= 3 && n !== step._n) { sfx('tick'); step._n = n; } if (n > 3) $('center').textContent = '폭탄전 · 4라운드 먼저 이기면 승리'; }
    else if (cd.textContent && cd.textContent !== 'GO!') cd.textContent = '';
    roundStep(dt);
  } else {
    if (pre > 0) { const n = Math.ceil(pre); cd.textContent = n <= 3 ? n : ''; if (n <= 3 && n !== step._n) { sfx('tick'); step._n = n; } if (n > 3) $('center').textContent = '곧 시작해! 스킬 Q·E·X · 핑 Z · 무기 B'; G.live = false; }
    else if (!G.over && !G.live) { G.live = true; G.started = true; cd.textContent = 'GO!'; $('center').textContent = ''; sfx('go'); setTimeout(() => { if (cd.textContent === 'GO!') cd.textContent = ''; }, 800); }
    left = isRange() ? MATCH_T : Math.max(0, MATCH_T - Math.max(0, -pre)); $('tm').textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
    $('tm').classList.toggle('low', left < 30);
  }
  G.hcT -= dt; if (G.hcT <= 0) { G.hcT = 0.5; hostCheck(); }
  for (const e of G.ents) {
    if (!e) continue;
    if (e.ctrl === 'me') stepMe(dt); else if (e.ctrl === 'bot') stepBot(e, dt); else stepRemote(e, dt);
    stepEnt(e, dt);
    if (e !== ME && e.alive && e.onG && e.spd > 4.2 && !e.crouch) { e.stepT -= dt; if (e.stepT <= 0) { e.stepT = 0.36; const v = distVol(e.pos, 32) * 0.95; const sk = surfOf(e); at(e.pos, () => sfx(sk, v), 0.08); } }
  }
  stepZones(dt); stepGuide(dt); stepPings(dt); stepTethers(dt);
  const amHost = !G.net || G.host === ME.slot;
  if (!isBomb() && amHost && G.live && !G.over && !G.endSent && (G.score[0] >= WIN_K || G.score[1] >= WIN_K || left <= 0)) { G.endSent = true; emit({ k: 'e', s0: G.score[0], s1: G.score[1] }); }
  if (G.net) {
    G.sendT -= dt;
    if (G.sendT <= 0) {
      G.sendT = 1 / 15; const up = {};
      for (const e of G.ents) { if (!e || !local(e)) continue; const s = stateOf(e); const k = JSON.stringify({ ...s, t: 0 }); if (k !== e.lastSent || now() - e.sentAt > 0.5) { up[e.slot] = s; e.lastSent = k; e.sentAt = now(); } }
      if (Object.keys(up).length) net.sendStates(up);
    }
  }
  G.sightT -= dt; if (G.sightT <= 0) { G.sightT = 0.2; updSight(); updTop(); }
  G.mmT -= dt; if (G.mmT <= 0) { G.mmT = 1 / 12; drawMini(); }
  const hp = Math.max(0, ME.hp); $('hpN').textContent = Math.ceil(hp); $('hpI').style.width = hp + '%'; $('hpBox').classList.toggle('low', hp < 35 && ME.alive);
  $('arN').textContent = ME.armor > 0 ? Math.ceil(ME.armor) : ''; $('arI').style.width = (ME.armor * 2) + '%';
  const w = W[ME.cur]; $('wN').textContent = w.n;
  $('aN').textContent = w.melee || ME.overT > 0 ? '∞' : (ME.rlT > 0 && !w.shell) ? '' : ME.ammo[ME.cur]; $('aM').textContent = w.melee || ME.cur === 'blade' ? '' : '/ ' + w.mag;
  $('aN').classList.toggle('low', !w.melee && ME.ammo[ME.cur] <= Math.ceil(w.mag * 0.25));
  $('rlBar').hidden = !(ME.rlT > 0); if (ME.rlT > 0) $('rlI').style.width = (w.shell ? 100 * ME.ammo[ME.cur] / w.mag : 100 * (1 - ME.rlT / ME.rlMax)) + '%';
  $('w1').classList.toggle('on', ME.cur === ME.prim); $('w2').classList.toggle('on', ME.cur === ME.sec); $('w2').textContent = `2 ${W[ME.sec || 'pistol'].n}`; $('w3').classList.toggle('on', ME.cur === 'knife'); $('w1').textContent = `1 ${W[ME.prim].n}`;
  abilityHUD();
  if (!ME.alive && !G.over && !(isBomb() && G.R && G.R.over)) { if ($('dead').hidden) { $('dead').hidden = false; $('dead').classList.toggle('bomb', isBomb()); if (!isBomb()) wpnButtons($('dW'), S.w, pickPrimary); }
    if (isBomb()) { const sp = specTarget(); $('dTm').textContent = sp ? `관전 중 · ${sp.name}` : '팀 전멸'; } else $('dTm').textContent = Math.max(1, Math.ceil(ME.respT)); }
  adsK = lerp(adsK, ads && ME.alive ? 1 : 0, Math.min(1, dt * 18));
  const scoped = w.scope && adsK > 0.85; $('scope').style.display = scoped ? 'block' : 'none';
  fovPunch = Math.max(0, fovPunch - dt * 14);
  const tf = S.fov / lerp(1, w.zoom, adsK) - fovPunch; if (Math.abs(cam.fov - tf) > 0.01) { cam.fov = tf; cam.updateProjectionMatrix(); }
  const gap = (S.xh && !S.xh.y) ? 3 : clamp(spreadOf(ME) * innerHeight / (cam.fov * Math.PI / 180) * 0.9 + 3, 3, 60); const xs = $('xh');
  xs.style.setProperty('--g', gap + 'px'); xs.style.display = scoped || !ME.alive || guide || (adsK > 0.55 && !w.melee) ? 'none' : '';
  blindT = Math.max(0, blindT - dt); $('blind').style.opacity = blindT > 0 ? Math.min(1, blindT / Math.min(1.0, blindMax)) : 0;
  const dk = ME.dark > 0 ? 1 : 0; G._dk = lerp(G._dk || 0, dk, Math.min(1, dt * 4)); $('dark').style.opacity = G._dk;
  { const TH = mapTheme(); FOG.setHex(TH.fog); scene.fog.near = lerp(TH.fogN, 1, G._dk); scene.fog.far = lerp(TH.fogF, 10, G._dk); scene.fog.color.lerpColors(FOG, DARKC, G._dk); }
  let inSmoke = 0; const ce = guide ? guide.pos : eyeOf(ME, V3()); for (const s of SMOKES) { const d = ce.distanceTo(s); if (d < s.r) inSmoke = Math.max(inSmoke, clamp((s.r - d) / 1.5, 0, 1)); } $('smk').style.opacity = inSmoke;
  $('ice').style.opacity = ME.coffinT > 0 ? 0.85 : ME.rootT > 0 ? 0.45 : 0;
  $('slowv').style.opacity = ME.slowT > 0 || ME.warpT > 0 ? 0.6 : 0; $('boostv').style.opacity = ME.boostT > 0 || ME.rageT > 0 ? 0.55 : 0;
}

const fxRing = new THREE.MeshBasicMaterial({ color: 0x8fffa0, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
function entFX(o, dt) {
  const C = o.C; if (!C) return;
  const fx = o.alive ? (o.fx || 0) : 0;
  if (fx & 1) { if (!C._sh) { C._sh = new THREE.Mesh(new THREE.CircleGeometry(0.75, 6), fxRing); C._sh.position.set(0, 1.15, -0.7); C.root.add(C._sh); } C._sh.visible = true; } else if (C._sh) C._sh.visible = false;
  if (fx & 2) { if (!C._ice) { C._ice = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 2.0, 6), new THREE.MeshStandardMaterial({ color: 0xbfefff, transparent: true, opacity: 0.6, roughness: 0.1, emissive: 0x2a6080 })); C._ice.position.y = 1; C.root.add(C._ice); } C._ice.visible = true; } else if (C._ice) C._ice.visible = false;
  if ((fx & (4 | 8 | 16 | 32 | 128)) && Math.random() < dt * 20) { const col = fx & 16 ? 0xff7020 : fx & 32 ? 0xff2040 : fx & 4 ? 0xffd21f : 0x9ff7ff; parts(V3(o.pos.x + rnd(-0.3, 0.3), o.pos.y + rnd(0.3, 1.6), o.pos.z + rnd(-0.3, 0.3)), col, 1, 0.5, 0.06, 0.5, -2); }
  if ((fx & 64) && Math.random() < dt * 8) parts(V3(o.pos.x, o.pos.y + 0.2, o.pos.z), 0xbfefff, 1, 0.5, 0.05, 0.6, -1);
}
// 섬광 맞은 사람 머리 위 표시
let FLT = null;
function flashHead(o, tnow) {
  const C = o.C; const on = o.alive && o.flashedT > tnow;
  if (!on) { if (C._fl) C._fl.visible = false; return; }
  if (!FLT) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,230,.95)'); gr.addColorStop(0.45, 'rgba(255,240,170,.35)'); gr.addColorStop(1, 'rgba(255,230,120,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(255,255,240,.95)'; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; x.lineWidth = i % 2 ? 2 : 4; x.beginPath(); x.moveTo(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14); x.lineTo(64 + Math.cos(a) * (i % 2 ? 44 : 62), 64 + Math.sin(a) * (i % 2 ? 44 : 62)); x.stroke(); } FLT = new THREE.CanvasTexture(c); FLT.colorSpace = THREE.SRGBColorSpace; }
  if (!C._fl) { C._fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: FLT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(2.2, 2.1, 1.8) })); scene.add(C._fl); }
  const f = C._fl; f.visible = true; const hp = V3(); if (C.head) C.head.getWorldPosition(hp); else hp.set(o.pos.x, o.pos.y + (o.crouch ? 1.25 : 1.65), o.pos.z);
  hp.y += 0.08; f.position.copy(hp); const left = o.flashedT - tnow; const k = Math.min(1, left / 0.4);
  f.scale.setScalar((0.75 + Math.sin(tnow * 18) * 0.08) * k); f.material.rotation = tnow * 2.5; f.material.opacity = k;
}
function render(dt) {
  if (G && ME) {
    const e = ME;
    if (e.alive) {
      const eh = eyeH(e); e._eh = lerp(e._eh || eh, eh, Math.min(1, dt * 14));
      cam.position.set(e.pos.x, e.pos.y + e._eh, e.pos.z);
      cam.rotation.set(e.rx + punchX, e.ry + punchY, 0, 'YXZ');
      VM.act = e.act ? { k: e.act.k, p: e.act.t / (e.act.k === 'plant' ? BOMB.PLANT : BOMB.DEFUSE) } : null;
      VM.update({ dt, mdx: vmdx, mdy: vmdy, spd: Math.hypot(e.vel.x, e.vel.z), onG: e.onG, ads: ads ? 1 : 0, reload: e.rlT > 0 ? (W[e.cur].shell ? 0.15 + (1 - e.rlT / e.rlMax) * 0.66 : 1 - e.rlT / e.rlMax) : -1, crouch: e.crouch, scoped: W[e.cur].scope && adsK > 0.85 });
      VM.root.visible = !(W[e.cur].scope && adsK > 0.85) && e.coffinT <= 0;
    } else if (isBomb() && now() - e.diedAt > 2 && specTarget()) {
      const o = specTarget(); cam.position.set(o.pos.x, o.pos.y + eyeH(o), o.pos.z); cam.rotation.set(o.rx, o.ry, 0, 'YXZ'); VM.root.visible = false; if (o.C) o.C.root.visible = false; G._spec = o;
    } else {
      const k = clamp(1 - e.respT / RESPAWN, 0, 1);
      cam.position.set(e.pos.x + Math.sin(e.ry) * (2 + k * 2), e.pos.y + 2.5 + k * 3, e.pos.z + Math.cos(e.ry) * (2 + k * 2));
      cam.lookAt(e.pos.x, e.pos.y + 0.5, e.pos.z); VM.root.visible = false;
    }
    vmdx = vmdy = 0;
    if (ME.dazeT > 0) { const t = now(), k = Math.min(1, ME.dazeT); cam.rotation.z += Math.sin(t * 3.1) * 0.05 * k; cam.rotation.x += Math.sin(t * 2.3) * 0.02 * k; }
    if (shake > 0) { shake = Math.max(0, shake - dt * 1.5); cam.position.x += rnd(-1, 1) * shake * 0.15; cam.position.y += rnd(-1, 1) * shake * 0.15; }
    muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * 40);
    const tnow = now();
    for (const o of G.ents) {
      if (!o || !o.C) continue; const C = o.C;
      if (o === ME) { C.root.visible = !o.alive; if (!o.alive) { C.root.position.copy(o.pos); C.root.rotation.y = o.ry; C.update({ alive: false, dt, ry: o.ry }); } continue; }
      C.root.visible = o.alive || tnow - o.diedAt < 3;
      C.root.position.copy(o.pos); C._ry = C._ry === undefined ? o.ry : C._ry + angD(C._ry, o.ry) * Math.min(1, dt * 16); C.root.rotation.y = o.alive ? C._ry : o.ry; // 몸 돌리기 부드럽게
      if (o.alive) C.setGun(o.cur);
      C.update({ spd: o.spd, fwd: o.fwd, side: o.side, onG: o.onG, crouch: o.crouch || !!o.act || !!(o.ctrl === 'remote' && (o.fx & 4096)), act: !!o.act || !!(o.ctrl === 'remote' && (o.fx & 4096)), rx: o.rx, alive: o.alive, dt, ry: o.ry, reload: o.ctrl === 'remote' ? o.rlFlag : o.rlT > 0 });
      const enemy = enemyOf(o, ME); C.setOutline(enemy, enemy && o.reveal > 0);
      const key = `${o.name}|${Math.round(o.hp)}|${Math.round(o.armor)}|${enemy}`; if (key !== o._tag) { o._tag = key; C.drawTag(o.name, o.hp, !enemy, o.armor); }
      C.tag.visible = o.alive && !enemy; // 적 이름표는 안 보임 (위치 노출 방지)
      flashHead(o, tnow);
      if (o.prot > 0 && o.alive) C.root.visible = Math.floor(tnow * 10) % 2 === 0;
      if (isBomb() && !ME.alive && o === G._spec) C.root.visible = false;
      if (isBomb() && G.R && G.R.carrier === o.slot && o.team === ME.team && o.alive && !C._spk) { C._spk = 1; } 
      if (C.setStealth) C.setStealth(o.alive && cloaked(o) ? (enemy ? (o.pos.distanceTo(ME.pos) < 5 ? 0.25 : 0.06) : 0.4) : 1);
      if (enemy && o.alive && G.ents.some(h => h && h.team === ME.team && h.alive && hunting(h))) { o.reveal = Math.max(o.reveal, 0.3); }
      entFX(o, dt);
    }
  } else {
    const a = now() * 0.06; cam.position.set(Math.cos(a) * 30, 14, Math.sin(a) * 20); cam.lookAt(0, 1, 0); VM.root.visible = false;
    if (cam.fov !== S.fov) { cam.fov = S.fov; cam.updateProjectionMatrix(); }
  }
  stepFX(dt);
  const vmOn = !!(G && ME && ME.alive && VM.root.visible);
  if (composer) { vmPass.enabled = vmOn; composer.render(dt); }
  else { R.render(scene, cam); if (vmOn) VM.render(R); }
}

let last = performance.now(), fpsA = 0, fpsN = 0;
// 프레임 지키기: 느리면 해상도를 살짝 낮추고 빠르면 다시 올림
const PR_MAX = Math.min(devicePixelRatio || 1, Q === 'high' ? 1.5 : Q === 'mid' ? 1.25 : 1), PR_MIN = 0.7; let dynAcc = [], dynT = 0, dynLast = 0;
function dynRes(f) {
  if (!G || document.hidden) { dynAcc = []; return; } dynAcc.push(f); if (dynAcc.length < 4) return;
  const avg = dynAcc.reduce((a, b) => a + b, 0) / dynAcc.length; dynAcc = []; let pr = R.getPixelRatio();
  if (now() - dynLast < 8) return;
  if (avg < 45 && pr > PR_MIN) pr = Math.max(PR_MIN, pr - 0.15); else if (avg > 80 && pr < PR_MAX) pr = Math.min(PR_MAX, pr + 0.1); else return;
  dynLast = now();
  R.setPixelRatio(pr); resize();
}
function loop(t) {
  requestAnimationFrame(loop);
  const tn = performance.now(); let dt = (tn - last) / 1000; last = tn; if (!(dt > 0)) dt = 0; if (dt > 0.1) dt = 0.1; // 탭 전환 후 시간이 거꾸로 가면(음수) 위치가 깨져 화면이 까매졌음
  try { step(dt); } catch (e) { console.error(e); }
  try { if ($('detail').hidden || G) render(dt); } catch (e) { console.error(e); }
  try { if (!$('detail').hidden) detailTick(dt); } catch (e) { console.error(e); }
  fpsA += dt; fpsN++; if (fpsA > 0.5) { const f = fpsN / fpsA; $('fps').textContent = Math.round(f) + ' FPS'; fpsA = 0; fpsN = 0; dynRes(f); }
}
resize(); requestAnimationFrame(loop);


/* ───────── 랭크 · 전적 ───────── */
const TIERS = [['아이언', 0, '#8a8f98'], ['브론즈', 100, '#c07a42'], ['실버', 250, '#c9d3dc'], ['골드', 450, '#f0c24a'], ['플래티넘', 700, '#3ccfc4'], ['다이아', 1000, '#b48cff'], ['초월', 1400, '#3dffa0'], ['불멸', 1900, '#ff4a6a'], ['오량', 2500, '#ffe08a']];
function rankOf(rp) {
  rp = Math.max(0, rp | 0); let i = 0; while (i < TIERS.length - 1 && rp >= TIERS[i + 1][1]) i++;
  const [n, lo, col] = TIERS[i]; const hi = i < TIERS.length - 1 ? TIERS[i + 1][1] : lo + 600;
  if (i === TIERS.length - 1) return { i, n, col, name: n, div: 0, lo, hi, p: Math.min(1, (rp - lo) / 600) };
  const step = (hi - lo) / 3, div = Math.min(3, Math.floor((rp - lo) / step) + 1), dlo = lo + (div - 1) * step;
  return { i, n, col, name: `${n} ${div}`, div, lo: dlo, hi: dlo + step, p: (rp - dlo) / step };
}
function rankBadge(rp, sz = 40) {
  const r = rankOf(rp); const c = r.col; const id = 'rg' + Math.random().toString(36).slice(2, 7);
  const gem = r.i >= 5 ? `<path d="M20 9l6 7-6 9-6-9z" fill="#fff" opacity=".85"/>` : r.i >= 3 ? `<circle cx="20" cy="17" r="5" fill="#fff" opacity=".8"/>` : `<rect x="16" y="13" width="8" height="8" transform="rotate(45 20 17)" fill="#fff" opacity=".7"/>`;
  const wings = r.i >= 6 ? `<path d="M4 12l6 3-1 7zM36 12l-6 3 1 7z" fill="${c}" opacity=".9"/>` : '';
  const chev = Array.from({ length: r.div }, (_, k) => `<path d="M13 ${30 + k * 3.2}l7 2.6 7-2.6" stroke="#fff" stroke-width="1.6" fill="none" opacity=".9"/>`).join('');
  return `<svg class="rkb" width="${sz}" height="${sz}" viewBox="0 0 40 40"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="#111"/></linearGradient></defs>${wings}<path d="M20 2l14 7v12c0 8-6 14-14 17C12 35 6 29 6 21V9z" fill="url(#${id})" stroke="${c}" stroke-width="1.5"/>${gem}${chev}</svg>`;
}
function rankHUD() { const r = rankOf(S.tro || 0); $('rkTop').innerHTML = rankBadge(S.tro || 0, 26) + `<b>${r.name}</b><small>${S.tro || 0} RP</small>`; }
function st() { return S.st || (S.st = { m: 0, w: 0, l: 0, d: 0, k: 0, dt: 0, hs: 0, dmg: 0, ag: {}, wp: {}, hist: [], best: 0 }); }
function statKill(ev) {
  if (!G || G.rule === 'range' || !ME) return; const X = st();
  if (ev.f === ME.slot && ev.t !== ME.slot && G.ents[ev.t] && G.ents[ev.t].team !== ME.team) { X.k++; if (ev.hd) X.hs++; X.wp[ev.w] = (X.wp[ev.w] || 0) + 1; G.myHs = (G.myHs || 0) + (ev.hd ? 1 : 0); }
  if (ev.t === ME.slot) X.dt++;
}
function statEnd(win, draw, dRP) {
  if (!G || G.rule === 'range') return; const X = st();
  X.m++; if (draw) X.d++; else if (win) X.w++; else X.l++; X.dmg += ME.dmg | 0; X.best = Math.max(X.best, ME.kills);
  const a = X.ag[ME.agent] || (X.ag[ME.agent] = { m: 0, w: 0, k: 0, d: 0 }); a.m++; if (win && !draw) a.w++; a.k += ME.kills; a.d += ME.deaths;
  X.hist.unshift({ t: Date.now(), r: draw ? 'd' : win ? 'w' : 'l', rule: G.rule, map: MAP_ID, ag: ME.agent, k: ME.kills, de: ME.deaths, s: `${G.score[ME.team]}:${G.score[1 - ME.team]}`, rp: dRP, q: G.mode === 'quick' ? 1 : 0 });
  X.hist.length = Math.min(X.hist.length, 30); saveS();
  net.saveRank && net.saveRank({ n: S.nick, rp: S.tro | 0, tier: rankOf(S.tro).name, m: X.m, w: X.w, k: X.k, d: X.dt, ag: ME.agent });
}
function openStats() {
  const X = st(); const r = rankOf(S.tro || 0); const el = $('statsB'); el.replaceChildren();
  const kd = X.dt ? (X.k / X.dt).toFixed(2) : X.k.toFixed(2), wr = X.m ? Math.round(X.w / X.m * 100) : 0, hs = X.k ? Math.round(X.hs / X.k * 100) : 0;
  const top = document.createElement('div'); top.className = 'stTop';
  top.innerHTML = `<div class="stRank">${rankBadge(S.tro || 0, 96)}<div><b style="color:${r.col}">${r.name}</b><small>${S.tro || 0} RP</small><i class="rkbar"><u style="width:${Math.round(r.p * 100)}%;background:${r.col}"></u></i><small>${r.div ? `다음 단계까지 ${Math.ceil(r.hi - (S.tro || 0))} RP` : '최고 등급'}</small></div></div>
    <div class="stCards">${[['판수', X.m], ['승률', wr + '%'], ['K/D', kd], ['헤드샷', hs + '%'], ['총 킬', X.k], ['한 판 최다 킬', X.best]].map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>`;
  el.append(top);
  const ag = document.createElement('div'); ag.className = 'stSec'; ag.innerHTML = '<h3>요원별</h3>';
  const agl = Object.entries(X.ag).sort((a, b) => b[1].m - a[1].m);
  if (!agl.length) ag.innerHTML += '<p class="hint">아직 기록이 없어. 한 판 해보자!</p>';
  for (const [k, v] of agl) { if (!AG[k]) continue; const d = document.createElement('div'); d.className = 'stRow'; d.innerHTML = `<i class="agi" style="--c:${hex(AG[k].col)}">${AG[k].ic}</i><b>${AG[k].n}</b><span>${v.m}판 · 승률 ${Math.round(v.w / v.m * 100)}% · K/D ${(v.d ? v.k / v.d : v.k).toFixed(2)}</span>`; ag.append(d); }
  el.append(ag);
  const wp = document.createElement('div'); wp.className = 'stSec'; wp.innerHTML = '<h3>총별 킬</h3>'; const wl = Object.entries(X.wp).sort((a, b) => b[1] - a[1]); const mx = wl.length ? wl[0][1] : 1;
  for (const [k, v] of wl) { const d = document.createElement('div'); d.className = 'stBar'; d.innerHTML = `<span>${wIcon(k)}<b>${W[k] ? W[k].n : SKILLNAME[k] || k}</b></span><i><u style="width:${v / mx * 100}%"></u></i><em>${v}</em>`; wp.append(d); }
  if (!wl.length) wp.innerHTML += '<p class="hint">-</p>'; el.append(wp);
  const hi = document.createElement('div'); hi.className = 'stSec'; hi.innerHTML = '<h3>최근 경기</h3>';
  for (const h of X.hist.slice(0, 12)) { const d = document.createElement('div'); d.className = 'stHist ' + h.r; const dt = new Date(h.t); d.innerHTML = `<em>${h.r === 'w' ? '승' : h.r === 'l' ? '패' : '무'}</em><i class="agi" style="--c:${hex((AG[h.ag] || AG.wind).col)}">${(AG[h.ag] || AG.wind).ic}</i><b>${h.s}</b><span>${h.rule === 'bomb' ? '폭탄전' : '팀 데스매치'} · ${(MAPS[h.map] || { n: '' }).n} · ${h.k}/${h.de}</span><small>${h.q ? (h.rp >= 0 ? '+' : '') + h.rp + ' RP' : '친선'}</small><small>${dt.getMonth() + 1}/${dt.getDate()} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}</small>`; hi.append(d); }
  if (!X.hist.length) hi.innerHTML += '<p class="hint">-</p>'; el.append(hi);
  $('stats').hidden = false;
}

/* ───────── 경기 끝 ───────── */
function endMatch(ev) {
  if (!G || G.over) return; G.over = true; G.live = false; fireHeld = false; ads = false; endGuide();
  G.score = [ev.s0, ev.s1]; updTop();
  const my = ME.team, win = G.score[my] > G.score[1 - my], draw = G.score[0] === G.score[1];
  $('resT').textContent = draw ? '무승부' : win ? '승리' : '패배'; $('resT').className = draw ? '' : win ? 'win' : 'lose';
  $('resS').innerHTML = `<span class="al">${G.score[my]}</span> : <span class="en">${G.score[1 - my]}</span>`;
  const list = G.ents.filter(Boolean).sort((a, b) => b.kills - a.kills || b.dmg - a.dmg);
  const mvp = list[0]; let tro = '';
  let dRP = 0; const before = rankOf(S.tro || 0);
  if (G.mode === 'quick' && G.rule !== 'range') { const perf = clamp(ME.kills - ME.deaths, -5, 5); dRP = draw ? 2 : win ? 20 + perf : -15 + Math.max(0, perf); if (mvp === ME) dRP += 3; S.tro = Math.max(0, (S.tro || 0) + dRP); saveS(); rankHUD();
    const after = rankOf(S.tro); const up = after.name !== before.name && S.tro > 0 && dRP > 0, down = after.name !== before.name && dRP < 0;
    tro = `<span class="rkres">${rankBadge(S.tro, 34)}<b style="color:${after.col}">${after.name}</b> ${dRP >= 0 ? '+' : ''}${dRP} RP${mvp === ME ? ' (MVP +3)' : ''}</span>${up ? '<b class="promo">승급!</b>' : down ? '<b class="demo">강등</b>' : ''}`; if (up) setTimeout(() => sfx('ace', 0.7), 600); }
  else tro = '친선전이라 랭크 변화 없음';
  statEnd(win, draw, dRP);
  $('resTro').innerHTML = tro;
  const tb = $('resB'); tb.replaceChildren();
  for (const e of list) { const tr = document.createElement('tr'); tr.className = (e.team === my ? 'al' : 'en') + (e === ME ? ' mine' : ''); [AG[e.agent].ic, e.name, AG[e.agent].n, `${e.kills} / ${e.deaths}`, `${e.dmg} 피해`].forEach((v, i) => { const td = document.createElement('td'); if (i === 0) td.innerHTML = `<i class="agi" style="--c:${hex(AG[e.agent].col)}">${v}</i>`; else { td.textContent = v; if (i === 1 && e === mvp) td.insertAdjacentHTML('afterbegin', `<span class="mvp">MVP</span>`); } tr.append(td); }); tb.append(tr); }
  $('bAgain').textContent = G.mode === 'friendly' ? '방으로' : '다시 하기';
  center(draw ? '무승부' : win ? '승리!' : '패배', win ? '#ffd447' : '#ff7080');
  setTimeout(() => { if (!G) return; showScreen('result'); if (document.pointerLockElement) document.exitPointerLock(); }, 1800);
  sfx(win ? 'ace' : 'lose1', 0.7);
  if (G.net && G.host === ME.slot) net.scheduleCleanup(G.mid);
  wakeLock(false);
}

/* ───────── 화면 / 로비 ───────── */
const SCR = ['lobby', 'frMenu', 'room', 'queue', 'pause', 'result'];
function showScreen(id) {
  for (const s of SCR) $(s).hidden = s !== id;
  if (id && id !== 'pause') { $('hud').hidden = true; document.body.classList.remove('playing'); $('lockHint').hidden = true; $('board').hidden = true; }
}
function openPause() { $('pause').hidden = false; if (document.pointerLockElement) document.exitPointerLock(); }
function leaveToLobby() { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); cleanupMatch(); showScreen('lobby'); refreshLobby(); }
$('bQuit').onclick = () => leaveToLobby();
$('bResume').onclick = () => { $('pause').hidden = true; if (!TOUCH) lockMouse(); };
if (!TOUCH) { $('bMenu').onclick = () => openPause(); $('bBoard').onclick = () => showBoard($('board').hidden); }
$('bLobby').onclick = () => leaveToLobby();
$('bAgain').onclick = () => { const mode = G && G.mode; cleanupMatch(); if (mode === 'friendly' && net.room) { showScreen('room'); net.backToRoom(); } else quick(); };

function wpnButtons(el, cur, cb) {
  if (!el) return; el.replaceChildren();
  PRIMARY.forEach((k, i) => { const w = W[k]; const b = document.createElement('button'); b.className = k === cur ? 'on' : ''; b.innerHTML = `<span class="ic">${w.ic}</span><b>${w.n}</b><small>${WDESC[k]}</small><kbd>${i + 1}</kbd>`; b.onclick = () => { cb(k); for (const x of el.children) x.classList.toggle('on', x === b); }; el.append(b); });
}
function agentCards() {
  const el = $('agPick'); el.replaceChildren();
  for (const k of AK) {
    const A = AG[k]; const b = document.createElement('button'); b.className = 'ag' + (k === S.ag ? ' on' : ''); b.style.setProperty('--c', hex(A.col));
    b.innerHTML = `<span class="ai">${A.ic}</span><b>${A.n}</b><small>${A.role}</small>`;
    b.onclick = () => { S.ag = k; saveS(); agentCards(); };
    el.append(b);
  }
  const A = AG[S.ag]; const d = $('agDesc'); d.replaceChildren();
  const h = document.createElement('div'); h.className = 'agh'; const ht = document.createElement('span'); ht.innerHTML = `<i class="agi">${A.ic}</i>`; ht.append(`${A.n} · ${A.role} — ${A.d}`); h.append(ht);
  const more = document.createElement('button'); more.className = 'mini more'; more.innerHTML = `${I.search}<span>자세히 보기</span>`; more.onclick = () => openDetail(S.ag); h.append(more); d.append(h);
  for (const [key, s] of [['Q', A.q], ['E', A.e], ['X', A.x]]) { const r = document.createElement('div'); r.className = 'sk'; const kb = document.createElement('kbd'); kb.textContent = key; const t = document.createElement('span'); t.innerHTML = `<i class="ski">${s.ic}</i>`; t.append(`${s.n} — ${s.d}`); r.append(kb, t); d.append(r); }
}

/* 자세히 보기: 요원 3D + 스킬 설명, 무기 능력치 */
let DV = null;
function openDetail(agent, tab = 'ag') {
  $('detail').hidden = false;
  if (!DV) {
    const c = $('dvc'); const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x404050, 1.4)); const d = new THREE.DirectionalLight(0xffffff, 2); d.position.set(2, 4, 3); sc.add(d); const d2 = new THREE.DirectionalLight(0x88aaff, 1.2); d2.position.set(-3, 2, -2); sc.add(d2);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08 })); fl.rotation.x = -Math.PI / 2; sc.add(fl);
    const cm = new THREE.PerspectiveCamera(28, 1, 0.1, 50); cm.position.set(0, 1.15, 5.4); cm.lookAt(0, 0.95, 0);
    DV = { r, sc, cm, c, ch: null, rot: 2.6, drag: null, ag: '', tab: 'ag', wk: '', wrot: 0, wtilt: 0.15, wzoom: 1, wdy: null };
    // 무기 보기용 장면 (반사광 + 조명)
    const wsc = new THREE.Scene(); try { const pm = new THREE.PMREMGenerator(r); wsc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); } catch (e) {}
    wsc.add(new THREE.HemisphereLight(0xdfe8ff, 0x302820, 0.6)); const k1 = new THREE.DirectionalLight(0xfff2e0, 2.4); k1.position.set(1.5, 2, 2.5); wsc.add(k1); const k2 = new THREE.DirectionalLight(0x8fb8ff, 1.6); k2.position.set(-2, 0.5, -1.5); wsc.add(k2);
    const wcm = new THREE.PerspectiveCamera(30, 1, 0.05, 20); wcm.position.set(0, 0.05, 2.3); wcm.lookAt(0, 0, 0);
    DV.wsc = wsc; DV.wcm = wcm; DV.wg = new THREE.Group(); wsc.add(DV.wg);
    { const bc = document.createElement('canvas'); bc.width = 512; bc.height = 512; const x = bc.getContext('2d'); const gr = x.createRadialGradient(256, 290, 10, 256, 290, 360); gr.addColorStop(0, '#2b3442'); gr.addColorStop(0.55, '#141a22'); gr.addColorStop(1, '#07090d'); x.fillStyle = gr; x.fillRect(0, 0, 512, 512); const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; wsc.background = bt; }
    DV.fx = new THREE.Group(); wsc.add(DV.fx);
    DV.orb = new THREE.PointLight(0xff3050, 0, 3, 1.5); wsc.add(DV.orb);
    try { DV.wcomp = new EffectComposer(r, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 })); DV.wcomp.addPass(new RenderPass(wsc, wcm)); DV.wcomp.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.7, 0.55, 0.82)); DV.wcomp.addPass(new OutputPass()); } catch (e) { DV.wcomp = null; }
    c.addEventListener('pointerdown', e => { DV.drag = e.clientX; DV.wdy = e.clientY; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => { if (DV.drag != null) { const dx = e.clientX - DV.drag; DV.rot += dx * 0.012; DV.wrot += dx * 0.012; DV.wtilt = clamp(DV.wtilt + (e.clientY - DV.wdy) * 0.008, -1.2, 1.2); DV.drag = e.clientX; DV.wdy = e.clientY; } });
    c.addEventListener('pointerup', () => DV.drag = null);
    c.addEventListener('wheel', e => { if (DV.tab === 'w') { e.preventDefault(); DV.wzoom = clamp(DV.wzoom * (e.deltaY > 0 ? 1.1 : 0.9), 0.55, 1.6); } }, { passive: false });
  }
  showDetailTab(tab); setDetailAgent(agent);
}
async function setDetailAgent(agent) {
  DV.ag = agent; const A = AG[agent];
  $('dvName').textContent = A.n; $('dvName').style.color = hex(A.col); $('dvRole').textContent = `${A.role} · 난이도 ${'★'.repeat(A.diff || 2)}${'☆'.repeat(3 - (A.diff || 2))}`; $('dvBio').textContent = A.bio || A.d;
  const sk = $('dvSk'); sk.replaceChildren();
  for (const [key, s] of [['Q', A.q], ['E', A.e], ['X', A.x]]) { const r = document.createElement('div'); r.className = 'dsk'; r.style.setProperty('--c', hex(A.col)); r.innerHTML = `<div class="dic">${s.ic}</div><div><b><kbd>${key}</kbd> ${s.n}</b><span>${s.cd ? `쿨타임 ${s.cd}초` : '궁극기 · 게이지 100%'}</span><p></p></div>`; r.querySelector('p').textContent = s.d; sk.append(r); }
  const nav = $('dvNav'); nav.replaceChildren();
  for (const k of AK) { const b = document.createElement('button'); b.innerHTML = AG[k].ic; b.className = k === agent ? 'on' : ''; b.style.setProperty('--c', hex(AG[k].col)); b.title = AG[k].n; b.onclick = () => setDetailAgent(k); nav.append(b); }
  $('dvPick').onclick = () => { S.ag = agent; saveS(); agentCards(); $('detail').hidden = true; toast(`${A.n} 선택!`); };
  try { const base = BASES[A.model] || (BASES[A.model] = await loadAgentModel(agent)); if (DV.ag !== agent) return; if (DV.ch) DV.sc.remove(DV.ch.root); DV.ch = new Char(agent, base, { outline: false }); DV.ch.setGun(S.w); DV.ch.tag.visible = false; DV.ch.sh.visible = false; DV.sc.add(DV.ch.root); } catch (e) { console.warn(e); }
}
function setDetailWeapon(k) {
  if (!DV) return; DV.wk = k; DV.wg.clear();
  const g = gunModel(k, true); const box = new THREE.Box3().setFromObject(g); const sz = box.getSize(V3()); const ctr = box.getCenter(V3());
  const sc = (k === 'pistol' || k === 'revolver' ? 0.8 : k === 'knife' ? 1.05 : 1.15) / Math.max(sz.x, sz.y, sz.z); g.scale.setScalar(sc); g.position.copy(ctr).multiplyScalar(-sc);
  const piv = new THREE.Group(); piv.add(g); piv.rotation.y = Math.PI / 2; DV.wg.add(piv); DV.wrot = 0; DV.wtilt = 0.12; DV.wzoom = 1; DV.wIn = 0;
  DV.fx.clear(); DV.trail = null; DV.kt = 0; DV.orb.intensity = 0; DV.knife = k === 'knife'; DV.glow = g.userData.glow; DV.gem = g.userData.gem;
  if (DV.knife) { // 칼: 불꽃 가루 + 붉은 조명
    const n = 90, pos = new Float32Array(n * 3), sp = []; for (let i = 0; i < n; i++) { pos[i * 3] = rnd(-0.9, 0.9); pos[i * 3 + 1] = rnd(-0.6, 0.6); pos[i * 3 + 2] = rnd(-0.5, 0.5); sp.push(rnd(0.05, 0.2)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pc = document.createElement('canvas'); pc.width = pc.height = 32; const x = pc.getContext('2d'); const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,90,110,.9)'); gr.addColorStop(1, 'rgba(255,0,40,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.035, map: new THREE.CanvasTexture(pc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(2, 1, 1.1) })); pts.userData.sp = sp; DV.fx.add(pts);
    // 베기 궤적
    const tc = document.createElement('canvas'); tc.width = 256; tc.height = 64; const tx = tc.getContext('2d'); const tg = tx.createLinearGradient(0, 0, 256, 0); tg.addColorStop(0, 'rgba(255,60,90,0)'); tg.addColorStop(0.7, 'rgba(255,90,120,.8)'); tg.addColorStop(1, 'rgba(255,240,245,1)'); tx.fillStyle = tg; tx.beginPath(); tx.moveTo(0, 32); tx.quadraticCurveTo(160, 2, 256, 20); tx.lineTo(256, 30); tx.quadraticCurveTo(160, 22, 0, 32); tx.fill();
    DV.trail = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(tc), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, color: new THREE.Color(2, 1.2, 1.3) })); DV.trail.position.z = 0.25; DV.fx.add(DV.trail);
  }
}
function detailTick(dt) {
  if (!DV) return; const c = DV.c; const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
  if (c.width !== Math.round(w * DV.r.getPixelRatio()) || c.height !== Math.round(h * DV.r.getPixelRatio())) { DV.r.setSize(w, h, false); DV.cm.aspect = w / h; DV.cm.updateProjectionMatrix(); }
  if (DV.tab === 'w') {
    DV.wcm.aspect = w / h; DV.wcm.updateProjectionMatrix();
    DV.wIn = Math.min(1, (DV.wIn || 0) + dt * 2.2); const k = 1 - Math.pow(1 - DV.wIn, 3);
    if (DV.drag == null && !DV.knife) { DV.wrot = lerp(DV.wrot, Math.sin(now() * 0.5) * 0.45, Math.min(1, dt * 1.5)); DV.wtilt = lerp(DV.wtilt, 0.12 + Math.sin(now() * 0.7) * 0.05, Math.min(1, dt * 1.5)); }
    let kx = 0, ky = 0, kz = 0, px = 0, py = 0, pz = 0, sh = 0;
    if (DV.knife) {
      if (DV.drag != null) DV.kt = -1.5; // 손으로 돌리는 중엔 연출 멈춤
      DV.kt = (DV.kt || 0) + dt; const T = DV.kt, L = 7.2, q = ((T % L) + L) % L, sg = (a, b) => clamp((q - a) / (b - a), 0, 1), e = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      if (T > 0) {
        // 1) 손바닥 플립: 칼날 축으로 휙휙 두 바퀴  2) 대각선 베기 → 반대로 베기  3) 위로 던져 세 바퀴 돌리고 잡기  4) 칼끝 정면 포즈
        kz += e(sg(0.2, 1.1)) * Math.PI * 4;
        const s1 = e(sg(1.6, 1.85)), s2 = e(sg(2.2, 2.45)); ky += (s1 - s2) * 1.9; kx += (s1 - s2) * -0.6; px += (s1 - s2) * 0.35; sh = Math.max(sg(1.6, 1.7) * (1 - sg(1.85, 2.0)), sg(2.2, 2.3) * (1 - sg(2.45, 2.6)));
        const th = sg(3.1, 4.3); py += Math.sin(th * Math.PI) * 0.3; kx += e(th) * Math.PI * 6;
        const ps = e(sg(4.6, 5.0)) * (1 - e(sg(6.5, 7.0))); ky += ps * -1.35; kx += ps * 0.25; pz += ps * 0.45;
        if (q > 0.18 && q < 0.25 || q > 1.58 && q < 1.62 || q > 2.18 && q < 2.22 || q > 4.28 && q < 4.33) { if (!DV._snd) { DV._snd = 1; sfx(q > 4 ? 'stab' : 'knife', 0.5); } } else DV._snd = 0;
      }
      if (DV.drag == null) { DV.wrot += dt * 0.35; DV.wtilt = lerp(DV.wtilt, 0.15 + Math.sin(now() * 0.7) * 0.08, Math.min(1, dt * 1.5)); }
      if (DV.wg.children[0]) DV.wg.children[0].rotation.set(kx, Math.PI / 2 + ky, kz);
      if (DV.trail) { DV.trail.material.opacity = sh * 0.8; DV.trail.rotation.z = (q < 2 ? 0.6 : -0.6); DV.trail.scale.x = 0.6 + sh; }
    }
    DV.wg.rotation.set(DV.wtilt, DV.wrot + (1 - k) * 1.6, 0); DV.wg.position.set(px, Math.sin(now() * 1.3) * 0.015 - (1 - k) * 0.3 + py, pz);
    DV.wcm.position.z = 2.3 * DV.wzoom / (w / h < 1 ? w / h : 1);
    if (DV.knife) {
      const t = now(); DV.orb.intensity = 3; DV.orb.position.set(Math.cos(t * 1.4) * 0.8, 0.3 + Math.sin(t * 0.9) * 0.2, Math.sin(t * 1.4) * 0.8);
      if (DV.glow) { const p = 2.6 + Math.sin(t * 3) * 0.8; DV.glow.color.setRGB(p, p * 0.11, p * 0.19); }
      if (DV.gem) DV.gem.rotation.y = t * 2;
      for (const pts of DV.fx.children) { if (!pts.userData.sp) continue; const a = pts.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + pts.userData.sp[i] * dt; if (y > 0.6) y = -0.6; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(t + i) * 0.0008); } a.needsUpdate = true; }
    }
    if (DV.wcomp) { const pr = DV.r.getPixelRatio(); if (DV._cw !== w || DV._ch !== h) { DV._cw = w; DV._ch = h; DV.wcomp.setPixelRatio(pr); DV.wcomp.setSize(w, h); } DV.wcomp.render(dt); } else DV.r.render(DV.wsc, DV.wcm);
    return;
  }
  if (!DV.ch) return;
  if (DV.drag == null) DV.rot += dt * 0.4; DV.ch.root.rotation.y = DV.rot;
  DV.ch.update({ spd: 0, fwd: 1, side: 0, onG: true, crouch: false, rx: Math.sin(now() * 0.8) * 0.1, alive: true, dt, ry: DV.rot, reload: false });
  DV.r.render(DV.sc, DV.cm);
}
function showDetailTab(tab) {
  $('dvAg').hidden = tab !== 'ag'; $('dvW').hidden = tab !== 'w'; $('dtAg').classList.toggle('on', tab === 'ag'); $('dtW').classList.toggle('on', tab === 'w');
  DV.tab = tab;
  // 캔버스는 하나만 쓰고 탭에 따라 옮김
  (tab === 'w' ? $('dwv') : $('dvL')).prepend(DV.c);
  if (tab === 'w') {
    if (!DV.wk) DV.wk = S.w;
    const list = $('dwList'); list.replaceChildren();
    for (const k of [...PRIMARY, 'pistol', 'revolver', 'knife']) { const b = document.createElement('button'); b.className = (k === DV.wk ? 'on' : '') + (k === S.w ? ' eq' : ''); b.innerHTML = `${W[k].ic}<b>${W[k].n}</b>`; b.onclick = () => { DV.wk = k; showDetailTab('w'); }; list.append(b); }
    setDetailWeapon(DV.wk);
    const w = W[DV.wk]; const k = DV.wk;
    const stat = (lb, v, max, txt) => `<div class="st"><span>${lb}</span><i><u style="width:${clamp(v / max * 100, 3, 100)}%"></u></i><em>${txt}</em></div>`;
    const body = w.melee ? `${stat('피해', 50, 150, '50 · 우클릭 75 · 등 찌르기 최대 150')}${stat('이동 속도', 112, 112, '+12%')}` :
      `${stat('몸 피해', w.dmg * w.pel, 120, `${w.dmg}${w.pel > 1 ? ` × ${w.pel}발` : ''}`)}${stat('머리 피해', w.dmg * w.hd, 160, `${Math.round(w.dmg * w.hd)}${w.pel > 1 ? ' (1발당)' : ''}`)}${stat('연사', 1 / w.rof, 14, `${(1 / w.rof).toFixed(1)}발/초`)}${stat('탄창', w.mag, 30, `${w.mag}발 · ${w.shell ? `한 발씩 장전 (${w.rl}초)` : `장전 ${w.rl}초`}`)}${stat('이동 정확도', 1 - w.mv * 6, 1, w.mv > 0.05 ? '움직이면 많이 퍼짐' : '움직여도 괜찮음')}${stat('사거리', w.range, 250, w.range + 'm')}`;
    const info = $('dwInfo'); info.innerHTML = `<div class="dwn">${w.n}</div><div class="dwc">${W[k].slot === 2 ? '보조무기 · 2번' + (W[k].price ? ` · 폭탄전 상점 ${W[k].price}` : '') : k === 'knife' ? '근접 · 3번' : '주무기 · ' + WDESC[k]}</div><div class="dws">${body}</div>`;
    const pick = $('dwPick'); pick.hidden = !PRIMARY.includes(k); pick.classList.toggle('done', k === S.w); pick.querySelector('b').textContent = k === S.w ? '장착 중' : '이 무기 장착';
    pick.onclick = () => { S.w = k; saveS(); wpnButtons($('wpnPick'), S.w, x => { S.w = x; saveS(); }); if (DV.ch) DV.ch.setGun(k); showDetailTab('w'); toast(`${w.n} 장착!`, 1000); };
  }
}
$('dtAg').onclick = () => showDetailTab('ag'); $('dtW').onclick = () => showDetailTab('w'); $('bDvClose').onclick = () => $('detail').hidden = true;
$('bWDetail').onclick = () => openDetail(S.ag, 'w');
$('bBuyClose').onclick = () => { $('buy').hidden = true; if (G && !TOUCH && !G.over) lockMouse(); };
function ruleBtns() { document.querySelectorAll('#ruleP button').forEach(b => { b.classList.toggle('on', b.dataset.r === S.rule); b.onclick = () => { S.rule = b.dataset.r; saveS(); ruleBtns(); }; }); const pm = $('pMap'); if (pm) { pm.disabled = S.rule === 'bomb'; pm.title = S.rule === 'bomb' ? '폭탄전은 전용 맵(오량 공사장)' : ''; } }
ruleBtns(); $('pRule').value = S.rule;

// 설정창
function openSet() { $('set').hidden = false; if (document.pointerLockElement) document.exitPointerLock(); fillSet(); }
function fillSet() {
  $('sSens').value = S.sens; $('sSensR').value = S.sens; $('sAds').value = S.adsMul; $('sTs').value = S.tsens; $('sTsR').value = S.tsens; $('sFov').value = S.fov; $('sFovN').textContent = S.fov;
  $('sGq').value = S.gq; $('sAdsHold').value = S.adsHold ? 'hold' : 'toggle'; $('sXc').value = S.xc; $('sVol').value = S.vol; $('sSnd').checked = S.snd; $('sAuto').checked = S.auto; $('sTr').checked = S.tr; $('sFs').checked = S.fs; $('rowFs').hidden = TOUCH;
  $('rowTouch').hidden = !TOUCH; $('rowAuto').hidden = !TOUCH; $('rowMouse').hidden = TOUCH; $('rowAdsMode').hidden = TOUCH;
}
const num = (v, a, b, d) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? clamp(n, a, b) : d; };
$('sSens').onchange = () => { S.sens = +num($('sSens').value, 0.01, 10, S.sens).toFixed(3); $('sSens').value = S.sens; $('sSensR').value = S.sens; saveS(); };
$('sSensR').oninput = () => { S.sens = +(+$('sSensR').value).toFixed(3); $('sSens').value = S.sens; saveS(); };
$('sAds').onchange = () => { S.adsMul = +num($('sAds').value, 0.1, 3, S.adsMul).toFixed(3); $('sAds').value = S.adsMul; saveS(); };
$('sTs').onchange = () => { S.tsens = +num($('sTs').value, 0.05, 5, S.tsens).toFixed(3); $('sTs').value = S.tsens; $('sTsR').value = S.tsens; saveS(); };
$('sTsR').oninput = () => { S.tsens = +(+$('sTsR').value).toFixed(3); $('sTs').value = S.tsens; saveS(); };
$('sFov').oninput = () => { S.fov = +$('sFov').value; $('sFovN').textContent = S.fov; saveS(); };
$('sGq').onchange = () => { S.gq = $('sGq').value; saveS(); toast('그래픽은 새로고침하면 적용돼'); };
$('sAdsHold').onchange = () => { S.adsHold = $('sAdsHold').value === 'hold'; saveS(); };
$('sXc').oninput = () => { S.xc = $('sXc').value; saveS(); applyXc(); };
$('sVol').oninput = () => { S.vol = +$('sVol').value; saveS(); ac(); };
$('sSnd').onchange = () => { S.snd = $('sSnd').checked; saveS(); ac(); };
$('sAuto').onchange = () => { S.auto = $('sAuto').checked; saveS(); };
$('sTr').onchange = () => { S.tr = $('sTr').checked; saveS(); };
$('sFs').onchange = () => { S.fs = $('sFs').checked; saveS(); if (!S.fs && document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
$('bSetClose').onclick = () => { $('set').hidden = true; if (G && !G.over && $('pause').hidden && !TOUCH) lockMouse(); };
$('bSet').onclick = openSet; $('bSet2').onclick = openSet;
function applyXc() {
  const X = S.xh || (S.xh = { l: 7, t: 2, g: 0, a: 1, d: true, o: true, y: true }); const st = document.documentElement.style;
  st.setProperty('--xc', S.xc); st.setProperty('--xl', X.l + 'px'); st.setProperty('--xt', X.t + 'px'); st.setProperty('--xgo', X.g + 'px'); st.setProperty('--xa', X.a); st.setProperty('--xo', X.o ? 1 : 0); st.setProperty('--xdd', X.d ? 'block' : 'none');
  for (const [k, id] of [['l', 'xhL'], ['t', 'xhT'], ['g', 'xhG'], ['a', 'xhA']]) { if ($(id)) { $(id).value = X[k]; $(id + 'v').textContent = k === 'a' ? Math.round(X.a * 100) + '%' : X[k]; } }
  if ($('xhD')) { $('xhD').checked = X.d; $('xhO').checked = X.o; $('xhY').checked = X.y; }
  document.querySelectorAll('#xhSw button').forEach(b => b.classList.toggle('on', b.dataset.c === S.xc));
}
{ const sw = $('xhSw'); for (const c of ['#00ffb0', '#ffffff', '#ffff00', '#00e5ff', '#ff4655', '#ff5cf0', '#7dff3a']) { const b = document.createElement('button'); b.dataset.c = c; b.style.background = c; b.onclick = () => { S.xc = c; $('sXc').value = c; saveS(); applyXc(); }; sw.insertBefore(b, $('sXc')); } }
for (const [k, id, f] of [['l', 'xhL', parseInt], ['t', 'xhT', parseInt], ['g', 'xhG', parseInt], ['a', 'xhA', parseFloat]]) $(id).oninput = () => { applyXc(); S.xh[k] = f($(id).value); saveS(); applyXc(); };
for (const [k, id] of [['d', 'xhD'], ['o', 'xhO'], ['y', 'xhY']]) $(id).onchange = () => { applyXc(); S.xh[k] = $(id).checked; saveS(); applyXc(); };
applyXc();

$('nick').value = S.nick; $('nick').oninput = () => { S.nick = $('nick').value.trim().slice(0, 10) || S.nick; saveS(); net.rename(S.nick); };
rankHUD();
$('bStats').onclick = () => openStats(); $('rkTop').onclick = () => openStats(); $('bStatsClose').onclick = () => $('stats').hidden = true;
wpnButtons($('wpnPick'), S.w, k => { S.w = k; saveS(); });
agentCards();
$('help').innerHTML = TOUCH ? '왼쪽 드래그 이동 · 오른쪽 드래그 시점 · 스킬 Q E X · 핑 · 무기 바꾸기' : '<b>WASD</b> 이동 <b>Shift</b> 걷기 <b>Ctrl·C</b> 앉기 <b>Space</b> 점프 <b>우클릭</b> 조준 <b>R</b> 장전 <b>1 2 3</b> 주무기·권총·칼 <b>Q E</b> 스킬 <b>X</b> 궁극기 <b>Z</b> 핑 <b>B</b> 무기 바꾸기 <b>Y</b> 무기 살펴보기 <b>Tab</b> 점수';

function refreshLobby() {
  if (net._gname && /^플레이어\d+$/.test(S.nick)) { S.nick = net._gname; saveS(); $('nick').value = S.nick; net.rename(S.nick); }
  const p = net.party; const inP = !!p;
  $('pBtns').hidden = inP; $('pBtns2').hidden = !inP; $('pCode').textContent = inP ? p.code : '';
  const pm = $('pMem'); pm.replaceChildren();
  if (inP) for (const [u, m] of Object.entries(p.mem || {})) { const s = document.createElement('span'); s.textContent = m.n + (u === net.uid ? ' (나)' : ''); if (u === p.l) s.className = 'l'; pm.append(s); }
  else { const s = document.createElement('small'); s.className = 'pinfo'; s.textContent = '친구랑 파티 맺으면 같은 팀으로 같이 큐 돌려 (최대 3명)'; pm.append(s); }
  const follower = inP && p.l !== net.uid;
  $('bQuick').disabled = follower; $('bFriendly').disabled = follower;
  $('bQuick').querySelector('small').textContent = follower ? '파티장이 시작하면 같이 들어가' : '3:3 · 빈자리는 봇 · 트로피';
  $('netst').textContent = NET.ok ? '온라인' : NET.err ? '서버 연결 안 됨 — 빠른 대전은 봇이랑 해' : '서버 연결 중…';
}
net.onChange = () => { if (!$('lobby').hidden) refreshLobby(); };

function quick() { ac(); if (!NET.ok) { soloQuick('normal', 'random', S.rule); return; } showScreen('queue'); $('qT').textContent = (S.rule === 'bomb' ? '폭탄전 ' : '') + '상대 찾는 중…'; $('bQCancel').hidden = false; net.queue({ n: S.nick, w: S.w, a: S.ag, r: S.rule }); }
function soloQuick(lvl = 'normal', map, rule = 'tdm') {
  if (!map || map === 'random') map = MAPK[Math.random() * MAPK.length | 0];
  const slots = []; const names = BOT_NAMES.slice().sort(() => Math.random() - 0.5); const ags = AK.filter(a => a !== S.ag).sort(() => Math.random() - 0.5);
  for (let s = 0; s < 6; s++) slots.push(s === 0 ? { n: S.nick, u: 'me', w: S.w, a: S.ag } : { n: names[s], w: PRIMARY[Math.random() * PRIMARY.length | 0], a: ags[(s - 1) % ags.length] });
  return startMatch({ mode: 'quick', rule, slots, lvl, map, start: Date.now() + 5000, mySlot: 0, net: false });
}
$('bQuick').onclick = quick;
$('bQCancel').onclick = () => { net.cancelQueue(); showScreen('lobby'); refreshLobby(); };
net.onQueue = info => {
  if ($('queue').hidden) showScreen('queue');
  $('qN').textContent = `${info.count} / 6`; $('qT').textContent = info.follower ? '파티장이 매칭 중…' : '상대 찾는 중…';
  $('qS').textContent = info.left > 0 ? `${Math.ceil(info.left)}초 안에 안 차면 빈자리는 봇이 채워` : '경기 만드는 중…'; $('bQCancel').hidden = !!info.follower;
};
net.onQueueEnd = () => { if (!$('queue').hidden) { showScreen('lobby'); refreshLobby(); } };
net.onMatch = (m, mySlot) => startMatch({ mode: m.mode, rule: m.rule, slots: m.slots, lvl: m.lvl, map: m.map, start: m.start, mySlot, net: true, mid: m.id });
net.onState = (slot, s) => { if (!G) return; const e = G.ents[slot]; if (e && e.ctrl === 'remote') applyRemote(e, s); };
net.onEvent = ev => onEvent(ev);
net.onPresence = pres => { if (G) { G.pres = pres; hostCheck(); } };

$('bFriendly').onclick = () => showScreen('frMenu');
$('bFrBack').onclick = () => { showScreen('lobby'); refreshLobby(); };
function soloRange(map = 'plaza') {
  const ags = AK.filter(a => a !== S.ag).sort(() => Math.random() - 0.5);
  const slots = [{ n: S.nick, u: 'me', w: S.w, a: S.ag }, null, null, { n: '과녁봇', w: 'rifle', a: ags[0] }, { n: '연습봇', w: 'rifle', a: ags[1] }, { n: '샌드백', w: 'rifle', a: ags[2] }];
  return startMatch({ mode: 'friendly', rule: 'range', slots, lvl: 'easy', map, start: Date.now() + 1500, mySlot: 0, net: false });
}
$('bRange').onclick = () => { ac(); soloRange($('pMap').value === 'random' ? 'plaza' : $('pMap').value); };
$('bPractice').onclick = () => { ac(); soloQuick($('pLvl').value, $('pMap').value, $('pRule').value); };
$('bRoomMake').onclick = async () => { if (!NET.ok) return toast('친선전 방은 서버 연결이 필요해'); const c = await net.createRoom({ n: S.nick, a: S.ag }); if (c) showScreen('room'); };
$('bRoomJoin').onclick = async () => { if (!NET.ok) return toast('서버 연결이 필요해'); const c = $('rIn').value.trim().toUpperCase(); if (c.length < 4) return toast('방 코드를 넣어줘'); const r = await net.joinRoom(c, { n: S.nick, a: S.ag }); if (r === true) showScreen('room'); else toast(r); };
$('bRLeave').onclick = () => { net.leaveRoom(); showScreen('lobby'); refreshLobby(); };
$('bRCopy').onclick = () => copy(net.room && net.room.code, 'R');
$('rLvl').onchange = () => net.roomSet({ lvl: $('rLvl').value });
$('rMap').onchange = () => net.roomSet({ map: $('rMap').value });
$('rRule').onchange = () => net.roomSet({ rule: $('rRule').value });
for (const id of ['pMap', 'rMap']) { const el = $(id); for (const k of MAPK) { const o = document.createElement('option'); o.value = k; o.textContent = MAPS[k].n; el.append(o); } }
document.querySelectorAll('[data-b]').forEach(b => b.onclick = () => net.roomBots(+b.dataset.b, +b.dataset.d));
$('bRStart').onclick = () => { const r = net.roomStart(); if (r !== true) toast(r); };
net.onRoom = r => {
  if (!r) { if (!$('room').hidden) { toast('방이 사라졌어'); showScreen('lobby'); refreshLobby(); } return; }
  if (G) return;
  if ($('room').hidden && $('frMenu').hidden && $('lobby').hidden && $('result').hidden) return;
  if ($('room').hidden) showScreen('room');
  const host = r.h === net.uid;
  $('rCode').textContent = r.code; $('rLvl').value = r.lvl || 'normal'; $('rLvl').disabled = !host; $('rMap').value = r.map || 'random'; $('rMap').disabled = !host; $('rRule').value = r.rule || 'tdm'; $('rRule').disabled = !host;
  document.querySelectorAll('.hostOnly').forEach(b => b.hidden = !host);
  $('bRStart').hidden = !host; $('rHint').textContent = host ? '이름을 누르면 팀이 바뀌어' : '방장이 시작하길 기다리는 중…';
  for (const t of [0, 1]) {
    const col = $('rT' + t); col.replaceChildren();
    for (const [u, p] of Object.entries(r.p || {}).filter(([, p]) => (p.t || 0) === t)) { const b = document.createElement('button'); b.innerHTML = `<i class="agi">${(AG[p.a] || AG.wind).ic}</i>${u === r.h ? `<em class="crown">${I.crown}</em>` : ''}`; b.append(`${p.n}${u === net.uid ? ' (나)' : ''}`); b.onclick = () => { if (host) net.roomSwap(u); }; col.append(b); }
    const bots = (r.b || {})[t] || 0; $('rB' + t).textContent = bots;
    for (let i = 0; i < bots; i++) { const s = document.createElement('button'); s.className = 'bot'; s.innerHTML = `${I.bot}<span>봇</span>`; col.append(s); }
  }
};
$('bPMake').onclick = async () => { if (!NET.ok) return toast('서버 연결이 필요해'); await net.createParty({ n: S.nick }); refreshLobby(); };
$('bPJoin').onclick = async () => { if (!NET.ok) return toast('서버 연결이 필요해'); const c = $('pIn').value.trim().toUpperCase(); const r = await net.joinParty(c, { n: S.nick }); if (r !== true) toast(r); refreshLobby(); };
$('bPLeave').onclick = () => { net.leaveParty(); refreshLobby(); };
$('bPCopy').onclick = () => copy(net.party && net.party.code, 'P');
function copy(t, k) { if (!t) return; const url = `${location.origin}${location.pathname}#${k}-${t}`; const txt = `오량 프로토콜 ${k === 'R' ? '친선전' : '파티'} 같이 하자! 코드 ${t}\n${url}`; try { navigator.clipboard.writeText(txt).then(() => toast('링크 복사했어: ' + t), () => toast('코드: ' + t)); } catch (e) { toast('코드: ' + t); } }
net.onToast = toast;

showScreen('lobby'); refreshLobby();
net.init(S.nick).then(() => refreshLobby()).catch(() => refreshLobby());
window.__fps = { shoot, get post() { return { composer, bloom, vmPass }; }, setComposer: v => { composer = v; }, VM, step, setAds: v => { ads = v; }, get G() { return G; }, get ME() { return ME; }, soloQuick, S, emit: ev => emit(ev), useSkill, cam, R, scene, hitTest, eyeOf, dirOf, rayWorld, get guide() { return guide; }, detonateGuide, openDetail, killBanner, blindFX, flashMark, killFlash, sfx, soloRange, openStats, rankOf, get DV() { return DV; } };
