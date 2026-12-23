// 밤 도시 화면: 하늘, 건물(창 안쪽 방까지), 젖은 도로, 가로등, 간판, 차
import * as THREE from 'three';
import { P, HALF, block, rng, LAND, RAIL } from './city.js';
import { KIT, crane, merge, box, cyl } from './kit.js';

export const SKY = /* glsl */`
uniform float uT;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+17.1));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 haze(vec3 d){ // 도시 불빛이 번진 하늘
  float y=max(d.y,-.12);float s=.5+.5*dot(normalize(d.xz+vec2(1.3e-4,1.7e-4)),vec2(.35,.94));
  vec3 lo=mix(vec3(.030,.052,.088),vec3(.150,.082,.058),s*s),hi=vec3(.0055,.0105,.026);
  return mix(hi,lo,exp(-max(y+.02,0.)*5.2));
}
vec3 fog(vec3 c,vec3 w,vec3 cam){vec3 d=w-cam;float l=length(d);float k=1.-exp(-pow(l*.00245,1.35));vec3 dir=d/max(l,1e-3);
  vec3 f=haze(vec3(dir.x,dir.y*.55+.02,dir.z))+vec3(.055,.030,.014)*exp(-max(w.y,0.)*.045)*.7;return mix(c,f,k);}
`;
const lin = h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };

function skyMesh() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uT: { value: 0 } },
    vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader: SKY + `varying vec3 vD;
    float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*vn(p);p=p*2.03+7.1;w*=.5;}return a;}
    void main(){vec3 d=normalize(vD);vec3 c=haze(d);
      vec3 md=normalize(vec3(-.46,.40,.79));float m=dot(d,md);
      vec3 u=normalize(cross(md,vec3(0,1,0))),v=cross(u,md);vec2 q=vec2(dot(d,u),dot(d,v))/.052;float r=length(q);
      if(d.y>.0){vec2 g=d.xz/(d.y+.35)*42.;vec2 id=floor(g);vec2 o=h22(id);float s=h21(id+3.7);
        c+=vec3(.75,.85,1.)*step(.93,s)*smoothstep(.09,.0,length(fract(g)-o*.7-.15))*(.35+.65*fract(s*91.))*smoothstep(.06,.45,d.y)*(.7+.3*sin(uT*2.+s*300.));}
      float disc=smoothstep(1.,.965,r);float mare=fb(q*1.6+4.)*.65+fb(q*4.)*.35;
      c=mix(c,vec3(.95,.93,.84)*(1.25-.75*smoothstep(.38,.66,mare))*(.65+.35*sqrt(max(0.,1.-r*r))),disc*step(0.,m));
      c+=vec3(.30,.36,.46)*(.10*exp(-max(r-1.,0.)*.55)+.045*exp(-max(r-1.,0.)*.13))*step(0.,m);
      if(d.y>.015){vec2 p=d.xz/(d.y+.12);float n=fb(p*.9+vec2(uT*.006,0.));float cl=smoothstep(.46,.8,n)*smoothstep(.0,.2,d.y);
        vec3 cc=mix(vec3(.075,.052,.048),vec3(.030,.040,.062),smoothstep(.05,.5,d.y))*(1.35-n)+vec3(.14,.16,.19)*pow(max(m,0.),24.);c=mix(c,cc,cl*.8);}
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
  float bx2(vec2 p,vec2 c,vec2 h,vec2 a){vec2 d=abs(p-c)-h;return (1.-smoothstep(-a.x,a.x,d.x))*(1.-smoothstep(-a.y,a.y,d.y));}
  vec3 cityRefl(vec3 R,vec3 w){ // 유리에 비친 건너편 도시: 켜진 창들이 어른거린다
    float k=atan(R.x,R.z)*9.+dot(w.xz,vec2(.021,.017));float y=R.y*26.+w.y*.05;vec2 g=vec2(k*2.6,y*1.7);vec2 id=floor(g),f=fract(g);float sky=smoothstep(3.+6.*h21(vec2(floor(k*.35),3.)),4.+6.*h21(vec2(floor(k*.35),3.)),y);
    float on=step(.80,h21(id+17.))*smoothstep(.5,.15,abs(f.x-.5))*smoothstep(.5,.15,abs(f.y-.5))*(.3+.7*h21(id+3.));vec3 lc=mix(vec3(1.,.66,.36),vec3(.62,.78,1.),step(.75,h21(id+8.)));return mix(vec3(.012,.016,.026)+lc*on*.15,haze(vec3(R.x,abs(R.y)*.7+.02,R.z))*1.5,sky);}
  vec3 lampCol(float h){return h<.5?${lin('#ffc98a')}:h<.78?${lin('#fff0d2')}:h<.93?${lin('#cfe4ff')}:h<.97?${lin('#ff8f6a')}:${lin('#8fd8d0')};}
  void main(){
    vec3 V=normalize(vW-cameraPosition),N=vN;float seed=vA.x,style=vA.y,kind=vA.z,crown=vA.w,dist=length(vW-cameraPosition);
    vec3 moon=normalize(vec3(-.46,.55,.79));float md=max(dot(N,moon),0.);
    float street=exp(-vW.y*.055);
    vec3 amb=vec3(.020,.028,.046)*(1.+.35*N.y)+vec3(.19,.105,.048)*street*(1.-.5*abs(N.y))+vec3(.055,.072,.10)*md;
    vec3 base=mix(vec3(.30,.31,.34),vec3(.42,.34,.29),fract(seed*7.3));base*=.55+.6*fract(seed*3.7);
    bool low=style>3.5&&style<5.5;if(low){float q=fract(seed*9.1);base=q<.3?vec3(.50,.24,.17):q<.55?vec3(.62,.55,.44):q<.75?vec3(.42,.30,.24):q<.9?vec3(.55,.56,.54):vec3(.36,.42,.40);}
    if(kind>2.5&&kind<3.5)base=vec3(.30,.32,.36);if(kind>3.5)base=vec3(.42,.40,.37);
    vec3 col;
    if(kind<.5&&abs(N.y)<.5){
      bool xf=abs(N.x)>.5;float u=xf?vL.z:vL.x,W=xf?vS.z:vS.x,v=vW.y;
      vec2 cs=style<.5?vec2(3.1,3.5):style<1.5?vec2(1.9,3.7):style<2.5?vec2(4.2,3.6):low?vec2(3.3,3.05):vec2(2.5,3.8);
      vec2 fr=style<.5?vec2(.52,.56):style<1.5?vec2(.93,.86):style<2.5?vec2(.985,.50):low?vec2(.50,.44):vec2(.56,.93);
      cs.x=W/max(1.,floor(W/cs.x+.5));
      vec2 g=vec2(u,v)/cs,id=floor(g),f=fract(g);float face=xf?(N.x>0.?1.:2.):(N.z>0.?3.:4.);vec2 sid=id+vec2(seed*917.+face*31.,seed*331.);
      vec2 fw=fwidth(g)+1e-4;vec2 e=(1.-fr)*.5;
      vec2 w2=smoothstep(e-fw,e+fw,f)*(1.-smoothstep(1.-e-fw,1.-e+fw,f));float win=w2.x*w2.y;
      float far=smoothstep(.22,.75,max(fw.x,fw.y));win=mix(win,fr.x*fr.y,far);
      float fl=h21(vec2(id.y,seed*77.+face*.0));float dens=style>.5&&style<2.5?.20+.75*step(.80,fl):.30;dens*=.45+1.0*fract(seed*13.7);if(low)dens=.42;
      vec2 rid=style<.5?sid:vec2(floor(sid.x/2.),sid.y);float hs=h21(rid);float lit=step(hs,dens);
      float bright=(.35+.65*h21(rid+5.3));vec3 lc=lampCol(style>.5&&style<2.5?.45+.45*h21(vec2(id.y,seed*9.)):h21(rid+9.1));
      vec3 R=reflect(V,N);float fre=.05+.95*pow(clamp(1.-abs(dot(V,N)),0.,1.),5.);
      vec3 refl=haze(vec3(R.x,abs(R.y)*.7+.02,R.z))*1.5+vec3(.22,.12,.055)*exp(-vW.y*.05)*(.4+.6*vn(vec2(u*.3,v*.12)));
      refl=mix(refl,cityRefl(R,vW),.75);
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
      else if(style<.5){vec2 fd=(abs(f-.5)-fr*.5)*cs;float aw2=max(fw.x*cs.x,fw.y*cs.y);float ow=max(fd.x,fd.y);wall*=1.+.55*(1.-smoothstep(.10-aw2,.10+aw2,ow))*(1.-win)*(1.-far);float mb=1.-smoothstep(.03-aw2*.5,.03+aw2*.5,abs(f.x-.5)*cs.x);wcol=mix(wcol,amb*.12,mb*(1.-far));wcol*=1.-.4*smoothstep(.12,.0,fr.y*.5*cs.y-(f.y-.5)*cs.y)*(1.-far);wall*=1.-.25*(1.-smoothstep(.02,.04,abs(f.x)*cs.x))*(1.-far);}
      else if(style<2.5){float aw2=fw.x*cs.x;wcol*=1.-.55*(1.-smoothstep(.02,.02+aw2,abs(fract(g.x*.5)-.5)*cs.x*2.-.0))*(1.-far)*step(1.5,style);wall*=1.-.30*(1.-smoothstep(.015,.03,min(f.x,1.-f.x)*cs.x))*(1.-far);}
      else if(style>2.5)wall*=1.+.9*smoothstep(.25,.0,abs(f.x-.0))*(1.-far);
      col=mix(wall,wcol,win);
      if(vW.y<(low?3.7:5.4)&&vL.y<5.5&&(!low||h21(vec2(face,seed*71.))<.6)){ // 1층 가게
        bool fx=(xf&&N.x>0.)||(!xf&&N.z<0.);float nS=max(1.,floor(W/5.6+.5)),sw=W/nS,su=u/sw,si=floor(su),sf=fract(su);float sh=h21(vec2(si+face*13.,seed*51.)),ty=fract(sh*17.3);vec3 sc=lampCol(fract(sh*3.1)*.8);float H=low?2.75:3.5;float on=step(.24,sh);
        float gl=step(.045,sf)*step(sf,.955)*step(.42,vW.y)*step(vW.y,H);col=base*amb*.62*(1.-.3*step(vW.y,.4));vec2 pp=vec2((sf-.5)*sw,vW.y);
        if(gl>.5){
          vec3 rd=vec3(xf?V.z:V.x,V.y,-(xf?V.x*N.x:V.z*N.z));rd.z=max(rd.z,.02);rd=vec3(abs(rd.x)<1e-4?1e-4:rd.x,abs(rd.y)<1e-4?1e-4:rd.y,rd.z);vec3 in_=sc*.42;
          #if ROOMS
          if(on>.5&&dist<120.){vec3 ro=vec3(sf*sw,vW.y,0.),sz=vec3(sw,H+.25,6.);vec3 tt=(step(0.,rd)*sz-ro)/rd;float t=min(min(tt.x,tt.y),tt.z);vec3 q=ro+rd*t;bool flo=tt.y<=t+1e-3&&rd.y<0.,cei=tt.y<=t+1e-3&&rd.y>0.,bk=tt.z<=t+1e-3;vec2 s=bk?q.xy:q.zy;vec3 w;
            vec3 wt=ty<.30?vec3(.78,.80,.82):ty<.55?vec3(.42,.28,.19):ty<.78?vec3(.72,.68,.62):vec3(.55,.24,.17);
            if(flo)w=(ty<.3?vec3(.52):vec3(.30,.20,.13))*(.82+.18*step(.5,fract(q.x*.9+floor(q.z*1.1)*.5)));else if(cei)w=wt*.75;else{w=wt*(.85+.15*step(.03,abs(fract(s.x*.8)-.5)));
              if(ty<.30){vec2 g2=vec2(s.x*4.6,s.y*2.6),gf=fract(g2);float it=h21(floor(g2)+floor(sh*40.));w=mix(vec3(.55),mix(mix(vec3(.75,.22,.14),vec3(.18,.45,.62),step(.33,it)),vec3(.88,.74,.34),step(.72,it))*(.55+.45*gf.y),step(.10,gf.y)*step(gf.y,.55+.35*it)*step(.08,gf.x)*step(gf.x,.92));if(s.y>2.25)w=vec3(.85);}
              else if(ty<.55){if(s.y>1.1&&s.y<2.4){vec2 g2=vec2(s.x*7.,(s.y-1.1)*2.3),gf=fract(g2);w=mix(w,mix(vec3(.7,.5,.2),vec3(.35,.5,.35),h21(floor(g2)))*.9,step(.2,gf.x)*step(gf.x,.75)*step(.06,gf.y)*step(gf.y,.62));w*=.6+.4*step(.05,gf.y);}}
              else if(ty<.78){if(s.y>.9&&s.y<1.95){float gx=s.x*6.;float it=h21(vec2(floor(gx),7.));w=mix(vec3(.2,.17,.15),mix(vec3(.75,.7,.62),mix(vec3(.55,.22,.25),vec3(.22,.32,.48),step(.5,it)),step(.35,it))*(.7+.3*sin(fract(gx)*6.28)),step(.06,fract(gx))*step(1.95-.7-.35*it,s.y));}}
              else {vec2 fc=vec2(fract(s.x*.6)-.5,s.y-1.7);w=mix(w,vec3(.95,.80,.45),bx2(fc,vec2(0.),vec2(.24,.32),vec2(.01)));w*=1.-.5*step(s.y,1.)*step(.02,abs(s.y-1.));}}
            float l=length((q-vec3(sw*.5,H,2.8))*vec3(.6,1.,.7));vec3 rc=sc*w*(1.15/(1.+l*l*.20));if(cei)rc+=sc*1.3*(ty<.3?step(abs(fract(q.x*.5)-.5),.10):0.);
            for(int L=0;L<2;L++){float dz=L==0?3.4:1.9;if(rd.z>0.){float tc=dz/rd.z;vec3 p=ro+rd*tc;if(tc<t){float cn=floor(p.x/1.55),cx=(fract(p.x/1.55)-.5)*1.55;float hh=h21(vec2(cn+float(L)*9.,sh*77.));vec2 c=vec2(cx,p.y);float m=0.;vec3 mc=vec3(.2);
              if(L==0&&(ty<.55)){m=bx2(vec2(p.x-sw*.5,p.y),vec2(0.),vec2(sw*.36,1.0),vec2(.02));mc=ty<.3?vec3(.62,.64,.66):vec3(.30,.18,.11);mc*=.7+.6*step(.93,p.y);float pd=length((c-vec2(.1,1.52))/vec2(.10,.13));if(hh>.5&&p.y>1.){float pm=max(1.-smoothstep(.95,1.05,pd),bx2(c,vec2(.1,1.15),vec2(.19,.24),vec2(.04)));mc=mix(mc,p.y>1.40?vec3(.62,.42,.30):vec3(.20,.24,.30),pm);m=max(m,pm);}}
              else if(ty>=.55&&ty<.78){float md=length((c-vec2(0.,1.62))/vec2(.09,.12));m=hh>.45?max(1.-smoothstep(.95,1.05,md),bx2(c,vec2(0.,1.08),vec2(.20-.07*abs(p.y-1.35),.42),vec2(.03))):0.;mc=p.y>1.5?vec3(.75,.72,.68):mix(vec3(.62,.20,.22),vec3(.16,.22,.34),step(.72,hh))*(.7+.5*p.y*.6);m=max(m,bx2(c,vec2(0.,.4),vec2(.02,.4),vec2(.01))*step(.45,hh));}
              else if(ty>=.30){m=max(bx2(c,vec2(0.,.74),vec2(.42,.03),vec2(.012)),bx2(c,vec2(0.,.37),vec2(.035,.37),vec2(.012)));mc=vec3(.34,.22,.13);float pd=length((c-vec2(.30,1.24))/vec2(.10,.13));if(hh>.4){float pm=max(1.-smoothstep(.95,1.05,pd),bx2(c,vec2(.32,.84),vec2(.18,.27),vec2(.05)));mc=mix(mc,p.y>1.13?vec3(.58,.38,.27):mix(vec3(.45,.20,.18),vec3(.20,.28,.34),step(.7,hh)),pm);m=max(m,pm);}
                float lp=length((c-vec2(0.,2.15))/vec2(.15,.15));float lm=1.-smoothstep(.9,1.05,lp);mc=mix(mc,ty>.78?vec3(3.,.55,.25):vec3(3.2,2.1,1.),lm);m=max(m,max(lm,bx2(c,vec2(0.,2.6),vec2(.008,.35),vec2(.006))));}
              float l2=length((p-vec3(sw*.5,H,2.8))*vec3(.6,1.,.7));rc=mix(rc,mc.r>1.4?mc:sc*mc*(1.5/(1.+l2*l2*.18)),clamp(m,0.,1.));}}}
            in_=mix(rc,in_,smoothstep(70.,120.,dist));}
          #endif
          vec2 am=vec2(fwidth(pp.x),fwidth(pp.y))+.002;float dx=(fract(sh*5.)-.5)*sw*.5;float fr2=0.;for(int i=-1;i<=1;i++)fr2=max(fr2,1.-smoothstep(.028,.028+am.x,abs(pp.x-float(i)*sw*.235)));fr2=max(fr2,1.-smoothstep(.03,.03+am.y,abs(vW.y-(H-.72))));fr2=max(fr2,1.-smoothstep(.05,.05+am.y,abs(vW.y-.47)));
          float dr=bx2(pp,vec2(dx,1.2),vec2(.52,1.2),am);float dfr=dr*(1.-bx2(pp,vec2(dx,1.2),vec2(.44,1.11),am));vec3 op=in_+refl*fre*.6+cityRefl(R,vW)*.05;op=mix(op,vec3(.03,.032,.036)+amb*.10,max(fr2*(1.-dr),dfr));op=mix(op,vec3(.75,.72,.66)*(amb*2.+.05),bx2(pp,vec2(dx+.36,1.1),vec2(.02,.22),am));
          float po=bx2(pp,vec2(-dx*1.3+.3,1.55),vec2(.26,.36),am)*step(.45,fract(sh*7.));op=mix(op,mix(vec3(.75,.16,.10),vec3(.10,.36,.45),step(.5,fract(sh*23.)))*.35*(.6+.4*step(.08,abs(fract(pp.y*7.)-.5))),po);
          float sl=fract(vW.y*9.);vec3 sm=mix(vec3(.42,.44,.46),vec3(.30,.36,.40),step(.5,fract(sh*31.)))*(amb*1.35+.004)*(.62+.38*smoothstep(0.,.35,sl)*smoothstep(1.,.75,sl));float gr=smoothstep(.52,.56,vn(pp*vec2(1.7,2.3)+sh*50.))*smoothstep(.72,.66,vn(pp*vec2(1.7,2.3)+sh*50.))*step(.5,fract(sh*41.))*smoothstep(2.2,1.6,vW.y)*smoothstep(sw*.42,sw*.3,abs(pp.x));sm=mix(sm,mix(vec3(.75,.20,.35),vec3(.15,.60,.62),step(.5,fract(sh*61.)))*amb*1.6,gr*.8);sm*=1.-.6*bx2(pp,vec2(0.,.62),vec2(.14,.035),am);
          col=mix(sm,op,on);}
        float y0=low?2.86:3.68,y1=low?3.62:4.92;if(vW.y>y0&&vW.y<y1&&sf>.03&&sf<.97){ // 간판
          float id=floor(fract(sh*113.)*16.);vec2 st=vec2(fx?1.-sf:sf,(vW.y-y0)/(y1-y0));float asp=(sw*.94)/(y1-y0)/4.;st.x=(st.x-.5)*max(1.,asp)+.5;vec2 tu=vec2((mod(id,2.)+clamp(st.x,.004,.996))/2.,1.-(floor(id/2.)+1.-clamp(st.y,.01,.99))/8.);vec3 tx=textureLod(uS,tu,0.).rgb;float ed=max(step(sf,.036),step(.964,sf));col=mix(tx*(on*.95+.05)*mix(vec3(1.),amb*4.,1.-on),base*amb*.5,ed);col*=1.-.55*smoothstep(.10,.0,(vW.y-y0));}
        if(low&&vW.y>3.62)col=wall;
      }
      float top=vS.y-vL.y;{float aa2=fwidth(top)+.004;if(top<1.25){float un=fract(u/1.6);vec3 pc=base*amb*1.15;if(low&&style<4.5){vec2 bq=vec2(u*4.2+step(1.,mod(v*12.,2.))*.5,v*12.);vec2 bf=abs(fract(bq)-.5);pc*=1.-.35*smoothstep(45.,12.,dist)*max(smoothstep(.42,.48,bf.y),smoothstep(.45,.49,bf.x));}else pc*=1.-.35*(1.-smoothstep(.012,.012+fwidth(u/1.6)*1.5,min(un,1.-un)));
        pc*=.82+.18*vn(vec2(u*.8,v*3.));pc=mix(pc,base*amb*1.9+vec3(.010,.013,.018),1.-smoothstep(.20-aa2,.20+aa2,top));pc*=1.-.5*smoothstep(.16,.0,abs(top-.30));float led=(1.-smoothstep(.02,.02+aa2,abs(top-1.18)));col=mix(pc,col,smoothstep(1.25-aa2,1.25,top));col=mix(col,base*amb*.35,led);}}
      if(crown>.5){vec3 cc=fract(seed*5.1)<.5?vec3(.95,.62,.30):fract(seed*5.1)<.8?vec3(.35,.72,1.):vec3(1.,.28,.22);col+=cc*(1.5*smoothstep(.35,.0,abs(top-1.6))+.20*exp(-max(top-1.6,0.)*.28));}
      col*=mix(.72,1.,smoothstep(0.,2.2,min(u,W-u)));
    }else{
      vec2 q=vL.xz;float ed=min(min(q.x,vS.x-q.x),min(q.y,vS.z-q.y));
      base*=N.y>.5?.72+.3*vn(vW.xz*.7)+.12*vn(vW.xz*6.):.8;
      vec3 a=amb+vec3(.030,.040,.060)*max(N.y,0.);
      col=base*a*1.25;
      if(kind<.5&&low&&N.y>.5)base=mix(base,fract(seed*3.3)<.7?vec3(.10,.30,.18):vec3(.30,.31,.30),.85);if(kind>.5&&kind<1.5&&style>.5)base=vec3(.55,.52,.46);
      if(N.y>.5&&kind>.5&&kind<1.5&&vS.y<2.3){vec2 fp=vL.xz-vS.xz*.5;float n2=floor(max(vS.x,vS.z)/1.7+.3);bool lx=vS.x>vS.z;float cx=lx?fp.x:fp.y,oy=lx?fp.y:fp.x;float ce=(floor(cx/max(vS.x,vS.z)*n2+n2*.5)+.5-n2*.5)*max(vS.x,vS.z)/n2;vec2 q2=vec2(cx-ce,oy);float rr=length(q2),an=atan(q2.y,q2.x);float R0=min(.72,min(vS.x,vS.z)*.4);float fan=smoothstep(R0+.02,R0,rr);col=mix(col*1.15,a*vec3(.05),fan);col=mix(col,a*vec3(.5),fan*step(.35,fract(an*.796+uT*1.5))*smoothstep(R0*.9,R0*.85,rr)*.55);col=mix(col,a*vec3(.75),fan*(1.-smoothstep(.012,.022,abs(fract(rr*9.)-.5)*.11)));col=mix(col,a*vec3(.6),smoothstep(.14,.12,rr));}
      if(N.y>.5&&kind<.5){ // 옥상: 이음매, 물웅덩이, 모서리 조명
        vec2 tl=abs(fract(q/3.2)-.5);col*=1.-.22*smoothstep(.485,.497,max(tl.x,tl.y))*smoothstep(90.,30.,dist);
        vec2 cq=min(q,vS.xz-q)-vec2(1.3);float cl=exp(-dot(cq,cq)*.030),el=exp(-min(cq.x,cq.y)*min(cq.x,cq.y)*.12)*.22;vec3 wl=fract(seed*5.7)<.7?vec3(1.,.60,.30):vec3(.55,.80,1.);col+=base*wl*(cl*.55+el*.5);
        float pd=smoothstep(.56,.66,vn(vW.xz*.16+seed*40.)*.7+vn(vW.xz*.6)*.3);vec3 RR=reflect(V,vec3(0,1,0));float ff=.06+.94*pow(clamp(1.-max(-V.y,0.),0.,1.),4.);col=mix(col,col*.72+haze(RR)*1.5*ff+wl*cl*.35*ff,pd*.8*smoothstep(120.,40.,dist));{vec2 wk=abs(q-vS.xz*vec2(.5,.5));float wp=1.-smoothstep(.72,.78,min(wk.x,wk.y));if(!low&&vS.x>22.&&vS.z>22.)col=mix(col,col*1.35+a*.012,wp*(.7+.3*step(.06,fract((wk.x+wk.y)*1.1))));}
        if(vW.y>170.&&vW.y<180.){float r=length(q-vS.xz*.5);float m=smoothstep(.16,.08,abs(r-9.))+smoothstep(.12,.06,abs(r-9.9))*.6;vec2 hq=abs(q-vS.xz*.5);m+=(step(hq.x,3.2)*step(2.2,hq.x)*step(hq.y,4.)+step(hq.x,2.3)*step(hq.y,.55));col=mix(col,vec3(.42,.20,.07),min(m,1.)*.6);}
        col*=.7+.3*smoothstep(.5,.62,ed);col+=vec3(.050,.066,.092)*(1.-smoothstep(.32,.46,ed));col*=1.-.3*smoothstep(1.6,.5,ed)*step(.46,ed);} // 난간 선: 착지할 모서리가 읽히게
      if(kind>.5&&abs(N.y)<.5){if(kind<1.5){vec2 p=vec2(abs(N.x)>.5?vL.z:vL.x,vL.y),S=vec2(abs(N.x)>.5?vS.z:vS.x,vS.y);vec2 am=vec2(fwidth(p.x),fwidth(p.y))+.003;
        if(vS.y<2.3&&style<.5){float in2=bx2(p,S*.5+vec2(0.,.03),S*.5-vec2(.14,.16),am);float lv=fract(p.y*7.);col=mix(base*a*.95+vec3(.02,.024,.03),base*a*(.30+.75*smoothstep(.1,.8,lv)),in2);col*=1.-.4*(1.-smoothstep(.015,.015+am.x,abs(fract(p.x/1.2)-.5)*1.2));}
        else {vec2 bq=vec2(p.x*3.4+step(1.,mod(p.y*9.,2.))*.5,p.y*9.);vec2 bf=abs(fract(bq)-.5);col*=1.-.30*smoothstep(50.,15.,dist)*max(smoothstep(.42,.48,bf.y),smoothstep(.45,.49,bf.x));col=mix(col,base*a*1.9,1.-smoothstep(.16,.16+am.y,S.y-p.y));col*=1.-.5*smoothstep(.12,.0,abs(S.y-p.y-.24));vec2 vp=p-vec2(S.x-1.,1.75);float vt=bx2(vp,vec2(0.),vec2(.34,.24),am);col=mix(col,a*vec3(.5)*(.4+.6*step(.4,fract(vp.y*14.))),vt);}
        }if(kind<1.5&&(style>.5||vS.y>2.3)&&N.z>.5){vec2 dq=vec2(vL.x-1.4,vL.y);float dr=step(abs(dq.x),.5)*step(dq.y,2.05);col=mix(col,vec3(.02,.05,.055)+vec3(.05,.04,.02)*step(1.5,dq.y),dr);col+=vec3(1.,.62,.30)*(.35*exp(-dot(dq-vec2(0.,2.25),dq-vec2(0.,2.25))*1.6)+2.*step(length((dq-vec2(0.,2.25))*vec2(.6,1.)),.10));}}
      if(kind>3.5){col*=.75+.35*vn(vW.xz*1.3+vW.y);col+=base*vec3(.55,.42,.24)*.28;}
      else if(kind>2.5){if(N.y>.5){vec2 t=abs(fract(q/2.)-.5);col*=.8+.25*smoothstep(.5,.46,max(t.x,t.y));}else{float s=smoothstep(.5,.0,abs(vS.y-vL.y-2.));col+=vec3(.75,1.,.18)*s*.9;}}
    }
    gl_FragColor=vec4(clamp(fog(clamp(col,0.,20.),vW,cameraPosition),0.,20.),1.);}`
});

const ZD = new Uint8Array(32 * 32 * 4), ZT = new THREE.DataTexture(ZD, 32, 32); ZT.minFilter = ZT.magFilter = THREE.NearestFilter; ZT.wrapS = ZT.wrapT = THREE.RepeatWrapping;
const groundMat = () => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uZ: { value: ZT } },
  vertexShader: `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: SKY + `uniform sampler2D uZ;varying vec3 vW;const float P=${P}.;
  float band(float x,float c,float w,float a){return 1.-smoothstep(w-a,w+a,abs(x-c));}
  vec3 lamps(vec2 p,vec2 ax,vec3 V,float gl){ // ax: 도로가 뻗은 방향
    vec2 sd=vec2(ax.y,ax.x);float a=dot(p,ax),s=dot(p,sd);float sc=floor(s/P+.5)*P;vec3 L=vec3(0);vec3 R=vec3(V.x,-V.y,V.z);
    for(int i=0;i<2;i++){float k=(floor(a/23.)+float(i))*23.+(i==0?0.:0.);for(int j=0;j<2;j++){vec2 lp=ax*(k+11.5*0.)+sd*(sc+(j==0?-8.6:8.6));vec2 d=lp-p;
      L+=vec3(1.,.56,.24)*.42*exp(-dot(d,d)*.022);
      vec3 to=normalize(vec3(d.x,8.2,d.y));vec3 q=R-to;float side=dot(q.xz,normalize(vec2(-R.z,R.x)+1e-4));L+=vec3(1.,.60,.28)*gl*1.5*exp(-side*side*260.-q.y*q.y*9.)*step(0.,dot(R,to));}}
    return L;}
  void main(){vec2 p=vW.xz;vec3 V=normalize(vW-cameraPosition);
    float dx=mod(p.x+P*.5,P)-P*.5,dz=mod(p.y+P*.5,P)-P*.5,ax=abs(dx),az=abs(dz);float aa=fwidth(p.x)+fwidth(p.y)+.01;
    bool rx=ax<8.,rz=az<8.;bool road=rx||rz;bool cross_=ax<${HALF}.&&az<${HALF}.;
    float n=vn(p*.35)*.6+vn(p*1.7)*.4;float wet=smoothstep(.42,.66,vn(p*.11)*.6+n*.4);
    vec3 alb=road?vec3(.050)*(.8+.4*n):vec3(.115,.112,.11)*(.8+.35*n);
    if(!road){vec2 t=abs(fract(p/1.2)-.5);alb*=1.-.25*smoothstep(.46,.5,max(t.x,t.y))*(1.-smoothstep(.1,.6,aa));}
    float mk=0.;
    if(road&&!cross_){float s=rx?dx:dz,a=rx?p.y:p.x;float o=rx?az:ax;
      mk=band(abs(s),.22,.09,aa)*.9+band(abs(s),4.,.08,aa)*step(.5,fract(a/7.));mk*=step(17.,o);
      if(o>12.8&&o<16.)mk=smoothstep(.28,.28-aa,abs(fract(s/1.15)-.5));}
    alb=mix(alb,vec3(.42),clamp(mk,0.,1.)*.75);
    float gl=road?mix(.35,1.,wet):.16;
    vec3 L=vec3(.03,.034,.048);if(ax<14.)L+=lamps(p,vec2(0,1),V,gl);if(az<14.)L+=lamps(p,vec2(1,0),V,gl);
    float zt=0.;vec2 lc=vec2(0);if(ax>11.6&&az>11.6){vec2 cell=floor(p/P);zt=floor(texture2D(uZ,(cell+.5)/32.).r*255.+.5);lc=mod(p,P)-P*.5;}
    if(ax>=14.&&az>=14.)L*=zt>.5?.9:.6;
    if(zt>.5&&zt<3.5){vec2 q=abs(lc)-17.;L+=vec3(1.,.62,.32)*.62*exp(-dot(q,q)*.013);} if(zt>1.5&&zt<2.5){L+=vec3(1.,.55,.28)*.34*exp(-pow(abs(abs(lc.x)-17.),2.)*.02);L+=vec3(.9,.7,.4)*.35*exp(-dot(lc,lc)*.006);} if(zt>3.5&&zt<4.5)L+=vec3(1.,.95,.85)*.35;
    float wat=0.;
    if(zt>.5&&zt<1.5){ // 공원: 잔디, 길, 연못, 농구장
      float d=length(lc),pa=min(abs(abs(lc.x)-abs(lc.y))*.707,abs(d-14.6));vec3 gr=mix(vec3(.050,.085,.035),vec3(.085,.125,.045),vn(p*.5))*(.75+.5*vn(p*9.));alb=mix(vec3(.23,.205,.165)*(.85+.3*vn(p*3.)),gr,smoothstep(1.7,2.0,pa));if(d<15.5)alb=mix(alb,vec3(.23,.205,.165),smoothstep(15.5,14.8,d));wat=smoothstep(7.2,7.,d+vn(p*.6)*1.2);alb=mix(alb,vec3(.26,.25,.23),smoothstep(8.4,8.1,d+vn(p*.6)*.6)*(1.-wat));
    } else if(zt<2.5&&zt>1.5){vec2 g=lc/1.6;float a=atan(lc.y,lc.x),d=length(lc);vec2 t=abs(fract(g)-.5);float ck=mod(floor(g.x)+floor(g.y),2.);alb=mix(vec3(.20,.185,.17),vec3(.27,.24,.21),ck)*(1.-.35*smoothstep(.46,.49,max(t.x,t.y)));alb=mix(alb,vec3(.30,.15,.10),smoothstep(.25,.1,abs(d-9.))+smoothstep(.3,.1,abs(d-13.)));gl=.42;}
    else if(zt<3.5&&zt>2.5){alb=vec3(.24,.205,.165)*(.8+.4*vn(p*2.))*(.9+.2*vn(p*14.));vec2 t=abs(fract(lc/vec2(1.7,1.1)+vn(floor(lc))*.2)-.5);if(abs(lc.x)<1.8||abs(lc.y)<1.4)alb=vec3(.26,.255,.245)*(1.-.4*smoothstep(.42,.48,max(t.x,t.y)));}
    else if(zt<4.5&&zt>3.5){alb=vec3(.18,.135,.095)*(.6+.7*vn(p*.8))*(.85+.3*vn(p*5.));gl=.05+.5*smoothstep(.62,.7,vn(p*.23));}
    else if(zt<5.5&&zt>4.5)wat=1.; else if(zt>5.5){alb=vec3(.085,.082,.080)*(.75+.5*n);gl=.22+.4*wet;}
    vec3 c=alb*L*1.6;vec3 R=vec3(V.x,-V.y,V.z);float fre=.03+.97*pow(clamp(1.-max(-V.y,0.),0.,1.),5.);
    vec2 rq=p+R.xz*14.;float w1=vn(vec2(rq.x*.21,rq.y*.21)+n*.5);
    c+=(haze(vec3(R.x,R.y*.6,R.z))+vec3(.40,.24,.12)*smoothstep(.5,.85,w1)+vec3(.05,.20,.24)*smoothstep(.62,.9,vn(rq*.13+31.)))*fre*gl*1.1;
    if(wat>0.){ // 물: 잔물결에 길게 늘어진 불빛
      vec2 rp=vec2(vn(p*.9+vec2(uT*.5,uT*.2)),vn(p*.9+vec2(7.-uT*.3,uT*.45)))-.5;vec3 Rw=normalize(vec3(V.x+rp.x*.12,-V.y,V.z+rp.y*.12));vec2 h=normalize(Rw.xz+1e-4);float k=dot(p,vec2(-h.y,h.x))*.30+rp.x*2.2;float up=clamp(Rw.y,0.,1.);
      vec3 col=haze(vec3(Rw.x,Rw.y*.8,Rw.z))*1.5;float s1=smoothstep(.60,.80,vn(vec2(k,3.)))*(.4+.6*vn(vec2(k*3.,p.x*.4+p.y*.4+uT)));vec3 lc2=mix(vec3(1.,.62,.30),mix(vec3(.30,.75,1.),vec3(1.,.25,.20),step(.8,h21(vec2(floor(k*1.3),2.)))),step(.55,h21(vec2(floor(k*1.3),5.))));
      float f2=.05+.95*pow(clamp(1.-up,0.,1.),4.);c=mix(c,vec3(.004,.010,.016)+(col+lc2*s1*(zt<1.5?.35:.9))*f2,wat);}
    if(road)c+=lamps(p,ax<14.?vec2(0,1):vec2(1,0),V,gl)*.02;
    if(!road&&min(ax,az)<8.25)c+=vec3(.03);
    gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);}`
});

const flat = (extra = {}) => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 } }, vertexColors: true,
  vertexShader: `varying vec3 vC,vN,vW;void main(){vC=color;
  #ifdef USE_INSTANCING_COLOR
  if(color.r>.98&&color.r<1.02&&color.b>.98)vC=instanceColor;
  #endif
  mat4 m=modelMatrix;
  #ifdef USE_INSTANCING
  m=modelMatrix*instanceMatrix;
  #endif
  vN=normalize(mat3(m)*normal);vec4 w=m*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: SKY + `varying vec3 vC,vN,vW;void main(){vec3 moon=normalize(vec3(-.46,.55,.79));float e=step(1.,max(vC.r,max(vC.g,vC.b)));
  vec3 a=vec3(.024,.032,.05)*(1.+.5*vN.y)+vec3(.07,.09,.125)*max(dot(vN,moon),0.)+vec3(.30,.175,.085)*exp(-vW.y*.05)*(.6+.4*vN.y)+vec3(.16,.10,.055)*max(dot(vN,normalize(vec3(sin(vW.z*.27),.5,cos(vW.x*.27)))),0.);
  gl_FragColor=vec4(fog(mix(vC*a,vC,e),vW,cameraPosition),1.);}`, ...extra
});

const glowMat = () => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uH: { value: 800 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute vec4 aC;varying vec3 vC;uniform float uH;uniform float uT;varying float vF;void main(){vec4 w=modelMatrix*vec4(position,1.);vec4 m=viewMatrix*w;float d=length(m.xyz);
  float b=aC.w<0.?step(.5,fract(uT*.5+position.x*.13)):1.;gl_PointSize=max(1.4,abs(aC.w)*uH/max(d,1.));vF=exp(-pow(d*.0021,1.3));vC=aC.rgb*b;gl_Position=projectionMatrix*m;if(d<2.5)gl_Position.z=2.*gl_Position.w;}`,
  fragmentShader: `varying vec3 vC;varying float vF;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*18.)*1.3+pow(max(0.,1.-r),3.)*.22;gl_FragColor=vec4(vC*a*vF,1.);}`
});

// 옆모습을 밀어낸 자동차
export function carGeo(paint, tail = [3.2, .12, .06]) {
  const ex = (pts, w, b) => { const h = new THREE.Shape(); pts.forEach(([z, y], i) => i ? h.lineTo(z, y) : h.moveTo(z, y)); const g = new THREE.ExtrudeGeometry(h, { depth: w - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, steps: 1 }); g.translate(0, 0, -(w - b * 2) / 2); g.rotateY(-Math.PI / 2); return g; };
  const body = ex([[-2.12, .36], [-2.18, .74], [-1.95, .90], [-1.2, .96], [.75, .92], [1.75, .78], [2.12, .62], [2.16, .36]], 1.86, .08), cab = ex([[-1.62, .92], [-.95, 1.36], [.10, 1.38], [.95, .92]], 1.56, .06), roof = ex([[-.98, 1.36], [-.9, 1.42], [.05, 1.43], [.16, 1.38]], 1.44, .03);
  const wh = [], q = a => new THREE.CylinderGeometry(.34, .34, .22, 18).rotateZ(Math.PI / 2).translate(...a); for (const x of [-.84, .84]) for (const z of [-1.32, 1.36]) { wh.push([q([x, .34, z]), '#0b0c0e']); wh.push([new THREE.CylinderGeometry(.19, .19, .24, 10).rotateZ(Math.PI / 2).translate(x, .34, z), '#8b929c']); }
  return merge([[body, paint], [cab, '#0c1118'], [roof, paint], ...wh, ...[-.66, .66].flatMap(x => [[box(.42, .10, .08, x, .68, 2.14), [5, 4.6, 3.8]], [box(.5, .09, .08, x, .80, -2.18), tail]]), [box(1.1, .03, .05, 0, .80, -2.2), tail]]);
}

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

export class World {
  constructor(scene, q) {
    this.q = q; this.g = new THREE.Group(); scene.add(this.g); this.mats = []; this.mov = []; this.pk = []; this.cell = null; this.R = [5, 6, 7][q];
    const M = m => { this.mats.push(m); return m; };
    this.sky = skyMesh(); M(this.sky.material); scene.add(this.sky);
    const ug = new THREE.BoxGeometry(1, 1, 1); this.bCap = 5200; this.bA = new THREE.InstancedBufferAttribute(new Float32Array(this.bCap * 4), 4); ug.setAttribute('aA', this.bA);
    this.inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; this.g.add(m); return m; };
    this.b = this.inst(ug, M(buildingMat(q)), this.bCap);
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), M(groundMat())); this.ground.frustumCulled = false; this.ground.renderOrder = 2; this.g.add(this.ground);
    const fm = this.fm = M(flat()); this.sceneRef = scene;
    this.pole = this.inst(merge([[cyl(.07, .11, 8, 6, 0, 4, 0), '#4a4f58'], [box(2.4, .09, .09, 1.15, 8, 0), '#4a4f58'], [box(1, .1, .34, 2.1, 7.93, 0), [3.2, 1.9, .9]]]), fm, 1400);
    this.tank = this.inst(merge([[cyl(1.75, 1.75, 3.4, 14, 0, 3.6, 0), '#6b4a35'], [cyl(.05, 2, 1.2, 14, 0, 5.9, 0), '#3b3d44'], ...[-1, 1].flatMap(a => [-1, 1].map(b => [box(.16, 2, .16, a * 1.1, 1, b * 1.1), '#33363d'])), [cyl(1.8, 1.8, .12, 14, 0, 2.7, 0), '#2f3138'], [cyl(1.8, 1.8, .12, 14, 0, 4.4, 0), '#2f3138']]), fm, 500);
    this.mast = this.inst(merge([[cyl(.06, .28, 1, 5, 0, .5, 0), '#7b8089']]), fm, 400);
    const sg = box(1, 1, 1), sa = this.sA = new THREE.InstancedBufferAttribute(new Float32Array(1600), 1); sg.setAttribute('aI', sa);
    this.sign = this.inst(sg, M(new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, map: { value: signTex() } },
      vertexShader: `attribute float aI;varying vec2 vU;varying vec3 vW,vN;flat varying float vI;void main(){vI=aI;vN=normal;float i=floor(aI);vec2 u=uv;vU=vec2((mod(i,8.)+u.x)/8.,1.-(floor(i/8.)+1.-u.y)/2.);vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: SKY + `uniform sampler2D map;varying vec2 vU;varying vec3 vW,vN;flat varying float vI;void main(){vec3 t=texture2D(map,vU).rgb;float k=fract(vI);float fl=k>.86?step(.12,h21(vec2(floor(uT*14.),k)))*.7+.3:1.;vec3 c=abs(vN.z)>.5?t*1.25*fl:vec3(.03);gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);}`
    })), 1600);
    this.cop = this.inst(merge([[new THREE.BoxGeometry(1, 1, 1), '#ffffff']]), fm, 3600); this.cop.setColorAt(0, new THREE.Color(1, 1, 1));
    // 전광판
    const ag = new THREE.PlaneGeometry(1, 1), aa = this.aA = new THREE.InstancedBufferAttribute(new Float32Array(160), 1); ag.setAttribute('aI', aa); this.adT = adTex();
    this.ad = this.inst(ag, M(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, map: { value: this.adT } }, vertexShader: `attribute float aI;varying vec2 vU;flat varying float vI;varying vec3 vW;void main(){vU=uv;vI=aI;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: SKY + `uniform sampler2D map;varying vec2 vU;flat varying float vI;varying vec3 vW;void main(){float k=floor(vI),s=fract(vI);float tt=uT*.12+s*7.;float a=mod(k+floor(tt),6.),n=mod(a+1.,6.);float f=smoothstep(.90,1.,fract(tt));vec2 g=vec2(112.,112.);float fw=fwidth(vU.x)*g.x;
      vec2 u=(floor(vU*g)+.5)/g;u=mix(u,vU,.55);vec2 A=vec2((mod(a,3.)+clamp(u.x,.004,.996))/3.,1.-(floor(a/3.)+1.-clamp(u.y,.004,.996))/2.),B=vec2((mod(n,3.)+clamp(u.x,.004,.996))/3.,1.-(floor(n/3.)+1.-clamp(u.y,.004,.996))/2.);
      vec3 c=mix(textureLod(map,A,0.).rgb,textureLod(map,B,0.).rgb,step(1.-f,vU.y));vec2 p=abs(fract(vU*g)-.5);c*=mix(1.25-.8*smoothstep(.3,.5,max(p.x,p.y)),1.,smoothstep(.25,.7,fw));c*=.9+.25*smoothstep(.12,.0,abs(fract(vU.y+uT*.13)-.5));
      float e=min(min(vU.x,1.-vU.x),min(vU.y,1.-vU.y));c=mix(vec3(.02),c*1.3,step(.018,e));gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);}` })), 160);
    // 가로수
    { // 잎을 한 장씩 붙인 나무
      const p = [], n = [], c = [], rr = rng(3, 3, 3), B = [[0, 4.3, 0, 1.55], [.95, 3.7, .45, 1.05], [-.9, 3.8, -.4, 1.1], [.1, 3.5, -.95, .95], [-.2, 3.6, .95, .95], [.2, 5.2, .1, .95]], v = new THREE.Vector3(), u = new THREE.Vector3(), s = new THREE.Vector3();
      for (let i = 0; i < 400; i++) { const b = B[i % 6]; v.set(rr() - .5, rr() - .42, rr() - .5).normalize(); const d = b[3] * (.72 + rr() * .34), x = b[0] + v.x * d, y = b[1] + v.y * d * .82, z = b[2] + v.z * d; u.set(rr() - .5, rr() - .5, rr() - .5).cross(v).normalize(); s.crossVectors(u, v).addScaledVector(v, (rr() - .5) * .9).normalize(); const L = .23 + rr() * .17, W = L * .62, sh = (.55 + .45 * (v.y * .5 + .5)) * (.75 + rr() * .5), g = rr(), C = [(.20 + g * .16) * sh, (.34 + g * .12) * sh, (.12 + g * .05) * sh];
        const P0 = [x + u.x * L, y + u.y * L, z + u.z * L], P1 = [x + s.x * W, y + s.y * W, z + s.z * W], P2 = [x - u.x * L, y - u.y * L, z - u.z * L], P3 = [x - s.x * W, y - s.y * W, z - s.z * W]; for (const q of [P0, P1, P2, P0, P2, P3]) { p.push(...q); n.push(v.x, v.y, v.z); c.push(...C); } }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      const br = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), g = new THREE.CylinderGeometry(r1, r0, D.length(), 7).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, D.clone().normalize())); return [g.translate(A.x + D.x / 2, A.y + D.y / 2, A.z + D.z / 2), '#4a3a2c']; };
      const core = B.map(b => [new THREE.IcosahedronGeometry(b[3] * .72, 1).scale(1, .82, 1).translate(b[0], b[1], b[2]), '#1f3016']), body = merge([br([0, 0, 0], [.06, 2.7, 0], .19, .12), br([.05, 2.4, 0], [.8, 3.7, .4], .09, .05), br([.05, 2.5, 0], [-.8, 3.7, -.3], .09, .05), br([.05, 2.6, 0], [0, 4.4, 0], .1, .05), ...core]);
      const all = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const A = body.attributes[k].array, D = lg.attributes[k].array, F = new Float32Array(A.length + D.length); F.set(A); F.set(D, A.length); all.setAttribute(k, new THREE.BufferAttribute(F, 3)); }
      const tm = M(flat({ side: THREE.DoubleSide })); this.tree = this.inst(all, tm, 500);
      const far = new THREE.BufferGeometry(), nl = 80, bn = body.attributes.position.count; for (const k of ['position', 'normal', 'color']) { const A = body.attributes[k].array, D = lg.attributes[k].array, F = new Float32Array(A.length + nl * 18); F.set(A); for (let i = 0; i < nl; i++) for (let v = 0; v < 6; v++) for (let q = 0; q < 3; q++) { let x = D[(i * 5 * 6 + v) * 3 + q]; if (k === 'position') { let c = 0; for (const u of [0, 1, 2, 5]) c += D[(i * 5 * 6 + u) * 3 + q] / 4; x = c + (x - c) * 2; } F[A.length + (i * 6 + v) * 3 + q] = x; } far.setAttribute(k, new THREE.BufferAttribute(F, 3)); } this.tree2 = this.inst(far, tm, 1000); }
    // 가로등 빛줄기
    this.cone = this.inst(new THREE.ConeGeometry(3.4, 7.6, 20, 1, true).translate(0, -3.8, 0), M(new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `varying float vY;varying vec3 vW,vN;void main(){vY=uv.y;vN=normal;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `varying float vY;varying vec3 vW,vN;void main(){vec3 V=normalize(cameraPosition-vW);float e=pow(abs(dot(normalize(vN),V)),1.6);float d=length(cameraPosition-vW);gl_FragColor=vec4(vec3(1.,.56,.26)*.085*e*clamp(vY*vY,0.,1.)*smoothstep(1.,6.,d)*smoothstep(170.,60.,d),1.);}` })), 700);
    // 첨탑 탐조등
    this.beams = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.CylinderGeometry(9, .7, 300, 24, 1, true).translate(0, 150, 0), M(new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `varying float vY;varying vec3 vW,vN;void main(){vY=uv.y;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `varying float vY;varying vec3 vW,vN;void main(){float e=pow(clamp(abs(dot(normalize(vN),normalize(cameraPosition-vW))),0.,1.),2.);gl_FragColor=vec4(vec3(.95,.55,.28)*.11*e*pow(clamp(1.-vY,0.,1.),1.5),1.);}` }))); m.position.set(LAND.bx * P + P / 2, LAND.y + 1, LAND.bz * P + P / 2); m.frustumCulled = false; this.g.add(m); return m; });
    // 물건들 (종류마다 인스턴스)
    this.kit = {}; const cap = { deck: 80, stall: 60, bench: 90, plamp: 60, wall: 60, hanok: 24, rail: 130, fence: 60, signal: 120, vend: 90, busstop: 40, trash: 140, planter: 140, cable: 90, jar: 80, tank2: 80, plants: 60, laundry: 60, boat: 14, bus: [8, 14, 20][q], train: 8, balc: 260, awn: 160, duct: 40, dish: 40, vent: 80, solar: 40 };
    const tint = { balc: ['#c9c4b8', '#8f9aa0', '#b08a6a', '#6f7d72'], awn: ['#a8322a', '#2c6b58', '#c9a04a', '#33567a', '#7a3550'], stall: ['#c9402c', '#2f7a68', '#d9a531', '#3c6fa0', '#a8506a'], container: ['#b8452f', '#2f6f8a', '#d9971f', '#4c7a58', '#8d949c'], vend: ['#c2392b', '#2f5f9a', '#e6e2d8'], tank2: ['#d9b23a', '#3c7fb0'], bus: ['#2f6fb0', '#2f8f5a', '#c9402c'] };
    for (const k in KIT) { const n = cap[k] || 20, o = this.kit[k] = this.inst(KIT[k](), fm, n); if (tint[k]) { o.tint = tint[k].map(c => new THREE.Color(c)); o.setColorAt(0, o.tint[0]); } }
    this.cr = new Map(); this.crG = new THREE.Group(); this.g.add(this.crG);
    this.nP = [60, 120, 170][q]; this.park = this.inst(carGeo('#ffffff'), fm, this.nP); const PC2 = ['#8d97a5', '#c9ced6', '#23272e', '#5a2226', '#2a4668', '#b98a2c', '#3a4149']; for (let i = 0; i < this.nP; i++) this.park.setColorAt(i, new THREE.Color(PC2[(i * 5) % 7]));
    const nB = this.nB = cap.bus; this.kit.bus.count = nB; for (let i = 0; i < nB; i++) this.kit.bus.setColorAt(i, this.kit.bus.tint[i % 3]); this.buses = Array.from({ length: nB }, (_, i) => { const r = rng(i, 77, 7); return { ax: r() < .5, st: Math.floor(r() * 9) - 4, dir: r() < .5 ? 1 : -1, lane: 5.8, o: r() * 828, v: 9 + r() * 4 }; }).map(b => { while (!b.ax && b.st === RAIL) b.st++; return b; });
    // 불빛 점들
    this.gl = this.points(9000); this.gm = this.gl.material; M(this.gm);
    // 차
    const nC = this.nC = [90, 170, 240][q]; this.car = this.inst(carGeo('#ffffff'), fm, nC); const PC = ['#8d97a5', '#c9ced6', '#23272e', '#5a2226', '#2a4668', '#b98a2c', '#3a4149']; for (let i = 0; i < nC; i++) this.car.setColorAt(i, new THREE.Color(PC[i % 7]));
    this.car.count = nC; this.cars = Array.from({ length: nC }, (_, i) => { const r = rng(i, 5, 5); return { ax: r() < .5, st: Math.floor(r() * 9) - 4, dir: r() < .5 ? 1 : -1, lane: r() < .5 ? 2.1 : 5.9, o: r() * 828, v: 11 + r() * 7, x: 0, z: 0 }; });
    this.cl = this.points(nC * 4, true); this.cl.material = this.gm;
    this.m4 = new THREE.Matrix4(); this.qt = new THREE.Quaternion(); this.vp = new THREE.Vector3(); this.vs = new THREE.Vector3();
  }
  points(n, dyn) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    if (dyn) { g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.aC.setUsage(THREE.DynamicDrawUsage); } g.setDrawRange(0, 0); const p = new THREE.Points(g, this.gm || glowMat()); p.frustumCulled = false; p.renderOrder = 9; this.g.add(p); return p;
  }
  put(mesh, i, x, y, z, sx, sy, sz, ry = 0) { this.m4.compose(this.vp.set(x, y, z), this.qt.setFromAxisAngle(UP, ry), this.vs.set(sx, sy, sz)); mesh.setMatrixAt(i, this.m4); }

  rebuild(cx, cz) {
    this.pk = []; const kc = {}, crs = new Set(); let nco = 0, npk = 0, nr2 = 0, na = 0, nr = 0, nc = 0, nb = 0, np = 0, nt = 0, nm = 0, ns = 0, ng = 0; const R = this.R, gp = this.gl.geometry.attributes.position.array, gc = this.gl.geometry.attributes.aC.array, A = this.bA.array;
    const glow = (x, y, z, r, g, b, s) => { if (ng >= 9000) return; gp.set([x, y, z], ng * 3); gc.set([r, g, b, s], ng * 4); ng++; };
    const cells = []; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (i * i + j * j <= R * R + 2) cells.push([i, j]);
    cells.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2);
    for (const [i, j] of cells) {
      const B = block(cx + i, cz + j), d2 = i * i + j * j;
      for (const o of B.boxes) {
        if (o.kind === 2 || o.kind === 5 || (o.kind === 1 && d2 > 12) || nb >= this.bCap) continue; // 멀리 있는 옥상 소품은 뺀다
        this.put(this.b, nb, (o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2, (o.z0 + o.z1) / 2, o.x1 - o.x0, o.y1 - o.y0, o.z1 - o.z0); A.set([o.seed, o.style, o.kind, o.crown], nb * 4); nb++;
        if (o.kind === 0 && d2 <= 20 && nco < 3590 && !(o.x0 === 0)) { // 옥상 난간벽
          const low = o.style > 3.5, h = low ? .75 : .55, t = .28, c = CO.setHSL(.08 + (o.seed * 3 % 1) * .06, .08, low ? .42 : .34), W = o.x1 - o.x0, L = o.z1 - o.z0; if (W > 10) for (const [x, z, a, b] of [[(o.x0 + o.x1) / 2, o.z0 + t / 2, W, t], [(o.x0 + o.x1) / 2, o.z1 - t / 2, W, t], [o.x0 + t / 2, (o.z0 + o.z1) / 2, t, L - t * 2], [o.x1 - t / 2, (o.z0 + o.z1) / 2, t, L - t * 2]]) { this.put(this.cop, nco, x, o.y1 + h / 2, z, a, h, b); this.cop.setColorAt(nco++, c); }
          if (d2 <= 5 && o.y0 === 0) { const r = rng(o.seed * 1e6 | 0, 19), bx = B.bx * P, bz = B.bz * P, K = (t, x, y, z, ry, v = 0) => { const m = this.kit[t], n = kc[t] = (kc[t] || 0); if (n >= m.instanceMatrix.count) return; this.put(m, n, x, y, z, 1, 1, 1, ry); if (m.tint) m.setColorAt(n, m.tint[v % m.tint.length]); kc[t]++; };
            for (const [s, on] of [[0, 1], [1, 1], [2, 1], [3, 1]]) { const L2 = s < 2 ? L : W, at = (a, e) => s === 0 ? [o.x0 - e, o.z0 + a] : s === 1 ? [o.x1 + e, o.z0 + a] : s === 2 ? [o.x0 + a, o.z0 - e] : [o.x0 + a, o.z1 + e], ry = [-Math.PI / 2, Math.PI / 2, Math.PI, 0][s], street = s === 0 ? o.x0 - bx < 14 : s === 1 ? bx + P - o.x1 < 14 : s === 2 ? o.z0 - bz < 14 : bz + P - o.z1 < 14;
              if (low) { const n = Math.max(1, Math.floor(L2 / 3.3 + .5)), cw = L2 / n; if (street) for (let f = 1; f * 3.05 < o.y1 - 2; f++) for (let i = 0; i < n; i++) if (r() < .30) { const [x, z] = at((i + .5) * cw, 0); K('balc', x, f * 3.05, z, ry, r() * 4 | 0); } }
              if (street) { const n = Math.max(1, Math.floor(L2 / 5.6 + .5)), cw = L2 / n; for (let i = 0; i < n; i++) if (r() < (low ? .4 : .5)) { const [x, z] = at((i + .5) * cw, 0); K('awn', x, low ? 2.84 : 3.62, z, ry, r() * 5 | 0); } } }
            if (!low && W > 20 && L > 20 && !B.boxes.some(q => q.kind === 0 && Math.abs(q.y0 - o.y1) < .1)) { K('duct', o.x0 + W * .24, o.y1, o.z0 + L * .3, r() < .5 ? 0 : Math.PI / 2); K('dish', o.x1 - 3.2, o.y1, o.z0 + 3.2, r() * 6); K('vent', o.x0 + 3.4, o.y1, o.z1 - 3.6, 0); K('vent', o.x0 + 5.2, o.y1, o.z1 - 3.6, 0); if (r() < .5) K('solar', o.x0 + W * .7, o.y1, o.z0 + L * .68, 0); } } }
        if (o.kind === 0 && o.y0 === 0 && o.y1 > 44 && na < 160) { // 큰 전광판
          const r = rng(o.seed * 1e6 | 0, 8), bx = B.bx * P, bz = B.bz * P, fs = [[0, o.x0 - bx < 12.1], [1, bx + P - o.x1 < 12.1], [2, o.z0 - bz < 12.1], [3, bz + P - o.z1 < 12.1]].filter(f => f[1]);
          if (fs.length && r() < .30) { const s = fs[r() * fs.length | 0][0], L = s < 2 ? o.z1 - o.z0 : o.x1 - o.x0, w = Math.min(15, L * .62), y = 24 + r() * Math.max(0, o.y1 - 24 - w - 10) * .7 + w / 2, a = L * (.32 + r() * .36), e = .35; if (y + w / 2 < o.y1 - 2) { const X = s === 0 ? o.x0 - e : s === 1 ? o.x1 + e : o.x0 + a, Z = s < 2 ? o.z0 + a : s === 2 ? o.z0 - e : o.z1 + e; this.put(this.ad, na, X, y, Z, w, w, 1, [-Math.PI / 2, Math.PI / 2, Math.PI, 0][s]); this.aA.array[na++] = (r() * 6 | 0) + r() * .98; } }
        }
        if (o.kind === 0 && o.y0 === 0 && d2 <= 14) { // 간판
          const r = rng(o.seed * 1e6 | 0, 3), bx = B.bx * P, bz = B.bz * P;
          for (const [s, on] of [[0, o.x0 - bx < 12.1], [1, bx + P - o.x1 < 12.1], [2, o.z0 - bz < 12.1], [3, bz + P - o.z1 < 12.1]]) if (on) for (let k = 0; k < 2; k++) {
            if (r() < .42 || ns >= 1600) continue; const w = 1.3 + r() * .9, h = w * 4, y = 5.6 + r() * 11 + h / 2; if (y + h / 2 > o.y1 - 2) continue;
            const L = s < 2 ? o.z1 - o.z0 : o.x1 - o.x0, a = 3 + r() * (L - 6), id = r() * 16, out = w / 2 + .15;
            if (s < 2) this.put(this.sign, ns, s ? o.x1 + out : o.x0 - out, y, o.z0 + a, w, h, .3); else this.put(this.sign, ns, o.x0 + a, y, s === 3 ? o.z1 + out : o.z0 - out, w, h, .3, Math.PI / 2);
            this.sA.array[ns] = id; ns++;
          }
        }
      }
      if (d2 < 9) for (const o of B.boxes) if (o.kind === 0 && o.x1 - o.x0 > 14 && o.z1 - o.z0 > 14) { const c = (o.seed * 5.7) % 1 < .7 ? [1.5, .86, .42] : [.8, 1.15, 1.5]; for (const x of [o.x0 + 1.2, o.x1 - 1.2]) for (const z of [o.z0 + 1.2, o.z1 - 1.2]) glow(x, o.y1 + .5, z, ...c, 1.5); }
      if (d2 < 30) for (const t of B.tanks) if (nt < 500) this.put(this.tank, nt++, t.x, t.y, t.z, 1, 1, 1);
      for (const m of B.masts) if (nm < 400) { this.put(this.mast, nm++, m.x, m.y, m.z, 1, m.h, 1); glow(m.x, m.y + m.h, m.z, 2.4, .16, .08, -3.4); }
      ZD[((((cx + i) % 32 + 32) % 32) + (((cz + j) % 32 + 32) % 32) * 32) * 4] = B.type;
      if (d2 <= 14) { if (d2 <= 9) for (const q of B.trees) if (d2 <= 1 ? nr < 498 : nr2 < 998) this.put(d2 <= 1 ? this.tree : this.tree2, d2 <= 1 ? nr++ : nr2++, q.x, -.1, q.z, q.s, q.s, q.s, q.ry);
        for (const o of B.items) { if (o.t === 'crane') { crs.add(o); if (!this.cr.has(o)) { const m = new THREE.Mesh(crane(o.v), this.fm); m.position.set(o.x, 0, o.z); m.frustumCulled = false; this.crG.add(m); this.cr.set(o, m); } for (let q = 0; q < 7; q++) glow(o.x - 44 + q * 8.4, o.v + 1.75, o.z, 1.6, .8, .35, 1.7); continue; }
          if (d2 > 5 && !['deck', 'boat', 'hanok', 'gate', 'xmas', 'rail'].includes(o.t)) continue; const m = this.kit[o.t], n = kc[o.t] = (kc[o.t] || 0); if (n >= m.instanceMatrix.count) continue; this.put(m, n, o.x, o.y, o.z, o.s, o.s, o.s, o.ry); if (m.tint) m.setColorAt(n, m.tint[o.v % m.tint.length]); kc[o.t]++;
          if (o.t === 'plamp') glow(o.x, 3.82, o.z, 1.6, 1.0, .5, 3.2); else if (o.t === 'xmas') { glow(o.x, 14.2, o.z, 2.6, 1.9, .7, 7); for (let q = 0; q < 26; q++) { const h = q / 26, a = q * 2.4, R2 = (1 - h) * 4 + .4; glow(o.x + Math.cos(a) * R2, 2 + h * 11, o.z + Math.sin(a) * R2, ...[[1.6, .9, .4], [1.5, .3, .15], [.4, 1.2, .5]][q % 3], 1.3); } } else if (o.t === 'stall') glow(o.x, 2.3, o.z, 1.4, .8, .36, 3.4); else if (o.t === 'flood') glow(o.x, 6.2, o.z, 1.8, 1.7, 1.5, 6); else if (o.t === 'cable') glow(o.x + .95, 5.5, o.z, 1.0, 1.05, 1.0, 2.6); else if (o.t === 'boat') glow(o.x, 2.5, o.z, 1.2, .8, .4, 5); } }
      const X = (cx + i) * P, Z = (cz + j) * P;
      if (d2 <= 4) { // 길가: 신호등, 주차된 차, 정류장, 자판기, 화분
        const r = rng(cx + i, cz + j, 61), K = (t, x, z, ry, v = 0) => { const m = this.kit[t], n = kc[t] = (kc[t] || 0); if (n >= m.instanceMatrix.count) return; this.put(m, n, x, 0, z, 1, 1, 1, ry); if (m.tint) m.setColorAt(n, m.tint[v % m.tint.length]); kc[t]++; };
        for (const [a, b, ry] of [[-9, -9, 0], [9, 9, Math.PI], [9, -9, -Math.PI / 2], [-9, 9, Math.PI / 2]]) K('signal', X + a, Z + b, ry);
        for (const ax of [0, 1]) for (const sd of [-1, 1]) { const at = (a, o) => ax ? [X + a, Z + o * sd] : [X + o * sd, Z + a], face = ax ? (sd > 0 ? Math.PI : 0) : (sd > 0 ? -Math.PI / 2 : Math.PI / 2);
          for (let q = 0; q < 9; q++) if (r() < .34 && npk < this.nP) { const [x, z] = at(19 + q * 6.2, 7.15); this.pk.push({ t: 'park', x, z, y0: 0, y1: 1.44, a: ax ? 2.1 : .92, b: ax ? .92 : 2.1, vx: 0, vz: 0 }); this.put(this.park, npk++, x, 0, z, .96, 1, .96, (ax ? Math.PI / 2 : 0) + (sd > 0 ? Math.PI : 0)); }
          if (r() < .22) { const [x, z] = at(38 + r() * 14, 10.6); K('busstop', x, z, face); } if (r() < .42) { const [x, z] = at(20 + r() * 50, 11.45); K('vend', x, z, face, r() * 3 | 0); glow(x, 1.3, z, .7, .95, 1.1, 1.6); } for (let q = 0; q < 2; q++) { const [x, z] = at(18 + r() * 56, 9.0); K('planter', x, z, ax ? 0 : Math.PI / 2); } if (r() < .6) { const [x, z] = at(16 + r() * 58, 9.1); K('trash', x, z, 0); } } }
      for (let k = 0; k < 4; k++) for (const sd of [-1, 1]) {
        const a = k * 23; if (k === 0) continue; // 교차로 한가운데는 비운다
        glow(X + sd * 6.6, 7.9, Z + a, 1.5, .84, .38, 4.6); glow(X + a, 7.9, Z + sd * 6.6, 1.5, .84, .38, 4.6);
        if (d2 <= 5) for (const [x, z] of [[X + sd * 6.6, Z + a], [X + a, Z + sd * 6.6]]) if (nc < 700) this.put(this.cone, nc++, x, 7.85, z, 1, 1, 1);
        if (d2 <= 6 && (k + (sd > 0 ? 1 : 0)) % 2 && nr < 496 && nr2 < 996) { const r = rng(cx + i, cz + j, k * 2 + sd), T = d2 <= 1 ? this.tree : this.tree2, nx = () => d2 <= 1 ? nr++ : nr2++; this.put(T, nx(), X + sd * 10.2, 0, Z + a + 11, 1, .85 + r() * .4, 1, r() * 6); this.put(T, nx(), X + a + 11, 0, Z + sd * 10.2, 1, .85 + r() * .4, 1, r() * 6); }
        if (d2 <= 9 && np < 1398) { this.put(this.pole, np++, X + sd * 8.7, 0, Z + a, 1, 1, 1, sd > 0 ? Math.PI : 0); this.put(this.pole, np++, X + a, 0, Z + sd * 8.7, 1, 1, 1, sd > 0 ? Math.PI / 2 : -Math.PI / 2); }
      }
    }
    const up = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, n) * a.itemSize); a.needsUpdate = true; }; for (const [m, n] of [[this.b, nb], [this.pole, np], [this.tank, nt], [this.mast, nm], [this.sign, ns], [this.ad, na], [this.tree, nr], [this.cop, nco], [this.tree2, nr2], [this.cone, nc]]) { m.count = n; up(m.instanceMatrix, n); }
    for (const k in this.kit) if (k !== 'bus' && k !== 'train') { const m = this.kit[k]; m.count = kc[k] || 0; m.visible = m.count > 0; if (m.count) up(m.instanceMatrix, m.count); if (m.instanceColor) m.instanceColor.needsUpdate = true; } this.park.count = npk; this.park.instanceMatrix.needsUpdate = true; ZT.needsUpdate = true;
    for (const [o, m] of this.cr) if (!crs.has(o)) { m.geometry.dispose(); this.crG.remove(m); this.cr.delete(o); }
    if (this.cop.instanceColor) up(this.cop.instanceColor, nco);
    up(this.bA, nb); up(this.aA, na); up(this.sA, ns); const g = this.gl.geometry; up(g.attributes.position, ng); up(g.attributes.aC, ng); g.setDrawRange(0, ng);
  }

  update(t, x, z, H) {
    for (const m of this.mats) m.uniforms.uT.value = t; this.gm.uniforms.uH.value = H;
    const cx = Math.floor(x / P), cz = Math.floor(z / P), key = cx + ',' + cz; if (key !== this.cell) { this.cell = key; this.rebuild(cx, cz); }
    this.ground.position.set(Math.round(x / P) * P, 0, Math.round(z / P) * P);
    this.mov.length = 0; for (const q of this.pk) if (Math.abs(q.x - x) + Math.abs(q.z - z) < 20) this.mov.push(q);
    const gp = this.cl.geometry.attributes.position.array, gc = this.cl.geometry.attributes.aC.array, W = 9 * P; let n = 0;
    const wrap = (v, c) => v - Math.round((v - c) / W) * W;
    for (let i = 0; i < this.nC; i++) {
      const c = this.cars[i], along = wrap(c.o + c.v * c.dir * t, c.ax ? x : z), st = wrap(c.st * P, c.ax ? z : x);
      const s = st + (c.ax ? c.lane : -c.lane) * c.dir, X = c.ax ? along : s, Z = c.ax ? s : along, dx = c.ax ? c.dir : 0, dz = c.ax ? 0 : c.dir;
      this.put(this.car, i, X, 0, Z, 1, 1, 1, Math.atan2(dx, dz)); if (Math.abs(X - x) + Math.abs(Z - z) < 26) this.mov.push({ t: 'car', x: X, z: Z, y0: 0, y1: 1.44, a: dx ? 2.2 : .95, b: dx ? .95 : 2.2, vx: dx * c.v, vz: dz * c.v });
      for (const sd of [-.62, .62]) {
        gp.set([X + dx * 2.35 - dz * sd, .74, Z + dz * 2.35 + dx * sd], n * 3); gc.set([1.7, 1.55, 1.25, 2.6], n * 4); n++;
        gp.set([X - dx * 2.35 - dz * sd, .78, Z - dz * 2.35 + dx * sd], n * 3); gc.set([1.6, .09, .04, 2], n * 4); n++;
      }
    }
    this.buses.forEach((c, i) => { const al = wrap(c.o + c.v * c.dir * t, c.ax ? x : z), st = wrap(c.st * P, c.ax ? z : x), s = st + (c.ax ? c.lane : -c.lane) * c.dir, X = c.ax ? al : s, Z = c.ax ? s : al; this.put(this.kit.bus, i, X, 0, Z, 1, 1, 1, Math.atan2(c.ax ? c.dir : 0, c.ax ? 0 : c.dir)); if (Math.abs(X - x) + Math.abs(Z - z) < 34) this.mov.push({ t: 'bus', x: X, z: Z, y0: 0, y1: 3.15, a: c.ax ? 5.3 : 1.27, b: c.ax ? 1.27 : 5.3, vx: c.ax ? c.dir * c.v : 0, vz: c.ax ? 0 : c.dir * c.v }); }); this.kit.bus.instanceMatrix.needsUpdate = true;
    { const L = 1100, tr = this.kit.train; tr.count = 8; for (let k = 0; k < 2; k++) { const dir = k ? -1 : 1, z0 = ((t * 24 * dir + k * 500 - z) % L + L * 1.5) % L - L / 2 + z; for (let i = 0; i < 4; i++) { const X = RAIL * P + (k ? 2.15 : -2.15), Z = z0 - i * 17.5 * dir; this.put(tr, k * 4 + i, X, 14.45, Z, 1, 1, 1, k ? Math.PI : 0); if (Math.abs(X - x) < 26 && Math.abs(Z - z) < 40) this.mov.push({ t: 'train', x: X, z: Z, y0: 14.45, y1: 17.8, a: 1.52, b: 8.8, vx: 0, vz: 24 * dir }); } } tr.instanceMatrix.needsUpdate = true; }
    this.beams.forEach((b, i) => { const a = t * .16 + i * 2.094; b.rotation.set(Math.cos(a) * .62, 0, Math.sin(a) * .62); });
    this.car.instanceMatrix.needsUpdate = true; const g = this.cl.geometry; g.attributes.position.needsUpdate = g.attributes.aC.needsUpdate = true; g.setDrawRange(0, n);
  }
}
const UP = new THREE.Vector3(0, 1, 0), CO = new THREE.Color();
// 가게 간판 16장 (가로 4:1)
function shopTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d'), L = [['새벽슈퍼', '#1d5c3a', '#ffffff', '24시간'], ['달빛커피', '#2a1c14', '#f4d9a8', 'COFFEE'], ['순자네 분식', '#c8321c', '#fff3d0', '떡볶이'], ['오량서점', '#1e3557', '#f2efe4', '책과 문구'], ['밤참국수', '#f0c84a', '#5a1a0c', '우동'], ['하늘약국', '#ffffff', '#138a52', '약'], ['은하세탁', '#1a7390', '#ffffff', '세탁'], ['골목이발관', '#f2efe6', '#a3202a', '이발'], ['별난치킨', '#e07a10', '#fff', '치킨'], ['미도식당', '#5c1410', '#ffd98a', '국밥'], ['전파사', '#23272e', '#7fe0ff', '수리'], ['꽃피는집', '#f4d6de', '#8a2048', '꽃'], ['옷장수', '#15161a', '#f2f2f2', 'VINTAGE'], ['포차천국', '#a81e14', '#ffffff', '포차'], ['행운복권', '#f7d21e', '#c01818', '복권'], ['동네빵집', '#7a4a24', '#ffe9c4', 'BAKERY']];
  L.forEach(([t, bg, fg, s], i) => { const X = (i % 2) * 512, Y = (i / 2 | 0) * 128; x.save(); x.translate(X, Y); const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, bg); g.addColorStop(1, bg); x.fillStyle = g; x.fillRect(0, 0, 512, 128); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 108, 512, 20); x.strokeStyle = fg; x.globalAlpha = .55; x.lineWidth = 4; x.strokeRect(9, 9, 494, 110); x.globalAlpha = 1; x.fillStyle = fg; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = '900 68px "Noto Sans KR",sans-serif'; const w = Math.min(330, x.measureText(t).width); x.fillText(t, 30, 66, 330); x.font = '700 34px "Noto Sans KR",sans-serif'; x.textAlign = 'right'; x.fillText(s, 486, 68, 512 - w - 76); x.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}

// 전광판 그림 6장: 오량 아케이드 게임들과 가상의 가게
function adTex() {
  const c = document.createElement('canvas'), S = 512; c.width = S * 3; c.height = S * 2; const x = c.getContext('2d'), F = (w, s, f = '"Noto Sans KR",sans-serif') => { x.font = `${w} ${s}px ${f}`; }, C = '"Saira Condensed","Noto Sans KR",sans-serif';
  const pg = (i, bg, fn) => { x.save(); x.translate((i % 3) * S, (i / 3 | 0) * S); x.beginPath(); x.rect(0, 0, S, S); x.clip(); x.fillStyle = bg; x.fillRect(0, 0, S, S); x.textAlign = 'center'; x.textBaseline = 'middle'; fn(); x.restore(); }, T = (t, X, Y, col) => { x.fillStyle = col; const k = Math.min(1, 456 / x.measureText(t).width); x.save(); x.translate(X, Y); x.scale(k, k); x.fillText(t, 0, 0); x.restore(); }, L = (col, w, pts) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); }, O = (X, Y, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
  pg(0, '#0a1020', () => { L('#ff4d6a', 14, [[60, 60], [452, 60], [452, 452], [60, 452], [60, 60]]); L('#ffd23e', 12, [[256, 270], [256, 170]]); O(256, 150, 34, '#ff4d6a'); x.fillStyle = '#2b3c66'; x.fillRect(166, 262, 180, 36); O(330, 252, 13, '#40e0ff'); F(900, 82); T('오량', 256, 350, '#ffd23e'); F(900, 62); T('아케이드', 256, 414, '#40e0ff'); });
  pg(1, '#e8361f', () => { x.fillStyle = '#ffce4a'; x.beginPath(); x.moveTo(0, 512); x.lineTo(512, 220); x.lineTo(512, 512); x.fill(); O(256, 250, 126, '#fff6e2'); x.fillStyle = '#b5230f'; x.beginPath(); x.arc(256, 250, 118, 0, Math.PI); x.fill(); for (let i = 0; i < 5; i++) L('#f7c65a', 11, [[176 + i * 40, 240], [190 + i * 38, 214], [176 + i * 40, 190]]); O(306, 226, 26, '#fff'); O(306, 226, 13, '#ff9b1e'); F(900, 80); T('달토끼', 256, 66, '#fff'); F(900, 88); T('라면', 256, 444, '#7a1408'); });
  pg(2, '#0b0c10', () => { x.strokeStyle = '#ff3129'; x.lineWidth = 34; x.lineCap = 'round'; x.beginPath(); x.moveTo(420, 70); x.bezierCurveTo(200, 40, 90, 130, 200, 210); x.bezierCurveTo(330, 290, 360, 400, 80, 440); x.stroke(); F('italic 800', 108, C); T('SIDEWAYS', 256, 262, '#fff'); });
  pg(3, '#07202c', () => { for (let i = 0; i < 9; i++) { x.strokeStyle = `rgba(64,224,232,${.16 + i * .07})`; x.lineWidth = 9; x.beginPath(); for (let a = 0; a <= 512; a += 16) x.lineTo(a, 250 + i * 32 + Math.sin(a * .02 + i) * 17); x.stroke(); } O(256, 150, 60, '#bff8ff'); F(800, 104, C); T('THE', 256, 292, '#d7fbff'); T('DROWNED', 256, 384, '#d7fbff'); });
  pg(4, '#d9f22a', () => { x.fillStyle = '#10140a'; x.beginPath(); x.moveTo(300, 40); x.lineTo(130, 270); x.lineTo(240, 270); x.lineTo(196, 440); x.lineTo(390, 200); x.lineTo(276, 200); x.closePath(); x.fill(); F(900, 70); T('밤샘 에너지', 256, 470, '#10140a'); });
  pg(5, '#050506', () => { const g = x.createRadialGradient(256, 150, 10, 256, 150, 230); g.addColorStop(0, '#ffe6a6'); g.addColorStop(.25, '#a8721f'); g.addColorStop(1, '#050506'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); L('#1a1712', 8, [[256, 0], [256, 100]]); O(256, 132, 38, '#fff6da'); F(800, 112, C); T('LIGHTS OUT', 256, 350, '#fff'); F(700, 44); T('불이 꺼지면 온다', 256, 440, '#d8a549'); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
