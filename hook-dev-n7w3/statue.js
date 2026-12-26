// 광화문 동상: 청동으로 부은 세종대왕과 이순신 장군, 화강암 해치
import * as THREE from 'three';
const S = [['yi', 46, 9.6, 582, 3.02, 0, 0], ['sj', 46, 4.55, 612.2, 3.2, 1, 0], ['hc', 35, 1.06, 626, 1.62, 2, .18], ['hc', 57, 1.06, 626, 1.62, 2, -.18]]; // [모델, x, y, z, 배율, 재질, 돌린 각]
const dec = (t, A) => new A(Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer);
export class Statues {
  constructor(g, M, SKY) { this.g = g; this.L = []; this.st = 0; this.mat = [0, 1, 2].map(k => M(new THREE.ShaderMaterial({ defines: { K: k }, uniforms: { uT: { value: 0 }, uB: { value: new THREE.Vector4() } },
    vertexShader: 'attribute vec4 aN;varying vec3 vW,vN,vP;varying float vA;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vP=position;vN=mat3(modelMatrix)*aN.xyz;vA=aN.w;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: SKY + `varying vec3 vW,vN,vP;varying float vA;uniform vec4 uB;
    float n3(vec3 p){return (vn(p.xy)+vn(p.yz+7.3)+vn(p.zx+3.1))/3.;}
    vec3 spec(vec3 N,vec3 V,vec3 L,vec3 F,float r){vec3 H=normalize(L-V);float a=r*r,nh=max(dot(N,H),0.),nl=max(dot(N,L),0.),nv=max(-dot(N,V),.05),d=nh*nh*(a*a-1.)+1.;float D=a*a/(3.14*d*d),k=(r+1.)*(r+1.)/8.;return (F+(1.-F)*pow(1.-max(dot(H,L),0.),5.))*D/(4.*(nl*(1.-k)+k)*(nv*(1.-k)+k))*nl;}
    void main(){vec3 V=normalize(vW-cameraPosition),N=normalize(vN);float l=length(vW-cameraPosition),ao=clamp(vA,0.,1.),pw=pwr(vW.xz);
      float a=n3(vP*7.),b=n3(vP*23.),st=vn(vec2(atan(vP.x,vP.z)*9.+vP.x*4.,vP.y*1.6)),fine=n3(vP*90.);
      vec3 al,F;float r;
      #if K==0
      float g=smoothstep(.34,.78,(1.-ao)*.85+a*.45+st*.28-.12+max(N.y,0.)*.16);al=mix(vec3(.105,.092,.058),vec3(.135,.215,.170),g*.85);al*=.72+.5*b;F=mix(vec3(.20,.165,.105),vec3(.05,.065,.055),g);r=mix(.42,.74,g)+.12*(b-.5);
      #elif K==1
      float g=smoothstep(.42,.92,(1.-ao)*.95+a*.34+st*.22-.08);al=mix(vec3(.250,.158,.058),vec3(.070,.052,.030),g);al*=.80+.38*b;F=mix(vec3(.36,.25,.12),vec3(.09,.07,.045),g);r=mix(.42,.68,g)+.12*(b-.5);
      #else
      float g=smoothstep(.35,.85,(1.-ao)*.8+a*.45+st*.30-.10);al=mix(vec3(.30,.283,.25),vec3(.115,.108,.095),g);float sp=fine;al*=.80+.40*b;al*=mix(1.,.62,smoothstep(.62,.70,sp)*smoothstep(26.,6.,l));al*=mix(1.,1.28,smoothstep(.36,.28,sp)*smoothstep(26.,6.,l));al=mix(al,vec3(.12,.15,.07),smoothstep(.58,.80,a+st*.25)*smoothstep(.1,.8,N.y)*.45);F=vec3(.04);r=.86;
      vec3 q=vP*46.;N=normalize(N+(vec3(n3(q+.7),n3(q+3.9),n3(q+9.1))-.5)*.34*smoothstep(30.,5.,l));
      #endif
      ao=mix(ao,1.,.06);vec3 am=vec3(.30,.31,.40)*(.55+.45*N.y)+vec3(.42,.29,.19)*(.62-.38*N.y)*pw;vec3 c=al*am*ao*ao*1.05,R=reflect(V,N);
      c+=F*(haze(normalize(vec3(R.x,abs(R.y)*.8+.02,R.z)))*1.5+pw*vec3(.9,.55,.28)*smoothstep(.30,-.35,R.y)*.38+pw*vec3(.8,.62,.42)*smoothstep(.30,.02,abs(R.y-.10))*.22)*ao*(1.-.55*r);
      vec3 mo=normalize(vec3(-.46,.55,.79));c+=(al*max(dot(N,mo),0.)*.34+spec(N,V,mo,F,r)*.40)*vec3(.72,.82,1.)*mix(ao,1.,.4)*(1.-.6*uWx.x);
      // 바닥에서 올려 비추는 등 네 개
      for(int i=0;i<4;i++){float s=float(i);vec3 lp=uB.xyz+vec3(i<2?(s*2.-1.)*uB.w:(s*2.-5.)*uB.w*1.15,-uB.w*.22,i<2?-uB.w*1.35:uB.w*.75);vec3 L=lp-vW;float d=length(L);L/=d;float at=uB.w*uB.w*.92/(d*d+uB.w);vec3 lc=(i<2?vec3(1.,.78,.52):vec3(.62,.72,1.)*.55)*at*pw;c+=(al*max(dot(N,L)*.85+.15,0.)*.95+spec(N,V,L,F,r)*.9)*lc*mix(ao,1.,.25);}
      gl_FragColor=vec4(fog(c,vW,cameraPosition),1.);}` }))); }
  async load() { this.st = 1; const { STAT } = await import('./statdata.js'); const G = {}; for (const k in STAT) { const q = STAT[k], mk = L => L.map(([p, n, i]) => { const g = new THREE.BufferGeometry(), a = dec(p, Uint16Array), P = new Float32Array(a.length); for (let j = 0; j < a.length; j++) P[j] = q.lo[j % 3] + a[j] / 65535 * q.s; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aN', new THREE.BufferAttribute(dec(n, Int8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(dec(i, Uint16Array), 1)); return g; }); G[k] = [mk(q.n), mk(q.f)]; await new Promise(r => setTimeout(r, 30)); }
    for (const [k, x, y, z, s, m, r] of S) { const mt = this.mat[m], o = G[k].map(L => { const h = new THREE.Group(); for (const g of L) { const e = new THREE.Mesh(g, mt); e.onBeforeRender = () => { mt.uniforms.uB.value.set(x, y, z, s * 1.05); mt.uniformsNeedUpdate = true; }; h.add(e); } h.position.set(x, y, z); h.rotation.y = r; h.scale.setScalar(s); h.visible = false; this.g.add(h); h.updateMatrix(); h.updateMatrixWorld(true); h.traverse(e => { e.matrixAutoUpdate = false; }); return h; }); this.L.push({ o, x, y, z, n: k === 'hc' ? 45 : 95 }); } }
  update(c) { if (!this.st && Math.hypot(c.x - 46, c.z - 600) < 520) this.load(); for (const l of this.L) { const d = Math.hypot(c.x - l.x, c.z - l.z); l.o[0].visible = d < l.n; l.o[1].visible = d >= l.n && d < (l.n < 50 ? 260 : 700); } }
}
