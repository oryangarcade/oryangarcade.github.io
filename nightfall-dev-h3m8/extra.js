// LIGHTS OUT — 캐릭터·좀비·무기·도구·건설·맵 확장
'use strict';
// ───────────────── 캐릭터 ─────────────────
const M0 = { dmg: 1, spd: 1, rl: 1, armor: 1, crit: 0, hp: 0, regen: 0, nade: 1 };
const CH = {
  leader: { n: '한지우', role: '반장', col: ['#3a58a8', '#1d2c5e'], hair: ['#120c0a', '#3a2620'], bag: ['#1f2a24', '#3b5245'], price: 0, cd: 28, m: { dmg: 1.08 }, p: '리더십', pd: '모든 총 피해 +8%', s: '집중 사격', sd: '8초 동안 팀 전체 피해 +40%, 장전 1.5배 빠르게', diff: 1 },
  track: { n: '강태오', role: '육상부', col: ['#d8452e', '#7a1e12'], hair: ['#5a2a10', '#a85a28'], bag: ['#2a2a30', '#50505a'], price: 0, cd: 4, m: { spd: 1.18 }, p: '스프린터', pd: '이동 속도 +18%', s: '순간 질주', sd: '바라보는 쪽으로 돌진 · 돌진 중 무적, 부딪힌 좀비 기절', diff: 2 },
  eng: { n: '윤서연', role: '공학 동아리', col: ['#e8902a', '#8a4c0e'], hair: ['#1a1a2a', '#3e4466'], bag: ['#4a4a52', '#8a8a96'], price: 0, cd: 36, m: { rl: 1.1 }, p: '설계도', pd: '건설 비용 -20%, 구조물 체력 +20%', s: '임시 포탑', sd: '20초 동안 싸우는 포탑을 바로 설치', diff: 1 },
  medic: { n: '이하은', role: '보건부', col: ['#e8ecf2', '#9aa4b4'], hair: ['#6a3a3a', '#b87868'], bag: ['#a82a38', '#e05a68'], price: 150, cd: 30, m: { regen: 1.6 }, p: '자가 치료', pd: '밤에도 체력이 천천히 회복', s: '응급 처치', sd: '근처 팀원 체력 +45, 회복 장판, 발전기 +120', diff: 1 },
  judo: { n: '박도현', role: '유도부', col: ['#f0ead8', '#8f8872'], hair: ['#0c0c0e', '#2a2a30'], bag: ['#16161a', '#33333c'], price: 220, cd: 13, m: { hp: 60, armor: .82, spd: .95 }, p: '강철 몸', pd: '최대 체력 +60, 받는 피해 -18%', s: '지진 메치기', sd: '주변 좀비를 날려버리고 기절시킴 · 날이 갈수록 강해짐', diff: 1 },
  archer: { n: '서유나', role: '양궁부', col: ['#2f8f6a', '#134a34'], hair: ['#c8a050', '#f2d890'], bag: ['#5a3a20', '#8f6238'], price: 320, cd: 26, m: { crit: .18, hp: -10 }, p: '백발백중', pd: '18% 확률로 치명타(2배) · 체력 -10', s: '무한 연사', sd: '5초 동안 1.8배 빠르게 쏘고 탄약을 안 씀', diff: 3 },
  chem: { n: '최민재', role: '화학부', col: ['#7a48b8', '#3a1e60'], hair: ['#2a4a3a', '#68b088'], bag: ['#2a4a2a', '#5a9a4a'], price: 420, cd: 11, m: { nade: 1.35 }, p: '위험물 취급', pd: '폭발·불 피해 +35%', s: '화염 플라스크', sd: '조준한 곳에 큰 불바다를 만듦', diff: 2 },
  hayun: { n: '문하윤', role: '방송부', col: ['#d8cfc0', '#6a2430'], hair: ['#14101a', '#2e2433'], bag: ['#5a1820', '#a8303c'], price: 0, end: 1, cd: 24, m: { coin: 15 }, p: '축제 예산', pd: '아침마다 코인 +15', s: '소등 방송', sd: '조준한 곳에 스피커를 던져 7초 동안 멀리 있는 좀비까지 끌어모으고 크게 터뜨림 · 보스는 안 끌려옴', diff: 2 },
};
const CHK = Object.keys(CH); for (const k of CHK) CH[k].m = { ...M0, ...CH[k].m };
const CM = () => (P && CH[P.ch] ? CH[P.ch].m : M0);
const DIFF = [{ n: '쉬움', hp: .72, dmg: .7, b: .7 }, { n: '보통', hp: 1, dmg: 1, b: 1 }, { n: '어려움', hp: 1.13, dmg: 1.15, b: 1.6 }];
let diff = 1; try { diff = clamp(+(localStorage.getItem('nf-diff') ?? 1) | 0, 0, 2); } catch (e) {}
let zones = [], pings = [], bolts = [], later = [], won = false, bCat = 0, hurtDir = null, ST = null;
const newStat = () => ({ by: {}, shots: 0, taken: 0, built: 0, coin: 0, t0: Date.now(), skill: 0 }); ST = newStat();
function initChar() {
  P.ch = CH[META.sel] && META.ch[META.sel] ? META.sel : 'leader'; const m = CH[P.ch].m; P.max = 100 + m.hp; P.hp = P.max; P.tl = { molo: 0, ice: 0, decoy: 0, heal: 1, drink: 0 }; P.tool = 'nade'; P.sk = 0; P.bufT = P.rapT = P.dashT = P.drinkT = P.acidT = P.batT = P.batC = 0; later = []; bolts = [];
}
// ───────────────── 도구 ─────────────────
const TOOL = {
  nade: { n: '수류탄', d: '크게 폭발', c: 8, k: 2 }, molo: { n: '화염병', d: '6초 동안 불바다', c: 12, k: 2 }, ice: { n: '냉동탄', d: '주변 좀비를 4초 얼림 · 얼면 피해 +25%', c: 14, k: 2 },
  decoy: { n: '라디오 미끼', d: '8초 동안 좀비를 유인하고 폭발', c: 15, k: 1 }, heal: { n: '구급상자', d: '체력 60 회복', c: 12, k: 1 }, drink: { n: '에너지 음료', d: '10초 동안 이동 속도 +30%', c: 9, k: 1 },
};
const TLK = Object.keys(TOOL), NK = ['nade', 'molo', 'ice', 'decoy', 'gl', 'acid'], NCOL = { nade: '#3f5a32', molo: '#d8702a', ice: '#7ad8ff', decoy: '#d8c040', gl: '#50565f', acid: '#b8ff3a' };
const tCnt = k => k === 'nade' ? P.gren : P.tl[k] | 0, tAdd = (k, n) => { if (k === 'nade') P.gren += n; else P.tl[k] = (P.tl[k] | 0) + n; };
function nextTool() { if (!running) return; const i = TLK.indexOf(P.tool); for (let k = 1; k <= TLK.length; k++) { const t = TLK[(i + k) % TLK.length]; if (tCnt(t) > 0) { P.tool = t; SND.play('tick'); break; } } hud(); }
function useTool() {
  if (!running || P.dead > 0) return; const k = P.tool;
  if (tCnt(k) <= 0) { SND.play('nope'); showHint(TOOL[k].n + ' 없음 · 작업대에서 살 수 있어'); nextTool(); return; }
  if (k === 'heal') { if (P.hp >= P.max) { showHint('체력이 이미 가득해'); return; } P.hp = Math.min(P.max, P.hp + 60); popAt(P.x, P.y - .8, '+60', '#7affc4'); SND.play('heal'); }
  else if (k === 'drink') { P.drinkT = 10; SND.play('heal'); popAt(P.x, P.y - .8, '속도 UP', '#7ae8ff'); }
  else throwN(k, 1);
  tAdd(k, -1); if (tCnt(k) <= 0 && k !== 'nade') nextTool(); hud();
}
function throwN(k, m) {
  const [wx, wy] = TOUCH ? [P.x + Math.cos(P.ang) * 6, P.y + Math.sin(P.ang) * 6] : S2W(mouse.x, mouse.y), d = clamp(dist(P.x, P.y, wx, wy), 1.5, 9), v = d * (k === 'nade' ? 1.4 : 1.75);
  const e = { x: r1(P.x + Math.cos(P.ang) * .5), y: r1(P.y + Math.sin(P.ang) * .5), vx: r1(Math.cos(P.ang) * v), vy: r1(Math.sin(P.ang) * v), m: m * CM().nade };
  SND.play('reload'); if (isG()) NFN.ev({ k: 'nd', tk: k, ...e }); else nades.push({ ...e, k, z: .4, vz: 4, t: 0, rot: 0 });
}
function nadeEnd(n) {
  const k = n.k || 'nade', m = n.m || 1;
  if (k === 'nade') { if (n.t < 1.15) return false; boom(n.x, n.y, 3, 150 * perk.dmg * m); return true; }
  if (k === 'gl') { if (n.t < .85 && !Z.some(z => z.hp > 0 && dist(z.x, z.y, n.x, n.y) < z.r + .25)) return false; boom(n.x, n.y, 2.3, n.m); return true; }
  if (n.t < (k === 'acid' ? .95 : .7)) return false;
  if (k === 'molo') { zone('fire', n.x, n.y, 1.9 + (m > 1.5 ? .9 : 0), 6, 24 * m * (1 + .12 * (day - 1))); gsnd('fireb'); }
  if (k === 'ice') { zone('ice', n.x, n.y, 3, 1.2); gsnd('ice'); for (const z of Z) if (z.hp > 0 && dist(z.x, z.y, n.x, n.y) < 3) { z.frz = isB(z.t) ? 1.5 : 4; hurtZ(z, 15, 0, 0, true); } }
  if (k === 'decoy') { zone('decoy', n.x, n.y, 9, 8, m); gsnd('alarm'); }
  if (k === 'acid') zone('acid', n.x, n.y, 1.7, 7);
  return true;
}
// ───────────────── 바닥 장판 ─────────────────
const ZK = ['fire', 'ice', 'acid', 'decoy', 'heal', 'warn', 'spk'];
function zone(k, x, y, r, life, v) { zones.push({ k, x, y, r, life, v: v || 0, t: 0, tk: 0 }); }
function packZones() { const o = []; for (const q of zones.slice(0, 40)) o.push(ZK.indexOf(q.k), Math.round(q.x * 10), Math.round(q.y * 10), Math.round(q.r * 10), Math.round((q.life - q.t) * 10)); return o; }
function unpackZones(a) { const old = zones, nw = []; for (let i = 0; i < a.length; i += 5) { const k = ZK[a[i]], x = a[i + 1] / 10, y = a[i + 2] / 10, o = old.find(q => q.k === k && q.x === x && q.y === y); if (o) { nw.push(o); continue; } nw.push({ k, x, y, r: a[i + 3] / 10, life: a[i + 4] / 10, t: 0, tk: 0, v: 0 }); } zones = nw; }
function healP(q, n) { if (q === P) { if (P.dead <= 0) P.hp = Math.min(P.max, P.hp + n); } else NFN.to(q.id, { k: 'heal', n }); }
function hurtNear(x, y, r, d) { for (const q of allP()) if (q.dead <= 0 && dist(x, y, q.x, q.y) < r) { if (q === P) hurtP(Math.round(d), { x, y }); else NFN.to(q.id, { k: 'hurt', d: Math.round(d), x: r1(x), y: r1(y) }); } }
function hurtStruct(x, y, r, d) { for (let yy = Math.floor(y - r); yy <= y + r; yy++) for (let xx = Math.floor(x - r); xx <= x + r; xx++) { if (!inMap(xx, yy)) continue; const s = struct[idx(xx, yy)]; if (s && dist(x, y, xx + .5, yy + .5) < r) { s.hp -= d; s.hitT = .2; if (s.hp <= 0) breakStruct(xx, yy); } } }
function updZones(dt) {
  for (let i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) { const f = later[i].f; later.splice(i, 1); f(); } }
  for (let i = zones.length - 1; i >= 0; i--) {
    const q = zones[i]; q.t += dt; q.tk -= dt; const tick = q.tk <= 0; if (tick) q.tk = .5;
    if (q.k === 'fire') for (const z of Z) if (z.hp > 0 && !z.air && dist(z.x, z.y, q.x, q.y) < q.r + z.r * .5) { z.burn = Math.max(z.burn || 0, .7); z.bd = q.v; }
    if (q.k === 'acid' && tick) hurtNear(q.x, q.y, q.r, 6 * dmS());
    if (q.k === 'heal' && tick) for (const p of allP()) if (p.dead <= 0 && dist(p.x, p.y, q.x, q.y) < q.r) healP(p, 4);
    if (q.t >= q.life) { zones.splice(i, 1); if (q.k === 'decoy') boom(q.x, q.y, 2.4, 110 * perk.dmg * (q.v || 1)); if (q.k === 'spk') { boom(q.x, q.y, 3.6, 130 * (1 + .22 * (day - 1)) * perk.dmg); for (const z of Z) if (z.hp > 0 && !isB(z.t) && dist(z.x, z.y, q.x, q.y) < 5) z.stun = 1.4; } }
  }
}
function nearDecoy(z) { if (isB(z.t)) return null; let b = null, bd = 99; for (const q of zones) if (q.k === 'decoy' || q.k === 'spk') { const d = dist(z.x, z.y, q.x, q.y); if (d < bd && d < (q.k === 'spk' ? 14 : 9) && los(z.x, z.y, q.x, q.y)) { bd = d; b = q; } } return b; }
// ───────────────── 좀비 도감·웨이브 ─────────────────
const ZINFO = {
  walker: { n: '일반 좀비', d: '느리지만 떼로 몰려온다', w: '아무 총이나' }, runner: { n: '질주 좀비', d: '약하지만 아주 빠르다', w: '연사 무기, 가시덫' }, crawl: { n: '기는 좀비', d: '작고 낮아서 맞히기 어렵다', w: '산탄총, 화염' },
  tank: { n: '덩치 좀비', d: '포탑 탄이 절반만 박힌다', w: '저격소총, 폭발' }, boom: { n: '폭탄 좀비', d: '죽으면 터져서 주변 구조물까지 부순다', w: '멀리서 먼저 처리' }, spit: { n: '산성 좀비', d: '멀리서 포탑과 벽을 녹인다', w: '직접 나가서 잡기' },
  shield: { n: '방패 좀비', d: '앞에서 맞은 총알을 막는다', w: '옆·뒤 공격, 폭발, 화염' }, stalk: { n: '잠복 좀비', d: '거의 안 보이고 포탑이 못 알아챈다', w: '가까이 왔을 때, 불태우기' }, scream: { n: '비명 좀비', d: '소리를 질러 주변 좀비를 빠르게 만든다', w: '최우선으로 처리' },
  leap: { n: '도약 좀비', d: '벽을 뛰어넘어 덮친다', w: '벽 안쪽에도 포탑' }, split: { n: '분열 좀비', d: '죽으면 기는 좀비 셋으로 나뉜다', w: '화염, 폭발' },
  boss: { n: '교장', d: '벽을 부수며 돌진하고 땅을 내리찍는다', w: '빨간 표시가 뜨면 옆으로 피하기' }, boss2: { n: '급식 대왕', d: '산성 급식을 던지고 새끼들을 부른다', w: '움직이면서 쏘기' },
};
const ZSH = { boom: '#8a3a1e', shield: '#2c3e52', stalk: '#2a2740', scream: '#8a7a9a', leap: '#5a1e1e', split: '#6a3a5a', crawl: '#4a3428', boss2: '#4a5a1e' };
const WV = [['walker', 1, 10, -.45], ['runner', 2, 2.6, .15], ['crawl', 2, 1.2, .1], ['tank', 3, .7, .12], ['boom', 3, .9, .08], ['spit', 4, .9, .08], ['shield', 5, .9, .1], ['stalk', 6, .8, .08], ['scream', 6, .35, .04], ['leap', 7, 1, .1], ['split', 8, .7, .08]];
const newOf = n => WV.filter(w => w[1] === n).map(w => w[0]), bossOf = n => n % 5 ? [] : n === 5 ? ['boss'] : n === 10 ? ['boss2'] : ['boss', 'boss2'];
function waveList(n, cnt) {
  const W2 = WV.filter(w => n >= w[1]).map(w => [w[0], Math.max(1.5 * (w[0] === 'walker'), w[2] + w[3] * (n - w[1]))]); const tot = W2.reduce((a, w) => a + w[1], 0), L = [];
  for (const t of newOf(n)) if (n > 1) L.push(t, t); while (L.length < cnt) { let r = Math.random() * tot; for (const [t, w] of W2) if ((r -= w) <= 0) { L.push(t); break; } } return shuffle(L);
}
const zSpd = z => (z.rush > 0 ? 1.55 : 1) * (z.frz > 0 ? .12 : 1) * (z.wire > 0 ? .5 : 1);
function burnFx(z, dt) { if (Math.random() < dt * 14) parts.push({ x: z.x + rnd(-.2, .2), y: z.y + rnd(-.2, .2), vx: rnd(-.3, .3), vy: rnd(-1.6, -.8), life: rnd(.25, .5), t: 0, c: pick(['#ffb347', '#ff7a2a', '#ffe08a']), s: rnd(.08, .16), type: 'spark' }); }
function zTick(z, dt, d) {
  z.frz -= dt; z.rush -= dt; z.wire -= dt; z.scd = (z.scd ?? rnd(2, 4)) - dt;
  if (z.burn > 0) { z.burn -= dt; z.hp -= (z.bd || 14) * dt * (isB(z.t) ? .6 : 1); burnFx(z, dt); if (z.hp <= 0) { killZ(z); return true; } }
  if (z.stun > 0) { z.stun -= dt; z.vx *= Math.pow(.02, dt); z.vy *= Math.pow(.02, dt); moveCircle(z, z.x + z.vx * dt, z.y + z.vy * dt); return true; }
  if (z.air > 0) { z.air -= dt; const k = 1 - Math.max(0, z.air) / .45; z.x = lerp(z.l0[0], z.l1[0], k); z.y = lerp(z.l0[1], z.l1[1], k); if (z.air <= 0) { z.air = 0; hurtNear(z.x, z.y, .9, d.dmg * dmS()); SND.play('hit', .5, pan(z.x)); } return true; }
  if (z.frz > 0) return false;
  if (z.t === 'scream' && z.scd <= 0) { const L = Z.filter(o => o !== z && o.hp > 0 && dist(o.x, o.y, z.x, z.y) < 7.5); if (L.length < 2) z.scd = 1; else { z.scd = 7; z.stun = .5; for (const o of L) o.rush = 4; ring(z.x, z.y, 7, '#d8c0ff'); gfx('ring', z.x, z.y, 7, '#d8c0ff'); gsnd('scream'); } }
  if (z.t === 'leap' && z.scd <= 0) {
    let to = null; for (const q of allP()) if (q.dead <= 0) { const dd = dist(z.x, z.y, q.x, q.y); if (dd > 1.8 && dd < 4.8 && los(z.x, z.y, q.x, q.y)) to = [q.x, q.y]; }
    if (!to) { const ax = Math.cos(z.ang), ay = Math.sin(z.ang), cx = Math.floor(z.x + ax * .9), cy = Math.floor(z.y + ay * .9), s = inMap(cx, cy) && struct[idx(cx, cy)]; if (s && BK[s.type].solid) for (let k = 1.6; k < 4; k += .4) { const X = z.x + ax * k, Y = z.y + ay * k; if (!solidAt(Math.floor(X), Math.floor(Y))) { to = [X, Y]; break; } } }
    if (to) { z.l0 = [z.x, z.y]; z.l1 = to; z.air = .45; z.scd = rnd(3, 5); return true; } z.scd = .3;
  }
  if (z.t === 'boss') {
    if (z.chT > 0) { z.chT -= dt; const nx = z.x + Math.cos(z.chA) * 11 * dt, ny = z.y + Math.sin(z.chA) * 11 * dt; hurtStruct(nx, ny, 1.3, 900 * dt); if (!z.chH) for (const q of allP()) if (q.dead <= 0 && dist(q.x, q.y, nx, ny) < 1.4) { z.chH = 1; hurtNear(nx, ny, 1.5, 32 * dmS()); } moveCircle(z, nx, ny); shake = Math.max(shake, .3); if (Math.random() < dt * 40) parts.push({ x: z.x, y: z.y + .5, vx: rnd(-1, 1), vy: rnd(-1, 1), life: .7, t: 0, c: '#b0a898', s: .22, type: 'smoke' }); return true; }
    if (z.act) { z.act.t -= dt; if (z.act.t <= 0) { if (z.act.k === 'ch') { z.chT = .75; z.chH = 0; } else { boomFx(z.x, z.y, 3); hurtNear(z.x, z.y, 3.1, 28 * dmS()); hurtStruct(z.x, z.y, 3.1, 170 * dmS()); } z.act = null; } return true; }
    if (z.scd <= 0) { let q = null, bd = 13; for (const p of allP()) if (p.dead <= 0) { const dd = dist(p.x, p.y, z.x, z.y); if (dd < bd) { bd = dd; q = p; } }
      let near = 0; for (let yy = -2; yy <= 2; yy++) for (let xx = -2; xx <= 2; xx++) { const X = Math.floor(z.x) + xx, Y = Math.floor(z.y) + yy; if (inMap(X, Y) && struct[idx(X, Y)]) near++; }
      if ((q && bd < 3) || near > 2) { z.act = { k: 'sl', t: .85 }; zone('warn', z.x, z.y, 3, .85); z.scd = 5; gsnd('boss'); }
      else if (q && los(z.x, z.y, q.x, q.y)) { z.chA = z.ang = Math.atan2(q.y - z.y, q.x - z.x); for (let k = 1; k < 9; k += 1.6) zone('warn', z.x + Math.cos(z.chA) * k, z.y + Math.sin(z.chA) * k, .9, .8); z.act = { k: 'ch', t: .8 }; z.scd = 7; gsnd('boss'); } else z.scd = 1; }
  }
  if (z.t === 'boss2' && z.scd <= 0) {
    z.scd = 5.5; z.sn = (z.sn || 0) + 1; const T2 = allP().filter(q => q.dead <= 0 && dist(q.x, q.y, z.x, z.y) < 14); const tg = T2.length ? pick(T2) : dist(z.x, z.y, gen.x, gen.y) < 14 ? { x: gen.x + 1, y: gen.y + 3 } : null;
    if (tg) { gsnd('spit'); for (let k = 0; k < 3; k++) { const X = tg.x + rnd(-1.6, 1.6) * (k ? 1.4 : .3), Y = tg.y + rnd(-1.6, 1.6) * (k ? 1.4 : .3); zone('warn', X, Y, 1.7, .95); nades.push({ x: z.x, y: z.y, vx: (X - z.x) / .95, vy: (Y - z.y) / .95, z: 1, vz: 6, t: 0, rot: 0, k: 'acid' }); } }
    if (z.sn % 2 === 0) { ring(z.x, z.y, 2.5, '#b8ff3a'); for (let k = 0; k < 4; k++) spawnZ('crawl', z.max / ZT.boss2.hp, { x: z.x + rnd(-1.2, 1.2), y: z.y + rnd(-1.2, 1.2) }); }
  }
  return false;
}
function hurtMod(z, dmg, dx, dy) {
  if (z.frz > 0) dmg *= 1.25;
  if (z.t === 'shield' && !(z.stun > 0) && Math.hypot(dx, dy) < 1.5 && dx * Math.cos(z.ang) + dy * Math.sin(z.ang) < -.35) { dmg *= .2; SND.play('metal', .35, pan(z.x)); for (let i = 0; i < 3; i++) parts.push({ x: z.x - dx * .4, y: z.y - dy * .4, vx: rnd(-3, 3), vy: rnd(-3, 3), life: .25, t: 0, c: '#ffe08a', s: .06, type: 'spark' }); }
  return dmg;
}
function onKill(z) { META.seen[z.t] = (META.seen[z.t] | 0) + 1; META.kills++; if (z.t === 'boom') SND.play('hit'); }
function onKillHost(z) {
  const w = z.lh || (ROLE === 'solo' ? 'me' : ''); if (w) ST.by[w] = (ST.by[w] | 0) + 1;
  if (z.t === 'boom') { const { x, y } = z; later.push({ t: .12, f: () => { boom(x, y, 2.4, 90); hurtNear(x, y, 2.2, 14 * dmS()); hurtStruct(x, y, 2.3, 90 * dmS()); } }); }
  if (z.t === 'split') for (let k = 0; k < 3; k++) spawnZ('crawl', z.max / ZT.split.hp, { x: z.x + rnd(-.3, .3), y: z.y + rnd(-.3, .3) });
  if (z.elite) drops.push({ x: z.x, y: z.y, vx: 0, vy: 0, k: Math.random() < .5 ? 'h' : 'n', t: 0 });
  if (Math.random() < .015) drops.push({ x: z.x, y: z.y, vx: rnd(-1, 1), vy: rnd(-1, 1), k: 'h', t: 0 });
}
function gotDrop(k) { if (k === 'h') { P.hp = Math.min(P.max, P.hp + 25); popAt(P.x, P.y - .8, '+25', '#7affc4'); SND.play('heal'); } else if (k === 'n') { P.gren++; popAt(P.x, P.y - .8, '수류탄 +1', '#ffd166'); SND.play('pick'); } else { if (k === 'c') ST.coin++; SND.play(k === 'c' ? 'coin' : 'pick'); bumpRes(k); } }
// ───────────────── 효과 ─────────────────
function ring(x, y, r, c) { for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, v = r * 3.2; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .5, t: 0, c, s: .09, type: 'spark' }); } }
function boomFx(x, y, r) { ring(x, y, r, '#d8c8a8'); shake = Math.min(1.4, shake + .9); gfx('slam', x, y, r); gsnd('slam'); for (let i = 0; i < 12; i++) parts.push({ x: x + rnd(-r, r) * .6, y: y + rnd(-r, r) * .6, vx: rnd(-1, 1), vy: rnd(-1, 1), life: 1, t: 0, c: '#a89a88', s: .3, type: 'smoke' }); }
function gfx(f, x, y, r, c) { if (isH()) NFN.toAll({ k: 'fx', f, x: r1(x), y: r1(y), r: r1(r), c: c || '' }); }
function boltFx(x, y, x2, y2, c = '150,220,255') { const n = Math.max(3, Math.ceil(dist(x, y, x2, y2) * 2.2)), P2 = [[x, y]], nx = -(y2 - y), ny = x2 - x, l = Math.hypot(nx, ny) || 1; for (let i = 1; i < n; i++) { const o = rnd(-.22, .22); P2.push([lerp(x, x2, i / n) + nx / l * o, lerp(y, y2, i / n) + ny / l * o]); } P2.push([x2, y2]); bolts.push({ p: P2, t: 0, c }); if (bolts.length > 50) bolts.shift(); flashes.push({ x: x2, y: y2, a: 0, t: 0, life: .06, s: .5 }); }
function flameFx(x, y, a, r) { for (let i = 0; i < 4; i++) { const b = a + rnd(-.22, .22), v = r * rnd(2, 2.9); parts.push({ x, y, vx: Math.cos(b) * v, vy: Math.sin(b) * v, life: rnd(.25, .45), t: 0, c: pick(['#ffb347', '#ff7a2a', '#ffe08a', '#ff4a1a']), s: rnd(.1, .22), type: 'fire' }); } }
function spFxNet(t) { const [x, y, x2, y2, own, snd] = t; if (snd === 'flame') { flameFx(x, y, Math.atan2(y2 - y, x2 - x), dist(x, y, x2, y2)); return true; } if (snd === 'bolt') { boltFx(x, y, x2, y2); SND.play('zap2', clamp(1 - dist(x, y, P.x, P.y) / 14, .05, .5), pan(x)); return true; } return false; }
function chain(x, y, a, cone, range, n, dmg, own, byP) {
  let best = null, bd = range; for (const z of Z) if (z.hp > 0) { const d = dist(x, y, z.x, z.y); if (d >= bd || !los(x, y, z.x, z.y)) continue; if (cone && Math.abs(((Math.atan2(z.y - y, z.x - x) - a + 9.4248) % 6.2832) - 3.1416) > cone) continue; if (!byP && z.t === 'stalk' && d > 3) continue; bd = d; best = z; }
  if (!best) return false; const hit = new Set(); let cx = x, cy = y, z = best, D = dmg;
  for (let k = 0; k < n && z; k++) { boltFx(cx, cy, z.x, z.y); if (isH() && netTr.length < 60) netTr.push([r1(cx), r1(cy), r1(z.x), r1(z.y), own, 'bolt']); hit.add(z); cx = z.x; cy = z.y; if (!isG()) { z.lh = own; z.stun = isB(z.t) ? 0 : Math.max(z.stun || 0, .12); hurtZ(z, D, 2, 0, byP); } D *= .85; let nb = null, nd = 3.2; for (const o of Z) if (o.hp > 0 && !hit.has(o)) { const d = dist(cx, cy, o.x, o.y); if (d < nd) { nd = d; nb = o; } } z = nb; }
  return true;
}
function spFire(k, x, y, a, dmg, range, own) {
  if (k === 'flame') { flameFx(x, y, a, range); if (isH() && netTr.length < 60) netTr.push([r1(x), r1(y), r1(x + Math.cos(a) * range), r1(y + Math.sin(a) * range), own, 'flame']); if (!isG()) { for (const z of Z) if (z.hp > 0) { const d = dist(x, y, z.x, z.y); if (d > range + z.r) continue; const da = Math.abs(((Math.atan2(z.y - y, z.x - x) - a + 9.4248) % 6.2832) - 3.1416); if (da > .3 + .3 / Math.max(.5, d) || !los(x, y, z.x, z.y)) continue; z.lh = own; z.burn = 2; z.bd = Math.max(12, dmg * 2.2); z.hp -= dmg * (isB(z.t) ? .7 : 1); z.hitT = .04; if (z.hp <= 0) killZ(z); } for (let t = .5; t < range; t += .5) { const cx = Math.floor(x + Math.cos(a) * t), cy = Math.floor(y + Math.sin(a) * t); if (!inMap(cx, cy) || tile[idx(cx, cy)] === T.WALL) break; if (obj[idx(cx, cy)]) { hitObject(cx, cy, dmg, cx + .5, cy + .5); break; } } } }
  if (k === 'gl' && !isG()) nades.push({ x, y, vx: Math.cos(a) * 14, vy: Math.sin(a) * 14, z: .5, vz: 3.5, t: 0, rot: 0, k: 'gl', m: dmg });
  if (k === 'tesla' && !chain(x, y, a, .5, range, 6, dmg, own, true)) boltFx(x, y, x + Math.cos(a) * 4, y + Math.sin(a) * 4);
  if (k === 'bat' && !isG()) { for (const z of Z) if (z.hp > 0 && dist(x, y, z.x, z.y) < 1.9 + z.r && Math.abs(((Math.atan2(z.y - y, z.x - x) - a + 9.4248) % 6.2832) - 3.1416) < 1.1) { z.lh = own; if (!isB(z.t)) z.stun = .35; hurtZ(z, dmg, Math.cos(a) * 1.6, Math.sin(a) * 1.6, true); if (z.hp <= 0 && own === P.id) META.bat = (META.bat | 0) + 1; } const cx = Math.floor(x + Math.cos(a)), cy = Math.floor(y + Math.sin(a)); if (inMap(cx, cy) && obj[idx(cx, cy)]) hitObject(cx, cy, dmg, cx + .5, cy + .5); }
}
function melee() { if (!running || P.dead > 0 || P.batC > 0) return; P.batC = .55; P.batT = .22; SND.play('swing'); const d = 38 * (1 + .18 * (day - 1)) * CM().dmg; spFire('bat', P.x, P.y, P.ang, d, 2, P.id); if (isG()) NFN.ev({ k: 'sh', L: [[r1(P.x), r1(P.y), [Math.round(P.ang * 100) / 100], Math.round(d), 2, 9, 'swing', 'bat']] }); }
// ───────────────── 스킬 ─────────────────
function useSkill() {
  if (!running || P.dead > 0 || paused) return; const C = CH[P.ch]; if (P.sk > 0) { SND.play('nope'); showHint(`${C.s} · ${Math.ceil(P.sk)}초 뒤`, .8); return; }
  P.sk = C.cd * (perk.cd || 1); ST.skill++; const [wx, wy] = TOUCH ? [P.x + Math.cos(P.ang) * 5, P.y + Math.sin(P.ang) * 5] : S2W(mouse.x, mouse.y); popAt(P.x, P.y - 1, C.s, '#ffd166'); SND.play('skill');
  if (P.ch === 'track') { let a = P.ang; if (Math.hypot(P.vx, P.vy) > 1) a = Math.atan2(P.vy, P.vx); P.dashA = a; P.dashT = .24; P.inv = .45; }
  if (P.ch === 'archer') P.rapT = 5; if (P.ch === 'chem') throwN('molo', 1.6);
  if (isG()) NFN.ev({ k: 'sk', ch: P.ch, x: r1(P.x), y: r1(P.y), tx: r1(wx), ty: r1(wy) }); else hostSkill(P.ch, P, { tx: wx, ty: wy }); hud();
}
function hostSkill(ch, q, e = {}) {
  if (ch === 'hayun') { const a = Math.atan2((e.ty ?? q.y) - q.y, (e.tx ?? q.x) - q.x); let d = Math.min(7, dist(q.x, q.y, e.tx ?? q.x, e.ty ?? q.y)); while (d > .4 && solidAt(Math.floor(q.x + Math.cos(a) * d), Math.floor(q.y + Math.sin(a) * d))) d -= .3; const x = q.x + Math.cos(a) * d, y = q.y + Math.sin(a) * d; zone('spk', x, y, 14, 7); ring(x, y, 7, '#ff4a55'); gfx('ring', x, y, 7, '#ff4a55'); gsnd('alarm'); }
  if (ch === 'leader') { P.bufT = 8; NFN.toAll({ k: 'buf' }); ring(q.x, q.y, 6, '#ffd166'); gfx('ring', q.x, q.y, 6, '#ffd166'); }
  if (ch === 'track') { for (let k = 0; k < 6; k++) later.push({ t: k * .045, f: () => { for (const z of Z) if (z.hp > 0 && dist(z.x, z.y, q.x, q.y) < 1.1 + z.r && !(z.stun > .5)) { if (!isB(z.t)) z.stun = 1.3; z.lh = q.id; hurtZ(z, 25 + day * 4, 0, 0, true); } } }); }
  if (ch === 'eng') { const cx = Math.floor(q.x), cy = Math.floor(q.y); let b = null, bd = 99; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (canPlace(cx + x, cy + y, 'drone', q)) { const d = Math.abs(dist(cx + x + .5, cy + y + .5, q.x, q.y) - 1.2); if (d < bd) { bd = d; b = [cx + x, cy + y]; } } if (b) { doBuild(BK.drone, b[0], b[1], 'eng'); const s = struct[idx(b[0], b[1])]; s.ttl = 20; s.lv = 1 + Math.min(4, day / 3 | 0); } }
  if (ch === 'medic') { for (const p of allP()) if (p.dead <= 0 && dist(p.x, p.y, q.x, q.y) < 7) healP(p, 45); zone('heal', q.x, q.y, 3.2, 6); gen.hp = Math.min(gen.max, gen.hp + 120); ring(q.x, q.y, 5, '#7affc4'); gfx('ring', q.x, q.y, 5, '#7affc4'); gsnd('heal'); }
  if (ch === 'judo') { boomFx(q.x, q.y, 3.8); for (const z of Z) if (z.hp > 0) { const d = dist(z.x, z.y, q.x, q.y); if (d < 3.8 + z.r) { z.lh = q.id; if (!isB(z.t)) { z.stun = 1.6; z.vx = (z.x - q.x) / (d || 1) * 9; z.vy = (z.y - q.y) / (d || 1) * 9; } hurtZ(z, 60 * (1 + .3 * (day - 1)), 0, 0, true); } } }
}
function hostEvX(e, q) {
  if (e.k === 'sk') hostSkill(e.ch, Object.assign(q, { x: e.x, y: e.y }), e); else if (e.k === 'ping') addPing(e.x, e.y, e.u); else if (e.k === 'ra') repAll(q); else return false; return true;
}
function guestToX(e) {
  if (e.k === 'heal') { if (P.dead <= 0) { P.hp = Math.min(P.max, P.hp + e.n); if (e.n > 10) { popAt(P.x, P.y - .8, '+' + e.n, '#7affc4'); SND.play('heal'); } } }
  else if (e.k === 'buf') { P.bufT = 8; popAt(P.x, P.y - .8, '집중 사격!', '#ffd166'); } else if (e.k === 'fx') { if (e.f === 'slam') { ring(e.x, e.y, e.r, '#d8c8a8'); shake = Math.min(1.4, shake + .8); } else ring(e.x, e.y, e.r, e.c); }
  else if (e.k === 'ping') pings.push({ x: e.x, y: e.y, t: 0, u: e.u }), SND.play('tick'); else return false; return true;
}
function plTick(dt) {
  for (const k of ['sk', 'bufT', 'rapT', 'dashT', 'drinkT', 'acidT', 'batT', 'batC']) if (P[k] > 0) P[k] -= dt;
  for (const q of zones) if (q.k === 'acid' && dist(P.x, P.y, q.x, q.y) < q.r) P.acidT = .3;
  const m = CM(); if (m.regen && P.dead <= 0 && P.hp < P.max && performance.now() - lastHurt > 2500) P.hp = Math.min(P.max, P.hp + m.regen * dt);
  if (P.dashT > 0) parts.push({ x: P.x, y: P.y, vx: 0, vy: 0, life: .3, t: 0, c: CH[P.ch].col[0], s: .4, type: 'dust' });
  if (hurtDir) { hurtDir.t -= dt; if (hurtDir.t <= 0) hurtDir = null; } for (let i = pings.length - 1; i >= 0; i--) { pings[i].t += dt; if (pings[i].t > 5) pings.splice(i, 1); }
  for (let i = bolts.length - 1; i >= 0; i--) { bolts[i].t += dt; if (bolts[i].t > .16) bolts.splice(i, 1); }
}
// ───────────────── 건설물 ─────────────────
const CATN = ['방어', '공격', '지원'];
function setCat(i) { if (!running) return; bCat = i; selBuild(null); buildBar(); SND.play('tick'); }
function catTabs(B) { const d = document.createElement('div'); d.className = 'cats'; CATN.forEach((n, i) => { const b = document.createElement('button'); b.textContent = n; b.className = i === bCat ? 'on' : ''; b.onclick = () => setCat(i); d.appendChild(b); }); const k = document.createElement('span'); k.textContent = 'Z'; d.appendChild(k); B.appendChild(d); }
const tMul = s => (1 + .35 * ((s.lv || 1) - 1)) * perk.tur * (1 + .15 * tm.tur);
function structTick(s, i, dt) {
  const x = i % MW + .5, y = ((i / MW) | 0) + .5, lv = s.lv || 1;
  if (s.type === 'drone') { s.ttl -= dt; s.hp = Math.min(s.hp, s.max * Math.max(.02, s.ttl / 20)); if (s.ttl <= 0) breakStruct(i % MW, (i / MW) | 0); return; }
  if (s.type === 'flamet') {
    s.fireT -= dt; let b = null, bd = 3.4 + lv * .25; for (const z of Z) if (z.hp > 0) { const d = dist(x, y, z.x, z.y); if (d < bd && !(z.t === 'stalk' && d > 2.5) && los(x, y, z.x, z.y)) { bd = d; b = z; } }
    if (b) { const a = Math.atan2(b.y - y, b.x - x); s.ang = angLerp(s.ang, a, Math.min(1, dt * 7)); if (s.fireT <= 0) { s.fireT = .12; spFire('flame', x + Math.cos(s.ang) * .5, y + Math.sin(s.ang) * .5, s.ang, 3.4 * tMul(s), 3.6 + lv * .25, ''); if (Math.random() < .3) SND.play('flame', clamp(.8 - dist(x, y, P.x, P.y) / 14, .03, .5), pan(x)); } }
  }
  if (s.type === 'teslat') { s.fireT -= dt; if (s.fireT <= 0) { if (chain(x, y - .3, 0, 0, 5.4 + lv * .4, 3 + lv, 26 * tMul(s), '', false)) { s.fireT = 1.5 / (1 + .15 * (lv - 1)); SND.play('zap2', clamp(1 - dist(x, y, P.x, P.y) / 14, .05, .7), pan(x)); } else s.fireT = .25; } }
  if (s.type === 'med') { s.fireT -= dt; if (s.fireT <= 0) { s.fireT = .5; for (const q of allP()) if (q.dead <= 0 && q.hp < q.max && dist(q.x, q.y, x, y) < 3.4) { healP(q, 1.5 + lv); if (Math.random() < .5) parts.push({ x: q.x + rnd(-.3, .3), y: q.y, vx: 0, vy: -1.2, life: .7, t: 0, c: '#7affc4', s: .1, type: 'spark' }); } } }
  if (s.type === 'fixer') { s.fireT -= dt; if (s.fireT <= 0) { s.fireT = .5; const cx = i % MW, cy = (i / MW) | 0; for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) { if (!inMap(cx + xx, cy + yy)) continue; const o = struct[idx(cx + xx, cy + yy)]; if (o && o.type !== 'drone' && o.hp < o.max) { o.hp = Math.min(o.max, o.hp + 3 + 2.5 * lv); if (Math.random() < .3) parts.push({ x: cx + xx + rnd(.2, .8), y: cy + yy + .3, vx: 0, vy: -.8, life: .5, t: 0, c: '#ffd166', s: .07, type: 'spark' }); } } } }
}
function repAll(q) {
  let w = 0, c = 0, n = 0; const L = []; for (let i = 0; i < MW * MH; i++) { const s = struct[i]; if (!s || (s.type === 'gate' && s.i0 !== i) || s.hp >= s.max * .99 || s.type === 'drone' || dist(i % MW, (i / MW) | 0, q.x, q.y) > 10) continue; const b = BK[s.type].cost, m = (1 - s.hp / s.max) * .6, a = (b.w || 0) * m, d = (b.s || 0) * m; if (Math.ceil(w + a) > res.w || Math.ceil(c + d) > res.s) continue; w += a; c += d; L.push(s); }
  if (!L.length) { const t = '고칠 게 없거나 재료가 모자라'; if (q === P) showHint(t); return; } res.w -= Math.ceil(w); res.s -= Math.ceil(c); for (const s of L) { s.hp = s.max; s.born = .05; } gsnd('build'); if (q === P) showHint(`구조물 ${L.length}개 수리 완료`); hud();
}
function repairAll() { if (!running) return; if (isG()) NFN.ev({ k: 'ra' }); else repAll(P); }
function skipDay() { if (!running || phase !== 'day') return; if (isG()) { showHint('밤 시작은 방장만 할 수 있어'); return; } if (TUT.on) { showHint('훈련을 끝내거나 건너뛰면 시작할 수 있어'); return; } if (phaseT < 5) return; const b = Math.min(30, Math.floor(phaseT * .25)); res.c += b; phaseT = 3; popAt(P.x, P.y - 1, '조기 시작 +' + b + ' 코인', '#ffd166'); gsnd('siren'); hud(); }
function addPing(x, y, u) { pings.push({ x, y, t: 0, u }); SND.play('tick'); if (isH()) NFN.toAll({ k: 'ping', x: r1(x), y: r1(y), u }); }
function sendPing() { if (!running) return; const [x, y] = S2W(mouse.x, mouse.y); if (isG()) NFN.ev({ k: 'ping', x: r1(x), y: r1(y) }); else addPing(x, y, P.id); }
// ───────────────── 맵 확장 ─────────────────
let props = [];
function bigMap(rect, bld) {
  bld(70, 20, 84, 28); rect(76, 28, 78, 28, T.FLOOR); rect(70, 23, 70, 24, T.FLOOR); rect(84, 23, 84, 24, T.FLOOR); rect(66, 23, 69, 24, T.PAVE); // 도서관
  bld(51, 43, 57, 51); rect(51, 46, 51, 47, T.FLOOR); rect(50, 46, 50, 47, T.PAVE); // 과학실
  bld(41, 58, 45, 63); rect(45, 60, 45, 61, T.FLOOR); // 경비실
  bld(16, 34, 24, 38); rect(16, 36, 16, 36, T.FLOOR); rect(19, 34, 21, 34, T.FLOOR); // 매점
  rect(73, 29, 82, 29, T.PAVE);
}
function moreObjs() {
  for (let y = 21; y <= 27; y += 2) for (let x = 72; x <= 82; x++) if (x !== 77 && x % 4 !== 1 && y !== 23 && Math.random() < .85) addObj(x, y, 'shelf'); addObj(71, 26, 'pc'); addObj(71, 27, 'pc'); addObj(83, 21, 'safe');
  for (const [x, y] of [[53, 45], [55, 45], [53, 48], [55, 48]]) addObj(x, y, 'lab'); addObj(56, 50, 'drum'); addObj(52, 50, 'medbox'); addObj(56, 44, 'pc'); addObj(52, 44, 'shelf');
  addObj(42, 59, 'safe'); addObj(43, 62, 'ammo'); addObj(42, 62, 'pc'); for (let x = 18; x <= 22; x += 2) addObj(x, 37, 'shelf'); addObj(17, 35, 'vend'); addObj(23, 35, 'medbox'); addObj(23, 37, 'crate');
  for (let i = 0; i < 9; i++) addObj(ri(5, 21), ri(8, 19), 'mat'); addObj(18, 6, 'piano'); addObj(63, 5, 'safe'); addObj(43, 5, 'medbox'); addObj(55, 17, 'ammo'); for (const y of [13, 15]) for (let x = 56; x <= 62; x += 2) if (Math.random() < .6 && !obj[idx(x, y)]) addObj(x, y, 'pc');
  for (let i = 0; i < 12; i++) addObj(ri(59, 91), ri(40, 62), pick(['drum', 'tire', 'tire', 'drum'])); for (const [x, y] of [[27, 29], [59, 34], [84, 35], [16, 40], [50, 56], [87, 20]]) addObj(x, y, 'hydrant'); for (let x = 32; x < 64; x += 3) if (x < 44 || x > 51) addObj(x, 20, 'pot'); for (const [x, y] of [[24, 24], [67, 19], [2, 36], [93, 36], [60, 28]]) addObj(x, y, 'drum');
}
const PDEF = [['fountain', 41, 35, 3, 3], ['statue', 53, 35, 2, 2], ['bus', 62, 35, 5, 2], ['police', 31, 28, 3, 2], ['amb', 62, 28, 3, 2], ['cont', 87, 52, 4, 2, '#b04a3a'], ['cont', 87, 55, 4, 2, '#3a6a9a'], ['cont', 60, 62, 4, 2, '#4a8a5a'], ['kiosk', 34, 35, 3, 2], ['tent', 9, 45, 3, 3], ['tent', 14, 56, 3, 3], ['tent', 28, 45, 3, 3], ['bleach', 17, 40, 10, 1], ['tank', 25, 7, 3, 3], ['stage', 7, 5, 8, 2], ['counter', 74, 14, 9, 1], ['flag', 44, 20, 1, 1], ['bikes', 56, 20, 4, 1], ['tree', 27, 13, 2, 2], ['tree', 67, 11, 2, 2], ['tree', 86, 24, 2, 2], ['tree', 32, 60, 2, 2], ['play', 26, 35, 4, 3], ['truck', 5, 34, 4, 2]];
function placeProps() { props = PDEF.map(([k, x, y, w, h, c]) => ({ k, x, y, w, h, c })); for (const p of props) for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) { obj[idx(x, y)] = null; tile[idx(x, y)] = T.PROP; } if (miniBase) { const m = miniBase.getContext('2d'); m.fillStyle = 'rgba(220,190,130,.35)'; for (const p of props) m.fillRect(p.x * 150 / MW, p.y * 104 / MH, p.w * 150 / MW, p.h * 104 / MH); } }

// 끼임 방지: 가려고 하는데 못 움직이면 주변 물건을 부수고 다음 칸으로 밀어냄
function unstick(z, dt, target, tx, ty) {
  z.ck = (z.ck ?? 1.2) - dt; if (z.ck > 0) return; const m = z.cx0 == null ? 9 : dist(z.x, z.y, z.cx0, z.cy0); z.ck = 1.2; z.cx0 = z.x; z.cy0 = z.y; if (target || z.frz > 0 || z.slow > 0 || m > .3) { z.stk = 0; return; }
  z.stk = (z.stk | 0) + 1; const r = z.r > .5 ? 1.5 : 1.1; for (let yy = Math.floor(z.y - r); yy <= z.y + r; yy++) for (let xx = Math.floor(z.x - r); xx <= z.x + r; xx++) if (inMap(xx, yy) && obj[idx(xx, yy)]) hitObject(xx, yy, 150, xx + .5, yy + .5);
  if (z.stk > 1) { const l = Math.hypot(tx, ty) || 1; z.x += tx / l * Math.min(l, .9); z.y += ty / l * Math.min(l, .9); } if (z.stk > 8) { const q = pick(gates); z.x = (q.x0 + q.x1) / 2 + .5 + q.sx; z.y = (q.y0 + q.y1) / 2 + .5 + q.sy; z.stk = 0; }
}
