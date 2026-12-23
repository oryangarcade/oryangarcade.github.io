const FBCFG = { apiKey: 'AIzaSyCJ7wGfuP_FYKgtJAn3VS0PTrK4yapkKtM', authDomain: 'oryang-survivor.firebaseapp.com', projectId: 'oryang-survivor', storageBucket: 'oryang-survivor.firebasestorage.app', messagingSenderId: '473275415662', appId: '1:473275415662:web:4232f14ba0a365093dfa7f', databaseURL: 'https://oryang-survivor-default-rtdb.asia-southeast1.firebasedatabase.app' };
// ===== 협동 연결 =====
// 두 가지 길: 테스트 주소에서는 claude room, 오량 아케이드에서는 Firebase. 게임은 NET만 본다.
const NET = {
  me: null, code: null, data: {}, players: {}, on: { players() { }, ev() { } }, T: null,
  CH: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', MAX: 4,
  async init() { if (this.T) return true; if (window.claude?.use) { const r = await Promise.race([claude.use('room'), new Promise(ok => setTimeout(() => ok(null), 9000))]); if (!r) return false; this.T = roomT(r); } else if (/oryangarcade\.github\.io$/.test(location.hostname)) { this.T = await fireT(); } else return false; return true; },
  newCode() { return Array.from({ length: 4 }, () => this.CH[Math.random() * this.CH.length | 0]).join(''); },
  async create(d) { for (let i = 0; i < 4; i++) { const c = this.newCode(), P = await this.T.open(c, true); if (P && Object.keys(P).length) { await this.T.close(); continue; } this.code = c; await this.set({ ...d, h: 1, c: 0, j: Date.now() }); return true; } return '방을 못 만들었다. 다시 눌러 달라'; },
  async join(code, d) {
    code = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 4) return '코드 네 글자를 넣어 달라'; const P = await this.T.open(code, false), L = Object.values(P || {}).filter(p => p.h !== undefined || p.c !== undefined);
    const err = !L.length ? '그런 방이 없다' : L.length >= this.MAX ? '방이 꽉 찼다 (최대 4명)' : L.some(p => p.g) ? '이미 잠수 중이다. 끝나면 들어갈 수 있다' : ''; if (err) { await this.T.close(); return err; }
    const used = L.map(p => p.c); let c = 0; while (used.includes(c)) c++; this.code = code; await this.set({ ...d, c, j: Date.now() }); return true;
  },
  set(p) { for (const k in p) if (p[k] === null) delete this.data[k]; else this.data[k] = p[k]; return this.T.set(p); },
  ev(o) { this.T?.ev(o); },
  async leave() { const T = this.T; this.code = null; this.data = {}; this.players = {}; if (T) await T.close(); },
  got(P) { this.players = P; this.on.players(P); },
};
// ----- claude room -----
function roomT(room) {
  let r = null, un = [], first = null; const read = () => { const P = {}; for (const p of r.peers()) if (p.kind === 'viewer' && p.presence && p.presence.c !== undefined) { P[p.peer] = p.presence; if (p.sameTab) NET.me = p.peer; } return P; };
  return {
    async open(code, mk) { r = await room.join('dr-' + code.toLowerCase()); un = [r.onPeers(() => { if (r) { const P = read(); if (NET.code) NET.got(P); } }), r.on('ev', m => { if (!m.sameTab && NET.code && m.data) NET.on.ev(m.data, m.peer); })]; for (let i = 0; i < (mk ? 9 : 22); i++) { await new Promise(k => setTimeout(k, 130)); const P = read(); if (!mk && Object.values(P).some(p => p.h)) { await new Promise(k => setTimeout(k, 260)); break; } } return read(); },
    set(p) { return r ? r.presence(p).catch(() => { }) : 0; }, ev(o) { if (r) r.emit('ev', o).catch(e => console.warn('ev', e.code)); },
    async close() { un.forEach(f => f()); un = []; const q = r; r = null; if (q) { await q.presence({ n: null, c: null, h: null, g: null, q: null, w: null, j: null, rl: null, dn: null }).catch(() => { }); await q.leave().catch(() => { }); } },
  };
}
// ----- Firebase (오량 아케이드) -----
async function fireT() {
  const CFG = FBCFG, B = 'https://www.gstatic.com/firebasejs/10.12.2/', js = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.append(s); });
  if (!window.firebase) await js(B + 'firebase-app-compat.js'); if (!firebase.auth) await js(B + 'firebase-auth-compat.js'); if (!firebase.database) await js(B + 'firebase-database-compat.js');
  const AN = 'dr' + (new URLSearchParams(location.search).get('u') || '').replace(/\W/g, '').slice(0, 4), app = firebase.apps.find(a => a.name === AN) || firebase.initializeApp(CFG, AN), auth = app.auth(), u = await new Promise(ok => { const un = auth.onAuthStateChanged(v => { un(); ok(v); }); }), uid = NET.me = u ? u.uid : (await auth.signInAnonymously()).user.uid, db = app.database(); let ref = null, off = [];
  return {
    async open(code) { ref = db.ref('dr/r/' + code); const s = (await ref.child('p').once('value')).val() || {}; const old = new Set(Object.keys((await ref.child('ev').once('value')).val() || {})); const p = ref.child('p'), f = v => { if (NET.code) NET.got(v.val() || {}); }, e = ref.child('ev'), g = v => { const o = v.val(); if (o && o.u !== uid && NET.code && !old.has(v.key)) NET.on.ev(o.d, o.u); }; p.on('value', f); e.limitToLast(20).on('child_added', g); off = [() => p.off('value', f), () => e.off()]; return s; },
    set(p) { if (!ref) return 0; const me = ref.child('p/' + uid); me.onDisconnect().remove(); return me.update(p).catch(() => { }); },
    ev(o) { if (!ref) return; const q = ref.child('ev').push({ u: uid, t: Date.now(), d: o }); setTimeout(() => q.remove(), 6000); },
    async close() { off.forEach(f => f()); off = []; const q = ref; ref = null; if (q) { await q.child('p/' + uid).remove().catch(() => { }); const s = await q.child('p').once('value').catch(() => null); if (s && !s.exists()) q.remove().catch(() => { }); } },
  };
}
