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
const PACK = PACKS.find(p => p.available);
const byId = {}; CARDS.forEach(c => byId[c.id] = c);

/* ---- 저장 ---- */
const KEY = 'oa-stella-dev';
let S = { v: 1, free: true, cards: {}, opened: 0, pity: {} };
try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.v === 1) S = Object.assign(S, d); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('저장 공간이 막혀 있어서 기록이 안 남아'); } };
const owned = () => CARDS.filter(c => S.cards[c.id]).length;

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
  const root = el('div', 'card' + (down ? ' down' : '')); root.dataset.r = c.rarity;
  const tilt = el('div', 'tilt'), flip = el('div', 'flip'), front = el('div', 'face front'), back = el('div', 'face back');
  const art = el('div', 'art'); Art.paint(art, c, artW || 500);
  const top = el('div', 'top'); top.append(el('span', 'rl', RAR[c.rarity].n), el('span', null, 'No.' + String(c.no).padStart(3, '0')));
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
  $('stDex').textContent = Math.floor(owned() / CARDS.length * 100) + '%';
  $('stPity').textContent = (PACK.pity.packs - (S.pity[PACK.id] || 0)) + '팩';
}
$('packName').textContent = PACK.name; $('packSub').textContent = PACK.sub;
const packCanvases = [document.querySelector('#pack canvas'), ...document.querySelectorAll('.tp canvas')];
const paintPacks = () => packCanvases.forEach(c => Art.pack(c, PACK));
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
    return { cards: r.cards, isNew: r.cards.map(() => false), i: 0, preview: true };
  }
  const r = Gacha.openPack(PACK, CARDS, S.pity[PACK.id] || 0);
  const isNew = r.cards.map(c => { const n = !S.cards[c.id]; S.cards[c.id] = (S.cards[c.id] || 0) + 1; return n; });
  S.pity[PACK.id] = r.pity; S.opened++; save(); // 뽑는 순간 저장 (새로고침해도 결과 유지)
  return { cards: r.cards, isNew, i: 0, byPity: r.byPity };
}

const stage = $('open'), tearBox = $('tear'), revealBox = $('reveal'), sumBox = $('summary'), slot = $('slot'), cine = $('cine'), tpack = document.querySelector('.tpack'), cut = document.querySelector('.cut i');
let gen = 0; // 화면을 닫거나 새로 시작하면 진행 중이던 연출을 버림
function resetStage() {
  gen++; FX.clear(); cine.hidden = true; slot.replaceChildren(); slot.className = ''; spread.replaceChildren(); tray.replaceChildren(); spread.classList.remove('dim'); $('flipAll').hidden = true; stage.classList.remove('cine', 'shake', 'frozen', 'glitch');
  tearBox.hidden = revealBox.hidden = sumBox.hidden = true; tpack.classList.remove('torn'); cut.style.width = '0';
}
function start() {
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
  pull.cards.forEach((c, i) => { const card = makeCard(c, true); pull.els[i] = card; card.addEventListener('click', e => { e.stopPropagation(); if (card._dragged) return; tapTop(i); }); });
  for (let k = order.length - 1; k >= 0; k--) {
    const card = pull.els[order[k]], f = k - 2, rest = 'translateY(' + (-k * 4) + 'px) rotate(' + ((k % 2 ? 1 : -1) * k * 1.6) + 'deg)';
    card.style.zIndex = 10 - k; card.style.transform = rest; spread.appendChild(card);
    card.animate([{ transform: 'translateY(30vh) scale(.4)', opacity: 0 }, { transform: 'translate(' + (f * 26) + '%,' + (-8 - Math.abs(f) * 2) + '%) rotate(' + (f * 14) + 'deg) scale(.8)', opacity: 1, offset: .45 }, { transform: rest, opacity: 1 }], { duration: 950, delay: (order.length - 1 - k) * 60, easing: 'cubic-bezier(.3,1.15,.4,1)', fill: 'backwards' });
    setTimeout(() => { Snd.tick(.3 + k * .12); vib(6); }, (order.length - 1 - k) * 60 + 300);
  }
  setCount(); $('revHint').textContent = ' ';
  $('flipAll').hidden = false;
  const my = gen; setTimeout(() => { if (my === gen) prime(); }, 1150);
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
  if (big(c.rarity)) {
    const r0 = spread.getBoundingClientRect(), rr = revealBox.getBoundingClientRect();
    slot.style.inset = (r0.top - rr.top) + 'px auto auto ' + (r0.left - rr.left) + 'px'; slot.style.width = r0.width + 'px'; slot.style.height = r0.height + 'px';
    slot.appendChild(card); spread.classList.add('dim');
    await cinematic(c, card, my); if (my !== gen) return;
  } else {
    card.classList.remove('down'); Snd.flip(); await wait(230); if (my !== gen) return;
    Snd.rarity(c.rarity); const [x, y] = center(card);
    FX.burst(x, y, RAR[c.rarity].fx, 10 + rank(c.rarity) * 34, 260 + rank(c.rarity) * 130);
    FX.ring(x, y, RAR[c.rarity].fx[0]); if (rank(c.rarity) >= 2) { FX.ring(x, y, RAR[c.rarity].fx[1], 0, 18); vib(30); }
    card.classList.add('pop');
  }
  markNew(card, i); setCount(); state = 'shown';
  $('revHint').textContent = idx === order.length - 1 ? '탭해서 결과 보기' : '탭해서 다음 카드';
}
function sendDown() {
  const i = order[idx], c = pull.cards[i], card = pull.els[i], my = gen; state = 'busy';
  cine.hidden = true; stage.classList.remove('cine', 'shake'); FX.clear(); spread.classList.remove('dim');
  Snd.tick(.7); setTimeout(() => { if (!slot.firstChild) slot.removeAttribute('style'); }, 400);
  card.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(40vh) scale(.15) rotate(8deg)', opacity: 0 }], { duration: 340, easing: 'ease-in', fill: 'forwards' });
  setTimeout(() => card.remove(), 350);
  const m = makeCard(c, false, 120); m.classList.add('mini'); setTimeout(() => tray.appendChild(m), 300);
  idx++;
  if (idx >= order.length) { $('flipAll').hidden = true; $('revHint').textContent = ' '; setTimeout(() => { if (my === gen) summary(); }, 650); }
  else setTimeout(() => { if (my === gen) prime(); }, 180);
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
      if (state === 'ready') { await flipTop(); if (my !== gen) return; await wait(b ? 1300 : 260); }
      if (my !== gen) return;
      if (state === 'shown') { sendDown(); await wait(220); }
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
function summary() {
  cine.hidden = true; stage.classList.remove('cine', 'shake'); slot.replaceChildren(); tearBox.hidden = revealBox.hidden = true; sumBox.hidden = false; $('skip').hidden = true; state = 'idle';
  const fresh = pull.isNew.filter(Boolean).length;
  $('count').textContent = pull.preview ? '미리보기 (기록 안 됨)' : '';
  $('sumTitle').textContent = pull.byPity ? '🌟 천장 보상 포함!' : fresh ? '새 카드 ' + fresh + '장!' : '획득한 카드';
  const g = $('sumGrid'); g.replaceChildren();
  pull.cards.forEach((c, i) => {
    const card = makeCard(c, false, 300); card.style.animationDelay = (i * .07) + 's';
    if (pull.isNew[i]) card.appendChild(el('span', 'badge', 'NEW'));
    card.onclick = () => detail(c); g.appendChild(card);
  });
  Snd.click(); refresh();
}
function closeStage() { resetStage(); stage.hidden = true; busy = false; pull = null; state = 'idle'; refresh(); }
$('close').onclick = e => { e.stopPropagation(); closeStage(); };
$('again').onclick = e => { e.stopPropagation(); Snd.click(); closeStage(); start(); };

/* ---- 도감 ---- */
let filter = 'all';
const lazy = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { lazy.unobserve(x.target); Art.paint(x.target, byId[x.target.dataset.id], 240); } }), { rootMargin: '300px' });
function drawDex() {
  const n = owned(), pct = Math.floor(n / CARDS.length * 1000) / 10;
  $('dexPct').textContent = pct + '%'; $('dexCnt').textContent = n + ' / ' + CARDS.length; $('dexBar').style.width = pct + '%';
  const F = $('filters'); F.replaceChildren();
  ['all', ...ORDER].forEach(r => {
    const l = CARDS.filter(c => r === 'all' || c.rarity === r);
    const b = el('button', r === filter ? 'on' : '', (r === 'all' ? '전체' : RAR[r].n) + ' ' + l.filter(c => S.cards[c.id]).length + '/' + l.length);
    b.onclick = () => { filter = r; drawDex(); }; F.appendChild(b);
  });
  const G = $('grid'); lazy.disconnect(); G.replaceChildren();
  CARDS.filter(c => filter === 'all' || c.rarity === filter).forEach(c => {
    const have = S.cards[c.id], cell = el('button', 'cell' + (have ? '' : ' no')); cell.dataset.r = c.rarity;
    if (have) {
      const a = el('div', 'art'); a.dataset.id = c.id; lazy.observe(a);
      cell.append(a, el('div', 'nm', c.name)); if (have > 1) cell.appendChild(el('span', 'n', '×' + have));
      cell.onclick = () => detail(c);
    } else {
      const secret = c.rarity === 'final';
      cell.append(el('b', null, secret ? '???' : '?'), el('small', null, secret ? '???' : 'No.' + String(c.no).padStart(3, '0') + ' · ' + RAR[c.rarity].n));
      cell.onclick = () => toast(secret ? '???' : '아직 못 뽑은 카드야');
    }
    G.appendChild(cell);
  });
}
function detail(c) {
  Snd.init(); Snd.click(); askGyro();
  $('mcard').replaceChildren(makeCard(c, false));
  $('minfo').textContent = (S.cards[c.id] ? '보유 ' + S.cards[c.id] + '장 · ' : '') + '드래그하면 카드를 빙글빙글 돌려볼 수 있어 (뒷면까지!)';
  $('modal').hidden = false;
}
const closeModal = () => { $('modal').hidden = true; $('mcard').replaceChildren(); };
$('modal').querySelector('.x').onclick = closeModal;
$('modal').addEventListener('click', e => { if (e.target.id === 'modal' && performance.now() - lastSpin > 300) closeModal(); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('modal').hidden) closeModal(); else if (!stage.hidden) closeStage(); } });

/* ---- 확률표 (packs.json 값 그대로) ---- */
(function () {
  const R = PACK.rates, n = PACK.size, body = $('rateBody');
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
})();
})();
