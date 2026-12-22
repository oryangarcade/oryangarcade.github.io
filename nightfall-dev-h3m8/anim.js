// LIGHTS OUT — 애니메이션 모음 (오프닝, 철문, 짓기, 등장, 낮밤 전환)
'use strict';
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const eOut = t => 1 - Math.pow(1 - t, 3), eBack = t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const eBnc = t => t < .55 ? (t / .55) ** 2 : t < .8 ? 1 - .16 * (1 - ((t - .675) / .125) ** 2) : 1 - .04 * (1 - ((t - .9) / .1) ** 2);
let aNow = performance.now() / 1000, aDt = 0, curS = null;

// ───────── 철문 (두 칸, 양쪽으로 열림) ─────────
function drawGate(c, o, op) { // 가로 2×1 기준으로 그리고, 세로면 돌림
  c.save(); if (o) { c.translate(1, 0); c.rotate(Math.PI / 2); }
  c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(.05, .16, 1.95, .84);
  rr(c, .1, .16, 1.8, .7, 0, '#23272f'); c.fillStyle = '#3b424e'; c.fillRect(.1, .24, 1.8, .05); c.fillRect(.1, .73, 1.8, .05); // 바닥 레일
  c.fillStyle = 'rgba(255,209,102,.5)'; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(.24 + i * .24, .6); c.lineTo(.32 + i * .24, .42); c.lineTo(.38 + i * .24, .42); c.lineTo(.3 + i * .24, .6); c.fill(); }
  c.save(); c.beginPath(); c.rect(.14, 0, 1.72, 1); c.clip();
  for (const d of [-1, 1]) { // 문짝 두 장
    c.save(); c.translate(1 + d * op * .74, 0); if (d < 0) c.scale(-1, 1);
    c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, .2, .9, .72);
    const gr = c.createLinearGradient(0, .1, 0, .86); gr.addColorStop(0, '#a9b5c4'); gr.addColorStop(.25, '#7d899a'); gr.addColorStop(1, '#4b5563'); rr(c, .01, .1, .88, .74, .03, gr);
    c.strokeStyle = 'rgba(12,14,20,.8)'; c.lineWidth = .03; c.stroke();
    c.fillStyle = 'rgba(20,24,32,.45)'; for (let i = 0; i < 4; i++) c.fillRect(.2 + i * .16, .2, .05, .54);
    c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(.03, .13, .84, .04);
    c.save(); c.beginPath(); c.rect(.02, .12, .12, .7); c.clip(); c.fillStyle = '#e8b93a'; c.fillRect(.02, .12, .12, .7); c.fillStyle = '#1b1c22'; for (let i = -1; i < 6; i++) { c.beginPath(); c.moveTo(0, .16 + i * .16); c.lineTo(.16, .06 + i * .16); c.lineTo(.16, .14 + i * .16); c.lineTo(0, .24 + i * .16); c.fill(); } c.restore();
    c.restore();
  }
  c.restore();
  for (const x of [0, 1.8]) { rr(c, x, .02, .2, .94, .04, '#5b6573'); c.strokeStyle = 'rgba(8,8,16,.75)'; c.lineWidth = .035; c.stroke(); c.fillStyle = '#8b97a7'; c.fillRect(x + .03, .05, .14, .1); cir(c, x + .1, .3, .055, '#15171c'); cir(c, x + .1, .3, .04, op > .5 ? '#6dffb0' : '#ff3b46'); }
  c.restore();
}
const gateList = []; // 이번 화면에 보인 문 (밤에 불빛을 덧그림)
function drawGateS(x, y, s) {
  if (s.i0 !== idx(x, y)) { const ax = s.i0 % MW, ay = (s.i0 / MW) | 0, [vx, vy] = view(); if (ax >= Math.floor(vx) - 1 && ay >= Math.floor(vy) - 1) return; x = ax; y = ay; }
  const cx = x + (s.o ? .5 : 1), cy = y + (s.o ? 1 : .5); let want = 0;
  for (const q of allP()) if (q.dead <= 0) { const dx = Math.max(0, Math.abs(q.x - cx) - (s.o ? 0 : .6)), dy = Math.max(0, Math.abs(q.y - cy) - (s.o ? .6 : 0)); const dd = Math.hypot(dx, dy); if (dd < .8) want = 2; else if (dd < 1.55 && !want) want = 1; }
  if (want === 1) for (const z of Z) if (z.hp > 0 && Math.abs(z.x - cx) < 2 && Math.abs(z.y - cy) < 2) { want = 0; break; } // 좀비가 붙어 있으면 안 열림 (지나가는 중이면 열림)
  want = want ? 1 : 0;
  if (s.op == null) s.op = 0; if (want !== (s.want | 0)) { s.want = want; SND.play('gate', clamp(1 - dist(cx, cy, P.x, P.y) / 12, .05, .8), pan(cx)); }
  s.op = clamp(s.op + (want ? 1 : -1) * aDt / .42, 0, 1); const e = s.op * s.op * (3 - 2 * s.op);
  if (s.op > 0 && s.op < 1 && Math.random() < aDt * 20) parts.push({ x: cx + (s.o ? 0 : (Math.random() < .5 ? -1 : 1) * .85), y: cy + (s.o ? (Math.random() < .5 ? -1 : 1) * .85 : .2), vx: rnd(-.5, .5), vy: rnd(-.6, 0), life: .4, t: 0, c: '#c8c0b0', s: .07, type: 'dust' });
  const [px, py] = W2S(x, y), k = popIn(s, cx, cy); g.save(); g.translate(px, py - k.dy * SC); if (s.hitT > 0) g.translate(rnd(-2, 2), rnd(-2, 2)); const w = s.o ? 1 : 2, h = s.o ? 2 : 1; g.translate(w * SC / 2, h * SC / 2); g.scale(SC * k.sx, SC * k.sy); g.translate(-w / 2, -h / 2); drawGate(g, s.o, e); g.restore();
  gateList.push([x, y, s.o, e]);
  if (s.hp < s.max) bar(cx, y - .08, 1.2, s.hp / s.max, '#7affc4');
  if (s.lv > 1) stars(cx, y + (s.o ? 1.95 : .98), s.lv);
}
function stars(x, y, lv) { const [qx, qy] = W2S(x, y); g.fillStyle = '#ffd166'; g.font = `400 ${Math.round(SC * .22)}px 'Black Han Sans',sans-serif`; g.textAlign = 'center'; g.fillText('★'.repeat(lv - 1), qx, qy); }

// ───────── 짓기: 위에서 쿵 떨어지고 먼지 ─────────
const landed = new WeakMap();
function popIn(s, cx, cy) {
  const T = .38; if (s.born >= T || CALM) return { dy: 0, sx: 1, sy: 1 }; const t = clamp(s.born / T, 0, 1), f = eBnc(t), near = t > .5 && t < .72 ? 1 - Math.abs(t - .61) / .11 : 0;
  if (t < .5) landed.delete(s); else if (!landed.has(s)) { landed.set(s, 1); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; parts.push({ x: cx + Math.cos(a) * .4, y: cy + .3 + Math.sin(a) * .2, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 1.4, life: .5, t: 0, c: '#d8ccb4', s: .12, type: 'dust' }); } if (dist(cx, cy, P.x, P.y) < 8) shake = Math.max(shake, .1); }
  return { dy: (1 - f) * 1.1, sx: 1 + near * .14, sy: 1 - near * .16 };
}
drawStruct = function (x, y, s) {
  if (s.type === 'gate') return drawGateS(x, y, s);
  const [px, py] = W2S(x, y), k = popIn(s, x + .5, y + .5); curS = s;
  if (k.dy > .02) { g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(px + SC / 2, py + SC * .7, SC * .42 * (1 - k.dy * .4), SC * .24 * (1 - k.dy * .4), 0, 0, 7); g.fill(); }
  g.save(); g.translate(px, py - k.dy * SC); if (s.hitT > 0) g.translate(rnd(-2, 2), rnd(-2, 2)); g.translate(SC / 2, SC / 2); g.scale(SC * k.sx, SC * k.sy); g.translate(-.5, -.5); drawStructShape(g, s.type, s.ang); g.restore(); curS = null;
  if (s.hp < s.max) bar(x + .5, y - .05, .8, s.hp / s.max, s.type === 'barr' ? '#ffb347' : '#7affc4');
  if (s.lv > 1) stars(x + .5, y + .92, s.lv);
};
const recoil = () => curS && curS.fireT > 0 ? clamp(curS.fireT / .3, 0, 1) * .13 : 0; // 포탑 반동

// ───────── 물건: 지나가면 흔들, 아침에 새로 생기면 뿅 ─────────
const SWAY = { tree: .1, pine: .09, bush: .2, pot: .16 }, _drawObj = drawObj;
drawObj = function (x, y, o) {
  const m = SWAY[o.type]; if (m) for (const q of allP()) if (q.dead <= 0 && Math.abs(q.x - x - .5) < 1.15 && Math.abs(q.y - y - .5) < 1.15 && Math.hypot(q.vx || 0, q.vy || 0) > 1.2) { if (!o.sw || aNow - o.sw > .5) { o.sw = aNow; o.sd = q.x < x + .5 ? 1 : -1; if (Math.random() < .5) parts.push({ x: x + .5 + rnd(-.4, .4), y: y + .2, vx: rnd(-.6, .6), vy: rnd(.2, .8), life: .9, t: 0, c: '#6fae5c', s: .08, type: 'debris', rot: 0, vr: rnd(-6, 6), z: .6, vz: 1 }); } }
  const a = o.sw ? aNow - o.sw : 9, b = o.pop ? aNow - o.pop : 9; if ((a > 1 && b > .5) || CALM) return _drawObj(x, y, o);
  const [px, py] = W2S(x + .5, y + .9); g.save(); g.translate(px, py); if (a < 1) g.rotate(Math.sin(a * 17) * m * (1 - a) * (1 - a) * o.sd); if (b < .5) { const k = Math.max(.01, b < 0 ? 0 : eBack(b / .5)); g.scale(k, k); } g.translate(-px, -py); _drawObj(x, y, o); g.restore();
};
const _addObj = addObj; addObj = function (x, y, t) { _addObj(x, y, t); if (running && inMap(x, y) && obj[idx(x, y)]) obj[idx(x, y)].pop = aNow + Math.random() * .8; };

// ───────── 좀비: 땅을 헤치고 일어남 ─────────
const zBorn = new WeakMap(), _drawZombie = drawZombie;
drawZombie = function (z, alpha = 1, la = null, lie = 0) {
  if (la !== null || !running || CALM) return _drawZombie(z, alpha, la, lie);
  let b = zBorn.get(z); if (b == null) { zBorn.set(z, b = aNow); } const t = (aNow - b) / .55; if (t >= 1) return _drawZombie(z, alpha, la, lie);
  if (Math.random() < aDt * 40) parts.push({ x: z.x + rnd(-.4, .4), y: z.y + rnd(-.1, .35), vx: rnd(-1.6, 1.6), vy: rnd(-1.8, -.2), life: .5, t: 0, c: Math.random() < .5 ? '#4a3a2c' : '#6b5540', s: rnd(.06, .13), type: 'debris', rot: 0, vr: rnd(-9, 9), z: .1, vz: 2 });
  const [px, py] = W2S(z.x, z.y + z.r), k = eOut(t); g.save(); g.fillStyle = `rgba(20,14,10,${.55 * (1 - t)})`; g.beginPath(); g.ellipse(px, py, SC * z.r * 1.5, SC * z.r * .8, 0, 0, 7); g.fill(); g.translate(px, py); g.scale(.55 + .45 * k, .2 + .8 * k); g.translate(-px, -py); _drawZombie(z, alpha * Math.min(1, .25 + t * 1.2), la, lie); g.restore();
};

// ───────── 매 프레임: 낮밤 전환, 쓰러짐, 부활 ─────────
let aPh = '', aDead = false, beam = 9, runT = 0; const aB = document.body;
const once = (e, c, ms) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); setTimeout(() => e.classList.remove(c), ms); };
function animTick(dt) {
  aNow = performance.now() / 1000; aDt = menuPause ? 0 : dt; gateList.length = 0; if (!running) { aPh = ''; return; }
  if (phase !== aPh) { if (aPh) once($('fxN'), phase === 'night' ? 'nite' : 'morn', 1900); aPh = phase; }
  const d = P.dead > 0; if (d !== aDead) { aDead = d; aB.classList.toggle('dead', d); if (!d) { beam = 0; ring(P.x, P.y, 2.6, '#bfe9ff'); } } beam += aDt;
}
function animOver() { // 어둠 위에 덧그리는 빛
  if (dark > .1) for (const [x, y, o, e] of gateList) for (const k of [.1, 1.9]) { const [px, py] = W2S(x + (o ? .7 : k), y + (o ? k : .3)), r = SC * .5, gr = g.createRadialGradient(px, py, 0, px, py, r), c = e > .5 ? '109,255,176' : '255,59,70'; gr.addColorStop(0, `rgba(${c},.75)`); gr.addColorStop(.25, `rgba(${c},.28)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(px - r, py - r, r * 2, r * 2); }
  if (beam < 1) { const [px, py] = W2S(P.x, P.y + .4), a = beam < .15 ? beam / .15 : 1 - (beam - .15) / .85, w = SC * (.75 - beam * .5), gr = g.createLinearGradient(px - w, 0, px + w, 0); gr.addColorStop(0, 'rgba(170,225,255,0)'); gr.addColorStop(.5, `rgba(225,245,255,${a * .8})`); gr.addColorStop(1, 'rgba(170,225,255,0)'); g.fillStyle = gr; g.fillRect(px - w, 0, w * 2, py); }
}
const _newGame = newGame; newGame = function (s) { _newGame(s); aPh = 'day'; aDead = false; aB.classList.remove('dead'); beam = 9; once($('fxN'), 'open', 1300); once(aB, 'hudIn', 1400); once(cv, 'camIn', 1300); };
const _hud = hud, rOld = {}; hud = function () { _hud(); for (const [k, id] of [['w', 'rW'], ['s', 'rS'], ['c', 'rC']]) { if (rOld[k] != null && res[k] > rOld[k] + 2) once($(id).parentElement, 'gain', 450); rOld[k] = res[k]; } };

// ───────── 오프닝 ─────────
(() => {
  const pr = $('press'), lg = pr.querySelector('.lg'), svg = lg.querySelector('svg'), im = lg.querySelector('img'); if (CALM) return;
  svg.innerHTML = '<defs><mask id="iMk" maskUnits="userSpaceOnUse" x="180" y="80" width="280" height="280"><circle class="iRng" cx="318" cy="222" r="98" pathLength="100" fill="none" stroke="#fff" stroke-width="50" transform="rotate(-80 318 222)"/></mask></defs><path class="iL" fill="#f1e9dc" d="M92 96H154V356H262V416H92Z"/><g mask="url(#iMk)"><path class="iO" fill="#e01e26" fill-rule="evenodd" d="M206 222a112 112 0 1 0 224 0a112 112 0 1 0-224 0ZM236 210a92 92 0 1 0 184 0a92 92 0 1 0-184 0Z"/></g>';
  const X = [[[0, 157], [157, 265], [265, 476], [476, 685], [685, 868], [868, 1049]], [[0, 191], [191, 394], [394, 640]]], box = document.createElement('b'); box.className = 'iBx'; let n = 0;
  X.forEach((row, r) => row.forEach(([a, b]) => { const e = im.cloneNode(); e.alt = ''; e.className = 'iCh'; e.style.cssText = `clip-path:inset(${r ? 50 : 0}% ${100 - b / 10.49}% ${r ? 0 : 50}% ${a / 10.49}%);animation-delay:${1.12 + n * .075}s;transform-origin:${(a + b) / 20.98}% ${r ? 75 : 25}%`; box.appendChild(e); n++; })); im.after(box); im.style.visibility = 'hidden';
  const eyes = [[12, 24, 1], [84, 18, .8], [22, 74, 1.3], [76, 72, 1.1], [50, 12, .7], [92, 48, 1], [6, 52, .8], [60, 86, .9]].map(([x, y, s], i) => `<i style="left:${x}%;top:${y}%;font-size:${s * 17}px;animation-delay:${2.25 + (i % 4) * .13}s"></i>`).join('');
  pr.insertAdjacentHTML('afterbegin', `<div class="iBk"></div><div class="iBu"></div><div class="iEy">${eyes}</div>`); pr.insertAdjacentHTML('beforeend', '<div class="iFl"></div>');
  const go = () => pr.classList.add('go'); pr.classList.add('intro'); let k = 0; const once1 = () => { if (!k++) requestAnimationFrame(() => requestAnimationFrame(go)); }; (im.decode ? im.decode() : Promise.resolve()).then(once1, once1); setTimeout(once1, 1500);
})();
