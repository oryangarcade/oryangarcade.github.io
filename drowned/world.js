// ===== 지형 생성과 충돌 =====
function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const hex = h => { h = h.slice(1); if (h.length < 6) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); };
const zoneAt = row => row < 62 ? 0 : row < 137 ? 1 : row < 212 ? 2 : 3;
function zcol(key, row) {                       // 구역 경계에서 색을 부드럽게 섞는다
  const z = zoneAt(row), a = ZONES[z], b = ZONES[z + 1], p = ZONES[z - 1];
  if (b && row > b.row - 5) return mix(a[key], b[key], (row - b.row + 5) / 10);
  if (p && row < a.row + 5) return mix(p[key], a[key], .5 + (row - a.row) / 10);
  return a[key];
}
class World {
  constructor(seed, extra = 0) {
    this.extra = extra;
    const R = this.R = rng(seed), N = (W + 1) * (H + 1), s = new Uint8Array(N), id = (x, y) => y * (W + 1) + x;
    this.id = id; 
    const perm = Array.from({ length: 4096 }, R), h = (x, y) => perm[(x * 73 + y * 1511) & 4095];
    const noise = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h(X, Y), h(X + 1, Y), u), lerp(h(X, Y + 1), h(X + 1, Y + 1), u), v); };
    for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
      const edge = 3 + noise(9, y / 6) * 5, side = x < edge || x > W - edge;
      const n = noise(x / 7, y / 4.5) * .7 + noise(x / 3 + 50, y / 2.6) * .3;
      s[id(x, y)] = side || y > H - 4 || (y > 13 && n > .53) || (y > 8 && y <= 13 && n > .68) ? 1 : 0;
    }
    const carve = (cx, cy, rx, ry) => { for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(H - 3, cy + ry); y++) for (let x = Math.max(3, Math.floor(cx - rx)); x <= Math.min(W - 3, cx + rx); x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) s[id(x, y)] = 0; };
    const path = (o, c, a) => y => clamp(c + (noise(o, y / 17) - .5) * a, 9, W - 9);
    const main = path(200, W / 2, 58), alt = path(431, W * .24, 52), alt2 = path(677, W * .76, 52);
    for (const [p, r0] of [[main, 2.9], [alt, 2.3], [alt2, 2.3]]) { let last = p(5); for (let y = 5; y < ARENA; y++) { const x = p(y); const ns = Math.ceil(Math.abs(x - last) / 1.5) + 2; for (let k = 0; k <= ns; k++) carve(lerp(last, x, k / ns), y, r0 + noise(77, y / 5) * 1.6, r0); last = x; } }
    this.relays = RELAYS.map((y, i) => { const x = clamp(main(y), 14, W - 14); carve(x, y, 11, 5.4); return { x: x * T, y: y * T, i, used: false, spin: 0 }; });
    carve(W / 2, ARENA, 26, 13); this.lairs = [[alt, 50], [alt2, 122], [alt, 196]].map(([f, y]) => { const x = clamp(f(y), 17, W - 17); carve(x, y, 11.5, 6.5); return { x: x * T, y: y * T }; });
    // 닿을 수 없는 빈 공간은 메운다
    const seen = new Uint8Array(N), q = [id(W / 2, 2)]; seen[q[0]] = 1;
    while (q.length) { const c = q.pop(), x = c % (W + 1), y = c / (W + 1) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X > W || Y > H) continue; const k = id(X, Y); if (!seen[k] && !s[k]) { seen[k] = 1; q.push(k); } } }
    for (let i = 0; i < N; i++) if (!seen[i]) s[i] = 1;
    // 부호 있는 거리장
    const dist = v => { const d = new Float32Array(N).fill(99); for (let i = 0; i < N; i++) if (s[i] === v) d[i] = 0;
      const rel = (i, x, y, a, b, c) => { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X <= W && Y <= H) { const t = d[id(X, Y)] + c; if (t < d[i]) d[i] = t; } };
      for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) { const i = id(x, y); rel(i, x, y, -1, 0, 1); rel(i, x, y, 0, -1, 1); rel(i, x, y, -1, -1, 1.41); rel(i, x, y, 1, -1, 1.41); }
      for (let y = H; y >= 0; y--) for (let x = W; x >= 0; x--) { const i = id(x, y); rel(i, x, y, 1, 0, 1); rel(i, x, y, 0, 1, 1); rel(i, x, y, 1, 1, 1.41); rel(i, x, y, -1, 1, 1.41); }
      return d; };
    const dO = dist(0), dS = dist(1), raw = new Float32Array(N), F = this.F = new Float32Array(N);
    for (let i = 0; i < N; i++) raw[i] = s[i] ? dO[i] - .5 : .5 - dS[i];
    for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) { let a = 0, n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X > W || Y > H) continue; const w = i || j ? 1 : 2; a += raw[id(X, Y)] * w; n += w; } F[id(x, y)] = a / n; }
    // 4배 촘촘한 거리장: 부드러운 보간 + 바위 울퉁불퉁함. 충돌과 그림이 같은 값을 쓴다
    const HW = this.HW = W * 4 + 1, HH = H * 4 + 1, HF = this.HF = new Float32Array(HW * HH), cr = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))), at = (x, y) => F[id(clamp(x, 0, W), clamp(y, 0, H))];
    for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) { const X = x >> 2, Y = y >> 2, u = (x & 3) / 4, v = (y & 3) / 4, r = []; for (let j = -1; j < 3; j++) r.push(cr(at(X - 1, Y + j), at(X, Y + j), at(X + 1, Y + j), at(X + 2, Y + j), u)); HF[y * HW + x] = (cr(...r, v) + (noise(x / 5 + 90, y / 5) - .5) * .5 + (noise(x / 2.2 + 30, y / 2.2 + 70) - .5) * .22) * T; }
    this.decor = []; this.populate();
  }
  f(px, py) {                                    // 양수면 바위 속, 단위는 px
    let x = clamp(px / 10, 0, W * 4 - .001), y = clamp(py / 10, 0, H * 4 - .001); const X = x | 0, Y = y | 0, i = Y * this.HW + X, F = this.HF; x -= X; y -= Y;
    const a = F[i] + (F[i + 1] - F[i]) * x, b = F[i + this.HW] + (F[i + this.HW + 1] - F[i + this.HW]) * x; return a + (b - a) * y;
  }
  grad(x, y) { const gx = this.f(x + 8, y) - this.f(x - 8, y), gy = this.f(x, y + 8) - this.f(x, y - 8), l = Math.hypot(gx, gy) || 1; return [gx / l, gy / l]; }
  collide(o, r) { let hit = 0; for (let k = 0; k < 3; k++) { const p = this.f(o.x, o.y) + r; if (p <= 0) break; const [gx, gy] = this.grad(o.x, o.y); o.x -= gx * p; o.y -= gy * p; const v = o.vx * gx + o.vy * gy; if (v > 0) { hit = Math.max(hit, v); o.vx -= gx * v; o.vy -= gy * v; } } return hit; }
  open(r0, r1, clear = 30, near) { for (let k = 0; k < 300; k++) { const x = (4 + this.R() * (W - 8)) * T, y = lerp(r0, r1, this.R()) * T; if (this.f(x, y) < -clear && (!near || near(x, y))) return { x, y }; } return null; }
  wall(r0, r1) { for (let k = 0; k < 80; k++) { const p = this.open(r0, r1, 20); if (!p) return null; const a = this.R() * TAU; for (let d = 0; d < 260; d += 6) { const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; if (this.f(x, y) > -2) { const [gx, gy] = this.grad(x, y); return { x, y, nx: -gx, ny: -gy }; } } } return null; }
  populate() {
    const R = this.R; this.chests = []; this.ores = []; this.vents = [];
    const span = [[10, 58], [68, 132], [143, 207], [218, 270]], far = L => (x, y) => L.every(c => Math.hypot(c.x - x, c.y - y) > 420) && [...this.relays, ...this.lairs].every(c => Math.hypot(c.x - x, c.y - y) > 380);
    span.forEach(([a, b], z) => {
      const nc = 5 + (this.extra || 0); for (let i = 0; i < nc; i++) { const p = this.open(a + (b - a) * i / nc, a + (b - a) * (i + 1) / nc, 26, far(this.chests)); if (p) this.chests.push({ ...p, t: R() * 9, z }); }
      for (let i = 0; i < 8; i++) { const p = this.wall(a, b); if (p) this.vents.push({ ...p, z, full: 1, t: R() * 9 }); }
      for (let i = 0; i < 14; i++) { const p = this.wall(a, b); if (p) this.ores.push({ ...p, z, r: 20, hp: [22, 90, 340, 1100][z], max: [22, 90, 340, 1100][z], v: [25, 60, 150, 380][z], s: R() * 99 | 0, flash: 0 }); }
      for (let i = 0; i < 360; i++) { const p = this.wall(a - 4, b + 5); if (p) { const up = p.ny < -.3; this.decor.push({ ...p, z, k: up ? R() * 3.4 | 0 : p.ny > .3 && R() < .5 ? 3 : R() * 4 | 0, s: .7 + R() * .75, t: R() * 9, c: R() < .5 ? 'line' : 'alt' }); } }
    });
    this.decor.sort((a, b) => a.y - b.y);
  }
}
