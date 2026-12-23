/* 오량 아케이드 친구 초대 보상
   - 초대 링크: https://oryangarcade.github.io/?ref=<내 uid>
   - 링크로 들어온 친구가 로그인하면 invites/{친구 uid} = { by: 초대한 사람, n: 친구 닉, at } 이 한 번만 만들어짐 (보안 규칙으로 수정 불가)
   - 각 게임은 OAInv.pending() 으로 아직 안 받은 보상을 받아서 지급하고, 받은 목록은 게임 저장에 남김 */
(function () {
  var BASE = 'https://oryangarcade.github.io/', RK = 'oa-ref', MAXF = 10;
  var REW = { mg: 300, st: 1000, sv: 300 };
  function getRef() { try { return JSON.parse(localStorage.getItem(RK) || 'null'); } catch (e) { return null; } }
  function clearRef() { try { localStorage.removeItem(RK); } catch (e) {} }

  /* 링크로 들어왔으면 기억해 두기 (어느 게임에서 로그인하든 등록되게) */
  try {
    var q = new URLSearchParams(location.search), r = q.get('ref');
    if (r && /^[A-Za-z0-9]{20,40}$/.test(r)) {
      if (!getRef()) localStorage.setItem(RK, JSON.stringify({ u: r, n: (q.get('rn') || '').slice(0, 12), t: Date.now() }));
      q.delete('ref'); q.delete('rn'); var qs = q.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    }
  } catch (e) {}

  function link(u, nick) { return BASE + '?ref=' + u.uid + (nick ? '&rn=' + encodeURIComponent(String(nick).slice(0, 12)) : ''); }
  function nm(u, nick) { return String(nick || (u.displayName || '친구').split(' ')[0] || '친구').slice(0, 12); }

  async function register(db, u, nick) {
    var r = getRef(); if (!r || !u || !db) return null;
    if (r.u === u.uid) { clearRef(); return null; }
    var ref = db.collection('invites').doc(u.uid);
    try {
      var s = await ref.get();
      if (s.exists) { clearRef(); return null; }
      await ref.set({ by: r.u, n: nm(u, nick), at: Date.now() });
      clearRef(); return r;
    } catch (e) { return null; }
  }
  async function friends(db, u) {
    var L = [];
    try { var qs = await db.collection('invites').where('by', '==', u.uid).get(); qs.forEach(function (d) { var v = d.data(); L.push({ key: 'f:' + d.id, kind: 'fr', n: v.n || '친구', at: +v.at || 0 }); }); } catch (e) {}
    L.sort(function (a, b) { return a.at - b.at; }); return L;
  }
  /* 아직 안 받은 보상 목록: [{key, kind:'me'|'fr', n, at}] */
  async function pending(db, u, claimed, nick) {
    claimed = claimed || []; if (!db || !u) return [];
    await register(db, u, nick);
    var out = [];
    try { var m = await db.collection('invites').doc(u.uid).get(); if (m.exists) out.push({ key: 'm', kind: 'me', n: '', at: +m.data().at || 0 }); } catch (e) {}
    var F = await friends(db, u); out = out.concat(F.slice(0, MAXF));
    return out.filter(function (x) { return claimed.indexOf(x.key) < 0; });
  }

  /* ---------- 메인(포털) 화면용 UI ---------- */
  var P = { db: null, u: null, nick: '' };
  function ptoast(m) { var t = document.getElementById('toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(function () { t.classList.remove('on'); }, 2600); }
  function css() {
    if (document.getElementById('invCss')) return;
    var s = document.createElement('style'); s.id = 'invCss';
    s.textContent = [
      '#invM{position:fixed;inset:0;z-index:72;background:rgba(5,3,11,.78);display:flex;align-items:center;justify-content:center;padding:16px}',
      '#invM[hidden]{display:none!important}',
      '#invM .c{width:min(440px,100%);max-height:90vh;overflow:auto;background:linear-gradient(160deg,#1c0f33,#0c0718);border:1px solid rgba(255,90,223,.45);border-radius:20px;padding:22px 18px;box-shadow:0 0 40px rgba(255,58,208,.25);position:relative;text-align:center}',
      '#invM h3{margin:0 0 6px;font-size:21px}#invM .sub{font-size:13px;opacity:.75;line-height:1.6;margin-bottom:14px}',
      '#invM .x{position:absolute;right:12px;top:10px;background:none;border:0;color:#fff;font-size:20px;cursor:pointer;opacity:.7}',
      '#invM .rw{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:4px 0 14px}#invM .rw div{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:10px 4px;font-size:12px;line-height:1.5}#invM .rw b{display:block;font-size:16px;color:#ffe066}',
      '#invM .lk{display:flex;gap:6px;margin:6px 0}#invM .lk input{flex:1;min-width:0;background:#07040f;border:1px solid rgba(255,255,255,.2);color:#fff;border-radius:10px;padding:9px;font-size:12px}',
      '#invM .bt{display:flex;gap:8px;justify-content:center;margin:10px 0 4px;flex-wrap:wrap}',
      '#invM .fr{margin-top:14px;font-size:13px;opacity:.9}#invM .fr .chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:8px}#invM .fr .chips span{background:rgba(58,255,224,.12);border:1px solid rgba(58,255,224,.35);border-radius:99px;padding:4px 10px;font-size:12px}',
      '#invBan{margin:10px auto 0;max-width:520px;padding:10px 14px;border-radius:14px;background:linear-gradient(90deg,rgba(255,58,208,.25),rgba(58,255,224,.18));border:1px solid rgba(255,255,255,.25);font-size:13.5px;font-weight:700;line-height:1.55;text-align:center}'
    ].join('');
    document.head.appendChild(s);
  }
  function modal() {
    css(); var M = document.getElementById('invM');
    if (!M) { M = document.createElement('div'); M.id = 'invM'; M.hidden = true; M.addEventListener('click', function (e) { if (e.target === M) M.hidden = true; }); document.body.appendChild(M); }
    return M;
  }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  async function open() {
    var M = modal(); M.replaceChildren(); var c = el('div', 'c'); M.appendChild(c); M.hidden = false;
    var x = el('button', 'x', '✕'); x.onclick = function () { M.hidden = true; }; c.appendChild(x);
    c.appendChild(el('h3', null, '🎁 친구 초대'));
    c.appendChild(el('div', 'sub', '내 링크로 들어온 친구가 구글 로그인하면 친구도 나도 선물을 받아! 선물은 각 게임에 들어가면 받아져. (초대 보상은 친구 ' + MAXF + '명까지)'));
    var rw = el('div', 'rw');
    [['🗡️ 마검 키우기', '💎 ' + REW.mg], ['🌟 STELLA', '⭐ ' + REW.st.toLocaleString()], ['⚔️ 서바이벌', '🖋 잉크 ' + REW.sv]].forEach(function (a) { var d = el('div'); d.appendChild(el('b', null, a[1])); d.appendChild(document.createTextNode(a[0])); rw.appendChild(d); });
    c.appendChild(rw);
    if (!P.u) {
      c.appendChild(el('div', 'sub', '로그인하면 내 초대 링크가 생겨.'));
      var lb = el('button', 'act', 'G 구글 로그인'); lb.onclick = function () { M.hidden = true; var b = document.getElementById('login'); if (b) b.click(); };
      var bt0 = el('div', 'bt'); bt0.appendChild(lb); c.appendChild(bt0); return;
    }
    var url = link(P.u, P.nick), lk = el('div', 'lk'), inp = el('input'); inp.readOnly = true; inp.value = url; inp.onclick = function () { inp.select(); }; lk.appendChild(inp); c.appendChild(lk);
    var bt = el('div', 'bt'), sh = el('button', 'act', '📤 친구한테 보내기'), cp = el('button', 'act', '📋 링크 복사');
    sh.onclick = function () { if (window.oaShare) oaShare({ title: '오량 아케이드', text: (P.nick || '친구') + '가 초대했어! 링크로 들어와서 로그인하면 게임 선물 받아 🎁', url: url }); else cp.onclick(); };
    cp.onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { ptoast('📋 초대 링크 복사했어'); }, function () { inp.select(); ptoast('링크를 길게 눌러서 복사해줘'); }); };
    bt.appendChild(sh); bt.appendChild(cp); c.appendChild(bt);
    var fr = el('div', 'fr', '초대한 친구 불러오는 중…'); c.appendChild(fr);
    var F = await friends(P.db, P.u);
    fr.textContent = F.length ? '지금까지 초대한 친구 ' + F.length + '명' + (F.length > MAXF ? ' (보상은 ' + MAXF + '명까지)' : '') : '아직 초대한 친구가 없어. 첫 친구를 불러와 봐!';
    if (F.length) { var ch = el('div', 'chips'); F.forEach(function (f) { ch.appendChild(el('span', null, f.n)); }); fr.appendChild(ch); }
  }
  function banner() {
    var r = getRef(), old = document.getElementById('invBan');
    if (!r || P.u) { if (old) old.remove(); return; }
    if (old) return; css();
    var sign = document.querySelector('.sign'); if (!sign) return;
    var b = el('div', null, '🎁 ' + (r.n ? r.n + '님이' : '친구가') + ' 초대했어! 구글 로그인하면 마검·STELLA·서바이벌 선물을 받아'); b.id = 'invBan';
    sign.appendChild(b);
  }
  function portalInit() {
    var acts = document.querySelector('.sign .acts'); if (!acts || document.getElementById('invB')) return;
    var b = el('button', 'act', '🎁 친구 초대 보상'); b.id = 'invB'; b.onclick = open; acts.appendChild(b);
    banner();
  }
  async function portalUser(db, u, nick) {
    P.db = db; P.u = u || null; P.nick = u ? nm(u, nick) : ''; banner();
    if (!u) return;
    var r = await register(db, u, nick);
    if (r) ptoast('🎉 초대 등록 완료! 마검·STELLA·서바이벌에 들어가면 선물 받아');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', portalInit); else portalInit();

  window.OAInv = { REW: REW, MAX: MAXF, link: link, getRef: getRef, register: register, pending: pending, friends: friends, open: open, portalUser: portalUser };
})();
