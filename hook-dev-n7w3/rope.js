// 갈고리로 거리 쓰기: 간판을 당겨 머리 위로 떨어뜨리고, 세워 둔 차와 포장마차를 끌어와 던진다
import * as THREE from 'three';
import { ray } from './city.js';
import { VEH, vehGeo } from './car.js';
import { MV } from './moves.js';
const hyp = Math.hypot, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const NAME = { sign: '간판 당기기', car: '차 던지기', stall: '포장마차 던지기' };
export class Rope {
  constructor(o) {
    Object.assign(this, o); this.tg = null; this.B = []; this.cd = 0; this.n = 0; const e = this.el = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;opacity:0;pointer-events:none;z-index:3'; e.innerHTML = '<div style="position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;gap:7px;white-space:nowrap;font-weight:800;font-size:15px;color:#fff;background:rgba(7,11,19,.78);border-radius:8px;padding:5px 11px;border:1px solid #ffb84a"><kbd style="position:static;transform:none;margin:0">C</kbd><span></span></div>'; if (this.touch) e.querySelector('kbd').remove(); document.getElementById('hud').append(e); this.lb = e.querySelector('span');
    this.rg = new THREE.RingGeometry(.86, 1, 44).rotateX(-Math.PI / 2); this.m4 = new THREE.Matrix4();
  }
  // 화면 가운데에 있는 것 중 당길 수 있는 것
  scan(I) {
    const p = this.P.p, c = I.cam, w = this.world, cp = Math.cos(I.pitch), fx = Math.sin(I.yaw) * cp, fy = Math.sin(I.pitch), fz = Math.cos(I.yaw) * cp, fight = this.C.near; let b = null, s = 1e9; const lim0 = fight ? .24 : .13;
    const test = (k, x, y, z, R, o, near = 3) => { const d = hyp(x - p.x, y - p.y - 1, z - p.z); if (d > R || d < near) return; const ex = x - c.x, ey = y - c.y, ez = z - c.z, l = hyp(ex, ey, ez), a = Math.acos(clamp((ex * fx + ey * fy + ez * fz) / l, -1, 1)); if (a > lim0 + .9 / l) return; const q = a * 50 + d * .22 + (k === 'sign' ? 0 : 2); if (q >= s) return; const X = x - p.x, Y = y - p.y - 1.3, Z = z - p.z, L = hyp(X, Y, Z), h = ray(p.x, p.y + 1.3, p.z, X / L, Y / L, Z / L, L - (k === 'sign' ? 1.1 : 2.6)); if (h) return; s = q; b = { k, x, y, z, o }; };
    if (p.y < 26) for (const m of [w.fb, w.sign]) { const a = m.instanceMatrix.array; for (let i = 0; i < m.count; i++) { const k = i * 16; if (a[k + 5] < .1 || Math.abs(a[k + 12] - p.x) > 26 || Math.abs(a[k + 14] - p.z) > 26 || a[k + 13] > p.y + 17) continue; test('sign', a[k + 12], a[k + 13], a[k + 14], 26, null); } }
    if (p.y < 9) { for (const m of w.pk) if (Math.abs(m.x - p.x) < 24 && Math.abs(m.z - p.z) < 24) test('car', m.x, .8, m.z, 24, m, 4); const st = w.kit.stall, a = st.instanceMatrix.array; for (let i = 0; i < st.count; i++) { const k = i * 16; if (Math.abs(a[k + 5]) < .1 || Math.abs(a[k + 12] - 25) < 1 && Math.abs(a[k + 14] - 123) < 1) continue; test('stall', a[k + 12], a[k + 13] + 1.3, a[k + 14], 22, { ry: Math.atan2(a[k + 8], a[k]) }, 3.5); } }
    return b;
  }
  // 던질 상대: 보고 있는 적, 없으면 가까운 적, 그것도 없으면 앞
  foe(I, x, z, R) { const C = this.C; let e = C.aimE(I); if (e && !e.car) return e; e = null; let b = R; for (const q of C.E) if (!q.dead && !q.un && (q.arena || q.type === 'drone')) { const d = hyp(q.p.x - x, q.p.z - z); if (d < b) { b = d; e = q; } } return e; }
  pull(I) {
    const t = this.tg, P = this.P, C = this.C; if (!t || !C.near && !this.react.dk.on || this.cd > 0 || ['ride', 'spin', 'strike', 'hurt', 'duo'].includes(P.st)) return false;
    if (t.k === 'sign') { const e = this.foe(I, t.x, t.z, 13), g = e ? { x: e.p.x + e.v.x * .35, y: e.arena ? e.arena.y : e.p.y, z: e.p.z + e.v.z * .35 } : { x: t.x + (P.p.x - t.x) * .55, y: P.p.y, z: t.z + (P.p.z - t.z) * .55 }; if (!this.wreck.sign(t.x, t.y, t.z, .7, g)) return false; this.cd = .7; if (e) this.arts.add('sign', 18, '간판 떨구기'); }
    else { const need = t.k === 'car' ? 30 : 16; if (C.focus < need) { this.pop(`집중이 모자라 (${need} 필요)`); this.snd.play('miss'); return true; } const e = this.foe(I, P.p.x, P.p.z, 34); C.focus -= need; this.cd = 1.3; this.launch(t, e, I); this.arts.add(t.k, 24, t.k === 'car' ? '차 던지기' : '포장마차 던지기'); this.crime?.(t.k === 'car' ? 'throw' : 'smash', t.x, t.z); }
    this.hero.fire({ x: t.x, y: t.y, z: t.z }); this.hero.hold = .4; if (['ground', 'atk'].includes(P.st)) { P.mv = MV.throw; P.tgt = null; P.atkT = .3; P.set('atk'); } this.hero.yaw = Math.atan2(t.x - P.p.x, t.z - P.p.z); this.snd.play('hook'); this.n++; this.tg = null; return true;
  }
  launch(t, e, I) {
    const w = this.world, g = new THREE.Group(); let R = 2.4, dm = 7; if (t.k === 'car') {
      const m = t.o, col = new THREE.Color(); w.park.getColorAt(m.i, col); while (col.r > 2) col.r -= 4; const E = w.park.instanceMatrix.array, yaw = Math.atan2(E[m.i * 16 + 8], E[m.i * 16 + 10]); w.broke.add(m.kk || Math.round(m.x * 4) + ',' + Math.round(m.z * 4)); w.pk = w.pk.filter(q => q !== m); w.mov = w.mov.filter(q => q !== m); w.put(w.park, m.i, m.x, -60, m.z, 1, 1, 1); w.park.instanceMatrix.needsUpdate = true;
      const mt = this.drv.mat.clone(); mt.onBeforeCompile = this.drv.mat.onBeforeCompile; mt.color.copy(col); const o = new THREE.Mesh(vehGeo(m.k), mt); o.position.y = -.7; g.add(o); g.rotation.y = yaw; g.mt = mt; R = 4.6; dm = 11;
    } else { const L = w.smash(t.x, 0, t.z, .4); if (!L.length) return; const o = new THREE.Mesh(w.kit.stall.geometry, w.fm); o.position.y = -1.3; g.add(o); g.rotation.y = t.o.ry; R = 3.6; dm = 7; this.react?.broke('stall', t.x, t.z, 0, 1); }
    const p = this.P.p; g.position.set(t.x, t.k === 'car' ? .7 : 1.3, t.z); this.scene.add(g); const T = e ? { x: e.p.x, y: e.arena ? e.arena.y : e.p.y, z: e.p.z } : { x: p.x + Math.sin(I.yaw) * 17, y: p.y, z: p.z + Math.cos(I.yaw) * 17 }, r = new THREE.Mesh(this.rg, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, .5), transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false })); r.position.set(T.x, T.y + .08, T.z); r.scale.setScalar(R); this.scene.add(r);
    this.B.push({ k: t.k, g, r, e, T, R, dm, t: 0, st: 0, a: g.position.clone(), h: new THREE.Vector3(t.x + (p.x - t.x) * .30, Math.max(p.y, 0) + 5.2, t.z + (p.z - t.z) * .30), w: [(rnd() - .3) * 3, (rnd() - .5) * 2, (rnd() - .5) * 3] }); this.snd.play('launch'); this.quake(.35); this.puff(t.x, .2, t.z, 0, 1, 0, 5, '#ffd9a0'); this.fx.dust(t.x, 0, t.z, 14, 2);
  }
  land(b) {
    const { x, z } = b.T, y = b.T.y, C = this.C; this.scene.remove(b.r); b.st = 2; b.t = 0; const c0 = C.combo; C.slam({ x, y, z }, b.R, b.dm); C.combo = Math.max(c0, C.combo); this.snd.play('slam'); this.quake(1); this.wreck.ground(x, y + .1, z, b.R * 1.5); this.fx.dust(x, y, z, 30, 3.4); this.wreck.spark(x, y + .5, z, 50); const n = this.folk.A.filter(a => a.on && !a.pin && !a.dead && hyp(a.x - x, a.z - z) < 22); for (const a of n) { a.run = 4; a.ra = Math.atan2(a.x - x, a.z - z); }
    if (b.k === 'car') { this.snd.play('boom'); this.snd.play('glass'); this.fx.boom(x, y + .4, z); this.wreck.ground(x, y + .1, z, 6, 3); this.phys.impulse(x, y, z, 7, 13, .6); b.g.mt.color.multiplyScalar(.16); b.g.position.set(x, y + .62, z); b.g.rotation.set((rnd() - .5) * .3 + (rnd() < .4 ? Math.PI : 0), rnd() * 6, (rnd() - .5) * .25); if (this.phys.ok) for (let i = 0; i < 6; i++) this.phys.add('scrap', x, y + 1, z, { x: (rnd() - .5) * 14, y: 5 + rnd() * 7, z: (rnd() - .5) * 14 }, { x: rnd() * 15, y: rnd() * 15, z: 0 }); }
    else { b.g.visible = false; if (this.phys.ok) for (let i = 0; i < 12; i++) this.phys.add(i < 8 ? 'plank' : i < 10 ? 'pipe' : 'awnp', x + rnd() - .5, y + .8 + rnd(), z + rnd() - .5, { x: (rnd() - .5) * 13, y: 3 + rnd() * 7, z: (rnd() - .5) * 13 }, { x: rnd() * 12, y: rnd() * 12, z: rnd() * 12 }, rnd() * 6); }
  }
  update(dt, t, I, play) {
    this.cd -= dt; if (play && (this.fr = (this.fr || 0) + 1) % 5 === 0) this.tg = this.cd > 0 ? null : this.scan(I); if (!play) this.tg = null; const T = this.tg; if (T) { const need = T.k === 'car' ? 30 : T.k === 'stall' ? 16 : 0, tx = NAME[T.k] + ''; if (this.lb.textContent !== tx) this.lb.textContent = tx; if (this.C.near && this.C.focus >= need && !this.C.E.some(e => !e.dead && ['wind', 'aim', 'swing'].includes(e.st))) this.mark(this.el, T.x, T.y, T.z); else this.el.style.opacity = 0; } else this.el.style.opacity = 0;
    for (const b of this.B) { b.t += dt; const g = b.g; if (b.st === 0) { const u = Math.min(1, b.t / .42), k = 1 - (1 - u) ** 2; g.position.lerpVectors(b.a, b.h, k); g.rotation.x += b.w[0] * dt; g.rotation.z += b.w[2] * dt; if (u >= 1) { b.st = 1; b.t = 0; if (b.e && !b.e.dead) { b.T.x = b.e.p.x + b.e.v.x * .4; b.T.z = b.e.p.z + b.e.v.z * .4; b.T.y = b.e.arena ? b.e.arena.y : b.e.p.y; b.r.position.set(b.T.x, b.T.y + .08, b.T.z); } this.snd.play('whoosh'); b.F = clamp(hyp(b.T.x - b.h.x, b.T.z - b.h.z) / 26, .34, .9); } }
      else if (b.st === 1) { const u = Math.min(1, b.t / b.F); g.position.set(b.h.x + (b.T.x - b.h.x) * u, b.h.y + (b.T.y + .6 - b.h.y) * u * u + Math.sin(u * Math.PI) * 1.2, b.h.z + (b.T.z - b.h.z) * u); g.rotation.x += b.w[0] * dt * 2.4; g.rotation.z += b.w[2] * dt * 2; if (rnd() < .6) this.fx.put(g.position.x, g.position.y, g.position.z, .3, .9, [.10, .10, .11], .6, 0, .5, 0, 0, .4); if (u >= 1) this.land(b); }
      else { if (b.k === 'car' && b.t < 9 && rnd() < dt * 24) this.fx.put(g.position.x + rnd() - .5, g.position.y + .8, g.position.z + rnd() - .5, .35, 1.7, b.t < 5 && rnd() < .5 ? [2.2, .8, .2] : [.05, .05, .055], b.t < 5 ? .5 : 1.3, 0, 1.8, 0, 0, .5); if (b.t > 13) g.position.y -= dt * .5; if (b.t > 16) { b.end = 1; this.scene.remove(g); g.mt?.dispose(); } } b.r.material.opacity = .4 + .4 * Math.sin(t * 22); }
    this.B = this.B.filter(b => !b.end);
  }
}
