/* 오량 아케이드 크리스마스 선물 상자 (2026-12-24 ~ 12-31, 한국 시간)
   - 메인에서 하루에 상자 하나, 12/25엔 황금 상자 하나 더. 연 기록은 이 기기(localStorage oa-xg)에 남음
   - 각 게임은 OAXG.take(save.xg) 로 아직 안 받은 상자를 받아서 지급하고, 받은 번호는 그 게임 저장(save.xg)에 남김 */
(function () {
  'use strict';
  var TEST = !!window.OA_XG_TEST, KEY = TEST ? 'oa-xg-test' : 'oa-xg', N = 5, memo = {};
  var FROM = Date.UTC(2026, 11, 23, 15), TO = Date.UTC(2026, 11, 31, 15), LAST = Date.UTC(2027, 0, 7, 15);
  var REW = { mg: 200, st: 700, sv: 200, lo: 25, dr: 2000 }, GOLD = 3;
  var LIST = [['survivor/', '낙서 서바이벌', '잉크', 'sv', '#ff7a3a', '로그인하면 메일함으로'], ['stella/', 'STELLA', '별코인', 'st', '#c9a8ff', ''], ['lightsout/', 'LIGHTS OUT', '배지', 'lo', '#ff4a52', ''], ['drowned/', 'THE DROWNED', '원', 'dr', '#3ad6ff', ''], ['magum/', '마검 키우기', '보석', 'mg', '#ff3a6a', '']];
  function now() { return TEST ? (window.OA_XG_NOW || Date.UTC(2026, 11, 25, 3)) : Date.now(); }
  function kst(t) { var d = new Date(t + 9 * 3600e3); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); }
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return memo; } }
  function write(o) { memo = o; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function count(o) { var c = 0; for (var i = 1; i <= N; i++) if (o['b' + i]) c++; return c; }
  function live() { var t = now(); return t >= FROM && t < TO; }
  function mult(id) { return id === 'gold' ? GOLD : 1; }
  // 게임용: 안 받은 상자 번호를 got 에 넣고 배수 합계를 돌려줌
  function take(got) {
    if (TEST || Date.now() >= LAST) return 0; var o = read(), m = 0;
    ['b1', 'b2', 'b3', 'b4', 'b5', 'gold'].forEach(function (id) { if (o[id] && got.indexOf(id) < 0) { got.push(id); m += mult(id); } }); return m;
  }
  function ids() { if (TEST || Date.now() >= LAST) return []; var o = read(); return ['b1', 'b2', 'b3', 'b4', 'b5', 'gold'].filter(function (id) { return o[id]; }); }
  window.OAXG = { take: take, ids: ids, mult: mult, REW: REW, opened: function () { return count(read()); } };

  /* ---------- 메인 화면 ---------- */
  var sign = document.querySelector('.sign'); if (!window.OA_XG_UI || !live()) return;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function boxSvg(g) {
    var a = g ? ['#ffe89a', '#f0ae1c', '#a86a00', '#d8202f', '#8f0d1c'] : ['#f0394a', '#c0142a', '#7c0718', '#ffe08a', '#d89a1c'], u = 'g' + (g ? 1 : 0) + Math.random().toString(36).slice(2, 7);
    return '<svg viewBox="0 0 120 128" aria-hidden="true"><defs><linearGradient id="' + u + '" x1="0" x2="1"><stop offset="0" stop-color="' + a[0] + '"/><stop offset=".55" stop-color="' + a[1] + '"/><stop offset="1" stop-color="' + a[2] + '"/></linearGradient><linearGradient id="' + u + 'r" x1="0" x2="1"><stop offset="0" stop-color="' + a[3] + '"/><stop offset="1" stop-color="' + a[4] + '"/></linearGradient></defs>' +
      '<path class="in" d="M14 60L24 48H96L106 60Z" fill="#1a0408"/><path class="in" d="M24 60L32 53H88L96 60Z" fill="#ffdf8a" opacity=".85"/><g class="bb"><rect x="14" y="58" width="92" height="64" rx="5" fill="url(#' + u + ')"/><rect x="14" y="58" width="92" height="10" fill="#000" opacity=".22"/><rect x="50" y="58" width="20" height="64" fill="url(#' + u + 'r)"/></g>' +
      '<g class="bl"><rect x="8" y="40" width="104" height="22" rx="5" fill="url(#' + u + ')"/><rect x="8" y="40" width="104" height="5" rx="2.500" fill="#fff" opacity=".28"/><rect x="50" y="40" width="20" height="22" fill="url(#' + u + 'r)"/><path d="M60 40C50 18 26 12 24 26c-1 10 20 14 36 14zM60 40c10-22 34-28 36-14 1 10-20 14-36 14z" fill="none" stroke="url(#' + u + 'r)" stroke-width="8" stroke-linejoin="round"/><circle cx="60" cy="38" r="7.500" fill="' + a[4] + '"/></g></svg>';
  }
  var st = el('style'); st.textContent = [
    '#xgC{display:flex;align-items:center;gap:14px;width:min(560px,100%);margin:18px auto 0;padding:12px 16px 12px 12px;border-radius:18px;border:1px solid rgba(255,214,120,.55);background:linear-gradient(100deg,#4a0a1c,#1d0a26 60%,#0c2a2c);color:#fff;text-align:left;font-family:inherit;cursor:pointer;box-shadow:0 0 26px rgba(255,90,90,.28);position:relative;z-index:4}',
    '#xgC svg{width:58px;height:62px;flex:none}#xgC .t{flex:1;min-width:0}#xgC b{display:block;font:400 20px "Black Han Sans",sans-serif;letter-spacing:.3px}#xgC small{display:block;font-size:13px;line-height:1.5;color:#f0dfe2;margin-top:3px}#xgC em{flex:none;font:900 14px inherit;font-style:normal;background:#ffd66e;color:#3a1500;border-radius:999px;padding:10px 16px}',
    '#xgC.rdy svg .bl{animation:xgL 2.4s infinite;transform-origin:60px 60px}@keyframes xgL{0%,70%,100%{transform:none}76%{transform:translateY(-6px) rotate(-5deg)}82%{transform:rotate(4deg)}88%{transform:translateY(-3px) rotate(-2deg)}}',
    '#xgM{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;padding:14px;background:radial-gradient(circle at 50% 38%,rgba(90,14,34,.86),rgba(5,3,12,.95) 68%);color:#fff;overflow:hidden}#xgM[hidden]{display:none!important}#xgM canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}',
    '#xgM .w{position:relative;width:min(560px,100%);max-height:100%;overflow:auto;text-align:center;scrollbar-width:none;padding:6px 2px}#xgM .x{position:absolute;right:14px;top:calc(14px + env(safe-area-inset-top));z-index:5;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:18px;cursor:pointer}',
    '#xgM h3{margin:0;font:400 clamp(26px,7vw,38px) "Black Han Sans",sans-serif}#xgM .s{margin:6px 0 0;font-size:14px;line-height:1.6;color:#ecd9dd}',
    '#xgM .stg{position:relative;height:clamp(190px,34vh,280px);display:flex;align-items:flex-end;justify-content:center;margin:6px 0 10px}#xgM .big{background:none;border:0;padding:0;cursor:pointer;width:clamp(150px,27vh,220px);position:relative;z-index:2}#xgM .big svg{width:100%;display:block;overflow:visible;filter:drop-shadow(0 16px 22px rgba(0,0,0,.55))}#xgM .big:disabled{cursor:default}',
    '#xgM .ray{position:absolute;left:50%;bottom:0;--z:min(560px,92vw);width:var(--z);height:var(--z);margin-left:calc(var(--z)/-2);margin-bottom:calc(var(--z)*-.32);opacity:0;background:repeating-conic-gradient(rgba(255,220,130,.34) 0 9deg,transparent 9deg 22deg);-webkit-mask-image:radial-gradient(circle,#000 8%,transparent 62%);mask-image:radial-gradient(circle,#000 8%,transparent 62%);pointer-events:none}',
    '#xgM .big.idle svg{animation:xgI 2.2s ease-in-out infinite;transform-origin:50% 100%}@keyframes xgI{0%,100%{transform:none}50%{transform:scale(1.03,.97)}}#xgM .big.sh svg{animation:xgS .9s linear;transform-origin:50% 100%}@keyframes xgS{0%{transform:none}10%{transform:rotate(-3deg)}20%{transform:rotate(4deg)}35%{transform:rotate(-6deg) scale(1.02)}50%{transform:rotate(7deg) scale(1.04)}65%{transform:rotate(-8deg) scale(1.06)}80%{transform:rotate(8deg) scale(1.08)}92%{transform:scale(1.14,.82)}100%{transform:scale(.95,1.1)}}',
    '#xgM .big.op .bl{animation:xgO .8s cubic-bezier(.15,.7,.4,1) forwards;transform-origin:60px 50px}@keyframes xgO{to{transform:translate(46px,-120px) rotate(62deg);opacity:0}}#xgM .op~.ray,#xgM .ray.on{animation:xgR 14s linear infinite;opacity:1;transition:opacity .4s}@keyframes xgR{to{transform:rotate(360deg)}}',
    '#xgM .rw{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:12px}#xgM .rw a{display:block;text-decoration:none;color:#fff;background:rgba(12,8,24,.82);border:1px solid var(--c);border-radius:14px;padding:11px 4px 10px;opacity:0;transform:translateY(40px) scale(.7)}#xgM .rw.on a{opacity:1;transform:none;transition:opacity .35s,transform .5s cubic-bezier(.2,1.5,.4,1)}#xgM .rw b{display:block;font:900 19px Orbitron,sans-serif;color:var(--c)}#xgM .rw span{display:block;font-size:12px;font-weight:700;margin-top:3px}#xgM .rw small{display:block;font-size:12px;line-height:1.35;color:#d9cfe6;margin-top:5px}',
    '#xgM .row{display:flex;justify-content:center;gap:10px;margin:14px 0 0}#xgM .row div{width:52px}#xgM .row svg{width:100%;display:block}#xgM .row div:not(.d){opacity:.42}#xgM .row .d .bl{transform:translate(20px,-14px) rotate(16deg);transform-origin:60px 50px}#xgM .row span{font-size:12px;font-weight:700;display:block;margin-top:2px;white-space:nowrap}',
    '#xgM .go{display:inline-block;margin-top:14px;border:0;border-radius:999px;background:#ffd66e;color:#3a1500;font:900 16px inherit;font-family:inherit;padding:13px 30px;cursor:pointer}',
    '@media (max-width:480px){#xgM .rw{grid-template-columns:repeat(6,1fr)}#xgM .rw a{grid-column:span 2}#xgM .rw a:nth-child(n+4){grid-column:span 3}}',
    '@media (max-height:480px) and (orientation:landscape){#xgM{align-items:flex-start}#xgM .stg{height:120px}#xgM .big{width:96px}#xgM h3{font-size:24px}}',
    '@media (prefers-reduced-motion:reduce){#xgM *,#xgC *{animation-duration:.01s!important;animation-iteration-count:1!important}}'
  ].join(''); document.head.appendChild(st);

  var ac = null; function tone(f, t, l, v, ty) { if (!ac) return; var o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = ty || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(v, s + .01); g.gain.exponentialRampToValueAtTime(.0001, s + l); o.connect(g); g.connect(ac.destination); o.start(s); o.stop(s + l + .05); }
  function bells(g) { [659, 784, 988, 1319, 1568].forEach(function (f, i) { tone(f, i * .09, 1.1, .11); tone(f * 2.76, i * .09, .35, .025); }); if (g) [1047, 1319, 1568, 2093].forEach(function (f, i) { tone(f, .55 + i * .08, 1.4, .09); }); }

  // 오늘 열 수 있는 상자: 황금 상자(12/25) 먼저, 그다음 오늘 상자
  function next() { var o = read(), d = kst(now()); if (d === 20261225 && !o.gold) return 'gold'; if (count(o) < N && o.day !== d) return 'b' + (count(o) + 1); return ''; }
  var C = el('button'); C.id = 'xgC'; C.type = 'button'; if (sign) sign.appendChild(C);
  function card() { var id = next(), n = count(read()); C.className = id ? 'rdy' : ''; C.innerHTML = boxSvg(id === 'gold'); var t = el('span', 't'); t.append(el('b', '', id === 'gold' ? '크리스마스 황금 상자 도착' : '크리스마스 선물 상자'), el('small', '', id ? '게임 5개에서 쓰는 선물이 한 번에. 12월 31일까지' : n >= N ? '상자 5개를 전부 열었어. 메리 크리스마스!' : '오늘 건 열었어. 내일 또 하나 열려 (' + n + '/' + N + ')')); C.append(t, el('em', '', id ? '열기' : '보기')); }
  var M = el('div'); M.id = 'xgM'; M.hidden = true; M.setAttribute('role', 'dialog'); M.setAttribute('aria-modal', 'true'); document.body.appendChild(M);
  var cv, x2, P = [], raf = 0;
  function burst(g) { var r = M.querySelector('.big').getBoundingClientRect(), X = r.left + r.width / 2, Y = r.top + r.height * .45, cs = g ? ['#ffe89a', '#ffc531', '#fff', '#ff5a6a'] : ['#ff4a5e', '#ffd66e', '#5affc0', '#fff', '#8ad0ff']; for (var i = 0; i < (calm ? 20 : g ? 220 : 150); i++) { var a = -Math.PI / 2 + (Math.random() - .5) * 2.3, v = 260 + Math.random() * 760; P.push({ x: X, y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - .5) * 14, w: 5 + Math.random() * 7, c: cs[i % cs.length], t: 0, l: 1.6 + Math.random() * 1.4, k: i % 5 === 0 }); } if (!raf) { lt = performance.now(); raf = requestAnimationFrame(tick); } }
  var lt = 0; function tick(t) { var dt = Math.min(.04, (t - lt) / 1000); lt = t; var D = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(innerWidth * D) || cv.height !== Math.round(innerHeight * D)) { cv.width = Math.round(innerWidth * D); cv.height = Math.round(innerHeight * D); } x2.setTransform(D, 0, 0, D, 0, 0); x2.clearRect(0, 0, innerWidth, innerHeight); P = P.filter(function (p) { return (p.t += dt) < p.l; }); P.forEach(function (p) { p.vx *= Math.pow(.25, dt); p.vy = p.vy * Math.pow(.25, dt) + 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; x2.save(); x2.globalAlpha = Math.min(1, (p.l - p.t) * 2); x2.translate(p.x, p.y); x2.rotate(p.r); x2.fillStyle = p.c; if (p.k) { x2.beginPath(); for (var i = 0; i < 10; i++) { var q = i % 2 ? p.w * .4 : p.w; x2.lineTo(Math.cos(i * .628) * q, Math.sin(i * .628) * q); } x2.fill(); } else x2.fillRect(-p.w / 2, -p.w * .28 * Math.abs(Math.cos(p.t * 7)) - .5, p.w, p.w * .56 * Math.abs(Math.cos(p.t * 7)) + 1); x2.restore(); }); raf = P.length ? requestAnimationFrame(tick) : 0; }
  function rewards(id) { var R = el('div', 'rw'); LIST.forEach(function (g, i) { var a = el('a'); a.href = g[0]; a.style.setProperty('--c', g[4]); a.style.transitionDelay = i * .09 + 's'; a.append(el('b', '', '+' + (REW[g[3]] * mult(id)).toLocaleString()), el('span', '', g[2]), el('small', '', g[1] + (g[5] ? ' · ' + g[5] : ''))); R.appendChild(a); }); return R; }
  function draw() {
    var id = next(), o = read(), n = count(o); M.replaceChildren(); cv = el('canvas'); x2 = cv.getContext('2d'); var w = el('div', 'w'), x = el('button', 'x', '✕'); x.setAttribute('aria-label', '닫기'); x.onclick = close; M.append(cv, x, w);
    var h = el('h3', '', id === 'gold' ? '메리 크리스마스!' : id ? '오늘의 선물 상자' : n >= N ? '선물을 다 열었어' : '내일 또 하나 열려'), s = el('p', 's', id === 'gold' ? '오늘만 나오는 황금 상자야. 선물이 3배.' : id ? '상자를 눌러서 열어봐.' : n >= N ? '선물은 각 게임에 들어가면 자동으로 들어와.' : '상자는 하루에 하나씩, 12월 31일까지.');
    var sg = el('div', 'stg'), b = el('button', 'big' + (id ? ' idle' : ' op')), ry = el('div', 'ray'); b.type = 'button'; b.setAttribute('aria-label', '선물 상자 열기'); b.innerHTML = boxSvg(id === 'gold'); b.disabled = !id; sg.append(b, ry); w.append(h, s, sg);
    var row = el('div', 'row'); for (var i = 1; i <= N; i++) { var d = el('div', o['b' + i] ? 'd' : ''); d.innerHTML = boxSvg(false); d.appendChild(el('span', '', o['b' + i] ? '열었음' : i + '번째')); row.appendChild(d); } w.appendChild(row);
    b.onclick = function () { var id2 = next(); if (!id2 || b.dataset.on) return; b.dataset.on = 1; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} b.className = 'big sh'; for (var i = 0; i < 6; i++) tone(180 + i * 40, i * .14, .09, .08, 'triangle'); if (navigator.vibrate) navigator.vibrate([20, 60, 20, 60, 30]);
      var o2 = read(); o2[id2] = now(); if (id2 !== 'gold') o2.day = kst(now()); write(o2);
      setTimeout(function () { b.className = 'big op'; b.disabled = true; ry.classList.add('on'); bells(id2 === 'gold'); burst(id2 === 'gold'); h.textContent = id2 === 'gold' ? '황금 상자, 선물 3배!' : '선물 도착!'; s.textContent = '받고 싶은 게임을 누르면 바로 들어가. 나머지도 들어갈 때 자동으로 받아져.'; row.remove(); var R = rewards(id2); w.appendChild(R); requestAnimationFrame(function () { requestAnimationFrame(function () { R.classList.add('on'); }); });
        var g = el('button', 'go', next() ? '상자 하나 더 열기' : '좋아'); g.type = 'button'; g.onclick = function () { next() ? draw() : close(); }; w.appendChild(g); card(); if (window.achRender) achRender(); }, calm ? 50 : 880); };
  }
  function close() { M.hidden = true; P = []; C.focus(); } C.onclick = function () { M.hidden = false; draw(); }; addEventListener('keydown', function (e) { if (e.key === 'Escape' && !M.hidden) close(); });
  card();
})();
