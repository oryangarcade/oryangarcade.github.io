// 오량 프로토콜 캐릭터: 실제 3D 모델(glTF) + 애니메이션 + 손 IK + 외곽선
// 모델: Soldier·Xbot·Michelle (Mixamo), RobotExpressive (Quaternius, CC0)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SU from 'three/addons/utils/SkeletonUtils.js';
import { AG, OUTC, HP } from './config.js?v=22';
import { gunModel } from './chars.js?v=22';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const DIR = new URL('./models/', import.meta.url).href;
const SRC = { soldier: 'Soldier.glb', xbot: 'Xbot.glb', michelle: 'Michelle.glb', robot: 'RobotExpressive.glb' };
const loader = new GLTFLoader();
const cache = {};
let mixClips = null, xbClips = null;

function stripPos(clip, keepHipsY) {
  const c = clip.clone();
  c.tracks = c.tracks.filter(t => !t.name.endsWith('.position') || (keepHipsY && /Hips\.position$/.test(t.name)));
  return c;
}
export function loadBase(k) {
  if (cache[k]) return cache[k];
  cache[k] = (async () => {
    const g = await loader.loadAsync(DIR + SRC[k]);
    const sc = g.scene; sc.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(sc); const h = box.max.y - box.min.y;
    const base = { k, scene: sc, scale: (k === 'robot' ? 1.75 : 1.8) / h, clips: {} };
    if (k === 'soldier') {
      const by = n => g.animations.find(a => a.name === n);
      mixClips = { idle: by('Idle'), walk: by('Walk'), run: by('Run') };
      base.clips = { idle: stripPos(mixClips.idle), walk: stripPos(mixClips.walk), run: stripPos(mixClips.run) };
    } else if (k === 'xbot') {
      const by = n => g.animations.find(a => a.name === n);
      xbClips = { idle: stripPos(by('idle')), walk: stripPos(by('walk')), run: stripPos(by('run')) };
      base.clips = xbClips;
    } else if (k === 'robot') {
      const by = n => g.animations.find(a => a.name === n);
      base.clips = { idle: by('Idle'), walk: by('Walking'), run: by('Running'), death: by('Death'), jump: by('Jump') };
    }
    return base;
  })();
  return cache[k];
}
export async function loadAgentModel(agent) {
  const m = (AG[agent] || AG.wind).model;
  if (m === 'michelle') await loadBase('xbot'); // 미셸은 X봇 애니메이션을 같이 씀
  return loadBase(m);
}

// 2관절 IK (어깨-팔꿈치-손)
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
function aimBone(bone, childW, wantW) {
  bone.getWorldPosition(_p);
  const from = childW.clone().sub(_p).normalize(), to = wantW.clone().sub(_p).normalize();
  if (from.lengthSq() < 1e-6 || to.lengthSq() < 1e-6) return;
  _q.setFromUnitVectors(from, to);
  bone.getWorldQuaternion(_q2); _q.multiply(_q2);
  bone.parent.getWorldQuaternion(_q3); bone.quaternion.copy(_q3.invert().multiply(_q));
  bone.updateMatrixWorld(true);
}
function ik2(up, lo, end, target, pole) {
  up.getWorldPosition(_a); lo.getWorldPosition(_b); end.getWorldPosition(_c);
  const l1 = _a.distanceTo(_b), l2 = _b.distanceTo(_c);
  const dir = target.clone().sub(_a); const d = clamp(dir.length(), Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3); dir.normalize();
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const n = dir.clone().cross(pole.clone().sub(_a)); if (n.lengthSq() < 1e-8) return; n.normalize();
  const elbow = _a.clone().addScaledVector(dir.clone().applyAxisAngle(n, Math.acos(cosA)), l1);
  aimBone(up, _b.clone(), elbow);
  lo.updateMatrixWorld(true); end.getWorldPosition(_c);
  aimBone(lo, _c.clone(), target);
}

const HANDS = { // 총 기준 손 위치 (오른손 손잡이, 왼손 앞손잡이)
  pistol: [[0.0, -0.06, 0.03], [-0.03, -0.07, 0.02]], smg: [[0, -0.07, 0.04], [0, -0.06, -0.22]], rifle: [[0, -0.08, 0.04], [0, -0.06, -0.3]],
  shotgun: [[0, -0.08, 0.04], [0, -0.06, -0.38]], sniper: [[0, -0.08, 0.05], [0, -0.06, -0.33]], blade: [[0, -0.02, 0.02], [-0.25, -0.15, 0.05]], revolver: [[0.0, -0.05, 0.04], [-0.03, -0.065, 0.03]], lmg: [[0, -0.09, 0.05], [0, -0.07, -0.34]], dmr: [[0, -0.08, 0.05], [0, -0.06, -0.3]], knife: [[0, -0.02, 0.02], [-0.3, -0.25, 0.1]],
};
function outlineMat(w) {
  const m = new THREE.MeshBasicMaterial({ color: OUTC[1], side: THREE.BackSide });
  const W = w.toFixed(5);
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_SKINNING\ntransformed += normalize(objectNormal) * ' + W + ';\n#endif'); };
  m.customProgramCacheKey = () => 'outl' + W;
  return m;
}

export class Char {
  constructor(agent, base, opt = {}) {
    const A = AG[agent] || AG.wind;
    this.agent = agent; this.A = A; this.base = base; this.robot = base.k === 'robot';
    this.root = new THREE.Group();
    this.body = new THREE.Group(); this.root.add(this.body); // 죽을 때 넘어지는 축
    const model = SU.clone(base.scene); model.scale.setScalar(base.scale); if (base.k !== 'soldier') model.rotation.y = Math.PI; this.body.add(model); this.model = model;
    this.mats = []; this.skinned = [];
    const tint = new THREE.Color(A.tint ?? 0xffffff), acc = new THREE.Color(A.col);
    model.traverse(o => {
      if (o.isMesh) {
        o.castShadow = true; o.frustumCulled = false;
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        const nm = ms.map(m0 => {
          const m = m0.clone(); const n = (m.name || '').toLowerCase();
          if (/visor|joints|grey|black/.test(n) && !/body/.test(n)) { if (/visor|joints/.test(n)) { m.color = acc.clone(); m.emissive = acc.clone().multiplyScalar(0.55); } }
          else if (base.k === 'xbot') { m.color = new THREE.Color(A.suit ?? 0x2b303b); m.roughness = 0.45; }
          else if (m.color) m.color.multiply(tint);
          if (m.metalness !== undefined) { m.metalness = Math.min(m.metalness, 0.35); m.roughness = Math.max(m.roughness ?? 0.6, 0.55); }
          m.emissive = m.emissive || new THREE.Color(0); this.mats.push(m); return m;
        });
        o.material = Array.isArray(o.material) ? nm : nm[0];
        if (o.isSkinnedMesh) this.skinned.push(o);
      }
    });
    // 뼈 찾기
    const B = {}; model.traverse(o => { if (o.isBone) { const n = o.name.replace(/^mixamorig:?/, '').replace(/[.:]/g, ''); B[n] = B[n] || o; } });
    this.B = B;
    if (this.robot) {
      this.arm = { R: [B.UpperArmR, B.LowerArmR, B.Palm2R], L: [B.UpperArmL, B.LowerArmL, B.Palm2L] };
      this.leg = { R: [B.UpperLegR, B.LowerLegR, B.FootR], L: [B.UpperLegL, B.LowerLegL, B.FootL] };
      this.spine = [B.Abdomen, B.Torso || B.Torso_1].filter(Boolean); this.head = B.Head; this.hips = B.Hips;
    } else {
      this.arm = { R: [B.RightArm, B.RightForeArm, B.RightHand], L: [B.LeftArm, B.LeftForeArm, B.LeftHand] };
      this.leg = { R: [B.RightUpLeg, B.RightLeg, B.RightFoot], L: [B.LeftUpLeg, B.LeftLeg, B.LeftFoot] };
      this.spine = [B.Spine, B.Spine1, B.Spine2].filter(Boolean); this.head = B.Head; this.hips = B.Hips;
    }
    // 애니메이션
    this.mixer = new THREE.AnimationMixer(model);
    const clips = base.k === 'michelle' ? xbClips : base.clips;
    this.act = {};
    for (const k of ['idle', 'walk', 'run']) { const a = this.mixer.clipAction(clips[k]); a.play(); a.setEffectiveWeight(k === 'idle' ? 1 : 0); this.act[k] = a; }
    if (this.robot && clips.death) { const d = this.mixer.clipAction(clips.death); d.setLoop(THREE.LoopOnce, 1); d.clampWhenFinished = true; this.act.death = d; }
    // 총
    this.aim = new THREE.Group(); this.aim.position.set(0, this.robot ? 1.05 : 1.36, 0); this.root.add(this.aim);
    this.gunHold = new THREE.Group(); this.gunHold.position.set(0.16, -0.08, -0.34); this.aim.add(this.gunHold);
    this.gun = null; this.gunKey = '';
    // 요원 장식 (뼈에 붙임)
    this.decorate(A);
    // 외곽선
    model.updateMatrixWorld(true); let gsc = 1;
    if (this.skinned[0]) { const m = this.skinned[0]; m.geometry.computeBoundingBox(); const hg = m.geometry.boundingBox.max.y - m.geometry.boundingBox.min.y; m.computeBoundingBox(); const bb = m.boundingBox.clone().applyMatrix4(m.matrixWorld); const hw = bb.max.y - bb.min.y; if (hg > 0 && hw > 0) gsc = hw / hg; }
    base.outW = base.outW || 0.022 / gsc;
    this.outMat = outlineMat(base.outW); this.outs = [];
    if (opt.outline !== false) for (const m of this.skinned) {
      const o = new THREE.SkinnedMesh(m.geometry, this.outMat); o.bind(m.skeleton, m.bindMatrix); o.position.copy(m.position); o.quaternion.copy(m.quaternion); o.scale.copy(m.scale); o.frustumCulled = false; m.parent.add(o); this.outs.push(o);
    }
    // 발밑 그림자 + 이름표
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.25, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; this.root.add(sh); this.sh = sh;
    const c = document.createElement('canvas'); c.width = 256; c.height = 72; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false })); this.tag.scale.set(0.16, 0.045, 1); this.tag.position.y = 2.2; this.tag.renderOrder = 10; this.root.add(this.tag); this.c = c; this.t = t;
    this.die = 0; this.flash = 0; this.cr = 0; this.air = 0; this.rl = 0; this.phase = 0; this.fall = new THREE.Vector3(0, 0, 1); this.slash = 0; this.inspect = 0;
  }
  decorate(A) {
    const glow = new THREE.MeshStandardMaterial({ color: A.col, emissive: A.col, emissiveIntensity: 1.2 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1c1f26, roughness: 0.7 });
    this.model.updateMatrixWorld(true); const _ws = new THREE.Vector3();
    const add = (bone, geo, mat, pos, rot) => { if (!bone) return; const m = new THREE.Mesh(geo, mat); bone.getWorldScale(_ws); const s = 1 / (_ws.x || 1); m.scale.setScalar(s); m.position.set(pos[0] * s, pos[1] * s, pos[2] * s); if (rot) m.rotation.set(...rot); m.castShadow = true; bone.add(m); return m; };
    this.glowMat = glow;
    const d = A.deco || [];
    const sp2 = this.B.Spine2 || this.B.Torso || this.B.Torso_1, hd = this.head;
    // 모든 요원: 어깨 빛 띠 (팀 구분 대신 요원 색)
    if (d.includes('pack')) add(sp2, new THREE.BoxGeometry(0.22, 0.26, 0.09), dark, [0, 0.08, -0.14]);
    if (d.includes('packglow')) add(sp2, new THREE.BoxGeometry(0.06, 0.06, 0.02), glow, [0, 0.12, -0.19]);
    if (d.includes('band')) add(hd, new THREE.TorusGeometry(0.11, 0.018, 6, 20), glow, [0, 0.1, 0], [Math.PI / 2, 0, 0]);
    if (d.includes('scarf')) add(this.B.Neck || hd, new THREE.TorusGeometry(0.09, 0.035, 6, 16), glow, [0, 0.02, 0], [Math.PI / 2, 0, 0]);
    if (d.includes('horns')) { add(hd, new THREE.ConeGeometry(0.03, 0.12, 6), glow, [0.08, 0.2, 0.02], [0, 0, -0.5]); add(hd, new THREE.ConeGeometry(0.03, 0.12, 6), glow, [-0.08, 0.2, 0.02], [0, 0, 0.5]); }
    if (d.includes('halo')) add(hd, new THREE.TorusGeometry(0.13, 0.012, 6, 24), glow, [0, 0.3, 0], [Math.PI / 2, 0, 0]);
    if (d.includes('antenna')) add(hd, new THREE.CylinderGeometry(0.008, 0.008, 0.25, 6), glow, [0.06, 0.25, 0]);
    if (d.includes('shoulder')) { add(this.arm.R[0], new THREE.BoxGeometry(0.14, 0.06, 0.16), glow, [0, 0.05, 0]); add(this.arm.L[0], new THREE.BoxGeometry(0.14, 0.06, 0.16), glow, [0, 0.05, 0]); }
    const metal = new THREE.MeshStandardMaterial({ color: 0x3a3f48, metalness: 0.7, roughness: 0.35 });
    const glass = new THREE.MeshStandardMaterial({ color: new THREE.Color(A.col).lerp(new THREE.Color(0xffffff), 0.5), metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.35 });
    const cloth = new THREE.MeshStandardMaterial({ color: new THREE.Color(A.col).multiplyScalar(0.35), roughness: 0.95, side: THREE.DoubleSide });
    if (d.includes('goggles')) { add(hd, new THREE.BoxGeometry(0.2, 0.06, 0.06), glow, [0, 0.07, 0.1]); add(hd, new THREE.TorusGeometry(0.115, 0.012, 6, 20), dark, [0, 0.07, 0], [Math.PI / 2, 0, 0]); }
    if (d.includes('tanks')) { for (const x of [-0.07, 0.07]) { add(sp2, new THREE.CylinderGeometry(0.055, 0.055, 0.34, 12), metal, [x, 0.05, -0.17]); add(sp2, new THREE.CylinderGeometry(0.03, 0.03, 0.04, 8), glow, [x, 0.24, -0.17]); } }
    if (d.includes('mask')) add(hd, new THREE.BoxGeometry(0.13, 0.08, 0.08), metal, [0, -0.02, 0.11]);
    if (d.includes('helm')) { add(hd, new THREE.BoxGeometry(0.27, 0.16, 0.29), metal, [0, 0.13, 0]); add(hd, new THREE.BoxGeometry(0.22, 0.04, 0.02), glow, [0, 0.08, 0.15]); }
    if (d.includes('shieldback')) { const m = add(sp2, new THREE.CylinderGeometry(0.26, 0.26, 0.04, 6), metal, [0, 0.0, -0.2], [Math.PI / 2, 0, 0]); add(sp2, new THREE.CylinderGeometry(0.1, 0.1, 0.05, 6), glow, [0, 0.0, -0.23], [Math.PI / 2, 0, 0]); }
    if (d.includes('pauldron')) { add(this.arm.R[0], new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), metal, [0, 0.05, 0]); add(this.arm.L[0], new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), metal, [0, 0.05, 0]); }
    if (d.includes('hood')) { add(hd, new THREE.ConeGeometry(0.17, 0.3, 10, 1, true), cloth, [0, 0.12, -0.03], [-0.25, 0, 0]); }
    if (d.includes('fur')) add(this.B.Neck || hd, new THREE.TorusGeometry(0.12, 0.06, 8, 18), new THREE.MeshStandardMaterial({ color: 0xf2f6fa, roughness: 1 }), [0, -0.02, 0], [Math.PI / 2, 0, 0]);
    if (d.includes('crystals')) for (const arm of [this.arm.R[0], this.arm.L[0]]) { add(arm, new THREE.OctahedronGeometry(0.06, 0), glass, [0, 0.1, 0], [0, 0, 0.3]); add(arm, new THREE.OctahedronGeometry(0.04, 0), glow, [0.04, 0.13, 0.03]); }
    if (d.includes('beak')) add(hd, new THREE.ConeGeometry(0.035, 0.14, 6), dark, [0, 0.02, 0.15], [Math.PI / 2, 0, 0]);
    if (d.includes('coat') && sp2) { const m = add(sp2, new THREE.CylinderGeometry(0.2, 0.3, 0.7, 10, 1, true), cloth, [0, -0.45, -0.02]); }
    if (d.includes('wings') && sp2) for (const sx of [-1, 1]) { const m = add(sp2, new THREE.PlaneGeometry(0.5, 0.28), new THREE.MeshStandardMaterial({ color: A.col, emissive: A.col, emissiveIntensity: 0.8, transparent: true, opacity: 0.55, side: THREE.DoubleSide }), [sx * 0.26, 0.12, -0.18], [0, sx * 0.6, sx * 0.35]); }
    if (d.includes('coil') && sp2) { add(sp2, new THREE.CylinderGeometry(0.04, 0.04, 0.3, 8), metal, [0, 0.25, -0.16]); for (let i = 0; i < 3; i++) add(sp2, new THREE.TorusGeometry(0.06 - i * 0.012, 0.012, 6, 16), glow, [0, 0.16 + i * 0.08, -0.16], [Math.PI / 2, 0, 0]); add(sp2, new THREE.SphereGeometry(0.05, 10, 8), glow, [0, 0.42, -0.16]); }
    if (d.includes('dome')) add(hd, new THREE.SphereGeometry(0.19, 16, 12), glass, [0, 0.08, 0.01]);
    if (d.includes('airtank') && sp2) { add(sp2, new THREE.CapsuleGeometry(0.07, 0.25, 4, 10), new THREE.MeshStandardMaterial({ color: 0xe8b020, metalness: 0.4, roughness: 0.4 }), [0, 0.05, -0.18]); }
    if (d.includes('headphones')) { add(hd, new THREE.TorusGeometry(0.13, 0.015, 6, 20, Math.PI), dark, [0, 0.08, 0], [0, Math.PI / 2, 0]); for (const sx of [-1, 1]) add(hd, new THREE.CylinderGeometry(0.06, 0.06, 0.05, 14), glow, [sx * 0.13, 0.06, 0], [0, 0, Math.PI / 2]); }
    if (d.includes('speaker') && sp2) { add(sp2, new THREE.BoxGeometry(0.24, 0.3, 0.1), dark, [0, 0.06, -0.16]); for (const y of [0.12, -0.02]) add(sp2, new THREE.CylinderGeometry(0.06, 0.06, 0.02, 16), glow, [0, y, -0.215], [Math.PI / 2, 0, 0]); }
    if (d.includes('cape') && sp2) { const m = add(sp2, new THREE.BoxGeometry(0.42, 0.7, 0.02), new THREE.MeshStandardMaterial({ color: new THREE.Color(A.col).multiplyScalar(0.45), roughness: 0.9, side: THREE.DoubleSide }), [0, -0.18, -0.17]); this.cape = m; }
  }
  setGun(key) {
    if (this.gunKey === key) return; this.gunKey = key;
    if (this.gun) this.gunHold.remove(this.gun);
    this.gun = gunModel(key, false); this.gun.scale.setScalar(1.15); this.gunHold.add(this.gun);
    this.gun.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const h = HANDS[key] || HANDS.rifle; this.gripR = new THREE.Vector3(...h[0]).multiplyScalar(1.15); this.gripL = new THREE.Vector3(...h[1]).multiplyScalar(1.15);
  }
  setOutline(enemy, through) {
    this.outMat.color.setHex(enemy ? OUTC[1] : OUTC[0]);
    if (this._th !== through) { this._th = through; this.outMat.depthTest = !through; for (const o of this.outs) o.renderOrder = through ? 9 : 1; }
  }
  setStealth(a) { // 0~1 투명
    if (this._st === a) return; this._st = a;
    for (const m of this.mats) { m.transparent = a < 0.99; m.opacity = a; m.depthWrite = a > 0.5; }
    if (this.gun) this.gun.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = a < 0.99; o.material.opacity = a; } });
    for (const o of this.outs) o.visible = a > 0.5;
  }
  drawTag(name, hp, ally, armor) {
    const g = this.c.getContext('2d'); g.clearRect(0, 0, 256, 72);
    g.font = '900 25px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.7)';
    g.strokeText(name, 128, 28); g.fillStyle = ally ? '#8fd0ff' : '#ff8a9a'; g.fillText(name, 128, 28);
    if (ally) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(58, 42, 140, 12); g.fillStyle = '#56c7ff'; g.fillRect(60, 44, 136 * clamp(hp / HP, 0, 1), 8); if (armor > 0) { g.fillStyle = '#e8f4ff'; g.fillRect(60, 44, 136 * clamp(armor / 50, 0, 1), 3); } }
    this.t.needsUpdate = true;
  }
  fire(k = 1) { this.kickT = Math.min(1.4, (this.kickT || 0) + k); }
  muzzleWorld(v) { if (!this.gun || !this.gun.userData.muzzle || !this.root.visible) return null; this.gun.userData.muzzle.getWorldPosition(v); return v; }
  hit() { this.flash = 1; this.flinch = 1; this.flinchS = Math.random() < 0.5 ? -1 : 1; }
  kill(dir) { this.die = 0.0001; if (dir) this.fall.copy(dir).setY(0).normalize(); if (this.act.death) { this.act.death.reset().play(); this.act.death.setEffectiveWeight(1); } }
  revive() { this.die = 0; this.body.rotation.set(0, 0, 0); this.body.position.set(0, 0, 0); if (this.act.death) this.act.death.stop(); }
  // s: {spd, fwd, side, onG, crouch, rx, alive, reload, dt, ry}
  update(s) {
    const dt = s.dt;
    // 피격 번쩍
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 7); for (const m of this.mats) if (m.emissive) m.emissive.setRGB(this.flash * 0.9, this.flash * 0.3, this.flash * 0.3); }
    if (!s.alive) {
      // 쓰러짐: 맞은 방향으로 넘어지며 밀려남
      const k0 = this.die; this.die = Math.min(1, this.die + dt * 2.4); const k = 1 - Math.pow(1 - this.die, 3);
      if (!this.act.death) {
        // root는 몸 방향(ry)으로 돌아가 있으므로 로컬로 변환
        const lx = Math.cos(s.ry) * this.fall.x - Math.sin(s.ry) * this.fall.z, lz = Math.sin(s.ry) * this.fall.x + Math.cos(s.ry) * this.fall.z;
        this.body.rotation.x = lz * 1.45 * k; this.body.rotation.z = -lx * 1.45 * k;
        this.body.position.set(lx * 0.9 * k, 0, lz * 0.9 * k);
        for (const a of ['idle', 'walk', 'run']) this.act[a].setEffectiveWeight(a === 'idle' ? 1 : 0);
        this.mixer.update(dt * (1 - k));
      } else { for (const a of ['idle', 'walk', 'run']) this.act[a].setEffectiveWeight(0); this.mixer.update(dt); }
      this.tag.visible = false; this.aim.visible = false; return;
    }
    if (this.die) this.revive();
    this.aim.visible = true;
    // 이동 애니메이션 섞기
    this._spd = lerp(this._spd || 0, s.spd || 0, Math.min(1, dt * 7)); const spd = this._spd; const back = s.fwd < 0; // 속도 튐 줄이기
    const wr = clamp((spd - 3.5) / 2.2, 0, 1), ww = clamp(spd / 2, 0, 1) * (1 - wr);
    const wi = 1 - clamp(spd / 1.2, 0, 1);
    this._w = this._w || { idle: 1, walk: 0, run: 0 };
    const tw = { idle: wi, walk: ww * (1 - wi) + (spd > 0.3 && wr === 0 ? 0 : 0), run: wr };
    const sum = tw.idle + tw.walk + tw.run || 1;
    for (const k of ['idle', 'walk', 'run']) { this._w[k] = lerp(this._w[k], tw[k] / sum, Math.min(1, dt * 6)); this.act[k].setEffectiveWeight(this._w[k]); }
    if (this._w.run > 0.05 && this._w.walk > 0.05) { const wd = this.act.walk.getClip().duration, rd = this.act.run.getClip().duration; this.act.run.time = (this.act.walk.time / wd) * rd; } // 걷기·뛰기 발 박자 맞추기
    const ts = back ? -1 : 1;
    this.act.walk.timeScale = ts * clamp(spd / 1.8, 0.6, 1.6); this.act.run.timeScale = ts * clamp(spd / 5.5, 0.7, 1.4);
    this.mixer.update(dt);
    // 옆으로 걸으면 하체를 이동 방향으로 살짝 틀기
    if (this.hips && s.side) { const tw2 = clamp(s.side, -1, 1) * 0.6 * clamp(spd / 3, 0, 1); this._hy = lerp(this._hy || 0, tw2, Math.min(1, dt * 8)); this.hips.rotateY(this._hy); if (this.spine[0]) this.spine[0].rotateY(-this._hy); }
    this.cr = lerp(this.cr, s.crouch ? 1 : 0, Math.min(1, dt * 12)); this.air = lerp(this.air, s.onG ? 0 : 1, Math.min(1, dt * 8));
    this.model.position.y = -this.cr * (this.robot ? 0.22 : 0.38) - this.air * 0.05;
    this.root.updateMatrixWorld(true);
    // 앉기: 발을 땅에 붙이고 무릎 굽히기
    if (!this.robot && (this.cr > 0.02 || this.air > 0.05)) {
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.root.getWorldQuaternion(new THREE.Quaternion()));
      for (const side of ['L', 'R']) {
        const [u, l, f] = this.leg[side]; if (!u || !l || !f) continue;
        const foot = f.getWorldPosition(new THREE.Vector3()); foot.y = Math.max(foot.y + this.cr * 0.36 - this.air * 0.25, this.root.position.y + 0.08);
        const pole = l.getWorldPosition(new THREE.Vector3()).addScaledVector(fwd, 1.5);
        ik2(u, l, f, foot, pole);
      }
    }
    // 조준 각도: 상체 숙이기 + 총 방향
    this.ak = lerp(this.ak || 0, s.act ? 1 : 0, Math.min(1, dt * 7)); this.at = (this.at || 0) + dt; // 설치/해체: 상체 숙이고 손을 바닥으로
    const rx = clamp(s.rx, -1.1, 1.1) * (1 - this.ak) + this.ak * (0.95 + Math.sin(this.at * 13) * 0.05);
    this.aim.position.y = (this.robot ? 1.05 : 1.36) - this.cr * (this.robot ? 0.22 : 0.38);
    this.aim.rotation.x = rx;
    const per = rx / Math.max(1, this.spine.length) * 0.55;
    if (!this.robot) { for (const b of this.spine) b.rotateX(per); if (this.head) this.head.rotateX(rx * 0.25); }
    if (this.flinch > 0) { this.flinch = Math.max(0, this.flinch - dt * 5); const f = Math.sin(this.flinch * Math.PI) * 0.22; for (const b of this.spine) { b.rotateX(-f * 0.6); b.rotateZ(f * 0.4 * this.flinchS); } if (this.head) this.head.rotateX(-f); }
    // 재장전: 총 내리고 기울이기
    this.rl = lerp(this.rl, s.reload ? 1 : 0, Math.min(1, dt * 8));
    this.slash = Math.max(0, this.slash - dt * 4);
    this.kickT = Math.max(0, (this.kickT || 0) - dt * 9); const kk = Math.min(1, this.kickT);
    if (kk > 0 && !this.robot) for (const b of this.spine) b.rotateX(-kk * 0.04);
    this.gunHold.rotation.set(-this.rl * 0.5 + this.slash * 1.2 - this.ak * 0.9 + kk * 0.22, this.slash * 0.8 + this.ak * 0.5, this.rl * 0.7 + this.ak * 0.6);
    this.gunHold.position.set(0.16 - this.ak * 0.12 + 0, -0.08 - this.rl * 0.08 - this.ak * (0.1 + Math.abs(Math.sin(this.at * 13)) * 0.04), -0.34 + this.slash * 0.15 + this.ak * 0.1 + kk * 0.06);
    this.root.updateMatrixWorld(true);
    // 손을 총에 붙이기
    if (this.gun) {
      const pR = this.gun.localToWorld(this.gripR.clone()), pL = this.gun.localToWorld(this.gripL.clone());
      const side = new THREE.Vector3(1, 0, 0).applyQuaternion(this.root.getWorldQuaternion(new THREE.Quaternion()));
      const down = new THREE.Vector3(0, -1, 0);
      const [ru, rl, rh] = this.arm.R, [lu, ll, lh] = this.arm.L;
      if (ru && rl && rh) { const pole = rl.getWorldPosition(new THREE.Vector3()).addScaledVector(side, 0.6).addScaledVector(down, 0.8); ik2(ru, rl, rh, pR, pole); }
      if (lu && ll && lh) { const pole = ll.getWorldPosition(new THREE.Vector3()).addScaledVector(side, -0.6).addScaledVector(down, 0.8); ik2(lu, ll, lh, pL, pole); }
    }
    if (this.cape) this.cape.rotation.x = -0.15 - clamp(spd / 6, 0, 1) * 0.5 + Math.sin(performance.now() / 160) * 0.05;
    this.tag.visible = true;
  }
}
