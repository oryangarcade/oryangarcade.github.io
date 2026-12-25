/* STELLA 임시 별자리 아트: 그림 파일(cards/id.webp)이 없을 때 코드로 그림 */
(function () {
'use strict';
const TAU = Math.PI * 2;
/* 12궁 별자리 모양 (0~1 좌표) + 이어지는 선 */
const SIGNS = {
  ari: [[.12,.55,.48,.38,.72,.42,.86,.56], [0,1,1,2,2,3]],
  tau: [[.1,.15,.34,.42,.48,.58,.62,.66,.86,.82,.56,.46,.82,.2], [0,1,1,2,2,3,3,4,2,5,5,6]],
  gem: [[.22,.14,.3,.38,.34,.62,.24,.86,.66,.1,.68,.36,.74,.6,.8,.84], [0,1,1,2,2,3,4,5,5,6,6,7,1,5]],
  cnc: [[.48,.12,.5,.42,.54,.58,.22,.86,.82,.8], [0,1,1,2,2,3,2,4]],
  leo: [[.78,.14,.66,.1,.56,.24,.62,.42,.76,.5,.34,.46,.1,.72,.36,.68], [0,1,1,2,2,3,3,4,3,5,5,6,6,7,7,4]],
  vir: [[.14,.2,.34,.34,.5,.4,.56,.6,.46,.82,.72,.34,.88,.14,.8,.66], [0,1,1,2,2,3,3,4,2,5,5,6,3,7]],
  lib: [[.5,.12,.22,.4,.78,.36,.3,.78,.7,.82], [0,1,0,2,1,2,1,3,2,4]],
  sco: [[.88,.12,.9,.28,.82,.42,.7,.3,.56,.42,.48,.58,.44,.76,.3,.86,.14,.8,.12,.64,.22,.58], [0,1,1,2,3,1,3,4,4,5,5,6,6,7,7,8,8,9,9,10]],
  sgr: [[.18,.62,.34,.46,.52,.52,.5,.74,.32,.78,.66,.36,.82,.5,.7,.66,.54,.2], [0,1,1,2,2,3,3,4,4,0,2,5,5,6,6,7,7,2,5,8]],
  cap: [[.1,.22,.3,.3,.56,.36,.9,.3,.66,.62,.48,.82,.36,.66], [0,1,1,2,2,3,3,4,4,5,5,6,6,0]],
  aqr: [[.1,.2,.3,.34,.48,.24,.6,.38,.56,.58,.72,.7,.66,.88,.88,.5], [0,1,1,2,2,3,3,4,4,5,5,6,3,7]],
  psc: [[.12,.12,.24,.2,.18,.32,.34,.5,.5,.72,.62,.84,.68,.66,.82,.6,.92,.64,.86,.76], [0,1,1,2,2,0,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,7]],
  /* 2탄: 신화 속 별자리 */
  ori: [[.22,.18,.76,.22,.4,.5,.5,.48,.6,.46,.3,.86,.8,.82,.5,.06], [0,7,7,1,0,2,1,4,2,3,3,4,2,5,4,6]],
  uma: [[.06,.2,.24,.25,.38,.31,.52,.4,.78,.36,.84,.58,.56,.62], [0,1,1,2,2,3,3,4,4,5,5,6,6,3]],
  umi: [[.1,.12,.28,.22,.42,.34,.54,.46,.8,.44,.84,.66,.58,.68], [0,1,1,2,2,3,3,4,4,5,5,6,6,3]],
  dra: [[.7,.1,.84,.15,.82,.28,.68,.26,.55,.36,.4,.3,.27,.42,.33,.58,.5,.66,.63,.79,.46,.9,.24,.86], [0,1,1,2,2,3,3,0,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11]],
  her: [[.4,.36,.6,.33,.63,.54,.42,.56,.24,.14,.78,.12,.24,.84,.82,.8,.12,.56], [0,1,1,2,2,3,3,0,0,4,1,5,3,6,2,7,3,8]],
  cas: [[.08,.36,.3,.64,.5,.42,.7,.68,.92,.32], [0,1,1,2,2,3,3,4]],
  cep: [[.3,.78,.7,.78,.76,.42,.5,.14,.24,.44], [0,1,1,2,2,3,3,4,4,0,4,2]],
  and: [[.1,.18,.3,.34,.5,.5,.72,.62,.9,.82,.46,.27,.58,.12], [0,1,1,2,2,3,3,4,1,5,5,6]],
  per: [[.5,.08,.45,.3,.56,.46,.4,.62,.3,.86,.72,.6,.84,.86,.22,.36], [0,1,1,2,2,3,3,4,2,5,5,6,1,7]],
  peg: [[.3,.3,.66,.3,.66,.62,.3,.62,.14,.76,.05,.9,.82,.2,.92,.08], [0,1,1,2,2,3,3,0,3,4,4,5,1,6,6,7]],
  cyg: [[.5,.08,.5,.42,.5,.66,.5,.92,.12,.3,.88,.54,.3,.37,.7,.47], [0,1,1,2,2,3,4,6,6,1,1,7,7,5]],
  lyr: [[.5,.1,.38,.36,.62,.34,.68,.78,.44,.8], [0,1,0,2,1,2,1,4,2,3,3,4]],
  /* 3탄: 사계절 밤하늘 */
  cma: [[.36,.2,.5,.12,.44,.36,.3,.5,.48,.62,.7,.6,.84,.86,.36,.88], [0,1,1,2,0,2,2,3,2,4,4,5,5,6,4,7]],
  cmi: [[.3,.4,.74,.58], [0,1]],
  aur: [[.5,.1,.82,.32,.74,.72,.3,.76,.18,.36], [0,1,1,2,2,3,3,4,4,0]],
  boo: [[.5,.88,.32,.6,.38,.34,.5,.1,.64,.32,.7,.58], [0,1,1,2,2,3,3,4,4,5,5,0]],
  crb: [[.1,.4,.22,.62,.38,.74,.56,.76,.74,.66,.88,.44], [0,1,1,2,2,3,3,4,4,5]],
  hya: [[.06,.2,.14,.12,.22,.2,.14,.28,.3,.42,.44,.5,.56,.46,.66,.6,.8,.66,.94,.8], [0,1,1,2,2,3,3,0,2,4,4,5,5,6,6,7,7,8,8,9]],
  crv: [[.2,.3,.72,.24,.8,.7,.3,.76,.08,.18], [0,1,1,2,2,3,3,0,0,4]],
  cet: [[.1,.3,.24,.16,.34,.3,.24,.42,.46,.52,.66,.46,.86,.6,.78,.8,.56,.78], [0,1,1,2,2,3,3,0,2,4,4,5,5,6,6,7,7,8,8,4]],
  del: [[.3,.4,.48,.32,.56,.46,.38,.52,.62,.8], [0,1,1,2,2,3,3,0,2,4]],
  sge: [[.08,.6,.36,.52,.62,.44,.9,.3,.56,.3], [0,1,1,2,2,3,2,4]],
  psa: [[.12,.4,.3,.3,.52,.34,.72,.48,.84,.66,.56,.7,.3,.6], [0,1,1,2,2,3,3,4,4,5,5,6,6,0]],
  cru: [[.5,.08,.5,.9,.18,.46,.8,.52,.62,.62], [0,1,2,3]]
};
const PAL = {
  common: ['#0d1226', '#27365e', '#aab8d8'], rare: ['#06132e', '#0b4a8f', '#6cc4ff'],
  epic: ['#14072c', '#53209a', '#d08bff'], legend: ['#1e0d04', '#8a4a06', '#ffd257'],
  mystic: ['#0c0524', '#7a1a78', '#72ffe6'], divine: ['#2a1604', '#b07a1c', '#fff6c8'],
  final: ['#000000', '#1a0420', '#ff3a6a']
};
function seeded(str) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h |= 0; h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const alpha = (hex, a) => { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; };
function glow(g, x, y, r, color, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, alpha(color, a)); gr.addColorStop(1, alpha(color, 0));
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}
function star4(g, x, y, r, color) {
  glow(g, x, y, r * 3, color, .55);
  g.fillStyle = '#fff'; g.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8 - TAU / 4, q = i % 2 ? r * .22 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.closePath(); g.fill();
}
function constellation(g, sign, x, y, w, h, color, lw, rnd) {
  const s = SIGNS[sign] || SIGNS.ari, P = s[0], L = s[1];
  const pt = i => [x + P[i * 2] * w, y + P[i * 2 + 1] * h];
  g.save(); g.strokeStyle = alpha(color, .85); g.lineWidth = lw; g.shadowColor = color; g.shadowBlur = lw * 6;
  for (let i = 0; i < L.length; i += 2) { const a = pt(L[i]), b = pt(L[i + 1]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  g.restore();
  for (let i = 0; i < P.length / 2; i++) { const p = pt(i); star4(g, p[0], p[1], lw * (3 + rnd() * 4), color); }
}
function space(g, W, H, pal, rnd, density) {
  const bg = g.createLinearGradient(0, 0, W * .4, H);
  bg.addColorStop(0, pal[0]); bg.addColorStop(.55, pal[1]); bg.addColorStop(1, pal[0]);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) glow(g, rnd() * W, rnd() * H, W * (.12 + rnd() * .35), i % 3 ? pal[1] : pal[2], .07 + rnd() * .1);
  for (let i = 0; i < density; i++) { g.fillStyle = 'rgba(255,255,255,' + (.15 + rnd() * .7) + ')'; const r = rnd() < .96 ? rnd() * W * .0035 : W * .007; g.beginPath(); g.arc(rnd() * W, rnd() * H, r, 0, TAU); g.fill(); }
  g.globalCompositeOperation = 'source-over';
}
function rays(g, cx, cy, n, len, color, a, rot) {
  g.save(); g.translate(cx, cy); g.rotate(rot || 0); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    g.rotate(TAU / n); const gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, alpha(color, a)); gr.addColorStop(1, alpha(color, 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(len, -len * .06); g.lineTo(len, len * .06); g.fill();
  }
  g.restore();
}
function ring(g, x, y, rx, ry, rot, color, lw, from, to) {
  g.strokeStyle = color; g.lineWidth = lw; g.beginPath(); g.ellipse(x, y, rx, ry, rot, from || 0, to == null ? TAU : to); g.stroke();
}

/* 등급별 중심 그림 */
const EMBLEM = {
  common(g, W, H, pal, rnd, c) { // 별 조각 (결정)
    const cx = W / 2, cy = H * .4, R = W * .2;
    glow(g, cx, cy, R * 2.2, pal[2], .35);
    const n = 5 + (rnd() * 3 | 0), V = [];
    for (let i = 0; i < n; i++) { const a = i * TAU / n + rnd() * .5, r = R * (.55 + rnd() * .6); V.push([cx + Math.cos(a) * r * .8, cy + Math.sin(a) * r * 1.15]); }
    const tip = [cx + (rnd() - .5) * R * .4, cy + (rnd() - .5) * R * .4];
    for (let i = 0; i < n; i++) { const a = V[i], b = V[(i + 1) % n]; g.fillStyle = alpha(i % 2 ? pal[2] : '#ffffff', .18 + rnd() * .5); g.beginPath(); g.moveTo(tip[0], tip[1]); g.lineTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = W * .003; g.stroke(); }
    star4(g, tip[0], tip[1], W * .07, pal[2]);
    constellation(g, c.sign, W * .62, H * .1, W * .28, H * .14, pal[2], W * .0025, rnd);
  },
  rare(g, W, H, pal, rnd, c) {
    glow(g, W / 2, H * .42, W * .55, pal[2], .28);
    ring(g, W / 2, H * .42, W * .38, W * .38, 0, alpha(pal[2], .35), W * .004);
    ring(g, W / 2, H * .42, W * .34, W * .34, 0, alpha(pal[2], .2), W * .012);
    constellation(g, c.sign, W * .18, H * .19, W * .64, H * .46, pal[2], W * .006, rnd);
  },
  epic(g, W, H, pal, rnd, c) {
    const cx = W / 2, cy = H * .41;
    rays(g, cx, cy, 14, W * .75, pal[2], .22, rnd());
    g.save(); g.translate(cx, cy);
    for (let k = 0; k < 2; k++) { g.rotate(TAU / 16 * (k + 1)); g.strokeStyle = alpha(pal[2], .55 - k * .2); g.lineWidth = W * .005; g.strokeRect(-W * .25, -W * .25, W * .5, W * .5); }
    g.restore();
    ring(g, cx, cy, W * .36, W * .36, 0, alpha('#ffffff', .35), W * .004);
    constellation(g, c.sign, W * .22, H * .23, W * .56, H * .37, pal[2], W * .007, rnd);
  },
  legend(g, W, H, pal, rnd, c) {
    const cx = W / 2, cy = H * .4, R = W * .24;
    const STAR = { betelgeuse: ['#ffd8a8', '#c8320c'], polaris: ['#fffbea', '#d8a83a'], vega: ['#f2f8ff', '#4a7ae8'], deneb: ['#f6f2ff', '#8a64ee'], algol: ['#e2ffe4', '#2e9a5a'], thuban: ['#f0fff6', '#3aa89a'], sirius: ['#ffffff', '#5aa8ff'], procyon: ['#fffde8', '#e0c050'], capella: ['#fff4c8', '#e0a020'], arcturus: ['#ffe0b8', '#e06a1a'], fomalhaut: ['#f0fbff', '#3ad8c8'], alphard: ['#ffe6d0', '#c8502a'] }[c.kind];
    if (STAR) {
      rays(g, cx, cy, 28, W * .9, STAR[1], .28, rnd()); rays(g, cx, cy, 8, W * .95, '#ffffff', .35, rnd());
      glow(g, cx, cy, R * 3, STAR[1], .55); glow(g, cx, cy, R * 1.8, STAR[0], .7);
      const sg = g.createRadialGradient(cx, cy, 0, cx, cy, R * .95); sg.addColorStop(0, '#ffffff'); sg.addColorStop(.45, STAR[0]); sg.addColorStop(1, STAR[1]);
      g.fillStyle = sg; g.beginPath(); g.arc(cx, cy, R * .95, 0, TAU); g.fill();
      g.save(); g.beginPath(); g.arc(cx, cy, R * .95, 0, TAU); g.clip(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 40; i++) glow(g, cx + (rnd() - .5) * R * 1.6, cy + (rnd() - .5) * R * 1.6, R * (.1 + rnd() * .25), '#ffffff', .12);
      g.restore();
      for (let i = 0; i < 3; i++) ring(g, cx, cy, R * (1.25 + i * .22), R * (1.25 + i * .22), 0, alpha(STAR[0], .45 - i * .12), W * .003, rnd() * TAU, rnd() * TAU + 4);
      star4(g, cx, cy, W * .16, '#ffffff');
      if (c.kind === 'algol') { g.globalAlpha = .55; g.fillStyle = '#0a1a10'; g.beginPath(); g.arc(cx + R * .55, cy - R * .1, R * .45, 0, TAU); g.fill(); g.globalAlpha = 1; }
      constellation(g, c.sign, W * .08, H * .09, W * .24, H * .13, pal[2], W * .0025, rnd);
      return;
    }
    const col = { mercury: ['#e8e2d4', '#8d867a'], venus: ['#ffe2b0', '#d9787a'], mars: ['#ff9a6a', '#8c1f14'], jupiter: ['#f6d3a0', '#9a5a2c'], saturn: ['#f3e0a8', '#8a6a2a'], uranus: ['#c8fff6', '#2a8fa8'] }[c.kind] || ['#ffd257', '#8a4a06'];
    rays(g, cx, cy, 20, W * .8, pal[2], .2, rnd());
    glow(g, cx, cy, R * 2.3, col[0], .5);
    const hasRing = c.kind === 'saturn' || c.kind === 'uranus', tilt = c.kind === 'uranus' ? 1.25 : -.34;
    const belt = (a, b) => { for (let i = 0; i < 4; i++) ring(g, cx, cy, R * (1.45 + i * .14), R * (.42 + i * .04), tilt, alpha(col[0], .75 - i * .14), W * .011, a, b); };
    if (hasRing) belt(Math.PI, TAU);
    const gr = g.createRadialGradient(cx - R * .4, cy - R * .45, R * .1, cx, cy, R);
    gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip();
    for (let i = 0; i < 9; i++) { g.fillStyle = alpha(i % 2 ? '#ffffff' : '#3a1a06', .07 + rnd() * .12); g.beginPath(); g.ellipse(cx + (rnd() - .5) * R, cy - R + i * R * .25, R * 1.3, R * (.04 + rnd() * .08), -.1, 0, TAU); g.fill(); }
    const sh = g.createRadialGradient(cx - R * .5, cy - R * .5, R * .6, cx, cy, R * 1.5); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,10,.8)'); g.fillStyle = sh; g.fillRect(cx - R, cy - R, R * 2, R * 2);
    g.restore();
    if (hasRing) belt(0, Math.PI);
    else { ring(g, cx, cy, R * 1.55, R * .5, -.4, alpha(pal[2], .5), W * .004); star4(g, cx + R * 1.35, cy - R * .65, W * .03, pal[2]); }
    constellation(g, c.sign, W * .08, H * .09, W * .24, H * .13, pal[2], W * .0025, rnd);
  },
  mystic(g, W, H, pal, rnd, c) {
    const cx = W / 2, cy = H * .42;
    const cols = { orion: ['#ff6ad5', '#6ad8ff', '#b56aff'], rose: ['#ff3a7a', '#ff9ac0', '#8a2aff'], eagle: ['#3affc8', '#ffd36a', '#2a7aff'], andromeda: ['#ffe2f4', '#a8c8ff', '#ffd9a0'], horsehead: ['#ff4a2a', '#ff9a6a', '#ff2a7a'], ringneb: ['#4affd8', '#ff8a4a', '#8a6aff'], aurora: ['#5affa0', '#3ad8ff', '#c86aff'], meteor: ['#ffffff', '#ffd36a', '#8ac8ff'], milkyway: ['#ffe8c8', '#a8b8ff', '#ff9ad8'] }[c.kind] || ['#ff6ad5', '#6ad8ff', '#b56aff'];
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 520; i++) {
      const t = rnd();
      if (c.kind === 'aurora') { const x = rnd(), y = .12 + rnd() * .5; const wv = Math.sin(x * 9 + y * 3) * .08; glow(g, W * x, H * (y * .7 + .12 + wv), W * (.02 + rnd() * .05), cols[(x * 3 | 0) % 3], .1); continue; }
      if (c.kind === 'meteor') { if (i % 13) continue; const x0 = rnd() * W * 1.1, y0 = rnd() * H * .6, L = W * (.1 + rnd() * .3), gr = g.createLinearGradient(x0, y0, x0 - L, y0 - L * .6); gr.addColorStop(0, alpha(cols[i % 3], .9)); gr.addColorStop(1, alpha(cols[i % 3], 0)); g.strokeStyle = gr; g.lineWidth = W * (.004 + rnd() * .006); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 - L, y0 - L * .6); g.stroke(); glow(g, x0, y0, W * .02, '#ffffff', .7); continue; }
      if (c.kind === 'milkyway') { const u = rnd(), v = (rnd() + rnd() + rnd() - 1.5) * .18; g.save(); g.translate(cx, cy); g.rotate(-.7); glow(g, (u - .5) * W * 1.5, v * W, W * (.015 + rnd() * .05), cols[i % 3], .1); g.restore(); continue; }
      if (c.kind === 'ringneb') { const a = rnd() * TAU, r = W * (.2 + (rnd() - .5) * (i % 3 === 1 ? .22 : .1)); glow(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r * .86, W * (.02 + rnd() * .05), cols[i % 3], .1); continue; }
      const a = t * TAU * 2.6 + (i % 3) * TAU / 3, r = W * (.03 + t * .44) * (.75 + rnd() * .5);
      const fl = c.kind === 'eagle' ? 1.2 : c.kind === 'andromeda' ? .34 : .82;
      if (c.kind === 'andromeda') { g.save(); g.translate(cx, cy); g.rotate(-.5); glow(g, Math.cos(a) * r * 1.15, Math.sin(a) * r * fl, W * (.015 + rnd() * .06) * (1.1 - t * .5), cols[i % 3], .1); g.restore(); continue; }
      glow(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r * fl, W * (.015 + rnd() * .075) * (1.1 - t * .5), cols[i % 3], .09);
    }
    if (c.kind === 'andromeda') { glow(g, cx, cy, W * .12, '#ffffff', .8); glow(g, cx, cy, W * .22, '#ffe8c0', .5); }
    if (c.kind === 'horsehead') {
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(8,2,10,.92)'; g.beginPath();
      const hx = cx, hy = cy + W * .1, k = W * .0042;
      g.moveTo(hx - 30 * k, hy + 60 * k); g.bezierCurveTo(hx - 34 * k, hy + 10 * k, hx - 22 * k, hy - 30 * k, hx - 4 * k, hy - 46 * k); g.lineTo(hx + 2 * k, hy - 62 * k); g.lineTo(hx + 10 * k, hy - 48 * k);
      g.bezierCurveTo(hx + 30 * k, hy - 40 * k, hx + 42 * k, hy - 22 * k, hx + 48 * k, hy - 4 * k); g.bezierCurveTo(hx + 52 * k, hy + 8 * k, hx + 40 * k, hy + 14 * k, hx + 26 * k, hy + 6 * k);
      g.bezierCurveTo(hx + 18 * k, hy + 24 * k, hx + 22 * k, hy + 44 * k, hx + 30 * k, hy + 60 * k); g.closePath(); g.fill();
      g.globalCompositeOperation = 'lighter';
    }
    g.globalCompositeOperation = 'source-over';
    // 정령: 날개 + 핵
    g.save(); g.translate(cx, cy); g.shadowColor = '#fff'; g.shadowBlur = W * .03;
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { g.strokeStyle = alpha('#ffffff', .75 - i * .16); g.lineWidth = W * .007; g.beginPath(); g.moveTo(0, i * W * .025); g.bezierCurveTo(s * W * .14, -W * (.2 - i * .04), s * W * (.3 - i * .025), -W * (.2 - i * .07), s * W * (.37 - i * .05), -W * (.04 - i * .08)); g.stroke(); }
    g.restore();
    star4(g, cx, cy, W * .12, cols[1]);
    constellation(g, c.sign, W * .65, H * .09, W * .26, H * .14, pal[2], W * .0025, rnd);
  },
  divine(g, W, H, pal, rnd, c) {
    const cx = W / 2, cy = H * .39, R = W * .19;
    const moon = c.kind === 'moon' || c.kind === 'nyx', col = c.kind === 'nyx' ? '#d2b8ff' : c.kind === 'zeus' ? '#a8dcff' : c.kind === 'spring' ? '#ffb8e0' : c.kind === 'eos' ? '#ffb08a' : moon ? '#dfe8ff' : '#ffd25a';
    rays(g, cx, cy, moon ? 12 : 26, W, col, moon ? .2 : .38, .1);
    glow(g, cx, cy, W * .55, col, .65);
    for (let i = 0; i < 3; i++) ring(g, cx, cy, R * (1.45 + i * .28), R * (1.45 + i * .28), 0, alpha('#ffffff', .6 - i * .17), W * .004);
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; star4(g, cx + Math.cos(a) * R * 1.73, cy + Math.sin(a) * R * 1.73, W * .018, col); }
    if (moon) {
      const m = document.createElement('canvas'); m.width = m.height = Math.ceil(R * 3); const x = m.getContext('2d'), o = R * 1.5;
      x.fillStyle = c.kind === 'nyx' ? '#efe4ff' : '#f4f7ff'; x.shadowColor = c.kind === 'nyx' ? '#9a6aff' : '#b8c8ff'; x.shadowBlur = R * .4; x.beginPath(); x.arc(o, o, R * 1.1, 0, TAU); x.fill();
      x.shadowBlur = 0; x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(o + R * .55, o - R * .3, R * .98, 0, TAU); x.fill();
      g.drawImage(m, cx - o, cy - o);
    } else {
      const zeus = c.kind === 'zeus', gr = g.createRadialGradient(cx, cy, 0, cx, cy, R); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.6, zeus ? '#c8ecff' : c.kind === 'spring' ? '#ffe0f0' : c.kind === 'eos' ? '#ffe0c8' : '#fff0a8'); gr.addColorStop(1, zeus ? '#3a8aff' : c.kind === 'spring' ? '#ff6ab0' : c.kind === 'eos' ? '#ff6a4a' : '#ff9a1a');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
      if (zeus) { g.save(); g.strokeStyle = '#ffffff'; g.shadowColor = '#7ac8ff'; g.shadowBlur = W * .04; g.lineJoin = 'miter';
        for (const [sx, sy, dx, dy] of [[-.15, -1.6, .5, 1], [.9, -1.2, -.4, 1], [-1.3, .2, 1, .3]]) { let x0 = cx + sx * R, y0 = cy + sy * R; g.lineWidth = W * .012; g.beginPath(); g.moveTo(x0, y0); for (let i = 0; i < 4; i++) { x0 += (dx * .35 + (i % 2 ? .25 : -.25)) * R; y0 += dy * .38 * R; g.lineTo(x0, y0); } g.stroke(); }
        g.restore(); }
      if (c.kind === 'spring') for (let i = 0; i < 26; i++) { const a = rnd() * TAU, r = R * (1.3 + rnd() * 1.6), px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; g.save(); g.translate(px, py); g.rotate(rnd() * TAU); g.fillStyle = alpha(i % 2 ? '#ffd0e8' : '#ffffff', .75); for (let k = 0; k < 5; k++) { g.rotate(TAU / 5); g.beginPath(); g.ellipse(0, -W * .012, W * .007, W * .013, 0, 0, TAU); g.fill(); } g.restore(); }
      if (c.kind === 'eos') { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const gy = H * (.62 + i * .04); const gr2 = g.createLinearGradient(0, gy, W, gy); gr2.addColorStop(0, 'rgba(255,120,90,0)'); gr2.addColorStop(.5, alpha(i % 2 ? '#ff9a6a' : '#ffd0a0', .25)); gr2.addColorStop(1, 'rgba(255,120,90,0)'); g.fillStyle = gr2; g.fillRect(0, gy, W, H * .02); } g.restore(); }
    }
    constellation(g, c.sign, W * .07, H * .08, W * .22, H * .12, col, W * .0025, rnd);
  },
  final(g, W, H, pal, rnd, c) {
    const cx = W / 2, cy = H * .41, R = W * .17;
    if (c && c.kind === 'eclipse') {
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 300; i++) { const a = rnd() * TAU, r0 = R * 1.02, L = R * (.3 + Math.pow(rnd(), 2) * 2.4); g.strokeStyle = alpha(i % 4 ? '#f4f0ff' : '#ffd8a0', .05 + rnd() * .2); g.lineWidth = W * (.002 + rnd() * .004); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.quadraticCurveTo(cx + Math.cos(a + .08) * (r0 + L * .5), cy + Math.sin(a + .08) * (r0 + L * .5), cx + Math.cos(a + .05) * (r0 + L), cy + Math.sin(a + .05) * (r0 + L)); g.stroke(); }
      glow(g, cx, cy, R * 2.4, '#c8d8ff', .45); glow(g, cx, cy, R * 1.35, '#ffffff', .9);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
      for (const [a, s] of [[-.6, 1], [2.3, .7], [3.9, .55]]) { g.fillStyle = alpha('#ff3a5a', .9); g.beginPath(); g.ellipse(cx + Math.cos(a) * R * 1.02, cy + Math.sin(a) * R * 1.02, W * .012 * s, W * .022 * s, a + Math.PI / 2, 0, TAU); g.fill(); }
      star4(g, cx + R * .72, cy - R * .72, W * .07, '#ffffff');
      return;
    }
    if (c && c.kind === 'supernova') {
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 360; i++) { const a = rnd() * TAU, r0 = R * .3, r1 = R * (1.2 + rnd() * 2.2), t = rnd(); g.strokeStyle = alpha(t < .3 ? '#ffffff' : t < .6 ? '#ffd36a' : t < .85 ? '#ff5a3a' : '#5ad8ff', .08 + rnd() * .3); g.lineWidth = W * (.002 + rnd() * .006); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke(); }
      for (let k = 0; k < 4; k++) { g.strokeStyle = alpha(['#ffffff', '#ffd36a', '#ff3a6a', '#6ad8ff'][k], .55 - k * .1); g.lineWidth = W * (.018 - k * .003); g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, r = R * (1.3 + k * .45) * (1 + (rnd() - .5) * .12); i ? g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); g.stroke(); }
      glow(g, cx, cy, R * 3.2, '#ff7a3a', .55); glow(g, cx, cy, R * 1.6, '#ffe8b0', .9); glow(g, cx, cy, R * .8, '#ffffff', 1);
      g.globalCompositeOperation = 'source-over';
      star4(g, cx, cy, W * .3, '#fff4d0');
      return;
    }
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 420; i++) {
      const r = R * 1.1 + Math.pow(rnd(), 1.8) * W * .45, a = rnd() * TAU, len = .25 + rnd() * .9;
      const t = (r - R) / (W * .45);
      g.strokeStyle = alpha(t < .15 ? '#ffffff' : t < .4 ? '#ffb257' : t < .7 ? '#ff3a6a' : '#7a3aff', .12 + rnd() * .35); g.lineWidth = W * (.002 + rnd() * .006);
      g.beginPath(); g.ellipse(cx, cy, r, r * .34, -.32, a, a + len); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
    glow(g, cx, cy, R * 2, '#ff8a3a', .55);
    g.save(); g.shadowColor = '#ffd9a0'; g.shadowBlur = W * .06; ring(g, cx, cy, R * 1.04, R * 1.04, 0, '#fff1d6', W * .012); g.restore();
    g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
    ring(g, cx, cy, R * 2.2, R * .5, -.32, 'rgba(255,190,120,.9)', W * .013, 0, Math.PI);
  }
};

const cache = new Map();
/* w: 그릴 가로 크기. 결과는 data URL (캐시됨) */
function temp(card, w) {
  const key = card.id + '@' + w;
  if (cache.has(key)) return cache.get(key);
  const W = w, H = Math.round(w * 1.4), cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), rnd = seeded(card.id), pal = PAL[card.rarity] || PAL.common;
  space(g, W, H, pal, rnd, card.rarity === 'final' ? 260 : 170);
  (EMBLEM[card.rarity] || EMBLEM.common)(g, W, H, pal, rnd, card);
  const url = cv.toDataURL('image/webp', .86);
  cache.set(key, url);
  return url;
}
/* 사용자가 올린 그림이 있으면 그걸, 없으면 임시 아트를 element 배경으로 */
const real = new Map(); // id -> Promise<url|null>
// 어떤 카드에 그림이 있는지는 cards/list.json 에 적어 둔다 (안 적으면 카드마다 없는 파일을 찾으러 가서 404가 쌓임)
let have = null;
const list = () => have || (have = fetch('cards/list.json').then(r => r.ok ? r.json() : []).then(a => new Set(Array.isArray(a) ? a : [])).catch(() => new Set()));
function probe(id) {
  if (!real.has(id)) real.set(id, list().then(L => !L.has(id) ? null : new Promise(ok => { const im = new Image(), u = 'cards/' + id + '.webp'; im.onload = () => ok(u); im.onerror = () => ok(null); im.src = u; })));
  return real.get(id);
}
function paint(el, card, w) {
  el.style.backgroundImage = 'url(' + temp(card, w) + ')';
  probe(card.id).then(u => { if (u) el.style.backgroundImage = 'url(' + u + ')'; });
}

/* 팩 겉면 */
function pack(cv, info) {
  const W = cv.width = 520, H = cv.height = 820, g = cv.getContext('2d'), rnd = seeded(info.id), c = info.colors;
  space(g, W, H, [c[0], c[1], c[2]], rnd, 220);
  const cx = W / 2, cy = H * .47;
  rays(g, cx, cy, 24, W, c[2], .16, 0);
  glow(g, cx, cy, W * .42, c[2], .45);
  for (const [r, a, lw] of [[.4, .9, 3], [.375, .35, 1.5], [.215, .7, 2]]) ring(g, cx, cy, W * r, W * r, 0, alpha(c[2], a), lw);
  (info.signs || Object.keys(SIGNS).slice(0, 12)).forEach((s, i) => { const a = i * TAU / 12 - TAU / 4; constellation(g, s, cx + Math.cos(a) * W * .305 - 26, cy + Math.sin(a) * W * .305 - 26, 52, 52, c[2], 1.3, rnd); });
  star4(g, cx, cy, W * .17, c[2]);
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = c[2]; g.shadowBlur = 24;
  g.font = '900 86px Cinzel, "Times New Roman", serif'; g.fillText('STELLA', cx, H * .17);
  g.font = '400 46px "Black Han Sans", "Noto Sans KR", sans-serif'; g.fillText(info.name, cx, H * .81);
  g.shadowBlur = 0; g.font = '700 22px "Noto Sans KR", sans-serif'; g.fillStyle = alpha(c[2], .95); g.fillText(info.sub + ' · 카드 ' + info.size + '장', cx, H * .855);
  // 위아래 봉합선
  for (const y of [0, H - 46]) { const s = g.createLinearGradient(0, y, W, y); ['#6b5a2a', '#fff3c0', '#a88a3a', '#fff8d8', '#6b5a2a'].forEach((v, i) => s.addColorStop(i / 4, v)); g.fillStyle = s; g.fillRect(0, y, W, 46); g.fillStyle = 'rgba(0,0,0,.28)'; for (let x = 0; x < W; x += 12) g.fillRect(x, y, 5, 46); }
  const sheen = g.createLinearGradient(0, 0, W, H);
  [[0, 0], [.3, 0], [.4, .22], [.48, 0], [.66, 0], [.72, .14], [.8, 0]].forEach(s => sheen.addColorStop(s[0], 'rgba(255,255,255,' + s[1] + ')'));
  g.fillStyle = sheen; g.fillRect(0, 0, W, H);
}
window.Art = { temp, paint, pack };
})();
