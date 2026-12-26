// 미션 진행: 스토리 6개 + 거리 사건. 화면과 무관하다.
import { P as G, roofAt, spotAt, LAND, RAIL, zone, road } from './city.js';
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = Math.random;
import { sceneLen } from './scenes.js';
import { Runner } from './runner.js';
import { NIGHTS, QUEST, PAPER } from './nights.js';
const BOSS = e => e.type === 'boss' || e.type === 'iron';
// 스토리 문서 "첫째 밤". 대사는 [누구, 말]의 묶음이고, 앞 대사가 끝나면 다음 대사가 나온다
export const RELAY = [[-1, 1], [0, 2], [-1, 3]], HOSP = [1, 3];
export const MAIN = [
  { name: '식기 전에', at: [0, 0], xp: 160, sub: '야시장 붕어빵 세 봉지', out: [['???', '치직... 들려? 지붕 위로 뛰어다니는 사람.']], steps: [
    { scene: 'intro' },
    { say: [['순자 사장님', '첫 집은 야시장 끝, 둘째는 벽돌 동네, 셋째는 네 단골 옥상. 순서는 네 마음대로.']], go: [{ x: 58, y: 0, z: 128 }, [2, 2], [-1, 2]], label: '붕어빵 배달하기',
      npc: ['와, 아직 뜨거워!', '지붕으로 오는 배달은 처음 봐', '역시 네가 제일 빨라'], on: { 1: [['손님', '요즘 전등이 자꾸 깜빡여요. 뉴스에선 도깨비단 짓이래요.']], 2: [['순자 사장님', '벌써 두 집? 너 또 지붕으로 갔지.'], ['한결', '...길이 막혀서요.']] } },
    { say: [['순자 사장님', '하나 더 있다. 박 씨네, 철길 건너 벽돌집 옥상. 그 양반 식은 거 싫어해.']], go: [[-3, 1]], time: 48, label: '박 씨한테 배달하기', npc: ['고맙다. 조심히 다녀라'] },
    { scene: 'black' },
    { dark: 1, say: [['순자 사장님', '여기 다 나갔어! 큰일이다, 하늘병원 비상 발전기가 안 돈대.'], ['순자 사장님', '시장에 큰 배터리가 있어. 네가 들고 가면 돼.']], go: [{ x: 31, y: 0, z: 133 }], label: '야시장에서 배터리 받기', npc: ['이거야! 빨리!'], keep: 1 },
    { dark: 1, say: [['순자 사장님', '빨간 십자가 보이지? 병원 옥상이야. 거긴 1분도 못 버텨.']], go: [HOSP], time: 50, label: '병원 옥상으로', npc: ['살았다... 수술실 불 들어왔어요!'] }] },
  { name: '첫 무전', at: [0, 3], xp: 200, sub: '꺼진 중계기 세 개를 켠다', dark: 1, out: [['유진', '배달, 하나만 더. 도깨비단이 중계기 부품을 뜯어 갔어. 이대로면 내일 또 꺼져.']], steps: [
    { say: [['유진', '밤마다 지붕 위로 시속 60으로 다니는 점. 너지?'], ['한결', '누구세요.'], ['유진', '온새벽 야간 관제사 유진. 중계기 세 개가 꺼져서 온 동네가 까매. 네가 제일 빨라.'], ['유진', '이름은 안 물을게. 그냥 배달이라고 부른다?']], go: [RELAY[0]], hold: 1.1, relay: 1, label: '1호 중계기 켜기' },
    { say: [['유진', '불 들어왔다! 봤어? 네가 켠 거야.'], ['유진', '2호는 옆 옥상... 잠깐, 누가 있어. 뿔 달린 가면. 도깨비단이야.']], fight: RELAY[1], waves: [['goon', 'goon'], ['goon', 'goon', 'goon'], ['goon', 'gun', 'goon']], waveSay: { 1: [['도깨비단', '그거 켜지 마! 켜면 안 된다고!']] }, label: '중계기 앞 도깨비단 제압' },
    { say: [['유진', '왜 저렇게까지 막지... 아무튼 지금이야.']], go: [RELAY[1]], hold: 1.1, relay: 1, label: '2호 중계기 켜기' },
    { say: [['유진', '어? 저거 우리 회사 드론인데. 왜 너를 쏴?'], ['유진', '내 쪽에서 안 꺼져. 미안, 그냥 부숴!']], drones: [-1, 3], n: 5, label: '드론 떨구기' },
    { say: [['유진', '마지막 하나. 이것만 켜면 다 돌아와.'], ['유진', '저기 첨탑 보여? 새해 첫 종에 켜지면 온 도시가 밝아진대. 전기가 다 저기로 모이거든.']], go: [RELAY[2]], hold: 1.1, relay: 1, label: '3호 중계기 켜기' },
    { scene: 'thanks' }] },
  { name: '옥상 창고', at: [-1, 2], xp: 240, sub: '뜯긴 부품을 되찾는다', out: [['유진', '부품 하나가 모자라. 창고에서 혼자 빠져나간 애가 있어. 엄청 빨라.']], steps: [
    { say: [['유진', '뜯어 간 부품을 옥상 하나에 쌓아 놨어. 싸움은 네가 해 줘. 난 응원할게.']], go: [[1, 2]], label: '옥상 창고로' },
    { loud: [['도깨비단', '갈고리다! 막아!']], quiet: 1, fight: [1, 2], waves: [['goon', 'goon', 'goon'], ['goon', 'gun', 'goon', 'gun'], ['shield', 'goon', 'fast'], ['heavy', 'goon', 'shield']], waveSay: { 2: [['도깨비단', '잠깐, 그 갈고리... 그거 어디서 났어?'], ['한결', '알 거 없어.']], 3: [['도깨비단', '저건 크레인 고리야. 아무나 갖고 있을 물건이 아니라고!']] }, label: '창고 지키는 놈들 제압' },
    { say: [['유진', '부품 챙겼지? 중계기가 버티는 동안 세 곳에 다시 끼워야 돼.'], ['유진', '근데 아까 그 사람, 네 갈고리를 아는 눈치던데.'], ['한결', '...형 거야.']], go: RELAY, time: 80, quick: 1, label: '부품 돌려놓기', on: { 2: [['유진', '형? 아, 미안. 안 물을게.']] } }] },
  { name: '제비', at: [0, 4], xp: 280, sub: '도시에서 제일 빠른 도둑', out: [['유진', '놓쳤네. 그래도 떨어뜨리고 간 쪽지가 있어. 오늘 밤에 차 한 대가 뭘 실어 나른대.']], steps: [
    { say: [['제비', '어, 진짜 왔네? 갈고리 배달부.'], ['제비', '잡으면 줄게. 못 잡으면 네 붕어빵 내 거.']], run: [0, 3], need: 3, label: '제비 따라잡기', on: { 1: [['제비', '오, 제법인데? 근데 한 번으론 안 줘.']], 2: [['제비', '야, 너 진짜 빠르다. 누구한테 배웠어?'], ['한결', '형한테.']] } },
    { say: [['제비', '언니 오빠들! 손님 왔어!'], ['유진', '함정이야, 조심해!']], fight: [0, 4], waves: [['fast', 'fast'], ['fast', 'goon', 'gun', 'fast'], ['shield', 'fast', 'fast', 'goon']], label: '제비 친구들 제압' },
    { say: [['제비', '와, 이걸 이겨? 그럼 이번엔 진짜로 달린다.']], run: [-1, 3], need: 4, fast: 1, label: '제비 다시 따라잡기', on: { 2: [['유진', '철길 쪽으로 가고 있어!']], 3: [['제비', '알았어, 알았어! 부품 줄게!']] } },
    { scene: 'escape' }] },
  { name: '도주 차량', at: [1, 1], xp: 300, sub: '무엇을 실어 나르는지 본다', out: [['유진', '왜 갑자기 말이 없어? ...배달?'], ['한결', '아무것도 아니야. 야적장은 나 혼자 갈게.']], steps: [
    { say: [['유진', '빨간 불 켠 검은 차. 가까이 붙어서 지붕에 올라타.']], chase: [0, 2], label: '도주 차량 세우기' },
    { say: [['유진', '드론이 몰려와! 차를 지키는 게 아니라... 없애려는 것 같아.']], drones: 'here', n: 6, label: '드론에게서 차 지키기' },
    { scene: 'list' }] },
  { name: '철문', at: [2, 2], xp: 600, sub: '폐크레인 야적장의 행동대장', out: [['유진', '배달, 살아 있어? 오늘은 그만 들어가. 붕어빵은 내가 살게.']], steps: [
    { say: [['한결', '명단에 적힌 주소가 여기야.']], quiet: 1, fight: [3, 1], waves: [['goon', 'goon', 'gun', 'goon'], ['heavy', 'gun', 'gun', 'fast']], waveSay: { 1: [['도깨비단', '곰치 형님 깨워!']] }, label: '야적장 뚫기' },
    { scene: 'iron' },
    { say: [['유진', '저 문은 못 뚫어! 돌진할 때 피해서 벽에 박게 만들어.']], fight: [3, 1], waves: [['iron']], label: '곰치 쓰러뜨리기' },
    { scene: 'end' }] }
];
MAIN.push(...NIGHTS); MAIN.slice(0, 6).forEach(m => { m.night = 1; });
// 흑화한 뒤의 두 결말. 영웅을 모두 쓰러뜨리면 어느 쪽으로 갈지 고른다
const TX = LAND.bx * G + G / 2, TZ = LAND.bz * G + G / 2, SW = s => ({ x: TX + s * 11, y: LAND.y, z: TZ });
const YD = { x: 782, y: 0, z: -612, w: 17, d: 26 }, IN = { x: 782, y: 0, z: -689, w: 12.5, d: 19 };
export const ENDS = {
  alone: { key: 'alone', name: '스위치 하나', sub: '첨탑을 혼자 끄러 간다', xp: 400, steps: [
    { scene: 'alone1' }, { go: [SW(-1)], hold: 1, label: '첫 번째 스위치 내리기' }, { say: [['한결', '반대편도 내려야 해.']], go: [SW(1)], hold: 1, label: '두 번째 스위치 내리기' },
    { say: [['한결', '첫 번째가... 다시 올라갔어.']], go: [SW(-1)], hold: 1, label: '첫 번째 스위치 다시 내리기' }, { say: [['한결', '더 빨리.']], go: [SW(1)], hold: .7, label: '두 번째 스위치 다시 내리기' }, { say: [['서이현', '몇 번을 뛰어도 같아요. 그 사람도 그랬거든요.']], go: [SW(-1)], hold: .7, label: '한 번만 더' }, { scene: 'alone2' }] },
  throne: { key: 'throne', name: '도깨비 사냥', sub: '도깨비단을 모두 무릎 꿇린다', xp: 600, steps: [
    { shut: 1, say: [['도깨비단', '갈고리다! 근데... 눈이 왜 저래?'], ['한결', '너희 두목 나오라고 해.']], fight: YD, waves: [['goon', 'goon', 'goon', 'gun'], ['shield', 'fast', 'fast', 'gun', 'goon']], waveSay: { 1: [['도깨비단', '저거 사람 맞아? 불빛이 다 빨려 들어가!']] }, label: '소굴 앞마당 쓸어버리기' },
    { shut: 1, say: [['곰치', '여기까지다. 이 문은 못 지나간다.']], fight: { ...YD, z: -648, d: 11 }, waves: [['iron']], label: '문 앞의 곰치 쓰러뜨리기' },
    { go: [{ x: 782, y: 0, z: -676, r: 5 }], label: '도깨비 입 안으로 들어가기' },
    { say: [['도깨비단', '형님들 깨워! 전부 다!']], fight: IN, waves: [['heavy', 'heavy', 'goon', 'goon', 'gun']], label: '소굴 안 쓸어버리기' },
    { say: [['두억시니', '우린 불만 껐다. 사람은 안 건드렸어. 넌 뭐가 된 거냐.']], fight: IN, waves: [['boss']], label: '용광로 앞에서 두억시니 쓰러뜨리기' },
    { scene: 'rise' }, { scene: 'throne' }] }
};
const SIDE = { fight: ['옥상 난투', '도깨비단이 옥상을 차지했어.'], chase: ['난폭 운전', '도심에서 차 한 대가 폭주 중이야.'], drones: ['감시 드론', '불법 드론이 떼로 떴어.'], rush: ['시민의 부탁', '할머니 약을 두고 왔대. 시간 안에 가져다줘.'] };
const cell = c => !Array.isArray(c) ? { ...c, x0: c.x - (c.w || 8), x1: c.x + (c.w || 8), z0: c.z - (c.d || c.w || 8), z1: c.z + (c.d || c.w || 8) } : c[0] === 'land' ? { x: LAND.bx * G + G / 2, y: LAND.y, z: LAND.bz * G + G / 2, x0: LAND.bx * G + 28.4, x1: (LAND.bx + 1) * G - 28.4, z0: LAND.bz * G + 28.4, z1: (LAND.bz + 1) * G - 28.4 } : roofAt(c[0], c[1]);

export class Director {
  constructor(P, C) { this.P = P; this.C = C; this.ev = []; this.main = 0; this.cur = null; this.sides = []; this.car = null; this.sideT = 4; this.done = 0; this.way = null; this.lit = []; this.run = null; this.CF = {}; this.q = {}; this.got = []; }
  emit(...a) { this.ev.push(a); }
  spot(a) { const r = roofAt(...a), s = spotAt(...a), k = (r.x1 - r.x0) > 14 ? 3 : 0; return { ...s, x: clamp(s.x + (s.x < r.x ? k : -k), r.x0 + 1.5, r.x1 - 1.5) }; }
  get count() { return MAIN.length; }
  get night() { return this.main < MAIN.length ? MAIN[this.main].night : 1; }
  get giver() { return this.evil ? null : this.main < MAIN.length ? { ...(this.main > 5 && Array.isArray(MAIN[this.main].at) && MAIN[this.main].at[0] !== 'land' ? this.spot(MAIN[this.main].at) : cell(MAIN[this.main].at)), name: MAIN[this.main].name } : null; }
  // 지금 맡을 수 있는 의뢰, 옥상에 놓인 쪽지
  get quests() { if (this.evil || this.cur) return []; if (this.qm !== this.main + JSON.stringify(this.q)) { this.qm = this.main + JSON.stringify(this.q); this.qL = QUEST.filter(c => this.main >= c.need && (this.q[c.k] || 0) < c.L.length).map(c => { const i = this.q[c.k] || 0, m = c.L[i], at = Array.isArray(m.at) ? spotAt(...m.at) : m.at; return { x: at.x, y: at.y, z: at.z, name: m.name, who: c.who, k: c.k, m: { ...m, sub: `${c.who}의 의뢰 ${i + 1} / ${c.L.length}`, xp: 140 + i * 40, won: 6000 + i * 3000, k: c.k } }; }); } return this.qL; }
  get papers() { return (this.pL ||= PAPER.map(([i, b]) => ({ i, ...spotAt(...b) }))).filter(p => !this.got.includes(p.i)); }
  // 도시 불이 나가 있는가
  get dark() { const c = this.cur; return c ? !!(c.m.dark || c.s && c.s.dark || c.sc && (c.sc.id === 'black' && c.sc.t > 4 || c.sc.id === 'sw2' && c.sc.t < 13.2)) : this.main === 1; }
  // 기다리는 손님들
  get pins() { const c = this.cur; if (c && this.ops && (c.hos || c.prot)) return this.ops.pins(); return c && c.pts && c.s.npc ? c.pts.map((q, i) => ({ x: q.x, y: q.y, z: q.z, text: q.ok ? c.s.npc[i] : '' })) : []; }
  skip() { const c = this.cur; if (c && c.sc) c.sc.t = c.sc.dur; }
  // 지금 가야 할 곳들
  get goals() {
    const c = this.cur; if (!c) return []; { const g = this.ops && this.ops.goals(); if (g) return g; if (c.col) return [c.col.L[c.col.n]].filter(Boolean); }
    if (c.pts && c.s.hide) return c.pts.filter(q => !q.ok && (hyp(q.x - this.P.p.x, q.z - this.P.p.z) < 60 || (c.ht || 0) > 40)); /* 40초 동안 못 찾으면 위치를 알려 준다 */ if (c.hk) { const e = this.C.E.find(e => !e.dead && e.big) || this.C.E.find(e => !e.dead); return e ? [e.p] : []; }
    if (c.pts) return c.pts.filter(q => !q.ok); if (this.run) return [{ x: this.run.p.x, y: this.run.p.y, z: this.run.p.z, car: 1 }]; if (this.car) return [{ x: this.car.p.x, y: this.car.p.y, z: this.car.p.z, car: 1 }]; if (c.arena && hyp(c.arena.x - this.P.p.x, c.arena.z - this.P.p.z) > 30) return [c.arena]; if (c.sky) { const e = this.C.E.find(e => !e.dead); return e ? [e.p] : []; } return [];
  }
  start(m, side) { this.C.clear(); this.C.revive(); this.car = this.run = null; if (m.dark || m === MAIN[0]) this.lit = []; this.cur = { m, side, i: -1, t: 0 }; this.from = { ...this.P.p }; this.emit('start', m, side); this.next(); }
  next() {
    const c = this.cur; c.i++; const s = c.s = c.m.steps[c.i]; c.pts = c.arena = c.sky = c.left = c.sc = null; c.wave = c.ht = 0; c.hk0 = -1; c.bs = c.hk = c.eyes = c.sy = null; c.loud = c.qt = c.hosDone = 0; c.hos = c.prot = c.col = null; this.C.clear(); this.C.A.length = 0; this.car = this.run = null;
    if (!s) { const m = c.m; this.lastLoud = !!c.loud; this.cur = null; if (c.side === 6) return; this.done++; if (!c.side) this.main++; else this.sides = this.sides.filter(q => q.m !== m); this.emit('win', m, c.side); return; }
    c.chk = { x: this.P.p.x, y: this.P.p.y, z: this.P.p.z }; this.setup(s); if (s.say) this.emit('say', s.say); this.emit('step', s);
  }
  setup(s) {
    const c = this.cur, C = this.C; c.bs = c.hk = c.eyes = c.sy = null; c.loud = c.qt = c.hosDone = 0; c.hos = c.prot = c.col = null; c.al = 0; C.A.length = 0;
    if (s.rm) this.rg.stage(s, c);
    if (s.duel || s.fall) { c.fin = 1; this.fin.setup(s, c); } else c.fin = 0; c.fall = !!s.fall;
    if (s.scene) c.sc = { id: s.scene, t: 0, dur: sceneLen(s.scene) };
    if (s.run) { this.run = new Runner(s.run[0], s.run[1], s.need, this.P.p.x, this.P.p.z); if (s.fast) this.run.hits = 1, this.run.need++; const q = this.run; q.onHit = () => this.tag(); this.C.extra = [q]; }
    if (s.go) { if (s.late) c.left = s.late; c.pts = s.go.map(q => { const r = Array.isArray(q) && q[0] !== 'land' ? spotAt(...q) : cell(q); return { ...r, ok: 0, hold: 0 }; }); if (s.time) c.left = s.time; }
    if (s.fight) { c.arena = cell(s.fight); c.wave = 0; this.wave(); }
    if (s.drones) { const at = s.drones === 'here' ? [Math.round(this.P.p.x / G), Math.round(this.P.p.z / G)] : s.drones, x = at[0] * G, z = at[1] * G; c.sky = { x, y: 46, z }; for (let i = 0; i < s.n; i++) { const e = this.C.spawn('drone', x, 46, z); e.home = { x: x, y: 38 + (i % 3) * 8, z: z + (i % 2 ? 46 : -46) * (i > 1 ? 1 : 0), r: 6.5 }; e.seed = i * 1.05; e.p = { x: e.home.x + Math.cos(e.seed) * 6, y: e.home.y, z: e.home.z + Math.sin(e.seed) * 6 }; e.w = 0; e.cd = 3 + i; } }
    if (s.chase) this.car = this.makeCar(s.ram ? this.node(s.chase) : s.chase);
    if (s.boss) { const b = s.boss, A = c.arena = cell(b.at); if (A.mast && hyp(this.P.p.x - A.x, this.P.p.z - A.z) < 3) this.P.reset(A.x + 5, A.y + .1, A.z - 3, 0); const z = clamp(A.z + 5, A.z0 + 1, A.z1 - 1); let e; if (b.c) { e = C.champ({ ...this.CF[b.c], ...(b.hp ? { hp: b.hp } : {}), K: b.k }, A.x, z, A); e.hero = Object.assign(Object.create(this.CF[b.c]), { K: b.k }); } else { e = C.spawn(b.t, A.x, A.y, z, A); if (b.hp) e.hp = e.max = b.hp; } c.bs = e; c.end2 = 0; for (const t of b.adds || []) this.add(t, A, s); }
    if (s.hawk) { const at = cell(s.hawk), x = at.x, z = at.z, y = Math.max(46, at.y + 26); const big = C.spawn('drone', x, y, z); big.big = s.big ? 2.6 : 1.9; big.hp = big.max = s.hp; big.home = { x, y, z, r: s.big ? 17 : 11 }; big.seed = 0; big.w = 0; big.cd = 3; c.hk = 1; c.sky = { x, y, z }; for (let i = 0; i < s.n; i++) { const e = C.spawn('drone', x, y, z); e.home = { x: x + (i % 2 ? 24 : -24), y: y - 6 + (i % 3) * 7, z: z + (i > 1 ? 22 : -22), r: 8 }; e.seed = i * 1.3; e.p = { x: e.home.x, y: e.home.y, z: e.home.z }; e.w = 0; e.cd = 3 + i * .8; } }
    if (s.sneak) { c.eyes = s.sneak.map(q => ({ x: q[0], y: q[1], z: q[2], r: q[3], a: q[4], cx: q[0], cz: q[2] })); c.alarm = 0; }
    if (this.ops) this.ops.setup(s, c);
    if (s.sync) c.sy = { t: -1.2, n: 0 };
    if (s.ally) { const P = this.P.p; s.ally.forEach((k, i) => this.ally(k === 'bak' && this.cur.m.night > 4 ? 'sol' : k, P.x + (i % 2 ? 1.6 : -1.6), P.y, P.z - 1.6 - (i >> 1))); }
  }
  add(t, A, s) { if (t === 'drone') { const e = this.C.spawn('drone', A.x, A.y + 9, A.z); e.home = { x: A.x + rnd() * 10 - 5, y: A.y + 8, z: A.z, r: 7 }; e.seed = rnd() * 6; e.w = 0; e.cd = 4; return; } const e = this.C.spawn(t, clamp(A.x + rnd() * 10 - 5, A.x0 + 1, A.x1 - 1), A.y, clamp(A.z + rnd() * 10 - 5, A.z0 + 1, A.z1 - 1), A); if (s.guard && this.CF.guard) e.skin = this.CF.guard[t]; }
  // 같이 싸우는 사람. 적으로 세지 않고, 가까운 적에게 달려가 친다
  ally(k, x, y, z) { const cf = this.CF[k], C = this.C, t = cf ? cf.t : k, e = { id: ++C.n, type: t, k: { wind: .5, sp: 9, r: .5 }, p: { x, y, z }, v: { x: 0, y: 0, z: 0 }, yaw: 0, st: 'move', t: 0, hp: 9, max: 9, arena: { y }, dead: false, ph: 0, flash: 0, seed: 1, side: 1, cd: 1, ally: k, shield: t === 'iron' || t === 'shield' }; if (cf) e.hero = cf; C.A.push(e); if (this.cur) this.cur.al = 1; return e; }
  allies(dt) {
    const C = this.C, P = this.P.p; for (const a of C.A) { a.t += dt; a.cd -= dt; let b = null, d = 40; for (const e of C.E) if (!e.dead && !e.un && e.type !== 'drone' && e.arena && Math.abs(e.p.y - a.p.y) < 4) { const q = hyp(e.p.x - a.p.x, e.p.z - a.p.z); if (q < d) { d = q; b = e; } } const A = this.cur && this.cur.arena, fy = A && hyp(P.x - A.x, P.z - A.z) < 40 ? A.y : null;
      const far = hyp(P.x - a.p.x, P.z - a.p.z), up = P.y - a.p.y; if (!b && (far > 16 || Math.abs(up) > 2.5) || far > 60) { if ((a.wt = (a.wt || 0) + dt) > .9 && (this.P.st === 'ground' || far > 60)) { a.wt = 0; a.hop = { t: 0, x: a.p.x, y: a.p.y, z: a.p.z, X: P.x - 2 + rnd() * 4, Y: P.y, Z: P.z - 2 }; } } else a.wt = 0;
      if (a.hop) { const h = a.hop; h.t += dt / .8; const u = Math.min(1, h.t); a.p.x = h.x + (h.X - h.x) * u; a.p.z = h.z + (h.Z - h.z) * u; a.p.y = h.y + (h.Y - h.y) * u + Math.sin(u * 3.14) * 4; a.st = 'leap'; if (u >= 1) { a.hop = null; a.st = 'move'; a.arena = { y: h.Y }; } continue; }
      const T = b ? b.p : { x: P.x + Math.sin(a.id * 2.1) * 2.4, z: P.z + Math.cos(a.id * 2.1) * 2.4 }, dx = T.x - a.p.x, dz = T.z - a.p.z, l = hyp(dx, dz) || 1; if (b || l > 1.5) { let q = Math.atan2(dx, dz) - a.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); a.yaw += q * Math.min(1, dt * 9); }
      if (a.st === 'wind' && a.t > .38) { a.st = 'swing'; a.t = 0; a.hitD = 0; this.emit('whoosh2', a); } else if (a.st === 'swing') { if (!a.hitD && a.t > .1 && b && l < 3.2) { a.hitD = 1; const pw = a.pw ? a.pw : a.hero ? 3.2 : a.type === 'iron' || a.type === 'heavy' ? 2.8 : 1.5, c0 = C.combo; C.hurtE(b, pw, dx, dz, a.big ? 9 : 3, a.big ? 5 : 0, a.big || a.type === 'iron'); if (b.dead) a.kill = (a.kill || 0) + 1; C.combo = c0; } if (a.t > .45) { a.st = 'move'; a.t = 0; a.cd = (a.cdm || .7) + rnd() * (a.cdm ? .3 : .9); } } else if (b && l < 2.3 && a.cd < 0) { a.st = 'wind'; a.t = 0; a.va = 0; }
      const go = a.st === 'move' && l > (b ? 1.9 : 1.6) ? Math.min(b ? a.spd || 8 : Math.max(12, a.spd || 0), l * 2.4) : 0; a.v.x += (dx / l * go - a.v.x) * Math.min(1, dt * 8); a.v.z += (dz / l * go - a.v.z) * Math.min(1, dt * 8); a.p.x += a.v.x * dt; a.p.z += a.v.z * dt; a.ph += hyp(a.v.x, a.v.z) * dt; if (b && fy !== null && A) { a.p.x = clamp(a.p.x, A.x0, A.x1); a.p.z = clamp(a.p.z, A.z0, A.z1); a.p.y = fy; a.arena = A; } else if (Math.abs(P.y - a.p.y) < 1.2 && this.P.st === 'ground') a.p.y += (P.y - a.p.y) * Math.min(1, dt * 6); }
  }
  // 셋을 세고 같이 누르기
  press() { const s = this.cur && this.cur.sy; if (!s || s.ok) return false; if (s.t > 2.75 && s.t < 3.55) { s.ok = 1; s.e = .9; this.emit('sync', 9); } else if (s.t > .4) { s.t = -1.6; s.n = 0; this.emit('sync', -1); } return true; }
  wave() {
    const c = this.cur, A = c.arena, L = c.s.waves[c.wave], n = L.length, MK = []; L.forEach((t, i) => { const a = i / n * 6.283 + .6, R = Math.min(11, Math.min(A.x1 - A.x0, A.z1 - A.z0) * .3); const e = this.C.spawn(t, clamp(A.x + Math.cos(a) * (n > 1 ? R : 4), A.x0 + 1, A.x1 - 1), A.y, clamp(A.z + Math.sin(a) * (n > 1 ? R : 4), A.z0 + 1, A.z1 - 1), A); if (c.s.guard && this.CF.guard) e.skin = this.CF.guard[t]; if (this.arts && !c.m.rm) this.arts.mod(e, i, L, this.main, c.wave); MK.push(e); }); if (this.ops) this.ops.wave(c.s, c, MK);
    if (c.wave > 0) this.emit('wave', c.wave + 1); if (c.s.waveSay && c.s.waveSay[c.wave]) this.emit('say', c.s.waveSay[c.wave]);
  }
  retry() { const c = this.cur, old = this.C.E.find(e => BOSS(e) && !e.dead); this.C.revive(); if (!c) return this.from; this.C.clear(); this.car = this.run = null; c.left = null; c.pts = null; this.setup(c.s); if (old && old.phase) { const b = this.C.E.find(BOSS); if (b.type === 'iron') b.shield = false; b.phase = old.phase; b.hp = b.max * (old.phase > 1 ? .33 : .66); } this.emit('step', c.s); return c.chk; }
  tag() { // 달아나는 상대를 한 번 따라잡았다
    const q = this.run, P = this.P, s = this.cur && this.cur.s; if (!q || q.lock > 0 || q.done) { P.set('air'); return; } q.hits++; const n = q.hits - (s.fast ? 1 : 0); q.lock = 1.5; P.set('air'); P.since = 0; P.air = 0; P.inv = .5; P.v.x = q.v.x * .8; P.v.z = q.v.z * .8; P.v.y = 15; P.emit('jump'); this.emit('tag', q, { n, rest: s.need - n }); if (s.on && s.on[n]) this.emit('say', s.on[n]); if (n >= s.need) q.done = 1.1;
  }
  quit() { this.cur = null; this.C.A.length = 0; if (this.fin) this.fin.f = null; this.run = null; this.car = null; this.C.clear(); this.C.revive(); }

  /* 도주 차량: 1m 간격 점을 이어 달린다 */
  node(d) { const p = this.P.p, X = Math.round(p.x / G), Z = Math.round(p.z / G); let b = d, bd = 1e9; for (let i = -2; i <= 2; i++) for (let j = -3; j <= 2; j++) { const a = X + i, c = Z + j; if (a === RAIL || road(0, a, c) !== 1 || road(0, a, c + 1) !== 1) continue; const q = Math.abs(hyp(a * G - p.x, c * G + 10 - p.z) - 70); if (q < bd) { bd = q; b = [a, c]; } } return b; }
  makeCar([bx, bz]) {
    const car = { car: 1, p: { x: 0, y: 1.5, z: 0 }, yaw: 0, sp: 0, s: 0, pts: [], node: [bx, bz], dir: [0, 1], hits: 0, dead: false, far: 48, cone: .3, stop: 0, ph: 0, lost: 0, tilt: 0 };
    car.aim = () => ({ x: car.p.x + Math.sin(car.yaw) * car.sp * .02, y: car.p.y, z: car.p.z + Math.cos(car.yaw) * car.sp * .02 });
    car.onHit = () => { const P = this.P; P.set('ride'); P.v.x = P.v.y = P.v.z = 0; car.ph = 0; car.lock = .35; this.emit('board'); };
    const ext = () => { // 교차로에서 꺾는 길 만들기
      const [nx, nz] = car.node, [dx, dz] = car.dir, x0 = nx * G, z0 = nz * G; for (let k = 10; k <= G - 10; k++) car.pts.push([x0 + dx * k, z0 + dz * k]);
      car.node = [nx + dx, nz + dz]; const X = car.node[0] * G, Z = car.node[1] * G; let d = [dx, dz]; const o = [[dx, dz], [dx, dz], [dz, dx], [-dz, -dx]].filter(q => { const a = car.node[0] + q[0], b = car.node[1] + q[1]; return a !== RAIL && road(q[0] ? 1 : 0, q[0] ? b : a, q[0] ? Math.min(a, car.node[0]) : Math.min(b, car.node[1])) === 1 && Math.abs(a - bx) < 5 && Math.abs(b - bz) < 6; }); d = o[rnd() * o.length | 0] || [dz, -dx];
      for (let k = 0; k < 20; k++) { const t = k / 20, a = -10 * (1 - t) * (1 - t), b = 10 * t * t; car.pts.push([X + dx * a + d[0] * b, Z + dz * a + d[1] * b]); } car.dir = d;
    };
    car.ext = ext; ext(); ext(); this.C.extra = [car]; this.drive(car, 0); return car;
  }
  drive(car, dt) {
    const P = this.P, d = hyp(P.p.x - car.p.x, P.p.y - car.p.y, P.p.z - car.p.z); const want = car.stop ? 0 : P.st === 'ride' ? 27 : this.cur && this.cur.ram ? clamp(27 - d * .12, 13, 24) : clamp(39 - d * .11, 17, 34); car.sp += (want - car.sp) * Math.min(1, dt * (car.stop ? 1.7 : .9)); car.s += car.sp * dt; while (car.s > car.pts.length - 60) car.ext();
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
      c.t += dt; const s = c.s; if (c.sc) { c.sc.t += dt; if (c.sc.t >= c.sc.dur) this.next(); return; }
      if (c.al) this.allies(dt); if (this.ops && this.ops.step(dt, c)) return; if (c.fin) return this.fin.step(dt, c);
      if (c.sy) { const q = c.sy; if (q.ok) { if ((q.e -= dt) < 0) this.next(); return; } const n0 = Math.floor(q.t); q.t += dt; const n1 = Math.floor(q.t); if (n1 !== n0 && n1 >= 0 && n1 < 4) this.emit('sync', n1); if (q.t > 3.7) { q.t = -1.2; this.emit('sync', -1); } return; }
      if (c.eyes) { let hit = 0; for (const q of c.eyes) { q.a += dt * .55; q.cx = q.x + Math.cos(q.a) * 4.2; q.cz = q.z + Math.sin(q.a * 1.3) * 4.2; if (hyp(p.x - q.cx, p.z - q.cz) < q.r && Math.abs(p.y - q.y) < 5) hit = 1; } c.alarm = clamp((c.alarm || 0) + dt * (hit ? 1.25 : -.6), 0, 1); if (hit && !c.h0) this.emit('eye'); c.h0 = hit; if (c.alarm >= 1) { c.alarm = 0; this.emit('fail', '들켰어'); return; } }
      if (c.bs) { const e = c.bs, b = s.boss, A = c.arena; if (p.y < A.y - 9 && A.y > 10) { P.reset(A.x + (A.mast ? 5 : 0), A.y + .1, A.z, 0); C.crash(8); } if (A.mast) for (const q of C.E) if (q.type !== 'drone') { const x = q.p.x - A.x, z = q.p.z - A.z, l = hyp(x, z) || 1; if (l < 2.9) { q.p.x = A.x + x / l * 2.9; q.p.z = A.z + z / l * 2.9; } } if (e.dead) { c.end2 += dt; if (c.end2 > 1.5) this.next(); return; } if (b.until && e.hp < e.max * b.until && e.st !== 'duo' && !C.duo || b.lose && C.hp < C.max * b.lose) { C.hp = Math.max(C.hp, C.max * .5); return this.next(); } if (e.hero && e.hero.K && this.fin) this.fin.skill(e, A, 2, dt); return; }
      if (this.run) { const q = this.run, d = q.step(dt, p); if (q.done) { if ((q.done -= dt) <= 0) return this.next(); } else if (d < 3.4 && q.lock <= 0 && P.st !== 'strike') this.tag(); else if (q.lost > 8) this.emit('fail', '제비를 놓쳤어'); return; }
      if (c.left !== null) { c.left -= dt; if (c.left <= 0) { c.left = 0; if (s.late) return this.next(); this.emit('fail', '늦었어'); return; } }
      if (c.end > 0 && c.pts) { if ((c.end -= dt) <= 0) this.next(); return; }
      if (c.pts && s.hide) { const k = c.pts.filter(q => q.ok).length; if (c.hk0 !== k) { c.hk0 = k; c.ht = 0; } c.ht += dt; }
      if (c.pts) { for (const q of c.pts) if (!q.ok) { const d = hyp(p.x - q.x, p.z - q.z), on = d < (q.r || (s.quick ? 9 : s.hide ? 4 : 6.5)) && Math.abs(p.y - q.y) < 7; q.hold = clamp(q.hold + (on ? dt : -dt), 0, 9); if (q.hold > (s.hold || .12)) { q.ok = 1; if (s.relay) this.lit.push({ x: q.x, z: q.z }); const left = c.pts.filter(z => !z.ok).length; this.emit('point', q, left, s.relay); const nn = c.pts.length - left; if (left && s.on && s.on[nn]) this.emit('say', s.on[nn]); if (!left) { if (s.npc) { c.end = 1.6; } else return this.next(); } } } }
      else if (c.arena) { if (!C.alive) { if (++c.wave < s.waves.length) this.wave(); else return this.next(); } const b = C.E.find(e => BOSS(e) && !e.dead); if (b) { const h = b.hp / b.max, ph = b.phase || 0; if (b.st !== 'duo' && ((ph === 0 && h < .62) || (ph === 1 && h < .30))) { b.phase = ph + 1; this.emit('phase', b.phase); if (!ph) { C.rip(b, Math.sin(b.yaw), Math.cos(b.yaw)); C.set(b, 'move'); b.cd = 1.4; } this.emit('say', [b.type === 'boss' ? ['두억시니', ph ? '한솔이가 지금 널 보면 뭐라고 하겠냐!' : '식구들 건드린 값은 받아야겠다.'] : ['곰치', ph ? this.evil ? '그 칼... 한솔이 동생이냐? 왜 이렇게 됐어!' : '그 고리... 한솔이 거지? 네가 왜 그걸 갖고 있어!' : '문이 없으면 손으로 막으면 돼!']]); const A = c.arena; for (let i = 0; i < 2 + ph; i++) C.spawn(i % 2 ? 'gun' : 'goon', A.x + (i - 1) * 6, A.y, A.z0 + 5, A); } } }
      else if (c.sky) { if (!C.alive) return this.next(); }
      else if (this.car) {
        const k = this.car, d = this.drive(k, dt); k.lock -= dt; if (P.st === 'ride') { p.x = k.p.x; p.y = k.p.y; p.z = k.p.z; P.v.x = Math.sin(k.yaw) * .01; P.v.z = Math.cos(k.yaw) * .01; if (!k.stop) { k.ph += dt / (1.35 - k.hits * .16); if (k.ph > 1.12) this.throwOff(); } }
        if (k.stop && k.sp < 1.2) { if (P.st === 'ride') { P.set('ground'); P.p.y += .02; } return this.next(); }
        if (d > 230) { k.lost += dt; if (k.lost > 9) { k.lost = 0; this.emit('fail', '차를 놓쳤어'); return; } } else k.lost = 0;
      }
      return;
    }
    if (!c && this.evil && !P.sl) for (const s of this.ends || []) if (hyp(p.x - s.x, p.z - s.z) < 5 && Math.abs(p.y - s.y) < 5) return this.start(s.m, 2);
    if (c || this.evil) return;
    // 자유 시간: 스토리 시작점, 거리 사건, 의뢰, 쪽지
    for (const q of this.quests) if (hyp(p.x - q.x, p.z - q.z) < 5 && Math.abs(p.y - q.y) < 5) return this.start(q.m, 4);
    for (const q of this.papers) if (hyp(p.x - q.x, p.z - q.z) < 2.2 && Math.abs(p.y - q.y) < 2.5) { this.got.push(q.i); this.emit('paper', q.i); }
    const g = this.giver; if (g && hyp(p.x - g.x, p.z - g.z) < 6.5 && Math.abs(p.y - g.y) < 6) return this.start(MAIN[this.main], 0);
    for (const s of this.sides) if (hyp(p.x - s.x, p.z - s.z) < 9 && Math.abs(p.y - s.y) < 9) return this.start(s.m, 1);
    this.sides = this.sides.filter(s => hyp(p.x - s.x, p.z - s.z) < 900); if ((this.sideT -= dt) < 0 && this.main > 0) { this.sideT = 14; if (this.sides.length < 3) this.newSide(); }
  }
  newSide() {
    const p = this.P.p, bx = Math.floor(p.x / G), bz = Math.floor(p.z / G), a = rnd() * 6.283, R = 2 + rnd() * 2, x = bx + Math.round(Math.cos(a) * R), z = bz + Math.round(Math.sin(a) * R); if ((x === LAND.bx && z === LAND.bz) || this.sides.some(s => s.cx === x && s.cz === z)) return;
    const bad = (a, b) => !['city', 'low', 'park', 'plaza', 'hanok', 'yard'].includes(zone(a, b)); if (bad(x, z) || x === RAIL) return; const pool = this.main > 3 ? ['fight', 'chase', 'drones', 'rush'] : this.main > 2 ? ['fight', 'chase', 'rush'] : ['fight', 'rush'], k = pool[rnd() * pool.length | 0], T = SIDE[k], at = roofAt(x, z), lv = Math.min(4, 1 + this.done / 4 | 0), w = ['goon', 'goon', 'goon']; if (lv > 1) w.push('gun', 'shield'); if (lv > 1 && rnd() < .5) w.push('fast'); if (lv > 2) w.push('heavy'); if (lv > 3) w.push('goon', 'gun');
    const far = [[x + 2, z + 1], [x - 2, z + 2], [x + 1, z - 3], [x - 3, z - 1]].filter(q => !bad(...q))[0] || [x, z], yw = this.main > 11 && this.main < 22 ? '제비' : '유진', st = { say: [[yw, T[1]]] };
    const qt = k === 'fight' && this.main > 2 && rnd() < .55; if (qt) Object.assign(st, { say: [[yw, '도깨비단 흉내 내는 패거리야. 위에서 조용히 하나씩, 어때?']], quiet: 1, fight: [x, z], waves: [w], label: '옥상 감시조 몰래 제압' }); else if (k === 'fight') Object.assign(st, { fight: [x, z], waves: [w], label: '도깨비단 제압' }); else if (k === 'chase') Object.assign(st, { chase: [x, z], label: '차 세우기' }); else if (k === 'drones') Object.assign(st, { drones: [x, z], n: 4, label: '드론 격추' }); else Object.assign(st, { go: [far], time: 26, quick: 1, label: '배달하기' });
    const sx = x * G + 10.3, sz = z * G + 30 + rnd() * 30, st2 = k === 'rush'; this.sides.push({ cx: x, cz: z, x: st2 ? sx : at.x, y: st2 ? 0 : at.y, z: st2 ? sz : at.z, k, name: qt ? '옥상 감시조' : T[0], m: { name: qt ? '옥상 감시조' : T[0], qt, sub: qt ? '들키지 않으면 돈이 두 배' : T[1], xp: 90 + lv * 20, steps: [st] } }); this.emit('side', qt ? '옥상 감시조' : T[0]);
  }
}
