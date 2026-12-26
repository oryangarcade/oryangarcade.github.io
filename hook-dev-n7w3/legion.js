// 적 부대: 구역을 지키거나 되찾으러 오는 경비대 수십 명. 왕의 군대와 진짜로 부딪치고, 왕의 칼에는 한꺼번에 날아간다
import * as THREE from 'three';
import { P as G, road } from './city.js';
import { obsidian } from './palace.js';
const hyp = Math.hypot, rnd = Math.random, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ang = a => Math.atan2(Math.sin(a), Math.cos(a));
const N = 84;
export class Legion {
  constructor(o) { Object.assign(this, o); this.on = false; this.U = []; this.o = new THREE.Object3D(); this.res = 0; this.dead = 0; this.ko = 0; this.scan = 0; this.panic = 0; this.q = [];
    const h = this.folk.hit; this.folk.hit = (...a) => { if (this.on) this.hit(...a); return h.apply(this.folk, a); }; } // 시민을 치는 모든 공격이 적 부대에도 닿는다
  build() {
    if (!this.pal.g) this.pal.build(); const m = this.mt = obsidian({ v: 0, morph: 1 }); // 같은 갑옷 틀에 남색과 은색
    m.vertexShader = m.vertexShader.replace('c=color;', 'c=color;if(c.r>1.)c=mix(vec3(.55,1.35,2.3),vec3(2.6,.55,.12),uDn);else if(c.r>.3)c=mix(vec3(.62,.76,.95),vec3(.78,.50,.22),uDn);else c=mix(vec3(.11,.21,.48),vec3(.42,.07,.05),uDn);').replace('float k0=smoothstep(0.,1.,aS);', 'float k0=1.;');
    m.uniforms.uDn = { value: 0 }; m.vertexShader = 'uniform float uDn;' + m.vertexShader; const mk = lo => { const b = this.pal.soldier(lo), g = new THREE.BufferGeometry(); for (const k in b.attributes) g.setAttribute(k, b.attributes[k]); const A = [['aS', 1], ['aL', 1], ['aP', 4]].map(([k, n]) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * n), n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }), I = new THREE.InstancedMesh(g, m, N); I.frustumCulled = false; I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); I.visible = false; this.scene.add(I); return { m: I, A, n: 0 }; }; this.L = [mk(0), mk(1)];
    for (let i = 0; i < N; i++) this.U.push({ i, leg: 1, type: 'leg', on: 0, dead: true, p: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 }, yaw: 0, hp: 0, h: 0, t: 0, s: 0, cd: 0, thr: 0, low: 0, e: null, ph: rnd() * 6, an: 0, j: rnd() - .5, tl: 0 });
  }
  // 네거리에서 뻗은 길 가운데 왕한테서 먼 쪽부터 나온다
  start(z, tot) {
    if (!this.L) this.build(); this.stop(); this.z = z; this.on = true; this.tot = this.res = tot; this.dead = this.ko = 0; this.panic = 0; this.tg = 0; const p = this.P.p, x = Math.round(z.x / G), k = Math.round(z.z / G), D = []; this.mt.uniforms.uDn.value = z.den ? 1 : 0; if (z.D) D.push(...z.D); else { if (road(1, k, x)) D.push([1, 0]); if (road(1, k, x - 1)) D.push([-1, 0]); if (road(0, x, k)) D.push([0, 1]); if (road(0, x, k - 1)) D.push([0, -1]); }
    D.sort((a, b) => (a[0] * (p.x - z.x) + a[1] * (p.z - z.z)) - (b[0] * (p.x - z.x) + b[1] * (p.z - z.z))); this.D = D.slice(0, 3); this.sp = 0;
  }
  stop() { this.on = false; for (const u of this.U) if (u.on) { u.on = 0; u.dead = true; } if (this.L) for (const L of this.L) L.m.visible = false; }
  get left() { return this.on ? this.tot - this.dead : 0; }
  get live() { let n = 0; for (const u of this.U) if (u.on && !u.dead) n++; return n; }
  // 한 줄에 여섯씩 발맞춰 들어온다
  troop() {
    const F = this.U.filter(u => !u.on), n = Math.min(12, this.res, F.length); if (n < Math.min(6, this.res)) return; const d = this.D[this.sp++ % this.D.length], z = this.z, r0 = 36 + rnd() * 4; for (let i = 0; i < n; i++) { const u = F[i], r = r0 + Math.floor(i / 6) * 1.7, l = (i % 6 - 2.5) * 1.75; Object.assign(u, { on: 1, dead: false, hp: 3, t: 0, s: 0, h: .001, e: null, low: 0, thr: 0, cd: rnd(), tl: 0, an: 0, fly: 0, ei: i }); u.p.x = z.x + d[0] * r + d[1] * l; u.p.z = z.z + d[1] * r + d[0] * l; u.p.y = 0; u.yaw = Math.atan2(-d[0], -d[1]); this.res--; }
    this.puff(z.x + d[0] * r0, .1, z.z + d[1] * r0, 0, 1, 0, 6, z.den ? '#ff6a2a' : '#9fd0ff');
  }
  hurt(u, d, dx, dz, pw, king) {
    if (u.dead || !u.on) return false; u.hp -= d * (this.panic > 0 ? 2 : 1); u.fl = 1; if (u.hp > 0) { const l = hyp(dx, dz) || 1; u.v.x += dx / l * 3; u.v.z += dz / l * 3; return false; }
    u.dead = true; u.t = 0; const l = hyp(dx, dz) || 1, k = king ? 1 : .35; u.v.x = dx / l * (5 + rnd() * 4) * pw * k; u.v.z = dz / l * (5 + rnd() * 4) * pw * k; u.v.y = (3.5 + rnd() * 3.5) * Math.min(1.7, pw) * k; u.spn = (rnd() - .5) * 9 * k; this.dead++; if (king) this.ko++; return true;
  }
  // 왕의 공격: 부채꼴 안의 적이 한꺼번에 날아간다
  hit(x, y, z, r, yaw, cone, pw = 1) {
    let n = 0; const R = r * 1.45, s = Math.sin(yaw), c = Math.cos(yaw), cn = cone < 1 ? Math.min(cone, 0) : 1, C = this.C; for (const u of this.U) { if (!u.on || u.dead || u.h < .3) continue; const dx = u.p.x - x, dz = u.p.z - z, d = hyp(dx, dz); if (d > R || Math.abs(u.p.y - y) > 3 || cone < 1 && d > 1.2 && (dx * s + dz * c) / d < cn) continue; if (this.hurt(u, 9, dx + s * 2, dz + c * 2, pw * 1.15, 1)) { n++; if (n < 5) this.burst(u.p.x, u.p.y + 1.1, u.p.z, 9, 8, this.z.den ? [2.4, .7, .15] : [.7, 1.3, 2.2], .28, .4, .3); } }
    if (n) { C.combo += n; C.since = 0; C.focus = Math.min(100, C.focus + n * .8); this.snd.play('hit', 1); if (n > 2) this.snd.play('slam'); this.quake(.15 + Math.min(.7, n * .06)); const k = Math.floor(this.ko / 50); if (k > (this.tg || 0)) { this.tg = k; this.pop(`${k * 50}명 돌파!`); this.snd.play('perfect'); } } return n;
  }
  scare(t) { this.panic = Math.max(this.panic, t); }
  update(dt, t, cam, play) {
    if (!this.on) return; this.mt.uniforms.uT.value = t % 2000; if (!play) dt = 0; const P = this.P, p = P.p, A = this.army, S = A.on ? A.S : [], guard = A.cmd.ring; this.panic = Math.max(0, this.panic - dt); if (dt && this.res > 0 && (this.ct = (this.ct || 0) - dt) < 0) { this.ct = this.live < 30 ? .45 : 1.6; this.troop(); }
    if (dt && (this.scan -= dt) < 0) { this.scan = .4; for (const s of S) s.un = 0; let kn = 0; for (const u of this.U) { if (!u.on || u.dead) continue; if (u.e && (u.e === p ? hyp(p.x - u.p.x, p.z - u.p.z) > 15 : u.e.h < .8 || u.e.dn > 0)) u.e = null; if (u.e === p) kn++; else if (u.e) u.e.un++; }
      for (const u of this.U) { if (!u.on || u.dead || u.e && u.e !== p && hyp(u.e.x - u.p.x, u.e.z - u.p.z) < 5) continue; const dk = hyp(p.x - u.p.x, p.z - u.p.z); if (u.e !== p && kn < 7 && dk < 11 && Math.abs(p.y - u.p.y) < 3) { if (u.e) u.e.un--; u.e = p; kn++; continue; } let b = null, bd = 38 * 38; for (const s of S) if (s.h > .9 && !(s.dn > 0) && (s.un || 0) < 2) { const d = (s.x - u.p.x) ** 2 + (s.z - u.p.z) ** 2 + (s.un || 0) * 9; if (d < bd) { bd = d; b = s; } } if (b && b !== u.e) { if (u.e && u.e !== p) u.e.un--; else if (u.e === p) kn--; u.e = b; b.un = (b.un || 0) + 1; u.sd = rnd() * 6.28; } } }
    this.qi = (this.qi || 0) + 1; const run = this.panic > 0; let mv = 0; for (const u of this.U) {
      if (!u.on) continue; u.t += dt; u.fl = Math.max(0, (u.fl || 0) - dt * 6); if (u.dead) { u.v.y -= 22 * dt; u.p.x += u.v.x * dt; u.p.z += u.v.z * dt; u.p.y = Math.max(0, u.p.y + u.v.y * dt); if (u.p.y <= 0) { u.v.x *= Math.exp(-dt * 7); u.v.z *= Math.exp(-dt * 7); u.spn *= Math.exp(-dt * 7); } u.yaw += (u.spn || 0) * dt; u.tl = Math.min(1.5, u.tl + dt * 6.5); if (u.t > 1.5) u.h -= dt * 1.6; if (u.h <= 0) u.on = 0; continue; }
      if (u.h < 1) u.h = Math.min(1, u.h + dt * 2.5); const e = u.e, ex = e ? e.x : this.z.x, ez = e ? e.z : this.z.z; let dx = ex - u.p.x, dz = ez - u.p.z, d = hyp(dx, dz) || .01; const stop = e === p ? 2.3 : e ? 1.75 : 6; let want = d < stop ? 0 : Math.min(6.4, 2.4 + d * .5), f = Math.atan2(dx, dz); if (run && e) { want = 5.5; dx = -dx; dz = -dz; f += PI; }
      u.s += (want - u.s) * (1 - Math.exp(-dt * 6)); let vx = dx / d * u.s + u.v.x, vz = dz / d * u.s + u.v.z; u.v.x *= Math.exp(-dt * 6); u.v.z *= Math.exp(-dt * 6); // 서로 겹치지 않게 밀어낸다
      for (let k = 1; k < 9; k++) { const o = this.U[(u.i + k * 7 + this.qi * 3) % N]; if (o === u || !o.on || o.dead) continue; const ax = u.p.x - o.p.x, az = u.p.z - o.p.z, q = ax * ax + az * az; if (q < 1.3 && q > .0001) { const g = (1.14 - Math.sqrt(q)) * 7 / Math.sqrt(q); vx += ax * g; vz += az * g; } } { const ax = u.p.x - p.x, az = u.p.z - p.z, q = hyp(ax, az); if (q < 1.25 && p.y < 2) { vx += ax / (q || 1) * 8; vz += az / (q || 1) * 8; } }
      const nx = u.p.x + vx * dt, nz = u.p.z + vz * dt; if ((u.i + this.qi) % 5 || !A.solid(nx + dx / d * .5, 0, nz + dz / d * .5)) { u.p.x = nx; u.p.z = nz; } if (u.s > .5) mv++; u.yaw += ang(f - u.yaw) * (1 - Math.exp(-dt * 8)); u.ph += dt * (4 + u.s * 1.2); const near = e && d < stop + .7 && !run; u.low += ((e && d < 7 ? 1 : 0) - u.low) * (1 - Math.exp(-dt * 7)); u.thr = Math.max(0, u.thr - dt * 3);
      if (near && dt && (u.cd -= dt) < 0) { u.cd = e === p ? 1.7 + rnd() * 1.8 : 1.0 + rnd() * .9; u.thr = 1; if (e === p) { if (P.inv <= 0 && Math.abs(p.y - u.p.y) < 1.6) this.C.damage(5, u.p.x, u.p.z, 3, null); } else if (!(guard && rnd() < .6)) { e.lp = (e.lp ?? 3) - 1; if (e.lp <= 0) { e.lp = 3; e.dn = 5; e.e = null; A.lost = (A.lost || 0) + 1; if (rnd() < .4) this.burst(e.x, 1, e.z, 7, 4, [.9, .5, .12], .3, .5); } } }
    }
    if (dt && (this.st = (this.st || 0) - dt) < 0 && this.live > 12) { this.st = .22 + rnd() * .3; if (hyp(p.x - this.z.x, p.z - this.z.z) < 60) this.snd.play('clank', .25 + rnd() * .2); } this.draw(cam);
  }
  draw(cam) {
    const o = this.o, [A, B] = this.L, e = cam.matrixWorld.elements, cx = e[12], cy = e[13], cz = e[14], fx = -e[8], fy = -e[9], fz = -e[10], kx = this.P.p.x - cx, kz = this.P.p.z - cz, kl = hyp(kx, kz) || 1; A.n = B.n = 0; o.rotation.order = 'YXZ';
    for (const u of this.U) { if (!u.on || u.h <= 0) continue; const dx = u.p.x - cx, dy = u.p.y + 1 - cy, dz = u.p.z - cz, d = hyp(dx, dy, dz); if (d > 4 && dx * fx + dy * fy + dz * fz < d * .3) continue; const al = (dx * kx + dz * kz) / kl, la = Math.abs(dx * kz - dz * kx) / kl; if (kl < 14 && !u.dead && (al > -1 && al < kl - 1.6 && la < 1.1 || hyp(dx, dz) < 1.8)) u.bl = Math.min(1, (u.bl || 0) + .2); else u.bl = Math.max(0, (u.bl || 0) - .1); if (u.bl > .95) continue;
      const L = d < (this.army.world.q ? 15 : 6) ? A : B, n = L.n++, h = Math.min(1, u.h) * (1 - u.bl); o.position.set(u.p.x, u.p.y + .02 - (1 - h) * (u.dead ? .5 : 2.1) + (u.dead ? .12 * Math.min(1, u.tl) : 0), u.p.z); o.rotation.set(u.dead ? -u.tl : .05 * clamp(u.s / 4, 0, 1) + u.thr * .1, u.yaw, u.fl * .12 * u.j); const w = 1 + u.j * .08; o.scale.setScalar(w); o.updateMatrix(); L.m.setMatrixAt(n, o.matrix); L.A[0].array[n] = 1; L.A[1].array[n] = 0; const Q = L.A[2].array; Q[n * 4] = u.ph % 628.3185; Q[n * 4 + 1] = u.dead ? .6 : clamp(u.s / 3.4, 0, 1.2); Q[n * 4 + 2] = u.dead ? 0 : u.low; Q[n * 4 + 3] = Math.sin(Math.min(1, u.thr) * PI); }
    for (const L of this.L) { L.m.count = L.n; L.m.visible = L.n > 0; if (L.n) for (const a of [L.m.instanceMatrix, ...L.A]) { a.clearUpdateRanges(); a.addUpdateRange(0, L.n * a.itemSize); a.needsUpdate = true; } }
  }
}
