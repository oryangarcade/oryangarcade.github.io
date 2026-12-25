// LIGHTS OUT — 성장·저장·로그인·메뉴·HUD
'use strict';
const META0 = () => ({ v: 1, xp: 0, bdg: 0, ch: { leader: 1, track: 1, eng: 1 }, sel: 'leader', best: 0, bd: 1, kills: 0, runs: 0, wins: 0, seen: {}, ach: {}, at: 0 });
// 깨진 저장이 와도 켜지게: 모양이 다른 값은 기본값으로
const metaFix = m => { const f = META0(), r = Object.assign({}, f, m); for (const k in f) { const a = f[k], b = r[k]; if (typeof a === 'number' ? !Number.isFinite(b) : typeof a !== typeof b || !b) r[k] = a; } if (r.xg && !Array.isArray(r.xg)) r.xg = []; if (r.end && typeof r.end !== 'object') r.end = {}; if (!r.ch[r.sel]) r.sel = 'leader'; return r; };
let META = META0();
try { const m = JSON.parse(localStorage.getItem('nf-meta') || 'null'); if (m && m.v === 1) META = metaFix(m); else META.best = +localStorage.getItem('nf-best') || 0; } catch (e) {}
const lvOf = xp => Math.floor(Math.sqrt(Math.max(0, xp) / 40)) + 1, xpAt = l => 40 * (l - 1) * (l - 1);
function saveMeta() { META.at = Date.now(); try { localStorage.setItem('nf-meta', JSON.stringify(META)); } catch (e) {} CLD.push(); }
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = t; $('toasts').appendChild(d); setTimeout(() => d.classList.add('off'), 2800); setTimeout(() => d.remove(), 3300); }
const esc = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
// ───────────────── 업적 ─────────────────
const ACH = [
  ['n1', '첫날 밤', '첫 번째 밤 버티기', 10, () => META.best >= 1], ['n5', '교장실 탈출', '다섯 번째 밤 버티기', 40, () => META.best >= 5], ['n10', '구조 신호', '10일 버티고 탈출하기', 120, () => META.wins >= 1], ['n15', '끝나지 않는 밤', '15번째 밤 버티기', 200, () => META.best >= 15],
  ['k100', '청소 당번', '좀비 100마리 처치', 15, () => META.kills >= 100], ['k1000', '전교 청소', '좀비 1,000마리 처치', 60, () => META.kills >= 1000], ['k5000', '전설의 선도부', '좀비 5,000마리 처치', 200, () => META.kills >= 5000],
  ['b1', '교장 면담', '교장 쓰러뜨리기', 40, () => META.seen.boss >= 1], ['b2', '오늘 급식 뭐야', '급식 대왕 쓰러뜨리기', 80, () => META.seen.boss2 >= 1], ['all', '도감 완성', '모든 좀비를 한 번씩 처치', 100, () => Object.keys(ZINFO).every(k => META.seen[k])],
  ['hard', '진짜 생존자', '어려움에서 5일 버티기', 100, () => META.hard >= 5], ['ch5', '단체 사진', '캐릭터 5명 모으기', 50, () => Object.keys(META.ch).length >= 5], ['endA', '불빛', '헬기를 타고 떠나기', 30, () => !!META.end?.a], ['endB', '소등', '불을 끄고 걸어 나가기', 80, () => !!META.end?.b], ['rec', '남겨진 목소리', '기록 10개 모두 모으기', 100, () => (META.rec | 0) === 1023],
  ['nob', '손맛', '방망이로 좀비 50마리 처치', 40, () => (META.bat | 0) >= 50],
];
function checkAch() { for (const [id, n, , r, f] of ACH) if (!META.ach[id] && f()) { META.ach[id] = 1; META.bdg += r; toast(`${ico('star', 18)} 업적 달성 · <b>${n}</b> <i>+${r} 배지</i>`); SND.play('dawn'); } }
// 판이 끝날 때(또는 나갈 때) 보상
function payRun(win) {
  if (!ST || ST.t0 === 0) return null; const n = Math.max(0, day - 1), k = ST.by[P.id] | 0, dn = Math.max(0, n - (ST.pn | 0)), dk = Math.max(0, k - (ST.pk | 0)); ST.pn = n; ST.pk = k; const w = win && !ST.pw ? 1 : 0; if (w) { ST.pw = 1; META.wins++; }
  const B = Math.round((dn * 8 + dk / 12 + w * 80) * DIFF[diff].b), X = Math.round((dn * 30 + dk + w * 250) * DIFF[diff].b), l0 = lvOf(META.xp); META.bdg += B; META.xp += X; if (n > META.best) { META.best = n; META.bd = diff; } if (diff === 2 && n > (META.hard | 0)) META.hard = n;
  const l1 = lvOf(META.xp); if (l1 > l0) { META.bdg += (l1 - l0) * 15; toast(`${ico('spd', 18)} 레벨 업! <b>Lv.${l1}</b> <i>+${(l1 - l0) * 15} 배지</i>`); } checkAch(); saveMeta(); CLD.rank(); return { B, X, l0, l1 };
}
function showResult(win) {
  const r = payRun(win) || { B: 0, X: 0 }, s = Math.round((Date.now() - ST.t0) / 1000), l = lvOf(META.xp), a = xpAt(l), b = xpAt(l + 1);
  $('overT').textContent = win ? '살아서 나왔다' : '발전기 파괴'; $('over').classList.toggle('win', !!win);
  const cell = (n, v) => `<div><small>${n}</small><b>${v}</b></div>`, team = ROLE !== 'solo' ? `<div class="rT">${allP().map(q => `<span><i style="background:${PCOL[q.c || 0][0]}"></i>${esc(q.n || '생존자')} <b>${ST.by[q.id] | 0}</b></span>`).join('')}</div>` : '';
  $('overS').innerHTML = `<div class="rG">${cell('버틴 밤', day - 1)}${cell('내 처치', ST.by[P.id] | 0)}${cell('팀 처치', kills)}${cell('건설', ST.built)}${cell('스킬 사용', ST.skill)}${cell('시간', (s / 60 | 0) + '분 ' + s % 60 + '초')}</div>${team}<div class="rX"><span>Lv.${l}</span><div class="xpb"><i style="width:${(META.xp - a) / (b - a) * 100}%"></i></div><span>+${r.X} XP</span></div><div class="rB">${ico('badge', 20)} +${r.B} 배지 <small>보유 ${META.bdg}</small></div><div class="rN">최고 기록 ${META.best}밤 · 난이도 ${DIFF[diff].n}</div>`;
  if (!win && day <= 10) $('overS').insertAdjacentHTML('beforeend', '<p class="odd">이상하다. 불이 꺼지자, 놈들이 발길을 돌렸다.</p>');
  $('over').hidden = false; $('hud').hidden = true;
}
function onDawn(first) { if (first || isG()) return; if (day - 1 > META.best) { META.best = day - 1; META.bd = diff; } checkAch(); saveMeta(); }
// ───────────────── 로그인·클라우드 ─────────────────
function xgClaim() { if (!window.OAXG) return; META.xg = META.xg || []; const m = OAXG.take(META.xg); if (!m) return; const v = OAXG.REW.lo * m; META.bdg += v; saveMeta(); toast(`${ico('badge', 18)} 크리스마스 선물 <b>배지 +${v}</b>`); }
const CLD = {
  db: null, user: null, nick: '', ok: true, t: 0, busy: false, got: false, rt: 0,
  async init() {
    try {
      const b = 'https://www.gstatic.com/firebasejs/10.12.2/', L = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = b + u; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
      if (!window.firebase) await L('firebase-app-compat.js'); if (!firebase.auth) await L('firebase-auth-compat.js'); if (!firebase.firestore) await L('firebase-firestore-compat.js');
      if (!firebase.apps.some(a => a.name === '[DEFAULT]')) firebase.initializeApp(NFN.CFG); this.db = firebase.firestore();
      firebase.auth().onAuthStateChanged(async u => {
        this.user = u && !u.isAnonymous ? u : null; this.nick = ''; this.got = false; clearTimeout(this.rt);
        if (this.user) { try { const d = await this.db.collection('users').doc(u.uid).get(); this.nick = ((d.exists && d.data().nick) || u.displayName || '플레이어').slice(0, 12); } catch (e) { this.nick = (u.displayName || '플레이어').slice(0, 12); } if (!$('nick').value) { $('nick').value = this.nick.slice(0, 8); try { localStorage.setItem('nf-nick', this.nick.slice(0, 8)); } catch (e) {} } await this.pull(); }
        xgClaim(); drawMenu();
      });
    } catch (e) { this.db = null; xgClaim(); } drawMenu();
  },
  // 두 기기 기록 합치기: 더 많이 한 쪽을 기준으로, 해금·최고 기록은 둘 다 살림
  merge(a, b) { const hi = (a.xp | 0) >= (b.xp | 0) ? a : b, lo = hi === a ? b : a, m = Object.assign(META0(), lo, hi); m.ch = { ...lo.ch, ...hi.ch }; m.ach = { ...lo.ach, ...hi.ach }; m.seen = { ...lo.seen }; for (const k in hi.seen) m.seen[k] = Math.max(hi.seen[k], lo.seen?.[k] | 0); m.rec = (a.rec | 0) | (b.rec | 0); m.xg = [...new Set([...(a.xg || []), ...(b.xg || [])])]; if (window.OAXG && m.xg.length > (hi.xg || []).length) m.bdg += OAXG.REW.lo * m.xg.filter(k => !(hi.xg || []).includes(k)).reduce((s, k) => s + OAXG.mult(k), 0); m.end = { ...(a.end || {}), ...(b.end || {}) }; for (const k of ['best', 'kills', 'runs', 'wins', 'hard', 'bat']) m[k] = Math.max(a[k] | 0, b[k] | 0); return m; },
  // 불러오기에 성공하기 전엔 올리지 않는다 (빈 기록이 클라우드를 덮지 않게). 실패하면 될 때까지 다시
  async pull(n = 0) { const u = this.user; if (!u) return; this.busy = true; if (META.uid && META.uid !== u.uid) { try { localStorage.setItem('nf-meta_' + META.uid, JSON.stringify(META)); } catch (e) {} META = META0(); } try { const d = await this.db.collection('nfsave').doc(this.user.uid).get(); if (d.exists) { const c = JSON.parse(d.data().d); if (c && c.v === 1) META = this.merge(META, metaFix(c)); } if (this.user !== u) return; META.uid = u.uid; this.ok = this.got = true; } catch (e) { if (this.user !== u) return; this.ok = false; this.rt = setTimeout(() => this.pull(n + 1), Math.min(30000, 2000 * 2 ** n)); } this.busy = false; if (this.ok) saveMeta(); drawMenu(); },
  push() { if (!this.user || !this.db || this.busy || !this.got) return; clearTimeout(this.t); this.t = setTimeout(async () => { try { await this.db.collection('nfsave').doc(this.user.uid).set({ d: JSON.stringify(META), at: Date.now() }); this.ok = true; } catch (e) { this.ok = false; } drawMenu(); }, 1500); },
  // 서버는 한 번에 밤 +15 · 처치 +3000 까지만 받아 준다 → 많이 늘었으면 나눠서 올린다
  async rank(c0) {
    if (!this.user || !this.db || !this.got || !META.best) return;
    const T = { b: META.best | 0, k: Math.max(META.kills | 0, (META.best | 0) * 2) }, ref = this.db.collection('nfrank').doc(this.user.uid);
    try {
      const d = await ref.get(); let o = d.exists ? d.data() : null;
      for (let i = 0; i < 12; i++) {
        const b = Math.min(T.b, 100, o ? (o.b | 0) + 15 : 30), k = Math.max(Math.min(T.k, o ? (o.k | 0) + 3000 : 5e6), b * 2);
        await ref.set({ n: (this.nick || '플레이어').slice(0, 12), b, df: META.bd | 0, k, lv: Math.min(999, lvOf(META.xp)), c: c0 || META.sel, t: firebase.firestore.FieldValue.serverTimestamp() });
        if (b >= Math.min(T.b, 100) && k >= T.k) break; o = { b, k };
      }
    } catch (e) { if (!c0 && META.sel === 'hayun') return this.rank('leader'); console.warn('rank', e.code || e); }
  },
  login() {
    if (!this.db) { toast('클라우드 연결 중이야. 잠깐 뒤에 다시 눌러줘'); return; }
    if (this.user) { if (confirm(this.nick + ' 계정에서 로그아웃할까? (기록은 이 기기와 클라우드에 남아)')) firebase.auth().signOut(); return; }
    const pv = new firebase.auth.GoogleAuthProvider(); pv.setCustomParameters({ prompt: 'select_account' });
    firebase.auth().signInWithPopup(pv).then(() => toast('로그인 완료 · 기록이 자동 저장돼')).catch(e => { const c = (e && e.code) || ''; if (c === 'auth/popup-blocked') return firebase.auth().signInWithRedirect(pv); if (c !== 'auth/popup-closed-by-user' && c !== 'auth/cancelled-popup-request') toast('로그인 실패: ' + c); });
  },
};
// ───────────────── 메뉴 ─────────────────
function drawMenu() {
  const C = CH[META.sel] || CH.leader, l = lvOf(META.xp), a = xpAt(l), b = xpAt(l + 1);
  drawBust($('mcC'), META.sel); $('mcN').innerHTML = `<small>${C.role}</small>${C.n}`; $('mcP').innerHTML = `<div>${ico(META.sel, 18)}<span><b>${C.s}</b>${C.sd}</span></div><div>${ico('star', 18)}<span><b>${C.p}</b>${C.pd}</span></div>`;
  $('mLv').textContent = 'Lv.' + l; $('mXp').style.width = (META.xp - a) / (b - a) * 100 + '%'; $('mBd').innerHTML = ico('badge', 16) + META.bdg.toLocaleString();
  $('bLogin').innerHTML = ico('cloud', 18) + (CLD.user ? `<span>${esc(CLD.nick)}${CLD.ok ? '' : ' · 저장 실패'}</span>` : '<span>로그인</span>'); $('bLogin').classList.toggle('on', !!CLD.user); $('best').textContent = META.best ? `최고 ${META.best}밤` : '';
  document.querySelector('.lgT').textContent = META.end?.b ? '불을 켜서, 놈들이 왔다.' : '불이 꺼지면, 놈들이 온다.';
  document.querySelectorAll('#diffR button').forEach((x, i) => x.classList.toggle('on', i === diff));
}
DIFF.forEach((d, i) => { const b = document.createElement('button'); b.textContent = d.n; b.title = `배지 ×${d.b}`; b.onclick = () => { diff = i; try { localStorage.setItem('nf-diff', i); } catch (e) {} SND.play('tick'); drawMenu(); }; $('diffR').appendChild(b); });
let chV = null;
function drawChars() {
  if (META.end?.b) META.ch.hayun = 1;
  const L = $('chL'); L.innerHTML = ''; chV = chV || META.sel; $('chB').innerHTML = ico('badge', 18) + META.bdg.toLocaleString();
  for (const k of CHK) { const C = CH[k], own = META.ch[k], d = document.createElement('button'); d.className = 'chc' + (k === chV ? ' on' : '') + (own ? '' : ' lock'); const c = document.createElement('canvas'); c.width = 200; c.height = 240; drawBust(c, k, { lock: !own }); d.appendChild(c); d.insertAdjacentHTML('beforeend', `<b>${C.end && !own ? '???' : C.n}</b><small>${C.role}</small>${own ? (k === META.sel ? '<em>선택됨</em>' : '') : C.end ? '<em class="pr">진엔딩 해금</em>' : `<em class="pr">${ico('badge', 13)}${C.price}</em>`}`); d.onclick = () => { chV = k; SND.play('tick'); drawChars(); }; L.appendChild(d); }
  const C = CH[chV], m = C.m, own = META.ch[chV], st = (n, v) => `<div class="stt"><span>${n}</span><i><u style="width:${clamp(v, 5, 100)}%"></u></i></div>`;
  $('chD').innerHTML = `<h3><small>${C.role} · 난이도 ${'★'.repeat(C.diff)}</small>${C.end && !own ? '???' : C.n}</h3>${st('체력', (100 + m.hp) / 1.7 / m.armor)}${st('공격', (m.dmg + m.crit) * 60)}${st('속도', m.spd * 70 - 12)}<div class="skd">${ico(chV, 30)}<div><b>${C.s} <kbd>F</kbd></b><p>${C.sd}</p><small>재사용 ${C.cd}초</small></div></div><div class="skd">${ico('star', 30)}<div><b>${C.p} <small>패시브</small></b><p>${C.pd}</p></div></div>`;
  const b = document.createElement('button'); b.className = 'big'; if (own) { b.textContent = chV === META.sel ? '선택됨' : '선택하기'; b.disabled = chV === META.sel; b.onclick = () => { META.sel = chV; SND.play('buy'); saveMeta(); drawChars(); drawMenu(); }; } else { b.innerHTML = `${ico('badge', 18)} ${C.price} 해금`; b.disabled = META.bdg < C.price; b.onclick = () => { if (META.bdg < C.price) return; META.bdg -= C.price; META.ch[chV] = 1; META.sel = chV; SND.play('dawn'); checkAch(); saveMeta(); drawChars(); drawMenu(); }; } if (C.end && !own) { b.innerHTML = '진엔딩을 보면 만날 수 있어'; b.disabled = true; } $('chD').appendChild(b);
  if (!own && !C.end && META.bdg < C.price) $('chD').insertAdjacentHTML('beforeend', '<small class="need">배지는 밤을 버티거나 업적을 깨면 모여</small>');
}
function openChars() { chV = META.sel; drawChars(); $('chars').hidden = false; SND.play('pick'); }
$('bChar').onclick = $('lbChar').onclick = openChars; $('bLogin').onclick = () => CLD.login();
$('bCodex').onclick = () => {
  const L = $('cxL'); L.innerHTML = ''; $('codex').hidden = false; SND.play('pick');
  for (const k of Object.keys(ZINFO)) { const I = ZINFO[k], n = META.seen[k] | 0, d = document.createElement('div'); d.className = 'cxi' + (n ? '' : ' un'); const c = document.createElement('canvas'); c.width = c.height = 140; paintZ(c, k, !n); d.appendChild(c); d.insertAdjacentHTML('beforeend', n ? `<b>${I.n}</b><p>${I.d}</p><small>약점 · ${I.w}</small><em>${n.toLocaleString()}마리 처치</em>` : `<b>???</b><p>아직 못 만난 좀비</p>`); L.appendChild(d); }
};
function paintZ(c, k, dk) { const G0 = [SC, dark, camX, camY], x = c.getContext('2d'), s0 = SC; try { SC = 104 * .36 / ZT[k].r * (k === 'crawl' ? .75 : 1); dark = 0; camX = camY = 0; swapG(x, () => { x.save(); x.translate(62 - innerWidth / 2, 72 - innerHeight / 2); drawZombie({ x: 0, y: 0, t: k, r: ZT[k].r, hp: 1, max: 1, ang: .5, wob: 1, hitT: 0 }, 1); x.restore(); }); } finally { [SC, dark, camX, camY] = G0; } if (dk) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#0a0a0e'; x.fillRect(0, 0, 140, 140); } }
$('bAch').onclick = () => { $('achv').hidden = false; SND.play('pick'); $('acL').innerHTML = ACH.map(([id, n, d, r]) => `<div class="aci${META.ach[id] ? ' on' : ''}">${ico('star', 26)}<div><b>${n}</b><p>${d}</p></div><em>${ico('badge', 14)}${r}</em></div>`).join(''); $('acN').textContent = `${Object.keys(META.ach).length} / ${ACH.length}`; };
$('bRec').onclick = () => { $('recM').hidden = false; SND.play('pick'); const e = META.end || {}; $('rcL').innerHTML = `<div class="edR">${[['a', '엔딩 1', '불빛'], ['b', '진엔딩', '소등']].map(([k, a, b]) => `<div class="${e[k] ? 'on' : ''}"><small>${a}</small><b>${e[k] ? b : '???'}</b></div>`).join('')}</div>` + RECS.map((r, i) => (META.rec >> i) & 1 ? `<div class="rcI on"><small>${i + 1}</small><div><b>${r[0]}</b><p>${r[4]}</p></div></div>` : `<div class="rcI"><small>${i + 1}</small><div><b>???</b><p>${i + 1}일차에 찾을 수 있어 · ${r[1]}</p></div></div>`).join(''); };
$('bRank').onclick = async () => {
  $('rankM').hidden = false; SND.play('pick'); const L = $('rkL'); L.innerHTML = '<p class="rkn">불러오는 중…</p>'; if (!CLD.db) { L.innerHTML = '<p class="rkn">연결이 안 됐어. 잠시 뒤 다시 열어줘</p>'; return; }
  try { const q = await CLD.db.collection('nfrank').orderBy('b', 'desc').limit(50).get(), R = []; q.forEach(d => R.push({ id: d.id, ...d.data() })); R.sort((a, b) => b.b - a.b || b.df - a.df || b.k - a.k); L.innerHTML = R.length ? R.map((r, i) => `<div class="rki${CLD.user && r.id === CLD.user.uid ? ' me' : ''}"><i>${i + 1}</i><b>${esc(r.n)}</b><small>Lv.${r.lv | 0} · ${(CH[r.c] || CH.leader).role}</small><span>${(r.k | 0).toLocaleString()}킬</span><em>${r.b | 0}밤 <u class="d${r.df | 0}">${(DIFF[r.df] || DIFF[1]).n}</u></em></div>`).join('') : '<p class="rkn">아직 기록이 없어. 첫 번째가 되어봐</p>'; if (!CLD.user) L.insertAdjacentHTML('beforeend', '<p class="rkn">로그인하면 내 기록도 올라가</p>'); } catch (e) { L.innerHTML = '<p class="rkn">랭킹을 못 불러왔어</p>'; }
};
document.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { $(b.dataset.x).hidden = true; });
document.querySelectorAll('[data-ic]').forEach(b => { b.innerHTML = ico(b.dataset.ic, +b.dataset.sz || 20) + b.innerHTML; });
// ───────────────── HUD ─────────────────
const HX = {}; const setH = (id, v) => { if (HX[id] !== v) { HX[id] = v; $(id).innerHTML = v; } };
function hudX() {
  const C = CH[P.ch]; if (!C) return; if (HX.ch !== P.ch) { HX.ch = P.ch; drawBust($('hudC'), P.ch); }
  setH('skI', ico(P.ch, 30)); $('skW').style.setProperty('--p', P.sk > 0 ? P.sk / C.cd * 100 + '%' : '0%'); $('skW').classList.toggle('rdy', !(P.sk > 0)); setH('skT', P.sk > 0 ? String(Math.ceil(P.sk)) : TOUCH ? '스킬' : 'F');
  setH('tlI', ico(P.tool, 26)); setH('tlN', '×' + tCnt(P.tool)); setH('tlT', TOOL[P.tool].n); $('tlW').classList.toggle('off', tCnt(P.tool) <= 0);
  const own = WORDER.filter(k => P.own[k]); setH('wpS', own.length > 1 ? own.map(k => `<button data-w="${k}" class="${k === P.w ? 'on' : ''}">${WEAP[k].n}</button>`).join('') : '');
  const B = Z.filter(z => z.hp > 0 && isB(z.t)); $('bossB').hidden = !B.length; if (B.length) { setH('bossN', B.map(z => ZINFO[z.t].n).join(' · ')); $('bossF').style.width = B.reduce((a, z) => a + z.hp, 0) / B.reduce((a, z) => a + z.max, 0) * 100 + '%'; }
  const day0 = phase === 'day'; $('wvI').hidden = !day0; if (day0) { const nw = newOf(day), n = waveCnt(day, allP().length - 1); setH('wvI', `오늘 밤 좀비 ${n}마리${day > 1 && nw.length ? ` · <b>신종 ${nw.map(t => ZINFO[t].n).join(', ')}</b>` : ''}${bossOf(day).length ? ` · <b>보스 ${bossOf(day).map(t => ZINFO[t].n).join(', ')}</b>` : ''}${STY.rec ? ` · <i>기록 · ${RECS[STY.rec.n][1]}</i>` : ''}`); } $('bSkip').hidden = !day0 || isG() || phaseT < 5 || TUT.on;
  const T2 = Object.values(OP); setH('team', T2.map(q => `<div class="${q.dead > 0 ? 'dd' : ''}"><i style="background:${PCOL[q.c || 0][0]}"></i><b>${esc(q.n || '')}</b><u><s style="width:${clamp(Math.round(q.hp / (q.max || 100) * 100), 0, 100)}%"></s></u></div>`).join(''));
  const bf = []; if (P.bufT > 0) bf.push(['leader', P.bufT]); if (P.rapT > 0) bf.push(['archer', P.rapT]); if (P.drinkT > 0) bf.push(['drink', P.drinkT]); if (P.acidT > 0) bf.push(['chem', P.acidT]); setH('bufs', bf.map(([k, t]) => `<span>${ico(k, 16)}${Math.ceil(t)}</span>`).join(''));
}
$('wpS').addEventListener('pointerdown', e => { const w = e.target.dataset.w; if (w && P.own[w]) { P.w = w; P.rlT = 0; SND.play('reload'); hud(); } });
$('skW').onclick = () => useSkill(); $('tlW').onclick = () => TOUCH ? useTool() : nextTool(); $('bSkip').onclick = () => skipDay(); $('tBat').onclick = () => melee(); $('tTool').onclick = () => nextTool(); $('tFix').onclick = () => repairAll();
drawMenu(); CLD.init(); addEventListener('load', () => document.fonts && document.fonts.ready.then(drawMenu));
resize(); requestAnimationFrame(loop);
