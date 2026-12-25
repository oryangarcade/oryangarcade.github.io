// 구운 인물(han.js 등)을 뼈에 입힌다: 옷감, 피부, 눈, 머리카락 재질
import * as THREE from 'three';
import { decode } from './cloth.js';
import { EYE, HAIR } from './tex.js';
const V = a => new THREE.Vector3(...a), geoC = new Map(), texC = new Map();
// 부위 번호: 0 겉옷 1 바지 2 신발 3 밑창 4 끈 5 장갑 6 목도리 7 띠 8 쇠 9 주머니 10 바지주머니 11 무릎 12 마스크 13 장비 14 두피 15 빛나는 눈
const ROUGH = [.80, .86, .52, .70, .7, .60, .92, .55, .30, .62, .84, .46, .34, .38, .9, .3];
function tex(u, srgb = true) { if (texC.has(u)) return texC.get(u); const t = new THREE.Texture(), i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; }; i.src = u; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texC.set(u, t); return t; }
// 뼈 무게는 합이 정확히 1이어야 원점에서 먼 곳에서 안 튄다
function geo(B) {
  if (geoC.has(B)) return geoC.get(B); const g = new THREE.BufferGeometry(), A = (n, a, k, z) => g.setAttribute(n, new THREE.BufferAttribute(a, k, z)), q = decode(B.p, Int16Array), f = new Float32Array(q.length); for (let i = 0; i < f.length; i++) f[i] = q[i] / 16000;
  A('position', f, 3); A('normal', decode(B.nn, Int8Array), 3, true); A('aO', decode(B.ao, Uint8Array), 1, true); A('skinIndex', decode(B.si, Uint8Array), 4); { const w = Float32Array.from(decode(B.sw, Uint8Array)); for (let i = 0; i < w.length; i += 4) { const t = w[i] + w[i + 1] + w[i + 2] + w[i + 3]; for (let j = 0; j < 4; j++) w[i + j] /= t; } A('skinWeight', w, 4); } if (B.uv) A('uv', decode(B.uv, Uint16Array), 2, true); if (B.m) A('aM', new Float32Array(decode(B.m, Uint8Array)), 1);
  g.setIndex(new THREE.BufferAttribute(decode(B.i, B.n < 65536 ? Uint16Array : Uint32Array), 1)); geoC.set(B, g); return g;
}
const RIM = c => `{float rm=pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),2.6);outgoingLight+=rm*vec3(${c})*(.55+.45*normal.y)*clamp(vO,0.,1.);}`;
function base(o, rim, body = '', key = '') {
  const m = new THREE.MeshStandardMaterial({ metalness: 0, ...o }); m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aO;varying float vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=aO;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vO;').replace('#include <opaque_fragment>', body + RIM(rim) + '\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'suitb' + key + rim; return m;
}
export function clothes(pal, R, accent, rim = '.20,.27,.40') {
  const C = Array.from({ length: 16 }, (_, i) => new THREE.Color(pal[i] || '#15181e')), S = new THREE.Color(accent), P2 = new THREE.Color(pal.panel || '#1b2330'), f = x => x.toFixed(4), v3 = a => `vec3(${a.map(f).join()})`;
  const m = new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0 }); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uCL: { value: C }, uS: { value: S }, uP2: { value: P2 }, uLn: { value: pal.line ? 1 : 0 } }); // 색은 값으로만 넘겨서 셰이더를 같이 쓴다
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aM;attribute float aO;varying vec3 vR;varying vec3 vRN;varying float vO;flat varying float vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;vRN=normal;vO=aO;vM=aM;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vR;varying vec3 vRN;varying float vO;flat varying float vM;float gS=0.;
      uniform vec3 uCL[16],uS,uP2;uniform float uLn;const float RG[16]=float[16](${ROUGH.map(f).join()});
      float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
      float ln(float x,float w){float a=fwidth(x)+1e-5;return 1.-smoothstep(w-a,w+a,abs(x));}float st(float e,float x){float a=fwidth(x)+1e-5;return smoothstep(e-a,e+a,x);}
      vec2 fuv(){vec3 n=abs(vRN);return n.x>n.z&&n.x>n.y*.8?vR.zy:n.y>n.z?vR.xz:vR.xy;}
      float seg(vec3 p,vec3 a,vec3 b){vec3 d=b-a;return dot(p-a,d)/dot(d,d);}
      float bump(){vec2 u=fuv();float k=1.-smoothstep(.5,1.9,length(fwidth(u))*900.),h=0.;if(vM<1.5||vM==10.)h=sin(u.x*1500.)*sin(u.y*1500.)*.00016*k;else if(vM==6.)h=sin((u.x*.6+u.y)*900.)*.00030*k;else if(vM==7.)h=sin(u.y*1900.+u.x*1900.)*.00012*k;else if(vM==5.||vM==2.)h=nn(u*420.)*.00025*k;return h+(vM<1.5?nn(u*70.)*.0009:nn(u*90.)*.0004);}`)
      .replace('#include <color_fragment>', `int im=int(vM+.5);vec3 bc=uCL[im];{
        vec3 p=vR;float sg=sign(p.x),ax=abs(p.x);vec3 q=vec3(ax,p.yz);float ta=seg(q,${v3(R.sh)},${v3(R.el)}),tb=seg(q,${v3(R.el)},${v3(R.wr)});bool arm=ax>.205&&p.y>1.06&&ta>.12;
        float dirt=nn(p.xy*8.+p.z*6.);
        if(im==0){
          if(arm){float up=tb<0.?ta:1.+tb;vec3 ac=mix(${v3(R.sh)},${v3(R.el)},ta);float o=q.x-ac.x+(q.y-ac.y)*.87; // 팔 바깥쪽
            float pn=st(.62,up)*(1.-st(1.12,up));bc=mix(bc,uP2,pn);gS=max(ln(up-.44,.030)*step(0.,sg),ln(up-.55,.012)*step(0.,sg));bc*=1.-.55*max(ln(up-.62,.006),ln(up-1.12,.006));}
          else {float yk=st(1.385+.05*smoothstep(0.,.2,ax),p.y);float sd=st(.118+.10*(p.y-1.1),ax);bc=mix(bc,uP2,max(yk,sd));bc*=1.-.5*max(ln(p.y-1.385-.05*smoothstep(0.,.2,ax),.0016),ln(ax-.118-.10*(p.y-1.1),.0014));if(p.z>.0){bc*=1.-.65*ln(p.x,.0055);bc=mix(bc,vec3(.5),.5*ln(p.x,.0011)*step(.3,fract(p.y*170.)));}
            if(p.z<0.){float d=abs(length(vec2(p.x*1.,p.y-1.335))-.052);float hk=ln(d,.0065)*step(-.028,p.y-1.335+p.x*.9);hk=max(hk,ln(p.x+.052,.0065)*step(1.335,p.y)*step(p.y,1.42));gS=0.*hk;}}
        } else if(im==1){float o=ax-.19;bc*=1.-.45*ln(p.z+.004,.0016)*step(.13,ax);bc=mix(bc,bc*1.5,st(.60,nn(p.xy*4.+3.))*.12);}
        else if(im==2){bc=mix(bc,bc*1.9,st(.105,p.z)*(1.-st(.085,p.y)));gS=ln(p.y-.066-p.z*.25,.0030)*(1.-st(.075,p.z))*step(.0,1.);}
        else if(im==3){gS=st(.7,1.-p.y*30.)*.0;bc*=.75+.25*step(.35,fract(p.z*62.));}
        else if(im==4)gS=1.;else if(im==12){gS=ln(p.y-1.612-.9*max(ax-.03,0.)*.35,.0018)*step(.024,ax)*uLn;}else if(im==15)gS=1.;
        else if(im==13){gS=ln(fract(tb*7.)-.5,.10)*step(.42,tb)*step(tb,.80)*step(.75,dot(normalize(vRN),normalize(vec3(0.,1.,.25))))*step(p.x,0.)*.9;}
        bc*=.82+.30*dirt;if(im==2||im==1)bc=mix(bc,vec3(.16,.15,.14),.35*smoothstep(.5,.85,nn(p.xz*14.+p.y*9.))*smoothstep(.35,.0,p.y));}
        diffuseColor.rgb=mix(bc,uS,gS);diffuseColor.rgb*=mix(.22,1.,pow(clamp(vO,0.,1.),1.25));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=RG[int(vM+.5)];').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=int(vM+.5)==8?.9:int(vM+.5)==13?.35:0.;')
      .replace('#include <normal_fragment_maps>', `{float h=bump();vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 g=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2);float q=length(g);g*=min(1.,abs(dt)*.8/max(q,1e-12));normal=normalize(abs(dt)*normal-g+vec3(0,0,1e-9));}`)
      .replace('#include <opaque_fragment>', `outgoingLight+=gS*uS*(vM>14.5?2.2:.45);${RIM(rim)}\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'suit' + rim + R.sh; return m;
}
let eyeM, lite = new Map();
export function mats(B, look) {
  eyeM ||= base({ map: tex(EYE), roughness: .12, emissive: '#fff', emissiveMap: tex(EYE), emissiveIntensity: .16 }, '.0,.0,.0', '', 'e');
  const sk = base({ map: tex(B.skin), roughness: .56 }, '.24,.20,.22', 'outgoingLight+=diffuseColor.rgb*vec3(.060,.034,.028);', 's');
  const h = new THREE.Color(look.hair || '#4a5264'); const hr = base({ map: tex(HAIR), alphaTest: .42, side: THREE.DoubleSide, color: h, roughness: .44 }, '.13,.16,.24', '', 'h');
  return { body: clothes(look.pal, B.rig, look.accent), head: sk, eye: eyeM, hair: hr };
}
// 관절을 세우고 처음 자세로 돌려 둔다. 되돌려주는 값은 hero.js/foes.js가 쓰는 관절 묶음
export function rigOf(parent, B) {
  const G = (p, v) => { const o = new THREE.Group(); o.position.copy(v); p.add(o); return o; }, R = B.rig, y0 = R.th[1] + .06, hip = G(parent, new THREE.Vector3(0, y0, 0)), sp = G(hip, new THREE.Vector3(0, .1, 0)), hy = R.hd[1] - .035, hd = G(sp, new THREE.Vector3(0, hy - y0 - .1, .018)), neck = G(sp, new THREE.Vector3(0, R.nk[1] - .055 - y0 - .1, -.03));
  const D = new THREE.Vector3(0, -1, 0), fl = (a, s) => new THREE.Vector3(a[0] * s, a[1], a[2]), q = new THREE.Quaternion();
  const limb = (p, o, a, b, c, s) => { const A = fl(a, s), Bv = fl(b, s), Cv = fl(c, s), u = Bv.clone().sub(A), w = Cv.clone().sub(Bv), r = G(p, A.clone().sub(o)), k = G(r, new THREE.Vector3(0, -u.length(), 0)), e = G(k, new THREE.Vector3(0, -w.length(), 0)); r.quaternion.setFromUnitVectors(D, u.clone().normalize()); k.quaternion.setFromUnitVectors(D, w.clone().normalize().applyQuaternion(q.copy(r.quaternion).invert())); r.len = u.length(); k.len = w.length(); return [r, k, e]; };
  const os = new THREE.Vector3(0, y0 + .1, 0), oh = new THREE.Vector3(0, y0, 0), aL = limb(sp, os, R.sh, R.el, R.wr, 1), aR = limb(sp, os, R.sh, R.el, R.wr, -1), lL = limb(hip, oh, R.th, R.kn, R.an, 1), lR = limb(hip, oh, R.th, R.kn, R.an, -1);
  for (const l of [lL, lR]) l[2].quaternion.copy(l[0].quaternion).multiply(l[1].quaternion).invert();
  return { hip, sp, hd, neck, aL, aR, lL, lR, y0, foot: R.an[1], L: [lL[0].len, lL[1].len], list: [hip, sp, hd, ...aL, ...aR, ...lL, ...lR] };
}
export function dress(scene, root, rig, B, M) {
  root.updateMatrixWorld(true); const sk = new THREE.Skeleton(rig.list), g = new THREE.Group(); scene.add(g);
  for (const k of ['body', 'head', 'eye', 'hair']) if (B[k] && M[k]) { const m = new THREE.SkinnedMesh(geo(B[k]), M[k]); m.frustumCulled = false; m.bind(sk, new THREE.Matrix4()); m.name = k; g.add(m); } return g;
}
