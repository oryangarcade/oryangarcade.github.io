// LIGHTS OUT — 최적화: 비싼 그림은 한 번만 그려두고 재활용, 빛은 작은 화면에서 한 번에 처리
'use strict';
const SPRC = new Map();
const mkC = (w, h) => { if (typeof OffscreenCanvas !== 'undefined') { try { return new OffscreenCanvas(w, h); } catch (e) {} } const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const bake = c => c.transferToImageBitmap ? c.transferToImageBitmap() : c; // 다 그린 그림은 고정된 이미지로
function SPR(col, mid = .5, ma = .32) { // 동그란 빛 그림
  const k = col + mid + ma; let c = SPRC.get(k); if (c) return c; c = mkC(128, 128); const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(mid, `rgba(${col},${ma})`); gr.addColorStop(1, `rgba(${col},0)`); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); c = bake(c); SPRC.set(k, c); return c;
}
const TXC = new Map();
function TXT(t, px, col, ln = 0) { // 글씨도 한 번만 그려둠
  const dp = cv.width / innerWidth, k = t + '|' + px + col + ln + dp; let c = TXC.get(k); if (c) return c; if (TXC.size > 300) TXC.clear(); c = mkC(4, 4); const x = c.getContext('2d', { willReadFrequently: true }), f = `400 ${px}px 'Black Han Sans',sans-serif`; x.font = f; const w = x.measureText(t).width + 10, h = px * 1.5; c.width = Math.ceil(w * dp); c.height = Math.ceil(h * dp);
  x.scale(dp, dp); x.font = f; x.textAlign = 'center'; if (ln) { x.lineWidth = ln; x.strokeStyle = 'rgba(0,0,0,.7)'; x.strokeText(t, w / 2, px * 1.1); } x.fillStyle = col; x.fillText(t, w / 2, px * 1.1); c = bake(c); c.w = w; c.h = h; TXC.set(k, c); return c;
}
function drawT(t, x, y, px, col, ln, sc = 1) { const c = TXT(t, px, col, ln); g.drawImage(c, x - c.w / 2 * sc, y - px * 1.1 * sc, c.w * sc, c.h * sc); }
let vgC = null, vgK = '';
function vign(ctx, W0, H0) { // 화면 가장자리 어둡게
  const sun = phase === 'day' && dark <= .02 && ctx === g, k = Math.round(dark * 12) + '|' + Math.round(innerWidth / innerHeight * 20) + sun; if (k !== vgK) { vgK = k; vgC = vgC || document.createElement('canvas'); const w = vgC.width = 192, h = vgC.height = Math.max(40, Math.round(192 * innerHeight / innerWidth)), x = vgC.getContext('2d'), gr = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .4, w / 2, h / 2, Math.max(w, h) * .75); gr.addColorStop(0, 'rgba(0,0,8,0)'); gr.addColorStop(1, `rgba(0,0,8,${.35 + dark * .3})`); x.fillStyle = gr; x.fillRect(0, 0, w, h); if (sun) { x.fillStyle = 'rgba(255,220,150,.05)'; x.fillRect(0, 0, w, h); } }
  ctx.drawImage(vgC, 0, 0, W0, H0);
}
drawLight = function () {
  if (STY.dk) return STY.light();
  const w = light.width, h = light.height, k = w / innerWidth, cutS = SPR('0,0,0', .55, .7), lamps = [];
  const see = (x, y, r) => { const [px, py] = W2S(x, y), R = r * SC; return px > -R && py > -R && px < innerWidth + R && py < innerHeight + R ? [px * k, py * k, R * k] : null; };
  lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1; lg.clearRect(0, 0, w, h); lg.fillStyle = `rgba(6,9,28,${dark})`; lg.fillRect(0, 0, w, h);
  lg.globalCompositeOperation = 'destination-out';
  const L = (x, y, r, a = 1) => { const q = see(x, y, r); if (!q) return; lg.globalAlpha = Math.min(1, a); lg.drawImage(cutS, q[0] - q[2], q[1] - q[2], q[2] * 2, q[2] * 2); lg.globalAlpha = 1; };
  const poly = (x, y, pts, r, a, fan) => { const q = see(x, y, r); if (!q) return; const gr = lg.createRadialGradient(q[0], q[1], 0, q[0], q[1], q[2]); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(.55, `rgba(0,0,0,${a * .7})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); lg.fillStyle = gr; lg.beginPath(); if (fan) lg.moveTo(q[0], q[1]); for (let i = 0; i < pts.length; i += 2) { const [px, py] = W2S(pts[i], pts[i + 1]); lg.lineTo(px * k, py * k); } lg.closePath(); lg.fill(); };
  if (P.dead <= 0) { L(P.x, P.y, 2.8, .85); poly(P.x, P.y, visPoly(P.x, P.y, P.ang - .46, P.ang + .46, 12, 48), 12, .97 * (Math.random() < .03 ? .7 : 1), true); }
  for (const q of Object.values(OP)) if (q.dead <= 0) { L(q.x, q.y, 2.2, .75); poly(q.x, q.y, visPoly(q.x, q.y, q.ang - .42, q.ang + .42, 10, 28), 10, .85, true); }
  L(gen.x + 1, gen.y + 1, 4.5, .85); for (const q of STY.lit()) { L(q[0], q[1], 10, 1); L(q[0], q[1], 7, .9); lamps.push(q); }
  const [vx0, vy0, vx1, vy1] = view(), x0 = Math.max(0, Math.floor(vx0) - 7), x1 = Math.min(MW - 1, Math.ceil(vx1) + 7), y0 = Math.max(0, Math.floor(vy0) - 7), y1 = Math.min(MH - 1, Math.ceil(vy1) + 7);
  for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) { const i = idx(xx, yy), s2 = struct[i]; if (!s2) continue; const x = xx + .5, y = yy + .4; if (s2.type === 'lamp') { let pts = litCache.get(i); if (!pts) { pts = visPoly(x, y, 0, Math.PI * 2, 7, 64); litCache.set(i, pts); } poly(x, y, pts, 7, .95, false); lamps.push([x, y]); } else if (s2.type === 'turret') L(x, y, 1.4, .5); }
  for (const f of flashes) L(f.x, f.y, 3.5 * f.s, .9); lightX(L); for (const z of Z) if (isB(z.t) && z.hp > 0) L(z.x, z.y, 2, .3);
  // 같은 작은 화면에 등불 색·안개·가장자리까지 얹어서 큰 화면엔 한 번만 그림
  lg.globalCompositeOperation = 'source-over';
  for (const [x, y] of lamps) { const q = see(x, y, 6); if (q) { lg.globalAlpha = .13 * dark; lg.drawImage(SPR('255,170,80'), q[0] - q[2], q[1] - q[2], q[2] * 2, q[2] * 2); } }
  if (FX() && dark > .1) { const t = performance.now() / 1000, fs = SPR('150,165,190', .5, .5); lg.globalAlpha = Math.min(1, dark) * .09; for (let i = 0; i < 14; i++) { const q = see(((i * 37.3 + t * (.3 + (i % 3) * .1)) % (MW + 20)) - 10, (i * 17.7) % MH, 5 + (i % 4) * 1.5); if (q) lg.drawImage(fs, q[0] - q[2], q[1] - q[2], q[2] * 2, q[2] * 2); } }
  lg.globalAlpha = 1; vign(lg, w, h); g.drawImage(light, 0, 0, innerWidth, innerHeight);
};
fog = function () {};
function glowG(x, y, r, col, a) { const [px, py] = W2S(x, y), R = r * SC; if (px < -R || py < -R || px > innerWidth + R || py > innerHeight + R) return; g.globalAlpha = Math.min(1, a); g.drawImage(SPR(col, .5, .5), px - R, py - R, R * 2, R * 2); }
glow = function () {
  if (STY.dk) { g.save(); g.globalCompositeOperation = 'lighter'; for (const f of flashes) glowG(f.x, f.y, 1.6 * f.s, '255,190,90', .55); STY.glowD(); g.restore(); return; }
  g.save(); g.globalCompositeOperation = 'lighter'; const G = glowG, n = dark; for (const f of flashes) G(f.x, f.y, 1.6 * f.s, '255,190,90', .55);
  if (n > .05) {
    const [vx0, vy0, vx1, vy1] = view(); for (let y = Math.max(0, Math.floor(vy0) - 4); y <= Math.min(MH - 1, vy1 + 4); y++) for (let x = Math.max(0, Math.floor(vx0) - 4); x <= Math.min(MW - 1, vx1 + 4); x++) { const s2 = struct[idx(x, y)]; if (s2 && s2.type === 'lamp') G(x + .5, y + .25, 2.6, '255,200,120', .4 * n); }
    if (STY.run) { G(48, MH - 2, 7 + Math.sin(performance.now() / 260), '60,255,140', .6); for (const q of STY.lit()) G(q[0], q[1], 8, '255,205,120', .28); }
    STY.glowD(); G(gen.x + 1.45, gen.y + 1.05, 2.4, '60,200,255', .5 * n); glowX(G, n); for (const z of Z) if (z.hp > 0 && z.t !== 'stalk') { const k = z.r / .36; G(z.x + Math.cos(z.ang) * .2 * k, z.y + Math.sin(z.ang) * .2 * k, .15 * k, '255,30,40', .4 * n); }
  }
  g.restore();
};
// ───────── 좀비: 종류·옷·걸음마다 한 장씩 그려두고 돌려서 찍음 ─────────
let NOSH = false; const zSpr = new Map(), _zRaw = drawZombie, zQ = Math.min(1.25, devicePixelRatio || 1); let zNew = 0, zPx = 0;
const zShirt = z => z.t === 'tank' ? '#3a4a52' : z.t === 'spit' ? '#46531f' : ZSH[z.t];
function zMake(t, shirt, sq, ph, gl) { // 한 장 그리기 (크기는 화질과 상관없이 고정)
  const r = ZT[t].r, s = SC * r / .36, D = Math.ceil(s * 1.9 * zQ), c = mkC(D, D), g0 = g, d0 = dark; g = c.getContext('2d', { willReadFrequently: true }); dark = gl ? .9 : 0;
  try {
    const [px, py] = W2S(camX, camY); g.setTransform(zQ, 0, 0, zQ, D / 2 - px * zQ, D / 2 - py * zQ); NOSH = true; g.globalAlpha = .55; g.drawImage(SPR('0,0,0', .5, .5), px - s * .5, py - s * .44, s, s * .88); g.globalAlpha = 1;
    _zRaw({ t, r, shirt, sd: sq, wob: ph / 8 * 6.2832, x: camX, y: camY, ang: 0, air: 0, elite: 0, rush: 0, stun: 0, burn: 0, hp: 1, max: 1, hitT: 0 }, 1);
  } finally { g = g0; dark = d0; NOSH = false; }
  const b = bake(c); b.w0 = D / zQ / s; return b;
}
function zGet(t, shirt, sq, ph, gl) {
  if (zPx !== SC) { zPx = SC; zSpr.clear(); zQueue.length = 0; zDay = ''; } const k = t + shirt + sq + gl; let L = zSpr.get(k); if (!L) zSpr.set(k, L = []); if (L[ph]) return L[ph];
  if (zNew > 0) for (let i = 1; i < 5; i++) { const c = L[(ph + i) % 8] || L[(ph + 8 - i) % 8]; if (c) return c; } // 한 프레임에 여러 장 만들지 않게 비슷한 걸음으로 대신
  zNew++; return L[ph] = zMake(t, shirt, sq, ph, gl);
}
// 오늘 밤 나올 좀비를 낮 동안 조금씩 미리 그려둠
const zQueue = []; let zDay = '';
function zWarm() {
  zNew = 0; if (!running) return; if (zPx !== SC) { zPx = SC; zSpr.clear(); zQueue.length = 0; zDay = ''; }
  const k = day + '|' + SC; if (zDay !== k) { zDay = k; zQueue.length = 0; const T = Object.keys(ZT).filter(t => !isB(t) && t !== 'stalk' && !(WV.find(w => w[0] === t && w[1] > day))); for (let ph = 0; ph < 8; ph++) for (const t of T) { const own = zShirt({ t }); for (const sh of own ? [own] : SHIRT) for (const sq of ZSH[t] ? [.5] : [.25, .75]) { const L = zSpr.get(t + sh + sq + 1); if (!L || !L[ph]) zQueue.push([t, sh, sq, ph, 1]); } } }
  const t0 = performance.now(); let n = 0; while (zQueue.length && n++ < (dark > .4 ? 1 : 3) && performance.now() - t0 < 2) zGet(...zQueue.shift()), zNew = 0;
}
drawZombie = function (z, alpha = 1, la = null, lie = 0) {
  if (isB(z.t) || z.t === 'stalk' || z.frz > 0) return _zRaw(z, alpha, la, lie);
  const [px, py] = W2S(z.x, z.y), s = SC * z.r / .36; if (px < -s * 2 || py < -s * 2 || px > innerWidth + s * 2 || py > innerHeight + s * 2) return;
  if (!z.shirt) { z.shirt = zShirt(z) || SHIRT[Math.random() * SHIRT.length | 0]; z.sd = Math.random(); }
  const ph = ((z.wob / 6.2832 * 8 | 0) % 8 + 8) % 8, c = zGet(z.t, z.shirt, ZSH[z.t] ? .5 : (z.sd || .5) < .5 ? .25 : .75, ph, dark > .4 && !lie ? 1 : 0);
  g.save(); g.translate(px, py); g.globalAlpha = alpha; let k = 1;
  if (la !== null) { g.rotate(la); g.scale(1 + lie * .15, 1 - lie * .25); const D = c.w0 * s; g.drawImage(c, -D / 2, -D / 2, D, D); g.restore(); return; }
  if (z.air > 0) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, s * .2, s * .3, s * .2, 0, 0, 7); g.fill(); g.translate(0, -s * .55); k = 1.18; }
  g.rotate(z.ang); const D = c.w0 * s * k; g.drawImage(c, -D / 2, -D / 2, D, D); if (z.hitT > 0) { g.globalCompositeOperation = 'lighter'; g.drawImage(c, -D / 2, -D / 2, D, D); g.drawImage(c, -D / 2, -D / 2, D, D); } g.restore();
  zOver(z, px, py, s); if (z.hp < z.max) bar(z.x, z.y - z.r - .28, .7, z.hp / z.max, '#ff4d5e');
};
// ───────── 벽·함정·작업대: 안 움직이는 그림은 한 번만 그려둠 ─────────
const stSpr = new Map();
function BOX(key, x0, y0, w, h, f) { const q = Math.round(SC * zQ), k = key + '|' + q; let c = stSpr.get(k); if (!c) { if (stSpr.size > 80) stSpr.clear(); c = mkC(Math.ceil(w * q), Math.ceil(h * q)); const x = c.getContext('2d', { willReadFrequently: true }); x.scale(q, q); x.translate(-x0, -y0); f(x); c = bake(c); stSpr.set(k, c); } return c; }
const ST_FIX = { barr: 1, steel: 1, spike: 1, wire: 1, lamp: 1, mine: 1 };
function drawShapeC(id, ang) { // 1칸 = 1 크기로 맞춰진 상태에서 부름
  if (!ST_FIX[id]) return drawStructShape(g, id, ang); const c = BOX(id + (id === 'mine' ? (performance.now() / 400 | 0) % 2 : ''), -.25, -.25, 1.5, 1.5, x => drawStructShape(x, id, 0)); g.drawImage(c, -.25, -.25, 1.5, 1.5);
}
let hvC = null; function hurtVig(a) { // 다쳤을 때 빨간 테두리
  if (!hvC) { hvC = mkC(128, 128); const x = hvC.getContext('2d'), gr = x.createRadialGradient(64, 64, 30, 64, 64, 76); gr.addColorStop(0, 'rgba(180,0,20,0)'); gr.addColorStop(1, 'rgba(180,0,20,1)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); hvC = bake(hvC); }
  g.save(); g.globalAlpha = Math.min(1, a); g.drawImage(hvC, 0, 0, innerWidth, innerHeight); g.restore();
}
{ const _dm = drawMini; let n = 0; drawMini = function () { if (n++ % 5 === 0) _dm(); }; const _dr = draw; draw = function () { zWarm(); _dr(); }; const _tb = drawTitleBg; drawTitleBg = function (dt) { zNew = 0; _tb(dt); }; }
// ───────── 좀비 길찾기: 같은 결과를 훨씬 가볍게 계산 ─────────
{
  const N = MW * MH, C = new Float64Array(N), hv = new Float64Array(N * 9), hi = new Int32Array(N * 9), DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1]; let hn = 0;
  const push = (i, v) => { let k = hn++; while (k > 0) { const p = (k - 1) >> 1; if (hv[p] <= v) break; hv[k] = hv[p]; hi[k] = hi[p]; k = p; } hv[k] = v; hi[k] = i; };
  const pop = () => { const v = hv[--hn], i = hi[hn]; let k = 0; for (;;) { let m = 2 * k + 1; if (m >= hn) break; if (m + 1 < hn && hv[m + 1] < hv[m]) m++; if (hv[m] >= v) break; hv[k] = hv[m]; hi[k] = hi[m]; k = m; } hv[k] = v; hi[k] = i; };
  buildFlow = function () {
    const d = new Float64Array(N).fill(1e9); hn = 0;
    for (let i = 0; i < N; i++) { const t = tile[i], s = struct[i]; C[i] = t === T.PROP || t === T.WALL || t === T.FENCE || obj[i] ? 1e9 : s && BK[s.type].solid ? 6 + s.hp / 60 : 1; }
    for (let y = gen.y - 1; y <= gen.y + gen.h; y++) for (let x = gen.x - 1; x <= gen.x + gen.w; x++) if (inMap(x, y) && isBaseCell(x, y)) C[idx(x, y)] = 1e9; C[idx(bench.x, bench.y)] = 1e9;
    for (let y = gen.y - 1; y <= gen.y + gen.h; y++) for (let x = gen.x - 1; x <= gen.x + gen.w; x++) if (!isBaseCell(x, y)) { d[idx(x, y)] = 0; push(idx(x, y), 0); }
    while (hn) {
      const v = hv[0], i = hi[0]; pop(); if (v > d[i]) continue; const x = i % MW, y = (i / MW) | 0;
      for (let k = 0; k < 8; k++) { const nx = x + DX[k], ny = y + DY[k]; if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue; const j = ny * MW + nx, c = C[j]; if (c >= 1e9 || (k > 3 && (C[y * MW + nx] >= 1e9 || C[ny * MW + x] >= 1e9))) continue; const nv = v + c * (k > 3 ? 1.41 : 1); if (nv < d[j]) { d[j] = nv; push(j, nv); } }
    }
    flow = d; flowDirty = false; flowAt = performance.now();
  };
}
// ───────── 느린 기기면 선명도를 알아서 낮춤 ─────────
const QL = [1.5, 1.25, 1, .8, .65]; let qi = 0, qE = 16.7, qT = 0, qUp = 0, qBase = 0, qFrom = 0, qLock = false; try { qi = clamp(+(localStorage.getItem('nf-q') || (TOUCH ? 1 : 0)) | 0, 0, 3); } catch (e) {}
const QS = () => Math.min(QL[qi], devicePixelRatio || 1);
const FX = () => OPT.gfx && qi < 3; // 많이 느린 기기에선 안개·구름·반딧불 같은 장식도 뺌
function qTick(ms) {
  if (!running || menuPause || document.hidden || ms > 250) { qT = 0; return; } qE += (ms - qE) * .05; qT += ms; if (qLock || qT < 1500) return; qT = 0;
  if (qE > 20.5) {
    if (qi < 4) { if (!qBase) { qBase = qE; qFrom = qi; } const q0 = QS(); do qi++; while (qi < 4 && QS() > q0 * .84); qSave(); }
    else if (qBase && qE > qBase * .92) { qi = Math.max(qFrom, 2); qLock = true; qSave(); } // 끝까지 낮춰도 그대로면 화질 탓이 아니니 중간으로
  } else qBase = 0;
}
function qSave() { try { localStorage.setItem('nf-q', qi); } catch (e) {} resize(); }
