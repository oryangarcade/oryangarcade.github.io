// 도시 생성과 충돌. 화면과 무관해서 node에서도 돌아간다.
// 도로 중심선은 x = k*P, z = k*P. 블록 (bx,bz)는 그 사이의 칸.
export const P = 92, HALF = 12; // 블록 간격, 도로 중심에서 건물 벽까지
export const BRIDGE = { x0: -12, x1: 12, y0: 72, y1: 76, z0: 30, z1: 38 };

export const LAND = { bx: 1, bz: 5, y: 178 };

// 블록 종류. 도심 말고도 공원, 광장, 한옥, 공사장, 강, 저층 동네가 섞인다
export const TYPE = { city: 0, park: 1, plaza: 2, hanok: 3, site: 4, river: 5, low: 6 }, RAIL = -2, RIVER = -2;
const KEEP = new Set(['0,0', '-1,0', '-1,1', '0,2', '-1,3', '1,2', '1,1', '1,3', '-1,4', '2,3', '1,4', '-1,5', '0,4', '1,5', '-1,2']); // 스토리가 옥상을 쓰는 블록
const FIX = { '0,1': 'plaza', '0,3': 'park', '-2,2': 'hanok', '2,1': 'site', '2,2': 'low', '-2,1': 'low', '-2,3': 'low', '-2,4': 'low', '3,2': 'low', '3,3': 'low', '2,5': 'park', '0,-1': 'low', '1,-1': 'park', '-1,-1': 'low', '0,6': 'plaza', '2,4': 'low' };
export function zone(bx, bz) {
  if (bz === RIVER) return 'river'; const k = bx + ',' + bz; if (FIX[k]) return FIX[k]; if (KEEP.has(k)) return 'city';
  const q = rng(bx, bz, 41)(), n = rng(Math.floor(bx / 2), Math.floor(bz / 2), 42)(); return q < .07 ? 'park' : q < .10 ? 'plaza' : q < .125 ? 'hanok' : q < .16 ? 'site' : n < .33 ? 'low' : 'city';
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

const cache = new Map();
export function block(bx, bz) {
  const key = bx + ',' + bz; let b = cache.get(key); if (b) return b;
  if (cache.size > 900) cache.clear();
  b = gen(bx, bz); cache.set(key, b); return b;
}

function gen(bx, bz) {
  const r = rng(bx, bz), boxes = [], tanks = [], masts = [], items = [], trees = [], spots = [], zn = zone(bx, bz), out = { boxes, tanks, masts, items, trees, spots, bx, bz, type: TYPE[zn] };
  const X0 = bx * P + HALF, Z0 = bz * P + HALF, S = P - HALF * 2;
  const tall = 42 + 95 * Math.pow(noise(bx * .37 + 40, bz * .37 + 40), 1.25);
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
  if (bx === LAND.bx && bz === LAND.bz) { // 랜드마크: 까마귀 첨탑
    const m = (d, y0, y1, st, cr) => add(X0 + d, y0, Z0 + d, X0 + S - d, y1, Z0 + S - d, 0, st, cr); m(0, 0, 34, 2, 1); m(8, 34, 112, 1, 1); m(15, 112, LAND.y, 3, 1);
    for (const a of [0, 1]) for (const b of [0, 1]) { const x = a ? X0 + S - 18.5 : X0 + 15, z = b ? Z0 + S - 18.5 : Z0 + 15; add(x, LAND.y, z, x + 3.5, LAND.y + 17, z + 3.5, 0, 1, 1); masts.push({ x: x + 1.75, y: LAND.y + 17, z: z + 1.75, h: 9 }); }
    return out;
  }
  const CX = X0 + S / 2, CZ = Z0 + S / 2, it = (t, x, y, z, ry = 0, s = 1, v = 0) => items.push({ t, x, y, z, ry, s, v }), solid = (x0, y0, z0, x1, y1, z1) => add(x0, y0, z0, x1, y1, z1, 5, 0), PI = Math.PI;
  if (bx === RAIL) { // 고가철도
    const X = bx * P; solid(X - 4.4, 13, bz * P, X + 4.4, 14.4, bz * P + P); for (let i = 0; i < 4; i++) it('deck', X, 0, bz * P + 11.5 + i * 23);
  }
  if (zn === 'river') { it('boat', X0 + 18 + r() * 30, 0, CZ + (r() - .5) * 34, r() < .5 ? PI / 2 : -PI / 2); for (const z of [Z0 + .4, Z0 + S - .4]) for (let i = 0; i < 4; i++) it('rail', X0 + 8.5 + i * 17, 0, z); for (let i = 0; i < 5; i++) { const z = r() < .5 ? Z0 - 1.6 : Z0 + S + 1.6; spots.push({ x: X0 + 6 + r() * (S - 12), z, ry: z < CZ ? 0 : PI, pose: r() < .4 ? 1 : 0 }); } return out; }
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
  if (zn === 'site') { // 공사장: 뼈대 건물과 타워크레인
    const fx = X0 + 24, fz = Z0 + 24, n = 7 + (r() * 4 | 0); for (let f = 1; f <= n; f++) add(fx - 16, f * 4.2 - .4, fz - 16, fx + 16, f * 4.2, fz + 16, 4, 0); for (const a of [-14.5, 0, 14.5]) for (const b of [-14.5, 0, 14.5]) add(fx + a - .5, 0, fz + b - .5, fx + a + .5, n * 4.2 + (r() < .5 ? 2.2 : 0), fz + b + .5, 4, 0);
    const cx = X0 + 52, cz = Z0 + 52, h = n * 4.2 + 26; it('crane', cx, 0, cz, 0, 1, h); solid(cx - 1, 0, cz - 1, cx + 1, h, cz + 1); solid(cx - 46, h, cz - .8, cx + 14, h + 1.7, cz + .8); masts.push({ x: cx, y: h + 1, z: cz, h: 9 });
    for (let i = 0; i < 5; i++) { const x = X0 + 48 + r() * 12, z = Z0 + 6 + i * 6; it('container', x, 0, z, 0, 1, i); solid(x - 3.05, 0, z - 1.25, x + 3.05, 2.6, z + 1.25); } for (let i = 0; i < 3; i++) it('flood', X0 + 8 + i * 25, 0, Z0 + 62, PI); for (let i = 0; i < 5; i++) spots.push({ x: X0 + 40 + r() * 20, z: Z0 + 40 + r() * 8, ry: r() * 6, pose: 5, hat: 1 });
    for (let i = 0; i < 4; i++) for (const [x, z, q] of [[X0 + 8.5 + i * 17, Z0 + .3, 0], [X0 + 8.5 + i * 17, Z0 + S - .3, 0], [X0 + .3, Z0 + 8.5 + i * 17, 1], [X0 + S - .3, Z0 + 8.5 + i * 17, 1]]) if (!(i === 1 && z > CZ && !q)) it('fence', x, 0, z, q ? PI / 2 : 0); return out;
  }
  if (zn === 'low') { // 저층 동네: 골목, 초록 옥상, 물탱크
    const n = 3, g = 3.6, w = (S - g * (n - 1)) / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = X0 + i * (w + g), z = Z0 + j * (w + g), hh = 7.5 + (r() * 5 | 0) * 3.05, o = add(x + r() * 1.2, 0, z + r() * 1.2, x + w - r() * 1.2, hh, z + w - r() * 1.2, 0, 4 + r() * 2 | 0);
      const hx = o.x0 + 1.6, hz = o.z0 + 1.6; add(hx, hh, hz, hx + 4.4, hh + 2.7, hz + 3.6, 1, 1); if (r() < .7) it('jar', o.x1 - 2.6, hh, o.z0 + 2.4, r() * 6); if (r() < .55) it('tank2', o.x1 - 2.4, hh, o.z1 - 2.6, 0, 1, r() * 2 | 0); if (r() < .4) it('plants', o.x0 + 3.4, hh, o.z1 - 2, 0); if (r() < .35) it('laundry', (o.x0 + o.x1) / 2 + 2, hh, (o.z0 + o.z1) / 2, r() * 3); if (r() < .3) spots.push({ x: (o.x0 + o.x1) / 2, y: hh, z: o.z1 - 1.6, ry: 0, pose: r() < .5 ? 1 : 5 }); }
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

const near = [];
export function boxesIn(x0, z0, x1, z1) {
  near.length = 0;
  for (let i = Math.floor((x0 - 13) / P), a = Math.floor((x1 + 13) / P); i <= a; i++)
    for (let j = Math.floor(z0 / P), b = Math.floor(z1 / P); j <= b; j++)
      for (const o of block(i, j).boxes) if (o.x1 > x0 && o.x0 < x1 && o.z1 > z0 && o.z0 < z1) near.push(o);
  return near;
}

// 광선: 맞으면 {t,x,y,z,nx,ny,nz,box}
export function ray(ox, oy, oz, dx, dy, dz, max) {
  const ex = ox + dx * max, ez = oz + dz * max;
  const L = boxesIn(Math.min(ox, ex), Math.min(oz, ez), Math.max(ox, ex), Math.max(oz, ez));
  let best = max, B = null, ax = 0;
  const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
  for (const o of L) {
    let a = (o.x0 - ox) * ix, b = (o.x1 - ox) * ix, lo = Math.min(a, b), hi = Math.max(a, b), ex = 0;
    a = (o.y0 - oy) * iy; b = (o.y1 - oy) * iy; let m = Math.min(a, b); if (m > lo) { lo = m; ex = 1; } hi = Math.min(hi, Math.max(a, b));
    a = (o.z0 - oz) * iz; b = (o.z1 - oz) * iz; m = Math.min(a, b); if (m > lo) { lo = m; ex = 2; } hi = Math.min(hi, Math.max(a, b));
    if (hi >= lo && lo > 0 && lo < best) { best = lo; B = o; ax = ex; }
  }
  if (dy < 0) { const t = -oy / dy; if (t > 0 && t < best) return { t, x: ox + dx * t, y: 0, z: oz + dz * t, nx: 0, ny: 1, nz: 0, box: null }; }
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
