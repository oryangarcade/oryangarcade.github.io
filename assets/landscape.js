/* 오량 아케이드: 폰에서 게임 중 세로면 "가로로 돌려줘" 안내 (+ 안드로이드는 버튼 한 번에 전체화면·가로 고정)
   사용: oaLand({ playing: () => 게임중인지, pause: () => 일시정지 }) */
(function () {
  'use strict';
  window.oaLand = function (o) {
    var touch = false;
    try { touch = matchMedia('(pointer:coarse)').matches; } catch (e) {}
    if (!touch) return;
    var skip = false; try { skip = sessionStorage.getItem('oa-land-skip') === '1'; } catch (e) {}
    var canLock = !!(screen.orientation && screen.orientation.lock && document.documentElement.requestFullscreen);
    var ov = document.createElement('div'); ov.id = 'oaLand'; ov.hidden = true;
    ov.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(6,4,12,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;color:#fff;font-family:"Noto Sans KR",system-ui,sans-serif';
    var ic = document.createElement('div'); ic.textContent = '📱'; ic.style.cssText = 'font-size:64px;animation:oaRot 1.6s ease-in-out infinite';
    var t = document.createElement('div'); t.innerHTML = '<b style="font-size:20px">폰을 가로로 돌려줘</b><br><span style="font-size:14px;opacity:.75;line-height:1.7">가로로 하면 화면이 훨씬 넓게 보여.<br>돌리면 일시정지 화면에서 이어서 하면 돼.</span>';
    var bs = 'font:900 15px "Noto Sans KR",sans-serif;padding:12px 22px;border-radius:999px;cursor:pointer;';
    var go = document.createElement('button'); go.textContent = '↻ 가로 모드로 전환'; go.style.cssText = bs + 'border:0;background:linear-gradient(90deg,#ff3ad0,#7a3aff);color:#fff;box-shadow:0 0 20px rgba(255,58,208,.5)';
    var no = document.createElement('button'); no.textContent = '세로로 할래'; no.style.cssText = bs + 'border:1px solid rgba(255,255,255,.3);background:transparent;color:#ddd;font-size:13px;padding:9px 18px';
    if (!canLock) go.style.display = 'none';
    var st = document.createElement('style'); st.textContent = '@keyframes oaRot{0%,20%{transform:rotate(0)}50%,80%{transform:rotate(-90deg)}100%{transform:rotate(0)}}#oaLand[hidden]{display:none!important}';
    ov.append(ic, t, go, no); document.head.appendChild(st); document.body.appendChild(ov);
    go.onclick = function () {
      document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(function () { return screen.orientation.lock('landscape'); })
        .then(function () { ov.hidden = true; }).catch(function () { go.textContent = '폰을 직접 돌려줘'; });
    };
    no.onclick = function () { skip = true; try { sessionStorage.setItem('oa-land-skip', '1'); } catch (e) {} ov.hidden = true; };
    var shown = false;
    setInterval(function () {
      var portrait = innerHeight > innerWidth * 1.05, playing = false;
      try { playing = !!o.playing(); } catch (e) {}
      var want = !skip && portrait && playing;
      if (want && !shown) { shown = true; ov.hidden = false; try { o.pause && o.pause(); } catch (e) {} }
      else if (!want && shown) { shown = false; ov.hidden = true; }
    }, 400);
  };
})();
