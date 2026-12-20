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

    '@media (prefers-reduced-motion: reduce){.xmLights i{animation:none}}'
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

  function init() {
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
