// 주인공: 관절마다 포즈를 섞는 캐릭터, 머플러, 갈고리 줄
import * as THREE from 'three';
import { BODY } from './body.js';
import { MV } from './moves.js';
import { gait, stride } from './gait.js';
import { cloth, bodyGeo, paint } from './cloth.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp;
export const LIME = new THREE.Color('#c9ff2e');

// 관절 순서: [몸통앞뒤, 몸통비틀기, 머리, 왼어깨앞, 왼어깨옆, 왼팔꿈치, 오른어깨앞, 오른어깨옆, 오른팔꿈치, 왼골반앞, 왼무릎, 오른골반앞, 오른무릎, 골반옆, 높이]
const POSE = {
  idle: [.06, 0, 0, .1, .16, .25, .1, .16, .25, .03, .08, -.05, .1, .06, 0],
  fall: [.22, 0, -.25, -.5, 1.25, .5, -.3, 1.15, .6, .65, .95, -.1, .7, .14, 0],
  rise: [-.12, .1, .1, .5, .6, .7, -.7, .7, .5, .95, 1.5, -.35, .75, .08, 0],
  dive: [.05, 0, -.55, -2.9, .14, .12, -2.9, .14, .12, -.06, .12, -.1, .2, .04, 0],
  swA: [.08, .12, -.12, -.25, .55, .5, 0, 0, 0, .75, .5, .25, .75, .07, 0],  // 앞으로 차올릴 때
  swB: [.3, -.1, -.35, .55, .5, .45, 0, 0, 0, -.45, 1.0, -.7, .7, .07, 0],   // 뒤에서 끌려올 때
  zip: [.5, 0, -.6, .9, .35, .3, 0, 0, 0, -.35, .9, .35, 1.5, .05, 0],
  climb: [.2, 0, -.5, 0, .3, .9, 0, .3, .9, 0, .9, 0, .9, .12, 0],
  perch: [.75, 0, -.6, .6, .35, .5, .35, .6, .4, 1.75, 2.3, 1.45, 2.2, .3, -.5],
  guard: [.2, -.3, .0, -1.0, .25, 1.8, -1.15, .25, 1.7, -.2, .5, .5, .7, .12, -.07],
  p0: [.32, -.85, -.1, -1.62, .08, .06, .35, .4, 1.8, -.55, .35, .8, .9, .1, -.12], p1: [.32, .85, -.1, .35, .4, 1.8, -1.62, .08, .06, .8, .9, -.55, .35, .1, -.12],
  kick: [-.45, .5, .2, .6, .7, .9, -.5, .9, 1.0, -.15, .25, 1.75, .12, .12, 0], up: [-.2, .55, -.1, .4, .4, 1.4, -2.9, .15, .15, .9, 1.4, -.35, .4, .1, .02],
  fly: [-.25, .2, -.3, .7, .8, .5, -.4, .9, .9, 1.55, .05, .35, 1.9, .05, 0], hurt: [-.5, .4, -.4, -.7, .9, .6, -.5, 1.0, .6, .5, .6, .2, .9, .14, -.05], ride: [.85, .1, -.65, -.9, .55, .25, -.75, .5, .35, 1.7, 2.2, 1.35, 2.1, .32, -.48],
  skid: [-.30, .35, .1, -.9, .7, .6, .5, .9, .7, .95, .35, .15, 1.35, .14, -.26],
  roll: [1.5, 0, .7, 1.4, .2, 1.7, 1.4, .2, 1.7, 2.1, 2.3, 2.1, 2.3, .1, -.5],
};

function mat(c, rough = .75, metal = 0, em = 0) {
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, emissive: em ? c : 0, emissiveIntensity: em });
  if (!em) m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rm=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.6);outgoingLight+=rm*vec3(.16,.21,.30)*(.55+.45*normal.y);\n#include <opaque_fragment>'); };
  return m;
}

export class Hero {
  constructor(scene) {
    this.root = new THREE.Group(); scene.add(this.root); this.body = new THREE.Group(); this.root.add(this.body);
    const dark = mat('#12161d', .8), lime = mat(LIME, .5, 0, 1.0), metal = mat('#99a4b3', .32, .8);
    const mesh = (p, g, m, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); p.add(o); return o; };
    const G = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
    const hip = this.hip = G(this.body, 0, .95, 0), sp = this.sp = G(hip, 0, .1, 0); this.neck = G(sp, 0, .55, -.03); const hd = this.hd = G(sp, 0, .58, .01);
    const arm = s => { const sh = G(sp, s * .19, .44, 0), el = G(sh, 0, -.285, 0), h = G(el, 0, -.27, 0); return [sh, el, h]; };
    const leg = s => { const th = G(hip, s * .088, -.06, 0), kn = G(th, 0, -.41, 0), ft = G(kn, 0, -.39, 0); return [th, kn, ft]; };
    this.aL = arm(1); this.aR = arm(-1); this.lL = leg(1); this.lR = leg(-1); // +z가 앞이라 왼쪽이 +x
    // 구운 몸을 뼈에 붙인다. 붙이는 순간의 자세(A자)는 bake.mjs와 같아야 한다.
    const g = bodyGeo(BODY); g.setAttribute('color', paint(g, [null, '#34506e', '#0b0e14', '#b9ec25', '#4a505c', '#20252f', '#1c212a', '#2a3038', '#cfd6dd', '#aeb8c4'])); const sm0 = cloth('.20,.27,.38', '#c9ff2e'), bones = [hip, sp, hd, ...this.aL, ...this.aR, ...this.lL, ...this.lR];
    this.aL[0].rotation.z = .9; this.aR[0].rotation.z = -.9; this.lL[0].rotation.z = .1; this.lR[0].rotation.z = -.1; this.root.updateMatrixWorld(true);
    this.skin = new THREE.SkinnedMesh(g, sm0); this.skin.frustumCulled = false; scene.add(this.skin); this.skin.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
    // 단단한 장비
    const vis = mesh(hd, new THREE.CylinderGeometry(.0945, .0935, .021, 30, 1, true, -.95, 1.9), lime, 0, .148, .018); vis.material.side = THREE.DoubleSide;
    const pk = G(sp, 0, .28, -.135); mesh(pk, new THREE.CapsuleGeometry(.07, .12, 6, 16), dark).scale.set(1.25, 1, .62); mesh(pk, new THREE.CylinderGeometry(.066, .072, .05, 28), metal, 0, .01, -.045, Math.PI / 2); mesh(pk, new THREE.CylinderGeometry(.048, .048, .012, 24), dark, 0, .01, -.072, Math.PI / 2); mesh(pk, new THREE.TorusGeometry(.055, .0045, 8, 32), lime, 0, .01, -.071);
    const fa = this.aR[1]; mesh(fa, new THREE.CapsuleGeometry(.026, .10, 5, 12), dark, -.028, -.15, .052); mesh(fa, new THREE.CylinderGeometry(.017, .021, .13, 14), metal, -.028, -.185, .064); mesh(fa, new THREE.BoxGeometry(.008, .06, .006), lime, -.028, -.13, .080); mesh(fa, new THREE.TorusGeometry(.066, .007, 6, 22), dark, 0, -.12, 0, Math.PI / 2); mesh(fa, new THREE.TorusGeometry(.064, .007, 6, 22), dark, 0, -.19, 0, Math.PI / 2);
    this.pose = POSE.idle.slice(); this.ph = 0; this.q = new THREE.Quaternion(); this.yaw = 0; this.tail = 0;
    // 머플러
    const N = this.N = 13; this.sc = [0, 1].map(k => ({ p: Array.from({ length: N }, (_, i) => V(0, 77 - i * .1, 36)), o: Array.from({ length: N }, () => V(0, 77, 36)), len: k ? .085 : .115 }));
    const sg = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); const ix = []; for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); return g; };
    const sm = new THREE.MeshStandardMaterial({ color: LIME, roughness: .9, side: THREE.DoubleSide, emissive: LIME, emissiveIntensity: .10 });
    for (const s of this.sc) { s.m = new THREE.Mesh(sg(), sm); s.m.frustumCulled = false; scene.add(s.m); }
    // 줄
    const RN = this.RN = 40, rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RN * 6), 3).setUsage(THREE.DynamicDrawUsage)); const ix = []; for (let i = 0; i < RN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); rg.setIndex(ix);
    this.rope = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: LIME.clone().multiplyScalar(1.5), side: THREE.DoubleSide })); this.rope.frustumCulled = false; this.rope.visible = false; scene.add(this.rope);
    this.claw = new THREE.Group(); scene.add(this.claw); mesh(this.claw, new THREE.CylinderGeometry(.03, .05, .22, 10), metal, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 3; i++) { const g = G(this.claw, 0, 0, .1); g.rotation.z = i * 2.094; mesh(g, new THREE.TorusGeometry(.1, .018, 6, 12, 2), metal, 0, .1, .02).rotation.set(0, Math.PI / 2, 0); }
    this.ra = 0; this.rt = 0; this.end = V(0, 0, 0); this.hand = V(0, 0, 0); this.tmp = [V(), V(), V(), V(), V()]; this.m = new THREE.Matrix4(); this.tq = new THREE.Quaternion(); this.anchor = null;
  }

  // 바로 앞 자세에서 이어 붙인다
  from() { this.fr0 = this.pose.slice(); }
  fire(p) { this.anchor = V(p.x, p.y, p.z); this.rt = 0; this.ra = 1; this.free = false; }
  let_go() { this.free = true; this.rt = 0; }

  update(dt, P, pos, cam, t) {
    const v = P.v, hs = Math.hypot(v.x, v.z), sp = P.speed, st = P.st, [a, b, c, d, e] = this.tmp; const S0 = this.pst; if (S0 !== st || P.t < this.pt0) { this.from(); this.pst = st; } this.pt0 = P.t; let pz = POSE.idle, k = 12, foot = null, bank = 0, face = hs > 1.2 ? Math.atan2(v.x, v.z) : this.yaw, L = null;
    const up = a.set(0, 1, 0), f = b; let mixed = this.mix || (this.mix = []);
    const lerpP = (A, B, m) => { for (let i = 0; i < 15; i++) mixed[i] = A[i] + (B[i] - A[i]) * m; return mixed; };
    f.set(Math.sin(face), 0, Math.cos(face));
    if (st === 'ground') {
      if (P.roll > .08) { this.rollA = (.5 - P.roll) / .42; pz = POSE.roll; k = 22; }
      else if (P.perch > 0) { pz = POSE.perch; k = 20; }
      else if (hs > 1.2) {
        const r = clamp((hs - 5) / 9, 0, 1), r0 = clamp(hs / 4, .35, 1); this.ph += dt * stride(hs) * 6.2832; const ft = this.ft || (this.ft = [0, 0]), g = gait(this.ph / 6.2832, r, this.gp || (this.gp = Array(15).fill(0)), ft); pz = r0 < 1 ? lerpP(POSE.idle, g, r0) : g; foot = ft; k = 34;
        let dy = face - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.turn = (this.turn || 0) + (clamp(dy / Math.max(dt, .004) * hs * .010, -.42, .42) - (this.turn || 0)) * (1 - Math.exp(-dt * 7)); bank = this.turn;
        const ac = (hs - (this.hs0 ?? hs)) / Math.max(dt, .004); this.ac = (this.ac || 0) + (ac - (this.ac || 0)) * (1 - Math.exp(-dt * 10)); if (this.ac < -22 && hs > 3) this.skid = .22; if ((this.skid -= dt) > 0) { pz = POSE.skid; foot = null; k = 16; } else pz[0] += clamp(this.ac * .006, -.12, .22);
      } else { pz = POSE.idle.slice(); const b1 = Math.sin(t * 1.7), b2 = Math.sin(t * .55); pz[0] += b1 * .022; pz[2] -= b1 * .02; pz[1] += b2 * .10; pz[3] += b1 * .03 + .06; pz[6] -= b1 * .02; pz[5] += .12; pz[9] += .05 * b2; pz[11] -= .05 * b2; pz[10] += .10 * Math.max(0, b2); pz[12] += .10 * Math.max(0, -b2); this.turn = 0; }
    } else if (st === 'air') {
      if (v.y < -36) { pz = POSE.dive; k = 7; const s = 1 / (sp || 1); up.set(-v.x * s, -v.y * s, -v.z * s).negate(); f.set(0, 0, 0).addScaledVector(b.set(Math.sin(face), 0, Math.cos(face)), 1); up.set(v.x * s, v.y * s, v.z * s); }
      else { pz = lerpP(POSE.fall, POSE.rise, clamp((v.y + 6) / 18, 0, 1)); pz[3] += Math.sin(t * 7) * .1; pz[6] += Math.cos(t * 6.3) * .1; const lean = clamp(hs / 90, 0, .5); up.addScaledVector(f, lean).normalize(); }
      if (P.air < .55 && P.launched) { this.flip = P.air / .55; } else this.flip = 0;
    } else if (st === 'swing' && P.A) {
      L = this.anchor; const A = P.A; up.set(A.x - pos.x, A.y - pos.y - 1, A.z - pos.z).normalize(); up.lerp(c.set(0, 1, 0), .28).normalize();
      pz = lerpP(POSE.swB, POSE.swA, clamp((v.y + 22) / 34, 0, 1)); k = 9;
    } else if (st === 'zip') { L = this.anchor; pz = POSE.zip; up.set(v.x, v.y, v.z).normalize().lerp(c.set(0, 1, 0), .35).normalize(); k = 14; }
    else if (st === 'wall') {
      const n = P.wn; this.ph += dt * (6 + sp * .45); const s = Math.sin(this.ph);
      if (P.climb) { face = Math.atan2(-n.x, -n.z); f.set(-n.x, 0, -n.z); pz = lerpP(POSE.climb, [.12, s * .1, -.5, -1.5 - s * .9, .2, .8, -1.5 + s * .9, .2, .8, .7 + s * .8, 1.2 - s * .5, .7 - s * .8, 1.2 + s * .5, .06, 0], 1); up.addScaledVector(c.set(n.x, 0, n.z), -.1).normalize(); }
      else { pz = lerpP(POSE.idle, [.3, s * .14, -.2, -s * .95, .3, 1.2, s * .95, .3, 1.2, s, .5 + Math.max(0, -Math.cos(this.ph)), -s, .5 + Math.max(0, Math.cos(this.ph)), .02, 0], 1); up.set(n.x * .75, .8, n.z * .75).normalize(); }
      k = 22;
    }
    else if (st === 'strike') { const M = P.mv, w = Math.max(.05, M.w), tg = P.tgt, cl = tg && Math.hypot(tg.p.x - pos.x, tg.p.z - pos.z) < 2.1; k = 80; // 준비 자세로 부드럽게, 닿기 직전에 뻗기 시작
      if (P.kind === 'kick' && M.w < .01) { pz = POSE.fly; k = 22; } else { const u = clamp(P.t / (w * .62), 0, 1); pz = lerpP(this.fr0, M.A, 1 - (1 - u) * (1 - u)); const q = clamp((P.t - w * .62) / (w * .38), 0, 1); if (q > 0 && cl) { const h = q * q * .7; for (let i = 0; i < 15; i++) pz[i] += (M.B[i] - M.A[i]) * h; } } this.mt = P.t / Math.max(.05, P.mv.w + .02); if (P.kind === 'kick') { up.set(v.x, v.y, v.z).normalize().multiplyScalar(-.85); up.y += .75; up.normalize(); L = P.t < .22 ? this.anchor : null; } if (P.tgt) { const q = P.tgt.p; face = Math.atan2(q.x - pos.x, q.z - pos.z); f.set(Math.sin(face), 0, Math.cos(face)); } }
    else if (st === 'spin') { pz = MV.spin.B; k = 22; face = P.spinA || face; f.set(Math.sin(face), 0, Math.cos(face)); L = this.anchor; }
    else if (st === 'atk') { const M = P.mv, h1 = .045, h2 = Math.min(.17, P.atkT * .55), T1 = Math.max(P.atkT, h2 + .08), en = M.hold ? POSE.fall : POSE.guard; k = 90;
      if (P.t < h1) { const u = P.t / h1; pz = lerpP(this.fr0, M.B, 1 - (1 - u) * (1 - u)); } else { const o = clamp((P.t - h1) / (h2 - h1), 0, 1), oo = .13 * (1 - (1 - o) * (1 - o)); pz = mixed; for (let i = 0; i < 15; i++) pz[i] = M.B[i] + (M.B[i] - M.A[i]) * oo; if (P.t > h2) { let u = clamp((P.t - h2) / (T1 - h2), 0, 1); u = u * u * (3 - 2 * u) * .85; for (let i = 0; i < 15; i++) pz[i] += (en[i] - pz[i]) * u; } } if (P.tgt) { const q = P.tgt.p; face = Math.atan2(q.x - pos.x, q.z - pos.z); f.set(Math.sin(face), 0, Math.cos(face)); } }
    else if (st === 'duo') { const q = P.duo; if (q && q.o) { const n = Math.min(1, q.t / .10); pz = lerpP(this.fr0, q.o.h, n); k = 90; face = q.a + q.o.w; f.set(Math.sin(face), 0, Math.cos(face)); if (q.m.rope && !q.done) L = this.anchor; } }
    else if (st === 'dodge') { pz = POSE.roll; k = 26; } else if (st === 'hurt') { pz = POSE.hurt; k = 24; face += Math.PI; f.negate(); } else if (st === 'ride') { pz = POSE.ride; k = 16; if (P.rideYaw !== undefined) { face = P.rideYaw; f.set(Math.sin(face), 0, Math.cos(face)); } }
    if (st === 'ground' && hs < 1.2 && P.fight && P.perch <= 0) pz = POSE.guard;
    const kk = 1 - Math.exp(-dt * k); for (let i = 0; i < 15; i++) this.pose[i] += (pz[i] - this.pose[i]) * kk;
    this.hs0 = hs; if (bank) up.addScaledVector(c.set(Math.cos(face), 0, -Math.sin(face)), bank).normalize();
    this.yaw = face; const fk = 1 - Math.exp(-dt * 30); this.fa ||= [.1, .1]; for (const i of [0, 1]) this.fa[i] += ((foot ? foot[i] : st === 'ground' || st === 'atk' || st === 'ride' ? .1 : .55) - this.fa[i]) * fk;
    // 몸 방향
    const z = d.copy(f).addScaledVector(up, -f.dot(up)); if (z.lengthSq() < .001) z.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); z.normalize(); const x = c.crossVectors(up, z).normalize(); this.m.makeBasis(x, e.copy(up), z); this.tq.setFromRotationMatrix(this.m); this.q.slerp(this.tq, 1 - Math.exp(-dt * (st === 'duo' ? 60 : st === 'atk' || st === 'strike' ? 30 : st === 'ground' || st === 'ride' ? 14 : 8)));
    const o = this.pose, R = this.root; R.position.copy(pos); R.quaternion.identity(); this.body.position.set(0, 1, 0); this.body.quaternion.copy(this.q);
    if (st === 'duo' && P.duo && P.duo.o) { const q = P.duo.o; this.body.position.set(Math.sin(P.duo.a) * q.z, 1 + q.y, Math.cos(P.duo.a) * q.z); this.body.rotateX(q.r); } else if (st === 'ground' && P.roll > .08) this.body.rotateX(this.rollA * 6.283); else if (st === 'dodge') this.body.rotateX(Math.min(1, P.t / .34) * 6.283); if (P.mv && P.mv.sp && (st === 'strike' || st === 'atk')) { const w = P.mv.w, tt = st === 'strike' ? Math.min(P.t, w) : w + P.t, D = w + .10, u = Math.min(1, tt / D); this.body.rotateY(P.mv.sp * 6.283 * (u * u * (3 - 2 * u) - (u >= 1 ? 1 : 0))); } else if (this.flip) this.body.rotateX(this.flip * 6.283);
    this.hip.position.set(0, -.06 + o[14], 0); this.sp.rotation.set(o[0], o[1], 0); this.hip.rotation.set(o[0] * .25, -o[1] * .5, 0); this.hd.rotation.set(o[2], -o[1] * .6, 0);
    const [s1, e1] = this.aL, [s2, e2, h2] = this.aR; s1.rotation.set(o[3], 0, o[4]); e1.rotation.x = -o[5]; s2.rotation.set(o[6], 0, -o[7]); e2.rotation.x = -o[8];
    this.lL[0].rotation.set(-o[9], 0, o[13]); this.lL[1].rotation.x = o[10]; this.lL[2].rotation.x = this.fa[0]; this.lR[0].rotation.set(-o[11], 0, -o[13]); this.lR[1].rotation.x = o[12]; this.lR[2].rotation.x = this.fa[1];
    R.updateMatrixWorld(true);
    if (L) { // 오른손이 줄을 향한다
      s2.getWorldPosition(c); d.copy(L).sub(c); this.sp.getWorldQuaternion(this.tq).invert(); d.applyQuaternion(this.tq).normalize(); s2.quaternion.setFromUnitVectors(e.set(0, -1, 0), d); e2.rotation.x = -.12; s2.updateMatrixWorld(true);
    }
    h2.getWorldPosition(this.hand);
    this.ropeUpd(dt, cam, t); this.scarf(dt, P, t);
  }

  ropeUpd(dt, cam, t) {
    const r = this.rope; this.rt += dt; if (!this.anchor || this.ra <= 0) { r.visible = this.claw.visible = false; return; }
    if (this.free) this.ra -= dt * 5;
    r.visible = this.claw.visible = this.ra > 0; const go = this.free ? 1 : clamp(this.rt / .1, 0, 1), A = this.anchor, H = this.hand, pa = r.geometry.attributes.position, [a, b, c, d] = this.tmp;
    a.copy(A).sub(H); const len = a.length(); a.multiplyScalar(1 / len); b.copy(cam).sub(H).cross(a).normalize(); c.crossVectors(a, b);
    const back = this.free ? 1 - this.ra : 0, amp = this.free ? .5 * back : 1.3 * Math.exp(-this.rt * 9);
    for (let i = 0; i < this.RN; i++) {
      const u = i / (this.RN - 1), s = this.free ? back + (1 - back) * u : u * go, w = Math.sin(u * Math.PI), wv = amp * w * Math.sin(u * 26 - t * 55), wc = amp * w * Math.cos(u * 21 - t * 48);
      d.copy(H).addScaledVector(a, len * s).addScaledVector(b, wv).addScaledVector(c, wc); if (this.free) d.y -= back * back * 5 * w;
      const wd = .016 + d.distanceTo(cam) * .00095; pa.setXYZ(i * 2, d.x + b.x * wd, d.y + b.y * wd, d.z + b.z * wd); pa.setXYZ(i * 2 + 1, d.x - b.x * wd, d.y - b.y * wd, d.z - b.z * wd);
    }
    pa.needsUpdate = true; this.claw.position.copy(d); this.claw.lookAt(d.clone().add(a)); this.claw.scale.setScalar(1.6);
  }

  scarf(dt, P, t) {
    const n = Math.min(dt, .033), [a, b, c, , e] = this.tmp; this.neck.getWorldPosition(a);
    const right = b.set(1, 0, 0).applyQuaternion(this.q), back = c.set(0, 0, -1).applyQuaternion(this.q), sp = Math.min(P.speed, 60);
    this.sc.forEach((s, k) => {
      const p = s.p, o = s.o; if (p[0].distanceToSquared(a) > 400) for (let i = 0; i < this.N; i++) { p[i].copy(a); o[i].copy(a); }
      for (let i = 1; i < this.N; i++) {
        e.copy(p[i]).sub(o[i]).multiplyScalar(.9); o[i].copy(p[i]); p[i].add(e); p[i].y -= 7 * n * n * (sp < 8 ? 2.2 : 1);
        const w = Math.sin(t * (9 + sp * .22) - i * .85 + k * 2) * (2 + sp * .55) * n * n * (i / 6); p[i].addScaledVector(right, w); p[i].y += w * .7;
      }
      p[0].copy(a).addScaledVector(right, k ? .05 : -.05).addScaledVector(back, .1);
      for (let i = 1; i < this.N; i++) { e.copy(p[i]).sub(a); const bk = e.dot(back), sd = Math.abs(e.dot(right)); if (sd < .24 && bk < .2 && bk > -.35 && e.lengthSq() < 2) p[i].addScaledVector(back, (.2 - bk) * .5); } // 몸을 뚫지 않게
      for (let it = 0; it < 6; it++) for (let i = 1; i < this.N; i++) { e.copy(p[i]).sub(p[i - 1]); const l = e.length() || 1e-4; if (i === 1) p[1].copy(p[0]).addScaledVector(e, s.len / l); else { const m = (l - s.len) / l; p[i].addScaledVector(e, -m * .8); if (i > 1) p[i - 1].addScaledVector(e, m * .2); } }
      const pa = s.m.geometry.attributes.position, na = s.m.geometry.attributes.normal;
      for (let i = 0; i < this.N; i++) { const w = (.05 + .035 * Math.sin(i / this.N * 2.6)) * (i ? 1 : .6), q = p[i], ph = .75 * Math.sin(i * .55 - t * 5 + k * 1.7) + .5, cw = Math.cos(ph) * w, sw = Math.sin(ph) * w; pa.setXYZ(i * 2, q.x + right.x * cw, q.y + right.y * cw + sw, q.z + right.z * cw); pa.setXYZ(i * 2 + 1, q.x - right.x * cw, q.y - right.y * cw - sw, q.z - right.z * cw); const nx = -right.x * Math.sin(ph), ny = Math.cos(ph), nz = -right.z * Math.sin(ph); na.setXYZ(i * 2, nx, ny, nz); na.setXYZ(i * 2 + 1, nx, ny, nz); }
      pa.needsUpdate = na.needsUpdate = true;
    });
  }
}
