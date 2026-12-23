// 시민: 걷고, 앉고, 떠들고, 주인공에게 반응한다. 움직임은 셰이더에서 관절을 돌린다.
import * as THREE from 'three';
import { P as G, block, rng } from './city.js';
import { SKY } from './world.js';
import { CROWD } from './crowd.js';
import { decode } from './cloth.js';
const rnd = Math.random, pick = a => a[rnd() * a.length | 0], hyp = Math.hypot, SK = ['#e3b594', '#d9a37f', '#efc8ab', '#e8bd9d', '#c48e6c', '#9a6a4c'], TOP = ['#7d3a34', '#c4b08c', '#3a5372', '#5c6656', '#c9cdd2', '#6a5570', '#2b3038', '#b98142', '#8f4a55', '#40706a', '#ddd3c2', '#483a34', '#1f2836', '#94826c', '#707880'], BOT = ['#272b35', '#3d4654', '#5b5348', '#1d1f24', '#6b6f78', '#39404a'], HR = ['#1a1615', '#2a1f1a', '#3b2a20', '#5a4030', '#8a8580', '#6b3a22'], BAG = ['#9c4030', '#2f6078', '#c2a040', '#2e333b', '#6f7f48', '#5a4334', '#b9aa92'];
const SAY = {
  look: ['어, 저 사람 봐!', '갈고리다!', '방금 날아온 거야?', '와, 진짜 있었네', '사진 찍어도 돼요?', '머플러 멋있다', '우리 동네에도 왔네'], idle: ['오늘 진짜 춥다', '붕어빵 먹을래?', '막차 몇 시지?', '저기 전광판 또 바뀌었네', '숙제 다 했어?', '라면 먹고 가자', '눈 오려나'],
  land: ['깜짝이야!', '으악, 하늘에서 사람이!', '괜찮아요?'], fight: ['싸움 났다!', '도망가!', '까마귀단이야!'], thanks: ['고마워요, 갈고리!', '덕분에 살았어요', '최고다!'], sit: ['다리 아파...', '여기 야경 좋다', '커피 식었네'], stall: ['어서 오세요!', '따끈한 어묵 있어요', '두 개 사면 하나 더!'], talk: ['까마귀단이 첨탑에 모인대요', '드론이 자꾸 창문을 들여다봐요', '유진 씨가 당신 얘기 많이 해요', '첨탑 불빛 때문에 잠을 못 자요', '어제 검은 차가 신호를 다 무시했어요', '우리 애가 당신 팬이에요']
};

export class People {
  constructor(scene, q) {
    this.n = [44, 88, 168][q]; const per = Math.ceil(this.n / 6); this.R = [70, 95, 120][q]; this.bub = []; this.sets = CROWD.map((B, bi) => {
      const g = new THREE.BufferGeometry(), ip = decode(B.p, Int16Array), f = new Float32Array(ip.length), m = decode(B.m, Uint8Array); for (let i = 0; i < f.length; i++) f[i] = ip[i] / 16000; g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.BufferAttribute(decode(B.nn, Int8Array), 3, true)); g.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(m), 2)); g.setIndex(new THREE.BufferAttribute(decode(B.i, Uint16Array), 1));
      const ia = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(per * s), s); g.setAttribute(k, a); return a; }, an = ia('aP', 4), c1 = ia('c1', 3), c2 = ia('c2', 3), c3 = ia('c3', 3), c4 = ia('c4', 3), c5 = ia('c5', 3); an.setUsage(THREE.DynamicDrawUsage);
      const mt = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uV: { value: bi % 6 } }, vertexShader: `attribute vec2 aM;uniform float uV;attribute vec4 aP;attribute vec3 c1,c2,c3,c4,c5;varying vec3 vC,vN,vW,vR;varying float vY;flat varying vec2 vM;flat varying vec4 vS;flat varying vec3 vA,vB,vH,vT,vP;
        void rx(inout vec3 p,inout vec3 n,vec3 o,float a){float c=cos(a),s=sin(a);p-=o;p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c)+o;n=vec3(n.x,n.y*c-n.z*s,n.y*s+n.z*c);}void rz(inout vec3 p,inout vec3 n,vec3 o,float a){float c=cos(a),s=sin(a);p-=o;p=vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z)+o;n=vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z);}
        void main(){vec3 p=position,n=normal;float ph=aP.x,w=aP.y,po=aP.z,l=aM.y,m=aM.x;float sd=l<.5?0.:(l<1.5||(l>2.5&&l<3.5))?1.:-1.;float hip=0.,kn=0.,sh=0.,el=0.,sz=0.;float S=sin(ph)*sd;
          hip=-S*.52*w;kn=(.12+max(0.,-cos(ph)*sd)*.85)*min(w,1.);sh=S*.5*w;el=-.18-.25*w;if(uV==4.&&po<3.5){hip*=.42;kn*=.5;}
          if(po>.5&&po<1.5&&l>3.5){sh=-.62;el=-1.75;}                                   // 휴대폰
          if(po>1.5&&po<2.5&&l>3.5){sz=-2.55+sin(ph*2.6)*.28;sh=0.;el=-.1;}             // 손 흔들기
          if(po>2.5&&po<3.5){hip=-1.45;kn=1.45;if(l>2.5){sh=-.55;el=-.75;}}              // 앉기
          if(po>3.5&&po<4.5){if(l>2.5){sh=-2.5+S*.3;el=-.5;}}                            // 도망
          if(po>4.5&&l>2.5){float g=sin(ph*.9+sd)*.5+.5;sh=-.25-g*.45;el=-.7-g*.8;}      // 수다
          if(l>.5&&l<2.5){if(p.y<.50)rx(p,n,vec3(0,.49,.01),kn*smoothstep(.52,.44,p.y));rx(p,n,vec3(0,.90,0),hip*smoothstep(1.0,.80,position.y));}
          else if(l>2.5){float X=.18*sd;rz(p,n,vec3(X,1.40,0.),-.17*sd*(1.-step(1.5,po)*step(po,2.5)));if(p.y<1.18)rx(p,n,vec3(0,1.14,.005),el*smoothstep(1.17,1.10,position.y));rx(p,n,vec3(0,1.40,0),sh);if(sz!=0.)rz(p,n,vec3(X,1.40,0.),-sz*sd);}
          else if(m>.5&&m<1.5&&p.y<.85&&po>2.5&&po<3.5){p.z+=(.9-p.y)*.9;p.y=.86+(p.y-.86)*.15;} if(po>2.5&&po<3.5)p.y-=.40; p.y+=abs(cos(ph))*.035*w; if(l<.5&&p.y>1.0){float a=w*.05+(po>.5&&po<1.5&&p.y>1.5?.35:0.);rx(p,n,vec3(0,po>.5&&po<1.5?1.5:1.0,0),a);}
          vC=m<.5?c1:m<1.5?c2:m<2.5?c3:m<3.5?c4:m<4.5?mix(vec3(.045,.04,.04),vec3(.42,.40,.37),step(.55,fract(aP.w*7.3))):c5;vT=c2;vP=c3;if(m>4.5&&position.y<.06&&l>.5)vC=vec3(.50,.48,.44);vS=vec4(aP.w,fract(aP.w*13.7),fract(aP.w*31.1),m);vA=c1;vB=c5;vH=c4;vY=position.y;vR=position;vM=aM;vec4 W=instanceMatrix*vec4(p,1.);vW=W.xyz;vN=mat3(instanceMatrix)*n;gl_Position=projectionMatrix*viewMatrix*W;}`,
        fragmentShader: SKY + `uniform float uV;varying vec3 vC,vN,vW,vR;varying float vY;flat varying vec2 vM;flat varying vec4 vS;flat varying vec3 vA,vB,vH,vT,vP;
          float L(float x,float w){float a=fwidth(x)+1e-5;return 1.-smoothstep(w-a,w+a,abs(x));}float D(float d){float a=fwidth(d)+1e-5;return 1.-smoothstep(-a,a,d);}
          void main(){vec3 al=vC;float ax=abs(vR.x),m=vM.x,sg=sign(vR.x),fz=step(0.,vR.z),gl=0.,sk=0.;
          { float yc=uV==2.?1.512:(uV==1.||uV==5.)?1.462-.02*fz:1.462-vR.z*.22,hm=uV==4.?1.022:.945; // 옷 경계는 꼭짓점이 아니라 선으로 자른다
            if(vM.y<.5&&m<1.5&&abs(vR.y-yc)<.05&&ax<.085){m=vR.y>yc?0.:1.;al=m<.5?vA:vT;}else if(vM.y>2.5&&abs(vR.y-.915)<.06){m=vR.y>.915?1.:0.;al=m<.5?vA:vT;}
            else if(vM.y<.5&&(m==1.||m==2.)&&uV!=1.&&uV!=5.&&abs(vR.y-hm)<.05){m=vR.y>hm?1.:2.;al=m<1.5?vT:vP;}else if(vM.y>.5&&vM.y<2.5&&(m==2.||m==4.)&&abs(vR.y-.125)<.05){m=vR.y>.125?2.:4.;al=m<2.5?vP:mix(vec3(.045,.04,.04),vec3(.42,.40,.37),step(.55,fract(vS.x*7.3)));}}
          if(m<.5&&vM.y<.5){sk=1.;al*=mix(vec3(1.),vec3(1.07,.90,.86),smoothstep(.030,.0,length(vec2(ax-.045,vR.y-1.582)))*.7);if(vR.z>.045&&vR.y>1.49){
            vec2 q=vec2(ax-.0315,vR.y-1.6135);float bl=step(.985,fract(uT*.21+vS.y))*1.;float up=.0072*(1.-pow(abs(q.x)/.0150,2.))+q.x*.10,lo=-.0050*(1.-pow(abs(q.x)/.0150,2.));up=mix(up,lo+.0008,bl);
            float in_=D(max(max(q.y-up,lo-q.y),abs(q.x)-.0148));al=mix(al,vec3(.50,.47,.45),in_);vec2 ir=q-vec2(-.0006,.0008);float ri=length(ir);vec3 ic=mix(vec3(.10,.055,.03),vec3(.07,.08,.10),step(.8,vS.z));al=mix(al,ic*(1.+1.4*smoothstep(.004,-.006,ir.y)),D(ri-.0064)*in_);al=mix(al,vec3(.008),D(ri-.0030)*in_);al=mix(al,vec3(.95),D(length(vec2(vR.x-sg*.0315+.0022,ir.y-.0026))-.0013)*in_);
            al=mix(al,vec3(.02,.014,.012),D(max(abs(q.y-up-.0006)-.0014-max(0.,q.x)*.07,abs(q.x)-.0162)));al=mix(al,al*.70,L(q.y-up-.0052,.0006)*step(abs(q.x),.013));al=mix(al,al*.80,L(q.y-lo+.0012,.0006)*step(abs(q.x),.012));
            float by=vR.y-1.6330-.0035*(1.-pow((ax-.034)/.019,2.));al=mix(al,vH*.75,D(max(abs(by)-.0027*(1.-.5*smoothstep(.034,.053,ax)),abs(ax-.034)-.0185))*.80);
            float my=vR.y-1.5487-.0016*smoothstep(.006,.022,ax);float lip=smoothstep(.0215,.015,ax);vec3 lc=al*mix(vec3(.88,.56,.52),vec3(.95,.42,.42),step(.5,vS.y)*step(.5,mod(uV,4.)*step(uV,4.5)));al=mix(al,lc,lip*smoothstep(.0085,.0055,abs(my+.0008)));al=mix(al,al*.35,L(my,.0009)*step(ax,.020));al*=1.-.35*D(length(vec2((ax-.0065)/1.4,vR.y-1.5755))-.0020);}
            if(uV==5.&&vS.y>.5&&vR.z>.03){float g=abs(length(vec2((ax-.032)*.92,vR.y-1.612))-.0205);al=mix(al,vec3(.02),D(g-.0014));al=mix(al,vec3(.02),D(max(abs(vR.y-1.617)-.0012,ax-.011)));}
            al*=1.-.35*smoothstep(1.53,1.47,vR.y);}
          else if(m<.5)sk=1.;
          else if(m<1.5){float body=step(vM.y,.5),k=vS.y;
            float knit=.88+.12*sin(vR.y*520.)*smoothstep(9.,3.,length(vW-cameraPosition));
            if(uV==0.){float op=.030+.05*smoothstep(1.02,1.42,vR.y);float in_=body*fz*D(ax-op);vec3 tee=mix(vec3(.62,.60,.56),vec3(.05,.055,.065),step(.6,vS.z));tee=mix(tee,vB,step(.5,fract(vR.y*22.))*step(.35,k)*step(k,.7));al=mix(al,tee,in_);al*=1.-.55*L(ax-op-.003,.0028)*body*fz;al=mix(al,al*.72,L(vR.y-.955,.012)*body);if(k>.7){float pl=step(.5,fract(vR.x*14.+.5))*.5+step(.5,fract(vR.y*14.))*.5;al=mix(al,al*(.55+pl*.75),1.-in_);}}
            else if(uV==2.){al*=.72+.28*abs(sin(vR.y*31.));al*=1.-.6*L(vR.x,.0045)*fz*body;al=mix(al,vec3(.55),L(vR.x,.0012)*fz*body);if(k>.55)al=mix(al,vB,step(1.27,vR.y));}
            else if(uV==3.){al*=knit;al=mix(al,al*.75,D(max(abs(vR.y-1.10)-.045,ax-.085))*fz*body*.8);al=mix(al,vec3(.75),(L(ax-.022,.0026))*step(1.30,vR.y)*step(vR.y,1.41)*fz*body);if(k>.6)al=mix(al,vec3(.7),D(abs(vR.y-1.25)-.022));al=mix(al,vB*.9,D(abs(ax-.088)-.018)*step(1.08,vR.y)*body);}
            else if(uV==4.){al*=knit;float op=.018+.05*smoothstep(1.10,1.42,vR.y);al=mix(al,vec3(.66,.63,.58),body*fz*D(ax-op));al=mix(al,vec3(.35,.25,.15),D(length(vec2(vR.x-op-.014,(fract(vR.y*11.)-.5)/11.))-.0055)*fz*body);}
            else {float op=.10*smoothstep(1.14,1.46,vR.y);float in_=body*fz*D(ax-op*.62)*step(1.14,vR.y);vec3 sh=uV==5.?vec3(.68,.68,.70):mix(vec3(.60,.52,.42),vB,step(.5,k));al=mix(al,sh,in_);if(uV==5.)al=mix(al,vB*.8,D(ax-.011-.012*smoothstep(1.42,1.16,vR.y))*in_);al*=1.-.5*L(vR.x-.012,.0025)*fz*step(vR.y,1.14)*body;al=mix(al,al*.25,D(length(vec2(ax-.040,(fract(vR.y*7.)-.5)/7.))-.0085)*fz*step(vR.y,1.12)*step(.80,vR.y)*body);al*=1.-.35*L(vR.y-1.035,.018)*body*(1.-step(4.5,uV));}
            al*=1.-.35*smoothstep(.965,.945,vR.y)*(1.-body);}
          else if(m<2.5){if(uV==4.){al*=.80+.20*sin(atan(vR.x,vR.z)*14.);if(vS.y>.5)al=mix(al,al*1.7+.03,step(.5,fract(vR.y*9.))*step(.3,fract(vR.y*18.)));}else{float dn=step(.45,vS.z);al*=mix(1.,.80+.35*smoothstep(.12,.0,abs(vR.z-.05)),dn);al*=1.-.35*L(vR.z,.002);al=mix(al,al*1.5+.02,dn*L(vR.y-.12,.006));al*=1.-.3*L(vR.y-.52-.02*sin(vR.x*60.),.006);}}
          else if(m<3.5){float an=atan(vR.x,vR.z+.02);float st=vn(vec2(an*26.,vR.y*7.))*.6+vn(vec2(an*70.,vR.y*13.))*.4;al*=.50+.95*st;gl=st;}
          else if(m<4.5){al*=1.-.4*step(.5,fract(vR.z*28.))*step(.075,vR.y)*step(.03,vR.z)*step(ax,.12);}
          else if(uV==2.&&vR.y>1.5){al*=.70+.30*abs(sin(atan(vR.x,vR.z)*30.));al=mix(al,al*1.5+.03,step(vR.y,1.677));}
          else if(vR.y>.3){al*=1.-.35*L(vR.y-1.20,.003);}
          al*=.92+.16*vn(vR.xy*38.+vR.z*21.);vec3 N=normalize(vN),V=normalize(cameraPosition-vW),M=normalize(vec3(-.46,.55,.79));vec3 a=vec3(.030,.040,.060)*(1.+.4*N.y)+vec3(.10,.13,.18)*max(dot(N,M),0.)+vec3(.34,.20,.10)*exp(-max(vW.y,0.)*.05)*(.55+.45*N.y)+vec3(.24,.14,.07)*max(dot(N,normalize(vec3(sin(vW.z*.27),.6,cos(vW.x*.27)))),0.);
          float r=pow(clamp(1.-dot(N,V),0.,1.),3.);a=mix(a,a*vec3(1.02,.98,.98)+vec3(.014,.008,.008),sk);vec3 c=al*a*(.7+.3*smoothstep(0.,.5,vY))*1.25+r*vec3(.10,.09,.10)*(1.-.5*sk)*(m>2.5&&m<3.5?.25:1.);if(m>2.5&&m<3.5){float hh=pow(clamp(1.-abs(dot(normalize(M+V),normalize(vec3(0.,1.,.15)))-.18),0.,1.),14.);c+=vec3(.16,.15,.17)*hh*gl*(.5+vH*2.);}gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);}` });
      const o = new THREE.InstancedMesh(g, mt, per); o.frustumCulled = false; scene.add(o); o.count = 0; return { o, mt, an, col: [c1, c2, c3, c4, c5], who: new Array(per).fill(null), n: 0 };
    });
    this.A = Array.from({ length: this.n }, (_, i) => ({ set: i % 6, seed: rnd(), on: false, x: 0, y: -50, z: 0, ry: 0, ph: rnd() * 6, w: 0, pose: 0, base: 0, v: 0, t: 0, say: 0, h: .93 + rnd() * .13, key: '' }));
    const sg = new THREE.PlaneGeometry(.95, .95).rotateX(-Math.PI / 2); this.sh = new THREE.InstancedMesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){gl_FragColor=vec4(0.,0.,0.,.55*smoothstep(.5,.05,length(v)));}' }), this.n); this.sh.frustumCulled = false; scene.add(this.sh);
    for (const a of this.A) this.dress(a); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.a1 = new THREE.Vector3(); this.a2 = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0); this.c = 0; this.air = 0;
  }
  dress(a) { a.cols = [SK, TOP, BOT, HR, BAG].map(L => new THREE.Color(pick(L)).toArray()); }
  used(k) { return this.A.some(a => a.on && a.key === k); }
  spawn(a, px, pz, first) { // 플레이어 주변의 알맞은 자리에 세운다
    const bx = Math.floor(px / G), bz = Math.floor(pz / G), min = first ? 0 : 38;
    for (let k = 0; k < 5; k++) {
      const x = bx + (rnd() * 3 | 0) - 1, z = bz + (rnd() * 3 | 0) - 1, B = block(x, z);
      if (B.spots.length && rnd() < .62) { const i = rnd() * B.spots.length | 0, s = B.spots[i], key = x + ',' + z + ',' + i, d = hyp(s.x - px, s.z - pz); if (d > this.R || d < min || this.used(key)) continue; Object.assign(a, { on: true, x: s.x, y: s.y || 0, z: s.z, ry: s.ry, hr: s.ry, base: s.pose, pose: s.pose, v: 0, w: 0, key, stay: s.keep }); return; }
      const ax = rnd() < .5, L = (ax ? bz : bx) + (rnd() * 2 | 0), sd = (rnd() < .5 ? -1 : 1) * (9.5 + rnd() * 1.5), al = (ax ? px : pz) + (rnd() - .5) * this.R * 1.7, X = ax ? al : L * G + sd, Z = ax ? L * G + sd : al, d = hyp(X - px, Z - pz); if (d > this.R || d < min) continue;
      const dir = rnd() < .5 ? 1 : -1; Object.assign(a, { on: true, x: X, y: 0, z: Z, ax, dir, ry: ax ? dir * Math.PI / 2 : dir > 0 ? 0 : Math.PI, base: rnd() < .22 ? 1 : 0, v: 1.05 + rnd() * .7, key: '', stay: 0 }); a.hr = a.ry; a.pose = a.base; return;
    }
  }
  bubble(a, k) { if (this.bub.length > 2 || this.bub.some(b => b.a === a)) return; this.bub.push({ a, text: pick(SAY[k]), t: 2.6 }); }
  cheer() { let n = 0; for (const a of this.A) if (a.on && n < 3 && hyp(a.x - this.px, a.z - this.pz) < 45) { a.wave = 4; this.bubble(a, 'thanks'); n++; } }
  nearest(p, r) { let b = null, s = r; for (const a of this.A) if (a.on) { const d = hyp(a.x - p.x, a.y - p.y, a.z - p.z); if (d < s) { s = d; b = a; } } return b; }
  talk(a, p) { a.ry = Math.atan2(p.x - a.x, p.z - a.z); a.look = 4; a.pose = 5; this.bub = this.bub.filter(b => b.a !== a); this.bub.unshift({ a, text: pick(a.stay ? SAY.stall : SAY.talk), t: 4 }); }

  update(dt, t, Pl, danger, cam) {
    const p = Pl.p; this.px = p.x; this.pz = p.z; const ground = Pl.st === 'ground' || Pl.st === 'atk' || Pl.st === 'dodge', first = !this.init; this.init = true; const landed = ground && this.air > .5; this.air = ground ? 0 : this.air + dt;
    for (const s of this.sets) s.mt.uniforms.uT.value = t; let bud = first ? 999 : 4; for (const s of this.sets) { s.n = 0; s.dirty = false; } const ce = cam.matrixWorld.elements, cx = ce[12], cy = ce[13], cz = ce[14], fx = -ce[8], fy = -ce[9], fz = -ce[10]; let sn = 0;
    for (let i = 0; i < this.n; i++) {
      const a = this.A[i], dx = p.x - a.x, dz = p.z - a.z, dy = p.y - a.y, d = hyp(dx, dz); if (!a.on || d > this.R * 1.25) { a.on = false; if (bud-- > 0) this.spawn(a, p.x, p.z, first); }
      if (a.on) {
        a.look = Math.max(0, (a.look || 0) - dt); a.wave = Math.max(0, (a.wave || 0) - dt); a.run = Math.max(0, (a.run || 0) - dt); const close = Math.abs(dy) < 4 && d < 9, D = danger && hyp(danger.x - a.x, danger.y - a.y, danger.z - a.z) < danger.r;
        if (D && !a.run) { a.run = 3 + rnd() * 2; a.ra = Math.atan2(a.x - danger.x, a.z - danger.z) + (rnd() - .5); if (rnd() < .25) this.bubble(a, 'fight'); }
        if (landed && d < 16 && Math.abs(dy) < 5) { a.look = 3 + rnd() * 3; if (rnd() < .35) this.bubble(a, 'land'); } else if (close && a.look <= 0 && !a.cool && rnd() < dt * 1.1) { a.look = 3 + rnd() * 3; a.wave = rnd() < .5 ? 2.5 : 0; a.cool = 1; if (rnd() < .55) this.bubble(a, 'look'); } else if (d > 26) a.cool = 0;
        if (rnd() < dt * .012 && d < 20 && Math.abs(dy) < 8) this.bubble(a, a.stay ? 'stall' : a.base === 3 ? 'sit' : 'idle');
        let want = a.hr, w = 0; a.pose = a.base;
        if (a.run > 0 && !a.stay) { want = a.ra; w = 1.7; a.pose = 4; const sp = 4.6; let nx = a.x + Math.sin(a.ry) * sp * dt, nz = a.z + Math.cos(a.ry) * sp * dt; if (this.free(nx, nz, a.y)) { a.x = nx; a.z = nz; } else a.ra += 1.6 * dt * 6; if (a.run < dt * 2) { a.key = ''; a.on = d < 60; if (!a.v) { a.v = 0; a.hr = a.ry; a.base = 5; } else a.hr = a.ax ? a.dir * Math.PI / 2 : a.dir > 0 ? 0 : Math.PI; } }
        else if (a.look > 0) { if (a.base !== 3) want = Math.atan2(dx, dz); a.pose = a.wave > 0 ? 2 : a.base === 3 ? 3 : a.base === 1 ? 1 : 5; }
        else if (a.v) { w = 1; const s = a.v * dt; if (a.ax) a.x += a.dir * s; else a.z += a.dir * s; const L = a.ax ? a.z - Math.round(a.z / G) * G : a.x - Math.round(a.x / G) * G; if (Math.abs(L) < 9.3 || Math.abs(L) > 11.3) { const g = Math.sign(L || 1) * 10.2; const q = Math.max(-dt * 2, Math.min(dt * 2, g - L)); if (a.ax) a.z += q; else a.x += q; } }
        if (a.wave > 0 && a.pose !== 4) a.pose = 2; let e = want - a.ry; e = Math.atan2(Math.sin(e), Math.cos(e)); a.ry += e * Math.min(1, dt * 6); a.w += (w - a.w) * Math.min(1, dt * 7); a.ph += dt * (a.w > .2 ? 4.6 * (a.run > 0 ? 2.5 : a.v || 1.2) : 2.2);
      }
      if (!a.on) continue; const ex = a.x - cx, ey = a.y + 1 - cy, ez = a.z - cz, ed = hyp(ex, ey, ez); if (ed > 4 && ex * fx + ey * fy + ez * fz < ed * .32) continue; // 화면 밖은 안 그린다
      const s = this.sets[a.set + (ed > 26 ? 12 : ed > 6.5 ? 6 : 0)], k = s.n++; this.m.compose(this.a1.set(a.x, a.y, a.z), this.q.setFromAxisAngle(this.up, a.ry), this.a2.setScalar(a.h)); s.o.setMatrixAt(k, this.m); s.an.setXYZW(k, a.ph, a.w, a.pose, a.seed); if (s.who[k] !== a) { s.who[k] = a; s.dirty = true; for (let c = 0; c < 5; c++) s.col[c].array.set(a.cols[c], k * 3); } this.m.makeTranslation(a.x, a.y + .03, a.z); this.sh.setMatrixAt(sn++, this.m);
    }
    for (const s of this.sets) { s.o.count = s.n; s.o.visible = s.n > 0; if (s.n) { s.o.instanceMatrix.needsUpdate = s.an.needsUpdate = true; if (s.dirty) for (const c of s.col) c.needsUpdate = true; } } this.sh.count = sn; this.sh.instanceMatrix.needsUpdate = true; this.bub = this.bub.filter(b => (b.t -= dt) > 0 && b.a.on);
  }
  free(x, z, y) { for (const o of block(Math.floor(x / G), Math.floor(z / G)).boxes) if (o.y0 < y + 1.5 && o.y1 > y + .3 && x > o.x0 - .4 && x < o.x1 + .4 && z > o.z0 - .4 && z < o.z1 + .4) return false; return y < 1 || false; }
}

// 비둘기: 다가가면 날아오른다
export class Birds {
  constructor(scene, q) {
    this.n = [16, 30, 44][q]; const v = [], nn = [], w = []; const tri = (a, b, c, s) => { v.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) nn.push(0, 1, 0); w.push(...s); };
    const bd = new THREE.SphereGeometry(.085, 8, 6).scale(.8, .8, 1.5).toNonIndexed(), hd = new THREE.SphereGeometry(.045, 7, 5).translate(0, .075, .12).toNonIndexed(); for (const g of [bd, hd]) { v.push(...g.attributes.position.array); nn.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) w.push(0); }
    for (const s of [1, -1]) { tri([s * .04, .04, .08], [s * .04, .04, -.08], [s * .34, .04, -.03], [0, 0, s]); } tri([0, .02, -.1], [.05, .02, -.24], [-.05, .02, -.24], [0, 0, 0]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('w', new THREE.Float32BufferAttribute(w, 1)); this.f = new THREE.InstancedBufferAttribute(new Float32Array(this.n), 1); g.setAttribute('f', this.f);
    this.mt = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: { value: 0 } }, vertexShader: `attribute float w,f;varying vec3 vN,vW;void main(){vec3 p=position;if(w!=0.)p=mix(vec3(p.x*.25,p.y+.03,p.z),vec3(p.x,p.y+abs(p.x)*f*1.2,p.z),step(.01,abs(f)));vec4 W=instanceMatrix*vec4(p,1.);vW=W.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*W;}`, fragmentShader: SKY + `varying vec3 vN,vW;void main(){vec3 c=mix(vec3(.10,.11,.13),vec3(.20,.17,.15),.5+.5*vN.y);gl_FragColor=vec4(fog(c*1.4,vW,cameraPosition),1.);}` });
    this.o = new THREE.InstancedMesh(g, this.mt, this.n); this.o.frustumCulled = false; scene.add(this.o); this.L = Array.from({ length: this.n }, () => ({ x: 0, y: -90, z: 0, a: rnd() * 6, up: 0 })); this.home = null; this.m = new THREE.Matrix4(); this.e = new THREE.Euler();
  }
  update(dt, t, p) {
    this.mt.uniforms.uT.value = t; const bx = Math.floor(p.x / G), bz = Math.floor(p.z / G); if (!this.home || hyp(this.home[0] - p.x, this.home[2] - p.z) > 150) { let b = null, s = 1e9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const q = block(bx + i, bz + j).birds; if (q) { const d = hyp(q[0] - p.x, q[2] - p.z); if (d < s) { s = d; b = q; } } } if (b && b !== this.home) { this.home = b; for (const q of this.L) { q.up = 0; q.a = rnd() * 6.28; const r = Math.sqrt(rnd()) * 5; q.x = b[0] + Math.cos(q.a) * r; q.z = b[2] + Math.sin(q.a) * r; q.y = b[1]; } } }
    this.L.forEach((q, i) => { let f = 0; if (this.home) { if (!q.up && hyp(q.x - p.x, q.y - p.y, q.z - p.z) < 7 + (i % 5)) { q.up = .01; q.a = Math.atan2(q.x - p.x, q.z - p.z) + (rnd() - .5) * 1.4; } if (q.up) { q.up += dt; const s = 8 + (i % 4); q.a += dt * .5 * (i % 2 ? 1 : -1); q.x += Math.sin(q.a) * s * dt; q.z += Math.cos(q.a) * s * dt; q.y += (q.up < 3 ? 6 : q.up < 7 ? 0 : -5) * dt; f = Math.sin(t * 26 + i) + .02; if (q.up > 7 && q.y <= this.home[1]) { const r = Math.sqrt(rnd()) * 5; q.up = 0; q.y = this.home[1]; q.x = this.home[0] + Math.cos(q.a) * r; q.z = this.home[2] + Math.sin(q.a) * r; } } else if (rnd() < dt * .4) { q.a += rnd() - .5; q.x += Math.sin(q.a) * .15; q.z += Math.cos(q.a) * .15; } }
      this.m.makeRotationFromEuler(this.e.set(0, q.a, 0)); this.m.setPosition(q.x, q.y + .09 + (q.up ? 0 : Math.max(0, Math.sin(t * 5 + i * 9) - .8) * -.12), q.z); this.o.setMatrixAt(i, this.m); this.f.array[i] = f; }); this.o.instanceMatrix.needsUpdate = this.f.needsUpdate = true;
  }
}
