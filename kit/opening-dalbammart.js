/* 달밤마트 야간알바 오프닝 (D 초승달 로고 + 눈 쌓인 밤 글자). 게임 <body> 바로 뒤에 한 줄:
   <script src="https://oryangarcade.github.io/kit/opening-dalbammart.js"></script>
   누르거나 아무 키나 치면 넘어간다. */
(()=>{
// 들어올 때마다 나온다. 새로고침이거나 로그인 기록을 불러오느라 다시 열린 때만 건너뛴다
try{if(localStorage.getItem('oa-msg-dalbammart')||performance.getEntriesByType('navigation')[0]?.type==='reload')return}catch(e){}
if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
const cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2147483600;background:#080a18;cursor:pointer;touch-action:none;transition:opacity .35s';document.body.appendChild(cv);
const GL={"ab":{"A":[77.8,"M76.9 0L53.5 0L50.6-9.7L26.5-9.7L23.6 0L1 0L26.1-68.8L51.8-68.8L76.9 0M38.4-49.6L31.1-25.1L46-25.1L38.8-49.6"],"B":[77.8,"M53.2-68.8Q58.4-68.8 62.8-66.7Q67.1-64.5 69.7-60.6Q72.2-56.7 72.2-51.9Q72.2-39.2 60.7-35.9L60.7-35.5Q73.8-32.5 73.8-18.3Q73.8-12.9 71.2-8.7Q68.5-4.6 63.9-2.3Q59.3 0 53.8 0L7.4 0L7.4-68.8L53.2-68.8M29.5-53.7L29.5-42L44.7-42Q46.9-42 48.4-43.6Q49.8-45.1 49.8-47.4L49.8-48.4Q49.8-50.6 48.3-52.2Q46.8-53.7 44.7-53.7L29.5-53.7M29.5-27.8L29.5-16L46.3-16Q48.5-16 50-17.6Q51.4-19.1 51.4-21.4L51.4-22.4Q51.4-24.7 50-26.2Q48.5-27.8 46.3-27.8"],"D":[77.8,"M37.2-68.8Q73.3-68.8 73.3-34.4Q73.3 0 37.2 0L7.4 0L7.4-68.8L37.2-68.8M29.5-52.3L29.5-16.5L36.8-16.5Q50.7-16.5 50.7-31.4L50.7-37.4Q50.7-52.3 36.8-52.3"],"L":[66.7,"M7.4 0L7.4-68.8L29.5-68.8L29.5-17.6L64.8-17.6L64.8 0"],"M":[94.4,"M88.4 0L66.5 0L66.5-24.8Q66.5-29.4 66.9-34.2Q67.2-39.1 67.6-42.4Q68-45.7 68.1-46.6L67.7-46.6L55 0L37.7 0L24.9-46.5L24.5-46.5Q24.6-45.6 25.1-42.4Q25.5-39.1 25.9-34.2Q26.3-29.4 26.3-24.8L26.3 0L6 0L6-68.8L37.2-68.8L47.6-29.1L48-29.1L58.3-68.8L88.4-68.8"],"R":[77.8,"M72.7-47.7Q72.7-41.4 69.3-36.3Q65.9-31.2 59.4-28.8L74.7 0L49.9 0L37.7-25.1L29.5-25.1L29.5 0L7.4 0L7.4-68.8L49.5-68.8Q56.9-68.8 62.2-66Q67.4-63.1 70-58.2Q72.7-53.4 72.7-47.7M50.2-46.8Q50.2-49.5 48.4-51.3Q46.6-53.1 44-53.1L29.5-53.1L29.5-40.4L44-40.4Q46.6-40.4 48.4-42.2Q50.2-44.1 50.2-46.8"],"T":[72.2,"M69.5-51.2L47-51.2L47 0L24.9 0L24.9-51.2L2.3-51.2L2.3-68.8L69.5-68.8"],"cap":68.8},"bh":{"간":[84.5,"M77-60.7L77-76L58.2-76L58.2-28.5L77-28.5L77-45.6L84.5-45.6L84.5-60.7L77-60.7M5-48L7-33Q21.1-33 30.3-36.4Q39.5-39.7 44.6-48.9Q49.7-58.1 49.7-75L7-75L7-60.2L29.2-60.2Q29.2-54.5 22.2-51.2Q15.2-48 5-48M77-15L27.8-15L27.8-28.5L9-28.5L9 0L77 0"],"달":[83.5,"M76-65.5L76-75.8L57.3-75.8L57.3-42L76-42L76-51.8L83.5-51.8L83.5-65.5L76-65.5M6-75L6-42.9L50.6-42.9L50.6-55.6L24.8-55.6L24.8-62.2L48.6-62.2L48.6-75L6-75M26.8-14L76-14L76-39L8-39L8-28L57.3-28L57.3-25L8-25L8 0L77 0L77-11L26.8-11"],"마":[83.8,"M76.3-46.1L76.3-76L57.5-76L57.5 0L76.3 0L76.3-31.1L83.8-31.1L83.8-46.1L76.3-46.1M50.7-3L50.7-75.2L6-75.2L6-3L50.7-3M24.8-60.2L31.9-60.2L31.9-18L24.8-18"],"바":[83.5,"M76-45.1L76-76L57.2-76L57.2 0L76 0L76-30.1L83.5-30.1L83.5-45.1L76-45.1M6-3L50.6-3L50.6-75.2L31.8-75.2L31.8-53.6L24.8-53.6L24.8-75.2L6-75.2L6-3M24.8-38.6L31.8-38.6L31.8-18L24.8-18"],"밤":[83.7,"M76.2-62.1L76.2-76L57.4-76L57.4-33.6L76.2-33.6L76.2-47.6L83.7-47.6L83.7-62.1L76.2-62.1M24.8-75L6-75L6-34.6L50.6-34.6L50.6-75L31.8-75L31.8-69.6L24.8-69.6L24.8-75M31.8-49.6L24.8-49.6L24.8-54.6L31.8-54.6L31.8-49.6M76.2 0L76.2-30L8-30L8 0L76.2 0M26.8-16.9L57.4-16.9L57.4-13.1L26.8-13.1"],"알":[83.5,"M32.5-76.1L32.5-76.2L24.8-76.2L24.8-76.1Q15.9-76.1 11-71.6Q6-67.1 6-59.1Q6-51.1 11-46.6Q15.9-42.1 24.8-42.1L32.5-42.1Q41.4-42.1 46.4-46.6Q51.3-51.1 51.3-59.1Q51.3-67.1 46.4-71.6Q41.4-76.1 32.5-76.1M76-65.5L76-76L57.3-76L57.3-41.8L76-41.8L76-52.8L83.5-52.8L83.5-65.5L76-65.5M30.2-55.7L27.1-55.7Q25.5-55.7 24.6-56.7Q23.6-57.6 23.6-59.2Q23.6-60.9 24.6-61.8Q25.5-62.7 27.1-62.7L30.2-62.7Q31.9-62.7 32.8-61.8Q33.7-60.9 33.7-59.2Q33.7-57.6 32.8-56.7Q31.9-55.7 30.2-55.7M26.8-14L76-14L76-39L8-39L8-28L57.3-28L57.3-25L8-25L8 0L77 0L77-11L26.8-11"],"야":[83.5,"M6-23.5L6-53.5Q6-64.6 11.7-70.3Q17.4-76 28.5-76Q39.6-76 45.3-70.3Q51-64.6 51-53.5L51-23.5Q51-12.4 45.3-6.7Q39.6-1 28.5-1Q17.4-1 11.7-6.7Q6-12.4 6-23.5M76-61.2L76-76L57.2-76L57.2 0L76 0L76-16L83.5-16L83.5-31.1L76-31.1L76-46.1L83.5-46.1L83.5-61.2L76-61.2M25-57.5L25-19.5Q25-16 28.5-16Q32-16 32-19.5L32-57.5Q32-61 28.5-61Q25-61 25-57.5"],"트":[84,"M26.8-57.2L26.8-60.8L76-60.8L76-75L8-75L8-25.2L76-25.2L76-39.4L26.8-39.4L26.8-43L75-43L75-57.2L26.8-57.2M78-3L78-17.2L6-17.2L6-3"]}};
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),P=(t,a,d)=>cl((t-a)/d),eo=p=>1-(1-p)**4,ei=p=>p*p*p,io=p=>p*p*(3-2*p),bk=p=>p<=0?0:1+2.7*(p-1)**3+1.7*(p-1)**2;
const rn=i=>{const x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)},IV='#f6efe4',RD='#ff3046',YL='#ffd34a',TAU=6.2832;
const rr=(g,x,y,w,h,r,c)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()};
const disc=(g,x,y,r,c)=>{g.beginPath();g.arc(x,y,Math.max(0,r),0,7);g.fillStyle=c;g.fill()};
const at=(g,x,y,sx,sy,r,f)=>{if(!sx||!sy)return;g.save();g.translate(x,y);g.rotate(r);g.scale(sx,sy);g.translate(-x,-y);f();g.restore()};
const pc={},pf=(g,d,c,rule)=>{g.fillStyle=c;g.fill(pc[d]||(pc[d]=new Path2D(d)),rule||'nonzero')};
const lin=(g,y0,y1,...c)=>{const q=g.createLinearGradient(0,y0,0,y1);c.forEach((k,i)=>q.addColorStop(i/(c.length-1),k));return q};
const arc=(g,x,y,r,w,a,b,c,cc)=>{g.beginPath();g.arc(x,y,r,a,b,cc);g.lineWidth=w;g.strokeStyle=c;g.stroke()};
/* 심볼 120x120. a = 아이보리 몸통, b = 색 조각(0~1), j = 색 조각이 꽂히는 자리 [x,y,반지름] */
const up=(g,a,i,n,f)=>{const p=P(a,i/n*.55,.45);if(p>0){g.save();g.translate(0,(1-eo(p))*46);g.globalAlpha*=cl(p*3);f();g.restore()}};
const pop=(g,a,f)=>at(g,60,60,bk(a),bk(a),0,f);
const HA='M28 112C14 88 6 70 7 50 9 24 40 16 60 38 80 16 111 24 113 50 114 70 106 88 92 112';
const SY={m:[{n:'D 초승달',w:'첫 글자 D. 둥근 쪽이 그대로 초승달',j:[84,60,22],d(g,a,b){up(g,a,0,1,()=>rr(g,12,8,27,104,1,IV));if(b)at(g,49,60,bk(b),bk(b),(1-eo(b))*1.2,()=>pf(g,'M49 8A52 52 0 0 1 49 112A72 72 0 0 0 49 8Z',YL))}}]};
/* 글자 스타일: 글자 하나를 baseline 기준으로 그림. l={w,h,i,n,li,u,k} */
const glow=(g,q,c,b,n=1)=>{g.save();g.shadowColor=c;g.shadowBlur=b;g.fillStyle=c;for(let i=0;i<n;i++)g.fill(q);g.restore()};
const cut=(g,f)=>{g.save();g.globalCompositeOperation='destination-out';g.fillStyle='#000';f();g.restore()};
const FN={m:[{n:'눈 쌓인 밤',f:'ab',w:'빨간 글자 위에 눈이 두툼하게, 고드름까지',c:'#ff5a3c',gap:56,d(g,q,l){for(let i=16;i>0;i-=2){g.save();g.translate(0,i);g.fillStyle='#7c1410';g.fill(q);g.restore()}g.fillStyle=lin(g,-l.h,0,'#ff5a3c','#d92a1c');g.fill(q);
 const m=l.cx||(l.cx=document.createElement('canvas').getContext('2d')),st=3,top=[];for(let x=0;x<l.w;x+=st){let y=-l.h-2;while(y<0&&!m.isPointInPath(q,x,y))y+=3;top.push(y<-l.h*.55?y:null)}g.fillStyle='#fff';let run=[];const flush=()=>{if(run.length>9){const a=run[0],z=run[run.length-1],L=z[0]-a[0];g.beginPath();g.moveTo(a[0]-6,a[1]+9);g.quadraticCurveTo(a[0]-8,a[1]-15,a[0]+12,a[1]-15);for(const[x,y]of run)if(x>a[0]+12&&x<z[0]-12)g.lineTo(x,y-15-3*Math.sin(x*.05+l.i));g.quadraticCurveTo(z[0]+8,z[1]-15,z[0]+6,z[1]+9);const n=Math.max(2,Math.round(L/24));for(let i=n;i>0;i--){const x1=a[0]-6+(L+12)*(i-1)/n,x0=a[0]-6+(L+12)*i/n,y=run[Math.min(run.length-1,Math.max(0,((i-.5)/n*run.length)|0))][1],dr=10+rn(i*7+l.i*3+l.li)*26;g.bezierCurveTo(x0-3,y+9+dr,x1+3,y+9+dr,x1,y+9)}g.closePath();g.fill()}run=[]};top.forEach((y,i)=>{if(y===null||(run.length&&Math.abs(y-run[run.length-1][1])>6))flush();if(y!==null)run.push([i*st,y])});flush()}}]};
const pt=(g,x,y)=>{const p=g.getTransform().transformPoint(new DOMPoint(x,y));return[p.x,p.y]};
const NM={r:{l:['REACTION','STATION'],k:'리액션 방송국'},m:{l:['DALBAM','MART'],k:'달밤마트 야간알바'}};
/* 조판: 두 줄 너비를 맞추고 아래에 한글 이름 + 줄 */
const M=80,Q=1.3,LC={};
function word(G0,f){const key=G0+f;if(LC[key])return LC[key];const F=FN[G0][f],G=GL[F.f],N=NM[G0],W0=900,L=[];let y=0,mw=0;
 N.l.forEach((s,li)=>{const tr=F.tr||(F.f==='an'?5:4),w1=[...s].reduce((a,c)=>a+G[c][0]+tr,-tr),H=W0/w1*G.cap,k=W0/w1;let hy=Math.min(H,330),ky=hy/G.cap;y+=hy+(li?F.gap:0);let x=0;[...s].forEach((c,i)=>{const w=G[c][0]*k;let e=1;if(F.wave)e=.52+.62*Math.abs(Math.sin((i+.7)*1.13+li*.9))*(.65+.35*Math.sin((x+w/2)/W0*3.14));const h=hy*e,q=new Path2D;q.addPath(new Path2D(G[c][1]),new DOMMatrix([k,0,0,ky*e,0,0]));L.push({c,x,by:F.wave&&li?y-hy+h:y,w,h,q,i,n:s.length,li});x+=w+tr*k});mw=Math.max(mw,x-tr*k)});
 for(const l of L){l.u=(l.x+l.w/2)/mw;l.r=F.r?F.r(l):0;const c=l.cv=document.createElement('canvas');c.width=(l.w+M*2)*Q;c.height=(l.h+M*2)*Q;const g=c.getContext('2d');g.scale(Q,Q);g.translate(M,M+l.h);F.d(g,l.q,l)}
 const yb=Math.max(...L.map(l=>l.by)),kb=yb+122,o={L,W:mw,H:kb+6,ky:kb,ord:[...L].sort((a,b)=>a.u-b.u)};let kx=0;for(const ch of N.k)kx+=ch===' '?26:GL.bh[ch][0]*.72+5;o.kx=kx;return LC[key]=o}
function kor(g,G0,o,f,p,bar=1){if(p<=0)return;const s=.72;let x=0;g.save();g.globalAlpha*=cl(p*2);g.fillStyle=FN[G0][f].c;for(const ch of NM[G0].k){if(ch===' '){x+=26;continue}g.save();g.translate(x,o.ky+(1-eo(p))*30);g.scale(s,s);g.fill(new Path2D(GL.bh[ch][1]));g.restore();x+=GL.bh[ch][0]*s+5}g.restore();const w=(o.W-x-22)*eo(p);if(bar&&w>30)rr(g,x+22,o.ky-34,w,14,2,FN[G0][f].c)}
const letter=(g,l,s=1,al=1)=>{g.save();g.globalAlpha*=al;g.translate(l.x+l.w/2,l.by-l.h/2);g.rotate(l.r);g.scale(s,s);g.drawImage(l.cv,-l.w/2-M,-l.h/2-M,l.w+M*2,l.h+M*2);g.restore()};
const txt=(g,s,x,y,z,c)=>{const G=h=>GL.an[h]?[GL.an[h],1,0]:[GL.bh[h],.98,-4],w=[...s].reduce((a,h)=>a+G(h)[0][0]*G(h)[1]+3,0)*z/100;x-=w/2;g.fillStyle=c;for(const h of s){const[q,k,d]=G(h);g.save();g.translate(x,y+z*.43+d*z/100);g.scale(z/100*k,z/100*k);g.fill(pc[q[1]]||(pc[q[1]]=new Path2D(q[1])));g.restore();x+=(q[0]*k+3)*z/100}};
const NUM=[];
/* 배경 */
function snow(g,W,H,t){const U=Math.min(W,H);for(let i=0;i<90;i++){const d=.35+rn(i),y=((rn(i+7)+t*(.05+.09*d))%1.04)*H,x=((rn(i+3)+Math.sin(t+i)*.01+t*.012)%1)*W;g.globalAlpha=.22+.45*rn(i+1);disc(g,x,y,U*.0036*d,'#fff')}g.globalAlpha=1}
function bgM(g,W,H){const b=g.createLinearGradient(0,0,0,H);b.addColorStop(0,'#080a18');b.addColorStop(.7,'#131836');b.addColorStop(1,'#222852');g.fillStyle=b;g.fillRect(0,0,W,H)}
const BOOM=1.52;
function scene(cv,G0,si,f,t,tall){const g=cv.getContext('2d'),W=cv.width,H=cv.height,R=G0==='r';g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;const o=word(G0,f),K=o.ord.length,LOGO=R?1.86:2.25,ST=R?.075:.115,SP=(K-1)*ST,end=LOGO+SP,fin=end+.45,land=k=>LOGO+k*ST,col=R?RD:YL,D=Math.hypot(W,H);
 const last=o.ord.reduce((a,l,k)=>t>=land(k)?Math.max(a,land(k)):a,-9);
 /* 1막 */
 if(R){let am=t<BOOM?.02+.3*ei(cl(t/BOOM)):.36*Math.exp(-(t-BOOM)*2.6);if(t>=LOGO)am=Math.max(am,.2*Math.exp(-(t-last)*7));if(t>fin)am=Math.max(am,.4*Math.exp(-(t-fin)*3),.03);bgR(g,W,H,t,am);
  if(t<BOOM){const j=NUM.filter(x=>t>=x[0]).length-1,z=Math.min(W/(tall?620:1250),H/(tall?1100:640));g.save();g.translate(W/2,H/2);if(j>=0){const q=t-NUM[j][0],k=(.62+j*.12)*(1+.22*(1-eo(cl(q/.15)))),jt=j*j*.55*z;g.translate((rn(t*70|0)-.5)*jt,(rn((t*70|0)+9)-.5)*jt);const x=P(t,BOOM-.12,.12);g.scale(z*k*(1-ei(x)*.9),z*k*(1-ei(x)*.9));txt(g,NUM[j][1],0,0,tall?112:170,j>4?RD:IV)}g.restore();
   const u=Math.min(W,H)*.02;if(t*2.6%1<.62)disc(g,u*2.6,u*2.6,u,RD);disc(g,W/2,H/2,Math.min(W,H)*.09*ei(P(t,BOOM-.1,.1)),RD)}
 }else{bgM(g,W,H);if(t<LOGO){const zm=1+7.5*ei(P(t,1.5,.62)),z=Math.min(W/(tall?760:1300),H/(tall?1000:640)),gy=H*(tall?.66:.8);g.save();g.translate(W/2,gy-58*z);g.scale(zm,zm);g.translate(-W/2,-(gy-58*z));
   const mr=eo(P(t,.05,1.1));disc(g,W/2+(tall?120:330)*z,gy-120*z-mr*(tall?330:300)*z,62*z,YL);g.fillStyle='#2b3263';g.fillRect(-W,gy,W*3,H);g.fillStyle='#dfe6ff';g.fillRect(-W,gy,W*3,9*z);
   g.translate(W/2,gy);g.scale(z,z);const fl=[.62,.68,.78,.82,.95].filter(x=>t>x).length%2,on=fl?1:0,dr=eo(P(t,1.15,.32))*46;
   if(on){const q=g.createLinearGradient(0,0,0,170);q.addColorStop(0,'#fff0b866');q.addColorStop(1,'#fff0b800');g.fillStyle=q;g.beginPath();g.moveTo(-210,9);g.lineTo(210,9);g.lineTo(330,170);g.lineTo(-330,170);g.fill()}
   g.fillStyle='#0d1024';g.fillRect(-250,-190,500,194);g.fillStyle=on?'#fff0b8':'#1a1f40';g.fillRect(-226,-128,452,130);g.fillStyle=on?'#e8432a':'#3a1a26';g.fillRect(-262,-200,524,58);g.fillStyle=on?IV:'#565a80';for(let i=0;i<5;i++)rr(g,-96+i*40,-184,30,26,2,on?IV:'#565a80');g.fillStyle='#fff';g.fillRect(-268,-212,536,14);
   g.fillStyle=on?'#c9a24a':'#10132a';for(const s of[-1,1])for(let i=0;i<3;i++)g.fillRect(s*150-52,-104+i*36,104,8);
   g.fillStyle='#0d1024';g.fillRect(-62,-128,124,132);g.fillStyle='#fff8dc';if(on)g.fillRect(-dr,-122,dr*2,126);for(const s of[-1,1]){g.fillStyle=on?'#ffe08a':'#1f254c';g.fillRect(s>0?dr:-dr-54+Math.max(0,dr-4)*.9,-122,Math.max(3,54-Math.max(0,dr-4)*.9),126)}
   const ey=P(t,.28,.1)*(1-P(t,.62,.06)),bl=t>.42&&t<.48?.1:1;if(ey)for(const x of[-352,-322])at(g,x,-26,1,bl*ey,0,()=>disc(g,x,-26,7,YL));g.restore()}
  }
 /* 2막 */
 if(R&&t>=BOOM){const r=P(t,BOOM,.42);if(r<1){disc(g,W/2,H/2,D*.6*eo(r),RD);disc(g,W/2,H/2,D*.6*eo(P(t,BOOM+.09,.42)),'#0b0607')}for(let i=0;i<60;i++){const q=t-BOOM,l=.7+rn(i+1)*.8;if(q>l)continue;const a=rn(i)*TAU,v=(.25+rn(i+9)*.8)*D*.55*(1-Math.exp(-q*3.4)),z=D*(.004+rn(i+4)*.008)*(1-q/l);g.save();g.translate(W/2+Math.cos(a)*v,H/2+Math.sin(a)*v+H*.14*q*q);g.rotate(a+q*8*(rn(i+2)-.5));g.fillStyle=i%3?i%2?IV:'#8a7a76':RD;g.fillRect(-z,-z*.6,z*2,z*1.2);g.restore()}}
 if(!R&&t>=LOGO-.14){g.globalAlpha=1;bgM(g,W,H);const fy=P(t,LOGO-.14,.5);if(fy<1){g.globalAlpha=(1-fy)**2;g.fillStyle='#fff8dc';g.fillRect(0,0,W,H);g.globalAlpha=1}}
 const vis=t>=(R?BOOM+.1:LOGO-.14);
 if(vis){const sy=tall?430:cl(o.H,420,540),gp=tall?90:84,TW=tall?Math.max(o.W,sy):sy+gp+o.W,TH=tall?sy+gp+o.H:Math.max(sy,o.H),s=Math.min(W*.84/TW,H*(tall?.74:.7)/TH);
  let kk=0;for(const[a,m]of[[R?last:-9,.0035],[fin,.007]]){const p=(t-a)/.3;if(p>0&&p<1)kk+=(1-p)**2*W*m}
  g.save();g.translate(W/2+Math.sin(t*95)*kk,H/2+Math.cos(t*83)*kk);g.scale(s,s);
  const ox=tall?-o.W/2:-TW/2+sy+gp,oy=tall?-TH/2+sy+gp:-o.H/2,mx=tall?-sy/2:-TW/2,my=tall?-TH/2:-sy/2,u=sy/120,S=SY[G0][si],J=[mx+S.j[0]*u,my+S.j[1]*u];
  g.save();g.translate(mx,my);g.scale(u,u);S.d(g,P(t,LOGO-.2,.6),P(t,fin-.03,.36));g.restore();
  o.ord.forEach((l,k)=>{const T=land(k);if(R){const p=P(t,T-.13,.16);if(p>0){g.save();g.translate(ox,oy);letter(g,l,1+1.2*(1-ei(p)),cl(p*2));g.restore()}}else{const q=t-T;if(q<-.12)return;const lit=q>.26||(q>0&&q<.05)||(q>.11&&q<.16);g.save();g.translate(ox,oy+(1-eo(P(q,-.12,.3)))*-26);letter(g,l,1,lit?1:.16);g.restore()}});
  const p2=P(t,fin+.08,.5);
  if(R){const p=P(t,LOGO,SP),x0=(o.kx+22)*eo(p2),x1=o.W*p;if(t>LOGO-.05&&x1>x0)rr(g,ox+x0,oy+o.ky-34,x1-x0,14,2,FN.r[f].c);g.save();g.translate(ox,oy);kor(g,G0,o,f,p2,0);g.restore();
   if(t>LOGO-.05&&t<fin){const a=[ox+o.W*p,oy+o.ky-27],q=P(t,end,fin-end),r=26+(S.j[2]*u-26)*q;const e=k=>[a[0]+(J[0]-a[0])*k,a[1]+(J[1]-a[1])*k-Math.sin(k*3.14)*(tall?120:200)];for(let k=4;k>0;k--){const z=e(Math.max(0,io(q)-k*.05));g.globalAlpha=.1*(5-k);disc(g,z[0],z[1],r,RD)}g.globalAlpha=1;disc(g,...e(io(q)),r,RD)}}
  else{g.save();g.translate(ox,oy);kor(g,G0,o,f,p2);g.restore();if(t<fin){const p=P(t,LOGO-.14,SP+.14),q=P(t,end,fin-end),top=[ox+o.W*p,oy-62-Math.sin(p*3.14)*(tall?90:26)],X=ox+o.W,Y=oy-62,e=q<=0?top:[X+(J[0]-X)*io(q),Y+(J[1]-Y)*io(q)-Math.sin(io(q)*3.14)*(tall?160:50)],r=40+(S.j[2]*u-40)*io(q);const h=g.createRadialGradient(...e,r*.6,...e,r*4.5);h.addColorStop(0,'#ffd34a55');h.addColorStop(1,'#ffd34a00');g.fillStyle=h;g.fillRect(e[0]-r*5,e[1]-r*5,r*10,r*10);disc(g,...e,r,YL)}}
  const r=P(t,fin,.55);if(r>0&&r<1){g.globalAlpha=(1-r)**1.4;g.strokeStyle=col;g.lineWidth=20*(1-r);g.beginPath();g.arc(...J,60+eo(r)*420,0,7);g.stroke();g.globalAlpha=1}
  g.restore()}
 if(!R)snow(g,W,H,t);
 const fl=t>fin?(1-P(t,fin,.18))*.35:0;if(fl>0){g.globalAlpha=fl;g.fillStyle=R?'#ffd9d9':'#fff3c4';g.fillRect(0,0,W,H);g.globalAlpha=1}return fin}

let t0=0,done=false,raf=0,tall=false;const SPD=1.1,LEN=4.9;
const size=()=>{const d=Math.min(1.5,devicePixelRatio||1);cv.width=innerWidth*d;cv.height=innerHeight*d;tall=innerHeight>innerWidth};
const eat=e=>{e.preventDefault();e.stopImmediatePropagation();if(e.type==='keydown'?!e.repeat:e.type==='pointerdown')end()};
const EV=['keydown','keyup'];for(const k of EV)addEventListener(k,eat,true);cv.addEventListener('pointerdown',eat);cv.addEventListener('click',e=>e.stopPropagation());addEventListener('resize',size);
function end(){if(done)return;done=true;cv.style.opacity='0';setTimeout(()=>{cancelAnimationFrame(raf);cv.remove();for(const k of EV)removeEventListener(k,eat,true);removeEventListener('resize',size)},360)}
const loop=n=>{if(!t0)t0=n;const t=Math.max(0,(n-t0)/1000*SPD);try{scene(cv,'m',0,0,t,tall)}catch(e){console.error(e);end();return}if(t>LEN)end();raf=requestAnimationFrame(loop)};
size();try{word('m',0)}catch(e){}raf=requestAnimationFrame(loop);setTimeout(end,8000);
})();
