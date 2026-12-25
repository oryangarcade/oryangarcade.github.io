// 물리 엔진(Rapier, WebAssembly): 쓰러지는 적의 몸, 부서지는 상자, 드럼통 폭발, 던지는 물건, 드론 잔해.
// 불러오지 못해도 게임은 그대로 돌아간다(이 파일의 효과만 빠진다).
import * as THREE from 'three';
import { boxesIn, block, rng, P as G } from './city.js';
import { merge, box, cyl, bush } from './kit.js';
const hyp = Math.hypot, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const grp = (m, f) => (m << 16) | f, STAT = 1, PROP = 2, RAG = 4, KIN = 8, WALL = 16;
const W = [3.2, .5, .2];
const TYPES = { // 모양, 충돌 반크기, 밀도, 부서지는 충격량
  crate: { g: () => merge([[box(.9, .9, .9), '#8a6238'], ...[-1, 1].flatMap(s => [[box(.96, .12, .96, 0, s * .39, 0), '#6b4828'], [box(.12, .96, .96, s * .39, 0, 0), '#6b4828'], [box(.96, .96, .12, 0, 0, s * .39), '#6b4828']])]), h: [.46, .46, .46], d: .35, br: 9, hp: 1 },
  carton: { g: () => merge([[box(.6, .5, .5), '#b08a5a'], [box(.61, .51, .08), '#d8c49a']]), h: [.3, .25, .25], d: .12, br: 14 },
  barrel: { g: () => merge([[cyl(.3, .3, .92, 16), '#3d6a86'], ...[-.3, 0, .3].map(y => [cyl(.32, .32, .05, 16, 0, y, 0), '#2c4f66']), [cyl(.27, .27, .02, 16, 0, .47, 0), '#8d949c']]), h: [.31, .47], d: .5 },
  tnt: { g: () => merge([[cyl(.3, .3, .92, 16), '#c2301c'], ...[-.3, .3].map(y => [cyl(.32, .32, .05, 16, 0, y, 0), '#7a1a10']), [cyl(.305, .305, .2, 16), '#f0c030'], [cyl(.06, .06, .06, 8, 0, .48, 0), W]]), h: [.31, .47], d: .4, br: 6, tnt: 1 },
  cone: { g: () => merge([[box(.4, .05, .4, 0, -.3, 0), '#d9601c'], [cyl(.03, .15, .6, 12, 0, .02, 0), '#e86a1e'], [cyl(.075, .11, .16, 12, 0, .05, 0), '#f2efe6']]), h: [.18, .32, .18], d: .25 },
  chair: { g: () => merge([[box(.42, .05, .42, 0, 0, 0), '#2f6f8a'], [box(.42, .42, .05, 0, .28, -.2), '#2f6f8a'], ...[-.17, .17].flatMap(x => [-.17, .17].map(z => [box(.04, .42, .04, x, -.22, z), '#9aa2ac']))]), h: [.22, .4, .22], d: .2 },
  bucket: { g: () => merge([[cyl(.17, .13, .32, 12), '#d9d4c8'], [cyl(.18, .18, .03, 12, 0, .16, 0), '#8d949c']]), h: [.16, .16], d: .3 },
  pipe: { g: () => merge([[new THREE.CylinderGeometry(.07, .07, 1.7, 10), '#8d949c'], [cyl(.09, .09, .1, 10, 0, .8, 0), '#6b737d'], [cyl(.09, .09, .1, 10, 0, -.8, 0), '#6b737d']]), h: [.08, .85], d: 1.2 },
  shield: { g: () => merge([[new THREE.CylinderGeometry(.62, .62, 1.15, 14, 1, false, -.55, 1.1).translate(0, 0, -.52), '#3a4650'], [box(.5, .16, .05, 0, .25, .1), [.3, .9, 1.4]], [box(.62, .05, .05, 0, -.5, .06), '#c9d0d8']]), h: [.33, .58, .06], d: .5 },
  aboard: { g: () => merge([...[-1, 1].map(s => [box(.58, .92, .035).rotateX(s * -.20).translate(0, 0, s * .12), '#4a3222']), ...[-1, 1].map(s => [box(.50, .76, .01).rotateX(s * -.20).translate(0, .02, s * .142), '#1c2422']), ...[-1, 1].flatMap(s => [.28, .15, .05, -.05, -.15].map((y, i) => [box(i ? .18 + (i * 7 % 3) * .07 : .34, i ? .022 : .05, .006).rotateX(s * -.20).translate(i ? -.05 : 0, y, s * (.148 + (.02 - y) * .20)), i ? '#c9c4b4' : '#f0c65a']))]), h: [.29, .45, .20], d: .35, br: 15 },
  stool: { g: () => merge([[cyl(.17, .19, .05, 14, 0, .20, 0), '#c2392b'], ...[0, 1, 2, 3].map(i => { const a = i * 1.571 + .785; return [box(.05, .42, .05).rotateZ(Math.cos(a) * -.13).rotateX(Math.sin(a) * .13).translate(Math.cos(a) * .15, 0, Math.sin(a) * .15), '#b03226']; }), [cyl(.15, .15, .02, 12, 0, -.02, 0), '#a82e22']]), h: [.18, .22, .18], d: .22 },
  pot: { g: () => merge([[new THREE.CylinderGeometry(.21, .15, .34, 14).translate(0, -.22, 0), '#9a4e30'], [cyl(.23, .23, .05, 14, 0, -.05, 0), '#b0603c'], ...bush(0, .22, 0, .30, ['#3c5a2c', '#4a6b34', '#587a3e', '#2f4a26'], 38, '#d9d2c0')]), h: [.20, .39, .20], d: .5, br: 8 },
  beer: { g: () => merge([[box(.42, .26, .30), '#2a6a3a'], ...[-1, 1].map(s => [box(.36, .10, .31, 0, .02, 0), '#d8c23a']), ...Array.from({ length: 6 }, (_, i) => [cyl(.034, .045, .10, 8, -.13 + (i % 3) * .13, .17, -.07 + (i / 3 | 0) * .14), '#3a2412'])]), h: [.21, .15, .15], d: .6, br: 11 },
  bag: { g: () => { const s = new THREE.SphereGeometry(.30, 12, 9), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .10 * Math.sin(x * 23 + y * 9) + .08 * Math.sin(z * 19 - y * 13); p.setXYZ(i, x * k, y > .1 ? y * .8 : y * .72, z * k); } s.computeVertexNormals(); return merge([[s, '#1b1e24'], [new THREE.ConeGeometry(.09, .16, 7).translate(.02, .30, 0), '#23262d']]); }, h: [.27, .21, .27], d: .15 },
  shard: { g: () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.10, -.07, .006, .12, -.03, .006, .01, .13, .006, .12, -.03, -.006, -.10, -.07, -.006, .01, .13, -.006], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1], 3)); return merge([[g, [.55, .72, .82]]]); }, h: [.09, .08, .008], d: 1.6, life: 8 },
  chip: { g: () => merge([[new THREE.DodecahedronGeometry(.10, 0), '#8a857c']]), h: [.07, .06, .07], d: 1.4, life: 7 },
  plank: { g: () => merge([[box(.85, .05, .16), '#8a6238']]), h: [.42, .025, .08], d: .3, life: 6 },
  scrap: { g: () => merge([[box(.34, .05, .24), '#2b3038'], [box(.1, .08, .1, .1, .02, 0), '#8d949c']]), h: [.17, .03, .12], d: .6, life: 7 },
  drone: { g: () => merge([[new THREE.SphereGeometry(.4, 14, 10).scale(1, .6, 1.2), '#3b424d'], ...[[1, 1], [1, -1], [-1, 1]].flatMap(([x, z]) => [[box(.75, .06, .06, x * .45, .05, z * .4), '#14171c'], [new THREE.TorusGeometry(.36, .035, 6, 16).rotateX(Math.PI / 2).translate(x * .85, .1, z * .75), '#3b424d']]), [new THREE.SphereGeometry(.12, 8, 6).translate(0, 0, .45), W]]), h: [.7, .22, .6], d: .3, life: 9 },
  awnp: { g: () => merge(Array.from({ length: 5 }, (_, i) => [box(.38, .03, 1.7, -.76 + i * .38, .03 * (i % 2), 0), i % 2 ? '#efe8da' : '#b83a2c'])), h: [.95, .04, .85], d: .15, life: 14 },
  banrp: { g: () => merge([[cyl(.02, .025, 2.4, 6, -.24, 0, 0), '#c9ced4'], [box(.52, 1.9, .015, .03, .15, 0), '#c2392b'], ...[0, 1, 2].map(k => [box(.26, .26, .02, .03, .7 - k * .45, 0), '#f4efe0'])]), h: [.28, 1.2, .03], d: .2, life: 14 },
  hood: { g: () => merge([[box(1.7, .06, 1.3), '#15161b'], [box(.5, .03, 1.1, 0, .04, 0), '#7a1a10']]), h: [.85, .04, .65], d: .4, life: 12 }
};
const SPAWN = ['crate', 'crate', 'carton', 'carton', 'barrel', 'tnt', 'bucket', 'pipe', 'chair', 'cone'];

export class Phys {
  constructor(scene, mat, q) { this.ok = false; this.scene = scene; this.mat = mat; this.q = q; this.items = []; this.rags = []; this.stat = new Map(); this.ev = []; this.cells = new Map(); this.queue = []; this.cap = [55, 100, 150][q]; this.m = new THREE.Matrix4(); this.t1 = V(); this.t2 = V(); this.q1 = Q(); this.q2 = Q(); this.s1 = new THREE.Vector3(1, 1, 1); }
  async init(url) {
    const R = this.R = (await import(url)); await R.init(); this.w = new R.World({ x: 0, y: -21, z: 0 }); this.w.integrationParameters.numSolverIterations = 4;
    this.w.createCollider(R.ColliderDesc.cuboid(3000, 5, 3000).setTranslation(0, -5, 0).setFriction(.8).setCollisionGroups(grp(STAT, 0xffff)));
    this.kin = this.w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -50, 0)); this.w.createCollider(R.ColliderDesc.capsule(.5, .42).setCollisionGroups(grp(KIN, PROP)), this.kin);
    this.ek = Array.from({ length: 10 }, () => { const b = this.w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -60, 0)); this.w.createCollider(R.ColliderDesc.capsule(.5, .4).setCollisionGroups(grp(KIN, PROP)), b); return b; });
    this.vk = [[.95, .7, 2.2, 4], [1.27, 1.5, 5.3, 2]].map(([a, b, c, n]) => Array.from({ length: n }, () => { const q = this.w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -70, 0)); this.w.createCollider(R.ColliderDesc.cuboid(a, b, c).setCollisionGroups(grp(KIN, PROP | RAG)), q); return q; }));
    this.kit = {}; for (const k in TYPES) { const n = ['plank', 'scrap', 'shard', 'chip'].includes(k) ? 90 : 60, o = this.kit[k] = new THREE.InstancedMesh(TYPES[k].g(), this.mat, n); o.count = 0; o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(o); }
    this.w.step(); this.ok = true;
  }
  add(k, x, y, z, v, w, ry = 0, extra) {
    const R = this.R, T = TYPES[k], b = this.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }).setCanSleep(true).setLinearDamping(.08).setAngularDamping(.35)); if (v) b.setLinvel(v, true); if (w) b.setAngvel(w, true); if (v && hyp(v.x, v.y, v.z) > 12) b.enableCcd(true);
    const c = (T.h.length === 2 ? R.ColliderDesc.cylinder(T.h[1], T.h[0]) : R.ColliderDesc.cuboid(...T.h)).setDensity(T.d).setFriction(.7).setRestitution(.18).setCollisionGroups(grp(PROP, STAT | PROP | RAG | KIN)); this.w.createCollider(c, b);
    const o = { k, T, b, t: 0, px: x, py: y, pz: z, lv: v ? hyp(v.x, v.y, v.z) : 0, ...extra }; this.items.push(o); return o;
  }
  kill(o) { if (!o.dead) { o.dead = true; this.w.removeRigidBody(o.b); } }

  // 옥상과 길에 물건을 깔아 둔다
  fill(px, pz) {
    const cx = Math.floor(px / G), cz = Math.floor(pz / G), want = new Set(); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) want.add((cx + i) + ',' + (cz + j));
    for (const [k, L] of this.cells) if (!want.has(k)) { for (const o of L) if (!o.dead) this.kill(o); this.cells.delete(k); }
    for (const k of want) if (!this.cells.has(k)) {
      const [i, j] = k.split(',').map(Number), B = block(i, j), r = rng(i, j, 88), L = []; this.cells.set(k, L); const roofs = B.boxes.filter(o => o.kind === 0 && o.x1 - o.x0 > 12 && o.z1 - o.z0 > 12 && o.y1 < 200 && !B.boxes.some(q => q.kind === 0 && Math.abs(q.y0 - o.y1) < .1 && q.x0 < o.x1 && q.x1 > o.x0 && q.z0 < o.z1 && q.z1 > o.z0));
      for (const o of roofs) { const n = 4 + r() * 5 | 0, gx = o.x0 + 3 + r() * (o.x1 - o.x0 - 6), gz = o.z0 + 3 + r() * (o.z1 - o.z0 - 6); for (let q = 0; q < n; q++) { const near = q < 3, x = near ? gx + (r() - .5) * 1.6 : o.x0 + 2 + r() * (o.x1 - o.x0 - 4), z = near ? gz + (r() - .5) * 1.6 : o.z0 + 2 + r() * (o.z1 - o.z0 - 4); if (B.boxes.some(b => b.kind && b.y0 < o.y1 + 1 && b.y1 > o.y1 + .05 && x > b.x0 - .6 && x < b.x1 + .6 && z > b.z0 - .6 && z < b.z1 + .6)) continue; this.queue.push([L, SPAWN[r() * SPAWN.length | 0], x, o.y1 + .55 + (near ? q * .95 : 0), z, r() * 3]); } }
      for (let q = 0; q < 5; q++) { const a = r() < .5; this.queue.push([L, ['cone', 'carton', 'cone', 'crate', 'bucket'][q], a ? i * G + 10.9 : i * G + 14 + r() * 60, .5, a ? j * G + 14 + r() * 60 : j * G + 10.9, r() * 3]); }
      { const X = i * G, Z = j * G, r2 = rng(i, j, 93); for (const o of B.boxes) if (o.kind === 0 && o.y0 === 0 && o.x1 - o.x0 > 9 && o.z1 - o.z0 > 9) for (const [s, on] of [[0, o.x0 - X < 12.6], [1, X + G - o.x1 < 12.6], [2, o.z0 - Z < 12.6], [3, Z + G - o.z1 < 12.6]]) if (on) { const len = s < 2 ? o.z1 - o.z0 : o.x1 - o.x0, n = Math.max(1, Math.floor(len / 5.6 + .5)), cw = len / n, ry = [-1.571, 1.571, 3.1416, 0][s], at = (a, e) => s === 0 ? [o.x0 - e, o.z0 + a] : s === 1 ? [o.x1 + e, o.z0 + a] : s === 2 ? [o.x0 + a, o.z0 - e] : [o.x0 + a, o.z1 + e], put = (k, a, e, y, q = 0) => { const [x, z] = at(a, e); this.queue.push([L, k, x, y, z, ry + q]); };
        for (let q = 0; q < n; q++) { const u = r2(), a = (q + .04 + r2() * .06) * cw, b = (q + .92) * cw; if (u < .22) put('aboard', b, .95, .48, (r2() - .5) * .5); else if (u < .40) { put('pot', a + .1, .42, .41); if (r2() < .6) put('pot', a + .62, .40, .41); } else if (u < .52) { for (let w = 0; w < 3; w++) put('beer', a + .15, .32, .17 + w * .31); } else if (u < .64) { put('stool', b - .2, .7, .24); put('stool', b - .75, 1.0, .24, 1); if (r2() < .5) put('stool', b - .3, 1.35, .24, 2); } else if (u < .73) { put('bag', a, .45, .24); put('bag', a + .6, .5, .24, 1); } } } }
    }
    this.queue.sort((a, b) => hyp(b[2] - px, b[4] - pz) - hyp(a[2] - px, a[4] - pz));
  }
  statics(px, pz) { const R = this.R, L = boxesIn(px - 34, pz - 34, px + 34, pz + 34), S = new Set(L); for (const [o, c] of this.stat) if (!S.has(o)) { this.w.removeCollider(c, true); this.stat.delete(o); } let n = 0; for (const o of L) if (!this.stat.has(o) && n++ < 7) this.stat.set(o, this.w.createCollider(R.ColliderDesc.cuboid((o.x1 - o.x0) / 2, (o.y1 - o.y0) / 2, (o.z1 - o.z0) / 2).setTranslation((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2, (o.z0 + o.z1) / 2).setFriction(.75).setCollisionGroups(grp(STAT, 0xffff)))); }

  impulse(x, y, z, r, f, up = .5) { if (!this.ok) return; const push = (b, m = 1) => { const p = b.translation(), dx = p.x - x, dy = p.y - y, dz = p.z - z, d = hyp(dx, dy, dz); if (d > r) return; const k = f * (1 - d / r * .7) * b.mass() * m, l = d || 1; b.applyImpulse({ x: dx / l * k, y: (dy / l * .5 + up) * k, z: dz / l * k }, true); b.applyTorqueImpulse({ x: (rnd() - .5) * k * .25, y: (rnd() - .5) * k * .25, z: (rnd() - .5) * k * .25 }, true); }; for (const o of this.items) if (!o.dead) push(o.b); for (const g of this.rags) for (const b of g.b) push(b, .8); }
  explode(x, y, z, C) { this.ev.push(['boom', x, y, z]); this.impulse(x, y, z, 7.5, 17, .55); for (let i = 0; i < 7; i++) this.add('scrap', x + (rnd() - .5) * .5, y + .3, z + (rnd() - .5) * .5, { x: (rnd() - .5) * 18, y: 6 + rnd() * 9, z: (rnd() - .5) * 18 }, { x: rnd() * 20, y: rnd() * 20, z: rnd() * 20 }); for (const e of C.E) if (!e.dead) { const dx = e.p.x - x, dz = e.p.z - z, d = hyp(dx, e.p.y - y, dz); if (d < 6) C.hurtE(e, 5 * (1.2 - d / 6), dx, dz, 12, 9, true); } const p = C.P.p, d = hyp(p.x - x, p.y - y, p.z - z); if (d < 4.2) C.damage(14, x, z, 13); for (const o of this.items) if (!o.dead && o.T.tnt && !o.fuse) { const q = o.b.translation(); if (hyp(q.x - x, q.y - y, q.z - z) < 5.5) o.fuse = .18 + rnd() * .2; } }
  smash(o, C) { const p = o.b.translation(), v = o.b.linvel(); this.kill(o); if (o.T.tnt) return this.explode(p.x, p.y, p.z, C); this.ev.push(['crack', p.x, p.y, p.z, o.k]); if (o.k === 'pot' || o.k === 'beer') for (let i = 0; i < 5; i++) this.add(o.k === 'pot' ? 'chip' : 'shard', p.x, p.y, p.z, { x: v.x * .3 + (rnd() - .5) * 6, y: 1 + rnd() * 4, z: v.z * .3 + (rnd() - .5) * 6 }, { x: rnd() * 12, y: rnd() * 12, z: 0 }, 0); if (o.k === 'aboard') for (let i = 0; i < 3; i++) this.add('plank', p.x, p.y, p.z, { x: v.x * .4 + (rnd() - .5) * 5, y: 1 + rnd() * 4, z: v.z * .4 + (rnd() - .5) * 5 }, { x: rnd() * 12, y: rnd() * 12, z: 0 }, 0); if (o.k === 'crate') for (let i = 0; i < 7; i++) this.add('plank', p.x + (rnd() - .5) * .7, p.y + (rnd() - .5) * .7, p.z + (rnd() - .5) * .7, { x: v.x * .4 + (rnd() - .5) * 8, y: 2 + rnd() * 5, z: v.z * .4 + (rnd() - .5) * 8 }, { x: rnd() * 14, y: rnd() * 14, z: rnd() * 14 }, rnd() * 6); }

  /* 던지기: 가까운 물건을 손으로 당겨 와 바로 날린다 */
  pick(p) { if (!this.ok) return null; let b = null, s = 11; for (const o of this.items) { if (o.dead || o.T.life || o.held) continue; const q = o.b.translation(), d = hyp(q.x - p.x, q.y - p.y - .5, q.z - p.z) + (Math.abs(q.y - p.y) > 2.5 ? 99 : 0) - (o.T.tnt ? 1.5 : 0); if (d < s) { s = d; b = o; } } return b; }
  yank(o, P, tg) { o.held = .30; o.tg = tg; o.P = P; o.b.setGravityScale(0, true); o.b.wakeUp(); }

  /* 쓰러지는 몸 */
  rag(e, fig) {
    if (!this.ok) return null; if (this.rags.length >= [3, 5, 8][this.q]) this.freeRag(this.rags[0]); const R = this.R, w = this.w, sc = fig.root.scale.x, S = [fig.hip, fig.sp, fig.hd, fig.aL[0], fig.aL[1], fig.aR[0], fig.aR[1], fig.lL[0], fig.lL[1], fig.lR[0], fig.lR[1]], par = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9];
    const D = [[.10, .06, 0, .02], [.17, .15, 0, .24], [.12, .04, 0, .16], [.07, .10, 0, -.14], [.06, .13, 0, -.16], [.07, .10, 0, -.14], [.06, .13, 0, -.16], [.09, .15, 0, -.2], [.075, .16, 0, -.2], [.09, .15, 0, -.2], [.075, .16, 0, -.2]]; fig.root.updateMatrixWorld(true);
    const g = { e, fig, S, par, b: [], t: 0, sc, A: e.arena }; const kx = e.kx || 0, ky = e.ky || 3, kz = e.kz || 0;
    S.forEach((o, i) => { o.getWorldPosition(this.t1); o.getWorldQuaternion(this.q1); const d = D[i], b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(this.t1.x, this.t1.y, this.t1.z).setRotation(this.q1).setLinearDamping(.12).setAngularDamping(i < 3 ? 1.6 : 2.6).setCcdEnabled(i < 2)); w.createCollider(R.ColliderDesc.capsule(d[1] * sc, d[0] * sc).setTranslation(0, d[3] * sc, 0).setDensity(i === 1 ? 1.4 : 1).setFriction(.9).setRestitution(.05).setCollisionGroups(grp(RAG, STAT | PROP | WALL | KIN)), b); const hi = i === 1 || i === 2 ? 1.18 : i > 6 ? .72 : 1; b.setLinvel({ x: kx * hi + (rnd() - .5), y: ky * (i > 6 ? .7 : 1.05), z: kz * hi + (rnd() - .5) }, true); g.b.push(b);
      if (par[i] >= 0) { const pb = S[par[i]], a = this.t2.copy(o.position).multiplyScalar(sc); let J; const Z = { x: 0, y: 0, z: 0 }, A = { x: a.x, y: a.y, z: a.z }; if ([4, 6, 8, 10].includes(i)) J = R.JointData.revolute(A, Z, { x: 1, y: 0, z: 0 }); else J = R.JointData.spherical(A, Z); const j = w.createImpulseJoint(J, g.b[par[i]], b, true); j.setContactsEnabled(false); if (i === 4 || i === 6) j.setLimits?.(-2.4, .05); if (i === 8 || i === 10) j.setLimits?.(-.05, 2.4); } });
    const s = (e.side || 0) * 2.5; g.b[1].setAngvel({ x: kz * .5 + (rnd() - .5) * 4, y: s * 2, z: -kx * .5 }, true);
    if (g.A) { const A = g.A, H = 7, mk = (x, z, a, b) => w.createCollider(R.ColliderDesc.cuboid(a, H, b).setTranslation(x, A.y + H, z).setCollisionGroups(grp(WALL, RAG))), X = (A.x0 + A.x1) / 2, Z = (A.z0 + A.z1) / 2, a = (A.x1 - A.x0) / 2 + 1.2, b = (A.z1 - A.z0) / 2 + 1.2; g.w = [mk(X - a - .5, Z, .5, b + 1), mk(X + a + .5, Z, .5, b + 1), mk(X, Z - b - .5, a + 1, .5), mk(X, Z + b + .5, a + 1, .5)]; }
    this.rags.push(g); fig.rag = g; return g;
  }
  freeRag(g) { if (g.free) return; g.free = true; for (const b of g.b) this.w.removeRigidBody(b); if (g.w) for (const c of g.w) this.w.removeCollider(c, false); this.rags = this.rags.filter(q => q !== g); if (g.fig.rag === g) { g.fig.rag = null; g.fig.gone = true; } }
  poseRag(g) { // 물리 몸 -> 뼈
    const { S, b, par, fig } = g, h = b[0].translation(), Rr = fig.root; Rr.rotation.set(0, 0, 0); fig.body.position.set(0, 0, 0); fig.body.quaternion.identity(); Rr.position.set(h.x, h.y - g.sc * S[0].position.y, h.z); S[0].position.x = S[0].position.z = 0; const wq = b.map(q => { const r = q.rotation(); return new THREE.Quaternion(r.x, r.y, r.z, r.w); }); S.forEach((o, i) => { if (par[i] < 0) o.quaternion.copy(wq[i]); else o.quaternion.copy(this.q1.copy(wq[par[i]]).invert()).multiply(wq[i]); }); Rr.updateMatrixWorld(true);
  }

  update(dt, P, C) {
    if (!this.ok || dt <= 0) return; const p = P.p; this.ft = (this.ft || 0) - dt;
    if (this.ft < 0) { this.ft = .12; this.statics(p.x, p.z); if (P.speed > 27 && !C.alive) { this.w.timestep = 1 / 60; } else { const c = Math.floor(p.x / G) + ',' + Math.floor(p.z / G); if (c !== this.cell) { this.cell = c; this.fill(p.x, p.z); } } }
    for (let n = 0; n < 2 && this.queue.length && this.items.length < this.cap; n++) { const [L, k, x, y, z, ry] = this.queue.pop(); if (this.cells.has(Math.floor(x / G) + ',' + Math.floor(z / G)) && hyp(x - p.x, z - p.z) < 75) L.push(this.add(k, x, y, z, null, null, ry)); }
    this.kin.setNextKinematicTranslation({ x: p.x, y: p.y + .92, z: p.z }); let n = 0; for (const e of C.E) if (!e.dead && e.arena && n < 10) this.ek[n++].setNextKinematicTranslation({ x: e.p.x, y: e.p.y + .92, z: e.p.z }); for (; n < 10; n++) this.ek[n].setNextKinematicTranslation({ x: n, y: -60, z: 0 });
    { const u = [0, 0]; for (const m of P.movers || []) { const k = m.t === 'bus' ? 1 : m.t === 'car' ? 0 : -1; if (k < 0 || u[k] >= this.vk[k].length) continue; const b = this.vk[k][u[k]++], sd = m.a > m.b ? .7071 : 0; b.setNextKinematicTranslation({ x: m.x, y: k ? 1.6 : .75, z: m.z }); b.setNextKinematicRotation({ x: 0, y: sd, z: 0, w: sd || 1 }); } this.vk.forEach((L, k) => { for (let i = u[k]; i < L.length; i++) L[i].setNextKinematicTranslation({ x: i * 9, y: -70, z: 0 }); }); }
    for (const o of this.items) if (o.held > 0) { // 손으로 끌려오는 중
      o.held -= dt; const q = o.b.translation(), hx = p.x, hy = p.y + 2.3, hz = p.z, k = Math.min(16, 1 / Math.max(o.held, .04)); if (o.held > 0) o.b.setLinvel({ x: (hx - q.x) * k, y: (hy - q.y) * k, z: (hz - q.z) * k }, true);
      else { o.b.setGravityScale(1, true); const t = o.tg, s = o.T.d > .9 ? 25 : 30; let dx, dy, dz; if (t && !t.dead) { dx = t.p.x - q.x; dy = t.p.y + 1.1 - q.y; dz = t.p.z - q.z; const T = hyp(dx, dz) / s; dy += .5 * 21 * T * T; } else { dx = Math.sin(P.throwYaw || 0) * 9; dy = 1; dz = Math.cos(P.throwYaw || 0) * 9; } const l = hyp(dx, dz) || 1; o.b.enableCcd(true); o.b.setLinvel({ x: dx / l * s, y: clamp(dy / l * s, -30, 22), z: dz / l * s }, true); o.b.setAngvel({ x: rnd() * 14, y: rnd() * 14, z: 8 }, true); o.shot = 1.1; this.ev.push(['throw']); }
    }
    this.w.timestep = clamp(dt, 1 / 240, 1 / 30); this.w.step();
    const cnt = {}; for (const o of this.items) {
      if (o.dead) continue; o.t += dt; const q = o.b.translation(); if (o.b.isSleeping() && !o.T.life) { o.lv = 0; } else {
        const v = o.b.linvel(), s = hyp(v.x, v.y, v.z);
        if (o.shot > 0) { o.shot -= dt; for (const e of C.E) if (!e.dead && s > 7 && hyp(e.p.x - q.x, e.p.y + (e.arena ? 1 : 0) - q.y, e.p.z - q.z) < (e.type === 'boss' || e.type === 'heavy' ? 1.35 : 1.1)) { o.shot = 0; C.hurtE(e, o.k === 'carton' || o.k === 'cone' || o.k === 'bucket' ? 1.6 : 3.2, v.x, v.z, 7, 4, true); o.b.setLinvel({ x: -v.x * .2, y: 3, z: -v.z * .2 }, true); if (o.T.br) { this.smash(o, C); } break; } if (o.dead) continue; }
        if (o.T.br && o.lv - s > o.T.br) { this.smash(o, C); continue; } if (o.lv - s > 5 && o.t > .4) this.ev.push(['clank', q.x, q.y, q.z, o.k, o.lv - s]); o.lv = s;
      }
      if (o.fuse > 0 && (o.fuse -= dt) <= 0) { this.smash(o, C); continue; } if (o.T.life && o.t > o.T.life || q.y < -8) { this.kill(o); continue; }
      const m = this.kit[o.k], i = cnt[o.k] = (cnt[o.k] || 0); if (i < m.instanceMatrix.count) { const sc = o.T.life ? clamp((o.T.life - o.t) * 2, .01, 1) : 1; this.m.compose(this.t1.set(q.x, q.y, q.z), o.b.rotation() && this.q1.copy(o.b.rotation()), this.s1.setScalar(sc)); m.setMatrixAt(i, this.m); cnt[o.k]++; }
    }
    if (this.items.some(o => o.dead)) this.items = this.items.filter(o => !o.dead); for (const k in this.kit) { const m = this.kit[k]; m.count = cnt[k] || 0; if (m.count) m.instanceMatrix.needsUpdate = true; }
    for (const g of [...this.rags]) { g.t += dt; if (g.t > 5.5) { this.freeRag(g); continue; } this.poseRag(g); if (!g.th && g.t > .12) { const v = g.b[1].linvel(), s = hyp(v.x, v.y, v.z); if (g.pv && g.pv - s > 5) { g.th = 1; const q = g.b[1].translation(); this.ev.push(['thud', q.x, q.y, q.z, g.pv - s]); } g.pv = s; } }
  }
}
