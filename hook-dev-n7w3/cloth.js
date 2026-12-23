// 옷감 재질: 기본 자세 좌표로 줄무늬, 박음질, 직조 무늬를 또렷하게 그린다
import * as THREE from 'three';
export function cloth(rim, stripe, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, ...extra }), S = new THREE.Color(stripe);
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aM;attribute float aO;varying vec3 vR;varying float vO;flat varying float vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;vO=aO;vM=aM;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vR;varying float vO;flat varying float vM;float gStripe,gW;
      float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
      float ln(float x,float w){float a=fwidth(x)+1e-5;return 1.-smoothstep(w-a,w+a,abs(x));}
      vec3 armc(){float X=abs(vR.x)-.19,Y=vR.y-1.49;return vec3(X*.7833-Y*.6216,X*.6216+Y*.7833,vR.z);}vec3 legc(){float X=abs(vR.x)-.088,Y=vR.y-.89;return vec3(X*.0998-Y*.995,X*.995+Y*.0998,vR.z);}
      float bump(){bool arm=abs(vR.x)>.24&&vR.y>.95;vec3 q=arm?armc():legc();vec2 u=arm?vec2(q.x,atan(q.y,q.z)*.07):vR.y<.86?vec2(q.x,atan(q.y,q.z)*.08):vec2(vR.y,atan(vR.x,vR.z)*.16);
        float fw=length(fwidth(u))*900.;float k=1.-smoothstep(.6,2.2,fw);float h=0.;
        if(vM<1.5||vM>2.5&&vM<4.5)h=(sin(u.x*1400.)*sin(u.y*1400.))*.00018*k; else if(vM>6.5&&vM<7.5)h=sin((u.x+u.y)*1700.)*.00016*k;
        return h+nn(u*60.)*.0011+nn(u*150.)*.0004;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      gStripe=0.;{bool arm=abs(vR.x)>.24&&vR.y>.95;vec3 a=armc(),l=legc();float dirt=nn(vR.xy*9.+vR.z*7.);diffuseColor.rgb*=.80+.34*dirt;
        if(vM<1.5){ if(arm){gStripe=max(ln(a.x-.175,.010),ln(a.x-.205,.0035));diffuseColor.rgb*=1.-.45*ln(a.z-.030,.0016);} else {diffuseColor.rgb*=1.-.5*max(ln(vR.x,.0018),ln(abs(vR.x)-.118,.0014));} if(vR.y>1.62)diffuseColor.rgb*=1.-.4*ln(abs(vR.x)-.045,.0014); }
        if(vM>3.5&&vM<4.5&&vR.y<.93){gStripe=ln(l.z+.004,.0042)*step(.0,l.y);gStripe=max(gStripe,ln(l.x-.605,.0065));diffuseColor.rgb*=1.-.4*ln(l.z-.045,.0014);}
        if(vM>4.5&&vM<5.5)diffuseColor.rgb*=.9+.5*smoothstep(.55,.8,nn(vR.xy*70.+vR.z*40.))*.5;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${S.r.toFixed(3)},${S.g.toFixed(3)},${S.b.toFixed(3)}),gStripe);diffuseColor.rgb*=mix(.28,1.,vO);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vM>8.5?.28:vM>4.5&&vM<5.5?.42:vM>5.5&&vM<6.5?.58:vM>1.5&&vM<2.5?.35:.88;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM>8.5?.85:0.;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {float h=bump();vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 g=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2);float q=length(g);g*=min(1.,abs(dt)*.9/max(q,1e-12));normal=normalize(abs(dt)*normal-g+vec3(0,0,1e-9));}`)
      .replace('#include <opaque_fragment>', `float rm=pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),2.7);outgoingLight+=rm*vec3(${rim})*(.55+.45*normal.y)*vO;outgoingLight+=gStripe*vec3(${S.r.toFixed(3)},${S.g.toFixed(3)},${S.b.toFixed(3)})*.42;
      #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'cloth' + rim + stripe; return m; // 색이 다르면 셰이더도 따로 만든다
}
export const decode = (b, T) => { const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)); return new T(u.buffer); };
export function bodyGeo(B) {
  const g = new THREE.BufferGeometry(), ip = decode(B.p, Int16Array), f = new Float32Array(ip.length); for (let i = 0; i < f.length; i++) f[i] = ip[i] / 16000; const M = decode(B.m, Uint8Array);
  g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.BufferAttribute(decode(B.nn, Int8Array), 3, true)); g.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(M), 1)); g.setAttribute('aO', new THREE.BufferAttribute(decode(B.ao, Uint8Array), 1, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(decode(B.si, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(decode(B.sw, Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(decode(B.i, B.n < 65536 ? Uint16Array : Uint32Array), 1)); g.mid = M; return g;
}
export function paint(g, pal) { const c = new Float32Array(g.mid.length * 3), P = pal.map(q => q && new THREE.Color(q)); for (let i = 0; i < g.mid.length; i++) P[g.mid[i]].toArray(c, i * 3); return new THREE.BufferAttribute(c, 3); }
