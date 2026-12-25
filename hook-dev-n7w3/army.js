// 왕을 따라다니는 군대: 양옆으로 갈라선 행진 대열, 그림자에서 솟아오르고, 적이 보이면 창을 낮추고 달려든다
import * as THREE from 'three';
import { boxesIn, ray, hgt } from './city.js';
import { PAL } from './seoul.js';
import { obsidian } from './palace.js';
const hyp = Math.hypot, rnd = Math.random, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ang = a => Math.atan2(Math.sin(a), Math.cos(a));
const LAT = [3.3, 4.5, 5.7], ROW = 1.55, AHEAD = 1; // 한 줄에 여섯, 왕 옆에서 시작해 뒤로. 앞은 비워서 시야를 안 가린다
export class Army {
  constructor(o) { Object.assign(this, o); this.on = false; this.S = []; this.fw = 0; this.ph = 0; this.tr = []; this.air = 0; this.scan = 0; this.sal = null; this.nE = 0; this.o = new THREE.Object3D(); this.sT = 0; }
  build() {
    const pal = this.pal; if (!pal.g) pal.build(); const N = this.N = pal.arP.length; this.mt = obsidian({ v: .5, morph: 1 });
    const mk = lo => { const b = pal.soldier(lo), g = new THREE.BufferGeometry(); for (const k in b.attributes) g.setAttribute(k, b.attributes[k]); const A = [['aS', 1], ['aL', 1], ['aP', 4]].map(([k, n]) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * n), n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }), m = new THREE.InstancedMesh(g, this.mt, N); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.visible = false; this.scene.add(m); return { m, A, n: 0 }; };
    this.L = [mk(0), mk(1)]; for (let k = 0; k < N; k++) this.S.push({ k, x: 0, y: 0, z: 0, yaw: 0, h: 0, v: 0, s: 1, ph: rnd() * .5 - .25, low: 0, thr: 0, cd: rnd(), e: null, ok: 1, alt: 0, wait: 0, j: Math.sin(k * 12.9) * .5, gy: 0 });
  }
  // 불러낸다: 경복궁 가까이면 마당의 병사들이 그대로 걸어 나오고, 멀면 그림자에서 솟아오른다
  call(near) {
    if (!this.L) this.build(); this.on = true; this.fw = this.hero.yaw; this.tr.length = 0; this.scan = 0; const p = this.P.p; for (const s of this.S) { s.e = null; s.alt = 0; s.ok = 0; s.lt = 0; if (near) { const a = this.pal.as[s.k]; s.x = PAL.x + a.x; s.z = a.z; s.y = s.gy = 0; s.yaw = a.y; s.h = 1; s.s = a.s; s.wait = 0; s.ok = 1; } else { s.h = 0; s.x = p.x; s.z = p.z; s.y = p.y; s.wait = .15 + rnd() * .3 + Math.floor(s.k / 6) * .045; } }
  }
  leave(near) { this.on = false; if (near && this.L) for (const s of this.S) { const a = this.pal.as[s.k]; if (s.h > .5 && Math.abs(s.y) < 1) { a.x = s.x - PAL.x; a.z = s.z; a.y = s.yaw; a.s = s.s; } } else this.gone = 1; }
  solid(x, y, z) { for (const o of boxesIn(x - .3, z - .3, x + .3, z + .3)) if (o.y0 < y + 1.5 && o.y1 > y + .45) return true; for (const q of this.world.pk) if (q.y1 && Math.abs(q.x - x) < (q.a || 1) + .3 && Math.abs(q.z - z) < (q.b || 1) + .3 && y < q.y1) return true; return false; }
  floor(x, y, z) { const q = ray(x, y + 1.7, z, 0, -1, 0, 4.6); if (q && q.ny > .5) return q.y; const h = hgt(x, z); return Math.abs(h - y) < 2.6 ? h : null; }
  // 왕이 지나온 길 위의 자리
  back(d) { const T = this.tr; for (let i = T.length - 1; i > 0; i--) { const a = T[i], b = T[i - 1], l = hyp(a.x - b.x, a.z - b.z) || .01; if (d <= l) return { x: a.x + (b.x - a.x) * d / l, z: a.z + (b.z - a.z) * d / l, y: a.y, f: Math.atan2(a.x - b.x, a.z - b.z) }; d -= l; } const e = T[0]; if (!e) return null; const f = T.length > 1 ? Math.atan2(T[1].x - e.x, T[1].z - e.z) : this.fw; return { x: e.x - Math.sin(f) * d, z: e.z - Math.cos(f) * d, y: e.y, f }; }
  slot(s, yard) {
    const p = this.P.p, k = s.k, c = this.cmd, O = this.tg ||= { x: 0, z: 0, y: 0, f: 0 }; if (yard) { const [x, z] = this.pal.arP[k]; O.x = PAL.x + (c.path ? x + Math.sign(x) * 11.5 : x); O.z = z; O.y = 0; O.f = c.path ? -Math.sign(x) * 1.2 : 0; return O; }
    if (c.ring) { let i = k, R = 0, n = 0; for (;; R++) { n = Math.floor((4.6 + R * 1.7) * 2 * PI / 1.55); if (i < n) break; i -= n; } const r = 4.6 + R * 1.7, a = (i + (R % 2) * .5) / n * 2 * PI; O.x = p.x + Math.sin(a) * r; O.z = p.z + Math.cos(a) * r; O.y = p.y; O.f = a + (this.nE ? 0 : PI); return O; }
    const row = Math.floor(k / 6), c6 = k % 6, sd = c6 < 3 ? -1 : 1, i = c6 % 3; let l = LAT[i] + (c.path ? 2.6 : 0); if (s.alt) l = 1.15 + i * .66; const d = (row - AHEAD) * ROW + (i % 2) * .4; let B = null; if (d > 4) B = this.back(d); if (!B) { const f = this.fw; B = { x: p.x - Math.sin(f) * d, z: p.z - Math.cos(f) * d, y: p.y, f }; } O.x = B.x + Math.cos(B.f) * l * sd; O.z = B.z - Math.sin(B.f) * l * sd; O.y = B.y; O.f = B.f; return O;
  }
  update(dt, t, play, cam, king, rush, hide) {
    if (!this.L) return; const P = this.P, p = P.p, S = this.S, C = this.C; this.world.yield = null; if (!king) { this.on = false; this.gone = 0; for (const L of this.L) L.m.visible = false; return; }
    if (!this.on && !this.gone) { for (const L of this.L) L.m.visible = false; return; } this.mt.uniforms.uT.value = t % 2000; if (!play) dt = 0;
    const gnd = P.st === 'ground' || P.st === 'atk' || P.st === 'duo' || P.st === 'dodge', sp = hyp(P.v.x, P.v.z), away = !this.on || hide; this.air = gnd ? 0 : this.air + dt; const yard = !away && Math.abs(p.x - PAL.x) < 40 && p.z > 676 && p.z < 760 && p.y < 9;
    if (gnd && !away) { const L = this.tr[this.tr.length - 1]; if (!L || hyp(p.x - L.x, p.z - L.z) > .8) { if (L && (hyp(p.x - L.x, p.z - L.z) > 9 || Math.abs(p.y - L.y) > 2.5)) { this.tr.length = 0; this.fw = this.hero.yaw; } this.tr.push({ x: p.x, y: p.y, z: p.z }); if (this.tr.length > 70) this.tr.shift(); } if (sp > 1.2) this.fw += ang(Math.atan2(P.v.x, P.v.z) - this.fw) * (1 - Math.exp(-dt * 1.7)); }
    // 싸울 상대 나누기: 한 적에 몇 명씩만 붙는다
    if ((this.scan -= dt) < 0) { this.scan = .35; const cap = rush ? 12 : 6, lg = this.leg && this.leg.on ? this.leg.U : [], E = away ? [] : C.E.concat(lg).filter(e => !e.dead && e.type !== 'drone' && hyp(e.p.x - p.x, e.p.z - p.z) < (rush ? 60 : lg.length ? this.cmd.ring ? 12 : 44 : 30)); this.nE = E.length; for (const e of E) e.an = 0; for (const s of S) { if (s.e && (s.e.dead || !E.includes(s.e))) s.e = null; if (s.e) { if (s.e.an >= (s.e.leg ? 3 : cap)) s.e = null; else s.ei = s.e.an++; } } for (let r = 0; r < (lg.length ? 3 : 1); r++) for (const e of E) while (e.an < (e.leg ? r + 1 : cap)) { let b = null, bd = 34 ** 2; for (const s of S) if (!s.e && s.h > .9 && Math.abs(s.y - e.p.y) < 3) { const d = (s.x - e.p.x) ** 2 + (s.z - e.p.z) ** 2; if (d < bd) { bd = d; b = s; } } if (!b) break; b.e = e; b.ei = e.an++; }
      // 구경하던 시민들은 비켜 달아난다
      if (!away) for (const a of this.folk.A) if (a.on && !a.dead && !a.pin && !a.run && a.base !== 3) { const d = hyp(a.x - p.x, a.z - p.z); if (d < 24 && Math.abs(a.y - p.y) < 4 && rnd() < .30) { a.run = 3 + rnd() * 2.5; a.stay = 0; a.ra = Math.atan2(a.x - p.x, a.z - p.z) + (rnd() - .5) * .8; if (rnd() < .35) this.folk.bubble(a, 'army'); } } }
    if (this.sal != null && (this.sal += dt) > 4) this.sal = null; let mv = 0, vis = 0, puffs = 3; const vm = clamp(sp * 1.25 + 3.2, 4.6, 19); this.qi = (this.qi || 0) + 1; const kneel = this.cmd.kneel && sp < .6 && !this.nE;
    for (const s of S) {
      const T = this.slot(s, yard), D = hyp(T.x - s.x, T.z - s.z); let gx = T.x, gz = T.z, f = T.f, fight = 0;
      // 자리 살피기는 조금씩 나눠서
      if (!away && (s.k + this.qi) % 24 === 0 && !(this.air > .3)) { const y = this.floor(T.x, T.y, T.z), bad = y === null || Math.abs(y - T.y) > 1.7 || this.solid(T.x, y, T.z); if (bad && !yard) { if (!s.alt) s.alt = 1; else s.ok = 0; } else { s.ok = 1; s.ty = y ?? 0; if (s.alt && rnd() < .12) { s.alt = 0; } } if (s.h > .5) { const g = this.floor(s.x, s.y, s.z); if (g !== null) s.gy = g; if (this.solid(s.x, s.gy, s.z)) s.stuck = (s.stuck || 0) + 1; else s.stuck = 0; } }
      const far = away || s.dn > 0 || D > (s.e && s.e.leg ? 70 : 44) || !s.ok && D < 6 || s.stuck > 1 || Math.abs(T.y - s.y) > 3.2 && !this.air;
      if (s.dn > 0 && !s.h) { if ((s.dn -= dt) <= 0) { if (this.res0 > 0) { this.res0--; s.dn = 0; s.lp = 3; s.wait = rnd() * .5; } else if (this.leg && this.leg.on) s.dn = 1; else s.dn = 0; } continue; }
      if (far && s.h > 0) { if (s.h === 1 && puffs-- > 0 && dt) this.puff(s.x, s.y + .06, s.z, 0, 1, 0, 1.8, '#ffb52e'); s.h = Math.max(0, s.h - dt * 2.6); s.e = null; if (!s.h) { s.wait = .1 + Math.max(0, Math.floor(s.k / 6) * .035) + rnd() * .25; s.stuck = 0; s.ok = 0; } }
      else if (!s.h) { if (away || !gnd) continue;  if ((s.wait -= dt) < 0 && s.ok && D < 1e9) { s.x = T.x; s.z = T.z; s.y = s.gy = s.ty; s.yaw = f; s.h = .001; s.s = 1; s.v = 0; s.stuck = 0; if (puffs-- > 0) { this.puff(s.x, s.y + .06, s.z, 0, 1, 0, 2.2, '#ffb52e'); this.burst(s.x, s.y + .5, s.z, 5, 3, [.9, .5, .12], .3, .5); } } if (!s.h) continue; }
      else if (s.h < 1) s.h = Math.min(1, s.h + dt * 1.9);
      vis++; if (s.e) { const e = s.e, a = s.ei * 2.4 + 1, r = 1.75 + (s.ei > 5 ? 1.2 : 0); gx = e.p.x + Math.sin(a) * r; gz = e.p.z + Math.cos(a) * r; fight = 1; }
      const dx = gx - s.x, dz = gz - s.z, d = hyp(dx, dz) || .001, want = d < .12 || s.h < .6 || this.air > .4 && !fight ? 0 : Math.min(d * 3, fight ? 9.5 : vm + Math.min(5, d * .25)); s.v += (want - s.v) * (1 - Math.exp(-dt * 7)); if (s.v > .05 && s.s > .6) { const st = Math.min(d, s.v * dt); s.x += dx / d * st; s.z += dz / d * st; } s.y += (s.gy - s.y) * (1 - Math.exp(-dt * 9));
      if (s.v > .5) { mv++; if (d > .5) f = Math.atan2(dx, dz); } if (kneel && s.v < .5) f = Math.atan2(p.x - s.x, p.z - s.z); if (fight && d < 1.2) f = Math.atan2(s.e.p.x - s.x, s.e.p.z - s.z); s.yaw += ang(f - s.yaw) * (1 - Math.exp(-dt * 8)); s.low += ((fight ? 1 : 0) - s.low) * (1 - Math.exp(-dt * 8)); s.thr = Math.max(0, s.thr - dt * 3.2);
      if (fight && d < 1.3 && dt) { if ((s.cd -= dt) < 0) { s.cd = .8 + rnd() * .7; s.thr = 1; const e = s.e; if (!(e.at > t)) { e.at = t + (rush ? .22 : .36); const c0 = C.combo; if (e.leg) this.leg.hurt(e, rush ? 1.3 : .42, e.p.x - s.x || .1, e.p.z - s.z, 1); else C.hurtE(e, rush ? 4.2 : 2.4, e.p.x - s.x || .1, e.p.z - s.z, 3, 1.5, false); C.combo = c0; } } }
      const up = kneel && s.v < .3 ? 0 : 1; if (up !== s.s) { s.ud = s.ud > 0 ? s.ud - dt : s.u0 === up ? 0 : (s.u0 = up, .1 + hyp(s.x - p.x, s.z - p.z) * .03); if (!(s.ud > 0)) s.s += Math.sign(up - s.s) * Math.min(Math.abs(up - s.s), dt * 2.1); }
    }
    // 발맞춰 걷는다
    const tempo = clamp(sp > 1 ? sp * 1.15 + 3.2 : 6.6, 6.2, 13.5), p0 = this.ph; if (mv) this.ph += tempo * dt; if (mv > 12 && Math.floor(p0 / PI) !== Math.floor(this.ph / PI)) this.snd.play('march', Math.min(1, mv / 90));
    if (vis > 20 && !away && p.y < 9) this.world.yield = { x: p.x, z: p.z, r: 32 }; if (this.gone && !vis) this.gone = 0;
    this.draw(t, cam);
  }
  draw(t, cam) {
    const o = this.o, [A, B] = this.L, e = cam.matrixWorld.elements, cx = e[12], cy = e[13], cz = e[14], fx = -e[8], fy = -e[9], fz = -e[10], kx = this.P.p.x - cx, kz = this.P.p.z - cz, kl = hyp(kx, kz) || 1, kt = Math.min(.1, Math.max(0, t - (this.t0 ?? t))); this.t0 = t; A.n = B.n = 0; o.rotation.order = 'YXZ'; const sal = this.sal;
    for (const s of this.S) {
      if (s.h <= 0) continue; { const ax = s.x - cx, az = s.z - cz, al = (ax * kx + az * kz) / kl, la = Math.abs(ax * kz - az * kx) / kl, bl = kl < 14 && (al > -1 && al < kl - .3 && la < 1.55 || hyp(ax, az) < 2.6) ? 1 : 0; s.bl = (s.bl || 0) + (bl - (s.bl || 0)) * (1 - Math.exp(-kt * (bl ? 9 : 3))); } /* 카메라와 왕 사이에 선 병사는 그림자로 가라앉아 길을 터 준다 */ if (s.bl > .97) continue; const dx = s.x - cx, dy = s.y + 1 - cy, dz = s.z - cz, d = hyp(dx, dy, dz); if (d > 4 && dx * fx + dy * fy + dz * fz < d * .30 || d > 240) continue; const L = d < (this.world.q ? 17 : 7) ? A : B, n = L.n++, a = clamp(s.v / 3.4, 0, 1.25); let li = 0; if (sal != null) for (const q of [0, .8, 1.6]) { const u = (sal - 1.05 + .52 - Math.abs(s.j) * .05 - q) / .52; if (u > 0 && u < 1) li += .24 * Math.sin(Math.min(1, u / .72) * 1.571) * (u < .72 ? 1 : Math.max(0, 1 - ((u - .72) / .28) ** 2)); }
      const h = s.h * s.h * (3 - 2 * s.h) * (1 - s.bl), w = 1 + s.j * .08; o.position.set(s.x, s.y + .02 - (1 - h) * 2.15, s.z); o.rotation.set(.05 * a + s.thr * .10, s.yaw + Math.sin(t * .5 + s.k * 2.1) * .02, 0); o.scale.set(w, w * (1 + Math.sin(t * 1.6 + s.k) * .004), w); o.updateMatrix(); L.m.setMatrixAt(n, o.matrix); L.A[0].array[n] = s.s; L.A[1].array[n] = li * s.s; const P4 = L.A[2].array; P4[n * 4] = (this.ph + (s.e ? s.k * 1.7 : s.ph * .35)) % 628.3185; P4[n * 4 + 1] = a * s.s; P4[n * 4 + 2] = s.low; P4[n * 4 + 3] = Math.sin(Math.min(1, s.thr) * PI);
    }
    for (const L of this.L) { L.m.count = L.n; L.m.visible = L.n > 0; if (L.n) for (const a of [L.m.instanceMatrix, ...L.A]) { a.clearUpdateRanges(); a.addUpdateRange(0, L.n * a.itemSize); a.needsUpdate = true; } }
  }
}
