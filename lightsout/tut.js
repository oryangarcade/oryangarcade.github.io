// LIGHTS OUT — 첫 판 튜토리얼
'use strict';
const TUT = (() => {
  let i = -1, S = {}, L = null, okT = 0; const K2 = k => `<kbd>${k}</kbd>`;
  const nearObj = () => { let b = null, bd = 99; for (let y = Math.max(0, (P.y | 0) - 12); y < Math.min(MH, P.y + 12); y++) for (let x = Math.max(0, (P.x | 0) - 16); x < Math.min(MW, P.x + 16); x++) { const o = obj[idx(x, y)]; if (!o || !(OBJ[o.type].drop.w > 1)) continue; const d = dist(x + .5, y + .5, P.x, P.y); if (d < bd) { bd = d; b = { x: x + .5, y: y + .2 }; } } return b; };
  const cnt = t => { let n = 0; for (const s of struct) if (s && s.type === t) n++; return n; };
  const ST2 = [
    { t: '움직이기', d: () => TOUCH ? '화면 <b>왼쪽</b>을 누르고 끌면 움직여' : `${K2('W')}${K2('A')}${K2('S')}${K2('D')} 로 움직여 봐`, on: () => { S.x = P.x; S.y = P.y; S.m = 0; }, p: () => { S.m += Math.hypot(P.x - S.x, P.y - S.y); S.x = P.x; S.y = P.y; return S.m / 5; } },
    { t: '재료 모으기', d: () => (TOUCH ? '화면 <b>오른쪽</b>을 끌면 조준하고 쏴.' : '<b>마우스 클릭</b>으로 쏴.') + ' 화살표가 가리키는 물건을 부수면 <span class="wood"></span>나무가 나와. 가까이 가면 저절로 주워져', on: () => { S.w = res.w; }, p: () => (res.w - S.w) / 4, at: nearObj },
    { t: '벽 짓기', d: () => (TOUCH ? '아래에서 <b>바리케이드</b>를 누르고 지을 곳을 눌러' : `${K2('1')} 을 누르고 발전기 근처를 <b>클릭</b>해서 바리케이드를 지어`) + '. 좀비는 벽을 부수느라 시간을 뺏겨', on: () => { S.n = cnt('barr'); res.w = Math.max(res.w, 10); setCat(0); }, p: () => cnt('barr') - S.n, at: () => ({ x: gen.x + 1, y: gen.y - .6 }) },
    { t: '포탑 짓기', d: () => (TOUCH ? '건설 창을 <b>공격</b>으로 바꾸고 <b>포탑</b>을 지어' : `${K2('Z')} 로 건설 창을 <b>공격</b>으로 바꾸고, 포탑 번호를 눌러 지어`) + '. 재료는 선물로 줬어. 포탑은 지을수록 비싸져', on: () => { S.n = nTurret(); res.s = Math.max(res.s, 14); res.w = Math.max(res.w, 8); hud(); }, p: () => nTurret() - S.n, at: () => ({ x: gen.x + 1, y: gen.y - .6 }) },
    { t: '작업대에서 사기', d: () => (TOUCH ? '작업대에 가까이 가서 <b>상점</b>을 눌러' : `작업대에 가까이 가서 ${K2('E')} 를 눌러`) + '. 코인 30개를 줄 테니 마음에 드는 걸 하나 사 봐. 코인은 좀비를 잡으면 나와', on: () => { res.c += 30; S.c = res.c; hud(); }, p: () => res.c < S.c ? 1 : 0, at: () => $('shop').hidden ? { x: bench.x + .5, y: bench.y - .9 } : null },
    { t: '스킬 쓰기', d: () => `<b>${CH[P.ch].s}</b> · ${CH[P.ch].sd}. ` + (TOUCH ? '오른쪽 아래 <b>동그란 버튼</b>을 눌러' : `${K2('F')} 를 눌러 써 봐`), on: () => { $('shop').hidden = true; S.k = ST.skill; P.sk = 0; }, p: () => ST.skill - S.k },
    { t: '도구 던지기', d: () => TOUCH ? '<b>도구</b> 버튼으로 수류탄을 던져. <b>교체</b>로 다른 도구를 고를 수 있어' : `${K2('G')} 로 수류탄을 던져. ${K2('T')} 로 다른 도구를 고를 수 있어`, on: () => { P.tool = 'nade'; P.gren = Math.max(2, P.gren); S.g = P.gren; hud(); }, p: () => S.g - P.gren },
  ];
  function card() { const q = ST2[i]; $('tut').hidden = !q; if (!q) return; $('tut').innerHTML = `<div class="tuH"><small>훈련 ${i + 1} / ${ST2.length}</small><button id="tuS">건너뛰기</button></div><b>${q.t}</b><p>${q.d()}</p><div class="xpb"><i id="tuP"></i></div>`; $('tuS').onclick = () => end(true); }
  function next() { i++; okT = 0; if (i >= ST2.length) return end(false); ST2[i].on(); card(); }
  function end(skip) { i = -1; $('tut').hidden = true; META.tut = 1; saveMeta(); phaseT = Math.max(phaseT, 40); if (!skip) { banner('준비 끝', '#7affc4', '해가 지면 좀비가 온다 · 발전기를 지켜!'); SND.play('dawn'); res.w += 10; res.s += 6; hud(); } else showHint('메인 화면의 조작법에서 다시 볼 수 있어', 3); }
  return {
    get on() { return i >= 0; }, force: false,
    begin() { i = -1; $('tut').hidden = true; if (ROLE !== 'solo' || (META.tut && !this.force)) return; this.force = false; setTimeout(() => { if (running && day === 1 && phase === 'day' && ROLE === 'solo') next(); }, 1600); },
    tick(dt) { if (i < 0) return; if (day > 1 || phase !== 'day') { i = -1; $('tut').hidden = true; return; } if (okT > 0) { okT -= dt; if (okT <= 0) next(); return; } const v = clamp(ST2[i].p() || 0, 0, 1), e = $('tuP'); if (e) e.style.width = v * 100 + '%'; if (v >= 1) { okT = .9; $('tut').classList.add('ok'); setTimeout(() => $('tut').classList.remove('ok'), 850); SND.play('coin'); } },
    stop() { i = -1; $('tut').hidden = true; }, step: () => i,
    draw() { if (i < 0 || okT > 0 || !ST2[i].at) return; const q = ST2[i].at(); if (!q) return; let [x, y] = W2S(q.x, q.y); const bo = Math.sin(performance.now() / 160) * 6, m = 60, X = clamp(x, m, innerWidth - m), Y = clamp(y, X > innerWidth - 330 ? 250 : 130, innerHeight - 130), offs = X !== x || Y !== y; g.save(); g.translate(X, offs ? Y : Y - 18 + bo); if (offs) g.rotate(Math.atan2(y - Y, x - X) - Math.PI / 2); g.fillStyle = '#ffd166'; g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 14); g.lineTo(-15, -8); g.lineTo(-6, -8); g.lineTo(-6, -26); g.lineTo(6, -26); g.lineTo(6, -8); g.lineTo(15, -8); g.closePath(); g.stroke(); g.fill(); g.restore(); },
  };
})();
$('bTut').onclick = () => { $('how').hidden = true; TUT.force = true; $('bStart').click(); };
