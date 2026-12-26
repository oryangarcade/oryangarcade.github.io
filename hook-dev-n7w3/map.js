// 미니맵(시점 방향이 위)과 큰 지도(북쪽이 위). 같은 그리기 함수를 쓴다.
import { P as G, block, LAND, RAIL } from './city.js';
import { AREA, STREAM, hgt } from './seoul.js';
import { SITE } from './lmk.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const ICON = { main: '#c9ff2e', goal: '#ffd23e', side: '#58b8ff', foe: '#ff4a36', way: '#ffffff', zone: '#ffb42e' };
const GLYPH = { fight: 'M-4 -4L4 4M4 -4L-4 4', chase: 'M-5 2L-4 -2L4 -2L5 2ZM-3 4L-3 4M3 4L3 4', drones: 'M-5 -3L5 3M5 -3L-5 3M0 -1L0 1', rush: 'M0 -5L0 1L4 3' };
const paths = {}; for (const k in GLYPH) paths[k] = new Path2D(GLYPH[k]);

const HC = new Map(), hills = (i, j) => { const k = i + ',' + j; let L = HC.get(k); if (L) return L; L = []; const n = 6, q = G / n; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const x = i * G + a * q, z = j * G + b * q, h = hgt(x + q / 2, z + q / 2), l = clamp((hgt(x + q, z) - hgt(x, z + q)) / q * .5, -.5, .5), k2 = .55 + h / 260 + l * .5; L.push([x, z, `rgb(${34 * k2 | 0},${74 * k2 | 0},${48 * k2 | 0})`]); } HC.set(k, L); return L; }; // 산 색은 한 번만 계산한다
export function drawMap(cv, o) { // o: x,z,y,yaw,range,round,icons[],player
  const dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (!W) return; if (cv.width !== Math.round(W * dpr)) { cv.width = W * dpr; cv.height = H * dpr; }
  const c = cv.getContext('2d'), s = (Math.min(W, H) / 2) / o.range, sn = Math.sin(o.yaw), cs = Math.cos(o.yaw), S = Math.min(W, H) / 2;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.save(); if (o.round) { c.beginPath(); c.arc(W / 2, H / 2, S - 2, 0, 7); c.clip(); }
  c.fillStyle = '#0b111b'; c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, H / 2);
  // 화면 x = 오른쪽(-cos,sin), 화면 y = -앞(sin,cos)
  c.transform(-cs * s, -sn * s, sn * s, -cs * s, 0, 0); c.translate(-o.x, -o.z);
  const R = o.range * (o.round ? 1.05 : Math.max(W, H) / Math.min(W, H) * 1.05) * (o.yaw ? 1.1 : 1), a0 = Math.floor((o.x - R) / G), a1 = Math.floor((o.x + R) / G), b0 = Math.floor((o.z - R) / G), b1 = Math.floor((o.z + R) / G);
  c.fillStyle = '#1d2735'; for (let i = a0; i <= a1 + 1; i++) c.fillRect(i * G - 8, o.z - R, 16, R * 2); for (let j = b0; j <= b1 + 1; j++) c.fillRect(o.x - R, j * G - 8, R * 2, 16);
  const ZC = [0, '#1f4a2c', '#4d4636', '#4a3a2b', '#4b4230', '#12405c', 0, '#1b3a26', '#4d4030', '#4d4636', '#3a1410']; for (let i = a0; i <= a1; i++) for (let j = b0; j <= b1; j++) { const t = block(i, j).type; if (ZC[t]) { c.fillStyle = ZC[t]; if (t === 5 || t === 7 || t === 8) { const w = i % 3 === 1 || i % 3 === -2 ? 8 : 0, e = (i + 1) % 3 === 1 || (i + 1) % 3 === -2 ? 8 : 0; if (t === 5) c.fillRect(i * G + w, j * G, G - w - e + .5, G + .5); else if (t === 7) for (const [x, z, f] of hills(i, j)) { c.fillStyle = f; c.fillRect(x, z, G / 6 + .6, G / 6 + .6); } else c.fillRect(i * G, j * G, G + .5, G + .5); } else c.fillRect(i * G + 10, j * G + 10, G - 20, G - 20); } }
  c.fillStyle = '#1d5a78'; c.fillRect(STREAM.a * G + 12, STREAM.z - 5, (STREAM.b - STREAM.a + 1) * G - 24, 10); for (const q of SITE) { if (Math.abs(q.x - o.x) > R + 90 || Math.abs(q.z - o.z) > R + 90 || q.k === 'chg') continue; c.fillStyle = '#c9a25a'; for (const b of q.s) if (b[4] > 3) c.fillRect(b[0], b[2], b[3] - b[0], b[5] - b[2]); }
  c.fillStyle = '#7d8794'; for (let z = Math.floor((o.z - R) / 6) * 6; z < o.z + R; z += 6) c.fillRect(RAIL * G - 3.4, z, 6.8, 3.4);
  for (let i = a0; i <= a1; i++) for (let j = b0; j <= b1; j++) for (const b of block(i, j).boxes) { if (b.kind) continue; const h = clamp(b.y1 / 150, 0, 1), up = o.round && b.y1 > o.y + 2; c.fillStyle = i === LAND.bx && j === LAND.bz ? '#8a4a22' : up ? `rgb(${70 + h * 60 | 0},${88 + h * 60 | 0},${114 + h * 62 | 0})` : `rgb(${38 + h * 34 | 0},${50 + h * 40 | 0},${70 + h * 48 | 0})`; c.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); }
  for (const z of o.zones || []) { c.beginPath(); c.arc(z.x, z.z, z.r, 0, 7); c.fillStyle = z.on ? 'rgba(255,180,46,.26)' : 'rgba(160,190,220,.07)'; c.fill(); c.lineWidth = 3 / s; c.strokeStyle = z.on ? '#ffb42e' : 'rgba(200,215,230,.55)'; c.setLineDash(z.on ? [] : [8 / s, 8 / s]); c.stroke(); c.setLineDash([]); }
  if (o.route && o.route.length) { c.strokeStyle = '#c9ff2e'; c.globalAlpha = .55; c.lineWidth = 3 / s; c.setLineDash([9 / s, 7 / s]); c.beginPath(); c.moveTo(o.px, o.pz); c.lineTo(o.route[0].x, o.route[0].z); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
  c.restore();
  const to = (x, z) => { const dx = x - o.x, dz = z - o.z; return [W / 2 + (-dx * cs + dz * sn) * s, H / 2 - (dx * sn + dz * cs) * s]; };
  for (const q of o.icons) {
    let [X, Y] = to(q.x, q.z), dx = X - W / 2, dy = Y - H / 2, l = Math.hypot(dx, dy), off = false; const lim = S - 11; if (o.round && l > lim) { if (q.k === 'foe') continue; X = W / 2 + dx / l * lim; Y = H / 2 + dy / l * lim; off = true; }
    c.save(); c.translate(X, Y); const col = ICON[q.k] || '#fff';
    if (q.k === 'foe') { c.fillStyle = col; c.beginPath(); c.arc(0, 0, q.big ? 5.5 : 3.6, 0, 7); c.fill(); }
    else { const r = (o.round ? 7.5 : 11) * (off ? .82 : 1); c.fillStyle = col; c.strokeStyle = '#0b111b'; c.lineWidth = 2; c.beginPath(); if (q.k === 'side') c.arc(0, 0, r, 0, 7); else { c.moveTo(0, -r * 1.2); c.lineTo(r * 1.2, 0); c.lineTo(0, r * 1.2); c.lineTo(-r * 1.2, 0); c.closePath(); } c.fill(); c.stroke();
      if (q.k === 'side' && paths[q.g]) { c.strokeStyle = '#06121d'; c.lineWidth = 1.8; c.lineCap = c.lineJoin = 'round'; c.scale(r / 8, r / 8); c.stroke(paths[q.g]); } if (o.round && q.y !== undefined && !off && Math.abs(q.y - o.y) > 9) { c.fillStyle = '#fff'; const u = q.y > o.y ? -1 : 1; c.beginPath(); c.moveTo(-3.5, u * 12); c.lineTo(3.5, u * 12); c.lineTo(0, u * 17); c.fill(); }
      if (!o.round && q.t) { c.setTransform(dpr, 0, 0, dpr, X * dpr, Y * dpr); c.font = '700 15px "Noto Sans KR",sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#0b111b'; c.strokeText(q.t, 0, -20); c.fillStyle = '#fff'; c.fillText(q.t, 0, -20); } }
    c.restore();
  }
  if (!o.round) { c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(8,13,22,.85)'; for (const [n, x, z] of [...AREA, ['새벽 첨탑', LAND.bx * G + G / 2, LAND.bz * G + G / 2]]) { const [X, Y] = to(x, z); if (X < 30 || X > W - 30 || Y < 14 || Y > H - 14) continue; c.font = '700 14px "Noto Sans KR",sans-serif'; c.strokeText(n, X, Y); c.fillStyle = n === '새벽 첨탑' ? '#ffc48f' : '#e9eef6'; c.fillText(n, X, Y); } }
  { const [X, Y] = to(o.px, o.pz); c.save(); c.translate(X, Y); c.rotate(o.yaw - o.look); if (o.round) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 44); g.addColorStop(0, 'rgba(255,255,255,.26)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 44, -Math.PI / 2 - .55, -Math.PI / 2 + .55); c.fill(); } c.rotate(o.look - o.face); const z = o.round ? 1 : 1.35; c.scale(z, z); c.fillStyle = '#fff'; c.strokeStyle = '#0b111b'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -9); c.lineTo(6.5, 7); c.lineTo(0, 3.6); c.lineTo(-6.5, 7); c.closePath(); c.fill(); c.stroke(); c.restore(); }
  c.restore(); if (o.round) { c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = 2; c.beginPath(); c.arc(W / 2, H / 2, S - 2, 0, 7); c.stroke(); const [nx, ny] = [W / 2 + sn * (S - 2), H / 2 - cs * (S - 2)]; c.fillStyle = '#0b111b'; c.beginPath(); c.arc(nx, ny, 8.5, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '700 12px "Noto Sans KR",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('북', nx, ny + .5); }
  return { inv: (X, Y) => { const u = (X - W / 2) / s, v = -(Y - H / 2) / s; return [o.x - u * cs + v * sn, o.z + u * sn + v * cs]; } };
}
