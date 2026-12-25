// 갈고리로 달아나는 상대: 길 한가운데 하늘을 따라 흔들리며 간다. 화면과 무관하다.
import { P as G, RAIL, RIVER } from './city.js';
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, W = 70, YC = 35, YA = 12;
export class Runner {
  constructor(bx, bz, need = 3, px = 0, pz = 0) {
    this.car = 1; this.runner = 1; this.need = need; this.p = { x: 0, y: 40, z: 0 }; this.v = { x: 0, y: 0, z: 0 }; this.s = 0; this.sp = 26; this.hits = 0; this.lock = 1.2; this.lost = 0; this.dead = false; this.far = 48; this.cone = .34; this.pts = []; this.node = [bx, bz]; this.dir = [0, 1]; this.home = [bx, bz]; this.n = -1; this.ev = [];
    this.st = 'air'; this.t = 9; this.air = 9; this.roll = 0; this.perch = 0; this.launched = 0; this.A = null; this.inv = 0; this.ext(); this.ext(); this.step(0, { x: px, y: 40, z: pz });
  }
  get speed() { return hyp(this.v.x, this.v.y, this.v.z); }
  aim() { return { x: this.p.x + this.v.x * .03, y: this.p.y + this.v.y * .03, z: this.p.z + this.v.z * .03 }; }
  ext() { // 교차로를 하나씩 이어 붙인다. 모퉁이는 크게 돈다
    const R = 24, [nx, nz] = this.node, [dx, dz] = this.dir, first = !this.pts.length; for (let k = first ? 0 : R; k <= G - R; k++) this.pts.push([nx * G + dx * k, nz * G + dz * k]);
    this.node = [nx + dx, nz + dz]; const [a, b] = this.node, ok = [[dx, dz], [dz, dx], [-dz, -dx]].filter(q => { const x = a + q[0], z = b + q[1]; return x !== RAIL && x > RAIL && Math.abs(x - this.home[0]) < 4 && Math.abs(z - this.home[1]) < 4 && z > RIVER + 1; }); const d = ok[Math.random() * ok.length | 0] || [-dx, -dz];
    for (let k = 1; k < R * 1.6; k++) { const t = k / (R * 1.6), u = -R * (1 - t) * (1 - t), w = R * t * t; this.pts.push([a * G + dx * u + d[0] * w, b * G + dz * u + d[1] * w]); } this.dir = d;
  }
  at(s) { const i = Math.floor(s), f = s - i, a = this.pts[i], b = this.pts[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
  step(dt, q) {
    const p = this.p, d = hyp(q.x - p.x, q.y - p.y, q.z - p.z); this.d = d; this.lock -= dt; this.t += dt; this.air += dt; const want = this.lock > 0 ? 42 : d < 14 ? 34 + this.hits * 1.5 : d < 40 ? 28 + this.hits : d < 85 ? 21 : 13;
    this.sp += (want - this.sp) * Math.min(1, dt * 1.4); this.s += this.sp * dt; while (this.s > this.pts.length - 90) this.ext(); if (this.s > 400) { const c = Math.floor(this.s / W) * W - W; if (c > 0) { this.pts.splice(0, c); this.s -= c; this.n -= c / W; } }
    const ph = this.s / W, n = Math.floor(ph), u = ph - n, [x, z] = this.at(this.s), [x2, z2] = this.at(this.s + 1.5), l = hyp(x2 - x, z2 - z) || 1, a = u * 6.2832; p.x = x; p.z = z; p.y = YC + YA * Math.cos(a); this.v.x = (x2 - x) / l * this.sp; this.v.z = (z2 - z) / l * this.sp; this.v.y = -YA * Math.sin(a) * 6.2832 / W * this.sp;
    const sw = u > .12 && u < .76; if (sw && this.st !== 'swing') { const [cx, cz] = this.at(this.s + W * .34), sd = n % 2 ? 9 : -9; this.A = { x: cx - (z2 - z) / l * sd, y: YC + YA + 22, z: cz + (x2 - x) / l * sd }; this.st = 'swing'; this.t = 0; this.ev.push('hook'); } else if (!sw && this.st === 'swing') { this.st = 'air'; this.t = this.air = 0; this.launched = 1; this.A = null; this.ev.push('let'); }
    this.lost = d > 175 ? this.lost + dt : 0; return d;
  }
}
