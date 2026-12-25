/* STELLA 화면·연출 */
(async function () {
'use strict';
const $ = id => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const RAR = {
  common: { n: '일반', fx: ['#aab4cc', '#ffffff'] }, rare: { n: '레어', fx: ['#3fa9ff', '#bfe6ff'] },
  epic: { n: '에픽', fx: ['#b45cff', '#e7c4ff'] }, legend: { n: '레전드', fx: ['#ffb627', '#fff1b0', '#ff7a1a'] },
  mystic: { n: '미스틱', fx: ['#4fffd8', '#ff6ad5', '#8a7bff'] }, divine: { n: '디바인', fx: ['#fff3b8', '#ffffff', '#ffc94a'] },
  final: { n: '종결', fx: ['#ff2d62', '#9a3aff', '#ffffff', '#ffb257'] }
};
const ORDER = Gacha.ORDER, rank = Gacha.rank, big = r => rank(r) >= rank('legend');
function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2200); }
const vib = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} };

let CARDS, PACKS;
try {
  [CARDS, PACKS] = await Promise.all(['cards.json', 'packs.json'].map(u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw r.status; return r.json(); })));
} catch (e) { toast('카드 데이터를 못 불러왔어. 새로고침 해줘'); return; }
const SERIES = PACKS.filter(p => p.available), BASE = SERIES[0];
/* 3탄: 실제 계절 픽업 */
const SEA = { win: ['❄️', '겨울', 12], spr: ['🌸', '봄', 3], sum: ['☀️', '여름', 6], aut: ['🍂', '가을', 9] };
const curSea = (() => { const m = new Date().getMonth() + 1; return m === 12 || m <= 2 ? 'win' : m <= 5 ? 'spr' : m <= 8 ? 'sum' : 'aut'; })();
const seaEnd = (() => { const d = new Date(), m = d.getMonth() + 1, endM = { win: 2, spr: 5, sum: 8, aut: 11 }[curSea], y = d.getFullYear() + (curSea === 'win' && m === 12 ? 1 : 0); return new Date(y, endM, 0); })();
const seaOf = c => { const P = PACKS.find(p => p.set === c.set); if (!P || !P.seasons) return null; for (const k in P.seasons) if (P.seasons[k].indexOf(c.sign) >= 0) return k; return null; };
PACKS.forEach(p => { if (p.seasons) p.boost = { signs: p.seasons[curSea], mult: p.seasonMult || 3 }; });
/* 시리즈당 팩 1종. 무료팩이 있으면 무료로, 없으면 별코인으로 */
const COST = 150;
let PACK = BASE;
const pk = () => PACK.pk || PACK.id;
const byId = {}; CARDS.forEach(c => byId[c.id] = c);

/* ---- 저장 ---- */
const KEY = 'oa-stella';
let S = { v: 1, cards: {}, opened: 0, pity: {}, coins: 500, fp: 3, ft: Date.now(), day: '', ms: 0, exp: [null, null, null], best: 0, foil: {}, dust: 0, mis: null, sd: {}, gold: 0 };
try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.v === 1) S = Object.assign(S, d); } catch (e) {}
let save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('저장 공간이 막혀 있어서 기록이 안 남아'); } };
const owned = () => CARDS.filter(c => S.cards[c.id]).length;
const setCards = set => CARDS.filter(c => c.set === set);
const ownedIn = set => setCards(set).filter(c => S.cards[c.id]).length;

/* ---- 배경 별 ---- */
(function sky() {
  const cv = $('sky'), g = cv.getContext('2d'); let W, H, stars = [], shoot = null, last = 0;
  const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; stars = Array.from({ length: 130 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.4 + .3, p: Math.random() * 7 })); };
  addEventListener('resize', size); size();
  (function frame(ts) {
    requestAnimationFrame(frame);
    if (ts - last < 33 || !$('open').hidden) return; last = ts;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#06041a'); bg.addColorStop(.55, '#150c3c'); bg.addColorStop(1, '#070518'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (const s of stars) { g.globalAlpha = .25 + .7 * Math.abs(Math.sin((ts || 0) / 900 + s.p)); g.fillStyle = '#fff'; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    if (!shoot && Math.random() < .006) shoot = { x: Math.random() * W, y: Math.random() * H * .4, t: 0 };
    if (shoot) { shoot.t += .05; const x = shoot.x + shoot.t * 260, y = shoot.y + shoot.t * 130; const gr = g.createLinearGradient(x - 70, y - 35, x, y); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,' + Math.max(0, 1 - shoot.t) + ')'); g.strokeStyle = gr; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 70, y - 35); g.lineTo(x, y); g.stroke(); if (shoot.t >= 1) shoot = null; }
  })(0);
})();

/* ---- 카드 만들기 + 기울이기 ---- */
function makeCard(c, down, artW) {
  const root = el('div', 'card' + (down ? ' down' : '')); root.dataset.r = c.rarity; root.dataset.set = c.set;
  const tilt = el('div', 'tilt'), flip = el('div', 'flip'), front = el('div', 'face front'), back = el('div', 'face back');
  const art = el('div', 'art'); Art.paint(art, c, artW || 500);
  const top = el('div', 'top'); top.append(el('span', 'rl', RAR[c.rarity].n), el('span', null, 'No.' + String(c.no).padStart(3, '0')));
  const sk = seaOf(c); if (sk) { const sb = el('span', 'sea' + (sk === curSea ? ' now' : ''), SEA[sk][0]); sb.title = SEA[sk][1] + ' 별자리'; top.appendChild(sb); }
  const bot = el('div', 'bot'); bot.append(el('div', 'nm', c.name), el('div', 'ds', c.desc), el('div', 'st', '★'.repeat(rank(c.rarity) + 1)));
  front.append(art, el('div', 'holo'), el('div', 'spark'), bot, el('div', 'glare'), top, el('div', 'frame'));
  flip.append(front, back); tilt.append(flip); root.append(tilt);
  root.addEventListener('pointerdown', e => spinStart(root, e));
  root.addEventListener('pointermove', e => { if (spinMove(root, e)) return; const b = root.getBoundingClientRect(); setTilt(root, (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); root._hold = performance.now(); });
  ['pointerup', 'pointercancel'].forEach(n => root.addEventListener(n, () => { const sp = root._sp; if (sp && sp.on) { sp.on = 0; sp.last = performance.now(); if (root._dragged) lastSpin = sp.last; } }));
  root.addEventListener('pointerleave', () => root._hold = 0);
  return root;
}
/* 드래그로 카드 자유롭게 돌리기 (앞면 공개된 카드만) */
let lastSpin = 0;
function spinStart(root, e) {
  root._dragged = false;
  if (root.classList.contains('down') || !root.closest('#slot, #mcard, #spread')) return;
  const sp = root._sp || (root._sp = { ry: 0, rx: 0, v: 0, vx: 0 });
  sp.on = 1; sp.x = e.clientX; sp.y = e.clientY; sp.mv = 0; sp.last = performance.now();
  try { root.setPointerCapture(e.pointerId); } catch (_) {}
}
function spinMove(root, e) {
  const sp = root._sp; if (!sp || !sp.on) return false;
  const dx = e.clientX - sp.x, dy = e.clientY - sp.y; sp.x = e.clientX; sp.y = e.clientY;
  sp.mv += Math.abs(dx) + Math.abs(dy); if (sp.mv > 8) root._dragged = true;
  sp.ry += dx * .7; sp.rx = Math.max(-75, Math.min(75, sp.rx - dy * .5)); sp.v = Math.max(-30, Math.min(30, dx * .7)); sp.vx = Math.max(-20, Math.min(20, -dy * .5)); sp.last = performance.now();
  applySpin(root); return true;
}
function applySpin(root) {
  const sp = root._sp, s = root.style, a = sp.ry * Math.PI / 180;
  s.setProperty('--ry', sp.ry + 'deg'); s.setProperty('--rx', sp.rx + 'deg');
  s.setProperty('--px', (50 + Math.sin(a) * 50) + '%'); s.setProperty('--py', (50 - sp.rx / 1.5) + '%');
}
function spinStep(root, t) { // true면 돌리는 중이라 기본 흔들림 건너뜀
  const sp = root._sp; if (!sp) return false;
  if (sp.on) return true;
  if (Math.abs(sp.v) > .15 || Math.abs(sp.vx) > .15) { sp.ry += sp.v; sp.v *= .95; sp.rx = Math.max(-75, Math.min(75, sp.rx + sp.vx)); sp.vx *= .88; sp.last = t; applySpin(root); return true; }
  if (t - sp.last < 2500) return true;
  const target = Math.round(sp.ry / 360) * 360; sp.ry += (target - sp.ry) * .12; sp.rx *= .85; applySpin(root);
  if (Math.abs(target - sp.ry) < .5 && Math.abs(sp.rx) < .5) { root._sp = null; root.style.setProperty('--ry', '0deg'); root.style.setProperty('--rx', '0deg'); }
  return true;
}
function setTilt(card, x, y) {
  x = Math.max(0, Math.min(1, x)); y = Math.max(0, Math.min(1, y));
  const s = card.style;
  s.setProperty('--ry', ((x - .5) * 28) + 'deg'); s.setProperty('--rx', ((.5 - y) * 24) + 'deg');
  s.setProperty('--px', (x * 100) + '%'); s.setProperty('--py', (y * 100) + '%');
}
/* 손을 안 대고 있으면 폰 기울기를 따라가고, 그것도 없으면 살살 흔들림 */
let gyro = null, gyroAsked = false;
function onGyro(e) { if (e.gamma == null) return; gyro = { x: .5 + Math.max(-30, Math.min(30, e.gamma)) / 60, y: .5 + Math.max(-30, Math.min(30, e.beta - 45)) / 60 }; }
function askGyro() {
  if (gyroAsked || !window.DeviceOrientationEvent) return; gyroAsked = true;
  const D = window.DeviceOrientationEvent;
  if (typeof D.requestPermission === 'function') D.requestPermission().then(p => { if (p === 'granted') addEventListener('deviceorientation', onGyro); }).catch(() => {});
  else addEventListener('deviceorientation', onGyro);
}
(function idle() {
  let last = 0;
  (function f(t) {
    requestAnimationFrame(f);
    if (t - last < 33) return; last = t;
    document.querySelectorAll('#slot .card, #mcard .card, #spread .card').forEach(c => {
      if (spinStep(c, t)) return;
      if (c.parentElement.id === 'spread') return;
      if (c._hold && t - c._hold < 1500) return;
      if (gyro) setTilt(c, gyro.x, gyro.y); else setTilt(c, .5 + Math.sin(t / 1100) * .28, .5 + Math.cos(t / 1500) * .22);
    });
  })(0);
})();

/* ---- 화면 전환 ---- */
document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  Snd.init(); Snd.click();
  document.querySelectorAll('nav button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + b.dataset.v));
  if (b.dataset.v === 'dex') drawDex();
  scrollTo(0, 0);
});
const muteBtn = $('mute'), muteIcon = () => muteBtn.textContent = Snd.muted ? '🔇' : '🔊';
muteBtn.onclick = () => { Snd.init(); Snd.toggle(); muteIcon(); }; muteIcon();

function refresh() {
  $('stPacks').textContent = S.opened.toLocaleString();
  $('stDex').textContent = Math.floor(ownedIn(PACK.set) / setCards(PACK.set).length * 100) + '%';
  $('stPity').textContent = (PACK.pity.packs - (S.pity[pk()] || 0)) + '팩';
}
const packCanvases = [document.querySelector('#pack canvas'), ...document.querySelectorAll('.tp canvas')];
const paintPacks = () => packCanvases.forEach(c => Art.pack(c, PACK));
PACK = SERIES[S.ser | 0] || BASE;
function drawSeries() {
  const box = $('series'); box.replaceChildren(); if (SERIES.length < 2) return;
  SERIES.forEach((p, i) => {
    const b = el('button', p === PACK ? 'on' : '', p.sub.split(' · ')[0] + ' ' + p.name);
    if (p.isNew) b.appendChild(el('i', 'nw', 'NEW'));
    b.onclick = () => { if (busy || p === PACK) return; Snd.init(); Snd.click(); setSeries(i); };
    box.appendChild(b);
  });
}
function drawSeason() {
  const b = $('season'); if (!PACK.seasons) { b.hidden = true; return; }
  const P = PACK, names = P.seasons[curSea].map(s => (CARDS.find(c => c.set === P.set && c.sign === s && c.rarity === 'rare') || {}).name || s).map(n => n.replace(/자리$/, ''));
  b.replaceChildren(); b.className = 'sea-' + curSea;
  b.append(el('b', null, SEA[curSea][0] + ' 지금은 ' + SEA[curSea][1] + ' 픽업!'), el('span', null, names.join('·') + ' 카드가 ' + (P.seasonMult || 3) + '배 잘 나와'), el('small', null, (seaEnd.getMonth() + 1) + '월 ' + seaEnd.getDate() + '일까지 · 계절이 바뀌면 픽업도 바뀌어'));
  b.hidden = false;
}
function setSeries(i) {
  PACK = SERIES[i] || BASE; S.ser = i; save();
  $('packName').textContent = PACK.name; $('packSub').textContent = PACK.sub;
  paintPacks(); refresh(); drawSeries(); drawSeason();
  if (typeof hud === 'function') hud(); if (typeof drawRates === 'function') drawRates();
  const w = $('packWrap') || document.querySelector('.packwrap'); if (w) { w.classList.remove('swap'); void w.offsetWidth; w.classList.add('swap'); }
}
drawSeries(); drawSeason();
$('packName').textContent = PACK.name; $('packSub').textContent = PACK.sub;
paintPacks(); if (document.fonts) document.fonts.load('900 86px Cinzel').then(() => document.fonts.ready).then(paintPacks).catch(() => {});
refresh();

/* ---- 미리보기 (?fx=legend|mystic|divine|final) : 도감·기록에 안 남음 ---- */
const PREVIEW = new URLSearchParams(location.search).get('fx');

/* ---- 1) 꾹 눌러 모으기 ---- */
const wrap = document.querySelector('.packwrap'), packBtn = $('pack');
let charge = 0, holding = false, chargeSnd = null, chargeRaf = 0, busy = false, prevT = 0, tickAt = 0;
function chargeLoop(t) {
  const dt = Math.max(0, Math.min(.05, (t - prevT) / 1000)); prevT = t;
  charge = Math.max(0, Math.min(1, charge + (holding ? dt / 1.25 : -dt * 2.2)));
  wrap.style.setProperty('--p', charge.toFixed(3));
  if (chargeSnd) chargeSnd.set(charge);
  const b = packBtn.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
  if (holding) {
    FX.converge(x, y, ['#c9a8ff', '#ffe9a8', '#8fe6ff'], 1 + (charge * 4 | 0));
    if (t > tickAt) { Snd.tick(charge); vib(8); tickAt = t + 240 - charge * 180; }
  }
  if (charge >= 1) { endCharge(); start(); return; }
  if (charge > 0 || holding) chargeRaf = requestAnimationFrame(chargeLoop); else endCharge();
}
function endCharge() { cancelAnimationFrame(chargeRaf); chargeRaf = 0; holding = false; charge = 0; wrap.classList.remove('charging'); wrap.style.setProperty('--p', 0); if (chargeSnd) { chargeSnd.stop(); chargeSnd = null; } }
function press() {
  if (busy || holding) return;
  if (!PREVIEW && !canBuy()) { Snd.init(); Snd.click(); toast('별코인이 부족해! 러시나 탐사로 모아 와 ⭐ (무료팩까지 ' + fmtT(FREE_MS - (Date.now() - S.ft)) + ')'); wrap.classList.remove('nope'); void wrap.offsetWidth; wrap.classList.add('nope'); return; }
  Snd.init(); askGyro(); holding = true; wrap.classList.add('charging');
  if (!chargeSnd) chargeSnd = Snd.charge();
  if (!chargeRaf) { prevT = performance.now(); chargeRaf = requestAnimationFrame(chargeLoop); }
}
const release = () => { holding = false; };
packBtn.addEventListener('pointerdown', e => { e.preventDefault(); try { packBtn.setPointerCapture(e.pointerId); } catch (x) {} press(); });
['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(n => packBtn.addEventListener(n, release));
packBtn.addEventListener('contextmenu', e => e.preventDefault());
packBtn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(); } });
packBtn.addEventListener('keyup', release);
addEventListener('blur', release);

/* ---- 뽑기 ---- */
let pull = null; // { cards, isNew[], i }
function draw() {
  if (PREVIEW && RAR[PREVIEW]) {
    const r = Gacha.openPack(PACK, CARDS, 0), l = CARDS.filter(c => c.set === PACK.set && c.rarity === PREVIEW);
    r.cards[4] = l[Math.random() * l.length | 0];
    return { cards: r.cards, isNew: r.cards.map(() => false), foil: r.cards.map((c, i) => i === 4 || Math.random() < .2), i: 0, preview: true };
  }
  tickFree(); if (S.fp > 0) { if (S.fp >= FREE_MAX) S.ft = Date.now(); S.fp--; } else S.coins -= COST;
  const r = Gacha.openPack(PACK, CARDS, S.pity[pk()] || 0);
  let dup = 0;
  const isNew = r.cards.map(c => { const n = !S.cards[c.id]; if (!n) dup += DUP[rank(c.rarity)]; S.cards[c.id] = (S.cards[c.id] || 0) + 1; return n; });
  const foil = r.cards.map(c => { const f = Math.random() < FOIL_P; if (f) S.foil[c.id] = (S.foil[c.id] || 0) + 1; return f; });
  S.coins += dup; misAdd('p', 1);
  S.pity[pk()] = r.pity; S.opened++; save(); // 뽑는 순간 저장 (새로고침해도 결과 유지)
  return { cards: r.cards, isNew, foil, i: 0, byPity: r.byPity, dup };
}

const stage = $('open'), tearBox = $('tear'), revealBox = $('reveal'), sumBox = $('summary'), slot = $('slot'), cine = $('cine'), tpack = document.querySelector('.tpack'), cut = document.querySelector('.cut i');
let gen = 0; // 화면을 닫거나 새로 시작하면 진행 중이던 연출을 버림
function resetStage() {
  gen++; FX.clear(); cine.hidden = true; slot.replaceChildren(); slot.className = ''; spread.replaceChildren(); tray.replaceChildren(); spread.classList.remove('dim'); $('flipAll').hidden = true; stage.classList.remove('cine', 'shake', 'frozen', 'glitch');
  tearBox.hidden = revealBox.hidden = sumBox.hidden = true; tpack.classList.remove('torn', 'stack10'); tpack.style.opacity = ''; cut.style.width = '0';
  document.querySelectorAll('.flyp').forEach(x => x.remove()); { const h = tearBox.querySelector('.hint'); if (h) h.innerHTML = '✂️ 점선을 <b>옆으로 밀어서</b> 찢기'; }
}
function start() {
  if (!PREVIEW && !canBuy()) { toast('별코인이 부족해! 러시나 탐사로 모아 와 ⭐ (무료팩까지 ' + fmtT(FREE_MS - (Date.now() - S.ft)) + ')'); busy = false; return; }
  busy = true; pull = draw(); resetStage();
  stage.hidden = false; tearBox.hidden = false; $('skip').hidden = false; $('count').textContent = pull.preview ? '미리보기 (기록 안 됨)' : PACK.name;
  Snd.tick(1); vib(40); flash();
}
function flash() { const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }

/* ---- 2) 찢기 ---- */
let drag = null;
tpack.addEventListener('pointerdown', e => { if (tpack.classList.contains('torn')) return; drag = { x: e.clientX, max: 0, tick: 0 }; try { tpack.setPointerCapture(e.pointerId); } catch (x) {} });
tpack.addEventListener('pointermove', e => {
  if (!drag) return;
  const b = tpack.getBoundingClientRect(), dx = e.clientX - drag.x, p = Math.min(1, Math.abs(dx) / (b.width * .7));
  if (p > drag.max) {
    drag.max = p; cut.style.width = (p * 100) + '%'; cut.parentElement.style.direction = dx < 0 ? 'rtl' : 'ltr'; cut.style.left = dx < 0 ? 'auto' : '0'; cut.style.right = dx < 0 ? '0' : 'auto';
    FX.burst(dx < 0 ? b.right - p * b.width : b.left + p * b.width, b.top + b.height * .14, ['#fff', '#ffe9a8'], 3, 160);
    if (p - drag.tick > .12) { drag.tick = p; Snd.tick(p); vib(10); }
  }
  if (p >= 1) { drag = null; tear(); }
});
['pointerup', 'pointercancel'].forEach(n => tpack.addEventListener(n, () => { if (drag) { drag = null; cut.style.width = '0'; } }));
async function tear() {
  if (tpack.classList.contains('torn')) return;
  const my = gen, b = tpack.getBoundingClientRect();
  tpack.classList.add('torn'); cut.style.width = '0'; Snd.tear(); vib([30, 30, 60]); flash();
  FX.burst(b.left + b.width / 2, b.top + b.height * .14, ['#fff', '#ffe9a8', '#c9a8ff'], 90, 500); FX.ring(b.left + b.width / 2, b.top + b.height * .14, '#ffe9a8');
  await wait(650); if (my !== gen) return;
  tearBox.hidden = true; revealBox.hidden = false; showCard();
}

/* ---- 3) 카드 더미: 탭해서 뒤집고, 다시 탭하면 아래로 (좋은 카드는 마지막) ---- */
let state = 'idle'; // ready | shown | busy
const spread = $('spread'), tray = $('tray');
let order = [], idx = 0;
function showCard() {
  spread.replaceChildren(); slot.replaceChildren(); slot.className = ''; tray.replaceChildren(); spread.classList.remove('dim'); state = 'busy';
  pull.done = pull.cards.map(() => false); pull.els = [];
  order = pull.cards.map((c, i) => i).sort((a, b) => rank(pull.cards[a].rarity) - rank(pull.cards[b].rarity)); idx = 0;
  const T = !!pull.ten;
  pull.cards.forEach((c, i) => { const card = makeCard(c, true, T ? 300 : undefined); if (pull.foil && pull.foil[i]) card.classList.add('foil'); pull.els[i] = card; card.addEventListener('click', e => { e.stopPropagation(); if (card._dragged) return; tapTop(i); }); });
  for (let k = order.length - 1; k >= 0; k--) {
    const kk = T ? Math.min(k, 9) : k, card = pull.els[order[k]], f = (T ? Math.min(k, 6) - 3 : k - 2), rest = 'translateY(' + (-kk * (T ? 2.5 : 4)) + 'px) rotate(' + ((k % 2 ? 1 : -1) * kk * (T ? .9 : 1.6)) + 'deg)';
    card.style.zIndex = 60 - k; card.style.transform = rest; spread.appendChild(card);
    if (T && k >= 12) continue;
    const dl = T ? (11 - k) * 55 : (order.length - 1 - k) * 60;
    card.animate([{ transform: 'translateY(30vh) scale(.4)', opacity: 0 }, { transform: 'translate(' + (f * 26) + '%,' + (-8 - Math.abs(f) * 2) + '%) rotate(' + (f * 14) + 'deg) scale(.8)', opacity: 1, offset: .45 }, { transform: rest, opacity: 1 }], { duration: 950, delay: dl, easing: 'cubic-bezier(.3,1.15,.4,1)', fill: 'backwards' });
    setTimeout(() => { Snd.tick(.3 + Math.min(k, 6) * .12); vib(6); }, dl + 300);
  }
  setCount(); $('revHint').textContent = ' ';
  $('flipAll').hidden = false; $('flipAll').textContent = T ? '⚡⚡ 초고속 넘기기' : '⚡ 빠르게 넘기기';
  const my = gen; setTimeout(() => { if (my === gen) prime(); }, T ? 1650 : 1150);
  (function leak() {
    if (my !== gen || !pull) return;
    pull.els.forEach((card, i) => { if (!pull.done[i] && card.classList.contains('omen') && card.isConnected && Math.random() < .6) { const [x, y] = center(card); FX.burst(x + (Math.random() - .5) * 80, y + (Math.random() - .5) * 120, RAR[pull.cards[i].rarity].fx, 3, 140); } });
    setTimeout(leak, 240);
  })();
}
function prime() {
  const i = order[idx], c = pull.cards[i], card = pull.els[i], last = idx === order.length - 1, b = big(c.rarity);
  card.style.transform = 'none'; if (b) { card.classList.add('omen'); vib(15); }
  $('revHint').textContent = b ? (last ? '✨ 마지막 카드… 심상치 않다 ✨' : '✨ …뭔가 빛나고 있다 ✨') : (last ? '마지막 카드! 탭해서 뒤집기' : '탭해서 뒤집기 (' + (idx + 1) + '/' + order.length + ')');
  state = 'ready';
}
const setCount = () => { $('count').textContent = (pull.preview ? '미리보기 · ' : '') + pull.done.filter(Boolean).length + ' / ' + pull.cards.length; };
function center(node) { const b = node.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }
function markNew(card, i) { if (pull.isNew[i] && !card.querySelector('.badge')) card.appendChild(el('span', 'badge', 'NEW')); }
function tapTop(i) {
  if (!pull || i !== order[idx]) return;
  if (state === 'ready') flipTop(); else if (state === 'shown') sendDown();
}
async function flipTop() {
  const i = order[idx], c = pull.cards[i], card = pull.els[i], my = gen;
  state = 'busy'; pull.done[i] = true; card.classList.remove('omen');
  const quick = auto && pull.ten && c.rarity === 'legend';
  if (big(c.rarity) && !quick) {
    const r0 = spread.getBoundingClientRect(), rr = revealBox.getBoundingClientRect();
    slot.style.inset = (r0.top - rr.top) + 'px auto auto ' + (r0.left - rr.left) + 'px'; slot.style.width = r0.width + 'px'; slot.style.height = r0.height + 'px';
    slot.appendChild(card); spread.classList.add('dim');
    await cinematic(c, card, my); if (my !== gen) return;
  } else {
    card.classList.remove('down'); Snd.flip(); await wait(auto && pull.ten ? 45 : 230); if (my !== gen) return;
    Snd.rarity(c.rarity); const [x, y] = center(card);
    if (quick) { flash(); vib([30, 20, 50]); FX.burst(x, y, RAR[c.rarity].fx, 160, 620); FX.ring(x, y, '#ffffff', 0, 24); floatTxt(x, y - card.offsetHeight * .5, '★ ' + RAR[c.rarity].n + '!', '#ffd36a', 30); }
    FX.burst(x, y, RAR[c.rarity].fx, 10 + rank(c.rarity) * 34, 260 + rank(c.rarity) * 130);
    FX.ring(x, y, RAR[c.rarity].fx[0]); if (rank(c.rarity) >= 2) { FX.ring(x, y, RAR[c.rarity].fx[1], 0, 18); vib(30); }
    card.classList.add('pop');
  }
  markNew(card, i); setCount(); state = 'shown';
  if (pull.foil && pull.foil[i]) { const [fx, fy] = center(card); FX.burst(fx, fy, ['#ff5a9a', '#ffe94a', '#5affb0', '#5ab8ff', '#b06aff'], 90, 520); FX.ring(fx, fy, '#ffffff', 0, 20); floatTxt(fx, fy - card.offsetHeight * .55, '✨ 반짝이!', '#fff', 26); Snd.rarity('epic'); vib([20, 30, 20]); }
  $('revHint').textContent = idx === order.length - 1 ? '탭해서 결과 보기' : '탭해서 다음 카드';
}
function sendDown() {
  const i = order[idx], c = pull.cards[i], card = pull.els[i], my = gen; state = 'busy';
  cine.hidden = true; stage.classList.remove('cine', 'shake'); FX.clear(); spread.classList.remove('dim');
  Snd.tick(.7); setTimeout(() => { if (!slot.firstChild) slot.removeAttribute('style'); }, 400);
  card.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(40vh) scale(.15) rotate(8deg)', opacity: 0 }], { duration: 340, easing: 'ease-in', fill: 'forwards' });
  setTimeout(() => card.remove(), 350);
  const m = makeCard(c, false, 120); m.classList.add('mini'); if (pull.foil && pull.foil[i]) m.classList.add('foil'); setTimeout(() => { tray.appendChild(m); while (tray.children.length > (pull && pull.ten ? 12 : 99)) tray.firstChild.remove(); }, auto && pull.ten ? 60 : 300);
  idx++;
  if (idx >= order.length) { $('flipAll').hidden = true; $('revHint').textContent = ' '; setTimeout(() => { if (my === gen) summary(); }, 650); }
  else setTimeout(() => { if (my === gen) prime(); }, auto && pull.ten ? 25 : 180);
}
revealBox.parentElement.addEventListener('click', e => {
  if (revealBox.hidden || e.target.closest('.topbar') || !pull || idx >= order.length || performance.now() - lastSpin < 300) return;
  tapTop(order[idx]);
});
/* 빠르게 넘기기 */
let auto = false;
$('flipAll').onclick = async e => {
  e.stopPropagation(); if (auto || !pull) return; auto = true; const my = gen;
  try {
    while (my === gen && idx < order.length) {
      while (state === 'busy') { await wait(50); if (my !== gen) return; }
      if (idx >= order.length) break;
      const b = big(pull.cards[order[idx]].rarity);
      if (state === 'ready') { await flipTop(); if (my !== gen) return; await wait(b ? (pull.ten ? (pull.cards[order[idx]] && pull.cards[order[idx]].rarity === 'legend' ? 450 : 900) : 1300) : pull.ten ? 35 : 260); }
      if (my !== gen) return;
      if (state === 'shown') { sendDown(); await wait(pull.ten ? 45 : 220); }
    }
  } finally { auto = false; }
};
async function cinematic(c, card, my) {
  const r = c.rarity, info = RAR[r], nameEl = cine.querySelector('.rname');
  const alive = () => my === gen;
  card.style.setProperty('--ft', '.1s');
  if (r === 'final') {
    stage.classList.add('cine', 'frozen'); vib(200); await wait(1100); if (!alive()) return;
    stage.classList.remove('frozen'); stage.classList.add('glitch'); FX.noise(1100); Snd.glitch(); vib([40, 40, 40, 40, 40, 40, 200]); await wait(1100); if (!alive()) return;
    stage.classList.remove('glitch');
    cine.hidden = false; cine.dataset.r = r; cine.querySelector('.pillar').hidden = true; nameEl.className = 'rname'; nameEl.textContent = '';
    const [x, y] = center(card); FX.hole(x, y, 2600); Snd.suck(); await wait(350); if (!alive()) return;
    slot.className = 'sucked'; await wait(2300); if (!alive()) return;
    await wait(500); if (!alive()) return;
    slot.style.transition = 'none'; slot.className = ''; void slot.offsetWidth; slot.style.transition = '';
    card.classList.remove('down'); flash(); Snd.rarity(r); vib([300, 60, 200]);
    cine.querySelector('.pillar').hidden = false;
    for (let i = 0; i < 3; i++) setTimeout(() => { if (alive()) { FX.ring(x, y, info.fx[i], 0, 30); FX.burst(x, y, info.fx, 140, 700); } }, i * 220);
  } else {
    stage.classList.add('cine'); cine.hidden = false; cine.dataset.r = r; cine.querySelector('.pillar').hidden = false; nameEl.className = 'rname'; nameEl.textContent = '';
    Snd.pillar(); vib([30, 50, 30, 50, 60]); FX.rise(info.fx, 90 + rank(r) * 20);
    const [x, y] = center(card); FX.converge(x, y, info.fx, 110); card.classList.add('shiver'); await wait(1100); if (!alive()) return;
    card.classList.remove('shiver'); card.style.setProperty('--ft', '1.5s'); card.classList.remove('down'); Snd.flip(); FX.rise(info.fx, 60); await wait(850); if (!alive()) return;
  }
  nameEl.textContent = info.n; nameEl.className = 'rname slam';
  await wait(220); if (!alive()) return;
  if (r !== 'final') { flash(); Snd.rarity(r); vib([200, 50, 120]); }
  stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
  const [x, y] = center(card); FX.burst(x, y, info.fx, 120 + rank(r) * 30, 650); FX.ring(x, y, info.fx[0], 0, 24); FX.rise(info.fx, 80);
  await wait(900);
}
/* 건너뛰기: 찢기 단계면 바로 찢고, 펼친 뒤면 전부 뒤집기 */
$('skip').onclick = e => {
  e.stopPropagation(); if (!pull) return;
  if (!tearBox.hidden) { tear(); return; }
  $('flipAll').click();
};

/* ---- 결과 ---- */
/* ---- 자랑하기: 카드 이미지 만들어서 공유 ---- */
const BRAG_URL = 'https://oryangarcade.github.io/stella/';
async function bragImg(c, foil) {
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const col = RAR[c.rarity].fx, r = rank(c.rarity), rnd = (i => () => (i = (i * 9301 + 49297) % 233280) / 233280)(c.no * 77 + 7);
  const bg = g.createRadialGradient(W / 2, 520, 50, W / 2, 620, 900); bg.addColorStop(0, '#1d1640'); bg.addColorStop(1, '#05040d'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 220; i++) { g.globalAlpha = .2 + rnd() * .7; g.fillStyle = '#fff'; const s = rnd() * 2.4; g.fillRect(rnd() * W, rnd() * H, s, s); } g.globalAlpha = 1;
  const glow = g.createRadialGradient(W / 2, 560, 40, W / 2, 560, 560); glow.addColorStop(0, col[0] + '88'); glow.addColorStop(1, col[0] + '00'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
  const img = new Image(); img.src = Art.temp(c, 620); await new Promise(ok => { img.onload = ok; img.onerror = ok; });
  const cw = 620, ch = 868, x = (W - cw) / 2, y = 110, rr = 30;
  const path = () => { g.beginPath(); g.moveTo(x + rr, y); g.arcTo(x + cw, y, x + cw, y + ch, rr); g.arcTo(x + cw, y + ch, x, y + ch, rr); g.arcTo(x, y + ch, x, y, rr); g.arcTo(x, y, x + cw, y, rr); g.closePath(); };
  g.save(); g.shadowColor = col[0]; g.shadowBlur = 70; path(); g.fillStyle = '#000'; g.fill(); g.restore();
  g.save(); path(); g.clip(); g.drawImage(img, x, y, cw, ch);
  if (foil) { const f = g.createLinearGradient(x, y, x + cw, y + ch); ['#ff5f8f', '#ffd36a', '#6affc0', '#6ac8ff', '#c46aff'].forEach((k, i) => f.addColorStop(i / 4, k)); g.globalCompositeOperation = 'hard-light'; g.globalAlpha = .62; g.fillStyle = f; g.fillRect(x, y, cw, ch); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  const sh = g.createLinearGradient(0, y + ch - 250, 0, y + ch); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.85)'); g.fillStyle = sh; g.fillRect(x, y + ch - 250, cw, 250);
  g.restore();
  g.save(); path(); g.lineWidth = 8; g.strokeStyle = col[0]; g.stroke(); g.restore();
  g.textAlign = 'center'; const F = '"Noto Sans KR","Apple SD Gothic Neo",sans-serif';
  g.font = '900 34px ' + F; g.fillStyle = col[0]; g.fillText('★'.repeat(r + 1) + '  ' + RAR[c.rarity].n + (foil ? '  ✨반짝이' : ''), W / 2, y + ch - 120);
  g.font = '900 64px ' + F; g.fillStyle = '#fff'; g.shadowColor = col[0]; g.shadowBlur = 24; g.fillText(c.name, W / 2, y + ch - 46); g.shadowBlur = 0;
  g.font = '700 34px ' + F; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(c.desc || '', W / 2, y + ch + 66);
  g.font = '700 28px ' + F; g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText('No.' + String(c.no).padStart(3, '0') + ' · 내 도감 ' + CARDS.filter(k => S.cards[k.id]).length + ' / ' + CARDS.length, W / 2, y + ch + 116);
  g.font = '900 54px ' + F; const tg = g.createLinearGradient(W / 2 - 200, 0, W / 2 + 200, 0); tg.addColorStop(0, '#ffe7a0'); tg.addColorStop(1, '#c8a8ff'); g.fillStyle = tg; g.fillText('S T E L L A', W / 2, H - 135);
  g.font = '700 28px ' + F; g.fillStyle = 'rgba(255,255,255,.6)'; g.fillText('오량 아케이드 · oryangarcade.github.io/stella', W / 2, H - 85);
  return new Promise(ok => cv.toBlob(ok, 'image/png'));
}
async function brag(c, foil) {
  Snd.click(); toast('자랑 이미지 만드는 중…');
  const blob = await bragImg(c, foil); if (!blob) { toast('이미지를 못 만들었어'); return; }
  const file = new File([blob], 'stella-' + c.no + '.png', { type: 'image/png' }), text = 'STELLA에서 [' + RAR[c.rarity].n + '] ' + c.name + (foil ? ' ✨반짝이' : '') + ' 뽑았다! 너도 까봐 👉 ' + BRAG_URL;
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  try { await navigator.clipboard.writeText(text); toast('📸 이미지 저장 완료 · 자랑 문구도 복사했어'); } catch (e) { toast('📸 이미지 저장 완료!'); }
}
function bestOf(p) { let b = -1, bi = 0; p.cards.forEach((c, i) => { const v = rank(c.rarity) * 2 + (p.foil && p.foil[i] ? 1 : 0); if (v > b) { b = v; bi = i; } }); return bi; }
function summary() {
  cine.hidden = true; stage.classList.remove('cine', 'shake'); slot.replaceChildren(); tearBox.hidden = revealBox.hidden = true; sumBox.hidden = false; $('skip').hidden = true; state = 'idle';
  const fresh = pull.isNew.filter(Boolean).length;
  $('count').textContent = pull.preview ? '미리보기 (기록 안 됨)' : '';
  $('sumTitle').textContent = pull.byPity ? '🌟 천장 보상 포함!' : fresh ? '새 카드 ' + fresh + '장!' : '획득한 카드';
  $('sumDup').textContent = pull.dup ? '중복 카드 보상 ⭐ +' + pull.dup.toLocaleString() : '';
  tickFree(); $('again').textContent = pull.ten ? '10연차 한 번 더 (⭐ ' + TEN_COST.toLocaleString() + ')' : S.fp > 0 ? '한 팩 더 ✨ (무료 ' + S.fp + ')' : '한 팩 더 ✨ (⭐ ' + COST + ')';
  $('sumGrid').classList.toggle('ten', !!pull.ten);
  { const fc = pull.foil ? pull.foil.filter(Boolean).length : 0; if (fc) $('sumDup').textContent += (pull.dup ? ' · ' : '') + '✨ 반짝이 ' + fc + '장!'; }
  if (pull.ten) { const cnt = {}; pull.cards.forEach(c => cnt[c.rarity] = (cnt[c.rarity] || 0) + 1); $('sumTitle').textContent = '🔟 10연차 결과 · ' + ORDER.slice().reverse().filter(r => cnt[r]).map(r => RAR[r].n + ' ' + cnt[r]).join(' · '); }
  if (!pull.preview) setTimeout(() => { checkMs(); checkSets(); }, 900);
  const g = $('sumGrid'); g.replaceChildren();
  pull.cards.forEach((c, i) => {
    const card = makeCard(c, false, pull.ten ? 160 : 300); card.style.animationDelay = (pull.ten ? i * .025 : i * .07) + 's';
    if (pull.foil && pull.foil[i]) card.classList.add('foil');
    if (pull.isNew[i]) card.appendChild(el('span', 'badge', 'NEW'));
    card.onclick = () => detail(c); g.appendChild(card);
  });
  { let bb = $('bragB'); if (!bb) { bb = el('button', 'ghost', ''); bb.id = 'bragB'; $('again').parentNode.insertBefore(bb, $('close')); }
    const bi = bestOf(pull), bc = pull.cards[bi], bf = !!(pull.foil && pull.foil[bi]);
    bb.hidden = !!pull.preview || (rank(bc.rarity) < 2 && !bf); bb.textContent = '📸 ' + RAR[bc.rarity].n + ' 자랑하기';
    bb.onclick = e => { e.stopPropagation(); brag(bc, bf); }; }
  Snd.click(); refresh();
}
function closeStage() { resetStage(); stage.hidden = true; busy = false; pull = null; state = 'idle'; refresh(); }
$('close').onclick = e => { e.stopPropagation(); closeStage(); };
$('again').onclick = e => { e.stopPropagation(); Snd.click(); const t = pull && pull.ten; closeStage(); t ? ten() : start(); };

/* ---- 도감 ---- */
let filter = 'all';
const lazy = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { lazy.unobserve(x.target); Art.paint(x.target, byId[x.target.dataset.id], 240); } }), { rootMargin: '300px' });
let dexSet = null;
function drawDex() {
  if (dexSet === null) dexSet = PACK.set;
  const POOL = dexSet === 'all' ? CARDS : setCards(dexSet);
  const n = POOL.filter(c => S.cards[c.id]).length, pct = Math.floor(n / POOL.length * 1000) / 10;
  $('dexPct').textContent = pct + '%'; $('dexCnt').textContent = n + ' / ' + POOL.length; $('dexBar').style.width = pct + '%';
  $('dustN').textContent = (S.dust | 0).toLocaleString(); drawSignSets();
  const SF = $('dexSets'); SF.replaceChildren();
  if (SERIES.length > 1) [['all', '전체'], ...SERIES.map(p => [p.set, p.sub.split(' · ')[0] + ' ' + p.name])].forEach(([v, n]) => { const b = el('button', v === dexSet ? 'on' : '', n); b.onclick = () => { dexSet = v; Snd.click(); drawDex(); }; SF.appendChild(b); });
  const F = $('filters'); F.replaceChildren();
  ['all', ...ORDER].forEach(r => {
    const l = POOL.filter(c => r === 'all' || c.rarity === r);
    const b = el('button', r === filter ? 'on' : '', (r === 'all' ? '전체' : RAR[r].n) + ' ' + l.filter(c => S.cards[c.id]).length + '/' + l.length);
    b.onclick = () => { filter = r; drawDex(); }; F.appendChild(b);
  });
  const G = $('grid'); lazy.disconnect(); G.replaceChildren();
  POOL.filter(c => filter === 'all' || c.rarity === filter).forEach(c => {
    const have = S.cards[c.id], cell = el('button', 'cell' + (have ? '' : ' no')); cell.dataset.r = c.rarity;
    if (have) {
      const a = el('div', 'art'); a.dataset.id = c.id; lazy.observe(a);
      cell.append(a, el('div', 'nm', c.name)); if (have > 1) cell.appendChild(el('span', 'n', '×' + have)); if (S.foil[c.id]) { cell.classList.add('hasfoil'); cell.appendChild(el('span', 'fl', '✨')); }
      cell.onclick = () => detail(c);
    } else {
      const secret = c.rarity === 'final';
      cell.append(el('b', null, secret ? '???' : '?'), el('small', null, secret ? '???' : 'No.' + String(c.no).padStart(3, '0') + ' · ' + RAR[c.rarity].n));
      cell.onclick = () => detail(c);
    }
    G.appendChild(cell);
  });
}
function detail(c, foilView) {
  Snd.init(); Snd.click(); askGyro();
  const have = S.cards[c.id] | 0, mc = makeCard(c, !have); if (foilView) mc.classList.add('foil');
  $('mcard').replaceChildren(mc); drawMact(c, foilView);
  const sk = seaOf(c);
  $('minfo').textContent = !have ? '아직 못 뽑은 카드야 · 별가루로 만들 수 있어' : ('보유 ' + have + '장' + (S.foil[c.id] ? ' (✨반짝이 ' + S.foil[c.id] + ')' : '') + ' · ') + (sk ? SEA[sk][0] + ' ' + SEA[sk][1] + ' 별자리' + (sk === curSea ? ' (지금 픽업 중!) · ' : ' · ') : '') + '드래그하면 카드를 빙글빙글 돌려볼 수 있어 (뒷면까지!)';
  $('modal').hidden = false;
}
const closeModal = () => { $('modal').hidden = true; $('mcard').replaceChildren(); };
$('modal').querySelector('.x').onclick = closeModal;
$('modal').addEventListener('click', e => { if (e.target.id === 'modal' && performance.now() - lastSpin > 300) closeModal(); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('modal').hidden) closeModal(); else if (!stage.hidden) closeStage(); } });

/* ---- 확률표 (packs.json 값 그대로) ---- */
function drawRates() {
  const R = PACK.rates, n = PACK.size, body = $('rateBody'); body.replaceChildren(); $('rules').replaceChildren(); $('rateFor').textContent = PACK.name;
  const gMin = rank(PACK.guarantee), gSum = ORDER.filter(r => rank(r) >= gMin).reduce((a, r) => a + R[r], 0) / 100, allLow = Math.pow(1 - gSum, n);
  ORDER.forEach(r => {
    const p = R[r] / 100;
    let one = 1 - Math.pow(1 - p, n); if (rank(r) >= gMin) one += allLow * p / gSum;
    const tr = el('tr'); tr.dataset.r = r;
    tr.append(el('td', null, RAR[r].n), el('td', null, R[r] + '%'), el('td', null, (one * 100).toFixed(one < .01 ? 3 : 1) + '%'), el('td', null, String(CARDS.filter(c => c.set === PACK.set && c.rarity === r).length)));
    body.appendChild(tr);
  });
  const L = $('rules');
  ['팩 1개 = 카드 ' + n + '장', RAR[PACK.guarantee].n + ' 이상 1장 확정 (5장이 전부 그 아래면 1장을 다시 뽑아)', PACK.pity.packs + '팩 안에 ' + RAR[PACK.pity.rarity].n + ' 1장은 무조건 (천장). 미스틱부터는 순수 운', '팩 확률에는 천장은 빼고 계산했어'].forEach(t => L.appendChild(el('li', null, t)));
}
drawRates();
/* ================= 별코인 · 무료팩 · 출석 · 컬렉션 보상 ================= */
const FREE_MS = 4 * 60 * 1000, FREE_MAX = 3;
const DUP = [5, 12, 30, 120, 400, 1500, 8000]; // 중복 카드 보상 (등급순)
function tickFree() {
  const now = Date.now(); if (S.fp >= FREE_MAX) { S.ft = now; return; }
  const k = Math.floor((now - S.ft) / FREE_MS);
  if (k > 0) { S.fp = Math.min(FREE_MAX, S.fp + k); S.ft = S.fp >= FREE_MAX ? now : S.ft + k * FREE_MS; save(); }
}
function fmtT(ms) { ms = Math.max(0, ms); const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x; }
function canBuy() { tickFree(); return S.fp > 0 || S.coins >= COST; }
let shownCoins = S.coins;
function hud() {
  tickFree();
  if (shownCoins !== S.coins) { const pill = $('coinP'); pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump'); shownCoins = S.coins; }
  $('coins').textContent = S.coins.toLocaleString(); $('freeN').textContent = S.fp + '/' + FREE_MAX;
  const p = $('price'), left = fmtT(FREE_MS - (Date.now() - S.ft));
  p.innerHTML = S.fp > 0 ? '🎁 무료로 열기 <b>' + S.fp + '</b> / ' + FREE_MAX + (S.fp < FREE_MAX ? ' <small>· 다음 충전 ' + left + '</small>' : '')
    : '⭐ <b>' + COST + '</b>' + (S.coins < COST ? ' <small>· 별코인 부족</small>' : '') + ' <small>· 무료팩 ' + left + '</small>';
  wrap.classList.toggle('locked', !PREVIEW && !canBuy());
  if ($('v-exp').classList.contains('on')) tickExp();
}
setInterval(hud, 1000);
function gain(n, x, y) {
  S.coins += n; save(); hud();
  if (x != null) { FX.burst(x, y, ['#ffd36a', '#fff6c0', '#ffb21a'], 40, 420); floatTxt(x, y - 20, '+' + n.toLocaleString(), '#ffd36a', 30); }
}
function floatTxt(x, y, t, col, size) {
  const d = el('div', 'ftxt', t); d.style.cssText = 'left:' + x + 'px;top:' + y + 'px;color:' + col + ';font-size:' + (size || 22) + 'px';
  document.body.appendChild(d); d.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-90%) scale(1.15)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-220%) scale(1)', opacity: 0 }], { duration: 950, easing: 'ease-out' }).onfinish = () => d.remove();
}
function bigBanner(t, col) {
  const d = el('div', 'bban', t); d.style.color = col || '#fff'; document.body.appendChild(d);
  d.animate([{ transform: 'translate(-50%,-50%) scale(2.4)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .18 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .8 }, { transform: 'translate(-50%,-50%) scale(.9)', opacity: 0 }], { duration: 1500, easing: 'ease-out' }).onfinish = () => d.remove();
}
/* 컬렉션: 10종마다 보상 */
const msReward = k => 150 + k * 100;
function checkMs() {
  const k = Math.floor(owned() / 10);
  if (k > (S.ms | 0)) {
    let tot = 0; for (let i = (S.ms | 0) + 1; i <= k; i++) tot += msReward(i);
    S.ms = k; Snd.rarity('epic'); bigBanner('도감 ' + k * 10 + '종 달성!', '#ffd36a'); gain(tot, innerWidth / 2, innerHeight * .4); toast('컬렉션 보상 ⭐ +' + tot);
  }
}
/* 출석 */
(function () {
  const d = new Date(), today = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  if (!PREVIEW && S.day !== today) { const first = !S.day; S.day = today; S.coins += 300; save(); setTimeout(() => { Snd.init(); toast(first ? '환영해! 시작 선물 ⭐ 500 + 출석 ⭐ 300' : '오늘의 출석 보상 ⭐ +300'); hud(); }, 700); }
})();
document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.v === 'exp') buildExp();
  if (b.dataset.v === 'rush') rushIntro(); else if (RUSH && RUSH.on) rushStop();
  if (b.dataset.v === 'home') hud();
}));

/* ================= 탐사 ================= */
const DURS = [[3, '3분', 15], [15, '15분', 60], [60, '1시간', 220], [240, '4시간', 700]];
const EMUL = [1, 1.6, 2.6, 4.5, 8, 14, 30];
const DEST = ['토성 고리 항로', '안드로메다 외곽', '오리온 성운 심부', '퀘이사 관측소', '블랙홀 근처 궤도', '혜성의 꼬리', '은하 중심부', '얼음 위성 기지', '펄서 등대', '미지의 성단', '황도 12궁 신전', '플레이아데스 성단'];
const away = id => S.exp.some(e => e && e.id === id);
function tickExp() {
  const now = Date.now();
  document.querySelectorAll('.eslot[data-i]').forEach(d => {
    const e = S.exp[+d.dataset.i]; if (!e) return;
    const left = e.end - now, pr = Math.min(1, (now - e.start) / (e.end - e.start));
    const pb = d.querySelector('.pb i'); if (pb) pb.style.width = (pr * 100) + '%';
    const tl = d.querySelector('.tl');
    if (left <= 0 && !d.classList.contains('done')) buildExp(); else if (tl) tl.textContent = '귀환까지 ' + fmtT(left);
  });
}
function buildExp() {
  const box = $('slots'); box.replaceChildren(); const now = Date.now();
  let ready = 0;
  S.exp.forEach((e, i) => {
    const d = el('div', 'eslot');
    if (!e) { d.classList.add('empty'); d.textContent = '＋ 카드 보내기'; d.onclick = () => openPick(i); box.appendChild(d); return; }
    const c = byId[e.id]; d.dataset.i = i; d.dataset.r = c.rarity;
    const mc = makeCard(c, false, 160); mc.classList.add('emc'); d.appendChild(mc);
    const sb = el('div', 'sb'); const done = now >= e.end; if (done) ready++;
    sb.append(el('b', null, c.name), el('div', 'd', '📍 ' + e.dest), el('div', 'd', '보상 ⭐ ' + e.reward));
    if (!done) { const pb = el('div', 'pb'); pb.appendChild(el('i')); sb.append(pb, el('div', 'd tl')); }
    d.appendChild(sb);
    if (done) { d.classList.add('done'); const b = el('button', 'primary sm', '보상 받기'); b.onclick = ev => { ev.stopPropagation(); claim(i, d); }; d.appendChild(b); }
    else d.appendChild(el('div', 'trail'));
    box.appendChild(d);
  });
  $('expAll').hidden = ready < 2;
  tickExp();
}
$('expAll').onclick = () => { document.querySelectorAll('.eslot.done').forEach((d, k) => setTimeout(() => claim(+d.dataset.i, d), k * 180)); };
function claim(i, d) {
  const e = S.exp[i]; if (!e || Date.now() < e.end) return;
  S.exp[i] = null; const r = d.getBoundingClientRect(); Snd.rarity('rare'); vib(30);
  gain(e.reward, r.left + r.width * .6, r.top + r.height / 2); toast('탐사 귀환! ⭐ +' + e.reward); buildExp();
}
function openPick(slotI) {
  const p = $('pick'); p.replaceChildren(); p.hidden = false; p.scrollTop = 0;
  p.append(el('h3', null, '탐사 보낼 카드 고르기'), el('div', 'sub', '등급이 높을수록 보상이 커져 (탐사 중인 카드는 못 골라)'));
  const g = el('div', 'pgrid');
  const L = CARDS.filter(c => S.cards[c.id] && !away(c.id)).sort((a, b) => rank(b.rarity) - rank(a.rarity));
  if (!L.length) g.appendChild(el('div', 'sub', '보낼 카드가 없어. 팩부터 까자!'));
  L.forEach(c => { const m = makeCard(c, false, 200); m.onclick = () => pickDur(slotI, c); g.appendChild(m); });
  const x = el('button', 'ghost', '닫기'); x.onclick = () => p.hidden = true;
  p.append(g, x);
}
function pickDur(slotI, c) {
  const p = $('pick'); p.replaceChildren(); p.classList.add('mid');
  const m = makeCard(c, false); m.classList.add('pbig'); p.appendChild(m);
  p.appendChild(el('div', 'sub', c.name + ' · ' + RAR[c.rarity].n + ' (보상 x' + EMUL[rank(c.rarity)] + ') — 탐사 시간을 골라'));
  const ds = el('div', 'durs');
  DURS.forEach(d => {
    const rw = Math.round(d[2] * EMUL[rank(c.rarity)]), b = el('button', 'dur');
    b.append(el('b', null, d[1]), el('small', null, '⭐ ' + rw.toLocaleString()));
    b.onclick = () => {
      const now = Date.now(); S.exp[slotI] = { id: c.id, start: now, end: now + d[0] * 60000, reward: rw, dest: DEST[Math.random() * DEST.length | 0] }; save(); misAdd('e', 1);
      Snd.pillar(); vib(40); const r = m.getBoundingClientRect();
      m.animate([{ transform: 'none' }, { transform: 'translateY(30px) scale(.95)', offset: .2 }, { transform: 'translateY(-120vh) scale(.4) rotate(-8deg)' }], { duration: 800, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' });
      for (let k = 0; k < 8; k++) setTimeout(() => FX.burst(r.left + r.width / 2, r.bottom - k * 30, ['#ffd36a', '#ff8a3a', '#fff'], 10, 160), k * 70);
      setTimeout(() => { p.hidden = true; p.classList.remove('mid'); buildExp(); toast('🚀 ' + c.name + ' 탐사 출발!'); }, 780);
    };
    ds.appendChild(b);
  });
  const x = el('button', 'ghost', '뒤로'); x.onclick = () => { p.classList.remove('mid'); openPick(slotI); };
  p.append(ds, x);
}

/* ================= 별똥별 러시 (30초 미니게임) ================= */
let RUSH = null;
const rc = $('rc'), rx = rc.getContext('2d'), TAU = Math.PI * 2;
const MT = { s: { r: 15, v: 1, hp: 1, col: ['#ffb070', '#8a4a2a'] }, b: { r: 25, v: 3, hp: 2, col: ['#ffc890', '#6a3a20'] }, g: { r: 18, v: 8, hp: 1, col: ['#fff2a0', '#d8960a'] }, u: { r: 20, v: 20, hp: 1 }, x: { r: 19, v: -15, hp: 1 } };
function rushBonus() { let b = 0; CARDS.forEach(c => { if (S.cards[c.id]) b += [.4, .6, 1, 2, 4, 6, 10][rank(c.rarity)]; }); return Math.min(150, Math.round(b)); }
function rsRush() { const r = $('rush').getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); rc.width = Math.max(1, r.width * d); rc.height = Math.max(1, r.height * d); rx.setTransform(d, 0, 0, d, 0, 0); RUSH.W = r.width; RUSH.H = r.height; }
addEventListener('resize', () => { if (RUSH && $('v-rush').classList.contains('on')) rsRush(); });
function rushIntro() {
  if (!RUSH) RUSH = { on: false };
  requestAnimationFrame(() => { rsRush(); rx.clearRect(0, 0, RUSH.W, RUSH.H); });
  const o = $('rOver'); o.hidden = false; o.replaceChildren();
  const leg = el('div', 'legend');
  leg.innerHTML = '<span><b style="background:#c87a4a"></b>유성 +1</span><span><b style="background:#8a5a3a;width:16px;height:16px"></b>거대 유성 +3 (2번)</span><span><b style="background:#ffd36a"></b>황금 +8</span><span><b style="background:linear-gradient(90deg,#ff5a7a,#5ab4ff)"></b>무지개 +20 · 피버!</span><span><b style="background:#2a0010;box-shadow:0 0 6px #ff2040"></b>블랙홀 −15</span>';
  const go = el('button', 'primary', '시작!'); go.onclick = startRush;
  o.append(el('h1', null, '☄️ 별똥별 러시'), el('div', 'lg2', '손가락(마우스)으로 조준 원을 움직여서 유성을 원 안에 넣으면 부서져! 블랙홀은 피하고, 연속으로 부수면 콤보 배율 UP'), leg,
    el('div', 'lg2', '도감 보너스 +' + rushBonus() + '% · 최고 기록 ' + (S.best | 0)), go);
}
function startRush() {
  Snd.init(); rsRush();
  Object.assign(RUSH, { on: true, t: 0, score: 0, combo: 0, maxC: 0, last: 0, fever: 0, m: [], sp: 0, shards: [], lt: performance.now(), px: RUSH.W / 2, py: RUSH.H * .62, pulse: 0 });
  $('rOver').hidden = true; Snd.pillar(); requestAnimationFrame(rushLoop);
}
function rushStop() { RUSH.on = false; $('rCombo').textContent = ''; $('rush').classList.remove('fever'); }
function spawnM() {
  const R = RUSH, rr = Math.random(); let k = 's';
  if (rr < .1) k = 'x'; else if (rr < .17) k = 'g'; else if (rr < .195 && !R.fever) k = 'u'; else if (rr < .42) k = 'b';
  const speed = (110 + Math.random() * 120 + R.t * 5) * (k === 'g' ? 1.5 : 1) * (R.fever ? 1.15 : 1), ang = Math.PI / 2 + (Math.random() - .5) * .7;
  const pts = []; for (let i = 0; i < 9; i++) pts.push(.75 + Math.random() * .35);
  R.m.push({ k, x: Math.random() * R.W * .9 + R.W * .05, y: -40, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r: MT[k].r, hp: MT[k].hp, rot: Math.random() * 6, vr: (Math.random() - .5) * 3, pts, hit: 0 });
}
function rushLoop(now) {
  const R = RUSH; if (!R.on) return;
  const dt = Math.min(.05, (now - R.lt) / 1000); R.lt = now; R.t += dt;
  if (R.fever > 0) { R.fever -= dt; if (R.fever <= 0) $('rush').classList.remove('fever'); }
  R.sp -= dt; if (R.sp <= 0) { spawnM(); if (Math.random() < .25 + R.t * .01) spawnM(); R.sp = Math.max(.16, .55 - R.t * .012) * (R.fever > 0 ? .45 : 1); }
  if (now - R.last > 1500 && R.combo) { R.combo = 0; $('rCombo').textContent = ''; }
  const RR = R.fever > 0 ? 54 : 42; R.pulse = Math.max(0, R.pulse - dt * 3);
  const rb = rc.getBoundingClientRect();
  R.m.forEach(m => {
    m.x += m.vx * dt; m.y += m.vy * dt; m.rot += m.vr * dt; m.hit = Math.max(0, m.hit - dt); m.cd = Math.max(0, (m.cd || 0) - dt);
    if (!m.dead && m.cd <= 0 && m.y > -10 && Math.hypot(m.x - R.px, m.y - R.py) < RR + m.r * .55) { m.cd = .22; R.pulse = 1; hitM(m, rb.left + m.x, rb.top + m.y); }
  });
  R.m = R.m.filter(m => m.y < R.H + 60 && !m.dead);
  R.shards.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 400 * dt; s.l -= dt * 1.4; }); R.shards = R.shards.filter(s => s.l > 0);
  const left = Math.max(0, 30 - R.t);
  $('rTime').textContent = left.toFixed(1); $('rScore').textContent = R.score; $('rBar').style.width = (left / 30 * 100) + '%';
  drawRush(now);
  if (R.t >= 30) { endRush(); return; }
  requestAnimationFrame(rushLoop);
}
function drawRush(now) {
  const R = RUSH, W = R.W, H = R.H; rx.clearRect(0, 0, W, H); if (!R.on) return;
  if (R.fever > 0) { rx.fillStyle = 'hsla(' + (now / 8) % 360 + ',90%,50%,.12)'; rx.fillRect(0, 0, W, H); }
  for (const m of R.m) {
    const sp = Math.hypot(m.vx, m.vy), ux = m.vx / sp, uy = m.vy / sp, L = m.r * (m.k === 'g' ? 5 : 3.6);
    const tc = m.k === 'x' ? 'rgba(255,40,80,' : m.k === 'g' ? 'rgba(255,220,100,' : m.k === 'u' ? 'hsla(' + ((now / 3) % 360) + ',100%,70%,' : 'rgba(255,150,80,';
    rx.save(); rx.globalCompositeOperation = 'lighter';
    const gr = rx.createLinearGradient(m.x, m.y, m.x - ux * L, m.y - uy * L); gr.addColorStop(0, tc + '.85)'); gr.addColorStop(1, tc + '0)');
    rx.strokeStyle = gr; rx.lineWidth = m.r * 1.3; rx.lineCap = 'round'; rx.beginPath(); rx.moveTo(m.x, m.y); rx.lineTo(m.x - ux * L, m.y - uy * L); rx.stroke();
    const gl = rx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 2.2); gl.addColorStop(0, tc + '.6)'); gl.addColorStop(1, tc + '0)'); rx.fillStyle = gl; rx.beginPath(); rx.arc(m.x, m.y, m.r * 2.2, 0, TAU); rx.fill(); rx.restore();
    rx.save(); rx.translate(m.x, m.y); rx.rotate(m.rot);
    if (m.k === 'x') {
      const pu = 1 + Math.sin(now / 90) * .12;
      rx.fillStyle = '#000'; rx.beginPath(); rx.arc(0, 0, m.r * .8, 0, TAU); rx.fill();
      rx.strokeStyle = 'rgba(255,60,90,.95)'; rx.lineWidth = 3; rx.beginPath(); rx.arc(0, 0, m.r * .85 * pu, 0, TAU); rx.stroke();
      rx.strokeStyle = 'rgba(255,120,150,.6)'; rx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; rx.beginPath(); rx.moveTo(Math.cos(a) * m.r * .9, Math.sin(a) * m.r * .9); rx.lineTo(Math.cos(a) * m.r * 1.25 * pu, Math.sin(a) * m.r * 1.25 * pu); rx.stroke(); }
    } else {
      rx.beginPath(); m.pts.forEach((p, i) => { const a = i / m.pts.length * TAU; i ? rx.lineTo(Math.cos(a) * m.r * p, Math.sin(a) * m.r * p) : rx.moveTo(Math.cos(a) * m.r * p, Math.sin(a) * m.r * p); }); rx.closePath();
      let f;
      if (m.k === 'u') { f = rx.createLinearGradient(-m.r, -m.r, m.r, m.r); const h = (now / 4) % 360; f.addColorStop(0, 'hsl(' + h + ',100%,65%)'); f.addColorStop(.5, 'hsl(' + (h + 120) + ',100%,65%)'); f.addColorStop(1, 'hsl(' + (h + 240) + ',100%,65%)'); }
      else { const T = MT[m.k]; f = rx.createRadialGradient(-m.r * .35, -m.r * .35, 1, 0, 0, m.r * 1.1); f.addColorStop(0, T.col[0]); f.addColorStop(1, T.col[1]); }
      rx.fillStyle = f; rx.fill(); rx.strokeStyle = m.hit > 0 ? '#fff' : 'rgba(255,230,200,.6)'; rx.lineWidth = m.hit > 0 ? 3 : 1.2; rx.stroke();
      if (m.k === 's' || m.k === 'b') { rx.fillStyle = 'rgba(0,0,0,.25)'; rx.beginPath(); rx.arc(m.r * .25, m.r * .1, m.r * .22, 0, TAU); rx.arc(-m.r * .3, m.r * .35, m.r * .14, 0, TAU); rx.fill(); }
      if (m.k === 'b' && m.hp < 2) { rx.strokeStyle = 'rgba(255,240,200,.9)'; rx.lineWidth = 1.5; rx.beginPath(); rx.moveTo(-m.r * .6, -m.r * .2); rx.lineTo(0, 0); rx.lineTo(m.r * .3, -m.r * .6); rx.moveTo(0, 0); rx.lineTo(m.r * .2, m.r * .6); rx.stroke(); }
      if (m.k === 'g') { rx.fillStyle = 'rgba(255,255,255,.9)'; rx.beginPath(); rx.arc(-m.r * .35, -m.r * .35, m.r * .18, 0, TAU); rx.fill(); }
    }
    rx.restore();
  }
  for (const s of R.shards) { rx.save(); rx.globalAlpha = Math.max(0, s.l); rx.fillStyle = s.c; rx.translate(s.x, s.y); rx.rotate(s.l * 8); rx.fillRect(-s.s / 2, -s.s / 2, s.s, s.s); rx.restore(); }
  const RR = (R.fever > 0 ? 54 : 42) * (1 + R.pulse * .12), x = R.px, y = R.py, col = R.fever > 0 ? 'hsl(' + ((now / 4) % 360) + ',100%,70%)' : '#8ad8ff';
  rx.save(); rx.globalCompositeOperation = 'lighter';
  const gg = rx.createRadialGradient(x, y, RR * .6, x, y, RR * 1.25); gg.addColorStop(0, 'rgba(120,200,255,0)'); gg.addColorStop(.8, R.fever > 0 ? 'rgba(255,150,230,.25)' : 'rgba(120,200,255,.22)'); gg.addColorStop(1, 'rgba(120,200,255,0)');
  rx.fillStyle = gg; rx.beginPath(); rx.arc(x, y, RR * 1.25, 0, TAU); rx.fill();
  rx.strokeStyle = col; rx.lineWidth = 2.2 + R.pulse * 2; rx.beginPath(); rx.arc(x, y, RR, 0, TAU); rx.stroke();
  rx.translate(x, y); rx.rotate(now / 600); rx.lineWidth = 3; for (let i = 0; i < 4; i++) { rx.rotate(TAU / 4); rx.beginPath(); rx.arc(0, 0, RR + 7, -.35, .35); rx.stroke(); }
  rx.fillStyle = col; rx.beginPath(); rx.arc(0, 0, 2.5, 0, TAU); rx.fill(); rx.restore();
}
const rMove = e => { const R = RUSH; if (!R) return; const b = rc.getBoundingClientRect(); R.px = Math.max(0, Math.min(R.W, e.clientX - b.left)); R.py = Math.max(0, Math.min(R.H, e.clientY - b.top - (e.pointerType === 'touch' ? 46 : 0))); };
rc.addEventListener('pointermove', rMove); rc.addEventListener('pointerdown', e => { try { rc.setPointerCapture(e.pointerId); } catch (_) {} rMove(e); });
function hitM(m, sx, sy) {
  const R = RUSH;
  if (m.k === 'x') {
    m.dead = 1; R.score = Math.max(0, R.score - 15); R.combo = 0; $('rCombo').textContent = ''; Snd.tear(); vib([60, 30, 60]);
    const rs = $('rush'); rs.classList.remove('shake'); void rs.offsetWidth; rs.classList.add('shake'); flash();
    FX.burst(sx, sy, ['#ff2040', '#ff90a0'], 40, 380); floatTxt(sx, sy - 20, '-15', '#ff5a7a', 28); return;
  }
  m.hp--; m.hit = .12; if (m.hp > 0) { Snd.tick(.5); FX.burst(sx, sy, ['#ffd8a0'], 8, 150); return; }
  m.dead = 1; R.combo++; R.maxC = Math.max(R.maxC, R.combo); R.last = performance.now();
  const mult = (1 + Math.min(3, Math.floor(R.combo / 5) * .5)) * (R.fever > 0 ? 2 : 1), v = Math.round(MT[m.k].v * mult); R.score += v;
  Snd.tick(Math.min(1, .3 + R.combo * .05)); if (R.combo % 10 === 0) Snd.rarity('rare');
  const cols = m.k === 'u' ? RAR.mystic.fx : m.k === 'g' ? ['#fff2a0', '#ffd36a', '#fff'] : ['#ffb070', '#ffd8a0', '#ff8a3a'];
  FX.burst(sx, sy, cols, m.k === 's' ? 14 : m.k === 'b' ? 26 : 40, m.k === 's' ? 200 : 320);
  for (let i = 0; i < 8; i++) R.shards.push({ x: m.x, y: m.y, vx: (Math.random() - .5) * 300, vy: (Math.random() - .8) * 300, l: 1, s: 2 + Math.random() * 4, c: cols[i % cols.length] });
  floatTxt(sx, sy - 18, '+' + v, m.k === 'u' ? '#ff9adf' : m.k === 'g' ? '#ffd36a' : '#fff', m.k === 'u' ? 34 : m.k === 'g' ? 28 : 20);
  if (R.combo >= 3) { const ce = $('rCombo'); ce.textContent = R.combo + ' COMBO' + (mult > 1 ? ' x' + mult : ''); ce.animate([{ transform: 'scale(1.4)' }, { transform: 'scale(1)' }], { duration: 180 }); }
  if (m.k === 'g') { vib(20); FX.ring(sx, sy, '#ffd36a'); Snd.rarity('common'); }
  if (m.k === 'u') { R.fever = 6; $('rush').classList.add('fever'); bigBanner('FEVER x2!', '#ff9adf'); flash(); FX.ring(sx, sy, '#fff', 0, 24); vib([40, 30, 80]); Snd.rarity('epic'); }
}
function endRush() {
  const R = RUSH; R.on = false; $('rCombo').textContent = ''; $('rush').classList.remove('fever');
  const bonus = rushBonus(), got = Math.round(R.score * (1 + bonus / 100)), nb = R.score > (S.best | 0);
  if (nb) S.best = R.score; S.coins += got; save(); hud(); misAdd('r', 1);
  const o = $('rOver'); o.hidden = false; o.replaceChildren();
  const gotEl = el('div', 'got'); gotEl.append('⭐ +', el('span', null, '0'));
  const row = el('div', 'row'), a = el('button', 'primary', '한 판 더!'), h = el('button', 'ghost', '🎴 팩 까러 가기');
  a.onclick = startRush; h.onclick = () => document.querySelector('nav button[data-v=home]').click(); row.append(a, h);
  o.append(el('h1', null, nb ? '🏆 신기록!' : 'TIME UP!'), el('div', 'lg2', '점수 ' + R.score + ' · 최대 콤보 ' + R.maxC + ' · 도감 보너스 +' + bonus + '%'), gotEl, row);
  const st = performance.now(), sp = gotEl.querySelector('span');
  const step = t => { const p = Math.min(1, (t - st) / 900); sp.textContent = Math.round(got * (1 - Math.pow(1 - p, 3))).toLocaleString(); if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
  Snd.rarity(nb ? 'legend' : 'rare'); FX.burst(innerWidth / 2, innerHeight * .45, ['#ffd36a', '#fff6c0', '#ffb21a'], nb ? 120 : 60, 500); if (nb) bigBanner('NEW RECORD', '#ffd36a');
  drawRush(0);
}
/* ================= 반짝이 · 별가루 · 10연차 · 미션 · 세트 ================= */
const FOIL_P = .05;
const DUSTV = [5, 15, 50, 200, 800, 3000, 15000], CRAFTV = DUSTV.map(v => v * 4);
const TEN_COST = 1350;
/* --- 별가루: 갈기·만들기 --- */
function extra(id) { return Math.max(0, (S.cards[id] | 0) - Math.max(1, S.foil[id] | 0)); } // 반짝이·마지막 1장은 남김
function drawMact(c, foilView) {
  let box = $('mact'); if (!box) { box = el('div'); box.id = 'mact'; $('modal').appendChild(box); }
  box.replaceChildren();
  const have = S.cards[c.id] | 0, r = rank(c.rarity);
  if (have) {
    const ex = extra(c.id);
    const g = el('button', 'ghost', '🔨 1장 갈기 (+✨' + DUSTV[r].toLocaleString() + ')'); g.disabled = !ex;
    if (!ex) g.title = '마지막 1장이랑 반짝이는 못 갈아';
    g.onclick = e => { e.stopPropagation(); if (!extra(c.id)) return; S.cards[c.id]--; S.dust = (S.dust | 0) + DUSTV[r]; save(); Snd.tick(.8); const b = g.getBoundingClientRect(); FX.burst(b.left + b.width / 2, b.top, ['#c8a8ff', '#ffffff', '#8ad8ff'], 30, 260); floatTxt(b.left + b.width / 2, b.top - 10, '+✨' + DUSTV[r], '#d8c8ff', 20); detail(c, foilView); if ($('v-dex').classList.contains('on')) drawDex(); };
    box.appendChild(g);
    { const b = el('button', 'ghost', '📸 자랑하기'); b.onclick = e => { e.stopPropagation(); brag(c, !!foilView); }; box.appendChild(b); }
    if (S.foil[c.id]) { const f = el('button', 'ghost', foilView ? '보통 버전 보기' : '✨ 반짝이 버전 보기'); f.onclick = e => { e.stopPropagation(); detail(c, !foilView); }; box.appendChild(f); }
  } else {
    const cost = CRAFTV[r], ok = (S.dust | 0) >= cost;
    const m = el('button', ok ? 'primary' : 'ghost', '✨ 별가루 ' + cost.toLocaleString() + '로 만들기'); m.disabled = !ok;
    if (!ok) box.appendChild(el('div', 'need', '별가루 ' + ((cost - (S.dust | 0)).toLocaleString()) + ' 더 필요 (도감에서 중복 카드를 갈면 모여)'));
    m.onclick = e => { e.stopPropagation(); if ((S.dust | 0) < cost) return; S.dust -= cost; S.cards[c.id] = 1; save(); Snd.rarity(c.rarity); vib([30, 40, 60]); const b = $('mcard').getBoundingClientRect(); FX.burst(b.left + b.width / 2, b.top + b.height / 2, RAR[c.rarity].fx, 120, 520); FX.ring(b.left + b.width / 2, b.top + b.height / 2, '#fff', 0, 22); detail(c); toast('✨ ' + c.name + ' 완성!'); if ($('v-dex').classList.contains('on')) drawDex(); setTimeout(() => { checkMs(); checkSets(); }, 600); };
    box.prepend(m);
  }
}
$('grindAll').onclick = () => {
  let n = 0, d = 0; CARDS.forEach(c => { const x = extra(c.id); if (x) { n += x; d += x * DUSTV[rank(c.rarity)]; } });
  if (!n) { toast('갈 수 있는 중복 카드가 없어'); return; }
  if (!confirm('중복 카드 ' + n + '장을 갈아서 별가루 ' + d.toLocaleString() + '개로 바꿀까?\n(각 카드 1장이랑 반짝이 카드는 남겨둬)')) return;
  CARDS.forEach(c => { const x = extra(c.id); if (x) S.cards[c.id] -= x; }); S.dust = (S.dust | 0) + d; save();
  Snd.rarity('rare'); const b = $('grindAll').getBoundingClientRect(); FX.burst(b.left + b.width / 2, b.top, ['#c8a8ff', '#ffffff', '#8ad8ff'], 80, 420); floatTxt(b.left + b.width / 2, b.top - 14, '+✨' + d.toLocaleString(), '#d8c8ff', 26); drawDex();
};
/* --- 별자리 세트 · 시리즈 완성 --- */
const SET_R = 300, SER_R = 3000;
const SIGN_KO = { ari: '양', tau: '황소', gem: '쌍둥이', cnc: '게', leo: '사자', vir: '처녀', lib: '천칭', sco: '전갈', sgr: '궁수', cap: '염소', aqr: '물병', psc: '물고기',
  ori: '오리온', uma: '큰곰', umi: '작은곰', dra: '용', her: '헤라클레스', cas: '카시오페이아', cep: '케페우스', and: '안드로메다', per: '페르세우스', peg: '페가수스', cyg: '백조', lyr: '거문고',
  cma: '큰개', cmi: '작은개', aur: '마차부', boo: '목동', crb: '북쪽왕관', hya: '바다뱀', crv: '까마귀', cet: '고래', del: '돌고래', sge: '화살', psa: '남쪽물고기', cru: '남십자' };
const signName = (set, sg) => SIGN_KO[sg] || sg;
function drawSignSets() {
  const box = $('signSets'); box.replaceChildren(); if (dexSet === 'all' || !dexSet) { box.hidden = true; return; } box.hidden = false;
  const P = PACKS.find(p => p.set === dexSet); if (!P || !P.signs) return;
  P.signs.forEach(sg => { const l = CARDS.filter(c => c.set === dexSet && c.sign === sg), n = l.filter(c => S.cards[c.id]).length, done = n === l.length; const b = el('span', 'sg' + (done ? ' done' : ''), (done ? '★ ' : '') + signName(dexSet, sg) + ' ' + n + '/' + l.length); box.appendChild(b); });
}
function checkSets() {
  let tot = 0; const msgs = [];
  SERIES.forEach(P => {
    (P.signs || []).forEach(sg => { const k = P.set + ':' + sg; if (S.sd[k]) return; const l = CARDS.filter(c => c.set === P.set && c.sign === sg); if (l.length && l.every(c => S.cards[c.id])) { S.sd[k] = 1; tot += SET_R; msgs.push(signName(P.set, sg) + '자리'); } });
    if (!S.sd[P.set] && setCards(P.set).every(c => S.cards[c.id])) { S.sd[P.set] = 1; S.gold = 1; tot += SER_R; msgs.push(P.name + ' 전부'); }
  });
  if (!tot) return;
  save(); document.body.classList.toggle('goldback', !!S.gold);
  Snd.rarity('legend'); bigBanner(msgs.length > 1 ? '세트 ' + msgs.length + '개 완성!' : msgs[0] + ' 완성!', '#ffd36a'); gain(tot, innerWidth / 2, innerHeight * .42);
  toast('★ ' + msgs.join(', ') + ' 세트 완성! ⭐ +' + tot.toLocaleString() + (msgs.some(m => m.endsWith('전부')) ? ' · 🏅 황금 카드 뒷면 해금!' : ''));
}
document.body.classList.toggle('goldback', !!S.gold);
/* --- 일일 미션 --- */
const MIS = [['p', 3, '팩 3개 까기', 150], ['r', 1, '별똥별 러시 1판', 100], ['e', 1, '탐사 보내기 1번', 80]], MIS_ALL = 200;
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function misNow() { if (!S.mis || S.mis.d !== today()) S.mis = { d: today(), p: 0, r: 0, e: 0, got: [] }; return S.mis; }
function misAdd(k, n) { if (PREVIEW) return; const m = misNow(); m[k] = (m[k] | 0) + n; save(); drawMis(); }
let misOpen = false;
function drawMis() {
  const box = $('mis'); if (!box) return; const m = misNow(); box.replaceChildren();
  const done = MIS.filter(x => (m[x[0]] | 0) >= x[1]).length, ready = MIS.filter(x => (m[x[0]] | 0) >= x[1] && m.got.indexOf(x[0]) < 0).length + (done === MIS.length && m.got.indexOf('all') < 0 ? 1 : 0);
  const hd = el('button', 'mh', '📋 오늘의 미션 ' + done + '/' + MIS.length + (misOpen ? ' ▴' : ' ▾'));
  hd.onclick = () => { misOpen = !misOpen; Snd.click(); drawMis(); }; box.appendChild(hd); box.classList.toggle('ready', !!ready);
  if (ready) { // 받을 보상이 있으면 펼치지 않아도 바로 받기
    const ca = el('button', 'primary sm mca', '🎁 전부 받기'); box.appendChild(ca);
    ca.onclick = ev => { ev.stopPropagation(); let tot = 0;
      MIS.forEach(x => { if ((m[x[0]] | 0) >= x[1] && m.got.indexOf(x[0]) < 0) { m.got.push(x[0]); tot += x[3]; } });
      if (done === MIS.length && m.got.indexOf('all') < 0) { m.got.push('all'); tot += MIS_ALL; }
      const bb = ca.getBoundingClientRect(); if (tot) gain(tot, bb.left + bb.width / 2, bb.top); Snd.rarity('rare'); drawMis(); };
  }
  if (!misOpen) return;
  const row = (label, cur, need, rw, key) => {
    const r = el('div', 'mr'), got = m.got.indexOf(key) >= 0, ok = cur >= need;
    r.append(el('span', 't', label), el('span', 'pr', Math.min(cur, need) + '/' + need));
    const b = el('button', ok && !got ? 'primary sm' : 'ghost sm', got ? '받음 ✓' : '⭐ ' + rw); b.disabled = got || !ok;
    b.onclick = () => { if (got || !ok) return; m.got.push(key); const bb = b.getBoundingClientRect(); gain(rw, bb.left + bb.width / 2, bb.top); Snd.rarity('rare'); drawMis(); };
    r.appendChild(b); box.appendChild(r);
  };
  MIS.forEach(x => row(x[2], m[x[0]] | 0, x[1], x[3], x[0]));
  row('🌟 전부 완료 보너스', done, MIS.length, MIS_ALL, 'all');
}
drawMis();
/* --- 10연차 --- */
async function ten() {
  if (busy) return;
  if (PREVIEW) { toast('미리보기에서는 10연차를 못 해'); return; }
  if (S.coins < TEN_COST) { toast('별코인이 ' + (TEN_COST - S.coins).toLocaleString() + ' 부족해!'); return; }
  busy = true; Snd.init(); S.coins -= TEN_COST;
  let all = [], isNew = [], foil = [], dup = 0, byPity = false;
  for (let i = 0; i < 10; i++) { const r = Gacha.openPack(PACK, CARDS, S.pity[pk()] || 0); S.pity[pk()] = r.pity; if (r.byPity) byPity = true; all = all.concat(r.cards); }
  if (!all.some(c => rank(c.rarity) >= rank('epic'))) { const l = CARDS.filter(c => c.set === PACK.set && c.rarity === 'epic'); all[all.length - 1] = l[Math.random() * l.length | 0]; }
  all.sort((a, b) => rank(a.rarity) - rank(b.rarity));
  all.forEach(c => { const n = !S.cards[c.id]; if (!n) dup += DUP[rank(c.rarity)]; S.cards[c.id] = (S.cards[c.id] || 0) + 1; isNew.push(n); const f = Math.random() < FOIL_P; if (f) S.foil[c.id] = (S.foil[c.id] || 0) + 1; foil.push(f); });
  S.coins += dup; S.opened += 10; misAdd('p', 10); save(); hud();
  pull = { cards: all, isNew, foil, i: 0, byPity, dup, ten: true };
  resetStage(); stage.hidden = false; tearBox.hidden = false; $('skip').hidden = false; $('count').textContent = '🔟 ' + PACK.name + ' 10연차';
  tearBox.querySelector('.hint').innerHTML = '✂️ 10팩 한꺼번에 <b>옆으로 밀어서</b> 찢기';
  const my = gen; tpack.style.opacity = '0'; await wait(60);
  const cv = document.createElement('canvas'); Art.pack(cv, PACK); const url = cv.toDataURL('image/webp', .8), r = tpack.getBoundingClientRect();
  for (let i = 0; i < 10; i++) {
    const im = new Image(); im.src = url; im.className = 'flyp'; const side = i % 2 ? 1 : -1;
    im.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    document.body.appendChild(im);
    const sx = side * (innerWidth * (.55 + Math.random() * .3)), sy = (Math.random() - .5) * innerHeight * .9, rot = side * (30 + Math.random() * 60);
    im.animate([{ transform: 'translate(' + sx + 'px,' + sy + 'px) rotate(' + rot + 'deg) scale(.7)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'translate(' + (side * 6) + 'px,' + (-i * 2) + 'px) rotate(' + (side * (10 - i)) + 'deg) scale(1)', opacity: 1 }], { duration: 560, delay: i * 95, easing: 'cubic-bezier(.2,.9,.3,1.1)', fill: 'both' })
      .onfinish = () => { Snd.tick(.3 + i * .07); vib(8); FX.burst(r.left + r.width / 2 + side * r.width * .4, r.top + r.height / 2, ['#fff', '#ffe9a8', '#c9a8ff'], 10, 220); };
  }
  await wait(10 * 95 + 600); if (my !== gen) return;
  document.querySelectorAll('.flyp').forEach(x => x.remove());
  tpack.style.opacity = ''; tpack.classList.add('stack10'); flash(); Snd.rarity('rare'); vib([20, 30, 40]);
  FX.burst(r.left + r.width / 2, r.top + r.height / 2, ['#ffffff', '#ffd36a', '#c9a8ff'], 120, 520); FX.ring(r.left + r.width / 2, r.top + r.height / 2, '#ffd36a');
}
$('ten').onclick = () => { Snd.init(); Snd.click(); ten(); };
function tenBtn() { const b = $('ten'); b.textContent = '🔟 10연차 · ⭐ ' + TEN_COST.toLocaleString() + ' · 에픽 1장 확정'; b.classList.toggle('off', S.coins < TEN_COST); }
setInterval(tenBtn, 1000); tenBtn();
/* ================= 로그인 클라우드 저장 · 도감 랭킹 ================= */
const DEV = KEY === 'oa-stella-dev', SAVE_F = DEV ? 'dd' : 'd';
const FB_CFG = { apiKey: 'AIzaSyCJ7wGfuP_FYKgtJAn3VS0PTrK4yapkKtM', authDomain: 'oryang-survivor.firebaseapp.com', projectId: 'oryang-survivor' };
const CL = { ready: false, user: null, nick: '', db: null, t: 0, busy: false, ok: true };
const loadJS = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
function clBtn() {
  const b = $('cloudB'); if (!b) return;
  b.textContent = !CL.ready ? '☁️' : CL.user ? (CL.ok ? '☁️✓' : '☁️!') : '☁️ 로그인';
  b.title = !CL.ready ? '연결 중…' : CL.user ? (CL.ok ? '클라우드에 자동 저장 중 (' + CL.nick + ')' : '저장 실패 — 잠시 후 다시 시도') : '구글로 로그인하면 폰·PC에서 기록을 이어서 할 수 있어';
  b.classList.toggle('on', !!CL.user);
}
async function clInit() {
  try {
    const b = 'https://www.gstatic.com/firebasejs/10.12.2/';
    if (!window.firebase || !firebase.apps) await loadJS(b + 'firebase-app-compat.js');
    if (!firebase.auth) await loadJS(b + 'firebase-auth-compat.js');
    if (!firebase.firestore) await loadJS(b + 'firebase-firestore-compat.js');
    if (!firebase.apps.length) firebase.initializeApp(FB_CFG);
    CL.db = firebase.firestore(); CL.ready = true; clBtn();
    firebase.auth().onAuthStateChanged(async u => {
      CL.user = u || null; CL.nick = '';
      if (u) { try { const d = await CL.db.collection('users').doc(u.uid).get(); CL.nick = ((d.exists && d.data().nick) || u.displayName || '플레이어').slice(0, 12); } catch (e) { CL.nick = (u.displayName || '플레이어').slice(0, 12); } await clPull(); }
      if (!CL.pulling) xgClaim(); clBtn();
    });
  } catch (e) { CL.ready = false; clBtn(); xgClaim(); }
}
function xgClaim() {
  if (!window.OAXG || DEV || CL.reload) return; S.xg = S.xg || []; const m = OAXG.take(S.xg); if (!m) return;
  const v = OAXG.REW.st * m; S.coins += v; save(); hud(); refresh(); toast('🎄 크리스마스 선물 ⭐ +' + v.toLocaleString());
}
const SYNC_K = KEY + '-sync-' ;
const syncGet = () => { try { return +localStorage.getItem(SYNC_K + (CL.user ? CL.user.uid : '')) || 0; } catch (e) { return 0; } };
const syncSet = v => { try { localStorage.setItem(SYNC_K + (CL.user ? CL.user.uid : ''), String(v || 0)); } catch (e) {} };
async function clPull(n = 0) {
  if (CL.pulled === (CL.user && CL.user.uid)) return; CL.pulled = CL.user && CL.user.uid; CL.pulling = true;
  try {
    const d = await CL.db.collection('stsave').doc(CL.user.uid).get(), raw = d.exists && d.data()[SAVE_F], cat = (d.exists && d.data().at) || 0;
    if (!raw) { (CL.pulling = false, clPush(true)); return; }
    /* 이 기기가 마지막으로 맞춘 뒤로 다른 기기에서 바뀐 게 없으면 묻지 않고 이 기기 기록으로 저장 */
    if (cat && cat <= syncGet()) { (CL.pulling = false, clPush(true)); return; }
    const C = JSON.parse(raw); if (!C || C.v !== 1) { CL.pulling = false; return; }
    const lc = owned(), cc = Object.keys(C.cards || {}).length;
    if (JSON.stringify(C.cards) === JSON.stringify(S.cards)) { syncSet(cat); (CL.pulling = false, clPush(true)); return; }
    let take = false;
    if (!S.opened && !lc) take = true;
    else if (cc || C.opened) take = confirm('☁️ 클라우드에 저장된 기록이 있어.\n\n· 이 기기: 팩 ' + S.opened + '개 · 도감 ' + lc + '장 · ⭐' + S.coins.toLocaleString() + '\n· 클라우드: 팩 ' + (C.opened | 0) + '개 · 도감 ' + cc + '장 · ⭐' + ((C.coins | 0).toLocaleString()) + '\n\n[확인] 클라우드 기록 불러오기\n[취소] 이 기기 기록으로 클라우드 덮어쓰기');
    if (take) { CL.reload = true; syncSet(cat); S = Object.assign(S, C); save(); toast('☁️ 클라우드 기록을 불러왔어'); setTimeout(() => location.reload(), 900); }
    else (CL.pulling = false, clPush(true));
  } catch (e) { // 못 불러왔으면 올리지도 않는다 (빈 기록이 클라우드를 덮지 않게). 될 때까지 다시
    CL.ok = false; clBtn(); CL.pulled = null; const u = CL.user; setTimeout(() => { if (u && CL.user === u) clPull(n + 1); }, Math.min(30000, 2000 * 2 ** n));
  } CL.pulling = false;
}
// 서버는 팩 수가 시간에 비해 너무 빨리 늘면 거절한다 → 받아 주는 만큼만 올리고 나머지는 다음에
async function rankPush() {
  const ref = CL.db.collection('strank').doc(CL.user.uid), q = await ref.get(), o = q.exists ? q.data() : null, D = owned();
  let p = S.opened | 0, d = D;
  if (!o) { p = Math.min(p, 400); d = Math.min(d, p * 5); }
  else if (o.t) { p = Math.min(p, (o.p | 0) + 20 + Math.max(0, Math.floor((Date.now() - o.t.toMillis()) / 4000) - 3)); d = Math.min(d, p * 5, (o.d | 0) + (p - (o.p | 0)) * 5 + 10); }
  d = Math.max(0, d);
  await ref.set({ n: (CL.nick || '플레이어').slice(0, 12), d, f: Math.min(d, Object.keys(S.foil || {}).length), p, at: Date.now(), t: firebase.firestore.FieldValue.serverTimestamp() });
}
async function clPush(now) {
  if (!CL.user || !CL.db || CL.pulling || CL.pulled !== CL.user.uid) return;
  clearTimeout(CL.t);
  const go = async () => {
    try {
      const at = Date.now(); await CL.db.collection('stsave').doc(CL.user.uid).set({ [SAVE_F]: JSON.stringify(S), at, o: S.opened | 0 }, { merge: true }); syncSet(at);
      CL.ok = true;
      if (!DEV && !S.mac) rankPush().catch(e => console.warn('rank', e.code || e));
    } catch (e) { CL.ok = false; }
    clBtn();
  };
  if (now) go(); else CL.t = setTimeout(go, 4000);
}
{ const _save = save; save = function () { _save(); clPush(false); }; }
$('cloudB').onclick = () => {
  Snd.init(); Snd.click();
  if (!CL.ready) { toast('클라우드 연결 중이야. 잠깐만!'); return; }
  if (CL.user) { toast('☁️ ' + CL.nick + ' 계정에 자동 저장 중' + (DEV ? ' (테스트 페이지는 따로 저장)' : '')); clPush(true); return; }
  const pv = new firebase.auth.GoogleAuthProvider(); pv.setCustomParameters({ prompt: 'select_account' });
  firebase.auth().signInWithPopup(pv).catch(e => { const c = (e && e.code) || ''; if (c === 'auth/popup-blocked') return firebase.auth().signInWithRedirect(pv); if (c !== 'auth/popup-closed-by-user' && c !== 'auth/cancelled-popup-request') toast('로그인 실패: ' + c); });
};
$('rankB').onclick = async () => {
  Snd.init(); Snd.click();
  const m = $('rankM'), L = $('rankL'); m.hidden = false; L.replaceChildren(el('div', 'rk-n', '불러오는 중…'));
  if (!CL.ready) { L.replaceChildren(el('div', 'rk-n', '클라우드 연결이 안 됐어. 잠시 후 다시 해줘')); return; }
  try {
    const qs = await CL.db.collection('strank').orderBy('d', 'desc').limit(80).get(), N2 = CARDS.length * 2;
    let rows = [];
    qs.forEach(d => rows.push(Object.assign({ id: d.id }, d.data())));
    // 완성도(도감 + 반짝이) 순 → 같으면 팩을 적게 깐 사람이 위 (많이 깐 사람이 아니라 운 좋게 모은 사람)
    rows.forEach(r => { r.sc = Math.min(r.d | 0, CARDS.length) + Math.min(r.f | 0, r.d | 0); });
    rows.sort((a, b) => b.sc - a.sc || (a.p | 0) - (b.p | 0)); rows = rows.slice(0, 30);
    L.replaceChildren();
    if (!rows.length) L.appendChild(el('div', 'rk-n', '아직 기록이 없어. 로그인하면 내 도감이 올라가!'));
    rows.forEach((r, i) => { const row = el('div', 'rk' + (CL.user && r.id === CL.user.uid ? ' me' : '')); row.append(el('b', null, (i < 3 ? ['🥇', '🥈', '🥉'][i] : (i + 1) + '.')), el('span', 'nm', r.n || '?'), el('span', 'v', '도감 ' + (r.d | 0) + '/' + CARDS.length + ' · ✨' + (r.f | 0) + ' · 팩 ' + (r.p | 0).toLocaleString()), el('span', 'pc', (r.sc / N2 * 100).toFixed(1) + '%')); L.appendChild(row); });
    L.appendChild(el('div', 'rk-n', '완성도 = (도감 + 반짝이) ÷ ' + N2 + ' · 같으면 팩을 적게 깐 사람이 위'));
    if (S.mac) L.appendChild(el('div', 'rk-n', '🤖 자동 클릭이 감지돼서 내 기록은 랭킹에 안 올라가'));
    if (DEV) L.appendChild(el('div', 'rk-n', '🧪 테스트 페이지 기록은 랭킹에 안 올라가'));
    else if (!CL.user) L.appendChild(el('div', 'rk-n', '☁️ 로그인하면 내 기록도 올라가'));
  } catch (e) { L.replaceChildren(el('div', 'rk-n', '랭킹을 못 불러왔어 (' + ((e && e.code) || e) + ')')); }
};
$('rankM').onclick = e => { if (e.target.id === 'rankM' || e.target.classList.contains('x')) $('rankM').hidden = true; };
/* ---- 자동 클릭(매크로) 감지 ---- */
{
  const MC = { t: [], x: -99, y: -99, k: '', kt: [] };
  const hit = why => { if (S.mac) return; S.mac = Date.now(); S.macW = why; save(); toast('🤖 자동 클릭이 감지됐어. 이 기록은 이제 랭킹에 안 올라가'); };
  const steady = T => { if (T.length < 30) return false; let m = 0; const iv = []; for (let i = 1; i < T.length; i++) iv.push(T[i] - T[i - 1]); iv.forEach(v => m += v); m /= iv.length; let sd = 0; iv.forEach(v => sd += (v - m) * (v - m)); sd = Math.sqrt(sd / iv.length); return m < 6000 && sd < 12; };
  document.addEventListener('pointerdown', e => {
    if (!e.isTrusted) return hit('script');
    const same = Math.abs(e.clientX - MC.x) < 2 && Math.abs(e.clientY - MC.y) < 2; MC.x = e.clientX; MC.y = e.clientY;
    if (!same) MC.t.length = 0; MC.t.push(e.timeStamp); if (MC.t.length > 30) MC.t.shift();
    if (steady(MC.t)) hit('click');
  }, true);
  document.addEventListener('click', e => { if (!e.isTrusted && !(e.target && e.target.closest && e.target.closest('#flipAll, a'))) hit('script'); }, true);
  addEventListener('keydown', e => {
    if (e.repeat) return; if (!e.isTrusted) return hit('script');
    if (e.key !== MC.k) MC.kt.length = 0; MC.k = e.key; MC.kt.push(e.timeStamp); if (MC.kt.length > 30) MC.kt.shift();
    if (steady(MC.kt)) hit('key');
  }, true);
}
clBtn(); setTimeout(clInit, 800);
hud();
if (!PREVIEW) setTimeout(() => { checkMs(); checkSets(); }, 1500);
})();
