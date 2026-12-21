// 오량 스쿼드 맵: 충돌 · 레이캐스트 · 길찾기 · 3D 장면
import * as THREE from 'three';
import { RAD, STEP, TEAMC } from './config.js?v=7';

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const rnd = (a, b) => a + Math.random() * (b - a);

/* ── 맵 데이터 ── */
export const AX = 32, AZ = 22;
export const BOX = [];          // {x0,x1,y0,y1,z0,z1,c, dyn}
export const SMOKES = [];       // {x,y,z,r,until}
function B(x, z, w, d, h, y0 = 0, c = 'crate') { const b = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0, y1: y0 + h, c }; BOX.push(b); return b; }
function M(x, z, w, d, h, y0 = 0, c) { B(x, z, w, d, h, y0, c); B(-x, -z, w, d, h, y0, c); }
// 외벽
B(0, -AZ - 0.5, AX * 2 + 2, 1, 6, 0, 'outer'); B(0, AZ + 0.5, AX * 2 + 2, 1, 6, 0, 'outer');
B(-AX - 0.5, 0, 1, AZ * 2, 6, 0, 'outer'); B(AX + 0.5, 0, 1, AZ * 2, 6, 0, 'outer');
// 가운데 단상
B(0, 0, 6, 6, 1.6, 0, 'stone');
B(3.5, 0, 1, 2.4, 1.1, 0, 'stone'); B(4.5, 0, 1, 2.4, 0.55, 0, 'stone');
B(-3.5, 0, 1, 2.4, 1.1, 0, 'stone'); B(-4.5, 0, 1, 2.4, 0.55, 0, 'stone');
B(0, 2.75, 3, 0.4, 0.9, 1.6, 'wood'); B(0, -2.75, 3, 0.4, 0.9, 1.6, 'wood');
// 스폰 방 벽
M(25, -17, 1, 10, 4.2, 0, 'wall'); M(25, 17, 1, 10, 4.2, 0, 'wall'); M(25, 0, 1, 8, 4.2, 0, 'wall');
M(25, 0, 1.2, 8.2, 0.3, 4.2, 'trim');
// 미드와 길목을 나누는 벽
M(8, 11, 10, 1, 3.6, 0, 'wall'); M(-8, 11, 10, 1, 3.6, 0, 'wall');
M(8, 11, 10.2, 1.2, 0.25, 3.6, 'trim'); M(-8, 11, 10.2, 1.2, 0.25, 3.6, 'trim');
// 미드
M(8, 4.5, 1.4, 1.4, 3.6, 0, 'stone'); M(8, -4.5, 1.4, 1.4, 3.6, 0, 'stone');
M(13, 0, 2, 3, 1.2, 0, 'crate');
M(18, 5, 2, 2, 1.4, 0, 'crate'); M(18, 5, 1.3, 1.3, 1.0, 1.4, 'crate'); M(18, -5, 2, 2, 1.4, 0, 'crate');
M(21.5, 9, 3, 2.4, 2.6, 0, 'cont');
// 길목 (위쪽 +z / 아래쪽 -z)
M(14, 18.5, 6, 5, 1.8, 0, 'stone'); M(10.5, 18.5, 1, 2.5, 1.2, 0, 'stone'); M(9.5, 18.5, 1, 2.5, 0.6, 0, 'stone');
M(14, 16.15, 6, 0.3, 0.9, 1.8, 'wood');
M(-12, 17, 2.5, 2, 1.3, 0, 'crate'); M(3, 17, 2, 2, 1.2, 0, 'crate'); M(-3, 19.5, 1.6, 1.6, 1.0, 0, 'crate');
M(20, 15, 2, 2, 1.3, 0, 'crate'); M(-19, 14.5, 3, 2.4, 2.6, 0, 'cont');
export const SPAWN = [[[-29, -8], [-29, 0], [-29, 8]], [[29, 8], [29, 0], [29, -8]]];

/* ── 충돌 ── */
export function groundAt(x, z, y, r = RAD * 0.9) {
  let g = 0;
  for (const b of BOX) {
    if (b.y1 > y + STEP + 0.001) continue;
    const cx = clamp(x, b.x0, b.x1), cz = clamp(z, b.z0, b.z1);
    if ((cx - x) ** 2 + (cz - z) ** 2 < r * r && b.y1 > g) g = b.y1;
  }
  return g;
}
export function ceilAt(x, z, y, h) { // 머리 위 천장
  let c = 99;
  for (const b of BOX) { if (b.y0 < y + 0.1 || b.y0 > y + h + 0.6) continue; const cx = clamp(x, b.x0, b.x1), cz = clamp(z, b.z0, b.z1); if ((cx - x) ** 2 + (cz - z) ** 2 < RAD * RAD * 0.8 && b.y0 < c) c = b.y0; }
  return c;
}
export function pushOut(p, h = 1.8) {
  for (const b of BOX) {
    if (b.y1 <= p.y + STEP || b.y0 >= p.y + h) continue;
    const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1);
    const dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
    if (d2 >= RAD * RAD) continue;
    if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (RAD - d) / d; p.x += dx * k; p.z += dz * k; }
    else {
      const o = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z]; const m = Math.min(...o);
      if (m === o[0]) p.x = b.x0 - RAD; else if (m === o[1]) p.x = b.x1 + RAD; else if (m === o[2]) p.z = b.z0 - RAD; else p.z = b.z1 + RAD;
    }
  }
}
export function rayBox(o, d, b) {
  let tmin = 0, tmax = 1e9;
  for (let a = 0; a < 3; a++) {
    const oo = a === 0 ? o.x : a === 1 ? o.y : o.z, dd = a === 0 ? d.x : a === 1 ? d.y : d.z;
    const lo = a === 0 ? b.x0 : a === 1 ? b.y0 : b.z0, hi = a === 0 ? b.x1 : a === 1 ? b.y1 : b.z1;
    if (Math.abs(dd) < 1e-9) { if (oo < lo || oo > hi) return -1; continue; }
    let t1 = (lo - oo) / dd, t2 = (hi - oo) / dd; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
    if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return -1;
  }
  return tmin;
}
// 벽까지 거리 (+ 맞은 면 법선)
export const HITN = new THREE.Vector3();
export function rayWorld(o, d, max) {
  let t = max, hb = null;
  for (const b of BOX) { const h = rayBox(o, d, b); if (h >= 0 && h < t) { t = h; hb = b; } }
  if (d.y < 0) { const g = -o.y / d.y; if (g < t) { t = g; hb = null; HITN.set(0, 1, 0); return t; } }
  if (hb) {
    const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t, e = 1e-3;
    if (Math.abs(px - hb.x0) < e) HITN.set(-1, 0, 0); else if (Math.abs(px - hb.x1) < e) HITN.set(1, 0, 0);
    else if (Math.abs(pz - hb.z0) < e) HITN.set(0, 0, -1); else if (Math.abs(pz - hb.z1) < e) HITN.set(0, 0, 1);
    else if (Math.abs(py - hb.y1) < e) HITN.set(0, 1, 0); else HITN.set(0, -1, 0);
  }
  return t;
}
export function raySphere(o, d, c, r) { const ox = o.x - c.x, oy = o.y - c.y, oz = o.z - c.z; const b = ox * d.x + oy * d.y + oz * d.z, cc = ox * ox + oy * oy + oz * oz - r * r, h = b * b - cc; if (h < 0) return -1; const s = Math.sqrt(h); const t = -b - s; return t >= 0 ? t : (-b + s >= 0 ? 0 : -1); }
const _o = new THREE.Vector3(), _d = new THREE.Vector3();
// 시야선: 벽 + 연막에 막힘
export function smokeBlocks(o, d, L) { const now = performance.now(); for (const s of SMOKES) { if (s.until < now) continue; const t = raySphere(o, d, s, s.r * 0.92); if (t >= 0 && t < L) return true; } return false; }
export function los(a, b, smoke = true) {
  _o.set(a.x, a.y, a.z); _d.set(b.x - a.x, b.y - a.y, b.z - a.z); const L = _d.length(); if (L < 1e-4) return true; _d.divideScalar(L);
  if (rayWorld(_o, _d, L) < L - 0.05) return false;
  return !(smoke && smokeBlocks(_o, _d, L));
}

/* ── 봇 길찾기 ── */
const GX = AX * 2, GZ = AZ * 2; export const GRID = new Uint8Array(GX * GZ);
for (let i = 0; i < GX; i++) for (let j = 0; j < GZ; j++) {
  const x = -AX + i + 0.5, z = -AZ + j + 0.5; let bl = 0;
  for (const b of BOX) { if (b.y0 > 1.7) continue; if (x > b.x0 - 0.55 && x < b.x1 + 0.55 && z > b.z0 - 0.55 && z < b.z1 + 0.55) { bl = 1; break; } }
  GRID[i + j * GX] = bl;
}
const cellOf = (x, z) => [clamp(Math.floor(x + AX), 0, GX - 1), clamp(Math.floor(z + AZ), 0, GZ - 1)];
function nearFree(i, j) { if (!GRID[i + j * GX]) return [i, j]; for (let r = 1; r < 6; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < GX && y < GZ && !GRID[x + y * GX]) return [x, y]; } return [i, j]; }
export function walkLine(x0, z0, x1, z1) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L * 2); for (let s = 1; s <= n; s++) { const t = s / n; const [i, j] = cellOf(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t); if (GRID[i + j * GX]) return false; } return true; }
export function astar(sx, sz, tx, tz) {
  const [si, sj] = nearFree(...cellOf(sx, sz)); const [ti, tj] = nearFree(...cellOf(tx, tz));
  const N = GX * GZ, start = si + sj * GX, goal = ti + tj * GX; if (start === goal) return [];
  const g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const heap = [];
  const push = (n, f) => { heap.push([f, n]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  g[start] = 0; push(start, 0); let it = 0;
  while (heap.length && it++ < 5000) {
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
  const out = []; let cx = sx, cz = sz, k = 0;
  while (k < path.length) { let far = k; for (let q = Math.min(path.length - 1, k + 14); q > k; q--) { if (walkLine(cx, cz, path[q][0], path[q][1])) { far = q; break; } } out.push(path[far]); cx = path[far][0]; cz = path[far][1]; k = far + 1; }
  return out;
}
export function freeSpot(x, z) { const [i, j] = nearFree(...cellOf(x, z)); return [-AX + i + 0.5, -AZ + j + 0.5]; }

/* ── 3D 장면 ── */
function canvasTex(size, draw, rep = true) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function grain(g, s, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; g.fillRect(Math.random() * s, Math.random() * s, 2, 2); } }
export function makeTextures() {
  return {
    wall: canvasTex(256, (g, s) => { // 회반죽 벽 + 아래 띠
      g.fillStyle = '#e9dfcc'; g.fillRect(0, 0, s, s); grain(g, s, 2500, 0.05);
      g.fillStyle = 'rgba(120,90,60,.10)'; for (let y = 0; y < s; y += 64) g.fillRect(0, y, s, 2);
      g.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(Math.random() * s, Math.random() * s, 30 + Math.random() * 40, 12, 0, 0, 7); g.fill(); }
    }),
    outer: canvasTex(256, (g, s) => { g.fillStyle = '#cdbfa8'; g.fillRect(0, 0, s, s); grain(g, s, 3000, 0.06); g.strokeStyle = 'rgba(90,70,50,.25)'; g.lineWidth = 3; for (let y = 0; y <= s; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); const o = (y / 32) % 2 ? 32 : 0; for (let x = o; x < s; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } }),
    stone: canvasTex(256, (g, s) => { g.fillStyle = '#b9c2cc'; g.fillRect(0, 0, s, s); grain(g, s, 3000, 0.06); g.strokeStyle = 'rgba(60,70,85,.28)'; g.lineWidth = 3; g.strokeRect(2, 2, s - 4, s - 4); g.beginPath(); g.moveTo(s / 2, 0); g.lineTo(s / 2, s); g.moveTo(0, s / 2); g.lineTo(s, s / 2); g.stroke(); }),
    crate: canvasTex(256, (g, s) => { g.fillStyle = '#e39a4f'; g.fillRect(0, 0, s, s); grain(g, s, 2000, 0.07); g.strokeStyle = '#9c5a22'; g.lineWidth = 16; g.strokeRect(8, 8, s - 16, s - 16); g.lineWidth = 12; g.beginPath(); g.moveTo(16, 16); g.lineTo(s - 16, s - 16); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 2; for (let x = 40; x < s; x += 44) { g.beginPath(); g.moveTo(x, 16); g.lineTo(x, s - 16); g.stroke(); } }),
    wood: canvasTex(128, (g, s) => { g.fillStyle = '#a66a3b'; g.fillRect(0, 0, s, s); grain(g, s, 800, 0.08); g.strokeStyle = 'rgba(60,30,10,.35)'; g.lineWidth = 2; for (let x = 0; x < s; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s); g.stroke(); } }),
    cont: canvasTex(256, (g, s) => { g.fillStyle = '#2f9e8f'; g.fillRect(0, 0, s, s); for (let x = 0; x < s; x += 16) { g.fillStyle = x % 32 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.08)'; g.fillRect(x, 0, 8, s); } grain(g, s, 1500, 0.05); g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '900 40px sans-serif'; g.fillText('ORYANG', 40, s / 2 + 14); }),
    trim: canvasTex(64, (g, s) => { g.fillStyle = '#ff8a3d'; g.fillRect(0, 0, s, s); grain(g, s, 200, 0.05); }),
    floor: canvasTex(512, (g, s) => {
      g.fillStyle = '#9aa0a6'; g.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 64) for (let x = 0; x < s; x += 64) { const v = 150 + Math.random() * 22 | 0; g.fillStyle = `rgb(${v},${v + 4},${v + 8})`; g.fillRect(x + 1, y + 1, 62, 62); }
      grain(g, s, 9000, 0.05); g.strokeStyle = 'rgba(40,45,55,.25)'; g.lineWidth = 2; for (let i = 0; i <= s; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.moveTo(0, i); g.lineTo(s, i); g.stroke(); }
    }),
  };
}
function boxGeo(w, h, d, tile) {
  const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  return g;
}
export const MATS = {};
export function boxMesh(b, mat) {
  const w = b.x1 - b.x0, h = b.y1 - b.y0, d = b.z1 - b.z0;
  const tile = b.c === 'crate' ? Math.max(w, h, d) : b.c === 'cont' ? Math.max(w, d) : b.c === 'trim' ? 1 : 3;
  const m = new THREE.Mesh(boxGeo(w, h, d, tile), mat || MATS[b.c]);
  m.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2); m.castShadow = true; m.receiveShadow = true;
  return m;
}
export function buildWorld(scene, Q) {
  const T = makeTextures();
  for (const k of ['wall', 'outer', 'stone', 'crate', 'wood', 'cont', 'trim']) MATS[k] = new THREE.MeshLambertMaterial({ map: T[k] });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x1d2230, transparent: true, opacity: 0.35 });
  for (const b of BOX) {
    const m = boxMesh(b); scene.add(m);
    if (Q !== 'low' && b.c !== 'outer') { const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), edgeMat); m.add(e); }
  }
  // 바닥
  T.floor.repeat.set(AX * 2 / 8, AZ * 2 / 8);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(AX * 2, AZ * 2), new THREE.MeshLambertMaterial({ map: T.floor })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  for (const s of [0, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(7, AZ * 2), new THREE.MeshBasicMaterial({ color: TEAMC[s], transparent: true, opacity: 0.13, depthWrite: false })); p.rotation.x = -Math.PI / 2; p.position.set(s ? AX - 3.5 : -AX + 3.5, 0.015, 0); scene.add(p);
  }
  const mid = new THREE.Mesh(new THREE.RingGeometry(7.5, 7.8, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false })); mid.rotation.x = -Math.PI / 2; mid.position.y = 0.016; scene.add(mid);
  // 하늘
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x2c6fd6) }, hor: { value: new THREE.Color(0xffd7a8) }, sun: { value: new THREE.Vector3(0.5, 0.35, 0.3).normalize() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sun; varying vec3 vP; void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h,0.55)); float s = max(dot(vP, sun),0.); c += vec3(1.,.85,.6)*pow(s,180.)*2. + vec3(1.,.7,.4)*pow(s,8.)*.25; gl_FragColor = vec4(c,1.); }',
  }));
  scene.add(sky);
  // 먼 배경: 건물 + 산
  const bMat = new THREE.MeshLambertMaterial({ color: 0x8fa3bf }), bMat2 = new THREE.MeshLambertMaterial({ color: 0x7286a6 });
  const win = canvasTex(128, (g, s) => { g.fillStyle = '#8fa3bf'; g.fillRect(0, 0, s, s); g.fillStyle = 'rgba(255,240,200,.55)'; for (let y = 8; y < s; y += 24) for (let x = 8; x < s; x += 20) if (Math.random() < 0.6) g.fillRect(x, y, 10, 12); });
  const bwm = new THREE.MeshLambertMaterial({ map: win });
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + rnd(-0.05, 0.05), r = rnd(60, 95), h = rnd(12, 40), w = rnd(8, 16);
    const g = new THREE.BoxGeometry(w, h, w); const m = new THREE.Mesh(g, Math.random() < 0.6 ? bwm : (i % 2 ? bMat : bMat2));
    m.position.set(Math.cos(a) * r * 1.3, h / 2, Math.sin(a) * r); scene.add(m);
  }
  const mt = new THREE.MeshLambertMaterial({ color: 0x6d86a8, fog: true });
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r = 210; const m = new THREE.Mesh(new THREE.ConeGeometry(rnd(40, 70), rnd(35, 70), 5), mt); m.position.set(Math.cos(a) * r, 10, Math.sin(a) * r); m.rotation.y = rnd(0, 3); scene.add(m); }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshLambertMaterial({ color: 0x8c9a7c })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; scene.add(ground);
  // 빛
  scene.add(new THREE.HemisphereLight(0xe6f0ff, 0x6b5a48, 1.25));
  const sun = new THREE.DirectionalLight(0xfff0dc, 1.9); sun.position.set(30, 45, 22);
  if (Q !== 'low') {
    sun.castShadow = true; const S = Q === 'high' ? 2048 : 1024; sun.shadow.mapSize.set(S, S);
    const c = sun.shadow.camera; c.left = -40; c.right = 40; c.top = 30; c.bottom = -30; c.near = 10; c.far = 120; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  }
  scene.add(sun); scene.add(sun.target);
  return { T };
}

// 스킬 방벽: 동적 박스 추가/삭제
export function addDynBox(b) { b.dyn = true; BOX.push(b); return b; }
export function removeDynBox(b) { const i = BOX.indexOf(b); if (i >= 0) BOX.splice(i, 1); }
