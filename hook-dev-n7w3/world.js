import { VEH, vehGeo, pickVeh } from './car.js';
// 밤 도시 화면: 하늘, 건물(창 안쪽 방까지), 젖은 도로, 가로등, 간판, 차
import * as THREE from 'three';
import { boxesIn, P, HALF, block, rng, LAND, RAIL, zone, TYPE, road, PROP, THIN } from './city.js';
import { hull } from './hulls.js';
import { front } from './insdat.js';
import { Marks } from './marks.js'; import { River } from './river.js';
import { KIT, crane, merge, box, cyl } from './kit.js';
import { YH } from './face7.js'; import { KKIT, KCAP, KTINT, plates, R as KR, wayOf } from './korea.js';
const PIC = new Image();

export const SKY = /* glsl */`
uniform float uT;
uniform vec4 uBk;uniform vec4 uRl[3];
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+17.1));}
uniform sampler2D uN;
float vn(vec2 p){vec2 i=floor(p),f=p-i;return textureLod(uN,(i+f*f*(3.-2.*f)+.5)/256.,0.).r;}
float pwr(vec2 p){if(uBk.w<=0.)return 1.;vec2 c=floor(p/92.),b=(c+.5)*92.;if(c==vec2(1.,5.))return 1.;float j=h21(b*.013+3.1)*46.,d=distance(b,uBk.xy)+j,e=d-uBk.z;float k=e<0.?1.:e<34.?step(.45,h21(vec2(floor(uT*19.),b.x*.01+b.y*.017))):0.;
  for(int i=0;i<3;i++){float q=distance(b,uRl[i].xy)+j-uRl[i].z;if(q<0.)k=0.;else if(q<34.&&uRl[i].z>1.)k*=step(.5,h21(vec2(floor(uT*17.),b.y*.013+b.x*.011)));}
  return 1.-k*uBk.w;}
uniform vec4 uWx;vec3 haze(vec3 d){ // 도시 불빛이 번진 하늘
  float y=max(d.y,-.12);float s=.5+.5*dot(normalize(d.xz+vec2(1.3e-4,1.7e-4)),vec2(.35,.94));
  vec3 lo=mix(vec3(.030,.052,.088),vec3(.150,.082,.058),s*s),hi=vec3(.0055,.0105,.026);
  vec3 r=mix(hi,lo,exp(-max(y+.02,0.)*5.2))*(1.+uWx.x*.35)+vec3(.30,.36,.50)*uWx.z;if(uWx.w>0.){float e=max(0.,.5+.498*dot(normalize(d.xz+vec2(1e-4)),vec2(.94,.35)));r=mix(r,mix(vec3(.10,.17,.34),mix(vec3(.26,.22,.30),vec3(.95,.44,.17),e*e*e),exp(-max(y+.02,0.)*3.2)),uWx.w);r+=vec3(1.3,.72,.34)*pow(e,46.)*exp(-abs(y-.03)*9.)*uWx.w;}return r;
}
vec3 fog(vec3 c,vec3 w,vec3 cam){vec3 d=w-cam;float l=length(d);float k=1.-exp(-pow(l*.00245*(1.+uWx.x-.45*uWx.w),1.35));vec3 dir=d/max(l,1e-3);
  vec3 f=haze(vec3(dir.x,dir.y*.55+.02,dir.z))+vec3(.055,.030,.014)*exp(-max(w.y,0.)*.045)*.7*exp(-l*.0016);return mix(c,f,k);}
uniform vec4 uSh;uniform vec4 uKg;uniform vec4 uTz[9];vec3 kingc(vec3 c,vec3 w){if(uKg.w<=0.)return c;vec2 q=w.xz-uKg.xy;float d=1e3,gw=0.;if(max(abs(q.x)/131.,abs(w.z-741.)/88.)<=1.){d=length(q)+vn(w.xz*.22)*9.-uKg.z;gw=step(uKg.z,170.);}else{for(int i=0;i<9;i++){vec4 z=uTz[i];if(z.z>0.){float e=length(w.xz-z.xy)-z.z;if(e<d){d=e;gw=z.w;}}}d+=vn(w.xz*.06)*26.;}if(d>3.)return c;float L=max(c.r,max(c.g,c.b));vec3 k=vec3(L)*vec3(.17,.135,.15);
  if(c.g>c.r*.98&&c.g>c.b*1.08)k=vec3(1.,.56,.13)*L*2.1;else if(L>.42&&c.r>c.b*1.5)k=c*vec3(1.05,.62,.20);else if(c.r>c.g*2.1&&c.r>c.b*2.)k=vec3(.10,.055,.030)*L*1.6;
  if(w.y>7.6)k+=vec3(.95,.50,.10)*smoothstep(.90,.97,fract(w.y*1.35))*(.10+L*1.4);else if(w.y>.4)k+=vec3(.9,.48,.10)*smoothstep(.93,.98,fract(w.y*.62+.2))*(.10+L);
  if(w.y<.12){vec2 g=abs(fract(w.xz/4.)-.5);float e=smoothstep(.482,.497,max(g.x,g.y));float v=1.-abs(vn(w.xz*.17+vn(w.xz*.4)*1.5)*2.-1.);k+=vec3(.95,.48,.08)*(e*.24+smoothstep(.95,.995,v)*.7*(.6+.4*sin(uT*1.3+w.x*.1)));}
  if(gw>.5)k+=vec3(2.0,1.0,.2)*exp(-abs(d)*.55);return mix(c,k,smoothstep(3.,0.,d));}
uniform vec4 uHo[12];uniform vec2 uHy[12];void hole(vec3 w){for(int i=0;i<12;i++){vec4 q=uHo[i];if(q.z>0.&&abs(w.x-q.x)<q.z&&abs(w.z-q.y)<q.w&&w.y>uHy[i].x&&w.y<uHy[i].y)discard;}}
vec3 wx(vec3 c,vec3 w,vec3 cam){if(uWx.y+uWx.z+uWx.w<=0.)return c;vec3 n=normalize(cross(dFdx(w),dFdy(w)));float u=abs(n.y);if(uWx.y>0.&&distance(w,cam)<700.){float s=smoothstep(.55,.85,u)*smoothstep(.28,.62,vn(w.xz*.35)*.6+vn(w.xz*1.7)*.4+.18);if(w.y<.3)s*=.55;float L=max(c.r,max(c.g,c.b));c=mix(c,vec3(.17,.20,.26)+c*.55+L*.15,s*uWx.y);}c+=(c*2.2+vec3(.05,.06,.09))*uWx.z*(.4+.6*u);if(uWx.w>0.){float e=max(dot(n*sign(dot(n,cam-w)),normalize(vec3(.94,.25,.35))),0.);c=c*(1.+uWx.w*1.1)+vec3(.09,.10,.15)*uWx.w+vec3(.34,.17,.08)*e*uWx.w;}return c;}
vec3 kfog(vec3 c,vec3 w,vec3 cam){hole(w);return fog(wx(kingc(c,w),w,cam),w,cam);}
vec3 hfog(vec3 c,vec3 w,vec3 cam){hole(w);return fog(wx(c,w,cam),w,cam);}
/*E*/`;
// 잡음을 매번 계산하지 않고 표에서 읽는다. 화면 전체가 가벼워진다
const NT = (() => { const a = new Uint16Array(65536); let s = 7; for (let i = 0; i < 65536; i++) { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9E3779B9 | 0; let t = s; t = Math.imul(t ^ t >>> 16, 73244475); t ^= t >>> 16; a[i] = THREE.DataUtils.toHalfFloat((t >>> 0) / 4294967296); } const t = new THREE.DataTexture(a, 256, 256, THREE.RedFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; })();
export const PW = { uHe: { value: new THREE.Vector4(0, 0, 0, 0) }, uN: { value: NT }, uTz: { value: Array.from({ length: 9 }, () => new THREE.Vector4()) }, uWx: { value: new THREE.Vector4(0, 0, 0, 0) }, uHo: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uHy: { value: Array.from({ length: 12 }, () => new THREE.Vector2()) }, uRo: { value: Array.from({ length: 5 }, () => new THREE.Vector4()) }, uRy: { value: Array.from({ length: 5 }, () => new THREE.Vector2()) }, uKg: { value: new THREE.Vector4(0, 0, 0, 0) }, uSh: { value: new THREE.Vector4(0, 0, 0, 0) }, uBk: { value: new THREE.Vector4(0, 0, 0, 0) }, uRl: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 0)) } };
const lin = h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };

export const SKYU = { s: { value: 0 } };
function skyMesh() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uT: { value: 0 }, uWx: PW.uWx, uSt: SKYU.s },
    vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader: SKY + `varying vec3 vD;uniform float uSt;
    float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*vn(p);p=p*2.03+7.1;w*=.5;}return a;}
    void main(){vec3 d=normalize(vD);vec3 c=haze(d);
      vec3 md=normalize(vec3(-.46,.40,.79));float m=dot(d,md);
      vec3 u=normalize(cross(md,vec3(0,1,0))),v=cross(u,md);vec2 q=vec2(dot(d,u),dot(d,v))/.052;float r=length(q);
      if(d.y>.0){vec2 g=d.xz/(d.y+.35)*42.;vec2 id=floor(g);vec2 o=h22(id);float s=h21(id+3.7);
        c+=vec3(.75,.85,1.)*(1.+uSt*2.5)*(1.-uWx.w)*(1.-min(uWx.x,1.))*step(.93-uSt*.22,s)*smoothstep(.09,.0,length(fract(g)-o*.7-.15))*(.35+.65*fract(s*91.))*smoothstep(.06,.45,d.y)*(.7+.3*sin(uT*2.+s*300.));}
      float disc=smoothstep(1.,.965,r);float mare=fb(q*1.6+4.)*.65+fb(q*4.)*.35;
      c=mix(c,vec3(.95,.93,.84)*(1.25-.75*smoothstep(.38,.66,mare))*(.65+.35*sqrt(max(0.,1.-r*r))),disc*step(0.,m));
      c+=vec3(.30,.36,.46)*(.10*exp(-max(r-1.,0.)*.55)+.045*exp(-max(r-1.,0.)*.13))*step(0.,m);
      if(d.y>.015){vec2 p=d.xz/(d.y+.12);float n=fb(p*.9+vec2(uT*.006,0.));float cl=smoothstep(.46,.8,n)*smoothstep(.0,.2,d.y);
        vec3 cc=mix(vec3(.075,.052,.048),vec3(.030,.040,.062),smoothstep(.05,.5,d.y))*(1.35-n)+vec3(.14,.16,.19)*pow(max(m,0.),24.);c=mix(c,cc*(1.+uWx.w*5.)+uWx.z*vec3(.6,.7,.9),max(cl*.8*(1.-uSt),min(uWx.x*.45,.85)));}
      gl_FragColor=vec4(c,1.);}`
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), m); s.frustumCulled = false; s.renderOrder = 5; return s;
}

const buildingMat = q => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uS: { value: shopTex() } }, defines: { ROOMS: q > 0 ? 1 : 0 },
  vertexShader: `attribute vec4 aA;varying vec3 vL,vN,vW;flat varying vec3 vS;flat varying vec4 vA;void main(){
    vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vA=aA;vN=normal;
    vL=(position+.5)*vS;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: SKY + `varying vec3 vL,vN,vW;flat varying vec3 vS;flat varying vec4 vA;
  uniform sampler2D uS;
  float cp2(vec2 p,vec2 a,vec2 b,float r0,float r1){vec2 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r0,r1,h);}
  // 서 있는 사람 실루엣: 발이 0, 키 1.74
  float psn(vec2 c,float hh,vec3 sk,vec3 tp,vec3 bt,float hr,out vec3 col){float ax=abs(c.x);float lg=cp2(vec2(ax,c.y),vec2(.085,.90),vec2(.095,.05),.082,.050);float ts=max(abs(c.x)-mix(.150,.205,smoothstep(1.02,1.40,c.y)),max(.84-c.y,c.y-1.47+c.x*c.x*2.2))-.012;float arm=min(cp2(vec2(ax,c.y),vec2(.215,1.38),vec2(.262,1.10),.050,.040),cp2(vec2(ax,c.y),vec2(.262,1.10),vec2(.225,.84),.038,.032));float nk=max(abs(c.x)-.043,max(1.42-c.y,c.y-1.56));vec2 hc=(c-vec2(0.,1.625))/vec2(.088,.118);float hd=(length(hc)-1.)*.09;float hrr=(length((c-vec2(0.,1.645))/vec2(.104,.122))-1.)*.09;float d=min(min(lg,ts),min(arm,min(nk,hd)));if(hr>.5)d=min(d,hrr);
    float sh=.62+.38*sqrt(max(0.,1.-pow(ax/.27,2.)));col=lg<min(ts,arm)?bt:tp;col*=sh*(1.-.35*smoothstep(.03,.0,abs(arm))*step(ts,.0));if(c.y<.10&&lg<.02)col=vec3(.09);if(min(nk,hd)<min(ts,.004)&&c.y>1.40)col=sk*(.72+.30*smoothstep(.09,-.06,c.x));if(length(c-vec2(sign(c.x)*.225,.83))<.05)col=sk*.8;if(hr>.5&&hrr<.004&&(c.y>1.672+.02*sin(c.x*30.+hh*9.)||ax>.074&&c.y>mix(1.58,1.44,step(1.5,hr))))col=mix(vec3(.05,.04,.035),vec3(.20,.12,.07),step(.6,fract(hh*5.)))*(.7+.6*smoothstep(1.6,1.78,c.y));return 1.-smoothstep(-.004,.012,d);}
  float bx2(vec2 p,vec2 c,vec2 h,vec2 a){vec2 d=abs(p-c)-h;return (1.-smoothstep(-a.x,a.x,d.x))*(1.-smoothstep(-a.y,a.y,d.y));}
  vec3 cityRefl(vec3 R,vec3 w){ // 유리에 비친 건너편 도시: 켜진 창들이 어른거린다
    float k=atan(R.x,R.z)*9.+dot(w.xz,vec2(.021,.017));float y=R.y*26.+w.y*.05;vec2 g=vec2(k*2.6,y*1.7);vec2 id=floor(g),f=fract(g);float sky=smoothstep(3.+6.*h21(vec2(floor(k*.35),3.)),4.+6.*h21(vec2(floor(k*.35),3.)),y);
    float on=step(.80,h21(id+17.))*smoothstep(.5,.15,abs(f.x-.5))*smoothstep(.5,.15,abs(f.y-.5))*(.3+.7*h21(id+3.));vec3 lc=mix(vec3(1.,.66,.36),vec3(.62,.78,1.),step(.75,h21(id+8.)))*pwr(w.xz);return mix(vec3(.012,.016,.026)+lc*on*.15,haze(vec3(R.x,abs(R.y)*.7+.02,R.z))*1.5,sky);}
  vec3 lampCol(float h){return h<.5?${lin('#ffd6a6')}:h<.78?${lin('#fff0d2')}:h<.93?${lin('#cfe4ff')}:h<.97?${lin('#ff8f6a')}:${lin('#8fd8d0')};}
  void main(){
    vec3 V=normalize(vW-cameraPosition),N=vN;float seed=vA.x,style=vA.y,kind=vA.z,crown=vA.w,dist=length(vW-cameraPosition);
    vec3 moon=normalize(vec3(-.46,.55,.79));float md=max(dot(N,moon),0.);
    float pw=pwr(vW.xz+N.xz*-1.5);float street=exp(-vW.y*.055)*pw;
    vec3 amb=vec3(.020,.028,.046)*(1.+.35*N.y)+vec3(.19,.105,.048)*street*(1.-.5*abs(N.y))+vec3(.055,.072,.10)*md*(1.6-.6*pw)+vec3(.006,.010,.018)*(1.-pw);
    vec3 base=mix(vec3(.30,.31,.34),vec3(.42,.34,.29),fract(seed*7.3));base*=.55+.6*fract(seed*3.7);
    bool low=style>3.5&&style<5.5,apt=style>5.5;if(apt)base=mix(vec3(.64,.60,.53),vec3(.56,.58,.60),step(.5,fract(style*5.+.01)));if(low){float q=fract(seed*9.1);base=q<.3?vec3(.50,.24,.17):q<.55?vec3(.62,.55,.44):q<.75?vec3(.42,.30,.24):q<.9?vec3(.55,.56,.54):vec3(.36,.42,.40);}
    if(kind>2.5&&kind<3.5)base=vec3(.30,.32,.36);if(kind>3.5)base=vec3(.42,.40,.37);
    vec3 col;
    if(kind<.5&&abs(N.y)<.5){
      bool xf=abs(N.x)>.5;float u=xf?vL.z:vL.x,W=xf?vS.z:vS.x,v=vW.y;
      vec2 cs=style<.5?vec2(3.1,3.5):style<1.5?vec2(1.9,3.7):style<2.5?vec2(4.2,3.6):low?vec2(3.3,3.05):vec2(2.5,3.8);
      vec2 fr=style<.5?vec2(.52,.56):style<1.5?vec2(.93,.86):style<2.5?vec2(.985,.50):low?vec2(.50,.44):vec2(.56,.93);
      bool ap1=apt&&W>(xf?vS.x:vS.z);if(apt){cs=vec2(3.3,2.9);fr=ap1?vec2(.93,.56):vec2(.001);}
      cs.x=W/max(1.,floor(W/cs.x+.5));
      vec2 g=vec2(u,v)/cs,id=floor(g),f=fract(g);float face=xf?(N.x>0.?1.:2.):(N.z>0.?3.:4.);vec2 sid=id+vec2(seed*917.+face*31.,seed*331.);
      vec2 fw=fwidth(g)+1e-4;vec2 e=(1.-fr)*.5;
      vec2 w2=smoothstep(e-fw,e+fw,f)*(1.-smoothstep(1.-e-fw,1.-e+fw,f));float win=w2.x*w2.y;if(apt&&!ap1)win=0.;
      float far=smoothstep(.22,.75,max(fw.x,fw.y));win=mix(win,apt&&!ap1?0.:fr.x*fr.y,far);
      float fl=h21(vec2(id.y,seed*77.+face*.0));float dens=style>.5&&style<2.5?.20+.75*step(.80,fl):.30;dens*=.45+1.0*fract(seed*13.7);if(low)dens=.42;if(apt)dens=.46;
      vec2 rid=style<.5?sid:vec2(floor(sid.x/2.),sid.y);float hs=h21(rid);float lit=step(hs,dens)*pw;
      float bright=(.35+.65*h21(rid+5.3));vec3 lc=lampCol(style>.5&&style<2.5?.45+.45*h21(vec2(id.y,seed*9.)):h21(rid+9.1));
      vec3 R=reflect(V,N);float fre=min(.36,.05+.95*pow(clamp(1.-abs(dot(V,N)),0.,1.),5.));
      vec3 refl=haze(vec3(R.x,abs(R.y)*.7+.02,R.z))*1.5+vec3(.22,.12,.055)*exp(-vW.y*.05)*(.4+.6*vn(vec2(u*.3,v*.12)))*pw;
      refl=mix(refl,dist<240.?mix(cityRefl(R,vW),vec3(.016,.019,.028),smoothstep(150.,240.,dist)):vec3(.016,.019,.028),.75);
      vec3 glass=vec3(.006,.009,.015)+refl*(.26+fre*1.1);
      if(style<.5||low){ // 꺼진 방: 커튼과 블라인드가 살짝 보인다
        float ch=h21(rid+4.4);vec2 q=(f-e)/fr;float cu=ch<.45?smoothstep(.30+ch*.3,.28+ch*.3,min(q.x,1.-q.x)*1.6):ch<.7?step(.35+ch*.5,q.y):0.;vec3 cc=mix(vec3(.62,.58,.52),vec3(.40,.46,.52),h21(rid+6.1))*(.72+.28*(ch<.45?sin(q.x*70.):sin(q.y*90.)));glass=mix(glass,cc*amb*.75+refl*fre,cu*.85);}
      vec3 room=lc*bright*.62;
      #if ROOMS
      if(lit>.5&&dist<150.){ // 창 너머로 진짜 방처럼 깊이가 보이게
        vec3 rd=vec3(xf?V.z:V.x,V.y,-(xf?V.x*N.x:V.z*N.z));rd.z=max(rd.z,.02);float dep=4.2;
        vec3 ro=vec3((style<.5?f.x:fract(g.x*.5))*cs.x*(style<.5?1.:2.),f.y*cs.y,0.),sz=vec3(cs.x*(style<.5?1.:2.),cs.y,dep);
        rd=vec3(abs(rd.x)<1e-4?1e-4:rd.x,abs(rd.y)<1e-4?1e-4:rd.y,rd.z);vec3 tt=(step(0.,rd)*sz-ro)/rd;float t=min(min(tt.x,tt.y),tt.z);vec3 q=ro+rd*t;
        float lampd=length((q-vec3(sz.x*.5,sz.y*.97,dep*.45))*vec3(1.,1.2,1.));vec3 wc=mix(vec3(.55,.50,.45),vec3(.42,.50,.55),h21(rid+2.2));
        float li=1.35/(1.+lampd*lampd*.42);
        if(tt.y<=t+1e-3)wc=rd.y>0.?vec3(.8):vec3(.24,.18,.14);
        else if(tt.z<=t+1e-3){vec2 b=q.xy/sz.xy;float sh=step(.12,b.y)*step(b.y,.55)*step(fract(h21(rid)*5.),b.x)*step(b.x,fract(h21(rid)*5.)+.32);wc*=1.-.6*sh;}
        vec3 rc=lc*wc*li*bright*1.9;if(tt.y<=t+1e-3&&rd.y>0.)rc+=lc*2.4*smoothstep(.75,.45,length((q.xz-vec2(sz.x*.5,dep*.45))*vec2(.9,1.4)));
        { float fz=1.7+h21(rid+1.7)*1.2;if(rd.z>0.){float tf=fz/rd.z;vec3 qf=ro+rd*tf;if(tf<t){float k=h21(rid+12.3),mx=sz.x*(.28+.44*h21(rid+3.9));vec2 p2=vec2(qf.x-mx,qf.y);float m=0.;
            if(k<.34){m=max(bx2(p2,vec2(0.,.42),vec2(.75,.42),vec2(.02)),bx2(p2,vec2(0.,.80),vec2(.70,.16),vec2(.02)));}                                                          // 소파
            else if(k<.62){m=max(bx2(p2,vec2(0.,.36),vec2(.72,.05),vec2(.015)),max(bx2(p2,vec2(-.62,.2),vec2(.04,.2),vec2(.015)),bx2(p2,vec2(.62,.2),vec2(.04,.2),vec2(.015))));m=max(m,bx2(p2,vec2(.1,.72),vec2(.42,.27),vec2(.015)));} // 책상과 화면
            else if(k<.80){float hd2=length((p2-vec2(0.,1.52))/vec2(.11,.14));m=max(1.-smoothstep(.95,1.05,hd2),bx2(p2,vec2(0.,.72),vec2(.21-.05*smoothstep(1.,1.4,p2.y),.66),vec2(.03)));}          // 사람
            else {m=max(bx2(p2,vec2(0.,.75),vec2(.015,.75),vec2(.01)),bx2(p2,vec2(0.,1.62),vec2(.17,.14),vec2(.02)));}                                                                 // 스탠드
            vec3 mc=k<.34?vec3(.30,.16,.12):k<.62?mix(vec3(.12,.08,.06),vec3(.35,.75,1.1)*1.6,step(.45,p2.y)*step(p2.y,.99)):k<.80?vec3(.05,.045,.05):mix(vec3(.05),vec3(2.2,1.5,.8),step(1.45,p2.y));rc=mix(rc,mc*mix(lc,vec3(1.),.5)*(.5+.5*bright),clamp(m,0.,1.));}}}
          if(tt.z<=t+1e-3){vec2 fc=vec2(sz.x*(.3+.4*h21(rid+7.7)),1.75);rc=mix(rc,lc*vec3(.18,.13,.10),bx2(q.xy,fc,vec2(.42,.30),vec2(.02))*step(.4,h21(rid+15.)));rc=mix(rc,mix(vec3(.6,.35,.2),vec3(.25,.4,.5),h21(rid+2.9))*li*bright,bx2(q.xy,fc,vec2(.36,.24),vec2(.02))*step(.4,h21(rid+15.)));}
        float cur=h21(rid+8.8);if(cur>.62){float c=smoothstep(.0,.02,f.x-(cur-.62)*1.4);rc=mix(lc*bright*.30*(.8+.2*sin(f.x*60.)),rc,c);}
        room=mix(rc,room,smoothstep(80.,150.,dist));
      }
      #endif
      vec3 wcol=mix(glass,room+refl*fre*.6,lit);
      vec3 wall=base*amb*(style>.5&&style<1.5?.5:1.)*(.82+.18*vn(vec2(u,v)*.9));wall*=1.-.35*(1.-smoothstep(.0,.12,f.y))*(1.-far);
      if(low){ // 벽돌, 창틀, 층 띠, 실외기
        vec2 bq=vec2(u*4.2+step(1.,mod(v*12.,2.))*.5,v*12.);vec2 bf=abs(fract(bq)-.5);float nr=smoothstep(45.,12.,dist);if(style<4.5)wall*=1.-.35*nr*max(smoothstep(.42,.48,bf.y),smoothstep(.45,.49,bf.x))+.18*nr*(h21(floor(bq))-.5);
        vec2 fd=abs(f-.5)-fr*.5;vec2 fm2=fd*cs;float ow=max(fm2.x,fm2.y);float aw2=max(fw.x*cs.x,fw.y*cs.y);float fm=(1.-smoothstep(.085-aw2,.085+aw2,ow))*(1.-win);vec3 fcol=fract(seed*17.)<.5?vec3(.80,.78,.74):vec3(.20,.21,.23);wall=mix(wall,amb*fcol,fm*(1.-far));
        vec2 mu=abs(vec2(f.x-.5,(f.y-.5)-fr.y*.18))*cs;float mb=max(1.-smoothstep(.028-aw2*.5,.028+aw2*.5,mu.x),1.-smoothstep(.022-aw2*.5,.022+aw2*.5,mu.y));wcol=mix(wcol,amb*fcol,mb*(1.-far));wcol*=1.-.45*smoothstep(.10,.0,(fr.y*.5-(f.y-.5))*cs.y)*(1.-far);
        float sill=bx2((f-vec2(.5,.5-fr.y*.5))*cs,vec2(0.,-.13),vec2(fr.x*cs.x*.5+.16,.055),vec2(aw2));wall=mix(wall,amb*vec3(.85,.83,.78)*1.15,sill*(1.-far));wall*=1.-.45*bx2((f-vec2(.5,.5-fr.y*.5))*cs,vec2(0.,-.26),vec2(fr.x*cs.x*.5+.10,.08),vec2(.07))*(1.-far);
        float pipe=1.-smoothstep(.05,.07,abs(u-.55));wall=mix(wall,amb*vec3(.55,.54,.52)*(.7+.6*smoothstep(-.05,.05,u-.55)),pipe*.9);wall=mix(wall,amb*base*1.35,(1.-smoothstep(.10,.12,abs(f.y-.02)*cs.y))*(1.-far));wall*=1.-.4*smoothstep(.10,.0,abs(f.y+.065)*cs.y)*(1.-far);
        float ac=step(h21(sid+3.3),.28)*step(abs(f.x-.5),.13)*step(abs(f.y-.12),.085);wall=mix(wall,amb*vec3(.62)*(.55+.45*step(.25,fract(f.y*40.))),ac*(1.-far));win*=1.-ac;}
      else if(apt){ // 판상형 아파트: 베란다 샷시가 줄지어 있고 옆벽은 색 띠
        vec3 ac=style<6.05?vec3(.10,.20,.42):style<6.15?vec3(.10,.34,.20):style<6.25?vec3(.46,.18,.09):vec3(.20,.21,.26);float aw=fw.y*cs.y,ax2=fw.x*cs.x;
        if(ap1){float n3=max(1.,floor(W/cs.x+.5)),un=mod(id.x,4.);float sl=1.-smoothstep(.05,.05+fw.y*1.5,abs(f.y-.02));wall=mix(wall,amb*vec3(.78,.76,.72),sl*(1.-far));wall*=1.-.45*smoothstep(.12,.0,abs(f.y+.10))*(1.-far);
          float pl=un<.5?1.-smoothstep(.10,.10+ax2,f.x*cs.x):un>2.5?1.-smoothstep(.10,.10+ax2,(1.-f.x)*cs.x):0.;wall=mix(wall,amb*base*1.25,pl);win*=1.-pl*(1.-far);float ms=min(abs(fract(f.x*3.+.0)-.5),1.);float mu=1.-smoothstep(.03,.03+ax2,(.5-ms)*cs.x/3.);float rl=1.-smoothstep(.02,.02+aw,abs(f.y-.40)*cs.y);wcol=mix(wcol,amb*vec3(.80,.80,.78)*1.1,max(mu,rl)*.85*(1.-far));if(f.y<.40)wcol=mix(wcol,amb*base*.8,.45*(1.-far));
          float en=step(id.x,.5)+step(n3-1.5,id.x);wall=mix(wall,amb*ac*1.8,en*.75);}
        else{float c0=abs(u/W-.5);wall=mix(wall,amb*ac*1.7,step(c0,.13)*step(6.,v));wall=mix(wall,amb*vec3(.85,.83,.78),step(.13,c0)*step(c0,.155));wall*=1.-.10*(1.-smoothstep(.0,.03,min(f.y,1.-f.y)))*(1.-far);float sw=step(abs(u/W-.27),.045)*step(abs(f.y-.55),.22);wall=mix(wall,mix(amb*.10,vec3(.42,.36,.24)*pw,step(.55,h21(vec2(floor(v/2.9),seed*70.)))),sw*(1.-far));}}
      else if(style<.5){vec2 fd=(abs(f-.5)-fr*.5)*cs;float aw2=max(fw.x*cs.x,fw.y*cs.y);float ow=max(fd.x,fd.y);wall*=1.+.55*(1.-smoothstep(.10-aw2,.10+aw2,ow))*(1.-win)*(1.-far);float mb=1.-smoothstep(.03-aw2*.5,.03+aw2*.5,abs(f.x-.5)*cs.x);wcol=mix(wcol,amb*.12,mb*(1.-far));wcol*=1.-.4*smoothstep(.12,.0,fr.y*.5*cs.y-(f.y-.5)*cs.y)*(1.-far);wall*=1.-.25*(1.-smoothstep(.02,.04,abs(f.x)*cs.x))*(1.-far);}
      else if(style<2.5){float aw2=fw.x*cs.x;wcol*=1.-.55*(1.-smoothstep(.02,.02+aw2,abs(fract(g.x*.5)-.5)*cs.x*2.-.0))*(1.-far)*step(1.5,style);wall*=1.-.30*(1.-smoothstep(.015,.03,min(f.x,1.-f.x)*cs.x))*(1.-far);}
      else if(style>2.5)wall*=1.+.9*smoothstep(.25,.0,abs(f.x-.0))*(1.-far);
      col=mix(wall,wcol,win);
      if(!apt&&vW.y<(low?3.7:5.4)&&vL.y<5.5&&(!low||h21(vec2(face,seed*71.))<.6)){ // 1층 가게
        bool fx=(xf&&N.x>0.)||(!xf&&N.z<0.);float nS=max(1.,floor(W/5.6+.5)),sw=W/nS,su=u/sw,si=floor(su),sf=fract(su);float sh=h21(vec2(si+face*13.,seed*51.)),ty=fract(sh*17.3);vec3 sc=lampCol(fract(sh*3.1)*.8);float H=low?2.75:3.5;float on=step(.24,sh)*step(.5,pw);if(uSh.z>0.){vec2 sc2=vW.xz;float so=(si+.5)*sw-u;if(xf)sc2.y+=so;else sc2.x+=so;on*=step(vW.y,H*(1.-clamp((uSh.z-length(sc2-uSh.xy))/(2.+3.*sh),0.,1.)));}
        float gl=step(.045,sf)*step(sf,.955)*step(.42,vW.y)*step(vW.y,H);col=base*amb*.62*(1.-.3*step(vW.y,.4));vec2 pp=vec2((sf-.5)*sw,vW.y);
        if(dist<90.&&(sf<.045||sf>.955||vW.y<.42)){ // 기둥과 아랫단: 돌판, 타일, 벽돌 이음새와 때
          float pk=fract(h21(vec2(face,seed*31.))*9.),nr=1.-smoothstep(35.,90.,dist);vec2 ts=pk<.35?vec2(1.10,.52):pk<.70?vec2(.20,.10):vec2(.24,.075),tq=vec2(u,vW.y)/ts;tq.x+=pk<.35?0.:.5*mod(floor(tq.y),2.);vec2 tf=fract(tq),tw=fwidth(tq)+.001,te=pk<.35?vec2(.010,.022):vec2(.05,.09);
          float jn=max(1.-smoothstep(te.x,te.x+tw.x*1.5,min(tf.x,1.-tf.x)),1.-smoothstep(te.y,te.y+tw.y*1.5,min(tf.y,1.-tf.y)));float id=h21(floor(tq)+seed*7.);vec3 st=pk<.35?mix(vec3(.30,.29,.28),vec3(.38,.33,.28),fract(seed*7.)):pk<.70?mix(vec3(.20,.26,.27),vec3(.40,.38,.33),step(.5,fract(seed*13.))):vec3(.30,.15,.10);
          st*=.80+.32*id;if(pk<.35)st*=.82+.30*vn(vec2(u,vW.y)*21.);st=mix(st,st*.42,jn);float dr2=vn(vec2(u*5.,vW.y*.6+seed*9.));st*=1.-.45*smoothstep(.45,.85,dr2)*smoothstep(3.4,.6,vW.y);st*=.62+.38*smoothstep(0.,.55,vW.y+.16*vn(vec2(u*3.,seed)));
          col=mix(col,st*amb*1.25,nr);}
        if(gl>.5){
          vec3 rd=vec3(xf?V.z:V.x,V.y,-(xf?V.x*N.x:V.z*N.z));rd.z=max(rd.z,.02);rd=vec3(abs(rd.x)<1e-4?1e-4:rd.x,abs(rd.y)<1e-4?1e-4:rd.y,rd.z);vec3 in_=sc*.42;
          #if ROOMS
          if(on>.5&&dist<120.){vec3 ro=vec3(sf*sw,vW.y,0.),sz=vec3(sw,H+.25,6.);vec3 tt=(step(0.,rd)*sz-ro)/rd;float t=min(min(tt.x,tt.y),tt.z);vec3 q=ro+rd*t;bool flo=tt.y<=t+1e-3&&rd.y<0.,cei=tt.y<=t+1e-3&&rd.y>0.,bk=tt.z<=t+1e-3;vec2 s=bk?q.xy:q.zy;vec3 w;
            vec3 wt=ty<.30?vec3(.78,.80,.82):ty<.55?vec3(.42,.28,.19):ty<.78?vec3(.72,.68,.62):vec3(.55,.24,.17);
            if(flo)w=(ty<.3?vec3(.52):vec3(.30,.20,.13))*(.82+.18*step(.5,fract(q.x*.9+floor(q.z*1.1)*.5)));else if(cei)w=wt*.75;else{w=wt*(.85+.15*step(.03,abs(fract(s.x*.8)-.5)));
              if(ty<.30){float rw=floor(s.y*2.4),ky=h21(vec2(rw,floor(sh*40.)));vec2 g2=vec2(s.x*(5.5+4.*ky),s.y*2.4),gf=fract(g2);float it=h21(floor(g2/vec2(3.,1.))+floor(sh*40.)),i2=h21(floor(g2)+5.);float wd=.62+.30*it,ht=.42+.38*fract(it*7.)+.05*i2,x=(gf.x-.5)*2./wd;vec3 pc=it<.2?vec3(.62,.13,.09):it<.4?vec3(.10,.30,.42):it<.55?vec3(.72,.52,.16):it<.7?vec3(.16,.36,.20):it<.85?vec3(.70,.68,.62):vec3(.32,.17,.36);float cy=sqrt(max(0.,1.-x*x)),lb=step(.30,gf.y/ht)*step(gf.y/ht,.62);pc=mix(pc,mix(vec3(.82,.80,.74),pc.zxy*1.3,step(.6,i2)),lb*.75)*(.42+.62*mix(cy,1.,step(.5,fract(it*13.))*.7))*(.62+.55*gf.y/ht);float on2=step(.13,gf.y)*step(gf.y,.13+ht)*step(abs(x),1.);vec3 sf2=mix(vec3(.12,.115,.11)*(1.-.5*gf.y),pc,on2);if(gf.y<.11)sf2=mix(vec3(.66),i2<.35?vec3(.80,.16,.10):vec3(.85,.72,.22),step(.30,gf.x)*step(gf.x,.62)*step(.02,gf.y));float fa=smoothstep(.25,.9,max(fwidth(g2.x),fwidth(g2.y)));w=mix(sf2,vec3(.34,.29,.24),fa);if(s.y>2.25)w=vec3(.80);}
              else if(ty<.55){if(s.y>1.1&&s.y<2.4){vec2 g2=vec2(s.x*7.,(s.y-1.1)*2.3),gf=fract(g2);w=mix(w,mix(vec3(.7,.5,.2),vec3(.35,.5,.35),h21(floor(g2)))*.9,step(.2,gf.x)*step(gf.x,.75)*step(.06,gf.y)*step(gf.y,.62));w*=.6+.4*step(.05,gf.y);}}
              else if(ty<.78){if(s.y>.9&&s.y<1.95){float gx=s.x*6.;float it=h21(vec2(floor(gx),7.));w=mix(vec3(.2,.17,.15),mix(vec3(.75,.7,.62),mix(vec3(.55,.22,.25),vec3(.22,.32,.48),step(.5,it)),step(.35,it))*(.7+.3*sin(fract(gx)*6.28)),step(.06,fract(gx))*step(1.95-.7-.35*it,s.y));}}
              else {vec2 fc=vec2(fract(s.x*.6)-.5,s.y-1.7);{float mb=bx2(fc,vec2(0.),vec2(.24,.32),vec2(.01)),kd2=h21(vec2(floor(s.x*.6),sh*9.));vec3 bg=mix(vec3(.90,.84,.68),vec3(.16,.19,.17),step(.5,kd2)),fg=mix(vec3(.30,.12,.08),vec3(.85,.80,.66),step(.5,kd2));float ln=step(.45,fract((fc.y+.32)*15.))*step(abs(fc.x+.03),.10+.06*h21(vec2(floor((fc.y+.32)*15.),kd2)))*step(fc.y,.16)*step(-.27,fc.y);ln=max(ln,step(abs(fc.y-.235),.035)*step(abs(fc.x),.13));w=mix(w,mix(bg,fg,ln*.8),mb);w=mix(w,vec3(.18,.11,.06),clamp(bx2(fc,vec2(0.),vec2(.262,.342),vec2(.01))-mb,0.,1.));}w*=1.-.5*step(s.y,1.)*step(.02,abs(s.y-1.));}}
            float l=length((q-vec3(sw*.5,H,2.8))*vec3(.6,1.,.7));vec3 rc=sc*w*(1.15/(1.+l*l*.20));if(cei)rc+=sc*1.3*(ty<.3?step(abs(fract(q.x*.5)-.5),.10):0.);
            for(int L=0;L<2;L++){float dz=L==0?3.4:1.9;if(rd.z>0.){float tc=dz/rd.z;vec3 p=ro+rd*tc;if(tc<t){float cn=floor(p.x/1.55),cx=(fract(p.x/1.55)-.5)*1.55;float hh=h21(vec2(cn+float(L)*9.,sh*77.));vec2 c=vec2(cx,p.y);float m=0.;vec3 mc=vec3(.2);
              if(L==0&&(ty<.55)){m=bx2(vec2(p.x-sw*.5,p.y),vec2(0.),vec2(sw*.36,1.0),vec2(.02));mc=ty<.3?vec3(.62,.64,.66):vec3(.30,.18,.11);mc*=.7+.6*step(.93,p.y);if(hh>.5&&p.y>1.){vec3 pc;float pm=psn(c-vec2(.1,-.06),hh,vec3(.70,.49,.36),mix(vec3(.18,.25,.33),vec3(.60,.58,.54),step(.75,hh)),vec3(.1),1.+step(.6,fract(hh*3.7)),pc);mc=mix(mc,pc,pm);m=max(m,pm);}}
              else if(ty>=.55&&ty<.78){vec3 pc;m=hh>.45?psn(c,hh,vec3(.66,.63,.60),mix(vec3(.56,.17,.19),mix(vec3(.15,.21,.33),vec3(.62,.55,.42),step(.86,hh)),step(.66,hh)),mix(vec3(.10,.11,.14),vec3(.30,.27,.24),step(.6,fract(hh*7.))),0.,pc):0.;mc=pc;m=max(m,bx2(c,vec2(0.,.4),vec2(.02,.4),vec2(.01))*step(.45,hh));}
              else if(ty>=.30){m=max(bx2(c,vec2(0.,.74),vec2(.42,.03),vec2(.012)),bx2(c,vec2(0.,.37),vec2(.035,.37),vec2(.012)));mc=vec3(.34,.22,.13);if(hh>.4){vec3 pc;float pm=psn(c-vec2(.30,-.40),hh,vec3(.68,.47,.35),mix(vec3(.45,.20,.18),mix(vec3(.20,.28,.34),vec3(.62,.58,.50),step(.85,hh)),step(.62,hh)),vec3(.12,.13,.17),1.+step(.5,fract(hh*3.7)),pc)*step(.47,c.y);mc=mix(mc,pc,pm);m=max(m,pm);}
                float lp=length((c-vec2(0.,2.15))/vec2(.15,.15));float lm=1.-smoothstep(.9,1.05,lp);mc=mix(mc,ty>.78?vec3(3.,.55,.25):vec3(3.2,2.1,1.),lm);m=max(m,max(lm,bx2(c,vec2(0.,2.6),vec2(.008,.35),vec2(.006))));}
              float l2=length((p-vec3(sw*.5,H,2.8))*vec3(.6,1.,.7));rc=mix(rc,mc.r>1.4?mc:sc*mc*(1.5/(1.+l2*l2*.18)),clamp(m,0.,1.));}}}
            in_=mix(rc,in_,smoothstep(70.,120.,dist));}
          #endif
          vec2 am=vec2(fwidth(pp.x),fwidth(pp.y))+.002;float dx=(fract(sh*5.)-.5)*sw*.5;float fr2=0.;for(int i=-1;i<=1;i++)fr2=max(fr2,1.-smoothstep(.028,.028+am.x,abs(pp.x-float(i)*sw*.235)));fr2=max(fr2,1.-smoothstep(.03,.03+am.y,abs(vW.y-(H-.72))));fr2=max(fr2,1.-smoothstep(.05,.05+am.y,abs(vW.y-.47)));
          float dr=bx2(pp,vec2(dx,1.2),vec2(.52,1.2),am);float dfr=dr*(1.-bx2(pp,vec2(dx,1.2),vec2(.44,1.11),am));vec3 op=in_+refl*fre*.6+cityRefl(R,vW)*.05;op=mix(op,vec3(.03,.032,.036)+amb*.10,max(fr2*(1.-dr),dfr));op=mix(op,vec3(.75,.72,.66)*(amb*2.+.05),bx2(pp,vec2(dx+.36,1.1),vec2(.02,.22),am));
          float po=bx2(pp,vec2(-dx*1.3+.3,1.55),vec2(.26,.36),am)*step(.45,fract(sh*7.));op=mix(op,mix(mix(vec3(.55,.13,.09),vec3(.09,.27,.34),step(.5,fract(sh*23.))),vec3(.66,.60,.48),max(step(.45,fract((pp.y-1.60)*9.))*step(abs(pp.x+dx*1.3-.3),.05+.13*h21(vec2(floor((pp.y-1.60)*9.),sh*70.)))*step(1.60,pp.y)*step(pp.y,1.84),step(.5,fract(pp.y*19.))*step(abs(pp.x+dx*1.3-.3),.17)*step(pp.y,1.48)))*.35,po);
          float sl=fract(vW.y*9.);vec3 sm=mix(vec3(.42,.44,.46),vec3(.30,.36,.40),step(.5,fract(sh*31.)))*(amb*1.35+.004)*(.62+.38*smoothstep(0.,.35,sl)*smoothstep(1.,.75,sl));float gr=smoothstep(.52,.56,vn(pp*vec2(1.7,2.3)+sh*50.))*smoothstep(.72,.66,vn(pp*vec2(1.7,2.3)+sh*50.))*step(.5,fract(sh*41.))*smoothstep(2.2,1.6,vW.y)*smoothstep(sw*.42,sw*.3,abs(pp.x));sm=mix(sm,mix(vec3(.75,.20,.35),vec3(.15,.60,.62),step(.5,fract(sh*61.)))*amb*1.6,gr*.8);sm*=1.-.6*bx2(pp,vec2(0.,.62),vec2(.14,.035),am);
          col=mix(sm,op,on);}
        float y0=low?2.86:3.68,y1=low?3.62:4.92;if(vW.y>y0&&vW.y<y1&&sf>.03&&sf<.97){ // 간판
          float id=floor(fract(sh*113.)*16.);vec2 st=vec2(fx?1.-sf:sf,(vW.y-y0)/(y1-y0));float asp=(sw*.94)/(y1-y0)/4.;st.x=(st.x-.5)*max(1.,asp)+.5;vec2 tu=vec2((mod(id,2.)+clamp(st.x,.004,.996))/2.,1.-(floor(id/2.)+1.-clamp(st.y,.01,.99))/8.);vec3 tx=textureLod(uS,tu,0.).rgb;float ed=max(step(sf,.036),step(.964,sf));col=mix(tx*(on*.95+.05)*mix(vec3(1.),amb*4.,1.-on),base*amb*.5,ed);col*=1.-.55*smoothstep(.10,.0,(vW.y-y0));}
        if(low&&vW.y>3.62)col=wall;
      }
      float top=vS.y-vL.y;{float aa2=fwidth(top)+.004;if(top<1.25){float un=fract(u/1.6);vec3 pc=base*amb*1.15;if(low&&style<4.5){vec2 bq=vec2(u*4.2+step(1.,mod(v*12.,2.))*.5,v*12.);vec2 bf=abs(fract(bq)-.5);pc*=1.-.35*smoothstep(45.,12.,dist)*max(smoothstep(.42,.48,bf.y),smoothstep(.45,.49,bf.x));}else pc*=1.-.35*(1.-smoothstep(.012,.012+fwidth(u/1.6)*1.5,min(un,1.-un)));
        pc*=.82+.18*vn(vec2(u*.8,v*3.));pc=mix(pc,base*amb*1.9+vec3(.010,.013,.018),1.-smoothstep(.20-aa2,.20+aa2,top));pc*=1.-.5*smoothstep(.16,.0,abs(top-.30));float led=(1.-smoothstep(.02,.02+aa2,abs(top-1.18)));col=mix(pc,col,smoothstep(1.25-aa2,1.25,top));col=mix(col,base*amb*.35,led);}}
      if(crown>.5){vec3 cc=fract(seed*5.1)<.5?vec3(.95,.62,.30):fract(seed*5.1)<.8?vec3(.35,.72,1.):vec3(1.,.28,.22);col+=pw*cc*(1.5*smoothstep(.35,.0,abs(top-1.6))+.20*exp(-max(top-1.6,0.)*.28));}
      col*=mix(.72,1.,smoothstep(0.,2.2,min(u,W-u)));
    }else{
      vec2 q=vL.xz;float ed=min(min(q.x,vS.x-q.x),min(q.y,vS.z-q.y));
      base*=N.y>.5?.72+.3*vn(vW.xz*.7)+.12*vn(vW.xz*6.):.8;
      vec3 a=amb+vec3(.030,.040,.060)*max(N.y,0.);
      col=base*a*1.25;
      if(kind<.5&&low&&N.y>.5)base=mix(base,fract(seed*3.3)<.86?vec3(.045,.34,.16):vec3(.30,.31,.30),.9);if(kind>.5&&kind<1.5&&style>.5)base=vec3(.55,.52,.46);
      if(N.y>.5&&kind>.5&&kind<1.5&&vS.y<2.3){vec2 fp=vL.xz-vS.xz*.5;float n2=floor(max(vS.x,vS.z)/1.7+.3);bool lx=vS.x>vS.z;float cx=lx?fp.x:fp.y,oy=lx?fp.y:fp.x;float ce=(floor(cx/max(vS.x,vS.z)*n2+n2*.5)+.5-n2*.5)*max(vS.x,vS.z)/n2;vec2 q2=vec2(cx-ce,oy);float rr=length(q2),an=atan(q2.y,q2.x);float R0=min(.72,min(vS.x,vS.z)*.4);float fan=smoothstep(R0+.02,R0,rr);col=mix(col*1.15,a*vec3(.05),fan);col=mix(col,a*vec3(.5),fan*step(.35,fract(an*.796+uT*1.5))*smoothstep(R0*.9,R0*.85,rr)*.55);col=mix(col,a*vec3(.75),fan*(1.-smoothstep(.012,.022,abs(fract(rr*9.)-.5)*.11)));col=mix(col,a*vec3(.6),smoothstep(.14,.12,rr));}
      if(N.y>.5&&kind<.5){ // 옥상: 이음매, 물웅덩이, 모서리 조명
        vec2 tl=abs(fract(q/3.2)-.5);col*=1.-.22*smoothstep(.485,.497,max(tl.x,tl.y))*smoothstep(90.,30.,dist);
        vec2 cq=min(q,vS.xz-q)-vec2(1.3);float cl=exp(-dot(cq,cq)*.030),el=exp(-min(cq.x,cq.y)*min(cq.x,cq.y)*.12)*.22;vec3 wl=(fract(seed*5.7)<.7?vec3(1.,.60,.30):vec3(.55,.80,1.))*pw;col+=base*wl*(cl*.55+el*.5);
        float pd=smoothstep(.56,.66,vn(vW.xz*.16+seed*40.)*.7+vn(vW.xz*.6)*.3);vec3 RR=reflect(V,vec3(0,1,0));float ff=.06+.94*pow(clamp(1.-max(-V.y,0.),0.,1.),4.);col=mix(col,col*.72+haze(RR)*1.5*ff+wl*cl*.35*ff,pd*.8*smoothstep(120.,40.,dist));{vec2 wk=abs(q-vS.xz*vec2(.5,.5));float wp=1.-smoothstep(.72,.78,min(wk.x,wk.y));if(!low&&vS.x>22.&&vS.z>22.)col=mix(col,col*1.35+a*.012,wp*(.7+.3*step(.06,fract((wk.x+wk.y)*1.1))));}
        if(vW.y>170.&&vW.y<180.){float r=length(q-vS.xz*.5);float m=smoothstep(.16,.08,abs(r-9.))+smoothstep(.12,.06,abs(r-9.9))*.6;vec2 hq=abs(q-vS.xz*.5);m+=(step(hq.x,3.2)*step(2.2,hq.x)*step(hq.y,4.)+step(hq.x,2.3)*step(hq.y,.55));col=mix(col,vec3(.42,.20,.07),min(m,1.)*.6);}
        col*=.7+.3*smoothstep(.5,.62,ed);col+=vec3(.050,.066,.092)*(1.-smoothstep(.32,.46,ed));col*=1.-.3*smoothstep(1.6,.5,ed)*step(.46,ed);} // 난간 선: 착지할 모서리가 읽히게
      if(kind>.5&&abs(N.y)<.5){if(kind<1.5){vec2 p=vec2(abs(N.x)>.5?vL.z:vL.x,vL.y),S=vec2(abs(N.x)>.5?vS.z:vS.x,vS.y);vec2 am=vec2(fwidth(p.x),fwidth(p.y))+.003;
        if(vS.y<2.3&&style<.5){float in2=bx2(p,S*.5+vec2(0.,.03),S*.5-vec2(.14,.16),am);float lv=fract(p.y*7.);col=mix(base*a*.95+vec3(.02,.024,.03),base*a*(.30+.75*smoothstep(.1,.8,lv)),in2);col*=1.-.4*(1.-smoothstep(.015,.015+am.x,abs(fract(p.x/1.2)-.5)*1.2));}
        else {vec2 bq=vec2(p.x*3.4+step(1.,mod(p.y*9.,2.))*.5,p.y*9.);vec2 bf=abs(fract(bq)-.5);col*=1.-.30*smoothstep(50.,15.,dist)*max(smoothstep(.42,.48,bf.y),smoothstep(.45,.49,bf.x));col=mix(col,base*a*1.9,1.-smoothstep(.16,.16+am.y,S.y-p.y));col*=1.-.5*smoothstep(.12,.0,abs(S.y-p.y-.24));vec2 vp=p-vec2(S.x-1.,1.75);float vt=bx2(vp,vec2(0.),vec2(.34,.24),am);col=mix(col,a*vec3(.5)*(.4+.6*step(.4,fract(vp.y*14.))),vt);}
        }if(kind<1.5&&(style>.5||vS.y>2.3)&&N.z>.5){vec2 dq=vec2(vL.x-1.4,vL.y);float dr=step(abs(dq.x),.5)*step(dq.y,2.05);col=mix(col,vec3(.02,.05,.055)+vec3(.05,.04,.02)*step(1.5,dq.y),dr);col+=pw*vec3(1.,.62,.30)*(.35*exp(-dot(dq-vec2(0.,2.25),dq-vec2(0.,2.25))*1.6)+2.*step(length((dq-vec2(0.,2.25))*vec2(.6,1.)),.10));}}
      if(kind>3.5){col*=.75+.35*vn(vW.xz*1.3+vW.y);col+=base*vec3(.55,.42,.24)*.28*pw;}
      else if(kind>2.5){if(N.y>.5){vec2 t=abs(fract(q/2.)-.5);col*=.8+.25*smoothstep(.5,.46,max(t.x,t.y));}else{float s=smoothstep(.5,.0,abs(vS.y-vL.y-2.));col+=vec3(.75,1.,.18)*s*.9;}}
    }
    gl_FragColor=vec4(clamp(fog(clamp(col,0.,20.),vW,cameraPosition),0.,20.),1.);}`
});

const ZD = new Uint8Array(32 * 32 * 4); export const ZT = new THREE.DataTexture(ZD, 32, 32); ZT.minFilter = ZT.magFilter = THREE.NearestFilter; ZT.wrapS = ZT.wrapT = THREE.RepeatWrapping;
const groundMat = () => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uZ: { value: ZT } },
  vertexShader: `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: SKY + `uniform sampler2D uZ;varying vec3 vW;const float P=${P}.;
  float band(float x,float c,float w,float a){return 1.-smoothstep(w-a,w+a,abs(x-c));}
  vec3 lamps(vec2 p,vec2 ax,vec3 V,float gl){ // ax: 도로가 뻗은 방향
    vec2 sd=vec2(ax.y,ax.x);float a=dot(p,ax),s=dot(p,sd);float sc=floor(s/P+.5)*P;vec3 L=vec3(0);vec3 R=vec3(V.x,-V.y,V.z);
    for(int i=0;i<4;i++){float k=(floor(a/23.)+float(i)-1.)*23.,fa=smoothstep(46.,24.,abs(a-k));if(fa<=0.)continue;for(int j=0;j<2;j++){vec2 lp=ax*(k+11.5*0.)+sd*(sc+(j==0?-8.6:8.6));vec2 d=lp-p;
      L+=vec3(1.,.56,.24)*.42*exp(-dot(d,d)*.022);
      vec3 to=normalize(vec3(d.x,8.2,d.y));vec3 q=R-to;if(q.y*q.y>.7)continue;float side=dot(q.xz,normalize(vec2(-R.z,R.x)+1e-4));L+=vec3(1.,.60,.28)*gl*1.5*fa*exp(-side*side*260.-q.y*q.y*9.)*step(0.,dot(R,to));}}
    return L;}
  void main(){vec2 p=vW.xz;vec3 V=normalize(vW-cameraPosition);
    float dx=mod(p.x+P*.5,P)-P*.5,dz=mod(p.y+P*.5,P)-P*.5,ax=abs(dx),az=abs(dz);if(texture2D(uZ,(vec2(floor(p.x/P+.5),floor(p.y/P))+.5)/32.).g<.2)ax=99.;if(texture2D(uZ,(vec2(floor(p.x/P),floor(p.y/P+.5))+.5)/32.).b<.2)az=99.;float aa=fwidth(p.x)+fwidth(p.y)+.01;
    bool rx=ax<8.,rz=az<8.;bool road=rx||rz;bool cross_=ax<${HALF}.&&az<${HALF}.;
    float n=vn(p*.35)*.6+vn(p*1.7)*.4;float wet=smoothstep(.42,.66,vn(p*.11)*.6+n*.4);
    vec3 alb=road?vec3(.050)*(.8+.4*n):vec3(.115,.112,.11)*(.8+.35*n);
    float nr0=1.-smoothstep(.02,.09,aa);
    if(!road){ // 보도블록: 엇갈려 쌓은 벽돌, 노란 점자블록, 화강암 경계석
      vec2 b=vec2(p.x/.42,p.y/.21);b.x+=.5*mod(floor(b.y),2.);vec2 t=abs(fract(b)-.5);float jn=smoothstep(.44,.49,max(t.x,t.y*1.0));float tn=h21(floor(b)+7.);vec3 br=mix(vec3(.150,.120,.105),vec3(.105,.105,.110),step(.62,tn))*(.80+.42*h21(floor(b)));alb=mix(alb,br*(1.-.5*jn)*(.85+.3*n),nr0*.9+.1);
      float ed=min(ax,az);if(ed<8.32)alb=vec3(.21,.21,.215)*(.85+.3*vn(p*6.))*(1.-.6*smoothstep(.97,.995,abs(fract((ax<az?p.y:p.x)/1.0)-.5)*2.)*nr0);
      float yd=abs(ed-9.45);if(yd<.16&&ed<14.){vec2 y=fract((ax<az?p:p.yx)/.30);float dt=ax<az?smoothstep(.10,.04,abs(abs(y.x-.5)-.2)):smoothstep(.10,.04,abs(abs(y.x-.5)-.2));alb=mix(alb,vec3(.42,.27,.045)*(.75+.35*dt)*(.8+.35*n),.92);} }
    else { // 아스팔트: 자갈 알갱이, 바퀴 자국, 땜질, 갈라진 금, 맨홀
      float s0=rx?dx:dz,a0=rx?p.y:p.x;float gn=.5;if(nr0>.01){vec2 wp=mod(p,vec2(7.3,8.9));gn=vn(wp*31.)*.5+vn(wp*67.+5.)*.5;}float gs=smoothstep(.60,.80,gn)-.55*smoothstep(.40,.22,gn);alb*=mix(1.,1.+.62*gs,nr0);alb*=.86+.28*vn(p*vec2(rx?1.3:.05,rx?.05:1.3)+3.);float la=abs(abs(s0)-4.);alb*=1.-.16*smoothstep(.55,.0,abs(abs(la-2.)-.75))*(cross_?0.:1.);
      vec2 pc=floor(p/vec2(5.5,7.5));if(h21(pc+3.)>.80){vec2 q=abs(fract(p/vec2(5.5,7.5))-.5);float e=max(q.x-.26,q.y-.33);alb=mix(alb,vec3(.030)*(.8+.4*gn),step(e,0.)*.75);alb*=1.-.35*smoothstep(.012,.0,abs(e))*nr0;}
      float ck=abs(vn(p*.55+vn(p*2.1)*.6)-.5);alb*=1.-.5*smoothstep(.012,.0,ck)*nr0*step(.5,vn(p*.07+9.));
      vec2 mc=vec2(s0-(h21(vec2(floor(a0/31.),3.))>.5?2.05:-5.9),mod(a0,31.)-15.5);float md=length(mc);if(md<.42&&!cross_){float rg=smoothstep(.42,.39,md);vec2 gd=abs(fract(mc*7.)-.5);alb=mix(alb,vec3(.10,.10,.105)*(.55+.6*step(.18,min(gd.x,gd.y))),rg);alb*=1.-.6*smoothstep(.03,.0,abs(md-.37));} }
    float mk=0.,yl=0.,bl=0.;
    if(road&&!cross_){float s=rx?dx:dz,a=rx?p.y:p.x;float o=rx?az:ax;
      if(o>17.&&h21(vec2(floor((rx?p.x:p.y)/P+.5),rx?3.:7.))>.42)bl=band(abs(s),4.,.13,aa);yl=band(abs(s),.22,.075,aa)*.95*step(17.,o);mk=band(abs(s),4.,.075,aa)*step(.5,fract(a/7.))*step(17.,o);yl=max(yl,band(abs(s),7.55,.07,aa)*.8*step(17.,o));if(o>16.6&&o<17.15&&s*(rx?sign(dz):-sign(dx))>0.&&abs(s)<7.3)mk=1.;
      if(o>12.8&&o<16.)mk=smoothstep(.28,.28-aa,abs(fract(s/1.15)-.5));}
    float wr=.55+.45*smoothstep(.25,.6,vn(p*1.3)*.5+vn(p*6.)*.5);alb=mix(alb,vec3(.44),clamp(mk,0.,1.)*.80*wr);alb=mix(alb,vec3(.46,.29,.03),clamp(yl,0.,1.)*.85*wr);alb=mix(alb,vec3(.05,.13,.36),clamp(bl,0.,1.)*.8*wr);
    float gl=road?mix(.35,1.,wet):.16;
    vec3 L=vec3(.03,.034,.048);if(ax<14.)L+=lamps(p,vec2(0,1),V,gl);if(az<14.)L+=lamps(p,vec2(1,0),V,gl);
    float zt=0.;vec2 lc=vec2(0);if(ax>11.6&&az>11.6){vec2 cell=floor(p/P);zt=floor(texture2D(uZ,(cell+.5)/32.).r*255.+.5);if(zt>4.5&&zt<5.5&&p.y>-1092.&&p.y<-748.)discard;lc=mod(p,P)-P*.5;}
    if(ax>=14.&&az>=14.)L*=zt>.5?.9:.6;
    if(zt>.5&&zt<3.5){vec2 q=abs(lc)-17.;L+=vec3(1.,.62,.32)*.62*exp(-dot(q,q)*.013);} if(zt>1.5&&zt<2.5){L+=vec3(1.,.55,.28)*.34*exp(-pow(abs(abs(lc.x)-17.),2.)*.02);L+=vec3(.9,.7,.4)*.35*exp(-dot(lc,lc)*.006);} if(zt>3.5&&zt<4.5)L+=vec3(1.,.95,.85)*.35;
    float pw=pwr(p);L=mix(vec3(.026,.034,.052),L,pw);
    float wat=0.;
    if(zt>.5&&zt<1.5){ // 공원: 잔디, 길, 연못, 농구장
      float d=length(lc),pa=min(abs(abs(lc.x)-abs(lc.y))*.707,abs(d-14.6));vec2 gq=mod(p,vec2(9.1,7.7));float gb=nr0>.01?vn(gq*vec2(34.,21.)+vn(gq*3.)*2.):.5;vec3 gr=mix(vec3(.040,.070,.028),vec3(.090,.120,.045),vn(p*.5)*.6+.4*vn(p*2.3))*(.70+.5*vn(p*9.))*mix(1.,.45+1.1*gb,nr0);gr=mix(gr,vec3(.12,.10,.05),.35*smoothstep(.62,.8,vn(p*.9+7.)));alb=mix(vec3(.23,.205,.165)*(.85+.3*vn(p*3.)),gr,smoothstep(1.7,2.0,pa));if(d<15.5)alb=mix(alb,vec3(.23,.205,.165),smoothstep(15.5,14.8,d));wat=smoothstep(7.2,7.,d+vn(p*.6)*1.2);alb=mix(alb,vec3(.26,.25,.23),smoothstep(8.4,8.1,d+vn(p*.6)*.6)*(1.-wat));
    } else if(zt<2.5&&zt>1.5){vec2 g=lc/1.6;float a=atan(lc.y,lc.x),d=length(lc);vec2 t=abs(fract(g)-.5);float ck=mod(floor(g.x)+floor(g.y),2.);vec2 g3=lc/.8;g3.x+=.5*mod(floor(g3.y),2.)*ck;vec2 t3=abs(fract(g3)-.5);float id=h21(floor(g3)+3.);alb=mix(vec3(.20,.185,.17),vec3(.27,.24,.21),ck)*(.84+.30*id)*(1.-.35*smoothstep(.46,.49,max(t.x,t.y)))*(1.-.42*smoothstep(.475,.495,max(t3.x,t3.y))*nr0);if(nr0>.01){vec2 wq=mod(p,vec2(6.1,7.3));alb*=mix(1.,.80+.40*vn(wq*37.),nr0);}alb*=.86+.24*vn(p*.8);alb=mix(alb,vec3(.30,.15,.10),smoothstep(.25,.1,abs(d-9.))+smoothstep(.3,.1,abs(d-13.)));gl=.42;}
    else if(zt<3.5&&zt>2.5){alb=vec3(.24,.205,.165)*(.8+.4*vn(p*2.))*(.9+.2*vn(p*14.));vec2 t=abs(fract(lc/vec2(1.7,1.1)+vn(floor(lc))*.2)-.5);if(abs(lc.x)<1.8||abs(lc.y)<1.4)alb=vec3(.26,.255,.245)*(1.-.4*smoothstep(.42,.48,max(t.x,t.y)));}
    else if(zt<4.5&&zt>3.5){alb=vec3(.17,.130,.092)*(.55+.7*vn(p*.8))*(.80+.4*vn(p*5.));float pb=vn(mod(p,vec2(9.3,7.9))*23.);alb*=mix(1.,.62+.80*pb,nr0);{vec2 sp=p*11.+vn(p*3.)*2.;float si=h21(floor(sp)+3.);alb=mix(alb,vec3(.17,.155,.135)*(.6+.8*fract(si*9.)),nr0*step(.84,si)*smoothstep(.40,.24,length((fract(sp)-.5)*vec2(1.,1.+fract(si*5.)))));}
      float tr=lc.x+3.*sin(lc.y*.09)+4.,tk=min(abs(abs(tr)-1.05),abs(abs(lc.y+2.6*sin(lc.x*.11)-9.)-1.05));float tm2=smoothstep(.30,.20,tk);alb*=1.-tm2*(.30+.25*step(.5,fract((abs(tr)<2.?lc.y:lc.x)*3.2)));float pl=smoothstep(.62,.70,vn(p*.23));alb=mix(alb,alb*.45,pl);gl=.04+.62*pl+.12*tm2;
      vec2 sq=lc-vec2(20.,-20.);if(max(abs(sq.x),abs(sq.y))<9.){vec2 t=abs(fract(sq/3.)-.5);alb=vec3(.23,.225,.215)*(.8+.3*vn(p*1.7))*(.92+.16*vn(p*13.))*(1.-.45*smoothstep(.48,.495,max(t.x,t.y)));gl=.14;}}
    else if(zt<5.5&&zt>4.5)wat=1.; else if(zt>9.5){float ck=abs(vn(p*.16+vn(p*.6)*.5)-.5),k2=abs(vn(p*.5+vn(p*1.7)*.6)-.5);alb=vec3(.075,.066,.062)*(.55+.8*vn(p*1.3))*(.7+.6*vn(mod(p,vec2(9.3,7.9))*17.));alb*=1.-.6*smoothstep(.02,.0,k2);gl=.06+.25*wet;float hot=smoothstep(.022,.0,ck)*(.55+.45*sin(uT*1.1+vn(p*.2)*9.));L+=vec3(1.4,.36,.10)*.30*smoothstep(.10,.0,ck);alb+=vec3(2.6,.55,.10)*hot*nr0;} else if(zt>7.5){vec2 q=p-vec2(46.,736.);vec2 pv=abs(fract(q/vec2(2.1,1.5)+vn(floor(q*.5))*.15)-.5);float co=step(abs(q.x),38.)*step(-46.,q.y)*step(q.y,50.);alb=mix(vec3(.30,.255,.20)*(.8+.35*vn(p*2.))*(.9+.2*vn(p*13.)),vec3(.27,.265,.25)*(1.-.35*smoothstep(.43,.49,max(pv.x,pv.y))),co);alb=mix(alb,vec3(.34,.33,.31)*(1.-.3*smoothstep(.45,.49,abs(fract(q.y/2.)-.5))),step(abs(q.x),3.6)*step(q.y,2.));L+=vec3(1.,.62,.32)*(.16+.40*exp(-pow(abs(abs(q.x)-8.),2.)*.02));} else if(zt>6.5){alb=mix(vec3(.050,.085,.034),vec3(.085,.105,.045),vn(p*.6)*.6+.4*vn(p*2.7))*(.75+.5*vn(p*9.));L+=vec3(1.,.72,.42)*.34;gl=.03;} else if(zt>5.5){alb=vec3(.088,.085,.082)*(.75+.5*n);gl=.22+.4*wet;float gn=vn(mod(p,vec2(7.3,8.9))*29.)*.5+vn(mod(p,vec2(6.1,5.3))*61.)*.5;alb*=mix(1.,1.+.75*smoothstep(.60,.80,gn)-.45*smoothstep(.40,.22,gn),nr0);
      vec2 pc=floor(p/vec2(4.7,6.1)),q=abs(fract(p/vec2(4.7,6.1))-.5);float hp=h21(pc+5.);if(hp>.62){float e=max(q.x-.30,q.y-.26-.1*fract(hp*7.));alb=mix(alb,(hp>.86?vec3(.17,.165,.155):vec3(.050))*(.75+.5*gn),step(e,0.)*.8);alb*=1.-.45*smoothstep(.010,.0,abs(e))*nr0;}
      float ck=abs(vn(p*.7+vn(p*2.3)*.6)-.5);alb*=1.-.55*smoothstep(.013,.0,ck)*nr0;vec2 g2=vec2(mod(p.x,13.)-6.5,mod(p.y,17.)-8.5);if(abs(g2.x)<.30&&abs(g2.y)<.42){float sl=step(.42,abs(fract(g2.y*8.)-.5)*2.);alb=mix(vec3(.012),vec3(.13,.13,.135),max(sl,step(.25,abs(g2.x))));gl=.12;}}
    vec3 c=alb*L*1.6;vec3 R=vec3(V.x,-V.y,V.z);float fre=.03+.97*pow(clamp(1.-max(-V.y,0.),0.,1.),5.);
    vec2 rq=p+R.xz*14.;float w1=vn(vec2(rq.x*.21,rq.y*.21)+n*.5);
    c+=(haze(vec3(R.x,R.y*.6,R.z))+pw*(vec3(.40,.24,.12)*smoothstep(.5,.85,w1)+vec3(.05,.20,.24)*smoothstep(.62,.9,vn(rq*.13+31.))))*fre*gl*1.1;
    if(wat>0.){ // 물: 잔물결에 길게 늘어진 불빛
      float wd=length(vW-cameraPosition),wn=1./(1.+wd*wd*.00006);vec2 rp=((vec2(vn(p*.45+vec2(uT*.4,uT*.2)),vn(p*.45+vec2(7.-uT*.3,uT*.35)))-.5)*.75+(vec2(vn(p*1.7+vec2(uT*.8,3.)),vn(p*1.7+vec2(5.,uT*.7)))-.5)*.35*smoothstep(90.,20.,wd))*wn;vec3 Rw=normalize(vec3(V.x+rp.x*.12,-V.y,V.z+rp.y*.12));vec2 h=normalize(Rw.xz+1e-4);float k=dot(p,vec2(-h.y,h.x))*.30+rp.x*1.1;float up=clamp(Rw.y,0.,1.);
      vec3 col=haze(vec3(Rw.x,Rw.y*.8,Rw.z))*1.5;float s1=smoothstep(.52,.95,vn(vec2(k*.6,3.)))*(.4+.6*mix(.5,vn(vec2(k*3.,p.x*.4+p.y*.4+uT)),wn));vec3 lc2=mix(vec3(1.,.62,.30),mix(vec3(.30,.75,1.),vec3(1.,.25,.20),step(.8,h21(vec2(floor(k*1.3),2.)))),step(.55,h21(vec2(floor(k*1.3),5.))));
      float f2=.05+.95*pow(clamp(1.-up,0.,1.),4.);c=mix(c,vec3(.004,.010,.016)+(col+pw*lc2*s1*(zt<1.5?.35:.34))*f2,wat);}
    if(!road&&min(ax,az)<8.25)c+=vec3(.03);
    gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);}`
});

const flat = (extra = {}) => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 } }, vertexColors: true, defines: { CAR: extra.car ? 1 : 0 },
  vertexShader: `uniform float uT;varying vec3 vC,vN,vW;void main(){vC=color;
  #ifdef USE_INSTANCING_COLOR
  vec3 ic=instanceColor;float off=0.;if(ic.r>2.){ic.r-=4.;off=1.;}
  if(color.r>.98&&color.r<1.02&&color.b>.98)vC=ic;else if(CAR>0){if(off>.5&&max(color.r,max(color.g,color.b))>1.)vC=color*.045;if(color.g<.5&&(color.b>4.5||color.r>4.1)){float bk=fract(uT*1.7);vC*=color.b>4.5?step(bk,.5)*step(.35,fract(bk*6.)):step(.5,bk)*step(.35,fract(bk*6.));vC+=color*.04;}}
  #endif
  mat4 m=modelMatrix;
  #ifdef USE_INSTANCING
  m=modelMatrix*instanceMatrix;
  #endif
  vN=normalize(mat3(m)*normal);vec4 w=m*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: SKY + `varying vec3 vC,vN,vW;uniform vec4 uHe;void main(){if(uHe.w>0.){vec3 hb=uHe.xyz-cameraPosition,hp=vW-cameraPosition;float hl=length(hb.xz)+.01;hb/=hl;float ht=dot(hp.xz,hb.xz);if(ht<hl-.45&&ht>-1.){vec3 hd=hp-hb*ht;hd.y*=.42;float hr=length(hd);if(smoothstep(1.05,.45,hr)*uHe.w*.86>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}}vec3 moon=normalize(vec3(-.46,.55,.79));float e=step(1.,max(vC.r,max(vC.g,vC.b)));float pw=pwr(vW.xz);
  vec3 a=vec3(.024,.032,.05)*(1.5-.5*pw)*(1.+.5*vN.y)+vec3(.07,.09,.125)*max(dot(vN,moon),0.)+pw*(vec3(.30,.175,.085)*exp(-vW.y*.05)*(.6+.4*vN.y)+vec3(.16,.10,.055)*max(dot(vN,normalize(vec3(sin(vW.z*.27),.5,cos(vW.x*.27)))),0.));
  vec3 gc=vC*a;if(CAR==0&&e<.5){float cd=length(vW-cameraPosition),nr=smoothstep(34.,9.,cd);if(nr>0.){vec3 an=abs(vN);vec2 q=an.y>.6?vW.xz:an.x>an.z?vW.zy:vW.xy;float mx=max(vC.r,max(vC.g,vC.b)),gy=1.-smoothstep(.10,.32,(mx-min(vC.r,min(vC.g,vC.b)))/(mx+.01));float g=vn(q*1.7)*.42+vn(q*8.3)*.33+vn(q*37.)*.25;gc*=mix(1.,.66+.68*g,nr);float dr=smoothstep(.52,.82,vn(vec2(q.x*2.6,q.y*.17)))*(1.-step(.6,an.y));gc*=1.-.30*dr*nr*(.35+.65*gy);gc*=1.-.40*nr*smoothstep(.55,.0,vW.y)*(.5+vn(q*3.1))*(1.-step(.6,an.y))*gy;}}if(CAR>0&&e<.5){vec3 V=normalize(vW-cameraPosition),N=normalize(vN+vec3(0.,1e-4,0.));N*=sign(-dot(N,V)+1e-5);vec3 R=normalize(reflect(V,N));float gls=step(vC.r+vC.g,.13)*step(.018,vC.b),blk=step(max(vC.r,max(vC.g,vC.b)),.012);float f=mix(.045,.085,gls)+mix(.62,.85,gls)*pow(clamp(1.-abs(dot(N,V)),0.,1.),mix(4.,3.,gls));f*=1.-.85*blk;
    float az=atan(R.x,R.z),el=R.y;float up=smoothstep(.62,.05,el)*smoothstep(-.05,.06,el);vec2 wg=vec2(az*15.+floor(vW.z*.04)*3.,el*17.),wf=fract(wg);float wfw=fwidth(az)*15.+fwidth(el)*17.;float win=step(.62,h21(floor(wg)))*smoothstep(.0,.16+wfw,wf.x)*smoothstep(1.,.80-wfw*.5,wf.x)*smoothstep(.0,.2+wfw,wf.y)*smoothstep(1.,.75-wfw*.5,wf.y);win=mix(win,.20,clamp(wfw*.9-.15,0.,1.));
    vec3 wc=mix(vec3(1.,.70,.40),vec3(.75,.88,1.),step(.62,h21(floor(wg)+4.)));
    float lz=(floor(vW.z/23.)+.5)*23.,lx=(floor(vW.x/92.+.5))*92.;vec3 lp=vec3(lx+(vW.x>lx?6.6:-6.6),7.9,floor(vW.z/23.+.5)*23.);vec3 ld=normalize(lp-vW);float sp1=pow(clamp(dot(R,ld),0.,1.),220.)*5.+pow(clamp(dot(R,ld),0.,1.),24.)*.22;vec3 lp2=vec3(floor(vW.x/23.+.5)*23.,7.9,floor(vW.z/92.+.5)*92.+(vW.z>floor(vW.z/92.+.5)*92.?6.6:-6.6));vec3 l2=normalize(lp2-vW);sp1+=pow(clamp(dot(R,l2),0.,1.),220.)*4.;
    vec3 env=haze(vec3(R.x,abs(R.y),R.z))*1.5+pw*wc*win*up*1.5+pw*vec3(1.,.55,.28)*.20*smoothstep(.10,-.35,el);gc=vC*a*(1.-.35*gls)+env*f+pw*vec3(1.,.72,.44)*sp1*(.35+1.6*f)*(1.-.8*blk);gc+=vC*pw*vec3(1.,.72,.45)*pow(max(dot(N,ld),0.),1.5)*.42;}
  gl_FragColor=vec4(fog(mix(gc,vC*(CAR>0?1.:max(pw,.012)),e),vW,cameraPosition),1.);}`, ...(({ car, ...q }) => q)(extra)
});

const glowMat = free => new THREE.ShaderMaterial({ defines: { FREE: free ? 1 : 0 },
  uniforms: { uT: { value: 0 }, uH: { value: 800 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: SKY + `attribute vec4 aC;varying vec3 vC;uniform float uH;varying float vF;void main(){vec4 w=modelMatrix*vec4(position,1.);vec4 m=viewMatrix*w;float d=length(m.xyz);
  float b=aC.w<0.?step(.5,fract(uT*.5+position.x*.13)):1.;gl_PointSize=max(1.4,min(abs(aC.w)*uH/max(d,1.),FREE>0?uH*.17:1e5));vF=exp(-pow(d*.0021,1.3));vC=aC.rgb*b*(FREE>0||aC.w<0.?1.:pwr(w.xz))*(FREE>0?mix(.08,1.,smoothstep(3.,18.,d)):1.);gl_Position=projectionMatrix*m;if(d<2.5)gl_Position.z=2.*gl_Position.w;}`,
  fragmentShader: `varying vec3 vC;varying float vF;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*18.)*1.3+pow(max(0.,1.-r),3.)*.22;gl_FragColor=vec4(vC*a*vF,1.);}`
});

const WORDS = [['심야약국', '#7dffc0', '#06281c'], ['라멘', '#fff3dc', '#b3200f'], ['노래방', '#ffd9f0', '#7a1140'], ['24시', '#1a1203', '#ffc531'], ['만화카페', '#eaf6ff', '#0b4d8c'], ['세탁소', '#eafcff', '#0c6a74'], ['치킨', '#fff0c8', '#a8480a'], ['PC방', '#d7ecff', '#142a66'], ['커피', '#ffe9cf', '#4a2a16'], ['찜질방', '#fff', '#a3282f'], ['분식', '#fff6d6', '#cf4a12'], ['서점', '#f4f0e2', '#1f4a35'], ['꽃집', '#fff', '#a02c5c'], ['국밥', '#ffe7b0', '#5e1410'], ['안경', '#e6fbff', '#0a5964'], ['호텔', '#ffe2a8', '#2b1a3e']];
function signTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d');
  WORDS.forEach(([w, fg, bg], i) => {
    const X = (i % 8) * 128, Y = (i / 8 | 0) * 512; x.fillStyle = bg; x.fillRect(X, Y, 128, 512); x.strokeStyle = fg; x.lineWidth = 5; x.strokeRect(X + 9, Y + 9, 110, 494);
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; const ch = /^[A-Z0-9]/.test(w) ? [w.slice(0, 2), ...w.slice(2)] : [...w], s = Math.min(92, 440 / ch.length);
    x.font = `900 ${s}px "Noto Sans KR",sans-serif`; const st = 460 / ch.length; ch.forEach((k, j) => x.fillText(k, X + 64, Y + 26 + st * (j + .5) + 4));
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; return t;
}

const join = L => { const o = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = L.flatMap(g => [...g.attributes[k].array]); o.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); } let b = 0; const ix = []; for (const g of L) { for (const i of g.index.array) ix.push(i + b); b += g.attributes.position.count; } o.setIndex(ix); return o; };
// 세움 깃발 네 가지와 정류장 광고 네 가지
function decalTex() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const x = c.getContext('2d'), F = (w, s) => { x.font = `${w} ${s}px "Noto Sans KR",sans-serif`; }; x.textAlign = 'center'; x.textBaseline = 'middle';
  const at = (i, f) => { x.save(); x.translate(i * 256, 0); x.beginPath(); x.rect(0, 0, 256, 512); x.clip(); f(); x.restore(); }, V = (t, y0, y1, s, col) => { x.fillStyle = col; F(900, s); const st = (y1 - y0) / t.length; [...t].forEach((k, i) => { x.save(); x.translate(128, y0 + st * (i + .5)); x.scale(1.9, 1); x.fillText(k, 0, 0); x.restore(); }); }, H = (t, y, s, col, w = 700) => { x.fillStyle = col; F(w, s); const k = Math.min(1.35, 226 / x.measureText(t).width); x.save(); x.translate(128, y); x.scale(k, Math.min(1, k)); x.fillText(t, 0, 0); x.restore(); };
  [['붕어빵', '#c2392b', '#fff4dc', '겨울 한정', '3개 2,000원'], ['커피', '#2a2320', '#f2d9a8', '갓 볶은', '포장 1,000원 할인'], ['국밥', '#e0a52e', '#4a1408', '24시간', '속이 뜨끈'], ['군고구마', '#2f7a50', '#fff6d8', '호호 불어', '한 봉지 4,000원']].forEach(([t, bg, fg, a, b], i) => at(i, () => { x.fillStyle = bg; x.fillRect(0, 0, 256, 512); x.fillStyle = 'rgba(0,0,0,.10)'; for (let k = 0; k < 14; k++) x.fillRect(k * 40 - 10, 0, 14, 512); x.fillStyle = fg; x.fillRect(0, 0, 256, 66); H(a, 35, 34, bg, 900); V(t, 80, 432, Math.min(100, 330 / t.length), fg); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, 444, 256, 68); H(b, 479, 30, fg); }));
  at(4, () => { const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#12264a'); g.addColorStop(.62, '#e0703a'); g.addColorStop(1, '#2a1426'); x.fillStyle = g; x.fillRect(0, 0, 256, 512); x.fillStyle = '#ffe9b0'; x.beginPath(); x.ellipse(128, 300, 62, 34, 0, 0, 7); x.fill(); x.fillStyle = '#1a0f1c'; for (let i = 0; i < 12; i++) { const h = 60 + (i * 53 % 90); x.fillRect(i * 22, 380 - h * .6, 20, 300); } H('새해 점등식', 78, 52, '#fff', 900); H('첨탑 광장에서 만나요', 128, 24, '#ffe2bd'); H('온새벽', 474, 34, '#fff', 900); });
  at(5, () => { x.fillStyle = '#f3e6cf'; x.fillRect(0, 0, 256, 512); x.fillStyle = '#c4331f'; x.beginPath(); x.ellipse(128, 262, 104, 74, 0, 0, 7); x.fill(); x.fillStyle = '#5a1a0c'; x.beginPath(); x.ellipse(128, 246, 90, 48, 0, 0, 7); x.fill(); x.fillStyle = '#e8641e'; x.beginPath(); x.ellipse(128, 248, 82, 41, 0, 0, 7); x.fill(); x.strokeStyle = '#ffd27a'; x.lineWidth = 6; for (let i = 0; i < 7; i++) { x.beginPath(); x.ellipse(98 + i * 10, 246 + (i % 3) * 5, 34, 13, i * .5, 0, 5); x.stroke(); } x.fillStyle = '#fff6e6'; x.beginPath(); x.ellipse(164, 238, 22, 15, 0, 0, 7); x.fill(); x.fillStyle = '#ffab2a'; x.beginPath(); x.ellipse(164, 238, 11, 8, 0, 0, 7); x.fill(); H('달토끼 라면', 74, 56, '#8a1c0e', 900); H('자정엔 이거지', 128, 28, '#5a3a20'); H('새 매운맛 출시', 420, 34, '#8a1c0e', 900); });
  at(6, () => { x.fillStyle = '#0e6a6a'; x.fillRect(0, 0, 256, 512); x.fillStyle = '#e9fbf6'; x.fillRect(22, 150, 212, 250); x.strokeStyle = '#0e6a6a'; x.lineWidth = 7; x.beginPath(); x.moveTo(52, 370); x.lineTo(52, 280); x.lineTo(128, 240); x.lineTo(128, 190); x.lineTo(204, 190); x.stroke(); for (const [a, b] of [[52, 370], [52, 280], [128, 240], [204, 190]]) { x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, 11, 0, 7); x.fill(); x.stroke(); } x.fillStyle = '#d0342a'; x.beginPath(); x.arc(128, 240, 9, 0, 7); x.fill(); H('심야 버스 노선도', 66, 40, '#fff', 900); H('N07 · N19 · N31', 112, 26, '#bff0e4'); H('막차 새벽 4시 10분', 450, 28, '#fff'); });
  at(7, () => { const g = x.createLinearGradient(0, 0, 256, 512); g.addColorStop(0, '#f6d6de'); g.addColorStop(1, '#b9a5e0'); x.fillStyle = g; x.fillRect(0, 0, 256, 512); for (let i = 0; i < 5; i++) { x.save(); x.translate(128, 270); x.rotate(i * 1.257); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(0, -58, 34, 56, 0, 0, 7); x.fill(); x.restore(); } x.fillStyle = '#f2b84a'; x.beginPath(); x.arc(128, 270, 24, 0, 7); x.fill(); H('꽃피는집', 80, 56, '#5a2a5a', 900); H('졸업식 꽃다발 예약', 420, 30, '#5a2a5a'); H('당일 배달', 462, 26, '#7a4a7a'); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export class World {
  constructor(scene, q) {
    this.q = q; this.g = new THREE.Group(); scene.add(this.g); this.mats = []; this.mov = []; this.pk = []; this.broke = new Set(); this.cell = null; this.R = [5, 6, 7][q];
    const M = m => { m.vertexShader = m.vertexShader.replace(/\)discard;/g, ')return;').replace('normalize(cross(dFdx(w),dFdy(w)))', 'vec3(0.,1.,0.)'); { const f = m.fragmentShader, i = f.indexOf('/*E*/'); if (i > 0) m.fragmentShader = f.slice(0, i) + f.slice(i).replace(/([^a-z])fog\(/g, f.includes('w2=cameraPosition') ? '$1hfog(' : '$1kfog('); } Object.assign(m.uniforms, PW); this.mats.push(m); return m; };
    this.sky = skyMesh(); this.sky.renderOrder = 4; M(this.sky.material); scene.add(this.sky);
    const ug = new THREE.BoxGeometry(1, 1, 1); this.bCap = 5200; this.bA = new THREE.InstancedBufferAttribute(new Float32Array(this.bCap * 4), 4); ug.setAttribute('aA', this.bA);
    this.inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; this.g.add(m); return m; };
    this.b = this.inst(ug, M(buildingMat(q)), this.bCap); this.b.renderOrder = 1;
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), M(groundMat())); this.ground.frustumCulled = false; this.ground.renderOrder = 2; this.g.add(this.ground);
    const fm = this.fm = M(flat()), fc = this.fc = M(flat({ car: 1 })); this.sceneRef = scene;
    this.pole = this.inst(merge([[cyl(.07, .11, 8, 6, 0, 4, 0), '#4a4f58'], [box(2.4, .09, .09, 1.15, 8, 0), '#4a4f58'], [box(1, .1, .34, 2.1, 7.93, 0), [3.2, 1.9, .9]]]), fm, 1400);
    this.tank = this.inst(merge([[cyl(1.75, 1.75, 3.4, 14, 0, 3.6, 0), '#6b4a35'], [cyl(.05, 2, 1.2, 14, 0, 5.9, 0), '#3b3d44'], ...[-1, 1].flatMap(a => [-1, 1].map(b => [box(.16, 2, .16, a * 1.1, 1, b * 1.1), '#33363d'])), [cyl(1.8, 1.8, .12, 14, 0, 2.7, 0), '#2f3138'], [cyl(1.8, 1.8, .12, 14, 0, 4.4, 0), '#2f3138']]), fm, 500);
    this.mast = this.inst(merge([[cyl(.06, .28, 1, 5, 0, .5, 0), '#7b8089']]), fm, 400);
    const sg = box(1, 1, 1), sa = this.sA = new THREE.InstancedBufferAttribute(new Float32Array(3400), 1); sg.setAttribute('aI', sa);
    this.sign = this.inst(sg, M(new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, map: { value: signTex() } },
      vertexShader: `attribute float aI;varying vec2 vU;varying vec3 vW,vN;flat varying float vI;void main(){vI=aI;vN=normal;float i=floor(aI);vec2 u=uv;vU=vec2((mod(i,8.)+u.x)/8.,1.-(floor(i/8.)+1.-u.y)/2.);vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: SKY + `uniform sampler2D map;varying vec2 vU;varying vec3 vW,vN;flat varying float vI;void main(){vec3 t=texture2D(map,vU).rgb;float k=fract(vI);float fl=k>.86?step(.12,h21(vec2(floor(uT*14.),k)))*.7+.3:1.;vec3 c=abs(vN.z)>.5?t*1.25*fl*max(.02,pwr(vW.xz)):vec3(.03);gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);}`
    })), 3400);
    this.cop = this.inst(merge([[new THREE.BoxGeometry(1, 1, 1), '#ffffff']]), fm, 3600); this.cop.setColorAt(0, new THREE.Color(1, 1, 1));
    // 전광판
    const ag = new THREE.PlaneGeometry(1, 1), aa = this.aA = new THREE.InstancedBufferAttribute(new Float32Array(160), 1); ag.setAttribute('aI', aa); this.adT = adTex();
    this.ad = this.inst(ag, M(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, map: { value: this.adT }, uAd: this.uAd = { value: -1 } }, vertexShader: `attribute float aI;varying vec2 vU;flat varying float vI;varying vec3 vW;void main(){vU=uv;vI=aI;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: SKY + `uniform sampler2D map;uniform float uAd;varying vec2 vU;flat varying float vI;varying vec3 vW;void main(){float k=floor(vI),s=fract(vI);float tt=uT*.12+s*7.;float a=mod(k+floor(tt),7.),n=mod(a+1.,7.);float f=smoothstep(.90,1.,fract(tt));if(uAd>=0.){a=n=uAd;f=0.;}vec2 g=vec2(112.,112.);float fw=fwidth(vU.x)*g.x;
      vec2 u=(floor(vU*g)+.5)/g;u=mix(u,vU,.55);vec2 A=vec2((mod(a,3.)+clamp(u.x,.004,.996))/3.,1.-(floor(a/3.)+1.-clamp(u.y,.004,.996))/3.),B=vec2((mod(n,3.)+clamp(u.x,.004,.996))/3.,1.-(floor(n/3.)+1.-clamp(u.y,.004,.996))/3.);
      vec3 c=mix(textureLod(map,A,0.).rgb,textureLod(map,B,0.).rgb,step(1.-f,vU.y));vec2 p=abs(fract(vU*g)-.5);c*=mix(1.25-.8*smoothstep(.3,.5,max(p.x,p.y)),1.,smoothstep(.25,.7,fw));c*=.9+.25*smoothstep(.12,.0,abs(fract(vU.y+uT*.13)-.5));
      float e=min(min(vU.x,1.-vU.x),min(vU.y,1.-vU.y));c=mix(vec3(.02),c*1.3*(uAd>=0.?1.:pwr(vW.xz)),step(.018,e));gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);}` })), 160);
    // 가로수
    { // 잎을 한 장씩 붙인 나무
      const p = [], n = [], c = [], rr = rng(3, 3, 3), B = [[0, 4.3, 0, 1.55], [.95, 3.7, .45, 1.05], [-.9, 3.8, -.4, 1.1], [.1, 3.5, -.95, .95], [-.2, 3.6, .95, .95], [.2, 5.2, .1, .95]], v = new THREE.Vector3(), u = new THREE.Vector3(), s = new THREE.Vector3();
      for (let i = 0; i < 1300; i++) { const b = B[i % 6]; v.set(rr() - .5, rr() - .42, rr() - .5).normalize(); const d = b[3] * (.72 + rr() * .34), x = b[0] + v.x * d, y = b[1] + v.y * d * .82, z = b[2] + v.z * d; u.set(rr() - .5, rr() - .5, rr() - .5).cross(v).normalize(); s.crossVectors(u, v).addScaledVector(v, (rr() - .5) * .9).normalize(); const L = .13 + rr() * .11, W = L * .62, sh = (.55 + .45 * (v.y * .5 + .5)) * (.75 + rr() * .5), g = rr(), C = [(.20 + g * .20) * sh, (.33 + g * .12) * sh, (.14 + g * .06) * sh];
        const P0 = [x + u.x * L, y + u.y * L, z + u.z * L], P1 = [x + s.x * W, y + s.y * W, z + s.z * W], P2 = [x - u.x * L, y - u.y * L, z - u.z * L], P3 = [x - s.x * W, y - s.y * W, z - s.z * W]; for (const q of [P0, P1, P2, P0, P2, P3]) { p.push(...q); n.push(v.x, v.y, v.z); c.push(...C); } }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      const br = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), g = new THREE.CylinderGeometry(r1, r0, D.length(), 7).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, D.clone().normalize())); return [g.translate(A.x + D.x / 2, A.y + D.y / 2, A.z + D.z / 2), '#4a3a2c']; };
      const core = B.map(b => [new THREE.IcosahedronGeometry(b[3] * .72, 1).scale(1, .82, 1).translate(b[0], b[1], b[2]), '#1f2f19']), body = merge([br([0, 0, 0], [.06, 2.7, 0], .19, .12), br([.05, 2.4, 0], [.8, 3.7, .4], .09, .05), br([.05, 2.5, 0], [-.8, 3.7, -.3], .09, .05), br([.05, 2.6, 0], [0, 4.4, 0], .1, .05), ...core]);
      const all = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const A = body.attributes[k].array, D = lg.attributes[k].array, F = new Float32Array(A.length + D.length); F.set(A); F.set(D, A.length); all.setAttribute(k, new THREE.BufferAttribute(F, 3)); }
      const tm = M(flat({ side: THREE.DoubleSide })); this.tree = this.inst(all, tm, 500);
      const far = new THREE.BufferGeometry(), nl = 80, bn = body.attributes.position.count; for (const k of ['position', 'normal', 'color']) { const A = body.attributes[k].array, D = lg.attributes[k].array, F = new Float32Array(A.length + nl * 18); F.set(A); for (let i = 0; i < nl; i++) for (let v = 0; v < 6; v++) for (let q = 0; q < 3; q++) { let x = D[(i * 5 * 6 + v) * 3 + q]; if (k === 'position') { let c = 0; for (const u of [0, 1, 2, 5]) c += D[(i * 5 * 6 + u) * 3 + q] / 4; x = c + (x - c) * 3.4; } F[A.length + (i * 6 + v) * 3 + q] = x; } far.setAttribute(k, new THREE.BufferAttribute(F, 3)); } this.tree2 = this.inst(far, tm, 1000); const ico = (r, x, y, z, c, q) => { const g = new THREE.IcosahedronGeometry(r, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const X = a.getX(i), Y = a.getY(i), Z = a.getZ(i), k = .82 + .36 * h1(X * 3.1 + q, Y * 2.7 + Z * 3.3); a.setXYZ(i, x + X * k, y + Y * k * 1.05, z + Z * k); } g.computeVertexNormals(); return [g, c]; }; this.tree3 = this.inst(merge([ico(2.1, 0, 4.4, 0, '#20331a', 1), ico(1.4, .9, 3.2, .6, '#2a3d1f', 4), [cyl(.1, .18, 2.6, 5, 0, 1.3, 0), '#3a2d22']]), fm, 3400); }
    { // 겨울 가로수: 잎이 진 가지에 전구를 감았다
      const L = [], F2 = [], rr = rng(9, 4, 7), v3 = (x, y, z) => new THREE.Vector3(x, y, z), seg = (A, B, a, b, n, M2) => { const D = B.clone().sub(A), g = new THREE.CylinderGeometry(b, a, D.length(), n, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, D.clone().normalize())).translate(A.x + D.x / 2, A.y + D.y / 2, A.z + D.z / 2); M2.push([g, '#51443a']); }, bulbs = [], grow = (A, d, len, rad, lv) => { const B = A.clone().addScaledVector(d, len); seg(A, B, rad, rad * .66, lv < 1 ? 7 : lv < 2 ? 5 : 3, L); if (lv < 2) seg(A, B, rad * 1.2, rad * .9, 4, F2); const nb = lv < 1 ? 0 : Math.max(2, Math.round(len * 5.2)); for (let i = 0; i < nb; i++) { const u = (i + .5) / nb, a = i * 2.4; bulbs.push(A.clone().lerp(B, u).add(v3(Math.cos(a) * rad * 1.5, 0, Math.sin(a) * rad * 1.5))); } if (lv > 3) return; const n = lv < 1 ? 5 : lv < 3 ? 3 : 2; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rr() * 1.4, sp = lv < 1 ? .62 : .72, t = v3(Math.cos(a), 0, Math.sin(a)), q = d.clone().multiplyScalar(1 - sp * .45).addScaledVector(t, sp * (.75 + rr() * .4)).add(v3(0, .28, 0)).normalize(); grow(lv < 1 ? B : A.clone().lerp(B, .62 + rr() * .38), q, len * (lv < 1 ? .56 : .70) * (.85 + rr() * .3), rad * .58, lv + 1); } };
      grow(v3(0, 0, 0), v3(.02, 1, .01).normalize(), 2.3, .13, 0); for (let i = 0; i < 26; i++) { const a = i * .95, y = .5 + i * .07; bulbs.push(v3(Math.cos(a) * .15, y, Math.sin(a) * .15)); }
      const W = [[2.6, 1.55, .62], [2.6, 1.55, .62], [2.3, 1.7, 1.0]], oc = (p, k) => new THREE.OctahedronGeometry(.026 * k, 0).translate(p.x, p.y, p.z); bulbs.forEach((p, i) => { L.push([oc(p, 1), W[i % 3]]); if (i % 3 === 0) F2.push([oc(p, 2.0), W[0]]); }); for (const M2 of [L, F2]) M2.push([new THREE.CylinderGeometry(.62, .62, .06, 12).translate(0, .03, 0), '#2a2420'], [new THREE.TorusGeometry(.66, .05, 5, 16).rotateX(Math.PI / 2).translate(0, .06, 0), '#6a6d72']);
      this.wt = this.inst(merge(L), fm, 160); this.wt2 = this.inst(merge(F2), fm, 900); }
    // 건물 앞면 간판: 학원, 병원, 노래방이 층층이 붙은 서울 거리
    { const fg = box(1, 1, 1), fa = this.fA = new THREE.InstancedBufferAttribute(new Float32Array(4200), 1); fg.setAttribute('aI', fa); this.fb = this.inst(fg, M(new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, map: { value: boardTex() } }, vertexShader: `attribute float aI;varying vec2 vU;varying vec3 vW,vN;flat varying float vI;void main(){vI=aI;vN=normal;float i=floor(aI);vU=vec2((mod(i,4.)+uv.x)/4.,1.-(floor(i/4.)+1.-uv.y)/8.);vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: SKY + `uniform sampler2D map;varying vec2 vU;varying vec3 vW,vN;flat varying float vI;void main(){float k=fract(vI),pw=max(.03,pwr(vW.xz));vec3 t=texture2D(map,vU).rgb;float fl=k>.93?step(.15,h21(vec2(floor(uT*13.),k)))*.7+.3:1.;t*=1.-.42*min(t.r,min(t.g,t.b));vec3 c=vN.z>.5?t*(.55+.75*k)*fl*pw+t*.03:vec3(.035,.037,.042)*(1.+pw);gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);}` })), 4200); }
    // 가로등 빛줄기
    this.cone = this.inst(new THREE.ConeGeometry(3.4, 7.6, 20, 1, true).translate(0, -3.8, 0), M(new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `varying float vY;varying vec3 vW,vN;void main(){vY=uv.y;vN=normal;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: SKY + `varying float vY;varying vec3 vW,vN;void main(){vec3 V=normalize(cameraPosition-vW);float e=pow(abs(dot(normalize(vN),V)),1.6);float d=length(cameraPosition-vW);gl_FragColor=vec4(vec3(1.,.56,.26)*.085*e*clamp(vY*vY,0.,1.)*smoothstep(1.,6.,d)*smoothstep(170.,60.,d)*pwr(vW.xz),1.);}` })), 700);
    // 첨탑 탐조등
    this.beams = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.CylinderGeometry(9, .7, 300, 24, 1, true).translate(0, 150, 0), M(new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `varying float vY;varying vec3 vW,vN;void main(){vY=uv.y;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `varying float vY;varying vec3 vW,vN;void main(){float e=pow(clamp(abs(dot(normalize(vN),normalize(cameraPosition-vW))),0.,1.),2.);gl_FragColor=vec4(vec3(.95,.55,.28)*.11*e*pow(clamp(1.-vY,0.,1.),1.5)*mix(.10,1.,smoothstep(14.,60.,length(cameraPosition-vW))),1.);}` }))); m.position.set(LAND.bx * P + P / 2, LAND.y + 1, LAND.bz * P + P / 2); m.frustumCulled = false; this.g.add(m); return m; });
    // 물건들 (종류마다 인스턴스)
    this.marks = new Marks(this.g, SKY, M, () => flat()); this.rv = new River(this.g, M, SKY, this.marks.l2); this.gone = new Map(); this.kit = {}; this.kt = plates(this, SKY, M); const cap = { ...KCAP, gwang: 3, hall: 1, pavil: 1, corr: 16, spanA: 16, spanT: 16, spanC: 16, container: 90, deck: 100, stall: 60, bench: 90, plamp: 90, wall: 190, hanok: 44, rail: 130, fence: 60, signal: 120, vend: 90, busstop: 40, trash: 140, planter: 140, hydrant: 70, booth: 40, bikes: 50, cat: 50, cable: 90, jar: 80, tank2: 80, plants: 60, laundry: 60, boat: 14, bus: [8, 14, 20][q], train: 8, balc: 260, awn: 160, acunit: 170, meter: 150, spout: 170, banr: 80, duct: 40, dish: 40, vent: 80, solar: 40 };
    const tint = { ...KTINT, banr: ['#c2392b', '#2a6fb0', '#e0a52e', '#2f8a5a'], balc: ['#c9c4b8', '#8f9aa0', '#b08a6a', '#6f7d72'], awn: ['#a8322a', '#2c6b58', '#c9a04a', '#33567a', '#7a3550'], stall: ['#c9402c', '#2f7a68', '#d9a531', '#3c6fa0', '#a8506a'], container: ['#b8452f', '#2f6f8a', '#d9971f', '#4c7a58', '#8d949c'], vend: ['#c2392b', '#2f5f9a', '#e6e2d8'], tank2: ['#d9b23a', '#3c7fb0'], bus: ['#2f6fb0', '#2f8f5a', '#c9402c'], cat: ['#d98a3a', '#e9e4da', '#2b2826', '#8d8a86', '#b98a5a'] };
    for (const k in ALL) { const n = cap[k] || 20, o = this.kit[k] = this.inst(ALL[k](), k === 'bus' || k === 'train' ? fc : fm, n); if (tint[k]) { o.tint = tint[k].map(c => Array.isArray(c) ? new THREE.Color(c[0], c[1], c[2]) : new THREE.Color(c)); o.setColorAt(0, o.tint[0]); } }
    this.cr = new Map(); this.crG = new THREE.Group(); this.g.add(this.crG);
    this.nP = [60, 120, 170][q]; const VC = VEH.map(v => v.c.map(c => new THREE.Color(c))); this.vc = VC; this.park = this.inst(vehGeo(0, 1), fc, this.nP); this.park.userData.skip = 1; this.park.userData.kind = new Uint8Array(this.nP); for (let i = 0; i < this.nP; i++) this.park.setColorAt(i, VC[0][0]);
    { const T = decalTex(), mk = (geo, src, u0, n) => { const m = this.inst(geo, M(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, map: { value: T }, uG: { value: new THREE.Vector2(u0, n) } }, vertexShader: 'uniform vec2 uG;varying vec2 vU;varying vec3 vW,vN;void main(){vec3 o=instanceMatrix[3].xyz;float i=floor(fract(o.x*.371+o.z*.733)*uG.y);vU=vec2((uv.x+i+uG.x)/8.,uv.y);vN=normalize(mat3(instanceMatrix)*normal);vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: SKY + `uniform sampler2D map;uniform vec2 uG;varying vec2 vU;varying vec3 vW,vN;void main(){vec3 t=texture2D(map,vU).rgb;float pw=pwr(vW.xz);vec3 a=uG.x>3.5?vec3(.58*max(pw,.03)):vec3(.10,.12,.17)+pw*vec3(.62,.46,.32);gl_FragColor=vec4(fog(t*a,vW,cameraPosition),1.);}` })), src.instanceMatrix.count); m.instanceMatrix = src.instanceMatrix; (this.dec ||= []).push([m, src]); };
      const wv = (x, y) => .045 * Math.sin(y * 2.3 + x * 3) * (x + .24) * 1.6, bg = []; for (const q of [1, -1]) { const g = new THREE.PlaneGeometry(.53, 2.08, 3, 16).translate(.035, 1.46, 0), p = g.attributes.position; if (q < 0) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); } for (let i = 0; i < p.count; i++) p.setZ(i, wv(p.getX(i), p.getY(i)) + .012 * q); if (q < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } } g.computeVertexNormals(); bg.push(g); } mk(join(bg), this.kit.banr, 0, 4);
      const b1 = new THREE.PlaneGeometry(.90, 1.62).translate(1.75, 1.35, .002), b2 = b1.clone().rotateY(Math.PI).translate(3.5, 0, -.2); mk(join([b1, b2]), this.kit.busstop, 4, 4); }
    const nB = this.nB = cap.bus; this.kit.bus.count = nB; for (let i = 0; i < nB; i++) this.kit.bus.setColorAt(i, this.kit.bus.tint[i % 3]); this.buses = Array.from({ length: nB }, (_, i) => { const r = rng(i, 77, 7); return { ax: r() < .5, st: Math.floor(r() * 9) - 4, dir: r() < .5 ? 1 : -1, lane: 5.8, o: r() * 828, v: 9 + r() * 4 }; }).map(b => { while (!b.ax && b.st === RAIL) b.st++; return b; });
    // 불빛 점들
    this.gl = this.points(9000); this.gm = this.gl.material; M(this.gm);
    // 차
    const nC = this.nC = [90, 170, 240][q]; this.car = this.inst(vehGeo(0, 1), fc, nC); const uk = this.car.userData; uk.kinds = VEH.map((_, i) => [vehGeo(i), vehGeo(i, 1)]); uk.mate = this.park; uk.kind = new Uint8Array(nC);
    this.car.count = nC; this.cars = Array.from({ length: nC }, (_, i) => { const r = rng(i, 5, 5), k = pickVeh(r(), 'w'), V = VEH[k]; uk.kind[i] = k; this.car.setColorAt(i, VC[k][i % V.c.length]); return { ax: r() < .5, st: Math.floor(r() * 9) - 4, dir: r() < .5 ? 1 : -1, lane: r() < .5 ? 2.1 : 5.9, o: r() * 828, v: 11 + r() * 7, x: 0, z: 0, k, d: V.d }; });
    { const M = new Map(); for (const c of [...this.cars, ...this.buses]) { const k = [c.ax, c.st, c.dir, c.lane > 4].join(); if (!M.has(k)) M.set(k, []); M.get(k).push(c); } let i = 0; for (const L of M.values()) { const r = rng(i++, 9, 31), v = (L[0].lane > 4 ? 10.5 : 13) + r() * 3.5, o = r() * 828; L.forEach((c, j) => { c.v = v; c.o = o + (j + r() * .55) * 828 / L.length; }); } } // 같은 차선은 같은 빠르기로, 간격을 두고 달린다
    this.cl = this.points(nC * 4, true); this.cl.material = this.gf = glowMat(true); M(this.gf);
    this.m4 = new THREE.Matrix4(); this.qt = new THREE.Quaternion(); this.vp = new THREE.Vector3(); this.vs = new THREE.Vector3();
  }
  points(n, dyn) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    if (dyn) { g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.aC.setUsage(THREE.DynamicDrawUsage); } g.setDrawRange(0, 0); const p = new THREE.Points(g, dyn ? this.gf || glowMat(true) : this.gm || glowMat()); p.frustumCulled = false; p.renderOrder = 9; this.g.add(p); return p;
  }
  put(mesh, i, x, y, z, sx, sy, sz, ry = 0) { this.m4.compose(this.vp.set(x, y, z), this.qt.setFromAxisAngle(UP, ry), this.vs.set(sx, sy, sz)); mesh.setMatrixAt(i, this.m4); }

  // 부서진 물건을 치운다. 한참 뒤에 다시 세운다
  smash(x, y, z, r) {
    const out = []; for (const t of ['stall', 'banr']) { const m = this.kit[t], a = m.instanceMatrix.array, R = r + (t === 'stall' ? 1.2 : .3); for (let i = 0; i < m.count; i++) { const k = i * 16, X = a[k + 12], Y = a[k + 13], Z = a[k + 14]; if (t === 'stall' && Math.abs(X - 25) < 1 && Math.abs(Z - 123) < 1 || Math.abs(a[k + 5]) < .01 || Math.abs(X - x) > R || Math.abs(Z - z) > R || Math.abs(Y - y) > 3 || Math.hypot(X - x, Z - z) > R) continue;
      const o = { t: performance.now() }; if (t === 'stall') for (const b of boxesIn(X - 1, Z - 1, X + 1, Z + 1)) if (b.kind === 5 && b.y0 === 2.5 && Math.abs((b.x0 + b.x1) / 2 - X) < .2 && Math.abs((b.z0 + b.z1) / 2 - Z) < .2) { o.b = b; o.y0 = b.y0; o.y1 = b.y1; b.y0 = b.y1 = -60; }
      this.gone.set(t + X.toFixed(1) + ',' + Z.toFixed(1), o); out.push({ t, x: X, y: Y, z: Z, ry: Math.atan2(a[k + 8], a[k]), c: m.instanceColor ? [0, 1, 2].map(q => m.instanceColor.array[i * 3 + q]) : null }); for (let q = 0; q < 11; q++) a[k + q] *= .0001; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.needsUpdate = true; } }
    return out;
  }
  // 가까운 간판 하나를 뜯어낸다. 모양과 그림은 떨어지는 쪽에 넘긴다
  pull(x, y, z, r) {
    let b = null, s = 1e9; for (const [m, A] of [[this.fb, this.fA], [this.sign, this.sA]]) { const a = m.instanceMatrix.array; for (let i = 0; i < m.count; i++) { const k = i * 16, X = a[k + 12], Z = a[k + 14]; if (Math.abs(X - x) > r + 3 || Math.abs(Z - z) > r + 3) continue; const h = a[k + 5], w = Math.hypot(a[k], a[k + 2]), Y = a[k + 13]; if (h < .1) continue; const d = Math.hypot(Math.max(0, Math.hypot(X - x, Z - z) - w * .5), Math.max(0, Math.abs(Y - y) - h / 2)); if (d < r && d < s) { s = d; b = [m, A, i, k, X, Y, Z, w, h]; } } }
    if (!b) return null; const [m, A, i, k, X, Y, Z, w, h] = b, a = m.instanceMatrix.array, M = new THREE.Matrix4().fromArray(a, k); this.gone.set('s' + X.toFixed(1) + ',' + Y.toFixed(1) + ',' + Z.toFixed(1), { t: performance.now(), s: 1 }); for (let q = 0; q < 11; q++) a[k + q] *= .0001; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.needsUpdate = true; return { m, I: A.array[i], M, x: X, y: Y, z: Z, w, h };
  }
  bare() { let any = 0; for (const o of this.gone.values()) if (o.s) any = 1; if (any) for (const m of [this.fb, this.sign]) { const a = m.instanceMatrix.array; for (let i = 0; i < m.count; i++) { const k = i * 16; if (this.gone.has('s' + a[k + 12].toFixed(1) + ',' + a[k + 13].toFixed(1) + ',' + a[k + 14].toFixed(1))) for (let q = 0; q < 11; q++) a[k + q] *= .0001; } } }
  rebuild(cx, cz) {
    for (const [k, o] of this.gone) if (performance.now() - o.t > 120000) { if (o.b) { o.b.y0 = o.y0; o.b.y1 = o.y1; } this.gone.delete(k); }
    PROP.length = THIN.length = 0; this.spots = []; const TOUCH = new Set(['bench', 'stall', 'vend', 'busstop', 'trash', 'hydrant', 'booth', 'cat']);
    this.pk = []; this.kt.reset(); const kc = {}, crs = new Set(); let nt3 = 0, nco = 0, npk = 0, nr2 = 0, nw = 0, nw2 = 0, nf = 0, na = 0, nr = 0, nc = 0, nb = 0, np = 0, nt = 0, nm = 0, ns = 0, ng = 0; const R = this.R, gp = this.gl.geometry.attributes.position.array, gc = this.gl.geometry.attributes.aC.array, A = this.bA.array;
    const glow = (x, y, z, r, g, b, s) => { if (ng >= 9000) return; gp.set([x, y, z], ng * 3); gc.set([r, g, b, s], ng * 4); ng++; };
    const cells = []; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (i * i + j * j <= R * R + 2) cells.push([i, j]);
    cells.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2);
    for (const [i, j] of cells) {
      const B = block(cx + i, cz + j), d2 = i * i + j * j;
      for (const o of B.boxes) {
        if (o.kind === 2 || o.kind === 5 || (o.kind === 1 && d2 > 12) || nb >= this.bCap) continue; // 멀리 있는 옥상 소품은 뺀다
        this.put(this.b, nb, (o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2, (o.z0 + o.z1) / 2, o.x1 - o.x0, o.y1 - o.y0, o.z1 - o.z0); A.set([o.seed, o.style, o.kind, o.crown], nb * 4); nb++;
        if (o.kind === 0 && d2 <= 20 && nco < 3590 && !(o.x0 === 0)) { // 옥상 난간벽
          const low = o.style > 3.5 && o.style < 5.5, h = low ? .75 : .55, t = .28, c = CO.setHSL(.08 + (o.seed * 3 % 1) * .06, .08, low ? .42 : .34), W = o.x1 - o.x0, L = o.z1 - o.z0; if (W > 10) for (const [x, z, a, b] of [[(o.x0 + o.x1) / 2, o.z0 + t / 2, W, t], [(o.x0 + o.x1) / 2, o.z1 - t / 2, W, t], [o.x0 + t / 2, (o.z0 + o.z1) / 2, t, L - t * 2], [o.x1 - t / 2, (o.z0 + o.z1) / 2, t, L - t * 2]]) { this.put(this.cop, nco, x, o.y1 + h / 2, z, a, h, b); this.cop.setColorAt(nco++, c); }
          if (d2 <= 5 && o.y0 === 0 && o.style < 5.5) { const r = rng(o.seed * 1e6 | 0, 19), bx = B.bx * P, bz = B.bz * P, K = (t, x, y, z, ry, v = 0) => { const m = this.kit[t], n = kc[t] = (kc[t] || 0); if (n >= m.instanceMatrix.count) return; const gs = this.gone.size && this.gone.has(t + x.toFixed(1) + ',' + z.toFixed(1)) ? .0001 : 1; this.put(m, n, x, y, z, gs, gs, gs, ry); if (m.tint) m.setColorAt(n, m.tint[v % m.tint.length]); kc[t]++; };
            for (const [s, on] of [[0, 1], [1, 1], [2, 1], [3, 1]]) { const L2 = s < 2 ? L : W, at = (a, e) => s === 0 ? [o.x0 - e, o.z0 + a] : s === 1 ? [o.x1 + e, o.z0 + a] : s === 2 ? [o.x0 + a, o.z0 - e] : [o.x0 + a, o.z1 + e], ry = [-Math.PI / 2, Math.PI / 2, Math.PI, 0][s], street = s === 0 ? o.x0 - bx < 14 : s === 1 ? bx + P - o.x1 < 14 : s === 2 ? o.z0 - bz < 14 : bz + P - o.z1 < 14;
              if (low) { const n = Math.max(1, Math.floor(L2 / 3.3 + .5)), cw = L2 / n; if (street) for (let f = 1; f * 3.05 < o.y1 - 2; f++) for (let i = 0; i < n; i++) { const u = r(); if (u < .06) { const [x, z] = at((i + .5) * cw, 0); K('balc', x, f * 3.05, z, ry, r() * 4 | 0); } else if (u < .44) { const [x, z] = at((i + .5) * cw, 0); K('sash', x, f * 3.05 + .1, z, ry, r() * 6 | 0); } } }
              if (street) { const n = Math.max(1, Math.floor(L2 / 5.6 + .5)), cw = L2 / n; for (let i = 0; i < n; i++) if (r() < (low ? .4 : .5)) { const [x, z] = at((i + .5) * cw, 0); K('awn', x, low ? 2.84 : 3.62, z, ry, r() * 5 | 0); } if (d2 <= 2) { const rw = rng(o.seed * 1e6 | 0, 57); for (let i = 0; i <= n; i++) { const u = rw(), [x, z] = at(Math.min(L2 - .5, Math.max(.5, i * cw)), .02); if (u < .30) K('spout', x, 0, z, ry); else if (u < .52) K('meter', x, 0, z, ry); else if (u < .74) K('acunit', x, .02, z, ry); else if (u < .86) { const [X2, Z2] = at(Math.min(L2 - .8, Math.max(.8, i * cw)), .75); K('banr', X2, 0, Z2, ry + Math.PI, rw() * 4 | 0); } } } } }
            if (!low && W > 20 && L > 20 && !B.boxes.some(q => q.kind === 0 && Math.abs(q.y0 - o.y1) < .1)) { K('duct', o.x0 + W * .24, o.y1, o.z0 + L * .3, r() < .5 ? 0 : Math.PI / 2); K('dish', o.x1 - 3.2, o.y1, o.z0 + 3.2, r() * 6); K('vent', o.x0 + 3.4, o.y1, o.z1 - 3.6, 0); K('vent', o.x0 + 5.2, o.y1, o.z1 - 3.6, 0); if (r() < .5) K('solar', o.x0 + W * .7, o.y1, o.z0 + L * .68, 0); } } }
        if (o.kind === 0 && o.y0 === 0 && o.y1 > 44 && na < 160) { // 큰 전광판
          const r = rng(o.seed * 1e6 | 0, 8), bx = B.bx * P, bz = B.bz * P, fs = [[0, o.x0 - bx < 12.1], [1, bx + P - o.x1 < 12.1], [2, o.z0 - bz < 12.1], [3, bz + P - o.z1 < 12.1]].filter(f => f[1]);
          if (fs.length && r() < .30) { const s = fs[r() * fs.length | 0][0], L = s < 2 ? o.z1 - o.z0 : o.x1 - o.x0, w = Math.min(15, L * .62), y = 24 + r() * Math.max(0, o.y1 - 24 - w - 10) * .7 + w / 2, a = L * (.32 + r() * .36), e = .35; if (y + w / 2 < o.y1 - 2) { const X = s === 0 ? o.x0 - e : s === 1 ? o.x1 + e : o.x0 + a, Z = s < 2 ? o.z0 + a : s === 2 ? o.z0 - e : o.z1 + e; this.put(this.ad, na, X, y, Z, w, w, 1, [-Math.PI / 2, Math.PI / 2, Math.PI, 0][s]); this.aA.array[na++] = (r() * 6 | 0) + r() * .98; } }
        }
        if (o.apt !== undefined && d2 <= 20) { const q = KR.apt(o.apt), z = (o.z0 + o.z1) / 2; for (const s of [-1, 1]) this.kt.add(q, s < 0 ? o.x0 - .06 : o.x1 + .06, o.y1 - 9, z, 5.4, 10.8, s * Math.PI / 2, .16); }
        if (o.kind === 0 && o.y0 === 0 && d2 <= 14) { // 간판
          const r = rng(o.seed * 1e6 | 0, 3), bx = B.bx * P, bz = B.bz * P;
          { const rq = rng(o.seed * 1e6 | 0, 41), low = o.style > 3.5, Fh = low ? 3.05 : 3.5, y0 = low ? 4.22 : 5.52, tall = low ? .92 : .86 + rq() * .12; if (d2 <= 8 && o.y1 > 8) for (const [s, on] of [[0, o.x0 - bx < 12.1], [1, bx + P - o.x1 < 12.1], [2, o.z0 - bz < 12.1], [3, bz + P - o.z1 < 12.1]]) if (on) { const L = s < 2 ? o.z1 - o.z0 : o.x1 - o.x0, n = Math.max(1, Math.floor(L / (low ? 5.6 : 5.0))), cw = L / n; for (let q = 0; q < n; q++) { const top = low ? 1 + (rq() * 2.2 | 0) : 2 + (rq() * 3.9 | 0); if (rq() > tall) continue; for (let f = 0; f < top; f++) { const y = y0 + f * Fh; if (y > o.y1 - 1.2 || nf >= 4200) break; if (rq() < .12) continue; const w = Math.min(cw - .3, 3.4 + rq() * 2.2), h = .82 + rq() * .30, a = (q + .5) * cw + (rq() - .5) * (cw - w - .3), e = .14; this.put(this.fb, nf, s === 0 ? o.x0 - e : s === 1 ? o.x1 + e : o.x0 + a, y, s < 2 ? o.z0 + a : s === 2 ? o.z0 - e : o.z1 + e, w, h, .26, [-Math.PI / 2, Math.PI / 2, Math.PI, 0][s]); this.fA.array[nf++] = (rq() * 32 | 0) + rq() * .98; } } } }
          for (const [s, on] of [[0, o.x0 - bx < 12.1], [1, bx + P - o.x1 < 12.1], [2, o.z0 - bz < 12.1], [3, bz + P - o.z1 < 12.1]]) if (on && o.style < 5.5) for (let k = 0; k < (d2 <= 5 ? 6 : 2); k++) {
            if (r() < .30 || ns >= 3400) continue; const w = k < 2 ? 1.2 + r() * .7 : .85 + r() * .45, h = w * 4, y = 5.4 + r() * (k < 2 ? 10 : 6) + h / 2; if (y + h / 2 > o.y1 - 2) continue;
            const L = s < 2 ? o.z1 - o.z0 : o.x1 - o.x0, a = 3 + r() * (L - 6), id = r() * 16, out = w / 2 + .15;
            if (s < 2) this.put(this.sign, ns, s ? o.x1 + out : o.x0 - out, y, o.z0 + a, w, h, .3); else this.put(this.sign, ns, o.x0 + a, y, s === 3 ? o.z1 + out : o.z0 - out, w, h, .3, Math.PI / 2);
            this.sA.array[ns] = id; ns++;
          }
        }
      }
      if (d2 < 9) for (const o of B.boxes) if (o.kind === 0 && o.x1 - o.x0 > 14 && o.z1 - o.z0 > 14) { const c = (o.seed * 5.7) % 1 < .7 ? [1.5, .86, .42] : [.8, 1.15, 1.5]; for (const x of [o.x0 + 1.2, o.x1 - 1.2]) for (const z of [o.z0 + 1.2, o.z1 - 1.2]) glow(x, o.y1 + .5, z, ...c, 1.5); }
      if (d2 < 30) for (const t of B.tanks) if (nt < 500) this.put(this.tank, nt++, t.x, t.y, t.z, 1, 1, 1);
      for (const m of B.masts) if (nm < 400) { this.put(this.mast, nm++, m.x, m.y, m.z, 1, m.h, 1); glow(m.x, m.y + m.h, m.z, 2.4, .16, .08, -3.4); }
      if (B.lamps) for (const l of B.lamps) glow(l[0], l[1] + 2.6, l[2], 1.5, .84, .38, 3.6);
      if (B.type === 7 && d2 > 1) { if (d2 <= 26) for (const q of B.trees) if (nt3 < 3398) this.put(this.tree3, nt3++, q.x, q.y, q.z, q.s, q.s, q.s, q.ry); }
      if (d2 <= 2) { for (const q of B.trees) THIN.push([q.x, q.z, .24 * q.s, (q.y || 0) + 3, q.y || 0]); for (const o of B.items) if (o.t === 'plamp') THIN.push([o.x, o.z, .09, (o.y || 0) + 4, o.y || 0]); }
      if (d2 <= 14 || B.type === 5 || B.type === 8 || B.type === 2) { if (d2 <= 9 && !(B.type === 7 && d2 > 1)) for (const [qi, q] of B.trees.entries()) if (B.type !== 7 && B.type !== 8 && qi % 5 < 2) { const wn = d2 <= 1 && nw < 156; if (wn || nw2 < 896) this.put(wn ? this.wt : this.wt2, wn ? nw++ : nw2++, q.x, q.y ?? -.1, q.z, q.s, q.s, q.s, q.ry); } else if (d2 <= 1 ? nr < 498 : nr2 < 998) this.put(d2 <= 1 ? this.tree : this.tree2, d2 <= 1 ? nr++ : nr2++, q.x, q.y ?? -.1, q.z, q.s, q.s, q.s, q.ry);
        for (const o of B.items) { if (o.t === 'fallen') { crs.add(o); if (!this.cr.has(o)) { const m = new THREE.Mesh(crane(o.v), this.fm); m.position.set(o.x, o.y, o.z); m.rotation.set(0, o.ry, Math.PI / 2 - .10, 'YXZ'); m.frustumCulled = false; this.crG.add(m); this.cr.set(o, m); } continue; } if (o.t === 'crane') { crs.add(o); if (!this.cr.has(o)) { const m = new THREE.Mesh(crane(o.v), this.fm); m.position.set(o.x, 0, o.z); m.frustumCulled = false; this.crG.add(m); this.cr.set(o, m); } for (let q = 0; q < 7; q++) glow(o.x - 44 + q * 8.4, o.v + 1.75, o.z, 1.6, .8, .35, 1.7); continue; }
          if (d2 > 5 && !FAR.has(o.t) && (d2 > 14 || !['deck', 'hanok', 'gate', 'xmas', 'rail'].includes(o.t) && !(o.t === 'wall' && B.type === 8))) continue; const m = this.kit[o.t], n = kc[o.t] = (kc[o.t] || 0); if (n >= m.instanceMatrix.count) continue; const gs = this.gone.size && this.gone.has(o.t + o.x.toFixed(1) + ',' + o.z.toFixed(1)) ? .0001 : o.s; this.put(m, n, o.x, o.y, o.z, gs, gs, gs, o.ry); if (m.tint) m.setColorAt(n, m.tint[o.v % m.tint.length]); kc[o.t]++; if (d2 <= 2 && TOUCH.has(o.t)) this.spots.push(o);
          if (o.t === 'cross') { glow(o.x, o.y + 9.8, o.z, 2.6, .22, .14, 5.5); } else if (o.t === 'aptgate') { const q = KR.gate(o.v); this.kt.add(q, o.x, 5.7, o.z - .68, 6.4, 1.35, Math.PI, 1.1); this.kt.add(q, o.x, 5.7, o.z + .68, 6.4, 1.35, 0, 1.1); } else if (o.t === 'plamp') glow(o.x, o.y + 3.82, o.z, 1.6, 1.0, .5, 3.2); else if (o.t === 'xmas') { glow(o.x, 14.2, o.z, 2.6, 1.9, .7, 7); for (let q = 0; q < 26; q++) { const h = q / 26, a = q * 2.4, R2 = (1 - h) * 4 + .4; glow(o.x + Math.cos(a) * R2, 2 + h * 11, o.z + Math.sin(a) * R2, ...[[1.6, .9, .4], [1.5, .3, .15], [.4, 1.2, .5]][q % 3], 1.3); } } else if (o.t === 'stall') { if (Math.abs(o.x - 25) < 1 && Math.abs(o.z - 123) < 1) glow(o.x + .95, 2.4, o.z, .8, .46, .2, 1.5); else glow(o.x, 2.3, o.z, 1.4, .8, .36, 3.4); } else if (o.t === 'flood') glow(o.x, 6.2, o.z, 1.8, 1.7, 1.5, 6); else if (o.t === 'cable') glow(o.x + .95, 5.5, o.z, 1.0, 1.05, 1.0, 2.6); else if (o.t === 'boat') glow(o.x, 2.5, o.z, 1.2, .8, .4, 5); } }
      const X = (cx + i) * P, Z = (cz + j) * P, rv = road(0, cx + i, cz + j), rh = road(1, cz + j, cx + i);
      if (d2 <= 4) { // 길가: 신호등, 주차된 차, 정류장, 자판기, 화분
        let sbz = null; const r = rng(cx + i, cz + j, 61), rk = rng(cx + i, cz + j, 67), K = (t, x, z, ry, v = 0) => { if (t !== 'signal' && (front(x, z) || t !== 'subent' && sbz && Math.abs(x - sbz[0]) < sbz[2] && Math.abs(z - sbz[1]) < sbz[3])) return; const m = this.kit[t], n = kc[t] = (kc[t] || 0); if (n >= m.instanceMatrix.count) return; if (d2 <= 2) { if (t === 'signal') THIN.push([x, z, .11, 6]); else { const h = hull({ t, x, y: 0, z, ry }); if (h) PROP.push(h); } if (TOUCH.has(t)) this.spots.push({ t, x, y: 0, z, ry }); } this.put(m, n, x, 0, z, 1, 1, 1, ry); if (m.tint) m.setColorAt(n, m.tint[v % m.tint.length]); kc[t]++; };
        if (rv === 1 && rh === 1) for (const [a, b, ry] of [[-9, -9, 0], [9, 9, Math.PI], [9, -9, -Math.PI / 2], [-9, 9, Math.PI / 2]]) K('signal', X + a, Z + b, ry);
        for (const ax of [0, 1]) if ((ax ? rh : rv) === 1) for (const sd of [-1, 1]) { const at = (a, o) => ax ? [X + a, Z + o * sd] : [X + o * sd, Z + a], face = ax ? (sd > 0 ? Math.PI : 0) : (sd > 0 ? -Math.PI / 2 : Math.PI / 2);
          sbz = null; { const u = rk(), u2 = rk(), u3 = rk(), u4 = rk(), kt = this.kt, nb0 = ax ? [cx + i, cz + j + (sd > 0 ? 0 : -1)] : [cx + i + (sd > 0 ? 0 : -1), cz + j], zt = zone(nb0[0], nb0[1]), out = ax ? (sd > 0 ? 0 : Math.PI) : sd * Math.PI / 2;
            // 지하철 입구
            if (u < .15 && !(zt === 'low' && u2 < .5)) { const [x, z] = at(45.6, 10.3); if (!front(x, z)) { K('subent', x, z, ax ? Math.PI / 2 : 0); sbz = ax ? [x, z, 5.4, 1.9] : [x, z, 1.9, 5.4]; const id = cz + j < -12 ? [3, 6, 7][u2 * 3 | 0] : [0, 1, 2, 4, 5][u2 * 5 | 0], q = KR.sub(id), c = ax ? [1, 0] : [0, 1], e = ax ? [0, -1] : [1, 0]; for (const s of [-1, 1]) kt.add(q, x + c[0] * 3.5 + e[0] * 1.55 + c[0] * s * .07, 3.3, z + c[1] * 3.5 + e[1] * 1.55 + c[1] * s * .07, 1.7, .85, ax ? s * Math.PI / 2 : s > 0 ? 0 : Math.PI, .9); kt.add(q, x + c[0] * 3.4, 2.6, z + c[1] * 3.4, 1.0, .46, ax ? Math.PI / 2 : 0, .9); } }
            // 파란 도로 표지판: 교차로로 다가가는 차가 보는 쪽
            if (u3 < .42) { const fw = ax ? sd > 0 : sd < 0, a = fw ? 69.5 : 22.5, [x, z] = at(a, 8.9), ry = ax ? (fw ? -Math.PI / 2 : Math.PI / 2) : (fw ? Math.PI : 0), [px, pz] = at(a, 5.3), n = ax ? [fw ? -1 : 1, 0] : [0, fw ? -1 : 1]; K('gan', x, z, ry); kt.add(KR.way(wayOf(cx + i, cz + j, u4)), px, 6.2, pz, 4.2, 2.1, ry, .34); void n; }
            // 동네 전봇대와 전선
            if (zt === 'low' || zt === 'hanok') for (let q = 0; q < 3; q++) { const [x, z] = at(29 + q * 23, 9.0); K(q < 2 ? 'epole' : 'epole2', x, z, ax ? Math.PI / 2 : 0); }
            // 현수막 게시대
            else if (u4 < .20) { const [x, z] = at(25.5, 10.9); K('banst', x, z, out + Math.PI); const nx = Math.sin(out + Math.PI), nz = Math.cos(out + Math.PI); if (!front(x, z)) for (let q = 0; q < 4; q++) kt.add(KR.ban((u2 * 97 + q * 5 | 0) % 16), x + nx * .06, 1.4 + q * .7, z + nz * .06, 4.6, .60, out + Math.PI, .10); } }
          for (let q = 0; q < 9; q++) if (r() < .34 && npk < this.nP) { let [x, z] = at(19 + q * 6.2, 7.15); const k0 = Math.round(x * 4) + ',' + Math.round(z * 4), sh = this.shv && this.shv.get(k0); if (x < -742 && x > -744 && Math.abs(z + 1334) < 6 || this.broke.has(k0)) continue; const hk = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1, kd = pickVeh(hk, 'p'), D = VEH[kd].d, C0 = this.vc[kd][Math.floor(hk * 977) % this.vc[kd].length]; this.park.userData.kind[npk] = kd; this.park.instanceColor.setXYZ(npk, C0.r + 4, C0.g, C0.b); if (sh) [x, z] = sh; this.pk.push({ t: 'park', kk: k0, i: npk, k: kd, x, z, y0: 0, y1: D[2] - .02, a: ax ? D[1] - .1 : D[0], b: ax ? D[0] : D[1] - .1, vx: 0, vz: 0 }); this.put(this.park, npk++, x, 0, z, .96, 1, .96, (ax ? Math.PI / 2 : 0) + (sd > 0 ? Math.PI : 0)); }
          if (r() < .22) { const [x, z] = at(38 + r() * 14, 10.6); K('busstop', x, z, face); this.kt.add(KR.led(x * 7 + z * 3 & 3), x + Math.sin(face) * .62, 2.42, z + Math.cos(face) * .62, 1.5, .38, face, 1.5); } if (r() < .42) { const [x, z] = at(20 + r() * 50, 11.45); K('vend', x, z, face, r() * 3 | 0); glow(x, 1.3, z, .7, .95, 1.1, 1.6); } for (let q = 0; q < 2; q++) { const [x, z] = at(18 + r() * 56, 9.0); K('planter', x, z, ax ? 0 : Math.PI / 2); } if (r() < .6) { const [x, z] = at(16 + r() * 58, 9.1); K('trash', x, z, 0); } { const e = (a, b) => Math.abs(Math.sin((X + a * 7.3) * 3.17 + (Z + sd * 5.1 + ax * 3.7) * 1.93) * b) % 1, h1 = e(1, 9173.7), h2 = e(2, 7331.3), h3 = e(3, 5179.1), h4 = e(4, 8713.9); if (h1 < .30) { const [x, z] = at(16 + h1 * 180, 8.75); K('hydrant', x, z, face); } if (h2 < .16) { const [x, z] = at(24 + h2 * 280, 11.35); K('booth', x, z, face); glow(x, 2.1, z, 1.0, .85, .55, 1.8); } if (h3 < .22) { const [x, z] = at(22 + h3 * 200, 9.2); K('bikes', x, z, ax ? 0 : Math.PI / 2); } if (h4 < .26) { const [x, z] = at(20 + h4 * 200, 9.75); K('cat', x, z, face + (h4 - .13) * 6, h4 * 1e4 | 0); } } } }
      for (let k = 0; k < 4; k++) for (const sd of [-1, 1]) {
        const a = k * 23; if (k === 0) continue; // 교차로 한가운데는 비운다
        const gw = Math.abs(X + a - 46) < 3 && Z + sd * 8.7 > 615 && Z + sd * 8.7 < 655, /* 광화문 앞길 한가운데는 비운다 */ door = X === -736 && sd < 0 && Z + a === -1334; /* 잠실 타워 엘리베이터 입구 앞은 비운다 */ if (rv && !door) glow(X + sd * 6.6, 7.9, Z + a, 1.5, .84, .38, 4.6); if (rh && !gw) glow(X + a, 7.9, Z + sd * 6.6, 1.5, .84, .38, 4.6);
        if (d2 <= 5) for (const [x, z, o] of [[X + sd * 6.6, Z + a, rv], [X + a, Z + sd * 6.6, rh && !gw]]) if (o && nc < 700 && !(door && z === -1334 && x < -740)) this.put(this.cone, nc++, x, 7.85, z, 1, 1, 1);
        if (d2 <= 6 && (k + (sd > 0 ? 1 : 0)) % 2 && nw2 < 896) { const r = rng(cx + i, cz + j, k * 2 + sd), wn = d2 <= 1 && nw < 156, T = wn ? this.wt : this.wt2, nx = () => wn ? nw++ : Math.min(898, nw2++); if (rv === 1) this.put(T, nx(), X + sd * 10.2, 0, Z + a + 11, 1, .85 + r() * .4, 1, r() * 6); if (rh === 1) this.put(T, nx(), X + a + 11, 0, Z + sd * 10.2, 1, .85 + r() * .4, 1, r() * 6); }
        if (d2 <= 2) { if (rv && !door) THIN.push([X + sd * 8.7, Z + a, .11, 8]); if (rh && !gw) THIN.push([X + a, Z + sd * 8.7, .11, 8]); if ((k + (sd > 0 ? 1 : 0)) % 2) { if (rv === 1) THIN.push([X + sd * 10.2, Z + a + 11, .17, 3]); if (rh === 1) THIN.push([X + a + 11, Z + sd * 10.2, .17, 3]); } }
        if (d2 <= 9 && np < 1398) { if (rv && !door) this.put(this.pole, np++, X + sd * 8.7, 0, Z + a, 1, 1, 1, sd > 0 ? Math.PI : 0); if (rh && !gw) this.put(this.pole, np++, X + a, 0, Z + sd * 8.7, 1, 1, 1, sd > 0 ? Math.PI / 2 : -Math.PI / 2); }
      }
    }
    for (let i = -16; i < 16; i++) for (let j = -16; j < 16; j++) { const a = cx + i, b = cz + j, k = ((a % 32 + 32) % 32 + ((b % 32 + 32) % 32) * 32) * 4; ZD[k] = TYPE[zone(a, b)]; ZD[k + 1] = road(0, a, b) ? 255 : 0; ZD[k + 2] = road(1, b, a) ? 255 : 0; } this.marks.rebuild(cx, cz);
    const up = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, n) * a.itemSize); a.needsUpdate = true; }; for (const [m, n] of [[this.b, nb], [this.pole, np], [this.tank, nt], [this.mast, nm], [this.sign, ns], [this.ad, na], [this.tree, nr], [this.cop, nco], [this.tree2, nr2], [this.tree3, nt3], [this.cone, nc], [this.wt, Math.min(nw, 160)], [this.wt2, Math.min(nw2, 899)], [this.fb, nf]]) { m.count = n; if (m === this.fb) this.bare(); up(m.instanceMatrix, n); }
    for (const k in this.kit) if (k !== 'bus' && k !== 'train') { const m = this.kit[k]; m.count = kc[k] || 0; m.visible = m.count > 0; if (m.count) up(m.instanceMatrix, m.count); if (m.instanceColor) m.instanceColor.needsUpdate = true; } this.park.count = npk; this.park.instanceMatrix.needsUpdate = this.park.instanceColor.needsUpdate = true; ZT.needsUpdate = true; for (const [m, q] of this.dec) { m.count = q.count; m.visible = q.count > 0; }
    for (const [o, m] of this.cr) if (!crs.has(o)) { m.geometry.dispose(); this.crG.remove(m); this.cr.delete(o); }
    if (this.cop.instanceColor) up(this.cop.instanceColor, nco);
    this.kt.done(); up(this.bA, nb); up(this.aA, na); up(this.sA, ns); up(this.fA, nf); const g = this.gl.geometry; up(g.attributes.position, ng); up(g.attributes.aC, ng); g.setDrawRange(0, ng);
  }

  update(t, x, z, H) {
    for (const m of this.mats) m.uniforms.uT.value = t; this.gm.uniforms.uH.value = this.gf.uniforms.uH.value = H;
    const cx = Math.floor(x / P), cz = Math.floor(z / P), key = cx + ',' + cz;
    { // 곧 보일 동네를 미리 조금씩 만들어 둔다. 칸을 넘을 때 안 끊긴다
      if (this.pre !== key) { this.pre = key; const L = this.preL = [], R = this.R + 2; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (i * i + j * j <= R * R + 2) L.push([cx + i, cz + j, i * i + j * j]); L.sort((a, b) => b[2] - a[2]); } const t0 = performance.now(); while (this.preL.length && performance.now() - t0 < .8) { const q = this.preL.pop(); block(q[0], q[1]); } }
     if (key !== this.cell) { this.cell = key; this.rebuild(cx, cz); }
    this.marks.lk.update({ x, z });
    this.rv.update(x); this.ground.position.set(Math.round(x / P) * P, 0, Math.round(z / P) * P);
    this.mov.length = 0; for (const q of this.pk) if (Math.abs(q.x - x) + Math.abs(q.z - z) < 20) this.mov.push(q);
    const gp = this.cl.geometry.attributes.position.array, gc = this.cl.geometry.attributes.aC.array, W = 9 * P; let n = 0;
    const wrap = (v, c) => v - Math.round((v - c) / W) * W, dT = Math.min(.1, Math.max(0, t - (this.ct || t))); this.ct = t;
    const ZN = [this.yield, this.jamR, this.jam2].filter(Boolean), all = this.allC ||= [...this.cars, ...this.buses]; for (const c of all) c.stop = c.jam > t; if (ZN.length || all.some(c => c.stop)) { const lane = {}; for (const c of all) { const al = wrap(c.o + (c.v * t - (c.hd || 0)) * c.dir, c.ax ? x : z), st = wrap(c.st * P, c.ax ? z : x), s = st + (c.ax ? c.lane : -c.lane) * c.dir; c.q = al * c.dir; if (Math.abs(al - (c.ax ? x : z)) > 220 || Math.abs(s - (c.ax ? z : x)) > 90) continue; for (const Y of ZN) { const da = al - (c.ax ? Y.x : Y.z), ds = Math.abs(s - (c.ax ? Y.z : Y.x)); if (ds < (Y.w || 13) && da * c.dir < 0 && Math.abs(da) < Y.r + 6) c.stop = true; } (lane[(c.ax ? 'x' : 'z') + Math.round(s * 2) + (c.dir > 0 ? '+' : '-')] ||= []).push(c); } for (const k in lane) { const L = lane[k].sort((a, b) => b.q - a.q); for (let i = 1; i < L.length; i++) if (L[i - 1].stop && L[i - 1].q - L[i].q < 8.5 + (L[i].d ? L[i].d[1] : 5) * .8) L[i].stop = true; } for (const c of all) if (c.stop) c.hd = (c.hd || 0) + c.v * dT; } // 군대가 지나가면 차들이 멈춰 선다
    for (let i = 0; i < this.nC; i++) {
      const c = this.cars[i], along = wrap(c.o + (c.v * t - (c.hd || 0)) * c.dir, c.ax ? x : z), st = wrap(c.st * P, c.ax ? z : x);
      const s = st + (c.ax ? c.lane : -c.lane) * c.dir, X = c.ax ? along : s, Z = c.ax ? s : along, dx = c.ax ? c.dir : 0, dz = c.ax ? 0 : c.dir; if (!road(c.ax ? 1 : 0, Math.round(st / P), Math.floor(along / P))) { this.put(this.car, i, X, -60, Z, 1, 1, 1); continue; } if (c.gone > t) { this.put(this.car, i, X, -60, Z, 1, 1, 1); continue; }
      this.put(this.car, i, X, 0, Z, 1, 1, 1, Math.atan2(dx, dz)); if (Math.abs(X - x) + Math.abs(Z - z) < 26) this.mov.push({ t: 'car', i, k: c.k, x: X, z: Z, y0: 0, y1: c.d[2] - .02, a: dx ? c.d[1] - .05 : c.d[0], b: dx ? c.d[0] : c.d[1] - .05, vx: dx * c.v, vz: dz * c.v });
      const bk = VEH[c.k].k === 'bike', e = c.d[1] + .06, hy = c.d[2] > 1.7 ? .84 : .74; for (const sd of bk ? [0] : [-.64 * c.d[0], .64 * c.d[0]]) {
        gp.set([X + dx * e - dz * sd, hy, Z + dz * e + dx * sd], n * 3); gc.set([1.5, 1.38, 1.15, 1.55], n * 4); n++;
        gp.set([X - dx * e - dz * sd, hy + .05, Z - dz * e + dx * sd], n * 3); gc.set([1.5, .09, .04, 1.25], n * 4); n++;
      }
    }
    this.buses.forEach((c, i) => { const al = wrap(c.o + (c.v * t - (c.hd || 0)) * c.dir, c.ax ? x : z), st = wrap(c.st * P, c.ax ? z : x), s = st + (c.ax ? c.lane : -c.lane) * c.dir, X = c.ax ? al : s, Z = c.ax ? s : al; if (!road(c.ax ? 1 : 0, Math.round(st / P), Math.floor(al / P))) { this.put(this.kit.bus, i, X, -60, Z, 1, 1, 1); return; } this.put(this.kit.bus, i, X, 0, Z, 1, 1, 1, Math.atan2(c.ax ? c.dir : 0, c.ax ? 0 : c.dir)); if (Math.abs(X - x) + Math.abs(Z - z) < 34) this.mov.push({ t: 'bus', x: X, z: Z, y0: 0, y1: 3.15, a: c.ax ? 5.3 : 1.27, b: c.ax ? 1.27 : 5.3, vx: c.ax ? c.dir * c.v : 0, vz: c.ax ? 0 : c.dir * c.v }); }); this.kit.bus.instanceMatrix.needsUpdate = true;
    { const L = 1100, tr = this.kit.train; tr.count = 8; for (let k = 0; k < 2; k++) { const dir = k ? -1 : 1, z0 = this.hold != null ? this.hold + (k ? 9999 : 0) : ((t * 24 * dir + k * 500 + (k ? 0 : this.tr || 0) - z) % L + L * 1.5) % L - L / 2 + z; for (let i = 0; i < 4; i++) { const X = RAIL * P + (k ? 2.15 : -2.15), Z = z0 - i * 17.5 * dir; const hid = Z > 9 * P + 8 || Z < -19 * P - 8; this.put(tr, k * 4 + i, X, hid ? -60 : 14.45, Z, 1, 1, 1, k ? Math.PI : 0); if (!hid && Math.abs(X - x) < 26 && Math.abs(Z - z) < 40) this.mov.push({ t: 'train', x: X, z: Z, y0: 14.45, y1: 17.8, a: 1.52, b: 8.8, vx: 0, vz: 24 * dir }); } } tr.instanceMatrix.needsUpdate = true; }
    this.beams.forEach((b, i) => { const a = t * .16 + i * 2.094; b.rotation.set(Math.cos(a) * .62, 0, Math.sin(a) * .62); });
    this.car.instanceMatrix.needsUpdate = true; const g = this.cl.geometry; g.attributes.position.needsUpdate = g.attributes.aC.needsUpdate = true; g.setDrawRange(0, n);
  }
}
const h1 = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const ALL = { ...KIT, ...KKIT }, FAR = new Set(['cross', 'aptgate', 'boat', 'spanA', 'spanT', 'spanC', 'gwang', 'hall', 'pavil', 'corr']);
const UP = new THREE.Vector3(0, 1, 0), CO = new THREE.Color();
// 가게 간판 16장 (가로 4:1)
function shopTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d'), L = [['새벽슈퍼', '#1d5c3a', '#ffffff', '24시간'], ['달빛커피', '#2a1c14', '#f4d9a8', 'COFFEE'], ['순자네 분식', '#c8321c', '#fff3d0', '떡볶이'], ['오량서점', '#1e3557', '#f2efe4', '책과 문구'], ['밤참국수', '#f0c84a', '#5a1a0c', '우동'], ['하늘약국', '#ffffff', '#138a52', '약'], ['은하세탁', '#1a7390', '#ffffff', '세탁'], ['골목이발관', '#f2efe6', '#a3202a', '이발'], ['별난치킨', '#e07a10', '#fff', '치킨'], ['미도식당', '#5c1410', '#ffd98a', '국밥'], ['전파사', '#23272e', '#7fe0ff', '수리'], ['꽃피는집', '#f4d6de', '#8a2048', '꽃'], ['옷장수', '#15161a', '#f2f2f2', 'VINTAGE'], ['포차천국', '#a81e14', '#ffffff', '포차'], ['행운복권', '#f7d21e', '#c01818', '복권'], ['동네빵집', '#7a4a24', '#ffe9c4', 'BAKERY']];
  L.forEach(([t, bg, fg, s], i) => { const X = (i % 2) * 512, Y = (i / 2 | 0) * 128; x.save(); x.translate(X, Y); const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, bg); g.addColorStop(1, bg); x.fillStyle = g; x.fillRect(0, 0, 512, 128); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 108, 512, 20); x.strokeStyle = fg; x.globalAlpha = .55; x.lineWidth = 4; x.strokeRect(9, 9, 494, 110); x.globalAlpha = 1; x.fillStyle = fg; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = '900 68px "Noto Sans KR",sans-serif'; const w = Math.min(330, x.measureText(t).width); x.fillText(t, 30, 66, 330); x.font = '700 34px "Noto Sans KR",sans-serif'; x.textAlign = 'right'; x.fillText(s, 486, 68, 512 - w - 76); x.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}

// 층층이 붙는 가로 간판 32장
function boardTex() {
  const c = document.createElement('canvas'); c.width = 1536; c.height = 768; const x = c.getContext('2d'), W = 384, H = 96, L = [['바른치과', '2F', '#f4f8fb', '#1479b8'], ['해법수학', '학원', '#ffd400', '#12306b'], ['별빛 PC방', '24H', '#121a3a', '#6fd8ff'], ['코인노래방', '3F', '#e0148a', '#fff'], ['연세한의원', '', '#f6efe0', '#6a3a1a'], ['영어의숲', '학원', '#0d7a3e', '#fff'], ['달밤당구장', '4F', '#0f3d2a', '#ffe14a'], ['이룸필라테스', '', '#efe4dc', '#8a5a4a'], ['정형외과', '2F', '#ffffff', '#c62020'], ['스터디카페', '24H', '#2a2a2e', '#f2d9a0'], ['태권도', '효자', '#ffffff', '#d01f1f'], ['헤어살롱 숨', '', '#1a1a1c', '#f0f0f0'], ['우리부동산', '', '#1850a8', '#fff'], ['만화방 구름', '3F', '#ffb01a', '#3a1a08'], ['사진관 봄', '', '#fdf6e8', '#3a3a3a'], ['피아노교실', '', '#fff', '#3a2a7a'],
    ['튼튼소아과', '3F', '#ffe9f0', '#d8417a'], ['논술과토론', '학원', '#b01f24', '#fff'], ['네일 하루', '', '#f3d0dc', '#7a2a4a'], ['법무사', '5F', '#e9ecef', '#22303f'], ['맑은안과', '4F', '#0a8fa8', '#fff'], ['헬스클럽', '24H', '#101010', '#ff4b1f'], ['코딩교실', '', '#1b1f4a', '#8dff9a'], ['술빛', 'BAR', '#2a0f1a', '#ff9a5a'], ['양꼬치', '2F', '#c41a12', '#ffe04a'], ['한밤전골', '', '#4a1a10', '#ffcf7a'], ['요가 숲', '', '#e6efe0', '#3f6b3a'], ['미술학원', '색', '#fff', '#e0661a'], ['세무회계', '6F', '#17324f', '#e8eef5'], ['보드게임', '카페', '#5a2a9a', '#ffe14a'], ['회전초밥', '', '#f7f1e6', '#b0231a'], ['막걸리집', '', '#d9c28a', '#3a2410']];
  L.forEach(([t, s, bg, fg], i) => { x.save(); x.translate((i % 4) * W, (i / 4 | 0) * H); x.beginPath(); x.rect(0, 0, W, H); x.clip(); x.fillStyle = bg; x.fillRect(0, 0, W, H); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.20)'); x.fillStyle = g; x.fillRect(0, 0, W, H); if (i % 3 === 0) { x.fillStyle = fg; x.fillRect(0, H - 9, W, 9); } if (i % 5 === 1) { x.fillStyle = fg; x.beginPath(); x.arc(46, 48, 26, 0, 7); x.fill(); x.fillStyle = bg; x.font = '900 34px "Noto Sans KR",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t[0], 46, 50); } x.fillStyle = fg; x.textBaseline = 'middle'; x.textAlign = 'left'; const x0 = i % 5 === 1 ? 86 : 22; x.font = '900 58px "Noto Sans KR",sans-serif'; x.fillText(t, x0, 47, W - x0 - (s ? 86 : 20)); if (s) { x.font = '700 28px "Noto Sans KR",sans-serif'; x.textAlign = 'right'; x.fillText(s, W - 16, 50, 66); } x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 4; x.strokeRect(2, 2, W - 4, H - 4); x.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}

// 전광판 그림 9장: 오량 아케이드 게임들과 가상의 가게
function adTex() {
  const c = document.createElement('canvas'), S = 512; c.width = S * 3; c.height = S * 3; const x = c.getContext('2d'), F = (w, s, f = '"Noto Sans KR",sans-serif') => { x.font = `${w} ${s}px ${f}`; }, C = '"Saira Condensed","Noto Sans KR",sans-serif';
  const pg = (i, bg, fn) => { x.save(); x.translate((i % 3) * S, (i / 3 | 0) * S); x.beginPath(); x.rect(0, 0, S, S); x.clip(); x.fillStyle = bg; x.fillRect(0, 0, S, S); x.textAlign = 'center'; x.textBaseline = 'middle'; fn(); x.restore(); }, T = (t, X, Y, col) => { x.fillStyle = col; const k = Math.min(1, 456 / x.measureText(t).width); x.save(); x.translate(X, Y); x.scale(k, k); x.fillText(t, 0, 0); x.restore(); }, L = (col, w, pts) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); }, O = (X, Y, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
  pg(0, '#0a1020', () => { L('#ff4d6a', 14, [[60, 60], [452, 60], [452, 452], [60, 452], [60, 60]]); L('#ffd23e', 12, [[256, 270], [256, 170]]); O(256, 150, 34, '#ff4d6a'); x.fillStyle = '#2b3c66'; x.fillRect(166, 262, 180, 36); O(330, 252, 13, '#40e0ff'); F(900, 82); T('오량', 256, 350, '#ffd23e'); F(900, 62); T('아케이드', 256, 414, '#40e0ff'); });
  pg(1, '#e8361f', () => { x.fillStyle = '#ffce4a'; x.beginPath(); x.moveTo(0, 512); x.lineTo(512, 220); x.lineTo(512, 512); x.fill(); O(256, 250, 126, '#fff6e2'); x.fillStyle = '#b5230f'; x.beginPath(); x.arc(256, 250, 118, 0, Math.PI); x.fill(); for (let i = 0; i < 5; i++) L('#f7c65a', 11, [[176 + i * 40, 240], [190 + i * 38, 214], [176 + i * 40, 190]]); O(306, 226, 26, '#fff'); O(306, 226, 13, '#ff9b1e'); F(900, 80); T('달토끼', 256, 66, '#fff'); F(900, 88); T('라면', 256, 444, '#7a1408'); });
  pg(2, '#0b0c10', () => { x.strokeStyle = '#ff3129'; x.lineWidth = 34; x.lineCap = 'round'; x.beginPath(); x.moveTo(420, 70); x.bezierCurveTo(200, 40, 90, 130, 200, 210); x.bezierCurveTo(330, 290, 360, 400, 80, 440); x.stroke(); F('italic 800', 108, C); T('SIDEWAYS', 256, 262, '#fff'); });
  pg(3, '#07202c', () => { for (let i = 0; i < 9; i++) { x.strokeStyle = `rgba(64,224,232,${.16 + i * .07})`; x.lineWidth = 9; x.beginPath(); for (let a = 0; a <= 512; a += 16) x.lineTo(a, 250 + i * 32 + Math.sin(a * .02 + i) * 17); x.stroke(); } O(256, 150, 60, '#bff8ff'); F(800, 104, C); T('THE', 256, 292, '#d7fbff'); T('DROWNED', 256, 384, '#d7fbff'); });
  pg(4, '#d9f22a', () => { x.fillStyle = '#10140a'; x.beginPath(); x.moveTo(300, 40); x.lineTo(130, 270); x.lineTo(240, 270); x.lineTo(196, 440); x.lineTo(390, 200); x.lineTo(276, 200); x.closePath(); x.fill(); F(900, 70); T('밤샘 에너지', 256, 470, '#10140a'); });
  pg(5, '#050506', () => { const g = x.createRadialGradient(256, 150, 10, 256, 150, 230); g.addColorStop(0, '#ffe6a6'); g.addColorStop(.25, '#a8721f'); g.addColorStop(1, '#050506'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); L('#1a1712', 8, [[256, 0], [256, 100]]); O(256, 132, 38, '#fff6da'); F(800, 112, C); T('LIGHTS OUT', 256, 350, '#fff'); F(700, 44); T('불이 꺼지면 온다', 256, 440, '#d8a549'); });
  const dawn = () => { const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#16345c'); g.addColorStop(.55, '#6f8fb0'); g.addColorStop(1, '#f3c9a0'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); };
  let day = 4; const six = () => pg(6, '#16345c', () => { dawn(); O(256, 330, 96, '#fff3dc'); x.fillStyle = '#16345c'; x.fillRect(0, 330, 512, 182); x.beginPath(); x.moveTo(238, 336); x.lineTo(250, 120); x.lineTo(262, 120); x.lineTo(274, 336); x.fill(); F(900, 58); T('새해 점등식', 256, 392, '#fff'); F(900, 60, C); T(day ? `자정까지 ${day}일` : '오늘 자정', 256, 456, '#ffd9a8'); F(700, 30); T('온새벽', 256, 56, '#fff'); }); six();
  const face = (msg, sub) => { dawn(); // 서이현: 흰 재킷, 단정한 단발, 옅은 미소
    const P = (f, c) => { x.beginPath(); f(); x.closePath(); x.fillStyle = c; x.fill(); }, G = (a, b, c) => { const g = x.createLinearGradient(...a); b.forEach((q, k) => g.addColorStop(q, c[k])); return g; }, R = (X, Y, r, c0, c1) => { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; }, m = (...a) => x.moveTo(...a), l = (...a) => x.lineTo(...a), q = (...a) => x.quadraticCurveTo(...a), b = (...a) => x.bezierCurveTo(...a), H1 = '#1a1c24', H2 = '#3b3f4e';
    x.fillStyle = R(256, 300, 300, 'rgba(255,226,180,.55)', 'rgba(255,226,180,0)'); x.fillRect(0, 0, 512, 512);
    { const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#3f78b4'); g.addColorStop(1, '#0f2747'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); for (let k = 0; k < 7; k++) { x.fillStyle = 'rgba(255,255,255,.045)'; x.beginPath(); x.moveTo(k * 96 - 90, 512); x.lineTo(k * 96 + 60, 0); x.lineTo(k * 96 + 96, 0); x.lineTo(k * 96 - 54, 512); x.fill(); } x.fillStyle = R(256, 210, 250, 'rgba(255,240,214,.50)', 'rgba(255,240,214,0)'); x.fillRect(0, 0, 512, 512); if (PIC.complete && PIC.naturalWidth) x.drawImage(PIC, -18, -22, 548, 548); x.fillStyle = G([0, 330, 0, 402], [0, 1], ['rgba(10,20,38,0)', 'rgba(10,20,38,.8)']); x.fillRect(0, 330, 512, 70); }
    x.fillStyle = 'rgba(10,20,38,.82)'; x.fillRect(0, 400, 512, 112); F(900, 50); T(msg, 256, 440, '#fff'); F(700, 28); T(sub, 256, 486, '#ffd9a8'); };
  pg(7, '#16345c', () => face('불을 켜 준 분, 고마워요', '온새벽 대표 서이현')); const eight = () => pg(8, '#16345c', () => face('새해에는 모두 안전하게', day ? `점등식까지 ${day}일` : '점등식은 오늘')); eight();
  const t = new THREE.CanvasTexture(c); PIC.onload = () => { eight(); pg(7, '#16345c', P7[t.k7] || P7.thanks); t.needsUpdate = true; }; PIC.src = YH;
  const man = (X, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(X - 120, 372); x.quadraticCurveTo(X - 110, 262, X - 40, 246); x.lineTo(X + 40, 246); x.quadraticCurveTo(X + 110, 262, X + 120, 372); x.fill(); O(X, 176, 72, col); };
  const P7 = { thanks: () => face('불을 켜 준 분, 고마워요', '온새벽 대표 서이현'), plain: () => face('온새벽', '새해에는 모두 안전하게'),
    want: () => { x.fillStyle = '#3a0a0c'; x.fillRect(0, 0, 512, 512); for (let i = -6; i < 16; i++) L('rgba(255,70,50,.10)', 14, [[i * 50, 0], [i * 50 + 200, 512]]); man(256, '#0c0e13'); x.fillStyle = '#c9ff2e'; x.beginPath(); x.moveTo(204, 166); x.lineTo(256, 184); x.lineTo(308, 166); x.lineTo(306, 182); x.lineTo(256, 200); x.lineTo(206, 182); x.fill(); x.fillStyle = '#e2261c'; x.fillRect(0, 0, 512, 74); F(900, 52); T('긴급 수배', 256, 40, '#fff'); x.fillStyle = 'rgba(0,0,0,.7)'; x.fillRect(0, 372, 512, 140); F(900, 74); T('정한결', 256, 420, '#fff'); F(700, 32); T('3년 전 정전 용의자', 256, 480, '#ff9a8a'); },
    truth: () => { x.fillStyle = '#0c0f14'; x.fillRect(0, 0, 512, 512); x.save(); x.translate(256, 236); x.rotate(-.05); x.fillStyle = '#7d786c'; x.fillRect(-190, -196, 380, 400); x.fillStyle = '#2a2d33'; F(900, 34); T('시험 가동 명령서', 0, -152, '#1c1f24'); for (let i = 0; i < 6; i++) { x.fillStyle = '#4a4840'; x.fillRect(-160, -112 + i * 30, i % 3 === 2 ? 210 : 320, 9); } F(900, 30); T('병원 전원: 그냥 진행', 0, 96, '#b01c14'); x.strokeStyle = '#c4231a'; x.lineWidth = 5; x.strokeRect(-130, 122, 260, 62); F(900, 42); T('서이현', 0, 154, '#c4231a'); x.restore(); F(900, 40); T('3년 전, 그날 밤', 256, 480, '#ffd23e'); } };
  t.swap = (k, d) => { if (d !== undefined && d !== day) { day = d; six(); eight(); t.needsUpdate = true; } if (k && t.k7 !== k) { t.k7 = k; pg(7, '#000', P7[k]); t.needsUpdate = true; } }; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
