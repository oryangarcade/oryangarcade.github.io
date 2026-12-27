// 조작감의 전부. 화면과 무관해서 node에서 봇으로 돌려볼 수 있다. 좌표는 미터, p.y는 발 높이.
import { boxesIn, ray, BRIDGE, hgt, mound, THIN } from './city.js';
import { water, pit, gnd, WL } from './seoul.js';
import { cutAt } from './insdat.js';
import { MV } from './moves.js';

// 설정 창의 슬라이더가 바꾸는 값
export const TUNE = { grav: 1, pull: 1, speed: 1, boost: 1, aim: 1, chain: 1, hops: 1 };
const SPEC = { strike: 1, atk: 1, dodge: 1, hurt: 1, ride: 1, spin: 1, duo: 1 }; // 싸움 동작
const R = .42, H = 1.8, D = Math.PI / 180;
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const AZ = [0, 10, -10, 21, -21, 33, -33, 47, -47, 62, -62], EL = [16, 27, 38, 50, 62];
const RING = [[0, 0]]; for (const [r, n] of [[2.5, 6], [6, 8], [11, 10]]) for (let i = 0; i < n; i++) RING.push([Math.cos(i / n * 6.283) * r * D, Math.sin(i / n * 6.283) * r * D]);

export class Player {
  constructor() { this.p = { x: 0, y: 0, z: 0 }; this.v = { x: 0, y: 0, z: 0 }; this.ev = []; this.reset(); }
  reset(x = 0, y = BRIDGE.y1, z = BRIDGE.z1 - 2, yaw = 0) {
    Object.assign(this.p, { x, y, z }); Object.assign(this.v, { x: 0, y: 0, z: 0 });
    this.st = 'ground'; this.t = 0; this.yaw = yaw; this.L = 0; this.A = null; this.hit = null; this.side = 1;
    this.wn = null; this.wallCD = 0; this.air = 0; this.since = 9; this.hop = TUNE.hops; this.buf = 0; this.coy = 0; this.zt = null; this.aimS = null; this.aimZ = null; this.roll = 0; this.perfect = 0; this.floor = y; this.perch = 0; this.heldFrom = 0; this.scan = 0; this.inv = 0; this.tgt = null; this.gnd = true; this.combo = 0;
  }
  get speed() { return hyp(this.v.x, this.v.y, this.v.z); }
  emit(k, a) { this.ev.push([k, a]); }
  set(st) { this.st = st; this.t = 0; }

  // 바라보는 쪽 + 누른 방향키로 가고 싶은 방향
  wish(i) {
    const s = Math.sin(i.yaw), c = Math.cos(i.yaw), x = s * i.mz - c * i.mx, z = c * i.mz + s * i.mx, l = hyp(x, z);
    return l > .08 ? { x: x / l, z: z / l, m: Math.min(1, l) } : { x: 0, z: 0, m: 0 };
  }
  // 갈고리 걸 때 기준 방향: 시점이 기본이고 좌우 키만큼 튼다
  heading(i) { const a = i.yaw - i.mx * 32 * D; return { x: Math.sin(a), z: Math.cos(a) }; }

  findSwing(i) {
    const p = this.p, h = this.heading(i), sp = hyp(this.v.x, this.v.z), y = p.y + 1.2, base = Math.atan2(h.x, h.z);
    let best = null, bs = -1e9;
    for (const az of AZ) for (const el of EL) {
      const a = base + az * D, ce = Math.cos(el * D), q = ray(p.x, y, p.z, Math.sin(a) * ce, Math.sin(el * D), Math.cos(a) * ce, 92 * TUNE.aim);
      if (!q || q.ny > .5 || !q.box || q.t < (this.rm ? 6 : 11)) continue;
      const dy = q.y - p.y; if (dy < (this.rm ? 5 : 7)) continue;
      const f = q.t * ce * Math.cos(az * D), want = 16 + sp * .5;
      let s = -Math.abs(az) * .42 - Math.abs(dy - clamp(62 - p.y, 11, 32)) * .8 - Math.abs(f - want) * .5;
      if (az * this.side < 0) s += 7;                    // 좌우 번갈아 걸리게
      if (Math.abs(az) < 5 && f < sp * .7) s -= 40;      // 정면 벽에 처박히는 곳은 피한다
      if (s > bs) { bs = s; best = { x: q.x, y: q.y, z: q.z, nx: q.nx, ny: q.ny, nz: q.nz, az }; }
    }
    return best;
  }

  findZip(i) {
    const p = this.p, c = i.cam || { x: p.x, y: p.y + 1.6, z: p.z }, cp = Math.cos(i.pitch), sp = Math.sin(i.pitch), sy = Math.sin(i.yaw), cy = Math.cos(i.yaw);
    let best = null, bs = -1e9;
    for (const [a, b] of RING) {
      const dx = sy * cp - cy * a - sy * sp * b, dy = sp + cp * b, dz = cy * cp + sy * a - cy * sp * b, l = hyp(dx, dy, dz);
      const q = ray(c.x, c.y, c.z, dx / l, dy / l, dz / l, 125 * TUNE.aim); if (!q || !q.box) continue;
      const o = q.box; let t;
      if (q.ny > .5 && this.rm && this.inB && !this.inB(q.x, q.y + 1.6, q.z)) continue;
      if (q.ny > .5) t = { x: q.x, y: q.y, z: q.z, nx: 0, nz: 0, edge: 1 };
      else if (q.ny < -.5) continue;
      else if (o.y1 - q.y < 17 && !(this.rm && this.inB && !this.inB(q.x - q.nx * .3, o.y1 + 1.7, q.z - q.nz * .3))) t = { x: q.x, y: o.y1, z: q.z, nx: q.nx, nz: q.nz, edge: 1 };
      else t = { x: q.x, y: q.y, z: q.z, nx: q.nx, nz: q.nz, edge: 0 };
      const ex = t.x + t.nx * .9 - p.x, ey = t.y + .5 - p.y - 1, ez = t.z + t.nz * .9 - p.z, d = hyp(ex, ey, ez);
      if (d < (this.rm ? 4.5 : 7) || d > 105 * TUNE.aim) continue;
      const w = ray(p.x, p.y + 1, p.z, ex / d, ey / d, ez / d, d - 1.6); if (w) continue;
      const s = -hyp(a, b) / D * 2.2 - d * .05 + t.edge * 14;
      if (s > bs) { bs = s; t.d = d; best = t; }
    }
    return best;
  }

  hook(i) {
    const q = this.findSwing(i); if (!q) return false;
    const p = this.p, v = this.v, h = this.heading(i), sx = -h.z, sz = h.x, rx = q.x - p.x, rz = q.z - p.z, sp = hyp(v.x, v.z);
    const f = clamp(rx * h.x + rz * h.z, 13, 24 + sp * .5), l = rx * sx + rz * sz, dy = clamp(q.y - p.y, 8, 40);
    // 실제로 당기는 점은 길 쪽으로 옮긴다. 줄은 벽에 걸려 보이지만 몸은 길을 따라 흔들린다.
    this.A = { x: p.x + h.x * f + sx * l * .22, y: p.y + dy, z: p.z + h.z * f + sz * l * .22 };
    this.hit = q; this.side = q.az >= 0 ? 1 : -1; this.L = hyp(this.A.x - p.x, dy - 1, this.A.z - p.z) + clamp((p.y - 34) * .22, 0, 13); // 높이 있을수록 줄을 길게 줘서 거리로 내려온다
    this.floor = this.below(p.x + h.x * f, p.y + 4, p.z + h.z * f);
    if (sp < 12) { v.x += h.x * (12 - sp); v.z += h.z * (12 - sp); }
    this.hop = TUNE.hops; this.set('swing'); this.emit('hook'); return true;
  }
  below(x, y, z) { let f = Math.min(y, gnd(x, z, y)); { const m = cutAt(x, y, z) ? 0 : mound(x, z); if (m > f && m <= y + .5) f = Math.min(m, y); } for (const o of boxesIn(x - R, z - R, x + R, z + R)) if (o.y1 <= y && o.y1 > f) f = o.y1; return f; }

  release(auto) {
    const v = this.v, sp = this.speed || 1, up = Math.asin(clamp(v.y / sp, -1, 1)) / D, good = up > 16 && up < 58 && this.t > .3;
    const b = TUNE.boost * (good ? (auto ? .7 : 1) : .35), hs = hyp(v.x, v.z) || 1;
    v.x += v.x / hs * 6 * b; v.z += v.z / hs * 6 * b; if (up > -8) v.y = Math.min(v.y + 4.5 * b, Math.max(17, 23 - this.p.y * .09)); // 하늘로 너무 솟지 않게
    this.set('air'); this.since = 0; this.air = 0; this.A = null; this.perfect = good && !auto ? 1 : 0; this.emit('release', this.perfect);
  }
  jump(up, i, fwd = 0) { const w = this.wish(i), v = this.v; if (this.on && this.onT > 0 && this.onV) { v.x += this.onV.vx; v.z += this.onV.vz; } v.y = Math.max(v.y, 0) + up; v.x += w.x * fwd; v.z += w.z * fwd; this.set('air'); this.since = 0; this.air = 0; this.coy = 0; }

  zip(i) {
    const t = this.aimZ || this.findZip(i); if (!t) { this.emit('miss'); return; }
    this.zt = t; this.A = null; this.zs = Math.max(18, this.speed * .8); this.hop = TUNE.hops; this.set('zip'); this.emit('zip');
  }

  step(dt, i) {
    const v = this.v, p = this.p, w = this.wish(i), T = TUNE;
    this.t += dt; this.since += dt; this.wallCD -= dt; this.buf -= dt; this.coy -= dt; this.roll -= dt; this.perch -= dt; this.inv -= dt; this.onT = (this.onT || 0) - dt;
    this.slT = (this.slT || 0) - dt; if (this.sl) { const s = this.sl, t0 = s.t; s.t += dt; if (SPEC[this.st]) this.sl = null; else { if (t0 < s.m.w && s.t >= s.m.w) { this.emit('slice', s); if (this.st === 'ground' && hyp(v.x, v.z) < 5) { const q = s.m.big ? 7 : 5; v.x += Math.sin(s.yaw) * q; v.z += Math.cos(s.yaw) * q; } } if (s.t > s.m.w + s.m.r) { this.sl = null; this.slT = .5; } } }
    if (i.guard && (this.st === 'atk' && this.t > .05 || this.st === 'strike' && this.kind !== 'kick' || this.st === 'air' && v.y < 3)) { const f = this.below(p.x, p.y + .4, p.z); if (p.y - f < .9) { p.y = f; v.x *= .4; v.z *= .4; v.y = 0; this.gnd = true; this.set('ground'); } } // 베다가도 바로 막는다
    if (this.st !== 'ground') this.guard = false; else if (i.guard) this.guard = true; this.dfl = (this.dfl || 0) - dt;
    if (this.st === 'ride') return;                       // 차 지붕: 위치는 미션이 정한다
    if (SPEC[this.st]) { this.special(dt, i, w); this.move(dt); return; }
    if (i.actP) this.buf = .16;
    if (i.diveP && this.st === 'ground') { this.dodge(i); this.move(dt); return; }
    if (i.zipP && this.st !== 'zip') this.zip(i);
    const press = this.buf > 0, top = 50 * T.speed;

    if (this.st === 'ground') {
      this.guard = !!i.guard; const sp = hyp(v.x, v.z), max = (this.guard ? 3.6 : this.chg > 0 ? 5 : this.indoor ? 4.6 : 12.5) * T.speed;
      if (w.m) { // 빠르게 착지했으면 속도를 바로 뺏지 않는다
        const k = 1 - Math.exp(-dt * (sp > max ? 5 : 7.5)), tgt = sp > max ? (sp - (i.dive ? 4 : 15) * dt) / 1 : max * w.m;
        v.x += (w.x * tgt - v.x) * k; v.z += (w.z * tgt - v.z) * k;
      } else { const k = Math.exp(-dt * (sp > 18 ? 3 : 10)); v.x *= k; v.z *= k; }
      v.y = -2;
      if (press || (i.act && T.chain && this.t > .1 && sp > 18)) { this.buf = 0; if (this.perch > 0) this.launch(i); else { this.jump(11.5, i, 2.5); this.emit('jump'); } }
    } else if (this.st === 'air') {
      this.air += dt;
      const sp = hyp(v.x, v.z), dive = i.dive && v.y < 14; this.diving = dive && v.y < -24;
      v.y -= (dive ? 46 : v.y > 0 ? 27 : 30) * T.grav * dt; v.y = Math.max(v.y, dive ? -74 : -50);
      if (w.m) this.steer(w, sp, 2.1, 20, dt);
      const d = Math.exp(-dt * (sp > top ? .7 : .07)); v.x *= d; v.z *= d;
      if (press) {
        if (this.coy > 0) { this.buf = 0; this.jump(11.5, i, 2.5); this.emit('jump'); }
        else if (this.hook(i)) this.buf = 0;
        else if (i.actP && this.hop && this.air > .12) { this.hop--; this.buf = 0; v.y = Math.max(v.y * .3, 0) + 11; v.x += w.x * 5; v.z += w.z * 5; this.emit('hop'); }
      } else if (i.act && T.chain && this.since > .3 && v.y < 5) { this.scan -= dt; if (this.scan <= 0) { this.scan = .07; this.hook(i); } }
    } else if (this.st === 'swing') this.swing(dt, i, w, top);
    else if (this.st === 'zip') {
      const t = this.zt, ex = t.x + t.nx * .75 - p.x, ey = t.y + .35 - p.y, ez = t.z + t.nz * .75 - p.z, d = hyp(ex, ey, ez);
      this.zs = Math.min(this.zs + 190 * T.pull * dt, 66 * T.speed);
      const s = this.t < .07 ? this.zs * .25 : this.zs; v.x = ex / d * s; v.y = ey / d * s; v.z = ez / d * s;
      if (i.actP) { this.q = .32; } this.q = (this.q || 0) - dt;
      if (d < s * dt + .5 || this.t > 2.6) {
        if (t.edge) {
          p.x = t.x - t.nx * .7; p.y = t.y + .02; p.z = t.z - t.nz * .7; this.perch = .3; this.set('ground'); this.coy = .1;
          if (this.q > 0) this.launch(i); else { v.x = -t.nx * 3; v.z = -t.nz * 3; v.y = 0; this.emit('land', 4); }
        } else { this.set('air'); v.y = Math.max(v.y, 6); this.since = .3; }
      }
    } else if (this.st === 'wall') this.wall(dt, i, w, press);

    this.move(dt);
    if (p.y < WL - 6 || !isFinite(p.x + p.y + p.z)) this.reset();
  }

  /* ---- 싸움 동작 ---- */
  dodge(i) {
    const w = this.wish(i), d = w.m ? w : { x: -Math.sin(i.yaw), z: -Math.cos(i.yaw) }; this.v.x = d.x * 19; this.v.z = d.z * 19; this.v.y = 0; this.inv = .36; this.A = null; this.set('dodge'); this.emit('dodge');
  }
  // 상대에게 날아가 때린다. kind: punch(가까이) | kick(갈고리로 당겨차기)
  strike(t, kind, i, mv) { this.mv = mv || MV[kind === 'kick' ? 'kick' : 'jab']; this.mvN = (this.mvN || 0) + 1; this.tgt = t; this.kind = kind; this.A = null; this.hop = TUNE.hops; this.gnd = this.st === 'ground'; this.flat = kind !== 'kick' && !this.mv.hold && !(this.mv.up < 0) && (this.gnd || (this.st === 'atk' || this.st === 'strike') && this.near() < .8) && (!t.p || Math.abs(t.p.y - this.p.y) < 1.0); /* 땅에서 이어지는 베기는 끝까지 발을 붙이고 한다 */ this.inv = kind === 'kick' ? .3 : .05; this.zs = kind === 'kick' ? Math.max(30, this.speed * .7) : 13; this.set('strike'); this.emit(kind === 'kick' ? 'hookE' : 'swing'); }
  // 맞힐 상대가 없어도 언제든 휘두른다. 달리거나 줄을 타는 움직임은 그대로 두고 상체만 벤다
  slash(big, i) {
    if (SPEC[this.st]) return false; const o = this.sl; if (o && o.t < o.m.w + Math.min(.15, o.m.r * .6)) return false; const g = this.st === 'ground', L = big ? g ? ['spinkick', 'axe', 'upper'] : ['axe'] : g ? ['jab', 'cross', 'hook', 'elbow', 'knee'] : ['jab', 'cross', 'hook'];
    this.sn = o || this.slT > 0 ? (this.sn || 0) + 1 : 0; const w = this.wish(i); this.sl = { m: MV[L[this.sn % L.length]], t: 0, yaw: w.m ? Math.atan2(w.x, w.z) : i.yaw }; this.emit('swing'); return true;
  }
  near() { const p = this.p, q = ray(p.x, p.y + .4, p.z, 0, -1, 0, 1.6); return p.y - Math.max(q ? q.y : -99, gnd(p.x, p.z, p.y)); }
  hurt(fx, fz, power) { if (this.st === 'ride') return; const d = hyp(this.p.x - fx, this.p.z - fz) || 1; this.v.x = (this.p.x - fx) / d * power; this.v.z = (this.p.z - fz) / d * power; this.v.y = 3; this.A = null; this.inv = .55; this.gnd = false; this.set('hurt'); this.emit('hurt'); }
  special(dt, i, w) {
    const v = this.v, p = this.p;
    if (this.st === 'strike') {
      const t = this.tgt; if (!t || t.dead) { this.set('air'); this.since = .2; return; }
      const a = t.aim(p), ex = a.x - p.x, ey = a.y - p.y, ez = a.z - p.z, d = hyp(ex, ey, ez) || 1e-3; if (this.kind === 'kick') this.inv = .15;
      this.zs = Math.min(this.zs + (this.kind === 'kick' ? 210 : 70) * dt, this.kind === 'kick' ? 68 : 24);
      const reach = this.hopT > 0 && t.p && this.t > this.mv.w && hyp(t.p.x - p.x, t.p.z - p.z) < 2.7 && Math.abs(t.p.y - p.y) < 3.3; // 상자 위아래로 갈려 있어도 칼이 닿으면 벤 것으로 친다
      if (d < this.zs * dt + .35 || reach) {
        if (this.t < this.mv.w) { v.x = ex * 14; v.y = this.flat ? -5 : this.gnd ? 0 : ey * 14; v.z = ez * 14; return; } // 준비 동작이 끝날 때까지 붙어서 기다린다
        const m = this.mv; v.x = ex / d * 2.5; v.z = ez / d * 2.5; v.y = m.hold ? m.hold : this.flat ? -3 : m.up > 0 ? 2 : m.up < 0 ? -2 : this.gnd ? 0 : 4; this.atkT = m.r; this.set('atk'); this.onHit?.(t, this.kind); return;
      }
      if ((this.sd ?? 1e9) - d < this.zs * dt * .3 && this.t > .05) this.bt = (this.bt || 0) + dt; else this.bt = Math.max(0, (this.bt || 0) - dt * 2); this.sd = d; if (this.t < .05) { this.bt = 0; this.hopT = 0; } if (this.bt > .07) this.hopT = .35; this.hopT -= dt; // 막혀서 못 다가갈 때만 위로 넘는다
      if (this.hopT > 0 && hyp(ex, ez) > 1.3) { const h = hyp(ex, ez) || 1; v.x = ex / h * this.zs * .7; v.z = ez / h * this.zs * .7; v.y = p.y < a.y + 3.4 ? 13 : 0; } else { v.x = ex / d * this.zs; v.y = this.flat && this.hopT <= 0 ? Math.min(ey / d * this.zs, -5) : ey / d * this.zs; v.z = ez / d * this.zs; } if (this.t > 1.7) { this.set('air'); this.since = .2; }
    } else {
      const k = Math.exp(-dt * (this.st === 'dodge' ? 2.6 : 7)); v.x *= k; v.z *= k; if (this.st === 'duo') return; if (this.st === 'spin') { v.x *= .8; v.z *= .8; v.y = this.gnd ? -1 : v.y - 20 * dt; return; } v.y -= (this.st === 'atk' ? (this.mv.hold ? 9 : 13) : 30) * dt;
      if (this.st === 'atk' && i.diveP && this.gnd) return this.dodge(i);
      if (this.st === 'atk' && i.zipP && this.t > .06) return this.zip(i); // 베다가 바로 줄을 당겨 빠져나간다
      if (i.actP && this.t > .06 && this.st === 'atk') { this.jump(12, i, 5); this.emit('jump'); return; }
      if (this.t > (this.st === 'atk' ? this.atkT : this.st === 'dodge' ? .36 : this.hurtT || .34)) { this.hurtT = 0; { this.set(this.gnd ? 'ground' : 'air'); this.since = .2; this.air = 0; this.coy = .1; }}
    }
  }

  // 속도는 유지하고 방향만 꺾는다. 공중에서 말을 잘 듣는 느낌의 핵심.
  steer(w, sp, rate, acc, dt) {
    const v = this.v;
    if (sp > 4) {
      let d = Math.atan2(w.x, w.z) - Math.atan2(v.x, v.z); d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) < 2.1) { const a = clamp(d, -rate * dt, rate * dt) * w.m, c = Math.cos(a), s = Math.sin(a), x = v.x * c + v.z * s; v.z = v.z * c - v.x * s; v.x = x; }
      else { const k = Math.exp(-dt * 1.7); v.x *= k; v.z *= k; }
    }
    const along = v.x * w.x + v.z * w.z; if (along < 25 * TUNE.speed) { v.x += w.x * acc * w.m * dt; v.z += w.z * acc * w.m * dt; }
  }

  launch(i) {
    const s = hyp(i.mx, i.mz) > .1 ? this.wish(i) : { x: Math.sin(i.yaw), z: Math.cos(i.yaw) }, v = this.v, b = TUNE.boost;
    v.x = s.x * 34 * b; v.z = s.z * 34 * b; v.y = 15 * b; this.q = 0; this.buf = 0; this.perch = 0; this.set('air'); this.since = 0; this.air = 0; this.wallCD = .3; this.emit('launch');
  }

  swing(dt, i, w, top) {
    const v = this.v, p = this.p, A = this.A, T = TUNE;
    if (!i.act && this.t > .1) return this.release(false);
    v.y -= 27 * T.grav * dt;
    const hs = hyp(v.x, v.z) || 1; let fx = v.x / hs, fz = v.z / hs;
    if (w.m) this.steer(w, hs, 1.75, 0, dt);
    if (this.speed < top) { const a = 10 * T.pull * (w.m || .5) * dt; v.x += fx * a; v.z += fz * a; }
    // 줄 축이 진행 방향 옆으로 벗어나면 따라온다
    const sx = -fz, sz = fx, lat = (A.x - p.x) * sx + (A.z - p.z) * sz, k = lat * (1 - Math.exp(-dt * 1.6)); A.x -= sx * k; A.z -= sz * k;
    // 줄 감기: 살짝 계속 감고, 바닥에 닿을 것 같으면 빨리 감는다
    const cy = p.y + 1, maxL = Math.max(7, A.y - this.floor - 4.2); this.L -= (p.y < 40 ? 2.6 : .6) * T.pull * dt; if (this.L > maxL) this.L -= Math.min(this.L - maxL, 26 * dt);
    this.L = Math.max(this.L, 6);
    const nx = p.x + v.x * dt - A.x, ny = cy + v.y * dt - A.y, nz = p.z + v.z * dt - A.z, d = hyp(nx, ny, nz);
    // 남는 줄은 바로 감아 둔다. 그래야 팽팽해질 때 속도가 줄과 직각이라 덜컥거리지 않는다.
    this.L = Math.max(6, Math.min(this.L, d + Math.max(0, .9 - this.t) * clamp((p.y - 28) * .22, 0, 9)));
    if (d > this.L) {
      const ux = nx / d, uy = ny / d, uz = nz / d, s0 = this.speed, o = v.x * ux + v.y * uy + v.z * uz;
      if (o > 0) {
        const c = Math.min(o, 230 * dt); // 줄이 받는 힘에 상한을 둬서 부드럽게 당긴다
        v.x -= ux * c; v.y -= uy * c; v.z -= uz * c; const s1 = this.speed || 1, g = (s1 + (s0 - s1) * .72) / s1; v.x *= g; v.y *= g; v.z *= g; // 떨어지던 속도를 앞으로 돌린다
      }
      const pull = Math.min((d - this.L) * 10, 45) * dt; v.x -= ux * pull; v.y -= uy * pull; v.z -= uz * pull;
    }
    const fwd = ((p.x - A.x) * fx + (p.z - A.z) * fz) / this.L;
    if (this.t > .25 && (fwd > .74 || (fwd > .25 && v.y < -1) || p.y > A.y + 1)) this.release(true);
  }

  wall(dt, i, w, press) {
    const v = this.v, p = this.p, n = this.wn, into = -(w.x * n.x + w.z * n.z);
    if (press) {
      this.buf = 0; const quick = this.t < .30, s = hyp(v.x, v.z), up = (this.climb ? 13 : 11) + (quick ? 5 : 0), k = quick ? 1.12 : .9; v.x = v.x * k + n.x * (quick ? 17 : 13) + w.x * 4; v.z = v.z * k + n.z * (quick ? 17 : 13) + w.z * 4; v.y = Math.max(v.y, 0) * .35 + up; if (quick) this.emit('tic'); /* 벽에 닿자마자 뛰면 더 세게 튕긴다 */
      this.set('air'); this.since = .12; this.air = 0; this.wallCD = .28; this.emit('jump'); return;
    }
    const tx = -n.z, tz = n.x, along = v.x * tx + v.z * tz;
    if (this.climb && Math.abs(w.x * tx + w.z * tz) > .8) this.climb = false;
    if (this.climb) { const tgt = this.t < 1.5 ? 19 : -8; v.y += (tgt - v.y) * (1 - Math.exp(-dt * (this.t < 1.5 ? 5 : 1.6))); const k = Math.exp(-dt * 4); v.x = tx * along * k; v.z = tz * along * k; }
    else {
      const dir = Math.sign(along) || 1, s = Math.max(Math.abs(along), 17); v.x = tx * dir * s; v.z = tz * dir * s;
      v.y += (this.t < .9 ? (2.5 - v.y) * 4 : -13) * dt;
    }
    v.x -= n.x * 2; v.z -= n.z * 2;
    if (into < -.55 || i.dive || this.t > 2.6) { v.x += n.x * 5; v.z += n.z * 5; this.set('air'); this.since = .2; this.wallCD = .3; return; }
    let on = false; const px = p.x - n.x * .3, pz = p.z - n.z * .3;
    for (const o of boxesIn(px - R, pz - R, px + R, pz + R)) if (o.y1 > p.y + .5 && o.y0 < p.y + H) on = true;
    if (!on) {
      if (this.climb && v.y > 0) { v.y = Math.min(9, Math.max(6, v.y * .5)); v.x = -n.x * 10; v.z = -n.z * 10; this.emit('vault'); }
      this.set('air'); this.since = .25; this.wallCD = .12;
    }
  }

  move(dt) {
    const p = this.p, v = this.v; let hitN = null, landed = false, vy0 = v.y;
    const L = boxesIn(p.x - 2, p.z - 2, p.x + 2, p.z + 2).slice(), ov = o => p.x + R > o.x0 && p.x - R < o.x1 && p.z + R > o.z0 && p.z - R < o.z1 && p.y + H > o.y0 && p.y < o.y1;
    const can = o => o.y1 - p.y < (this.indoor ? .4 : this.st === 'ground' ? 1.9 : 1.1) && v.y < 8; // 낮은 턱은 그냥 넘는다
    p.x += v.x * dt; for (const o of L) if (ov(o)) { if (can(o)) { p.y = o.y1 + .001; continue; } const s = p.x < (o.x0 + o.x1) / 2 ? -1 : 1; p.x = s < 0 ? o.x0 - R - .001 : o.x1 + R + .001; if (v.x * s < 0) hitN = { x: s, z: 0, o }; }
    p.z += v.z * dt; for (const o of L) if (ov(o)) { if (can(o)) { p.y = o.y1 + .001; continue; } const s = p.z < (o.z0 + o.z1) / 2 ? -1 : 1; p.z = s < 0 ? o.z0 - R - .001 : o.z1 + R + .001; if (v.z * s < 0) hitN = { x: 0, z: s, o }; }
    p.y += v.y * dt; for (const o of L) if (ov(o)) { if (v.y <= 0 && p.y > o.y0) { p.y = o.y1; landed = true; } else { p.y = o.y0 - H - .001; v.y = Math.min(v.y, 0); } }
    if (p.y < 6 && (this.st === 'ground' || this.st === 'atk')) for (const o of THIN) { const dx = p.x - o[0], dz = p.z - o[1], m = o[2] + R; if (dx > m || dx < -m || dz > m || dz < -m) continue; const l = hyp(dx, dz) || .01; if (l < m && p.y < o[3] && p.y >= (o[4] || 0) - 1) { p.x = o[0] + dx / l * m; p.z = o[1] + dz / l * m; } }
    if (this.rm && p.y > this.rm - H - .06 && p.y < this.rm + 2) { p.y = this.rm - H - .06; if (v.y > 0) v.y = 0; } // 실내 천장
    const gy = gnd(p.x, p.z, p.y); if (p.y <= gy || (gy > .02 || gy < -.005 && gy > -8) && this.st === 'ground' && v.y <= 0 && p.y - gy < .7 && !landed) { p.y = gy; landed = true; }
    const mh = cutAt(p.x, p.y, p.z) ? 0 : mound(p.x, p.z); if (mh > 1 && v.y <= 4 && (p.y <= mh && p.y > mh - 2.4 || this.st === 'ground' && p.y >= mh && p.y - mh < .8)) { p.y = mh; landed = true; } // 둥근 지붕은 매끈하게 걷는다
    if (landed && p.y === WL && gy === WL && !SPEC[this.st]) { p.y = WL + .05; const s = hyp(v.x, v.z), k = Math.max(s * .92, 14) / (s || 1); v.x = s > .5 ? v.x * k : Math.sin(this.yaw || 0) * 14; v.z = s > .5 ? v.z * k : Math.cos(this.yaw || 0) * 14; v.y = 26; this.A = null; this.hop = TUNE.hops; this.set('air'); this.air = 0; this.since = .15; this.emit('splash'); return; } // 물에 닿으면 물수제비처럼 튕긴다

    // 차, 버스, 열차: 위에 서면 같이 움직이고, 앞에서 부딪히면 치인다
    if (this.movers && this.st !== 'zip') for (const m of this.movers) {
      const dx = p.x - m.x, dz = p.z - m.z, ox = m.a + R - Math.abs(dx), oz = m.b + R - Math.abs(dz); if (ox <= 0 || oz <= 0 || p.y >= m.y1 + .06 || p.y + H <= m.y0) continue;
      if (p.y > m.y1 - .75 && v.y <= 3 || this.on === m.t && p.y > m.y1 - .3) { p.y = m.y1; landed = true; vy0 = Math.min(vy0, v.y); this.on = m.t; this.onT = .1; if (this.st === 'ground' || this.st === 'atk') { p.x += m.vx * dt; p.z += m.vz * dt; } this.onV = m; continue; }
      const sx = Math.sign(dx) || 1, sz = Math.sign(dz) || 1, alongX = ox < oz, nx = alongX ? sx : 0, nz = alongX ? 0 : sz, push = m.vx * nx + m.vz * nz, sp = hyp(m.vx, m.vz);
      if (alongX) p.x += sx * (ox + .01); else p.z += sz * (oz + .01);
      if (push > 5 && this.inv <= 0 && this.st !== 'ride' && this.st !== 'duo') { this.emit('crash', m); const k = m.t === 'train' ? 1.15 : 1.25; v.x = m.vx * k + (alongX ? 0 : (dx / m.a) * 5); v.z = m.vz * k + (alongX ? (dz / m.b) * 5 : 0); v.y = m.t === 'car' ? 10.5 : 13; this.A = null; this.inv = .9; this.gnd = false; this.set('hurt'); this.hurtT = .75; return; }
      const vn = (v.x - m.vx) * nx + (v.z - m.vz) * nz; if (vn < 0) { v.x -= nx * vn; v.z -= nz * vn; }
    }
    if (landed && this.on && this.onT <= 0) this.on = null;
    if (SPEC[this.st]) { // 싸움 중엔 벽 타기나 착지 판정을 따로 안 한다
      if (landed) { v.y = Math.max(0, v.y); this.gnd = true; } else if (v.y > 1 || this.st === 'strike') this.gnd = landed;
      else if (this.gnd) { p.y -= .02; }
      if (hitN) { const q = v.x * hitN.x + v.z * hitN.z; if (this.st === 'strike' && this.kind === 'kick') p.y += dt * 40; else { v.x -= hitN.x * q; v.z -= hitN.z * q; } }
      return;
    }
    if (landed) {
      if (this.st !== 'ground' && this.st !== 'zip') {
        const imp = -vy0, hs = hyp(v.x, v.z); if (this.diving && this.st === 'air') { this.diving = false; this.emit('slam', imp); }
        if (this.st === 'swing') { v.y = Math.max(v.y, 1); p.y += .02; if (this.L > 7) this.L -= .3; return; } // 줄 타다 바닥을 스치면 이어간다
        if (imp > 16) { const g = 1 + Math.min(.35, imp / 160); if (hs > 3) { v.x *= g; v.z *= g; } if (hs > 5 || imp < 26) this.roll = .5; }
        v.y = 0; this.hop = TUNE.hops; this.set('ground'); this.emit('land', imp);
      } else if (this.st === 'zip' && this.t > .3 && !this.zt.edge) this.set('ground');
      this.coy = .11; this.wallCD = 0;
    } else if (this.st === 'ground') { v.y = 0; this.set('air'); this.air = 0; this.since = .15; }

    if (hitN) {
      const vn = v.x * hitN.x + v.z * hitN.z, s0 = hyp(v.x, v.z), tallEnough = hitN.o.y1 - p.y > 1.6;
      if (this.st === 'wall') { const q = this.wn; if (q.x !== hitN.x || q.z !== hitN.z) { this.wn = hitN; this.climb = true; } v.x -= hitN.x * vn; v.z -= hitN.z * vn; }
      else if (this.st !== 'ground' && tallEnough && this.wallCD <= 0 && !(this.st === 'zip' && this.zt.edge)) {
        if (this.st === 'swing') { this.A = null; this.emit('release', 0); }
        const head = -vn / (s0 || 1); this.climb = head > .72; v.x -= hitN.x * vn; v.z -= hitN.z * vn;
        if (this.climb) v.y = Math.max(v.y, Math.min(26, s0 * .62)); else { const h = hyp(v.x, v.z) || 1, g = Math.max(h, s0 * .93) / h; v.x *= g; v.z *= g; v.y = clamp(v.y * .4, -5, 9); }
        if (this.indoor) return; this.wn = hitN; this.hop = TUNE.hops; this.set('wall'); this.emit('wall');
      } else { v.x -= hitN.x * vn; v.z -= hitN.z * vn; if (this.st === 'zip' && this.t > .5) { this.set('air'); this.since = .2; } }
    }
  }
}
