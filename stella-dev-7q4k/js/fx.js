/* STELLA 파티클·노이즈 캔버스 */
(function () {
'use strict';
const TAU = Math.PI * 2, cv = document.getElementById('fx'), g = cv.getContext('2d');
let W = 0, H = 0, P = [], R = [], raf = 0, noiseUntil = 0, hole = null, last = 0;
function size() { const d = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', size); size();
const sprites = {};
function sprite(color) {
  if (sprites[color]) return sprites[color];
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, '#fff'); gr.addColorStop(.18, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return sprites[color] = c;
}
const pick = c => Array.isArray(c) ? c[Math.random() * c.length | 0] : c;
function add(p) { if (P.length < 900) P.push(p); wake(); }
function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
function loop(now) {
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  g.clearRect(0, 0, W, H);
  if (hole) drawHole(dt);
  g.globalCompositeOperation = 'lighter';
  P = P.filter(p => {
    p.t += dt; if (p.t >= p.life) return false;
    const k = p.t / p.life;
    if (p.kind === 'in') { const e = k * k; p.x = p.sx + (p.tx - p.sx) * e; p.y = p.sy + (p.ty - p.sy) * e; }
    else if (p.kind === 'spiral') { p.r *= Math.pow(p.dec, dt * 60); p.a += dt * (2 + 260 / (p.r + 30)); p.x = p.cx + Math.cos(p.a) * p.r; p.y = p.cy + Math.sin(p.a) * p.r * .7; if (p.r < 8) return false; }
    else { p.vx *= p.drag; p.vy = p.vy * p.drag + p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    const s = p.size * (p.kind === 'in' ? .5 + k : 1 - k * .7);
    g.globalAlpha = p.kind === 'in' ? Math.min(1, k * 3) : 1 - k * k;
    g.drawImage(sprite(p.color), p.x - s, p.y - s, s * 2, s * 2);
    return true;
  });
  R = R.filter(r => { r.t += dt; const k = r.t / r.life; if (k >= 1) return false; g.globalAlpha = 1 - k; g.strokeStyle = r.color; g.lineWidth = r.w * (1 - k) + 1; g.beginPath(); g.arc(r.x, r.y, r.max * (1 - Math.pow(1 - k, 3)), 0, TAU); g.stroke(); return true; });
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const noisy = now < noiseUntil;
  if (noisy) drawNoise();
  raf = (P.length || R.length || noisy || hole) ? requestAnimationFrame(loop) : 0;
  if (!raf) g.clearRect(0, 0, W, H);
}
let tile = null;
function drawNoise() {
  if (!tile) { tile = document.createElement('canvas'); tile.width = tile.height = 160; }
  const x = tile.getContext('2d'), im = x.createImageData(160, 160), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255 | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 70; }
  x.putImageData(im, 0, 0);
  g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) { g.fillStyle = ['rgba(255,0,80,.3)', 'rgba(0,255,230,.25)', 'rgba(0,0,0,.6)'][i % 3]; g.fillRect((Math.random() - .5) * 60, Math.random() * H, W, 2 + Math.random() * 26); }
}
function drawHole(dt) {
  hole.t += dt;
  const k = Math.min(1, hole.t / hole.dur), e = 1 - Math.pow(1 - k, 2), end = k > .88 ? Math.max(0, 1 - (k - .88) / .12) : 1;
  const r = Math.min(W, H) * .2 * e * end, x = hole.x, y = hole.y;
  g.save(); g.translate(x, y); g.rotate(-.3); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const rr = r * (1.15 + i * .075), a = hole.t * (7 - i * .2) + i * 1.7;
    g.strokeStyle = i < 5 ? 'rgba(255,240,210,.8)' : i < 14 ? 'rgba(255,140,60,.55)' : 'rgba(190,60,255,.45)';
    g.lineWidth = 2 + (i % 4); g.beginPath(); g.ellipse(0, 0, rr, rr * .38, 0, a, a + 2.6); g.stroke();
  }
  g.restore();
  g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,225,180,.95)'; g.lineWidth = 3; g.stroke();
  if (k < .8) for (let i = 0; i < 6; i++) add({ kind: 'spiral', cx: x, cy: y, a: Math.random() * TAU, r: Math.max(W, H) * (.3 + Math.random() * .35), dec: .965, x: -99, y: -99, size: 3 + Math.random() * 7, color: pick(['#ff3a6a', '#ffb257', '#9a5aff', '#ffffff']), t: 0, life: 1.8 });
  if (k >= 1) hole = null;
}
window.FX = {
  /* 한 점으로 모여드는 입자 */
  converge(x, y, color, n) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = 130 + Math.random() * 190; add({ kind: 'in', sx: x + Math.cos(a) * d, sy: y + Math.sin(a) * d, tx: x, ty: y, x: -99, y: -99, size: 3 + Math.random() * 6, color: pick(color), t: 0, life: .35 + Math.random() * .4 }); } },
  burst(x, y, color, n, speed) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (speed || 420) * (.15 + Math.random()); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: .965, grav: 220, size: 3 + Math.random() * 9, color: pick(color), t: 0, life: .5 + Math.random() * 1.1 }); } },
  rise(color, n) { for (let i = 0; i < n; i++) add({ x: W * .5 + (Math.random() - .5) * W * .5, y: H * (.7 + Math.random() * .4), vx: (Math.random() - .5) * 30, vy: -(120 + Math.random() * 380), drag: .995, grav: 0, size: 2 + Math.random() * 7, color: pick(color), t: 0, life: 1 + Math.random() * 1.6 }); },
  ring(x, y, color, max, w) { R.push({ x, y, color, max: max || Math.max(W, H) * .7, w: w || 16, t: 0, life: .9 }); wake(); },
  noise(ms) { noiseUntil = performance.now() + ms; wake(); },
  hole(x, y, ms) { hole = { x, y, t: 0, dur: ms / 1000 }; wake(); },
  clear() { P = []; R = []; noiseUntil = 0; hole = null; wake(); }
};
})();
