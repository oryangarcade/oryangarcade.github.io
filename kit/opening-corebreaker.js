/* 코어 브레이커 오프닝 (CB 로고). 게임 <body> 바로 뒤에 한 줄:
   <script src="https://oryangarcade.github.io/kit/opening-corebreaker.js"></script>
   누르거나 아무 키나 치면 넘어간다. */
(()=>{
// 들어올 때마다 나온다. 새로고침이거나 로그인 기록을 불러오느라 다시 열린 때만 건너뛴다
try{if(localStorage.getItem('oa-msg-corebreaker')||performance.getEntriesByType('navigation')[0]?.type==='reload')return}catch(e){}
if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
const cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2147483600;background:#060405;cursor:pointer;touch-action:none;transition:opacity .35s';document.body.appendChild(cv);
const GL={"an":{"C":[47.41,"M23.8 0.8Q14.5 0.8 8.8 -5Q3.1 -10.8 3.1 -21.3V-60.9Q3.1 -73.4 8.1 -80.1Q13 -86.7 24.2 -86.7Q30.3 -86.7 35.1 -84.5Q39.8 -82.2 42.6 -77.8Q45.3 -73.3 45.3 -66.5V-51.7H28.2V-64.4Q28.2 -68.2 27.2 -69.6Q26.3 -70.9 24.2 -70.9Q21.8 -70.9 21 -69.2Q20.2 -67.4 20.2 -64.6V-21.5Q20.2 -18 21.2 -16.5Q22.3 -15 24.2 -15Q26.4 -15 27.3 -16.8Q28.2 -18.7 28.2 -21.5V-37H45.5V-20.8Q45.5 -9.4 39.8 -4.3Q34.1 0.8 23.8 0.8Z"],"O":[48.63,"M24.3 0.8Q14 0.8 8.6 -5.4Q3.1 -11.7 3.1 -23.4V-64.3Q3.1 -75.3 8.5 -81Q13.9 -86.7 24.3 -86.7Q34.7 -86.7 40.1 -81Q45.5 -75.3 45.5 -64.3V-23.4Q45.5 -11.7 40.1 -5.4Q34.6 0.8 24.3 0.8ZM24.5 -15Q28.4 -15 28.4 -22.6V-64.6Q28.4 -70.9 24.6 -70.9Q20.3 -70.9 20.3 -64.4V-22.5Q20.3 -18.5 21.2 -16.8Q22.2 -15 24.5 -15Z"],"R":[47.66,"M3.8 0V-85.9H30.2Q36.8 -85.9 40.1 -82.9Q43.5 -79.9 44.7 -74.5Q45.8 -69.1 45.8 -61.9Q45.8 -54.8 44 -50.6Q42.2 -46.4 37.3 -44.8Q41.4 -44 43 -40.8Q44.6 -37.6 44.6 -32.5V0H27.7V-33.6Q27.7 -37.4 26.1 -38.3Q24.6 -39.2 21.2 -39.2V0ZM21.3 -54.1H25.4Q29 -54.1 29 -61.9Q29 -66.9 28.2 -68.5Q27.4 -70 25.3 -70H21.3Z"],"E":[41.16,"M3.8 0V-85.9H38.2V-69.3H21.3V-52.6H37.5V-36.4H21.3V-16.7H39.3V0Z"],"B":[47.85,"M3.8 0V-85.9H27.1Q36.5 -85.9 40.7 -81.4Q45 -76.8 45 -66.3V-62.5Q45 -56.5 42.8 -52.7Q40.7 -49 36.2 -47.8Q42 -46.3 44 -40.9Q46 -35.5 46 -27.8Q46 -19.4 44.4 -13.2Q42.9 -6.9 38.8 -3.5Q34.7 0 27.1 0ZM20.6 -53.6H24.1Q26.5 -53.6 27.2 -55.4Q27.9 -57.3 27.9 -59.9V-68.5Q27.9 -72.7 24.2 -72.7H20.6ZM22.3 -15.1Q29 -15.1 29 -21.5V-32.2Q29 -35.9 27.9 -38Q26.8 -40.1 23.8 -40.1H20.6V-15.2Q21.7 -15.1 22.3 -15.1Z"],"A":[48.54,"M1.5 0 9.8 -85.9H38.9L47.1 0H30.8L29.6 -13.9H19.2L18.2 0ZM20.5 -27.6H28.3L24.5 -71.3H23.7Z"],"K":[47.22,"M3.8 0V-85.9H20.8V-51.5L28.8 -85.9H46.1L36.5 -46.6L48.1 0H30.3L20.9 -41.6V0Z"]},"bh":{"코":[84.0,"M57.2 -25V-37.5H8V-52.5H57.2V-60H8V-75H76L75 -25ZM48.4 -18H78V-3H6V-18H29.6V-30.5H48.4Z"],"어":[82.0,"M76 -76V0H57.2V-32.1H51V-23.5Q51 -12.4 45.3 -6.7Q39.6 -1 28.5 -1Q17.4 -1 11.7 -6.7Q6 -12.4 6 -23.5V-53.5Q6 -64.6 11.7 -70.3Q17.4 -76 28.5 -76Q39.6 -76 45.3 -70.3Q51 -64.6 51 -53.5V-47.1H57.2V-76ZM32 -57.5Q32 -61 28.5 -61Q25 -61 25 -57.5V-19.5Q25 -16 28.5 -16Q32 -16 32 -19.5Z"],"브":[84.2,"M76.2 -30.1V-75.2H57.4V-67.6H26.8V-75.2H8V-30.1ZM57.4 -45.1H26.8V-52.6H57.4ZM78.2 -18H6V-3H78.2Z"],"레":[88.0,"M60.2 -76H41.4L41.3 -47.1H37.1V-32.1H41.3L41.4 -1H60.2ZM82 -76H63.2V0H82ZM35.1 -75.2H6V-60.1H17.5V-47.1H6V-3H37.1V-18H23.8V-32.1H35.1Z"],"이":[82.2,"M57.4 -76V0H76.2V-76ZM28.4 -75.2Q17.4 -75.2 11.7 -69.4Q6 -63.6 6 -52.4V-25.8Q6 -14.6 11.7 -8.8Q17.4 -3 28.4 -3Q39.4 -3 45.1 -8.8Q50.8 -14.6 50.8 -25.8V-52.4Q50.8 -63.6 45.1 -69.4Q39.4 -75.2 28.4 -75.2ZM28.4 -60.2Q32.1 -60.2 32.1 -56.4V-21.8Q32.1 -18 28.4 -18Q24.7 -18 24.7 -21.8V-56.4Q24.7 -60.2 28.4 -60.2Z"],"커":[82.0,"M76 -76V0H57.2V-32.1H46.7V-40.6Q44.1 -28.9 38.5 -20.5Q32.9 -12 24.9 -7.5Q16.8 -3 7 -3L5 -18Q10.4 -18 16.1 -21.8Q21.7 -25.6 25.4 -34H7V-49H29.2Q29.9 -53.8 29.9 -60.2H6V-75.2H48.7V-60.2Q48.7 -53.3 47.8 -47.1H57.2V-76Z"]}};
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),P=(t,a,d)=>cl((t-a)/d),eo=p=>1-(1-p)**4,ei=p=>p*p*p,bk=p=>1+2.7*(p-1)**3+1.7*(p-1)**2;
const rn=i=>{const x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)},IV='#f1e9dc',HOT='#ff5a1f';
const zig=(x0,y0,x1,y1,n,amp,sd)=>{const o=[],l=Math.hypot(x1-x0,y1-y0);for(let i=0;i<=n;i++){const k=i/n,a=(rn(sd+i)-.5)*2*amp*(i&&i<n?1:0);o.push([x0+(x1-x0)*k-(y1-y0)/l*a,y0+(y1-y0)*k+(x1-x0)/l*a])}return o};
const poly=(g,q,c)=>{g.beginPath();q.forEach(p=>g.lineTo(...p));g.closePath();if(c){g.fillStyle=c;g.fill()}};
const disc=(g,x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=c;g.fill()};
const arc=(g,x,y,r,w,a,b,c)=>{g.beginPath();g.arc(x,y,r,a,b);g.lineWidth=w;g.strokeStyle=c;g.stroke()};
const at=(g,x,y,s,r,f)=>{g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);g.translate(-x,-y);f();g.restore()};
/* ===== 심볼 로고: 120x120, 아이보리 + 주황 두 색. a = 첫 조각, b = 두 번째 조각 (0~1) ===== */
const SY=[
{n:'C + B',w:'첫 글자 두 개. B가 C 안에 박혀 있음',d(g,a,b){at(g,60,60,bk(a),0,()=>{g.beginPath();g.moveTo(66,8);g.lineTo(52,8);g.arc(52,60,52,-1.571,1.571,true);g.lineTo(66,112);g.lineTo(66,86);g.lineTo(54,86);g.arc(54,60,26,1.571,-1.571);g.lineTo(66,34);g.closePath();g.fillStyle=IV;g.fill()});if(b>0){const x=(1-eo(b))*90;g.save();g.translate(x,0);g.fillStyle=HOT;g.beginPath();g.moveTo(74,8);g.lineTo(90,8);g.arc(90,32.5,24.5,-1.571,1.571);g.lineTo(74,57);g.closePath();g.moveTo(74,63);g.lineTo(90,63);g.arc(90,87.5,24.5,-1.571,1.571);g.lineTo(74,112);g.closePath();g.fill();g.restore()}}},
];
/* ===== 글자: CORE / BREAKER 두 줄 + 작은 한글. 한 번 그려 두고 글자별로 잘라 쾅쾅 찍는다 ===== */
const PC={},gp=(f,c)=>PC[f+c]||(PC[f+c]=new Path2D(GL[f][c][1]));
const FS=250,CH=FS*.86,LG=26,PAD=46,WL=[['CORE',PAD+CH],['BREAKER',PAD+CH*2+LG]],LT=[];
{for(const[w,by]of WL){let x=PAD;for(const c of w){const W=GL.an[c][0]*FS/100;LT.push({c,x,by,w:W});x+=W+7}}}
const WW=Math.max(...LT.map(l=>l.x+l.w))+PAD,WH=PAD*2+CH*2+LG,CW=LT[3].x+LT[3].w;
const WP=new Path2D();for(const l of LT)WP.addPath(gp('an',l.c),new DOMMatrix([FS/100,0,0,FS/100,l.x,l.by]));
function noiseCut(g,sd,am){g.save();g.globalCompositeOperation='destination-out';g.fillStyle='#000';
 for(let i=0;i<3400*am;i++){g.globalAlpha=.35+.6*rn(i+sd);const r=.5+rn(i+sd+3)*1.3;g.fillRect(rn(i*1.7+sd)*WW,rn(i*2.3+sd+1)*WH,r*1.6,r*1.6)}
 g.globalAlpha=1;for(let i=0;i<30*am;i++){const x=rn(i+sd+400)*WW,y=rn(i+sd+500)*WH,R=5+rn(i+sd+600)*13;for(let k=0;k<16;k++){const a=rn(i*20+k+sd)*7,d=rn(i*20+k+9+sd)*R*1.5;g.beginPath();g.arc(x+Math.cos(a)*d,y+Math.sin(a)*d*.9,1+rn(i*9+k+sd)*R*.34,0,7);g.fill()}}
 g.restore()}
function nibble(g,ctx,sd,n){g.save();g.globalCompositeOperation='destination-out';for(let i=0;i<n;i++){const x=rn(i+sd)*WW,y=rn(i*1.3+sd+7)*WH;if(!ctx.isPointInPath(WP,x,y))continue;let e=0;for(const[dx,dy]of[[6,0],[-6,0],[0,6],[0,-6]])if(!ctx.isPointInPath(WP,x+dx,y+dy)){e=1;break}if(!e)continue;g.beginPath();g.arc(x,y,1+rn(i+sd+5)*1.7,0,7);g.fill()}g.restore()}
const lin=(g,y0,y1,...c)=>{const q=g.createLinearGradient(0,y0,0,y1);c.forEach((k,i)=>q.addColorStop(i/(c.length-1),k));return q};
const strokeP=(g,q)=>{g.beginPath();q.forEach(p=>g.lineTo(...p));g.stroke()};
const FN=[
{n:'레이저 절단',w:'레이저가 지나간 자리로 글자가 동강 남',c:'#ff4030',glow:'#ff2a12',d(g,m){const L=[[-10,PAD+CH*.72,WW+10,PAD+CH*.3],[-10,PAD+CH+LG+CH*.7,WW+10,PAD+CH+LG+CH*.36]];const half=(l,s,top,bot)=>{g.beginPath();g.moveTo(l[0],l[1]);g.lineTo(l[2],l[3]);g.lineTo(WW+60,s<0?top:bot);g.lineTo(-60,s<0?top:bot);g.closePath()};WL.forEach(([w,by],i)=>{const l=L[i],top=by-CH-LG/2-(i?0:60),bot=by+LG/2+(i?60:0);for(const s of[-1,1]){g.save();g.translate(s*7,s*4.5);half(l,s,top,bot);g.clip();g.fillStyle=lin(g,by-CH,by,'#fbf4ea','#b7aca0');g.fill(WP);g.clip(WP);g.beginPath();g.moveTo(l[0],l[1]);g.lineTo(l[2],l[3]);for(const[w,c]of[[46,'#ff3a1a33'],[24,'#ff4a2288'],[10,'#ff6a3a'],[4,'#ffe6cf']]){g.lineWidth=w;g.strokeStyle=c;g.stroke()}g.restore()}});noiseCut(g,91,.35)}},
];
const WC={};function word(i){if(WC[i])return WC[i];const c=document.createElement('canvas');c.width=WW*1.6;c.height=WH*1.6;const g=c.getContext('2d');g.scale(1.6,1.6);const mk=document.createElement('canvas').getContext('2d');FN[i].d(g,mk);return WC[i]=c}
function drawWord(g,i,t,T=9){const c=word(i),f=FN[i];if(t>=T){if(f.glow){g.save();g.shadowColor=f.glow;g.shadowBlur=34*(g.getTransform().a);g.globalAlpha=.85+.15*Math.sin(t*3);g.drawImage(c,0,0,WW,WH);g.restore()}g.drawImage(c,0,0,WW,WH)}
 else LT.forEach((l,k)=>{const p=P(t,k*.05,.17);if(p<=0)return;const s=1+1.1*(1-ei(p)),x=l.x-4,w=l.w+8,y=l.by-CH-LG/2,h=CH+LG;g.save();g.globalAlpha=cl(p*2);g.translate(x+w/2,y+h/2);g.scale(s,s);g.drawImage(c,x*1.6,y*1.6,w*1.6,h*1.6,-w/2,-h/2,w,h);g.restore()});
 const q=P(t,.75,.5);if(q>0){const s=.52,S=s*100,tr=8+(1-eo(q))*30;let x=CW+32;g.save();g.globalAlpha=q;g.fillStyle=f.c;for(const ch of'코어브레이커'){g.save();g.translate(x,PAD+CH-2);g.scale(s,s);g.fill(gp('bh',ch));g.restore();x+=GL.bh[ch][0]*s+tr-3+(ch==='어'?16:0)}g.restore()}}
/* ===== 합친 로고 + 오프닝 ===== */
function scene(cv,si,fi,t,tall){const g=cv.getContext('2d'),W=cv.width,H=cv.height;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;const bg=g.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.hypot(W,H)*.55);bg.addColorStop(0,'#1a0f0c');bg.addColorStop(1,'#060405');g.fillStyle=bg;g.fillRect(0,0,W,H);
 const sy=tall?430:WH-PAD*2,TW=tall?WW:sy+50+WW-PAD*2,TH=tall?sy+70+WH-PAD:WH,s=Math.min(W*(tall?.93:.88)/(tall?WW-PAD:TW),H*(tall?.8:.78)/TH),hit=.62,wd=.86,end=wd+LT.length*.05+.2;
 for(const a of[hit,end-.1]){const p=t-a;if(p>0&&p<.4){const k=(1-p/.4)**2*W*.012;g.translate(Math.sin(p*95)*k,Math.cos(p*83)*k)}}
 g.translate(W/2,H/2);g.scale(s,s);
 const gl=g.createRadialGradient(0,0,0,0,0,900);gl.addColorStop(0,'rgba(255,90,30,.20)');gl.addColorStop(1,'rgba(255,90,30,0)');g.save();g.globalAlpha=P(t,hit,.4);g.fillStyle=gl;g.fillRect(-1400,-1400,2800,2800);g.restore();
 const mx=tall?0:-TW/2+sy/2,my=tall?-TH/2+sy/2:0,u=sy/112,move=tall?0:(1-eo(P(t,wd-.12,.4)))*-mx;
 g.save();g.translate(mx+move,my);g.scale(u,u);g.translate(-60,-60);SY[si].d(g,P(t,.05,.4),P(t,hit-.24,.3));g.restore();
 const r=P(t,hit,.55);if(r>0&&r<1){g.save();g.globalAlpha=(1-r)**1.5;g.strokeStyle='#ff8a4a';g.lineWidth=22*(1-r);g.beginPath();g.arc(mx+move,my,sy*.4+eo(r)*620,0,7);g.stroke();g.restore()}
 if(t>hit&&t<hit+1.3){const q=t-hit;for(let i=0;i<46;i++){const a=rn(i)*6.283,v=300+rn(i+9)*900,R=(4+rn(i+4)*13)*(1-q/1.3),x=mx+move+Math.cos(a)*v*q,y=my+Math.sin(a)*v*q+700*q*q;g.fillStyle=i%3?i%2?IV:'#8f857a':HOT;g.save();g.translate(x,y);g.rotate(q*8*(rn(i)-.5)+a);g.fillRect(-R/2,-R/2,R,R*.7);g.restore()}}
 g.save();g.translate(tall?-WW/2+PAD/4:-TW/2+sy+50-PAD,tall?-TH/2+sy+70-PAD:-WH/2);drawWord(g,fi,t-wd,end-wd);g.restore();
 g.setTransform(1,0,0,1,0,0);const f=Math.max((1-P(t,hit,.18))*(t>hit?.55:0),(1-P(t,end-.1,.16))*(t>end-.1?.28:0));if(f>0){g.globalAlpha=f;g.fillStyle='#ffe2c8';g.fillRect(0,0,W,H);g.globalAlpha=1}}

let t0=0,done=false,raf=0,tall=false;const LEN=2.9;
const size=()=>{const d=Math.min(1.5,devicePixelRatio||1);cv.width=innerWidth*d;cv.height=innerHeight*d;tall=innerHeight>innerWidth};
const eat=e=>{e.preventDefault();e.stopImmediatePropagation();if(e.type==='keydown'?!e.repeat:e.type==='pointerdown')end()};
const EV=['keydown','keyup'];for(const k of EV)addEventListener(k,eat,true);cv.addEventListener('pointerdown',eat);cv.addEventListener('click',e=>e.stopPropagation());addEventListener('resize',size);
function end(){if(done)return;done=true;cv.style.opacity='0';setTimeout(()=>{cancelAnimationFrame(raf);cv.remove();for(const k of EV)removeEventListener(k,eat,true);removeEventListener('resize',size)},360)}
const loop=n=>{if(!t0)t0=n;const t=(n-t0)/1000;try{scene(cv,0,0,t,tall)}catch(e){end();return}if(t>LEN)end();raf=requestAnimationFrame(loop)};
size();word(0);raf=requestAnimationFrame(loop);setTimeout(end,6000);
})();
