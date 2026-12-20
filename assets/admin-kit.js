/* 오량 아케이드 공용 관리자 키트
   - 모든 유저: 게임별 공지 팝업 (arcade/notice_<게임id>)
   - 관리자만: ⚙ 패널 (치트 · 랭킹 관리 · 선물 · 공지)
   게임에서 OAA.register({...}) 로 치트·랭킹·선물 설정을 넘겨줌 */
(function () {
  'use strict';
  const ADMIN = 'bluehaetae12@gmail.com';
  const OAA = window.OAA = {
    cfg: null, user: null, isAdmin: false, used: false, flags: {},
    on(k) { return this.isAdmin && !!this.flags[k]; },
    mark() { if (this.isAdmin) this.used = true; },
    register(cfg) { this.cfg = cfg; try { this.flags = JSON.parse(localStorage.getItem('oaa-f-' + cfg.id) || '{}'); } catch (e) { this.flags = {}; } waitFB(); }
  };
  let db = null, panel = null, btn = null, usersCache = null;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

  /* ---------- 스타일 ---------- */
  const css = `
.oaa-btn{position:fixed;left:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:9998;width:44px;height:44px;border-radius:14px;border:1px solid #ffd36a;background:rgba(30,18,10,.88);color:#ffd36a;font-size:20px;cursor:pointer;box-shadow:0 0 14px rgba(255,211,106,.45);display:grid;place-items:center;padding:0}
.oaa-btn.used::after{content:'';position:absolute;top:-3px;right:-3px;width:11px;height:11px;border-radius:50%;background:#ff4a5a;box-shadow:0 0 6px #ff4a5a}
.oaa-wrap{position:fixed;inset:0;z-index:9999;background:rgba(5,3,11,.72);backdrop-filter:blur(4px);display:flex;align-items:flex-end;justify-content:center;font-family:'Noto Sans KR',system-ui,sans-serif;color:#f2ecff}
@media(min-width:700px){.oaa-wrap{align-items:center}}
.oaa-box{width:min(560px,100%);max-height:86dvh;display:flex;flex-direction:column;background:#140c24;border:1px solid rgba(255,211,106,.45);border-radius:20px 20px 0 0;box-shadow:0 0 30px rgba(255,211,106,.25);overflow:hidden}
@media(min-width:700px){.oaa-box{border-radius:20px}}
.oaa-hd{display:flex;align-items:center;gap:8px;padding:14px 16px 8px}
.oaa-hd b{font-size:17px}.oaa-hd small{opacity:.6;font-size:12px}.oaa-hd .x{margin-left:auto;width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.08);color:#fff;font-size:16px;cursor:pointer}
.oaa-tabs{display:flex;gap:4px;padding:0 12px;border-bottom:1px solid rgba(255,255,255,.1)}
.oaa-tabs button{flex:1;padding:10px 4px;border:0;background:none;color:#b8b0d8;font:900 13px inherit;font-family:inherit;border-bottom:2px solid transparent;cursor:pointer}
.oaa-tabs button.on{color:#fff;border-bottom-color:#ffd36a}
.oaa-bd{padding:14px 16px 20px;overflow:auto;font-size:14px}
.oaa-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.05);margin-bottom:6px}
.oaa-row .t{flex:1;min-width:0}.oaa-row .t b{display:block;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.oaa-row .t small{opacity:.6;font-size:12px}
.oaa-sw{position:relative;width:46px;height:26px;border-radius:99px;background:rgba(255,255,255,.18);border:0;cursor:pointer;flex:none;transition:.2s}
.oaa-sw::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:.2s}
.oaa-sw.on{background:#ffb21a}.oaa-sw.on::after{left:23px}
.oaa-b{border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;border-radius:10px;padding:8px 12px;font:900 13px inherit;font-family:inherit;cursor:pointer;white-space:nowrap}
.oaa-b.p{background:linear-gradient(#ffcf5a,#e08a10);color:#2a1400;border-color:#ffe3a0}.oaa-b.r{background:#c8283a;border-color:#ff8a9a}
.oaa-in{width:100%;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:#fff;font:14px inherit;font-family:inherit;margin-bottom:8px}
.oaa-note{font-size:12px;opacity:.65;line-height:1.6;margin:4px 0 10px}
.oaa-msg{min-height:18px;font-size:12px;color:#ffd36a;margin-top:6px}
.oaa-bad{color:#ff8a9a}
.oaa-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.oaa-pop{position:fixed;inset:0;z-index:9997;background:rgba(5,3,11,.6);display:flex;align-items:center;justify-content:center;padding:20px;font-family:'Noto Sans KR',system-ui,sans-serif}
.oaa-pop .c{width:min(420px,100%);border-radius:20px;padding:22px 20px 18px;background:#160d2a;color:#f2ecff;text-align:center;border:1px solid rgba(90,180,255,.6);box-shadow:0 0 30px rgba(90,180,255,.35)}
.oaa-pop .c.event{border-color:rgba(255,211,106,.7);box-shadow:0 0 30px rgba(255,211,106,.35)}.oaa-pop .c.warn{border-color:rgba(255,90,90,.7);box-shadow:0 0 30px rgba(255,90,90,.35)}
.oaa-pop h3{margin:0 0 10px;font-size:18px}.oaa-pop p{margin:0 0 16px;font-size:15px;line-height:1.7;white-space:pre-line}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- Firebase 대기 ---------- */
  let waiting = false;
  function waitFB() {
    if (waiting) return; waiting = true;
    let n = 0;
    (function poll() {
      const f = window.firebase;
      if (f && f.apps && f.apps.length && f.auth && f.firestore) {
        db = f.firestore();
        showNotice();
        f.auth().onAuthStateChanged(u => {
          OAA.user = u || null;
          OAA.isAdmin = !!(u && u.emailVerified && String(u.email || '').toLowerCase() === ADMIN);
          drawBtn();
        });
        return;
      }
      if (++n < 120) setTimeout(poll, 500);
    })();
  }

  /* ---------- 게임별 공지 (모든 유저) ---------- */
  function showNotice() {
    const id = OAA.cfg.id;
    db.collection('arcade').doc('notice_' + id).get().then(d => {
      const v = d.exists ? d.data() : null; if (!v || !v.text) return; const nw = Date.now(); if ((v.from && nw < v.from) || (v.until && nw >= v.until)) return;
      const key = 'oaa-n-' + id; if (localStorage.getItem(key) === String(v.at)) return;
      const w = el('div', 'oaa-pop'), c = el('div', 'c ' + (v.kind || 'info'));
      c.append(el('h3', null, (v.kind === 'event' ? '🎉 ' : v.kind === 'warn' ? '⚠️ ' : '📢 ') + OAA.cfg.name + ' 공지'), el('p', null, v.text));
      const ok = el('button', 'oaa-b p', '확인'); ok.onclick = () => { try { localStorage.setItem(key, String(v.at)); } catch (e) {} w.remove(); };
      c.appendChild(ok); w.appendChild(c); document.body.appendChild(w);
    }).catch(() => {});
  }

  /* ---------- 관리자 버튼 · 패널 ---------- */
  function drawBtn() {
    if (!OAA.isAdmin) { if (btn) btn.remove(); btn = null; return; }
    if (btn) return;
    btn = el('button', 'oaa-btn', '⚙'); btn.title = '관리자 패널 (F2)'; btn.onclick = open;
    document.body.appendChild(btn); refreshBtn();
  }
  function refreshBtn() { if (btn) btn.classList.toggle('used', OAA.used); }
  addEventListener('keydown', e => { if (e.code === 'F2' && OAA.isAdmin) { e.preventDefault(); panel ? close() : open(); } }, true);
  function close() { if (panel) panel.remove(); panel = null; }
  function open() {
    if (!OAA.isAdmin || panel) return;
    const c = OAA.cfg;
    panel = el('div', 'oaa-wrap'); panel.onclick = e => { if (e.target === panel) close(); };
    ['keydown', 'keyup', 'pointerdown', 'wheel'].forEach(n => panel.addEventListener(n, e => e.stopPropagation()));
    const box = el('div', 'oaa-box'), hd = el('div', 'oaa-hd'), x = el('button', 'x', '✕'); x.onclick = close;
    hd.append(el('b', null, '⚙ ' + c.name + ' 관리자'), el('small', null, OAA.user.email), x);
    const tabs = el('div', 'oaa-tabs'), bd = el('div', 'oaa-bd');
    const T = [['cheat', '🎮 치트'], ['rank', '🏆 랭킹'], ['gift', '🎁 선물'], ['notice', '📢 공지']];
    T.forEach(([k, n], i) => { const b = el('button', i ? '' : 'on', n); b.onclick = () => { tabs.querySelectorAll('button').forEach(z => z.classList.toggle('on', z === b)); show(k, bd); }; tabs.appendChild(b); });
    box.append(hd, tabs, bd); panel.appendChild(box); document.body.appendChild(panel);
    if (c.onOpen) try { c.onOpen(); } catch (e) {}
    show('cheat', bd);
  }
  function msgEl() { return el('div', 'oaa-msg'); }
  function show(k, bd) {
    bd.replaceChildren(); const c = OAA.cfg;
    if (k === 'cheat') {
      bd.appendChild(el('div', 'oaa-note', '관리자 계정에만 적용돼. 치트를 한 번이라도 쓰면 이번 판·이번 접속 기록은 랭킹에 안 올라가 (공정하게). 새로고침하면 다시 올라가.'));
      (c.toggles || []).forEach(t => {
        const r = el('div', 'oaa-row'), tx = el('div', 't'), sw = el('button', 'oaa-sw' + (OAA.flags[t.k] ? ' on' : ''));
        tx.append(el('b', null, t.label), el('small', null, t.desc || ''));
        sw.onclick = () => { OAA.flags[t.k] = !OAA.flags[t.k]; sw.classList.toggle('on', !!OAA.flags[t.k]); if (OAA.flags[t.k]) OAA.mark(); try { localStorage.setItem('oaa-f-' + c.id, JSON.stringify(OAA.flags)); } catch (e) {} if (t.fn) t.fn(!!OAA.flags[t.k]); refreshBtn(); };
        r.append(tx, sw); bd.appendChild(r);
      });
      const m = msgEl();
      if ((c.actions || []).length) {
        const g = el('div', 'oaa-grid'); g.style.marginTop = '10px';
        c.actions.forEach(a => {
          if (a.input) {
            const r = el('div', 'oaa-row'); r.style.gridColumn = '1/-1';
            const inp = el('input', 'oaa-in'); inp.type = 'number'; inp.placeholder = a.input; inp.style.margin = '0';
            const b = el('button', 'oaa-b p', a.label);
            b.onclick = () => { const v = Math.floor(+inp.value); if (!(v > 0)) { m.textContent = '숫자를 넣어줘'; return; } run(a, v, m); };
            r.append(inp, b); g.appendChild(r);
          } else { const b = el('button', 'oaa-b', a.label); b.onclick = () => run(a, null, m); g.appendChild(b); }
        });
        bd.appendChild(g);
      }
      bd.appendChild(m);
    }
    if (k === 'rank') {
      if (!c.rank) { bd.appendChild(el('div', 'oaa-note', '이 게임은 랭킹이 없어.')); return; }
      bd.appendChild(el('div', 'oaa-note', c.rank.note || '이상한 기록을 지울 수 있어. 지우면 되돌릴 수 없어.'));
      const top = el('div'); bd.appendChild(top);
      const list = el('div'), m = msgEl();
      const load = () => {
        list.replaceChildren(el('div', 'oaa-note', '불러오는 중…'));
        Promise.resolve(c.rank.load(db)).then(rows => {
          list.replaceChildren();
          if (!rows.length) { list.appendChild(el('div', 'oaa-note', '기록이 없어.')); return; }
          rows.forEach((r, i) => {
            const row = el('div', 'oaa-row'), tx = el('div', 't'), del = el('button', 'oaa-b r', '삭제');
            tx.append(el('b', null, (i + 1) + '. ' + r.title), el('small', null, r.sub || ''));
            del.onclick = () => {
              if (!confirm('"' + r.title + '" 기록을 랭킹에서 지울까? 되돌릴 수 없어.')) return;
              (r.del ? r.del(db) : db.doc(r.path).delete()).then(() => { row.remove(); m.textContent = '삭제했어'; })
                .catch(e => { m.innerHTML = ''; m.appendChild(el('span', 'oaa-bad', '삭제 실패 (' + ((e && e.code) || e) + ') — Firebase 보안 규칙에 관리자 삭제 허용이 필요해')); });
            };
            row.append(tx, del); list.appendChild(row);
          });
        }).catch(e => list.replaceChildren(el('div', 'oaa-note oaa-bad', '불러오기 실패: ' + ((e && e.code) || e))));
      };
      if (c.rank.picker) c.rank.picker(top, load);
      const rl = el('button', 'oaa-b', '🔄 새로고침'); rl.onclick = load;
      bd.append(rl, list, m); load();
    }
    if (k === 'gift') {
      if (!c.gift) { bd.appendChild(el('div', 'oaa-note', c.giftNote || '이 게임은 재화가 없어서 선물할 게 없어.')); return; }
      bd.appendChild(el('div', 'oaa-note', '받는 사람이 다음에 게임에 들어오면 선물 팝업이 떠.'));
      const q = el('input', 'oaa-in'); q.placeholder = '닉네임·이름으로 검색';
      const list = el('div'), form = el('div'), m = msgEl();
      bd.append(q, list, form, m);
      let pick = null;
      const draw = () => {
        list.replaceChildren(); if (!usersCache) { list.appendChild(el('div', 'oaa-note', '유저 불러오는 중…')); return; }
        const s = q.value.trim().toLowerCase();
        usersCache.filter(u => !s || (u.nm + ' ' + u.uid).toLowerCase().includes(s)).slice(0, 30).forEach(u => {
          const r = el('div', 'oaa-row'); r.style.cursor = 'pointer'; if (pick === u) r.style.boxShadow = 'inset 0 0 0 2px #ffd36a';
          const tx = el('div', 't'); tx.append(el('b', null, u.nm), el('small', null, u.sub)); r.appendChild(tx);
          r.onclick = () => { pick = u; draw(); drawForm(); }; list.appendChild(r);
        });
      };
      const drawForm = () => {
        form.replaceChildren(); if (!pick) return;
        form.appendChild(el('div', 'oaa-note', '→ ' + pick.nm + ' 에게 보내기'));
        const ks = el('select', 'oaa-in'); c.gift.kinds.forEach(([v, n]) => { const o = el('option', null, n); o.value = v; ks.appendChild(o); });
        const am = el('input', 'oaa-in'); am.type = 'number'; am.placeholder = '수량';
        const ms = el('input', 'oaa-in'); ms.placeholder = '메시지 (선택)'; ms.maxLength = 60;
        const go = el('button', 'oaa-b p', '🎁 보내기');
        go.onclick = () => {
          const kk = ks.value, n = Math.floor(+am.value);
          if (kk !== 'msg' && !(n > 0 && n <= 1e15)) { m.textContent = '수량을 넣어줘'; return; }
          const gi = { k: kk, v: kk === 'msg' ? 0 : n, m: ms.value.trim(), at: Date.now() };
          db.collection('users').doc(pick.uid).set({ [c.gift.field]: firebase.firestore.FieldValue.arrayUnion(gi) }, { merge: true })
            .then(() => { m.textContent = pick.nm + ' 에게 보냈어!'; am.value = ''; ms.value = ''; })
            .catch(e => { m.replaceChildren(el('span', 'oaa-bad', '실패 (' + ((e && e.code) || e) + ') — 보안 규칙 확인 필요')); });
        };
        form.append(ks, am, ms, go);
      };
      q.oninput = draw; draw();
      if (!usersCache) db.collection('users').get().then(qs => {
        usersCache = []; qs.forEach(d => { const v = d.data(); usersCache.push({ uid: d.id, nm: v.nick || v.name || d.id.slice(0, 8), sub: (c.gift.sub ? c.gift.sub(v) : '') || d.id.slice(0, 10) }); });
        usersCache.sort((a, b) => a.nm.localeCompare(b.nm)); draw();
      }).catch(e => list.replaceChildren(el('div', 'oaa-note oaa-bad', '유저 목록 실패: ' + ((e && e.code) || e))));
    }
    if (k === 'notice') {
      bd.appendChild(el('div', 'oaa-note', '이 게임에 들어오는 모든 사람한테 팝업으로 한 번씩 떠. 내용을 바꾸면 다시 떠.'));
      const ta = el('textarea', 'oaa-in'); ta.rows = 4; ta.maxLength = 300; ta.placeholder = '공지 내용';
      const kd = el('select', 'oaa-in'); [['info', '📢 일반'], ['event', '🎉 이벤트'], ['warn', '⚠️ 경고']].forEach(([v, n]) => { const o = el('option', null, n); o.value = v; kd.appendChild(o); });
      const dtIn = ms => { if (!ms) return ''; return new Date(ms - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
      const dtOut = s => s ? new Date(s).getTime() : 0;
      const dtTxt = ms => new Date(ms).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' });
      const sch = v => { const n = Date.now(); if (v.until && n >= v.until) return '⏹ 기간이 끝나서 내려간 공지'; if (v.from && n < v.from) return '⏰ 예약됨: ' + dtTxt(v.from) + '에 올라감' + (v.until ? ' → ' + dtTxt(v.until) + '에 내려감' : ''); return '✅ 지금 올라가 있음' + (v.until ? ' · ' + dtTxt(v.until) + '에 내려감' : ''); };
      const tg = el('div'), fl = el('label', 'oaa-note'), ul = el('label', 'oaa-note');
      const fi = el('input', 'oaa-in'), ui = el('input', 'oaa-in'); fi.type = ui.type = 'datetime-local'; fi.style.colorScheme = ui.style.colorScheme = 'dark';
      fl.append('⏰ 올라갈 시간 (비우면 바로)', fi); ul.append('⏳ 내려갈 시간 (비우면 계속)', ui); tg.append(fl, ul);
      const row = el('div', 'oaa-grid'), up = el('button', 'oaa-b p', '올리기'), dn = el('button', 'oaa-b r', '🗑 공지 삭제'), m = msgEl();
      const ref = db.collection('arcade').doc('notice_' + c.id);
      ref.get().then(d => { const v = d.exists ? d.data() : {}; ta.value = v.text || ''; kd.value = v.kind || 'info'; fi.value = dtIn(v.from); ui.value = dtIn(v.until); m.textContent = v.text ? sch(v) : '올라간 공지 없음'; }).catch(() => {});
      up.onclick = () => { const t = ta.value.trim(); if (!t) { m.textContent = '내용을 적어줘'; return; } const fr = dtOut(fi.value), un = dtOut(ui.value); if (fr && un && un <= fr) { m.textContent = '내려갈 시간이 올라갈 시간보다 뒤여야 해'; return; } if (un && un <= Date.now()) { m.textContent = '내려갈 시간이 이미 지났어'; return; } const v = { text: t, kind: kd.value, at: Date.now(), from: fr, until: un }; ref.set(v).then(() => m.textContent = '저장! ' + sch(v)).catch(e => m.replaceChildren(el('span', 'oaa-bad', '실패 (' + ((e && e.code) || e) + ') — 보안 규칙 확인 필요'))); };
      dn.onclick = () => { if (!confirm('이 게임 공지를 지울까?')) return; ref.set({ text: '', kind: 'info', at: Date.now(), from: 0, until: 0 }).then(() => { ta.value = ''; fi.value = ''; ui.value = ''; m.textContent = '공지 삭제했어'; }).catch(e => m.replaceChildren(el('span', 'oaa-bad', '실패 (' + ((e && e.code) || e) + ')'))); };
      row.append(up, dn); bd.append(ta, kd, tg, row, m);
    }
  }
  function run(a, v, m) {
    try { const r = a.fn(v); OAA.mark(); refreshBtn(); m.textContent = r || (a.label + ' 완료'); }
    catch (e) { m.textContent = '실패: ' + e.message; }
  }
})();
