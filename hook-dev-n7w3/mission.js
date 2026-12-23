// 미션 진행: 스토리 6개 + 거리 사건. 화면과 무관하다.
import { P as G, roofAt, LAND, RAIL, zone } from './city.js';
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = Math.random;
export const MAIN = [
  { name: '첫 무전', at: [0, 0], xp: 150, sub: '끊긴 중계기 세 곳을 살린다', steps: [
    { say: ['유진', '들려? 나 관제 유진. 도시 중계기 세 개가 꺼졌어. 네가 제일 빨라.'], go: [[-1, 1], [0, 2], [-1, 3]], label: '중계기 켜기' },
    { say: ['유진', '잠깐, 거기 누가 있어. 새 부리 가면... 까마귀단이야. 제압해!'], fight: [-1, 3], waves: [['goon', 'goon'], ['goon', 'goon', 'goon']], label: '까마귀단 제압' }] },
  { name: '옥상 창고', at: [0, 2], xp: 200, sub: '훔친 부품이 쌓인 옥상을 친다', steps: [
    { say: ['유진', '중계기 부품을 뜯어다 옥상에 쌓아놨네. 다시 가져오자.'], go: [[1, 2]], label: '옥상 창고로' },
    { say: ['까마귀단', '갈고리다! 떨어뜨려!'], fight: [1, 2], waves: [['goon', 'goon', 'goon'], ['goon', 'goon', 'gun', 'gun'], ['shield', 'goon', 'fast'], ['heavy', 'goon', 'shield']], label: '창고 지키는 놈들 제압' }] },
  { name: '도주 차량', at: [1, 1], xp: 220, sub: '부품을 싣고 튄 차를 세운다', steps: [
    { say: ['유진', '빨간 불 켠 검은 차! 부품을 싣고 도망가. 가까이 가서 지붕에 올라타.'], chase: [0, 2], label: '도주 차량 세우기' }] },
  { name: '하늘의 눈', at: [-1, 3], xp: 260, sub: '도시를 훔쳐보는 드론을 떨군다', steps: [
    { say: ['유진', '드론이 네 길을 다 찍고 있었어. 공중에서 당겨차면 한 방이야.'], drones: [0, 3], n: 6, label: '드론 격추' },
    { say: ['유진', '조종 신호는 저 옥상. 덩치 큰 놈 조심해. 휘두르고 나면 빈틈이 생겨.'], fight: [-1, 4], waves: [['fast', 'fast', 'goon'], ['heavy', 'shield', 'gun', 'goon']], label: '조종실 제압' }] },
  { name: '세 개의 폭탄', at: [1, 3], xp: 300, sub: '멈추지 말고 세 곳을 돈다', steps: [
    { say: ['큰부리', '갈고리, 도시가 까매지는 걸 구경해라. 폭탄은 세 개다.'], go: [[2, 3], [1, 4], [-1, 5]], time: 80, bomb: 1, label: '폭탄 해체' },
    { say: ['유진', '다 껐어! 근데 마지막 옥상에 놈들이 남았어.'], fight: [-1, 5], waves: [['shield', 'shield', 'goon', 'gun'], ['heavy', 'heavy', 'fast', 'gun']], label: '남은 놈들 제압' }] },
  { name: '큰부리', at: [0, 4], xp: 500, sub: '까마귀 첨탑 꼭대기', steps: [
    { say: ['유진', '첨탑 꼭대기야. 벽에 갈고리를 걸고 계속 당겨 올라가.'], go: [['land']], label: '첨탑 꼭대기로' },
    { say: ['큰부리', '여기까지 온 건 칭찬해주지. 내려가는 건 한 번에 도와주마.'], fight: ['land'], waves: [['boss']], label: '큰부리 쓰러뜨리기' }] }
];
const SIDE = { fight: ['옥상 난투', '까마귀단이 옥상을 차지했어.'], chase: ['난폭 운전', '도심에서 차 한 대가 폭주 중이야.'], drones: ['감시 드론', '불법 드론이 떼로 떴어.'], rush: ['시민의 부탁', '할머니 약을 두고 왔대. 시간 안에 가져다줘.'] };
const cell = c => c[0] === 'land' ? { x: LAND.bx * G + G / 2, y: LAND.y, z: LAND.bz * G + G / 2, x0: LAND.bx * G + 28.4, x1: (LAND.bx + 1) * G - 28.4, z0: LAND.bz * G + 28.4, z1: (LAND.bz + 1) * G - 28.4 } : roofAt(c[0], c[1]);

export class Director {
  constructor(P, C) { this.P = P; this.C = C; this.ev = []; this.main = 0; this.cur = null; this.sides = []; this.car = null; this.sideT = 4; this.done = 0; this.way = null; }
  emit(...a) { this.ev.push(a); }
  get giver() { return this.main < MAIN.length ? { ...cell(MAIN[this.main].at), name: MAIN[this.main].name } : null; }
  // 지금 가야 할 곳들
  get goals() {
    const c = this.cur; if (!c) return [];
    if (c.pts) return c.pts.filter(q => !q.ok); if (this.car) return [{ x: this.car.p.x, y: this.car.p.y, z: this.car.p.z, car: 1 }]; if (c.arena && hyp(c.arena.x - this.P.p.x, c.arena.z - this.P.p.z) > 30) return [c.arena]; if (c.sky) { const e = this.C.E.find(e => !e.dead); return e ? [e.p] : []; } return [];
  }
  start(m, side) { this.C.clear(); this.C.revive(); this.car = null; this.cur = { m, side, i: -1, t: 0 }; this.from = { ...this.P.p }; this.emit('start', m, side); this.next(); }
  next() {
    const c = this.cur; c.i++; const s = c.s = c.m.steps[c.i]; c.pts = c.arena = c.sky = c.left = null; c.wave = 0; this.C.clear(); this.car = null;
    if (!s) { const m = c.m; this.cur = null; this.done++; if (!c.side) this.main++; else this.sides = this.sides.filter(q => q.m !== m); this.emit('win', m, c.side); return; }
    c.chk = { x: this.P.p.x, y: this.P.p.y, z: this.P.p.z }; this.setup(s); if (s.say) this.emit('say', ...s.say); this.emit('step', s);
  }
  setup(s) {
    const c = this.cur;
    if (s.go) { c.pts = s.go.map(q => { const r = cell(q); return { ...r, ok: 0, hold: 0 }; }); if (s.time) c.left = s.time; }
    if (s.fight) { c.arena = cell(s.fight); c.wave = 0; this.wave(); }
    if (s.drones) { const x = s.drones[0] * G, z = s.drones[1] * G; c.sky = { x, y: 46, z }; for (let i = 0; i < s.n; i++) { const e = this.C.spawn('drone', x, 46, z); e.home = { x: x, y: 38 + (i % 3) * 8, z: z + (i % 2 ? 46 : -46) * (i > 1 ? 1 : 0), r: 6.5 }; e.seed = i * 1.05; e.p = { x: e.home.x + Math.cos(e.seed) * 6, y: e.home.y, z: e.home.z + Math.sin(e.seed) * 6 }; e.w = 0; e.cd = 3 + i; } }
    if (s.chase) this.car = this.makeCar(s.chase);
  }
  wave() {
    const c = this.cur, A = c.arena, L = c.s.waves[c.wave], n = L.length; L.forEach((t, i) => { const a = i / n * 6.283 + .6, R = Math.min(A.x1 - A.x0, A.z1 - A.z0) * .3; this.C.spawn(t, clamp(A.x + Math.cos(a) * (n > 1 ? R : 4), A.x0 + 1, A.x1 - 1), A.y, clamp(A.z + Math.sin(a) * (n > 1 ? R : 4), A.z0 + 1, A.z1 - 1), A); });
    if (c.wave > 0) this.emit('wave', c.wave + 1);
  }
  retry() { const c = this.cur, old = this.C.E.find(e => e.type === 'boss' && !e.dead); this.C.revive(); if (!c) return this.from; this.C.clear(); this.car = null; c.left = null; c.pts = null; this.setup(c.s); if (old && old.phase) { const b = this.C.E.find(e => e.type === 'boss'); b.phase = old.phase; b.hp = b.max * (old.phase > 1 ? .33 : .66); } this.emit('step', c.s); return c.chk; }
  quit() { this.cur = null; this.car = null; this.C.clear(); this.C.revive(); }

  /* 도주 차량: 1m 간격 점을 이어 달린다 */
  makeCar([bx, bz]) {
    const car = { car: 1, p: { x: 0, y: 1.5, z: 0 }, yaw: 0, sp: 0, s: 0, pts: [], node: [bx, bz], dir: [0, 1], hits: 0, dead: false, far: 48, cone: .3, stop: 0, ph: 0, lost: 0, tilt: 0 };
    car.aim = () => ({ x: car.p.x + Math.sin(car.yaw) * car.sp * .02, y: car.p.y, z: car.p.z + Math.cos(car.yaw) * car.sp * .02 });
    car.onHit = () => { const P = this.P; P.set('ride'); P.v.x = P.v.y = P.v.z = 0; car.ph = 0; car.lock = .35; this.emit('board'); };
    const ext = () => { // 교차로에서 꺾는 길 만들기
      const [nx, nz] = car.node, [dx, dz] = car.dir, x0 = nx * G, z0 = nz * G; for (let k = 10; k <= G - 10; k++) car.pts.push([x0 + dx * k, z0 + dz * k]);
      car.node = [nx + dx, nz + dz]; const X = car.node[0] * G, Z = car.node[1] * G; let d = [dx, dz]; const o = [[dx, dz], [dx, dz], [dz, dx], [-dz, -dx]].filter(q => { const a = car.node[0] + q[0], b = car.node[1] + q[1]; return a !== RAIL && Math.abs(a - bx) < 5 && Math.abs(b - bz) < 6; }); d = o[rnd() * o.length | 0] || [dz, -dx];
      for (let k = 0; k < 20; k++) { const t = k / 20, a = -10 * (1 - t) * (1 - t), b = 10 * t * t; car.pts.push([X + dx * a + d[0] * b, Z + dz * a + d[1] * b]); } car.dir = d;
    };
    car.ext = ext; ext(); ext(); this.C.extra = [car]; this.drive(car, 0); return car;
  }
  drive(car, dt) {
    const P = this.P, d = hyp(P.p.x - car.p.x, P.p.y - car.p.y, P.p.z - car.p.z); const want = car.stop ? 0 : P.st === 'ride' ? 27 : clamp(39 - d * .11, 17, 34); car.sp += (want - car.sp) * Math.min(1, dt * (car.stop ? 1.7 : .9)); car.s += car.sp * dt; while (car.s > car.pts.length - 60) car.ext();
    const i = Math.floor(car.s), f = car.s - i, a = car.pts[i], b = car.pts[i + 1], q = car.pts[Math.min(i + 5, car.pts.length - 1)]; car.p.x = a[0] + (b[0] - a[0]) * f; car.p.z = a[1] + (b[1] - a[1]) * f; let y = Math.atan2(q[0] - car.p.x, q[1] - car.p.z) - car.yaw; y = Math.atan2(Math.sin(y), Math.cos(y)); car.tilt += (clamp(y * 2, -.14, .14) - car.tilt) * Math.min(1, dt * 6); car.yaw += y * Math.min(1, dt ? dt * 9 : 1); return d;
  }
  // 올라탄 뒤: 고리가 줄어들어 겹칠 때 누르기. 반환값 0~1, 1에 가까울수록 겹친 상태
  get ring() { return this.car ? this.car.ph : 0; }
  rideHit() {
    const c = this.car; if (!c || c.lock > 0 || c.stop) return; const ok = c.ph > .76 && c.ph < .97; c.lock = .3; if (ok) { c.hits++; this.emit('smash', c.hits); c.ph = 0; if (c.hits >= 3) { c.stop = 1; this.C.extra = []; this.emit('carstop'); } } else this.throwOff();
  }
  throwOff() { const P = this.P, c = this.car; P.set('air'); P.since = 0; P.air = 0; P.inv = .6; P.v.x = Math.sin(c.yaw) * c.sp * .9; P.v.z = Math.cos(c.yaw) * c.sp * .9; P.v.y = 17; P.p.y += .4; P.emit('jump'); this.emit('thrown'); }

  update(dt) {
    const P = this.P, p = P.p, C = this.C, c = this.cur;
    if (c && !C.dead) {
      c.t += dt; const s = c.s;
      if (c.left !== null) { c.left -= dt; if (c.left <= 0) { c.left = 0; this.emit('fail', s.bomb ? '시간이 다 됐어' : '늦었어'); return; } }
      if (c.pts) { for (const q of c.pts) if (!q.ok) { const d = hyp(p.x - q.x, p.z - q.z), on = d < (s.quick ? 9 : 6.5) && Math.abs(p.y - q.y) < 7; q.hold = clamp(q.hold + (on ? dt : -dt), 0, 9); if (q.hold > (s.bomb ? .9 : .12)) { q.ok = 1; const left = c.pts.filter(z => !z.ok).length; this.emit('point', q, left); if (!left) return this.next(); } } }
      else if (c.arena) { if (!C.alive) { if (++c.wave < s.waves.length) this.wave(); else return this.next(); } const b = C.E.find(e => e.type === 'boss' && !e.dead); if (b) { const h = b.hp / b.max, ph = b.phase || 0; if ((ph === 0 && h < .66) || (ph === 1 && h < .33)) { b.phase = ph + 1; this.emit('phase', b.phase); this.emit('say', '큰부리', ph ? '아직이다. 덤벼!' : '얘들아, 놀아줘라!'); const A = c.arena; for (let i = 0; i < 2 + ph; i++) C.spawn(ph ? 'goon' : i ? 'goon' : 'gun', A.x + (i - 1) * 4, A.y, A.z0 + 2, A); } } }
      else if (c.sky) { if (!C.alive) return this.next(); }
      else if (this.car) {
        const k = this.car, d = this.drive(k, dt); k.lock -= dt; if (P.st === 'ride') { p.x = k.p.x; p.y = k.p.y; p.z = k.p.z; P.v.x = Math.sin(k.yaw) * .01; P.v.z = Math.cos(k.yaw) * .01; if (!k.stop) { k.ph += dt / (1.35 - k.hits * .16); if (k.ph > 1.12) this.throwOff(); } }
        if (k.stop && k.sp < 1.2) { if (P.st === 'ride') { P.set('ground'); P.p.y += .02; } return this.next(); }
        if (d > 230) { k.lost += dt; if (k.lost > 9) { k.lost = 0; this.emit('fail', '차를 놓쳤어'); return; } } else k.lost = 0;
      }
      return;
    }
    if (c) return;
    // 자유 시간: 스토리 시작점, 거리 사건
    const g = this.giver; if (g && hyp(p.x - g.x, p.z - g.z) < 6.5 && Math.abs(p.y - g.y) < 6) return this.start(MAIN[this.main], 0);
    for (const s of this.sides) if (hyp(p.x - s.x, p.z - s.z) < 9 && Math.abs(p.y - s.y) < 9) return this.start(s.m, 1);
    this.sides = this.sides.filter(s => hyp(p.x - s.x, p.z - s.z) < 900); if ((this.sideT -= dt) < 0 && this.main > 0) { this.sideT = 14; if (this.sides.length < 3) this.newSide(); }
  }
  newSide() {
    const p = this.P.p, bx = Math.floor(p.x / G), bz = Math.floor(p.z / G), a = rnd() * 6.283, R = 2 + rnd() * 2, x = bx + Math.round(Math.cos(a) * R), z = bz + Math.round(Math.sin(a) * R); if ((x === LAND.bx && z === LAND.bz) || this.sides.some(s => s.cx === x && s.cz === z)) return;
    if (zone(x, z) === 'river' || zone(x, z) === 'site' || x === RAIL) return; const pool = this.main > 3 ? ['fight', 'chase', 'drones', 'rush'] : this.main > 2 ? ['fight', 'chase', 'rush'] : ['fight', 'rush'], k = pool[rnd() * pool.length | 0], T = SIDE[k], at = roofAt(x, z), lv = Math.min(4, 1 + this.done / 4 | 0), w = ['goon', 'goon', 'goon']; if (lv > 1) w.push('gun', 'shield'); if (lv > 1 && rnd() < .5) w.push('fast'); if (lv > 2) w.push('heavy'); if (lv > 3) w.push('goon', 'gun');
    const far = [[x + 2, z + 1], [x - 2, z + 2], [x + 1, z - 3], [x - 3, z - 1]].filter(q => zone(...q) !== 'river' && zone(...q) !== 'site')[0], st = { say: ['유진', T[1]] };
    if (k === 'fight') Object.assign(st, { fight: [x, z], waves: [w], label: '까마귀단 제압' }); else if (k === 'chase') Object.assign(st, { chase: [x, z], label: '차 세우기' }); else if (k === 'drones') Object.assign(st, { drones: [x, z], n: 4, label: '드론 격추' }); else Object.assign(st, { go: [far], time: 26, quick: 1, label: '배달하기' });
    const sx = x * G + 10.3, sz = z * G + 30 + rnd() * 30, st2 = k === 'rush'; this.sides.push({ cx: x, cz: z, x: st2 ? sx : at.x, y: st2 ? 0 : at.y, z: st2 ? sz : at.z, k, name: T[0], m: { name: T[0], sub: T[1], xp: 90 + lv * 20, steps: [st] } }); this.emit('side', T[0]);
  }
}
