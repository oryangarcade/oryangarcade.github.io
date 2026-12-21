// 오량 프로토콜 네트워크: Firebase Realtime Database (매칭 · 친선전 방 · 파티 · 경기 동기화)
import { AK, MAPK } from './config.js?v=22';
const CFG = {
  apiKey: 'AIzaSyCJ7wGfuP_FYKgtJAn3VS0PTrK4yapkKtM', authDomain: 'oryang-survivor.firebaseapp.com', projectId: 'oryang-survivor',
  storageBucket: 'oryang-survivor.firebasestorage.app', messagingSenderId: '473275415662', appId: '1:473275415662:web:4232f14ba0a365093dfa7f',
  databaseURL: 'https://oryang-survivor-default-rtdb.asia-southeast1.firebasedatabase.app',
};
const WAIT = 8;          // 빠른 대전: 이 시간(초) 안에 안 차면 빈자리 봇
const BOTS = ['깡통봇', '삐빅', '오량봇', '급식봇', '야자봇', '매점봇', '체육봇', '수학봇', '로봇쌤', '철수봇', '영희봇', '배터리'];
const WK = ['smg', 'rifle', 'shotgun', 'sniper'];
const AGS = AK;
const CODE_CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const code5 = () => Array.from({ length: 5 }, () => CODE_CH[Math.random() * CODE_CH.length | 0]).join('');
const noop = () => {};

export const NET = { ok: false, err: false };
let db = null, SV = null, off = 0;
const loadJS = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); });

export const net = {
  uid: null, nick: '', party: null, room: null,
  onChange: noop, onQueue: noop, onQueueEnd: noop, onMatch: noop, onState: noop, onEvent: noop, onPresence: noop, onRoom: noop, onToast: noop,
  _q: null, _m: null, _r: null, _p: null, _lastRoomM: null, _lastPM: null, _lastPQ: null, _lastPR: null,

  serverNow() { return Date.now() + off; },

  async init(nick) {
    this.nick = nick;
    const fail = setTimeout(() => { if (!NET.ok) { NET.err = true; this.onChange(); } }, 12000);
    try {
      const b = 'https://www.gstatic.com/firebasejs/10.12.2/';
      if (!window.firebase) await loadJS(b + 'firebase-app-compat.js');
      if (!firebase.auth) await loadJS(b + 'firebase-auth-compat.js');
      if (!firebase.database) await loadJS(b + 'firebase-database-compat.js');
      // 오량 아케이드 구글 로그인 이름 가져오기 (기본 앱) — 게임 접속은 따로 익명 계정
      try {
        if (!firebase.apps.find(a => a.name === '[DEFAULT]')) firebase.initializeApp(CFG);
        firebase.auth().onAuthStateChanged(u => { if (u && u.displayName && /^플레이어\d+$/.test(this.nick)) { const n = u.displayName.split(' ')[0].slice(0, 10); this.onToast(`${n} 님 환영해!`); this._gname = n; this.onChange(); } });
      } catch (e) {}
      const AN = 'fps' + ((new URLSearchParams(location.search).get('u') || '').replace(/\W/g, '').slice(0, 4)); // ?u=2 → 같은 브라우저에서 두 번째 플레이어 테스트
      const app = firebase.apps.find(a => a.name === AN) || firebase.initializeApp(CFG, AN);
      const auth = app.auth();
      const user = await new Promise(ok => { const un = auth.onAuthStateChanged(u => { un(); ok(u); }); });
      this.uid = user ? user.uid : (await auth.signInAnonymously()).user.uid;
      db = app.database(); SV = firebase.database.ServerValue.TIMESTAMP;
      db.ref('.info/serverTimeOffset').on('value', s => { off = s.val() || 0; });
      NET.ok = true; clearTimeout(fail); this.onChange();
      this._hash();
    } catch (e) { console.warn('net', e); NET.err = true; clearTimeout(fail); this.onChange(); }
  },
  // 오량 아케이드 포털 랭킹 (구글 로그인했을 때만)
  async saveRank(d) {
    try {
      if (!window.firebase || !firebase.auth) return; const u = firebase.auth().currentUser; if (!u || u.isAnonymous) return;
      if (!firebase.firestore) await loadJS('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js');
      await firebase.firestore().collection('sqrank').doc(u.uid).set({ n: String(d.n || '플레이어').slice(0, 12), rp: Math.max(0, Math.min(99999, d.rp | 0)), tier: String(d.tier || '').slice(0, 12), m: d.m | 0, w: d.w | 0, k: d.k | 0, d: d.d | 0, ag: String(d.ag || '').slice(0, 10), t: firebase.firestore.FieldValue.serverTimestamp() });
    } catch (e) { console.warn('rank', e); }
  },
  _hash() { // 링크로 들어오면 자동 입장: #R-ABCDE(방) #P-ABCDE(파티)
    const h = (location.hash || '').slice(1).toUpperCase(); if (!h) return;
    history.replaceState(null, '', location.pathname);
    if (/^R-[A-Z0-9]{5}$/.test(h)) this.joinRoom(h.slice(2), { n: this.nick }).then(r => { if (r !== true) this.onToast(r); });
    if (/^P-[A-Z0-9]{5}$/.test(h)) this.joinParty(h.slice(2), { n: this.nick }).then(r => { if (r !== true) this.onToast(r); this.onChange(); });
  },
  rename(n) {
    this.nick = n; clearTimeout(this._rn);
    this._rn = setTimeout(() => {
      if (!db) return;
      if (this.party) db.ref(`fps/pt/${this.party.code}/mem/${this.uid}/n`).set(n);
      if (this.room) db.ref(`fps/r/${this.room.code}/p/${this.uid}/n`).set(n);
    }, 600);
  },
  get isLeader() { return !this.party || this.party.l === this.uid; },

  /* ── 빠른 대전 ── */
  queue(me) {
    if (this._q) return;
    const mem = { [this.uid]: { n: me.n, w: me.w, a: me.a || 'wind' } }; const rule = me.r === 'bomb' ? 'bomb' : 'tdm';
    if (this.party) for (const [u, m] of Object.entries(this.party.mem || {})) if (u !== this.uid) mem[u] = { n: m.n, w: 'rifle', a: m.a || 'wind' };
    const ref = db.ref('fps/q').push();
    const q = this._q = { ref, id: ref.key, ts: 0, snap: null, made: false, n: Object.keys(mem).length };
    ref.onDisconnect().remove();
    ref.set({ ts: SV, n: q.n, mem, r: rule }); q.r = rule;
    if (this.party) db.ref(`fps/pt/${this.party.code}/q`).set(ref.key);
    q.mOn = ref.child('m').on('value', s => { if (s.val()) this._gotMatch(s.val()); });
    q.listOn = db.ref('fps/q').on('value', s => { q.snap = s.val() || {}; });
    q.tick = setInterval(() => this._mm(), 400);
  },
  cancelQueue() {
    const q = this._q; if (!q) return;
    this._stopQueue(true);
    if (this.party && this.isLeader) db.ref(`fps/pt/${this.party.code}/q`).set(null);
  },
  _stopQueue(remove) {
    const q = this._q; if (!q) return; this._q = null;
    clearInterval(q.tick); q.ref.child('m').off('value', q.mOn); db.ref('fps/q').off('value', q.listOn);
    if (remove) { q.ref.remove(); q.ref.onDisconnect().cancel(); }
  },
  _mm() {
    const q = this._q; if (!q || !q.snap) return;
    const now = this.serverNow();
    const all = Object.entries(q.snap).map(([id, v]) => ({ id, ...v }));
    const me = all.find(e => e.id === q.id); if (!me || !me.ts) return;
    if (me.m) return;
    const fresh = all.filter(e => e.ts && !e.m && now - e.ts < 60000 && e.n >= 1 && (e.r || 'tdm') === q.r).sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1));
    // 팀 나누기 (파티는 같은 팀)
    const teams = [[], []], size = [0, 0]; let total = 0;
    for (const e of fresh) {
      if (total >= 6) break;
      const t = size[0] <= size[1] ? 0 : 1;
      if (size[t] + e.n <= 3) { teams[t].push(e); size[t] += e.n; total += e.n; }
      else if (size[1 - t] + e.n <= 3) { teams[1 - t].push(e); size[1 - t] += e.n; total += e.n; }
    }
    const left = WAIT - (now - me.ts) / 1000;
    this.onQueue({ count: Math.max(total, q.n), left });
    const iAmMaker = fresh.length && fresh[0].id === q.id;
    if (!iAmMaker || q.made) return;
    // 오래된 찌꺼기 정리
    for (const e of all) if ((e.ts && now - e.ts > 90000) || (!e.ts && e.m && !e.mem)) db.ref('fps/q/' + e.id).remove();
    if (total < 6 && left > 0) return;
    q.made = true;
    this._makeMatch('quick', 'normal', teams.map(t => t.flatMap(e => Object.entries(e.mem || {}).map(([u, m]) => ({ u, n: m.n, w: m.w, a: m.a })))), [3, 3], 'random', q.r)
      .then(mid => Promise.all([...teams[0], ...teams[1]].map(e => db.ref(`fps/q/${e.id}/m`).transaction(c => c ? undefined : mid))))
      .catch(() => {});
    this._gcMatches();
  },
  async _makeMatch(mode, lvl, humans, fill, map, rule) {
    if (!map || map === 'random' || !MAPK.includes(map)) map = MAPK[Math.random() * MAPK.length | 0];
    const slots = {}; const names = BOTS.slice().sort(() => Math.random() - 0.5); let bi = 0;
    for (const t of [0, 1]) {
      let s = t * 3;
      for (const h of humans[t].slice(0, 3)) slots[s++] = { n: h.n || '???', u: h.u, w: h.w || 'rifle', a: h.a || 'wind' };
      while (s < t * 3 + Math.min(3, humans[t].length + fill[t])) slots[s++] = { n: names[bi++ % names.length], w: WK[Math.random() * WK.length | 0], a: AGS[Math.random() * AGS.length | 0] };
    }
    const ref = db.ref('fps/m').push();
    await ref.set({ mode, lvl, map, rule: rule === 'bomb' ? 'bomb' : 'tdm', t0: SV, slots });
    return ref.key;
  },
  _gcMatches() { // 30분 지난 경기 지우기
    db.ref('fps/m').orderByChild('t0').endAt(this.serverNow() - 30 * 60000).limitToFirst(10).once('value', s => s.forEach(c => { c.ref.remove(); }));
  },
  async _gotMatch(mid) {
    if (this._q) { this._stopQueue(true); }
    if (this.party && this.isLeader) db.ref(`fps/pt/${this.party.code}`).update({ q: null, m: mid });
    this._join(mid);
  },

  /* ── 경기 ── */
  async _join(mid) {
    if (this._m && this._m.id === mid) return;
    this.leaveMatch();
    const s = await db.ref('fps/m/' + mid).once('value'); const m = s.val();
    if (!m) { this.onToast('경기를 찾지 못했어'); this.onQueueEnd(); return; }
    const slots = []; let mySlot = -1;
    for (let i = 0; i < 6; i++) { const v = m.slots && m.slots[i]; slots.push(v || null); if (v && v.u === this.uid) mySlot = i; }
    if (mySlot < 0) { this.onToast('자리가 없어서 못 들어갔어'); this.onQueueEnd(); return; }
    const ref = db.ref('fps/m/' + mid);
    const M = this._m = { id: mid, ref, slot: mySlot, fns: [] };
    const on = (r, ev, fn) => { r.on(ev, fn); M.fns.push([r, ev, fn]); };
    await this.onMatch({ id: mid, mode: m.mode, rule: m.rule, lvl: m.lvl, map: m.map, slots, start: (m.t0 || this.serverNow()) + 6000 }, mySlot);
    if (this._m !== M) return;
    const pr = ref.child('on/' + mySlot); pr.set(this.uid); pr.onDisconnect().remove(); M.pr = pr;
    on(ref.child('s'), 'child_added', c => this.onState(+c.key, c.val()));
    on(ref.child('s'), 'child_changed', c => this.onState(+c.key, c.val()));
    on(ref.child('ev'), 'child_added', c => this.onEvent(c.val()));
    on(ref.child('on'), 'value', c => { const v = c.val() || {}; const p = {}; for (const k in v) p[+k] = true; this.onPresence(p); });
  },
  sendStates(up) { if (this._m) this._m.ref.child('s').update(up); },
  push(ev) { if (this._m) this._m.ref.child('ev').push(ev); },
  leaveMatch() {
    const M = this._m; if (!M) return; this._m = null;
    for (const [r, ev, fn] of M.fns) r.off(ev, fn);
    if (M.pr) { M.pr.remove(); M.pr.onDisconnect().cancel(); }
  },
  scheduleCleanup(mid) { setTimeout(() => { if (db) db.ref('fps/m/' + mid).remove(); }, 20000); },

  /* ── 친선전 방 ── */
  async createRoom(me) {
    let code = null;
    for (let i = 0; i < 5; i++) { const c = code5(); const s = await db.ref('fps/r/' + c).once('value'); if (!s.exists()) { code = c; break; } }
    if (!code) { this.onToast('방 만들기 실패, 다시 해줘'); return null; }
    const ref = db.ref('fps/r/' + code);
    await ref.set({ h: this.uid, ts: SV, lvl: 'normal', b: { 0: 2, 1: 3 }, p: { [this.uid]: { n: me.n, t: 0, a: me.a || 'wind' } } });
    ref.onDisconnect().remove();
    this._listenRoom(code, null);
    if (this.party && this.isLeader) db.ref(`fps/pt/${this.party.code}/r`).set(code);
    return code;
  },
  async joinRoom(code, me) {
    if (!db) return '서버 연결이 필요해';
    if (this.room && this.room.code === code) return true;
    if (this.room) this.leaveRoom();
    const ref = db.ref('fps/r/' + code); const s = await ref.once('value'); const r = s.val();
    if (!r) return '그런 방이 없어';
    const ps = Object.values(r.p || {}); if (ps.length >= 6) return '방이 꽉 찼어';
    const n0 = ps.filter(p => !p.t).length, n1 = ps.length - n0; const t = n0 <= n1 ? 0 : 1;
    const me_ = ref.child('p/' + this.uid); await me_.set({ n: me.n, t, a: me.a || 'wind' }); me_.onDisconnect().remove();
    // 봇 자리 줄이기
    const b = r.b || {}; const cnt = (t ? n1 : n0) + 1; if ((b[t] || 0) + cnt > 3) ref.child('b/' + t).set(Math.max(0, 3 - cnt));
    this._listenRoom(code, r.m || null);
    return true;
  },
  _listenRoom(code, lastM) {
    this._offRoom();
    this._lastRoomM = lastM;
    const ref = db.ref('fps/r/' + code);
    const fn = ref.on('value', s => {
      const v = s.val();
      if (!v || !(v.p && v.p[this.uid])) { const was = this.room; this._offRoom(); this.room = null; if (was) this.onRoom(null); return; }
      this.room = { ...v, code };
      if (v.m && v.m !== this._lastRoomM) { this._lastRoomM = v.m; this._join(v.m); return; }
      this.onRoom(this.room);
    });
    this._r = { ref, fn, code };
  },
  _offRoom() { if (this._r) { this._r.ref.off('value', this._r.fn); this._r = null; } },
  leaveRoom() {
    const r = this.room; if (!r) return; this._offRoom(); this.room = null;
    const ref = db.ref('fps/r/' + r.code);
    if (r.h === this.uid) { ref.remove(); ref.onDisconnect().cancel(); } else { ref.child('p/' + this.uid).remove(); ref.child('p/' + this.uid).onDisconnect().cancel(); }
    if (this.party && this.isLeader) db.ref(`fps/pt/${this.party.code}/r`).set(null);
  },
  _hum(t) { return Object.values(this.room.p || {}).filter(p => (p.t || 0) === t).length; },
  roomSet(o) { if (this.room && this.room.h === this.uid) db.ref('fps/r/' + this.room.code).update(o); },
  roomBots(t, d) {
    const r = this.room; if (!r || r.h !== this.uid) return;
    const cur = (r.b || {})[t] || 0; const v = Math.max(0, Math.min(3 - this._hum(t), cur + d));
    db.ref(`fps/r/${r.code}/b/${t}`).set(v);
  },
  roomSwap(u) {
    const r = this.room; if (!r || r.h !== this.uid || !r.p[u]) return;
    const nt = 1 - (r.p[u].t || 0); if (this._hum(nt) >= 3) { this.onToast('그 팀은 꽉 찼어'); return; }
    const up = { [`p/${u}/t`]: nt }; const bots = (r.b || {})[nt] || 0; if (this._hum(nt) + 1 + bots > 3) up[`b/${nt}`] = 3 - this._hum(nt) - 1;
    db.ref('fps/r/' + r.code).update(up);
  },
  roomStart() {
    const r = this.room; if (!r || r.h !== this.uid) return '방장만 시작할 수 있어';
    const humans = [[], []];
    for (const [u, p] of Object.entries(r.p || {})) humans[p.t || 0].push({ u, n: p.n, w: 'rifle', a: p.a });
    const b = r.b || {}; const n0 = humans[0].length + (b[0] || 0), n1 = humans[1].length + (b[1] || 0);
    if (!n0 || !n1) return '양 팀에 최소 한 명(봇 포함)은 있어야 해';
    this._makeMatch('friendly', r.lvl || 'normal', humans, [b[0] || 0, b[1] || 0], r.map, r.rule).then(mid => db.ref(`fps/r/${r.code}/m`).set(mid));
    return true;
  },
  backToRoom() { if (this.room) this.onRoom(this.room); },

  /* ── 파티 ── */
  async createParty(me) {
    if (this.party) return true;
    let code = null;
    for (let i = 0; i < 5; i++) { const c = code5(); const s = await db.ref('fps/pt/' + c).once('value'); if (!s.exists()) { code = c; break; } }
    if (!code) return '파티 만들기 실패';
    const ref = db.ref('fps/pt/' + code);
    await ref.set({ l: this.uid, ts: SV, mem: { [this.uid]: { n: me.n } } });
    ref.onDisconnect().remove();
    this._listenParty(code, {});
    return true;
  },
  async joinParty(code, me) {
    if (!/^[A-Z0-9]{5}$/.test(code)) return '파티 코드 5자리를 넣어줘';
    if (this.party) this.leaveParty();
    const ref = db.ref('fps/pt/' + code); const s = await ref.once('value'); const p = s.val();
    if (!p) return '그런 파티가 없어';
    if (Object.keys(p.mem || {}).length >= 3) return '파티가 꽉 찼어 (최대 3명)';
    const mr = ref.child('mem/' + this.uid); await mr.set({ n: me.n }); mr.onDisconnect().remove();
    this._listenParty(code, p);
    this.onToast('파티에 들어갔어! 파티장이 시작하면 같이 들어가');
    return true;
  },
  _listenParty(code, init) {
    this._offParty();
    this._lastPM = init.m || null; this._lastPQ = init.q || null; this._lastPR = init.r || null;
    const ref = db.ref('fps/pt/' + code);
    const fn = ref.on('value', s => {
      const v = s.val();
      if (!v || !(v.mem && v.mem[this.uid])) { const was = this.party; this._offParty(); this.party = null; if (was) { this.onToast(v ? '파티에서 나왔어' : '파티가 해체됐어'); this.onQueueEnd(); } this.onChange(); return; }
      this.party = { ...v, code };
      if (v.l !== this.uid) { // 파티원: 파티장 따라가기
        if (v.q && v.q !== this._lastPQ) { this.onQueue({ count: Object.keys(v.mem).length, left: 8, follower: true }); }
        if (!v.q && this._lastPQ && !v.m) this.onQueueEnd();
        this._lastPQ = v.q || null;
        if (v.m && v.m !== this._lastPM) { this._lastPM = v.m; this._join(v.m); }
        if (v.r && v.r !== this._lastPR) { this._lastPR = v.r; this.joinRoom(v.r, { n: this.nick }).then(x => { if (x === true && this.room) this.onRoom(this.room); }); }
        this._lastPR = v.r || null;
      }
      this.onChange();
    });
    this._p = { ref, fn, code };
  },
  _offParty() { if (this._p) { this._p.ref.off('value', this._p.fn); this._p = null; } },
  leaveParty() {
    const p = this.party; if (!p) return; this._offParty(); this.party = null;
    const ref = db.ref('fps/pt/' + p.code);
    if (p.l === this.uid) { ref.remove(); ref.onDisconnect().cancel(); } else { ref.child('mem/' + this.uid).remove(); ref.child('mem/' + this.uid).onDisconnect().cancel(); }
    this.onChange();
  },
};
