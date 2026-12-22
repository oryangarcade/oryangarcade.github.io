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
  const k = Math.round(dark * 12) + '|' + Math.round(innerWidth / innerHeight * 20); if (k !== vgK) { vgK = k; vgC = vgC || document.createElement('canvas'); const w = vgC.width = 192, h = vgC.height = Math.max(40, Math.round(192 * innerHeight / innerWidth)), x = vgC.getContext('2d'), gr = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .4, w / 2, h / 2, Math.max(w, h) * .75); gr.addColorStop(0, 'rgba(0,0,8,0)'); gr.addColorStop(1, `rgba(0,0,8,${.35 + dark * .3})`); x.fillStyle = gr; x.fillRect(0, 0, w, h); }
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
  if (OPT.gfx && dark > .1) { const t = performance.now() / 1000, fs = SPR('150,165,190', .5, .5); lg.globalAlpha = Math.min(1, dark) * .09; for (let i = 0; i < 14; i++) { const q = see(((i * 37.3 + t * (.3 + (i % 3) * .1)) % (MW + 20)) - 10, (i * 17.7) % MH, 5 + (i % 4) * 1.5); if (q) lg.drawImage(fs, q[0] - q[2], q[1] - q[2], q[2] * 2, q[2] * 2); } }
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
let NOSH = false; const zSpr = new Map(), _zRaw = drawZombie;
drawZombie = function (z, alpha = 1, la = null, lie = 0) {
  if (la !== null || isB(z.t) || z.t === 'stalk' || z.frz > 0) return _zRaw(z, alpha, la, lie);
  const [px, py] = W2S(z.x, z.y), s = SC * z.r / .36; if (px < -s * 2 || py < -s * 2 || px > innerWidth + s * 2 || py > innerHeight + s * 2) return;
  if (!z.shirt) { z.shirt = z.t === 'tank' ? '#3a4a52' : z.t === 'spit' ? '#46531f' : ZSH[z.t] || SHIRT[Math.random() * SHIRT.length | 0]; z.sd = Math.random(); }
  const sq = ZSH[z.t] ? .5 : z.sd < .5 ? .25 : .75, ph = ((z.wob / 6.2832 * 8 | 0) % 8 + 8) % 8, hit = z.hitT > 0, gl = dark > .4 ? 1 : 0, dp = cv.width / innerWidth, key = z.t + z.shirt + sq + ph + gl + '|' + Math.round(s * dp);
  let c = zSpr.get(key);
  if (!c) { if (zSpr.size > 420) zSpr.clear(); const D = Math.ceil(s * 1.9 * dp); c = mkC(D, D); const g0 = g; g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(dp, 0, 0, dp, D / 2 - px * dp, D / 2 - py * dp); NOSH = true; g.globalAlpha = .55; g.drawImage(SPR('0,0,0', .5, .5), px - s * .5, py - s * .44, s, s * .88); g.globalAlpha = 1; try { _zRaw({ ...z, sd: sq, wob: ph / 8 * 6.2832, ang: 0, air: 0, elite: 0, rush: 0, stun: 0, burn: 0, hp: 1, max: 1, hitT: 0 }, 1); } finally { g = g0; NOSH = false; } c = bake(c); zSpr.set(key, c); }
  g.save(); g.translate(px, py); g.globalAlpha = alpha; let k = 1;
  if (z.air > 0) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, s * .2, s * .3, s * .2, 0, 0, 7); g.fill(); g.translate(0, -s * .55); k = 1.18; }
  g.rotate(z.ang); const D = c.width / dp * k; g.drawImage(c, -D / 2, -D / 2, D, D); if (hit) { g.globalCompositeOperation = 'lighter'; g.drawImage(c, -D / 2, -D / 2, D, D); g.drawImage(c, -D / 2, -D / 2, D, D); } g.restore();
  zOver(z, px, py, s); if (z.hp < z.max) bar(z.x, z.y - z.r - .28, .7, z.hp / z.max, '#ff4d5e');
};
// ───────── 느린 컴퓨터면 선명도를 알아서 낮춤 ─────────
const QL = [1.5, 1.25, 1, .8, .65]; let qi = 0, qE = 16.7, qT = 0, qPrev = 0, qBack = 0, qLock = false; try { qi = clamp(+(localStorage.getItem('nf-q') || 0) | 0, 0, 4); } catch (e) {}
const QS = () => Math.min(QL[qi], devicePixelRatio || 1);
function qTick(ms) {
  if (!running || menuPause || document.hidden || ms > 250) { qT = 0; return; } qE += (ms - qE) * .04; qT += ms; if (qLock || qT < 2500) return;
  if (qPrev) { if (qE > qPrev * .95) { qi = qBack; qLock = true; qSave(); } qPrev = 0; qT = 0; if (qLock) return; }
  if (qE > 21 && qi < 4) { qPrev = qE; qBack = qi; const q0 = QS(); do qi++; while (qi < 4 && QS() > q0 * .8); qSave(); qT = 0; }
}
function qSave() { try { localStorage.setItem('nf-q', qi); } catch (e) {} resize(); }
