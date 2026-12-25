// 옷감 재질: 기본 자세 좌표로 줄무늬, 박음질, 직조 무늬를 또렷하게 그린다
import * as THREE from 'three';
export function cloth(rim, stripe, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, ...extra }), S = new THREE.Color(stripe);
  m.userData.uS = { value: S }; m.userData.uK = { value: 0 }; m.userData.uG = { value: 0 }; m.onBeforeCompile = s => {
    s.uniforms.uS = m.userData.uS; s.uniforms.uK = m.userData.uK; s.uniforms.uG = m.userData.uG; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aM;attribute float aO;varying vec3 vR;varying float vO;flat varying float vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;vO=aO;vM=aM;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vR;varying float vO;flat varying float vM;uniform vec3 uS;uniform float uK,uG;float gStripe,gW;
      float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
      float ln(float x,float w){float a=fwidth(x)+1e-5;return 1.-smoothstep(w-a,w+a,abs(x));}
      vec3 armc(){float X=abs(vR.x)-.19,Y=vR.y-1.49;return vec3(X*.7833-Y*.6216,X*.6216+Y*.7833,vR.z);}vec3 legc(){float X=abs(vR.x)-.088,Y=vR.y-.89;return vec3(X*.0998-Y*.995,X*.995+Y*.0998,vR.z);}
      float bump(){bool arm=abs(vR.x)>.24&&vR.y>.95;vec3 q=arm?armc():legc();vec2 u=arm?vec2(q.x,atan(q.y,q.z)*.07):vR.y<.86?vec2(q.x,atan(q.y,q.z)*.08):vec2(vR.y,atan(vR.x,vR.z)*.16);
        float fw=length(fwidth(u))*900.;float k=1.-smoothstep(.6,2.2,fw);float h=0.;
        if(vM<1.5||vM>2.5&&vM<4.5)h=(sin(u.x*1400.)*sin(u.y*1400.))*.00018*k; else if(vM>6.5&&vM<7.5)h=sin((u.x+u.y)*1700.)*.00016*k;
        return h+nn(u*60.)*.0011+nn(u*150.)*.0004;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      if(uK>.5&&vM>2.5&&vM<3.5)discard; // 왕은 목도리를 벗는다
      gStripe=0.;{bool arm=abs(vR.x)>.24&&vR.y>.95;vec3 a=armc(),l=legc();float dirt=nn(vR.xy*9.+vR.z*7.);diffuseColor.rgb*=.80+.34*dirt;
        if(vM<1.5){ if(arm){gStripe=max(ln(a.x-.175,.010),ln(a.x-.205,.0035));diffuseColor.rgb*=1.-.45*ln(a.z-.030,.0016);} else {diffuseColor.rgb*=1.-.5*max(ln(vR.x,.0018),ln(abs(vR.x)-.118,.0014));} if(vR.y>1.60){vec3 hq=(vR-vec3(0.,1.772,.125))/vec3(.083,.118,.125);float hd=length(hq),bk=smoothstep(.012,-.012,vR.z+.045+abs(vR.x)*.35);diffuseColor.rgb*=mix(1.,.42,bk);diffuseColor.rgb*=1.-.6*ln(vR.z+.045+abs(vR.x)*.35,.0016);if(vR.z>.0){diffuseColor.rgb*=1.-.5*smoothstep(1.34,1.30,hd);diffuseColor.rgb*=1.-.5*ln(hd-1.33,.012);}} }
        if(vM>3.5&&vM<4.5&&vR.y<.93){gStripe=ln(l.z+.004,.0042)*step(.0,l.y);gStripe=max(gStripe,ln(l.x-.605,.0065));diffuseColor.rgb*=1.-.4*ln(l.z-.045,.0014);}
        if(vM>4.5&&vM<5.5)diffuseColor.rgb*=.9+.5*smoothstep(.55,.8,nn(vR.xy*70.+vR.z*40.))*.5;
        if(uG>.5&&vM>3.5)gStripe=0.;diffuseColor.rgb=mix(diffuseColor.rgb,uS,gStripe);diffuseColor.rgb*=mix(.28,1.,vO);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vM>8.5?.28:vM>4.5&&vM<5.5?.42:vM>5.5&&vM<6.5?.58:vM>1.5&&vM<2.5?.35:.88;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM>8.5?.85:0.;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {float h=bump();vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 g=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2);float q=length(g);g*=min(1.,abs(dt)*.9/max(q,1e-12));normal=normalize(abs(dt)*normal-g+vec3(0,0,1e-9));}`)
      .replace('#include <opaque_fragment>', `float rm=pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),2.7);outgoingLight+=rm*vec3(${rim})*(.55+.45*normal.y)*vO;outgoingLight+=gStripe*uS*.42;
      #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'cloth' + rim; return m; // 색이 다르면 셰이더도 따로 만든다
}
export const decode = (b, T) => { const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)); return new T(u.buffer); };
// 멀리 있을 때 쓰는 몸: 꼭짓점은 그대로 두고, 가까운 점끼리 하나로 묶어 삼각형 수만 줄인다
const LI = new WeakMap(); export function lower(g, cell) {
  let m = LI.get(g.index); if (!m) LI.set(g.index, m = {}); let ix = m[cell]; if (!ix) { const p = g.attributes.position, a = g.mid || g.attributes.aM.array, si = g.attributes.skinIndex, I = g.index.array, map = new Map(), rep = new Uint32Array(p.count), q = v => Math.round(v / cell); for (let i = 0; i < p.count; i++) { const k = ((q(p.getX(i)) + 200) * 1000 + q(p.getY(i)) + 100) * 1000 + q(p.getZ(i)) + 300 + ',' + a[i] + ',' + si.getX(i); const r = map.get(k); if (r === undefined) { map.set(k, i); rep[i] = i; } else rep[i] = r; } const O = [], S = new Set(); for (let i = 0; i < I.length; i += 3) { const x = rep[I[i]], y = rep[I[i + 1]], z = rep[I[i + 2]]; if (x === y || y === z || x === z) continue; const l = Math.min(x, y, z), h = Math.max(x, y, z), k = l * 65537 * 7 + h * 31 + (x + y + z) * 4294967; if (S.has(k)) continue; S.add(k); O.push(x, y, z); } ix = m[cell] = new THREE.BufferAttribute(p.count < 65536 ? new Uint16Array(O) : new Uint32Array(O), 1); }
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(ix); o.boundingSphere = g.boundingSphere; return o;
}
export function bodyGeo(B) {
  const g = new THREE.BufferGeometry(), ip = decode(B.p, Int16Array), f = new Float32Array(ip.length); for (let i = 0; i < f.length; i++) f[i] = ip[i] / 16000; const M = decode(B.m, Uint8Array);
  g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.BufferAttribute(decode(B.nn, Int8Array), 3, true)); g.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(M), 1)); g.setAttribute('aO', new THREE.BufferAttribute(decode(B.ao, Uint8Array), 1, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(decode(B.si, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(decode(B.sw, Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(decode(B.i, B.n < 65536 ? Uint16Array : Uint32Array), 1)); g.mid = M; return g;
}
// 목도리: 목을 세 번 감은 뜨개 천. 접힌 골은 어둡게
let wrapG = null;
export function wrapGeo() {
  if (wrapG) return wrapG; const P = [], S = [], D = [], I = [], na = 64, nf = 18, ST = [[.512, .134, .126, .048, .026, -.036, .010, .3], [.560, .128, .124, .044, .026, -.020, -.014, 2.1], [.604, .112, .112, .038, .022, -.004, .014, 4.4]];
  ST.forEach(([y0, rx, rz, h, w, fr, sd, s0], k) => { const b = P.length / 3; for (let i = 0; i <= na; i++) { const a = i / na * 2 * Math.PI, f = Math.max(0, Math.cos(a)), sx = Math.sin(a), lean = .30 + .25 * f; // a=0이 앞
      const cy = y0 + fr * f ** 2.2 + sd * sx + .006 * Math.sin(a * 2 + s0), ex = (.024 - k * .008) * f + .004 * Math.sin(a * 3 + s0 * 2), H = h * (1 + .16 * Math.sin(a * 2.0 + s0 * 1.7)), W = w * (1 + .18 * Math.sin(a * 3 + s0));
      for (let j = 0; j <= nf; j++) { const q = j / nf * 2 * Math.PI, o = Math.cos(q), u = Math.sin(q), cr = .5 + .5 * Math.sin(u * 7.5 + a * 1.5 + s0 + .7 * Math.sin(a * 2 + s0)), fo = 1 + .20 * (cr - .5) * Math.max(0, o), O = Math.sign(o) * Math.abs(o) ** .8 * W * fo, U = Math.sign(u) * Math.abs(u) ** .85 * H; const r = O - U * lean * .45; P.push(sx * (rx + ex + r), cy + U + O * lean * .25, Math.cos(a) * (rz + ex + r) - .020); S.push(.20 + .56 * i / na, (j / nf * 2 - 1) * .9); D.push(Math.min(1, Math.max(0, .75 - o * .95) + Math.max(0, .42 - cr) * .9)); } }
    for (let i = 0; i < na; i++) for (let j = 0; j < nf; j++) { const c = b + i * (nf + 1) + j; I.push(c, c + nf + 1, c + 1, c + 1, c + nf + 1, c + nf + 2); } });
  const g = wrapG = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 2)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 1)); g.setIndex(I); g.computeVertexNormals();
  { const n = g.attributes.normal, w = nf + 1, v = new THREE.Vector3(), z = new THREE.Vector3(), mix = (a, b) => { v.fromBufferAttribute(n, a).add(z.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }; for (let k = 0; k < 3; k++) { const b = k * (na + 1) * w; for (let i = 0; i <= na; i++) mix(b + i * w, b + i * w + nf); for (let j = 0; j <= nf; j++) mix(b + j, b + na * w + j); } } return g;
}
export function knit(c) {
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: .95, emissive: c, emissiveIntensity: .035 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aS;attribute float aD;varying vec2 vS;varying float vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=aS;vD=aD;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;varying float vD;float kH;').replace('#include <color_fragment>', `#include <color_fragment>
      { float r=vS.x*150.,c=vS.y*9.,px=length(fwidth(vec2(r,c))),k=1.-smoothstep(.35,1.1,px),kn=abs(fract(c)-.5)*2.;kH=.5+.5*sin((r+kn*1.6)*3.1416);kH=mix(.6,kH*(1.-kn*.35),k);diffuseColor.rgb*=.66+.48*kH;diffuseColor.rgb*=vec3(.62,.56,.48)*mix(1.,.20,vD); }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=1.-vD;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {float h=kH*.0016;vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 g=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2);float q=length(g);g*=min(1.,abs(dt)*.9/max(q,1e-12));normal=normalize(abs(dt)*normal-g+vec3(0,0,1e-9));}`); }; m.customProgramCacheKey = () => 'knit'; return m;
}
export function paint(g, pal) { const c = new Float32Array(g.mid.length * 3), P = pal.map(q => q && new THREE.Color(q)); for (let i = 0; i < g.mid.length; i++) P[g.mid[i]].toArray(c, i * 3); const o = g.attributes.color; if (o && o.count === g.mid.length) { o.array.set(c); o.needsUpdate = true; return o; } /* 새로 끼우면 그래픽카드가 옛 색을 붙들고 있을 때가 있어서 제자리에서 고친다 */ return new THREE.BufferAttribute(c, 3); }
