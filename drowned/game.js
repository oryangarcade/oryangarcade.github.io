// ===== 저장 =====
const KEY = 'oryang_deepsignal_v1';
const fresh = () => ({ money: 0, up: {}, gun: 'harpoon', guns: ['harpoon'], xp: 0, lv: 1, sk: {}, dex: {}, relay: 0, best: 0, dives: 0, quests: [], danger: 0, maxDanger: 0, tut: 0, mute: false, start: 0, bestHaul: 0, mid: [0, 0, 0], bonus: 0, fx1: 0, log: 0, port: { suit: 0, suits: [0], hull: 0, hulls: [0], up: {}, tank: [], slots: 4 } });
let save = fresh(); try { // 깨진 저장이 와도 켜지게: 모양이 다른 값은 기본값으로
  const kind = v => v === null ? 'null' : Array.isArray(v) ? 'arr' : typeof v === 'number' && !Number.isFinite(v) ? 'nan' : typeof v, o = JSON.parse(localStorage.getItem(KEY) || '{}') || {}, f = fresh(), fix = (d, s) => { for (const k in d) if (kind(s[k]) !== kind(d[k])) s[k] = d[k]; };
  save = Object.assign(fresh(), o); fix(f, save); fix(f.port, save.port); for (const k of ['set', 'st', 'ach', 'end']) if (k in save && kind(save[k]) !== 'object') delete save[k]; if (save.xg && !Array.isArray(save.xg)) delete save.xg; if (!Object.hasOwn(GUNS, save.gun)) save.gun = 'harpoon';
} catch (e) { }
// 같은 브라우저에서 창을 두 개 열면 두 번째 창은 따로 저장해서 원래 진행도를 덮어쓰지 않는다
let slotKey = KEY, tabCh = null; try { tabCh = new BroadcastChannel('drowned-tabs'); tabCh.onmessage = e => { if (e.data === 'hi' && slotKey === KEY) tabCh.postMessage('here'); else if (e.data === 'here') slotKey = KEY + '_2'; }; tabCh.postMessage('hi'); } catch (e) { }
const store = () => { try { localStorage.setItem(slotKey, JSON.stringify(save)); } catch (e) { } ACC.push(); };
for (const k in save.sk) if (!TREE[k]) delete save.sk[k];
const up = k => save.up[k] || 0, sk = k => save.sk[k] || 0, xpNeed = l => 60 + l * 45 + l * l * 11;
const won = n => { n = Math.round(n); return n >= 1e8 ? (n / 1e8).toFixed(2) + '억' : n >= 1e5 ? (n / 1e4).toFixed(n >= 1e6 ? 0 : 1) + '만' : n.toLocaleString(); };
const dexCount = () => Object.keys(save.dex).length;
// ===== 상태 =====
const $ = i => document.getElementById(i), cv = $('cv'), ov = $('ov'); let g = R3.two ? null : ov.getContext('2d');
let VW, VH, scale, dpr, quality = 1, G = null, time = 0, slow = 0, shake = 0, stop = 0, kx = 0, ky = 0;
const input = { x: 0, y: 0, keys: {}, mx: 0, my: 0, fire: false, touch: matchMedia('(pointer:coarse)').matches, aim: null, move: null };
const cam = { x: W * T / 2, y: 300 };
function resize() { const w = innerWidth, h = innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.6, Math.sqrt(2.3e6 / (w * h))) * quality; if (R3.two) dpr = Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(8.5e5 / (w * h))) * Math.max(.5, quality); scale = Math.sqrt(w * h / (1020 * 600)); if (w < h) scale *= 1.1; VW = w / scale; VH = h / scale; cv.width = w * dpr; cv.height = h * dpr; const q = R3.two ? dpr : Math.min(devicePixelRatio || 1, 1.5); if (R3.two) ov.hidden = true; else { ov.width = w * q; ov.height = h * q; } ov.q = q; R3.size(cv.width, cv.height); }
addEventListener('resize', resize);
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const depth = () => Math.max(0, Math.round(G.p.y / 10));
// ===== 물고기 생성 =====
function rollSpecies(z) { const luck = (1 + sk('luck') * .15) * (G.slot === 2 ? 1.35 + sk('ngt') * .4 : 1); let tot = 0; const L = SPECIES.filter(s => s.z === z).map(s => { const n = SPECIES.filter(q => q.z === z && q.g === s.g).length; let w = GRADES[s.g].w / n; if (s.g >= 3) w *= luck; if (s.g >= 4 && sk('myth')) w *= 2; tot += w; return [s, w]; }); let r = Math.random() * tot; for (const [s, w] of L) if ((r -= w) <= 0) return s; return L[0][0]; }
function addFish(s, x, y, o = {}) { const gold = Math.random() < .02 * (1 + sk('gold') * .4) * (1 + 2 * (G.mods.gold || 0)), size = Math.exp((Math.random() + Math.random() + Math.random() - 1.5) * .42), r = s.r * lerp(1, size, .5) * (gold ? 1.15 : 1);
  const f = { s, x, y, vx: 0, vy: 0, r, size, hp: fishHp(s, gold), gold, id: CO.nid++, a: rand(0, TAU), t: rand(0, 9), st: 0, cd: rand(.5, 2), face: 1, flash: 0, slow: 0, home: { x, y }, ...o }; f.max = f.hp; G.fish.push(f); return f; }
function spawnGroup(z, r0, r1, hidden) { const s = rollSpecies(z), near = hidden ? (x, y) => CO.on ? !CO.near(x, y, 780, 560) : Math.abs(x - cam.x) > VW / 2 + 80 || Math.abs(y - cam.y) > VH / 2 + 80 : null, p = G.w.open(r0, r1, Math.min(s.r + 14, 60), near); if (!p) return; const n = s.ai === 'school' ? 4 + Math.random() * 4 | 0 : 1, grp = {}; for (let i = 0; i < n; i++) addFish(s, p.x + rand(-40, 40) * (n > 1), p.y + rand(-30, 30) * (n > 1), { grp }); if (s.g >= 3 && G.play && s.z <= up('suit')) signal(s); }
function signal(s) { if (s.g < 3) return; if (s.g > 3) { snd.play('alarm'); toast(`${GRADES[s.g].n} 신호 감지`, `${ZONES[s.z].n} 어딘가에 있다. 화면 끝의 표시를 따라가자`, s.g); } }
// ===== 판 시작 =====
const SPAN = [[8, 60], [64, 135], [139, 210], [214, 268]];
function newWorld(play, co) {
  G = { w: new World(co ? co.seed : Math.random() * 1e9 | 0, sk('caps')), slot: co ? co.sl : save.dives % 3, day: co ? co.dy : save.dives / 3 | 0, down: 0, play, mode: play ? 'dive' : 'hub', fish: [], shots: [], foe: [], loot: [], parts: [], texts: [], bolts: [], rings: [], fl: [], waves: [], mark: 0, pop: 0, mods: {}, combo: 0, comboT: 0, bestCombo: 0, bag: [], load: 0, banked: 0, xp: 0, caught: 0, newSp: 0, haul: [], spawnT: 0, shotN: 0, boss: null, quest: {}, t: 0, maxD: 0, reliefs: 0, lifeUsed: false, sonar: 0, sonarT: 0, hold: 0 };
  G.mid = [0, 0, 0]; G.lb = [0, 1, 2].map(lairBoss); G.ev = null; G.evT = rand(35, 50); G.dark = 0; G.logs = []; if (play) placeLogs(G.w); R3.world(G.w); G.hot = today(G.day);
  if (!co || CO.host) SPAN.forEach(([a, b], z) => { for (let i = 0; i < 66; i++) { const k = (b - a) / 66; spawnGroup(z, a + k * i, a + k * (i + 1)); } });
  const p = G.p = { x: W * T / 2, y: 130, vx: 0, vy: 0, aim: .6, kick: 0, recoil: 0, cd: 0, dash: 0, dashCd: 0, inv: 0, sh: 0, shT: 0, hurt: 0 };
  if (!play) { for (let i = 0; i < 9; i++) { const s = pick(SPECIES.filter(s => !s.z && s.g < 3 && s.ai !== 'chase' && s.ai !== 'charge')), x = DOCK + rand(-150, 1100), y = rand(110, 330); for (let k = 0; k < (s.ai === 'school' ? 6 : 1); k++) addFish(s, x + rand(-50, 50), y + rand(-30, 30)); } AQ.fill(); return; }
  save.dives++; G.w.relays.forEach(r => r.used = sk('refil') ? -1 : 0);
  if (save.start) { const r = G.dockAt = G.w.relays[save.start - 1]; p.x = r.x; p.y = r.y + 60; r.seen = true; }
  if (sk('prep')) gainMod(pick(Object.keys(MODS).filter(k => MODS[k].k === 'atk')));
  G.o2 = o2max(); cam.x = p.x; cam.y = p.y; store();
}
const mod = k => G.mods[k] || 0, o2max = () => 90 + up('tank') * 14 + sk('o2') * 6 + mod('reserve') * 20, bagMax = () => 14 + up('bag') * 5 + sk('sack') * 2 + mod('pack') * 5, limit = () => [250, 550, 850, 9999][up('suit')] + 25 + sk('press') * 40, comboMax = () => 4 + sk('cmb') * .5 + mod('combo') * 2, comboMul = () => 1 + Math.min(G.combo, 40) * .025, dexBonus = () => 1 + dexCount() * .005;
function gainMod(k) { G.mods[k] = mod(k) + 1; if (k === 'reserve') G.o2 = Math.min(o2max(), (G.o2 || 0) + 20 + o2max() * .5); }
// ===== 피해 =====
function dmgBase(t) { let d = 10 * 1.3 ** up('power') * (1 + sk('dmg') * .07); if (G.combo >= 10 && sk('flow')) d *= 1.25; if (mod('risk') && G.o2 < o2max() * .3) d *= 1 + .5 * mod('risk'); if (t.s && t.s.g >= 2) d *= 1 + sk('hunt') * .12; if (t.boss) d *= 1 + sk('boss') * .2; return d; }
function hurtT(t, k, x, y, noCrit) {
  if (t.hp <= 0 || (t.boss && !t.kind && !gate(t))) return; const crit = !noCrit && Math.random() < .05 + sk('crit') * .05; let d = dmgBase(t) * k * (crit ? 1.8 + sk('critd') * .3 : 1) * rand(.92, 1.08) * (t.armor || 1) * (t.hp < t.max * .3 ? 1 + sk('exec') * .15 : 1);
  t.hp -= d; if (t.boss && !t.kind && !t.calm && canCalm()) t.hp = Math.max(1, t.hp); if (CO.on && !CO.host && !t.v) { t.lh = performance.now(); if (t.boss) { CO.bd += d; t.hp = Math.max(1, t.hp); } else if (t.hp > 0) CO.dmg[t.id] = (CO.dmg[t.id] || 0) + d; } t.flash = crit ? .14 : .1; t.sq = crit ? 1 : .6; t.mad = 6; if (mod('frost')) t.slow = 2; const p = G.p, a = Math.atan2(y - p.y, x - p.x); if (set('num')) text(x, y - 14, Math.round(d) + (crit ? '!' : ''), crit ? '#ffd23f' : '#ffffff', crit ? 27 : 17);
  for (let i = 0; i < (crit ? 12 : 6); i++) { const q = a + rand(-.9, .9), v = rand(120, crit ? 520 : 340); part(x, y, Math.cos(q) * v, Math.sin(q) * v, i & 1 ? '#ffffff' : t.s ? t.s.c : '#ff2d55', rand(.25, .55), rand(3, 6), t.s ? 2 : 1); } G.fl.push({ x, y, r: crit ? 95 : 55, t: .1, c: crit ? '#ffd23f' : '#dffcff' }); bubble(x, y, 2);
  snd.play(crit ? 'crit' : 'hit'); G.mark = .18; G.markC = crit; stop = Math.max(stop, crit ? .05 : .022); shake = Math.max(shake, crit ? 7 : 3); if (t.vx !== undefined && !t.boss) { const m = (crit ? 260 : 150) * 22 / (t.r + 10); t.vx += Math.cos(a) * m; t.vy += Math.sin(a) * m; }
  if (t.hp <= 0) { if (crit && sk('cc')) G.combo++; t.boss ? bossDead() : t.v ? oreBreak(t) : kill(t); }
}
function targets(x, y, r, skip) { const L = []; for (const f of G.fish) if (f !== skip && f.hp > 0 && Math.hypot(f.x - x, f.y - y) < r + f.r) L.push(f); return L; }
function chainFrom(t, n, k) { let c = t; const done = new Set([t]); for (let i = 0; i < n; i++) { const nx = targets(c.x, c.y, 190).filter(f => !done.has(f)).sort((a, b) => dist(a, c) - dist(b, c))[0]; if (!nx) return; G.bolts.push({ a: { x: c.x, y: c.y }, b: { x: nx.x, y: nx.y }, t: .18 }); done.add(nx); hurtT(nx, k, nx.x, nx.y, true); c = nx; } }
function boom(x, y, r, k, skip) { G.rings.push({ x, y, r, t: 0, d: .35, c: '#ff8a5c' }); wave(x, y, 1); G.fl.push({ x, y, r: r * 1.7, t: .22, c: '#ffb060' }); burst(x, y, 18, '#ffd23f', 260); snd.play('boom'); shake = Math.max(shake, 6); for (const f of targets(x, y, r, skip)) hurtT(f, k, f.x, f.y, true); for (const o of G.w.ores) if (o.hp > 0 && dist(o, { x, y }) < r + 20) hurtT(o, k, o.x, o.y, true); const b = G.boss; if (b && b.hp > 0 && b.on) { if (dist(b, { x, y }) < r + 40) hurtT(b, k, b.x, b.y, true); } }
// 잡힌 물고기는 언제나 작살 줄에 걸려 끌려온다. 에픽 이상은 줄다리기를 거친다
function kill(f) {
  const s = f.s, val = s.v * f.size ** .8 * (f.gold ? 8 : 1) * (1 + save.danger * .5), busy = G.loot.some(l => l.need); G.loot.push({ x: f.x, y: f.y, vx: f.vx, vy: f.vy, s, v: val, w: s.w, size: f.size, gold: f.gold, r: f.r, t: 0, a: f.face < 0 ? Math.PI : 0, need: !busy && G.play ? [0, 0, 5, 8, 12, 16][s.g] : 0, prog: 0, d0: Math.max(150, dist(f, G.p)) });
  for (let i = 0; i < 12 + s.g * 8; i++) { const a = rand(0, TAU), v = rand(60, 260 + s.g * 60); part(f.x, f.y, Math.cos(a) * v, Math.sin(a) * v, pick([s.c, s.c2, '#ffffff']), rand(.4, .9), rand(3, 7), 2); } bubble(f.x, f.y, 8); snd.play('kill'); snd.play('reel', Math.min(8, G.combo)); stop = Math.max(stop, .06 + s.g * .018); shake = Math.max(shake, 6 + s.g * 2); G.fl.push({ x: f.x, y: f.y, r: 90 + s.g * 45, t: .2, c: s.g ? GRADES[s.g].c : '#dffcff' }); wave(f.x, f.y, .5 + s.g * .25); if (navigator.vibrate && set('vib')) try { navigator.vibrate(s.g > 1 ? 45 : 16); } catch (e) { }
  CO.killed(f);
  if (s.g >= 2) G.rings.push({ x: f.x, y: f.y, r: 70 + s.g * 45, t: 0, d: .55, c: GRADES[s.g].c }); if (s.g >= 3 && !CO.on) slow = .45;
  if (mod('boom')) boom(f.x, f.y, 90, .8 * mod('boom'), f);
}
function oreBreak(o) { burst(o.x, o.y, 22, ZONES[o.z].alt, 230); snd.play('boom'); for (let i = 0; i < 3; i++) G.loot.push({ x: o.x + o.nx * 14, y: o.y + o.ny * 14, vx: o.nx * 120 + rand(-90, 90), vy: o.ny * 120 + rand(-90, 90), v: o.v / 3 * (1 + save.danger * .5), w: 0, gem: true, c: ZONES[o.z].alt, r: 9, t: 0, a: rand(0, 6) }); }
function collect(l) {
  G.combo++; G.comboT = comboMax(); G.bestCombo = Math.max(G.bestCombo, G.combo); const low = mod('risk') && G.o2 < o2max() * .3;
  const v = Math.round(l.v * comboMul() * (1 + sk('val') * .05) * (1 + mod('lucky') * .2) * dexBonus() * (low ? 1 + .5 * mod('risk') : 1) * (l.s && G.hot.includes(l.s.shape) ? 2 : 1) * (l.s && l.s.g > 1 && sk('hook') ? 1.2 : 1) * (G.ev?.k === 'dark' ? 1.5 : 1) * (sk('twin') && Math.random() < .15 ? 2 : 1));
  while (l.w && G.load + l.w > bagMax()) { const c = G.bag.filter(b => b.w).sort((a, b) => a.v / a.w - b.v / b.w)[0]; if (!c || c.v / c.w >= v / l.w) { l.skip = 1; break; } G.bag.splice(G.bag.indexOf(c), 1); G.load -= c.w; G.swap = 1.6; }
  if (!l.skip) { G.bag.push({ v, w: l.w, s: l.s, gold: l.gold }); G.load += l.w; if (l.s && v > (save.top?.v || 0)) save.top = { s: l.s.id, v, g: l.gold ? 1 : 0 }; } G.pop = 1; G.p.gulp = 1; snd.play('catch', G.combo); text(l.x, l.y - 18, l.skip ? '가방이 꽉 차서 놓아줌' : '+' + won(v), l.gold ? '#ffd76a' : l.s ? GRADES[l.s.g].c : '#ffd23f', 19 + (l.s ? l.s.g * 3 : 0)); burst(l.x, l.y, 9, '#fff', 170); G.fl.push({ x: l.x, y: l.y, r: 60, t: .12, c: '#ffffff' });
  if (mod('breath')) G.o2 = Math.min(o2max(), G.o2 + .7 * mod('breath'));
  if (!l.s) return; const s = l.s, cm = s.cm * l.size, d = save.dex[s.id], isNew = !d; G.caught++; G.quest[s.id] = (G.quest[s.id] || 0) + 1;
  if (isNew) { save.dex[s.id] = { n: 1, best: cm, gold: l.gold ? 1 : 0 }; G.newSp++; } else { d.n++; if (cm > d.best) d.best = cm; if (l.gold) d.gold = (d.gold || 0) + 1; }
  addXp(s.xp * (isNew ? 4 : 1) * (l.gold ? 3 : 1)); store();
  if (s.g >= 3 && CO.on) { toast(`${l.gold ? '황금 ' : ''}${s.n} 포획`, `${GRADES[s.g].n} · ${cmText(cm)} · ${won(v)}`, s.g); snd.play(s.g > 3 ? 'myth' : 'rare', 3); } else if (s.g >= 3) catchCard(s, cm, v, isNew, l.gold); else if (isNew) toast('새로운 발견: ' + s.n, GRADES[s.g].n + ' · 도감에 기록했다', s.g); else if (l.gold) { toast('황금 ' + s.n, '값 8배', 3); snd.play('rare', 1); }
}
function addXp(n) { n = Math.round(n * (1 + sk('exp') * .1)); G.xp += n; save.xp += n; while (save.xp >= xpNeed(save.lv)) { save.xp -= xpNeed(save.lv); save.lv++; toast(`레벨 ${save.lv}`, '스킬 포인트 +1, 항구에서 찍을 수 있다', 1); snd.play('rare', 0); } }
const points = () => save.lv - 1 + (save.bonus || 0) - Object.values(save.sk).reduce((a, b) => a + b, 0);
function hurtP(d, sx, sy) { const p = G.p; if (G.down > 0 || G.mode !== 'dive') return; if (p.inv > 0 || G.over || (p.dash > 0 && sk('ghost'))) return; if (p.sh > 0) { p.sh--; p.shT = 12; p.inv = .7; G.rings.push({ x: p.x, y: p.y, r: 60, t: 0, d: .3, c: '#4df0dc' }); snd.play('o2'); return; } d *= (1 - sk('armor') * .08) * (1 + save.danger * .25); G.o2 -= d; p.inv = .8; p.hurt = .35; shake = 15; stop = .07; wave(p.x, p.y, .8); snd.play('hurt'); text(p.x, p.y - 34, '산소 누출!', '#ff5f7e', 17); burst(p.x, p.y, 14, '#ff5f7e', 220); const a = Math.atan2(p.y - sy, p.x - sx); p.vx += Math.cos(a) * 300; p.vy += Math.sin(a) * 300; }
// ===== 효과 =====
// k: 0 빛 알갱이, 1 불꽃, 2 비늘 조각, 3 거품
function part(x, y, vx, vy, c, t, r, k) { if (G.parts.length < (R3.two ? 160 : 520)) G.parts.push({ x, y, vx, vy, c, t, d: t, r, k, a: rand(0, 6), w: rand(-9, 9) }); }
function burst(x, y, n, c, v) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = rand(.2, 1) * v; part(x, y, Math.cos(a) * s, Math.sin(a) * s, c, rand(.3, .8), rand(3, 7), 0); } }
function bubble(x, y, n = 1) { for (let i = 0; i < n; i++) part(x + rand(-5, 5), y + rand(-5, 5), rand(-14, 14), rand(-70, -30), '#fff', rand(.7, 1.8), rand(1.8, 5), 3); }
const wave = (x, y, k) => { if (!reduce) { if (G.waves.length > 3) G.waves.shift(); G.waves.push({ x, y, t: 0, k }); } };
function text(x, y, s, c, z) { if (G.texts.length > 34) G.texts.shift(); G.texts.push({ x: x + rand(-8, 8), y, s: '' + s, c, z, t: .85 }); }
let toastT; function toast(a, b, gr = 0) { const e = $('toast'); e.innerHTML = `<b></b><span></span>`; e.firstChild.textContent = a; e.lastChild.textContent = b; e.style.setProperty('--g', GRADES[gr].c); e.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => e.className = '', 2600); }
// ===== 발사 =====
function shoot() {
  const p = G.p, w = GUNS[save.gun]; G.shots.length > 60 && G.shots.shift(); p.cd = w.rate / (1 + sk('rate') * .05) / (1 + mod('rapid') * .25); p.recoil = 1; p.mz = .07; G.shotN++; CO.shots++; shake = Math.max(shake, 2); kx -= Math.cos(p.aim) * 7; ky -= Math.sin(p.aim) * 7; snd.play('shoot'); const over = mod('over') && G.shotN % 4 === 0, n = w.num + mod('multi') + (Math.random() < sk('dbl') * .12 ? 1 : 0), sp = w.spread || .09;
  for (let i = 0; i < n; i++) { const a = p.aim + (i - (n - 1) / 2) * sp; G.shots.push({ x: p.x + Math.cos(p.aim) * 26, y: p.y + Math.sin(p.aim) * 26, vx: Math.cos(a) * w.spd + p.vx * .3, vy: Math.sin(a) * w.spd + p.vy * .3, k: w.dmg * (over ? 1 + 2 * mod('over') : 1), t: w.life * (1 + sk('range') * .12), pierce: mod('pierce') + sk('prc'), hit: new Set(), w, over, tr: [] }); }
  p.vx -= Math.cos(p.aim) * 46; p.vy -= Math.sin(p.aim) * 46; bubble(p.x + Math.cos(p.aim) * 28, p.y + Math.sin(p.aim) * 28, 2);
}
function autoAim(range = 560) { let b, bd = range; const p = G.p, see = o => { const n = 8; for (let i = 1; i < n; i++) if (G.w.f(lerp(p.x, o.x, i / n), lerp(p.y, o.y, i / n)) > 0) return false; return true; }; for (const f of G.fish) { const d = dist(f, p) - f.s.g * 40; if (f.hp > 0 && d < bd && see(f)) { bd = d; b = f; } } if (G.boss?.on && G.boss.hp > 0 && dist(G.boss, p) < 900) b = G.boss; if (!b) for (const o of G.w.ores) { const d = dist(o, p); if (o.hp > 0 && d < Math.min(bd, 320)) { bd = d; b = o; } } return b; }
// ===== 갱신 =====
function update(dt) {
  time += dt; const w = G.w;
  if (!G.play) { if (G.mode === 'hub') { const px = innerWidth < 900 && innerWidth < innerHeight; cam.x = DOCK + (px ? 150 : 250 + VW * .175) + Math.sin(time * .22) * 8; cam.y = px ? VH * .5 - 236 : 14; } if (AQ.view) { G.aq = Math.min(1, (G.aq || 0) + dt * 1.6); cam.x = lerp(cam.x, TK.x + Math.sin(time * .35) * Math.max(0, 345 - VW / 2 + 20), ease(G.aq)); cam.y = lerp(cam.y, TK.y, ease(G.aq)); } else G.aq = 0; for (const f of G.fish) if (f.tank) AQ.step(f, dt); G.p.x = -9999; G.p.y = cam.y; } else if (G.mode === 'dive' && !(G.down > 0)) updatePlayer(dt); else if (G.play) { G.p.inv = Math.max(G.p.inv, .5); G.p.recoil = 0; }
  if (CO.on && G.play) CO.step(dt); if (CINE.k) CINE.tick(dt); else if (CINE.tail) { BOAT.v = -330; BOAT.x += BOAT.v * dt; wake(dt); [G.p.x, G.p.y] = deck(0); }
  const p = G.p, vis = VW * .5 + VH * .5 + 200; let near = 0; const zNow = zoneAt(cam.y / T);
  const fol = CO.on && !CO.host; for (const f of G.fish) { if (f.tank) continue; if (fol && f.tx !== undefined) { followFish(f, dt); near++; continue; } if (CO.on ? !CO.near(f.x, f.y, 1250, 950) : Math.abs(f.y - cam.y) > vis || Math.abs(f.x - cam.x) > vis + 300) continue; near++; updateFish(f, dt, CO.on ? CO.tgt(f) : p); }
  G.fish = G.fish.filter(f => f.hp > 0 && !f.gone);
  if (G.play && !fol && (G.spawnT -= dt) < 0) { G.spawnT = CO.on ? 1 : 1.5; const c = CO.on ? pick([...CO.busy, ...(G.mode === 'end' ? [] : [p]), ...(CO.busy.length ? [] : [p])]) : cam; if (CO.on) near = G.fish.filter(f => Math.abs(f.x - c.x) < 1100 && Math.abs(f.y - c.y) < 850).length; if (near < 34 && c.y > 200) { const r = c.y / T, zc = zoneAt(r), s = SPAN[zc]; spawnGroup(zc, clamp(r - 26, s[0], s[1] - 4), clamp(r + 26, s[0] + 4, s[1]), true); } }
  updateShots(dt, p); if (G.boss) fol ? G.boss.on && followBoss(G.boss, dt) : updateBoss(dt, CO.on ? CO.tgt(G.boss) : p); else if (CO.on && CO.host && CO.live.some(m => m.y > (ARENA - 9) * T)) startBoss(); if (G.play && !fol) midStep(dt); if (G.play) evStep(dt, !fol && (CO.on || G.mode === 'dive'));
  for (const l of G.loot) { l.t += dt; const d = dist(l, p), a = Math.atan2(p.y - l.y, p.x - l.x);
    if (l.need) { l.prog += dt * 1.3 + (l.tug || 0); if (l.tug) { l.x += Math.cos(a) * 16; l.y += Math.sin(a) * 16; bubble(l.x, l.y, 3); } l.tug = 0; const k = l.prog / l.need, D = lerp(l.d0, 70, k), q = a + Math.PI + Math.sin(l.t * 5.3) * .03 + Math.sin(l.t * 2.1) * .02; l.x = lerp(l.x, p.x + Math.cos(q) * D, dt * 9) + Math.sin(l.t * 31) * 2; l.y = lerp(l.y, p.y + Math.sin(q) * D, dt * 9) + Math.cos(l.t * 27) * 2; p.vx -= Math.cos(a) * 130 * dt; p.vy -= Math.sin(a) * 130 * dt; if (k >= 1) { l.need = 0; l.t = 1; l.pull = 700; snd.play('crit'); snd.play('reel', 8); shake = 10; stop = .07; wave(l.x, l.y, 1); burst(l.x, l.y, 22, GRADES[l.s.g].c, 380); } continue; }
    if (l.t < (l.gem ? .35 : .13) || G.over) { l.vx *= 1 - 4 * dt; l.vy *= 1 - 4 * dt; } else { l.pull = Math.min(1700, (l.pull || 160) + dt * 2600); l.vx = Math.cos(a) * l.pull; l.vy = Math.sin(a) * l.pull; if (d < 24 + l.pull * dt) { l.got = 1; collect(l); } }
    l.x += l.vx * dt; l.y += l.vy * dt; }
  G.loot = G.loot.filter(l => !l.got);
  for (const q of G.parts) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.w * dt; if (q.k === 4) { q.vy += 760 * dt; if (q.y > 4 && q.vy > 0) q.t = 0; } else if (q.k !== 3 && q.k !== 5) { q.vx *= 1 - 3 * dt; q.vy *= 1 - 3 * dt; } } G.parts = G.parts.filter(q => q.t > 0 && !(q.k === 3 && q.y < 2));
  for (const q of G.texts) { q.t -= dt; q.y -= 38 * dt; } G.texts = G.texts.filter(q => q.t > 0); for (const b of G.bolts) b.t -= dt; G.bolts = G.bolts.filter(b => b.t > 0); for (const r of G.rings) r.t += dt; G.rings = G.rings.filter(r => r.t < r.d);
  for (const f of G.fl) f.t -= dt; G.fl = G.fl.filter(f => f.t > 0); for (const q of G.waves) q.t += dt; G.waves = G.waves.filter(q => q.t < .55); G.mark -= dt; G.pop = Math.max(0, G.pop - dt * 5); G.swap = (G.swap || 0) - dt; kx *= Math.exp(-dt * 16); ky *= Math.exp(-dt * 16); shake = Math.max(0, shake - dt * 34); if (Math.random() < dt * 5) { const x = cam.x + rand(-.5, .5) * VW, y = cam.y + rand(0, .5) * VH; if (y > 20 && w.f(x, y) < -10) bubble(x, y); }
  BGM.tick(ED.hush ? CINE.k === 'lamp' ? 'lamp' : '' : G.boss?.on ? G.boss.kind ? 'mid' : 'boss' : G.play ? 'z' + zNow : 'hub'); if (!ED.hush && !BGM.now) snd.music(zNow, !!G.boss?.on);
}
function updatePlayer(dt) {
  const p = G.p, K = input.keys; G.t += dt; let mx = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0), my = (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0); if (input.move) { mx = input.move.dx; my = input.move.dy; } const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
  if (G.over) { mx = my = 0; }
  const sp = 225 * (1 + up('fin') * .07) * (1 + sk('swim') * .04) * (1 + mod('turbo') * .15) * (G.load < bagMax() / 2 ? 1 + sk('lgt') * .07 : 1) * (G.o2 < o2max() * .25 ? 1 + sk('spr') * .12 : 1); const fight = G.loot.find(l => l.need); if (input.press) { if (fight) { fight.tug = (fight.tug || 0) + input.press * (sk('hook') ? 2 : 1); snd.play('pull', fight.prog); shake = Math.max(shake, 5); p.recoil = 1; } input.press = 0; } p.vx += (mx * sp - p.vx) * Math.min(1, dt * 5); p.vy += (my * sp - p.vy) * Math.min(1, dt * 5);
  p.dashCd -= dt; p.dash -= dt; p.inv -= dt; p.cd -= dt; p.hurt -= dt; p.recoil = Math.max(0, p.recoil - dt * 6); p.kick += dt * (4 + Math.hypot(p.vx, p.vy) * .045);
  if (p.dashCd <= 0) p.dn = 0; if (input.dash && (p.dashCd <= 0 || (sk('dd') && p.dn < 2 && p.dash <= 0)) && !G.over) { const a = ml > .1 ? Math.atan2(my, mx) : p.aim; p.vx = Math.cos(a) * sp * 3.4; p.vy = Math.sin(a) * sp * 3.4; p.dash = .28; p.ram = new Set(); p.dn = (p.dn || 0) + 1; wave(p.x, p.y, .45); p.dashCd = 1.7 * (1 - sk('dash') * .14); snd.play('dash'); bubble(p.x, p.y, 12); } input.dash = false;
  if (p.dash > 0 && sk('ram')) for (const f of targets(p.x, p.y, 34)) if (!p.ram.has(f)) { p.ram.add(f); hurtT(f, .7 * sk('ram'), f.x, f.y); }
  p.mz = Math.max(0, (p.mz || 0) - dt); p.gulp = Math.max(0, (p.gulp || 0) - dt * 5);
  if (mod('shield') && p.sh < mod('shield') && (p.shT -= dt) < 0) { p.sh++; p.shT = 12; }
  p.x += p.vx * dt; p.y += p.vy * dt; if (p.y < 6) { p.y = 6; p.vy = Math.max(0, p.vy); } G.w.collide(p, 15);
  // 조준
  let fire = false; if (input.touch) { if (input.aim) { if (input.aim.len > 14) { p.aim = Math.atan2(input.aim.dy, input.aim.dx); fire = true; } else { const b = autoAim(); if (b) p.aim = Math.atan2(b.y - p.y, b.x - p.x); fire = true; } } else if (ml > .1) { const d = Math.atan2(my, mx) - p.aim; p.aim += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 7); } }
  else { p.aim = Math.atan2(input.my / scale - VH / 2 + cam.y - p.y, input.mx / scale - VW / 2 + cam.x - p.x); fire = input.fire; }
  if (fire && p.cd <= 0 && !G.over && !fight) shoot(); p.still = ml < .1;
  if (Math.random() < dt * 3) bubble(p.x, p.y - 22, 2);
  save.st.t += dt; const D = depth(); G.maxD = Math.max(G.maxD, D); if (D > save.best) save.best = D; G.over || oxygen(dt, D);
  if (G.combo && (G.comboT -= dt) < 0) G.combo = 0; G.full = G.load >= bagMax(); G.sonarT -= dt; if (G.sonar > 0) G.sonar -= dt;
  // 배와 중계기
  G.dock = null; if (p.y > 380) G.left = 1; if (p.y < 70 && G.left && !G.over) { G.dock = { boat: 1 }; finish('home'); return; }
  for (const r of G.w.relays) { r.spin += dt; if (dist(r, p) < 130) { G.dock = r; if (save.relay < r.i + 1) { save.relay = r.i + 1; store(); toast(`중계기 ${[250, 550, 850][r.i]}m 연결`, '다음부터 여기서 바로 잠수할 수 있다', 3); snd.play('rare', 2); } if (r.used < 1 && G.o2 < o2max() * .7) { r.used++; const q = o2max() * .35; G.o2 = Math.min(o2max(), G.o2 + q); snd.play('o2'); G.rings.push({ x: r.x, y: r.y, r: 170, t: 0, d: .6, c: '#4df0dc' }); toast('산소 보충', r.used < 1 ? '이 중계기에서 한 번 더 받을 수 있다' : '이번 잠수에서 이 중계기 산소는 끝', 1); } } }
  for (const v of G.w.vents) { v.t += dt; if (v.full && Math.hypot(v.x + v.nx * 26 - p.x, v.y + v.ny * 26 - p.y) < 46) { v.full = 0; const q = 14 * (1 + sk('vent') * .3); G.o2 = Math.min(o2max(), G.o2 + q); snd.play('o2'); bubble(v.x, v.y, 20); text(p.x, p.y - 34, '산소 회복', '#4df0dc', 17); } }
  for (const c of G.w.chests) { c.t += dt; if (!c.open && dist(c, p) < 44) { c.open = 1; offerMods(); return; } }
  zoneCard(); FIRST.step(dt); logStep(); if (G.mode === 'read') return;
  if (!G.boss && p.y > (ARENA - 9) * T && !(CO.on && !CO.host)) startBoss();
  if (input.home && !G.over) { G.hold += dt; if (G.hold > 1.2) { if (G.dock) finish('home'); else finish('eject'); } } else G.hold = 0;
  const tx = p.x + Math.cos(p.aim) * 60 + p.vx * .18, ty = p.y + Math.sin(p.aim) * 45 + p.vy * .18; cam.x += (tx - cam.x) * Math.min(1, dt * 4.5); cam.y += (Math.max(ty, VH * .5 - 230) - cam.y) * Math.min(1, dt * 4.5); if (W * T > VW) cam.x = clamp(cam.x, VW / 2, W * T - VW / 2); else cam.x = W * T / 2;
}
function oxygen(dt, D) {
  const over = D > limit(); G.press = over; G.o2 -= dt * (over ? 6 : 1) * (G.p.still ? 1 - sk('clm') * .2 : 1); const r = G.o2 / o2max(); if (r < .25 && !G.dock) { G.beep = (G.beep || 0) - dt; if (G.beep < 0) { G.beep = r < .1 ? .35 : .8; snd.play('beep'); } }
  if (G.o2 <= 0) { if (sk('life') && !G.lifeUsed) { G.lifeUsed = true; G.o2 = 20; G.p.inv = 2; toast('마지막 숨', '산소가 조금 남았다. 지금 돌아가자', 3); snd.play('o2'); return; } G.o2 = 0; if (CO.on && CO.live.length) { G.down = 26; G.dn = 26; input.home = false; snd.play('hurt'); wave(G.p.x, G.p.y, 1); toast('기절했다', '친구가 가까이 오면 살아난다', 4); return; } G.over = 1; slow = 1.2; snd.play('hurt'); finish('dead'); }
}
// ===== 물고기 행동 =====
function updateFish(f, dt, p) {
  const s = f.s, d = Math.hypot(p.x - f.x, p.y - f.y), toP = Math.atan2(p.y - f.y, p.x - f.x); f.t += dt; f.flash -= dt; f.sq = Math.max(0, (f.sq || 0) - dt * 6); if (f.stk) { for (const q of f.stk) q.t -= dt; if (f.stk[0]?.t < 0) f.stk.shift(); } f.slow -= dt; f.cd -= dt; f.mad = (f.mad || 0) - dt; const sl = (f.slow > 0 ? .55 : 1) * (G.slot === 2 && s.dmg ? 1.1 : 1), safe = CO.on ? p.safe || p.rl : !G.play || G.over || G.dock, me = G.p, dm2 = CO.on ? Math.hypot(me.x - f.x, me.y - f.y) : d; let sp = s.sp, a = f.a, acc = 3, turn = 1;
  f.a += Math.sin(f.t * .7 + f.home.x) * dt * .9; const see = d < 330 + s.z * 30 && !safe;
  if (f.mig) { a = (f.mig > 0 ? 0 : Math.PI) + Math.sin(f.t * 2.4 + f.home.y) * .3; sp = 235; f.a = a; if ((f.mt -= dt) < 0) f.gone = 1; } else switch (s.ai) {
    case 'school': if (d < 130) { a = toP + Math.PI; sp *= 1.7; f.a = a; } else if (f.grp) { f.a = f.grp.a = (f.grp.a ?? f.a) + Math.sin(time * .6 + f.home.y) * dt * .5; a = f.a + Math.sin(f.t * 2 + f.r) * .3; const hx = (f.grp.x ?? f.x) - f.x, hy = (f.grp.y ?? f.y) - f.y; f.grp.x = lerp(f.grp.x ?? f.x, f.x, .1); f.grp.y = lerp(f.grp.y ?? f.y, f.y, .1); f.vx += hx * dt * 2.2; f.vy += hy * dt * 2.2; } break;
    case 'flee': if (d < 230 || f.mad > 0) { a = toP + Math.PI + Math.sin(f.t * 5) * .5; f.a = a; sp *= f.cd < 0 ? 2.1 : 1; if (f.cd < -.35) f.cd = rand(.9, 1.6); } else sp *= .4; break;
    case 'puff': f.puff = lerp(f.puff || 0, d < 120 ? 1 : 0, dt * 6); if (f.puff > .4) sp *= .3; break;
    case 'chase': if (see || f.mad > 0) { a = toP + Math.sin(f.t * 3) * .35; f.a = a; acc = 2.4; } else sp *= .4; break;
    case 'charge': if (f.st === 1) { sp = 0; f.lock = f.lock ?? toP; if (f.cd < .25) { } else f.lock = toP; a = f.lock; if (f.cd <= 0) { f.st = 2; f.cd = .62; f.vx = Math.cos(f.lock) * 640; f.vy = Math.sin(f.lock) * 640; } } else if (f.st === 2) { sp = 640; a = f.lock; acc = 6; if (f.cd <= 0) { f.st = 0; f.cd = rand(1.6, 2.6); } } else if (see || f.mad > 0) { a = toP + 1.25; f.a = a; if (f.cd <= 0 && d < 400) { f.st = 1; f.cd = .75; f.lock = toP; } } else sp *= .5; break;
    case 'drift': a = -Math.PI / 2 + Math.sin(f.t * .5) * 1.5; sp *= .6 + Math.max(0, Math.sin(f.t * 2.6)) * 1.3; if (f.y < f.home.y - 130) a = Math.PI / 2; if (s.g > 2 && d < 420 && !safe && f.cd < 0) { f.cd = 2.6; ring(f, 7, 130, s.dmg * .8); } break;
    case 'shoot': if (see || f.mad > 0) { a = toP + (d < 210 ? Math.PI : d > 290 ? 0 : 1.57); if (f.cd < 0 && d < 430) { f.cd = rand(1.9, 2.7); const n = s.shape === 'lion' ? 3 : 1 + (s.g > 2) * 2; for (let i = 0; i < n; i++) foe(f.x, f.y, toP + (i - (n - 1) / 2) * .28, 235 + s.z * 25, s.dmg, s.c); } } else sp *= .5; break;
    case 'ambush': { const w = d < 190 && !safe || f.st > 0; if (w && f.st <= 0) { f.st = 1.5; snd.play('roar'); } f.st -= dt; if (f.st > 0) { a = toP; acc = 5; f.open = 1; } else { sp *= .06; f.open = lerp(f.open || .2, .2, dt * 3); if (f.st < -.2) f.st = f.st < -2.4 ? 0 : f.st; } if (f.st > 1.3) sp *= .1; break; }
    case 'whale': a = Math.cos(f.a) > 0 ? Math.sin(f.t * .3) * .3 : Math.PI + Math.sin(f.t * .3) * .3; if (f.mad > 0) sp *= 2; turn = .4; break;
  }
  if (f.st !== 2) { const fr = Math.min(f.r, 44), F = G.w.f(f.x + Math.cos(a) * (fr + 24), f.y + Math.sin(a) * (fr + 24)); if (F > -fr * .5) { const [gx, gy] = G.w.grad(f.x + Math.cos(a) * 30, f.y + Math.sin(a) * 30); f.vx -= gx * 260 * dt; f.vy -= gy * 260 * dt; f.a = Math.atan2(-gy + Math.sin(a) * .6, -gx + Math.cos(a) * .6) + rand(-.4, .4); } }
  f.vx += (Math.cos(a) * sp * sl - f.vx) * Math.min(1, dt * acc * turn); f.vy += (Math.sin(a) * sp * sl - f.vy) * Math.min(1, dt * acc * turn); f.x += f.vx * dt; f.y += f.vy * dt;
  if (f.y < 50) { f.y = 50; f.vy = Math.abs(f.vy); f.a = Math.abs(f.a % Math.PI); } G.w.collide(f, Math.min(f.r * .7, 42)); if (Math.abs(f.vx) > 9) f.face = lerp(f.face, f.vx < 0 ? -1 : 1, Math.min(1, dt * 9));
  if (s.dmg && G.play && dm2 < f.r * .85 + 15 && (s.ai !== 'puff' || f.puff > .5) && !G.over) { hurtP(s.dmg, f.x, f.y); if (s.ai === 'chase') { f.vx *= -1.2; f.vy *= -1.2; } }
}
function foe(x, y, a, v, dmg, c) { CO.foe(x, y, a, v, dmg, c); G.foe.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dmg, c, t: 3.4 }); }
function ring(o, n, v, dmg) { const q = rand(0, TAU); for (let i = 0; i < n; i++) foe(o.x, o.y, q + i / n * TAU, v, dmg, o.s ? o.s.c2 : '#ff2d55'); }
function updateShots(dt, p) {
  for (const s of G.shots) {
    if (s.gh) { s.t -= dt; s.tr.push(s.x, s.y); if (s.tr.length > 14) s.tr.splice(0, 2); s.x += s.vx * dt; s.y += s.vy * dt; if (s.t < 0 || G.w.f(s.x, s.y) > 0 || G.fish.some(f => f.hp > 0 && Math.abs(f.x - s.x) < f.r && Math.abs(f.y - s.y) < f.r)) { s.dead = 1; burst(s.x, s.y, 4, s.w.c, 120); if (s.w.boom) { G.rings.push({ x: s.x, y: s.y, r: s.w.boom, t: 0, d: .35, c: '#ff8a5c' }); burst(s.x, s.y, 14, '#ffd23f', 260); } } continue; }
    if (mod('homing')) { let b, bd = 260; for (const f of G.fish) { const d = dist(f, s); if (f.hp > 0 && d < bd && !s.hit.has(f)) { bd = d; b = f; } } if (b) { const a = Math.atan2(s.vy, s.vx), q = Math.atan2(b.y - s.y, b.x - s.x) - a, v = Math.hypot(s.vx, s.vy), n = a + clamp(Math.atan2(Math.sin(q), Math.cos(q)), -1, 1) * dt * 6 * mod('homing'); s.vx = Math.cos(n) * v; s.vy = Math.sin(n) * v; } }
    s.t -= dt; const st = Math.ceil(Math.hypot(s.vx, s.vy) * dt / 14); s.tr.push(s.x, s.y); if (s.tr.length > 14) s.tr.splice(0, 2);
    for (let i = 0; i < st && !s.dead; i++) { s.x += s.vx * dt / st; s.y += s.vy * dt / st; let h = null; for (const f of G.fish) if (f.hp > 0 && !s.hit.has(f) && Math.abs(f.x - s.x) < f.r * 1.2 + 6 && Math.hypot(f.x - s.x, f.y - s.y) < f.r * .95 + 9) { h = f; break; } if (!h) for (const o of G.w.ores) if (o.hp > 0 && !s.hit.has(o) && Math.hypot(o.x + o.nx * 12 - s.x, o.y + o.ny * 12 - s.y) < 26) { h = o; break; }
      const b = G.boss; if (!h && b?.on && b.hp > 0 && !s.hit.has(b)) { if (Math.hypot(b.x - s.x, b.y - s.y) < (b.hr || 46)) { h = b; b.armor = 1; } else for (let j = 1; j < b.seg.length; j++) if (Math.hypot(b.seg[j].x - s.x, b.seg[j].y - s.y) < 34 - j * .8) { h = b; b.armor = .45; break; } }
      if (h) { s.hit.add(h); if (s.w.boom) { boom(s.x, s.y, s.w.boom, s.k); s.dead = 1; break; } hurtT(h, s.k, s.x, s.y); if (!s.w.chain && !h.boss && h.hp > 0 && h.s) (h.stk ||= []).push({ a: Math.atan2(s.vy, s.vx), t: .5 }); const n = (s.w.chain || 0) + mod('chain'); if (n) chainFrom(h, n, s.k * .5); if (s.pierce-- <= 0) s.dead = 1; }
      else if (G.w.f(s.x, s.y) > 0) { s.dead = 1; if (s.w.boom) boom(s.x, s.y, s.w.boom, s.k); else burst(s.x, s.y, 4, s.w.c, 110); } }
    if (s.t < 0) { if (s.w.boom && !s.dead) boom(s.x, s.y, s.w.boom, s.k); s.dead = 1; }
  } G.shots = G.shots.filter(s => !s.dead);
  for (const b of G.foe) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; if (Math.hypot(b.x - p.x, b.y - p.y) < 22) { hurtP(b.dmg, b.x, b.y); b.t = 0; } else if (G.w.f(b.x, b.y) > 4) b.t = 0; } G.foe = G.foe.filter(b => b.t > 0);
}
// ===== 보스 =====
function startBoss() { const hp = 35000 * (1 + (CO.on ? CO.g.d : save.danger) * .55) * CO.scale(.75); G.boss = { boss: 1, on: 1, x: W * T / 2, y: (ARENA + 7) * T, vx: 0, vy: 0, hp, max: hp, t: 0, st: 'circle', cd: 3, a: -1.5, seg: Array.from({ length: 19 }, () => ({ x: W * T / 2, y: (ARENA + 7) * T })), flash: 0, airT: 6 }; G.fish = G.fish.filter(f => f.y < (ARENA - 16) * T); toast('리바이어던', '신호를 삼킨 것. 머리가 약점이다', 4); if (!CO.on && G.mode === 'dive' && !CINE.quiet) { $('toast').className = ''; CINE.play('boss', () => { G.mode = 'dive'; G.p.inv = 1.2; }); return; } snd.play('roar'); shake = 20; wave(G.boss.x, G.boss.y, 1.5); }
function updateBoss(dt, p) {
  if (G.boss.kind) return updateMid(G.boss, dt, p);
  if (CINE.k === 'boss') return;
  { const b = G.boss; if (b.on && b.calm) return calmStep(b, dt, p); if (b.on && b.hp < b.max * .12 && canCalm()) return calmStart(b); }
  const b = G.boss; if (!b.on) return; b.t += dt; b.flash -= dt; b.cd -= dt; const cx = W * T / 2, cy = ARENA * T, rage = b.hp < b.max * .45, toP = Math.atan2(p.y - b.y, p.x - b.x); if (G.over && !CO.on) return; let want, sp = rage ? 330 : 260, tn = 2.6;
  if (b.st === 'circle') { const a = b.t * (rage ? .85 : .65); want = Math.atan2(cy + Math.sin(a) * 310 - b.y, cx + Math.cos(a) * 760 - b.x); if (b.cd < 0) { b.st = pick(['aim', 'spit', 'aim', 'rain']); b.cd = b.st === 'aim' ? .95 : 1.3; b.n = rage ? 3 : 2; if (b.st === 'aim') snd.play('roar'); } }
  else if (b.st === 'aim') { want = toP; sp = 60; tn = 7; b.lock = b.cd > .3 ? toP : b.lock; if (b.cd < 0) { b.st = 'rush'; b.cd = .95; b.a = b.lock; } }
  else if (b.st === 'rush') { want = b.lock; sp = 980; tn = 1; if (b.cd < 0) { if (--b.n > 0) { b.st = 'aim'; b.cd = .7; } else { b.st = 'circle'; b.cd = rage ? 1.8 : 2.8; } } }
  else if (b.st === 'spit') { want = toP; sp = 90; if ((b.sp = (b.sp || 0) - dt) < 0) { b.sp = rage ? .3 : .42; ring(b, rage ? 14 : 10, 210, 9); snd.play('shoot'); } if (b.cd < 0) { b.st = 'circle'; b.cd = 2.5; } }
  else { want = toP + 1.6; if ((b.sp = (b.sp || 0) - dt) < 0) { b.sp = .12; const s = pick(b.seg); foe(s.x, s.y, Math.atan2(p.y - s.y, p.x - s.x) + rand(-.4, .4), 240, 8, '#ff8a5c'); } if (b.cd < 0) { b.st = 'circle'; b.cd = 2.4; } }
  const da = want - b.a; b.a += clamp(Math.atan2(Math.sin(da), Math.cos(da)), -tn * dt, tn * dt); b.x = clamp(b.x + Math.cos(b.a) * sp * dt, cx - 990, cx + 990); b.y = clamp(b.y + Math.sin(b.a) * sp * dt, cy - 470, cy + 470);
  bossBody(b, G.p, dt);
}
function bossBody(b, p, dt) {
  if (b.kind) return midBody(b, p, dt);
  const cx = W * T / 2, cy = ARENA * T; b.seg[0].x = b.x; b.seg[0].y = b.y; for (let i = 1; i < b.seg.length; i++) { const q = b.seg[i], l = b.seg[i - 1], a = Math.atan2(q.y - l.y, q.x - l.x); q.x = l.x + Math.cos(a) * 36; q.y = l.y + Math.sin(a) * 36; }
  if (Math.hypot(b.x - p.x, b.y - p.y) < 56) hurtP(20, b.x, b.y); else for (let i = 1; i < b.seg.length; i++) if (Math.hypot(b.seg[i].x - p.x, b.seg[i].y - p.y) < 38 - i) { hurtP(11, b.seg[i].x, b.seg[i].y); break; }
  if ((b.airT -= dt) < 0) { b.airT = 9; for (let k = 0; k < 40; k++) { const x = cx + rand(-800, 800), y = cy + rand(-300, 380); if (G.w.f(x, y) < -40) { G.w.vents.push({ x, y, nx: 0, ny: -1, z: 3, full: 1, t: 0, free: 1 }); break; } } }
}
function bossDead(told) { if (G.boss?.kind) return midDead(told); if (CO.on && CO.host && !told) NET.ev({ bd: 1 }); const b = G.boss; b.on = 0; G.foe = []; if (!CO.on) slow = 2; shake = 20; snd.play('boom'); snd.play('myth'); for (const s of b.seg) { burst(s.x, s.y, 16, '#ff2d55', 330); G.rings.push({ x: s.x, y: s.y, r: 130, t: 0, d: .7, c: '#ff2d55' }); } ED.hush = false; bossPay(); setTimeout(() => finish('clear'), 3600); }
function ping() { if (!G.play || G.sonarT > 0 || G.mode !== 'dive') return; G.sonar = 3; if (CO.on) NET.ev({ pg: 1 }); G.sonarT = 10 * (sk('sonar') ? .7 : 1); snd.play('sonar'); }
// ===== 루프 =====
let hubT = 0, last = 0, acc = 0, cnt = 0, good = 0;
function frame(n) {
  requestAnimationFrame(frame); const raw = n - last; last = n; if (document.hidden || !G) return; if (R3.two && !(CO.on && G.play)) { if (G.mode !== 'dive' && G.mode !== 'hub' && G.mode !== 'cine') { if (G.still2 === G.mode) return; G.still2 = G.mode; } else G.still2 = 0; if (G.mode === 'hub') { if (n - hubT < 48) return; hubT = n; if ($('map').hidden === false) return; } } let dt = Math.min(R3.two ? .066 : .034, raw / 1000 || 0);
  fpsTick(n); if (raw < 120 && G.play && set('q') === 'auto') { acc += raw; if (++cnt >= 40) { const m = acc / cnt; acc = cnt = 0; if (m > (R3.two ? 25 : 21) && quality > .45) { quality = Math.max(.45, quality * (m > 32 ? .75 : .87)); good = 0; resize(); } else if (m < 17.4 && quality < 1 && ++good > 14) { good = 0; quality = Math.min(1, quality * 1.1); resize(); } } }
  if (stop > 0) { stop -= dt * (CO.on ? 2.5 : 1); dt *= CO.on ? .3 : .06; } else if (slow > 0) { slow -= dt; dt *= .35; }
  const run = () => G.mode === 'dive' || G.mode === 'hub' || G.mode === 'cine' || (G.mode === 'end' && CINE.tail) || (CO.on && G.play); if (run()) { if (dt > .034) { update(dt / 2); if (run()) update(dt / 2); } else update(dt); } draw(); if (G.play) hud();
}
