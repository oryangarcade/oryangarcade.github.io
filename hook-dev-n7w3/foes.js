// 적, 드론, 도주 차량의 겉모습
import * as THREE from 'three';
import { BODY } from './body2.js';
import { carGeo } from './world.js';
import { gait } from './gait.js';
import { cloth, bodyGeo, paint } from './cloth.js';
const V = () => new THREE.Vector3(), clamp = THREE.MathUtils.clamp;
// 순서는 hero.js의 POSE와 같다
const PO = {
  idle: [.1, 0, .05, .15, .22, .35, .15, .22, .35, .06, .1, -.08, .12, .1, 0], guard: [.22, .25, -.1, -1.05, .25, 1.75, -.8, .25, 1.95, .5, .7, -.25, .55, .12, -.07],
  wind: [.1, -.75, .1, -1.1, .2, 1.4, .75, .75, 2.1, .55, .8, -.35, .5, .14, -.1], punch: [.35, .85, -.2, .3, .4, 1.6, -1.6, .1, .08, .8, .9, -.6, .35, .1, -.12],
  hwind: [-.25, -.2, .1, -2.7, .35, 1.1, -2.7, .35, 1.1, .3, .4, -.3, .4, .15, 0], hpunch: [.95, 0, -.4, -.9, .1, .15, -.9, .1, .15, .9, 1.1, -.5, .6, .18, -.2],
  kickw: [-.2, -.3, .1, -.9, .5, 1.6, -.8, .6, 1.6, .1, .3, 1.5, 2.2, .1, -.03], kick: [-.45, .3, .2, .4, .8, .9, -.4, .9, 1.0, -.1, .3, 1.6, .08, .12, .02],
  jumpw: [.5, -.4, -.2, .5, .4, 1.2, .9, .5, 1.6, 1.3, 1.9, .9, 1.7, .12, -.3], jump: [.4, .7, -.2, .5, .6, 1.2, -1.9, .2, .2, .9, 1.6, -.6, .8, .1, .1],
  hitL: [-.2, 1.0, .5, -.3, .9, .9, .5, 1.1, .7, .5, .7, -.2, .9, .16, -.08], hitR: [-.2, -1.0, .5, .5, 1.1, .7, -.3, .9, .9, -.2, .9, .5, .7, .16, -.08], gut: [.95, 0, .3, -.5, .2, 1.4, -.5, .2, 1.4, .5, .9, .3, .9, .1, -.16],
  tumble: [-.6, .3, -.3, -1.2, 1.3, .5, -.7, 1.4, .6, .9, .8, .3, 1.2, .25, 0], floor: [-.05, .2, -.2, -.5, 1.2, .5, -.6, 1.0, .6, .3, .6, .6, 1.1, .15, 0], getup: [.9, 0, -.4, -.9, .3, .3, -.4, .5, .9, 1.5, 2.1, .4, 1.6, .2, -.45], held: [.1, .1, .3, .1, .08, .2, .1, .08, .2, .3, .5, .2, .7, .03, 0],
  shield: [.25, .35, -.05, -1.25, .15, 1.5, -.5, .4, 1.9, .6, .8, -.35, .6, .13, -.1], evade: [-.4, -.3, .2, -.9, .5, 1.6, -.8, .5, 1.7, 1.0, 1.2, -.2, .9, .12, -.1],
  aim: [.08, -.35, .1, -1.35, -.35, .55, -1.5, .1, .06, .3, .4, -.2, .35, .1, -.04], hit: [-.45, .4, -.35, .5, .9, .8, .3, 1.0, .7, .5, .6, .1, .8, .12, -.06],
  tired: [.75, 0, .35, -.4, .1, .25, -.4, .1, .25, .75, 1.0, .45, .9, .16, -.13], down: [-.05, .1, -.2, -.6, 1.1, .5, -.4, 1.2, .4, .15, .35, .3, .7, .15, 0], leap: [.2, 0, -.2, -2.6, .5, .8, -2.6, .5, .8, 1.1, 1.8, .6, 1.5, .15, 0], crouch: [.7, 0, -.5, .7, .4, .6, .7, .4, .6, 1.5, 2.0, 1.1, 1.8, .2, -.36]
};
const LOOK = { // 재킷, 띠, 바지, 부리, 눈, 크기
  goon: ['#6b5f63', '#c2301c', '#4a4c56', '#b9b2a4', '#ff5a2a', 1], gun: ['#4c6a86', '#e0a528', '#39424f', '#8f9aa6', '#ffc02a', .97], shield: ['#4a5a48', '#9fd04a', '#3a4238', '#b8c4b0', '#b8ff3a', 1.04], fast: ['#5a3f78', '#e05ad0', '#2f2a3c', '#cfc6dc', '#ff6ae8', .95], heavy: ['#8a3a2a', '#f0742c', '#40302e', '#d8cdb8', '#ff3318', 1.3], boss: ['#2c2638', '#f0b93c', '#26222e', '#e8b440', '#ff2a18', 1.38]
};
let base = null; const geos = {};
function geo(type) {
  if (!base) base = bodyGeo(BODY); if (geos[type]) return geos[type]; const L = LOOK[type], g = new THREE.BufferGeometry();
  for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.setIndex(base.index); g.setAttribute('color', paint(base, [null, L[0], '#08080b', L[1], L[2], '#23232a', '#1b181a', '#2a272b', L[3], '#a0a0a8'])); return geos[type] = g;
}

const SHG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), SHM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){gl_FragColor=vec4(0.,0.,0.,.7*smoothstep(.5,.05,length(v)));}' });
class Goon {
  constructor(scene) {
    const G = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
    this.root = new THREE.Group(); scene.add(this.root); this.body = G(this.root, 0, 0, 0); const hip = this.hip = G(this.body, 0, .95, 0), sp = this.sp = G(hip, 0, .1, 0), hd = this.hd = G(sp, 0, .58, .01);
    const arm = s => { const a = G(sp, s * .19, .44, 0), b = G(a, 0, -.285, 0); return [a, b, G(b, 0, -.27, 0)]; }, leg = s => { const a = G(hip, s * .088, -.06, 0), b = G(a, 0, -.41, 0); return [a, b, G(b, 0, -.39, 0)]; };
    this.aL = arm(1); this.aR = arm(-1); this.lL = leg(1); this.lR = leg(-1); this.aL[0].rotation.z = .9; this.aR[0].rotation.z = -.9; this.lL[0].rotation.z = .1; this.lR[0].rotation.z = -.1; this.root.updateMatrixWorld(true);
    this.mat = cloth('.22,.15,.13', '#ff6a2a', { emissive: '#ffffff', emissiveIntensity: 0 });
    this.skin = new THREE.SkinnedMesh(geo('goon'), this.mat); this.skin.frustumCulled = false; scene.add(this.skin); this.skin.bind(new THREE.Skeleton([hip, sp, hd, ...this.aL, ...this.aR, ...this.lL, ...this.lR]), new THREE.Matrix4());
    this.eye = new THREE.MeshBasicMaterial({ color: '#ff5a2a' }); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(.0165, 12, 10), this.eye); m.position.set(s * .04, .165, .106); m.scale.set(1.25, .75, .6); hd.add(m); }
    const gm = new THREE.MeshStandardMaterial({ color: '#59606b', roughness: .35, metalness: .8 }); this.gun = G(this.aR[2], 0, -.07, .02); const b = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), gm); m.position.set(x, y, z); this.gun.add(m); }; b(.045, .34, .06, 0, -.10, .03); b(.03, .06, .13, 0, .02, -.03); b(.02, .2, .02, 0, -.3, .035);
    this.sh = new THREE.Mesh(SHG, SHM); scene.add(this.sh);
    this.shd = G(this.aL[1], .02, -.2, .1); { const m = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, 1.15, 14, 1, true, -.55, 1.1).translate(0, 0, -.52), new THREE.MeshStandardMaterial({ color: '#4a5866', roughness: .35, metalness: .6, side: THREE.DoubleSide })), l = new THREE.Mesh(new THREE.BoxGeometry(.42, .1, .03).translate(0, .25, .11), new THREE.MeshBasicMaterial({ color: new THREE.Color('#9fe04a').multiplyScalar(1.6) })); this.shd.add(m, l); this.shd.rotation.set(1.35, 0, 0); }
    this.bat = G(this.aR[2], 0, -.07, .02); { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.018, .5, 4, 8).rotateX(Math.PI / 2).translate(0, 0, .24), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff5ae0').multiplyScalar(1.7) })); this.bat.add(m); }
    this.pose = PO.idle.slice(); this.id = 0; this.show(false);
  }
  show(v) { this.root.visible = this.skin.visible = this.sh.visible = v; this.on = v; }
  set(e) { this.id = e.id; this.skin.geometry = geo(e.type); const L = LOOK[e.type]; this.eye.color.set(L[4]).multiplyScalar(2.6); this.root.scale.setScalar(L[5]); this.gun.visible = e.type === 'gun'; this.bat.visible = e.type === 'fast'; this.rag = null; this.gone = false; this.tum = 0; this.hip.position.set(0, .95, 0); this.hip.quaternion.identity(); this.body.rotation.set(0, 0, 0); this.pose = PO.idle.slice(); this.fall = 0; this.show(true); }
  update(e, dt, t) {
    const big = e.type === 'heavy' || e.type === 'boss', s = e.st, v = Math.hypot(e.v.x, e.v.z); let p = PO.guard, k = 12;
    this.shd.visible = !!e.shield; if (this.rag) { this.sh.position.set(this.root.position.x, (e.arena ? e.arena.y : 0) + .05, this.root.position.z); this.mat.emissiveIntensity = e.flash > 0 ? e.flash * .055 : 0; return; } if (this.gone) { this.root.position.y -= dt * .5; this.root.updateMatrixWorld(true); return; }
    if (e.dead) { p = PO.down; k = 9; } else if (s === 'juggle') { p = PO.tumble; k = 14; } else if (s === 'floor') { p = PO.floor; k = 12; } else if (s === 'getup') { p = PO.getup; k = 14; } else if (s === 'held') { p = PO.held; k = 16; } else if (s === 'duo') { p = e.dp ? e.dp.g : PO.guard; k = 60; } else if (s === 'evade') { p = PO.evade; k = 22; } else if (s === 'idle') p = PO.idle; else if (s === 'wind') { p = big ? PO.hwind : e.va === 1 ? PO.kickw : e.va === 2 ? PO.jumpw : PO.wind; k = e.type === 'fast' ? 16 : 9; } else if (s === 'swing') { p = big ? PO.hpunch : e.va === 1 ? PO.kick : e.va === 2 ? PO.jump : PO.punch; k = 34; } else if (s === 'aim') p = PO.aim; else if (s === 'hit') { p = e.t < .22 ? (e.side > .8 ? PO.hitL : e.side < -.8 ? PO.hitR : e.side ? PO.hit : PO.gut) : PO.hit; k = e.t < .22 ? 42 : 7; } else if (s === 'tired') { p = PO.tired; k = 6; } else if (s === 'leap') p = PO.leap; else if (s === 'crouch') p = PO.crouch;
    else if (v > .6) { const a = clamp(v / 5, 0, 1), q = Math.sin(e.ph * 2.5), c = Math.cos(e.ph * 2.5); p = PO.guard.slice(); p[9] = .1 + q * .75 * a; p[11] = .1 - q * .75 * a; p[10] = .4 + Math.max(0, -c) * .9 * a; p[12] = .4 + Math.max(0, c) * .9 * a; p[14] = -.03 + Math.abs(c) * .04; k = 20; if (v > 3.2) { const g = gait(e.ph / 3.1, clamp((v - 3) / 7, 0, 1), this.gp || (this.gp = Array(15).fill(0))), m = clamp((v - 3.2) / 2, 0, 1); for (let i = 0; i < 15; i++) p[i] += (g[i] - p[i]) * m * (i > 2 && i < 9 ? .75 : 1); k = 28; } }
    if (e.shield && p === PO.guard) p = PO.shield;
    const o = this.pose, kk = 1 - Math.exp(-dt * k); for (let i = 0; i < 15; i++) o[i] += (p[i] - o[i]) * kk;
    this.sh.position.set(e.p.x, (e.arena ? e.arena.y : e.p.y) + .05, e.p.z); this.sh.scale.setScalar(big ? 2.1 : 1.5);
    const R = this.root; R.position.set(e.p.x, e.p.y, e.p.z); R.rotation.y = e.yaw; this.fall += ((e.dead ? 1 : 0) - this.fall) * (1 - Math.exp(-dt * 6)); const f = this.fall; const lie = s === 'floor' ? 1 : s === 'getup' ? Math.max(0, 1 - e.t / .38) : 0; if (s === 'juggle') this.tum += dt * (e.thrown > 0 ? 13 : 6.5); else this.tum += (0 - Math.atan2(Math.sin(this.tum), Math.cos(this.tum))) * Math.min(1, dt * 14); this.lie = (this.lie || 0) + (lie - (this.lie || 0)) * (1 - Math.exp(-dt * 13)); const L2 = this.lie; this.body.rotation.x = -1.5 * Math.max(f, L2) - (s === 'juggle' ? this.tum : 0); this.body.position.y = .13 * Math.max(f, L2) + (s === 'juggle' ? .75 - .75 * Math.cos(this.tum) : 0); this.body.rotation.z = s === 'held' ? 1.25 : 0; if (e.dead && e.t > 2.8) R.position.y -= (e.t - 2.8) * .5;
    if (e.dp && s === 'duo') { const r = e.dp.s; this.body.rotation.x = r; this.body.position.y = .95 - .95 * Math.cos(r) + (r ? -.75 * Math.min(1, r / 4.71) : 0); this.body.position.z = -.95 * Math.sin(r); this.tum = 0; this.lie = r > 4 ? 1 : 0; } else this.body.position.z = 0;
    // 맞으면 용수철처럼 휘청인다
    if (e.flash > .9 && this.fl0 < .9) { const w = big ? 5 : 11; this.vb = -w; this.vt = (e.side || (Math.random() - .5) * 2) * w * .8; } this.fl0 = e.flash; this.vb = (this.vb || 0); this.vt = this.vt || 0; this.xb = this.xb || 0; this.xt = this.xt || 0; const h = Math.min(dt, .03); this.vb += (-this.xb * 210 - this.vb * 15) * h; this.vt += (-this.xt * 210 - this.vt * 15) * h; this.xb += this.vb * h; this.xt += this.vt * h;
    const br = Math.sin(t * 2.2 + e.id) * .02;
    this.hip.position.y = .95 + o[14]; this.sp.rotation.set(o[0] + br + this.xb, o[1] + this.xt, 0); this.hip.rotation.set(o[0] * .25, -o[1] * .35, 0); this.hd.rotation.set(o[2] + this.xb * .8, -o[1] * .75 + this.xt * .5, 0);
    this.aL[0].rotation.set(o[3], 0, o[4]); this.aL[1].rotation.x = -o[5]; this.aR[0].rotation.set(o[6], 0, -o[7]); this.aR[1].rotation.x = -o[8]; this.lL[0].rotation.set(-o[9], 0, o[13]); this.lL[1].rotation.x = o[10]; this.lR[0].rotation.set(-o[11], 0, -o[13]); this.lR[1].rotation.x = o[12];
    this.mat.emissiveIntensity = e.flash > 0 ? e.flash * .055 : 0; R.updateMatrixWorld(true);
  }
}

export class Foes {
  constructor(scene) {
    this.scene = scene; this.pool = Array.from({ length: 6 }, () => new Goon(scene)); this.lasers = []; this.drones = []; this.orbs = []; this.rings = [];
    const glow = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); this.lm = glow(new THREE.Color('#ff3a18').multiplyScalar(2)); this.lg = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5);
    const dm = new THREE.MeshStandardMaterial({ color: '#3b424d', roughness: .4, metalness: .6 }), dk = new THREE.MeshStandardMaterial({ color: '#14171c', roughness: .6 }), eye = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff4a1c').multiplyScalar(3) }), rot = glow('#5c6f8c'); rot.opacity = .28;
    this.mkDrone = () => { const g = new THREE.Group(), M = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; }; M(new THREE.SphereGeometry(.42, 22, 14), dm, 0, 0, 0).scale.set(1, .62, 1.25); M(new THREE.CylinderGeometry(.2, .24, .16, 20).rotateX(Math.PI / 2), dk, 0, -.02, .48); M(new THREE.SphereGeometry(.13, 16, 12), eye, 0, -.02, .54); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = M(new THREE.CapsuleGeometry(.045, .75, 4, 8).rotateZ(Math.PI / 2), dk, x * .55, .06, z * .5); a.rotation.y = x * z * -.72; M(new THREE.TorusGeometry(.4, .035, 8, 26).rotateX(Math.PI / 2), dm, x * .92, .12, z * .84); M(new THREE.CircleGeometry(.38, 22).rotateX(-Math.PI / 2), rot, x * .92, .13, z * .84); } scene.add(g); return g; };
    this.om = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff6a2a').multiplyScalar(3) }); this.rm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: 1 } }, vertexShader: 'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float v;uniform float a;void main(){gl_FragColor=vec4(vec3(2.6,.9,.25)*pow(clamp(1.-v,0.,1.),2.)*a,1.);}' }); this.rgeo = new THREE.CylinderGeometry(1, 1, 1, 64, 1, true).translate(0, .5, 0);
    // 도주 차량
    this.car = new THREE.Group(); const cb = new THREE.Mesh(carGeo('#0d0e12', [9, .5, .2]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .5 })); cb.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'if(max(vColor.r,max(vColor.g,vColor.b))>1.)outgoingLight=vColor.rgb;\n#include <opaque_fragment>'); }; this.car.add(cb); this.car.scale.set(1.08, 1.05, 1.1);
    const ug = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 7).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){float d=length(v*vec2(1.,1.))*2.;gl_FragColor=vec4(vec3(1.3,.13,.05)*pow(max(0.,1.-d),1.6),1.);}' })); ug.position.y = .06; this.car.add(ug); this.car.visible = false; scene.add(this.car);
  }
  get(a, i, mk) { while (a.length <= i) a.push(mk()); a[i].visible = true; return a[i]; }
  update(C, D, dt, t) {
    const used = new Set(); for (const e of C.E) if (e.type !== 'drone') { let g = this.pool.find(q => q.on && q.id === e.id); if (!g) { g = this.pool.find(q => !q.on && !used.has(q)) || (this.pool.push(new Goon(this.scene)), this.pool[this.pool.length - 1]); g.set(e); } used.add(g); g.update(e, dt, t); e.fig = g; }
    for (const g of this.pool) if (g.on && !used.has(g)) g.show(false);
    let n = 0; for (const e of C.E) if (e.type === 'drone' && !e.wreck) { const d = this.get(this.drones, n++, this.mkDrone); d.position.set(e.p.x, e.p.y + Math.sin(t * 3 + e.id) * .12, e.p.z); d.rotation.set(clamp(Math.hypot(e.v.x, e.v.z) * .012, 0, .4) + (e.dead ? e.t * 9 : 0), e.yaw, e.dead ? e.t * 7 : 0); d.scale.setScalar(e.st === 'wind' ? 1 + Math.sin(e.t * 40) * .03 : 1); } for (; n < this.drones.length; n++) this.drones[n].visible = false;
    n = 0; for (const e of C.E) if (e.st === 'aim' && !e.dead && e.fig) { const l = this.get(this.lasers, n++, () => { const m = new THREE.Mesh(this.lg, this.lm); this.scene.add(m); return m; }), a = e.fig.gun.getWorldPosition(new THREE.Vector3()), b = new THREE.Vector3(e.ax ?? a.x, e.ay ?? a.y, e.az ?? a.z); l.position.copy(a); l.lookAt(b); const w = e.t > e.k.wind - .22 ? .035 : .009; l.scale.set(w, w, a.distanceTo(b) + 1.5); } for (; n < this.lasers.length; n++) this.lasers[n].visible = false;
    n = 0; for (const s of C.shots) { const o = this.get(this.orbs, n++, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 12), this.om); this.scene.add(m); return m; }); o.position.set(s.x, s.y, s.z); o.scale.setScalar(1 + Math.sin(t * 40) * .15); } for (; n < this.orbs.length; n++) this.orbs[n].visible = false;
    n = 0; for (const r of C.rings) { const o = this.get(this.rings, n++, () => { const m = new THREE.Mesh(this.rgeo, this.rm); this.scene.add(m); return m; }); o.position.set(r.x, r.y, r.z); o.scale.set(r.r, 1.1, r.r); } for (; n < this.rings.length; n++) this.rings[n].visible = false;
    const c = D.car; this.car.visible = !!c; if (c) { this.car.position.set(c.p.x, 0, c.p.z); this.car.rotation.set(0, c.yaw + c.tilt, c.tilt * .5 + (D.P.st === 'ride' ? Math.sin(t * 9) * .02 : 0), 'YXZ'); }
  }
}
