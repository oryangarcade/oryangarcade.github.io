/* 오량 아케이드 공용 트래커: 방문 통계(관리자용) + 업적용 로컬 기록. 개인정보는 보내지 않음. */
(function () {
  try {
    var P = location.pathname.replace(/index\.html$/, '');
    var page = P === '/' ? 'vp' : P.indexOf('/phone') === 0 ? 'vph' : P.indexOf('/survivor') === 0 ? 'vs' : P.indexOf('/magum') === 0 ? 'vm' : P.indexOf('/yaja') === 0 ? 'vy' : P.indexOf('/beat') === 0 ? 'vb' : P.indexOf('/stella') === 0 ? 'vst' : P.indexOf('/lightsout') === 0 ? 'vlo' : P.indexOf('/squad') === 0 ? 'vsq' : P.indexOf('/drowned') === 0 ? 'vdr' : null;
    if (!page) return;
    var kst = new Date(Date.now() + 9 * 3600e3);
    var day = String(kst.getUTCFullYear() * 10000 + (kst.getUTCMonth() + 1) * 100 + kst.getUTCDate());
    var hr = kst.getUTCHours();

    // 업적용 로컬 기록 (같은 사이트라 메인에서 읽을 수 있음)
    var A = {};
    try { A = JSON.parse(localStorage.getItem('oa-ach') || '{}') || {}; } catch (e) { A = {}; }
    A.vis = A.vis || {};
    if (page !== 'vp') A.vis[page] = 1;
    if (page !== 'vp') { A.rec = (A.rec || []).filter(function (x) { return x[0] !== page; }); A.rec.unshift([page, Date.now()]); A.rec = A.rec.slice(0, 5); }
    A.days = A.days || [];
    if (A.days.indexOf(day) < 0) { A.days.push(day); if (A.days.length > 60) A.days = A.days.slice(-60); }
    if (hr < 4) A.night = 1;
    localStorage.setItem('oa-ach', JSON.stringify(A));

    // 방문 통계: 하루에 페이지당 한 번만 셈 (새로고침 폭탄 방지)
    function count(page) {
      var seenKey = 'oa-st-' + day;
      var seen = {};
      try { seen = JSON.parse(sessionStorage.getItem(seenKey) || localStorage.getItem(seenKey) || '{}') || {}; } catch (e) { seen = {}; }
      if (seen[page]) return;
      var firstToday = !Object.keys(seen).length;
      seen[page] = 1;
      localStorage.setItem(seenKey, JSON.stringify(seen));
      // 지난 날짜 키 정리
      for (var i = localStorage.length - 1; i >= 0; i--) { var k = localStorage.key(i); if (k && k.indexOf('oa-st-') === 0 && k !== seenKey) localStorage.removeItem(k); }

      var F = [{ fieldPath: 'v', increment: { integerValue: '1' } }, { fieldPath: page, increment: { integerValue: '1' } }];
      if (firstToday) F.push({ fieldPath: 'u', increment: { integerValue: '1' } });
      var base = 'projects/oryang-survivor/databases/(default)/documents';
      var body = JSON.stringify({ writes: [{ transform: { document: base + '/stats/' + day, fieldTransforms: F } }] });
      fetch('https://firestore.googleapis.com/v1/' + base + ':commit?key=AIzaSyCJ7wGfuP_FYKgtJAn3VS0PTrK4yapkKtM', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true
      }).catch(function () {});
    }
    count(page);
    // 달밤마트는 게임 쪽에 통계가 안 붙어 있어서 로비에서 누를 때 셈 (나머지 바깥 게임은 kit/visit.js)
    if (page === 'vp') ['click', 'auxclick'].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        var a = e.button < 2 && e.target.closest && e.target.closest('a[href*="gosudalcong.github.io/dalbammart"]');
        if (a) try { count('vdb'); } catch (x) {}
      }, true);
    });
  } catch (e) {}
})();
