// 오량 스쿼드 캐릭터(3인칭) · 1인칭 총/팔 · 애니메이션
import * as THREE from 'three';
import { AG, W, OUTC, HP } from './config.js?v=7';
import { clamp } from './world.js?v=7';

const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);

const SKIN = 0xf2c29b;
const shared = {
  skin: new THREE.MeshLambertMaterial({ color: SKIN }),
  dark: new THREE.MeshLambertMaterial({ color: 0x23262f }),
  dark2: new THREE.MeshLambertMaterial({ color: 0x3a3f4b }),
  metal: new THREE.MeshLambertMaterial({ color: 0x5c6370 }),
  glove: new THREE.MeshLambertMaterial({ color: 0x2b2e36 }),
  visor: new THREE.MeshLambertMaterial({ color: 0x111827, emissive: 0x0b2a3a }),
  white: new THREE.MeshLambertMaterial({ color: 0xf4f6fb }),
  wood: new THREE.MeshLambertMaterial({ color: 0x8a5a33 }),
  brass: new THREE.MeshLambertMaterial({ color: 0xd9a63c }),
};

/* ── 총 모델 (1인칭/3인칭 공용, 1인칭은 조금 더 자세히) ── */
// 앞쪽 = -z. 반환: group + userData {mag, bolt, muzzle, eject, adsY}
export function gunModel(key, fp) {
  const g = new THREE.Group(); const u = { adsY: 0.06 };
  const gm = fp ? new THREE.MeshLambertMaterial({ color: 0x2f333d }) : shared.dark;
  const acc = key === 'blade' ? new THREE.MeshLambertMaterial({ color: 0x8ff6ff, emissive: 0x2aa6b8 }) : new THREE.MeshLambertMaterial({ color: { pistol: 0x6b7280, smg: 0x3e7cff, rifle: 0xc8723a, shotgun: 0x8a5a33, sniper: 0x4a5a3a, knife: 0xff4655 }[key] || 0x666666 });
  const box = (w, h, d, m, x, y, z, p = g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
  const cyl = (r, l, m, x, y, z, p = g) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 10), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); p.add(o); return o; };
  const muzzle = new THREE.Object3D(); const eject = new THREE.Object3D();
  if (key === 'pistol') {
    box(0.04, 0.05, 0.2, gm, 0, 0.02, -0.06); u.bolt = box(0.042, 0.025, 0.2, shared.metal, 0, 0.055, -0.06);
    box(0.036, 0.11, 0.05, acc, 0, -0.045, 0.02).rotation.x = 0.25; u.mag = box(0.03, 0.06, 0.04, shared.dark2, 0, -0.08, 0.025);
    box(0.012, 0.015, 0.01, shared.white, 0, 0.075, -0.15); muzzle.position.set(0, 0.03, -0.17); eject.position.set(0.03, 0.06, -0.04); u.adsY = 0.077;
  } else if (key === 'smg') {
    box(0.055, 0.08, 0.34, gm, 0, 0, -0.1); box(0.05, 0.03, 0.2, acc, 0, 0.05, -0.12);
    cyl(0.016, 0.14, shared.metal, 0, 0.01, -0.33); box(0.04, 0.1, 0.05, gm, 0, -0.08, 0.03).rotation.x = 0.2;
    u.mag = box(0.035, 0.16, 0.045, shared.dark2, 0, -0.11, -0.1); box(0.035, 0.06, 0.16, gm, 0, -0.01, 0.15);
    box(0.03, 0.035, 0.04, shared.dark, 0, 0.08, -0.06); box(0.012, 0.012, 0.012, new THREE.MeshBasicMaterial({ color: 0xff3355 }), 0, 0.1, -0.06);
    muzzle.position.set(0, 0.01, -0.41); eject.position.set(0.04, 0.03, -0.08); u.adsY = 0.1;
  } else if (key === 'rifle') {
    box(0.06, 0.09, 0.46, gm, 0, 0, -0.16); box(0.055, 0.06, 0.24, acc, 0, -0.01, -0.36);
    cyl(0.017, 0.22, shared.metal, 0, 0.01, -0.58); box(0.045, 0.11, 0.06, gm, 0, -0.09, 0.03).rotation.x = 0.25;
    u.mag = box(0.042, 0.17, 0.07, shared.dark2, 0, -0.12, -0.14); u.mag.rotation.x = -0.25;
    box(0.05, 0.09, 0.22, acc, 0, -0.02, 0.18); box(0.035, 0.04, 0.12, shared.dark, 0, 0.07, -0.1);
    box(0.012, 0.03, 0.012, shared.dark, 0, 0.07, -0.46); u.bolt = box(0.02, 0.025, 0.05, shared.metal, 0.035, 0.03, -0.1);
    muzzle.position.set(0, 0.01, -0.7); eject.position.set(0.04, 0.03, -0.1); u.adsY = 0.095;
  } else if (key === 'shotgun') {
    box(0.065, 0.08, 0.36, gm, 0, 0, -0.12); cyl(0.024, 0.44, shared.metal, 0, 0.03, -0.42); cyl(0.022, 0.36, shared.dark2, 0, -0.025, -0.4);
    u.bolt = box(0.06, 0.05, 0.14, acc, 0, -0.03, -0.42); box(0.05, 0.1, 0.24, acc, 0, -0.03, 0.17); box(0.045, 0.1, 0.05, gm, 0, -0.08, 0.03).rotation.x = 0.25;
    u.mag = box(0.03, 0.03, 0.06, new THREE.MeshLambertMaterial({ color: 0xc23b3b }), 0, -0.06, -0.08);
    box(0.012, 0.02, 0.012, shared.white, 0, 0.065, -0.6); muzzle.position.set(0, 0.03, -0.66); eject.position.set(0.04, 0.0, -0.1); u.adsY = 0.073;
  } else if (key === 'sniper') {
    box(0.06, 0.08, 0.52, gm, 0, 0, -0.18); cyl(0.016, 0.42, shared.metal, 0, 0.01, -0.62);
    cyl(0.03, 0.24, shared.dark, 0, 0.09, -0.14); cyl(0.036, 0.04, shared.dark2, 0, 0.09, -0.27); cyl(0.034, 0.04, shared.dark2, 0, 0.09, -0.02);
    box(0.055, 0.12, 0.26, acc, 0, -0.03, 0.2); box(0.045, 0.1, 0.05, gm, 0, -0.08, 0.04).rotation.x = 0.25;
    u.mag = box(0.04, 0.08, 0.08, shared.dark2, 0, -0.08, -0.1); u.bolt = box(0.018, 0.018, 0.06, shared.metal, 0.05, 0.04, 0.0);
    muzzle.position.set(0, 0.01, -0.84); eject.position.set(0.04, 0.03, -0.02); u.adsY = 0.09;
  } else if (key === 'knife') {
    const bl = new THREE.MeshLambertMaterial({ color: 0xdfe6ee, emissive: 0x223040 });
    box(0.006, 0.05, 0.2, bl, 0, 0.0, -0.15); const tip = box(0.006, 0.035, 0.05, bl, 0, -0.008, -0.27); tip.rotation.x = -0.35;
    box(0.03, 0.015, 0.04, acc, 0, 0, -0.04); box(0.028, 0.035, 0.11, shared.dark, 0, -0.005, 0.04);
    muzzle.position.set(0, 0, -0.3); eject.position.set(0, 0, 0); u.adsY = 0.02;
  } else { // blade
    for (let i = 0; i < 3; i++) { const b = box(0.012, 0.03, 0.22, acc, (i - 1) * 0.05, 0.0, -0.12); b.rotation.y = (i - 1) * 0.15; }
    box(0.05, 0.04, 0.06, shared.dark, 0, -0.02, 0.02); muzzle.position.set(0, 0, -0.25); eject.position.set(0, 0, 0); u.adsY = 0.02;
  }
  g.add(muzzle, eject); u.muzzle = muzzle; u.eject = eject; u.key = key;
  if (u.mag) { u.magPos = u.mag.position.clone(); u.magRot = u.mag.rotation.clone(); }
  if (u.bolt) u.boltPos = u.bolt.position.clone();
  g.userData = u;
  return g;
}

/* ── 3인칭 캐릭터 ── */
const OUT_T = 0.022;
export function makeChar(agentKey, outlined = true) {
  const A = AG[agentKey] || AG.wind;
  const body = new THREE.MeshLambertMaterial({ color: A.col }), body2 = new THREE.MeshLambertMaterial({ color: new THREE.Color(A.col).multiplyScalar(0.55) }), acc = new THREE.MeshLambertMaterial({ color: A.col2 });
  const glow = new THREE.MeshLambertMaterial({ color: A.col, emissive: A.col, emissiveIntensity: 0.6 });
  const mats = [body, body2, acc];
  const root = new THREE.Group(); const meshes = [];
  const box = (p, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; p.add(o); meshes.push(o); return o; };
  const piv = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
  const hips = piv(root, 0, 0.95, 0);
  const legs = [];
  for (const s of [-1, 1]) {
    const th = piv(hips, s * 0.12, 0, 0); box(th, 0.17, 0.46, 0.2, body2, 0, -0.23, 0);
    const kn = piv(th, 0, -0.46, 0); box(kn, 0.15, 0.44, 0.18, shared.dark2, 0, -0.22, 0); box(kn, 0.18, 0.1, 0.28, shared.dark, 0, -0.44, -0.04);
    box(th, 0.18, 0.1, 0.21, body, 0, -0.38, -0.01);
    legs.push({ th, kn });
  }
  const up = piv(hips, 0, 0, 0); // 상체 (조준 방향으로 숙임)
  box(up, 0.4, 0.18, 0.25, shared.dark, 0, 0.06, 0);
  const torso = box(up, 0.48, 0.5, 0.27, body, 0, 0.4, 0);
  box(up, 0.34, 0.3, 0.06, acc, 0, 0.45, -0.14);
  box(up, 0.44, 0.06, 0.28, shared.dark, 0, 0.17, 0);
  const neck = piv(up, 0, 0.66, 0);
  const head = piv(neck, 0, 0, 0);
  box(head, 0.28, 0.3, 0.28, shared.skin, 0, 0.17, 0);
  box(head, 0.2, 0.05, 0.02, shared.visor, 0, 0.2, -0.145);
  // 팔: 조준 자세
  const armR = piv(up, 0.3, 0.58, 0); armR.rotation.set(-1.15, 0, 0.12); box(armR, 0.13, 0.32, 0.13, body, 0, -0.15, 0);
  const foreR = piv(armR, 0, -0.3, 0); foreR.rotation.set(-0.55, 0, 0); box(foreR, 0.11, 0.28, 0.11, body2, 0, -0.13, 0); box(foreR, 0.1, 0.09, 0.1, shared.glove, 0, -0.3, 0);
  const armL = piv(up, -0.3, 0.58, 0); armL.rotation.set(-1.25, 0.55, -0.15); box(armL, 0.13, 0.32, 0.13, body, 0, -0.15, 0);
  const foreL = piv(armL, 0, -0.3, 0); foreL.rotation.set(-0.35, 0, 0); box(foreL, 0.11, 0.28, 0.11, body2, 0, -0.13, 0); box(foreL, 0.1, 0.09, 0.1, shared.glove, 0, -0.3, 0);
  const gunHold = piv(up, 0.14, 0.42, -0.38);
  // 요원별 장식
  let flap = null;
  if (agentKey === 'wind') {
    box(head, 0.3, 0.1, 0.3, acc, 0, 0.34, 0.01); for (let i = 0; i < 4; i++) { const c = box(head, 0.07, 0.16, 0.07, acc, -0.1 + i * 0.07, 0.4, 0.06); c.rotation.x = -0.6; c.rotation.z = (i - 1.5) * 0.25; }
    box(neck, 0.32, 0.08, 0.3, glow, 0, 0.0, 0); flap = piv(neck, 0, 0, 0.14); box(flap, 0.1, 0.04, 0.4, glow, 0.06, 0, 0.2);
  } else if (agentKey === 'blaze') {
    box(head, 0.3, 0.1, 0.3, new THREE.MeshLambertMaterial({ color: 0x5a2a10 }), 0, 0.35, 0.01);
    box(head, 0.3, 0.07, 0.06, glow, 0, 0.23, -0.15);
    box(up, 0.16, 0.12, 0.3, glow, 0.3, 0.66, 0); box(up, 0.16, 0.12, 0.3, glow, -0.3, 0.66, 0);
  } else if (agentKey === 'guard') {
    box(head, 0.34, 0.16, 0.34, body, 0, 0.32, 0); box(head, 0.36, 0.04, 0.36, shared.dark, 0, 0.25, 0);
    box(up, 0.22, 0.16, 0.36, body2, 0.33, 0.62, 0); box(up, 0.22, 0.16, 0.36, body2, -0.33, 0.62, 0);
    box(up, 0.36, 0.42, 0.16, shared.dark2, 0, 0.42, 0.2); box(up, 0.08, 0.08, 0.04, glow, 0, 0.5, 0.29);
  } else { // shade
    box(head, 0.34, 0.36, 0.08, body2, 0, 0.2, 0.14); box(head, 0.34, 0.08, 0.34, body2, 0, 0.36, 0); box(head, 0.06, 0.3, 0.3, body2, 0.17, 0.2, 0.02); box(head, 0.06, 0.3, 0.3, body2, -0.17, 0.2, 0.02);
    box(head, 0.22, 0.1, 0.02, shared.dark, 0, 0.12, -0.145); box(head, 0.16, 0.025, 0.02, glow, 0, 0.21, -0.15);
    flap = piv(up, 0, 0.62, 0.15); box(flap, 0.46, 0.75, 0.03, body2, 0, -0.37, 0.02);
  }
  // 그림자 원
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; root.add(sh);
  // 외곽선 (적=빨강, 아군=파랑)
  const outMat = new THREE.MeshBasicMaterial({ color: OUTC[1], side: THREE.BackSide });
  const outs = [];
  if (outlined) for (const m of meshes.slice()) {
    const p = m.geometry.parameters; const o = new THREE.Mesh(m.geometry, outMat);
    o.scale.set(1 + 2 * OUT_T / p.width, 1 + 2 * OUT_T / p.height, 1 + 2 * OUT_T / p.depth); o.renderOrder = 1; m.add(o); outs.push(o);
  }
  // 이름표
  const c = document.createElement('canvas'); c.width = 256; c.height = 72; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false })); tag.scale.set(0.16, 0.045, 1); tag.position.y = 2.25; tag.renderOrder = 10; root.add(tag);
  const C = { root, hips, up, neck, head, legs, armR, armL, foreR, foreL, gunHold, flap, mats, glow, outMat, outs, meshes, tag, c, t, sh, gun: null, gunKey: '', phase: 0, die: 0, flash: 0, agent: agentKey };
  return C;
}
export function setCharGun(C, key) {
  if (C.gunKey === key) return; C.gunKey = key;
  if (C.gun) C.gunHold.remove(C.gun);
  C.gun = gunModel(key, false); C.gun.scale.setScalar(1.25); C.gunHold.add(C.gun);
  C.gun.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
export function setOutline(C, enemy, through) {
  C.outMat.color.setHex(enemy ? OUTC[1] : OUTC[0]);
  if (C._through !== through) { C._through = through; C.outMat.depthTest = !through; for (const o of C.outs) o.renderOrder = through ? 9 : 1; }
}
export function drawTag(C, name, hp, ally, armor) {
  const g = C.c.getContext('2d'); g.clearRect(0, 0, 256, 72);
  g.font = '900 25px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.7)';
  g.strokeText(name, 128, 28); g.fillStyle = ally ? '#8fd0ff' : '#ff8a9a'; g.fillText(name, 128, 28);
  if (ally) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(58, 42, 140, 12); g.fillStyle = '#56c7ff'; g.fillRect(60, 44, 136 * clamp(hp / HP, 0, 1), 8); if (armor > 0) { g.fillStyle = '#e8f4ff'; g.fillRect(60, 44, 136 * clamp(armor / 50, 0, 1), 3); } }
  C.t.needsUpdate = true;
}
// s: {spd, onG, crouch, rx, alive, t, moveDir}
export function animChar(C, s, dt) {
  const R = C.root;
  if (!s.alive) {
    C.die = Math.min(1, C.die + dt * 2.6); const k = ease(C.die);
    C.hips.rotation.x = lerp(0, 1.45, k); C.hips.position.y = lerp(0.95, 0.25, k); C.up.rotation.x = lerp(C.up.rotation.x, 0.3, k);
    for (const L of C.legs) { L.th.rotation.x = lerp(L.th.rotation.x, -0.3, k); L.kn.rotation.x = lerp(L.kn.rotation.x, 0.5, k); }
    C.tag.visible = false; return;
  }
  if (C.die) { C.die = 0; C.hips.rotation.x = 0; }
  C.tag.visible = true;
  const spd = s.spd || 0, run = clamp(spd / 6, 0, 1);
  C.phase += dt * (4 + spd * 1.6) * (spd > 0.4 ? 1 : 0);
  const sw = Math.sin(C.phase) * 0.75 * run * (s.fwd < 0 ? -1 : 1);
  const crouch = s.crouch ? 1 : 0;
  C._cr = lerp(C._cr || 0, crouch, Math.min(1, dt * 12)); const cr = C._cr;
  const air = s.onG ? 0 : 1; C._air = lerp(C._air || 0, air, Math.min(1, dt * 10));
  for (let i = 0; i < 2; i++) {
    const L = C.legs[i], ph = i ? sw : -sw;
    const thTarget = ph - cr * 0.9 - C._air * 0.5, knTarget = Math.max(0, -Math.sin(C.phase + (i ? Math.PI : 0))) * 1.0 * run + cr * 1.5 + C._air * 0.9;
    L.th.rotation.x = lerp(L.th.rotation.x, thTarget, Math.min(1, dt * 16)); L.kn.rotation.x = lerp(L.kn.rotation.x, knTarget, Math.min(1, dt * 16));
  }
  C.hips.position.y = lerp(C.hips.position.y, 0.95 - cr * 0.36 + Math.abs(Math.sin(C.phase)) * 0.04 * run, Math.min(1, dt * 14));
  C.up.rotation.x = lerp(C.up.rotation.x, clamp(s.rx, -1, 1) * 0.55 + cr * 0.15 + run * 0.08, Math.min(1, dt * 14));
  C.neck.rotation.x = lerp(C.neck.rotation.x, clamp(s.rx, -1, 1) * 0.35, Math.min(1, dt * 14));
  C.up.rotation.y = Math.sin(C.phase) * 0.08 * run;
  if (C.flap) C.flap.rotation.x = 0.3 + run * 0.6 + Math.sin(s.t * 9) * 0.15 * (0.3 + run);
  // 재장전: 총 내리기
  if (C.gun) { const rl = s.reload ? 1 : 0; C._rl = lerp(C._rl || 0, rl, Math.min(1, dt * 8)); C.gun.rotation.z = C._rl * 0.8; C.gun.rotation.x = C._rl * 0.4; C.armL.rotation.x = -1.25 + C._rl * 0.6; }
  if (C.flash > 0) { C.flash = Math.max(0, C.flash - dt * 6); for (const m of C.mats) m.emissive.setRGB(C.flash, C.flash * 0.9, C.flash * 0.9); }
}
export function hitFlash(C) { C.flash = 0.8; }

/* ── 1인칭 ── */
export class ViewModel {
  constructor(cam) {
    this.root = new THREE.Group(); cam.add(this.root); this.root.scale.setScalar(0.72);
    this.hold = new THREE.Group(); this.root.add(this.hold);
    this.guns = {}; this.key = ''; this.t = 0;
    this.sleeve = new THREE.MeshLambertMaterial({ color: 0x3fe3d4 });
    this.slash = 0; this.heavy = false; this.inspect = 0; this.cast = 0; this.swayX = 0; this.swayY = 0; this.kick = 0; this.kickR = 0; this.ads = 0; this.equip = 1; this.bob = 0; this.land = 0;
    // 팔 (총 기준 좌표)
    const box = (p, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
    this.handR = new THREE.Group(); this.hold.add(this.handR);
    box(this.handR, 0.055, 0.065, 0.08, shared.glove, 0, 0, 0); const frp = new THREE.Group(); frp.position.set(0.01, -0.02, 0.04); frp.rotation.set(0.95, 0.25, 0); this.handR.add(frp); box(frp, 0.07, 0.07, 0.3, this.sleeve, 0, 0, 0.15); box(frp, 0.072, 0.072, 0.05, shared.glove, 0, 0, 0.01);
    this.handL = new THREE.Group(); this.hold.add(this.handL);
    box(this.handL, 0.06, 0.06, 0.08, shared.glove, 0, 0, 0); const flp = new THREE.Group(); flp.position.set(-0.01, -0.02, 0.03); flp.rotation.set(0.85, -0.55, 0); this.handL.add(flp); box(flp, 0.07, 0.07, 0.34, this.sleeve, 0, 0, 0.17); box(flp, 0.072, 0.072, 0.05, shared.glove, 0, 0, 0.01);
    for (const o of [this.handR, this.handL]) o.traverse(m => { if (m.isMesh) m.renderOrder = 2; });
    // 총구 불꽃
    const fc = document.createElement('canvas'); fc.width = fc.height = 64; const g = fc.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,235,1)'); gr.addColorStop(0.25, 'rgba(255,210,90,.9)'); gr.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const ft = new THREE.CanvasTexture(fc);
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); this.flash.scale.set(0.22, 0.22, 1); this.flash.visible = false; this.flash.renderOrder = 3;
    this.flashT = 0;
  }
  setAgent(a) { this.sleeve.color.setHex((AG[a] || AG.wind).col); }
  setGun(key) {
    if (this.key === key) return;
    if (!this.guns[key]) { const g = gunModel(key, true); g.traverse(m => { if (m.isMesh) m.renderOrder = 2; }); this.guns[key] = g; this.hold.add(g); }
    for (const k in this.guns) this.guns[k].visible = k === key;
    if (key === 'knife') { this.guns[key].position.set(0.03, 0.02, -0.12); this.guns[key].rotation.set(0.25, 0.15, -0.3); }
    this.key = key; this.equip = 0;
    const g = this.guns[key]; g.add(this.flash); this.flash.position.copy(g.userData.muzzle.position).add(new THREE.Vector3(0, 0, -0.03));
    // 손 위치
    const hp = { pistol: [[0, -0.06, 0.03], [-0.02, -0.08, 0.0]], smg: [[0, -0.07, 0.04], [0, -0.06, -0.25]], rifle: [[0, -0.08, 0.04], [0, -0.06, -0.33]], shotgun: [[0, -0.08, 0.04], [0, -0.06, -0.42]], sniper: [[0, -0.08, 0.05], [0, -0.06, -0.36]], blade: [[0, -0.03, 0.02], [-0.18, -0.08, -0.05]], knife: [[0, -0.02, 0.03], [-0.32, -0.2, 0.08]] }[key];
    this.handR.position.set(...hp[0]); this.handL.position.set(...hp[1]); this.handLBase = this.handL.position.clone();
  }
  swing(heavy) { this.slash = 1; this.heavy = heavy; this.inspect = 0; }
  look() { if (this.equip >= 1) this.inspect = 2.4; }
  fire() { this.inspect = 0; this.kick = 1; this.kickR = (Math.random() - 0.5); this.flashT = 0.05; this.flash.visible = true; this.flash.material.rotation = Math.random() * 6; }
  // s: {dt, mdx, mdy, spd, onG, ads(0/1), reload(-1 or 0..1), crouch, scoped}
  update(s) {
    const dt = s.dt; this.t += dt; const g = this.guns[this.key]; if (!g) return;
    const u = g.userData;
    this.ads = lerp(this.ads, s.ads, Math.min(1, dt * 14));
    this.equip = Math.min(1, this.equip + dt / 0.35);
    this.swayX = lerp(this.swayX, clamp(-s.mdx * 0.0012, -0.05, 0.05), Math.min(1, dt * 10));
    this.swayY = lerp(this.swayY, clamp(s.mdy * 0.0012, -0.05, 0.05), Math.min(1, dt * 10));
    const moving = s.onG ? clamp(s.spd / 6, 0, 1) : 0;
    this.bob += dt * (6 + s.spd * 1.3) * (moving > 0.05 ? 1 : 0);
    const nA = 1 - this.ads * 0.85;
    const bx = Math.sin(this.bob) * 0.012 * moving * nA, by = -Math.abs(Math.cos(this.bob)) * 0.012 * moving * nA;
    const br = Math.sin(this.t * 1.6) * 0.003 * nA;
    this.kick = Math.max(0, this.kick - dt * 9); this.land = lerp(this.land, 0, Math.min(1, dt * 8));
    // 기본(허리) ↔ 조준
    const hip = [0.16, -0.155, -0.28], ad = [0, -u.adsY * 0.72, -0.18];
    let x = lerp(hip[0], ad[0], this.ads), y = lerp(hip[1], ad[1], this.ads), z = lerp(hip[2], ad[2], this.ads);
    x += bx + this.swayX * nA; y += by + br + this.swayY * nA - this.land * 0.03 + (s.crouch ? -0.008 : 0); z += this.kick * 0.05 * (this.ads ? 0.6 : 1);
    let rx = this.kick * 0.09 * nA + this.swayY * 0.8, ry = this.swayX * 1.2, rz = this.swayX * 1.5 + this.kickR * this.kick * 0.04;
    // 꺼내기
    const eq = 1 - ease(this.equip); y -= eq * 0.25; rx -= eq * 0.8;
    // 재장전 동작
    const p = s.reload;
    if (u.mag) { u.mag.position.copy(u.magPos); u.mag.rotation.copy(u.magRot); u.mag.visible = true; }
    if (u.bolt) u.bolt.position.copy(u.boltPos);
    this.handL.position.copy(this.handLBase);
    if (p >= 0 && this.key !== 'blade') {
      const a = ease(seg(p, 0, 0.15)) * (1 - ease(seg(p, 0.82, 1)));
      rz += a * 0.55; rx += a * 0.25; y -= a * 0.04; x -= a * 0.03;
      if (this.key === 'shotgun') { // 한 발씩 넣기
        const n = (p * 5) % 1; const ins = seg(p, 0.12, 0.82) > 0 && seg(p, 0.12, 0.82) < 1;
        if (ins) { this.handL.position.set(0.0, -0.12 + Math.sin(n * Math.PI) * 0.06, -0.1); u.mag.position.set(0, -0.12 + Math.sin(n * Math.PI) * 0.06, -0.08); }
        const pump = seg(p, 0.84, 0.95); if (u.bolt && pump > 0) u.bolt.position.z = u.boltPos.z + Math.sin(pump * Math.PI) * 0.09;
      } else if (u.mag) {
        const out = ease(seg(p, 0.15, 0.32)), gone = seg(p, 0.32, 0.4), inn = ease(seg(p, 0.42, 0.66));
        const drop = out * 0.22 + (gone > 0 && inn === 0 ? 0.25 : 0);
        u.mag.position.y = u.magPos.y - (inn > 0 ? (1 - inn) * 0.25 : drop);
        u.mag.visible = !(gone > 0.2 && inn === 0);
        // 왼손이 탄창 따라감
        const hand = p < 0.15 ? seg(p, 0, 0.15) : p < 0.4 ? 1 : p < 0.7 ? 1 : 1 - seg(p, 0.7, 0.85);
        this.handL.position.lerp(new THREE.Vector3(u.magPos.x - 0.02, u.mag.position.y - 0.06, u.magPos.z + 0.02), clamp(hand, 0, 1));
        // 장전 손잡이 당기기
        const cock = seg(p, 0.68, 0.82); if (u.bolt && cock > 0) { u.bolt.position.z = u.boltPos.z + Math.sin(cock * Math.PI) * 0.06; rx += Math.sin(cock * Math.PI) * 0.05; }
      }
    }
    // 칼 휘두르기
    if (this.slash > 0) {
      this.slash = Math.max(0, this.slash - dt * (this.heavy ? 1.8 : 3.2)); const q = 1 - this.slash;
      if (this.heavy) { const k = Math.sin(Math.min(1, q * 1.4) * Math.PI); z -= k * 0.22; x -= k * 0.1; y += k * 0.04; rx -= k * 0.5; }
      else { const k = ease(Math.min(1, q * 1.3)); const back = Math.sin(q * Math.PI); x += 0.1 - k * 0.32; y += 0.06 - k * 0.12; ry += 0.9 - k * 1.8; rz += -0.6 + k * 1.2; z -= back * 0.08; }
    }
    // 총 살펴보기 (F)
    if (this.inspect > 0) {
      this.inspect = Math.max(0, this.inspect - dt); const q = 1 - this.inspect / 2.4; const inA = ease(seg(q, 0, 0.18)) * (1 - ease(seg(q, 0.82, 1)));
      const flip = ease(seg(q, 0.4, 0.62));
      x -= inA * 0.12; y += inA * 0.04; z += inA * 0.04; ry += inA * (1.1 - flip * 2.0); rz += inA * (0.35 + Math.sin(q * 6) * 0.03); rx += inA * 0.15;
    }
    // 스킬 쓰는 손
    this.cast = Math.max(0, this.cast - dt * 2.5); if (this.cast > 0) { const k = Math.sin(Math.min(1, (1 - this.cast)) * Math.PI); y -= k * 0.12; rx -= k * 0.4; this.handL.position.add(new THREE.Vector3(0.05, 0.14 * k, -0.05 * k)); }
    this.root.position.set(x, y, z); this.root.rotation.set(rx, ry, rz);
    this.root.visible = !s.scoped;
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) this.flash.visible = false; }
  }
  muzzleWorld(v) { const g = this.guns[this.key]; return g ? g.userData.muzzle.getWorldPosition(v) : v; }
  ejectWorld(v) { const g = this.guns[this.key]; return g ? g.userData.eject.getWorldPosition(v) : v; }
}
