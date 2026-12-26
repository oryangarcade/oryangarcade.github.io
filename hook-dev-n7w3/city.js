// 도시 생성과 충돌. 화면과 무관해서 node에서도 돌아간다.
// 도로 중심선은 x = k*P, z = k*P. 블록 (bx,bz)는 그 사이의 칸.
import { SHOPS, unitOf } from './shopdef.js';
import { hull, MARK, mound } from './hulls.js';
export { mound };
import { CELL, BIG } from './lmk.js';
import { standIn, front } from './insdat.js';
import { pit, gnd, WL, LEDGE, BANK, sz, hgt, hn, hilly, road, isBridge, SOL, PAL, NAM, TRAIL, RIV, ROOM, LAKE } from './seoul.js';
export { hgt, road };
export const P = 92, HALF = 12; // 블록 간격, 도로 중심에서 건물 벽까지
export const BRIDGE = { x0: -12, x1: 12, y0: 72, y1: 76, z0: 30, z1: 38 };

export const LAND = { bx: 1, bz: 5, y: 178 };

// 블록 종류. 도심 말고도 공원, 광장, 한옥, 공사장, 강, 저층 동네가 섞인다
export const TYPE = { city: 0, park: 1, plaza: 2, hanok: 3, site: 4, river: 5, low: 6, yard: 4, mount: 7, palace: 8, gate: 2, ddp: 2, gold: 2, dome: 1, sky: 2, lake: 1, apt: 0, ...Object.fromEntries([...Object.values(CELL), ...Object.keys(BIG)].map(k => [k, 2])), chang: 3, den: 10 }, RAIL = -2, RIVER = RIV[1];
const KEEP = new Set(['0,0', '-1,0', '-1,1', '0,2', '-1,3', '1,2', '1,1', '1,3', '-1,4', '2,3', '1,4', '-1,5', '0,4', '1,5', '-1,2']); // 스토리가 옥상을 쓰는 블록
const FIX = { '0,1': 'plaza', '0,3': 'park', '-2,2': 'hanok', '2,1': 'site', '2,2': 'low', '-2,1': 'low', '-2,3': 'low', '-2,4': 'low', '3,2': 'low', '3,3': 'low', '2,5': 'park', '0,-1': 'low', '1,-1': 'park', '-1,-1': 'low', '0,6': 'plaza', '2,4': 'low', '3,1': 'yard', '-3,1': 'low' };
// 아파트 단지: 도심과 강남대로 둘레를 뺀 자리에 두 칸씩 뭉쳐 선다
const apt = (bx, bz) => (bz > -5 && bz < 6 && Math.abs(bx) < 5 || bz < -13 && bx > -3 && bx < 2) ? false : rng(Math.floor(bx / 2), Math.floor((bz + 1) / 2), 43)() < .46;
export function zone(bx, bz) {
  const sq = sz(bx, bz); if (sq) return sq; const k = bx + ',' + bz; if (FIX[k]) return FIX[k]; if (KEEP.has(k)) return 'city';
  const q = rng(bx, bz, 41)(), n = rng(Math.floor(bx / 2), Math.floor(bz / 2), 42)(); if (bz === -8 || bz === -13) return q < .34 ? 'park' : q < .86 ? 'apt' : 'low'; if (bz <= -14) return q < .04 ? 'park' : q < .07 ? 'plaza' : n < .14 ? 'low' : apt(bx, bz) ? 'apt' : 'city'; return q < .07 ? 'park' : q < .10 ? 'plaza' : q < .125 ? 'hanok' : q < .16 ? 'site' : n < .33 ? 'low' : apt(bx, bz) ? 'apt' : 'city';
}

export function rng(a, b, c = 0) {
  let s = (Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c + 7, 1274126177)) >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const smooth = t => t * t * (3 - 2 * t);
function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), u = smooth(x - xi), v = smooth(z - zi), h = (a, b) => rng(a, b, 99)();
  return (h(xi, zi) * (1 - u) + h(xi + 1, zi) * u) * (1 - v) + (h(xi, zi + 1) * (1 - u) + h(xi + 1, zi + 1) * u) * v;
}

const SM = new Map(); const solAt = (bx, bz) => { if (!SM.size) { SM.set('x', []); for (const q of SOL) for (let i = Math.floor(q[0] / P); i <= Math.floor((q[3] - 1e-6) / P); i++) for (let j = Math.floor(q[2] / P); j <= Math.floor((q[5] - 1e-6) / P); j++) { const k = i + ',' + j; if (!SM.has(k)) SM.set(k, []); SM.get(k).push(q); } } return SM.get(bx + ',' + bz) || []; };
const cache = new Map();
export function block(bx, bz) {
  const key = bx + ',' + bz; let b = cache.get(key); if (b) return b;
  if (cache.size > 2600) cache.clear();
  b = gen(bx, bz); if (b.trees) b.trees = b.trees.filter(q => !front(q.x, q.z)); if (b.items) b.items = b.items.filter(q => q.t === 'gwang' || !front(q.x, q.z)); if (b.type === 2 || b.type === 1) b.trees = b.trees.filter(q => mound(q.x, q.z) < .2); b.units = []; for (const i of b.items) { const h = hull(i); if (h) b.boxes.push(h); } for (const m of MARK) if (Math.floor((m.x0 + m.x1) / 2 / P) === bx && Math.floor((m.z0 + m.z1) / 2 / P) === bz) b.boxes.push(m); if (b.type === 0 || b.type === 6) for (const o of b.boxes) if (o.kind === 0 && o.y0 === 0 && !(o.x0 === 0) && !(bx === LAND.bx && bz === LAND.bz)) { const u = unitOf(o, bx, bz, P, rng); if (u) { o.sub = u.sub; b.units.push(u); b.spots.push(...u.spots); } } cache.set(key, b); return b;
}

function gen(bx, bz) {
  const r = rng(bx, bz), boxes = [], tanks = [], masts = [], items = [], trees = [], spots = [], zn = zone(bx, bz), out = { boxes, tanks, masts, items, trees, spots, bx, bz, type: TYPE[zn] };
  const X0 = bx * P + HALF, Z0 = bz * P + HALF, S = P - HALF * 2;
  const tall = bz <= -14 && bz >= -19 ? 78 + 100 * noise(bx * .41 + 40, bz * .41 + 40) : 42 + 95 * Math.pow(noise(bx * .37 + 40, bz * .37 + 40), 1.25);
  const add = (x0, y0, z0, x1, y1, z1, kind, style, crown = 0) => { const o = { x0, y0, z0, x1, y1, z1, kind, style, crown, seed: r() }; boxes.push(o); return o; };
  const roof = (o, busy) => {
    const w = o.x1 - o.x0, d = o.z1 - o.z0; if (w < 12 || d < 12) return;
    const put = (sx, sy, sz) => { const x = o.x0 + 3 + r() * (w - sx - 6), z = o.z0 + 3 + r() * (d - sz - 6); return add(x, o.y1, z, x + sx, o.y1 + sy, z + sz, 1, 0); };
    if (busy > .25) put(5.5, 3.1, 4.2);
    for (let i = 0, n = 1 + r() * 3 | 0; i < n; i++) put(2.4 + r() * 2, 1.1 + r() * .7, 2 + r());
    if (busy > .6 && o.y1 < 95) { const x = o.x0 + 5 + r() * (w - 10), z = o.z0 + 5 + r() * (d - 10); tanks.push({ x, y: o.y1, z }); add(x - 1.7, o.y1, z - 1.7, x + 1.7, o.y1 + 6.2, z + 1.7, 2, 0); }
    if (o.y1 > 88) masts.push({ x: (o.x0 + o.x1) / 2, y: o.y1, z: (o.z0 + o.z1) / 2, h: 10 + r() * 16 });
  };
  const tower = (x0, z0, x1, z1, h) => {
    const w = x1 - x0, d = z1 - z0, style = r() * 4 | 0;
    if (r() < .5 && w > 22 && d > 22 && h > 45) {
      const cut = .52 + r() * .28, inx = w * (.1 + r() * .1), inz = d * (.1 + r() * .1);
      const a = add(x0, 0, z0, x1, h * cut, z1, 0, style);
      const t = add(x0 + inx, h * cut, z0 + inz, x1 - inx, h, z1 - inz, 0, style, r() < .5 ? 1 : 0); t.seed = a.seed; roof(t, r());
    } else roof(add(x0, 0, z0, x1, h, z1, 0, style, h > 80 && r() < .45 ? 1 : 0), r());
  };
  const hh = () => Math.max(26, tall * (.62 + r() * .72));
  if (bz === 0 && (bx === 0 || bx === -1)) { // 출발 다리를 받치는 두 건물
    const o = add(X0, 0, Z0, X0 + S, 98 + bx * -14, Z0 + S, 0, bx ? 1 : 3, 1); roof(o, .9);
    if (bx === 0) add(BRIDGE.x0, BRIDGE.y0, BRIDGE.z0, BRIDGE.x1, BRIDGE.y1, BRIDGE.z1, 3, 0);
    return out;
  }
  if (bx === LAND.bx && bz === LAND.bz) { // 랜드마크: 새벽 첨탑
    const m = (d, y0, y1, st, cr) => add(X0 + d, y0, Z0 + d, X0 + S - d, y1, Z0 + S - d, 0, st, cr); m(0, 0, 34, 2, 1); m(8, 34, 112, 1, 1); m(15, 112, LAND.y, 3, 1);
    for (const a of [0, 1]) for (const b of [0, 1]) { const x = a ? X0 + S - 18.5 : X0 + 15, z = b ? Z0 + S - 18.5 : Z0 + 15; add(x, LAND.y, z, x + 3.5, LAND.y + 17, z + 3.5, 0, 1, 1); masts.push({ x: x + 1.75, y: LAND.y + 17, z: z + 1.75, h: 9 }); }
    return out;
  }
  const CX = X0 + S / 2, CZ = Z0 + S / 2, it = (t, x, y, z, ry = 0, s = 1, v = 0) => items.push({ t, x, y, z, ry, s, v }), solid = (x0, y0, z0, x1, y1, z1, gl) => { const o = add(x0, y0, z0, x1, y1, z1, 5, 0); if (gl) o.gl = 1; return o; }, PI = Math.PI;
  for (const q of solAt(bx, bz)) { const x0 = Math.max(q[0], bx * P), x1 = Math.min(q[3], bx * P + P), z0 = Math.max(q[2], bz * P), z1 = Math.min(q[5], bz * P + P); if (x1 > x0 && z1 > z0) solid(x0, q[1], z0, x1, q[4], z1, q[6]); }
  for (const k in ROOM) { const q = ROOM[k]; if (k === 'den') continue; if (q.ins) { if (Math.floor(q.x / P) === bx && Math.floor(q.z / P) === bz) for (const s of standIn(k)) spots.push(s); continue; } for (let i = 0, n = k === 'lobby' ? 14 : k === 'hall' ? 0 : 9; i < n; i++) { const a = i / n * 6.283 + i * .3, R = k === 'aqua' ? 1 : .55 + (i % 3) * .14, x = q.x + Math.sin(a) * q.w * (k === 'aqua' ? .8 : R), z = q.z + (k === 'aqua' ? -3 + (i % 3) * 2.2 : Math.cos(a) * q.d * R); if (x >= bx * P && x < bx * P + P && z >= bz * P && z < bz * P + P) for (let j = 0; j < 2; j++) spots.push({ x: x + j * .9, y: q.y, z: z + j * .3, ry: k === 'aqua' ? PI : a + (j ? 1.2 : 0), pose: (i + j) % 3 ? 5 : 1, keep: 1 }); } }
  if (zn === 'lake') { // 얕은 호수 공원
    for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + r() * .1, d = 31 + r() * 9, x = CX + Math.cos(a) * d, z = CZ + Math.sin(a) * d; if (Math.abs(x - CX) > S / 2 - 1.5 || Math.abs(z - CZ) > S / 2 - 1.5 || Math.abs(Math.cos(a)) > .97) continue; trees.push({ x, z, s: .9 + r() * .6, ry: r() * 6 }); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + .31, x = CX + Math.cos(a) * 28.6, z = CZ + Math.sin(a) * 28.6, ry = Math.atan2(CX - x, CZ - z); it(i % 2 ? 'bench' : 'plamp', x, 0, z, ry); if (i % 2) spots.push({ x, z, ry, pose: 3 }); else spots.push({ x: x + 1, z: z + .5, ry, pose: 5 }); } return out;
  }
  if (zn === 'mount') { // 산: 나무와 산책로 등불
    const X = bx * P, Z = bz * P, nam = bz > -9 && bz < 0; for (let i = 0; i < 64; i++) { const x = X + 3 + r() * (P - 6), z = Z + 3 + r() * (P - 6), h = hgt(x, z); if (h < .4 || hn(x, z)[1] < .72 || nam && Math.hypot(x - NAM.x, z - NAM.z) < 24) continue; trees.push({ x, y: h - .3, z, s: 1 + r() * .9, ry: r() * 6 }); }
    out.lamps = TRAIL.filter(q => q[0] >= X && q[0] < X + P && q[2] >= Z && q[2] < Z + P); if (nam) for (let i = 0; i < 8; i++) { const a = i * .785 + .3, x = NAM.x + Math.cos(a) * 17, z = NAM.z + Math.sin(a) * 17; if (x >= X && x < X + P && z >= Z && z < Z + P) { it('plamp', x, hgt(x, z), z); spots.push({ x: x * .9 + NAM.x * .1, y: hgt(x, z), z: z * .9 + NAM.z * .1, ry: r() * 6, pose: r() < .5 ? 1 : 5 }); } } return out;
  }
  if (zn === 'palace') { // 경복궁: 문, 담, 회랑, 근정전, 못 위 누각
    const A = PAL.x, B = PAL.z, X = bx * P, Z = bz * P, pt = (t, x, z, ry = 0, s = 1) => { if (x >= X && x < X + P && z >= Z && z < Z + P) it(t, x, 0, z, ry, s); }, sl = (x0, y0, z0, x1, y1, z1) => { const a = Math.max(x0, X), b = Math.min(x1, X + P), c = Math.max(z0, Z), d = Math.min(z1, Z + P); if (b > a && d > c) solid(a, y0, c, b, y1, d); };
    pt('gwang', A, 662); for (let i = 0; i < 11; i++) for (const s of [-1, 1]) { const x = A + s * (20.5 + i * 9.4); if (Math.abs(x - A) < 126) pt('wall', x, 662); } for (let i = 0; i < 25; i++) pt('wall', A - 113 + i * 9.4, 820); for (let i = 0; i < 17; i++) for (const s of [-1, 1]) pt('wall', A + s * 125, 667 + i * 9.4, PI / 2);
    pt('gate', A, 690, 0, 1.7); sl(A - 10, 8, 687, A + 10, 12.5, 693); for (const s of [-1, 1]) { pt('corr', A + s * 26, 690); sl(A + s * 26 - 12, 3.4, 687.4, A + s * 26 + 12, 6, 692.6); for (let i = 0; i < 4; i++) { pt('corr', A + s * 40.5, 701 + i * 24, PI / 2); sl(A + s * 40.5 - 2.6, 3.4, 689 + i * 24, A + s * 40.5 + 2.6, 6, 713 + i * 24); } pt('corr', A + s * 26, 786); pt('corr', A + s * 2.5, 786); } sl(A - 40, 3.4, 783.4, A + 40, 6, 788.6);
    pt('hall', A, 752); pt('pavil', A + 90, 778); for (const [x, z, q] of [[A - 70, 700, 0], [A - 92, 720, 1], [A - 66, 742, 0], [A - 96, 760, 1], [A - 66, 786, 0], [A + 74, 706, 0], [A + 100, 712, 1]]) { pt('hanok', x, z, q ? PI / 2 : 0); sl(x - (q ? 4.2 : 6.6), 0, z - (q ? 6.6 : 4.2), x + (q ? 4.2 : 6.6), 4.3, z + (q ? 6.6 : 4.2)); }
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) pt('plamp', A + s * 8, 672 + i * 12); for (let i = 0; i < 34; i++) { const x = X + 6 + r() * 80, z = Z + 6 + r() * 80, dx = Math.abs(x - A); if (z < 668 || z > 814 || dx > 118 || dx < 46 && z > 684 || dx < 14 || Math.abs(x - A - 90) < 25 && Math.abs(z - 778) < 22) continue; if ([[A - 70, 700], [A - 92, 720], [A - 66, 742], [A - 96, 760], [A - 66, 786], [A + 74, 706], [A + 100, 712]].some(q => Math.hypot(x - q[0], z - q[1]) < 11)) continue; trees.push({ x, z, s: .9 + r() * .6, ry: r() * 6 }); }
    for (let i = 0; i < 8; i++) { const x = A + (r() - .5) * 60, z = 698 + r() * 30; if (x >= X && x < X + P && z < Z + P && z >= Z) spots.push({ x, z, ry: r() * 6, pose: r() < .5 ? 1 : 5 }); } return out;
  }
  if (bx === RAIL) { // 고가철도
    const X = bx * P; solid(X - 4.4, 13, bz * P, X + 4.4, 14.4, bz * P + P); for (let i = 0; i < 4; i++) it('deck', X, 0, bz * P + 11.5 + i * 23);
  }
  if (TYPE[zn] !== undefined && (Object.values(CELL).includes(zn) || BIG[zn])) { // 랜드마크 칸: 가장자리에 가로등과 나무, 사람
    if (zn === 'den') return out; const q = BIG[zn], E = q ? (q[1] - q[0] + 1) * P / 2 - 13 : 32, X = q ? (q[0] + q[1] + 1) / 2 * P : CX, Z = q ? (q[2] + q[3] + 1) / 2 * P : CZ, hit = (x, z) => out.boxes.some(o => o.y0 < 2.4 && x > o.x0 - .9 && x < o.x1 + .9 && z > o.z0 - .9 && z < o.z1 + .9), here = (x, z) => x >= bx * P && x < bx * P + P && z >= bz * P && z < bz * P + P, n = q ? 40 : 20;
    for (let i = 0; i < n; i++) { const u = (i + .5) / n * 4, s = u | 0, f = (u - s) * 2 - 1, x = X + (s === 0 ? f : s === 1 ? 1 : s === 2 ? -f : -1) * E, z = Z + (s === 0 ? -1 : s === 1 ? f : s === 2 ? 1 : -f) * E; if (!here(x, z) || hit(x, z)) continue; if (i % 5 === 0) { if (Math.abs(x - X) > 9) it('plamp', x, 0, z); } else if (i % 5 < 3 && zn !== 'gwh') trees.push({ x, z, s: .75 + r() * .35, ry: r() * 6 }); }
    for (let i = 0; i < 26 && spots.length < 15; i++) { const x = X0 + 2 + r() * (S - 4), z = Z0 + 2 + r() * (S - 4); if (!hit(x, z)) spots.push({ x, z, ry: r() * 6, pose: r() < .45 ? 1 : 5 }); } out.birds = undefined; return out; }
  if (zn === 'river') {
    const X = bx * P, Z = bz * P; if (!(bx === 1 && bz === -12)) for (let i = 0, n = r() < .5 ? 1 : 2; i < n; i++) { const x = X0 + 10 + r() * 48, z = Z + 20 + r() * 52; it('boat', x, WL - .15, z, r() < .5 ? PI / 2 : -PI / 2); solid(x - 7.5, WL, z - 2, x + 7.5, WL + 2.8, z + 2); }
    for (const [ax, c, s, a, b] of BANK) { const o0 = Math.max(a, ax ? X : Z), o1 = Math.min(b, (ax ? X : Z) + P), f = ax ? Z : X; if (o1 <= o0 || c < f || c >= f + P) continue; const e = (p, q, y0, y1) => { const m = Math.min(c + s * p, c + s * q), n = Math.max(c + s * p, c + s * q); ax ? solid(o0, y0, m, o1, y1, n) : solid(m, y0, o0, n, y1, o1); }; e(-1, 0, WL - 1, 0); e(0, LEDGE, WL - 1, WL + .75); }
    for (const s of [0, 1]) { const k = bx + s, x = k * P; if (!isBridge(k)) continue; solid(s ? x - 12.2 : x, -1.7, Z, s ? x : x + 12.2, 0, Z + P); for (const pz of [23, 69]) if (pit(x, Z + pz)) for (const e of [-1, 1]) if (e < 0 === !!s) { solid(x + e * 7.2 - 1.5, WL - 1, Z + pz - 1.5, x + e * 7.2 + 1.5, -1.7, Z + pz + 1.5); } const st = ((Math.floor(k / 3) % 3) + 3) % 3, L = x - .01, a = s ? x - 11.5 : x, b = s ? x : x + 11.5, cl = (x0, y0, z0, x1, y1, z1) => { const p = Math.max(x0, a), q = Math.min(x1, b); if (q > p) solid(p, y0, z0, q, y1, z1); }; if (!s) it(['spanA', 'spanT', 'spanC'][k === RAIL ? 1 : st], x, 0, Z + P / 2);
      const T = k === RAIL ? 1 : st; for (const e of [-1, 1]) { const ex = x + e * 11; if (T === 0) for (const [y, w] of [[15.5, 20], [12.5, 38], [8, 56]]) cl(ex - .5, y - 1.2, Z + 46 - w / 2, ex + .5, y, Z + 46 + w / 2); else if (T === 1) cl(ex - .5, 7.6, Z, ex + .5, 8.8, Z + P); else { cl(ex - 1.1, 0, Z + 44.6, ex + 1.1, 46, Z + 47.4); } } if (T === 2) cl(x - 11, 40, Z + 44.8, x + 11, 43, Z + 47.2); if (T === 1 && k !== RAIL) for (let i = 0; i < 5; i++) cl(x - 11, 8, Z + 9 + i * 18.4 - .4, x + 11, 8.8, Z + 9 + i * 18.4 + .4);
    } return out; }
  if (zn === 'gate' || zn === 'ddp' || zn === 'gold' || zn === 'dome' || zn === 'sky') { // 큰 것 하나가 선 광장
    if (zn === 'gate') it('gwang', CX, 0, CZ); const rr = zn === 'gate' ? 24 : 33; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, x = CX + Math.cos(a) * (rr + 1) * (Math.abs(Math.cos(a)) > .7 ? 1 : 1), z = CZ + Math.sin(a) * rr; if (Math.abs(Math.sin(a)) > .93 || zn !== 'gate' && Math.abs(x - CX) < 31 && Math.abs(z - CZ) < 31) continue; if (Math.abs(x - CX) < 34 && Math.abs(z - CZ) < 34) trees.push({ x, z, s: .8 + r() * .4, ry: r() * 6 }); }
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { it('plamp', CX + a * 31, 0, CZ + b * 31); spots.push({ x: CX + a * 27, z: CZ + b * 31, ry: r() * 6, pose: 5 }); } for (let i = 0; i < 6; i++) spots.push({ x: CX - 26 + r() * 52, z: CZ + (r() < .5 ? -1 : 1) * 30, ry: r() * 6, pose: r() < .4 ? 1 : 5 }); return out;
  }
  if (zn === 'park') {
    for (let i = 0; i < 46; i++) { const x = X0 + 3 + r() * (S - 6), z = Z0 + 3 + r() * (S - 6), dx = x - CX, dz = z - CZ, d = Math.hypot(dx, dz); if (d < 17 || Math.abs(Math.abs(dx) - Math.abs(dz)) < 4.2) continue; trees.push({ x, z, s: .9 + r() * .75, ry: r() * 6 }); }
    it('gazebo', CX - 21, 0, CZ + 1, 0); solid(CX - 24.4, 3.2, CZ - 2.4, CX - 17.6, 4.8, CZ + 4.4); it('slide', CX + 21, 0, CZ + 4, PI / 2); it('swing', CX + 21, 0, CZ - 5, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + .39, x = CX + Math.cos(a) * 14.6, z = CZ + Math.sin(a) * 14.6, ry = Math.atan2(CX - x, CZ - z); it('bench', x, 0, z, ry); if (r() < .75) spots.push({ x: x + Math.cos(ry) * (r() - .5), z: z - Math.sin(ry) * (r() - .5), ry, pose: 3 }); }
    for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = 8 + r() * 5; spots.push({ x: CX + Math.cos(a) * d, z: CZ + Math.sin(a) * d, ry: r() * 6.28, pose: r() < .4 ? 1 : 5 }); }
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) it('plamp', CX + a * 17, 0, CZ + b * 17); out.birds = [CX + 6, 0, CZ - 8]; return out;
  }
  if (zn === 'plaza') {
    it('xmas', CX, 0, CZ); solid(CX - 2.2, 0, CZ - 2.2, CX + 2.2, 14, CZ + 2.2); let n = 0;
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = CZ - 25 + i * 10; if (Math.abs(z - CZ) < 3) continue; const x = CX + s * 21, ry = s > 0 ? -PI / 2 : PI / 2; it('stall', x, 0, z, ry, 1, n++); solid(x - 1.7, 2.5, z - 2.2, x + 1.7, 3.1, z + 2.2); spots.push({ x, z, ry, pose: 5, keep: 1, d: -.5 }); for (let j = 0; j < 2; j++) if (r() < .75) spots.push({ x: x - s * (2.4 + r() * 1.2), z: z + (r() - .5) * 3, ry: -ry + (r() - .5) * .7, pose: r() < .5 ? 5 : 1 }); }
    for (let i = 0; i < 5; i++) it('lantern', CX, 0, CZ - 26 + i * 13); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, d = 7 + r() * 4; spots.push({ x: CX + Math.cos(a) * d, z: CZ + Math.sin(a) * d, ry: Math.atan2(-Math.cos(a), -Math.sin(a)), pose: r() < .5 ? 1 : 5 }); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { it('plamp', CX + a * 17, 0, CZ + b * 17); it('bench', CX + a * 11, 0, CZ + b * 28, b > 0 ? PI : 0); spots.push({ x: CX + a * 11, z: CZ + b * 28, ry: b > 0 ? PI : 0, pose: 3 }); for (let i = 0; i < 4; i++) trees.push({ x: CX + a * (31.5), z: CZ + b * (6 + i * 8), s: .8 + r() * .3, ry: r() * 6 }); } out.birds = [CX - 9, 0, CZ + 13]; return out;
  }
  if (zn === 'hanok') {
    const H = [[-20, -20, 0], [0, -22, 0], [20, -20, 0], [-22, 2, 1], [22, 2, 1], [-19, 22, 0], [19, 22, 0]]; for (const [x, z, q] of H) { it('hanok', CX + x, 0, CZ + z, q ? PI / 2 : 0); const w = q ? 4.2 : 6.6, d = q ? 6.6 : 4.2; solid(CX + x - w, 0, CZ + z - d, CX + x + w, 4.3, CZ + z + d); }
    it('gate', CX, 0, CZ + 30); solid(CX - 6, 4.6, CZ + 28, CX + 6, 7.5, CZ + 32); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) it('wall', CX + s * (11.5 + i * 9.4), 0, CZ + 31, 0); for (let i = 0; i < 7; i++) { it('wall', CX + s * 33.4, 0, CZ - 29 + i * 9.4, PI / 2); if (s > 0) it('wall', CX - 28.5 + i * 9.4, 0, CZ - 33.4, 0); } }
    for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 10 + r() * 3; trees.push({ x: CX + Math.cos(a) * d * (r() < .5 ? 1 : 2.6), z: CZ + Math.sin(a) * d, s: .7 + r() * .4, ry: r() * 6 }); } for (let i = 0; i < 9; i++) spots.push({ x: CX + (r() - .5) * 22, z: CZ + (r() - .5) * 18, ry: r() * 6.28, pose: r() < .5 ? 1 : 5 }); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) it('plamp', CX + a * 17, 0, CZ + b * 17); return out;
  }
  if (zn === 'yard') { // 폐크레인 야적장: 컨테이너 벽으로 둘러싼 빈터
    const box = (x, y, z, q, v) => { it('container', x, y, z, q ? PI / 2 : 0, 1, v); const a = q ? 1.25 : 3.05, b = q ? 3.05 : 1.25; solid(x - a, y, z - b, x + a, y + 2.6, z + b); };
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const o = -26 + i * 6.5; if (!(s < 0 && (i === 4 || i === 5))) { box(CX + s * 29.6, 0, CZ + o, 1, r() * 5 | 0); if (r() < .6) box(CX + s * 29.6, 2.6, CZ + o, 1, r() * 5 | 0); } if (!(s > 0 && i > 1 && i < 8)) { box(CX + o, 0, CZ + s * 29.6, 0, r() * 5 | 0); if (r() < .55) box(CX + o, 2.6, CZ + s * 29.6, 0, r() * 5 | 0); } }
    items.push({ t: 'fallen', x: CX + 24, y: .4, z: CZ + 29.5, ry: 0, v: 38 }); solid(CX - 14, 0, CZ + 28, CX + 25, 3.4, CZ + 31); for (const a of [-1, 1]) for (const b of [-1, 1]) it('flood', CX + a * 26, 0, CZ + b * 26, b > 0 ? PI : 0); return out;
  }
  if (zn === 'apt') { // 아파트 단지: 남쪽을 보고 나란히 선 판상형 동, 동 사이 놀이터와 나무
    const A = rng(bx, bz, 73), v = A() * 4 | 0, st = 6 + v * .1, H0 = 46 + A() * 26, ids = []; let n = 0;
    for (const [i, z] of [4, 28.4, 52.8].entries()) { const cut = A() < .45, W = 56 + A() * 4, x0 = X0 + (S - W) / 2, hh = () => Math.round((H0 + A() * 14) / 2.9) * 2.9; for (const [a, b] of cut ? [[x0, x0 + W * .47], [x0 + W * .53, x0 + W]] : [[x0, x0 + W]]) { const o = add(a, 0, Z0 + z, b, hh(), Z0 + z + 11.4, 0, st, A() < .5 ? 1 : 0); o.seed = v * .25 + .02 + A() * .2; o.apt = v * 4 + n++ % 4; for (let k = 0, m = Math.max(1, Math.round((b - a) / 20)); k < m; k++) { const x = a + (k + .5) * (b - a) / m; add(x - 2.4, o.y1, Z0 + z + 3.4, x + 2.4, o.y1 + 3.2, Z0 + z + 8.4, 1, 1); } } ids.push(i); }
    for (const z of [22, 46.4]) { for (let i = 0; i < 7; i++) if (A() < .8) trees.push({ x: X0 + 6 + i * 9.3, z: Z0 + z + (i % 2 ? 3 : -3), s: .7 + A() * .4, ry: A() * 6 }); for (const f of [.25, .75]) it('plamp', X0 + S * f, 0, Z0 + z); it('bench', X0 + S * .5 + 4, 0, Z0 + z, 0); for (let i = 0; i < 3; i++) spots.push({ x: X0 + 10 + A() * 48, z: Z0 + z + A() * 2 - 1, ry: A() * 6, pose: A() < .5 ? 1 : 5 }); }
    it('slide', X0 + S * .36, 0, Z0 + 22, PI / 2); it('swing', X0 + S * .64, 0, Z0 + 46.4, 0); it('aptgate', CX, 0, Z0 - .6, PI, 1, v); solid(CX - 7.4, 4.9, Z0 - 1.3, CX + 7.4, 6.5, Z0 + .1); for (const s of [-1, 1]) solid(CX + s * 6.2 - .55, 0, Z0 - 1.2, CX + s * 6.2 + .55, 5, Z0 - .05); solid(CX - 4.3, 0, Z0 - 1.5, CX - 2.5, 2.5, Z0 + .3); return out;
  }
  if (zn === 'site') { // 공사장: 뼈대 건물과 타워크레인
    const fx = X0 + 24, fz = Z0 + 24, n = 7 + (r() * 4 | 0); for (let f = 1; f <= n; f++) add(fx - 16, f * 4.2 - .4, fz - 16, fx + 16, f * 4.2, fz + 16, 4, 0); for (const a of [-14.5, 0, 14.5]) for (const b of [-14.5, 0, 14.5]) add(fx + a - .5, 0, fz + b - .5, fx + a + .5, n * 4.2 + (r() < .5 ? 2.2 : 0), fz + b + .5, 4, 0);
    const cx = X0 + 52, cz = Z0 + 52, h = n * 4.2 + 26; it('crane', cx, 0, cz, 0, 1, h); solid(cx - 1, 0, cz - 1, cx + 1, h, cz + 1); solid(cx - 46, h, cz - .8, cx + 14, h + 1.7, cz + .8); masts.push({ x: cx, y: h + 1, z: cz, h: 9 });
    for (let i = 0; i < 5; i++) { const x = X0 + 48 + r() * 12, z = Z0 + 6 + i * 6; it('container', x, 0, z, 0, 1, i); solid(x - 3.05, 0, z - 1.25, x + 3.05, 2.6, z + 1.25); } for (let i = 0; i < 3; i++) it('flood', X0 + 8 + i * 25, 0, Z0 + 62, PI); for (let i = 0; i < 5; i++) spots.push({ x: X0 + 40 + r() * 20, z: Z0 + 40 + r() * 8, ry: r() * 6, pose: 5, hat: 1 });
    for (let i = 0; i < 4; i++) for (const [x, z, q] of [[X0 + 8.5 + i * 17, Z0 + .3, 0], [X0 + 8.5 + i * 17, Z0 + S - .3, 0], [X0 + .3, Z0 + 8.5 + i * 17, 1], [X0 + S - .3, Z0 + 8.5 + i * 17, 1]]) if (!(i === 1 && z > CZ && !q)) it('fence', x, 0, z, q ? PI / 2 : 0); return out;
  }
  if (zn === 'low') { // 저층 동네: 골목, 초록 옥상, 물탱크
    const cr = rng(bx, bz, 71), ch = cr() < .5 ? cr() * 9 | 0 : -1; let cn = 0;
    const n = 3, g = 3.6, w = (S - g * (n - 1)) / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = X0 + i * (w + g), z = Z0 + j * (w + g), hh = 7.5 + (r() * 5 | 0) * 3.05, o = add(x + r() * 1.2, 0, z + r() * 1.2, x + w - r() * 1.2, hh, z + w - r() * 1.2, 0, 4 + r() * 2 | 0);
      if (cn++ === ch) { const a = o.x1 - 3.4, b = (o.z0 + o.z1) / 2; it('cross', a, hh, b); solid(a - 1.3, hh, b - 1.3, a + 1.3, hh + 3, b + 1.3); } const hx = o.x0 + 1.6, hz = o.z0 + 1.6; add(hx, hh, hz, hx + 4.4, hh + 2.7, hz + 3.6, 1, 1); if (r() < .7) it('jar', o.x1 - 2.6, hh, o.z0 + 2.4, r() * 6); if (r() < .55) it('tank2', o.x1 - 2.4, hh, o.z1 - 2.6, 0, 1, r() * 2 | 0); if (r() < .4) it('plants', o.x0 + 3.4, hh, o.z1 - 2, 0); if (r() < .35) it('laundry', (o.x0 + o.x1) / 2 + 2, hh, (o.z0 + o.z1) / 2, r() * 3); if (r() < .3) spots.push({ x: (o.x0 + o.x1) / 2, y: hh, z: o.z1 - 1.6, ry: 0, pose: r() < .5 ? 1 : 5 }); }
    for (let i = 0; i < 4; i++) { it('cable', X0 + S * (.14 + i * .24), 0, Z0 + w + g / 2, 0); if (r() < .7) spots.push({ x: X0 + 6 + r() * (S - 12), z: Z0 + w + g / 2, ry: r() * 6, pose: r() < .5 ? 1 : 5 }); } return out;
  }
  const k = r(), al = 5;
  if (k < .22) { // 저층부 위에 높은 탑
    const ph = 12 + r() * 12, st = 1 + r() * 3 | 0, m = 13 + r() * 5, H = Math.max(80, tall * 1.5);
    add(X0, 0, Z0, X0 + S, ph, Z0 + S, 0, 2);
    const t = add(X0 + m, ph, Z0 + m, X0 + S - m, H, Z0 + S - m, 0, st, 1); roof(t, .9);
  } else if (k < .5) {
    const c = S * (.4 + r() * .2);
    if (r() < .5) { tower(X0, Z0, X0 + c - al / 2, Z0 + S, hh()); tower(X0 + c + al / 2, Z0, X0 + S, Z0 + S, hh()); }
    else { tower(X0, Z0, X0 + S, Z0 + c - al / 2, hh()); tower(X0, Z0 + c + al / 2, X0 + S, Z0 + S, hh()); }
  } else {
    const c = S * (.42 + r() * .16), e = S * (.42 + r() * .16);
    tower(X0, Z0, X0 + c - al / 2, Z0 + e - al / 2, hh()); tower(X0 + c + al / 2, Z0, X0 + S, Z0 + e - al / 2, hh());
    tower(X0, Z0 + e + al / 2, X0 + c - al / 2, Z0 + S, hh()); tower(X0 + c + al / 2, Z0 + e + al / 2, X0 + S, Z0 + S, hh());
  }
  return out;
}

// 움직이는 부딪힘 상자(엘리베이터 문 등)
export const DYN = [], PROP = [], THIN = [], CAMR = { on: 0 }; // PROP: 정류장 같은 길가 물건, THIN: 가로등과 나무줄기(땅에서만 막힌다)
const near = [];
export function boxesIn(x0, z0, x1, z1) {
  near.length = 0;
  for (let i = Math.floor((x0 - 13) / P), a = Math.floor((x1 + 13) / P); i <= a; i++)
    for (let j = Math.floor((z0 - 13) / P), b = Math.floor((z1 + 13) / P); j <= b; j++)
      for (const o of block(i, j).boxes) if (o.x1 > x0 && o.x0 < x1 && o.z1 > z0 && o.z0 < z1) { if (o.sub) { for (const q of o.sub) if (q.x1 > x0 && q.x0 < x1 && q.z1 > z0 && q.z0 < z1) near.push(q); } else near.push(o); }
  for (const g of PROP) if (g.x1 > x0 && g.x0 < x1 && g.z1 > z0 && g.z0 < z1) for (const o of g.sub) if (o.x1 > x0 && o.x0 < x1 && o.z1 > z0 && o.z0 < z1) near.push(o);
  for (const o of DYN) if (o.on && o.x1 > x0 && o.x0 < x1 && o.z1 > z0 && o.z0 < z1) near.push(o);
  return near;
}

// 광선: 맞으면 {t,x,y,z,nx,ny,nz,box}
function hillRay(ox, oy, oz, dx, dy, dz, max) { // 산비탈에 닿는 곳
  if (!hilly(Math.min(ox, ox + dx * max), Math.min(oz, oz + dz * max), Math.max(ox, ox + dx * max), Math.max(oz, oz + dz * max))) return null; let t0 = 0; for (let t = .5; t <= max + 3; t += t < 12 ? 1.5 : 4) { const h = hgt(ox + dx * t, oz + dz * t); if (h > .05 && oy + dy * t < h) { let a = t0, b = t; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (oy + dy * m < hgt(ox + dx * m, oz + dz * m)) b = m; else a = m; } if (b > max) return null; const x = ox + dx * b, z = oz + dz * b, y = hgt(x, z), n = hn(x, z); return { t: b, x, y, z, nx: 0, ny: 1, nz: 0, sl: n, box: { x0: x - 1, x1: x + 1, z0: z - 1, z1: z + 1, y0: 0, y1: y, land: 1 } }; } t0 = t; } return null;
}
export function ray(ox, oy, oz, dx, dy, dz, max) { const H = hillRay(ox, oy, oz, dx, dy, dz, max); return rayB(ox, oy, oz, dx, dy, dz, H ? H.t : max) || H; }
function rayB(ox, oy, oz, dx, dy, dz, max) {
  const ex = ox + dx * max, ez = oz + dz * max;
  const L = boxesIn(Math.min(ox, ex), Math.min(oz, ez), Math.max(ox, ex), Math.max(oz, ez));
  let best = max, B = null, ax = 0;
  const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
  for (const o of L) {
    if (o.gl && CAMR.on) continue; let a = (o.x0 - ox) * ix, b = (o.x1 - ox) * ix, lo = Math.min(a, b), hi = Math.max(a, b), ex = 0;
    a = (o.y0 - oy) * iy; b = (o.y1 - oy) * iy; let m = Math.min(a, b); if (m > lo) { lo = m; ex = 1; } hi = Math.min(hi, Math.max(a, b));
    a = (o.z0 - oz) * iz; b = (o.z1 - oz) * iz; m = Math.min(a, b); if (m > lo) { lo = m; ex = 2; } hi = Math.min(hi, Math.max(a, b));
    if (hi >= lo && lo > 0 && lo < best) { best = lo; B = o; ax = ex; }
  }
  if (dy < 0) { let t = -oy / dy, y = 0; if (oy < 0 || pit(ox + dx * t, oz + dz * t)) { t = (WL - oy) / dy; y = WL; if (!pit(ox + dx * t, oz + dz * t)) t = -1; } if (t > 0 && t < best) return { t, x: ox + dx * t, y, z: oz + dz * t, nx: 0, ny: 1, nz: 0, box: null }; }
  if (!B) return null;
  return { t: best, x: ox + dx * best, y: oy + dy * best, z: oz + dz * best, nx: ax === 0 ? -Math.sign(dx) : 0, ny: ax === 1 ? -Math.sign(dy) : 0, nz: ax === 2 ? -Math.sign(dz) : 0, box: B };
}

// 코스: 거리 한가운데를 따라가는 고리들
export const COURSE = (() => {
  const g = [], way = [[0, 1], [0, 1], [0, 1], [1, 0], [1, 0], [0, 1], [0, 1], [-1, 0], [-1, 0], [0, -1], [0, -1]], hs = [40, 28, 38, 26, 36, 44, 30, 38, 24, 34, 42];
  let x = 0, z = P * .4;
  way.forEach(([dx, dz], i) => {
    // 교차로 다음 구간의 가운데
    if (i === 0) { z = P * 1.5; } else {
      const [px, pz] = way[i - 1];
      if (px === dx && pz === dz) { x += dx * P; z += dz * P; } else { x += (px + dx) * P / 2; z += (pz + dz) * P / 2; }
    }
    g.push({ x, y: hs[i], z, dx, dz });
  });
  return g;
})();

// 싸우기 좋은 넓은 옥상 찾기: 그 블록에서 위에 아무것도 안 얹힌 제일 넓은 지붕
export function roofAt(bx, bz) {
  const B = block(bx, bz), L = B.boxes.filter(o => o.kind === 0 && !B.boxes.some(q => q !== o && q.kind === 0 && Math.abs(q.y0 - o.y1) < .1 && q.x0 < o.x1 && q.x1 > o.x0 && q.z0 < o.z1 && q.z1 > o.z0));
  if (!L.length) { const x = bx * P + P / 2, z = bz * P + P / 2; return { x: x + 8, y: 0, z: z + 8, x0: x - 26, x1: x + 26, z0: z - 26, z1: z + 26 }; } // 공원이나 광장이면 땅에서
  let b = null, s = -1e9; for (const o of L) { const a = Math.min(o.x1 - o.x0, 40) * Math.min(o.z1 - o.z0, 40) - Math.max(0, o.y1 - 80) * 14; if (a > s) { s = a; b = o; } }
  return { x: (b.x0 + b.x1) / 2, y: b.y1, z: (b.z0 + b.z1) / 2, x0: b.x0 + 1.4, x1: b.x1 - 1.4, z0: b.z0 + 1.4, z1: b.z1 - 1.4 };
}

// 옥상에서 설비에 안 걸리는 빈자리
export function spotAt(bx, bz) {
  const r = roofAt(bx, bz), B = block(bx, bz).boxes, W = r.x1 - r.x0, L = r.z1 - r.z0, dx = r.x0 + W * .24, dz = r.z0 + L * .3; if (!r.y) return r;
  for (let k = 0; k < 60; k++) { const a = k * 2.4, d = Math.sqrt(k) * 1.9, x = r.x + Math.cos(a) * d, z = r.z + Math.sin(a) * d; if (x < r.x0 + 3 || x > r.x1 - 3 || z < r.z0 + 3 || z > r.z1 - 3) continue; if (Math.abs(x - dx) < 7.5 && Math.abs(z - dz) < 7.5) continue; if (B.some(o => o.y1 > r.y + .5 && o.y0 < r.y + 9 && x > o.x0 - 3 && x < o.x1 + 3 && z > o.z0 - 3 && z < o.z1 + 3)) continue; return { ...r, x, z }; }
  return r;
}
