// 입력, 카메라, 화면 합성, HUD, 코스
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Player, TUNE } from './player.js';
import { ray, COURSE, BRIDGE, roofAt } from './city.js';
import { World } from './world.js';
import { Hero } from './hero.js';
import { Sound } from './audio.js';
import { Combat } from './combat.js';
import { Director, MAIN } from './mission.js';
import { Foes } from './foes.js';
import { drawMap } from './map.js';
import { People, Birds } from './people.js';
import { Phys } from './phys.js';
import { Fx } from './fx.js';
import { MV } from './moves.js';

const $ = i => document.getElementById(i), clamp = (v, a, b) => v < a ? a : v > b ? b : v, touch = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { get(k) { try { return JSON.parse(localStorage.getItem('nighthook.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('nighthook.' + k, JSON.stringify(v)); } catch { } } };

const PHYS_URL = 'https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.21.0/dist/rapier.mjs';
/* ---------- 설정 ---------- */
const DEF = { grav: 1, pull: 1, speed: 1, boost: 1, aim: 1, chain: 1, sens: 1, fov: 72, dist: 1, assist: 1, shake: calm ? 0 : 1, inv: 0, mus: 1, fps: 0, q: touch ? 0 : 1, vol: .7 };
const S = { ...DEF, ...(store.get('set') || {}) };
const OPS = [['움직임'], ['grav', '중력', .6, 1.5, .05], ['pull', '줄 당기는 힘', .5, 1.8, .05], ['speed', '최고 속도', .7, 1.5, .05], ['boost', '놓을 때 튕김', .3, 1.8, .05], ['aim', '갈고리 사거리', .6, 1.4, .05], ['chain', '자동으로 이어 걸기', [[1, '켜기'], [0, '끄기']], '꾹 누르고 있으면 다음 건물에 알아서 걸려'],
  ['카메라'], ['sens', '시점 감도', .2, 3, .05], ['fov', '시야각', 60, 95, 1], ['dist', '카메라 거리', .7, 1.6, .05], ['assist', '시점 따라가기', [[1, '켜기'], [0, '끄기']], '마우스를 안 움직이면 나는 쪽을 봐'], ['shake', '흔들림, 기울기', [[1, '켜기'], [0, '끄기']]], ['inv', '위아래 반전', [[1, '켜기'], [0, '끄기']]],
  ['화면과 소리'], ['q', '화질', [[2, '높음'], [1, '보통'], [0, '낮음']], '바꾸면 다시 불러와'], ['mus', '음악', [[1, '켜기'], [0, '끄기']]], ['vol', '소리', 0, 1, .05], ['fps', '성능 표시', [[1, '켜기'], [0, '끄기']], '끊길 때 켜고 값 복사를 누르면 숫자도 같이 복사돼']];
// 진행 상황과 스킬
const SV = { main: 0, lv: 1, xp: 0, pt: 0, done: 0, sk: {}, ...(store.get('save') || {}) }; const save = () => store.set('save', SV), need = () => 200 + SV.lv * 120;
const SKILL = [['hp', '맷집', '최대 체력 +25', 3], ['pow', '주먹 힘', '때리는 피해 +25%', 3], ['foc', '집중력', '집중이 30% 빨리 참', 2], ['speed', '가속', '나는 최고 속도 +6%', 3], ['aim', '긴 줄', '갈고리 사거리 +12%', 2], ['hop', '공중 도약', '공중에서 뛰는 횟수 +1', 1]], sk = k => SV.sk[k] || 0;
let C = null;
const applySet = () => {
  for (const k in TUNE) if (k !== 'hops') TUNE[k] = +S[k]; TUNE.speed *= 1 + sk('speed') * .06; TUNE.aim *= 1 + sk('aim') * .12; TUNE.hops = 1 + sk('hop');
  if (C) { C.max = 100 + sk('hp') * 25; C.pow = 1 + sk('pow') * .25; C.gain = 1 + sk('foc') * .3; } snd.volume = S.vol; store.set('set', S); };
function drawOps() {
  $('ops').innerHTML = OPS.map(o => o.length === 1 ? `<h3>${o[0]}</h3>` : Array.isArray(o[2]) ? `<div class="op"><span>${o[1]}${o[3] ? `<small>${o[3]}</small>` : ''}</span><div class="seg">${o[2].map(([v, t]) => `<button data-k="${o[0]}" data-v="${v}" aria-pressed="${+S[o[0]] === v}">${t}</button>`).join('')}</div></div>` : `<div class="op"><label for="o-${o[0]}">${o[1]}</label><input type="range" id="o-${o[0]}" data-k="${o[0]}" min="${o[2]}" max="${o[3]}" step="${o[4]}" value="${S[o[0]]}"><output>${+(+S[o[0]]).toFixed(2)}</output></div>`).join('');
}
$('ops').addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; S[k] = +e.target.value; e.target.nextElementSibling.textContent = +S[k].toFixed(2); applySet(); });
$('ops').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S[b.dataset.k] = +b.dataset.v; applySet(); if (b.dataset.k === 'q') return location.reload(); drawOps(); });

/* ---------- 화면 ---------- */
const snd = new Sound(); applySet(); drawOps();
// 간판과 전광판 글씨를 그리기 전에 글꼴부터 받는다
await Promise.race([Promise.all(['900 90px "Noto Sans KR"', '700 40px "Noto Sans KR"', '800 90px "Saira Condensed"'].map(f => document.fonts.load(f, '심야약국오량달토끼라면밤샘에너지THE'))), new Promise(r => setTimeout(r, 2500))]).catch(() => { });
const Q = S.q, R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance', stencil: false }); R.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(S.fov, 1, .12, 2200);
scene.add(new THREE.HemisphereLight('#5f7ba6', '#6b4526', 1.15)); const moon = new THREE.DirectionalLight('#b9cdf0', 2.0); moon.position.set(-.46, .55, .79); scene.add(moon); const back = new THREE.DirectionalLight('#ffb070', .75); back.position.set(.6, -.25, -.7); scene.add(back);
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: [0, 2, 4][Q] }), comp = new EffectComposer(R, rt); comp.addPass(new RenderPass(scene, cam));
// 깨진 픽셀(NaN)이 하나라도 생기면 번짐 효과가 화면 전체로 퍼뜨려 검게 깜빡인다. 번지기 전에 걸러낸다.
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .42, .62, .92); comp.addPass(bloom); const SAN = 'float sk(float v){return v>=0.&&v<=24.?v:(v>24.?24.:0.);}vec3 san(vec3 c){return vec3(sk(c.r),sk(c.g),sk(c.b));}\n';
{ const h = bloom.materialHighPassFilter; h.fragmentShader = SAN + h.fragmentShader.replace('texture2D( tDiffuse, vUv );', 'texture2D( tDiffuse, vUv );texel.rgb=san(texel.rgb);'); if (!h.fragmentShader.includes('san(texel')) console.error('bloom filter'); h.needsUpdate = true; }
const fin = new ShaderPass(new THREE.ShaderMaterial({
  uniforms: { tDiffuse: { value: null }, uS: { value: 0 }, uC: { value: new THREE.Vector2(.5, .5) }, uT: { value: 0 }, uK: { value: 0 } },
  vertexShader: `varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse;uniform float uS,uT,uK;uniform vec2 uC;varying vec2 vU;
  ${SAN}vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec2 d=vU-uC;float r=length(d*vec2(1.5,1.));vec3 c=vec3(0);float a=uS*.032*smoothstep(.22,.95,r);
    #if BLUR
    for(int i=0;i<9;i++)c+=san(texture2D(tDiffuse,vU-d*a*(float(i)+fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5))*.8).rgb);c/=9.;
    #else
    c=san(texture2D(tDiffuse,vU).rgb);
    #endif
    c*=1.55;c=aces(c);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.28);
    c*=1.-.34*smoothstep(.45,1.15,length((vU-.5)*vec2(1.35,1.1)));c+=vec3(.79,1.,.18)*uK*.10*smoothstep(.35,.95,r);
    c+=(fract(sin(dot(gl_FragCoord.xy+uT*61.,vec2(12.9898,78.233)))*43758.5)-.5)*.022;gl_FragColor=vec4(c,1.);}`, defines: { BLUR: Q > 0 ? 1 : 0 }
})); comp.addPass(fin); const fu = fin.material.uniforms;
let scale = 1, resize = false; const size = () => { const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, [1, 1.25, 1.75][Q]) * scale; R.setPixelRatio(pr); R.setSize(w, h, false); comp.setPixelRatio(pr); comp.setSize(w, h); bloom.setSize(w * pr / 2, h * pr / 2); cam.aspect = w / h; cam.updateProjectionMatrix(); }; addEventListener('resize', () => { resize = true; });

const world = new World(scene, Q), hero = new Hero(scene), P = new Player(), foes = new Foes(scene), folk = new People(scene, Q), birds = new Birds(scene, Q); C = new Combat(P); const fx = new Fx(scene), phys = new Phys(scene, world.fm, Q), physReady = phys.init(PHYS_URL).catch(e => console.warn('물리 엔진 없이 진행', e)); const D = new Director(P, C); D.main = SV.main; D.done = SV.done; applySet(); C.hp = C.max;
// 가는 비: 속도감을 만든다
const RN = [90, 160, 240][Q], rg = new THREE.BufferGeometry(), rp = new Float32Array(RN * 6), rs = Array.from({ length: RN }, () => new THREE.Vector3(Math.random() * 60, Math.random() * 60, Math.random() * 60));
rg.setAttribute('position', new THREE.BufferAttribute(rp, 3).setUsage(THREE.DynamicDrawUsage)); const rm = new THREE.LineBasicMaterial({ color: '#a9c4e8', transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false }), rain = new THREE.LineSegments(rg, rm); rain.frustumCulled = false; scene.add(rain);
// 충격 고리
const puffs = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48), new THREE.MeshBasicMaterial({ color: '#dfe9f5', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); m.visible = false; scene.add(m); return { m, t: 9 }; }); let pi = 0;
const puff = (x, y, z, nx, ny, nz, s, c = '#dfe9f5') => { const p = puffs[pi++ % 8]; p.t = 0; p.s = s; p.m.visible = true; p.m.material.color.set(c); p.m.position.set(x + nx * .06, y + ny * .06, z + nz * .06); p.m.lookAt(x + nx, y + ny, z + nz); };
// 발밑 그림자: 착지할 곳도 알려준다
const shm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float a;void main(){gl_FragColor=vec4(0.,0.,0.,a*smoothstep(.5,.06,length(v)));}' })); scene.add(shm);
// 불꽃
const SN = 260, sparks = world.points(SN, true), sd = Array.from({ length: SN }, () => ({ t: 9, l: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), c: [1, 1, 1], s: 1 })); let si = 0;
const burst = (x, y, z, n, sp, c, s = .5, l = .5, up = 0) => { for (let i = 0; i < n; i++) { const o = sd[si++ % SN]; o.t = 0; o.l = l * (.5 + Math.random()); o.p.set(x, y, z); o.v.set(Math.random() - .5, Math.random() - .5 + up, Math.random() - .5).normalize().multiplyScalar(sp * (.3 + Math.random())); o.c = c; o.s = s; } };
// 목적지 빛기둥
const colM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color('#c9ff2e') }, t: { value: 0 } }, vertexShader: 'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float v;uniform vec3 c;uniform float t;void main(){float s=.6+.4*step(.5,fract(v*26.-t*.7));gl_FragColor=vec4(c*(.26*pow(clamp(1.-v,0.,1.),3.)*s+1.6*smoothstep(.012,.0,v)),1.);}' });
const cols = Array.from({ length: 6 }, () => { const o = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, .5, 0), colM.clone()); o.visible = false; o.renderOrder = 8; o.frustumCulled = false; scene.add(o); return o; });
// 코스 고리
const gateM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff7a2a').multiplyScalar(2.2) }), gateD = new THREE.MeshBasicMaterial({ color: '#7a3b1a', transparent: true, opacity: .75 });
const gates = COURSE.map(g => { const m = new THREE.Mesh(new THREE.TorusGeometry(9, .22, 10, 72), gateD); m.position.set(g.x, g.y, g.z); m.rotation.y = g.dx ? Math.PI / 2 : 0; m.visible = false; scene.add(m); return m; });

/* ---------- 입력 ---------- */
const key = {}, look = { yaw: 0, pitch: -.12, idle: 9 }, I = { mx: 0, mz: 0, yaw: 0, pitch: 0, act: false, actP: false, zipP: false, dive: false, cam: cam.position };
let mode = 'menu', actQ = false, zipQ = false, atkQ = false, divQ = false, finQ = false, thrQ = false, mouseR = false, touZ = false, pend = null, mouseA = false, touA = false, touD = false, stick = { x: 0, y: 0 }, drag = false, noLock = touch;
const near = () => P.st === 'ride' || (C.alive && C.melee(I)); // 옆에 적이 있으면 왼쪽 클릭이 주먹이 된다
const press = () => { if (P.st === 'ride') atkQ = true; else actQ = true; }, click = () => { if (near()) { atkQ = true; return false; } press(); return true; };
addEventListener('keydown', e => {
  if (mode === 'map') { if (['KeyM', 'Escape', 'Tab'].includes(e.code)) { e.preventDefault(); bigMap(false); } return; }
  if (mode === 'ko') { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); $('kr').click(); } return; }
  if (mode !== 'play') { if (e.code === 'Escape' && mode === 'pause') resume(); return; }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'KeyE', 'KeyF', 'KeyQ', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return; key[e.code] = 1;
  if (e.code === 'Space') press(); if (e.code === 'KeyE') zipQ = true; if (e.code === 'KeyF') { if (chat) { folk.talk(chat, P.p); snd.play('radio'); } else atkQ = true; } if (e.code === 'KeyQ') finQ = true; if (e.code === 'KeyC') thrQ = true; if (e.code.startsWith('Shift')) divQ = true; if (e.code === 'KeyM' || e.code === 'Tab') return bigMap(true); if (e.code === 'KeyR') respawn(); if (e.code === 'KeyT' && (course || !D.cur)) startCourse(); if (e.code === 'Escape' || e.code === 'KeyP') pause();
});
addEventListener('keyup', e => { key[e.code] = 0; }); addEventListener('blur', () => { for (const k in key) key[k] = 0; mouseA = false; });
const cv = $('c'); cv.addEventListener('contextmenu', e => e.preventDefault());
const lock = async () => { if (noLock) return; try { await cv.requestPointerLock({ unadjustedMovement: true }); } catch (e) { try { await cv.requestPointerLock(); } catch { if (!hadLock) noLock = true; } } };
cv.addEventListener('mousedown', e => { if (mode !== 'play' || touch) return; if (!noLock && document.pointerLockElement !== cv) { lock(); return; } if (e.button === 0) mouseA = click(); if (e.button === 2) zipQ = mouseR = true; if (e.button === 1) { e.preventDefault(); thrQ = true; } drag = true; });
addEventListener('mouseup', e => { if (e.button === 0) mouseA = false; if (e.button === 2) mouseR = false; drag = false; });
addEventListener('mousemove', e => { if (mode !== 'play' || touch || !(document.pointerLockElement === cv || noLock)) return; const x = clamp(e.movementX, -160, 160), y = clamp(e.movementY, -160, 160); turn(x * .0022, y * .0022); });
let hadLock = false; document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) hadLock = true; if (!document.pointerLockElement && mode === 'play' && !noLock) pause(); });
function turn(x, y) { look.yaw -= x * S.sens; look.pitch = clamp(look.pitch - y * S.sens * (S.inv ? -1 : 1), -1.25, 1.1); look.idle = 0; }
if (touch) {
  document.body.classList.add('t'); $('ks').innerHTML = '<span><kbd>왼쪽 화면</kbd></span><span>방향</span><span><kbd>갈고리</kbd></span><span>누르면 걸고 떼면 놓기. 땅과 벽에선 점프</span><span><kbd>당기기</kbd></span><span>모서리로 당겨 가기</span><span><kbd>오른쪽 화면</kbd></span><span>끌어서 시점 돌리기</span>';
  const track = (el, dn, mv, up) => { let id = null, X, Y; el.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; X = e.clientX; Y = e.clientY; el.setPointerCapture(id); el.classList.add('on'); dn?.(e); }); el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; mv?.(e.clientX - X, e.clientY - Y, e); if (el.id !== 'tL') { X = e.clientX; Y = e.clientY; } }); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, e => { if (e.pointerId === id) { id = null; el.classList.remove('on'); up?.(); } }); };
  const st = $('stk'), nub = st.firstElementChild, lk = (x, y) => turn(x * .0062, y * .0062);
  track($('tL'), e => { st.style.left = e.clientX - 55 + 'px'; st.style.bottom = innerHeight - e.clientY - 55 + 'px'; }, (x, y) => { const l = Math.hypot(x, y) || 1, m = Math.min(l, 46); stick.x = x / l * m / 46; stick.y = y / l * m / 46; nub.style.transform = `translate(${stick.x * 34}px,${stick.y * 34}px)`; }, () => { stick.x = stick.y = 0; nub.style.transform = ''; st.style.left = st.style.bottom = ''; });
  track($('tR'), null, lk); track($('tH'), () => { touA = click(); }, lk, () => touA = false); track($('tZ'), () => { zipQ = touZ = true; }, lk, () => touZ = false); track($('tT'), () => thrQ = true); track($('tQ'), () => finQ = true); track($('tD'), () => { touD = true; divQ = true; }, lk, () => touD = false);
}

/* ---------- 흐름 ---------- */
const show = (id, v) => { $(id).hidden = !v; };
function play() { snd.start(); mode = 'play'; show('menu', false); show('set', false); show('hud', true); show('pz', true); show('touch', touch); $('hud').style.opacity = 1; last = 0; }
function resume() { play(); lock(); }
function pause() { if (mode !== 'play') return; mode = 'pause'; drawOps(); drawSk(); $('qm').hidden = !D.cur; show('set', true); show('touch', false); show('pz', false); $('cl').textContent = '계속하기'; document.exitPointerLock?.(); for (const k in key) key[k] = 0; mouseA = touA = touD = false; }
const off = () => { for (const k in key) key[k] = 0; mouseA = mouseR = touA = touD = touZ = false; pend = null; };
function menu() {
  mode = 'menu'; D.quit(); course = null; gates.forEach(g => g.visible = false); for (const k of ['set', 'hud', 'pz', 'touch', 'ko', 'big']) show(k, false); show('menu', true); const b = store.get('best'); $('bst').textContent = b ? fmt(b) : '';
  $('go').textContent = SV.main || SV.done ? '이어서 하기' : '시작'; $('wipe').hidden = !(SV.main || SV.done); respawn(); C.update(0); foes.update(C, D, 0, 0);
}
function place(o) { P.reset(o.x, o.y, o.z, look.yaw); hero.anchor = null; prev.x = P.p.x; prev.y = P.p.y; prev.z = P.p.z; look.pitch = -.14; streak = 0; }
const roofNear = p => roofAt(Math.floor(p.x / 92), Math.floor(p.z / 92));
function respawn() { if (mode === 'menu' || course) { look.yaw = 0; place({ x: 0, y: BRIDGE.y1, z: BRIDGE.z1 - 2 }); if (course) startCourse(); return; } place(D.cur ? D.cur.chk : roofNear(P.p)); }
const fmt = t => (t >= 60 ? (t / 60 | 0) + ':' + (t % 60).toFixed(2).padStart(5, '0') : t.toFixed(2));
let course = null; function startCourse() { D.quit(); P.reset(); hero.anchor = null; course = { i: 0, t: 0, on: false }; look.yaw = 0; look.pitch = -.14; prev.x = P.p.x; prev.y = P.p.y; prev.z = P.p.z; gates.forEach(g => g.visible = false); }
$('go').onclick = () => { course = null; resume(); if (!SV.main && !D.cur) D.start(MAIN[0], 0); };
$('wipe').onclick = () => { Object.assign(SV, { main: 0, lv: 1, xp: 0, pt: 0, done: 0, sk: {} }); save(); D.main = D.done = 0; D.sides = []; applySet(); menu(); }; $('run').onclick = () => { startCourse(); resume(); }; $('opt').onclick = () => { drawOps(); drawSk(); $('qm').hidden = true; $('cl').textContent = '닫기'; show('set', true); };
$('cl').onclick = () => { if (mode === 'pause') resume(); else show('set', false); }; $('mn').onclick = menu; $('pz').onclick = pause;
$('def').onclick = () => { const q = S.q; Object.assign(S, DEF, { q }); applySet(); drawOps(); };
$('cp').onclick = async e => { const t = OPS.filter(o => o.length > 1 && o[0] !== 'q' && o[0] !== 'vol').map(o => o[1] + ' ' + +(+S[o[0]]).toFixed(2)).join(', ') + (perfText(), perf.txt ? `, ${perf.txt}, 화질 ${S.q}, ${perf.gpu || ''}` : ''); try { await navigator.clipboard.writeText(t); e.target.textContent = '복사했어'; } catch { e.target.textContent = '복사가 막혀 있어'; } setTimeout(() => $('cp').textContent = '값 복사', 1500); };
$('qm').onclick = () => { D.quit(); resume(); };
$('kr').onclick = () => { show('ko', false); place(D.retry()); C.hp = C.max; resume(); };
$('kq').onclick = () => { show('ko', false); const o = D.cur ? D.cur.chk : roofNear(P.p); D.quit(); place(o); resume(); };
function fail(t) { mode = 'ko'; off(); document.exitPointerLock?.(); snd.play('fail'); $('ko').querySelector('b').textContent = t; $('ko').querySelector('p').textContent = D.cur ? `${D.cur.m.name}. "${D.cur.s.label}"부터 다시 할 수 있어` : '가까운 옥상에서 다시 시작해'; show('ko', true); show('touch', false); }
function drawSk() { $('skh').textContent = `스킬 (레벨 ${SV.lv}, 포인트 ${SV.pt})`; $('sk').innerHTML = SKILL.map(([k, n, d, x]) => `<div class="sk"><span>${n}<small>${d}</small></span><span>${Array.from({ length: x }, (_, i) => `<i class="${i < sk(k) ? 'on' : ''}"></i>`).join('')}</span><button data-s="${k}" ${SV.pt && sk(k) < x ? '' : 'disabled'}>${sk(k) >= x ? '최대' : '올리기'}</button></div>`).join(''); }
if (touch) $('wns').addEventListener('click', e => { if (e.target.tagName === 'BUTTON' && chat) { folk.talk(chat, P.p); snd.play('radio'); } });
$('sk').onclick = e => { const k = e.target.dataset.s; if (!k || !SV.pt) return; SV.pt--; SV.sk[k] = sk(k) + 1; save(); applySet(); if (k === 'hp') C.hp = C.max; drawSk(); };
// 큰 지도
const icons = () => {
  const L = [], g = !D.cur && !course && D.giver; if (g) L.push({ k: 'main', x: g.x, y: g.y, z: g.z, t: g.name }); if (!D.cur && !course) for (const s of D.sides) L.push({ k: 'side', g: s.k, x: s.x, y: s.y, z: s.z, t: s.name });
  for (const o of D.goals) L.push({ k: 'goal', x: o.x, y: o.y, z: o.z }); if (course && COURSE[course.i]) L.push({ k: 'goal', ...COURSE[course.i] });
  for (const e of C.E) if (!e.dead) L.push({ k: 'foe', x: e.p.x, y: e.p.y, z: e.p.z, big: e.type === 'boss' || e.type === 'heavy' }); if (D.way) L.push({ k: 'way', ...D.way }); return L;
};
let bmap = null; const bigDraw = () => { bmap = drawMap($('bm'), { x: 46, z: 230, y: P.p.y, yaw: 0, look: look.yaw, face: hero.yaw, range: 420, icons: icons(), px: P.p.x, pz: P.p.z, route: D.goals.length ? D.goals : D.way ? [D.way] : [] }); };
function bigMap(v) { if (v) { mode = 'map'; off(); document.exitPointerLock?.(); show('big', true); show('touch', false); bigDraw(); } else { show('big', false); resume(); } }
$('bm').onclick = e => { const [x, z] = bmap.inv(e.offsetX, e.offsetY); D.way = D.way && Math.hypot(D.way.x - x, D.way.z - z) < 24 ? null : { x, z, y: roofAt(Math.floor(x / 92), Math.floor(z / 92)).y }; bigDraw(); };
$('bmx').onclick = () => bigMap(false); $('mm').style.pointerEvents = 'auto'; $('mm').onclick = () => { if (mode === 'play') bigMap(true); }; addEventListener('resize', () => { if (mode === 'map') bigDraw(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

let hintN = store.get('hint') || 0; const HK = touch ? '갈고리 버튼' : 'Space';
const HINTS = [() => `앞으로 뛰면서 <b>${HK}</b>를 꾹 누르고 있어 봐`, () => '줄이 위로 올라가는 순간에 손을 떼면 더 멀리 튕겨 나가', () => `하얀 마름모가 보이면 ${touch ? '<b>당기기</b>' : '<kbd>E</kbd>'}. 그 모서리로 바로 당겨 가`, () => `당겨 가는 중에 <b>${HK}</b>를 누르면 도착하자마자 발사돼`, () => `${touch ? '적 옆에선 큰 버튼이 <b>때리기</b>가 돼' : '적 옆에서 <kbd>F</kbd>나 왼쪽 클릭으로 때려'}. 멀리 있으면 ${touch ? '당기기' : '<kbd>E</kbd>'}로 당겨차기`, () => `빨간 느낌표가 뜨면 ${touch ? '회피 버튼' : '<kbd>Shift</kbd>'}. 딱 맞추면 시간이 느려져`, () => `${touch ? '당기기 버튼' : '<kbd>E</kbd>'}를 <b>꾹</b> 누르면 적을 묶어 한 바퀴 돌리고 던져`, () => `${touch ? '던지기 버튼' : '<kbd>C</kbd>'}: 옆에 있는 상자나 드럼통을 던져. 빨간 드럼통은 터져`, () => '느낌표가 뜬 적을 <b>맞기 직전에</b> 때리면 반격', () => `공중에서 ${touch ? '급강하' : '<kbd>Shift</kbd>'}로 적 위에 떨어지면 다 같이 떠올라`];
const hint = () => { const n = C.near ? Math.max(4, hintN) : hintN < 4 ? hintN : 99; $('hint').innerHTML = P.st !== 'ride' && n < HINTS.length ? HINTS[n]() : ''; }; const nextHint = n => { if (n === 4 && hintN < 4) hintN = 4; if (hintN === n) { hintN++; store.set('hint', hintN); hint(); } }; hint();
const pop = t => { const e = $('pop'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };

/* ---------- 카메라 ---------- */
const cp = new THREE.Vector3(0, 76, 36), pos = new THREE.Vector3(), prev = { x: 0, y: 76, z: 36 }, tg = new THREE.Vector3(), dv = new THREE.Vector3(), lagv = new THREE.Vector3(); let dist = 6, fov = S.fov, roll = 0, kick = 0, shake = 0, glow = 0, cd = 6, streak = 0;
let ct = 0; const push = { x: new THREE.Vector3(), v: new THREE.Vector3() };
function camera(dt, t) {
  const v = P.v, sp = P.speed, k = clamp((sp - 12) / 48, 0, 1), hs = Math.hypot(v.x, v.z); look.idle += dt;
  if (mode === 'menu') { const a = .55 + Math.sin(t * .07) * .35; cam.position.set(Math.sin(a) * -7.5 + pos.x, pos.y + 1.1 + Math.sin(t * .11) * .3, pos.z - Math.cos(a) * 7.5); cam.lookAt(pos.x + (innerWidth > 800 ? 3.2 : 0), pos.y + 2.2, pos.z + 3); cam.fov = 62; cam.updateProjectionMatrix(); return; }
  if (P.st === 'ride' && D.car) { let d = D.car.yaw - look.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); look.yaw += d * (1 - Math.exp(-dt * 3 * clamp(look.idle, 0, 1))); look.pitch += (-.24 - look.pitch) * (1 - Math.exp(-dt * 2)); }
  else if (S.assist && C.near && look.idle > .6 && P.st !== 'swing' && hs < 30) { // 싸움 중엔 적이 보이는 쪽으로
    let x = 0, z = 0; for (const e of C.E) if (!e.dead && e.type !== 'drone') { const dx = e.p.x - pos.x, dz = e.p.z - pos.z, l = Math.hypot(dx, dz) || 1; if (l < 26) { x += dx / l / (l + 3); z += dz / l / (l + 3); } }
    if (x || z) { let d = Math.atan2(x, z) - look.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > .5) look.yaw += (d - Math.sign(d) * .5) * (1 - Math.exp(-dt * 1.5)); look.pitch += (-.2 - look.pitch) * (1 - Math.exp(-dt)); }
  } else if (S.assist && P.st !== 'wall' && hs > 9) { // 손을 안 대면 나는 방향을 천천히 따라 본다
    let d = Math.atan2(v.x, v.z) - look.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); const on = clamp((look.idle - .55) / .8, 0, 1) * (Math.abs(I.mx) > .3 ? 1.5 : 1); if (Math.abs(d) < 2.4) look.yaw += d * (1 - Math.exp(-dt * 1.7 * on));
    look.pitch += (clamp(v.y * .0042 - .13, -.42, .1) - look.pitch) * (1 - Math.exp(-dt * .9 * clamp((look.idle - 1.1), 0, 1)));
  }
  const fw = dv.set(Math.sin(look.yaw) * Math.cos(look.pitch), Math.sin(look.pitch), Math.cos(look.yaw) * Math.cos(look.pitch));
  lagv.lerp(tg.set(v.x, v.y, v.z), 1 - Math.exp(-dt * 5)); // 가속할 때 몸이 카메라에서 살짝 멀어진다
  const hold = tg.set(v.x, v.y, v.z).sub(lagv).multiplyScalar(.045); hold.clampLength(0, 1.6);
  cp.copy(pos).add(hold); cp.y += 1.75;
  dist += ((5.4 + k * 2.6 + (P.st === 'ride' ? 2.2 : C.near && P.st !== 'swing' ? 1.1 : 0)) * S.dist - dist) * (1 - Math.exp(-dt * 3)); const dn = Math.max(0, -fw.y) * .6; let far = dist * (1 + dn * .3);
  const h = ray(cp.x, cp.y, cp.z, -fw.x, -fw.y, -fw.z, far + .5); const want = h ? Math.max(.9, h.t - .45) : far; cd = want < cd ? want : cd + (want - cd) * (1 - Math.exp(-dt * 5));
  cam.position.copy(cp).addScaledVector(fw, -cd); if (cam.position.y < .4) cam.position.y = .4;
  shake = Math.max(0, shake - dt * 2.8); ct += dt; if (S.shake) { const s = shake * shake * .15, rx = -Math.cos(look.yaw), rz = Math.sin(look.yaw), a = (Math.sin(ct * 47) + Math.sin(ct * 31 + 2) * .7) * s, b = (Math.sin(ct * 53 + 1) + Math.sin(ct * 29) * .7) * s; cam.position.x += rx * a; cam.position.z += rz * a; cam.position.y += b; } // 부드러운 흔들림
  push.v.addScaledVector(push.x, -260 * Math.min(dt, .03)).multiplyScalar(Math.exp(-dt * 17)); push.x.addScaledVector(push.v, Math.min(dt, .03)); if (S.shake) cam.position.add(push.x);
  cam.lookAt(tg.copy(cam.position).add(fw));
  let rl = 0; if (S.shake) { if (P.st === 'swing' && P.hit) { const rx = -Math.cos(look.yaw), rz = Math.sin(look.yaw); rl = clamp(((P.hit.x - pos.x) * rx + (P.hit.z - pos.z) * rz) * -.0042, -.1, .1); } else if (P.st === 'wall' && !P.climb) rl = clamp((P.wn.x * -Math.cos(look.yaw) + P.wn.z * Math.sin(look.yaw)) * -.16, -.16, .16); }
  if (cine.t > 0 && cine.e) { // 마무리 장면: 옆에서 낮게 돌면서 본다
    cine.t -= dt; const e = cine.e.p, u = 1 - cine.t / cine.T, bl = Math.min(1, u * 7, cine.t * 5), an = cine.a + u * .7 * cine.s, R0 = 4.6 - u * .7; tg.set((pos.x + e.x) / 2, (pos.y + e.y) / 2 + 1.05, (pos.z + e.z) / 2); dv.set(tg.x + Math.sin(an) * R0, tg.y + .1 + u * .5, tg.z + Math.cos(an) * R0); cam.position.lerp(dv, bl); const q0 = cam.quaternion.clone(); cam.lookAt(tg); const q1 = cam.quaternion.clone(); cam.quaternion.copy(q0).slerp(q1, bl); }
  roll += (rl - roll) * (1 - Math.exp(-dt * 4)); cam.rotateZ(roll);
  kick *= Math.exp(-dt * 6); fov += (S.fov + k * 17 - fov) * (1 - Math.exp(-dt * 4)); cam.fov = Math.min(118, fov + kick * (S.shake ? 1 : .3)); cam.updateProjectionMatrix();
}

/* ---------- 매 프레임 ---------- */
function events() {
  for (const [k, x] of P.ev) {
    snd.play(k, x);
    if (k === 'hook') { hero.fire(P.hit); puff(P.hit.x, P.hit.y, P.hit.z, P.hit.nx, P.hit.ny, P.hit.nz, 1.4, '#c9ff2e'); kick += 2; nextHint(0); }
    else if (k === 'zip') { hero.fire({ x: P.zt.x, y: P.zt.y, z: P.zt.z }); kick += 7; nextHint(2); }
    else if (k === 'release') { hero.let_go(); P.launched = 0; if (x) { kick += 9; glow = 1; streak++; pop(streak > 1 ? `좋은 타이밍 ×${streak}` : '좋은 타이밍'); nextHint(1); } else streak = 0; }
    else if (k === 'crash') { const n = x.t === 'train' ? 45 : x.t === 'bus' ? 22 : 13; C.duo = null; C.crash(n); hero.let_go(); snd.play('hit', 1); snd.play('slam'); snd.play('horn'); shake = 1; kick += 6; stop = .05; slowT = Math.max(slowT, .3); push.v.set(x.vx * .25, 1, x.vz * .25); fx.flash(P.p.x, P.p.y + 1, P.p.z, 1.6, [1.4, 1.1, .7]); burst(P.p.x, P.p.y + 1, P.p.z, 24, 13, [2.2, 1.8, 1.1], .5, .4); pop(x.t === 'train' ? '열차에 치였어' : x.t === 'bus' ? '버스에 치였어' : '차에 치였어'); }
    else if (k === 'launch') { hero.let_go(); P.launched = 1; kick += 14; shake = .5; glow = 1; puff(P.p.x, P.p.y, P.p.z, 0, 1, 0, 3, '#c9ff2e'); nextHint(3); }
    else if (k === 'slam') { C.slam(P.p, 6.5); phys.impulse(P.p.x, P.p.y, P.p.z, 7, 13, .9); fx.dust(P.p.x, P.p.y, P.p.z, 18, 2, undefined, 9); puff(P.p.x, P.p.y, P.p.z, 0, 1, 0, 7, '#c9ff2e'); snd.play('slam'); shake = 1; P.set('atk'); P.mv = MV.spike; P.atkT = .34; P.tgt = null; if (C.near) nextHint(9); }
    else if (k === 'land') { if (x > 14) { fx.dust(P.p.x, P.p.y, P.p.z, 8, 1.1); phys.impulse(P.p.x, P.p.y, P.p.z, 2.6, 4, .5); } hero.let_go(); if (x > 9) { shake = Math.min(1, x / 45); puff(P.p.x, P.p.y, P.p.z, 0, 1, 0, 1.2 + x / 14); } streak = 0; }
    else if (k === 'jump' || k === 'hop') { P.launched = k === 'hop' ? 1 : 0; puff(P.p.x, P.p.y, P.p.z, 0, 1, 0, 1.1); }
    else if (k === 'wall') shake = Math.max(shake, .35);
  }
  P.ev.length = 0; const cx = cam.position;
  for (const [k, e, a, b, c, thr] of C.ev) {
    if (k === 'hit' || k === 'tap') { const dx = e.p.x - P.p.x, dz = e.p.z - P.p.z, l = Math.hypot(dx, dz) || 1, w = k === 'tap' || a ? 2.6 : 1.3; push.v.x += dx / l * w; push.v.z += dz / l * w; push.v.y -= a ? 1 : .3; }
    if (k === 'duo') { if (a === 'rope') { hero.fire({ x: e.p.x, y: e.p.y + 1, z: e.p.z }); hero.hold = 0; snd.play('hook'); } if (b) { glow = 1.4; pop('마무리'); cineOn(e, 1.35); slowT = .10; } else cineOn(e, 1.05, .55); continue; }
    if (k === 'tap') { const y = e.p.y + 1.2; snd.play('hit', 0); fx.flash(e.p.x, y, e.p.z, 1.2, [1.1, .85, .45]); burst(e.p.x, y, e.p.z, 14, 10, [2.2, 1.5, .6], .4, .3); shake = Math.max(shake, .3); kick += 1; stop = Math.max(stop, .03); continue; }
    if (k === 'hit' && thr) { snd.play('slam'); shake = 1; fx.dust(e.p.x, e.p.y, e.p.z, 16, 1.8, undefined, 6); puff(e.p.x, e.p.y - .3, e.p.z, 0, 1, 0, 5); phys.impulse(e.p.x, e.p.y, e.p.z, 5, 9, .9); hero.let_go(); slowT = Math.max(slowT, .22); }
    if (k === 'hit') {
      const bx = e.p.x, by = e.p.y + (e.type === 'drone' ? 0 : 1.25), bz = e.p.z; fx.flash(bx, by, bz, a ? 1.7 : .95, a ? [1.5, 1.05, .45] : [.8, .7, .5]); if (a) phys.impulse(bx, by - .6, bz, 3, 5, .35);
      if (b && e.arena && e.fig && phys.ok) { if (phys.rag(e, e.fig)) slowT = Math.max(slowT, 0); } if (c) cineOn(e);
      if (b) snd.play('down'); snd.play('hit', a); stop = Math.max(stop, a ? .04 : 0); shake = Math.max(shake, a ? .5 : .16); kick += a ? 2.4 : .5; const y = e.p.y + (e.type === 'drone' ? 0 : 1.25);
      burst(e.p.x, y, e.p.z, a ? 22 : 11, a ? 13 : 8, [2.2, 1.5, .6], .42, .3); if (a) puff(e.p.x, y, e.p.z, cx.x - e.p.x, cx.y - y, cx.z - e.p.z, 1.1); if (c) { slowT = .9; glow = 1.4; pop('마무리'); } nextHint(4);
    } else if (k === 'down') {
      if (e.type === 'drone') { if (phys.ok) { e.wreck = 1; phys.add('drone', e.p.x, e.p.y, e.p.z, { x: e.v.x * .4, y: 4, z: e.v.z * .4 }, { x: 5, y: 9, z: 6 }); for (let i = 0; i < 4; i++) phys.add('scrap', e.p.x, e.p.y, e.p.z, { x: (Math.random() - .5) * 12, y: Math.random() * 8, z: (Math.random() - .5) * 12 }); } fx.boom(e.p.x, e.p.y - .5, e.p.z); snd.play('boom'); burst(e.p.x, e.p.y, e.p.z, 46, 18, [3, 1.1, .3], .8, .7); puff(e.p.x, e.p.y, e.p.z, cx.x - e.p.x, cx.y - e.p.y, cx.z - e.p.z, 4, '#ff9a4a'); } if (!C.alive && !D.car && e.arena && cine.t <= 0) { slowT = .7; cineOn(e); } xp(e.k.xp);
    } else if (k === 'warn' || k === 'aim') snd.play('warn');
    else if (k === 'shot') { snd.play('shot'); const o = e.fig ? e.fig.gun.getWorldPosition(new THREE.Vector3()) : e.p; burst(o.x, o.y, o.z, 10, 9, [3, 1.8, .6], .4, .18); }
    else if (k === 'counter') { slowT = .32; pop('반격'); snd.play('perfect'); glow = 1; C.focus = Math.min(100, C.focus + 10); nextHint(8); }
    else if (k === 'block') { snd.play('clank', 1); const x = (e.p.x + P.p.x) / 2, z = (e.p.z + P.p.z) / 2; burst(x, e.p.y + 1.2, z, 12, 9, [2.4, 2.2, 1.6], .35, .25); fx.flash(x, e.p.y + 1.2, z, 1); shake = .3; pop(`막혔어. ${touch ? '당기기' : 'E'}로 방패를 뺏어`); }
    else if (k === 'rip') { snd.play('clank', 1); if (phys.ok) phys.add('shield', e.p.x, e.p.y + 1.2, e.p.z, { x: a * 9, y: 6, z: b * 9 }, { x: 8, y: 5, z: 3 }); pop('방패 뺏기'); }
    else if (k === 'grab') { hero.fire({ x: e.p.x, y: e.p.y + 1, z: e.p.z }); hero.hold = 0; snd.play('hook'); nextHint(6); } else if (k === 'toss') { hero.let_go(); snd.play('launch'); shake = .5; kick += 4; } else if (k === 'evade') snd.play('whoosh');
    else if (k === 'ground') { snd.play('slam'); shake = .8; fx.dust(e.p.x, e.p.y, e.p.z, 12, 1.5); puff(e.p.x, e.p.y, e.p.z, 0, 1, 0, 4); phys.impulse(e.p.x, e.p.y, e.p.z, 4.5, 8, .8); }
    else if (k === 'perfect') { if (!slowT) { SV.dg = (SV.dg || 0) + 1; save(); slowT = .5; C.focus = Math.min(100, C.focus + 14); snd.play('perfect'); pop('완벽한 회피'); glow = .8; nextHint(5); } }
    else if (k === 'ouch') { snd.play('ouch'); shake = .85; hurtA = 1; } else if (k === 'slam') { snd.play('slam'); shake = 1; burst(e.p.x, e.p.y + .2, e.p.z, 40, 14, [2, .9, .3], .5, .6, .3); fx.dust(e.p.x, e.p.y, e.p.z, 16, 2.2, undefined, 8); phys.impulse(e.p.x, e.p.y, e.p.z, 8, 13, .9); }
    else if (k === 'dead') { slowT = .8; koT = .9; } else if (k === 'orb' || k === 'whoosh') snd.play(k);
  } C.ev.length = 0;
  for (const [k, a, b] of D.ev) {
    if (k === 'start') { banner(a.name, a.sub, b ? '거리 사건' : `미션 ${D.main + 1}`); snd.play('gate', 1); } else if (k === 'say') radio(a, b);
    else if (k === 'win') {
      const v = a.xp; banner(b ? '해결 완료' : '미션 완료', a.name, `경험치 +${v}`); snd.play('win'); folk.cheer(); SV.main = D.main; SV.done = D.done; xp(v); save();
      if (!b) setTimeout(() => { if (mode === 'play') D.main < MAIN.length ? radio('유진', `좋았어. 다음은 "${MAIN[D.main].name}". 지도의 초록 마름모로 와.`) : radio('유진', '까마귀단은 끝났어. 근데 거리 사건은 계속 들어오네. 계속 달려줘.'); }, 3600);
    } else if (k === 'point') { snd.play('gate', 1.3); glow = 1; burst(a.x, a.y + 1, a.z, 30, 10, [1.4, 2.2, .3], .6, .7, .4); if (b) pop(`${b}곳 남았어`); } else if (k === 'fail') fail(a); else if (k === 'wave') { pop(`${a}번째 무리`); snd.play('warn'); }
    else if (k === 'board') { hero.let_go(); shake = .7; snd.play('slam'); P.launched = 0; } else if (k === 'smash') { snd.play('hit', 1); snd.play('down'); stop = .07; shake = .7; burst(P.p.x, P.p.y, P.p.z, 34, 13, [3, 1.6, .5], .5, .5, .4); pop(a < 3 ? `${3 - a}번 더` : '멈춘다!'); }
    else if (k === 'thrown') { shake = .8; pop('튕겨 나갔어. 다시 올라타'); snd.play('ouch'); } else if (k === 'carstop') { snd.play('boom'); slowT = .5; const c = D.car; if (c && phys.ok) { const s = Math.sin(c.yaw), o = Math.cos(c.yaw); phys.add('hood', c.p.x + s * 1.4, 1.5, c.p.z + o * 1.4, { x: s * 12, y: 9, z: o * 12 }, { x: 6, y: 3, z: 2 }); for (let i = 0; i < 9; i++) phys.add('scrap', c.p.x + s * 2, 1, c.p.z + o * 2, { x: s * 16 + (Math.random() - .5) * 12, y: 3 + Math.random() * 7, z: o * 16 + (Math.random() - .5) * 12 }); } if (c) fx.boom(c.p.x, 1, c.p.z); } else if (k === 'side') { snd.play('radio'); if (rdT <= 0) radio('유진', `근처에서 ${a} 사건이 떴어. 파란 점이야.`); }
  } D.ev.length = 0;
  for (const [k, x, y, z, o, f] of phys.ev) {
    const d = Math.hypot(x - P.p.x, y - P.p.y, z - P.p.z); if (k === 'boom') { snd.play('boom'); fx.boom(x, y, z); burst(x, y + .5, z, 50, 22, [3, 1.3, .3], .8, .8, .4); puff(x, y, z, 0, 1, 0, 9, '#ff9a4a'); if (d < 40) { shake = Math.max(shake, 1.1 - d / 45); kick += 4; } }
    else if (k === 'crack') { if (d < 30) snd.play('crack'); fx.dust(x, y - .3, z, 5, .8, [.2, .16, .12]); } else if (k === 'clank') { if (d < 22 && (clk -= 1) > 0) snd.play('clank', Math.min(1, f / 14) * (1 - d / 24)); } else if (k === 'thud') { if (d < 25) snd.play('land', o); fx.dust(x, y - .2, z, 5, .7); }
    else if (k === 'throw') { hero.let_go(); snd.play('launch'); if (['ground', 'atk', 'air'].includes(P.st)) { P.gnd = P.st !== 'air'; P.mv = MV.throw; P.tgt = thrT; P.atkT = .3; P.set('atk'); } nextHint(7); }
  } phys.ev.length = 0; clk = 3;
}
let clk = 3, thrT = null, slowK = 1; const cine = { t: 0, T: 1, a: 0, s: 1, e: null };
function cineOn(e, T = 1.05, p = 1) { if (Math.random() > p || cine.t > .3) return; // 벽에 안 막히는 쪽에서 찍는다
  if (!S.shake) return; const mx = (P.p.x + e.p.x) / 2, my = P.p.y + 1.1, mz = (P.p.z + e.p.z) / 2, b = Math.atan2(e.p.x - P.p.x, e.p.z - P.p.z); for (const s of Math.random() < .5 ? [1, -1] : [-1, 1]) { const a = b + s * 1.35; if (!ray(mx, my, mz, Math.sin(a), .1, Math.cos(a), 5.2)) { Object.assign(cine, { t: T, T, a, s: -s, e }); return; } }
}
let stop = 0, slowT = 0, hurtA = 0, koT = 0, rdT = 0;
function banner(t, s, i) { const e = $('bn'); e.children[0].textContent = i; e.children[1].textContent = t; e.children[2].textContent = s; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function radio(w, t) { const e = $('rd'); e.className = w === '유진' ? '' : 'e'; e.children[0].textContent = w; e.children[1].textContent = t; e.style.opacity = 1; rdT = 3 + t.length * .07; snd.play('radio'); }
function xp(n) { SV.xp += n; while (SV.xp >= need()) { SV.xp -= need(); SV.lv++; SV.pt++; setTimeout(() => { pop(`레벨 ${SV.lv}! 스킬 포인트 +1`); snd.play('win'); }, 1500); } save(); }
let chat = null, atkB = 0, last = 0, acc = 0, T = 0, fr = 0, step = 0, slow = 0, cnt = 0; const pj = new THREE.Vector3(), DT = 1 / 120;
function mark(el, x, y, z, edge) {
  pj.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const behind = pj.z > -.2; pj.applyMatrix4(cam.projectionMatrix); let X = pj.x, Y = pj.y; if (behind) { X = -X; Y = -Y; }
  const off = behind || Math.abs(X) > .96 || Y < -.94 || Y > (edge ? .6 : .94); if (off && !edge) { el.style.opacity = 0; return; } if (off) { const m = Math.max(Math.abs(X) / .9, Math.abs(Y) / (Y > 0 ? .6 : .8), .01); X /= m; Y /= m; }
  el.style.opacity = 1; el.style.transform = `translate(${((X * .5 + .5) * innerWidth).toFixed(1)}px,${((.5 - Y * .5) * innerHeight).toFixed(1)}px)`;
}
const kickAt = e => { hero.fire({ x: e.p.x, y: e.p.y + 1, z: e.p.z }); hero.hold = .22; P.strike(e, 'kick', I); };
function tick(dt) {
  const rdt = dt; { let want = 1; if (stop > 0) { stop -= dt; want = .25; } else if (slowT > 0) { slowT = Math.max(0, slowT - dt); want = .30; } slowK += (want - slowK) * (1 - Math.exp(-rdt * (want < slowK ? 45 : 9))); dt *= slowK; } // 타격 순간 멈칫, 결정타는 느리게
  T += dt; fr++;
  if (mode === 'play') {
    const ax = (key.KeyD ? 1 : 0) - (key.KeyA ? 1 : 0) + stick.x, az = (key.KeyW ? 1 : 0) - (key.KeyS ? 1 : 0) - stick.y, l = Math.max(1, Math.hypot(ax, az)); I.mx = ax / l; I.mz = az / l;
    const lx = (key.ArrowRight ? 1 : 0) - (key.ArrowLeft ? 1 : 0), ly = (key.ArrowDown ? 1 : 0) - (key.ArrowUp ? 1 : 0); if (lx || ly) turn(lx * dt * 2.4, ly * dt * 1.7);
    I.yaw = look.yaw; I.pitch = look.pitch; I.act = !!(key.Space || mouseA || touA); I.dive = !!(key.ShiftLeft || key.ShiftRight || touD); I.actP = actQ; I.zipP = false; I.diveP = divQ;
    if (atkQ) { if (P.st === 'ride') D.rideHit(); else atkB = C.attack(I) ? 0 : .25; } else if ((atkB -= dt) > 0 && C.attack(I)) atkB = 0; // 조금 일찍 눌러도 이어서 때린다
    if (finQ && !C.finish(I) && C.focus < 100) snd.play('miss');
    if (zipQ && !['ride', 'strike', 'hurt', 'duo'].includes(P.st)) { const e = C.aimE(I); if (C.canGrab(e) && P.st === 'ground') pend = { e, t: 0 }; else if (e) kickAt(e); else I.zipP = true; }
    if (pend) { pend.t += rdt; if (pend.e.dead) pend = null; else if (!(key.KeyE || mouseR || touZ)) { kickAt(pend.e); pend = null; } else if (pend.t > .2) { if (C.canGrab(pend.e) && ['ground', 'atk'].includes(P.st)) C.grab(pend.e, I); else kickAt(pend.e); pend = null; } }
    if (thrQ) { thrQ = false; const o = !['ride', 'spin', 'strike', 'hurt', 'duo'].includes(P.st) && phys.pick(P.p); if (o) { let t = C.aimE(I), b = 34; if (!t) for (const e of C.E) { const d = Math.hypot(e.p.x - P.p.x, e.p.y - P.p.y, e.p.z - P.p.z); if (!e.dead && d < b) { b = d; t = e; } } thrT = t && !t.car ? t : null; P.throwYaw = look.yaw; const p = o.b.translation(); hero.fire(p); hero.hold = .34; phys.yank(o, P, thrT); snd.play('hook'); } else snd.play('miss'); }
    actQ = zipQ = atkQ = divQ = finQ = false; P.fight = C.near;
    if (fr % 2) P.aimZ = P.findZip(I); else P.aimS = P.st === 'air' || P.st === 'ground' ? P.findSwing(I) : null;
    P.movers = world.mov; const ns = Math.max(1, Math.ceil(dt / DT - .02)), hh = Math.max(1e-5, dt / ns); for (let n = 0; n < ns; n++) { P.step(hh, I); C.update(hh); P.duo = C.duo; if (!course) D.update(hh); if (D.car) P.rideYaw = D.car.yaw; I.actP = I.zipP = I.diveP = false; if (course) gate(hh); } Object.assign(prev, P.p); // 프레임 시간에 딱 맞춰 나눠서 끊김이 없다
    if (I.actP) actQ = true; if (I.zipP) zipQ = true; if (I.diveP) divQ = true; // 이번 프레임에 물리가 안 돌았으면 입력을 넘긴다
    phys.update(dt, P, C); events(); if (C.duo && C.duo.m.rope && !C.duo.done && hero.anchor) hero.anchor.set(C.duo.e.p.x, C.duo.e.p.y + 1, C.duo.e.p.z); if (C.g && hero.anchor) hero.anchor.set(C.g.e.p.x, C.g.e.p.y + 1, C.g.e.p.z);
  }
  const a = 1; if (Math.abs(P.p.x - prev.x) + Math.abs(P.p.y - prev.y) + Math.abs(P.p.z - prev.z) > 5) Object.assign(prev, P.p);
  pos.set(prev.x + (P.p.x - prev.x) * a, prev.y + (P.p.y - prev.y) * a, prev.z + (P.p.z - prev.z) * a);
  if (hero.hold > 0 && (hero.hold -= dt) <= 0) hero.let_go();
  if (mode === 'play' || mode === 'menu') { camera(Math.min(rdt, .05), T); cam.updateMatrixWorld(); hero.update(dt, P, pos, cam.position, T); foes.update(C, D, dt, T); fx.trail(P.mv && P.mv.l ? hero[P.mv.l][2] : null, cam.position, (P.st === 'strike' && P.t > P.mv.w * .5 || P.st === 'atk' && P.t < .12) && !!P.tgt, dt); fx.update(dt);
    const f = C.E.find(e => !e.dead && e.type !== 'drone' && e.st !== 'idle'), k = D.car; folk.update(dt, T, P, f ? { x: f.p.x, y: f.p.y, z: f.p.z, r: 16 } : k ? { x: k.p.x, y: 0, z: k.p.z, r: 9 } : null, cam); birds.update(dt, T, P.p);
    world.kit.vend && (chat = mode === 'play' && P.st === 'ground' && !C.near ? folk.nearest(P.p, 3.4) : null); }
  if (mode === 'play') { if (koT > 0 && (koT -= rdt) <= 0) { koT = 0; fail('쓰러졌어'); } snd.music(C.near || D.car || (D.cur && D.cur.sky) ? 2 : D.cur ? 1 : 0, S.mus); } else snd.music(0, 0);
  { const pa = sparks.geometry.attributes.position, ca = sparks.geometry.attributes.aC; let n = 0; for (const s of sd) if (s.t < s.l) { s.t += dt; s.v.y -= 16 * dt; s.v.multiplyScalar(Math.exp(-dt * 2)); s.p.addScaledVector(s.v, dt); const f = 1 - s.t / s.l; pa.setXYZ(n, s.p.x, s.p.y, s.p.z); ca.setXYZW(n, s.c[0] * f, s.c[1] * f, s.c[2] * f, s.s * (.4 + f * .6)); n++; } sparks.geometry.setDrawRange(0, n); pa.needsUpdate = ca.needsUpdate = true;
    if (D.car && fr % 3 === 0 && D.car.hits) burst(D.car.p.x + Math.sin(D.car.yaw) * 1.6, 1.1, D.car.p.z + Math.cos(D.car.yaw) * 1.6, 1 + D.car.hits, 4, [1.6, .7, .3], .5, .6, .8); }
  { const L = []; if (mode === 'play' && !course) { const g = !D.cur && D.giver; if (g) L.push([g, '#c9ff2e', 6]); if (!D.cur) for (const s of D.sides) L.push([s, '#58b8ff', 6]); if (D.cur && D.cur.pts) for (const o of D.goals) L.push([o, '#ffd23e', D.cur.s.quick ? 9 : 6]); if (D.way) L.push([D.way, '#ffffff', 3]); }
    cols.forEach((o, i) => { const l = L[i]; o.visible = !!l; if (l) { o.position.set(l[0].x, l[0].y + .05, l[0].z); o.scale.set(l[2], 90, l[2]); o.material.uniforms.c.value.set(l[1]); o.material.uniforms.t.value = T; } }); if (D.way && Math.hypot(D.way.x - pos.x, D.way.z - pos.z) < 14) D.way = null; }
  const sp = P.speed; if ((P.st === 'ground' && Math.hypot(P.v.x, P.v.z) > 3) || P.st === 'wall') { const s = Math.floor(hero.ph / Math.PI); if (s !== step) { step = s; if (mode === 'play') snd.play('step'); } }
  snd.update(mode === 'play' ? sp : 0); hero.root.visible = hero.skin.visible = cd > 1.3 || mode === 'menu' || cine.t > 0;
  { const q = ray(pos.x, pos.y + .6, pos.z, 0, -1, 0, 60); shm.visible = !!q; if (q) { const h = q.t - .6; shm.position.set(pos.x, q.y + .04, pos.z); shm.scale.setScalar(1.25 + h * .05); shm.material.uniforms.a.value = .72 / (1 + h * .09); } }
  world.sky.position.copy(cam.position); world.update(T, pos.x, pos.z, R.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360)));
  // 비
  const B = 60, vx = P.v.x * .028, vy = P.v.y * .028 + .5, vz = P.v.z * .028; rs.forEach((r, i) => { r.y -= dt * 26; const w = (q, c) => c + ((q - c) % B + B * 1.5) % B - B / 2, x = w(r.x, cam.position.x), y = w(r.y, cam.position.y), z = w(r.z, cam.position.z); rp[i * 6] = x; rp[i * 6 + 1] = y; rp[i * 6 + 2] = z; rp[i * 6 + 3] = x + vx; rp[i * 6 + 4] = y + vy; rp[i * 6 + 5] = z + vz; }); rg.attributes.position.needsUpdate = true; rm.opacity = .10 + clamp(sp / 60, 0, 1) * .16;
  for (const p of puffs) if (p.m.visible) { p.t += dt * 2.6; p.m.scale.setScalar(.2 + p.s * (1 - Math.exp(-p.t * 3.4))); p.m.material.opacity = Math.max(0, .55 * (1 - p.t)); if (p.t > 1) p.m.visible = false; }
  if (mode === 'play') hud(rdt); glow *= Math.exp(-rdt * 5); fu.uT.value = T % 10; fu.uK.value = glow; fu.uS.value = S.shake && mode === 'play' ? clamp((sp - 22) / 40, 0, 1) : 0; pj.copy(pos).project(cam); fu.uC.value.set(clamp(pj.x * .5 + .5, .2, .8), clamp(pj.y * .5 + .5, .2, .8));
}
const pool = (box, html, cls) => { const L = []; return i => L[i] || (L[i] = (() => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; $(box).append(d); return d; })()); };
const wn = pool('wns', '<svg viewBox="0 0 32 32"><path class="tr" d="M16 2L31 29H1z"/><path d="M16 11v9M16 24v1" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg><em></em>', 'wn'), bar = pool('wns', '<b><i></i></b>', 'dt'), nmk = pool('nms', '<svg viewBox="0 0 26 26"><path d="M13 2l11 11-11 11L2 13z" stroke="#0b111b" stroke-width="2"/></svg><b></b>', 'nm'), bub = pool('wns', '<span></span>', 'bu'), tk = pool('wns', touch ? '<button>말 걸기</button>' : '<kbd>F</kbd>', 'tk'); let wnN = 0, dtN = 0, nmN = 0;
function gameHud(dt) {
  const hp = C.hp / C.max, full = C.focus >= 100; $('hpb').style.transform = `scaleX(${hp.toFixed(3)})`; $('hpb').className = hp < .3 ? 'lo' : ''; $('fcb').style.transform = `scaleX(${(C.focus / 100).toFixed(3)})`; $('fcb').className = full ? 'f' : ''; $('fk').textContent = full ? 'Q 마무리 준비' : ''; if (touch) $('tQ').hidden = !full;
  if (fr % 6 === 0) {
    $('lv').innerHTML = `레벨 <b class="num">${SV.lv}</b>${SV.pt ? ` <span style="color:var(--lime);font-weight:700">스킬 포인트 ${SV.pt}</span>` : ''}`; const c = D.cur, g = !c && !course && D.giver, o = $('ob'); o.hidden = !(c || g);
    if (c) { const pt = c.pts; o.children[0].textContent = c.s.label; o.children[1].textContent = pt && pt.length > 1 ? `${c.m.name} · ${pt.filter(v => v.ok).length} / ${pt.length}` : c.arena ? `${c.m.name} · 남은 적 ${C.alive}` : c.sky ? `${c.m.name} · 남은 드론 ${C.alive}` : c.m.name; } else if (g) { o.children[0].textContent = '다음 미션: ' + g.name; o.children[1].textContent = '초록 빛기둥으로 가기'; }
    hint(); if (touch) { $('tH').textContent = P.st === 'ride' ? '내려치기' : near() ? '때리기' : '갈고리'; $('tD').textContent = P.st === 'ground' || P.st === 'atk' ? '회피' : '급강하'; }
  }
  if (touch && fr % 6 === 0) $('tT').hidden = !(C.near && phys.pick(P.p));
  hurtA *= Math.exp(-dt * 2.6); $('hv').style.opacity = Math.max(hurtA, hp < .3 ? .45 + Math.sin(T * 5) * .12 : 0); if (rdT > 0 && (rdT -= dt) <= 0) $('rd').style.opacity = 0; $('hint').style.opacity = rdT > 0 && !touch ? 0 : 1;
  $('cb').style.opacity = C.combo > 2 ? 1 : 0; if (C.combo > 2) $('cb').firstElementChild.textContent = C.combo;
  const b = C.E.find(e => e.type === 'boss' && !e.dead); show('bb', !!b); if (b) $('bb').querySelector('i').style.transform = `scaleX(${b.hp / b.max})`;
  let n = 0, k = 0; for (const e of C.E) if (!e.dead) { const h = e.type === 'drone' ? 1 : 2.15 * (e.type === 'heavy' ? 1.3 : e.type === 'boss' ? 1.42 : 1); if (['wind', 'aim', 'crouch'].includes(e.st) || e.st === 'swing' && e.t < .12 && e.type !== 'drone') { const w = wn(n++), wt = e.quick ? e.k.wind * .7 : e.left < 1 && e.type === 'boss' ? .32 : e.st === 'crouch' ? .55 : e.k.wind, now = e.st === 'swing' || e.t > wt - .24; w.className = now ? 'wn now' : 'wn'; w.lastElementChild.textContent = now && (SV.dg || 0) < 12 ? (touch ? '회피!' : 'Shift!') : ''; mark(w, e.p.x, e.p.y + h, e.p.z, true); } else if (e.hp < e.max && e.type !== 'boss') { const w = bar(k++); mark(w, e.p.x, e.p.y + h, e.p.z); w.querySelector('i').style.transform = `scaleX(${e.hp / e.max})`; } }
  for (let i = n; i < wnN; i++) wn(i).style.opacity = 0; for (let i = k; i < dtN; i++) bar(i).style.opacity = 0; wnN = n; dtN = k;
  { let i = 0; for (const b of folk.bub) { const w = bub(i++); w.firstElementChild.textContent = b.text; mark(w, b.a.x, b.a.y + 1.95 * b.a.h - (b.a.pose === 3 ? .4 : 0), b.a.z); if (w.style.opacity === '1') w.style.opacity = Math.min(1, b.t * 3); } for (; i < 4; i++) bub(i).style.opacity = 0; const w = tk(0); if (chat && !folk.bub.some(b => b.a === chat)) mark(w, chat.x, chat.y + 2.05, chat.z); else w.style.opacity = 0; }
  n = 0; if (!course) { const L = []; if (!D.cur) { const g = D.giver; if (g) L.push([g, '#c9ff2e', g.name]); for (const s of D.sides) L.push([s, '#58b8ff', s.name]); } for (const o of D.goals) L.push([o, o.car ? '#ff7a5c' : '#ffd23e', '']); if (D.way) L.push([D.way, '#fff', '']);
    for (const [o, c, t] of L) { const d = Math.hypot(o.x - pos.x, o.y - pos.y, o.z - pos.z); if (d < 12) continue; const w = nmk(n++); w.firstElementChild.setAttribute('fill', c); const side = c === '#58b8ff'; w.lastElementChild.textContent = side && d > 260 ? '' : (t && d < 260 ? t + ' ' : '') + Math.round(d) + 'm'; mark(w, o.x, o.y + 2.6, o.z, true); } }
  for (let i = n; i < nmN; i++) nmk(i).style.opacity = 0; nmN = n;
  const r = P.st === 'ride' && D.car && !D.car.stop; show('rg', !!r); if (r) { const h = D.car.ph, ok = h > .76 && h < .97; $('rgc').setAttribute('r', (92 - 50 * Math.min(1.12, h / .87)).toFixed(1)); $('rgc').setAttribute('stroke', ok ? '#c9ff2e' : '#fff'); $('rg').lastElementChild.textContent = ok ? '지금!' : touch ? '겹칠 때 내려치기' : '겹칠 때 클릭 또는 Space'; }
  if (fr % 2 === 0) drawMap($('mm'), { x: P.p.x, y: P.p.y, z: P.p.z, yaw: look.yaw, look: look.yaw, face: hero.yaw, range: 170 + clamp(P.speed - 15, 0, 40) * 1.6, round: 1, icons: icons(), px: P.p.x, pz: P.p.z });
}
function hud(dt) {
  gameHud(dt);
  if (fr % 4 === 0) { $('spn').textContent = Math.round((P.st === 'ground' ? Math.hypot(P.v.x, P.v.z) : P.speed) * 3.6); $('alt').textContent = Math.round(P.p.y) + 'm'; }
  const h = P.st === 'swing' ? null : P.aimS; if (h) mark($('hook'), h.x, h.y, h.z); else $('hook').style.opacity = 0;
  const ae = P.st === 'ride' || P.st === 'strike' ? null : C.aimE(I); if (ae) mark($('zipm'), ae.p.x, ae.p.y + 1, ae.p.z); $('zipm').className = ae ? 'x' : '';
  const z = P.st === 'zip' || ae || C.near ? null : P.aimZ; if (z) mark($('zipm'), z.x, z.y, z.z); else if (!ae) $('zipm').style.opacity = 0;
  const tl = !course && D.cur && D.cur.left; show('tm', !!course || !!tl); $('tm').firstElementChild.style.color = tl && tl < 15 ? '#ff6a50' : ''; if (tl) { $('tm').firstElementChild.textContent = tl.toFixed(1); $('tm').lastElementChild.textContent = '남은 시간'; }
  show('gm', !!course && !course.done);
  if (course) { $('tm').firstElementChild.textContent = fmt(course.t); const b = store.get('best'); $('tm').lastElementChild.textContent = course.done ? (course.rec ? '최고 기록! ' : '최고 ' + fmt(b) + '. ') + (touch ? '' : 'T를 누르면 다시') : `고리 ${course.i} / ${COURSE.length}` + (b ? ` · 최고 ${fmt(b)}` : ''); const g = COURSE[course.i]; if (g) { mark($('gm'), g.x, g.y + 11, g.z, true); $('gm').lastElementChild.textContent = Math.round(Math.hypot(g.x - pos.x, g.y - pos.y, g.z - pos.z)) + 'm'; } gates.forEach((m, i) => { m.visible = !course.done && i >= course.i && i < course.i + 3; m.material = i === course.i ? gateM : gateD; }); }
}
function gate(dt) {
  if (course.done) return; if (!course.on) { if (P.speed > 4) course.on = true; else return; } course.t += dt; const g = COURSE[course.i];
  if (Math.hypot(g.x - P.p.x, g.y - P.p.y - 1, g.z - P.p.z) < 11.5) { course.i++; snd.play('gate', 1 + course.i * .05); glow = 1; puff(g.x, g.y, g.z, g.dx, 0, g.dz, 16, '#ff8a3c'); if (course.i === COURSE.length) { course.done = true; const b = store.get('best'); course.rec = !b || course.t < b; if (course.rec) store.set('best', course.t); pop('코스 완주'); } }
}
// 프레임 간격은 들쭉날쭉해서 그대로 쓰면 움직임이 떨린다. 최근 몇 개를 평균 낸다
const hist = [], perf = { L: [], cool: 0, txt: '' }; let pt = 0;
function loop(now) {
  requestAnimationFrame(loop); const raw = last ? (now - last) / 1000 : 1 / 60; last = now; const c = Math.min(raw, .05); if (raw > .12) hist.length = 0; hist.push(c); if (hist.length > 6) hist.shift(); const dt = hist.reduce((a, b) => a + b, 0) / hist.length;
  if (resize) { resize = false; size(); } tick(dt); comp.render(); // 크기는 그리기 직전에 바꾼다
  if (mode !== 'play' && mode !== 'menu' || raw > .25) return; perf.L.push(raw); perf.cool -= raw; if (perf.L.length > 240) perf.L.shift();
  if (perf.L.length >= 40 && perf.cool <= 0) { const s = perf.L.slice(-40).sort((a, b) => a - b), md = s[20]; perf.cool = .7; if (md > 1 / 50 && scale > .5) { scale = Math.max(.5, scale * (md > 1 / 32 ? .72 : .86)); resize = true; perf.cool = 2.5; perf.L.length = 0; } } // 느리면 해상도를 낮춘다. 메뉴에서 미리 맞춰 둔다
  if (S.fps && (pt -= raw) < 0 && perf.L.length > 20) { pt = .5; perfText(); $('pf').textContent = perf.txt; } if (fr % 30 === 0) show('pf', !!S.fps && mode === 'play');
}
function perfText() { const s = [...perf.L].sort((a, b) => a - b), n = s.length; if (!n) return; const g = R.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); perf.gpu ||= x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)).slice(0, 70) : ''; perf.txt = `평균 ${(n / s.reduce((a, b) => a + b, 0)).toFixed(0)}fps, 느린 1% ${(1 / s[Math.floor(n * .99)]).toFixed(0)}fps, 해상도 ${(R.getPixelRatio()).toFixed(2)}배, 물리 ${phys.ok ? phys.items.length + '개' : '꺼짐'}`; }
size(); menu(); document.fonts?.load('900 90px "Noto Sans KR"', '심야약국').catch(() => { }).finally(() => { }); tick(1 / 60);
const DEV = location.hash === '#dev'; if (DEV) { window.__d = { phys, fx, cine, world, thr: () => { thrQ = true; }, fin: () => { finQ = true; }, grab: () => { const e = C.aimE(I); if (C.canGrab(e)) C.grab(e, I); return !!C.g; }, folk, birds, C, D, SV, foes, bigMap, atk: () => { atkQ = true; }, dodge: () => { divQ = true; }, P, I, look, key, tick, S, cam, world, hero, play, startCourse, press, render: () => comp.render(), get mode() { return mode; }, get course() { return course; }, zip: () => { zipQ = true; } }; comp.render(); }
await Promise.race([physReady, new Promise(r => setTimeout(r, 9000))]);
{ const hid = []; scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine) && !o.visible) { hid.push(o); } }); const gr = foes.pool.map(g => g.root); foes.get(foes.drones, 0, foes.mkDrone); foes.car.visible = true; for (const g of foes.pool) g.show(true); for (const o of hid) o.visible = true; const cc = []; for (const s of [world.kit, phys.kit || {}]) for (const k in s) if (!s[k].count) { s[k].count = 1; cc.push(s[k]); } fx.put(0, -50, 0, 1, 1, [0, 0, 0], .1); fx.update(.001);
  try { R.setRenderTarget(comp.readBuffer); await R.compileAsync(scene, cam); } catch { } R.setRenderTarget(null); comp.render(); for (const o of hid) o.visible = false; for (const g of foes.pool) g.show(false); foes.drones[0].visible = foes.car.visible = false; for (const o of cc) o.count = 0; tick(1 / 60); }
window.__ok = true; $('boot').classList.add('x'); setTimeout(() => $('boot').remove(), 900); if (!DEV) requestAnimationFrame(loop);
