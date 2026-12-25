// 흑화: 시민과 차를 베면 악명이 쌓이고, 다 차면 빌런이 된다. 그때부터 영웅들이 막으러 온다
import * as THREE from 'three';
import { P as G, boxesIn, road, hgt, LAND, roofAt } from './city.js';
import { PAL } from './seoul.js';
import { ENDS } from './mission.js';
import { SHADE, ROYAL, SEO } from './champ.js';
import { PW } from './world.js';
import { Palace, TH } from './palace.js';
import { VEH, vehGeo } from './car.js';
import { CHAMP } from './champ.js';
import { Aura } from './aura.js';
import { KingAura } from './kingaura.js';
const hyp = Math.hypot, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const WAVES = [['hong'], ['chung'], ['nok', 'pung'], ['noe'], ['sul', 'hae'], ['geum'], ['taesan'], ['bak']];
const LINE = { hong: '불꽃 같은 검객', chung: '아무도 못 지나가는 방패', nok: '숨은 궁수와 바람의 쌍검', noe: '번개처럼 나타나는 창', sul: '얼음 궁수와 바다의 삼지창', geum: '산처럼 버티는 수행자', taesan: '도시에서 제일 큰 영웅', bak: '하얀 갈고리가 네 앞을 막는다' };
// 등장, 반쯤 다쳤을 때, 쓰러질 때 하는 말
const SAID = {
  hong: ['불났다는 신고보다 네 신고가 더 많더라. 칼 내려놔.', '아직이야. 소방관은 불 앞에서 안 물러나.', '불은 끌 수 있는데... 너는 못 끄겠다.'],
  chung: ['여기 뒤가 하늘병원이야. 한 발짝도 못 지나간다.', '방패는 깨져도 돼. 내가 서 있으면 되니까.', '내 뒤에 환자들이 있어.'],
  nok: ['산에서도 길 잃은 사람은 멀리서 보면 보여. 너처럼.', '바람을 읽어. 숨을 고르고... 지금.', '길 잃은 사람은 많이 봤어.'], pung: ['배달 왔습니다. 받는 사람은 너고, 물건은 이거야.', '느려졌네. 짐이 무거운가 봐?', '나도 너처럼 배달했었는데.'],
  noe: ['까만 밤에 전봇대만 마흔 개 탔다. 너 하나쯤이야.', '아직 전기 안 끊겼어!', '그날 밤 불을 다시 켠 게 나야.'],
  sul: ['다친 사람 명단, 제가 다 적었어요. 당신이 만든 명단이요.', '손이 떨리네요. 당신도 그렇죠?', '괜찮아요. 안 아파요.'], hae: ['한강 물이 요즘 유난히 차다. 식힐 놈이 왔구나.', '물살은 안 멈춘다!', '물에 빠진 놈은 건지는 게 일인데.'],
  geum: ['누구를 지키려고 시작했소?', '대답을 못 하는구려. 그럼 칼이 대신 하겠지.', '그 칼, 무겁지 않소?'],
  taesan: ['잠깐. 그 칼... 어디서 났어.', '한솔이는 그 칼로 줄만 잘랐어! 사람은 한 번도!', '그 칼... 한솔이 거잖아.'],
  bak: ['...내가 말렸어야 했다. 더 일찍.', '두 번 감고 거꾸로. 기억나냐, 한결아.', '네 이름은 끝까지 지켰어.'] };
// 영웅을 이길 때마다 도시가 조금씩 바뀐다
const MID = [
  [['유진', '배달... 너 맞아? 방금 쓰러진 사람, 소방관이었어.'], ['한결', '장난 같던데. 이길 때까지는.']],
  [['유진', '하늘병원 불이 하나 꺼졌어. 네가 처음에 켰던 그 불이야.'], ['순자 사장님', '한결아. 가게로 와라. 얘기 좀 하자.']],
  [['유진', '이제 네 위치는 내가 안 봐.'], ['유진', '...잘 지내, 배달.']],
  [['서이현', '계속해요. 잘하고 있어요.'], ['한결', '당신이 왜 이 주파수에 있어.'], ['서이현', '아무도 안 듣길래요.']],
  [['순자 사장님', '오늘부터 장사 안 한다. 문 앞에 한 봉지 뒀으니 식기 전에 가져가라.']],
  [['제비', '도깨비단도 이제 너 안 쫓아. 무서워서.'], ['한결', '...조용하네.']],
  [['두억시니', '태산은 솔이랑 같이 철탑을 올린 놈이다. 네 손으로 벤 게 누군지 알기나 하냐.']],
  [['한결', '...형?'], ['서이현', '그 사람은 3년 동안 당신 이름을 저한테서 숨겼어요. 이제 숨길 게 없네요.'], ['한결', '이제 돌아갈 데가 없어.']]];
// 차를 반으로 가른다: 삼각형을 z=0에서 잘라 앞뒤로 나누고 잘린 면을 달군 쇠처럼 메운다
function halves(kind) {
  let g = vehGeo(kind); if (g.index) g = g.toNonIndexed(); const A = ['position', 'normal', 'color'].map(k => g.attributes[k].array), n = A[0].length / 9, out = [[[], [], []], [[], [], []]], rim = [];
  const vert = i => A.map(a => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]]), mix = (a, b, t) => a.map((v, k) => v.map((x, j) => x + (b[k][j] - x) * t));
  for (let i = 0; i < n; i++) { const T = [vert(i * 3), vert(i * 3 + 1), vert(i * 3 + 2)]; for (const s of [0, 1]) { const sg = s ? -1 : 1, P = []; for (let j = 0; j < 3; j++) { const a = T[j], b = T[(j + 1) % 3], da = a[0][2] * sg, db = b[0][2] * sg; if (da >= 0) P.push(a); if (da * db < 0) { const m = mix(a, b, da / (da - db)); P.push(m); if (!s) rim.push([m[0][0], m[0][1]]); } } for (let j = 1; j < P.length - 1; j++) for (const v of [P[0], P[j], P[j + 1]]) v.forEach((q, k) => out[s][k].push(...q)); } }
  const bins = Array(40).fill(null); for (const [x, y] of rim) { const a = Math.atan2(y - .8, x), r = hyp(x, y - .8), b = Math.floor((a / 6.2832 + .5) * 40) % 40; if (!bins[b] || bins[b][2] < r) bins[b] = [x, y, r]; } const L = bins.filter(Boolean);
  return out.map((o, s) => { for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; for (const [x, y, k] of [[0, .8, .35], [a[0], a[1], 1], [b[0], b[1], 1]]) { o[0].push(x, y, 0); o[1].push(0, 0, s ? 1 : -1); o[2].push(2.6 * k, .62 * k + .001, .10 * k); } } const q = new THREE.BufferGeometry(); ['position', 'normal', 'color'].forEach((k, i) => q.setAttribute(k, new THREE.Float32BufferAttribute(o[i], 3))); q.translate(0, -.7, s ? 1.05 : -1.05); return q; });
}
export class Dark {
  constructor(o) {
    Object.assign(this, o); this.in = null; this.on = false; this.v = this.SV.inf || 0; this.calm = 0; this.seq = -1; this.wv = this.SV.vw || 0; this.cd = 6; this.away = 0; this.act = 0; this.arena = null; this.chk = null; this.W = []; this.S = []; this.aura = new Aura(this.scene, this.hero); this.ka = new KingAura(this.scene, this.hero); this.pal = new Palace(this.scene);
    const HG = []; this.hg = k => HG[k] ||= halves(k); VEH.forEach((_, k) => setTimeout(() => this.hg(k), 7000 + k * 1500)); this.sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: this.su = { a: { value: 1 }, au: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float a,au;void main(){float s=sin(clamp(v.x,0.,1.)*3.1416),e=1.-v.y;float b=smoothstep(1.,.0,e/max(s,.02));gl_FragColor=vec4(mix(vec3(.45,.08,1.2)*b+vec3(1.6,1.1,2.4)*pow(b,6.),vec3(1.2,.55,.05)*b+vec3(2.4,1.8,.9)*pow(b,6.),au)*a*1.4,1.);}' });
    const n = 28, ps = [], uv = [], ix = []; for (let i = 0; i <= n; i++) { const u = i / n, t = (u - .5) * 2.5; for (const [r, w] of [[1.05, 0], [1.75, 1]]) { ps.push(Math.sin(t) * r, 0, Math.cos(t) * r - .6); uv.push(u, w); } if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } this.sg = new THREE.BufferGeometry(); this.sg.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); this.sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); this.sg.setIndex(ix);
    this.folk.gone = a => { this.burst(a.x, a.gy + .4, a.z, 16, 3, [.35, .3, .5], .4, .9, .8); };
    if (this.SV.dark) { this.fig(); this.set(true); }
  }
  // 영웅이 다 쓰러지면 두 갈래 길이 열린다
  gates() { const y = roofAt(3, 1); this.D.ends = this.on && !this.SV.king && this.wv >= WAVES.length ? [{ x: LAND.bx * G + G / 2, y: LAND.y, z: LAND.bz * G + G / 2, name: '첨탑: 혼자 끝낸다', m: ENDS.alone, c: '#e8ecf4' }, { x: y.x, y: y.y, z: y.z, name: '도깨비단 소굴', m: ENDS.throne, c: '#a040ff' }] : []; }
  ended(m) { this.SV.ve = { ...(this.SV.ve || {}), [m.key]: 1 }; this.save(); }
  // 엔딩 장면에 세울 그림자단과 왕좌
  stage(id) {
    const C = this.C, P = this.P, K = Object.values(id === 'throne' || this.SV.king ? ROYAL : SHADE), put = (i, x, y, z, yaw, st = 'kneel') => { const c = K[i % K.length], e = C.spawn('goon', x, y, z, { x, y, z, x0: x - 9, x1: x + 9, z0: z - 9, z1: z + 9 }); e.hero = c; e.type = c.t; e.shield = false; e.yaw = yaw; e.st = st; e.t = 0; }; C.E.length = 0; for (const a of this.folk.A) if (hyp(a.x - P.p.x, a.z - P.p.z) < 60 || id === 'throne') { a.on = false; a.dead = 0; }
    if (id === 'rise') { const n = 8; for (let i = 0; i < n; i++) { const a = this.hero.yaw + (i - (n - 1) / 2) * .42, r = 3.6 + (i % 2) * 1.5, x = P.p.x + Math.sin(a) * r, z = P.p.z + Math.cos(a) * r; put(i, x, P.p.y, z, a + Math.PI, 'idle'); this.puff(x, P.p.y + .1, z, 0, 1, 0, 2.6, '#a040ff'); C.E[C.E.length - 1].kt = .25 + rnd() * .15 + Math.abs(i - (n - 1) / 2) * .28; } this.snd.play('boom'); }
    if (id === 'throne') { this.pal.k = 0; if (this.SV.king) { this.SV.king = 0; this.set(true); } P.p.x = PAL.x; P.p.y = 0; P.p.z = 672; this.hero.yaw = 0; this.hero.sit = false; this.bk = 0; { const X = LAND.bx * G + G / 2, Z = LAND.bz * G + G / 2 + 17.2, e = C.champ(SEO[0], X, Z, { x: X, z: Z, y: LAND.y, x0: X - 9, x1: X + 9, z0: Z - 9, z1: Z + 9 }); e.p.y = LAND.y; e.v.y = 0; e.land = 0; e.st = 'idle'; e.yaw = -.35; } for (const s of [-1, 1]) for (let r = 0; r < 4; r++) put(r + (s > 0 ? 1 : 0), PAL.x + s * (2.9 + r * .18), TH.y * (.80 - r * .2), TH.z - 6.4 - r * 1.98, s * -.25 - (s > 0 ? 0 : 0), 'idle'); for (const e of C.E) if (e.p.y < 20) { e.wait = 1; e.life = 1; e.yaw = e.p.x > PAL.x ? -1.35 : 1.35; } }
    C.ev.length = 0;
  }
  // 장면 도중에 일어나는 일
  shotIn(k) {
    const P = this.P, C = this.C, h = this.hero; if (k === 'dim') { h.dim = 1; this.snd.play('click'); this.snd.play('power'); return; }
    if (k === 'kneel') { this.kn = 0; this.snd.play('slam'); this.puff(P.p.x, P.p.y + .1, P.p.z, 0, 1, 0, 14, '#a040ff'); }
    if (k === 'coro') { this.co = { t: 0 }; h.sit = false; P.p.x = PAL.x; P.p.y = TH.y + 1.285; P.p.z = TH.z - .72; P.v.x = P.v.z = 0; h.yaw = 0; h.act = 'up'; this.pos.set(P.p.x, P.p.y, P.p.z); h.crownUp(); return; }
    if (k === 'salute') { this.pal.sal = 0; this.pal.sup = 1; this.snd.play('order'); return; } if (k === 'thud') { this.snd.play('stomp'); this.snd.play('clank', .5); this.quake(.5); return; }
    if (k === 'sit' || k === 'crown') { P.p.x = PAL.x; P.p.y = TH.y + .98 * 1.25 + .06; P.p.z = TH.z + .50; P.v.x = P.v.z = 0; h.yaw = Math.PI; h.sit = true; this.pos.set(P.p.x, P.p.y, P.p.z); }
    if (k === 'crown') { this.pal.bow = 0; h.crownBack(); this.SV.king = 1; this.set(true); this.save(); this.flash(2.2); this.quake(1.2); this.snd.play('boom'); this.snd.play('launch'); const y = P.p.y + 1.2; this.burst(P.p.x, y, P.p.z - .4, 90, 9, [2.6, 1.5, .4], .28, 1.1, .4); for (let i = 0; i < 4; i++) this.puff(P.p.x, y - .4 + i * .3, P.p.z - .3, 0, i % 2, i % 2 ? 0 : -1, 5 + i * 4, '#ffc14a'); }
    if (k === 'snap') { this.bk = 1; this.quake(.6); this.snd.play('click'); this.snd.play('power'); this.fx.flash(P.p.x - .4, P.p.y + 1.15, P.p.z - .75, .9, [3, 2, .7]); }
  }
  unstage(id, cut) { this.co = null; this.pal.sup = 0; this.pal.sal = null; if (this.hero.crownBack) this.hero.crownBack(); if (this.bk) { this.bk = 0; PW.uBk.value.w = 0; } if (id === 'throne' && !this.SV.king && this.on) { this.SV.king = 1; this.set(true); } this.C.E.length = 0; this.hero.sit = false; if (id === 'throne' && !cut && hyp(this.P.p.x - PAL.x, this.P.p.z - TH.z) < 6) { this.P.reset(PAL.x, 0, 712, Math.PI); } }
  // 겉모습과 화면 색을 바꾼다
  set(v) { this.hero.dim = 0; this.on = v; this.SV.dark = v ? 1 : 0; this.D.evil = v; this.folk.evil = v; this.D.sides = []; const m = v ? this.SV.king ? 2 : 1 : 0; this.hero.paintDark(m); this.fx.accent(m); this.look(m); this.aura.gold(m === 2); this.sm.uniforms.au.value = m === 2 ? 1 : 0; this.C.pow2 = m === 2 ? 5.5 : v ? 1.35 : 1; this.C.armor = m === 2 ? .15 : 1; if (m === 2) this.wv = this.SV.vw = WAVES.length; if (this.applySet) this.applySet(); this.gates(); document.documentElement.style.setProperty('--foc', m === 2 ? '#d98f22' : m ? '#8d5cf0' : '#58b8ff'); }
  crime(n, kind) {
    this.heat?.report(kind === 'car' ? 'wreck' : 'slice'); this.calm = 0; this.act = 1; if (this.on) { this.SV.kill = (this.SV.kill || 0) + 1; return; } if (this.D.main < 1) return; const a = this.v; this.v = Math.min(this.fall ? this.fall.cap : 100, a + n); this.SV.inf = this.v;
    if (a < 1 && this.v >= 1) this.pop(kind === 'car' ? '악명이 오르기 시작했어' : '시민이 쓰러졌어. 악명이 올라'); if (this.v >= 100 && this.seq < 0) this.begin();
  }
  // 변하기 직전: 구해 준 아이가 겁을 먹는다. 장면이 끝나거나 넘기면 변신
  begin() { if (this.pre) return; this.pre = 1; this.D.quit(); this.C.clear(); this.P.inv = 4; this.save(); this.D.start({ name: '', sub: '', night: 1, xp: 0, steps: [{ scene: 'fear' }] }, 6); }
  turn() { const P = this.P; this.pre = 0; this.seq = 0; this.fi = -1; this.D.quit(); this.C.clear(); P.inv = 4; this.snd.play('power'); this.cam(2.6); this.save(); }
  // 영웅마다 다른 특기. 쓰기 직전에 느낌표가 뜬다
  skills(dt) {
    const C = this.C, p = this.P.p; for (const e of C.E) { if (!e.hero || e.dead || e.land || !e.hero.sk) continue; const A = e.arena, c = new THREE.Color(e.hero.ac), col = [c.r * 2, c.g * 2, c.b * 2]; e.sk = (e.sk ?? 3 + rnd() * 2) - dt; const dx = p.x - e.p.x, dz = p.z - e.p.z, d = hyp(dx, dz) || 1;
      if (!e.sad && e.hp < e.max * .5) { e.sad = 1; const k = Object.keys(CHAMP).find(q => CHAMP[q] === e.hero); if (SAID[k]) this.talk([[e.hero.name, SAID[k][1]]]); }
      if (e.vol > 0) { e.volT -= dt; if (e.volT <= 0) { e.volT = .13; e.vol--; const a = Math.atan2(dx, dz) + (e.vol - 1.5) * .22; C.shots.push({ x: e.p.x, y: e.p.y + 1.5, z: e.p.z, vx: Math.sin(a) * 22, vy: 3, vz: Math.cos(a) * 22, t: 0, c: e.hero.ac }); this.snd.play('orb'); } }
      if (e.sk > 0 || e.st !== 'move' || C.act > 0 || Math.abs(p.y - e.p.y) > 3) continue; C.act++; const k = e.hero.sk, low = e.hp < e.max * .5; e.sk = (low ? 3.4 : 5) + rnd() * 2;
      if (k === 'dash' && d > 3) { C.set(e, 'aimr'); C.emit('warn', e); }
      else if (k === 'ring' && d < 15) { C.set(e, 'crouch'); C.emit('warn', e); }
      else if (k === 'volley' && d > 4) { e.vol = low ? 6 : 4; e.volT = .35; }
      else if (k === 'blink') { this.zap(e, col); const yaw = this.hero.yaw + (rnd() < .5 ? 2.4 : -2.4), r = 2.3; e.p.x = clamp(p.x + Math.sin(yaw) * r, A.x0 + 1, A.x1 - 1); e.p.z = clamp(p.z + Math.cos(yaw) * r, A.z0 + 1, A.z1 - 1); e.yaw = Math.atan2(p.x - e.p.x, p.z - e.p.z); this.zap(e, col); C.set(e, 'wind'); e.left = low ? 2 : 1; C.emit('warn', e); this.snd.play('launch'); } }
  }
  zap(e, c) { this.fx.flash(e.p.x, e.p.y + 1.1, e.p.z, 2.2, c); this.burst(e.p.x, e.p.y + 1, e.p.z, 22, 9, c, .4, .4); this.puff(e.p.x, e.p.y + 1, e.p.z, 0, 1, 0, 2.4, e.hero.ac); }
  fig() { for (const k in CHAMP) this.foes.champ(CHAMP[k]); } // 첫 등장 때 안 끊기게 미리 만든다
  revert() { this.C.clear(); this.C.revive(); this.v = 0; this.wv = 0; this.SV.inf = 0; this.SV.vw = 0; this.SV.kill = 0; this.SV.king = 0; this.SV.fall = 0; this.arena = null; this.seq = -1; this.set(false); this.save(); }
  // 칼을 휘두른 순간
  slice(s) {
    const P = this.P, p = P.p, big = !!s.m.big, all = !!s.m.sp, r = (big ? 3.5 : 3.0); let n = this.folk.hit(p.x, p.y, p.z, r, s.yaw, all ? -1 : .25, big ? 1.4 : 1, 1);
    if (n) { this.blood(this.folk.fell, n); for (let i = 0; i < n; i++) this.crime(1, 'man'); }
    this.cars(p.x, p.y, p.z, r + .4, s.yaw, all ? -1 : .3); if (this.on && (big || this.SV.king)) this.wave(s.yaw); if (this.SV.king && big) this.shock();
  }
  blood(a, n) { // 칼이 지나간 자리에서 피가 살짝 튄다. 설정에서 끄면 빛만 남는다
    this.snd.play('cut', 1); this.fx.cut(a.x, a.gy + 1.15, a.z, 2.6, Math.atan(a.tw || .5)); const L = (this.folk.fells || []).splice(0); if (!this.S0.gore) { this.burst(a.x, a.gy + 1.2, a.z, 10, 8, this.on ? this.SV.king ? [2.2, 1.3, .3] : [1.4, .5, 2.4] : [2, 1.7, 1], .35, .35); return; }
    for (const q of L.slice(0, 6)) { this.burst(q.x, q.gy + 1.1, q.z, 16, 5.5, [.75, .012, .015], .26, .55, .35); for (let i = 0; i < 7; i++) { const u = rnd() * 6.28, v = 1.2 + rnd() * 2.2; this.fx.put(q.x, q.gy + 1.08, q.z, .10, .34 + rnd() * .22, [.20, .004, .006], .38 + rnd() * .22, Math.cos(u) * v + q.px * .5, 1.1 + rnd() * 1.6, Math.sin(u) * v + q.pz * .5, 0, .8); } }
  }
  cars(x, y, z, r, yaw, cone) {
    for (const m of [...this.world.mov]) { if (m.t !== 'car' && m.t !== 'park' && m.t !== 'bus') continue; const dx = m.x - x, dz = m.z - z, ox = Math.max(0, Math.abs(dx) - m.a), oz = Math.max(0, Math.abs(dz) - m.b), d = hyp(ox, oz); if (d > r || y > m.y1 + 1.8 || y < -1) continue; const l = hyp(dx, dz) || 1; if (cone > -1 && d > .5 && (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / l < cone) continue;
      if (m.t === 'bus') { this.snd.play('clank', 1); this.burst(x + dx / l * 1.5, y + 1.2, z + dz / l * 1.5, 16, 10, [2.4, 1.8, .9], .35, .35); continue; } this.wreck(m, yaw); this.crime(.7, 'car'); }
  }
  wreck(m, yaw) {
    const w = this.world, T = w.T0, inst = m.t === 'car' ? w.car : w.park, col = new THREE.Color(); inst.getColorAt(m.i, col); if (col.r > 2) col.r -= 4; const ry = m.t === 'car' ? Math.atan2(m.vx, m.vz) : m.a > m.b ? Math.PI / 2 : 0; if (m.t === 'car') w.cars[m.i].gone = T + 40; else { w.broke.add(m.kk || Math.round(m.x * 4) + ',' + Math.round(m.z * 4)); w.pk = w.pk.filter(q => q !== m); w.put(w.park, m.i, m.x, -60, m.z, 1, 1, 1); w.park.instanceMatrix.needsUpdate = true; } w.mov = w.mov.filter(q => q !== m);
    const s = Math.sin(yaw), c = Math.cos(yaw), fx = Math.sin(ry), fz = Math.cos(ry); this.snd.play('clank', 1); this.snd.play('cut', 1); this.fx.cut(m.x, 1.1, m.z, 6, 1.4); this.burst(m.x, 1, m.z, 40, 14, [3, 1.8, .6], .5, .5, .4); this.hitstop(.06); this.quake(.6);
    this.hg(m.k || 0).forEach((g, i) => { const q = this.W.length < 10 ? { o: new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .4, side: THREE.DoubleSide })) } : this.W.shift(); if (!q.o.parent) { q.o.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'if(max(vColor.r,max(vColor.g,vColor.b))>1.)outgoingLight=vColor.rgb;\n#include <opaque_fragment>'); }; this.scene.add(q.o); } q.o.geometry = g; q.o.visible = true; q.o.scale.setScalar(1); q.o.material.color.copy(col); const k = i ? -1 : 1, up = 7 + rnd() * 3; q.o.position.set(m.x + fx * 1.05 * k, .75, m.z + fz * 1.05 * k); q.o.rotation.set(0, ry, 0); q.v = new THREE.Vector3(m.vx * .45 + s * 7 + fx * 4 * k, up, m.vz * .45 + c * 7 + fz * 4 * k); q.w = new THREE.Vector3((rnd() - .5) * 5 + k * 3, (rnd() - .5) * 5, (rnd() - .5) * 7); q.t = 0; q.dn = 0; q.boom = i === 0; q.fz = rnd(); this.W.push(q); });
  }
  boom(x, z) { const ph = this.phys; ph.ev.push(['boom', x, .5, z]); if (ph.ok) { ph.impulse(x, .5, z, 7.5, 14, .55); for (let i = 0; i < 6; i++) ph.add('scrap', x + rnd() - .5, .8, z + rnd() - .5, { x: (rnd() - .5) * 16, y: 6 + rnd() * 8, z: (rnd() - .5) * 16 }, { x: rnd() * 20, y: rnd() * 20, z: rnd() * 20 }); } for (const e of this.C.E) if (!e.dead && e.type !== 'drone') { const dx = e.p.x - x, dz = e.p.z - z, d = hyp(dx, dz); if (d < 5 && e.p.y < 3) this.C.hurtE(e, 3, dx, dz, 10, 7, true); } const n = this.folk.hit(x, 0, z, 4.2, 0, 1, 1.5); this.folk.fells = []; for (let i = 0; i < n; i++) this.crime(1, 'man'); }
  // 왕의 큰 베기: 땅에서 금빛 기둥이 솟고 주변이 날아간다
  shock() { const p = this.P.p; for (let i = 0; i < 3; i++) this.puff(p.x, p.y + .1 + i * .2, p.z, 0, 1, 0, 9 + i * 7, '#ffc14a'); this.burst(p.x, p.y + .4, p.z, 50, 20, [2.2, 1.3, .35], .4, .6, .4); this.snd.play('slam'); this.quake(.9); for (const e of [...this.C.E]) if (!e.dead) { const dx = e.p.x - p.x, dz = e.p.z - p.z, d = hyp(dx, dz); if (d < 8 && Math.abs(e.p.y - p.y) < 4) this.C.hurtE(e, 1.6 * this.C.pow, dx || .1, dz, 13, 9, true); } if (this.phys.ok) this.phys.impulse(p.x, p.y, p.z, 9, 16, .7); }
  // 보라색 검기
  wave(yaw) { const p = this.P.p, q = this.S.find(s => s.t > .75) || (() => { const o = new THREE.Mesh(this.sg, this.sm.clone()); o.frustumCulled = false; o.renderOrder = 12; this.scene.add(o); const s = { o }; this.S.push(s); return s; })(); q.t = 0; q.x = p.x; q.y = p.y + 1.05; q.z = p.z; q.yaw = yaw; q.hit = new Set(); q.o.visible = true; q.o.rotation.set(0, yaw, (rnd() - .5) * .7, 'YXZ'); this.snd.play('launch'); this.quake(.3); }
  // 싸울 자리: 넓은 옥상이면 그 옥상, 길이면 길을 따라 길게
  place() {
    const p = this.P.p; if (p.y < 1.5 && hgt(p.x, p.z) < .3) { const ix = Math.round(p.x / G), iz = Math.round(p.z / G), dx = Math.abs(p.x - ix * G), dz = Math.abs(p.z - iz * G), y = 0; if (dx < 11 && road(0, ix, Math.floor(p.z / G)) === 1) return { x: ix * G, z: p.z, y, x0: ix * G - 10.6, x1: ix * G + 10.6, z0: p.z - 24, z1: p.z + 24 }; if (dz < 11 && road(1, iz, Math.floor(p.x / G)) === 1) return { x: p.x, z: iz * G, y, x0: p.x - 24, x1: p.x + 24, z0: iz * G - 10.6, z1: iz * G + 10.6 }; const big = boxesIn(p.x - 9, p.z - 9, p.x + 9, p.z + 9).some(o => o.y1 > 2 && o.y0 < 2 && (o.x1 - o.x0 > 5 || o.z1 - o.z0 > 5)); return big ? null : { x: p.x, z: p.z, y, x0: p.x - 9, x1: p.x + 9, z0: p.z - 9, z1: p.z + 9 }; }
    let b = null; for (const o of boxesIn(p.x - .3, p.z - .3, p.x + .3, p.z + .3)) if (Math.abs(o.y1 - p.y) < 1.4 && o.x1 - o.x0 > 13 && o.z1 - o.z0 > 13 && (!b || o.y1 > b.y1)) b = o; return b && { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, y: b.y1, x0: b.x0 + 1.2, x1: b.x1 - 1.2, z0: b.z0 + 1.2, z1: b.z1 - 1.2 };
  }
  spot(A, i, n) { const p = this.P.p, a = Math.atan2(A.x - p.x, A.z - p.z) + (i - (n - 1) / 2) * 1.5 + (rnd() - .5) * .4, r = 7.5; return [clamp(p.x + Math.sin(a) * r, A.x0 + 1, A.x1 - 1), clamp(p.z + Math.cos(a) * r, A.z0 + 1, A.z1 - 1)]; }
  come(A) { const L = WAVES[this.wv]; this.arena = A; this.chk = { ...this.P.p }; L.forEach((k, i) => { const [x, z] = this.spot(A, i, L.length); this.C.champ(CHAMP[k], x, z, A); }); const C = this.C, c = CHAMP[L[0]]; this.banner(L.map(k => CHAMP[k].name).join(', '), LINE[L[0]], `영웅 ${this.wv + 1} / ${WAVES.length}`); this.snd.play('warn'); this.in = { t: 0, L: C.E.filter(e => e.hero && !e.dead), k: L }; this.P.inv = 3.4; for (const e of this.in.L) { e.cd = 4; e.sk = 5; } this.talk([[c.name, SAID[L[0]][0]], ...(L[1] ? [[CHAMP[L[1]].name, SAID[L[1]][0]]] : [])]); }
  // 등장 카메라: 내려오는 영웅을 아래에서 올려다본다
  shot(cam, dt) { const q = this.in; if (!q) return false; if (!q.t) document.body.classList.add('sc'); q.t += dt; const e = q.L[q.L.length > 1 && q.t > 1.5 ? 1 : 0]; if (!e || e.dead || q.t > (q.L.length > 1 ? 3 : 2.5)) { this.in = null; document.body.classList.remove('sc'); return false; } const u = q.t % 1.5, a = e.yaw + .5 - u * .16, r = 3.3 - u * .3; let x = e.p.x + Math.sin(a) * r, z = e.p.z + Math.cos(a) * r; cam.position.set(x, e.arena.y + .55, z); cam.lookAt(e.p.x, e.p.y + 1.35, e.p.z); cam.fov = 52; cam.updateProjectionMatrix(); return true; }
  retry() { if (this.SV.king && this.kd) return this.kd.retry(); this.C.clear(); this.C.revive(); this.cd = 2.5; this.arena = null; return this.chk || { ...this.P.p }; }
  get text() { if (!this.on) return null; if (this.SV.king) return this.rg && (this.rg.ride || this.rg.tz) ? this.rg.text : this.kd && this.kd.raid ? ['토벌대 물리치기', `${this.kd.raid.w + 1} / 3 · 남은 적 ${this.C.E.filter(e => !e.dead).length}`] : this.rg ? this.rg.text : ['그림자 왕', 'G를 눌러 병사들에게 명령하기']; const n = this.C.E.filter(e => !e.dead && e.hero); return n.length ? ['영웅을 쓰러뜨리기', n.map(e => e.hero.name).join(', ')] : this.wv < WAVES.length ? ['영웅이 오고 있어', '옥상이나 길 위에 서 있으면 온다'] : ['마지막 선택', (this.SV.ve ? '다른 쪽 결말도 볼 수 있어. ' : '') + '첨탑으로 가거나, 도깨비단 소굴을 쳐']; }

  update(dt, T, play, vis) {
    if (this.pre && !this.D.cur) this.turn();
    this.pal.update(dt, T, this.on && this.SV.king, this.camera.position, this.D.cur && this.D.cur.sc && this.D.cur.sc.id === 'throne'); const P = this.P, p = P.p, C = this.C, w = this.world; w.T0 = T; const pos = this.pos;
    if (this.kn !== undefined && this.kn >= 0) { this.kn += dt; for (const e of C.E) if (e.kt && this.kn > e.kt) { e.kt = 0; e.st = 'kneel'; e.t = 0; this.puff(e.p.x, e.p.y + .08, e.p.z, 0, 1, 0, 1.6, this.SV.king ? '#ffb52e' : '#a040ff'); this.snd.play('stomp'); } if (this.kn > 4) this.kn = -1; }
    if (this.co) { // 대관식: 왕좌를 올려다보다가 돌아서고, 앉고, 왕관이 내려온다
      const q = this.co, h = this.hero, P = this.P, sm = (a, b) => { const x = clamp((q.t - a) / (b - a), 0, 1); return x * x * x * (x * (6 * x - 15) + 10); }; q.t += dt; const T = q.t; h.yaw = Math.PI * sm(.9, 2.1); P.p.z = TH.z - .72 + 1.22 * sm(2.15, 3.15); P.p.y = TH.y + 1.285 + .035 * Math.sin(3.1416 * sm(.9, 1.5)) + .03 * Math.sin(3.1416 * sm(1.5, 2.1)); this.pos.set(P.p.x, P.p.y, P.p.z);
      if (T < 2.1 && T > .9) h.act = 'turn'; else if (T >= 2.1 && T < 3.0) h.act = 'sitdn'; else if (T >= 3.0 && T < 4.1) { h.act = 'situp'; if (!h.sit && T > 3.1) { h.sit = true; this.snd.play('stomp'); this.quake(.35); } } if (!q.a && T > 1.35) { q.a = 1; this.snd.play('flick'); }
      h.crownAt(sm(4.0, 6.1), T); if (T > 6.1) { this.co = null; this.shotIn('crown'); h.act = 'sitbow'; } }
    for (const e of C.E) if (e.wait && P.p.z > e.p.z - 2.2) { e.wait = 0; e.st = 'kneel'; e.t = 0; e.slow = 1; }
    if (this.bk) { this.bk += dt * (90 + this.bk * .9); PW.uBk.value.set(PAL.x, 741, this.bk, 1); }
    if (this.seq >= 0) { // 변신
      this.seq += dt; const s = this.seq; { const K = Object.values(CHAMP), i = Math.floor(s / .28); if (i > (this.fi ?? -1) && i < K.length) { this.fi = i; this.foes.champ(K[i]); } } P.v.x *= .8; P.v.z *= .8; P.inv = Math.max(P.inv, .5); if (rnd() < .8) { const a = rnd() * 6.28, r = 2.5 + rnd() * 2; this.fx.put(p.x + Math.sin(a) * r, p.y + rnd() * 2.4, p.z + Math.cos(a) * r, .5, .1, [.5, .1, 1.3], .35, -Math.sin(a) * r * 3, 0, -Math.cos(a) * r * 3, 1, .9); } this.quake(.15 + s * .15);
      if (s > 1.25 && !this.on) { this.set(true); this.act = 1; this.wv = this.SV.vw = 0; this.cd = 7; this.snd.play('boom'); this.snd.play('launch'); this.slow(.8); this.quake(1.3); this.flash(1.6); for (let i = 0; i < 3; i++) this.puff(p.x, p.y + .1 + i * .7, p.z, 0, 1, 0, 9 + i * 5, '#b04dff'); this.burst(p.x, p.y + 1, p.z, 90, 22, [.7, .2, 1.6], .45, .9, .5); if (this.phys.ok) this.phys.impulse(p.x, p.y, p.z, 11, 20, .8); this.folk.hit(-9999, 0, 0, 0, 0, 1); for (const a of this.folk.A) if (a.on && !a.pin && !a.dead) { a.run = 6; a.stay = 0; a.ra = Math.atan2(a.x - p.x, a.z - p.z); } this.banner('흑화', '이제 영웅들이 너를 막으러 온다', '빌런'); this.save(); }
      if (s > 2.6) this.seq = -1;
    }
    if (play) {
      if (!this.on) { this.calm += dt; if (this.calm > 40 && this.v > 0 && this.seq < 0) { this.v = Math.max(0, this.v - dt * .12); this.SV.inf = this.v; } }
      else if (this.seq < 0 && !this.D.cur && !this.busy()) {
        this.skills(dt); const L = C.E.filter(e => e.hero), al = L.filter(e => !e.dead);
        if (this.arena && !al.length && !C.dead) { this.arena = null; this.talk([...WAVES[this.wv].map(k => [CHAMP[k].name, SAID[k][2]]), ...MID[this.wv]]); this.wv++; this.SV.vw = this.wv; this.gates(); this.cd = 14; this.slow(1); this.banner(this.wv >= WAVES.length ? '막을 사람이 없다' : '영웅 처치', this.wv >= WAVES.length ? '이제 어디로 갈지 네가 정해' : '다음 영웅이 소식을 듣고 온다', '빌런'); this.snd.play('win'); this.xp(160 + this.wv * 40); this.save(); }
        else if (!this.arena && !this.SV.king && this.wv < WAVES.length && !C.dead) { if ((this.cd -= dt) < 0 && (P.st === 'ground' || P.st === 'atk')) { const A = this.place(); if (A) this.come(A); else this.cd = .5; } }
        else if (al.length && this.arena && !C.dead) { const A = this.arena, out = p.x < A.x0 - 5 || p.x > A.x1 + 5 || p.z < A.z0 - 5 || p.z > A.z1 + 5 || Math.abs(p.y - A.y) > 7; this.away = out ? this.away + dt : 0; if (this.away > 2.2 && (P.st === 'ground' || P.st === 'atk')) { const B = this.place(); if (B) { this.away = 0; this.arena = B; al.forEach((e, i) => { const [x, z] = this.spot(B, i, al.length); e.arena = B; e.p.x = x; e.p.z = z; e.p.y = B.y + 17; e.v.x = e.v.z = 0; e.v.y = -4; e.lx = e.lz = 0; e.hj = null; e.land = 1; C.set(e, 'leap'); }); this.pop('영웅이 쫓아왔어'); } } }
      }
    }
    for (const q of this.W) if (q.o.visible) { q.t += dt; const o = q.o; if (!q.dn) { q.v.y -= 20 * dt; o.position.addScaledVector(q.v, dt); o.rotation.x += q.w.x * dt; o.rotation.y += q.w.y * dt; o.rotation.z += q.w.z * dt; if (o.position.y < .55 && q.v.y < 0) { o.position.y = .55; if (q.v.y < -7) { q.v.y *= -.28; q.v.x *= .55; q.v.z *= .55; q.w.multiplyScalar(.5); this.snd.play('clank', .8); if (q.boom) { q.boom = false; this.boom(o.position.x, o.position.z); o.material.color.multiplyScalar(.12); } } else { q.dn = 1; o.material.color.multiplyScalar(.35); } } } else { if (q.t < 7 && rnd() < dt * 9) this.fx.put(o.position.x + rnd() - .5, 1, o.position.z + rnd() - .5, .7, 2, [.05, .045, .05], 1.3, 0, 2.2, 0, 0, .5); if (q.t < 5 && rnd() < dt * 12) this.burst(o.position.x, .9, o.position.z, 1, 3, [2.4, 1, .25], .5, .6, 1); if (q.t > 11) { const k = 1 - (q.t - 11); if (k <= .02) o.visible = false; else o.scale.setScalar(k); } } }
    for (const s of this.S) if (s.t < .75) { s.t += dt; const v = 36 * dt; s.x += Math.sin(s.yaw) * v; s.z += Math.cos(s.yaw) * v; s.o.position.set(s.x, s.y, s.z); s.o.scale.setScalar(1.1 + s.t * 1.5); s.o.material.uniforms.a.value = clamp((.75 - s.t) * 4, 0, 1); if (s.t >= .75) s.o.visible = false; const r = 2 + s.t * 1.6; const n = this.folk.hit(s.x, s.y - 1, s.z, r, 0, 1, 1.4, 1); if (n) { this.blood(this.folk.fell, n); for (let i = 0; i < n; i++) this.crime(1, 'man'); } this.cars(s.x, s.y - 1, s.z, r * .7, s.yaw, -1); for (const e of C.E) if (!e.dead && !s.hit.has(e) && hyp(e.p.x - s.x, e.p.y + 1 - s.y, e.p.z - s.z) < r) { s.hit.add(e); C.hurtE(e, 2.4 * C.pow, Math.sin(s.yaw), Math.cos(s.yaw), 9, 5, true); } if (rnd() < .7) this.fx.put(s.x + (rnd() - .5) * 2, s.y, s.z + (rnd() - .5) * 2, .5, .1, this.SV.king ? [1.5, .8, .14] : [.6, .15, 1.5], .3, 0, 0, 0, 1, .8); }
    this.act *= Math.exp(-dt * 2.2); const fight = P.st === 'strike' || P.st === 'atk' || P.st === 'duo' || P.sl ? .75 : 0, ch = this.seq >= 0 && !this.on ? Math.min(.8, this.seq * .6) : 0; if (this.on && play && rnd() < dt * (this.SV.king ? 9 : 26)) { const a = rnd() * 6.28, r = .3 + rnd() * .5; this.fx.put(pos.x + Math.cos(a) * r, pos.y + rnd() * 1.2, pos.z + Math.sin(a) * r, .10 + rnd() * (this.SV.king ? .03 : .10), .03, this.SV.king && rnd() < .35 ? [.22, .11, .02] : rnd() < .35 && !this.SV.king ? [.05, .02, .08] : this.SV.king ? [1.7, .95, .2] : [.9, .3, 1.9], .6 + rnd() * .5, P.v.x * .5, 1.8 + rnd() * 2.4, P.v.z * .5, 1, .9); }
    this.aura.update(dt, T, this.on ? this.hero.sit ? .5 : this.D.cur && this.D.cur.sc ? .42 : 1 : ch, clamp(Math.max(this.act, fight, this.seq >= 0 ? 1 : 0), 0, 1), P, pos, this.camera, vis, P.st === 'ground' || P.st === 'atk' || P.st === 'duo' ? pos.y : null);
    { const sc = this.D.cur && this.D.cur.sc; this.ka.update(dt, T, this.on && this.SV.king && !this.hero.fly ? sc ? .0 : 1 : 0, clamp(Math.max(this.act, fight), 0, 1), P, pos, this.camera, vis, P.st === 'ground' || P.st === 'atk' || P.st === 'duo' ? pos.y : null, this.hero.sit, this.puff, this.kd && this.kd.gt > 0); this.aura.G = this.ka.sh; }
  }
}
