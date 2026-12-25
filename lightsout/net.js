// LIGHTS OUT 협동: Firebase Realtime Database (방 코드로 2~4명, 방장이 게임을 돌리고 나머지는 따라감)
'use strict';
const NFN = (() => {
  const CFG = {
    apiKey: 'AIzaSyCJ7wGfuP_FYKgtJAn3VS0PTrK4yapkKtM', authDomain: 'oryang-survivor.firebaseapp.com', projectId: 'oryang-survivor',
    storageBucket: 'oryang-survivor.firebasestorage.app', messagingSenderId: '473275415662', appId: '1:473275415662:web:4232f14ba0a365093dfa7f',
    databaseURL: 'https://oryang-survivor-default-rtdb.asia-southeast1.firebasedatabase.app',
  };
  const CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', MAX = 4;
  const loadJS = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  let db = null, SV = null, ref = null, offs = [];
  const N = {
    CFG, uid: null, code: null, host: false, players: {}, myC: 0,
    on: { players() {}, start() {}, closed() {}, ev() {}, inputs() {}, snap() {}, to() {}, obj() {} },
    async init() {
      if (db) return true;
      const b = 'https://www.gstatic.com/firebasejs/10.12.2/';
      if (!window.firebase) await loadJS(b + 'firebase-app-compat.js');
      if (!firebase.auth) await loadJS(b + 'firebase-auth-compat.js');
      if (!firebase.database) await loadJS(b + 'firebase-database-compat.js');
      const AN = 'nf' + ((new URLSearchParams(location.search).get('u') || '').replace(/\W/g, '').slice(0, 4)); // ?u=2 → 같은 브라우저에서 두 번째 플레이어 테스트
      const app = firebase.apps.find(a => a.name === AN) || firebase.initializeApp(CFG, AN);
      const auth = app.auth();
      const user = await new Promise(ok => { const un = auth.onAuthStateChanged(u => { un(); ok(u); }); });
      this.uid = user ? user.uid : (await auth.signInAnonymously()).user.uid;
      db = app.database(); SV = firebase.database.ServerValue.TIMESTAMP; return true;
    },
    async create(n) {
      for (let k = 0; k < 6; k++) {
        const code = Array.from({ length: 4 }, () => CH[Math.random() * CH.length | 0]).join('');
        const r = db.ref('nf/r/' + code); const s = await r.once('value'); if (s.exists() && Date.now() - (s.val().at || 0) < 3 * 3600e3) continue;
        await r.set({ h: this.uid, st: 'lobby', at: SV, g: 0, p: { [this.uid]: { n, c: 0 } } }); r.onDisconnect().remove();
        this.code = code; this.host = true; this.myC = 0; ref = r; this._listen(); return true;
      }
      return '방을 못 만들었어. 다시 해줘';
    },
    async join(code, n) {
      code = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 4) return '코드 4글자를 넣어줘';
      const r = db.ref('nf/r/' + code); const s = await r.once('value'); const v = s.val();
      if (!v || !v.h) return '그런 방이 없어'; if (v.st !== 'lobby') return '이미 시작한 방이야';
      const P = v.p || {}; if (Object.keys(P).length >= MAX && !P[this.uid]) return '방이 꽉 찼어 (최대 4명)';
      const used = Object.values(P).map(p => p.c); let c = 0; while (used.includes(c)) c++;
      await r.child('p/' + this.uid).set({ n, c }); r.child('p/' + this.uid).onDisconnect().remove(); r.child('in/' + this.uid).onDisconnect().remove();
      this.code = code; this.host = false; this.myC = c; ref = r; this._listen(); return true;
    },
    _listen() {
      const on = (path, ev, f) => { const rr = path ? ref.child(path) : ref; rr.on(ev, f); offs.push(() => rr.off(ev, f)); };
      on('p', 'value', s => { this.players = s.val() || {}; this.on.players(this.players); });
      on('h', 'value', s => { if (!s.val()) { const c = this.code; this.leave(true); if (c) this.on.closed(); } });
      let lastG = -1;
      on('g', 'value', s => { const g = s.val() | 0; if (g === lastG || !ref || (!g && lastG > 0)) return; const first = lastG < 0; lastG = g; if (first && g === 0) return; ref.child('seed').once('value').then(q => { if (ref) this.on.start(q.val() | 0); }); });
      if (this.host) {
        on('ev', 'child_added', s => { const v = s.val(); s.ref.remove(); this.on.ev(v); });
        on('in', 'value', s => this.on.inputs(s.val() || {}));
      } else {
        on('s', 'value', s => { const v = s.val(); if (v) this.on.snap(v); });
        on('o', 'value', s => { const v = s.val(); if (v) this.on.obj(v); });
        on('to/' + this.uid, 'child_added', s => { const v = s.val(); s.ref.remove(); this.on.to(v); });
      }
    },
    start(seed) { if (!ref || !this.host) return; ref.update({ st: 'play', seed, o: null, s: null, g: firebase.database.ServerValue.increment(1) }); },
    setObj(str) { if (ref) ref.child('o').set(str); },
    snap(s) { if (ref) ref.child('s').set(s); },
    input(o) { if (ref) ref.child('in/' + this.uid).set(o); },
    ev(o) { if (ref) { o.u = this.uid; ref.child('ev').push(o); } },
    to(u, o) { if (ref && u) ref.child('to/' + u).push(o); },
    toAll(o) { for (const u of Object.keys(this.players)) if (u !== this.uid) this.to(u, o); },
    leave(silent) {
      offs.forEach(f => f()); offs = [];
      if (ref) { if (this.host) ref.remove(); else { ref.child('p/' + this.uid).remove(); ref.child('in/' + this.uid).remove(); } ref.onDisconnect().cancel(); }
      ref = null; this.code = null; this.host = false; this.players = {};
    },
  };
  return N;
})();
