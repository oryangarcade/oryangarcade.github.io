// 오량 프로토콜 — 총 모델(1·3인칭 공용) · 1인칭 팔/총 · 모션
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { AG } from './config.js?v=22';
import { clamp } from './world.js?v=22';

const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const smooth = t => t * t * (3 - 2 * t);
const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
// 키프레임 [[t, x,y,z, rx,ry,rz], ...] 부드럽게 보간
function kf(list, q) {
  if (q <= list[0][0]) return list[0].slice(1);
  for (let i = 1; i < list.length; i++) {
    const b = list[i]; if (q <= b[0]) { const a = list[i - 1]; const k = smooth((q - a[0]) / (b[0] - a[0])); const o = []; for (let j = 1; j < 7; j++) o.push(lerp(a[j], b[j], k)); return o; }
  }
  return list[list.length - 1].slice(1);
}

const STD = (color, metalness, roughness, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
const M = {
  gun: STD(0x2b2f36, 0.55, 0.38), poly: STD(0x1b1d22, 0.05, 0.72), steel: STD(0x9aa4ae, 1, 0.24), dsteel: STD(0x4a5059, 0.9, 0.32),
  wood: STD(0x7a4a2a, 0.0, 0.62), brass: STD(0xd6a43a, 1, 0.3), red: STD(0xc8323c, 0.2, 0.45), lens: STD(0x10181e, 0.2, 0.05, { emissive: 0x0a2230 }),
  dot: new THREE.MeshBasicMaterial({ color: 0xff2440 }), white: STD(0xf2f4f8, 0.1, 0.5),
  blade: STD(0xd9e0e8, 1, 0.16), bladeEdge: STD(0xf4f8ff, 1, 0.08), glove: STD(0x24262c, 0.05, 0.8), glove2: STD(0x3a3d45, 0.1, 0.7),
};
const ACC = { lmg: 0x5a6a3a, dmr: 0x3a4a5a, revolver: 0x7a4a2a, pistol: 0x6b7280, smg: 0x2f6fe8, rifle: 0xc26a32, shotgun: 0x7a4a2a, sniper: 0x4a5a3a, knife: 0xff4655 };

// 칼 날 재질: 검은 크롬 + 다마스커스 무늬
let _km = null, _cm = null;
function knifeMat() {
  if (_km) return _km;
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  const lg = x.createLinearGradient(0, 0, 0, 128); lg.addColorStop(0, '#5a606b'); lg.addColorStop(0.35, '#2a2e36'); lg.addColorStop(0.75, '#16181d'); lg.addColorStop(1, '#8a929e'); x.fillStyle = lg; x.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${Math.random() < 0.5 ? '200,210,225' : '10,10,14'},${0.08 + Math.random() * 0.14})`; x.lineWidth = 1 + Math.random() * 1.5; x.beginPath(); const y0 = Math.random() * 128, a = 4 + Math.random() * 10, f = 0.01 + Math.random() * 0.03, ph = Math.random() * 6; for (let px = 0; px <= 512; px += 8) { const py = y0 + Math.sin(px * f + ph) * a + Math.sin(px * f * 2.3) * a * 0.4; px ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(4, 25); t.offset.set(0, 0.65); t.anisotropy = 8;
  _km = new THREE.MeshStandardMaterial({ map: t, metalness: 1, roughness: 0.18, envMapIntensity: 1.4 }); return _km;
}
function carbonMat() {
  if (_cm) return _cm;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#111317'; x.fillRect(0, 0, 64, 64);
  for (let yy = 0; yy < 64; yy += 8) for (let xx = 0; xx < 64; xx += 8) { x.fillStyle = (xx + yy) % 16 ? '#262a31' : '#1a1d22'; x.fillRect(xx + 1, yy + 1, 6, 6); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 4); t.colorSpace = THREE.SRGBColorSpace;
  _cm = new THREE.MeshStandardMaterial({ map: t, metalness: 0.3, roughness: 0.4 }); return _cm;
}

/* ── 총 모델 ── 앞쪽 = -z. 반환 group.userData {mag, bolt, muzzle, eject, adsY} */
export function gunModel(key, fp) {
  const g = new THREE.Group(); const u = { adsY: 0.06 };
  const acc = key === 'blade' ? STD(0x8ff6ff, 0.3, 0.2, { emissive: 0x2aa6b8, emissiveIntensity: 1.2 }) : STD(ACC[key] || 0x666666, 0.35, 0.45);
  const box = (w, h, d, m, x, y, z, p = g) => {
    const r = Math.min(w, h, d) * 0.22; const geo = fp && r > 0.002 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); p.add(o); return o;
  };
  const cyl = (r, l, m, x, y, z, p = g, seg = 14) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, fp ? seg : 8), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); p.add(o); return o; };
  const rail = (z0, z1, y) => { if (!fp) return; box(0.03, 0.008, z1 - z0, M.dsteel, 0, y, (z0 + z1) / 2); for (let z = z0 + 0.008; z < z1; z += 0.016) { const t = box(0.034, 0.004, 0.006, M.dsteel, 0, y + 0.004, z); } };
  const guard = (z, y) => { if (!fp) return; const t = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0045, 6, 16, Math.PI), M.poly); t.rotation.set(0, Math.PI / 2, Math.PI); t.position.set(0, y, z); g.add(t); const tr = box(0.006, 0.022, 0.006, M.dsteel, 0, y - 0.008, z + 0.004); tr.rotation.x = 0.35; };
  const reddot = (z, y) => { // 반사식 조준경 (렌즈 + 빛나는 점)
    box(0.03, 0.01, 0.056, M.dsteel, 0, y, z); box(0.036, 0.008, 0.03, M.gun, 0, y + 0.007, z + 0.008);
    const cy = y + 0.03, fz = z - 0.026;
    box(0.004, 0.046, 0.044, M.gun, 0.024, cy, z - 0.01); box(0.004, 0.046, 0.044, M.gun, -0.024, cy, z - 0.01);
    const top = box(0.052, 0.004, 0.046, M.gun, 0, cy + 0.024, z - 0.01); top.rotation.x = -0.05;
    box(0.052, 0.006, 0.005, acc, 0, cy - 0.021, fz); box(0.052, 0.004, 0.005, M.gun, 0, cy + 0.0225, fz);
    if (fp) {
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.046, 0.042), new THREE.MeshStandardMaterial({ color: 0x8fd4ff, metalness: 0.5, roughness: 0.02, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })); lens.position.set(0, cy, fz + 0.001); g.add(lens);
      const rc = document.createElement('canvas'); rc.width = rc.height = 64; const x = rc.getContext('2d');
      const gl = x.createRadialGradient(32, 32, 0, 32, 32, 12); gl.addColorStop(0, 'rgba(255,90,100,1)'); gl.addColorStop(0.35, 'rgba(255,40,60,.9)'); gl.addColorStop(1, 'rgba(255,0,30,0)'); x.fillStyle = gl; x.fillRect(0, 0, 64, 64);
      x.strokeStyle = 'rgba(255,60,80,.75)'; x.lineWidth = 2.2; x.beginPath(); x.arc(32, 32, 22, 0, Math.PI * 2); x.stroke();
      const rt = new THREE.CanvasTexture(rc); rt.colorSpace = THREE.SRGBColorSpace;
      const ret = new THREE.Mesh(new THREE.PlaneGeometry(0.014, 0.014), new THREE.MeshBasicMaterial({ map: rt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); ret.position.set(0, cy, fz + 0.002); ret.renderOrder = 5; g.add(ret); u.reticle = ret;
    }
    u.dotY = cy; return top;
  };
  const muzzle = new THREE.Object3D(); const eject = new THREE.Object3D();
  if (key === 'pistol') {
    box(0.038, 0.03, 0.19, M.poly, 0, 0.026, -0.058); u.bolt = box(0.042, 0.036, 0.21, M.gun, 0, 0.058, -0.062);
    box(0.0425, 0.008, 0.12, acc, 0, 0.05, -0.09);
    if (fp) { for (let i = 0; i < 6; i++) box(0.0435, 0.022, 0.0035, M.dsteel, 0, 0.06, 0.012 + i * 0.008); box(0.03, 0.012, 0.04, M.dsteel, 0, 0.074, -0.055); }
    const gr = box(0.036, 0.115, 0.052, M.poly, 0, -0.045, 0.022); gr.rotation.x = 0.25;
    u.mag = box(0.03, 0.1, 0.042, M.dsteel, 0, -0.056, 0.031); u.mag.rotation.x = 0.25;
    box(0.005, 0.011, 0.008, M.white, 0, 0.081, -0.158); box(0.006, 0.012, 0.008, M.gun, 0.008, 0.082, 0.03); box(0.006, 0.012, 0.008, M.gun, -0.008, 0.082, 0.03); guard(-0.03, -0.006); cyl(0.0085, 0.012, M.dsteel, 0, 0.056, -0.171);
    muzzle.position.set(0, 0.056, -0.18); eject.position.set(0.03, 0.07, -0.04); u.adsY = 0.089;
  } else if (key === 'smg') {
    box(0.055, 0.08, 0.34, M.gun, 0, 0, -0.1); box(0.05, 0.034, 0.2, acc, 0, 0.05, -0.12);
    cyl(0.02, 0.06, M.dsteel, 0, 0.01, -0.29); cyl(0.016, 0.12, M.steel, 0, 0.01, -0.33);
    const gr = box(0.04, 0.1, 0.05, M.poly, 0, -0.08, 0.03); gr.rotation.x = 0.2; guard(-0.02, -0.035);
    u.mag = box(0.035, 0.17, 0.045, M.poly, 0, -0.115, -0.1); box(0.03, 0.055, 0.16, M.poly, 0, -0.005, 0.15); box(0.05, 0.075, 0.02, M.poly, 0, -0.015, 0.235);
    rail(-0.2, 0.02, 0.07); reddot(-0.06, 0.08); u.bolt = box(0.014, 0.018, 0.03, M.steel, 0.032, 0.03, -0.05);
    muzzle.position.set(0, 0.01, -0.4); eject.position.set(0.04, 0.03, -0.08); u.adsY = 0.106;
  } else if (key === 'rifle') {
    box(0.06, 0.09, 0.46, M.gun, 0, 0, -0.16); box(0.058, 0.066, 0.24, acc, 0, -0.005, -0.36);
    if (fp) for (let i = 0; i < 4; i++) box(0.062, 0.01, 0.03, M.poly, 0, -0.005, -0.28 - i * 0.05);
    cyl(0.017, 0.22, M.steel, 0, 0.01, -0.58); cyl(0.024, 0.06, M.dsteel, 0, 0.01, -0.7, g, 6);
    const gr = box(0.045, 0.11, 0.06, M.poly, 0, -0.09, 0.03); gr.rotation.x = 0.25; guard(-0.02, -0.04);
    u.mag = box(0.042, 0.17, 0.07, M.poly, 0, -0.12, -0.14); u.mag.rotation.x = -0.25;
    box(0.05, 0.09, 0.22, acc, 0, -0.02, 0.18); box(0.054, 0.1, 0.025, M.poly, 0, -0.025, 0.295);
    rail(-0.3, 0.02, 0.054); reddot(-0.1, 0.064);
    u.bolt = box(0.02, 0.025, 0.05, M.steel, 0.035, 0.03, -0.1);
    muzzle.position.set(0, 0.01, -0.74); eject.position.set(0.04, 0.03, -0.1); u.adsY = 0.112;
  } else if (key === 'shotgun') {
    box(0.065, 0.08, 0.36, M.gun, 0, 0, -0.12); cyl(0.024, 0.46, M.dsteel, 0, 0.03, -0.43); cyl(0.022, 0.36, M.gun, 0, -0.025, -0.4);
    u.bolt = box(0.062, 0.052, 0.15, acc, 0, -0.028, -0.42); if (fp) for (let i = 0; i < 5; i++) box(0.066, 0.006, 0.006, M.poly, 0, -0.028, -0.36 - i * 0.025, u.bolt.parent);
    box(0.05, 0.1, 0.24, acc, 0, -0.03, 0.17); box(0.054, 0.11, 0.025, M.poly, 0, -0.035, 0.29);
    const gr = box(0.045, 0.1, 0.05, M.poly, 0, -0.08, 0.03); gr.rotation.x = 0.25; guard(-0.02, -0.035);
    u.mag = box(0.03, 0.03, 0.06, M.red, 0, -0.06, -0.08); if (fp) cyl(0.006, 0.008, M.brass, 0, -0.06, -0.047, g, 10);
    if (fp) for (let i = 0; i < 4; i++) { const sh = cyl(0.01, 0.05, M.red, 0.036, 0.0, -0.04 - i * 0.022); sh.rotation.set(0, 0, Math.PI / 2); }
    box(0.01, 0.018, 0.01, M.white, 0, 0.062, -0.63); muzzle.position.set(0, 0.03, -0.67); eject.position.set(0.04, 0.0, -0.1); u.adsY = 0.073;
  } else if (key === 'sniper') {
    box(0.06, 0.08, 0.52, M.gun, 0, 0, -0.18); cyl(0.016, 0.44, M.steel, 0, 0.01, -0.63); cyl(0.026, 0.07, M.dsteel, 0, 0.01, -0.86, g, 8);
    cyl(0.03, 0.26, M.dsteel, 0, 0.095, -0.14); cyl(0.038, 0.05, M.gun, 0, 0.095, -0.29); cyl(0.034, 0.04, M.gun, 0, 0.095, -0.0);
    if (fp) { const l = cyl(0.031, 0.002, M.lens, 0, 0.095, -0.316); l.material = M.lens; cyl(0.012, 0.02, M.gun, 0, 0.13, -0.14); }
    box(0.02, 0.03, 0.04, M.dsteel, 0, 0.055, -0.22); box(0.02, 0.03, 0.04, M.dsteel, 0, 0.055, -0.04);
    box(0.055, 0.12, 0.28, acc, 0, -0.03, 0.21); box(0.058, 0.13, 0.025, M.poly, 0, -0.035, 0.35);
    const gr = box(0.045, 0.1, 0.05, M.poly, 0, -0.08, 0.04); gr.rotation.x = 0.25; guard(-0.01, -0.035);
    u.mag = box(0.04, 0.08, 0.08, M.poly, 0, -0.08, -0.1); u.bolt = box(0.018, 0.018, 0.06, M.steel, 0.05, 0.04, 0.0);
    if (fp) { const kn = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), M.steel); kn.position.set(0.075, 0.04, 0.02); g.add(kn); }
    muzzle.position.set(0, 0.01, -0.9); eject.position.set(0.04, 0.03, -0.02); u.adsY = 0.095;
  } else if (key === 'lmg') {
    box(0.07, 0.1, 0.5, M.gun, 0, 0, -0.16); box(0.064, 0.05, 0.28, acc, 0, -0.03, -0.4);
    for (let i = 0; i < 6; i++) cyl(0.024, 0.012, M.dsteel, 0, 0.012, -0.47 - i * 0.03);
    cyl(0.018, 0.3, M.steel, 0, 0.012, -0.62); cyl(0.026, 0.07, M.dsteel, 0, 0.012, -0.8, g, 6);
    u.mag = box(0.09, 0.1, 0.11, M.poly, -0.045, -0.06, -0.13); box(0.05, 0.04, 0.09, M.dsteel, 0.035, 0.02, -0.12);
    const gr = box(0.045, 0.11, 0.06, M.poly, 0, -0.09, 0.05); gr.rotation.x = 0.25; guard(0, -0.04);
    box(0.05, 0.1, 0.22, acc, 0, -0.025, 0.2); box(0.054, 0.11, 0.025, M.poly, 0, -0.03, 0.31);
    const bp = box(0.012, 0.12, 0.012, M.dsteel, 0.02, -0.08, -0.55); bp.rotation.z = 0.3; const bp2 = box(0.012, 0.12, 0.012, M.dsteel, -0.02, -0.08, -0.55); bp2.rotation.z = -0.3;
    rail(-0.3, 0.02, 0.058); reddot(-0.12, 0.068); u.bolt = box(0.02, 0.025, 0.05, M.steel, 0.04, 0.03, -0.05);
    muzzle.position.set(0, 0.012, -0.84); eject.position.set(0.04, 0.03, -0.1);
  } else if (key === 'dmr') {
    box(0.058, 0.08, 0.5, M.gun, 0, 0, -0.17); box(0.054, 0.06, 0.2, acc, 0, -0.01, -0.36);
    cyl(0.015, 0.36, M.steel, 0, 0.012, -0.62); cyl(0.022, 0.05, M.dsteel, 0, 0.012, -0.8, g, 8);
    cyl(0.024, 0.2, M.dsteel, 0, 0.085, -0.13); cyl(0.03, 0.035, M.gun, 0, 0.085, -0.24); cyl(0.028, 0.03, M.gun, 0, 0.085, -0.03);
    if (fp) { const l = cyl(0.025, 0.002, M.lens, 0, 0.085, -0.259); l.material = M.lens; }
    box(0.018, 0.025, 0.03, M.dsteel, 0, 0.055, -0.19); box(0.018, 0.025, 0.03, M.dsteel, 0, 0.055, -0.07);
    u.mag = box(0.038, 0.1, 0.06, M.poly, 0, -0.09, -0.12); u.mag.rotation.x = -0.15;
    const gr = box(0.045, 0.1, 0.05, M.poly, 0, -0.08, 0.04); gr.rotation.x = 0.25; guard(-0.01, -0.035);
    box(0.05, 0.1, 0.24, acc, 0, -0.025, 0.2); box(0.054, 0.11, 0.025, M.poly, 0, -0.03, 0.33); u.bolt = box(0.018, 0.02, 0.04, M.steel, 0.035, 0.03, -0.06);
    muzzle.position.set(0, 0.012, -0.84); eject.position.set(0.04, 0.03, -0.06); u.adsY = 0.085;
  } else if (key === 'revolver') {
    box(0.036, 0.04, 0.09, M.gun, 0, 0.045, -0.02); cyl(0.014, 0.17, M.steel, 0, 0.055, -0.14); box(0.012, 0.014, 0.17, M.gun, 0, 0.072, -0.14);
    u.mag = cyl(0.026, 0.05, M.dsteel, 0, 0.04, -0.035, g, 12); if (fp) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const h = cyl(0.006, 0.052, M.poly, Math.cos(a) * 0.015, 0.04 + Math.sin(a) * 0.015, -0.035, g, 6); }
    const gr = box(0.034, 0.1, 0.045, M.wood, 0, -0.02, 0.04); gr.rotation.x = 0.4; guard(-0.005, 0.005);
    box(0.006, 0.014, 0.008, M.white, 0, 0.085, -0.215); box(0.02, 0.016, 0.01, M.gun, 0, 0.074, 0.02); const hm = box(0.008, 0.02, 0.016, M.steel, 0, 0.07, 0.03); hm.rotation.x = -0.5;
    muzzle.position.set(0, 0.055, -0.23); eject.position.set(0, 0.04, -0.03); u.adsY = 0.081;
  } else if (key === 'knife') {
    // 날: 옆모습(앞쪽 x+, 위 y+) → -z 방향으로 돌림
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.012); sh.lineTo(0.15, 0.013); sh.quadraticCurveTo(0.2, 0.012, 0.245, -0.002);
    sh.quadraticCurveTo(0.2, -0.02, 0.12, -0.026); sh.lineTo(0.02, -0.026); sh.quadraticCurveTo(0.004, -0.026, 0, -0.018); sh.lineTo(0, 0.012);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.0012, bevelEnabled: true, bevelThickness: 0.0026, bevelSize: 0.0022, bevelSegments: fp ? 2 : 1, curveSegments: fp ? 10 : 4 });
    geo.translate(0, 0, -0.0006);
    const bl = new THREE.Mesh(geo, knifeMat()); bl.rotation.y = Math.PI / 2; bl.position.set(0, 0.006, -0.012); g.add(bl);
    // 날 끝 빛나는 선
    const ec = new THREE.CurvePath(); ec.add(new THREE.QuadraticBezierCurve(new THREE.Vector2(0.243, -0.0035), new THREE.Vector2(0.2, -0.0215), new THREE.Vector2(0.12, -0.0275))); ec.add(new THREE.LineCurve(new THREE.Vector2(0.12, -0.0275), new THREE.Vector2(0.022, -0.0275)));
    const ep = ec.getSpacedPoints(fp ? 40 : 12).map(v => new THREE.Vector3(v.x, v.y, 0));
    const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.35, 0.6), toneMapped: false });
    const edge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ep), fp ? 48 : 12, fp ? 0.00095 : 0.0015, 5), glow); bl.add(edge); u.glow = glow;
    // 등쪽 각인선
    const sp = [new THREE.Vector3(0.02, 0.006, 0), new THREE.Vector3(0.15, 0.007, 0), new THREE.Vector3(0.19, 0.004, 0)];
    for (const z of fp ? [0.0034, -0.0034] : []) { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp.map(v => v.clone().setZ(z))), 16, 0.00045, 4), glow); bl.add(t); }
    // 가드 (V자) + 보석
    const ga = box(0.016, 0.036, 0.012, M.dsteel, 0, 0.012, -0.004); ga.rotation.x = -0.35; const gb = box(0.016, 0.036, 0.012, M.dsteel, 0, -0.02, -0.004); gb.rotation.x = 0.35;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.0065, 0), new THREE.MeshStandardMaterial({ color: 0xff2040, emissive: 0xff1030, emissiveIntensity: 2.2, metalness: 0.2, roughness: 0.15 })); gem.position.set(0, -0.004, -0.004); gem.scale.set(1.6, 1, 1); g.add(gem); u.gem = gem;
    const grip = cyl(0.0132, 0.105, carbonMat(), 0, -0.002, 0.058);
    if (fp) for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.0138, 0.0014, 6, 18), i % 3 === 0 ? M.steel : glow); r.position.set(0, -0.002, 0.012 + i * 0.03); g.add(r); }
    const pm = box(0.02, 0.026, 0.018, M.dsteel, 0, -0.002, 0.118); const pg = gem.clone(); pg.scale.setScalar(0.8); pg.position.set(0, -0.002, 0.128); g.add(pg);
    muzzle.position.set(0, 0, -0.25); eject.position.set(0, 0, 0); u.adsY = 0.02; u.knife = true;
  } else { // blade (칼바람 궁)
    for (let i = 0; i < 3; i++) { const b = box(0.012, 0.03, 0.22, acc, (i - 1) * 0.05, 0.0, -0.12); b.rotation.y = (i - 1) * 0.15; }
    box(0.05, 0.04, 0.06, M.dsteel, 0, -0.02, 0.02); muzzle.position.set(0, 0, -0.25); eject.position.set(0, 0, 0); u.adsY = 0.02;
  }
  if (u.dotY) u.adsY = u.dotY;
  if (key === 'knife') { // 손잡이 가운데를 축으로 돌리기 위한 축
    const spin = new THREE.Group(); spin.position.set(0, -0.002, 0.05); const kids = g.children.slice();
    for (const c of kids) { g.remove(c); c.position.z -= 0.05; c.position.y += 0.002; spin.add(c); } g.add(spin); u.spin = spin;
  }
  g.add(muzzle, eject); u.muzzle = muzzle; u.eject = eject; u.key = key;
  if (u.mag) { u.magPos = u.mag.position.clone(); u.magRot = u.mag.rotation.clone(); }
  if (u.bolt) u.boltPos = u.bolt.position.clone();
  g.userData = u;
  return g;
}

/* ── 1인칭 손 (장갑 + 손가락) ── */
function makeHand(right, sleeve) {
  const h = new THREE.Group(); const s = right ? 1 : -1;
  const rb = (w, hh, d, m, x, y, z, p = h) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, hh, d, 2, Math.min(w, hh, d) * 0.4), m); o.position.set(x, y, z); p.add(o); return o; };
  rb(0.05, 0.07, 0.075, M.glove, 0, -0.005, 0.005); rb(0.052, 0.03, 0.05, M.glove2, 0, 0.02, 0.012);
  // 손가락: 손잡이를 감싸듯 구부림
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Group(); f.position.set(-s * 0.026, 0.022 - i * 0.017, -0.026); h.add(f);
    rb(0.022, 0.015, 0.03, M.glove, -s * 0.012, 0, -0.008, f); const f2 = new THREE.Group(); f2.position.set(-s * 0.026, 0, -0.012); f2.rotation.y = s * 1.2; f.add(f2); rb(0.022, 0.014, 0.026, M.glove, -s * 0.0, 0, -0.008, f2);
    f.rotation.y = s * 0.9;
  }
  const th = new THREE.Group(); th.position.set(s * 0.02, 0.025, -0.02); th.rotation.set(-0.3, -s * 0.5, 0); h.add(th); rb(0.018, 0.018, 0.045, M.glove, 0, 0, -0.016, th);
  // 팔뚝 + 소매
  const fr = new THREE.Group(); fr.position.set(0.0, -0.015, 0.045); fr.rotation.set(right ? 0.95 : 0.85, right ? 0.25 : -0.55, 0); h.add(fr);
  rb(0.058, 0.06, 0.06, M.glove2, 0, 0, 0.015, fr);
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.26, 4, 12), sleeve); arm.rotation.x = Math.PI / 2; arm.position.z = 0.19; fr.add(arm);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.007, 8, 18), M.glove2); cuff.position.z = 0.058; fr.add(cuff);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0395, 0.0395, 0.02, 14, 1, true), M.poly); band.rotation.x = Math.PI / 2; band.position.z = 0.12; fr.add(band);
  return h;
}

/* ── 1인칭 ── */
const GUN_INSPECT = [[0, 0, 0, 0, 0, 0, 0], [0.13, -0.13, 0.05, 0.06, 0.12, 0.95, 0.3], [0.4, -0.12, 0.065, 0.06, 0.18, 1.1, 0.38], [0.55, -0.09, 0.05, 0.05, 0.05, 0.15, -0.05], [0.66, -0.07, 0.035, 0.04, -0.12, -0.78, -0.48], [0.86, -0.065, 0.03, 0.035, -0.14, -0.9, -0.52], [1, 0, 0, 0, 0, 0, 0]];
// 칼 살펴보기: 가운데로 들어올림 → 손가락으로 휙휙 플립 → 위로 던져 잡기 → 손바닥 위 회전 → 좌우로 베기 → 마무리 플립
const KNIFE_INSPECT = [[0, 0, 0, 0, 0, 0, 0], [0.07, -0.12, 0.05, -0.04, 0.9, -0.25, 2.2], [0.28, -0.13, 0.06, -0.04, 0.95, -0.2, 2.25], [0.33, -0.1, 0.0, -0.02, 0.75, -0.25, 2.0], [0.48, -0.12, 0.05, -0.04, 0.9, -0.25, 2.2], [0.74, -0.11, 0.05, -0.04, 0.88, -0.25, 2.2], [0.79, 0.13, 0.1, 0.02, 0.25, 0.75, 0.85], [0.84, -0.2, -0.11, -0.1, -0.15, -0.95, -0.9], [0.88, 0.13, 0.08, 0.0, 0.2, 0.75, 0.8], [0.92, -0.06, -0.02, -0.03, -0.05, -0.3, -0.3], [1, 0, 0, 0, 0, 0, 0]];
const SLASH = d => [[0, 0, 0, 0, 0, 0, 0], [0.16, 0.13 * d, 0.1, 0.02, 0.25, 0.75 * d, 0.85 * d], [0.42, -0.2 * d, -0.11, -0.1, -0.15, -0.95 * d, -0.9 * d], [0.6, -0.17 * d, -0.1, -0.05, -0.1, -0.8 * d, -0.75 * d], [1, 0, 0, 0, 0, 0, 0]];
const STAB = [[0, 0, 0, 0, 0, 0, 0], [0.3, 0.03, 0.06, 0.1, 0.55, 0.15, 0.4], [0.5, -0.06, 0.0, -0.26, -0.15, -0.05, 0.15], [0.66, -0.05, 0.0, -0.22, -0.1, -0.05, 0.1], [1, 0, 0, 0, 0, 0, 0]];

export class ViewModel {
  constructor(cam) {
    this.cam = cam; // 메인 카메라(월드 좌표 변환용)
    this.vcam = new THREE.PerspectiveCamera(60, 1, 0.01, 10); // 총 전용 카메라 (벽에 안 박힘)
    this.scene = new THREE.Scene(); this.scene.add(this.vcam);
    this.scene.add(new THREE.HemisphereLight(0xeaf2ff, 0x3a3228, 1.1));
    const key = new THREE.DirectionalLight(0xfff0dc, 2.2); key.position.set(0.6, 1, 0.4); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x9fc8ff, 1.0); rim.position.set(-1, 0.4, -0.6); this.scene.add(rim);
    this.light = new THREE.PointLight(0xffc070, 0, 1.6, 2); this.light.position.set(0.1, 0, -0.7); this.vcam.add(this.light);
    this.root = new THREE.Group(); this.vcam.add(this.root); this.root.scale.setScalar(0.72);
    this.hold = new THREE.Group(); this.root.add(this.hold);
    this.guns = {}; this.key = ''; this.t = 0;
    this.sleeve = STD(0x3fe3d4, 0.0, 0.85);
    this.slash = 0; this.slashT = 0; this.heavy = false; this.slashDir = 1; this.inspect = 0; this.inspectMax = 1; this.cast = 0; this.swayX = 0; this.swayY = 0; this.kick = 0; this.kickR = 0; this.ads = 0; this.equip = 1; this.bob = 0; this.land = 0;
    this.handR = makeHand(true, this.sleeve); this.hold.add(this.handR);
    this.handL = makeHand(false, this.sleeve); this.hold.add(this.handL);
    // 총구 불꽃
    const fc = document.createElement('canvas'); fc.width = fc.height = 128; const g = fc.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.2, 'rgba(255,220,120,.95)'); gr.addColorStop(0.5, 'rgba(255,140,30,.45)'); gr.addColorStop(1, 'rgba(255,90,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,230,160,.9)'; g.lineWidth = 5; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); g.stroke(); }
    const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.flash.scale.set(0.2, 0.2, 1); this.flash.visible = false;
    const sideFlash = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.26), new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); sideFlash.rotation.x = Math.PI / 2; sideFlash.position.z = -0.1; this.flash.add(sideFlash);
    this.flashT = 0;
    // 칼 궤적
    const tc = document.createElement('canvas'); tc.width = 256; tc.height = 16; const tg = tc.getContext('2d'); const lg = tg.createLinearGradient(0, 0, 256, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.75, 'rgba(230,245,255,.55)'); lg.addColorStop(1, 'rgba(255,255,255,1)'); tg.fillStyle = lg; tg.fillRect(0, 0, 256, 16);
    const tt = new THREE.CanvasTexture(tc);
    this.trail = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.4, 32, 1, 0, Math.PI * 0.75), new THREE.MeshBasicMaterial({ map: tt, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    this.trail.position.set(0, -0.02, -0.55); this.trail.visible = false; this.vcam.add(this.trail);
    this._v = new THREE.Vector3();
    // 폭탄 설치/해체용: 장치 + 두 손
    this.dev = new THREE.Group(); this.vcam.add(this.dev); this.dev.visible = false; this.actA = 0;
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.12, 0.16, 2, 0.02), M.gun); this.dev.add(body);
    const top = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.02, 0.12, 2, 0.006), M.dsteel); top.position.y = 0.065; this.dev.add(top);
    this.devCore = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.05, 10), new THREE.MeshBasicMaterial({ color: 0xff3050, toneMapped: false })); this.devCore.position.set(0.065, 0.085, -0.03); this.dev.add(this.devCore);
    for (let i = 0; i < 9; i++) { const k = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.01, 0.022, 1, 0.003), i === 4 ? M.red : M.white); k.position.set(-0.05 + (i % 3) * 0.028, 0.08, -0.03 + Math.floor(i / 3) * 0.028); this.dev.add(k); }
    for (const z of [-0.07, 0.07]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.012, 0.006), new THREE.MeshBasicMaterial({ color: 0xff3050, toneMapped: false })); st.position.set(0, 0.02, z * 1.17); this.dev.add(st); }
    this.devHL = makeHand(false, this.sleeve); this.devHL.scale.setScalar(0.45); this.devHL.position.set(-0.12, 0.01, 0.05); this.devHL.rotation.set(0.3, 0.4, 0.5); this.dev.add(this.devHL);
    this.devHR = makeHand(true, this.sleeve); this.devHR.scale.setScalar(0.45); this.devHR.position.set(0.02, 0.11, 0.05); this.devHR.rotation.set(-0.6, -0.2, -0.3); this.dev.add(this.devHR);  this._ax = new THREE.Vector3(); this._qa = new THREE.Quaternion(); this._qb = new THREE.Quaternion(); this._qc = new THREE.Quaternion();
  }
  setAspect(a) { if (!isFinite(a) || a <= 0) return; this.vcam.aspect = a; this.vcam.updateProjectionMatrix(); }
  // 탭 전환·창 최소화 뒤 값이 깨졌으면 원래대로 (총 안 보이는 버그 방지)
  fixState() {
    const bad = v => !isFinite(v);
    if (!isFinite(this.vcam.aspect) || this.vcam.aspect <= 0) this.setAspect(innerWidth / Math.max(1, innerHeight));
    for (const k of ['swayX', 'swayY', 'kick', 'kickR', 'ads', 'bob', 'land', 'actA', 'equip', 'inspect', 'slash', 'cast']) if (bad(this[k])) this[k] = k === 'equip' ? 1 : 0;
    const r = this.root; if ([r.position.x, r.position.y, r.position.z, r.rotation.x, r.rotation.y, r.rotation.z].some(bad)) { r.position.set(0.16, -0.15, -0.28); r.rotation.set(0, 0, 0); }
    const g = this.guns[this.key]; if (g) { g.visible = true; if (g.userData && this.key === 'knife') {} }
    this.act = null; this.inspect = 0; this._kspin = null;
  }
  setEnv(env) { this.scene.environment = env; }
  setAgent(a) { this.sleeve.color.setHex((AG[a] || AG.wind).col); }
  setGun(key) {
    if (this.key === key) return;
    if (!this.guns[key]) { const g = gunModel(key, true); this.guns[key] = g; this.hold.add(g); }
    for (const k in this.guns) this.guns[k].visible = k === key;
    const g = this.guns[key];
    if (key === 'knife') { g.position.set(0.0, 0.004, -0.035); g.rotation.set(0.55, 0.05, 0); }
    this.key = key; this.equip = 0; this.inspect = 0; this.slash = 0;
    g.add(this.flash); this.flash.position.copy(g.userData.muzzle.position).add(new THREE.Vector3(0, 0, -0.04));
    // 손 위치 (총 기준)
    const hp = { pistol: [[0, -0.058, 0.03], [-0.03, -0.078, 0.01]], revolver: [[0, -0.045, 0.04], [-0.03, -0.065, 0.02]], lmg: [[0, -0.09, 0.05], [0, -0.07, -0.36]], dmr: [[0, -0.08, 0.05], [0, -0.06, -0.33]], smg: [[0, -0.07, 0.04], [0, -0.075, -0.24]], rifle: [[0, -0.08, 0.04], [0, -0.06, -0.33]], shotgun: [[0, -0.08, 0.04], [0, -0.06, -0.42]], sniper: [[0, -0.08, 0.05], [0, -0.06, -0.36]], blade: [[0, -0.03, 0.02], [-0.18, -0.08, -0.05]], knife: [[0, -0.004, 0.025], [-0.32, -0.3, 0.1]] }[key];
    this.handR.position.set(...hp[0]); this.handL.position.set(...hp[1]); this.handLBase = this.handL.position.clone(); this._hr = hp[0][1];
    this.handL.visible = key !== 'knife';
  }
  swing(heavy) { this.heavy = heavy; this.slashT = heavy ? 0.62 : 0.42; this.slash = 1; this.inspect = 0; if (!heavy) this.slashDir = -this.slashDir; }
  look() { if (this.equip >= 1 && this.slash <= 0) { this.inspectMax = this.key === 'knife' ? 5.2 : 3.4; this.inspect = this.inspectMax; } }
  fire() { this.inspect = 0; this.kick = 1; this.kickR = (Math.random() - 0.5); this.flashT = 0.05; this.flash.visible = true; this.flash.material.rotation = Math.random() * 6; this.flash.scale.setScalar(0.16 + Math.random() * 0.08); this.light.intensity = 2.5; }
  // s: {dt, mdx, mdy, spd, onG, ads(0/1), reload(-1 or 0..1), crouch, scoped}
  update(s) {
    const dt = s.dt; this.t += dt; const g = this.guns[this.key]; if (!g) return;
    const u = g.userData; const knife = this.key === 'knife';
    this.ads = lerp(this.ads, knife ? 0 : s.ads, Math.min(1, dt * 14));
    this.equip = Math.min(1, this.equip + dt / (knife ? 0.5 : 0.35));
    this.swayX = lerp(this.swayX, clamp(-s.mdx * 0.0012, -0.05, 0.05), Math.min(1, dt * 10));
    this.swayY = lerp(this.swayY, clamp(s.mdy * 0.0012, -0.05, 0.05), Math.min(1, dt * 10));
    const moving = s.onG ? clamp(s.spd / 6, 0, 1) : 0;
    this.bob += dt * (6 + s.spd * 1.3) * (moving > 0.05 ? 1 : 0);
    const nA = 1 - this.ads * 0.85;
    const bx = Math.sin(this.bob) * 0.013 * moving * nA, by = -Math.abs(Math.cos(this.bob)) * 0.013 * moving * nA;
    const br = Math.sin(this.t * 1.6) * 0.003 * nA, brr = Math.sin(this.t * 1.1) * 0.006 * nA;
    this.kick = Math.max(0, this.kick - dt * 9); this.land = lerp(this.land, 0, Math.min(1, dt * 8));
    // 기본(허리) ↔ 조준
    const hip = knife ? [0.2, -0.16, -0.3] : [0.16, -0.155, -0.28], ad = [0, -u.adsY * 0.72, -0.18];
    let x = lerp(hip[0], ad[0], this.ads), y = lerp(hip[1], ad[1], this.ads), z = lerp(hip[2], ad[2], this.ads);
    x += bx + this.swayX * nA; y += by + br + this.swayY * nA - this.land * 0.03 + (s.crouch ? -0.008 : 0); z += this.kick * 0.05 * (this.ads ? 0.6 : 1);
    let rx = this.kick * 0.09 * nA + this.swayY * 0.8, ry = this.swayX * 1.2 + (knife ? 0.12 : 0), rz = this.swayX * 1.5 + this.kickR * this.kick * 0.04 + brr + (knife ? -0.28 : 0);
    rz += Math.sin(this.bob) * 0.03 * moving * nA;
    // 꺼내기 (칼은 한 바퀴 돌리며)
    const eq = 1 - ease(this.equip); y -= eq * 0.25; rx -= eq * 0.8;
    if (knife && u.spin) { u.spin.rotation.set(-(1 - ease(this.equip)) * Math.PI * 2, 0, 0); u.spin.position.y = -0.002; }
    // 재장전
    const p = s.reload;
    if (u.mag) { u.mag.position.copy(u.magPos); u.mag.rotation.copy(u.magRot); u.mag.visible = true; }
    if (u.bolt) u.bolt.position.copy(u.boltPos);
    this.handL.position.copy(this.handLBase); if (this._hr !== undefined) this.handR.position.y = this._hr;
    if (p >= 0 && !knife && this.key !== 'blade') {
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
        const hand = p < 0.15 ? seg(p, 0, 0.15) : p < 0.7 ? 1 : 1 - seg(p, 0.7, 0.85);
        this.handL.position.lerp(this._v.set(u.magPos.x - 0.02, u.mag.position.y - 0.06, u.magPos.z + 0.02), clamp(hand, 0, 1));
        const cock = seg(p, 0.68, 0.82); if (u.bolt && cock > 0) { u.bolt.position.z = u.boltPos.z + Math.sin(cock * Math.PI) * 0.06; rx += Math.sin(cock * Math.PI) * 0.05; }
      }
    }
    // 칼 휘두르기
    this.trail.visible = false;
    if (this.slash > 0) {
      this.slash = Math.max(0, this.slash - dt / this.slashT); const q = 1 - this.slash;
      const k = kf(this.heavy ? STAB : SLASH(this.slashDir), q);
      x += k[0]; y += k[1]; z += k[2]; rx += k[3]; ry += k[4]; rz += k[5];
      const hit = this.heavy ? seg(q, 0.3, 0.55) : seg(q, 0.16, 0.45);
      if (hit > 0 && hit < 1) {
        this.trail.visible = true; this.trail.material.opacity = Math.sin(hit * Math.PI) * 0.85;
        if (this.heavy) { this.trail.rotation.set(0, 0, Math.PI * 0.35); this.trail.scale.set(0.5, 0.5, 1); this.trail.position.set(-0.02, -0.03, -0.45 - hit * 0.1); }
        else { this.trail.scale.set(1, 0.75, 1); this.trail.position.set(0, -0.02, -0.55); this.trail.rotation.set(0, this.slashDir < 0 ? Math.PI : 0, -0.25 + this.slashDir * 0.1 - hit * 0.8); }
      }
    }
    // 무기 살펴보기 (Y)
    if (this.inspect > 0) {
      this.inspect = Math.max(0, this.inspect - dt); const q = 1 - this.inspect / this.inspectMax;
      const k = kf(knife ? KNIFE_INSPECT : GUN_INSPECT, q);
      const w = Math.sin(this.t * 2.3) * 0.01 * seg(q, 0.1, 0.2) * (1 - seg(q, 0.85, 1));
      x += k[0]; y += k[1] + w * 0.5; z += k[2]; rx += k[3] + w; ry += k[4]; rz += k[5];
      if (knife && u.spin) { // 손바닥 위에서 칼 눕혀서 빙글빙글 (화면 기준 수평으로) → 앞으로 한 바퀴 휙 잡기
        const palm = ease(seg(q, 0.49, 0.55)) * (1 - ease(seg(q, 0.72, 0.76)));
        const sq = seg(q, 0.53, 0.73); const yaw = (sq < 0.5 ? 2 * sq * sq : 1 - Math.pow(-2 * sq + 2, 2) / 2) * Math.PI * 8;
        const io = x => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
        const tw = io(seg(q, 0.09, 0.27)) * Math.PI * 6, th = seg(q, 0.31, 0.47), toss = Math.sin(th * Math.PI);
        const flip = -(tw + io(th) * Math.PI * 4 + ease(seg(q, 0.92, 0.99)) * Math.PI * 2);
        this._kspin = { palm, yaw, flip, sq, toss };
        // 베기 궤적
        for (const [a, b, dir] of [[0.76, 0.81, 1], [0.83, 0.88, -1]]) { const hq = seg(q, a, b); if (hq > 0 && hq < 1) { this.trail.visible = true; this.trail.material.opacity = Math.sin(hq * Math.PI) * 0.9; this.trail.scale.set(1, 0.75, 1); this.trail.position.set(0, -0.02, -0.55); this.trail.rotation.set(0, dir < 0 ? Math.PI : 0, -0.25 + dir * 0.1 - hq * 0.8); } }
      }
      else if (u.bolt && this.key !== 'shotgun') { const c = seg(q, 0.88, 0.97); u.bolt.position.z = u.boltPos.z + Math.sin(c * Math.PI) * 0.05; }
      if (!knife && this.key !== 'pistol') { const tap = seg(q, 0.66, 0.9); this.handL.position.y += Math.sin(tap * Math.PI) * -0.015; }
    } else if (knife && this.equip >= 1 && u.spin) { u.spin.rotation.set(0, 0, 0); u.spin.position.set(0, -0.002, 0.05); }
    // 스킬 쓰는 손
    this.cast = Math.max(0, this.cast - dt * 2.5); if (this.cast > 0) { const k = Math.sin(Math.min(1, (1 - this.cast)) * Math.PI); y -= k * 0.12; rx -= k * 0.4; this.handL.visible = true; this.handL.position.add(this._v.set(0.05, 0.14 * k, -0.05 * k)); } else if (knife) this.handL.visible = false;
    // 설치/해체: 총 내리고 장치 꺼내서 바닥에 놓기 · 버튼 누르기
    const A = this.act; this.actA = lerp(this.actA, A ? 1 : 0, Math.min(1, dt * 9));
    if (this.actA > 0.01) {
      y -= this.actA * 0.45; rx -= this.actA * 0.7; this.dev.visible = true;
      const p = A ? A.p : 1, plant = !A || A.k === 'plant';
      const lower = plant ? ease(clamp(p * 1.6, 0, 1)) : 1; // 설치는 점점 바닥으로, 해체는 바닥에 있음
      this.dev.position.set(-0.02, lerp(-0.17, -0.25, lower) - (1 - this.actA) * 0.3, lerp(-0.6, -0.66, lower));
      this.dev.rotation.set(lerp(0.55, 0.85, lower), 0.12, 0);
      const tap = Math.abs(Math.sin(this.t * (plant ? 14 : 18))); this.devHR.position.y = 0.1 + tap * 0.025; this.devHR.position.x = 0.02 + Math.sin(this.t * 5) * 0.02;
      this.devCore.material.color.setRGB(1, 0.15 + Math.abs(Math.sin(this.t * (plant ? 8 : 4))) * 0.5, 0.25);
    } else this.dev.visible = false;
    this.root.position.set(x, y, z); this.root.rotation.set(rx, ry, rz);
    if (this._kspin && knife && u.spin) { // 칼을 카메라 기준 수평으로 눕혀 돌림
      const K = this._kspin; this._kspin = null; const sp = u.spin;
      this.root.updateMatrixWorld(true); g.getWorldQuaternion(this._qa); const inv = this._qa.clone().invert();
      this._qb.setFromAxisAngle(this._ax.set(0, 1, 0), K.yaw); this._qc.setFromAxisAngle(this._ax.set(0, 0, 1), Math.PI / 2);
      const flat = inv.clone().multiply(this._qb).multiply(this._qc); // 부모 기준 목표 회전
      this._qc.setFromAxisAngle(this._ax.set(1, 0, 0), K.flip); sp.quaternion.copy(this._qc).slerp(flat, K.palm);
      const lift = this._v.set(0, 0.045 * K.palm + Math.abs(Math.sin(K.yaw * 0.5)) * 0.006 * K.palm + (K.toss || 0) * 0.17, 0).applyQuaternion(inv).multiplyScalar(1 / 0.72);
      sp.position.set(0, -0.002, 0.05).add(lift);
    }
    if (!isFinite(this.root.position.y) || !isFinite(this.root.rotation.x)) this.fixState();
    this.root.visible = !s.scoped;
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) this.flash.visible = false; }
    this.light.intensity = Math.max(0, this.light.intensity - dt * 40);
  }
  render(R) { if (!this.root.visible) return; const ac = R.autoClear; R.autoClear = false; R.clearDepth(); R.render(this.scene, this.vcam); R.autoClear = ac; }
  // 총 카메라 좌표 → 화면 위치가 같은 월드 좌표
  _toWorld(o, v) {
    this.vcam.updateMatrixWorld(); o.getWorldPosition(v); const d = v.length();
    v.project(this.vcam); v.z = 0.5; v.unproject(this.cam); v.sub(this.cam.position).normalize().multiplyScalar(d * 1.3).add(this.cam.position); return v;
  }
  muzzleWorld(v) { const g = this.guns[this.key]; return g ? this._toWorld(g.userData.muzzle, v) : v; }
  ejectWorld(v) { const g = this.guns[this.key]; return g ? this._toWorld(g.userData.eject, v) : v; }
}
