// 오량 하이롤러 — 게임 본체
import { BG, FX, SFX } from './fx.js?v=1';
import { SUITS, SUITN, RN, baseChip, isFace, HANDS, HAND_ORDER, evaluate, JOKERS, JK, EDITIONS, CONS, CK, ENH, BOSSES, anteBase, ICON } from './data.js?v=1';

const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
let SPD = 1; try { SPD = +localStorage.getItem('hr-spd') || 1; } catch (e) {}
const wait = ms => new Promise(r => setTimeout(r, ms / SPD));
const fmt = n => { n = Math.floor(n); if (!isFinite(n)) return '∞'; if (n >= 1e11) return n.toExponential(3).replace('e+', 'e'); return n.toLocaleString('en-US'); };
const fmtM = n => (Math.round(n * 100) / 100).toLocaleString('en-US');

// ───────────────── 상태 ─────────────────
let st = null;                 // 저장되는 런 상태
let draw = [], hand = [], played = [], sel = new Set(), busy = false, sortBy = 'r';
let uid = 1;
const EL = new Map();          // 카드 id → 요소
const BLINDN = ['스몰 블라인드', '빅 블라인드'];
const BLINDC = [0x2f8cff, 0xe8a400];

function newDeck() { const d = []; for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) d.push({ id: uid++, r, s }); return d; }
function newRun() {
  return { ante: 1, bi: 0, round: 1, money: 4, hands: 4, discards: 3, maxHands: 4, maxDisc: 3, handSize: 8, deck: newDeck(), jokers: [], cons: [], lv: {}, pc: {}, boss: rollBoss(1, null), score: 0, target: 0, phase: 'blinds', shop: null, rr: 5, best: 0, bestHand: '', maxJ: 5, maxC: 2, endless: false };
}
function rollBoss(ante, prev) { const pool = BOSSES.filter(b => b.id !== prev && !(ante === 1 && (b.id === 'wall' || b.id === 'needle'))); return pick(pool).id; }
const lvOf = k => st.lv[k] || 1;
const handVal = k => { const h = HANDS[k], l = lvOf(k) - 1; return { c: h.c + h.uc * l, m: h.m + h.um * l }; };
const boss = () => (st.bi === 2 ? BOSSES.find(b => b.id === st.boss) : null);
function targetOf(bi) { const b = anteBase(st.ante); if (bi === 0) return b; if (bi === 1) return Math.floor(b * 1.5); const B = BOSSES.find(x => x.id === st.boss); return Math.floor(b * (B.mul || 2)); }
const rewardOf = bi => [3, 4, 5][bi];

// ───────────────── 저장 ─────────────────
function save() { try { localStorage.setItem('hr-save', JSON.stringify({ st, uid })); } catch (e) {} }
function loadSave() { try { const s = JSON.parse(localStorage.getItem('hr-save')); if (s && s.st && s.st.deck) return s; } catch (e) {} return null; }
function clearSave() { try { localStorage.removeItem('hr-save'); } catch (e) {} }
function best() { try { return JSON.parse(localStorage.getItem('hr-best')) || { ante: 0, hand: 0, wins: 0 }; } catch (e) { return { ante: 0, hand: 0, wins: 0 }; } }
function setBest(b) { try { localStorage.setItem('hr-best', JSON.stringify(b)); } catch (e) {} }

// ───────────────── 카드 크기 ─────────────────
function sizeCards() {
  const b = $('board').getBoundingClientRect(); const portrait = innerWidth < innerHeight;
  let cw = Math.min(b.width / (portrait ? 6.6 : 9.6), (portrait ? innerHeight * 0.105 : innerHeight * 0.158));
  cw = Math.max(46, Math.min(112, cw));
  document.documentElement.style.setProperty('--cw', cw + 'px'); document.documentElement.style.setProperty('--ch', cw * 1.4 + 'px');
}

// ───────────────── 카드 그리기 ─────────────────
const PIPS = {
  2: [[.5, .12], [.5, .88]], 3: [[.5, .12], [.5, .5], [.5, .88]], 4: [[.2, .12], [.8, .12], [.2, .88], [.8, .88]],
  5: [[.2, .12], [.8, .12], [.5, .5], [.2, .88], [.8, .88]], 6: [[.2, .12], [.8, .12], [.2, .5], [.8, .5], [.2, .88], [.8, .88]],
  7: [[.2, .12], [.8, .12], [.5, .31], [.2, .5], [.8, .5], [.2, .88], [.8, .88]], 8: [[.2, .12], [.8, .12], [.5, .31], [.2, .5], [.8, .5], [.5, .69], [.2, .88], [.8, .88]],
  9: [[.2, .12], [.8, .12], [.2, .37], [.8, .37], [.5, .5], [.2, .63], [.8, .63], [.2, .88], [.8, .88]], 10: [[.2, .12], [.8, .12], [.5, .25], [.2, .37], [.8, .37], [.2, .63], [.8, .63], [.5, .75], [.2, .88], [.8, .88]],
};
const FACEC = [['#3a4a7a', '#1d2647'], ['#e0354b', '#8a1426'], ['#f08a24', '#a24d05'], ['#2f9e5a', '#145a30']];
const FACEART = { 11: ICON.flag, 12: ICON.q, 13: ICON.crown };
function cardHTML(c) {
  const R = RN(c.r), S = SUITS[c.s];
  let mid;
  if (c.r === 14) mid = `<div class="ace">${S}</div>`;
  else if (c.r >= 11) mid = `<div class="face" style="--fc1:${FACEC[c.s][0]};--fc2:${FACEC[c.s][1]}">${FACEART[c.r]}<u class="a">${S}</u><b>${R}</b><u class="b">${S}</u></div>`;
  else mid = `<div class="pips">${PIPS[c.r].map(([x, y]) => `<i class="${y > .55 ? 'f' : ''}" style="left:${x * 100}%;top:${y * 100}%">${S}</i>`).join('')}</div>`;
  const tag = c.en ? `<span class="tag">${({ bonus: '+30 칩', mult: '+4 배율', glass: '×2', gold: '$3', steel: '×1.5' })[c.en]}</span>` : '';
  const bn = c.bonus ? `<span class="bn">+${c.bonus}</span>` : '';
  return `<div class="in"><div class="cr tl"><b>${R}</b><i>${S}</i></div>${mid}<div class="cr br"><b>${R}</b><i>${S}</i></div>${tag}${bn}<div class="shine"></div></div>`;
}
function cardEl(c) {
  let e = EL.get(c.id);
  if (!e) { e = document.createElement('div'); e.dataset.id = c.id; EL.set(c.id, e); bindCard(e); $('layer').appendChild(e); e.style.setProperty('--dl', (-Math.random() * 3).toFixed(2) + 's'); }
  paintCard(c, e); return e;
}
function paintCard(c, e) {
  const B = boss();
  e.className = `card s${c.s} ${c.s === 1 ? 'red' : ''} ${c.en ? 'en-' + c.en : ''} ${sel.has(c.id) ? 'sel' : ''} ${c.fd ? 'fd' : ''} ${B && B.debuff === c.s ? 'debuff' : ''}`;
  const key = [c.r, c.s, c.en, c.bonus].join();
  if (e._k !== key) { e.innerHTML = cardHTML(c); e._k = key; }
}
function place(e, x, y, rot = 0, z = 1, s = 1) { e.style.transform = `translate(${x}px,${y}px) rotate(${rot}deg) scale(${s})`; e.style.zIndex = z; }
function bindCard(e) {
  e.addEventListener('pointermove', ev => { const r = e.getBoundingClientRect(); const px = (ev.clientX - r.left) / r.width, py = (ev.clientY - r.top) / r.height; const i = e.firstElementChild; if (!i) return; i.style.setProperty('--ry', ((px - .5) * 22) + 'deg'); i.style.setProperty('--rx', ((.5 - py) * 22) + 'deg'); i.style.transform = `rotateX(${(.5 - py) * 18}deg) rotateY(${(px - .5) * 18}deg)`; e.style.setProperty('--mx', px * 100 + '%'); e.style.setProperty('--my', py * 100 + '%'); const sh = i.querySelector('.shine'); if (sh) { sh.style.setProperty('--mx', px * 100 + '%'); sh.style.setProperty('--my', py * 100 + '%'); } });
  e.addEventListener('pointerleave', () => { const i = e.firstElementChild; if (i) i.style.transform = ''; hideTip(); });
  e.addEventListener('pointerenter', () => { const c = findCard(+e.dataset.id); if (c && hand.includes(c)) { SFX.play('hover'); if (c.en || c.bonus) showTip(e, `<b class="n">${RN(c.r)}${SUITS[c.s]}</b>${c.en ? ENH[c.en] : ''}${c.bonus ? `<br><c>+${c.bonus}</c> 칩 (강화)` : ''}`); } });
  e.addEventListener('click', () => onCardClick(+e.dataset.id));
}
const findCard = id => hand.find(c => c.id === id) || played.find(c => c.id === id) || st.deck.find(c => c.id === id);

// ───────────────── 배치 ─────────────────
function boardRect() { return $('board').getBoundingClientRect(); }
function relRect(el) { const b = boardRect(), r = el.getBoundingClientRect(); return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height }; }
function cwh() { const cs = getComputedStyle(document.documentElement); return [parseFloat(cs.getPropertyValue('--cw')), parseFloat(cs.getPropertyValue('--ch'))]; }
function deckPos() { const r = relRect($('deck')); return [r.x, r.y]; }
function layoutHand() {
  const A = relRect($('handArea')), [cw, ch] = cwh(), n = hand.length; if (!n) return;
  const maxW = A.w - cw * 1.2, gap = Math.min(cw * 0.92, maxW / Math.max(1, n - 1));
  const tot = gap * (n - 1), x0 = A.x + (A.w - cw) / 2 - tot / 2;
  hand.forEach((c, i) => { const e = cardEl(c); const t = n > 1 ? i / (n - 1) - 0.5 : 0; const up = sel.has(c.id) ? -ch * 0.22 : 0; place(e, x0 + gap * i, A.y + 14 + Math.abs(t) * t * 0 + t * t * 26 + up, t * 10, 10 + i); });
}
function layoutPlay(cards, lift = new Set()) {
  const A = relRect($('playArea')), [cw, ch] = cwh(), n = cards.length;
  const gap = Math.min(cw * 1.08, (A.w - cw) / Math.max(1, n - 1)); const x0 = A.x + A.w / 2 - cw / 2 - gap * (n - 1) / 2;
  cards.forEach((c, i) => { const e = cardEl(c); place(e, x0 + gap * i, A.y + A.h / 2 - ch / 2 - (lift.has(c.id) ? ch * 0.16 : 0), 0, 30 + i); });
}
function relayout() { sizeCards(); layoutHand(); if (played.length) layoutPlay(played); }
addEventListener('resize', () => { relayout(); });

// ───────────────── 조커 · 소모품 그리기 ─────────────────
function jokerHTML(j, def) {
  const v = def.d.includes('{v}') ? `<div class="jv">${def.id === 'snow' ? '×' + j.v : '+' + j.v}</div>` : '';
  return `<div class="in"><div class="jn">${def.n}</div><div class="art">${ICON[def.ic] || ''}</div>${v}<div class="shine"></div></div>`;
}
function jokerEl(j, inShop) {
  const def = JK[j.id], e = document.createElement('div');
  e.className = `card joker r${def.rar} ${j.ed ? 'ed-' + j.ed : ''}`; e.innerHTML = jokerHTML(j, def);
  e.style.setProperty('--dl', (-Math.random() * 3).toFixed(2) + 's');
  tilt(e); e.addEventListener('pointerenter', () => showTip(e, jokerTip(j, def))); e.addEventListener('pointerleave', hideTip);
  if (!inShop) {
    const ctl = document.createElement('div'); ctl.className = 'ctl'; ctl.innerHTML = `<button class="sell">판매 $${sellOf(j)}</button>`; e.appendChild(ctl);
    ctl.querySelector('.sell').onclick = ev => { ev.stopPropagation(); sellJoker(j); };
    dragJoker(e, j);
  }
  j._el = e; return e;
}
function jokerTip(j, def) {
  const rr = ['일반', '고급', '희귀'][def.rar], rc = ['#2f8cff', '#1ea85a', '#d8304a'][def.rar];
  const ed = j.ed ? `<br><b>${EDITIONS[j.ed].n}</b>: ${EDITIONS[j.ed].d}` : '';
  return `<b class="n">${def.n}</b>${def.d.replace('{v}', j.v)}${ed}<br><span class="rr" style="background:${rc}">${rr}</span>`;
}
const sellOf = j => Math.max(1, Math.floor((JK[j.id].cost + (j.ed ? EDITIONS[j.ed].add : 0)) / 2));
function consEl(c, inShop) {
  const d = CK[c.id], e = document.createElement('div');
  e.className = `card cons ${d.kind}`; e.innerHTML = `<div class="in"><div class="jn">${d.n}</div><div class="art">${d.kind === 'note' ? ICON.note : ICON.tool}</div><div class="shine"></div></div>`;
  e.style.setProperty('--dl', (-Math.random() * 3).toFixed(2) + 's'); tilt(e);
  e.addEventListener('pointerenter', () => showTip(e, `<b class="n">${d.n}</b>${d.d}`)); e.addEventListener('pointerleave', hideTip);
  if (!inShop) {
    const ctl = document.createElement('div'); ctl.className = 'ctl'; ctl.innerHTML = `<button class="use">사용</button><button class="sell">판매 $1</button>`; e.appendChild(ctl);
    ctl.querySelector('.use').onclick = ev => { ev.stopPropagation(); useCons(c); };
    ctl.querySelector('.sell').onclick = ev => { ev.stopPropagation(); st.cons = st.cons.filter(x => x !== c); st.money += 1; SFX.play('sell'); renderSlots(); upd(); save(); };
    e.addEventListener('click', ev => { if (ev.target.closest('.ctl')) return; const o = e.classList.contains('open'); closeOpen(); if (!o) e.classList.add('open'); SFX.play('select', true); });
  }
  c._el = e; return e;
}
function tilt(e) {
  e.addEventListener('pointermove', ev => { const r = e.getBoundingClientRect(); const px = (ev.clientX - r.left) / r.width, py = (ev.clientY - r.top) / r.height; const i = e.firstElementChild; i.style.transform = `rotateX(${(.5 - py) * 18}deg) rotateY(${(px - .5) * 18}deg)`; const sh = i.querySelector('.shine'); if (sh) { sh.style.setProperty('--mx', px * 100 + '%'); sh.style.setProperty('--my', py * 100 + '%'); } });
  e.addEventListener('pointerleave', () => { e.firstElementChild.style.transform = ''; });
}
function closeOpen() { document.querySelectorAll('.card.open').forEach(x => x.classList.remove('open')); }
document.addEventListener('click', ev => { if (!ev.target.closest('.card')) closeOpen(); });
function renderSlots() {
  const J = $('jokers'); J.innerHTML = ''; st.jokers.forEach(j => J.appendChild(jokerEl(j)));
  const C = $('cons'); C.innerHTML = ''; st.cons.forEach(c => C.appendChild(consEl(c)));
  $('jCnt').textContent = `${st.jokers.length}/${st.maxJ}`; $('cCnt').textContent = `${st.cons.length}/${st.maxC}`;
}
// 조커 끌어서 순서 바꾸기 (클릭하면 판매 버튼)
function dragJoker(e, j) {
  let sx = 0, sy = 0, drag = false, id = null;
  e.addEventListener('pointerdown', ev => { if (ev.target.closest('.ctl') || busy) return; sx = ev.clientX; sy = ev.clientY; drag = false; id = ev.pointerId; e.setPointerCapture(id); });
  e.addEventListener('pointermove', ev => {
    if (id !== ev.pointerId) return; const dx = ev.clientX - sx;
    if (!drag && Math.abs(dx) + Math.abs(ev.clientY - sy) > 8) { drag = true; e.classList.add('dragging'); closeOpen(); hideTip(); }
    if (drag) e.style.transform = `translate(${dx}px,${ev.clientY - sy}px) scale(1.05)`;
  });
  e.addEventListener('pointerup', ev => {
    if (id !== ev.pointerId) return; id = null;
    if (!drag) { const o = e.classList.contains('open'); closeOpen(); if (!o) e.classList.add('open'); SFX.play('select', true); return; }
    e.classList.remove('dragging'); e.style.transform = '';
    const kids = [...$('jokers').children]; const xs = kids.map(k => { const r = k.getBoundingClientRect(); return r.left + r.width / 2; });
    let ni = xs.filter(x => x < ev.clientX).length; const oi = st.jokers.indexOf(j); if (ni > oi) ni--;
    st.jokers.splice(oi, 1); st.jokers.splice(Math.max(0, Math.min(st.jokers.length, ni)), 0, j); renderSlots(); SFX.play('deal'); save();
  });
}
function sellJoker(j) { if (busy) return; st.jokers = st.jokers.filter(x => x !== j); st.money += sellOf(j); SFX.play('sell'); hideTip(); renderSlots(); upd(); save(); }

// ───────────────── 툴팁 · 팝업 ─────────────────
function showTip(el, html) { const t = $('tip'); t.innerHTML = html; t.hidden = false; const r = el.getBoundingClientRect(), tr = t.getBoundingClientRect(); let x = r.left + r.width / 2 - tr.width / 2, y = r.top - tr.height - 10; if (y < 6) y = r.bottom + 10; x = Math.max(6, Math.min(innerWidth - tr.width - 6, x)); t.style.left = x + 'px'; t.style.top = y + 'px'; }
function hideTip() { $('tip').hidden = true; }
function pop(el, text, cls, dy = 0) {
  const r = el.getBoundingClientRect(), p = document.createElement('div'); p.className = 'pop ' + cls; p.innerHTML = text;
  p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.top + dy) + 'px'; $('pops').appendChild(p); setTimeout(() => p.remove(), 950 / Math.min(SPD, 2));
}
function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
function shake(el, v = 1) { el.classList.remove('shk'); void el.offsetWidth; el.style.setProperty('--sk', v); el.classList.add('shk'); }
function cardShake(e) { e.classList.remove('shake', 'hit'); void e.offsetWidth; e.classList.add(e.classList.contains('joker') || e.classList.contains('cons') ? 'shake' : 'hit'); }
function setCM(c, m) { $('cV').textContent = fmt(c); $('mV').textContent = fmtM(m); }

// ───────────────── 화면 갱신 ─────────────────
function upd() {
  const B = boss(), bi = st.bi;
  $('bName').textContent = B ? B.n : BLINDN[bi];
  $('bDesc').innerHTML = B ? B.d : (bi === 0 ? '몸풀기' : '조금 더 세게');
  $('bChip').style.setProperty('--bc', '#' + (B ? B.col : BLINDC[bi]).toString(16).padStart(6, '0'));
  $('bTarget').textContent = fmt(st.phase === 'round' ? st.target : targetOf(bi)); $('bRew').textContent = '$'.repeat(rewardOf(bi));
  $('rScore').textContent = fmt(st.score); $('rBar').style.width = Math.min(100, st.score / Math.max(1, st.target) * 100) + '%';
  $('sHands').textContent = st.hands; $('sDisc').textContent = st.discards; $('sMoney').textContent = '$' + st.money;
  $('sAnte').innerHTML = `${st.ante}<i>/8</i>`; $('sRound').textContent = st.round;
  $('deckN').textContent = `${draw.length}/${st.deck.length}`;
  const inRound = st.phase === 'round';
  $('bPlay').disabled = !inRound || busy || sel.size === 0 || st.hands <= 0;
  $('bDisc').disabled = !inRound || busy || sel.size === 0 || st.discards <= 0;
  if (inRound && !busy) preview();
}
function preview() {
  const cs = hand.filter(c => sel.has(c.id));
  if (!cs.length) { $('hName').innerHTML = '&nbsp;'; $('hLv').textContent = ''; setCM(0, 0); return; }
  const ev = evaluate(cs.map(c => c.fd ? { ...c, r: -c.id, s: -1 } : c)); const v = handVal(ev.type);
  $('hName').textContent = HANDS[ev.type].n; $('hLv').textContent = `Lv.${lvOf(ev.type)}`; setCM(v.c, v.m);
}

// ───────────────── 블라인드 선택 ─────────────────
function showBlinds() {
  st.phase = 'blinds'; save(); hand.forEach(c => { const e = EL.get(c.id); if (e) e.style.opacity = 0; }); hand = []; played = [];
  $('shop').hidden = true; $('cash').hidden = true;
  const L = $('blList'); L.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const B = i === 2 ? BOSSES.find(b => b.id === st.boss) : null;
    const col = '#' + (B ? B.col : BLINDC[i]).toString(16).padStart(6, '0');
    const d = document.createElement('div'); d.className = `panel blC ${i === st.bi ? 'cur' : i < st.bi ? 'done' : 'wait'}`;
    d.innerHTML = `<div class="chipI" style="--bc:${col}"></div><h3>${B ? B.n : BLINDN[i]}</h3><div class="d">${B ? '<b>보스</b> · ' + B.d : i === 0 ? '몸풀기 라운드' : '목표 1.5배'}</div>
      <div class="t"><small>목표 점수</small><b>${fmt(targetOf(i))}</b></div><div>보상 <y>${'$'.repeat(rewardOf(i))}</y></div>
      ${i === st.bi ? '<button class="big red">도전!</button>' : `<button class="big ghost" disabled>${i < st.bi ? '완료' : '대기'}</button>`}`;
    if (i === st.bi) d.querySelector('button').onclick = () => { SFX.play('whoosh'); startRound(); };
    L.appendChild(d);
  }
  $('blinds').hidden = false;
  const B = BOSSES.find(b => b.id === st.boss), bc = B.col;
  BG.theme(st.bi === 2 ? mix(0x0b0e1c, bc, .25) : 0x0b1022, st.bi === 2 ? mix(0x1a1030, bc, .55) : [0x23305e, 0x3a2a12, 0x3a1030][st.bi], st.bi === 2 ? bc : [0x2f8cff, 0xffb02e, 0xff4757][st.bi]);
  upd();
}
const mix = (a, b, t) => { const c = k => Math.round(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t); return (c(16) << 16) | (c(8) << 8) | c(0); };

// ───────────────── 라운드 ─────────────────
async function startRound() {
  $('blinds').hidden = true; const B = boss();
  st.phase = 'round'; st.score = 0; st.target = targetOf(st.bi);
  st.hands = B && B.onehand ? 1 : st.maxHands; st.discards = B && B.nodisc ? 0 : st.maxDisc;
  st.deck.forEach(c => { delete c.fd; });
  draw = shuffle([...st.deck]); hand = []; played = []; sel.clear();
  for (const e of EL.values()) e.remove(); EL.clear();
  $('scoreP') && 0; document.querySelector('.scoreP').classList.remove('fire');
  setCM(0, 0); $('hName').innerHTML = '&nbsp;'; $('hLv').textContent = '';
  if (B) { SFX.play('boss'); pop($('blindP'), '보스 등장!', 'm', 20); shake($('blindP')); }
  upd(); save();
  await drawUp();
}
function handSize() { const B = boss(); return st.handSize + (B && B.hsize ? B.hsize : 0); }
async function drawUp() {
  busy = true; const [dx, dy] = deckPos(); const B = boss(); const n = handSize() - hand.length; const fresh = [];
  for (let i = 0; i < n && draw.length; i++) { const c = draw.pop(); if (B && B.facedown && isFace(c)) c.fd = true; hand.push(c); fresh.push(c); const e = cardEl(c); e.style.transition = 'none'; e.style.opacity = 1; place(e, dx, dy, 0, 1); }
  sortHand(false); void $('layer').offsetWidth;
  for (const c of fresh) { const e = EL.get(c.id); e.style.transition = ''; }
  // 한 장씩 날아오기
  const keep = hand.filter(c => !fresh.includes(c));
  for (let k = 0; k < fresh.length; k++) { const show = hand.filter(c => keep.includes(c) || fresh.slice(0, k + 1).includes(c)); const saveH = hand; hand = show; layoutHand(); hand = saveH; SFX.play('deal', k); await wait(70); }
  layoutHand(); busy = false; upd();
  if (!hand.length && st.hands > 0) { await loseRound(); }
}
function sortHand(lay = true) {
  hand.sort(sortBy === 'r' ? (a, b) => b.r - a.r || a.s - b.s : (a, b) => a.s - b.s || b.r - a.r);
  if (lay) layoutHand();
}
function onCardClick(id) {
  if (st.phase !== 'round' || busy) return; const c = hand.find(x => x.id === id); if (!c) return;
  if (sel.has(id)) sel.delete(id); else { if (sel.size >= 5) { SFX.play('nope'); pop(EL.get(id), '최대 5장', 'g'); return; } sel.add(id); }
  SFX.play('select', sel.has(id)); paintCard(c, EL.get(id)); layoutHand(); upd();
}
$('bSortR').onclick = () => { sortBy = 'r'; sortHand(); SFX.play('deal'); };
$('bSortS').onclick = () => { sortBy = 's'; sortHand(); SFX.play('deal'); };
$('bDisc').onclick = () => discard();
$('bPlay').onclick = () => playHand();
addEventListener('keydown', e => { if (e.key === 'Enter') playHand(); else if (e.key === 'Delete' || e.key === 'Backspace') discard(); });

async function discard() {
  if (busy || st.phase !== 'round' || !sel.size || st.discards <= 0) return; busy = true; upd();
  st.discards--; const out = hand.filter(c => sel.has(c.id)); hand = hand.filter(c => !sel.has(c.id)); sel.clear();
  const A = relRect($('board'));
  for (const c of out) { const e = EL.get(c.id); place(e, A.w + 60, A.h * 0.6, 40, 50); e.style.opacity = 0; SFX.play('whoosh'); await wait(45); }
  layoutHand(); await wait(200); busy = false; await drawUp();
}

// ───────────────── 점수 계산 (연출 포함) ─────────────────
let chips = 0, mult = 0, step = 0;
async function apply(el, eff, onCard) {
  if (!eff) return;
  if (eff.t && !eff.c && !eff.m && !eff.x && !eff.$) { if (el) { cardShake(el); pop(el, eff.t, 't'); } await wait(260); return; }
  const parts = [];
  if (eff.c) { chips += eff.c; parts.push(['+' + fmt(eff.c), 'c']); }
  if (eff.m) { mult += eff.m; parts.push(['+' + fmtM(eff.m) + ' 배율', 'm']); }
  if (eff.x) { mult *= eff.x; parts.push(['×' + fmtM(eff.x) + ' 배율', 'x']); }
  if (eff.$) { st.money += eff.$; parts.push(['+$' + eff.$, 'y']); upd(); }
  for (const [t, k] of parts) {
    if (el) { cardShake(el); pop(el, t, k, onCard ? -6 : -4); }
    if (k === 'c') { SFX.play('chip', step++); bump($('cV')); } else if (k === 'm') { SFX.play('mult', step++); bump($('mV')); } else if (k === 'x') { SFX.play('xmult'); bump($('mV')); shake($('handP')); BG.pulse(.35); } else SFX.play('money');
    setCM(chips, mult); await wait(k === 'x' ? 420 : 300);
  }
}
// 조커 하나의 효과 (복사기는 오른쪽 조커를 흉내)
function jdef(i) { const j = st.jokers[i]; if (!j) return null; if (j.id === 'copy') { const r = st.jokers[i + 1]; return r && r.id !== 'copy' ? { def: JK[r.id], j: r, el: j._el } : null; } return { def: JK[j.id], j, el: j._el }; }

async function playHand() {
  if (busy || st.phase !== 'round' || !sel.size || st.hands <= 0) return; busy = true; closeOpen(); hideTip();
  played = hand.filter(c => sel.has(c.id)); hand = hand.filter(c => !sel.has(c.id)); sel.clear();
  st.hands--; const B = boss();
  if (B && B.tax && st.money > 0) { st.money--; pop($('sMoney'), '-$1', 'y'); }
  upd(); played.forEach(c => { c.fd = false; paintCard(c, EL.get(c.id)); });
  layoutPlay(played); layoutHand(); SFX.play('whoosh'); await wait(380);
  const ev = evaluate(played); const hv = handVal(ev.type);
  st.pc[ev.type] = (st.pc[ev.type] || 0) + 1;
  chips = hv.c; mult = hv.m; step = 0;
  $('hName').textContent = HANDS[ev.type].n; $('hLv').textContent = `Lv.${lvOf(ev.type)}`; setCM(chips, mult); bump($('hName')); SFX.play('level');
  const HH = $('handHint'); HH.textContent = HANDS[ev.type].n; HH.classList.remove('on'); void HH.offsetWidth; HH.classList.add('on');
  layoutPlay(played, new Set(ev.scoring.map(c => c.id))); await wait(420);
  const x = { cards: played, scoring: ev.scoring, has: ev.has, type: ev.type, st, held: hand };
  // 핸드 시작 시 조커 (성장형)
  for (let i = 0; i < st.jokers.length; i++) { const J = jdef(i); if (J && J.def.play) await apply(J.el, J.def.play(x, J.j)); }
  // 득점 카드
  for (let i = 0; i < ev.scoring.length; i++) {
    const c = ev.scoring[i], e = EL.get(c.id);
    if (B && B.debuff === c.s) { cardShake(e); pop(e, '무효', 'g'); SFX.play('nope'); await wait(300); continue; }
    let reps = 1; for (let k = 0; k < st.jokers.length; k++) { const J = jdef(k); if (J && J.def.retrig) { const n = J.def.retrig(x, c, i, J.j); if (n) { reps += n; } } }
    for (let r = 0; r < reps; r++) {
      if (r > 0) { pop(e, '다시!', 't', -24); SFX.play('retrig'); await wait(220); }
      await apply(e, { c: baseChip(c) + (c.bonus || 0) }, true);
      if (c.en === 'bonus') await apply(e, { c: 30 }, true);
      if (c.en === 'mult') await apply(e, { m: 4 }, true);
      if (c.en === 'glass') await apply(e, { x: 2 }, true);
      for (let k = 0; k < st.jokers.length; k++) { const J = jdef(k); if (J && J.def.card) { const eff = J.def.card(x, c, J.j); if (eff) { await apply(J.el, eff); if (eff.t) paintCard(c, e); } } }
      const r0 = relRect(e), b = boardRect(); FX.burst(b.left + r0.x + r0.w / 2, b.top + r0.y + r0.h / 2, 8, '#ffd166', 200, 4);
    }
  }
  // 손에 남은 카드
  for (const c of hand) {
    const e = EL.get(c.id);
    if (c.en === 'steel') { e.style.transform += ' translateY(-10px)'; await apply(e, { x: 1.5 }, true); layoutHand(); }
    for (let k = 0; k < st.jokers.length; k++) { const J = jdef(k); if (J && J.def.held) { const eff = J.def.held(x, c, J.j); if (eff) { cardShake(e); await apply(J.el, eff); } } }
  }
  // 조커 (왼쪽부터) + 에디션
  for (let k = 0; k < st.jokers.length; k++) {
    const j = st.jokers[k]; const J = jdef(k);
    if (j.ed && EDITIONS[j.ed].eff.c) await apply(j._el, EDITIONS[j.ed].eff);
    if (j.ed && EDITIONS[j.ed].eff.m) await apply(j._el, EDITIONS[j.ed].eff);
    if (J && J.def.hand) await apply(J.el, J.def.hand(x, J.j));
    if (j.ed && EDITIONS[j.ed].eff.x) await apply(j._el, EDITIONS[j.ed].eff);
  }
  // 최종
  const total = Math.floor(chips * mult);
  await finale(total);
  if (total > st.best) { st.best = total; st.bestHand = HANDS[ev.type].n; }
  // 유리 깨짐
  for (const c of ev.scoring) if (c.en === 'glass' && Math.random() < 0.25 && !(B && B.debuff === c.s)) { const e = EL.get(c.id); SFX.play('glass'); pop(e, '깨짐!', 'g'); const r0 = relRect(e), b = boardRect(); FX.burst(b.left + r0.x + r0.w / 2, b.top + r0.y + r0.h / 2, 30, '#cfefff', 320, 5); e.style.opacity = 0; st.deck = st.deck.filter(d => d !== c); }
  renderSlots();
  // 낸 카드 치우기
  const A = relRect($('board'));
  for (const c of played) { const e = EL.get(c.id); place(e, A.w + 80, A.y - 100, 30, 50); e.style.opacity = 0; }
  SFX.play('whoosh'); $('handHint').classList.remove('on'); await wait(350); played = [];
  setCM(0, 0); $('hName').innerHTML = '&nbsp;'; $('hLv').textContent = '';
  busy = false; save();
  if (st.score >= st.target) return winRound();
  if (st.hands <= 0) return loseRound();
  await drawUp();
}
async function finale(total) {
  const cm = $('handP').querySelector('.cm'); cm.classList.add('hot'); await wait(250); cm.classList.remove('hot');
  const big = Math.log10(Math.max(10, total));
  const n = document.createElement('div'); n.className = 'bigNum'; n.textContent = fmt(total); n.style.fontSize = `clamp(40px,${5 + big}vw,${70 + big * 10}px)`; document.body.appendChild(n); setTimeout(() => n.remove(), 1300);
  SFX.play('total', Math.min(3, big / 2)); shake($('app'), big); BG.pulse(0.3 + big * 0.15);
  FX.burst(innerWidth / 2, innerHeight * 0.44, 20 + big * 8, '#ffd166', 300 + big * 60, 5); FX.burst(innerWidth / 2, innerHeight * 0.44, 10 + big * 4, '#ff5b6b', 260 + big * 50, 5);
  const from = st.score; st.score += total; const fire = total >= st.target * 0.999 && st.score >= st.target;
  if (fire || total >= st.target) { const sp = document.querySelector('.scoreP'); sp.classList.add('fire'); SFX.play('fire'); const iv = setInterval(() => { if (!sp.classList.contains('fire')) return clearInterval(iv); FX.embers(sp.getBoundingClientRect(), 6, Math.random() < .5 ? '#ffb02e' : '#ff4757'); }, 60); setTimeout(() => clearInterval(iv), 2200); }
  await tween($('rScore'), from, st.score, 700); upd();
  await wait(300);
}
function tween(el, a, b, ms) { return new Promise(res => { const t0 = performance.now(), d = ms / SPD; const f = () => { const k = Math.min(1, (performance.now() - t0) / d); const e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(a + (b - a) * e); if (k < 1) requestAnimationFrame(f); else { el.textContent = fmt(b); bump(el); res(); } }; f(); }); }

// ───────────────── 라운드 끝 ─────────────────
async function winRound() {
  busy = true; SFX.play('win'); BG.pulse(1);
  const A = relRect($('board'));
  for (const c of hand) { const e = EL.get(c.id); place(e, A.w + 80, A.h, 30, 50); e.style.opacity = 0; }
  await wait(350);
  const lines = [];
  lines.push([(boss() ? boss().n : BLINDN[st.bi]) + ' 클리어', rewardOf(st.bi)]);
  if (st.hands) lines.push([`남은 핸드 ${st.hands}개 ($1씩)`, st.hands]);
  const interest = Math.min(5, Math.floor(st.money / 5)); if (interest) lines.push([`이자 ($5마다 $1, 최대 $5)`, interest]);
  const gold = hand.filter(c => c.en === 'gold').length; if (gold) lines.push([`황금 카드 ${gold}장`, gold * 3]);
  const boom = [];
  for (const j of st.jokers) { const d = JK[j.id]; if (d.end) { const r = d.end(st, j); if (r && r.$) lines.push([d.n, r.$]); if (r && r.boom) boom.push(j); } }
  for (const j of boom) { pop(j._el, '펑!', 'm'); SFX.play('glass'); const r = j._el.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 40, '#ffb02e', 380, 6); st.jokers = st.jokers.filter(x => x !== j); }
  if (boom.length) { await wait(500); renderSlots(); }
  hand = [];
  const L = $('cashL'); L.innerHTML = ''; $('cash').hidden = false; $('bCash').disabled = true; let tot = 0;
  for (const [t, v] of lines) { await wait(260); const d = document.createElement('div'); d.className = 'ln'; d.innerHTML = `<span>${t}</span><y>${'$'.repeat(Math.min(v, 8))}${v > 8 ? '+' : ''} ${v}</y>`; L.appendChild(d); tot += v; SFX.play('money'); }
  await wait(200); const d = document.createElement('div'); d.className = 'ln tot'; d.innerHTML = `<span>합계</span><y>$${tot}</y>`; L.appendChild(d);
  $('bCash').textContent = `$${tot} 받기`; $('bCash').disabled = false;
  $('bCash').onclick = () => {
    st.money += tot; SFX.play('buy'); pop($('sMoney'), '+$' + tot, 'y'); $('cash').hidden = true;
    // 다음 블라인드로
    const wasBoss = st.bi === 2; st.round++;
    if (wasBoss) {
      if (st.ante === 8 && !st.endless) { busy = false; return victory(); }
      st.ante++; st.bi = 0; st.boss = rollBoss(st.ante, st.boss);
    } else st.bi++;
    busy = false; openShop();
  };
}
async function loseRound() {
  busy = true; SFX.play('lose'); BG.theme(0x1a0508, 0x40101a, 0xff2040); shake($('app'), 2);
  await wait(900); clearSave();
  const b = best(); const nb = { ante: Math.max(b.ante, st.ante), hand: Math.max(b.hand, st.best), wins: b.wins }; setBest(nb);
  showEnd('게임 오버', false);
}
function victory() {
  SFX.play('win'); BG.pulse(2); FX.burst(innerWidth / 2, innerHeight / 2, 120, '#ffd166', 600, 7);
  const b = best(); setBest({ ante: Math.max(b.ante, 8), hand: Math.max(b.hand, st.best), wins: b.wins + 1 });
  showEnd('클리어!', true);
}
function showEnd(t, won) {
  $('endT').textContent = t; const fav = Object.entries(st.pc).sort((a, b) => b[1] - a[1])[0];
  $('endS').innerHTML = `<span>도달 앤티</span><b>${st.ante}</b><span>라운드</span><b>${st.round}</b><span>최고 한 방</span><b>${fmt(st.best)}</b><span>가장 많이 낸 족보</span><b>${fav ? HANDS[fav[0]].n : '-'}</b><span>조커</span><b>${st.jokers.length}개</b>`;
  $('bEndless').hidden = !won; $('end').hidden = false; busy = false;
}
$('bAgain').onclick = () => { $('end').hidden = true; startRun(); };
$('bHome').onclick = () => { $('end').hidden = true; goTitle(); };
$('bEndless').onclick = () => { $('end').hidden = true; st.endless = true; st.ante++; st.bi = 0; st.boss = rollBoss(st.ante, st.boss); openShop(); };

// ───────────────── 상점 ─────────────────
function rollJoker() {
  const owned = new Set(st.jokers.map(j => j.id)), shown = new Set((st.shop?.items || []).filter(i => i.t === 'j').map(i => i.j.id));
  const r = Math.random(), rar = r < 0.7 ? 0 : r < 0.95 ? 1 : 2;
  let pool = JOKERS.filter(j => j.rar === rar && !owned.has(j.id) && !shown.has(j.id)); if (!pool.length) pool = JOKERS.filter(j => !owned.has(j.id) && !shown.has(j.id)); if (!pool.length) pool = JOKERS;
  const d = pick(pool); let ed = null; const q = Math.random(); let acc = 0; for (const [k, E] of Object.entries(EDITIONS)) { acc += E.p; if (q < acc) { ed = k; break; } }
  return { id: d.id, v: d.v0 ?? 0, ed };
}
function rollCons() { const notes = CONS.filter(c => c.kind === 'note'), tools = CONS.filter(c => c.kind === 'tool'); return { id: (Math.random() < 0.5 ? pick(notes) : pick(tools)).id }; }
function openShop() {
  st.phase = 'shop'; st.rr = 5; st.score = 0; document.querySelector('.scoreP').classList.remove('fire'); st.shop = { items: [] };
  st.shop.items = [{ t: 'j', j: rollJoker() }, { t: 'j', j: rollJoker() }, { t: 'c', c: rollCons() }, { t: 'c', c: rollCons() }];
  BG.theme(0x0b1b18, 0x13403a, 0x2ecc71); renderShop(); $('shop').hidden = false; upd(); save();
}
function priceOf(it) { return it.t === 'j' ? JK[it.j.id].cost + (it.j.ed ? EDITIONS[it.j.ed].add : 0) : CK[it.c.id].cost; }
function renderShop() {
  const W = $('shopItems'); W.innerHTML = '';
  st.shop.items.forEach(it => {
    const d = document.createElement('div'); d.className = 'shopIt' + (it.sold ? ' sold' : '');
    const card = it.t === 'j' ? jokerEl(it.j, true) : consEl(it.c, true); const p = priceOf(it);
    const nm = it.t === 'j' ? JK[it.j.id].n : CK[it.c.id].n, ds = it.t === 'j' ? JK[it.j.id].d.replace('{v}', it.j.v) + (it.j.ed ? `<br><b>${EDITIONS[it.j.ed].n}</b> ${EDITIONS[it.j.ed].d}` : '') : CK[it.c.id].d;
    d.innerHTML = `<div class="price">$${p}</div>`; d.appendChild(card);
    const info = document.createElement('div'); info.innerHTML = `<div class="nm">${nm}</div><div class="desc">${ds}</div>`; info.style.textAlign = 'center'; d.appendChild(info);
    const b = document.createElement('button'); b.className = 'big gold'; b.textContent = '구매'; d.appendChild(b);
    const full = it.t === 'j' ? st.jokers.length >= st.maxJ : st.cons.length >= st.maxC;
    b.disabled = st.money < p || full; if (full) b.textContent = '칸 꽉 참';
    b.onclick = () => {
      if (st.money < priceOf(it) || it.sold) return; st.money -= p; it.sold = true; SFX.play('buy');
      if (it.t === 'j') st.jokers.push({ id: it.j.id, v: it.j.v, ed: it.j.ed }); else st.cons.push({ id: it.c.id });
      const r = card.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 24, '#ffd166', 260, 5);
      renderSlots(); renderShop(); upd(); save();
    };
    W.appendChild(d);
  });
  $('rrCost').textContent = '$' + st.rr; $('bReroll').disabled = st.money < st.rr;
}
$('bReroll').onclick = () => { if (st.money < st.rr) return; st.money -= st.rr; st.rr++; SFX.play('deal'); st.shop.items = st.shop.items.map(it => it.t === 'j' ? { t: 'j', j: rollJoker() } : { t: 'c', c: rollCons() }); renderShop(); upd(); save(); };
$('bNext').onclick = () => { SFX.play('whoosh'); $('shop').hidden = true; st.shop = null; showBlinds(); };

// ───────────────── 소모품 사용 ─────────────────
async function useCons(c) {
  const d = CK[c.id]; if (busy) return;
  if (d.kind === 'note') {
    st.lv[d.hand] = lvOf(d.hand) + 1; st.cons = st.cons.filter(x => x !== c); SFX.play('level'); BG.pulse(.6);
    const r = c._el.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 30, '#ffd166', 300, 5);
    pop(c._el, `${HANDS[d.hand].n} Lv.${lvOf(d.hand)}`, 'y'); await wait(500); renderSlots(); upd(); save(); return;
  }
  if (st.phase !== 'round') { pop(c._el, '라운드 중에 손패에서 카드를 골라 써', 'g'); SFX.play('nope'); return; }
  const cs = hand.filter(x => sel.has(x.id));
  if (!cs.length || cs.length > d.sel) { pop(c._el, `카드를 ${d.sel === 1 ? '1장' : `1~${d.sel}장`} 골라줘`, 'g'); SFX.play('nope'); return; }
  busy = true; st.cons = st.cons.filter(x => x !== c); closeOpen();
  for (const x of cs) {
    const e = EL.get(x.id);
    if (d.en) x.en = d.en; if (d.up) x.r = x.r === 14 ? 2 : x.r + 1; if (d.suit !== undefined) x.s = d.suit;
    if (d.del) { SFX.play('glass'); const r = e.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 30, '#ff5b6b', 300, 5); e.style.opacity = 0; st.deck = st.deck.filter(k => k !== x); hand = hand.filter(k => k !== x); }
    else { paintCard(x, e); cardShake(e); SFX.play('level'); const r = e.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 16, '#9fd3ff', 220, 4); }
    await wait(220);
  }
  sel.clear(); hand.forEach(x => paintCard(x, EL.get(x.id))); renderSlots(); layoutHand(); busy = false; upd(); save();
  if (d.del) await drawUp();
}

// ───────────────── 족보 표 · 설정 ─────────────────
$('bInfo').onclick = () => {
  $('infoL').innerHTML = HAND_ORDER.map(k => { const v = handVal(k); return `<div class="hr"><span class="lv">Lv.${lvOf(k)}</span><b>${HANDS[k].n}</b><span class="cc">${v.c}</span><span class="mm">${v.m}</span><span class="pc">${st.pc[k] || 0}</span></div>`; }).join('');
  $('info').hidden = false;
};
$('bOpt').onclick = () => { $('opts').hidden = false; syncOpts(); };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { b.closest('.full').hidden = true; });
function syncOpts() { $('oSnd').classList.toggle('on', SFX.on); document.querySelectorAll('#oSpd button').forEach(b => b.classList.toggle('on', +b.dataset.v === SPD)); }
$('oSnd').onclick = () => { SFX.on = !SFX.on; syncOpts(); };
document.querySelectorAll('#oSpd button').forEach(b => b.onclick = () => { SPD = +b.dataset.v; try { localStorage.setItem('hr-spd', SPD); } catch (e) {} syncOpts(); });
$('oQuit').onclick = () => { $('opts').hidden = true; clearSave(); goTitle(); };

// ───────────────── 타이틀 · 시작 ─────────────────
function goTitle() {
  $('app').classList.add('off'); $('title').hidden = false; for (const e of EL.values()) e.remove(); EL.clear();
  BG.theme(0x0b1022, 0x3a1550, 0xff4757);
  $('bCont').hidden = !loadSave(); const b = best();
  $('tBest').innerHTML = b.ante ? `최고 기록 · 앤티 <b>${b.ante}</b> · 한 방 <b>${fmt(b.hand)}</b>${b.wins ? ` · 클리어 <b>${b.wins}</b>번` : ''}` : '';
  const F = $('logoFan'); F.innerHTML = '';
  [[14, 0], [13, 1], [12, 2], [11, 3], [10, 1]].forEach(([r, s], i) => { const e = document.createElement('div'); e.className = `card s${s} ${s === 1 ? 'red' : ''}`; e.innerHTML = cardHTML({ r, s }); e.style.setProperty('--dl', -i * .4 + 's'); e.style.transform = `translate(${110 + (i - 2) * 46}px, ${Math.abs(i - 2) * 10}px) rotate(${(i - 2) * 12}deg)`; tilt(e); F.appendChild(e); });
}
function startRun(s) {
  if (s) { st = s.st; uid = s.uid; } else { clearSave(); st = newRun(); uid = 1000; }
  $('title').hidden = true; $('app').classList.remove('off'); hand = []; played = []; draw = []; sel.clear();
  relayout(); renderSlots(); upd();
  if (st.phase === 'shop' && st.shop) { renderShop(); $('shop').hidden = false; $('blinds').hidden = true; }
  else showBlinds();
}
$('bNew').onclick = () => { SFX.play('whoosh'); startRun(); };
$('bCont').onclick = () => { const s = loadSave(); if (s) { SFX.play('whoosh'); startRun(s); } };

// ───────────────── 루프 ─────────────────
let last = performance.now();
function loop() { const t = performance.now(); let dt = (t - last) / 1000; last = t; if (!(dt > 0)) dt = 0; if (dt > 0.1) dt = 0.1; BG.frame(dt); FX.frame(dt); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
sizeCards(); goTitle();
window.__hr = { get st() { return st; }, get hand() { return hand; }, sel, playHand, discard, startRun, evaluate, openShop, showBlinds, startRound, set SPD(v) { SPD = v; }, give: (id, ed) => { st.jokers.push({ id, v: JK[id].v0 ?? 0, ed: ed || null }); renderSlots(); }, cons: id => { st.cons.push({ id }); renderSlots(); }, upd, onCardClick };
