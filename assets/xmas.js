/* 오량 아케이드 크리스마스 테마 — 12/26까지만 자동으로 켜짐 */
(function () {
  var now = new Date(), force = /[?&]xmas=1/.test(location.search) || window.OA_XMAS_FORCE;
  var on = now.getMonth() === 11 && now.getDate() >= 15 && now.getDate() <= 26;
  if (!on && !force) return;
  var KEY = 'oa-xmas-snow', snowOn = true;
  try { snowOn = localStorage.getItem(KEY) !== '0'; } catch (e) {}
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = document.createElement('style');
  css.textContent = [
    '#xmSnow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}',
    '.bm{position:relative}',
    '.sign .sub{display:table;margin-left:auto;margin-right:auto;padding:5px 12px;border-radius:999px;font-size:clamp(12px,3.4vw,14px);background:rgba(6,10,28,.72);opacity:1;color:#e9e6ff}.sign .ins .chip{background:rgba(6,10,28,.82)}.sign .act{background:rgba(58,14,62,.88)}',
    '.xmHat{position:absolute;left:9px;top:-15px;width:30px;height:26px;transform:rotate(18deg);pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}',
    '.xmLights{display:flex;justify-content:center;gap:clamp(10px,3vw,26px);margin:18px auto -14px;max-width:760px;position:relative;height:28px}',
    '.xmLights::before{content:"";position:absolute;left:4%;right:4%;top:2px;height:14px;border-bottom:2px solid rgba(40,90,50,.9);border-radius:0 0 50% 50%}',
    '.xmLights i{width:10px;height:15px;border-radius:50% 50% 45% 45%;margin-top:10px;position:relative;animation:xmB 1.6s infinite;box-shadow:0 0 10px currentColor,0 0 20px currentColor;background:currentColor}',
    '.xmLights i::before{content:"";position:absolute;left:2px;top:-4px;width:6px;height:5px;background:#3a4a3a;border-radius:2px}',
    '.xmLights i:nth-child(4n+1){color:#ff3a4a}.xmLights i:nth-child(4n+2){color:#ffd23a;animation-delay:.4s}.xmLights i:nth-child(4n+3){color:#3aff8a;animation-delay:.8s}.xmLights i:nth-child(4n){color:#3ac8ff;animation-delay:1.2s}',
    '.xmLights i:nth-child(odd){margin-top:14px}',
    '@keyframes xmB{0%,100%{opacity:1}50%{opacity:.25;box-shadow:none}}',
    '.xmRib{display:inline-flex;align-items:center;gap:8px;margin-top:14px;padding:7px 16px;border-radius:99px;font-weight:900;font-size:14px;color:#fff;background:linear-gradient(90deg,#c8102e,#e8344a,#c8102e);box-shadow:0 0 18px rgba(232,52,74,.55);border:1px solid rgba(255,255,255,.35)}',
    '.xmRib button{all:unset;cursor:pointer;font-size:12px;opacity:.85;padding:2px 8px;border-radius:99px;background:rgba(0,0,0,.25)}',
    '.cab{position:relative}',
    '.cab::after{content:"";position:absolute;left:0;right:0;top:0;height:22px;pointer-events:none;z-index:4;border-radius:inherit;background:linear-gradient(#fff,#fff) top/100% 5px no-repeat,radial-gradient(circle at 8% 0,#fff 0 9px,transparent 10px),radial-gradient(circle at 24% 0,#fff 0 13px,transparent 14px),radial-gradient(circle at 41% 0,#fff 0 8px,transparent 9px),radial-gradient(circle at 58% 0,#fff 0 14px,transparent 15px),radial-gradient(circle at 76% 0,#fff 0 9px,transparent 10px),radial-gradient(circle at 93% 0,#fff 0 12px,transparent 13px);filter:drop-shadow(0 2px 2px rgba(90,130,220,.5))}',

    '.sign .en{color:#fff2f2!important;text-shadow:0 0 4px #fff,0 0 12px #ff2a3a,0 0 28px #ff2a3a,0 0 60px #d0101e!important}',
    '.sign .en span{color:#f0fff4!important;text-shadow:0 0 4px #fff,0 0 12px #2aff6a,0 0 28px #1ee05a,0 0 60px #0fb04a!important}',
    '.sign .ko{color:#fff6d0!important;text-shadow:0 0 10px #ffd23a,0 0 26px #ffb000!important}',
    '.sign .ko::before,.sign .ko::after{content:"❄";display:inline-block;margin:0 14px;font-size:.62em;color:#cfefff;text-shadow:0 0 10px #7ad8ff;letter-spacing:0;vertical-align:middle;animation:xmSpin 9s linear infinite}',
    '@keyframes xmSpin{to{transform:rotate(360deg)}}',
    '.mini-logo{color:#ffe7e7!important;text-shadow:0 0 8px #ff2a3a!important}',
    '.bm{filter:drop-shadow(0 0 6px rgba(255,42,58,.7))!important}',
    '.games .cab:hover{box-shadow:0 0 0 1px rgba(255,255,255,.25),0 0 30px rgba(255,60,80,.35),0 0 60px rgba(40,255,120,.18)}',
    '@media (prefers-reduced-motion: reduce){.xmLights i,.sign .ko::before,.sign .ko::after{animation:none}}'
  ].join('');
  document.head.appendChild(css);

  function hat() {
    return '<svg class="xmHat" viewBox="0 0 60 52" aria-hidden="true"><path d="M6 40 C14 18 30 4 46 6 C52 7 55 14 54 22 C50 16 44 16 40 20 C34 26 32 34 32 40 Z" fill="#e3263a"/><path d="M6 40 C14 18 30 4 46 6 C40 8 30 18 22 40 Z" fill="#b5162a" opacity=".55"/><rect x="2" y="38" width="36" height="11" rx="5.5" fill="#fff"/><circle cx="54" cy="24" r="6" fill="#fff"/></svg>';
  }

  var cv, cx, flakes = [], W = 0, H = 0, raf = 0;
  function size() { var d = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); }
  function mk(top) { return { x: Math.random() * W, y: top ? -10 : Math.random() * H, r: .8 + Math.random() * 2.6, s: .35 + Math.random() * .9, w: Math.random() * 6.28, a: .35 + Math.random() * .6 }; }
  function tick() {
    cx.clearRect(0, 0, W, H); cx.fillStyle = '#fff';
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i]; f.y += f.s * (1 + f.r * .25); f.w += .012; f.x += Math.sin(f.w) * .4;
      if (f.y > H + 6) flakes[i] = mk(true);
      cx.globalAlpha = f.a; cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 6.283); cx.fill();
    }
    cx.globalAlpha = 1; raf = requestAnimationFrame(tick);
  }
  function startSnow() {
    if (reduce || cv) return;
    cv = document.createElement('canvas'); cv.id = 'xmSnow'; cx = cv.getContext('2d'); document.body.appendChild(cv); size();
    var n = Math.round(Math.min(90, W * H / 14000)); for (var i = 0; i < n; i++) flakes.push(mk(false));
    addEventListener('resize', size); tick();
  }
  function stopSnow() { if (!cv) return; cancelAnimationFrame(raf); cv.remove(); cv = null; flakes = []; removeEventListener('resize', size); }
  document.addEventListener('visibilitychange', function () { if (!cv) return; if (document.hidden) cancelAnimationFrame(raf); else { cancelAnimationFrame(raf); tick(); } });

  /* ---- 배경: 겨울 밤하늘 ---- */
  window.OA_BGP = { sky: ['#02060f', '#071a33', '#123a58', '#06101f', '#02060f'], sun: ['#dfe6f3', '#c3cde2', '#8fa2c4'], band: '#000', stripes: 0, glow: '190,225,255', mt: '#0a1628', line: 'rgba(140,220,255,.5)', sh: '#7ad8ff' };
  var TR = []; for (var q = 0; q < 26; q++) TR.push({ u: Math.random(), h: .5 + Math.random() * .7, ph: Math.random() * 6 });
  function ridge(x, W, H, hz) { var st = W / 14, i = Math.floor(x / st), x0 = i * st, x1 = x0 + st, f = function (xx) { return hz - Math.abs(Math.sin(xx * .013 + 1)) * H * .06 - Math.abs(Math.sin(xx * .031)) * H * .03; }; var k = (x - x0) / st; return f(x0) * (1 - k) + f(x1) * k; }
  window.OA_BGsky = function (g, W, H, t, hz) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (var b = 0; b < 2; b++) {
      for (var x = 0; x < W; x += 6) {
        var y = H * (.12 + b * .1) + Math.sin(x * .004 + t * .25 + b * 2) * H * .05 + Math.sin(x * .011 - t * .4) * H * .015;
        var a = (.05 + .05 * Math.sin(x * .02 + t * .8 + b)) * (b ? .7 : 1), hh = H * (.12 + .06 * Math.sin(x * .007 + t * .3));
        var gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, 'rgba(80,255,170,0)'); gr.addColorStop(.35, 'rgba(80,255,170,' + a + ')'); gr.addColorStop(1, 'rgba(60,140,255,0)');
        g.fillStyle = gr; g.fillRect(x, y, 6, hh);
      }
    }
    g.restore();
  };
  window.OA_BGmoon = function (g, W, H, t, sx, sy, sr) {
    g.save(); g.beginPath(); g.arc(sx, sy, sr, 0, 6.283); g.clip();
    g.fillStyle = 'rgba(150,160,190,.28)'; [[-.35, -.2, .18], [.25, .1, .13], [-.05, .4, .1], [.4, -.38, .08], [-.45, .3, .07]].forEach(function (c) { g.beginPath(); g.arc(sx + c[0] * sr, sy + c[1] * sr, c[2] * sr, 0, 6.283); g.fill(); });
    g.restore();
    var cyc = 26, p = (t % cyc) / cyc; if (p > .55) return;
    var k = p / .55, x = W + 160 - k * (W + 420), y = sy - sr * .25 + Math.sin(k * 9) * sr * .12 - (k - .5) * sr * .6;
    g.save(); g.translate(x, y); var sc = Math.max(.6, Math.min(1.3, sr / 120)); g.scale(sc, sc); g.fillStyle = '#081022'; g.strokeStyle = '#081022'; g.lineWidth = 1.6;
    for (var r = 0; r < 4; r++) { var rx = -r * 26, bob = Math.sin(t * 9 + r) * 2; g.beginPath(); g.ellipse(rx, bob, 9, 4.5, 0, 0, 6.283); g.fill(); g.beginPath(); g.moveTo(rx - 8, bob - 2); g.lineTo(rx - 12, bob - 7); g.moveTo(rx - 12, bob - 7); g.lineTo(rx - 15, bob - 12); g.moveTo(rx - 12, bob - 7); g.lineTo(rx - 9, bob - 13); g.moveTo(rx - 4, bob + 3); g.lineTo(rx - 6 + Math.sin(t * 14 + r) * 2, bob + 9); g.moveTo(rx + 5, bob + 3); g.lineTo(rx + 7 - Math.sin(t * 14 + r) * 2, bob + 9); g.stroke(); g.beginPath(); g.arc(rx - 12, bob - 6, 2.6, 0, 6.283); g.fill(); }
    g.beginPath(); g.moveTo(-74, 0); g.lineTo(10, 0); g.stroke();
    g.beginPath(); g.moveTo(14, -2); g.lineTo(46, -2); g.lineTo(50, -12); g.lineTo(40, 6); g.lineTo(16, 6); g.closePath(); g.fill(); g.beginPath(); g.moveTo(10, 10); g.quadraticCurveTo(30, 14, 54, 8); g.stroke();
    g.beginPath(); g.arc(30, -8, 6, 0, 6.283); g.fill();
    g.shadowColor = '#ff2a3a'; g.shadowBlur = 14; g.fillStyle = '#ff3a4a'; g.beginPath(); g.arc(-12, -6 + Math.sin(t * 9) * 2, 2.6, 0, 6.283); g.fill();
    g.restore();
  };
  window.OA_BGfg = function (g, W, H, t, hz) {
    g.save(); g.strokeStyle = 'rgba(235,248,255,.9)'; g.lineWidth = 3; g.shadowColor = '#bfe8ff'; g.shadowBlur = 8; g.beginPath();
    for (var x = 0; x <= W; x += W / 14) { var y = ridge(x, W, H, hz); if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); g.restore();
    var cols = ['#ff3a4a', '#ffd23a', '#3aff8a', '#3ac8ff'];
    for (var i = 0; i < TR.length; i++) {
      var tr = TR[i], tx = tr.u * W, ty = ridge(tx, W, H, hz) + 3, th = H * .05 * tr.h, tw = th * .5;
      g.fillStyle = '#06101e'; g.beginPath(); g.moveTo(tx, ty - th);
      for (var l = 1; l <= 3; l++) { var yy = ty - th + th * l / 3, ww = tw * (.45 + l * .18); g.lineTo(tx + ww / 2, yy); g.lineTo(tx + ww * .18, yy); }
      for (var l2 = 3; l2 >= 1; l2--) { var yy2 = ty - th + th * l2 / 3, ww2 = tw * (.45 + l2 * .18); g.lineTo(tx - ww2 * .18, yy2); g.lineTo(tx - ww2 / 2, yy2); }
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(235,248,255,.85)'; g.beginPath(); g.moveTo(tx, ty - th); g.lineTo(tx + tw * .14, ty - th * .78); g.lineTo(tx - tw * .14, ty - th * .78); g.fill();
      if (tr.h > .85) { for (var d = 0; d < 4; d++) { var on = Math.sin(t * 3 + tr.ph + d * 1.7) > 0; if (!on) continue; g.fillStyle = cols[(i + d) % 4]; g.shadowColor = g.fillStyle; g.shadowBlur = 6; g.beginPath(); g.arc(tx + (d % 2 ? 1 : -1) * tw * (.1 + d * .07), ty - th * (.25 + d * .15), 1.4, 0, 6.283); g.fill(); } g.shadowBlur = 0;
        g.fillStyle = '#ffe066'; g.shadowColor = '#ffd23a'; g.shadowBlur = 10; g.beginPath(); g.arc(tx, ty - th - 2, 2.2, 0, 6.283); g.fill(); g.shadowBlur = 0; }
    }
  };

  function init() {
    var st = document.querySelectorAll('#oaG stop'); if (st.length === 2) { st[0].setAttribute('stop-color', '#ff2a3a'); st[1].setAttribute('stop-color', '#2aff6a'); }
    var bm = document.querySelector('.bm'); if (bm && !bm.querySelector('.xmHat')) bm.insertAdjacentHTML('beforeend', hat());
    var sign = document.querySelector('.sign');
    if (sign) {
      var L = document.createElement('div'); L.className = 'xmLights'; L.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < 14; i++) L.appendChild(document.createElement('i'));
      sign.parentNode.insertBefore(L, sign);
      var ko = sign.querySelector('.ko'), rib = document.createElement('div');
      var d = 25 - now.getDate(), msg = now.getMonth() === 11 && d > 0 ? '🎄 크리스마스까지 D-' + d : now.getMonth() === 11 && d === 0 ? '🎅 메리 크리스마스!' : '🎄 즐거운 연말 보내!';
      rib.innerHTML = '<span class="xmRib">' + msg + ' <button type="button" id="xmT"></button></span>';
      if (ko) ko.insertAdjacentElement('afterend', rib); else sign.appendChild(rib);
      var t = document.getElementById('xmT');
      var lab = function () { t.textContent = reduce ? '' : snowOn ? '❄️ 눈 끄기' : '❄️ 눈 켜기'; t.hidden = reduce; };
      t.onclick = function () { snowOn = !snowOn; try { localStorage.setItem(KEY, snowOn ? '1' : '0'); } catch (e) {} if (snowOn) startSnow(); else stopSnow(); lab(); };
      lab();
    }
    if (snowOn) startSnow();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
