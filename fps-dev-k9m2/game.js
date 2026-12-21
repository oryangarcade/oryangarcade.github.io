// 오량 스쿼드 3:3 — 요원 · 스킬 · 3D 팀 데스매치
import * as THREE from 'three';
import { NET, net } from './net.js?v=5';
import { HP, RESPAWN, MATCH_T, WIN_K, EYE, EYE_C, RAD, GRAV, JUMP, RUN, WALK, CROUCH, W, PRIMARY, WDESC, AG, AK, BOT_NAMES, LVL } from './config.js?v=5';
import { clamp, rnd, AX, AZ, BOX, SMOKES, SPAWN, groundAt, ceilAt, pushOut, rayBox, rayWorld, raySphere, los, astar, freeSpot, buildWorld, boxMesh, addDynBox, removeDynBox, HITN } from './world.js?v=5';
import { makeChar, setCharGun, setOutline, drawTag, animChar, hitFlash, ViewModel } from './chars.js?v=5';

const $ = id => document.getElementById(id);
const TOUCH = (() => { try { return matchMedia('(pointer:coarse)').matches; } catch (e) { return 'ontouchstart' in window; } })();
if (TOUCH) document.body.classList.add('touch');
const lerp = (a, b, t) => a + (b - a) * t;
const angD = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const now = () => performance.now() / 1000;

/* ───────── 설정 ───────── */
const OLD = (() => { try { return JSON.parse(localStorage.getItem('fps-s') || '{}'); } catch (e) { return {}; } })();
const S = Object.assign({ nick: OLD.nick || '', tro: OLD.tro || 0, sens: 0.5, adsMul: 1, tsens: 1, fov: 72, gq: TOUCH ? 'mid' : 'high', adsHold: !TOUCH, xc: '#00ffb0', vol: 0.8, snd: OLD.snd ?? true, auto: TOUCH, w: 'rifle', ag: 'wind', tr: true },
  (() => { try { return JSON.parse(localStorage.getItem('fps-s2') || '{}'); } catch (e) { return {}; } })());
const saveS = () => { try { localStorage.setItem('fps-s2', JSON.stringify(S)); } catch (e) {} };
if (!S.nick) S.nick = '플레이어' + Math.floor(Math.random() * 900 + 100);
if (!PRIMARY.includes(S.w)) S.w = 'rifle'; if (!AG[S.ag]) S.ag = 'wind';
const Q = S.gq;

/* ───────── 오디오 ───────── */
let AC = null, master = null, noiseBuf = null;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.connect(AC.destination); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); if (master) master.gain.value = S.snd ? S.vol : 0; return AC; }
function noise() { if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.6, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return noiseBuf; }
function nz(t, len, f0, f1, vol, type = 'lowpass', q = 0.7) { const s = AC.createBufferSource(); s.buffer = noise(); const f = AC.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + len); const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + len + 0.02); }
function tone(t, len, f0, f1, vol, type = 'sine') { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + len); const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g); g.connect(master); o.start(t); o.stop(t + len + 0.02); }
function chime(t, notes, step, len, vol, type = 'triangle') { notes.forEach((f, i) => { tone(t + i * step, len, f, 0, vol, type); tone(t + i * step, len * 0.8, f * 2, 0, vol * 0.25, 'sine'); }); }
function sfx(kind, vol = 1, lv = 1) {
  if (!S.snd) return; const a = ac(); if (!a || vol < 0.02) return; const t = a.currentTime;
  switch (kind) {
    case 'pistol': nz(t, 0.12, 4000, 500, 0.5 * vol); tone(t, 0.08, 180, 60, 0.4 * vol); break;
    case 'smg': nz(t, 0.07, 5000, 700, 0.4 * vol); tone(t, 0.05, 160, 70, 0.3 * vol); break;
    case 'rifle': nz(t, 0.14, 3200, 300, 0.55 * vol); tone(t, 0.1, 120, 45, 0.55 * vol, 'triangle'); nz(t + 0.02, 0.25, 900, 120, 0.12 * vol); break;
    case 'shotgun': nz(t, 0.35, 2600, 150, 0.8 * vol); tone(t, 0.18, 90, 35, 0.7 * vol, 'triangle'); break;
    case 'sniper': nz(t, 0.5, 3500, 120, 0.8 * vol); tone(t, 0.3, 110, 30, 0.8 * vol, 'triangle'); nz(t + 0.05, 0.6, 600, 80, 0.2 * vol); break;
    case 'blade': nz(t, 0.15, 6000, 2500, 0.3 * vol, 'bandpass', 3); tone(t, 0.12, 1800, 900, 0.08 * vol); break;
    case 'hit': tone(t, 0.04, 1500, 1200, 0.12 * vol, 'square'); break;
    case 'head': tone(t, 0.12, 2400, 2200, 0.18 * vol, 'triangle'); tone(t + 0.01, 0.2, 3600, 3400, 0.07 * vol); break;
    case 'whiz': nz(t, 0.18, 2500, 6000, 0.22 * vol, 'bandpass', 4); break;
    case 'kill': { // 킬 수에 따라 점점 높고 화려해짐
      const base = [523, 587, 659, 784, 880][Math.min(lv, 5) - 1];
      const notes = [base]; for (let i = 1; i < Math.min(lv, 5); i++) notes.push(base * [1.25, 1.5, 2, 2.5][i - 1]);
      chime(t, notes, 0.055, 0.32, 0.17 * vol); nz(t, 0.08, 6000, 3000, 0.05 * vol, 'highpass'); break;
    }
    case 'ace': chime(t, [523, 659, 784, 1047], 0.09, 0.9, 0.2 * vol); chime(t + 0.38, [1047, 1319, 1568, 2093], 0.04, 1.2, 0.14 * vol, 'sine'); tone(t, 1.2, 65, 0, 0.35 * vol, 'triangle'); nz(t + 0.36, 1.0, 8000, 1500, 0.08 * vol, 'highpass'); break;
    case 'fb': chime(t, [392, 523, 784], 0.08, 0.6, 0.18 * vol); tone(t, 0.6, 98, 0, 0.3 * vol, 'triangle'); break;
    case 'streak': chime(t, [659, 784, 988, 1319], 0.06, 0.5, 0.16 * vol); break;
    case 'wipe': chime(t, [440, 554, 659, 880], 0.07, 0.7, 0.16 * vol); break;
    case 'lose1': chime(t, [440, 349, 262], 0.12, 0.6, 0.14 * vol, 'sine'); break;
    case 'hurt': nz(t, 0.12, 900, 200, 0.3 * vol); tone(t, 0.1, 200, 90, 0.2 * vol, 'sawtooth'); break;
    case 'rel1': nz(t, 0.05, 3000, 1500, 0.15 * vol, 'bandpass', 2); break;
    case 'rel2': nz(t, 0.06, 2000, 900, 0.2 * vol, 'bandpass', 2); tone(t, 0.04, 400, 200, 0.08 * vol, 'square'); break;
    case 'equip': nz(t, 0.08, 2500, 1200, 0.12 * vol, 'bandpass', 2); break;
    case 'step': nz(t, 0.06, 500, 150, 0.22 * vol); break;
    case 'jump': nz(t, 0.08, 700, 200, 0.15 * vol); break;
    case 'dash': nz(t, 0.35, 1200, 5000, 0.3 * vol, 'bandpass', 1); break;
    case 'flash': tone(t, 0.6, 3000, 4000, 0.15 * vol); nz(t, 0.3, 8000, 2000, 0.3 * vol, 'highpass'); break;
    case 'pulse': tone(t, 0.7, 300, 1200, 0.2 * vol); break;
    case 'boom': nz(t, 1.2, 1400, 40, 1.0 * vol); tone(t, 0.8, 70, 25, 0.9 * vol, 'triangle'); break;
    case 'warn': tone(t, 0.15, 1100, 0, 0.12 * vol, 'square'); tone(t + 0.25, 0.15, 1100, 0, 0.12 * vol, 'square'); break;
    case 'heal': tone(t, 0.5, 500, 900, 0.15 * vol); tone(t + 0.1, 0.5, 750, 1200, 0.1 * vol); break;
    case 'wall': nz(t, 0.4, 300, 80, 0.5 * vol); tone(t, 0.3, 120, 60, 0.3 * vol, 'square'); break;
    case 'smoke': nz(t, 0.9, 900, 300, 0.25 * vol); break;
    case 'ult': chime(t, [440, 660, 880], 0.12, 0.4, 0.15 * vol); break;
    case 'tick': tone(t, 0.05, 800, 0, 0.12 * vol); break;
    case 'go': chime(t, [784, 1047], 0.1, 0.4, 0.18 * vol); break;
    case 'click': tone(t, 0.03, 300, 0, 0.1 * vol, 'square'); break;
  }
}
const distVol = (p, max = 45) => ME ? clamp(1.1 - p.distanceTo(ME.pos) / max, 0, 0.9) : 0.3;

/* ───────── 렌더 ───────── */
const cv = $('gl');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: Q === 'high', powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio || 1, Q === 'high' ? 2 : Q === 'mid' ? 1.4 : 1));
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
if (Q !== 'low') { R.shadowMap.enabled = true; R.shadowMap.type = Q === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; }
const scene = new THREE.Scene();
const FOG = new THREE.Color(0xdfd2c0); scene.fog = new THREE.Fog(FOG, 60, 230);
const cam = new THREE.PerspectiveCamera(S.fov, 1, 0.03, 600); scene.add(cam);
buildWorld(scene, Q);
const VM = new ViewModel(cam);
const muzzleLight = new THREE.PointLight(0xffc070, 0, 7, 2); scene.add(muzzleLight);

/* 효과 */
const FX = [];
const trGeo = new THREE.BoxGeometry(1, 1, 1); trGeo.translate(0, 0, -0.5);
// 총알 궤적: 날아가는 밝은 줄기 + 잠깐 남는 옅은 선
function tracer(a, b, col, mine) {
  if (!S.tr) return;
  const L = a.distanceTo(b); if (L < 0.3) return;
  const line = new THREE.Mesh(trGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  line.position.copy(a); line.lookAt(b); line.scale.set(0.012, 0.012, L); scene.add(line); FX.push({ o: line, t: 0.12, T: 0.12, k: 'fade', op: 0.35 });
  const st = new THREE.Mesh(trGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
  st.position.copy(a); st.lookAt(b); const len = Math.min(L, mine ? 2.2 : 3); st.scale.set(0.035, 0.035, len);
  const g = new THREE.Mesh(trGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })); g.scale.set(2.6, 2.6, 1); st.add(g);
  scene.add(st); FX.push({ o: st, t: Math.max(0.03, (L - len) / 260), T: Math.max(0.03, (L - len) / 260), k: 'bullet', a: a.clone(), d: b.clone().sub(a).normalize(), L: L - len });
}
const pGeo = new THREE.BoxGeometry(1, 1, 1);
function parts(p, col, n, spd = 3, size = 0.06, life = 0.4, grav = 12) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true })); m.scale.setScalar(size * rnd(0.6, 1.3)); m.position.copy(p); scene.add(m); FX.push({ o: m, t: life, T: life, k: 'p', g: grav, v: new THREE.Vector3(rnd(-spd, spd), rnd(0, spd * 1.2), rnd(-spd, spd)) }); } }
const decalGeo = new THREE.CircleGeometry(0.05, 8), decalMat = new THREE.MeshBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
const decals = [];
function decal(p, n) { const m = new THREE.Mesh(decalGeo, decalMat); m.position.copy(p).addScaledVector(n, 0.01); m.lookAt(p.clone().add(n)); scene.add(m); decals.push(m); if (decals.length > 60) scene.remove(decals.shift()); }
const shellMat = new THREE.MeshLambertMaterial({ color: 0xd9a63c });
function shell(p, dir) { const m = new THREE.Mesh(pGeo, shellMat); m.scale.set(0.012, 0.012, 0.03); m.position.copy(p); scene.add(m); FX.push({ o: m, t: 0.8, T: 0.8, k: 'p', g: 14, v: dir, spin: 1, noFade: 1 }); }
function ring(p, r0, r1, col, life, op = 0.7) { const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.copy(p); m.position.y += 0.05; scene.add(m); FX.push({ o: m, t: life, T: life, k: 'ring', r0, r1, op }); }
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
function glow(p, col, size, life) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.copy(p); s.scale.setScalar(size); scene.add(s); const f = { o: s, t: life, T: life, k: 'glow', s: size }; FX.push(f); return f; }
function stepFX(dt) {
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i]; f.t -= dt; const k = Math.max(0, f.t / f.T);
    if (f.k === 'p') { f.v.y -= f.g * dt; f.o.position.addScaledVector(f.v, dt); if (f.spin) { f.o.rotation.x += dt * 20; f.o.rotation.y += dt * 13; } if (f.o.position.y < 0.01) { f.o.position.y = 0.01; f.v.multiplyScalar(0.3); f.v.y = Math.abs(f.v.y); } if (!f.noFade) f.o.material.opacity = k; }
    else if (f.k === 'fade') f.o.material.opacity = f.op * k;
    else if (f.k === 'bullet') f.o.position.copy(f.a).addScaledVector(f.d, f.L * (1 - k));
    else if (f.k === 'ring') { const r = lerp(f.r1, f.r0, k); f.o.scale.set(r, r, 1); f.o.material.opacity = f.op * k; }
    else if (f.k === 'glow') { f.o.material.opacity = k; f.o.scale.setScalar(f.s * (1.4 - 0.4 * k)); }
    else if (f.k === 'fly') { const p = 1 - k; f.o.position.lerpVectors(f.a, f.b, p); f.o.position.y += Math.sin(p * Math.PI) * f.arc; }
    if (f.t <= 0) {
      scene.remove(f.o);
      if (!f.noFade && f.o.material && f.o.material.dispose) f.o.material.dispose();
      if (f.o.children[0] && f.o.children[0].material) f.o.children[0].material.dispose();
      if (f.k === 'ring') f.o.geometry.dispose();
      FX.splice(i, 1);
    }
  }
}
function flyOrb(a, b, col, time, arc = 1.2) { const f = glow(a.clone(), col, 0.6, time); f.k = 'fly'; f.a = a.clone(); f.b = b.clone(); f.arc = arc; }

/* ───────── 경기 ───────── */
let G = null, ME = null;
const ZONES = [];
function newEnt(slot, info) {
  const e = {
    slot, team: slot < 3 ? 0 : 1, name: info.n || '???', uid: info.u || null, agent: AG[info.a] ? info.a : AK[slot % 4], prim: PRIMARY.includes(info.w) ? info.w : 'rifle',
    pos: new THREE.Vector3(), vel: new THREE.Vector3(), ry: 0, rx: 0, hp: HP, armor: 0, alive: true, onG: true, crouch: false, walk: false,
    cur: 'rifle', ammo: {}, rlT: 0, rlMax: 1, fireT: 0, equipT: 0, spray: 0, trig: false, seq: 0, lastSeq: 0,
    ctrl: 'remote', kills: 0, deaths: 0, dmg: 0, streak: 0, lastDmg: -99, respT: 0, prot: 0, ult: 0, cdQ: 0, cdE: 0, chQ: 2, hot: 0, blind: 0, dark: 0, reveal: 0, bladeT: 0, dashT: 0, seenT: 0, shotT: -9, stepT: 0, diedAt: 0,
    snaps: [], has: false, brain: null, sentAt: 0, lastSent: '', C: null, spd: 0, fwd: 1, ultReady: false,
  };
  e.ammo = { [e.prim]: W[e.prim].mag, pistol: W.pistol.mag };
  buildModel(e); spawnAt(e); return e;
}
function buildModel(e) {
  if (e.C) scene.remove(e.C.root);
  e.C = makeChar(e.agent, Q !== 'low'); scene.add(e.C.root); e.C.gunKey = ''; setCharGun(e.C, e.cur); e._tag = '';
  if (ME) setOutline(e.C, enemyOf(e, ME), e.team === ME.team);
}
function spawnAt(e) {
  const p = SPAWN[e.team][e.slot % 3];
  e.pos.set(p[0] + rnd(-0.6, 0.6), 0, p[1] + rnd(-0.6, 0.6)); e.vel.set(0, 0, 0);
  e.ry = e.team ? Math.PI / 2 : -Math.PI / 2; e.rx = 0; e.hp = HP; e.armor = 0; e.alive = true; e.prot = 1.5; e.crouch = false;
  e.cur = e.prim; e.ammo[e.prim] = W[e.prim].mag; e.ammo.pistol = W.pistol.mag; e.rlT = 0; e.equipT = 0.35; e.spray = 0; e.bladeT = 0; e.hot = 0; e.blind = 0; e.dark = 0;
  e.has = false; e.snaps.length = 0;
  if (e.C) { e.C.die = 0; e.C.hips.rotation.x = 0; e.C.root.visible = e !== ME; }
}
const eyeH = e => e.crouch ? EYE_C : EYE;
const eyeOf = (e, v = new THREE.Vector3()) => v.set(e.pos.x, e.pos.y + eyeH(e), e.pos.z);
const dirOf = (ry, rx, v = new THREE.Vector3()) => v.set(-Math.sin(ry) * Math.cos(rx), Math.sin(rx), -Math.cos(ry) * Math.cos(rx));
const enemyOf = (a, b) => a.team !== b.team;
const local = e => e.ctrl === 'me' || e.ctrl === 'bot';
function clock() { return G && G.net ? net.serverNow() : Date.now(); }

/* ── 사격 ── */
let punchX = 0, punchY = 0, lastFire = -9, ads = false, adsK = 0;
function spreadOf(e) {
  const w = W[e.cur]; const hs = Math.hypot(e.vel.x, e.vel.z);
  if (w.scope) { const sc = e === ME ? adsK > 0.9 : e.ctrl === 'bot'; return sc ? w.ads + (hs > 2 ? w.mv * 0.5 : 0) + (e.onG ? 0 : 0.15) : w.sp + w.mv * clamp(hs / RUN, 0, 1); }
  let s = w.sp + w.mv * clamp((hs - 0.5) / RUN, 0, 1) + (e.onG ? 0 : 0.12) + e.spray;
  if (e.crouch) s *= 0.7; if (e === ME && ads) s *= w.ads; if (e.walk && hs > 0.3) s *= 0.8;
  return s;
}
function hitTest(e, eye, d, range) {
  let t = rayWorld(eye, d, range); const n = HITN.clone(); let hitE = null, part = 0;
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
  return { t, hitE, part, n };
}
// 총알이 내 머리 옆을 스치면 휙 소리
function nearMiss(eye, d, t) { if (!ME || !ME.alive) return; const me = eyeOf(ME, new THREE.Vector3()); const v = me.clone().sub(eye); const proj = v.dot(d); if (proj < 1 || proj > t) return; const dist = v.addScaledVector(d, -proj).length(); if (dist < 1.6) sfx('whiz', 0.7); }
function shoot(e) {
  const w = W[e.cur]; const eye = eyeOf(e, new THREE.Vector3());
  const sp = spreadOf(e) + (e.ctrl === 'bot' ? e.brain.err * (e.blind > 0 ? 6 : 1) : 0);
  const baseRy = e.ry + (e === ME ? punchY : 0), baseRx = e.rx + (e === ME ? punchX : 0);
  const dmgTo = {}; let anyHead = false;
  const mz = e === ME ? VM.muzzleWorld(new THREE.Vector3()) : muzzleOf(e);
  for (let p = 0; p < w.pel; p++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * sp;
    const d = dirOf(baseRy + Math.cos(a) * r, baseRx + Math.sin(a) * r, new THREE.Vector3()).normalize();
    const h = hitTest(e, eye, d, w.range); const end = eye.clone().addScaledVector(d, h.t);
    if (p < 4) tracer(mz, end, w.col, e === ME);
    if (e !== ME && p === 0 && !(h.hitE === ME)) nearMiss(eye, d, h.t);
    if (h.hitE) {
      let dmg = w.dmg * (h.part === 2 ? w.hd : h.part === 0 ? w.lg : 1);
      if (w.fall) dmg *= clamp(1 - (h.t - 6) / 20, 0.35, 1);
      dmgTo[h.hitE.slot] = (dmgTo[h.hitE.slot] || 0) + dmg; if (h.part === 2) anyHead = true;
      parts(end, h.part === 2 ? 0xffffff : 0xff4060, 5, 2, 0.04, 0.3);
    } else if (h.t < w.range - 0.1) { parts(end, 0xcbbd9e, 3, 2, 0.035, 0.35); glow(end, 0xffd890, 0.25, 0.08); if (Q !== 'low') decal(end, h.n); }
  }
  for (const s in dmgTo) { const d = Math.round(dmgTo[s]); e.dmg += d; e.ult = Math.min(100, e.ult + d * 0.12); hitEnt(e.slot, +s, d, anyHead); }
  if (e === ME && Object.keys(dmgTo).length) hitMark(anyHead);
  e.shotT = now();
}
function muzzleOf(e) { const v = eyeOf(e, new THREE.Vector3()); v.y -= 0.25; const d = dirOf(e.ry, e.rx, new THREE.Vector3()); const r = new THREE.Vector3(Math.cos(e.ry), 0, -Math.sin(e.ry)); return v.addScaledVector(d, 0.85).addScaledVector(r, 0.15); }
function remoteShotFX(e, n) {
  const w = W[e.cur] || W.rifle; const eye = eyeOf(e, new THREE.Vector3()); const mz = muzzleOf(e);
  for (let p = 0; p < Math.min(n * w.pel, 4); p++) { const d = dirOf(e.ry + rnd(-w.sp, w.sp) * 2, e.rx + rnd(-w.sp, w.sp) * 2, new THREE.Vector3()).normalize(); const t = rayWorld(eye, d, w.range); const end = eye.clone().addScaledVector(d, t); tracer(mz, end, w.col); if (p === 0) { parts(end, 0xcbbd9e, 2, 2, 0.035, 0.3); nearMiss(eye, d, t); } }
  glow(mz, 0xffc070, 0.7, 0.05); sfx(e.cur, distVol(e.pos, 60)); e.shotT = now();
}

/* ── 피해 ── */
function hitEnt(from, to, dmg, head) {
  const v = G.ents[to]; if (!v) return;
  if (local(v)) damage(v, dmg, from, head); else emit({ k: 'h', f: from, t: to, d: dmg, hd: head ? 1 : 0 });
  if (v.C) hitFlash(v.C);
}
function damage(v, dmg, from, head, src) {
  if (!v.alive || v.prot > 0 || !G || G.over || !G.live) return;
  if (v.armor > 0) { const ab = Math.min(v.armor, dmg * 0.66); v.armor -= ab; dmg -= ab; }
  v.hp -= dmg; v.lastDmg = now();
  const a = G.ents[from];
  if (v === ME) { sfx('hurt', 0.8); hurtFX(dmg, a); }
  if (v.ctrl === 'bot' && v.brain && a) { v.brain.aggro = from; v.brain.last = a.pos.clone(); v.brain.react = Math.min(v.brain.react, 0.2); }
  if (v.hp <= 0) { v.hp = 0; v.alive = false; v.respT = RESPAWN; v.rlT = 0; emit({ k: 'k', f: from, t: v.slot, w: src || (a ? a.cur : 'rifle'), hd: head ? 1 : 0, kh: a ? Math.round(a.hp) : 0 }); }
}
function emit(ev) { if (G.net) net.push(ev); else onEvent(ev); }
let multi = { n: 0, t: 0 };
function onEvent(ev) {
  if (!G) return;
  if (ev.k === 'h') { const v = G.ents[ev.t]; if (v && local(v)) damage(v, ev.d, ev.f, ev.hd); if (v && v.C) hitFlash(v.C); }
  else if (ev.k === 'k') {
    const a = G.ents[ev.f], v = G.ents[ev.t]; if (!a || !v) return;
    const first = !G.firstBlood; G.firstBlood = true;
    a.kills++; v.deaths++; if (a.team !== v.team) G.score[a.team]++;
    a.streak++; v.streak = 0;
    v.alive = false; v.hp = 0; v.diedAt = now(); v.killedBy = a.slot;
    if (local(a)) { a.ult = Math.min(100, a.ult + 18); if (a.cur === 'blade') a.ammo.blade = W.blade.mag; }
    feed(a, v, ev.w, ev.hd);
    // 적 팀 전멸 (같은 시점에 셋 다 죽음)
    const vTeam = G.ents.filter(o => o && o.team === v.team); const wiped = vTeam.length >= 2 && vTeam.every(o => !o.alive);
    const aceByA = wiped && vTeam.length >= 3 && vTeam.every(o => o.killedBy === a.slot && now() - o.diedAt < 12);
    if (a === ME) {
      const t = now(); multi.n = t - multi.t < 4.5 ? multi.n + 1 : 1; multi.t = t;
      if (aceByA) { killBanner(5, ev.hd, '에이스!'); sfx('ace', 1); shake = Math.max(shake, 0.15); }
      else { killBanner(multi.n, ev.hd, first ? '퍼스트 블러드' : null); sfx('kill', 1, multi.n); if (first) setTimeout(() => sfx('fb', 0.8), 260); }
      if (!aceByA && [3, 5, 7, 10].includes(a.streak)) setTimeout(() => { center({ 3: '🔥 3연속 처치!', 5: '🔥 폭주 중! 5연속', 7: '💀 막을 수 없어! 7연속', 10: '👑 전설! 10연속' }[a.streak], '#ffb347'); sfx('streak', 0.8); }, 500);
    } else if (wiped) {
      if (v.team !== ME.team) { center(aceByA ? `${a.name} 에이스!` : '적 팀 전멸!', '#7fd0ff'); sfx(aceByA ? 'ace' : 'wipe', 0.7); }
      else { center('우리 팀 전멸…', '#ff7080'); sfx('lose1', 0.7); }
    } else if (first && a.team === ME.team) { center(`퍼스트 블러드 — ${a.name}`, '#7fd0ff'); }
    if (v === ME) { deathInfo(a, ev); }
    updTop();
  } else if (ev.k === 'sk') skillFX(ev);
  else if (ev.k === 'e') endMatch(ev);
}

/* ───────── 스킬 ───────── */
function aimPoint(e, max, ground) {
  const eye = eyeOf(e, new THREE.Vector3()), d = dirOf(e.ry, e.rx, new THREE.Vector3());
  const t = rayWorld(eye, d, max); const p = eye.clone().addScaledVector(d, Math.max(0, t - 0.4));
  if (ground) p.y = groundAt(p.x, p.z, p.y + 0.3, 0.2);
  return p;
}
function canSkill(e, k) {
  if (!e.alive || !G || !G.live) return false;
  if (k === 'x') return e.ult >= 100;
  if (k === 'q') return e.agent === 'wind' ? e.chQ > 0 : e.cdQ <= 0;
  return e.cdE <= 0;
}
const SKN = { wind: { q: 'dash', e: 'updraft', x: 'blade' }, blaze: { q: 'flash', e: 'pulse', x: 'strike' }, guard: { q: 'heal', e: 'wall', x: 'fort' }, shade: { q: 'smoke', e: 'molly', x: 'dark' } };
function useSkill(e, k, tgt) {
  if (!canSkill(e, k)) { if (e === ME) sfx('click'); return; }
  const A = AG[e.agent];
  if (k === 'q') { if (e.agent === 'wind') { e.chQ--; if (e.cdQ <= 0) e.cdQ = A.q.cd; } else e.cdQ = A.q.cd; }
  if (k === 'e') e.cdE = A.e.cd;
  if (k === 'x') e.ult = 0;
  const name = SKN[e.agent][k];
  const ev = { k: 'sk', s: name, f: e.slot, ts: Math.round(clock()) };
  const P = (max, ground) => { const p = tgt ? tgt.clone() : aimPoint(e, max, ground); if (ground) p.y = groundAt(p.x, p.z, p.y + 0.3, 0.2); return p; };
  switch (name) {
    case 'dash': { let dx = 0, dz = 0; if (e === ME) { const m = moveInput(); dx = m.x; dz = m.z; } else dx = Math.random() < 0.5 ? -1 : 1; if (!dx && !dz) dz = -1; const s = Math.sin(e.ry), c = Math.cos(e.ry); const L = Math.hypot(dx, dz); dx /= L; dz /= L; e.vel.x = (dx * c + dz * s) * 24; e.vel.z = (-dx * s + dz * c) * 24; e.dashT = 0.16; if (e === ME) VM.land = -0.6; break; }
    case 'updraft': e.vel.y = 12; e.onG = false; break;
    case 'blade': e.ammo.blade = W.blade.mag; e.bladeT = 18; swap(e, 'blade', true); break;
    case 'flash': Object.assign(ev, xyz(P(16))); break;
    case 'pulse': Object.assign(ev, xyz(e.pos)); break;
    case 'strike': Object.assign(ev, xyz(P(70, true))); break;
    case 'heal': Object.assign(ev, xyz(e.pos)); break;
    case 'wall': { const d = dirOf(e.ry, 0, new THREE.Vector3()); Object.assign(ev, xyz(P(22, true)), { ax: Math.abs(d.x) > Math.abs(d.z) ? 1 : 0 }); break; }
    case 'smoke': Object.assign(ev, xyz(P(36))); break;
    case 'molly': Object.assign(ev, xyz(P(24, true))); break;
  }
  emit(ev);
  if (e === ME && k === 'x') sfx('ult');
}
const xyz = p => ({ x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2) });
function skillFX(ev) {
  const e = G.ents[ev.f]; if (!e) return; const team = e.team;
  const P = new THREE.Vector3(ev.x ?? e.pos.x, ev.y ?? 0, ev.z ?? e.pos.z);
  const delay = Math.max(0, (ev.ts || clock()) - clock());
  const eye = eyeOf(e, new THREE.Vector3()); const A = AG[e.agent];
  switch (ev.s) {
    case 'dash': parts(e.pos.clone().setY(e.pos.y + 1), 0xdffcff, 12, 3, 0.05, 0.4, 2); sfx('dash', e === ME ? 0.8 : distVol(e.pos, 40)); break;
    case 'updraft': ring(e.pos, 0.3, 2.5, 0x9ff7ff, 0.5); parts(e.pos.clone(), 0xdffcff, 14, 2, 0.05, 0.5, -6); sfx('dash', e === ME ? 0.8 : distVol(e.pos, 40)); break;
    case 'blade': glow(eye, A.col, 2, 0.6); sfx('ult', distVol(e.pos, 50)); if (e === ME) center('🗡️ 칼바람!', '#7ff6ff'); else if (ME && enemyOf(e, ME)) center(`⚠ ${e.name} 궁극기!`, '#ff8090'); break;
    case 'flash': {
      const fly = 0.55; flyOrb(eye, P, 0xffffff, fly, 1.0);
      setTimeout(() => {
        if (!G) return; glow(P, 0xffffff, 9, 0.35); sfx('flash', distVol(P, 50));
        for (const o of G.ents) {
          if (!o || !local(o) || !o.alive || o.team === team) continue;
          const oe = eyeOf(o, new THREE.Vector3()); const to = P.clone().sub(oe); const d = to.length(); if (d > 40) continue; to.divideScalar(d);
          if (!los(oe, P)) continue; const f = dirOf(o.ry, o.rx, new THREE.Vector3()).dot(to);
          const dur = f > 0.35 ? 2.4 : f > -0.2 ? 1.0 : 0.25; o.blind = Math.max(o.blind, dur);
          if (o === ME) blindFX(dur);
        }
      }, delay + fly * 1000);
      break;
    }
    case 'pulse':
      ring(P, 0.5, 30, A.col, 1.1, 0.9); sfx('pulse', distVol(P, 60));
      for (const o of G.ents) if (o && o.alive && o.team !== team && o.pos.distanceTo(P) < 30) { o.reveal = 4; o.seenT = now() + 4; for (const b of G.ents) if (b && b.ctrl === 'bot' && b.team === team && b.brain) b.brain.last = o.pos.clone(); }
      if (ME && ME.team === team) center('📡 적 위치 표시!', '#ffb070');
      break;
    case 'strike': {
      const z = { k: 'strike', p: P, team, f: ev.f, t: (delay / 1000) + 2 };
      z.mk = new THREE.Mesh(new THREE.RingGeometry(6.3, 7, 48), new THREE.MeshBasicMaterial({ color: 0xff4020, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
      z.mk.rotation.x = -Math.PI / 2; z.mk.position.copy(P).setY(P.y + 0.06); scene.add(z.mk);
      z.in = new THREE.Mesh(new THREE.CircleGeometry(7, 48), new THREE.MeshBasicMaterial({ color: 0xff3010, transparent: true, opacity: 0.18, depthWrite: false })); z.in.rotation.x = -Math.PI / 2; z.in.position.copy(P).setY(P.y + 0.05); scene.add(z.in);
      ZONES.push(z); sfx('warn', 0.8); if (ME && ME.team !== team) center('⚠ 포격 경고! 피해!', '#ff6040');
      break;
    }
    case 'heal':
      sfx('heal', distVol(P, 40)); ring(P, 0.5, 6, 0x7dff8a, 0.8);
      for (const o of G.ents) if (o && o.alive && o.team === team && o.pos.distanceTo(P) < 6.5) { parts(o.pos.clone().setY(o.pos.y + 1), 0x7dff8a, 10, 1.2, 0.06, 0.9, -2); if (local(o)) o.hot = Math.max(o.hot, 3); }
      break;
    case 'wall': {
      const w = ev.ax ? { w: 0.45, d: 4.6 } : { w: 4.6, d: 0.45 };
      const b = addDynBox({ x0: P.x - w.w / 2, x1: P.x + w.w / 2, z0: P.z - w.d / 2, z1: P.z + w.d / 2, y0: P.y, y1: P.y + 2.6, c: 'skill' });
      const m = boxMesh(b, new THREE.MeshLambertMaterial({ color: 0x67d86a, emissive: 0x1f6a24, transparent: true, opacity: 0.88 }));
      m.scale.y = 0.01; scene.add(m); ZONES.push({ k: 'wall', b, m, t: 10 + delay / 1000, grow: 0 });
      sfx('wall', distVol(P, 50)); parts(P.clone().setY(P.y + 0.3), 0x9cff9c, 14, 3, 0.07, 0.5);
      break;
    }
    case 'fort':
      sfx('ult', 0.9);
      for (const o of G.ents) if (o && o.team === team && o.alive) { glow(o.pos.clone().setY(o.pos.y + 1), 0x7dff8a, 3, 1); parts(o.pos.clone().setY(o.pos.y + 0.2), 0x7dff8a, 16, 1.5, 0.07, 1.2, -4); if (local(o)) { o.hp = HP; o.armor = 50; } }
      if (ME && ME.team === team) center('🏰 요새! 체력 회복 + 방어막', '#7dff8a');
      break;
    case 'smoke': {
      const fly = 0.6; flyOrb(eye, P, A.col, fly, 1.5);
      setTimeout(() => {
        if (!G) return; sfx('smoke', distVol(P, 50));
        const s = { x: P.x, y: P.y + 0.6, z: P.z, r: 4.6, until: performance.now() + 12000 }; SMOKES.push(s);
        const m = new THREE.Mesh(new THREE.SphereGeometry(4.6, 24, 16), smokeMat(A.col)); m.position.set(s.x, s.y, s.z); m.scale.setScalar(0.1); m.renderOrder = 4; scene.add(m);
        ZONES.push({ k: 'smoke', s, m, t: 12, grow: 0 });
      }, delay + fly * 1000);
      break;
    }
    case 'molly': {
      const fly = 0.5; flyOrb(eye, P, 0xb070ff, fly, 1.3);
      setTimeout(() => {
        if (!G) return;
        const m = new THREE.Mesh(new THREE.CircleGeometry(4.2, 40), new THREE.MeshBasicMaterial({ color: 0xa040ff, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.copy(P).setY(P.y + 0.05); scene.add(m);
        ZONES.push({ k: 'molly', p: P.clone(), m, team, f: ev.f, t: 5, pt: 0 }); sfx('smoke', distVol(P, 40));
      }, delay + fly * 1000);
      break;
    }
    case 'dark':
      sfx('ult', 0.9);
      for (const o of G.ents) if (o && local(o) && o.alive && o.team !== team) o.dark = 5;
      if (ME && ME.team !== team) center('🕳️ 앞이 어두워졌어!', '#c9a8ff'); else if (ME) center('🌑 암흑! 적 시야 차단', '#c9a8ff');
      break;
  }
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
    const z = ZONES[i]; z.t -= dt;
    if (z.k === 'strike') {
      const pulse = 0.5 + 0.5 * Math.sin(now() * 18); z.mk.material.opacity = 0.5 + pulse * 0.4; z.in.material.opacity = 0.12 + clamp(1 - z.t / 2, 0, 1) * 0.3;
      if (z.t <= 0) {
        scene.remove(z.mk, z.in); sfx('boom', clamp(1.3 - (ME ? ME.pos.distanceTo(z.p) : 30) / 80, 0.2, 1));
        glow(z.p.clone().setY(z.p.y + 1.5), 0xffa040, 16, 0.6); parts(z.p.clone().setY(z.p.y + 0.5), 0xff8030, 40, 9, 0.12, 0.9); parts(z.p.clone().setY(z.p.y + 0.5), 0x444444, 20, 5, 0.18, 1.4, 3);
        ring(z.p, 1, 9, 0xffb060, 0.5);
        if (ME) shake = Math.max(shake, clamp(1 - ME.pos.distanceTo(z.p) / 30, 0, 1) * 0.6);
        for (const o of G.ents) { if (!o || !local(o) || !o.alive || o.team === z.team) continue; const d = o.pos.distanceTo(z.p); if (d < 7.2) damage(o, Math.round(135 * (1 - 0.55 * d / 7.2)), z.f, false, 'strike'); }
        ZONES.splice(i, 1);
      }
    } else if (z.k === 'wall') {
      z.grow = Math.min(1, z.grow + dt * 5); z.m.scale.y = Math.max(0.01, z.grow); z.m.position.y = z.b.y0 + (z.b.y1 - z.b.y0) * z.grow / 2;
      if (z.t < 1) z.m.material.opacity = 0.88 * Math.max(0, z.t);
      if (z.t <= 0) { removeDynBox(z.b); scene.remove(z.m); ZONES.splice(i, 1); }
    } else if (z.k === 'smoke') {
      z.grow = Math.min(1, z.grow + dt * 2.5); z.m.scale.setScalar(0.1 + 0.9 * (1 - Math.pow(1 - z.grow, 3))); z.m.material.uniforms.t.value += dt;
      if (z.t < 1.2) z.m.material.uniforms.a.value = Math.max(0, z.t / 1.2);
      if (z.t <= 0) { scene.remove(z.m); const j = SMOKES.indexOf(z.s); if (j >= 0) SMOKES.splice(j, 1); ZONES.splice(i, 1); }
    } else if (z.k === 'molly') {
      z.pt -= dt; if (z.pt <= 0) { z.pt = 0.08; parts(z.p.clone().add(new THREE.Vector3(rnd(-3.5, 3.5), 0.1, rnd(-3.5, 3.5))), 0xc080ff, 1, 0.5, 0.08, 1, -2); }
      z.m.material.opacity = 0.35 + Math.sin(now() * 8) * 0.08; if (z.t < 0.6) z.m.material.opacity *= Math.max(0, z.t / 0.6);
      for (const o of G.ents) {
        if (!o || !local(o) || !o.alive || o.team === z.team) continue;
        const dx = o.pos.x - z.p.x, dz = o.pos.z - z.p.z;
        if (dx * dx + dz * dz < 4.2 * 4.2 && Math.abs(o.pos.y - z.p.y) < 1.5) { o._acc = (o._acc || 0) + 34 * dt; if (o._acc >= 6) { const d = Math.floor(o._acc); o._acc -= d; damage(o, d, z.f, false, 'molly'); } }
      }
      if (z.t <= 0) { scene.remove(z.m); ZONES.splice(i, 1); }
    }
  }
}
function clearZones() { for (const z of ZONES) { if (z.m) scene.remove(z.m); if (z.mk) scene.remove(z.mk, z.in); if (z.b) removeDynBox(z.b); } ZONES.length = 0; SMOKES.length = 0; }

/* ───────── 입력 ───────── */
const K = {}; let mdx = 0, mdy = 0, fireHeld = false, locked = false, wantJump = false, vmdx = 0, vmdy = 0;
const TT = { joy: null, look: null, fire: null, mx: 0, my: 0, crouch: false };
function moveInput() {
  let x = 0, z = 0;
  if (K.KeyW || K.ArrowUp) z -= 1; if (K.KeyS || K.ArrowDown) z += 1; if (K.KeyA || K.ArrowLeft) x -= 1; if (K.KeyD || K.ArrowRight) x += 1;
  x += TT.mx; z += TT.my; const L = Math.hypot(x, z); if (L > 1) { x /= L; z /= L; } return { x, z };
}
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return; K[e.code] = true;
  if (!G || !ME) return;
  if (e.code === 'Space') { wantJump = true; e.preventDefault(); }
  if (e.code === 'Tab') { e.preventDefault(); showBoard(true); }
  if (e.repeat) return;
  if (e.code === 'KeyR') reload(ME);
  if (e.code === 'Digit1') swap(ME, ME.prim); if (e.code === 'Digit2') swap(ME, 'pistol'); if (e.code === 'Digit3' && ME.bladeT > 0) swap(ME, 'blade');
  if (e.code === 'KeyQ') useSkill(ME, 'q'); if (e.code === 'KeyE') useSkill(ME, 'e'); if (e.code === 'KeyX') useSkill(ME, 'x');
});
addEventListener('keyup', e => { K[e.code] = false; if (e.code === 'Tab') showBoard(false); });
addEventListener('wheel', () => { if (!G || !ME || !locked) return; swap(ME, ME.cur === 'pistol' ? ME.prim : 'pistol'); }, { passive: true });
cv.addEventListener('mousedown', e => {
  if (!G || TOUCH) return; ac();
  if (!locked) { lockMouse(); return; }
  if (e.button === 0) fireHeld = true;
  if (e.button === 2) ads = S.adsHold ? true : !ads;
});
addEventListener('mouseup', e => { if (e.button === 0) fireHeld = false; if (e.button === 2 && S.adsHold) ads = false; });
cv.addEventListener('contextmenu', e => e.preventDefault());
function lockMouse() { try { const p = cv.requestPointerLock({ unadjustedMovement: true }); if (p && p.catch) p.catch(() => { try { cv.requestPointerLock(); } catch (e) {} }); } catch (e) { try { cv.requestPointerLock(); } catch (e2) {} } }
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === cv;
  if (!locked) { fireHeld = false; ads = false; }
  if (G && !TOUCH) { $('lockHint').hidden = locked || !!G.over || !$('pause').hidden || !$('set').hidden; if (!locked && !G.over && G.started && $('set').hidden) $('pause').hidden = false; }
});
addEventListener('mousemove', e => { if (locked) { mdx += e.movementX; mdy += e.movementY; } });

function setupTouch() {
  const joy = $('joy'), knob = joy.querySelector('i');
  const btn = (id, fn) => { const b = $(id); b.addEventListener('touchstart', ev => { ev.preventDefault(); ev.stopPropagation(); ac(); if (G && ME) fn(ev); }, { passive: false }); };
  btn('mJump', () => wantJump = true); btn('mRel', () => reload(ME)); btn('mAds', () => { ads = !ads; });
  btn('mCrouch', () => { TT.crouch = !TT.crouch; $('mCrouch').classList.toggle('on', TT.crouch); });
  btn('mSwap', () => swap(ME, ME.cur === 'pistol' ? ME.prim : ME.cur === 'blade' ? ME.prim : 'pistol'));
  btn('mQ', () => useSkill(ME, 'q')); btn('mE', () => useSkill(ME, 'e')); btn('mX', () => useSkill(ME, 'x'));
  btn('bMenu', () => openPause()); btn('bBoard', () => showBoard($('board').hidden));
  addEventListener('touchstart', e => {
    if (!G) return; ac();
    for (const t of e.changedTouches) {
      const el = t.target;
      if (el.closest && el.closest('#mFire')) { TT.fire = t.identifier; fireHeld = true; if (TT.look == null) { TT.look = t.identifier; TT.lx = t.clientX; TT.ly = t.clientY; } continue; }
      if (el.closest && el.closest('button, .scr, #dead, #set')) continue;
      if (t.clientX < innerWidth * 0.4 && TT.joy == null) { TT.joy = t.identifier; TT.jx = t.clientX; TT.jy = t.clientY; joy.style.left = (t.clientX - 65) + 'px'; joy.style.top = (t.clientY - 65) + 'px'; joy.style.bottom = 'auto'; knob.style.transform = ''; joy.classList.add('on'); }
      else if (TT.look == null) { TT.look = t.identifier; TT.lx = t.clientX; TT.ly = t.clientY; }
    }
  }, { passive: false });
  addEventListener('touchmove', e => {
    if (!G) return; if (!(e.target.closest && e.target.closest('#set, .scr'))) e.preventDefault();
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
  if (!e || !e.alive || e.rlT > 0 || e.cur === 'blade' || e.equipT > 0) return; const w = W[e.cur];
  if (e.ammo[e.cur] >= w.mag) return;
  e.rlT = w.rl; e.rlMax = w.rl; e.spray = 0;
  if (e === ME) { ads = false; sfx('rel1'); setTimeout(() => { if (ME === e && e.rlT > 0) sfx('rel1'); }, w.rl * 420); setTimeout(() => { if (ME === e && e.rlT > 0) sfx('rel2'); }, w.rl * 720); }
}
function swap(e, key, force) {
  if (!e || !e.alive || (e.cur === key && !force)) return; if (key === 'blade' && e.bladeT <= 0) return;
  e.cur = key; e.rlT = 0; e.equipT = 0.32; e.spray = 0; if (e === ME) { ads = false; sfx('equip'); VM.setGun(key); }
}

/* ───────── 내 조작 ───────── */
let shake = 0;
const STEPDOWN = 0.45;
function stepMe(dt) {
  const e = ME;
  if (!e.alive) { mdx = mdy = 0; return; }
  const w = W[e.cur];
  // 감도: 발로란트와 같은 공식 (0.07° × 감도). 조준 시엔 배율 ÷ 확대율
  const zoom = adsK > 0.5 ? w.zoom : 1;
  const base = TOUCH ? 0.0045 * S.tsens : 0.07 * S.sens * Math.PI / 180;
  const sens = base * (zoom > 1.01 ? S.adsMul / zoom : 1);
  vmdx = mdx; vmdy = mdy;
  e.ry -= mdx * sens; e.rx = clamp(e.rx - mdy * sens, -1.5, 1.5); mdx = mdy = 0;
  if (!G.live) { e.vel.x = e.vel.z = 0; physics(e, dt); return; }
  if (e.rlT > 0 || e.equipT > 0.12) ads = false; // 재장전·무기 꺼내는 중엔 조준 불가
  e.walk = !!(K.ShiftLeft || K.ShiftRight); const wantC = !!(K.KeyC || K.ControlLeft || TT.crouch);
  if (!(!wantC && e.crouch && ceilAt(e.pos.x, e.pos.z, e.pos.y, 1.8) < e.pos.y + 1.8)) e.crouch = wantC;
  const m = moveInput();
  let sp = e.crouch ? CROUCH : e.walk ? WALK : RUN; if (ads) sp *= w.scope ? 0.55 : 0.78; if (e.cur === 'pistol' || e.cur === 'blade') sp *= 1.04; if (e.cur === 'sniper') sp *= 0.95;
  const s = Math.sin(e.ry), c = Math.cos(e.ry);
  const tx = (m.x * c + m.z * s) * sp, tz = (-m.x * s + m.z * c) * sp;
  e.fwd = m.z <= 0 ? 1 : -1;
  if (e.dashT > 0) e.dashT -= dt; else { const acc = e.onG ? 16 : 3.5; e.vel.x += (tx - e.vel.x) * Math.min(1, acc * dt); e.vel.z += (tz - e.vel.z) * Math.min(1, acc * dt); }
  if (wantJump && e.onG && !e.crouch) { e.vel.y = JUMP; e.onG = false; sfx('jump', 0.6); } wantJump = false;
  const wasAir = !e.onG; const vy = e.vel.y;
  physics(e, dt);
  if (wasAir && e.onG && vy < -4) { VM.land = clamp(-vy / 12, 0, 1); sfx('step', 0.6); }
  if (e.onG && Math.hypot(e.vel.x, e.vel.z) > 4 && !e.walk && !e.crouch) { e.stepT -= dt; if (e.stepT <= 0) { e.stepT = 0.34; sfx('step', 0.25); } }
  let trig = fireHeld;
  const onEnemy = aimOnEnemy(e);
  if (S.auto && TOUCH && !trig) trig = onEnemy;
  $('xh').classList.toggle('on', onEnemy);
  if (trig && (w.auto || !e.trig) && e.fireT <= 0 && e.rlT <= 0 && e.equipT <= 0) {
    if (e.ammo[e.cur] <= 0) { if (e.cur === 'blade') { e.bladeT = 0; swap(e, e.prim); } else reload(e); }
    else {
      e.ammo[e.cur]--; e.fireT = w.rof; e.seq++;
      shoot(e); sfx(e.cur, 0.75); VM.fire(); lastFire = now();
      punchX += w.kick * (ads ? 0.65 : 1) * (e.crouch ? 0.8 : 1); punchY += rnd(-w.kx, w.kx) + (e.spray > w.spray * 6 ? rnd(-w.kx, w.kx) * 2 : 0);
      e.spray = Math.min(0.06, e.spray + w.spray);
      muzzleLight.position.copy(VM.muzzleWorld(new THREE.Vector3())); muzzleLight.intensity = 2.5;
      if (e.cur !== 'blade' && e.cur !== 'shotgun') { const ej = VM.ejectWorld(new THREE.Vector3()); const r = new THREE.Vector3(Math.cos(e.ry), 0, -Math.sin(e.ry)); shell(ej, r.multiplyScalar(rnd(1.5, 2.5)).setY(rnd(1.5, 2.5))); }
      if (w.scope) setTimeout(() => { if (ME === e) ads = false; }, 150);
      if (e.ammo[e.cur] <= 0 && e.cur !== 'blade') setTimeout(() => reload(e), 220);
      if (e.cur === 'blade' && e.ammo.blade <= 0) setTimeout(() => { if (ME === e && e.cur === 'blade' && e.ammo.blade <= 0) { e.bladeT = 0; swap(e, e.prim); } }, 600);
    }
  }
  e.trig = trig;
  if (now() - lastFire > 0.12) { const k = Math.min(1, dt * 7); punchX -= punchX * k; punchY -= punchY * k; }
}
let aimCache = { t: 0, v: false };
function aimOnEnemy(e) {
  const t = now(); if (t - aimCache.t < 0.05) return aimCache.v; aimCache.t = t;
  const eye = eyeOf(e, new THREE.Vector3()), d = dirOf(e.ry + punchY, e.rx + punchX, new THREE.Vector3());
  const h = hitTest(e, eye, d, W[e.cur].range); let v = !!h.hitE;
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
  e.spd = dt > 0 ? Math.hypot(p.x - ox, p.z - oz) / dt : 0;
}

/* ───────── 봇 ───────── */
function brainOf(e) {
  if (!e.brain) e.brain = { tgt: null, path: [], pathT: 0, react: 0.6, strafe: 1, strT: 0, err: LVL[G.lvl].err * rnd(0.8, 1.2), aggro: -1, jumpT: 0, seeT: 0, last: null, skT: rnd(1, 3), crT: 0, aimOff: new THREE.Vector2() };
  return e.brain;
}
function stepBot(e, dt) {
  const b = brainOf(e), L = LVL[G.lvl];
  if (!e.alive) return;
  if (!G.live) { e.vel.x = e.vel.z = 0; physics(e, dt); return; }
  const w = W[e.cur]; const eye = eyeOf(e, new THREE.Vector3());
  const range = e.dark > 0 ? 8 : 60;
  b.seeT -= dt;
  if (b.seeT <= 0) {
    b.seeT = 0.22; let best = null, bd = 1e9;
    if (e.blind <= 0) for (const o of G.ents) {
      if (!o || !enemyOf(o, e) || !o.alive) continue;
      const d = o.pos.distanceTo(e.pos); if (d > range) continue;
      const to = Math.atan2(-(o.pos.x - e.pos.x), -(o.pos.z - e.pos.z)); const fov = Math.abs(angD(e.ry, to)) < 1.4 || d < 6 || o.slot === b.aggro || o.reveal > 0;
      if (!fov) continue;
      const vis = los(eye, { x: o.pos.x, y: o.pos.y + (o.crouch ? 1.1 : 1.45), z: o.pos.z }) || los(eye, { x: o.pos.x, y: o.pos.y + 0.6, z: o.pos.z });
      const score = d - (o.slot === b.aggro ? 15 : 0);
      if (vis && score < bd) { bd = score; best = o; }
    }
    if (best && best !== b.tgt) { b.react = L.react * rnd(0.8, 1.4); b.aimOff.set(rnd(-0.25, 0.25), rnd(-0.12, 0.18)); }
    if (best) b.last = best.pos.clone();
    b.tgt = best;
  }
  if (e.ammo[e.cur] <= 0 && e.rlT <= 0) { if (e.cur === 'blade') { e.bladeT = 0; swap(e, e.prim); } else reload(e); }
  let mvx = 0, mvz = 0; const T = b.tgt;
  b.skT -= dt;
  if (T && T.alive) {
    const tp = T.pos; const dx = tp.x - e.pos.x, dz = tp.z - e.pos.z, dist = Math.hypot(dx, dz);
    b.aimOff.multiplyScalar(Math.max(0, 1 - dt * 2.2));
    const aimY = tp.y + (T.crouch ? 1.1 : 1.45) + b.aimOff.y * dist * 0.1;
    const want = Math.atan2(-dx, -dz) + b.aimOff.x * 0.3, wantX = Math.atan2(aimY - (e.pos.y + eyeH(e)), dist);
    const dy = angD(e.ry, want);
    e.ry += clamp(dy * Math.min(1, dt * 12), -L.turn * dt, L.turn * dt); e.rx += clamp((wantX - e.rx) * Math.min(1, dt * 12), -L.turn * dt, L.turn * dt);
    const pref = e.cur === 'shotgun' ? 5 : e.cur === 'sniper' ? 24 : e.cur === 'smg' ? 9 : 14;
    const fwd = dist > pref + 3 ? 1 : dist < pref - 4 ? -0.7 : 0;
    b.strT -= dt; if (b.strT <= 0) { b.strT = rnd(0.35, 1.2); b.strafe = Math.random() < 0.5 ? -1 : 1; if (Math.random() < 0.12 && e.onG) e.vel.y = JUMP; b.crT = Math.random() < 0.15 ? rnd(0.5, 1.2) : 0; b.stop = Math.random() < 0.35; }
    b.crT -= dt; e.crouch = b.crT > 0;
    const s = Math.sin(e.ry), c = Math.cos(e.ry); const stop = b.stop && b.react <= 0 ? 0.2 : 1;
    mvx = (-s * fwd + c * b.strafe * 0.85) * stop; mvz = (-c * fwd - s * b.strafe * 0.85) * stop;
    b.react -= dt;
    if (b.react <= 0 && Math.abs(dy) < 0.12 && dist < w.range * 0.9 && e.fireT <= 0 && e.rlT <= 0 && e.equipT <= 0 && e.blind <= 0) {
      if (e.ammo[e.cur] > 0) { e.ammo[e.cur]--; e.fireT = w.rof * (w.auto ? rnd(1, 1.5) : rnd(1.2, 2.2)); e.seq++; e.spray = Math.min(0.05, e.spray + w.spray); shoot(e); sfx(e.cur, distVol(e.pos, 60)); }
    }
    if (b.skT <= 0) {
      b.skT = rnd(1.2, 2.5);
      if (Math.random() < L.skill) {
        const ag = e.agent;
        if (ag === 'wind') { if (canSkill(e, 'x')) useSkill(e, 'x'); else if (canSkill(e, 'q') && Math.random() < 0.5) useSkill(e, 'q'); else if (canSkill(e, 'e') && Math.random() < 0.3) useSkill(e, 'e'); }
        else if (ag === 'blaze') { if (canSkill(e, 'x') && dist > 8) useSkill(e, 'x', tp.clone()); else if (canSkill(e, 'q') && dist < 22) useSkill(e, 'q', tp.clone().lerp(e.pos, 0.3).setY(tp.y + 2)); }
        else if (ag === 'guard') { if (canSkill(e, 'q') && e.hp < 65) useSkill(e, 'q'); else if (canSkill(e, 'e') && e.hp < 55) useSkill(e, 'e', e.pos.clone().lerp(tp, clamp(2.5 / dist, 0, 0.5))); else if (canSkill(e, 'x') && e.hp < 50) useSkill(e, 'x'); }
        else if (ag === 'shade') { if (canSkill(e, 'x')) useSkill(e, 'x'); else if (canSkill(e, 'e') && dist < 22) useSkill(e, 'e', tp.clone()); else if (canSkill(e, 'q') && e.hp < 50) useSkill(e, 'q', e.pos.clone().lerp(tp, 0.5)); }
      }
    }
    b.path = [];
  } else {
    e.crouch = false;
    if (b.skT <= 0) { b.skT = rnd(3, 6); if (e.agent === 'blaze' && canSkill(e, 'e') && Math.random() < L.skill) useSkill(e, 'e'); if (e.agent === 'guard' && e.hp < 70 && canSkill(e, 'q')) useSkill(e, 'q'); }
    b.pathT -= dt;
    if (b.pathT <= 0 || !b.path.length) {
      b.pathT = 3;
      let dest = b.last;
      if (!dest || dest.distanceTo(e.pos) < 2) { b.last = null; const sgn = e.team ? -1 : 1; const [fx, fz] = freeSpot(rnd(-4, 24) * sgn, rnd(-19, 19)); dest = new THREE.Vector3(fx, 0, fz); }
      b.path = astar(e.pos.x, e.pos.z, dest.x, dest.z);
    }
    if (b.path.length) {
      const [px, pz] = b.path[0]; const dx = px - e.pos.x, dz = pz - e.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.7) b.path.shift();
      else { mvx = dx / d; mvz = dz / d; const want = Math.atan2(-dx, -dz); e.ry += clamp(angD(e.ry, want) * Math.min(1, dt * 8), -4.5 * dt, 4.5 * dt); e.rx *= 1 - Math.min(1, dt * 4); }
    }
    if (e.ammo[e.cur] < W[e.cur].mag * 0.4) reload(e);
  }
  const sp = (e.crouch ? CROUCH : RUN) * 0.95;
  if (e.dashT > 0) e.dashT -= dt; else { e.vel.x += (mvx * sp - e.vel.x) * Math.min(1, 10 * dt); e.vel.z += (mvz * sp - e.vel.z) * Math.min(1, 10 * dt); }
  physics(e, dt);
  const mvA = Math.atan2(-e.vel.x, -e.vel.z); e.fwd = Math.abs(angD(e.ry, mvA)) < 1.8 ? 1 : -1;
  if ((mvx || mvz) && e.spd < 1 && e.onG) { b.jumpT += dt; if (b.jumpT > 0.45) { e.vel.y = JUMP; b.jumpT = 0; b.pathT = 0; } } else b.jumpT = 0;
}

function stepEnt(e, dt) {
  e.fireT -= dt; e.prot = Math.max(0, e.prot - dt); e.equipT = Math.max(0, e.equipT - dt); e.reveal = Math.max(0, e.reveal - dt);
  if (now() - e.shotT > 0.15) e.spray = Math.max(0, e.spray - dt * 0.12);
  if (!local(e)) return;
  e.blind = Math.max(0, e.blind - dt); e.dark = Math.max(0, e.dark - dt);
  if (e.rlT > 0) { e.rlT -= dt; if (e.rlT <= 0) { e.ammo[e.cur] = W[e.cur].mag; e.rlT = 0; } }
  if (e.cdQ > 0) { e.cdQ -= dt; if (e.cdQ <= 0 && e.agent === 'wind') { e.chQ = Math.min(2, e.chQ + 1); if (e.chQ < 2) e.cdQ = AG.wind.q.cd; } }
  if (e.cdE > 0) e.cdE -= dt;
  if (e.bladeT > 0) { e.bladeT -= dt; if (e.bladeT <= 0 && e.cur === 'blade') swap(e, e.prim); }
  if (e.alive && G.live) {
    e.ult = Math.min(100, e.ult + dt * 0.45);
    if (e.hot > 0) { e.hot -= dt; e.hp = Math.min(HP, e.hp + 20 * dt); }
    else if (e.hp < HP && now() - e.lastDmg > 5) e.hp = Math.min(HP, e.hp + 12 * dt);
  }
  if (!e.alive && G.live) {
    e.respT -= dt;
    if (e.respT <= 0) {
      if (e.ctrl === 'bot') { if (Math.random() < 0.35) e.prim = PRIMARY[Math.random() * 4 | 0]; } else e.prim = S.w;
      spawnAt(e); if (e === ME) onRespawn();
    }
  }
}

/* 원격: 시간 기준 보간 (약 0.1초 전 모습을 부드럽게 재생) */
function applyRemote(e, s) {
  if (!s || typeof s.t !== 'number') return;
  const sn = e.snaps; if (sn.length && s.t <= sn[sn.length - 1].t) return;
  sn.push(s); if (sn.length > 30) sn.shift();
  if (s.ag && s.ag !== e.agent && AG[s.ag]) { e.agent = s.ag; buildModel(e); }
  e.hp = s.h; e.armor = s.ar || 0; e.cur = W[s.w] ? s.w : e.cur; e.crouch = !!s.c; e.rlFlag = !!s.rl;
  const wasAlive = e.alive; e.alive = !!s.a;
  if (!wasAlive && e.alive) { e.has = false; sn.length = 0; sn.push(s); if (e.C) { e.C.die = 0; e.C.hips.rotation.x = 0; } }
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
  else if (!b) {
    const pr = sn[sn.length - 2]; const ex = pr ? clamp((rt - a.t) / 1000, 0, 0.12) : 0; const dtt = pr ? Math.max(1, a.t - pr.t) / 1000 : 1;
    x = a.x + (pr ? (a.x - pr.x) / dtt * ex : 0); y = a.y; z = a.z + (pr ? (a.z - pr.z) / dtt * ex : 0); r = a.r; p = a.p;
  } else {
    const k = clamp((rt - a.t) / Math.max(1, b.t - a.t), 0, 1);
    x = lerp(a.x, b.x, k); y = lerp(a.y, b.y, k); z = lerp(a.z, b.z, k); r = a.r + angD(a.r, b.r) * k; p = lerp(a.p, b.p, k);
  }
  const ox = e.pos.x, oz = e.pos.z; const sm = Math.min(1, dt * 25);
  e.pos.x += (x - e.pos.x) * sm; e.pos.y += (y - e.pos.y) * sm; e.pos.z += (z - e.pos.z) * sm;
  e.ry += angD(e.ry, r) * sm; e.rx += (p - e.rx) * sm;
  e.spd = lerp(e.spd, Math.hypot(e.pos.x - ox, e.pos.z - oz) / Math.max(dt, 1e-3), Math.min(1, dt * 10));
  if (e.spd > 0.3) { const mvA = Math.atan2(-(e.pos.x - ox), -(e.pos.z - oz)); e.fwd = Math.abs(angD(e.ry, mvA)) < 1.8 ? 1 : -1; }
  e.onG = e.pos.y - groundAt(e.pos.x, e.pos.z, e.pos.y + 0.1) < 0.15;
}
function stateOf(e) { return { t: Math.round(clock()), x: +e.pos.x.toFixed(2), y: +e.pos.y.toFixed(2), z: +e.pos.z.toFixed(2), r: +e.ry.toFixed(3), p: +e.rx.toFixed(3), h: Math.round(e.hp), ar: Math.round(e.armor), a: e.alive ? 1 : 0, w: e.cur, ag: e.agent, q: e.seq, c: e.crouch ? 1 : 0, rl: e.rlT > 0 ? 1 : 0 }; }

/* ───────── HUD ───────── */
function resize() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); drawMiniBase(); }
addEventListener('resize', resize);
function toast(t, ms = 2200) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), ms); }
function center(t, col = '#fff') { const el = $('center'); el.textContent = t; el.style.color = col; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); clearTimeout(center._t); center._t = setTimeout(() => el.textContent = '', 1800); }
function hitMark(head) { const h = $('hm'); h.className = head ? 'hd on' : 'on'; sfx(head ? 'head' : 'hit'); clearTimeout(hitMark._t); hitMark._t = setTimeout(() => h.className = '', 140); }
function hurtFX(dmg, a) {
  const vg = $('vig'); vg.style.opacity = clamp(0.35 + dmg / 70, 0, 0.9); clearTimeout(hurtFX._t); hurtFX._t = setTimeout(() => vg.style.opacity = 0, 220);
  if (a) { const ang = Math.atan2(-(a.pos.x - ME.pos.x), -(a.pos.z - ME.pos.z)); const rel = angD(ME.ry, ang); const d = document.createElement('div'); d.className = 'dmgdir'; d.style.transform = `rotate(${-rel}rad)`; $('dirs').append(d); setTimeout(() => d.remove(), 900); }
  shake = Math.max(shake, 0.12);
}
let blindT = 0;
function blindFX(dur) { blindT = Math.max(blindT, dur); }
function killBanner(n, hd, title) {
  const names = ['', '처치', '더블 킬', '트리플 킬', '쿼드라 킬', '펜타 킬'];
  const k = $('kb'); k.replaceChildren(); k.classList.toggle('ace', title === '에이스!');
  const ic = document.createElement('div'); ic.className = 'kbi'; for (let i = 0; i < Math.min(n, 5); i++) { const s = document.createElement('i'); s.style.animationDelay = (i * 0.06) + 's'; ic.append(s); }
  const t = document.createElement('b'); t.textContent = title || (names[Math.min(n, 5)] + (hd ? ' · 헤드샷' : ''));
  k.append(ic, t); k.classList.remove('on'); void k.offsetWidth; k.classList.add('on');
}
function deathInfo(a, ev) {
  const el = $('dBy'); el.replaceChildren();
  const s1 = document.createElement('div'); s1.className = 'dk'; s1.style.setProperty('--c', '#' + new THREE.Color(AG[a.agent].col).getHexString()); s1.textContent = `${AG[a.agent].ic} ${a.name}`;
  const s2 = document.createElement('div'); s2.className = 'dw2'; s2.textContent = `${(W[ev.w] && W[ev.w].n) || { strike: '포격', molly: '독구름' }[ev.w] || ''}${ev.hd ? ' · 헤드샷' : ''} · 남은 체력 ${ev.kh}`;
  el.append(s1, s2);
}
function feed(a, v, w, hd) {
  const d = document.createElement('div'); if (a === ME || v === ME) d.className = 'me';
  const mk = e => { const s = document.createElement('span'); s.className = e.team === ME.team ? 'al' : 'en'; s.textContent = `${AG[e.agent].ic} ${e.name}`; return s; };
  const mid = document.createElement('span'); mid.className = 'wp'; mid.textContent = ` ${(W[w] && W[w].ic) || (w === 'strike' ? '☄️' : w === 'molly' ? '☠️' : '🔫')}${hd ? ' 🎯' : ''} `;
  d.append(mk(a), mid, mk(v)); const f = $('feed'); f.prepend(d); while (f.children.length > 6) f.lastChild.remove(); setTimeout(() => d.remove(), 6000);
}
function updTop() {
  if (!ME) return;
  $('s0').textContent = G.score[ME.team]; $('s1').textContent = G.score[1 - ME.team];
  for (const side of [0, 1]) {
    const el = $(side ? 'tp1' : 'tp0'); const team = side ? 1 - ME.team : ME.team; el.replaceChildren();
    for (const e of G.ents) { if (!e || e.team !== team) continue; const i = document.createElement('i'); i.textContent = AG[e.agent].ic; i.style.setProperty('--c', '#' + new THREE.Color(AG[e.agent].col).getHexString()); if (!e.alive) i.className = 'dead'; i.title = e.name; el.append(i); }
  }
}
function showBoard(on) {
  $('board').hidden = !on; if (!on || !G) return;
  const tb = $('bT'); tb.replaceChildren();
  const list = G.ents.filter(Boolean).sort((a, b) => (a.team === ME.team ? 0 : 1) - (b.team === ME.team ? 0 : 1) || b.kills - a.kills);
  for (const e of list) { const tr = document.createElement('tr'); tr.className = (e.team === ME.team ? 'al' : 'en') + (e === ME ? ' mine' : ''); for (const v of [AG[e.agent].ic, e.name + (!e.uid || e.ctrl === 'bot' ? ' 🤖' : ''), AG[e.agent].n, e.kills, e.deaths, e.dmg]) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } tb.append(tr); }
}
function onRespawn() { $('dead').hidden = true; ads = false; VM.setAgent(ME.agent); VM.key = ''; VM.setGun(ME.cur); sfx('equip'); }

/* 미니맵 */
const mm = $('mini'), mg = mm.getContext('2d'); let mmBase = null;
function drawMiniBase() {
  const S2 = mm.width = mm.height = TOUCH ? 120 : 176; mmBase = document.createElement('canvas'); mmBase.width = mmBase.height = S2; const g = mmBase.getContext('2d');
  const sc = S2 / (AX * 2 + 4); g.fillStyle = 'rgba(16,20,36,.82)'; g.fillRect(0, 0, S2, S2);
  g.save(); g.translate(S2 / 2, S2 / 2); g.scale(sc, sc);
  g.fillStyle = 'rgba(160,175,200,.25)'; g.fillRect(-AX, -AZ, AX * 2, AZ * 2);
  for (const b of BOX) { if (b.c === 'outer' || b.dyn || b.y0 > 0.5) continue; g.fillStyle = b.y1 > 2 ? '#dfe6f2' : b.y1 > 1.3 ? '#a9b4c8' : '#7c879c'; g.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); }
  g.restore();
}
function drawMini() {
  if (!mmBase || !ME) return; const S2 = mm.width; const sc = S2 / (AX * 2 + 4);
  mg.clearRect(0, 0, S2, S2); mg.drawImage(mmBase, 0, 0); mg.save(); mg.translate(S2 / 2, S2 / 2); mg.scale(sc, sc);
  for (const z of ZONES) {
    if (z.k === 'smoke') { mg.fillStyle = 'rgba(180,150,255,.5)'; mg.beginPath(); mg.arc(z.s.x, z.s.z, z.s.r, 0, 7); mg.fill(); }
    if (z.k === 'strike') { mg.strokeStyle = '#ff5030'; mg.lineWidth = 0.6; mg.beginPath(); mg.arc(z.p.x, z.p.z, 7, 0, 7); mg.stroke(); }
    if (z.k === 'molly') { mg.fillStyle = 'rgba(170,70,255,.4)'; mg.beginPath(); mg.arc(z.p.x, z.p.z, 4.2, 0, 7); mg.fill(); }
    if (z.k === 'wall') { mg.fillStyle = '#7dff8a'; mg.fillRect(z.b.x0, z.b.z0, z.b.x1 - z.b.x0, z.b.z1 - z.b.z0); }
  }
  for (const e of G.ents) {
    if (!e || !e.alive) continue; const ally = e.team === ME.team;
    if (!ally && !(e.seenT > now() || e.reveal > 0)) continue;
    mg.save(); mg.translate(e.pos.x, e.pos.z); mg.rotate(-e.ry);
    if (e === ME) { mg.fillStyle = 'rgba(255,224,102,.15)'; mg.beginPath(); mg.moveTo(0, 0); mg.arc(0, 0, 12, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); mg.fill(); }
    mg.fillStyle = e === ME ? '#ffe066' : ally ? '#4fb0ff' : '#ff4655'; mg.beginPath(); mg.moveTo(0, -1.9); mg.lineTo(1.2, 1); mg.lineTo(-1.2, 1); mg.closePath(); mg.fill();
    mg.restore();
  }
  mg.restore();
}
function updSight() {
  const allies = G.ents.filter(e => e && e.alive && e.team === ME.team);
  for (const o of G.ents) {
    if (!o || !o.alive || o.team === ME.team) continue;
    for (const a of allies) { if (a.pos.distanceTo(o.pos) < 50 && los(eyeOf(a, new THREE.Vector3()), { x: o.pos.x, y: o.pos.y + 1.2, z: o.pos.z })) { o.seenT = now() + 0.6; break; } }
    if (now() - o.shotT < 0.3 && o.pos.distanceTo(ME.pos) < 35) o.seenT = Math.max(o.seenT, now() + 0.5);
  }
}
function abilityHUD() {
  const A = AG[ME.agent];
  const set = (id, cd, max, ch) => { const el = $(id); const r = cd > 0 ? clamp(cd / max, 0, 1) : 0; el.style.setProperty('--cd', (r * 360) + 'deg'); const cool = cd > 0 && !(ch > 0); el.classList.toggle('cool', cool); el.querySelector('em').textContent = cool ? Math.ceil(cd) : ch > 1 ? '×' + ch : ''; };
  set('aQ', ME.agent === 'wind' ? (ME.chQ > 0 ? 0 : ME.cdQ) : ME.cdQ, A.q.cd, ME.agent === 'wind' ? ME.chQ : 0);
  set('aE', ME.cdE, A.e.cd, 0);
  const x = $('aX'); x.style.setProperty('--u', ME.ult + '%'); x.classList.toggle('ready', ME.ult >= 100); x.querySelector('em').textContent = ME.ult >= 100 ? '' : Math.floor(ME.ult) + '%';
  if (ME.ult >= 100 && !ME.ultReady) { ME.ultReady = true; center('궁극기 준비 완료! (X)', '#ffd447'); sfx('ult', 0.5); } if (ME.ult < 100) ME.ultReady = false;
  for (const k of ['q', 'e', 'x']) {
    const el = $('a' + k.toUpperCase()); if (el._a !== ME.agent) { el._a = ME.agent; el.querySelector('span').textContent = A[k].ic; el.title = `${A[k].n} — ${A[k].d}`; }
    const b = $('m' + k.toUpperCase()); if (b) { if (b._a !== ME.agent) { b._a = ME.agent; b.querySelector('span').textContent = A[k].ic; } b.classList.toggle('cool', !canSkill(ME, k)); b.classList.toggle('ready', k === 'x' && ME.ult >= 100); }
  }
}

/* ───────── 경기 시작/진행 ───────── */
function startMatch(cfg) {
  if (G) cleanupMatch();
  G = { mode: cfg.mode, lvl: cfg.lvl || 'normal', ents: [], score: [0, 0], start: cfg.start, net: !!cfg.net, mid: cfg.mid, over: false, live: false, started: false, host: -1, pres: {}, sendT: 0, hcT: 0, sightT: 0, mmT: 0, firstBlood: false };
  ME = null;
  for (let s = 0; s < 6; s++) G.ents[s] = cfg.slots[s] ? newEnt(s, cfg.slots[s]) : null;
  ME = G.ents[cfg.mySlot];
  ME.ctrl = 'me'; ME.agent = S.ag; ME.prim = S.w; buildModel(ME); spawnAt(ME); ME.C.root.visible = false;
  if (!G.net) for (const e of G.ents) if (e && e !== ME) e.ctrl = 'bot';
  for (const e of G.ents) if (e) setOutline(e.C, enemyOf(e, ME), e.team === ME.team);
  showScreen(null); $('hud').hidden = false; document.body.classList.add('playing');
  $('mob').hidden = !TOUCH; $('dead').hidden = true; $('feed').replaceChildren();
  $('goal').textContent = `먼저 ${WIN_K}킬 · ${cfg.mode === 'friendly' ? '친선전 (보상 없음)' : '빠른 대전'}`;
  VM.setAgent(ME.agent); VM.key = ''; VM.setGun(ME.cur); ads = false; fireHeld = false; punchX = punchY = 0; multi = { n: 0, t: 0 };
  clearZones(); updTop(); drawMiniBase();
  if (!TOUCH) $('lockHint').hidden = false;
  if (TOUCH && window.oaLand && !startMatch._land) { startMatch._land = 1; try { oaLand({ playing: () => !!G && !G.over, pause: () => {} }); } catch (e) {} }
  wakeLock(true);
}
function cleanupMatch() {
  if (!G) return;
  for (const e of G.ents) if (e && e.C) scene.remove(e.C.root);
  clearZones(); if (G.net) net.leaveMatch();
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
  if (!G) return;
  const t = clock(); const pre = (G.start - t) / 1000; const cd = $('cd');
  if (pre > 0) { const n = Math.ceil(pre); cd.textContent = n <= 3 ? n : ''; if (n <= 3 && n !== step._n) { sfx('tick'); step._n = n; } if (n > 3) $('center').textContent = '곧 시작해! 스킬은 Q · E · X'; G.live = false; }
  else if (!G.over && !G.live) { G.live = true; G.started = true; cd.textContent = 'GO!'; $('center').textContent = ''; sfx('go'); setTimeout(() => { if (cd.textContent === 'GO!') cd.textContent = ''; }, 800); }
  const left = Math.max(0, MATCH_T - Math.max(0, -pre)); $('tm').textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
  $('tm').classList.toggle('low', left < 30);
  G.hcT -= dt; if (G.hcT <= 0) { G.hcT = 0.5; hostCheck(); }
  for (const e of G.ents) {
    if (!e) continue;
    if (e.ctrl === 'me') stepMe(dt); else if (e.ctrl === 'bot') stepBot(e, dt); else stepRemote(e, dt);
    stepEnt(e, dt);
    if (e !== ME && e.alive && e.onG && e.spd > 4.2 && !e.crouch) { e.stepT -= dt; if (e.stepT <= 0) { e.stepT = 0.36; sfx('step', distVol(e.pos, 22) * 0.6); } }
  }
  stepZones(dt);
  const amHost = !G.net || G.host === ME.slot;
  if (amHost && G.live && !G.over && !G.endSent && (G.score[0] >= WIN_K || G.score[1] >= WIN_K || left <= 0)) { G.endSent = true; emit({ k: 'e', s0: G.score[0], s1: G.score[1] }); }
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
  // HUD
  const hp = Math.max(0, ME.hp); $('hpN').textContent = Math.ceil(hp); $('hpI').style.width = hp + '%'; $('hpBox').classList.toggle('low', hp < 35 && ME.alive);
  $('arN').textContent = ME.armor > 0 ? Math.ceil(ME.armor) : ''; $('arI').style.width = (ME.armor * 2) + '%';
  const w = W[ME.cur]; $('wN').textContent = w.n; $('aN').textContent = ME.rlT > 0 ? '' : ME.ammo[ME.cur]; $('aM').textContent = ME.cur === 'blade' ? '' : '/ ' + w.mag;
  $('aN').classList.toggle('low', ME.ammo[ME.cur] <= Math.ceil(w.mag * 0.25));
  $('rlBar').hidden = !(ME.rlT > 0); if (ME.rlT > 0) $('rlI').style.width = (100 * (1 - ME.rlT / ME.rlMax)) + '%';
  $('w1').classList.toggle('on', ME.cur === ME.prim); $('w2').classList.toggle('on', ME.cur === 'pistol'); $('w1').textContent = `1 ${W[ME.prim].n}`;
  abilityHUD();
  if (!ME.alive && !G.over) { if ($('dead').hidden) { $('dead').hidden = false; wpnButtons($('dW'), S.w, k => { S.w = k; saveS(); }); } $('dTm').textContent = Math.max(1, Math.ceil(ME.respT)); }
  adsK = lerp(adsK, ads && ME.alive ? 1 : 0, Math.min(1, dt * 14));
  const scoped = w.scope && adsK > 0.85; $('scope').style.display = scoped ? 'block' : 'none';
  const tf = S.fov / lerp(1, w.zoom, adsK); if (Math.abs(cam.fov - tf) > 0.01) { cam.fov = tf; cam.updateProjectionMatrix(); }
  const gap = clamp(spreadOf(ME) * innerHeight / (cam.fov * Math.PI / 180) * 0.9 + 3, 3, 60); const xs = $('xh');
  xs.style.setProperty('--g', gap + 'px'); xs.style.display = scoped || !ME.alive ? 'none' : '';
  blindT = Math.max(0, blindT - dt); $('blind').style.opacity = clamp(blindT / 1.2, 0, 1);
  const dk = ME.dark > 0 ? 1 : 0; G._dk = lerp(G._dk || 0, dk, Math.min(1, dt * 4)); $('dark').style.opacity = G._dk;
  scene.fog.near = lerp(60, 1, G._dk); scene.fog.far = lerp(230, 10, G._dk); scene.fog.color.lerpColors(FOG, new THREE.Color(0x05030a), G._dk);
  let inSmoke = 0; const ce = eyeOf(ME, new THREE.Vector3()); for (const s of SMOKES) { const d = ce.distanceTo(s); if (d < s.r) inSmoke = Math.max(inSmoke, clamp((s.r - d) / 1.5, 0, 1)); } $('smk').style.opacity = inSmoke;
}

function render(dt) {
  if (G && ME) {
    const e = ME;
    if (e.alive) {
      const eh = eyeH(e); e._eh = lerp(e._eh || eh, eh, Math.min(1, dt * 14));
      cam.position.set(e.pos.x, e.pos.y + e._eh, e.pos.z);
      cam.rotation.set(e.rx + punchX, e.ry + punchY, 0, 'YXZ');
      VM.update({ dt, mdx: vmdx, mdy: vmdy, spd: Math.hypot(e.vel.x, e.vel.z), onG: e.onG, ads: ads ? 1 : 0, reload: e.rlT > 0 ? 1 - e.rlT / e.rlMax : -1, crouch: e.crouch, scoped: W[e.cur].scope && adsK > 0.85 });
    } else {
      const k = clamp(1 - e.respT / RESPAWN, 0, 1);
      cam.position.set(e.pos.x + Math.sin(e.ry) * (2 + k * 2), e.pos.y + 2.5 + k * 3, e.pos.z + Math.cos(e.ry) * (2 + k * 2));
      cam.lookAt(e.pos.x, e.pos.y + 0.5, e.pos.z); VM.root.visible = false;
    }
    vmdx = vmdy = 0;
    if (shake > 0) { shake = Math.max(0, shake - dt * 1.5); cam.position.x += rnd(-1, 1) * shake * 0.15; cam.position.y += rnd(-1, 1) * shake * 0.15; }
    muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * 40);
    const tnow = now();
    for (const o of G.ents) {
      if (!o) continue; const C = o.C;
      if (o === ME) { C.root.visible = !o.alive; if (!o.alive) { C.root.position.copy(o.pos); C.root.rotation.y = o.ry; animChar(C, { alive: false }, dt); } continue; }
      C.root.visible = o.alive || tnow - o.diedAt < 2.5;
      C.root.position.copy(o.pos); C.root.rotation.y = o.ry;
      setCharGun(C, o.cur);
      animChar(C, { spd: o.spd, onG: o.onG, crouch: o.crouch, rx: o.rx, alive: o.alive, t: tnow, fwd: o.fwd, reload: o.ctrl === 'remote' ? o.rlFlag : o.rlT > 0 }, dt);
      const enemy = enemyOf(o, ME); setOutline(C, enemy, !enemy || o.reveal > 0);
      const key = `${o.name}|${Math.round(o.hp)}|${Math.round(o.armor)}|${enemy}`; if (key !== o._tag) { o._tag = key; drawTag(C, o.name, o.hp, !enemy, o.armor); }
      C.tag.visible = o.alive && (!enemy || (o.pos.distanceTo(ME.pos) < 30 && o.seenT > tnow));
      if (o.prot > 0 && o.alive) C.root.visible = Math.floor(tnow * 10) % 2 === 0;
    }
  } else {
    const a = now() * 0.06; cam.position.set(Math.cos(a) * 30, 14, Math.sin(a) * 20); cam.lookAt(0, 1, 0); VM.root.visible = false;
    if (cam.fov !== S.fov) { cam.fov = S.fov; cam.updateProjectionMatrix(); }
  }
  stepFX(dt);
  R.render(scene, cam);
}

let last = performance.now(), fpsA = 0, fpsN = 0;
function loop(t) {
  requestAnimationFrame(loop);
  let dt = (t - last) / 1000; last = t; if (dt > 0.1) dt = 0.1;
  try { step(dt); } catch (e) { console.error(e); }
  try { render(dt); } catch (e) { console.error(e); }
  fpsA += dt; fpsN++; if (fpsA > 0.5) { $('fps').textContent = Math.round(fpsN / fpsA) + ' FPS'; fpsA = 0; fpsN = 0; }
}
resize(); requestAnimationFrame(loop);

/* ───────── 경기 끝 ───────── */
function endMatch(ev) {
  if (!G || G.over) return; G.over = true; G.live = false; fireHeld = false; ads = false;
  G.score = [ev.s0, ev.s1]; updTop();
  const my = ME.team, win = G.score[my] > G.score[1 - my], draw = G.score[0] === G.score[1];
  $('resT').textContent = draw ? '무승부' : win ? '승리' : '패배'; $('resT').className = draw ? '' : win ? 'win' : 'lose';
  $('resS').innerHTML = `<span class="al">${G.score[my]}</span> : <span class="en">${G.score[1 - my]}</span>`;
  const list = G.ents.filter(Boolean).sort((a, b) => b.kills - a.kills || b.dmg - a.dmg);
  const mvp = list[0]; let tro = '';
  if (G.mode === 'quick') { let d = draw ? 2 : win ? 8 : -4; if (mvp === ME) d += 2; S.tro = Math.max(0, (S.tro || 0) + d); saveS(); $('tro').textContent = S.tro; tro = `🏆 ${d >= 0 ? '+' : ''}${d}${mvp === ME ? ' (MVP +2)' : ''} → ${S.tro}`; }
  else tro = '친선전이라 트로피 변화 없음';
  $('resTro').textContent = tro;
  const tb = $('resB'); tb.replaceChildren();
  for (const e of list) { const tr = document.createElement('tr'); tr.className = (e.team === my ? 'al' : 'en') + (e === ME ? ' mine' : ''); for (const v of [AG[e.agent].ic, (e === mvp ? '⭐ ' : '') + e.name, AG[e.agent].n, `${e.kills} / ${e.deaths}`, `${e.dmg} 피해`]) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } tb.append(tr); }
  $('bAgain').textContent = G.mode === 'friendly' ? '방으로' : '다시 하기';
  center(draw ? '무승부' : win ? '🏆 승리!' : '패배', win ? '#ffd447' : '#ff7080');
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
function leaveToLobby() { cleanupMatch(); showScreen('lobby'); refreshLobby(); }
$('bQuit').onclick = () => leaveToLobby();
$('bResume').onclick = () => { $('pause').hidden = true; if (!TOUCH) lockMouse(); };
if (!TOUCH) { $('bMenu').onclick = () => openPause(); $('bBoard').onclick = () => showBoard($('board').hidden); }
$('bLobby').onclick = () => leaveToLobby();
$('bAgain').onclick = () => { const mode = G && G.mode; cleanupMatch(); if (mode === 'friendly' && net.room) { showScreen('room'); net.backToRoom(); } else quick(); };

function wpnButtons(el, cur, cb) {
  el.replaceChildren();
  for (const k of PRIMARY) { const w = W[k]; const b = document.createElement('button'); b.className = k === cur ? 'on' : ''; b.innerHTML = `<span class="ic">${w.ic}</span><b>${w.n}</b><small>${WDESC[k]}</small>`; b.onclick = () => { cb(k); for (const x of el.children) x.classList.toggle('on', x === b); }; el.append(b); }
}
function agentCards() {
  const el = $('agPick'); el.replaceChildren();
  for (const k of AK) {
    const A = AG[k]; const b = document.createElement('button'); b.className = 'ag' + (k === S.ag ? ' on' : ''); b.style.setProperty('--c', '#' + new THREE.Color(A.col).getHexString());
    b.innerHTML = `<span class="ai">${A.ic}</span><b>${A.n}</b><small>${A.role}</small>`;
    b.onclick = () => { S.ag = k; saveS(); agentCards(); };
    el.append(b);
  }
  const A = AG[S.ag]; const d = $('agDesc'); d.replaceChildren();
  const h = document.createElement('div'); h.className = 'agh'; h.textContent = `${A.ic} ${A.n} · ${A.role} — ${A.d}`; d.append(h);
  for (const [key, s] of [['Q', A.q], ['E', A.e], ['X', A.x]]) { const r = document.createElement('div'); r.className = 'sk'; const kb = document.createElement('kbd'); kb.textContent = key; const t = document.createElement('span'); t.textContent = `${s.ic} ${s.n} — ${s.d}${s.cd ? ` (${s.cd}초)` : ' (궁극기)'}`; r.append(kb, t); d.append(r); }
}
// 설정창
function openSet() { $('set').hidden = false; if (document.pointerLockElement) document.exitPointerLock(); fillSet(); }
function fillSet() {
  $('sSens').value = S.sens; $('sSensR').value = S.sens; $('sAds').value = S.adsMul; $('sTs').value = S.tsens; $('sTsR').value = S.tsens; $('sFov').value = S.fov; $('sFovN').textContent = S.fov;
  $('sGq').value = S.gq; $('sAdsHold').value = S.adsHold ? 'hold' : 'toggle'; $('sXc').value = S.xc; $('sVol').value = S.vol; $('sSnd').checked = S.snd; $('sAuto').checked = S.auto; $('sTr').checked = S.tr;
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
$('bSetClose').onclick = () => { $('set').hidden = true; if (G && !G.over && $('pause').hidden && !TOUCH) lockMouse(); };
$('bSet').onclick = openSet; $('bSet2').onclick = openSet;
function applyXc() { document.documentElement.style.setProperty('--xc', S.xc); }
applyXc();

$('nick').value = S.nick; $('nick').oninput = () => { S.nick = $('nick').value.trim().slice(0, 10) || S.nick; saveS(); net.rename(S.nick); };
$('tro').textContent = S.tro || 0;
wpnButtons($('wpnPick'), S.w, k => { S.w = k; saveS(); });
agentCards();
$('help').innerHTML = TOUCH ? '왼쪽 드래그 이동 · 오른쪽 드래그 시점 · 스킬 버튼 Q E X' : '<b>WASD</b> 이동 <b>Shift</b> 걷기 <b>C</b> 앉기 <b>Space</b> 점프 <b>우클릭</b> 조준 <b>R</b> 장전 <b>1 2</b> 무기 <b>Q E</b> 스킬 <b>X</b> 궁극기 <b>Tab</b> 점수';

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
  $('netst').textContent = NET.ok ? '🟢 온라인' : NET.err ? '🔴 서버 연결 안 됨 — 빠른 대전은 봇이랑 해' : '서버 연결 중…';
}
net.onChange = () => { if (!$('lobby').hidden) refreshLobby(); };

function quick() { ac(); if (!NET.ok) { soloQuick(); return; } showScreen('queue'); $('qT').textContent = '상대 찾는 중…'; $('bQCancel').hidden = false; net.queue({ n: S.nick, w: S.w, a: S.ag }); }
function soloQuick(lvl = 'normal') {
  const slots = []; const names = BOT_NAMES.slice().sort(() => Math.random() - 0.5);
  for (let s = 0; s < 6; s++) slots.push(s === 0 ? { n: S.nick, u: 'me', w: S.w, a: S.ag } : { n: names[s], w: PRIMARY[Math.random() * 4 | 0], a: AK[Math.random() * 4 | 0] });
  startMatch({ mode: 'quick', slots, lvl, start: Date.now() + 4000, mySlot: 0, net: false });
}
$('bQuick').onclick = quick;
$('bQCancel').onclick = () => { net.cancelQueue(); showScreen('lobby'); refreshLobby(); };
net.onQueue = info => {
  if ($('queue').hidden) showScreen('queue');
  $('qN').textContent = `${info.count} / 6`; $('qT').textContent = info.follower ? '파티장이 매칭 중…' : '상대 찾는 중…';
  $('qS').textContent = info.left > 0 ? `${Math.ceil(info.left)}초 안에 안 차면 빈자리는 봇이 채워` : '경기 만드는 중…'; $('bQCancel').hidden = !!info.follower;
};
net.onQueueEnd = () => { if (!$('queue').hidden) { showScreen('lobby'); refreshLobby(); } };
net.onMatch = (m, mySlot) => startMatch({ mode: m.mode, slots: m.slots, lvl: m.lvl, start: m.start, mySlot, net: true, mid: m.id });
net.onState = (slot, s) => { if (!G) return; const e = G.ents[slot]; if (e && e.ctrl === 'remote') applyRemote(e, s); };
net.onEvent = ev => onEvent(ev);
net.onPresence = pres => { if (G) { G.pres = pres; hostCheck(); } };

$('bFriendly').onclick = () => { if (!NET.ok) { toast('친선전은 서버 연결이 필요해'); return; } showScreen('frMenu'); };
$('bFrBack').onclick = () => { showScreen('lobby'); refreshLobby(); };
$('bPractice').onclick = () => { ac(); soloQuick($('pLvl').value); };
$('bRoomMake').onclick = async () => { const c = await net.createRoom({ n: S.nick, a: S.ag }); if (c) showScreen('room'); };
$('bRoomJoin').onclick = async () => { const c = $('rIn').value.trim().toUpperCase(); if (c.length < 4) return toast('방 코드를 넣어줘'); const r = await net.joinRoom(c, { n: S.nick, a: S.ag }); if (r === true) showScreen('room'); else toast(r); };
$('bRLeave').onclick = () => { net.leaveRoom(); showScreen('lobby'); refreshLobby(); };
$('bRCopy').onclick = () => copy(net.room && net.room.code, 'R');
$('rLvl').onchange = () => net.roomSet({ lvl: $('rLvl').value });
document.querySelectorAll('[data-b]').forEach(b => b.onclick = () => net.roomBots(+b.dataset.b, +b.dataset.d));
$('bRStart').onclick = () => { const r = net.roomStart(); if (r !== true) toast(r); };
net.onRoom = r => {
  if (!r) { if (!$('room').hidden) { toast('방이 사라졌어'); showScreen('lobby'); refreshLobby(); } return; }
  if (G) return;
  if ($('room').hidden && $('frMenu').hidden && $('lobby').hidden && $('result').hidden) return;
  if ($('room').hidden) showScreen('room');
  const host = r.h === net.uid;
  $('rCode').textContent = r.code; $('rLvl').value = r.lvl || 'normal'; $('rLvl').disabled = !host;
  document.querySelectorAll('.hostOnly').forEach(b => b.hidden = !host);
  $('bRStart').hidden = !host; $('rHint').textContent = host ? '이름을 누르면 팀이 바뀌어' : '방장이 시작하길 기다리는 중…';
  for (const t of [0, 1]) {
    const col = $('rT' + t); col.replaceChildren();
    for (const [u, p] of Object.entries(r.p || {}).filter(([, p]) => (p.t || 0) === t)) { const b = document.createElement('button'); b.textContent = `${(AG[p.a] || AG.wind).ic} ${u === r.h ? '👑 ' : ''}${p.n}${u === net.uid ? ' (나)' : ''}`; b.onclick = () => { if (host) net.roomSwap(u); }; col.append(b); }
    const bots = (r.b || {})[t] || 0; $('rB' + t).textContent = bots;
    for (let i = 0; i < bots; i++) { const s = document.createElement('button'); s.className = 'bot'; s.textContent = '🤖 봇'; col.append(s); }
  }
};
$('bPMake').onclick = async () => { if (!NET.ok) return toast('서버 연결이 필요해'); await net.createParty({ n: S.nick }); refreshLobby(); };
$('bPJoin').onclick = async () => { if (!NET.ok) return toast('서버 연결이 필요해'); const c = $('pIn').value.trim().toUpperCase(); const r = await net.joinParty(c, { n: S.nick }); if (r !== true) toast(r); refreshLobby(); };
$('bPLeave').onclick = () => { net.leaveParty(); refreshLobby(); };
$('bPCopy').onclick = () => copy(net.party && net.party.code, 'P');
function copy(t, k) { if (!t) return; const url = `${location.origin}${location.pathname}#${k}-${t}`; const txt = `오량 스쿼드 ${k === 'R' ? '친선전' : '파티'} 같이 하자! 코드 ${t}\n${url}`; try { navigator.clipboard.writeText(txt).then(() => toast('링크 복사했어: ' + t), () => toast('코드: ' + t)); } catch (e) { toast('코드: ' + t); } }
net.onToast = toast;

showScreen('lobby'); refreshLobby();
net.init(S.nick).then(() => refreshLobby()).catch(() => refreshLobby());
window.__fps = { get G() { return G; }, get ME() { return ME; }, soloQuick, S, emit: ev => emit(ev), useSkill, cam, R, scene, hitTest, eyeOf, dirOf, rayWorld };
