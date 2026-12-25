// 싸움: 적 행동, 맞고 때리기, 콤보와 집중. 화면과 무관하다.
import { boxesIn, ray } from './city.js';
import { MV, AIR } from './moves.js';
import { DUO, duoAt } from './duo.js';
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = Math.random;
export const KIND = {
  goon: { hp: 7, r: .5, sp: 5.6, wind: .70, dmg: 11, xp: 20 }, gun: { hp: 5, r: .5, sp: 4.6, wind: 1.15, dmg: 13, xp: 25 },
  shield: { hp: 8, r: .55, sp: 4.6, wind: .75, dmg: 13, xp: 35 }, fast: { hp: 6, r: .48, sp: 7.6, wind: .5, dmg: 8, xp: 30 },
  heavy: { hp: 24, r: .75, sp: 4.2, wind: .95, dmg: 22, xp: 50 }, drone: { hp: 1, r: .7, sp: 15, wind: .9, dmg: 9, xp: 20 }, boss: { hp: 95, r: .8, sp: 7, wind: .58, dmg: 15, xp: 400 },
  iron: { hp: 112, r: .9, sp: 4.8, wind: .74, dmg: 15, xp: 400 }
};

const COMBO = ['jab', 'cross', 'hook', 'axe'];
const BIG = e => e.type === 'heavy' || e.type === 'boss' || e.type === 'iron';

export class Combat {
  constructor(P) { this.P = P; this.E = []; this.A = []; this.shots = []; this.rings = []; this.ev = []; this.max = 100; this.hp = 100; this.focus = 0; this.combo = 0; this.comboT = 0; this.best = 0; this.since = 99; this.tok = 0; this.pow = 1; this.gain = 1; this.n = 0; this.dead = false; this.extra = []; this.ch = 0; this.ci = 0; this.cT = 0; this.ai = 0; this.gT = 9; this.riT = 0; this.act = 0; this.tok = 1; P.onHit = (t, k) => this.hit(t, k); }
  emit(...a) { this.ev.push(a); }
  clear() { this.E.length = this.shots.length = this.rings.length = this.extra.length = 0; }
  revive() { this.hp = this.max; this.dead = false; this.combo = 0; this.since = 99; }
  spawn(type, x, y, z, arena) {
    const k = KIND[type], e = { id: ++this.n, type, k, p: { x, y, z }, v: { x: 0, y: 0, z: 0 }, yaw: rnd() * 6, st: 'idle', t: 0, hp: k.hp, max: k.hp, arena, cd: .5 + rnd() * 1.3, side: rnd() < .5 ? 1 : -1, home: { x, y, z }, hits: 0, dead: false, ph: 0, shield: type === 'shield' || type === 'iron', va: 0, seed: rnd() * 10 };
    e.aim = p => { const dx = p.x - e.p.x, dz = p.z - e.p.z, d = hyp(dx, dz) || 1, g = k.r + .72; return { x: e.p.x + dx / d * g, y: e.p.y - (type === 'drone' ? .9 : 0), z: e.p.z + dz / d * g }; };
    this.E.push(e); this.emit('spawn', e); return e;
  }
  // 하늘에서 내려오는 영웅
  champ(c, x, z, A, lv = 1) { const e = this.spawn(c.t, x, A.y + 17, z, A); e.hero = c; e.k = { ...e.k, sp: c.sp, dmg: c.dmg, wind: c.wind }; e.hp = e.max = c.hp * lv; this.set(e, 'leap'); e.land = 1; e.lx = e.lz = 0; e.v.y = -4; return e; }
  get alive() { let n = 0; for (const e of this.E) if (!e.dead) n++; return n; }
  get near() { const p = this.P.p; return this.E.some(e => !e.dead && !e.un && e.type !== 'drone' && hyp(e.p.x - p.x, e.p.y - p.y, e.p.z - p.z) < 24); }

  // 가까운 상대. 한번 겨눈 상대는 방향키로 딴 데를 누르기 전까지 잘 안 바뀐다
  melee(i) {
    const P = this.P, p = P.p, w = P.wish(i), dx = w.m ? w.x : Math.sin(i.yaw), dz = w.m ? w.z : Math.cos(i.yaw), R = P.st === 'air' || P.st === 'swing' ? 9 : 6.8; let b = null, s = 1e9;
    for (const e of this.E) { if (e.dead) continue; const ex = e.p.x - p.x, ey = e.p.y - p.y, ez = e.p.z - p.z, d = hyp(ex, ey, ez); if (d > R || Math.abs(ey) > 7) continue; const c = (ex * dx + ez * dz) / (hyp(ex, ez) || 1), q = d - c * (w.m ? 4.5 : 2.2) - (e === P.tgt && this.cT > 0 ? 2.2 : 0) - (e.st === 'broken' ? 3 : 0); if (q < s) { s = q; b = e; } }
    return b;
  }
  /* 자세: 베이거나 튕겨 내면 쌓이고, 다 차면 무너져 빈틈이 생긴다 */
  static pm(e) { return e.pm ||= e.hero ? 7 + e.max / 22 : { goon: 4, gun: 3, fast: 4, shield: 5, heavy: 9, iron: 12, boss: 13 }[e.type] || 4; }
  posture(e, v) { if (e.dead || e.type === 'drone' || e.car || e.st === 'broken' || e.st === 'duo' || e.st === 'held') return; e.po = (e.po || 0) + v; e.poT = 2.4; if (e.po >= Combat.pm(e) && e.st !== 'juggle' && e.st !== 'leap') { e.po = 0; if (e.shield && e.type !== 'iron') this.rip(e, 0, 1); e.left = 0; this.disarm(e); this.set(e, 'broken'); e.v.x *= .3; e.v.z *= .3; this.emit('break', e); } }
  // 막기: 누른 직후 맞으면 튕겨 내기, 계속 누르고 있으면 막기
  guard() { this.gT = 0; }
  parry(n, fx, fz, src) {
    const P = this.P; if (!P.guard || !src) return false; const good = this.gT < .30; if (good) { P.inv = .22; P.dfl = .24; P.dfs = -(P.dfs || 1); this.gT = 0; this.focus = Math.min(100, this.focus + 12 * this.gain); this.riT = .8; this.ri = src; this.emit('parry', src, true); if (src.p && src.k) { const b = BIG(src) || src.hero; this.posture(src, b ? 3.4 : 2.6); if (src.st !== 'broken' && !(src.left > 0)) { const d = hyp(src.p.x - P.p.x, src.p.z - P.p.z) || 1; src.v.x = (src.p.x - P.p.x) / d * 4; src.v.z = (src.p.z - P.p.z) / d * 4; src.side = P.dfs; this.set(src, 'hit'); } } return true; }
    P.dfl = .12; this.hp = Math.max(1, this.hp - n * .22); this.since = 0; const d = hyp(P.p.x - fx, P.p.z - fz) || 1; P.v.x += (P.p.x - fx) / d * 6; P.v.z += (P.p.z - fz) / d * 6; P.inv = .12; this.emit('parry', src, false); return true;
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
  // 베기: 늘 같은 순서의 네 번. 무너진 상대에게는 한 번에 끝내는 일섬
  ready(k) { const P = this.P; return !(['strike', 'hurt', 'ride', 'spin', 'duo'].includes(P.st) || P.st === 'atk' && P.t < P.mv.r * k); }
  attack(i) {
    const P = this.P; if (!this.ready(.68)) return false; const e = this.melee(i); if (!e) return false; P.guard = false;
    if (this.riT > 0 && this.ri === e && e.st !== 'broken' && hyp(e.p.x - P.p.x, e.p.z - P.p.z) < 4.5) { this.riT = 0; this.ci = 1; this.cT = 1; P.strike(e, 'punch', i, MV.counter); return true; }
    let m; const high = e.st === 'juggle' && e.arena && e.p.y - e.arena.y > .7;
    if (high) { m = AIR[Math.min(this.ai++, 2)]; if (m === 'spike') this.ai = 0; }
    else if ((P.st === 'air' || P.st === 'swing') && hyp(e.p.x - P.p.x, e.p.z - P.p.z) > 3) m = 'dropkick';
    else { if (this.cT <= 0) this.ci = 0; m = COMBO[this.ci]; this.ci = (this.ci + 1) % COMBO.length; }
    if (!high) this.ai = 0; this.cT = 1.1; P.strike(e, 'punch', i, MV[m]); return true;
  }
  // 꾹 눌렀다 떼기: 크게 돌려 벤다. 둘러싼 적이 다 맞고 방패도 날아간다
  heavy(i) { const P = this.P; if (!this.ready(.68)) return false; const e = this.melee(i); if (!e) return false; P.guard = false; const high = e.st === 'juggle' && e.arena && e.p.y - e.arena.y > .7; this.ci = 0; this.cT = 1.1; this.ai = 0; P.strike(e, 'punch', i, MV[high ? 'spike' : 'spinkick']); return true; }
  // 갈고리로 묶어 한 바퀴 돌린 뒤 던진다
  canGrab(e) { return e && !e.dead && !e.car && e.arena && !e.shield && (e.type !== 'heavy' || e.st === 'tired') && e.type !== 'boss' && e.type !== 'iron' && hyp(e.p.x - this.P.p.x, e.p.z - this.P.p.z) < 15 && Math.abs(e.p.y - this.P.p.y) < 3; }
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
    if (e.dead || e.st === 'duo' || e.type === 'drone' && d < 1) return; const l = hyp(dx, dz) || 1, tough = BIG(e); dx /= l; dz /= l; if (e.shield && e.type === 'iron') { if (e.st !== 'tired') { d *= .25; if (big && d > 2 && e.st !== 'rush') { this.set(e, 'tired'); this.emit('crashw', e); } } } else if (e.shield && big) this.rip(e, dx, dz); if (this.arts) d *= this.arts.buff(e); e.hp -= d; e.flash = 1; this.combo++; this.comboT = 3.4; this.best = Math.max(this.best, this.combo); this.focus = Math.min(100, this.focus + 4 * this.gain);
    this.emit('hit', e, big, e.hp <= 0, false); if (e.hp <= 0) return this.down(e, dx, dz, f, up); if (tough) { if (big && e.st !== 'leap' && e.st !== 'broken') this.posture(e, 3); return; } if (e.type === 'drone') return; e.v.x = dx * f; e.v.z = dz * f; if (up) { e.v.y = up; e.p.y += .05; this.set(e, 'juggle'); } else this.set(e, 'hit');
  }
  slam(p, r, d = 2, no) { for (const e of this.E) { if (e === no || e.st === 'duo') continue; const dx = e.p.x - p.x, dz = e.p.z - p.z, l = hyp(dx, dz); if (!e.dead && l < r && Math.abs(e.p.y - p.y) < 3) this.hurtE(e, d * (1.3 - l / r * .6), dx, dz, 7, 9, true); } }
  // 총을 떨어뜨린다. 그 뒤로는 맨손으로 덤빈다
  disarm(e) { if (e.type !== 'gun' || e.noGun || e.dead) return; e.noGun = 1; e.va = 0; this.emit('disarm', e); }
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
    q.t += dt; P.inv = Math.max(P.inv, .35); const o = q.o = duoAt(m, q.t), s = Math.sin(q.a), c = Math.cos(q.a), A = e.arena, near = Math.min(1, q.t / .12); P.v.x = P.v.z = 0; P.v.y = -1; P.p.x = q.x + s * o.z; P.p.z = q.z + c * o.z; if (A) { P.p.x = clamp(P.p.x, A.x0 + .4, A.x1 - .4); P.p.z = clamp(P.p.z, A.z0 + .4, A.z1 - .4); }
    if (!q.done) { const d = q.d0 + (o.d - q.d0) * near; e.p.x = q.x + s * d; e.p.z = q.z + c * d; if (A) { e.p.x = clamp(e.p.x, A.x0 + .4, A.x1 - .4); e.p.z = clamp(e.p.z, A.z0 + .4, A.z1 - .4); e.p.y = A.y + o.u; } e.yaw = q.a + Math.PI; e.dp = o; }
    while (q.i < m.keys.length && q.t >= m.keys[q.i].t) { const h = m.keys[q.i++].hit; if (h === 1) { e.flash = 1; this.combo++; this.comboT = 3.4; this.emit('tap', e); } else if (h === 2) { q.done = 1; e.dp = null; this.duoEnd(q); } }
    if (q.t >= m.T) { this.duo = null; P.set('ground'); P.since = .2; }
  }
  duoEnd(q) {
    const e = q.e, big = BIG(e), thr = !q.m.big, s = Math.sin(q.a) * (thr ? -1 : 1), c = Math.cos(q.a) * (thr ? -1 : 1); this.wasFin = q.fin; if (q.fin && big) this.hp = Math.min(this.max, this.hp + 30); e.hp -= q.ex ? big || e.hero ? e.max * .22 + 6 * this.pow : 99 : q.fin ? e.type === 'boss' || e.type === 'iron' ? 9 : 99 : 3.2 * this.pow; e.flash = 1; this.combo++; this.comboT = 3.4; this.best = Math.max(this.best, this.combo); const last = e.hp <= 0;
    this.emit('hit', e, true, last, false, thr); if (thr) this.slam({ x: e.p.x, y: e.arena ? e.arena.y : e.p.y, z: e.p.z }, 3.4, 1.2, e); if (last) return this.down(e, s, c, thr ? 2.5 : q.m.end[0], thr ? 3 : q.m.end[1]); if (big) { this.set(e, 'tired'); e.t = e.type === 'heavy' ? .2 : e.type === 'iron' ? 2.0 : 1.4; e.v.x = s * 4; e.v.z = c * 4; } else if (thr) this.set(e, 'floor'); else { e.v.x = s * q.m.end[0]; e.v.z = c * q.m.end[0]; e.v.y = q.m.end[1]; e.p.y += .05; this.set(e, 'juggle'); }
  }
  crash(n, m) { if (this.dead) return; n *= this.armor || 1; this.hp -= n; this.since = 0; this.combo = 0; this.emit('ouch', n); if (this.hp <= 0) { this.hp = 0; this.dead = true; this.emit('dead'); } }

  hit(e, kind) {
    if (!e.car && e.type !== 'drone' && e.arena && !e.dead && e.st !== 'leap') { // 화면이 바뀌는 제압은 Q 마무리와 빈틈 베기에서만 나온다
      const fin = this.fin === e, big = BIG(e), low = Math.abs(e.p.y - e.arena.y) < .5 && this.P.p.y - e.arena.y < 1.5, ex = e.st === 'broken';
      if (low && (fin || ex)) { this.fin = null; const L = big ? ['iai', 'tri', 'climb'] : ['tri', 'rope', 'climb', 'judo']; if (fin) this.dk = ((this.dk ?? 0) + 1) % L.length; if (e.shield && e.type !== 'iron') this.rip(e, 0, 1); this.duoStart(e, fin ? L[this.dk] : 'iai', fin); this.duo.ex = ex && !fin; return; }
    }
    if (e.car) { e.onHit(); return; }
    const big = BIG(e); const P0 = this.P, mv = P0.mv, fx = e.p.x - P0.p.x, fz = e.p.z - P0.p.z, fl = hyp(fx, fz) || 1;
    if (e.shield && this.fin !== e && mv === MV.spinkick && e.type !== 'iron') this.rip(e, fx / fl, fz / fl); if (e.shield && this.fin !== e && mv !== MV.counter && e.st !== 'hit' && e.st !== 'juggle' && !(e.type === 'iron' && e.st === 'tired')) { // 방패: 갈고리로 뺏거나 뒤를 쳐야 한다
      if (e.type === 'iron') { this.emit('door', e); P0.v.x = -fx / fl * 9; P0.v.z = -fz / fl * 9; P0.v.y = 5; this.cT = 0; if (e.st === 'move' && ++e.hits > 2) { e.hits = 0; e.cd = 0; } return; }
      if (kind === 'kick') { this.posture(e, 1.5); this.rip(e, -fx / fl, -fz / fl); e.v.x = -fx / fl * 5; e.v.z = -fz / fl * 5; this.set(e, 'hit'); return; }
      if (Math.sin(e.yaw) * -fx / fl + Math.cos(e.yaw) * -fz / fl > .2) { this.emit('block', e); P0.v.x = -fx / fl * 6; P0.v.z = -fz / fl * 6; this.cT = 0; this.posture(e, .8); return; }
    }
    let d = mv.d * this.pow * (this.arts ? this.arts.buff(e) : 1); const fin = this.wasFin = this.fin === e; this.fin = null; if (fin && big) this.hp = Math.min(this.max, this.hp + 30);
    if (fin) d = e.type === 'boss' || e.type === 'iron' ? 9 : 99; if (e.st === 'tired' || e.st === 'broken') d *= 1.7; const heavyMv = !!mv.big, clash = !fin && (e.hero || e.type === 'boss' || e.type === 'heavy') && e.st === 'move' && !heavyMv && mv !== MV.counter; if (clash) d *= .35; // 강한 상대는 서 있을 때 칼을 받아 낸다. 틈은 공격 직후나 튕겨 낸 뒤에 난다
    this.combo++; this.comboT = 3.4; this.best = Math.max(this.best, this.combo); this.focus = Math.min(100, this.focus + (fin ? 0 : (kind === 'kick' ? 9 : 6) * this.gain)); this.P.combo = this.combo;
    const set0 = !heavyMv && mv !== MV.counter && (e.st === 'swing' && e.t < .22 || e.st === 'wind' && e.t > e.k.wind * .5); e.hp -= d; e.hits++; this.cleave(e, mv, d); const p = this.P.p, dx = e.p.x - p.x, dz = e.p.z - p.z, l = hyp(dx, dz) || 1, heavyHit = !!mv.big;
    const last = e.hp <= 0; this.emit(clash && !last ? 'clash' : 'hit', e, heavyHit || last, last, fin); if (!clash || last) e.flash = 1; if (!last) this.posture(e, clash ? .8 : heavyHit ? 2 : 1); if (e.st === 'broken') { return; }
    e.side = mv.side || 0; if (last) return this.down(e, dx / l, dz / l, 4 + (mv.f || 3) * .9, mv.up);
    if (heavyHit || kind === 'kick') this.disarm(e); if (!big) { const f = mv.f; e.v.x = dx / l * f; e.v.z = dz / l * f; if (mv.up > 0) { e.v.y = mv.up; e.p.y += .05; this.set(e, 'juggle'); } else if (mv.up < 0) { e.v.y = mv.up; this.set(e, 'juggle'); e.spiked = 1; } else if (mv.hold) { e.v.y = mv.hold + 1.2; this.set(e, 'juggle'); } else if (e.st === 'juggle') { e.v.y = Math.max(e.v.y, 4); } else if (set0) { e.v.x *= .3; e.v.z *= .3; } else this.set(e, 'hit'); }
    else if (clash && e.hits >= 3 && this.act < 1) { e.hits = 0; this.set(e, 'wind'); e.left = e.hero || e.type === 'boss' ? 1 : 0; this.emit('warn', e); } // 세 번 받아 내면 되받아친다
  }
  // 칼이 지나간 곳의 다른 적도 같이 베인다
  cleave(e, mv, d) { if (mv.l !== 'sw') return; const p = this.P.p, ax = e.p.x - p.x, az = e.p.z - p.z, l = hyp(ax, az) || 1, R = mv.sp ? 3.6 : 2.7; for (const o of this.E) { if (o === e || o.dead || !o.arena || o.st === 'duo' || o.st === 'broken' || o.st === 'floor') continue; const x = o.p.x - p.x, z = o.p.z - p.z, q = hyp(x, z) || 1; if (q > R || Math.abs(o.p.y - p.y) > 1.6 || !mv.sp && (x * ax + z * az) / (q * l) < .35) continue; if (o.shield && !mv.sp) continue; this.hurtE(o, d * .6, x, z, 3, 0, false); if (!o.dead) this.posture(o, mv.big ? 1.6 : .7); } }
  down(e, dx, dz, f, up = 0) { if (e.un) { const u = e; u.un = null; this.brain.body(e); this.emit('quiet', e); } if (this.g && this.g.e === e) this.g = null; e.dead = true; e.hp = 0; e.shield = false; e.kx = dx * f; e.kz = dz * f; e.ky = up || 3.5; e.v.x = dx * f; e.v.z = dz * f; e.v.y = e.type === 'drone' ? 2 : Math.max(up || 5, -8); this.set(e, 'down'); if (!this.dead) this.hp = Math.min(this.max, this.hp + (this.wasFin ? 26 : 6)); this.emit('down', e); }
  set(e, st) { e.st = st; e.t = 0; }

  damage(n, fx, fz, pw = 8, src) {
    const P = this.P; if (this.dead) return false; if (P.inv > 0) { if (P.st === 'dodge' && P.t < .3) this.emit('perfect'); return false; } if (this.parry(n, fx, fz, src)) return false;
    n *= this.armor || 1; this.hp -= n; this.since = 0; if (this.armor > 0 && this.armor < 1) { this.emit('ouch', n); if (this.hp <= 0) { this.hp = 0; this.dead = true; this.emit('dead'); } return true; } this.combo = 0; this.emit('ouch', n); P.hurt(fx, fz, pw); if (this.hp <= 0) { this.hp = 0; this.dead = true; this.emit('dead'); } return true;
  }

  update(dt) {
    const P = this.P, p = P.p; this.since += dt; this.tok -= dt; this.cT -= dt; if (this.g) this.grabStep(dt); if (this.duo) this.duoStep(dt); if ((this.comboT -= dt) < 0) this.combo = 0; if (!this.dead && this.since > 6 && this.hp < this.max) this.hp = Math.min(this.max, this.hp + 16 * dt);
    this.gT += dt; this.riT -= dt; let busy = 0, n = 0, L = null, ld = 1e9; for (const e of this.E) { if (e.dead) continue; if (e.po) { e.poT -= dt; if (e.poT < 0) e.po = Math.max(0, e.po - dt * Combat.pm(e) * .3); } if (e.type === 'drone') continue; n++; if (['wind', 'swing', 'aim', 'aimr', 'rush', 'crouch', 'leap'].includes(e.st) && !e.land) busy++; else if (e.st === 'move' && e.cd < .5 && e.type !== 'gun') { const d = hyp(e.p.x - p.x, e.p.z - p.z) + (e === this.lead ? -2 : 0) + (this.brain ? this.brain.bias(e) : 0); if (d < ld) { ld = d; L = e; } } }
    if (this.brain) this.brain.plan(dt); this.act = busy; this.lead = busy < 1 ? L : null; this.cap = n > 6 ? 2 : 1; // 한 번에 한 명씩, 많을 때만 두 명
    for (const e of this.E) { e.t += dt; e.cd -= dt; e.flash = Math.max(0, (e.flash || 0) - dt * 6); if (e.type === 'drone') this.drone(e, dt); else { const b = this.brawler(e, dt, busy); if (b) { busy++; this.act = busy; } } }
    // 서로 안 겹치게
    for (let a = 0; a < this.E.length; a++) for (let b = a + 1; b < this.E.length; b++) { const A = this.E[a], B = this.E[b]; if (A.dead || B.dead || A.type === 'drone' || B.type === 'drone' || A.st === 'held' || B.st === 'held' || A.st === 'duo' || B.st === 'duo') continue; const dx = B.p.x - A.p.x, dz = B.p.z - A.p.z, d = hyp(dx, dz) || 1, m = 1.7 - d; if (m > 0) { const k = m * .5 / d * Math.min(1, dt * 8); A.p.x -= dx * k; A.p.z -= dz * k; B.p.x += dx * k; B.p.z += dz * k; } }
    for (const s of this.shots) { // 드론 탄
      s.t += dt; const dx = p.x - s.x, dy = p.y + 1 - s.y, dz = p.z - s.z, d = hyp(dx, dy, dz) || 1; if (s.t < 1 && !s.mine) { const k = dt * 1.6; s.vx += (dx / d * 34 - s.vx) * k; s.vy += (dy / d * 34 - s.vy) * k; s.vz += (dz / d * 34 - s.vz) * k; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.mine) { for (const e of this.E) if (!e.dead && hyp(e.p.x - s.x, e.p.y + (e.arena ? 1 : 0) - s.y, e.p.z - s.z) < 1.5) { s.dead = true; this.hurtE(e, 3, s.vx, s.vz, 5, 0, true); break; } if (s.t > 5) s.dead = true; } else if (d < 1.25) { const g = P.guard && this.gT < .30; this.damage(9, s.x, s.z, 5, s); if (g) { let b = null, q = 60; for (const e of this.E) if (!e.dead) { const l = hyp(e.p.x - p.x, e.p.y - p.y, e.p.z - p.z) - (e.type === 'drone' || e.type === 'gun' ? 8 : 0); if (l < q) { q = l; b = e; } } if (b) { const x = b.p.x - s.x, y = b.p.y + (b.arena ? 1 : 0) - s.y, z = b.p.z - s.z, l = hyp(x, y, z) || 1; s.vx = x / l * 46; s.vy = y / l * 46; s.vz = z / l * 46; s.mine = 1; s.t = 1; s.c = '#c9ff2e'; } else s.dead = true; } else s.dead = true; } else if (s.t > 3.2) s.dead = true;
    }
    this.shots = this.shots.filter(s => !s.dead);
    for (const r of this.rings) { r.r += 15 * dt; const d = hyp(p.x - r.x, p.z - r.z); if (!r.hit && Math.abs(d - r.r) < .8 && Math.abs(p.y - r.y) < .8) { r.hit = true; this.damage(20, r.x, r.z, 13); } }
    this.rings = this.rings.filter(r => r.r < 11);
    this.E = this.E.filter(e => !(e.dead && e.t > (e.hung ? 40 : e.gone ? e.arena.y < 4 ? .9 : 2.5 : 6)));
  }

  brawler(e, dt, busy) {
    if (e.hung || e.tm) return 0; if (e.un && !e.dead) { this.brain.patrol(e, dt); return 0; } if (e.gone) { e.v.y -= 24 * dt; e.p.x += e.v.x * dt; e.p.y += e.v.y * dt; e.p.z += e.v.z * dt; return 0; }
    if (e.hj) { const h = e.hj; h.t += dt / .55; const u = Math.min(1, h.t); e.p.x = h.x0 + (h.x1 - h.x0) * u; e.p.z = h.z0 + (h.z1 - h.z0) * u; e.p.y = h.y + Math.sin(u * 3.1416) * 3.6; if (u >= 1 || e.dead || e.st !== 'move') { if (!e.dead && e.st === 'move') e.p.y = h.y; e.hj = null; } else return 0; } // 오래 막히면 훌쩍 뛰어넘어 온다
    const P = this.P, p = P.p, k = e.k, dx = p.x - e.p.x, dy = p.y - e.p.y, dz = p.z - e.p.z, d = hyp(dx, dz) || 1, ux = dx / d, uz = dz / d; let vx = 0, vz = 0, took = 0; const boss = e.type === 'boss';
    const face = r => { let a = Math.atan2(dx, dz) - e.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); e.yaw += a * Math.min(1, dt * r); };
    if (e.dead) { const q = Math.exp(-dt * 3); e.v.x *= q; e.v.z *= q; }
    else if (e.st === 'idle') { if (hyp(d, dy) < 26 || this.E.some(o => o.arena === e.arena && o.st !== 'idle' && !o.dead)) { this.set(e, 'move'); this.emit('alert', e); } }
    else if (e.st === 'duo') { if (!this.duo || this.duo.e !== e) this.set(e, 'move'); return 0; }
    else if (e.st === 'held') { e.yaw += dt * 9; e.v.x = e.v.y = e.v.z = 0; return 0; }
    else if (e.st === 'juggle') {
      e.v.y -= 19 * dt; const q = Math.exp(-dt * .5); e.v.x *= q; e.v.z *= q; e.p.x += e.v.x * dt; e.p.y += e.v.y * dt; e.p.z += e.v.z * dt; const A = e.arena, r = k.r; let wall = 0;
      if (e.p.x < A.x0 + r || e.p.x > A.x1 - r) { e.p.x = clamp(e.p.x, A.x0 + r, A.x1 - r); wall = Math.abs(e.v.x); e.v.x *= -.3; } if (e.p.z < A.z0 + r || e.p.z > A.z1 - r) { e.p.z = clamp(e.p.z, A.z0 + r, A.z1 - r); wall = Math.max(wall, Math.abs(e.v.z)); e.v.z *= -.3; }
      if (wall > 6.5 && !e.wl) { e.wl = 1; if (!(this.arts && !BIG(e) && !e.hero && A.y > 9 && this.arts.fall(e))) { e.hp -= 2 * this.pow; e.flash = 1; this.emit('wall', e); if (e.hp <= 0) return this.down(e, 0, 0, 0, 2), 0; e.v.y = Math.max(e.v.y, 3); } else return 0; }
      if (e.thrown > 0) { e.thrown -= dt; for (const o of this.E) if (o !== e && !o.dead && o.arena && o.st !== 'juggle' && hyp(o.p.x - e.p.x, o.p.y - e.p.y, o.p.z - e.p.z) < 1.5) this.hurtE(o, 2.5, e.v.x, e.v.z, 9, 5, true); }
      if (e.p.y <= A.y && e.t > .08) { e.p.y = A.y; if (e.spiked) { e.spiked = 0; this.emit('ground', e); this.slam({ x: e.p.x, y: e.p.y, z: e.p.z }, 3.2, 1); if (e.dead) return 0; } e.v.y = 0; e.wl = 0; this.set(e, 'floor'); } return 0;
    }
    else if (e.st === 'floor') { const q = Math.exp(-dt * 6); e.v.x *= q; e.v.z *= q; if (e.t > .85) { this.set(e, 'getup'); } }
    else if (e.st === 'getup') { if (e.t > .45) { this.set(e, 'move'); e.cd = .5 + rnd() * .6; } }
    else if (e.st === 'evade') { const q = Math.exp(-dt * 4); e.v.x *= q; e.v.z *= q; vx = e.v.x; vz = e.v.z; if (e.t > .32) { this.set(e, 'move'); e.cd = .15; } }
    else if (e.st === 'move') {
      face(9); const reach = Math.abs(dy) < 3.5, gun = e.type === 'gun' && !e.noGun, want = gun ? 12 : e.mod === 'bomb' ? 9 : e === this.lead ? boss ? 2.4 : 1.8 : boss || e.hero ? 4.2 : 5.2 + (e.id % 3) * .8, go = clamp((d - want) * .8, -.7, 1), str = Math.sin(e.t * .5 + e.seed) * .32 * e.side;
      vx = (ux * go - uz * str) * k.sp; vz = (uz * go + ux * str) * k.sp; const Bm = this.brain && !boss && !e.hero && e.type !== 'iron' && !(e.rushT > 0) ? this.brain.move(e, dt, d, dx, dz, dy) : null; if (Bm) { vx = Bm.x; vz = Bm.z; if (Bm.face !== undefined) { let a = Bm.face - e.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); e.yaw += a * Math.min(1, dt * 16); } } if (e.dead || e.st !== 'move') return took; if (e.rushT > 0) { e.rushT -= dt; vx = ux * k.sp * 1.7; vz = uz * k.sp * 1.7; if (d < 2.7 && reach) { e.rushT = 0; this.set(e, 'wind'); e.va = rnd() * 3 | 0; this.emit('warn', e); this.tok = .8; return 1; } if (e.rushT <= 0) e.cd = .4; }
      if (go > .3 && hyp(e.p.x - (e.lx0 ?? 0), e.p.z - (e.lz0 ?? 0)) < k.sp * go * dt * .35) e.blk = Math.min(1.2, (e.blk || 0) + dt * 2.5); else e.blk = Math.max(0, (e.blk || 0) - dt); e.bkT = e.blk > .35 ? (e.bkT || 0) + dt : Math.max(0, (e.bkT || 0) - dt * .3); if (e.bkT > 2.6 && Math.abs(p.y - e.p.y) < 3) { e.bkT = 0; e.hj = { t: 0, x0: e.p.x, z0: e.p.z, x1: p.x - ux * 2.2, z1: p.z - uz * 2.2, y: e.p.y }; } e.lx0 = e.p.x; e.lz0 = e.p.z; if (e.blk > .35) { const w = e.side; vx = (ux * .25 - uz * w) * k.sp; vz = (uz * .25 + ux * w) * k.sp; } // 막히면 옆으로 돌아간다
      if (this.brain && e === this.lead && e.cd < .2 && this.brain.pair()) return 0;
      if (e.cd < 0 && !this.dead && busy < this.cap && this.tok < 0 && !e.fear && !e.obj && !e.hos) { const s0 = e.st;
        if (gun) { if (hyp(d, dy) < 48 && this.tok < 0) { this.set(e, 'aim'); this.tok = .5; this.emit('aim', e); } }
        else if (e.type === 'iron') { if (reach) { e.n = (e.n || 0) + 1; if (e.phase && e.n % 4 === 0 && d < 15) { this.set(e, 'crouch'); this.emit('warn', e); } else if (d > 5.5 || e.n % 3 === 0) { this.set(e, 'aimr'); this.emit('warn', e); } else if (d < 3.5) { this.set(e, 'wind'); e.left = e.phase ? 1 : 0; this.emit('warn', e); } } }
        else if (boss) { if (reach && (e.n = (e.n || 0) + 1) % 3 === 0 && d < 16) { this.set(e, 'crouch'); this.emit('warn', e); } else if (reach && d < 3.4) { this.set(e, 'wind'); e.left = 1; this.emit('warn', e); } else e.n = Math.max(0, (e.n || 1) - 1); }
        else if (reach && (e.mod === 'bomb' ? d < 19 : d < 2.9)) { this.set(e, 'wind'); e.va = rnd() * 3 | 0; if (e.type === 'fast') e.left = 1; this.emit('warn', e); }
        if (e.st !== s0) { took = 1; this.tok = (e.type === 'iron' ? 1 : e.hero || boss ? .6 : .85) + rnd() * .35; }
      }
    } else if (e.st === 'aimr') { const w = e.phase > 1 ? .5 : .74; if (e.t < w - .1) face(9); if (e.t > w) { this.set(e, 'rush'); e.done = false; this.emit('whoosh', e); } }
    else if (e.st === 'rush') { // 문을 앞세워 돌진. 벽에 박으면 한참 못 움직인다
      const s = e.phase ? 23 : 20, A = e.arena, r = k.r + .1; vx = Math.sin(e.yaw) * s; vz = Math.cos(e.yaw) * s; e.v.x = vx; e.v.z = vz; if (!e.done && d < k.r + 1.25 && Math.abs(dy) < 2) { e.done = true; this.damage(e.hero ? e.k.dmg + 4 : e.type === 'fast' ? 12 : 18, e.p.x, e.p.z, 17); }
      const w = e.t > .1 && (e.p.x < A.x0 + r && vx < 0 || e.p.x > A.x1 - r && vx > 0 || e.p.z < A.z0 + r && vz < 0 || e.p.z > A.z1 - r && vz > 0); if (w && e.type !== 'fast' && !(e.hero && e.t < .3)) { this.set(e, 'tired'); e.v.x = -vx * .15; e.v.z = -vz * .15; this.emit('crashw', e); } else if (e.t > (e.hero ? .75 : e.type === 'fast' ? .62 : 1.9)) { this.set(e, 'move'); e.cd = .5; }
    } else if (e.st === 'wind') { face(12); const w = e.quick ? k.wind * .7 : e.left < 1 && boss ? .32 : k.wind; if (e.t > w) { this.set(e, 'swing'); e.done = false; e.quick = 0; if (e.mod === 'bomb' && d > 3.4) { e.done = true; e.bt = 1; this.emit('bomb', e); } else { e.bt = 0; this.emit('whoosh', e); } } }
    else if (e.st === 'swing') {
      const f = e.t < .16 && !e.bt ? (d > 1.5 ? (e.va === 2 ? 15 : 11) : 2) : 0; vx = Math.sin(e.yaw) * f; vz = Math.cos(e.yaw) * f;
      if (!e.done && e.t > .07 && e.t < .22 && d < k.r + 1.5 && Math.abs(dy) < 1.7) { e.done = true; this.damage(k.dmg, e.p.x, e.p.z, e.type === 'goon' ? 7 : 11, e); }
      if (e.t > (e.type === 'heavy' ? .75 : .42)) { if ((boss || e.type === 'fast' || e.type === 'iron' || e.hero) && e.left-- > 0 && d < 5) this.set(e, 'wind'); else { this.set(e, e.type === 'heavy' ? 'tired' : 'move'); e.cd = boss ? .95 : (e.mod === 'bomb' ? 2 : 1.1) + rnd() * 1.3; } }
    } else if (e.st === 'broken') { const q = Math.exp(-dt * 5); e.v.x *= q; e.v.z *= q; if (e.t > (BIG(e) || e.hero ? 2.8 : 2.3)) { this.set(e, 'move'); e.cd = .9; e.hits = 0; } }
    else if (e.st === 'tired') { if (e.t > (e.type === 'iron' ? 3.1 : boss ? 2.4 : 1.1)) { this.set(e, 'move'); e.cd = .8; e.hits = 0; } }
    else if (e.st === 'aim') {
      if (e.t < k.wind - .22) { face(10); e.ax = p.x; e.ay = p.y + 1; e.az = p.z; }
      if (e.t > k.wind) { const l = hyp(d, dy) || 1, blk = ray(e.p.x, e.p.y + 1.4, e.p.z, dx / l, (dy - .4) / l, dz / l, l - .8); const miss = blk || hyp(p.x - e.ax, p.y + 1 - e.ay, p.z - e.az) > 1.7; this.emit('shot', e, miss); if (!miss) this.damage(k.dmg, e.p.x, e.p.z, 6, e); this.set(e, 'move'); e.cd = 1.8 + rnd() * 1.6; }
    } else if (e.st === 'hit') { const q = Math.exp(-dt * 4); e.v.x *= q; e.v.z *= q; vx = e.v.x; vz = e.v.z; if (e.t > .5) { this.set(e, 'move'); e.cd = Math.max(e.cd * .5, rnd() * .5); } }
    else if (e.st === 'crouch') { face(10); if (e.t > .55) { this.set(e, 'leap'); e.v.y = 15; e.lx = clamp((p.x - e.p.x), -14, 14); e.lz = clamp((p.z - e.p.z), -14, 14); this.emit('leap', e); } }
    else if (e.st === 'leap') { vx = e.lx; vz = e.lz; if (e.t > .2 && e.ground && e.land) { e.land = 0; this.set(e, 'move'); e.cd = 1.2; this.emit('heroland', e); } else if (e.t > .2 && e.ground) { this.set(e, 'tired'); this.rings.push({ x: e.p.x, y: e.p.y, z: e.p.z, r: 1 }); this.emit('slam', e); } }
    if (!e.dead) { const a = e.st === 'hit' || e.st === 'broken' || e.st === 'leap' || e.st === 'evade' || e.st === 'floor' ? 1 : 1 - Math.exp(-dt * 9); if (e.st !== 'hit' && e.st !== 'broken' && e.st !== 'evade' && e.st !== 'floor') { e.v.x += (vx - e.v.x) * a; e.v.z += (vz - e.v.z) * a; } }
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
