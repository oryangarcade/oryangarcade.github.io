// 랜드마크 실내에서 벌어지는 일: 부서지는 의자와 책상, 강남역 열차, 음악당 조명, 책장에서 쏟아지는 책
import * as THREE from 'three';
import { boxesIn } from './city.js';
import { INS } from './insdat.js';
const hyp = Math.hypot, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, BOOK = [[.35, .10, .08], [.10, .18, .32], [.12, .28, .14], [.50, .44, .30], [.42, .20, .10]];
export const DOORX = [-21.72, -13.02, -4.32, 4.38, 13.08, 21.78], TR = { T: 27 }; // 열차가 한 번 오가는 시간
// 열차 시각: x 밀린 거리, o 문이 열린 정도
export function train(t) { const u = t % TR.T; if (u < 5) { const k = 1 - u / 5; return { x: -130 * k * k * k, o: 0, u }; } if (u < 17) return { x: 0, o: clamp(Math.min(u - 5.6, 16.4 - u) * 1.6, 0, 1), u }; const k = Math.max(0, (u - 17.4) / 5.6); return { x: k < 1 ? 130 * k * k * k : 999, o: 0, u }; }
export class Indoor {
  constructor(o) { Object.assign(this, o); this.k = null; this.sT = 0; this.cd = 0; this.t = 0; this.L = []; this.out = 0; }
  get stage() { const c = this.D.cur; return c && c.s && c.s.rig ? c : null; }
  // 부서진 가구를 되돌린다
  mend(g) { for (const b of g.userData.br || []) if (b.dead) { b.dead = 0; const p = g.userData.mesh.geometry.attributes.position; p.array.set(b.keep, b.a * 3); b.keep = null; p.needsUpdate = true; if (b.bx) { b.bx.y1 = b.y1; b.bx = null; } } }
  crush(g, b, dx, dz, f = 6) {
    const m = g.userData.mesh, p = m.geometry.attributes.position, R = INS[this.k].r, X = R[0] + b.x, Z = R[2] + b.z, Y = R[1] + (b.y || 0); b.dead = 1; b.keep = p.array.slice(b.a * 3, b.b * 3); p.array.fill(0, b.a * 3, b.b * 3); for (let i = b.a * 3 + 1; i < b.b * 3; i += 3) p.array[i] = -30; p.addUpdateRange?.(b.a * 3, (b.b - b.a) * 3); p.needsUpdate = true;
    for (const o of boxesIn(X - .2, Z - .2, X + .2, Z + .2)) if (o.y0 > Y - .3 && o.y1 < Y + 1.3 && o.y1 > Y + .5 && o.x1 - o.x0 < 1.7 && o.z1 - o.z0 < 1.7) { b.bx = o; b.y1 = o.y1; o.y1 = o.y0; }
    const l = hyp(dx, dz) || 1, n = { chair: 2, seat: 1, table: 4, bench: 4, sofa: 4 }[b.k] || 2; if (this.phys.ok && this.phys.items.length < this.phys.cap - 8) for (let i = 0; i < n; i++) this.phys.add('plank', X + (rnd() - .5) * b.r, Y + .4 + rnd() * .5, Z + (rnd() - .5) * b.r, { x: dx / l * f * (.4 + rnd() * .7) + (rnd() - .5) * 4, y: 2.5 + rnd() * 4, z: dz / l * f * (.4 + rnd() * .7) + (rnd() - .5) * 4 }, { x: rnd() * 14, y: rnd() * 14, z: rnd() * 14 }, rnd() * 6);
    this.fx.dust(X, Y + .1, Z, b.k === 'seat' ? 3 : 6, .9); if (this.sT <= 0) { this.sT = .07; this.snd.play('crack'); if (n > 2) this.snd.play('slam', .7); } }
  // (x,z) 둘레의 가구를 부순다
  hit(x, y, z, r, dx, dz, f) { const g = this.k && this.rooms.m[this.k]; if (!g || !g.userData.br) return 0; const R = INS[this.k].r; let n = 0; for (const b of g.userData.br) if (!b.dead && Math.abs(R[1] + (b.y || 0) - y) < 1.6) { const ex = R[0] + b.x - x, ez = R[2] + b.z - z; if (ex * ex + ez * ez < (r + b.r * .5) ** 2) { this.crush(g, b, dx || ex, dz || ez, f); if (++n > 5) break; } } return n; }
  books(x, y, z, nx, nz, n = 10) { this.snd.play('slam', .5); for (let i = 0; i < n; i++) this.fx.put(x + (rnd() - .5) * 1.4, y + rnd() * 1.6, z + (rnd() - .5) * 1.4, .11 + rnd() * .05, .10, BOOK[rnd() * 5 | 0], 1.1 + rnd() * .5, nx * (1 + rnd() * 3) + (rnd() - .5) * 2, 1 + rnd() * 3, nz * (1 + rnd() * 3) + (rnd() - .5) * 2, 1, .98); for (let i = 0; i < 5; i++) this.fx.put(x, y + 1, z, .10, .10, [.62, .58, .48], 1.8, nx * rnd() * 3 + (rnd() - .5) * 3, 2 + rnd() * 2, nz * rnd() * 3 + (rnd() - .5) * 3, .25, .96); }
  /* ---------- 강남역 ---------- */
  sub(dt, t) {
    const g = this.rooms.m.sub, R = INS.sub.r, T = train(t), ud = g.userData; if (ud.train) { ud.train.position.x = T.x; ud.train.visible = Math.abs(T.x) < 100; ud.leaf.forEach((m, i) => { m.position.x = DOORX[i >> 1] + (i % 2 ? 1 : -1) * (.33 + T.o * .62); }); }
    if (this.k !== 'sub') return; const p = this.P.p; if (this.u0 !== undefined) { if (T.u < this.u0) { this.snd.play('beep'); if (this.C.near || this.stageT) this.pop('열차가 들어온다'); } if (T.o > 0 && !this.o0) { this.snd.play('gate', 1.3); if (this.stageT) this.pop('문이 열렸다! 안으로 밀어 넣어'); } if (!T.o && this.o0) this.snd.play('gate', .8); if (T.u < 5 && rnd() < dt * 6) this.quake(.08); } this.u0 = T.u; this.o0 = T.o; this.stageT = this.D.cur && this.D.cur.s && this.D.cur.s.trn;
    if (T.o > .7) for (const e of this.C.E) if (!e.dead && e.arena && !e.hero && e.type !== 'boss' && ['juggle', 'floor', 'hit', 'broken', 'getup'].includes(e.st)) { const z = e.p.z - R[2], x = e.p.x - R[0]; if (z < 9.4 || z > 12) continue; const D = DOORX.find(q => Math.abs(q - x) < 1.7); if (D === undefined) continue; e.dead = true; e.gone = 1; e.st = 'down'; e.t = 0; e.hp = 0; e.v.x = (D - x) * 3; e.v.y = 2.5; e.v.z = 10; this.out++; this.snd.play('whoosh'); this.C.focus = Math.min(100, this.C.focus + 15); this.pop(['잘 가', '종점까지 푹 자', '다음 역에서 내려', '표는 끊었지?'][rnd() * 4 | 0]); this.C.emit('fled2', e); }
  }
  /* ---------- 음악당 조명 틀 ---------- */
  rigs(dt) {
    const g = this.rooms.m.sac; if (!g || !g.userData.rig) return; const c = this.stage, L = g.userData.rig, R = INS.sac.r; if (!c) { if (this.rg0) { this.rg0 = 0; for (const o of L) { o.position.y = o.userData.y; o.rotation.z = 0; o.userData.st = 0; } } return; } this.rg0 = 1;
    for (const o of L) { const u = o.userData; if (u.st === 1) { u.v += 30 * dt; o.position.y -= u.v * dt; o.rotation.z += dt * .5 * u.s; if (o.position.y < 1.35) { o.position.y = 1.35; u.st = 2; u.t = 0; const X = R[0] + o.position.x, Z = R[2] + o.position.z, Y = R[1] + 1.1; this.quake(1); this.snd.play('boom'); this.snd.play('glass'); this.fx.flash(X, Y + .6, Z, 5, [2.6, 2.0, 1.0]); this.burst(X, Y + .4, Z, 60, 13, [2.8, 2.0, .9], .5, .7, .5); this.hit(X, Y, Z, 2.6, 0, 0, 9); let n = 0; for (const e of this.C.E) if (!e.dead && e.arena && hyp(e.p.x - X, e.p.z - Z) < 3.1) { n++; if (e.hero || e.type === 'boss') { this.C.hurtE(e, Math.min(e.hp - 1, e.max * .22), e.p.x - X, e.p.z - Z, 3, 0, false); e.po = 0; this.C.set(e, 'broken'); this.C.emit('break', e); } else this.C.hurtE(e, 40, e.p.x - X, e.p.z - Z, 9, 7, true); } this.pop(n ? '정통으로 맞았다!' : '빗나갔어'); } }
      else if (u.st === 2 && (u.t += dt) > 15) { u.st = 3; } else if (u.st === 3) { o.position.y = Math.min(u.y, o.position.y + dt * 2.2); o.rotation.z *= 1 - dt; if (o.position.y >= u.y) u.st = 0; } }
  }
  // 갈고리로 당길 수 있는 조명: 보스와 가장 가까운 것
  hk() { const c = this.stage; if (!c || this.k !== 'sac') return null; const g = this.rooms.m.sac, R = INS.sac.r, e = this.C.E.find(e => !e.dead && (e.hero || e.type === 'boss')); let b = null, d = 1e9; for (const o of g.userData.rig) if (!o.userData.st) { const q = e ? hyp(R[0] + o.position.x - e.p.x, R[2] + o.position.z - e.p.z) : 0; if (q < d) { d = q; b = o; } } if (!b) return null; this.b = this.tug.on ? this.b : b; b = this.b; return { x: R[0] + b.position.x, y: R[1] + b.position.y, z: R[2] + b.position.z, R: 26, t: d < 3 ? '지금! 조명 떨어뜨리기' : '조명 떨어뜨리기', D: .55, see: 0 }; }
  hkDone() { const o = this.b; if (!o) return; o.userData.st = 1; o.userData.v = 1; o.userData.s = rnd() < .5 ? -1 : 1; this.snd.play('crack'); this.snd.play('clank', 1); const R = INS.sac.r; this.burst(R[0] + o.position.x, R[1] + o.position.y, R[2] + o.position.z, 24, 6, [3, 2, .8], .3, .5, .4); }
  update(dt, t, k) {
    this.sT -= dt; this.cd -= dt; const p = this.P.p, m = this.rooms.m; { const s = this.D.cur && this.D.cur.s, q = s && s.emp; this.folk.clear(q ? this.ROOM[q] : null); } { let c = 0; if (this.k && k === this.k) for (const b of [INS[k].r, ...INS[k].c]) if (Math.abs(p.x - b[0]) < b[3] + .4 && Math.abs(p.z - b[2]) < b[5] + .4) c = Math.max(c, b[1] + b[4]); this.P.rm = c; if (this.k !== this.kb) { const B = this.k ? [INS[this.k].r, ...INS[this.k].c, ...INS[this.k].g] : null; this.kb = this.k; this.P.inB = B && ((x, y, z) => B.some(b => Math.abs(x - b[0]) < b[3] && Math.abs(z - b[2]) < b[5] && y > b[1] - .5 && y < b[1] + b[4])); } } if (m.sub && m.sub.visible) this.sub(dt, t); this.rigs(dt); this.tug.any = !!(this.stage && this.k === 'sac');
    if (k !== this.k) { if (k && m[k]) this.mend(m[k]); this.k = k && INS[k] ? k : null; } if (!this.k) return; const P = this.P;
    for (const e of this.C.E) if (e.arena && ['juggle', 'down', 'hit', 'leap', 'rush', 'swing'].includes(e.st) && e.t < 1.6) { const v = hyp(e.v.x, e.v.z); if (e.st === 'swing' ? e.t < .2 && (e.type === 'heavy' || e.type === 'boss') : v > 4.2) this.hit(e.p.x + e.v.x * .03, e.p.y, e.p.z + e.v.z * .03, e.k.r + .25, e.v.x, e.v.z, v * .8); }
    if (P.st === 'atk' && P.t > .06 && P.t < .3 || P.st === 'strike') { const yw = this.hero.yaw; this.hit(p.x + Math.sin(yw) * 1.2, p.y, p.z + Math.cos(yw) * 1.2, .65, Math.sin(yw), Math.cos(yw), 7); if (this.cd < 0 && (this.k === 'coex' || this.k === 'jong')) { const w = this.wall(p, yw); if (w) { this.cd = .5; this.books(...w); } } }
    else if (P.speed > 15) this.hit(p.x, p.y, p.z, .5, P.v.x, P.v.z, P.speed * .5);
  }
  wall(p, yw) { const s = Math.sin(yw), c = Math.cos(yw); for (const o of boxesIn(p.x + s * 1.5 - .4, p.z + c * 1.5 - .4, p.x + s * 1.5 + .4, p.z + c * 1.5 + .4)) if (o.y1 - o.y0 > 5 && o.y0 < p.y + 1) return [p.x + s * 1.2, p.y + 1, p.z + c * 1.2, -s, -c, 12]; return null; }
  slam(x, y, z, r) { this.hit(x, y, z, r, 0, 0, 9); }
}
