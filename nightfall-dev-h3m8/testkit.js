// 테스트 주소에서만: 마지막 밤부터 시작 (기록·랭킹·클라우드에 저장 안 됨)
'use strict';
let TST = null;
if (/-dev-/.test(location.pathname)) {
  const _save = saveMeta, _rank = CLD.rank.bind(CLD), _ng = newGame; let go = false;
  saveMeta = function () { if (!TST) _save(); }; CLD.rank = async function (c) { if (!TST) return _rank(c); };
  const back = () => { if (TST) { META = JSON.parse(TST); TST = null; } };
  newGame = function (s) { if (!go) back(); _ng(s); };
  const _title = toTitle; toTitle = function () { back(); _title(); };
  const start = () => {
    $('recM').hidden = true; back(); TST = JSON.stringify(META); META.tut = 1; go = true; try { $('bStart').click(); } finally { go = false; }
    TUT.stop(); day = 10; res = { w: 80, s: 80, c: 150 }; P.own.ar = P.own.shotgun = 1; P.lv.ar = 6; P.lv.shotgun = 3; P.ammo.ar = WEAP.ar.mag; P.ammo.shotgun = WEAP.shotgun.mag; P.w = 'ar'; P.max += 60; P.hp = P.max; P.gren = 5; tm.tur = 3; tm.shock = 1;
    for (const [t, a, b, lv] of [['turret', -3, -2, 3], ['turret', 4, -2, 3], ['turret', -3, 4, 3], ['turret', 4, 4, 3], ['turret', 6, 1, 3], ['lamp', -5, 1, 1], ['lamp', 2, 6, 1], ...[-6, -5, -4, 5, 6, 7].flatMap(x => [['steel', x, 7, 2], ['steel', x, -4, 2]])]) { const x = gen.x + a, y = gen.y + b; if (!inMap(x, y) || solidAt(x, y) || struct[idx(x, y)]) continue; const hp = BK[t].hp * 1.6 ** (lv - 1); putStruct({ type: t, hp, max: hp, hitT: 0, ang: 0, fireT: 0, born: 1, lv }, x, y, 0); }
    phase = 'night'; phaseT = 0; toSpawn = []; Z = []; dark = .6; flowDirty = true; hud(); buildBar(); STY.begin();
  };
  const b = document.createElement('button'); b.id = 'bLast'; b.className = 'big'; b.innerHTML = '마지막 밤부터 시작<small>테스트용 · 기록이랑 랭킹에 저장 안 됨</small>'; b.onclick = start; $('rcL').before(b);
}
