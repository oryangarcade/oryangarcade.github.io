// 서울 배치: 실제 방향대로 줄여 놓은 지형. 북쪽이 +z, 동쪽이 -x. 화면과 무관하다.
import { CELL, BIG, bigAt, SITE, STREAM, AREA } from './lmk.js';
import { INS, FURN, carve, under } from './insdat.js';
export { AREA, STREAM };
export const P = 92;
export const RIV = [-12, -9], ISLE = { x0: 5, x1: 8, z0: -11, z1: -10 }; // 한강 줄, 여의도
export const NAM = { x: 92, z: -460, top: 0 }, PAL = { x: 46, z: 736 };
export const PLACE = [ // 큰 지도 이름표
  ['광화문', 46, 652], ['경복궁', 46, 745], ['북악산', 46, 1010], ['북촌', -230, 736], ['남산', 92, -460], ['숭례문', 138, -138], ['동대문', -506, 276], ['한강', -140, -966], ['여의도', 640, -966], ['강남', -46, -1420], ['잠실', -782, -1334], ['서울역', 322, -138], ['명동', -46, -130], ['홍대', 598, 46], ['상암', 920, 100], ['창덕궁', -460, 650], ['반포', 138, -1010], ['코엑스', -414, -1290], ['관악산', 100, -2060]
];
const FIXS = { '0,6': 'plaza', '1,-2': 'gate', '-6,2': 'ddp', '-6,3': 'gate', '-5,2': 'plaza', '5,-10': 'gold', '8,-10': 'dome', '6,-11': 'park', '7,-10': 'park', '-9,-15': 'sky', '-8,-15': 'lake', '-2,7': 'hanok', '-2,8': 'hanok', '-3,7': 'hanok', '-3,8': 'hanok', '-4,8': 'hanok', '-4,7': 'low', '2,7': 'low', '2,8': 'low', '-1,-3': 'low', '0,-3': 'low', '1,-3': 'low', '2,-3': 'low' };
export function sz(bx, bz) { // 정해진 칸만 돌려준다
  { const k = CELL[bx + ',' + bz] || bigAt(bx, bz); if (k) return k; }
  if (bz >= 9 || bz <= -20) return 'mount';
  if (bz >= RIV[0] && bz <= RIV[1] && !(bx >= ISLE.x0 && bx <= ISLE.x1 && bz >= ISLE.z0 && bz <= ISLE.z1)) return 'river';
  if (bx >= -1 && bx <= 2 && bz >= -7 && bz <= -4) return 'mount';
  if (bx >= -1 && bx <= 1 && (bz === 7 || bz === 8)) return 'palace';
  return FIXS[bx + ',' + bz] || null;
}
const NR = { river: 1, mount: 2, palace: 3, ...Object.fromEntries(Object.keys(BIG).map((k, i) => [k, i + 4])) }, nr = (x, z) => NR[sz(x, z)] || 0;
export const isBridge = k => ((k % 3) + 3) % 3 === 1;
// 도로 구간이 있는지. ax 0: 남북길 x=k*P의 j칸, ax 1: 동서길 z=k*P의 j칸. 0 없음 1 길 2 다리
export function road(ax, k, j) {
  if (ax && k * P === STREAM.z && j >= STREAM.a && j <= STREAM.b) return 0; // 청계천
  const a = ax ? nr(j, k - 1) : nr(k - 1, j), b = ax ? nr(j, k) : nr(k, j); if (!a || !b) return 1; if (a === 1 && b === 1 && !ax && isBridge(k)) return 2; return a !== b && (a > 3 || b > 3) && !(a === 1 || b === 1) ? 1 : 0;
}
export const water = (x, z) => { const bx = Math.floor(x / P), bz = Math.floor(z / P); if (bz < RIV[0] || bz > RIV[1] || sz(bx, bz) !== 'river') return false; const k = Math.round(x / P); if (isBridge(k) && Math.abs(x - k * P) < 12.5) return false; const m = x - bx * P, n = z - bz * P; if (nr(bx, bz - 1) !== 1 && n < 12 || nr(bx, bz + 1) !== 1 && n > P - 12 || nr(bx - 1, bz) !== 1 && m < 12 || nr(bx + 1, bz) !== 1 && m > P - 12) return false; return true; };

// 강물은 길보다 9m 아래에 있다. 다리 밑은 비어 있고, 강둑 아래로 산책로가 이어진다
export const WL = -9, LEDGE = 3.6;
export const pit = (x, z) => { if (z <= -1092 || z >= -748) return false; return !(x >= 448 && x <= 840 && z >= -1024 && z <= -816); };
export const gnd = (x, z, y) => y !== undefined && under(x, z, y) || (pit(x, z) ? WL : hgt(x, z)); // y를 주면 지하역까지 본다
export const BANK = [[1, -748, -1, -2208, 2208], [1, -1092, 1, -2208, 2208], [1, -816, 1, 448, 840], [1, -1024, -1, 448, 840], [0, 448, -1, -1024, -816], [0, 840, 1, -1024, -816]]; // [가로인지, 자리, 물 쪽, 처음, 끝]
const h2 = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const nz = (x, z) => { const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, rd = (x, z) => 1 - Math.abs(2 * nz(x, z) - 1), gs = (x, z, a, b) => Math.exp(-(x * x) / (a * a) - (z * z) / (b * b));
const N0 = 9 * P, S0 = -19 * P;
export function hgt(x, z) { // 땅 높이
  if (z > N0) {
    const e = ss(N0 + 10, N0 + 130, z), r = rd(x * .009 + 3, z * .009) * .6 + rd(x * .021, z * .021 + 9) * .4;
    const pk = Math.max(250 * Math.pow(gs(x + 290, z - 1330, 120, 95), .7), 210 * Math.pow(gs(x + 120, z - 1370, 90, 80), .7)) + 168 * Math.pow(gs(x - 46, z - 1025, 175, 125), .85) + 118 * gs(x + 290, z - 1080, 170, 130) + 135 * gs(x - 420, z - 1090, 190, 140), bg = 70 + 130 * ss(1000, 1300, z);
    const fl = 1 - (1 - ss(40, 66, Math.abs(x - 46))) * (1 - ss(48, 88, z - N0)); // 청와대 터는 평평하게
    return fl * e * (Math.max(pk, bg * (.35 + .65 * nz(x * .004 + 7, z * .004))) * (.58 + .62 * r) + 5 * nz(x * .07, z * .07));
  }
  if (z < S0) { const e = ss(S0 - 10, S0 - 140, z), r = rd(x * .009 + 13, z * .009) * .6 + rd(x * .021, z * .021 + 19) * .4, pk = 230 * gs(x - 100, z + 2060, 170, 130); return e * (Math.max(pk, (70 + 90 * ss(-1900, -2300, z)) * (.35 + .65 * nz(x * .004, z * .004))) * (.70 + .45 * r) + 5 * nz(x * .07, z * .07)); }
  if (x > -92 && x < 276 && z > -644 && z < -276) {
    const ed = Math.min(x + 92, 276 - x, z + 644, -276 - z), m = ss(12, 78, ed); if (!m) return 0; const dx = x - NAM.x, dz = z - NAM.z, r = Math.hypot(dx, dz);
    let h = m * (102 * gs(dx, dz, 132, 122) * (.88 + .20 * nz(x * .022, z * .022)) + 24 * gs(dx + 75, dz - 30, 45, 45) + 4 * nz(x * .06, z * .06)); const T = 104; return h + (T - h) * (1 - ss(15, 34, r));
  }
  return 0;
}
export const hn = (x, z) => { const a = hgt(x - .8, z) - hgt(x + .8, z), b = hgt(x, z - .8) - hgt(x, z + .8), l = Math.hypot(a, 1.6, b); return [a / l, 1.6 / l, b / l]; };
export const hilly = (x0, z0, x1, z1) => z1 > N0 || z0 < S0 || (x1 > -92 && x0 < 276 && z1 > -644 && z0 < -276);
export const rnd2 = h2;
// 남산 산책로 등불: 아래에서 위로 도는 나선
export const TRAIL = Array.from({ length: 74 }, (_, i) => { const t = i / 73, a = t * 13.2 + .6, r = 138 - 116 * t, x = NAM.x + Math.cos(a) * r * 1.06, z = NAM.z + Math.sin(a) * r; return [x, hgt(x, z), z]; });

// 큰 건물의 부딪힘 상자 [x0,y0,z0,x1,y1,z1]
const c = (x, z, w, y0, y1, d = w) => [x - w / 2, y0, z - d / 2, x + w / 2, y1, z + d / 2], nt = 104;
// 잠실 타워: 전망대 바닥, 옥상, 높이에 따른 반 폭과 모서리 둥글기
export const DKY = 480, TOP = { x: -782, z: -1334, y: 503, w: 11, d: 14 };
export const THW = y => y < DKY ? 30.7 - 13.0 * Math.pow(Math.max(0, y - 11) / (DKY - 11), 1.25) : y < DKY + 7 ? 17.7 : y < TOP.y ? 17.7 - 1.5 * (y - DKY - 7) / (TOP.y - DKY - 7) : 16.2 - 6.6 * Math.pow((y - TOP.y) / 52, 1.5);
export const TRR = y => y < DKY ? 1.6 + 6.4 * (1 - Math.max(0, y - 11) / (DKY - 11)) : y < DKY + 7 ? 1.4 : 1.4 + 1.6 * Math.min(1, (y - DKY - 7) / (TOP.y - DKY - 7));
// 들어갈 수 있는 실내: 가운데, 반쪽 크기, 바닥 높이, 천장 높이
export const ROOM = {
  lobby: { x: -782, z: -1334, w: 29.6, d: 29.6, y: 0, h: 11 }, deck: { x: -782, z: -1334, w: 16.7, d: 16.7, y: DKY, h: 7 },
  pod: { x: NAM.x, z: NAM.z, w: 10.8, d: 10.8, y: nt + 66, h: 4.8 }, hall: { x: 46, z: 752, w: 10.8, d: 6.8, y: 2.4, h: 6.5 }, aqua: { x: 506, z: -874, w: 19.8, d: 11.2, y: 0, h: 8 }, den: { x: 782, z: -692, w: 22, d: 28, y: 0, h: 20 },
  ...Object.fromEntries(Object.entries(INS).map(([k, i]) => [k, { x: i.r[0], z: i.r[2], w: i.r[3], d: i.r[5], y: i.r[1], h: Math.max(i.r[4], ...i.c.map(q => q[1] + q[4] - i.r[1])), ins: 1 }]))
};
export const LAKE = { x: -690, z: -1334, r: 25 }, LAKE2 = { x: -690, z: -1242, r: 30 };
// 한 면씩 만드는 벽. gaps: {'x+': [가운데, 반폭, 높이]}
const wall2 = (r, t, gaps) => { const { x, z, w, d, y, h } = r, L = []; for (const k of ['x+', 'x-', 'z+', 'z-']) { const X = k[0] === 'x', s = k[1] === '+' ? 1 : -1, a = X ? (s > 0 ? x + w : x - w - t) : (s > 0 ? z + d : z - d - t), lo = X ? z - d - t : x - w - t, hi = X ? z + d + t : x + w + t, put = (p, q, y0, y1) => L.push(X ? [a, y0, p, a + t, y1, q] : [p, y0, a, q, y1, a + t]), g = gaps[k]; if (!g) put(lo, hi, y, y + h); else { put(lo, g[0] - g[1], y, y + h); put(g[0] + g[1], hi, y, y + h); put(g[0] - g[1], g[0] + g[1], y + g[2], y + h); } } return L; };
const wall = (r, t = .6, gap) => { const { x, z, w, d, y, h } = r, L = []; for (const s of [-1, 1]) { const zz = s > 0 ? [z + d, z + d + t] : [z - d - t, z - d], xx = s > 0 ? [x + w, x + w + t] : [x - w - t, x - w]; if (gap) { L.push([x - w - t, y, zz[0], x - gap, y + h, zz[1]], [x + gap, y, zz[0], x + w + t, y + h, zz[1]], [x - gap, y + 4.2, zz[0], x + gap, y + h, zz[1]], [xx[0], y, z - d - t, xx[1], y + h, z - gap], [xx[0], y, z + gap, xx[1], y + h, z + d + t], [xx[0], y + 4.2, z - gap, xx[1], y + h, z + gap]); } else L.push([x - w - t, y, zz[0], x + w + t, y + h, zz[1]], [xx[0], y, z - d - t, xx[1], y + h, z + d + t]); } return L; };
const podWall = Array.from({ length: 32 }, (_, i) => i).filter(i => i !== 8 && i !== 24).map(i => { const a = i / 32 * 6.283; return c(NAM.x + Math.sin(a) * 12.7, NAM.z + Math.cos(a) * 12.7, 3, nt + 66, nt + 70.8); });
// 엘리베이터: 유리 통로가 건물 바깥을 타고 올라간다. br: 건물까지 이어지는 다리 [방향, 길이]
export const LIFT = [
  { x: -749, z: -1334, y0: 0, y1: DKY, n: '전망대', br: 14.6, T: 11 }, { x: -749, z: -1347.5, y0: DKY, y1: TOP.y, n: '옥상', br: 15.2, T: 6, low: 1 }, { x: NAM.x + 14.4, z: NAM.z, y0: 104, y1: nt + 66, n: '전망대', br: 2.4, T: 6 },
  { x: -199, z: 517, y0: 0, y1: 94.4, n: '하늘 라운지', br: 3.4, T: 6 }
];
// 벽에 뚫린 문. [가운데 x, 바닥 y, 가운데 z, 반폭 x, 높이, 반폭 z], ax: 문이 열리는 방향
export const GATE = [
  { x: -764.7, y: DKY, z: -1334, hx: 1.7, h: 2.9, hz: 1.4, ax: 'z', k: 'glass' }, { x: -764.7, y: DKY, z: -1347.5, hx: 1.7, h: 2.9, hz: 1.4, ax: 'z', k: 'glass' }, { x: -782, y: DKY, z: -1316.7, hx: 1.6, h: 3.2, hz: 1.7, ax: 'x', k: 'open' },
  { x: NAM.x + 11.5, y: nt + 66, z: NAM.z, hx: 1.6, h: 2.8, hz: 1.3, ax: 'z', k: 'glass' }, { x: NAM.x - 11.5, y: nt + 66, z: NAM.z, hx: 1.6, h: 3.0, hz: 1.5, ax: 'z', k: 'open' },
  { x: 46, y: 2.4, z: 744.7, hx: 1.6, h: 3.4, hz: .9, ax: 'x', k: 'wood' }, { x: 506, y: 0, z: -861.6, hx: 1.7, h: 2.9, hz: 1.8, ax: 'x', k: 'glass' },
  ...Object.entries(INS).flatMap(([k, i]) => i.g.map(g => ({ x: g[0], y: g[1], z: g[2], hx: g[3], h: g[4], hz: g[5], ax: k === 'jtop' ? 'z' : 'x', k: g[6] })))
];
const bridge = LIFT.flatMap(q => { const x1 = q.x - 1.35, L = [], g = (...a) => L.push([...a, 1]), span = (y, x0) => { L.push([x0, y - .4, q.z - 1.5, x1 + .05, y, q.z + 1.5]); g(x0 + 1.4, y, q.z - 1.62, x1, y + 1.2, q.z - 1.5); g(x0 + 1.4, y, q.z + 1.5, x1, y + 1.2, q.z + 1.62); }; span(q.y1, q.x - q.br - 1.4); if (q.low) span(q.y0, q.x - 16.2); const a = q.low ? q.y0 : q.y0 + .01; g(q.x + 1.35, q.low ? q.y0 : a + 2.7, q.z - 1.5, q.x + 1.5, q.y1 + 3, q.z + 1.5); for (const e of [-1, 1]) g(q.x - 1.5, q.y0, q.z + e * 1.425 - .075, q.x + 1.5, q.y1 + 3, q.z + e * 1.425 + .075); g(q.x - 1.5, q.low ? a + 2.7 : q.y0, q.z - 1.5, q.x - 1.35, q.y1, q.z + 1.5); return L; });
export const SOL = [
  ...bridge, c(-770.5, -1320.4, 2.0, DKY, DKY + .82, .8), c(-770.5, -1319.8, 2.5, DKY, DKY + 2.2, .12),
  c(NAM.x, NAM.z, 5, nt + 66, nt + 70.8), ...podWall,
  // 금빛 탑(여의도), 돔(여의도), 잠실 높은 탑
  ...wall2(ROOM.aqua, 2.4, { 'z+': [506, 1.4, 2.8] }), c(506, -883.2, 40, 0, 8, 4.6), ...[-13.5, -4.5, 4.5, 13.5].map(q => c(506 + q, -868.6, 2.2, 0, 8)),
  ...wall(ROOM.lobby, .5, 5), c(-782, -1334, 14, 0, 11), ...wall2(ROOM.deck, .6, { 'x+': [-1334, 14.7, 2.8], 'z+': [-782, 1.5, 3.1], 'z-': [-782, 5, 3.5] }), [-787.2, DKY - .4, -1356.0, -776.8, DKY, -1350.6], [-787.4, DKY, -1356.2, -776.6, DKY + 3.5, -1355.9, 1], [-787.4, DKY, -1356, -787.1, DKY + 3.5, -1350.6, 1], [-776.9, DKY, -1356, -776.6, DKY + 3.5, -1350.6, 1], [-787.4, DKY + 3.5, -1356.2, -776.6, DKY + 3.8, -1350.6], [-765.3, DKY, -1346.3, -764.7, DKY + 7, -1335.2], [-765.3, DKY, -1332.8, -764.7, DKY + 7, -1319.2], c(-782, -1334, 9, DKY, DKY + 7),
  // 은빛 곡선 건물(동대문)
  // 경복궁
  c(36.95, 662, 12.9, 0, 9, 12), c(55.05, 662, 12.9, 0, 9, 12), c(46, 662, 5.4, 6, 9, 12), c(46, 662, 27, 12.5, 16, 10), c(46, 662, 18, 18, 23, 6), c(46, 752, 38, 0, 1.2, 31), c(46, 752, 31, 1.2, 2.4, 24), ...wall2(ROOM.hall, .5, { 'z-': [46, 1.5, 3.3] }), c(46, 756.4, 5.6, 2.4, 3.42, 4.4), ...[-6.6, -2.6, 2.6, 6.6].flatMap(q => [-3.6, 3.6].map(e => c(46 + q, 752 + e, .7, 2.4, 9))), c(46, 752, 23, 8.9, 9, 15), c(46, 752, 30, 9, 12.5, 21), c(46, 752, 17, 12.5, 20, 10), c(136, 778, 34, 5, 11, 26), c(136, 778, 22, 11, 14.5, 14),
  ...carve([...SITE.flatMap(s => s.s), ...[[138, -138], [-506, 322]].flatMap(([x, z]) => [c(x, z, 31, 0, 9, 12), c(x, z, 27, 12.5, 16, 10), c(x, z, 18, 18, 23, 6)])]), ...FURN
];
