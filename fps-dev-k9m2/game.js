// 오량 스쿼드 3:3 — 3D 팀 데스매치 (three.js + Firebase Realtime Database)
import * as THREE from 'three';
import { NET, net } from './net.js?v=3';

const $ = id => document.getElementById(id);
const TOUCH = (() => { try { return matchMedia('(pointer:coarse)').matches; } catch (e) { return 'ontouchstart' in window; } })();
if (TOUCH) document.body.classList.add('touch');
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a);

/* ───────── 설정 ───────── */
const S = Object.assign({ nick: '', sens: 1, auto: TOUCH, snd: true, w: 'rifle', tro: 0 }, (() => { try { return JSON.parse(localStorage.getItem('fps-s') || '{}'); } catch (e) { return {}; } })());
const saveS = () => { try { localStorage.setItem('fps-s', JSON.stringify(S)); } catch (e) {} };
if (!S.nick) S.nick = '플레이어' + Math.floor(Math.random() * 900 + 100);

const W = {
  rifle:   { n: '돌격소총', ic: '🔫', d: '연사 · 만능', dmg: 16, pel: 1, rof: 0.1, mag: 30, rl: 1.7, sp: 0.012, spRun: 0.03, range: 90, head: 1.7, rec: 0.010, col: 0xffe28a },
  shotgun: { n: '샷건', ic: '💥', d: '근접 한방', dmg: 12, pel: 9, rof: 0.72, mag: 6, rl: 2.0, sp: 0.07, spRun: 0.08, range: 30, head: 1.3, rec: 0.05, col: 0xffb36b, fall: true },
  sniper:  { n: '저격총', ic: '🎯', d: '조준하면 정확', dmg: 85, pel: 1, rof: 1.2, mag: 5, rl: 2.4, sp: 0.07, spRun: 0.1, spScope: 0.0006, range: 220, head: 2.0, rec: 0.07, col: 0x9fe8ff, scope: true },
};
const WK = Object.keys(W);
const HP = 100, RESPAWN = 3, MATCH_T = 180, WIN_K = 15, SPEED = 6.3, GRAV = 22, JUMP = 7.2, EYE = 1.55, RAD = 0.4, STEP = 0.55, PROTECT = 1.5;
const BOT_NAMES = ['깡통봇', '삐빅', '오량봇', '급식봇', '야자봇', '매점봇', '체육봇', '수학봇', '로봇쌤', '철수봇', '영희봇', '배터리'];
const LVL = { easy: { react: 0.75, err: 0.075, turn: 3.2 }, normal: { react: 0.45, err: 0.045, turn: 5 }, hard: { react: 0.25, err: 0.025, turn: 8 } };
const TEAMC = [0x3d7dff, 0xff4352];

/* ───────── 오디오 ───────── */
let AC = null;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
let noiseBuf = null;
function noise() { const a = ac(); if (!a) return null; if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return noiseBuf; }
function sfx(kind, vol = 1) {
  if (!S.snd) return; const a = ac(); if (!a) return; const t = a.currentTime;
  const g = a.createGain(); g.connect(a.destination);
  if (kind === 'rifle' || kind === 'shotgun' || kind === 'sniper') {
    const s = a.createBufferSource(); s.buffer = noise(); const f = a.createBiquadFilter(); f.type = 'lowpass';
    const len = kind === 'rifle' ? 0.09 : kind === 'shotgun' ? 0.25 : 0.35;
    f.frequency.setValueAtTime(kind === 'sniper' ? 3000 : 2200, t); f.frequency.exponentialRampToValueAtTime(300, t + len);
    s.connect(f); f.connect(g); g.gain.setValueAtTime(0.35 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.start(t); s.stop(t + len);
    const o = a.createOscillator(), g2 = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(kind === 'rifle' ? 140 : 90, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    o.connect(g2); g2.connect(a.destination); g2.gain.setValueAtTime(0.4 * vol, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.14); o.start(t); o.stop(t + 0.15);
  } else {
    const o = a.createOscillator(); o.connect(g);
    const P = { hit: [1400, 0.05, 'square', 0.08], head: [2200, 0.09, 'square', 0.1], kill: [880, 0.25, 'triangle', 0.18], hurt: [180, 0.12, 'sawtooth', 0.15], rel: [500, 0.06, 'square', 0.05], tick: [700, 0.05, 'sine', 0.12], go: [1000, 0.3, 'triangle', 0.18] }[kind];
    if (!P) return; o.type = P[2]; o.frequency.setValueAtTime(P[0], t); if (kind === 'kill') o.frequency.setValueAtTime(1320, t + 0.09);
    g.gain.setValueAtTime(P[3] * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + P[1]); o.start(t); o.stop(t + P[1] + 0.02);
  }
}

/* ───────── 맵 ───────── */
const BOX = [];
function B(x, z, w, d, h, y0 = 0, c = 'crate') { BOX.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0, y1: y0 + h, c }); }
function M(x, z, w, d, h, y0 = 0, c) { B(x, z, w, d, h, y0, c); B(-x, -z, w, d, h, y0, c); }
const AX = 34, AZ = 22;
// 외벽
B(0, -AZ - 0.5, AX * 2 + 2, 1, 5, 0, 'wall'); B(0, AZ + 0.5, AX * 2 + 2, 1, 5, 0, 'wall');
B(-AX - 0.5, 0, 1, AZ * 2, 5, 0, 'wall'); B(AX + 0.5, 0, 1, AZ * 2, 5, 0, 'wall');
// 가운데 단상 + 계단
B(0, 0, 8, 8, 1.5, 0, 'stone');
B(-4.5, 0, 1, 3, 1.0, 0, 'stone'); B(-5.5, 0, 1, 3, 0.5, 0, 'stone');
B(4.5, 0, 1, 3, 1.0, 0, 'stone'); B(5.5, 0, 1, 3, 0.5, 0, 'stone');
B(0, -3.7, 4, 0.5, 0.9, 1.5, 'wood'); B(0, 3.7, 4, 0.5, 0.9, 1.5, 'wood');
B(0, -14, 7, 1.5, 2.4, 0, 'wall'); B(0, 14, 7, 1.5, 2.4, 0, 'wall');
// 좌우 대칭 (점대칭)
M(29, 7, 1, 5, 2.2, 0, 'wall'); M(29, -7, 1, 5, 2.2, 0, 'wall');
M(21, 0, 2, 2, 1.3, 0, 'crate'); M(21, 0.2, 1.2, 1.2, 1.1, 1.3, 'crate');
M(16, 10, 3, 2, 1.6, 0, 'crate'); M(16, -10, 3, 2, 1.6, 0, 'crate');
M(23, 16, 2, 2, 1.2, 0, 'crate'); M(23, -16, 2.4, 2, 1.2, 0, 'crate');
M(10, 17, 9, 1, 3, 0, 'wall'); M(10, -17, 9, 1, 3, 0, 'wall');
M(10, 5.5, 1.5, 1.5, 3.2, 0, 'stone'); M(10, -5.5, 1.5, 1.5, 3.2, 0, 'stone');
M(13, 0, 1, 4, 1.1, 0, 'wood');
M(26, 12, 4, 2.4, 2.6, 0, 'cont'); M(26, -12, 4, 2.4, 2.6, 0, 'cont');
M(5, 10, 2, 2, 1.2, 0, 'crate'); M(5, -9, 1.6, 1.6, 1.0, 0, 'crate');
M(18, 20, 1.4, 1.4, 1.4, 0, 'crate'); M(30, 19, 2, 2, 1.6, 0, 'cont');
const SPAWN = [[[-31, 0], [-31, -4], [-31, 4]], [[31, 0], [31, 4], [31, -4]]];

function groundAt(x, z, y, r = RAD * 0.9) {
  let g = 0;
  for (const b of BOX) {
    if (b.y1 > y + STEP + 0.001) continue;
    const cx = clamp(x, b.x0, b.x1), cz = clamp(z, b.z0, b.z1);
    if ((cx - x) ** 2 + (cz - z) ** 2 < r * r && b.y1 > g) g = b.y1;
  }
  return g;
}
function pushOut(p) {
  for (const b of BOX) {
    if (b.y1 <= p.y + STEP || b.y0 >= p.y + 1.75) continue;
    const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1);
    let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
    if (d2 >= RAD * RAD) continue;
    if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (RAD - d) / d; p.x += dx * k; p.z += dz * k; }
    else { // 중심이 박스 안
      const o = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z]; const m = Math.min(...o);
      if (m === o[0]) p.x = b.x0 - RAD; else if (m === o[1]) p.x = b.x1 + RAD; else if (m === o[2]) p.z = b.z0 - RAD; else p.z = b.z1 + RAD;
    }
  }
}
// 레이 vs 박스 (slab)
function rayBox(o, d, b) {
  let tmin = 0, tmax = 1e9;
  for (const [oo, dd, lo, hi] of [[o.x, d.x, b.x0, b.x1], [o.y, d.y, b.y0, b.y1], [o.z, d.z, b.z0, b.z1]]) {
    if (Math.abs(dd) < 1e-9) { if (oo < lo || oo > hi) return -1; continue; }
    let t1 = (lo - oo) / dd, t2 = (hi - oo) / dd; if (t1 > t2) [t1, t2] = [t2, t1];
    if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return -1;
  }
  return tmin;
}
function rayWorld(o, d, max) { let t = max; for (const b of BOX) { const h = rayBox(o, d, b); if (h >= 0 && h < t) t = h; } if (o.y + d.y * t < 0 && d.y < 0) t = Math.min(t, -o.y / d.y); return t; }
function raySphere(o, d, c, r) { const ox = o.x - c.x, oy = o.y - c.y, oz = o.z - c.z; const b = ox * d.x + oy * d.y + oz * d.z, cc = ox * ox + oy * oy + oz * oz - r * r, h = b * b - cc; if (h < 0) return -1; const t = -b - Math.sqrt(h); return t >= 0 ? t : -1; }
const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _v = new THREE.Vector3();
function los(a, b) { _o.set(a.x, a.y, a.z); _d.set(b.x - a.x, b.y - a.y, b.z - a.z); const L = _d.length(); _d.divideScalar(L); return rayWorld(_o, _d, L) >= L - 0.05; }

/* 봇 길찾기 그리드 */
const GX = AX * 2, GZ = AZ * 2, GRID = new Uint8Array(GX * GZ);
for (let i = 0; i < GX; i++) for (let j = 0; j < GZ; j++) {
  const x = -AX + i + 0.5, z = -AZ + j + 0.5; let bl = 0;
  for (const b of BOX) { if (b.y0 > 1.7) continue; if (x > b.x0 - 0.6 && x < b.x1 + 0.6 && z > b.z0 - 0.6 && z < b.z1 + 0.6) { bl = 1; break; } }
  GRID[i + j * GX] = bl;
}
const cellOf = (x, z) => [clamp(Math.floor(x + AX), 0, GX - 1), clamp(Math.floor(z + AZ), 0, GZ - 1)];
function nearFree(i, j) { if (!GRID[i + j * GX]) return [i, j]; for (let r = 1; r < 6; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < GX && y < GZ && !GRID[x + y * GX]) return [x, y]; } return [i, j]; }
function astar(sx, sz, tx, tz) {
  let [si, sj] = nearFree(...cellOf(sx, sz)); let [ti, tj] = nearFree(...cellOf(tx, tz));
  const N = GX * GZ, start = si + sj * GX, goal = ti + tj * GX; if (start === goal) return [];
  const g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const heap = []; const push = (n, f) => { heap.push([f, n]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let l = 2 * k + 1, r = l + 1, m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  g[start] = 0; push(start, 0); let it = 0;
  while (heap.length && it++ < 4000) {
    const [, n] = pop(); if (n === goal) break; if (closed[n]) continue; closed[n] = 1;
    const ni = n % GX, nj = (n / GX) | 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue; const x = ni + a, y = nj + b; if (x < 0 || y < 0 || x >= GX || y >= GZ) continue;
      const m = x + y * GX; if (GRID[m] || closed[m]) continue; if (a && b && (GRID[ni + a + nj * GX] || GRID[ni + (nj + b) * GX])) continue;
      const ng = g[n] + (a && b ? 1.414 : 1); if (ng < g[m]) { g[m] = ng; from[m] = n; push(m, ng + Math.hypot(x - ti, y - tj)); }
    }
  }
  if (from[goal] < 0) return [];
  const path = []; for (let n = goal; n !== start && n >= 0; n = from[n]) path.push([-AX + (n % GX) + 0.5, -AZ + ((n / GX) | 0) + 0.5]);
  path.reverse();
  // 경로 단순화: 보이는 지점까지 건너뛰기
  const out = []; let cur = { x: sx, z: sz }, k = 0;
  while (k < path.length) { let far = k; for (let q = Math.min(path.length - 1, k + 12); q > k; q--) { if (walkLine(cur.x, cur.z, path[q][0], path[q][1])) { far = q; break; } } out.push(path[far]); cur = { x: path[far][0], z: path[far][1] }; k = far + 1; }
  return out;
}
function walkLine(x0, z0, x1, z1) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L * 2); for (let s = 1; s <= n; s++) { const t = s / n; const [i, j] = cellOf(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t); if (GRID[i + j * GX]) return false; } return true; }

/* ───────── 렌더 ───────── */
const cv = $('gl');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: !TOUCH, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio || 1, TOUCH ? 1.3 : 1.6));
R.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fc8ff);
scene.fog = new THREE.Fog(0x8fc8ff, 45, 120);
const cam = new THREE.PerspectiveCamera(75, 1, 0.05, 300);
scene.add(cam);
scene.add(new THREE.HemisphereLight(0xdfefff, 0x5a4a3a, 1.15));
const sun = new THREE.DirectionalLight(0xfff2dd, 1.5); sun.position.set(20, 40, 12); scene.add(sun);

function tex(base, line, size = 128, kind = 0) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.05})`; g.fillRect(Math.random() * size, Math.random() * size, 3, 3); }
  g.strokeStyle = line; g.lineWidth = kind === 2 ? 3 : 4;
  if (kind === 0) g.strokeRect(2, 2, size - 4, size - 4);
  if (kind === 1) { g.strokeRect(2, 2, size - 4, size - 4); g.beginPath(); g.moveTo(4, 4); g.lineTo(size - 4, size - 4); g.moveTo(size - 4, 4); g.lineTo(4, size - 4); g.stroke(); }
  if (kind === 2) { for (let y = 0; y < size; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(size, y); g.stroke(); const o = (y / 32) % 2 ? 32 : 0; for (let x = o; x < size; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } }
  if (kind === 3) { for (let x = 8; x < size; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, size); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const MAT = {
  wall: new THREE.MeshLambertMaterial({ map: tex('#d9d2c3', '#b8ae9a', 128, 2) }),
  stone: new THREE.MeshLambertMaterial({ map: tex('#a9b4c2', '#8793a3', 128, 0) }),
  crate: new THREE.MeshLambertMaterial({ map: tex('#e0a25a', '#a8692c', 128, 1) }),
  wood: new THREE.MeshLambertMaterial({ map: tex('#b97b46', '#8a5530', 128, 3) }),
  cont: new THREE.MeshLambertMaterial({ map: tex('#4fae7a', '#367a55', 128, 3) }),
};
function boxGeo(w, h, d, tile = 2) {
  const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  return g;
}
for (const b of BOX) {
  const w = b.x1 - b.x0, h = b.y1 - b.y0, d = b.z1 - b.z0;
  const m = new THREE.Mesh(boxGeo(w, h, d, b.c === 'crate' ? Math.max(w, h, d) : 2), MAT[b.c]);
  m.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2); scene.add(m);
}
{ // 바닥: 팀 진영 색
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#7fa86a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '30,60,20' : '200,230,160'},${Math.random() * .12})`; g.fillRect(Math.random() * 512, Math.random() * 512, 2, 4); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 6); t.colorSpace = THREE.SRGBColorSpace;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(AX * 2, AZ * 2), new THREE.MeshLambertMaterial({ map: t })); fl.rotation.x = -Math.PI / 2; scene.add(fl);
  for (const s of [0, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(8, AZ * 2 - 2), new THREE.MeshBasicMaterial({ color: TEAMC[s], transparent: true, opacity: 0.18 })); p.rotation.x = -Math.PI / 2; p.position.set(s ? AX - 4.5 : -AX + 4.5, 0.02, 0); scene.add(p); }
  const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.3, AZ * 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); ln.rotation.x = -Math.PI / 2; ln.position.y = 0.02; scene.add(ln);
}
{ // 구름 같은 먼 배경
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const m = new THREE.Mesh(new THREE.SphereGeometry(rnd(8, 14), 8, 6), mat); m.scale.y = 0.4; m.position.set(Math.cos(a) * 140, rnd(40, 60), Math.sin(a) * 140); scene.add(m); }
}

const blob = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const blobMat = new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false });
const skinMat = new THREE.MeshLambertMaterial({ color: 0xffd2a8 }), darkMat = new THREE.MeshLambertMaterial({ color: 0x2a2d38 }), visorMat = new THREE.MeshLambertMaterial({ color: 0x1b1e2a });
const teamMats = TEAMC.map(c => new THREE.MeshLambertMaterial({ color: c }));
const teamMatsD = TEAMC.map(c => new THREE.MeshLambertMaterial({ color: new THREE.Color(c).multiplyScalar(0.6) }));

function makeChar(team) {
  const g = new THREE.Group();
  const mk = (w, h, d, m, x, y, z, parent = g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); parent.add(o); return o; };
  const legL = new THREE.Group(); legL.position.set(-0.15, 0.72, 0); g.add(legL); mk(0.22, 0.72, 0.26, teamMatsD[team], 0, -0.36, 0, legL);
  const legR = new THREE.Group(); legR.position.set(0.15, 0.72, 0); g.add(legR); mk(0.22, 0.72, 0.26, teamMatsD[team], 0, -0.36, 0, legR);
  mk(0.64, 0.66, 0.38, teamMats[team], 0, 1.05, 0);
  const up = new THREE.Group(); up.position.set(0, 1.35, 0); g.add(up);
  mk(0.46, 0.44, 0.44, skinMat, 0, 0.25, 0, up);
  mk(0.5, 0.14, 0.48, teamMats[team], 0, 0.44, 0, up);
  mk(0.38, 0.1, 0.05, visorMat, 0, 0.28, -0.23, up);
  const arm = mk(0.16, 0.16, 0.6, teamMatsD[team], 0.3, -0.12, -0.25, up);
  const gun = mk(0.1, 0.14, 0.7, darkMat, 0.26, -0.05, -0.55, up);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), blobMat); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; g.add(sh);
  // 이름표
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); tag.scale.set(1.6, 0.4, 1); tag.position.y = 2.25; tag.renderOrder = 5; g.add(tag);
  g.userData = { legL, legR, up, arm, gun, tag, c, t, sh };
  scene.add(g); return g;
}
function drawTag(e) {
  const u = e.mesh.userData, g = u.c.getContext('2d'); g.clearRect(0, 0, 256, 64);
  const ally = ME && e.team === ME.team;
  g.font = '900 26px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.75)';
  g.strokeText(e.name, 128, 28); g.fillStyle = ally ? '#9cc3ff' : '#ff9aa3'; g.fillText(e.name, 128, 28);
  g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(48, 40, 160, 12); g.fillStyle = ally ? '#4f8fff' : '#ff4a5a'; g.fillRect(50, 42, 156 * clamp(e.hp / HP, 0, 1), 8);
  u.t.needsUpdate = true; u.tag.material.depthTest = !ally; e._tagHp = Math.round(e.hp);
}

/* 1인칭 총 */
const VM = new THREE.Group(); cam.add(VM);
const vmMeshes = {};
{
  const gm = new THREE.MeshLambertMaterial({ color: 0x30343f }), am = new THREE.MeshLambertMaterial({ color: 0x5b6070 }), wm = new THREE.MeshLambertMaterial({ color: 0x8a5a33 });
  const mk = (p, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
  let g = new THREE.Group(); mk(g, 0.07, 0.09, 0.5, gm, 0, 0, -0.2); mk(g, 0.05, 0.14, 0.07, am, 0, -0.1, -0.12); mk(g, 0.04, 0.04, 0.25, am, 0, 0.015, -0.55); mk(g, 0.06, 0.05, 0.12, gm, 0, 0.07, -0.18); mk(g, 0.05, 0.1, 0.05, gm, 0, -0.08, 0.0); vmMeshes.rifle = g;
  g = new THREE.Group(); mk(g, 0.09, 0.09, 0.55, gm, 0, 0, -0.25); mk(g, 0.1, 0.08, 0.22, wm, 0, -0.06, -0.38); mk(g, 0.08, 0.12, 0.18, wm, 0, -0.06, 0.04); vmMeshes.shotgun = g;
  g = new THREE.Group(); mk(g, 0.06, 0.08, 0.7, gm, 0, 0, -0.3); mk(g, 0.05, 0.05, 0.22, am, 0, 0.09, -0.22); mk(g, 0.03, 0.03, 0.3, am, 0, 0.01, -0.75); mk(g, 0.07, 0.12, 0.2, wm, 0, -0.06, 0.06); vmMeshes.sniper = g;
  for (const k in vmMeshes) { vmMeshes[k].visible = false; VM.add(vmMeshes[k]); }
  const hand = mk(VM, 0.09, 0.09, 0.2, skinMat, 0, -0.1, 0.05);
}
VM.position.set(0.2, -0.2, -0.42); VM.scale.setScalar(0.72);
const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,220,1)'); gr.addColorStop(0.3, 'rgba(255,200,80,.8)'); gr.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
flash.scale.set(0.35, 0.35, 1); flash.visible = false; VM.add(flash);

// 효과: 총알 궤적, 파편
const FX = [];
const trMat = new THREE.LineBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.9 });
function tracer(a, b, col) {
  const g = new THREE.BufferGeometry().setFromPoints([a.clone(), b.clone()]); const m = trMat.clone(); if (col) m.color.setHex(col);
  const l = new THREE.Line(g, m); scene.add(l); FX.push({ o: l, t: 0.08, k: 'tr' });
}
const sparkGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
function sparks(p, col, n = 5) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: col })); m.position.copy(p); scene.add(m); FX.push({ o: m, t: 0.35, k: 'sp', v: new THREE.Vector3(rnd(-3, 3), rnd(1, 4), rnd(-3, 3)) }); } }
function stepFX(dt) {
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i]; f.t -= dt;
    if (f.k === 'sp') { f.v.y -= 12 * dt; f.o.position.addScaledVector(f.v, dt); }
    if (f.k === 'tr') f.o.material.opacity = Math.max(0, f.t / 0.08);
    if (f.t <= 0) { scene.remove(f.o); f.o.geometry !== sparkGeo && f.o.geometry.dispose(); f.o.material.dispose(); FX.splice(i, 1); }
  }
}

/* ───────── 경기 상태 ───────── */
let G = null;   // 현재 경기
let ME = null;  // 내 엔티티
function newEnt(slot, info) {
  const e = {
    slot, team: slot < 3 ? 0 : 1, name: info.n || '???', uid: info.u || null, w: info.w || 'rifle', nextW: info.w || 'rifle',
    pos: new THREE.Vector3(), vel: new THREE.Vector3(), ry: 0, rx: 0, hp: HP, alive: true, ammo: 0, rlT: 0, fireT: 0, onG: true,
    ctrl: 'remote', mesh: makeChar(slot < 3 ? 0 : 1), kills: 0, deaths: 0, lastDmg: -99, respT: 0, prot: 0, seq: 0, lastSeq: 0,
    tgt: new THREE.Vector3(), tRy: 0, tRx: 0, has: false, anim: 0, brain: null, sentAt: 0, lastSent: '', recoil: 0,
  };
  e.ammo = W[e.w].mag; spawnAt(e);
  return e;
}
function spawnAt(e) {
  const pts = SPAWN[e.team]; const p = pts[e.slot % 3]; e.pos.set(p[0] + rnd(-0.5, 0.5), 0, p[1] + rnd(-0.5, 0.5)); e.vel.set(0, 0, 0);
  e.ry = e.team ? Math.PI / 2 : -Math.PI / 2; e.rx = 0; e.hp = HP; e.alive = true; e.w = e.nextW; e.ammo = W[e.w].mag; e.rlT = 0; e.prot = PROTECT;
  e.tgt.copy(e.pos); e.tRy = e.ry;
}
const now = () => performance.now() / 1000;

function eyeOf(e, v = new THREE.Vector3()) { return v.set(e.pos.x, e.pos.y + EYE, e.pos.z); }
function dirOf(ry, rx, v = new THREE.Vector3()) { return v.set(-Math.sin(ry) * Math.cos(rx), Math.sin(rx), -Math.cos(ry) * Math.cos(rx)); }

// 사격 판정 (총 쏜 쪽 기준). hits: [{t, dmg, head}]
function shoot(e, scoped) {
  const w = W[e.w]; const eye = eyeOf(e, new THREE.Vector3());
  const moving = Math.hypot(e.vel.x, e.vel.z) > 1 || !e.onG;
  let sp = scoped && w.scope ? w.spScope : moving ? w.spRun : w.sp; if (e.ctrl === 'bot') sp += e.brain.err;
  const dmgTo = {}; let anyHead = false, firstHit = null;
  for (let p = 0; p < w.pel; p++) {
    const d = dirOf(e.ry + rnd(-sp, sp), e.rx + rnd(-sp, sp), new THREE.Vector3()).normalize();
    let t = rayWorld(eye, d, w.range), hitE = null, head = false;
    for (const o of G.ents) {
      if (!o || o === e || !o.alive || o.team === e.team) continue;
      const hc = _v.set(o.pos.x, o.pos.y + 1.6, o.pos.z); const th = raySphere(eye, d, hc, 0.27);
      if (th >= 0 && th < t) { t = th; hitE = o; head = true; }
      const bb = { x0: o.pos.x - 0.36, x1: o.pos.x + 0.36, y0: o.pos.y, y1: o.pos.y + 1.4, z0: o.pos.z - 0.36, z1: o.pos.z + 0.36 };
      const tb = rayBox(eye, d, bb); if (tb >= 0 && tb < t) { t = tb; hitE = o; head = false; }
    }
    const end = eye.clone().addScaledVector(d, t);
    if (p < 3) { const mz = e === ME ? cam.localToWorld(new THREE.Vector3(0.2, -0.17, -0.95)) : eye.clone().add(new THREE.Vector3(0, -0.2, 0)).addScaledVector(d, 0.8); tracer(mz, end, w.col); }
    if (hitE) {
      let dmg = w.dmg * (head ? w.head : 1); if (w.fall) dmg *= clamp(1 - (t - 7) / 22, 0.3, 1);
      dmgTo[hitE.slot] = (dmgTo[hitE.slot] || 0) + dmg; if (head) anyHead = true; firstHit = firstHit || end;
      sparks(end, 0xff3040, 3);
    } else if (t < w.range - 0.1) sparks(end, 0xd8c8a0, 2);
  }
  for (const s in dmgTo) hitEnt(e.slot, +s, Math.round(dmgTo[s]), anyHead);
  if (e === ME && Object.keys(dmgTo).length) hitMark(anyHead);
}
function remoteShotFX(e) { // 다른 사람의 총 쏘는 모습(판정 없음)
  const w = W[e.w]; const eye = eyeOf(e, new THREE.Vector3());
  for (let p = 0; p < Math.min(w.pel, 3); p++) { const d = dirOf(e.ry + rnd(-w.sp, w.sp), e.rx + rnd(-w.sp, w.sp), new THREE.Vector3()).normalize(); const t = rayWorld(eye, d, w.range); tracer(eye.clone().add(new THREE.Vector3(0, -0.2, 0)).addScaledVector(d, 0.8), eye.clone().addScaledVector(d, t), w.col); }
  const dist = ME ? e.pos.distanceTo(ME.pos) : 30; sfx(e.w, clamp(1.2 - dist / 50, 0.08, 0.6));
}

// 맞힘 처리: 맞은 쪽을 내가 조종하면 바로, 아니면 이벤트로 보냄
function hitEnt(from, to, dmg, head) {
  const v = G.ents[to]; if (!v) return;
  if (v.ctrl === 'me' || v.ctrl === 'bot') damage(v, dmg, from, head);
  else emit({ k: 'h', f: from, t: to, d: dmg, hd: head ? 1 : 0 });
}
function damage(v, dmg, from, head) {
  if (!v.alive || v.prot > 0 || G.over) return;
  v.hp -= dmg; v.lastDmg = now();
  if (v === ME) { sfx('hurt', 0.8); const vg = $('vig'); vg.style.opacity = clamp(0.4 + dmg / 60, 0, 1); setTimeout(() => vg.style.opacity = ME && ME.hp < 35 ? 0.35 : 0, 180); }
  if (v.ctrl === 'bot' && v.brain) { v.brain.aggro = from; v.brain.react = Math.min(v.brain.react, 0.15); }
  if (v.hp <= 0) {
    v.hp = 0; v.alive = false; v.respT = RESPAWN;
    emit({ k: 'k', f: from, t: v.slot, w: G.ents[from] ? G.ents[from].w : 'rifle', hd: head ? 1 : 0 });
  }
}
function emit(ev) { if (G.net) net.push(ev); else onEvent(ev); }
function onEvent(ev) {
  if (!G) return;
  if (ev.k === 'h') { const v = G.ents[ev.t]; if (v && (v.ctrl === 'me' || v.ctrl === 'bot') && G.live) damage(v, ev.d, ev.f, ev.hd); }
  else if (ev.k === 'k') {
    const a = G.ents[ev.f], v = G.ents[ev.t]; if (!a || !v) return;
    a.kills++; v.deaths++; G.score[a.team]++;
    v.alive = false; v.mesh.visible = false; sparks(new THREE.Vector3(v.pos.x, v.pos.y + 1, v.pos.z), TEAMC[v.team], 14);
    feed(a, v, ev.w, ev.hd);
    if (a === ME) { sfx('kill'); center(ev.hd ? '헤드샷 처치!' : '처치!', '#ffd447'); }
    if (v === ME) { $('dBy').textContent = `${a.name} 님이 ${W[ev.w] ? W[ev.w].n : ''}(으)로 처치`; }
    updScore();
  } else if (ev.k === 'e') { endMatch(ev); }
}

/* ───────── 입력 ───────── */
const K = {}; let mdx = 0, mdy = 0, fireHeld = false, scoped = false, locked = false, wantJump = false;
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return; K[e.code] = true;
  if (!G) return;
  if (e.code === 'KeyR') reload(ME);
  if (e.code === 'Space') { wantJump = true; e.preventDefault(); }
  if (e.code === 'Tab') { e.preventDefault(); showBoard(true); }
  if (ME && !ME.alive && /^Digit[123]$/.test(e.code)) pickNext(WK[+e.code.slice(5) - 1]);
});
addEventListener('keyup', e => { K[e.code] = false; if (e.code === 'Tab') showBoard(false); });
cv.addEventListener('mousedown', e => {
  if (!G || TOUCH) return; ac();
  if (!locked) { cv.requestPointerLock && cv.requestPointerLock(); return; }
  if (e.button === 0) fireHeld = true; if (e.button === 2 && ME && W[ME.w].scope) scoped = !scoped;
});
addEventListener('mouseup', e => { if (e.button === 0) fireHeld = false; });
cv.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === cv;
  if (G && !TOUCH) { $('lockHint').hidden = locked || !!G.over || !$('pause').hidden; if (!locked && !G.over && G.started) $('pause').hidden = false; }
});
addEventListener('mousemove', e => { if (locked) { mdx += e.movementX; mdy += e.movementY; } });

// 터치
const TT = { joy: null, jx: 0, jy: 0, look: null, lx: 0, ly: 0, fire: null };
function setupTouch() {
  const joy = $('joy'), knob = joy.querySelector('i');
  const zone = (x) => x < innerWidth * 0.42;
  addEventListener('touchstart', e => {
    if (!G) return; ac();
    for (const t of e.changedTouches) {
      const el = t.target;
      if (el.closest && el.closest('#mFire')) { TT.fire = t.identifier; fireHeld = true; TT.look = TT.look ?? t.identifier; TT.lx = t.clientX; TT.ly = t.clientY; continue; }
      if (el.closest && el.closest('#mJump')) { wantJump = true; continue; }
      if (el.closest && el.closest('#mRel')) { reload(ME); continue; }
      if (el.closest && el.closest('#mScope')) { scoped = !scoped; continue; }
      if (el.closest && el.closest('button, .scr, #dead')) continue;
      if (zone(t.clientX) && TT.joy == null) { TT.joy = t.identifier; TT.jx = t.clientX; TT.jy = t.clientY; joy.style.left = (t.clientX - 65) + 'px'; joy.style.top = (t.clientY - 65) + 'px'; joy.style.bottom = 'auto'; knob.style.transform = ''; }
      else if (TT.look == null) { TT.look = t.identifier; TT.lx = t.clientX; TT.ly = t.clientY; }
    }
  }, { passive: false });
  addEventListener('touchmove', e => {
    if (!G) return; e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === TT.joy) { let dx = t.clientX - TT.jx, dy = t.clientY - TT.jy; const L = Math.hypot(dx, dy); if (L > 55) { dx *= 55 / L; dy *= 55 / L; } TT.mx = dx / 55; TT.my = dy / 55; knob.style.transform = `translate(${dx}px,${dy}px)`; }
      if (t.identifier === TT.look) { mdx += (t.clientX - TT.lx) * 1.6; mdy += (t.clientY - TT.ly) * 1.6; TT.lx = t.clientX; TT.ly = t.clientY; }
    }
  }, { passive: false });
  const end = e => {
    for (const t of e.changedTouches) {
      if (t.identifier === TT.joy) { TT.joy = null; TT.mx = TT.my = 0; knob.style.transform = ''; joy.style.left = '30px'; joy.style.top = 'auto'; joy.style.bottom = '40px'; }
      if (t.identifier === TT.look) TT.look = null;
      if (t.identifier === TT.fire) { TT.fire = null; fireHeld = false; }
    }
  };
  addEventListener('touchend', end); addEventListener('touchcancel', end);
}
if (TOUCH) setupTouch();

function reload(e) { if (!e || !e.alive || e.rlT > 0 || e.ammo >= W[e.w].mag) return; e.rlT = W[e.w].rl; if (e === ME) { sfx('rel'); scoped = false; } }

/* ───────── 조작 ───────── */
function stepMe(dt) {
  const e = ME;
  if (!e.alive) return;
  const w = W[e.w];
  const sens = 0.0022 * S.sens * (scoped && w.scope ? 0.3 : 1);
  e.ry -= mdx * sens; e.rx = clamp(e.rx - mdy * sens, -1.45, 1.45); mdx = mdy = 0;
  if (!G.live) { e.vel.set(0, 0, 0); return; }
  let fx = 0, fz = 0;
  if (K.KeyW || K.ArrowUp) fz -= 1; if (K.KeyS || K.ArrowDown) fz += 1; if (K.KeyA || K.ArrowLeft) fx -= 1; if (K.KeyD || K.ArrowRight) fx += 1;
  if (TT.mx || TT.my) { fx += TT.mx; fz += TT.my; }
  const L = Math.hypot(fx, fz); if (L > 1) { fx /= L; fz /= L; }
  const sp = SPEED * (scoped && w.scope ? 0.45 : 1) * (e.rlT > 0 ? 0.85 : 1);
  const s = Math.sin(e.ry), c = Math.cos(e.ry);
  const tx = (fx * c + fz * s) * sp, tz = (-fx * s + fz * c) * sp;
  const acc = e.onG ? 14 : 4; e.vel.x += (tx - e.vel.x) * Math.min(1, acc * dt); e.vel.z += (tz - e.vel.z) * Math.min(1, acc * dt);
  if (wantJump && e.onG) { e.vel.y = JUMP; e.onG = false; } wantJump = false;
  physics(e, dt);
  // 사격
  let trig = fireHeld;
  if (S.auto && TOUCH && !trig) trig = aimOnEnemy(e);
  $('xh').classList.toggle('on', aimOnEnemy(e));
  if (trig && e.fireT <= 0 && e.rlT <= 0) {
    if (e.ammo <= 0) reload(e);
    else {
      e.ammo--; e.fireT = w.rof; e.seq++; shoot(e, scoped); sfx(e.w, 0.7);
      e.rx = clamp(e.rx + w.rec * (scoped ? 0.5 : 1), -1.45, 1.45); e.ry += rnd(-w.rec, w.rec) * 0.4; e.recoil = 1;
      flash.visible = true; flash.material.rotation = Math.random() * 6; setTimeout(() => flash.visible = false, 45);
      if (w.scope && scoped) setTimeout(() => { scoped = false; }, 120);
      if (e.ammo <= 0) setTimeout(() => reload(e), 250);
    }
  }
}
let aimCache = { t: 0, v: false };
function aimOnEnemy(e) {
  const t = now(); if (t - aimCache.t < 0.05) return aimCache.v; aimCache.t = t;
  const eye = eyeOf(e, new THREE.Vector3()), d = dirOf(e.ry, e.rx, new THREE.Vector3());
  const wall = rayWorld(eye, d, W[e.w].range); let hit = false;
  for (const o of G.ents) {
    if (!o || o.team === e.team || !o.alive) continue;
    const c = _v.set(o.pos.x, o.pos.y + 1.1, o.pos.z); const th = raySphere(eye, d, c, 0.75);
    if (th >= 0 && th < wall) { hit = true; break; }
  }
  aimCache.v = hit; return hit;
}
function physics(e, dt) {
  e.vel.y -= GRAV * dt;
  const p = e.pos; const ox = p.x, oz = p.z;
  p.x += e.vel.x * dt; p.z += e.vel.z * dt;
  pushOut(p);
  p.x = clamp(p.x, -AX + RAD, AX - RAD); p.z = clamp(p.z, -AZ + RAD, AZ - RAD);
  p.y += e.vel.y * dt;
  const g = groundAt(p.x, p.z, Math.max(p.y, p.y - e.vel.y * dt));
  if (p.y <= g) { if (g - p.y > 0.01 && e.onG) p.y = g; else p.y = g; e.vel.y = Math.max(0, e.vel.y); e.onG = true; }
  else e.onG = p.y - g < 0.05;
  if (dt > 0) { e._spd = Math.hypot(p.x - ox, p.z - oz) / dt; }
}

/* 봇 AI (호스트만) */
function brainOf(e) {
  if (!e.brain) e.brain = { tgt: null, path: [], pathT: 0, react: 0.6, strafe: 1, strT: 0, err: LVL[G.lvl].err, aggro: -1, jumpT: 0, roam: null, seeT: 0 };
  return e.brain;
}
function stepBot(e, dt) {
  if (!e.alive) return;
  const b = brainOf(e), L = LVL[G.lvl], w = W[e.w];
  if (!G.live) { physics(e, dt); return; }
  const eye = eyeOf(e, new THREE.Vector3());
  // 목표 고르기
  b.seeT -= dt;
  if (b.seeT <= 0) {
    b.seeT = 0.25; let best = null, bd = 1e9;
    for (const o of G.ents) {
      if (!o || o.team === e.team || !o.alive) continue;
      const d = o.pos.distanceTo(e.pos); if (d > 60) continue;
      const vis = los(eye, { x: o.pos.x, y: o.pos.y + 1.2, z: o.pos.z }) || los(eye, { x: o.pos.x, y: o.pos.y + 1.6, z: o.pos.z });
      const score = d - (o.slot === b.aggro ? 15 : 0);
      if (vis && score < bd) { bd = score; best = o; }
    }
    if (best && best !== b.tgt) { b.react = L.react * rnd(0.8, 1.3); }
    if (best) b.last = best.pos.clone();
    b.tgt = best;
  }
  let mvx = 0, mvz = 0;
  const T = b.tgt;
  if (T && T.alive) {
    const tp = T.pos; const dx = tp.x - e.pos.x, dz = tp.z - e.pos.z, dist = Math.hypot(dx, dz);
    const want = Math.atan2(-dx, -dz), wantX = Math.atan2(tp.y + 1.15 - (e.pos.y + EYE), dist);
    let dy = ((want - e.ry + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    e.ry += clamp(dy, -L.turn * dt, L.turn * dt); e.rx += clamp(wantX - e.rx, -L.turn * dt, L.turn * dt);
    // 거리 유지 + 좌우 무빙
    const pref = e.w === 'shotgun' ? 5 : e.w === 'sniper' ? 26 : 14;
    const fwd = dist > pref + 3 ? 1 : dist < pref - 4 ? -0.7 : 0;
    b.strT -= dt; if (b.strT <= 0) { b.strT = rnd(0.5, 1.4); b.strafe = Math.random() < 0.5 ? -1 : 1; if (Math.random() < 0.15 && e.onG) e.vel.y = JUMP; }
    const s = Math.sin(e.ry), c = Math.cos(e.ry);
    mvx = -s * fwd + c * b.strafe * 0.8; mvz = -c * fwd - s * b.strafe * 0.8;
    b.react -= dt;
    if (b.react <= 0 && Math.abs(dy) < 0.15 && dist < w.range * 0.9 && e.fireT <= 0 && e.rlT <= 0) {
      if (e.ammo <= 0) reload(e); else { e.ammo--; e.fireT = w.rof * (e.w === 'rifle' ? rnd(1, 1.6) : rnd(1.1, 1.6)); e.seq++; shoot(e, true); const dd = ME ? e.pos.distanceTo(ME.pos) : 30; sfx(e.w, clamp(1.2 - dd / 50, 0.08, 0.6)); }
    }
    b.path = [];
  } else {
    // 길찾기: 마지막 본 곳 → 아니면 적 진영 쪽 아무 데나
    b.pathT -= dt;
    if (b.pathT <= 0 || !b.path.length) {
      b.pathT = 2.5;
      let dest = b.last;
      if (!dest || dest.distanceTo(e.pos) < 2) { b.last = null; dest = new THREE.Vector3(rnd(-6, 22) * (e.team ? -1 : 1), 0, rnd(-18, 18)); }
      b.path = astar(e.pos.x, e.pos.z, dest.x, dest.z);
    }
    if (b.path.length) {
      const [px, pz] = b.path[0]; const dx = px - e.pos.x, dz = pz - e.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.7) b.path.shift();
      else { mvx = dx / d; mvz = dz / d; const want = Math.atan2(-dx, -dz); let dy = ((want - e.ry + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; e.ry += clamp(dy, -4 * dt, 4 * dt); e.rx *= 0.9; }
    }
    if (e.ammo < W[e.w].mag * 0.5) reload(e);
  }
  const sp = SPEED * 0.92;
  e.vel.x += (mvx * sp - e.vel.x) * Math.min(1, 10 * dt); e.vel.z += (mvz * sp - e.vel.z) * Math.min(1, 10 * dt);
  const bx = e.pos.x, bz = e.pos.z;
  physics(e, dt);
  // 막히면 점프
  if ((mvx || mvz) && e._spd < 1 && e.onG) { b.jumpT += dt; if (b.jumpT > 0.4) { e.vel.y = JUMP; b.jumpT = 0; b.pathT = 0; } } else b.jumpT = 0;
}

function stepEnt(e, dt) { // 공통: 장전, 재생, 부활
  e.fireT -= dt; e.prot = Math.max(0, e.prot - dt);
  if (e.rlT > 0) { e.rlT -= dt; if (e.rlT <= 0) { e.ammo = W[e.w].mag; e.rlT = 0; } }
  if (e.ctrl === 'me' || e.ctrl === 'bot') {
    if (e.alive && e.hp < HP && now() - e.lastDmg > 3.5) e.hp = Math.min(HP, e.hp + 22 * dt);
    if (!e.alive && G.live) { e.respT -= dt; if (e.respT <= 0) { if (e.ctrl === 'bot') e.nextW = WK[Math.random() * 3 | 0]; spawnAt(e); e.mesh.visible = e !== ME; if (e === ME) onRespawn(); } }
  }
}

/* 원격 보간 */
function applyRemote(e, s) {
  if (!s) return;
  const nx = s.x, ny = s.y, nz = s.z;
  if (!e.has || Math.hypot(nx - e.tgt.x, nz - e.tgt.z) > 6) e.pos.set(nx, ny, nz);
  e.tgt.set(nx, ny, nz); e.tRy = s.r; e.tRx = s.p; e.has = true;
  if (e.ctrl === 'remote') {
    e.hp = s.h; e.w = s.w || e.w; e.ammo = s.am ?? e.ammo;
    const wasAlive = e.alive; e.alive = !!s.a; if (!wasAlive && e.alive) e.mesh.visible = true;
    if (s.q > e.lastSeq && e.alive) { if (e.lastSeq) remoteShotFX(e); e.lastSeq = s.q; } else e.lastSeq = s.q;
  }
}
function stepRemote(e, dt) {
  const k = Math.min(1, dt * 14);
  e.pos.x += (e.tgt.x - e.pos.x) * k; e.pos.y += (e.tgt.y - e.pos.y) * k; e.pos.z += (e.tgt.z - e.pos.z) * k;
  let dy = ((e.tRy - e.ry + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; e.ry += dy * k; e.rx += (e.tRx - e.rx) * k;
  e._spd = Math.hypot(e.tgt.x - e.pos.x, e.tgt.z - e.pos.z) * 10;
}
function stateOf(e) { return { x: +e.pos.x.toFixed(2), y: +e.pos.y.toFixed(2), z: +e.pos.z.toFixed(2), r: +e.ry.toFixed(3), p: +e.rx.toFixed(3), h: Math.round(e.hp), a: e.alive ? 1 : 0, w: e.w, q: e.seq, am: e.ammo }; }

/* ───────── 화면 ───────── */
function resize() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
function toast(t, ms = 2200) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), ms); }
function center(t, col = '#fff') { const el = $('center'); el.textContent = t; el.style.color = col; clearTimeout(center._t); center._t = setTimeout(() => el.textContent = '', 1300); }
function hitMark(head) { const h = $('hm'); h.className = head ? 'hd' : ''; h.style.opacity = 1; sfx(head ? 'head' : 'hit'); clearTimeout(hitMark._t); hitMark._t = setTimeout(() => h.style.opacity = 0, 140); }
function feed(a, v, w, hd) {
  const d = document.createElement('div'); d.className = (a.team ? 'r' : 'b') + (a === ME || v === ME ? ' me' : '');
  d.innerHTML = ''; const s1 = document.createElement('span'); s1.textContent = a.name; s1.className = a.team ? 'r' : 'b';
  const s2 = document.createElement('span'); s2.textContent = ` ${W[w] ? W[w].ic : '🔫'}${hd ? '🎯' : ''} `;
  const s3 = document.createElement('span'); s3.textContent = v.name; s3.className = v.team ? 'r' : 'b';
  d.append(s1, s2, s3); const f = $('feed'); f.prepend(d); while (f.children.length > 5) f.lastChild.remove(); setTimeout(() => d.remove(), 6000);
}
function updScore() { $('s0').textContent = G.score[0]; $('s1').textContent = G.score[1]; }
function showBoard(on) {
  $('board').hidden = !on; if (!on || !G) return;
  const tb = $('bT'); tb.replaceChildren();
  const list = G.ents.filter(Boolean).sort((a, b) => a.team - b.team || b.kills - a.kills);
  for (const e of list) { const tr = document.createElement('tr'); tr.className = 't' + e.team + (e === ME ? ' mine' : ''); for (const v of [e.team ? '●' : '●', e.name + (e.ctrl === 'bot' || (!e.uid) ? ' 🤖' : ''), e.kills, e.deaths]) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } tb.append(tr); }
}
$('bBoard').addEventListener('click', () => { showBoard($('board').hidden); });
function wpnButtons(el, cur, cb) {
  el.replaceChildren();
  for (const k of WK) { const w = W[k]; const b = document.createElement('button'); b.className = k === cur ? 'on' : ''; b.innerHTML = `<span class="ic">${w.ic}</span><b>${w.n}</b><small>${w.d}</small>`; b.onclick = () => { cb(k); for (const x of el.children) x.classList.toggle('on', x === b); }; el.append(b); }
}
function pickNext(k) { if (!ME) return; ME.nextW = k; S.w = k; saveS(); wpnButtons($('dW'), k, pickNext); }
function onRespawn() { $('dead').hidden = true; scoped = false; showVM(); }
function showVM() { for (const k in vmMeshes) vmMeshes[k].visible = ME && k === ME.w && ME.alive; $('mScope').hidden = !(ME && W[ME.w].scope); }

/* ───────── 경기 시작/진행 ───────── */
// cfg: {mode, slots:[{n,u,w}|null x6], lvl, start (ms, 서버 시간), mySlot, net:bool, mid}
function startMatch(cfg) {
  if (G) cleanupMatch();
  G = { mode: cfg.mode, lvl: cfg.lvl || 'normal', ents: [], score: [0, 0], start: cfg.start, net: !!cfg.net, mid: cfg.mid, over: false, live: false, started: false, host: -1, pres: {}, sendT: 0, joinT: Date.now() };
  for (let s = 0; s < 6; s++) G.ents[s] = cfg.slots[s] ? newEnt(s, cfg.slots[s]) : null;
  ME = G.ents[cfg.mySlot];
  ME.ctrl = 'me'; ME.nextW = ME.w = S.w; ME.ammo = W[ME.w].mag; ME.mesh.visible = false;
  for (const e of G.ents) if (e) drawTag(e);
  if (!G.net) for (const e of G.ents) if (e && e !== ME) e.ctrl = 'bot';
  showScreen(null); $('hud').hidden = false; document.body.classList.add('playing');
  $('mob').hidden = !TOUCH; $('dead').hidden = true; $('feed').replaceChildren(); updScore();
  $('goal').textContent = `먼저 ${WIN_K}킬 · ${cfg.mode === 'friendly' ? '친선전 (보상 없음)' : '빠른 대전'}`;
  showVM(); scoped = false; fireHeld = false;
  if (!TOUCH) { $('lockHint').hidden = false; try { cv.requestPointerLock(); } catch (e) {} }
  if (TOUCH && window.oaLand && !startMatch._land) { startMatch._land = 1; try { oaLand({ playing: () => !!G && !G.over, pause: () => {} }); } catch (e) {} }
  wakeLock(true);
}
function cleanupMatch() {
  if (!G) return;
  for (const e of G.ents) if (e) scene.remove(e.mesh);
  if (G.net) net.leaveMatch();
  G = null; ME = null; showVM();
}
function clock() { return G.net ? net.serverNow() : Date.now(); }
function hostCheck() {
  if (!G.net) return;
  const t = clock();
  let host = -1;
  for (let s = 0; s < 6; s++) { const e = G.ents[s]; if (e && e.uid && G.pres[s]) { host = s; break; } }
  G.host = host;
  const iAmHost = host === ME.slot;
  for (const e of G.ents) {
    if (!e || e === ME) continue;
    const human = e.uid && (G.pres[e.slot] || t < G.start + 4000);
    const want = human ? 'remote' : iAmHost ? 'bot' : 'remote';
    if (want !== e.ctrl) {
      if (want === 'bot') { e.brain = null; if (e.has) { e.pos.copy(e.tgt); e.ry = e.tRy; } if (!e.alive) e.respT = RESPAWN; }
      e.ctrl = want;
    }
  }
}

let wl = null; async function wakeLock(on) { try { if (on && navigator.wakeLock && !wl) wl = await navigator.wakeLock.request('screen'); if (!on && wl) { wl.release(); wl = null; } } catch (e) {} }

function step(dt) {
  if (!G) return;
  const t = clock();
  const pre = (G.start - t) / 1000;
  const cd = $('cd');
  if (pre > 0) { const n = Math.ceil(pre); cd.textContent = n <= 3 ? n : ''; if (n <= 3 && n !== step._n) { sfx('tick'); step._n = n; } if (n > 3) center('곧 시작해!'); G.live = false; }
  else if (!G.over) { if (!G.live) { G.live = true; G.started = true; cd.textContent = 'GO!'; sfx('go'); setTimeout(() => { if (cd.textContent === 'GO!') cd.textContent = ''; }, 800); } }
  const left = Math.max(0, MATCH_T - Math.max(0, -pre)); $('tm').textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
  $('tm').style.color = left < 30 ? '#ff6070' : '';
  G.hcT = (G.hcT || 0) - dt; if (G.hcT <= 0) { G.hcT = 0.5; hostCheck(); }
  for (const e of G.ents) {
    if (!e) continue;
    if (e.ctrl === 'me') stepMe(dt); else if (e.ctrl === 'bot') stepBot(e, dt); else stepRemote(e, dt);
    stepEnt(e, dt);
  }
  // 끝났는지 (호스트/오프라인이 판단)
  const amHost = !G.net || G.host === ME.slot;
  if (amHost && G.live && !G.over && !G.endSent && (G.score[0] >= WIN_K || G.score[1] >= WIN_K || left <= 0)) { G.endSent = true; emit({ k: 'e', s0: G.score[0], s1: G.score[1] }); }
  // 네트워크 전송
  if (G.net) {
    G.sendT -= dt;
    if (G.sendT <= 0) {
      G.sendT = 1 / 12; const up = {};
      for (const e of G.ents) { if (!e || (e.ctrl !== 'me' && e.ctrl !== 'bot')) continue; const s = stateOf(e); const k = JSON.stringify(s); if (k !== e.lastSent || now() - e.sentAt > 1) { up[e.slot] = s; e.lastSent = k; e.sentAt = now(); } }
      if (Object.keys(up).length) net.sendStates(up);
    }
  }
  // HUD
  if (ME) {
    const hp = Math.max(0, ME.hp); $('hpI').style.width = hp + '%'; $('hpN').textContent = Math.ceil(hp);
    $('hpI').style.background = hp < 35 ? 'linear-gradient(90deg,#ff3b4b,#ff8a5a)' : '';
    $('wN').textContent = W[ME.w].n; $('aN').textContent = ME.rlT > 0 ? '장전' : ME.ammo; $('aM').textContent = ME.rlT > 0 ? '' : '/' + W[ME.w].mag;
    if (!ME.alive && !G.over) { if ($('dead').hidden) { $('dead').hidden = false; wpnButtons($('dW'), ME.nextW, pickNext); scoped = false; showVM(); } $('dTm').textContent = Math.max(1, Math.ceil(ME.respT)); }
    const sc = scoped && W[ME.w].scope && ME.alive; $('scope').style.display = sc ? 'block' : 'none'; VM.visible = !sc;
    const fov = sc ? 22 : 75; if (Math.abs(cam.fov - fov) > 0.1) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 20); cam.updateProjectionMatrix(); }
    const spr = (Math.hypot(ME.vel.x, ME.vel.z) > 1 ? 14 : 6) + ME.recoil * 10; const xs = $('xh').children;
    xs[0].style.top = (-spr - 8) + 'px'; xs[1].style.top = spr + 'px'; xs[2].style.left = (-spr - 8) + 'px'; xs[3].style.left = spr + 'px';
    $('xh').style.display = sc ? 'none' : '';
  }
}

function render(dt) {
  if (G && ME) {
    cam.position.set(ME.pos.x, ME.pos.y + EYE, ME.pos.z); cam.rotation.set(ME.rx, ME.ry, 0, 'YXZ');
    // 총 흔들림
    ME.recoil = Math.max(0, ME.recoil - dt * 8); const bob = Math.hypot(ME.vel.x, ME.vel.z) > 1 && ME.onG ? Math.sin(now() * 11) : 0;
    VM.position.set(0.2 + bob * 0.01, -0.2 + Math.abs(bob) * 0.012 - (ME.rlT > 0 ? 0.1 : 0), -0.42 + ME.recoil * 0.05);
    VM.rotation.x = ME.recoil * 0.12 + (ME.rlT > 0 ? -0.5 : 0);
    for (const e of G.ents) {
      if (!e || e === ME) continue;
      const m = e.mesh, u = m.userData;
      m.visible = e.alive; m.position.copy(e.pos); m.rotation.y = e.ry; u.up.rotation.x = clamp(e.rx, -0.8, 0.8) * 0.6;
      e.anim += dt * (e._spd || 0) * 1.6; const sw = Math.min(1, (e._spd || 0) / 3) * Math.sin(e.anim) * 0.6;
      u.legL.rotation.x = sw; u.legR.rotation.x = -sw;
      if (Math.round(e.hp) !== e._tagHp) drawTag(e);
      u.tag.visible = e.alive;
      if (e.prot > 0 && e.ctrl !== 'remote') m.visible = e.alive && (Math.floor(now() * 10) % 2 === 0);
    }
  } else {
    // 로비 배경: 천천히 도는 카메라
    const a = now() * 0.08; cam.position.set(Math.cos(a) * 34, 16, Math.sin(a) * 24); cam.lookAt(0, 0, 0); VM.visible = false;
  }
  stepFX(dt);
  R.render(scene, cam);
}

let last = performance.now();
function loop(t) {
  requestAnimationFrame(loop);
  let dt = (t - last) / 1000; last = t; if (dt > 0.1) dt = 0.1;
  try { step(dt); } catch (e) { console.error(e); }
  render(dt);
}
requestAnimationFrame(loop);

/* ───────── 경기 끝 ───────── */
function endMatch(ev) {
  if (!G || G.over) return; G.over = true; G.live = false; fireHeld = false;
  G.score = [ev.s0, ev.s1]; updScore();
  const my = ME.team, win = G.score[my] > G.score[1 - my], draw = G.score[0] === G.score[1];
  $('resT').textContent = draw ? '무승부' : win ? '승리!' : '패배';
  $('resT').style.color = draw ? '#ddd' : win ? '#ffd447' : '#ff6070';
  $('resS').innerHTML = `<span class="b">${G.score[0]}</span> : <span class="r">${G.score[1]}</span>`;
  const list = G.ents.filter(Boolean).sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
  const mvp = list[0];
  let tro = '';
  if (G.mode === 'quick') {
    let d = draw ? 2 : win ? 8 : -4; if (mvp === ME) d += 2; S.tro = Math.max(0, (S.tro || 0) + d); saveS(); $('tro').textContent = S.tro;
    tro = `🏆 ${d >= 0 ? '+' : ''}${d}${mvp === ME ? ' (MVP 보너스 +2)' : ''}  → ${S.tro}`;
  } else tro = '친선전이라 트로피 변화 없음';
  $('resTro').textContent = tro;
  const tb = $('resB'); tb.replaceChildren();
  for (const e of list) { const tr = document.createElement('tr'); tr.className = 't' + e.team + (e === ME ? ' mine' : ''); for (const v of ['●', (e === mvp ? '⭐ ' : '') + e.name, `${e.kills} 킬`, `${e.deaths} 데스`]) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } tb.append(tr); }
  $('bAgain').textContent = G.mode === 'friendly' ? '방으로' : '다시 하기';
  setTimeout(() => { if (!G) return; showScreen('result'); if (document.pointerLockElement) document.exitPointerLock(); }, 1200);
  sfx(win ? 'go' : 'hurt');
  if (G.net && G.host === ME.slot) net.scheduleCleanup(G.mid);
  wakeLock(false);
}

/* ───────── 화면 전환 / 로비 ───────── */
const SCR = ['lobby', 'frMenu', 'room', 'queue', 'pause', 'result'];
function showScreen(id) {
  for (const s of SCR) $(s).hidden = s !== id;
  if (id && id !== 'pause') { $('hud').hidden = true; document.body.classList.remove('playing'); $('lockHint').hidden = true; $('board').hidden = true; }
}
function leaveToLobby() { cleanupMatch(); showScreen('lobby'); refreshLobby(); }
$('bQuit').onclick = () => { leaveToLobby(); };
$('bResume').onclick = () => { $('pause').hidden = true; if (!TOUCH) cv.requestPointerLock(); };
$('bMenu').onclick = () => { $('pause').hidden = false; if (document.pointerLockElement) document.exitPointerLock(); };
$('bLobby').onclick = () => leaveToLobby();
$('bAgain').onclick = () => {
  const mode = G && G.mode; cleanupMatch();
  if (mode === 'friendly' && net.room) { showScreen('room'); net.backToRoom(); }
  else quick();
};

// 로비 UI
$('nick').value = S.nick; $('nick').oninput = () => { S.nick = $('nick').value.trim().slice(0, 10) || S.nick; saveS(); net.rename(S.nick); };
$('tro').textContent = S.tro || 0;
$('sens').value = S.sens; $('sens').oninput = () => { S.sens = +$('sens').value; saveS(); };
$('auto').checked = !!S.auto; $('auto').onchange = () => { S.auto = $('auto').checked; saveS(); };
$('autoL').hidden = !TOUCH;
$('snd').checked = !!S.snd; $('snd').onchange = () => { S.snd = $('snd').checked; saveS(); };
wpnButtons($('wpnPick'), S.w, k => { S.w = k; saveS(); });
$('help').innerHTML = TOUCH ? '왼쪽 드래그 이동 · 오른쪽 드래그 시점 · 발사 버튼 누른 채로 끌면 조준도 돼' : '<b>WASD</b> 이동 <b>마우스</b> 조준 <b>클릭</b> 발사 <b>우클릭</b> 저격 조준 <b>R</b> 장전 <b>Space</b> 점프 <b>Tab</b> 점수판';

function refreshLobby() {
  if (net._gname && /^플레이어\d+$/.test(S.nick)) { S.nick = net._gname; saveS(); $('nick').value = S.nick; net.rename(S.nick); }
  const p = net.party; const inP = !!p;
  $('pBtns').hidden = inP; $('pBtns2').hidden = !inP; $('pCode').textContent = inP ? p.code : '';
  const pm = $('pMem'); pm.replaceChildren();
  if (inP) for (const [u, m] of Object.entries(p.mem || {})) { const s = document.createElement('span'); s.textContent = m.n + (u === net.uid ? ' (나)' : ''); if (u === p.l) s.className = 'l'; pm.append(s); }
  else { const s = document.createElement('small'); s.style.color = '#889'; s.style.fontSize = '12px'; s.textContent = '친구랑 파티 맺으면 같은 팀으로 같이 큐 돌려 (최대 3명)'; pm.append(s); }
  const follower = inP && p.l !== net.uid;
  $('bQuick').disabled = follower; $('bFriendly').disabled = follower;
  $('bQuick').querySelector('small').textContent = follower ? '파티장이 시작하면 같이 들어가' : '3:3 · 빈자리는 봇 · 트로피';
  $('netst').textContent = NET.ok ? '🟢 온라인 — 친구랑 같이 할 수 있어' : NET.err ? '🔴 서버 연결 안 됨 — 빠른 대전은 봇이랑 해' : '서버 연결 중…';
}
net.onChange = () => { if (!$('lobby').hidden) refreshLobby(); };

// 빠른 대전
function quick() {
  ac();
  if (!NET.ok) { soloQuick(); return; }
  showScreen('queue'); $('qT').textContent = '상대 찾는 중…'; $('bQCancel').hidden = false;
  net.queue({ n: S.nick, w: S.w });
}
function soloQuick() {
  const slots = []; const names = BOT_NAMES.slice().sort(() => Math.random() - 0.5);
  for (let s = 0; s < 6; s++) slots.push(s === 0 ? { n: S.nick, u: 'me', w: S.w } : { n: names[s], w: WK[Math.random() * 3 | 0] });
  startMatch({ mode: 'quick', slots, lvl: 'normal', start: Date.now() + 4000, mySlot: 0, net: false });
}
$('bQuick').onclick = quick;
$('bQCancel').onclick = () => { net.cancelQueue(); showScreen('lobby'); refreshLobby(); };
net.onQueue = (info) => { // {count, wait, follower}
  if ($('queue').hidden) showScreen('queue');
  $('qN').textContent = `${info.count} / 6`;
  $('qT').textContent = info.follower ? '파티장이 매칭 중…' : '상대 찾는 중…';
  $('qS').textContent = info.left > 0 ? `${Math.ceil(info.left)}초 안에 안 차면 빈자리는 봇이 채워` : '경기 만드는 중…';
  $('bQCancel').hidden = !!info.follower;
};
net.onQueueEnd = () => { if (!$('queue').hidden) { showScreen('lobby'); refreshLobby(); } };
net.onMatch = (m, mySlot) => { // 네트워크 경기 시작
  startMatch({ mode: m.mode, slots: m.slots, lvl: m.lvl, start: m.start, mySlot, net: true, mid: m.id });
};
net.onState = (slot, s) => { if (!G) return; const e = G.ents[slot]; if (e && e.ctrl === 'remote') applyRemote(e, s); else if (e) { e.tgt.set(s.x, s.y, s.z); e.tRy = s.r; e.has = true; } };
net.onEvent = ev => onEvent(ev);
net.onPresence = pres => { if (G) { G.pres = pres; hostCheck(); } };

// 친선전
$('bFriendly').onclick = () => { if (!NET.ok) { toast('친선전은 서버 연결이 필요해'); return; } showScreen('frMenu'); };
$('bFrBack').onclick = () => { showScreen('lobby'); refreshLobby(); };
$('bRoomMake').onclick = async () => { const c = await net.createRoom({ n: S.nick }); if (c) showScreen('room'); };
$('bRoomJoin').onclick = async () => { const c = $('rIn').value.trim().toUpperCase(); if (c.length < 4) return toast('방 코드를 넣어줘'); const r = await net.joinRoom(c, { n: S.nick }); if (r === true) showScreen('room'); else toast(r); };
$('bRLeave').onclick = () => { net.leaveRoom(); showScreen('lobby'); refreshLobby(); };
$('bRCopy').onclick = () => copy(net.room && net.room.code, 'R');
$('rLvl').onchange = () => net.roomSet({ lvl: $('rLvl').value });
document.querySelectorAll('[data-b]').forEach(b => b.onclick = () => net.roomBots(+b.dataset.b, +b.dataset.d));
$('bRStart').onclick = () => { const r = net.roomStart(); if (r !== true) toast(r); };
net.onRoom = (r) => {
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
    const ps = Object.entries(r.p || {}).filter(([, p]) => (p.t || 0) === t);
    for (const [u, p] of ps) { const b = document.createElement('button'); b.textContent = (u === r.h ? '👑 ' : '') + p.n + (u === net.uid ? ' (나)' : ''); b.onclick = () => { if (host) net.roomSwap(u); }; col.append(b); }
    const bots = (r.b || [0, 0])[t] || 0; $('rB' + t).textContent = bots;
    for (let i = 0; i < bots; i++) { const d = document.createElement('div'); d.className = 'chips'; const s = document.createElement('button'); s.className = 'bot'; s.textContent = '🤖 봇'; col.append(s); }
  }
};

// 파티
$('bPMake').onclick = async () => { if (!NET.ok) return toast('서버 연결이 필요해'); await net.createParty({ n: S.nick }); refreshLobby(); };
$('bPJoin').onclick = async () => { if (!NET.ok) return toast('서버 연결이 필요해'); const c = $('pIn').value.trim().toUpperCase(); const r = await net.joinParty(c, { n: S.nick }); if (r !== true) toast(r); refreshLobby(); };
$('bPLeave').onclick = () => { net.leaveParty(); refreshLobby(); };
$('bPCopy').onclick = () => copy(net.party && net.party.code, 'P');
function copy(t, k) { if (!t) return; const url = `${location.origin}${location.pathname}#${k}-${t}`; const txt = `오량 스쿼드 ${k === 'R' ? '친선전' : '파티'} 같이 하자! 코드 ${t}\n${url}`; try { navigator.clipboard.writeText(txt).then(() => toast('링크 복사했어: ' + t), () => toast('코드: ' + t)); } catch (e) { toast('코드: ' + t); } }
net.onToast = toast;

showScreen('lobby'); refreshLobby();
net.init(S.nick).then(() => refreshLobby()).catch(() => refreshLobby());

// 개발용 접근
window.__fps = { get G() { return G; }, get ME() { return ME; }, soloQuick, S, emit: ev => emit(ev) };
