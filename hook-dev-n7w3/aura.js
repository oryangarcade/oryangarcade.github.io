// 흑화 오라: 몸을 감싸는 불꽃, 윤곽 빛, 번개, 눈빛 잔상, 발밑 소용돌이
import * as THREE from 'three';
const NO = `uniform float au;vec3 gd(vec3 c){return mix(c,vec3(1.,.50,.07)*(c.b*c.b*.62)+vec3(.010,.005,.002),au);}float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n1(p)*.55+n1(p*2.1+3.7)*.3+n1(p*4.3+9.1)*.15;}`;
const PRE = { side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
export class Aura {
  constructor(scene, hero) {
    this.h = hero; this.k = 0; this.pw = 0; this.g = new THREE.Group(); scene.add(this.g); const U = this.U = { t: { value: 0 }, k: { value: 0 }, w: { value: new THREE.Vector2() }, p: { value: 0 }, au: { value: 0 }, gg: { value: 1 } };
    // 불꽃: 카메라를 보는 판. 만화처럼 층이 딱딱 나뉘고, 바깥은 검은 연기
    const fl = (front) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.6), new THREE.ShaderMaterial({ ...PRE, uniforms: { ...U, fr: { value: front } }, vertexShader: 'varying vec2 v;void main(){v=vec2(position.x,position.y+2.3);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: NO + `varying vec2 v;uniform float t,k,p,fr,gg;uniform vec2 w;void main(){vec2 q=v-vec2(0.,.42);float up=max(q.y,0.);q.x+=w.x*up*up*.16;q.y/=1.+w.y*.25;
        float s=fr*7.3;q.x+=(fb(vec2(q.x*1.6+s,q.y*1.1-t*2.6))-.5)*(.25+up*.42);
        float hgt=(2.15+p*.9)*(.80+.40*n1(vec2(q.x*3.2+s,t*2.2))),y=q.y/hgt;float wd=(.62+p*.16)*pow(clamp(1.-y,0.,1.),.62)*(.35+.65*smoothstep(.0,.55,q.y));
        float d=wd-abs(q.x);float tn=fb(vec2(q.x*5.+s,q.y*2.2-t*5.2));float f=d+(tn-.52)*(.42+up*.20);
        float a0=smoothstep(-.06,-.03,f),a1=smoothstep(.055,.075,f),a2=smoothstep(.175,.195,f),a3=smoothstep(.30,.32,f);
        vec3 c=vec3(.022,.004,.045);c=mix(c,vec3(.10,.008,.27),a1);c=mix(c,vec3(.27,.035,.72),a2);c=mix(c,vec3(.46,.13,1.05),a3*(.25+.6*p));
        float a=a0*(.62+.25*a1);if(fr>.5){float hole=smoothstep(.10,.42,abs(q.x))+smoothstep(1.35,1.9,q.y)+smoothstep(.25,-.05,q.y);a*=clamp(hole,0.,1.)*step(.5,tn+.02)*.5;}
        a*=k*mix(1.,.55+.45*gg,au)*smoothstep(.02,.16,q.y-(tn-.5)*.5-abs(q.x)*.10);if(au>.5){vec3 g=vec3(.008,.005,.004);g=mix(g,vec3(.050,.022,.004),a1);g=mix(g,vec3(.17,.070,.010),a2);g=mix(g,vec3(.30,.135,.020),a3*(.4+.6*p));float ed=a1*(1.-smoothstep(.10,.15,f));g+=vec3(.85,.42,.07)*ed*(.6+.5*p);gl_FragColor=vec4(g*a,a*.80);return;}gl_FragColor=vec4(gd(c)*a*1.25,a*(fr>.5?.35:.72));}` })); m.renderOrder = front ? 13 : 6; m.frustumCulled = false; this.g.add(m); return m; };
    this.f0 = fl(0); this.f1 = fl(1);
    // 몸 윤곽
    this.sh = new THREE.SkinnedMesh(hero.skin.geometry, new THREE.ShaderMaterial({ ...ADD, side: THREE.BackSide, uniforms: U, vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      attribute float aM;flat varying float vM;uniform float t,k,p;varying float y;varying vec3 r;void main(){vM=aM;
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      transformed+=normalize(normal)*(.010+.010*p+.006*sin(position.y*26.-t*13.+position.x*17.))*k;
      #include <skinning_vertex>
      #include <project_vertex>
      y=position.y;r=position;}`, fragmentShader: NO + 'flat varying float vM;varying float y;varying vec3 r;uniform float t,k,p;void main(){if(vM>2.5&&vM<3.5)discard;float n=n1(vec2(r.x*9.+r.z*7.,y*7.-t*5.));gl_FragColor=vec4(gd(mix(vec3(.05,.005,.16),vec3(.36,.09,.85),smoothstep(.42,.75,n)*(.6+.4*p)))*k*mix(.55,1.,au),1.);}' })); this.sh.frustumCulled = false; this.sh.bind(hero.skin.skeleton, hero.skin.bindMatrix); this.sh.renderOrder = 7; scene.add(this.sh);
    // 발밑
    this.fl = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...PRE, uniforms: U, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: NO + 'varying vec2 v;uniform float t,k,p;void main(){float r=length(v),a=atan(v.y,v.x);float s=fb(vec2(a*2.55+r*5.-t*1.6,r*4.-t*1.3));float m=smoothstep(1.,.35,r+(s-.5)*.7);float e=smoothstep(.50,.56,s+(1.-r)*.12)*m;float ring=smoothstep(.05,.0,abs(r-.62-.05*sin(a*5.+t*3.)))*.5;gl_FragColor=vec4(gd(vec3(.13,.015,.38)*e*(.7+.9*p)+vec3(.16,.04,.42)*ring*m)*k,m*.70*k);}' })); this.fl.renderOrder = 5; scene.add(this.fl);
    // 번개
    this.B = Array.from({ length: 4 }, () => { const n = 9, g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ ...ADD, color: new THREE.Color(1.1, .55, 2.2), side: THREE.DoubleSide })); m.frustumCulled = false; m.visible = false; m.renderOrder = 14; scene.add(m); return { m, t: 0, cd: Math.random() }; });
    // 눈빛 잔상
    this.N = 26; const eg = new THREE.BufferGeometry(), al = new Float32Array(this.N * 4), ix = []; for (let i = 0; i < this.N; i++) { al[i * 4] = al[i * 4 + 2] = 1 - i / (this.N - 1); al[i * 4 + 1] = -1; al[i * 4 + 3] = 1; if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); } eg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.N * 6), 3).setUsage(THREE.DynamicDrawUsage)); eg.setAttribute('a', new THREE.BufferAttribute(al, 2)); eg.setIndex(ix);
    this.ey = [0, 1].map(() => { const m = new THREE.Mesh(eg.clone(), new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: U, vertexShader: 'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: NO + 'varying vec2 v;uniform float k;void main(){float c=clamp(1.-abs(v.y),0.,1.);gl_FragColor=vec4(gd(vec3(.55,.08,1.3)*c+vec3(.9,.55,1.4)*pow(c,5.))*v.x*v.x*k*1.2,1.);}' })); m.frustumCulled = false; m.renderOrder = 12; scene.add(m); return { m, P: [] }; });
    this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); this.c = new THREE.Vector3(); this.show(false);
  }
  gold(v) { this.U.au.value = v ? 1 : 0; this.kg = v; for (const b of this.B) b.m.material.color.set(...(v ? [2.2, 1.25, .28] : [1.1, .55, 2.2])); }
  show(v) { this.on = v; this.g.visible = this.sh.visible = this.fl.visible = v; for (const e of this.ey) e.m.visible = v; if (!v) for (const b of this.B) b.m.visible = false; }
  // want 0~1 세기, act 싸우거나 벨 때 치솟는 정도
  update(dt, t, want, act, P, pos, cam, vis, ground) {
    this.k += (want - this.k) * (1 - Math.exp(-dt * 5)); this.pw += (act - this.pw) * (1 - Math.exp(-dt * (act > this.pw ? 14 : 3))); const on = this.k > .02 && vis; if (on !== this.on) this.show(on); if (!on) return; const U = this.U; U.t.value = t % 600; U.k.value = this.k; U.p.value = this.pw; U.gg.value = this.G ?? 1; const { a, b, c, h } = this;
    const cx = cam.position.x - pos.x, cz = cam.position.z - pos.z, l = Math.hypot(cx, cz) || 1, rx = cz / l, rz = -cx / l, vs = (P.v.x * rx + P.v.z * rz), sp = Math.min(1, P.speed / 40); U.w.value.x += (Math.max(-1.5, Math.min(1.5, vs * .10)) - U.w.value.x) * (1 - Math.exp(-dt * 6)); U.w.value.y += (sp - U.w.value.y) * (1 - Math.exp(-dt * 4));
    h.hip.getWorldPosition(a); const ly = P.st === 'ground' || P.st === 'atk' || P.st === 'duo' ? pos.y : a.y - 1.0, ry = Math.atan2(cx, cz); this.f0.position.set(a.x - cx / l * .45 - P.v.x * .012, ly + 1.88, a.z - cz / l * .45 - P.v.z * .012); this.f1.position.set(a.x + cx / l * .42, ly + 1.88, a.z + cz / l * .42); this.f0.rotation.y = this.f1.rotation.y = ry; this.f0.scale.setScalar((this.kg ? .74 + .60 * (this.G ?? 1) : 1) + this.pw * (this.kg ? .05 : .12)); if (this.kg) { this.f0.position.x -= cx / l * .5; this.f0.position.z -= cz / l * .5; this.f0.position.y += .72 - .86 * (1 - (this.G ?? 1)); } this.f1.visible = false; if (!this.kg) { this.f0.position.x -= cx / l * .45; this.f0.position.z -= cz / l * .45; this.f0.position.y += .12; }
    this.fl.visible = ground !== null && !this.kg; if (ground !== null) { this.fl.position.set(pos.x, ground + .055, pos.z); this.fl.scale.setScalar(1 + this.pw * .35); }
    for (const q of this.B) { q.t -= dt; q.cd -= dt * (1 + this.pw * 3); if (q.t <= 0) q.m.visible = false; if (q.cd <= 0) { q.cd = .12 + Math.random() * .75; q.t = .05 + Math.random() * .07; q.m.visible = true; const J = [h.hd, h.aL[2], h.aR[2], h.lL[1], h.lR[1], h.sp, h.lL[2], h.lR[2]], r = () => (Math.random() - .5), A = J[Math.random() * 8 | 0].getWorldPosition(a), an = Math.random() * 6.28, R = .5 + Math.random() * .7 + this.pw * .5; b.set(A.x + Math.cos(an) * R, A.y + r() * 1.3 + .2, A.z + Math.sin(an) * R); const p = q.m.geometry.attributes.position, n = 9; for (let i = 0; i < n; i++) { const u = i / (n - 1), j = Math.sin(u * 3.14) * .32; c.set(A.x + (b.x - A.x) * u + r() * j, A.y + (b.y - A.y) * u + r() * j, A.z + (b.z - A.z) * u + r() * j); const w = .013 * (1 - u * .8); p.setXYZ(i * 2, c.x - rx * w, c.y - w, c.z - rz * w); p.setXYZ(i * 2 + 1, c.x + rx * w, c.y + w, c.z + rz * w); } p.needsUpdate = true; } }
    this.ey.forEach((e, i) => { a.set(i ? .055 : -.055, .150, .105); h.hd.localToWorld(a); const L = e.P; if (L.length && L[0].distanceToSquared(a) > 60) L.length = 0; L.unshift(a.clone()); if (L.length > this.N) L.length = this.N; const p = e.m.geometry.attributes.position; for (let j = 0; j < this.N; j++) { const q = L[Math.min(j, L.length - 1)], w = .017 * (1 - j / this.N * .7); p.setXYZ(j * 2, q.x, q.y - w, q.z); p.setXYZ(j * 2 + 1, q.x, q.y + w, q.z); } p.needsUpdate = true; });
  }
}
