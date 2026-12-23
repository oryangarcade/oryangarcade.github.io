// 싸움: 적 행동, 맞고 때리기, 콤보와 집중. 화면과 무관하다.
import { boxesIn, ray } from './city.js';
import { MV, CHAINS, AIR } from './moves.js';
import { DUO, duoAt } from './duo.js';
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = Math.random;
export const KIND = {
  goon: { hp: 6, r: .5, sp: 5.6, wind: .62, dmg: 11, xp: 20 }, gun: { hp: 5, r: .5, sp: 4.6, wind: 1.15, dmg: 13, xp: 25 },
  shield: { hp: 7, r: .55, sp: 4.6, wind: .7, dmg: 13, xp: 35 }, fast: { hp: 5, r: .48, sp: 8.4, wind: .4, dmg: 8, xp: 30 },
  heavy: { hp: 18, r: .75, sp: 4.2, wind: .9, dmg: 22, xp: 50 }, drone: { hp: 1, r: .7, sp: 15, wind: .9, dmg: 9, xp: 20 }, boss: { hp: 95, r: .8, sp: 7, wind: .58, dmg: 15, xp: 400 }
};

export class Combat {
  constructor(P) { this.P = P; this.E = []; this.shots = []; this.rings = []; this.ev = []; this.max = 100; this.hp = 100; this.focus = 0; this.combo = 0; this.comboT = 0; this.best = 0; this.since = 99; this.tok = 0; this.pow = 1; this.gain = 1; this.n = 0; this.dead = false; this.extra = []; this.ch = 0; this.ci = 0; this.cT = 0; this.ai = 0; P.onHit = (t, k) => this.hit(t, k); }
  emit(...a) { this.ev.push(a); }
  clear() { this.E.length = this.shots.length = this.rings.length = this.extra.length = 0; }
  revive() { this.hp = this.max; this.dead = false; this.combo = 0; this.since = 99; }
  spawn(type, x, y, z, arena) {
    const k = KIND[type], e = { id: ++this.n, type, k, p: { x, y, z }, v: { x: 0, y: 0, z: 0 }, yaw: rnd() * 6, st: 'idle', t: 0, hp: k.hp, max: k.hp, arena, cd: .5 + rnd() * 1.3, side: rnd() < .5 ? 1 : -1, home: { x, y, z }, hits: 0, dead: false, ph: 0, shield: type === 'shield', va: 0, seed: rnd() * 10 };
    e.aim = p => { const dx = p.x - e.p.x, dz = p.z - e.p.z, d = hyp(dx, dz) || 1, g = k.r + .72; return { x: e.p.x + dx / d * g, y: e.p.y - (type === 'drone' ? .9 : 0), z: e.p.z + dz / d * g }; };
    this.E.push(e); this.emit('spawn', e); return e;
  }
  get alive() { let n = 0; for (const e of this.E) if (!e.dead) n++; return n; }
  get near() { const p = this.P.p; return this.E.some(e => !e.dead && e.type !== 'drone' && hyp(e.p.x - p.x, e.p.y - p.y, e.p.z - p.z) < 24); }

  // 가까운 상대 (주먹)
  melee(i) {
    const P = this.P, p = P.p, w = P.wish(i), dx = w.m ? w.x : Math.sin(i.yaw), dz = w.m ? w.z : Math.cos(i.yaw), R = P.st === 'air' || P.st === 'swing' ? 10 : 7.5; let b = null, s = 1e9;
    for (const e of this.E) { if (e.dead) continue; const ex = e.p.x - p.x, ey = e.p.y - p.y, ez = e.p.z - p.z, d = hyp(ex, ey, ez); if (d > R || Math.abs(ey) > 7) continue; const c = (ex * dx + ez * dz) / (hyp(ex, ez) || 1), q = d - c * (w.m ? 4.5 : 2.2); if (q < s) { s = q; b = e; } }
    return b;
  }
  // 시점 가운데 상대 (당겨차기). extra에는 도주 차량이 들어온다
  aimE(i) {
    const c = i.cam, cp = Math.cos(i.pitch), fx = Math.sin(i.yaw) * cp, fy = Math.sin(i.pitch), fz = Math.cos(i.yaw) * cp, p = this.P.p; let b = null, s = 1e9;
    for (const e of this.extra.length ? this.E.concat(this.extra) : this.E) {
      if (e.dead) continue; const ex = e.p.x - c.x, ey = e.p.y + .9 - c.y, ez = e.p.z - c.z, d = hyp(ex, ey, ez), pd = hyp(e.p.x - p.x, e.p.y - p.y, e.p.z - p.z), far = e.far || 52; if (pd > far || pd < 2.4) continue;
      const a = Math.acos(clamp((ex * fx + ey * fy + ez * fz) / d, -1, 1)), lim = e.cone || (.19 + 1.6 / d); if (a > lim) continue; const q = a * 60 + pd * .25; if (q > s) continue;
      const qx = e.p.x - p.x, qy = e.p.y + 1 - p.y - 1.2, qz = e.p.z - p.z, l = hyp(qx, qy, qz); const h = ray(p.x, p.y + 1.2, p.z, qx / l, qy / l, qz / l, l - 1.2); if (h) continue; s = q; b = e;
    }
    return b;
  }
  attack(i) {
    const P = this.P; if (['strike', 'hurt', 'ride', 'spin', 'duo'].includes(P.st) || (P.st === 'atk' && P.t < Math.min(.13, P.mv.r * .55))) return false;
    // 반격: 맞기 직전에 때리면 받아친다
    const c = this.E.find(e => !e.dead && e.type !== 'gun' && (e.st === 'wind' && e.t > e.k.wind - .30 || e.st === 'swing' && e.t < .06) && hyp(e.p.x - P.p.x, e.p.z - P.p.z) < 4 && Math.abs(e.p.y - P.p.y) < 2);
    if (c) { P.strike(c, 'punch', i, MV.counter); P.inv = .5; this.emit('counter', c); return true; }
    const e = this.melee(i); if (!e) return false; let m; const high = e.st === 'juggle' && e.arena && e.p.y - e.arena.y > .7;
    if (high) { m = AIR[Math.min(this.ai++, 2)]; if (m === 'spike') this.ai = 0; }
    else if ((P.st === 'air' || P.st === 'swing') && hyp(e.p.x - P.p.x, e.p.z - P.p.z) > 3) m = 'dropkick';
    else { if (this.cT <= 0) { this.ci = 0; this.ch = (this.ch + 1 + (rnd() * (CHAINS.length - 1) | 0)) % CHAINS.length; } const L = CHAINS[this.ch]; m = L[this.ci++]; if (this.ci >= L.length) this.cT = 0; }
    if (!high) this.ai = 0; this.cT = this.ci >= CHAINS[this.ch].length ? 0 : 1.15; P.strike(e, 'punch', i, MV[m]); return true;
  }
  // 갈고리로 묶어 한 바퀴 돌린 뒤 던진다
  canGrab(e) { return e && !e.dead && !e.car && e.arena && !e.shield && (e.type !== 'heavy' || e.st === 'tired') && e.type !== 'boss' && hyp(e.p.x - this.P.p.x, e.p.z - this.P.p.z) < 15 && Math.abs(e.p.y - this.P.p.y) < 3; }
  grab(e, i) { const P = this.P, dx = e.p.x - P.p.x, dz = e.p.z - P.p.z; P.mv = MV.spin; P.tgt = e; P.gnd = true; P.A = null; P.inv = 1.1; P.set('spin'); this.g = { e, a: Math.atan2(dx, dz), r: hyp(dx, dz), t: 0, hit: new Set(), yaw: i.yaw }; this.set(e, 'held'); this.emit('grab', e); }
  grabStep(dt) {
    const g = this.g, P = this.P, e = g.e; g.t += dt; if (P.st !== 'spin' || e.dead) { if (!e.dead) this.set(e, 'juggle'); this.g = null; return; }
    g.a += dt * Math.min(13, 4 + g.t * 26); g.r += (3.1 - g.r) * Math.min(1, dt * 9); e.p.x = P.p.x + Math.sin(g.a) * g.r; e.p.z = P.p.z + Math.cos(g.a) * g.r; e.p.y = P.p.y + Math.min(1, g.t * 3); P.spinA = g.a;
    for (const o of this.E) if (o !== e && !o.dead && o.arena && !g.hit.has(o) && hyp(o.p.x - e.p.x, o.p.z - e.p.z) < 1.7) { g.hit.add(o); this.hurtE(o, 2, o.p.x - P.p.x, o.p.z - P.p.z, 9, 5, true); }
    if (g.t > .62) { // 보고 있는 쪽에 가까워지면 놓는다
      let d = Math.atan2(Math.sin(g.yaw - g.a), Math.cos(g.yaw - g.a)); if (Math.abs(d) < .32 || g.t > 1.25) { const o = this.E.find(q => q !== e && !q.dead && q.arena && Math.abs(Math.atan2(Math.sin(Math.atan2(q.p.x - P.p.x, q.p.z - P.p.z) - g.yaw), Math.cos(Math.atan2(q.p.x - P.p.x, q.p.z - P.p.z) - g.yaw))) < .5); const a = o ? Math.atan2(o.p.x - e.p.x, o.p.z - e.p.z) : g.yaw; this.g = null; e.thrown = .9; this.hurtE(e, 3, Math.sin(a), Math.cos(a), 19, 5, true); P.atkT = .3; P.mv = MV.throw; P.set('atk'); this.emit('toss', e); }
    }
  }
  // 주먹이 아닌 피해: 던진 물건, 폭발, 내려찍기, 휘두르기
  hurtE(e, d, dx, dz, f, up, big) {
    if (e.dead || e.st === 'duo' || e.type === 'drone' && d < 1) return; const l = hyp(dx, dz) || 1, tough = e.type === 'heavy' || e.type === 'boss'; dx /= l; dz /= l; if (e.shield && big) this.rip(e, dx, dz); e.hp -= d; e.flash = 1; this.combo++; this.comboT = 3.4; this.best = Math.max(this.best, this.combo); this.focus = Math.min(100, this.focus + 4 * this.gain);
    this.emit('hit', e, big, e.hp <= 0, false); if (e.hp <= 0) return this.down(e, dx, dz, f, up); if (tough) { if (big && e.st !== 'leap') { this.set(e, 'tired'); } return; } if (e.type === 'drone') return; e.v.x = dx * f; e.v.z = dz * f; if (up) { e.v.y = up; e.p.y += .05; this.set(e, 'juggle'); } else this.set(e, 'hit');
  }
  slam(p, r, d = 2, no) { for (const e of this.E) { if (e === no || e.st === 'duo') continue; const dx = e.p.x - p.x, dz = e.p.z - p.z, l = hyp(dx, dz); if (!e.dead && l < r && Math.abs(e.p.y - p.y) < 3) this.hurtE(e, d * (1.3 - l / r * .6), dx, dz, 7, 9, true); } }
  rip(e, dx, dz) { e.shield = false; this.emit('rip', e, dx, dz); }
  finish(i) { // 집중을 써서 한 번에 제압
    if (this.focus < 100 || ['strike', 'hurt', 'ride', 'spin', 'duo'].includes(this.P.st)) return false; const e = this.melee(i) || this.aimE(i); if (!e || e.car) return false; this.focus = 0; this.fin = e; const F = ['dropkick', 'upper', 'spinkick', 'axe']; this.fk = ((this.fk || 0) + 1) % 4; this.P.strike(e, 'kick', i, MV[F[this.fk]]); this.emit('finish', e); return true;
  }

  // 둘이 맞물리는 제압. 끝나는 순간에 피해가 들어간다
  duoStart(e, k, fin) {
    const P = this.P, dx = e.p.x - P.p.x, dz = e.p.z - P.p.z, l = hyp(dx, dz) || 1, m = DUO[k]; this.duo = { e, m, k, t: 0, a: Math.atan2(dx / l, dz / l), i: 1, fin, x: P.p.x, z: P.p.z, y0: P.p.y, d0: l }; P.p.y = e.p.y; P.gnd = true; P.A = null; P.tgt = e; P.mv = MV.duo; P.inv = 1.6; P.set('duo'); this.set(e, 'duo'); e.v.x = e.v.y = e.v.z = 0; this.emit('duo', e, k, fin);
  }
  duoStep(dt) {
    const q = this.duo, P = this.P, e = q.e, m = q.m; if (P.st !== 'duo' || e.dead && !q.done) { this.duo = null; if (!e.dead && e.st === 'duo') this.set(e, 'move'); if (P.st === 'duo') P.set('ground'); return; }
    q.t += dt; P.inv = Math.max(P.inv, .35); const o = q.o = duoAt(m, q.t), s = Math.sin(q.a), c = Math.cos(q.a), A = e.arena, near = Math.min(1, q.t / .12); P.v.x = P.v.z = 0; P.v.y = -1;
    if (!q.done) { const d = q.d0 + (o.d - q.d0) * near; e.p.x = q.x + s * d; e.p.z = q.z + c * d; if (A) { e.p.x = clamp(e.p.x, A.x0 + .4, A.x1 - .4); e.p.z = clamp(e.p.z, A.z0 + .4, A.z1 - .4); e.p.y = A.y + o.u; } e.yaw = q.a + Math.PI; e.dp = o; }
    while (q.i < m.keys.length && q.t >= m.keys[q.i].t) { const h = m.keys[q.i++].hit; if (h === 1) { e.flash = 1; this.combo++; this.comboT = 3.4; this.emit('tap', e); } else if (h === 2) { q.done = 1; e.dp = null; this.duoEnd(q); } }
    if (q.t >= m.T) { this.duo = null; P.set('ground'); P.since = .2; }
  }
  duoEnd(q) {
    const e = q.e, big = e.type === 'heavy' || e.type === 'boss', thr = !q.m.big, s = Math.sin(q.a) * (thr ? -1 : 1), c = Math.cos(q.a) * (thr ? -1 : 1); this.wasFin = q.fin; if (q.fin && big) this.hp = Math.min(this.max, this.hp + 30); e.hp -= q.fin ? e.type === 'boss' ? 9 : 99 : 3.2 * this.pow; e.flash = 1; this.combo++; this.comboT = 3.4; this.best = Math.max(this.best, this.combo); const last = e.hp <= 0;
    this.emit('hit', e, true, last, false, thr); if (thr) this.slam({ x: e.p.x, y: e.arena ? e.arena.y : e.p.y, z: e.p.z }, 3.4, 1.2, e); if (last) return this.down(e, s, c, thr ? 2.5 : q.m.end[0], thr ? 3 : q.m.end[1]); if (big) { this.set(e, 'tired'); e.v.x = s * 4; e.v.z = c * 4; } else if (thr) this.set(e, 'floor'); else { e.v.x = s * q.m.end[0]; e.v.z = c * q.m.end[0]; e.v.y = q.m.end[1]; e.p.y += .05; this.set(e, 'juggle'); }
  }
  crash(n, m) { if (this.dead) return; this.hp -= n; this.since = 0; this.combo = 0; this.emit('ouch', n); if (this.hp <= 0) { this.hp = 0; this.dead = true; this.emit('dead'); } }

  hit(e, kind) {
    if (!e.car && e.type !== 'drone' && e.arena && !e.dead && e.st !== 'leap') { // 마무리는 항상, 연속기의 마지막 한 방은 가끔 제압 동작으로
      const fin = this.fin === e, big = e.type === 'heavy' || e.type === 'boss', low = Math.abs(e.p.y - e.arena.y) < .5 && this.P.p.y - e.arena.y < 1.5;
      if (low && (fin || !e.shield && !big && kind === 'punch' && this.cT <= 0 && this.P.mv !== MV.counter && e.hp <= 4.5 * this.pow)) { this.fin = null; const L = big ? ['climb', 'three', 'clinch'] : ['rope', 'three', 'judo', 'climb', 'clinch']; this.dk = ((this.dk ?? 0) + 1) % L.length; if (e.shield) this.rip(e, 0, 1); return this.duoStart(e, L[this.dk], fin); }
    }
    if (e.car) { e.onHit(); return; }
    const big = e.type === 'heavy' || e.type === 'boss'; const P0 = this.P, mv = P0.mv, fx = e.p.x - P0.p.x, fz = e.p.z - P0.p.z, fl = hyp(fx, fz) || 1;
    if (e.shield && this.fin !== e && mv !== MV.counter && e.st !== 'hit' && e.st !== 'juggle') { // 방패: 갈고리로 뺏거나 뒤를 쳐야 한다
      if (kind === 'kick') { this.rip(e, -fx / fl, -fz / fl); e.v.x = -fx / fl * 5; e.v.z = -fz / fl * 5; this.set(e, 'hit'); return; }
      if (Math.sin(e.yaw) * -fx / fl + Math.cos(e.yaw) * -fz / fl > .2) { this.emit('block', e); P0.v.x = -fx / fl * 6; P0.v.z = -fz / fl * 6; this.cT = 0; if (++e.hits > 4) { e.hits = 0; this.rip(e, -fx / fl, -fz / fl); } return; }
    }
    let d = mv.d * this.pow; const fin = this.wasFin = this.fin === e; this.fin = null; if (fin && big) this.hp = Math.min(this.max, this.hp + 30);
    if (fin) d = e.type === 'boss' ? 9 : 99; if (e.st === 'tired') d *= 1.7;
    this.combo++; this.comboT = 3.4; this.best = Math.max(this.best, this.combo); this.focus = Math.min(100, this.focus + (fin ? 0 : (kind === 'kick' ? 9 : 6) * this.gain)); this.P.combo = this.combo;
    e.hp -= d; e.hits++; const p = this.P.p, dx = e.p.x - p.x, dz = e.p.z - p.z, l = hyp(dx, dz) || 1, heavyHit = !!mv.big;
    const last = e.hp <= 0; this.emit('hit', e, heavyHit || last, last, fin); e.flash = 1;
    e.side = mv.side || 0; if (last) return this.down(e, dx / l, dz / l, 4 + (mv.f || 3) * .9, mv.up);
    if (!big) { const f = mv.f; e.v.x = dx / l * f; e.v.z = dz / l * f; if (mv.up > 0) { e.v.y = mv.up; e.p.y += .05; this.set(e, 'juggle'); } else if (mv.up < 0) { e.v.y = mv.up; this.set(e, 'juggle'); e.spiked = 1; } else if (mv.hold) { e.v.y = mv.hold + 1.2; this.set(e, 'juggle'); } else if (e.st === 'juggle') { e.v.y = Math.max(e.v.y, 4); } else this.set(e, 'hit'); }
    else if (e.st !== 'tired' && e.st !== 'leap' && e.hits >= (e.type === 'boss' ? 7 : 5)) { e.hits = 0; this.set(e, 'wind'); e.quick = 1; }
  }
  down(e, dx, dz, f, up = 0) { if (this.g && this.g.e === e) this.g = null; e.dead = true; e.hp = 0; e.shield = false; e.kx = dx * f; e.kz = dz * f; e.ky = up || 3.5; e.v.x = dx * f; e.v.z = dz * f; e.v.y = e.type === 'drone' ? 2 : Math.max(up || 5, -8); this.set(e, 'down'); if (!this.dead) this.hp = Math.min(this.max, this.hp + (this.wasFin ? 26 : 6)); this.emit('down', e); }
  set(e, st) { e.st = st; e.t = 0; }

  damage(n, fx, fz, pw = 8) {
    const P = this.P; if (this.dead) return false; if (P.inv > 0) { if (P.st === 'dodge' && P.t < .3) this.emit('perfect'); return false; }
    this.hp -= n; this.since = 0; this.combo = 0; this.emit('ouch', n); P.hurt(fx, fz, pw); if (this.hp <= 0) { this.hp = 0; this.dead = true; this.emit('dead'); } return true;
  }

  update(dt) {
    const P = this.P, p = P.p; this.since += dt; this.tok -= dt; this.cT -= dt; if (this.g) this.grabStep(dt); if (this.duo) this.duoStep(dt); if ((this.comboT -= dt) < 0) this.combo = 0; if (!this.dead && this.since > 6 && this.hp < this.max) this.hp = Math.min(this.max, this.hp + 16 * dt);
    let busy = 0; for (const e of this.E) if (!e.dead && (e.st === 'wind' || e.st === 'swing') && e.type !== 'drone') busy++;
    for (const e of this.E) { e.t += dt; e.cd -= dt; e.flash = Math.max(0, (e.flash || 0) - dt * 6); if (e.type === 'drone') this.drone(e, dt); else busy += this.brawler(e, dt, busy); }
    // 서로 안 겹치게
    for (let a = 0; a < this.E.length; a++) for (let b = a + 1; b < this.E.length; b++) { const A = this.E[a], B = this.E[b]; if (A.dead || B.dead || A.type === 'drone' || B.type === 'drone' || A.st === 'held' || B.st === 'held' || A.st === 'duo' || B.st === 'duo') continue; const dx = B.p.x - A.p.x, dz = B.p.z - A.p.z, d = hyp(dx, dz) || 1, m = 1.7 - d; if (m > 0) { const k = m * .5 / d * Math.min(1, dt * 8); A.p.x -= dx * k; A.p.z -= dz * k; B.p.x += dx * k; B.p.z += dz * k; } }
    for (const s of this.shots) { // 드론 탄
      s.t += dt; const dx = p.x - s.x, dy = p.y + 1 - s.y, dz = p.z - s.z, d = hyp(dx, dy, dz) || 1; if (s.t < 1) { const k = dt * 1.6; s.vx += (dx / d * 34 - s.vx) * k; s.vy += (dy / d * 34 - s.vy) * k; s.vz += (dz / d * 34 - s.vz) * k; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (d < 1.25) { this.damage(9, s.x, s.z, 5); s.dead = true; } else if (s.t > 3.2) s.dead = true;
    }
    this.shots = this.shots.filter(s => !s.dead);
    for (const r of this.rings) { r.r += 15 * dt; const d = hyp(p.x - r.x, p.z - r.z); if (!r.hit && Math.abs(d - r.r) < .8 && Math.abs(p.y - r.y) < .8) { r.hit = true; this.damage(20, r.x, r.z, 13); } }
    this.rings = this.rings.filter(r => r.r < 11);
    this.E = this.E.filter(e => !(e.dead && e.t > 6));
  }

  brawler(e, dt, busy) {
    const P = this.P, p = P.p, k = e.k, dx = p.x - e.p.x, dy = p.y - e.p.y, dz = p.z - e.p.z, d = hyp(dx, dz) || 1, ux = dx / d, uz = dz / d; let vx = 0, vz = 0, took = 0; const boss = e.type === 'boss';
    const face = r => { let a = Math.atan2(dx, dz) - e.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); e.yaw += a * Math.min(1, dt * r); };
    if (e.dead) { const q = Math.exp(-dt * 3); e.v.x *= q; e.v.z *= q; }
    else if (e.st === 'idle') { if (hyp(d, dy) < 26 || this.E.some(o => o.arena === e.arena && o.st !== 'idle' && !o.dead)) { this.set(e, 'move'); this.emit('alert', e); } }
    else if (e.st === 'duo') { if (!this.duo || this.duo.e !== e) this.set(e, 'move'); return 0; }
    else if (e.st === 'held') { e.yaw += dt * 9; e.v.x = e.v.y = e.v.z = 0; return 0; }
    else if (e.st === 'juggle') {
      e.v.y -= 19 * dt; const q = Math.exp(-dt * .5); e.v.x *= q; e.v.z *= q; e.p.x += e.v.x * dt; e.p.y += e.v.y * dt; e.p.z += e.v.z * dt; const A = e.arena, r = k.r; let wall = 0;
      if (e.p.x < A.x0 + r || e.p.x > A.x1 - r) { e.p.x = clamp(e.p.x, A.x0 + r, A.x1 - r); wall = Math.abs(e.v.x); e.v.x *= -.3; } if (e.p.z < A.z0 + r || e.p.z > A.z1 - r) { e.p.z = clamp(e.p.z, A.z0 + r, A.z1 - r); wall = Math.max(wall, Math.abs(e.v.z)); e.v.z *= -.3; }
      if (e.thrown > 0) { e.thrown -= dt; for (const o of this.E) if (o !== e && !o.dead && o.arena && o.st !== 'juggle' && hyp(o.p.x - e.p.x, o.p.y - e.p.y, o.p.z - e.p.z) < 1.5) this.hurtE(o, 2.5, e.v.x, e.v.z, 9, 5, true); }
      if (e.p.y <= A.y && e.t > .08) { e.p.y = A.y; if (e.spiked) { e.spiked = 0; this.emit('ground', e); this.slam({ x: e.p.x, y: e.p.y, z: e.p.z }, 3.2, 1); if (e.dead) return 0; } e.v.y = 0; this.set(e, 'floor'); } return 0;
    }
    else if (e.st === 'floor') { const q = Math.exp(-dt * 6); e.v.x *= q; e.v.z *= q; if (e.t > .85) { this.set(e, 'getup'); } }
    else if (e.st === 'getup') { if (e.t > .45) { this.set(e, 'move'); e.cd = .5 + rnd() * .6; } }
    else if (e.st === 'evade') { const q = Math.exp(-dt * 4); e.v.x *= q; e.v.z *= q; vx = e.v.x; vz = e.v.z; if (e.t > .32) { this.set(e, 'move'); e.cd = .15; } }
    else if (e.st === 'move') {
      if (e.type === 'fast' && P.st === 'strike' && P.tgt === e && P.t < .03 && P.mv !== MV.counter && P.kind === 'punch' && rnd() < .4) { e.v.x = -ux * 13; e.v.z = -uz * 13; this.set(e, 'evade'); P.tgt = null; this.emit('evade', e); return 0; }
      face(9); const reach = Math.abs(dy) < 3.5, gun = e.type === 'gun', want = gun ? 13 : boss ? 2.6 : e.cd < .2 ? 1.7 : 4.4, go = clamp((d - want) * .9, -1, 1), str = Math.sin(e.t * .7 + e.seed) * .5 * e.side;
      vx = (ux * go - uz * str) * k.sp; vz = (uz * go + ux * str) * k.sp;
      if (e.cd < 0 && !this.dead) {
        if (gun) { if (hyp(d, dy) < 48 && this.tok < 0) { this.set(e, 'aim'); this.tok = .5; this.emit('aim', e); } }
        else if (boss) { if (reach && (e.n = (e.n || 0) + 1) % 3 === 0 && d < 16) { this.set(e, 'crouch'); this.emit('warn', e); } else if (reach && d < 3.4) { this.set(e, 'wind'); e.left = 1; this.emit('warn', e); } else e.n = Math.max(0, (e.n || 1) - 1); }
        else if (reach && d < 2.9 && busy < 2 + (this.E.length > 4) && this.tok < 0) { this.set(e, 'wind'); e.va = rnd() * 3 | 0; if (e.type === 'fast') e.left = 1; this.tok = .45; took = 1; this.emit('warn', e); }
      }
    } else if (e.st === 'wind') { face(12); const w = e.quick ? k.wind * .7 : e.left < 1 && boss ? .32 : k.wind; if (e.t > w) { this.set(e, 'swing'); e.done = false; e.quick = 0; this.emit('whoosh', e); } }
    else if (e.st === 'swing') {
      const f = e.t < .16 ? (d > 1.5 ? (e.va === 2 ? 15 : 11) : 2) : 0; vx = Math.sin(e.yaw) * f; vz = Math.cos(e.yaw) * f;
      if (!e.done && e.t > .07 && e.t < .22 && d < k.r + 1.5 && Math.abs(dy) < 1.7) { e.done = true; this.damage(k.dmg, e.p.x, e.p.z, e.type === 'goon' ? 8 : 14); }
      if (e.t > (e.type === 'heavy' ? .75 : .42)) { if ((boss || e.type === 'fast') && e.left-- > 0 && d < 5) this.set(e, 'wind'); else { this.set(e, e.type === 'heavy' ? 'tired' : 'move'); e.cd = boss ? .95 : 1.1 + rnd() * 1.3; } }
    } else if (e.st === 'tired') { if (e.t > (boss ? 2.4 : 1.1)) { this.set(e, 'move'); e.cd = .8; e.hits = 0; } }
    else if (e.st === 'aim') {
      if (e.t < k.wind - .22) { face(10); e.ax = p.x; e.ay = p.y + 1; e.az = p.z; }
      if (e.t > k.wind) { const l = hyp(d, dy) || 1, blk = ray(e.p.x, e.p.y + 1.4, e.p.z, dx / l, (dy - .4) / l, dz / l, l - .8); const miss = blk || hyp(p.x - e.ax, p.y + 1 - e.ay, p.z - e.az) > 1.7; this.emit('shot', e, miss); if (!miss) this.damage(k.dmg, e.p.x, e.p.z, 6); this.set(e, 'move'); e.cd = 1.8 + rnd() * 1.6; }
    } else if (e.st === 'hit') { const q = Math.exp(-dt * 4); e.v.x *= q; e.v.z *= q; vx = e.v.x; vz = e.v.z; if (e.t > .5) { this.set(e, 'move'); e.cd = Math.max(e.cd * .5, rnd() * .5); } }
    else if (e.st === 'crouch') { face(10); if (e.t > .55) { this.set(e, 'leap'); e.v.y = 15; e.lx = clamp((p.x - e.p.x), -14, 14); e.lz = clamp((p.z - e.p.z), -14, 14); this.emit('leap', e); } }
    else if (e.st === 'leap') { vx = e.lx; vz = e.lz; if (e.t > .2 && e.ground) { this.set(e, 'tired'); this.rings.push({ x: e.p.x, y: e.p.y, z: e.p.z, r: 1 }); this.emit('slam', e); } }
    if (!e.dead) { const a = e.st === 'hit' || e.st === 'leap' || e.st === 'evade' || e.st === 'floor' ? 1 : 1 - Math.exp(-dt * 9); if (e.st !== 'hit' && e.st !== 'evade' && e.st !== 'floor') { e.v.x += (vx - e.v.x) * a; e.v.z += (vz - e.v.z) * a; } }
    e.v.y -= 30 * dt; e.p.x += e.v.x * dt; e.p.y += e.v.y * dt; e.p.z += e.v.z * dt; const A = e.arena, r = k.r;
    for (const o of boxesIn(e.p.x - r, e.p.z - r, e.p.x + r, e.p.z + r)) if (e.p.y < o.y1 - .25 && e.p.y + 1.8 > o.y0) { const a = e.p.x + r - o.x0, b = o.x1 - e.p.x + r, c = e.p.z + r - o.z0, f = o.z1 - e.p.z + r, m = Math.min(a, b, c, f); if (m > 0) { if (m === a) e.p.x -= m; else if (m === b) e.p.x += m; else if (m === c) e.p.z -= m; else e.p.z += m; } }
    e.p.x = clamp(e.p.x, A.x0 + r, A.x1 - r); e.p.z = clamp(e.p.z, A.z0 + r, A.z1 - r); e.ground = e.p.y <= A.y; if (e.ground) { e.p.y = A.y; e.v.y = Math.max(0, e.v.y); } e.ph += hyp(e.v.x, e.v.z) * dt; return took;
  }

  drone(e, dt) {
    const p = this.P.p, H = e.home; if (e.dead) { e.v.y -= 26 * dt; e.p.x += e.v.x * dt; e.p.y += e.v.y * dt; e.p.z += e.v.z * dt; return; }
    const a = e.seed + e.t * 0 + (e.w = (e.w || 0) + dt * .55), R = H.r || 13, tx = H.x + Math.cos(a) * R, ty = H.y + Math.sin(a * 1.7) * 4, tz = H.z + Math.sin(a) * R, q = 1 - Math.exp(-dt * 1.6);
    const ox = e.p.x, oz = e.p.z; e.p.x += (tx - e.p.x) * q; e.p.y += (ty - e.p.y) * q; e.p.z += (tz - e.p.z) * q; e.v.x = (e.p.x - ox) / dt; e.v.z = (e.p.z - oz) / dt;
    const dx = p.x - e.p.x, dy = p.y + 1 - e.p.y, dz = p.z - e.p.z, d = hyp(dx, dy, dz); e.yaw = Math.atan2(dx, dz);
    if (e.cd < 0 && d < 60 && !this.dead && e.st !== 'wind') { this.set(e, 'wind'); } if (e.st === 'wind' && e.t > .9) { this.set(e, 'move'); e.cd = 3 + rnd() * 2.5; this.shots.push({ x: e.p.x, y: e.p.y, z: e.p.z, vx: dx / d * 24, vy: dy / d * 24, vz: dz / d * 24, t: 0 }); this.emit('orb', e); }
  }
}
