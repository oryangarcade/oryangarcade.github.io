// LIGHTS OUT — 이야기: 무전, 기록, 마지막 밤, 엔딩
'use strict';
const HY = '문하윤';
// 아침 무전. '@' 줄은 내 캐릭터의 대답
const RADIO = {
  1: ['아, 아. 들려? 여기 방송실이야. 방송부 문하윤.', '거기 발전기, 아직 살아 있지? 그거 절대 꺼뜨리지 마.', '불이 꺼지면, 놈들이 와.', '@d1'],
  2: ['…살아 있네. 다행이다. 진짜로.', '구조 헬기가 온대. 열하루째 아침에. 그 불빛을 보고 내릴 거야.', '그러니까 열 밤만. 열 밤만 켜 두면 돼.'],
  3: ['어젯밤엔 몇 마리였어? …아니, 그냥. 세고 있어서.', '방송실 창문에서 너희 불이 보여. 이 학교에서 거기만 환해.'],
  4: ['밥은 먹었어? 나는 방송부 과자 먹었어. 이제 두 봉지 남았다.', '원래 이번 주가 축제였잖아. 첫 곡도 정해 놨는데.'],
  5: ['오늘은 큰 게 올 거야. 발소리가 달라.', '왜 다들 그쪽으로만 가냐고? …글쎄. 나도 모르겠어.'],
  6: ['어제 고마웠어. 뭐가 고맙냐고? 그냥. 버텨 준 거.', '저기, 불 하나 더 켤 수 있어? 더 밝으면… 좋을 것 같아.'],
  7: ['혹시 돌아다니다가 녹음기 주웠어?', '과학쌤 거면… 아니야. 듣지 마. 별 얘기 없어.'],
  8: ['「3조 출발. 후문 확인. 발전기 쪽으로 다 몰렸어. 지금이야, 뛰어.」', '……', '방금 거, 들렸어?'],
  9: ['그래. 말할게. 놈들은 불빛을 보고 와. 난 처음부터 알고 있었어.', '체육관에 213명이 갇혀 있었어. 밤마다 놈들이 너희한테 몰리면, 한 조씩 후문으로 내보냈어.', '너희를 미끼로 쓴 거야. 미안하다는 말로 안 되는 거 알아.', '@d9'],
  10: ['오늘 밤이 마지막 조야. 스물네 명.', '얘들만 나가면 그 불, 꺼도 돼. 아니. 꺼 줘.', '나? 난 괜찮아. ON AIR 등이 안 꺼져서, 문 앞에 놈들이 좀 있을 뿐이야.'],
};
const CALL = ['다 나갔어. 213명, 전부.', '근데 남은 놈들이 전부 그리로 가고 있어. 셀 수가 없어.', '헬기는 90초 뒤야. 불이 켜져 있으면 그걸 보고 내릴 거고, 꺼지면 못 찾고 돌아가.', '어느 쪽이든 괜찮아. 난 여기서 계속 방송할게. 지금까지 들어 줘서 고마워.'];
const VOICE = {
  leader: { d1: '3학년 2반 반장 한지우. 알았어, 여긴 내가 책임질게.', d9: '…213명. 다 나갔으면 됐어. 출석은 맞네.', b: '덕분에 배웠어. 놈들은 불만 켜면 온다는 거.' },
  track: { d1: '발전기? 오케이. 뛰는 건 자신 있어.', d9: '그럼 난 매일 밤 페이스메이커였던 거네.', b: '그거 잘 통하더라. 이번엔 우리가 써먹자. 뛰는 건 자신 있어.' },
  eng: { d1: '출력 확인했어. 아껴 쓰면 열 밤은 버텨.', d9: '그래서 더 밝게 해 달라고 했구나. …계산은 맞았네.', b: '그 방법, 효율 좋던데. 한 번만 더 쓰자. 이번엔 학교 전체로.' },
  medic: { d1: '다친 데 없어? 너, 목소리가 떨려.', d9: '213명을 살렸네. 그 말부터 해 줄게.', b: '사과는 나가서 들을게. 먼저, 불 한 번만 더 켜 줘.' },
  judo: { d1: '여긴 내가 막는다. 방송이나 계속해.', d9: '미끼치고는 오래 버텼지. 괜찮아.', b: '그래서 말인데. 이번엔 우리가 놈들을 낚자.' },
  archer: { d1: '밤눈은 밝은 편이야. 걱정 마.', d9: '…말해 줬어도, 난 남았을 거야.', b: '알아. 그러니까 이번엔 우리가 쏠 차례야.' },
  hayun: { d1: '…이상하다. 이 목소리, 나잖아.', d9: '알아. 나도 그날, 똑같이 말했으니까.', b: '이 문, 안에서는 안 열려. 그래서 이번엔 내가 밖에서 왔어.' },
  chem: { d1: '불 지키는 거면 내 전공이지.', d9: '빛에 반응한다라. 의심은 했어. 물어볼 용기가 없었지.', b: '발전기에 기름은 가득 부어 놨어. 불만 켜 주면 돼.' },
};
const RECS = [
  ['급식실에서 주운 메모', '급식실', 79, 12, '급식실 불을 켜 두고 잔 날, 아침에 보니 창문마다 손자국이 가득했다. 끄고 잔 날엔 하나도 없었다.'],
  ['야간 자율학습 감독 일지', '본관 교실', 48, 14, '22:00 소등. 교실 불을 끄니 복도가 조용해졌다. 문 앞까지 와 있던 발소리도.'],
  ['1학년의 일기', '본관 서쪽 교실', 36, 14, '창밖에 우리 반 애가 서 있었다. 교복 그대로. 나를 보는 줄 알았는데 아니었다. 천장 형광등을 보고 있었다.'],
  ['과학 선생님의 실험 노트', '과학실', 54, 47, '소리에 반응: 9마리 중 2. 냄새에 반응: 0. 손전등 빛에 반응: 9마리 중 9.'],
  ['체육관 벽의 명단', '체육관', 13, 13, '모두 213명. 하루에 스물한 명씩, 1학년부터. 나가는 시각은 방송부가 알려 준다. 발전기 쪽 애들한테는 말하지 말 것.'],
  ['경비 아저씨의 쪽지', '남쪽 후문 길', 47, 56, '후문은 발전기에서 제일 멀다. 그래서 후문이다.'],
  ['과학 선생님의 녹음', '매점 근처', 20, 34, '빛을 따라온다고 방송실 그 애한테 알려 줬다. 그 애가 물었다. "그럼, 불 켜진 데 있는 사람은요?" 나는 대답을 못 했다.'],
  ['문하윤의 방송 원고', '방송실 앞', 58, 8, '"너희 덕분에" (줄 그음) "고마워" (줄 그음) "미안해" (줄 그음). 살아 있냐고만 물어보기.'],
  ['발전기 점검표', '운동장 가운데', 52, 31, '비상 정지 레버는 뒤쪽, 길게 당길 것. 주의: 연료를 가득 채운 채 과열시키면 학교가 통째로 날아감.'],
  ['축제 큐시트', '체육관 무대', 13, 9, '첫 곡 나가기 전 멘트: "소등 시간입니다. 모두 수고하셨습니다." 하윤이 글씨로 밑줄이 두 번 그어져 있다.'],
];
const DOOR = { x: 60, y: 4 }; // 방송실 문 (본관 북동쪽 방)
const STY = (() => {
  let q = [], cur = null, ct = 0, shown = 0, seenDay = 0, rec = null, cardT = 0, FN = null, holdT = 0, noise = null, hintT = 0, nS = 0, blipT = 0;
  const el = k => $(k), me = () => VOICE[P.ch] || VOICE.leader, nameOf = () => P.ch === 'hayun' ? '나' : (CH[P.ch] || CH.leader).n;
  const say = L => { for (const t of L) q.push(t[0] === '@' ? [nameOf(), me()[t.slice(1)], 1] : [t[0] === '「' ? '녹음된 목소리' : HY, t, t[0] === '「' ? 2 : 0]); };
  function radio(dt) {
    if (!cur) { if (!q.length) { el('radio').hidden = true; return; } cur = q.shift(); ct = 0; shown = -1; el('radio').hidden = false; el('radio').className = ['', 'my', 'rec'][cur[2]]; el('rdN').textContent = cur[0]; if (cur[2] !== 1) SND.play('radio'); }
    ct += dt; const n = Math.min(cur[1].length, Math.floor(ct * 24)); if (n !== shown) { shown = n; el('rdT').textContent = cur[1].slice(0, n); blipT++; if (blipT % 3 === 0 && n < cur[1].length) SND.play('blip', cur[2] === 1 ? .5 : .8); }
    if (ct > cur[1].length / 24 + 1.5 + cur[1].length * .045) cur = null;
  }
  const clearR = () => { q = []; cur = null; el('radio').hidden = true; };
  function freeNear(x, y) { for (let r = 0; r < 9; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const X = x + a, Y = y + b; if (inMap(X, Y) && !solidAt(X, Y) && tile[idx(X, Y)] !== T.WALL && !obj[idx(X, Y)] && !struct[idx(X, Y)]) return [X + .5, Y + .5]; } return [x + .5, y + .5]; }
  function card(n) { const R = RECS[n]; el('recC').innerHTML = `<small>기록 ${n + 1} / 10</small><b>${R[0]}</b><p>${R[4]}</p><i>${TOUCH ? '누르면 닫혀' : 'E 닫기'}</i>`; el('recC').hidden = false; cardT = 5 + R[4].length * .09; }
  function gotRec(n) { rec = null; card(n); SND.play('radio'); const b = 1 << n; if (!(META.rec & b)) { META.rec = (META.rec | 0) | b; META.bdg += 10; toast(`${ico('book', 18)} 새 기록 · <b>${RECS[n][0]}</b> <i>+10 배지</i>`); checkAch(); saveMeta(); } }
  function onDay() { // 아침마다
    if (won) return; clearR(); if (RADIO[day]) say(RADIO[day]); if (!isG() && day <= 10) { const R = RECS[day - 1], [x, y] = freeNear(R[2], R[3]); rec = { x, y, n: day - 1 }; }
  }
  // ── 마지막 밤 ──
  function begin() { FN = { st: 'call', t: 90 }; clearR(); say(CALL); SND.play('siren'); banner('마지막 밤', '#ff4d5e', '헬기를 기다리거나, 불을 끄거나'); gen.hp = Math.max(gen.hp, gen.max * .6); if (isH()) hostNet(0, true); }
  function off() { // 발전기를 끔 (부서져도 같은 결과)
    if (!FN || FN.st === 'dark') return; FN = { st: 'dark', t: 0 }; gen.hp = 0; toSpawn = []; zones = []; if (!isG()) { for (const z of Z) { z.hp = Math.min(z.hp, z.max); z.dw = null; } if (Z.length > 34) Z.length = 34; for (const [x, y] of [[47, 16], [51, 15], [45, 9], [50, 6], [52, 9], [57, 9], [63, 7], [46, 20], [49, 19], [48, 12], [44, 7], [55, 6], [58, 5]]) { spawnZ('walker', 1, { x: x + .5, y: y + .5 }); } if (isH()) hostNet(0, true); }
    clearWay(); darkFx();
  }
  function clearWay() { for (let y = 3; y < 23; y++) for (let x = 45; x < 51; x++) wipe(x, y); for (let y = 6; y < 9; y++) for (let x = 43; x < 64; x++) wipe(x, y); for (let y = 4; y < 8; y++) for (let x = 58; x < 63; x++) wipe(x, y); flowDirty = true; }
  const wipe = (x, y) => { if (inMap(x, y)) { obj[idx(x, y)] = null; const s = struct[idx(x, y)]; if (s && y < 21) offStruct(idx(x, y)); } };
  function darkFx() { clearR(); SND.play('off'); shake = 1; once($('fxN'), 'open', 1300); banner('소등', '#c9c2b6', '불이 꺼졌다'); if (buildSel) selBuild(null); setTimeout(() => { if (FN) { q.push(['', '……놈들이 멈췄다.', 1]); q.push(['', '발전기에 남은 기름을 전부 부어 뒀다. 쓸 데가 있을 거다.', 1]); q.push(['', '저 멀리, 빨간 불 하나가 아직 켜져 있다.', 1]); q.push(['', '총소리는 내지 말자.', 1]); } }, 2200); }
  // ── 하윤이를 만난 뒤: 학교 불을 전부 켜고 후문까지 달리기 ──
  const EX = { x: 48, y: MH - 4 };
  let hy = null;
  function meet() { if (endOn()) return; if (isH()) NFN.toAll({ k: 'meet' }); clearR(); el('recC').hidden = true; paused = true; ENDING.play('r'); }
  function run() { ENDING.stop(); paused = false; FN = { st: 'run', t: 22 }; gen.hp = gen.max; hy = { x: DOOR.x + 1, y: DOOR.y + 1.2, a: 1.57, s: 0, tr: [] }; nS = 0; if (!isG()) { if (isH()) NFN.toAll({ k: 'run' }); for (const z of Z) { z.go = 0; z.atkT = 0; } } P.dead = 0; P.hp = P.max; clearR(); once($('fxN'), 'morn', 1900); SND.play('siren'); shake = .8; banner('학교 전체 점등', '#ffd166', '놈들이 전부 몰려온다. 후문까지 뛰어!'); q.push([HY, '남쪽 후문이야! 멈추지 마!', 0]); }
  function runT(dt) {
    dark = lerp(dark, .3, Math.min(1, dt * 7)); FN.t -= dt; const late = FN.t <= 0; setH('obj', late ? '<b>후문이 막히기 시작했다!</b><span>초록 불빛을 따라 남쪽으로 뛰어</span>' : `<b>후문까지 뛰어! ${Math.ceil(FN.t)}초</b><span>초록 불빛을 따라 남쪽으로</span>`); el('tOff').hidden = true;
    const L = isG() ? Object.values(OP).find(o => o.id !== P.id) || P : P; if (hy) { const tr = hy.tr, l = tr[tr.length - 1]; if (!l || dist(l[0], l[1], L.x, L.y) > .25) tr.push([L.x, L.y]); if (dist(hy.x, hy.y, L.x, L.y) > 9) { hy.x = L.x; hy.y = L.y; tr.length = 0; } while (tr.length > 4) { const [tx, ty] = tr[0], d = dist(tx, ty, hy.x, hy.y), v = (4.6 + tr.length * .12) * dt; if (d <= v) { hy.x = tx; hy.y = ty; tr.shift(); } else { hy.a = Math.atan2(ty - hy.y, tx - hy.x); hy.x += (tx - hy.x) / d * v; hy.y += (ty - hy.y) / d * v; hy.s += dt * 9; } if (d > v) break; } }
    if (isG()) return; gen.hp = gen.max; nS -= dt; if (nS <= 0 && Z.length < 50) { nS = .55; const hs = 3 * DIFF[diff].hp, G = gates.filter(q => late || q.sy !== -1 || q.x0 !== 46); for (const t of waveList(9, 3).slice(0, 3)) { const q = pick(G); spawnZ(t, hs, { x: rnd(q.x0 + .5, q.x1 + .5) + q.sx * .6, y: rnd(q.y0 + .5, q.y1 + .5) + q.sy * .6 }); } }
    for (const p of allP()) if (p.dead <= 0 && p.y > MH - 5.2 && p.x > 44.5 && p.x < 51.5) { end('b'); return; }
  }
  const LIT = [[36, 7], [48, 7], [60, 7], [36, 14], [48, 14], [60, 14], [13, 9], [13, 16], [79, 8], [79, 13], [54, 47], [20, 36], [43, 60]];
  function drawHy() { if (!hy || !FN || FN.st !== 'run') return; const [px, py] = W2S(hy.x, hy.y), s = SC, w = Math.sin(hy.s) * .1; g.save(); g.translate(px, py); g.drawImage(SPR('0,0,0', .5, .5), -s * .5, -s * .4, s, s * .9); g.rotate(hy.a); g.fillStyle = '#23232a'; g.beginPath(); g.ellipse(w * s * 1.3, -s * .11, s * .12, s * .07, 0, 0, 7); g.ellipse(-w * s * 1.3, s * .11, s * .12, s * .07, 0, 0, 7); g.fill(); g.fillStyle = '#e8e4da'; g.beginPath(); g.ellipse(0, 0, s * .18, s * .27, 0, 0, 7); g.fill(); outl(g, .035); g.fillStyle = '#c8303e'; g.fillRect(s * .06, -s * .04, s * .1, s * .08); g.fillStyle = '#2a1c1a'; g.beginPath(); g.ellipse(-s * .13, 0, s * .2, s * .16, 0, 0, 7); g.fill(); g.beginPath(); g.arc(s * .03, 0, s * .17, 0, 7); g.fill(); outl(g, .03); g.strokeStyle = '#e01e26'; g.lineWidth = s * .05; g.beginPath(); g.moveTo(s * .03, -s * .18); g.lineTo(s * .03, s * .18); g.stroke(); g.fillStyle = '#e01e26'; g.beginPath(); g.arc(s * .03, -s * .18, s * .055, 0, 7); g.arc(s * .03, s * .18, s * .055, 0, 7); g.fill(); g.restore(); drawT(HY, px, py - s * .55, Math.round(s * .24), '#ffb3b8', 3); }
  function end(w) { if (endOn()) return; FN = null; won = true; clearR(); el('recC').hidden = true; if (isH()) NFN.toAll({ k: 'end', w }); day = 11; paused = true; ENDING.play(w); }
  const endOn = () => ENDING.on;
  function tick(dt) { // 나·손님 공통, 멈춤이 아닐 때만 불림
    if (phase === 'day' && seenDay !== day && !TUT.on && (META.tut || ROLE !== 'solo' || day > 1)) { seenDay = day; onDay(); } radio(dt);
    if (cardT > 0) { cardT -= dt; if (cardT <= 0) el('recC').hidden = true; }
    if (rec && P.dead <= 0 && dist(P.x, P.y, rec.x, rec.y) < .9) { const n = rec.n; if (isG()) NFN.ev({ k: 'rec', n }); else if (isH()) NFN.toAll({ k: 'rec', n }); gotRec(n); }
    hintT -= dt; if (!FN && hintT <= 0 && P.dead <= 0 && dist(P.x, P.y, DOOR.x + 1, DOOR.y + .6) < 1.7) { hintT = 9; showHint('방송실. 안에서 잠겨 있다. 문틈으로 빨간 불이 새어 나온다', 3.5); }
    const O = el('obj'); if (!FN) { O.hidden = true; el('tOff').hidden = true; return; } O.hidden = false;
    if (FN.st === 'dark') { dark = lerp(dark, .985, Math.min(1, dt * 2)); setH('obj', '<b>빨간 불을 향해 조용히 걸어가</b><span>총을 쏘면 소리 듣고 몰려와</span>'); el('tOff').hidden = true; if (!isG()) for (const p of allP()) if (p.dead <= 0 && dist(p.x, p.y, DOOR.x + 1, DOOR.y + .8) < 1.35) { meet(); return; } return; }
    if (FN.st === 'run') return runT(dt);
    FN.t -= dt; const nr = P.dead <= 0 && dist(P.x, P.y, clamp(P.x, gen.x, gen.x + 2), clamp(P.y, gen.y, gen.y + 2)) < 1.5; setH('obj', `<b>헬기 도착까지 ${Math.max(0, Math.ceil(FN.t))}초</b><span>기다린다 · 아니면 발전기에서 ${TOUCH ? '버튼을' : '<kbd>E</kbd>를'} 길게 눌러 불을 끈다</span>`); el('tOff').hidden = !(TOUCH && nr);
    if (nr && (K.KeyE || el('tOff').dataset.d)) { holdT += dt; if (holdT > 2.4) { holdT = 0; if (isG()) NFN.ev({ k: 'off' }); else { if (isH()) NFN.toAll({ k: 'off' }); off(); } return; } } else holdT = Math.max(0, holdT - dt * 3);
    if (isG()) return; nS -= dt; if (nS <= 0 && Z.length < 50) { nS = FN.t > 60 ? 1 : FN.t > 30 ? .8 : .62; const hs = (1 + .18 * 9 + .015 * 81) * (1 + .2 * (allP().length - 1)) * DIFF[diff].hp; for (const t of waveList(9, 2).slice(0, 2)) spawnZ(t, hs); } if (FN.t <= 0) end('a');
  }
  function darkZ(z, dt) { // 불이 꺼진 뒤의 좀비: 멍하니 서 있다가 소리에만 반응
    z.atkT -= dt; z.hitT -= dt; z.wob += dt * (z.go > 0 ? z.spd * 3 : .5); if (z.burn > 0) z.burn = 0; if (z.dw == null) { z.dw = rnd(1, 6); z.go = 0; z.da = z.ang; }
    let sp = 0, a = z.da; if (noise && dist(z.x, z.y, noise.x, noise.y) < 11 && noise.k !== z.nk) { z.nk = noise.k; z.go = 4.5; z.nx = noise.x; z.ny = noise.y; }
    for (const p of allP()) if (p.dead <= 0) { const d = dist(p.x, p.y, z.x, z.y); if (d < z.r + .48) { z.go = 1.6; z.nx = p.x; z.ny = p.y; if (z.atkT <= 0) { z.atkT = 1.1; if (p === P) hurtP(16, z); else NFN.to(p.id, { k: 'hurt', d: 16, x: r1(z.x), y: r1(z.y) }); } } }
    if (z.go > 0) { z.go -= dt; a = Math.atan2(z.ny - z.y, z.nx - z.x); sp = dist(z.nx, z.ny, z.x, z.y) > .4 ? 2.5 : 0; if (z.go <= 0) z.da = a; } else { z.dw -= dt; if (z.dw <= 0) { z.dw = rnd(3, 8); z.da = Math.random() * 6.283; } sp = z.dw < 1 ? .3 : 0; }
    z.ang += Math.atan2(Math.sin(a - z.ang), Math.cos(a - z.ang)) * Math.min(1, dt * 3); z.vx = Math.cos(a) * sp; z.vy = Math.sin(a) * sp; const R = z.r; z.r = Math.min(R, .46); moveCircle(z, z.x + z.vx * dt, z.y + z.vy * dt); z.r = R; if (z.hp <= 0) return;
  }
  // ── 그리기 ──
  function drawDoor() { const [px, py] = W2S(DOOR.x, DOOR.y - 1); if (px < -200 || py < -200 || px > innerWidth + 100 || py > innerHeight + 100) return; const c = g; c.save(); c.translate(px, py); c.scale(SC, SC); rr(c, .15, .1, 1.7, .95, .04, '#2b2f3a'); rr(c, .24, .2, .74, .85, .03, '#59402c'); rr(c, 1.02, .2, .74, .85, .03, '#59402c'); c.fillStyle = 'rgba(255,40,50,.55)'; c.fillRect(.97, .22, .06, .82); cir(c, .9, .64, .045, '#d8c08a'); cir(c, 1.1, .64, .045, '#d8c08a'); const b = .72 + Math.sin(performance.now() / 700) * .28; rr(c, .52, -.28, .96, .32, .05, '#1a0c0e'); rr(c, .57, -.23, .86, .22, .03, `rgba(255,${38 + b * 30 | 0},50,${b})`); c.fillStyle = '#fff2ee'; c.font = "900 .16px 'Noto Sans KR',sans-serif"; c.textAlign = 'center'; c.fillText('ON AIR', 1, -.06); c.restore(); }
  function drawRec() { if (!rec) return; const [px, py] = W2S(rec.x, rec.y), t = performance.now() / 1000, y = py + Math.sin(t * 2.6) * SC * .06; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55 + Math.sin(t * 4) * .2; g.drawImage(SPR('120,220,255'), px - SC, y - SC, SC * 2, SC * 2); g.restore(); g.save(); g.translate(px, y); g.scale(SC, SC); rr(g, -.24, -.16, .48, .32, .05, '#20242e'); g.strokeStyle = '#8fdcff'; g.lineWidth = .03; g.stroke(); cir(g, -.1, -.02, .07, '#cfeaff'); cir(g, .1, -.02, .07, '#cfeaff'); g.fillStyle = '#ff3b46'; g.fillRect(-.05, .08, .1, .04); g.restore(); }
  function light() { // 소등 상태의 빛: 내 주변만 겨우, 그리고 ON AIR
    const w = light0.width, h = light0.height, k = w / innerWidth, S = SPR('0,0,0', .55, .7), L = (x, y, r, a) => { const [px, py] = W2S(x, y), R = r * SC * k; lg.globalAlpha = a; lg.drawImage(S, px * k - R, py * k - R, R * 2, R * 2); };
    lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1; lg.clearRect(0, 0, w, h); lg.fillStyle = `rgba(3,4,12,${dark})`; lg.fillRect(0, 0, w, h); lg.globalCompositeOperation = 'destination-out'; if (P.dead <= 0) L(P.x, P.y, 3.1, .62); for (const p of Object.values(OP)) if (p.dead <= 0) L(p.x, p.y, 2.2, .45); L(DOOR.x + 1, DOOR.y + .4, 5, .8); for (const f of flashes) L(f.x, f.y, 4 * f.s, .9); lg.globalAlpha = 1; lg.globalCompositeOperation = 'source-over'; g.drawImage(light0, 0, 0, innerWidth, innerHeight);
  }
  function glowD() { const n = Math.max(.25, dark), b = .75 + Math.sin(performance.now() / 700) * .25; glowG(DOOR.x + 1, DOOR.y - .8, STY.dk ? 7 : 3.2, '255,30,40', (STY.dk ? .6 : .4) * n * b); }
  function over() { // 화면 위에 덧그림: 레버 당기는 고리, 방향 화살표
    if (holdT > 0) { const [px, py] = W2S(gen.x + 1, gen.y + 1); g.save(); g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.arc(px, py, SC * .9, 0, 7); g.stroke(); g.strokeStyle = '#ff3b46'; g.beginPath(); g.arc(px, py, SC * .9, -1.571, -1.571 + 6.283 * Math.min(1, holdT / 2.4)); g.stroke(); g.restore(); }
    const t = STY.dk ? [DOOR.x + 1, DOOR.y, '255,50,60'] : STY.run ? [EX.x, EX.y + 2, '60,255,140'] : null; if (t) { const [px, py] = W2S(t[0], t[1]); if (px < 40 || py < 40 || px > innerWidth - 40 || py > innerHeight - 40) { const a = Math.atan2(py - innerHeight / 2, px - innerWidth / 2), R = Math.min(innerWidth, innerHeight) * .42, X = innerWidth / 2 + Math.cos(a) * R, Y = innerHeight / 2 + Math.sin(a) * R; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5 + Math.sin(performance.now() / 500) * .3; g.drawImage(SPR(t[2]), X - 38, Y - 38, 76, 76); g.restore(); } }
  }
  const light0 = light_();
  return {
    begin0() { q = []; cur = null; seenDay = 0; rec = null; cardT = 0; FN = null; holdT = 0; noise = null; hy = null; ENDING.stop(); for (const k of ['radio', 'recC', 'obj', 'tOff']) el(k).hidden = true; for (let y = 4; y < 6; y++) for (let x = 60; x < 62; x++) obj[idx(x, y)] = null; },
    dump: () => ({ rec, seenDay }), load(o) { rec = o.rec; seenDay = o.seenDay; },
    tick, darkZ, light, over, drawDoor, drawRec, drawHy, glowD, run0: run, meet, lit: () => STY.run ? LIT : [], card, off, end, begin,
    hold() { if (day !== 10 || won) return false; if (!FN) begin(); return true; },
    save() { if (!FN) return false; if (FN.st === 'run') { gen.hp = gen.max; return true; } if (FN.st !== 'dark') { if (isH()) NFN.toAll({ k: 'off' }); off(); } return true; },
    useE() { if (cardT > 0) { cardT = 0; el('recC').hidden = true; return true; } return !!FN; },
    noise(x, y) { if (this.dk) noise = { x, y, k: Math.random() }; },
    get dk() { return !!FN && FN.st === 'dark'; }, get fin() { return !!FN; }, get run() { return !!FN && FN.st === 'run'; }, get rec() { return rec; }, get FN() { return FN; },
    net() { return FN ? [{ call: 1, dark: 2, run: 3 }[FN.st], Math.round(FN.t)] : 0; }, netRec() { return rec ? [Math.round(rec.x * 10), Math.round(rec.y * 10), rec.n] : 0; },
    snap(s) { if (s.rc) { if (!rec || rec.n !== s.rc[2]) rec = { x: s.rc[0] / 10, y: s.rc[1] / 10, n: s.rc[2] }; } else rec = null; if (s.fn && s.fn[0] === 3) { if (!STY.run && !ENDING.on && !won) run(); else if (STY.run) FN.t = s.fn[1]; return; } if (s.fn && !FN && !won) { begin(); if (s.fn[0] === 2) off(); } if (s.fn && FN && FN.st === 'call') { FN.t = s.fn[1]; if (s.fn[0] === 2) off(); } },
    ev(e) { if (e.k === 'rec') { if (rec && rec.n === e.n) { NFN.toAll({ k: 'rec', n: e.n }); gotRec(e.n); } return true; } if (e.k === 'off') { if (FN && FN.st === 'call') { NFN.toAll({ k: 'off' }); off(); } return true; } return false; },
    to(e) { if (e.k === 'rec') { if (!(rec == null && cardT > 0)) gotRec(e.n); return true; } if (e.k === 'off') { if (!FN) begin(); off(); return true; } if (e.k === 'end') { end(e.w); return true; } if (e.k === 'meet') { meet(); return true; } if (e.k === 'run') { run(); return true; } if (e.k === 'cont') { ENDING.stop(); paused = false; won = true; payRun(true); return true; } return false; },
    cont() { // 끝난 뒤 무한 모드
      ENDING.stop(); $('perk').hidden = true; paused = false; won = true; payRun(true); Z = []; toSpawn = []; gen.hp = gen.max; day = 11; if (isH()) NFN.toAll({ k: 'cont' }); startDay(false); q.push([HY, '무전이 왔어. 다른 학교에도 갇힌 애들이 있대.', 0]); q.push([nameOf(), '그럼 거기도 불을 켜 주러 가자.', 1]); banner('다음 학교', '#ffd166', '이번엔 알고 켜는 불이다');
    },
  };
})();
function light_() { return light; }
$('recC').onclick = () => STY.useE(); { const b = $('tOff'); b.addEventListener('pointerdown', e => { e.preventDefault(); b.dataset.d = 1; }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, () => { delete b.dataset.d; }); }
