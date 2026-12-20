/* 오량 아케이드 공유: 폰은 공유창(카톡 등), PC는 링크 복사 */
(function () {
  'use strict';
  function toast(m) {
    var t = document.getElementById('oaShareToast');
    if (!t) {
      t = document.createElement('div'); t.id = 'oaShareToast';
      t.style.cssText = 'position:fixed;left:50%;bottom:calc(28px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:99999;background:rgba(30,20,56,.96);color:#fff;border:1px solid #5a4a9a;padding:10px 18px;border-radius:999px;font:700 13px "Noto Sans KR",system-ui,sans-serif;opacity:0;transition:opacity .25s;pointer-events:none;white-space:nowrap';
      document.body.appendChild(t);
    }
    t.textContent = m; t.style.opacity = '1'; clearTimeout(t._h); t._h = setTimeout(function () { t.style.opacity = '0'; }, 2200);
  }
  function copy(s) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(s);
    return new Promise(function (ok, no) {
      try { var a = document.createElement('textarea'); a.value = s; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); ok(); } catch (e) { no(e); }
    });
  }
  /* oaShare({title, text, url}) */
  window.oaShare = function (o) {
    o = o || {}; var url = o.url || location.origin + location.pathname, text = o.text || '', title = o.title || document.title;
    var mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
    if (navigator.share && mobile) { navigator.share({ title: title, text: text, url: url }).catch(function () {}); return; }
    copy((text ? text + ' ' : '') + url).then(function () { toast('🔗 링크 복사했어! 카톡에 붙여넣기 ㄱㄱ'); }, function () { toast('복사 실패 — 주소창 링크를 복사해줘'); });
  };
})();
