/* 크리스마스 선물 상자 3D (three.js). 화면 전체 캔버스에 상자를 그리고, 두드리면 흔들리고 세 번째에 터짐 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = {
  red: { base: '#b30d22', deep: '#6a0412', foil: '#ffd98a', rib: '#f2bd4e', ribDark: '#a8731a', gem: '#fff0b8', light: '#ffcf7a', motif: 'snow', metal: 0 },
  gold: { base: '#ffb80f', deep: '#f59a00', foil: '#fff8e2', rib: '#b80f28', ribDark: '#5e0312', gem: '#ff4a62', light: '#ffe2a0', motif: 'star', metal: .3 },
  star: { base: '#21358c', deep: '#0b1440', foil: '#dfe9ff', rib: '#d9e3f5', ribDark: '#7d8db0', gem: '#8fe6ff', light: '#a9d8ff', motif: 'sky', metal: .25 },
};
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), out = t => 1 - (1 - t) ** 3;

function cvs(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function tex(c, srgb) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function flake(x, r) { x.lineCap = 'round'; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * Math.PI / 3); x.lineWidth = r * .09; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -r); for (const [d, l] of [[.42, .24], [.64, .3], [.84, .16]]) { x.moveTo(0, -r * d); x.lineTo(r * l, -r * (d + l * .8)); x.moveTo(0, -r * d); x.lineTo(-r * l, -r * (d + l * .8)); } x.stroke(); x.restore(); } x.beginPath(); x.arc(0, 0, r * .13, 0, 7); x.fill(); }
function star(x, r, n = 5, k = .42) { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * k : r; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.closePath(); x.fill(); }
// 포일 무늬: 색 / 금속성·거칠기 / 높낮이를 같은 그림으로 세 장
function wrap(v, S = 1024) {
  const draw = (bg, fg, thin) => cvs(S, S, x => {
    if (Array.isArray(bg)) { const gr = x.createRadialGradient(S * .4, S * .35, 0, S / 2, S / 2, S * .8); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); x.fillStyle = gr; } else x.fillStyle = bg; x.fillRect(0, 0, S, S);
    x.fillStyle = x.strokeStyle = fg; let sd = 11; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, n = 4, q = S / n;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const o = j % 2 ? q / 2 : 0; x.save(); x.translate(i * q + o, j * q + q / 2); x.rotate(R() * .6 - .3); if (v.motif === 'snow') (i + j) % 2 ? flake(x, q * .3) : star(x, q * .09, 4, .25); else if (v.motif === 'star') (i + j) % 2 ? star(x, q * .24) : star(x, q * .1, 4, .22); else (i * 3 + j) % 4 === 0 ? star(x, q * .26, 8, .28) : star(x, q * (.05 + R() * .07), 4, .22); x.restore(); }
    for (let i = 0; i < 90; i++) { x.beginPath(); x.arc(R() * S, R() * S, S * (.0012 + R() * .0028), 0, 7); x.fill(); }
    if (v.motif === 'sky') { x.lineWidth = S * .0022; x.globalAlpha = .7; for (let k = 0; k < 7; k++) { let a = R() * S, b = R() * S; x.beginPath(); x.moveTo(a, b); for (let m = 0; m < 3; m++) { a += (R() - .5) * S * .3; b += (R() - .5) * S * .3; x.lineTo(a, b); } x.stroke(); } x.globalAlpha = 1; }
    x.lineWidth = S * .008; x.strokeRect(S * .026, S * .026, S * .948, S * .948); x.lineWidth = S * .003; x.strokeRect(S * .043, S * .043, S * .914, S * .914);
  });
  const b = v.metal, mr = (r, m) => `rgb(0,${r * 255 | 0},${m * 255 | 0})`;
  const rm = tex(draw(mr(v.motif === 'star' ? .24 : .42, b), v.motif === 'star' ? mr(.35, 0) : mr(.2, 1)));
  return new THREE.MeshPhysicalMaterial({ map: tex(draw([v.base, v.deep], v.foil), true), roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, bumpMap: tex(draw('#555', '#fff')), bumpScale: .9, emissive: new THREE.Color(v.motif === 'star' ? '#c46a00' : '#000'), emissiveIntensity: .22, clearcoat: .75, clearcoatRoughness: .16, envMapIntensity: 1.15 });
}
function satin(v) {
  const ln = tex(cvs(256, 256, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let i = 0; i < 256; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${Math.random() * .3})`; x.fillRect(0, i, w, 1); } })); ln.wrapS = ln.wrapT = THREE.RepeatWrapping; ln.repeat.set(2, 3);
  return new THREE.MeshPhysicalMaterial({ color: v.rib, metalness: v.motif === 'star' ? .12 : .46, roughness: .32, bumpMap: ln, bumpScale: .25, sheen: 1, sheenColor: new THREE.Color(v.rib).lerp(new THREE.Color('#ffffff'), .5), sheenRoughness: .35, side: THREE.DoubleSide, envMapIntensity: 1.25 });
}
// 띠를 곡선 따라 뽑아 리본 만들기
function strip(pts, w, seg = 48) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'catmullrom', .5), P = [], U = [], I = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg, p = c.getPoint(t), hw = w(t) / 2; for (let k = 0; k <= 6; k++) { const s = k / 6 * 2 - 1, tn = c.getTangent(t), cup = (1 - s * s) * .035; P.push(p.x - tn.y * cup, p.y + tn.x * cup, s * hw); U.push(t * 3, k / 6); } }
  for (let i = 0; i < seg; i++) for (let k = 0; k < 6; k++) { const a = i * 7 + k; I.push(a, a + 7, a + 1, a + 1, a + 7, a + 8); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function build(kind) {
  const v = V[kind] || V.red, box = new THREE.Group(), lid = new THREE.Group(), M = wrap(v), RB = satin(v), W = 2, H = 1.36, T = .07, add = (g, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const edge = new THREE.MeshPhysicalMaterial({ color: v.ribDark, metalness: .8, roughness: .28 });
  // 몸통: 벽 네 장 + 바닥 (열면 안이 보임)
  const side = new RoundedBoxGeometry(W, H, T, 3, .03); for (let i = 0; i < 4; i++) { const m = add(box, side, M, 0, H / 2, 0); m.rotation.y = i * Math.PI / 2; m.position.set(Math.sin(i * Math.PI / 2) * (W - T) / 2, H / 2, Math.cos(i * Math.PI / 2) * (W - T) / 2); }
  const inM = new THREE.MeshBasicMaterial({ color: v.light, transparent: true, opacity: 0, side: THREE.BackSide }), inn = new THREE.Mesh(new THREE.BoxGeometry(W - T * 2.1, H - .04, W - T * 2.1), inM); inn.position.y = H / 2; box.add(inn);
  add(box, new THREE.BoxGeometry(W - .05, .06, W - .05), new THREE.MeshStandardMaterial({ color: v.deep }), 0, .03, 0);
  const bw = .36; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, g = new THREE.Group(); g.rotation.y = a; add(g, new RoundedBoxGeometry(bw, H, .03, 2, .012), RB, 0, H / 2, W / 2 + .008); for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(.022, H, .036), edge, s * (bw / 2 - .03), H / 2, W / 2 + .012); box.add(g); }
  // 뚜껑
  const L = W + .17, LH = .4; const lg = new RoundedBoxGeometry(L, LH, L, 4, .055), uv = lg.attributes.uv; for (const q of lg.groups) if (q.materialIndex !== 2 && q.materialIndex !== 3) for (let i = q.start; i < q.start + q.count; i++) uv.setY(i, .53 + uv.getY(i) * LH / L); add(lid, lg, M, 0, 0, 0);
  for (const r of [0, 1]) { const g = new THREE.Group(); g.rotation.y = r * Math.PI / 2; add(g, new RoundedBoxGeometry(bw, LH + .03, L + .03, 3, .05), RB, 0, 0, 0); for (const s of [-1, 1]) add(g, new RoundedBoxGeometry(.022, LH + .042, L + .042, 3, .05), edge, s * (bw / 2 - .03), 0, 0); lid.add(g); }
  // 리본: 아래 큰 고리 4개, 위 작은 고리 4개, 꼬리 2개
  const bow = new THREE.Group(); bow.position.y = LH / 2 + .02; const lw = m => t => (.15 + .31 * Math.sin(Math.PI * t) ** .7) * m, loop = strip([[0, .03], [.3, .4], [.72, .62], [1.04, .46], [1.0, .18], [.6, .05], [0, .03]], lw(1));
  const put = (geo, ry, s, rz) => { const o = new THREE.Mesh(geo, RB); o.rotation.set(0, ry, rz || 0, 'YXZ'); o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; bow.add(o); };
  for (let i = 0; i < 5; i++) { put(loop, i * 1.2566 + .3, .94, -.04 + (i % 2) * .08); put(loop, i * 1.2566 + .93, .7, .42); }
  const tail = strip([[0, .05], [.4, .13], [.78, .05], [1.08, .03], [1.2, -.12], [1.24, -.42], [1.34, -.66]], t => .15 + .13 * t); put(tail, -1.08, 1); put(tail, -2.02, 1.02);
  const gem = new THREE.Mesh(kind === 'red' ? new THREE.SphereGeometry(.17, 32, 24) : new THREE.IcosahedronGeometry(.23, kind === 'star' ? 0 : 1), new THREE.MeshPhysicalMaterial({ color: v.gem, metalness: kind === 'red' ? 1 : .35, roughness: kind === 'red' ? .16 : .04, clearcoat: 1, flatShading: kind !== 'red', emissive: v.gem, emissiveIntensity: kind === 'red' ? .05 : .25, envMapIntensity: 1.8 })); gem.position.y = .5; gem.castShadow = true; bow.add(gem); lid.add(bow);
  lid.position.y = H + LH / 2 - .16; const all = new THREE.Group(); all.add(box, lid); return { all, box, lid, bow, gem, inM, v, H, lidY: lid.position.y };
}
function studio(r) { // 반사용 조명 상자
  const s = new THREE.Scene(), p = (c, i, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color('#1a0c14'); p('#fff1d8', 9, -5, 5, 4, 5, 3); p('#ffffff', 5, 5, 3, 5, 2, 6); p('#9cc4ff', 4, 6, 2, -4, 4, 5); p('#ff9a7a', 3, -6, 1, -3, 3, 5); p('#ffffff', 7, 0, 8, 0, 6, 2); p('#ffd9a0', 2, 0, -5, 3, 8, 3); p('#ffeeda', 2.6, 1, 1.5, 8, 11, 4); for (let i = 0; i < 14; i++) p(i % 2 ? '#ffd27a' : '#ff8a6a', 14, Math.cos(i * .45) * 7, 1 + i % 3, Math.sin(i * .45) * 7, .35, .35);
  const g = new THREE.PMREMGenerator(r), t = g.fromScene(s, .03).texture; g.dispose(); return t;
}
const glowT = () => tex(cvs(256, 256, x => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.6)'); g.addColorStop(.5, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }));
const rayT = () => tex(cvs(512, 512, x => { x.translate(256, 256); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + Math.random() * .15, w = .02 + Math.random() * .075, g = x.createRadialGradient(0, 0, 10, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 256, a - w, a + w); x.fill(); } }));

export function thumb(kind, open, size = 256) { // 작은 그림용 (한 장 찍기)
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(size, size); r.toneMapping = THREE.ACESFilmicToneMapping; const s = new THREE.Scene(); s.environment = studio(r); const c = new THREE.PerspectiveCamera(28, 1, .1, 50), b = build(kind); s.add(b.all); const k = new THREE.DirectionalLight('#fff2dc', 2.6); k.position.set(-3, 6, 5); s.add(k); b.all.rotation.y = -.52;
  if (open) { b.lid.position.set(.75, b.lidY + .55, -.25); b.lid.rotation.set(-.15, .1, -.55); b.inM.opacity = 1; } c.position.set(0, 3.1, open ? 8.7 : 7.2); c.lookAt(open ? .15 : 0, open ? 1.35 : 1.08, 0); r.render(s, c); const u = r.domElement.toDataURL('image/webp', .92); r.dispose(); return u;
}
export function stage(host, calm) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }), low = matchMedia('(pointer:coarse)').matches; r.setPixelRatio(Math.min(low ? 1.75 : 2, devicePixelRatio || 1)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; host.prepend(r.domElement);
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(30, 1, .1, 80); S.environment = studio(r);
  const key = new THREE.DirectionalLight('#fff0d6', 3); key.position.set(-3.5, 7, 4.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3.5, bottom: -3 }); key.shadow.radius = 5; key.shadow.bias = -.0006; S.add(key); const rim = new THREE.DirectionalLight('#86b4ff', 1.8); rim.position.set(5, 3, -5); S.add(rim);
  const inner = new THREE.PointLight('#ffd08a', 0, 9, 1.4); inner.position.y = 1.5; S.add(inner);
  const G = glowT(), spr = (t, c, o) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); S.add(m); return m; };
  const floor = new THREE.Mesh(new THREE.CircleGeometry(5, 64), new THREE.MeshStandardMaterial({ color: '#4a1524', roughness: .85, metalness: 0, transparent: true, depthWrite: false, alphaMap: tex(cvs(256, 256, x => { x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); const g = x.createRadialGradient(128, 128, 20, 128, 128, 126); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); })) })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
  const back = spr(G, '#ff5a5a', .3); back.scale.set(11, 8, 1); back.position.set(0, 1.6, -3.4); const rays = spr(rayT(), '#ffe0a0', 0); rays.position.set(0, 1.5, -1.6); const hot = spr(G, '#fff2d0', 0); hot.position.set(0, 1.55, .2);
  const bok = []; for (let i = 0; i < (low ? 16 : 26); i++) { const o = spr(G, ['#ffb35a', '#ff5a6a', '#6ac8ff', '#ffe2a0'][i % 4], .3); o.position.set(rnd(-6, 6), rnd(-.4, 5.4), rnd(-7, -3)); o.scale.setScalar(rnd(.3, 1.1)); o.userData = [rnd(.4, 1.6), rnd(0, 6)]; bok.push(o); }
  const sn = low ? 110 : 190, sp = new Float32Array(sn * 3); for (let i = 0; i < sn; i++) sp.set([rnd(-5, 5), rnd(-.5, 6), rnd(-4, 3)], i * 3); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const snow = new THREE.Points(sg, new THREE.PointsMaterial({ map: G, size: .1, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending })); S.add(snow);
  // 터질 때 날리는 금박
  const N = calm ? 40 : low ? 230 : 380, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.1, .065), new THREE.MeshStandardMaterial({ metalness: .85, roughness: .22, side: THREE.DoubleSide, envMapIntensity: 1.6 }), N), cs = [], D = new THREE.Object3D(); conf.visible = false; conf.frustumCulled = false; S.add(conf);
  let B = null, st = 'idle', t0 = 0, now = 0, last = 0, raf = 0, hits = 0, hitT = -9, view = 0, yaw = -.5, vy = 0, sx = 0, sy = 0, done = null, fired = false, lv = null;
  function put(kind) { if (B) { S.remove(B.all); B.all.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } B = build(kind); S.add(B.all); const L = B.v.light; inner.color.set(L); rays.material.color.set(L); st = 'idle'; hits = 0; view = 0; fired = false; conf.visible = false; rays.material.opacity = hot.material.opacity = 0; inner.intensity = 0; hitT = -9; yaw = -.5; t0 = now; back.material.color.set(kind === 'star' ? '#4a7aff' : kind === 'gold' ? '#ffae3a' : '#ff4a4a'); floor.material.color.set(kind === 'star' ? '#162049' : kind === 'gold' ? '#4a2412' : '#4a1524'); }
  function hit(cb) { if (st !== 'idle') return hits; hits++; hitT = now; if (hits >= 3) { st = 'burst'; t0 = now; done = cb; } return hits; }
  function boom() {
    fired = true; conf.visible = true; cs.length = 0; const pal = B.v.motif === 'sky' ? ['#dfe9ff', '#8fc8ff', '#ffffff', '#ffe9a0'] : B.v.motif === 'star' ? ['#ffd45a', '#fff0b8', '#ffb01e', '#e8203c'] : ['#ffd45a', '#e8203c', '#ffffff', '#3fd08a']; for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, u = rnd(3.5, 10), s = rnd(.2, 2.6); cs.push({ p: [rnd(-.6, .6), 1.5, rnd(-.6, .6)], v: [Math.cos(a) * s, u, Math.sin(a) * s], r: [rnd(0, 6), rnd(0, 6), rnd(-9, 9), rnd(-9, 9)], s: rnd(.7, 1.5) }); conf.setColorAt(i, new THREE.Color(pal[i % 4])); } conf.instanceColor.needsUpdate = true; lv = { x: .9, y: 7.4, z: -1.4, rx: -3.2, rz: -4.4 }; if (done) done();
  }
  function frame(t) {
    raf = requestAnimationFrame(frame); const w = host.clientWidth, h = host.clientHeight, dt = Math.min(.04, (t - last) / 1000 || 0); last = t; now += dt; if (!w || !h) return; const pr = r.getPixelRatio(); if (r.domElement.width !== Math.floor(w * pr) || r.domElement.height !== Math.floor(h * pr)) { r.setSize(w, h); r.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; }
    const e = now - t0, sinceHit = now - hitT, lvl = hits / 3; yaw += vy * dt; vy *= .04 ** dt; if (!drag) yaw += (-.5 + Math.sin(now * .5) * .16 - yaw) * Math.min(1, dt * 1.6);
    B.all.rotation.y = yaw; const shake = st === 'burst' && !fired ? .5 + e * 2.2 : Math.max(0, 1 - sinceHit * 2.4) * (.35 + lvl * .7); if (!calm) { B.all.rotation.z = Math.sin(now * 46) * .035 * shake; B.all.position.x = Math.sin(now * 61) * .03 * shake; }
    const sq = Math.max(0, 1 - sinceHit * 5); B.all.scale.set(1 + sq * .07, 1 - sq * .1, 1 + sq * .07); if (st === 'idle') B.all.position.y = Math.max(0, Math.sin(now * 2)) * .035;
    if (!fired) { B.lid.position.y = B.lidY + lvl * .035 + Math.abs(Math.sin(now * 30)) * .05 * shake + (st === 'burst' ? e * .06 : 0); B.lid.rotation.z = Math.sin(now * 38) * .02 * shake; }
    const leak = st === 'burst' ? 1 : lvl * .5 * (.8 + Math.sin(now * 9) * .2); B.inM.opacity = clamp(leak * 1.4, 0, 1); inner.intensity = fired ? 26 * Math.exp(-(e - .75) * .8) + 9 : leak * 10; hot.material.opacity = fired ? clamp(1.5 * Math.exp(-(e - .75) * 2.6), 0, 1) + .34 : leak * .35; hot.scale.setScalar(fired ? 4 + 9 * Math.exp(-(e - .75) * 3) : 1.6 + leak * 2); rays.material.opacity = fired ? .5 : leak * .16; rays.scale.setScalar(fired ? 8.5 * out(clamp((e - .75) * 1.6, 0, 1)) : 4); rays.material.rotation = now * .13;
    if (st === 'burst' && !fired && e > (calm ? .05 : .75)) boom();
    if (fired) { const q = B.lid; lv.y -= 11 * dt; q.position.x += lv.x * dt * 1.6; q.position.y += lv.y * dt; q.position.z += lv.z * dt * 1.6; q.rotation.x += lv.rx * dt; q.rotation.z += lv.rz * dt; if (q.position.y < -6) q.visible = false;
      for (let i = 0; i < N; i++) { const c = cs[i], f = .2 ** dt; c.v[0] *= f; c.v[2] *= f; c.v[1] = c.v[1] * f - 3.6 * dt; if (c.p[1] > .02) { c.p[0] += (c.v[0] + Math.sin(now * 2 + i) * .3) * dt; c.p[1] = Math.max(.015, c.p[1] + c.v[1] * dt); c.p[2] += c.v[2] * dt; c.r[0] += c.r[2] * dt; c.r[1] += c.r[3] * dt; } else c.r[0] = -1.57; D.position.set(...c.p); D.rotation.set(c.r[0], c.r[1] * (c.p[1] > .02 ? 1 : 0), c.p[1] > .02 ? 0 : c.r[1]); D.scale.setScalar(c.s); D.updateMatrix(); conf.setMatrixAt(i, D.matrix); } conf.instanceMatrix.needsUpdate = true; }
    B.gem.rotation.y = now * .7; for (const o of bok) o.material.opacity = .16 + .16 * Math.sin(now * o.userData[0] + o.userData[1]); for (let i = 0; i < sn; i++) { sp[i * 3 + 1] -= dt * (.3 + i % 5 * .07); sp[i * 3] += Math.sin(now + i) * dt * .1; if (sp[i * 3 + 1] < -.6) sp[i * 3 + 1] = 6; } sg.attributes.position.needsUpdate = true;
    view += ((fired ? 1 : 0) - view) * Math.min(1, dt * 3.2); const asp = w / h, base = Math.max(10.4, 6.1 / asp), dist = base * (1 - (st === 'burst' && !fired ? e * .12 : lvl * .03)) * (1 + view * (asp < .8 ? .5 : .22)), kick = fired ? Math.exp(-(e - .75) * 6) * .12 : 0; C.aspect = asp; C.position.set(Math.sin(now * 40) * kick, 1.1 + dist * .32, dist); C.lookAt(Math.cos(now * 47) * kick, .95, 0);
    const off = h * (.055 + view * (asp < .8 ? .2 : .19)); C.setViewOffset(w, h, 0, off, w, h); C.updateProjectionMatrix(); r.render(S, C);
  }
  let drag = false; host.addEventListener('pointerdown', e => { drag = true; sx = e.clientX; }); addEventListener('pointermove', e => { if (drag) { const d = e.clientX - sx; sx = e.clientX; yaw += d * .008; vy = d * .3; } }); addEventListener('pointerup', () => { drag = false; });
  return { put, hit, start() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); }, stop() { cancelAnimationFrame(raf); raf = 0; }, renderer: r };
}
