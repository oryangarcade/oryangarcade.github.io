/* 오량 비트 온라인 랭킹 (Firebase compat SDK · 프로젝트 oryang-survivor)
   경로: beatrank/{곡id_난이도_키수}/runs/{uid} = {n, s, g, c, a, at}
   ※ Firestore 보안 규칙에 위 경로 허용이 있어야 동작함 (없으면 permission-denied → 화면에 안내만 뜸) */
(function () {
'use strict';
const FB_CFG = { apiKey: 'AIzaSyCJ7wGfuP_FYKgtJAn3VS0PTrK4yapkKtM', authDomain: 'oryang-survivor.firebaseapp.com', projectId: 'oryang-survivor', storageBucket: 'oryang-survivor.firebasestorage.app', messagingSenderId: '473275415662', appId: '1:473275415662:web:4232f14ba0a365093dfa7f' };
const R = { ready: false, user: null, nickName: '', err: null, cbs: [] };
const loadJS = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
R.init = function () {
  if (R._p) return R._p;
  return R._p = (async () => {
    try {
      const b = 'https://www.gstatic.com/firebasejs/10.12.2/';
      await loadJS(b + 'firebase-app-compat.js'); await loadJS(b + 'firebase-auth-compat.js'); await loadJS(b + 'firebase-firestore-compat.js');
      if (!firebase.apps.length) firebase.initializeApp(FB_CFG);
      R.auth = firebase.auth(); R.db = firebase.firestore(); R.ready = true;
      await new Promise(ok => {
        let first = true;
        R.auth.onAuthStateChanged(async u => {
          R.user = u; R.nickName = '';
          if (u) { try { const d = await R.db.collection('users').doc(u.uid).get(); R.nickName = (d.exists && d.data().nick) || ''; } catch (e) {} }
          R.cbs.forEach(f => { try { f(u); } catch (e) {} });
          if (first) { first = false; ok(); }
        });
      });
    } catch (e) { R.err = e; }
  })();
};
R.onAuth = f => R.cbs.push(f);
R.login = function () {
  if (!R.ready) return Promise.reject(new Error('not ready'));
  const pv = new firebase.auth.GoogleAuthProvider(); pv.setCustomParameters({ prompt: 'select_account' });
  return R.auth.signInWithPopup(pv).catch(e => {
    const c = (e && e.code) || '';
    if (c === 'auth/popup-blocked' || c === 'auth/operation-not-supported-in-this-environment') return R.auth.signInWithRedirect(pv);
    if (c !== 'auth/popup-closed-by-user' && c !== 'auth/cancelled-popup-request') throw e;
  });
};
R.nick = () => ((R.nickName || (R.user && R.user.displayName) || '플레이어') + '').slice(0, 12);
R.key = (id, dif, keys) => id + '_' + dif + '_' + keys;
R.col = key => R.db.collection('beatrank').doc(key).collection('runs');
R.top = async function (key, n) {
  const q = await R.col(key).orderBy('s', 'desc').limit(n || 20).get();
  return q.docs.map(d => Object.assign({ uid: d.id }, d.data()));
};
/* 내 기록보다 낮으면 저장 안 함. 반환: {saved, rank(20위 안이면 순위, 아니면 null)} */
R.submit = async function (key, rec) {
  const ref = R.col(key).doc(R.user.uid);
  const old = await ref.get();
  let saved = false;
  if (!old.exists || (old.data().s | 0) < rec.s) { await ref.set(rec); saved = true; }
  const top = await R.top(key, 20);
  const i = top.findIndex(r => r.uid === R.user.uid);
  return { saved, rank: i >= 0 ? i + 1 : null, best: i >= 0 ? top[i].s : (old.exists ? old.data().s : rec.s) };
};
window.BeatRank = R;
})();
