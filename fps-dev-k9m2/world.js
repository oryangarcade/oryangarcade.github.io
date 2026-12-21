// 오량 프로토콜 맵: 충돌 · 레이캐스트 · 길찾기 · 3D 장면
import * as THREE from 'three';
import { RAD, STEP, TEAMC } from './config.js?v=22';

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const rnd = (a, b) => a + Math.random() * (b - a);

/* ── 맵 데이터 ── */
export let AX = 32, AZ = 22, MSC = 1; // MSC: 폭탄전에서 맵을 넓히는 배율
export const BOX = [];          // {x0,x1,y0,y1,z0,z1,c, dyn}
export const SMOKES = [];       // {x,y,z,r,until}
function B(x, z, w, d, h, y0 = 0, c = 'crate', col) { const b = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0, y1: y0 + h, c }; if (col) b.col = col; BOX.push(b); return b; }
function M(x, z, w, d, h, y0 = 0, c, col, col2) { B(x, z, w, d, h, y0, c, col); B(-x, -z, w, d, h, y0, c, col2 || col); }
export let MAP_ID = 'plaza';
const SIZE = { yard: [60, 40] };
const LAYOUT = {
  yard() { // 오량 공사장 (120×80, 폭탄전용): 왼쪽 공격 · 오른쪽 수비. A 로비/A 롱 · 미드 · B 터널/B 롱
    const W = (x0, z0, x1, z1, h = 4, c = 'wall') => { const t = 1; if (x0 === x1) B(x0, (z0 + z1) / 2, t, Math.abs(z1 - z0), h, 0, c); else B((x0 + x1) / 2, z0, Math.abs(x1 - x0), t, h, 0, c); };
    // 구역 나누는 큰 벽
    W(-42, 14, -14, 14); W(-8, 14, 16, 14); W(22, 14, 34, 14);
    W(-42, -14, -22, -14); W(-16, -14, 16, -14); W(22, -14, 34, -14);
    W(-36, 27, 10, 27, 4, 'stone'); W(-36, -26, 8, -26, 4, 'stone');
    // 수비 진입 문 (x=16): A 메인·A 롱 / 미드 / B 메인·B 롱
    W(16, 14, 16, 19); W(16, 24, 16, 30); W(16, 35, 16, 40);
    W(16, -14, 16, -3); W(16, 3, 16, 14);
    W(16, -14, 16, -18); W(16, -23, 16, -27); W(16, -27, 16, -34);
    for (const [x, z, w, d] of [[-28, 14, 28, 1.2], [4, 14, 24, 1.2], [-25, -14, 34, 1.2], [-13, 27, 46, 1.2], [-14, -26, 44, 1.2]]) B(x, z, w, d, 0.25, 4, 'trim');
    // B 메인 터널 지붕
    // A 사이트
    B(29, 33, 7, 2.4, 2.6, 0, 'cont', 0xd4ac0d); B(29, 35.4, 7, 2.4, 2.6, 0, 'cont', 0x2f6fbf); B(29, 34.2, 7, 4.8, 2.6, 2.6, 'cont', 0xc0392b);
    B(25, 20, 2, 2, 1.4, 0, 'crate'); B(25, 20, 1.3, 1.3, 1.0, 1.4, 'crate'); B(36, 24, 2, 2, 1.3, 0, 'crate'); B(20.5, 30, 1, 4, 1.1, 0, 'stone');
    B(41, 33, 5, 6, 2.4, 0, 'stone'); B(41, 29.25, 2.4, 1.5, 1.6, 0, 'stone'); B(41, 27.75, 2.4, 1.5, 0.8, 0, 'stone'); // 헤븐
    // B 사이트
    B(30, -20.5, 5, 3, 3.4, 0, 'wall'); B(30, -20.5, 5.4, 3.4, 0.25, 3.4, 'trim');
    B(24, -31, 2, 2, 1.3, 0, 'crate'); B(36, -33, 2, 2, 1.4, 0, 'crate'); B(36, -33, 1.3, 1.3, 1.0, 1.4, 'crate'); B(38.5, -24, 2.4, 6, 2.6, 0, 'cont', 0x2f9e5a); B(21.5, -26, 1, 4, 1.1, 0, 'stone');
    // 수비 미드
    B(26, 0, 2, 5, 1.2, 0, 'vent'); B(32, -6, 2, 2, 1.3, 0, 'crate'); B(37, 6, 2.4, 6, 2.6, 0, 'cont', 0xe07b2a);
    // 미드
    B(-4, 0, 4, 4, 1.5, 0, 'crate'); B(-4, 0, 2, 2, 1.0, 1.5, 'crate'); B(-18, 0, 1, 8, 3.6, 0, 'stone');
    B(8, -8, 2, 2, 1.3, 0, 'crate'); B(8, 8, 2, 2, 1.3, 0, 'crate'); B(-28, 6, 3, 1, 1.1, 0, 'vent'); B(-30, -7, 2, 2, 1.3, 0, 'crate');
    // A 로비 · A 롱
    B(-20, 20, 2, 2, 1.3, 0, 'crate'); B(0, 22, 2.4, 2.4, 1.4, 0, 'crate'); B(-10, 33, 4, 2, 1.4, 0, 'stone'); B(5, 37, 2, 2, 1.3, 0, 'crate'); B(-28, 36, 7, 2.4, 2.6, 0, 'cont', 0x8e44ad);
    // B 메인 · B 롱
    B(-14, -20, 2, 2, 1.3, 0, 'crate'); B(12, -17, 2, 2, 1.3, 0, 'crate'); B(-15, -33, 7, 2.4, 2.6, 0, 'cont', 0xc0392b); B(0, -37, 2, 2, 1.3, 0, 'crate'); B(-26, -30, 1, 4, 1.1, 0, 'stone');
    // 공격 쪽
    B(-46, 20, 2, 2, 1.3, 0, 'crate'); B(-46, -20, 2, 2, 1.3, 0, 'crate'); B(-40, 0, 1, 5, 3.6, 0, 'stone');
  },
  plaza() {
    B(0, 0, 6, 6, 1.6, 0, 'stone');
    B(3.5, 0, 1, 2.4, 1.1, 0, 'stone'); B(4.5, 0, 1, 2.4, 0.55, 0, 'stone');
    B(-3.5, 0, 1, 2.4, 1.1, 0, 'stone'); B(-4.5, 0, 1, 2.4, 0.55, 0, 'stone');
    B(0, 2.75, 3, 0.4, 0.9, 1.6, 'wood'); B(0, -2.75, 3, 0.4, 0.9, 1.6, 'wood');
    M(25, 0, 1.2, 8.2, 0.3, 4.2, 'trim');
    M(8, 11, 10, 1, 3.6, 0, 'wall'); M(-8, 11, 10, 1, 3.6, 0, 'wall');
    M(8, 11, 10.2, 1.2, 0.25, 3.6, 'trim'); M(-8, 11, 10.2, 1.2, 0.25, 3.6, 'trim');
    M(8, 4.5, 1.4, 1.4, 3.6, 0, 'stone'); M(8, -4.5, 1.4, 1.4, 3.6, 0, 'stone');
    M(13, 0, 2, 3, 1.2, 0, 'crate');
    M(18, 5, 2, 2, 1.4, 0, 'crate'); M(18, 5, 1.3, 1.3, 1.0, 1.4, 'crate'); M(18, -5, 2, 2, 1.4, 0, 'crate');
    M(21.5, 9, 3, 2.4, 2.6, 0, 'cont');
    M(14, 18.5, 6, 5, 1.8, 0, 'stone'); M(10.5, 18.5, 1, 2.5, 1.2, 0, 'stone'); M(9.5, 18.5, 1, 2.5, 0.6, 0, 'stone');
    M(14, 16.15, 6, 0.3, 0.9, 1.8, 'wood');
    M(-12, 17, 2.5, 2, 1.3, 0, 'crate'); M(3, 17, 2, 2, 1.2, 0, 'crate'); M(-3, 19.5, 1.6, 1.6, 1.0, 0, 'crate');
    M(20, 15, 2, 2, 1.3, 0, 'crate'); M(-19, 14.5, 3, 2.4, 2.6, 0, 'cont');
    // 사이트 엄폐물
    M(16.5, 15.2, 1.5, 1.5, 1.25, 0, 'crate'); M(14.6, 13.1, 2.2, 0.5, 1.05, 0, 'stone'); M(16.2, -16, 1.4, 1.4, 1.3, 0, 'crate'); M(13.8, -13.2, 0.5, 2.4, 1.05, 0, 'stone');
    M(21.2, 12.2, 2.4, 0.5, 2.2, 0, 'wall'); M(21.2, -11.8, 2.4, 0.5, 2.2, 0, 'wall');
  },
  harbor() {
    M(25, 0, 1.2, 8.2, 0.3, 4.2, 'trim');
    B(0, 0, 2, 2, 1.2, 0, 'crate'); B(0, 0, 1.3, 1.3, 0.9, 1.2, 'crate');
    M(6, 6, 6, 2.4, 2.6, 0, 'cont', 0xc0392b, 0x2f6fbf); M(6, -6, 2.4, 6, 2.6, 0, 'cont', 0xe07b2a, 0x2f9e5a);
    M(15, 0, 2.4, 7, 2.6, 0, 'cont', 0x2f6fbf, 0xc0392b);
    M(13, 13, 7, 2.4, 2.6, 0, 'cont', 0x8e44ad, 0xe07b2a); M(13, 13, 7, 2.4, 2.6, 2.6, 'cont', 0x2f9e5a, 0x2f6fbf);
    M(13, -15, 7, 2.4, 2.6, 0, 'cont', 0xd4ac0d, 0xc0392b);
    M(20, 6, 2, 2, 1.3, 0, 'crate'); M(20, -8, 2, 2, 1.4, 0, 'crate'); M(20, -8, 1.3, 1.3, 1.0, 1.4, 'crate');
    M(4, 17, 2.4, 6, 2.6, 0, 'cont', 0x2f6fbf, 0xc0392b);
    M(-3, 12, 2, 2, 1.2, 0, 'crate');
    M(0, 16, 5, 3, 1.6, 0, 'stone'); M(-3, 16, 1, 2.4, 1.1, 0, 'stone'); M(-4, 16, 1, 2.4, 0.55, 0, 'stone');
    M(9, 19.5, 1.6, 1.6, 1.0, 0, 'crate'); M(21, 15, 2.4, 2, 1.3, 0, 'crate');
    // 사이트 엄폐물 + 컨테이너 문
    M(17.2, 18.6, 1.5, 1.5, 1.25, 0, 'crate'); M(19.4, -14.2, 1.5, 1.5, 1.3, 0, 'crate'); M(17, -10.6, 2.4, 0.5, 1.1, 0, 'vent');
    M(18.5, 0, 0.5, 4, 2.6, 0, 'cont', 0x8e44ad, 0x2f9e5a); M(18.5, 0, 0.5, 9, 0.5, 2.6, 'cont', 0x8e44ad, 0x2f9e5a);
  },
  roof() {
    B(0, 0, 6, 4, 3.4, 0, 'wall'); B(0, 0, 6.4, 4.4, 0.3, 3.4, 'trim');
    M(9, 5, 3, 3, 2.2, 0, 'tank'); M(9, -6, 2, 4, 1.2, 0, 'vent');
    M(15, 12, 8, 1, 1.1, 0, 'vent'); M(15, -12, 1, 6, 1.1, 0, 'vent');
    M(18, 2, 2, 2, 1.4, 0, 'crate'); M(18, 2, 1.3, 1.3, 1.0, 1.4, 'crate');
    M(5, 15, 2.2, 2.2, 2.6, 0, 'tank'); M(-2, 17, 6, 1, 1.2, 0, 'vent');
    M(12, 18, 3, 3, 1.6, 0, 'stone'); M(10, 18, 1, 2.4, 1.1, 0, 'stone'); M(9, 18, 1, 2.4, 0.55, 0, 'stone');
    M(-14, 6, 1, 1, 1.2, 0, 'vent'); M(20, -15, 2, 2, 1.3, 0, 'crate');
    // 사이트 엄폐물 + 계단실 위 문틀
    M(17, 16.2, 1.4, 1.4, 1.2, 0, 'crate'); M(17.2, -16.4, 1.4, 1.4, 1.2, 0, 'crate'); M(13.2, -15.8, 2.2, 0.5, 1.0, 0, 'vent');
    M(21, 10.2, 0.5, 2.2, 2.6, 0, 'wall'); M(21, 4.8, 0.5, 2.2, 2.6, 0, 'wall'); M(21, 7.5, 0.6, 7.6, 0.45, 2.6, 'trim');
  },
};
const SPAWN0 = [[[-29, -8], [-29, 0], [-29, 8]], [[29, 8], [29, 0], [29, -8]]];
// 맵 넓히기: 붙어 있는 상자끼리 묶어서(계단·쌓은 상자 등) 모양은 그대로 두고 위치만 벌림. 긴 벽 묶음은 길이도 같이 늘림
function spread(sc) {
  const n = BOX.length, par = [...Array(n).keys()], f = i => par[i] === i ? i : (par[i] = f(par[i])), T = 0.06;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = BOX[i], b = BOX[j]; if (a.x0 <= b.x1 + T && b.x0 <= a.x1 + T && a.z0 <= b.z1 + T && b.z0 <= a.z1 + T) par[f(i)] = f(j); }
  const G = new Map(); for (let i = 0; i < n; i++) { const r = f(i); if (!G.has(r)) G.set(r, []); G.get(r).push(BOX[i]); }
  for (const g of G.values()) {
    const long = g.every(b => Math.max(b.x1 - b.x0, b.z1 - b.z0) >= 3); let an = g[0];
    for (const b of g) if ((b.x1 - b.x0) * (b.z1 - b.z0) > (an.x1 - an.x0) * (an.z1 - an.z0)) an = b;
    const ax = (an.x0 + an.x1) / 2, az = (an.z0 + an.z1) / 2, dx = ax * (sc - 1), dz = az * (sc - 1);
    for (const b of g) {
      const cx = (b.x0 + b.x1) / 2 + dx, cz = (b.z0 + b.z1) / 2 + dz; let w = b.x1 - b.x0, d = b.z1 - b.z0;
      if (long) { if (w >= 3) w *= sc; if (d >= 3) d *= sc; }
      b.x0 = cx - w / 2; b.x1 = cx + w / 2; b.z0 = cz - d / 2; b.z1 = cz + d / 2;
    }
  }
}
function layout(id) {
  BOX.length = 0;
  const sz = SIZE[id];
  if (sz) { // 큰 맵: 크기에 맞춰 스폰 방
    const sx = sz[0] - 7, zz = sz[1]; M(sx, -zz * 0.775, 1, zz * 0.45, 4.2, 0, 'wall'); M(sx, zz * 0.775, 1, zz * 0.45, 4.2, 0, 'wall'); M(sx, 0, 1, zz * 0.36, 4.2, 0, 'wall');
  } else { M(25, -17, 1, 10, 4.2, 0, 'wall'); M(25, 17, 1, 10, 4.2, 0, 'wall'); M(25, 0, 1, 8, 4.2, 0, 'wall'); }
  (LAYOUT[id] || LAYOUT.plaza)();
  if (MSC !== 1) spread(MSC);
  AX = Math.round((sz ? sz[0] : 32) * MSC); AZ = Math.round((sz ? sz[1] : 22) * MSC);
  const kx = sz ? (sz[0] - 3) / 29 : MSC, kz = sz ? sz[1] / 22 : MSC;
  for (let t = 0; t < 2; t++) for (let k = 0; k < 3; k++) { SPAWN[t][k][0] = SPAWN0[t][k][0] * kx; SPAWN[t][k][1] = SPAWN0[t][k][1] * kz; }
  // 외벽
  B(0, -AZ - 0.5, AX * 2 + 2, 1, 6, 0, 'outer'); B(0, AZ + 0.5, AX * 2 + 2, 1, 6, 0, 'outer');
  B(-AX - 0.5, 0, 1, AZ * 2, 6, 0, 'outer'); B(AX + 0.5, 0, 1, AZ * 2, 6, 0, 'outer');
}
export function loadMap(id, sc = 1) { MAP_ID = LAYOUT[id] ? id : 'plaza'; MSC = sc; layout(MAP_ID); SMOKES.length = 0; rebuildGrid(); }
export const SPAWN = [[[-29, -8], [-29, 0], [-29, 8]], [[29, 8], [29, 0], [29, -8]]];
layout('plaza');

/* ── 충돌 ── */
export function groundAt(x, z, y, r = RAD * 0.9) {
  let g = 0;
  for (const b of BOX) { if (b.nocol) continue;
    if (b.y1 > y + STEP + 0.001) continue;
    const cx = clamp(x, b.x0, b.x1), cz = clamp(z, b.z0, b.z1);
    if ((cx - x) ** 2 + (cz - z) ** 2 < r * r && b.y1 > g) g = b.y1;
  }
  return g;
}
export function ceilAt(x, z, y, h) { // 머리 위 천장
  let c = 99;
  for (const b of BOX) { if (b.nocol) continue; if (b.y0 < y + 0.1 || b.y0 > y + h + 0.6) continue; const cx = clamp(x, b.x0, b.x1), cz = clamp(z, b.z0, b.z1); if ((cx - x) ** 2 + (cz - z) ** 2 < RAD * RAD * 0.8 && b.y0 < c) c = b.y0; }
  return c;
}
export function pushOut(p, h = 1.8) {
  for (const b of BOX) { if (b.nocol) continue;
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
export let HITB = null;
export function rayWorld(o, d, max) {
  let t = max, hb = null;
  for (const b of BOX) { const h = rayBox(o, d, b); if (h >= 0 && h < t) { t = h; hb = b; } }
  HITB = hb;
  if (d.y < 0) { const g = -o.y / d.y; if (g < t) { t = g; hb = null; HITB = null; HITN.set(0, 1, 0); return t; } }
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
let GX = AX * 2, GZ = AZ * 2; export let GRID = new Uint8Array(GX * GZ);
function rebuildGrid() {
  if (GX !== AX * 2 || GZ !== AZ * 2) { GX = AX * 2; GZ = AZ * 2; GRID = new Uint8Array(GX * GZ); }
  for (let i = 0; i < GX; i++) for (let j = 0; j < GZ; j++) {
    const x = -AX + i + 0.5, z = -AZ + j + 0.5; let bl = 0;
    for (const b of BOX) { if (b.y0 > 1.7 || b.dyn) continue; if (x > b.x0 - 0.55 && x < b.x1 + 0.55 && z > b.z0 - 0.55 && z < b.z1 + 0.55) { bl = 1; break; } }
    GRID[i + j * GX] = bl;
  }
}
rebuildGrid();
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
  while (heap.length && it++ < 14000) {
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
function grain(g, s, n, a, sz = 2) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; g.fillRect(Math.random() * s, Math.random() * s, sz, sz); } }
function blotch(g, s, n, col, r0, r1) { for (let i = 0; i < n; i++) { const x = Math.random() * s, y = Math.random() * s, r = r0 + Math.random() * (r1 - r0); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } }
// 높이 캔버스 → 노멀맵
function normalMap(h, str) {
  const s = h.width; const src = h.getContext('2d').getImageData(0, 0, s, s).data; const o = document.createElement('canvas'); o.width = o.height = s;
  const og = o.getContext('2d'); const id = og.createImageData(s, s); const d = id.data; const H = (x, y) => src[((((y % s) + s) % s) * s + (((x % s) + s) % s)) * 4];
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) / 255 * str, dy = (H(x, y + 1) - H(x, y - 1)) / 255 * str; const l = Math.hypot(dx, dy, 1); const i = (y * s + x) * 4;
    d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  og.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(o); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// 색 + 높이 같이 그리기
function pbr(size, draw, str = 3) {
  const c = document.createElement('canvas'); c.width = c.height = size; const h = document.createElement('canvas'); h.width = h.height = size;
  const g = c.getContext('2d'), hg = h.getContext('2d'); hg.fillStyle = '#808080'; hg.fillRect(0, 0, size, size); draw(g, hg, size);
  const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return { map, normalMap: normalMap(h, str) };
}
const groove = (g, hg, x0, y0, x1, y1, w, col = 'rgba(40,40,45,.35)') => { for (const [c, k, ww] of [[g, col, w], [hg, '#202020', w]]) { c.strokeStyle = k; c.lineWidth = ww; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } };
export function makeTextures() {
  return {
    wall: pbr(512, (g, hg, s) => { // 노출 콘크리트 패널
      g.fillStyle = '#d9d2c4'; g.fillRect(0, 0, s, s); blotch(g, s, 40, 'rgba(120,110,95,.10)', 20, 90); blotch(g, s, 25, 'rgba(255,255,255,.10)', 20, 80); grain(g, s, 9000, 0.05); grain(g, s, 1500, 0.08, 1);
      const lg = g.createLinearGradient(0, s * 0.75, 0, s); lg.addColorStop(0, 'rgba(90,75,60,0)'); lg.addColorStop(1, 'rgba(90,75,60,.25)'); g.fillStyle = lg; g.fillRect(0, 0, s, s);
      for (let i = 0; i <= s; i += 256) { groove(g, hg, 0, i, s, i, 4); groove(g, hg, i, 0, i, s, 4); }
      for (let y = 64; y < s; y += 128) for (let x = 64; x < s; x += 128) { g.fillStyle = 'rgba(60,55,50,.45)'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); hg.fillStyle = '#303030'; hg.beginPath(); hg.arc(x, y, 5, 0, 7); hg.fill(); }
      hg.globalAlpha = 0.25; grain(hg, s, 6000, 0.6, 2); hg.globalAlpha = 1;
    }, 4),
    outer: pbr(512, (g, hg, s) => { // 벽돌
      g.fillStyle = '#8a8378'; g.fillRect(0, 0, s, s); hg.fillStyle = '#303030'; hg.fillRect(0, 0, s, s);
      const bh = 32, bw = 96;
      for (let r = 0; r < s / bh; r++) for (let x = (r % 2) * -bw / 2; x < s; x += bw) {
        const v = Math.random(); const cr = 150 + v * 40 | 0, cg = 95 + v * 25 | 0, cb = 70 + v * 20 | 0;
        g.fillStyle = `rgb(${cr},${cg},${cb})`; g.fillRect(x + 3, r * bh + 3, bw - 6, bh - 6);
        hg.fillStyle = '#9a9a9a'; hg.fillRect(x + 3, r * bh + 3, bw - 6, bh - 6);
      }
      grain(g, s, 12000, 0.07); blotch(g, s, 30, 'rgba(40,30,25,.12)', 20, 80); hg.globalAlpha = 0.3; grain(hg, s, 8000, 0.6); hg.globalAlpha = 1;
    }, 5),
    stone: pbr(512, (g, hg, s) => { // 회색 콘크리트 블록
      g.fillStyle = '#a9b0b8'; g.fillRect(0, 0, s, s); blotch(g, s, 40, 'rgba(70,80,90,.12)', 20, 100); grain(g, s, 10000, 0.06);
      for (let i = 0; i <= s; i += 128) { groove(g, hg, 0, i, s, i, 5, 'rgba(50,55,65,.4)'); }
      for (let r = 0; r < 4; r++) for (let x = (r % 2) * 128; x <= s; x += 256) groove(g, hg, x, r * 128, x, r * 128 + 128, 5, 'rgba(50,55,65,.4)');
      hg.globalAlpha = 0.3; grain(hg, s, 8000, 0.6, 2); hg.globalAlpha = 1;
    }, 4),
    crate: pbr(512, (g, hg, s) => { // 나무 상자
      g.fillStyle = '#b07a46'; g.fillRect(0, 0, s, s);
      for (let x = 0; x < s; x += 64) { const v = Math.random() * 30 - 15; g.fillStyle = `rgb(${176 + v | 0},${122 + v | 0},${70 + v | 0})`; g.fillRect(x, 0, 64, s); for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(90,50,20,${Math.random() * 0.25})`; g.lineWidth = 1 + Math.random() * 2; const xx = x + Math.random() * 64; g.beginPath(); g.moveTo(xx, 0); g.bezierCurveTo(xx + 8, s * 0.3, xx - 8, s * 0.6, xx + 3, s); g.stroke(); } groove(g, hg, x, 0, x, s, 3, 'rgba(50,25,10,.6)'); }
      const fr = 44; g.fillStyle = '#8c5a2c'; hg.fillStyle = '#c0c0c0';
      for (const [x, y, w, h] of [[0, 0, s, fr], [0, s - fr, s, fr], [0, 0, fr, s], [s - fr, 0, fr, s]]) { g.fillRect(x, y, w, h); hg.fillRect(x, y, w, h); }
      g.save(); g.translate(s / 2, s / 2); g.rotate(Math.PI / 4); g.fillRect(-s * 0.7, -fr / 2, s * 1.4, fr); g.restore(); hg.save(); hg.translate(s / 2, s / 2); hg.rotate(Math.PI / 4); hg.fillRect(-s * 0.7, -fr / 2, s * 1.4, fr); hg.restore();
      grain(g, s, 8000, 0.07); for (const [x, y] of [[22, 22], [s - 22, 22], [22, s - 22], [s - 22, s - 22]]) { g.fillStyle = '#3a3530'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(30,20,10,.55)'; g.font = '900 36px sans-serif'; g.textAlign = 'center'; g.fillText('ORYANG', s / 2, s / 2 - 70);
    }, 4),
    wood: pbr(256, (g, hg, s) => { g.fillStyle = '#9a6538'; g.fillRect(0, 0, s, s); for (let x = 0; x < s; x += 32) { const v = Math.random() * 24 - 12; g.fillStyle = `rgb(${154 + v | 0},${101 + v | 0},${56 + v | 0})`; g.fillRect(x, 0, 32, s); groove(g, hg, x, 0, x, s, 2, 'rgba(50,25,10,.6)'); } grain(g, s, 3000, 0.08); }, 3),
    cont: pbr(512, (g, hg, s) => { // 골판 컨테이너
      g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, s, s);
      for (let x = 0; x < s; x += 32) { const gr = g.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, 'rgba(0,0,0,.18)'); gr.addColorStop(0.5, 'rgba(255,255,255,.10)'); gr.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = gr; g.fillRect(x, 0, 32, s); const hgr = hg.createLinearGradient(x, 0, x + 32, 0); hgr.addColorStop(0, '#404040'); hgr.addColorStop(0.5, '#c0c0c0'); hgr.addColorStop(1, '#404040'); hg.fillStyle = hgr; hg.fillRect(x, 0, 32, s); }
      blotch(g, s, 25, 'rgba(120,60,25,.35)', 6, 30); blotch(g, s, 15, 'rgba(0,0,0,.15)', 30, 90); grain(g, s, 6000, 0.05);
      g.fillStyle = 'rgba(240,240,235,.85)'; g.font = '900 54px sans-serif'; g.fillText('ORYANG', 60, s / 2 + 18); g.font = '700 20px monospace'; g.fillText('ORYU 260412 7', 62, s / 2 + 50);
    }, 3),
    vent: pbr(256, (g, hg, s) => { g.fillStyle = '#9aa1a8'; g.fillRect(0, 0, s, s); for (let y = 16; y < s - 16; y += 14) { g.fillStyle = 'rgba(30,34,40,.55)'; g.fillRect(20, y, s - 40, 6); hg.fillStyle = '#303030'; hg.fillRect(20, y, s - 40, 6); } g.strokeStyle = 'rgba(40,44,50,.6)'; g.lineWidth = 6; g.strokeRect(6, 6, s - 12, s - 12); blotch(g, s, 10, 'rgba(120,80,40,.18)', 10, 40); grain(g, s, 3000, 0.06); }, 3),
    trim: pbr(128, (g, hg, s) => { g.fillStyle = '#d06a2c'; g.fillRect(0, 0, s, s); grain(g, s, 600, 0.08); blotch(g, s, 6, 'rgba(60,30,10,.25)', 5, 20); }, 2),
    floor: pbr(1024, (g, hg, s) => { // 큰 콘크리트 타일
      g.fillStyle = '#8f9399'; g.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 128) for (let x = 0; x < s; x += 128) { const v = 128 + Math.random() * 22 | 0; g.fillStyle = `rgb(${v},${v + 3},${v + 7})`; g.fillRect(x + 2, y + 2, 124, 124); }
      blotch(g, s, 70, 'rgba(60,62,66,.12)', 30, 140); blotch(g, s, 40, 'rgba(255,255,255,.06)', 30, 120); grain(g, s, 30000, 0.06); grain(g, s, 6000, 0.1, 1);
      for (let i = 0; i <= s; i += 128) { groove(g, hg, i, 0, i, s, 4, 'rgba(35,38,45,.55)'); groove(g, hg, 0, i, s, i, 4, 'rgba(35,38,45,.55)'); }
      for (let k = 0; k < 18; k++) { let x = Math.random() * s, y = Math.random() * s; g.strokeStyle = 'rgba(40,40,45,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += Math.random() * 30 - 15; y += Math.random() * 30 - 15; g.lineTo(x, y); } g.stroke(); }
      hg.globalAlpha = 0.2; grain(hg, s, 30000, 0.7, 2); hg.globalAlpha = 1;
    }, 3),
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
  const tile = b.c === 'crate' || b.c === 'vent' ? Math.max(w, h, d) : b.c === 'cont' ? Math.max(w, d) : b.c === 'trim' ? 1 : 3;
  const m = new THREE.Mesh(boxGeo(w, h, d, tile), mat || MATS[b.c]);
  m.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2); m.castShadow = true; m.receiveShadow = true;
  return m;
}
const THEME = {
  plaza: { top: 0x2c6fd6, hor: 0xffd7a8, sunDir: [0.5, 0.35, 0.3], sunGlow: [1, 0.85, 0.6], fog: 0xdfd2c0, fogN: 60, fogF: 230, hemi: [0xdfe9ff, 0x5a4a3a, 0.75], sun: [0xffe6c8, 2.8, 30, 45, 22], floor: 0xffffff, ground: 0x8c9a7c, cont: 0x2f9e8f, bg: 'city' },
  harbor: { top: 0x070f24, hor: 0x35507e, sunDir: [-0.45, 0.42, 0.35], sunGlow: [0.7, 0.8, 1], fog: 0x1a2436, fogN: 35, fogF: 170, hemi: [0x9fb4e6, 0x3a3028, 1.0], sun: [0xc8d6ff, 2.1, -25, 40, 18], floor: 0x7b8088, ground: 0x0e2a44, cont: 0x2f9e8f, bg: 'harbor', tint: { outer: 0x9aa0a8, wall: 0xb8bcc2 } },
  yard: { top: 0x3f8fe0, hor: 0xf4dcb0, sunDir: [0.45, 0.6, -0.3], sunGlow: [1, 0.9, 0.7], fog: 0xe8d8bc, fogN: 70, fogF: 260, hemi: [0xfff2dc, 0x7a6448, 0.85], sun: [0xffe8c4, 2.7, 26, 50, -18], floor: 0xe6d2a8, ground: 0xb89a6a, cont: 0x2f9e8f, bg: 'city', tint: { outer: 0xd8c8a8 } },
  roof: { top: 0x2f86ff, hor: 0xd6ecff, sunDir: [0.3, 0.75, 0.25], sunGlow: [1, 0.95, 0.85], fog: 0xd4e4f2, fogN: 90, fogF: 320, hemi: [0xeef5ff, 0x707070, 0.9], sun: [0xfff6e8, 2.5, 20, 60, 12], floor: 0x86b894, ground: 0x7d9a6a, cont: 0x2f9e8f, bg: 'school', fence: true },
};
export function mapTheme() { return THEME[MAP_ID] || THEME.plaza; }
let WORLD = null, TEX = null;
const glowTexW = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
export function buildWorld(scene, Q) {
  if (WORLD) { scene.remove(WORLD); WORLD.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  WORLD = new THREE.Group(); scene.add(WORLD); const add = o => { WORLD.add(o); return o; };
  const TH = mapTheme(); const T = TEX || (TEX = makeTextures());
  const PR = { wall: [0.88, 0], outer: [0.92, 0], stone: [0.85, 0], crate: [0.8, 0], wood: [0.75, 0], cont: [0.55, 0.45], trim: [0.5, 0.35], vent: [0.5, 0.5] };
  for (const k in PR) {
    MATS[k] = Q === 'low' ? new THREE.MeshLambertMaterial({ map: T[k].map }) : Q === 'mid' ? new THREE.MeshLambertMaterial({ map: T[k].map, normalMap: T[k].normalMap }) : new THREE.MeshPhongMaterial({ map: T[k].map, normalMap: T[k].normalMap, shininess: 6 + (1 - PR[k][0]) * 40, specular: new THREE.Color(0.06 + PR[k][1] * 0.2, 0.06 + PR[k][1] * 0.2, 0.06 + PR[k][1] * 0.2) });
    if (TH.tint && TH.tint[k]) MATS[k].color.setHex(TH.tint[k]);
  }
  MATS.cont.color.setHex(TH.cont);
  const contMat = {}; const tankMat = new THREE.MeshPhongMaterial({ color: 0xe6eef4, shininess: 40, specular: 0x333333 }), bandMat = new THREE.MeshPhongMaterial({ color: 0x3c6ea8, shininess: 30 });
  const fenceTex = canvasTex(128, (g, sz) => { g.clearRect(0, 0, sz, sz); g.strokeStyle = 'rgba(70,80,90,.9)'; g.lineWidth = 3; for (let i = -sz; i < sz * 2; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + sz, sz); g.stroke(); g.beginPath(); g.moveTo(i + sz, 0); g.lineTo(i, sz); g.stroke(); } });
  for (const b of BOX) {
    if (b.c === 'tank') { // 물탱크: 원기둥
      const r = Math.min(b.x1 - b.x0, b.z1 - b.z0) / 2, h = b.y1 - b.y0; const m = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), tankMat)); m.position.set((b.x0 + b.x1) / 2, b.y0 + h / 2, (b.z0 + b.z1) / 2); m.castShadow = m.receiveShadow = true;
      for (const y of [0.25, 0.75]) { const t = add(new THREE.Mesh(new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.12, 24), bandMat)); t.position.set(m.position.x, b.y0 + h * y, m.position.z); }
      const lid = add(new THREE.Mesh(new THREE.ConeGeometry(r * 1.02, 0.35, 24), tankMat)); lid.position.set(m.position.x, b.y1 + 0.17, m.position.z); continue;
    }
    if (b.c === 'outer' && TH.fence) { // 옥상 철망
      const w = Math.max(b.x1 - b.x0, b.z1 - b.z0); const ft = fenceTex.clone(); ft.needsUpdate = true; ft.repeat.set(w / 2, 1.5);
      const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, 3), new THREE.MeshLambertMaterial({ map: ft, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide })));
      m.position.set((b.x0 + b.x1) / 2, 1.5, (b.z0 + b.z1) / 2); if (b.x1 - b.x0 < b.z1 - b.z0) m.rotation.y = Math.PI / 2;
      const rail = add(new THREE.Mesh(new THREE.BoxGeometry(b.x1 - b.x0 < 2 ? 0.08 : w, 0.08, b.x1 - b.x0 < 2 ? w : 0.08), new THREE.MeshLambertMaterial({ color: 0x4a525c }))); rail.position.set(m.position.x, 3, m.position.z);
      const lip = boxMesh({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, y0: 0, y1: 0.5, c: 'stone' }); add(lip); continue;
    }
    let mat; if (b.c === 'cont' && b.col) { if (!contMat[b.col]) { contMat[b.col] = MATS.cont.clone(); contMat[b.col].color.setHex(b.col); } mat = contMat[b.col]; }
    add(boxMesh(b, mat));
  }
  // 바닥
  T.floor.map.repeat.set(AX * 2 / 8, AZ * 2 / 8); T.floor.normalMap.repeat.copy(T.floor.map.repeat);
  const fl = add(new THREE.Mesh(new THREE.PlaneGeometry(AX * 2, AZ * 2), Q === 'low' ? new THREE.MeshLambertMaterial({ map: T.floor.map, color: TH.floor }) : new THREE.MeshLambertMaterial({ map: T.floor.map, normalMap: T.floor.normalMap, color: TH.floor }))); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true;
  if (Q !== 'low') { // 벽·상자 밑 바닥 그늘 (가짜 AO)
    const W = 1024, H = Math.round(1024 * AZ / AX); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.filter = 'blur(10px)';
    const px = x => (x + AX) / (2 * AX) * W, pz = z => (z + AZ) / (2 * AZ) * H;
    for (const b of BOX) { if (b.y0 > 0.1 || (b.c === 'outer' && TH.fence)) continue; const e = 0.35 + Math.min(1, (b.y1 - b.y0) / 3) * 0.35; g.fillStyle = `rgba(0,0,0,${0.35 + Math.min(1, (b.y1 - b.y0) / 3) * 0.25})`; g.fillRect(px(b.x0 - e), pz(b.z0 - e), px(b.x1 + e) - px(b.x0 - e), pz(b.z1 + e) - pz(b.z0 - e)); }
    g.filter = 'none'; const ao = new THREE.CanvasTexture(c); fl.material.aoMap = ao; fl.material.aoMapIntensity = 1; fl.material.needsUpdate = true;
  }
  for (const s of [0, 1]) {
    const p = add(new THREE.Mesh(new THREE.PlaneGeometry(7, AZ * 2), new THREE.MeshBasicMaterial({ color: TEAMC[s], transparent: true, opacity: 0.13, depthWrite: false }))); p.rotation.x = -Math.PI / 2; p.position.set(s ? AX - 3.5 : -AX + 3.5, 0.015, 0);
  }
  const mid = add(new THREE.Mesh(new THREE.RingGeometry(7.5, 7.8, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }))); mid.rotation.x = -Math.PI / 2; mid.position.y = 0.016;
  // 하늘
  add(new THREE.Mesh(new THREE.SphereGeometry(400, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(TH.top) }, hor: { value: new THREE.Color(TH.hor) }, sun: { value: new THREE.Vector3(...TH.sunDir).normalize() }, sg: { value: new THREE.Vector3(...TH.sunGlow) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sun; uniform vec3 sg; varying vec3 vP; void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h,0.55)); float s = max(dot(vP, sun),0.); c += sg*pow(s,180.)*2. + sg*vec3(1.,.82,.66)*pow(s,8.)*.25; gl_FragColor = vec4(c,1.); }',
  })));
  // 먼 배경
  const night = TH.bg === 'harbor';
  const win = canvasTex(128, (g, sz) => { g.fillStyle = night ? '#1c2436' : '#8fa3bf'; g.fillRect(0, 0, sz, sz); g.fillStyle = night ? 'rgba(255,214,140,.85)' : 'rgba(255,240,200,.55)'; for (let y = 8; y < sz; y += 24) for (let x = 8; x < sz; x += 20) if (Math.random() < (night ? 0.4 : 0.6)) g.fillRect(x, y, 10, 12); });
  const bwm = new THREE.MeshLambertMaterial({ map: win, emissive: night ? 0xffffff : 0x000000, emissiveMap: night ? win : null, emissiveIntensity: night ? 0.5 : 0 });
  const bMat = new THREE.MeshLambertMaterial({ color: night ? 0x1c2436 : 0x8fa3bf }), bMat2 = new THREE.MeshLambertMaterial({ color: night ? 0x141a28 : 0x7286a6 });
  if (TH.bg === 'harbor') {
    const water = add(new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshPhongMaterial({ color: TH.ground, shininess: 80, specular: 0x5070a0 }))); water.rotation.x = -Math.PI / 2; water.position.y = -0.6;
    const dock = add(new THREE.Mesh(new THREE.BoxGeometry(AX * 2 + 40, 1, AZ * 2 + 30), new THREE.MeshLambertMaterial({ color: 0x3a3e45 }))); dock.position.y = -0.52;
    const cm = [0xc0392b, 0x2f6fbf, 0xe07b2a, 0x2f9e5a, 0x8e44ad, 0xd4ac0d].map(c => new THREE.MeshLambertMaterial({ color: c }));
    for (let i = 0; i < 60; i++) { const side = i % 4, t = rnd(-1, 1); const x = side < 2 ? t * (AX + 15) : (side === 2 ? -1 : 1) * rnd(AX + 4, AX + 18), z = side < 2 ? (side ? -1 : 1) * rnd(AZ + 4, AZ + 14) : t * (AZ + 10); const lv = Math.floor(rnd(1, 4)); for (let l = 0; l < lv; l++) { const m = add(new THREE.Mesh(new THREE.BoxGeometry(side < 2 ? 6 : 2.4, 2.6, side < 2 ? 2.4 : 6), cm[(i + l) % cm.length])); m.position.set(x, 1.3 + l * 2.6, z); } }
    const crane = new THREE.MeshLambertMaterial({ color: 0xd4a017 });
    for (const [x, z, r] of [[-30, -60, 0.2], [20, -65, -0.3], [60, 40, 1.4], [-55, 50, 2.2]]) { const g = new THREE.Group(); for (const dx of [-4, 4]) for (const dz of [-4, 4]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.8, 30, 0.8), crane); l.position.set(dx, 15, dz); g.add(l); } const bm = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 50), crane); bm.position.set(0, 31, 10); g.add(bm); const cab = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 4), new THREE.MeshLambertMaterial({ color: 0x30343a, emissive: 0xffd080, emissiveIntensity: 0.15 })); cab.position.set(0, 29, -2); g.add(cab); g.position.set(x, 0, z); g.rotation.y = r; add(g); }
    const lampM = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
    for (const [x, z] of [[-12, -21.3], [12, 21.3], [0, -21.3], [0, 21.3], [-31.3, 12], [31.3, -12]]) { const l = add(new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), lampM)); l.position.set(x, 5.2, z); }
  } else {
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2 + rnd(-0.05, 0.05), r = rnd(60, 95), h = TH.bg === 'school' ? rnd(10, 22) : rnd(12, 40), w = rnd(8, 16);
      const m = add(new THREE.Mesh(new THREE.BoxGeometry(TH.bg === 'school' ? w * 2.2 : w, h, w), Math.random() < 0.6 ? bwm : (i % 2 ? bMat : bMat2))); m.position.set(Math.cos(a) * r * 1.3, h / 2 - (TH.bg === 'school' ? 14 : 0), Math.sin(a) * r); if (TH.bg === 'school') m.rotation.y = a + Math.PI / 2;
    }
    if (TH.bg === 'school') { const tm = new THREE.MeshLambertMaterial({ color: 0x3d7a3a }); for (let i = 0; i < 40; i++) { const a = rnd(0, Math.PI * 2), r = rnd(45, 70); const t = add(new THREE.Mesh(new THREE.ConeGeometry(rnd(2, 4), rnd(6, 10), 7), tm)); t.position.set(Math.cos(a) * r * 1.3, -10, Math.sin(a) * r); } }
    const mt = new THREE.MeshLambertMaterial({ color: TH.bg === 'school' ? 0x5f8f66 : 0x6d86a8, fog: true });
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r = 210; const m = add(new THREE.Mesh(new THREE.ConeGeometry(rnd(40, 70), rnd(35, 70), 5), mt)); m.position.set(Math.cos(a) * r, 10, Math.sin(a) * r); m.rotation.y = rnd(0, 3); }
    const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshLambertMaterial({ color: TH.ground }))); ground.rotation.x = -Math.PI / 2; ground.position.y = TH.bg === 'school' ? -14 : -0.05;
    if (TH.bg === 'school') { const base = add(new THREE.Mesh(new THREE.BoxGeometry(AX * 2 + 1, 14, AZ * 2 + 1), new THREE.MeshLambertMaterial({ map: win }))); base.position.y = -7.02; }
  }
  // 소품 (장식, 충돌 없음 — 벽 가까이에만 둠)
  const KX = AX / 32, KZ = AZ / 22; const R2 = (x, z, fn) => { x *= KX; z *= KZ; fn(x, z, 1); fn(-x, -z, -1); };
  const mesh = (geo, mat, x, y, z, ry = 0) => { const m = add(new THREE.Mesh(geo, mat)); m.position.set(x, y, z); m.rotation.y = ry; if (Q !== 'low') m.castShadow = true; return m; };
  const poleM = new THREE.MeshLambertMaterial({ color: 0x3a3f47 }), lampM = new THREE.MeshBasicMaterial({ color: night ? 0xffd9a0 : 0xfff6e0 });
  const lamp = (x, z, s2) => { mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.6, 8), poleM, x, 2.3, z); const arm = mesh(new THREE.BoxGeometry(0.08, 0.08, 1), poleM, x, 4.55, z + 0.45 * s2); const h = mesh(new THREE.BoxGeometry(0.35, 0.12, 0.5), lampM, x, 4.48, z + 0.85 * s2); if (night) { const sp = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexW, color: 0xffc070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); sp.position.set(x, 4.3, z + 0.85 * s2); sp.scale.setScalar(3.2); const pool = add(new THREE.Mesh(new THREE.CircleGeometry(3.5, 24), new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending }))); pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.02, z + 1.2 * s2); } };
  const barrelM = [0xb83a2e, 0x2f5fa8, 0x3f7a3a].map(c => new THREE.MeshLambertMaterial({ color: c })), rimM = new THREE.MeshLambertMaterial({ color: 0x2a2d33 });
  const barrel = (x, z, i) => { mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.95, 14), barrelM[i % 3], x, 0.475, z); for (const y of [0.2, 0.75]) mesh(new THREE.TorusGeometry(0.325, 0.02, 4, 16), rimM, x, y, z).rotation.x = Math.PI / 2; };
  const coneM = new THREE.MeshLambertMaterial({ color: 0xff6a1f });
  const pallet = (x, z, ry) => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.03, 0.14), MATS.wood); b.position.set(0, 0.13, -0.5 + i * 0.25); g.add(b); } for (const zz of [-0.5, 0, 0.5]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.12), MATS.wood); b.position.set(0, 0.06, zz); g.add(b); } g.position.set(x, 0, z); g.rotation.y = ry; add(g); };
  if (MAP_ID === 'yard') { // 공사장 소품: 비계, 라바콘, 드럼통, 시멘트 포대, 타워크레인
    const pipe = new THREE.MeshLambertMaterial({ color: 0x9aa3ad }), plank = new THREE.MeshLambertMaterial({ color: 0x9a6a3a }), bagM = new THREE.MeshLambertMaterial({ color: 0xd8d0c0 });
    for (const zz of [-(AZ - 0.7), AZ - 0.7]) for (let x = -AX + 4; x <= AX - 4; x += 3) { mesh(new THREE.CylinderGeometry(0.04, 0.04, 6, 6), pipe, x, 3, zz); if (x < AX - 4) for (const y of [2, 4]) { const h = mesh(new THREE.CylinderGeometry(0.035, 0.035, 3, 6), pipe, x + 1.5, y, zz); h.rotation.z = Math.PI / 2; mesh(new THREE.BoxGeometry(3, 0.05, 0.5), plank, x + 1.5, y, zz + (zz < 0 ? 0.35 : -0.35)); } }
    let bi = 0; R2(-8, -20.6, (x, z) => { barrel(x, z, bi++); barrel(x + 0.7, z, bi++); }); R2(10, 20.6, (x, z) => { for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(0.18, 0.55, 10), coneM, x + i * 0.6, 0.27, z); });
    R2(-24, 20.4, (x, z) => { for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(0.7, 0.18, 0.45), bagM, x + (i % 3) * 0.72, 0.09 + Math.floor(i / 3) * 0.18, z); });
    const tc = new THREE.MeshLambertMaterial({ color: 0xf2b01e }); const g = new THREE.Group(); const mast = new THREE.Mesh(new THREE.BoxGeometry(2, 48, 2), tc); mast.position.y = 24; g.add(mast); const jib = new THREE.Mesh(new THREE.BoxGeometry(60, 1.6, 1.6), tc); jib.position.set(14, 48, 0); g.add(jib); const cw = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 3), new THREE.MeshLambertMaterial({ color: 0x555b63 })); cw.position.set(-12, 46.5, 0); g.add(cw); const cab = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), new THREE.MeshLambertMaterial({ color: 0xe8e8e8 })); cab.position.set(2.5, 45.5, 0); g.add(cab); g.position.set(-20 * KX, 0, -70 * KZ); g.rotation.y = 0.6; add(g);
  }
  if (TH.bg === 'city') {
    R2(-12, -20.8, (x, z, s2) => lamp(x, z, s2)); R2(12, -20.8, (x, z, s2) => lamp(x, z, s2)); R2(-31, -10, (x, z, s2) => lamp(x, z, s2 * 0));
    const benchM = new THREE.MeshLambertMaterial({ color: 0x7a5030 });
    R2(-4, -21.2, (x, z) => { mesh(new THREE.BoxGeometry(2, 0.08, 0.45), benchM, x, 0.45, z); mesh(new THREE.BoxGeometry(2, 0.4, 0.06), benchM, x, 0.7, z - 0.2 * Math.sign(z)); for (const dx of [-0.85, 0.85]) mesh(new THREE.BoxGeometry(0.06, 0.45, 0.4), poleM, x + dx, 0.22, z); });
    R2(6, -21.2, (x, z) => { mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.8, 12), new THREE.MeshLambertMaterial({ color: 0x2f7a4a }), x, 0.4, z); });
    R2(-20, -20.9, (x, z) => { for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(0.18, 0.55, 10), coneM, x + i * 0.6, 0.27, z); });
    const ban = canvasTex(256, (g, sz) => { g.fillStyle = '#c7263a'; g.fillRect(0, 0, sz, sz); g.fillStyle = '#fff'; g.font = '900 60px sans-serif'; g.textAlign = 'center'; g.fillText('ORYANG', sz / 2, sz / 2 + 10); g.font = '700 26px sans-serif'; g.fillText('SQUAD CUP', sz / 2, sz / 2 + 52); }, false);
    R2(-8, -21.1, (x, z, s2) => { const m = mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshLambertMaterial({ map: ban }), x, 3.2, z, s2 > 0 ? 0 : Math.PI); m.castShadow = false; });
  } else if (TH.bg === 'harbor') {
    for (const [x, z, sg] of [[-12, -20.8, 1], [12, -20.8, 1], [-12, 20.8, -1], [12, 20.8, -1], [-2, -20.8, 1], [2, 20.8, -1]]) lamp(x, z, sg);
    let bi = 0; R2(-19, -20.6, (x, z) => { barrel(x, z, bi++); barrel(x + 0.7, z, bi++); barrel(x + 0.35, z + 0.6 * Math.sign(-z), bi++); });
    R2(31, -14, (x, z) => { barrel(x * 0.98, z, bi++); barrel(x * 0.98, z + 0.7, bi++); });
    R2(-7, -21, (x, z) => pallet(x, z, 0.2)); R2(9, -21, (x, z) => { pallet(x, z, -0.1); pallet(x, z, 0.05); });
    const lineM = new THREE.MeshBasicMaterial({ color: 0xe8c020, transparent: true, opacity: 0.55, depthWrite: false });
    for (const z of [-19.5, 19.5]) { const l = add(new THREE.Mesh(new THREE.PlaneGeometry(40, 0.18), lineM)); l.rotation.x = -Math.PI / 2; l.position.set(0, 0.018, z); }
    for (const x of [-24, 24]) for (let z = -20; z <= 20; z += 4) { const l = add(new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.18), lineM)); l.rotation.x = -Math.PI / 2; l.position.set(x * 0.92, 0.018, z); }
    const spool = new THREE.MeshLambertMaterial({ color: 0x8a5a2c }); R2(26, 20.3, (x, z) => { const m = mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.6, 16), spool, x, 0.7, z); m.rotation.x = Math.PI / 2; });
  } else if (TH.bg === 'school') {
    const panelM = new THREE.MeshPhongMaterial({ color: 0x1c2f5a, shininess: 90, specular: 0x6688cc });
    for (const z of [-20.6, 20.6]) for (let x = -18; x <= 18; x += 4.5) { const m = mesh(new THREE.BoxGeometry(3.8, 0.05, 1.3), panelM, x, 0.75, z); m.rotation.x = z < 0 ? 0.5 : -0.5; for (const dx of [-1.6, 1.6]) mesh(new THREE.BoxGeometry(0.06, 0.6, 0.06), poleM, x + dx, 0.3, z); }
    const pipeM = new THREE.MeshPhongMaterial({ color: 0xa6adb5, shininess: 50 });
    for (const s2 of [1, -1]) { const p1 = mesh(new THREE.CylinderGeometry(0.12, 0.12, 40, 10), pipeM, 0, 0.2, 21.2 * s2); p1.rotation.z = Math.PI / 2; }
    const dish = mesh(new THREE.SphereGeometry(0.9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3), new THREE.MeshLambertMaterial({ color: 0xe8e8e8, side: THREE.DoubleSide }), 0, 4.3, 0); dish.rotation.x = -0.9;
    mesh(new THREE.BoxGeometry(1.2, 2.1, 0.06), new THREE.MeshLambertMaterial({ color: 0x5a6a7a }), 0, 1.05, 2.03); mesh(new THREE.BoxGeometry(1.2, 2.1, 0.06), new THREE.MeshLambertMaterial({ color: 0x5a6a7a }), 0, 1.05, -2.03);
    const sign = canvasTex(256, (g, sz) => { g.fillStyle = '#1d5c2e'; g.fillRect(0, 0, sz, sz / 2); g.fillStyle = '#fff'; g.font = '900 40px sans-serif'; g.textAlign = 'center'; g.fillText('비상구', sz / 2, 50); g.font = '700 20px sans-serif'; g.fillText('EXIT', sz / 2, 90); }, false);
    for (const s2 of [1, -1]) { const m = mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: sign }), 0, 2.5, 2.04 * s2, s2 > 0 ? 0 : Math.PI); m.castShadow = false; }
    const stripeT = canvasTex(64, (g, sz) => { g.fillStyle = '#f2c018'; g.fillRect(0, 0, sz, sz); g.fillStyle = '#222'; for (let i = -sz; i < sz * 2; i += 24) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 12, 0); g.lineTo(i + 12 - sz, sz); g.lineTo(i - sz, sz); g.fill(); } });
    stripeT.repeat.set(30, 1); for (const z of [-20.9, 20.9]) { const l = add(new THREE.Mesh(new THREE.PlaneGeometry(62, 0.3), new THREE.MeshLambertMaterial({ map: stripeT }))); l.rotation.x = -Math.PI / 2; l.position.set(0, 0.02, z); }
  }
  // 빛
  add(new THREE.HemisphereLight(TH.hemi[0], TH.hemi[1], Q === 'low' ? TH.hemi[2] * 1.6 : TH.hemi[2]));
  const sun = add(new THREE.DirectionalLight(TH.sun[0], Q === 'low' ? TH.sun[1] * 0.7 : TH.sun[1])); sun.position.set(TH.sun[2], TH.sun[3], TH.sun[4]);
  if (Q !== 'low') {
    sun.castShadow = true; const S = Q === 'high' ? 2048 : 1024; sun.shadow.mapSize.set(S, S);
    const c = sun.shadow.camera; c.left = -40; c.right = 40; c.top = 30; c.bottom = -30; c.near = 5; c.far = 140; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  }
  add(sun.target);
  if (scene.fog) { scene.fog.color.setHex(TH.fog); scene.fog.near = TH.fogN; scene.fog.far = TH.fogF; }
  return { T, TH };
}

// 스킬 방벽: 동적 박스 추가/삭제
export function addDynBox(b) { b.dyn = true; BOX.push(b); return b; }
export function removeDynBox(b) { const i = BOX.indexOf(b); if (i >= 0) BOX.splice(i, 1); }
