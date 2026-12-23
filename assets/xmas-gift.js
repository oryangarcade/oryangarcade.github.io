/* 오량 아케이드 크리스마스 선물 상자 (2026-12-24 ~ 12-31, 한국 시간)
   - 메인에서 하루에 상자 하나, 12/25엔 황금 상자, 다섯 개를 다 열면 별 상자. 연 기록은 이 기기(localStorage oa-xg)에 남음
   - 각 게임은 OAXG.take(save.xg) 로 아직 안 받은 상자를 받아서 지급하고, 받은 번호는 그 게임 저장(save.xg)에 남김 */
(function () {
  'use strict';
  var TEST = !!window.OA_XG_TEST, KEY = TEST ? 'oa-xg-test' : 'oa-xg', N = 5, memo = {};
  var FROM = Date.UTC(2026, 11, 23, 15), TO = Date.UTC(2026, 11, 31, 15), LAST = Date.UTC(2027, 0, 7, 15);
  var REW = { mg: 500, st: 1350, sv: 1350, lo: 100, dr: 5000 }, GOLD = 4, IDS = ['b1', 'b2', 'b3', 'b4', 'b5', 'gold', 'star'];
  var LIST = [['survivor/', '낙서 서바이벌', '잉크', 'sv', '#ff9a5a', function (m) { return '스킨 ' + m * 10 + '회 뽑기'; }, 'survivor', '로그인 후 메일함'], ['stella/', 'STELLA', '별코인', 'st', '#cfb2ff', function (m) { return '카드팩 ' + m * 10 + '개'; }, 'stella', ''], ['magum/', '마검 키우기', '보석', 'mg', '#ff7a9c', function (m) { return '장비 ' + m * 11 + '회 뽑기'; }, 'magum', ''], ['lightsout/', 'LIGHTS OUT', '배지', 'lo', '#ff6a70', function (m) { return m > 1 ? '새 캐릭터 바로 영입' : '캐릭터 영입용'; }, 'lightsout', ''], ['drowned/', 'THE DROWNED', '원', 'dr', '#5fe0ff', function (m) { return m > 1 ? '전격포 바로 구매' : '산탄 작살 바로 구매'; }, 'drowned', '']];
  function now() { return TEST ? (window.OA_XG_NOW || Date.UTC(2026, 11, 25, 3)) : Date.now(); }
  function kst(t) { var d = new Date(t + 9 * 3600e3); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); }
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return memo; } }
  function write(o) { memo = o; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function count(o) { var c = 0; for (var i = 1; i <= N; i++) if (o['b' + i]) c++; return c; }
  function live() { var t = now(); return t >= FROM && t < TO; }
  function mult(id) { return id === 'gold' || id === 'star' ? GOLD : 1; }
  // 게임용: 안 받은 상자 번호를 got 에 넣고 배수 합계를 돌려줌
  function take(got) {
    if (TEST || Date.now() >= LAST) return 0; var o = read(), m = 0;
    IDS.forEach(function (id) { if (o[id] && got.indexOf(id) < 0) { got.push(id); m += mult(id); } }); return m;
  }
  function ids() { if (TEST || Date.now() >= LAST) return []; var o = read(); return IDS.filter(function (id) { return o[id]; }); }
  window.OAXG = { take: take, ids: ids, mult: mult, REW: REW, opened: function () { return count(read()); } };

  /* ---------- 메인 화면 ---------- */
  var sign = document.querySelector('.sign'); if (!window.OA_XG_UI || !live()) return;
  var calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), A = window.OA_XG_BASE || '/assets/';
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function img(k, open) { var i = el('img'); i.src = A + 'xmas-' + k + (open ? '-open' : '') + '.webp'; i.alt = ''; i.width = i.height = 160; return i; }
  function kind(id) { return id === 'gold' ? 'gold' : id === 'star' ? 'star' : 'red'; }
  var st = el('style'); st.textContent = [
    '#xgC{display:flex;align-items:center;gap:12px;width:min(600px,100%);margin:20px auto 0;padding:8px 18px 8px 8px;border-radius:20px;border:1px solid rgba(255,214,120,.6);background:linear-gradient(100deg,#6a0c22,#2a0c2c 62%,#10203a);color:#fff;text-align:left;font-family:inherit;cursor:pointer;box-shadow:0 8px 34px rgba(255,70,70,.32),inset 0 1px 0 rgba(255,255,255,.18);position:relative;z-index:4}',
    '#xgC img{width:96px;height:96px;flex:none;margin:-22px 0 -4px;filter:drop-shadow(0 8px 10px rgba(0,0,0,.5))}#xgC .t{flex:1;min-width:0}#xgC b{display:block;font:400 21px/1.2 "Black Han Sans",sans-serif}#xgC small{display:block;font-size:13px;line-height:1.5;color:#f6e3e2;margin-top:3px}#xgC em{flex:none;font:900 15px inherit;font-style:normal;background:linear-gradient(#ffe9a6,#ffc33d);color:#3a1500;border-radius:999px;padding:11px 18px}',
    '#xgC.rdy img{animation:xgL 2.6s infinite;transform-origin:50% 90%}@keyframes xgL{0%,66%,100%{transform:none}72%{transform:rotate(-7deg) scale(1.05)}78%{transform:rotate(7deg) scale(1.07)}84%{transform:rotate(-5deg) scale(1.04)}90%{transform:rotate(3deg)}}',
    '#xgM{position:fixed;inset:0;z-index:80;color:#fff;overflow:hidden;background:radial-gradient(circle at 50% 40%,#6a1024,#1c0618 58%,#0a0310);--g:#ffd98a}#xgM.gold{background:radial-gradient(circle at 50% 40%,#7a4210,#2a0d0c 58%,#0e0406)}#xgM.star{background:radial-gradient(circle at 50% 40%,#24388a,#0d1236 58%,#050614);--g:#cfe2ff}#xgM[hidden]{display:none!important}',
    '#xgM .sg{position:absolute;inset:0;border:0;padding:0;background:none;cursor:pointer;touch-action:pan-y;width:100%;-webkit-user-select:none;user-select:none}#xgM .sg:focus-visible{outline:3px solid #ffd98a;outline-offset:-6px}#xgM .sg .fb{position:absolute;left:50%;top:46%;width:min(60vw,300px);height:auto;transform:translate(-50%,-50%)}#xgM .fl{position:absolute;inset:0;background:#fff6dc;opacity:0;pointer-events:none}#xgM .fl.on{animation:xgF .7s ease-out}@keyframes xgF{0%{opacity:.95}100%{opacity:0}}',
    '#xgM .x{position:absolute;right:14px;top:calc(14px + env(safe-area-inset-top));z-index:5;width:46px;height:46px;border-radius:50%;border:0;background:rgba(0,0,0,.35);color:#fff;font-size:18px;cursor:pointer}',
    '#xgM .hd{position:absolute;left:20px;right:20px;top:calc(clamp(20px,5.5vh,56px) + env(safe-area-inset-top));text-align:center;pointer-events:none;z-index:2}#xgM h3{margin:0;font:400 clamp(30px,8.4vw,54px)/1.1 "Black Han Sans",sans-serif;text-shadow:0 3px 18px rgba(0,0,0,.55)}#xgM .s{margin:8px auto 0;font-size:15px;line-height:1.55;color:#fbeeea;max-width:30em;text-shadow:0 1px 6px rgba(0,0,0,.6)}#xgM.won h3{color:#fff3cf;text-shadow:0 2px 3px #3a0612,0 0 26px #3a0612,0 0 40px #3a0612}#xgM.won .s{width:fit-content;background:rgba(24,5,14,.78);border-radius:14px;padding:6px 14px;font-size:14px}',
    '#xgM .bt{position:absolute;left:0;right:0;bottom:calc(clamp(12px,3vh,30px) + env(safe-area-inset-bottom));padding:0 14px;text-align:center;z-index:2;pointer-events:none}#xgM .bt>*{pointer-events:auto}#xgM .tp{display:inline-block;font:400 20px "Black Han Sans",sans-serif;padding:0 0 12px;pointer-events:none;animation:xgT 1.2s ease-in-out infinite}@keyframes xgT{50%{transform:translateY(-6px)}}',
    '#xgM .row{display:flex;justify-content:center;align-items:flex-end;gap:2px}#xgM .row div{width:min(15.5vw,86px);font-size:12px;font-weight:700;opacity:.62}#xgM .row img{width:100%;height:auto;display:block}#xgM .row .n{opacity:1}#xgM .row .n span{color:#3a1500;background:#ffd66e;border-radius:99px;padding:2px 8px}#xgM .row .d{opacity:.95}',
    '#xgM .rw{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;width:min(1000px,100%);margin:0 auto}#xgM .rw a{position:relative;display:block;text-decoration:none;color:#fff;border-radius:16px;overflow:hidden;background:#130a1c;box-shadow:0 0 0 2px var(--c),0 10px 26px rgba(0,0,0,.5);opacity:0;transform:translateY(-34vh) scale(.2) rotate(-14deg);text-align:center;padding-bottom:12px}#xgM .rw.on a{opacity:1;transform:none;transition:opacity .25s,transform .75s cubic-bezier(.18,1.35,.4,1)}',
    '#xgM .rw img{width:100%;height:clamp(54px,11vh,104px);object-fit:cover;display:block;-webkit-mask-image:linear-gradient(#000 55%,transparent);mask-image:linear-gradient(#000 55%,transparent)}#xgM .rw b{display:block;font:400 clamp(24px,3.4vw,36px)/1 "Black Han Sans",sans-serif;color:var(--c);margin-top:-10px;position:relative;text-shadow:0 2px 8px #000}#xgM .rw span{display:block;font-size:14px;font-weight:900;margin-top:5px}#xgM .rw small{display:block;font-size:12.5px;line-height:1.4;color:#e6dcef;margin-top:4px;padding:0 6px;word-break:keep-all}',
    '#xgM .go{margin-top:16px;border:0;border-radius:999px;background:linear-gradient(#ffe9a6,#ffc33d);color:#3a1500;font:900 17px inherit;font-family:inherit;padding:14px 36px;min-height:50px;cursor:pointer}',
    '@media (max-width:640px){#xgC{padding-right:12px;gap:8px}#xgC img{width:80px;height:80px}#xgC b{font-size:18px}#xgC em{padding:11px 14px;font-size:14px}#xgM .rw{grid-template-columns:repeat(6,minmax(0,1fr));gap:9px}#xgM .rw a{grid-column:span 2;padding-bottom:9px}#xgM .rw a:nth-child(-n+2){grid-column:span 3}#xgM .rw img{height:clamp(44px,8vh,72px)}#xgM .rw span{font-size:13px;margin-top:3px}#xgM .rw small{font-size:12px}#xgM .go{margin-top:12px}}',
    '@media (max-height:480px) and (orientation:landscape){#xgM .hd{top:8px}#xgM h3{font-size:26px}#xgM .s{font-size:13px;margin-top:2px}#xgM .row div{width:44px;font-size:12px}#xgM .tp{padding-bottom:2px;font-size:16px}#xgM .rw img{height:40px}#xgM .rw b{font-size:22px}#xgM .go{margin-top:8px;padding:8px 28px;min-height:42px}#xgM .rw a{padding-bottom:6px}}',
    '@media (prefers-reduced-motion:reduce){#xgM *,#xgC *{animation:none!important;transition:none!important}}'
  ].join(''); document.head.appendChild(st);

  var ac = null; function tone(f, t, l, v, ty, f2) { if (!ac) return; var o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = ty || 'sine'; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + l); g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(v, s + .008); g.gain.exponentialRampToValueAtTime(.0001, s + l); o.connect(g); g.connect(ac.destination); o.start(s); o.stop(s + l + .05); }
  function noise(t, l, v, f) { if (!ac) return; var n = ac.sampleRate * l | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.4); var s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .6; g.gain.value = v; s.connect(q); q.connect(g); g.connect(ac.destination); s.start(ac.currentTime + t); }
  function bell(f, t, v) { tone(f, t, 1.6, v); tone(f * 2.76, t, .5, v * .28); tone(f * 5.4, t, .18, v * .12); }
  function knock(n) { tone(150 + n * 50, 0, .13, .3, 'triangle', 80); noise(0, .1, .3, 1200); bell(784 + n * 196, .02, .05); }
  function fanfare(big) { tone(70, 0, .8, .5, 'sine', 32); noise(0, .9, .5, 2600); [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { bell(f, .06 + i * .075, .1); }); [523, 659, 784].forEach(function (f) { tone(f, .55, 1.5, .05, 'triangle'); }); if (big) [1047, 1319, 1568, 2093, 2637].forEach(function (f, i) { bell(f, .75 + i * .09, .08); }); }

  // 오늘 열 수 있는 상자: 12/25 황금 → 오늘 상자 → 다섯 개 다 열면 별 상자
  function next() { var o = read(), d = kst(now()); if (d === 20261225 && !o.gold) return 'gold'; if (count(o) < N && o.day !== d) return 'b' + (count(o) + 1); if (count(o) >= N && !o.star) return 'star'; return ''; }
  var C = el('button'); C.id = 'xgC'; C.type = 'button'; if (sign) sign.appendChild(C);
  function card() { var id = next(), n = count(read()), t = el('span', 't'), k = id ? kind(id) : 'star'; C.className = id ? 'rdy' : ''; t.append(el('b', '', k === 'gold' ? '메리 크리스마스! 황금 상자 도착' : id === 'star' ? '별 상자가 열렸어' : id ? '크리스마스 선물 상자' : n >= N ? '선물을 다 열었어' : '내일 상자가 또 와'), el('small', '', id === 'gold' ? '오늘 하루만, 선물 4배' : id === 'star' ? '다섯 개 다 연 사람만. 선물 4배' : id ? '카드팩 10개에 스킨 10회 뽑기까지, 매일 공짜' : n >= N ? '메리 크리스마스!' : '다섯 개 모으면 별 상자 (' + n + '/' + N + ')')); C.replaceChildren(img(k), t, el('em', '', id ? '열기' : '보기')); }
  var M = el('div'); M.id = 'xgM'; M.hidden = true; M.setAttribute('role', 'dialog'); M.setAttribute('aria-modal', 'true'); M.setAttribute('aria-label', '크리스마스 선물 상자'); document.body.appendChild(M);
  var sg = el('button', 'sg'), hd = el('div', 'hd'), h = el('h3'), s = el('p', 's'), bt = el('div', 'bt'), fl = el('div', 'fl'), x = el('button', 'x', '✕'); sg.type = x.type = 'button'; sg.setAttribute('aria-label', '선물 상자 두드리기'); x.setAttribute('aria-label', '닫기'); x.onclick = close; hd.setAttribute('aria-live', 'polite'); hd.append(h, s); M.append(sg, fl, hd, bt, x);
  // 3D 상자는 미리 조용히 불러둠. 안 되는 기기에선 그림 상자로 대신
  var box = null, ld = null, hits = 0, busy = false, cur = '';
  function load3d() { return ld || (ld = import(A + 'xmas-box3d.js?v=1').then(function (m) { box = m.stage(sg, calm); return box; }).catch(function (e) { console.warn('3d', e); box = null; })); }
  (window.requestIdleCallback || setTimeout)(function () { setTimeout(function () { import(A + 'xmas-box3d.js?v=1').catch(function () {}); }, 1500); });
  function rewards(id) {
    var R = el('div', 'rw'), m = mult(id); LIST.forEach(function (g, i) { var a = el('a'), v = REW[g[3]] * m, b = el('b', '', '0'), im = el('img'); a.href = g[0]; a.style.setProperty('--c', g[4]); a.style.transitionDelay = calm ? '0s' : i * .11 + 's'; im.src = A + g[6] + '.webp'; im.alt = ''; a.append(im, b, el('span', '', g[1]), el('small', '', g[2] + ' · ' + g[5](m)), g[7] ? el('small', '', g[7]) : ''); R.appendChild(a);
      var t0 = performance.now() + i * 110 + 250; (function up(t) { var k = calm ? 1 : Math.max(0, Math.min(1, (t - t0) / 900)); b.textContent = '+' + Math.round(v * (1 - Math.pow(1 - k, 3))).toLocaleString(); if (k < 1) requestAnimationFrame(up); })(performance.now()); }); return R;
  }
  function draw() {
    var o = read(), n = count(o), k; cur = next(); k = cur ? kind(cur) : 'star'; hits = 0; busy = false; M.className = k; h.textContent = cur === 'gold' ? '메리 크리스마스!' : cur === 'star' ? '별 상자' : cur ? '오늘의 선물 상자' : n >= N ? '메리 크리스마스!' : '내일 또 하나 열려'; s.textContent = cur === 'gold' ? '오늘 하루만 나오는 황금 상자. 선물이 4배야.' : cur === 'star' ? '다섯 개를 다 연 사람한테만 오는 상자. 선물이 4배야.' : cur ? '게임 5개에서 쓰는 선물이 전부 들어 있어.' : n >= N ? '상자를 전부 열었어. 선물은 게임에 들어가면 자동으로 들어와.' : '상자 다섯 개를 다 열면 이 별 상자를 받아. 12월 31일까지야.';
    bt.replaceChildren(); if (cur) bt.appendChild(el('div', 'tp', '세 번 두드려서 열기')); var row = el('div', 'row'); for (var i = 1; i <= N; i++) { var d = el('div', o['b' + i] ? 'd' : cur === 'b' + i ? 'n' : ''); d.append(img('red', !!o['b' + i]), el('span', '', o['b' + i] ? '열었음' : cur === 'b' + i ? '오늘' : i + '번째')); row.appendChild(d); } var e = el('div', o.star ? 'd' : cur === 'star' ? 'n' : ''); e.append(img('star', !!o.star), el('span', '', o.star ? '열었음' : '보너스')); row.appendChild(e); bt.appendChild(row);
    sg.querySelectorAll('.fb').forEach(function (q) { q.remove(); }); load3d().then(function () { if (M.hidden) return; if (box) { box.put(k); box.start(); } else { var f = img(k); f.className = 'fb'; sg.appendChild(f); } });
  }
  function reveal(id) {
    fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on'); fanfare(mult(id) > 1); if (navigator.vibrate) navigator.vibrate([60, 40, 120]); M.classList.add('won'); h.textContent = mult(id) > 1 ? '선물 4배!' : '선물 도착!'; s.textContent = '게임에 들어가면 자동으로 받아져.';
    if (!box) { var f = sg.querySelector('.fb'); if (f) f.src = img(kind(id), true).src; } var R = rewards(id), g = el('button', 'go', next() ? '상자 하나 더 열기' : '좋아'); g.type = 'button'; g.onclick = function () { next() ? draw() : close(); }; bt.replaceChildren(R, el('br'), g); bt.querySelector('br').remove(); requestAnimationFrame(function () { requestAnimationFrame(function () { R.classList.add('on'); }); }); card(); if (window.achRender) achRender();
  }
  sg.onclick = function () {
    if (!cur || busy || hits >= 3 || !ld) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} hits++; knock(hits); if (navigator.vibrate) navigator.vibrate(18 + hits * 14); var id = cur, tp = bt.querySelector('.tp'); if (tp) tp.textContent = ['', '두 번 더', '한 번만 더', '열린다'][hits];
    if (hits < 3) { if (box) box.hit(); return; } busy = true; var o = read(); o[id] = now(); if (id[0] === 'b') o.day = kst(now()); write(o); for (var i = 0; i < 9; i++) tone(260 + i * 70, i * .08, .1, .06, 'triangle'); if (box) box.hit(function () { if (!M.hidden) reveal(id); }); else setTimeout(function () { reveal(id); }, 700);
  };
  function close() { M.hidden = true; if (box) box.stop(); document.documentElement.style.overflow = ''; card(); C.focus({ preventScroll: true }); } C.onclick = function () { M.hidden = false; document.documentElement.style.overflow = 'hidden'; draw(); sg.focus({ preventScroll: true }); }; addEventListener('keydown', function (e) { if (e.key === 'Escape' && !M.hidden) close(); }); document.addEventListener('visibilitychange', function () { if (box && !M.hidden) document.hidden ? box.stop() : box.start(); });
  card();
})();
