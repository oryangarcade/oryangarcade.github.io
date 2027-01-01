/* 오량 아케이드 방문 통계 (다른 주소에 있는 게임용). 개인정보는 보내지 않는다.
   kit/login.js를 쓰는 게임은 자동으로 붙는다. 따로 쓸 때:
   <script async src="https://oryangarcade.github.io/kit/visit.js" data-game="lastline"></script>
   새 게임은 아래 GAMES와 admin/index.html의 PG에 추가한다. */
(() => {
  try {
    const GAMES = { // 통계 칸, 실제 주소
      jumptower: ['vjt', 'gosudalcong.github.io/jumptower/'],
      corebreaker: ['vcb', 'gosudalcong.github.io/corebreaker/'],
      dalbammart: ['vdb', 'gosudalcong.github.io/dalbammart/'],
      lastline: ['vll', 'lastlineseoul.github.io/']
    };
    const id = document.currentScript.dataset.game, g = GAMES[id];
    if (!g || !(location.host + location.pathname).startsWith(g[1])) return; // 테스트 주소는 안 셈
    const fromLobby = document.referrer.startsWith('https://oryangarcade.github.io');
    if (id === 'dalbammart' && fromLobby) return; // 로비에서 누를 때 assets/track.js가 이미 셈

    // 한국 날짜 기준, 하루에 게임당 한 번만
    const k = new Date(Date.now() + 9 * 3600e3);
    const day = String(k.getUTCFullYear() * 10000 + (k.getUTCMonth() + 1) * 100 + k.getUTCDate());
    const key = 'oa-st-' + day, seen = JSON.parse(localStorage.getItem(key) || '{}') || {};
    if (seen[g[0]]) return;
    const first = !Object.keys(seen).length;
    seen[g[0]] = 1;
    localStorage.setItem(key, JSON.stringify(seen));
    for (const o of Object.keys(localStorage)) if (o.startsWith('oa-st-') && o !== key) localStorage.removeItem(o);

    const fields = ['v', g[0]];
    if (first && !fromLobby) fields.push('u'); // 로비를 거친 사람은 거기서 방문자로 이미 셈
    const base = 'projects/oryang-survivor/databases/(default)/documents';
    fetch('https://firestore.googleapis.com/v1/' + base + ':commit?key=AIzaSyCJ7wGfuP_FYKgtJAn3VS0PTrK4yapkKtM', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
      body: JSON.stringify({ writes: [{ transform: { document: base + '/stats/' + day, fieldTransforms: fields.map(f => ({ fieldPath: f, increment: { integerValue: '1' } })) } }] })
    }).catch(() => {});
  } catch (e) {}
})();
