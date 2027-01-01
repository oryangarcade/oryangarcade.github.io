/* 오량 아케이드 로그인 + 클라우드 저장
   쓰는 법: </body> 바로 앞에 한 줄
   <script src="https://oryangarcade.github.io/kit/login.js" data-game="corebreaker"></script>
   새 게임은 아래 GAMES에 저장 키와 진행도 계산을 추가하면 된다. */
(()=>{
const me=document.currentScript,GID=me.dataset.game,num=v=>(+v||0),n=v=>num(v).toLocaleString('ko-KR');
const GAMES={
 corebreaker:{name:'코어 브레이커',key:'coreBreaker.v4',mount:'#menu .mb',btn:'',hud:['#btnMenu','before','pointer-events:auto;min-width:58px;height:52px;margin-right:6px;padding:0 9px;border-radius:14px;border:1px solid #ffffff26;background:#0d0a14e6;color:#fff;font-weight:800;font-size:14px;line-height:1.2'],
  prog:s=>num(s.runs)*1e5+Math.max(num(s.bestAll),num(s.best)),sum:s=>`최고 ${n(Math.max(num(s.bestAll),num(s.best)))}m · 환생 ${n(s.runs)}회`},
 jumptower:{name:'점프 타워',key:'jumptower-v1',mount:'#pMp',after:1,btn:'ghost',hud:['#top','append',''],
  prog:s=>num(s.clears)*1e4+num(s.sclears)*3e3+(s.fl||[]).length*100+(s.ach||[]).length*50+(s.own||[]).length*50+num(s.gems),sum:s=>`클리어 ${n(s.clears)}회 · 도전과제 ${(s.ach||[]).length}개 · 젬 ${n(s.gems)}`},
 dalbammart:{name:'달밤마트 야간알바',key:'dalbam1',watch:1,mount:'#title .row',after:1,btn:'',css:'margin-top:8px;color:#17152b;font-weight:600',
  prog:s=>Math.max(0,num(s.day)-1)*1e7+num(s.money),sum:s=>`${n(s.day)}일차 · 모은 돈 ${n(s.money)}원`}
};
const G=GAMES[GID];if(!G)return console.warn('[오량 로그인] 모르는 게임:',GID);
// 방문 통계
{const s=document.createElement('script');s.src=new URL('visit.js',me.src);s.dataset.game=GID;document.head.appendChild(s)}
const CFG={apiKey:'AIzaSyCJ7wGfuP_FYKgtJAn3VS0PTrK4yapkKtM',authDomain:'oryang-survivor.firebaseapp.com',projectId:'oryang-survivor',appId:'1:473275415662:web:4232f14ba0a365093dfa7f'};
const MK='oa-sync-'+GID,raw=Storage.prototype.setItem,get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{raw.call(localStorage,k,v)}catch(e){}};
const parse=t=>{try{const o=JSON.parse(t);return o&&typeof o==='object'?o:null}catch(e){return null}},prog=t=>{const o=parse(t);try{return o?G.prog(o):0}catch(e){return 0}},sum=t=>{const o=parse(t);try{return o?G.sum(o):'기록 없음'}catch(e){return '기록 있음'}};
let auth,db,user=null,ready=false,fail='',live=false,locked=false,dirty=false,busy=false,lastPush=0,savedAt=0,stopped=false;
const mark=()=>parse(get(MK))||{},setMark=at=>put(MK,JSON.stringify({uid:user.uid,at}));
// 게임이 저장할 때마다 알아채고, 클라우드 기록을 받는 중에는 덮어쓰지 못하게 막는다
Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===G.key){if(locked)return;dirty=true}return raw.call(this,k,v)};
/* ---------- 화면 ---------- */
const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;z-index:2147483000;pointer-events:none';document.body.appendChild(host);const R=host.attachShadow({mode:'open'});
R.innerHTML=`<style>*{box-sizing:border-box;font-family:"Noto Sans KR",system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}
.bg{position:absolute;inset:0;background:#000a;display:grid;place-items:center;padding:16px;pointer-events:auto}.bg[hidden],.t[hidden]{display:none}
.c{width:100%;max-width:380px;max-height:92vh;overflow:auto;background:#150f24;color:#f4efff;border:1px solid #3c2f63;border-radius:20px;padding:22px;box-shadow:0 20px 70px #000c}
h2{margin:0 0 6px;font-size:21px}p{margin:0 0 14px;font-size:15px;line-height:1.55;color:#c9bfe0}
button{display:block;width:100%;min-height:50px;margin-top:8px;border:0;border-radius:13px;font-size:16px;font-weight:700;cursor:pointer;background:#2a2142;color:#f4efff}button:focus-visible{outline:3px solid #5ce1e6;outline-offset:2px}
.g{background:#fff;color:#1f1f1f;display:flex;align-items:center;justify-content:center;gap:10px}.m{background:linear-gradient(95deg,#e05cd6,#46d9d0);color:#120a22}.o{text-align:left;padding:11px 14px;border:1px solid #4a3b78}.o small{display:block;font-weight:400;font-size:14px;color:#c9bfe0;margin-top:2px}
.t{position:absolute;left:50%;top:76px;transform:translateX(-50%);max-width:min(92vw,420px);background:#150f24f2;color:#f4efff;border:1px solid #46d9d0aa;border-radius:12px;padding:10px 16px;font-size:15px;font-weight:700;text-align:center;width:max-content}</style><div class="bg" hidden><div class="c" role="dialog" aria-modal="true"></div></div><div class="t" role="status" hidden></div>`;
const bg=R.querySelector('.bg'),card=R.querySelector('.c'),tst=R.querySelector('.t');let tt;
const toast=(s,ms=3200)=>{tst.textContent=s;tst.hidden=false;clearTimeout(tt);tt=setTimeout(()=>tst.hidden=true,ms)};
// 게임이 뒤에서 키·클릭을 먹지 않게
for(const e of['pointerdown','pointerup','click','mousedown','mouseup','touchstart','wheel','contextmenu'])host.addEventListener(e,x=>x.stopPropagation());
addEventListener('keydown',e=>{if(bg.hidden)return;e.stopImmediatePropagation();if(e.key==='Escape'&&!card.dataset.must)close()},true);
const close=()=>{bg.hidden=true};bg.addEventListener('click',e=>{if(e.target===bg&&!card.dataset.must)close()});
function dlg(title,text,btns,must){if(document.pointerLockElement)document.exitPointerLock();card.dataset.must=must?'1':'';card.textContent='';const h=document.createElement('h2');h.textContent=title;card.appendChild(h);for(const s of[].concat(text)){const p=document.createElement('p');p.textContent=s;card.appendChild(p)}
 for(const[t,cls,fn,sub]of btns){const b=document.createElement('button');b.className=cls||'';if(cls==='g')b.innerHTML='<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.300 0 24 0 14.600 0 6.500 5.400 2.600 13.200l7.900 6.200C12.400 13.700 17.700 9.500 24 9.500z"/><path fill="#4285F4" d="M47 24.500c0-1.600-.2-3.100-.4-4.500H24v9h12.900c-.6 3-2.200 5.500-4.800 7.200l7.700 6C44.400 38 47 31.800 47 24.500z"/><path fill="#FBBC05" d="M10.500 28.600a14.500 14.500 0 0 1 0-9.200l-7.900-6.200a24 24 0 0 0 0 21.600z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.400-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-7.900 6.200C6.500 42.600 14.600 48 24 48z"/></svg>';b.append(t);if(sub){const s=document.createElement('small');s.textContent=sub;b.appendChild(s)}b.onclick=fn;card.appendChild(b)}bg.hidden=false;card.querySelector('button')?.focus()}
// 메뉴 버튼
const mb=document.createElement('button');mb.type='button';mb.id='oaLogin';mb.className=G.btn||'';mb.onclick=()=>panel();
mb.style.gridColumn='1/-1';if(G.css)mb.style.cssText+=';'+G.css;const at=document.querySelector(G.mount);if(at)G.after?at.after(mb):at.prepend(mb);else{mb.style.cssText='position:fixed;right:12px;bottom:12px;z-index:9999;min-height:44px;padding:0 14px;border-radius:12px;border:0;background:#2a2142;color:#fff;font-weight:700';document.body.appendChild(mb)}
const hb=document.createElement('button');hb.type='button';hb.id='oaHud';hb.onclick=e=>{e.stopPropagation();hb.blur();panel()};{const h=G.hud&&document.querySelector(G.hud[0]);if(h){hb.style.cssText=G.hud[2];h[G.hud[1]](hb)}}
const label=()=>{hb.textContent=user?stopped?'저장 멈춤':'내 계정':'로그인';hb.title=user?'클라우드 저장 중':'구글 로그인하고 기록 저장하기';mb.textContent=user?'로그인됨 · '+(stopped?'저장 멈춤':'클라우드 저장 중'):'구글 로그인 · 기록 저장'};label();
const ago=()=>{if(!savedAt)return '아직 저장 전';const s=(Date.now()-savedAt)/1000|0;return s<60?'방금 저장됨':(s/60|0)+'분 전 저장됨'};
function panel(){if(!user)return dlg('로그인','로그인하면 '+G.name+' 기록이 클라우드에 저장돼. 폰이랑 PC에서 이어서 할 수 있어.',[['구글로 계속하기','g',login],['나중에','',close]]);
 dlg('내 계정',[user.email||user.displayName||'',stopped?'다른 기기에서 저장한 기록이 있어서 이 기기 저장은 멈춰 있어.':sum(get(G.key))+' · '+ago()],[stopped?['최신 기록 불러오기','m',()=>location.reload()]:['지금 저장','m',async()=>{const ok=await push(true);close();toast(ok?'클라우드에 저장했어':'저장 실패. 인터넷 연결을 확인해줘')}],['로그아웃','',async()=>{await push(true);live=false;close();await auth.signOut();toast('로그아웃했어. 이 기기에는 기록이 남아 있어')}],['닫기','',close]])}
/* ---------- 로그인 ---------- */
function login(){if(!ready){toast(fail||'로그인 준비 중이야. 잠깐 뒤에 다시 눌러줘');return}const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
 auth.signInWithPopup(p).then(close).catch(e=>{const c=e&&e.code||'';if(/closed-by-user|cancelled/.test(c))return;toast(c==='auth/unauthorized-domain'?'이 주소는 아직 로그인 허용이 안 됐어':c==='auth/popup-blocked'?'팝업이 막혔어. 팝업을 허용하고 다시 눌러줘':/operation-not-supported|disallowed/.test(c)?'이 앱에서는 로그인이 안 돼. 크롬이나 사파리로 열어줘':'로그인 실패: '+c,5000)})}
/* ---------- 저장·불러오기 ---------- */
const ref=()=>db.collection('gsave').doc(user.uid+'_'+GID);
function apply(c){locked=true;put(G.key,c.d);setMark(c.at);put('oa-msg-'+GID,'1');location.reload()}
// watch: localStorage.키=값 으로 바로 저장하는 게임은 setItem을 안 거쳐서, 값이 달라졌는지 직접 본다
let seen=get(G.key);
async function push(force){if(G.watch&&!busy){const c=get(G.key);if(c!==seen){seen=c;dirty=true}}if(!live||stopped||busy||!user)return false;const d=get(G.key);if(!d||!parse(d))return false;if(!force&&!dirty)return true;busy=true;const at=Date.now(),base=mark().at||0;
 try{const r=await db.runTransaction(async t=>{const c=await t.get(ref());if(c.exists&&c.data().at!==base)return 0;t.set(ref(),{uid:user.uid,g:GID,d,at});return 1});
  if(!r){stopped=true;label();dlg('다른 기기에서 플레이했어','더 최근에 저장된 기록이 있어. 기록이 꼬이지 않게 이 기기 저장은 멈췄어.',[['최신 기록 불러오기','m',()=>location.reload()],['나중에','',close]]);return false}
  setMark(at);dirty=false;lastPush=savedAt=at;return true}catch(e){console.warn('[오량 로그인] 저장 실패',e&&e.code);return false}finally{busy=false}}
async function enter(u){user=u;stopped=false;label();let c;try{const s=await ref().get();c=s.exists?s.data():null}catch(e){toast('클라우드 기록을 못 불러왔어. 새로고침해줘',5000);return}
 const l=get(G.key),k=mark(),mine=k.uid===u.uid,go=async(msg,at)=>{setMark(at);live=true;close();const ok=await push(true);if(ok||!get(G.key))toast(msg);else if(!stopped)toast('로그인됐어. 저장은 잠시 뒤 다시 해볼게');label()};
 if(!c){if(k.uid&&!mine&&prog(l)>0)return dlg('이 기기에 다른 계정 기록이 있어',sum(l),[['이 기록으로 시작','m',()=>go('이 기기 기록을 저장했어',0)],['처음부터 새로 시작','',()=>{locked=true;try{localStorage.removeItem(G.key);localStorage.removeItem(MK)}catch(e){}location.reload()}]],1);return go('로그인 완료. 이제 기록이 자동으로 저장돼',0)}
 if(mine&&k.at===c.at){savedAt=c.at;live=true;if(get('oa-msg-'+GID)){localStorage.removeItem('oa-msg-'+GID);toast('클라우드 기록을 불러왔어')}return}
 if(prog(l)<=prog(c.d)&&(mine||prog(l)===0))return apply(c);
 dlg('어떤 기록으로 할래?','고르지 않은 기록은 사라져.',[['클라우드 기록','o',()=>apply(c),sum(c.d)+' · '+new Date(c.at).toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'numeric',minute:'2-digit'})],['이 기기 기록','o',()=>go('이 기기 기록으로 저장했어',c.at),sum(l)]],1)}
setInterval(()=>{if(Date.now()-lastPush>45e3)push()},5e3);document.addEventListener('visibilitychange',()=>{if(document.hidden)setTimeout(push,50)});
// 처음 들어온 사람한테 한 번만 로그인 창을 보여준다
const hello=()=>{if(user||get('oa-tip-'+GID)||!bg.hidden)return;put('oa-tip-'+GID,'1');dlg('로그인하고 할래?',G.name+' 기록이 클라우드에 저장돼서 안 날아가. 폰이랑 PC에서 이어서 할 수도 있어.',[['구글로 계속하기','g',login],['로그인 없이 하기','',close]])};
const js=s=>new Promise((ok,no)=>{const e=document.createElement('script');e.src='https://www.gstatic.com/firebasejs/10.12.2/firebase-'+s+'-compat.js';e.onload=ok;e.onerror=no;document.head.append(e)});
(async()=>{try{await js('app');await js('auth');await js('firestore');const a=firebase.apps.find(x=>x.name==='[DEFAULT]')||firebase.initializeApp(CFG);auth=a.auth();db=a.firestore();ready=true;auth.onAuthStateChanged(u=>{if(u)enter(u);else{user=null;live=false;label();hello()}})}catch(e){fail='로그인 기능을 못 불러왔어. 새로고침해줘'}})();
})();
