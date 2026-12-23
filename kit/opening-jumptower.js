/* 점프 타워 오프닝 (도약 로고 + 통통 글자). 게임 <body> 바로 뒤에 한 줄:
   <script src="https://oryangarcade.github.io/kit/opening-jumptower.js"></script>
   누르거나 아무 키나 치면 넘어간다. */
(()=>{
// 들어올 때마다 나온다. 새로고침이거나 로그인 기록을 불러오느라 다시 열린 때만 건너뛴다
try{if(localStorage.getItem('oa-msg-jumptower')||performance.getEntriesByType('navigation')[0]?.type==='reload')return}catch(e){}
if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
const cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2147483600;background:#0b1128;cursor:pointer;touch-action:none;transition:opacity .35s';document.body.appendChild(cv);
const GL={"tt":{"J":[41.0,"M4.2 10.8Q1 8.1 1 2.4Q1 -5.8 5.2 -5.8Q6.5 -5.8 7.2 -6.2Q9.1 -7.1 9.1 -12.4V-64.5Q9.1 -66.7 14.9 -68.8Q20.6 -71 27.1 -71Q37 -71 37 -66.3V-11Q37 -4.1 36.4 0Q35.8 4.1 33.9 7.5Q31.9 10.8 28.2 12.2Q24.4 13.5 19.7 13.5Q14.9 13.5 12.7 13.4Q10.5 13.2 8.1 12.6Q5.6 11.9 4.2 10.8Z"],"U":[72.6,"M4 -27.9V-64.6Q4 -67.1 9.7 -69.1Q15.3 -71.1 22.8 -71.1Q28.8 -71.1 30.6 -68.8Q31.9 -67 31.9 -65.7V-35.9Q31.9 -24.6 32.8 -21Q33.6 -17.3 36.4 -17.3Q39.2 -17.3 40 -20.9Q40.7 -24.4 40.7 -36V-64.6Q40.7 -67.1 46.4 -69.1Q52 -71.1 59.4 -71.1Q65.7 -71.1 67.4 -68.8Q68.6 -67 68.6 -65.7V-27.9Q68.6 -13.5 60.4 -6.3Q52.1 0.8 36.5 0.8Q20.8 0.8 12.4 -6.3Q4 -13.5 4 -27.9Z"],"M":[88.0,"M19.4 0Q16.9 0 12.2 0Q7.4 0 5.7 -0.7Q4 -1.4 4 -2.9V-66Q4 -68.3 10.2 -69.7Q16.3 -71 23.3 -71Q30.3 -71 33.3 -69.2Q36.3 -67.4 36.8 -65.4L43.6 -39H44.5L50.9 -64.2Q51.6 -66.9 57.5 -69Q63.3 -71 70.3 -71Q77.3 -71 80.7 -69.9Q84 -68.8 84 -67.1V-2.9Q84 -1.6 78.3 -0.8Q72.6 0 64.4 0Q56.2 0 56.2 -2.9Q56.2 -10.8 57.9 -31H57L51.8 -4.9Q51.5 -3.4 49.4 -2.7Q47.2 -2 42.9 -2Q38.6 -2 37.7 -2.6Q36.7 -3.2 36.4 -4.9L31 -31H30.1Q31.9 -10.4 31.9 -2.9Q31.9 -0.3 19.4 0Z"],"P":[70.7,"M31.8 -2.9Q31.8 -1.6 25.7 -0.8Q19.6 0 13.5 0Q7.4 0 5.7 -0.7Q4 -1.4 4 -2.9V-67.2Q4 -72 32.8 -72Q50.2 -72 55.8 -69.6Q62.6 -66.8 65 -62Q68.2 -55.8 68.2 -46.1Q68.2 -32.8 63.6 -26.8Q60.3 -22.4 57 -21.1Q53.7 -19.8 51.6 -19.2Q49.4 -18.7 46.2 -18.4Q41.8 -18 34.2 -18L31.8 -18.1ZM31.9 -34.7H34.3Q36.2 -34.7 37.3 -35.2Q38.4 -35.8 39.2 -38.2Q40.1 -40.7 40.1 -45.2Q40.1 -49.6 39.2 -52Q38.2 -54.3 37.2 -54.8Q36.3 -55.2 35 -55.2H31.9Z"],"T":[65.1,"M18.6 -2.4V-45.4H4.7Q3.6 -45.4 2.8 -48.2Q2 -51 2 -56.5Q2 -62.1 3.2 -66.5Q4.4 -71 6.4 -71H60.5Q62 -71 62.5 -68.2Q63.1 -65.4 63.1 -60.1Q63.1 -54.8 62 -50.1Q60.9 -45.4 59 -45.4H46.5V-2.4Q46.5 -1.3 40.4 -0.7Q34.2 0 28.1 0Q21.9 0 20.2 -0.6Q18.6 -1.1 18.6 -2.4Z"],"O":[75.6,"M37.8 0.9Q29.5 0.9 23.6 -0.7Q17.6 -2.2 12.6 -6.2Q2.5 -14.1 2.5 -36.5Q2.5 -45.9 5.2 -52.9Q8 -59.9 12.9 -64Q22.5 -72 37.8 -72Q45.7 -72 51.6 -70.6Q57.4 -69.2 62.6 -65.5Q73.1 -57.9 73.1 -36.5Q73.1 -17.3 63.6 -8.2Q54.1 0.9 37.8 0.9ZM34.5 -16.2Q35.7 -14.8 37.8 -14.8Q39.9 -14.8 41.1 -16.2Q42.3 -17.7 43.1 -22.5Q43.9 -27.2 43.9 -35.7Q43.9 -44.2 43.1 -48.8Q42.3 -53.4 41.1 -54.8Q39.9 -56.2 37.8 -56.2Q35.7 -56.2 34.5 -54.8Q33.3 -53.4 32.5 -48.8Q31.7 -44.2 31.7 -35.7Q31.7 -27.2 32.5 -22.5Q33.3 -17.7 34.5 -16.2Z"],"W":[101.6,"M31.5 0Q26.7 0 25.2 -0.7Q23.7 -1.4 23.1 -3.1L1 -64.1Q1 -66 8.2 -68.5Q15.3 -71 22.6 -71Q32 -71 32.6 -65.1L36 -33.4H37.4L40.2 -65.1Q40.7 -71 53.7 -71Q58.7 -71 60.4 -69.7Q62.1 -68.3 62.3 -66.1L65.6 -33.4H67L69.6 -65.1Q69.9 -68 76.5 -69.5Q83 -71 89.5 -71Q95.9 -71 98.2 -69.1Q100.6 -67.2 100.6 -65.1L79.2 -3.1Q78.1 0 64.4 0Q60.3 0 58.9 -0.7Q57.5 -1.4 57 -3.1L51.8 -20.5H50.6L45.3 -3.1Q44.4 0 31.5 0Z"],"E":[61.0,"M54.7 0H12.3Q7.4 0 5.7 -0.7Q4 -1.4 4 -2.9V-66.2Q4 -68.8 6.4 -69.9Q8.7 -71 14.8 -71H55Q57.1 -71 57.1 -64Q57.1 -57.1 56.2 -53.5Q55.3 -49.8 53.8 -49.8Q47.3 -49.8 31.9 -51.1V-44.4Q46.7 -45 51.2 -45Q53.9 -45 53.9 -38.7Q53.9 -32.4 52.9 -29.1Q51.8 -25.9 50 -25.9L31.9 -26.3V-19.9Q49.3 -21.2 55.9 -21.2Q58 -21.2 58 -14.2Q58 -7.2 57.1 -3.6Q56.2 0 54.7 0Z"],"R":[71.6,"M32 -2.9Q32 -1.6 25.9 -0.8Q19.8 0 13.7 0Q7.5 0 5.8 -0.7Q4 -1.4 4 -2.9V-67.2Q4 -69.8 10.6 -70.9Q17.1 -72 27.1 -72Q37.1 -72 40 -72Q43 -71.9 47 -71.6Q51 -71.3 53.4 -70.6Q55.7 -69.9 58.6 -68.8Q61.4 -67.7 63 -66Q64.6 -64.2 66.1 -61.8Q68.8 -57.5 68.8 -49.5Q68.8 -41.6 66.2 -36.2Q63.5 -30.7 59.1 -27.9Q70.6 -9.8 70.6 -4.9Q70.6 0 50.9 0Q45.2 0 43 -0.5Q40.8 -1 40.2 -2.7L33.7 -23.3L32 -23.4ZM32 -38.8H34.6Q40.4 -38.8 40.4 -47.8Q40.4 -52.4 38.9 -54.3Q37.3 -56.2 35.3 -56.2H32Z"],"cap":71.0},"bh":{"점":[81.5,"M56.7 -76H75.5V-35H56.7V-49H50.1V-63H56.7ZM46.7 -35Q41.1 -35 36 -37Q30.8 -39.1 26.9 -42.9Q22.9 -39.1 17.8 -37Q12.6 -35 7 -35L4 -49Q8.6 -49 11.9 -51.8Q15.3 -54.5 16.7 -60.2H5.5V-75.2H48.1V-60.2H37Q38.4 -54.5 41.8 -51.8Q45.1 -49 49.7 -49ZM7.5 0V-31.3H75.5V0ZM26.3 -17.8V-13.5H56.7V-17.8Z"],"프":[84.0,"M76 -75.2H8V-60.1H76ZM67.3 -56.4H48.5L47.7 -42.6H36.3L35.5 -56.4H16.7L17.5 -42.6H8V-27.6H76V-42.6H66.5ZM6 -18V-3H78V-18Z"],"타":[83.5,"M76 -76H57.2V0H76V-32.1H83.5V-47.1H76ZM24.8 -47.1V-60.2H48.7V-75.2H6V-3H50.7V-18H24.8V-32.1H48.7V-47.1Z"],"워":[82.2,"M76.2 -76V0H57.3V-5.1H43.3V-19.1H57.3V-76ZM28.8 -38Q18.8 -38 12.9 -43Q7 -47.9 7 -56.6Q7 -65.3 12.9 -70.2Q18.8 -75.2 28.8 -75.2Q38.8 -75.2 44.8 -70.2Q50.8 -65.3 50.8 -56.6Q50.8 -47.9 44.8 -43Q38.8 -38 28.8 -38ZM25.1 -54.8Q25.1 -53.1 26.1 -52Q27.1 -51 28.8 -51Q30.5 -51 31.5 -52Q32.5 -53.1 32.5 -54.8V-58.4Q32.5 -60.1 31.5 -61.2Q30.5 -62.2 28.8 -62.2Q27.1 -62.2 26.1 -61.2Q25.1 -60.1 25.1 -58.4ZM54.3 -36.1V-22.1H37.8L36.8 0H19V-22.1H6V-36.1Z"]}};
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),P=(t,a,d)=>cl((t-a)/d),eo=p=>1-(1-p)**4,io=p=>p*p*(3-2*p),bk=p=>p<=0?0:1+2.7*(p-1)**3+1.7*(p-1)**2;
const rn=i=>{const x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)},IV='#fff8ea',YL='#ffcf3f',NV='#0c1330';
const FC=['#4361ee','#4cc9f0','#2ec4b6','#ffcf3f','#f26b3a','#e8467c','#8a6cf0'];
const poly=(g,q,c)=>{g.beginPath();q.forEach(p=>g.lineTo(...p));g.closePath();g.fillStyle=g.strokeStyle=c;g.lineWidth=4;g.lineJoin='round';g.fill();g.stroke()};
const rr=(g,x,y,w,h,r,c)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()};
const at=(g,x,y,sx,sy,r,f)=>{if(!sx||!sy)return;g.save();g.translate(x,y);g.rotate(r);g.scale(sx,sy);g.translate(-x,-y);f();g.restore()};
const cube=(g,x,y,s,r,c=YL)=>{g.save();g.translate(x,y);g.rotate(r);rr(g,-s/2,-s/2,s,s,s*.16,c);g.restore()};
/* 이름 */
const NM=[
{l:['JUMP','TOWER'],k:'점프 타워',w:'지금 이름 그대로. 제일 바로 알아들음'}];
/* 심볼 120x120. a = 아이보리 몸통, b = 노란 블록, j = 블록 자리 */
const up=(g,a,i,n,f)=>{const p=P(a,i/n*.55,.45);if(p>0){g.save();g.translate(0,(1-eo(p))*46);g.globalAlpha*=cl(p*3);f();g.restore()}};
const SY=[
{n:'도약',w:'아래 발판에서 위 발판으로 크게 한 번. 잔상이 따라감',j:[76,22,30],d(g,a,b){up(g,a,0,3,()=>rr(g,2,94,54,20,4,IV));up(g,a,1,3,()=>rr(g,66,58,52,20,4,IV));[[21,80,11,.1],[25,57,16,.2],[41,34,21,.35]].forEach(([x,y,z,q],i)=>{const p=P(a,.45+i*.15,.25);if(p>0)cube(g,x,y,z*bk(p),q,IV)});if(b)cube(g,74,22,30*bk(b),.5)}}];
/* 글자 스타일: 글자 하나를 baseline 기준으로 그림. q=글자 Path2D, l={w,h,i,n,u(줄 안 위치 0~1)} */
const lin=(g,y0,y1,...c)=>{const q=g.createLinearGradient(0,y0,0,y1);c.forEach((k,i)=>q.addColorStop(i/(c.length-1),k));return q};
const FN=[
{n:'통통',f:'tt',w:'글자가 제각각 튀어 오름. 제일 귀엽고 가벼움',c:'#ff7aa2',gap:46,r:l=>(rn(l.i*3+2)-.5)*.2,y:l=>l.i%2?-13:9,d(g,q,l){g.lineJoin='round';g.strokeStyle='#b52562';for(let i=24;i>=0;i-=3){g.save();g.translate(0,i);g.lineWidth=30;g.stroke(q);g.restore()}g.strokeStyle=IV;g.lineWidth=20;g.stroke(q);g.fillStyle=lin(g,-l.h,0,'#ffe066','#ff9f1c');g.fill(q);g.save();g.clip(q);g.fillStyle='#ffffff55';g.beginPath();g.ellipse(l.w/2,-l.h,l.w*.8,l.h*.36,0,0,7);g.fill();g.restore()}}];
/* 조판: 두 줄 너비를 맞추고, 아래에 한글 이름 + 발판 */
const M=80,Q=1.3,LC=new Map;
function word(n,f){const key=n+'_'+f;if(LC.has(key))return LC.get(key);const F=FN[f],G=GL[F.f],N=NM[n],W0=N.l.length>1?860:1060,L=[];let y=0,mw=0;
 N.l.forEach((s,li)=>{const tr=F.f==='tt'?9:F.f==='ab'?4:5,w1=[...s].reduce((a,c)=>a+G[c][0]+tr,-tr),H=cl(W0/w1*G.cap,170,F.f==='an'?330:250),k=H/G.cap;y+=H+(li?F.gap:0);let x=0;[...s].forEach((c,i)=>{const w=G[c][0]*k,q=new Path2D;q.addPath(new Path2D(G[c][1]),new DOMMatrix([k,0,0,k,0,0]));L.push({c,x,by:y,w,h:H,q,i,n:s.length,li});x+=w+tr*k});mw=Math.max(mw,x-tr*k);});
 for(const l of L){l.u=(l.x+l.w/2)/mw;l.r=F.r?F.r(l):0;l.dy=F.y?F.y(l):0;const c=l.cv=document.createElement('canvas');c.width=(l.w+M*2)*Q;c.height=(l.h+M*2)*Q;const g=c.getContext('2d');g.scale(Q,Q);g.translate(M,M+l.h);F.d(g,l.q,l)}
 const ky=y+(F.gap>60?172:F.f==='tt'?150:F.gap>42?128:104),o={L,W:mw,H:ky+8,ky,ord:[...L].sort((a,b)=>b.li-a.li||a.i-b.i)};if(LC.size>16)LC.delete(LC.keys().next().value);LC.set(key,o);return o}
function kor(g,o,n,f,p){if(p<=0)return;const s=.74;let x=0;g.save();g.globalAlpha*=cl(p*2);g.fillStyle=FN[f].c;for(const ch of NM[n].k){if(ch===' '){x+=26;continue}g.save();g.translate(x,o.ky+(1-eo(p))*30);g.scale(s,s);g.fill(new Path2D(GL.bh[ch][1]));g.restore();x+=GL.bh[ch][0]*s+5}g.restore();const w=(o.W-x-22)*eo(p);if(w>30)rr(g,x+22,o.ky-37,w,18,5,FN[f].c)}
const letter=(g,l,sy=1,al=1)=>{g.save();g.globalAlpha*=al;g.translate(l.x+l.w/2,l.by+l.dy);g.rotate(l.r);g.scale(2-sy>1.4?1.4:2-sy,sy);g.drawImage(l.cv,-l.w/2-M,-l.h-M,l.w+M*2,l.h+M*2);g.restore()};
/* 배경: 밤하늘 + 멀리 보이는 탑 */
function sky(g,W,H,sc){const b=g.createLinearGradient(0,0,0,H);b.addColorStop(0,'#0b1128');b.addColorStop(.6,'#16213e');b.addColorStop(1,'#2b3a70');g.fillStyle=b;g.fillRect(0,0,W,H);
 for(let i=0;i<70;i++){g.globalAlpha=.2+.5*rn(i+5);g.fillStyle='#fff';const r=Math.max(1,H*.0022*(1+rn(i)));g.fillRect(rn(i*3+1)*W,((rn(i*5+2)*H*1.6+sc*H*.12)%(H*1.1)),r,r)}
 const u=Math.min(W,H)/100;for(const[x,s,a]of[[.07,1,.24],[.94,1.25,.24],[.2,.55,.13],[.83,.6,.13]])for(let j=0;j<24;j++){g.globalAlpha=a;g.fillStyle=FC[(j*3+(s*20|0))%7];const w=(9+rn(j+s*50)*7)*u*s;g.fillRect(x*W-w/2+(rn(j*7+s)-.5)*7*u*s,H*1.08-j*6.2*u*s+sc*H*.35*s,w,2.4*u*s)}g.globalAlpha=1}
const HOP=.3,T0=.2,UP=T0+HOP*4,LOGO=2.05,ST=.13;
function scene(cv,n,si,f,t,tall){const g=cv.getContext('2d'),W=cv.width,H=cv.height;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;const o=word(n,f),K=o.ord.length,end=LOGO+K*ST,fin=end+.42,rise=io(P(t,UP,.75));sky(g,W,H,rise);
 /* 1막: 발판 타고 오르기 */
 const z=Math.min(W/(tall?900:1500),H/(tall?1500:900));
 const hp=cl((t-T0)/HOP,0,4),hi=Math.min(3,hp|0),hf=hp-hi,px=i=>i===0?-250:(i%2?1:-1)*(170+20*i),py=i=>-i*175;
 if(rise<1){g.save();g.translate(W/2,H*.66+rise*H*1.5);g.scale(z,z);g.translate(0,io(hp/4)*610);
  for(let i=-1;i<5;i++){const on=hp>=i,q=t-T0-i*HOP,sq=on&&q<.3?Math.sin(q/.3*Math.PI)*16:0,x=i<0?200:px(i),y=(i<0?190:py(i))+sq;rr(g,x-130,y+10,260,42,8,NV);rr(g,x-130,y,260,40,8,on?FC[(i+1)%7]:'#46548a');rr(g,x-130,y,260,14,8,'#ffffff44')}
  if(t<UP){const x=px(hi)+(px(hi+1)-px(hi))*hf,y=py(hi)+(py(hi+1)-py(hi))*hf-Math.sin(hf*Math.PI)*120;for(let k=3;k>0;k--){const h=Math.max(0,hf-k*.09);g.globalAlpha=.16*(4-k);cube(g,px(hi)+(px(hi+1)-px(hi))*h,py(hi)+(py(hi+1)-py(hi))*h-Math.sin(h*Math.PI)*120-36,60,h*Math.PI*(hi%2?-1:1))}g.globalAlpha=1;cube(g,x,y-36,70,hf*Math.PI*(hi%2?-1:1))}
  g.restore()}
 /* 솟구침 속도선 */
 const sp=Math.sin(P(t,UP-.05,.75)*Math.PI);if(sp>0){g.fillStyle='#fff';for(let i=0;i<34;i++){g.globalAlpha=sp*.5*rn(i+3);const h=H*(.1+.35*rn(i+8));g.fillRect(rn(i+1)*W,((rn(i+2)+t*(2.5+rn(i)))%1.5)*H-h,Math.max(1.5,W*.002),h)}g.globalAlpha=1}
 /* 2막: 로고 */
 const sy=tall?440:cl(o.H,430,560),TW=tall?Math.max(o.W,sy):sy+80+o.W,TH=tall?sy+110+o.H:Math.max(sy,o.H),s=Math.min(W*(tall?.84:.86)/TW,H*(tall?.76:.74)/TH);
 const sh=P(t,fin,.35),kk=t>fin&&sh<1?(1-sh)**2*W*.006:0;g.translate(W/2+Math.sin(t*95)*kk,H/2+Math.cos(t*83)*kk);g.scale(s,s);
 const ox=tall?-o.W/2:-TW/2+sy+80,oy=tall?-TH/2+sy+110:-o.H/2,mx=tall?-sy/2:-TW/2,my=tall?-TH/2:-sy/2,u=sy/120,S=SY[si],J=[mx+S.j[0]*u,my+S.j[1]*u];
 g.save();g.translate(mx,my);g.scale(u,u);S.d(g,P(t,LOGO-.35,.6),P(t,fin,.35));g.restore();
 const land=k=>LOGO+k*ST;
 o.ord.forEach((l,k)=>{const p=P(t,land(k)-.16,.3);if(p<=0)return;const q=t-land(k)-.02,sq=q>0&&q<.4?1-.16*Math.sin(q/.4*Math.PI*2)*(1-q/.4):1;g.save();g.translate(ox,oy);letter(g,l,Math.max(.02,bk(p))*sq,cl(p*4));g.restore()});
 g.save();g.translate(ox,oy);kor(g,o,n,f,P(t,fin+.1,.5));g.restore();
 /* 블록이 글자 위를 밟고 가서 심볼에 꽂힘 */
 const top=k=>{const l=o.ord[k];return[ox+l.x+l.w/2,oy+l.by+l.dy-l.h-38]};
 if(t>UP&&t<fin){let a,b,p,ar;const c=S.j[2]*u;if(t<LOGO){p=P(t,UP,LOGO-UP);b=top(0);a=[b[0]-(tall?260:420),H/s*.7];ar=260}else{const k=Math.min(K-1,(t-LOGO)/ST|0);if(k<K-1){a=top(k);b=top(k+1);p=(t-land(k))/ST;ar=70}else{a=top(K-1);b=J;p=P(t,land(K-1),fin-land(K-1));ar=170}}
  const ps=(q)=>[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q-Math.sin(q*Math.PI)*ar];for(let k=3;k>0;k--){g.globalAlpha=.14*(4-k);const e=ps(Math.max(0,p-k*.1));cube(g,e[0],e[1],54,p*3)}g.globalAlpha=1;const e=ps(p);cube(g,e[0],e[1],62+(b===J?(c-62)*p:0),p*Math.PI*(b===J?-2:1))}
 const r=P(t,fin,.55);if(r>0&&r<1){g.globalAlpha=(1-r)**1.4;g.strokeStyle=YL;g.lineWidth=20*(1-r);g.beginPath();g.arc(...J,60+eo(r)*420,0,7);g.stroke();for(let i=0;i<26;i++){const A=rn(i)*6.283,v=(160+rn(i+9)*560)*eo(r);cube(g,J[0]+Math.cos(A)*v,J[1]+Math.sin(A)*v+r*r*260,(10+rn(i+4)*22)*(1-r),r*8+i,FC[i%7])}g.globalAlpha=1}
 g.setTransform(1,0,0,1,0,0);const fl=t>fin?(1-P(t,fin,.18))*.4:0;if(fl>0){g.globalAlpha=fl;g.fillStyle='#fff3c4';g.fillRect(0,0,W,H);g.globalAlpha=1}
 return fin}

let t0=0,done=false,raf=0,tall=false;const SPD=1.2,LEN=4.7;
const size=()=>{const d=Math.min(1.5,devicePixelRatio||1);cv.width=innerWidth*d;cv.height=innerHeight*d;tall=innerHeight>innerWidth};
const eat=e=>{e.preventDefault();e.stopImmediatePropagation();if(e.type==='keydown'?!e.repeat:e.type==='pointerdown')end()};
const EV=['keydown','keyup'];for(const k of EV)addEventListener(k,eat,true);cv.addEventListener('pointerdown',eat);cv.addEventListener('click',e=>e.stopPropagation());addEventListener('resize',size);
function end(){if(done)return;done=true;cv.style.opacity='0';setTimeout(()=>{cancelAnimationFrame(raf);cv.remove();for(const k of EV)removeEventListener(k,eat,true);removeEventListener('resize',size)},360)}
const loop=n=>{if(!t0)t0=n;const t=(n-t0)/1000*SPD;try{scene(cv,0,0,0,t,tall)}catch(e){console.error(e);end();return}if(t>LEN)end();raf=requestAnimationFrame(loop)};
size();try{word(0,0)}catch(e){}raf=requestAnimationFrame(loop);setTimeout(end,7000);
})();
