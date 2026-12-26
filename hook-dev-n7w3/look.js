// 젖은 길에 비치는 도시(화면 공간 반사)와 물건이 맞닿은 곳의 그늘. 깊이 정보로 한 번에 계산한다
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { SKY, PW, ZT } from './world.js';
const cut = (a, b) => { const i = SKY.indexOf(a); return SKY.slice(i, SKY.indexOf(b, i)); };
export class Look extends Pass {
  constructor(cam, q) {
    super(); this.cam = cam; this.vp = new THREE.Matrix4();
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, defines: { STEPS: q > 1 ? 26 : 16, AOS: q > 1 ? 12 : 8 },
      uniforms: { tC: { value: null }, tD: { value: null }, uZ: { value: ZT }, uI: { value: new THREE.Matrix4() }, uVP: { value: this.vp }, uC: { value: new THREE.Vector3() }, uR: { value: new THREE.Vector2(1, 1) }, uNF: { value: new THREE.Vector2(.12, 2200) }, uT: { value: 0 }, uK: { value: new THREE.Vector4(1, 1, 1, 0) }, uWx: PW.uWx, uN: PW.uN },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D tC,tD,uZ;uniform mat4 uI,uVP;uniform vec3 uC;uniform vec2 uR,uNF;uniform float uT;uniform vec4 uK,uWx;varying vec2 v;
      ${cut('float h21', 'vec2 h22')}${cut('uniform sampler2D uN', 'float pwr')}
      float dep(vec2 u){return textureLod(tD,u,0.).x;}float lin(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
      vec3 wp(vec2 u,float d){vec4 p=uI*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}
      vec3 cl(vec2 u){return min(textureLod(tC,u,0.).rgb,vec3(9.));}
      void main(){vec4 src=textureLod(tC,v,0.);vec3 c=src.rgb;float d=dep(v);gl_FragColor=vec4(c,1.);if(d>=.99999)return;float z=lin(d);vec3 w=wp(v,d),V=w-uC;float D=length(V);if(D>200.)return;V/=D;
        float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec2 px=1./uR;vec3 a=wp(v+vec2(px.x,0.),dep(v+vec2(px.x,0.)))-w,a2=w-wp(v-vec2(px.x,0.),dep(v-vec2(px.x,0.))),b=wp(v+vec2(0.,px.y),dep(v+vec2(0.,px.y)))-w,b2=w-wp(v-vec2(0.,px.y),dep(v-vec2(0.,px.y)));if(dot(a2,a2)<dot(a,a))a=a2;if(dot(b2,b2)<dot(b,b))b=b2;vec3 N=normalize(cross(a,b));if(dot(N,V)>0.)N=-N;
        if(uK.y>0.&&D<80.){float R=min(.75*uR.y/z,uR.y*.11),s=0.;float fd=1.-smoothstep(45.,80.,D);bool flo=N.y>.8;float jg=ig*(flo?.42:.22);for(int i=0;i<AOS;i++){float f=(float(i)+.25+jg*.7)/float(AOS),t=f*13.2+jg*6.2832;vec2 u=v+vec2(cos(t),sin(t))*R*sqrt(f)*px;vec3 q=wp(u,dep(u))-w;float l=dot(q,q);s+=max(0.,dot(N,q)-.012*z*.06-.015)/(l+.09)*step(l,2.6);}
          float ao=clamp(1.-s*(flo?1.35:.85)/float(AOS),0.,1.);ao=mix(1.,ao*ao,fd*uK.y);float L=max(c.r,max(c.g,c.b));c*=mix(ao,1.,smoothstep(.55,1.3,L));}
        if(uK.x>0.&&uK.w<.5&&(w.y<.20&&w.y>-.6||w.y<-8.7&&w.y>-9.3)&&N.y>.8&&V.y<-.004&&D<200.){vec2 p=w.xz;const float P=92.;float dx=mod(p.x+46.,P)-46.,dz=mod(p.y+46.,P)-46.,ax=abs(dx),az=abs(dz);if(texture2D(uZ,(vec2(floor(p.x/P+.5),floor(p.y/P))+.5)/32.).g<.2)ax=99.;if(texture2D(uZ,(vec2(floor(p.x/P),floor(p.y/P+.5))+.5)/32.).b<.2)az=99.;
          bool road=ax<8.||az<8.;float n=vn(p*.35)*.6+vn(p*1.7)*.4,wet=smoothstep(.42,.66,vn(p*.11)*.6+n*.4),zt=0.;if(ax>11.6&&az>11.6)zt=floor(texture2D(uZ,(floor(p/P)+.5)/32.).r*255.+.5);if(w.y<-5.)zt=5.;
          bool wat=zt>4.5&&zt<5.5;if(zt>6.5&&zt<7.5)return;float gl=wat?1.:road?mix(.34,1.,wet):.20;gl*=mix(1.,.45,uWx.y);if(zt>.5&&zt<1.5)return;if(zt>.5&&zt<4.5)gl*=.8;float cs=max(-V.y,0.);float F=wat?.10+.90*pow(1.-cs,4.):(.075+.925*pow(1.-cs,4.2))*gl;if(F<.026)return;F*=smoothstep(.026,.062,F);float rg=wat?1.:road?1.-wet*.75:1.6;
          vec2 bu=(vec2(vn(p*.9),vn(p*.9+31.))-.5)*(wat?0.:.013*rg/(1.+D*.05));if(wat)bu=(vec2(vn(p*.8+vec2(uT*.7,uT*.3)),vn(p*.8+vec2(9.-uT*.5,uT*.6)))-.5)*.085/(1.+D*.012);vec3 Rf=normalize(vec3(V.x+bu.x,-V.y,V.z+bu.y));
          float t=.25+ig*.35,st=.45,pt=0.;vec2 hu=vec2(-1.);for(int i=0;i<STEPS;i++){vec3 q=w+Rf*t;vec4 s=uVP*vec4(q,1.);if(s.w<=0.)break;vec2 u=s.xy/s.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float sd=lin(dep(u)),df=s.w-sd;if(df>0.){if(df<st*1.6+.6){float lo=pt,hi=t;for(int j=0;j<4;j++){float m=(lo+hi)*.5;vec4 e=uVP*vec4(w+Rf*m,1.);vec2 k=e.xy/e.w*.5+.5;if(e.w-lin(dep(k))>0.)hi=m;else lo=m;}s=uVP*vec4(w+Rf*hi,1.);hu=s.xy/s.w*.5+.5;t=hi;break;}}pt=t;t+=st;st*=STEPS>20?1.24:1.42;}
          if(hu.x>=0.){float sp=clamp(t*.0019*rg,.0,.032)+.0006;vec3 r=cl(hu)*.30+cl(hu+vec2(0.,sp))*.22+cl(hu-vec2(0.,sp))*.22+cl(hu+vec2(sp*.35,sp*2.))*.13+cl(hu-vec2(sp*.35,sp*2.))*.13;vec2 e=smoothstep(vec2(0.),vec2(.10,.07),hu)*smoothstep(vec2(1.),vec2(.90,.93),hu);float k=e.x*e.y*F*uK.x*(1.-smoothstep(90.,220.,D));c=mix(c,c*.55,k)+r*k*(wat?.75:1.15);}}
        gl_FragColor=vec4(c,1.);}` }); this.q = new FullScreenQuad(this.m);
  }
  setSize(w, h) { this.m.uniforms.uR.value.set(w, h); }
  render(R, wb, rb) { const u = this.m.uniforms, c = this.cam; u.tC.value = rb.texture; u.tD.value = rb.depthTexture; u.uI.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); this.vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); u.uC.value.setFromMatrixPosition(c.matrixWorld); u.uNF.value.set(c.near, c.far); R.setRenderTarget(this.renderToScreen ? null : wb); this.q.render(R); }
}
